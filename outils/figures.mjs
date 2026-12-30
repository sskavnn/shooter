/* Apprend aux bots les figures d'une map des Vagues : chaque départ, chaque direction, chaque enchaînement de touches est essayé
   avec le vrai personnage, puis rejoué avec des départs décalés. À relancer si une map ou les mouvements changent.
   node outils/figures.mjs            toutes les maps, écrit js/gestes-vagues.js (quelques minutes) */
import fs from 'fs';
import os from 'os';
import { fork } from 'child_process';
import { serveur, navigateur } from '../tests/outils.js';

const PAR = Math.max(1, os.cpus().length),
  MAX = 380; // figures gardées par map
// touches [de, à, touche], changements de cap [quand, de combien]
const MOTIFS = [
  { k: [[0.12, 0.22, 'KeyE']] },
  { k: [[0.32, 0.42, 'KeyE']] },
  { k: [[0.15, 2.2, 'KeyE']] },
  { k: [[0.35, 2.2, 'KeyE']] },
  { k: [[0.3, 0.4, 'Space']] },
  { k: [[0.3, 0.4, 'KeyE'], [1, 1.1, 'KeyE']] }, // prettier-ignore
  { k: [[0.15, 0.25, 'KeyE'], [0.7, 0.75, 'Space']], v: [[0.27, 0], [0.7, 0.62]] }, // prettier-ignore
  { k: [[0.15, 0.25, 'KeyE'], [0.7, 0.75, 'Space']], v: [[0.27, 0], [0.7, -0.62]] }, // prettier-ignore
  { k: [[0.15, 0.25, 'KeyE'], [0.7, 2.6, 'KeyE']], v: [[0.27, 0.35], [0.65, 1.8]] }, // prettier-ignore
  { k: [[0.15, 0.25, 'KeyE'], [0.7, 2.6, 'KeyE']], v: [[0.27, -0.35], [0.65, -1.8]] }, // prettier-ignore
  { k: [[0.12, 0.22, 'KeyE'], [0.5, 2.4, 'KeyE']] }, // prettier-ignore
];

