// Les sept essais du 30 décembre (js/essais.js) : les règles, puis dernière chance, retour arrière et arme sacrifiée en solo, puis les quatre modes en ligne
import test from 'node:test';
import assert from 'node:assert/strict';
import { serveur, relais, navigateur } from './outils.js';
import * as CO from '../js/contagion.js';
import * as SU from '../js/suite.js';

const site = await serveur();
test.after(() => site.ferme());
const photo = async (p, n) => process.env.PHOTOS && p.screenshot({ path: process.env.PHOTOS + '/' + n + '.png' }).catch(() => {}),
  attend = (P, f, arg) => Promise.all(P.map((p) => p.waitForFunction(f, arg, { timeout: 90000 }))),
  touche = (p, by, d = 300, w = 1) => p.evaluate(([id, d, w]) => ((G.P.inv = 0), G.NET.g.damaged(d, 'body', { id, name: 'x', bot: G.bots.find((b) => b.id === id) }, { x: 1, y: 0, z: 0 }, undefined, w)), [by, d, w]);

async function groupe(t, noms, match) {
  const r = relais(),
    N = await Promise.all(noms.map(() => navigateur(t, site.url, { relais: r, essai: true }))),
    P = N.map((n) => n.page);
  await P[0].evaluate((m) => localStorage.setItem('tps-match', JSON.stringify(m)), { map: 3, f: 1, bt: 1, vu: 'libre', ...match });
  let code;
  for (const [i, p] of P.entries()) {
    await p.click('#mpb');
    await p.fill('#pseudo', noms[i]);
    if (i) {
      await p.fill('#code', code);
      await p.click('#mpjoin button');
    } else await p.click('#mpnew');
    await p.waitForSelector('#mpin:not([hidden])', { timeout: 60000 });
    code ||= await p.textContent('#mpcode');
    await p.click('#mpgo');
  }
  await attend(P, (n) => G.NET.count()[1] === n, noms.length);
  const ids = await Promise.all(P.map((p) => p.evaluate(() => G.NET.moi)));
  for (const p of P) await p.keyboard.press('KeyG');
  await attend(P, (m) => G.NET.M.ph === 'play' && G.NET.M.mode === m, match.mode);
  return { P, ids, propre: () => N.forEach((n) => assert.deepEqual(n.erreurs, [])) };
}

test('règles de la Contagion et des Manches en chaîne', () => {
  const J = ['a', 'b', 'c'],
    c = CO.vague(null, J, () => 0);
  assert.deepEqual([c.z, c.n, c.inf], ['a', 1, ['a']]);
  assert.equal(CO.mort(c, 'a', 'b'), 1); // un survivant abat un contaminé
  assert.equal(CO.mort(c, 'b', 'a'), 2); // le contaminé fait passer b dans son camp
  assert.equal(CO.mort(c, 'a', 'b'), 0); // alliés : rien
  assert.equal(CO.dernier(c, J), 'c');
  assert.equal(CO.pas(c, 1, J), '');
  assert.equal(CO.mort(c, 'c', ''), 0); // tombé seul : contaminé quand même
  assert.equal(CO.pas(c, 1, J), 'fin');
  const d = CO.vague(c, J, () => 0);
  assert.equal(d.z, 'b'); // pas deux fois le même
  assert.equal(CO.pas(d, 999, J), 'tenu');
  assert.deepEqual(CO.decode(CO.code(d)), d);
  assert.equal(CO.decode(['x']), null);

  const g = { w: 0, tete: false, meilleur: 'a' };
  assert.deepEqual(SU.suivante(g, SU.libre()), { k: SU.CIBLE, q: 'a', t: 0 });
  assert.equal(SU.suivante(g, { k: SU.CIBLE }).k, SU.PISTOLET);
  assert.equal(SU.suivante({ ...g, tete: true }, SU.libre()).k, SU.PISTOLET);
  assert.equal(SU.suivante({ ...g, w: -1 }, SU.libre()).k, SU.ZONE);
  assert.deepEqual(SU.decode(SU.code(SU.suivante(g, null))), SU.suivante(g, null));
});

