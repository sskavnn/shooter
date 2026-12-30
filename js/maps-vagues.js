/* Les maps des Vagues, faites pour ce mode seul. Centrées en (0, 0), sol plat, trois hauteurs (0 ; 3,2 ; 6,2 m).
   - les bots n'entrent que par les portes rouges, loin du départ ; certaines n'ouvrent qu'à partir d'une vague (des) ;
   - on part ensemble au même endroit, à 18 m au moins de toutes les portes ;
   - chaque hauteur a au moins deux accès : aucun poste n'est sûr, on finit toujours par bouger.
   Si une map change, il faut réapprendre leurs figures aux bots : outils/figures.mjs. */
import { prep } from './level.js';
import { FIGURES } from './gestes-vagues.js';
const COL = {
  floor: '#58b4ea', wall: '#d6effb', rouge: '#ff5a2c', nuit: '#5a1c10', place: '#f4fbff', mur: '#f4fbff', dalle: '#ffffff',
  toitA: '#ffcfa6', toitB: '#a6e6d3', toitC: '#ffb3c1', low: '#27bfd9',
}; // prettier-ignore
const HX = 28,
  HZ = 23,
  HAUT = 9;

function kit() {
  const boxes = [],
    deco = [],
    bars = [],
    angles = [],
    portes = [],
    signes = [],
    zones = [];
  const q = (x1, x2, z1, z2, y1, y2, t, c) => boxes.push({ x1, x2, z1, z2, y1, y2, t, ...(c ? { c } : {}) }),
    k = {
      q,
      // demi-tour ; miroir est-ouest ; les quatre coins
      q2: (x1, x2, z1, z2, ...r) => (q(x1, x2, z1, z2, ...r), q(-x2, -x1, -z2, -z1, ...r)),
      qx: (x1, x2, ...r) => (q(x1, x2, ...r), q(-x2, -x1, ...r)),
      q4: (x1, x2, z1, z2, ...r) => (k.qx(x1, x2, z1, z2, ...r), k.qx(x1, x2, -z2, -z1, ...r)),
      peint: (x1, x2, z1, z2, c) => deco.push({ x1, x2, z1, z2, y1: 0, y2: 0.03, t: 'plat', c }),
      // escalier collé à un palier de 3,2 m dont le bord est en x ; il descend vers sens
      esc(x, sens, z1, z2) {
        for (let i = 0; i < 9; i++) {
          const u = x + sens * i * 0.42,
            v = x + sens * (i + 1) * 0.42;
          q(Math.min(u, v), Math.max(u, v), z1, z2, 0, 3.2 - (i + 1) * 0.31, 'stair');
        }
      },
      /* Porte rouge : ax est la normale au mur, sens le côté, m la place le long du mur, w la demi-largeur, des la première vague
         où elle sert. */
      porte(ax, sens, m, { w = 2.4, des = 1 } = {}) {
        const at = sens * (ax === 'x' ? HX : HZ),
          n = portes.length + 1,
          r = (u, v, p, e, y1, y2, c, t = 'high') => {
            const a = at - sens * e,
              b = at - sens * p,
              l = [Math.min(a, b), Math.max(a, b)],
              o = [m + u, m + v];
            q(...(ax === 'x' ? [...l, ...o] : [...o, ...l]), y1, y2, t, c);
          };
        r(-w - 0.6, -w, 0, 0.9, 0, 3.4, 'rouge');
        r(w, w + 0.6, 0, 0.9, 0, 3.4, 'rouge');
        r(-w - 0.6, w + 0.6, 0, 0.9, 3.4, 4.8, 'rouge');
        r(-w, w, 0, 0.12, 0, 3.4, 'nuit');
        const a = at - sens * 4.2,
          b = at - sens * 0.9;
        k.peint(...(ax === 'x' ? [Math.min(a, b), Math.max(a, b), m - w, m + w] : [m - w, m + w, Math.min(a, b), Math.max(a, b)]), 'rouge');
        const yaw = ax === 'x' ? (sens * Math.PI) / 2 : sens > 0 ? 0 : Math.PI;
        // deux places devant la porte, pour deux bots de suite
        for (const e of [-1, 1]) portes.push({ x: ax === 'x' ? at - sens * 1.7 : m + e, z: ax === 'x' ? m + e : at - sens * 1.7, y: 0, yaw, des, n });
        signes.push({ n: des > 1 ? 'Vague ' + des : '', ax, at: at - sens * 0.92, m, sens: -sens, y: 4.1 });
      },
      barre(ax, x, z, h) {
        bars.push({ ax, x, z, y: 5.9, h });
        for (const s of [-1, 1]) {
          const u = x + (ax === 'x' ? s * (h + 0.2) : 0),
            v = z + (ax === 'z' ? s * (h + 0.2) : 0);
          q(u - 0.2, u + 0.2, v - 0.2, v + 0.2, 0, 6.3, 'high', 'mur');
        }
      },
      angle: (x, z, sx, sz) => angles.push({ x, z, sx, sz, y: 2.6 }),
      lieu: (n, x1, x2, z1, z2, y = -1) => zones.push([n, x1, x2, z1, z2, y]),
    };
  return Object.assign(k, { boxes, deco, bars, angles, portes, signes, zones });
}

