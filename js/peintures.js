/* Peintures des finitions communes, rares et épiques. On dessine en centimètres : f vers l'avant, y vers le haut (voir skins.js).
   Communes et rares : une image fixe, posée sur l'arme et non répétée. Épiques : l'image vit, et l'arme a son propre modèle (modeles.js).
   Tout est dessiné ici, rien n'est repris d'un autre jeu. */
const PI2 = Math.PI * 2,
  rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647,
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  mix = (a, b, k) => a + (b - a) * k,
  MAT = [0.7, 0, 0],
  SATIN = [0.42, 0.04, 0],
  LAQUE = [0.18, 0.04, 0],
  OR = [0.2, 1, 0],
  LUIT = [0.3, 0, 1];
/* Où l'œil se pose sur chaque arme : centre du grand aplat, demi-hauteur visible, puis la crosse et l'avant. */
export const VUE = {
  pistolet: { f: 7, y: 5.2, h: 2, cr: [-3.4, -8], av: [15.5, 4.6], bas: 3.2, haut: 7.3 },
  fusil: { f: 2, y: 4.5, h: 2.6, cr: [-20, 2.6], av: [26, 4.7], bas: 1.4, haut: 7.8 },
  pompe: { f: 3, y: 3.6, h: 3.1, cr: [-19, 2], av: [29, 3.6], bas: 0.4, haut: 7.8 },
  sniper: { f: -1.4, y: 2, h: 2, cr: [-22, 1.6], av: [32, 1.8], bas: -1.8, haut: 4.4 },
};
export const biais = (P, a, b, k = 0.35) => (x) => P.poly(x, [[a + k * (P.y0 - 3), P.y0 - 1], [b + k * (P.y0 - 3), P.y0 - 1], [b + k * (P.y1 - 1), P.y1 + 1], [a + k * (P.y1 - 1), P.y1 + 1]]); // bande en biais, centrée vers y = 2
// repère local : centre, angle, échelle, sur les deux toiles à la fois
export const pose = (P, f, y, a, s, cb) => {
  for (const x of [P.x, P.m]) (x.save(), x.translate(f, y), x.rotate(a), x.scale(s, s)); // prettier-ignore
  cb();
  for (const x of [P.x, P.m]) x.restore();
};
export const croix = (P, f, y, s, c, w = 0.16) => P.trait((x) => { x.moveTo(f - s, y); x.lineTo(f + s, y); x.moveTo(f, y - s); x.lineTo(f, y + s); }, c, MAT, w); // prettier-ignore
// texte droit sur le flanc droit ; le flanc gauche est retourné dans la matière (voir « sens »)
export const mot = (P, t, f, y, h, c, m = LAQUE, o = {}) => {
  pose(P, f, y, o.a || 0, 1, () => {
    for (const [q, s] of [[P.x, c], [P.m, `rgb(${m.map((v) => Math.round(v * 255)).join()})`]]) {
      q.save();
      q.scale(h / 100, -h / 100);
      q.font = `${o.i ? 'italic ' : ''}900 138px Inter, "Arial Black", system-ui, sans-serif`;
      q.textAlign = 'center';
      q.textBaseline = 'alphabetic';
      if (o.trait) ((q.lineWidth = o.trait), (q.lineJoin = 'round'), (q.strokeStyle = q === P.x ? o.ct || '#111' : s), q.strokeText(t, 0, 50)); // prettier-ignore
      q.fillStyle = s;
      q.fillText(t, 0, 50, o.max ? (o.max * 100) / h : undefined);
      q.restore();
    }
  });
};
export const eclat = (P, f, y, R, r, n, c, t = LAQUE, g = 5) => { const q = rng(g), A = Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * Math.PI, k = i % 2 ? r : R * (0.82 + 0.36 * q()); return [f + Math.cos(a) * k * 1.25, y + Math.sin(a) * k]; }); P.forme((x) => P.poly(x, A), c, t); }; // prettier-ignore
export const fleur = (P, f, y, s, a, c, coeur, n = 5, t = SATIN) => {
  // tous les pétales en un seul tracé : le repère tourne entre deux
  pose(P, f, y, a, s, () => P.forme((x) => { for (let i = 0; i < n; i++) { x.moveTo(0, 0); x.bezierCurveTo(0.45, -0.75, 1.15, -0.55, 0.92, -0.06); x.lineTo(1.0, 0); x.lineTo(0.92, 0.06); x.bezierCurveTo(1.15, 0.55, 0.45, 0.75, 0, 0); x.rotate(PI2 / n); } }, c, t)); // prettier-ignore
  P.point(f, y, s * 0.2, coeur, t);
};

