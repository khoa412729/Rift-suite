import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {data} from './load.mjs';

// Chữ trong app là văn viết: mệnh lệnh gọn, thuật ngữ thống nhất, không viết như đang nói chuyện.
const SPOKEN = [
  [/(?<!\p{L})(đừng|hắn|ả|cú|trâu|nhé|dè|lỡ|liền tay|lôi|chọc)(?!\p{L})/iu, 'từ của văn nói'],
  [/(?<!\p{L})(?<!căn )cứ(?!\p{L})/iu, '"cứ" trong văn nói'],
  [/(?<!cấu )(?<!\p{L})rỉa(?!\p{L})/iu, 'viết "cấu rỉa"'],
  [/chiêu chạy/iu, 'viết "chiêu cơ động"'],
  [/đội mình/iu, 'viết "đội ta"'],
  [/(?<!\p{L})(bộ đồ|lên đồ|món đồ)(?!\p{L})/iu, 'viết "trang bị"'],
  [/tướng tủ/iu, 'viết "tướng sở trường"'],
  [/(?<![\p{L}.-])app (?=[\p{L}])/iu, 'bỏ chữ "app" khỏi câu'],
];
const ENGLISH = /(?<!\p{L})(setup|bans?|picks?|ready|drafts?|match|teams?|enemy|ally|loadout|overview|engine|status|sandbox|builds?|runes?|items?|lanes?|jungle|support|dragon|mid|top|carry|tank|poke|engage|peel|roam|split|combo|burst|damage|win|loss|reset|undo|new|save|open|copy|patch|notes?|summary|primary|pool|full|check|integrity|command|reminder)(?!\p{L})/iu;
const SOURCES = ['src', 'ui'].flatMap(d => fs.readdirSync(new URL(`../${d}/`, import.meta.url)).filter(x => /\.(js|html)$/.test(x)).map(f => [`${d}/${f}`, fs.readFileSync(new URL(`../${d}/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/<!--[\s\S]*?-->/g, '')]));
const check = (text, at) => { for (const [bad, why] of SPOKEN) assert.doesNotMatch(text, bad, `${at}: ${why}`); };

test('lời khuyên trong dữ liệu viết bằng văn viết', () => {
  for (const [n, c] of Object.entries(data.champions)) for (const k of ['role', 'early', 'fight', 'threat']) check(c[k], `${n} ${k}`);
  for (const c of data.counters) check(c.why, `${c.by} khắc ${c.vs}`);
  for (const s of data.synergies) check(s.why, `${s.a} và ${s.b}`);
  for (const [a, b, tip] of data.duels) check(tip, `${a} gặp ${b}`);
  for (const [n, lanes] of Object.entries(data.builds)) for (const b of Object.values(lanes)) check(`${b.note ?? ''} ${b.alt?.why ?? ''}`, n);
});

test('chữ trong mã và trên trang cũng viết bằng văn viết', () => {
  // Ba bảng này ghi lại chính những từ phải tránh, để dặn Claude và để sửa chữ Claude viết.
  for (const [f, text] of SOURCES) text.split('\n').forEach((line, i) => /^const (SPOKEN|WRITTEN|THEM) = /.test(line) || check(line, `${f} dòng ${i + 1}`));
});

test('mọi tiêu đề, nhãn và nút trên giao diện là tiếng Việt', () => {
  let n = 0;
  for (const [f, text] of SOURCES.filter(([f]) => f.startsWith('ui/'))) for (const [, a, b, c] of text.matchAll(/(?:title|label|placeholder|aria-label)="([^"]+)"|(?:name|text|title): '([^']+)'|<h[2-4][^>]*>([^<$]+)/g)) {
    const shown = (a ?? b ?? c).trim();
    if (!shown || shown === 'Rift Strat AI' || shown === 'Rift Suite') continue;
    n++;
    assert.doesNotMatch(shown, ENGLISH, `${f}: ${shown}`);
  }
  assert.ok(n > 80, `chỉ đọc được ${n} nhãn`);
});

test('câu đầu của lời cảnh báo mở bằng tên tướng, vì phần cấm bỏ tên rồi hiện câu đó', () => {
  for (const [n, c] of Object.entries(data.champions)) assert.ok(c.threat.startsWith(`${n} `), `${n}: ${c.threat}`);
});
