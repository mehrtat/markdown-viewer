// Build the unpacked extension into dist/ (and optionally a zip).
//   node scripts/build.mjs          -> dist/
//   node scripts/build.mjs --zip    -> dist/ + dist/markdown-viewer-<version>.zip

import { build, transform } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createWriteStream, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZipArchive } from 'archiver';
import { themeCss } from '../src/themes.js';
import { FONT_BASE_MARKER, fontCss } from '../src/fonts.js';
import { FONT_SOURCES } from './font-sources.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const nm = (...p) => join(root, 'node_modules', ...p);
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const wantZip = process.argv.includes('--zip');

await rm(dist, { recursive: true, force: true });
await mkdir(join(dist, 'vendor'), { recursive: true });
await mkdir(join(dist, 'licenses'), { recursive: true });
await mkdir(join(dist, 'fonts'), { recursive: true });

// --- CSS: the generated font faces (src/fonts.js) and theme sets (src/themes.js) + our stylesheet, inlined into the content script
const own = await readFile(join(root, 'src', 'style.css'), 'utf8');
const css = (
  await transform(`${fontCss()}\n${themeCss()}\n${own}`, {
    loader: 'css',
    minify: true,
  })
).code;

// --- editor page stylesheet: the same CSS with the font files next to it, then the page's own rules
const editorOwn = await readFile(join(root, 'src', 'editor.css'), 'utf8');
const editorCss = css.replaceAll(FONT_BASE_MARKER, 'fonts/') + (await transform(editorOwn, { loader: 'css', minify: true })).code;
await writeFile(join(dist, 'editor.css'), editorCss);
await cp(join(root, 'src', 'editor.html'), join(dist, 'editor.html'));

// --- JS bundles
await build({
  entryPoints: {
    content: join(root, 'src', 'content.js'),
    early: join(root, 'src', 'early.js'),
    background: join(root, 'src', 'background.js'),
    editor: join(root, 'src', 'editor.js'),
  },
  outdir: dist,
  bundle: true,
  format: 'iife',
  target: 'chrome102',
  minify: true,
  legalComments: 'none',
  define: { __CSS__: JSON.stringify(css) },
  logLevel: 'warning',
});

// --- manifest, locales, icons
const manifest = (await readFile(join(root, 'src', 'manifest.json'), 'utf8')).replace('__VERSION__', pkg.version);
await writeFile(join(dist, 'manifest.json'), manifest);
await cp(join(root, '_locales'), join(dist, '_locales'), { recursive: true });
if (existsSync(join(root, 'assets', 'icons'))) await cp(join(root, 'assets', 'icons'), join(dist, 'icons'), { recursive: true });

// --- vendored files copied from npm packages
await cp(nm('mermaid', 'dist', 'mermaid.min.js'), join(dist, 'vendor', 'mermaid.min.js'));
for (const [id, src] of Object.entries(FONT_SOURCES)) {
  for (const [out, parts] of Object.entries(src.files)) {
    if (!existsSync(nm(...parts))) throw new Error(`font file missing for ${id}: ${parts.join('/')}`);
    await cp(nm(...parts), join(dist, 'fonts', out));
  }
}

// --- licenses of everything that ships (bundled or copied)
const licenses = {
  mermaid: nm('mermaid', 'LICENSE'),
  marked: nm('marked', 'LICENSE'),
  dompurify: nm('dompurify', 'LICENSE'),
  'highlight.js': nm('highlight.js', 'LICENSE'),
  'marked-gfm-heading-id': nm('marked-gfm-heading-id', 'LICENSE'),
};
for (const [id, src] of Object.entries(FONT_SOURCES)) licenses[src.pkg.replace('@fontsource/', 'fontsource-')] = nm(...src.licenseFile);
for (const [name, file] of Object.entries(licenses)) {
  if (!existsSync(file)) throw new Error(`license file missing for ${name}: ${file}`);
  await cp(file, join(dist, 'licenses', `${name}-LICENSE.txt`));
}

// the project's own licence ships next to the third-party ones
await cp(join(root, 'LICENSE'), join(dist, 'LICENSE'));

console.log(`built dist/ (version ${pkg.version})`);

// --- zip
if (wantZip) {
  const zipPath = join(dist, `markdown-viewer-${pkg.version}.zip`);
  await new Promise((res, rej) => {
    const out = createWriteStream(zipPath);
    const zip = new ZipArchive({ zlib: { level: 9 } });
    out.on('close', res);
    zip.on('error', rej);
    zip.pipe(out);
    zip.glob('**/*', { cwd: dist, ignore: ['*.zip'] });
    zip.finalize();
  });
  console.log(`packaged ${zipPath}`);
}
