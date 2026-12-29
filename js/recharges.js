/* Une façon de recharger par modèle réel (reelles.js). Même durée que l'arme d'origine : seul le geste change.
   Tout dépend de l'avancement u, de 0 à 1 : les autres joueurs et le film voient la même chose.
   Rend la même chose que la recharge normale (man.js) : p, le poignet gauche dans le repère de l'arme ; mag / mr, le chargeur ;
   roule, l'arme couchée sur le côté ; tour, l'arme qui tourne au doigt ; fp, corps : une autre tenue de l'arme pendant le geste ; mq : la main gauche [doigts, paume, force] ; ouvert, la culasse ; choc, ce que la main fait sentir ;
   tenu : ce que la main tient et quand (saisies.js), qui corrige p et pose les doigts ; jet : l'instant où le vieux chargeur est lâché. */
import * as THREE from 'three';
import { accroche } from './saisies.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  sm = (t) => ((t = cl(t)), t * t * (3 - 2 * t)),
  part = (u, a, b) => cl((u - a) / (b - a)),
  mix = (a, b, k) => a + (b - a) * k,
  PI2 = Math.PI * 2;
// repères communs aux armes à chargeur
const base = (m, d, G0) => {
  const maison = V(0, ...d.mag0), M0 = V(...d.magB).add(maison).add(V(-0.056, -0.018, 0)), b = [M0.x, M0.y, M0.z]; // prettier-ignore
  // au pistolet, le chargeur entre selon l'inclinaison de la poignée
  return { maison, M0, b, en: (x, y, z) => [b[0] + x, b[1] + y, b[2] + z - (m.short ? 0.3 * y : 0)], G0 };
};
// la glissière ou le levier que la main tire : il la suit, puis elle lâche au fond
// chargeur vide, elle est déjà ouverte : la main la prend là, tire encore un peu et la libère
export const fond = (a, b) => (q) => 1 + 0.15 * sm(part(q, a, b));
export const tire = (s, a, b, d, f) => ({ s, a, b, da: 0.09, db: 0.07, en: (u) => V(0, 0, (s === 'te' ? 0.055 : d.course) * f(u)) });
// chargeur tourné dans la main : c'est son talon qui reste dans la paume
const tenu = (at, d, r) => { const B = V(...d.magB); return at.add(B).sub(B.clone().applyEuler(new THREE.Euler(...r))); }; // prettier-ignore
/* Tir rapproché : l'arme près du visage, en travers. puits : on montre le puits du chargeur ; coin : on regarde dans la chambre.
   fp : place de l'arme à la première personne (x à droite, y en haut, z devant) ; corps : la même idée, vue de dehors. */
