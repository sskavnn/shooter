// Les mises à jour de l'application (app/maj.cjs), contre un petit serveur de fichiers rangé comme par serveur/maj.sh
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import maj from '../app/maj.cjs';

const sha = (t) => createHash('sha256').update(t).digest('hex');

test('une version publiée est téléchargée, vérifiée, et seulement ce qui change', async (t) => {
  const T = await mkdtemp(join(tmpdir(), 'maj-')),
    demandes = [],
    F = new Map(),
    s = createServer((q, r) => {
      demandes.push(q.url);
      const c = F.get(q.url);
      r.writeHead(c == null ? 404 : 200).end(c);
    });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  t.after(async () => (s.close(), s.closeAllConnections(), await rm(T, { recursive: true })));
  const publie = (v, fichiers, liste = Object.entries(fichiers).map(([f, c]) => sha(c) + '  ' + f).join('\n') + '\n') => {
    F.set('/jeu/version.json', JSON.stringify({ version: v }));
    F.set(`/jeu/${v}/fichiers.txt`, liste);
    for (const [f, c] of Object.entries(fichiers)) F.set(`/jeu/${v}/${f}`, c);
  };
  const jeu = join(T, 'jeu'),
    M = join(T, 'maj'),
    lance = (version, sources = [jeu]) => maj.telecharge({ fetch, serveur: `http://127.0.0.1:${s.address().port}/jeu/`, maj: M, version, sources });
  await mkdir(join(jeu, 'son'), { recursive: true });
  await writeFile(join(jeu, 'son/a.flac'), 'son');

  publie(2700000001, { 'index.html': 'page 1', 'js/x.js': 'un', 'son/a.flac': 'son' });
  assert.equal(await lance(2700000001), null); // déjà à jour
  assert.equal(await maj.installee(M), null);
  const o = await lance(2600000000);
  assert.deepEqual(await maj.installee(M), o);
  assert.equal(await readFile(join(o.dossier, 'son/a.flac'), 'utf8'), 'son');
  assert.ok(!demandes.some((u) => u.endsWith('a.flac'))); // repris du jeu embarqué

  publie(2700000002, { 'index.html': 'page 2', 'js/x.js': 'un' });
  F.set('/jeu/2700000002/index.html', 'coupé'); // arrivé abîmé : on garde l'ancienne
  await assert.rejects(lance(o.version, [o.dossier]), /abîmé/);
  assert.deepEqual(await maj.installee(M), o);
  F.set('/jeu/2700000002/index.html', 'page 2');
  const p = await lance(o.version, [o.dossier]);
  assert.equal(p.version, 2700000002);
  assert.deepEqual(await readdir(M), ['2700000002']); // l'ancienne est effacée

  for (const f of ['../dehors.js', 'js/../../dehors.js', '/etc/x', 'vendor/three.js']) {
    publie(2700000003, {}, sha('x') + '  ' + f + '\n');
    await assert.rejects(lance(p.version), /refusée/);
  }
});
