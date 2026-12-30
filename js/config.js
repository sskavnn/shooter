// Tous les réglages de gameplay. Modifiables en jeu avec Tab.
// Ancien système de couverture (on se colle au mur) : remplacé par la couverture souple, voir adapt() dans game.js. Gardé coupé.
export const COVER = false;
export const DEF = {
  run: 5.8,
  sprint: 8.5,
  omniSide: 0.97,
  omniBack: 0.9,
  aim: 3.7,
  crouch: 3.0,
  crouchTime: 0.26,
  flowMax: 0.16,
  flowHold: 1.3,
  rollWin: 0.24,
  accel: 75,
  gravity: 20,
  jump: 7.3,
  diveSpeed: 10.5,
  diveUp: 5.2,
  slideFriction: 4.5,
  getup: 0.55,
  slideSpeed: 10.5,
  chain: 0.07, // élan perdu à chaque glissade ou plongeon enchaîné, rendu en restant sur ses pieds
  chainMin: 0.85,
  chainRest: 1.5, // secondes debout pour tout retrouver
  meleeRun: 4, // frapper casse la course : vitesse pendant le geste
  rollSpeed: 9.6,
  coverReach: 5.5,
  coverCancel: 1.5,
  wallrunTime: 1.35,
  wallrunSpeed: 9,
  wallPush: 0.32,
  wallUp: 8.4,
  slow: 0.4,
  btDive: 2.4,
  btManual: 3.5,
  costDive: 25,
  costManual: 50,
  meleeFace: 60, // crosse, pied ou lame : deux coups de face ou de côté, un seul dans le dos
  meleeDos: 0.5, // dans le dos jusqu'à 60° de part et d'autre
  meleeReach: 0.7,
  meleeAngle: 38,
  btOn: 1,
  btBullet: 0.75,
  adrStart: 50,
  adrRegen: 2.2,
  adrHit: 3,
  adrKill: 15,
  adrStyle: 35,
  headKill: 1,
  regenMax: 50,
  killHeal: 25,
};
// En ligne l'adrénaline se mérite : de quoi faire un plongeon ralenti au départ, puis presque rien sans élimination.
export const NETDEF = { adrStart: 25, adrRegen: 0.6, adrHit: 1, adrKill: 10, adrStyle: 20 };
export const C = { ...DEF };
/* Contre du ralenti : pris dans le ralenti d'un autre, on a un court instant (secondes réelles) pour payer et s'en libérer.
   On reste alors à pleine vitesse jusqu'à la fin de ce ralenti-là. */
