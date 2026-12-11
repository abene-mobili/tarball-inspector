import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs } from '../src/cli.ts';
import { formatEntry, formatDuplicates } from '../src/format.ts';

test('parses archive and dupes flag', () => {
  assert.deepEqual(parseArgs(['bundle.tar.gz', '--dupes']), { archive: 'bundle.tar.gz', dupes: true });
});

test('rejects missing archive', () => {
  assert.throws(() => parseArgs([]), /usage/);
});

test('formats entry rows', () => {
  assert.equal(formatEntry({ path: 'a.txt', size: 12, type: 'file' }), '-       12  a.txt');
});

test('formats duplicate groups', () => {
  assert.equal(formatDuplicates([{ path: 'x.txt', count: 2 }]), 'duplicate paths:' + String.fromCharCode(10) + 'x.txt x2');
});
