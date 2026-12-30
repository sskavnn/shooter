/* Vagues de bots, à quatre au plus, sur leurs propres maps (maps-vagues.js). Rien que les règles, tenues par le meneur du groupe (ou par le joueur
   seul) ; net.js les partage, game.js fait naître les bots et place les joueurs.
   Qui tombe regarde ses amis jusqu'à la vague suivante. C'est perdu si tout le monde est à terre. */
export const VAG = {
  bots: [4, 6, 8, 10, 12], // par vague, à quatre joueurs
  dif: [0, 0, 1, 1, 2], // numéro dans NIVEAUX (config.js)
  part: [0.5, 0.7, 0.85, 1], // à un, deux, trois et quatre joueurs
  place: [3, 5, 6, 8], // bots debout en même temps ; les autres entrent quand il s'en libère
  max: 4,
  cartes: 3,
  entree: 10, // secondes pour rejoindre avant la première vague
  pause: 15,
  limite: 240, // une vague plus longue est perdue
  fin: 7,
};
// étapes
export const VIDE = 0,
  PAUSE = 1,
  COMBAT = 2,
  FIN = 3;
// r : numéro de la partie, v : vague, j : joueurs, s : leurs éliminations, m : ceux à terre, k : bots éliminés sur tot, c : map
export const neuf = (r = 0) => ({ ph: VIDE, r, v: 0, left: 0, j: [], s: [], m: [], k: 0, tot: 0, w: 0, c: 0 });
const rang = (n) => Math.max(1, Math.min(VAG.max, n)) - 1,
  va = (D, ph, left) => Object.assign(D, { ph, left });
export const total = (v, n) => Math.round(VAG.bots[v - 1] * VAG.part[rang(n)]),
  places = (n) => VAG.place[rang(n)],
  reste = (D) => Math.max(0, D.tot - D.k),
  debout = (D, id) => D.j.includes(id) && !D.m.includes(id);
// un pas de temps ; veut : ceux qui jouent ou veulent jouer ; carte : celle choisie, ou -1 pour en changer à chaque partie.
// Rend vrai si l'état a changé.
export function pas(D, dt, veut, carte = -1) {
  let change = false;
  if (D.ph === VIDE) {
    if (!veut.length) return false;
    Object.assign(D, neuf(D.r + 1), { v: 1, c: carte >= 0 ? carte : D.r % VAG.cartes });
    va(D, PAUSE, VAG.entree);
    change = true;
  }
  if (D.ph !== FIN) {
    for (let i = D.j.length - 1; i >= 0; i--)
      if (!veut.includes(D.j[i])) {
        D.m = D.m.filter((id) => id !== D.j[i]);
        D.j.splice(i, 1);
        D.s.splice(i, 1);
        change = true;
      }
    for (const id of veut)
      if (D.j.length < VAG.max && !D.j.includes(id)) {
        D.j.push(id);
        D.s.push(0);
        if (D.ph === COMBAT) D.m.push(id); // arrivé en cours : il entre à la prochaine
        change = true;
      }
    if (!D.j.length) {
      Object.assign(D, neuf(D.r));
      return true;
    }
  }
  D.left = Math.max(0, D.left - dt);
  if (D.ph === COMBAT) {
    if (D.k >= D.tot) {
      D.m = [];
      if (D.v >= VAG.bots.length) Object.assign(va(D, FIN, VAG.fin), { w: 1 });
      else {
        D.v++;
        Object.assign(va(D, PAUSE, VAG.pause), { k: 0, tot: 0 });
      }
      return true;
    }
    if (D.left > 0 && D.j.some((id) => debout(D, id))) return change;
    Object.assign(va(D, FIN, VAG.fin), { w: 0 });
    return true;
  }
  if (D.left > 0) return change;
  if (D.ph === PAUSE) Object.assign(va(D, COMBAT, VAG.limite), { k: 0, tot: total(D.v, D.j.length) });
  else Object.assign(D, neuf(D.r));
  return true;
}
// un joueur est tombé
export function mort(D, id) {
  if (D.ph !== COMBAT || !debout(D, id)) return false;
  D.m.push(id);
  return true;
}
// compte tenu par celui qui fait jouer les bots : il ne fait que monter, un message perdu ou en double ne change rien
export function tue(D, r, v, k) {
  if (D.ph !== COMBAT || r !== D.r || v !== D.v || !(k > D.k)) return false;
  D.k = Math.min(D.tot, k);
  return true;
}
export function point(D, id) {
  const i = D.j.indexOf(id);
  if (i < 0 || !D.ph) return false;
  D.s[i]++;
  return true;
}
// --- ce qui passe entre joueurs : tout est vérifié à l'arrivée
export const code = (D) => D && { ...D, j: D.j.slice(), s: D.s.slice(), m: D.m.slice(), left: Math.round(D.left * 100) / 100 };
export function decode(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.j)) return null;
  const n = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a),
    e = (v, a, b) => Math.floor(n(v, a, b)),
    j = o.j.slice(0, VAG.max).filter((v) => typeof v === 'string' && v).map((v) => v.slice(0, 64)); // prettier-ignore
  return {
    ph: e(o.ph, 0, 3),
    r: e(o.r, 0, 1e6),
    v: e(o.v, 0, VAG.bots.length),
    left: n(o.left, 0, VAG.limite),
    j,
    s: j.map((_, i) => e(o.s?.[i], 0, 999)),
    m: (Array.isArray(o.m) ? o.m : []).filter((id) => j.includes(id)),
    k: e(o.k, 0, 99),
    tot: e(o.tot, 0, 99),
    w: e(o.w, 0, 1),
    c: e(o.c, 0, VAG.cartes - 1),
  };
}
