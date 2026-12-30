// Les nouvelles mécaniques entre navigateurs : temps et fantôme au hub, arme lancée et contre, Armes imposées, La Proie à trois
import test from 'node:test';
import assert from 'node:assert/strict';
import { serveur, relais, navigateur } from './outils.js';

const site = await serveur();
test.after(() => site.ferme());
const photo = async (p, n) => process.env.PHOTOS && p.screenshot({ path: process.env.PHOTOS + '/' + n + '.png' }),
  attend = (P, f, arg) => Promise.all(P.map((p) => p.waitForFunction(f, arg, { timeout: 90000 }))),
  meurt = (p, by) => p.evaluate((id) => ((G.P.inv = 0), G.NET.g.damaged(300, 'body', { id, name: 'x', bot: G.bots.find((b) => b.id === id) }, { x: 1, y: 0, z: 0 })), by);
// tourne sur place jusqu'à trouver un mur où planter le grappin, et le lance pour de vrai
const accroche = (p) =>
  p.evaluate(async () => {
    G.P.grCd = 0;
    // rien n'est dessiné pendant la recherche : des dizaines d'images d'un coup figeraient la page plusieurs secondes, et les autres la croiraient partie
    const gl = WebGL2RenderingContext.prototype,
      vrais = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'].map((n) => [n, gl[n]]);
    for (const [n] of vrais) gl[n] = () => {};
    for (let a = 0; a < 24 && !G.P.gr; a++) {
      G.yaw = (a * Math.PI) / 12;
      G.pitch = 0.15;
      for (let i = 0; i < 6; i++) G.render(0.05);
      G.press('KeyZ');
      G.release('KeyZ');
      G.tick(1 / 60);
      if (!G.P.gr) await new Promise((ok) => setTimeout(ok)); // sur une machine lente, tout d'un bloc coupait la liaison entre les joueurs
    }
    for (const [n, f] of vrais) gl[n] = f;
    return !!G.P.gr;
  });

async function groupe(t, noms, match) {
  const r = relais(),
    N = await Promise.all(noms.map(() => navigateur(t, site.url, { relais: r, essai: true }))),
    P = N.map((n) => n.page);
  await P[0].evaluate((m) => localStorage.setItem('tps-match', JSON.stringify(m)), match);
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
  return { P, ids, propre: () => N.forEach((n) => assert.deepEqual(n.erreurs, [])) };
}

test('temps du groupe, fantôme d’un pote, puis une partie d’Armes imposées', { timeout: 400000 }, async (t) => {
  const { P, ids, propre } = await groupe(t, ['Chef', 'Ami'], { mode: 'arm', map: 3, f: 1, bt: 1, vu: 'libre' }),
    [A, B] = P;
  // l'ami a un temps : le chef le voit au tableau, et reçoit son fantôme en arrivant au parcours
  await B.evaluate(() => G.essaiTemps(24.31, Array.from({ length: 350 }, (_, i) => [i * 0.07, -14 - i * 0.05, 0, 0, 1.57, 'ground', -5, 0, 0, 0, -1, 0, 0])));
  await A.evaluate(() => G.tp([-11.8, 0, 0, Math.PI / 2]));
  await A.waitForFunction(() => G.rival()[0] === 'Ami' && G.rival()[1] === 350, null, { timeout: 60000 });
  await A.evaluate(() => G.tp([-9.5, 0, 3.4, 1.9]));
  await A.waitForTimeout(1200);
  await photo(A, 'temps');
  await A.evaluate(() => G.tp([-11.8, 0, 0, Math.PI / 2]));
  await A.waitForTimeout(300);
  await A.evaluate(() => G.tp([-14, 0, 0, Math.PI / 2])); // il passe le portique : le fantôme part avec lui
  await A.waitForFunction(() => G.run.on && G.run.t > 1);
  await photo(A, 'fantome');
  // le pote ne sert plus son passage une fois reçu
  await B.waitForFunction((id) => !G.NET._.recs2.get(id).gq, ids[0]);

  await A.keyboard.press('KeyG');
  await B.keyboard.press('KeyG');
  await attend(P, () => G.NET.M.ph === 'play' && G.NET.M.ar >= 0);
  const eq = () => ({ ar: G.NET.M.ar, kit: G.P.kit.join(), w: G.P.w, lame: !!G.P.lame, mod: G.pm.fins[4] }),
    [a, b] = await Promise.all(P.map((p) => p.evaluate(eq)));
  assert.deepEqual(a, b);
  assert.equal(a.mod, 0);
  await photo(A, 'armes-imposees');
  // une manche au fusil : l'ami lance son arme vide sur le chef
  await A.evaluate(() => (G.NET.M.ar = 1));
  await meurt(B, ids[0]);
  await A.waitForFunction(() => G.NET.M.ph === 'end');
  assert.deepEqual(await A.evaluate(() => [G.NET.M.sc[G.NET.team], G.NET.M.sc[1 - G.NET.team]]), [1, 0]);
  const ar1 = await A.evaluate(() => G.NET.M.ar);
  await attend(P, (v) => G.NET.M.ph === 'play' && G.NET.M.ar !== v, ar1);
  await A.evaluate(() => (G.NET.M.ar = 1));
  await B.waitForFunction(() => G.NET.M.ar === 1);
  for (const p of P) await p.evaluate(() => G.takeKit(true));
  await B.waitForTimeout(700);
  // le grappin et l'arme lancée vont ensemble
  assert.equal(await accroche(B), true);
  await A.waitForFunction((id) => G.bots.find((b) => b.id === id).m.kit.length === 2, ids[1]);
  await B.evaluate(() => ((G.P.ammo[1] = 0), G.press('KeyG'), G.release('KeyG')));
  await A.waitForFunction((id) => {
    const b = G.bots.find((q) => q.id === id);
    return b.sans?.[0] === 1 && !b.m.guns.fusil[0].visible && G.LANCES.L.has(id + ':1');
  }, ids[1]);
  // le choc décidé par le lanceur arrive chez la cible
  await A.evaluate(() => (G.P.inv = 0));
  await B.evaluate((id) => G.NET.hit(id, 20, 'body', -3, { x: 1, y: 0, z: 0 }), ids[0]);
  await A.waitForFunction(() => G.P.hp <= 81 && G.P.slowT > 0);

  // la zone : tenue seul cinq secondes, elle donne la manche
  await A.evaluate(() => (G.NET.M.left = 68));
  await attend(P, () => !!G.NET.M.zo);
  const z = await A.evaluate(() => G.NET.M.zo.p);
  await B.evaluate((z) => G.tp([z.x + 7, z.y, z.z, Math.PI / 2]), z);
  await A.evaluate(() => (G.NET.M.left = 59));
  await A.evaluate((z) => G.tp([z.x, z.y, z.z, 0]), z);
  await B.waitForFunction(() => G.NET.M.zo?.a === 1 - G.NET.team && G.NET.M.zo.t[1 - G.NET.team] > 1.5);
  await photo(B, 'zone');
  await attend(P, () => G.NET.M.ph === 'end' && Math.max(...G.NET.M.sc) === 2);
  // l'arme revient à la manche suivante
  await B.waitForFunction(() => G.NET.M.ph === 'play' && !G.P.sans.length);
  // de retour au hub, chacun retrouve son équipement
  await A.evaluate(() => G.NET.toHub());
  await attend(P, () => G.NET.M.ph === 'hub' && G.P.kit.length === 3 && !G.P.impose && !G.P.lame);
  propre();
});

