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
const check = (text, at) => { for (const [bad, why] of SPOKEN) assert.doesNotMatch(text, bad, `${at}: ${why}`); };

test('lời khuyên trong dữ liệu viết bằng văn viết', () => {
  for (const [n, c] of Object.entries(data.champions)) for (const k of ['role', 'early', 'fight', 'threat']) check(c[k], `${n} ${k}`);
  for (const c of data.counters) check(c.why, `${c.by} khắc ${c.vs}`);
  for (const s of data.synergies) check(s.why, `${s.a} và ${s.b}`);
  for (const [a, b, tip] of data.duels) check(tip, `${a} gặp ${b}`);
  for (const [n, lanes] of Object.entries(data.builds)) for (const b of Object.values(lanes)) check(`${b.note ?? ''} ${b.alt?.why ?? ''}`, n);
});

test('chữ trong mã và trên trang cũng viết bằng văn viết', () => {
  const dir = new URL('../src/', import.meta.url);
  for (const f of fs.readdirSync(dir).filter(x => /\.(js|html)$/.test(x))) {
    const text = fs.readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/<!--[\s\S]*?-->/g, '');
    text.split('\n').forEach((line, i) => check(line, `${f} dòng ${i + 1}`));
  }
});

test('câu đầu của lời cảnh báo mở bằng tên tướng, vì phần cấm bỏ tên rồi hiện câu đó', () => {
  for (const [n, c] of Object.entries(data.champions)) assert.ok(c.threat.startsWith(`${n} `), `${n}: ${c.threat}`);
});
