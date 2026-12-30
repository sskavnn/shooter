/* Les exclusives, deuxième série : avec celles de nouveautes.js, chacun des onze modèles a sa commune, sa rare et son épique.
   Chaque dessin part de la forme du modèle : le crayon a besoin d'un silencieux, l'armure de lignes tendues, le phare d'un long canon.
   Mêmes règles que nouveautes.js. Tout est dessiné ici, rien n'est repris d'un autre jeu. */
import { VUE, biais, pose, croix, eclat, fleur } from './peintures.js';
import { PI2, ligne, rect, couture, semis } from './nouveautes.js';
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647,
  MAT = [0.72, 0, 0],
  SATIN = [0.42, 0.04, 0],
  LAQUE = [0.16, 0.04, 0],
  OR = [0.2, 1, 0];

// ==================== communes ====================
const domino = (P) => {
  const r = rng(61);
  P.fond('#0c0d10', MAT);
  // des dominos posés côte à côte, un sur trois en ivoire
  const POINTS = [[], [[0, 0]], [[-1, 1], [1, -1]], [[-1, 1], [0, 0], [1, -1]], [[-1, 1], [1, 1], [-1, -1], [1, -1]], [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]]]; // prettier-ignore
  const C = ['#ff4a4a', '#ffc21f', '#35d07f', '#3aa0ff'];
  for (let y = P.y0, j = 0; y < P.y1; y += 2.32, j++) for (let f = P.f0 - 4 + (j % 2) * 2.3, i = 0; f < P.f1; f += 4.6, i++) {
    const noir = (i + j) % 3 !== 0, c = noir ? '#f6f1e2' : C[(i + j * 2) % 4]; // prettier-ignore
    P.forme((x) => x.roundRect(f + 0.08, y + 0.08, 4.44, 2.16, 0.4), noir ? '#24262d' : '#f6f1e2', LAQUE);
    ligne(P, [[f + 2.3, y + 0.35], [f + 2.3, y + 1.97]], noir ? '#5b606c' : '#b9ae94', MAT, 0.1);
    for (const d of [1.18, 3.42]) for (const [a, b] of POINTS[1 + Math.floor(r() * 6)]) P.point(f + d + a * 0.55, y + 1.16 + b * 0.58, 0.23, c, SATIN);
  }
};
const crayon = (P) => {
  P.fond('#ffc21a', LAQUE);
  // les pans du crayon, du clair au foncé
  for (let y = P.y0, i = 0; y < P.y1; y += 1.5, i++) rect(P, P.f0 - 1, y, P.L + 2, 1.52, ['#ffd24a', '#ffbe14', '#e79f08'][i % 3], LAQUE);
  // la gomme et sa virole, à l'arrière
  rect(P, -2.9, 2.9, 2.5, 9, '#d9dee4', [0.25, 0.9, 0]);
  for (const f of [-2.6, -1.9, -1.2]) rect(P, f, 2.9, 0.22, 9, '#8d97a3', [0.3, 0.9, 0]);
  rect(P, P.f0 - 2, 2.9, P.f0 * -1 - 0.9, 9, '#ff8fa8', MAT);
  // le bois taillé, puis la mine : sur le silencieux
  const L = [[24.5, P.y1 + 1]], n = 9; // prettier-ignore
  for (let i = 0; i <= n; i++) L.push([24.5 + (i % 2 ? 1.5 : 0), P.y1 - (i / n) * P.H]);
  P.forme((x) => P.poly(x, [...L, [P.f1 + 2, P.y0 - 1], [P.f1 + 2, P.y1 + 1]]), '#f0cf9c', MAT);
  const r = rng(4);
  for (let i = 0; i < 60; i++) { const y = P.y0 + r() * P.H, f = 26.4 + r() * 6; ligne(P, [[f, y], [f + 1 + r() * 2, y + 0.05]], '#d6a869', MAT, 0.05); } // prettier-ignore
  rect(P, 33.5, P.y0 - 1, 30, P.H + 2, '#2b2d33', [0.35, 0.4, 0]);
  // le vernis noir et doré de la marque de dureté
  rect(P, 1.6, 3.6, 7.6, 0.9, '#1c3f33', LAQUE);
  for (const d of [3.42, 4.6]) rect(P, 1.6, d, 7.6, 0.14, '#ffe9a8', OR);
  eclat(P, 10.6, 4.1, 0.75, 0.32, 5, '#1c3f33', LAQUE, 3);
  // des marques de dents, il faut bien réfléchir
  for (const [f, y] of [[0.2, 5.8], [1, 6.3], [2, 5.6], [2.8, 6.4], [0.8, 5]]) { P.x.globalAlpha = 0.5; P.forme((x) => x.ellipse(f, y, 0.3, 0.17, 0.4, 0, 7), '#a86c00', MAT); P.x.globalAlpha = 1; } // prettier-ignore
};
const pansements = (P) => {
  const C = [['#f6b48a', '#ffd9bd'], ['#ff6f91', '#ffc4d2'], ['#4fc3e8', '#c4f0ff'], ['#ffcf3a', '#fff1b8'], ['#5fcf86', '#cdf5d8'], ['#a884f0', '#e3d5ff']];
  P.fond('#e9f7f4', MAT);
  semis(P, 1.1, 14, (f, y) => croix(P, f, y, 0.16, '#a9dcd2', 0.09));
  const v = VUE[P.id];
  const un = (f, y, a, s, k) => pose(P, f, y, a, s, () => {
    const [c, d] = C[k % 6];
    P.x.globalAlpha = 0.18; P.x.fillStyle = '#123b44'; P.x.beginPath(); P.x.roundRect(-2.55, -1.08, 5.3, 1.9, 0.9); P.x.fill(); P.x.globalAlpha = 1; // prettier-ignore
    P.forme((x) => x.roundRect(-2.6, -0.92, 5.2, 1.84, 0.9), c, SATIN);
    P.forme((x) => x.roundRect(-0.95, -0.92, 1.9, 1.84, 0.15), d, MAT);
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = -1; j < 2; j++) P.point(q * (1.3 + i * 0.36), j * 0.42, 0.075, '#8a4a34', MAT);
    if (k % 3 === 0) { P.point(-0.32, 0.18, 0.1, '#3a2a28', MAT); P.point(0.32, 0.18, 0.1, '#3a2a28', MAT); P.trait((x) => x.arc(0, 0, 0.42, Math.PI * 1.2, Math.PI * 1.8), '#3a2a28', MAT, 0.1); } // prettier-ignore
  }); // prettier-ignore
  let k = 0;
  const q = rng(8);
  for (let f = P.f0; f < P.f1; f += 4.4) for (let y = P.y0; y < P.y1; y += 3.6) un(f + q() * 1.6, y + q() * 1.2, q() * 3.1, 0.62 + 0.3 * q(), k++);
  un(v.f - 1.4, v.y, 0.5, 1.05, 0);
  un(v.f - 1.4, v.y, -0.6, 1.05, 1);
  un(v.cr[0], v.cr[1], -0.3, 1.15, 3);
  un(v.av[0] - 3, v.av[1], 0.35, 0.9, 2);
};
const taxi = (P) => {
  const v = VUE[P.id];
  P.fond('#ffc400', LAQUE);
  // le damier court d'un bout à l'autre, entre deux filets
  const h = 0.86, y0 = v.y - 1.3;
  rect(P, P.f0 - 1, y0 - 0.22, P.L + 2, h * 3 + 0.44, '#14151a', LAQUE);
  for (let j = 0; j < 3; j++) for (let f = Math.floor(P.f0), i = 0; f < P.f1; f += h, i++) if ((i + j) % 2) rect(P, f, y0 + j * h, h, h, '#fffdf2', LAQUE);
  for (const y of [y0 - 0.75, y0 + h * 3 + 0.5]) rect(P, P.f0 - 1, y, P.L + 2, 0.2, '#14151a', LAQUE);
  // la portière, sa poignée, la lampe de toit
  P.trait((x) => x.roundRect(v.f - 6.4, v.bas - 1.2, 12.4, 9.2, 1), '#c98e00', SATIN, 0.13);
  P.forme((x) => x.roundRect(v.f + 3, v.haut - 1.5, 2.2, 0.5, 0.25), '#e8edf2', [0.12, 0.95, 0]);
  rect(P, v.cr[0] - 4, v.cr[1] - 5, 8, 2.6, '#14151a', LAQUE);
  for (let k = 0; k < 4; k++) P.point(v.cr[0] - 3 + k * 2, v.cr[1] - 3.7, 0.55, k % 2 ? '#ff5a2a' : '#fff3c0', LAQUE);
  // le chargeur porte le compteur : des barres rouges sur fond noir
  P.forme((x) => x.roundRect(7.4, -6.4, 4.6, 3, 0.35), '#14151a', LAQUE);
  for (let k = 0; k < 4; k++) for (const [a, b, c, d] of [[0, 0, 0.55, 0], [0.55, 0, 0.55, 0.8], [0, 0.8, 0.55, 0.8], [k % 2 ? 0 : 0.55, 0.8, k % 2 ? 0 : 0.55, 1.6], [0, 1.6, 0.55, 1.6]]) ligne(P, [[7.9 + k + a, -5.7 + b], [7.9 + k + c, -5.7 + d]], '#ff4a2a', LAQUE, 0.15); // prettier-ignore
};
const rondin = (P) => {
  const r = rng(52), v = VUE[P.id];
  // l'écorce, en longues plaques fendues
  P.fond('#3d2a1c', [0.95, 0, 0]);
  for (let i = 0; i < P.L * 7; i++) {
    const f = P.f0 + r() * P.L, y = P.y0 + r() * P.H, l = 1.4 + r() * 3.4, h = 0.22 + 0.4 * r(); // prettier-ignore
    P.forme((x) => P.poly(x, [[f, y], [f + l * 0.3, y + h], [f + l * 0.8, y + h * 0.8], [f + l, y + 0.05], [f + l * 0.6, y - h * 0.5]]), ['#6b4a30', '#7d5a3b', '#59402b', '#8f6b48'][Math.floor(r() * 4)], [0.95, 0, 0]);
    ligne(P, [[f + l * 0.2, y + h * 0.8], [f + l * 0.8, y + h * 0.7]], '#a9835a', [0.95, 0, 0], 0.06);
  }
  // la mousse sur le dessus, quelques champignons
  for (let i = 0; i < P.L * 13; i++) { const f = P.f0 + r() * P.L, y = v.haut + 1.6 - r() * r() * 3.4 - 0.7 * Math.sin(f * 0.7) ** 2; P.point(f, y, 0.14 + 0.26 * r(), ['#5f8f2f', '#7fb33f', '#4a7426', '#a4cf5c'][Math.floor(r() * 4)], MAT); } // prettier-ignore
  for (const [f, y, s] of [[v.av[0] - 11, v.av[1] - 0.6, 1], [v.av[0] - 9.6, v.av[1] - 1.1, 0.7], [v.cr[0] + 6, v.cr[1] - 0.8, 1.1], [v.cr[0] + 7.6, v.cr[1] - 1.2, 0.75]]) pose(P, f, y, 0, s, () => { rect(P, -0.22, -0.9, 0.44, 1.2, '#f4e8d2', MAT); P.forme((x) => { x.arc(0, 0.15, 0.95, 0, Math.PI); x.closePath(); }, '#d8402c', SATIN); for (const [a, b] of [[-0.45, 0.45], [0.1, 0.8], [0.5, 0.4]]) P.point(a, b, 0.13, '#fff6e6', SATIN); }); // prettier-ignore
  // la coupe : les cernes, sur le boîtier et sur la crosse
  const coupe = (f, y, R) => { P.point(f, y, R * 1.13, '#4a3220', [0.95, 0, 0]); P.point(f, y, R, '#e3b277', MAT); for (let k = R * 0.93, i = 0; k > 0.12; k -= 0.17 + 0.12 * r(), i++) P.trait((x) => x.ellipse(f + 0.1 * (R - k), y, k, k * (0.95 + 0.04 * Math.sin(i)), 0, 0, 7), i % 3 ? '#c98f52' : '#9c6433', MAT, i % 3 ? 0.06 : 0.1); for (const a of [0.6, 2.5, 4.4]) ligne(P, [[f + Math.cos(a) * R * 0.25, y + Math.sin(a) * R * 0.25], [f + Math.cos(a + 0.05) * R * 0.97, y + Math.sin(a + 0.05) * R * 0.97]], '#7c4d27', MAT, 0.09); }; // prettier-ignore
  coupe(v.f, v.y, v.h * 0.95);
  coupe(...v.cr, v.h * 0.9);
};
const phare = (P) => {
  const v = VUE[P.id], r = rng(27);
  // la tour rayée court le long du fût, la mer monte sur la crosse
  P.fond('#fbf7ee', SATIN);
  for (let f = -9; f < P.f1; f += 9) P.forme(biais(P, f, f + 4.5, 0.12), '#dc2a2e', SATIN);
  for (let i = 0; i < P.L * 5; i++) { P.x.globalAlpha = 0.13; ligne(P, [[P.f0 + r() * P.L, P.y0 + r() * P.H], [P.f0 + r() * P.L, P.y0 + r() * P.H]].map(([a, b], j, L) => (j ? [L[0][0] + 0.1, L[0][1] - 0.9] : [a, b])), '#5a3a34', MAT, 0.08); P.x.globalAlpha = 1; } // prettier-ignore
  for (const f of [4, 16, 28]) { P.forme((x) => x.roundRect(f - 0.45, v.y - 0.7, 0.9, 1.5, 0.45), '#1d3148', LAQUE); P.trait((x) => x.roundRect(f - 0.45, v.y - 0.7, 0.9, 1.5, 0.45), '#c9b48c', SATIN, 0.12); } // prettier-ignore
  [['#0f3d66', 0], ['#1c6a9c', -2.4], ['#49a9c9', -4.6]].forEach(([c, d], j) => { P.forme((x) => { x.moveTo(P.f0 - 1, P.y1 + 1); for (let y = P.y1 + 1; y >= P.y0 - 1; y -= 0.2) x.lineTo(v.cr[0] + 9 + d - 3.2 * j + 1.1 * Math.abs(Math.sin(y * 0.9 + j * 1.3)), y); x.lineTo(P.f0 - 1, P.y0 - 1); }, c, LAQUE); }); // prettier-ignore
  for (let i = 0; i < 260; i++) P.point(v.cr[0] + 10.2 - r() * r() * 5, P.y0 + r() * P.H, 0.06 + 0.16 * r(), '#ffffff', SATIN);
  // une mouette ou deux
  for (const [f, y] of [[11, v.y + 1.2], [21.5, v.y + 0.9], [24, v.y + 1.5]]) P.trait((x) => { x.moveTo(f - 0.9, y); x.quadraticCurveTo(f - 0.4, y + 0.6, f, y); x.quadraticCurveTo(f + 0.4, y + 0.6, f + 0.9, y); }, '#1d3148', MAT, 0.14); // prettier-ignore
};

