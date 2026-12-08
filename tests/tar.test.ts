import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { parseTar, findDuplicates, totalSize } from '../src/tar.ts';

function writeOctal(buffer: Buffer, value: number, start: number, length: number): void {
  const text = value.toString(8).padStart(length - 1, '0') + String.fromCharCode(0);
  buffer.write(text, start, length, 'ascii');
}

function makeTar(entries: Array<{ path: string; content?: string; type?: string }>): Buffer {
  const blocks: Buffer[] = [];
  for (const entry of entries) {
    const content = Buffer.from(entry.content ?? '', 'utf8');
    const header = Buffer.alloc(512, 0);
    header.write(entry.path, 0, 100, 'utf8');
    writeOctal(header, 0o644, 100, 8);
    writeOctal(header, 0, 108, 8);
    writeOctal(header, 0, 116, 8);
    writeOctal(header, content.length, 124, 12);
    writeOctal(header, 0, 136, 12);
    header.write('        ', 148, 8, 'ascii');
    header[156] = (entry.type ?? '0').charCodeAt(0);
    header.write('ustar' + String.fromCharCode(0), 257, 6, 'ascii');
    header.write('00', 263, 2, 'ascii');
    blocks.push(header);
    const paddedLength = Math.ceil(content.length / 512) * 512;
    if (paddedLength > 0) {
      const padded = Buffer.alloc(paddedLength, 0);
      content.copy(padded);
      blocks.push(padded);
    }
  }
  blocks.push(Buffer.alloc(1024, 0));
  return Buffer.concat(blocks);
}

test('parses entries and sizes', () => {
  const archive = makeTar([{ path: 'a.txt', content: 'hello' }, { path: 'dir/', type: '5' }]);
  const entries = parseTar(archive);
  assert.equal(entries.length, 2);
  assert.deepEqual(entries[0], { path: 'a.txt', size: 5, type: 'file' });
  assert.equal(entries[1].type, 'dir');
  assert.equal(totalSize(entries), 5);
});

test('finds duplicate paths', () => {
  const archive = makeTar([
    { path: 'dup.txt', content: 'one' },
    { path: 'dup.txt', content: 'two' },
    { path: 'unique.txt', content: 'three' },
  ]);
  const groups = findDuplicates(parseTar(archive));
  assert.deepEqual(groups, [{ path: 'dup.txt', count: 2 }]);
});

test('reads gzipped archives', () => {
  const archive = gzipSync(makeTar([{ path: 'bundle.txt', content: 'data' }]));
  const entries = parseTar(archive);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].path, 'bundle.txt');
});
