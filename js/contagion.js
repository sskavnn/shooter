/* Prototype : le mode « Contagion ». Un contaminé, lame seule mais rapide ; sa lame tue d'un coup et sa victime passe dans son camp.
   Le dernier survivant est montré par moments. Quand il n'en reste plus, ou que le temps passe, une nouvelle vague part d'un autre joueur.
   Le meneur tient tout ça ; net.js le partage. */
export const MODE = {
  n: 'Contagion',
  d: 'Un contaminé, rapide et à la lame, change chaque victime en allié. Contaminer vaut 2 points, abattre un contaminé 1, survivre à la vague 3. Premier à 20',
  target: 20,
  time: 480,
  back: 1,
  solo: 1,
};
export const CONT = {
  vague: 75, // secondes à tenir pour les survivants
  retour: 1.5, // un contaminé revient plus vite que dans les autres modes
  vite: 1.16, // sa course, par rapport aux autres
  saut: 1.08,
  points: { contamine: 2, abat: 1, survit: 3 },
};
// ce qu'un contaminé a en main (même forme que les tirages d'armes.js)
export const KIT = { n: 'Contaminé : lame seule', long: 0, pist: false, lame: true };
export const pris = (c, id) => !!c && c.inf.includes(id);
// nouvelle vague : un premier contaminé au hasard, si possible pas le même que la fois d'avant
export function vague(avant, J, hasard = Math.random) {
  const A = J.filter((id) => id !== avant?.z),
    Q = A.length ? A : J,
    z = Q[Math.min(Q.length - 1, Math.floor(hasard() * Q.length))];
  return { n: (avant?.n || 0) + 1, z, t: CONT.vague, inf: [z] };
}
// une mort. Rend les points gagnés par celui qui a frappé (0 si le coup ne compte pas)
export function mort(c, victime, par) {
  const v = pris(c, victime),
    p = pris(c, par);
  if (!v) c.inf.push(victime); // tombé tout seul, on est contaminé aussi
  return !par || par === victime || v === p ? 0 : p ? CONT.points.contamine : CONT.points.abat;
}
// J : ceux qui jouent. Rend '' tant que la vague continue, sinon 'fin' (plus de survivant), 'tenu' ou 'vide' (plus de contaminé)
export function pas(c, dt, J) {
  c.t = Math.max(0, c.t - dt);
  if (J.every((id) => pris(c, id))) return 'fin';
  if (!J.some((id) => pris(c, id))) return 'vide';
  return c.t <= 0 ? 'tenu' : '';
}
export const dernier = (c, J) => {
  const L = J.filter((id) => !pris(c, id));
  return L.length === 1 && J.length > 2 ? L[0] : '';
};
export const code = (c) => c && [c.n, c.z, Math.round(c.t * 10) / 10, c.inf.slice()];
export const decode = (a) =>
  Array.isArray(a) && a.length === 4 && Number.isFinite(a[0]) && Number.isFinite(a[2]) && Array.isArray(a[3])
    ? { n: Math.max(0, Math.min(1e6, a[0])), z: String(a[1]).slice(0, 80), t: Math.max(0, Math.min(CONT.vague, a[2])), inf: a[3].slice(0, 10).map((v) => String(v).slice(0, 80)) }
    : null;
