/* Les inspections des armes à feu : un geste par modèle, et un par finition mythique, qui le remplace.
   Les mains sont détachées du corps : elles tiennent vraiment l'arme, la quittent pour un geste précis, et la reprennent.
   Tout dépend de l'avancement u, de 0 à 1 : l'œil du joueur, la vue de dos et les autres joueurs voient la même chose.

   arme : [instant, place, canon, dessus]. Repère de l'œil : x à droite, y en haut, z devant.
   L, R : où va chaque main, [instant, pose, doigts]. R absent : la droite ne quitte pas la poignée.
   M : le chargeur (ou la cartouche), dans le repère de l'arme ; absent, il reste en place.
   Une pose se donne dans le repère de l'arme (ici), ou devant l'œil (oeil) : elle est alors convertie d'après la place de l'arme.
   Entre deux clés la courbe est continue ; la rotation suit la place avec un léger retard, c'est ce qui donne du poids. */
import * as THREE from 'three';
import { posture } from './mains.js';
import { ECARTS } from './ecarts.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  Q = () => new THREE.Quaternion(),
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  sm = (t) => ((t = cl(t)), t * t * (3 - 2 * t)),
  part = (u, a, b) => cl((u - a) / (b - a)),
  creneau = (u, a, b, c, d) => sm(part(u, a, b)) * (1 - sm(part(u, c, d))),
  // un choc : il part d'un coup et s'amortit
  coup = (u, a, l) => (u < a ? 0 : u < a + l * 0.2 ? sm((u - a) / (l * 0.2)) : Math.exp(-(u - a - l * 0.2) * (3.4 / l)) * Math.cos((u - a - l * 0.2) * (5.5 / l))),
  _m = new THREE.Matrix4();
// -z vers a, y vers h
const repere = (a, h) => {
  const Z = a.clone().normalize().negate(),
    X = V().crossVectors(h, Z).normalize();
  return Q().setFromRotationMatrix(_m.makeBasis(X, V().crossVectors(Z, X), Z));
};
// une main : y, la direction des doigts ; n, où regarde la paume
const main = (droite, y, n) => {
  const Y = y.clone().normalize(),
    X = n.clone().addScaledVector(Y, -n.dot(Y)).normalize().multiplyScalar(droite ? 1 : -1);
  return Q().setFromRotationMatrix(_m.makeBasis(X, Y, V().crossVectors(X, Y)));
};
const o3 = (a) => V(a[0], a[1], -a[2]), // de l'œil (z devant) au repère de three
  v3 = (a) => V(...a),
  sur = (A, B) => ({ p: B.p.clone().applyQuaternion(A.q).add(A.p), q: A.q.clone().multiply(B.q) }), // B dans A
  dans = (A, B) => { const i = A.q.clone().invert(); return { p: B.p.clone().sub(A.p).applyQuaternion(i), q: i.multiply(B.q) }; }; // prettier-ignore
/* Courbe passant par des poses {p, q}. Pentes limitées : pas de rebond quand une valeur s'arrête ou change de sens.
   ret : retard de la rotation sur la place. */
