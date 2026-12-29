/* Mains articulées, pour l'arme de mêlée et les armes à feu (prises.js) : cinq doigts de trois phalanges, posés sur la paume du corps (body.js cache alors
   ses doigts moulés). Repère de la main : y le long des doigts, -z côté pouce, +x côté paume à droite, -x à gauche.
   Une posture donne quinze rotations. Chaque doigt la rejoint à sa vitesse : l'index d'abord, l'auriculaire en dernier. */
import * as THREE from 'three';
import { formeMain } from './main-forme.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  Y = V(0, 1, 0),
  X = V(1, 0, 0),
  Z = V(0, 0, 1),
  RAD = Math.PI / 180,
  rot = (ax, d) => new THREE.Quaternion().setFromAxisAngle(ax, d * RAD);
// base de chaque doigt, longueurs, rayons : pouce, index, majeur, annulaire, auriculaire
const DOIGTS = [
  { p: [0.012, 0.012, -0.028], l: [0.045, 0.034, 0.02], r: [0.0205, 0.0178, 0.0165, 0.0148] },
  { p: [-0.004, 0.062, -0.031], l: [0.04, 0.03, 0.022], r: [0.0178, 0.0162, 0.0152, 0.0138] },
  { p: [-0.005, 0.066, -0.0105], l: [0.043, 0.033, 0.024], r: [0.018, 0.0164, 0.0153, 0.0138] },
  { p: [-0.004, 0.063, 0.01], l: [0.04, 0.031, 0.023], r: [0.0174, 0.0158, 0.0148, 0.0134] },
  { p: [-0.003, 0.056, 0.0295], l: [0.032, 0.024, 0.02], r: [0.0158, 0.0143, 0.0133, 0.0122] },
];
/* ----- postures ----- */
const doigt = (a, b, c, s = 0) => [rot(X, s).multiply(rot(Z, -a)), rot(Z, -b), rot(Z, -c)];
const pouce = (d1, d2, d3) => {
  const n = [d1, d2, d3].map((d) => V(...d).normalize()),
    q1 = new THREE.Quaternion().setFromUnitVectors(Y, n[0]),
    q2 = new THREE.Quaternion().setFromUnitVectors(n[0], n[1]).multiply(q1),
    q3 = new THREE.Quaternion().setFromUnitVectors(n[1], n[2]).multiply(q2);
  return [q1, q1.clone().invert().multiply(q2), q2.clone().invert().multiply(q3)];
};
const PC = pouce([0.62, 0.6, -0.5], [0.72, 0.62, 0.3], [0.45, 0.25, 0.86]), // replié sur les doigts
  PO = pouce([0.42, 0.62, -0.66], [0.36, 0.82, -0.44], [0.26, 0.93, -0.26]), // ouvert
  PP = pouce([0.7, 0.55, -0.46], [0.74, 0.66, 0.05], [0.5, 0.86, 0.1]), // face à l'index
  PL = pouce([0.4, 0.78, -0.48], [0.22, 0.97, -0.1], [0.14, 0.99, 0.05]); // le long du manche
