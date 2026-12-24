'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { coverage, inspectHeader, parseIndex } = require('./inspect.cjs');

const a = 'a'.repeat(32) + '.vfs';
const b = 'b'.repeat(32) + '.vfs';
const c = 'c'.repeat(32) + '.vfs';

test('parses the complete index and rejects invalid entries', () => {
  assert.deepEqual(parseIndex(Buffer.from(a + ',' + a.toUpperCase() + ',' + b + '\r\n')), new Set([a, b]));
  assert.throws(() => parseIndex(Buffer.from(a + ',bad')), /Unsupported VFS index syntax/);
  assert.throws(() => parseIndex(Buffer.from(a + ',')), /Unsupported VFS index syntax/);
});

test('counts a VFS basename shared by the two indexes once in the union', () => {
  assert.deepEqual(coverage(new Set([a, b]), new Set([b, c]), new Set([b, c])), {
    lv: { referenced: 2, found: 1 },
    lc: { referenced: 2, found: 2 },
    union: { referenced: 3, found: 2, missing: 1 },
  });
});

test('checks the offset and size against the observed layout', () => {
  const prefix = Buffer.alloc(16);
  prefix.writeUInt32LE(20, 4);
  prefix.writeUInt32LE(36, 8);
  prefix.writeUInt32LE(50, 12);
  assert.equal(inspectHeader(prefix, 50).status, 'consistent_with_sample_layout');
  assert.equal(inspectHeader(prefix, 49).status, 'layout_mismatch');
  prefix.writeUInt32LE(35, 8);
  assert.equal(inspectHeader(prefix, 50).status, 'layout_mismatch');
  assert.equal(inspectHeader(prefix.subarray(0, 15), 50).status, 'short_header');
});
