/* Prototype : le retour arrière. On revient où l'on était trois secondes plus tôt, contre de l'adrénaline. La santé, elle, ne revient pas. */
export const RETOUR = {
  temps: 3, // de combien on remonte (s)
  min: 1, // il faut au moins ce passé-là : juste après un retour en jeu, il n'y a rien à remonter
  cout: 30, // adrénaline
  repos: 2, // secondes avant de pouvoir recommencer
};
const PAS = 0.05;
// le chemin des trois dernières secondes
export function createRetour() {
  let L = [],
    t = 0,
    der = -9;
  return {
    pas(dt, p) {
      t += dt;
      if (t - der < PAS) return;
      der = t;
      L.push({ t, x: p.x, y: p.y, z: p.z });
      while (L.length > 1 && L[1].t <= t - RETOUR.temps) L.shift();
    },
    vide() {
      L = [];
    },
    // l'endroit où revenir, ou null si l'on n'a pas encore assez de passé
    but: () => (L.length && t - L[0].t >= RETOUR.min ? L[0] : null),
    trace: () => L,
  };
}