test('La Proie à trois', { timeout: 400000 }, async (t) => {
  const { P, ids, propre } = await groupe(t, ['Chef', 'Ami', 'Pote'], { mode: 'proie', map: 3, f: 0, bt: 1, vu: 'libre' });
  for (const p of P) await p.keyboard.press('KeyG');
  await attend(P, () => G.NET.M.ph === 'play' && !!G.NET.M.pr);
  const h = await P[0].evaluate(() => G.NET.M.pr),
    k = ids.indexOf(h),
    [c1, c2] = [0, 1, 2].filter((i) => i !== k);
  await P[k].waitForFunction(() => G.P.adr > 90 && G.C.adrRegen === 5);
  assert.equal(await P[c1].evaluate(() => G.C.adrRegen < 1), true);
  // les chasseurs sont ensemble, la Proie est contre tous
  assert.equal(await P[c1].evaluate((id) => G.NET.ami(id), ids[c2]), true);
  assert.equal(await P[c1].evaluate((id) => G.NET.ami(id), h), false);
  assert.equal(await P[k].evaluate((L) => L.some((id) => G.NET.ami(id)), [ids[c1], ids[c2]]), false);
  await photo(P[k], 'proie-moi');
  await photo(P[c1], 'proie-chasseur');
  // le grappin marche des deux côtés, se voit chez les autres, et une balle reçue le coupe
  assert.equal(await accroche(P[k]), true);
  // un câble court peut lâcher entre deux images des autres : on en tient un tendu pour la suite
  await P[k].evaluate(() => {
    G.P.inv = 0;
    G.P.gr = { p: { x: 0, y: 3, z: 0 }, t: 0, vol: 60, tire: false, bute: 0 };
    G.NET.grappin(G.P.gr.p);
  });
  await P[c1].waitForFunction(() => G.essais.cables() === 1);
  await P[c1].evaluate((id) => G.NET.hit(id, 5, 'body', 0, { x: 1, y: 0, z: 0 }), h);
  await P[k].waitForFunction(() => G.P.hp < 100 && !G.P.gr);
  await P[c1].waitForFunction(() => G.essais.cables() === 0);
  assert.equal(await accroche(P[c1]), true);
  // un chasseur ne blesse pas un chasseur
  await P[c2].evaluate(() => (G.P.inv = 0));
  await P[c1].evaluate((id) => G.NET.hit(id, 50, 'body', 1, { x: 1, y: 0, z: 0 }), ids[c2]);
  await P[c2].waitForTimeout(1500);
  assert.equal(await P[c2].evaluate(() => G.P.hp), 100);
  // la Proie élimine un chasseur : un point, elle reste
  await meurt(P[c2], h);
  await attend(P, (id) => G.NET.M.st[id]?.[0] === 1 && G.NET.M.pr === id, h);
  // un chasseur élimine la Proie : un point, et il prend sa place
  await P[k].evaluate(() => (G.P.adr = 10));
  await meurt(P[k], ids[c1]);
  await attend(P, (id) => G.NET.M.st[id]?.[0] === 1 && G.NET.M.pr === id, ids[c1]);
  await P[c1].waitForFunction(() => G.C.adrRegen === 5 && G.P.adr > 90);
  await P[k].waitForFunction(() => G.P.st !== 'dead' && G.C.adrRegen < 1 && G.P.adr < 40);
  // elle quitte le groupe : quelqu'un d'autre prend la place
  await P[c1].evaluate(() => G.NET.leave());
  await attend([P[k], P[c2]], (id) => G.NET.M.pr && G.NET.M.pr !== id, ids[c1]);
  assert.equal(await P[c1].evaluate(() => G.C.adrRegen === 2.2), true);
  propre();
});
