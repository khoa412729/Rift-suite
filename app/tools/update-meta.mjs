// Lấy tỉ lệ thắng một lần rồi ghi vào data/meta.json. Chạy tay sau mỗi bản cập nhật game, không đặt lịch tự động.
//   node app/tools/update-meta.mjs
// Nguồn: trang thống kê chính thức của Tencent (máy chủ Trung Quốc), nhóm Cao Thủ trở lên.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const RANK = 'https://mlol.qt.qq.com/go/lgame_battle_info/hero_rank_list_v2';
const LIST = 'https://game.gtimg.cn/images/lgamem/act/lrlib/js/heroList/hero_list.js';
const TIER = '2';
// Nhóm khác của cùng bảng, từ gần tới xa nhóm chính: dùng cho tướng không có dòng nào ở nhóm chính vì được chọn dưới 1%.
const OTHER = [['3', 'Thách Đấu trở lên'], ['1', 'Kim Cương trở lên'], ['0', 'mọi bậc'], ['4', 'hàng chờ Huyền Thoại']];
const LANE = {1: 'mid', 2: 'baron', 3: 'dragon', 4: 'support', 5: 'jungle'};
const RENAME = {monkeyking: 'Wukong', nunu: 'Nunu & Willump', reksai: "Rek'Sai"};
const plain = s => s.toLowerCase().replace(/[^a-z]/g, '');
const pct = s => Math.round(Number(s) * 1e4) / 100;

/** `old`: phần `few` đang có, giữ lại cho tướng mà bảng mới vẫn không ghi ở nhóm nào. */
export function readMeta(rank, list, known, old = {}) {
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
  const day = date.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'), few = {}, said = day.split('-').reverse().join('/');
  for (const [tier, label] of OTHER) {
    const found = {};
    for (const [k, lane] of Object.entries(LANE)) for (const r of rank.data[tier]?.[k] ?? []) {
      const name = nameOf(r.hero_id);
      if (few[name] || Object.values(lanes).some(l => l[name])) continue;
      (found[name] ??= {})[lane] = [pct(r.win_rate), pct(r.appear_rate), pct(r.forbid_rate), `${label}, máy chủ Trung Quốc, ngày ${said}`];
    }
    Object.assign(few, found);
  }
  for (const [name, rows] of Object.entries(old)) if (!few[name] && !Object.values(lanes).some(l => l[name])) few[name] = rows;
  return {date: day, source: 'máy chủ Trung Quốc, số liệu của Tencent', tier: 'Cao Thủ trở lên', lanes, few};
}

export function writeMeta(meta, file) {
  const lanes = Object.entries(meta.lanes).map(([l, rows]) =>
    `    "${l}": {\n${Object.entries(rows).map(([n, v]) => `      ${JSON.stringify(n)}: ${JSON.stringify(v)}`).join(',\n')}\n    }`);
  const head = ['date', 'source', 'tier'].map(k => `  "${k}": ${JSON.stringify(meta[k])},`).join('\n');
  const few = Object.entries(meta.few ?? {}).sort(([a], [b]) => a.localeCompare(b, 'en')).map(([n, v]) => `    ${JSON.stringify(n)}: ${JSON.stringify(v)}`);
  fs.writeFileSync(file, `{\n${head}\n  "lanes": {\n${lanes.join(',\n')}\n  },\n  "few": {${few.length ? `\n${few.join(',\n')}\n  ` : ''}}\n}\n`);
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
  const meta = readMeta(await json(rank), await json(list), known, JSON.parse(fs.readFileSync(at('meta.json'), 'utf8')).few);
  writeMeta(meta, at('meta.json'));
  console.log(`Số liệu ngày ${meta.date}: ${Object.entries(meta.lanes).map(([l, r]) => `${l} ${Object.keys(r).length}`).join(', ')}`);
}
