/* Modèles propres aux finitions épiques. On part de l'arme d'origine, on retire quelques pièces, on en pose d'autres :
   la bouche, la visée, le chargeur et les prises de main restent au même endroit, donc les gestes et le jeu ne changent pas.
   Repère, en centimètres : f vers l'avant, y vers le haut, l'origine est la main droite. */
const PI2 = Math.PI * 2;
// ligne douce passant par tous les points (fermée ou non)
const doux = (L, n = 5, ferme = true) => {
  const R = [],
    N = L.length,
    at = (i) => (ferme ? L[(i + N) % N] : L[Math.max(0, Math.min(N - 1, i))]);
  for (let i = 0; i < (ferme ? N : N - 1); i++)
    for (let k = 0; k < n; k++) {
      const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; // prettier-ignore
      R.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
  if (!ferme) R.push(L[N - 1]);
  return R;
};
// cordon posé sur un flanc : suit une ligne, largeur w(q) de 0 à 1
const cordon = (K, slot, L, w, ep, x) => {
  const A = [], B = []; // prettier-ignore
  L.forEach(([f, y], i) => {
    const [a, b] = [L[Math.max(0, i - 1)], L[Math.min(L.length - 1, i + 1)]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = (typeof w === 'function' ? w(i / (L.length - 1)) : w) / 2, X = (-(b[1] - a[1]) / d) * k, Y = ((b[0] - a[0]) / d) * k; // prettier-ignore
    A.push([f + X, y + Y]);
    B.unshift([f - X, y - Y]);
  });
  K.ex(slot, [...A, ...B], ep, { x, bev: Math.min(0.1, ep * 0.4) });
};
const deux = (x, fn) => [-1, 1].forEach((s) => fn(s * x, s));
const cristal = (K, slot, f, y, l, a, w, x = 0) => { const c = Math.cos(a), s = Math.sin(a); K.ex(slot, [[0, -w / 2], [l * 0.72, -w * 0.5], [l, 0.06 * w], [l * 0.78, w / 2], [0, w * 0.42]].map(([u, v]) => [f + u * c - v * s, y + u * s + v * c]), w * 0.85, { x, bev: w * 0.27 }); }; // prettier-ignore
const petales = (K, f, y, s, x, a = 0) => { for (let i = 0; i < 5; i++) { const t = a + (i / 5) * PI2; K.ball('acc', s * 0.42, f + Math.cos(t) * s * 0.52, y + Math.sin(t) * s * 0.52, x); } K.ball('gold', s * 0.24, f, y, x + Math.sign(x) * s * 0.3); }; // prettier-ignore
const ogive = (f, y, w, h, n = 7) => { const L = [[f - w / 2, y], [f + w / 2, y]]; for (let i = 0; i <= n; i++) { const t = i / n; L.push([f + (w / 2) * Math.max(0, Math.cos(t * 1.571)) ** 0.8, y + h * 0.5 + h * 0.5 * Math.sin(t * 1.571)]); } for (let i = n - 1; i >= 0; i--) { const t = i / n; L.push([f - (w / 2) * Math.max(0, Math.cos(t * 1.571)) ** 0.8, y + h * 0.5 + h * 0.5 * Math.sin(t * 1.571)]); } return L; }; // prettier-ignore

/* Attache de la crosse, arme par arme : f0 raccord, haut et bas du raccord, talon. */
const CR = { fusil: { f0: -8.9, h: 6.5, b: 3.5, th: 7.4, tb: -4.4 }, pompe: { f0: -7.6, h: 6.7, b: 1.4, th: 6.6, tb: -4.8 }, sniper: { f0: -7.8, h: 4.6, b: 0.6, th: 7, tb: -5.8 } };
const talon = (K, a, f = -28) => {
  K.ex('rub', [[f + 1, a.tb], [f - 0.9, a.tb + 0.4], [f - 1.3, 1.4], [f - 1.1, a.th - 0.4], [f + 1, a.th + 0.2]], 3.6, { bev: 0.5 }); // prettier-ignore
};
// montre à la place du frein de bouche ou à l'avant du garde-main
const AV = { fusil: [57.4, 66, 5], sniper: [88, 98.6, 5.2], pompe: [57.6, 63, 5.9] };

const MOTIF = {
  /* Carpes : la crosse est une queue en voile, l'avant une tête ronde, des nageoires sur les flancs. */
  carpes: {
    crosse(K, a) {
      const m = (a.th + a.tb) / 2 + 0.3;
      K.ex('skin', doux([[a.f0, a.h], [-12, a.h - 0.5], [-16.5, a.h - 0.4], [-21, a.th + 0.2], [-26, a.th + 1.4], [-29, a.th + 0.9], [-27.4, m + 3], [-24.4, m], [-27, m - 2.6], [-28.6, a.tb - 0.4], [-25.4, a.tb - 0.2], [-20, a.tb + 2.4], [-15, Math.min(a.b, 2) - 0.6], [-11.6, a.b - 0.2], [a.f0, a.b]]), 3, { bev: 1 }); // prettier-ignore
      deux(1.42, (x) => {
        for (const [e, z] of [[a.th + 0.5, 0.75], [a.th - 0.9, 0.5], [a.th - 2.4, 0.26]]) cordon(K, 'steel', doux([[-12.6, a.h - 1.6 + z * 0.4], [-18, mix(m, e, 0.55)], [-23, mix(m, e, 0.86)], [-27.4, e]], 5, false), (q) => 0.34 * (1 - q * 0.6), 0.22, x); // prettier-ignore
        for (const [e, z] of [[a.tb + 0.5, 0.7], [a.tb + 2, 0.4]]) cordon(K, 'steel', doux([[-12.6, a.b + 0.8 - z * 0.3], [-18, mix(m, e, 0.5)], [-23, mix(m, e, 0.84)], [-27, e]], 5, false), (q) => 0.34 * (1 - q * 0.6), 0.22, x); // prettier-ignore
      });
    },
    avant(K, [f1, f2, y]) {
      const l = f2 - f1;
      K.la('skin', [[f1, 0.95], [f1 + l * 0.12, 1.62], [f1 + l * 0.45, 2.02], [f1 + l * 0.72, 1.82], [f1 + l * 0.86, 1.36], [f1 + l * 0.92, 1.62], [f2 - 0.1, 1.5], [f2, 1.1], [f2 - 0.6, 0.86], [f2 - 1, 0]], y); // prettier-ignore
      K.la('dark', [[f2 - 0.8, 0.84], [f2 - 0.9, 0]], y);
      deux(1.86, (x) => (K.pin('gold', 0.42, f1 + l * 0.6, y + 0.55, 0.3, { x }), K.pin('dark', 0.24, f1 + l * 0.6, y + 0.55, 0.44, { x })));
    },
    flanc(K, f, y, x, s) {
      deux(x, (u) => { K.ex('skin', doux([[f, y + 0.5 * s], [f - 2 * s, y + 1.5 * s], [f - 5 * s, y + 1.7 * s], [f - 4.2 * s, y + 0.2 * s], [f - 4.6 * s, y - 1.5 * s], [f - 1.8 * s, y - 0.8 * s]]), 0.5, { x: u, bev: 0.18 }); for (const d of [1.1, 0.1, -0.9]) cordon(K, 'steel', [[f - 0.6 * s, y + d * 0.2 * s], [f - 4 * s, y + d * s]], 0.16, 0.2, u + Math.sign(u) * 0.2); }); // prettier-ignore
    },
  },
  /* Boréale : une charpente de bois clair prise dans la glace. */
  boreale: {
    crosse(K, a) {
      K.ex('skin', [[a.f0, a.h], [a.f0, a.b], [-13, a.b - 0.2], [-26.6, a.tb + 0.2], [-27.6, a.tb + 0.2], [-27.6, a.th], [-14, a.th - 0.1]], 2.9, { bev: 0.6, holes: [[[-14.6, a.th - 2.2], [-25, a.th - 2], [-25, a.tb + 3.6], [-15.4, a.b + 0.6]]] }); // prettier-ignore
      // géode dans l'ouverture
      const q = [[-24.6, a.tb + 4, 5.2, 0.75, 1.5, 0], [-24.4, a.tb + 4.4, 6.4, 0.32, 1.7, 0.3], [-24.6, a.th - 2.6, 5.4, -0.35, 1.5, -0.3], [-15.6, a.b + 1, 4.2, 2.6, 1.3, 0.2], [-15.2, a.th - 2.6, 3.6, 3.7, 1.2, -0.2], [-20.4, a.tb + 5.6, 4, 1.35, 1.3, 0]]; // prettier-ignore
      q.forEach(([f, y, l, t, w, x], i) => cristal(K, i % 2 ? 'acc' : 'verre', f, y, l, t, w, x));
      for (const [f, l, t] of [[-23.6, 2.6, 2.2], [-21.6, 3.2, 1.9], [-19.8, 2, 1.7]]) cristal(K, 'verre', f, a.th - 0.4, l, t, 1.1, 0); // prettier-ignore
      talon(K, a);
    },
    avant(K, [f1, f2, y]) {
      const l = f2 - f1;
      K.la('skin', [[f1, 0.95], [f1 + 0.5, 1.35], [f1 + l * 0.5, 1.35], [f1 + l * 0.55, 1.1], [f2, 1.02], [f2, 0.62], [f2 - 1, 0.5], [f2 - 1, 0]], y);
      K.la('dark', [[f2 - 0.9, 0.6], [f2 - 1, 0]], y);
      for (let i = 0; i < 5; i++) { K.tourne = [0.35 + (i / 5) * PI2, y / 100]; cristal(K, i % 2 ? 'acc' : 'verre', f1 + 0.6, y + 1.05, l * (0.62 + (i % 3) * 0.14), 0.1, 0.95); } // prettier-ignore
      K.tourne = null;
    },
    flanc(K, f, y, x, s) {
      deux(x, (u) => [[0, 0.2, 4.6, 2.75, 1.1], [-0.6, -0.4, 3.8, 3.35, 0.95], [0.2, 0.7, 3.4, 2.2, 0.9], [-1.2, 0.3, 5.4, 3.02, 0.8]].forEach(([a, b, l, t, w], i) => cristal(K, i % 2 ? 'acc' : 'verre', f + a * s, y + b * s, l * s, t, w * s, u))); // prettier-ignore
    },
  },
  /* Paf ! : un jouet de bande dessinée. Crosse en éclat d'explosion, tromblon, grosses vis. */
  paf: {
    crosse(K, a) {
      const cy = (a.th + a.tb) / 2 + 0.2, H = (a.th - a.tb) / 2, L = [], n = 11; // prettier-ignore
      K.ex('dark', [[a.f0 + 0.4, a.h], [a.f0 + 0.4, a.b], [-15, a.b - 0.2], [-15, a.h]], 2.6, { bev: 0.4 }); // prettier-ignore
      for (let i = 0; i < n * 2; i++) { const t = (i / (n * 2)) * PI2 + 0.14, k = i % 2 ? 0.76 : 1.12 + ((i * 7) % 5) * 0.045; L.push([-20.4 + Math.cos(t) * 7.4 * k, cy + Math.sin(t) * H * k]); } // prettier-ignore
      K.ex('dark', L.map(([f, y]) => [-20.4 + (f + 20.4) * 1.09, cy + (y - cy) * 1.1]), 2.2, { bev: 0.3 }); // prettier-ignore
      K.ex('skin', L, 3.4, { bev: 0.5 });
    },
    avant(K, [f1, f2, y]) {
      const l = f2 - f1;
      K.la('dark', [[f1 - 0.4, 0.95], [f1 - 0.2, 1.7], [f1 + 0.6, 1.7], [f1 + 0.7, 1.2]], y);
      K.la('skin', [[f1 + 0.6, 1.15], [f1 + l * 0.5, 1.5], [f1 + l * 0.84, 2.35], [f2 - 0.5, 2.75], [f2, 2.7], [f2, 2.35], [f2 - l * 0.24, 1.6], [f2 - l * 0.5, 0.7], [f2 - l * 0.5, 0]], y); // prettier-ignore
      K.la('acc', [[f2 - 0.9, 2.72], [f2 - 0.7, 2.98], [f2 + 0.1, 2.98], [f2 + 0.2, 2.7], [f2, 2.4]], y);
    },
    flanc(K, f, y, x, s) {
      deux(x, (u) => { const L = []; for (let i = 0; i < 16; i++) { const t = (i / 16) * PI2 + 0.2, k = (i % 2 ? 1.05 : 1.75) * s; L.push([f + Math.cos(t) * k, y + Math.sin(t) * k]); } K.ex('steel', L, 0.5, { x: u, bev: 0.12 }); K.pin('acc', 0.72 * s, f, y, 0.9, { x: u }); K.bx('dark', f - 0.5 * s, f + 0.5 * s, y - 0.1, y + 0.1, 1, { x: u, bev: 0.02 }); }); // prettier-ignore
    },
  },
  /* Cerisier : une branche tient lieu de crosse et court le long de l'arme, une garde de sabre à l'avant. */
  cerisier: {
    crosse(K, a) {
      // deux rameaux qui se croisent, puis le talon laqué
      K.ex('dark', doux([[a.f0 + 0.3, a.h], [-12, a.h + 0.1], [-17, a.th - 1.2], [-22, a.th - 0.1], [-27.4, a.th], [-27.4, a.th - 1.9], [-22, a.th - 2], [-17.4, a.th - 3.4], [-13.6, a.h - 2.2], [a.f0 + 0.3, a.h - 2.1]], 4), 2.6, { bev: 0.8 }); // prettier-ignore
      K.ex('dark', doux([[a.f0 + 0.3, a.b + 1.9], [-12.4, a.b + 1.4], [-17, a.b - 1], [-22, a.tb + 2.8], [-27.4, a.tb + 1.9], [-27.4, a.tb], [-21.6, a.tb + 0.8], [-16.6, a.b - 2.8], [-12, a.b - 0.5], [a.f0 + 0.3, a.b]], 4), 2.4, { bev: 0.75 }); // prettier-ignore
      K.ex('dark', doux([[-14.4, a.b + 1], [-19, 1.6], [-23.4, a.th - 1.4], [-24.4, a.th - 1.6], [-20, 0.8], [-15.6, a.b - 0.8]], 4), 1.7, { bev: 0.55 }); // prettier-ignore
      K.ex('skin', doux([[-25.4, a.th + 0.3], [-28.4, a.th + 0.2], [-28.6, 1.2], [-28.2, a.tb - 0.2], [-25.6, a.tb + 0.2], [-26.4, 1.4]], 4), 3.3, { bev: 0.7 }); // prettier-ignore
      deux(1.35, (x) => [[-15.4, a.th - 1.7, 1.15], [-20.8, a.th - 1, 1.4], [-18.4, 1.6, 1.05], [-17.2, a.b - 1.4, 1.2], [-22.6, a.tb + 2, 1.35], [-12, a.h - 1, 0.95]].forEach(([f, y, s], i) => petales(K, f, y, s, x, i))); // prettier-ignore
    },
    avant(K, [f1, f2, y]) {
      const l = f2 - f1;
      K.la('dark', [[f1, 0.95], [f1 + 0.4, 1.22], [f2 - 1.4, 1.1], [f2 - 1.2, 0.6]], y);
      for (const q of [0.18, 0.5, 0.82]) K.la('steel', [[f1 + l * q - 0.4, 1.1], [f1 + l * q - 0.3, 1.5], [f1 + l * q + 0.3, 1.5], [f1 + l * q + 0.4, 1.1]], y);
      K.la('steel', [[f2 - 1.4, 1.1], [f2 - 1.1, 1.5], [f2, 1.3], [f2, 0.64], [f2 - 1, 0.5], [f2 - 1, 0]], y);
      K.la('dark', [[f2 - 0.9, 0.62], [f2 - 1, 0]], y);
    },
    flanc(K, f, y, x, s) {
      // un rameau en relief et ses fleurs
      deux(x, (u) => { cordon(K, 'dark', doux([[f + 2.4 * s, y - 1.6 * s], [f, y - 0.5 * s], [f - 3 * s, y - 0.3 * s], [f - 6 * s, y + 0.9 * s], [f - 8.6 * s, y + 0.6 * s]], 5, false), (q) => 0.62 * s * (1 - q * 0.65), 0.4, u); cordon(K, 'dark', doux([[f - 2.4 * s, y - 0.3 * s], [f - 3.6 * s, y - 1.3 * s], [f - 5.4 * s, y - 1.6 * s]], 5, false), (q) => 0.34 * s * (1 - q * 0.5), 0.34, u); for (const [a, b, c] of [[0.4, -0.2, 0.95], [-3.4, 0.4, 1.15], [-5.4, -1.5, 0.85], [-8.4, 0.7, 0.95]]) petales(K, f + a * s, y + b * s, c * s, u, a); }); // prettier-ignore
    },
  },
  /* Vitrail : une crosse en fenêtres d'ogive, des arcs dorés, un fleuron à la bouche. */
  vitrail: {
    crosse(K, a) {
      const T = [[-12.6, 2.6], [-17.2, 3.2], [-22.8, 3.8]], bas = (f) => a.b + ((a.tb - a.b) * (a.f0 - f)) / (a.f0 + 28) + 1, haut = (f) => a.h + ((a.th - a.h) * (a.f0 - f)) / (a.f0 + 28) - 0.7; // prettier-ignore
      const cadre = [[a.f0, a.h], [a.f0, a.b], [-13, bas(-13) - 1], [-27.6, a.tb + 0.1], [-27.6, a.th], [-14, haut(-14) + 0.7]], H = T.map(([f, w]) => ogive(f, bas(f) + 0.35, w, haut(f) - bas(f) - 0.5)); // prettier-ignore
      K.ex('dark', cadre, 3.1, { bev: 0.4, holes: H });
      T.forEach(([f, w], i) => {
        K.ex('skin', ogive(f, bas(f) + 0.2, w + 0.3, haut(f) - bas(f) - 0.2), 1.1, { bev: 0.05 });
        deux(1.6, (x) => { const o = H[i]; K.ex('steel', ogive(f, bas(f) + 0.1, w + 0.5, haut(f) - bas(f)), 0.3, { x, bev: 0.08, holes: [o] }); K.bx('steel', f - 0.1, f + 0.1, bas(f) + 0.4, haut(f) - 0.6, 0.24, { x: x * 0.45, bev: 0.04 }); }); // prettier-ignore
      });
      for (const f of [-12.6, -17.2, -22.8]) K.ex('steel', [[f - 0.5, haut(f) + 0.6], [f + 0.5, haut(f) + 0.6], [f + 0.16, haut(f) + 1.1], [f, haut(f) + 1.7], [f - 0.16, haut(f) + 1.1]], 0.6, { bev: 0.12 }); // prettier-ignore
      talon(K, a);
    },
    avant(K, [f1, f2, y]) {
      const l = f2 - f1;
      K.la('dark', [[f1, 0.95], [f1 + 0.4, 1.15], [f2 - 0.4, 1.05], [f2, 0.95], [f2, 0.62], [f2 - 1, 0.5], [f2 - 1, 0]], y);
      for (const q of [0.1, 0.62]) K.la('steel', [[f1 + l * q - 0.35, 1.1], [f1 + l * q - 0.2, 1.62], [f1 + l * q + 0.2, 1.62], [f1 + l * q + 0.35, 1.1]], y); // prettier-ignore
      for (let i = 0; i < 6; i++) { K.tourne = [(i / 6) * PI2, y / 100]; K.ex('steel', doux([[f1 + l * 0.6, y + 1.05], [f1 + l * 0.74, y + 1.9], [f1 + l * 0.86, y + 1.5], [f1 + l * 1, y + 2.1], [f1 + l * 0.9, y + 1.1]], 4), 0.42, { bev: 0.1 }); K.ex('skin', ogive(f1 + l * 0.36, y + 1, l * 0.3, 0.7), 0.7, { bev: 0.08 }); } // prettier-ignore
      K.tourne = null;
    },
    flanc(K, f, y, x, s) {
      deux(x, (u) => { for (let i = 0; i < 3; i++) { const c = f - i * 3.1 * s, w = 2.7 * s, h = 3.6 * s; K.ex('steel', ogive(c, y - 1.8 * s, w, h), 0.34, { x: u, bev: 0.08, holes: [ogive(c, y - 1.5 * s, w - 0.6 * s, h - 0.75 * s)] }); K.bx('steel', c - 0.09, c + 0.09, y - 1.7 * s, y + 1.4 * s, 0.26, { x: u, bev: 0.03 }); } }); // prettier-ignore
    },
  },
};
const mix = (a, b, k) => a + (b - a) * k;
/* Un constructeur qui laisse tomber les pièces retirées : on regarde le groupe, la matière et l'étendue de chacune. */
const trie = (K, jette) => {
  let g = 'fixe';
  const T = Object.create(K),
    etendue = { ex: (a) => a[1].map((p) => p[0]), bx: (a) => [a[1], a[2]], la: (a) => a[1].map((p) => p[0]), xs: (a) => [a[2], a[3]], pin: (a) => [a[2]], cy: (a) => [a[2], a[3]], ball: (a) => [a[2]] }; // prettier-ignore
  T.in = (n) => ((g = n), K.in(n));
  for (const m in etendue) T[m] = (...a) => { const E = etendue[m](a); if (!jette(g, a[0], Math.min(...E), Math.max(...E), m, a)) K[m](...a); }; // prettier-ignore
  T.vis = (f, y, x, r) => { if (!jette(g, 'steel', f, f, 'vis')) K.vis(f, y, x, r); }; // prettier-ignore
  return T;
};
const RETIRE = {
  pistolet: (g, s, a, b, m) => g === 'fixe' && s === 'dark' && m === 'xs' && a > 11 && b < 16.2, // crans du rail
  // tout ce qui est derrière le boîtier, et le frein de bouche
  fusil: (g, s, a, b) => g === 'fixe' && ((b <= -8.6 && a < -9.5) || (a >= 57 && b > 58)),
  pompe: (g, s, a, b, m) => g === 'fixe' && (b <= -7.9 || (a >= 58.9 && s === 'steel' && m === 'bx')),
  sniper: (g, s, a, b) => g === 'fixe' && ((b <= -7.9 && a < -11) || (a >= 87.9 && b > 88)),
};
export function modele(nom, id, base, K) {
  const M = MOTIF[nom],
    info = base(trie(K, RETIRE[id]));
  K.in('fixe');
  if (id === 'pistolet') {
    // sous le canon, sur la crosse et au talon du chargeur : la glissière reste libre
    M.flanc(K, nom === 'carpes' || nom === 'cerisier' || nom === 'vitrail' ? 16.4 : 14.6, 2, 1.52, nom === 'vitrail' ? 0.44 : 0.52);
    if (nom === 'boreale') for (const [f, l, t] of [[11.4, 2.6, -0.5], [13, 3.2, -0.42], [15, 2.8, -0.3]]) cristal(K, f === 13 ? 'acc' : 'verre', f, 1, l, t, 0.95); // prettier-ignore
    else if (nom === 'paf') K.ex('skin', doux([[10.6, 1.1], [17.6, 1.1], [17.2, -0.2], [14, -0.7], [11.2, -0.2]], 4), 2.3, { bev: 0.5 }); // prettier-ignore
    else if (nom === 'vitrail') K.ex('steel', [[10.8, 1.1], [17.4, 1.1], [17, 0.4], [14.6, 0.3], [14.1, -0.9], [13.6, 0.3], [11.2, 0.4]], 1.6, { bev: 0.16 }); // prettier-ignore
    else K.ex(nom === 'carpes' ? 'skin' : 'dark', doux([[10.8, 1.1], [17.4, 1.1], [17.6, 0.3], [14, -0.2], [11, -0.9]], 4), 1.9, { bev: 0.4 }); // prettier-ignore
    K.in('mag');
    if (nom === 'carpes') K.ex('skin', doux([[-1, -8.3], [-5.6, -7.4], [-9, -7.2], [-8, -8.6], [-8.6, -10.4], [-5.4, -9.8], [-2, -9.6]]), 1.9, { bev: 0.6 }); // prettier-ignore
    else if (nom === 'boreale') for (const [f, l, t] of [[-1.6, 2.4, -1.4], [-3.2, 3, -1.7], [-5, 2.2, -2]]) cristal(K, 'verre', f, -7.8, l, t, 1.2); // prettier-ignore
    else if (nom === 'cerisier') deux(1.6, (x) => (petales(K, -2, -7.8, 0.9, x), petales(K, -4.6, -7.2, 0.8, x, 1)));
    else if (nom === 'paf') K.ex('skin', [[0.4, -7.6], [-6.8, -6.2], [-7.4, -8], [-6.6, -9], [-0.4, -10.2], [0.6, -9.4]], 3.9, { bev: 0.7 }); // prettier-ignore
    else K.ex('steel', [[-0.6, -8.2], [-6, -7], [-6.2, -7.8], [-4.2, -8.4], [-3.8, -9.8], [-2.8, -8.8], [-0.7, -9]], 2.4, { bev: 0.2 }); // prettier-ignore
    K.in('fixe');
    return info;
  }
  M.crosse(K, CR[id]);
  if (id === 'fusil') K.la('dark', [[-10, 1.6], [-9.8, 1.9], [-8.8, 1.9]], 5);
  if (id === 'pompe') { if (nom !== 'boreale') M.avant(K, [56.6, 63.2, 5.9]); else K.la('skin', [[57.6, 1.4], [58, 1.95], [62.8, 1.85], [63.2, 1.3]], 5.9); } // prettier-ignore
  else M.avant(K, AV[id]);
  const [f, y, x, s] = { fusil: [37.6, 4.7, 2.42, 0.62], pompe: [11.6, 3.7, 2.3, 0.4], sniper: [39, 2.2, 2.24, 0.6] }[id];
  M.flanc(K, f, y, x, nom === 'cerisier' && id === 'pompe' ? 0.45 : s);
  return info;
}
