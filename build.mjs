// Build: bundle + transpile to ES2015 for older phones, copy static files into docs/ (served by GitHub Pages).
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';

const OUT = 'docs';
const watch = process.argv.includes('--watch');
const dev = process.argv.includes('--dev');
fs.mkdirSync(path.join(OUT, 'fonts'), { recursive: true });

const V = Date.now().toString(36);
function copyStatic() {
  fs.writeFileSync(path.join(OUT, 'index.html'), fs.readFileSync('src/index.html', 'utf8').replace(/__V__/g, V));
  fs.copyFileSync('src/style.css', path.join(OUT, 'style.css'));
  const fdir = 'node_modules/@fontsource/pixelify-sans/files';
  for (const w of ['400', '700']) for (const ext of ['woff2', 'woff']) {
    const f = `pixelify-sans-latin-${w}-normal.${ext}`;
    fs.copyFileSync(path.join(fdir, f), path.join(OUT, 'fonts', f));
  }
  const lic = 'node_modules/@fontsource/pixelify-sans/LICENSE';
  if (fs.existsSync(lic)) fs.copyFileSync(lic, path.join(OUT, 'fonts', 'OFL-LICENSE.txt'));
  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({
    name: 'Orebit', short_name: 'Orebit', start_url: '.', display: 'fullscreen', orientation: 'landscape',
    background_color: '#0c0a1c', theme_color: '#1e1a36',
    icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }]
  }, null, 1));
}

const opts = {
  entryPoints: ['src/main.js'], bundle: true, outfile: path.join(OUT, 'game.js'), format: 'iife',
  target: ['es2015', 'chrome58', 'safari11', 'firefox57'], minify: !dev, sourcemap: dev, legalComments: 'none',
  logLevel: 'info'
};

copyStatic();
if (watch) {
  const ctx = await esbuild.context(opts);
  await ctx.watch();
  console.log('watching…');
} else {
  await esbuild.build(opts);
  const kb = (fs.statSync(path.join(OUT, 'game.js')).size / 1024).toFixed(1);
  console.log(`built docs/game.js (${kb} KB)`);
}
