/* Le lot de décembre 2026 : 24 finitions, dont 15 réservées à un seul modèle d'arme.
   Mêmes règles que peintures.js : on dessine en centimètres, f vers l'avant, y vers le haut. Communes et rares : une image fixe.
   Épiques et légendaires : l'image vit. Les gestes et les effets des trois légendaires sont dans styles-lot.js.
   arme : la seule arme qui peut la porter ; sur : le modèle imposé (numéros de CHOIX, reelles.js).
   vif : la peinture suit les éliminations de la partie (uV, de 0 à 1, voir « vive » dans guns.js) ; la valeur ici sert aux vignettes.
   Tout est dessiné ici, rien n'est repris d'un autre jeu. */
import { VUE, biais, pose, croix, mot, eclat, fleur } from './peintures.js';
export const PI2 = Math.PI * 2;
const
  rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647,
  MAT = [0.72, 0, 0],
  SATIN = [0.42, 0.04, 0],
  LAQUE = [0.16, 0.04, 0],
  OR = [0.2, 1, 0],
  court = (P) => P.id === 'pistolet';
export const ligne = (P, L, c, t, w) => P.trait((x) => L.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))), c, t, w);
export const rect = (P, f, y, w, h, c, t) => P.forme((x) => x.rect(f, y, w, h), c, t);
// pointillés, sur les deux toiles
export const couture = (P, L, c = '#f0a040', w = 0.13) => { for (const x of [P.x, P.m]) x.setLineDash([0.55, 0.32]); ligne(P, L, c, [0.6, 0.05, 0], w); for (const x of [P.x, P.m]) x.setLineDash([]); }; // prettier-ignore
export const semis = (P, pas, graine, fn) => { const r = rng(graine); for (let f = P.f0; f < P.f1; f += pas) for (let y = P.y0; y < P.y1; y += pas) fn(f + (0.15 + 0.7 * r()) * pas, y + (0.15 + 0.7 * r()) * pas, r); }; // prettier-ignore

