/* Prototypes à essayer. Chacun tient dans son fichier ; mettre 0 ici le retire du jeu sans rien casser d'autre.
   Tout le groupe doit avoir la même version : ces réglages-ci ne passent pas par le réseau. Ceux du Lab, plus bas, y passent. */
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
/* Le Lab (lab.js, rubrique du menu) : un interrupteur général, un par mécanique. Seul, chacun règle le sien ; en groupe,
   c'est celui du chef, porté par la configuration du match (net.js, cfg.lab). Un seul nombre : bit 0 le Lab, puis une mécanique par bit.
   Ne jamais changer l'ordre : ajouter à la fin. */
export const MECAS = ['grappin', 'retour', 'chance', 'sacrifice', 'lancer', 'contre', 'parade', 'rebond'];
export const MODES_LAB = ['arm', 'balle', 'proie', 'cont', 'suite', 'sol', 'eject']; // coupés avec le Lab
export const TOUT = 2 ** (MECAS.length + 1) - 1;
export const labOk = (v) => (Number.isInteger(v) && v >= 0 && v <= TOUT ? v : TOUT);
export const bit = (id) => 2 << MECAS.indexOf(id);
let lab = TOUT;
export const regleLab = (v) => (lab = labOk(v));
// cette mécanique est-elle en jeu en ce moment ?
export const actif = (id) => ESSAIS[id] !== 0 && !!(lab & 1) && !!(lab & bit(id));