export const CONTRE = { fenetre: 0.6, cout: 25 };
/* Lancer son arme longue vide : peu de dégâts, mais l'autre est ralenti et vise mal un instant. */
export const LANCER = { degats: 20, lent: 1.6, tremble: 0.7, vitesse: 18, volMax: 0.6, marge: 0.24, ramasse: 1.3 };
// [clé, libellé, min, max, pas, unité]
export const TUNE = [
  [
    'Déplacement',
    [
      ['run', 'Course', 3, 9, 0.1, 'm/s'],
      ['sprint', 'Sprint', 5, 12, 0.1, 'm/s'],
      ['omniSide', 'Course de côté', 0.6, 1, 0.01, '×'],
      ['omniBack', 'Course en arrière', 0.6, 1, 0.01, '×'],
      ['accel', 'Réactivité', 15, 150, 5, 'm/s²'],
      ['flowMax', 'Élan : bonus de sprint', 0, 0.5, 0.01, ''],
      ['flowHold', 'Élan : durée gardée', 0.2, 4, 0.1, 's'],
      ['rollWin', 'Roulade de réception : fenêtre', 0.05, 0.6, 0.01, 's'],
      ['crouchTime', 'Temps pour s’accroupir', 0.05, 0.8, 0.01, 's'],
      ['jump', 'Saut', 5, 11, 0.1, 'm/s'],
      ['gravity', 'Gravité', 10, 35, 0.5, 'm/s²'],
    ],
  ],
  [
    'Shootdodge',
    [
      ['diveSpeed', 'Vitesse du plongeon', 6, 16, 0.1, 'm/s'],
      ['diveUp', 'Hauteur du plongeon', 2, 9, 0.1, 'm/s'],
      ['slideFriction', 'Freinage au sol', 1, 15, 0.5, 'm/s²'],
      ['getup', 'Temps de relevé', 0.1, 1.4, 0.05, 's'],
    ],
  ],
  [
    COVER ? 'Couvert et parkour' : 'Parkour',
    [
      ['slideSpeed', 'Vitesse de glissade', 6, 15, 0.1, 'm/s'],
      ['chain', 'Élan perdu en enchaînant', 0, 0.2, 0.01, ''],
      ['chainRest', 'Temps pour retrouver l’élan', 0.2, 4, 0.1, 's'],
      ['rollSpeed', 'Vitesse de roulade', 5, 12, 0.1, 'm/s'],
      ...(COVER
        ? [
            ['coverReach', 'Portée d’entrée en couvert', 2, 9, 0.1, 'm'],
            ['coverCancel', 'Distance d’annulation', 0.5, 6, 0.1, 'm'],
          ]
        : []),
      ['wallPush', 'Plongeon depuis un mur : écart', 0, 1, 0.02, ''],
      ['wallUp', 'Plongeon depuis un mur : hauteur', 4, 13, 0.1, 'm/s'],
      ['wallrunTime', 'Durée du wallrun', 0.4, 3, 0.05, 's'],
    ],
  ],
  [
    'Ralenti',
    [
      ['meleeReach', 'Portée du coup de crosse', 0.3, 2, 0.05, 'm'],
      ['meleeRun', 'Vitesse en frappant', 2, 9, 0.1, 'm/s'],
      ['btOn', 'Ralenti activé', 0, 1, 1, ''],
      ['slow', 'Facteur de ralenti', 0.15, 0.9, 0.05, '×'],
      ['btDive', 'Durée en plongeon', 0.5, 5, 0.1, 's'],
      ['btManual', 'Durée manuelle', 1, 8, 0.1, 's'],
      ['costDive', 'Coût en plongeon', 0, 100, 5, '%'],
      ['costManual', 'Coût manuel', 0, 100, 5, '%'],
      ['btBullet', 'Vitesse des balles au ralenti', 0.2, 1, 0.02, '×'],
      ['adrRegen', 'Adrénaline par seconde', 0, 10, 0.1, '%'],
      ['adrKill', 'Adrénaline par élimination', 0, 50, 5, '%'],
    ],
  ],
  [
    'Exigence',
    [
      ['headKill', 'Tête mortelle pour toi', 0, 1, 1, ''],
      ['regenMax', 'Santé regagnée sans kill', 0, 100, 5, '%'],
      ['killHeal', 'Santé rendue par kill', 0, 100, 5, '%'],
    ],
  ],
];
/* Équilibre : chaque arme domine une distance. Tout est à une balle en tête (sauf pompe de loin).
   near/far/min : dégâts pleins jusqu'à near, puis baisse jusqu'à min à partir de far.
   ads / hip / move : dispersion en visée, sans viser, et par m/s de déplacement (radians).
   stunt : dispersion en plongeon, glissade, wallrun. walk : vitesse en visée (m/s). draw : temps de sortie (s). */
