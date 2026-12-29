/* Le corps : la peau visible et les vêtements (parts), et les volumes que les balles touchent (T), calés dessus.
   Ce que l'on voit est donc ce que l'on touche, dans toutes les poses. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { OPT, FENETRE } from './guns.js';
import { TPS } from './skins.js';
import { STYLES } from './styles.js';
export const LEN = { pelvis: 0.15, spine: 0.14, chest: 0.34, head: 0.24, ua: 0.28, fa: 0.25, th: 0.44, sh: 0.43 };
export const BONES = ['pelvis', 'spine', 'chest', 'head', 'uaL', 'uaR', 'faL', 'faR', 'haL', 'haR', 'thL', 'thR', 'shL', 'shR', 'ftL', 'ftR', 'neck', 'clL', 'clR', 'toL', 'toR', 'knL', 'knR', 'elL', 'elR']; // prettier-ignore
/* Os de détail (cou, clavicules, orteils) : ils portent la peau et les vêtements, et les zones touchées du cou, des épaules et du bout du pied. */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/* Zones touchées par les balles : os, bout A, bout B, rayon, zone. Les mêmes pour toutes les tenues.
   Leurs cotes sont calculées pour coller à la peau visible (3,8 mm d'écart moyen sur douze poses et quatre tenues) :
   si la forme du corps change, il faut les recalculer. Les accessoires de tête et les plis de tissu ne comptent pas. */
const T = [
  ['pelvis', [-0.051, 0.049, 0], [0.051, 0.049, 0], 0.132, 'belly'],
  ['spine', [-0.048, 0.037, 0], [0.048, 0.037, 0], 0.125, 'belly'],
  ['chest', [-0.06, 0.077, 0], [0.06, 0.077, 0], 0.13, 'body'],
  ['chest', [-0.087, 0.194, 0], [0.087, 0.194, 0], 0.133, 'body'],
  ['chest', [0, 0.265, 0.01], [0, 0.278, -0.001], 0.098, 'body'],
  ['neck', [0, 0.007, -0.018], [0, 0.096, 0.015], 0.05, 'body'],
  ['head', [0, 0.121, 0.002], [0, 0.131, 0.002], 0.126, 'head'],
];
for (const s of ['L', 'R']) {
  const k = s === 'L' ? -1 : 1;
  T.push(
    ['pelvis', [k * 0.06, -0.031, -0.012], [k * 0.044, -0.033, 0.016], 0.101, 'belly'],
    ['cl' + s, [k * -0.031, 0.007, 0.003], [k * 0.024, 0.117, 0.011], 0.092, 'body'],
    ['ua' + s, [0, -0.007, 0], [0, 0.096, 0], 0.071, 'arm'],
    ['ua' + s, [k * 0.001, 0.143, 0.001], [k * -0.004, 0.286, -0.006], 0.064, 'arm'],
    ['fa' + s, [k * 0.009, -0.003, -0.01], [k * -0.002, 0.113, 0.001], 0.059, 'arm'],
    ['fa' + s, [0, 0.14, 0], [0, 0.248, 0], 0.05, 'arm'],
    ['ha' + s, [0, 0.012, 0], [0, 0.066, 0], 0.048, 'arm'],
    ['th' + s, [k * -0.006, 0.012, 0.012], [k * 0.001, 0.181, 0], 0.083, 'leg'],
    ['th' + s, [k * 0.001, 0.219, 0.001], [k * -0.002, 0.443, -0.003], 0.074, 'leg'],
    ['sh' + s, [k * 0.009, -0.003, -0.001], [k * -0.001, 0.054, -0.002], 0.071, 'leg'],
    ['sh' + s, [0, 0.155, 0], [0, 0.241, 0], 0.092, 'leg'],
    ['sh' + s, [0, 0.24, -0.009], [0, 0.433, 0.009], 0.074, 'leg'],
    ['ft' + s, [0, -0.027, 0.03], [k * -0.001, 0.015, -0.042], 0.072, 'leg'],
    ['to' + s, [k * -0.026, 0, 0.026], [k * -0.021, 0, -0.081], 0.069, 'leg'],
    ['to' + s, [k * 0.024, 0.001, 0.023], [k * 0.017, 0.001, -0.081], 0.071, 'leg'],
  );
}
export const HB = T.map(([n, a, b, r, zone]) => [n, ...a, ...b, r, zone]);

// ---------- peau ----------
const up = V(0, 1, 0);
// pose de fabrication : debout, bras le long du corps ; chaque os a un repère (haut = le long de l'os, avant = -z)
const frame = (pos, dir, front) => {
  const y = dir.clone().normalize(),
    z = front.clone().negate().addScaledVector(y, front.dot(y)).normalize();
  return new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z).setPosition(pos);
};
const REST = (() => {
  const o = {},
    F = V(0, 0, -1),
    dn = V(0, -1, 0);
  o.pelvis = frame(V(0, 0.95, 0), up, F);
  o.spine = frame(V(0, 1.05, 0), up, F);
  o.chest = frame(V(0, 1.19, 0), up, F);
  o.head = frame(V(0, 1.56, 0), up, F);
  o.neck = frame(V(0, 1.49, 0), up, F);
  for (const [s, k] of [
    ['L', -1],
    ['R', 1],
  ]) {
    // prettier-ignore
    const x = 0.2 * k,
      h = 0.095 * k;
    o['ua' + s] = frame(V(x, 1.44, 0), dn, V(0, 0, 1));
    o['fa' + s] = frame(V(x, 1.44 - LEN.ua, 0), dn, V(0, 0, 1));
    o['ha' + s] = frame(V(x, 1.44 - LEN.ua - LEN.fa, 0), dn, F);
    o['th' + s] = frame(V(h, 0.93, 0), dn, F);
    o['sh' + s] = frame(V(h, 0.93 - LEN.th, 0), dn, F);
    o['ft' + s] = frame(V(h, 0.93 - LEN.th - LEN.sh, 0), up, F);
    o['to' + s] = frame(V(h, 0.93 - LEN.th - LEN.sh - 0.025, -0.07), up, F); // à l'articulation des orteils
    o['kn' + s] = o['sh' + s].clone(); // rotule et coude : à mi-chemin des deux os, la peau reste ronde même pliée à fond
    o['el' + s] = o['fa' + s].clone();
    o['cl' + s] = frame(V(0.03 * k, 1.43, 0), V(k, 0, 0), F); // du sternum vers l'épaule
  }
  return o;
})();
const cone = (p, c) => {
  const t = Math.max(0, Math.min(1, ((p.x - c.a.x) * c.d.x + (p.y - c.a.y) * c.d.y + (p.z - c.a.z) * c.d.z) / c.l2));
  return Math.hypot(p.x - c.a.x - c.d.x * t, p.y - c.a.y - c.d.y * t, p.z - c.a.z - c.d.z * t) - (c.r1 + (c.r2 - c.r1) * t);
};
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a, b, k) => -smin(-a, -b, k),
  len = Math.hypot,
  HY = REST.head.elements[13] + 0.126, // centre de la tête
  SOL = REST.ftL.elements[13] - 0.085, // dessous de semelle
  TOP = REST.shL.elements[13] - 0.105, // haut de botte
  CUFF = REST.faL.elements[13] - 0.165,
  SHORT = REST.uaL.elements[13] - 0.125,
  HEM = REST.pelvis.elements[13] - 0.012;
// marche adoucie, de 0 à 1 : une vraie marche ferait des taches d'ombre
const pas = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
// boudins d'une doudoune : 0 sur le boudin, 1 dans le creux de la couture
const roll = (y, p) => Math.max(0, 1.02 - Math.sqrt(Math.sin((Math.PI * y) / p) ** 2 + 0.02)) ** 2.2;
/* Pièces d'une tenue. id : matière et motif (voir la peinture) ; L : volumes ; f : retouche de la forme ; g : creux à ombrer.
   Corps lisse dessous, vrais vêtements par-dessus. */
const ring = (n, y0, y1, rx, rz, r) =>
  Array.from({ length: 8 }, (_, i) => {
    const q = (j) => {
      const a = (j / 8) * Math.PI * 2;
      return [Math.sin(a) * rx, y0 + (y1 - y0) * (0.5 - 0.5 * Math.cos(a)), -Math.cos(a) * rz];
    };
    return [n, q(i), q(i + 1), r, r];
  });
