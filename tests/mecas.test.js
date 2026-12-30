// Contre du ralenti, arme lancée, armes imposées, Proie, temps du parcours : d'abord les règles, puis le jeu seul
import test from 'node:test';
import assert from 'node:assert/strict';
import * as AR from '../js/armes.js';
import * as PR from '../js/proie.js';
import * as TP from '../js/temps.js';
import { serveur, navigateur } from './outils.js';

test('tirage des armes : tout sort une fois avant de revenir, jamais deux fois de suite', () => {
  let sac = [],
    d = -1;
  const L = [];
  for (let i = 0; i < AR.TIRAGES.length * 6; i++) {
    const avant = d;
    [d, sac] = AR.tire(sac, d);
    assert.notEqual(d, avant);
    L.push(d);
  }
  for (let i = 0; i < 6; i++) assert.equal(new Set(L.slice(i * AR.TIRAGES.length, (i + 1) * AR.TIRAGES.length)).size, AR.TIRAGES.length);
});

test('zone : disputée elle n’avance pas, le temps s’additionne', () => {
  const z = AR.zone({ x: 0, y: 0, z: 0 }),
    a = { team: 0, p: { x: 1, y: 0, z: 0 } },
    b = { team: 1, p: { x: 0, y: 0, z: 2 } },
    loin = { team: 1, p: { x: 0, y: 0, z: 9 } },
    etage = { team: 1, p: { x: 0, y: 3.2, z: 0 } };
  assert.equal(AR.tient(z, 3, [a, loin, etage]), -1);
  assert.equal(AR.tient(z, 9, [a, b]), -1);
  assert.deepEqual([z.a, z.t], [2, [3, 0]]);
  assert.equal(AR.tient(z, 9, []), -1);
  assert.deepEqual(AR.decode(AR.code(z)), z);
  assert.equal(AR.tient(z, 2, [a]), 0);
  assert.equal(AR.decode([1, 2]), null);
});

test('la Proie : qui l’élimine prend sa place, sinon quelqu’un d’autre', () => {
  assert.equal(PR.suivante('b', 'a', ['a', 'b', 'c']), 'b');
  assert.equal(PR.suivante('', 'a', ['a', 'b', 'c'], () => 0.99), 'c');
  assert.equal(PR.suivante('parti', 'a', ['a', 'b'], () => 0), 'b');
  assert.equal(PR.suivante('', 'a', ['a']), 'a');
  assert.equal(PR.suivante('', '', []), '');
  // repérée par moments quand elle bouge, tout le temps quand elle se cache
  const o = {};
  let vus = 0;
  for (let t = 0; t < 14; t += 0.1) if (PR.repere(o, 0.1, { x: t * 3, y: 0, z: 0 })) vus++;
  assert.ok(vus > 12 && vus < 40, 'vue ' + vus);
  for (let t = 0; t < 9; t += 0.1) PR.repere(o, 0.1, { x: 50, y: 0, z: 0 });
  assert.equal(o.fixe, true);
});

test('fantôme emballé puis relu, données abîmées refusées', () => {
  const rec = Array.from({ length: 400 }, (_, i) => [i * 0.07, -40 + i * 0.1, 3.25, -12.5, 1.5, i % 2 ? 'wallrun' : 'slide', 8.5, 0, -1.2, 0.5, 1, 0, i % 2 ? [1, 0, -1] : 0]),
    s = TP.emballe(rec),
    L = TP.deballe(s);
  assert.equal(L.length, 400);
  assert.deepEqual(L[1], [0.07, -39.9, 3.25, -12.5, 1.5, 'wallrun', 8.5, 0, -1.2, 0.5, 1, 0, [1, 0, -1]]);
  assert.equal(L[2][12], 0);
  assert.equal(TP.deballe(s.slice(0, 101)), null);
  assert.equal(TP.deballe('é'), null);
  assert.equal(TP.deballe({}), null);
  // un passage très long est allégé
  assert.ok(TP.deballe(TP.emballe(Array.from({ length: 5000 }, (_, i) => [i * 0.05, 0, 0, 0, 0, 'ground', 0, 0, 0, 0, 0, 1, 0]))).length <= 1501);
});

test('tableau des temps et choix du rival', () => {
  const A = {};
  TP.note(A, 'Léo', 24.314);
  TP.note(A, 'Zoé', 31);
  assert.equal(TP.note(A, 'Léo', 24.31), false);
  assert.equal(TP.note(A, 'Tricheur', 0.5), false);
  const T = TP.tableau(A, 'Moi', 28);
  assert.deepEqual(T.map((q) => q.n), ['Léo', 'Moi', 'Zoé']);
  assert.equal(TP.rival(T, null), 'Léo'); // le pote juste devant
  assert.equal(TP.rival(T, 'Zoé'), 'Zoé');
  assert.equal(TP.rival(T, 'Parti'), 'Léo');
  assert.equal(TP.rival(T, '-'), null);
  assert.equal(TP.rival(TP.tableau(A, 'Moi', 20), null), '');
  assert.equal(TP.suivant(T, 'Zoé'), '-');
  assert.equal(TP.suivant(T, 'Léo'), '');
  assert.equal(TP.suivant(T, null), 'Léo');
});