// dans la page
function essaie({ carte, part, parts, MOTIFS }) {
  G.play();
  G.setBots({ n: 0 });
  G.terrainV(null);
  G.terrainV(carte);
  const X = G.CERV,
    N = X.plan(),
    m = G.map,
    b = G.neufBot(0),
    hyp = Math.hypot,
    DT = 1 / 60,
    F = { dive: 'dive', wallrun: 'wallrun', wallclimb: 'wallclimb', corner: 'corner', barre: 'barre', wheel: 'wheel', flip: 'flip', over: 'over', vault: 'vault', mantle: 'mantle' };
  for (const n of N) n.n = n.n.filter((q) => !q[2]); // à pied seulement
  const pres = (p) => {
    let k = -1,
      d = 1.1;
    N.forEach((n, i) => {
      const e = hyp(n.x - p.x, n.z - p.z);
      if (Math.abs(n.y - p.y) < 0.35 && e < d) ((d = e), (k = i));
    });
    return k;
  };
  // un essai : rend l'arrivée, la durée et le nom, ou rien
  function joue(x, y, z, a, o, { yaw = a, v0 = 0, max = 2.8 } = {}) {
    G.incarne(b, () => {
      G.tp([x, y, z, a]);
    });
    b.st = 'move';
    b.g = true;
    b.alive = true;
    b.adr = 100;
    b.hp = 100;
    b.bt = 0;
    b.v = { x: -Math.sin(a) * v0, y: 0, z: -Math.cos(a) * v0 };
    b.yaw = yaw;
    b.pitch = 0.1;
    b.garde = null;
    const K = b.cles,
      noms = [],
      on = {};
    for (const k in K) K[k] = false;
    b.tape.clear();
    let vol = false,
      t = 0;
    while (t < max) {
      t += DT;
      let c = a;
      for (const [t0, w] of o.v || []) if (t >= t0) c = w;
      b.mv = { x: -Math.sin(c), z: -Math.cos(c) };
      K.ShiftLeft = true;
      for (const [t0, t1, k] of o.k) {
        const i = t >= t0 && t < t1;
        if (i && !on[k + t0]) ((on[k + t0] = 1), b.tape.add(k));
        if (i || on[k + t0]) K[k] = i || o.k.some((q) => q[2] === k && t >= q[0] && t < q[1]);
      }
      if (o.r) {
        const e = Math.atan2(Math.sin(c - b.yaw), Math.cos(c - b.yaw));
        b.yaw += Math.max(-8 * DT, Math.min(8 * DT, e));
      }
      G.pas(b, DT);
      b.tape.clear();
      if (F[b.st] && noms.at(-1) !== F[b.st]) noms.push(F[b.st]);
      if (!b.g || b.st !== 'move') vol = true;
      if (b.p.y < -1) return null;
      if (vol && b.g && b.st === 'move' && t > 0.25) break;
      if (!vol && t > o.k[0][0] + 0.25) return null;
    }
    if (t >= max) return null;
    return { x: b.p.x, y: b.p.y, z: b.p.z, t, n: [...new Set(noms)].slice(0, 2).join('+') || 'saut' };
  }
  const L = [];
  for (let i = part; i < N.length; i += parts) {
    const n = N[i];
    // rien à grimper ni à sauter autour : la marche suffit
    if (n.y < 0.1 && !m.boxes.some((q) => q.t !== 'floor' && q.t !== 'stair' && q.y2 > 0.5 && n.x > q.x1 - 4.5 && n.x < q.x2 + 4.5 && n.z > q.z1 - 4.5 && n.z < q.z2 + 4.5)) continue;
    const { D } = X.dijkstra(i, { max: 60 }),
      best = new Map();
    for (let q = 0; q < 16; q++) {
      const a = (q * Math.PI) / 8;
      for (const M of MOTIFS) {
        const o = { k: M.k, ...(M.v ? { v: M.v.map(([t, w]) => [t, +(a + w).toFixed(2)]) } : {}) },
          r = joue(n.x, n.y, n.z, a, o);
        if (!r) continue;
        const k = pres(r);
        if (k < 0 || k === i) continue;
        const gain = Math.min(20, D[k]) / r.t;
        // au sol, un simple saut ou plongeon ne compte que s'il coupe vraiment
        const riche = /barre|corner|wallrun|wheel/.test(r.n);
        if (gain < (riche ? 0.95 : n.y < 0.1 && r.y < 0.1 ? 1.45 : 1.12)) continue;
        const c = k + (/wallrun|barre|corner|wheel/.test(r.n) ? 'f' : '');
        (best.get(c) || best.set(c, []).get(c)).push({ a, o, r, k, gain });
      }
    }
    for (const Q of best.values()) {
      Q.sort((p, q) => p.r.t - q.r.t);
      for (const { a, o, r, k, gain } of Q.slice(0, 4)) {
        // départ décalé, lancé ou arrêté ; regard ailleurs, sinon regard imposé
        const sur = (O, d) =>
          [[0.2, 0.1, 0], [-0.2, -0.15, 4], [0.1, -0.25, 6], [-0.1, 0.25, 2], [0, 0, 5]].filter(([x, z, v0], j) => { const s = joue(n.x + x, n.y, n.z + z, a, O, { v0, yaw: a + d * (j % 2 ? 1 : -1) }); return s && hyp(s.x - r.x, s.z - r.z) < 1.2 && Math.abs(s.y - r.y) < 0.5; }).length; // prettier-ignore
        let O = o;
        if (sur(O, 2) < 5) {
          O = { ...o, r: 1 };
          if (sur(O, 0.9) < 4) continue;
        }
        const s = /^(saut|vault|mantle|wallclimb\+mantle|over)$/.test(r.n);
        L.push([i, k, gain, [n.x, n.y, n.z, r.x, r.y, r.z, r.t].map((v) => +v.toFixed(2)), r.n, { a: +a.toFixed(2), ...O, ...(s ? { sobre: 1 } : {}) }]);
        break;
      }
    }
  }
  return { L, A: N.map((q) => q.n.map(([j]) => j)), portes: m.portes.map((q) => pres(q)), N: N.map((n) => [n.x, n.y, n.z]) };
}

