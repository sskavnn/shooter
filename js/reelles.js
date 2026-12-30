/* Modèles d'après des armes réelles : M4, USP-S, Glock, Beretta, Benelli M4 (le M40A3 est dans guns.js).
   Ils acceptent toutes les finitions. La visée, le chargeur, la culasse et les prises de main sont au même endroit que sur l'arme
   d'origine : ce qui change dans leur comportement est dans config.js (VARIANTES). Silhouettes redessinées, sans logo ni marquage.
   Repère, en centimètres : f vers l'avant, y vers le haut, l'origine est la main droite. */
import { MODELES as LAMES, TEINTES } from './lame.js';
const PI2 = Math.PI * 2;
export const DEFAUT = {
  ...TEINTES, // les armes de mêlée (lame.js)
  fusil2: { skin: '#3d434b', sub: '#23272c', acc: '#8f9a94', metal: 0.4, rough: 0.46 },
  fusil3: { skin: '#535a63', sub: '#262a2f', acc: '#ffffff', metal: 0.35, rough: 0.5 },
  pistolet2: { skin: '#4d545d', sub: '#292d33', acc: '#ffffff', metal: 0.5, rough: 0.42 },
  pistolet3: { skin: '#3f454d', sub: '#23262b', acc: '#ffffff', metal: 0.45, rough: 0.48 },
  pistolet4: { skin: '#4a515a', sub: '#1d2024', acc: '#ffffff', metal: 0.7, rough: 0.3 },
  pompe2: { skin: '#4e555d', sub: '#24272b', acc: '#c4203c', metal: 0.4, rough: 0.46 },
};
/* Les modèles proposés pour chaque arme, dans l'ordre de l'armurerie ; 0 est celui d'origine. */
export const CHOIX = [
  [['Origine', 'Glissière striée'], ['USP-S', 'Silencieux, long et sobre'], ['Glock', 'Carré, tout en polymère'], ['Beretta', 'Glissière ouverte, canon visible']],
  [['Origine', 'Garde-main ajouré'], ['M4', 'Long garde-main ajouré, rail continu'], ['M4 classique', 'Garde-main rond, guidon triangulaire']],
  [['Origine', 'Carénage percé, cartouchière'], ['Benelli M4', 'Lignes tendues, crosse squelette']],
  [['Châssis', 'Lunette ×4,7 à croix fine'], ['M40A3', 'Viseur ACOG ×2,5 à chevron rouge']],
];
// le nom d'un modèle tel qu'on le lit seul, sur la fiche d'une finition réservée
export const modNom = (w, n) => (n ? CHOIX[w][n][0] : ['Pistolet d’origine', 'Fusil d’origine', 'Pompe d’origine', 'Verrou châssis'][w]);
/* Les quatre choix tiennent dans un nombre, deux bits chacun ; le fusil à verrou garde les deux premiers (compatible avec avant). */
const DEC = [2, 4, 6, 0];
export const modDe = (v, w) => { const n = ((v | 0) >> DEC[w]) & 3; return CHOIX[w]?.[n] ? n : 0; }; // prettier-ignore
export const modMis = (v, w, n) => ((v | 0) & ~(3 << DEC[w])) | (n << DEC[w]);

const detente = (K, f, y = 0.4, slot = 'dark') => {
  K.in('trig');
  K.ex(slot, [[f, y + 0.33], [f - 0.9, y + 0.33], [f - 0.85, y - 1], [f - 0.4, y - 2], [f + 0.45, y - 2.45], [f + 0.3, y - 1.9], [f - 0.05, y - 1]], 0.75, { bev: 0.14 }); // prettier-ignore
  K.in('fixe');
};
const rail = (K, f1, f2, y, w = 2.1) => {
  K.xs('dark', [[-w / 2 + 0.3, y - 0.3], [w / 2 - 0.3, y - 0.3], [w / 2 - 0.3, y + 0.05], [w / 2, y + 0.3], [-w / 2, y + 0.3], [-w / 2 + 0.3, y + 0.05]], f1, f2, { bev: 0.03 }); // prettier-ignore
  for (let f = f1 + 0.1; f < f2 - 0.9; f += 1.6) K.xs('dark', [[-w / 2, y + 0.25], [w / 2, y + 0.25], [w / 2 - 0.22, y + 0.72], [-w / 2 + 0.22, y + 0.72]], f, f + 0.95, { bev: 0.05 }); // prettier-ignore
};
// canon et chambre d'un pistolet, vus par la fenêtre d'éjection
const tube = (K, slot, bout, r = 0.82) => {
  K.bx('steel', 2.3, 7.92, 4.4, 6.9, 2, { x: 0.25, bev: 0.25 });
  K.bx('dark', 2.6, 4.6, 6.2, 6.95, 0.5, { x: 0.2, bev: 0.05 });
  K.la(slot, [[7.8, 0], [7.8, r], [bout - 0.5, r], [bout, r - 0.08], [bout, 0.48], [bout - 0.8, 0.45], [bout - 0.8, 0]], 5.3);
  K.la('dark', [[bout - 0.7, 0.46], [bout - 0.78, 0]], 5.3);
};
const visee = (K, y, { a = -4.8, b = 16 } = {}) => {
  for (const x of [-0.78, 0.78]) K.ex('dark', [[a, y - 0.1], [a + 2, y - 0.1], [a + 1.6, 8.2], [a, 8.2]], 0.74, { x, bev: 0.08 }); // prettier-ignore
  K.bx('dark', a, a + 2, y - 0.1, 7.45, 2.3, { bev: 0.06 });
  K.ex('dark', [[b, y - 0.1], [b + 1.5, y - 0.1], [b + 1.1, 8.1], [b + 0.5, 8.1]], 0.6, { bev: 0.08 }); // prettier-ignore
  for (const x of [-0.8, 0.8]) K.ball('acc', 0.2, a - 0.05, 7.8, x);
  K.ball('acc', 0.19, b + 0.42, 7.72, 0);
};
// glissière pleine, ouverte à droite et dessus pour l'éjection ; S : section [x, y], de la base au toit
const glissiere = (K, S, f1, f2) => {
  const w = S[1][0], h = S.at(2)[1], t = S.at(3); // prettier-ignore
  K.xs('skin', S, f1, 2.2, { bev: 0.12 });
  K.xs('skin', S, 8, f2, { bev: 0.12 });
  K.xs('skin', [[-w, S[0][1]], [-0.72, S[0][1]], [-0.72, t[1]], [-t[0], t[1]], [-w, h]], 2, 8.2, { bev: 0.05 });
  K.xs('skin', [[0.7, S[0][1]], [w, S[0][1]], [w, 5], [0.7, 5]], 2, 8.2, { bev: 0.05 }); // prettier-ignore
  K.bx('steel', 0.2, 2.6, 5.4, 5.85, 0.3, { x: w - 0.08, bev: 0.05 }); // extracteur
};
const chargeur = (K, base, deux) => {
  for (const n of deux ? ['mag', 'mag2'] : ['mag']) { // deux : le neuf attend dans la main pendant que le vide est encore dans l'arme
    K.in(n);
    K.ex('steel', [[1.6, 2], [-2, 2], [-4.2, -6.4], [-1, -7.1]], 1.9, { bev: 0.15 }); // prettier-ignore
    for (const y of [0, -2, -4]) K.pin('gold', 0.3, -1.1 + y * 0.34, y, 1.96);
    K.la('gold', [[-1.6, 0.42], [0.6, 0.42], [1.4, 0.3], [1.9, 0]], 2.2, { n: 10 });
    base();
  }
  return { muzzle: -0.2, fore: null, my: 0.053, mag0: [-0.05, 0.02], magB: [0, -0.082, 0.035], port: [0.02, 0.066, -0.05], course: 0.043 };
};