const site = await serveur();
test.after(() => site.ferme());

test('contre du ralenti et arme lancée, face à un bot', { timeout: 180000 }, async (t) => {
  const { page, erreurs } = await navigateur(t, site.url, { essai: true });
  const r = await page.evaluate(async () => {
    const dt = 1 / 60,
      E = {};
    G.play();
    G.tp([0, 0, 16.2, Math.PI]);
    for (let i = 0; i < 30; i++) G.tick(dt);
    const b = G.bots.find((q) => q.npc);
    G.CERV.pense = () => {};
    const place = (d) => {
        for (const q of G.bots) if (q.npc && q !== b) q.p.x = 60;
        Object.assign(b.p, { x: G.P.p.x, y: G.P.p.y, z: G.P.p.z + d });
        Object.assign(b, { alive: true, cd: 9, yaw: 0 });
      },
      pas = (n, d = 6) => {
        for (let i = 0; i < n; i++) (place(d), G.tick(dt));
      },
      touche = (k) => (G.press(k), G.release(k));
    const ralenti = (avance, adr) => {
      b.bt = 0;
      pas(40);
      G.P.adr = adr;
      b.bt = 2;
      pas(1);
      const pris = G.P.caught;
      pas(Math.round(avance / dt));
      touche('KeyF');
      pas(2);
      return { pris, libre: !G.P.caught && !(G.P.bt > 0), adr: Math.round(G.P.adr) };
    };
    E.bon = ralenti(0.3, 40);
    pas(30);
    E.reste = !G.P.caught && b.bt > 0; // libre jusqu'au bout de ce ralenti
    E.tard = ralenti(0.75, 40);
    E.pauvre = ralenti(0.3, 20);
    E.encore = ralenti(0.3, 40); // et le suivant me reprend, puis se contre aussi
    // l'arme : pas tant qu'elle n'est pas vide (sans l'essai « sacrifier son arme », testé dans essais-modes)
    (await import('./js/essais.js')).ESSAIS.sacrifice = 0;
    b.bt = 0;
    pas(60);
    touche('Digit2');
    pas(60);
    b.hp = 100;
    touche('KeyG');
    pas(2);
    E.pleine = G.P.w;
    G.P.ammo[G.P.w] = 0;
    const w = G.P.w;
    // la caméra se place derrière moi, puis je vise : c'est elle qui donne la visée
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 20; i++) G.render(0.05);
      const q = b.m.b.chest.position.clone().sub(G.cam.position);
      G.yaw = Math.atan2(-q.x, -q.z);
      G.pitch = Math.atan2(q.y, Math.hypot(q.x, q.z));
    }
    G.render(0.05);
    touche('KeyG');
    pas(2);
    E.lancee = { sans: G.P.sans.slice(), w: G.P.w, autre: G.pm.guns.fusil[0].visible };
    pas(50);
    E.choc = { hp: b.hp, lent: b.slowT > 0, tremble: b.shakeT > 0 };
    touche('Digit2');
    pas(3);
    E.partie = G.P.w;
    pas(90);
    E.tours = [G.P.sans.length];
    // je vais la chercher
    const o = G.LANCES.L.get('moi:' + w);
    E.sol = o?.m.e;
    G.P.p.x = o.m.p.x;
    G.P.p.z = o.m.p.z;
    pas(5, 12);
    E.reprise = { sans: G.P.sans.length, objets: G.LANCES.L.size };
    touche('Digit2');
    pas(30, 12);
    E.enMain = [G.P.w, G.P.ammo[w]];
    // perdue, puis rendue au retour en jeu
    G.P.rel = 0;
    G.P.ammo[w] = 0;
    pas(2, 12);
    touche('KeyG');
    pas(2, 12);
    const perdue = G.P.sans.length;
    G.P.inv = 0;
    G.hurt(500, b, { x: 1, y: 0, z: 0 }, 'body');
    pas(200, 12);
    E.retour = [perdue, G.P.sans.length, G.LANCES.L.size, G.P.st];
    return E;
  });
  assert.ok(r.bon.pris && r.bon.libre && Math.abs(r.bon.adr - 15) < 2, JSON.stringify(r.bon));
  assert.equal(r.reste, true);
  assert.equal(r.tard.libre, false);
  assert.equal(r.pauvre.libre, false);
  assert.equal(r.encore.libre, true);
  assert.equal(r.pleine, 1);
  assert.deepEqual(r.lancee, { sans: [1], w: 0, autre: false });
  assert.deepEqual(r.choc, { hp: 80, lent: true, tremble: true });
  assert.equal(r.partie, 0);
  assert.equal(r.sol, 3);
  assert.deepEqual(r.reprise, { sans: 0, objets: 0 });
  assert.deepEqual(r.enMain, [1, 0]);
  assert.deepEqual(r.retour, [1, 0, 0, 'move']);
  assert.deepEqual(erreurs, []);
});