// ==================== communes ====================
const pasteque = (P) => {
  const v = VUE[P.id], b = court(P) ? -1.2 : v.f - v.h * 2.4; // prettier-ignore
  P.fond('#ff4a5e', [0.3, 0.02, 0]);
  semis(P, 0.8, 7, (f, y, r) => P.point(f, y, 0.1 + 0.25 * r(), r() < 0.5 ? '#ff6b78' : '#f2384f', [0.3, 0.02, 0]));
  semis(P, 2.3, 21, (f, y, r) => { if (r() < 0.85) pose(P, f, y, 0.5 + r() * 0.9, 0.42 + 0.14 * r(), () => { P.forme((x) => { x.moveTo(0, 1); x.bezierCurveTo(0.75, 0.2, 0.6, -0.75, 0, -0.75); x.bezierCurveTo(-0.6, -0.75, -0.75, 0.2, 0, 1); }, '#24100f', LAQUE); P.point(-0.16, -0.15, 0.13, '#8a6a60', LAQUE); }); }); // prettier-ignore
  // l'écorce : la crosse au fusil, la poignée au pistolet
  const bande = (d, c, t) => P.forme((x) => (court(P) ? P.poly(x, [[P.f0 - 2, b + d + 1.2], [P.f1 + 2, b + d - 2.4], [P.f1 + 2, P.y0 - 2], [P.f0 - 2, P.y0 - 2]]) : P.poly(x, [[b + d - 1.4, P.y1 + 2], [b + d + 1.4, P.y0 - 2], [P.f0 - 2, P.y0 - 2], [P.f0 - 2, P.y1 + 2]])), c, t); // prettier-ignore
  bande(1.5, '#ffd3c9', SATIN);
  bande(1, '#f6ffe6', SATIN);
  bande(0.35, '#bfe58a', SATIN);
  bande(-0.1, '#1c7a3c', LAQUE);
  for (const x of [P.x, P.m]) { x.save(); x.beginPath(); court(P) ? P.poly(x, [[P.f0 - 2, b + 1], [P.f1 + 2, b - 2.6], [P.f1 + 2, P.y0 - 2], [P.f0 - 2, P.y0 - 2]]) : P.poly(x, [[b - 1.6, P.y1 + 2], [b + 1.2, P.y0 - 2], [P.f0 - 2, P.y0 - 2], [P.f0 - 2, P.y1 + 2]]); x.clip(); } // prettier-ignore
  const r = rng(3);
  for (let k = 0; k < 14; k++) {
    const L = [[], []], o = court(P) ? P.f0 + k * 1.9 : b - 0.6 - k * 2.3; // prettier-ignore
    for (let i = 0; i <= 16; i++) { const y = P.y1 - (i / 16) * P.H, z = o + (i % 2 ? 0.42 : -0.3) + (r() - 0.5) * 0.4; L[0].push([z - 0.38 - 0.2 * r(), y]); L[1].unshift([z + 0.38 + 0.2 * r(), y]); } // prettier-ignore
    P.forme((x) => P.poly(x, [...L[0], ...L[1]]), k % 2 ? '#8fd35c' : '#0f5a2a', LAQUE);
  }
  for (const x of [P.x, P.m]) x.restore();
};
const jean = (P) => {
  const v = VUE[P.id], r = rng(12); // prettier-ignore
  P.fond('#3b5f98', [0.85, 0, 0]);
  for (let f = P.f0 - P.H; f < P.f1; f += 0.24) ligne(P, [[f, P.y0], [f + P.H * 0.6, P.y1]], r() < 0.5 ? '#6f92c4' : '#2a4778', [0.85, 0, 0], 0.07 + 0.05 * r()); // prettier-ignore
  // zones délavées
  for (const [f, y] of [[v.f, v.y], v.cr, v.av]) for (let i = 0; i < 90; i++) { const a = r() * PI2, d = v.h * 1.3 * Math.sqrt(r()); ligne(P, [[f + Math.cos(a) * d * 1.6, y + Math.sin(a) * d], [f + Math.cos(a) * d * 1.6 + 0.25, y + Math.sin(a) * d + 0.4]], '#a9c3e6', [0.9, 0, 0], 0.06); } // prettier-ignore
  const hb = v.haut - 0.55, bb = v.bas + 0.35; // prettier-ignore
  for (const y of [hb, hb - 0.38, bb]) couture(P, [[P.f0, y], [P.f1, y]]);
  for (const f of [v.cr[0], v.f - v.h * 2.1, v.f + v.h * 2.3, v.av[0] + v.h]) for (const d of [0, 0.38]) couture(P, [[f + d, P.y0], [f + d, P.y1]]); // prettier-ignore
  // la poche, ses rivets, l'étiquette de cuir
  const p = (e) => (x) => P.poly(x, [[v.f - v.h * 0.95 + e, v.y + v.h * 0.55 - e], [v.f + v.h * 0.95 - e, v.y + v.h * 0.55 - e], [v.f + v.h * 0.95 - e, v.y - v.h * 0.45], [v.f, v.y - v.h * 0.95 + e], [v.f - v.h * 0.95 + e, v.y - v.h * 0.45]]); // prettier-ignore
  P.forme(p(0), '#33548a', [0.85, 0, 0]);
  for (const x of [P.x, P.m]) x.setLineDash([0.5, 0.3]);
  P.trait(p(0.18), '#f0a040', [0.6, 0, 0], 0.13);
  P.trait(p(0.5), '#f0a040', [0.6, 0, 0], 0.13);
  for (const x of [P.x, P.m]) x.setLineDash([]);
  for (const [f, y] of [[v.f - v.h * 0.9, v.y + v.h * 0.5], [v.f + v.h * 0.9, v.y + v.h * 0.5], [v.cr[0] + 0.2, hb - 0.2], [v.av[0], bb + 0.1], [v.av[0], hb - 0.2]]) { P.point(f, y, 0.34, '#7a4a20', OR); P.point(f, y, 0.25, '#e0955a', OR); P.point(f - 0.06, y + 0.06, 0.09, '#ffe0b8', OR); } // prettier-ignore
  if (!court(P)) { rect(P, v.cr[0] - 3, v.cr[1] - 0.9, 3.6, 2.2, '#a8683a', [0.6, 0, 0]); couture(P, [[v.cr[0] - 2.8, v.cr[1] - 0.7], [v.cr[0] + 0.4, v.cr[1] - 0.7], [v.cr[0] + 0.4, v.cr[1] + 1.1], [v.cr[0] - 2.8, v.cr[1] + 1.1], [v.cr[0] - 2.8, v.cr[1] - 0.7]], '#ffd9a0', 0.1); } // prettier-ignore
};
const photocopie = (P) => {
  const v = VUE[P.id], r = rng(40), s = 0.52; // prettier-ignore
  P.fond('#dcdcd6', MAT);
  // trois boules tramées, en points noirs qui grossissent dans l'ombre
  for (let j = 0; j * s < P.H + s; j++) for (let i = 0; i * s < P.L + s; i++) {
    const f = P.f0 + (i + (j % 2) / 2) * s, y = P.y0 + j * s; // prettier-ignore
    let k = 0.1 + 0.16 * Math.max(0, (v.bas - y) / 9);
    for (const [a, b, R] of [[v.f, v.y, v.h * 1.05], [v.cr[0], v.cr[1], v.h * 1.25], [v.av[0], v.av[1], v.h * 0.9]]) { const d = Math.hypot(f - a, y - b) / R; if (d < 1) k = 0.1 + 0.62 * Math.max(0, Math.min(1, Math.hypot(f - a + R * 0.35, y - b - R * 0.4) / R - 0.2)); } // prettier-ignore
    P.point(f, y, s * k, '#1d1d1f', MAT);
  }
  // la vitre sale : poussières, traînées de toner, bord noir
  for (let i = 0; i < P.L * 16; i++) P.point(P.f0 + r() * P.L, P.y0 + r() * P.H, 0.02 + r() * r() * 0.09, r() < 0.7 ? '#2a2a2c' : '#ffffff', MAT);
  for (let i = 0; i < 7; i++) { const y = P.y0 + r() * P.H; ligne(P, [[P.f0, y], [P.f1, y + 0.2]], i % 2 ? '#9a9a96' : '#3a3a3c', MAT, 0.04 + 0.05 * r()); } // prettier-ignore
  P.forme(biais(P, P.f1 - P.L * 0.07, P.f1 + 9, 0.12), '#17171a', MAT);
  // bouts de scotch
  const scotch = (f, y, a, w) => pose(P, f, y, a, 1, () => { P.x.globalAlpha = 0.72; P.forme((x) => { x.moveTo(-w, 0.85); for (let i = 0; i <= 6; i++) x.lineTo(w + (i % 2 ? 0.16 : 0), 0.85 - (i / 6) * 1.7); for (let i = 0; i <= 6; i++) x.lineTo(-w - (i % 2 ? 0.16 : 0), -0.85 + (i / 6) * 1.7); }, '#f2d98a', [0.18, 0, 0]); P.x.globalAlpha = 1; }); // prettier-ignore
  scotch(v.f - v.h * 1.7, v.y + 0.4, 0.5, 2.1);
  scotch(v.av[0] - v.h, v.av[1], -0.35, 1.9);
  scotch(v.cr[0] + v.h * 0.6, v.cr[1] + 0.8, 0.2, 1.8);
};
const tranche = (P, f, y, R, zeste, chair, n = 9, a0 = 0) => {
  P.point(f, y, R, zeste, SATIN);
  P.point(f, y, R * 0.9, '#fff6dc', SATIN);
  for (let i = 0; i < n; i++) { const a = a0 + (i / n) * PI2, u = PI2 / n; P.forme((x) => { x.moveTo(f + Math.cos(a + u / 2) * R * 0.12, y + Math.sin(a + u / 2) * R * 0.12); x.lineTo(f + Math.cos(a + 0.07) * R * 0.76, y + Math.sin(a + 0.07) * R * 0.76); x.quadraticCurveTo(f + Math.cos(a + u / 2) * R * 0.9, y + Math.sin(a + u / 2) * R * 0.9, f + Math.cos(a + u - 0.07) * R * 0.76, y + Math.sin(a + u - 0.07) * R * 0.76); x.closePath(); }, chair, [0.12, 0, 0]); P.point(f + Math.cos(a + u / 2) * R * 0.6, y + Math.sin(a + u / 2) * R * 0.6, R * 0.06, '#ffffff', [0.12, 0, 0]); } // prettier-ignore
};
const agrumes = (P) => {
  P.fond('#ff8a1f', [0.4, 0, 0]);
  semis(P, 0.42, 5, (f, y, r) => P.point(f, y, 0.05 + 0.05 * r(), r() < 0.5 ? '#e86f0c' : '#ffab4d', [0.5, 0, 0]));
  const C = [['#ff8a1f', '#ff9d2e'], ['#b6dc2a', '#c9ec5a'], ['#ffd21f', '#ffe45c'], ['#ff6a4a', '#ff7f70']];
  [[-2, 5.2, 1.8], [2.4, 5.4, 1.9], [6.9, 5.1, 1.85], [11.2, 5.4, 1.8], [15.4, 5, 1.85], [19.4, 5.3, 1.7], [-1.6, -1.6, 1.7], [-3.4, -5.4, 2], [-5.2, -9.4, 1.9], [0.6, -8.4, 1.4], [6.4, 1.7, 1.3], [11.4, 1.5, 1.2]].forEach(([f, y, R], i) => tranche(P, f, y, R, ...C[i % 4], 8 + (i % 3), i)); // prettier-ignore
  for (const [f, y, a] of [[0.4, 3.4, 0.6], [9, 3.5, 2.4], [13.4, 3.3, 0.4], [-0.6, -3.8, 5.2]]) pose(P, f, y, a, 1.2, () => { P.forme((x) => { x.moveTo(0, 0); x.quadraticCurveTo(0.6, 0.7, 1.4, 0); x.quadraticCurveTo(0.6, -0.5, 0, 0); }, '#2f9440', SATIN); ligne(P, [[0, 0], [1.2, 0]], '#8fdc6a', SATIN, 0.07); }); // prettier-ignore
};
const brique = (P) => {
  const r = rng(66), C = ['#b5492f', '#a23c28', '#c65a3a', '#8f3324', '#cf6b46', '#7c3a30']; // prettier-ignore
  P.fond('#cfc4b4', [0.95, 0, 0]);
  for (let y = P.y0, j = 0; y < P.y1; y += 1.3, j++) for (let f = P.f0 - 3 + (j % 2) * 1.6; f < P.f1; f += 3.2) {
    const c = C[Math.floor(r() * 6)], e = () => (r() - 0.5) * 0.14; // prettier-ignore
    P.forme((x) => P.poly(x, [[f + 0.1 + e(), y + 0.1 + e()], [f + 3.05 + e(), y + 0.1 + e()], [f + 3.05 + e(), y + 1.16 + e()], [f + 0.1 + e(), y + 1.16 + e()]]), c, [0.9, 0, 0]);
    ligne(P, [[f + 0.2, y + 1.08], [f + 2.95, y + 1.08]], '#e39a78', [0.9, 0, 0], 0.07);
    for (let i = 0; i < 9; i++) P.point(f + 0.3 + r() * 2.6, y + 0.25 + r() * 0.8, 0.03 + 0.06 * r(), r() < 0.5 ? '#5a231a' : '#e8a88a', [0.95, 0, 0]);
  }
  // une craie est passée par là
  const v = VUE[P.id], craie = (L, c = '#fff8ea') => { P.x.globalAlpha = 0.9; ligne(P, L, c, [1, 0, 0], 0.26); P.x.globalAlpha = 1; }; // prettier-ignore
  craie(Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * PI2; return [v.f + Math.cos(a) * v.h * 0.75, v.y + Math.sin(a) * v.h * 0.75]; })); // prettier-ignore
  craie([[v.f - 0.8, v.y + 0.5], [v.f - 0.8, v.y + 0.9]]);
  craie([[v.f + 0.8, v.y + 0.5], [v.f + 0.8, v.y + 0.9]]);
  craie(Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.15 + (i / 8) * 0.7); return [v.f + Math.cos(a) * 1.3, v.y + 0.1 + Math.sin(a) * 1.2]; }), '#ffe14d'); // prettier-ignore
  for (let k = 0; k < 5; k++) craie([[v.av[0] - 4 + k * 1.1, v.av[1] - 1], [v.av[0] - 4 + k * 1.1 + (k === 4 ? -4.8 : 0.1), v.av[1] + 1]], k === 4 ? '#ff9ad5' : '#fff8ea'); // prettier-ignore
};
const cahier = (P) => {
  const v = VUE[P.id]; // prettier-ignore
  P.fond('#fdfcf4', MAT);
  for (let y = Math.floor(P.y0 / 2) * 2, i = 0; y < P.y1; y += 0.5, i++) ligne(P, [[P.f0, y], [P.f1, y]], i % 4 ? '#b9d3ee' : '#8a7fd0', MAT, i % 4 ? 0.05 : 0.09); // prettier-ignore
  for (let f = Math.floor(P.f0); f < P.f1; f += 2) ligne(P, [[f, P.y0], [f, P.y1]], '#8a7fd0', MAT, 0.08);
  ligne(P, [[v.f - v.h * 2, P.y0], [v.f - v.h * 2, P.y1]], '#ff4a5a', MAT, 0.16);
  const bic = '#1f3fc4';
  mot(P, '20/20', v.f, v.y + 0.1, 2.2, '#e0202f', MAT);
  P.trait((x) => x.ellipse(v.f, v.y + 0.1, 4, 1.75, 0.06, 0, 6.6), '#e0202f', MAT, 0.17);
  // gribouillis au stylo bille : étoiles, spirale, éclair, cube
  const etoile = (f, y, s) => ligne(P, [0, 2, 4, 1, 3, 0].map((k) => [f + Math.sin((k * PI2) / 5) * s, y + Math.cos((k * PI2) / 5) * s]), bic, MAT, 0.13); // prettier-ignore
  etoile(v.cr[0] + 3, v.cr[1] + 1.6, 1);
  etoile(v.av[0] - 5, v.av[1] + 0.4, 0.9);
  etoile(1, -7, 0.8);
  ligne(P, Array.from({ length: 70 }, (_, i) => [v.cr[0] - 1.6 + Math.cos(i * 0.36) * i * 0.024, v.cr[1] + Math.sin(i * 0.36) * i * 0.024]), bic, MAT, 0.11);
  ligne(P, [[v.av[0] + 1, v.av[1] + 1.4], [v.av[0], v.av[1]], [v.av[0] + 0.9, v.av[1]], [v.av[0] - 0.2, v.av[1] - 1.5]], bic, MAT, 0.16);
  for (const [a, b] of [[0, 0], [0.6, 0.5]]) ligne(P, [[8.6 + a, -2 + b], [10.2 + a, -2 + b], [10.2 + a, -3.6 + b], [8.6 + a, -3.6 + b], [8.6 + a, -2 + b]], bic, MAT, 0.1); // prettier-ignore
  P.forme((x) => { x.moveTo(-26, 7); x.lineTo(-25, 7); x.lineTo(-25, -9); x.lineTo(-26, -9); }, '#e5ecf2', MAT);
  for (let y = P.y0 + 0.8; y < P.y1; y += 2.4) P.point(P.f0 + 1.3, y, 0.34, '#56626e', MAT);
};
const bambou = (P) => {
  const r = rng(18), v = VUE[P.id]; // prettier-ignore
  P.fond('#2c4a1e', MAT);
  for (let y = P.y0 - 0.4, j = 0; y < P.y1 + 1; j++) {
    const h = 1.25 + 0.55 * r(), t = r() < 0.25; // prettier-ignore
    const g = P.x.createLinearGradient(0, y, 0, y + h);
    (t ? ['#7a6a24', '#d8c25a', '#f3e6a0', '#a08a34'] : ['#3a6a22', '#7fb23c', '#cbe67a', '#4f8a2c']).forEach((c, i) => g.addColorStop([0, 0.4, 0.68, 1][i], c));
    rect(P, P.f0 - 1, y, P.L + 2, h * 0.95, g, [0.28, 0.02, 0]);
    for (let f = P.f0 + r() * 8; f < P.f1; f += 6.5 + r() * 4) { rect(P, f - 0.16, y - 0.05, 0.32, h * 1.02, t ? '#fff0b8' : '#e6f5a8', SATIN); rect(P, f + 0.16, y, 0.14, h * 0.95, '#2c4a1e', MAT); } // prettier-ignore
    y += h;
  }
  const f_ = (f, y, a, s) => pose(P, f, y, a, s, () => { P.forme((x) => { x.moveTo(0, 0); x.quadraticCurveTo(0.35, 0.2, 1, 0); x.quadraticCurveTo(0.35, -0.16, 0, 0); }, '#163d1c', SATIN); ligne(P, [[0.05, 0], [0.85, 0]], '#4f9a3e', SATIN, 0.025); }); // prettier-ignore
  for (const [f, y] of [v.cr, [v.f + 3, v.y + 0.4], v.av, [v.av[0] - 12, v.av[1]]]) for (let k = 0; k < 6; k++) f_(f + k * 0.35, y + (k % 2) * 0.4, -2.2 + k * 0.85 + r() * 0.3, 2.6 + r() * 1.6); // prettier-ignore
};
const popcorn = (P) => {
  const r = rng(29);
  P.fond('#fff6ea', SATIN);
  for (let f = P.f0 - 2, i = 0; f < P.f1 + 2; f += 1.35, i++) if (i % 2) P.forme((x) => P.poly(x, [[f, 4], [f + 1.35, 4], [f + 1.05, P.y0 - 1], [f - 0.3, P.y0 - 1]]), '#e0202f', SATIN); // prettier-ignore
  rect(P, P.f0 - 1, 2.5, P.L + 2, 0.4, '#ffc629', SATIN);
  // la glissière déborde de pop-corn
  rect(P, P.f0 - 1, 2.9, P.L + 2, 9, '#c98a2a', MAT);
  for (let i = 0; i < 190; i++) {
    const f = P.f0 + r() * P.L, y = 3.3 + r() * (P.y1 - 3), s = 0.42 + 0.3 * r(); // prettier-ignore
    for (let k = 0; k < 5; k++) { const a = r() * PI2; P.point(f + Math.cos(a) * s * 0.75 + 0.06, y + Math.sin(a) * s * 0.75 - 0.1, s * 0.62, '#d9a648', MAT); } // prettier-ignore
    for (let k = 0; k < 5; k++) { const a = k * 1.25 + r(); P.point(f + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7, s * 0.56, k % 3 ? '#fffbe9' : '#ffeeb0', MAT); } // prettier-ignore
    P.point(f, y, s * 0.26, '#e8a02c', SATIN);
  }
};

