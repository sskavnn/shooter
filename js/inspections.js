/* Les inspections ordinaires : un geste par modèle d'arme (les finitions mythiques ont le leur, dans inspecte.js et styles.js).
   Les mains sont détachées du corps : elles tiennent vraiment l'arme, la quittent pour un geste précis, et la reprennent.
   Tout dépend de l'avancement u, de 0 à 1 : l'œil du joueur, la vue de dos et les autres joueurs voient la même chose.

   arme : [instant, place, canon, dessus]. Repère de l'œil : x à droite, y en haut, z devant.
   L, R : où va chaque main, [instant, pose, doigts]. R absent : la droite ne quitte pas la poignée.
   M : le chargeur (ou la cartouche), dans le repère de l'arme ; absent, il reste en place.
   Une pose se donne dans le repère de l'arme (ici), ou devant l'œil (oeil) : elle est alors convertie d'après la place de l'arme.
   Entre deux clés la courbe est continue ; la rotation suit la place avec un léger retard, c'est ce qui donne du poids. */
import * as THREE from 'three';
import { posture } from './mains.js';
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
  fusil2: G_({ p: [-0.056, -0.119, -0.074], y: [0.726, 0.686, 0.05], n: [0.137, -0.216, 0.967], t: [[0.66, 0.533, -0.529], [0.734, 0.668, -0.123], [0.671, 0.724, 0.161]], d: [[14, 6, 15, -3], [26, 14, 40, 0], [40, 28, 40, 3], [48, 32, 41, 8]] }), // prettier-ignore
  pistolet3: G_({ p: [-0.05, -0.149, -0.032], y: [0.704, 0.704, 0.101], n: [0.167, -0.301, 0.939], t: [[0.479, 0.566, -0.67], [0.573, 0.75, -0.331], [0.549, 0.834, -0.051]], d: [[4, 6, 5, -3], [14, 24, 30, 0], [48, 52, 34, 3], [56, 58, 36, 8]] }), // prettier-ignore
};
const CULASSE = {
  pistolet3: G_({ p: [-0.061, 0.113, 0.028], y: [0.978, -0.202, -0.05], n: [-0.199, -0.978, 0.055], t: [[0.56, 0.556, -0.614], [0.648, 0.721, -0.244], [0.607, 0.794, 0.04]], d: [[18, 66, 5, -3], [24, 64, 5, 0], [30, 46, 9, 3], [22, 14, 40, 8]] }), // prettier-ignore
};
const TIRETTE = { fusil2: D_({ p: [0.09, 0.1, 0.155], y: [-0.75, -0.1, -0.65], n: [-0.55, -0.45, 0.7], t: [[0.7, 0.55, -0.46], [0.74, 0.66, 0.05], [0.5, 0.86, 0.1]], d: [[46, 50, 26, -3], [50, 54, 30, 1], [54, 58, 34, 7], [58, 60, 36, 14]] }) }; // prettier-ignore

