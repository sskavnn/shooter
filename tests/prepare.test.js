// Les effets se préparent à part (js/prepare.js) : rien n'est fabriqué au moment où un skin apparaît
import test from 'node:test';
import assert from 'node:assert/strict';
import { serveur, navigateur } from './outils.js';
import { createSaccades } from '../js/saccades.js';

const site = await serveur();
test.after(() => site.ferme());

test('relevé des saccades : seules les images longues, avec ce que faisait la précédente', () => {
  const S = createSaccades({ version: 'x', carte: () => 'Carte' }),
    e = (ou) => ({ calcul: 1, dessin: 60, prog: 2, tex: 0, prep: 0, joueurs: 3, ou });
  for (let i = 0; i < 100; i++) S.note(10, e('hub'), i * 10);
  S.note(80, e('après'), 2000);
  S.saute();
  S.note(9000, e('retour'), 11000); // onglet caché : ça ne compte pas
  assert.equal(S.total, 1);
  const t = S.texte('Beau');
  assert.match(t, /1 saccades de plus de 50 ms · la pire : 80 ms/);
  assert.match(t, /\| 80 \| 1 \| 60 \| 2 \| 0 \| 0 \| 3 \| hub$/);
});

test('skin en fond, tenue gardée, un effet de mains par matière', { timeout: 120000 }, async (t) => {
  const { page, erreurs } = await navigateur(t, site.url, { essai: true });
  const r = await page.evaluate(async () => {
    window.requestAnimationFrame = () => 0;
    const W = WebGL2RenderingContext.prototype,
      lie = W.linkProgram,
      E = {},
      PR = await import('./js/prepare.js'),
      { FINISH } = await import('./js/skins.js'),
      { numero } = await import('./js/effets-mains.js');
    let n = 0;
    W.linkProgram = function (p) {
      n++;
      return lie.call(this, p);
    };
    const fini = async () => {
      while (PR.enCours()) (PR.avance(), await new Promise((f) => setTimeout(f, 2)));
    };
    G.play();
    G.setQ(0);
    G.kit([0, 1, 2]);
    G.X.view = 'tps';
    for (let i = 0; i < 20; i++) (G.tick(1 / 60), G.render(1 / 60));
    await fini();
    n = 0;
    for (const s of [1, 2, 1]) ((G.X.skin = s), G.wear(), G.render(1 / 60));
    E.tenues = n;
    const f = FINISH.findIndex((q) => q.leg === 'prisme'),
      arme = () => G.pm.guns.fusil[0],
      peau = () => { let m; arme().traverse((o) => o.userData.slot === 'skin' && (m ||= o.material)); return m; }, // prettier-ignore
      avant = peau();
    G.pm.fins = [0, f, 0, 0, 0];
    G.kit([0, 1, 2]);
    E.attend = !!arme().userData.attend && peau() === avant;
    await fini();
    E.porte = !arme().userData.attend && peau() !== avant;
    n = 0;
    G.render(1 / 60);
    E.apres = n;
    // la matière gagne la main une fois son programme prêt
    const U = G.pm.A.userData;
    E.avant = U.variante(numero('prisme'));
    await fini();
    E.main = U.variante(numero('prisme')) && U.main === numero('prisme');
    return E;
  });
  assert.equal(r.tenues, 0, 'changer de tenue ne refait aucun programme');
  assert.ok(r.attend, 'l’ancienne peinture reste en attendant');
  assert.ok(r.porte, 'la nouvelle arrive une fois prête');
  assert.equal(r.apres, 0, 'rien à fabriquer quand elle apparaît');
  assert.equal(r.avant, false);
  assert.ok(r.main);
  assert.deepEqual(erreurs, []);
});