// ==================== rares ====================
const BL = ['#12379c', '#2a5fd0', '#8fb3f2'];
const rameau = (P, f, y, a, l, r) => {
  const L = [[f, y]];
  for (let k = 0, A = a; k < l; k++) { A += (r() - 0.5) * 0.7; f += Math.cos(A) * 0.75; y += Math.sin(A) * 0.55; L.push([f, y]); } // prettier-ignore
  ligne(P, L, BL[0], LAQUE, 0.12);
  L.forEach(([q, w], k) => k % 2 && pose(P, q, w, a + (k % 4 > 1 ? 1 : -1) * 0.9, 0.85, () => P.forme((x) => { x.moveTo(0, 0); x.quadraticCurveTo(0.5, 0.5, 1.15, 0); x.quadraticCurveTo(0.5, -0.35, 0, 0); }, BL[k % 3 ? 1 : 0], LAQUE))); // prettier-ignore
  return L.at(-1);
};
const pivoine = (P, f, y, s) => { fleur(P, f, y, s * 1.25, 0.3, BL[0], '#ffffff', 7, LAQUE); fleur(P, f, y, s * 1.08, 0.3, BL[2], '#ffffff', 7, LAQUE); fleur(P, f, y, s * 0.78, 0.75, BL[1], '#ffffff', 6, LAQUE); fleur(P, f, y, s * 0.5, 0.2, '#e6eeff', '#e2ab45', 5, LAQUE); }; // prettier-ignore
const porcelaine = (P) => {
  const v = VUE[P.id], r = rng(88); // prettier-ignore
  P.fond('#f7f9ff', [0.07, 0.02, 0]);
  for (const [f, y] of [[v.f, v.y], v.cr, v.av]) for (const a of [0.2, 2.8, 3.6, -0.5]) rameau(P, f, y, a, 8, r);
  semis(P, 3.4, 31, (f, y, q) => q() < 0.35 && fleur(P, f, y, 0.42, q() * 6, BL[1], '#ffffff', 5, LAQUE));
  pivoine(P, v.f, v.y, v.h * 0.62);
  pivoine(P, ...v.cr, v.h * 0.7);
  pivoine(P, ...v.av, v.h * 0.5);
  if (!court(P)) pivoine(P, 1.5, -6.6, 1.3);
  // frises : filets d'or et petites vagues
  for (const f of court(P) ? [v.f - v.h * 2.6, v.f + v.h * 2.4] : [v.f - v.h * 2.5, v.f + v.h * 2.5, v.av[0] + v.h * 2.4]) {
    rect(P, f - 0.75, P.y0, 1.5, P.H, BL[0], LAQUE);
    for (let y = P.y0; y < P.y1; y += 0.8) P.trait((x) => x.arc(f, y, 0.42, 0, Math.PI), '#ffffff', LAQUE, 0.11);
    for (const d of [-0.95, 0.95]) ligne(P, [[f + d, P.y0], [f + d, P.y1]], '#e2ab45', OR, 0.16);
  }
};
const plan = (P) => {
  const v = VUE[P.id], B = '#eaf4ff', J = '#ffe07a'; // prettier-ignore
  P.fond('#0f4c93', MAT);
  for (let f = Math.floor(P.f0), i = 0; f < P.f1; f++, i++) ligne(P, [[f, P.y0], [f, P.y1]], i % 5 ? '#255fa6' : '#3f7cc4', MAT, i % 5 ? 0.04 : 0.07);
  for (let y = Math.floor(P.y0), i = 0; y < P.y1; y++, i++) ligne(P, [[P.f0, y], [P.f1, y]], i % 5 ? '#255fa6' : '#3f7cc4', MAT, i % 5 ? 0.04 : 0.07);
  const rond = (f, y, R) => { for (const k of [1, 0.62]) P.trait((x) => x.arc(f, y, R * k, 0, 7), B, MAT, 0.13); croix(P, f, y, R * 1.35, B, 0.07); for (const x of [P.x, P.m]) x.setLineDash([0.4, 0.25]); P.trait((x) => x.arc(f, y, R * 0.82, 0, 7), B, MAT, 0.06); for (const x of [P.x, P.m]) x.setLineDash([]); }; // prettier-ignore
  rond(v.f - v.h * 0.9, v.y, v.h * 0.62);
  rond(...v.cr, v.h * 0.8);
  rond(...v.av, v.h * 0.55);
  // cotes : une flèche à chaque bout
  const cote = (a, b, y) => { ligne(P, [[a, y], [b, y]], J, MAT, 0.08); for (const [f, s] of [[a, 1], [b, -1]]) { P.forme((x) => P.poly(x, [[f, y], [f + s * 0.8, y + 0.24], [f + s * 0.8, y - 0.24]]), J, MAT); ligne(P, [[f, y - 0.7], [f, y + 0.7]], J, MAT, 0.08); } }; // prettier-ignore
  cote(v.f - v.h * 1.9, v.f + v.h * 2.1, v.bas + 0.45);
  cote(v.av[0] - v.h * 1.6, v.av[0] + v.h * 1.6, v.av[1] - v.h * 0.72);
  mot(P, 'PLAN 01', v.f + v.h * 0.95, v.y + 0.1, v.h * 0.42, B, MAT, { max: v.h * 1.9 });
  if (!court(P)) mot(P, 'ÉCH. 1:1', v.av[0] + v.h * 1.9, v.av[1] + 0.2, v.h * 0.3, J, MAT);
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) ligne(P, [[-3 + k * 0.6, -4], [-4.6 + k * 0.6, -9]], '#7fb0e6', MAT, 0.05);
};
const riso = (P) => {
  const v = VUE[P.id], r = rng(54); // prettier-ignore
  P.fond('#f6efdf', MAT);
  P.x.globalCompositeOperation = 'multiply';
  const R = '#ff4fa3', B = '#2f6bff', J = '#ffd93d'; // prettier-ignore
  const formes = [];
  for (let f = P.f0, i = 0; f < P.f1; f += v.h * 1.7, i++) formes.push([f, P.y0 + (0.25 + 0.6 * r()) * P.H, v.h * (0.9 + 0.8 * r()), i % 3]);
  for (const [f, y, s, k] of formes) { P.point(f, y, s, R, MAT); if (k === 1) P.forme((x) => x.rect(f - s, y - s * 0.4, s * 2.4, s * 0.8), J, MAT); } // prettier-ignore
  // la deuxième encre est passée un peu à côté
  for (const [f, y, s, k] of formes) {
    if (k === 0) P.forme((x) => { x.arc(f + s * 0.9, y + 0.3, s * 0.95, 0.5, 0.5 + Math.PI); x.closePath(); }, B, MAT);
    else if (k === 1) P.forme((x) => P.poly(x, [[f - s * 0.2, y + s], [f + s * 1.6, y - s * 0.2], [f - s * 0.2, y - s * 1.1]]), B, MAT);
    else for (let j = -3; j < 4; j++) ligne(P, [[f - s * 0.6, y + j * s * 0.32], [f + s * 1.5, y + j * s * 0.32 + 0.6]], B, MAT, s * 0.13); // prettier-ignore
  }
  P.x.globalCompositeOperation = 'source-over';
  for (let i = 0; i < P.L * 45; i++) P.point(P.f0 + r() * P.L, P.y0 + r() * P.H, 0.03 + 0.05 * r(), '#f6efdf', MAT); // le grain
};
const vinyle = (P) => {
  const F = 14.4, Y = 5; // prettier-ignore
  P.fond('#0d0e12', [0.24, 0.15, 0]);
  for (let R = 2.6; R < 34; R += 0.17) P.trait((x) => x.arc(F, Y, R, 0, 7), Math.round(R * 6) % 13 === 0 ? '#050507' : R % 0.34 < 0.17 ? '#1b1d24' : '#2a2d37', [0.2 + 0.25 * ((R * 3) % 1), 0.25, 0], 0.09); // prettier-ignore
  // le reflet des sillons, en papillon
  for (const a of [0.55, 0.55 + Math.PI, 2.5, 2.5 + Math.PI]) for (let k = 0; k < 9; k++) { P.x.globalAlpha = 0.075; P.x.beginPath(); P.x.moveTo(F, Y); P.x.arc(F, Y, 34, a - 0.03 * k, a + 0.03 * k); P.x.fillStyle = k < 4 ? '#ffffff' : '#9fb8ff'; P.x.fill(); P.x.globalAlpha = 1; } // prettier-ignore
  P.point(F, Y, 2.35, '#ff6a2b', SATIN);
  P.point(F, Y, 2.35 * 0.86, '#ffd9a8', SATIN);
  P.point(F, Y, 2.35 * 0.8, '#ff6a2b', SATIN);
  mot(P, '33', F - 1.15, Y, 0.9, '#2a120a', SATIN);
  mot(P, 'A', F + 1.2, Y, 0.9, '#2a120a', SATIN);
  P.point(F, Y, 0.3, '#0d0e12', MAT);
};
const cassette = (P) => {
  const v = VUE[P.id], C = ['#ff4d3d', '#ff8a2b', '#ffc93a', '#2fb8a6', '#256a9c']; // prettier-ignore
  P.fond('#23252b', [0.38, 0.05, 0]);
  // bande arc-en-ciel d'un bout à l'autre
  C.forEach((c, i) => rect(P, P.f0 - 1, v.bas + 0.5 + i * 0.42, P.L + 2, 0.44, c, SATIN));
  const F = v.f, w = 6.6, H = v.h; // prettier-ignore
  P.forme((x) => x.roundRect(F - w, v.y - H * 1.02, w * 2, H * 2.04, 0.5), '#f4ecd8', SATIN);
  C.forEach((c, i) => rect(P, F - w, v.y - H * 0.95 + i * 0.3, w * 2, 0.31, c, SATIN));
  for (const k of [0, 0.55]) ligne(P, [[F - w + 0.7, v.y + H * 0.88 - k], [F + w - 0.7, v.y + H * 0.88 - k]], '#a9b7c9', MAT, 0.06);
  P.forme((x) => x.roundRect(F - 4.4, v.y - 0.95, 8.8, 2, 0.95), '#15161a', LAQUE);
  P.forme((x) => x.rect(F - 1.5, v.y - 0.6, 3, 1.3), '#5a3a22', LAQUE);
  for (const s of [-1, 1]) { const f = F + s * 3.1; P.point(f, v.y + 0.05, 0.86, '#f8f8f4', SATIN); P.point(f, v.y + 0.05, 0.5, '#15161a', MAT); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI2; ligne(P, [[f + Math.cos(a) * 0.62, v.y + 0.05 + Math.sin(a) * 0.62], [f + Math.cos(a) * 0.3, v.y + 0.05 + Math.sin(a) * 0.3]], '#f8f8f4', SATIN, 0.2); } } // prettier-ignore
  mot(P, 'FACE A', v.av[0] - 2, v.av[1] + 0.7, 1.05, '#f4ecd8', SATIN);
  for (const [f, y] of [[F - w + 0.5, v.y + H * 0.8], [F + w - 0.5, v.y + H * 0.8], [v.cr[0], v.cr[1] + 1.4], [v.cr[0] - 5, v.cr[1]]]) { P.point(f, y, 0.3, '#8f98a4', [0.3, 0.9, 0]); croix(P, f, y, 0.18, '#2a2d33', 0.07); } // prettier-ignore
  // le ruban s'échappe vers la crosse
  P.trait((x) => { x.moveTo(F - w, v.y - 0.4); x.bezierCurveTo(-12, 9, -14, -3, -18, 3); x.bezierCurveTo(-21, 8, -23, -4, -30, 2); }, '#6b4326', LAQUE, 0.5); // prettier-ignore
};
const tartan = (P) => {
  P.fond('#a3171f', [0.9, 0, 0]);
  const S = [[0, 2.6, '#12442f'], [2.6, 0.5, '#0a1a2c'], [5.2, 0.35, '#ffd257'], [6.4, 1.5, '#0a1a2c'], [8.6, 0.25, '#ffffff']], pas = 10; // prettier-ignore
  const bandes = (v) => { for (let k = -8; k < 12; k++) for (const [o, w, c] of S) { P.x.globalAlpha = c === '#ffd257' || c === '#ffffff' ? 0.9 : 0.62; v ? rect(P, k * pas + o, P.y0 - 1, w, P.H + 2, c, [0.9, 0, 0]) : rect(P, P.f0 - 1, (k * pas) / 1.25 + o / 1.25 + 1.5, P.L + 2, w / 1.25, c, [0.9, 0, 0]); } P.x.globalAlpha = 1; }; // prettier-ignore
  bandes(true);
  bandes(false);
  // l'armure du tissu
  P.x.globalAlpha = 0.16;
  for (let f = P.f0 - P.H; f < P.f1; f += 0.3) { P.x.beginPath(); P.x.moveTo(f, P.y0); P.x.lineTo(f + P.H, P.y1); P.x.lineWidth = 0.12; P.x.strokeStyle = '#000000'; P.x.stroke(); } // prettier-ignore
  P.x.globalAlpha = 1;
};
const constellation = (P) => {
  const v = VUE[P.id], r = rng(73), O_ = '#e8c069'; // prettier-ignore
  P.fond(P.deg([0, '#0a1238'], [0.5, '#16246a'], [1, '#0b1540']), [0.35, 0.15, 0]);
  for (let i = 0; i < P.L * 14; i++) P.point(P.f0 + r() * P.L, P.y0 + r() * P.H, 0.025 + 0.06 * r() ** 3, r() < 0.8 ? '#dfe8ff' : '#ffe2a8', [0.4, 0, 0.5]);
  // cercles gradués d'une vieille carte du ciel
  for (const [f, y, R] of [[v.f, v.y, v.h * 1.9], [v.cr[0], v.cr[1], v.h * 2.4], [v.av[0], v.av[1], v.h * 2.2]]) {
    for (const k of [1, 0.93, 0.5]) P.trait((x) => x.arc(f, y, R * k, 0, 7), O_, OR, k === 1 ? 0.12 : 0.05);
    for (let i = 0; i < 48; i++) { const a = (i / 48) * PI2; ligne(P, [0.93, i % 4 ? 0.97 : 1].map((k) => [f + Math.cos(a) * R * k, y + Math.sin(a) * R * k]), O_, OR, 0.06); } // prettier-ignore
  }
  const des = (f, y, s, L, T) => { for (const [a, b] of T) ligne(P, [L[a], L[b]].map(([p, q]) => [f + p * s, y + q * s]), '#9fc0ff', [0.4, 0, 0.35], 0.1); L.forEach(([p, q], i) => { eclat(P, f + p * s, y + q * s, 0.5, 0.12, 4, '#ffffff', [0.3, 0, 0.9], i + 3); P.point(f + p * s, y + q * s, 0.2, '#fff6d8', [0.3, 0, 1]); }); }; // prettier-ignore
  des(v.f, v.y, v.h * 0.75, [[-1.7, 0.3], [-1, 0.75], [-0.35, 0.45], [0.2, 0], [0.5, -0.7], [1.5, -0.75], [1.35, 0.1]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]]); // prettier-ignore
  des(...v.cr, v.h * 0.9, [[-1.5, 0.9], [-0.7, -0.2], [0, 0.5], [0.8, -0.3], [1.5, 0.7]], [[0, 1], [1, 2], [2, 3], [3, 4]]);
  des(...v.av, v.h * 0.8, [[-2, 0], [-0.7, 0.1], [0.5, 0], [2.2, -0.1], [-0.6, 0.9], [-0.8, -0.9]], [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]]);
};