const pente = (x, y) => (x * y <= 0 ? 0 : Math.sign(x) * Math.min((Math.abs(x) + Math.abs(y)) / 2, 2.6 * Math.min(Math.abs(x), Math.abs(y))));
const tr = (T, u) => { let i = 0; while (i < T.length - 2 && u >= T[i + 1]) i++; return i; }; // prettier-ignore
function lisse(T, i, u, lit) {
  const n = T.length,
    [t0, t1] = [T[i], T[i + 1]],
    h = t1 - t0,
    t = cl((u - t0) / h),
    t2 = t * t,
    t3 = t2 * t,
    a = lit(i),
    b = lit(i + 1),
    p = i ? lit(i - 1) : null,
    s = i + 2 < n ? lit(i + 2) : null;
  return a.map((x, k) => {
    const d = (b[k] - x) / h,
      d0 = p ? (x - p[k]) / (t0 - T[i - 1]) : 0,
      d1 = s ? (s[k] - b[k]) / (T[i + 2] - t1) : 0;
    return (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * h * pente(d0, d) + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * pente(d, d1);
  });
}
function suit(T, u, pose, ret = 0) {
  const P = {},
    po = (i) => (P[i] ||= pose(i)),
    p = lisse(T, tr(T, u), u, (i) => po(i).p.toArray()),
    w = cl(u - ret * creneau(u, 0, 0.06, 0.94, 1)),
    j = tr(T, w),
    ref = po(j).q,
    q = lisse(T, j, w, (i) => { const c = po(i).q, s = c.dot(ref) < 0 ? -1 : 1; return [c.x * s, c.y * s, c.z * s, c.w * s]; }); // prettier-ignore
  return { p: v3(p), q: Q().set(...q).normalize() };
}

/* ----- prises calculées (banc/serre.py) : le poignet, les doigts et la paume, dans le repère de la pièce tenue ----- */
const G_ = (c) => ({ p: v3(c.p), q: main(false, v3(c.y), v3(c.n)), doigts: posture(c.t, c.d, false) }),
  D_ = (c) => ({ p: v3(c.p), q: main(true, v3(c.y), v3(c.n)), doigts: posture(c.t, c.d, true) });
const CHARGEUR = {
  fusil2: G_({ p: [-0.052, -0.116, -0.063], y: [0.796, 0.602, 0.058], n: [0.143, -0.281, 0.949], t: [[0.661, 0.598, -0.454], [0.722, 0.691, -0.03], [0.73, 0.654, 0.198]], d: [[5, 10, 17, -3], [17, 18, 42, 0], [42, 33, 43, 3], [55, 30, 40, 8]] }), // prettier-ignore
  pistolet3: G_({ p: [-0.04, -0.134, -0.023], y: [0.734, 0.678, 0.04], n: [0.164, -0.235, 0.958], t: [[0.432, 0.64, -0.636], [0.599, 0.75, -0.28], [0.587, 0.809, -0.039]], d: [[-3, 5, 4, -3], [14, 25, 31, 0], [56, 53, 35, 3], [54, 55, 34, 8]] }), // prettier-ignore
};
const CULASSE = {
  pistolet: G_({ p: [-0.057, 0.106, 0.029], y: [0.975, -0.216, -0.046], n: [-0.215, -0.976, 0.018], t: [[0.618, 0.558, -0.553], [0.695, 0.706, -0.139], [0.595, 0.797, 0.099]], d: [[25, 60, 5, -3], [15, 59, 27, 0], [32, 39, 16, 3], [31, 17, 35, 8]] }), // prettier-ignore
  pistolet3: G_({ p: [-0.06, 0.108, 0.023], y: [0.965, -0.248, -0.084], n: [-0.247, -0.969, 0.017], t: [[0.589, 0.588, -0.554], [0.647, 0.74, -0.184], [0.602, 0.798, 0.015]], d: [[18, 64, 4, -3], [24, 62, 4, 0], [29, 45, 8, 3], [24, 17, 42, 8]] }), // prettier-ignore
  pistolet4: G_({ p: [-0.053, 0.105, 0.021], y: [0.961, -0.256, -0.109], n: [-0.247, -0.965, 0.087], t: [[0.527, 0.572, -0.628], [0.702, 0.69, -0.176], [0.624, 0.777, 0.083]], d: [[25, 59, 7, -3], [18, 60, 27, 0], [30, 32, 36, 3], [26, 12, 34, 8]] }), // prettier-ignore
};
const TIRETTE = { fusil2: D_({ p: [0.11, 0.119, 0.161], y: [-0.778, -0.032, -0.628], n: [-0.433, -0.696, 0.572], t: [[0.784, 0.498, -0.37], [0.764, 0.6, 0.235], [0.734, 0.631, 0.253]], d: [[50, 49, 25, -3], [24, 38, 20, 1], [75, 59, 34, 7], [65, 61, 37, 14]] }) }; // prettier-ignore

// la boule du verrou, levier levé, pincée entre le pouce et l'index
const BOULE = {
  sniper: D_({ p: [0.133, 0.047, 0.13], y: [-0.729, 0.49, -0.479], n: [-0.683, -0.576, 0.45], t: [[0.643, 0.633, -0.432], [0.572, 0.814, -0.095], [0.506, 0.858, 0.095]], d: [[50, 56, 30, -3], [48, 64, 38, 1], [59, 50, 30, 7], [67, 55, 35, 15]] }), // prettier-ignore
  sniper2: D_({ p: [0.123, 0.043, 0.134], y: [-0.83, 0.424, -0.363], n: [-0.558, -0.618, 0.554], t: [[0.632, 0.721, -0.284], [0.754, 0.567, -0.33], [0.613, 0.79, -0.019]], d: [[56, 56, 29, -3], [33, 44, 26, 1], [72, 69, 42, 7], [68, 54, 35, 15]] }), // prettier-ignore
};
// pouce, index et majeur ouverts, les deux autres déjà repliés : la main arrive sans que ses doigts balaient l'arme
const PRET = posture([[0.08, 0.55, -0.83], [0.05, 0.8, -0.6], [0.1, 0.92, -0.38]], [[14, 16, 10, -5], [18, 26, 14, 1], [66, 58, 34, 7], [66, 60, 36, 14]], true);
PRET.pret = true;
// les doigts juste desserrés, le pouce reculé le long de la main : la poignée passe sans le toucher
const LACHE = posture([[0.02, 0.5, -0.86], [-0.1, 0.8, -0.59], [-0.05, 0.93, -0.36]], [[0, 10, 8, -8], [2, 14, 10, -1], [6, 16, 12, 6], [10, 18, 14, 12]], true);
LACHE.pret = true;
// un crochet : les doigts devant le levier d'armement, qui le tirent vers l'arrière
const LEVIER = {
    fusil: G_({ p: [-0.116, -0.06, -0.107], y: [0.682, 0.725, 0.1], n: [-0.076, -0.065, 0.995], t: [[0.408, 0.623, -0.667], [0.353, 0.829, -0.434], [0.278, 0.913, -0.298]], d: [[12, 25, 23, -3], [23, 37, 30, 0], [32, 42, 31, 3], [37, 45, 31, 8]] }), // prettier-ignore
    pompe2: D_({ p: [0.107, -0.071, -0.101], y: [-0.64, 0.763, 0.087], n: [0.106, -0.025, 0.994], t: [[0.398, 0.637, -0.66], [0.34, 0.818, -0.464], [0.278, 0.929, -0.242]], d: [[10, 24, 23, -3], [27, 37, 30, 0], [35, 39, 30, 3], [32, 45, 31, 8]] }), // prettier-ignore
  },
  SILENCIEUX = G_({ p: [-0.049, 0.014, -0.255], y: [0.878, 0.168, -0.447], n: [-0.238, 0.966, -0.105], t: [[0.584, 0.788, -0.192], [0.723, 0.674, 0.149], [0.32, 0.946, 0.045]], d: [[5, 48, 46, -3], [5, 48, 42, 0], [33, 46, 40, 3], [46, 31, 49, 8]] }), // prettier-ignore
  // la paume sous le fût, au point d'équilibre
  PAUME = G_({ p: [-0.047, -0.033, -0.198], y: [0.802, 0.036, -0.597], n: [-0.044, 0.999, 0.001], t: [[0.516, 0.604, -0.607], [0.591, 0.757, -0.278], [0.533, 0.845, -0.055]], d: [[8, 7, 3, -3], [13, 13, 35, 0], [28, 13, 34, 3], [47, 5, 34, 8]] }), // prettier-ignore
  // la paume à plat contre le flanc gauche : arme longue, arme de poing
  FLANC = G_({ p: [-0.056, 0.024, 0.022], y: [0.058, 0.492, -0.868], n: [0.998, -0.003, 0.066], t: [[0.366, 0.588, -0.722], [0.356, 0.826, -0.437], [0.24, 0.935, -0.261]], d: [[16, 9, 6, -2], [9, 9, 7, 0], [7, 19, 14, 3], [7, 17, 14, 7]] }), // prettier-ignore
  FLANCP = G_({ p: [-0.056, 0.007, -0.01], y: [0.066, 0.369, -0.927], n: [0.997, -0.054, 0.049], t: [[0.366, 0.61, -0.703], [0.334, 0.839, -0.429], [0.218, 0.941, -0.258]], d: [[16, 15, 10, -2], [9, 12, 8, 0], [8, 13, 10, 3], [9, 23, 17, 7]] }); // prettier-ignore
const RECUL = 0.045; // m
const REPOS = [[0.13, -0.16, 0.36], [0, 0, 1], [0, 1, 0]], // prettier-ignore
  REPOSP = [[0.12, -0.145, 0.3], [0, 0, 1], [0, 1, 0]], // prettier-ignore
  BAS = [[-0.29, -0.36, 0.36], [0.3, 0.9, 0.3], [0.9, 0, 0.3]], // au pistolet, la gauche attend en bas
  // le pouce et la paume restent, les quatre doigts se soulèvent
  PIANO = posture([[0.45, 0.73, -0.515], [0.781, 0.5, -0.373], [0.568, 0.749, -0.341]], [[0, 0, 0, -6], [-4, 2, 0, 1], [-6, 8, 4, 5], [-8, 10, 6, 8]], false); // prettier-ignore
// la main droite pendant un lancer, de a à b : elle s'ouvre, suit d'en dessous, et se referme sur la poignée qui revient
const lance = (c, a, b) => {
  const m = b - a,
    P = c.glisse(c.poignee, [0.05, -0.09, 0.05]),
    D = c.glisse(c.poignee, [0.004, -0.05, 0.022]), // tout droit vers le bas : le pouce ne croise pas la crosse
    O = c.glisse(c.poignee, [0, -0.004, 0.004]);
  return [[0, c.poignee, 'prise'], [a - 0.035, c.poignee, 'prise'], [a - 0.004, O, LACHE], [a + 0.17 * m, D, LACHE], [a + 0.4 * m, P, 'ouverte'], [b - 0.4 * m, P, 'ouverte'], [b - 0.14 * m, D, LACHE], [b, O, LACHE], [b + 0.022, c.poignee, 'prise'], [1, c.poignee, 'prise']]; // prettier-ignore
};
/* Chaque geste : T, sa durée ; sons : [son, moment, volume, hauteur] ; arme ; pistes(c) : le reste.
   c.ici(p, y, n) et c.oeil(p, y, n, droite) : une main ; c.objet(p, haut, avant) : le chargeur montré devant l'œil. */
const M = {
  /* M4 : le chargeur sort, se montre, rentre d'un coup sec ; l'arme bascule sur l'autre flanc, la main droite tire la poignée en T,
     on voit la cartouche dans la chambre, elle lâche, s'ouvre, et reprend la poignée. */
  fusil2: {
    T: 5.4,
    sons: [['fus_out', 0.155, 0.7, 1.06], ['fus_in', 0.455, 0.9], ['fus_culasse', 0.7, 0.45, 1.2], ['fus_culasse', 0.81, 0.8, 1.12]], // prettier-ignore
    arme: [
      [0, ...REPOS],
      [0.045, [0.15, -0.195, 0.33], [0.06, -0.12, 1], [0.12, 1, 0.1]],
      [0.145, [0.15, -0.16, 0.45], [-0.3, 0.8, 0.55], [0.95, 0.3, -0.15]],
      [0.2, [0.185, -0.13, 0.46], [-0.2, 0.87, 0.45], [0.97, 0.18, -0.1]],
      [0.33, [0.19, -0.14, 0.45], [-0.26, 0.86, 0.42], [0.93, 0.26, -0.24]],
      [0.42, [0.17, -0.15, 0.46], [-0.34, 0.82, 0.46], [0.93, 0.32, -0.12]],
      [0.47, [0.2, -0.125, 0.46], [-0.26, 0.86, 0.44], [0.95, 0.25, -0.16]],
      [0.545, [0.13, -0.14, 0.45], [-0.2, 0.72, 0.68], [0.05, 0.62, -0.78]],
      [0.63, [0.1, -0.075, 0.5], [-0.66, 0.6, 0.45], [-0.6, -0.4, -0.68]],
      [0.695, [0.095, -0.07, 0.5], [-0.68, 0.6, 0.42], [-0.62, -0.42, -0.66]],
      [0.745, [0.12, -0.09, 0.49], [-0.64, 0.64, 0.4], [-0.66, -0.4, -0.62]],
      [0.8, [0.11, -0.085, 0.49], [-0.67, 0.62, 0.42], [-0.66, -0.44, -0.6]],
      [0.835, [0.085, -0.06, 0.51], [-0.7, 0.57, 0.44], [-0.6, -0.36, -0.7]],
      [0.92, [0.13, -0.19, 0.38], [-0.12, 0.3, 0.95], [-0.2, 0.93, -0.3]],
      [1, ...REPOS],
    ],
    pistes(c, r, u) {
      const H = CHARGEUR.fusil2,
        P = c.puits;
      r.choc = 0.5 * coup(u, 0.165, 0.07) + 1.1 * coup(u, 0.468, 0.1) + 1 * coup(u, 0.812, 0.1);
      r.tirette = creneau(u, 0.695, 0.745, 0.805, 0.822);
      r.tire = 0.8 * r.tirette;
      const T_ = c.decale(TIRETTE.fusil2, [0, 0, 0.055 * r.tirette]);
      return {
        M: [[0.16, P], [0.2, c.glisse(P, [0, -0.15, 0])], [0.26, c.objet([-0.13, -0.05, 0.42], [0.1, 0.95, -0.3], [-0.98, 0.05, -0.1])], [0.315, c.objet([-0.115, -0.03, 0.4], [-0.02, 0.92, -0.4], [-0.95, 0.05, 0.1])], [0.37, c.objet([-0.105, -0.035, 0.4], [-0.16, 0.92, -0.36], [-0.35, 0.1, 0.92])], [0.43, c.glisse(P, [0, -0.13, 0.004])], [0.468, P]], // prettier-ignore
        L: [[0, c.prise, 'prise'], [0.06, c.prise, 'prise'], [0.105, c.glisse(c.prise, [-0.05, -0.08, 0.06]), 'ouverte'], [0.145, 'tenu', H.doigts], [0.5, 'tenu', H.doigts], [0.545, c.glisse(c.prise, [-0.07, -0.05, 0.08]), 'ouverte'], [0.6, c.prise, 'prise'], [1, c.prise, 'prise']], // prettier-ignore
        R: [[0, c.poignee, 'prise'], [0.6, c.poignee, 'prise'], [0.645, c.glisse(c.poignee, [0.09, 0.06, 0.05]), PRET], [0.69, T_, TIRETTE.fusil2.doigts], [0.806, T_, TIRETTE.fusil2.doigts], [0.85, c.oeil([0.2, -0.05, 0.34], [-0.25, 0.95, 0.2], [-0.75, 0.1, -0.6], true), PRET], [0.895, c.glisse(c.poignee, [0.05, -0.02, 0.05]), 'ouverte'], [0.935, c.poignee, 'prise'], [1, c.poignee, 'prise']], // prettier-ignore
      };
    },
  },
  /* Glock : chargeur montré puis claqué de la paume, la glissière prise par-dessus et entrouverte, un coup de poignet pour finir. */
  pistolet3: {
    T: 4.9,
    sons: [['pist_out', 0.095, 0.8, 1.1], ['pist_in', 0.44, 0.9, 1], ['pist_culasse', 0.655, 0.4, 1.35], ['pist_culasse', 0.785, 0.8, 1.12]], // prettier-ignore
    arme: [
      [0, ...REPOSP],
      [0.045, [0.135, -0.175, 0.28], [0.05, -0.16, 1], [0.12, 1, 0.15]],
      [0.14, [0.115, -0.1, 0.35], [-0.42, 0.74, 0.55], [0.72, 0.62, -0.32]],
      [0.19, [0.135, -0.075, 0.36], [-0.34, 0.82, 0.46], [0.78, 0.52, -0.34]],
      [0.32, [0.14, -0.085, 0.35], [-0.42, 0.78, 0.46], [0.72, 0.6, -0.36]],
      [0.41, [0.12, -0.1, 0.36], [-0.46, 0.72, 0.52], [0.72, 0.64, -0.26]],
      [0.45, [0.135, -0.07, 0.36], [-0.36, 0.82, 0.46], [0.76, 0.54, -0.34]],
      [0.57, [0.09, -0.13, 0.35], [-0.6, 0.36, 0.72], [0.32, 0.88, -0.36]],
      [0.66, [0.085, -0.125, 0.36], [-0.72, 0.34, 0.6], [0.16, 0.72, -0.68]],
      [0.77, [0.09, -0.12, 0.355], [-0.75, 0.3, 0.58], [0.05, 0.68, -0.73]],
      [0.81, [0.075, -0.115, 0.37], [-0.7, 0.26, 0.66], [0.2, 0.8, -0.56]],
      [0.88, [0.14, -0.1, 0.32], [0.1, 0.62, 0.78], [-0.3, 0.75, -0.6]],
      [1, ...REPOSP],
    ],
    pistes(c, r, u) {
      const H = CHARGEUR.pistolet3,
        P = c.puits,
        bas = c.oeil(...BAS);
      r.choc = 0.5 * coup(u, 0.14, 0.07) + 1.2 * coup(u, 0.452, 0.1) + 0.9 * coup(u, 0.787, 0.1);
      r.tire = 0.62 * creneau(u, 0.65, 0.7, 0.782, 0.795);
      const S = c.decale(CULASSE.pistolet3, [0, 0, 0.043 * r.tire]),
        // la paume sous le talon du chargeur
        tape = (h) => c.ici([-0.05, -0.158 - h, 0.075 + 0.26 * h], [0.86, 0.05, -0.5], [0.05, 0.98, -0.2]);
      return {
        M: [[0.095, P], [0.12, c.glisse(P, [0, -0.062, 0.0165])], [0.147, c.glisse(P, [0, -0.062, 0.0165])], [0.185, c.glisse(P, [0, -0.13, 0.034])], [0.24, c.objet([-0.095, -0.03, 0.34], [0.15, 0.94, -0.3], [-0.98, 0.1, -0.1])], [0.295, c.objet([-0.085, -0.012, 0.33], [0.02, 0.92, -0.4], [-0.94, 0.08, 0.15])], [0.35, c.objet([-0.07, -0.015, 0.33], [-0.15, 0.92, -0.36], [-0.35, 0.1, 0.93])], [0.385, c.glisse(P, [0, -0.125, 0.033])], [0.405, c.glisse(P, [0, -0.062, 0.0165])], [0.44, c.glisse(P, [0, -0.062, 0.0165])], [0.452, P]], // prettier-ignore
        L: [[0, bas, 'repos'], [0.03, bas, 'repos'], [0.14, 'tenu', H.doigts], [0.403, 'tenu', H.doigts], [0.427, tape(0.095), 'plat'], [0.44, tape(0.062), 'plat'], [0.452, tape(0), 'plat'], [0.468, tape(0.006), 'plat'], [0.505, c.ici([-0.17, -0.04, 0.02], [0.9, 0.35, 0.1], [0.2, 0.2, 0.9]), 'ouverte'], [0.555, c.ici([-0.15, 0.13, 0.03], [0.95, -0.1, 0], [-0.1, -0.98, 0.1]), 'ouverte'], [0.62, S, CULASSE.pistolet3.doigts], [0.786, S, CULASSE.pistolet3.doigts], [0.83, c.oeil([-0.15, -0.1, 0.34], [0.35, 0.9, 0.25], [0.8, -0.1, -0.5]), 'ouverte'], [0.95, bas, 'repos'], [1, bas, 'repos']], // prettier-ignore
      };
    },
  },
  /* Pistolet d'origine : montré de profil, lancé, il fait un tour complet et retombe dans la main ; puis la glissière entrouverte par-dessus. */
  pistolet: {
    T: 4.7,
    sons: [['pist_vide', 0.392, 0.7, 0.9], ['pist_culasse', 0.655, 0.4, 1.3], ['pist_culasse', 0.77, 0.8, 1.05]], // prettier-ignore
    tour: (u) => 2 * Math.PI * part(u, 0.24, 0.39),
    vol: (u) => { const t = part(u, 0.24, 0.39); return 0.27 * 4 * t * (1 - t); }, // prettier-ignore
    arme: [
      [0, ...REPOSP],
      [0.045, [0.13, -0.18, 0.28], [0.05, -0.2, 1], [0.1, 1, 0.2]],
      [0.13, [0.1, -0.1, 0.38], [-0.88, 0.3, 0.36], [0.28, 0.95, -0.1]],
      [0.195, [0.1, -0.165, 0.4], [-0.96, 0.1, 0.26], [0.1, 0.99, 0]],
      [0.24, [0.1, -0.12, 0.41], [-0.95, 0.18, 0.26], [0.18, 0.98, 0]],
      [0.39, [0.1, -0.12, 0.41], [-0.95, 0.18, 0.26], [0.18, 0.98, 0]],
      [0.425, [0.1, -0.165, 0.39], [-0.92, 0.24, 0.3], [0.24, 0.97, 0]],
      [0.48, [0.095, -0.11, 0.37], [-0.84, 0.36, 0.42], [0.34, 0.93, -0.1]],
      [0.56, [0.085, -0.125, 0.36], [-0.66, 0.3, 0.7], [0.28, 0.85, -0.45]],
      [0.66, [0.08, -0.12, 0.36], [-0.74, 0.3, 0.6], [0.1, 0.72, -0.69]],
      [0.76, [0.085, -0.115, 0.355], [-0.77, 0.26, 0.58], [0.0, 0.7, -0.72]],
      [0.8, [0.075, -0.11, 0.37], [-0.72, 0.24, 0.65], [0.16, 0.8, -0.56]],
      [0.88, [0.13, -0.11, 0.32], [-0.1, 0.5, 0.86], [0.45, 0.78, -0.4]],
      [1, ...REPOSP],
    ],
    pistes(c, r, u) {
      const bas = c.oeil(...BAS);
      r.choc = 0.9 * coup(u, 0.392, 0.08) + 0.9 * coup(u, 0.772, 0.1);
      r.tire = 0.6 * creneau(u, 0.65, 0.695, 0.768, 0.78);
      const S = c.decale(CULASSE.pistolet, [0, 0, 0.043 * r.tire]);
      return {
        R: lance(c, 0.24, 0.39),
        L: [[0, bas, 'repos'], [0.42, bas, 'repos'], [0.54, c.ici([-0.15, 0.09, 0.02], [0.95, 0.1, 0], [0.1, -0.95, 0.2]), 'ouverte'], [0.61, S, CULASSE.pistolet.doigts], [0.77, S, CULASSE.pistolet.doigts], [0.82, c.oeil([-0.15, -0.1, 0.34], [0.35, 0.9, 0.25], [0.8, -0.1, -0.5]), 'ouverte'], [0.94, bas, 'repos'], [1, bas, 'repos']], // prettier-ignore
      };
    },
  },
  /* USP-S : la main gauche revisse le silencieux en deux tours de poignet, tire dessus pour vérifier, puis l'arme se lève à une main. */
  pistolet2: {
    T: 5,
    sons: [['pist_vide', 0.2, 0.35, 1.5], ['pist_vide', 0.36, 0.4, 1.4], ['pist_vide', 0.44, 0.8, 0.85]], // prettier-ignore
    arme: [
      [0, ...REPOSP],
      [0.045, [0.13, -0.175, 0.28], [0.08, -0.14, 1], [0.05, 1, 0.14]],
      [0.15, [0.16, -0.1, 0.38], [-0.88, 0.16, 0.45], [0.2, 0.97, 0.02]],
      [0.25, [0.165, -0.09, 0.38], [-0.9, 0.2, 0.4], [0.3, 0.94, -0.1]],
      [0.32, [0.16, -0.1, 0.38], [-0.89, 0.18, 0.42], [0.14, 0.98, 0]],
      [0.41, [0.165, -0.085, 0.38], [-0.9, 0.22, 0.38], [0.32, 0.93, -0.12]],
      [0.45, [0.175, -0.1, 0.375], [-0.88, 0.16, 0.45], [0.2, 0.97, 0]],
      [0.57, [0.12, -0.1, 0.4], [-0.22, 0.93, 0.3], [0.94, 0.26, -0.2]],
      [0.66, [0.115, -0.085, 0.41], [-0.16, 0.95, 0.27], [0.6, 0.25, -0.76]],
      [0.75, [0.105, -0.085, 0.41], [-0.2, 0.94, 0.27], [-0.72, 0.04, -0.69]],
      [0.82, [0.105, -0.095, 0.4], [-0.24, 0.92, 0.32], [-0.84, -0.04, -0.54]],
      [0.9, [0.125, -0.15, 0.33], [-0.1, 0.45, 0.89], [-0.36, 0.85, -0.4]],
      [1, ...REPOSP],
    ],
    pistes(c, r, u) {
      const bas = c.oeil(...BAS),
        O = V(0, 0.053, 0),
        // la main tourne autour du tube ; dz : elle tire dessus ; e : elle s'en écarte pour reprendre
        vis = (a, dz = 0, e = 0) => {
          const q = Q().setFromAxisAngle(V(0, 0, 1), a),
            P = { p: SILENCIEUX.p.clone().sub(O).applyQuaternion(q).add(O), q: q.multiply(SILENCIEUX.q) };
          P.p.addScaledVector(V(-0.7, -0.7, 0), e).z += dz;
          return P;
        },
        D = SILENCIEUX.doigts;
      r.choc = 0.35 * coup(u, 0.27, 0.06) + 0.8 * coup(u, 0.44, 0.08);
      return {
        L: [[0, bas, 'repos'], [0.03, bas, 'repos'], [0.12, vis(-0.5, 0, 0.06), 'ouverte'], [0.17, vis(-0.6), D], [0.215, vis(0), D], [0.265, vis(0.55), D], [0.305, vis(0.1, 0, 0.028), 'ouverte'], [0.34, vis(-0.6), D], [0.38, vis(0), D], [0.42, vis(0.55), D], [0.445, vis(0.55, -0.004), D], [0.5, vis(0.4, -0.03, 0.09), 'ouverte'], [0.61, bas, 'repos'], [1, bas, 'repos']], // prettier-ignore
      };
    },
  },
  /* Beretta : la glissière ouverte à fond et tenue, le canon nu au jour ; l'arme se penche pour regarder dedans, puis tout claque. */
  pistolet4: {
    T: 4.8,
    sons: [['pist_culasse', 0.245, 0.6, 0.85], ['pist_culasse', 0.62, 1, 1]], // prettier-ignore
    arme: [
      [0, ...REPOSP],
      [0.045, [0.135, -0.18, 0.28], [0, -0.15, 1], [0.15, 1, 0.12]],
      [0.17, [0.09, -0.12, 0.36], [-0.7, 0.25, 0.67], [0.3, 0.9, -0.3]],
      [0.28, [0.1, -0.11, 0.35], [-0.8, 0.26, 0.54], [0.25, 0.9, -0.36]],
      [0.4, [0.085, -0.1, 0.36], [-0.8, 0.36, 0.48], [-0.08, 0.72, -0.69]],
      [0.5, [0.08, -0.095, 0.36], [-0.72, 0.5, 0.48], [-0.4, 0.3, -0.86]],
      [0.6, [0.085, -0.1, 0.36], [-0.76, 0.42, 0.5], [-0.3, 0.45, -0.84]],
      [0.64, [0.07, -0.085, 0.375], [-0.68, 0.36, 0.64], [-0.12, 0.7, -0.7]],
      [0.74, [0.1, -0.09, 0.36], [-0.5, 0.62, 0.6], [0.7, 0.66, -0.26]],
      [0.82, [0.11, -0.085, 0.35], [-0.38, 0.72, 0.58], [0.84, 0.5, -0.2]],
      [0.9, [0.125, -0.14, 0.31], [-0.1, 0.35, 0.93], [0.35, 0.9, -0.25]],
      [1, ...REPOSP],
    ],
    pistes(c, r, u) {
      const bas = c.oeil(...BAS);
      r.choc = 0.4 * coup(u, 0.27, 0.07) + 1.2 * coup(u, 0.622, 0.1);
      r.tire = creneau(u, 0.225, 0.285, 0.617, 0.63);
      const S = c.decale(CULASSE.pistolet4, [0, 0, 0.043 * r.tire]);
      return {
        L: [[0, bas, 'repos'], [0.03, bas, 'repos'], [0.13, c.ici([-0.15, 0.1, 0.02], [0.95, 0.1, 0], [0.1, -0.95, 0.2]), 'ouverte'], [0.2, S, CULASSE.pistolet4.doigts], [0.615, S, CULASSE.pistolet4.doigts], [0.67, c.oeil([-0.14, -0.06, 0.34], [0.35, 0.9, 0.25], [0.8, -0.1, -0.5]), 'ouverte'], [0.82, bas, 'repos'], [1, bas, 'repos']], // prettier-ignore
      };
    },
  },
  /* Fusil d'origine : levé à une main, il pivote sur lui-même ; la gauche revient taper le chargeur, puis arme le levier de gauche. */
  fusil: {
    T: 5.2,
    sons: [['fus_in', 0.548, 0.6, 1.15], ['fus_culasse', 0.71, 0.45, 1.15], ['fus_culasse', 0.79, 0.85, 1]], // prettier-ignore
    arme: [
      [0, ...REPOS],
      [0.045, [0.14, -0.2, 0.33], [0.05, -0.16, 1], [0.06, 1, 0.14]],
      [0.15, [0.17, -0.14, 0.45], [-0.16, 0.9, 0.4], [0.7, 0.36, -0.55]],
      [0.23, [0.17, -0.12, 0.47], [-0.14, 0.95, 0.28], [0.95, 0.18, -0.1]],
      [0.32, [0.16, -0.115, 0.47], [-0.12, 0.96, 0.26], [0.3, 0.25, -0.92]],
      [0.4, [0.15, -0.12, 0.47], [-0.18, 0.94, 0.28], [-0.72, 0.06, -0.69]],
      [0.5, [0.16, -0.13, 0.46], [-0.36, 0.8, 0.48], [0.72, 0.6, -0.35]],
      [0.545, [0.165, -0.14, 0.455], [-0.38, 0.77, 0.51], [0.82, 0.53, -0.2]],
      [0.57, [0.17, -0.115, 0.46], [-0.33, 0.82, 0.47], [0.84, 0.48, -0.22]],
      [0.68, [0.14, -0.11, 0.46], [-0.74, 0.4, 0.54], [0.45, 0.88, -0.1]],
      [0.76, [0.155, -0.115, 0.45], [-0.77, 0.36, 0.53], [0.38, 0.92, -0.04]],
      [0.81, [0.13, -0.1, 0.47], [-0.72, 0.36, 0.6], [0.45, 0.88, -0.05]],
      [0.91, [0.14, -0.18, 0.38], [-0.18, 0.2, 0.96], [0.2, 0.96, -0.15]],
      [1, ...REPOS],
    ],
    pistes(c, r, u) {
      r.choc = 0.9 * coup(u, 0.548, 0.09) + 0.9 * coup(u, 0.792, 0.1);
      r.tire = 0.92 * creneau(u, 0.705, 0.755, 0.788, 0.798);
      const F = LEVIER.fusil,
        S = c.decale(F, [0, 0, c.course * r.tire]),
        tape = (h) => c.ici([-0.052, -0.148 - h, 0.04], [0.91, 0.249, -0.331], [-0.195, 0.963, 0.188]);
      return {
        L: [[0, c.prise, 'prise'], [0.045, c.prise, 'prise'], [0.075, c.glisse(c.prise, [-0.012, -0.05, 0]), 'ouverte'], [0.135, c.oeil([-0.15, -0.24, 0.42], [0.25, 0.9, 0.35], [0.8, 0.2, -0.5]), 'ouverte'], [0.22, c.oeil([-0.2, -0.33, 0.4], [0.3, 0.9, 0.3], [0.9, 0, 0.3]), 'repos'], [0.42, c.oeil([-0.18, -0.32, 0.4], [0.3, 0.9, 0.3], [0.9, 0.2, 0]), 'repos'], [0.51, tape(0.08), 'plat'], [0.548, tape(0), 'plat'], [0.575, tape(0.012), 'plat'], [0.63, c.glisse(F, [-0.06, -0.03, -0.03]), 'ouverte'], [0.695, S, F.doigts], [0.79, S, F.doigts], [0.83, c.glisse(F, [-0.07, -0.02, 0.07]), 'ouverte'], [0.885, c.glisse(c.prise, [-0.012, -0.055, 0]), 'ouverte'], [0.925, c.prise, 'prise'], [1, c.prise, 'prise']], // prettier-ignore
      };
    },
  },
  /* M4 classique : l'arme portée par la gauche seule, la droite tire la poignée en T et la garde ouverte ;
     puis bascule sur l'autre flanc, la paume gauche frappe l'arrêtoir. */
  fusil3: {
    T: 5.4,
    sons: [['fus_culasse', 0.265, 0.5, 0.95], ['fus_culasse', 0.475, 0.8, 1.02], ['fus_in', 0.715, 0.5, 1.25]], // prettier-ignore
    arme: [
      [0, ...REPOS],
      [0.045, [0.14, -0.2, 0.33], [0.04, -0.14, 1], [-0.05, 1, 0.12]],
      [0.16, [0.1, -0.09, 0.49], [-0.6, 0.55, 0.58], [-0.5, 0.1, -0.86]],
      [0.26, [0.095, -0.075, 0.5], [-0.66, 0.56, 0.5], [-0.58, -0.3, -0.75]],
      [0.33, [0.115, -0.09, 0.49], [-0.64, 0.6, 0.48], [-0.6, -0.26, -0.75]],
      [0.42, [0.115, -0.085, 0.49], [-0.7, 0.5, 0.5], [-0.56, -0.5, -0.66]],
      [0.47, [0.11, -0.085, 0.49], [-0.68, 0.53, 0.5], [-0.58, -0.44, -0.68]],
      [0.5, [0.085, -0.06, 0.51], [-0.7, 0.48, 0.52], [-0.56, -0.36, -0.74]],
      [0.6, [0.12, -0.12, 0.47], [-0.4, 0.66, 0.63], [0.1, 0.62, -0.78]],
      [0.69, [0.155, -0.12, 0.46], [-0.5, 0.68, 0.53], [0.84, 0.52, -0.1]],
      [0.735, [0.165, -0.12, 0.455], [-0.44, 0.72, 0.53], [0.88, 0.46, -0.08]],
      [0.81, [0.15, -0.12, 0.46], [-0.46, 0.7, 0.54], [0.82, 0.55, -0.12]],
      [0.91, [0.14, -0.18, 0.38], [-0.1, 0.26, 0.96], [0.28, 0.94, -0.18]],
      [1, ...REPOS],
    ],
    pistes(c, r, u) {
      r.choc = 0.35 * coup(u, 0.29, 0.07) + 1 * coup(u, 0.477, 0.1) + 0.8 * coup(u, 0.717, 0.09);
      r.tirette = creneau(u, 0.255, 0.31, 0.47, 0.485);
      r.tire = 0.95 * r.tirette;
      const T_ = c.decale(TIRETTE.fusil2, [0, 0, 0.055 * r.tirette]),
        paf = (e) => c.glisse(FLANC, [-e, 0, 0]);
      return {
        L: [[0, c.prise, 'prise'], [0.57, c.prise, 'prise'], [0.64, paf(0.09), 'plat'], [0.68, paf(0.075), 'plat'], [0.715, paf(0), FLANC.doigts], [0.745, paf(0.012), 'plat'], [0.83, c.glisse(c.prise, [-0.05, -0.04, 0.06]), 'ouverte'], [0.89, c.prise, 'prise'], [1, c.prise, 'prise']], // prettier-ignore
        R: [[0, c.poignee, 'prise'], [0.13, c.poignee, 'prise'], [0.19, c.glisse(c.poignee, [0.09, 0.06, 0.05]), PRET], [0.25, T_, TIRETTE.fusil2.doigts], [0.472, T_, TIRETTE.fusil2.doigts], [0.525, c.oeil([0.2, -0.06, 0.36], [-0.25, 0.95, 0.2], [-0.75, 0.1, -0.6], true), PRET], [0.6, c.poignee, 'prise'], [1, c.poignee, 'prise']], // prettier-ignore
      };
    },
  },
  /* Pompe : le fût ramené à moitié, la cartouche rouge apparaît ; il se referme, l'arme se retourne sur le dos, et se réarme d'un coup sec. */
  pompe: {
    T: 5.2,
    sons: [['pompe_vide', 0.21, 0.7, 0.9], ['pompe_vide', 0.44, 0.9, 1.1], ['pompe_arme', 0.755, 0.9, 1]], // prettier-ignore
    arme: [
      [0, ...REPOS],
      [0.045, [0.14, -0.2, 0.33], [0.04, -0.14, 1], [-0.06, 1, 0.12]],
      [0.17, [0.09, -0.09, 0.48], [-0.62, 0.46, 0.63], [-0.46, 0.3, -0.83]],
      [0.26, [0.1, -0.065, 0.46], [-0.7, 0.46, 0.55], [-0.6, -0.5, -0.5]],
      [0.4, [0.1, -0.055, 0.45], [-0.74, 0.4, 0.54], [-0.55, -0.68, -0.4]],
      [0.46, [0.085, -0.065, 0.47], [-0.68, 0.46, 0.57], [-0.58, -0.5, -0.5]],
      [0.56, [0.1, -0.05, 0.49], [-0.6, 0.54, 0.59], [-0.6, -0.8, 0.1]],
      [0.65, [0.105, -0.045, 0.49], [-0.64, 0.5, 0.58], [-0.42, -0.85, 0.3]],
      [0.74, [0.13, -0.12, 0.46], [-0.4, 0.62, 0.68], [-0.7, 0.2, -0.68]],
      [0.79, [0.14, -0.15, 0.43], [-0.3, 0.6, 0.74], [-0.3, 0.72, -0.62]],
      [0.84, [0.13, -0.11, 0.45], [-0.3, 0.62, 0.72], [-0.2, 0.74, -0.64]],
      [0.92, [0.135, -0.18, 0.38], [-0.06, 0.2, 0.98], [0, 0.98, -0.2]],
      [1, ...REPOS],
    ],
    pistes(c, r, u) {
      r.rack = 0.62 * creneau(u, 0.2, 0.27, 0.42, 0.46) + creneau(u, 0.755, 0.785, 0.8, 0.835);
      r.choc = 0.7 * coup(u, 0.455, 0.08) + 0.5 * coup(u, 0.782, 0.05) + 1 * coup(u, 0.833, 0.09);
      const L = c.decale(c.prise, [0, 0, 0.085 * r.rack]),
        Mc = c.ici([0.008, 0.046, -0.054], [0, 1, 0], [1, 0, 0]);
      Mc.q.identity();
      return {
        M: [[0.19, Mc], [0.47, Mc]], // prettier-ignore
        L: [[0, L, 'prise'], [1, L, 'prise']], // prettier-ignore
      };
    },
  },
  /* Benelli : de profil, les doigts pianotent sur le fût ; puis l'autre flanc, la droite tire le levier, regarde, et lâche. */
  pompe2: {
    T: 5.2,
    sons: [['pompe_vide', 0.52, 0.7, 0.95], ['pompe_arme', 0.665, 0.7, 1.25]], // prettier-ignore
    arme: [
      [0, ...REPOS],
      [0.045, [0.15, -0.195, 0.33], [0.05, -0.12, 1], [0.1, 1, 0.12]],
      [0.16, [0.13, -0.1, 0.47], [-0.8, 0.36, 0.48], [0.4, 0.9, -0.1]],
      [0.26, [0.135, -0.085, 0.48], [-0.86, 0.32, 0.4], [0.34, 0.94, 0]],
      [0.36, [0.13, -0.09, 0.48], [-0.84, 0.36, 0.4], [0.42, 0.88, -0.15]],
      [0.46, [0.1, -0.1, 0.48], [-0.66, 0.5, 0.56], [-0.3, 0.5, -0.81]],
      [0.54, [0.095, -0.08, 0.49], [-0.66, 0.52, 0.54], [-0.56, -0.1, -0.82]],
      [0.6, [0.11, -0.085, 0.48], [-0.7, 0.46, 0.54], [-0.54, -0.22, -0.81]],
      [0.66, [0.105, -0.08, 0.48], [-0.7, 0.46, 0.54], [-0.54, -0.14, -0.83]],
      [0.695, [0.085, -0.06, 0.5], [-0.7, 0.42, 0.57], [-0.5, 0.0, -0.86]],
      [0.8, [0.12, -0.12, 0.46], [-0.4, 0.55, 0.73], [-0.2, 0.75, -0.62]],
      [0.91, [0.135, -0.18, 0.38], [-0.1, 0.18, 0.97], [0.08, 0.97, -0.2]],
      [1, ...REPOS],
    ],
    pistes(c, r, u) {
      r.choc = 0.35 * coup(u, 0.56, 0.06) + 1.1 * coup(u, 0.668, 0.1);
      r.tire = 0.9 * creneau(u, 0.525, 0.58, 0.662, 0.674);
      const F = LEVIER.pompe2,
        S = c.decale(F, [0, 0, c.course * r.tire]),
        a = c.prise;
      return {
        L: [[0, a, 'prise'], [0.18, a, 'prise'], [0.215, a, PIANO], [0.25, a, 'prise'], [0.29, a, PIANO], [0.325, a, 'prise'], [1, a, 'prise']], // prettier-ignore
        R: [[0, c.poignee, 'prise'], [0.38, c.poignee, 'prise'], [0.45, c.glisse(F, [0.08, -0.03, 0]), 'ouverte'], [0.515, S, F.doigts], [0.664, S, F.doigts], [0.71, c.glisse(F, [0.07, 0, 0.09]), 'ouverte'], [0.79, c.poignee, 'prise'], [1, c.poignee, 'prise']], // prettier-ignore
      };
    },
  },
  /* Fusil de précision : la gauche remonte tout le fût jusqu'à la culasse, puis l'autre flanc et un va-et-vient lent du verrou. */
  sniper: {
    T: 5.8,
    sons: [['verrou', 0.545, 0.9, 0.95]], // prettier-ignore
    arme: [
      [0, ...REPOS],
      [0.045, [0.14, -0.2, 0.33], [0.05, -0.12, 1], [0.08, 1, 0.12]],
      [0.15, [0.17, -0.12, 0.47], [-0.78, 0.36, 0.52], [0.4, 0.9, -0.05]],
      [0.26, [0.17, -0.1, 0.49], [-0.86, 0.26, 0.44], [0.25, 0.96, 0]],
      [0.36, [0.15, -0.1, 0.49], [-0.8, 0.34, 0.5], [0.44, 0.88, -0.1]],
      [0.47, [0.1, -0.13, 0.46], [-0.3, 0.5, 0.81], [0.05, 0.86, -0.5]],
      [0.56, [0.05, -0.12, 0.46], [0.2, 0.46, 0.86], [-0.5, 0.78, -0.35]],
      [0.66, [0.055, -0.13, 0.45], [0.24, 0.5, 0.83], [-0.6, 0.72, -0.33]],
      [0.76, [0.05, -0.12, 0.46], [0.2, 0.46, 0.86], [-0.52, 0.76, -0.36]],
      [0.86, [0.12, -0.13, 0.43], [-0.2, 0.46, 0.86], [0.1, 0.88, -0.45]],
      [1, ...REPOS],
    ],
    pistes(c, r, u) {
      r.choc = 0.5 * coup(u, 0.65, 0.05) + 0.9 * coup(u, 0.735, 0.08);
      const a = c.prise;
      return {
        V: [0.5, 0.8],
        L: [[0, a, 'prise'], [0.12, a, 'prise'], [0.16, c.glisse(a, [-0.005, -0.012, 0.0]), 'plat'], [0.24, c.glisse(a, [-0.005, -0.012, -0.12]), 'plat'], [0.36, c.glisse(a, [-0.005, -0.012, 0.09]), 'plat'], [0.42, a, 'prise'], [1, a, 'prise']], // prettier-ignore
      };
    },
  },
  /* M40A3 : le verrou d'abord, le canon vers le haut ; puis la droite s'efface et l'arme se balance sur la seule paume gauche. */
  sniper2: {
    T: 6,
    sons: [['verrou', 0.155, 0.9, 0.9]], // prettier-ignore
    arme: [
      [0, ...REPOS],
      [0.04, [0.14, -0.2, 0.33], [0.04, -0.12, 1], [-0.06, 1, 0.12]],
      [0.14, [0.09, -0.11, 0.47], [-0.5, 0.55, 0.67], [-0.4, 0.5, -0.77]],
      [0.26, [0.085, -0.105, 0.46], [-0.55, 0.52, 0.65], [-0.5, 0.34, -0.8]],
      [0.38, [0.09, -0.11, 0.47], [-0.5, 0.56, 0.66], [-0.4, 0.45, -0.8]],
      [0.5, [0.14, -0.1, 0.48], [-0.82, 0.26, 0.5], [0.24, 0.96, -0.1]],
      [0.6, [0.12, -0.075, 0.49], [-0.93, 0.02, 0.36], [0.02, 0.99, 0]],
      [0.68, [0.115, -0.06, 0.49], [-0.93, -0.12, 0.34], [-0.1, 0.99, 0.08]],
      [0.76, [0.12, -0.085, 0.49], [-0.92, 0.1, 0.36], [0.12, 0.99, 0]],
      [0.84, [0.14, -0.11, 0.47], [-0.74, 0.3, 0.6], [0.3, 0.94, -0.1]],
      [0.92, [0.14, -0.18, 0.39], [-0.16, 0.16, 0.97], [0.14, 0.97, -0.1]],
      [1, ...REPOS],
    ],
    pistes(c, r, u) {
      r.choc = 0.5 * coup(u, 0.262, 0.05) + 0.9 * coup(u, 0.345, 0.08);
      const a = c.prise,
        R0 = c.oeil([0.32, -0.25, 0.38], [-0.35, 0.9, 0.2], [-0.8, -0.1, -0.5], true);
      return {
        V: [0.13, 0.4],
        L: [[0, a, 'prise'], [0.44, a, 'prise'], [0.49, c.glisse(PAUME, [0, -0.004, -0.03]), 'plat'], [0.53, PAUME, PAUME.doigts], [0.57, PAUME, 'plat'], [0.76, PAUME, 'plat'], [0.82, PAUME, PAUME.doigts], [0.9, a, 'prise'], [1, a, 'prise']], // prettier-ignore
        R: [[0, c.poignee, 'prise'], [0.52, c.poignee, 'prise'], [0.565, c.glisse(c.poignee, [0.06, -0.03, 0.06]), 'ouverte'], [0.63, R0, 'repos'], [0.71, R0, 'repos'], [0.77, c.glisse(c.poignee, [0.06, -0.02, 0.05]), 'ouverte'], [0.82, c.poignee, 'prise'], [1, c.poignee, 'prise']], // prettier-ignore
      };
    },
  },
};

/* ----- finitions mythiques : le geste suit la finition, sur toutes les armes. L'arme reste dans la main droite ; la gauche joue avec l'effet,
   puis referme tout d'une claque sur le flanc. Le seul moment sans main est le lancer de l'or : elle part vraiment et on la rattrape. ----- */
const DEBUT = [[0, ...REPOS], [0.05, [0.15, -0.205, 0.33], [0.06, -0.15, 1], [0.1, 1, 0.14]]], // prettier-ignore
  // l'autre flanc, main gauche revenue ; au fusil à verrou, la droite le manœuvre là
  QUEUE = [[0.765, [0.095, -0.1, 0.47], [-0.55, 0.52, 0.66], [-0.5, 0.22, -0.84]], [0.82, [0.09, -0.09, 0.475], [-0.6, 0.5, 0.62], [-0.54, 0.1, -0.84]], [0.88, [0.095, -0.1, 0.47], [-0.55, 0.53, 0.65], [-0.46, 0.28, -0.84]], [0.95, [0.135, -0.175, 0.385], [-0.08, 0.18, 0.98], [0, 0.98, -0.18]], [1, ...REPOS]], // prettier-ignore
  // une claque de la paume sur le flanc gauche
  claque = (c, e = 0) => c.glisse(c.court ? FLANCP : FLANC, [-e, 0, 0]),
  part1 = (c, t) => (c.prise ? [[0, c.prise, 'prise'], [t, c.prise, 'prise']] : [[0, c.oeil(...BAS), 'repos'], [t, c.oeil(...BAS), 'repos']]), // prettier-ignore
  // t : la claque ; puis la main reprend le garde-main, ou redescend
  part2 = (c, t) => [[t - 0.045, claque(c, 0.1), 'plat'], [t, claque(c), (c.court ? FLANCP : FLANC).doigts], [t + 0.03, claque(c, 0.008), 'plat'], ...(c.prise ? [[0.75, c.prise, 'prise'], [1, c.prise, 'prise']] : [[0.79, c.oeil(...BAS), 'repos'], [1, c.oeil(...BAS), 'repos']])], // prettier-ignore
  // la main dessine un rond devant l'arme, du bout des doigts
  rond = (c, [x, y, z], R, a) => c.oeil([x + R * Math.sin(a), y + R * Math.cos(a), z], [0.5, 0.75, 0.45], [0.6, -0.45, 0.65]),
  // la paume ouverte vers le ciel
  offre = (c, x, y, z) => c.oeil([x, y, z], [0.45, 0.25, 0.85], [0.05, 1, -0.15]);
const S_ = {
  // les cartes tournent autour de l'arme, la main les mène, le poing se ferme et tout rentre
  as: {
    arme: [...DEBUT, [0.16, [0.15, -0.11, 0.47], [-0.8, 0.34, 0.5], [0.4, 0.9, -0.08]], [0.29, [0.155, -0.09, 0.485], [-0.9, 0.2, 0.4], [0.24, 0.97, 0]], [0.42, [0.145, -0.085, 0.48], [-0.86, 0.32, 0.4], [0.45, 0.87, -0.2]], [0.54, [0.155, -0.095, 0.48], [-0.9, 0.24, 0.38], [0.28, 0.96, 0]], [0.6, [0.15, -0.1, 0.47], [-0.86, 0.3, 0.42], [0.36, 0.92, -0.05]], [0.645, [0.17, -0.11, 0.49], [-0.82, 0.28, 0.5], [0.3, 0.94, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.17, 0.32, 0.56, 0.64);
      r.choc = 1.2 * coup(u, 0.635, 0.12);
      const C = [-0.12, -0.12, 0.34],
        n = [0.18, 0.225, 0.27, 0.315, 0.36, 0.405, 0.45, 0.495];
      return { L: [...part1(c, 0.07), ...n.map((t, i) => [t, rond(c, C, 0.055, (i * Math.PI) / 2), i ? 'axe' : 'ouverte']), [0.55, c.oeil([-0.15, -0.09, 0.36], [0.4, 0.8, 0.4], [0.7, -0.3, 0.6]), 'poing'], ...part2(c, 0.635)] }; // prettier-ignore
    },
  },
  // l'arme se lève vers le nuage, la foudre tombe dedans, la main se referme sur la charge
  orage: {
    arme: [...DEBUT, [0.17, [0.16, -0.13, 0.46], [-0.45, 0.75, 0.5], [0.8, 0.5, -0.3]], [0.3, [0.16, -0.13, 0.48], [-0.16, 0.95, 0.27], [0.93, 0.2, -0.3]], [0.41, [0.155, -0.15, 0.47], [-0.12, 0.96, 0.25], [0.4, 0.27, -0.88]], [0.45, [0.155, -0.09, 0.49], [-0.1, 0.97, 0.22], [0.36, 0.24, -0.9]], [0.52, [0.155, -0.115, 0.48], [-0.2, 0.92, 0.33], [0.75, 0.35, -0.55]], [0.61, [0.15, -0.11, 0.47], [-0.72, 0.42, 0.55], [0.5, 0.85, -0.1]], [0.655, [0.17, -0.12, 0.49], [-0.7, 0.38, 0.6], [0.42, 0.9, -0.05]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.2, 0.34, 0.56, 0.66);
      r.choc = 1.3 * coup(u, 0.44, 0.1) + 0.8 * coup(u, 0.65, 0.12);
      return { L: [...part1(c, 0.08), [0.2, offre(c, -0.15, -0.21, 0.4), 'ouverte'], [0.31, offre(c, -0.17, -0.16, 0.42), 'ouverte'], [0.42, offre(c, -0.16, -0.175, 0.41), 'ouverte'], [0.47, c.oeil([-0.15, -0.2, 0.4], [0.4, 0.45, 0.8], [0.2, 0.9, -0.4]), 'poing'], [0.55, c.oeil([-0.16, -0.17, 0.39], [0.35, 0.65, 0.65], [0.6, 0.4, -0.5]), 'poing'], ...part2(c, 0.65)] }; // prettier-ignore
    },
  },
  // la main approche des mâchoires, elles claquent, elle se sauve ; puis une caresse, et elles se calment
  vorace: {
    arme: [...DEBUT, [0.16, [0.17, -0.11, 0.47], [-0.8, 0.32, 0.5], [0.38, 0.92, -0.05]], [0.29, [0.175, -0.1, 0.49], [-0.86, 0.2, 0.46], [0.22, 0.97, 0]], [0.335, [0.15, -0.085, 0.47], [-0.88, 0.3, 0.36], [0.34, 0.93, -0.05]], [0.38, [0.185, -0.1, 0.48], [-0.84, 0.16, 0.5], [0.1, 0.99, 0]], [0.47, [0.165, -0.1, 0.48], [-0.86, 0.26, 0.42], [0.34, 0.93, -0.1]], [0.6, [0.17, -0.09, 0.48], [-0.84, 0.3, 0.44], [0.46, 0.87, -0.15]], [0.655, [0.18, -0.11, 0.49], [-0.8, 0.3, 0.5], [0.36, 0.93, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.17, 0.36, 0.58, 0.68);
      r.choc = 1.2 * coup(u, 0.335, 0.1) + 0.8 * coup(u, 0.64, 0.1);
      const f = (z, e = 0) => c.ici([-0.058 - e, 0.0, z], [0.05, 0.62, -0.78], [1, 0, 0]);
      return { L: [...part1(c, 0.08), [0.2, c.ici([-0.17, -0.12, -0.32], [0.75, 0.4, -0.5], [0.3, 0.6, 0.6]), 'ouverte'], [0.31, c.ici([-0.125, -0.06, -0.46], [0.75, 0.45, -0.45], [0.3, 0.6, 0.6]), 'plat'], [0.33, c.ici([-0.125, -0.06, -0.465], [0.75, 0.45, -0.45], [0.3, 0.6, 0.6]), 'plat'], [0.365, c.ici([-0.23, -0.17, -0.3], [0.5, 0.8, 0], [0.5, 0, 0.8]), 'poing'], [0.42, c.ici([-0.2, -0.14, -0.28], [0.5, 0.8, -0.2], [0.6, 0, 0.7]), 'ouverte'], [0.47, f(-0.3, 0.03), 'plat'], [0.5, f(-0.29), 'plat'], [0.585, f(-0.03), 'plat'], ...part2(c, 0.645)] }; // prettier-ignore
    },
  },
  // le poing tendu comme un perchoir, l'oiseau tourne autour de l'arme, puis la main la reprend
  corbeau: {
    arme: [...DEBUT, [0.17, [0.17, -0.11, 0.48], [-0.78, 0.36, 0.5], [0.42, 0.9, -0.08]], [0.3, [0.175, -0.09, 0.5], [-0.86, 0.24, 0.45], [0.3, 0.95, 0]], [0.42, [0.165, -0.075, 0.5], [-0.8, 0.4, 0.44], [0.52, 0.8, -0.28]], [0.55, [0.17, -0.09, 0.5], [-0.87, 0.24, 0.42], [0.26, 0.96, 0]], [0.61, [0.165, -0.1, 0.48], [-0.82, 0.32, 0.46], [0.38, 0.92, 0]], [0.66, [0.18, -0.115, 0.5], [-0.78, 0.3, 0.54], [0.3, 0.94, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.17, 0.34, 0.56, 0.68);
      r.choc = 0.5 * coup(u, 0.3, 0.1) + 1 * coup(u, 0.65, 0.12);
      const P = (x, y, z) => c.oeil([x, y, z], [0.5, 0.12, 0.85], [0.1, -1, 0.1]);
      // sniper : la main descend d'abord tout droit, ouverte, puis ferme le poing ; au retour elle repasse par dessous
      const bas = (k) => c.glisse(c.prise, [-0.05 * k, -0.08 * k, 0.02 * k]),
        fin = part2(c, 0.65);
      if (c.prise) fin.splice(2, 2, [0.685, claque(c, 0.08), 'plat'], [0.735, bas(0.8), 'plat'], [0.785, c.prise, 'prise']);
      return { L: [...part1(c, c.prise ? 0.055 : 0.08), ...(c.prise ? [[0.11, bas(1), 'plat']] : []), [0.2, P(-0.17, -0.17, 0.36), 'poing'], [0.3, P(-0.18, -0.13, 0.39), 'poing'], [0.33, P(-0.18, -0.145, 0.385), 'poing'], [0.5, P(-0.17, -0.135, 0.39), 'poing'], [0.54, P(-0.18, -0.11, 0.39), 'ouverte'], ...fin] }; // prettier-ignore
    },
  },
  // la paume bat l'acier : deux coups de marteau sur le flanc, le métal répond, un dernier pour finir
  forge: {
    arme: [...DEBUT, [0.16, [0.155, -0.12, 0.47], [-0.78, 0.36, 0.5], [0.42, 0.9, -0.08]], [0.3, [0.15, -0.09, 0.49], [-0.84, 0.28, 0.45], [0.5, 0.85, -0.12]], [0.35, [0.17, -0.105, 0.49], [-0.84, 0.24, 0.47], [0.38, 0.92, 0]], [0.42, [0.15, -0.09, 0.49], [-0.85, 0.28, 0.44], [0.5, 0.85, -0.12]], [0.47, [0.17, -0.105, 0.49], [-0.84, 0.24, 0.47], [0.36, 0.93, 0]], [0.58, [0.15, -0.085, 0.49], [-0.86, 0.3, 0.42], [0.46, 0.87, -0.12]], [0.655, [0.17, -0.115, 0.49], [-0.8, 0.28, 0.53], [0.34, 0.94, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.3, 0.42, 0.58, 0.68);
      r.choc = 1.3 * coup(u, 0.33, 0.09) + 1.3 * coup(u, 0.45, 0.09) + 1.2 * coup(u, 0.645, 0.12);
      const F = (c.court ? FLANCP : FLANC).doigts;
      return { L: [...part1(c, 0.08), [0.2, claque(c, 0.13), 'ouverte'], [0.29, claque(c, 0.15), 'plat'], [0.33, claque(c), F], [0.35, claque(c, 0.008), 'plat'], [0.405, claque(c, 0.14), 'plat'], [0.45, claque(c), F], [0.47, claque(c, 0.008), 'plat'], [0.55, claque(c, 0.13), 'ouverte'], ...part2(c, 0.645)] }; // prettier-ignore
    },
  },
  // la paume ouverte comme une planche d'envol : l'essaim en sort, tourne, revient
  ruche: {
    arme: [...DEBUT, [0.17, [0.17, -0.11, 0.48], [-0.8, 0.32, 0.5], [0.4, 0.9, -0.08]], [0.3, [0.17, -0.085, 0.5], [-0.88, 0.22, 0.42], [0.24, 0.97, 0]], [0.42, [0.165, -0.095, 0.5], [-0.84, 0.34, 0.42], [0.5, 0.84, -0.2]], [0.55, [0.17, -0.085, 0.5], [-0.88, 0.24, 0.42], [0.26, 0.96, 0]], [0.655, [0.18, -0.11, 0.49], [-0.8, 0.3, 0.52], [0.34, 0.94, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.17, 0.34, 0.56, 0.68);
      r.choc = 1 * coup(u, 0.645, 0.12);
      return { L: [...part1(c, 0.08), [0.2, offre(c, -0.17, -0.2, 0.38), 'ouverte'], [0.33, offre(c, -0.15, -0.17, 0.41), 'ouverte'], [0.45, offre(c, -0.18, -0.19, 0.4), 'ouverte'], [0.55, offre(c, -0.17, -0.17, 0.39), 'ouverte'], ...part2(c, 0.645)] }; // prettier-ignore
    },
  },
  // les doigts serrés sur un pinceau invisible : trois traits dans l'air, l'encre suit
  encre: {
    arme: [...DEBUT, [0.17, [0.17, -0.11, 0.48], [-0.78, 0.36, 0.5], [0.42, 0.9, -0.08]], [0.3, [0.175, -0.09, 0.5], [-0.87, 0.24, 0.43], [0.28, 0.96, 0]], [0.42, [0.17, -0.08, 0.5], [-0.84, 0.34, 0.42], [0.48, 0.85, -0.2]], [0.55, [0.17, -0.09, 0.5], [-0.87, 0.24, 0.42], [0.26, 0.96, 0]], [0.61, [0.165, -0.1, 0.48], [-0.82, 0.32, 0.46], [0.38, 0.92, 0]], [0.66, [0.18, -0.115, 0.5], [-0.78, 0.3, 0.54], [0.3, 0.94, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.2, 0.34, 0.56, 0.68);
      r.choc = 0.9 * coup(u, 0.65, 0.12);
      const P = (x, y, z) => c.oeil([x, y, z], [0.5, 0.6, 0.6], [0.6, -0.5, 0.6]),
        bas = (k) => c.glisse(c.prise, [-0.05 * k, -0.08 * k, 0.02 * k]),
        fin = part2(c, 0.65);
      if (c.prise) fin.splice(2, 2, [0.685, claque(c, 0.08), 'plat'], [0.735, bas(0.8), 'plat'], [0.785, c.prise, 'prise']);
      return { L: [...part1(c, c.prise ? 0.055 : 0.08), ...(c.prise ? [[0.11, bas(1), 'plat']] : []), [0.2, P(-0.2, -0.12, 0.37), 'pince'], [0.26, P(-0.2, -0.07, 0.38), 'pince'], [0.32, P(-0.13, -0.16, 0.37), 'pince'], [0.38, P(-0.21, -0.17, 0.37), 'pince'], [0.44, P(-0.14, -0.08, 0.38), 'pince'], [0.5, P(-0.2, -0.15, 0.37), 'pince'], [0.55, P(-0.18, -0.11, 0.38), 'ouverte'], ...fin] }; // prettier-ignore
    },
  },
  // portée à deux mains, elle bat des ailes et plane : elle monte, penche d'un côté puis de l'autre, et se repose
  papier: {
    arme: [...DEBUT, [0.16, [0.14, -0.13, 0.47], [-0.72, 0.22, 0.65], [0.3, 0.95, 0]], [0.26, [0.12, -0.05, 0.5], [-0.76, 0.12, 0.64], [0.5, 0.86, 0.2]], [0.34, [0.13, -0.09, 0.49], [-0.74, 0.2, 0.64], [0.1, 0.98, -0.2]], [0.43, [0.1, -0.035, 0.5], [-0.78, 0.06, 0.62], [-0.25, 0.94, -0.3]], [0.52, [0.13, -0.09, 0.49], [-0.74, 0.18, 0.64], [0.3, 0.95, 0.1]], [0.59, [0.13, -0.05, 0.49], [-0.74, 0.1, 0.66], [0.4, 0.9, 0.2]], [0.645, [0.135, -0.13, 0.46], [-0.66, 0.24, 0.72], [0.1, 0.98, -0.2]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.17, 0.34, 0.56, 0.68);
      r.choc = 1.1 * coup(u, 0.645, 0.12);
      const P = c.court ? { ...c.ici([-0.038, -0.147, 0.06], [0.85, 0.05, -0.5], [0, 1, 0]), doigts: 'saisie' } : PAUME;
      return { L: [...part1(c, 0.09), [0.14, c.glisse(P, [0, -0.006, -0.03]), 'plat'], [0.18, P, 'plat'], [0.6, P, 'plat'], [0.645, P, P.doigts], [0.72, c.prise || P, c.prise ? 'prise' : P.doigts], ...(c.prise ? [[1, c.prise, 'prise']] : [[0.8, c.oeil(...BAS), 'repos'], [1, c.oeil(...BAS), 'repos']])] }; // prettier-ignore
    },
  },
  // elle éclate dans la main ; la gauche porte les éclats, puis les referme
  prisme: {
    arme: [...DEBUT, [0.16, [0.15, -0.12, 0.47], [-0.72, 0.42, 0.52], [0.48, 0.86, -0.15]], [0.28, [0.155, -0.09, 0.5], [-0.88, 0.22, 0.42], [0.28, 0.95, 0]], [0.38, [0.14, -0.08, 0.5], [-0.84, 0.34, 0.42], [0.1, 0.8, -0.6]], [0.48, [0.145, -0.085, 0.5], [-0.8, 0.44, 0.4], [0.6, 0.75, -0.28]], [0.59, [0.15, -0.1, 0.48], [-0.84, 0.28, 0.46], [0.32, 0.94, 0]], [0.655, [0.17, -0.12, 0.49], [-0.78, 0.3, 0.55], [0.3, 0.94, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.ecl = creneau(u, 0.2, 0.36, 0.56, 0.645);
      r.choc = 1.3 * coup(u, 0.645, 0.12);
      return { L: [...part1(c, 0.08), [0.22, offre(c, -0.14, -0.21, 0.38), 'ouverte'], [0.35, offre(c, -0.11, -0.25, 0.4), 'ouverte'], [0.47, offre(c, -0.14, -0.22, 0.4), 'ouverte'], [0.55, c.oeil([-0.18, -0.13, 0.36], [0.35, 0.75, 0.5], [0.75, -0.2, 0.5]), 'ouverte'], ...part2(c, 0.645)] }; // prettier-ignore
    },
  },
  // le poignet la fait miroiter d'un flanc à l'autre, puis un vrai lancer : elle part, fait un tour, la main la rattrape
  dorure: {
    tour: (u) => 2 * Math.PI * part(u, 0.505, 0.65),
    vol: (u) => { const t = part(u, 0.505, 0.65); return 0.4 * 4 * t * (1 - t); }, // prettier-ignore
    arme: [...DEBUT, [0.14, [0.16, -0.13, 0.47], [-0.3, 0.84, 0.45], [0.9, 0.3, -0.2]], [0.22, [0.16, -0.115, 0.48], [-0.14, 0.95, 0.28], [0.7, 0.24, -0.67]], [0.3, [0.15, -0.115, 0.48], [-0.16, 0.95, 0.27], [-0.6, 0.12, -0.79]], [0.37, [0.155, -0.12, 0.48], [-0.3, 0.88, 0.37], [0.6, 0.45, -0.66]], [0.46, [0.13, -0.2, 0.5], [-0.95, 0.12, 0.26], [0.12, 0.99, 0]], [0.505, [0.13, -0.13, 0.51], [-0.95, 0.16, 0.24], [0.16, 0.98, 0]], [0.65, [0.13, -0.13, 0.51], [-0.95, 0.16, 0.24], [0.16, 0.98, 0]], [0.685, [0.13, -0.18, 0.49], [-0.88, 0.26, 0.4], [0.28, 0.95, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.choc = 1.4 * coup(u, 0.652, 0.12);
      const loin = c.oeil([-0.26, -0.3, 0.34], [0.35, 0.85, 0.4], [0.8, 0.2, -0.5]);
      return { R: lance(c, 0.505, 0.65), L: [...part1(c, 0.05), [0.12, loin, 'ouverte'], [0.4, loin, 'repos'], [0.55, c.oeil([-0.24, -0.26, 0.36], [0.35, 0.85, 0.4], [0.8, 0.2, -0.5]), 'ouverte'], [0.68, loin, 'repos'], ...(c.prise ? [[0.735, c.glisse(c.prise, [-0.03, -0.075, 0]), 'ouverte'], [0.775, c.prise, 'prise'], [1, c.prise, 'prise']] : [[0.79, c.oeil(...BAS), 'repos'], [1, c.oeil(...BAS), 'repos']])] }; // prettier-ignore
    },
  },
  // au fond de l'eau : tout est lent, une longue caresse de l'arrière à la bouche, puis la main dérive
  abysse: {
    arme: [...DEBUT, [0.17, [0.15, -0.12, 0.48], [-0.76, 0.36, 0.54], [0.44, 0.89, -0.1]], [0.3, [0.15, -0.08, 0.5], [-0.88, 0.16, 0.44], [0.18, 0.98, 0]], [0.42, [0.16, -0.105, 0.49], [-0.82, 0.36, 0.44], [0.55, 0.8, -0.22]], [0.55, [0.145, -0.075, 0.5], [-0.88, 0.2, 0.42], [0.14, 0.97, -0.18]], [0.66, [0.15, -0.105, 0.48], [-0.78, 0.36, 0.5], [0.42, 0.9, -0.05]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.14, 0.3, 0.6, 0.72);
      const x = c.court ? -0.056 : -0.058,
        y = c.court ? 0.015 : 0,
        f = (z, e = 0) => c.ici([x - e, y, z], [0.05, 0.62, -0.78], [1, 0, 0]),
        [a, b] = c.court ? [0.03, -0.08] : [0.1, -0.33];
      return { L: [...part1(c, 0.07), [0.15, f(a, 0.08), 'plat'], [0.2, f(a), 'plat'], [0.3, f((a + b) / 2), 'plat'], [0.4, f(b), 'plat'], [0.47, c.oeil([-0.17, -0.06, 0.4], [0.2, 0.85, 0.5], [0.8, -0.2, 0.5]), 'repos'], [0.56, c.oeil([-0.19, -0.14, 0.38], [0.35, 0.8, 0.45], [0.8, -0.2, 0.5]), 'ouverte'], ...part2(c, 0.675)] }; // prettier-ignore
    },
  },
  // la paume en l'air, le dragon y passe à chaque tour ; le poing se ferme, il crache, et l'arme encaisse
  dragon: {
    arme: [...DEBUT, [0.17, [0.165, -0.12, 0.47], [-0.72, 0.42, 0.54], [0.5, 0.86, -0.1]], [0.29, [0.17, -0.085, 0.49], [-0.86, 0.26, 0.44], [0.32, 0.94, -0.05]], [0.4, [0.16, -0.075, 0.5], [-0.8, 0.42, 0.42], [0.62, 0.74, -0.26]], [0.465, [0.17, -0.1, 0.48], [-0.74, 0.3, 0.6], [0.36, 0.93, 0]], [0.51, [0.15, -0.07, 0.465], [-0.7, 0.5, 0.5], [0.5, 0.85, -0.16]], [0.6, [0.165, -0.09, 0.49], [-0.84, 0.28, 0.46], [0.3, 0.95, 0]], [0.655, [0.18, -0.115, 0.49], [-0.78, 0.3, 0.55], [0.34, 0.94, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.16, 0.32, 0.56, 0.66);
      r.choc = 1.4 * coup(u, 0.475, 0.13) + 1 * coup(u, 0.645, 0.12);
      return { L: [...part1(c, 0.08), [0.2, offre(c, -0.17, -0.22, 0.38), 'ouverte'], [0.29, offre(c, -0.15, -0.165, 0.41), 'ouverte'], [0.38, offre(c, -0.18, -0.15, 0.4), 'ouverte'], [0.445, offre(c, -0.17, -0.17, 0.39), 'ouverte'], [0.475, c.oeil([-0.18, -0.2, 0.38], [0.4, 0.6, 0.7], [0.4, 0.8, -0.4]), 'poing'], [0.55, c.oeil([-0.18, -0.15, 0.38], [0.35, 0.75, 0.5], [0.75, -0.2, 0.5]), 'ouverte'], ...part2(c, 0.645)] }; // prettier-ignore
    },
  },
  // les doigts appellent, les spectres sortent ; la main les mène, puis les renvoie d'un revers dans la lanterne
  spectre: {
    arme: [...DEBUT, [0.17, [0.15, -0.13, 0.46], [-0.82, 0.24, 0.52], [0.3, 0.95, 0]], [0.3, [0.16, -0.085, 0.49], [-0.9, 0.14, 0.42], [0.16, 0.98, 0]], [0.4, [0.145, -0.1, 0.49], [-0.86, 0.3, 0.4], [0.62, 0.76, -0.2]], [0.52, [0.16, -0.075, 0.5], [-0.9, 0.16, 0.42], [0.1, 0.96, -0.24]], [0.61, [0.155, -0.1, 0.48], [-0.86, 0.26, 0.44], [0.32, 0.95, 0]], [0.66, [0.175, -0.115, 0.49], [-0.8, 0.3, 0.52], [0.36, 0.93, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.16, 0.34, 0.56, 0.67);
      r.choc = 0.5 * coup(u, 0.2, 0.1) + 0.7 * coup(u, 0.6, 0.08) + 0.9 * coup(u, 0.65, 0.12);
      const X = (x, y, z = 0.39) => offre(c, x, y, z);
      return { L: [...part1(c, 0.07), [0.165, X(-0.17, -0.2), 'ouverte'], [0.2, X(-0.17, -0.185), 'poing'], [0.235, X(-0.165, -0.195), 'ouverte'], [0.27, X(-0.17, -0.18), 'poing'], [0.32, X(-0.16, -0.17), 'ouverte'], [0.42, X(-0.19, -0.14, 0.4), 'ouverte'], [0.5, c.oeil([-0.2, -0.12, 0.38], [0.2, 0.9, 0.35], [0.9, 0.1, 0.3]), 'plat'], [0.565, c.oeil([-0.13, -0.13, 0.39], [0.4, 0.8, 0.4], [0.85, -0.2, 0.3]), 'plat'], ...part2(c, 0.65)] }; // prettier-ignore
    },
  },
  // le casse-tête dans la paume : trois coups de poignet, trois tranches qui tournent, et tout repart d'une chiquenaude
  voxel: {
    arme: [...DEBUT, [0.16, [0.16, -0.12, 0.47], [-0.74, 0.4, 0.52], [0.48, 0.87, -0.1]], [0.28, [0.165, -0.09, 0.49], [-0.88, 0.2, 0.42], [0.26, 0.96, 0]], [0.36, [0.16, -0.1, 0.49], [-0.88, 0.22, 0.42], [0.3, 0.95, 0]], [0.42, [0.165, -0.09, 0.49], [-0.86, 0.28, 0.42], [0.42, 0.9, -0.1]], [0.48, [0.16, -0.1, 0.49], [-0.88, 0.22, 0.42], [0.28, 0.96, 0]], [0.58, [0.155, -0.08, 0.49], [-0.86, 0.3, 0.42], [0.46, 0.87, -0.12]], [0.655, [0.18, -0.115, 0.49], [-0.8, 0.28, 0.53], [0.32, 0.94, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.14, 0.24, 0.56, 0.645);
      r.choc = 0.45 * coup(u, 0.345, 0.06) + 0.45 * coup(u, 0.405, 0.06) + 0.45 * coup(u, 0.465, 0.06) + 1.3 * coup(u, 0.645, 0.12);
      const X = (x, y, a) => c.oeil([x, y, 0.39], [0.45 + a, 0.25, 0.85 - a], [0.05 + a * 0.5, 1, -0.15]);
      return { L: [...part1(c, 0.08), [0.2, X(-0.17, -0.22, 0), 'ouverte'], [0.32, X(-0.155, -0.175, 0), 'ouverte'], [0.35, X(-0.165, -0.165, 0.4), 'ouverte'], [0.38, X(-0.16, -0.175, 0.38), 'ouverte'], [0.41, X(-0.165, -0.165, -0.3), 'ouverte'], [0.44, X(-0.16, -0.175, -0.28), 'ouverte'], [0.475, X(-0.165, -0.165, 0.35), 'ouverte'], [0.52, X(-0.17, -0.18, 0.1), 'ouverte'], [0.555, c.oeil([-0.17, -0.12, 0.39], [0.35, 0.8, 0.45], [0.75, -0.2, 0.5]), 'ouverte'], ...part2(c, 0.645)] }; // prettier-ignore
    },
  },
  // l'atome se forme dans la main et s'emballe, le poing l'écrase : la fission traverse l'arme de bout en bout
  atome: {
    arme: [...DEBUT, [0.17, [0.165, -0.12, 0.47], [-0.78, 0.36, 0.5], [0.42, 0.9, -0.08]], [0.3, [0.16, -0.085, 0.5], [-0.88, 0.22, 0.42], [0.26, 0.96, 0]], [0.43, [0.165, -0.08, 0.5], [-0.84, 0.36, 0.4], [0.56, 0.8, -0.22]], [0.54, [0.17, -0.095, 0.49], [-0.86, 0.24, 0.44], [0.32, 0.95, 0]], [0.575, [0.14, -0.075, 0.47], [-0.8, 0.4, 0.44], [0.5, 0.84, -0.2]], [0.66, [0.175, -0.115, 0.49], [-0.8, 0.28, 0.53], [0.34, 0.94, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.16, 0.32, 0.6, 0.7);
      r.choc = 1.5 * coup(u, 0.55, 0.12) + 0.9 * coup(u, 0.66, 0.1);
      const e = 0.004 * part(u, 0.42, 0.54) * Math.sin(u * 420); // la main tremble avant la fission
      return { L: [...part1(c, 0.08), [0.2, offre(c, -0.16, -0.22, 0.39), 'ouverte'], [0.32, offre(c, -0.155, -0.18, 0.41), 'ouverte'], [0.44, offre(c, -0.16 + e, -0.165 + e, 0.4), 'ouverte'], [0.535, offre(c, -0.16 + e, -0.16, 0.4), 'ouverte'], [0.555, offre(c, -0.16, -0.175, 0.4), 'poing'], [0.595, c.oeil([-0.18, -0.15, 0.38], [0.35, 0.75, 0.5], [0.75, -0.2, 0.5]), 'poing'], ...part2(c, 0.66)] }; // prettier-ignore
    },
  },
  // un flocon pousse dans la paume ; le poing le broie, la claque fait tomber le givre
  blizzard: {
    arme: [...DEBUT, [0.17, [0.165, -0.125, 0.47], [-0.72, 0.42, 0.53], [0.52, 0.85, -0.1]], [0.3, [0.17, -0.085, 0.5], [-0.88, 0.22, 0.42], [0.24, 0.97, 0]], [0.42, [0.16, -0.08, 0.5], [-0.82, 0.4, 0.42], [0.58, 0.77, -0.26]], [0.53, [0.17, -0.095, 0.49], [-0.87, 0.24, 0.42], [0.28, 0.96, 0]], [0.6, [0.155, -0.09, 0.48], [-0.84, 0.32, 0.44], [0.46, 0.88, -0.1]], [0.655, [0.185, -0.12, 0.49], [-0.78, 0.28, 0.56], [0.3, 0.95, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.13, 0.3, 0.58, 0.72);
      r.choc = 0.8 * coup(u, 0.535, 0.09) + 1.5 * coup(u, 0.645, 0.13);
      return { L: [...part1(c, 0.07), [0.16, offre(c, -0.18, -0.22, 0.38), 'poing'], [0.23, offre(c, -0.16, -0.19, 0.4), 'ouverte'], [0.38, offre(c, -0.15, -0.165, 0.42), 'ouverte'], [0.51, offre(c, -0.165, -0.175, 0.4), 'ouverte'], [0.535, offre(c, -0.165, -0.185, 0.4), 'poing'], [0.575, c.oeil([-0.18, -0.14, 0.38], [0.35, 0.75, 0.5], [0.75, -0.2, 0.5]), 'poing'], ...part2(c, 0.645)] }; // prettier-ignore
    },
  },
  // le sable coule du poing ; la main se retourne, il se relève en tourbillon autour de l'arme
  pharaon: {
    arme: [...DEBUT, [0.16, [0.17, -0.115, 0.47], [-0.78, 0.34, 0.52], [0.4, 0.92, -0.05]], [0.29, [0.175, -0.09, 0.49], [-0.87, 0.2, 0.44], [0.22, 0.97, 0]], [0.38, [0.17, -0.1, 0.49], [-0.84, 0.3, 0.45], [0.4, 0.91, -0.08]], [0.48, [0.165, -0.075, 0.5], [-0.86, 0.32, 0.4], [0.52, 0.83, -0.2]], [0.59, [0.17, -0.09, 0.49], [-0.86, 0.24, 0.44], [0.3, 0.95, 0]], [0.655, [0.18, -0.115, 0.49], [-0.8, 0.3, 0.52], [0.34, 0.94, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.17, 0.34, 0.57, 0.68);
      r.choc = 0.5 * coup(u, 0.4, 0.1) + 1.1 * coup(u, 0.645, 0.12);
      const P = (x, y) => c.oeil([x, y, 0.39], [0.6, -0.15, 0.75], [0.1, -1, 0.05]);
      return { L: [...part1(c, 0.08), [0.18, P(-0.2, -0.1), 'poing'], [0.29, P(-0.14, -0.075), 'poing'], [0.38, P(-0.19, -0.085), 'poing'], [0.44, offre(c, -0.17, -0.19, 0.39), 'ouverte'], [0.545, offre(c, -0.165, -0.14, 0.4), 'ouverte'], ...part2(c, 0.645)] }; // prettier-ignore
    },
  },
  // l'index tendu comme une branche : le papillon s'y pose, ouvre ses ailes, puis regagne le fût
  morpho: {
    arme: [...DEBUT, [0.17, [0.17, -0.11, 0.48], [-0.78, 0.36, 0.5], [0.42, 0.9, -0.08]], [0.3, [0.175, -0.09, 0.5], [-0.87, 0.22, 0.44], [0.26, 0.96, 0]], [0.42, [0.17, -0.08, 0.5], [-0.82, 0.38, 0.42], [0.54, 0.8, -0.24]], [0.55, [0.175, -0.09, 0.5], [-0.87, 0.24, 0.42], [0.26, 0.96, 0]], [0.61, [0.165, -0.1, 0.48], [-0.82, 0.32, 0.46], [0.38, 0.92, 0]], [0.66, [0.18, -0.115, 0.5], [-0.78, 0.3, 0.54], [0.3, 0.94, 0]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.16, 0.34, 0.57, 0.69);
      r.choc = 0.35 * coup(u, 0.3, 0.08) + 0.9 * coup(u, 0.65, 0.12);
      const P = (x, y, z) => c.oeil([x, y, z], [0.62, 0.38, 0.68], [0.15, -0.9, 0.4]),
        bas = (k) => c.glisse(c.prise, [-0.05 * k, -0.08 * k, 0.02 * k]),
        fin = part2(c, 0.65);
      if (c.prise) fin.splice(2, 2, [0.685, claque(c, 0.08), 'plat'], [0.735, bas(0.8), 'plat'], [0.785, c.prise, 'prise']);
      return { L: [...part1(c, c.prise ? 0.055 : 0.08), ...(c.prise ? [[0.11, bas(1), 'plat']] : []), [0.2, P(-0.19, -0.18, 0.36), 'axe'], [0.29, P(-0.18, -0.14, 0.38), 'axe'], [0.315, P(-0.18, -0.15, 0.38), 'axe'], [0.42, P(-0.17, -0.125, 0.385), 'axe'], [0.52, P(-0.18, -0.135, 0.38), 'axe'], [0.56, P(-0.185, -0.11, 0.38), 'ouverte'], ...fin] }; // prettier-ignore
    },
  },
  // la main tourne un cadran invisible, l'arme s'ouvre ; un poing fermé et tout se referme
  contretemps: {
    arme: [...DEBUT, [0.16, [0.15, -0.12, 0.47], [-0.76, 0.38, 0.52], [0.44, 0.88, -0.12]], [0.26, [0.155, -0.09, 0.5], [-0.86, 0.26, 0.43], [0.3, 0.95, 0]], [0.42, [0.15, -0.08, 0.505], [-0.88, 0.22, 0.42], [0.34, 0.93, -0.1]], [0.55, [0.15, -0.085, 0.5], [-0.86, 0.26, 0.43], [0.28, 0.96, 0]], [0.61, [0.17, -0.11, 0.49], [-0.8, 0.28, 0.53], [0.3, 0.94, 0]], [0.67, [0.145, -0.105, 0.48], [-0.7, 0.42, 0.57], [0.3, 0.88, -0.3]], ...QUEUE], // prettier-ignore
    pistes(c, r, u) {
      r.ecl = creneau(u, 0.2, 0.42, 0.575, 0.602);
      r.choc = 1.5 * coup(u, 0.6, 0.12);
      const C = [-0.12, -0.12, 0.33],
        n = [0.19, 0.24, 0.29, 0.34, 0.39, 0.44, 0.49];
      return { L: [...part1(c, 0.07), ...n.map((t, i) => [t, rond(c, C, 0.065, (i * Math.PI) / 2), i ? 'pince' : 'ouverte']), [0.53, c.oeil([-0.17, -0.1, 0.35], [0.4, 0.8, 0.4], [0.7, -0.3, 0.6]), 'poing'], ...part2(c, 0.6)] }; // prettier-ignore
    },
  },
  /* La main pousse la lune : elle glisse de gauche à droite devant l'arme, l'éclipse se fait au même rythme derrière. À la totalité
     elle s'ouvre, paume au ciel ; le poing se ferme, la lumière revient, et l'arme montre son autre flanc. */
  ultime: {
    arme: [...DEBUT, [0.15, [0.15, -0.12, 0.48], [-0.72, 0.42, 0.52], [0.48, 0.87, -0.12]], [0.27, [0.155, -0.075, 0.51], [-0.88, 0.2, 0.42], [0.22, 0.97, 0]], [0.38, [0.15, -0.06, 0.515], [-0.84, 0.36, 0.4], [0.5, 0.82, -0.26]], [0.5, [0.14, -0.055, 0.515], [-0.78, 0.46, 0.42], [-0.05, 0.6, -0.8]], [0.62, [0.12, -0.075, 0.5], [-0.66, 0.54, 0.52], [-0.52, 0.1, -0.85]], [0.7, [0.105, -0.09, 0.485], [-0.6, 0.5, 0.62], [-0.55, 0.05, -0.83]], ...QUEUE.slice(1, 3), [0.925, [0.135, -0.2, 0.37], [-0.08, 0.1, 0.99], [0, 0.99, -0.1]], [0.96, [0.13, -0.15, 0.37], [0, 0.05, 1], [0, 1, 0]], [1, ...REPOS]], // prettier-ignore
    pistes(c, r, u) {
      r.nage = creneau(u, 0.17, 0.4, 0.62, 0.74);
      r.choc = 1.3 * coup(u, 0.44, 0.12) + 1.1 * coup(u, 0.945, 0.1);
      const pousse = (x, y) => c.oeil([x, y, 0.38], [0.25, 0.9, 0.35], [0.95, 0.05, 0.2]); // la paume vers la droite, doigts levés
      return { L: [...part1(c, 0.07), [0.19, pousse(-0.25, -0.13), 'plat'], [0.3, pousse(-0.19, -0.145), 'plat'], [0.4, pousse(-0.1, -0.175), 'plat'], [0.47, offre(c, -0.13, -0.2, 0.4), 'ouverte'], [0.565, offre(c, -0.15, -0.175, 0.4), 'ouverte'], [0.61, c.oeil([-0.17, -0.17, 0.38], [0.4, 0.8, 0.4], [0.7, -0.3, 0.6]), 'poing'], [0.655, offre(c, -0.18, -0.2, 0.39), 'ouverte'], ...(c.prise ? [[0.71, c.prise, 'prise'], [1, c.prise, 'prise']] : [[0.75, c.oeil(...BAS), 'repos'], [1, c.oeil(...BAS), 'repos']])] }; // prettier-ignore
    },
  },
};
// au poing, l'arme se tient plus près et plus au centre
for (const g of Object.values(S_)) {
  const n = g.arme.length - 1;
  g.court = { ...g, arme: g.arme.map(([t, o, a, h], i) => (!i || i === n ? [t, ...REPOSP] : [t, [o[0] * 0.8, o[1] * 0.92, o[2] * 0.77], a, h])) };
}
// le geste d'un modèle : sa clé, sans la finition
const cleDe = (cle = '') => { const c = cle.split(/[+:*]/)[0]; return M[c] ? c : null; }; // prettier-ignore
const geste = (style, cle) => { const c = cleDe(cle), s = S_[style]; return s ? (c?.startsWith('pistolet') ? s.court : s) : M[c]; }; // prettier-ignore
export const duree = (cle) => M[cleDe(cle)]?.T;
export const sons = (cle) => M[cleDe(cle)]?.sons;

// l'arme à l'instant u, devant l'œil
const arme = (g, u) => {
  g.poses ||= g.arme.map(([, o, a, h]) => ({ p: o3(o), q: repere(o3(a), o3(h)) }));
  g.temps ||= g.arme.map((k) => k[0]);
  const A = suit(g.temps, u, (i) => g.poses[i], 0.011),
    e = creneau(u, 0.02, 0.12, 0.88, 0.98) * 0.6; // une arme tenue en l'air respire
  A.p.x += 0.002 * e * Math.sin(u * 19);
  A.p.y += 0.0024 * e * Math.sin(u * 27 + 1);
  return A;
};
// lancée, l'arme tourne autour de son centre : la place de ce tour, dans l'arme avant le tour
const autour = (g, u, cle) => { const q = Q().setFromAxisAngle(V(1, 0, 0), g.tour(u)), a = cle?.startsWith('pistolet') ? V(0, 0.02, -0.03) : V(0, 0.01, -0.1), p = a.clone().sub(a.clone().applyQuaternion(q)); p.y += g.vol?.(u) || 0; return { p, q }; }; // prettier-ignore
/* Petits écarts mesurés sur la peau (ecarts.js) : ils sortent la main de l'arme quand elle arrive, repart ou passe tout près.
   Donnés avant le tour d'un lancer, dans le repère de l'arme. */
const ecart = (E, u) => {
  if (!E || u <= E[0][0] || u >= E.at(-1)[0]) return null;
  const T = (E.t ||= E.map((k) => k[0]));
  return v3(lisse(T, tr(T, u), u, (i) => E[i].slice(1))).multiplyScalar(0.001);
};
/* Les dix finitions de décembre finissent sur les mêmes gestes que d'autres, déjà mesurées sur le même modèle : la fin de leurs
   inspections (claque sur le flanc, verrou) reprend ces écarts-là. Le début est joué loin de l'arme. */
const PAREIL = { forge: (b) => (b.startsWith('sniper') ? 'papier' : 'prisme'), ruche: () => 'vorace', encre: () => 'corbeau', morpho: () => 'corbeau', ...Object.fromEntries(['dragon', 'spectre', 'voxel', 'atome', 'blizzard', 'pharaon'].map((n) => [n, (b) => (b.startsWith('sniper') ? 'papier' : 'prisme')])) },
  _E = {};
const ecartsDe = (style, base) => {
  const k = style + '|' + base,
    p = PAREIL[style];
  if (ECARTS[k] || !p) return ECARTS[k] || {};
  return (_E[k] ||= Object.fromEntries(Object.entries(ECARTS[p(base) + '|' + base] || {}).map(([S, L]) => [S, L.filter(([u]) => u > 0.59)]).filter(([, L]) => L.length > 1)));
};
export const angleTour = (style, cle, u) => geste(style, cle).tour?.(u) || 0;
export function vuePropre(style, cle, u) {
  const g = geste(style, cle),
    A = g.tour ? sur(arme(g, u), autour(g, u, cleDe(cle))) : arme(g, u),
    a = V(0, 0, -1).applyQuaternion(A.q),
    h = V(0, 1, 0).applyQuaternion(A.q),
    z = (v) => ((v.z = -v.z), v);
  return { o: z(A.p), g: z(a), u: z(h), av: 0.88, e: sm(part(u, 0, 0.06)) * (1 - sm(part(u, 0.94, 1))) };
}
/* La main droite au verrou : elle quitte la poignée, pince la boule, la suit et revient. w : avancement du verrou, de 0 à 1 ;
   k : 0 à la poignée, 1 sur la boule. Même course que le verrou dans man.js ; sert au tir comme à l'inspection. */
export function mainVerrou(cle, w, k, poignee, prise) {
  const B = BOULE[cleDe(cle)];
  if (!B || k <= 0) return null;
  const tire = sm((w - 0.28) / 0.2) - sm((w - 0.56) / 0.2),
    an = 1.05 * (sm((w - 0.06) / 0.16) - sm((w - 0.84) / 0.16)),
    boule = (t) => V(0.044 * Math.cos(t), 0.053 + 0.044 * Math.sin(t), 0.08),
    q = Q().setFromAxisAngle(V(0, 0, 1), 0.45 * (an - 1.05)),
    p = B.p.clone().sub(boule(1.05)).applyQuaternion(q).add(boule(an)),
    vers = w <= 0.5,
    x = vers ? k : 1 - k;
  p.z += 0.1 * tire;
  p.x += 0.007 * tire; // la joue de la crosse est juste derrière
  p.y += 0.006 * tire;
  p.lerp(poignee.p, 1 - k).x += 0.32 * k * (1 - k); // elle s'écarte de l'arme en chemin
  return {
    p,
    q: poignee.q.clone().slerp(q.multiply(B.q), k),
    dd: vers ? (x < 0.5 ? [prise, LACHE, sm(x / 0.25)] : [PRET, B.doigts, sm(part(x, 0.7, 1))]) : x < 0.5 ? [B.doigts, PRET, sm(x / 0.25)] : [LACHE, prise, sm(part(x, 0.7, 1))],
  };
}
/* Les mains et la mécanique, dans le repère de l'arme. p, qL : la gauche ; rd : la droite quand elle quitte la poignée ;
   dg, dd : leurs doigts (voir prises.js) ; mag, mr : le chargeur ; tire, tirette, verrou, rack : les pièces qui bougent. */
export function gestePropre(style, cle, u, { G0, d, PR }) {
  const g = geste(style, cle),
    A = arme(g, u),
    id = Q(),
    r = { p: null, qL: null, o: 0, tire: 0, tirette: 0, verrou: 0, rack: 0, tour: 0, roule: 0, haut: 0, ecl: 0, nage: 0, choc: 0, rd: null, mag: null },
    ici = (p, y, n, droite) => ({ p: v3(p), q: main(droite, v3(y), v3(n)) }),
    c = {
      u,
      court: !PR.L,
      course: d.course || 0.05,
      puits: { p: V(0, ...(d.mag0 || [0, 0])), q: id },
      poignee: { p: PR.R.p, q: main(true, PR.R.y, PR.R.n) },
      prise: PR.L ? { p: v3(G0), q: main(false, PR.L.y, PR.L.n) } : null,
      ici,
      oeil: (p, y, n, droite) => dans(A, { p: o3(p), q: main(droite, o3(y), o3(n)) }),
      objet: (p, h, a) => dans(A, { p: o3(p), q: repere(o3(a), o3(h)) }),
      glisse: (P, v) => ({ p: v3(v).add(P.p), q: P.q }),
      decale: (P, v) => ({ p: v3(v).add(P.p), q: P.q }),
      A,
    },
    K = g.pistes(c, r, u),
    base = cleDe(cle);
  if (style && d.bolt) {
    // sous une finition mythique, le verrou se manœuvre à la fin, flanc droit vers l'œil
    K.V = [0.735, 0.92];
    r.choc += 0.8 * coup(part(u, 0.735, 0.92), 0.71, 0.3);
  }
  if (K.V) r.verrou = u > K.V[0] && u < K.V[1] ? part(u, ...K.V) : 0;
  let Mg = c.puits;
  if (K.M) {
    const T = K.M.map((k) => k[0]);
    if (u > T[0] && u < T.at(-1)) {
      Mg = suit(T, u, (i) => K.M[i][1]);
      r.mag = Mg.p;
      const e = new THREE.Euler().setFromQuaternion(Mg.q);
      r.mr = [e.x, e.y, e.z];
    }
  }
  const tenu = CHARGEUR[base] && sur(Mg, CHARGEUR[base]),
    ferme = (x) => x === 'prise' || (typeof x === 'object' && !x.pret),
    // la main lâche et reprend dans l'axe de sa paume : elle recule d'abord, doigts ouverts, et n'arrive jamais de côté
    piste = (L, droite) => {
      const T = L.map((k) => k[0]),
        P = suit(T, u, (i) => (L[i][1] === 'tenu' ? tenu : L[i][1])),
        i = tr(T, u),
        q = part(u, T[i], T[i + 1]),
        a = ferme(L[i][2]),
        b = ferme(L[i + 1][2]),
        e = a === b ? 0 : a ? sm((q - 0.05) / 0.4) * (1 - sm((q - 0.5) / 0.5)) : sm(q / 0.5) * sm((0.92 - q) / 0.35);
      if (e) P.p.add(V(droite ? -1 : 1, 0, 0).applyQuaternion(P.q).multiplyScalar(RECUL * e));
      return P;
    },
    // les doigts s'ouvrent dès le départ et ne se referment qu'en arrivant
    doigts = (L, prise) => {
      const T = L.map((k) => k[0]),
        k = tr(T, u + 0.02), // les doigts mettent un instant à s'ouvrir : ils partent un peu avant la main
        av = ferme(L[k][2]) && !ferme(L[k + 1][2]),
        i = av ? k : tr(T, u),
        a = L[i][2],
        b = L[i + 1][2],
        q = part(av ? u + 0.02 : u, L[i][0], L[i + 1][0]),
        n = (x) => (x === 'prise' ? prise : x === 'ouverte' && L === K.R ? LACHE : x);
      return [n(a), n(b), ferme(b) ? sm((q - 0.7) / 0.3) : sm(q / 0.35)];
    };
  const L = piste(K.L);
  r.p = L.p;
  r.qL = L.q;
  r.dg = doigts(K.L, PR.L?.main || 'repos');
  if (K.R) {
    const i = tr(K.R.map((k) => k[0]), u); // prettier-ignore
    if (K.R[i][1] !== c.poignee || K.R[i + 1][1] !== c.poignee) {
      r.rd = piste(K.R, true);
      r.dd = doigts(K.R, PR.R.main);
    }
  }
  if (K.V) {
    const [a, b] = K.V,
      w = mainVerrou(base, part(u, a, b), creneau(u, a - 0.055, a + 0.012, b - 0.015, b + 0.05), c.poignee, PR.R.main);
    if (w) ((r.rd = w), (r.dd = w.dd));
  }
  const E = ecartsDe(S_[style] ? style : '', base),
    eL = ecart(E.L, u),
    eR = ecart(E.R, u);
  if (eL) L.p.add(eL);
  if (eR) r.rd = { p: (r.rd || c.poignee).p.clone().add(eR), q: (r.rd || c.poignee).q };
  if (g.tour) {
    // les mains ne tournent pas avec elle
    const B = autour(g, u, base);
    ({ p: r.p, q: r.qL } = dans(B, L));
    if (r.rd) r.rd = dans(B, r.rd);
  }
  return r;
}
