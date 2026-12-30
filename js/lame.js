/* La lame (essai, arène seulement). Elle prend la place du pistolet dans la main droite : même poignée, donc mêmes doigts.
   Dans le repère de l'arme, la lame sort du poing vers le haut, un peu vers l'avant (AXE) ; le fil regarde devant (FIL).
   Tous les gestes sont décrits par deux directions, b : la lame, e : le fil, et une place o de la main
   (x à droite, y en haut, z devant), les mêmes à la première personne et vus de dehors. */
import * as THREE from 'three';
import { FINISH } from './skins.js';
const C = 0.407,
  S = 0.913, // la lame est penchée de 24° vers l'avant
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  sm = (t) => ((t = cl(t)), t * t * (3 - 2 * t)),
  part = (u, a, b) => cl((u - a) / (b - a));
export const LAME = {
  coup: 0.3, // durée d'un coup (s)
  repos: 0.4, // d'un coup au suivant
  de: 0.16, // le tranchant est dangereux de 16 à 62 % du geste
  a: 0.62,
  portee: 1.25, // au-delà du corps
  angle: 62,
  rate: 0.5, // coup dans le vide : ralenti pendant ce temps
  lent: 0.62,
  vite: 1.16, // course, lame en main
  dash: 0.2, // durée du dash (s)
  long: 4.6, // sa longueur (m)
  charge: 3, // retour du dash ; tout de suite après une élimination
};
/* La parade, lame en main. Une seule horloge (par, en secondes) dit où en est la main, chez soi comme chez les autres :
   0 à duree : la garde levée, puis ouverte si rien n'est venu ; 1 à 1 + riposte : parade réussie ; 2 à 2 + sonne : sonné par celle d'un autre. */
export const PARADE = {
  fenetre: 0.25, // un coup reçu pendant ce temps est paré
  duree: 0.75, // fenêtre, puis 0,5 s ouvert : ni coup, ni parade, ni changement d'arme
  riposte: 0.3, // le geste de la parade réussie ; on peut frapper tout de suite
  sonne: 0.6, // l'attaquant paré ne peut ni frapper, ni tirer, ni esquiver
  face: 0.17, // de face, jusqu'à 80° de part et d'autre ; jamais dans le dos
  lent: 0.45, // vitesse de celui qui est sonné
};
/* ----- les quatre modèles : mêmes règles, seuls l'allure et les gestes changent -----
   En centimètres. s : le long du poing vers le pouce, t : vers les phalanges. */
const O = [-1.4, 0.4],
  p = (s, t) => [O[0] + C * s + S * t, O[1] + S * s - C * t],
  q = (l) => l.map(([s, t]) => p(s, t)),
  pInv = (s, t) => p(-13 - s, t),
  inv = (l) => l.map(([s, t]) => pInv(s, t)),
  rond = (s, t, r, n = 18, a0 = 0) => [...Array(n)].map((_, i) => { const a = a0 + (i / n) * Math.PI * 2; return [s + r * Math.cos(a), t + r * Math.sin(a)]; }), // prettier-ignore
  FIN = { muzzle: -0.12, fore: null, my: 0.05, mag0: [-0.05, 0.02], magB: [0, -0.082, 0.035], port: [0.02, 0.066, -0.05], course: 0 };
// une détente cachée : l'arme en a toujours une
const vide = (K, t = 0) => { K.in('trig'); K.ex('dark', q([[-3, t - 0.3], [-2.4, t - 0.3], [-2.4, t + 0.3], [-3, t + 0.3]]), 1, { bev: 0.1 }); K.in('fixe'); return { ...FIN }; }; // prettier-ignore
export const NOMS = ['Sabre', 'Griffe', 'Papillon', 'Éventail'],
  DITS = ['Longue lame, prise inversée', 'Tourne autour de l’index', 'Deux manches, une lame', 'S’ouvre d’un geste'];
export const TEINTES = {
  pistolet5: { skin: '#f3f8fb', sub: '#16324f', acc: '#5fe3ff', metal: 0.35, rough: 0.24, lueur: 1.1 },
  pistolet6: { skin: '#ff7a3d', sub: '#3a1c22', acc: '#ffd36a', metal: 0.3, rough: 0.26, lueur: 1.2 },
  pistolet7: { skin: '#a6ec3f', sub: '#17302c', acc: '#eaffd2', metal: 0.5, rough: 0.22, lueur: 0.7 },
  pistolet8: { skin: '#fff4f7', sub: '#b8325e', acc: '#ff9dc0', metal: 0.12, rough: 0.34, lueur: 0.9 },
};
const RUBAN = ['#5fe3ff', '#ffb052', '#b8ff6a', '#ff9dc0'];
// le sabre se tient à l'envers : la lame sort du côté du petit doigt
const sabre = (K) => {
  const q = inv, p = (s, t) => pInv(s, t); // prettier-ignore
  K.in('fixe');
  // poignée : âme, gaine quadrillée, pommeau
  K.ex('sub', q([[-13.4, -1.5], [-13.4, 1.4], [-9, 1.75], [-4.5, 1.45], [-0.4, 1.7], [-0.4, -1.7], [-5, -1.5], [-9, -1.7]]), 2.5, { bev: 0.75 }); // prettier-ignore
  for (let i = 0; i < 7; i++) K.ex('rub', q([[-12 + i * 1.6, -1.55], [-11.2 + i * 1.6, -1.6], [-10.6 + i * 1.6, 1.55], [-11.4 + i * 1.6, 1.6]]), 2.72, { bev: 0.12 }); // prettier-ignore
  K.ex('skin', q([[-16, -0.9], [-15.4, 1.9], [-13.2, 1.7], [-13.2, -1.8], [-14.8, -2]]), 2.7, { bev: 0.5 }); // prettier-ignore
  K.pin('acc', 0.55, ...p(-14.4, 0), 2.86);
  // garde : un bec vers le fil, un ergot vers le dos
  K.ex('skin', q([[-0.7, -3], [1.4, -3.6], [2.4, -1.9], [2.6, 2.2], [1.6, 4.6], [0.2, 5.4], [0.5, 3.4], [-0.6, 2]]), 2.9, { bev: 0.42 }); // prettier-ignore
  // lame : dos épais, corps ajouré, fil de lumière
  K.ex('steel', q([[2, -2.6], [22, -3], [40, -3], [56, -2.3], [65, 0.9], [57, -0.1], [40, -0.9], [6, -0.7], [2, -0.8]]), 0.95, { bev: 0.24 }); // prettier-ignore
  K.ex('skin', q([[2, -1.2], [40, -1.2], [57.5, -0.4], [62, 0.9], [55, 2.2], [40, 2], [10, 2.2], [2, 2.6]]), 0.62, { bev: 0.16, holes: [q([[8, -0.1], [24, -0.1], [25.7, 0.5], [24, 1.1], [8, 1.2]]), q([[28.5, -0.1], [38, -0.05], [39.2, 0.45], [38, 1], [28.5, 1.1], [27.4, 0.5]])] }); // prettier-ignore
  K.ex('acc', q([[4, 2.2], [10, 2], [40, 1.8], [55, 2], [61.5, 1], [65.2, 1], [59.5, 3.5], [50, 4], [30, 3.6], [10, 3.7], [5, 4]]), 0.22, { bev: 0.07 }); // prettier-ignore
  return vide(K);
};
// la griffe : tenue à l'envers, l'index dans l'anneau ; elle tourne autour du doigt
const AN = [5.2, 0.6];
const griffe = (K) => {
  K.in('fixe');
  K.ex('skin', q(rond(...AN, 3.1, 24)), 1.5, { bev: 0.4, holes: [q(rond(...AN, 1.75, 20))] });
  K.ex('acc', q(rond(...AN, 2.55, 24)), 1.62, { bev: 0.05, holes: [q(rond(...AN, 2.25, 24))] });
  K.ex('sub', q([[2.8, -1.6], [2.6, 2.4], [-1.5, 1.9], [-5, 2.5], [-9, 2.2], [-11.4, 2.9], [-11.6, -2.3], [-7, -2.4], [-2, -1.9]]), 2.3, { bev: 0.7 }); // prettier-ignore
  for (const [a, b] of [[-1, 0], [-5, 0.1], [-9, 0.2]]) K.pin('steel', 0.45, ...p(a, b), 2.5); // prettier-ignore
  for (let i = 0; i < 5; i++) K.ex('rub', q([[0.6 - i * 2.2, -1.95], [-0.4 - i * 2.2, -2.05], [-0.7 - i * 2.2, -0.7], [0.3 - i * 2.2, -0.7]]), 2.42, { bev: 0.1 }); // prettier-ignore
  // lame en croc : dos strié, corps, fil intérieur lumineux
  const dos = [[-11.2, -2.6], [-16, -2.1], [-20.5, 0.2], [-24.6, 4.4], [-26.8, 9.8], [-26.6, 16.6]], fil = [[-24.6, 11.6], [-22, 7.8], [-18.4, 5], [-14.6, 3.5], [-11.2, 3.2]]; // prettier-ignore
  K.ex('skin', q([...dos, ...fil]), 0.72, { bev: 0.2, holes: [q(rond(-15.2, 0.6, 0.95, 14)), q(rond(-18.6, 2, 0.75, 14)), q(rond(-21.3, 4.3, 0.55, 12))] }); // prettier-ignore
  K.ex('steel', q([[-11.2, -2.9], [-16, -2.5], [-20.8, -0.2], [-25, 4.2], [-27.3, 9.8], [-26.8, 17], [-26, 10], [-23.9, 5.2], [-20, 1.2], [-15.8, -1.1], [-11.2, -1.5]]), 1.02, { bev: 0.22 }); // prettier-ignore
  K.ex('acc', q([[-26.7, 16.9], [-24.9, 11.2], [-22.3, 7.4], [-18.6, 4.6], [-14.7, 3.1], [-11.6, 2.8], [-11.6, 4], [-14.4, 4.4], [-17.8, 5.9], [-21, 8.6], [-23.4, 12]]), 0.26, { bev: 0.07 }); // prettier-ignore
  return vide(K);
};
/* Le papillon : silhouette de balisong. Deux manches sombres, cintrés et percés de trous ronds, un loquet au bout de l'un ;
   une lame à ventre plein et dos échancré vers la pointe. Fermé, elle rentre entre les manches. */
