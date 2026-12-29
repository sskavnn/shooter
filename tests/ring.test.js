// Le ring du hub : les règles seules, puis un vrai duel à trois navigateurs
import test from 'node:test';
import assert from 'node:assert/strict';
import { neuf, pas, mort, code, decode, RING, VIDE, COMPTE, COMBAT, FIN, PAUSE } from '../js/ring.js';
import { serveur, relais, navigateur } from './outils.js';

const passe = (D, s, q) => { for (let t = 0; t < s; t += 0.05) pas(D, 0.05, q); }; // prettier-ignore

test('le gagnant reste, le perdant repasse au bout de la file', () => {
  const D = neuf(),
    q = ['a', 'b', 'c'];
  pas(D, 0.05, ['a']);
  assert.equal(D.ph, VIDE);
  pas(D, 0.05, q);
  assert.deepEqual([D.ph, D.a, D.b], [COMPTE, 'a', 'b']);
  for (let i = 0; i < RING.but; i++) {
    passe(D, 4.2, q);
    assert.equal(D.ph, COMBAT);
    assert.equal(mort(D, 'c'), false); // un spectateur ne marque rien
    assert.equal(mort(D, 'a'), true);
    assert.equal(mort(D, 'b'), false); // la manche est déjà jouée
    if (i < RING.but - 1) ((assert.equal(D.ph, PAUSE)), passe(D, 2.05, q));
  }
  assert.deepEqual([D.ph, D.w, D.s], [FIN, 1, [0, RING.but]]);
  passe(D, 5.2, q);
  assert.deepEqual([D.a, D.b, D.q, D.s], ['b', 'c', ['b', 'c', 'a'], [0, 0]]);
});
test('un départ donne la victoire, deux manches vides arrêtent le duel', () => {
  const D = neuf();
  passe(D, 4.5, ['a', 'b']);
  pas(D, 0.05, ['b']);
  assert.deepEqual([D.ph, D.w], [FIN, 1]);
  const E = neuf();
  passe(E, 4.2 + RING.duree + 1.5 + 2 + RING.duree + 0.5, ['a', 'b']);
  assert.deepEqual([E.ph, E.w], [FIN, -1]);
});
test('un état reçu est vérifié', () => {
  assert.equal(decode(null), null);
  const D = decode({ ph: 99, a: 5, b: 'x'.repeat(500), s: [1e9, -4], q: [1, 'z'], w: 'n' });
  assert.deepEqual([D.ph, D.a, D.b.length, D.s, D.q, D.w], [4, '', 64, [RING.but, 0], ['z'], -1]);
  const N = neuf();
  pas(N, 0.05, ['a', 'b']);
  assert.deepEqual(decode(code(N)), N);
});

test('trois joueurs au hub : deux se battent, le troisième ne risque rien', { timeout: 300000 }, async (t) => {
  const site = await serveur();
  t.after(() => site.ferme());
  const r = relais(),
    J = await Promise.all([0, 1, 2].map(() => navigateur(t, site.url, { relais: r, essai: true }))),
    [A, B, C] = J.map((j) => j.page),
    // en cas d'attente trop longue, l'état de chacun dit où ça bloque
    tous = (f, arg) => Promise.all([A, B, C].map((p) => p.waitForFunction(f, arg, { timeout: 25000 }).catch(async (e) => {
      throw new Error(f + ' : ' + (await p.evaluate(() => JSON.stringify({ moi: G.NET.moi, on: G.NET.on, pret: G.NET.ready, joueurs: G.NET.count(), M: G.NET.M }))), { cause: e });
    }))), // prettier-ignore
    photo = async (p, n) => process.env.PHOTOS && p.screenshot({ path: process.env.PHOTOS + '/' + n + '.png' });
  // trois jeux dessinés par le processeur se gêneraient : on ne dessine que pour les photos
  if (!process.env.PHOTOS) for (const p of [A, B, C]) await p.evaluate(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) WebGL2RenderingContext.prototype[k] = () => {}; }); // prettier-ignore
  await A.click('#mpb');
  await A.fill('#pseudo', 'Chef');
  await A.click('#mpnew');
  await A.waitForSelector('#mpin:not([hidden])');
  const code = await A.textContent('#mpcode');
  await A.click('#mpgo');
  for (const [p, n] of [[B, 'Ami'], [C, 'Tiers']]) {
    await p.click('#mpb');
    await p.fill('#pseudo', n);
    await p.fill('#code', code);
    await p.click('#mpjoin button');
    await p.waitForSelector('#mpin:not([hidden])', { timeout: 60000 });
    await p.click('#mpgo');
  } // prettier-ignore
  await tous(() => G.NET.count()[1] === 3);
  const [a, b] = await Promise.all([A, B].map((p) => p.evaluate(() => G.NET.moi)));
  const touche = (p, qui) => p.evaluate((id) => G.NET.hit(id, 200, 'body', 1, { x: 0, y: 0, z: 1 }), qui);

  // personne ne se blesse avant le duel, même avec un message forgé
  await touche(A, b);
  await A.waitForTimeout(600);
  assert.equal(await B.evaluate(() => G.P.hp), 100);

  // l'ami, qui n'est pas le meneur, entre le premier ; le tiers est au milieu du ring quand le duel part
  await B.keyboard.press('KeyT');
  await tous((id) => G.NET.M.du?.q[0] === id, b);
  await photo(C, 'attente');
  await C.evaluate(() => G.tp([2, 0, 0, 0]));
  await A.keyboard.press('KeyT');
  await tous(() => G.NET.M.du.ph === 1);
  await Promise.all([A, B].map((p) => p.waitForFunction(() => G.NET.enDuel && Math.abs(G.P.p.x) < 0.1 && Math.abs(Math.abs(G.P.p.z) - 4.4) < 0.1)));
  await C.waitForFunction(() => Math.max(Math.abs(G.P.p.x), Math.abs(G.P.p.z)) > 6.1);
  await tous(() => G.NET.M.du.ph === 2);
  await photo(A, 'combat');
  await photo(C, 'spectateur');

  // le tiers ne blesse pas, et n'est pas blessé ; le bord retient le joueur
  await touche(C, b);
  await touche(A, await C.evaluate(() => G.NET.moi));
  await A.evaluate(() => Object.assign(G.P.p, { x: 9, z: 0 }));
  await A.waitForFunction(() => Math.abs(G.P.p.x) < 5.4);
  await A.waitForTimeout(600);
  assert.equal(await B.evaluate(() => G.P.hp), 100);
  assert.equal(await C.evaluate(() => G.P.hp), 100);

  // cinq manches gagnées par l'ami
  for (let i = 1; i <= 5; i++) {
    await tous(() => G.NET.M.du.ph === 2);
    await B.waitForFunction((id) => G.NET.adv === id, a);
    await touche(B, a);
    await tous(([n, id]) => { const D = G.NET.M.du; return D.s[D.a === id ? 0 : 1] === n; }, [i, b]); // prettier-ignore
  }
  await tous(() => G.NET.M.du.ph === 3);
  await photo(C, 'fin');
  assert.equal(await C.evaluate(() => { const D = G.NET.M.du; return D.w ? D.b : D.a; }), b); // prettier-ignore

  // le perdant revient en jeu au hub, puis le groupe part en match : le ring s'arrête
  await A.waitForFunction(() => G.P.st !== 'dead');
  for (const p of [A, B, C]) await p.keyboard.press('KeyG');
  await tous(() => G.NET.M.ph === 'count' && !G.NET.M.du && !G.NET.enDuel && !G.NET.file);
  for (const j of J) assert.deepEqual(j.erreurs, []);
});
