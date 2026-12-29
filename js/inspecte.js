/* Inspection de l'arme : on la prend en main, on la tourne, on la travaille.
   La trajectoire est la même pour tout le monde : œil du joueur, vue de dos, autres joueurs. Tout dépend de l'avancement u (0 à 1).
   Repère de l'œil : x à droite, y en haut, z devant. Angles en degrés : lacet (canon vers la gauche), site (canon vers le haut),
   roulis (le dessus de l'arme penche à droite). Entre deux clés, la courbe est continue : l'arme décrit des arcs et ne s'arrête jamais net. */
import * as THREE from 'three';
import { STYLES } from './styles.js';
import { propre, vuePropre, gestePropre } from './inspections.js'; // sans finition mythique, chaque modèle a son geste
const DE = (k) => Object.fromEntries(Object.entries(STYLES).map(([n, s]) => [n, s[k]]));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  sm = (t) => ((t = cl(t)), t * t * (3 - 2 * t)),
  part = (u, a, b) => cl((u - a) / (b - a)),
  cloche = (u, a, b, c, d) => sm(part(u, a, b)) * (1 - sm(part(u, c, d))),
  sort = (t) => 1 - (1 - cl(t)) ** 3,
  coup = (u, a, l) => (u < a ? 0 : u < a + l * 0.25 ? sm((u - a) / (l * 0.25)) : Math.exp(-(u - a - l * 0.25) * (3.2 / l)) * Math.cos((u - a - l * 0.25) * (5 / l))), // choc amorti
  PI2 = Math.PI * 2,
  D2 = Math.PI / 180;
