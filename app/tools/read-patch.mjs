// Đưa các bản cập nhật của Riot vào dữ liệu gốc. Chạy tay sau mỗi bản mới.
//   node app/tools/read-patch.mjs https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3i/ [thêm trang khác]
// app/data/patches.json: tướng nào, món nào mạnh lên hay yếu đi. core/*.json: những con số đọc được từ trang đó.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadData} from '../build.mjs';
import {readPaste, older, hasFacts, validDay, patchIdentity} from '../src/patch.js';
import {revised} from '../../lab/revise.js';

const KEEP = 6;
const ENTITY = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rarr: '→', rsquo: '’', lsquo: '‘'};

export function htmlToText(html) {
  return html.replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/?(p|div|li|ul|ol|h\d|section|article|header|footer|time|tr|td|a)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&(#x?[\da-f]+|\w+);/gi, (all, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITY[e] ?? all);
}

/** Đọc các trang cũ trước, mới sau. Không sửa lịch sử đã ghi khi nhận lại một trang cũ. */
export function fold(data, texts) {
  let {core, patches} = data;
  const pages = new Map(), read = [], review = [];
  const parse = (text, i) => {
    const x = readPaste({...data, core, patches}, text);
    if (!['patch', 'oldPatch'].includes(x.kind) || !validDay(x.patch?.date)) throw new Error('Không đọc được tên trò chơi, bản cập nhật hoặc ngày ở trang thứ ' + (i + 1));
    return x;
  };
  for (const [i, text] of texts.entries()) {
    const patch = patchIdentity(text);
    if (!patch) throw new Error('Không đọc được tên trò chơi, bản cập nhật hoặc ngày ở trang thứ ' + (i + 1));
    if (pages.has(patch.v) && pages.get(patch.v).text !== text) throw new Error('Trùng số bản với hai nội dung khác nhau ở bản ' + patch.v);
    pages.set(patch.v, {text, patch, i});
  }
  for (const {text, i} of [...pages.values()].sort((a, b) => older(a.patch, b.patch))) {
    const x = parse(text, i), p = x.patch;
    read.push(p);
    if (x.kind === 'oldPatch') continue;
    if (!hasFacts(p)) throw new Error('Không đọc được dữ kiện nào để ghi vào Core ở bản ' + p.v + '. Kiểm tra thủ công trước khi ghi.');
    review.push(...x.review.map(s => p.v + ' — ' + s));
    const skipped = [], {yard, ...next} = revised(core, p, skipped);
    if (skipped.length) throw new Error('Không thể ghi đủ thay đổi ở bản ' + p.v);
    const row = l => l.map(({facts, ...x}) => x);
    patches = [{v: p.v, date: p.date, champions: row(p.champions), items: row(p.items)}, ...patches].slice(0, KEEP);
    core = {...next, version: p.v};
  }
  if (core.ranks?.asOf && core.version !== core.ranks.asOf) review.push('Dãy theo bậc đang ở bản ' + core.ranks.asOf + '. Đối chiếu lại với bản ' + core.version + ' trước khi dùng.');
  if (core.itemSources?.asOf && core.version !== core.itemSources.asOf) review.push('Nguồn trang bị hiện có đến bản ' + core.itemSources.asOf + '. Đối chiếu lại các mục vừa đổi ở bản ' + core.version + '.');
  return {core, patches, read, review};
}

/** Mỗi mục một dòng để đọc được phần thay đổi trong Git. */
const rowText = x => typeof x === 'string' || Array.isArray(x) ? JSON.stringify(x).replaceAll('","', '", "') : '{' + Object.entries(x).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(', ') + '}';
const tableText = (list, indent) => '{\n' + Object.entries(list).map(([n, x]) => indent + ' ' + JSON.stringify(n) + ': ' + rowText(x)).join(',\n') + '\n' + indent + '}';
export const coreText = list => tableText(list, '') + '\n';
export const shopText = shop => '{\n' + Object.entries(shop).map(([k, table]) => ' ' + JSON.stringify(k) + ': ' + tableText(table, ' ')).join(',\n') + '\n}\n';
const rows = l => l.length ? '[\n' + l.map(x => '      ' + JSON.stringify(x)).join(',\n') + '\n    ]' : '[]';
const history = patches => '[\n' + patches.map(p => '  {"v": ' + JSON.stringify(p.v) + ', "date": "' + p.date + '",\n    "champions": ' + rows(p.champions) + ',\n    "items": ' + rows(p.items) + '}').join(',\n') + '\n]\n';

/** Chuẩn bị đủ bảng trước, ghi lịch sử sau cùng. Nếu đổi tên tệp gặp lỗi thì khôi phục các bảng đã thay. */
export function savePatch(root, data, {core, patches}, dryRun = false) {
  const writes = [];
  const plan = (file, prev, next, format) => {
    const at = path.join(root, file), before = fs.readFileSync(at, 'utf8'), same = x => JSON.stringify(prev) === JSON.stringify(x);
    if (!same(JSON.parse(before))) throw new Error(file + ' đã thay đổi trong lúc đọc bản cập nhật.');
    if (same(next)) return;
    const text = format(next);
    if (JSON.stringify(JSON.parse(text)) !== JSON.stringify(next)) throw new Error('Không thể ghi nguyên vẹn ' + file);
    writes.push({file, at, before, text});
  };
  for (const k of ['champions', 'items', 'shop', 'runes']) plan('core/' + k + '.json', data.core[k], core[k], k === 'shop' ? shopText : coreText);
  plan('app/data/patches.json', data.patches, patches, history);
  const names = writes.map(w => w.file);
  if (dryRun || !writes.length) return names;
  const dir = fs.mkdtempSync(path.join(root, '.rift-patch-')), done = [];
  try {
    for (const w of writes) {
      w.staged = path.join(dir, path.basename(w.at));
      fs.writeFileSync(w.staged, w.text);
    }
    for (const w of writes) {
      if (fs.readFileSync(w.at, 'utf8') !== w.before) throw new Error(w.file + ' đã thay đổi trong lúc ghi.');
      fs.renameSync(w.staged, w.at);
      done.push(w);
    }
  } catch (err) {
    for (const w of done.reverse()) {
      fs.writeFileSync(w.staged, w.before);
      fs.renameSync(w.staged, w.at);
    }
    throw err;
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
  return names;
}

const riot = src => new URL(src).origin === 'https://wildrift.leagueoflegends.com';
async function page(src) {
  if (!/^https?:/i.test(src)) return htmlToText(fs.readFileSync(src, 'utf8'));
  if (!riot(src)) throw new Error('Cần đường dẫn trang cập nhật Tốc Chiến của Riot.');
  const res = await fetch(src);
  if (!res.ok || !riot(res.url)) throw new Error('Không đọc được trang cập nhật của Riot (' + res.status + ').');
  return htmlToText(await res.text());
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = loadData(), args = process.argv.slice(2), dryRun = args.includes('--dry-run'), sources = args.filter(x => x !== '--dry-run');
  if (!sources.length) throw new Error('Cách dùng: node app/tools/read-patch.mjs [--dry-run] URL…');
  const result = fold(data, await Promise.all(sources.map(page)));
  const say = l => l.map(x => x.name + ' ' + (x.dir > 0 ? 'mạnh lên' : x.dir < 0 ? 'yếu đi' : 'chỉnh lại')).join(', ');
  for (const p of result.read) {
    console.log('Bản ' + p.v + ' (' + p.date + ')\n  Tướng: ' + say(p.champions) + '\n  Đồ: ' + say(p.items));
    if (p.unknown.length) console.log('  Chưa có trong ứng dụng: ' + p.unknown.join(', '));
    console.log(p.count ? '  Core: ghép được ' + p.count.read + ' trên ' + p.count.all + ' dòng. Cần tự đọc các dòng còn lại.' : '  Core: đã có bản này từ trước, không đổi.');
  }
  for (const warning of result.review) console.warn(warning);
  const files = savePatch(fileURLToPath(new URL('../../', import.meta.url)), data, result, dryRun);
  console.log(!files.length ? 'Không có thay đổi.' : (dryRun ? 'Sẽ đổi: ' : 'Đã ghi: ') + files.join(', '));
}
