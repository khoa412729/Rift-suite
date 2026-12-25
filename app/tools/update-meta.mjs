// Lấy tỉ lệ thắng một lần rồi ghi vào data/meta.json. Chạy tay sau mỗi bản cập nhật game, không đặt lịch tự động.
//   node app/tools/update-meta.mjs
// Nguồn: trang thống kê chính thức của Tencent (máy chủ Trung Quốc), nhóm Cao Thủ trở lên.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const RANK = 'https://mlol.qt.qq.com/go/lgame_battle_info/hero_rank_list_v2';
const LIST = 'https://game.gtimg.cn/images/lgamem/act/lrlib/js/heroList/hero_list.js';
const TIER = '2';
const LANE = {1: 'mid', 2: 'baron', 3: 'dragon', 4: 'support', 5: 'jungle'};
const RENAME = {monkeyking: 'Wukong', nunu: 'Nunu & Willump', reksai: "Rek'Sai"};
const plain = s => s.toLowerCase().replace(/[^a-z]/g, '');
const pct = s => Math.round(Number(s) * 1e4) / 100;

export function readMeta(rank, list, known) {
  const rows = rank?.data?.[TIER];
  if (!rows || !Object.values(rows).some(r => r.length)) throw new Error('Trang nguồn không có số liệu');
  const byName = new Map(known.map(n => [plain(n.normalize('NFD')), n]));
  const nameOf = id => {
    const file = list.heroList[id]?.poster?.split('/').pop().replace(/_\d+\.\w+$/, '') ?? `mã ${id}`;
    const name = RENAME[plain(file)] ?? byName.get(plain(file));
    if (!name || !known.includes(name)) throw new Error(`Chưa có tướng này trong champions.json: ${file}`);
    return name;
  };
  const lanes = {baron: {}, jungle: {}, mid: {}, dragon: {}, support: {}};
  let date = '';
  for (const [k, lane] of Object.entries(LANE)) {
    const sorted = [...rows[k] ?? []].sort((a, b) => b.appear_rate - a.appear_rate);
    for (const r of sorted) {
      lanes[lane][nameOf(r.hero_id)] = [pct(r.win_rate), pct(r.appear_rate), pct(r.forbid_rate)];
      if (r.dtstatdate > date) date = r.dtstatdate;
    }
  }
  return {date: date.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'), source: 'máy chủ Trung Quốc, số liệu của Tencent', tier: 'Cao Thủ trở lên', lanes};
}

export function writeMeta(meta, file) {
  const lanes = Object.entries(meta.lanes).map(([l, rows]) =>
    `    "${l}": {\n${Object.entries(rows).map(([n, v]) => `      ${JSON.stringify(n)}: ${JSON.stringify(v)}`).join(',\n')}\n    }`);
  const head = ['date', 'source', 'tier'].map(k => `  "${k}": ${JSON.stringify(meta[k])},`).join('\n');
  fs.writeFileSync(file, `{\n${head}\n  "lanes": {\n${lanes.join(',\n')}\n  }\n}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = f => fileURLToPath(new URL(`../data/${f}`, import.meta.url));
  const json = async src => {
    if (!src.startsWith('https:')) return JSON.parse(fs.readFileSync(src, 'utf8'));
    const res = await fetch(src);
    if (!res.ok) throw new Error(`${src} trả về ${res.status}`);
    return JSON.parse(await res.text());
  };
  const [rank = RANK, list = LIST] = process.argv.slice(2);
  const known = Object.keys(JSON.parse(fs.readFileSync(at('champions.json'), 'utf8')));
  const meta = readMeta(await json(rank), await json(list), known);
  writeMeta(meta, at('meta.json'));
  console.log(`Số liệu ngày ${meta.date}: ${Object.entries(meta.lanes).map(([l, r]) => `${l} ${Object.keys(r).length}`).join(', ')}`);
}
