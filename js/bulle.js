/* Le terrain du ring, dans la bulle au-dessus du hub : tiré au sort à chaque duel et taillé pour les armes imposées.
   Le meneur n'envoie qu'une graine et le numéro du tirage ; chacun fabrique le même terrain. Rien ici ne dépend donc du navigateur :
   entiers sur 32 bits, quatre opérations et racine carrée, jamais Math.random, Math.hypot ni Math.sin.
   Tout est posé deux fois, par demi-tour autour du centre : les deux joueurs ont exactement le même terrain. */
export const BULLE = {
  y: 14, // hauteur du plancher de verre
  haut: 9, // sommet de la bulle au-dessus du plancher
  bas: 2.6, // creux sous le plancher
  bord: 1.2, // couloir toujours libre le long de la paroi
  large: 2.2, // de l'intérieur, la paroi opaque est un peu plus loin que le bord, pour laisser reculer la caméra
  dome: 14, // et plus haute
  passe: 1.15, // le plus petit passage entre deux obstacles
};
/* Un profil par genre d'arme. hx, hz : demi-largeur et demi-longueur ; n : pièces par moitié ; vu : part du terrain que l'on voit
   d'un point au hasard, de quoi régler les lignes de tir ; m : ce qu'on y pose, avec ses chances ; c : pièces possibles au centre. */
