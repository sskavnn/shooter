/* Collection Contretemps : quatre armes au modèle unique, pensées comme des montres dont le temps s'est arrêté.
   Coques de céramique qui flottent autour d'un cœur lumineux, anneaux gradués qui tournent, cadran qui bat la seconde.
   Même gabarit que les armes d'origine : bouche, visée, prises et chargeur sont au même endroit. Rien ici ne change une partie.
   Repère des modèles, en centimètres : f vers l'avant, y vers le haut ; l'origine est la main droite. */
const PI2 = Math.PI * 2,
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  rond = (f, y, r, n = 28) => Array.from({ length: n }, (_, i) => [f + Math.cos((i / n) * PI2) * r, y + Math.sin((i / n) * PI2) * r]);

// ---------- pièces communes ----------
// bague autour du canon, arêtes cassées
const bague = (K, slot, ri, re, f1, f2, y, n = 40) => {
  const c = Math.min(0.14, (f2 - f1) * 0.3, (re - ri) * 0.4);
  for (const p of [[[f1, ri], [f1, re - c]], [[f1, re - c], [f1 + c, re]], [[f1 + c, re], [f2 - c, re]], [[f2 - c, re], [f2, re - c]], [[f2, re - c], [f2, ri]], [[f2, ri], [f1, ri]]]) K.la(slot, p, y, { n }); // prettier-ignore
};
// répète une pièce autour d'un axe parallèle au canon
const autour = (K, n, y, fn, a0 = 0) => {
  for (let i = 0; i < n; i++) {
    K.tourne = [a0 + (i / n) * PI2, y / 100];
    fn(i);
  }
  K.tourne = null;
};
// anneau gradué qui flotte autour du canon : douze repères, quatre lumineux ; il tourne sur son propre centre
const anneau = (K, nom, R, larg = 1.1) => {
  K.in(nom);
  bague(K, 'skin', R - 0.34, R, -larg / 2, larg / 2, 0);
  bague(K, 'dark', R - 0.5, R - 0.3, -larg / 2 + 0.16, larg / 2 - 0.16, 0);
  autour(K, 12, 0, (i) => K.bx(i % 3 ? 'dark' : 'acc', -larg * 0.3, larg * 0.3, R - 0.06, R + (i % 3 ? 0.04 : 0.16), i % 3 ? 0.12 : 0.34, { bev: 0.02 }));
};
// cadran sur le flanc : lunette graduée, fond sombre, deux aiguilles qui tournent autour de l'axe
const cadran = (K, f, y, R, x) => {
  for (const s of [-1, 1]) {
    K.ex('steel', rond(f, y, R), 0.5, { x: s * x, bev: 0.14, holes: [rond(f, y, R - 0.42).reverse()] });
    K.ex('dark', rond(f, y, R - 0.3), 0.3, { x: s * (x - 0.16), bev: 0.03 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI2,
        l = i % 3 ? 0.22 : 0.42,
        w = i % 3 ? 0.06 : 0.12,
        c = Math.cos(a),
        q = Math.sin(a),
        r2 = R - 0.52,
        r1 = r2 - l;
      K.ex(i % 3 ? 'steel' : 'acc', [[f + c * r1 + q * w, y + q * r1 - c * w], [f + c * r2 + q * w, y + q * r2 - c * w], [f + c * r2 - q * w, y + q * r2 + c * w], [f + c * r1 - q * w, y + q * r1 + c * w]], 0.14, { x: s * (x + 0.02), bev: 0.02 }); // prettier-ignore
    }
  }
  const aig = (nom, L, w, slot, dx) => {
    K.in(nom);
    for (const s of [-1, 1]) K.ex(slot, [[-w * 1.6, -L * 0.22], [w * 1.6, -L * 0.22], [w, 0], [w * 0.7, L * 0.8], [0, L], [-w * 0.7, L * 0.8], [-w, 0]], 0.1, { x: s * (x + dx), bev: 0.02 }); // prettier-ignore
  };
  aig('aigH', (R - 0.6) * 0.62, 0.13, 'steel', 0.12);
  aig('aigM', (R - 0.6) * 0.94, 0.085, 'acc', 0.2);
  for (const s of [-1, 1]) K.pin('gold', 0.2, 0, 0, 0.16, { x: s * (x + 0.26) });
  K.in('fixe');
};
// poignée : dos fluide, plaquettes de céramique posées sur un squelette sombre, un trait de lumière
const poignee = (K, haut = 1) => {
  K.ex('sub', [[2.3, haut], [1.8, -1.8], [0.9, -4], [-0.2, -7], [-1.5, -10.8], [-2, -11.9], [-6.5, -10.9], [-6.1, -8.8], [-4.6, -5.2], [-4, -2.6], [-4.6, -0.4], [-4, haut]], 2.6, { bev: 0.8 }); // prettier-ignore
  for (const s of [-1, 1]) {
    K.ex('skin', [[0.7, -2.2], [-3.1, -1.6], [-3.6, -3.4], [-2.1, -4.7], [-0.4, -5]], 0.55, { x: s * 1.28, bev: 0.24 }); // prettier-ignore
    K.ex('skin', [[-0.7, -5.7], [-2.4, -5.4], [-4, -4.3], [-5.3, -7.4], [-3.5, -8.6], [-1.6, -8.6]], 0.55, { x: s * 1.28, bev: 0.24 }); // prettier-ignore
    K.ex('skin', [[-1.8, -9.3], [-3.7, -9.3], [-5.5, -8.2], [-6, -10.1], [-2.4, -10.9]], 0.55, { x: s * 1.28, bev: 0.24 }); // prettier-ignore
    K.ex('acc', [[-0.35, -5.25], [-2.2, -5], [-3.75, -3.7], [-3.9, -4], [-2.3, -5.3], [-0.45, -5.5]], 0.3, { x: s * 1.24, bev: 0.03 }); // prettier-ignore
  }
};
const pontet = (K, f1, f2) =>
  K.ex('steel', [[f1 - 0.4, 0.8], [f2 + 0.6, 0.8], [f2 + 0.2, -1.6], [f2 - 1.4, -3.3], [f1 + 0.6, -3.5], [f1 - 0.5, -2.8]], 0.9, { holes: [[[f1 + 0.4, 0.2], [f1 + 0.4, -2.4], [f1 + 1, -2.9], [f2 - 1.7, -2.75], [f2 - 0.5, -1.4], [f2 - 0.2, 0.2]]], bev: 0.2 }); // prettier-ignore
const detente = (K, f) => {
  K.in('trig');
  K.ex('acc', [[f, 0.6], [f - 0.8, 0.6], [f - 0.8, -0.8], [f - 0.3, -1.9], [f + 0.5, -2.3], [f + 0.25, -1.6], [f, -0.8]], 0.6, { bev: 0.14 }); // prettier-ignore
  K.in('fixe');
};
/* Crosse détachée : la plaque flotte derrière un vide, deux arcs la guident. b : bas du talon. */
const crosse = (K, f0, f1, haut, b) => {
  K.la('acc', [[f0 - 4.6, 0], [f0 - 4.6, 0.42], [f0 + 1, 0.42]], haut - 2.4, { n: 14 });
  for (const y of [haut - 0.75, haut - 4.1]) K.la('steel', [[f0 - 6, 0.36], [f0 + 1, 0.36]], y, { n: 12 });
  K.in('crosse');
  K.ex('skin', [[f0 - 4.2, haut], [f0 - 3.4, haut - 4.9], [f0 - 7, haut - 6.6], [f1 + 4, b + 0.6], [f1 + 1.4, b], [f1 + 0.6, haut + 0.2], [f1 + 2.6, haut + 0.7], [f0 - 6, haut + 0.5]], 3.1, { holes: [[[f0 - 7.4, haut - 1.9], [f1 + 3.6, haut - 1.7], [f1 + 3.8, b + 3.6], [f0 - 7.6, haut - 5]]], bev: 0.62 }); // prettier-ignore
  K.ex('sub', [[f0 - 7.2, haut - 1.6], [f1 + 3.3, haut - 1.4], [f1 + 3.5, b + 3], [f0 - 7.4, haut - 5.4]], 1.5, { holes: [[[f0 - 8.4, haut - 2.4], [f1 + 4.6, haut - 2.3], [f1 + 4.8, b + 4.7], [f0 - 8.6, haut - 5]]], bev: 0.2 }); // prettier-ignore
  K.ex('rub', [[f1 + 1, b - 0.3], [f1 - 0.6, b + 0.2], [f1 - 1, haut - 5], [f1 - 0.8, haut + 0.1], [f1 + 1, haut + 0.6]], 3.5, { bev: 0.5 }); // prettier-ignore
  K.ex('acc', [[f0 - 6.6, haut - 0.9], [f1 + 3, haut - 0.65], [f1 + 3, haut - 0.95], [f0 - 6.6, haut - 1.2]], 3.16, { bev: 0.03 }); // prettier-ignore
  K.in('fixe');
};
// coque flottante : une par flanc, elles s'écartent quand l'arme s'éveille ou tire
const coques = (K, pts, w, x, o = {}, deco) => {
  for (const [n, s] of [['coqG', -1], ['coqD', 1]]) { // prettier-ignore
    K.in(n);
    K.ex('skin', pts, w, { x: s * x, bev: Math.min(0.3, w * 0.4), ...o, holes: s > 0 ? o.droite || o.holes || [] : o.holes || [] });
    deco?.(s);
  }
  K.in('fixe');
};

export const MODELES = {
  pistolet(K) {
    /* Une fourche : la glissière au-dessus, un rail dessous, et entre les deux le canon de lumière. */
    K.in('slide');
    K.xs('skin', [[-1.5, 5.75], [1.5, 5.75], [1.5, 6.4], [0.95, 7.3], [-0.95, 7.3], [-1.5, 6.4]], 7.4, 19.2, { bev: 0.14 });
    K.ex('skin', [[-5.6, 3.3], [6.6, 3.3], [8.4, 5.8], [8.4, 7.3], [-5, 7.3], [-6, 6.2]], 3, { bev: 0.34, holes: [rond(1.6, 5.1, 1.62).reverse()] }); // prettier-ignore
    K.ex('skin', [[17.2, 6], [19.2, 6], [19.8, 6.9], [19.2, 7.3], [17.2, 7.3]], 2.2, { bev: 0.24 }); // prettier-ignore
    for (let i = 0; i < 5; i++) K.ex('dark', [[-4.9 + i * 0.75, 3.9], [-4.6 + i * 0.75, 3.9], [-4 + i * 0.75, 6.4], [-4.3 + i * 0.75, 6.4]], 3.12, { bev: 0.03 }); // prettier-ignore
    K.bx('acc', 8.6, 18.6, 5.62, 5.8, 2.2, { bev: 0.03 });
    for (const f of [10, 12, 14, 16]) K.bx('dark', f, f + 0.24, 6, 6.7, 3.06, { bev: 0.02 });
    for (const x of [-0.78, 0.78]) K.ex('dark', [[-4.8, 7.1], [-2.8, 7.1], [-3.3, 8.2], [-4.8, 8.2]], 0.74, { x, bev: 0.08 }); // prettier-ignore
    K.bx('dark', -4.8, -2.8, 7.1, 7.45, 2.3, { bev: 0.06 });
    K.ex('dark', [[16, 7.1], [17.5, 7.1], [17.1, 8.1], [16.5, 8.1]], 0.6, { bev: 0.08 }); // prettier-ignore
    for (const x of [-0.8, 0.8]) K.ball('acc', 0.2, -4.85, 7.8, x);
    K.ball('acc', 0.19, 16.42, 7.72, 0);
    K.in('fixe');
    // canon de lumière, chemise ajourée, couronne à la bouche
    K.la('acc', [[7, 0], [7, 0.42], [19, 0.42], [19, 0]], 5.3, { n: 14 });
    K.bx('steel', 1.6, 7.8, 4, 6.4, 1.9, { bev: 0.3 });
    bague(K, 'steel', 0.6, 0.98, 8, 8.9, 5.3, 24);
    bague(K, 'steel', 0.5, 0.92, 18.3, 19.7, 5.3, 24);
    K.la('dark', [[19.05, 0.5], [18.9, 0]], 5.3);
    cadran(K, 1.6, 5.1, 1.55, 1.42);
    // rail du dessous et carcasse
    K.ex('skin', [[9.6, 1], [18.4, 1.3], [19.4, 2.3], [18.6, 3.2], [9.2, 3.2]], 2.5, { bev: 0.36 }); // prettier-ignore
    K.bx('acc', 10, 18, 3.12, 3.3, 1.5, { bev: 0.03 });
    for (const f of [11.4, 13.2, 15]) K.bx('dark', f, f + 0.9, 0.9, 1.7, 2.62, { bev: 0.05 });
    K.ex('sub', [[-6.6, 3.2], [11, 3.2], [10.6, 0.7], [9.8, 0.3], [2.4, 0.5], [2.2, 1], [-4.2, 1], [-5.6, 0.9], [-7.4, 2.4]], 2.7, { bev: 0.4 }); // prettier-ignore
    poignee(K);
    pontet(K, 3, 9);
    detente(K, 5.8);
    K.in('mag');
    K.ex('dark', [[1.4, 2], [-2, 2], [-4.2, -6.4], [-1.1, -7]], 1.7, { bev: 0.12, holes: [[[0.4, 1], [-2.1, -6], [-3.3, -5.6], [-1.3, 1]]] }); // prettier-ignore
    K.ex('acc', [[0.2, 0.8], [-1.2, 0.8], [-3.2, -5.6], [-2.2, -5.9]], 1.1, { bev: 0.2 }); // prettier-ignore
    K.la('gold', [[-1.6, 0.42], [0.6, 0.42], [1.4, 0.3], [1.9, 0]], 2.2, { n: 10 });
    K.ex('skin', [[-0.5, -7], [-6, -5.9], [-6.6, -7.2], [-6.1, -7.9], [-0.9, -8.9], [-0.3, -8.2]], 2.9, { bev: 0.4 }); // prettier-ignore
    anneau(K, 'a0', 1.36, 0.7);
    anneau(K, 'a1', 1.2, 0.6);
    return { muzzle: -0.2, fore: null, my: 0.053, mag0: [-0.05, 0.02], magB: [0, -0.082, 0.035], port: [0.02, 0.066, -0.05], course: 0.043, piv: { a0: [5.3, 11.6], a1: [5.3, 15.2], aigH: [5.1, 1.6], aigM: [5.1, 1.6] }, pos: { a0: 0, a1: 0 } }; // prettier-ignore
  },
  fusil(K) {
    /* Un diapason : deux longues branches encadrent un canon de lumière, trois anneaux flottent entre elles. */
    // âme sombre et coques écartées
    K.xs('dark', [[-1.15, 1.8], [1.15, 1.8], [1.15, 7.4], [-1.15, 7.4]], -9, 12.6, { bev: 0.1 }); // prettier-ignore
    K.bx('acc', -8.6, 12.2, 2.2, 2.45, 2.5, { bev: 0.03 });
    K.bx('acc', -8.6, 12.2, 6.85, 7.05, 2.5, { bev: 0.03 });
    coques(K, [[-9.8, 5.2], [-9, 2.2], [-4.6, 1.5], [9, 1.5], [12.8, 2.6], [13.8, 4.6], [12.6, 7], [-8.4, 7.3]], 0.95, 1.86, { holes: [rond(2.2, 4.4, 2.5).reverse()] }, (s) => { // prettier-ignore
      K.ex('sub', [[7, 2.6], [12, 3.2], [12.6, 4.4], [7.4, 3.9]], 0.2, { x: s * 2.32, bev: 0.05 }); // prettier-ignore
      K.ex('acc', [[-8.6, 5.7], [-3.2, 6.3], [-3.2, 6.55], [-8.5, 6]], 0.12, { x: s * 2.33, bev: 0.02 }); // prettier-ignore
      for (let i = 0; i < 4; i++) K.bx('dark', -8 + i * 1.1, -7.5 + i * 1.1, 3, 4.9, 0.1, { x: s * 2.33, bev: 0.02 });
    });
    cadran(K, 2.2, 4.4, 2.62, 1.76);
    // dessus plat, boîtier bas, puits de chargeur
    K.xs('skin', [[-2, 7.2], [2, 7.2], [1.3, 8.1], [-1.3, 8.1]], -8.8, 13.2, { bev: 0.14 }); // prettier-ignore
    K.ex('sub', [[-8.6, 2], [12.2, 2], [12.4, -1.6], [11, -2.9], [4.2, -2.5], [3.8, -0.4], [-3, -0.3], [-6, 0.6]], 3.1, { bev: 0.42 }); // prettier-ignore
    K.ex('skin', [[3.8, -1.2], [12.6, -1.6], [12.2, -3.4], [10.6, -3.5], [4.4, -3.1]], 3.9, { bev: 0.36 }); // prettier-ignore
    poignee(K);
    pontet(K, 0.4, 4.8);
    detente(K, 3.6);
    // branches : larges à la racine, effilées, évidées, une ligne de lumière à l'intérieur
    K.ex('skin', [[12.4, 7.9], [12.4, 6.5], [20, 6.3], [50, 6.9], [57.4, 7.4], [55.6, 8.15], [30, 8.3]], 2.7, { bev: 0.42 }); // prettier-ignore
    K.ex('skin', [[12.4, 3.4], [12.4, 1.6], [16, 0.7], [30, 0.5], [47, 1.5], [54.6, 2.6], [50, 3.15], [20, 3.5]], 2.9, { bev: 0.5, holes: [[[36, 1.5], [36, 2.6], [46, 2.6], [45, 1.9]]] }); // prettier-ignore
    K.bx('acc', 14, 50, 6.24, 6.42, 0.9, { bev: 0.03 });
    K.bx('acc', 14, 50, 3.36, 3.56, 0.9, { bev: 0.03 });
    for (const f of [17, 21, 25, 29, 33]) K.ex('dark', [[f, 0.9], [f + 1.7, 0.9], [f + 2.3, 2.6], [f + 0.6, 2.6]], 3, { bev: 0.04 }); // prettier-ignore
    for (let i = 0; i < 12; i++) K.bx(i % 3 ? 'dark' : 'acc', 16 + i * 3, 16.24 + i * 3, 7.1, i % 3 ? 7.6 : 7.9, 2.78, { bev: 0.02 });
    // canon de lumière et couronne détachée
    K.la('acc', [[12, 0], [12, 0.5], [57, 0.36], [57, 0]], 5, { n: 16 });
    bague(K, 'steel', 0.75, 1.5, 12.5, 14, 5);
    bague(K, 'steel', 0.6, 1.15, 53, 56, 5);
    K.la('dark', [[56.4, 0.55], [65.4, 0.55]], 5);
    K.la('dark', [[65.45, 0.56], [64.8, 0]], 5);
    K.in('couronne');
    bague(K, 'skin', 0.72, 1.5, 58.6, 60.2, 5);
    bague(K, 'skin', 0.72, 1.32, 64.4, 66, 5);
    autour(K, 4, 5, () => K.ex('steel', [[59.6, 6], [65, 6], [65, 6.35], [59.6, 6.5]], 0.5, { bev: 0.1 }), 0.785); // prettier-ignore
    autour(K, 4, 5, () => K.bx('acc', 60.6, 64, 5.86, 6.02, 0.3, { bev: 0.03 }));
    K.in('fixe');
    // viseur : même fenêtre que l'original, cadre fin comme une lunette de montre
    K.xs('dark', [[-1.5, 8], [1.5, 8], [1.7, 9.2], [-1.7, 9.2]], -3, 10, { bev: 0.12 }); // prettier-ignore
    K.ex('skin', [[-1.9, 9.1], [9.4, 9.1], [11.4, 9.9], [10.4, 11.2], [5.2, 11.2], [3.6, 10.1], [-1.9, 10.1]], 4.2, { bev: 0.36 }); // prettier-ignore
    K.xs('dark', [[-2.06, 9.8], [2.06, 9.8], [2.06, 10.36], [-2.06, 10.36]], -1.9, 3, { bev: 0.08 }); // prettier-ignore
    for (const x of [-2.12, 2.12]) K.ex('skin', [[-1.4, 9.5], [4.4, 9.5], [2.6, 13.95], [-1.7, 13.95]], 0.26, { x, bev: 0.1, holes: [[[2.2, 10.6], [2.8, 10.6], [1.7, 13.2], [1.2, 13.2]]] }); // prettier-ignore
    K.xs('skin', [[-2.24, 13.74], [2.24, 13.74], [1.9, 14.08], [-1.9, 14.08]], -1.8, 2.4, { bev: 0.08 }); // prettier-ignore
    K.bx('acc', 5.4, 10.2, 10.1, 10.3, 4.26, { bev: 0.03 });
    for (const f of [7, 8.6]) K.pin('steel', 0.5, f, 10.75, 4.36);
    K.vitre('oeil', -1.35, 1.98, 10.38, 13.72);
    crosse(K, -9.2, -28, 7.2, -4.4);
    K.in('slide');
    K.bx('steel', 3.6, 6.4, 5.7, 6.4, 1, { x: -2.3, bev: 0.14 });
    K.ex('steel', [[3.2, 5.5], [5.4, 5.5], [6.8, 6.1], [5.4, 6.7], [3.2, 6.7]], 1.2, { x: -3, bev: 0.3 }); // prettier-ignore
    K.bx('acc', 3.6, 5.4, 6, 6.2, 1.24, { x: -3, bev: 0.03 });
    K.in('mag');
    K.ex('dark', [[-2.9, 3.4], [2.7, 3.4], [3.3, -2.6], [5.2, -10], [4.6, -11], [-0.6, -11.8], [-1.4, -11], [-2.3, -6.4], [-2.7, -2.6]], 2.4, { bev: 0.3, holes: [[[2.2, 0], [2.6, -3], [4, -8.8], [0, -9.4], [-1.2, -6], [-1.8, -2.6], [-1.9, 0]]] }); // prettier-ignore
    K.ex('verre', [[2, 0], [2.4, -3], [3.8, -8.8], [0.1, -9.3], [-1.1, -6], [-1.7, -2.6], [-1.8, 0]], 2.1, { bev: 0.1 }); // prettier-ignore
    for (let i = 0; i < 6; i++) K.la(i ? 'acc' : 'gold', [[-1.5 + i * i * 0.05, 0], [-1.5 + i * i * 0.05, 0.46], [0.9 + i * 0.18, 0.46], [1.9 + i * 0.22, 0]], i ? 0.6 - i * 1.55 : 3.5, { n: 10 }); // prettier-ignore
    K.ex('skin', [[-1.2, -10.4], [5.4, -9.7], [5.6, -11.4], [4.8, -12.2], [-0.6, -12.9], [-1.5, -12.2]], 2.9, { bev: 0.36 }); // prettier-ignore
    anneau(K, 'a0', 1.55, 1);
    anneau(K, 'a1', 1.5, 1);
    anneau(K, 'a2', 1.62, 1.2);
    return { muzzle: -0.66, fore: -0.225, fy: 0.012, my: 0.05, mag0: [-0.035, -0.076], magB: [0, -0.12, -0.022], port: [0.026, 0.052, -0.045], course: 0.05, piv: { a0: [5, 20], a1: [5, 30], a2: [5, 42], aigH: [4.4, 2.2], aigM: [4.4, 2.2] } }; // prettier-ignore
  },
  pompe(K) {
    /* Trois canons serrés par des bagues, un barillet de lumière qui avance d'un cran à chaque coup de pompe. */
    K.xs('dark', [[-1.1, 0.8], [1.1, 0.8], [1.1, 7.2], [-1.1, 7.2]], -8, 13, { bev: 0.1 }); // prettier-ignore
    coques(K, [[-9, 4.6], [-8, 1.4], [-4, 0.7], [-0.4, 0.7], [-0.4, 6.9], [-7.6, 6.9]], 0.95, 1.78, {}, (s) => { // prettier-ignore
      K.ex('acc', [[-7.6, 5.2], [-1.4, 5.8], [-1.4, 6.05], [-7.5, 5.5]], 0.12, { x: s * 2.25, bev: 0.02 }); // prettier-ignore
      for (let i = 0; i < 4; i++) K.bx('dark', -6.6 + i * 1.2, -6.1 + i * 1.2, 2, 4.4, 0.1, { x: s * 2.25, bev: 0.02 });
    });
    K.xs('skin', [[-2, 6.7], [2, 6.7], [1.3, 7.9], [-1.3, 7.9]], -7.6, 14, { bev: 0.16 }); // prettier-ignore
    K.ex('skin', [[10.4, 0.6], [13.4, 1.2], [14.6, 3.4], [14.6, 6.8], [10.4, 6.8]], 4, { bev: 0.4 }); // prettier-ignore
    K.ex('sub', [[-7, 1.4], [12.8, 1.2], [12.2, 0], [4, -0.3], [-3, -0.2]], 2.9, { bev: 0.36 }); // prettier-ignore
    poignee(K);
    pontet(K, 0.4, 5);
    detente(K, 3.7);
    // barillet : six chambres, il dépasse des deux flancs
    K.in('barillet');
    bague(K, 'steel', 0.4, 2.95, -4.7, -4.1, 0);
    bague(K, 'steel', 0.4, 2.95, 4.1, 4.7, 0);
    autour(K, 6, 0, () => {
      K.la('acc', [[-4, 0], [-4, 0.78], [4, 0.78], [4, 0]], 1.92, { n: 14 });
      K.la('verre', [[-4.05, 0.95], [4.05, 0.95]], 1.92, { n: 14 });
      K.la('gold', [[-4.75, 0], [-4.75, 0.7], [-4.6, 0.7]], 1.92, { n: 14 });
    });
    autour(K, 6, 0, () => K.bx('skin', -4, 4, 2.2, 3.05, 0.7, { bev: 0.16 }), 0.5236);
    K.in('fixe');
    // canons
    for (const [x, y] of [[0, 6.75], [-1.12, 4.95], [1.12, 4.95]]) { // prettier-ignore
      K.la('dark', [[13.6, 0.95], [61.4, 0.86], [61.4, 0.55], [60, 0.5], [60, 0]], y, { x, n: 16 });
      K.la('acc', [[60.1, 0.5], [60.02, 0]], y, { x, n: 14 });
      K.la('steel', [[59.2, 0.88], [59.4, 1.02], [61.6, 1.02], [61.9, 0.86], [61.9, 0.58]], y, { x, n: 16 });
    }
    K.la('acc', [[14, 0.3], [59, 0.3]], 5.55, { n: 8 });
    for (const f of [40.6, 50]) {
      K.ex('skin', [[f, 2.9], [f + 2.4, 3.1], [f + 3, 5], [f + 2, 7.9], [f - 0.6, 7.9], [f - 0.8, 5]], 4.5, { bev: 0.6 }); // prettier-ignore
      K.bx('acc', f + 0.9, f + 1.15, 3.4, 7.5, 4.58, { bev: 0.03 });
    }
    // tube et guide de la pompe
    K.la('sub', [[13, 1.1], [50, 1.1], [51, 0.7], [51, 0]], 2.2);
    K.la('steel', [[49, 1.12], [49.2, 1.4], [51.6, 1.4], [52.4, 0.9], [52.4, 0]], 2.2);
    // visée : mêmes repères que l'original
    K.xs('dark', [[-0.9, 7.8], [0.9, 7.8], [0.7, 9.3], [-0.7, 9.3]], -5, -1.6, { bev: 0.1 }); // prettier-ignore
    K.la('steel', [[-4.1, 0.95], [-4.1, 1.38], [-3.1, 1.38], [-3.1, 0.95], [-4.1, 0.95]], 10.45);
    K.ex('steel', [[56.2, 7.6], [59.8, 7.6], [58.6, 10.1], [57.8, 10.1]], 0.7, { bev: 0.1 }); // prettier-ignore
    K.ball('acc', 0.42, 57.9, 10.35, 0);
    crosse(K, -8.4, -28.2, 6.8, -5);
    K.in('slide');
    K.bx('steel', -1.6, -0.6, 3.4, 5.6, 0.4, { x: 1.36, bev: 0.12 });
    K.in('pump');
    const fu = [[-2.1, 0.8], [-1.3, -0.5], [1.3, -0.5], [2.1, 0.8], [2.1, 3], [1.2, 3.5], [-1.2, 3.5], [-2.1, 3]]; // prettier-ignore
    K.xs('sub', fu, 20.6, 36.6, { bev: 0.4 });
    for (let i = 0; i < 4; i++) K.xs('skin', fu.map(([x, y]) => [x * 1.13, 1.4 + (y - 1.4) * 1.12]), 21 + i * 4, 23.9 + i * 4, { bev: 0.36 }); // prettier-ignore
    for (let i = 0; i < 3; i++) K.xs('acc', fu.map(([x, y]) => [x * 1.03, 1.4 + (y - 1.4) * 1.03]), 24.2 + i * 4, 24.7 + i * 4, { bev: 0.04 }); // prettier-ignore
    for (const x of [-1.7, 1.7]) K.bx('steel', 12, 21, 2, 2.5, 0.28, { x, bev: 0.05 });
    K.in('mag');
    K.la('acc', [[-1.4, 0.86], [3.4, 0.86], [3.8, 0.5], [3.8, 0]], 0, { n: 16 });
    K.la('gold', [[-2.6, 0], [-2.6, 1], [-2.3, 1], [-2.3, 0.94], [-1.3, 0.94]], 0, { n: 16 });
    for (const f of [0, 1.4, 2.8]) bague(K, 'skin', 0.84, 0.96, f, f + 0.5, 0, 16);
    return { muzzle: -0.63, fore: -0.285, fy: -0.007, my: 0.059, mag0: [-0.02, -0.07], port: [0.026, 0.05, -0.045], course: 0.075, piv: { barillet: [3.7, 5.2] } }; // prettier-ignore
  },
  sniper(K) {
    /* Une aiguille : deux rails qui s'affinent, cinq anneaux de plus en plus petits, le canon de lumière au milieu. */
    K.ex('skin', [[-9, 4], [-8.4, 0.8], [-3, -0.3], [5.6, -0.3], [8.6, -2.2], [13, -2.2], [21, -1], [34, 0.8], [40, 2.4], [36, 3.9], [20, 4.2]], 3.7, { bev: 0.7, holes: [[[15, 0], [15, 2.4], [31, 2.8], [25, 0.6]]] }); // prettier-ignore
    K.ex('sub', [[14.6, -0.3], [14.6, 2.7], [32, 3.1], [25.4, 0.2]], 1.4, { bev: 0.1, holes: [[[16.4, 1], [16.4, 1.9], [26, 2.1], [23.6, 1.2]]] }); // prettier-ignore
    for (const s of [-1, 1]) {
      K.ex('acc', [[-7.6, 1.9], [12, 1.5], [12, 1.75], [-7.6, 2.15]], 0.12, { x: s * 1.84, bev: 0.02 }); // prettier-ignore
      K.ex('sub', [[8.6, -1.4], [12.8, -1.4], [12.8, 0.8], [7.4, 0.8]], 0.2, { x: s * 1.84, bev: 0.05 }); // prettier-ignore
    }
    // boîtier rond, fenêtre à droite : la culasse coulisse dedans
    K.la('steel', [[-9, 0], [-9, 1.7], [-8.6, 1.95], [0.8, 1.95], [0.8, 1.2]], 5.3);
    K.la('steel', [[10.4, 1.2], [10.4, 1.95], [18.6, 1.95], [19.2, 1.5], [19.2, 0.6]], 5.3);
    K.xs('steel', [[-1.9, 4.2], [-0.4, 3.6], [0.4, 3.6], [0.4, 4], [-1.2, 5], [-1, 6.4], [0.3, 7], [0.2, 7.25], [-1.2, 6.8], [-1.95, 5.6]], 0.6, 10.6, { bev: 0.03 }); // prettier-ignore
    K.la('acc', [[0.6, 0.7], [10.6, 0.7]], 5.3);
    bague(K, 'skin', 1.9, 2.25, 14, 17.6, 5.3);
    autour(K, 12, 5.3, (i) => K.bx(i % 3 ? 'dark' : 'acc', 14.8, 16.8, 7.5, 7.66, i % 3 ? 0.14 : 0.4, { bev: 0.02 }));
    poignee(K);
    pontet(K, 0.6, 5.2);
    detente(K, 3.9);
    // rails et canon de lumière
    for (const s of [-1, 1]) {
      K.ex('skin', [[18, 4.1], [18, 6.5], [60, 6], [89, 5.55], [89, 4.95], [60, 4.6]], 0.7, { x: s * 1.05, bev: 0.22 }); // prettier-ignore
      K.bx('acc', 20, 88, 5.14, 5.28, 0.1, { x: s * 0.7, bev: 0.02 });
      for (let i = 0; i < 14; i++) K.bx(i % 4 ? 'dark' : 'acc', 22 + i * 4.6, 22.25 + i * 4.6, 5.05, i % 4 ? 5.45 : 5.75, 0.08, { x: s * 1.4, bev: 0.02 });
    }
    K.la('acc', [[18, 0.4], [92, 0.26]], 5.2, { n: 12 });
    K.in('couronne');
    bague(K, 'skin', 0.6, 1.5, 89.6, 91.2, 5.2);
    autour(K, 3, 5.2, () => { K.ex('skin', [[90.4, 6.1], [99, 6], [98, 6.6], [92.6, 7.5], [90.4, 7.2]], 0.8, { bev: 0.24 }); K.bx('acc', 91.4, 98, 5.92, 6.08, 0.3, { bev: 0.03 }); }); // prettier-ignore
    K.la('dark', [[91, 0.62], [98.6, 0.62], [98.9, 0.5], [98, 0]], 5.2);
    K.in('fixe');
    // lunette : trois bagues et deux verres, reliés par deux tiges ; rien d'autre
    K.ex('dark', [[2, 7], [12.6, 7], [11.6, 9.4], [3, 9.4]], 1.7, { bev: 0.3, holes: [[[4.4, 7.7], [4.8, 8.8], [9.8, 8.8], [10.2, 7.7]]] }); // prettier-ignore
    K.la('sub', [[-7.6, 1.5], [-7.4, 1.72], [18, 1.5], [24, 2.3]], 11.2, { n: 28 });
    bague(K, 'skin', 1.62, 2.25, -8.2, -5.4, 11.2);
    bague(K, 'skin', 1.4, 1.95, 1.6, 4.2, 11.2);
    bague(K, 'skin', 1.4, 1.95, 10.8, 13.4, 11.2);
    bague(K, 'skin', 2.25, 2.85, 23.4, 29.6, 11.2);
    autour(K, 12, 11.2, (i) => K.bx(i % 3 ? 'dark' : 'acc', 25, 27.4, 14, 14.14, i % 3 ? 0.16 : 0.44, { bev: 0.02 }));
    bague(K, 'steel', 1.6, 2.4, 29.4, 30, 11.2);
    K.cy('lens', 2.25, 29.2, 29.3, 11.2);
    K.cy('lens', 1.66, -8.06, -8, 11.2);
    for (const [x, up, y] of [[0, true, 13.2], [1.95, false, 11.2]]) K.pin('steel', 1.05, 7.4, y, 1.5, { x, up }); // prettier-ignore
    K.pin('acc', 0.8, 7.4, 14, 0.2, { up: true });
    crosse(K, -9, -31.2, 6.8, -5.8);
    K.in('bolt'); // origine : l'axe du boîtier
    K.la('steel', [[-13.5, 0], [-13.5, 0.75], [-12.6, 1.1], [-9, 1.1], [-8.8, 0.95], [6.2, 0.95], [6.4, 0]], 0);
    for (let i = 0; i < 3; i++) K.pin('acc', 0.16, -1 + i * 2.2, 0.55, 1.7);
    K.ex('steel', [[-8.6, -0.5], [-7, -0.5], [-7, 0.5], [-8.6, 0.5]], 3.4, { x: 1.7, bev: 0.2 }); // prettier-ignore
    K.la('steel', [[-8.3, 0.42], [-7.3, 0.42]], 0, { x: 3.6, n: 10 });
    K.ball('skin', 1.15, -8, -0.3, 4.4);
    anneau(K, 'a0', 4, 1.9);
    anneau(K, 'a1', 3.4, 1.6);
    anneau(K, 'a2', 2.9, 1.4);
    anneau(K, 'a3', 2.5, 1.2);
    anneau(K, 'a4', 2.15, 1.1);
    return { muzzle: -0.99, fore: -0.3, fy: -0.004, my: 0.052, bolt0: [0.053, 0], port: [0.026, 0.056, -0.05], piv: { a0: [5.2, 44], a1: [5.2, 54.5], a2: [5.2, 64], a3: [5.2, 73], a4: [5.2, 81.5] } }; // prettier-ignore
  },
};

// ---------- vie ----------
/* Fait vivre l'arme : les coques respirent et s'ouvrent, les anneaux tournent, l'aiguille bat la seconde.
   e : { t, dt, stade (0 à 3), choc (0 à 1, juste après un tir), u (avancement de la recharge ou -1), pk (pompe), vise, insp (0 à 1) } */
export function vit(g, e) {
  const u = g.userData,
    D = (u.vie ||= { k: 0, a: 0, c: 0, cran: 0, pk: 0 }),
    lent = 1 - Math.exp(-7 * e.dt),
    rem = e.u >= 0 && e.u < 1 ? Math.sin(Math.PI * cl(e.u / 0.8)) : 0; // pendant la recharge, tout tourne à l'envers
  D.c = Math.max(e.choc, D.c - e.dt * 4.5);
  D.k += ([0.12, 0.35, 0.62, 1][e.stade | 0] * (1 - 0.7 * e.vise) + 0.5 * rem + 1.9 * e.insp - D.k) * lent;
  D.a += e.dt * (0.7 + 1.1 * (e.stade | 0) + 26 * D.c - 13 * rem);
  const k = D.k + 0.75 * D.c,
    souffle = 0.0007 * Math.sin(e.t * 1.7);
  if (u.coqG) {
    const o = 0.045 * e.insp; // à l'inspection, tout s'écarte pour montrer le cœur
    u.coqG.position.set(-0.0095 * k - souffle - o, 0.2 * o, 0);
    u.coqD.position.set(0.0095 * k + souffle + o, 0.2 * o, 0);
    u.coqG.rotation.y = -0.05 * k * (1 - 0.5 * e.insp);
    u.coqD.rotation.y = 0.05 * k * (1 - 0.5 * e.insp);
  }
  if (u.crosse) u.crosse.position.set(0, 0.001 * Math.sin(e.t * 1.3), 0.004 * k + 0.055 * e.insp);
  if (u.couronne) {
    u.couronne.position.z = -0.008 * k - 0.02 * D.c - 0.075 * e.insp;
    if (!u.couronne.userData.y) u.couronne.userData.y = u.my;
    u.couronne.rotation.z = 0; // l'axe n'est pas l'origine : elle avance, elle ne tourne pas
  }
  for (let i = 0; i < 5; i++) {
    const a = u['a' + i];
    if (!a) break;
    const p = u.piv['a' + i],
      s = i % 2 ? -1 : 1;
    a.rotation.set(0.1 * k * Math.sin(e.t * 1.1 + i * 1.9), 0.12 * k * Math.cos(e.t * 0.9 + i * 1.3), s * D.a * (1 - i * 0.09));
    a.position.set(0, p[0] / 100 + 0.0012 * k * Math.sin(e.t * 1.5 + i), -p[1] / 100 + 0.006 * k * Math.sin(e.t * 0.8 + i * 2.1) - 0.014 * D.c * (i + 1) * 0.5);
    a.scale.setScalar(1 + 0.1 * Math.min(1, k) + 0.75 * e.insp);
  }
  if (u.aigM) {
    // la trotteuse saute d'un cran par seconde ; pendant la recharge, elle remonte le temps
    const T = Math.floor(e.t) + Math.min(1, (e.t % 1) * 9);
    D.r = (D.r || 0) + e.dt * 15 * rem;
    u.aigM.rotation.x = (T / 12) * PI2 - D.r - D.c * 0.8;
    u.aigH.rotation.x = (T / 144) * PI2 - D.r / 12;
  }
  if (u.barillet) {
    if (e.pk < 0.3 && D.pk >= 0.3) D.cran++;
    D.pk = e.pk;
    D.rz = (D.rz || 0) + ((D.cran * PI2) / 6 - (D.rz || 0)) * (1 - Math.exp(-16 * e.dt));
    u.barillet.rotation.z = D.rz + e.t * 0.12 * (e.stade | 0) * 0 - e.insp * 6 - rem * 3;
    u.barillet.scale.setScalar(1 + 0.05 * Math.min(1.4, k) + 0.25 * e.insp);
    u.barillet.position.y = u.piv.barillet[0] / 100 - 0.05 * e.insp;
  }
}
// remet les pièces à leur place : vignettes, arme posée
export function repos(g) {
  const u = g.userData;
  for (const n in u.piv || {}) u[n]?.position.set(0, u.piv[n][0] / 100, -u.piv[n][1] / 100);
}
