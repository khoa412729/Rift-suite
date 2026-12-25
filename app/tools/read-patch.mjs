// Đọc trang patch notes của Riot rồi ghi vào data/patches.json: tướng nào, món nào mạnh lên hay yếu đi. Chạy tay sau mỗi bản mới.
//   node app/tools/read-patch.mjs https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3i/ [thêm trang khác]
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadData} from '../build.mjs';
import {readPatch} from '../src/patch.js';

const KEEP = 6;
const ENTITY = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rarr: '→', rsquo: '’', lsquo: '‘'};

export function htmlToText(html) {
  return html.replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/?(p|div|li|ul|ol|h\d|section|article|header|footer|time|tr|td|a)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&(#x?[\da-f]+|\w+);/gi, (all, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITY[e] ?? all);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = fileURLToPath(new URL('../data/patches.json', import.meta.url)), data = loadData();
  let patches = data.patches;
  for (const src of process.argv.slice(2)) {
    const res = src.startsWith('https:') ? await fetch(src) : null;
    if (res && !res.ok) throw new Error(`${src} trả về ${res.status}`);
    const p = readPatch(data, htmlToText(res ? await res.text() : fs.readFileSync(src, 'utf8')));
    if (!p?.date) throw new Error(`Không đọc được patch notes ở ${src}`);
    const {unknown, ...rest} = p;
    patches = [...patches.filter(x => x.v !== p.v), rest];
    const say = l => l.map(x => `${x.name} ${x.dir > 0 ? 'mạnh lên' : x.dir < 0 ? 'yếu đi' : 'chỉnh lại'}`).join(', ');
    console.log(`Bản ${p.v} (${p.date})\n  Tướng: ${say(p.champions)}\n  Đồ: ${say(p.items)}${unknown.length ? `\n  CHƯA CÓ TRONG APP: ${unknown.join(', ')}` : ''}`);
  }
  patches = patches.sort((a, b) => b.date.localeCompare(a.date)).slice(0, KEEP);
  const rows = l => l.length ? `[\n${l.map(x => `      ${JSON.stringify(x)}`).join(',\n')}\n    ]` : '[]';
  fs.writeFileSync(file, `[\n${patches.map(p => `  {"v": ${JSON.stringify(p.v)}, "date": "${p.date}",\n    "champions": ${rows(p.champions)},\n    "items": ${rows(p.items)}}`).join(',\n')}\n]\n`);
}