const lisse = (l, n = 4) => l.flatMap((b, i) => {
  // courbe qui passe par tous les points, sans cassure
  if (i === l.length - 1) return [b];
  const a = l[Math.max(0, i - 1)], c = l[i + 1], d = l[Math.min(l.length - 1, i + 2)]; // prettier-ignore
  return [...Array(n)].map((_, k) => { const t = k / n; return [0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)); }); // prettier-ignore
});
// contour toujours dans le même sens : sans ça, les biseaux des trous partent à l'envers
const sens = (l) => (l.reduce((a, [x, y], i) => { const [u, v] = l[(i + 1) % l.length]; return a + x * v - u * y; }, 0) > 0 ? l : [...l].reverse()); // prettier-ignore
const manche = (K, sd) => {
  const e = (l) => sens(q(l.map(([s, t]) => [s, sd * t]))),
    dehors = lisse([[0.9, 1.05], [-0.6, 1.42], [-3.5, 1.72], [-8, 2.02], [-12.5, 1.98], [-15.8, 1.66], [-17.3, 1.72], [-18.5, 1.5]]), // prettier-ignore
    dedans = lisse([[-18.7, 0.42], [-16.5, 0.34], [-12.5, 0.66], [-8, 0.74], [-3.5, 0.46], [-0.6, 0.16], [0.9, 0.14]]),
    trous = [[-3.2, 1.09, 0.22], [-5.2, 1.24, 0.27], [-7.3, 1.36, 0.3], [-9.5, 1.39, 0.3], [-11.7, 1.34, 0.28], [-13.8, 1.2, 0.25], [-15.7, 1.02, 0.2]]; // prettier-ignore
  K.ex('sub', e([...dehors, ...dedans]), 2, { bev: 0.14, holes: trous.map(([s, t, r]) => e(rond(s, t, r, 16))) });
  // un filet de couleur sur l'arête extérieure, une bague claire à l'axe
  K.ex('skin', e([...lisse([[-1.2, 1.5], [-3.5, 1.7], [-8, 2], [-12.5, 1.96], [-15.4, 1.68]]), ...lisse([[-15.4, 1.86], [-12.5, 2.13], [-8, 2.17], [-3.5, 1.87], [-1.2, 1.62]])]), 1.1, { bev: 0.08 }); // prettier-ignore
  K.pin('steel', 0.5, ...p(-0.1, sd * 0.62), 2.12);
  K.pin('steel', 0.3, ...p(-17.2, sd * 1.05), 2.12);
};
const papillon = (K) => {
  K.in('fixe');
  manche(K, -1);
  K.pin('acc', 0.42, ...p(0, 0), 2.3);
  // le loquet, au bout du manche fixe
  K.ex('steel', q([[-17.9, -1.25], [-19.9, -1.1], [-20.3, -0.2], [-19.8, 0.35], [-19.3, 0.2], [-19.4, -0.55], [-17.9, -0.75]]), 0.8, { bev: 0.14 }); // prettier-ignore
  K.in('mancheB');
  manche(K, 1);
  K.in('lam');
  // talon, avec ses deux ergots
  K.ex('steel', q([[-1.1, -0.85], [-1.1, 0.85], [0.8, 1.05], [1.1, 1.5], [1.7, 1.5], [2, 1.05], [2, -1.05], [1.7, -1.45], [1.1, -1.45], [0.8, -1.05]]), 0.86, { bev: 0.14 }); // prettier-ignore
  const dos = lisse([[1.8, -1.2], [5, -1.42], [8.6, -1.5], [10.4, -1.46]]),
    pointe_ = lisse([[10.9, -1.12], [12.6, -0.62], [14.6, 0], [16.4, 0.52], [17.6, 0.98]]),
    ventre = lisse([[17.6, 0.98], [16.2, 1.5], [14, 1.86], [11.6, 1.82], [8.4, 1.46], [5, 1.2], [2.9, 1.28], [1.8, 1.05]]);
  K.ex('skin', sens(q([...dos, ...pointe_, ...ventre.slice(1).map(([s, t]) => [s, t - 0.62])])), 0.66, { bev: 0.18, holes: [q(rond(3.5, -0.3, 0.3, 16)), q(rond(5.1, -0.38, 0.23, 16)), q(rond(6.4, -0.43, 0.16, 14))] }); // prettier-ignore
  // l'échancrure du dos est affûtée aussi
  K.ex('steel', q([...pointe_, ...[...pointe_].reverse().map(([s, t]) => [s - 0.12, t - 0.24])]), 0.22, { bev: 0.05 });
  K.ex('acc', q([...ventre, ...[...ventre].reverse().map(([s, t]) => [s - 0.1, t - 0.78])]), 0.24, { bev: 0.06 });
  return vide(K, -1);
};
// l'éventail : neuf feuilles qui s'ouvrent autour d'un axe posé au-dessus du poing
const NF = 9, AX = 2.2; // prettier-ignore
const eventail = (K) => {
  K.in('fixe');
  K.ex('sub', q([[-14, -1.35], [-13.6, 1.45], [-7, 1.75], [0.6, 1.7], [3.4, 1.1], [3.8, 0], [3.4, -1.1], [0.6, -1.7], [-7, -1.75]]), 2.6, { bev: 0.75 }); // prettier-ignore
  for (let i = 0; i < 6; i++) K.ex('acc', q([[-11.6 + i * 1.9, -1.72], [-11.2 + i * 1.9, -1.76], [-11.2 + i * 1.9, 1.72], [-11.6 + i * 1.9, 1.68]]), 2.72, { bev: 0.06 }); // prettier-ignore
  K.ex('gold', q(rond(AX, 0, 1.5, 20)), 3.1, { bev: 0.3 });
  const pol = (r, a) => [AX + r * Math.cos(a), r * Math.sin(a)];
  for (let i = 0; i < NF; i++) {
    const x = (i - (NF - 1) / 2) * 0.16;
    K.in('f' + i);
    K.ex('sub', q([pol(1, -0.5), pol(14, -0.055), pol(35, -0.035), pol(37.5, 0), pol(35, 0.035), pol(14, 0.055), pol(1, 0.5)]), 0.34, { x, bev: 0.08 }); // prettier-ignore
    K.ex('skin', q([pol(13, -0.17), pol(24, -0.172), pol(33.4, -0.172), pol(34.4, 0), pol(33.4, 0.172), pol(24, 0.172), pol(13, 0.17), pol(12.4, 0)]), 0.13, { x, bev: 0.03 }); // prettier-ignore
    K.ex('acc', q([pol(33.3, -0.172), pol(36, -0.12), pol(38.6, 0), pol(36, 0.12), pol(33.3, 0.172), pol(34.6, 0)]), 0.2, { x, bev: 0.05 }); // prettier-ignore
    K.ex(i % 2 ? 'acc' : 'gold', q([pol(19, -0.17), pol(20, -0.17), pol(20.6, 0), pol(20, 0.17), pol(19, 0.17), pol(19.6, 0)]), 0.18, { x, bev: 0.04 }); // prettier-ignore
  }
  return vide(K);
};
export const MODELES = { pistolet5: sabre, pistolet6: griffe, pistolet7: papillon, pistolet8: eventail };
// deux points de la lame dans le repère de l'arme, en mètres : là où la traînée commence et finit
const point = (s, t) => { const [f, y] = p(s, t); return V(0, y / 100, -f / 100); }; // prettier-ignore
const BOUTS = [[point(-35, 1), point(-77, 1)], [point(-12, 3), point(-26, 15)], [point(3, 0.6), point(17.4, 0.6)], [point(16, 3), point(38, 3)]]; // prettier-ignore

