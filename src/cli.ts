import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { parseTar, findDuplicates, totalSize } from './tar.ts';
import { formatEntry, formatDuplicates } from './format.ts';

interface CliOptions {
  archive: string;
  dupes: boolean;
}

export function parseArgs(argv: string[]): CliOptions {
  let archive = '';
  let dupes = false;
  for (const arg of argv) {
    if (arg === '--dupes') {
      dupes = true;
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown option: ${arg}`);
    } else if (!archive) {
      archive = arg;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }
  if (!archive) throw new Error('usage: tlist <archive> [--dupes]');
  return { archive, dupes };
}

export function run(argv: string[]): string {
  const options = parseArgs(argv);
  const data = readFileSync(options.archive);
  const entries = parseTar(data);
  const lines = [
    `archive: ${basename(options.archive)}`,
    `entries: ${entries.length}`,
    `bytes: ${totalSize(entries)}`,
  ];
  if (options.dupes) {
    lines.push(formatDuplicates(findDuplicates(entries)));
  } else {
    lines.push(...entries.map(formatEntry));
  }
  return lines.join(String.fromCharCode(10));
}

export function main(argv: string[] = process.argv.slice(2)): number {
  try {
    console.log(run(argv));
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    return 1;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = main();
}
