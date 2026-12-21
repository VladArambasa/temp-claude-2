#!/usr/bin/env node
// Bundles the game into dist/web: one minified JavaScript file, the page, the
// stylesheet, fonts and icons. This folder is what the desktop launcher embeds,
// it can be hosted on any static web server as-is, and because the bundle is a
// classic script (not a module) index.html also opens straight from the disk.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist', 'web');
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

await build({
  entryPoints: [path.join(root, 'src', 'main.js')],
  bundle: true,
  format: 'iife',
  minify: true,
  target: ['es2020', 'chrome90', 'firefox90', 'safari15'],
  outfile: path.join(out, 'game.js'),
  alias: { three: path.join(root, 'vendor', 'three', 'three.module.js') },
  define: { 'globalThis.WOZ_BUILD': JSON.stringify(version) },
  legalComments: 'eof',
  logLevel: 'warning',
});

// the page: no import map, one classic deferred script
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
html = html.replace(/\s*<script type="importmap">[\s\S]*?<\/script>/, '');
html = html.replace('<script type="module" src="src/main.js"></script>', '<script defer src="game.js"></script>');
fs.writeFileSync(path.join(out, 'index.html'), html);

const copy = (rel) => {
  const src = path.join(root, rel), dst = path.join(out, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.cpSync(src, dst, { recursive: true });
};
copy('styles/main.css');
copy('assets/fonts');
for (const f of ['icon-64.png', 'icon-256.png']) copy('assets/icons/' + f);
fs.copyFileSync(path.join(root, 'vendor', 'three', 'LICENSE'), path.join(out, 'THREE-LICENSE.txt'));

const size = (p) => fs.statSync(p).size;
console.log(`dist/web built: game.js ${(size(path.join(out, 'game.js')) / 1024).toFixed(0)} KB (v${version})`);