// courbe lisse passant par des clés [instant, valeurs...]
function courbe(K, u) {
  let i = 0;
  while (i < K.length - 2 && u >= K[i + 1][0]) i++;
  const a = K[i],
    b = K[i + 1],
    p = K[i - 1] || a,
    n = K[i + 2] || b,
    h = b[0] - a[0],
    t = cl((u - a[0]) / h),
    t2 = t * t,
    t3 = t2 * t,
    r = [];
  for (let k = 1; k < a.length; k++) {
    // pente limitée : pas de rebond parasite quand la valeur s'arrête ou change de sens
    const d = (b[k] - a[k]) / h,
      d0 = a === p ? 0 : (a[k] - p[k]) / (a[0] - p[0]),
      d1 = n === b ? 0 : (n[k] - b[k]) / (n[0] - b[0]),
      pente = (x, y) => (x * y <= 0 ? 0 : Math.sign(x) * Math.min((Math.abs(x) + Math.abs(y)) / 2, 2.4 * Math.min(Math.abs(x), Math.abs(y))));
    r.push((2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * pente(d0, d) + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * pente(d, d1));
  }
  return r;
}
export const DUREE = { '': 4.2, prisme: 5, dorure: 5, abysse: 5.2, contretemps: 5.4, ultime: 5.8, ...DE('duree') };

/* Trajectoires : [instant, x, y, z, lacet, site, roulis]. Toutes commencent par un petit élan à contresens, montrent un flanc,
   passent canon en l'air, montrent l'autre, et reviennent avec un léger dépassement. */
const VUE = {
  ...DE('vue'),
  '': [[0, 0.13, -0.16, 0.36, 0, 0, 0], [0.05, 0.15, -0.19, 0.33, -7, -6, 6], [0.17, 0.09, -0.1, 0.45, 66, 27, -20], [0.25, 0.08, -0.085, 0.46, 74, 19, -9], [0.4, 0.07, -0.08, 0.455, 80, 13, -3], [0.48, 0.05, -0.12, 0.42, 42, 44, 6], [0.545, -0.03, -0.13, 0.42, -22, 42, 26], [0.62, -0.09, -0.09, 0.47, -66, 20, 24], [0.7, -0.1, -0.085, 0.475, -72, 14, 15], [0.83, -0.095, -0.08, 0.47, -76, 10, 9], [0.92, 0.07, -0.17, 0.36, -8, 16, -10], [1, 0.13, -0.16, 0.36, 0, 0, 0]],
  // cristal : l'arme quitte la main, éclate et se recompose devant les yeux
  prisme: [[0, 0.13, -0.16, 0.36, 0, 0, 0], [0.05, 0.15, -0.2, 0.33, -8, -9, 8], [0.16, 0.08, -0.1, 0.48, 70, 24, -18], [0.28, 0.06, -0.06, 0.56, 82, 10, -6], [0.45, 0.04, -0.05, 0.58, 86, 6, 0], [0.6, 0.05, -0.06, 0.56, 80, 9, 4], [0.68, 0.06, -0.12, 0.44, 40, 38, 6], [0.76, -0.08, -0.09, 0.47, -62, 20, 24], [0.87, -0.09, -0.08, 0.47, -72, 12, 10], [0.94, 0.07, -0.17, 0.36, -6, 14, -10], [1, 0.13, -0.16, 0.36, 0, 0, 0]],
  // or : un tour au doigt, un lancer, la main rattrape
  dorure: [[0, 0.13, -0.16, 0.36, 0, 0, 0], [0.05, 0.15, -0.21, 0.33, -4, -14, 6], [0.13, 0.1, -0.09, 0.48, 62, 12, -8], [0.34, 0.09, -0.07, 0.5, 72, 14, -4], [0.42, 0.08, -0.2, 0.47, 76, -6, 0], [0.47, 0.08, -0.06, 0.52, 80, 22, 0], [0.63, 0.08, -0.08, 0.52, 82, 8, 0], [0.665, 0.08, -0.16, 0.48, 78, -4, 4], [0.76, -0.08, -0.09, 0.47, -62, 22, 24], [0.86, -0.09, -0.08, 0.47, -72, 13, 10], [0.94, 0.08, -0.17, 0.36, -6, 16, -12], [1, 0.13, -0.16, 0.36, 0, 0, 0]],
  // grands fonds : l'arme flotte, la main la caresse et la laisse dériver
  abysse: [[0, 0.13, -0.16, 0.36, 0, 0, 0], [0.06, 0.14, -0.21, 0.35, -6, -8, 6], [0.19, 0.07, -0.08, 0.52, 70, 22, -22], [0.31, 0.04, -0.045, 0.53, 84, 4, 6], [0.43, 0.07, -0.085, 0.52, 74, 18, -16], [0.55, 0.03, -0.05, 0.52, 62, 8, 12], [0.64, 0.04, -0.12, 0.45, 26, 34, 4], [0.74, -0.08, -0.08, 0.48, -64, 14, 26], [0.86, -0.09, -0.09, 0.48, -74, 18, 8], [0.94, 0.07, -0.18, 0.37, -6, 12, -8], [1, 0.13, -0.16, 0.36, 0, 0, 0]],
  // temps arrêté : la main tourne un cadran invisible, l'arme s'ouvre ; un poing fermé et tout se referme
  contretemps: [[0, 0.13, -0.16, 0.36, 0, 0, 0], [0.05, 0.15, -0.2, 0.33, -8, -8, 6], [0.16, 0.08, -0.1, 0.47, 68, 24, -20], [0.25, 0.07, -0.075, 0.53, 80, 12, -8], [0.42, 0.055, -0.065, 0.54, 84, 9, -2], [0.55, 0.06, -0.075, 0.53, 78, 13, -6], [0.6, 0.02, -0.09, 0.52, 72, 18, -10], [0.67, 0, -0.11, 0.48, 24, 42, 8], [0.755, -0.08, -0.09, 0.48, -64, 20, 24], [0.87, -0.09, -0.08, 0.48, -74, 12, 10], [0.94, 0.07, -0.17, 0.36, -6, 14, -10], [1, 0.13, -0.16, 0.36, 0, 0, 0]],
  // elle quitte les mains, tourne sur elle-même devant les yeux, et revient se poser
  ultime: [[0, 0.13, -0.16, 0.36, 0, 0, 0], [0.05, 0.15, -0.21, 0.33, -6, -10, 6], [0.15, 0.08, -0.11, 0.48, 60, 20, -14], [0.27, 0.03, -0.05, 0.58, 86, 8, -3], [0.46, 0.02, -0.035, 0.6, 90, 3, 2], [0.6, 0.02, -0.045, 0.59, 84, 9, -2], [0.7, 0.02, -0.09, 0.5, 26, 34, 4], [0.78, -0.07, -0.07, 0.5, -66, 14, 18], [0.88, -0.08, -0.07, 0.5, -78, 8, 6], [0.95, 0.07, -0.17, 0.37, -6, 14, -9], [1, 0.13, -0.16, 0.36, 0, 0, 0]],
}; // prettier-ignore

/* Là où un poignet devrait se tordre ou traverser l'arme, elle quitte la main et flotte au-dessus des paumes ouvertes, puis la main la reprend.
   droite, gauche : à quel point chaque main a lâché, de 0 à 1. */
const LEVE = {
  ...DE('leve'),
  '': [0.37, 0.435, 0.86, 0.93, 0.425],
  prisme: [0.17, 0.25, 0.87, 0.94, 0.66],
  dorure: [0.06, 0.12, 0.87, 0.94, 0.68],
  abysse: [0.17, 0.27, 0.87, 0.94, 0.63],
  contretemps: [0.18, 0.26, 0.87, 0.94, 0.63],
  ultime: [0.14, 0.22, 0.88, 0.95, 0.12],
};
export const leve = (style, u) => {
  const [a, b, c, d, g] = LEVE[style || ''];
  return { d: cloche(u, a, b, c, d), g: cloche(u, g, g + 0.07, c, d) };
};

// place et orientation de l'arme ; court : arme de poing, tenue un peu plus près
export function vue(style, u, court, cle) {
  if (!style && propre(cle)) return vuePropre(cle, u);
  const h = leve(style, u).d,
    av = style === 'dorure' ? 0.07 * Math.max(cloche(u, 0.07, 0.11, 0.33, 0.39), cloche(u, 0.42, 0.46, 0.66, 0.72)) : 0,
    [x, y, z, a, b, c] = courbe(VUE[style || ''], u),
    th = a * D2,
    ph = b * D2,
    ro = c * D2,
    up = V(Math.sin(th) * Math.sin(ph), Math.cos(ph), -Math.cos(th) * Math.sin(ph)),
    R = V(Math.cos(th), 0, Math.sin(th)),
    k = court ? 0.82 : 1;
  return {
    o: V(x + (court ? -0.01 : -0.08 * h * Math.sin(2 * th)), y + (court ? 0.015 : 0) + h * (0.05 + 0.007 * Math.sin(u * 31)), z * k + h * (0.03 + 0.1 * Math.max(0, Math.cos(th)) ** 2) + av), // en l'air, elle monte un peu et respire
    g: V(-Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph)),
    u: up.multiplyScalar(Math.cos(ro)).addScaledVector(R, Math.sin(ro)),
    e: sm(part(u, 0, 0.07)) * (1 - sm(part(u, 0.93, 1))),
  };
}

