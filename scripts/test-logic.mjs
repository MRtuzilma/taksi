// Buyurtma tarqatish qoidalarini tekshiradi.  Ishga tushirish:  npm test
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = join(tmpdir(), 'urganchga-test.mjs');
await build({ entryPoints: ['scripts/test-logic.ts'], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error' });
await import(pathToFileURL(out).href);
