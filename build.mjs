// Bundles src/main.js (with three.js) into a hashed file and writes dist/index.html pointing at it.
import { build } from 'esbuild';
import { readFile, writeFile, rm } from 'node:fs/promises';
import { basename } from 'node:path';

await rm('dist', { recursive: true, force: true });
const { metafile } = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2020',
  entryNames: '[name]-[hash]',
  outdir: 'dist',
  metafile: true,
  legalComments: 'linked',
});
const js = Object.keys(metafile.outputs).find(f => f.endsWith('.js'));
const html = await readFile('src/index.html', 'utf8');
if (!html.includes('src="main.js"')) throw new Error('src/index.html must load main.js');
await writeFile('dist/index.html', html.replace('src="main.js"', `src="${basename(js)}"`));
console.log(`built dist/index.html + ${js} (${metafile.outputs[js].bytes} bytes)`);
