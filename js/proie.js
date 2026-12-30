/* La Proie : seule contre tous, avec plus d'adrénaline. Chaque élimination vaut un point ; qui l'élimine prend sa place.
   Les chasseurs ne se blessent pas entre eux. Le meneur dit qui est la Proie, le reste est joué chez chacun. */
export const PROIE = {
  // ce que la Proie a de plus que les autres (mêmes noms que dans config.js)
  force: { adrStart: 100, adrRegen: 5, adrKill: 35, adrStyle: 50, regenMax: 100, killHeal: 60 },
  protege: 1, // secondes à l'abri en prenant la place
  signal: 7, // toutes les sept secondes, les chasseurs voient où elle est...
  montre: 1.6, // ... pendant ce temps-là, sans la suivre
  coin: 4,
  planque: 8, // huit secondes dans le même coin et elle reste repérée
};
// la prochaine : celui qui l'a éliminée s'il est encore là, sinon quelqu'un au hasard, si possible un autre
export function suivante(par, avant, L, hasard = Math.random) {
  if (par && par !== avant && L.includes(par)) return par;
  const A = L.filter((id) => id !== avant),
    Q = A.length ? A : L;
  return Q.length ? Q[Math.min(Q.length - 1, Math.floor(hasard() * Q.length))] : '';
}
/* Ce que voient les chasseurs. o : mémoire d'un pas à l'autre, p : où est la Proie. Rend l'endroit à montrer, ou null. */
export function repere(o, dt, p) {
  if (!o.a || Math.hypot(p.x - o.a.x, p.y - o.a.y, p.z - o.a.z) > PROIE.coin) ((o.a = { ...p }), (o.at = 0));
  else o.at += dt;
  o.fixe = o.at >= PROIE.planque;
  o.t = (o.t ?? PROIE.signal) - dt;
  if (o.t <= 0) ((o.t = PROIE.signal), (o.vu = { ...p }));
  if (o.fixe) return p;
  return o.vu && o.t > PROIE.signal - PROIE.montre ? o.vu : null;
}