test('dernière chance, retour arrière et arme sacrifiée, seul ; places des armes au sol', { timeout: 180000 }, async (t) => {
  const { page, erreurs } = await navigateur(t, site.url, { essai: true });
  const r = await page.evaluate(async () => {
    const dt = 1 / 60,
      E = {},
      touche = (k) => (G.press(k), G.release(k)),
      pas = (n) => {
        for (let i = 0; i < n; i++) G.tick(dt);
      };
    G.CERV.pense = () => {};
    G.play();
    G.tp([0, 0, 17, Math.PI]);
    pas(5);
    const b = G.bots.find((o) => o.npc),
      loin = () => {
        for (const o of G.bots) o.p.x = 90;
      };
    // touché à mort avec assez d'adrénaline : il reste debout, puis meurt si rien ne vient
    const coup = (adr) => {
      loin();
      Object.assign(G.P, { hp: 10, adr, inv: 0 });
      G.essais.hurt(50, b, { x: 1, y: 0, z: 0 }, 'body');
    };
    coup(39);
    E.sansAdr = G.P.st;
    G.tp([0, 0, 17, Math.PI]);
    G.P.hp = 100;
    pas(5);
    coup(60);
    E.debut = [G.P.st, !!G.P.dc, G.P.bt > 1];
    coup(60); // les coups suivants ne comptent plus
    E.encore = G.P.st;
    pas(170);
    E.rate = G.P.st;
    G.tp([0, 0, 17, Math.PI]);
    Object.assign(G.P, { hp: 100, dc: null });
    pas(5);
    coup(60);
    pas(20);
    Object.assign(b, { alive: true, inv: 0, hp: 5 });
    G.essais.abat(b);
    E.reussi = [G.P.st, G.P.hp, G.P.adr, !!G.P.dc];
    // retour arrière : trois secondes de course, puis on revient
    G.P.inv = 0;
    G.P.hp = 42;
    G.P.hurtT = 0;
    G.P.adr = 100;
    G.tp([0, 0, 17, Math.PI]);
    pas(200);
    const a = { ...G.P.p };
    G.press('KeyW');
    for (let i = 0; i < 150; i++) (loin(), pas(1));
    G.release('KeyW');
    const z = { ...G.P.p };
    const vie = G.P.hp;
    touche('KeyH');
    pas(1);
    E.retour = { fait: Math.hypot(z.x - a.x, z.z - a.z), ecart: Math.hypot(G.P.p.x - a.x, G.P.p.z - a.z), adr: G.P.adr, vie: G.P.hp - vie };
    touche('KeyH');
    pas(1);
    E.repos = G.P.adr;
    // arme sacrifiée : la pompe fait sauter, le fusil fait foncer
    const sacr = (w) => {
      G.tp([0, 0, 17, Math.PI]);
      G.P.sans = [];
      G.P.lame = false;
      Object.assign(G.P, { kit: [0, 1, 2], w, cd: 0, rel: 0, hp: 100 });
      G.P.ammo[w] = 3;
      G.pitch = 0;
      pas(3);
      const p = { ...G.P.p };
      let h = 0;
      touche('KeyG');
      for (let i = 0; i < 90; i++) (loin(), pas(1), (h = Math.max(h, G.P.p.y)));
      return { h, d: Math.hypot(G.P.p.x - p.x, G.P.p.z - p.z), sans: G.P.sans.join(), w: G.P.w, vide: G.P.ammo[w], ej: G.P.ej };
    };
    E.pompe = sacr(2);
    E.fusil = sacr(1);
    const { MAPS, buildMap } = await import('./js/maps.js'),
      { places } = await import('./js/armes-sol.js');
    E.sol = MAPS.flatMap((_, i) => [1, 2, 3, 5].map((f) => places(buildMap(i, f), 3).length));
    return E;
  });
  assert.equal(r.sansAdr, 'dead');
  assert.deepEqual(r.debut, ['move', true, true]);
  assert.equal(r.encore, 'move');
  assert.equal(r.rate, 'dead');
  assert.deepEqual(r.reussi, ['move', 25, 0, false], JSON.stringify(r));
  assert.ok(r.retour.fait > 5 && r.retour.ecart < 1.5 && r.retour.adr <= 71 && r.retour.vie < 1, JSON.stringify(r.retour));
  assert.ok(r.repos > 60, 'pas deux fois de suite');
  assert.ok(r.pompe.h > 3 && r.pompe.h < 4.5 && r.pompe.w === 0 && r.pompe.sans === '2' && r.pompe.vide === 0, JSON.stringify(r.pompe));
  assert.ok(r.fusil.d > 5 && r.fusil.d < 14 && r.fusil.h < 1.5 && r.fusil.sans === '1', JSON.stringify(r.fusil));
  assert.ok(Math.min(...r.sol) >= 6, 'assez d’armes sur chaque carte : ' + r.sol);
  assert.deepEqual(erreurs, []);
});

