/* Prototype : le mode « Éjection ». Les tirs poussent au lieu de blesser : on marque en faisant tomber les autres dans le vide.
   Il a sa carte à lui, « Les Plateaux », que les autres modes ne proposent pas. */
import { prep } from './level.js';
export const MODE = {
  n: 'Éjection',
  d: 'Les tirs poussent au lieu de blesser. Tous contre tous sur des plateaux au-dessus de l’eau : fais tomber les autres. Une chute donne le point au dernier qui a poussé. Premier à 10',
  target: 10,
  time: 420,
  back: 1,
  solo: 1,
};
export const EJ = {
  sol: 7, // hauteur des plateaux
  vide: 1.5, // plus bas, c'est perdu
  force: 0.115, // vitesse donnée par point de dégât (m/s)
  max: 13, // par coup
  total: 17, // en tout
  leve: 38, // à partir de tant de dégâts d'un coup, on décolle
  saut: 4.6,
  credit: 7, // secondes pendant lesquelles une chute compte pour le dernier qui a poussé
};
// e : poussée en cours, d : dégâts du coup, dir : sens. Rend la nouvelle poussée.
export function pousse(e, d, dir) {
  const l = Math.hypot(dir.x, dir.z) || 1,
    v = Math.min(EJ.max, d * EJ.force),
    x = (e?.x || 0) + (dir.x / l) * v,
    z = (e?.z || 0) + (dir.z / l) * v,
    n = Math.hypot(x, z),
    k = n > EJ.total ? EJ.total / n : 1;
  return { x: x * k, z: z * k };
}
/* Un plateau central, quatre autour, des passerelles étroites entre eux. Demi-tour pour demi-tour, tout est pareil. */
let faite = null;
export function carte() {
  if (faite) return faite;
  const Y = EJ.sol,
    boxes = [],
    q = (x1, x2, z1, z2, y1, y2, t, c) => boxes.push({ x1, x2, z1, z2, y1, y2, t, ...(c ? { c } : {}) }),
    q2 = (x1, x2, z1, z2, ...r) => (q(x1, x2, z1, z2, ...r), q(-x2, -x1, -z2, -z1, ...r));
  q(-7.5, 7.5, -7.5, 7.5, Y - 1, Y, 'floor');
  q2(-5, 5, 14, 22, Y - 1, Y, 'floor', 'plat1'); // nord et sud
  q2(14, 22, -5, 5, Y - 1, Y, 'floor', 'plat2'); // est et ouest
  // passerelles vers le centre, décalées : pas de ligne droite d'un bout à l'autre
  q2(1, 3.4, 7.5, 14, Y - 0.5, Y, 'floor', 'pont');
  q2(7.5, 14, -3.4, -1, Y - 0.5, Y, 'floor', 'pont');
  // et deux raccourcis dans les angles
  q2(5, 14.6, 14.6, 16.6, Y - 0.5, Y, 'floor', 'pont');
  q2(14.6, 16.6, 5, 14.6, Y - 0.5, Y, 'floor', 'pont');
  // de quoi s'abriter, et un mur contre lequel on ne tombe pas
  q(-1.6, 1.6, -0.5, 0.5, Y, Y + 2.6, 'high', 'mur');
  q2(-5.4, -3.4, 3.4, 4, Y, Y + 1.2, 'low');
  q2(4.6, 5.2, 2.6, 5, Y, Y + 1.2, 'low');
  q2(-2.6, -0.4, 17.6, 18.2, Y, Y + 1.2, 'low');
  q2(3, 3.6, 18.6, 21, Y, Y + 2.2, 'high', 'mur');
  q2(17.6, 18.2, 0.4, 2.6, Y, Y + 1.2, 'low');
  q2(18.6, 21, -3.6, -3, Y, Y + 2.2, 'high', 'mur');
  // piliers
  q(-2, 2, -2, 2, -1, Y - 1, 'high', 'mur');
  q2(-1.2, 1.2, 16.8, 19.2, -1, Y - 1, 'high', 'mur');
  q2(16.8, 19.2, -1.2, 1.2, -1, Y - 1, 'high', 'mur');
  prep(boxes);
  const d = (x, z, a) => [x, Y, z, a],
    // dix départs ; leurs demi-tours servent aussi
    ffa = [d(-4, 20.5, 0), d(20.5, -1.5, Math.PI / 2), d(6, 6.4, Math.PI / 4), d(-6.2, -0.5, -Math.PI / 2), d(1.5, 15.2, 0), d(15.2, 3.8, Math.PI / 2), d(-3, -6.4, Math.PI), d(-15.4, 0.8, -Math.PI / 2), d(-1, -20.8, Math.PI), d(-20.8, -4.2, -Math.PI / 2)];
  return (faite = {
    n: 'Les Plateaux',
    i: -1,
    f: 0,
    vide: EJ.vide,
    boxes,
    glass: [],
    lim: { x1: -46, x2: 46, z1: -46, z2: 46 },
    spawns: [ffa.slice(0, 5), ffa.slice(5)],
    extra: [],
    ffa,
    bars: [],
    angles: [],
    zones: [],
    col: { floor: '#58b4ea', plat1: '#ffcfa6', plat2: '#a6e6d3', pont: '#ffffff', mur: '#f4fbff', high: '#f4fbff', low: '#27bfd9', wall: '#d6effb' },
  });
}