// ==================== épiques : l'image vit ====================
const flipper = (P) => {
  const v = VUE[P.id], r = rng(9); // prettier-ignore
  P.fond(P.deg([0, '#2a0f5e'], [0.5, '#101a5a'], [1, '#0a2f6a']), [0.12, 0.1, 0]);
  semis(P, 1.5, 44, (f, y, q) => P.point(f, y, 0.05 + 0.06 * q(), q() < 0.5 ? '#ff5fd0' : '#58e6ff', [0.2, 0, 0.35]));
  // rampes, couloirs et flèches
  for (const [o, c] of [[0, '#ff2f7d'], [0.45, '#ffffff'], [0.8, '#19d3ff']]) P.trait((x) => { x.moveTo(P.f0, v.bas + 0.4 + o); x.bezierCurveTo(-14, v.bas + 0.4 + o, -12, v.haut - 0.8 - o, -4, v.haut - 0.8 - o); x.lineTo(12, v.haut - 0.8 - o); x.bezierCurveTo(18, v.haut - 0.8 - o, 18, v.bas + 0.9 + o, 26, v.bas + 0.9 + o); x.lineTo(P.f1, v.bas + 0.9 + o); }, c, LAQUE, 0.24); // prettier-ignore
  for (let k = 0; k < 6; k++) P.forme((x) => P.poly(x, [[-26 + k * 1.7, 1], [-25 + k * 1.7, 2.2], [-26 + k * 1.7, 3.4], [-25.3 + k * 1.7, 3.4], [-24.3 + k * 1.7, 2.2], [-25.3 + k * 1.7, 1]]), k % 2 ? '#ffd83a' : '#ff8a2b', [0.2, 0, 0.8]); // prettier-ignore
  const plot = (f, y, R, c) => { P.point(f, y, R * 1.12, '#e8edf5', [0.15, 0.9, 0]); P.point(f, y, R, c, [0.2, 0, 1]); P.point(f, y, R * 0.74, '#fff7d8', [0.2, 0, 0.9]); P.point(f, y, R * 0.52, c, [0.2, 0, 1]); eclat(P, f, y, R * 0.34, R * 0.15, 5, '#ffffff', [0.2, 0, 0.9], 4); }; // prettier-ignore
  plot(v.f - 2.6, v.y + 0.2, 1.6, '#ff3b4e');
  plot(v.f + 1.8, v.y - 0.4, 1.6, '#ffb01f');
  plot(v.f + 6, v.y + 0.3, 1.45, '#2fd6ff');
  plot(v.cr[0] - 1, v.cr[1], 1.9, '#ff5fd0');
  plot(v.av[0] - 1, v.av[1], 1.35, '#ff3b4e');
  plot(1.6, -7, 1.2, '#2fd6ff');
  for (let f = P.f0; f < P.f1; f += 1.25) P.point(f, v.haut - 0.25, 0.24, r() < 0.5 ? '#fff2a8' : '#ffffff', [0.2, 0, 1]);
};
const neon = (P) => {
  const r = rng(35);
  // un mur de nuit, puis les tubes
  P.fond('#191326', [0.7, 0, 0]);
  for (let y = P.y0, j = 0; y < P.y1; y += 0.75, j++) for (let f = P.f0 - 2 + (j % 2) * 0.9; f < P.f1; f += 1.8) rect(P, f, y, 1.7, 0.66, ['#241a36', '#2a1f40', '#1f172f'][Math.floor(r() * 3)], [0.65, 0, 0]);
  const tube = (fn, c, w = 0.24) => { P.x.globalAlpha = 0.16; for (const k of [7, 4.6, 2.8]) P.trait(fn, c, [0.6, 0, 0.18], w * k); P.x.globalAlpha = 1; P.trait(fn, c, [0.2, 0, 1], w); P.trait(fn, '#ffffff', [0.2, 0, 1], w * 0.34); }; // prettier-ignore
  const R = '#ff3d9a', C = '#2fe9ff', J = '#ffc83a', V_ = '#7dff5a'; // prettier-ignore
  // palmier, soleil couchant, vagues, flèche
  tube((x) => { x.moveTo(-3.4, 3.2); x.quadraticCurveTo(-3.6, 5, -2.9, 6.4); }, J);
  tube((x) => { for (const [a, b] of [[-5, 5.7], [-4.6, 6.8], [-1.2, 6.9], [-0.9, 5.6]]) { x.moveTo(-2.9, 6.4); x.quadraticCurveTo((a - 2.9) / 2, 7.2, a, b); } }, V_); // prettier-ignore
  tube((x) => { x.arc(3.6, 4.2, 1.9, 0, Math.PI); x.closePath(); }, R);
  for (const y of [4.8, 5.35]) tube((x) => { x.moveTo(2.1, y); x.lineTo(5.1, y); }, J, 0.13); // prettier-ignore
  for (const [y, c] of [[3.6, C], [3.05, R]]) tube((x) => { for (let i = 0; i <= 40; i++) { const f = 1 + i * 0.36; i ? x.lineTo(f, y + 0.22 * Math.sin(f * 2.2)) : x.moveTo(f, y); } }, c, 0.16); // prettier-ignore
  tube((x) => { x.moveTo(8, 5.2); x.lineTo(14.6, 5.2); x.moveTo(13, 6.5); x.lineTo(14.9, 5.2); x.lineTo(13, 4); }, C);
  tube((x) => { x.moveTo(-2, -3.4); x.bezierCurveTo(-0.6, -2, 0.4, -4, -2.6, -6.4); x.bezierCurveTo(-5.4, -5.2, -3.6, -2.2, -2, -3.4); }, R);
  tube((x) => { x.moveTo(-4.6, -8); x.lineTo(-2, -8.6); x.lineTo(-4.8, -9.6); x.lineTo(-2.4, -10.4); }, C);
};
const forge = (P) => {
  const r = rng(14);
  P.fond('#2b2c31', [0.55, 0.6, 0]);
  // écailles de calamine laissées par le marteau
  for (let i = 0; i < P.L * 9; i++) { const f = P.f0 + r() * P.L, y = P.y0 + r() * P.H, s = 0.3 + 0.9 * r(); P.x.globalAlpha = 0.5; P.x.fillStyle = r() < 0.5 ? '#1b1c20' : '#3f4148'; P.x.beginPath(); P.x.ellipse(f, y, s, s * 0.7, r() * 3, 0, 7); P.x.fill(); P.x.globalAlpha = 1; } // prettier-ignore
  // le canal « lumière » dit où l'arme se trouve, de la crosse (0) à la bouche (1) : la chaleur part de l'avant
  const g = P.m.createLinearGradient(P.f0, 0, P.f1, 0);
  g.addColorStop(0, 'rgb(140,150,0)');
  g.addColorStop(1, 'rgb(140,150,255)');
  P.m.fillStyle = g;
  P.m.fillRect(P.f0 - 1, P.y0 - 1, P.L + 2, P.H + 2);
};
const encre = (P) => {
  const v = VUE[P.id], r = rng(5), E = (a) => { P.x.globalAlpha = a; }; // prettier-ignore
  P.fond('#f1e8d3', MAT);
  for (let i = 0; i < P.L * 10; i++) { const f = P.f0 + r() * P.L, y = P.y0 + r() * P.H, a = r() * 6; ligne(P, [[f, y], [f + Math.cos(a) * 0.6, y + Math.sin(a) * 0.3]], '#e0d2b4', MAT, 0.05); } // prettier-ignore
  // montagnes au lavis, de la plus claire à la plus sombre
  [['#cfc6b4', 0.62], ['#a39c90', 0.42], ['#5f5c58', 0.22]].forEach(([c, h], j) => { E(0.85); P.forme((x) => { x.moveTo(P.f0 - 1, P.y0 - 1); for (let f = P.f0 - 1; f <= P.f1 + 1; f += 0.5) x.lineTo(f, v.bas + (v.haut - v.bas) * h * (0.75 + 0.9 * Math.abs(Math.sin(f * 0.11 + j * 1.9)) * Math.abs(Math.sin(f * 0.047 + j))) + 0.25 * Math.sin(f * 1.7 + j)); x.lineTo(P.f1 + 1, P.y0 - 1); }, c, MAT); }); // prettier-ignore
  E(1);
  // une branche au pinceau, des oiseaux, le sceau
  const trait = (L, w) => L.slice(1).forEach((b, i) => ligne(P, [L[i], b], '#16151a', MAT, w * (1 - 0.75 * (i / L.length)) * (0.8 + 0.4 * r()))); // prettier-ignore
  trait(Array.from({ length: 24 }, (_, i) => [P.f0 + 3 + i * 1.15, v.cr[1] + 1 + 0.5 * Math.sin(i * 0.7) + i * 0.05]), 0.75);
  for (let k = 0; k < 7; k++) trait([[P.f0 + 5 + k * 3, v.cr[1] + 1.2], [P.f0 + 6 + k * 3, v.cr[1] + 2.2], [P.f0 + 7.4 + k * 3, v.cr[1] + 2.7]], 0.32); // prettier-ignore
  for (let k = 0; k < 6; k++) { const f = 14 + k * 3.1, y = v.av[1] + 1 + 0.5 * Math.sin(k * 2); trait([[f - 0.8, y + 0.4], [f, y], [f + 0.8, y + 0.45]], 0.2); } // prettier-ignore
  P.point(v.f + 1, v.y + 0.5, v.h * 0.6, '#c9241f', MAT);
  P.forme((x) => x.roundRect(v.f - v.h * 1.9, v.y - 0.4, 1.7, 1.7, 0.2), '#c9241f', MAT);
  for (const [a, b, c, d] of [[0.3, 0.3, 0.3, 1.4], [0.3, 1.4, 1.4, 1.4], [0.85, 0.3, 0.85, 1.4], [1.4, 0.3, 1.4, 0.95], [0.3, 0.3, 0.85, 0.3]]) ligne(P, [[v.f - v.h * 1.9 + a, v.y - 0.4 + b], [v.f - v.h * 1.9 + c, v.y - 0.4 + d]], '#f7e6d6', MAT, 0.14); // prettier-ignore
};