// demi-largeur de l'ouverture de la capuche en ogive, à la hauteur y
const ouv = (y) => (y > 0 ? 0.1 * (1 - (y / 0.132) ** 2) : 0.1 - Math.max(0, -0.05 - y) * 0.35);
// moitié du bassin, portée par chaque jambe : côté, puis fesse
const hanche = (s, e = 0) => {
  const k = s === 'L' ? -1 : 1;
  return [
    ['pelvis', [0, 0, 0], [k * 0.054, 0, 0], 0.114 + e, 0.114 + e],
    ['pelvis', [k * 0.05, -0.045, 0.016], [k * 0.058, -0.045, 0.016], 0.092 + e, 0.092 + e],
  ];
};
function parts(o, g, lo = 1) {
  const P = [],
    puff = o === 1,
    add = (id, h, k, L, f, gr, side = '') => P.push({ id, h: side === 'gear' ? h : h * lo, k, L, f, gr, side });
  // --- corps
  add(1, 0.0125, 0.03, [['head', [0, 0.121, 0.002], [0, 0.131, 0.002], 0.126, 0.126]]);
  add(3, 0.02, 0.03, [['neck', [0, 0.01, 0], [0, 0.09, 0], 0.048, 0.046]]);
  if (o === 2)
    // short : la taille ; chaque jambe apporte sa moitié du bassin
    add(10, 0.0165, 0.03, [['pelvis', [-0.052, 0.03, 0], [0.052, 0.03, 0], 0.118, 0.118]]);
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? 1 : -1,
      arm = [['fa' + s, [0, o < 2 ? 0.12 : 0, 0], [0, LEN.fa, 0], 0.052, 0.05]];
    if (o > 1) arm.unshift(['ua' + s, [0, o === 2 ? 0.06 : 0, 0], [0, LEN.ua, 0], o === 2 ? 0.06 : 0.067, 0.055]);
    add(3, 0.0135, 0.035, arm);
    // la main tourne librement sur le poignet : pièce à part, sinon la peau se vrille
    /* Main gantée. Repère : y le long des doigts, -z côté pouce, `q` côté paume. Les doigts sont refermés :
       à droite autour d'une poignée, l'index allongé vers la détente ; à gauche en coupe, sous un garde-main. */
    const q = -k,
      H_ = 'ha' + s,
      doigt = (...p) => p.slice(1).map((b, i) => [H_, p[i].slice(0, 3), b.slice(0, 3), p[i][3], b[3]]),
      Z = [-0.031, -0.0105, 0.01, 0.029];
    add(3, 0.0088, 0.022, [
      [H_, [0, 0.002, 0], [0, 0.02, 0], 0.041, 0.04],
      [H_, [0, 0.02, -0.014], [q * -0.004, 0.062, -0.018], 0.033, 0.0265],
      [H_, [0, 0.02, 0.014], [q * -0.004, 0.06, 0.018], 0.033, 0.0255],
    ]);
    // la main droite a deux jeux de doigts : refermés sur la poignée, ou ouverts quand l'arme flotte (repliés dans la paume sinon)
    for (const ouverte of k < 0 ? [0, 1] : [1])
    add(k > 0 ? 3.1 : ouverte ? 3.45 : 3.25, 0.0064, 0.008, [
      ...Z.flatMap((z, i) =>
        !ouverte
          ? i
            ? doigt([q * -0.004, 0.062, z, 0.0165], [q * 0.022, 0.092 - i * 0.003, z, 0.0155], [q * 0.05, 0.084 - i * 0.003, z, 0.0145], [q * 0.058, 0.056, z, 0.0135]) // prettier-ignore
            : doigt([q * -0.004, 0.064, z, 0.0165], [q * 0.0, 0.1, z - 0.007, 0.0145], [q * 0.018, 0.127, z - 0.008, 0.0125])
          : doigt([q * -0.004, 0.062, z, 0.0165], [q * 0.008, 0.1 - Math.abs(i - 1) * 0.004, z * 1.06, 0.0155], [q * 0.036, 0.122 - Math.abs(i - 1) * 0.005, z * 1.08, 0.0145], [q * 0.066, 0.115 - Math.abs(i - 1) * 0.006, z * 1.06, 0.013]), // prettier-ignore
      ),
      ...(!ouverte
        ? doigt([q * 0.014, 0.012, -0.03, 0.02], [q * 0.04, 0.045, -0.047, 0.0175], [q * 0.046, 0.082, -0.046, 0.0145])
        : doigt([q * 0.014, 0.012, -0.03, 0.02], [q * 0.042, 0.04, -0.05, 0.0175], [q * 0.062, 0.068, -0.058, 0.0145])),
    ]);
    // jambe : la cuisse et sa moitié du bassin d'un seul tenant (les deux moitiés se rejoignent au milieu, sans couture), genou, mollet
    const demi = (p, d) => smax(d + 0.45 * Math.max(0, k * p.x), k * p.x - 0.014, 0.003); // passé le milieu, elle s'enfonce sous l'autre
    add(5, 0.0155, 0.045, [
      ...(o === 2 ? [] : hanche(s)),
      ['th' + s, [0, o === 2 ? 0.1 : 0.04, 0], [0, LEN.th, 0], o === 2 ? 0.081 : 0.085, 0.068],
      ['sh' + s, [0, 0, 0], [0, 0.18, 0], 0.068, 0.064],
    ], o === 2 ? null : demi); // prettier-ignore
    // bottes : tige large, bout rond, semelle épaisse
    const foot = (e) => [
      ['ft' + s, [0, -0.02, 0.03], [0, -0.022, -0.06], 0.068 + e, 0.069 + e],
      ['to' + s, [0, 0.003, 0.0], [0, 0.003, -0.03], 0.069 + e, 0.068 + e],
      ['to' + s, [-0.016, -0.005, 0.01], [-0.02, 0.001, -0.078], 0.056 + e, 0.063 + e],
      ['to' + s, [0.016, -0.005, 0.01], [0.02, 0.001, -0.078], 0.056 + e, 0.063 + e],
    ];
    add(
      6,
      0.015,
      0.05,
      [['sh' + s, [0, 0.11, 0], [0, 0.22, 0], 0.085, 0.083], ['sh' + s, [0, 0.22, 0], [0, 0.37, 0], 0.083, 0.072], ...foot(0)],
      (p, d) => {
        const c = Math.max(0, 1 - ((p.y - TOP + 0.02) / 0.02) ** 2), // bourrelet du haut
          pli = roll(p.y - TOP, 0.085) * 0.004 * (p.y > SOL + 0.13 && p.y < TOP - 0.05);
        return smax(smax(d - 0.007 * c + pli, p.y - TOP, 0.012), SOL + 0.02 - p.y, 0.004);
      },
      (p) => Math.max(0, 1 - Math.abs(p.y - TOP + 0.045) / 0.012),
    );
    add(9, 0.014, 0.04, foot(0.011), (p, d) => smax(smax(d, p.y - SOL - 0.05, 0.014), SOL - p.y, 0.012));
    // manches
    if (o < 2)
      add(
        2,
        0.0135,
        0.04,
        [
          ['ua' + s, [0, 0, 0], [0, LEN.ua, 0], 0.071, 0.065],
          ['fa' + s, [0, 0, 0], [0, 0.19, 0], 0.064, 0.06],
        ],
        (p, d) => {
          const c = pas((0.042 - p.y + CUFF) / 0.02); // poignet côtelé, plus serré
          const v = puff ? d - 0.006 + roll(p.y - CUFF - 0.032, 0.072) * 0.017 : d;
          return smax(puff && c < 0.5 ? v : d + 0.004 * c, CUFF - p.y, 0.008);
        },
        (p) =>
          puff && p.y - CUFF > 0.03 ? roll(p.y - CUFF - 0.032, 0.072) : 0,
      );
    if (o === 2) {
      add(2, 0.0155, 0.03, [['ua' + s, [0, 0, 0], [0, 0.16, 0], 0.071, 0.077]], (p, d) => smax(d, SHORT - p.y, 0.014));
      add(10, 0.0155, 0.045, [...hanche(s, 0.004), ['th' + s, [0, 0.03, 0], [0, 0.24, 0], 0.091, 0.095]], (p, d) =>
        smax(demi(p, d), REST.thL.elements[13] - 0.2 - p.y, 0.008),
      );
    }
  }
  // --- haut
  add(
    0,
    puff ? 0.0135 : o ? 0.016 : 0.0135,
    0.06,
    [
      ['pelvis', [-0.052, 0.03, 0], [0.052, 0.03, 0], 0.129, 0.129],
      ['spine', [-0.048, 0.04, 0], [0.048, 0.04, 0], 0.119, 0.119],
      ['chest', [-0.058, 0.07, 0], [0.058, 0.07, 0], 0.126, 0.126],
      ['chest', [-0.082, 0.195, 0], [0.082, 0.195, 0], 0.13, 0.13],
      // l'épaule fait partie du buste : la manche en sort sans marche
      ...(o ? [] : ['L', 'R'].map((s) => ['ua' + s, [0, 0, 0], [0, 0.03, 0], 0.0725, 0.0705])),
      ['chest', [0, 0.28, 0], [0, o === 2 ? 0.28 : puff ? 0.33 : 0.31, 0], puff ? 0.088 : 0.08, puff ? 0.085 : 0.074],
      ['clL', [0, 0.06, 0], [0, 0.15, 0], 0.074, 0.07],
      ['clR', [0, 0.06, 0], [0, 0.15, 0], 0.074, 0.07],
    ],
    (p, d) => {
      const y = p.y - HEM;
      let v = d;
      if (puff) v = d - 0.005 + roll(y - 0.03, 0.084) * 0.02 * (y > 0.03);
      else if (o === 0) v = d + 0.006 * pas((0.056 - y) / 0.022); // bord côtelé
      else if (o === 2) v = d - 0.006 * Math.max(0, 1 - y / 0.08);
      else if (o === 3) {
        // gilet : deux poches en relief
        const b = len(Math.max(0, Math.abs(Math.abs(p.x) - 0.072) - 0.03), Math.max(0, Math.abs(p.y - 1.12) - 0.03));
        if (p.z < 0) v = d - 0.011 * Math.max(0, 1 - b / 0.012);
      }
      return smax(v, -y, 0.018);
    },
    (p) =>
      puff && p.y - HEM > 0.02
        ? roll(p.y - HEM - 0.03, 0.084)
        : 0, // le creux du bord côtelé est peint au pixel
  );
  if (o === 4) {
    /* Tenue de collection : une combinaison sombre et des plaques de céramique posées dessus, séparées par des vides nets.
       Mêmes volumes touchés que les autres tenues : les plaques n'ajoutent qu'un centimètre. */
    const X = (p) => Math.abs(p.x);
    // cuirasse : deux moitiés, ouverte en rond sur le cœur, taillée en pointe vers le ventre
    add(11, 0.0125, 0.05, [['chest', [-0.058, 0.07, 0], [0.058, 0.07, 0], 0.142, 0.142], ['chest', [-0.08, 0.2, 0], [0.08, 0.2, 0], 0.146, 0.146], ['clL', [0, 0.05, 0], [0, 0.1, 0], 0.08, 0.078], ['clR', [0, 0.05, 0], [0, 0.1, 0], 0.08, 0.078]], (p, d) => // prettier-ignore
      smax(smax(smax(smax(d, 1.265 - X(p) * 0.45 - p.y, 0.012), 0.0055 - X(p), 0.008), X(p) - 0.17, 0.01), p.z < 0 ? 0.044 - len(p.x, p.y - 1.345) : -1, 0.01)); // prettier-ignore
    // plaques du ventre et du dos, en écailles
    for (const y of [1.205, 1.145, 1.085]) add(11, 0.0125, 0.03, [['spine', [-0.048, 0.04, 0], [0.048, 0.04, 0], 0.133, 0.133], ['chest', [-0.055, 0.03, 0], [0.055, 0.03, 0], 0.136, 0.136], ['pelvis', [-0.05, 0.08, 0], [0.05, 0.08, 0], 0.134, 0.134]], (p, d) => smax(smax(d, Math.abs(p.y - y + X(p) * 0.42 - 0.02) - 0.021, 0.008), X(p) - 0.105, 0.012)); // prettier-ignore
    // ceinture
    add(11, 0.0125, 0.03, [['pelvis', [-0.052, 0.03, 0], [0.052, 0.03, 0], 0.142, 0.142]], (p, d) => smax(d, Math.abs(p.y - 0.985) - 0.02, 0.012));
    for (const s of ['L', 'R']) {
      add(11, 0.0125, 0.03, [['ua' + s, [0, -0.012, 0], [0, 0.03, 0], 0.09, 0.089]], (p, d) => smax(smax(d, 1.375 + (X(p) - 0.2) * 0.25 - p.y, 0.014), 0.142 - X(p), 0.012)); // épaulière
      add(11, 0.0115, 0.03, [['ua' + s, [0, 0.02, 0], [0, 0.14, 0], 0.083, 0.078]], (p, d) => smax(smax(d, 1.315 - p.y, 0.012), smax(p.y - 1.36 - (X(p) - 0.2) * 0.25, 0.15 - X(p), 0.01), 0.012)); // seconde écaille
      add(11, 0.0115, 0.03, [['fa' + s, [0, 0.03, 0], [0, 0.2, 0], 0.07, 0.061]], (p, d) => smax(smax(d, p.y - 1.112 - p.z * 0.3, 0.012), 0.972 - p.y, 0.01)); // canon d'avant-bras
      add(11, 0.0135, 0.04, [['th' + s, [0, 0.09, 0], [0, 0.32, 0], 0.103, 0.087]], (p, d) => smax(smax(smax(d, p.y - 0.85, 0.014), 0.6 - p.y, 0.014), p.z * 0.75 - (X(p) - 0.095) * 0.9 - 0.012, 0.014)); // cuissard
      add(11, 0.0125, 0.03, [['sh' + s, [0, 0.0, 0], [0, 0.05, 0], 0.088, 0.086]], (p, d) => smax(smax(d, Math.abs(p.y - 0.485) - 0.042, 0.014), p.z + 0.01, 0.012)); // genouillère
    }
  }
  if (o === 5) {
    /* La tenue secrète : une combinaison couleur de nuit sous un manteau court fendu, un col haut, des épaulières en croissant.
       Chaque plaque garde la distance à sa coupe (ed = 1 au bord) : la peinture y pose un liseré net. Mêmes volumes touchés que les autres. */
    const X = (p) => Math.abs(p.x),
      pl = (h, k, L, cut, r = 0.012, ep = null) => add(11, h, k, L, (p, d) => smax(ep ? Math.abs(d + ep) - ep : d, cut(p), r), (p) => Math.max(0, Math.min(1, 1 + cut(p) / 0.03)));
    // mantelet : couvre le haut du torse, descend en pointe devant et plus bas dans le dos
    pl(0.0125, 0.06, [['chest', [-0.08, 0.2, 0], [0.08, 0.2, 0], 0.15, 0.15], ['chest', [-0.06, 0.09, 0.01], [0.06, 0.09, 0.01], 0.146, 0.146], ['clL', [0, 0.04, 0], [0, 0.12, 0], 0.088, 0.086], ['clR', [0, 0.04, 0], [0, 0.12, 0], 0.088, 0.086]], (p) => // prettier-ignore
      Math.max((p.z < 0.02 ? 1.285 + X(p) * 0.42 : 1.19 + X(p) * 0.85) - p.y, X(p) - 0.178, p.z < 0 ? 0.006 + Math.max(0, p.y - 1.4) * 0.5 - X(p) : -1)); // prettier-ignore
    // col haut, ouvert devant
    pl(0.0105, 0.02, [['neck', [0, -0.03, 0.006], [0, 0.075, 0.014], 0.098, 0.118]], (p) => Math.max(p.y - 1.545 - p.z * 0.35, 1.45 - p.y, p.z < 0 ? 0.05 + (p.y - 1.47) * 0.45 - X(p) : -1), 0.008, 0.007); // prettier-ignore
    // ceinture large
    pl(0.0125, 0.03, [['pelvis', [-0.052, 0.05, 0], [0.052, 0.05, 0], 0.14, 0.14]], (p) => Math.abs(p.y - 1.0 - (p.z < 0 ? X(p) * 0.12 : 0)) - 0.027);
    for (const s of ['L', 'R']) {
      const k = s === 'L' ? -1 : 1;
      // pans du manteau : ouverts devant, en pointe derrière ; ils suivent la cuisse
      pl(0.0112, 0.05, [['pelvis', [k * 0.02, 0.03, 0.01], [k * 0.06, 0.03, 0.01], 0.138, 0.138], ['th' + s, [0, 0.05, k * 0], [0, 0.4, 0], 0.112, 0.128]], (p) => // prettier-ignore
        Math.max(p.y - 0.985, 0.6 + Math.max(0, -p.z) * 0.9 - (p.z > 0 ? p.z * 0.55 : 0) - p.y, 0.007 - k * p.x, -0.02 - p.z - k * p.x * 0.55 + (0.98 - p.y) * 0.12), 0.01, 0.0095); // prettier-ignore
      // épaulières : une plaque, et par-dessus un croissant dressé
      pl(0.0115, 0.03, [['ua' + s, [0, -0.012, 0], [0, 0.05, 0], 0.092, 0.088]], (p) => Math.max(1.362 + (X(p) - 0.2) * 0.3 + Math.abs(p.z) * 0.35 - p.y, 0.142 - X(p)));
      const R1 = s === 'L' ? 0.118 : 0.1,
        cx = 0.212,
        cy = s === 'L' ? 1.452 : 1.44;
      add(11, 0.0088, 0.03, [['ua' + s, [0, -0.01, 0], [0, 0.0, 0], 0.13, 0.13]], (p) => {
        const x = X(p) - cx, y = p.y - cy, a = len(x, y) - R1, c = R1 * 0.86 - len(x + R1 * 0.34, y - R1 * 0.2); // prettier-ignore
        return smax(smax(a, c, 0.006), Math.abs(p.z) - 0.0085, 0.006);
      }, (p) => Math.max(0, Math.min(1, 1 + (len(X(p) - cx, p.y - cy) - R1) / 0.03))); // prettier-ignore
      // avant-bras et tibias
      pl(0.0115, 0.03, [['fa' + s, [0, 0.03, 0], [0, 0.2, 0], 0.07, 0.061]], (p) => Math.max(p.y - 1.118 - p.z * 0.5, 0.968 - p.y));
      pl(0.0125, 0.03, [['sh' + s, [0, 0.0, 0], [0, 0.05, 0], 0.088, 0.086]], (p) => Math.max(Math.abs(p.y - 0.492) - 0.05 + Math.abs(X(p) - 0.095) * 0.45, p.z + 0.012));
    }
  }
  if (o === 6) {
    /* Tenue Origami : une veste croisée et une jupe plissées dans la même feuille, des épaules pliées en pointe.
       Mêmes volumes touchés que les autres tenues : le papier n'ajoute qu'un centimètre. */
    const X = (p) => Math.abs(p.x);
    // veste : grand V devant, pointe basse sur les côtés
    add(11, 0.0125, 0.05, [['chest', [-0.058, 0.07, 0], [0.058, 0.07, 0], 0.142, 0.142], ['chest', [-0.08, 0.2, 0], [0.08, 0.2, 0], 0.146, 0.146], ['clL', [0, 0.05, 0], [0, 0.1, 0], 0.08, 0.078], ['clR', [0, 0.05, 0], [0, 0.1, 0], 0.08, 0.078]], (p, d) => // prettier-ignore
      smax(smax(smax(d, 1.2 - X(p) * 0.5 - p.y, 0.008), X(p) - 0.17, 0.008), p.z < 0 ? (p.y - 1.24) * 0.42 - X(p) : -1, 0.006)); // prettier-ignore
    // ceinture large, nœud plié derrière
    add(11, 0.0125, 0.03, [['pelvis', [-0.052, 0.05, 0], [0.052, 0.05, 0], 0.143, 0.143]], (p, d) => smax(d, Math.abs(p.y - 1.01) - 0.03, 0.006));
    add(11, 0.0088, 0.03, [['pelvis', [-0.05, 0.06, 0.15], [0.05, 0.06, 0.15], 0.06, 0.06]], (p) => Math.max(Math.abs(p.y - 1.03 - X(p) * 0.35) - 0.012 - X(p) * 0.38, X(p) - 0.12, Math.abs(p.z - 0.152 - X(p) * 0.12) - 0.011)); // prettier-ignore
    for (const s of ['L', 'R']) {
      const k = s === 'L' ? -1 : 1;
      // jupe : des plis en accordéon, ouverte sur les côtés
      add(11, 0.0112, 0.05, [['pelvis', [k * 0.02, 0.03, 0], [k * 0.06, 0.03, 0], 0.138, 0.138], ['th' + s, [0, 0.05, 0], [0, 0.26, 0], 0.112, 0.126]], (p, d) => { // prettier-ignore
        const a = Math.atan2(p.x - k * 0.06, p.z) * 5, pl = Math.abs(((a % 1) + 1) % 1 - 0.5); // prettier-ignore
        return smax(smax(Math.abs(d + 0.008 - pl * 0.012) - 0.0075, Math.max(p.y - 0.985, 0.735 + pl * 0.05 - p.y), 0.006), 0.006 - k * p.x, 0.006);
      });
      // épaule : une aile pliée qui pointe vers le haut
      add(11, 0.0088, 0.03, [['ua' + s, [0, -0.012, 0], [0, 0.0, 0], 0.15, 0.15]], (p) => {
        const x = X(p) - 0.165, y = p.y - 1.385; // prettier-ignore
        return Math.max(-x - 0.03, 0.42 * x - y, y - 0.125 + 0.32 * x, x - 0.15, Math.abs(p.z) - 0.052 + x * 0.27);
      });
      // manchettes et jambières taillées en pointe
      add(11, 0.0115, 0.03, [['fa' + s, [0, 0.03, 0], [0, 0.2, 0], 0.07, 0.061]], (p, d) => smax(smax(d, p.y - 1.1 - Math.abs(p.z) * 0.9, 0.006), 0.968 - p.y, 0.008));
      add(11, 0.0125, 0.03, [['sh' + s, [0, 0.02, 0], [0, 0.18, 0], 0.09, 0.08]], (p, d) => smax(smax(d, p.y - 0.5 + (X(p) - 0.095) ** 2 * 6 + Math.max(0, p.z) * 0.8, 0.008), 0.31 - p.y, 0.008)); // prettier-ignore
    }
  }
  if (o === 0)
    // capuche rabattue
    add(8, 0.0125, 0.05, [
      ...ring('chest', 0.278, 0.318, 0.08, 0.074, 0.026),
      ['chest', [-0.062, 0.275, 0.06], [0.062, 0.275, 0.06], 0.05, 0.05],
      ['chest', [-0.05, 0.25, 0.072], [-0.022, 0.2, 0.082], 0.052, 0.054],
      ['chest', [0.05, 0.25, 0.072], [0.022, 0.2, 0.082], 0.052, 0.054],
      ['chest', [-0.022, 0.2, 0.082], [0.022, 0.2, 0.082], 0.054, 0.054],
    ]);
  // --- tête : formes calculées, collées au crâne
  const R = 0.126,
    cap = (off, cut) => (x, y, z) => smax(len(x, y, z) - R - off, -cut(x, y, z), 0.014);
  const G = [
    null,
    // casque audio
    (x, y, z) => {
      const band = len(Math.max(0, Math.abs(len(x, y) - R - 0.013) - 0.002), Math.max(0, Math.abs(z - 0.012) - 0.012)) - 0.009,
        q0 = len(y + 0.004, z - 0.012) - 0.031,
        q1 = Math.abs(Math.abs(x) - R - 0.002) - 0.008,
        cup = len(Math.max(q0, 0), Math.max(q1, 0)) + Math.min(Math.max(q0, q1), 0) - 0.011;
      return smin(smax(band, -y, 0.004), cup, 0.012);
    },
    // bonnet
    (x, y, z) => {
      const e = y - 0.018 + z * 0.27,
        rib = 0.0016 * Math.cos(Math.atan2(x, z) * 26),
        d = smin(len(x, y, z) - R - 0.009, len(x, y - 0.112, z - 0.02) - 0.034, 0.05) + rib * (e > 0.04 ? 0.6 : 1),
        cuff = smax(d - 0.009, Math.abs(e - 0.02) - 0.017, 0.012);
      return Math.min(smax(d, -e, 0.006), cuff);
    },
    // casquette, visière vers l'arrière
    (x, y, z) => {
      const d = cap(0.011, (_, b, c) => b - 0.026 + c * 0.16)(x, y, z),
        w = y - 0.018 + (z - 0.1) * 0.32 + x * x * 3.2,
        q0 = (len(x / 0.092, (z - 0.085) / 0.1) - 1) * 0.09,
        q1 = Math.abs(w) - 0.005,
        brim = len(Math.max(q0, 0), Math.max(q1, 0)) + Math.min(Math.max(q0, q1), 0) - 0.007;
      return smin(smin(d, brim, 0.016), len(x, y - R - 0.01, z) - 0.012, 0.006);
    },
    // bandeau noué derrière
    (x, y, z) => {
      const e = y - 0.052 + z * 0.22,
        seg = (ax, ay, az, bx, by, bz, r) => {
          const dx = bx - ax,
            dy = by - ay,
            dz = bz - az,
            t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)));
          return len(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - r;
        };
      return Math.min(
        smax(len(x, y, z) - R - 0.01, Math.abs(e) - 0.023, 0.014),
        smin(len(x, y - 0.026, z - R - 0.004) - 0.02, Math.min(seg(0.01, 0.02, R, 0.034, -0.05, R + 0.016, 0.013), seg(-0.01, 0.02, R, -0.022, -0.062, R + 0.012, 0.013)), 0.02), // prettier-ignore
      );
    },
    // crête de mousse
    (x, y, z) => {
      const a = Math.atan2(y, -z), // 0 devant, π/2 au sommet, π derrière
        u = Math.max(0, Math.min(1, (a - 0.62) / 2.1)),
        hh = y > -0.06 ? 0.03 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.05)) ** 0.5 + 0.006 * Math.cos(a * 11) : 0,
        q0 = Math.abs(len(y, z) - R) - Math.max(0, hh),
        q1 = Math.abs(x) - 0.009;
      return smax(len(Math.max(q0, 0), Math.max(q1, 0)) + Math.min(Math.max(q0, q1), 0) - 0.009, (0.55 - a) * R, 0.01);
    },
    // auréole graduée, posée derrière la tête
    (x, y, z) => {
      const r = len(x, y - 0.015),
        a = Math.atan2(x, y - 0.015),
        k = Math.round((a / Math.PI) * 6),
        da = a - (k * Math.PI) / 6,
        gros = k % 3 === 0,
        c = len(Math.max(0, Math.abs(r - 0.166) - 0.003), Math.max(0, Math.abs(z - 0.112) - 0.004)) - 0.006,
        t = len(Math.max(0, Math.abs(r - (gros ? 0.176 : 0.172)) - (gros ? 0.012 : 0.006)), Math.max(0, Math.abs(r * da) - (gros ? 0.004 : 0.001)), Math.max(0, Math.abs(z - 0.112) - 0.002)) - 0.006,
        // casque : une arête fine du front à la nuque, et l'attache de l'auréole
        ar = smax(len(Math.max(0, len(y, z) - 0.139), Math.max(0, Math.abs(x) - 0.004)) - 0.005, 0.045 - y, 0.01),
        at = len(x, y - 0.015, Math.max(0, Math.abs(z - 0.118) - 0.006)) - 0.022;
      return Math.min(c, t, ar, at);
    },
    // capuche en ogive, et derrière elle un grand croissant ouvert vers le haut
    (x, y, z) => {
      const e = len(x * (y > 0 ? 1 + y * 1.1 : 1), y > 0 ? y * 0.87 : y * 0.92, z - 0.004 - (y > 0 ? y * 0.16 : 0)),
        w = ouv(y),
        h = smax(smax(Math.abs(e - 0.1435) - 0.0075, Math.min(w - Math.abs(x), 0.02 - z), 0.011), -0.118 - y + z * 0.12, 0.008),
        c = smax(smax(len(x, y - 0.02) - 0.186, 0.17 - len(x, y - 0.058), 0.005), Math.abs(z - 0.158) - 0.006, 0.005),
        at = len(x, y + 0.14, Math.max(0, Math.abs(z - 0.148) - 0.008)) - 0.011;
      return Math.min(h, c, at);
    },
    // masque de renard en papier : une boule taillée à grands pans, deux oreilles pointues, un museau
    (x, y, z) => {
      const ax = Math.abs(x),
        pans = Math.max(ax * 0.86 + y * 0.5, ax * 0.95 - y * 0.3, y * 0.96 + Math.abs(z) * 0.28, -y * 0.9 + ax * 0.44, Math.abs(z) * 0.93 + ax * 0.36, Math.abs(z) * 0.86 + y * 0.5) - R - 0.006,
        tete = smax(Math.max(pans, len(x, y, z) - R - 0.03), -0.11 - y, 0.006),
        yo = y - 0.09,
        ox = ax - 0.074 - yo * 0.22,
        oreille = Math.max(Math.abs(ox) * 0.9 + yo * 0.42 - 0.05, Math.abs(z - 0.01) + yo * 0.16 - 0.026, -yo - 0.03),
        sz = -z - 0.1,
        museau = Math.max(ax * 0.9 + sz * 0.62 - 0.058, Math.abs(y + 0.034) * 1.1 + sz * 0.5 - 0.046, -sz - 0.05, sz - 0.082);
      return Math.min(tete, oreille, museau);
    },
  ][g];
  if (G)
    add(
      7,
      0.0088,
      0.03,
      [['head', [0, 0.126, 0.01], [0, 0.127, 0.01], R, R]],
      (p) => G(p.x, p.y - HY, p.z - 0.002),
      g === 7 ? (p) => (p.z > 0.03 ? 0 : Math.max(0, Math.min(1, 1 + (ouv(p.y - HY) - Math.abs(p.x)) / 0.035))) : null,
      'gear',
    );
  return o > 6 && !g ? [...P.filter((q) => q.id > 2.9 && q.id < 3.5 && q.h < 0.0095), ...essai(o).map((q) => ({ ...q, h: q.h * lo }))] : P;
}
/* Styles d'essai du personnage (o = 7 coureur, 8 tactique, 9 androïde). Même squelette, volumes neufs.
   Matières : 12 tissu clair, 13 couleur du corps, 14 accent, 15 sombre, 16 coque claire, 17 visière, 18 sombre brillant. */