/* Les pièces mobiles. a.tour : l'arme entière tourne au doigt ; a.lam, a.man : lame et second manche du papillon ;
   a.ouvre : l'éventail. Appelé après la pose des mains : elles ne bougent pas avec. */
const PIV = [point(-6.1, 0), point(...AN), point(0, 0), point(AX, 0)],
  qx = new THREE.Quaternion(),
  AXX = V(1, 0, 0);
const autour = (o, piv, a) => {
  qx.setFromAxisAngle(AXX, a);
  o.quaternion.copy(qx);
  o.position.copy(piv).sub(piv.clone().applyQuaternion(qx));
};
/* Où l'arme se pose dans la main, en mètres dans le repère de la paume : au creux du poing, là où les doigts se ferment. */
const ANCRE = [[point(-6.1, 0), V(0.035, 0.057, 0)], [point(...AN), V(0.035, 0.0675, -0.031)], [point(0, 0), V(0.034, 0.073, -0.046)], [point(-5.16, 0), V(0.035, 0.057, 0)]]; // prettier-ignore
const _x = V(), _y = V(), _z = V(), _m = new THREE.Matrix4(), _c = V(); // prettier-ignore
/* Flou de vitesse : derrière chaque branche qui tourne, le secteur qu'elle vient de balayer en un cinquantième de seconde.
   Par modèle : la branche (vers où elle pointe au repos, de quel rayon à quel rayon), sa couleur, l'angle qui lui est propre. */
const FLOU_N = 26,
  sec = (a, b) => b.clone().sub(a).normalize();
const FLOUS = [
  () => [[HAUT.clone().negate(), 0.08, 0.71, 'skin'], [HAUT.clone(), 0.02, 0.09, 'sub'], [HAUT.clone().negate(), 0.706, 0.72, 'acc', null, 14, 0.9]],
  () => [[sec(PIV[1], point(-24.5, 6)), 0.09, 0.325, 'skin'], [sec(PIV[1], point(-26.8, 15)), 0.334, 0.348, 'acc', null, 7.5, 0.95], [sec(PIV[1], point(-26.8, 15)), 0.3, 0.304, 'skin', null, 10, 0.7]],
  () => [[HAUT.clone().negate(), 0.012, 0.186, 'sub'], [HAUT.clone().negate(), 0.012, 0.186, 'sub', 'man'], [HAUT.clone(), 0.03, 0.172, 'skin', 'lam']],
  () => [[HAUT.clone(), 0.12, 0.35, 'skin'], [HAUT.clone().negate(), 0.02, 0.16, 'sub'], [HAUT.clone(), 0.37, 0.386, 'acc', null, 12, 0.95]],
]; // prettier-ignore
function flou(g, u, n, a, dt) {
  if (!u.flou) {
    const L = FLOUS[n](), geo = new THREE.BufferGeometry(), id = [], K = L.length, C3 = new Float32Array(K * FLOU_N * 6); // prettier-ignore
    for (let b = 0; b < K; b++) for (let i = 0; i < FLOU_N - 1; i++) { const k = (b * FLOU_N + i) * 2; id.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } // prettier-ignore
    // couleurs de la finition portée ; une peinture a la sienne, moyenne, sinon son accent
    const teint = (g) => {
      const F = FINISH[u.fin], T = u.fin ? { skin: F.c || F.skin || F.acc, sub: F.sub, acc: F.acc } : TEINTES['pistolet' + (5 + n)], c = new THREE.Color(); // prettier-ignore
      L.forEach((l, b) => { c.set(T[l[3]] || '#ffffff'); if (l[3] === 'sub') c.lerp(new THREE.Color(T.skin || '#ffffff'), 0.12); for (let i = 0; i < FLOU_N * 2; i++) C3.set([c.r, c.g, c.b], (b * FLOU_N * 2 + i) * 3); }); // prettier-ignore
      if (geo.attributes.teinte) geo.attributes.teinte.needsUpdate = true;
    };
    teint(g);
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(K * FLOU_N * 6), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('a', new THREE.BufferAttribute(new Float32Array(K * FLOU_N * 2), 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('teinte', new THREE.BufferAttribute(C3, 3));
    geo.setIndex(id);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute float a; attribute vec3 teinte; varying float vA; varying vec3 vC; void main(){ vA = a; vC = teinte; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vA; varying vec3 vC; void main(){ if (vA < .004) discard; gl_FragColor = vec4(vC, vA); }',
    })); // prettier-ignore
    m.frustumCulled = false;
    m.userData.keep = true;
    g.add(m);
    u.flou = { m, L, teint, p: L.map(() => a.tour) };
  }
  const F = u.flou, P = F.m.geometry.attributes.position.array, A = F.m.geometry.attributes.a.array; // prettier-ignore
  let vu = 0;
  F.L.forEach(([dir, r0, r1, , cle, pose = 48, fort = n ? 0.5 : 0.85], b) => {
    const loc = cle ? a[cle] || 0 : 0, // la part propre à la branche ; le reste vient avec l'arme entière
      an = a.tour + loc,
      v = dt > 0 ? (an - F.p[b]) / dt : 0;
    F.p[b] = an;
    const arc = Math.abs(v) > 75 ? 0 : Math.max(-5, Math.min(5, v / pose)), // l'angle balayé pendant la pose ; un saut n'est pas un mouvement
      op = fort * sm((Math.abs(v) / 48 - 0.06) / 0.2);
    vu += op;
    for (let i = 0; i < FLOU_N; i++) {
      const x = i / (FLOU_N - 1), k = (b * FLOU_N + i) * 2; // prettier-ignore
      qx.setFromAxisAngle(AXX, loc - arc * x);
      for (let j = 0; j < 2; j++) {
        _c.copy(dir).multiplyScalar(j ? r1 : r0).applyQuaternion(qx).add(PIV[n]);
        P.set([_c.x, _c.y, _c.z], (k + j) * 3);
        A[k + j] = op * (1 - x) ** 1.3 * (j ? 1 : 0.55);
      }
    }
  });
  F.m.visible = vu > 0.01;
  F.m.geometry.attributes.position.needsUpdate = F.m.geometry.attributes.a.needsUpdate = true;
}
const HAUT = V(0, S, -C),
  PINCE = V(0.031, 0.096, -0.031);
export function anime(g, u, n, a, os = null, dt = 0) {
  if (os) {
    const [A, H] = ANCRE[n];
    g.position.copy(H);
    if (a.glis) (g.position.y += 0.03 * a.glis, (g.position.z += 0.016 * a.glis)); // le papillon roule vers le bout des doigts
    if (n === 2) g.position.x += 0.013 * (a.hors || 0); // le papillon quitte la paume juste assez pour tourner devant
    if (a.pousse) g.position.z -= 0.013 * a.pousse; // tenu à l'endroit, la garde laisse sa place au pouce
    if (a.ecarte) g.position.x += 0.075 * a.ecarte; // lancée, l'arme tourne devant la paume ouverte, sans jamais la croiser
    g.position.applyQuaternion(os.quaternion).add(os.position).sub(_c.copy(A).applyQuaternion(g.quaternion));
    // en moulinet, le manche glisse entre le pouce et l'index, et c'est là qu'il tourne
    if (n !== 2 && a.hors) g.position.lerp(_x.copy(PINCE).applyQuaternion(os.quaternion).add(os.position).sub(_c.copy(PIV[n]).applyQuaternion(g.quaternion)), sm(a.hors));
  }
  if (u.lumF !== u.fin) ((u.lumF = u.fin), (u.lum = null), u.flou?.teint(g));
  u.lum ||= (() => { const s = new Set(); g.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.emissiveIntensity > 0.5 && m.emissive?.getHex()) s.add(m); }); return [...s].map((m) => [m, m.emissiveIntensity]); })(); // prettier-ignore
  for (const [m, b] of u.lum) m.emissiveIntensity = b * (1 + 1.6 * (a.eclat || 0));
  if (n === 1 && a.libre > 0.002 && os) {
    // l'index est l'axe : le plan de la griffe se met en travers du doigt, l'anneau glisse jusqu'à sa première phalange
    const w = sm(a.libre),
      c0 = PIV[1].clone().applyQuaternion(g.quaternion).add(g.position);
    _x.set(0, 1, 0).applyQuaternion(os.quaternion);
    _y.set(0, 1, 0).applyQuaternion(g.quaternion).addScaledVector(_x, -_y.dot(_x)).normalize();
    _z.crossVectors(_x, _y);
    qx.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    g.quaternion.slerp(qx, w);
    c0.lerp(_c.set(-0.003, 0.131, -0.0335).applyQuaternion(os.quaternion).add(os.position), w);
    g.position.copy(c0).sub(_c.copy(PIV[1]).applyQuaternion(g.quaternion));
  }
  if (a.tour) {
    qx.setFromAxisAngle(AXX, a.tour);
    g.position.add(PIV[n].clone().sub(PIV[n].clone().applyQuaternion(qx)).applyQuaternion(g.quaternion));
    g.quaternion.multiply(qx);
  }
  if (a.air) g.position.y += a.air;
  flou(g, u, n, a, dt);
  if (u.lam) autour(u.lam, PIV[2], a.lam || 0);
  if (u.mancheB) autour(u.mancheB, PIV[2], a.man || 0);
  if (u.f0) for (let i = 0; i < NF; i++) autour(u['f' + i], PIV[3], -((i - (NF - 1) / 2) / (NF - 1)) * 2.75 * mixn(0.03, 1, a.ouvre ?? 0.5));
}
const mixn = (a, b, k) => a + (b - a) * k;
// pour une vignette : l'arme déployée, penchée comme sur un présentoir
const PENTE = [1.05, 0.9, -0.85, -0.3],
  PLAT = [1.95, 1.75, -1.05, 0.65]; // couchée, pour les petites silhouettes
