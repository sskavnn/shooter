// Le ciel du hub s'assombrit pour tout le groupe quand un joueur présent a de quoi, et redevient clair quand il part
import test from 'node:test';
import assert from 'node:assert/strict';
import { serveur, relais, navigateur } from './outils.js';

const site = await serveur();
test.after(() => site.ferme());

test('le ciel du hub change pour tout le groupe', { timeout: 180000 }, async (t) => {
  const r = relais(),
    N = await Promise.all([0, 1].map(() => navigateur(t, site.url, { relais: r, essai: true }))),
    [a, b] = N.map((n) => n.page);
  // le second joueur l'a, le premier non
  await b.evaluate(async () => {
    const { FINISH } = await import('./js/skins.js'),
      f = FINISH.findIndex((q) => q.secret);
    localStorage.setItem('tps-inv', JSON.stringify([0, 1, 2, 3].map((w) => w + ':' + f)));
  });
  await b.reload();
  await b.waitForFunction(() => window.ready, null, { timeout: 60000 });
  let code;
  for (const [i, p] of [a, b].entries()) {
    await p.click('#mpb');
    await p.fill('#pseudo', i ? 'Bea' : 'Ali');
    if (i) {
      await p.fill('#code', code);
      await p.click('#mpjoin button');
    } else await p.click('#mpnew');
    await p.waitForSelector('#mpin:not([hidden])', { timeout: 60000 });
    code ||= await p.textContent('#mpcode');
    await p.click('#mpgo');
  }
  await Promise.all([a, b].map((p) => p.waitForFunction(() => G.NET.count()[1] === 2, null, { timeout: 60000 })));
  const nuit = (p, n) => p.evaluate((n) => { for (let i = 0; i < n; i++) G.eclipse(0.1); return G.nuit; }, n); // prettier-ignore
  await a.waitForFunction(() => (G.eclipse(0.6), G.nuit > 0), null, { timeout: 30000 });
  assert.equal(await nuit(a, 150), 1);
  assert.equal(await nuit(b, 150), 1);
  // pendant un match, jamais
  await a.evaluate(async () => {
    const { buildMap } = await import('./js/maps.js');
    G.world(buildMap(0, 2));
  });
  assert.equal(await nuit(a, 1), 0);
  await a.evaluate(() => G.world(null));
  assert.equal(await nuit(a, 1), 1);
  await b.close();
  await a.waitForFunction(() => (G.eclipse(0.6), G.nuit === 0), null, { timeout: 60000 });
  assert.deepEqual(N[0].erreurs, []);
});
