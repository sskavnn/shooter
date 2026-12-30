/* Le ring 1 contre 1 du hub : la file, les manches, le score. Rien que les règles, tenues par le meneur du groupe ;
   net.js les partage, game.js place les joueurs. Le gagnant reste, le perdant repasse au bout de la file.
   Avant chaque duel, tout le groupe vote pour les armes imposées aux deux ; le terrain est alors tiré au sort pour elles (bulle.js). */
import { TIRAGES } from './armes.js';
export const RING = {
  but: 5, // éliminations pour gagner
  duree: 60, // secondes par manche ; deux manches de suite sans résultat et les deux sortent
  vote: 12, // secondes pour voter ; dès que tout le monde a voté, on part
  arrivee: 5, // premier compte à rebours : le temps de lire le terrain
};
// étapes
export const VIDE = 0,
  COMPTE = 1,
  COMBAT = 2,
  FIN = 3,
  PAUSE = 4,
  VOTE = 5;
// d : numéro du duel, ar : armes votées (numéro dans TIRAGES), g : graine du terrain
export const neuf = () => ({ ph: VIDE, a: '', b: '', s: [0, 0], n: 0, left: 0, q: [], w: -1, nul: 0, d: 0, ar: -1, g: 0 });
/* Une voix par joueur du groupe, duellistes compris. À égalité, le sort tranche entre les ex æquo ; sans aucune voix, entre toutes. */
export function depouille(voix, hasard = Math.random) {
  const n = TIRAGES.map((_, i) => voix.filter((v) => v === i).length),
    max = Math.max(...n),
    L = n.flatMap((v, i) => (v === max ? [i] : []));
  return L[Math.min(L.length - 1, Math.floor(hasard() * L.length))];
}
const va = (D, ph, left) => Object.assign(D, { ph, left }),
  manche = (D, left) => (D.n++, va(D, COMPTE, left));
/* Un pas de temps ; veut : ceux qui sont dans la file, par ordre d'arrivée dans le groupe. voix : les choix reçus pour ce duel,
   tous : combien de joueurs peuvent voter. Rend vrai si l'état a changé. */
export function pas(D, dt, veut, voix = [], tous = 0, hasard = Math.random) {
  const avant = D.q.join();
  D.q = D.q.filter((id) => veut.includes(id));
  for (const id of veut) if (!D.q.includes(id)) D.q.push(id);
  const change = D.q.join() !== avant,
    la = (id) => D.q.includes(id);
  if (D.ph === VOTE && !(la(D.a) && la(D.b))) {
    // rien n'a commencé : personne ne gagne
    Object.assign(va(D, VIDE, 0), { a: '', b: '' });
    return true;
  }
  if (D.ph !== VIDE && D.ph !== FIN && !(la(D.a) && la(D.b))) {
    // l'un des deux est parti : l'autre gagne
    D.w = la(D.a) ? 0 : la(D.b) ? 1 : -1;
    va(D, FIN, 3);
    return true;
  }
  if (D.ph === VIDE) {
    if (D.q.length < 2) return change;
    Object.assign(D, { a: D.q[0], b: D.q[1], s: [0, 0], w: -1, nul: 0, d: D.d + 1, ar: -1, g: 0 });
    va(D, VOTE, RING.vote);
    return true;
  }
  if (D.ph === VOTE && tous && voix.length >= tous) D.left = Math.min(D.left, 1); // une seconde pour voir le résultat, ou changer d'avis
  D.left = Math.max(0, D.left - dt);
  if (D.left > 0) return change;
  if (D.ph === VOTE) {
    D.ar = depouille(voix, hasard);
    D.g = 1 + Math.floor(hasard() * 2147483646);
    manche(D, RING.arrivee);
  } else if (D.ph === COMPTE) va(D, COMBAT, RING.duree);
  else if (D.ph === PAUSE) manche(D, 2);
  else if (D.ph === COMBAT) ++D.nul > 1 ? ((D.w = -1), va(D, FIN, 4)) : va(D, PAUSE, 1.5);
  else {
    if (D.w >= 0) {
      const g = D.w ? D.b : D.a,
        p = D.w ? D.a : D.b,
        reste = D.q.filter((id) => id !== g && id !== p);
      D.q = [...(la(g) ? [g] : []), ...reste, ...(la(p) ? [p] : [])];
    }
    Object.assign(va(D, VIDE, 0), { a: '', b: '' });
  }
  return true;
}
// un des deux est tombé
export function mort(D, id) {
  const k = id === D.a ? 1 : id === D.b ? 0 : -1;
  if (D.ph !== COMBAT || k < 0) return false;
  D.nul = 0;
  if (++D.s[k] >= RING.but) {
    D.w = k;
    va(D, FIN, 5);
  } else va(D, PAUSE, 2);
  return true;
}
// --- ce qui passe entre joueurs : tout est vérifié à l'arrivée
export const code = (D) => D && { ...D, s: D.s.slice(), q: D.q.slice(), left: Math.round(D.left * 100) / 100 };
export function decode(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.s)) return null;
  const n = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a),
    t = (v) => (typeof v === 'string' ? v.slice(0, 64) : '');
  return {
    ph: Math.floor(n(o.ph, 0, 5)),
    a: t(o.a),
    b: t(o.b),
    s: [Math.floor(n(o.s[0], 0, RING.but)), Math.floor(n(o.s[1], 0, RING.but))],
    n: Math.floor(n(o.n, 0, 1e6)),
    left: n(o.left, 0, 99),
    q: (Array.isArray(o.q) ? o.q : []).slice(0, 10).map(t).filter(Boolean),
    w: Math.floor(n(o.w, -1, 1)),
    nul: Math.floor(n(o.nul, 0, 9)),
    d: Math.floor(n(o.d, 0, 1e6)),
    ar: Math.floor(n(o.ar, -1, TIRAGES.length - 1)),
    g: Math.floor(n(o.g, 0, 2147483647)),
  };
}