/* ---------- communes : deux ou trois couleurs, un seul dessin fort ---------- */
const menthe = (P) => {
  const v = VUE[P.id];
  P.fond('#a5f0dc', MAT);
  P.forme(biais(P, P.f0 - 9, v.f - v.h * 1.6), '#2aa795', SATIN);
  P.forme(biais(P, v.f - v.h * 1.6 + 0.5, v.f - v.h * 1.6 + 0.8), '#ffffff', LAQUE);
  // une onde ronde, cadrée sur le boîtier
  for (const [r, c] of [[2.3, '#2aa795'], [1.95, '#ffffff'], [1.6, '#a5f0dc'], [1.25, '#0d4a5e'], [0.8, '#a5f0dc'], [0.42, '#ffffff']]) P.point(v.f + v.h * 0.9, v.y, r * v.h * 0.75, c, SATIN); // prettier-ignore
  for (const [f, y] of [v.cr, v.av]) for (const r of [1.5, 1.05]) P.trait((x) => x.arc(f, y, r * v.h * 0.62, 0, PI2), '#ffffff', LAQUE, 0.22); // prettier-ignore
};
const lilas = (P) => {
  P.fond('#c9b8ff', MAT);
  const v = VUE[P.id],
    r = rng(12);
  P.forme(biais(P, v.f + v.h * 2.4, P.f1 + 9, -0.35), '#7454dc', SATIN);
  P.forme(biais(P, v.f + v.h * 2.4 - 0.75, v.f + v.h * 2.4 - 0.4, -0.35), '#fff4ff', LAQUE);
  // grappes de quatre pétales, plus serrées vers l'arrière
  for (let f = P.f0, i = 0; f < P.f1; f += 1.9, i++) for (let y = P.y0 + (i % 2) * 1.05; y < P.y1; y += 2.1) if (r() < 0.86) fleur(P, f + r() * 0.5, y + r() * 0.5, 0.55 + r() * 0.42, r() * 1.5, f > v.f + v.h * 2.4 ? '#9b80ee' : i % 3 ? '#fff4ff' : '#9d7ff2', '#ffd76a', 4); // prettier-ignore
};
const ardoise = (P) => {
  // des feuillets de pierre, cassés net
  const C = ['#5b6b7c', '#485665', '#6a7b8c', '#37424e', '#2a333d', '#505e6e'],
    r = rng(8);
  P.fond(C[4], MAT);
  for (let k = 0; k < P.H / 0.95; k++) {
    const y = P.y1 - k * 0.95,
      L = [[P.f0 - 1, y]];
    for (let f = P.f0; f < P.f1 + 6; ) { const d = 1.4 + r() * 5, h = (r() - 0.5) * 1.5; L.push([f + d, L.at(-1)[1] * 0.5 + (y + h) * 0.5]); f += d; } // prettier-ignore
    P.forme((x) => P.poly(x, [...L, [P.f1 + 8, P.y0 - 1], [P.f0 - 1, P.y0 - 1]]), C[k % 6], [0.55 + (k % 3) * 0.12, 0.08, 0]);
    if (k % 4 === 2) P.trait((x) => L.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))), '#ff7a3c', LAQUE, 0.24);
    else P.trait((x) => L.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))), 'rgba(255,255,255,.16)', [0.5, 0.05, 0], 0.09);
  }
};
const tranche = (P, f, y, R, a, demi = false) => pose(P, f, y, a, R, () => {
  const T = demi ? Math.PI : PI2, N = demi ? 5 : 9; // prettier-ignore
  P.forme((x) => { x.arc(0, 0, 1, 0, T); }, '#b8cf12', SATIN); // prettier-ignore
  P.forme((x) => { x.arc(0, 0, 0.9, 0, T); }, '#fffbe0', SATIN); // prettier-ignore
  for (let i = 0; i < N; i++) { const a0 = ((i + 0.07) / N) * T, a1 = ((i + 0.93) / N) * T, m = (a0 + a1) / 2; P.forme((x) => { x.moveTo(Math.cos(m) * 0.1, Math.sin(m) * 0.1); x.lineTo(Math.cos(a0) * 0.8, Math.sin(a0) * 0.8); x.arc(0, 0, 0.8, a0, a1); x.closePath(); }, i % 2 ? '#f3f25a' : '#e6ee3a', LAQUE); } // prettier-ignore
});
const citron = (P) => {
  const v = VUE[P.id];
  P.fond('#e9f542', MAT);
  P.forme(biais(P, P.f0 - 9, v.f - v.h * 2.1), '#24341a', SATIN);
  tranche(P, v.f + v.h * 0.6, v.y, v.h * 1.25, 0.2);
  tranche(P, v.f + v.h * 3.3, v.y - v.h * 0.8, v.h * 1.05, 0.25, true);
  tranche(P, v.av[0] + v.h * 1.8, v.av[1] + v.h * 0.2, v.h * 0.8, 1.1);
  tranche(P, v.cr[0], v.cr[1], v.h * 1.1, 0.9);
};
const peche = (P) => {
  const v = VUE[P.id],
    f = v.f + v.h * 0.8,
    R = v.h * 2.1,
    y0 = v.bas + 0.2;
  P.fond(P.degV('#ffeedd', '#ffdcc4', '#ffc9ae', '#ffb49b'), MAT);
  // un soleil couchant découpé en bandes
  for (let k = 0; k < 9; k++) {
    const b = k * R * 0.115, h = R * 0.115 * (0.42 + k * 0.06); // prettier-ignore
    P.forme((x) => { const w0 = Math.sqrt(Math.max(0, R * R - b * b)), w1 = Math.sqrt(Math.max(0, R * R - (b + h) ** 2)); x.moveTo(f - w0, y0 + b); x.lineTo(f + w0, y0 + b); x.lineTo(f + w1, y0 + b + h); x.lineTo(f - w1, y0 + b + h); x.closePath(); }, k > 5 ? '#ffc04d' : k > 2 ? '#ff9147' : '#ff5f57', LAQUE); // prettier-ignore
  }
  for (let k = 1; k < 5; k++) P.trait((x) => { x.moveTo(P.f0, y0 - k * 0.55); x.lineTo(P.f1, y0 - k * 0.55); }, '#fff6ee', LAQUE, 0.26 - k * 0.045); // prettier-ignore
  P.forme(biais(P, P.f0 - 9, v.f - v.h * 2.3), '#a84a63', SATIN);
  P.forme(biais(P, v.f - v.h * 2.3 + 0.5, v.f - v.h * 2.3 + 0.8), '#fff6ee', LAQUE);
};
const sable = (P) => {
  const v = VUE[P.id];
  P.fond('#c9ac7c', [0.85, 0, 0]);
  // trois chevrons au pochoir : le trait est coupé par les ponts du pochoir
  for (let k = 0; k < 3; k++) {
    const f = v.f - v.h * 0.9 + k * v.h * 1.25, w = v.h * 0.62, e = v.h * 1.2; // prettier-ignore
    for (const s of [-1, 1]) P.forme((x) => P.poly(x, [[f + e, v.y + s * 0.16], [f + e + w, v.y + s * 0.16], [f + w, v.y + s * (e + 0.4)], [f, v.y + s * (e + 0.4)]]), k === 2 ? '#e8572b' : '#4b3a26', [0.8, 0, 0]); // prettier-ignore
  }
  const r = rng(4);
  for (let i = 0; i < P.L * 7; i++) P.point(P.f0 + r() * P.L, P.y0 + r() * P.H, 0.03 + r() * 0.07, r() < 0.5 ? '#b3956a' : '#dcc399', [0.9, 0, 0]); // prettier-ignore
  for (const [f, y] of [v.cr, v.av]) for (let i = 0; i < 4; i++) P.forme((x) => x.rect(f - 1.5 + i * 0.85, y - 0.7, 0.45, 1.5), '#4b3a26', [0.8, 0, 0]); // prettier-ignore
};
const neige = (P) => {
  const v = VUE[P.id];
  P.fond('#f2f5f8', SATIN);
  for (let f = Math.ceil(P.f0 / 2) * 2; f < P.f1; f += 2) for (let y = -12; y < P.y1; y += 2) croix(P, f, y, 0.13, '#c3ccd6', 0.05); // prettier-ignore
  // un bloc noir découpé, un repère orange, des traits de cote
  P.forme((x) => P.poly(x, [[v.f - v.h * 1.5, P.y1 + 1], [v.f + v.h * 0.4, P.y1 + 1], [v.f + v.h * 0.4, v.y + v.h * 0.2], [v.f + v.h * 1.2, v.y - v.h * 0.5], [v.f + v.h * 1.2, P.y0], [v.f - v.h * 1.5, P.y0]]), '#1b2027', MAT); // prettier-ignore
  P.forme((x) => x.rect(v.f + v.h * 1.5, v.y + v.h * 0.15, v.h * 0.55, v.h * 0.55), '#ff5a1f', LAQUE);
  for (let i = 0; i < 9; i++) P.forme((x) => x.rect(v.f + v.h * 2.4 + i * 0.5, v.y + v.h * 0.15, 0.13 + (i % 3) * 0.1, v.h * 0.55), '#1b2027', MAT); // prettier-ignore
  P.trait((x) => { x.moveTo(v.f + v.h * 1.5, v.y - v.h * 0.25); x.lineTo(P.f1, v.y - v.h * 0.25); }, '#1b2027', MAT, 0.09); // prettier-ignore
  for (const [f, y] of [v.cr, v.av]) { P.forme((x) => x.rect(f - 2, y - 0.5, 2.6, 1), '#1b2027', MAT); P.forme((x) => x.rect(f + 0.9, y - 0.5, 0.5, 1), '#ff5a1f', LAQUE); } // prettier-ignore
};
// éclats : de grands triangles de camouflage, sans bord flou
const eclats = (C, g) => (P) => {
  const r = rng(g);
  P.fond(C[0], [0.8, 0, 0]);
  for (let k = 0; k < (P.L * P.H) / 20; k++) {
    const f = P.f0 + r() * P.L, y = P.y0 + r() * P.H, a = 0.5 + (r() - 0.5) * 0.7, l = 4 + r() * 6, w = 0.9 + r() * 1.7, c = C[1 + (k % (C.length - 1))]; // prettier-ignore
    const X = Math.cos(a), Y = Math.sin(a); // prettier-ignore
    P.forme((x) => P.poly(x, [[f - X * l * 0.5, y - Y * l * 0.5], [f + X * l * 0.1 - Y * w, y + Y * l * 0.1 + X * w], [f + X * l * 0.5, y + Y * l * 0.5], [f + X * l * 0.05 + Y * w * 0.7, y + Y * l * 0.05 - X * w * 0.7]]), c, [0.75 + r() * 0.15, 0, 0]); // prettier-ignore
  }
};
const chantier = (P) => {
  const v = VUE[P.id],
    a = v.f - v.h * 0.6,
    b = v.f + v.h * 2.2;
  P.fond('#ffc400', SATIN);
  P.x.save(); P.m.save(); // prettier-ignore
  for (const x of [P.x, P.m]) { x.beginPath(); biais(P, a, b, 0)(x); x.clip(); } // prettier-ignore
  P.forme(biais(P, a - 1, b + 1, 0), '#15171b', SATIN);
  for (let f = a - 14; f < b + 14; f += 2.2) P.forme(biais(P, f, f + 1.1, 0.9), '#ffc400', SATIN);
  P.x.restore(); P.m.restore(); // prettier-ignore
  for (const f of [a, b]) P.forme(biais(P, f - 0.18, f + 0.18, 0), '#15171b', SATIN);
  P.forme(biais(P, P.f1 - P.L * 0.05, P.f1 + 2, 0), '#15171b', SATIN);
  const r = rng(3);
  for (let i = 0; i < P.L * 0.7; i++) { const f = P.f0 + r() * P.L, y = P.y0 + r() * P.H, w = 0.3 + r() * 1.2; P.forme((x) => x.rect(f, y, w, 0.07 + r() * 0.1), '#e0a800', MAT); } // griffures // prettier-ignore
};
const framboise = (P) => {
  const v = VUE[P.id];
  P.fond('#e2235f', LAQUE);
  // un ruban de sucre d'orge qui s'enroule
  for (let f = P.f0 - 12, k = 0; f < P.f1 + 12; k++) { const w = [2.4, 0.35, 0.8, 0.35][k % 4]; if (k % 4) P.forme(biais(P, f, f + w, 0.75), k % 4 === 2 ? '#fff3ec' : '#ff9fbe', LAQUE); f += w + 0.28; } // prettier-ignore
  P.forme(biais(P, P.f0 - 9, v.f - v.h * 1.9, 0.75), '#5a0d2c', SATIN);
  P.forme(biais(P, v.f - v.h * 1.9 + 0.3, v.f - v.h * 1.9 + 0.55, 0.75), '#fff3ec', LAQUE);
};

