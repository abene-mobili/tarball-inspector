import { gunzipSync } from 'node:zlib';

export interface TarEntry {
  path: string;
  size: number;
  type: string;
}

export interface DuplicateGroup {
  path: string;
  count: number;
}

const BLOCK_SIZE = 512;
const NAME_END = 100;
const PREFIX_START = 345;
const PREFIX_END = 500;
const SIZE_START = 124;
const SIZE_END = 136;
const TYPE_OFFSET = 156;

function readString(buffer: Buffer, start: number, end: number): string {
  const slice = buffer.subarray(start, end);
  const zero = slice.indexOf(0);
  const actual = zero === -1 ? slice : slice.subarray(0, zero);
  return actual.toString('utf8').trim();
}

function readOctal(buffer: Buffer, start: number, end: number): number {
  const text = readString(buffer, start, end);
  if (text.length === 0) return 0;
  const value = Number.parseInt(text, 8);
  return Number.isFinite(value) ? value : 0;
}

function isZeroBlock(block: Buffer): boolean {
  for (const byte of block) {
    if (byte !== 0) return false;
  }
  return true;
}

export function decompressIfNeeded(data: Buffer): Buffer {
  if (data.length >= 2 && data[0] === 0x1f && data[1] === 0x8b) {
    return gunzipSync(data);
  }
  return data;
}

function entryPath(header: Buffer): string {
  const name = readString(header, 0, NAME_END);
  const prefix = readString(header, PREFIX_START, PREFIX_END);
  return prefix ? `${prefix}/${name}` : name;
}

export function parseTar(data: Buffer): TarEntry[] {
  const buffer = decompressIfNeeded(data);
  const entries: TarEntry[] = [];
  let offset = 0;
  while (offset + BLOCK_SIZE <= buffer.length) {
    const header = buffer.subarray(offset, offset + BLOCK_SIZE);
    if (isZeroBlock(header)) break;
    const path = entryPath(header);
    const size = readOctal(header, SIZE_START, SIZE_END);
    const rawType = header[TYPE_OFFSET];
    const typeFlag = rawType === 0 ? '0' : String.fromCharCode(rawType);
    const type = typeFlag === '5' ? 'dir' : typeFlag === '2' ? 'symlink' : 'file';
    entries.push({ path, size, type });
    const dataBlocks = Math.ceil(size / BLOCK_SIZE);
    offset += BLOCK_SIZE + dataBlocks * BLOCK_SIZE;
  }
  return entries;
}

export function findDuplicates(entries: TarEntry[]): DuplicateGroup[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    counts.set(entry.path, (counts.get(entry.path) ?? 0) + 1);
  }
  const groups: DuplicateGroup[] = [];
  for (const [path, count] of counts) {
    if (count > 1) groups.push({ path, count });
  }
  groups.sort((a, b) => a.path.localeCompare(b.path));
  return groups;
}

export function totalSize(entries: TarEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.size, 0);
}
