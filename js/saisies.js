/* Ce que la main gauche saisit pendant une recharge : chargeur, cartouche, glissière, levier. Une prise par pièce, dans le repère de la
   pièce (même écriture que prises.js : p, le poignet ; y, les doigts ; n, la paume ; t, le pouce ; d, les plis des quatre doigts).
     mag    le chargeur tenu ; fond : les doigts qui s'ouvrent quand il est en place (même poignet, la paume reste dessous)
     cart   la cartouche, ou les deux paires du Benelli
     gliss  la glissière prise par-dessus ; bout : son avant, pour regarder dans la chambre
     levier le levier d'armement, à gauche ; te : la poignée en T ; claque : la main à plat sur l'arrêtoir
   Ces nombres sont calculés : chaque doigt qui tient touche la pièce, aucun n'entre dans l'arme ni dans la main droite. */
import * as THREE from 'three';
import { posture } from './mains.js';
const CALCUL = {
  // <calcul>
  'fusil': {
    mag: { p: [-0.07, -0.101, -0.073], y: [0.998, -0.053, -0.04], n: [0.042, 0.042, 0.998], t: [[0.224, 0.724, -0.652], [0.126, 0.937, -0.326], [0.315, 0.944, -0.099]], d: [[40, 40, 26, -6], [36, 49, 30, 0], [31, 47, 30, 6], [36, 45, 26, 8]] }, // prettier-ignore
    levier: { p: [-0.069, -0.053, -0.022], y: [-0.126, 0.913, -0.389], n: [0.982, 0.06, -0.177], t: [[0.36, 0.865, -0.349], [0.227, 0.962, -0.152], [0.146, 0.926, -0.349]], d: [[27, 9, 6, -5], [23, 26, 11, -1], [19, 29, 20, 3], [21, 31, 19, 9]] }, // prettier-ignore
  },
  'fusil*': {
    mag: { p: [-0.069, -0.098, -0.077], y: [0.99, -0.142, -0.02], n: [0.026, 0.041, 0.999], t: [[0.305, 0.613, -0.729], [0.148, 0.909, -0.391], [0.365, 0.926, -0.096]], d: [[45, 39, 26, -6], [36, 50, 31, 0], [30, 47, 28, 6], [38, 46, 27, 8]] }, // prettier-ignore
    levier: { p: [-0.088, -0.028, -0.011], y: [-0.143, 0.915, -0.377], n: [0.811, -0.111, -0.575], t: [[0.41, 0.826, -0.386], [0.031, 0.908, -0.419], [0.165, 0.978, -0.129]], d: [[44, 12, 8, -2], [34, 54, 36, 0], [38, 49, 29, 4], [37, 47, 28, 9]] }, // prettier-ignore
  },
  'fusil2': {
    mag: { p: [-0.074, -0.088, -0.066], y: [0.984, -0.155, -0.085], n: [0.107, 0.143, 0.984], t: [[0.354, 0.662, -0.661], [0.224, 0.902, -0.368], [0.368, 0.925, -0.092]], d: [[44, 37, 25, -6], [32, 53, 34, 0], [30, 48, 28, 6], [38, 47, 27, 7]] }, // prettier-ignore
    te: { p: [-0.121, 0.126, 0.137], y: [0.648, -0.111, -0.754], n: [0.111, -0.965, 0.237], t: [[0.424, 0.736, -0.528], [0.4, 0.887, -0.23], [0.279, 0.875, -0.396]], d: [[64, 29, 15, -1], [38, 41, 26, -5], [36, 41, 25, 4], [36, 40, 25, 9]] }, // prettier-ignore
    claque: { p: [-0.06, -0.018, 0.003], y: [0.227, 0.12, -0.966], n: [0.965, 0.104, 0.239], t: [[0.055, 0.447, -0.893], [0.128, 0.893, -0.431], [0.063, 0.985, -0.161]], d: [[-5, 3, 2, -7], [0, 3, 2, 0], [-2, 4, 6, 6], [4, 7, 5, 9]] }, // prettier-ignore
  },
  'fusil3': {
    mag: { p: [-0.075, -0.093, -0.07], y: [0.971, -0.212, -0.109], n: [0.129, 0.085, 0.988], t: [[0.372, 0.59, -0.716], [0.218, 0.906, -0.364], [0.406, 0.911, -0.079]], d: [[45, 38, 25, -5], [32, 54, 34, 0], [28, 49, 29, 6], [37, 48, 28, 7]] }, // prettier-ignore
    te: { p: [-0.096, 0.133, 0.129], y: [0.503, -0.116, -0.856], n: [0.152, -0.963, 0.22], t: [[0.54, 0.638, -0.549], [0.335, 0.835, -0.437], [0.068, 0.982, -0.178]], d: [[69, 76, 38, -6], [58, 46, 28, -2], [54, 46, 28, 4], [52, 44, 27, 9]] }, // prettier-ignore
    claque: { p: [-0.058, -0.026, -0.002], y: [0.17, 0.395, -0.903], n: [0.979, 0.038, 0.201], t: [[0.051, 0.49, -0.87], [0.102, 0.945, -0.31], [0.111, 0.987, -0.116]], d: [[2, 3, 2, -7], [-5, 3, 2, -1], [2, 4, 3, 5], [2, 4, 3, 10]] }, // prettier-ignore
  },
  'pistolet': {
    mag: { p: [-0.047, -0.105, 0.091], y: [0.787, 0.071, -0.613], n: [-0.193, 0.972, -0.136], t: [[0.397, 0.84, -0.369], [0.501, 0.813, -0.296], [0.296, 0.955, -0.027]], d: [[6, 55, 37, -6], [18, 52, 34, 1], [30, 50, 29, 5], [37, 52, 32, 8]] }, // prettier-ignore
    fond: { t: [[0.445, 0.643, -0.623], [0.392, 0.902, -0.179], [0.344, 0.928, -0.143]], d: [[15, 15, 9, -6], [8, 11, 6, 0], [11, 11, 7, 5], [12, 12, 8, 9]] }, // prettier-ignore
    gliss: { p: [-0.069, 0.101, 0.006], y: [1, 0.012, 0.023], n: [0.008, -0.988, 0.155], t: [[0.606, 0.598, -0.525], [0.515, 0.83, -0.212], [0.347, 0.937, -0.038]], d: [[30, 46, 28, -7], [38, 44, 26, 0], [34, 43, 28, 6], [22, 39, 24, 10]] }, // prettier-ignore
  },
  'pistolet*': {
    mag: { p: [-0.047, -0.105, 0.095], y: [0.79, 0.029, -0.612], n: [-0.181, 0.965, -0.188], t: [[0.465, 0.831, -0.305], [0.541, 0.773, -0.331], [0.322, 0.945, -0.048]], d: [[8, 49, 32, -6], [21, 50, 33, 1], [32, 49, 28, 5], [39, 51, 31, 8]] }, // prettier-ignore
    fond: { t: [[0.484, 0.659, -0.576], [0.413, 0.899, -0.144], [0.347, 0.934, -0.087]], d: [[16, 13, 8, -6], [8, 11, 6, 0], [11, 11, 7, 5], [12, 12, 8, 9]] }, // prettier-ignore
    gliss: { p: [-0.072, 0.1, 0.014], y: [0.998, 0.055, -0.017], n: [0.056, -0.991, 0.124], t: [[0.656, 0.498, -0.567], [0.606, 0.791, -0.087], [0.307, 0.947, 0.095]], d: [[31, 46, 28, -7], [36, 46, 28, 0], [32, 44, 30, 6], [17, 38, 25, 9]] }, // prettier-ignore
  },
  'pistolet2': {
    mag: { p: [-0.046, -0.104, 0.096], y: [0.781, 0.005, -0.624], n: [-0.191, 0.954, -0.232], t: [[0.472, 0.827, -0.307], [0.516, 0.767, -0.381], [0.346, 0.933, -0.099]], d: [[3, 40, 28, -6], [22, 49, 32, 1], [30, 50, 29, 5], [38, 52, 32, 8]] }, // prettier-ignore
    fond: { t: [[0.444, 0.639, -0.628], [0.393, 0.897, -0.201], [0.34, 0.934, -0.108]], d: [[13, 10, 7, -7], [9, 11, 7, 0], [11, 11, 7, 5], [12, 12, 8, 9]] }, // prettier-ignore
    gliss: { p: [-0.071, 0.101, 0.006], y: [1, 0.003, -0.027], n: [0.007, -0.985, 0.175], t: [[0.256, 0.739, -0.623], [0.391, 0.91, -0.141], [0.365, 0.93, -0.037]], d: [[30, 46, 28, -7], [38, 43, 26, 0], [32, 43, 28, 6], [19, 38, 25, 10]] }, // prettier-ignore
  },
  'pistolet3': {
    mag: { p: [-0.047, -0.11, 0.094], y: [0.788, 0.081, -0.611], n: [-0.214, 0.966, -0.148], t: [[0.435, 0.838, -0.33], [0.54, 0.753, -0.375], [0.365, 0.923, -0.125]], d: [[0, 46, 30, -6], [17, 52, 33, 1], [28, 50, 30, 5], [35, 51, 31, 8]] }, // prettier-ignore
    fond: { t: [[0.445, 0.627, -0.639], [0.401, 0.891, -0.215], [0.352, 0.924, -0.145]], d: [[8, 13, 8, -7], [9, 11, 6, 0], [11, 11, 7, 5], [13, 12, 8, 9]] }, // prettier-ignore
    gliss: { p: [-0.071, 0.098, 0.005], y: [1, 0.024, -0.015], n: [0.026, -0.99, 0.14], t: [[0.563, 0.509, -0.651], [0.582, 0.804, -0.12], [0.326, 0.944, 0.039]], d: [[27, 49, 30, -7], [37, 45, 28, 0], [31, 45, 30, 6], [19, 39, 26, 10]] }, // prettier-ignore
  },
  'pistolet4': {
    mag: { p: [-0.051, -0.102, 0.086], y: [0.802, 0.021, -0.597], n: [-0.109, 0.988, -0.112], t: [[0.468, 0.853, -0.231], [0.534, 0.805, -0.257], [0.35, 0.932, -0.096]], d: [[0, 56, 36, -5], [20, 53, 34, 1], [32, 51, 29, 5], [39, 52, 31, 8]] }, // prettier-ignore
    fond: { t: [[0.392, 0.669, -0.631], [0.349, 0.921, -0.173], [0.335, 0.935, -0.118]], d: [[11, 14, 8, -7], [9, 11, 7, 0], [12, 11, 7, 5], [13, 12, 8, 9]] }, // prettier-ignore
    gliss: { p: [-0.075, 0.098, 0.012], y: [0.989, 0.039, -0.142], n: [0.07, -0.971, 0.227], t: [[0.291, 0.73, -0.618], [0.366, 0.92, -0.141], [0.411, 0.911, -0.046]], d: [[32, 45, 28, -7], [35, 46, 29, 0], [27, 43, 29, 6], [18, 33, 17, 9]] }, // prettier-ignore
    bout: { p: [-0.059, 0.113, -0.169], y: [0.969, -0.226, -0.101], n: [-0.188, -0.938, 0.292], t: [[0.342, 0.881, -0.328], [0.386, 0.791, -0.475], [0.734, 0.676, -0.068]], d: [[45, 29, 17, -5], [40, 38, 20, 0], [34, 38, 24, 6], [26, 37, 26, 8]] }, // prettier-ignore
  },
  'pistolet:carpes': {
    mag: { p: [-0.053, -0.126, 0.071], y: [0.711, 0.113, -0.694], n: [0.095, 0.963, 0.254], t: [[0.557, 0.817, -0.148], [0.538, 0.774, -0.333], [0.411, 0.861, -0.3]], d: [[36, 26, 17, -4], [20, 52, 32, 0], [32, 51, 31, 4], [38, 49, 28, 8]] }, // prettier-ignore
    fond: { t: [[0.612, 0.534, -0.584], [0.506, 0.851, -0.139], [0.387, 0.918, -0.087]], d: [[22, 7, 5, -6], [8, 11, 7, 0], [11, 12, 7, 5], [13, 12, 8, 9]] }, // prettier-ignore
  },
  'pistolet:cerisier': {
    mag: { p: [-0.045, -0.107, 0.09], y: [0.791, 0.062, -0.609], n: [-0.218, 0.958, -0.185], t: [[0.517, 0.751, -0.41], [0.428, 0.882, -0.195], [0.359, 0.929, -0.089]], d: [[12, 52, 33, -6], [16, 55, 37, 1], [28, 53, 31, 5], [36, 54, 32, 8]] }, // prettier-ignore
    fond: { t: [[0.499, 0.619, -0.607], [0.424, 0.892, -0.155], [0.352, 0.929, -0.117]], d: [[21, 15, 9, -6], [7, 11, 7, -1], [10, 11, 7, 5], [11, 12, 8, 9]] }, // prettier-ignore
  },
  'pistolet:paf': {
    mag: { p: [-0.06, -0.113, 0.079], y: [0.763, -0.132, -0.633], n: [0.134, 0.99, -0.045], t: [[0.623, 0.755, -0.203], [0.491, 0.817, -0.303], [0.317, 0.945, -0.074]], d: [[15, 47, 31, -6], [10, 50, 32, 0], [22, 52, 34, 5], [28, 49, 29, 9]] }, // prettier-ignore
    fond: { t: [[0.514, 0.656, -0.553], [0.421, 0.898, -0.126], [0.347, 0.934, -0.086]], d: [[22, 13, 8, -6], [18, 18, 10, 0], [21, 18, 11, 5], [23, 19, 12, 9]] }, // prettier-ignore
  },
  'pistolet:vitrail': {
    mag: { p: [-0.051, -0.114, 0.079], y: [0.622, -0.054, -0.781], n: [0.246, 0.961, 0.13], t: [[0.667, 0.73, -0.149], [0.57, 0.742, -0.352], [0.41, 0.84, -0.356]], d: [[39, 31, 20, -4], [25, 50, 31, 0], [34, 52, 32, 5], [41, 52, 32, 8]] }, // prettier-ignore
    fond: { t: [[0.645, 0.479, -0.596], [0.531, 0.836, -0.138], [0.394, 0.914, -0.098]], d: [[28, 10, 6, -5], [8, 12, 8, -1], [10, 12, 8, 5], [12, 13, 8, 9]] }, // prettier-ignore
  },
  'pompe': {
    cart: { p: [-0.085, -0.064, 0.024], y: [0.917, -0.02, -0.398], n: [0.184, 0.908, 0.376], t: [[0.389, 0.72, -0.575], [0.39, 0.894, -0.221], [0.358, 0.904, -0.232]], d: [[68, 43, 24, -3], [41, 29, 17, -2], [43, 33, 21, 4], [44, 34, 22, 8]] }, // prettier-ignore
  },
  'pompe2': {
    cart: { p: [-0.111, 0.059, -0.003], y: [0.832, -0.089, -0.547], n: [0.009, -0.985, 0.174], t: [[0.322, 0.725, -0.609], [0.303, 0.918, -0.256], [0.046, 0.979, -0.198]], d: [[55, 43, 24, -5], [45, 44, 23, 1], [30, 36, 22, 4], [31, 37, 23, 9]] }, // prettier-ignore
  },
  // </calcul>
};
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  sm = (t) => ((t = cl(t)), t * t * (3 - 2 * t)),
  part = (u, a, b) => cl((u - a) / (b - a)),
  AXE = V(0, -0.012, -0.03), // l'arme roule autour du doigt dans le pontet (legendes.js, tourne)
  SAISIES = {};
