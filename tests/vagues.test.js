// Les vagues de bots : les règles seules, une partie seul, puis à trois navigateurs
import test from 'node:test';
import assert from 'node:assert/strict';
import { neuf, pas, mort, tue, point, code, decode, total, places, VAG, VIDE, PAUSE, COMBAT, FIN } from '../js/vagues.js';
import { CARTES } from '../js/maps-vagues.js';
import { serveur, relais, navigateur } from './outils.js';

const passe = (D, s, q) => { for (let t = 0; t < s; t += 0.05) pas(D, 0.05, q); }; // prettier-ignore

test('cinq vagues nettoyées, c’est gagné', () => {
  const D = neuf(),
    q = ['a', 'b', 'c', 'd', 'e'];
  assert.equal(pas(D, 0.05, []), false);
  for (let v = 1; v <= 5; v++) {
    passe(D, 0.1, q);
    assert.deepEqual([D.ph, D.v, D.j], [PAUSE, v, ['a', 'b', 'c', 'd']]); // quatre au plus
    passe(D, (v === 1 ? VAG.entree : VAG.pause) + 0.1, q);
    assert.deepEqual([D.ph, D.tot], [COMBAT, VAG.bots[v - 1]]);
    assert.equal(tue(D, D.r, v - 1, 99), false); // compte d'une autre vague
    if (v === 2) assert.equal(mort(D, 'b'), true);
    if (v === 3) assert.deepEqual(D.m, []); // revenu
    assert.equal(tue(D, D.r, v, 2), true);
    assert.equal(tue(D, D.r, v, 1), false); // il ne redescend pas
    point(D, 'c');
    tue(D, D.r, v, D.tot);
    pas(D, 0.05, q);
  }
  assert.deepEqual([D.ph, D.w, D.s], [FIN, 1, [0, 0, 5, 0]]);
  passe(D, VAG.fin + 0.1, []);
  assert.equal(D.ph, VIDE);
});
test('perdu quand tout le monde est à terre, ou quand la vague dure trop', () => {
  const D = neuf();
  passe(D, VAG.entree + 0.1, ['a', 'b']);
  assert.deepEqual([D.ph, D.tot], [COMBAT, total(1, 2)]);
  mort(D, 'a');
  assert.equal(mort(D, 'a'), false);
  pas(D, 0.05, ['a', 'b', 'c']); // un troisième arrive : il attend, il ne sauve pas la partie
  assert.deepEqual([D.ph, D.m], [COMBAT, ['a', 'c']]);
  mort(D, 'b');
  pas(D, 0.05, ['a', 'b', 'c']);
  assert.deepEqual([D.ph, D.w], [FIN, 0]);
  const E = neuf();
  passe(E, VAG.entree + VAG.limite + 0.5, ['a']);
  assert.deepEqual([E.ph, E.w], [FIN, 0]);
});
test('un départ ne bloque rien, un départ général arrête tout', () => {
  const D = neuf();
  passe(D, VAG.entree + 0.1, ['a', 'b']);
  mort(D, 'a');
  pas(D, 0.05, ['a']); // le dernier debout s'en va
  pas(D, 0.05, ['a']);
  assert.deepEqual([D.ph, D.w], [FIN, 0]);
  const E = neuf();
  passe(E, 1, ['a']);
  pas(E, 0.05, []);
  assert.deepEqual([E.ph, E.j], [VIDE, []]);
});
test('la map change à chaque partie, ou reste celle choisie', () => {
  assert.equal(CARTES.length, VAG.cartes);
  const D = neuf(),
    vues = [];
  for (let i = 0; i < 4; i++) {
    pas(D, 0.05, ['a'], i === 3 ? 2 : -1);
    vues.push(D.c);
    pas(D, 0.05, []);
  }
  assert.deepEqual(vues, [0, 1, 2, 2]);
});
test('un état reçu est vérifié', () => {
  assert.equal(decode(null), null);
  const D = decode({ ph: 9, v: 99, j: ['a', 5, 'b', 'c', 'd'], s: [1e9, 'x'], m: ['z', 'b'], tot: -3, left: 'n' });
  assert.deepEqual([D.ph, D.v, D.j, D.s, D.m, D.tot, D.left, D.c], [3, 5, ['a', 'b', 'c'], [999, 0, 0], ['b'], 0, 0, 0]);
  assert.equal(decode({ j: [], c: 99 }).c, VAG.cartes - 1);
  const N = neuf();
  passe(N, 11, ['a', 'b']);
  assert.deepEqual(decode(code(N)), { ...N, left: code(N).left });
});