/* ---------- rares : une image pleine, sur toute l'arme ---------- */
const modules = (P) => {
  // carreaux de lino gravé : quarts de rond, arches, triangles, pastilles
  const C = ['#f7ead0', '#13264f', '#ff6547', '#ffbf2f', '#1c9f96'],
    s = P.id === 'pistolet' ? 2.05 : 2.6,
    y0 = VUE[P.id].bas - s * 6,
    r = rng(P.id.length * 7 + 5);
  P.fond(C[0], SATIN);
  for (let f = P.f0 - 1, i = 0; f < P.f1; f += s, i++)
    for (let j = 0; y0 + j * s < P.y1; j++) {
      const y = y0 + j * s, a = Math.floor(r() * 5), b = (a + 1 + Math.floor(r() * 4)) % 5, t = Math.floor(r() * 7), q = Math.floor(r() * 4) * (Math.PI / 2); // prettier-ignore
      P.forme((x) => x.rect(f, y, s + 0.02, s + 0.02), C[a], SATIN);
      pose(P, f + s / 2, y + s / 2, q, s / 2, () => {
        const c = C[b], d = C[(b + 2) % 5 === a ? (b + 3) % 5 : (b + 2) % 5], T = [0.35, 0.03, 0]; // prettier-ignore
        if (t === 0) P.forme((x) => { x.moveTo(-1, -1); x.arc(-1, -1, 2, 0, Math.PI / 2); x.closePath(); }, c, T); // prettier-ignore
        else if (t === 1) for (const [R, k] of [[2, c], [1.45, d], [0.9, c], [0.4, d]]) P.forme((x) => { x.moveTo(-1, -1); x.arc(-1, -1, R, 0, Math.PI / 2); x.closePath(); }, k, T); // prettier-ignore
        else if (t === 2) P.forme((x) => P.poly(x, [[-1, -1], [1, -1], [1, 1]]), c, T); // prettier-ignore
        else if (t === 3) (P.point(0, 0, 0.72, c, T), P.point(0, 0, 0.34, d, T));
        else if (t === 4) for (let k = 0; k < 3; k++) P.forme((x) => x.rect(-1, -1 + k * 0.72, 2, 0.36), c, T); // prettier-ignore
        else if (t === 5) (P.forme((x) => { x.arc(-1, 0, 1, -Math.PI / 2, Math.PI / 2); }, c, T), P.forme((x) => { x.arc(1, 0, 1, Math.PI / 2, (Math.PI * 3) / 2); }, d, T)); // prettier-ignore
        else P.forme((x) => P.poly(x, [[0, -1], [1, 0], [0, 1], [-1, 0]]), c, T); // prettier-ignore
      });
    }
};
const tigre = (P) => {
  P.fond(P.degV('#f08a1c', '#ff9d2e', '#ffb554', '#ffe6c2', '#fff6e6'), [0.55, 0, 0]);
  const r = rng(21),
    v = VUE[P.id],
    raie = (f, y, l, w, a, s) => pose(P, f, y, a, 1, () => {
      const b = (r() - 0.5) * 1.6; // courbure
      P.forme((x) => { x.moveTo(-w * 0.5, 0); x.bezierCurveTo(-w * 0.9 + b, s * l * 0.35, -w * 0.3 - b * 0.6, s * l * 0.7, b * 0.4, s * l); x.bezierCurveTo(w * 0.3 - b * 0.4, s * l * 0.68, w * 0.9 + b, s * l * 0.33, w * 0.5, 0); x.closePath(); }, '#17110e', [0.4, 0.02, 0]); // prettier-ignore
    });
  for (let f = P.f0 - 1; f < P.f1 + 1; f += 1.15 + r() * 0.9) {
    raie(f, v.haut + 0.6, (v.haut - v.bas) * (0.5 + r() * 0.42), 0.6 + r() * 0.55, (r() - 0.5) * 0.35, -1);
    if (r() < 0.75) raie(f + 0.6, v.bas - 0.5, (v.haut - v.bas) * (0.28 + r() * 0.34), 0.45 + r() * 0.4, (r() - 0.5) * 0.4, 1);
    for (const y of [-2.4, -6, -9.4]) if (r() < 0.85) raie(f, y, 2 + r() * 1.6, 0.4 + r() * 0.4, Math.PI / 2 + (r() - 0.5) * 0.6, 1);
    if (r() < 0.6) raie(f, P.y1, P.H * 0.22, 0.6, 0, -1);
  }
};
const marbre = (P) => {
  const r = rng(64),
    veine = (f, y, a, l, w, c, t, n = 0) => {
      const L = [[f, y]];
      for (let i = 0; i < l; i++) { a += (r() - 0.5) * 0.75; f += Math.cos(a) * 0.55; y += Math.sin(a) * 0.55; L.push([f, y]); if (n < 2 && r() < 0.075) veine(f, y, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), l * 0.4, w * 0.6, c, t, n + 1); } // prettier-ignore
      for (let i = 1; i < L.length; i++) P.trait((x) => { x.moveTo(...L[i - 1]); x.lineTo(...L[i]); }, c, t, w * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.9 + f)))); // prettier-ignore
    };
  P.fond('#5a1c38', [0.12, 0.05, 0]);
  // nuages de pierre, veines pâles, puis l'or coulé dans les fractures
  for (let i = 0; i < P.L * 2.4; i++) { const f = P.f0 + r() * P.L, y = P.y0 + r() * P.H, R = 1 + r() * 3.2; P.forme((x) => { x.ellipse(f, y, R * 1.7, R * 0.6, 0.5 + r() * 0.3, 0, 7); }, ['rgba(150,44,84,.2)', 'rgba(44,10,26,.22)', 'rgba(205,104,132,.13)'][i % 3], [0.12, 0.05, 0]); } // prettier-ignore
  for (let i = 0; i < P.L * 0.75; i++) veine(P.f0 + r() * P.L, P.y0 + r() * P.H, 0.4 + r() * 0.5, 16, 0.12, 'rgba(255,226,232,.8)', [0.12, 0.05, 0]);
  for (let f = P.f0; f < P.f1; f += 4.2 + r() * 2.4) veine(f, P.y0 + r() * 2, 0.95 + r() * 0.35, 40, 0.34, '#f0b85a', OR);
};
const rallye = (P) => {
  const v = VUE[P.id],
    R = v.h * 0.98,
    f = v.f + v.h * 0.35;
  P.fond('#f6f4ee', LAQUE);
  P.forme(biais(P, P.f0 - 9, v.f - v.h * 1.9, 0.5), '#0c2f7a', LAQUE);
  // bandes qui filent vers l'avant et se resserrent
  for (const [a, b, c] of [[-0.62, -0.2, '#0c2f7a'], [-0.1, 0.16, '#3fb3f2'], [0.26, 0.62, '#f0392b']]) P.forme((x) => P.poly(x, [[v.f - v.h * 1.6, v.y + a * v.h], [v.f - v.h * 1.6 + 1.2, v.y + b * v.h], [P.f1 + 1, v.av[1] + b * v.h * 0.6], [P.f1 + 1, v.av[1] + a * v.h * 0.6]]), c, LAQUE); // prettier-ignore
  P.point(f, v.y, R * 1.12, '#f6f4ee', LAQUE);
  P.point(f, v.y, R, '#12151c', LAQUE);
  P.point(f, v.y, R * 0.9, '#ffffff', LAQUE);
  mot(P, '27', f, v.y - R * 0.02, R * 1.05, '#12151c', LAQUE, { i: 1 });
  // damier à la crosse et vers la bouche
  const s = 0.62;
  for (const [a, b] of [[v.cr[0] - 1.9, v.cr[0] + 1.2], [P.f1 - P.L * 0.07, P.f1]]) for (let i = 0; a + i * s < b; i++) for (let j = 0; j < P.H / s; j++) P.forme((x) => x.rect(a + i * s, P.y0 + j * s, s, s), (i + j) % 2 ? '#12151c' : '#ffffff', LAQUE); // prettier-ignore
};
const tropiques = (P) => {
  const r = rng(35),
    feuille = (f, y, s, a, c, n) => pose(P, f, y, a, s, () => {
      // monstera : un cœur entaillé jusqu'à la nervure
      P.forme((x) => {
        x.moveTo(0, 0);
        for (const k of [1, -1]) {
          const B = Array.from({ length: 22 }, (_, i) => { const q = (k > 0 ? i : 21 - i) / 21, w = Math.sin(q ** 0.72 * Math.PI) * 0.62, e = i % 5 === 3 && q > 0.12 && q < 0.93 ? 0.3 : 1; return [q * 1.35 - 0.12 + (1 - e) * -0.1, k * w * e]; }); // prettier-ignore
          B.forEach(([u, w]) => x.lineTo(u, w));
        }
        x.closePath();
      }, c, SATIN);
      P.trait((x) => { x.moveTo(-0.45, 0); x.lineTo(1.15, 0); for (let q = 0.18; q < 1; q += 0.19) for (const k of [1, -1]) { x.moveTo(q - 0.1, 0); x.lineTo(q + 0.1, k * 0.4 * Math.sin(q * 2.6)); } }, n, SATIN, 0.035); // prettier-ignore
    }),
    palme = (f, y, s, a, c) => pose(P, f, y, a, s, () => {
      for (let i = 0; i < 13; i++) { const q = i / 13, l = 0.75 * Math.sin((q * 0.85 + 0.15) * Math.PI) + 0.12; for (const k of [1, -1]) P.forme((x) => { x.moveTo(q * 1.6, 0); x.quadraticCurveTo(q * 1.6 + l * 0.55, k * l * 0.35, q * 1.6 + l * 0.72, k * l); x.quadraticCurveTo(q * 1.6 + l * 0.2, k * l * 0.55, q * 1.6 - 0.06, 0); }, c, SATIN); } // prettier-ignore
    });
  P.fond('#06323a', SATIN);
  const G = [['#0b4f50', '#0a4045'], ['#12776a', '#0b4f50'], ['#25a37f', '#12776a'], ['#7ad19a', '#25a37f']];
  G.forEach(([c, n], k) => { for (let i = 0; i < P.L * (k === 3 ? 0.13 : 0.34); i++) { const f = P.f0 + r() * P.L, y = P.y0 + r() * P.H, s = (3.4 - k * 0.35) * (0.8 + r() * 0.5), a = r() * PI2; (r() < 0.55 ? feuille : palme)(f, y, s, a, c, n); } }); // prettier-ignore
  const v = VUE[P.id];
  for (const [f, y, s, a] of [[v.f + v.h * 0.5, v.y + 0.2, v.h * 0.8, 0.3], [v.f + v.h * 2.6, v.y - v.h * 0.45, v.h * 0.52, 1.2], [v.cr[0], v.cr[1] + 0.5, v.h * 0.85, 0.8], [v.av[0], v.av[1], v.h * 0.6, 2], [v.av[0] + v.h * 4, v.av[1] + 0.3, v.h * 0.5, 0]]) { // prettier-ignore
    fleur(P, f, y, s * 1.16, a, '#c23a4c', '#ffd35e');
    fleur(P, f, y, s, a, '#ff6f61', '#ffd35e');
    for (let i = 0; i < 5; i++) P.point(f + Math.cos(a + i * 1.257 + 0.6) * s * 0.34, y + Math.sin(a + i * 1.257 + 0.6) * s * 0.34, s * 0.07, '#ffd35e', LAQUE);
  }
};