export const rapproche = (k, puits, coin, coup = 0) => {
  const c = -0.62 + 1.6 * puits + 0.25 * coup - 0.12 * coin,
    l = 0.42 + 0.25 * puits + 0.3 * coin;
  return { fp: { k, o: [0.045, -0.095, 0.33], g: [-Math.sin(l * 1.5), 0.12, Math.cos(l * 1.5)], u: [Math.sin(c), Math.cos(c), 0] }, corps: { k, av: -0.13, ht: 0.03, lac: l, cant: c } };
};
const G = {
  /* USP-S : le chargeur tombe tout seul, le neuf entre, puis la main tire la glissière par-dessus. */
  pistolet2(m, u, vide, { G0, trajet, bosse, ceint }, d) {
    const { maison, M0, b, en } = base(m, d, G0),
      S = [-0.075, 0.062, 0.045],
      K = [[0, ...G0], [0.1, ...en(-0.05, -0.08, 0)], [0.24, ...ceint], [0.3, ...ceint], [0.45, ...en(0, -0.09, 0.01)], [0.52, ...b], [0.56, ...b]]; // prettier-ignore
    if (vide) K.push([0.67, ...S], [0.74, S[0], S[1], S[2] + 0.045], [0.78, S[0] - 0.03, S[1] - 0.005, S[2] + 0.05], [0.93, ...G0]);
    else K.push([0.74, ...G0]);
    const p = trajet([...K, [1.01, ...G0]], u),
      c = part(u, 0.05, 0.25),
      tient = u > 0.3 && u < 0.52,
      T = fond(0.67, 0.74);
    return { p, jet: 0.05, tenu: [{ s: 'mag', a: 0.3, b: 0.55, fond: 0.52 }, ...(vide ? [tire('gliss', 0.67, 0.74, d, T)] : [])], o: 1, mag: u < 0.27 ? maison.clone().add(V(-0.03 * c, -0.55 * c * c - 0.03 * c, 0.1 * c * c)) : tient ? p.clone().sub(M0).add(maison) : null, mr: u < 0.27 ? [0.9 * c * c, 0, 0.4 * c] : null, voir: u < 0.25 || u > 0.31, choc: 0.4 * bosse(u, 0.03, 0.12) + 1.1 * bosse(u, 0.49, 0.61) + 0.8 * bosse(u, vide ? 0.73 : 9, vide ? 0.85 : 10), tire: vide && u > 0.67 && u < 0.755 ? T(u) : 0, ouvert: vide ? 1 - sm(part(u, 0.755, 0.785)) : 0, tour: 0, roule: 0.42 * sm(part(u, 0.02, 0.1)) * (1 - sm(part(u, 0.84, 0.97))) }; // prettier-ignore
  },
  /* Glock : un coup de poignet envoie le chargeur vide sur le côté, la paume claque le neuf, le pouce lâche la glissière. */
  pistolet3(m, u, vide, { G0, trajet, bosse, ceint }, d) {
    const { maison, M0, b, en } = base(m, d, G0),
      p = trajet([[0, ...G0], [0.18, ...ceint], [0.25, ...ceint], [0.39, ...en(-0.01, -0.13, 0.02)], [0.45, ...b], [0.5, ...b], [0.56, ...en(-0.03, -0.09, 0.03)], [0.62, ...b], [0.66, ...b], [0.84, ...G0], [1.01, ...G0]], u), // prettier-ignore
      v = part(u, 0.07, 0.34),
      tient = u > 0.25 && u < 0.45;
    return { p, jet: 0.07, tenu: [{ s: 'mag', a: 0.25, b: 0.66, fond: 0.45 }], o: 1, mag: u < 0.24 ? maison.clone().add(V(-0.75 * v, 0.16 * v - 0.9 * v * v, 0.05 * v)) : tient ? p.clone().sub(M0).add(maison) : null, mr: u < 0.24 ? [2 * v, 4 * v, 11 * v] : null, voir: u < 0.24 || u > 0.26, choc: 0.8 * bosse(u, 0.03, 0.14) + 0.9 * bosse(u, 0.42, 0.53) + 1.2 * bosse(u, 0.59, 0.72), tire: 0, ouvert: vide ? 1 - sm(part(u, 0.73, 0.755)) : 0, tour: 0, roule: 1.35 * bosse(u, 0, 0.2) - 0.3 * bosse(u, 0.7, 0.86) }; // prettier-ignore
  },
  /* Beretta : tir rapproché. L'arme monte de profil près du visage, la main prend le chargeur neuf et l'attend dessous ; un coup de
     poignet sec jette le vide au loin, le neuf entre aussitôt, la main tire la glissière par-dessus, et un coup d'œil dans la chambre. */
  pistolet4(m, u, vide, { G0, trajet, bosse }, d) {
    const { maison, M0, b, en } = base(m, d, G0),
      S = [-0.072, 0.06, 0.04],
      N = [-0.074, 0.03, -0.1], // le bout de la glissière, pincé
      A = [-0.035, -0.215, -0.07], // là où le chargeur neuf attend
      K = [[0, ...G0], [0.04, ...G0], [0.12, -0.17, -0.3, 0.1], [0.15, -0.17, -0.3, 0.1], [0.225, ...A], [0.335, A[0], A[1] + 0.008, A[2]], [0.39, ...en(0, -0.075, 0.012)], [0.425, ...b], [0.46, ...b]]; // prettier-ignore
    if (vide) K.push([0.545, ...S], [0.585, S[0], S[1], S[2] + 0.045], [0.61, S[0] - 0.02, S[1] - 0.004, S[2] + 0.055], [0.7, ...N]);
    else K.push([0.6, ...N]);
    const a = vide ? 0.7 : 0.6,
      p = trajet([...K, [a + 0.04, ...N], [a + 0.09, N[0], N[1], N[2] + 0.014], [a + 0.13, N[0], N[1], N[2] + 0.014], [a + 0.155, ...N], [0.96, ...G0], [1.01, ...G0]], u), // prettier-ignore
      serre = sm(part(u, 0, 0.1)) * (1 - sm(part(u, 0.88, 1))), // l'arme près du visage
      profil = 1 - sm(part(u, 0.45, 0.55)), // de profil, canon en haut à gauche
      coin = sm(part(u, a - 0.02, a + 0.05)) * (1 - sm(part(u, a + 0.13, a + 0.2))), // on regarde dans la chambre
      // le coup de poignet : un léger élan, l'arme claque sur le dos, revient
      claque = (q) => -0.2 * sm(part(q, 0.19, 0.24)) * (1 - sm(part(q, 0.24, 0.27))) + 1.4 * sm(part(q, 0.245, 0.29)) * (1 - sm(part(q, 0.3, 0.37))),
      fouet = claque(u),
      sorti = 0.014 * sm(part(u, 0.06, 0.1)), // le verrou est pressé : le vide dépasse
      v = part(u, 0.282, 0.42),
      tient = u > 0.135 && u < 0.425,
      R = new THREE.Euler(0, 0, claque(u - 0.016)), // l'image de l'arme suit d'un souffle
      r0 = rapproche(serre, 0, coin),
      g = V(-0.8, 0.46, 0.38).normalize(),
      h = V(0.53, 0.85, 0).addScaledVector(g, -V(0.53, 0.85, 0).dot(g)).normalize().applyAxisAngle(g, -fouet),
      L = (x, y) => x.map((q, i) => mix(q, y[i], profil));
    // la main qui attend ne suit pas le coup de poignet
    if (tient && u < 0.37) p.applyEuler(R);
    const neuf = tient ? p.clone().sub(M0.clone().sub(maison).applyEuler(u < 0.37 ? R : new THREE.Euler())) : null;
    const T = fond(0.545, 0.585),
      N_ = (q) => 0.32 * sm(part(q, a + 0.04, a + 0.09)) * (1 - sm(part(q, a + 0.13, a + 0.155)));
    return { p, tenu: [{ s: 'mag', q: 'mag2', a: 0.135, b: 0.445, db: 0.04, fond: 0.425 }, ...(vide ? [tire('gliss', 0.545, 0.585, d, T)] : []), tire('bout', a, a + 0.155, d, N_)], o: 1, mag: u < 0.42 ? (v > 0 ? maison.clone().add(V(0, -0.05, 0)).add(V(-0.12 * v, -0.42 * v - 0.5 * v * v, -0.95 * v)).applyEuler(R) : maison.clone().add(V(0, -sorti, 0.43 * sorti))) : null, mr: u < 0.42 ? [9 * v, 0, 5 * v] : null, mag2: neuf, mr2: tient ? [0, 0, u < 0.37 ? R.z : 0] : null, voir: true, choc: 1.1 * bosse(u, 0.27, 0.36) + 1.3 * bosse(u, 0.41, 0.52) + 0.8 * bosse(u, vide ? 0.585 : 9, vide ? 0.68 : 10), tire: Math.max(vide && u > 0.545 ? T(u) * (1 - sm(part(u, 0.59, 0.61))) : 0, N_(u)), ouvert: vide && u < 0.585 ? 1 : 0, tour: 0, roule: 0, fp: { k: serre, o: L(r0.fp.o, [0.075, -0.045, 0.36]), g: L(r0.fp.g, [g.x, g.y, g.z]), u: L(r0.fp.u, [h.x, h.y, h.z]) }, corps: { k: serre, av: -0.13, ht: mix(0.03, 0.06, profil), lac: mix(r0.corps.lac, 0.75, profil), cant: mix(r0.corps.cant, 0.25, profil) + fouet } }; // prettier-ignore
  },
  /* M4 : bascule sèche, le chargeur vide file ; le neuf claque, puis la paume frappe l'arrêtoir sur le flanc. */
  fusil2(m, u, vide, { G0, trajet, bosse, ceint }, d) {
    const { maison, M0, b, en } = base(m, d, G0),
      F = [-0.092, 0.006, -0.05],
      K = [[0, ...G0], [0.12, ...en(-0.06, -0.06, 0.02)], [0.23, ...ceint], [0.29, ...ceint], [0.43, ...en(0, -0.12, 0.015)], [0.5, ...b], [0.54, ...b]]; // prettier-ignore
    if (vide) K.push([0.63, F[0] - 0.075, F[1] + 0.02, F[2] + 0.01], [0.68, ...F], [0.71, ...F], [0.9, ...G0]);
    else K.push([0.6, ...en(-0.01, -0.07, 0.01)], [0.65, ...b], [0.68, ...b], [0.86, ...G0]);
    const p = trajet([...K, [1.01, ...G0]], u),
      c = part(u, 0.06, 0.28),
      tient = u > 0.29 && u < 0.5;
    return { p, jet: 0.06, tenu: [{ s: 'mag', a: 0.29, b: 0.54, db: vide ? 0.06 : 0.04 }, vide ? { s: 'claque', a: 0.68, b: 0.71, da: 0.05, db: 0.08, en: () => V() } : { s: 'mag', a: 0.65, b: 0.68, da: 0.05 }], o: vide ? sm(part(u, 0.56, 0.63)) * (1 - sm(part(u, 0.74, 0.84))) : 0, mag: u < 0.28 ? maison.clone().add(V(0.16 * c, -0.05 * c - 0.8 * c * c, -0.1 * c)) : tient ? p.clone().sub(M0).add(maison) : null, mr: u < 0.28 ? [-1.6 * c, 0.4 * c, -1.2 * c] : null, voir: u < 0.26 || u > 0.3, choc: 0.7 * bosse(u, 0.02, 0.12) + 1.1 * bosse(u, 0.47, 0.6) + (vide ? 1.2 * bosse(u, 0.665, 0.8) : 0.8 * bosse(u, 0.63, 0.75)), tire: 0, ouvert: vide ? 1 - sm(part(u, 0.69, 0.705)) : 0, tour: 0, roule: -0.85 * bosse(u, 0, 0.24) }; // prettier-ignore
  },
  /* M4 classique : le chargeur tombe tout droit, le neuf monte tout droit, la main tire dessus pour vérifier qu'il tient ;
     chargeur vide, elle accroche la poignée en T, derrière le boîtier, la tire à fond et la lâche. */
  fusil3(m, u, vide, { G0, trajet, bosse, ceint }, d) {
    const { maison, M0, b, en } = base(m, d, G0),
      H = [-0.066, 0.062, 0.112], // la poignée en T
      K = [[0, ...G0], [0.09, ...en(-0.05, -0.05, 0.01)], [0.21, ...ceint], [0.26, ...ceint], [0.39, ...en(0, -0.13, 0.0)], [0.46, ...b], [0.49, ...b], [0.52, ...en(0, -0.012, 0)], [0.55, ...en(0, -0.012, 0)]]; // prettier-ignore
    if (vide) K.push([0.66, ...H], [0.68, ...H], [0.735, H[0], H[1], H[2] + 0.06], [0.76, H[0] - 0.02, H[1] + 0.004, H[2] + 0.07], [0.92, ...G0]);
    else K.push([0.8, ...G0]);
    const p = trajet([...K, [1.01, ...G0]], u),
      c = part(u, 0.05, 0.27),
      tient = u > 0.26 && u < 0.46,
      k = vide ? sm(part(u, 0.55, 0.66)) * (1 - sm(part(u, 0.78, 0.94))) : 0;
    return { p, jet: 0.05, tenu: [{ s: 'mag', a: 0.26, b: 0.55 }, ...(vide ? [tire('te', 0.68, 0.735, d, (q) => sm(part(q, 0.68, 0.735)))] : [])], o: 0.55 * k, mq: [[0.72, 0.1, 0.2], [0.25, -0.75, -0.6], k], mag: u < 0.255 ? maison.clone().add(V(0.01 * c, -0.02 * c - 0.85 * c * c, 0.02 * c)) : tient ? p.clone().sub(M0).add(maison) : null, mr: u < 0.255 ? [0.35 * c * c, 0, 0.12 * c] : null, voir: u < 0.25 || u > 0.27, choc: 0.3 * bosse(u, 0.03, 0.1) + 1.1 * bosse(u, 0.435, 0.55) + 1.0 * bosse(u, vide ? 0.725 : 9, vide ? 0.84 : 10), tire: vide ? sm(part(u, 0.68, 0.735)) * (1 - sm(part(u, 0.75, 0.77))) : 0, tirette: vide ? sm(part(u, 0.68, 0.735)) * (1 - sm(part(u, 0.75, 0.775))) : 0, ouvert: vide && u < 0.745 ? 1 : 0, tour: 0, roule: 0, fp: { k, o: [0.1, -0.155, 0.47], g: [-0.5, 0.16, 1], u: [0.3, 1, 0] }, corps: { k, av: 0.02, ht: -0.03, lac: 0.2, cant: 0.2 } }; // prettier-ignore
  },
  /* Benelli M4 (« quad load », vu à la première personne) : l'arme retournée pointe devant, le ventre vers soi. Quatre cartouches prises d'un coup à la ceinture, alignées sous la paume ;
     le pouce pousse une paire dans le tube, la main recule, puis pousse la seconde. */
  pompe2(m, u, vide, { G0, trajet }) {
    const T = [0.36, 0.56], // le début de chaque poussée
      L = 0.13, // sa durée
      A = [-0.17, -0.3, 0.1], // à la ceinture
      W = V(-0.1, 0.032, 0.088), // le poignet, derrière la paire : les cartouches dépassent des doigts
      haut = V(0, 0.03, -0.05), // devant la trappe
      bas = V(0, -0.008, -0.075), // dans la trappe
      fond = V(0, -0.04, -0.225), // dans le tube
      k2 = part(u, T[0] + L + 0.01, T[1] - 0.02), // la main revient à la seconde paire
      ou = (t0) => { const q = part(u, t0 - 0.05, t0), r = sm(part(u, t0, t0 + L)); return haut.clone().lerp(bas, sm(q)).lerp(fond, r); }, // prettier-ignore
      h = u < T[0] + L ? ou(T[0]) : ou(T[0]).lerp(haut, sm(k2)).lerp(ou(T[1]), u > T[1] - 0.05 ? 1 : 0),
      pris = trajet([[0, ...G0], [0.12, ...A], [0.17, ...A], [0.3, haut.x + W.x, haut.y + W.y + 0.012, haut.z + W.z], [1.01, 0, 0, 0]], u), // prettier-ignore
      fin = trajet([[T[1] + L, fond.x + W.x, 0.012 + W.y, bas.z + W.z - 0.02], [T[1] + L + 0.06, fond.x + W.x - 0.06, bas.y + W.y + 0.05, bas.z + W.z - 0.02], [0.95, ...G0], [1.01, ...G0]], Math.max(u, T[1] + L)),
      // le pouce avance avec la paire, mais la paume s'arrête au bord de la trappe
      mw = h.clone().add(W); // prettier-ignore
    // la main s'arrête au bord de la trappe, le pouce pousse le reste
    const bord = (v) => V(v.x, Math.max(v.y, 0.012), Math.max(v.z, bas.z - 0.02));
    mw.copy(bord(h)).add(W);
    const p = u < 0.3 ? pris : u < T[1] + L ? mw : fin,
      tient = u > 0.17 && u < T[0] + L,
      c1 = u < 0.3 ? p.clone().sub(W) : h.clone(),
      c2 = u < T[1] - 0.05 ? p.clone().sub(W).add(V(0.021, 0.004 * (1 - k2), 0.008).multiplyScalar(1 - 0.0 * k2)) : h.clone(),
      coup = (t0) => sm(part(u, t0 + 0.02, t0 + 0.06)) * (1 - sm(part(u, t0 + 0.08, t0 + 0.17))),
      k = sm(part(u, 0.02, 0.14)) * (1 - sm(part(u, 0.72, 0.87)));
    return { p, tenu: [{ s: 'cart', a: 0.17, b: T[1] + L, en: () => p.clone().sub(W) }], o: 0, mq: [[0.93, -0.12, -0.35], [0.12, -1, 0.05], sm(part(u, 0.14, 0.26)) * (1 - sm(part(u, 0.7, 0.8)))], mag: tient ? c1 : null, mag2: u > 0.17 && u < T[1] + L ? c2 : null, voir: false, choc: 0.7 * coup(T[0]) + 0.9 * coup(T[1]), rack: 0, tire: 0, ouvert: vide && u < 0.84 ? 1 : 0, tour: 0, roule: Math.PI * (sm(part(u, 0.03, 0.17)) - sm(part(u, 0.73, 0.87))), suit: true, fp: { k, o: [0.115, -0.215, 0.4], g: [-0.3, 0.42, 0.86], u: [-0.05, 0.86, -0.5] }, corps: { k, av: -0.05, ht: -0.1, lac: 0.4, cant: -0.2 } }; // prettier-ignore
  },
};
export const geste = (cle, m, u, vide, o) => G[cle]?.(m, u, vide, o, m.gun[0].userData) || null;
// étapes [instant, x, y, z] parcourues en douceur
const trajet = (K, u) => {
  let i = 0;
  while (i < K.length - 2 && u >= K[i + 1][0]) i++;
  const a = K[i],
    b = K[i + 1],
    e = sm((u - a[0]) / (b[0] - a[0]));
  return V(mix(a[1], b[1], e), mix(a[2], b[2], e), mix(a[3], b[3], e));
};
const bosse = (u, a, b) => sm((u - a) / ((b - a) * 0.4)) * (1 - sm((u - a - (b - a) * 0.45) / ((b - a) * 0.55)));
/* Recharge, dans le repère de l'arme : la main gauche saisit le chargeur, le tire, va en prendre un autre à la ceinture,
   l'enfonce, puis arme la culasse si elle était restée ouverte. u de 0 à 1.
   G0 : le poignet au repos (prises.js) ; legende : la recharge propre à une finition légendaire, si elle en a une. */
