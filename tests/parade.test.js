// La parade à la lame : d'abord seul face à un bot, au pas près, puis entre deux navigateurs sur le ring
import test from 'node:test';
import assert from 'node:assert/strict';
import { serveur, relais, navigateur } from './outils.js';

const site = await serveur();
test.after(() => site.ferme());

test('parade contre un bot', { timeout: 180000 }, async (t) => {
  const { page, erreurs } = await navigateur(t, site.url, { essai: true });
  const r = await page.evaluate(() => {
    const dt = 1 / 60,
      E = {};
    G.play();
    G.tp([0, 0, 16.2, Math.PI]); // dans l'arène, tourné vers le sud
    for (let i = 0; i < 30; i++) G.tick(dt);
    const b = G.bots.find((q) => q.npc);
    G.CERV.pense = () => {}; // les bots ne décident plus rien
    // un seul bot, collé devant moi (dos : derrière), qui ne fait que ce qu'on lui dit
    const pas = (n, dos) => {
      for (let i = 0; i < n; i++) {
        for (const q of G.bots) if (q.npc && q !== b) q.p.x = 60;
        const s = dos ? -1 : 1;
        Object.assign(b.p, { x: G.P.p.x - Math.sin(G.yaw) * 1.1 * s, y: G.P.p.y, z: G.P.p.z - Math.cos(G.yaw) * 1.1 * s });
        b.yaw = G.yaw + (dos ? 0 : Math.PI);
        b.alive = true;
        b.hp = 100;
        b.cd = 9; // il ne tire pas
        G.tick(dt);
      }
    };
    // avance : combien de temps avant le coup du bot la touche est donnée
    const essai = (avance, { dos = false, touche = true, arme = 'Digit4' } = {}) => {
      G.tp([0, 0, 16.2, Math.PI]);
      G.P.hp = 100;
      G.press(arme);
      G.release(arme);
      pas(90, dos);
      Object.assign(G.P, { hp: 100, inv: 0, sonT: 0, parT: 9, dc: null });
      Object.assign(b, { melT: 9, sonT: 0, melF: false, melCd: 9 });
      if (touche) (G.press('KeyX'), G.release('KeyX'));
      pas(Math.round(avance / dt), dos);
      b.melT = 0.19;
      b.melF = false;
      pas(4, dos);
      return { hp: G.P.hp, bot: b.sonT > 0, lame: !!G.P.lame, t: G.P.parT };
    };
    E.sans = essai(0.1, { touche: false });
    E.bonne = essai(0.1);
    E.tard = essai(0.35);
    E.dos = essai(0.1, { dos: true });
    E.pistolet = essai(0.1, { arme: 'Digit1' });
    // ratée : ni coup, ni seconde parade, ni changement d'arme avant la fin ; puis tout revient
    G.tp([0, 0, 16.2, Math.PI]);
    G.press('Digit4');
    G.release('Digit4');
    pas(90);
    const clic = () => {
      G.m(true, false);
      pas(1);
      G.m(false, false);
    };
    G.press('KeyX');
    G.release('KeyX');
    pas(24); // 0,4 s
    clic();
    G.press('Digit2');
    G.release('Digit2');
    pas(2);
    E.ouvert = { coup: G.P.lamU < 1, lame: !!G.P.lame };
    pas(30);
    clic();
    pas(1);
    E.apres = { coup: G.P.lamU < 1 };
    // réussie : la riposte part aussitôt, et le bot sonné ne peut ni tirer ni frapper
    E.riposte = essai(0.1);
    b.cd = 0;
    b.hp = 100;
    clic();
    pas(1);
    E.riposte.coup = G.P.lamU < 1;
    let s = 0;
    while (b.sonT > 0 && s++ < 200) pas(1);
    E.duree = (s + 5) / 60;
    return E;
  });
  assert.ok(r.sans.hp < 100 && !r.sans.bot, 'sans parade, le coup fait mal');
  assert.ok(r.bonne.lame, 'la lame est en main');
  assert.deepEqual([r.bonne.hp, r.bonne.bot], [100, true], 'parade réussie : aucun dégât, attaquant sonné');
  assert.ok(r.tard.hp < 100 && !r.tard.bot, 'trop tôt : la garde est retombée');
  assert.ok(r.dos.hp < 100 && !r.dos.bot, 'dans le dos, on ne pare pas');
  assert.ok(r.pistolet.hp < 100 && !r.pistolet.bot, 'au pistolet, X reste le coup de crosse');
  assert.deepEqual(r.ouvert, { coup: false, lame: true });
  assert.equal(r.apres.coup, true);
  assert.equal(r.riposte.coup, true);
  assert.ok(r.duree > 0.5 && r.duree < 0.75, 'sonné ' + r.duree + ' s');
  assert.deepEqual(erreurs, []);
});