function essai(o) {
  const P = [],
    X = (p) => Math.abs(p.x),
    add = (id, h, k, L, f = null, sz = 1, t = 0.016) => P.push({ id, h, k, L, f, gr: null, side: '', sz, t }),
    box = (p, c, b, r) => {
      const x = Math.abs(p.x - c[0]) - b[0] + r, y = Math.abs(p.y - c[1]) - b[1] + r, z = Math.abs(p.z - c[2]) - b[2] + r; // prettier-ignore
      return len(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r;
    },
    ov = (p, a, b, c, dy = 0, dz = 0) => { const x = p.x / a, y = (p.y - HY - dy) / b, z = (p.z - dz) / c; const l = len(x, y, z); return (l - 1) * Math.min(a, b, c) * (l > 0.6 ? 1 : 1.2); }, // prettier-ignore
    TETE = [['head', [0, 0.12, 0], [0, 0.13, 0], 0.14, 0.14]],
    bot = REST.shL.elements[13];
  const W = o === 8 ? 1.07 : 1;
  // --- jambes
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? -1 : 1,
      c = o === 7 ? 0 : o === 8 ? 0.008 : -0.004, // ampleur du tissu
      demi = (p, d) => smax(d + 0.45 * Math.max(0, -k * p.x), -k * p.x - 0.014, 0.003);
    add(o === 7 ? 12 : o === 8 ? 13 : 15, 0.0135, 0.04, [
      ['pelvis', [0, 0.01, 0], [k * 0.05, 0.01, 0], 0.103 + c, 0.103 + c],
      ['pelvis', [k * 0.046, -0.045, 0.014], [k * 0.056, -0.045, 0.014], 0.088 + c, 0.088 + c],
      ['th' + s, [0, 0.04, 0], [0, LEN.th, 0], 0.08 + c, 0.055 + c],
      ['sh' + s, [0, 0, 0], [0, 0.12, 0.012], 0.053 + c, 0.054 + c],
      ['sh' + s, [0, 0.12, 0.012], [0, 0.35, 0], 0.054 + c, 0.036 + c],
    ], (p, d) => { // prettier-ignore
      let v = demi(p, d);
      if (o === 8) v -= 0.004 * Math.max(0, Math.sin((p.y - 0.3) * 75)) * (p.y < 0.42 && p.y > 0.2); // plis au-dessus de la botte
      return smax(v, (o === 9 ? 0.05 : 0.1) - p.y, 0.004);
    }, 0.94, 0.026);
    // --- pied
    const e = o === 7 ? 0 : 0.006,
      F = (g) => [
        ['ft' + s, [0, -0.028, 0.034], [0, -0.03, -0.05], 0.043 + g, 0.046 + g],
        ['to' + s, [0, -0.012, 0.01], [k * -0.004, -0.018, -0.085], 0.049 + g, 0.041 + g],
      ],
      sem = SOL + (o === 7 ? 0.034 : 0.028);
    if (o === 9) {
      add(16, 0.011, 0.03, [...F(0.007), ['ft' + s, [0, 0.03, 0.012], [0, -0.02, -0.02], 0.05, 0.054]], (p, d) => smax(smax(d, SOL + 0.012 - p.y, 0.006), p.y - 0.112 - p.z * 0.35, 0.006)); // prettier-ignore
      add(15, 0.011, 0.03, F(0.01), (p, d) => smax(smax(d, p.y - SOL - 0.02, 0.005), SOL - p.y, 0.008));
    } else {
      const haut = o === 7 ? 0.115 : 0.25;
      add(o === 7 ? 14 : 15, 0.011, 0.03, [...F(e), ['sh' + s, [0, haut === 0.25 ? 0.2 : 0.32, 0.004], [0, 0.43, 0.012], 0.046 + e * 2, 0.05 + e]], (p, d) => smax(smax(d, SOL + 0.015 - p.y, 0.004), p.y - haut - p.z * 0.12, 0.007)); // prettier-ignore
      add(16, 0.011, 0.03, F(0.009 + e), (p, d) => smax(smax(d, p.y - sem + (p.z < -0.06 ? (p.z + 0.06) * 0.12 : 0), 0.007), SOL - p.y + (p.z < -0.1 ? (-0.1 - p.z) * 0.25 : 0), 0.008));
    }
    // --- bras : nu, manche ou coque
    const manche = o === 8 || (o === 7 && s === 'L');
    add(manche ? 12 : o === 9 ? 15 : 13, 0.0115, 0.03, [
      ['ua' + s, [0, 0, 0], [0, LEN.ua, 0], (o === 8 ? 0.066 : 0.056) - (o === 9 ? 0.008 : 0), (o === 8 ? 0.052 : 0.044) - (o === 9 ? 0.004 : 0)],
      ['fa' + s, [0, 0, 0], [0, 0.08, 0], o === 8 ? 0.052 : 0.045, o === 8 ? 0.053 : 0.047],
      ['fa' + s, [0, 0.08, 0], [0, LEN.fa, 0], o === 8 ? 0.053 : 0.047, o === 8 ? 0.044 : 0.036],
    ], (p, d) => smax(d, REST.haL.elements[13] + (manche ? 0.03 : -0.012) - p.y, 0.005)); // prettier-ignore
    if (o === 7 && s === 'R') add(14, 0.0095, 0.02, [['fa' + s, [0, 0.15, 0], [0, LEN.fa, 0], 0.046, 0.041]], (p, d) => smax(d, Math.abs(p.y - REST.haL.elements[13] - 0.045) - 0.03, 0.005)); // bandeau de poignet
    if (o === 8) {
      add(15, 0.0115, 0.03, [['sh' + s, [0, -0.01, 0], [0, 0.05, 0], 0.078, 0.074]], (p, d) => smax(smax(d, Math.abs(p.y - bot + 0.005) - 0.062, 0.012), p.z + 0.012, 0.01)); // genouillère
      add(13, 0.0115, 0.03, [['th' + s, [0, 0.2, 0], [0, 0.3, 0], 0.1, 0.1]], (p) => box(p, [k * 0.172, 0.7, 0.008], [0.02, 0.068, 0.056], 0.012)); // poche cargo
      add(12, 0.0125, 0.03, [['ua' + s, [0, -0.005, 0], [0, 0.05, 0], 0.073, 0.07]], (p, d) => smax(d, 1.37 - p.y, 0.01)); // épaule
      add(15, 0.0105, 0.03, [['fa' + s, [0, -0.02, 0], [0, 0.05, 0], 0.064, 0.062]], (p, d) => smax(smax(d, Math.abs(p.y - REST.faL.elements[13]) - 0.045, 0.01), 0.004 - p.z, 0.01)); // coudière
    }
    if (o === 9) {
      add(16, 0.0115, 0.03, [['th' + s, [0, 0.07, 0], [0, 0.36, 0], 0.089, 0.069]], (p, d) => smax(smax(d, p.y - 0.865 - k * (p.x - k * 0.095) * 0.9, 0.007), 0.575 - p.y - p.z * 0.35, 0.007)); // cuisse
      add(16, 0.0115, 0.03, [['sh' + s, [0, 0.03, 0], [0, 0.13, 0.012], 0.062, 0.064], ['sh' + s, [0, 0.13, 0.012], [0, 0.34, 0], 0.064, 0.046]], (p, d) => smax(smax(d, p.y - 0.468 + p.z * 0.6, 0.007), 0.155 - p.y, 0.007)); // tibia
      add(14, 0.0095, 0.02, [['sh' + s, [0, -0.005, 0], [0, 0.005, 0], 0.062, 0.062]], (p) => len(Math.max(0, len(p.y - bot, p.z) - 0.03), Math.max(0, Math.abs(p.x - k * 0.095) - 0.052)) - 0.008); // rotule
      add(16, 0.0115, 0.03, [['ua' + s, [0, -0.012, 0], [0, 0.13, 0], 0.07, 0.061]], (p, d) => smax(smax(d, 1.315 - (X(p) - 0.2) * 0.5 - p.y, 0.007), 0.147 - X(p), 0.007)); // épaule
      add(16, 0.0105, 0.03, [['fa' + s, [0, 0.03, 0], [0, 0.22, 0], 0.057, 0.045]], (p, d) => smax(smax(d, p.y - 1.118 - p.z * 0.6, 0.006), 0.935 - p.y, 0.006)); // avant-bras
    }
  }
  // --- buste : épaules larges, taille marquée, moins épais que large
  const g = o === 9 ? -0.012 : o === 8 ? 0.004 : 0;
  add(o === 7 ? 18 : o === 8 ? 12 : 15, 0.0135, 0.06, [
    ['pelvis', [-0.05, 0.04, 0], [0.05, 0.04, 0], 0.107 + g, 0.107 + g],
    ['spine', [-0.04, 0.05, 0], [0.04, 0.05, 0], 0.1 + g, 0.1 + g],
    ['chest', [-0.056 * W, 0.07, 0], [0.056 * W, 0.07, 0], 0.111 + g, 0.111 + g],
    ['chest', [-0.084 * W, 0.19, 0], [0.084 * W, 0.19, 0], 0.114 + g, 0.114 + g],
    ['clL', [0, 0.05, 0], [0, 0.16, 0], 0.058, 0.055],
    ['clR', [0, 0.05, 0], [0, 0.16, 0], 0.058, 0.055],
    ...(o === 7 ? [] : [['neck', [0, -0.02, 0], [0, 0.03, 0], 0.06, 0.056]]),
  ], (p, d) => smax(d, (o === 7 ? 0.985 : 0.95) - p.y, 0.012), 0.9); // prettier-ignore
  add(o === 7 ? 13 : 15, 0.0125, 0.03, [['neck', [0, -0.04, 0.004], [0, 0.09, 0], 0.057, 0.05]]);
  if (o === 7) {
    // sangle en travers du buste, ceinture
    const V_ = [['chest', [-0.056, 0.07, 0], [0.056, 0.07, 0], 0.117, 0.117], ['chest', [-0.084, 0.19, 0], [0.084, 0.19, 0], 0.12, 0.12], ['spine', [-0.04, 0.05, 0], [0.04, 0.05, 0], 0.106, 0.106], ['clL', [0, 0.05, 0], [0, 0.16, 0], 0.064, 0.061], ['clR', [0, 0.05, 0], [0, 0.16, 0], 0.064, 0.061]]; // prettier-ignore
    add(14, 0.0105, 0.06, V_, (p, d) => smax(smax(d, Math.abs(p.x * 0.8 - (p.y - 1.24) * 0.6) - 0.017, 0.005), 1.06 - p.y, 0.005), 0.9);
    add(15, 0.0105, 0.03, [['pelvis', [-0.05, 0.03, 0], [0.05, 0.03, 0], 0.117, 0.117]], (p, d) => smax(d, Math.abs(p.y - 0.985) - 0.018, 0.006), 0.94);
  }
  if (o === 8) {
    // porte-plaques, poches, ceinture
    const V_ = (e) => [['chest', [-0.06, 0.05, 0], [0.06, 0.05, 0], 0.128 + e, 0.128 + e], ['chest', [-0.088, 0.19, 0], [0.088, 0.19, 0], 0.133 + e, 0.133 + e], ['spine', [-0.045, 0.06, 0], [0.045, 0.06, 0], 0.122 + e, 0.122 + e]]; // prettier-ignore
    add(15, 0.0125, 0.05, V_(0), (p, d) => smax(smax(smax(d, X(p) - (p.y > 1.3 ? 0.115 - (p.y - 1.3) * 0.2 : 0.3), 0.012), p.y - 1.415, 0.012), 1.09 - p.y, 0.012), 0.98); // prettier-ignore
add(15, 0.0115, 0.05, [...V_(0.005), ['clL', [0, 0.03, 0], [0, 0.12, 0], 0.074, 0.07], ['clR', [0, 0.03, 0], [0, 0.12, 0], 0.074, 0.07]], (p, d) => smax(smax(d, Math.abs(X(p) - 0.088) - 0.02, 0.006), 1.33 - p.y, 0.01), 0.98); // bretelles, prettier-ignore
    for (const i of [-1, 0, 1]) add(13, 0.0105, 0.02, [['chest', [i * 0.07, -0.01, -0.12], [i * 0.07, 0.03, -0.12], 0.05, 0.05]], (p) => box(p, [i * 0.071, 1.165, -0.135], [0.03, 0.052, 0.024], 0.008)); // prettier-ignore
    add(15, 0.0115, 0.03, [['pelvis', [-0.052, 0.03, 0], [0.052, 0.03, 0], 0.125, 0.125]], (p, d) => smax(d, Math.abs(p.y - 0.98) - 0.024, 0.007), 0.96);
    for (const s of [-1, 1]) add(15, 0.0105, 0.02, [['pelvis', [s * 0.12, 0.03, 0.05], [s * 0.12, 0.03, 0.06], 0.05, 0.05]], (p) => box(p, [s * 0.135, 0.975, 0.06], [0.03, 0.042, 0.04], 0.01)); // prettier-ignore
  }
  if (o === 9) {
    const Q = [['chest', [-0.056, 0.08, 0], [0.056, 0.08, 0], 0.116, 0.116], ['chest', [-0.086, 0.19, 0], [0.086, 0.19, 0], 0.123, 0.123], ['clL', [0, 0.05, 0], [0, 0.11, 0], 0.066, 0.063], ['clR', [0, 0.05, 0], [0, 0.11, 0], 0.066, 0.063]]; // prettier-ignore
    add(16, 0.0115, 0.05, Q, (p, d) => smax(smax(smax(d, 1.215 - X(p) * 0.55 - p.y, 0.007), 0.165 - 0.002 - 0.165 + X(p) - 0.163, 0.007), p.z < 0 ? 0.03 - Math.max(X(p) * 0.87 + Math.abs(p.y - 1.36) * 0.5, Math.abs(p.y - 1.36)) : -1, 0.005), 0.92); // prettier-ignore
    add(14, 0.0095, 0.02, [['chest', [0, 0.16, -0.08], [0, 0.18, -0.08], 0.05, 0.05]], (p) => box(p, [0, 1.36, -0.092], [0.018, 0.018, 0.02], 0.008)); // cœur
    add(16, 0.0115, 0.04, [['pelvis', [-0.052, 0.01, 0], [0.052, 0.01, 0], 0.112, 0.112]], (p, d) => smax(smax(d, p.y - 1.01 + X(p) * 0.1, 0.007), 0.885 + X(p) * 0.6 - p.y, 0.007), 0.95); // bassin
    for (const y of [1.13, 1.075]) add(18, 0.0105, 0.03, [['spine', [-0.042, 0.05, 0], [0.042, 0.05, 0], 0.099, 0.099], ['chest', [-0.045, 0, 0], [0.045, 0, 0], 0.099, 0.099]], (p, d) => smax(d, Math.abs(p.y - y - X(p) * 0.2) - 0.018, 0.007), 0.9);
  }
  // --- tête
  const T0 = (p, e = 0) => { const q = (p.y - HY) / 0.13, m = 1 - 0.2 * Math.max(0, -q - 0.1); return ov({ x: p.x / m, y: p.y, z: p.z / (1 - 0.1 * Math.max(0, -q)) }, 0.108 + e, 0.131 + e, 0.12 + e); }; // prettier-ignore
  add(o === 7 ? 13 : o === 8 ? 15 : 16, 0.0095, 0.02, TETE, (p) => T0(p));
  const vis = (h, y0, e, id) => add(id, 0.0085, 0.02, TETE, (p) => smax(smax(T0(p, e), Math.abs(p.y - HY - y0) - h, 0.012), p.z + 0.018, 0.012)); // prettier-ignore
  if (o === 7) {
    vis(0.024, 0.012, 0.007, 17);
    // cheveux courts, mèche sur le côté, nuque dégagée
    add(15, 0.0095, 0.02, TETE, (p) => { const y = p.y - HY, l = 0.004 * Math.sin(Math.atan2(p.x, p.z) * 11 + y * 30); return smax(T0(p, 0.015 + 0.01 * Math.max(0, y / 0.12) + l), -(y - 0.052 + Math.max(0, p.z + 0.03) * 0.95 + p.x * 0.18 * (p.z < 0 ? 1 : 0)), 0.01); }); // prettier-ignore
    add(15, 0.0095, 0.02, TETE, (p) => ov(p, 0.036, 0.034, 0.036, 0.085, 0.125)); // chignon
  }
  if (o === 8) {
    vis(0.034, 0.012, 0.012, 17);
    add(15, 0.009, 0.02, TETE, (p) => smax(smax(T0(p, 0.017), Math.abs(p.y - HY - 0.012) - 0.045, 0.008), Math.abs(p.z - 0.01) - 0.085 - 0 * p.x, 0.006)); // sangle
    add(12, 0.0095, 0.02, TETE, (p) => { const y = p.y - HY; return smax(T0(p, 0.024), -(y - 0.05 + Math.max(0, p.z) * 0.75 + 0.05 * (Math.abs(p.z) < 0.05 ? 0.3 : 0)), 0.007); }); // casque
    for (const s of [-1, 1]) add(15, 0.009, 0.02, TETE, (p) => box(p, [s * 0.123, HY - 0.005, 0.012], [0.02, 0.04, 0.032], 0.014)); // oreillettes
    add(15, 0.009, 0.02, TETE, (p) => box(p, [0, HY + 0.098, -0.122], [0.02, 0.018, 0.014], 0.005)); // support
  }
  if (o === 9) {
    add(17, 0.0085, 0.02, TETE, (p) => smax(smax(T0(p, 0.004), p.z + 0.03 - Math.max(0, p.y - HY) * 0.1, 0.006), Math.abs(p.y - HY - 0.005) - 0.068 + X(p) * 0.35, 0.008)); // visage de verre
    for (const s of [-1, 1]) add(14, 0.009, 0.02, TETE, (p) => len(Math.max(0, len(p.y - HY, p.z - 0.012) - 0.022), Math.max(0, Math.abs(p.x - s * 0.108) - 0.01)) - 0.006); // prettier-ignore
    add(15, 0.009, 0.02, TETE, (p) => smax(smax(T0(p, 0.008), X(p) - 0.009, 0.004), -(p.y - HY - 0.045), 0.006)); // arête
  }
  return P;
}
/* Surface continue d'une pièce, par la méthode des « surface nets » :
   un sommet par petite case traversée par la surface, posé au plus près d'elle. */