/* Parties communes aux deux M4 : boîtiers, culasse, viseur (à la même hauteur que celui de l'arme d'origine). */
const corpsM4 = (K) => {
    K.xs('dark', [[-1.3, 2.2], [1.3, 2.2], [1.3, 7.6], [-1.3, 7.6]], -8.5, 12.1, { bev: 0.05 }); // prettier-ignore
    const flanc = [[-9, 3], [12.3, 2.8], [12.3, 6.9], [11.4, 7.3], [-8.6, 7.3], [-9, 6.8]]; // prettier-ignore
    K.ex('skin', flanc, 0.85, { x: 1.6, bev: 0.26, holes: [[[1.2, 4], [8, 4], [8, 6.3], [1.2, 6.3]]] }); // prettier-ignore
    K.ex('skin', flanc, 0.85, { x: -1.6, bev: 0.26 });
    K.xs('skin', [[-1.95, 6.9], [1.95, 6.9], [1.15, 7.95], [-1.15, 7.95]], -8.8, 12.3, { bev: 0.14 }); // prettier-ignore
    K.ex('dark', [[1.1, 3.1], [8.2, 3.1], [8, 3.9], [1.3, 3.9]], 0.36, { x: 2.1, bev: 0.08 }); // volet
    K.ex('skin', [[-1.8, 4], [0.7, 4.2], [0.7, 6.2], [-0.8, 6.2]], 0.9, { x: 2, bev: 0.3 }); // déflecteur
    K.pin('dark', 0.95, -4.4, 5.5, 1.3, { x: 2.1 }); // poussoir d'assistance
    K.pin('skin', 0.6, -4.4, 5.5, 1.8, { x: 2.1 });
    // boîtier bas : puits de chargeur droit et strié, renfort de l'arrêtoir
    K.ex('skin', [[-9, 3.1], [12.2, 3.1], [12.4, -2.3], [11.8, -3], [4, -3.2], [3.8, -0.4], [-2.8, -0.5], [-5.2, 0.4], [-9, 1.4]], 3.7, { bev: 0.45 }); // prettier-ignore
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) K.bx('dark', 11.2, 12.2, -1.9 + i * 0.7, -1.6 + i * 0.7, 0.1, { x: s * 1.84, bev: 0.02 }); K.ex('skin', [[4.8, -2.4], [10.6, -2.2], [10.6, 1.4], [4.8, 1.4]], 0.24, { x: s * 1.9, bev: 0.09 }); } // prettier-ignore
    K.ex('skin', [[-0.6, 0.4], [2.6, 0.4], [2.8, 2], [-0.8, 2]], 0.4, { x: 1.95, bev: 0.12 }); // bourrelet du bouton
    K.pin('acc', 0.5, 1.2, 1.2, 4.5);
    for (const x of [-2, 2]) K.ex('dark', [[-3.4, 1.2], [-0.8, 1.9], [-0.7, 2.3], [-3.3, 1.9]], 0.3, { x, bev: 0.06 }); // sélecteur
    K.ex('dark', [[4.4, 1.7], [6.6, 1.6], [7, 3], [4.6, 3]], 0.34, { x: -1.98, bev: 0.08 }); // arrêtoir
    for (const [f, y] of [[-7.8, 2.4], [11.2, 2.2], [0.6, 1.9], [-1.8, 1.4]]) K.pin('dark', 0.36, f, y, 3.86);
};
// viseur holographique : boîtier bas, cage solide autour d'une vraie fenêtre, boutons côté œil, levier de serrage.
// long : l'ancien modèle, pile couchée à l'avant et cage à pans inclinés
const FEN = [[-1.98, 10.4], [1.98, 10.4], [1.98, 13.45], [1.72, 13.72], [-1.72, 13.72], [-1.98, 13.45]]; // prettier-ignore
const viseurM4 = (K, long) => {
  const av = long ? 9.4 : 6.6;
  // mâchoire sur le rail, vis et levier à gauche
  K.ex('dark', [[-2.2, 8.5], [av - 1, 8.5], [av - 1.4, 9.5], [-1.8, 9.5]], 2.9, { bev: 0.22 }); // prettier-ignore
  K.pin('steel', 0.62, 0.8, 8.95, 3.9);
  K.pin('dark', 0.34, 0.8, 8.95, 4.06);
  K.ex('steel', [[1.6, 8.6], [5.6, 8.7], [6, 9], [5.6, 9.3], [1.6, 9.4]], 0.34, { x: -1.72, bev: 0.1 }); // prettier-ignore
  // boîtier
  if (long) {
    K.ex('skin', [[-2.4, 9.45], [9.2, 9.3], [9.6, 9.6], [9.6, 9.95], [9.2, 10.25], [-2.4, 10.2]], 4.1, { bev: 0.3 }); // prettier-ignore
    K.pin('dark', 0.62, 8, 9.6, 4.9);
    for (const x of [-2.5, 2.5]) K.pin('steel', 0.38, 8, 9.6, 0.24, { x });
  } else {
    K.ex('skin', [[-2.4, 9.45], [6.2, 9.3], [6.8, 9.6], [6.8, 9.95], [6.4, 10.25], [-2.4, 10.2]], 4.1, { bev: 0.3 }); // prettier-ignore
    K.pin('dark', 0.5, 5.5, 9.72, 5); // bouchon de pile, à droite et à gauche
    K.pin('steel', 0.28, 5.5, 9.72, 5.16);
  }
  // cage : cadre épais ouvert de part en part
  const H = long ? [[-2.2, 9.9], [2.2, 9.9], [2.2, 12.52], [1.78, 13.98], [-1.78, 13.98], [-2.2, 12.52]] : [[-2.22, 9.9], [2.22, 9.9], [2.22, 13.56], [1.84, 13.98], [-1.84, 13.98], [-2.22, 13.56]]; // prettier-ignore
  const fen = long ? [[-1.98, 10.4], [1.98, 10.4], [1.98, 12.5], [1.6, 13.74], [-1.6, 13.74], [-1.98, 12.5]] : FEN; // prettier-ignore
  K.xs('dark', H, -1.9, long ? 1.9 : 3, { bev: 0.05, holes: [fen] });
  // renforts vissés de la cage, puis bandeau de couleur
  if (!long) for (const x of [-2.24, 2.24]) {
    K.ex('skin', [[-1.3, 10.2], [3.9, 10.2], [3.3, 11.6], [2.5, 13.4], [-1.3, 13.4]], 0.14, { x, bev: 0.05 }); // prettier-ignore
    for (const [a, b] of [[-0.7, 12.8], [1.9, 12.8]]) K.pin('steel', 0.26, a, b, 0.1, { x: x * 1.03 }); // prettier-ignore
  }
  // réglages côté œil : deux boutons et un voyant
  for (const x of [-0.95, 0.95]) K.xs('rub', [[x - 0.5, 9.66], [x + 0.5, 9.66], [x + 0.5, 10], [x - 0.5, 10]], -2.62, -2.3, { bev: 0.08 }); // prettier-ignore
  for (const f of [0.2, 2]) K.pin('steel', 0.3, f, 9.85, 0.14, { x: 2.1 });
  K.bx('acc', -1.6, 2.6, 9.86, 10.06, 4.22, { bev: 0.04 });
  K.vitre('oeil', -1.35, long ? 1.96 : 1.98, 10.38, 13.72);
};
const culasseM4 = (K) => {
    K.in('slide');
    K.bx('steel', 0.4, 8.4, 4.1, 6.2, 0.5, { x: 1.4, bev: 0.14 });
    K.bx('dark', 5.4, 7.9, 4.6, 5.2, 0.1, { x: 1.68, bev: 0.02 });
    K.bx('gold', 6, 7.8, 5.35, 5.8, 0.1, { x: 1.67, bev: 0.02 });
    // poignée d'armement en T, à l'arrière : elle ne bouge que si on la tire
    K.in('tirette');
    K.bx('dark', -10.4, -7, 7, 7.7, 0.9, { bev: 0.12 });
    K.ex('dark', [[-10.8, 6.85], [-9.5, 6.85], [-9.2, 7.75], [-10.6, 7.75]], 4.6, { bev: 0.2 }); // prettier-ignore
    K.bx('dark', -10.6, -9, 6.95, 7.6, 0.8, { x: -2.3, bev: 0.14 }); // verrou, du côté gauche
};

