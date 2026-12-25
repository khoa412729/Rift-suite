// Gộp dữ liệu, mã, ảnh và phông chữ thành một file: node app/build.mjs
// Kiểm tra file đã dựng có khớp với mã nguồn không: node app/build.mjs --check
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

const at = p => new URL(p, import.meta.url);
const text = p => fs.readFileSync(at(p), 'utf8');
const base64 = p => fs.readFileSync(at(p)).toString('base64');
const TABLES = ['champions', 'abilities', 'builds', 'items', 'runes', 'spells', 'counters', 'synergies', 'duels', 'heroes', 'patches', 'meta'];
const MODULES = ['base', 'patch', 'team', 'lab', 'pick', 'draft', 'build', 'play', 'view', 'ui'];
const OUT = 'dist/rift-suite.html', LIMIT = 2_500_000;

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

export function buildPage() {
  const inline = v => JSON.stringify(v).replaceAll('<', '\\u003c');
  const fonts = JSON.parse(text('assets/fonts.json')).map(f =>
    `@font-face{font-family:"Be Vietnam Pro";font-weight:${f.weight};font-display:swap;src:url(data:font/woff2;base64,${base64(`assets/${f.file}`)}) format("woff2");unicode-range:${f.range}}`).join('\n');
  // Nhúng ảnh thẳng vào chỗ dùng. Đặt trong biến CSS thì mỗi lần vẽ lại trình duyệt phải chép cả megabyte chữ, chậm hơn nhiều lần.
  const css = ['faces', 'posters', 'icons'].reduce((s, n) => s.replace(`var(--${n})`, () => `url(data:image/webp;base64,${base64(`assets/${n}.webp`)})`), text('src/style.css'));
  const style = `${fonts}\n${css}`;
  const script = `'use strict';\n${MODULES.map(bundle).join('\n')}\n$ui.start(${inline(loadData())}, ${inline(JSON.parse(text('assets/pictures.json')))});\n`;
  return text('src/index.html').replace('/*STYLE*/', () => style).replace('/*SCRIPT*/', () => script);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const page = buildPage(), size = Buffer.byteLength(page);
  if (size >= LIMIT) throw new Error(`File nặng ${size} byte, quá 2,5 MB`);
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(at(OUT)) || text(OUT) !== page) throw new Error('dist/rift-suite.html chưa dựng lại. Chạy: node app/build.mjs');
  } else {
    fs.mkdirSync(at('dist'), {recursive: true});
    fs.writeFileSync(at(OUT), page);
  }
  console.log(`${OUT}: ${(size / 1000).toFixed(0)} KB`);
}