const _jp = V(),
  _js = V(),
  _jq = new THREE.Quaternion(),
  _jr = new THREE.Quaternion();
const JOINT = [
  ['th', 'sh', 'kn'],
  ['ua', 'fa', 'el'],
];
function skin({ id, h, k: soft, L: src, f: shape, gr, side, sz = 1, t: souple = 0.016 }) {
  const L = src.map(([n, a, b, r1, r2]) => {
    const A = V(...a).applyMatrix4(REST[n]),
      B = V(...b).applyMatrix4(REST[n]),
      d = B.clone().sub(A);
    return { n, a: A, d, l2: Math.max(d.lengthSq(), 1e-9), r1, r2, B };
  });
  const f = (p) => {
    let v = 9;
    const q = sz === 1 ? p : { x: p.x, y: p.y, z: p.z / sz }; // sz : aplati d'avant en arrière
    if (side !== 'gear') for (const c of L) v = smin(v, cone(q, c), soft);
    return shape ? shape(p, v) : v;
  };
  const lo = V(9, 9, 9),
    hi = V(-9, -9, -9);
  for (const c of L)
    for (const q of [c.a, c.B]) {
      const r = Math.max(c.r1, c.r2) + h * 2.5 + (side === 'gear' ? 0.075 : 0.012);
      lo.min(q.clone().subScalar(r));
      hi.max(q.clone().addScalar(r));
    }
  const N = ['x', 'y', 'z'].map((k) => Math.ceil((hi[k] - lo[k]) / h) + 1),
    at = (i, j, k) => i + N[0] * (j + N[1] * k),
    val = new Float32Array(N[0] * N[1] * N[2]),
    p = V();
  for (let k = 0; k < N[2]; k++)
    for (let j = 0; j < N[1]; j++)
      for (let i = 0; i < N[0]; i++) val[at(i, j, k)] = f(p.set(lo.x + i * h, lo.y + j * h, lo.z + k * h));
  const vid = new Int32Array(val.length).fill(-1),
    P = [],
    ix = [];
  for (let k = 0; k < N[2] - 1; k++)
    for (let j = 0; j < N[1] - 1; j++)
      for (let i = 0; i < N[0] - 1; i++) {
        let n = 0,
          x = 0,
          y = 0,
          z = 0;
        const c = [];
        for (let q = 0; q < 8; q++) c.push(val[at(i + (q & 1), j + ((q >> 1) & 1), k + ((q >> 2) & 1))]);
        for (const [a, b] of [
          [0, 1],
          [2, 3],
          [4, 5],
          [6, 7],
          [0, 2],
          [1, 3],
          [4, 6],
          [5, 7],
          [0, 4],
          [1, 5],
          [2, 6],
          [3, 7],
        ]) {
          // prettier-ignore
          if (c[a] < 0 === c[b] < 0) continue;
          const t = c[a] / (c[a] - c[b]);
          x += (a & 1) + t * ((b & 1) - (a & 1));
          y += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1));
          z += ((a >> 2) & 1) + t * (((b >> 2) & 1) - ((a >> 2) & 1));
          n++;
        }
        if (!n) continue;
        vid[at(i, j, k)] = P.length;
        P.push(V(lo.x + (i + x / n) * h, lo.y + (j + y / n) * h, lo.z + (k + z / n) * h));
      }
  for (let k = 1; k < N[2] - 1; k++)
    for (let j = 1; j < N[1] - 1; j++)
      for (let i = 1; i < N[0] - 1; i++) {
        const a = val[at(i, j, k)] < 0;
        for (const [di, dj, dk] of [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ]) {
          // prettier-ignore
          if (a === val[at(i + di, j + dj, k + dk)] < 0) continue;
          const u = di ? [0, 1, 0] : dj ? [0, 0, 1] : [1, 0, 0],
            w = di ? [0, 0, 1] : dj ? [1, 0, 0] : [0, 1, 0],
            q = (m, n) => vid[at(i - m * u[0] - n * w[0], j - m * u[1] - n * w[1], k - m * u[2] - n * w[2])],
            [A, B, C, D] = [q(0, 0), q(1, 0), q(1, 1), q(0, 1)];
          a ? ix.push(A, B, C, A, C, D) : ix.push(A, C, B, A, D, C);
        }
      }
  const n = P.length,
    pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    si = new Uint16Array(n * 4),
    sw = new Float32Array(n * 4),
    ed = new Float32Array(n),
    pid = new Float32Array(n).fill(id),
    e = 0.0015,
    g = V();
  P.forEach((v, i) => {
    for (let q = 0; q < 4; q++) {
      const d = f(v);
      g.set(f(p.copy(v).setX(v.x + e)) - f(p.copy(v).setX(v.x - e)), f(p.copy(v).setY(v.y + e)) - f(p.copy(v).setY(v.y - e)), f(p.copy(v).setZ(v.z + e)) - f(p.copy(v).setZ(v.z - e))); // prettier-ignore
      const gl = Math.max(0.35, g.length() / (2 * e)); // pente réelle : les bords fins tombent juste
      if (g.lengthSq() > 1e-12) g.normalize();
      v.addScaledVector(g, -Math.max(-h / 2, Math.min(h / 2, d / gl)));
    }
    if (id === 3.45) v.set(0.2 + (v.x - 0.2) / 100, 0.87 + (v.y - 0.87) / 100, v.z / 100).toArray(pos, i * 3);
    else v.toArray(pos, i * 3);
    g.toArray(nor, i * 3);
    const W = {};
    for (const c of L) W[c.n] = Math.min(W[c.n] ?? 9, cone(v, c));
    ed[i] = gr ? gr(v) : 0;
    for (const [up_, lw, mid] of JOINT)
      for (const s of ['L', 'R'])
        if (W[up_ + s] != null && W[lw + s] != null) {
          // pli : au-dessus l'os du haut, en dessous celui du bas, au milieu l'articulation
          const t = Math.max(-1, Math.min(1, (v.y - REST[lw + s].elements[13]) / 0.075)),
            a = 1 - t * t * (3 - 2 * Math.abs(t)),
            m0 = Math.min(W[up_ + s], W[lw + s]);
          delete W[up_ + s];
          delete W[lw + s];
          const put = (n, w_) => w_ > 0.002 && (W[n] = m0 - souple * Math.log(w_));
          put(mid + s, a);
          put((t > 0 ? up_ : lw) + s, 1 - a);
        }
    const m = Math.min(...Object.values(W)),
      w = Object.entries(W)
        .map(([k, d]) => [BONES.indexOf(k), Math.exp(-(d - m) / souple)])
        .sort((x, y) => y[1] - x[1])
        .slice(0, 4),
      S = w.reduce((x, y) => x + y[1], 0);
    w.forEach(([b_, k], q) => {
      si[i * 4 + q] = b_;
      sw[i * 4 + q] = k / S;
    });
  });
  // au creux d'un pli, une normale peut pointer vers l'intérieur : elle suit alors les faces voisines, sinon le pixel étincelle
  const fn = new Float32Array(n * 3),
    A_ = V(),
    B_ = V(),
    C_ = V();
  for (let i = 0; i < ix.length; i += 3) {
    A_.fromArray(pos, ix[i] * 3);
    B_.fromArray(pos, ix[i + 1] * 3).sub(A_);
    C_.fromArray(pos, ix[i + 2] * 3).sub(A_);
    B_.cross(C_);
    for (let q = 0; q < 3; q++) for (let c = 0; c < 3; c++) fn[ix[i + q] * 3 + c] += B_.getComponent(c);
  }
  for (let i = 0; i < n; i++) {
    A_.fromArray(fn, i * 3).normalize();
    B_.fromArray(nor, i * 3);
    if (A_.dot(B_) < 0.75)
      A_.add(B_.multiplyScalar(0.35))
        .normalize()
        .toArray(nor, i * 3);
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  G.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  G.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  G.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  G.setAttribute('ed', new THREE.BufferAttribute(ed, 1));
  G.setAttribute('pid', new THREE.BufferAttribute(pid, 1));
  G.setIndex(ix);
  return G;
}
const geos = {},
  made = (k, f) => (geos[k] ||= f());