export function vitrine(g, n, plat = false) {
  const u = g.userData;
  if (u.f0) for (let i = 0; i < NF; i++) autour(u['f' + i], PIV[3], -((i - (NF - 1) / 2) / (NF - 1)) * 2.3);
  g.rotation.x = (plat ? PLAT : PENTE)[n];
}

/* ----- gestes ----- */
const pose = (o, b, e) => ({ o: V(...o), b: V(...b).normalize(), e: V(...e).normalize() }),
  // l'orientation d'une pose en un seul quaternion : elle tourne d'un bloc, à vitesse égale, au lieu de couper au plus court
  quat = (P) => {
    if (P.q) return P.q;
    const e = P.e.clone().addScaledVector(P.b, -P.e.dot(P.b)).normalize();
    return (P.q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(P.b, e, V().crossVectors(P.b, e))));
  },
  deQ = (o, q) => ({ o, q, b: V(1, 0, 0).applyQuaternion(q), e: V(0, 1, 0).applyQuaternion(q) }),
  mel = (A, B, k) => deQ(A.o.clone().lerp(B.o, k), quat(A).clone().slerp(quat(B), k));
/* Un seul geste lié à travers toutes les poses : la vitesse ne retombe jamais à zéro en chemin.
   La main passe en tr, le poignet en tq : décalés, l'un entraîne l'autre. */
const courbe = (K, tr, tq) => {
  const Q = [];
  K.forEach(([, P], i) => {
    const q = quat(P).toArray();
    if (i && q.reduce((s, x, j) => s + x * Q[i - 1][j], 0) < 0) for (let j = 0; j < 4; j++) q[j] = -q[j];
    Q.push(q);
  });
  const N = K.length,
    lit = (t, get, n) => {
      let i = 0;
      while (i < N - 2 && t >= K[i + 1][0]) i++;
      const h = K[i + 1][0] - K[i][0],
        x = cl((t - K[i][0]) / h),
        pente = (k, j) => (k < 1 || k > N - 2 ? 0 : (0.92 * (get(k + 1)[j] - get(k - 1)[j])) / (K[k + 1][0] - K[k - 1][0])),
        x2 = x * x,
        x3 = x2 * x,
        r = [];
      for (let j = 0; j < n; j++) r.push((2 * x3 - 3 * x2 + 1) * get(i)[j] + (x3 - 2 * x2 + x) * h * pente(i, j) + (3 * x2 - 2 * x3) * get(i + 1)[j] + (x3 - x2) * h * pente(i + 1, j));
      return r;
    },
    O = K.map(([, P]) => P.o.toArray());
  return deQ(V(...lit(tr, (k) => O[k], 3)), new THREE.Quaternion(...lit(tq, (k) => Q[k], 4)).normalize());
};
/* Prise inversée, paume vers le sol : l'avant-bras passe devant soi, le poing à gauche, la lame sort du petit doigt vers l'extérieur.
   d : où pointe la lame ; h : 0 la paume est à plat, plus elle monte plus on voit le plat de la lame. */
const inverse = (o, d, h = 0.35) => pose(o, [-d[0], -d[1], -d[2]], [-d[2], h, d[0]]);
// même prise, mais l'avant-bras (f) mène : les doigts restent dans son prolongement, la lame fait le chemin
const croc = (o, d, f) => {
  const b = V(-d[0], -d[1], -d[2]).normalize(),
    e = V(...f).addScaledVector(b, -V(...f).dot(b));
  return pose(o, b.toArray(), e.toArray());
};
const GARDES = [
    inverse([0.03, -0.17, 0.42], [0.86, 0.1, 0.42], 0.75),
    inverse([0.1, -0.16, 0.42], [0.8, 0.12, 0.5], 0.75),
    pose([0.19, -0.19, 0.42], [-0.4, 0.78, 0.48], [-0.75, -0.5, 0.4]),
    pose([0.235, -0.25, 0.43], [-0.5, 0.2, 0.84], [-0.84, 0.12, -0.52]), // ouvert, presque à plat : on voit la tranche, pas la face
  ],
  GARDE = GARDES[0],
  RASE = inverse([-0.04, -0.14, 0.47], [0.97, 0.04, 0.2], 0.25), // dash : la lame couchée en travers, le fil devant
  DASH = pose([0.13, -0.15, 0.52], [-0.12, 0.1, 1], [-0.35, -0.93, 0.06]),
  // de droite à gauche en plongeant, puis de gauche à droite en remontant
  COUPS = [
    [pose([0.33, -0.03, 0.36], [0.72, 0.6, -0.34], [0.35, -0.1, 0.93]), pose([0.14, -0.06, 0.48], [0.5, 0.42, 0.75], [-0.75, -0.2, 0.6]), pose([0.0, -0.13, 0.5], [-0.35, 0.08, 0.93], [-0.92, -0.25, -0.32]), pose([-0.18, -0.22, 0.38], [-0.93, -0.28, 0.2], [-0.25, -0.25, -0.93])],
    [pose([-0.13, -0.24, 0.36], [-0.88, -0.4, 0.1], [-0.1, 0.1, 1]), pose([0.0, -0.17, 0.5], [-0.52, -0.05, 0.85], [0.84, 0.18, 0.5]), pose([0.13, -0.1, 0.52], [0.25, 0.25, 0.93], [0.93, 0.2, -0.3]), pose([0.33, -0.03, 0.36], [0.86, 0.48, 0.1], [0.12, 0.15, -0.97])],
  ], // prettier-ignore
  // le sabre et la griffe sont tenus à l'envers : même balayage, le croc devant
  CROCS = [
    // la lame monte devant soi : son arc se voit de face, au lieu de passer à plat sous l'œil
    [inverse([0.33, -0.05, 0.38], [0.82, 0.57, -0.1]), inverse([0.2, -0.15, 0.46], [0.66, 0.62, 0.45]), croc([0.0, -0.23, 0.48], [-0.05, 0.4, 0.92], [-0.5, 0.1, 0.85]), croc([-0.19, -0.27, 0.41], [-0.85, 0.3, 0.45], [-0.85, 0.1, 0.5])],
    [croc([-0.2, -0.27, 0.39], [-0.85, 0.3, 0.45], [-0.85, 0.1, 0.5]), croc([-0.06, -0.24, 0.46], [-0.2, 0.42, 0.88], [-0.6, 0.1, 0.8]), inverse([0.13, -0.18, 0.47], [0.56, 0.6, 0.57]), inverse([0.31, -0.1, 0.4], [0.9, 0.42, 0])],
  ]; // prettier-ignore
/* La parade : la lame en travers, devant le visage ; ratée, le bras retombe et s'écarte ; sonné, il part en arrière. */
const BLOCS = [
    inverse([-0.15, -0.045, 0.42], [0.95, 0.2, 0.18], 0.9),
    inverse([-0.04, -0.06, 0.42], [0.84, 0.5, 0.2], 0.9),
    pose([0.15, -0.075, 0.42], [-0.86, 0.5, 0.05], [0.1, 0.25, 0.96]),
    pose([0.1, -0.29, 0.46], [-0.12, 0.98, 0.1], [-0.98, -0.16, 0.1]), // l'éventail, grand ouvert, sert de bouclier
  ],
  LACHES = [
    inverse([0.19, -0.22, 0.42], [0.8, -0.35, 0.45], 0.5),
    inverse([0.19, -0.22, 0.42], [0.8, -0.35, 0.45], 0.5),
    pose([0.26, -0.25, 0.43], [0.55, -0.1, 0.8], [-0.2, -0.95, -0.1]),
    pose([0.26, -0.25, 0.43], [0.55, -0.1, 0.8], [-0.2, -0.95, -0.1]),
  ],
  SONNES = [
    inverse([0.27, -0.03, 0.38], [0.6, 0.75, 0.1], 0.3),
    inverse([0.27, -0.03, 0.38], [0.6, 0.75, 0.1], 0.3),
    pose([0.28, -0.06, 0.38], [0.5, 0.8, -0.1], [0.2, 0.3, 0.9]),
    pose([0.28, -0.06, 0.38], [0.5, 0.8, -0.1], [0.2, 0.3, 0.9]),
  ];