const FIN = {};
const HAUT = { court: { o: [0.075, -0.05, 0.42], g: [-0.42, 0.36, 1], u: [0.5, 1, 0] }, long: { o: [0.11, -0.085, 0.36], g: [-0.42, 0.34, 1], u: [0.55, 1, 0] } };
export function recharge(m, u, vide, G0, legende) {
  const d = m.gun[0].userData,
    brut = (q) => (legende ? legende(q, { G0, trajet, bosse, ceint }) : geste(d.cle, m, q, vide, { G0, trajet, bosse, ceint }) || simple(m, q, vide, G0, d));
  const cle = [d.cle, d.fin, vide, !!legende].join();
  if (!FIN[cle]) {
    // l'instant où le geste a ramené la main sur l'arme
    let t = 0.985;
    while (t > 0.6 && brut(t - 0.01).p.distanceTo(V(...G0)) < 0.004) t -= 0.01;
    FIN[cle] = t;
  }
  const rl = accroche(brut(u), u, d, brut, FIN[cle]);
  // à l'œil, l'arme se tient un peu plus haut : la main et ce qu'elle apporte restent dans l'image
  if (!d.pump && !rl.fp?.k) rl.fp = { ...(m.short ? HAUT.court : HAUT.long), k: sm(part(u, 0.02, 0.16)) * (1 - sm(part(u, 0.82, 0.98))) };
  return rl;
}
const ceint = [-0.1, -0.36, 0.2]; // la main à la ceinture
function simple(m, u, vide, G0, d) {
  if (d.pump) {
    /* Cartouche par cartouche : pincée sur la crosse, où elle est debout, couchée en chemin, présentée sous la trappe ;
       les doigts s'arrêtent au bord, le pouce la pousse au fond. */
    const n = 3,
      a = 0.1,
      w = (0.82 - a) / n,
      k = cl((u - a) / w, 0, n - 1e-4),
      i = Math.floor(k),
      t0 = a + i * w,
      q = k - i,
      W = V(-0.085, -0.05, 0.045), // du poignet à la cartouche, à peu près : la saisie corrige
      A = [-0.072, 0.026, 0.135 + 0.022 * i], // le long de la crosse
      B = [-0.055, -0.045, -0.04], // en chemin, sous l'arme
      C = [0, -0.018, -0.088], // devant la trappe
      D = [0, 0.014, -0.16], // dans le tube
      ou = (t) => trajet([[0, ...A], [0.3, ...A], [0.5, ...B], [0.62, ...C], [0.7, C[0], C[1] + 0.003, C[2] - 0.004], [0.9, ...D], [1.01, ...D]], t),
      bord = (v) => V(v.x, Math.min(v.y, -0.012), Math.max(v.z, -0.112)),
      debout = (t) => 1 - sm(part(t, 0.34, 0.58)),
      F = bord(V(...D)).add(W), // la main au bord de la trappe
      main = q < 0.3 ? trajet([[0, F.x, F.y, F.z], [0.13, F.x - 0.09, F.y - 0.03, 0.05], [0.3, A[0] + W.x, A[1] - W.z, A[2] + W.y], [0.31, 0, 0, 0]], q) : bord(ou(q)).add(W.clone().applyAxisAngle(V(1, 0, 0), (Math.PI / 2) * debout(q))),
      p = u < a + 0.3 * w ? trajet([[0.02, ...G0], [a + 0.3 * w, A[0] + W.x, A[1] - W.z, A[2] + W.y], [1.01, 0, 0, 0]], Math.max(u, 0.02)) : u < 0.82 ? main : trajet([[0.82, F.x, F.y, F.z], [0.9, ...G0], [1.01, ...G0]], u);
    return { p, o: 0, tenu: [{ s: 'cart', a: t0 + 0.3 * w, b: t0 + 0.88 * w, da: 0.24 * w, db: 0.13 * w, en: (t) => bord(ou((t - t0) / w)), droit: (t) => [(Math.PI / 2) * debout((t - t0) / w), 0, 0] }], suit: true, mag: u > a && u < 0.82 && q > 0.27 && q < 0.92 ? ou(q) : null, mr: [(Math.PI / 2) * debout(q), 0, 0], voir: false, choc: u > a && u < 0.82 ? bosse(q, 0.7, 1) : 0, rack: bosse(u, 0.89, 1), ouvert: 0 }; // prettier-ignore
  }
  const { maison, M0, b, en } = base(m, d, G0),
    H = m.short ? null : [-0.085, 0.042, 0.012],
    K = [[0, ...G0], [0.15, ...b], [0.27, ...en(-0.02, -0.13, 0.02)], [0.35, ...ceint], [0.39, ...ceint], [0.52, ...en(0, -0.08, 0.01)], [0.585, ...b], [0.62, ...b]]; // prettier-ignore
  if (vide && H) K.push([0.7, ...H], [0.77, H[0], H[1], H[2] + 0.05], [0.8, H[0] - 0.02, H[1], H[2] + 0.03]);
  K.push([vide && H ? 0.92 : 0.8, ...G0], [1.01, ...G0]);
  const p = trajet(K, u),
    tient = u > 0.15 && u < 0.585,
    T = fond(0.7, 0.77);
  return {
    p,
    tenu: [{ s: 'mag', a: 0.15, b: 0.62, fond: 0.585 }, ...(vide && H ? [tire('levier', 0.7, 0.77, d, T)] : [])],
    o: vide && H ? sm((u - 0.62) / 0.07) * (1 - sm((u - 0.8) / 0.08)) : m.short ? sm((u - 0.62) / 0.12) : 0, // de la coupe à la prise de flanc
    mag: tient ? p.clone().sub(M0).add(maison) : null,
    voir: u < 0.345 || u > 0.38,
    choc: bosse(u, 0.55, 0.68) + 0.7 * bosse(u, vide && H ? 0.76 : 9, vide && H ? 0.86 : 10),
    tire: vide && H && u > 0.7 ? T(u) * (1 - sm((u - 0.785) / 0.03)) : 0,
    ouvert: vide && u < (H ? 0.77 : 0.74) ? 1 : 0,
  };
}
// verrou du M40A3 : l'arme se couche vers la main le temps d'éjecter, puis revient d'un coup sec
export const verrouM40 = (bu) => 0.5 * sm(part(bu, 0.12, 0.3)) * (1 - sm(part(bu, 0.72, 0.86)));
// les sons, posés sur les mêmes temps : [son, moment, volume, hauteur]
export const SONS = {
  pistolet2: [['pist_out', 0.04, 0.9, 0.94], ['pist_in', 0.505], ['pist_culasse', 0.735, 1, 0.94]],
  pistolet3: [['pist_out', 0.04, 1, 1.1], ['pist_in', 0.44, 0.8, 1.12], ['pist_in', 0.61, 1, 0.9], ['pist_culasse', 0.72, 0.9, 1.12]],
  pistolet4: [['pist_out', 0.05, 0.5, 1.3], ['coup_vent', 0.25, 0.7, 1.7], ['pist_out', 0.265, 1, 1.02], ['pist_in', 0.41, 1, 0.96], ['pist_culasse', 0.575], ['pist_culasse', 0.79, 0.35, 1.35]],
  fusil2: [['fus_out', 0.04, 1, 1.06], ['fus_in', 0.42], ['fus_culasse', 0.68, 1, 1.12]],
  fusil3: [['fus_out', 0.04, 0.9, 1], ['fus_in', 0.385], ['pist_in', 0.51, 0.35, 0.8], ['fus_culasse', 0.68, 1, 0.94]],
  pompe2: [['cartouche', 0.37], ['cartouche', 0.44, 0.9, 1.1], ['cartouche', 0.57, 1, 1.06], ['cartouche', 0.64, 0.9, 1.18], ['fus_culasse', 0.83, 1, 0.86]],
};
