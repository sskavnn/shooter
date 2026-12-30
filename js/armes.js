/* Armes imposées : à chaque manche, les mêmes armes pour tout le monde, tirées au sort. Si la manche traîne, une zone s'ouvre sur la ligne
   médiane : l'équipe qui y est seule le temps qu'il faut gagne la manche. Rien que les règles, tenues par le meneur ; net.js les partage. */
// long : numéro dans WEAPONS (config.js) ; pist : pistolet permis ; lame : arme de mêlée portée
export const TIRAGES = [
  { n: 'Pistolet seul', long: 0, pist: true, lame: false },
  { n: 'Fusil d’assaut et pistolet', long: 1, pist: true, lame: false },
  { n: 'Fusil à pompe et pistolet', long: 2, pist: true, lame: false },
  { n: 'Fusil à verrou et pistolet', long: 3, pist: true, lame: false },
  { n: 'Lame seule', long: 0, pist: false, lame: true },
  { n: 'Fusil à verrou et lame', long: 3, pist: true, lame: true },
  { n: 'Pistolet et lame', long: 0, pist: true, lame: true },
];
export const kitDe = (T) => (T.long ? [0, T.long] : [0]);
/* Un sac : chaque tirage sort une fois avant qu'un autre ne revienne, et jamais deux fois de suite.
   Rend [tirage, ceux qui restent dans le sac]. */
export function tire(sac, dernier, hasard = Math.random) {
  let L = sac.length ? sac : TIRAGES.map((_, i) => i);
  const bons = L.filter((i) => i !== dernier);
  if (bons.length) {
    const i = bons[Math.min(bons.length - 1, Math.floor(hasard() * bons.length))];
    return [i, L.filter((k) => k !== i)];
  }
  return [L[0], []];
}
export const ZN = {
  attend: 40, // secondes de manche avant qu'elle s'ouvre
  annonce: 10, // on la montre d'avance
  tenir: 5, // secondes à y être seuls ; elles s'additionnent
  rayon: 3,
  haut: 2.4,
};
// p : centre au sol, t : secondes tenues par équipe, a : -1 personne, 0 ou 1 l'équipe seule dedans, 2 disputée
export const zone = (p) => ({ p: { x: p.x, y: p.y, z: p.z }, t: [0, 0], a: -1 });
export const dedans = (z, p) => Math.hypot(p.x - z.p.x, p.z - z.p.z) < ZN.rayon && p.y > z.p.y - 0.6 && p.y < z.p.y + ZN.haut;
// joueurs : [{ team, p }], en vie. Rend l'équipe qui vient de gagner la zone, ou -1.
export function tient(z, dt, joueurs) {
  const n = [0, 0];
  for (const j of joueurs) if (j.team < 2 && dedans(z, j.p)) n[j.team]++;
  z.a = n[0] && n[1] ? 2 : n[0] ? 0 : n[1] ? 1 : -1;
  if (z.a !== 0 && z.a !== 1) return -1;
  z.t[z.a] = Math.min(ZN.tenir, z.t[z.a] + dt);
  return z.t[z.a] >= ZN.tenir ? z.a : -1;
}
const r2 = (v) => Math.round(v * 100) / 100,
  num = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0);
export const code = (z) => z && [r2(z.p.x), r2(z.p.y), r2(z.p.z), r2(z.t[0]), r2(z.t[1]), z.a];
export const decode = (a) =>
  Array.isArray(a) && a.length === 6
    ? { p: { x: num(a[0], -90, 90), y: num(a[1], -20, 60), z: num(a[2], -90, 90) }, t: [num(a[3], 0, ZN.tenir), num(a[4], 0, ZN.tenir)], a: [0, 1, 2].includes(a[5]) ? a[5] : -1 }
    : null;