const REPOS = [[0.13, -0.16, 0.36], [0, 0, 1], [0, 1, 0]], // prettier-ignore
  REPOSP = [[0.12, -0.145, 0.3], [0, 0, 1], [0, 1, 0]]; // prettier-ignore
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
        R: [[0, c.poignee, 'prise'], [0.6, c.poignee, 'prise'], [0.645, c.glisse(c.poignee, [0.09, 0.06, 0.05]), 'ouverte'], [0.69, T_, TIRETTE.fusil2.doigts], [0.806, T_, TIRETTE.fusil2.doigts], [0.85, c.oeil([0.2, -0.05, 0.34], [-0.25, 0.95, 0.2], [-0.75, 0.1, -0.6], true), 'plat'], [0.895, c.glisse(c.poignee, [0.05, -0.02, 0.05]), 'ouverte'], [0.935, c.poignee, 'prise'], [1, c.poignee, 'prise']], // prettier-ignore
      };
    },
  },
  /* Glock : chargeur montré puis claqué de la paume, la glissière prise par-dessus et entrouverte, un coup de poignet pour finir. */
  pistolet3: {
    T: 4.9,
    sons: [['pist_out', 0.135, 0.8, 1.1], ['pist_in', 0.44, 0.9, 1], ['pist_culasse', 0.655, 0.4, 1.35], ['pist_culasse', 0.785, 0.8, 1.12]], // prettier-ignore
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
        bas = c.oeil([-0.29, -0.36, 0.36], [0.3, 0.9, 0.3], [0.9, 0, 0.3]);
      r.choc = 0.5 * coup(u, 0.14, 0.07) + 1.2 * coup(u, 0.452, 0.1) + 0.9 * coup(u, 0.787, 0.1);
      r.tire = 0.62 * creneau(u, 0.65, 0.7, 0.782, 0.795);
      const S = c.decale(CULASSE.pistolet3, [0, 0, 0.043 * r.tire]);
      return {
        M: [[0.14, P], [0.18, c.glisse(P, [0, -0.13, 0.034])], [0.24, c.objet([-0.095, -0.03, 0.34], [0.15, 0.94, -0.3], [-0.98, 0.1, -0.1])], [0.295, c.objet([-0.085, -0.012, 0.33], [0.02, 0.92, -0.4], [-0.94, 0.08, 0.15])], [0.35, c.objet([-0.07, -0.015, 0.33], [-0.15, 0.92, -0.36], [-0.35, 0.1, 0.93])], [0.41, c.glisse(P, [0, -0.125, 0.033])], [0.452, P]], // prettier-ignore
        L: [[0, bas, 'repos'], [0.03, bas, 'repos'], [0.12, 'tenu', H.doigts], [0.475, 'tenu', H.doigts], [0.53, c.ici([-0.15, 0.02, -0.02], [0.9, 0.4, 0], [0.3, -0.9, 0.2]), 'ouverte'], [0.61, S, CULASSE.pistolet3.doigts], [0.786, S, CULASSE.pistolet3.doigts], [0.83, c.oeil([-0.15, -0.1, 0.34], [0.35, 0.9, 0.25], [0.8, -0.1, -0.5]), 'ouverte'], [0.95, bas, 'repos'], [1, bas, 'repos']], // prettier-ignore
      };
    },
  },
};
// le geste d'un modèle : sa clé, sans la finition
const cleDe = (cle = '') => { const c = cle.split(/[+:*]/)[0]; return M[c] ? c : null; }; // prettier-ignore
export const propre = (cle) => !!cleDe(cle);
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
export function vuePropre(cle, u) {
  const A = arme(M[cleDe(cle)], u),
    a = V(0, 0, -1).applyQuaternion(A.q),
    h = V(0, 1, 0).applyQuaternion(A.q),
    z = (v) => ((v.z = -v.z), v);
  return { o: z(A.p), g: z(a), u: z(h), av: 0.88, e: sm(part(u, 0, 0.06)) * (1 - sm(part(u, 0.94, 1))) };
}
/* Les mains et la mécanique, dans le repère de l'arme. p, qL : la gauche ; rd : la droite quand elle quitte la poignée ;
   dg, dd : leurs doigts (voir prises.js) ; mag, mr : le chargeur ; tire, tirette, verrou, rack : les pièces qui bougent. */
export function gestePropre(cle, u, { G0, d, PR }) {
  const g = M[cleDe(cle)],
    A = arme(g, u),
    id = Q(),
    r = { p: null, qL: null, o: 0, tire: 0, tirette: 0, verrou: 0, rack: 0, tour: 0, roule: 0, haut: 0, ecl: 0, nage: 0, choc: 0, lev: { d: 0, g: 0 }, lib: 0, recul: 0, rd: null, mag: null },
    ici = (p, y, n, droite) => ({ p: v3(p), q: main(droite, v3(y), v3(n)) }),
    c = {
      u,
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
    piste = (L) => suit(L.map((k) => k[0]), u, (i) => (L[i][1] === 'tenu' ? tenu : L[i][1])), // prettier-ignore
    // les doigts s'ouvrent dès le départ et ne se referment qu'en arrivant
    doigts = (L, prise) => {
      const i = tr(L.map((k) => k[0]), u), // prettier-ignore
        a = L[i][2],
        b = L[i + 1][2],
        q = part(u, L[i][0], L[i + 1][0]),
        n = (x) => (x === 'prise' ? prise : x);
      return [n(a), n(b), typeof b === 'object' || b === 'prise' ? sm((q - 0.4) / 0.6) : sm(q / 0.7)];
    };
  const L = piste(K.L);
  r.p = L.p;
  r.qL = L.q;
  r.dg = doigts(K.L, PR.L?.main || 'repos');
  if (K.R) {
    const i = tr(K.R.map((k) => k[0]), u); // prettier-ignore
    if (K.R[i][1] !== c.poignee || K.R[i + 1][1] !== c.poignee) {
      r.rd = piste(K.R);
      r.dd = doigts(K.R, PR.R.main);
    }
  }
  return r;
}
