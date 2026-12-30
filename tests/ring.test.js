// Le ring du hub : les règles seules, puis un vrai duel à trois navigateurs
import test from 'node:test';
import assert from 'node:assert/strict';
import { neuf, pas, mort, code, decode, depouille, RING, VIDE, COMPTE, COMBAT, FIN, PAUSE, VOTE } from '../js/ring.js';
import { TIRAGES } from '../js/armes.js';
import { serveur, relais, navigateur } from './outils.js';

const passe = (D, s, q) => { for (let t = 0; t < s; t += 0.05) pas(D, 0.05, q); }; // prettier-ignore

test('le gagnant reste, le perdant repasse au bout de la file', () => {
  const D = neuf(),
    q = ['a', 'b', 'c'];
  pas(D, 0.05, ['a']);
  assert.equal(D.ph, VIDE);
  pas(D, 0.05, q);
  assert.deepEqual([D.ph, D.a, D.b, D.d], [VOTE, 'a', 'b', 1]);
  passe(D, RING.vote + 0.1, q);
  assert.equal(D.ph, COMPTE);
  assert.ok(D.g > 0 && TIRAGES[D.ar]);
  passe(D, 1, q);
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
  assert.deepEqual([D.ph, D.a, D.b, D.q, D.s, D.d], [VOTE, 'b', 'c', ['b', 'c', 'a'], [0, 0], 2]);
});
test('un départ donne la victoire, deux manches vides arrêtent le duel', () => {
  const V = neuf();
  passe(V, 2, ['a', 'b']);
  pas(V, 0.05, ['b']);
  assert.deepEqual([V.ph, V.a], [VIDE, '']); // parti pendant le vote : personne ne gagne
  const D = neuf(),
    debut = RING.vote + RING.arrivee;
  passe(D, debut + 0.5, ['a', 'b']);
  pas(D, 0.05, ['b']);
  assert.deepEqual([D.ph, D.w], [FIN, 1]);
  const E = neuf();
  passe(E, debut + 0.2 + RING.duree + 1.5 + 2 + RING.duree + 0.5, ['a', 'b']);
  assert.deepEqual([E.ph, E.w], [FIN, -1]);
});
test('le vote : la majorité, le sort entre ex æquo, et on part dès que tout le monde a voté', () => {
  assert.equal(depouille([2, 4, 4]), 4);
  assert.equal(depouille([2, 4], () => 0), 2);
  assert.equal(depouille([2, 4], () => 0.99), 4);
  assert.equal(depouille([], () => 0.99), TIRAGES.length - 1);
  const D = neuf(),
    q = ['a', 'b'];
  pas(D, 0.05, q);
  for (let t = 0; t < 3; t += 0.05) pas(D, 0.05, q, [3, 3], 3);
  assert.equal(D.ph, VOTE); // une voix manque
  for (let t = 0; t < 1.1; t += 0.05) pas(D, 0.05, q, [3, 3, 0], 3);
  assert.deepEqual([D.ph, D.ar], [COMPTE, 3]);
});
test('un état reçu est vérifié', () => {
  assert.equal(decode(null), null);
  const D = decode({ ph: 99, a: 5, b: 'x'.repeat(500), s: [1e9, -4], q: [1, 'z'], w: 'n' });
  assert.deepEqual([D.ph, D.a, D.b.length, D.s, D.q, D.w], [5, '', 64, [RING.but, 0], ['z'], -1]);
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

  // l'ami, qui n'est pas le meneur, entre le premier
  await B.keyboard.press('KeyT');
  await tous((id) => G.NET.M.du?.q[0] === id, b);
  await photo(C, 'attente');
  await A.keyboard.press('KeyT');
  await tous(() => G.NET.M.du.ph === 5);
  // seuls les deux duellistes votent : le tiers ne voit pas les cartes et ne peut pas forcer sa voix
  await C.keyboard.press('Digit1');
  assert.deepEqual(await C.evaluate(() => [G.NET.scrutin(), G.NET.vote(0), document.querySelector('#vote').hidden]), [null, false, true]);
  await A.keyboard.press('Digit3');
  await Promise.all([A, B].map((p) => p.waitForFunction(() => G.NET.scrutin()?.voix.length === 1)));
  await photo(B, 'vote');
  await B.keyboard.press('Digit3');
  await tous(() => G.NET.M.du.ph === 1);
  await Promise.all([A, B].map((p) => p.waitForFunction(() => G.NET.enDuel && G.P.p.y > 13.9 && G.P.p.y < 14.2)));
  // mêmes armes pour les deux, même terrain pour les trois
  for (const p of [A, B]) assert.deepEqual(await p.evaluate(() => [G.P.kit, !!G.P.avecL]), [[0, 2], false]);
  const T = await Promise.all([A, B, C].map((p) => p.waitForFunction(() => G.bulle()).then((h) => h.jsonValue())));
  assert.deepEqual(T[1], T[0]);
  assert.deepEqual(T[2], T[0]);
  assert.ok(T[0].L.length > 5);
  // au-dessus de l'arène, le duelliste reste au hub : les bots d'en bas ne le visent pas
  assert.equal(await A.evaluate(() => G.NET.g.dansArene({ x: 0, y: 14, z: 17 }) || !G.NET.g.dansArene({ x: 0, y: 0, z: 17 })), false);
  await tous(() => G.NET.M.du.ph === 2);
  // la bulle est opaque pour les deux duellistes, transparente pour le tiers
  assert.deepEqual(await Promise.all([A, B, C].map((p) => p.evaluate(() => G.dedans()))), [true, true, false]);
  await photo(A, 'combat');
  await photo(C, 'spectateur');

  // le tiers ne blesse pas, et n'est pas blessé ; le bord retient le joueur
  await touche(C, b);
  await touche(A, await C.evaluate(() => G.NET.moi));
  await A.evaluate(() => Object.assign(G.P.p, { x: 30, y: 14.2, z: 0 }));
  await A.waitForFunction((hx) => Math.abs(G.P.p.x) < hx, T[0].hx);
  assert.ok(await A.evaluate(() => G.P.p.y > 13.9));
  // le tiers regarde par les caméras, puis reprend la main en bougeant ; il ne peut pas entrer dans la bulle
  await C.keyboard.press('KeyN');
  await C.waitForFunction(() => G.cams.i === 0);
  await C.keyboard.press('KeyN');
  await C.waitForFunction(() => G.cams.i === 1 && G.cam.position.y > 15);
  await photo(C, 'camera');
  await C.keyboard.press('KeyW');
  await C.waitForFunction(() => G.cams.i === -1 && G.cam.position.y < 8);
  await C.evaluate(() => G.tp([0, 14.1, 0, 0]));
  await C.waitForFunction(() => G.P.p.y < 1);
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
  await tous(() => !G.bulle() && !G.dedans() && G.P.p.y < 1 && !G.P.impose); // tout le monde est redescendu, avec son équipement
  for (const p of [A, B, C]) await p.keyboard.press('KeyG');
  await tous(() => G.NET.M.ph === 'count' && !G.NET.M.du && !G.NET.enDuel && !G.NET.file);
  for (const j of J) assert.deepEqual(j.erreurs, []);
});
