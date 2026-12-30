// Đưa các bản cập nhật của Riot vào dữ liệu gốc. Chạy tay sau mỗi bản mới.
//   node app/tools/read-patch.mjs https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3i/ [thêm trang khác]
// app/data/patches.json: tướng nào, món nào mạnh lên hay yếu đi. core/*.json: những con số đọc được từ trang đó.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadData} from '../build.mjs';
import {readPatch, older, hasFacts, validDay} from '../src/patch.js';
import {revised} from '../../lab/revise.js';

const KEEP = 6;
const ENTITY = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rarr: '→', rsquo: '’', lsquo: '‘'};

export function htmlToText(html) {
  return html.replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/?(p|div|li|ul|ol|h\d|section|article|header|footer|time|tr|td|a)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&(#x?[\da-f]+|\w+);/gi, (all, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITY[e] ?? all);
}

/** Đọc các trang từ bản cũ tới bản mới, vì số cũ ghi trong bản sau là số mới của bản trước. Bản mà Core đã có thì chỉ ghi lại hướng mạnh yếu. */
export function fold(data, texts) {
  let {core, patches} = data;
  const pages = texts.map(text => ({text, p: readPatch(data, text)})), bad = pages.findIndex(x => !validDay(x.p?.date));
  if (bad >= 0) throw new Error(`Không đọc được patch notes ở trang thứ ${bad + 1}`);
  const read = pages.sort((a, b) => older(a.p, b.p)).map(({text}) => {
    const p = readPatch({...data, core, patches}, text), row = l => l.map(({facts, ...x}) => x);
    if (hasFacts(p)) { const {yard, ...next} = revised(core, p); core = next; }
    patches = [{v: p.v, date: p.date, champions: row(p.champions), items: row(p.items)}, ...patches.filter(x => x.v !== p.v)].sort((a, b) => older(b, a)).slice(0, KEEP);
    return p;
  });
  return {core, patches, read};
}

/** Core trong tệp: mỗi mục một dòng, để xem thay đổi trong Git là thấy ngay mục nào đổi. */
export const coreText = list => `{\n${Object.entries(list).map(([n, x]) => ` ${JSON.stringify(n)}: ${typeof x === 'string' ? JSON.stringify(x) : `{${Object.entries(x).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')}}`}`).join(',\n')}\n}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = path => fileURLToPath(new URL(`../../${path}`, import.meta.url)), data = loadData();
  const texts = await Promise.all(process.argv.slice(2).map(async src => {
    const res = src.startsWith('https:') ? await fetch(src) : null;
    if (res && !res.ok) throw new Error(`${src} trả về ${res.status}`);
    return htmlToText(res ? await res.text() : fs.readFileSync(src, 'utf8'));
  }));
  const {core, patches, read} = fold(data, texts), say = l => l.map(x => `${x.name} ${x.dir > 0 ? 'mạnh lên' : x.dir < 0 ? 'yếu đi' : 'chỉnh lại'}`).join(', ');
  for (const p of read) {
    console.log(`Bản ${p.v} (${p.date})\n  Tướng: ${say(p.champions)}\n  Đồ: ${say(p.items)}${p.unknown.length ? `\n  CHƯA CÓ TRONG APP: ${p.unknown.join(', ')}` : ''}`);
    console.log(p.count ? `  Core: đã đổi ${p.count.read} trên ${p.count.all} dòng. Dòng còn lại cần đọc và tự sửa nếu Core có ghi điều đó.` : '  Core: đã có bản này từ trước, không đổi.');
  }
  const rows = l => l.length ? `[\n${l.map(x => `      ${JSON.stringify(x)}`).join(',\n')}\n    ]` : '[]';
  fs.writeFileSync(at('app/data/patches.json'), `[\n${patches.map(p => `  {"v": ${JSON.stringify(p.v)}, "date": "${p.date}",\n    "champions": ${rows(p.champions)},\n    "items": ${rows(p.items)}}`).join(',\n')}\n]\n`);
  for (const k of ['champions', 'items', 'runes']) if (core[k] !== data.core[k]) fs.writeFileSync(at(`core/${k}.json`), coreText(core[k]));
}
