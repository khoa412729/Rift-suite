// File dựng ra: còn đủ giấy phép, và chỉ bỏ những gì người dùng không cần tới.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPage, bare} from '../build.mjs';

test('cả bản offline và bản dùng với AI đều còn giấy phép của thư viện', () => {
  for (const ai of [false, true]) {
    assert.match(buildPage({ai}), /The MIT License[\s\S]+Copyright \(c\) 2015-present Jason Miller/, ai ? 'AI' : 'offline');
  }
});

test('bản offline tên là Rift Strat Ω, bản dùng với AI tên là Rift Strat AI, ở mọi chỗ người chơi thấy tên', () => {
  for (const [ai, name, other] of [[false, 'Rift Strat Ω', 'Rift Strat AI'], [true, 'Rift Strat AI', 'Rift Strat Ω']]) {
    const page = buildPage({ai});
    for (const part of [`<title>${name}</title>`, `<h1>${name}<small>`, `<h1>${name}</h1>`, `${name} cần JavaScript`, `${name} là dự án của người hâm mộ`]) assert.ok(page.includes(part), `${ai ? 'AI' : 'offline'}: ${part}`);
    assert.ok(!page.includes(other), `${ai ? 'AI' : 'offline'}: còn tên ${other}`);
    assert.ok(!page.includes('Rift Suite'), `${ai ? 'AI' : 'offline'}: còn tên Rift Suite`);
  }
});

test('khi dựng chỉ bỏ dòng chú thích đứng riêng, không đụng tới mã và chữ', () => {
  assert.equal(bare("const f = x => {\n  if (x)\n\treturn 1;\n};\n"), "const f = x => {\nif (x)\nreturn 1;\n};\n");
  assert.equal(bare("// đầu\nconst a = 1; // cuối dòng\n  /** một dòng */\nconst u = 'https://x';\n/**\n * nhiều dòng\n */\nconst b = `\nchữ // giữ`;\n"), "const a = 1; // cuối dòng\nconst u = 'https://x';\nconst b = `\nchữ // giữ`;\n");
});
