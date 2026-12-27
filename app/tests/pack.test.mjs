// File dựng ra: còn đủ giấy phép, và chỉ bỏ những gì người dùng không cần tới.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPage, bare} from '../build.mjs';

test('cả bản offline và bản dùng với AI đều còn giấy phép của thư viện', () => {
  for (const ai of [false, true]) {
    assert.match(buildPage({ai}), /The MIT License[\s\S]+Copyright \(c\) 2015-present Jason Miller/, ai ? 'AI' : 'offline');
  }
});

test('khi dựng chỉ bỏ dòng chú thích đứng riêng, không đụng tới mã và chữ', () => {
  assert.equal(bare("const f = x => {\n  if (x)\n\treturn 1;\n};\n"), "const f = x => {\nif (x)\nreturn 1;\n};\n");
  assert.equal(bare("// đầu\nconst a = 1; // cuối dòng\n  /** một dòng */\nconst u = 'https://x';\n/**\n * nhiều dòng\n */\nconst b = `\nchữ // giữ`;\n"), "const a = 1; // cuối dòng\nconst u = 'https://x';\nconst b = `\nchữ // giữ`;\n");
});