test('Contagion, à trois', { timeout: 300000 }, async (t) => {
  const { P, ids, propre } = await groupe(t, ['Chef', 'Ami', 'Tiers'], { mode: 'cont' });
  await attend(P, () => G.NET.M.co?.inf.length === 1);
  const z = ids.indexOf(await P[0].evaluate(() => G.NET.M.co.z)),
    [a, b] = [0, 1, 2].filter((i) => i !== z);
  await P[z].waitForFunction(() => G.P.lame && G.P.kit.length === 1 && G.C.sprint > 9);
  await P[a].waitForFunction(() => !G.P.impose && G.C.sprint < 9);
  assert.equal(await P[a].evaluate((id) => G.NET.ami(id), ids[b]), true);
  assert.equal(await P[a].evaluate((id) => G.NET.ami(id), ids[z]), false);
  await photo(P[z], 'contagion');
  await touche(P[a], ids[z]);
  await attend(P, (id) => G.NET.M.co.inf.includes(id), ids[a]);
  await P[a].waitForFunction(() => G.P.st !== 'dead' && G.P.lame, null, { timeout: 20000 });
  await attend(P, (id) => G.NET.cible() === id, ids[b]); // le dernier survivant est montré
  assert.equal(await P[a].evaluate((id) => G.NET.ami(id), ids[z]), true);
  assert.equal(await P[0].evaluate((id) => G.NET.M.st[id][0], ids[z]), 2);
  await touche(P[b], ids[a]);
  // plus de survivant : une autre vague part, d'un autre joueur
  await attend(P, () => G.NET.M.co.n === 2 && G.NET.M.co.inf.length === 1);
  assert.notEqual(await P[0].evaluate(() => G.NET.M.co.z), ids[z]);
  const z2 = await P[0].evaluate(() => G.NET.M.co.z);
  await Promise.all(P.map((p, i) => p.waitForFunction((v) => G.P.st !== 'dead' && !!G.P.lame === v && !!G.P.impose === v, ids[i] === z2, { timeout: 20000 })));
  propre();
});

test('Manches en chaîne, à deux', { timeout: 300000 }, async (t) => {
  const { P, ids, propre } = await groupe(t, ['Chef', 'Ami'], { mode: 'suite' }),
    [A, B] = P;
  assert.equal(await A.evaluate(() => G.NET.M.rg.k), 0);
  await touche(B, ids[0]);
  await attend(P, () => G.NET.M.ph === 'play' && G.NET.M.n === 2);
  assert.deepEqual(await B.evaluate(() => [G.NET.M.rg.k, G.NET.M.rg.q]), [1, ids[0]]);
  assert.match(await B.evaluate(() => G.NET.regle()), /Élimine Chef/);
  await A.waitForFunction(() => G.P.adr > 90);
  await photo(B, 'cible');
  // la cible gagne encore : son équipe passe au pistolet
  await A.waitForTimeout(1500);
  await touche(B, ids[0]);
  await attend(P, () => G.NET.M.ph === 'play' && G.NET.M.n === 3);
  assert.equal(await A.evaluate(() => G.P.kit.join()), '0');
  assert.ok((await B.evaluate(() => G.P.kit.length)) > 1);
  // dernière chance : l'ami est touché à mort, le chef le voit, et l'ami l'élimine à temps
  await B.waitForTimeout(1500);
  await B.evaluate(() => (G.P.adr = 60));
  await touche(B, ids[0]);
  await B.waitForFunction(() => G.P.dc && G.P.st !== 'dead');
  await A.waitForFunction(() => G.bots.some((b) => b.net && b.dc));
  await photo(B, 'derniere-chance');
  await touche(A, ids[1]);
  await B.waitForFunction(() => !G.P.dc && G.P.st !== 'dead' && G.P.hp >= 25 && G.P.adr < 5);
  await attend(P, () => G.NET.M.ph === 'play' && G.NET.M.n === 4);
  // manche nulle : la zone s'ouvre d'entrée
  await A.evaluate(() => (G.NET.M.left = 0));
  await attend(P, () => G.NET.M.ph === 'play' && G.NET.M.n === 5 && G.NET.M.rg.k === 3);
  await attend(P, () => G.NET.M.zo && G.NET.zoneDans() < 12);
  assert.ok((await A.evaluate(() => G.P.kit.length)) > 1);
  propre();
});