export const CARTES = [
  {
    id: 'fort',
    n: 'Le Fort',
    d: 'Une plateforme à tenir au milieu, attaquée des quatre coins',
    departs: [[-4, 3.2, -3, 0], [4, 3.2, -3, 0], [-4, 3.2, 3, Math.PI], [4, 3.2, 3, Math.PI]],
    make({ q, q2, qx, q4, peint, esc, porte, barre, angle, lieu }) {
      peint(-13, 13, -11.5, 11.5, 'place');
      porte('x', 1, -15);
      porte('x', -1, 15);
      porte('x', 1, 15, { des: 2 });
      porte('x', -1, -15, { des: 2 });
      porte('z', 1, 0, { des: 4 });
      porte('z', -1, 0, { des: 4 });
      // la plateforme : deux escaliers, deux caisses pour grimper, un parapet troué des quatre côtés
      q(-7, 7, -6, 6, 2.9, 3.2, 'plat', 'toitB');
      q4(6.4, 6.8, 5.4, 5.8, 0, 2.9, 'high', 'mur');
      q(-1.6, 1.6, -1.6, 1.6, 0, 2.9, 'block', 'mur');
      q(-1.6, 1.6, -1.6, 1.6, 3.2, 5.6, 'roof', 'toitA');
      q4(2.4, 7, 5.7, 6, 3.2, 4.3, 'low', 'mur');
      q2(6.7, 7, 0.4, 5.7, 3.2, 4.3, 'low', 'mur');
      esc(7, 1, -3.6, -0.6);
      esc(-7, -1, 0.6, 3.6);
      q2(-1.2, 1.2, 6.6, 8.4, 0, 1.6, 'low');
      // quatre maisons : deux reliées au fort par une barre, deux avec leur escalier
      q4(13.5, 19.5, 7.4, 12.6, 0, 3.2, 'roof', 'toitC');
      q4(17.6, 19.5, 7.4, 9.4, 3.2, 4.3, 'low', 'mur');
      esc(13.5, -1, 8.6, 11.4);
      esc(-13.5, 1, -11.4, -8.6);
      barre('z', 10.2, 5.2, 1.4);
      barre('z', -10.2, -5.2, 1.4);
      // couverts au sol, décalés pour couper les longues lignes de tir
      q4(16.5, 17.1, 2, 4.8, 0, 1.2, 'low');
      q4(22.4, 25, 4.6, 5.2, 0, 1.2, 'low');
      q4(6, 9, 15, 15.6, 0, 1.2, 'low');
      q2(-3.4, -0.6, 13.2, 13.8, 0, 1.2, 'low');
      q4(10.4, 11, 17.4, 20.6, 0, 2.3, 'high', 'mur');
      q2(24.6, 25.2, -3.2, 3.2, 0, 6.2, 'run');
      q2(12, 14, -1, 1, 0, 2.3, 'high', 'mur');
      angle(13.5, 7.4, -1, -1);
      angle(-13.5, -7.4, 1, 1);
      lieu('Le fort', -7, 7, -6, 6, 3);
      lieu('Sous le fort', -7, 7, -6, 6);
      for (const [n, x, z] of [['Maison nord-est', 1, -1], ['Maison sud-est', 1, 1], ['Maison sud-ouest', -1, 1], ['Maison nord-ouest', -1, -1]]) lieu(n, x > 0 ? 13 : -20, x > 0 ? 20 : -13, z > 0 ? 7 : -13, z > 0 ? 13 : -7); // prettier-ignore
    },
  },
  {
    id: 'lignes',
    n: 'Les Trois Lignes',
    d: 'Les bots poussent depuis le fond, on recule de ligne en ligne',
    departs: [[-4.5, 0, -6, Math.PI], [4.5, 0, -6, Math.PI], [-1.5, 0, -7.5, Math.PI], [1.5, 0, -7.5, Math.PI]],
    make({ q, qx, peint, esc, porte, barre, angle, lieu }) {
      peint(-28, 28, -23, -9.4, 'place');
      porte('z', 1, -18);
      porte('z', 1, 18);
      porte('z', 1, 0, { w: 3.4, des: 2 });
      // à la fin, ils contournent : impossible de rester au dernier balcon
      porte('x', 1, 7.5, { des: 3 });
      porte('x', -1, 7.5, { des: 3 });
      porte('x', 1, -12, { des: 5 });
      porte('x', -1, -12, { des: 5 });
      // ligne 1 : murets, et deux blocs
      qx(2.6, 7.4, 9.6, 10.2, 0, 1.2, 'low');
      qx(10.6, 14.8, 9.6, 10.2, 0, 1.2, 'low');
      qx(18.8, 22, 9.6, 10.2, 0, 1.2, 'low');
      qx(15.4, 18.2, 9.4, 12, 0, 2.3, 'high', 'mur');
      q(-1.4, 1.4, 14, 14.6, 0, 1.2, 'low');
      // ligne 2 : deux maisons, un pont entre elles
      qx(9, 18, -3.6, 3, 0, 3.2, 'roof', 'toitA');
      qx(14, 18, -3.6, 0, 3.2, 6.2, 'roof', 'toitC');
      q(-9, 9, -0.6, 2.4, 2.9, 3.2, 'plat', 'dalle');
      qx(2.4, 9, 2.1, 2.4, 3.2, 4.3, 'low', 'mur');
      qx(9, 13, 2.7, 3, 3.2, 4.3, 'low', 'mur');
      q(-1, 1, 0.4, 1.4, 0, 2.9, 'high', 'mur');
      esc(9, -1, -3.6, -0.8);
      esc(-9, 1, -3.6, -0.8);
      qx(18, 21, 0.6, 3, 0, 1.6, 'low');
      qx(23.2, 26, -2, -1.4, 0, 1.2, 'low');
      // ligne 3 : le dernier balcon, avec un escalier de chaque côté et un au milieu
      qx(8, 28, -23, -17, 0, 3.2, 'roof', 'toitB');
      q(-8, 8, -19.6, -17, 2.9, 3.2, 'plat', 'dalle');
      qx(3.4, 14.8, -17.3, -17, 3.2, 4.3, 'low', 'mur');
      qx(21.4, 26, -17.3, -17, 3.2, 4.3, 'low', 'mur');
      qx(19, 21, -17, -14, 0, 3.2, 'plat', 'dalle');
      esc(19, -1, -17, -14);
      esc(-19, 1, -17, -14);
      qx(3.4, 6, -23, -21.6, 0, 1.6, 'low');
      qx(5, 8.4, -10.8, -10.2, 0, 1.2, 'low');
      q(-1.6, 1.6, -12.6, -12, 0, 1.2, 'low');
      qx(11, 14, -11.6, -11, 0, 1.2, 'low');
      qx(27.4, 28, -4, 3.6, 0, 6.2, 'run');
      barre('z', 12, -7.2, 1.4);
      barre('z', -12, -7.2, 1.4);
      angle(9, 3, -1, 1);
      angle(-9, 3, 1, 1);
      lieu('Première ligne', -28, 28, 6, 13);
      lieu('Le pont', -9, 9, -0.6, 2.4, 3);
      lieu('Deuxième ligne', -28, 28, -4, 6);
      lieu('Dernier balcon', -28, 28, -23, -17, 3);
      lieu('Troisième ligne', -28, 28, -23, -4);
    },
  },
  {
    id: 'boucle',
    n: 'La Boucle',
    d: 'Un anneau de toits autour d’une place : on ne s’arrête jamais',
    departs: [[-1, 0, -1, 0], [1, 0, -1, 0], [-1, 0, 1, Math.PI], [1, 0, 1, Math.PI]],
    make({ q, q2, qx, q4, peint, esc, porte, barre, angle, lieu }) {
      peint(-11.5, 11.5, -9.5, 9.5, 'place');
      porte('x', 1, 0, { w: 2.6 });
      porte('x', -1, 0, { w: 2.6 });
      porte('z', 1, -12, { des: 2 });
      porte('z', -1, 12, { des: 2 });
      porte('z', 1, 12, { des: 4 });
      porte('z', -1, -12, { des: 4 });
      // l'anneau : quatre immeubles d'angle, quatre passerelles
      q4(12.5, 21, 8.4, 15.6, 0, 3.2, 'roof', 'toitB');
      q4(17, 21, 11.6, 15.6, 3.2, 6.2, 'roof', 'toitC');
      q2(-5, 5, 10.5, 13.5, 2.9, 3.2, 'plat', 'toitA');
      q4(4.4, 4.8, 10.7, 11.1, 0, 2.9, 'high', 'mur');
      q4(4.4, 4.8, 12.9, 13.3, 0, 2.9, 'high', 'mur');
      q2(15, 18, -3.4, 3.4, 2.9, 3.2, 'plat', 'toitA');
      q4(15.2, 15.6, 2.8, 3.2, 0, 2.9, 'high', 'mur');
      q4(17.4, 17.8, 2.8, 3.2, 0, 2.9, 'high', 'mur');
      // d'une passerelle à l'immeuble : barre orange d'un côté, mur vert de l'autre
      barre('z', 8.75, 12, 1.5);
      barre('z', -8.75, -12, 1.5);
      q2(-12.5, -5, 13.7, 14.3, 3.2, 6.4, 'run');
      q2(-12.3, -11.9, 13.8, 14.2, 0, 3.2, 'high', 'mur');
      q2(-5.6, -5.2, 13.8, 14.2, 0, 3.2, 'high', 'mur');
      q2(18.2, 18.6, 3.4, 8.4, 3.2, 6.4, 'run');
      q2(18.2, 18.6, 5.6, 6.2, 0, 3.2, 'high', 'mur');
      // tour du milieu : le départ
      q(-2, 2, -2, 2, 2.9, 3.2, 'plat', 'dalle');
      q4(1.5, 1.9, 1.5, 1.9, 0, 2.9, 'high', 'mur');
      // un escalier par immeuble, vers la place
      esc(12.5, -1, 8.6, 11.4);
      esc(-12.5, 1, -11.4, -8.6);
      esc(12.5, -1, -11.4, -8.6);
      esc(-12.5, 1, 8.6, 11.4);
      q2(20.4, 22.8, 5.8, 8.4, 0, 1.6, 'low');
      q4(6, 6.6, 3, 6, 0, 1.2, 'low');
      q2(-3, 0.4, 6.4, 7, 0, 1.2, 'low');
      q2(23.4, 26, 3.6, 4.2, 0, 1.2, 'low');
      q2(23.4, 26, -4.2, -3.6, 0, 1.2, 'low');
      q4(3, 6, 17.6, 18.2, 0, 1.2, 'low');
      q2(9.6, 11.2, -1.2, 1.2, 0, 2.3, 'high', 'mur');
      angle(12.5, 15.6, -1, 1);
      angle(-12.5, -15.6, 1, -1);
      lieu('La tour', -2, 2, -2, 2, 3);
      lieu('La place', -11.5, 11.5, -9.5, 9.5);
      lieu('Les toits', -21, 21, -16, 16, 3);
    },
  },
];
const faites = [];
export function carte(i) {
  if (faites[i]) return faites[i];
  const M = CARTES[i],
    K = kit(),
    e = 0.6;
  M.make(K);
  const boxes = [{ x1: -HX - e, x2: HX + e, z1: -HZ - e, z2: HZ + e, y1: -1, y2: 0, t: 'floor' }, ...K.boxes];
  for (const [x1, x2, z1, z2] of [[-HX - e, HX + e, -HZ - e, -HZ], [-HX - e, HX + e, HZ, HZ + e], [-HX - e, -HX, -HZ, HZ], [HX, HX + e, -HZ, HZ]]) boxes.push({ x1, x2, z1, z2, y1: 0, y2: HAUT, t: 'wall' }); // prettier-ignore
  prep(boxes);
  return (faites[i] = {
    i,
    n: M.n,
    d: M.d,
    vague: true,
    boxes,
    deco: K.deco,
    signes: K.signes,
    glass: [],
    lim: { x1: -HX, x2: HX, z1: -HZ, z2: HZ },
    x1: -HX,
    x2: HX,
    z1: -HZ,
    z2: HZ,
    departs: M.departs,
    portes: K.portes,
    figures: FIGURES[M.id] || [],
    bars: K.bars,
    angles: K.angles,
    zones: K.zones,
    col: COL,
    fen: ['toitA', 'toitB', 'toitC'],
    sy: 7,
  });
}