test('parade entre deux joueurs, sur le ring', { timeout: 240000 }, async (t) => {
  const r = relais(),
    J = await Promise.all([0, 1].map(() => navigateur(t, site.url, { relais: r, essai: true }))),
    [A, B] = J.map((j) => j.page),
    tous = (f, a) => Promise.all([A, B].map((p) => p.waitForFunction(f, a, { timeout: 60000 })));
  // rien n'est dessiné, sauf pour les photos : les images vont assez vite pour une fenêtre d'un quart de seconde
  for (const p of [A, B])
    await p.evaluate(() => {
      window.dessine = false;
      for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const o = WebGL2RenderingContext.prototype[k];
        WebGL2RenderingContext.prototype[k] = function (...a) {
          if (window.dessine) o.apply(this, a);
        };
      }
      G.STASH.poseLame({ on: 1 });
    });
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
  await A.keyboard.press('KeyT');
  await B.keyboard.press('KeyT');
  await tous(() => G.NET.scrutin());
  for (const p of [A, B]) await p.keyboard.press('Digit5'); // lame seule
  await tous(() => G.NET.M.du?.ph === 2);
  // face à face au bord du ring, où rien ne gêne, à 1,4 m, lame en main
  await A.evaluate(() => (G.tp([6.9, 14, 0.7, 0]), G.press('Digit4'), G.release('Digit4'), (G.P.lamT = 0)));
  await B.evaluate(() => (G.tp([6.9, 14, -0.7, Math.PI]), G.press('Digit4'), G.release('Digit4'), (G.P.lamT = 0)));
  // la lame est déjà en main au départ du duel : attendre qu'elle soit ressortie, et que chacun voie l'autre à sa nouvelle place
  await tous(() => G.P.lame && G.P.lamT > 0.6 && G.bots.some((b) => b.net && b.lam?.main && Math.hypot(b.p.x - G.P.p.x, b.p.z - G.P.p.z) < 1.6));
  await tous(() => ((G.P.inv = 0), true));
  const etat = (p) => p.evaluate(() => ({ hp: G.P.hp, son: G.P.sonT > 0 })),
    frappe = () => B.evaluate(() => (G.m(true, false), setTimeout(() => G.m(false, false), 60)));

  await A.evaluate(() => {
    window.vu = false; // l'attaquant se voit sonné chez celui qui pare
    const f = () => (requestAnimationFrame(f), (vu ||= G.bots.some((q) => q.net && q.son)));
    f();
  });
  // une parade donnée d'avance, comme le ferait un joueur qui lit le coup
  // garde et coup partent ensemble : le coup arrive au milieu du quart de seconde. Frapper après avoir vu la garde le faisait arriver juste à la limite.
  await B.evaluate(() => {
    window.garde = false; // l'attaquant voit la garde se lever
    const f = () => (requestAnimationFrame(f), (garde ||= G.bots.some((b) => b.lam?.par >= 0)));
    f();
  });
  await Promise.all([A.evaluate(() => (G.press('KeyX'), G.release('KeyX'))), frappe()]);
  await B.waitForFunction(() => G.P.sonT > 0, null, { polling: 'raf', timeout: 5000 });
  assert.equal(await B.evaluate(() => garde), true, 'l’attaquant voit la garde');
  assert.equal((await etat(A)).hp, 100, 'aucun dégât chez celui qui pare');
  await A.waitForFunction(() => vu, null, { timeout: 5000 });
  // sans parade, le même coup touche
  await A.waitForTimeout(1500);
  await frappe();
  await A.waitForFunction(() => G.P.hp < 100, null, { timeout: 5000 });
  assert.equal((await etat(B)).son, false);
  assert.deepEqual(J.flatMap((j) => j.erreurs), []);
});