const HEX = `vec2 hs = vec2(1.0, 1.7320508), hp = cm * 0.46, ha = mod(hp, hs) - hs * 0.5, hb = mod(hp - hs * 0.5, hs) - hs * 0.5, hg = dot(ha, ha) < dot(hb, hb) ? ha : hb, hi = floor((hp - hg) * 2.0 + 0.5); float hd = 0.5 - max(dot(abs(hg), vec2(0.5, 0.8660254)), abs(hg.x));`;
export const LOT = [
  { n: 'Pastèque', r: 1, sub: '#1c7a3c', acc: '#d9f7b0', draw: pasteque },
  { n: 'Jean', r: 1, sub: '#22395f', acc: '#e0955a', use: 0.5, draw: jean },
  { n: 'Photocopie', r: 1, sub: '#3a3a3d', acc: '#f2d98a', draw: photocopie },
  { n: 'Agrumes', r: 1, arme: 0, sur: [2], sub: '#2f9440', acc: '#ffe45c', draw: agrumes },
  { n: 'Pop-corn', r: 1, arme: 0, sur: [3], sub: '#b3141f', acc: '#ffc629', draw: popcorn },
  { n: 'Cahier', r: 1, arme: 1, sur: [0, 2], teinte: '#e6ecff', acc: '#ff4a5a', use: 0.5, sens: (id) => [[VUE[id].f, 4.3]], draw: cahier },
  { n: 'Brique', r: 1, arme: 2, sur: [0, 0, 1], teinte: '#c9bdb4', acc: '#fff8ea', draw: brique },
  { n: 'Bambou', r: 1, arme: 3, sur: [0, 0, 0, 1], sub: '#5a4a1c', acc: '#e6f5a8', use: 0.5, draw: bambou },
  { n: 'Porcelaine', r: 2, teinte: '#ffffff', acc: '#e2ab45', use: 0, vernis: 1, draw: porcelaine },
  { n: 'Plan technique', r: 2, teinte: '#dfeaff', acc: '#ffe07a', use: 0.5, sens: (id) => { const v = VUE[id]; return [[v.f + v.h * 0.95, v.h], ...(id === 'pistolet' ? [] : [[v.av[0] + v.h * 1.9, v.h * 1.1]])]; }, draw: plan }, // prettier-ignore
  { n: 'Riso', r: 2, teinte: '#ffffff', acc: '#ff4fa3', use: 0.4, draw: riso },
  { n: 'Vinyle', r: 2, arme: 0, sur: [1], teinte: '#ffffff', acc: '#ff6a2b', use: 0.3, vernis: 0.9, sens: () => [[14.4, 2.35]], draw: vinyle },
  { n: 'Cassette', r: 2, arme: 1, sur: [0, 1], teinte: '#c4c8d0', acc: '#ff8a2b', use: 0.5, sens: (id) => [[VUE[id].av[0] - 2, 3.4]], draw: cassette },
  { n: 'Tartan', r: 2, arme: 2, sur: [0, 0, 0], teinte: '#d8d8d8', acc: '#ffd257', use: 0.4, draw: tartan },
  { n: 'Constellation', r: 2, arme: 3, sur: [0, 0, 0, 0], sub: '#0a1238', acc: '#e8c069', use: 0.3, vernis: 0.8, draw: constellation },
  {
    n: 'Kintsugi',
    r: 3,
    teinte: '#ffffff',
    acc: '#f0b84a',
    dark: ['#0e0d10', 0.2, 0.2],
    steel: ['#e9b75a', 0.2, 0.95],
    use: 0,
    vernis: 1,
    // céramique brisée puis recollée à l'or : une lueur court de fêlure en fêlure
    fx: `vec2 kp = cm * 0.17 + (vec2(bruit3(vec3(cm * 0.5, 2.0)), bruit3(vec3(cm * 0.5, 8.0))) - 0.5) * 0.45; vec4 kc = cellule(kp); float kl = 0.018 + 0.035 * bruit3(vec3(cm * 0.35, 5.0)), ko = 1.0 - smoothstep(kl, kl + 0.018, kc.z), kt = h21(kc.xy);
float kf = 1.0 - smoothstep(0.0, 0.02, abs(fract(kc.z * 9.0 + kt) - 0.5) * 0.12); vec3 kb = mix(vec3(0.012, 0.011, 0.016), vec3(0.045, 0.04, 0.052), kt) + 0.03 * step(0.9, h21(floor(cm * 5.0)));
diffuseColor.rgb = mix(kb, vec3(1.0, 0.62, 0.17), ko); leM = mix(0.05, 1.0, ko); leR = mix(0.12, 0.2, ko);
float kv = pow(0.5 + 0.5 * sin(cm.x * 0.16 + cm.y * 0.2 - uT * 1.5 + kt * 1.2), 6.0); leE += vec3(1.0, 0.55, 0.12) * ko * (0.1 + 1.3 * kv) + vec3(1.0, 0.45, 0.1) * (1.0 - smoothstep(0.0, 0.3, kc.z)) * kv * 0.12;`,
    draw: (P) => P.fond('#1a181d', LAQUE),
  },
  {
    n: 'Lampe à lave',
    r: 3,
    teinte: '#ffffff',
    acc: '#ffb23a',
    lueur: 0.6,
    dark: ['#1c0a33', 0.3, 0.3],
    steel: ['#d9b8ff', 0.14, 0.9],
    use: 0,
    vernis: 1,
    // des bulles de cire montent, se touchent et se séparent
    fx: `float ls = 0.0, lc = floor(cm.x / 4.2); for (int i = -1; i <= 1; i++) for (int j = 0; j < 4; j++) { float c = lc + float(i), h = h21(vec2(c, float(j) + 3.0)), h2 = h21(vec2(c + 7.0, float(j) + 11.0));
vec2 q = vec2((c + 0.2 + 0.6 * h2) * 4.2 + 0.5 * sin(uT * 0.5 + h * 20.0), mix(-15.0, 11.0, fract(h + uT * (0.022 + 0.03 * h2)))) - cm; q.y *= 0.82; float R = 0.9 + 1.3 * h2; ls += R * R / (dot(q, q) + 0.05); }
float lb = smoothstep(0.92, 1.08, ls); vec3 lf = mix(vec3(0.1, 0.012, 0.22), vec3(0.32, 0.02, 0.3), clamp(cm.y * 0.05 + 0.5, 0.0, 1.0)); vec3 lr = mix(vec3(1.0, 0.09, 0.2), vec3(1.0, 0.55, 0.06), smoothstep(1.0, 2.6, ls));
diffuseColor.rgb = mix(lf, lr, lb); leM = 0.0; leR = mix(0.08, 0.3, lb); leE += lr * lb * 0.5 + vec3(0.9, 0.12, 0.35) * smoothstep(0.35, 0.95, ls) * (1.0 - lb) * 0.35;`,
    draw: (P) => P.fond('#4a1050', LAQUE),
  },
  {
    n: 'Flipper',
    r: 3,
    arme: 1,
    sur: [0, 0],
    plus: 'flipper',
    teinte: '#ffffff',
    acc: '#ff3b4e',
    lueur: 0.8,
    dark: ['#120a30', 0.3, 0.3],
    steel: ['#f2f6ff', 0.08, 1],
    use: 0,
    vernis: 1,
    lum: 1.5,
    // les plots clignotent chacun leur tour, une bille chromée file de l'un à l'autre
    fx: `float fz = h21(floor(vec2(cm.x / 4.1, 1.0))), ft = floor(uT * 5.0 + fz * 9.0); leG *= 0.3 + 0.9 * step(0.45, h21(vec2(ft, fz * 50.0)));
float bt = uT * 0.55; vec2 bp = vec2(mix(-26.0, 40.0, abs(fract(bt * 0.37) * 2.0 - 1.0)), 4.7 + 1.9 * (abs(fract(bt * 1.9) * 2.0 - 1.0) * 2.0 - 1.0)), bq = (cm - bp) / 0.85; float bl = length(bq);
if (bl < 1.0) { vec3 bn = vec3(bq, sqrt(1.0 - bl * bl)); float re = bn.y * 0.5 + 0.5; diffuseColor.rgb = mix(vec3(0.05, 0.06, 0.12), vec3(0.95, 0.98, 1.0), smoothstep(0.42, 0.62, re)) + 0.6 * pow(max(0.0, dot(bn, normalize(vec3(-0.4, 0.6, 0.7)))), 18.0); leM = 0.6; leR = 0.08; leG = 0.25; } else leE += vec3(0.5, 0.8, 1.0) * exp(-(bl - 1.0) * 3.0) * 0.4;`,
    draw: flipper,
  },
  {
    n: 'Néon',
    r: 3,
    arme: 0,
    sur: [3],
    plus: 'neon',
    teinte: '#4a3a70',
    acc: '#ff3d9a',
    lueur: 1.7,
    dark: ['#120d1e', 0.45, 0.3],
    steel: ['#b9a8e6', 0.2, 0.9],
    use: 0.2,
    lum: 1.9,
    // l'enseigne grésille : un tube faiblit, se rallume
    fx: `float nz = floor((cm.x + 7.0) / 4.6) + 5.0 * step(cm.y, 0.0), nt = uT * 9.0, nb = h21(vec2(floor(uT * 0.7), nz)); float ng = nb > 0.72 ? 0.35 + 0.65 * step(0.4, h21(vec2(floor(nt), nz))) : 1.0; leG *= ng * (0.9 + 0.1 * sin(uT * 50.0)); diffuseColor.rgb *= mix(0.55, 1.0, ng);`,
    draw: neon,
  },
  {
    n: 'Égaliseur',
    r: 3,
    arme: 0,
    sur: [0],
    teinte: '#3a4350',
    acc: '#37ff9a',
    lueur: 0.9,
    dark: ['#0a0d12', 0.35, 0.4],
    steel: ['#cfd8e2', 0.15, 0.95],
    use: 0.2,
    vernis: 0.8,
    // des barres de lumière montent et descendent, un repère blanc retient leur sommet
    fx: `float ec = floor(cm.x / 0.95), eb = cm.y > 2.9 ? 3.1 : -12.0, eh = cm.y > 2.9 ? 4.2 : 14.6, ey = (cm.y - eb) / eh; float et = uT * 2.6;
float ea = 0.18 + 0.75 * bruit3(vec3(ec * 0.55, et, 1.0)) * (0.55 + 0.45 * pow(0.5 + 0.5 * sin(uT * 6.5), 4.0)), ep = 0.2 + 0.72 * bruit3(vec3(ec * 0.55, floor(et * 0.5), 4.0)); vec2 ef = vec2(fract(cm.x / 0.95), fract(cm.y / 0.3));
float eg = step(0.14, ef.x) * step(ef.x, 0.86) * step(0.22, ef.y) * step(ef.y, 0.88) * step(0.0, ey) * step(ey, 1.0); vec3 eq = mix(vec3(0.05, 1.0, 0.4), mix(vec3(1.0, 0.85, 0.05), vec3(1.0, 0.08, 0.12), smoothstep(0.6, 0.85, ey)), smoothstep(0.35, 0.6, ey));
float on = eg * step(ey, ea), pk = eg * step(abs(ey - ep), 0.045); diffuseColor.rgb = mix(vec3(0.012, 0.016, 0.024), eq * 0.1, eg); diffuseColor.rgb = mix(diffuseColor.rgb, eq, on); leM = 0.1; leR = 0.2; leE += eq * on * 0.85 + vec3(0.9) * pk;`,
    draw: (P) => P.fond('#0a0d12', LAQUE),
  },
  {
    n: 'Thermique',
    r: 3,
    arme: 3,
    sur: [0, 0, 0, 0],
    teinte: '#ffffff',
    acc: '#ffe25a',
    lueur: 0.5,
    dark: ['#140a34', 0.5, 0.1],
    steel: ['#ff9a3a', 0.3, 0.5],
    use: 0,
    // vue par une caméra à chaleur : le canon et la culasse brûlent, le reste refroidit
    fx: `float tn = bruit3(vec3(cm * vec2(0.13, 0.2), uT * 0.18)) * 0.6 + bruit3(vec3(cm * vec2(0.34, 0.5), uT * 0.3 + 4.0)) * 0.3; float th = tn * 0.75 + 0.42 * exp(-pow((cm.x - 4.0) / 9.0, 2.0)) + 0.4 * smoothstep(18.0, 58.0, cm.x) * (0.8 + 0.2 * sin(uT * 1.3)) - 0.12; th = clamp(th + (h21(floor(cm * 6.0) + floor(uT * 12.0)) - 0.5) * 0.05, 0.0, 1.0);
th = floor(th * 18.0) / 18.0; vec3 tc = th < 0.25 ? mix(vec3(0.004, 0.0, 0.06), vec3(0.12, 0.0, 0.42), th * 4.0) : th < 0.5 ? mix(vec3(0.12, 0.0, 0.42), vec3(0.8, 0.02, 0.28), th * 4.0 - 1.0) : th < 0.75 ? mix(vec3(0.8, 0.02, 0.28), vec3(1.0, 0.36, 0.01), th * 4.0 - 2.0) : mix(vec3(1.0, 0.36, 0.01), vec3(1.0, 0.95, 0.5), th * 4.0 - 3.0);
tc *= 0.86 + 0.14 * step(0.3, fract(cm.y * 3.2)); diffuseColor.rgb = tc; leM = 0.0; leR = 0.5; leE += tc * (0.12 + 0.55 * th);`,
    draw: (P) => P.fond('#7a1a5a', MAT),
  },
  {
    n: 'Forge',
    r: 4,
    leg: 'forge',
    vif: 0.62,
    teinte: '#c8c8d0',
    acc: '#ff8a2b',
    lueur: 1.1,
    dark: ['#17171a', 0.6, 0.6],
    steel: ['#7f8088', 0.34, 0.95],
    use: 0,
    /* L'acier chauffe depuis la bouche : d'abord les fissures, puis la surface, du rouge sombre au jaune. uV suit les éliminations. */
    fx: `float po = leG; leG = 0.0; float gr = bruit3(vec3(cm * 0.6, 1.0)), vg = bruit3(vec3(cm * vec2(0.2, 0.32), uT * 0.35)), ch = clamp((po - 1.02 + uV * (1.6 - 0.52 * uV)) * 1.9 + (vg - 0.5) * 0.4 + (gr - 0.5) * 0.25, 0.0, 1.0);
vec4 fc = cellule(cm * vec2(0.34, 0.44) + (gr - 0.5) * 0.5); float fi = (1.0 - smoothstep(0.02, 0.09, fc.z)) * smoothstep(0.0, 0.25, ch + 0.12 * uV); float cc = clamp(ch * (0.72 + 0.4 * vg) + fi * 0.45, 0.0, 1.0);
vec3 ro = cc < 0.4 ? mix(vec3(0.0), vec3(0.75, 0.035, 0.0), cc * 2.5) : cc < 0.75 ? mix(vec3(0.75, 0.035, 0.0), vec3(1.0, 0.24, 0.01), (cc - 0.4) / 0.35) : mix(vec3(1.0, 0.24, 0.01), vec3(1.0, 0.68, 0.2), (cc - 0.75) * 4.0);
float cr = 1.0 - smoothstep(0.35, 0.75, bruit3(vec3(cm * 1.5, 3.0)) + ch * 0.35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.012, 0.01), ch * 0.75); leM *= 1.0 - 0.7 * ch; leR = mix(leR, 0.75, ch); leE += ro * (0.35 + 0.9 * cc) * (1.0 - 0.72 * cr * (1.0 - fi)) * step(0.01, cc);`,
    normale: `{ float da = bruit3(vec3(vCm * 0.75, 6.0)), dx = bruit3(vec3((vCm + vec2(0.25, 0.0)) * 0.75, 6.0)) - da, dy = bruit3(vec3((vCm + vec2(0.0, 0.25)) * 0.75, 6.0)) - da; normal = normalize(normal + vec3(dx, dy, 0.0) * 1.3); }`,
    draw: forge,
  },
  {
    n: 'Ruche',
    r: 4,
    leg: 'ruche',
    arme: 2,
    sur: [0, 0, 1],
    vif: 0.62,
    teinte: '#ffffff',
    acc: '#ffb21f',
    lueur: 0.35,
    dark: ['#3a2108', 0.55, 0.1],
    steel: ['#f0b13c', 0.22, 0.8],
    use: 0,
    vernis: 1,
    // des alvéoles de cire ; le miel les remplit une à une à mesure des éliminations
    fx: `${HEX} float hh = h21(hi + 3.7), pl = clamp((0.1 + uV * 0.95 - hh) * 7.0, 0.0, 1.0), mu = 1.0 - smoothstep(0.045, 0.085, hd); float ni = smoothstep(-0.55, -0.45, pl * 1.15 - 0.6 - hg.y - 0.03 * sin(hg.x * 9.0 + uT * 1.5));
vec3 creux = mix(vec3(0.05, 0.02, 0.004), vec3(0.22, 0.09, 0.012), smoothstep(0.45, 0.05, hd)), miel = mix(vec3(0.95, 0.42, 0.02), vec3(0.75, 0.22, 0.004), smoothstep(-0.4, 0.45, -hg.y) ) * (0.8 + 0.4 * hh); ni *= step(0.02, pl);
float re = smoothstep(0.17, 0.1, length(hg - vec2(-0.16, 0.2))) * ni; diffuseColor.rgb = mix(mix(creux, miel, ni), vec3(0.93, 0.6, 0.16), mu); leM = 0.0; leR = mix(mix(0.8, 0.06, ni), 0.5, mu); float ba = 0.6 + 0.4 * sin(uT * 1.8 + hh * 30.0); leE += vec3(1.0, 0.42, 0.03) * ni * (1.0 - mu) * 0.32 * ba + vec3(1.0, 0.85, 0.55) * re * 0.35;`,
    normale: `{ vec2 cm = vCm; ${HEX} float bo = smoothstep(0.03, 0.09, hd) * (1.0 - smoothstep(0.09, 0.2, hd)); normal = normalize(normal - vec3(normalize(hg + 1e-4) * bo * 0.75, 0.0)); }`,
    draw: (P) => P.fond('#e8a02c', LAQUE),
  },
  {
    n: 'Encre vivante',
    r: 4,
    leg: 'encre',
    arme: 3,
    sur: [0, 0, 0, 1],
    vif: 0.5,
    teinte: '#ffffff',
    acc: '#c9241f',
    dark: ['#141318', 0.25, 0.1],
    steel: ['#2a2830', 0.16, 0.6],
    use: 0,
    vernis: 0.25,
    // l'encre boit le papier ; là où elle passe, le paysage reparaît en négatif
    fx: `vec2 ew = vec2(bruit3(vec3(cm * 0.22, uT * 0.12)), bruit3(vec3(cm * 0.22, uT * 0.12 + 9.0))) - 0.5; float e1 = bruit3(vec3(cm * vec2(0.12, 0.19) + ew * 1.1, uT * 0.05)), e2 = bruit3(vec3(cm * 0.75 + ew * 2.0, uT * 0.15)); float ei = e1 * 0.78 + e2 * 0.22, es = mix(0.2, 0.78, uV);
float en = 1.0 - smoothstep(es - 0.012, es + 0.012, ei), au = (1.0 - smoothstep(es, es + 0.1, ei)) * (1.0 - en); float gris = dot(diffuseColor.rgb, vec3(0.33)), rg = smoothstep(0.15, 0.35, diffuseColor.r - diffuseColor.g);
vec3 nu_ = mix(vec3(0.006, 0.006, 0.011), vec3(0.78, 0.74, 0.66), smoothstep(0.5, 0.0, gris) * 0.55); nu_ = mix(nu_, vec3(0.9, 0.05, 0.03), rg); diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.55 * au), nu_, en); leR = mix(leR, 0.07, en); leE += vec3(0.8, 0.03, 0.015) * rg * en * 0.35 + vec3(0.2, 0.25, 0.42) * en * pow(max(0.0, 1.0 - abs(dot(nv, vv))), 3.0);`,
    draw: encre,
  },
];

