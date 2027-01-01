// Gộp dữ liệu, mã, ảnh và phông chữ thành một file: node app/build.mjs
// Kiểm tra file đã dựng có khớp với mã nguồn không: node app/build.mjs --check
// Dựng bản dùng với AI để đăng lên claude.ai: node app/build.mjs --ai (file này không đưa vào Git)
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {shopGroups} from '../lab/shop.js';

const at = p => new URL(p, import.meta.url);
const text = p => fs.readFileSync(at(p), 'utf8');
const base64 = p => fs.readFileSync(at(p)).toString('base64');
const TABLES = ['champions', 'abilities', 'rhythm', 'builds', 'pools', 'items', 'parts', 'runes', 'spells', 'counters', 'synergies', 'duels', 'heroes', 'patches', 'map', 'meta'];
/** Dữ kiện của Core và phần tính của Lab nằm ở thư mục riêng của chúng, dùng chung với bộ đề ở `lab/exam/`. */
const CORE = ['champions', 'ranks', 'levels', 'items', 'itemSources', 'shop', 'runes', 'spells', 'map'], VENDOR = ['preact', 'preact-hooks', 'htm'];
const AI_OUT = 'dist/rift-strat-ai.html', OUT = 'dist/rift-strat-omega.html';
/** Mã nguồn ghi tên bản offline; bản dùng với AI đổi sang tên của nó khi dựng. */
const NAME = 'Rift Strat Ω', AI_NAME = 'Rift Strat AI';

const tables = (names, dir) => Object.fromEntries(names.map(t => [t, JSON.parse(text(`${dir}/${t}.json`))]));
export function loadData() {
  const data = tables(TABLES, 'data'), core = {...tables(CORE, '../core'), version: data.patches[0]?.v};
  applyShopGroups(data.items, core.shop);
  return {...data, core};
}

/** Nhóm mua của Core bao gồm cả thành phần. Danh sách chọn của app chỉ có đồ hoàn chỉnh. */
export function applyShopGroups(items, shop) {
  const groups = shopGroups(shop);
  for (const [name, item] of Object.entries(items)) {
    const group = groups[name];
    if (group === 'boots') item.boots = true;
    else delete item.boots;
    if (group && !item.boots && !item.start) item.group = group;
    else delete item.group;
  }
}

/** Bỏ những dòng chỉ có chú thích và khoảng thụt đầu dòng: chúng dành cho người đọc mã nguồn, trong file dựng ra chỉ thêm nặng. */
export const bare = code => code.replace(/^[ \t]*(?:\/\/.*|\/\*[\s\S]*?\*\/[ \t]*)\n/gm, '').replace(/^[ \t]+/gm, '');

const ROOT = fileURLToPath(at('..')), IMPORT = /^import \{([^}]+)\} from '(\.[^']+\.js)';$/gm;
const idOf = url => `$${fileURLToPath(url).slice(ROOT.length).replace(/^app\//, '').replace(/\.js$/, '').replace(/\W/g, '_')}`;
/**
 * Gộp một module và mọi module nó cần, cái được cần đứng trước. Mỗi module thành một hàm chạy ngay,
 * trả về những gì nó export; nhờ vậy tên trùng nhau không đụng nhau.
 */
function bundle(entry, done = new Map(), open = new Set()) {
  if (done.has(entry.href)) return done;
  if (open.has(entry.href)) throw new Error(`${entry.pathname} nằm trong một vòng import`);
  open.add(entry.href);
  const source = bare(fs.readFileSync(entry, 'utf8')), names = [], own = list => list.split(',').map(x => x.trim().split(/\s*:\s*/).at(-1)).filter(Boolean);
  for (const [, , from] of source.matchAll(IMPORT)) bundle(new URL(from, entry), done, open);
  const code = source
    .replace(IMPORT, (_, list, from) => `const {${list.replace(/(\w+) as (\w+)/g, '$1: $2')}} = ${idOf(new URL(from, entry))};`)
    .replace(/^export (const|(?:async )?function|class) (\w+)/gm, (_, kind, id) => { names.push(id); return `${kind} ${id}`; })
    .replace(/^export const \{([^}]+)\} = /gm, (_, list) => { names.push(...own(list)); return `const {${list}} = `; })
    .replace(/^export \{([^}]+)\};$/gm, (_, list) => { names.push(...own(list)); return ''; });
  if (/^(import|export) /m.test(code)) throw new Error(`${entry.pathname} có kiểu import/export chưa hỗ trợ`);
  return done.set(entry.href, `const ${idOf(entry)} = (() => {\n${code}\nreturn {${names.join(', ')}};\n})();`);
}