export const WEAPONS = [
  {
    id: 'pistolet',
    name: 'Pistolet 9 mm',
    tag: 'Pistolet',
    role: 'Mobile et précis, 0 à 18 m',
    mag: 17,
    rate: 7.6,
    dmg: 42,
    near: 18,
    far: 36,
    min: 0.5,
    ads: 0.0035,
    hip: 0.014,
    move: 0.0012,
    stunt: 0.006,
    walk: 4.3,
    draw: 0.24,
    kick: 0.0085,
    pellets: 1,
    speed: 350,
    reload: 0.95,
    auto: false,
    short: true, // se tient à bout de bras, les deux mains sur la poignée
  },
  {
    id: 'fusil',
    name: 'Fusil d’assaut',
    tag: 'Assaut',
    role: 'Polyvalent, 10 à 35 m',
    mag: 30,
    rate: 9,
    dmg: 36,
    near: 26,
    far: 45,
    min: 0.68, // 4 balles au torse à partir de 31 m : plus loin, c'est l'affaire du sniper
    ads: 0.0022,
    hip: 0.026,
    move: 0.0032,
    stunt: 0.02,
    walk: 3.2,
    draw: 0.34,
    kick: 0.0085,
    pellets: 1,
    speed: 460,
    reload: 1.43,
    auto: true,
  },
  {
    id: 'pompe',
    chamber: true, // une cartouche à remonter entre deux tirs
    name: 'Fusil à pompe',
    tag: 'Pompe',
    role: 'Contact, 0 à 9 m',
    mag: 7,
    rate: 1.6,
    dmg: 15, // au torse, 7 plombs sur 9 suffisent
    close: 1.28, // de tout près, 6 plombs suffisent, même au bas du torse
    near: 9.5,
    far: 24,
    min: 0.4,
    // rayon de la gerbe : elle tient sur un torse jusqu'à 5 m en visant, 4 m sans viser
    ads: 0.031,
    hip: 0.042,
    move: 0.0009,
    stunt: 0.045,
    walk: 3.8,
    draw: 0.3,
    kick: 0.035,
    pellets: 9,
    speed: 250,
    reload: 1.63,
    auto: false,
  },
  {
    id: 'sniper',
    name: 'Fusil à verrou',
    tag: 'Verrou',
    role: 'Longue distance, 25 m et plus',
    mag: 1,
    single: true, // pas de chargeur : une balle à la fois, glissée à la main après chaque tir
    rate: 1, // prêt à tirer pile quand le verrou se referme : le geste dure 1 / rate
    dmg: 100,
    one: true, // mortel où que la balle touche
    near: 70,
    far: 110,
    min: 0.85,
    ads: 0.0003,
    hip: 0.05, // au jugé : un torse à 7 m, pas plus
    move: 0.006,
    stunt: 0.018,
    walk: 2.3,
    draw: 0.44,
    kick: 0.03,
    pellets: 1,
    speed: 760,
    reload: 1.97,
    auto: false,
    bolt: true,
    chamber: true,
    scope: 17,
    acog: 2.5, // l'autre modèle : grossissement de son viseur par rapport à la vue normale (la lunette de base : environ 4,7)
    open: 0.12, // temps d'ouverture de la lunette : vif sous la main ; plus long, il se sent comme un retard
  },
];
/* Variantes : le modèle choisi change un peu l'arme. Règle : le temps pour éliminer au torse reste le même à 10 % près,
   et chaque avantage se paie ailleurs. Ne figurent que les valeurs qui changent ; numéros des modèles : reelles.js.
   coups : balles au torse, puis dans un membre. sil : silencieux, l'arme s'entend de moins loin et sa flamme se voit à peine. */
export const VARIANTES = {
  pistolet: {
    1: { name: 'USP-S', mag: 12, dmg: 44, rate: 7, ads: 0.0028, kick: 0.0065, near: 20, far: 38, draw: 0.27, sil: true, plus: 'Silencieux, précis, peu de recul', moins: '12 balles, un peu plus lent' }, // prettier-ignore
    2: { name: 'Glock', mag: 20, dmg: 35.5, rate: 8.6, ads: 0.0046, hip: 0.015, kick: 0.0095, near: 12, far: 30, draw: 0.21, plus: '20 balles, cadence élevée, dégainé vite', moins: 'Une balle de plus au-delà de 14 m, moins précis' }, // prettier-ignore
    3: { name: 'Beretta', mag: 15, dmg: 48, rate: 7, near: 20, far: 38, kick: 0.0105, walk: 4, plus: 'Trois balles suffisent où qu’elles touchent', moins: '15 balles, plus de recul, plus lent' }, // prettier-ignore
  },
  fusil: {
    1: { name: 'M4', rate: 9.8, dmg: 34, near: 20, far: 40, kick: 0.0092, hip: 0.024, walk: 3.35, plus: 'Cadence élevée, maniable', moins: 'Une balle de plus au-delà de 21 m' }, // prettier-ignore
    2: { name: 'M4 classique', mag: 25, rate: 8.3, dmg: 40, near: 32, far: 55, ads: 0.0018, kick: 0.0094, hip: 0.029, walk: 3, plus: 'Frappe fort et loin', moins: '25 balles, cadence plus lente' }, // prettier-ignore
  },
  pompe: {
    1: { name: 'Benelli M4', mag: 6, rate: 2, dmg: 13.4, near: 8, far: 21, ads: 0.034, kick: 0.043, chamber: false, semi: true, plus: 'Semi-automatique : pas de pompe entre deux tirs', moins: '6 cartouches, plombs plus faibles, portée plus courte' }, // prettier-ignore
  },
};
const VAR = new Map();
export const arme = (w, m = 0) => {
  const W = WEAPONS[w],
    v = VARIANTES[W?.id]?.[m];
  if (!v) return W;
  const k = W.id + m;
  if (!VAR.has(k)) VAR.set(k, { ...W, ...v });
  return VAR.get(k);
};
// Équipement : toujours le pistolet, plus deux armes longues différentes
export const LONGS = WEAPONS.map((w, i) => i).filter((i) => !WEAPONS[i].short);
export const kitOk = (k) => {
  const a = LONGS.includes(k?.[1]) ? k[1] : LONGS[0],
    b = LONGS.includes(k?.[2]) && k[2] !== a ? k[2] : LONGS.find((i) => i !== a);
  return [0, a, b];
};
// close : dégâts en plus à bout portant, pleins jusqu'à 4 m, disparus à la distance `near`
export const falloff = (w, d) =>
  d <= w.near ? (w.close ? 1 + (w.close - 1) * Math.max(0, Math.min(1, (w.near - d) / (w.near - 4))) : 1) : d >= w.far ? w.min : 1 + ((w.min - 1) * (d - w.near)) / (w.far - w.near);
