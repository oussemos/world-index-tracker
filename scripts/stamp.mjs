// Run on the site right before publishing: adds a fingerprint of its content to the address
// of every stylesheet and script. GitHub Pages lets browsers keep files for ten minutes, so
// without this a visitor can get the new page with the old styles and scripts.
//
//   node scripts/stamp.mjs <site directory>
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export function stampPage(html, versions) {
  const stamped = (path) => `${path}?v=${versions[path]}`;
  const replace = (text, from, to) => {
    if (text.split(from).length !== 2) throw new Error(`Expected exactly one ${from} in index.html`);
    return text.replace(from, () => to);
  };
  // Scripts import each other by plain name; the import map points those at the stamped address.
  const scripts = Object.keys(versions).filter((path) => path.endsWith('.js'));
  const imports = Object.fromEntries(scripts.map((path) => [`./${path}`, `./${stamped(path)}`]));
  const entry = '<script type="module" src="js/app.js"></script>';
  html = replace(html, 'href="styles.css"', `href="${stamped('styles.css')}"`);
  return replace(html, entry,
    `<script type="importmap">${JSON.stringify({ imports })}</script>\n<script type="module" src="${stamped('js/app.js')}"></script>`);
}

if (import.meta.main) {
  const site = process.argv[2];
  if (!site) throw new Error('Usage: node scripts/stamp.mjs <site directory>');
  const paths = ['styles.css', ...(await readdir(join(site, 'js'))).filter((file) => file.endsWith('.js')).sort().map((file) => `js/${file}`)];
  const versions = {};
  for (const path of paths) {
    versions[path] = createHash('sha256').update(await readFile(join(site, path))).digest('hex').slice(0, 10);
  }
  const page = join(site, 'index.html');
  await writeFile(page, stampPage(await readFile(page, 'utf8'), versions));
  console.log(`Stamped ${paths.length} files`);
}