export const POSES = {
  poing: [PC, doigt(46, 68, 54), doigt(48, 70, 56), doigt(50, 72, 58), doigt(52, 74, 58)],
  /* Une prise par arme de mêlée, calculée : chaque phalange touche le manche, aucune n'y entre, et le pouce appuie dessus. */
  t0: [pouce([0.51, 0.51, -0.69], [0.61, 0.79, -0.03], [-0.11, 0.99, 0.12]), doigt(20, 55, 38, -5), doigt(25, 78, 18, 1), doigt(43, 61, 36, 2), doigt(53, 38, 37, 1)],
  t1: [pouce([0.27, 0.47, -0.84], [0.36, 0.89, -0.29], [-0.04, 0.93, 0.36]), doigt(60, 53, 65, 1), doigt(11, 68, 33, -2), doigt(30, 69, 43, 2), doigt(49, 44, 40, 1)],
  t2: [pouce([0.49, 0.52, -0.7], [0.52, 0.85, 0.02], [-0.12, 0.99, 0.09]), doigt(31, 44, 57, -4), doigt(21, 82, 20, 0), doigt(39, 64, 48, 1), doigt(45, 40, 43, 2)],
  t3: [pouce([0.55, 0.51, -0.66], [0.6, 0.8, -0.02], [-0.1, 0.97, 0.22]), doigt(15, 58, 37, -6), doigt(27, 74, 17, 0), doigt(40, 66, 31, 2), doigt(48, 43, 33, 2)],
  // papillon en vol : le pouce plaque le manche fixe contre la paume, les doigts tendus derrière laissent passer le reste
  vol: [pouce([0.74, 0.35, -0.57], [0.62, 0.65, 0.43], [-0.18, 0.23, 0.96]), doigt(0, 5, 5, -6), doigt(1, 6, 6, 0), doigt(2, 9, 8, 6), doigt(4, 13, 10, 13)],
  // moulinet : la main à plat, pouce écarté, l'arme roule devant la paume
  volte: [pouce([-0.08, 0.5, -0.86], [-0.02, 0.72, -0.69], [0.02, 0.87, -0.5]), doigt(2, 6, 5, -6), doigt(3, 8, 6, 0), doigt(4, 11, 8, 6), doigt(5, 14, 10, 13)],
  // moulinet au bout des doigts : le manche pincé entre le pouce et l'index, les autres doigts tendus derrière
  moulin: [pouce([0.62, 0.78, -0.05], [0.5, 0.86, 0], [0.1, 0.99, 0]), doigt(0, 3, 3, -4), doigt(2, 6, 5, 2), doigt(4, 11, 8, 8), doigt(5, 14, 10, 14)],
  // les mêmes, doigts au repos : ils se courbent dès que le couteau n'est plus devant eux
  panier: [pouce([-0.02, 0.55, -0.83], [0.16, 0.78, -0.6], [0.26, 0.9, -0.34]), doigt(14, 27, 20, -7), doigt(17, 31, 23, 0), doigt(21, 35, 25, 6), doigt(26, 38, 27, 14)],
  // l'index sert d'axe, les autres se replient pour laisser le champ libre
  axe: [pouce([0.2, 0.62, -0.76], [0.26, 0.8, -0.54], [0.3, 0.9, -0.3]), doigt(2, 4, 4, -4), doigt(42, 40, 26, 3), doigt(47, 44, 28, 9), doigt(50, 44, 30, 17)],
  // la gauche porte la lame à plat sur les doigts
  berce: [pouce([0.3, 0.55, -0.78], [0.32, 0.75, -0.58], [0.3, 0.88, -0.36]), doigt(6, 16, 14, -7), doigt(6, 18, 15, -1), doigt(9, 21, 17, 5), doigt(13, 25, 20, 12)],
  pince: [PP, doigt(46, 50, 26, -3), doigt(20, 24, 16, 1), doigt(12, 18, 12, 7), doigt(6, 14, 10, 15)],
  // autour d'un chargeur ou d'une cartouche
  saisie: [PP, doigt(26, 40, 26, -3), doigt(30, 44, 28), doigt(33, 46, 28, 3), doigt(36, 46, 28, 8)],
  ouverte: [PO, doigt(8, 14, 10, -8), doigt(10, 16, 11, -1), doigt(14, 19, 13, 6), doigt(19, 22, 15, 14)],
  repos: [PO, doigt(20, 26, 18, -5), doigt(26, 33, 23), doigt(32, 38, 27, 4), doigt(37, 42, 30, 10)],
  // paume et doigts à plat sur une paroi : rien ne dépasse du côté de la paume
  mur: [pouce([-0.02, 0.62, -0.78], [0.02, 0.8, -0.6], [0.02, 0.9, -0.43]), doigt(0, 2, 2, -8), doigt(0, 2, 2, -1), doigt(0, 3, 2, 6), doigt(1, 4, 3, 14)],
  plat: [PO, doigt(3, 5, 4, -2), doigt(4, 6, 5), doigt(12, 20, 14, 3), doigt(20, 28, 20, 7)],
};
const miroir = (q) => new THREE.Quaternion(q.x, -q.y, -q.z, q.w),
  gauche = (p) => p.map((d) => d.map(miroir)),
  GAUCHE = Object.fromEntries(Object.entries(POSES).map(([k, p]) => [k, gauche(p)]));
/* Une posture sur mesure. t : les trois directions du pouce ; d : [base, milieu, bout, écart] de chaque doigt, en degrés.
   Toujours décrite comme pour une main droite, la gauche en est le reflet. */
export const posture = (t, d, droite) => {
  const p = [pouce(...t), ...d.map((q) => doigt(...q))];
  return droite ? p : gauche(p);
};

/* ----- forme : une main d'un seul tenant, paume comprise (main-forme.js) ----- */
const forme = {},
  geometrie = (sd) => (forme[sd] ||= formeMain(sd, DOIGTS, PO, !!window.__FACETTES, window.__TOURS || 1));
const VIT = [21, 27, 24, 20.5, 17]; // pouce, index... auriculaire
const _q = new THREE.Quaternion();
/* Une main : os accrochés à celui de la paume. maj(pose A, pose B, mélange, dt, vivacité, vague, souffle).
   Une pose est un nom de POSES ou un objet de posture(). souffle : ce qui reste du tremblement naturel, presque rien sur une arme tenue. */
export function creeMain(os, matiere, droite) {
  const sd = droite ? 1 : -1,
    lib = droite ? POSES : GAUCHE,
    me = new THREE.SkinnedMesh(geometrie(sd), matiere),
    B = [];
  DOIGTS.forEach((D) => {
    let pa = me,
      at = V(D.p[0] * sd, D.p[1], D.p[2]);
    for (let j = 0; j < 3; j++) {
      const b = new THREE.Bone();
      b.position.copy(at);
      pa.add(b);
      B.push(b);
      pa = b;
      at = V(0, D.l[j], 0);
    }
  });
  const paume = new THREE.Bone();
  me.add(paume);
  me.updateMatrixWorld(true);
  me.bind(new THREE.Skeleton([...B, paume]), new THREE.Matrix4());
  me.castShadow = me.receiveShadow = true;
  me.frustumCulled = false;
  me.userData.keep = true;
  os.add(me);
  const cur = lib.repos.flat().map((q) => q.clone()),
    ph = Math.random() * 9;
  let t = 0;
  return {
    me,
    maj(a, b, k, dt, viv = 1, vague = null, souffle = 1) {
      t += dt;
      const A = lib[a] || a,
        C = lib[b] || b;
      for (let d = 0; d < 5; d++) {
        const e = 1 - Math.exp(-VIT[d] * viv * dt),
          w = vague ? vague(d) : k,
          // un doigt n'est jamais tout à fait immobile
          fr = (1.6 * Math.sin(t * 1.35 + d * 1.1 + ph) + 1.1 * Math.sin(t * 2.6 + d * 2.3)) * RAD * souffle;
        for (let j = 0; j < 3; j++) {
          const i = d * 3 + j;
          _q.copy(A[d][j]).slerp(C[d][j], w);
          cur[i].slerp(_q, e);
          B[i].quaternion.copy(cur[i]);
          if (j === 0 && d) B[i].quaternion.multiply(_q.setFromAxisAngle(Z, fr * sd));
        }
      }
    },
  };
}