function pareVie(a, m, par) {
  const T = 't' + m;
  let bloc = 0;
  if (par < 1) {
    const l = sm((par - PARADE.fenetre) / 0.14);
    a.P = mel(BLOCS[m], LACHES[m], l);
    a.k = sm(par / 0.07) * (1 - sm((par - PARADE.duree + 0.16) / 0.16));
    bloc = a.k * (1 - l);
  } else if (par < 2) {
    // le choc : la garde recule d'un coup, puis se rouvre pour la riposte
    const x = par - 1;
    a.P = mel(BLOCS[m], BLOCS[m], 0);
    a.P.o.add(V(0.015, -0.03, -0.09).multiplyScalar(Math.exp(-x * 11)));
    a.k = bloc = 1 - sm((x - 0.08) / (PARADE.riposte - 0.08));
  } else {
    a.P = SONNES[m];
    a.k = sm((par - 2) / 0.07) * (1 - sm((par - 2 - PARADE.sonne + 0.25) / 0.25));
  }
  a.lh = melG(a.lh, bloc ? GAVANT : GRECUL, a.k);
  a.g = ['repos', 'ouverte', a.k];
  a.d = [T, T, 0];
  a.vague = null;
  a.viv = 1.8;
  if (m === 3) a.ouvre = mixn(a.ouvre, 1, bloc);
}
/* u : avancement du coup (négatif : aucun), n : lequel, da : 0 à 1, combien il est en plein dash.
   Rend la place de la main et l'orientation de l'arme : g l'avant, h le dessus. */
export function geste(u, n, da, repos = null, m = 0, ins = null) {
  repos ||= GARDES[m];
  if (ins?.P) repos = mel(repos, ins.P, ins.k);
  let P = da > 0 ? mel(repos, m < 2 ? RASE : DASH, sm(da)) : repos;
  if (u >= 0 && u < 1) {
    const [a, b, c, d] = (m < 2 ? CROCS : COUPS)[n & 1],
      base = P;
    // armer, frapper, laisser filer, revenir par en dessous : une seule boucle. Le poignet reste en arrière puis claque
    const r = mel(d, base, 0.55);
    r.o.add(V(0, -0.045, -0.035));
    P = courbe([[0, base], [0.15, a], [0.27, b], [0.38, c], [0.52, d], [0.74, r], [1, base]], u, cl(u - 0.035 * Math.sin(cl(u / 0.42) * Math.PI))); // prettier-ignore
  }
  // le sabre est long : la main passe plus bas et plus loin, pour que l'arc traverse le viseur
  if (m === 0 && u >= 0 && u < 1) {
    const k = sm((u - 0.12) / 0.14) * (1 - sm((u - 0.5) / 0.3));
    P.o.add(V(0, -0.095 * k, 0.05 * k));
  }
  const { b, e } = deQ(P.o, quat(P));
  return { o: P.o, q: P.q, g: b.clone().multiplyScalar(C).addScaledVector(e, S), h: b.clone().multiplyScalar(S).addScaledVector(e, -C), k: Math.max(u >= 0 && u < 1 ? sm(u / 0.1) * (1 - sm(part(u, 0.8, 1))) : 0, sm(da)) };
}
// l'avant et le dessus de l'arme, pour une orientation donnée ; et l'axe des doigts
export const axes = (q) => {
  const b = V(1, 0, 0).applyQuaternion(q),
    e = V(0, 1, 0).applyQuaternion(q);
  return { g: b.clone().multiplyScalar(C).addScaledVector(e, S), h: b.clone().multiplyScalar(S).addScaledVector(e, -C), y: b.clone().multiplyScalar(0.31).addScaledVector(e, 0.95).normalize(), b, e };
};
// vu de dehors, hors combat : le bras pend, la lame file devant et vers le bas
export const PORTEE = pose([0.27, -0.42, 0.16], [0.14, 0.18, 0.95], [0, -0.96, 0.2]),
  PORTEES = [pose([0.3, -0.4, 0.12], [0.12, -0.12, 0.98], [0, -0.98, -0.1]), PORTEE, PORTEE, PORTEE]; // à l'envers, elle file derrière le bras

/* Vu de dehors, au sol. Au calme, les bras pendent : la lame inversée file derrière la cuisse, le papillon et l'éventail devant.
   En garde, façon combat rapproché : la main armée ramenée devant l'épaule, l'autre ouverte devant. */
export const CALMES = [
    pose([0.225, -0.5, 0.0], [0.05, 0.3, 0.95], [0, -0.95, 0.3]),
    pose([0.225, -0.5, 0.0], [0.05, 0.12, 0.98], [0, -0.98, 0.12]),
    pose([0.225, -0.5, 0.02], [0.02, -0.45, 0.9], [0, -0.9, -0.45]),
    pose([0.225, -0.5, 0.02], [0.02, -0.6, 0.8], [0, -0.8, -0.6]),
  ],
  GARDES_T = [
    inverse([0.12, -0.16, 0.31], [0.72, -0.12, 0.6], 0.6),
    inverse([0.12, -0.16, 0.31], [0.66, -0.05, 0.7], 0.6),
    pose([0.14, -0.2, 0.3], [-0.3, 0.6, 0.75], [-0.6, -0.65, 0.35]),
    pose([0.14, -0.2, 0.3], [-0.25, 0.7, 0.66], [-0.6, -0.65, 0.35]),
  ];

/* ----- sortir l'arme, l'inspecter -----
   eq : temps depuis qu'elle est en main ; insp : temps d'inspection (négatif : aucune) ; vif : 0 à 1, elle frappe.
   Chaque inspection finit comme elle commence : touche tenue, elle recommence sans à-coup. */
export const DUREE = [4.7, 4.2, 4.4, 4.2],
  SORTIE = 0.55;
const TAU = Math.PI * 2,
  freine = (x) => 1 - (1 - cl(x)) ** 3,
  pas = (t, l) => courbe(l, t, Math.max(0, t - 0.055 * sm((l[l.length - 1][0] - t) / 0.3)));