test('seul : les bots entrent peu à peu, puis la défaite ramène au camp', { timeout: 120000 }, async (t) => {
  const site = await serveur();
  t.after(() => site.ferme());
  const { page, erreurs } = await navigateur(t, site.url, { essai: true });
  const r = await page.evaluate(() => {
    const o = [],
      avance = (s, f) => { for (let i = 0; i < s * 30; i++) { G.tick(1 / 30); if (f?.()) return true; } return false; }, // prettier-ignore
      vifs = () => G.bots.filter((b) => b.npc && b.alive),
      tueTout = () => { for (const b of vifs()) if (b.inv <= 0) G.hitNpc(b, { melee: true, dos: true, dmg: 200, d: G.cam.position.clone().set(0, 0, 1), wp: { one: true }, wid: 'pistolet', from: G.P }, 'body', b.m.b.chest.position.clone()); }; // prettier-ignore
    G.play();
    G.tp([0, 0, 17, Math.PI]);
    avance(0.2);
    G.press('KeyT');
    avance(0.2);
    G.release('KeyT');
    o.push(G.vague().ph, vifs().length, G.map.n);
    let max = 0;
    G.P.inv = 1e9;
    for (let v = 1; v <= 2; v++) {
      if (!avance(20, () => G.vague().ph === 2)) return ['pas de combat', v, JSON.stringify(G.vague())];
      if (!avance(60, () => { max = Math.max(max, vifs().length); tueTout(); return G.vague().ph !== 2; })) return ['bloqué', JSON.stringify(G.vague())]; // prettier-ignore
      o.push(G.vague().v, vifs().length, G.vague().s[0]);
    }
    o.push(max);
    avance(20, () => G.vague().ph === 2);
    avance(1);
    G.P.inv = 0;
    G.hurt(999, null, null, 'body');
    avance(0.2);
    o.push(G.vague().ph, G.vague().w, G.vague().m.length);
    avance(9);
    o.push(G.vague().ph, G.P.st !== 'dead', G.map, vifs().length > 0);
    return o;
  });
  assert.deepEqual(r, [1, 0, 'Le Fort', 2, 0, total(1, 1), 3, 0, total(1, 1) + total(2, 1), r[9], 3, 0, 1, 0, true, null, true]);
  assert.ok(r[9] >= 1 && r[9] <= places(1), 'bots debout : ' + r[9]);
  assert.deepEqual(erreurs, []);
});