const PROFILS = {
  // de près : ouvert, des piliers à contourner
  lame: { n1: 'à découvert', hx: 7.6, hz: 8.6, n: [2, 4], vu: [0.6, 0.85], m: { colonne: 5, muret: 3, caisse: 2 }, c: ['colonne', 'dalle'] },
  // couloirs serrés, on se surprend au coin
  pompe: { n1: 'en couloirs', hx: 9, hz: 10.4, n: [6, 8], vu: [0.26, 0.46], m: { mur: 6, angle: 4, colonne: 2, portique: 2, caisse: 1 }, c: ['croix', 'bloc'] },
  // un peu de tout, à distance moyenne
  pistolet: { n1: 'mixte', hx: 9.2, hz: 11.4, n: [5, 7], vu: [0.38, 0.6], m: { mur: 3, colonne: 3, muret: 4, caisse: 2, portique: 2, angle: 1 }, c: ['bloc', 'croix', 'dalle'] },
  // plus long, des appuis à mi-hauteur et des hauteurs à prendre
  fusil: { n1: 'à étages', hx: 10.8, hz: 14.4, n: [6, 9], vu: [0.4, 0.62], m: { muret: 5, caisse: 3, mur: 3, etage: 4, colonne: 2, course: 1 }, c: ['bloc', 'etage', 'croix'] },
  // de longues lignes, coupées juste assez pour traverser
  sniper: { n1: 'en longueur', hx: 10.4, hz: 18, n: [6, 9], vu: [0.46, 0.7], m: { muret: 5, colonne: 5, etage: 3, caisse: 2, course: 1 }, c: ['bloc', 'colonne'] },
};
// T : le tirage (armes.js). Avec une lame en plus, on resserre : il faut pouvoir venir au contact.
export function profil(T) {
  const k = T.long === 1 ? 'fusil' : T.long === 2 ? 'pompe' : T.long === 3 ? 'sniper' : T.pist ? 'pistolet' : 'lame',
    p = PROFILS[k];
  if (!T.lame || k === 'lame') return { k, ...p };
  return { k, ...p, hz: p.hz - 3, vu: [p.vu[0] - 0.06, p.vu[1] - 0.06] };
}
const r1 = (v) => Math.round(v * 10) / 10;
// suite de nombres tirés d'une graine (mulberry32)
export function suite(g) {
  let a = g | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* Les pièces, autour de (0, 0), hauteurs comptées du plancher : [x1, x2, z1, z2, y1, y2, matière, couleur].
   matière : les noms de level.js, qui disent ce qu'on peut en faire (enjamber, courir au mur, grimper). */
const PIECES = {
  mur: (h) => [[h(1.2, 2.2), 0.25, 0, h(2.4, 3), 'high', 'mur']],
  colonne: (h) => { const a = h(0.5, 0.8); return [[a, a, 0, h(2.4, 3.2), 'high', 'mur']]; }, // prettier-ignore
  muret: (h) => [[h(0.9, 1.8), 0.25, 0, 1.1, 'low', 'accent']],
  caisse: (h) => [[h(0.6, 0.9), h(0.6, 0.9), 0, 1.2, 'low', 'bois']],
  course: (h) => [[h(2.4, 3), 0.3, 0, 4.4, 'run', 'run']],
  bloc: (h) => [[h(0.8, 1.4), 0.5, 0, 2.6, 'high', 'accent']],
};
const boite = (x, z, a, b, y1, y2, t, c) => ({ x1: x - a, x2: x + a, z1: z - b, z2: z + b, y1, y2, t, c }),
  tourne = (b) => ({ ...b, x1: b.z1, x2: b.z2, z1: b.x1, z2: b.x2 }), // quart de tour, à un miroir près
  demi = (b) => ({ ...b, x1: -b.x2, x2: -b.x1, z1: -b.z2, z2: -b.z1 });
function piece(n, h, r) {
  let L;
  if (n === 'angle') {
    const a = h(1, 1.7),
      b = h(0.8, 1.4),
      y = h(2.4, 2.9),
      s = r() < 0.5 ? 1 : -1;
    L = [boite(0, -b, a, 0.25, 0, y, 'high', 'mur'), boite(s * (a - 0.25), 0.25, 0.25, b, 0, y, 'high', 'accent')];
  } else if (n === 'portique') {
    // une poutre à hauteur de buste entre deux poteaux : on glisse dessous, on passe par-dessus
    const a = h(1.3, 1.8);
    L = [boite(0, 0, a - 0.5, 0.3, 1.2, 2.3, 'beam', 'beam'), ...[-1, 1].map((s) => boite(s * (a - 0.25), 0, 0.25, 0.4, 0, 2.6, 'high', 'mur'))];
  } else if (n === 'etage') {
    // une hauteur à prendre, avec de quoi s'y cacher ; une caisse contre un côté sert de marche
    const a = h(1.4, 2),
      b = h(1.2, 1.7),
      y = h(1.9, 2.5),
      s = r() < 0.5 ? 1 : -1;
    L = [boite(0, 0, a, b, 0, y, 'plat', 'etage'), boite(-s * (a - 0.7), b - 0.2, 0.7, 0.2, y, y + 1, 'low', 'accent'), boite(s * (a + 0.6), 0, 0.6, 0.7, 0, r1(y / 2), 'low', 'bois')];
  } else L = PIECES[n](h).map((q) => boite(0, 0, ...q));
  return r() < 0.5 ? L.map(tourne) : L;
}
// au centre, la pièce est sa propre image : le demi-tour ne change rien
function centre(n, h, r) {
  let L;
  if (n === 'croix') {
    const y = h(2.4, 2.8),
      b = h(0.9, 1.3),
      bras = boite(0, 0, 0.25, 0, 0, y, 'high', 'accent');
    L = [boite(0, 0, h(1.2, 1.9), 0.25, 0, y, 'high', 'mur'), { ...bras, z1: 0.25, z2: b }, { ...bras, z1: -b, z2: -0.25 }];
  } else if (n === 'dalle') L = [boite(0, 0, h(1.2, 1.8), h(1.2, 1.8), 0, 0.45, 'plat', 'etage'), boite(0, 0, 0.6, 0.6, 0.45, 2.6, 'high', 'mur')];
  else if (n === 'etage') L = [boite(0, 0, h(1.8, 2.4), h(1.4, 1.8), 0, 2.2, 'plat', 'etage'), boite(0, 0, 0.8, 0.2, 2.2, 3.2, 'low', 'accent')];
  else L = PIECES[n](h).map((q) => boite(0, 0, ...q));
  return n !== 'bloc' && n !== 'croix' && r() < 0.5 ? L.map(tourne) : L; // le bloc et la croix restent en travers : ils cachent les départs
}
// la boîte est-elle dans l'ovale du plancher, à d mètres du bord ?
const dansOvale = (b, hx, hz, d) => {
  const x = Math.max(Math.abs(b.x1), Math.abs(b.x2)) / (hx - d),
    z = Math.max(Math.abs(b.z1), Math.abs(b.z2)) / (hz - d);
  return x * x + z * z <= 1;
};
const loin = (a, b, d) => a.x1 >= b.x2 + d || b.x1 >= a.x2 + d || a.z1 >= b.z2 + d || b.z1 >= a.z2 + d;
// voit-on (x, z) depuis (u, v), les yeux à y mètres ?
export function voit(L, u, v, x, z, y = 1.6) {
  const dx = x - u,
    dz = z - v;
  for (const b of L) {
    if (b.y1 >= y || b.y2 <= y) continue;
    let a = 0,
      c = 1;
    for (const [o, d, p, q] of [[u, dx, b.x1, b.x2], [v, dz, b.z1, b.z2]]) {
      if (d === 0) {
        if (o <= p || o >= q) a = 2;
        continue;
      }
      const s = (p - o) / d,
        t = (q - o) / d;
      a = Math.max(a, Math.min(s, t));
      c = Math.min(c, Math.max(s, t));
    } // prettier-ignore
    if (a < c) return false;
  }
  return true;
}
// part des couples de points libres qui se voient
export function ouverture(L, hx, hz) {
  const S = [];
  for (let x = -hx + 1.4; x < hx; x += 2.6)
    for (let z = -hz + 1.4; z < hz; z += 2.6) {
      const p = { x1: x - 0.3, x2: x + 0.3, z1: z - 0.3, z2: z + 0.3 };
      if (dansOvale(p, hx, hz, 0.4) && L.every((b) => loin(p, b, 0) || b.y1 > 1)) S.push([x, z]);
    }
  let n = 0,
    v = 0;
  for (let i = 0; i < S.length; i++)
    for (let j = 0; j < i; j++) {
      n++;
      if (voit(L, S[i][0], S[i][1], S[j][0], S[j][1])) v++;
    }
  return n ? v / n : 1;
}
const TEINTES = [
  ['gParcours', 'toitB'],
  ['gStand', 'kiosque'],
  ['gArene', 'toitB'],
  ['gAtelier', 'pale'],
  ['risque', 'kiosque'],
  ['low', 'toitC'],
];
function essai(P, r) {
  const h = (a, b) => r1(a + (b - a) * r()),
    L = centre(P.c[Math.floor(r() * P.c.length)], h, r),
    sz = r1(P.hz - 1.9),
    departs = [boite(0, sz, 1.5, 1.5), boite(0, -sz, 1.5, 1.5)],
    veut = P.n[0] + Math.floor(r() * (P.n[1] - P.n[0] + 1)),
    noms = Object.keys(P.m),
    total = noms.reduce((s, k) => s + P.m[k], 0);
  for (let mis = 0, k = 0; mis < veut && k < 90; k++) {
    let t = r() * total,
      n = noms[0];
    for (const q of noms) if ((t -= P.m[q]) < 0) { n = q; break; } // prettier-ignore
    const x = h(-P.hx, P.hx),
      z = h(0, P.hz),
      M = piece(n, h, r).map((b) => ({ ...b, x1: r1(b.x1 + x), x2: r1(b.x2 + x), z1: r1(b.z1 + z), z2: r1(b.z2 + z) })),
      D = M.map(demi);
    if (!M.every((b) => dansOvale(b, P.hx, P.hz, BULLE.bord) && departs.every((d) => loin(b, d, 0.3)) && L.every((q) => loin(b, q, BULLE.passe)) && D.every((q) => loin(b, q, BULLE.passe)))) continue;
    L.push(...M, ...D);
    mis++;
  }
  return { L, sz };
}
/* Rend { L : boîtes posées à leur hauteur, hx, hz, places, n : nom, vu }. On garde le premier essai dont les lignes de tir conviennent
   aux armes et où les deux départs ne se voient pas ; à défaut, le plus proche. */
const garde = new Map();
export function terrain(g, T) {
  const cle = g + ':' + T.long + T.pist + T.lame;
  if (garde.has(cle)) return garde.get(cle);
  const P = profil(T),
    r = suite(g),
    [accent, etage] = TEINTES[Math.floor(r() * TEINTES.length)],
    teinte = { accent, etage };
  let bon = null;
  for (let k = 0; k < 40; k++) {
    const { L, sz } = essai(P, r),
      vu = ouverture(L, P.hx, P.hz),
      ecart = Math.max(0, P.vu[0] - vu, vu - P.vu[1]) + (voit(L, 0, sz, 0, -sz) ? 1 : 0);
    if (!bon || ecart < bon.ecart) bon = { L, sz, vu, ecart };
    if (!ecart) break;
  }
  const o = {
    L: bon.L.map((b) => ({ ...b, y1: b.y1 + BULLE.y, y2: b.y2 + BULLE.y, c: teinte[b.c] || b.c, bulle: true })),
    hx: P.hx,
    hz: P.hz,
    vu: bon.vu,
    ecart: bon.ecart,
    places: [[0, BULLE.y, bon.sz, 0], [0, BULLE.y, -bon.sz, Math.PI]],
    n: 'Terrain ' + P.n1 + ' n° ' + (1 + ((g >>> 0) % 9999)),
  }; // prettier-ignore
  // le plancher : on ne voit que l'ovale, la paroi empêche d'en sortir
  o.L.push({ x1: -P.hx, x2: P.hx, z1: -P.hz, z2: P.hz, y1: BULLE.y - 0.4, y2: BULLE.y, t: 'verre', bulle: true });
  if (garde.size > 8) garde.clear();
  garde.set(cle, o);
  return o;
}
/* Distance de o jusqu'à la paroi vue de l'intérieur, dans la direction d (unitaire) : la caméra d'un duelliste ne passe pas au travers. */
export function voute(T, o, d) {
  const q = [T.hx + BULLE.large, BULLE.dome, T.hz + BULLE.large],
    u = [o.x / q[0], (o.y - BULLE.y) / q[1], o.z / q[2]],
    v = [d.x / q[0], d.y / q[1], d.z / q[2]],
    p = (m, n) => m[0] * n[0] + m[1] * n[1] + m[2] * n[2],
    a = p(v, v),
    b = p(u, v),
    c = p(u, u) - 1;
  return c >= 0 ? 0 : (Math.sqrt(b * b - a * c) - b) / a;
}
/* La paroi : ramène p dans l'ovale, à m mètres du bord, et retire à la vitesse ce qui l'en fait sortir. Rend vrai si elle a servi. */
export function paroi(o, p, v, m = 0.4) {
  const a = o.hx - m,
    b = o.hz - m,
    s = (p.x / a) * (p.x / a) + (p.z / b) * (p.z / b);
  if (s <= 1) return false;
  const k = 1 / Math.sqrt(s);
  p.x *= k;
  p.z *= k;
  let nx = p.x / (a * a),
    nz = p.z / (b * b);
  const l = Math.sqrt(nx * nx + nz * nz) || 1,
    d = (v.x * nx + v.z * nz) / l;
  if (d > 0) ((v.x -= (d * nx) / l), (v.z -= (d * nz) / l));
  return true;
}