const VUES = [
  /* sabre : un moulinet le remet à l'endroit, il se couche sur la paume gauche qui file vers la pointe,
     puis un second moulinet le rend à la prise inversée */
  (r) => [[0, r], [0.3, pointe([0.17, -0.12, 0.42], [-0.3, 0.3, 0.9], [-0.35, 0.94, 0])], [0.62, pointe([0.25, -0.1, 0.43], [-0.1, 0.34, 0.94], [0.12, 1, 0])], [0.95, pointe([0.24, -0.09, 0.45], [-0.14, 0.4, 0.9], [-0.45, 0.88, 0])], [1.35, COUCHE[0]], [1.9, COUCHE[1]], [2.6, COUCHE[2]], [3.05, COUCHE[3]], [3.4, pointe([0.26, -0.08, 0.44], [-0.12, 0.36, 0.92], [-0.25, 0.95, 0])], [3.75, pointe([0.24, -0.11, 0.43], [-0.16, 0.32, 0.93], [0.1, 1, 0])], [4.1, pointe([0.12, -0.13, 0.43], [-0.45, 0.2, 0.86], [-0.75, 0.62, 0])], [4.4, inverse([0.015, -0.155, 0.43], [0.9, 0, 0.42], 0.9)], [4.7, r]],
  /* griffe : l'index devant soi, elle tourne face aux yeux, passe en hélice au-dessus de la main, puis la paume se montre ;
     refermée d'un coup sec et présentée, lame en bas ; rouverte, lancée, reprise à l'index, rendue à l'envers */
  (r) => [[0, r], [0.24, TOURNE], [0.52, TOURNE2], [0.82, HELICE[0]], [1.08, HELICE[1]], [1.34, MONTRE[0]], [1.56, MONTRE[1]], [2.06, MONTRE[2]], [2.42, CUEILLE[0]], [2.6, CUEILLE[1]], [2.82, CUEILLE[2]], [3.04, CUEILLE[3]], [3.18, CUEILLE[4]], [3.44, TOURNE2], [3.74, inverse([0.07, -0.18, 0.42], [0.86, 0, 0.5], 0.9)], [4.2, r]],
  /* papillon : paume vers soi, le poignet accompagne chaque claquement ; il se retourne, dos de la main ; revient paume ouverte
     pour le lancer, s'enfonce avant, amortit après ; la lame s'incline d'un plat à l'autre, puis tout rentre en garde */
  (r) => [[0, r], [0.2, PAUME[0]], [0.46, PAUME[1]], [0.72, PAUME[6]], [0.94, TRANCHE[1]], [1.14, DOSM[0]], [1.4, DOSM[1]], [1.62, DOSM[0]], [1.8, TRANCHE[2]], [2.0, PAUME[3]], [2.12, PAUME[2]], [2.36, PAUME[3]], [2.6, PAUME[4]], [2.72, PAUME[5]], [2.96, PAUME[6]], [3.2, TRANCHE[3]], [3.42, TRANCHE[4]], [3.68, DOSM[2]], [3.98, pose([0.2, -0.185, 0.43], [-0.66, 0.6, 0.44], [-0.6, -0.74, 0.3])], [4.4, r]],
  /* éventail : montré de face, il se referme d'un coup sec, tourne fermé entre les doigts, puis part en l'air en s'ouvrant ;
     repris, il passe devant le visage et retombe à plat */
  (r) => [[0, r], [0.34, FACE[0]], [0.74, FACE[1]], [1.14, FACE[2]], [1.36, FACE[3]], [1.62, FACE[4]], [2.0, FACE[5]], [2.24, FACE[6]], [2.4, FACE[7]], [2.86, FACE[8]], [3.02, FACE[9]], [3.34, FACE[10]], [3.62, FACE[11]], [4.2, r]],
]; // prettier-ignore
const pointe = (o, y, t) => {
  // y : où pointe l'index ; t : de quel côté est le pouce
  const Y = V(...y).normalize(),
    T = V(...t).addScaledVector(Y, -V(...t).dot(Y)).normalize();
  return { o: V(...o), b: Y.clone().multiplyScalar(0.31).addScaledVector(T, 0.95).normalize(), e: Y.multiplyScalar(0.95).addScaledVector(T, -0.31).normalize() };
};
// l'éventail pendant l'inspection
const FACE = [
  pose([0.11, -0.2, 0.44], [-0.05, 0.96, 0.28], [-0.98, -0.08, 0.12]),
  pose([0.15, -0.21, 0.43], [0.32, 0.92, 0.2], [-0.93, 0.3, 0.2]),
  pose([0.06, -0.2, 0.44], [-0.42, 0.88, 0.2], [-0.9, -0.42, 0.05]),
  pose([0.08, -0.15, 0.42], [-0.3, 0.74, 0.6], [-0.93, -0.35, 0.02]),
  pose([0.11, -0.12, 0.44], [-0.12, 0.97, 0.18], [-0.98, -0.14, 0.12]),
  pose([0.11, -0.11, 0.45], [0.08, 0.98, 0.12], [-0.98, 0.06, 0.16]),
  pose([0.10, -0.2, 0.43], [0.02, 0.96, 0.26], [-0.99, 0.0, 0.1]),
  pose([0.09, -0.1, 0.45], [-0.06, 0.98, 0.14], [-0.98, -0.08, 0.14]),
  pose([0.09, -0.15, 0.45], [-0.05, 0.98, 0.18], [-0.98, -0.06, 0.14]),
  pose([0.09, -0.21, 0.44], [-0.1, 0.94, 0.3], [-0.98, -0.12, 0.12]),
  pose([0.00, -0.17, 0.42], [-0.72, 0.62, 0.3], [-0.62, -0.78, 0.0]),
  pose([0.12, -0.2, 0.43], [-0.72, 0.36, 0.6], [-0.66, -0.4, -0.55]),
];
const TOURNE = pointe([0.1, -0.13, 0.42], [-0.16, 0.34, 0.93], [-0.85, 0.5, 0]),
  TOURNE2 = pointe([0.06, -0.1, 0.42], [-0.34, 0.4, 0.85], [-0.6, 0.8, 0]),
  HELICE = [
    pointe([0.1, -0.15, 0.41], [-0.34, 0.68, 0.65], [-0.7, 0.1, 0.5]),
    pointe([0.07, -0.13, 0.4], [-0.12, 0.8, 0.59], [-0.85, 0.05, 0.4]),
  ],
  MONTRE = [
    pointe([0.09, -0.12, 0.4], [-0.32, 0.9, 0.12], [0.5, 0.4, 0.6]),
    pointe([0.1, -0.1, 0.4], [-0.3, 0.92, 0.22], [0.86, 0.38, 0.2]),
    pointe([0.075, -0.085, 0.38], [-0.42, 0.86, 0.26], [0.8, 0.5, 0.1]),
  ],
  CUEILLE = [
    pointe([0.1, -0.15, 0.42], [-0.2, 0.3, 0.93], [-0.85, 0.5, 0]),
    pointe([0.095, -0.1, 0.42], [-0.16, 0.36, 0.92], [-0.85, 0.5, 0]),
    pointe([0.11, -0.17, 0.41], [-0.2, 0.42, 0.88], [-0.8, 0.6, 0]),
    pointe([0.095, -0.12, 0.42], [-0.18, 0.34, 0.92], [-0.85, 0.5, 0]),
    pointe([0.1, -0.155, 0.41], [-0.26, 0.3, 0.92], [-0.9, 0.4, 0]),
  ],
  PAUME = [
    pointe([0.12, -0.1, 0.39], [-0.55, 0.78, 0.3], [0.8, 0.58, 0.2]),
    pointe([0.11, -0.13, 0.4], [-0.5, 0.78, 0.36], [0.8, 0.56, 0.2]),
    pointe([0.105, -0.085, 0.41], [-0.42, 0.82, 0.38], [0.84, 0.5, 0.16]), // il part
    pointe([0.12, -0.16, 0.4], [-0.5, 0.72, 0.46], [0.82, 0.54, 0.1]), // la main attend dessous
    pointe([0.105, -0.1, 0.4], [-0.5, 0.8, 0.34], [0.8, 0.56, 0.18]), // elle remonte le cueillir
    pointe([0.1, -0.135, 0.39], [-0.66, 0.68, 0.32], [0.66, 0.72, 0.2]),
    pointe([0.085, -0.095, 0.38], [-0.74, 0.6, 0.3], [0.56, 0.8, 0.18]),
  ],
  TRANCHE = [
    pointe([0.17, -0.14, 0.43], [-0.36, 0.34, 0.87], [-0.3, 0.95, 0.1]),
    pointe([0.09, -0.08, 0.42], [-0.5, 0.56, 0.66], [-0.1, 0.92, 0.1]),
    pointe([0.12, -0.09, 0.42], [-0.44, 0.6, 0.67], [0.05, 0.95, 0.1]),
    pointe([0.12, -0.1, 0.43], [-0.42, 0.44, 0.8], [-0.3, 0.92, 0.1]),
    pointe([0.08, -0.13, 0.44], [-0.55, 0.3, 0.78], [-0.72, 0.6, 0.2]),
  ],
  // le dos de la main vers soi, les doigts vers la gauche : le couteau tourne au bout
  DOSM = [
    pointe([0.13, -0.1, 0.42], [-0.72, 0.5, 0.48], [-0.62, -0.62, -0.2]),
    pointe([0.1, -0.07, 0.42], [-0.62, 0.62, 0.48], [-0.72, -0.52, -0.25]),
    pointe([0.13, -0.13, 0.43], [-0.72, 0.36, 0.6], [-0.7, 0.1, 0.1]),
  ],
  COUCHE = [
    pointe([0.16, -0.17, 0.46], [-0.1, 0.62, 0.78], [-1, 0, 0]),
    pointe([0.2, -0.145, 0.47], [-0.06, 0.74, 0.67], [-0.99, 0.07, 0]),
    pointe([0.25, -0.12, 0.47], [-0.02, 0.86, 0.5], [-0.985, 0.13, 0]),
    pointe([0.27, -0.09, 0.46], [-0.04, 0.56, 0.83], [-0.95, 0.28, 0.08]),
  ];
/* La main gauche, dans le repère de l'œil : place, doigts, paume. */
const gauche = (o, y, p) => ({ o: V(...o), y: V(...y).normalize(), p: V(...p).normalize() }),
  melG = (A, B, k) => ({ o: A.o.clone().lerp(B.o, k), y: A.y.clone().lerp(B.y, k).normalize(), p: A.p.clone().lerp(B.p, k).normalize() }),
  G0 = gauche([-0.24, -0.235, 0.41], [0.24, 0.8, 0.55], [0.3, -0.5, 0.81]), // en garde, ouverte
  GRECUL = gauche([-0.33, -0.31, 0.27], [0.1, 0.75, 0.65], [0.9, -0.2, 0.1]),
  GAVANT = gauche([-0.17, -0.2, 0.43], [0.42, 0.62, 0.66], [0.2, -0.75, 0.62]),
  GDASH = gauche([-0.36, -0.27, 0.22], [-0.3, 0.6, 0.6], [0.6, -0.7, -0.2]),
  GBAS = gauche([-0.25, -0.29, 0.38], [0.26, 0.72, 0.64], [0.35, -0.6, 0.72]);
/* Tout ce qui bouge à un instant donné. d : posture de la main droite [de, vers, mélange] ; vague : ouverture doigt par doigt ;
   g : posture de la gauche ; lh : sa place. */
const bos = (t, a, d) => Math.sin(cl((t - a) / d) * Math.PI) ** 2;
/* Le papillon, comme un vrai : le manche fixe reste plaqué dans la main ; l'autre et la lame passent toujours par devant
   les doigts tendus, jamais par la paume. Clac : le manche rejoint la lame. Clac : les deux se referment. Et l'inverse. */
