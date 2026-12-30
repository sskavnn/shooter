/* Prototype : le mode « Une balle ». Chacun pour soi, pistolet seulement, une seule balle.
   Toute touche élimine ; une élimination, au tir ou à la crosse, rend une balle. Raté : il reste la crosse et les jambes. */
export const MODE = { n: 'Une balle', d: 'Tous contre tous : une balle chacun, toute touche élimine, chaque élimination en rend une. La crosse tue aussi. Premier à 10', target: 10, time: 420, back: 1, solo: 1 };
/* Le compte des balles, tenu à part : une recharge ou un retour en jeu remplit le chargeur ailleurs dans le code,
   ici on le ramène à ce qui a été gagné. */
export function createBalle() {
  let n = 1;
  return {
    // P : le joueur ; neuf : mort ou pas encore en jeu, on repart avec une balle
    pas(P, neuf) {
      if (neuf) n = 1;
      n = P.ammo[0] = Math.min(n, P.ammo[0]);
      P.rel = 0;
    },
    gagne(P) {
      P.ammo[0] = ++n;
    },
  };
}
