/* Prototype : les manches en chaîne. La fin d'une manche décide de la règle de la suivante. Tenu par le meneur ; net.js le partage. */
export const MODE = {
  n: 'Manches en chaîne',
  d: 'Une vie par manche, et la fin de l’une décide de la suivante : le meilleur devient la cible, ou les gagnants passent au pistolet, ou une zone s’ouvre d’entrée. Premier à 5',
  target: 5,
  time: 100,
};
export const LIBRE = 0, // première manche : rien de spécial
  CIBLE = 1, // le meilleur des gagnants est la cible : lui à terre, son équipe perd la manche
  PISTOLET = 2, // les gagnants n'ont que leur pistolet
  ZONE = 3; // après une manche nulle, la zone s'ouvre presque tout de suite
export const ATTEND = 12; // secondes avant qu'elle s'ouvre
export const libre = () => ({ k: LIBRE, q: '', t: -1 });
/* w : équipe gagnante (-1 : nulle) ; tete : la dernière élimination était en tête ; avant : la règle qui vient de servir ;
   meilleur : le plus d'éliminations chez les gagnants. */
export function suivante({ w, tete, meilleur }, avant) {
  if (w !== 0 && w !== 1) return { k: ZONE, q: '', t: -1 };
  if (!meilleur || tete || avant?.k === CIBLE) return { k: PISTOLET, q: '', t: w };
  return { k: CIBLE, q: meilleur, t: w };
}
export const code = (r) => r && [r.k, r.q, r.t];
export const decode = (a) => (Array.isArray(a) && [0, 1, 2, 3].includes(a[0]) ? { k: a[0], q: typeof a[1] === 'string' ? a[1].slice(0, 80) : '', t: [0, 1].includes(a[2]) ? a[2] : -1 } : libre());
