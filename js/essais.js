/* Prototypes à essayer. Chacun tient dans son fichier ; mettre 0 ici le retire du jeu sans rien casser d'autre.
   Tout le groupe doit avoir la même version : ces réglages ne passent pas par le réseau. */
export const ESSAIS = {
  grappin: 1, // grappin.js : un crochet, W (Z sur un clavier américain)
  rebond: 1, // rebond.js : les balles de pistolet ricochent une fois
  balle: 1, // balle.js : le mode « Une balle »
  chance: 1, // derniere-chance.js : touché à mort, un instant pour éliminer celui qui t'a eu
  retour: 1, // retour.js : revenir où l'on était trois secondes plus tôt, H
  sacrifice: 1, // sacrifice.js : lancer son arme encore chargée pour un élan, G
  contagion: 1, // contagion.js : le mode « Contagion »
  suite: 1, // suite.js : le mode « Manches en chaîne »
  sol: 1, // armes-sol.js : le mode « Armes au sol »
  ejection: 1, // ejection.js : le mode « Éjection » et sa carte
};