if (process.argv[2] === 'part') {
  const [carte, part, parts] = process.argv.slice(3).map(Number),
    fin = [],
    site = await serveur(),
    { page } = await navigateur({ after: (f) => fin.push(f) }, site.url, { essai: true });
  const r = await page.evaluate(essaie, { carte, part, parts, MOTIFS });
  process.send(r, async () => {
    for (const f of fin) await f();
    await site.ferme();
    process.exit(0);
  });
} else {
  const { CARTES } = await import('../js/maps-vagues.js'),
    out = {};
  const travaux = CARTES.flatMap((_, c) => Array.from({ length: PAR }, (_, p) => [c, p])),
    R = CARTES.map(() => []);
  await Promise.all(
    Array.from({ length: PAR }, async () => {
      for (let w; (w = travaux.shift()); )
        R[w[0]].push(
          await new Promise((ok, non) => {
            const f = fork(new URL(import.meta.url).pathname, ['part', w[0], w[1], PAR]);
            f.once('message', ok);
            f.once('exit', (c) => c && non(new Error('échec ' + w)));
          }),
        );
    }),
  );
  CARTES.forEach((M, c) => {
    const { A, portes, N } = R[c][0],
      T = R[c].flatMap((r) => r.L).sort((p, q) => q[2] - p[2]),
      pris = new Set();
    const va = (E) => {
      const vu = new Set(portes),
        P = [...vu];
      while (P.length) for (const j of E[P.pop()] || []) vu.has(j) || (vu.add(j), P.push(j));
      return vu;
    };
    // d'abord ce qui ouvre un endroit, avec deux ou trois façons d'y aller ; ensuite ce qui fait gagner le plus de temps, en variant
    const E = A.map((q) => q.slice()),
      par = new Map();
    for (let t = 0; t < 40; t++) {
      const vu = va(E),
        S = T.filter((f) => !pris.has(f) && vu.has(f[0]) && !vu.has(f[1]) && (par.get(f[1]) || 0) < 3).sort((p, q) => p[3][6] - q[3][6]);
      if (!S.length) break;
      for (const f of S) {
        if ((par.get(f[1]) || 0) >= 3) continue;
        par.set(f[1], (par.get(f[1]) || 0) + 1);
        pris.add(f);
      }
      for (const f of pris) E[f[0]].push(f[1]);
    }
    const nec = pris.size,
      noms = new Map(),
      dep = new Map();
    const reste = T.filter((f) => !pris.has(f));
    while (pris.size < MAX && reste.length) {
      let b = 0,
        bs = -1;
      reste.forEach((f, i) => {
        const s = Math.min(4, f[2]) / (1 + (noms.get(f[4]) || 0) * 0.12) / (1 + (dep.get(f[0]) || 0));
        if (s > bs) ((bs = s), (b = i));
      });
      const [f] = reste.splice(b, 1);
      pris.add(f);
      noms.set(f[4], (noms.get(f[4]) || 0) + 1);
      dep.set(f[0], (dep.get(f[0]) || 0) + 1);
    }
    const vu = va(E),
      H = {};
    N.forEach(([, y], i) => { const h = (H[y.toFixed(1)] ||= [0, 0]); h[1]++; vu.has(i) && h[0]++; }); // prettier-ignore
    console.log(M.n, ':', T.length, 'trouvées,', nec, 'nécessaires,', pris.size, 'gardées ; atteint', JSON.stringify(H), JSON.stringify(N.filter((_, i) => !vu.has(i)).slice(0, 12)));
    out[M.id] = [...pris].map((f) => [...f[3], f[4], f[5]]);
  });
  fs.writeFileSync(
    new URL('../js/gestes-vagues.js', import.meta.url),
    '/* Figures des bots sur les maps des Vagues, écrites par outils/figures.mjs. Même forme que gestes.js. */\nexport const FIGURES = {\n' +
      Object.entries(out).map(([k, L]) => k + ': [\n' + L.map((f) => JSON.stringify(f)).join(',\n') + ',\n],\n').join('') + // prettier-ignore
      '};\n',
  );
}
