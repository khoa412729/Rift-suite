'use strict';
/* Read-only Apollo resource-index parser. Format observed on Wild Rift VN
 * 7.3.0.2813, resources 7.3.103.224. This is resource-integrity metadata,
 * not a gameplay data decoder. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const md5 = b => crypto.createHash('md5').update(b).digest('hex');
const q = s => "'" + String(s).replace(/'/g, "'\"'\"'") + "'";
const cstr = b => b.subarray(0, b.indexOf(0) === -1 ? b.length : b.indexOf(0)).toString('utf8');

function parse(buffer) {
  if (buffer.length < 12) throw Error('truncated index header');
  const count = buffer.readUInt32LE(0);
  if (buffer.length !== 12 + count * 300) throw Error('unexpected index length');
  const entries = [];
  for (let i = 0; i < count; i++) {
    const r = buffer.subarray(12 + i * 300, 12 + (i + 1) * 300);
    const name = cstr(r.subarray(0, 256)).replace(/\\/g, '/');
    const digest = cstr(r.subarray(256, 292)).toLowerCase();
    entries.push({name, digest, kind: r.readUInt32LE(292), tail: r.readUInt32LE(296)});
  }
  return {count, entries, sha256: sha(buffer), bytes: buffer.length, headerBytes: 12, recordBytes: 300};
}

function summary(index) {
  const extensions = {}, kinds = {}, tails = {};
  for (const e of index.entries) {
    const ext = path.posix.extname(e.name) || '(none)';
    extensions[ext] = (extensions[ext] || 0) + 1;
    kinds[e.kind] = (kinds[e.kind] || 0) + 1;
    tails[e.tail] = (tails[e.tail] || 0) + 1;
  }
  return {count:index.count, uniqueNames:new Set(index.entries.map(e=>e.name)).size,
    digestShapeMatches:index.entries.filter(e=>/^[a-f0-9]{32}$/.test(e.digest)).length,
    bytes:index.bytes, sha256:index.sha256, headerBytes:index.headerBytes,
    recordBytes:index.recordBytes, extensions, kinds, tails};
}

function safeRelative(n) {
  return n && !n.startsWith('/') && !n.includes(':') &&
    !n.split('/').some(x => !x || x === '.' || x === '..');
}

function verifyLocal(entries, root) {
  let matched = 0, md5Matches = 0, errors = 0;
  for (const e of entries) {
    if (!safeRelative(e.name)) { errors++; continue; }
    const p = path.join(root, e.name);
    try {
      if (!fs.existsSync(p) || !fs.statSync(p).isFile()) continue;
      matched++;
      if (md5(fs.readFileSync(p)) === e.digest) md5Matches++;
    } catch { errors++; }
  }
  return {matched, md5Matches, md5Mismatches:matched-md5Matches, absent:entries.length-matched, errors};
}
function pocoShell(cmd) {
  const terminal = process.env.POCO_TERMINAL || process.env.NOVA_TERMINAL;
  if (!terminal) throw Error('existing POCO Embedded Shell unavailable');
  return execFileSync(process.execPath, [terminal, '-c', cmd],
    {encoding:'utf8',timeout:120000,maxBuffer:32*1024*1024});
}
function verifyPoco(entries, root) {
  const found = new Set(pocoShell('find '+q(root)+' -type f -print').split('\n').filter(Boolean));
  const matched = entries.filter(e=>safeRelative(e.name)&&found.has(root+'/'+e.name));
  let md5Matches=0, md5Mismatches=0, errors=0;
  for (let i=0;i<matched.length;i+=100) {
    const group=matched.slice(i,i+100);
    const out=pocoShell('md5sum '+group.map(e=>q(root+'/'+e.name)).join(' '));
    const observed=new Map(out.split('\n').map(l=>l.match(/^([0-9a-f]{32})\s+(.+)$/i))
      .filter(Boolean).map(m=>[m[2],m[1].toLowerCase()]));
    for (const e of group) {
      const h=observed.get(root+'/'+e.name);
      if (!h) errors++;
      else if (h===e.digest) md5Matches++;
      else md5Mismatches++;
    }
  }
  return {matched:matched.length,md5Matches,md5Mismatches,absent:entries.length-matched.length,errors};
}
function selfTest() {
  const b=Buffer.alloc(612); b.writeUInt32LE(2);
  const rows=[['Example.bytes', 'hello'], ['FETest\\Demo.res','world']];
  rows.forEach(([n,v],i)=>{let o=12+i*300; b.write(n,o);b.write(md5(Buffer.from(v)),o+256);b.writeUInt32LE(4,o+292);});
  const x=parse(b), s=summary(x);
  assert.equal(x.count,2); assert.equal(x.entries[1].name,'FETest/Demo.res');
  assert.equal(x.entries[0].digest,md5(Buffer.from('hello')));
  assert.equal(s.digestShapeMatches,2); assert.equal(s.uniqueNames,2);
  assert.throws(()=>parse(b.subarray(0,611))); assert.equal(s.kinds[4],2);
  console.log('self-test: 7 assertions PASS');
}
if (require.main===module) {
  const args=process.argv.slice(2);
  if (args.includes('--self-test')) selfTest();
  else {
    const source=args[0]; if (!source) throw Error('usage: node native_apollo_index.cjs FILE [--poco] [--verify-root DIR] [--entries]');
    const poco=args.includes('--poco');
    const bytes=poco?Buffer.from(pocoShell('base64 '+q(source)).replace(/\s/g,''),'base64'):fs.readFileSync(source);
    const index=parse(bytes), result=summary(index), i=args.indexOf('--verify-root');
    if(i!==-1){const root=args[i+1].replace(/\/$/,'');result.verification=poco?verifyPoco(index.entries,root):verifyLocal(index.entries,root);}
    if(args.includes('--entries'))result.entries=index.entries;
    console.log(JSON.stringify(result,null,2));
  }
}
module.exports={parse,summary};