const torso = (o, lo) => made('o' + o + ',' + lo, () => mergeGeometries(parts(o, 0, lo).map(skin))),
  gear = (g) => made('g' + g, () => skin(parts(0, g).at(-1)));
const shared = (o, g, lo = 1) => (g ? made([o, g, lo].join(), () => mergeGeometries([torso(o, lo), gear(g)])) : torso(o, lo));
/* De loin, le corps passe sur un maillage trois fois plus léger ; l'écart entre les deux seuils évite les allers-retours. */
const bodies = new WeakMap();
export function lod(m, d) {
  m.loinM = d > (m.loinM ? 9 : 11); // au-delà, les doigts moulés suffisent : une paire de mains articulées pèse dix mille triangles
  const b = bodies.get(m.A);
  if (!b) return;
  const lo = d > (b.lo ? 13 : 16);
  if (lo === !!b.lo) return;
  b.lo = lo;
  b.me.geometry = shared(b.o, b.g, lo ? 1.75 : 1);
}
/* Fabrique toutes les tenues à temps perdu, une à la fois : aucune saccade quand un joueur arrive en pleine partie. */
export function warm() {
  const L = [];
  for (let g = 1; g < 9; g++) L.push(() => gear(g));
  for (const lo of [1, 1.75]) for (let o = 0; o < 7; o++) L.push(() => torso(o, lo));
  const idle = globalThis.requestIdleCallback || ((f) => setTimeout(f, 60));
  const next = () => {
    const q = L.shift();
    if (!q) return;
    q();
    idle(next, { timeout: 400 });
  };
  idle(next, { timeout: 400 });
}