/* ---------- épiques : l'image vit ---------- */
const carpes = (P) => {
  const r = rng(17),
    v = VUE[P.id];
  P.fond(P.degV('#1f9a9c', '#127a84', '#0b5767', '#083f4f'), [0.1, 0.1, 0]);
  for (let i = 0; i < P.L * 0.42; i++) { const f = P.f0 + r() * P.L, y = P.y0 + r() * P.H, R = 0.6 + r() * 1.6; for (let k = 1; k < 4; k++) P.trait((x) => x.ellipse(f, y, R * k * 0.5, R * k * 0.34, 0, 0, 7), 'rgba(150,235,230,.22)', [0.1, 0.1, 0], 0.07); } // ronds dans l'eau // prettier-ignore
  const nenuphar = (f, y, s, a) => { pose(P, f, y, a, s, () => { P.forme((x) => { x.moveTo(0.1, 0); x.arc(0, 0, 1, 0.28, PI2 - 0.28); x.closePath(); }, '#0f6b4a', SATIN); P.forme((x) => { x.moveTo(0.1, 0); x.arc(0, 0, 0.88, 0.34, PI2 - 0.34); x.closePath(); }, '#2f9a62', SATIN); P.trait((x) => { for (let i = 1; i < 9; i++) { x.moveTo(0.05, 0); x.lineTo(Math.cos(0.3 + i * 0.64) * 0.8, Math.sin(0.3 + i * 0.64) * 0.8); } }, '#0f6b4a', SATIN, 0.05); }); }; // prettier-ignore
  const koi = (f, y, s, a, pal, c = 0.35) => pose(P, f, y, a, s, () => {
    // un corps le long d'une ligne en S : largeur w(q), q de la tête à la queue
    const X = (q) => 2.6 - q * 5.2, Y = (q) => Math.sin(q * 4.4 + 0.4) * c * q, W = (q) => 0.86 * Math.sin(Math.min(1, q * 2.4 + 0.24) * 1.571) * (1 - q ** 1.7 * 0.86); // prettier-ignore
    const B = (m, t, c1, k = 1) => P.forme((x) => { for (let i = 0; i <= 26; i++) x.lineTo(X(i / 26), Y(i / 26) + W(i / 26) * k); for (let i = 26; i >= 0; i--) x.lineTo(X(i / 26), Y(i / 26) - W(i / 26) * k); x.closePath(); }, c1, t); // prettier-ignore
    const [blanc, rouge, noir] = pal, voile = [0.25, 0.05, 0.12]; // prettier-ignore
    // nageoires et queue en voile
    for (const k of [1, -1]) for (const [q, l, t] of [[0.24, 1.15, 0.72], [0.64, 0.6, 0.8]]) P.forme((x) => { const u = X(q), w = Y(q) + k * W(q) * 0.7; x.moveTo(u + 0.2, w); x.quadraticCurveTo(u - l * 0.1, w + k * l * t, u - l, w + k * l * t); x.quadraticCurveTo(u - l * 0.75, w + k * l * 0.5, u - 0.5, w); }, 'rgba(255,240,226,.6)', voile); // prettier-ignore
    for (const k of [1, -1]) P.forme((x) => { const u = X(0.95), w = Y(0.95); x.moveTo(u + 0.2, w); x.bezierCurveTo(u - 0.5, w + k * 0.2, u - 1.2, w + k * 1.25, u - 2.1, w + k * 1.05); x.bezierCurveTo(u - 1.5, w + k * 0.55, u - 1.3, w + k * 0.15, u - 1.1, w); }, 'rgba(255,240,226,.72)', voile); // prettier-ignore
    B(0, LAQUE, blanc);
    P.x.save(); P.m.save(); // prettier-ignore
    for (const x of [P.x, P.m]) { x.beginPath(); for (let i = 0; i <= 26; i++) x.lineTo(X(i / 26), Y(i / 26) + W(i / 26)); for (let i = 26; i >= 0; i--) x.lineTo(X(i / 26), Y(i / 26) - W(i / 26)); x.clip(); } // prettier-ignore
    const tache = (q, dy, R, c1) => P.forme((x) => { for (let i = 0; i < 9; i++) { const t = (i / 9) * PI2, k = R * (0.75 + 0.35 * Math.sin(i * 2.3 + q * 9)); x.lineTo(X(q) + Math.cos(t) * k * 1.35, Y(q) + dy + Math.sin(t) * k); } x.closePath(); }, c1, LAQUE); // prettier-ignore
    tache(0.08, 0.08, 0.56, rouge); tache(0.38, -0.2, 0.78, rouge); tache(0.68, 0.14, 0.6, rouge); // prettier-ignore
    if (noir) (tache(0.24, 0.42, 0.26, noir), tache(0.53, 0.36, 0.32, noir), tache(0.8, -0.14, 0.24, noir));
    // écailles : de petits arcs clairs, en un seul tracé
    P.trait((x) => { for (let q = 0.2; q < 0.9; q += 0.045) for (let k = -2; k < 3; k++) { const y = Y(q) + k * 0.2 + ((q * 22) % 2 > 1 ? 0.1 : 0); x.moveTo(X(q) + 0.1 * Math.cos(1.4), y - 0.1 * Math.sin(1.4)); x.arc(X(q), y, 0.1, -1.4, 1.4); } }, 'rgba(120,40,20,.2)', LAQUE, 0.025); // prettier-ignore
    P.x.restore(); P.m.restore(); // prettier-ignore
    P.trait((x) => { for (let i = 5; i <= 23; i++) x.lineTo(X(i / 26), Y(i / 26)); }, 'rgba(255,250,240,.9)', LAQUE, 0.07); // prettier-ignore
    for (const k of [1, -1]) { P.point(X(0.09), Y(0.09) + k * 0.36, 0.085, '#10131a', LAQUE); P.trait((x) => { x.moveTo(X(0.01), k * 0.2); x.quadraticCurveTo(X(0.01) + 0.35, k * 0.5, X(0.01) + 0.25, k * 0.75); }, '#ffe9d2', LAQUE, 0.05); } // barbillons // prettier-ignore
  });
  const A = ['#fff7ec', '#f2541b', '#15181f'], D = ['#ffd98a', '#f59a1c', null], E = ['#ffffff', '#e0262e', null], N = ['#22262f', '#f59a1c', '#0c0e13']; // prettier-ignore
  const S = { pistolet: [[8.5, 5.2, 1.3, 3.05, A], [-1.4, -8, 1.05, 1.9, E], [13, 1.9, 0.7, 0.2, D]], fusil: [[1.5, 4.6, 1.75, 0.12, A], [24.5, 4.7, 1.55, 3.05, E], [36.5, 4.4, 1.05, 0.3, D], [-19.6, 3.2, 1.6, 0.35, D], [1.2, -6.2, 1.2, 1.45, N], [61, 5, 0.7, 0, E], [5, 10.6, 0.9, 0.2, E]], pompe: [[2.4, 3.7, 1.9, 0.1, A], [-18.5, 2.2, 1.75, 0.3, E], [28, 2, 1.4, 3.1, D], [24, 6.8, 0.7, 0.05, N], [45, 2.8, 0.9, 3.2, E]], sniper: [[13, 1.3, 1.5, 0.05, A], [32, 1.8, 1.35, 3.14, E], [-22, 3.2, 1.5, 0.3, D], [-2, 2, 1.1, 3.2, N], [10, 11.2, 0.95, 0.03, E], [26, 11.2, 1.1, 0.03, D]] }[P.id]; // prettier-ignore
  for (const [f, y, s, a] of [[v.f + v.h * 3.4, v.y + v.h * 0.5, 1.5, 1], [v.f + v.h * 4.2, v.y - v.h * 0.4, 1, 3], [v.f - v.h * 2.4, v.y - v.h * 0.6, 1.25, 4], [v.cr[0] + 5, v.cr[1] + 1.4, 1.3, 2], [v.av[0] + v.h * 3, v.av[1] - 0.6, 1.2, 5]]) nenuphar(f, y, s, a); // prettier-ignore
  for (const [f, y, s, a, c] of S) { pose(P, f - 0.4, y - 0.5, a, s, () => P.forme((x) => x.ellipse(0, 0, 2.5, 0.6, 0, 0, 7), 'rgba(0,12,18,.4)', [0.1, 0.1, 0])); koi(f, y, s, a, c); } // prettier-ignore
  fleur(P, v.f + v.h * 3.4, v.y + v.h * 0.5, 0.95, 0.2, '#ffd3e2', '#ffd35e', 8);
  fleur(P, v.f + v.h * 3.4, v.y + v.h * 0.5, 0.6, 0.5, '#fff0f5', '#ffd35e', 7);
};
const boreale = (P) => {
  const v = VUE[P.id],
    k = (v.haut - v.bas) / 6.4,
    Y = (y) => v.bas + y * k, // 0 : bas du boîtier, 6.4 : haut
    r = rng(29);
  // le ciel : le canal « métal » à demi le désigne à la matière, qui y fait danser l'aurore
  const CIEL = [0.5, 0.5, 0];
  P.fond(P.degV('#040a24', '#0a1c4c', '#123a72', '#1d5b8c'), CIEL);
  for (let i = 0; i < P.L * 6; i++) { const y = Y(1.5) + r() * (P.y1 - Y(1.5)); P.point(P.f0 + r() * P.L, y, 0.03 + r() * r() * 0.1, '#ffffff', [0.5, 0.5, 0.5 + r() * 0.5]); } // prettier-ignore
  const mf = v.f + v.h * 1.05;
  P.point(mf, Y(4.75), 1.3 * k, '#fdf6da', [0.4, 0, 0.55]);
  P.point(mf + 0.42 * k, Y(5.05), 1.08 * k, '#0d2456', CIEL);
  const crete = (base, h, pas, c, neige, g) => {
    const q = rng(g), L = []; // prettier-ignore
    for (let f = P.f0 - pas; f < P.f1 + pas * 2; f += pas * (0.7 + q() * 0.6)) L.push([f, Y(base + h * (0.45 + q() * 0.55))], [f + pas * 0.45, Y(base + h * 0.12 * q())]);
    P.forme((x) => P.poly(x, [...L, [P.f1 + 9, P.y0 - 1], [P.f0 - 9, P.y0 - 1]]), c, [0.7, 0, 0]);
    if (neige) for (let i = 2; i < L.length - 2; i += 2) { const [f, y] = L[i], [g0, z0] = L[i - 1], [g1, z1] = L[i + 1], t = 0.36; P.forme((x) => P.poly(x, [[f, y], [mix(f, g1, t), mix(y, z1, t)], [mix(f, g1, t * 0.55), mix(y, z1, t * 0.8)], [mix(f, g1, 0.12), mix(y, z1, t * 1.25)], [mix(f, g0, 0.16), mix(y, z0, t * 0.8)], [mix(f, g0, t), mix(y, z0, t * 1.1)]]), neige, [0.55, 0, 0]); } // prettier-ignore
  };
  crete(1.5, 3.3, 6 * k, '#21457c', '#dff1ff', 41);
  crete(0.9, 2.3, 4.6 * k, '#152c57', '#9fc4ea', 57);
  crete(0.4, 1.3, 3.4 * k, '#0c1c3c', null, 71);
  // forêt de sapins
  for (let f = P.f0; f < P.f1; f += (0.34 + r() * 0.5) * k) { const h = (0.9 + r() * 1.25) * k, b = Y(-0.35 + r() * 0.35); for (let i = 0; i < 4; i++) { const w = h * 0.24 * (1 - i * 0.2); P.forme((x) => P.poly(x, [[f - w, b + h * i * 0.2], [f + w, b + h * i * 0.2], [f, b + h * (i * 0.2 + 0.42)]]), i > 2 ? '#13304a' : '#061226', [0.8, 0, 0]); } } // prettier-ignore
  // sous la neige : des drapés bleus jusqu'au chargeur et à la poignée
  for (let i = 0; i < 7; i++) P.forme((x) => { const y = Y(-0.25 - i * 1.7); x.moveTo(P.f0 - 1, y); for (let f = P.f0 - 1; f < P.f1 + 2; f += 0.8) x.lineTo(f, y + Math.sin(f * 0.42 + i * 2.1) * 0.3 * k); x.lineTo(P.f1 + 2, P.y0 - 1); x.lineTo(P.f0 - 1, P.y0 - 1); x.closePath(); }, ['#e9f6ff', '#c4dff5', '#94bfe4', '#6496c8', '#3d6ba3', '#25497c', '#152c57'][i], [0.6, 0, 0]); // prettier-ignore
  // une cabane, une fenêtre allumée
  const cf = v.f - v.h * 0.9, cy = Y(0.02); // prettier-ignore
  P.forme((x) => x.rect(cf - 0.62 * k, cy, 1.24 * k, 0.74 * k), '#1d1014', MAT);
  P.forme((x) => P.poly(x, [[cf - 0.9 * k, cy + 0.68 * k], [cf + 0.9 * k, cy + 0.68 * k], [cf, cy + 1.42 * k]]), '#eaf6ff', MAT);
  P.forme((x) => x.rect(cf - 0.18 * k, cy + 0.2 * k, 0.38 * k, 0.36 * k), '#ffb347', LUIT);
};
export const CASE = (id) => (id === 'pistolet' ? 7.4 : 9.2); // largeur d'une case de la planche
const MOTS = ['PAF!', 'BOUM!', 'TCHAK!', 'ZIP!', 'PAN!', 'VLAN!', 'BIM!'];
/* Cases de la planche : [centre, demi-largeur, rang]. Sur les armes longues la crosse en a une à elle, puis une case tombe pile sur le boîtier. */
const cases = (id, f0, f1) => {
  const w = CASE(id), c = VUE[id].f, L = []; // prettier-ignore
  if (id !== 'pistolet') L.push([-20.4, 8.7, 2], [(-11.6 + c - w / 2) / 2, (c - w / 2 + 11.6) / 2 - 0.12, 6]);
  for (let k = id === 'pistolet' ? -2 : 0; c + (k - 0.5) * w < f1; k++) L.push([c + k * w, w / 2 - 0.12, k]);
  return L;
};
const paf = (P) => {
  const v = VUE[P.id],
    F = [['#ffd400', '#ff9d00'], ['#ff3d5a', '#c2123a'], ['#28b8ff', '#0b66c9'], ['#ffffff', '#ffd1dd'], ['#7be04f', '#2a9d3b'], ['#ff8a1f', '#d94a00'], ['#b46bff', '#6a24c9']];
  P.fond('#111216', MAT);
  for (const [c, h, k] of cases(P.id, P.f0, P.f1)) {
    const i = ((k % 7) + 7) % 7, [a, b] = F[i], cr = h > 8, y = cr ? { fusil: 1.7, pompe: 1.1, sniper: 0.8 }[P.id] : k > 0 ? v.av[1] : v.y, r = rng(90 + i); // prettier-ignore
    P.x.save(); P.m.save(); // prettier-ignore
    for (const x of [P.x, P.m]) { x.beginPath(); x.rect(c - h, P.y0 - 1, h * 2, P.H + 2); x.clip(); } // prettier-ignore
    P.forme((x) => x.rect(c - h, P.y0 - 1, h * 2, P.H + 2), a, SATIN);
    if (i % 2) for (let q = 0; q < 34; q++) { const t = (q / 34) * PI2, w = 0.05 + r() * 0.05; P.forme((x) => P.poly(x, [[c + Math.cos(t) * 2.3, y + Math.sin(t) * 2.3], [c + Math.cos(t - w) * 26, y + Math.sin(t - w) * 26], [c + Math.cos(t + w) * 26, y + Math.sin(t + w) * 26]]), b, SATIN); } // lignes de vitesse // prettier-ignore
    else for (let f = c - h, n = 0; f < c + h + 0.3; f += 0.42, n++) for (let q = P.y0; q < P.y1; q += 0.42) { const R = 0.2 * cl(1.15 - (q - v.bas + 1.5) / 7 + (f - c) * 0.05, 0.12, 1); P.point(f, q + (n % 2) * 0.21, R, b, SATIN); } // trame // prettier-ignore
    const S = cr ? 5.4 : Math.min(v.h * 1.05, 2.5);
    if (cr) mot(P, 'BAM!', c, y - 0.2, 4.4, '#ff2f4a', LAQUE, { a: 0.12, i: 1, trait: 34, ct: '#111216', max: 11.4 });
    if (!cr) {
    eclat(P, c + 0.16, y - 0.2, S * 1.24, S * 0.86, 11, '#111216', MAT, 7 + i);
    eclat(P, c, y, S * 1.18, S * 0.8, 11, i === 3 ? '#ff3d5a' : '#ffffff', LAQUE, 7 + i);
    eclat(P, c, y, S * 0.94, S * 0.66, 11, i === 0 ? '#ff3d5a' : i === 3 ? '#ffd400' : '#ffe14a', LAQUE, 7 + i);
    mot(P, MOTS[i], c, y, S * 0.82, i === 0 ? '#ffffff' : '#ff2f4a', LAQUE, { a: 0.1, i: 1, trait: 34, ct: '#111216', max: Math.min(h * 1.75, S * 2.5) });
    }
    P.x.restore(); P.m.restore(); // prettier-ignore
  }
};
const cerisier = (P) => {
  const v = VUE[P.id],
    r = rng(53);
  P.fond(P.degV('#fff3e4', '#fbe6d2', '#f6d3c2', '#efb9b4'), [0.75, 0, 0]);
  for (let i = 0; i < P.L * 5; i++) P.trait((x) => { const f = P.f0 + r() * P.L, y = P.y0 + r() * P.H; x.moveTo(f, y); x.lineTo(f + 0.5 + r(), y + (r() - 0.5) * 0.3); }, 'rgba(180,120,100,.13)', [0.85, 0, 0], 0.04); // fibres du papier // prettier-ignore
  P.point(v.f + v.h * 0.9, v.y + 0.2, v.h * 1.28, '#d8262f', [0.6, 0, 0]);
  // brumes
  for (const [y, c] of [[v.bas + 0.9, 'rgba(255,248,238,.85)'], [v.bas + 0.1, 'rgba(255,248,238,.7)']]) for (let f = P.f0; f < P.f1; f += 7 + r() * 5) P.forme((x) => { const l = 4 + r() * 5; x.roundRect ? x.roundRect(f, y - 0.2, l, 0.42, 0.21) : x.rect(f, y - 0.2, l, 0.42); }, c, [0.75, 0, 0]); // prettier-ignore
  const B = [],
    branche = (f, y, a, l, w, n) => {
      for (let i = 0; i < l; i++) { const f1 = f + Math.cos(a) * 0.62, y1 = y + Math.sin(a) * 0.62, w1 = w * (1 - (i / l) * 0.62); P.trait((x) => { x.moveTo(f, y); x.lineTo(f1, y1); }, '#24141a', [0.6, 0, 0], w1); if (i % 3 === 1) P.trait((x) => { x.moveTo(f, y + w1 * 0.2); x.lineTo(f1, y1 + w1 * 0.2); }, '#5a3340', [0.6, 0, 0], w1 * 0.16); f = f1; y = y1; a += (r() - 0.5) * 0.5 - (a - (n ? a * 0.9 : 0.02)) * 0.12; if (n < 2 && i > 1 && r() < 0.27) branche(f, y, a + (r() < 0.5 ? 1 : -1) * (0.55 + r() * 0.5), l * (0.28 + r() * 0.2), w1 * 0.6, n + 1); if (n && r() < 0.24) B.push([f, y]); } // prettier-ignore
      B.push([f, y]);
    };
  branche(P.f0 - 1, v.cr[1] + (P.id === 'pistolet' ? 11 : 1.8), 0.06, P.L / 0.6, P.id === 'pistolet' ? 0.8 : 1, 0);
  branche(P.id === 'pistolet' ? -1 : 2, P.y0, 1.7, 14, 0.7, 1);
  for (const [f, y] of B) { const n = r() < 0.25 ? 2 : 1; for (let i = 0; i < n; i++) { const g = f + (r() - 0.5) * 1.2, z = y + (r() - 0.5) * 1.2, s = 0.4 + r() * r() * 0.55, a = r() * 6; fleur(P, g, z, s * 1.12, a, '#d9567c', '#7a1f3a'); fleur(P, g, z, s, a, r() < 0.4 ? '#ffd9e6' : '#ff9dbd', '#a02a50'); for (let k = 0; k < 5; k++) P.point(g + Math.cos(a + k * 1.257 + 0.6) * s * 0.4, z + Math.sin(a + k * 1.257 + 0.6) * s * 0.4, s * 0.06, '#ffd35e', SATIN); } } // prettier-ignore
  for (let i = 0; i < P.L * 0.8; i++) pose(P, P.f0 + r() * P.L, P.y0 + r() * P.H, r() * 6, 0.22 + r() * 0.16, () => P.forme((x) => { x.moveTo(-1, 0); x.quadraticCurveTo(0, 0.9, 1, 0); x.quadraticCurveTo(0, -0.9, -1, 0); }, '#ff9dbd', SATIN)); // prettier-ignore
};
const vitrail = (P) => {
  const v = VUE[P.id],
    r = rng(38),
    C = ['#1346c8', '#c4122f', '#f0a818', '#0f8f5a', '#6a1fb0', '#1aa7d8', '#e2551a', '#f3e3b0'],
    V = (k = 1) => [0.08, 0, 0.25 + k * 0.6],
    PL = [0.42, 0.9, 0],
    plomb = (fn, w = 0.24) => P.trait(fn, '#15171c', PL, w);
  P.fond('#15171c', PL);
  // losanges d'église, dégradés du bleu nuit au rouge
  const s = P.id === 'pistolet' ? 1.15 : 1.5;
  for (let f = P.f0 - 2, i = 0; f < P.f1 + 2; f += s, i++) for (let j = -9; j < 13; j++) { const y = j * s * 1.5 + (i % 2) * s * 0.75, q = (f - P.f0) / P.L + (r() - 0.5) * 0.35, c = r() < 0.16 ? C[Math.floor(r() * 8)] : q < 0.34 ? C[r() < 0.6 ? 4 : 0] : q < 0.62 ? C[r() < 0.6 ? 0 : 5] : C[r() < 0.6 ? 1 : 6], e = [[f, y + s * 0.75], [f + s, y], [f, y - s * 0.75], [f - s, y]]; P.forme((x) => P.poly(x, e), c, V(r())); P.forme((x) => P.poly(x, [e[0], e[3], [f - s * 0.2, y]]), 'rgba(255,255,255,.12)', V(0.8)); plomb((x) => P.poly(x, e), 0.17); } // prettier-ignore
  // rosace : trois couronnes de verre autour d'un cœur d'or
  const rose = (f, y, R) => {
    P.point(f, y, R * 1.05, '#15171c', PL);
    for (const [n, a, b, c, d] of [[16, 0.76, 0.98, C[1], C[2]], [12, 0.44, 0.72, C[0], C[5]], [8, 0.16, 0.4, C[2], C[7]]])
      for (let i = 0; i < n; i++) { const t = (i / n) * PI2, u = PI2 / n; P.forme((x) => { x.arc(f, y, R * b, t + 0.03, t + u - 0.03); x.arc(f, y, R * a, t + u - 0.03, t + 0.03, true); x.closePath(); }, i % 2 ? c : d, V(i % 2)); plomb((x) => { x.moveTo(f + Math.cos(t) * R * a, y + Math.sin(t) * R * a); x.lineTo(f + Math.cos(t) * R * b, y + Math.sin(t) * R * b); }, R * 0.05); if (n === 12) P.point(f + Math.cos(t + u / 2) * R * 0.585, y + Math.sin(t + u / 2) * R * 0.585, R * 0.075, C[7], V(1)); } // prettier-ignore
    for (const q of [1, 0.74, 0.42, 0.15]) plomb((x) => x.arc(f, y, R * q, 0, PI2), R * 0.055);
    P.point(f, y, R * 0.13, '#fff4c8', V(1));
  };
  rose(v.f + v.h * 0.2, v.y, v.h * 1.28);
  rose(v.cr[0], v.cr[1] + 0.4, v.h * 1.05);
  if (P.id !== 'pistolet') (rose(v.av[0], v.av[1], v.h * 0.95), P.id !== 'sniper' && rose(1.4, -6.4, 2));
};