test('à trois : la vague est la même pour tous, qui tombe revient à la suivante', { timeout: 300000 }, async (t) => {
  const site = await serveur();
  t.after(() => site.ferme());
  const r = relais(),
    J = await Promise.all([0, 1, 2].map(() => navigateur(t, site.url, { relais: r, essai: true }))),
    [A, B, C] = J.map((j) => j.page),
    tous = (f, arg, L = [A, B, C]) => Promise.all(L.map((p) => p.waitForFunction(f, arg, { timeout: 40000 }).catch(async (e) => {
      throw new Error(f + ' : ' + (await p.evaluate(() => JSON.stringify({ moi: G.NET.moi, st: G.P.st, p: G.P.p, va: G.NET.M.va, bots: G.bots.filter((b) => b.npc).map((b) => [b.i, b.alive, b.net]) }))), { cause: e });
    }))); // prettier-ignore
  for (const p of [A, B, C]) await p.evaluate(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) WebGL2RenderingContext.prototype[k] = () => {}; }); // prettier-ignore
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
  const [a, b, c] = await Promise.all([A, B, C].map((p) => p.evaluate(() => G.NET.moi)));

  // l'ami, qui n'est pas le meneur, lance ; le chef le rejoint ; le tiers est dans l'arène sans jouer
  await Promise.all([A, B, C].map((p, i) => p.evaluate((i) => G.tp([i * 2 - 2, 0, 18, Math.PI]), i)));
  await tous(() => Object.keys(G.bots.filter((b) => b.npc && b.alive)).length === 3);
  await B.keyboard.press('KeyT');
  await tous((id) => G.NET.M.va?.ph === 1 && G.NET.M.va.j[0] === id, b);
  await tous(() => !G.bots.some((b) => b.npc && b.alive));
  await A.keyboard.press('KeyT');
  await tous(() => G.NET.M.va.ph === 2 && G.NET.M.va.j.length === 2);
  const n = total(1, 2);
  // les deux joueurs sont sur la map des vagues et se voient ; le tiers reste au camp, sans eux ni leurs bots
  await tous(() => G.map?.n === 'Le Fort' && G.bots.filter((b) => !b.npc).length === 1, null, [A, B]);
  await C.waitForFunction(() => !G.map && !G.bots.length);
  // personne ne meurt par surprise pendant le test
  for (const p of [A, B]) await p.evaluate(() => (G.P.inv = 1e9));
  await tous((n) => G.bots.filter((b) => b.npc && b.alive).length === n && G.NET.M.va.tot === n, n, [A, B]);

  // l'ami tombe : il regarde le chef et ne revient pas tant que la vague dure
  await B.evaluate(() => { G.P.inv = 0; G.hurt(999, null, null, 'body'); }); // prettier-ignore
  await tous((id) => G.NET.M.va.m.includes(id), b);
  await B.waitForTimeout(3500);
  assert.equal(await B.evaluate(() => G.P.st), 'dead');
  assert.equal(await A.evaluate(() => G.NET.M.va.ph), 2);

  // le tiers rejoint en pleine vague : il attend son tour
  await C.evaluate(() => G.tp([0, 0, 14.5, Math.PI]));
  await C.waitForTimeout(300);
  await C.keyboard.press('KeyT');
  await tous((id) => G.NET.M.va.j.includes(id) && G.NET.M.va.m.includes(id), c);
  await C.waitForFunction(() => G.P.st === 'dead' && G.map?.n === 'Le Fort');

  // le chef nettoie la vague ; tout le monde revient, et ses points sont comptés partout
  const nettoie = (p) => p.evaluate(() => { for (const b of G.bots) if (b.npc && b.alive) G.hitNpc(b, { melee: true, dos: true, dmg: 200, d: G.cam.position.clone().set(0, 0, 1), wp: { one: true }, wid: 'pistolet', from: G.P }, 'body', b.m.b.chest.position.clone()); }); // prettier-ignore
  for (let i = 0; i < 60 && (await A.evaluate(() => G.NET.M.va.ph)) === 2; i++) (await nettoie(A), await A.waitForTimeout(250));
  await tous(([id, n]) => { const D = G.NET.M.va; return D.ph === 1 && D.v === 2 && !D.m.length && D.s[D.j.indexOf(id)] === n; }, [a, n]); // prettier-ignore
  await tous(() => G.P.st !== 'dead' && G.P.hp === 100);

  // vague 2 : le meneur du groupe s'en va, la partie continue chez les deux autres
  await tous(() => G.NET.M.va.ph === 2);
  for (const p of [B, C]) await p.evaluate(() => (G.P.inv = 1e9));
  await A.evaluate(() => G.NET.leave());
  await tous(() => G.NET.count()[1] === 2 && G.NET.M.va?.ph === 2 && G.NET.M.va.j.length === 2, null, [B, C]);
  for (let i = 0; i < 100 && (await B.evaluate(() => G.NET.M.va.ph)) === 2; i++) (await nettoie(B), await nettoie(C), await B.waitForTimeout(250));
  await tous(() => G.NET.M.va.ph === 1 && G.NET.M.va.v === 3, null, [B, C]);

  // tout le monde tombe : perdu, puis chacun revient au camp
  await tous(() => G.NET.M.va.ph === 2, null, [B, C]);
  for (const p of [B, C]) await p.evaluate(() => { G.P.inv = 0; G.hurt(999, null, null, 'body'); }); // prettier-ignore
  await tous(() => G.NET.M.va.ph === 3 && !G.NET.M.va.w, null, [B, C]);
  await tous(() => G.NET.M.va.ph === 0 && G.P.st !== 'dead' && !G.NET.vague && !G.map, null, [B, C]);
  for (const j of J) assert.deepEqual(j.erreurs, []);
});

test('chaque map : les bots atteignent tout, départs et hauteurs compris', { timeout: 120000 }, async (t) => {
  const site = await serveur();
  t.after(() => site.ferme());
  const { page, erreurs } = await navigateur(t, site.url, { essai: true });
  const r = await page.evaluate((n) => {
    const o = [];
    G.play();
    G.setBots({ n: 0 });
    for (let c = 0; c < n; c++) {
      G.terrainV(null);
      G.terrainV(c);
      const N = G.CERV.plan(),
        m = G.map,
        pres = (x, y, z) => N.reduce((b, n, i) => { const d = Math.hypot(n.x - x, n.z - z) + 3 * Math.abs(n.y - y); return d < b[1] ? [i, d] : b; }, [0, 1e9])[0]; // prettier-ignore
      for (const n of new Set(m.portes.map((q) => q.n))) {
        const q = m.portes.find((p) => p.n === n),
          { D } = G.CERV.dijkstra(pres(q.x, q.y, q.z), { max: 90, gout: 1 });
        for (const [x, y, z] of m.departs) {
          const d = Math.hypot(x - q.x, z - q.z);
          if (d < 18 || D[pres(x, y, z)] > 12) o.push([m.n, n, x, z, d]);
        }
        // un poste hors d'atteinte serait une planque
        const loin = N.filter((_, i) => D[i] > 1e8);
        if (loin.length) o.push([m.n, n, loin.length, loin.slice(0, 5).map((p) => [p.x, p.y, p.z])]);
      }
    }
    return o;
  }, CARTES.length);
  assert.deepEqual(r, []);
  assert.deepEqual(erreurs, []);
});
