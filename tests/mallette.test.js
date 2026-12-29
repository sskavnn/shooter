// Règles de la Mallette, sans navigateur : socle de chaque carte, vol, points, planque, retour au centre
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, FORMATS, buildMap } from '../js/maps.js';
import { setWorld, free, groundAt, LIM } from '../js/level.js';
import { MAL, neuve, socle, pas, lance, code, decode } from '../js/mallette.js';

const joueur = (id, team, x, y, z) => ({ id, team, p: { x, y, z }, h: 1.8 }),
  tours = (m, s, J, dt = 1 / 60) => {
    for (let t = 0; t < s; t += dt) pas(m, dt, J);
  };

test('le socle est libre et équitable sur toutes les cartes', () => {
  for (const i in MAPS)
    for (const f of FORMATS) {
      setWorld(buildMap(+i, f));
      const a = socle(0),
        b = socle(1),
        nom = MAPS[i].id + ' ' + f;
      for (const p of [a, b]) {
        assert.ok(free(p.x, p.y + 0.02, p.z, 1.9), nom + ' : place prise');
        assert.ok(Math.abs(groundAt(p.x, p.z, p.y + 0.05) - p.y) < 0.01, nom + ' : pas posé au sol');
      }
      assert.ok(Math.hypot(a.x + b.x, a.z + b.z) < 0.01, nom);
      assert.ok(Math.abs(a.z) < 0.01, nom + ' : plus près d’une équipe, z = ' + a.z);
    }
});

test('lancée dans tous les sens, elle finit toujours prenable ou de retour au centre', () => {
  for (const i in MAPS)
    for (const f of [1, 5]) {
      setWorld(buildMap(+i, f));
      const [x, y, z] = buildMap(+i, f).spawns[0][0];
      for (const [ox, oy, oz] of [[x, y, z], Object.values(socle(0))])
        for (let a = 0; a < 24; a++) {
          const m = neuve(0);
          m.h = 'a';
          lance(m, { x: ox, y: oy + 1.3, z: oz }, { x: Math.cos(a), y: 0.4 * Math.sin(a * 3), z: Math.sin(a) });
          tours(m, 6, []);
          assert.equal(m.e, 3, MAPS[i].id + ' : toujours en l’air');
          assert.ok(m.p.y > 0 && m.p.x >= LIM.x1 && m.p.x <= LIM.x2 && m.p.z >= LIM.z1 && m.p.z <= LIM.z2, 'hors de la carte');
          assert.ok(Math.abs(groundAt(m.p.x, m.p.z, m.p.y) - m.p.y) < 0.4, 'elle flotte');
          tours(m, MAL.retour, []);
          assert.equal(m.e, 0);
        }
    }
});

test('points, planque, passe et chute', () => {
  setWorld(buildMap(0, 1));
  const m = neuve(0),
    s = socle(0),
    a = joueur('a', 0, s.x, s.y, s.z),
    b = joueur('b', 1, s.x + 8, s.y, s.z);
  tours(m, 2, [a, b]);
  assert.equal(m.e, 0, 'prise pendant l’attente');
  tours(m, 1.1, [a, b]);
  assert.equal(m.h, 'a');
  tours(m, 4, [a, b]);
  assert.ok(Math.abs(m.s[0] - 4) < 0.15, 'points : ' + m.s);
  tours(m, 4, [a, b]);
  assert.equal(m.f, 1);
  assert.ok(m.s[0] < 5.1, 'les points auraient dû s’arrêter : ' + m.s);
  a.p.x += 5;
  tours(m, 1, [a, b]);
  assert.equal(m.f, 0);
  // le réseau ne change rien à l'état
  const d = decode(JSON.parse(JSON.stringify(code(m))));
  assert.equal(d.h, 'a');
  assert.deepEqual(d.s.map(Math.round), m.s.map(Math.round));
  // celui qui la lance ne la rattrape pas aussitôt, l'autre l'intercepte
  lance(m, { x: a.p.x, y: a.p.y + 1.3, z: a.p.z }, { x: 0, y: 1, z: 0 });
  tours(m, 0.3, [a]);
  assert.equal(m.h, '');
  Object.assign(b.p, a.p, { y: 0 });
  tours(m, 3, [b]);
  assert.equal(m.h, 'b');
  // le porteur meurt : elle tombe sur place, puis revient
  tours(m, 2, []);
  assert.equal(m.e, 3);
  assert.ok(Math.hypot(m.p.x - b.p.x, m.p.z - b.p.z) < 1);
  tours(m, MAL.retour, []);
  assert.equal(m.e, 0);
  assert.ok(m.s[0] > 4 && m.s[1] > 0, 'le score reste');
  // messages faux : refusés ou bornés
  for (const x of [null, [], 'x', [1, 9], Array(15).fill('a')]) assert.equal(decode(x), null);
});
