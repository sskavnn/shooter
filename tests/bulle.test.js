// Le terrain du ring : fabriqué à partir d'une graine, juste pour les deux, jouable, et taillé pour les armes votées
import test from 'node:test';
import assert from 'node:assert/strict';
import { BULLE, terrain, voit, voute, paroi } from '../js/bulle.js';
import { TIRAGES } from '../js/armes.js';

const GRAINES = Array.from({ length: 150 }, (_, i) => 1 + i * 104729),
  R = 0.32,
  sol = (T) => T.L.map((b) => ({ ...b, y1: b.y1 - BULLE.y, y2: b.y2 - BULLE.y })).filter((b) => b.t !== 'verre');

test('la même graine donne le même terrain, une autre un autre', () => {
  const T = TIRAGES[1],
    a = JSON.stringify(terrain(77, T));
  for (const g of GRAINES.slice(0, 20)) terrain(g, T); // vide ce qui était gardé en mémoire
  assert.equal(JSON.stringify(terrain(77, T)), a);
  assert.equal(new Set(GRAINES.map((g) => JSON.stringify(terrain(g, T).L))).size, GRAINES.length);
});
test('chaque terrain est le même vu des deux départs, et tout y est accessible', () => {
  for (const A of TIRAGES)
    for (const g of GRAINES) {
      const T = terrain(g, A),
        L = sol(T),
        ou = A.n + ', graine ' + g,
        cle = (b, s) => (s > 0 ? [b.x1, b.x2, b.z1, b.z2] : [-b.x2, -b.x1, -b.z2, -b.z1]).map((v) => (v + 0).toFixed(3).replace('-0.000', '0.000')).join() + b.y1.toFixed(2) + b.y2.toFixed(2) + b.t;
      assert.deepEqual(L.map((b) => cle(b, 1)).sort(), L.map((b) => cle(b, -1)).sort(), ou);
      assert.equal(T.ecart, 0, ou); // les lignes de tir conviennent aux armes
      const z0 = T.places[0][2];
      assert.ok(!voit(L, 0, z0, 0, -z0), ou); // les deux départs ne se voient pas
      // de proche en proche, par pas de 20 cm, on va d'un départ à l'autre et partout ailleurs sans rien escalader
      const p = 0.2,
        nx = Math.floor(T.hx / p),
        nz = Math.floor(T.hz / p),
        libre = (i, j) => ((i * p) / (T.hx - 0.4)) ** 2 + ((j * p) / (T.hz - 0.4)) ** 2 < 1 && !L.some((b) => b.y1 < 1.8 && b.y2 > 0.46 && i * p + R > b.x1 && i * p - R < b.x2 && j * p + R > b.z1 && j * p - R < b.z2),
        vu = new Set(),
        file = [[0, Math.round(z0 / p)]];
      let places = 0;
      for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) places += libre(i, j);
      while (file.length) {
        const [i, j] = file.pop(),
          k = i + ',' + j;
        if (vu.has(k) || !libre(i, j)) continue;
        vu.add(k);
        file.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
      }
      assert.ok(vu.has('0,' + -Math.round(z0 / p)) && vu.size === places, ou + ' : ' + vu.size + ' places sur ' + places);
    }
});
test('le terrain suit les armes', () => {
  const m = (i, f) => GRAINES.reduce((s, g) => s + f(terrain(g, TIRAGES[i])), 0) / GRAINES.length,
    vu = (i) => m(i, (T) => T.vu),
    long = (i) => m(i, (T) => T.hz);
  assert.ok(long(3) > long(1) && long(1) > long(0) && long(0) > long(4)); // verrou, assaut, pistolet, lame
  assert.ok(vu(2) < vu(0) && vu(0) < vu(3)); // la pompe a des coins, le verrou des lignes
});
test('la paroi garde dans l’ovale sans freiner le long du bord', () => {
  const T = terrain(5, TIRAGES[0]),
    p = { x: 40, z: 0 },
    v = { x: 6, z: 3 };
  assert.ok(paroi(T, p, v));
  assert.ok(p.x < T.hx && Math.abs(v.x) < 1e-9 && v.z === 3);
  assert.ok(!paroi(T, { x: 0, z: 0 }, v));
});
test('la caméra d’un duelliste reste dans la bulle, même dos au bord', () => {
  for (const A of TIRAGES) {
    const T = terrain(3, A);
    for (const [x, z] of [[T.hx - 0.4, 0], [0, T.hz - 0.4]]) {
      const o = { x, y: BULLE.y + 1.7, z },
        l = voute(T, o, { x: x ? 1 : 0, y: 0, z: z ? 1 : 0 });
      assert.ok(l > 1.5 && l < 3, A.n + ' : ' + l); // de quoi reculer, sans passer au travers
    }
  }
});
