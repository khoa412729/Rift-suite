// Gộp dữ liệu, mã, ảnh và phông chữ thành một file: node app/build.mjs
// Kiểm tra file đã dựng có khớp với mã nguồn không: node app/build.mjs --check
// Dựng bản dùng với AI để đăng lên claude.ai: node app/build.mjs --ai (file này không đưa vào Git)
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const at = p => new URL(p, import.meta.url);
const text = p => fs.readFileSync(at(p), 'utf8');
const base64 = p => fs.readFileSync(at(p)).toString('base64');
const TABLES = ['champions', 'abilities', 'rhythm', 'builds', 'items', 'runes', 'spells', 'counters', 'synergies', 'duels', 'heroes', 'patches', 'map', 'meta'];
const MODULES = ['base', 'patch', 'team', 'lab', 'pick', 'draft', 'build', 'map', 'play', 'view', 'ui'];
const AI = ['ask', 'ai'], AI_OUT = 'dist/rift-strat-ai.html', OUT = 'dist/rift-suite.html', LIMIT = 2_500_000;

export const loadData = () => Object.fromEntries(TABLES.map(t => [t, JSON.parse(text(`data/${t}.json`))]));

/** Mỗi module thành một hàm chạy ngay, trả về những gì nó export; nhờ vậy tên trùng nhau không đụng nhau. */
function bundle(name) {
  const names = [];
  const code = text(`src/${name}.js`)
    .replace(/^import \{([^}]+)\} from '\.\/(\w+)\.js';$/gm, 'const {$1} = $$$2;')
    .replace(/^export (const|function) (\w+)/gm, (_, kind, id) => { names.push(id); return `${kind} ${id}`; });
  if (/^(import|export) /m.test(code)) throw new Error(`${name}.js có kiểu import/export chưa hỗ trợ`);
  return `const $${name} = (() => {\n${code}\nreturn {${names.join(', ')}};\n})();`;
}

/** Trang trên claude.ai có chính sách riêng về nội dung được tải nên bỏ thẻ của bản offline, và có dòng mô tả để tìm thấy trong thư viện. */
const forClaude = html => html.replace('<html lang="vi">', '<html lang="vi" class="ai">').replace(', viewport-fit=cover', '').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n/, '')
  .replace('<title>Rift Suite</title>', '<title>Rift Strat AI</title>\n<meta name="claude:search" content="Trợ lý cấm chọn cho Liên Minh Huyền Thoại: Tốc Chiến (Wild Rift). Người chơi chạm vào lưới tướng hoặc gửi ảnh màn hình để nhập hai đội; Claude gợi ý chọn, cấm, trang bị và kế hoạch cho đúng trận đó, rồi trả lời câu hỏi thêm. Giao diện tối, có ảnh tướng và trang bị. Còn gọi là Strategist, draft helper, pre-match companion.">');

export function buildPage({ai = false} = {}) {
  const inline = v => JSON.stringify(v).replaceAll('<', '\\u003c');
  const fonts = JSON.parse(text('assets/fonts.json')).map(f =>
    `@font-face{font-family:"Be Vietnam Pro";font-weight:${f.weight};font-display:swap;src:url(data:font/woff2;base64,${base64(`assets/${f.file}`)}) format("woff2");unicode-range:${f.range}}`).join('\n');
  // Nhúng ảnh thẳng vào chỗ dùng. Đặt trong biến CSS thì mỗi lần vẽ lại trình duyệt phải chép cả megabyte chữ, chậm hơn nhiều lần.
  const css = ['faces', 'posters', 'icons'].reduce((s, n) => s.replace(`var(--${n})`, () => `url(data:image/webp;base64,${base64(`assets/${n}.webp`)})`), `${text('src/style.css')}${ai ? text('src/ai.css') : ''}`);
  const style = `${fonts}\n${css}`;
  const script = `'use strict';\n${[...MODULES, ...ai ? AI : []].map(bundle).join('\n')}\n$ui.start(${inline(loadData())}, ${inline(JSON.parse(text('assets/pictures.json')))}${ai ? ', $ai.mount' : ''});\n`;
  const html = text('src/index.html');
  return (ai ? forClaude(html) : html).replace('/*STYLE*/', () => style).replace('/*SCRIPT*/', () => script);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ai = process.argv.includes('--ai'), out = ai ? AI_OUT : OUT, page = buildPage({ai}), size = Buffer.byteLength(page);
  if (size >= LIMIT) throw new Error(`File nặng ${size} byte, quá 2,5 MB`);
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(at(OUT)) || text(OUT) !== page) throw new Error('dist/rift-suite.html chưa dựng lại. Chạy: node app/build.mjs');
  } else {
    fs.mkdirSync(at('dist'), {recursive: true});
    fs.writeFileSync(at(out), page);
  }
  console.log(`${out}: ${(size / 1000).toFixed(0)} KB`);
}