/** Trang trên claude.ai có chính sách riêng về nội dung được tải nên bỏ thẻ của bản offline, và có dòng mô tả để tìm thấy trong thư viện. */
const forClaude = html => html.replace('<html lang="vi">', '<html lang="vi" class="ai">').replace(', viewport-fit=cover', '').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n/, '')
  .replace(`<title>${NAME}</title>`, `<title>${NAME}</title>\n<meta name="claude:search" content="Trợ lý cấm chọn cho Liên Minh Huyền Thoại: Tốc Chiến (Wild Rift). Người chơi chạm vào lưới tướng hoặc gửi ảnh màn hình để nhập hai đội; Claude gợi ý chọn, cấm, trang bị và kế hoạch cho đúng trận đó, rồi trả lời câu hỏi thêm. Giao diện tối, có ảnh tướng và trang bị. Còn gọi là Strategist, draft helper, pre-match companion.">`);

/** Hai thư viện giao diện được nhúng nguyên bản, kèm giấy phép ngay trong file. */
function vendor() {
  const licence = text('assets/vendor/LICENSE-preact.txt').trim();
  if (licence.includes('*/')) throw new Error('Giấy phép có dấu đóng chú thích');
  return `/*! Preact 10.29.8, https://preactjs.com\n${licence}\n\nhtm 3.1.1, Apache-2.0, https://github.com/developit/htm */\n${VENDOR.map(n => text(`assets/vendor/${n}.js`)).join('\n')}`;
}

export function buildPage({ai = false} = {}) {
  const inline = v => JSON.stringify(v).replaceAll('<', '\\u003c');
  const fonts = JSON.parse(text('assets/fonts.json')).map(f =>
    `@font-face{font-family:"${f.family ?? 'Be Vietnam Pro'}";font-weight:${f.weight};font-display:swap;src:url(data:font/woff2;base64,${base64(`assets/${f.file}`)}) format("woff2");unicode-range:${f.range}}`).join('\n');
  // Nhúng ảnh thẳng vào chỗ dùng. Đặt trong biến CSS thì mỗi lần vẽ lại trình duyệt phải chép cả megabyte chữ, chậm hơn nhiều lần.
  const css = ['faces', 'posters', 'icons'].reduce((s, n) => s.replace(`var(--${n})`, () => `url(data:image/webp;base64,${base64(`assets/${n}.webp`)})`), `${text('ui/app.css')}${ai ? text('ui/ai.css') : ''}`);
  const code = [...bundle(at(ai ? 'ui/ai.js' : 'ui/main.js')).values()].join('\n'), start = ai ? '$ui_ai.start' : '$ui_main.start';
  const script = `${vendor()}\n(() => {\n'use strict';\n${code}\n${start}(${inline(loadData())}, ${inline(JSON.parse(text('assets/pictures.json')))});\n})();\n`;
  if (/<\/script/i.test(script)) throw new Error('Mã có thẻ đóng script, trang sẽ hỏng');
  const html = text('ui/index.html');
  const page = (ai ? forClaude(html) : html).replace('/*STYLE*/', () => `${fonts}\n${css}`).replace('/*SCRIPT*/', () => script);
  return ai ? page.replaceAll(NAME, AI_NAME) : page;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ai = process.argv.includes('--ai'), out = ai ? AI_OUT : OUT, page = buildPage({ai}), size = Buffer.byteLength(page);
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(at(OUT)) || text(OUT) !== page) throw new Error('dist/rift-strat-omega.html chưa dựng lại. Chạy: node app/build.mjs');
  } else {
    fs.mkdirSync(at('dist'), {recursive: true});
    fs.writeFileSync(at(out), page);
  }
  console.log(`${out}: ${(size / 1000).toFixed(0)} KB`);
}
