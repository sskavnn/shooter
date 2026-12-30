// Une finition peut avoir sa propre fin de match : on la revoit depuis l'équipement, puis on retrouve le menu
import test from 'node:test';
import assert from 'node:assert/strict';
import { serveur, navigateur } from './outils.js';

const site = await serveur();
test.after(() => site.ferme());

test('revoir sa fin de match depuis le menu', { timeout: 120000 }, async (t) => {
  const { page, erreurs } = await navigateur(t, site.url, { essai: true });
  await page.evaluate(async () => {
    const { FINISH } = await import('./js/skins.js'),
      f = FINISH.findIndex((q) => q.secret);
    localStorage.setItem('tps-inv', JSON.stringify([0, 1, 2, 3].map((w) => w + ':' + f)));
    localStorage.setItem('tps-eq', JSON.stringify([f, f, f, f]));
  });
  await page.reload();
  await page.waitForFunction(() => window.ready, null, { timeout: 60000 });
  const r = await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; // le test avance le temps lui-même
    document.querySelector('#mnav [data-s=equip]').click();
    document.querySelector('[data-tab=armes]').click();
    const vu = () => ({ film: G.REEL.on, menu: !document.querySelector('#menu').hidden, fin: document.querySelector('#film').classList.contains('rite') }),
      va = (s) => { for (let i = 0; i < s * 30; i++) (G.tick(1 / 30), G.REEL.on && G.REEL.cam(1 / 30)); }, // prettier-ignore
      E = {};
    document.querySelector('#gniv button').click();
    E.debut = vu();
    va(6);
    E.milieu = vu();
    va(5);
    E.apres = vu();
    // et l'on peut couper avec Espace
    document.querySelector('#gniv button').click();
    va(1);
    G.press('Space');
    G.tick(1 / 30);
    G.release('Space');
    E.coupe = vu();
    return E;
  });
  assert.deepEqual(r.debut, { film: true, menu: false, fin: false });
  assert.deepEqual(r.milieu, { film: true, menu: false, fin: true });
  assert.deepEqual(r.apres, { film: false, menu: true, fin: false });
  assert.deepEqual(r.coupe, { film: false, menu: true, fin: false });
  assert.deepEqual(erreurs, []);
});
