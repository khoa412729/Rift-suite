// File dựng ra: đủ nhẹ cho cả hai bản, và chỉ bỏ những gì người dùng không cần tới.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPage, bare} from '../build.mjs';

test('cả bản offline và bản dùng với AI đều nhẹ hơn 2,5 MB, giấy phép của thư viện vẫn còn', () => {
  for (const ai of [false, true]) {
    const page = buildPage({ai});
    assert.ok(Buffer.byteLength(page) < 2_500_000, `${ai ? 'AI' : 'offline'}: ${Buffer.byteLength(page)}`);
    assert.match(page, /The MIT License[\s\S]+Copyright \(c\) 2015-present Jason Miller/);
  }
});

test('khi dựng chỉ bỏ dòng chú thích đứng riêng, không đụng tới mã và chữ', () => {
  assert.equal(bare("const f = x => {\n  if (x)\n\treturn 1;\n};\n"), "const f = x => {\nif (x)\nreturn 1;\n};\n");
  assert.equal(bare("// đầu\nconst a = 1; // cuối dòng\n  /** một dòng */\nconst u = 'https://x';\n/**\n * nhiều dòng\n */\nconst b = `\nchữ // giữ`;\n"), "const a = 1; // cuối dòng\nconst u = 'https://x';\nconst b = `\nchữ // giữ`;\n");
});