// Dégâts par zone : 3 balles au torse ou au ventre, 4 dans un bras ou une jambe (pistolet et fusil, à portée pleine).
// slow : ralentit la cible, shake : dérègle sa visée (durées en secondes).
export const ZONE = {
  head: { n: 'Tête', k: 2 },
  body: { n: 'Torse', k: 1 },
  belly: { n: 'Ventre', k: 0.95 },
  arm: { n: 'Bras', k: 0.7, shake: 0.45 },
  leg: { n: 'Jambe', k: 0.72, slow: 0.7 },
};
/* Pompe. La gerbe est régulière : un plomb au centre, trois autour, cinq au bord, le tout tourné au hasard à chaque tir.
   Même visée, même résultat : la distance et la précision décident, pas la chance.
   Tête : il faut y loger ce nombre de plombs du même tir, donc la viser vraiment. */
export const POMPE_HEAD = 2;
const RONDS = [[1, 0], [3, 0.46], [5, 0.95]]; // prettier-ignore
export function gerbe(d, sp, n = 9) {
  const r = Math.hypot(d.x, d.z) || 1e-6,
    ax = { x: d.z / r, y: 0, z: -d.x / r },
    ay = { x: ax.z * d.y - ax.y * d.z, y: ax.x * d.z - ax.z * d.x, z: ax.y * d.x - ax.x * d.y },
    t0 = Math.random() * Math.PI * 2,
    out = [];
  for (const [k, q] of RONDS)
    for (let i = 0; i < k && out.length < n; i++) {
      const a = t0 + (i / k + q * 0.23) * Math.PI * 2 + (Math.random() - 0.5) * 0.3,
        m = sp * (q + (Math.random() - 0.5) * 0.14),
        u = Math.cos(a) * m,
        v = Math.sin(a) * m,
        e = d.clone();
      e.x += ax.x * u + ay.x * v;
      e.y += ay.y * v;
      e.z += ax.z * u + ay.z * v;
      out.push(e.normalize());
    }
  return out;
}
export const PRESETS = {
  Souple: { headKill: 0, regenMax: 100, killHeal: 40 },
  Exigeant: { headKill: 1, regenMax: 50, killHeal: 25 },
  Impitoyable: { headKill: 1, regenMax: 0, killHeal: 10 },
};
/* Bots de l'arène. Même corps et mêmes armes à tous les niveaux ; ce qui change, c'est la main, la tête et le répertoire.
   reac : temps de réaction (s) · recul : retard de l'œil sur la cible (s) · main : précision d'un geste de visée (1 : bon joueur) ·
   suivi : part de la vitesse de la cible que la main accompagne · tete : part des visées à la tête, et têtes mortelles ·
   figures : goût des mouvements · sens : esquive, repli, contournement · deg : dégâts · retour : délai avant de revenir (s). */
export const NBOTS = [0, 1, 2, 3, 5, 8];
export const NIVEAUX = [
  { n: 'Facile', reac: 0.46, recul: 0.17, main: 2.6, suivi: 0.55, tete: 0, figures: 0.1, sens: 0.25, deg: 0.5, retour: 4 },
  { n: 'Normal', reac: 0.33, recul: 0.13, main: 1.7, suivi: 0.75, tete: 0.08, figures: 0.4, sens: 0.6, deg: 0.8, retour: 3.5 },
  { n: 'Difficile', reac: 0.25, recul: 0.105, main: 1.2, suivi: 0.88, tete: 0.2, figures: 0.8, sens: 0.85, deg: 1, retour: 3 },
  { n: 'Expert', reac: 0.19, recul: 0.085, main: 0.85, suivi: 0.96, tete: 0.35, figures: 1, sens: 1, deg: 1, retour: 2.6 },
];