/* Matière : corps en vinyle brillant, vêtements mats. Coutures, lacets, visière et yeux sont calculés au pixel, donc nets de près. */
function paint({ shell, sub, boot = '#ffffff', accent, pat = 0, metal = 0.04, o = 0, g = 0 }) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: metal > 0.5 ? 0.2 : 0.26, metalness: metal, clearcoat: 1, clearcoatRoughness: 0.17, emissive: '#000' }), // prettier-ignore
    c = (v) => ({ value: new THREE.Color(v) }),
    U = { uF: { value: 0 }, uA: c(shell), uB: c(sub), uC: c(boot), uK: c(accent), uP: { value: pat }, uO: { value: o }, uG: { value: g }, uZ: { value: new THREE.Vector3() }, uMain: { value: 0 }, uT: TPS }; // uZ : ce que l'arme mythique a gagné sur le corps (avancée, matière)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uOpt: OPT.c, uOptR: OPT.r });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uMain;' +
          '\nuniform vec3 uZ;attribute float ed;attribute float pid;varying float vE;varying float vI;varying vec3 vB;varying vec3 vN0;',
      )
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 pD=position;if(pid>3.4&&pid<3.5)pD=vec3(.2,.87,0.)+(position-vec3(.2,.87,0.))*(100.*mix(.8,1.,uMain));')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed=pD;
vE=ed;vI=pid;vB=pD;vN0=normal;
          if(uZ.x>.01&&abs(position.x)>.13&&pid>1.5&&pid<3.5&&position.y<1.4){
            float dz=position.y-.75+(position.x<0.?.05:0.);
            transformed+=normal*(.0065+.0025*sin(position.y*70.+position.z*90.+uZ.y*2.))*smoothstep(uZ.x+.03,uZ.x-.09,dz); // la matière a une épaisseur
          }`);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uMain;uniform vec4 uOpt;uniform vec2 uOptR;uniform vec3 uA,uB,uC,uK;uniform float uP,uO,uG,uF,uT;uniform vec3 uZ;varying float vE;varying float vI;varying vec3 vB;varying vec3 vN0;
        float glow=0.,glass=0.,cloth=0.,mz=0.,mzR=.2,mzM=0.;vec3 mzE=vec3(0.),plN=vec3(0.);
        float hz(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
        float bz(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hz(i),hz(i+vec3(1,0,0)),f.x),mix(hz(i+vec3(0,1,0)),hz(i+vec3(1,1,0)),f.x),f.y),mix(mix(hz(i+vec3(0,0,1)),hz(i+vec3(1,0,1)),f.x),mix(hz(i+vec3(0,1,1)),hz(i+vec3(1,1,1)),f.x),f.y),f.z);}
        // cristal : la cellule la plus proche donne une facette, l'écart à la suivante donne l'arête
        vec4 cz(vec3 p){vec3 i=floor(p),f=fract(p),c=i;float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z)),r=g+vec3(hz(i+g),hz(i+g+7.),hz(i+g+13.))-f;float d=dot(r,r);if(d<a){b=a;a=d;c=i+g;}else if(d<b)b=d;}return vec4(hz(c+1.),hz(c+5.),hz(c+9.),sqrt(b)-sqrt(a));}
        float line(float d,float w){float a=fwidth(d)+1e-5;return 1.-smoothstep(w-a,w+a,abs(d));}
        float inside(float d){float a=fwidth(d)+1e-5;return 1.-smoothstep(-a,a,d);}
        float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
        float ribs(float a){return (.5+.5*cos(a))*(1.-smoothstep(1.2,3.,fwidth(a)));}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          int id=int(vI+.5),o=int(uO+.5);
          if(vI>3.15&&vI<3.5&&(vI>3.35)!=(uMain>.45))discard; // doigts droits : refermés ou ouverts
          if(uMain<-.5&&vI>3.05&&vI<3.5)discard; // mains articulées (mains.js) : les doigts moulés disparaissent ; ils restent pour les joueurs éloignés
          // à la première personne, le buste, le cou et la tête s'effacent : on voit ses bras, ses jambes, jamais l'intérieur du torse
          if(uF>.5&&(id==1||id==7||id==8||(id==0&&vB.y>1.03)||(id==11&&vB.y>1.15)||(id==3&&vB.y>1.44&&abs(vB.x)<.1)))discard;
          if(uF>.5){${FENETRE}}
          if(uF>1.5&&(id==0||id==4||id==5||id==6||id==9||id==10||(id==11&&(vB.y<.93||abs(vB.x)<.13))))discard; // en roulade, les jambes passeraient devant l'œil
          float front=smoothstep(.15,.35,-vN0.z),x=vB.x,y=vB.y;
          vec3 A=uA,C=uB,D=mix(uA,vec3(0.),.28);
          if(id==0||id==2||id==8||id==10||(id==7&&uG<2.5)){ // motifs du tissu
            if(uP>.5&&uP<1.5){float q=fract(y/.056);A=mix(A,uK,smoothstep(.0,.06,q)*(1.-smoothstep(.44,.5,q)));}
            if(uP>1.5&&uP<2.5&&id==0){A=mix(A,uK,inside(abs(x*.75+y-1.33)-.036));}
            if(uP>2.5&&uP<3.5){vec2 q=fract(vec2(atan(x-sign(x)*step(1.5,vI)*step(vI,2.5)*.2,vB.z)*.95,y/.06))-.5;A=mix(A,uK,inside(length(q)-.2));}
            if(uP>3.5){A=mix(uA,uK,smoothstep(1.05,1.5,y));}
            cloth=1.;C=A;
          }
          if(o==4){
            // combinaison : maille sombre, nervures ; le cœur bat au milieu de la poitrine
            if(id==0||id==2||id==3||id==4||id==5){C=uB;cloth=.45;C*=1.-.22*ribs(y*260.);
              if(id==0){vec2 q=vec2(x,y-1.345);float r=length(q),bt=.55+.45*pow(max(0.,1.-fract(uT)*2.2),2.);
                C=mix(C,vec3(.01,.03,.03),front*inside(r-.036));float an=atan(q.x,q.y),tk=abs(fract(an*1.9099+.5)-.5)/1.9099*r;
                float g=front*max(max(line(r-.034,.0022),inside(tk-.0014)*step(.024,r)*step(r,.031)),inside(r-.011)*bt);
                C=mix(C,uK,g);glow=max(glow,g*1.6);cloth*=1.-g;}}
            // céramique : bords nets, un joint de lumière au creux
            if(id==11){C=uA;cloth=0.;float s1=line(abs(x)-.095-(y-1.3)*.12,.0011)*step(1.2,y)*step(abs(x),.14)*front,gg=0.;
              if(abs(x)>.13&&y<1.15&&y>.95){float q=abs(vB.z+.01+(y-1.04)*.15);gg=inside(q-.0026)*step(.2,abs(x))*step(y,1.095)*step(.985,y);}
              if(y<.9&&y>.58){gg=inside(abs(vB.z+.03-(y-.7)*.2)-.0028)*step(.1,abs(x))*step(.63,y)*step(y,.82);}
              if(y>1.2){gg=max(gg,line(abs(x)-.052-(1.44-y)*.22,.0022)*(1.-front)*step(vN0.y,.7)*step(0.,vN0.z));}
              C=mix(C,uA*.6,s1);C=mix(C,uK,gg);glow=max(glow,gg*1.5);}
          }
          if(o==5){
            float bru=bz(vB*vec3(7.,5.,7.)+vec3(0.,uT*.05,0.));
            if(id==0||id==2||id==3||id==4||id==5||id==6||id==9){ // un ciel de nuit, qui dérive lentement
              C=(id==6||id==9?uC:uB)*(.72+.5*bru);cloth=id==6||id==9?.45:.86;
              vec3 pk=vB*46.+vec3(0.,uT*.12,0.);float hh=hz(floor(pk));float st=step(.9,hh)*(1.-smoothstep(.06,.24,length(fract(pk)-.5)))*(.55+.45*sin(uT*1.7+hh*90.));
              mzE+=mix(vec3(.8,.88,1.),uK,step(.975,hh))*st*1.5;
            }
            if(id==11){C=uA*(.75+.55*bru);cloth=0.;
              if(y<.965&&y>.56){ // les pans du manteau : la nuit entière, une traînée d'étoiles
                float nu=bz(vB*vec3(11.,8.,11.)+vec3(uT*.06,-uT*.04,0.)),n2=bz(vB*23.+9.);cloth=.7;C=mix(C*.8,uA*1.6+vec3(.03,.015,.09),smoothstep(.42,.8,nu*.7+n2*.3));
                for(float i=0.;i<2.;i++){vec3 pk=vB*(38.+i*34.)+vec3(i*3.,uT*.1,0.);float hh=hz(floor(pk));mzE+=mix(vec3(.8,.88,1.),uK,step(.95,hh))*step(.84,hh)*(1.-smoothstep(.05,.2,length(fract(pk)-.5)))*(.6+.4*sin(uT*1.9+hh*80.))*1.6;}
              }float li=smoothstep(.7,.76,vE)*(1.-smoothstep(.95,1.,vE)*.4);C=mix(C,uK,li);glow=max(glow,li*.55);}
            if(id==6){float t=y-(${SOL.toFixed(4)}),g=max(line(t-.285+vB.z*.3,.0032),line(t-.13+vB.z*.35,.0022)*step(vB.z,.02));C=mix(C,uK,g);glow=max(glow,g*.7);}
            if(id==9){float g=line(y-(${SOL.toFixed(4)})-.03,.0035);C=mix(C,uK,g);glow=max(glow,g);}
            if(id==3){float g=line(y-.938,.004);C=mix(C,uK,g);glow=max(glow,g*.8);}
          }
          if(o==6&&id!=1&&id!=7){
            // la feuille entière est pliée en triangles ; quelques-uns montrent l'envers, rouge, indigo ou doré
            vec2 pp=(abs(vN0.x)>.62?vB.zy:vB.xy)*vec2(15.,15.);pp.x+=pp.y*.5;vec2 pi_=floor(pp),pf=fract(pp);float ph=step(1.,pf.x+pf.y),pn=hz(vec3(pi_*2.+ph,floor(vN0.x*1.6+.5)+3.));
            float pb=min(min(min(pf.x,pf.y),min(1.-pf.x,1.-pf.y)),abs(pf.x+pf.y-1.)*.7),pl=1.-smoothstep(0.,.05+fwidth(pb),pb);
            plN=(vec3(hz(vec3(pi_*2.+ph,1.)),hz(vec3(pi_*2.+ph,5.)),hz(vec3(pi_*2.+ph,9.)))-.5)*.5;
            C=id==11?uA:(id==6||id==9)?uC:uB;cloth=.85;
            if(id==11){
              float ce=inside(abs(y-1.01)-.032)*step(abs(x),.17);
              if(y<.985&&y>.7){float a=fract(atan(x-sign(x)*.06,vB.z)*2.5);C=mix(uB,uA,step(.5,a));C=mix(C,uK,inside(y-.775));} // jupe : un pli sur deux
              else if(y>1.37&&abs(x)>.17)C=mix(uB,uA,step(1.46-abs(x)*.12,y)); // ailes des épaules
              else C=pn>.88?uK:pn>.8?vec3(.022,.042,.17):uA;
              C=mix(C,uB,ce);C=mix(C,uK,line(abs(y-1.01)-.029,.0028)*step(abs(x),.17));
              C=mix(C,uK,front*line(abs(x)-(y-1.24)*.42-.006,.0045)*step(1.24,y)*step(y,1.5)); // liseré du col
            }else if(id==0){C=mix(uB,vec3(.022,.042,.17),step(.7,pn));}
            else if(id==4||id==5){C=mix(vec3(.022,.042,.17),vec3(.05,.085,.3),pn);}
            else if(id==2||id==3||id==10){C=pn>.8?uB:uA;}
            C*=.82+.26*hz(vec3(pi_*2.+ph,13.));C*=1.-.38*pl;
          }
          if(id==0&&o<4){
            float h=y-${HEM.toFixed(4)},zip=front*line(x,.0045);
            if(o==0){
              float r=step(h,.045);C*=1.-.2*r*ribs(atan(x,vB.z)*70.);C*=1.-.3*exp(-pow((h-.047)/.004,2.));
              float p=rbox(vec2(x,y-1.08),vec2(.1+(1.08-y)*.35,.058),.018);C=mix(C,D,front*line(p,.0022));C=mix(C,D,.35*front*inside(p)*smoothstep(.07,.088,abs(x)));
              C=mix(C,uK,front*line(abs(x)-.03,.0045)*step(1.335,y)*step(y,1.49)); // cordons
              C=mix(C,uK,front*inside(length(vec2(abs(x)-.03,y-1.333))-.0075));
            }
            if(o==1){C=mix(C,uK,zip);C=mix(C,D,front*line(abs(x)-.0075,.0012));}
            if(o==2){ // maillot de sport : chevron et lisérés
              C=mix(C,uK,front*inside(abs(y-1.27-abs(x)*.55)-.02));C=mix(C,vec3(1.),front*inside(abs(y-1.222-abs(x)*.55)-.007));
              C=mix(C,uK,inside(h-.018));C=mix(C,uK,smoothstep(.96,.975,y/1.5)*inside(1.478-y));}
            if(o==3){C=mix(C,uK,zip);
              float p=rbox(vec2(abs(x)-.072,y-1.12),vec2(.042,.042),.012);C=mix(C,D,front*line(p,.0022));C=mix(C,D,front*line(y-1.138,.0018)*inside(p));
              C=mix(C,uK,inside(h-.014));C=mix(C,uK,step(vB.z,9.)*inside(abs(y-1.315)-.011)*(1.-front*step(abs(x),.012)));}
          }
          if(id==2){
            float h=y-(o==2?${SHORT.toFixed(4)}:${CUFF.toFixed(4)});
            if(o==2)C=mix(C,uK,inside(h-.014));
            else{C*=1.-.2*step(h,.032)*ribs(atan(abs(x)-.2,vB.z)*34.);if(o!=1)C*=1.-.3*exp(-pow((h-.034)/.0035,2.));}
            if(o==0&&uF<.5)C=mix(C,uK,inside(abs(y-1.335)-.012)*step(.205,abs(x)));
          }
          if(id==10){C=mix(uA,uK,.0);C=mix(C,uK,inside(abs(vB.z)-.013)*step(.12,abs(x)));}
          if(id==8)C*=.94;
          if(id==3&&y<1.){C=mix(C,uK,inside(abs(y-.938)-.009));C=mix(C,vec3(1.),inside(abs(y-.938)-.0025));} // bracelet
          if(id==6&&o==4){C=uC;cloth=0.;float t=y-(${SOL.toFixed(4)}),j=max(line(t-.115+vB.z*.25,.0022),line(t-.245+vB.z*.12,.0022)),g=inside(abs(vB.z-.01-(t-.2)*.22)-.0035)*step(.35,abs(vN0.x))*step(.13,t)*step(t,.24);C=mix(C,uB,j);C=mix(C,uK,g);glow=max(glow,g*1.5);}
          else if(id==9&&o==4){cloth=.2;C=uB;float g=line(y-(${SOL.toFixed(4)})-.03,.004);C=mix(C,uK,g);glow=max(glow,g*1.5);}
          else if(id==6&&o<4){ // bottes
            cloth=.55;C=uC;
            float lx=abs(x)-.095,t=y-(${SOL.toFixed(4)}),up=smoothstep(.25,.5,-vN0.z+vN0.y*.6);
            float q=abs(fract((t-vB.z*.35)/.04)-.5)*.04;
            float lace=up*inside(abs(lx)-.03)*step(.1,t-vB.z*.35)*step(t,.3)*step(-.115,vB.z);
            C=mix(C,mix(uC,vec3(0.),.2),lace*.5);C=mix(C,uK,lace*inside(abs(q-.02)-.0065));
            C=mix(C,uK,inside(abs(vB.z-.01-(t-.2)*.22)-.012)*step(.35,abs(vN0.x))*step(.09,t)*step(t,.27)); // bande
            C=mix(C,mix(uC,vec3(0.),.22),line(vB.z+.1-t*.4,.0025)*step(t,.14));
          }
          else if(id==9&&o<4){cloth=.5;float t=y-(${SOL.toFixed(4)});C=mix(uK,vec3(1.),.0);C=mix(C,vec3(1.),line(t-.03,.004));}
          if(id==7){
            cloth=uG<1.5?0.:1.;C=A;
            vec3 h=vB-vec3(0.,${HY.toFixed(4)},.002);
            if(uG<1.5){C=mix(vec3(1.),uK,step(length(h.yz-vec2(-.004,.01)),.03)*step(.13,abs(h.x)));C=mix(C,uA,step(.07,h.y));}
            else if(uG<2.5){float e=h.y-.018+h.z*.27;C=mix(C,uK,step(e,.0385)*inside(abs(e-.02)-.019));C*=1.-.16*ribs(atan(h.x,h.z)*26.);}
            else if(uG<3.5){float e=h.y-.026+h.z*.16;float b=step(.128,length(h))*step(0.,h.z)*step(h.y,.05);C=mix(uA,uK,max(b,inside(length(h.xz)-.013)));C=mix(C,D,(1.-b)*line(min(abs(h.x),abs(h.z-h.x*1.2)),.0012)*step(.01,e));}
            else if(uG<4.5){C=mix(uK,vec3(1.),line(h.y-.052+h.z*.22,.0035)*step(length(h),.133));}
            else if(uG<5.5)C=uK;
            else if(uG>7.5){ // masque de renard : grands pans, amandes pour les yeux, marques rouges
              cloth=.8;C=uA;float ax=abs(h.x),av=step(h.z,.02);
              vec2 pp=(abs(vN0.x)>.62?h.zy:h.xy)*13.;pp.x+=pp.y*.5;vec2 pi_=floor(pp),pf=fract(pp);float ph=step(1.,pf.x+pf.y);
              C*=.86+.2*hz(vec3(pi_*2.+ph,2.));
              vec2 q=vec2(ax-.056,h.y-.014-(ax-.056)*.5);float oe=length(q*vec2(1.,2.5))-.027,fr=step(h.z,-.06)*step(h.y,.09);
              C=mix(C,uB,fr*inside(oe-.013));C=mix(C,vec3(.01,.008,.014),fr*inside(oe));
              float ir=fr*inside(length(q*vec2(1.5,1.))-.0085);C=mix(C,uK,ir);glow=max(glow,ir*1.6);
              C=mix(C,uB,av*step(h.y,-.02)*step(.062,ax)*max(inside(abs(h.y+.046+(ax-.09)*.3)-.0048),inside(abs(h.y+.07+(ax-.09)*.35)-.0042))); // moustaches
              C=mix(C,uB,step(h.z,-.05)*step(.05,h.y)*inside(abs(h.x)*1.5+abs(h.y-.082)-.026)); // losange du front
              C=mix(C,uB,step(.1,h.y)*step(h.z,-.004)*inside(abs(ax-.074-(h.y-.09)*.22)+(h.y-.09)*.46-.034)); // creux des oreilles
              C=mix(C,uB*.9,step(.165,h.y));
              C=mix(C,vec3(.02,.015,.02),inside(h.z+.163)); // truffe
            }
            else if(uG>6.5){ // capuche mate, doublure sombre, liseré ; le croissant luit
              float e=length(h),cr=step(.146,h.z)*step(.1668,length(h.xy-vec2(0.,.0565)));cloth=.55;C=uA*(.75+.5*bz(vB*9.));
              float dedans=step(dot(vN0,normalize(h)),-.15)*(1.-cr);C=mix(C,uB*.35,dedans);
              float g=(1.-cr)*(1.-dedans)*smoothstep(.62,.68,vE)*step(h.z,.02);
              C=mix(C,uK,max(g,cr));cloth*=1.-max(g,cr);glow=max(glow,max(g*.6,cr*.95));}
            else{cloth=0.;C=uA;vec2 q=vec2(h.x,h.y-.015);float r=length(q),k=abs(fract(atan(q.x,q.y)*1.9099+.5)-.5)/1.9099*r,g=step(.09,h.z)*max(inside(k-.0045)*step(.158,r),line(r-.166,.0018)*step(.0,h.z));C=mix(C,uK,g);glow=max(glow,g*1.4);}
          }
          if(o>6){
            if(id==12){C=uA;cloth=1.;}else if(id==13){C=uB;cloth=o==8?1.:0.;}else if(id==14){C=uK;cloth=.7;}else if(id==15){C=vec3(.022,.03,.05);cloth=.9;}
            else if(id==16){C=o==9?uA:uC;cloth=0.;}else if(id==18){C=vec3(.02,.035,.07);cloth=.75;}
            else if(id==3){C=o==7?uB:vec3(.03,.04,.06);cloth=o==7?0.:.8;}
            else if(id==17){vec3 h=vB-vec3(0.,${HY.toFixed(4)},0.);glass=1.;C=mix(vec3(.008,.03,.08),vec3(.03,.16,.34),smoothstep(-.03,.05,h.y));
              float a=o==9?1.-smoothstep(0.,.0015,max(abs(abs(h.x)-.036)-.013,abs(h.y-.008)-.007)):o==7?line(h.y-.012-h.x*.0,.0022)*step(abs(h.x),.05):0.;C=mix(C,uK,a);glow=a*1.5;}
            if(o==7&&id==12){C=mix(C,uK,inside(abs(vB.z-.004)-.007)*step(.1,abs(x))*step(y,.93));}
            if(o==9&&(id==16)){float j=line(y-.72,.0012)+line(y-.33,.0012);C*=1.-.5*min(j,1.);}
          }
          C*=1.-.42*vE*cloth; // creux des coutures
          if(cloth>.8)C*=1.+.05*(sin(y*900.)*sin(atan(x,vB.z)*160.))*(1.-smoothstep(.3,1.,fwidth(y*900.)/3.14));
          if(id==1){
            vec3 h=vB-vec3(0.,${HY.toFixed(4)},.002);
            float a=atan(h.x,-h.z)*.121,f=step(h.z,.06);
            if(uG>7.5){C=uA;cloth=.8;}
            else if(uG>6.5){ // pas de visage : un disque noir, et la lumière qui déborde tout autour
              vec2 q=h.xy+vec2(0.,-.002);float r=length(q),av=step(h.z,-.02),an=atan(q.y,q.x);
              float fl=bz(vec3(cos(an)*3.2,sin(an)*3.2,uT*.45))*.6+bz(vec3(cos(an)*9.,sin(an)*9.,uT*.9))*.4;
              float co=av*step(.0595,r)*exp(-max(0.,r-.0595)*(130.-85.*fl)),an2=av*line(r-.0605,.0019);
              vec2 dm=q-.0605*vec2(cos(uT*.35+.8),sin(uT*.35+.8));
              float di=av*exp(-dot(dm,dm)*16000.);
              C=mix(vec3(.004,.004,.007),uA*.5,step(-.02,h.z));cloth=1.;
              mzE+=uK*(co*.75+an2*1.3)+mix(uK,vec3(1.),.7)*(an2*.7+di*2.2+co*co*.35);
            }else if(uG>5.5){ // un cadran pour visage : deux aiguilles, elles battent la seconde
              C=uA;vec2 q=h.xy+vec2(0.,.004);float r=length(q),av=step(h.z,-.02),an=atan(q.x,q.y);
              glass=av*inside(r-.09);C=mix(C,mix(vec3(.008,.02,.03),vec3(.03,.1,.12),smoothstep(-.02,.09,h.y)),glass);
              float k3=abs(fract(an*.63662+.5)-.5)/.63662*r,k12=abs(fract(an*1.9099+.5)-.5)/1.9099*r;
              glow=glass*max(inside(k12-.0013)*step(.074,r)*step(r,.083),inside(k3-.0028)*step(.066,r)*step(r,.083));
              float T=floor(uT)+min(1.,fract(uT)*9.),a1=T*.5236,a2=2.2+T*.0436;vec2 u1=vec2(sin(a1),cos(a1)),u2=vec2(sin(a2),cos(a2));
              float l1=dot(q,u1),l2=dot(q,u2);
              glow=max(glow,glass*max(inside(abs(dot(q,vec2(u1.y,-u1.x)))-.0034*(1.-l1*6.))*step(-.012,l1)*step(l1,.066),inside(abs(dot(q,vec2(u2.y,-u2.x)))-.0056*(1.-l2*6.))*step(-.01,l2)*step(l2,.045)));
              glow=max(glow,glass*inside(r-.0085));
              C=mix(C,uB,av*line(r-.095,.0042));C=mix(C,uK,glow);
            }else{
            float d=rbox(vec2(a,h.y+.004),vec2(.1,.037),.034);
            glass=f*inside(d);
            float k=f*line(d-.004,.004);
            C=mix(C,vec3(.012,.05,.16)+vec3(.02,.12,.3)*smoothstep(-.03,.04,h.y),glass);
            vec2 e=vec2(abs(a)-.034,h.y+.004);
            glow=glass*inside(length(e*vec2(1.,.52))-.0115);
            C=mix(C,vec3(1.),k*(1.-glass));
            C=mix(C,uK,glow);
            }
          }
          /* Surcouche mythique : la matière de l'arme part des mains et monte jusqu'au milieu du biceps. Son bord n'est jamais droit :
             éclats de cristal, coulures d'or ou éclaboussures. Le reste de la tenue, et la couleur d'équipe, ne changent pas. */
          if(uZ.x>.01&&(id==3||((id==2||id==10||(id==11&&y<1.2))&&abs(x)>.13))&&y<1.42){
            float cote=sign(x),an=atan(x-.2*cote,vB.z),d=y-.75+(x<0.?.05:0.),e,e0,n=bz(vB*vec3(26.,20.,26.));
            vec2 ro=vec2(cos(an),sin(an));vec4 k=vec4(0.);
            if(uZ.y<1.5){ // éclats : la frontière suit les facettes, quelques-unes se détachent devant
              k=cz(vB*24.+vec3(0.,0.,3.));e=uZ.x-d+(k.x-.5)*.23;
              e=min(e,k.w*.06-.0016+step(.02,e-.06));e0=e;
            }else if(uZ.y<2.5){ // coulures : de longues langues inégales, et des gouttes en avant
              float la=bz(vec3(ro*2.6,y*2.2+cote*5.)),fi=bz(vec3(ro*5.5,y*1.5+9.));
              e=uZ.x-d+(la-.5)*.24+pow(fi,2.5)*.2-.045;e0=e;
              float go=length(fract(vec2(an*2.6,y*15.))-.5-(vec2(hz(vec3(floor(vec2(an*2.6,y*15.)),2.)),hz(vec3(floor(vec2(an*2.6,y*15.)),5.)))-.5)*.5);
              float hg=hz(vec3(floor(vec2(an*2.6,y*15.)),8.));
              e=max(e,(.1+.13*hg-go)*.05-step(e,-.13)-step(hg,.45)); // gouttes
            }${Object.values(STYLES).map((s) => `else if(abs(uZ.y-${s.id}.)<.5){${s.bras.e}}`).join('')}else if(uZ.y>4.5){ // ombre : elle monte en langues qui brûlent au bord
              float la=bz(vec3(ro*2.8,y*5.-uT*.55))*.65+bz(vec3(ro*7.,y*13.-uT*1.2))*.35;
              e=uZ.x-d+(la-.5)*.3;e0=-1.;
            }else if(uZ.y>3.5){ // tuiles de céramique : elles se posent une à une
              vec2 g=vec2(an/6.2832*8.,y*25.);g.x+=.5*mod(floor(g.y),2.);vec2 c=floor(g),f=abs(fract(g)-.5);float yc=(c.y+.5)/25.-.75+(x<0.?.05:0.);
              c.x=mod(c.x,8.);k.x=hz(vec3(c,cote+3.));k.w=min((.5-f.x)*.037,(.5-f.y)*.04);
              e0=uZ.x-yc+(k.x-.5)*.24;e=min(e0,.05)*.3;e0=-1.;
            }else{ // éclaboussures : une vague qui tourne autour du bras, et des gouttelettes
              e=uZ.x-d+.055*sin(an*2.+y*17.+uT*1.1)+(bz(vec3(ro*3.,y*9.-uT*.25))-.5)*.2;e0=e;
              vec3 pg=vB*34.;float bg=length(fract(pg)-.5),hg=hz(floor(pg));
              e=max(e,(.26+.2*hg-bg)*.03-step(e,-.12)-step(hz(floor(pg)+3.),.62));
            }
            float w=fwidth(e)+1e-5;
            mz=smoothstep(-w,w,e);
            // le bord : une lèvre brillante au-dessus, une ombre portée juste en dessous
            float bord=smoothstep(.016,0.,e)*mz,omb=smoothstep(-.014,0.,e0)*(1.-mz);
            C*=1.-.45*omb;
            vec3 K,L;
            if(uZ.y<1.5){float a=k.x*.8+k.y*.3+uT*.03+abs(dot(normalize(vNormal),normalize(vViewPosition)))*.7;K=vec3(.7,.72,.92)+vec3(.3,.27,.1)*cos(6.2832*(a+vec3(.02,.36,.6)));K*=K*(.6+.55*k.z);float ar=1.-smoothstep(.015,.05,k.w);K=mix(K,vec3(1.),ar*.7);L=vec3(.85,.5,1.);mzR=.08;mzM=.35;mzE=K*(.1+.5*pow(max(0.,sin(k.y*50.+uT*1.4)),16.));}
            else if(uZ.y<2.5){K=vec3(1.,.53,.1);L=vec3(1.,.62,.12);mzR=.17+.12*n;mzM=.6;mzE=vec3(1.,.5,.08)*(.16+.55*smoothstep(.93,1.,sin(y*5.-uT*1.5+n*1.4)));}
            ${Object.values(STYLES).map((s) => `else if(abs(uZ.y-${s.id}.)<.5){${s.bras.k}}`).join('')}else if(uZ.y>4.5){K=vec3(.002,.002,.005);mzR=.75;mzM=0.;float f=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));vec3 pk=vB*58.+vec3(0.,uT*.35,0.);float h=hz(floor(pk));
              mzE=vec3(.85,.9,1.)*step(.9,h)*(1.-smoothstep(.06,.24,length(fract(pk)-.5)))*(.6+.6*sin(uT*2.+h*70.))+mix(vec3(1.,.42,.1),vec3(1.,.9,.7),pow(max(f,0.),5.))*pow(max(f,0.),3.)*1.5;L=mix(vec3(1.,.36,.06),vec3(1.,.84,.5),n)*2.6;}
            else if(uZ.y>3.5){K=mix(vec3(.74,.79,.82)*(.86+.18*k.x),vec3(.045,.06,.075),step(.8,k.x));L=vec3(.1,1.,.6);mzR=.14;mzM=.03;mzE=vec3(.1,1.,.62)*(1.-smoothstep(.0008,.0034,k.w))*(1.1+.9*smoothstep(.9,1.,sin(y*7.-uT*3.1416)));bord*=.25;}
            else{K=mix(vec3(.01,.05,.2),vec3(.02,.24,.5),bz(vB*9.+vec3(0.,-uT*.25,0.)));L=vec3(.2,.85,1.);float li=abs(bz(vB*22.+vec3(0.,-uT*.5,uT*.2))-.5);mzR=.1;mzM=.2;mzE=vec3(.15,.75,1.)*(1.-smoothstep(0.,.05,li))*.55;vec3 pk=vB*62.+vec3(0.,-uT*2.2,0.);mzE+=vec3(.6,1.,1.)*step(.9,hz(floor(pk)))*(1.-smoothstep(.1,.3,length(fract(pk)-.5)))*1.2;}
            C=mix(C,K,mz);mzE=mzE*mz+L*bord*.85;mzM*=mz;
            cloth*=1.-mz;
          }
          diffuseColor.rgb=C;
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(mix(roughnessFactor,.78,cloth),.12,glass),mzR,mz);',
      )
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(uO>5.5&&uO<6.5)normal=normalize(normal+plN*(1.-mz));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor*(1.-cloth),mzM,mz);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-cloth*.94;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {float f=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
         totalEmissiveRadiance+=(diffuseColor.rgb*.75+.1)*pow(max(f,0.),2.6)*mix(.5,.22,cloth)*(1.-glass*.6)+diffuseColor.rgb*.07*(1.-cloth)+uK*glow*.75+mzE;}`,
      );
  };
  m.customProgramCacheKey = () => 'corps13';
  m.userData.U = U;
  return m;
}
/* Fait gagner ou reculer la matière de l'arme sur les bras. stade : -1 rien, puis 0 à 3. L'arme rangée, elle reflue. */
const GAGNE = [0.13, 0.27, 0.42, 0.56], // main, avant-bras, coude, milieu du biceps
  MATIERE = { prisme: 1, dorure: 2, abysse: 3, contretemps: 4, ultime: 5, ...Object.fromEntries(Object.entries(STYLES).map(([n, s]) => [n, s.id])) };