export const REELLES = {
  /* USP-S : glissière à épaule, console à rainures, long silencieux rond. */
  pistolet2(K) {
    K.in('slide');
    const S = [[-1.5, 3.2], [1.5, 3.2], [1.5, 5.9], [1.12, 7.2], [-1.12, 7.2], [-1.5, 5.9]]; // prettier-ignore
    glissiere(K, S, -5.4, 17.4);
    K.xs('skin', [[-1.62, 3.2], [1.62, 3.2], [1.62, 4.3], [1.5, 4.5], [-1.5, 4.5], [-1.62, 4.3]], 9.6, 17.4, { bev: 0.06 }); // épaule de l'avant // prettier-ignore
    for (let i = 0; i < 9; i++) K.bx('dark', -4.9 + i * 0.55, -4.66 + i * 0.55, 3.8, 6.2, 3.06, { bev: 0.02 });
    visee(K, 7.2, { b: 15 });
    K.in('fixe');
    tube(K, 'steel', 19.4);
    // silencieux : corps mat, bague moletée, bouche en retrait
    K.la('dark', [[18, 0.9], [18.2, 1.4], [19.6, 1.4], [19.8, 1.2]], 5.3, { n: 26 });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * PI2; K.bx('steel', 18.4, 19.4, 5.3 + Math.sin(a) * 1.42 - 0.07, 5.3 + Math.sin(a) * 1.42 + 0.07, 0.14, { x: Math.cos(a) * 1.42, bev: 0.02 }); } // prettier-ignore
    K.la('sub', [[19.7, 1.1], [20, 1.62], [35.4, 1.62], [35.8, 1.42], [35.8, 0.62], [35.2, 0.55], [35.2, 0]], 5.3, { n: 30 });
    for (const f of [20.9, 34.2]) K.la('dark', [[f, 1.62], [f + 0.06, 1.55], [f + 0.24, 1.55], [f + 0.3, 1.62]], 5.3, { n: 30 });
    K.la('dark', [[35.25, 0.6], [35.2, 0]], 5.3);
    // carcasse : pontet haut et droit, rail à rainure, talon marqué
    K.ex('sub', [[-6.6, 3.15], [17.2, 3.15], [17.2, 1.2], [16.6, 0.8], [10.5, 0.7], [10.3, -2.2], [9.9, -3.2], [9.2, -3.5], [3.6, -3.4], [2.2, -4], [1.7, -5.2], [0.9, -7.4], [-0.3, -10.6], [-0.7, -12.3], [-6.7, -11.2], [-6.4, -9.8], [-4.9, -5], [-4.6, -1.6], [-5.8, 0.8], [-7.2, 2.2]], 2.95, { holes: [[[9.2, 0.6], [9.1, -2], [8.7, -2.5], [4, -2.4], [3.1, -1.4], [3, 0.6]]], bev: 0.5 }); // prettier-ignore
    for (const s of [-1, 1]) K.bx('dark', 11.2, 16.8, 1.5, 1.9, 0.1, { x: s * 1.46, bev: 0.02 });
    for (let i = 0; i < 9; i++) K.ex('dark', [[0.3 - i * 0.24, -4.9 - i * 0.62], [-4.2 - i * 0.2, -4.1 - i * 0.62], [-4.25 - i * 0.2, -4.3 - i * 0.62], [0.25 - i * 0.24, -5.1 - i * 0.62]], 3.06, { bev: 0.02 }); // prettier-ignore
    // levier de sûreté, arrêtoir long, chien
    K.ex('dark', [[-4.4, 1.9], [-1.6, 2.2], [-1.4, 2.8], [-4.2, 2.8]], 0.4, { x: -1.58, bev: 0.08 }); // prettier-ignore
    K.ex('dark', [[1, 2.4], [6.6, 2.5], [6.8, 3], [0.8, 3.1]], 0.36, { x: -1.55, bev: 0.08 }); // prettier-ignore
    K.ex('dark', [[-5.2, 3.6], [-6.4, 4.8], [-6.9, 5.9], [-6.2, 6.1], [-5.2, 5]], 0.7, { bev: 0.12 }); // prettier-ignore
    K.pin('dark', 0.5, 2.7, -2.7, 3.16);
    K.vis(7.4, 1.8, 1.46, 0.26);
    detente(K, 5.8, 0.5);
    const I = chargeur(K, () => K.ex('sub', [[-0.3, -7.2], [-6, -6], [-6.4, -7.2], [-6.1, -7.8], [0.4, -9.2], [0.6, -8.6]], 3, { bev: 0.35 })); // prettier-ignore
    K.bx('acc', -5.4, -0.6, -8.05, -7.75, 3.05, { bev: 0.02 });
    return { ...I, muzzle: -0.362 };
  },
  /* Glock : une brique d'acier sur une carcasse de polymère, pontet carré à crochet, rainures pour les doigts. */
  pistolet3(K) {
    K.in('slide');
    glissiere(K, [[-1.46, 3.1], [1.46, 3.1], [1.46, 6.72], [1.24, 7.05], [-1.24, 7.05], [-1.46, 6.72]], -5.5, 18.2); // prettier-ignore
    for (let i = 0; i < 7; i++) K.bx('dark', -4.9 + i * 0.62, -4.62 + i * 0.62, 3.4, 6.6, 2.98, { bev: 0.02 });
    K.ex('dark', [[-5.5, 3.3], [-5.58, 3.3], [-5.58, 6.7], [-5.5, 6.7]], 1.7, { bev: 0.02 }); // plaque arrière // prettier-ignore
    // encoche de mire cerclée de clair
    for (const x of [-0.72, 0.72]) K.bx('dark', -4.9, -3.4, 6.95, 8.1, 0.78, { x, bev: 0.06 });
    K.bx('dark', -4.9, -3.4, 6.95, 7.4, 2.2, { bev: 0.05 });
    for (const x of [-0.4, 0.4]) K.bx('acc', -4.98, -4.86, 7.36, 8, 0.12, { x, bev: 0.01 });
    K.bx('acc', -4.98, -4.86, 7.32, 7.44, 0.9, { bev: 0.01 });
    K.ex('dark', [[16.2, 6.95], [17.4, 6.95], [17.1, 8.08], [16.5, 8.08]], 0.56, { bev: 0.07 }); // prettier-ignore
    K.ball('acc', 0.2, 16.45, 7.7, 0);
    K.in('fixe');
    tube(K, 'dark', 18.8, 0.78);
    K.la('steel', [[9, 0.46], [17.9, 0.46], [18.2, 0.38], [18.2, 0]], 3.75, { n: 12 });
    K.ex('sub', [[-6.3, 3.05], [17.8, 3.05], [17.8, 1.3], [17.3, 0.9], [10.8, 0.85], [10.7, -1.9], [11.1, -2.7], [10.4, -3.2], [9.2, -3.1], [4, -3.1], [2.5, -3.7], [2, -4.7], [2.3, -5.3], [1.4, -6.4], [1.6, -7.2], [0.6, -8.4], [0.7, -9.2], [-0.4, -11.4], [-0.7, -12.4], [-6.9, -11.2], [-6.6, -9.8], [-4.9, -5.4], [-4.4, -2], [-4.9, 0.4], [-6.9, 1.9]], 3, { holes: [[[9.6, 0.5], [9.5, -2], [4.2, -2.1], [3.2, -1.3], [3, 0.5]]], bev: 0.55 }); // prettier-ignore
    for (const f of [12, 14.2]) K.xs('dark', [[-1.3, 0.7], [1.3, 0.7], [1.3, 1.1], [-1.3, 1.1]], f, f + 0.9, { bev: 0.05 }); // prettier-ignore
    for (const s of [-1, 1]) K.bx('dark', 11, 17.4, 1.55, 1.85, 0.08, { x: s * 1.48, bev: 0.01 });
    // grain du polymère : petits plots serrés
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) K.bx('rub', -0.9 - i * 0.34 - j * 0.92, -0.35 - i * 0.34 - j * 0.92, -5.6 - i * 0.78 + j * 0.2, -5.1 - i * 0.78 + j * 0.2, 3.1, { bev: 0.04 }); // prettier-ignore
    K.ex('dark', [[0.6, 2.4], [3.4, 2.5], [3.5, 2.95], [0.4, 2.95]], 0.3, { x: -1.56, bev: 0.07 }); // prettier-ignore
    K.ex('dark', [[4.8, 1.5], [6.8, 1.5], [6.8, 1.9], [4.8, 1.9]], 3.12, { bev: 0.04 }); // démontage // prettier-ignore
    K.pin('dark', 0.5, 2.6, -2.3, 3.2);
    for (const [f, y] of [[-3.4, 1.4], [6.2, 0.9]]) K.pin('dark', 0.24, f, y, 3.08);
    detente(K, 5.9, 0.5, 'sub');
    K.in('trig');
    K.ex('acc', [[5.75, -0.3], [5.5, -0.3], [5.9, -1.6], [6.1, -1.5]], 0.24, { bev: 0.03 }); // prettier-ignore
    return { ...chargeur(K, () => { K.ex('sub', [[-0.2, -7.1], [-6, -5.9], [-6.7, -7.3], [-6.3, -7.9], [-0.3, -9.1], [0.2, -8.5]], 3.15, { bev: 0.3 }); K.bx('acc', -4.4, -2.2, -8.1, -7.7, 3.2, { bev: 0.03 }); }) }; // prettier-ignore
  },
  /* Beretta : la glissière est évidée sur le dessus, le canon court à nu entre deux flancs. */
  ...LAMES,
  pistolet4(K) {
    K.in('slide');
    const arr = [[-1.5, 3.2], [1.5, 3.2], [1.5, 6], [1.05, 7.25], [-1.05, 7.25], [-1.5, 6]]; // prettier-ignore
    K.xs('skin', arr, -5.3, 1.8, { bev: 0.16 });
    // flancs bas, arrondis en vague, puis le pont de l'avant
    for (const s of [-1, 1]) K.ex('skin', [[1.6, 3.2], [16.4, 3.2], [16.4, 5.3], [13.8, 5.1], [8, 5], [3.4, 5.2], [1.6, 6.4]], 0.52, { x: s * 1.24, bev: 0.18 }); // prettier-ignore
    K.xs('skin', [[-1.5, 3.2], [1.5, 3.2], [1.5, 5.6], [1, 6.95], [-1, 6.95], [-1.5, 5.6]], 14.6, 17.8, { bev: 0.24 }); // prettier-ignore
    for (let i = 0; i < 8; i++) K.ex('dark', [[-4.9 + i * 0.5, 3.6], [-4.7 + i * 0.5, 3.6], [-4.7 + i * 0.5, 6], [-4.9 + i * 0.5, 6]], 3.06, { bev: 0.02 }); // prettier-ignore
    // levier de sûreté, des deux côtés
    for (const s of [-1, 1]) { K.pin('dark', 0.62, -1.2, 5.5, 0.4, { x: s * 1.55 }); K.ex('dark', [[-1.2, 5], [1.4, 4.6], [1.5, 5.2], [-1, 6]], 0.36, { x: s * 1.66, bev: 0.08 }); } // prettier-ignore
    visee(K, 7.2, { b: 15.4 });
    K.in('fixe');
    // canon apparent, bien rond
    K.bx('steel', -1, 7.4, 4, 6.3, 1.7, { bev: 0.4 });
    K.la('steel', [[6.6, 0], [6.6, 1.02], [7.2, 0.98], [19.8, 0.86], [20, 0.76], [20, 0.48], [19.2, 0.45], [19.2, 0]], 5.4, { n: 26 });
    K.la('dark', [[19.3, 0.46], [19.22, 0]], 5.4);
    K.la('steel', [[8, 0.44], [18, 0.44], [18.2, 0.36], [18.2, 0]], 3.8, { n: 12 });
    // carcasse galbée, pontet à bec recourbé
    K.ex('skin', [[-6.4, 3.15], [17.4, 3.15], [17.6, 2.2], [16.8, 1.4], [11.2, 0.7], [11.1, -1.8], [11.6, -2.9], [10.8, -3.2], [8.6, -3.5], [4.4, -3.3], [2.6, -3.9], [1.9, -5.4], [1, -7.6], [-0.4, -10.8], [-0.7, -12.4], [-6.6, -11.3], [-6.3, -9.6], [-5, -5.6], [-4.4, -2.4], [-4.9, 0], [-7, 1.6], [-7.3, 2.4]], 2.7, { holes: [[[10, 0.5], [9.9, -2.1], [8.4, -2.6], [4.6, -2.4], [3.3, -1.5], [3, 0.5]]], bev: 0.6 }); // prettier-ignore
    // plaquettes quadrillées, vis et pastille
    K.ex('sub', [[1.5, -4.2], [-3.9, -3.2], [-5.1, -6.4], [-6, -9.8], [-5.6, -10.9], [-1.1, -11.7], [0.4, -8.4]], 3.16, { bev: 0.22 }); // prettier-ignore
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if ((i !== 3 && i !== 4) || j !== 1) K.bx('rub', 0.1 - i * 0.32 - j * 0.95, 0.5 - i * 0.32 - j * 0.95, -5 - i * 0.76 + j * 0.22, -4.6 - i * 0.76 + j * 0.22, 3.3, { bev: 0.05 }); // prettier-ignore
    K.pin('acc', 0.62, -2, -7.5, 3.32);
    for (const [f, y] of [[-1.4, -5], [-3.6, -10.2]]) K.pin('steel', 0.36, f, y, 3.3);
    // chien rond, arrêtoir, verrou de démontage
    K.ex('dark', [[-5, 3.4], [-6.2, 4.6], [-7.1, 5.6], [-6.7, 6.4], [-5.9, 6.2], [-5, 5]], 0.66, { bev: 0.14 }); // prettier-ignore
    K.ex('dark', [[0.4, 2.2], [5, 2.4], [5.2, 2.9], [0, 3]], 0.34, { x: -1.5, bev: 0.08 }); // prettier-ignore
    K.ex('dark', [[7.4, 1.6], [9.4, 1.6], [9.4, 2.6], [7.4, 2.4]], 0.3, { x: -1.42, bev: 0.08 }); // prettier-ignore
    K.pin('dark', 0.5, 2.8, -2.6, 3);
    detente(K, 6.2, 0.5, 'steel');
    return { ...chargeur(K, () => { K.ex('skin', [[-0.3, -7.1], [-6, -5.9], [-6.3, -6.9], [-6, -7.4], [0.1, -8.6], [0.2, -8.1]], 2.7, { bev: 0.3 }); K.bx('acc', -5, -1.4, -7.55, -7.3, 2.8, { bev: 0.02 }); }, true) }; // prettier-ignore
  },
  /* M4 moderne : garde-main long et fin percé de fentes, rail d'un bout à l'autre, mires repliables, crosse anguleuse. */
  fusil2(K) {
    corpsM4(K);
    // poignée moderne : dos plein, une seule courbe, grain en facettes
    K.ex('sub', [[2.2, 0.4], [1.9, -1.2], [0.9, -2.6], [0.4, -4.6], [-0.4, -7], [-1.5, -10], [-1.9, -11.3], [-3, -12.2], [-6.9, -11], [-7.1, -9.8], [-5.6, -6.2], [-4.6, -3.2], [-5.2, -1], [-5.8, 0.2], [-4.6, 0.6]], 3, { bev: 0.95 }); // prettier-ignore
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) K.ex('rub', [[-0.7 - i * 0.42 - j * 1.15, -4 - i * 1.05 + j * 0.2], [-1.5 - i * 0.42 - j * 1.15, -3.85 - i * 1.05 + j * 0.2], [-1.8 - i * 0.42 - j * 1.15, -4.6 - i * 1.05 + j * 0.2], [-1 - i * 0.42 - j * 1.15, -4.75 - i * 1.05 + j * 0.2]], 3.12, { bev: 0.05 }); // prettier-ignore
    K.ex('dark', [[0.4, 0.6], [4.8, 0.6], [5, -2.3], [4.2, -3.6], [2.2, -4], [0.9, -3.2]], 1.2, { holes: [[[1.1, 0], [4.2, 0], [4.3, -2.1], [3.8, -2.9], [2.4, -3.3], [1.5, -2.7]]], bev: 0.18 }); // pontet bombé // prettier-ignore
    // garde-main : deux flancs percés de fentes, un bandeau à trous de serrure, dessous et dessus ajourés
    const F0 = 12.3, F1 = 44.6, B = -0.34; // prettier-ignore
    K.la('dark', [[F0 - 0.2, 1.3], [F1 - 1, 1.3]], 5, { n: 20 });
    const fente = (f, y, l, h) => [[f, y - h], [f + l, y - h], [f + l + h * 0.8, y], [f + l, y + h], [f, y + h], [f - h * 0.8, y]]; // prettier-ignore
    for (const s of [-1, 1]) {
      K.ex('skin', [[F0, 3.1], [F1 - 0.6, 3.1], [F1, 3.7], [F1, 6], [F1 - 1, 6.9], [F0, 6.9]], 0.5, { x: s * 1.98, bev: 0.1, holes: [...Array(7)].map((_, i) => fente(15 + i * 4.2, 6.1, 2.7, 0.3)) }); // prettier-ignore
      K.ex('sub', [[F0 + 1.4, 3.6], [F1 - 1.6, 3.6], [F1 - 1.1, 4.4], [F1 - 1.6, 5.3], [F0 + 1.4, 5.3]], 0.34, { x: s * 2.24, bev: 0.09 }); // prettier-ignore
      for (let i = 0; i < 11; i++) { K.pin('dark', 0.36, 15.4 + i * 2.6, 4.45, 0.12, { x: s * 2.38 }); K.bx('dark', 15.5 + i * 2.6, 16.5 + i * 2.6, 4.3, 4.6, 0.1, { x: s * 2.38, bev: 0.02 }); } // prettier-ignore
      K.xs('skin', s > 0 ? [[1.72, 3.2], [2.2, 3.2], [1.5, 2.2], [1.05, 2.2]] : [[-1.72, 3.2], [-1.05, 2.2], [-1.5, 2.2], [-2.2, 3.2]], F0, F1 - 0.6, { bev: 0.06, lisse: true }); // prettier-ignore
      K.xs('skin', s > 0 ? [[1.72, 6.8], [1.05, 7.75], [1.5, 7.75], [2.2, 6.8]] : [[-1.72, 6.8], [-2.2, 6.8], [-1.5, 7.75], [-1.05, 7.75]], F0, F1 - 1, { bev: 0.06, lisse: true }); // prettier-ignore
      K.vis(13.2, 4.45 + B, 2.42, 0.3);
    }
    for (let i = 0; i < 8; i++) K.bx('skin', F0 + i * 4.2, F0 + 1.3 + i * 4.2, 2, 2.5, 2.6, { bev: 0.08 });
    K.xs('skin', [[-1.2, 7.4], [1.2, 7.4], [1.1, 7.95], [-1.1, 7.95]], F0, F1 - 0.6, { bev: 0.06 }); // prettier-ignore
    rail(K, -8.4, F1 - 0.6, 7.95);
    // canon : court au-delà du garde-main, cache-flammes à trois fentes
    K.la('dark', [[43, 0.92], [50.6, 0.86]], 5);
    K.la('dark', [[50, 0.9], [50.2, 1.2], [51, 1.2], [51.2, 1.04], [55.8, 1.14], [56.4, 1], [56.4, 0.62], [55.4, 0.5], [55.4, 0]], 5);
    for (let i = 0; i < 4; i++) { const a = 0.785 + i * 1.571; K.bx('steel', 52, 55.4, 5 + Math.sin(a) * 1.08 - 0.14, 5 + Math.sin(a) * 1.08 + 0.14, 0.24, { x: Math.cos(a) * 1.08, bev: 0.03 }); } // prettier-ignore
    // mires de secours : l'arrière rabattue sur le rail, l'avant levée
    K.ex('dark', [[-8, 8.5], [-4.8, 8.5], [-4.8, 9.1], [-5.6, 9.5], [-8, 9.3]], 1.5, { bev: 0.14 }); // prettier-ignore
    K.la('dark', [[-7.6, 0.28], [-7.6, 0.6], [-7.2, 0.6], [-7.2, 0.28], [-7.6, 0.28]], 9.5, { n: 16 });
    K.ex('dark', [[40.4, 8.5], [43.2, 8.5], [43.2, 9.4], [40.4, 9.4]], 1.7, { bev: 0.16 }); // prettier-ignore
    for (const x of [-0.6, 0.6]) K.ex('dark', [[41.2, 9.2], [42.6, 9.2], [42.3, 12.2], [41.6, 12.2]], 0.26, { x, bev: 0.06 }); // prettier-ignore
    K.bx('acc', 41.7, 42.1, 9.2, 11.5, 0.2, { bev: 0.03 });
    viseurM4(K);
    // crosse : tube, corps tendu, grand vide en trapèze, talon droit
    K.la('dark', [[-20, 0], [-20, 1.35], [-10.4, 1.35], [-10.2, 1.9], [-9, 1.9]], 5, { n: 24 });
    for (let i = 0; i < 4; i++) K.pin('steel', 0.24, -11 - i * 1.1, 3.6, 0.5, { up: true });
    K.ex('sub', [[-13.6, 7.2], [-13.6, 3.6], [-15.2, 2.6], [-16.8, 2.2], [-18.2, -0.6], [-24.4, -3.8], [-27.2, -4.6], [-27.2, 7.6], [-24, 7.6]], 2.8, { holes: [[[-19.4, 2], [-20.2, 0], [-24.6, -2], [-24.6, 2]]], bev: 0.5 }); // prettier-ignore
    for (const s of [-1, 1]) { K.ex('sub', [[-14.6, 6.7], [-26, 7], [-26, 3.4], [-15.6, 3.4]], 0.34, { x: s * 1.55, bev: 0.12 }); for (let i = 0; i < 3; i++) K.ex('dark', [[-16.4 - i * 0.2, 4.2 + i * 0.75], [-23.6, 4.2 + i * 0.75], [-24, 4.5 + i * 0.75], [-16.4 - i * 0.2, 4.5 + i * 0.75]], 0.06, { x: s * 1.74, bev: 0.01 }); } // prettier-ignore
    K.ex('dark', [[-15.4, 2.4], [-18.6, 0.4], [-19, 1.2], [-16.4, 3]], 1.1, { bev: 0.14 }); // prettier-ignore
    K.ex('rub', [[-27, -4.8], [-28.7, -4.4], [-29, 1.6], [-28.9, 7.2], [-27, 7.8]], 3.1, { bev: 0.4 }); // prettier-ignore
    for (let y = -3.4; y < 7; y += 0.9) K.bx('dark', -29.06, -28.6, y, y + 0.3, 2.7, { bev: 0.04 });
    detente(K, 3.6, 0.2, 'steel');
    culasseM4(K);
    // chargeur en tôle grise, nervures droites
    K.in('mag');
    K.ex('acc', [[-2.8, 3.4], [2.6, 3.4], [2.9, -1.4], [3.7, -5.6], [4.7, -9.6], [-0.8, -10.9], [-1.9, -6.6], [-2.6, -2]], 2.3, { bev: 0.22 }); // prettier-ignore
    for (const s of [-1, 1]) { for (const d of [-1.4, 0, 1.4]) K.ex('acc', [[d - 0.28, 1.2], [d + 0.28, 1.2], [d + 0.5, -3], [d + 1.2, -6.4], [d + 2, -9.4], [d + 1.4, -9.5], [d + 0.55, -6.6], [d - 0.1, -3]], 0.18, { x: s * 1.17, bev: 0.06 }); } // prettier-ignore
    K.ex('dark', [[-1.1, -10.6], [4.9, -9.2], [5.1, -10], [-0.9, -11.5]], 2.6, { bev: 0.14 }); // prettier-ignore
    K.la('gold', [[-2.2, 0.52], [1, 0.52], [1.6, 0.34], [2.4, 0]], 3.6, { n: 10 });
    return { muzzle: -0.564, fore: -0.225, fy: 0.019, my: 0.05, mag0: [-0.035, -0.076], magB: [0, -0.11, -0.022], port: [0.026, 0.052, -0.045], course: 0.052 };
  },
  /* M4 classique : garde-main rond à nervures, guidon en triangle, crosse à coulisse, cache-flammes court. */
  fusil3(K) {
    corpsM4(K);
    // poignée A2 : un seul cran pour les doigts, dos creusé
    K.ex('sub', [[2, 0.4], [1.5, -1.8], [0.5, -3.3], [1.2, -4.1], [0.1, -5.4], [-0.6, -8], [-1.8, -10.6], [-2.4, -11.6], [-6.7, -10.6], [-6.2, -8.6], [-4.7, -5], [-4, -2.4], [-4.8, -0.2], [-4.2, 0.4]], 2.9, { bev: 0.85 }); // prettier-ignore
    for (let i = 0; i < 8; i++) K.ex('rub', [[-0.7 - i * 0.3, -4.9 - i * 0.68], [-4 - i * 0.27, -4.2 - i * 0.68], [-4.06 - i * 0.27, -4.42 - i * 0.68], [-0.76 - i * 0.3, -5.12 - i * 0.68]], 3, { bev: 0.03 }); // prettier-ignore
    K.ex('dark', [[0.6, 0.6], [4.8, 0.6], [4.8, -2.8], [4, -3.3], [1.4, -3.3], [0.6, -2.4]], 1.1, { holes: [[[1.2, 0], [4.2, 0], [4.2, -2.3], [3.7, -2.75], [1.7, -2.75], [1.2, -2.1]]], bev: 0.16 }); // prettier-ignore
    // bague delta, garde-main en deux coques nervurées, trous d'aération dessus et dessous
    K.la('dark', [[12.1, 1.6], [12.3, 2.1], [13, 2.35], [13.8, 2.72], [14.3, 2.72], [14.4, 2.4]], 4.9, { n: 30 });
    K.la('sub', [[14.2, 2.2], [14.4, 2.45], [31.8, 2.3], [32.4, 2.05], [32.4, 1]], 4.9, { n: 30 });
    for (let i = 0; i < 12; i++) K.la('sub', [[15 + i * 1.4, 2.4], [15.15 + i * 1.4, 2.62], [15.75 + i * 1.4, 2.62], [15.9 + i * 1.4, 2.4]], 4.9, { n: 30 });
    for (const s of [-1, 1]) K.bx('dark', 14.6, 31.8, 4.78, 5.02, 0.12, { x: s * 2.58, bev: 0.02 }); // joint des coques
    for (let i = 0; i < 6; i++) K.pin('dark', 0.34, 16.8 + i * 2.6, 7.32, 0.3, { up: true });
    K.la('dark', [[32.3, 0.9], [32.4, 2.15], [33, 2.15], [33.1, 0.9]], 4.9, { n: 30 });
    rail(K, -8.4, 12.2, 7.95);
    // canon étagé, tube de gaz, guidon triangulaire à deux oreilles
    K.la('dark', [[31, 0.95], [44, 0.95], [44.4, 0.8], [57.6, 0.8]], 5);
    K.la('steel', [[12, 0.34], [38, 0.34]], 6.75, { n: 10 });
    K.ex('dark', [[34, 3.9], [41, 3.9], [41, 6.1], [39, 10], [38.6, 10.9], [36.9, 10.9], [36.5, 9.6], [34, 6.2]], 1.5, { holes: [[[35.6, 6.4], [39.4, 6.4], [38, 9.2], [37.2, 9.2]]], bev: 0.2 }); // prettier-ignore
    for (const x of [-0.55, 0.55]) K.ex('dark', [[36.6, 10.4], [38.8, 10.4], [38.3, 12.2], [37.4, 12.2]], 0.26, { x, bev: 0.06 }); // prettier-ignore
    K.bx('acc', 37.5, 37.9, 10.6, 11.7, 0.2, { bev: 0.03 });
    K.ex('dark', [[41.4, 4], [44, 4], [44, 3], [42.4, 2.7], [41.4, 3.2]], 0.9, { bev: 0.12 }); // tenon de baïonnette // prettier-ignore
    K.pin('steel', 0.4, 36, 3.7, 1.1);
    K.la('dark', [[57, 0.85], [57.2, 1.15], [58, 1.15], [58.1, 1], [62, 1.12], [62.4, 1], [62.4, 0.6], [61.4, 0.5], [61.4, 0]], 5);
    for (let i = 0; i < 5; i++) { const a = -0.4 + (i / 4) * 3.94; K.bx('steel', 58.8, 61.4, 5 + Math.sin(a) * 1.08 - 0.12, 5 + Math.sin(a) * 1.08 + 0.12, 0.2, { x: Math.cos(a) * 1.08, bev: 0.03 }); } // prettier-ignore
    viseurM4(K, true);
    // tube de recul cranté et crosse à coulisse
    K.la('dark', [[-20, 0], [-20, 1.35], [-10.4, 1.35], [-10.2, 1.9], [-9, 1.9]], 5, { n: 24 });
    for (let i = 0; i < 5; i++) K.pin('steel', 0.24, -11.2 - i * 1.2, 3.6, 0.5, { up: true });
    K.ex('sub', [[-14.6, 7], [-14.8, 3.4], [-17, 3], [-19.6, 1.4], [-23.8, -3.4], [-25, -4.2], [-27.2, -4.2], [-27.2, 7.3], [-25.6, 7.5]], 2.7, { holes: [[[-20.6, 2.2], [-24.6, -1.8], [-24.6, 2.2]]], bev: 0.55 }); // prettier-ignore
    for (const s of [-1, 1]) K.ex('sub', [[-15.6, 6.4], [-25.6, 6.6], [-25.6, 4.2], [-15.8, 4]], 0.4, { x: s * 1.5, bev: 0.14 }); // prettier-ignore
    K.ex('dark', [[-16.6, 2.9], [-20.4, 0.6], [-20.8, 1.3], [-17.4, 3.4]], 1.2, { bev: 0.14 }); // manette // prettier-ignore
    K.bx('acc', -25.2, -24.8, 4.4, 6.2, 3.46, { bev: 0.02 });
    K.ex('rub', [[-27, -4.4], [-28.6, -4], [-29, 1.6], [-28.9, 6.8], [-27, 7.5]], 3, { bev: 0.4 }); // prettier-ignore
    for (let y = -3; y < 7; y += 1.1) K.bx('dark', -29.06, -28.6, y, y + 0.36, 2.6, { bev: 0.04 });
    detente(K, 3.6, 0.2, 'steel');
    culasseM4(K);
    // chargeur courbe à deux nervures
    K.in('mag');
    K.ex('sub', [[-2.8, 3.4], [2.6, 3.4], [2.9, -1], [3.6, -5], [4.9, -9.4], [5.1, -11], [-0.6, -12.3], [-1.6, -8.4], [-2.4, -4], [-2.8, -1]], 2.3, { bev: 0.28 }); // prettier-ignore
    for (const s of [-1, 1]) for (const d of [-1.2, 1]) K.ex('sub', [[d - 0.35, 1.6], [d + 0.35, 1.6], [d + 0.55, -3.4], [d + 1.3, -7], [d + 2.3, -10.4], [d + 1.6, -10.6], [d + 0.6, -7.2], [d - 0.2, -3.4]], 0.22, { x: s * 1.18, bev: 0.08 }); // prettier-ignore
    K.ex('acc', [[-0.8, -11.1], [5.3, -9.8], [5.5, -10.4], [-0.6, -11.8]], 2.44, { bev: 0.05 }); // prettier-ignore
    K.ex('dark', [[-1, -11.7], [5.5, -10.3], [5.6, -11.3], [-0.8, -12.8]], 2.7, { bev: 0.2 }); // prettier-ignore
    K.la('gold', [[-2.2, 0.52], [1, 0.52], [1.6, 0.34], [2.4, 0]], 3.6, { n: 10 });
    return { muzzle: -0.624, fore: -0.225, fy: 0.019, my: 0.05, mag0: [-0.035, -0.076], magB: [0, -0.12, -0.022], port: [0.026, 0.052, -0.045], course: 0.052 };
  },
  /* Benelli M4 : boîtier lisse en alliage, œilleton et guidon protégés, deux pistons sous le canon, crosse squelette. */
  pompe2(K) {
    K.xs('dark', [[-1.3, 1], [1.3, 1], [1.3, 7.2], [-1.3, 7.2]], -7, 12.6, { bev: 0.05 }); // prettier-ignore
    const flanc = [[-8.8, 3.4], [-8, 1.6], [-5, 1], [12.8, 1.2], [13.4, 2], [13.4, 6.7], [-6.4, 6.9], [-8.8, 6]]; // prettier-ignore
    K.ex('skin', flanc, 0.95, { x: 1.68, bev: 0.3, holes: [[[0.4, 3.7], [8.6, 3.7], [8.6, 5.7], [0.4, 5.7]]] }); // prettier-ignore
    K.ex('skin', flanc, 0.95, { x: -1.68, bev: 0.3 });
    K.xs('skin', [[-2.1, 6.4], [2.1, 6.4], [1.75, 7.3], [0.9, 7.95], [-0.9, 7.95], [-1.75, 7.3]], -7, 13.4, { bev: 0.2 }); // prettier-ignore
    for (const s of [-1, 1]) K.ex('skin', [[-6.4, 5.5], [12.6, 5.9], [12.6, 6.15], [-6.4, 5.8]], 0.12, { x: s * 2.18, bev: 0.03 }); // filet le long du boîtier // prettier-ignore
    // sous-garde en polymère, poignée pistolet pleine
    K.ex('sub', [[-7.4, 1.6], [12.6, 1.4], [12, 0.2], [6.4, 0], [3, -0.2], [-3, -0.2], [-6, 0.6]], 3.5, { bev: 0.4 }); // prettier-ignore
    K.ex('sub', [[2.2, 0.4], [1.6, -2], [0.9, -3.8], [0.5, -5.4], [-0.6, -8], [-1.8, -10.8], [-2.4, -11.7], [-6.8, -10.6], [-6.2, -8.4], [-4.8, -5], [-4.2, -2.4], [-5, 0], [-4.4, 0.6]], 3, { bev: 0.95 }); // prettier-ignore
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) K.bx('rub', -0.5 - i * 0.42 - j * 1.1, 0.1 - i * 0.42 - j * 1.1, -4.6 - i * 0.98 + j * 0.24, -4 - i * 0.98 + j * 0.24, 3.12, { bev: 0.06 }); // prettier-ignore
    K.ex('dark', [[0.6, 0.4], [6, 0.4], [6, -2.4], [5, -3.5], [1.6, -3.5], [0.5, -2.4]], 1.3, { holes: [[[1.3, 0], [5.2, 0], [5.2, -2.1], [4.6, -2.8], [1.9, -2.8], [1.3, -2.1]]], bev: 0.2 }); // prettier-ignore
    K.pin('acc', 0.46, 6.9, 0.7, 3.8);
    K.bx('steel', 3.4, 10.6, 1.1, 1.5, 2.2, { bev: 0.08 });
    K.vis(-3.4, 2, 2.14, 0.34);
    K.vis(11.4, 2.4, 2.14, 0.34);
    K.pin('dark', 0.55, 7.6, 2.6, 0.3, { x: 2.16 }); // relâche de culasse
    // rail court, œilleton entre deux joues
    rail(K, -5.6, 9.4, 7.9, 1.8);
    K.la('dark', [[-4, 0.85], [-4, 1.3], [-3.3, 1.3], [-3.3, 0.85], [-4, 0.85]], 10.45);
    K.bx('dark', -5, -2.2, 8.5, 9.3, 2.6, { bev: 0.2 });
    for (const s of [-1, 1]) K.ex('dark', [[-5, 8.6], [-2.2, 8.6], [-2.6, 11.2], [-3.4, 11.9], [-4.2, 11.9], [-4.8, 11.2]], 0.34, { x: s * 1.62, bev: 0.1 }); // prettier-ignore
    // canon, bague d'assise, guidon à oreilles
    K.la('dark', [[13, 1.62], [15.4, 1.62], [15.8, 1.38], [24, 1.3], [58.4, 1.2], [58.8, 1.42], [62.4, 1.42], [63, 1.28], [63, 0.95], [61, 0.9], [61, 0]], 5.9, { n: 26 });
    K.la('dark', [[61.1, 0.95], [61, 0]], 5.9);
    for (let i = 0; i < 3; i++) K.la('steel', [[59.4 + i, 1.42], [59.5 + i, 1.5], [59.9 + i, 1.5], [60 + i, 1.42]], 5.9);
    K.ex('dark', [[54.6, 7], [58.6, 7], [58, 8.6], [55.2, 8.6]], 1.5, { bev: 0.2 }); // prettier-ignore
    for (const s of [-1, 1]) K.ex('dark', [[55.4, 8.4], [57.8, 8.4], [57.4, 11], [56.4, 11.3], [55.8, 10.8]], 0.26, { x: s * 0.86, bev: 0.08 }); // prettier-ignore
    K.bx('dark', 56.2, 57, 8.4, 10, 0.34, { bev: 0.06 });
    K.ball('acc', 0.42, 56.6, 10.35, 0);
    // tube magasin, ses deux pistons, collier
    K.la('skin', [[13, 1.45], [47.4, 1.45], [47.6, 1.62], [50.2, 1.62], [50.8, 1.1], [50.8, 0]], 2.7, { n: 26 });
    for (const f of [48, 49, 49.6]) K.la('dark', [[f, 1.63], [f + 0.05, 1.56], [f + 0.2, 1.56], [f + 0.25, 1.63]], 2.7, { n: 26 });
    for (const s of [-1, 1]) K.la('steel', [[37.6, 0], [37.6, 0.62], [42.6, 0.62], [42.9, 0.4], [42.9, 0]], 4.1, { x: s * 1.25, n: 14 });
    K.ex('dark', [[42.8, 1], [46, 1], [46, 7.5], [42.8, 7.5]], 3.3, { bev: 0.55 }); // prettier-ignore
    K.vis(44.4, 4.3, 1.65, 0.36);
    K.pin('steel', 0.5, 44.4, 0.8, 1.6);
    // crosse : tube cranté, appui-joue, plaque ajourée
    K.la('dark', [[-22, 0], [-22, 1.3], [-9.6, 1.3], [-9.4, 1.85], [-8.4, 1.85]], 4.4, { n: 24 });
    for (let i = 0; i < 4; i++) K.la('steel', [[-11.4 - i * 1.6, 1.3], [-11.3 - i * 1.6, 1.38], [-11 - i * 1.6, 1.38], [-10.9 - i * 1.6, 1.3]], 4.4);
    K.ex('sub', [[-14, 6.8], [-14.2, 5], [-26.8, 4.8], [-26.8, 7], [-25.4, 7.4], [-15, 7.4]], 3.2, { bev: 0.8 }); // prettier-ignore
    K.ex('sub', [[-16, 5.2], [-16, 3], [-18.4, 2.6], [-23, -3.4], [-24.6, -5], [-27.2, -5], [-27.2, 6.6], [-25.8, 6.6], [-25.6, 5]], 2.4, { holes: [[[-20.4, 3.2], [-25.2, -2.6], [-25.2, 3.4]]], bev: 0.6 }); // prettier-ignore
    K.bx('acc', -25.6, -25.2, 5, 6.6, 3.26, { bev: 0.02 });
    K.ex('rub', [[-27, -5.3], [-28.9, -4.8], [-29.3, 0.6], [-29.1, 6.2], [-27, 7]], 3.2, { bev: 0.5 }); // prettier-ignore
    for (let y = -4; y < 6; y += 1.1) K.bx('dark', -29.3, -28.9, y, y + 0.36, 2.8, { bev: 0.04 });
    detente(K, 3.7, 0.2, 'steel');
    K.in('slide');
    K.bx('steel', 0.2, 8.8, 3.7, 5.8, 0.5, { x: 1.42, bev: 0.16 });
    K.pin('steel', 0.42, 7.4, 4.7, 2, { x: 2.4 }); // levier d'armement
    K.bx('dark', 1, 2.6, 4.4, 5.6, 0.1, { x: 1.7, bev: 0.02 });
    // garde-main plein, flancs creusés, rainures d'accroche
    K.in('pump');
    const fu = [[-2.35, 1], [-1.6, -0.4], [1.6, -0.4], [2.35, 1], [2.4, 3.6], [1.9, 5], [-1.9, 5], [-2.4, 3.6]]; // prettier-ignore
    K.xs('sub', fu, 19.4, 37.2, { bev: 0.6 });
    for (const s of [-1, 1]) { K.ex('rub', [[21, 1.6], [35.4, 1.6], [36, 2.6], [35.4, 3.6], [21, 3.6], [20.4, 2.6]], 0.2, { x: s * 2.36, bev: 0.06 }); for (let i = 0; i < 9; i++) K.ex('sub', [[21.6 + i * 1.5, 1.7], [22.1 + i * 1.5, 1.7], [22.5 + i * 1.5, 3.5], [22 + i * 1.5, 3.5]], 0.16, { x: s * 2.48, bev: 0.04 }); } // prettier-ignore
    for (let i = 0; i < 7; i++) K.xs('rub', [[-1.3, -0.56], [1.3, -0.56], [1.3, -0.3], [-1.3, -0.3]], 21.6 + i * 2, 22.4 + i * 2, { bev: 0.06 }); // prettier-ignore
    for (const x of [-1.5, 1.5]) K.bx('steel', 9, 20, 2.4, 3, 0.26, { x, bev: 0.05 });
    // les cartouches vont par deux, l'une derrière l'autre, comme on les tient pour garnir le tube
    for (const n of ['mag', 'mag2']) { // prettier-ignore
      K.in(n);
      for (const f of [-3.3, 3.3]) {
        K.la('acc', [[f - 1.6, 0.92], [f + 3, 0.92], [f + 3.2, 0.62], [f + 3.2, 0]], 0, { n: 18 });
        K.la('gold', [[f - 2.8, 0], [f - 2.8, 1.02], [f - 2.5, 1.02], [f - 2.5, 0.95], [f - 1.5, 0.95]], 0, { n: 18 });
        K.la('steel', [[f - 2.86, 0], [f - 2.86, 0.34], [f - 2.78, 0.36]], 0, { n: 12 });
      }
    }
    return { semi: true, muzzle: -0.63, fore: -0.285, fy: -0.007, my: 0.059, mag0: [-0.02, -0.07], port: [0.026, 0.05, -0.045], course: 0.075 };
  },
};