// ==================== rares ====================
const mosaique = (P) => {
  const r = rng(91), s = 0.62;
  P.fond('#efe6d2', MAT);
  const [cf, cy] = [7.4, 5];
  for (let j = 0; j * s < P.H + s; j++) for (let i = 0; i * s < P.L + s; i++) {
    const f = P.f0 + i * s, y = P.y0 + j * s, d = Math.hypot(f - cf, y - cy), a = Math.atan2(y - cy, f - cf), ray = Math.sin(a * 12) > 0, t = r(); // prettier-ignore
    const onde = y < 0.4 + 0.9 * Math.sin(f * 0.9), k = Math.floor((y + 0.9 * Math.sin(f * 0.9 + 0.4)) / 1.3);
    const c = d < 1.7 ? (t < 0.5 ? '#ffb01a' : '#ffd04a') : d < 2.2 ? '#c2391f' : d < 5.4 && ray ? (t < 0.5 ? '#ff8a1f' : '#f2611c') : onde ? [['#0d5c86', '#147aa6'], ['#1fa3b8', '#45c1c4'], ['#e8f4ec', '#cfe9e6']][((k % 3) + 3) % 3][t < 0.5 ? 0 : 1] : t < 0.5 ? '#123a6b' : t < 0.95 ? '#1a4a82' : '#f0c04a'; // prettier-ignore
    const e = () => (r() - 0.5) * 0.09;
    P.forme((x) => P.poly(x, [[f + 0.05 + e(), y + 0.05 + e()], [f + s - 0.05 + e(), y + 0.05 + e()], [f + s - 0.05 + e(), y + s - 0.05 + e()], [f + 0.05 + e(), y + s - 0.05 + e()]]), c, c[1] === 'f' && t > 0.9 ? OR : LAQUE);
  }
};
const baroque = (P) => {
  P.fond(P.deg([0, '#4a0716'], [0.5, '#7a0f24'], [1, '#3a0512']), [0.6, 0, 0]);
  semis(P, 1.5, 19, (f, y, r) => { P.x.globalAlpha = 0.35; fleur(P, f, y, 0.55, r() * 6, '#a41f38', '#c23a50', 4, MAT); P.x.globalAlpha = 1; }); // prettier-ignore
  const O_ = '#eabb5a';
  // une volute : une spirale, puis des feuilles qui s'en détachent
  const volute = (f, y, s, sens, a) => pose(P, f, y, a, s, () => {
    const L = Array.from({ length: 60 }, (_, i) => { const t = i / 59, u = t * 8.4, R = 0.12 + 1.15 * t ** 1.4; return [Math.cos(u) * R * sens, Math.sin(u) * R]; }); // prettier-ignore
    for (const [c, w, d] of [['#2a0309', 0.34, -0.08], [O_, 0.24, 0], ['#fff0bd', 0.07, 0.05]]) ligne(P, L.map(([p, q]) => [p, q + d]), c, OR, w);
    P.point(0, 0, 0.24, O_, OR);
    for (let i = 24; i < 60; i += 6) { const [p, q] = L[i], b = Math.atan2(q, p); pose(P, p, q, b + 0.6 * sens, 0.62 + i * 0.006, () => { P.forme((x) => { x.moveTo(0, -0.12); x.bezierCurveTo(0.4, -0.5, 0.9, -0.2, 1.05, 0.28); x.bezierCurveTo(0.7, 0.2, 0.3, 0.35, 0, 0.14); }, O_, OR); ligne(P, [[0.1, 0], [0.8, 0.08]], '#9c6a1e', OR, 0.05); }); } // prettier-ignore
  }); // prettier-ignore
  for (const [f, y, s, d, a] of [[-2.4, 5.3, 0.95, 1, 0.2], [1.8, 5, 0.85, -1, 2.9], [5.2, 5.4, 0.8, 1, 0], [9.4, 5, 0.9, -1, 0.3], [13.6, 5.2, 0.85, 1, 0.2], [17.6, 5, 0.8, -1, 0], [-1.6, -2.4, 1.05, 1, 1.2], [-3.2, -5.8, 1.1, -1, 0.4], [-4.8, -9.4, 1.05, 1, 2], [3.4, 1.6, 0.6, -1, 0], [8, 1.7, 0.6, 1, 0.4], [-0.4, -8.2, 0.6, -1, 1]]) volute(f, y, s, d, a); // prettier-ignore
  for (const y of [2.95, 7.1]) { rect(P, P.f0 - 1, y, P.L + 2, 0.2, O_, OR); for (let f = P.f0; f < P.f1; f += 0.5) P.point(f, y - 0.22, 0.13, O_, OR); } // prettier-ignore
  for (const [f, y] of [[3.6, 5.2], [11.5, 5.2], [-2.6, -4]]) { P.point(f, y, 0.48, O_, OR); P.point(f, y, 0.36, '#d01638', [0.05, 0.1, 0.15]); P.point(f - 0.1, y + 0.12, 0.1, '#ffd0d8', LAQUE); } // prettier-ignore
};
const manette = (P) => {
  P.fond('#d9d5ea', MAT);
  semis(P, 0.4, 3, (f, y, r) => P.point(f, y, 0.045, r() < 0.5 ? '#c9c4de' : '#e6e3f2', MAT)); // le grain du plastique
  rect(P, P.f0 - 1, 2.9, P.L + 2, 9, '#4a4668', SATIN);
  rect(P, P.f0 - 1, 2.75, P.L + 2, 0.18, '#2b2842', MAT);
  const bouton = (f, y, R, c, d) => { P.point(f, y, R * 1.24, '#2b2842', MAT); P.point(f, y - R * 0.1, R, d, SATIN); P.point(f, y + R * 0.08, R * 0.92, c, LAQUE); P.point(f - R * 0.3, y + R * 0.4, R * 0.2, '#ffffff', LAQUE); }; // prettier-ignore
  // la croix, deux pastilles, puis les quatre boutons
  P.point(1.2, 5.1, 1.95, '#37335a', MAT);
  for (const [w, h] of [[3.1, 1.06], [1.06, 3.1]]) P.forme((x) => x.roundRect(1.2 - w / 2, 5.1 - h / 2, w, h, 0.18), '#17152a', SATIN);
  for (const a of [0, 1, 2, 3]) pose(P, 1.2, 5.1, (a * PI2) / 4, 1, () => P.forme((x) => P.poly(x, [[1.35, 0], [0.95, 0.24], [0.95, -0.24]]), '#6d689a', SATIN));
  P.point(1.2, 5.1, 0.3, '#2b2842', SATIN);
  for (const f of [5, 7.1]) pose(P, f, 4.6, 0.5, 1, () => P.forme((x) => x.roundRect(-0.75, -0.24, 1.5, 0.48, 0.24), '#8f8ab8', SATIN));
  for (const [a, b, c, d] of [[-1.15, 0, '#3fa8ff', '#1a6cc0'], [1.15, 0, '#ff4a5e', '#b81c33'], [0, 1.05, '#ffd22e', '#c79300'], [0, -1.05, '#3fd07a', '#1a8c48']]) bouton(12.2 + a, 5.05 + b, 0.68, c, d); // prettier-ignore
  // la grille du haut-parleur, un joystick sur la poignée
  for (let k = 0; k < 6; k++) pose(P, 16.6 + k * 0.55, 5, -0.4, 1, () => P.forme((x) => x.roundRect(-0.13, -1.3, 0.26, 2.6, 0.13), '#1c1a30', MAT));
  P.point(-2.6, -4.4, 1.6, '#37335a', MAT);
  P.point(-2.6, -4.4, 1.22, '#17152a', SATIN);
  for (const R of [1.02, 0.8]) P.trait((x) => x.arc(-2.6, -4.4, R, 0, 7), '#4a4668', MAT, 0.08);
  // les fils colorés dépassent sous la carcasse
  ['#ff4a5e', '#ffd22e', '#3fd07a', '#3fa8ff'].forEach((c, i) => P.trait((x) => { x.moveTo(1 + i * 0.4, 1.9 - i * 0.32); x.bezierCurveTo(6, 2.3 - i * 0.4, 10, 0.6 - i * 0.2, 19, 1.9 - i * 0.34); }, c, SATIN, 0.2)); // prettier-ignore
};
const metro = (P) => {
  const v = VUE[P.id], r = rng(33);
  P.fond('#f7f8f5', SATIN);
  for (let f = Math.floor(P.f0 / 4) * 4; f < P.f1; f += 4) ligne(P, [[f, P.y0], [f, P.y1]], '#e2e7e6', MAT, 0.05);
  // le fleuve
  P.trait((x) => { x.moveTo(P.f0 - 2, v.bas - 2); x.bezierCurveTo(-16, v.haut + 4, -6, -6, 8, v.bas - 1); x.bezierCurveTo(18, v.haut, 26, -3, P.f1 + 2, v.haut); }, '#bfe4f2', SATIN, 1.7); // prettier-ignore
  const C = ['#e4262f', '#1f6fd6', '#17a35a', '#ff9d1c', '#8a3fc4', '#12b2b8'];
  // une ligne avance tout droit, ou en biais à 45 degrés, jamais autrement
  C.forEach((c, i) => {
    let y = P.y0 + ((i + 0.6) / C.length) * P.H, f = P.f0 - 1; const L = [[f, y]], G = []; // prettier-ignore
    while (f < P.f1) { const l = 3 + r() * 5, d = (r() < 0.5 ? -1 : 1) * (1 + 1.4 * r()), b = Math.max(P.y0 + 1, Math.min(P.y1 - 1, y + d)); L.push([f + l, y]); for (let q = 1.2; q < l; q += 2.7) G.push([f + q, y]); L.push([f + l + Math.abs(b - y), b]); f += l + Math.abs(b - y); y = b; } // prettier-ignore
    for (const x of [P.x, P.m]) x.lineJoin = 'round';
    ligne(P, L, '#ffffff', SATIN, 1.06);
    ligne(P, L, c, LAQUE, 0.74);
    for (const [a, b] of G) { P.point(a, b, 0.4, '#ffffff', SATIN); P.trait((x) => x.arc(a, b, 0.4, 0, 7), '#23262b', SATIN, 0.13); } // prettier-ignore
  });
  // les grandes correspondances
  for (const [f, y] of [[v.f - 1.6, v.y], [v.f + 3.4, v.y + 1], v.cr, v.av, [1.4, -6]]) { P.forme((x) => x.roundRect(f - 1.15, y - 0.62, 2.3, 1.24, 0.62), '#23262b', SATIN); P.forme((x) => x.roundRect(f - 0.95, y - 0.42, 1.9, 0.84, 0.42), '#ffffff', SATIN); } // prettier-ignore
};
const sellier = (P) => {
  const v = VUE[P.id], r = rng(77), CU = [0.55, 0, 0];
  P.fond('#9a5426', CU);
  for (let i = 0; i < P.L * P.H * 5; i++) P.point(P.f0 + r() * P.L, P.y0 + r() * P.H, 0.05 + 0.09 * r(), r() < 0.5 ? '#85451d' : '#ae6632', CU); // le grain
  const piece = (L, c = '#6b3415') => { P.forme((x) => P.poly(x, L), c, CU); const m = L.reduce(([a, b], [p, q]) => [a + p / L.length, b + q / L.length], [0, 0]); couture(P, [...L, L[0]].map(([p, q]) => [p + Math.sign(m[0] - p) * 0.28, q + Math.sign(m[1] - q) * 0.28]), '#f6e2b8', 0.12); }; // prettier-ignore
  piece([[v.f - 6.5, v.bas - 0.4], [v.f - 5.6, v.haut + 0.2], [v.f + 5.8, v.haut + 0.2], [v.f + 6.6, v.bas - 0.4]]);
  piece([[P.f0 - 1, v.cr[1] - 5.6], [P.f0 - 1, v.cr[1] + 4.4], [v.cr[0] + 2, v.cr[1] + 4.4], [v.cr[0] + 3.4, v.cr[1] - 5.6]]);
  piece([[v.av[0] - 9, v.bas], [v.av[0] - 9, v.haut], [v.av[0] - 5.5, v.haut], [v.av[0] - 5.5, v.bas]]);
  piece([[6.4, -9.6], [6.4, -4.8], [15, -4.8], [15, -9.6]]);
  // repoussé au fer : une rosace, une frise de feuilles
  const F = '#4d230d';
  P.point(v.f, v.y, 1.9, F, CU);
  for (let k = 0; k < 8; k++) pose(P, v.f, v.y, (k * PI2) / 8, 1, () => { P.forme((x) => { x.moveTo(0.25, 0); x.quadraticCurveTo(0.9, 0.55, 1.72, 0); x.quadraticCurveTo(0.9, -0.55, 0.25, 0); }, '#b87440', CU); ligne(P, [[0.4, 0], [1.4, 0]], F, CU, 0.06); }); // prettier-ignore
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) pose(P, v.f + s * (2.8 + k * 0.8), v.y, s * (k % 2 ? 0.9 : -0.9), 0.8, () => P.forme((x) => { x.moveTo(0, 0); x.quadraticCurveTo(0.5, 0.45, 1.2, 0); x.quadraticCurveTo(0.5, -0.45, 0, 0); }, k % 2 ? F : '#b87440', CU));
  // sangle, boucle et clous de laiton
  rect(P, v.cr[0] + 0.2, P.y0 - 1, 1.5, P.H + 2, '#3a1a0a', CU);
  P.trait((x) => x.roundRect(v.cr[0] - 0.25, v.cr[1] - 0.8, 2.4, 1.9, 0.3), '#e9b75a', OR, 0.32);
  ligne(P, [[v.cr[0] - 0.2, v.cr[1] + 0.15], [v.cr[0] + 2.1, v.cr[1] + 0.15]], '#ffe2a0', OR, 0.2);
  for (const [f, y] of [[v.f - 5.7, v.bas + 0.4], [v.f - 5, v.haut - 0.5], [v.f + 5.2, v.haut - 0.5], [v.f + 5.9, v.bas + 0.4], [v.cr[0] - 4, v.cr[1] + 1.6], [v.cr[0] - 4, v.cr[1] - 1.6]]) { P.point(f, y, 0.3, '#8a5a1c', OR); P.point(f, y + 0.03, 0.24, '#f2c76a', OR); } // prettier-ignore
};
const armure = (P) => {
  const v = VUE[P.id];
  P.fond('#15161c', SATIN);
  // des lames laquées qui se recouvrent, tenues par des lacets rouges et blancs
  for (let y = P.y0 - 1, j = 0; y < P.y1 + 1; y += 2.6, j++) {
    const lie = j % 4 === 3;
    for (let f = P.f0 - 2 + (j % 2) * 0.85; f < P.f1; f += 1.7) {
      P.forme((x) => x.roundRect(f + 0.04, y - 0.25, 1.6, 2.8, [0.5, 0.5, 0.1, 0.1]), lie ? '#c79a3e' : '#22242e', lie ? OR : LAQUE);
      rect(P, f + 0.16, y + 0.2, 0.09, 1.5, lie ? '#ffe7a6' : '#4d5264', LAQUE);
    }
    const c = lie ? '#f4efe4' : '#c81f2d';
    for (let f = P.f0 - 2 + (j % 2) * 0.85; f < P.f1; f += 1.7) { P.forme((x) => P.poly(x, [[f + 0.35, y + 0.95], [f + 1.35, y + 0.95], [f + 1.35, y + 2.45], [f + 0.35, y + 2.45]]), c, MAT); for (const d of [1.2, 1.55, 1.9, 2.25]) ligne(P, [[f + 0.37, y + d - 0.08], [f + 1.33, y + d + 0.1]], lie ? '#c9bfa6' : '#7a0f1a', MAT, 0.06); } // prettier-ignore
    rect(P, P.f0 - 1, y + 2.48, P.L + 2, 0.13, lie ? '#8a6620' : '#0a0a0e', SATIN);
  }
  // un emblème original : trois vagues dans un cercle d'or
  const embleme = (f, y, R) => { P.point(f, y, R * 1.12, '#0d0e13', LAQUE); P.trait((x) => x.arc(f, y, R, 0, 7), '#eabb5a', OR, 0.26); for (let k = 0; k < 3; k++) pose(P, f, y, (k * PI2) / 3 + 0.5, R * 0.86, () => P.forme((x) => { x.moveTo(0.08, 0); x.bezierCurveTo(0.3, 0.75, 0.95, 0.55, 0.96, -0.05); x.bezierCurveTo(0.8, 0.32, 0.5, 0.3, 0.44, 0.02); x.bezierCurveTo(0.36, -0.1, 0.18, -0.08, 0.08, 0); }, '#eabb5a', OR)); }; // prettier-ignore
  embleme(v.f, v.y, v.h * 0.72);
  embleme(...v.cr, v.h * 0.55);
};
const marqueterie = (P) => {
  const r = rng(45), v = VUE[P.id], B = ['#5a2f16', '#8a4f24', '#c08a4a', '#e6c48c', '#3a1d10', '#a3622e'], s = 3; // prettier-ignore
  P.fond('#3a1d10', LAQUE);
  const veine = (L, c) => { P.forme((x) => P.poly(x, L), c, [0.24, 0, 0]); for (const x of [P.x]) { x.save(); x.beginPath(); P.poly(x, L); x.clip(); x.globalAlpha = 0.22; const [a, b] = L[0], g = r() * 3; for (let k = -8; k < 8; k++) { x.beginPath(); x.moveTo(a - 4 * Math.cos(g) - k * 0.3 * Math.sin(g), b - 4 * Math.sin(g) + k * 0.3 * Math.cos(g)); x.lineTo(a + 5 * Math.cos(g) - k * 0.3 * Math.sin(g), b + 5 * Math.sin(g) + k * 0.3 * Math.cos(g)); x.lineWidth = 0.06 + 0.08 * r(); x.strokeStyle = r() < 0.5 ? '#1c0c04' : '#fff0d0'; x.stroke(); } x.globalAlpha = 1; x.restore(); } }; // prettier-ignore
  // des étoiles à huit branches, comme sur une boîte ancienne
  for (let y = P.y0 - s, j = 0; y < P.y1 + s; y += s, j++) for (let f = P.f0 - s, i = 0; f < P.f1 + s; f += s, i++) {
    const c = [f + s / 2, y + s / 2], e = (i + j) % 2, K = [[f, y], [f + s, y], [f + s, y + s], [f, y + s]]; // prettier-ignore
    K.forEach((a, k) => { const b = K[(k + 1) % 4], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; veine([c, a, m], B[e ? k % 2 ? 0 : 3 : k % 2 ? 2 : 4]); veine([c, m, b], B[e ? k % 2 ? 3 : 1 : k % 2 ? 5 : 2]); }); // prettier-ignore
  }
  // un filet de laiton et de nacre
  for (const y of [v.haut - 0.7, v.bas + 0.5]) { rect(P, P.f0 - 1, y - 0.3, P.L + 2, 0.6, '#24110a', LAQUE); for (let f = P.f0, i = 0; f < P.f1; f += 0.9, i++) P.forme((x) => P.poly(x, [[f, y], [f + 0.42, y + 0.21], [f + 0.84, y], [f + 0.42, y - 0.21]]), i % 2 ? '#e9f3f2' : '#e9b75a', i % 2 ? [0.1, 0.35, 0] : OR); } // prettier-ignore
  for (const [f, y, R] of [[v.cr[0], v.cr[1], 1.5], [15, v.y, 1.1]]) { P.point(f, y, R * 1.15, '#24110a', LAQUE); eclat(P, f, y, R * 0.8, R * 0.32, 8, '#e9b75a', OR, 6); P.point(f, y, R * 0.28, '#e9f3f2', [0.1, 0.35, 0]); } // prettier-ignore
};

