# tarball-inspector

Lists entries in tar and gzipped tar archives, prints each entry size, and can report paths that occur more than once. It reads ustar headers directly and uses Node built-in zlib for gzip input.

The default mode prints one line per entry. The `--dupes` mode prints archive totals followed by duplicate groups.

`node --experimental-strip-types src/cli.ts bundle.tar.gz --dupes`

Archive totals report entry count and summed file size.

Tests live in `tests/` and use the Node test runner with `node:test`.