// ---------- pièces ajoutées aux modèles : ni la bouche, ni la visée, ni les prises de main ----------
const deux = (x, fn) => [-1, 1].forEach((s) => fn(s * x, s));
export const PLUS_LOT = {
  // trois champignons de flipper sur chaque flanc, une paire de batteurs à la crosse
  flipper(K) {
    K.in('fixe');
    for (const [f, y, r] of [[-0.6, 4.7, 1.25], [3.8, 4.1, 1.25]]) deux(1.95, (x, s) => { K.pin('steel', r, f, y, 0.5, { x: x + s * 0.12 }); K.pin('acc', r * 0.78, f, y, 0.4, { x: x + s * 0.45 }); K.pin('steel', r * 0.3, f, y, 0.3, { x: x + s * 0.7 }); }); // prettier-ignore
  },
  // un vrai tube court le long de la carcasse, sous la glissière
  neon(K) {
    K.in('fixe');
    deux(1.5, (x) => K.ex('acc', [[1.2, 2.2], [15.6, 2.2], [15.9, 2.35], [15.6, 2.5], [1.2, 2.5], [0.9, 2.35]], 0.28, { x, bev: 0.1 }));
  },
  // un évent d'acier rouge autour du canon et des ailettes sur le dessus du garde-main
  forge(K, id) {
    K.in('fixe');
    const [f, y, x, n] = { pistolet: [8.4, 2.9, 1.42, 5], fusil: [18, 3, 1.9, 7], pompe: [16, 2.6, 2, 6], sniper: [17, 0.6, 2, 7] }[id];
    for (let i = 0; i < n; i++) deux(x, (q) => K.ex('acc', [[f + i * 1.5, y], [f + 0.55 + i * 1.5, y], [f + 1 + i * 1.5, y + 1.3], [f + 0.45 + i * 1.5, y + 1.3]], 0.2, { x: q, bev: 0.05 })); // prettier-ignore
  },
  // des alvéoles en relief débordent de la crosse et du boîtier, une goutte de miel pend dessous
  ruche(K) {
    K.in('fixe');
    const hexa = (f, y, r) => Array.from({ length: 6 }, (_, i) => [f + r * Math.cos((i / 6) * PI2 + 0.52), y + r * Math.sin((i / 6) * PI2 + 0.52)]);
    for (const [f, y, w] of [[-10.5, 4.6, 0.7], [-12.6, 3.4, 1], [-10.5, 2.2, 0.8], [-14.7, 4.6, 0.6], [14, 4, 0.7], [16.1, 2.8, 0.9], [18.2, 4, 0.6]]) deux(1.75, (x) => { K.ex('steel', hexa(f, y, 1.16), w, { x, bev: 0.1, holes: [hexa(f, y, 0.82).reverse()] }); K.ex('acc', hexa(f, y, 0.84), w * 0.62, { x, bev: 0.08 }); }); // prettier-ignore
    for (const [f, y, r] of [[14.6, -0.4, 0.34], [17, -0.9, 0.42], [-12, 0.2, 0.4]]) { K.ball('acc', r, f, y, 0); K.ex('acc', [[f - r * 0.5, y + 1.8], [f + r * 0.5, y + 1.8], [f + r * 0.8, y], [f - r * 0.8, y]], r * 1.3, { bev: 0.12 }); } // prettier-ignore
  },
  // un pinceau de calligraphe attaché le long du fût, son cordon rouge
  encre(K) {
    K.in('fixe');
    K.la('gold', [[-20, 0.2], [-19.6, 0.42], [-9.5, 0.42], [-9.2, 0.5]], 3.2, { x: 2.15, n: 14 });
    K.la('dark', [[-9.2, 0.5], [-8.2, 0.62], [-7, 0.5], [-5.6, 0.16], [-5.2, 0]], 3.2, { x: 2.15, n: 14 });
    for (const f of [-18.4, -12]) K.la('acc', [[f, 0.4], [f + 0.1, 0.56], [f + 0.7, 0.56], [f + 0.8, 0.4]], 3.2, { x: 2.15, n: 14 });
    K.ball('acc', 0.42, -20.3, 3.2, 2.15);
  },
};