export const LOT2 = [
  { n: 'Domino', r: 1, arme: 0, sur: [0], teinte: '#ffffff', acc: '#f6f1e2', use: 0.5, draw: domino },
  { n: 'Crayon', r: 1, arme: 0, sur: [1], teinte: '#ffffff', acc: '#ff8fa8', use: 0.3, draw: crayon },
  { n: 'Pansements', r: 1, arme: 1, sur: [0, 0], sub: '#4fb8ad', acc: '#ff6f91', use: 0.3, draw: pansements },
  { n: 'Taxi', r: 1, arme: 1, sur: [0, 1], sub: '#1a1b20', acc: '#ffc400', draw: taxi },
  { n: 'Rondin', r: 1, arme: 2, sur: [0, 0, 0], teinte: '#e8dccf', acc: '#7fb33f', use: 0.2, draw: rondin },
  { n: 'Phare', r: 1, arme: 3, sur: [0, 0, 0, 0], sub: '#1d3148', acc: '#dc2a2e', draw: phare },
  { n: 'Mosaïque', r: 2, arme: 0, sur: [0], teinte: '#cfe0ee', acc: '#ffb01a', use: 0.2, vernis: 0.8, draw: mosaique },
  { n: 'Baroque', r: 2, arme: 0, sur: [3], teinte: '#ffffff', acc: '#eabb5a', steel: ['#e9b75a', 0.2, 0.95], use: 0, draw: baroque },
  { n: 'Manette', r: 2, arme: 0, sur: [2], teinte: '#ffffff', acc: '#ff4a5e', use: 0.2, draw: manette },
  { n: 'Métro', r: 2, arme: 1, sur: [0, 0], teinte: '#ffffff', acc: '#e4262f', use: 0.3, vernis: 0.6, draw: metro },
  { n: 'Sellier', r: 2, arme: 1, sur: [0, 2], sub: '#5a2c12', acc: '#e9b75a', steel: ['#e9b75a', 0.25, 0.9], use: 0.2, draw: sellier },
  { n: 'Armure', r: 2, arme: 2, sur: [0, 0, 1], teinte: '#ffffff', acc: '#c81f2d', steel: ['#d9ae58', 0.22, 0.95], use: 0, vernis: 0.8, draw: armure },
  { n: 'Marqueterie', r: 2, arme: 3, sur: [0, 0, 0, 1], teinte: '#ffffff', acc: '#e9b75a', steel: ['#e9b75a', 0.22, 0.95], use: 0, vernis: 1, draw: marqueterie },
  {
    n: 'Sonar',
    r: 3,
    arme: 0,
    sur: [1],
    teinte: '#2c5a52',
    acc: '#4dffc0',
    lueur: 1,
    dark: ['#06120f', 0.35, 0.4],
    steel: ['#8fd8c4', 0.2, 0.95],
    use: 0.2,
    vernis: 0.7,
    // un faisceau tourne ; chaque écho s'allume à son passage, puis s'éteint
    fx: `vec2 sp = cm - vec2(6.5, 4.6); float sr = length(sp), sa = atan(sp.y, sp.x) / 6.2832 + 0.5, sb = fract(sa + uT * 0.32), str_ = exp(-sb * 7.0);
float sg = 1.0 - smoothstep(0.03, 0.09, abs(fract(sr / 2.4) - 0.5) * 2.4 * 0.35); sg = 1.0 - smoothstep(0.0, 0.07, abs(sr - 2.4 * floor(sr / 2.4 + 0.5))); float sx = max(1.0 - smoothstep(0.0, 0.05, abs(sp.x)), 1.0 - smoothstep(0.0, 0.05, abs(sp.y)));
vec3 se = vec3(0.0); vec2 sc = floor(cm / 2.7); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 q = sc + vec2(float(i), float(j)); if (h21(q + 2.0) < 0.55) continue; vec2 o = (q + 0.2 + 0.6 * vec2(h21(q + 5.0), h21(q + 9.0))) * 2.7, z = o - vec2(6.5, 4.6);
float zb = fract(atan(z.y, z.x) / 6.2832 + 0.5 + uT * 0.32), d = length(cm - o); se += (h21(q + 1.0) > 0.85 ? vec3(1.0, 0.25, 0.1) : vec3(0.35, 1.0, 0.7)) * exp(-zb * 3.2) * (smoothstep(0.34, 0.2, d) + 0.6 * (1.0 - smoothstep(0.0, 0.07, abs(d - 0.3 - zb * 1.6))) * (1.0 - zb)); }
float sn = 1.0 - smoothstep(0.0, 0.1, sb * 6.2832 * sr * 0.3); diffuseColor.rgb = vec3(0.004, 0.03, 0.024) + vec3(0.0, 0.035, 0.026) * bruit3(vec3(cm * 0.4, uT * 0.2)); leM = 0.1; leR = 0.18; leE += vec3(0.05, 0.8, 0.5) * (0.3 * str_ + 0.7 * sn + (0.28 + 0.5 * str_) * max(sg, sx * 0.6)) + se;`,
    draw: (P) => P.fond('#06201a', LAQUE),
  },
  {
    n: 'Bulles',
    r: 3,
    arme: 0,
    sur: [2],
    teinte: '#ffffff',
    acc: '#ff9ae0',
    dark: ['#3d3a6a', 0.3, 0.3],
    steel: ['#dfe6ff', 0.08, 1],
    use: 0,
    vernis: 1,
    // des bulles irisées montent, se frôlent et éclatent
    fx: `vec3 bc = mix(vec3(0.36, 0.55, 0.95), vec3(0.95, 0.62, 0.9), clamp(cm.y * 0.05 + 0.5 + 0.25 * (bruit3(vec3(cm * 0.12, uT * 0.1)) - 0.5), 0.0, 1.0)); vec3 be = vec3(0.0);
for (int k = 0; k < 3; k++) { float t = 3.4 - float(k) * 0.95; vec2 p = cm + vec2(float(k) * 1.7, -uT * (0.55 + 0.3 * float(k))); vec2 c = floor(p / t); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 q = c + vec2(float(i), float(j)); float h = h21(q + float(k) * 13.0); if (h < 0.35) continue;
float vie = fract(uT * 0.11 + h * 7.0), R = t * (0.2 + 0.24 * h) * smoothstep(0.0, 0.2, vie), ec = smoothstep(0.96, 1.0, vie); vec2 o = (q + 0.3 + 0.4 * vec2(h21(q + 3.0), h21(q + 6.0))) * t + vec2(0.25 * sin(uT * 1.1 + h * 30.0), 0.0), z = (p - o) / max(R, 0.01); float d = length(z); if (d > 1.0 + ec * 0.5) continue;
float bo = pow(clamp(d, 0.0, 1.0), 5.0), fi = d * d * 2.2 + z.y * 0.7 + bruit3(vec3(z * 1.6, uT * 0.4 + h * 9.0)) * 1.4; vec3 ir = 0.5 + 0.5 * cos(6.2832 * (fi + vec3(0.0, 0.33, 0.67))); float al = (1.0 - ec) * (0.14 + 0.72 * bo); bc = mix(bc, ir * 0.9 + 0.1, al); be += ir * bo * 0.4 * (1.0 - ec);
float r1 = smoothstep(0.24, 0.12, length((z - vec2(-0.42, 0.48)) * vec2(1.0, 1.5))), r2 = smoothstep(0.12, 0.05, length(z - vec2(0.45, -0.5))); bc = mix(bc, vec3(1.0), (r1 + 0.6 * r2) * (1.0 - ec)); be += vec3(0.5) * r1 * (1.0 - ec); } }
diffuseColor.rgb = bc; leM = 0.05; leR = 0.08; leE += be;`,
    draw: (P) => P.fond('#c9a8ee', LAQUE),
  },
  {
    n: 'Horizon',
    r: 3,
    arme: 1,
    sur: [0, 1],
    teinte: '#5a2f8a',
    acc: '#ff4fc3',
    lueur: 0.9,
    dark: ['#140a2c', 0.3, 0.4],
    steel: ['#ffb0e6', 0.15, 0.95],
    use: 0,
    vernis: 0.8,
    // une route sans fin : la grille défile sous un soleil rayé
    fx: `float hy = 3.9, hs_ = cm.y - hy; vec3 hc = mix(vec3(0.9, 0.12, 0.42), vec3(0.07, 0.02, 0.26), smoothstep(0.0, 4.5, hs_)); vec3 hl = hc * 0.35; float hx = mod(cm.x - 2.0 + 17.0, 34.0) - 17.0; vec2 hp_ = vec2(hx, hs_ - 0.3); float hr = length(hp_);
float so = smoothstep(3.0, 2.92, hr) * step(0.0, hs_), ra = step(0.16 + 0.12 * (1.0 - hs_ / 3.2), fract(hs_ * 1.7 - uT * 0.22)); vec3 sl = mix(vec3(1.0, 0.16, 0.45), vec3(1.0, 0.85, 0.2), hs_ / 3.2); hc = mix(hc, sl, so * ra); hl = mix(hl, sl * 0.95, so * ra); hl += vec3(1.0, 0.2, 0.5) * exp(-max(0.0, hr - 3.0) * 0.7) * 0.25 * step(0.0, hs_);
float mo = 0.35 + 1.5 * bruit3(vec3(cm.x * 0.32, 3.0, 1.0)) * smoothstep(3.2, 6.0, abs(hx)); if (hs_ > 0.0 && hs_ < mo) { hc = vec3(0.03, 0.005, 0.09); hl = vec3(0.2, 0.75, 1.0) * (1.0 - smoothstep(0.0, 0.1, mo - hs_)); }
if (hs_ <= 0.0) { float z = 1.0 / (0.12 - hs_ * 0.16), gx = abs(fract(hx * z * 0.085 + 0.5) - 0.5) / (z * 0.085), gz = abs(fract(z * 1.5 + uT * 0.8) - 0.5) / (z * z * 0.24); float g = max(1.0 - smoothstep(0.03, 0.1, gx), 1.0 - smoothstep(0.03, 0.1, gz)); hc = vec3(0.02, 0.0, 0.07); hl = mix(vec3(0.9, 0.1, 0.8), vec3(0.15, 0.7, 1.0), clamp(-hs_ * 0.12, 0.0, 1.0)) * (g + 0.12) * 0.95; }
hl += step(0.985, h21(floor(cm * 3.0))) * smoothstep(2.0, 4.0, hs_) * (0.5 + 0.5 * sin(uT * 3.0 + cm.x * 9.0)); diffuseColor.rgb = hc; leM = 0.0; leR = 0.15; leE += hl;`,
    draw: (P) => P.fond('#2a0f4a', LAQUE),
  },
  {
    n: 'Averse',
    r: 3,
    arme: 1,
    sur: [0, 2],
    teinte: '#3a4a6a',
    acc: '#ffb45a',
    lueur: 0.7,
    dark: ['#0a0f1a', 0.25, 0.4],
    steel: ['#a9bfe0', 0.12, 0.95],
    use: 0,
    vernis: 1,
    // la ville floue derrière la vitre ; les gouttes glissent, laissent une trace et retournent l'image
    fx: `vec2 pz = vec2(0.0); float pg_ = 0.0, ph_ = 0.0, pt = 0.0; for (int k = 0; k < 2; k++) { float s = k == 0 ? 2.1 : 1.15; vec2 p = cm / s + float(k) * 7.3; float co = floor(p.x), h = h21(vec2(co, float(k) + 2.0)), v = uT * (0.16 + 0.22 * h) + h * 40.0; float y = p.y / 5.0 + v + 0.09 * sin(v * 9.0), li = floor(y); vec2 o = vec2(0.5 + 0.26 * sin(p.y * 1.3 + h * 20.0), 0.3), f = vec2(fract(p.x), fract(y)); vec2 z = (f - o) * vec2(1.0, 5.0) / (0.2 + 0.14 * h21(vec2(co, li))); z.x *= 1.0 + 0.35 * smoothstep(0.0, 1.0, z.y);
float d = length(z), on = step(0.3, h21(vec2(co, li + 5.0))); if (d < 1.0 && on > 0.5) { pg_ = 1.0; pz = z; ph_ = sqrt(1.0 - d * d); } pt = max(pt, on * (1.0 - smoothstep(0.05, 0.16, abs(f.x - o.x))) * smoothstep(0.32, 0.36, f.y) * (1.0 - smoothstep(0.4, 0.95, f.y))); }
vec2 pq = floor(cm * 1.15), pf_ = fract(cm * 1.15) - 0.5 - 0.5 * (vec2(h21(pq + 1.0), h21(pq + 4.0)) - 0.5); float pr = (0.08 + 0.2 * h21(pq + 8.0)) * step(0.45, h21(pq + 6.0)) + 0.001; if (pg_ < 0.5 && pt < 0.3 && length(pf_) < pr) { pz = pf_ / pr; pg_ = 1.0; ph_ = sqrt(max(0.0, 1.0 - dot(pz, pz))); }
vec2 vu = cm - pz * 4.5 * pg_; vec3 pc_ = mix(vec3(0.02, 0.035, 0.09), vec3(0.09, 0.05, 0.14), bruit3(vec3(vu * 0.1, uT * 0.05))); float fl = mix(1.25 - 0.6 * pt, 0.5, pg_); for (int k = 0; k < 2; k++) { float s = 3.1 + float(k) * 1.7; vec2 c = floor(vu / s + float(k) * 3.7); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 q = c + vec2(float(i), float(j)); float h = h21(q + float(k) * 31.0); if (h < 0.4) continue; vec2 o = (q + 0.2 + 0.6 * vec2(h21(q + 2.0), h21(q + 3.0)) - float(k) * 3.7) * s; float R = fl * (0.6 + 0.6 * h), d = length(vu - o); vec3 cl_ = h < 0.55 ? vec3(1.0, 0.5, 0.12) : h < 0.7 ? vec3(1.0, 0.12, 0.3) : h < 0.85 ? vec3(0.1, 0.65, 1.0) : vec3(0.95, 0.85, 0.55); pc_ += cl_ * smoothstep(R, R * 0.8, d) * (0.4 + 0.25 * smoothstep(R * 0.6, R, d)) * (0.75 + 0.25 * sin(uT * 0.7 + h * 50.0)); } }
diffuseColor.rgb = pc_ * 0.4; leM = 0.0; leR = mix(0.3 - 0.2 * pt, 0.05, pg_); leE += pc_ * 0.62 + vec3(0.8, 0.9, 1.0) * pg_ * smoothstep(0.35, 0.1, length(pz - vec2(-0.35, 0.4))) * 0.8 - pc_ * 0.35 * pg_ * smoothstep(0.75, 1.0, length(pz));`,
    draw: (P) => P.fond('#16203a', LAQUE),
  },
  {
    n: 'Aquarium',
    r: 3,
    arme: 2,
    sur: [0, 0, 0],
    teinte: '#2f7f9a',
    acc: '#ff8a2b',
    lueur: 0.4,
    dark: ['#07202c', 0.3, 0.3],
    steel: ['#bfeaf2', 0.1, 0.95],
    use: 0,
    vernis: 1,
    // de petits poissons traversent la crosse et le canon, sous la lumière qui danse
    fx: `vec3 ac = mix(vec3(0.004, 0.06, 0.13), vec3(0.02, 0.36, 0.46), clamp(cm.y * 0.09 + 0.35, 0.0, 1.0)); ac += vec3(0.25, 0.7, 0.65) * caustique(cm * 0.42, uT * 0.7) * clamp(cm.y * 0.12 + 0.4, 0.0, 1.0); float sa_ = smoothstep(0.1, -0.1, cm.y + 1.2 - 0.5 * sin(cm.x * 0.5)); ac = mix(ac, vec3(0.75, 0.58, 0.32) * (0.75 + 0.4 * bruit3(vec3(cm * 3.0, 1.0))), sa_); vec3 ae = ac * 0.25;
float al_ = cm.x + 0.35 * sin(cm.y * 1.5 + uT * 1.3), an = floor(al_ / 3.1), ah = h21(vec2(an, 2.0)), af = abs(fract(al_ / 3.1) - 0.5) * 3.1, at_ = -1.0 + 5.0 * ah; float ag = step(af, 0.28 * (1.0 - clamp((cm.y + 1.5) / (at_ + 1.5), 0.0, 1.0)) + 0.05) * step(cm.y, at_); ac = mix(ac, mix(vec3(0.02, 0.3, 0.1), vec3(0.3, 0.75, 0.15), ah), ag * 0.9);
for (int k = 0; k < 4; k++) { float K = float(k), s = 7.5 + K * 1.9, se_ = k == 1 || k == 3 ? -1.0 : 1.0, y = 5.6 - K * 1.55; float p = cm.x * se_ + 60.0 - uT * (1.6 + 0.5 * K) + K * 11.0, c = floor(p / s), h = h21(vec2(c, K + 1.0)); vec2 z = vec2((fract(p / s) - 0.5) * s, cm.y - y - 0.5 * sin(uT * 0.8 + c * 2.0) - 0.7 * (h - 0.5)); float T = 0.95 + 0.4 * h; z /= T; z.y += 0.1 * sin(z.x * 3.0 - uT * 9.0 + c) * smoothstep(0.4, -1.4, z.x);
float co = length(z * vec2(1.0, 1.75)) - 1.0, qu = max(abs(z.y) - (-z.x - 0.75) * 0.75, max(z.x + 0.75, -1.62 - z.x)), na = max(abs(z.x + 0.05) - 0.45 + max(0.0, z.y - 0.5), abs(z.y - 0.62) - 0.2); float fi = min(co * 0.6, min(qu, na)); if (fi < 0.0) { vec3 t = h < 0.33 ? vec3(1.0, 0.36, 0.03) : h < 0.66 ? vec3(1.0, 0.8, 0.08) : vec3(0.2, 0.35, 1.0); float ba = smoothstep(0.16, 0.12, abs(z.x - 0.32)) + smoothstep(0.17, 0.13, abs(z.x + 0.35)); t = mix(t, vec3(0.95), ba * step(co, 0.0)); t = mix(t, t * 0.45, smoothstep(0.1, -0.5, z.y) * 0.6); float oe = length(z - vec2(0.62, 0.12)); t = mix(t, vec3(1.0), step(oe, 0.17)); t = mix(t, vec3(0.01), step(oe, 0.1)); ac = t; ae = t * 0.4; } }
vec2 bp_ = vec2(cm.x / 1.9, (cm.y - uT * 1.7) / 2.6), bi = floor(bp_); vec2 bq_ = (fract(bp_) - 0.5 - vec2(0.25 * sin(uT * 2.0 + bi.y * 3.0), 0.0)) * vec2(1.9, 2.6); float br = 0.12 + 0.2 * h21(bi), bd = length(bq_); if (h21(bi + 6.0) > 0.68 && bd < br) { float e = smoothstep(br * 0.6, br, bd); ac = mix(ac, vec3(0.75, 0.97, 1.0), 0.25 + 0.6 * e); ae += vec3(0.4) * e; }
diffuseColor.rgb = ac; leM = 0.0; leR = 0.07; leE += ae;`,
    draw: (P) => P.fond('#0d6a86', LAQUE),
  },
  {
    n: 'Artifice',
    r: 3,
    arme: 2,
    sur: [0, 0, 1],
    teinte: '#3a3f6a',
    acc: '#ffcf4a',
    lueur: 1,
    dark: ['#080a18', 0.35, 0.4],
    steel: ['#c9cff0', 0.14, 0.95],
    use: 0,
    vernis: 0.8,
    // des bouquets s'ouvrent et retombent dans un ciel d'été, au-dessus des toits
    fx: `vec3 fe = vec3(0.0), fb = mix(vec3(0.05, 0.03, 0.12), vec3(0.006, 0.008, 0.035), clamp(cm.y * 0.12 + 0.4, 0.0, 1.0)); for (int k = 0; k < 3; k++) { float K = float(k), la = 9.5, c = floor((cm.x + K * 3.4) / la); for (int i = -1; i <= 1; i++) { float q = c + float(i), h = h21(vec2(q, K * 5.0 + 1.0)), T = uT * (0.36 + 0.1 * h) + h * 9.0, n = floor(T), u = fract(T), a = h21(vec2(q + n * 3.0, K + 4.0)), b = h21(vec2(q + n * 7.0, K + 8.0)); vec2 o = vec2((q + 0.25 + 0.5 * a) * la - K * 3.4, 2.4 + 3.6 * b), z = cm - o; vec3 t = a < 0.25 ? vec3(1.0, 0.25, 0.2) : a < 0.5 ? vec3(1.0, 0.75, 0.2) : a < 0.75 ? vec3(0.25, 0.8, 1.0) : vec3(0.85, 0.3, 1.0);
if (u < 0.18) { float m = u / 0.18; vec2 w = cm - vec2(o.x, mix(-7.0, o.y, sqrt(m))); fe += vec3(1.0, 0.8, 0.5) * exp(-abs(w.x) * 14.0) * smoothstep(-2.4, 0.0, w.y) * step(w.y, 0.0); } else { float m = (u - 0.18) / 0.82, R = (2.6 + 1.7 * b) * (1.0 - exp(-m * 5.0)); z.y += 1.5 * m * m; float N = 14.0 + floor(b * 3.0) * 4.0, d = length(z), g = atan(z.y, z.x) / 6.2832 * N, ga = abs(fract(g) - 0.5) / N * 6.2832 * d; for (int j = 0; j < 2; j++) { float Rj = R * (j == 0 ? 1.0 : 0.58); fe += mix(vec3(1.0), t, 0.35 + 0.65 * smoothstep(0.0, 0.3, m)) * exp(-pow(ga / 0.1, 2.0)) * smoothstep(Rj - 1.5 * (1.0 - m) - 0.15, Rj, d) * smoothstep(Rj + 0.12, Rj, d) * pow(1.0 - m, 0.8) * (0.7 + 0.5 * step(0.5, h21(vec2(floor(g), floor(uT * 14.0))))) * 1.5; } fe += t * exp(-d * 0.9) * exp(-m * 9.0) * 0.8; } } }
float to = -1.0 + 1.7 * h21(vec2(floor(cm.x / 2.3), 3.0)) + 0.4 * h21(vec2(floor(cm.x / 0.9), 8.0)), fn = step(cm.y, to); vec2 fw = floor(cm / vec2(0.55, 0.7)); vec2 fz = fract(cm / vec2(0.55, 0.7)); fb = mix(fb, vec3(0.008, 0.008, 0.016), fn); fe *= 1.0 - fn; fe += fn * vec3(1.0, 0.7, 0.3) * step(0.72, h21(fw)) * step(0.3, fz.x) * step(fz.x, 0.75) * step(0.3, fz.y) * step(fz.y, 0.75) * 0.7;
diffuseColor.rgb = fb; leM = 0.1; leR = 0.16; leE += fe;`,
    draw: (P) => P.fond('#0a0c1e', LAQUE),
  },
  {
    n: 'Automne',
    r: 3,
    arme: 3,
    sur: [0, 0, 0, 1],
    teinte: '#ffffff',
    acc: '#ff7a1f',
    dark: ['#2a150c', 0.5, 0.1],
    steel: ['#e8b070', 0.22, 0.9],
    use: 0,
    vernis: 0.6,
    // les feuilles tombent en tournant, trois plans, dans une lumière de fin de journée
    fx: `vec3 oc = mix(vec3(0.42, 0.1, 0.03), vec3(0.98, 0.62, 0.22), clamp(cm.y * 0.1 + 0.42 + 0.3 * (bruit3(vec3(cm * vec2(0.09, 0.2), 1.0)) - 0.5), 0.0, 1.0)); float ot = bruit3(vec3(cm.x * 0.55, 1.0, 4.0)); oc = mix(oc, oc * 0.45, smoothstep(0.66, 0.7, ot) * 0.8); vec3 oe_ = vec3(1.0, 0.6, 0.2) * pow(bruit3(vec3(cm.x * 0.16 + cm.y * 0.22, uT * 0.12, 2.0)), 3.0) * 0.35;
for (int k = 0; k < 3; k++) { float K = float(k), t = 1.7 + 0.75 * K; vec2 p = cm + vec2(-uT * (0.5 + 0.3 * K) + 0.5 * sin(uT * 0.9 + K), uT * (0.75 + 0.35 * K)); vec2 c = floor(p / t); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 q = c + vec2(float(i), float(j)); float h = h21(q + K * 17.0); if (h < 0.42) continue; vec2 z = p - (q + 0.25 + 0.5 * vec2(h21(q + 2.0), h21(q + 7.0))) * t; float a = h * 40.0 + uT * (h > 0.7 ? 0.9 : -0.7) , ca = cos(a), sa = sin(a); z = mat2(ca, sa, -sa, ca) * z; z.y /= 0.35 + 0.65 * abs(cos(uT * 1.6 + h * 25.0)); z /= t * (0.36 + 0.16 * h21(q + 9.0));
float th = atan(z.y, z.x), d = length(z), R = h > 0.7 ? 0.52 + 0.3 * abs(cos(th * 2.5)) + 0.13 * abs(cos(th * 7.5)) : 0.0; float in_ = h > 0.7 ? R - d : 0.46 * (1.0 - z.x * z.x) - abs(z.y); float qe = step(abs(z.y), 0.045) * step(-1.35, z.x) * step(z.x, 0.0); if (in_ > 0.0 || qe > 0.5) { float g = h21(q + 12.0); vec3 l = g < 0.3 ? vec3(0.85, 0.09, 0.03) : g < 0.6 ? vec3(1.0, 0.36, 0.03) : g < 0.85 ? vec3(1.0, 0.7, 0.08) : vec3(0.45, 0.16, 0.05); float ne_ = h > 0.7 ? abs(sin(th * 2.5)) * d : min(abs(z.y), abs(fract((z.x + abs(z.y)) * 3.0) - 0.5) * 0.4); l *= 0.6 + 0.4 * smoothstep(0.0, 0.07, ne_); l *= 0.75 + 0.25 * smoothstep(0.0, 0.1, in_); oc = l * (0.62 + 0.19 * K); oe_ = l * 0.1; } } }
diffuseColor.rgb = oc; leM = 0.0; leR = 0.45; leE += oe_;`,
    draw: (P) => P.fond('#d9862f', SATIN),
  },
];