test('Armes au sol, à deux', { timeout: 300000 }, async (t) => {
  const { P, ids, propre } = await groupe(t, ['Chef', 'Ami'], { mode: 'sol' }),
    [A, B] = P,
    etat = () => ({ nu: G.P.nu, w: G.P.w, am: G.P.ammo[G.P.w], vu: G.pm.gun[0].visible });
  await attend(P, () => G.P.nu && G.essais.sol().length > 5);
  const L = await A.evaluate(() => G.essais.sol());
  assert.deepEqual(L, await B.evaluate(() => G.essais.sol()));
  await A.waitForTimeout(300);
  assert.deepEqual(await A.evaluate(etat), { nu: true, w: 0, am: 0, vu: false });
  await photo(A, 'mains-vides');
  await A.evaluate(([x, y, z]) => G.tp([x + 2.4, y, z, Math.PI / 2]), L[0].p);
  await A.waitForTimeout(900);
  await photo(A, 'arme-au-sol');
  await A.evaluate(([x, y, z]) => G.tp([x, y, z, 0]), L[0].p);
  await A.waitForFunction((w) => !G.P.nu && G.P.w === w, L[0].w);
  await B.waitForFunction(() => G.essais.sol()[0].t > 0); // prise pour tout le monde
  await B.waitForFunction((w) => G.bots.some((b) => b.net && !b.nu && b.wi === w), L[0].w);
  // pas de recharge, et la touche G la lance
  await A.evaluate(() => (G.P.ammo[G.P.w] = 0));
  await A.keyboard.press('KeyR');
  await A.waitForTimeout(400);
  assert.equal(await A.evaluate(() => G.P.rel), 0);
  await A.waitForFunction(() => G.P.cd <= 0);
  await A.keyboard.press('KeyG');
  await A.waitForFunction(() => G.P.nu);
  await B.waitForFunction(() => G.LANCES.L.size > 0);
  await B.waitForFunction(() => G.bots.some((b) => b.net && b.nu));
  await touche(B, ids[0]);
  await attend(P, () => G.NET.M.ph === 'play' && G.NET.M.n === 2 && G.P.nu);
  propre();
});

test('Éjection, à deux', { timeout: 300000 }, async (t) => {
  const { P, ids, propre } = await groupe(t, ['Chef', 'Ami'], { mode: 'eject' }),
    [A, B] = P;
  assert.match(await A.evaluate(() => G.NET.lieu()), /Plateaux/);
  await A.waitForTimeout(2800);
  await photo(A, 'plateaux');
  const lieu = await B.evaluate(() => (G.tp([0, 7, 6, 0]), G.P.p.y));
  assert.ok(lieu > 6.9);
  await B.waitForTimeout(300);
  await touche(B, ids[0], 100, 2);
  await B.waitForTimeout(1200);
  const s = await B.evaluate(() => ({ x: G.P.p.x, hp: G.P.hp, st: G.P.st, y: G.P.p.y }));
  assert.ok(s.hp === 100 && s.x > 3, 'poussé, pas blessé : ' + JSON.stringify(s));
  await B.evaluate(() => G.tp([7, 7, 0, 0]));
  await touche(B, ids[0], 100, 2);
  await B.waitForFunction(() => G.P.st === 'dead', null, { timeout: 20000 });
  await attend(P, (id) => G.NET.M.st[id]?.[0] === 1, ids[0]);
  await B.waitForFunction(() => G.P.st !== 'dead' && G.P.p.y > 6.9, null, { timeout: 20000 });
  propre();
});