// une finition qui a son propre modèle peut avoir ses prises ; sinon celles du modèle peint, puis de l'arme d'origine
export function saisies(cle) {
  if (SAISIES[cle]) return SAISIES[cle];
  const o = {};
  for (const c of [cle.replace(/[\d+:*].*/, ''), cle.split(/[+:*]/)[0], cle.split('+')[0], cle])
    for (const [k, q] of Object.entries(CALCUL[c] || {})) o[k] = { ...(q.p && { p: V(...q.p), y: V(...q.y), n: V(...q.n) }), main: posture(q.t, q.d, false) };
  return (SAISIES[cle] = o);
}
const _e = new THREE.Euler();
/* Pose la main sur ce qu'elle tient. rl : le geste à l'instant u ; geste(u) : le même à un autre instant.
   rl.tenu : une prise par entrée, { s : nom de la saisie, a, b : quand elle commence et finit, da, db : le temps d'arriver et de partir,
   q : 'mag2' si c'est l'autre chargeur, en(u), droit(u) : où est la pièce et comment elle est tournée si ce n'est pas le chargeur, fond : instant où il est en place }.
   Le chargeur, lui, suit le chemin du geste : c'est la main qui s'ajuste à lui, jamais l'inverse. */
export function accroche(rl, u, d, geste) {
  if (!rl?.tenu) return rl;
  const S = saisies(d.cle),
    maison = V(0, ...d.mag0),
    // l'arme couchée sur le côté emporte ce qui est posé dessus
    rouler = (a) => new THREE.Quaternion().setFromEuler(_e.set(0, 0, a)),
    suit = (v, q) => v.sub(AXE).applyQuaternion(q).add(AXE),
    pose = (nom, mr, a) => {
      if (!rl[nom] || !a) return;
      const q = rouler(a);
      rl[nom] = suit(rl[nom].clone(), q);
      q.multiply(new THREE.Quaternion().setFromEuler(_e.set(...(rl[mr] || [0, 0, 0]))));
      rl[mr] = [_e.setFromQuaternion(q).x, _e.y, _e.z];
    },
    M0 = d.magB ? V(...d.magB).add(maison).add(V(-0.056, -0.018, 0)) : null,
    ici = rl.p.clone();
  let fort = 0;
  for (const h of rl.tenu) {
    const G = S[h.s];
    if (!G) continue;
    const da = h.da ?? 0.075,
      db = h.db ?? 0.075,
      w = sm(part(u, h.a - da, h.a)) * (1 - sm(part(u, h.b, h.b + db)));
    if (w < 0.001) continue;
    const ac = cl(u, h.a + 1e-3, h.b - 1e-3),
      R = ac === u ? rl : geste(ac),
      nom = h.q || 'mag',
      chemin = ac === u ? V() : ici.clone().sub(R.p), // avant et après, la main suit son propre chemin
      M = h.en ? h.en(ac) : R[nom] ? R[nom].clone() : R.p.clone().sub(M0).add(maison),
      mr = h.en ? h.droit?.(ac) : R[nom === 'mag' ? 'mr' : 'mr2'],
      q = rouler(rl.suit ? 0 : rl.roule || 0),
      r = new THREE.Quaternion().setFromEuler(_e.set(...((h.en || R[nom]) && mr ? mr : [0, 0, 0]))),
      cible = suit(M.add(G.p.clone().applyQuaternion(r)).add(chemin), q);
    q.multiply(r);
    rl.p = rl.p.clone().lerp(cible, w);
    const y = G.y.clone().applyQuaternion(q),
      n = G.n.clone().applyQuaternion(q);
    if (w > fort) {
      fort = w;
      rl.prise = [y, n, u < h.a ? sm(part(u, h.a - 1.5 * da, h.a - 0.25 * da)) : w]; // la main se tourne un peu avant d'arriver
      // les doigts s'ouvrent avant de prendre, se ferment dessus, et lâchent
      const F = S.fond && h.s === 'mag' ? S.fond.main : null,
        bas = F ? (u >= (h.fond ?? 9) ? 1 : 1 - sm(part(M_(R, nom, maison), 0.02, 0.085))) : 0;
      rl.dg = u < h.a ? ['ouverte', F && bas > 0.5 ? F : G.main, sm(part(u, h.a - 0.05, h.a - 0.005))] : u <= h.b ? [G.main, F || G.main, bas] : [F && bas > 0.5 ? F : G.main, 'ouverte', sm(part(u, h.b, h.b + 0.05))];
    }
  }
  // le chargeur tenu roule avec l'arme ; celui qu'elle a lâché garde l'inclinaison qu'il avait à cet instant
  if (!rl.suit && !rl.tour) {
    const lache = rl.jet != null && u > rl.jet && !rl.tenu.some((h) => u > h.a && u < h.b && h.s === 'mag' && !h.q);
    pose('mag', 'mr', lache ? geste(rl.jet).roule || 0 : rl.roule || 0);
    pose('mag2', 'mr2', rl.roule || 0);
  }
  rl.serre = fort;
  return rl;
}
// distance du chargeur à sa place, 0 s'il y est
const M_ = (R, nom, maison) => (R[nom] ? R[nom].distanceTo(maison) : 0);
