/* Copie le jeu et ses bibliothèques dans app/jeu/, pour qu'il démarre sans Internet. */
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..'),
  RACINE = join(APP, '..'),
  JEU = join(APP, 'jeu'),
  MODULES = join(APP, 'node_modules');

await rm(JEU, { recursive: true, force: true });
for (const d of ['js', 'img', 'son', 'index.html']) await cp(join(RACINE, d), join(JEU, d), { recursive: true });
await cp(join(APP, 'icone.png'), join(JEU, 'icone.png'));

let html = await readFile(join(JEU, 'index.html'), 'utf8');
const libs = [];
for (const [nom, dossiers] of [['three', ['build', 'examples/jsm']], ['jolt-physics', ['dist/jolt-physics.wasm-compat.js']]]) {
  const { version } = JSON.parse(await readFile(join(MODULES, nom, 'package.json'), 'utf8')),
    cdn = `https://cdn.jsdelivr.net/npm/${nom}@${version}/`;
  if (!html.includes(cdn)) throw new Error(`index.html ne demande pas ${nom} ${version} : mets la même version dans app/package.json.`);
  for (const d of dossiers) await cp(join(MODULES, nom, d), join(JEU, 'vendor', nom, d), { recursive: true });
  libs.push([cdn, `app://jeu/vendor/${nom}/`]);
}

// la police, prise une fois chez Google
const css = /https:\/\/fonts\.googleapis\.com\/css2[^"]+/.exec(html)?.[0];
if (css) {
  const tire = async (u) => {
    const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0 Safari/537.36' } });
    if (!r.ok) throw new Error(u + ' : ' + r.status);
    return r;
  };
  let feuille = await (await tire(css)).text(),
    n = 0;
  await mkdir(join(JEU, 'vendor', 'police'), { recursive: true });
  for (const u of new Set(feuille.match(/https:\/\/fonts\.gstatic\.com\/[^)]+/g))) {
    const f = `p${n++}.woff2`;
    await writeFile(join(JEU, 'vendor', 'police', f), Buffer.from(await (await tire(u)).arrayBuffer()));
    feuille = feuille.split(u).join(f);
  }
  await writeFile(join(JEU, 'vendor', 'police', 'police.css'), feuille);
  libs.push([css, 'app://jeu/vendor/police/police.css']);
}

for (const [de, vers] of libs) html = html.split(de).join(vers);
await writeFile(join(JEU, 'index.html'), html);
await writeFile(join(JEU, 'libs.json'), JSON.stringify(libs));
console.log('jeu copié dans app/jeu');