export const COMMUNES = { Menthe: { draw: menthe }, Lilas: { draw: lilas }, Ardoise: { draw: ardoise }, Citron: { draw: citron }, 'Pêche': { draw: peche } };
/* À la suite des autres : les inventaires retiennent le numéro d'une finition, l'ordre ne doit donc plus changer. */
export const SUITE = [
  { n: 'Sable', r: 1, sub: '#3a2e21', acc: '#e8572b', draw: sable },
  { n: 'Neige', r: 1, sub: '#1b2027', acc: '#ff5a1f', draw: neige },
  { n: 'Maquis', r: 1, sub: '#2a2f1c', acc: '#c9a24a', draw: eclats(['#6f7a45', '#3f4a2a', '#97955a', '#2c3320', '#b0a56c'], 15) },
  { n: 'Chantier', r: 1, sub: '#1a1c21', acc: '#ffc400', draw: chantier },
  { n: 'Framboise', r: 1, sub: '#4a0a24', acc: '#fff3ec', draw: framboise },
  { n: 'Modules', r: 2, teinte: '#ffffff', acc: '#ffbf2f', use: 0.6, draw: modules },
  { n: 'Tigre', r: 2, teinte: '#ffffff', acc: '#fff6e6', use: 0.7, draw: tigre },
  { n: 'Marbre', r: 2, teinte: '#ffffff', acc: '#e2a94e', use: 0.2, vernis: 1, draw: marbre },
  { n: 'Rallye', r: 2, sub: '#0c2f7a', acc: '#f0392b', use: 0.8, vernis: 0.8, sens: (id) => [[VUE[id].f + VUE[id].h * 0.35, VUE[id].h * 0.93]], draw: rallye },
  { n: 'Tropiques', r: 2, teinte: '#ffffff', acc: '#ff6f61', use: 0.5, draw: tropiques },
  {
    n: 'Carpes',
    r: 3,
    modele: 'carpes',
    teinte: '#ffffff',
    acc: '#f2541b',
    steel: ['#e9c98a', 0.22, 0.9],
    use: 0,
    vernis: 1,
    // l'eau ondule et les voiles des carpes avec elle
    fx: `vec2 dv = vec2(sin(cm.y * 1.1 + uT * 1.7 + cm.x * 0.35) * 0.0016, sin(cm.x * 0.8 - uT * 2.3) * 0.0065); diffuseColor.rgb = texture2D(map, vMapUv + dv).rgb * uTeinte; leG = texture2D(uM, vMapUv + dv).b;
float ca = caustique(cm * 0.2, uT * 0.5); leE += vec3(0.35, 0.8, 0.75) * ca * 0.16;`,
    draw: carpes,
  },
  {
    n: 'Boréale',
    r: 3,
    modele: 'boreale',
    teinte: '#ffffff',
    acc: '#8ffbe0',
    lueur: 0.9,
    verre: ['#a8fff0', 0.42, '#1fc7a8', 0.5],
    steel: ['#dff4ff', 0.16, 0.8],
    use: 0.2,
    lum: 1.5,
    // l'aurore passe derrière les montagnes : seul le ciel a la moitié du canal « métal »
    fx: `float ciel = smoothstep(0.35, 0.47, leM); leM *= 1.0 - ciel; float av = bruit3(vec3(cm.x * 0.11 - uT * 0.1, uT * 0.12, 3.0)), ax = bruit3(vec3(cm.x * 0.9 + uT * 0.35, uT * 0.25, 9.0));
float ri = cm.y * 0.16 - av * 1.35; float rid = smoothstep(-0.55, 0.05, ri) * smoothstep(0.75, 0.05, ri) * (0.45 + 0.8 * ax);
leE += ciel * rid * mix(vec3(0.1, 1.0, 0.55), vec3(0.6, 0.2, 1.0), smoothstep(-0.1, 0.55, ri)) * 0.85; leG *= 0.55 + 0.45 * sin(uT * 2.2 + h21(floor(cm * 2.0)) * 40.0);`,
    draw: boreale,
  },
  {
    n: 'Paf !',
    r: 3,
    modele: 'paf',
    teinte: '#ffffff',
    acc: '#ff2f4a',
    dark: ['#111216', 0.55, 0.1],
    steel: ['#ffd400', 0.3, 0.1],
    use: 0,
    vernis: 0.6,
    sens: (id, B) => cases(id, B[0], B[1]).map(([c, h]) => [c, h]),
    // le trait tremble comme un dessin animé tourné à huit images par seconde
    trouble: `vec3 tb = vec3(cm * 0.75, floor(uT * 8.0) * 7.3); dt = vec2(bruit3(tb) - 0.5, bruit3(tb + 31.0) - 0.5) * 0.3;`,
    draw: paf,
  },
  {
    n: 'Cerisier',
    r: 3,
    modele: 'cerisier',
    teinte: '#ffffff',
    acc: '#ff9dbd',
    dark: ['#24141a', 0.6, 0.05],
    steel: ['#d8a85a', 0.25, 0.9],
    use: 0.25,
    // des pétales passent au vent
    fx: `for (int i = 0; i < 2; i++) { float k = float(i); vec2 pg = vec2(cm.x * 0.42 + uT * (0.55 + k * 0.25) + sin(cm.y * 0.5 + uT) * 0.15, cm.y * 0.55 + uT * (0.3 + k * 0.12)) + k * 5.3; vec2 pc = floor(pg), pf = fract(pg) - 0.5; float ph = h21(pc + k * 9.0);
vec2 pq = pf - (vec2(h21(pc + 2.1), h21(pc + 6.7)) - 0.5) * 0.5; float pa = uT * (1.0 + ph) + ph * 30.0; pq = mat2(cos(pa), -sin(pa), sin(pa), cos(pa)) * pq; float pe = step(0.55, ph) * (1.0 - smoothstep(0.85, 1.0, length(pq * vec2(7.5, 14.0 + 6.0 * sin(pa)))));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.24, 0.42), pe); leE += vec3(0.3, 0.05, 0.1) * pe; }`,
    draw: cerisier,
  },
  {
    n: 'Vitrail',
    r: 3,
    modele: 'vitrail',
    teinte: '#ffffff',
    acc: '#e8b765',
    verre: ['#ffd9a0', 0.4, '#c4122f', 0.4],
    dark: ['#15171c', 0.42, 0.7],
    steel: ['#e8b765', 0.24, 0.95],
    use: 0,
    vernis: 1,
    lum: 1.2,
    // un rayon de soleil traverse la nef : les verres s'allument sur son passage
    fx: `float ray = pow(0.5 + 0.5 * sin(cm.x * 0.1 + cm.y * 0.07 - uT * 0.75), 5.0) + 0.45 * pow(0.5 + 0.5 * sin(cm.x * 0.17 - cm.y * 0.1 + uT * 0.5), 7.0); leG *= 0.16 + 1.5 * ray * (0.75 + 0.25 * bruit3(vec3(cm * 1.4, 1.0)));`,
    draw: vitrail,
  },
];
