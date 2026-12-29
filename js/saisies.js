/* Ce que la main gauche saisit pendant une recharge : chargeur, cartouche, glissière, levier. Une prise par pièce, dans le repère de la
   pièce (même écriture que prises.js : p, le poignet ; y, les doigts ; n, la paume ; t, le pouce ; d, les plis des quatre doigts).
     mag    le chargeur tenu ; fond : les doigts qui s'ouvrent quand il est en place (même poignet, la paume reste dessous)
     cart   la cartouche, ou les deux paires du Benelli
     gliss  la glissière prise par-dessus ; bout : son avant, pour regarder dans la chambre
     levier le levier d'armement, à gauche ; te : la poignée en T ; claque : la main à plat sur l'arrêtoir
   Ces nombres sont calculés : sur la vraie peau de la main, chaque doigt qui tient est à environ 3 mm ou moins de la pièce, et n'entre pas de plus d'environ 2 mm dans l'arme. */
import * as THREE from 'three';
import { posture } from './mains.js';
const CALCUL = {
  // <calcul>
  'fusil': {
    mag: { p: [-0.051, -0.102, -0.082], y: [0.93, 0.224, 0.29], n: [-0.278, -0.086, 0.957], t: [[0.524, 0.738, -0.424], [0.689, 0.531, -0.493], [0.588, 0.774, -0.236]], d: [[25, 36, 23, -8], [37, 37, 21, -1], [40, 36, 19, 4], [39, 34, 20, 9]] }, // prettier-ignore
    levier: { p: [-0.077, -0.04, -0.034], y: [-0.085, 0.941, -0.327], n: [0.957, -0.014, -0.288], t: [[0.184, 0.865, -0.467], [0.335, 0.926, -0.172], [0.341, 0.892, -0.296]], d: [[30, 23, 17, -5], [26, 36, 24, -2], [27, 36, 21, 4], [29, 37, 23, 9]] }, // prettier-ignore
  },
  'fusil*': {
    mag: { p: [-0.058, -0.097, -0.081], y: [0.969, 0.142, 0.203], n: [-0.209, 0.025, 0.978], t: [[0.541, 0.778, -0.32], [0.769, 0.517, -0.376], [0.443, 0.881, -0.168]], d: [[36, 40, 26, -7], [33, 51, 28, -1], [34, 49, 26, 6], [29, 45, 25, 9]] }, // prettier-ignore
    levier: { p: [-0.076, -0.041, -0.03], y: [-0.123, 0.942, -0.311], n: [0.903, -0.024, -0.429], t: [[0.171, 0.877, -0.45], [0.262, 0.92, -0.292], [0.263, 0.944, -0.198]], d: [[25, 29, 23, -6], [28, 33, 21, -1], [31, 35, 22, 4], [32, 36, 23, 9]] }, // prettier-ignore
  },
  'fusil2': {
    mag: { p: [-0.048, -0.089, -0.079], y: [0.938, 0.094, 0.335], n: [-0.321, -0.141, 0.937], t: [[0.496, 0.669, -0.554], [0.782, 0.473, -0.405], [0.608, 0.772, -0.184]], d: [[28, 43, 24, -8], [42, 36, 21, -1], [43, 36, 19, 5], [44, 37, 23, 10]] }, // prettier-ignore
    te: { p: [-0.099, 0.123, 0.154], y: [0.375, -0.166, -0.912], n: [0.181, -0.952, 0.247], t: [[0.356, 0.775, -0.522], [0.281, 0.928, -0.246], [0.213, 0.94, -0.268]], d: [[40, 64, 41, -4], [33, 56, 38, 0], [34, 50, 30, 6], [34, 48, 29, 9]] }, // prettier-ignore
    claque: { p: [-0.048, 0.03, 0.054], y: [0.137, 0.471, -0.871], n: [0.978, 0.074, 0.194], t: [[0.475, 0.606, -0.639], [0.418, 0.879, -0.231], [0.311, 0.945, -0.099]], d: [[17, 7, 4, -6], [-3, 9, 7, -1], [-4, 7, 5, 5], [-4, 6, 3, 9]] }, // prettier-ignore
  },
  'fusil3': {
    mag: { p: [-0.067, -0.094, -0.077], y: [0.98, -0.153, 0.126], n: [-0.1, 0.17, 0.98], t: [[0.216, 0.796, -0.566], [0.301, 0.682, -0.667], [0.425, 0.904, -0.056]], d: [[43, 33, 21, -6], [39, 42, 26, 0], [32, 40, 25, 6], [32, 38, 22, 10]] }, // prettier-ignore
    te: { p: [-0.099, 0.125, 0.154], y: [0.387, -0.173, -0.906], n: [0.155, -0.956, 0.249], t: [[0.42, 0.785, -0.456], [0.304, 0.896, -0.325], [0.438, 0.81, -0.39]], d: [[38, 64, 41, -4], [32, 56, 38, 0], [33, 50, 30, 5], [33, 48, 28, 9]] }, // prettier-ignore
    claque: { p: [-0.046, 0.033, 0.021], y: [0.119, 0.197, -0.973], n: [0.979, 0.142, 0.148], t: [[0.195, 0.408, -0.892], [0.446, 0.86, -0.249], [0.362, 0.929, -0.077]], d: [[14, 3, 2, -6], [-4, 6, 4, -1], [-5, 5, 3, 5], [-4, 6, 5, 10]] }, // prettier-ignore
  },
  'pistolet': {
    mag: { p: [-0.047, -0.108, 0.065], y: [0.792, -0.016, -0.611], n: [0.212, 0.945, 0.249], t: [[0.533, 0.759, -0.373], [0.508, 0.683, -0.526], [0.381, 0.924, -0.02]], d: [[27, 56, 32, -6], [49, 44, 26, 0], [58, 47, 30, 4], [62, 46, 28, 8]] }, // prettier-ignore
    fond: { t: [[0.639, 0.334, -0.693], [0.565, 0.793, -0.227], [0.4, 0.906, -0.136]], d: [[16, 6, 4, -6], [2, 10, 6, 0], [5, 11, 7, 5], [6, 11, 8, 10]] }, // prettier-ignore
    gliss: { p: [-0.066, 0.102, 0.019], y: [0.99, -0.083, -0.11], n: [-0.084, -0.996, -0.006], t: [[0.48, 0.748, -0.458], [0.434, 0.857, -0.279], [0.361, 0.921, -0.145]], d: [[38, 37, 23, -7], [38, 43, 26, 0], [34, 39, 25, 6], [26, 34, 22, 9]] }, // prettier-ignore
  },
  'pistolet*': {
    mag: { p: [-0.038, -0.083, 0.085], y: [0.552, -0.369, -0.747], n: [0.367, 0.913, -0.18], t: [[0.815, 0.567, -0.117], [0.535, 0.606, -0.589], [0.37, 0.887, -0.277]], d: [[43, 49, 29, -6], [38, 61, 35, 0], [45, 64, 40, 5], [54, 65, 39, 8]] }, // prettier-ignore
    fond: { t: [[0.286, 0.606, -0.743], [0.276, 0.958, -0.075], [0.371, 0.926, -0.075]], d: [[26, 9, 6, -5], [5, 11, 6, -1], [7, 11, 7, 5], [8, 11, 8, 10]] }, // prettier-ignore
    gliss: { p: [-0.072, 0.097, 0.046], y: [0.886, -0.048, -0.46], n: [-0.047, -0.999, 0.012], t: [[0.488, 0.698, -0.525], [0.44, 0.821, -0.363], [0.395, 0.918, -0.033]], d: [[33, 40, 25, -6], [22, 48, 30, 0], [15, 42, 27, 5], [46, 46, 27, 11]] }, // prettier-ignore
  },
  'pistolet2': {
    mag: { p: [-0.046, -0.102, 0.08], y: [0.641, 0.043, -0.767], n: [0.169, 0.966, 0.196], t: [[0.546, 0.838, -0.008], [0.489, 0.728, -0.48], [0.304, 0.875, -0.377]], d: [[29, 35, 21, -5], [22, 51, 31, 0], [36, 54, 32, 4], [44, 56, 34, 7]] }, // prettier-ignore
    fond: { t: [[0.572, 0.654, -0.496], [0.461, 0.883, -0.089], [0.347, 0.936, -0.068]], d: [[12, 3, 3, -7], [7, 10, 6, 0], [9, 11, 7, 5], [11, 11, 8, 9]] }, // prettier-ignore
    gliss: { p: [-0.066, 0.102, 0.018], y: [0.989, -0.09, -0.121], n: [-0.091, -0.996, -0.001], t: [[0.47, 0.732, -0.494], [0.425, 0.857, -0.292], [0.352, 0.931, -0.095]], d: [[40, 36, 23, -6], [38, 44, 27, 0], [33, 40, 26, 6], [26, 35, 22, 9]] }, // prettier-ignore
  },
  'pistolet3': {
    mag: { p: [-0.038, -0.09, 0.087], y: [0.745, -0.202, -0.636], n: [0.081, 0.973, -0.214], t: [[0.66, 0.704, -0.262], [0.618, 0.7, -0.357], [0.367, 0.929, -0.049]], d: [[16, 61, 38, -6], [34, 56, 35, 1], [47, 58, 34, 4], [55, 61, 37, 8]] }, // prettier-ignore
    fond: { t: [[0.388, 0.598, -0.701], [0.38, 0.91, -0.166], [0.355, 0.931, -0.084]], d: [[21, 9, 6, -6], [5, 11, 6, -1], [7, 11, 7, 5], [8, 11, 8, 10]] }, // prettier-ignore
    gliss: { p: [-0.074, 0.098, 0.035], y: [0.889, -0.059, -0.454], n: [-0.026, -0.997, 0.078], t: [[0.57, 0.608, -0.553], [0.488, 0.776, -0.399], [0.298, 0.953, -0.058]], d: [[36, 36, 23, -6], [24, 44, 29, -1], [15, 34, 22, 3], [44, 46, 31, 10]] }, // prettier-ignore
  },
  'pistolet4': {
    mag: { p: [-0.039, -0.089, 0.094], y: [0.729, -0.032, -0.684], n: [-0.301, 0.882, -0.362], t: [[0.451, 0.892, 0.008], [0.622, 0.771, -0.136], [0.494, 0.864, -0.093]], d: [[1, 60, 36, -6], [27, 46, 29, 1], [33, 42, 22, 5], [41, 42, 25, 7]] }, // prettier-ignore
    fond: { t: [[0.41, 0.713, -0.569], [0.338, 0.938, -0.078], [0.344, 0.934, -0.091]], d: [[19, 17, 11, -6], [7, 11, 6, 0], [10, 11, 7, 5], [11, 12, 8, 9]] }, // prettier-ignore
    gliss: { p: [-0.081, 0.084, 0.052], y: [0.799, 0.17, -0.576], n: [0.172, -0.984, -0.052], t: [[0.447, 0.721, -0.529], [0.425, 0.842, -0.333], [0.38, 0.923, -0.054]], d: [[22, 48, 29, -6], [18, 36, 24, 1], [18, 28, 15, 4], [31, 38, 28, 10]] }, // prettier-ignore
    bout: { p: [-0.06, 0.107, -0.148], y: [0.953, -0.255, -0.163], n: [-0.252, -0.967, 0.037], t: [[0.679, 0.527, -0.51], [0.766, 0.231, -0.6], [0.658, 0.747, -0.09]], d: [[38, 35, 21, -6], [32, 46, 25, 0], [29, 42, 25, 6], [28, 40, 26, 9]] }, // prettier-ignore
  },
  'pistolet:carpes': {
    mag: { p: [-0.046, -0.11, 0.094], y: [0.729, -0.093, -0.678], n: [0.026, 0.994, -0.108], t: [[0.629, 0.777, -0.02], [0.5, 0.766, -0.405], [0.393, 0.905, -0.159]], d: [[26, 35, 22, -6], [28, 44, 26, 1], [38, 46, 28, 5], [46, 48, 28, 8]] }, // prettier-ignore
    fond: { t: [[0.459, 0.665, -0.589], [0.397, 0.908, -0.132], [0.347, 0.932, -0.109]], d: [[31, 14, 9, -5], [5, 11, 6, -1], [7, 11, 7, 5], [8, 11, 8, 10]] }, // prettier-ignore
  },
  'pistolet:cerisier': {
    mag: { p: [-0.036, -0.119, 0.06], y: [0.738, 0.216, -0.639], n: [0.035, 0.934, 0.356], t: [[0.505, 0.78, -0.37], [0.431, 0.81, -0.397], [0.357, 0.931, -0.077]], d: [[34, 36, 16, -7], [40, 46, 26, 1], [52, 50, 30, 4], [56, 51, 31, 8]] }, // prettier-ignore
    fond: { t: [[0.576, 0.517, -0.633], [0.486, 0.856, -0.177], [0.366, 0.917, -0.158]], d: [[5, 6, 4, -7], [6, 10, 6, 0], [7, 11, 7, 6], [8, 11, 8, 10]] }, // prettier-ignore
  },
  'pistolet:paf': {
    mag: { p: [-0.033, -0.105, 0.094], y: [0.752, -0.038, -0.658], n: [-0.241, 0.913, -0.328], t: [[0.612, 0.734, -0.295], [0.529, 0.797, -0.291], [0.259, 0.966, 0.023]], d: [[16, 46, 30, -7], [23, 50, 31, 1], [36, 52, 31, 4], [44, 55, 34, 8]] }, // prettier-ignore
    fond: { t: [[0.483, 0.608, -0.63], [0.428, 0.884, -0.185], [0.35, 0.931, -0.102]], d: [[25, 16, 10, -5], [6, 11, 6, -1], [9, 11, 7, 5], [9, 12, 8, 9]] }, // prettier-ignore
  },
  'pistolet:vitrail': {
    mag: { p: [-0.049, -0.105, 0.085], y: [0.727, -0.125, -0.675], n: [0.158, 0.987, -0.013], t: [[0.548, 0.825, -0.138], [0.521, 0.707, -0.479], [0.378, 0.886, -0.269]], d: [[24, 46, 28, -6], [29, 52, 31, 1], [39, 53, 32, 5], [46, 53, 31, 7]] }, // prettier-ignore
    fond: { t: [[0.34, 0.691, -0.638], [0.295, 0.952, -0.078], [0.303, 0.95, -0.08]], d: [[27, 12, 7, -5], [6, 11, 6, -1], [9, 11, 7, 5], [10, 11, 8, 9]] }, // prettier-ignore
  },
  'pompe': {
    cart: { p: [-0.078, -0.045, 0.025], y: [0.916, -0.045, -0.399], n: [0.179, 0.935, 0.305], t: [[0.383, 0.809, -0.446], [0.329, 0.937, -0.122], [0.378, 0.894, -0.238]], d: [[22, 37, 27, -6], [27, 49, 34, 0], [34, 48, 28, 5], [36, 46, 28, 9]] }, // prettier-ignore
  },
  'pompe2': {
    cart: { p: [-0.068, 0.056, -0.003], y: [0.716, -0.14, -0.684], n: [-0.245, -0.968, -0.058], t: [[0.848, 0.507, 0.153], [0.179, 0.983, -0.027], [0.291, 0.952, -0.098]], d: [[8, 34, 24, -5], [26, 42, 33, 0], [31, 45, 31, 4], [32, 44, 26, 9]] }, // prettier-ignore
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
