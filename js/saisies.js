/* Ce que la main gauche saisit pendant une recharge : chargeur, cartouche, glissière, levier. Une prise par pièce, dans le repère de la
   pièce (même écriture que prises.js : p, le poignet ; y, les doigts ; n, la paume ; t, le pouce ; d, les plis des quatre doigts).
     mag    le chargeur tenu ; fond : les doigts qui s'ouvrent quand il est en place (même poignet, la paume reste dessous)
     cart   la cartouche, ou les deux paires du Benelli
     gliss  la glissière prise par-dessus ; bout : son avant, pour regarder dans la chambre
     garde  la main posée sur l'arme, avant et après : en renfort du pistolet (appui), ou la prise du garde-main (prises.js)
     levier le levier d'armement, à gauche ; te : la poignée en T ; claque : la main à plat sur l'arrêtoir
   Ces nombres sont calculés : sur la vraie peau de la main, chaque doigt qui tient est à environ 3 mm ou moins de la pièce, et n'entre pas de plus d'environ 2 mm dans l'arme. */
import * as THREE from 'three';
import { posture } from './mains.js';
import { prises } from './prises.js';
const CALCUL = {
  // <calcul>
  'fusil': {
    mag: { p: [-0.046, -0.128, -0.082], y: [0.927, 0.24, 0.287], n: [-0.316, 0.093, 0.944], t: [[0.618, 0.674, -0.404], [0.737, 0.519, -0.433], [0.599, 0.774, -0.205]], d: [[30, 35, 20, -7], [39, 37, 19, 0], [41, 37, 20, 5], [44, 38, 23, 9]] }, // prettier-ignore
    levier: { p: [-0.086, -0.035, -0.025], y: [-0.083, 0.92, -0.382], n: [0.879, -0.113, -0.463], t: [[0.171, 0.846, -0.505], [0.247, 0.937, -0.247], [0.281, 0.938, -0.2]], d: [[32, 21, 18, -6], [26, 46, 25, -2], [28, 43, 26, 5], [30, 42, 26, 9]] }, // prettier-ignore
  },
  'fusil*': {
    mag: { p: [-0.054, -0.112, -0.075], y: [0.94, 0.328, 0.1], n: [-0.127, 0.062, 0.99], t: [[0.56, 0.788, -0.255], [0.682, 0.604, -0.412], [0.522, 0.834, -0.178]], d: [[28, 35, 26, -7], [40, 46, 29, -1], [43, 45, 22, 5], [41, 44, 25, 10]] }, // prettier-ignore
    levier: { p: [-0.079, -0.042, -0.03], y: [-0.097, 0.948, -0.302], n: [0.891, -0.053, -0.451], t: [[0.24, 0.922, -0.302], [0.401, 0.811, -0.426], [0.45, 0.876, -0.173]], d: [[25, 22, 16, -5], [24, 37, 26, 0], [28, 38, 25, 4], [29, 38, 24, 10]] }, // prettier-ignore
  },
  'fusil2': {
    mag: { p: [-0.065, -0.109, -0.066], y: [0.985, 0.164, 0.054], n: [-0.091, 0.226, 0.97], t: [[0.274, 0.877, -0.394], [0.304, 0.565, -0.767], [0.276, 0.956, -0.101]], d: [[35, 31, 20, -7], [35, 46, 27, -1], [38, 42, 26, 6], [37, 37, 20, 8]] }, // prettier-ignore
    te: { p: [-0.101, 0.13, 0.152], y: [0.393, -0.084, -0.916], n: [0.172, -0.972, 0.162], t: [[0.488, 0.736, -0.47], [0.424, 0.849, -0.315], [0.247, 0.925, -0.29]], d: [[47, 59, 35, -6], [42, 45, 26, 0], [39, 44, 26, 6], [39, 43, 26, 10]] }, // prettier-ignore
    claque: { p: [-0.049, 0.023, 0.05], y: [0.133, 0.497, -0.858], n: [0.977, 0.08, 0.198], t: [[0.413, 0.64, -0.648], [0.396, 0.902, -0.173], [0.34, 0.938, -0.07]], d: [[14, 10, 7, -6], [-3, 9, 8, -1], [-5, 7, 5, 5], [-4, 6, 4, 9]] }, // prettier-ignore
  },
  'fusil3': {
    mag: { p: [-0.064, -0.102, -0.081], y: [0.956, -0.197, 0.217], n: [-0.153, 0.294, 0.944], t: [[0.376, 0.72, -0.584], [0.347, 0.614, -0.709], [0.359, 0.931, -0.063]], d: [[42, 34, 22, -5], [34, 46, 26, 1], [29, 40, 24, 6], [32, 38, 22, 9]] }, // prettier-ignore
    te: { p: [-0.1, 0.126, 0.16], y: [0.428, -0.001, -0.904], n: [0.044, -0.999, 0.022], t: [[0.378, 0.794, -0.477], [0.334, 0.897, -0.291], [0.246, 0.936, -0.251]], d: [[48, 55, 34, -2], [35, 48, 28, -2], [35, 44, 27, 5], [36, 42, 27, 9]] }, // prettier-ignore
    claque: { p: [-0.048, 0.023, 0.057], y: [0.125, 0.505, -0.854], n: [0.976, 0.09, 0.196], t: [[0.463, 0.656, -0.596], [0.409, 0.905, -0.114], [0.347, 0.933, -0.098]], d: [[13, 12, 7, -7], [-2, 7, 5, -1], [-3, 6, 5, 5], [-3, 5, 3, 9]] }, // prettier-ignore
  },
  'pistolet': {
    mag: { p: [-0.026, -0.122, 0.061], y: [0.69, 0.307, -0.655], n: [-0.101, 0.937, 0.333], t: [[0.895, 0.445, 0.026], [0.802, 0.597, -0.016], [0.555, 0.832, 0.012]], d: [[34, 36, 18, -7], [39, 42, 22, 1], [56, 44, 24, 3], [64, 46, 28, 8]] }, // prettier-ignore
    fond: { t: [[0.588, 0.557, -0.586], [0.495, 0.86, -0.126], [0.376, 0.921, -0.105]], d: [[2, 7, 5, -7], [4, 10, 6, 0], [6, 10, 7, 6], [8, 11, 8, 10]] }, // prettier-ignore
    gliss: { p: [-0.065, 0.101, 0.02], y: [0.99, -0.062, -0.128], n: [-0.062, -0.998, 0.001], t: [[0.469, 0.743, -0.478], [0.455, 0.851, -0.263], [0.364, 0.92, -0.145]], d: [[42, 36, 22, -7], [40, 43, 26, 0], [36, 39, 25, 6], [26, 34, 22, 9]] }, // prettier-ignore
    appui: { p: [-0.063, -0.094, 0.042], y: [0.156, -0.218, -0.963], n: [0.957, 0.276, 0.092], t: [[-0.294, 0.588, -0.753], [0.414, 0.841, -0.348], [0.381, 0.924, -0.013]], d: [[20, 33, 20, -6], [40, 28, 19, 0], [44, 28, 16, 6], [49, 29, 17, 8]] }, // prettier-ignore
  },
  'pistolet*': {
    mag: { p: [-0.046, -0.119, 0.047], y: [0.655, 0.27, -0.706], n: [0.242, 0.81, 0.535], t: [[0.718, 0.695, 0.02], [0.51, 0.703, -0.495], [0.376, 0.904, -0.203]], d: [[42, 20, 12, -5], [37, 43, 20, 2], [46, 52, 33, 5], [51, 52, 32, 8]] }, // prettier-ignore
    fond: { t: [[0.744, 0.448, -0.495], [0.62, 0.78, -0.081], [0.359, 0.925, -0.126]], d: [[10, 8, 5, -7], [8, 11, 6, 0], [11, 11, 7, 5], [12, 12, 8, 9]] }, // prettier-ignore
    gliss: { p: [-0.065, 0.104, 0.025], y: [0.983, -0.081, -0.166], n: [-0.097, -0.991, -0.09], t: [[0.503, 0.637, -0.584], [0.383, 0.869, -0.313], [0.358, 0.929, -0.097]], d: [[39, 39, 24, -7], [39, 42, 26, 0], [33, 39, 26, 6], [22, 32, 21, 9]] }, // prettier-ignore
    appui: { p: [-0.069, -0.082, 0.047], y: [0.261, -0.288, -0.921], n: [0.929, 0.334, 0.159], t: [[0.157, 0.39, -0.907], [0.294, 0.879, -0.376], [0.348, 0.937, -0.033]], d: [[28, 31, 18, -7], [38, 29, 19, 0], [41, 29, 19, 5], [42, 26, 16, 9]] }, // prettier-ignore
  },
  'pistolet2': {
    mag: { p: [-0.044, -0.083, 0.093], y: [0.731, -0.224, -0.644], n: [-0.131, 0.881, -0.455], t: [[0.477, 0.879, 0.002], [0.663, 0.735, -0.143], [0.396, 0.915, -0.078]], d: [[12, 45, 30, -6], [17, 56, 38, 1], [29, 54, 32, 5], [38, 55, 33, 8]] }, // prettier-ignore
    fond: { t: [[0.417, 0.709, -0.569], [0.358, 0.929, -0.096], [0.346, 0.932, -0.105]], d: [[24, 14, 9, -6], [7, 11, 6, -1], [10, 11, 7, 5], [11, 12, 8, 9]] }, // prettier-ignore
    gliss: { p: [-0.065, 0.101, 0.025], y: [0.981, -0.059, -0.183], n: [-0.069, -0.996, -0.049], t: [[0.446, 0.729, -0.52], [0.372, 0.878, -0.303], [0.349, 0.935, -0.062]], d: [[42, 36, 23, -7], [40, 42, 26, 0], [34, 39, 25, 6], [25, 33, 22, 9]] }, // prettier-ignore
    appui: { p: [-0.065, -0.073, 0.03], y: [0.171, -0.265, -0.949], n: [0.961, 0.257, 0.102], t: [[0.323, 0.816, -0.479], [0.277, 0.894, -0.354], [0.39, 0.912, -0.127]], d: [[35, 29, 18, -7], [37, 31, 20, 0], [43, 31, 20, 5], [45, 30, 17, 9]] }, // prettier-ignore
  },
  'pistolet3': {
    mag: { p: [-0.048, -0.079, 0.095], y: [0.661, -0.319, -0.679], n: [0.076, 0.929, -0.363], t: [[0.583, 0.804, 0.116], [0.576, 0.747, -0.332], [0.471, 0.873, -0.128]], d: [[12, 51, 33, -6], [15, 51, 33, 0], [23, 52, 33, 6], [33, 56, 34, 7]] }, // prettier-ignore
    fond: { t: [[0.422, 0.733, -0.533], [0.361, 0.929, -0.084], [0.35, 0.93, -0.113]], d: [[22, 14, 9, -6], [14, 20, 13, 0], [16, 19, 12, 5], [17, 18, 11, 9]] }, // prettier-ignore
    gliss: { p: [-0.067, 0.102, 0.021], y: [0.99, -0.096, -0.102], n: [-0.095, -0.995, 0.016], t: [[0.485, 0.749, -0.451], [0.496, 0.829, -0.259], [0.417, 0.891, -0.181]], d: [[37, 37, 24, -7], [37, 43, 25, 0], [33, 41, 26, 6], [23, 36, 23, 9]] }, // prettier-ignore
    appui: { p: [-0.066, -0.07, 0.024], y: [0.192, -0.265, -0.945], n: [0.95, 0.292, 0.111], t: [[0.331, 0.713, -0.618], [0.356, 0.862, -0.36], [0.304, 0.945, -0.12]], d: [[24, 32, 20, -7], [33, 26, 18, 1], [42, 28, 18, 5], [47, 27, 16, 9]] }, // prettier-ignore
  },
  'pistolet4': {
    mag: { p: [-0.043, -0.077, 0.099], y: [0.727, -0.229, -0.648], n: [-0.18, 0.846, -0.501], t: [[0.343, 0.937, -0.067], [0.39, 0.781, -0.487], [0.361, 0.905, -0.225]], d: [[12, 44, 27, -6], [20, 51, 35, 1], [30, 50, 28, 5], [38, 51, 30, 7]] }, // prettier-ignore
    fond: { t: [[0.428, 0.722, -0.543], [0.364, 0.926, -0.095], [0.349, 0.93, -0.112]], d: [[23, 14, 9, -6], [7, 11, 6, -1], [10, 11, 7, 5], [11, 12, 8, 9]] }, // prettier-ignore
    gliss: { p: [-0.08, 0.088, 0.056], y: [0.793, 0.133, -0.595], n: [0.126, -0.991, -0.054], t: [[0.319, 0.773, -0.548], [0.498, 0.753, -0.431], [0.37, 0.929, 0.023]], d: [[21, 46, 28, -7], [16, 37, 23, 2], [13, 32, 21, 6], [24, 40, 30, 11]] }, // prettier-ignore
    bout: { p: [-0.067, 0.104, -0.156], y: [0.98, -0.192, -0.041], n: [-0.191, -0.981, 0.036], t: [[0.454, 0.333, -0.827], [0.516, 0.768, -0.379], [0.328, 0.944, 0.034]], d: [[32, 34, 21, -7], [34, 40, 23, 0], [29, 39, 26, 6], [26, 38, 24, 10]] }, // prettier-ignore
    appui: { p: [-0.063, -0.035, -0.01], y: [0.072, -0.151, -0.986], n: [0.986, 0.161, 0.047], t: [[0.34, 0.636, -0.693], [0.234, 0.954, -0.189], [0.14, 0.987, -0.082]], d: [[34, 21, 14, -5], [30, 31, 19, 1], [43, 32, 20, 4], [48, 31, 19, 8]] }, // prettier-ignore
  },
  'pistolet:carpes': {
    mag: { p: [-0.047, -0.111, 0.091], y: [0.76, -0.077, -0.645], n: [0.011, 0.994, -0.105], t: [[0.628, 0.776, -0.064], [0.516, 0.753, -0.408], [0.402, 0.899, -0.176]], d: [[25, 38, 26, -6], [27, 47, 28, 0], [38, 48, 29, 4], [45, 49, 30, 8]] }, // prettier-ignore
    fond: { t: [[0.464, 0.652, -0.6], [0.403, 0.903, -0.149], [0.349, 0.931, -0.109]], d: [[29, 14, 8, -5], [6, 11, 6, -1], [7, 11, 7, 5], [8, 11, 8, 10]] }, // prettier-ignore
  },
  'pistolet:cerisier': {
    mag: { p: [-0.04, -0.115, 0.067], y: [0.403, 0.248, -0.881], n: [0.411, 0.811, 0.416], t: [[0.654, 0.755, -0.052], [0.433, 0.804, -0.407], [0.425, 0.893, -0.144]], d: [[37, 19, 10, -5], [30, 41, 16, 1], [33, 48, 30, 4], [37, 50, 33, 8]] }, // prettier-ignore
    fond: { t: [[0.625, 0.622, -0.472], [0.495, 0.864, -0.093], [0.35, 0.931, -0.1]], d: [[-3, 7, 5, -7], [1, 7, 5, 0], [6, 9, 6, 5], [8, 10, 7, 9]] }, // prettier-ignore
  },
  'pistolet:paf': {
    mag: { p: [-0.036, -0.104, 0.089], y: [0.778, -0.108, -0.619], n: [-0.132, 0.935, -0.328], t: [[0.624, 0.693, -0.361], [0.397, 0.853, -0.338], [0.381, 0.908, 0.171]], d: [[19, 46, 30, -6], [26, 50, 32, 2], [41, 52, 32, 4], [49, 53, 32, 8]] }, // prettier-ignore
    fond: { t: [[0.496, 0.586, -0.641], [0.439, 0.879, -0.186], [0.352, 0.931, -0.099]], d: [[28, 18, 11, -5], [4, 10, 6, -1], [6, 11, 7, 5], [7, 11, 8, 10]] }, // prettier-ignore
  },
  'pistolet:vitrail': {
    mag: { p: [-0.044, -0.116, 0.075], y: [0.774, 0.108, -0.624], n: [-0.04, 0.992, 0.122], t: [[0.483, 0.851, -0.206], [0.515, 0.747, -0.421], [0.341, 0.88, -0.332]], d: [[27, 44, 28, -6], [35, 42, 26, 1], [45, 44, 28, 4], [50, 45, 27, 8]] }, // prettier-ignore
    fond: { t: [[0.632, 0.587, -0.507], [0.539, 0.835, -0.112], [0.366, 0.922, -0.127]], d: [[14, 6, 4, -6], [8, 11, 6, 0], [10, 11, 7, 5], [10, 12, 8, 10]] }, // prettier-ignore
  },
  'pompe': {
    cart: { p: [-0.074, -0.043, 0.029], y: [0.864, -0.019, -0.504], n: [0.169, 0.952, 0.255], t: [[0.368, 0.856, -0.363], [0.31, 0.949, -0.059], [0.442, 0.792, -0.422]], d: [[20, 36, 26, -6], [23, 46, 33, 0], [32, 45, 27, 4], [34, 45, 27, 9]] }, // prettier-ignore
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
  RECUL = 0.05,
  LARGE = 0.11,
  SAISIES = {};
// une finition qui a son propre modèle peut avoir ses prises ; sinon celles du modèle peint, puis de l'arme d'origine
export function saisies(cle) {
  if (SAISIES[cle]) return SAISIES[cle];
  const o = {};
  for (const c of [cle.replace(/[\d+:*].*/, ''), cle.split(/[+:*]/)[0], cle.split('+')[0], cle])
    for (const [k, q] of Object.entries(CALCUL[c] || {})) o[k] = { ...(q.p && { p: V(...q.p), y: V(...q.y), n: V(...q.n) }), main: posture(q.t, q.d, false) };
  o.garde = o.appui || prises(cle).L;
  return (SAISIES[cle] = o);
}
const _e = new THREE.Euler();
/* Pose la main sur ce qu'elle tient. rl : le geste à l'instant u ; geste(u) : le même à un autre instant.
   rl.tenu : une prise par entrée, { s : nom de la saisie, a, b : quand elle commence et finit, da, db : le temps d'arriver et de partir,
   q : 'mag2' si c'est l'autre chargeur, en(u), droit(u) : où est la pièce et comment elle est tournée si ce n'est pas le chargeur, fond : instant où il est en place }.
   Le chargeur, lui, suit le chemin du geste : c'est la main qui s'ajuste à lui, jamais l'inverse. */
export function accroche(rl, u, d, geste, fin) {
  if (!rl) return rl;
  const nu = !rl.tenu,
    rack = d.pump && !d.semi ? 0.085 : 0,
    pose0 = (q) => V(0, 0, rack * (geste(q).rack || 0)),
    // elle part de l'arme et y revient, sans la traverser
    T = [{ s: 'garde', a: -1, b: 0.005, db: 0.09, en: pose0 }, ...(rl.tenu || []), { s: 'garde', a: fin, b: 1.1, da: Math.max(0.05, Math.min(0.13, fin - Math.max(0, ...(rl.tenu || []).map((h) => h.b)))), en: pose0 }];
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
  // d'une prise à la suivante, elle contourne l'arme par la gauche
  let de = 0,
    vers = 1;
  for (const h of T) {
    if (h.b <= u) de = Math.max(de, h.b);
    if (h.a >= u) vers = Math.min(vers, h.a);
  }
  const dehors = T.some((h) => u > h.a && u < h.b) ? 0 : LARGE * Math.sin(Math.PI * part(u, de, vers)) ** 1.4;
  for (const h of T) {
    const G = S[h.s];
    if (!G) continue;
    const da = h.da ?? 0.075,
      db = h.db ?? 0.075,
      va = part(u, h.a - da, h.a),
      part_ = part(u, h.b, h.b + db),
      w = sm(1.6 * va) * (1 - sm(1.6 * part_ - 0.6));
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
    const y = G.y.clone().applyQuaternion(q),
      n = G.n.clone().applyQuaternion(q);
    // elle arrive paume en avant et repart en retirant les doigts : rien ne passe au travers de l'arme
    const e = 1 - va + part_,
      R_ = RECUL * (h.s === 'garde' ? 1.6 : 1);
    cible.addScaledVector(n, -R_ * Math.sin((e * Math.PI) / 2)).addScaledVector(y, -R_ * e * e);
    rl.p = rl.p.clone().lerp(cible, w);
    if (w > fort) {
      fort = w;
      rl.prise = [y, n, u < h.a ? sm(part(u, h.a - 1.5 * da, h.a - 0.25 * da)) : w]; // la main se tourne un peu avant d'arriver
      // les doigts s'ouvrent avant de prendre, se ferment dessus, et lâchent
      const F = S.fond && h.s === 'mag' ? S.fond.main : null,
        bas = F ? (u >= (h.fond ?? 9) ? 1 : 1 - sm(part(M_(R, nom, maison), 0.02, 0.085))) : 0;
      rl.dg = u < h.a ? ['ouverte', F && bas > 0.5 ? F : G.main, sm(part(u, h.a - 0.05, h.a - 0.005))] : u <= h.b ? [G.main, F || G.main, bas] : [F && bas > 0.5 ? F : G.main, 'ouverte', sm(part(u, h.b, h.b + 0.03))];
    }
  }
  // une arme longue se prend par-dessous
  const sous = S.garde !== S.appui && (vers === fin || de === 0.005) ? 0.8 : 0;
  rl.p.x -= dehors * (1 - 0.6 * sous);
  rl.p.y -= dehors * sous;
  // le chargeur tenu roule avec l'arme ; celui qu'elle a lâché garde l'inclinaison qu'il avait à cet instant
  if (!nu && !rl.suit && !rl.tour) {
    const lache = rl.jet != null && u > rl.jet && !rl.tenu.some((h) => u > h.a && u < h.b && h.s === 'mag' && !h.q);
    pose('mag', 'mr', lache ? geste(rl.jet).roule || 0 : rl.roule || 0);
    pose('mag2', 'mr2', rl.roule || 0);
  }
  rl.serre = fort;
  return rl;
}
// distance du chargeur à sa place, 0 s'il y est
const M_ = (R, nom, maison) => (R[nom] ? R[nom].distanceTo(maison) : 0);