const BAT = 1.02;
const battement = (t) => {
  const m1 = sm(t / 0.2),
    f1 = sm((t - 0.24) / 0.22),
    f2 = sm((t - 0.54) / 0.2),
    m2 = sm((t - 0.78) / 0.2);
  return { man: Math.PI * (m1 - f1 + f2 - m2), lam: -Math.PI * (f1 - f2), roul: 0.5 * (bos(t, -0.05, 0.3) - bos(t, 0.2, 0.32) + bos(t, 0.48, 0.3) - bos(t, 0.72, 0.34)), vol: sm((t + 0.12) / 0.12) * (1 - sm((t - 0.93) / 0.09)) };
};
/* L'inspection du papillon. Rien ne s'arrête : un geste en lance un autre. Les tours passent devant la paume ouverte et
   roulent le long des doigts ; les battements se font poing à demi fermé, le pouce tient un manche. */
const vif_ = (t, a, d) => 1 - (1 - cl((t - a) / d)) ** 2.4, // part d'un coup de poignet, finit en butée
  rebond = (t, a) => (t < a ? 0 : Math.exp(-(t - a) * 15) * Math.sin((t - a) * 42)), // le petit retour d'un manche qui tape
  // une valeur menée d'un point à l'autre sans jamais marquer l'arrêt
  file = (t, l) => {
    let i = 0;
    while (i < l.length - 2 && t >= l[i + 1][0]) i++;
    const m = (k) => (k < 1 || k > l.length - 2 ? 0 : (l[k + 1][1] - l[k - 1][1]) / (l[k + 1][0] - l[k - 1][0])),
      [a, A] = l[i],
      [b, B] = l[i + 1],
      h = b - a,
      x = cl((t - a) / h);
    return (2 * x ** 3 - 3 * x * x + 1) * A + (x ** 3 - 2 * x * x + x) * h * m(i) + (3 * x * x - 2 * x ** 3) * B + (x ** 3 - x * x) * h * m(i + 1);
  };
export const CLACS = [[0.92, 1.36, 3.94], [1.42, 3.04, 3.6], [0.36, 0.54, 0.73, 0.9, 1.1, 1.28, 1.47, 1.64, 1.86, 2.04, 2.63, 3.42, 3.57, 3.73, 3.87], [0.2, 1.27, 1.8, 2.87]];
/* L'inspection du papillon : le manche fixe ne quitte pas la main, tout le reste claque autour.
   Un aller-retour paume vers soi, un second du dos de la main ; il se referme, part en l'air fermé, s'ouvre en tournant,
   retombe ouvert ; on regarde la lame, et un dernier aller-retour, plus sec. */
const JET2 = [2.12, 0.5], // départ, temps en l'air
  CADENCE = 1.45;
const papillonInsp = (t) => {
  const [d, l] = JET2,
    x = cl((t - d) / l),
    zero = { man: 0, lam: 0, roul: 0, vol: 0 };
  if (t < 0.94) return battement((t - 0.22) * CADENCE);
  if (t < 1.7) return battement((t - 0.96) * CADENCE);
  if (t < d) return battement(Math.min(0.5, (t - 1.72) * CADENCE));
  if (t < d + l) {
    const f2 = sm((x - 0.12) / 0.42),
      m2 = sm((x - 0.5) / 0.38);
    return { man: Math.PI * (f2 - m2), lam: -Math.PI * (1 - f2), roul: 0, vol: 1, tour: -2 * TAU * x };
  }
  if (t < 3.24) return zero;
  return battement((t - 3.3) * 1.75);
};
// quand rien ne se passe, la main se délasse de temps en temps : un tour de poignet, les doigts se replacent
const AISE = 6.4;
export function vie(m, eq, insp, vif, run = 0, coup = -1, n = 0, da = 0, par = -1) {
  const T = 't' + m, // la prise propre à cette arme
    a = { roul: 0, orb: 0, orbK: 0, tour: 0, lam: 0, man: 0, ouvre: 0.5, libre: 0, hors: 0, ecarte: 0, pousse: 0, eclat: 0, P: null, k: 0, d: [T, T, 0], vague: null, viv: 1, g: ['repos', 'ouverte', 0], lh: G0 },
    s = cl(eq / SORTIE),
    t = insp,
    bat = (b) => ((a.man = b.man), (a.lam = b.lam), (a.tour = b.tour || 0), (a.roul += b.roul), (a.hors = b.hors ?? 0.35 * b.vol), (a.glis = b.glis || 0), (a.air = b.air || 0), (a.d = [T, b.main || 'vol', b.vol]), b.glis != null && b.vol > 0.9 && ((a.d = [b.main, 'panier', 0]), (a.vague = (i) => (i ? efface(b, i) : 0))), (a.viv = 1 + 1.4 * b.vol)),
    /* un vrai lancer, de d à d + l : la main s'ouvre, l'arme file devant la paume, monte de h, et la main se referme dessus */
    jet = (d, l, h) => {
      const x = cl((t - d) / l),
        k = sm((t - d + 0.03) / 0.09) * (1 - sm((t - d - l + 0.08) / 0.1));
      a.air = h * 4 * x * (1 - x);
      if (t > d - 0.07 && t < d + l + 0.06) ((a.ecarte = k), (a.d = [T, 'ouverte', sm((t - d + 0.07) / 0.09) * (1 - sm((t - d - l + 0.05) / 0.08))]), (a.vague = null), (a.viv = 2.4));
    },
    // la griffe passe du poing à l'index tendu : les autres doigts s'ouvrent, puis se replient
    glisse = (k) => ((a.libre = k), (a.d = k > 0.02 && k < 0.55 ? [T, 'ouverte', 1] : [T, 'axe', k >= 0.55 ? 1 : 0]), (a.viv = 1.5));
  if (m === 0) {
    a.tour = -TAU * (1 - freine(s)); // sortie à l'endroit, elle se retourne dans la main
    a.ecarte = 1 - sm((s - 0.5) / 0.25);
    a.d = [T, 'ouverte', a.ecarte];
    a.viv = 2.4;
  } else if (m === 1) {
    a.tour = -2 * TAU * (1 - freine(s));
    if (s < 1) glisse(1 - sm((s - 0.55) / 0.3));
    a.P = TOURNE;
    a.k = a.libre;
  } else if (m === 2) {
    // sorti fermé, ouvert en deux claquements, paume vers soi, puis la main se retourne en garde
    if (s < 1) bat(battement(0.52 + eq * 1.05));
    a.P = PAUME[4];
    a.k = 1 - sm((s - 0.45) / 0.5);
  } else a.ouvre = mixn(0.02, 1, freine((eq - 0.08) / 0.18)) - 0.42 * sm((eq - 0.42) / 0.35) - 0.42 * sm(run); // il reste ouvert ; en course, presque fermé
  if (t < 0 && coup < 0 && da <= 0.01 && s >= 1) {
    const q = (eq % AISE) - 4.3,
      k = bos(q, 0, 1.5) * (1 - sm(run));
    a.roul = 0.42 * k * Math.cos(q * 2.1);
    // un doigt après l'autre se soulève et se repose : la prise, elle, ne lâche pas
    // le papillon, lui, fait un aller-retour de manche
    if (m === 2) {
      if (q > 0.1 && q < 0.95) bat({ man: Math.PI * (vif_(q, 0.25, 0.16) - vif_(q, 0.6, 0.16)), lam: 0, roul: 0, vol: sm((q - 0.1) / 0.1) * (1 - sm((q - 0.82) / 0.1)) });
    } else if (k > 0) ((a.d = [T, 'ouverte', 0]), (a.vague = (i) => (i ? 0.4 * bos(q, 0.25 + (4 - i) * 0.13, 0.42) : 0)));
  }
  a.orb = a.tour;
  a.orbK = m < 2 ? 1 - s : 0;
  if (t >= 0) {
    a.P = pas(t, VUES[m](GARDES[m]));
    a.k = 1;
    a.lh = melG(G0, GBAS, sm(t / 0.4) * (1 - sm((t - DUREE[m] + 0.45) / 0.45)));
    if (m === 0) {
      // un tour et demi en l'air : il quitte la main à l'envers et y retombe à l'endroit ; pareil pour le retour
      a.tour = -1.5 * TAU * (cl((t - 0.4) / 0.5) + cl((t - 3.42) / 0.5));
      a.pousse = sm((t - 0.55) / 0.2) * (1 - sm((t - 3.57) / 0.2));
      t < 2 ? jet(0.4, 0.5, 0.17) : jet(3.42, 0.5, 0.17);
      // la gauche arrive par dessous, paume vers le ciel, reçoit la lame et file jusqu'à la pointe
      const k = sm((t - 0.85) / 0.45) * (1 - sm((t - 2.8) / 0.3)),
        P = courbe([[1.35, COUCHE[0]], [1.9, COUCHE[1]], [2.6, COUCHE[2]], [3.05, COUCHE[3]]], cl(t, 1.35, 3.05), cl(t, 1.35, 3.05)), // prettier-ignore
        { y } = axes(P.q),
        pal = y.clone().cross(P.b).normalize(), // vers où regarde la paume droite (le repère de l'œil est inversé, le produit aussi)
        l = mixn(0.2, 0.56, sm((t - 1.4) / 1.35)),
        yL = y.clone().add(V(0.28, 0.1, 0)).normalize(),
        pose = 0.1 * (1 - k); // elle arrive et repart par dessous, sans croiser la lame
      a.lh = melG(a.lh, { o: P.o.clone().addScaledVector(P.b, l).addScaledVector(pal, 0.07 + pose).addScaledVector(yL, -0.078), y: yL, p: pal.clone().negate() }, k);
      a.g = ['repos', 'volte', k];
      a.eclat = bos(t, 1.35, 1.6);
      if (t > 1.5 && t < 2.9) ((a.d = [T, 'ouverte', 0]), (a.vague = (i) => (i ? 0.35 * bos(t, 1.9 + (4 - i) * 0.1, 0.35) : 0)));
    } else if (m === 1) {
      // quatre tours liés, un coup sec, présentée ; puis relancée, un tour en l'air, et l'index la ramène à l'envers
      a.tour = -TAU * file(t, [[0.12, 0], [0.4, 0.8], [0.84, 2.3], [1.22, 3.65], [1.4, 4], [2.3, 4], [2.6, 4.75], [3.04, 6.25], [3.18, 6.5], [3.58, 5], [3.74, 5]]); // prettier-ignore
      const k = Math.max(sm((t - 0.1) / 0.16) * (1 - sm((t - 1.32) / 0.12)), sm((t - 2.24) / 0.14) * (1 - sm((t - 3.48) / 0.14)));
      k > 0 ? glisse(k) : (a.libre = 0);
      const x = cl((t - 2.6) / 0.44);
      a.air = 0.19 * 4 * x * (1 - x);
      // présentée, les doigts se resserrent l'un après l'autre
      if (t > 1.5 && t < 2.2) ((a.d = [T, 'ouverte', 0]), (a.vague = (i) => (i > 1 ? 0.35 * bos(t, 1.6 + (4 - i) * 0.1, 0.3) : 0)));
    } else if (m === 2) {
      if (t < 3.96) bat(papillonInsp(t));
      jet(...JET2, 0.2);
      // ouvert, on le regarde : les doigts se replacent un à un
      if (t > 2.72 && t < 3.24) ((a.d = [T, 'ouverte', 0]), (a.vague = (i) => (i > 1 ? 0.3 * bos(t, 2.74 + (4 - i) * 0.09, 0.28) : 0)));
    } else {
      // un coup sec pour ouvrir, un autre pour fermer ; il se rouvre en l'air, emporté par sa vitesse
      a.ouvre = file(t, [[0, 0.58], [0.1, 0.5], [0.24, 1], [1.16, 1], [1.28, 0.02], [2.36, 0.02], [2.58, 1], [3.5, 1], [4.2, 0.58]]);
      a.tour = -TAU * (cl((t - 1.36) / 0.42) + 2 * cl((t - 2.34) / 0.5));
      t < 2 ? jet(1.36, 0.42, 0.1) : jet(2.34, 0.5, 0.17);
      a.eclat = bos(t, 2.4, 0.9);
      // la gauche s'écarte, puis accompagne la reprise
      a.g = ['repos', 'ouverte', sm((t - 2.1) / 0.3) * (1 - sm((t - 3.1) / 0.4))];
      if (t > 0.4 && t < 1.1) ((a.d = [T, 'ouverte', 0]), (a.vague = (i) => (i ? 0.3 * bos(t, 0.45 + (4 - i) * 0.09, 0.3) : 0)));
    }
  }
  // la main tourne un peu à contresens de ce qui tourne autour d'elle
  if (t >= 0 && m < 2) ((a.orb = a.tour), (a.orbK = m ? a.libre : a.hors));
  if (vif > 0) ((a.roul *= 1 - vif), (a.orbK *= 1 - vif));
  if (vif > 0) {
    // elle frappe en plein tour : tout se remet en place par le plus court
    const r = 1 - vif;
    a.tour = (a.tour - TAU * Math.round(a.tour / TAU)) * r;
    for (const k of ['libre', 'lam', 'man', 'k', 'hors', 'eclat', 'glis', 'air', 'ecarte', 'pousse']) a[k] = (a[k] || 0) * r;
    a.ouvre = mixn(a.ouvre, 1, vif);
    if (vif > 0.5) ((a.d = [T, T, 0]), (a.vague = null));
  }
  if (coup >= 0 && coup < 1) {
    // elle se crispe à l'impact, se détend dans le retour ; la gauche contrebalance
    a.d = [T, T, 0];
    a.vague = null;
    a.viv = 1.8;
    const e = sm(coup / 0.2) * (1 - sm((coup - 0.5) / 0.5));
    a.lh = melG(a.lh, n & 1 ? GAVANT : GRECUL, e);
    a.g = ['repos', n & 1 ? 'ouverte' : 'poing', e * (n & 1 ? 1 : 0.55)];
  }
  if (da > 0) ((a.lh = melG(a.lh, GDASH, sm(da))), (a.g = ['repos', 'ouverte', sm(da)]), coup < 0 && ((a.d = [T, T, 0]), (a.vague = null)));
  if (par >= 0) pareVie(a, m, par);
  return a;
}

