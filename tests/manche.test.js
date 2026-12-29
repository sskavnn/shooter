// Lancer : npm install (une fois), puis npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { serveur, relais, navigateur } from './outils.js';

const site = await serveur();
test.after(() => site.ferme());

test('le jeu démarre sans erreur', { timeout: 120000 }, async (t) => {
  const { page, erreurs } = await navigateur(t, site.url);
  await page.click('#play');
  await page.waitForFunction(() => document.body.classList.contains('on') && document.querySelector('#vit').textContent.includes('100'));
  assert.deepEqual(erreurs, []);
});

test('deux joueurs se retrouvent dans un groupe et jouent une manche', { timeout: 240000 }, async (t) => {
  const r = relais(),
    [chef, ami] = await Promise.all([0, 1].map(() => navigateur(t, site.url, { relais: r, essai: true })));
  const A = chef.page,
    B = ami.page,
    tous = (f, arg) => Promise.all([A, B].map((p) => p.waitForFunction(f, arg, { timeout: 60000 })));

  // le chef crée le groupe, son ami entre le code ; le match est réglé d'avance, comme si le chef l'avait déjà choisi
  await A.evaluate(() => localStorage.setItem('tps-match', JSON.stringify({ mode: 'elim', map: 0, f: 1, bt: 1, vu: 'fps' })));
  await A.click('#mpb');
  await A.fill('#pseudo', 'Chef');
  await A.click('#mpnew');
  await A.waitForSelector('#mpin:not([hidden])');
  const code = await A.textContent('#mpcode');
  await A.click('#mpgo');
  await B.click('#mpb');
  await B.fill('#pseudo', 'Ami');
  await B.fill('#code', code);
  await B.click('#mpjoin button');
  await B.waitForSelector('#mpin:not([hidden])', { timeout: 60000 });
  await B.click('#mpgo');
  await tous(() => G.NET.count()[1] === 2);

  // tous les deux prêts : décompte, puis combat
  await A.keyboard.press('KeyG');
  await B.keyboard.press('KeyG');
  await tous(() => G.NET.M.ph === 'play' && G.NET.M.n === 1);
  assert.deepEqual(await A.evaluate(() => G.NET.players().map((p) => p.n).sort()), ['Ami', 'Chef']);

  // le chef est posé à trois mètres de son ami, du premier côté sans obstacle, puis il le vise et clique jusqu'à l'éliminer
  const cible = await B.evaluate(() => ({ ...G.P.p }));
  await A.evaluate(async (p) => {
    const { los } = await import('./js/level.js'),
      a = [0, 1, 2, 3, 4, 5, 6, 7]
        .map((k) => (k * Math.PI) / 4)
        .find((a) => [0.5, 1.6].every((h) => los({ x: p.x, y: p.y + h, z: p.z }, { x: p.x + Math.sin(a) * 3, y: p.y + h, z: p.z + Math.cos(a) * 3 })));
    G.tp([p.x + Math.sin(a) * 3, p.y, p.z + Math.cos(a) * 3, a]);
  }, cible);
  await A.mouse.move(320, 180);
  for (const fin = Date.now() + 45000; (await A.evaluate(() => G.NET.M.ph)) === 'play'; ) {
    assert.ok(Date.now() < fin, 'le chef n’a pas réussi à éliminer son ami');
    await A.evaluate((p) => {
      const o = G.cam.position;
      G.yaw = Math.atan2(o.x - p.x, o.z - p.z);
      G.pitch = Math.atan2(p.y + 1.2 - o.y, Math.hypot(p.x - o.x, p.z - o.z));
    }, cible);
    await A.waitForTimeout(150);
    await A.mouse.down();
    await A.waitForTimeout(80);
    await A.mouse.up();
    await A.waitForTimeout(150);
  }

  // les deux écrans sont d'accord sur le résultat, puis la manche suivante arrive
  await tous(() => G.NET.M.ph === 'end');
  const score = (p) => p.evaluate(() => ({ annonce: document.querySelector('#toast b').textContent, score: document.querySelector('#toast span').textContent }));
  assert.deepEqual(await score(A), { annonce: 'Manche gagnée', score: '1 à 0' });
  assert.deepEqual(await score(B), { annonce: 'Manche perdue', score: '0 à 1' });
  await tous(() => G.NET.M.n === 2);
  assert.deepEqual(chef.erreurs, []);
  assert.deepEqual(ami.erreurs, []);
});
