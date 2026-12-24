'use strict';

const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');

const packageName = 'com.riotgames.league.wildriftvn';
const assetPrefix = 'assets/assetpack/';
const externalRoot = '/sdcard/Android/data/' + packageName + '/files';
const vfsName = /^[a-f0-9]{32}\.vfs$/i;

function parseIndex(bytes) {
  const entries = bytes.toString('utf8').trimEnd().split(',');
  if (!entries.every(entry => vfsName.test(entry))) {
    throw new Error('Unsupported VFS index syntax');
  }
  return new Set(entries.map(entry => entry.toLowerCase()));
}

function inspectHeader(prefix, fileBytes) {
  if (prefix.length < 16) return { status: 'short_header' };
  const span = prefix.readUInt32LE(4);
  const offset = prefix.readUInt32LE(8);
  const declaredBytes = prefix.readUInt32LE(12);
  const consistent = span + 16 === offset && offset <= fileBytes && declaredBytes === fileBytes;
  return {
    status: consistent ? 'consistent_with_sample_layout' : 'layout_mismatch',
    firstWord: prefix.readUInt32LE(0),
    span,
    offset,
    declaredBytes,
    fileBytes,
  };
}

function union(...sets) {
  return new Set(sets.flatMap(set => [...set]));
}

function coverage(lv, lc, available) {
  const referenced = union(lv, lc);
  const lvFound = [...lv].filter(id => available.has(id)).length;
  const lcFound = [...lc].filter(id => available.has(id)).length;
  const found = [...referenced].filter(id => available.has(id)).length;
  return {
    lv: { referenced: lv.size, found: lvFound },
    lc: { referenced: lc.size, found: lcFound },
    union: { referenced: referenced.size, found, missing: referenced.size - found },
  };
}

function fileIds(paths) {
  return new Set(paths.map(path => path.split('/').at(-1).toLowerCase())
    .filter(name => vfsName.test(name)));
}

function hash(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function inspectPoco() {
  const terminal = process.env.POCO_TERMINAL || process.env.NOVA_TERMINAL;
  if (!terminal) throw new Error('Run in the enrolled POCO Android Node environment');
  const run = (program, args, options = {}) => execFileSync(program, args, {
    timeout: 30_000,
    maxBuffer: 80 * 1024 * 1024,
    ...options,
  });
  const shell = command => run(process.execPath, [terminal, '-c', command], { encoding: 'utf8' });
  const apks = run('pm', ['path', packageName], { encoding: 'utf8' }).trim()
    .split('\n').map(line => line.slice('package:'.length));
  const pad = apks.find(path => path.endsWith('/split_pad1.apk'));
  const base = apks.find(path => path.endsWith('/base.apk'));
  if (!pad || !base) throw new Error('Expected installed base.apk and split_pad1.apk');
  const unzip = (apk, entry) => run('unzip', ['-p', apk, entry]);
  const apkRead = name => unzip(pad, assetPrefix + 'Res/' + name);
  const diskRead = name => Buffer.from(shell('base64 < ' + externalRoot + '/Res/' + name), 'base64');
  const apkIds = fileIds(apks.flatMap(apk => {
    const items = run('unzip', ['-lq', apk], { encoding: 'utf8' });
    return items.split('\n').map(line => line.trim().split(/\s+/).at(-1));
  }));

  const apkLvBytes = apkRead('LVDATA.bytes');
  const apkLcBytes = apkRead('LCData.bytes');
  const diskLvBytes = diskRead('LVDATA.bytes');
  const diskLcBytes = diskRead('LCData.bytes');
  const apkLv = parseIndex(apkLvBytes);
  const apkLc = parseIndex(apkLcBytes);
  const diskLv = parseIndex(diskLvBytes);
  const diskLc = parseIndex(diskLcBytes);
  const present = new Set(apkIds);
  const roots = {};
  for (const directory of ['Res/LData', 'DynamicDownload/Res/LData', 'DynamicDownload/Res/LVisi']) {
    const root = externalRoot + '/' + directory;
    const files = shell("find " + root + " -type f -iname '*.vfs'").trim().split('\n')
      .filter(path => path.startsWith(root + '/') && vfsName.test(path.split('/').at(-1)))
      .sort();
    const ids = fileIds(files);
    for (const id of ids) present.add(id);
    const sampleSize = Math.min(files.length, 12);
    const paths = Array.from({ length: sampleSize }, (_, i) => files[Math.floor(i * files.length / sampleSize)]);
    const headerCommands = paths.map(path => {
      if (!/^[a-zA-Z0-9_./-]+$/.test(path)) throw new Error('Unsupported resource path');
      return 'stat -c %s ' + path + ' && od -An -v -N 16 -tx1 ' + path;
    });
    const lines = paths.length ? shell('set -e\n' + headerCommands.join('\n')).trimEnd().split('\n') : [];
    if (lines.length !== paths.length * 2) throw new Error('Incomplete VFS header sample');
    const headerSamples = paths.map((_, index) => {
      const size = Number(lines[2 * index]);
      const bytes = Buffer.from(lines[2 * index + 1].replace(/\s/g, ''), 'hex');
      return inspectHeader(bytes, size);
    });
    roots[directory] = {
      files: files.length,
      uniqueIds: ids.size,
      apkIndexCoverage: coverage(apkLv, apkLc, ids),
      downloadedIndexCoverage: coverage(diskLv, diskLc, ids),
      headerSamples,
    };
  }
  const packageDetails = shell('dumpsys package ' + packageName);
  const versionName = packageDetails.match(/\bversionName=(\S+)/)?.[1];
  const versionCode = Number(packageDetails.match(/\bversionCode=(\d+)/)?.[1]);
  if (!versionName || !Number.isSafeInteger(versionCode)) throw new Error('Package version unavailable');
  const resourceVersion = bytes => bytes.toString('utf8').split(/\r?\n/)[0];

  return {
    schema: 1,
    packageName,
    versionName,
    versionCode,
    nodeVersion: process.version,
    sources: {
      apk: {
        resourceVersion: resourceVersion(apkRead('VerInfo.bytes')),
        lvIndexSha256: hash(apkLvBytes),
        lcIndexSha256: hash(apkLcBytes),
        vfsUniqueIds: apkIds.size,
        referenceCoverage: coverage(apkLv, apkLc, apkIds),
      },
      external: {
        resourceVersion: resourceVersion(diskRead('VerInfo.bytes')),
        lvIndexSha256: hash(diskLvBytes),
        lcIndexSha256: hash(diskLcBytes),
        roots,
      },
    },
    coverage: {
      apkIndexes: coverage(apkLv, apkLc, present),
      downloadedIndexes: coverage(diskLv, diskLc, present),
      downloadedLvAdded: [...diskLv].filter(id => !apkLv.has(id)).length,
      downloadedLvRemoved: [...apkLv].filter(id => !diskLv.has(id)).length,
      availableUniqueIds: present.size,
    },
    gameplay: { status: 'unverified', records: [] },
  };
}

if (require.main === module) {
  try {
    console.log(JSON.stringify(inspectPoco(), null, 2));
  } catch (error) {
    // Child process errors can contain private device paths and command output.
    console.error(error.code ? 'Read-only device command failed (' + error.code + ')' : error.message);
    process.exitCode = 1;
  }
}

module.exports = { coverage, inspectHeader, parseIndex };
