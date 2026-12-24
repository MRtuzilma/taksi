// Buyurtma tarqatish qoidalarini tekshiradi.  Ishga tushirish:  npm test
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = join(tmpdir(), 'urganchga-test.mjs');
const stubUrl = { name: 'stub-url', setup(b) { b.onResolve({ filter: /\?(url|raw)$/ }, (a) => ({ path: a.path, namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export default ""' })); } };
await build({ entryPoints: ['scripts/test-logic.ts'], bundle: true, platform: 'node', format: 'esm', jsx: 'automatic', define: { 'import.meta.env': '{}' }, banner: { js: "import{createRequire}from'node:module';const require=createRequire(import.meta.url);" }, outfile: out, logLevel: 'error', plugins: [stubUrl] });
await import(pathToFileURL(out).href);