/* ----- traînée : un ruban entre le milieu et la pointe de la lame, qui s'efface en un dixième de seconde ----- */
export function trainee(scene) {
  const N = 72,
    W = [[-1 / 16, 9 / 16, 9 / 16, -1 / 16]], // milieu d'une courbe qui passe par quatre points
    pos = new Float32Array(N * 6),
    a = new Float32Array(N * 2),
    g = new THREE.BufferGeometry(),
    id = [];
  for (let i = 0; i < N - 1; i++) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('a', new THREE.BufferAttribute(a, 1).setUsage(THREE.DynamicDrawUsage));
  g.setIndex(id);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uC: { value: new THREE.Color() } },
      vertexShader: 'attribute float a; varying float vA; varying float vS; void main(){ vA = a; vS = mod(float(gl_VertexID), 2.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uC; varying float vA; varying float vS; void main(){ float s = clamp(vS, 0.001, 1.0); gl_FragColor = vec4(mix(uC, vec3(1.0), pow(s, 6.0)), clamp(vA, 0.0, 1.0) * smoothstep(0.0, 1.0, s) * 0.75); }',
    }),
  );
  m.frustumCulled = m.visible = false;
  m.userData.keep = true;
  scene.add(m);
  let L = [];
  const suit = (arme, on, dt, n = 0) => {
    if (on) m.material.uniforms.uC.value.set(RUBAN[n]);
    for (const q of L) q.t += dt;
    L = L.filter((q) => q.t < 0.11);
    if (on && arme) {
      arme.updateMatrixWorld();
      L.unshift({ t: 0, b: BOUTS[n][0].clone().applyMatrix4(arme.matrixWorld), h: BOUTS[n][1].clone().applyMatrix4(arme.matrixWorld) });
      if (L.length > N) L.length = N;
    }
    m.visible = L.length > 1;
    if (!m.visible) return;
    // à peu d'images par seconde, on ajoute des points pour que l'arc reste rond
    let R = L;
    for (let n = 0; n < 2 && R.length * 2 <= N; n++) {
      const Q = [];
      for (let i = 0; i < R.length - 1; i++) {
        const g4 = [R[Math.max(0, i - 1)], R[i], R[i + 1], R[Math.min(R.length - 1, i + 2)]],
          m2 = (k) => g4.reduce((s, q, j) => s.addScaledVector(q[k], W[0][j]), V());
        Q.push(R[i], { t: (R[i].t + R[i + 1].t) / 2, b: m2('b'), h: m2('h') });
      }
      R = [...Q, R.at(-1)];
    }
    for (let i = 0; i < N; i++) {
      const q = R[Math.min(i, R.length - 1)];
      pos.set([q.b.x, q.b.y, q.b.z, q.h.x, q.h.y, q.h.z], i * 6);
      a[i * 2] = a[i * 2 + 1] = i < R.length ? 1 - q.t / 0.11 : 0;
    }
    g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true;
  };
  suit.drop = () => (scene.remove(m), g.dispose(), m.material.dispose());
  return suit;
}
/* Chez les autres : à partir de ce que le réseau annonce (modèle, geste en cours, inspection), on rejoue ici la même vie de la main.
   b.lam vient de net.js ; dt : le temps écoulé pour ce joueur. */
export function chezAutre(b, dt) {
  const l = b.lam;
  if (!l?.main) return void ((b.s.lame = null), (b.lamT = b.lamK = 0));
  const da = l.da ? 1 : 0,
    vif = l.u < 0.7;
  b.lamT = (b.lamT || 0) + dt;
  b.lamK = (b.lamK || 0) + ((vif || da ? 1 : 0) - (b.lamK || 0)) * (1 - Math.exp(-(vif ? 45 : 9) * dt));
  b.s.lame = { u: l.u, n: l.n, da, m: l.m, insp: l.insp, par: l.par, vie: vie(l.m, b.lamT, l.insp, b.lamK, cl((Math.hypot(b.v.x, b.v.z) - 6) / 2.5, 0, 1), l.u < 1 ? l.u : -1, l.n, da, l.par) };
}
