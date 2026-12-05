import type { DuplicateGroup, TarEntry } from './tar.ts';

export function formatEntry(entry: TarEntry): string {
  const kind = entry.type === 'dir' ? 'd' : entry.type === 'symlink' ? 'l' : '-';
  return `${kind} ${String(entry.size).padStart(8)}  ${entry.path}`;
}

export function formatDuplicates(groups: DuplicateGroup[]): string {
  if (groups.length === 0) return 'no duplicate paths';
  const lines = groups.map((group) => `${group.path} x${group.count}`);
  return ['duplicate paths:', ...lines].join(String.fromCharCode(10));
}