/* Les mains et la mécanique, dans le repère de l'arme (mètres, l'avant vers -z).
   Rend p : où va la main gauche ; o : 1 quand elle se plaque sur le flanc ; tire, verrou, rack : culasse, verrou, pompe ;
   tour, roule, haut : l'arme elle-même ; ecl, nage : pièces écartées, méduses. */
export function gestes(style, u, { G0, d, court, PR }) {
  if (!style && PR && propre(d.cle)) return gestePropre(d.cle, u, { G0, d, PR });
  const long = !court,
    m = d.mag0 || [-0.03, -0.05],
    pompe = !!d.pump && !d.semi,
    verrou = !!d.bolt,
    boit = [-0.062, d.my - 0.012, 0.0], // contre le boîtier
    fond = [-0.045, m[0] - 0.115, m[1] - 0.01], // sous le chargeur
    av = [G0[0], G0[1], G0[2]],
    talon = court ? [-0.05, -0.135, 0.075] : [-0.03, d.my - 0.115, 0.17], // paume sous la crosse : le bras ne passe jamais devant l'arme
    r = { p: null, o: 0, tire: 0, verrou: 0, rack: 0, tour: 0, roule: 0, haut: 0, ecl: 0, nage: 0, choc: 0, lev: leve(style, u), lib: 0, recul: 0 };
  let K, O;
  // la main gauche ouvre la culasse, on regarde dedans, et on la lâche. b : début, f : fin
  const mecanique = (b, f) => {
    const q = part(u, b, f);
    if (pompe) r.rack = sm(part(q, 0.15, 0.38)) * (1 - sm(part(q, 0.62, 0.74)));
    else if (verrou) r.verrou = q > 0 && q < 1 ? q : 0;
    else r.tire = 0.92 * sm(part(q, 0.2, 0.45)) * (1 - sm(part(q, 0.68, 0.74)));
    r.choc += 0.8 * coup(q, pompe ? 0.7 : 0.71, 0.3);
  };
  const H = court ? [-0.03, 0.075, 0.035] : [-0.07, d.my + 0.012, -0.045]; // l'arrière de la glissière, le levier d'armement
  if (STYLES[style]) ({ K, O } = STYLES[style].main(r, u, { av, boit, talon, fond, d, long }));
  else if (style === 'prisme') {
    r.ecl = cloche(u, 0.2, 0.36, 0.56, 0.66);
    r.roule = PI2 * sm(part(u, 0.24, 0.62));
    r.haut = 0.05 * r.ecl + 0.008 * Math.sin(u * 40) * r.ecl;
    r.lib = cloche(u, 0.17, 0.24, 0.57, 0.63);
    // la main s'ouvre dessous, comme pour porter les éclats, puis pousse le tout pour le refermer
    K = [[0, ...av], [0.14, ...av], [0.24, -0.13, -0.17, av[2] * 0.7], [0.4, -0.16, -0.2, av[2] * 0.4], [0.53, -0.13, -0.18, av[2] * 0.75], [0.59, -0.17, -0.12, av[2] * 0.6], [0.645, ...boit], [0.68, ...boit], [0.76, ...talon], [0.88, ...talon], [0.95, ...av], [1, ...av]]; // prettier-ignore
    O = cloche(u, 0.6, 0.64, 0.66, 0.7);
    r.choc = 1.3 * coup(u, 0.645, 0.12);
  } else if (style === 'dorure') {
    const t = part(u, 0.44, 0.665);
    r.tour = PI2 * 2 * sm(part(u, 0.1, 0.33)) - PI2 * 2 * (0.15 * sm(t) + 0.85 * t);
    r.haut = 0.34 * 4 * t * (1 - t);
    r.choc = 1.4 * coup(u, 0.665, 0.12) + 0.5 * coup(u, 0.33, 0.1);
    r.recul = Math.max(cloche(u, 0.07, 0.11, 0.33, 0.39), cloche(u, 0.42, 0.46, 0.66, 0.72)); // l'arme tournoie devant les mains, pas au travers
    r.lib = Math.max(cloche(u, 0.08, 0.12, 0.28, 0.33), cloche(u, 0.42, 0.46, 0.62, 0.67));
    // elle s'écarte pendant le tour, arrête l'arme, accompagne le lancer, puis passe sur la gravure
    K = [[0, ...av], [0.07, ...av], [0.13, -0.24, -0.2, -0.12], [0.28, -0.23, -0.19, -0.1], [0.345, ...av], [0.41, ...av], [0.47, -0.23, -0.17, -0.14], [0.6, -0.24, -0.2, -0.12], [0.675, ...av], [0.76, ...talon], [0.88, ...talon], [0.95, ...av], [1, ...av]]; // prettier-ignore
    O = 0;
  } else if (style === 'abysse') {
    r.nage = cloche(u, 0.14, 0.3, 0.6, 0.72);
    r.haut = 0.022 * r.nage * (1 + Math.sin(u * 22));
    r.tour = 0.1 * Math.sin(u * 17) * r.nage;
    r.lib = cloche(u, 0.46, 0.52, 0.62, 0.66);
    // une longue caresse de la crosse à la bouche, puis la main suit la méduse
    K = [[0, ...av], [0.14, ...av], [0.22, -0.075, long ? d.my : -0.04, long ? 0.1 : 0.03], [0.42, -0.07, long ? d.my + 0.005 : -0.06, d.muzzle * (long ? 0.66 : 0.5)], [0.5, -0.13, long ? d.my + 0.05 : -0.1, d.muzzle * 0.45], [0.6, long ? -0.19 : -0.1, long ? 0 : -0.16, long ? -0.1 : 0], [0.67, ...boit], [0.76, ...talon], [0.88, ...talon], [0.95, ...av], [1, ...av]]; // prettier-ignore
    O = cloche(u, 0.17, 0.22, 0.42, 0.5);
  } else if (style === 'ultime') {
    // les deux mains s'ouvrent, l'astre se lève derrière l'arme, elle fait un tour complet
    r.nage = cloche(u, 0.17, 0.4, 0.62, 0.74);
    r.roule = PI2 * sm(part(u, 0.26, 0.64));
    r.haut = 0.035 * r.nage * (1 + 0.25 * Math.sin(u * 26));
    r.lib = cloche(u, 0.13, 0.2, 0.86, 0.93);
    r.choc = 1.1 * coup(u, 0.945, 0.1);
    K = [[0, ...av], [0.1, ...av], [0.2, -0.17, -0.13, av[2] * 0.8], [0.34, -0.22, -0.18, av[2] * 0.6], [0.5, -0.21, -0.2, av[2] * 0.7], [0.63, -0.18, -0.16, av[2] * 0.7], [0.76, ...talon], [0.88, ...talon], [0.95, ...av], [1, ...av]]; // prettier-ignore
    O = 0;
  } else if (style === 'contretemps') {
    r.ecl = cloche(u, 0.2, 0.42, 0.575, 0.61);
    r.haut = 0.03 * r.ecl;
    r.choc = 1.5 * coup(u, 0.6, 0.12);
    r.lib = cloche(u, 0.16, 0.22, 0.53, 0.58);
    // un tour et demi autour du cadran, la main se referme et plaque tout en place
    const c = [long ? -0.17 : -0.13, long ? d.my - 0.05 : -0.1, long ? -0.06 : -0.02],
      cer = (t, k) => [t, c[0], c[1] + 0.07 * Math.cos(k), c[2] + 0.07 * Math.sin(k)];
    K = [[0, ...av], [0.13, ...av], cer(0.21, 0), cer(0.26, 1.57), cer(0.31, 3.14), cer(0.36, 4.71), cer(0.41, 6.28), cer(0.46, 7.85), cer(0.51, 9.42), [0.555, -0.22, c[1] + 0.02, c[2]], [0.6, ...boit], [0.66, ...boit], [0.76, ...talon], [0.88, ...talon], [0.95, ...av], [1, ...av]]; // prettier-ignore
    O = 0.6 * cloche(u, 0.17, 0.22, 0.5, 0.56) + cloche(u, 0.56, 0.6, 0.63, 0.67);
  } else {
    // la main file le long du garde-main, ouvre la culasse et la lâche, tape le chargeur, puis soutient la crosse
    K = [[0, ...av], [0.13, ...av], [0.215, ...H], [0.285, H[0], H[1], H[2] + (pompe || verrou ? 0 : 0.05)], [0.325, H[0], H[1], H[2] + (pompe || verrou ? 0 : 0.05)], [0.345, H[0] - 0.02, H[1] - 0.01, H[2] + 0.06], [0.4, fond[0], fond[1] - 0.05, fond[2]], [0.43, ...fond], [0.47, ...fond], [0.56, ...talon], [0.84, ...talon], [0.94, ...av], [1, ...av]]; // prettier-ignore
    if (pompe || verrou) K.splice(2, 7);
    O = pompe || verrou ? 0 : cloche(u, 0.16, 0.215, 0.34, 0.39);
    r.choc = pompe || verrou ? 0 : 0.7 * coup(u, 0.43, 0.1);
    if (!verrou) mecanique(0.18, 0.4);
  }
  if (verrou) mecanique(...(style ? [0.75, 0.9] : [0.62, 0.84])); // au fusil à verrou, c'est la main droite qui travaille, flanc droit vers l'œil
  let p = courbe(K, u);
  p[2] += 0.085 * r.rack; // la main suit le fût de la pompe
  r.p = V(...p);
  r.o = court ? Math.max(cl(O), 1 - cloche(u, 0.1, 0.16, 0.9, 0.96) * 0.35) : cl(O);
  return r;
}
