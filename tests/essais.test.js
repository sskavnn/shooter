// Les prototypes (js/essais.js) : grappin et balle à rebond, seul ; puis le mode « Une balle » à deux navigateurs
import test from 'node:test';
import assert from 'node:assert/strict';
import { serveur, relais, navigateur } from './outils.js';

const site = await serveur();
test.after(() => site.ferme());
const photo = async (p, n) => process.env.PHOTOS && p.screenshot({ path: process.env.PHOTOS + '/' + n + '.png' });

test('grappin et rebond, seul', { timeout: 180000 }, async (t) => {
  const { page, erreurs } = await navigateur(t, site.url, { essai: true });
  const r = await page.evaluate(async () => {
    const dt = 1 / 60,
      E = {},
      { ray, B, free, groundAt } = await import('./js/level.js'),
      touche = (k) => (G.press(k), G.release(k));
    G.play();
    // un départ dégagé avec un mur vertical à 10-20 m droit devant, au-dessus de la tête
    let lieu = null;
    for (let x = -14; x <= 14 && !lieu; x += 2)
      for (let z = 18; z <= 46 && !lieu; z += 2)
        for (let a = 0; a < 8 && !lieu; a++) {
          const yaw = (a * Math.PI) / 4,
            y = groundAt(x, z, 1);
          if (Math.abs(y) > 0.1 || !free(x, y + 0.02, z, 1.9)) continue;
          const d = { x: -Math.sin(yaw) * Math.cos(0.2), y: Math.sin(0.2), z: -Math.cos(yaw) * Math.cos(0.2) },
            h = ray({ x, y: y + 1.2, z }, d, 24);
          if (h.box && h.t > 10 && h.t < 18) lieu = [x, y, z, yaw];
        }
    E.lieu = lieu;
    const place = () => {
      G.tp(lieu);
      G.yaw = lieu[3];
      G.pitch = 0.2;
      for (const b of G.bots) b.p.x = 90;
      for (let i = 0; i < 20; i++) G.tick(dt);
      G.pitch = 0.2;
      G.render(dt);
      G.P.grCd = 0;
    };
    place();
    const p0 = { ...G.P.p };
    touche('KeyZ');
    G.tick(dt);
    E.parti = !!G.P.gr;
    let vmax = 0,
      n = 0;
    while (G.P.gr && n++ < 200) (G.tick(dt), (vmax = Math.max(vmax, Math.hypot(G.P.v.x, G.P.v.z))));
    E.dist = Math.hypot(G.P.p.x - p0.x, G.P.p.z - p0.z);
    E.vmax = vmax;
    E.duree = n * dt;
    E.repos = G.P.grCd;
    touche('KeyZ');
    G.tick(dt);
    E.tropTot = !!G.P.gr;
    // une balle reçue coupe le câble ; sauter aussi, en gardant l'élan
    place();
    touche('KeyZ');
    for (let i = 0; i < 25; i++) G.tick(dt);
    E.avantSaut = !!G.P.gr;
    touche('KeyE');
    G.tick(dt);
    E.saut = { gr: !!G.P.gr, v: Math.hypot(G.P.v.x, G.P.v.z), y: G.P.v.y };
    return E;
  });
  assert.ok(r.lieu, 'un endroit pour essayer');
  assert.equal(r.parti, true);
  assert.ok(r.dist > 5, 'il avance vraiment : ' + JSON.stringify(r));
  assert.ok(r.vmax > 11 && r.vmax < 22, JSON.stringify(r));
  assert.ok(r.repos > 3);
  assert.equal(r.tropTot, false);
  assert.equal(r.avantSaut, true);
  assert.equal(r.saut.gr, false);
  assert.ok(r.saut.v > 6 && r.saut.y > 4, JSON.stringify(r.saut));

  const k = await page.evaluate(async () => {
    const { ricoche, renvoie } = await import('./js/rebond.js');
    const n = [1, 0, 0],
      dir = (a) => ({ x: -Math.sin(a), y: 0, z: Math.cos(a) }); // a : angle avec la paroi
    const v = renvoie(n, dir(0.5));
    return { rase: ricoche('pistolet', n, dir(0.5)), face: ricoche('pistolet', n, dir(1.3)), fusil: ricoche('fusil', n, dir(0.5)), v: [v.x, v.z], d: [Math.sin(0.5), Math.cos(0.5)] };
  });
  assert.deepEqual([k.rase, k.face, k.fusil], [true, false, false]);
  assert.ok(Math.hypot(k.v[0] - k.d[0], k.v[1] - k.d[1]) < 1e-6);

  // en jeu : un tir rasant contre un mur touche un bot placé sur la trajectoire renvoyée, au ralenti comme en direct
  const tir = await page.evaluate(async () => {
    const dt = 1 / 60,
      { ray, boxNormal, free, groundAt } = await import('./js/level.js'),
      { renvoie } = await import('./js/rebond.js'),
      E = {};
    G.CERV.pense = () => {};
    let cas = null;
    for (let x = -14; x <= 14 && !cas; x += 1)
      for (let z = 18; z <= 46 && !cas; z += 1)
        for (let a = 0; a < 24 && !cas; a++) {
          const yaw = (a * Math.PI) / 12 + 0.13,
            d = { x: -Math.sin(yaw), y: 0, z: -Math.cos(yaw) };
          if (Math.abs(groundAt(x, z, 1)) > 0.05 || !free(x, 0.02, z, 1.9)) continue;
          const h = ray({ x, y: 1.35, z }, d, 9);
          if (!h.box || h.t < 4 || h.t > 8) continue;
          const e = { x: x + d.x * h.t, y: 1.35, z: z + d.z * h.t },
            n = boxNormal(e, h.box),
            c = Math.abs(n[0] * d.x + n[2] * d.z);
          if (n[1] || c > 0.65 || c < 0.3) continue;
          const v = renvoie(n, d),
            q = { x: e.x + v.x * 4, z: e.z + v.z * 4 };
          if (ray({ x: e.x + v.x * 0.02, y: 1.35, z: e.z + v.z * 0.02 }, v, 5.5).box || Math.abs(groundAt(q.x, q.z, 1)) > 0.05 || !free(q.x, 0.02, q.z, 1.9)) continue;
          cas = { x, z, yaw, q };
        }
    E.cas = cas;
    const b = G.bots.find((o) => o.npc);
    let hausse = -0.1;
    const essai = (lent) => {
      G.tp([cas.x, 0, cas.z, cas.yaw]);
      G.press('Digit1');
      G.release('Digit1');
      const pas = (n) => {
        for (let i = 0; i < n; i++) {
          for (const o of G.bots) if (o !== b) o.p.x = 90;
          Object.assign(b.p, { x: cas.q.x, y: 0, z: cas.q.z });
          Object.assign(b, { alive: true, cd: 9, inv: 0 });
          Object.assign(b.v, { x: 0, y: 0, z: 0 });
          G.yaw = cas.yaw;
          G.pitch = hausse;
          G.P.hp = 100;
          G.tick(dt);
          G.render(dt);
        }
      };
      G.m(false, true);
      cas.q = { x: 60, z: 60 };
      pas(50);
      G.P.adr = 100;
      Object.assign(G.P, { bt: 9, btD: 9 });
      pas(3);
      // le bot se met sur la ligne d'aperçu, à 3 m du rebond ; elle passe à l'orange
      let l, n;
      for (hausse = 0; hausse > -0.4; hausse -= 0.02) {
        pas(2);
        l = G.essais.apercu();
        if (!l) continue;
        n = Math.hypot(l.z[0] - l.a[0], l.z[2] - l.a[2]);
        if (n > 3.5 && l.a[1] + ((l.z[1] - l.a[1]) / n) * 3 < 1.25) break; // à hauteur de torse
      }
      cas.q = { x: l.a[0] + ((l.z[0] - l.a[0]) / n) * 3, z: l.a[2] + ((l.z[2] - l.a[2]) / n) * 3 };
      pas(3);
      const vise = G.essais.apercu()?.touche;
      if (!lent) G.P.bt = 0;
      pas(2);
      b.hp = 100;
      const apres = !!G.essais.apercu();
      G.m(true, true);
      pas(1);
      G.m(false, true);
      pas(40);
      return { vise, apres, hp: b.hp };
    };
    E.direct = essai(false);
    E.lent = essai(true);
    return E;
  });
  assert.ok(tir.cas, 'un mur pour essayer');
  assert.deepEqual([tir.direct.vise, tir.direct.apres], [true, false], JSON.stringify(tir)); // l'aperçu n'existe qu'au ralenti
  assert.deepEqual([tir.lent.vise, tir.lent.apres], [true, true], JSON.stringify(tir));
  assert.ok(tir.direct.hp < 100 && tir.lent.hp < 100, JSON.stringify(tir));
  assert.deepEqual(erreurs, []);
});