export function contamine(A, style, stade, dt) {
  const z = A.userData.U.uZ.value,
    on = style && stade >= 0 && !(A.userData.U.uO.value === { contretemps: 4, papier: 6 }[style]), // la tenue de la collection est déjà faite de cette matière
    m = MATIERE[style] || 0;
  if (!on && z.x <= 0) return;
  if (on && z.y !== m) {
    // autre matière : l'ancienne se retire d'abord
    if (z.x > 0.05 && z.y) return void (z.x = Math.max(0, z.x - dt * 1.6));
    z.y = m;
  }
  const but = on ? GAGNE[stade] : 0;
  z.x += Math.max(-dt * 0.9, Math.min(dt * 0.42, but - z.x));
}
export function makeBody(root, bones, look) {
  const A = paint(look),
    me = new THREE.SkinnedMesh(shared(look.o | 0, look.g | 0), A),
    list = BONES.map((n) => bones[n]);
  me.castShadow = me.receiveShadow = true;
  me.frustumCulled = false;
  bodies.set(A, { me, o: look.o | 0, g: look.g | 0, lo: false });
  me.userData.skin = true;
  root.add(me);
  root.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(list, BONES.map((n) => REST[n].clone().invert())), // prettier-ignore
    upd = sk.update,
    mids = JOINT.flatMap(([u, l, j]) => ['L', 'R'].map((s) => [bones[u + s], bones[l + s], bones[j + s]]));
  sk.update = function () {
    // rotules et coudes : posés à mi-chemin des deux os, quel que soit ce qui les a bougés
    for (const [u, l, j] of mids) {
      u.matrixWorld.decompose(_jp, _jq, _js);
      l.matrixWorld.decompose(_jp, _jr, _js);
      j.matrixWorld.compose(_jp, _jq.slerp(_jr, 0.5), _js);
    }
    upd.call(this);
  };
  me.bind(sk, new THREE.Matrix4());
  return A;
}

/* Zones touchées affichées par-dessus le corps, pour vérifier en solo. Couleur : tête, buste, membres. */
const HC = { head: '#ffd21f', body: '#37e08a', belly: '#37e08a', arm: '#58c7ff', leg: '#58c7ff' };
const hm = {};
export function showHit(m, on) {
  if (!!m.hit === on) return;
  if (!on) {
    m.hit.forEach((q) => {
      q.removeFromParent();
      q.geometry.dispose();
    });
    m.hit = null;
    return;
  }
  m.hit = HB.map(([n, ax, ay, az, bx, by, bz, r, z]) => {
    const a = V(ax, ay, az),
      b = V(bx, by, bz),
      d = b.clone().sub(a),
      q = new THREE.Mesh(
        new THREE.CapsuleGeometry(r, d.length(), 5, 12),
        (hm[z] ||= new THREE.MeshBasicMaterial({
          color: HC[z],
          wireframe: true,
          transparent: true,
          opacity: 0.5,
          depthTest: false,
        })),
      );
    q.position.copy(a).lerp(b, 0.5);
    q.quaternion.setFromUnitVectors(up, d.normalize());
    q.renderOrder = 5;
    m.b[n].add(q);
    return q;
  });
}