test('une balle, à deux', { timeout: 300000 }, async (t) => {
  const r = relais(),
    [chef, ami] = await Promise.all([0, 1].map(() => navigateur(t, site.url, { relais: r, essai: true })));
  const A = chef.page,
    B = ami.page,
    tous = (f, arg) => Promise.all([A, B].map((p) => p.waitForFunction(f, arg, { timeout: 60000 })));
  await A.evaluate(() => localStorage.setItem('tps-match', JSON.stringify({ mode: 'balle', map: 3, f: 1, bt: 1, vu: 'libre' })));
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
  await A.keyboard.press('KeyG');
  await B.keyboard.press('KeyG');
  await tous(() => G.NET.M.ph === 'play' && G.NET.M.mode === 'balle');
  await tous(() => G.P.w === 0 && G.P.ammo[0] === 1);
  await A.keyboard.press('Digit2');
  await A.keyboard.press('KeyR');
  await A.waitForTimeout(1500);
  assert.deepEqual(await A.evaluate(() => [G.P.w, G.P.ammo[0]]), [0, 1]);

  // une touche à la jambe élimine et rend une balle ; l'autre revient avec une seule
  const sB = await B.evaluate(() => [G.P.p.x, G.P.p.y, G.P.p.z]);
  await A.waitForTimeout(2500); // la protection du départ passe
  await A.evaluate(([x, y, z]) => {
    const b = G.bots.find((q) => q.net);
    G.P.ammo[0] = 1;
    G.essais.touche(b, 'leg');
  }, sB);
  await B.waitForFunction(() => G.P.st === 'dead', null, { timeout: 20000 });
  await A.waitForFunction(() => G.P.ammo[0] === 2, null, { timeout: 20000 });
  await B.waitForFunction(() => G.P.st !== 'dead' && G.P.ammo[0] === 1, null, { timeout: 30000 });
  await tous(() => Object.values(G.NET.M.st).some((v) => v[0] === 1));

  // le câble de l'un se voit chez l'autre, puis disparaît
  await A.evaluate(() => G.NET.grappin({ x: G.P.p.x, y: 4, z: G.P.p.z + 3 }));
  await B.waitForFunction(() => G.essais.cables() === 1, null, { timeout: 20000 });
  await photo(B, 'cable');
  await A.evaluate(() => G.NET.grappin());
  await B.waitForFunction(() => G.essais.cables() === 0, null, { timeout: 20000 });
  assert.deepEqual(chef.erreurs, []);
  assert.deepEqual(ami.erreurs, []);
});
