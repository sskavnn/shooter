/* Multijoueur en direct, sans serveur de jeu.
   - La liaison vient de claude.ai (« room »), du serveur de jeu (srv.js) ou de p2p.js ; toutes s'utilisent pareil.
   - Tout passe par la « présence » : un objet par joueur, renvoyé en entier ~30 fois/s.
     Les événements (tirs, impacts, morts) y sont gardés quelques instants avec un numéro : rien ne se perd si un envoi saute.
   - Chacun calcule son personnage et ses tirs. Le tireur décide de l'impact, la victime applique ses dégâts.
   - Le groupe se retrouve dans le hub (la map d'entraînement). Le chef, c'est-à-dire le plus ancien joueur présent, choisit
     le match et tient équipes, manches et scores ; s'il part, le suivant reprend l'état.
   - Étapes : hub -> (tour de la carte) -> count -> play -> end -> over -> hub.
   Les données reçues viennent d'autres joueurs : elles sont vérifiées et bornées avant usage.
   Avec le serveur de jeu (srv.js, dossier serveur/), seule la liaison change : les règles restent ici, chez le chef.
   Le mode « arbitre » (N.srv, N.arbitre), où un serveur tiendrait lui-même le match, n'est pas utilisé : il ne connaît pas
   les modes récents. */
import { WEAPONS, LONGS, NBOTS, NIVEAUX } from './config.js';
import { MAPS, FORMATS, buildMap } from './maps.js';
import { los } from './level.js';
import { SKINS } from './prefs.js';
import { readFins } from './stash.js';
import { reelTime } from './reel.js';
import { FINISH } from './skins.js';
import { MAL, neuve, socle, pas as pasMal, vol, lance, code as codeMal, decode as decodeMal } from './mallette.js';
import { lu } from './lancer.js';
import * as RG from './ring.js';
import { terrain } from './bulle.js';
import * as VG from './vagues.js';
import * as AR from './armes.js';
import { suivante } from './proie.js';
import * as TP from './temps.js';
import { ESSAIS, MODES_LAB, labOk } from './essais.js';
import { MODE as BALLE } from './balle.js';
import * as CO from './contagion.js';
import * as SU from './suite.js';
import * as SOL from './armes-sol.js';
import * as EJ from './ejection.js';
export const MODES = {
  elim: { n: 'Élimination', d: 'Une vie par manche, premier à 5', target: 5, time: 100 },
  // solo : pas d'équipe, chacun a son propre numéro de camp (0 à 9)
  arm: {
    n: 'Armes imposées',
    d: 'Une vie par manche, les mêmes armes pour tous, tirées au sort à chaque manche. Si ça traîne, une zone s’ouvre : tenue 5 secondes, elle donne la manche. Premier à 5',
    target: 5,
    time: 100,
  },
  ffa: { n: 'Chacun pour soi', d: 'FFA, tous contre tous : retour en 3 s, premier à 15 éliminations', target: 15, time: 420, back: 1, solo: 1 },
  tdm: { n: 'Mêlée par équipe', d: 'Retour en 3 s, premier à 25', target: 25, time: 420, back: 1 },
  ...(ESSAIS.balle ? { balle: BALLE } : {}),
  mal: {
    n: 'Mallette',
    d: 'Un point par seconde à l’équipe qui tient la mallette, pistolet seulement pour le porteur. Rester sur place arrête les points. Première à 100',
    target: 100,
    time: 420,
    back: 1,
  },
  proie: {
    n: 'La Proie',
    d: 'Une Proie seule contre tous, avec plus d’adrénaline. Qui l’élimine prend sa place. Un point par élimination, premier à 12',
    target: 12,
    time: 420,
    back: 1,
    solo: 1,
  },
  ...(ESSAIS.contagion ? { cont: CO.MODE } : {}),
  ...(ESSAIS.suite ? { suite: SU.MODE } : {}),
  ...(ESSAIS.sol ? { sol: SOL.MODE } : {}),
  ...(ESSAIS.ejection ? { eject: EJ.MODE } : {}),
  style: {
    n: 'Voltige',
    d: 'Un point par élimination, deux en pleine figure, trois si c’est dans la tête. Premier à 40',
    target: 40,
    time: 420,
    back: 1,
  },
};
/* Vue du match, choisie par le chef et la même pour tous : personne ne regarde par-dessus un angle dans une partie FPS.
   « libre » : chacun garde la sienne. */
const manches = (m) => !MODES[m]?.back; // une vie par manche
export const VUES = { tps: 'TPS', ads: 'ADS', fps: 'FPS', libre: 'Au choix' };
const vueOk = (v) => (Object.hasOwn(VUES, v) ? v : 'libre');
const MD = [
    'ground',
    'cover',
    'dive',
    'land',
    'getup',
    'slide',
    'roll',
    'vault',
    'mantle',
    'wallrun',
    'air',
    'dead',
    'lroll',
    'wheel',
    'flip',
    'hang',
    'wallclimb',
    'corner',
    'barre',
    'over',
    'dash',
  ],
  FIG = new Set(['dive', 'wallrun', 'slide', 'vault', 'wheel', 'lroll', 'flip', 'hang', 'wallclimb', 'corner', 'barre', 'over', 'dash']), // figures qui comptent en Voltige
  PARTS = ['arm', 'leg', 'belly', 'body', 'head'],
  RETARD = 65, // chez l'arbitre : le temps que les états arrivent, avant de poser les corps
  SRV = '@', // nom du serveur parmi les expéditeurs
  STALE = 6000,
  HOLD = 15000,
  ATTENTE = 45, // secondes pendant lesquelles on attend quelqu'un dont la liaison a coupé
  MAX = 10;
const PH = ['hub', 'tour', 'count', 'play', 'end', 'over'],
  CFG = { mode: 'elim', map: -1, f: 0, bt: 1 }; // carte -1 : rotation ; format 0 : selon le nombre de joueurs
/* Kill of the game des modes sans manche (chacun pour soi, mêlée, Voltige). On y revient en jeu tout de suite : ce qui fait la
   différence, c'est d'enchaîner. Sur 100 points : 40 pour la série d'éliminations, 40 pour le mouvement, 20 pour l'arme. Par-dessus,
   des bonus : le risque (peu de vie, jusqu'à 15), la rotation avant le tir (jusqu'à 16), une cible en pleine figure (3). w : arme, -1 pour la crosse ; figs : [figure, secondes avant le tir] sur les 6 dernières ;
   serie : éliminations d'avant dans le même élan, la plus récente d'abord, { dt : écart avec la suivante, figs } ;
   vie : éliminations depuis son dernier retour en jeu ;
   tour : degrés tournés d'un même côté juste avant le tir, volt : pendant une figure ou en l'air. */
const SERIE = 6, // secondes entre deux éliminations pour qu'elles se suivent
  GAIN = [16, 10, 6, 3], // chaque élimination de plus rapporte, de moins en moins
  LIEN = [7, 7, 6, 5, 4], // chaque figure différente enchaînée avant le tir, selon sa valeur
  PAUSE = 0.9, // entre deux gestes d'un même enchaînement, sept fois sur dix on touche le sol moins longtemps que ça
  POSE = new Set(['ground', 'cover', 'getup']);
const DUR = { pistolet: 22, fusil: 10, pompe: 14, sniper: 16 }, // plus l'arme pardonne, moins elle rapporte
  /* Valeur de chaque figure, d'après de vraies parties : le plongeon et la roulade reviennent quinze fois par minute, la course au
     mur quatre fois, la barre ou le corner swing presque jamais. Plus c'est rare et difficile, plus ça rapporte. */
  BEAU = { corner: 32, barre: 32, wheel: 30, hang: 28, flip: 26, over: 26, wallrun: 24, walljump: 24, wallclimb: 22, vault: 22, lroll: 20, slide: 18, mantle: 14, dash: 14, dive: 12, air: 10, roll: 6, land: 6 }; // prettier-ignore
/* La pirouette : rien sous un demi-tour franc, 4 points pour 180°, 12 pour un tour complet, 16 pour deux ; au sol, 60 %. */
const TOUR = 1.8, // secondes avant le tir
  pirouette = (d) => (d < 150 ? 0 : 4 + 8 * num((d - 180) / 160, 0, 1) + 4 * num((d - 360) / 360, 0, 1));
const belle = (id) => id === 'walljump' || FIG.has(id);
export function noteKill({ w, head, d, scoped, quick, hp, figs, cible, serie = [], vie = 1, tour = 0, volt = false }) {
  const W = WEAPONS[w],
    near = W && Math.min(W.near, 30),
    arme = num(W ? DUR[W.id] + (head ? 8 : 0) + 10 * num((d - near) / near, 0, 1) + (W.scope && d > 5 ? (!scoped ? 20 : quick ? 12 : 0) : 0) : 30, 0, 40);
  // la figure du tir
  let f = '',
    fv = '', // celle qui donne ses points, parfois finie juste avant
    v = 0,
    vf = 0;
  for (const [id, s] of figs) {
    const p = (BEAU[id] || 0) * (s < 0.35 ? 1 : s < 1.2 ? 0.6 : 0);
    if (p > v) ((v = p), (fv = id));
    if (s < 0.35 && p > vf) ((vf = p), (f = id));
  }
  /* Les figures d'avant, en remontant le temps. Chacune ne compte qu'une fois : répéter la même ne rapporte rien.
     Rester plus d'un instant au sol sans rien faire casse l'enchaînement, le reste ne vaut plus que la moitié. */
  const vues = new Set(fv ? [fv] : []);
  let lie = 0,
    k = 1,
    pose = 0,
    t0 = 0,
    n = belle(fv) ? 1 : 0;
  for (const [id, s] of figs.slice().sort((x, y) => x[1] - y[1])) {
    pose = POSE.has(id) ? pose + s - t0 : 0;
    t0 = s;
    if (pose > PAUSE) k = 0.5;
    if (!belle(id) || vues.has(id)) continue;
    vues.add(id);
    if (k === 1) n++;
    lie += ((LIEN[vues.size - (fv ? 2 : 1)] ?? 2) * k * BEAU[id]) / 24;
  }
  // figures nouvelles pendant le reste de la série
  let plus = 0;
  for (const q of serie) for (const id of q.figs) if (belle(id) && !vues.has(id)) (vues.add(id), (plus += BEAU[id] / 8));
  const b = (num((14 * v) / 32 + Math.min(26, lie) + Math.min(9, plus), 0, 35) * 40) / 35;
  // la série : pleine valeur jusqu'à 1,5 s d'écart, la moitié à 6 s ; plus un petit rien par élimination sans mourir
  let e = Math.min(5, Math.max(0, vie - 1 - serie.length));
  serie.forEach((q, i) => (e += (GAIN[i] ?? 2) * (1 - 0.5 * num((q.dt - 1.5) / (SERIE - 1.5), 0, 1))));
  e = (num(e, 0, 35) * 40) / 35;
  const a = arme / 2,
    c = 15 * (1 - num(hp, 0, 100) / 100),
    p = pirouette(tour) * (volt ? 1 : 0.6),
    x = c + p + (cible ? 3 : 0); // tout ce qui est en bonus
  return { s: Math.round(a + b + e + x), x: Math.round(x), p: Math.round(p), a: Math.round(a), b: Math.round(b), c: Math.round(c), e: Math.round(e), f, g: n, r: tour >= 330 ? 360 * Math.round(tour / 360) : tour >= 165 ? 180 : 0, n: serie.length + 1, hp: Math.round(num(hp, 0, 100)) };
}
const r2 = (v) => Math.round(v * 100) / 100,
  r3 = (v) => Math.round(v * 1000) / 1000,
  num = (v, a, b, d = 0) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d),
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  clean = (s, n = 16) =>
    String(s ?? '')
      .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '')
      .trim()
      .slice(0, n);
/* Places gardées aux absents, par jeton : { camp, score, rang dans le groupe, secondes d'attente qui restent, pseudo }. */
const abOk = (o) => {
  const R = {};
  for (const k of Object.keys(o && typeof o === 'object' ? o : {}).slice(0, 12))
    if (/^[a-z0-9]{10}$/.test(k)) R[k] = { tm: Math.floor(num(o[k]?.tm, 0, MAX - 1)), st: [num(o[k]?.st?.[0], 0, 999), num(o[k]?.st?.[1], 0, 999)], j: num(o[k]?.j, 1, 1e6, 1e6), t: num(o[k]?.t, 0, ATTENTE), n: clean(o[k]?.n) || 'Un joueur' };
  return R;
};
/* Le jeton dit que c'est toujours moi après un rechargement, alors que l'identifiant de liaison change à chaque fois.
   Un onglet le réserve tant qu'il est ouvert : deux onglets du même navigateur restent deux joueurs. */
const onglet = {
  get(k) {
    try {
      return JSON.parse(sessionStorage.getItem('tps-' + k));
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      sessionStorage.setItem('tps-' + k, JSON.stringify(v));
    } catch {}
  },
};
const reserve = async (k, ms) => {
  if (!navigator.locks) return true;
  /* On demande une réponse immédiate, libre ou pris. Surtout pas de limite de temps sur la demande elle-même : au démarrage
     la page est si occupée que la réponse peut tarder, et on croirait pris un jeton libre. */
  const essai = () =>
    new Promise((ok) => {
      navigator.locks
        .request('tps-' + k, { ifAvailable: true }, (v) => {
          ok(!!v);
          return v ? new Promise(() => {}) : undefined; // gardé jusqu'à la fermeture de la page
        })
        .catch(() => ok(false));
    });
  // l'onglet rechargé met parfois un instant à rendre le sien
  for (let r = Math.ceil(ms / 100); ; r--) {
    if (await essai()) return true;
    if (r <= 0) return false;
    await new Promise((s) => setTimeout(s, 100));
  }
};
const cfgOk = (c) => ({
  mode: MODES[c?.mode] && (labOk(c.lab) & 1 || !MODES_LAB.includes(c.mode)) ? c.mode : 'elim', // Lab coupé : ses modes aussi
  map: MAPS[c?.map] ? c.map : -1,
  f: FORMATS.includes(c?.f) ? c.f : 0,
  bt: c?.bt === 0 ? 0 : 1,
  vu: vueOk(c?.vu),
  nb: NBOTS.includes(c?.nb) ? c.nb : 3, // bots de l'arène du hub : nombre et difficulté
  dif: NIVEAUX[c?.dif] ? c.dif : 1,
  sl: c?.sl === 0 ? 0 : 1, // ralenti des bots
  lab: labOk(c?.lab), // les mécaniques du Lab en jeu (essais.js)
  vg: [0, 1, 2].includes(c?.vg) ? c.vg : -1, // map des vagues ; -1 : elle change à chaque partie
});

export const LANCE = -3; // pareil : une arme vide reçue en pleine figure
export const MELEE = -2; // à la place du numéro d'arme, dans une touche : un coup de mêlée, qui peut être paré
export function createNet(g) {
  const N = {
    on: false,
    code: '',
    team: 0,
    frozen: false,
    live: false,
    name: clean(g.store.get('pseudo', '')) || 'Joueur ' + (10 + Math.floor(Math.random() * 89)),
    M: null,
    host: false, // tient les règles du match
    chef: false, // choisit le match
    srv: false, // un serveur décide
    arbitre: false, // c'est moi, le serveur
    status: '',
  };
  let lobby = null,
    room = null,
    recs = new Map(),
    me = null,
    j0 = 0, // rang dans le groupe : 1 pour celui qui l'a créé, puis l'ordre d'arrivée
    maker = false,
    ev = [],
    fv = [],
    seq = 1,
    out = new Map(),
    prochain = 0,
    lastM = 0,
    clock = 0,
    seenRound = 0,
    seenPh = '',
    deadRound = 0,
    spec = 0,
    wkey = '',
    okv = 0,
    force = false,
    chefS = '',
    evLu = 0,
    fvLu = 0,
    eS = null, // dernier événement du serveur déjà traité
    falls = [],
    jeton = '',
    memo = 0, // dernière note du groupe en cours, pour y revenir
    reprise = null;
  let bilanM = null, // Manches en chaîne : comment la dernière s'est finie,
    teteM = false, // si la dernière élimination était en tête,
    faits = new Map(); // et les éliminations de chacun dans la manche
  let sac = []; // tirages qui ne sont pas encore sortis
  const partis = new Map(); // ceux qui viennent de disparaître : de quoi garder leur place
  /* Retard d'affichage : on montre chaque joueur un peu dans le passé, juste assez pour avoir toujours ses deux derniers états.
     Il se règle sur chaque liaison : l'écart entre deux de ses envois, plus son irrégularité mesurée. Un message sur
     cinquante se perd : on garde un envoi d'avance de plus. */
  const retard = (r) => (N.arbitre ? RETARD : (r?.tampon ?? 70)),
    regle = (r, dt) => {
      r.tard *= 1 - dt * 0.25;
      r.tampon += num(num(r.tard + r.pas * (room?.ligne?.(r.id)?.perte > 0.02 ? 2 : 1) + 8, 30, 150) - r.tampon, -dt * 25, dt * 80); // sans à-coup
    };
  const fresh = (r, t = performance.now(), lim = STALE) => t - r.seen < lim;
  const M0 = () => ({
    e: 0,
    ph: 'hub',
    n: 0,
    left: 0,
    sc: [0, 0],
    tm: {},
    st: {},
    pl: [],
    w: -1,
    mode: 'elim',
    map: 0,
    f: 5,
    bt: 1,
    vu: 'libre',
    rot: 0,
    cv: 1,
    ab: {},
    mal: null, // la mallette, en mode Mallette
    ar: -1, // Armes imposées : le tirage de la manche,
    zo: null, // et sa zone
    pr: '', // qui est la Proie
    co: null, // Contagion : la vague et les contaminés
    rg: null, // Manches en chaîne : la règle de la manche
    du: null, // le ring du hub
    va: null, // les vagues
    att: 0, // match en pause : secondes d'attente qui restent
    cfg: { ...CFG, ...cfgOk({ vu: g.view(), nb: g.store.get('bots', {}).n, dif: g.store.get('bots', {}).dif, sl: g.store.get('bots', {}).sl, vg: g.store.get('bots', {}).vg, ...g.store.get('match', CFG), lab: g.store.get('lab', undefined) }) }, // au départ, la vue de celui qui crée le groupe
  });

  // ---------- connexion ----------
  const ok10 = (k) => typeof k === 'string' && /^[a-z0-9]{10}$/.test(k);
  async function prendJeton() {
    const a = onglet.get('jeton'),
      b = g.store.get('jeton', ''),
      lire = (q, min) => (q && /^[a-z]{4}$/.test(q.c) && Date.now() - q.t < min * 6e4 ? { code: q.c, seul: !!q.s } : null);
    if (ok10(a) && (await reserve(a, 1500))) {
      jeton = a;
      const q = lire(onglet.get('groupe'), 15);
      if (q) reprise = { ...q, auto: Date.now() - onglet.get('groupe').t < 12e4 }; // même onglet, à l'instant : page rechargée
    } else if (ok10(b) && b !== a && (await reserve(b, 300))) {
      jeton = b;
      reprise = lire(g.store.get('groupe', null), 15);
    } else {
      jeton = Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => (x % 36).toString(36)).join('');
      reserve(jeton, 300);
    }
    onglet.set('jeton', jeton);
    g.store.set('jeton', jeton);
  }
  const noteGroupe = (q) => {
    onglet.set('groupe', q);
    g.store.set('groupe', q);
  };
  N.reprise = () => reprise;
  N.reprend = async () => {
    const q = reprise;
    reprise = null;
    if (!q) return '';
    const e = await N.join(q.code, q.seul); // seul dans son hub : on le rouvre sous le même code
    if (e) noteGroupe(null);
    return e;
  };
  N.aPlace = () => !!N.M?.ab[jeton];
  N.init = async () => {
    const use = window.claude?.use;
    N.status = 'wait';
    N.direct = !use;
    g.ui();
    await prendJeton();
    try {
      if (use)
        lobby = await use('room'); // page claude.ai, peut prendre une minute
      else if (window.WebSocket && (lobby = await (await import('./srv.js')).createServeur())) N.viaSrv = true;
      else if (window.RTCPeerConnection && window.crypto?.subtle) lobby = (await import('./p2p.js')).createDirect();
    } catch {
      lobby = null;
    }
    if (!lobby) {
      N.status = 'off';
      return g.ui();
    }
    N.status = 'ok';
    lobby.onPeers(
      () => g.ui(),
      (e) => {
        N.status = e.code === 'not_granted' || e.code === 'revoked' ? 'refused' : 'off';
        if (N.on) N.leave();
        g.ui();
      },
    );
    lobby.onConnection?.((c) => {
      N.linked = c;
      g.ui();
    });
    g.ui();
  };
  // parties ouvertes, lues dans la présence du salon commun
  N.games = () => {
    const G = new Map();
    for (const p of lobby?.peers?.() || []) {
      const c = p.presence?.g;
      if (p.sameTab || p.presence.v !== 3 || typeof c !== 'string' || !/^[a-z]{4}$/.test(c)) continue;
      const o = G.get(c) || { code: c, mode: MODES[p.presence.k] ? p.presence.k : 'elim', vu: vueOk(p.presence.vu), who: [] };
      o.who.push(clean(p.presence.n) || 'Joueur');
      G.set(c, o);
    }
    return [...G.values()];
  };
  // --- le serveur prend la partie en main : même code que les joueurs, sans personnage
  N.preside = (r, code) => {
    Object.assign(N, { arbitre: true, on: true, ready: true, M: M0(), code });
    room = r;
    me = SRV;
    j0 = Infinity;
    clock = performance.now();
    recs = new Map();
  };
  N.setName = (v, brut) => {
    const a = N.name;
    N.name = clean(v) || N.name;
    g.store.set('pseudo', N.name);
    if (!brut && a !== N.name) g.renomme?.(a, N.name); // chaque pseudo a son profil
    if (N.on) send({ n: N.name });
  };
  const send = (p) => room?.presence(p).catch(() => {});
  N.join = async (code, fresh_) => {
    code = String(code || '')
      .toLowerCase()
      .replace(/[^a-z]/g, '');
    if (code.length !== 4) return 'Le code fait quatre lettres.';
    if (!lobby) return 'Le multijoueur n’est pas disponible ici.';
    if (N.on) {
      N.leave();
      if (N.direct) await new Promise((s) => setTimeout(s, 400));
    }
    let r;
    try {
      r = await lobby.join('tps3-' + code);
    } catch (e) {
      return e.code === 'not_permitted'
        ? 'Ton accès à cette page ne permet pas de rejoindre une partie.'
        : 'Connexion impossible, réessaie dans un instant.';
    }
    if (N.direct && !fresh_) {
      // il faut trouver au moins un joueur de la partie
      for (let k = r.relais ? 92 : 0; k < 100 && !r.peers().some((p) => !p.sameTab); k++) await new Promise((s) => setTimeout(s, 250));
      if (!r.peers().some((p) => !p.sameTab)) {
        r.leave();
        return lobby.trouble?.()
          ? 'Partie trouvée, mais un des deux réseaux bloque la connexion directe. Essaie une autre connexion, par exemple un partage de téléphone.'
          : 'Personne trouvé avec ce code. Vérifie-le, et que la page de ton ami est toujours ouverte.';
      }
    }
    await new Promise((s) => setTimeout(s, 700));
    if (r.peers().filter((p) => !p.sameTab && p.kind !== 'agent' && p.presence?.j && p.presence.k !== jeton).length >= MAX) {
      r.leave();
      return 'Cette partie est pleine (10 joueurs).';
    }
    room = r;
    recs = new Map();
    partis.clear();
    reprise = null;
    memo = 0;
    Object.assign(BT, { chez: null, moi: false, ep: 0, vu: 0, vide: 0, ev: [], lu: null, der: 0, hid: null });
    BT.recs.clear();
    ev = [];
    fv = [];
    out.clear();
    seq = Math.floor((Date.now() - 1.7e12) / 100);
    me = null;
    maker = !!fresh_;
    j0 = Infinity; // compte comme joueur une fois entré dans le hub
    N.ready = false;
    N.want = null;
    N.file = N.vague = false;
    libere();
    clock = performance.now();
    seenRound = deadRound = 0;
    seenPh = wkey = '';
    okv = 0;
    force = N.live = false;
    falls = [];
    N.M = M0();
    N.host = N.chef = false;
    N.srv = !!r.srv;
    eS = null;
    N.frozen = false;
    N.team = 0;
    N.code = code;
    N.on = true;
    g.enter();
    r.onPeers(
      () => {},
      () => {
        if (room !== r) return;
        N.leave(true);
        g.lost('La connexion à la partie a été perdue.');
      },
    );
    send({ n: N.name, k: jeton, qt: null, j: null, e: [], f: [], s: null, m: null, wt: null, dq: null, dw: null, dv: null, gq: null, gh: null, pt: g.temps() || null, rd: null, sk: g.skin(), gs: g.fins(), gv: g.lv(), ec: g.eclipse() ? 1 : 0 });
    lobby.presence({ v: 3, g: code, n: N.name, k: N.M.cfg.mode, vu: N.M.cfg.vu }).catch(() => {});
    g.ui();
    return '';
  };
  N.link = () => (location.protocol === 'app:' ? 'https://sskavnn.github.io/shooter/' : location.origin + location.pathname) + '?partie=' + N.code + (N.viaSrv && /[?&]serveur=/.test(location.search) ? '&serveur=' + new URLSearchParams(location.search).get('serveur') : '');
  N.enter = () => {
    if (!N.on || N.ready) return;
    N.ready = true;
    /* Le meneur est le plus petit rang. Avant, c'était l'heure de l'ordinateur : une horloge en retard de quelques secondes,
       ou un ami entré dans le hub avant le créateur, et c'est lui qui prenait la main. */
    read(performance.now());
    // de retour après une coupure : je reprends mon rang, donc aussi la main si je l'avais
    j0 = N.M.ab[jeton]?.j ?? (maker ? 1 : 1 + Math.max(1, ...[...recs.values()].map((r) => r.j).filter(Number.isFinite)));
    send({ j: j0 });
  };
  // ---------- groupe : choix du match, prêt ----------
  N.setCfg = (p) => {
    if (!N.on || !N.chef) return;
    const M = N.M;
    if (N.srv) {
      const c = cfgOk({ ...M.cfg, ...p });
      g.store.set('match', c);
      return room.tell(['cfg', c]);
    }
    M.cfg = cfgOk({ ...M.cfg, ...p });
    M.cv++; // le match a changé : chacun reconfirme
    if (M.ph === 'tour') M.map = M.cfg.map < 0 ? M.rot : M.cfg.map, M.f = taille() || M.f, M.bt = M.cfg.bt, M.vu = M.cfg.vu; // prettier-ignore
    lastM = 0;
    g.store.set('match', M.cfg);
    lobby?.presence({ k: M.cfg.mode, vu: M.cfg.vu }).catch(() => {});
    g.ui();
  };
  // bots de l'arène : le chef règle, sans remettre en cause les « prêt »
  N.setBots = ({ n, dif, sl, vg }) => {
    if (!N.on || !N.chef || N.srv) return;
    N.M.cfg = cfgOk({ ...N.M.cfg, nb: n ?? N.M.cfg.nb, dif: dif ?? N.M.cfg.dif, sl: sl ?? N.M.cfg.sl, vg: vg ?? N.M.cfg.vg });
    lastM = 0;
    g.store.set('match', N.M.cfg);
    g.ui();
  };
  // le Lab : le chef règle. Couper le Lab retire aussi ses modes ; si le match préparé change, chacun reconfirme
  N.setLab = (v) => {
    if (!N.on || !N.chef) return;
    const c = cfgOk({ ...N.M.cfg, lab: v });
    if (c.mode !== N.M.cfg.mode) return N.setCfg({ lab: v });
    if (N.srv) return room.tell(['cfg', c]);
    N.M.cfg = c;
    lastM = 0;
    g.store.set('match', c);
    g.ui();
  };
  const tous = () => recs.size + (N.arbitre ? 0 : 1);
  N.isOk = (id) => (id === me ? okv : recs.get(id)?.rd) === N.M.cv;
  // le mode dont les camps sont en place : celui du match, sinon celui qui se prépare
  N.solo = () => !!MODES[['hub', 'tour'].includes(N.M?.ph) ? N.M.cfg.mode : N.M?.mode]?.solo;
  /* Dans le même camp que moi ? À la Proie, tous les chasseurs sont ensemble, contre une seule personne. */
  N.ami = (id) => (N.M.mode === 'proie' && N.live ? id !== N.M.pr && me !== N.M.pr : N.M.mode === 'cont' && N.live ? CO.pris(N.M.co, id) === CO.pris(N.M.co, me) : N.M.tm[id] === N.team);
  N.est = (mode) => N.on && N.live && N.M.mode === mode;
  N.pris = (id) => N.est('cont') && CO.pris(N.M.co, id);
  // l'équipe des gagnants, quand la manche les met au pistolet
  const auPistolet = () => N.est('suite') && N.M.rg?.k === SU.PISTOLET && N.M.rg.t === N.team;
  /* Quelqu'un à montrer par moments à ses adversaires : la Proie, la cible des manches en chaîne, le dernier survivant. */
  N.cible = () => {
    const M = N.M;
    if (!N.on || !N.live || M.ph !== 'play') return '';
    if (M.mode === 'proie') return M.pr || '';
    if (M.mode === 'suite') return M.rg?.k === SU.CIBLE ? M.rg.q : '';
    return M.mode === 'cont' && M.co ? CO.dernier(M.co, M.pl.filter((id) => id === me || recs.has(id))) : '';
  };
  // les Plateaux ne servent qu'à l'Éjection
  const enEject = () => (['hub', 'tour'].includes(N.M.ph) ? N.M.cfg.mode : N.M.mode) === 'eject';
  N.lieu = () => (enEject() ? EJ.carte().n : MAPS[N.M.map].n);
  N.armes = () => (N.on && N.live && ((N.M.mode === 'arm' && AR.TIRAGES[N.M.ar]) || (N.pris(me) && CO.KIT) || (auPistolet() && AR.TIRAGES[0]))) || (N.on && !N.live && N.enDuel && AR.TIRAGES[N.M.du?.ar]) || null; // au ring, celles que le groupe a votées
  N.manches = () => manches(N.M.mode);
  const kills = (id) => N.M.st[id]?.[0] || 0,
    present = () => N.players().filter((p) => !p.out),
    rang = (id) => 1 + present().filter((p) => kills(p.id) > kills(id)).length,
    eme = (k) => (k === 1 ? '1er' : k + 'e'),
    bilan = () => ((k) => k + (k > 1 ? ' éliminations' : ' élimination') + ' · ' + eme(rang(me)) + ' sur ' + present().length)(kills(me));
  N.resume = () => N.solo() ? (N.M.w === N.team ? 'victoire · ' : '') + bilan() : (N.M.w === N.team ? 'victoire' : N.M.w < 0 ? 'égalité' : 'défaite') + ' ' + N.M.sc[N.team] + ' à ' + N.M.sc[1 - N.team];
  N.canReady = () => N.on && (N.ready || N.arbitre) && ['hub', 'tour', 'over'].includes(N.M.ph);
  N.toggleOk = () => {
    if (!N.canReady()) return;
    okv = okv === N.M.cv ? 0 : N.M.cv;
    send({ rd: okv });
    okv ? g.S.gate() : g.S.pop();
    g.ui();
  };
  N.count = () => {
    const L = ids(performance.now(), HOLD);
    return [L.filter(N.isOk).length, Math.max(L.length, Math.min(MAX, tous()))]; // y compris ceux encore au menu
  };
  N.startNow = () => {
    if (!N.chef || !N.canReady()) return;
    if (N.srv) room.tell(['now']);
    else force = true;
  };
  N.tour = () => {
    const M = N.M;
    if (!N.chef || M.ph !== 'hub') return;
    if (N.srv) return room.tell(['tour']);
    Object.assign(M, { map: M.cfg.map < 0 ? M.rot : M.cfg.map, f: taille() || (ids(performance.now(), HOLD).length > 1 ? autoF() : 5), bt: M.cfg.bt, vu: M.cfg.vu, ph: 'tour', left: 0 }); // prettier-ignore
    lastM = 0;
  };
  N.toHub = () => {
    const M = N.M;
    if (!N.chef || M.ph === 'hub') return;
    if (N.srv) return room.tell(['hub']);
    Object.assign(M, { ph: 'hub', left: 0, cv: M.cv + 1 });
    lastM = 0;
  };
  const taille = () => (MODES[N.M.cfg.mode].solo ? 0 : N.M.cfg.f); // format choisi par le chef ; en chacun pour soi, toujours automatique
  // plus petit format qui contient tout le monde
  const autoF = () => {
    const c = [0, 0],
      L = ids(performance.now(), HOLD);
    if (N.solo()) return FORMATS.find((f) => f * 2 >= L.length) || 5; // une carte à la taille du groupe
    for (const id of L) c[N.M.tm[id] || 0]++;
    return FORMATS.find((f) => f >= Math.max(...c, 1)) || 5;
  };
  N.matchName = () => {
    const c = N.M.cfg;
    return [
      MODES[c.mode].n,
      c.vu === 'libre' ? 'vue au choix' : 'vue ' + VUES[c.vu],
      c.mode === 'eject' ? EJ.carte().n : MAPS[c.map < 0 ? N.M.rot : c.map].n,
      MODES[c.mode].solo ? '' : ((f) => f + ' contre ' + f)(c.f || autoF()),
      c.bt ? '' : 'sans ralenti',
    ]
      .filter(Boolean)
      .join(' · ');
  };
  // état de la liaison : aller-retour (ms) et part des messages perdus, avec un joueur ou en moyenne
  N.ligne = (id) => {
    if (!N.on || !room?.ligne) return null;
    if (id) return id === me ? null : room.ligne(id);
    const L = [...recs.keys()].map((k) => room.ligne(k)).filter((o) => o?.ms != null);
    return L.length ? { ms: Math.round(L.reduce((a, o) => a + o.ms, 0) / L.length), perte: Math.max(...L.map((o) => o.perte)) } : null;
  };
  N.setSkin = () => N.on && send({ sk: g.skin(), gs: g.fins(), gv: g.lv(), ec: g.eclipse() ? 1 : 0 });
  N.create = () => {
    const a = 'abcdefghjkmnprstuvwxyz';
    return N.join(Array.from({ length: 4 }, () => a[Math.floor(Math.random() * a.length)]).join(''), true);
  };
  N.leave = (perdu) => {
    if (!N.on) return;
    if (!perdu) {
      noteGroupe(null);
      send({ qt: 1 }); // départ voulu : personne ne m'attend
    }
    veutF = null;
    proieMoi = false;
    N.on = false;
    N.frozen = N.live = N.file = N.vague = false;
    libere();
    for (const r of recs.values()) if (r.bot) g.delBot(r.bot);
    for (const b of g.bots()) g.oteBot(b);
    recs.clear();
    const R = room;
    setTimeout(() => R?.leave?.().catch?.(() => {}), 150); // le temps que l'annonce parte
    room = null;
    lobby?.presence({ g: null }).catch(() => {});
    g.exit();
    g.ui();
  };
  N.wishTeam = () => {
    if (N.solo()) return;
    N.want = 1 - N.team;
    send({ wt: N.want });
    g.feed('Changement demandé, appliqué si les équipes restent équilibrées');
  };

  // ---------- envoi ----------
  const encMoi = () => {
    const q = g.snap();
    if (FIG.has(q.mode)) N.figT = performance.now();
    return enc(g.P, q, g.yaw(), g.pitch(), g.body(), g.scoped());
  };
  const enc = (P, q, yaw, pitch, body, scoped) => {
    const dead = P.st === 'dead',
      c = !dead && q.mode === 'cover' ? q.cover : null,
      n = c ? c.n : q.n || { x: 0, z: 0 },
      pl = q.plant || { x: 0, y: 0, z: 0 };
    const fl =
      (q.combat ? 1 : 0) |
      (q.blind ? 2 : 0) |
      (P.g ? 4 : 0) |
      (c?.low ? 8 : 0) |
      (c ? 16 : 0) |
      (P.bt > 0 ? 32 : 0) |
      (P.caught ? 64 : 0) |
      (P.sh > 0 ? 128 : 0) |
      (P.near ? 256 : 0) |
      (P.out ? 512 : 0) |
      (P.inv > 0 && N.live ? 1024 : 0) |
      (scoped ? 2048 : 0) |
      (P.melT < 1 ? 4096 : 0) |
      (q.tuck ? 8192 : 0) |
      (q.fast ? 16384 : 0) |
      (q.spin ? 32768 : 0) |
      (q.wd > 0.5 ? 65536 : 0) |
      (!dead && P.sonT > 0 ? 131072 : 0) |
      (P.sans?.includes(P.kit[1]) ? 262144 : 0) |
      (P.sans?.includes(P.kit[2]) ? 524288 : 0) |
      (P.nu ? 1048576 : 0) |
      (P.dc ? 2097152 : 0);
    return [
      Math.round(performance.now()),
      r3(P.p.x),
      r3(P.p.y),
      r3(P.p.z),
      r2(P.v.x),
      r2(P.v.y),
      r2(P.v.z),
      r3(yaw),
      r3(pitch),
      dead ? 11 : Math.max(0, MD.indexOf(q.dash ? 'dash' : q.mode)),
      fl,
      Math.round(P.hp),
      P.w,
      r2(P.h),
      r2(q.crouch || 0),
      r2(P.dd.x),
      r2(P.dd.z),
      n.x,
      n.z,
      q.side || 1,
      r2(q.prog || 0),
      r2(q.lean || 0),
      q.cs || 1,
      r2(q.reload || 0),
      r2(pl.x),
      r2(pl.y),
      r2(pl.z),
      r2(q.rel || 1),
      c ? r2(c.d) : 0,
      c ? r2(c.top) : r2(q.top || 0),
      c ? r2(c.hi) : 0,
      c ? r2(c.lo) : 0,
      r2(P.t),
      r3(body),
      (P.kit[1] || 0) * 100 + (P.kit[2] || 0) * 10 + (P.lw || 0),
      r2(q.bo || 0),
      ...(P.avecL ? [1 + P.lameM + 4 * P.lameF + (P.lame ? 1000 : 0), P.lame ? r2(num(P.lamU, 0, 1, 1)) : 1, (P.lamN || 0) & 1, P.lame && P.lamI >= 0 ? r2(P.lamI) : -1, r2(g.parade(P))] : []),
    ];
  };
  /* Arme de mêlée : portée ou non, en main ou non, modèle, finition, où en est le coup (1 : aucun), lequel, inspection en cours, parade (voir PARADE dans lame.js ; -1 : aucune). */
  const lameDe = (a) => {
    const c = Math.floor(num(a[36] || 0, 0, 1999)),
      k = (c % 1000) - 1;
    if (k < 0) return null;
    const f = Math.floor(k / 4),
      u = num(a[37] ?? 1, 0, 1, 1);
    return { main: c >= 1000 && a[12] === 0, m: k % 4, f: FINISH[f] && !FINISH[f].secret && FINISH[f].arme == null ? f : 0, u: u < 1 ? u : 9, n: a[38] ? 1 : 0, insp: num(a[39] ?? -1, -1, 9), par: num(a[40] ?? -1, -1, 3, -1), da: MD[a[9]] === 'dash' };
  };
  // l'équipement annoncé : le pistolet, et une ou deux armes longues différentes
  const kitDe = (kt) => [0, ...new Set([Math.floor(kt / 100), Math.floor(kt / 10) % 10].filter((i) => LONGS.includes(i)))];
  const dec = (a) => {
    if (!Array.isArray(a) || a.length < 35 || !a.every(Number.isFinite)) return null;
    const f = a[10];
    return {
      t: a[0],
      x: num(a[1], -80, 80),
      y: num(a[2], -12, 30),
      z: num(a[3], -80, 80),
      vx: num(a[4], -20, 20),
      vy: num(a[5], -25, 25),
      vz: num(a[6], -20, 20),
      yaw: wrap(a[7]),
      pitch: num(a[8], -1.3, 1.3),
      mode: MD[a[9]] === 'dash' ? 'air' : MD[a[9]] || 'ground',
      combat: !!(f & 1),
      blind: !!(f & 2),
      g: !!(f & 4),
      low: !!(f & 8),
      cov: !!(f & 16),
      bt: !!(f & 32),
      caught: !!(f & 64),
      sh: f & 128 ? 1 : -1,
      near: !!(f & 256),
      out: !!(f & 512),
      prot: !!(f & 1024),
      scoped: !!(f & 2048),
      mel: !!(f & 4096),
      tuck: f & 8192 ? 0.45 : 0,
      fast: !!(f & 16384),
      spin: !!(f & 32768),
      wd: f & 65536 ? 1 : 0,
      son: !!(f & 131072), // sonné par une parade
      nu: !!(f & 1048576), // mains vides
      dc: !!(f & 2097152), // dans sa dernière chance
      sans: (f >> 18) & 3, // armes longues lancées : 1 la première, 2 la seconde
      hp: num(a[11], 0, 100),
      w: WEAPONS[a[12]] ? a[12] : 0,
      h: num(a[13], 0.4, 1.9, 1.8),
      crouch: num(a[14], 0, 1),
      ddx: num(a[15], -1, 1),
      ddz: num(a[16], -1, 1, -1),
      nx: num(a[17], -1, 1),
      nz: num(a[18], -1, 1),
      side: a[19] < 0 ? -1 : 1,
      prog: num(a[20], 0, 1),
      lean: num(a[21], -1, 1),
      cs: a[22] < 0 ? -1 : 1,
      rel: num(a[23], 0, 1),
      px: num(a[24], -80, 80),
      py: num(a[25], -12, 30),
      pz: num(a[26], -80, 80),
      lr: num(a[27], 0.3, 2.3, 1),
      d: num(a[28], 0, 1.2, 0.32),
      top: num(a[29], 0, 9, 1.2),
      hi: num(a[30], 0, 60),
      lo: num(a[31], 0, 60),
      st: num(a[32], 0, 99),
      by: wrap(a[33]),
      kt: num(a[34], 0, 999),
      bo: num(a[35] || 0, -1, 1), // tir à l'aveuglette : décalage de l'arme
      lam: lameDe(a),
    };
  };
  /* ---------- film des dernières éliminations ----------
     Chacun garde les dernières secondes de tout le monde, telles que le réseau les donne. À la fin d'une manche
     d'Élimination, on découpe l'instant du dernier kill : le film se rejoue ensuite en 3D, sans rien échanger de plus. */
  const TR = new Map(),
    SH = [];
  let lastKill = null,
    cutAt = null,
    pend = []; // éliminations récentes, le temps de les noter puis de garder la meilleure
  // par joueur : ses éliminations depuis son dernier retour en jeu, et l'instant de sa dernière mort ; rushes : plans des dernières secondes
  const vies = new Map(),
    morts = new Map(),
    rushes = new Map(),
    MONTRE = 3; // éliminations montrées au plus dans le film
  N.clips = [];
  N.reelAt = 0;
  const filming = () => ['play', 'end', 'over'].includes(N.M?.ph);
  const rec = (id, t, a) => {
    if (!filming()) return;
    let L = TR.get(id);
    if (!L) TR.set(id, (L = []));
    if (L.length && t <= L.at(-1).t) return;
    L.push({ t, a });
    while (L.length && t - L[0].t > 7500) L.shift();
  };
  // v : 0 au jugé, 1 à la lunette, 2 lunette à peine ouverte (quickscope)
  const recShot = (id, t, w, x, y, z, v) => {
    if (!filming()) return;
    SH.push({ t, id, w, x, y, z, v });
    while (SH.length > 400 || (SH.length && t - SH[0].t > 7500)) SH.shift();
  };
  // le dernier coup parti avant la mort est celui qui a tué ; sans tir, c'est un coup de crosse
  // -2 : tué à l'arme de mêlée, qu'il avait en main à cet instant
  const enLame = (k) => {
    const s = (TR.get(k.by) || []).filter((o) => o.t < k.t + 40).at(-1);
    return !!s && !!lameDe(s.a)?.main;
  };
  const coup = (k) => !enLame(k) && SH.filter((q) => q.id === k.by && q.t < k.t + 30 && q.t > k.t - 900).at(-1);
  function cut() {
    const c = cutAt,
      k = lastKill;
    cutAt = lastKill = null;
    if (!k || k.n !== c.n || !k.by || k.by === k.victim || k.tm[k.by] === k.tm[k.victim]) return;
    const q = clip(k, c);
    if (q) N.clips.push(q);
    if (N.clips.length > 20) N.clips.shift();
  }
  // le chef note chaque élimination, avec ce que le tireur faisait à l'instant du tir
  function juge(k) {
    const s = coup(k),
      T = s ? s.t : k.t - 120,
      L0 = (TR.get(k.by) || []).filter((q) => q.t > T - 6000 && q.t < T + 40),
      L = L0.slice(L0.findLastIndex((q) => MD[q.a[9]] === 'dead') + 1), // rien de ce qu'il faisait avant de mourir ne compte
      q = L.at(-1)?.a,
      v = (TR.get(k.victim) || []).filter((o) => o.t < T + 40).at(-1)?.a;
    if (!q || !v) return null;
    // la course au mur quittée d'une poussée (saut ou plongeon) compte comme un wall jump, jusqu'au mouvement suivant
    const figs = [];
    let mur = -1e9,
      wj = false;
    for (const o of L) {
      const m = MD[o.a[9]],
        dt = (T - o.t) / 1000;
      if (m === 'wallrun') mur = o.t;
      else if (o.t - mur < 150 && (m === 'dive' || (m === 'air' && o.a[5] > 5))) {
        wj = m === 'air';
        figs.push(['walljump', dt]);
        mur = -1e9;
      } else if (m !== 'air') wj = false;
      figs.push([m === 'air' && wj ? 'walljump' : m, dt]);
    }
    // de combien il a tourné sur lui-même, sans changer de sens, et s'il était alors en pleine figure
    let tour = 0,
      volt = false;
    for (let i = L.length - 1, s = 0, sens = 0, fig = false; i > 0 && T - L[i - 1].t < TOUR * 1000; i--) {
      const e = (wrap(L[i].a[7] - L[i - 1].a[7]) * 180) / Math.PI,
        m = MD[L[i].a[9]];
      if (!sens && Math.abs(s + e) > 25) sens = Math.sign(s + e);
      s += e;
      if (belle(m) || m === 'air') fig = true;
      if (Math.abs(s) > tour) ((tour = Math.abs(s)), (volt = fig));
      if (sens && s * sens < tour - 40) break; // reparti dans l'autre sens
    }
    // sa série : tout ce qu'il a éliminé sans mourir, puis ce qui se suit de près
    const V_ = (vies.get(k.by) || []).filter((o) => o.n === k.n && (o.t > (morts.get(k.by) ?? -1e9) || k.t - morts.get(k.by) < 300)),
      serie = [];
    for (let i = V_.length - 1, t = k.t; i >= 0 && t - V_[i].t < SERIE * 1000; t = V_[i--].t) serie.push({ ...V_[i], dt: (t - V_[i].t) / 1000 });
    vies.set(k.by, [...V_, { t: k.t, n: k.n, key: k.key, figs: [...new Set(figs.map((o) => o[0]))] }].slice(-60));
    const o = noteKill({
      serie,
      vie: V_.length + 1,
      w: s ? s.w : -1,
      head: k.part === 'head',
      d: Math.hypot(q[1] - v[1], q[2] - v[2], q[3] - v[3]),
      scoped: s?.v != null ? s.v > 0 : !!(q[10] & 2048),
      quick: s?.v === 2,
      hp: q[11],
      figs,
      cible: FIG.has(MD[v[9]]) || MD[v[9]] === 'air',
      tour,
      volt,
    });
    o.q = serie.slice(0, MONTRE - 1).map((q) => q.key).reverse(); // la série, dans l'ordre
    return o;
  }
  // son porteur a droit à une fin de match à lui, plus longue de deux secondes et demie
  const porte = (id) => readFins(id === me ? g.fins() : recs.get(id)?.gs).slice(0, -1).some((f) => FINISH[f]?.secret);
  function meilleur(t) {
    const M = N.M;
    for (const k of pend) {
      if (!k.vu && t > k.t + 250) {
        k.vu = 1;
        // chacun suit les séries, pour que le chef puisse changer en cours de match ; lui seul retient la meilleure
        const o = k.play && juge(k);
        if (o && N.host && o.s >= (M.best?.s ?? 0)) {
          const avant = reelTime(M.best ? 1 + M.best.q.length : 1, M.best?.u);
          M.best = { k: k.key, ...o, u: porte(k.by) ? 1 : 0 };
          if (M.ph === 'over') M.left += Math.max(0, reelTime(1 + o.q.length, M.best.u) - avant); // dernière élimination : le film peut s'allonger
          lastM = 0;
        }
      }
      // tout le monde garde la séquence que le chef a retenue, avec les éliminations de la même série
      if (t > k.t + 2600) {
        const q = clip(k, { n: M.n, w: -1, sc: M.sc.slice() });
        if (q) rushes.set(k.key, { q, t });
        for (const [c, o] of rushes) if (t - o.t > SERIE * MONTRE * 1000) rushes.delete(c);
        if (M.best?.k === k.key) {
          const L = [...(M.best.q || []).map((c) => rushes.get(c)?.q), q].filter(Boolean);
          N.clips = q ? L.map((c, i) => ({ ...c, best: { ...M.best, i: i + 1, sur: L.length } })) : [];
        }
      }
    }
    pend = pend.filter((k) => t <= k.t + 2600);
  }
  function clip(k, c) {
    const s = coup(k),
      P0 = TR.get(k.by),
      V0 = TR.get(k.victim);
    if (!P0?.length || !V0?.length) return null;
    /* Le tireur voyait les autres avec un léger retard : on garde ce décalage, sinon sa visée tomberait à côté. */
    const lag = (id) => (id === k.by ? 0 : k.by === me ? retard(recs.get(id)) : retard(recs.get(id === me ? k.by : id)) + 40),
      T = s ? s.t : k.t - 120,
      in_ = (t) => t > T - 3400 && t < T + 2600,
      who = {};
    for (const [id, L] of TR) {
      const g_ = lag(id),
        B = L.filter((q) => in_(q.t + g_)).map((q) => ({ t: q.t + g_, a: q.a }));
      if (B.length < 4 || !(id in k.tm)) continue;
      const r = recs.get(id);
      who[id] = { B, name: nameOf(id), sk: id === me ? g.skin() : r?.sk || 0, gs: id === me ? readFins(g.fins()) : r?.gs, team: k.tm[id] };
    }
    if (!who[k.by] || !who[k.victim]) return null;
    return { T, by: k.by, victim: k.victim, part: k.part, w: s ? s.w : enLame(k) ? -2 : -1, v: s?.v, n: c.n, sc: c.sc, win: c.w, who, shots: SH.filter((q) => in_(q.t) && who[q.id]).map((q) => ({ ...q, t: q.t + lag(q.id) })) };
  }
  // états d'un joueur du film, prêts à rejouer
  N.unpack = (B) => B.map((q) => { const s = dec(q.a); return s && { ...s, t: q.t }; }).filter(Boolean); // prettier-ignore
  const push = (L, n, a) => {
    L.push([seq++, ...a]);
    while (L.length > n) L.shift();
  };
  /* Avec un serveur, chaque tir lui est envoyé : départ, direction de chaque projectile, et l'instant où je voyais chaque adversaire.
     Il remet tout le monde à sa place de cet instant-là et tranche. */
  const vus = () => {
    const t = performance.now(),
      o = {};
    for (const r of recs.values()) if (r.bot?.alive && r.off != null) o[r.id] = Math.round(t - r.off - retard(r));
    return o;
  };
  N.tir = (w, v, k, o, D) => N.srv && N.M.ph === 'play' && room.tell(['s', w, v, r2(k), [r3(o.x), r3(o.y), r3(o.z)], D.map((d) => [r3(d.x), r3(d.y), r3(d.z)]), vus()]);
  N.crosse = (id) => N.srv && N.M.ph === 'play' && room.tell(['c', id, vus()[id] ?? 0]);
  N.shot = (w, d, v) => {
    if (!N.on) return;
    push(fv, 5, ['f', w, r3(d.x), r3(d.y), r3(d.z), v]);
    recShot(me, performance.now(), w, d.x, d.y, d.z, v);
  };
  N.hit = (peer, d, part, w, dir) => {
    if (N.srv) return;
    const k = PARTS.indexOf(part),
      o = out.get(peer) || { d: 0, k: -1, w, x: dir.x, z: dir.z };
    o.d += d;
    if (k > o.k) o.k = k;
    out.set(peer, o);
  };
  // j'ai paré le coup de ce joueur ou de ce bot : lui seul, ou celui qui fait jouer le bot, le sonne ; les autres voient l'éclat
  N.pare = (id) => N.on && push(ev, 10, ['q', id]);
  N.lancer = (w, o, d) => N.on && !N.srv && push(ev, 10, ['o', w, r3(o.x), r3(o.y), r3(o.z), r3(d.x), r3(d.y), r3(d.z)]);
  N.prendArme = (i) => N.on && push(ev, 10, ['w', i, N.M.n]); // j'ai ramassé cette arme-là, cette manche-ci
  N.libre = (id) => N.on && !N.srv && push(ev, 10, ['l', id]); // je me suis libéré du ralenti de ce joueur
  N.died = (by, part) => {
    if (!N.live && !N.adv && !(N.vague && N.M.va?.ph === VG.COMBAT)) return;
    falls.push([g.P.p.x, g.P.p.z, performance.now()]);
    if (falls.length > 4) falls.shift();
    deadRound = N.M.n;
    spec = 0;
    if (N.srv) return; // le serveur l'annonce lui-même
    push(ev, 10, ['d', by || '', Math.max(0, PARTS.indexOf(part))]);
    onDeath(me, by || '', part || 'body', me + ':' + (seq - 1));
  };
  if (window.__TEST) N.g = g;
  // --- serveur : une touche ou une mort décidée par lui
  N.touche = (victim, d, part, w, dir, by, hp) => push(ev, 60, ['h', victim, Math.round(d), Math.max(0, PARTS.indexOf(part)), w, r2(dir.x), r2(dir.z), by, Math.round(hp)]);
  N.mort = (victim, by, part) => {
    push(ev, 60, ['d', victim, by || '', Math.max(0, PARTS.indexOf(part))]);
    const r = recs.get(victim);
    if (r) r.dead = N.M.n;
    onDeath(victim, by || '', part, SRV + ':' + (seq - 1));
  };
  function duServeur(q) {
    if (typeof q.chef === 'string') chefS = q.chef;
    if (q.m) readMatch(q.m, SRV);
    const E = (Array.isArray(q.e) ? q.e : []).filter((a) => Array.isArray(a) && Number.isFinite(a[0]));
    if (eS == null) eS = Math.max(0, ...E.map((a) => a[0]));
    for (const a of E) {
      if (a[0] <= eS) continue;
      eS = a[0];
      const part = PARTS[a[4]] || 'body';
      if (a[1] === 'h') {
        const dir = { x: num(a[6], -1, 1), y: 0, z: num(a[7], -1, 1) },
          hp = num(a[9], 0, 100);
        if (a[2] === me) g.damaged(num(a[3], 0, 999), part, recs.get(a[8]), dir, hp);
        else if (a[8] === me) g.confirme(recs.get(a[2])?.bot, num(a[3], 0, 999), part, hp);
      } else if (a[1] === 'd') {
        const r = recs.get(a[2]);
        if (r) {
          r.dead = N.M.n;
          if (r.bot?.alive) {
            r.bot.diedT = performance.now();
            g.fall(r.bot);
          }
        }
        onDeath(a[2], typeof a[3] === 'string' ? a[3] : '', part, SRV + ':' + a[0]);
      } else if (a[1] === 'r' && a[2] === me) g.replace([num(a[3], -80, 80), num(a[4], -12, 30), num(a[5], -80, 80)]);
    }
  }
  N.remet = (id, p) => push(ev, 60, ['r', id, r2(p[0]), r2(p[1]), r2(p[2])]);
  N.inspecte = () => N.on && push(ev, 10, ['i']);
  // signaler un adversaire (id) ou un endroit à son équipe ; au hub, tout le groupe le voit
  N.signale = (p, id) => push(ev, 10, ['p', r2(p.x), r2(p.y), r2(p.z), id || '']);
  // grappin : où il s'est planté, ou rien quand il lâche
  N.grappin = (p) => N.on && push(ev, 10, p ? ['g', r2(p.x), r2(p.y), r2(p.z)] : ['g']);
  N.fight = () => N.on && (N.M.ph === 'play' || !!N.adv);

  // ---------- réception ----------
  const nameOf = (id) => (id === me ? N.name : recs.get(id)?.name || g.bots().find((b) => b.id === id)?.name || 'Un joueur');
  // le tireur était-il en pleine figure à l'instant du tir ? (marge : le temps que la balle et le message arrivent)
  const figure = (id) => performance.now() - ((id === me ? N.figT : recs.get(id)?.figT) || -1e9) < 650;
  // l'arme en main de quelqu'un, pour les annonces : son numéro, ou le modèle de mêlée
  const arme_ = (id) => {
    if (id === me) return g.P.lame ? 'lame' + g.P.lameM : g.P.w;
    const s = recs.get(id)?.buf.at(-1);
    return s?.lam?.main ? 'lame' + s.lam.m : s?.w;
  };
  const onDeath = (victim, by, part, key) => {
    const M = N.M,
      head = part === 'head';
    // l'annonce de fin de manche peut arriver un rien avant celle de la mort
    if (filming() && by && by !== victim && (M.ph === 'play' || lastKill?.n !== M.n)) lastKill = { t: performance.now(), n: M.n, by, victim, part, tm: { ...M.tm } };
    if (filming() && MODES[M.mode].back && by && by !== victim && M.tm[by] !== M.tm[victim]) pend.push({ t: performance.now(), n: M.n, by, victim, part, key, play: M.ph === 'play', tm: { ...M.tm } });
    morts.set(victim, performance.now());
    if (by === me) g.killed(recs.get(victim)?.bot, head);
    if (by && by !== victim) g.finale(victim, by, by === me ? g.P.w : recs.get(by)?.buf.at(-1)?.w ?? 0);
    g.kill({
      by: by && by !== victim ? nameOf(by) : '',
      victim: nameOf(victim),
      foeBy: M.ph === 'hub' ? by === N.adv || by.startsWith('B:') : by !== me && !N.ami(by),
      foeVictim: M.ph === 'hub' ? victim === N.adv : victim !== me && !N.ami(victim),
      me: by === me || victim === me,
      head,
      w: arme_(by),
    });
    if (N.host && M.ph === 'hub' && M.du && RG.mort(M.du, victim)) lastM = 0;
    if (N.host && M.ph === 'hub' && M.va && VG.mort(M.va, victim)) lastM = 0;
    if (N.host && M.ph === 'play' && victim) {
      (M.st[victim] ||= [0, 0])[1]++;
      const proie = M.mode === 'proie',
        juste = !proie || by === M.pr || victim === M.pr; // un coup parti juste avant un changement de Proie ne rapporte rien
      if (M.mode === 'suite') {
        teteM = head;
        if (by && by !== victim) faits.set(by, (faits.get(by) || 0) + 1);
      }
      const pts = M.mode === 'cont' && M.co ? CO.mort(M.co, victim, by) : 1;
      if (proie && victim === M.pr) M.pr = suivante(by, victim, ids(performance.now(), HOLD).filter((id) => M.pl.includes(id)));
      if (by && by !== victim && juste && pts && M.tm[by] !== M.tm[victim]) {
        (M.st[by] ||= [0, 0])[0] += pts;
        if (M.mode === 'tdm') M.sc[M.tm[by]]++;
        if (M.mode === 'style') M.sc[M.tm[by]] += figure(by) ? (head ? 3 : 2) : 1;
      }
      lastM = 0;
    }
  };
  function readMatch(m, from) {
    if (
      !m ||
      typeof m !== 'object' ||
      !MODES[m.mode] ||
      !MAPS[m.map] ||
      !FORMATS.includes(m.f) ||
      !PH.includes(m.ph) ||
      !Array.isArray(m.sc)
    )
      return;
    const M = N.M;
    if (!(m.e > M.e || (m.e === M.e && from === N.hostId && !N.host)) || (N.srv && from !== SRV)) return;
    const tm = {},
      st = {};
    for (const k of Object.keys(m.tm || {}).slice(0, 24)) tm[k] = Math.floor(num(m.tm[k], 0, MAX - 1));
    for (const k of Object.keys(m.st || {}).slice(0, 24)) st[k] = [num(m.st[k]?.[0], 0, 999), num(m.st[k]?.[1], 0, 999)];
    N.M = {
      e: num(m.e, 0, 1e6),
      ph: m.ph,
      n: num(m.n, 0, 1e6),
      left: num(m.left, 0, 999),
      sc: [num(m.sc[0], 0, 999), num(m.sc[1], 0, 999)],
      tm,
      st,
      pl: (Array.isArray(m.pl) ? m.pl : []).slice(0, MAX).map(String),
      mode: m.mode,
      map: m.map,
      f: m.f,
      bt: m.bt ? 1 : 0,
      vu: vueOk(m.vu),
      rot: MAPS[m.rot] ? m.rot : 0,
      cv: num(m.cv, 1, 1e6, 1),
      cfg: cfgOk(m.cfg),
      w: Math.floor(num(m.w, -1, MAX - 1, -1)),
      ab: abOk(m.ab),
      att: num(m.att, 0, ATTENTE),
      mal: m.mode === 'mal' ? decodeMal(m.mal) : null,
      ar: m.mode === 'arm' && AR.TIRAGES[m.ar] ? m.ar : -1,
      zo: m.mode === 'arm' || m.mode === 'suite' ? AR.decode(m.zo) : null,
      pr: m.mode === 'proie' && typeof m.pr === 'string' ? m.pr.slice(0, 80) : '',
      co: m.mode === 'cont' ? CO.decode(m.co) : null,
      rg: m.mode === 'suite' ? SU.decode(m.rg) : null,
      du: m.ph === 'hub' ? RG.decode(m.du) : null,
      va: m.ph === 'hub' ? VG.decode(m.va) : null,
      best:
        typeof m.best?.k === 'string'
          ? { k: m.best.k.slice(0, 120), s: num(m.best.s, 0, 200), x: num(m.best.x, 0, 99) | 0, hp: num(m.best.hp, 0, 100, 100), f: Object.hasOwn(BEAU, m.best.f) ? m.best.f : '', g: num(m.best.g, 0, 20) | 0, r: num(m.best.r, 0, 3600) | 0, n: num(m.best.n, 1, 99, 1) | 0, q: (Array.isArray(m.best.q) ? m.best.q : []).slice(0, MONTRE - 1).map((c) => String(c).slice(0, 120)) }
          : null,
    };
    if (N.M.cfg.vu !== M.cfg.vu || N.M.cfg.mode !== M.cfg.mode) lobby?.presence({ k: N.M.cfg.mode, vu: N.M.cfg.vu }).catch(() => {});
  }
  let vuS = null;
  function read(t) {
    const here = new Set();
    for (const p of room.peers()) {
      if (p.kind === 'agent') continue;
      if (p.peer === SRV && !N.arbitre) {
        if (p.presence !== vuS) duServeur((vuS = p.presence));
        continue;
      }
      if (p.sameTab) {
        me = p.peer;
        continue;
      }
      here.add(p.peer);
      let r = recs.get(p.peer);
      const q = p.presence;
      if (!r)
        recs.set(
          p.peer,
          (r = { id: p.peer, buf: [], off: null, seen: t, e: null, f: null, j: Infinity, name: 'Joueur', last: null, tard: 25, pas: 30, tampon: 70 }),
        );
      if (r.last === q) continue;
      r.last = q;
      const j = Number.isFinite(q.j) ? q.j : Infinity;
      if (j !== r.j) r.seen = t; // vient d'entrer : son premier état va suivre
      if (j < Infinity && r.j === Infinity && N.M.ab[q.k]) g.feed((clean(q.n) || 'Un joueur') + ' est de retour');
      r.j = j;
      r.k = ok10(q.k) ? q.k : '';
      r.qt = !!q.qt;
      r.ep = num(q.ep, 0, 1e6);
      r.name = clean(q.n) || 'Joueur';
      r.wt = q.wt === 0 || q.wt === 1 ? q.wt : null;
      r.dq = !!q.dq;
      r.dw = Array.isArray(q.dw) ? [num(q.dw[0], 0, 1e6), num(q.dw[1], 0, AR.TIRAGES.length - 1) | 0] : null;
      r.dv = !!q.dv;
      if (r.rd !== q.rd) {
        r.rd = num(q.rd, 0, 1e6);
        g.ui();
      }
      r.sk = SKINS[q.sk] ? q.sk : 0;
      r.ec = q.ec === 1;
      const gk = JSON.stringify(q.gs ?? 0);
      if (r.gk !== gk) {
        r.gk = gk;
        r.gs = readFins(q.gs);
      }
      r.gv = Array.from({ length: 4 }, (_, i) => num(q.gv?.[i], 0, 53) | 0);
      const vu = gk + r.gv.map((v) => Math.floor(v / 10));
      if (r.vu !== vu) ((r.vu = vu), g.prevoir?.(r.gs, r.gv)); // ses skins se préparent dès son arrivée, pas au milieu de la manche
      if (q.m) readMatch(q.m, p.peer);
      lireTemps(r, q);
      r.cache = !!q.hid;
      const s = dec(q.s);
      if (s && s.t !== r.buf.at(-1)?.t) {
        const d = t - s.t;
        if (r.off == null || Math.abs(d - r.off) > 4000) {
          r.off = d;
          r.buf.length = 0;
        } else r.off = d < r.off ? d : r.off + (d - r.off) * 0.02;
        r.seen = t;
        r.tard = Math.max(r.tard, Math.min(120, d - r.off));
        if (r.buf.length) r.pas += (num(s.t - r.buf.at(-1).t, 5, 60) - r.pas) * 0.05;
        r.buf.push(s);
        rec(p.peer, s.t + r.off, q.s);
        if (FIG.has(s.mode)) r.figT = performance.now();
        if (r.buf.length > 24) r.buf.shift();
      }
      if (q.b && s) lireBots(p.peer, r, q.b, t);
      const list = (L) => (Array.isArray(L) ? L.filter((a) => Array.isArray(a) && Number.isFinite(a[0])) : []);
      const E = list(q.e),
        F = list(q.f);
      if (r.e == null && (E.length || s)) r.e = Math.max(0, ...E.map((a) => a[0])); // arrivée : on ignore le passé
      for (const a of E)
        if (a[0] > r.e) {
          r.e = a[0];
          if (N.srv || N.arbitre) continue; // seul le serveur annonce touches et morts
          if (a[1] === 'h' && BT.moi && typeof a[2] === 'string' && a[2].startsWith('B:'))
            g.blesse(a[2], num(a[3], 0, 200), PARTS[a[4]] || 'body', { x: num(a[6], -1, 1), y: 0, z: num(a[7], -1, 1) }, p.peer, a[5]);
          else if (a[1] === 'k') BT.moi && g.elimine(a[2]);
          else if (a[1] === 'j') N.host && jette(p.peer, { x: num(a[2], -1, 1, 0), y: num(a[3], -1, 1, 0), z: num(a[4], -1, 1, 0) });
          else if (a[1] === 'q' && typeof a[2] === 'string')
            g.paree(r.bot, a[2], a[2] === me ? N.fight() && (N.adv ? p.peer === N.adv : !N.ami(p.peer)) : BT.moi && a[2].startsWith('B:'));
          else if (a[1] === 'o') {
            if (!ailleurs(p.peer) && (LONGS.includes(a[2]) || (a[2] === 0 && N.est('sol')))) g.lancee(r.bot, a[2], ...lu(a.slice(3)));
          } else if (a[1] === 'l') typeof a[2] === 'string' && g.liberee(r.bot, a[2]);
          else if (a[1] === 'w') a[3] === N.M.n && g.armePrise(Math.floor(num(a[2], 0, 40)));
          else if (a[1] === 'i') r.bot && (r.bot.insT = 0); // il inspecte son arme
          else if (a[1] === 'g') r.bot && (r.bot.gr = a.slice(2, 5).every(Number.isFinite) && a.length > 4 ? { p: { x: num(a[2], -90, 90), y: num(a[3], -20, 60), z: num(a[4], -90, 90) }, t: 0 } : null);
          else if (a[1] === 'p') {
            if (!ailleurs(p.peer) && a.slice(2, 5).every(Number.isFinite) && (!N.live || N.ami(p.peer)))
              g.signal(p.peer, r.name, { x: num(a[2], -90, 90), y: num(a[3], -20, 60), z: num(a[4], -90, 90) }, typeof a[5] === 'string' ? a[5] : '');
          } else if (a[1] === 'h' && a[2] === me && N.fight() && (N.adv ? p.peer === N.adv : !N.ami(p.peer))) {
            const part = PARTS[a[4]] || 'body';
            g.damaged(num(a[3], 0, 200), part, r, { x: num(a[6], -1, 1), y: 0, z: num(a[7], -1, 1) }, undefined, a[5]);
          } else if (a[1] === 'd') {
            r.dead = N.M.n;
            if (r.bot?.alive) {
              r.bot.diedT = t;
              g.fall(r.bot);
            }
            onDeath(p.peer, typeof a[2] === 'string' ? a[2] : '', PARTS[a[3]] || 'body', p.peer + ':' + a[0]);
          }
        }
      if (r.f == null) r.f = Math.max(0, ...F.map((a) => a[0]));
      for (const a of F)
        if (a[0] > r.f) {
          r.f = a[0];
          if (a[1] === 'f' && a.length >= 6 && a.slice(2, 6).every(Number.isFinite))
            recShot(p.peer, t, WEAPONS[a[2]] ? a[2] : 0, num(a[3], -1, 1), num(a[4], -1, 1), num(a[5], -1, 1), [0, 1, 2].includes(a[6]) ? a[6] : undefined);
          if (a[1] === 'f' && r.bot?.alive && !ailleurs(p.peer) && a.length >= 6 && a.slice(2, 6).every(Number.isFinite))
            g.remoteShot(r.bot, WEAPONS[a[2]] ? a[2] : 0, { x: num(a[3], -1, 1), y: num(a[4], -1, 1), z: num(a[5], -1, 1) });
        }
    }
    for (const [id, r] of recs)
      if (!here.has(id)) {
        if (r.bot) g.delBot(r.bot);
        recs.delete(id);
        partis.set(id, { k: r.k, qt: r.qt, j: r.j, name: r.name });
        if (![...recs.values()].some((o) => r.k && o.k === r.k)) g.feed(r.name + (N.live && r.k && !r.qt ? ' a perdu la connexion, sa place est gardée' : ' est parti'), 'bad');
        g.ui();
      }
  }
  // Pose affichée : 110 ms dans le passé, entre deux états reçus
  function place(r, t) {
    const B = r.buf;
    if (!B.length) return;
    if (ailleurs(r.id)) {
      if (r.bot) g.delBot(r.bot);
      r.bot = null;
      return;
    }
    show(r, (r.bot ||= g.addBot(r.id)), B, t - r.off - retard(r), t);
  }
  function show(r, b, B, T, t, film) {
    let i = B.length - 1;
    while (i > 0 && B[i].t > T) i--;
    const a = B[i],
      c = B[i + 1] || a,
      u = c === a ? 0 : num((T - a.t) / (c.t - a.t), 0, 1),
      far = Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z) > 3,
      k = far ? 1 : u,
      L = (x, y) => x + (y - x) * k,
      ex = c === a ? num((T - a.t) / 1000, 0, 0.15) : 0,
      q = u > 0.5 ? c : a;
    b.p.x = L(a.x, c.x) + a.vx * ex;
    b.p.y = L(a.y, c.y);
    b.p.z = L(a.z, c.z) + a.vz * ex;
    b.v.x = L(a.vx, c.vx);
    b.v.y = L(a.vy, c.vy);
    b.v.z = L(a.vz, c.vz);
    b.yaw = a.yaw + wrap(c.yaw - a.yaw) * u;
    b.pitch = a.pitch + (c.pitch - a.pitch) * u;
    if (!q.combat && b.m.yaw != null) b.m.yaw = a.by + wrap(c.by - a.by) * u; // au repos, l'orientation du corps dépend de ce qui précède
    b.h = q.h;
    b.hp = q.hp;
    b.g = q.g;
    b.st = q.mode;
    b.bt = q.bt ? 1 : 0;
    b.slowed = q.bt || q.caught;
    b.name = r.name;
    b.away = !film && !fresh(r, t);
    b.team = film ? r.team : (N.M.tm[r.id] ?? 1 - N.team);
    b.prot = !film && q.prot && N.live;
    b.scoped = q.scoped;
    b.son = q.son;
    b.nu = q.nu;
    if (q.dc && !b.dc && !film) g.chance?.(b);
    b.dc = q.dc;
    if (q.mel && !b.mel) g.swung(b);
    b.mel = q.mel;
    // équipement annoncé : deux armes longues différentes, sinon l'équipement de base ; avec une arme de mêlée, une seule
    const kt = q.kt + (q.lam ? 1000 : 0) + q.sans * 10000;
    if (r.kt !== kt) {
      r.kt = kt;
      const K = kitDe(q.kt).slice(0, q.lam ? 2 : 3);
      r.sans = K.filter((_, i) => i && q.sans & i);
      r.kit = K.filter((i) => !r.sans.includes(i));
    }
    if (!film) b.sans = r.sans;
    // le coup avance d'un état à l'autre ; un nouveau coup ou une nouvelle inspection repart de son début
    const la = q.lam && { ...q.lam };
    if (la && a.lam && c.lam && c !== a) {
      if (a.lam.n === c.lam.n && a.lam.u < 1 && c.lam.u < 2 && c.lam.u > a.lam.u) la.u = a.lam.u + (c.lam.u - a.lam.u) * u;
      if (a.lam.insp >= 0 && c.lam.insp > a.lam.insp) la.insp = a.lam.insp + (c.lam.insp - a.lam.insp) * u;
      if (a.lam.par >= 0 && c.lam.par > a.lam.par && c.lam.par - a.lam.par < 0.2) la.par = a.lam.par + (c.lam.par - a.lam.par) * u;
    }
    /* Le corps est montré avec un léger retard, mais pas le coup : il part dès qu'on le reçoit, comme un tir.
       Sinon on serait touché avant de voir la lame partir. */
    if (la && !film) {
      const L = B.at(-1),
        z = L.lam;
      if (z?.main && z.u < 1) {
        const t0 = t - Math.max(0, t - r.off - L.t) - z.u * 300;
        if (b.lam0 == null || b.lamn !== z.n || Math.abs(t0 - b.lam0) > 200) ((b.lam0 = t0), (b.lamn = z.n));
        else b.lam0 += (t0 - b.lam0) * 0.3;
      }
      const v = b.lam0 == null ? 9 : (t - b.lam0) / 300;
      la.u = v < 1 ? Math.max(0, v) : 9;
      if (v < 1) la.n = b.lamn;
      la.par = z?.main && z.par >= 0 ? z.par + num((t - r.off - L.t) / 1000, 0, 0.1) : -1; // la parade aussi se voit sans retard
    }
    const lu = la?.main ? la.u : 9;
    if (lu < 1 && !(b.lam?.u < 1 && b.lam.n === la.n && b.lam.u <= lu + 0.05)) g.frappe?.(b);
    if (la?.da && !b.lam?.da) g.fonce?.(b);
    b.lam = la;
    const lw = r.kit.includes(q.kt % 10) && q.kt % 10 ? q.kt % 10 : r.kit[1];
    if (!film) b.kit = r.kit;
    g.dress(b, r.sk || 0, !N.live ? 0 : (film ? b.team === N.team : N.ami(r.id)) ? 1 : 2, r.kit.includes(q.w) ? q.w : 0, r.gs, r.kit, lw, la);
    b.m.lv = r.gv;
    const dead = q.mode === 'dead';
    if (film) b.gone = dead;
    else if (dead && b.alive) g.fall(b, q.out);
    else if (!dead && !b.alive && !(b.diedT > t - 400)) g.rise(b);
    const pr = c !== a && c.mode === a.mode && c.prog >= a.prog ? a.prog + (c.prog - a.prog) * u : q.prog;
    b.s = {
      p: b.p,
      v: b.v,
      mode: dead ? 'ground' : q.mode,
      aimYaw: b.yaw,
      pitch: b.pitch,
      combat: q.combat,
      blind: q.blind,
      bo: q.bo,
      top: q.top,
      crouch: q.crouch,
      dd: { x: q.ddx, z: q.ddz },
      n: { x: q.nx, z: q.nz },
      side: q.side,
      prog: pr,
      lean: L(a.lean, c.lean),
      cs: q.cs,
      reload: q.rel,
      sh: q.sh,
      g: q.g,
      plant: { x: q.px, y: q.py, z: q.pz },
      rel: q.lr,
      tuck: q.mode === 'air' ? q.tuck : 0,
      fast: q.fast,
      spin: q.spin,
      wd: q.wd,
      tip: q.mode === 'dive' && q.near ? 1 - num(q.st / 0.24, 0, 1) : 0,
      cover: q.cov ? { low: q.low, n: { x: q.nx, z: q.nz }, d: q.d, top: q.top, hi: q.hi, lo: q.lo, tx: -q.nz, tz: q.nx } : null,
    };
    if (b.s.mode === 'cover' && (!b.s.cover || (!q.nx && !q.nz))) b.s.mode = 'ground';
    if (['wallrun', 'wheel', 'hang', 'wallclimb'].includes(b.s.mode) && !q.nx && !q.nz) b.s.mode = 'air';
  }

  N.show = show;

  // ---------- bots de l'arène ----------
  /* Un seul joueur les fait jouer : quelqu'un qui est dans l'arène, page affichée. Il envoie leur état avec le sien, comme
     s'ils étaient d'autres joueurs. S'il s'en va, le suivant reprend les mêmes bots là où ils en étaient ; un numéro d'époque
     départage deux joueurs qui se croiraient responsables en même temps. */
  const BT = { chez: null, moi: false, ep: 0, vu: 0, vide: 0, ev: [], recs: new Map(), lu: null, der: 0 };
  Object.assign(N, {
    bots: {
      get moi() {
        return !N.on || N.srv || BT.moi;
      },
      get chez() {
        return BT.chez;
      },
      tir: (i, w, c, o, sp) => partage() && push(BT.ev, 18, ['t', i, w, c, r3(o.x), r3(o.y), r3(o.z), r3(sp)]),
      tue: (i) => N.on && !N.srv && push(ev, 10, ['k', i]),
      mort: (i, by, part) => partage() && push(BT.ev, 18, ['x', i, by, Math.max(0, PARTS.indexOf(part))]),
    },
  });
  Object.defineProperty(N, 'moi', { get: () => me });
  // pendant les vagues, ceux qui jouent sont sur une autre map que ceux restés au camp
  const auxVagues = (id) => !!(N.M?.ph === 'hub' && N.M.va?.ph && N.M.va.j.includes(id)),
    ailleurs = (id) => auxVagues(id) !== auxVagues(me);
  const partage = () => N.on && !N.srv && !N.arbitre && N.ready && N.M.ph === 'hub' && (!N.M.va?.ph || auxVagues(me));
  const iciArene = (id) => {
    if (ailleurs(id)) return false;
    if (id === me) return (auxVagues(me) || g.dansArene(g.P.p)) && !document.hidden;
    const r = recs.get(id),
      s = r?.buf.at(-1);
    return !!s && !r.cache && fresh(r, performance.now(), 2500) && (auxVagues(id) || g.dansArene(s));
  };
  function lacher(i) {
    // un autre les fait jouer : les miens deviennent de simples images des siens
    BT.moi = false;
    for (const b of g.bots()) if (!b.net) b.net = true;
    BT.recs.clear();
    if (i) BT.lu = null;
  }
  function lireBots(de, r, o, t) {
    if (N.host && N.M.va && Array.isArray(o?.v) && VG.tue(N.M.va, ...o.v)) lastM = 0; // même si je ne joue pas
    if (!partage() || !Array.isArray(o?.L)) return;
    const ep = num(o.ep, 0, 1e6),
      j = (id) => (id === me ? j0 : (recs.get(id)?.j ?? Infinity));
    if (de !== BT.chez) {
      if (ep < BT.ep || (ep === BT.ep && BT.chez && j(BT.chez) <= j(de))) return;
      if (BT.moi) lacher(1);
      BT.chez = de;
      BT.recs.clear();
      BT.lu = null;
    }
    BT.ep = ep;
    BT.vu = t;
    const la = new Set();
    for (const a of o.L.slice(0, 8)) {
      if (!Array.isArray(a) || !Number.isInteger(a[0]) || a[0] < 0 || a[0] > 7) continue;
      const s = dec(a.slice(1));
      if (!s) continue;
      la.add(a[0]);
      let q = BT.recs.get(a[0]);
      if (!q) BT.recs.set(a[0], (q = { id: 'B:' + a[0], i: a[0], buf: [] }));
      if (s.t > (q.buf.at(-1)?.t ?? -1)) q.buf.push(s);
      if (q.buf.length > 24) q.buf.shift();
    }
    for (const [i, q] of BT.recs)
      if (!la.has(i)) {
        BT.recs.delete(i);
        if (q.bot) g.oteBot(q.bot);
      }
    const E = (Array.isArray(o.e) ? o.e : []).filter((a) => Array.isArray(a) && a.slice(0, 1).every(Number.isFinite));
    if (BT.lu == null) BT.lu = Math.max(0, ...E.map((a) => a[0]));
    for (const a of E) {
      if (a[0] <= BT.lu) continue;
      BT.lu = a[0];
      const b = BT.recs.get(a[2])?.bot;
      if (!b) continue;
      if (a[1] === 't' && b.alive && WEAPONS[a[3]]) g.tirBot(b, a[3], typeof a[4] === 'string' ? a[4] : '', { x: num(a[5], -90, 90), y: num(a[6], -90, 90), z: num(a[7], -90, 90) }, num(a[8], 0, 0.3));
      else if (a[1] === 'x') {
        b.diedT = t;
        if (b.alive) g.fall(b);
        g.finale(b.id, a[3], a[3] === me ? g.P.w : recs.get(a[3])?.buf.at(-1)?.w ?? 0);
        g.mortBot(b, String(a[3]), a[4] === PARTS.indexOf('head'));
      }
    }
  }
  function bots(t) {
    if (!partage()) {
      if (BT.chez || BT.recs.size || BT.moi) {
        for (const b of g.bots()) g.oteBot(b);
        BT.recs.clear();
        BT.chez = null;
        BT.moi = false;
        BT.ev = [];
        BT.lu = null;
      }
      return;
    }
    const L = ids(t).filter(iciArene),
      tient = BT.chez && (BT.chez === me ? L.includes(me) || !L.length : L.includes(BT.chez) && t - BT.vu < 1500);
    if (!L.length) BT.vide ||= t;
    else BT.vide = 0;
    if (!L.length && t - BT.vide > 5000 && BT.chez) {
      // plus personne depuis cinq secondes : l'arène se vide
      if (BT.moi || t - BT.vu > 1500) {
        for (const b of g.bots()) g.oteBot(b);
        BT.recs.clear();
        BT.moi = false;
        BT.chez = null;
      }
      return;
    }
    if (!tient && L.length) {
      const c = L.filter((id) => id !== BT.chez || id === me)[0] ?? null;
      if (c === me) {
        BT.ep++;
        BT.chez = me;
        BT.moi = true;
        BT.ev = [];
        for (const b of g.bots()) if (b.net) g.prendBot(b);
        BT.recs.clear();
      }
    }
    if (BT.moi) return;
    const r = recs.get(BT.chez);
    if (!r || r.off == null) return;
    for (const q of BT.recs.values()) {
      if (!q.buf.length) continue;
      q.bot ||= g.bots().find((b) => b.i === q.i) || g.neufBot(q.i);
      q.name = q.bot.name;
      q.seen = r.seen;
      show(q, q.bot, q.buf, t - r.off - retard(r), t);
    }
  }
  const encBots = () => ({
    ep: BT.ep,
    v: g.vagueK(), // vague en cours et bots éliminés
    e: BT.ev.slice(),
    L: g.bots().filter((b) => b.s || b.st === 'dead').map((b) => [b.i, ...enc(b, b.s || {}, b.yaw, b.pitch, b.m.yaw ?? b.yaw, b.lun)]), // prettier-ignore
  });

  // ---------- la Mallette ----------
  const ou = (id) => {
    if (id === me) return { p: g.P.p, h: g.P.h };
    const s = recs.get(id)?.buf.at(-1);
    return s ? { p: s, h: s.h } : null;
  };
  const jette = (id, d) => {
    const M = N.M,
      q = ou(id);
    if (!M.mal || M.mal.h !== id || M.ph !== 'play' || M.att > 0 || !q || Math.hypot(d.x, d.y, d.z) < 0.1) return;
    lance(M.mal, { x: q.p.x, y: q.p.y + (q.h || 1.8) * 0.72, z: q.p.z }, d);
    lastM = 0;
  };
  N.porteur = () => (N.on && N.live && N.M.mal?.h) || '';
  N.lance = (d) => {
    if (N.porteur() !== me || N.M.ph !== 'play') return false;
    N.host ? jette(me, d) : push(ev, 10, ['j', r3(d.x), r3(d.y), r3(d.z)]);
    return true;
  };
  // état de la mallette en une ligne, pour le haut de l'écran
  N.malDit = () => {
    const m = N.M.mal,
      q = m?.h ? ((N.M.tm[m.h] ?? -1) === N.team ? 'ton équipe' : 'les adversaires') : '';
    if (!m) return '';
    if (q) return m.f ? 'porteur immobile, points arrêtés' : 'points pour ' + q;
    return m.e === 3 ? 'au sol, retour au centre dans ' + Math.max(1, Math.ceil(MAL.retour - m.t)) + ' s' : m.e === 2 ? 'mallette en l’air' : 'mallette au centre';
  };
  // le reste du haut de l'écran, pour les deux modes qui suivent
  N.zoneDit = () => {
    const z = N.M.zo;
    if (!z || N.M.ph !== 'play') return N.est('arm') && N.armes() ? N.armes().n.toLowerCase() + ' · ' : '';
    if (N.zoneDans() > 0) return 'zone dans ' + Math.ceil(N.zoneDans()) + ' s · ';
    const [a, b] = [z.t[N.team], z.t[1 - N.team]].map((v) => Math.ceil(AR.ZN.tenir - v));
    return (z.a === 2 ? 'zone disputée' : z.a === N.team ? 'zone à toi dans ' + a + ' s' : z.a >= 0 ? 'zone perdue dans ' + b + ' s' : 'zone ouverte') + ' · ';
  };
  const attendZone = () => (N.M.mode === 'suite' ? SU.ATTEND : AR.ZN.attend);
  N.zoneDans = () => attendZone() - (MODES[N.M.mode].time + (N.M.f > 2 ? 30 : 0) - N.M.left);
  N.contDit = () => {
    const c = N.M.co;
    if (!c || N.M.ph !== 'play') return '';
    const n = N.M.pl.filter((id) => (id === me || recs.has(id)) && !CO.pris(c, id)).length;
    return (CO.pris(c, me) ? 'contaminé' : 'survivant') + ' · ' + n + (n > 1 ? ' survivants' : ' survivant') + ' · vague ' + Math.ceil(c.t) + ' s · ';
  };
  // la règle de la manche, dite de mon côté
  N.regle = () => {
    const R = N.M.mode === 'suite' && N.M.rg;
    if (!R) return '';
    if (R.k === SU.CIBLE) return R.q === me ? 'Tu es la cible' : (R.t === N.team ? 'Protège ' : 'Élimine ') + nameOf(R.q);
    if (R.k === SU.PISTOLET) return R.t === N.team ? 'Ton équipe au pistolet' : 'En face, pistolet seulement';
    return R.k === SU.ZONE ? 'Zone d’entrée' : '';
  };
  N.proieDit = () => (N.M.pr === me ? 'tu es la Proie · ' : N.M.pr ? 'la Proie : ' + nameOf(N.M.pr) + ' · ' : '');
  // ce que la Proie a en plus, posé et retiré chez elle seule
  let proieMoi = false,
    contMoi = false,
    vagueMoi = 0,
    cibleMoi = 0;
  function role() {
    const k = N.live && N.M.ph === 'play' && N.pris(me),
      vg = N.est('cont') && N.M.ph === 'play' ? N.M.co?.n || 0 : 0;
    // une nouvelle vague : tout le monde repart
    if (vg !== vagueMoi) {
      if (vg && vagueMoi && N.M.pl.includes(me)) {
        contMoi = k;
        g.respawn();
        g.contamine(k, true);
      }
      vagueMoi = vg;
    }
    if (k !== contMoi) g.contamine((contMoi = k), !!vg);
    const ci = N.cible() === me && N.M.mode === 'suite' ? N.M.n : 0;
    if (ci !== cibleMoi) (cibleMoi = ci) && g.cible();
    const v = N.live && N.M.ph === 'play' && N.M.mode === 'proie' && N.M.pr === me;
    if (v === proieMoi) return;
    proieMoi = v;
    g.proie(v);
  }
  // ---------- hôte ----------
  // revenu sous un autre identifiant alors que l'ancien n'a pas encore été oublié : l'ancien ne compte plus
  const double = (r, t) => !!r.k && t - r.seen > 1500 && ((N.ready && r.k === jeton) || [...recs.values()].some((o) => o !== r && o.k === r.k && o.j < Infinity && o.seen > r.seen));
  const ids = (t, lim) =>
    [...[...recs.values()].filter((r) => fresh(r, t, lim) && !double(r, t) && r.j < Infinity).map((r) => [r.j, r.id]), ...(N.arbitre ? [] : [[j0, me]])]
      .filter((a) => a[1])
      .sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1))
      .map((a) => a[1])
      .slice(0, MAX);
  const alive = (id) =>
    N.arbitre ? N.vivant(id) : id === me ? g.P.st !== 'dead' : recs.get(id)?.buf.at(-1)?.mode !== 'dead' && (MODES[N.M.mode].back || recs.get(id)?.dead !== N.M.n); // avec retour en jeu, une mort ne dure pas toute la manche
  function rule(t, dt) {
    const M = N.M,
      L = ids(t, HOLD), // un joueur figé quelques secondes ne fait pas tomber le match
      full = MODES[M.mode],
      set = (ph, left) => {
        M.ph = ph;
        M.left = left;
        lastM = 0;
      },
      // ceux qui jouent : les premiers arrivés de chaque équipe, dans la limite du format
      line = () => N.solo() ? L.slice() : [0, 1].flatMap((k) => L.filter((id) => M.tm[id] === k).slice(0, M.f)),
      round = (left) => {
        M.n++;
        M.zo = null;
        if (M.mode === 'arm') [M.ar, sac] = AR.tire(sac, M.ar);
        else M.ar = -1;
        if (M.mode === 'suite') M.rg = bilanM ? SU.suivante(bilanM, M.rg) : SU.libre();
        else M.rg = null;
        bilanM = null;
        teteM = false;
        faits = new Map();
        M.pl = line();
        M.w = -1;
        set('count', left);
      };
    // le ring du hub ; dès que le groupe part en match, il s'arrête
    if (M.ph === 'hub' && !N.arbitre) {
      const D = (M.du ||= RG.neuf());
      if (RG.pas(D, dt, L.filter((id) => (id === me ? N.file : recs.get(id)?.dq)), voixDe(D), 2)) lastM = 0;
    } else if (M.du) ((M.du = null), (lastM = 0));
    if (M.ph === 'hub' && !N.arbitre) {
      if (VG.pas((M.va ||= VG.neuf()), dt, L.filter((id) => (id === me ? N.vague : recs.get(id)?.dv)), M.cfg.vg)) lastM = 0;
    } else if (M.va) ((M.va = null), (lastM = 0));
    // qui a disparu sans le vouloir garde sa place : camp, score et rang
    for (const id of Object.keys(M.tm)) {
      const o = recs.get(id);
      if (id === me || (o && !double(o, t))) continue;
      const q = o || partis.get(id);
      if (q?.k && !q.qt) M.ab[q.k] = { tm: M.tm[id], st: M.st[id] || [0, 0], j: num(q.j, 1, 1e6, 1e6), t: ATTENTE, n: q.name };
      delete M.tm[id];
      delete M.st[id];
      lastM = 0;
    }
    for (const id of L) {
      const k = id === me ? jeton : recs.get(id).k,
        a = k && M.ab[k];
      if (!a) continue;
      if (N.solo() ? !L.some((o) => o !== id && M.tm[o] === a.tm) : a.tm < 2) M.tm[id] = a.tm;
      const s = M.st[id] || [0, 0];
      M.st[id] = [s[0] + a.st[0], s[1] + a.st[1]];
      delete M.ab[k];
      lastM = 0;
    }
    for (const k in M.ab) M.ab[k].t = Math.max(0, M.ab[k].t - dt);
    for (const k of Object.keys(M.ab).slice(0, -12)) delete M.ab[k];
    let two = false;
    // répartit les joueurs : deux équipes équilibrées, ou un camp par personne
    const seat = () => {
      const cnt = [0, 0];
      if (N.solo()) {
        const pris = new Set();
        for (const id of L) {
          let k = M.tm[id];
          if (k == null || pris.has(k)) {
            for (k = 0; pris.has(k) || L.some((o) => o !== id && M.tm[o] === k); ) k++;
            M.tm[id] = k;
            lastM = 0;
          }
          M.st[id] ||= [0, 0];
          pris.add(k);
        }
        two = L.length > 1;
        return;
      }
      for (const k of Object.keys(M.tm)) if (M.tm[k] > 1) delete M.tm[k]; // on sort d'un chacun pour soi
      for (const id of L) if (id in M.tm) cnt[M.tm[id]]++;
      // un absent qu'on attend compte dans son équipe : personne ne prend sa place, personne ne change de camp
      for (const a of Object.values(M.ab)) if (a.t > 0 && a.tm < 2) cnt[a.tm]++;
      for (const id of L)
        if (!(id in M.tm)) {
          const k = cnt[0] <= cnt[1] ? 0 : 1;
          M.tm[id] = k;
          cnt[k]++;
          M.st[id] ||= [0, 0];
          lastM = 0;
        }
      for (const id of L) {
        const w = id === me ? null : recs.get(id).wt;
        const want = id === me ? N.want : w;
        if ((want === 0 || want === 1) && want !== M.tm[id] && cnt[want] < cnt[1 - want]) {
          cnt[M.tm[id]]--;
          M.tm[id] = want;
          cnt[want]++;
          lastM = 0;
        }
      }
      // hors combat, on rééquilibre : le dernier arrivé change de camp
      if (M.ph !== 'play')
        for (const k of [0, 1])
          while (cnt[k] - cnt[1 - k] > 1) {
            const id = L.filter((id) => M.tm[id] === k).at(-1);
            if (!id) break;
            M.tm[id] = 1 - k;
            cnt[k]--;
            cnt[1 - k]++;
            lastM = 0;
          }
      two = [0, 1].every((k) => L.some((id) => M.tm[id] === k));
    };
    seat();
    const reset = () => {
        M.sc = [0, 0];
        M.mal = null;
        M.pr = '';
        M.co = M.rg = bilanM = null;
        sac = [];
        M.best = null;
        for (const k in M.st) M.st[k] = [0, 0];
        for (const k in M.ab) M.ab[k].st = [0, 0];
      };
    const calm = M.ph === 'hub' || M.ph === 'tour',
      enJeu = !calm && M.ph !== 'over', // une fois le match fini, on laisse passer le film et les scores
      pause = M.att > 0;
    M.att = enJeu && !two ? Math.max(0, ...Object.values(M.ab).map((a) => a.t)) : 0;
    if (M.att > 0 !== pause) lastM = 0;
    // une fois la carte en place, la mallette attend sur son socle
    if (M.mode === 'mal' && !M.mal && ['count', 'play'].includes(M.ph) && wkey.startsWith(M.map + ':' + M.f + ':')) M.mal = neuve(Math.random() < 0.5 ? 0 : 1);
    // la Proie est toujours quelqu'un qui joue
    if (M.mode === 'proie' && ['count', 'play'].includes(M.ph)) {
      const J = M.pl.filter((id) => L.includes(id));
      if (!J.includes(M.pr) && J.length) ((M.pr = suivante('', '', J)), (lastM = 0));
    } else if (M.pr && M.ph !== 'over') ((M.pr = ''), (lastM = 0));
    // la Contagion : la vague en cours, et la suivante
    if (M.mode === 'cont' && ['count', 'play'].includes(M.ph)) {
      const J = M.pl.filter((id) => L.includes(id));
      if (J.length > 1 && M.att <= 0) {
        const f = !M.co ? 'neuf' : M.ph === 'play' ? CO.pas(M.co, dt, J) : '';
        if (f) {
          if (f === 'tenu') for (const id of J) if (!CO.pris(M.co, id)) (M.st[id] ||= [0, 0])[0] += CO.CONT.points.survit;
          M.co = CO.vague(M.co, J);
          lastM = 0;
        }
      }
    } else if (M.co && M.ph !== 'over') ((M.co = null), (lastM = 0));
    if (M.att > 0) return; // plus d'adversaire : chrono arrêté, on l'attend
    // il est revenu : la manche repart de zéro, une mêlée reprend là où elle en était
    if (pause && two && enJeu && (manches(M.mode) || M.ph === 'count')) return round(manches(M.mode) ? 3.5 : 6);
    M.left = Math.max(0, M.left - dt);
    if (enJeu && !two) {
      M.cv++;
      set('hub', 0);
      return;
    }
    if (calm || M.ph === 'over') {
      if (two && (force || (L.every(N.isOk) && L.length >= Math.min(MAX, tous())))) {
        M.mode = M.cfg.mode;
        seat();
        Object.assign(M, { map: M.cfg.map < 0 ? M.rot : M.cfg.map, f: taille() || autoF(), bt: M.cfg.bt, vu: M.cfg.vu }); // prettier-ignore
        reset();
        round(6);
      } else if (M.ph === 'over' && M.left <= 0) set('hub', 0);
      force = false;
    } else if (M.ph === 'count') {
      M.pl = line();
      if (M.left <= 0) set('play', full.time + (M.f > 2 && manches(M.mode) ? 30 : 0));
    } else if (M.ph === 'play') {
      if (M.mode === 'mal' && M.mal) {
        const J = M.pl.filter((id) => L.includes(id) && alive(id) && ou(id)).map((id) => ({ id, team: M.tm[id], ...ou(id) }));
        if (pasMal(M.mal, dt, J)) lastM = 0;
        M.sc = M.mal.s.map((v) => Math.min(full.target, Math.floor(v)));
      }
      const up = [0, 0];
      for (const id of M.pl) if (L.includes(id) && alive(id)) up[M.tm[id]]++; // sans objet en chacun pour soi
      const end = (w) => {
        M.w = w;
        if (M.mode === 'suite') {
          const G = L.filter((id) => M.tm[id] === w).sort((a, b) => (faits.get(b) || 0) - (faits.get(a) || 0));
          bilanM = { w, tete: teteM, meilleur: G[0] || '' };
        }
        if (w >= 0 && manches(M.mode)) M.sc[w]++;
        const over = MODES[M.mode].back || Math.max(...M.sc) >= full.target;
        if (over) {
          if (M.cfg.map < 0 && M.mode !== 'eject') M.rot = (M.map + 1) % MAPS.length;
          M.cv++;
        }
        // le film passe avant le retour au hub : derniers kills en Élimination, kill of the game ailleurs
        set(over ? 'over' : 'end', over ? 15 + reelTime(manches(M.mode) ? N.clips.length + 1 : M.best ? 1 + M.best.q.length : pend.length ? 1 : 0, manches(M.mode) ? lastKill && porte(lastKill.by) : M.best?.u) : 4);
      };
      if (full.solo) {
        const top = Math.max(...L.map(kills)),
          first = L.filter((id) => kills(id) === top);
        if (top >= full.target || M.left <= 0) end(first.length > 1 ? -1 : M.tm[first[0]]);
      } else if (manches(M.mode)) {
        const passe = full.time + (M.f > 2 ? 30 : 0) - M.left;
        // la cible est tombée : son équipe perd la manche
        if (M.mode === 'suite' && M.rg?.k === SU.CIBLE && passe > 1.2 && L.includes(M.rg.q) && M.pl.includes(M.rg.q) && !alive(M.rg.q)) return end(1 - M.tm[M.rg.q]);
        if ((M.mode === 'arm' || (M.mode === 'suite' && M.rg?.k === SU.ZONE)) && !M.zo && passe > attendZone() - AR.ZN.annonce) ((M.zo = AR.zone(socle(M.n))), (lastM = 0));
        if (M.zo && passe > attendZone()) {
          const a = M.zo.a,
            w = AR.tient(M.zo, dt, M.pl.filter((id) => L.includes(id) && alive(id) && ou(id)).map((id) => ({ team: M.tm[id], p: ou(id).p }))); // prettier-ignore
          if (a !== M.zo.a) lastM = 0;
          if (w >= 0) return end(w);
        }
        if (full.time + (M.f > 2 ? 30 : 0) - M.left > 1.2 && (!up[0] || !up[1])) end(up[0] ? 0 : up[1] ? 1 : -1);
        else if (M.left <= 0) end(up[0] === up[1] ? -1 : up[0] > up[1] ? 0 : 1);
      } else if (Math.max(...M.sc) >= full.target || M.left <= 0) end(M.sc[0] === M.sc[1] ? -1 : M.sc[0] > M.sc[1] ? 0 : 1);
    } else if (M.left <= 0) round(3.5);
    if (M.ph === 'play' && MODES[M.mode].back) {
      const p = line().filter((id) => !M.pl.includes(id));
      if (p.length)
        M.pl = M.pl
          .filter((id) => L.includes(id))
          .concat(p)
          .slice(0, MAX); // renfort en cours de mêlée
    }
  }
  N.retours = () => N.M.ph === 'play' && !!MODES[N.M.mode].back;
  N.chefVrai = () => ids(performance.now())[0];
  N.map = () => (N.on && N.M.ph !== 'hub' ? (enEject() ? EJ.carte() : buildMap(N.M.map, N.M.f)) : null);
  N.spawnAt = () => {
    const M = N.M,
      m = N.map(),
      solo = N.solo(),
      tour = ([x, y, z, a]) => [-x, y, -z, a + Math.PI]; // la carte est la même vue de l'autre bout
    if (solo && !m) return [[0, -2, 2, -4, 4][N.team % 5], 0, 8.8 + Math.floor(N.team / 5) * 1.6, 0];
    if (solo && M.ph !== 'play') return M.n % 2 ? m.ffa[N.team] : tour(m.ffa[N.team]);
    const mates = Object.keys(M.tm)
        .filter((k) => M.tm[k] === N.team)
        .sort(),
      i = Math.max(0, mates.indexOf(me));
    if (!m) return [[0, -2, 2, -4, 4][i % 5], 0, 8.8 + N.team * 1.6, 0];
    const S = solo ? [] : m.spawns[N.team];
    if (M.ph !== 'play' || !MODES[M.mode].back) return S[(i * 2 + (M.n % 2)) % S.length];
    // mêlée : l'endroit le plus sûr, loin des adversaires, hors de leur vue et près des siens
    const t = performance.now(),
      foes = [],
      pals = [];
    for (const r of recs.values()) if (r.bot?.alive) (N.ami(r.id) ? pals : foes).push(r.bot.p);
    let best = solo ? m.ffa[0] : S[0],
      bs = -1e9;
    for (const q of solo ? [...m.ffa, ...m.ffa.map(tour)] : [...m.spawns[0], ...m.spawns[1], ...m.extra]) {
      let v = Math.random() * 5 + (S.includes(q) ? 5 : 0);
      for (const p of foes) {
        const d = Math.hypot(p.x - q[0], p.z - q[2]);
        v -= Math.max(0, 22 - d) * 1.6;
        if (los({ x: p.x, y: p.y + 1.6, z: p.z }, { x: q[0], y: q[1] + 1.3, z: q[2] })) v -= 45;
      }
      let near = 99;
      for (const p of pals) near = Math.min(near, Math.hypot(p.x - q[0], p.z - q[2]));
      if (near < 1.4) v -= 60;
      else if (near < 99) v -= Math.min(10, Math.abs(near - 7) * 0.5);
      for (const [x, z, at] of falls) if (t - at < 15000 && Math.hypot(x - q[0], z - q[2]) < 10) v -= 12;
      if (v > bs) {
        bs = v;
        best = q;
      }
    }
    return best;
  };
  N.mayRespawn = (t) => {
    const M = N.M;
    if (M.ph === 'tour') return t > 2.4;
    return M.ph === 'play' && MODES[M.mode].back && M.pl.includes(me) && t > (N.pris(me) ? CO.CONT.retour : 3);
  };
  // réactions locales aux changements de phase
  function react() {
    const M = N.M,
      P = g.P,
      mine = M.tm[me],
      key = g.key;
    N.live = M.ph !== 'hub' && M.ph !== 'tour';
    if (mine != null && mine !== N.team) {
      N.team = mine;
      if (N.want === mine) {
        N.want = null;
        send({ wt: null });
      }
      if (N.live && M.ph !== 'play') g.respawn();
      g.ui();
    }
    // la carte suit l'étape : hub, puis terrain du match ; règles (ralenti, adrénaline) posées au même moment
    const w = M.ph === 'hub' ? 'hub' : M.map + ':' + M.f + ':' + M.bt + ':' + M.vu + ':' + N.live + (enEject() ? ':eject' : '');
    if (w !== wkey) {
      const first = !wkey;
      wkey = w;
      g.world(N.map(), M.bt, N.live, M.ph === 'hub' || M.vu === 'libre' ? null : M.vu); // au hub, chacun s'entraîne avec sa vue
      if (!first || M.ph !== 'hub') g.respawn();
      prochain = 0;
    }
    const inn = M.pl.includes(me);
    if (M.ph === 'play' && MODES[M.mode].back && inn && P.out && M.n === seenRound) g.respawn();
    if (M.ph === seenPh && M.n === seenRound) return;
    const newRound = M.n !== seenRound,
      solo = N.solo(),
      sc = solo ? bilan() : M.sc[N.team] + ' à ' + M.sc[1 - N.team],
      out = () => {
        g.sitOut();
        g.toast(
          manches(M.mode) && M.ph === 'play' ? 'Manche en cours' : 'Équipe au complet',
          manches(M.mode) && M.ph === 'play' ? 'Tu entres à la prochaine' : 'Tu regardes ce match',
        );
      };
    if (newRound) g.mkGlass();
    if (newRound && !(M.sc[0] + M.sc[1])) {
      N.clips = [];
      vies.clear();
      rushes.clear();
    }
    N.reelAt = M.ph === 'over' ? performance.now() + 3200 : 0;
    if ((M.ph === 'end' || M.ph === 'over') && manches(M.mode)) cutAt = { at: performance.now() + 2500, n: M.n, w: M.w, sc: M.sc.slice() };
    if (M.ph === 'count' && newRound) {
      deadRound = 0;
      falls = [];
      if (!inn) out();
      else {
        g.respawn();
        const a = M.sc[0] + M.sc[1] > 0;
        g.toast(
          a ? sc : N.lieu(),
          N.regle() ? N.regle() : N.armes() ? N.armes().n : a ? 'Prépare-toi' : MODES[M.mode].n + ' · ' + (solo ? M.pl.length + ' joueurs' : M.f + ' contre ' + M.f) + (M.vu === 'libre' ? '' : ' · vue ' + VUES[M.vu]) + (M.bt ? '' : ' · sans ralenti'),
        );
      }
      g.S.pop();
    } else if (M.ph === 'play') {
      if (!inn) out();
      else {
        if (newRound) g.respawn();
        P.inv = Math.max(P.inv, 1.5);
        g.toast('Combat', '');
        g.S.gate();
      }
    } else if (M.ph === 'end') {
      g.toast(M.w < 0 ? 'Manche nulle' : M.w === N.team ? 'Manche gagnée' : 'Manche perdue', sc);
      M.w === N.team ? g.S.win() : g.S.fail();
    } else if (M.ph === 'over') {
      g.toast(M.w === N.team ? 'Victoire' : solo && rang(me) > 1 ? eme(rang(me)) + ' place' : M.w < 0 ? 'Égalité' : 'Défaite', sc + ' · ' + key('KeyG') + ' pour enchaîner');
      M.w === N.team ? g.S.win() : g.S.fail();
    } else if (M.ph === 'tour') g.toast(N.lieu(), 'Visite libre, ' + key('KeyG') + ' quand tu es prêt');
    else if (seenPh) g.toast('Retour au hub', key('KeyG') + ' quand tu es prêt');
    else g.toast('Hub du groupe', 'Entraîne-toi, puis ' + key('KeyG') + ' quand tu es prêt');
    seenPh = M.ph;
    seenRound = M.n;
    g.ui();
  }

  // ---------- le ring du hub ----------
  let vuD = '';
  Object.assign(N, { file: false, enDuel: false, adv: '' }); // dans la file ; en plein duel ; mon adversaire, le temps du combat
  function libere() {
    maVoix = null;
    N.enDuel = false;
    N.adv = vuD = '';
  }
  const ring = () => (N.on && N.ready && N.M.ph === 'hub' && N.M.du) || null,
    coin = (D) => (D && D.ph ? [D.a, D.b].indexOf(me) : -1); // 0 ou 1 si je suis l'un des deux, -1 sinon
  N.veutRing = () => {
    if (!N.on || N.srv || N.M.ph !== 'hub') return;
    N.file = !N.file;
    send({ dq: N.file ? 1 : null });
    N.file ? g.S.gate() : g.S.pop();
  };
  // mon choix d'armes, gardé avec le numéro du duel : un vote en retard ne compte pas pour le suivant
  let maVoix = null;
  const voixDe = (D) =>
    [D.a, D.b].map((id) => (id === me ? maVoix : recs.get(id)?.dw))
      .filter((v) => v && v[0] === D.d)
      .map((v) => v[1]);
  // le vote en cours, pour les deux duellistes seulement ; rien pour les autres
  N.scrutin = () => {
    const D = ring();
    if (D?.ph !== RG.VOTE || coin(D) < 0) return null;
    return { contre: nameOf(coin(D) ? D.a : D.b), left: D.left, voix: voixDe(D), moi: maVoix?.[0] === D.d ? maVoix[1] : -1 };
  };
  N.vote = (i) => {
    const D = ring();
    if (D?.ph !== RG.VOTE || coin(D) < 0 || !AR.TIRAGES[i]) return false;
    send({ dw: (maVoix = [D.d, i]) });
    return true;
  };
  const enBulle = () => {
    const D = ring();
    return D?.g && D.ph !== RG.VIDE && D.ph !== RG.VOTE && AR.TIRAGES[D.ar] ? D : null;
  };
  // le terrain du duel, du compte à rebours jusqu'à la fin ; la même graine donne le même chez tout le monde
  N.terrain = () => {
    const D = enBulle();
    return D && terrain(D.g, AR.TIRAGES[D.ar]);
  };
  // pour les spectateurs : qui se bat, et le score
  N.affiche = () => {
    const D = enBulle();
    return D && { ids: [D.a, D.b], noms: [nameOf(D.a), nameOf(D.b)], s: D.s, armes: AR.TIRAGES[D.ar].n };
  };
  function duel() {
    const D = ring(),
      k = coin(D),
      dedans = k >= 0 && !!enBulle(),
      sort = N.enDuel && !dedans;
    if (N.file && N.M.ph !== 'hub') ((N.file = false), send({ dq: null }));
    N.enDuel = dedans;
    N.adv = dedans && D.ph === RG.COMBAT ? (k ? D.a : D.b) : '';
    if (sort) g.finDuel(N.live);
    const cle = D ? D.d + ':' + D.n + ':' + D.ph : '';
    if (cle === vuD) return;
    vuD = cle;
    if (maVoix && D?.ph !== RG.VOTE) send({ dw: (maVoix = null) });
    if (!D?.ph) return;
    const debut = D.ph === RG.COMPTE && !(D.s[0] + D.s[1]) && !D.nul,
      autre = nameOf(k ? D.a : D.b),
      armes = AR.TIRAGES[D.ar]?.n || '',
      sc = k < 0 ? '' : D.s[k] + ' à ' + D.s[1 - k];
    if (D.ph === RG.VOTE) {
      g.feed(nameOf(D.a) + ' contre ' + nameOf(D.b) + ' : ' + (k < 0 ? 'ils choisissent leurs armes' : 'votez pour vos armes'));
      g.S.pop();
    } else if (k < 0) {
      if (debut) g.feed('Armes du duel : ' + armes.toLowerCase());
      else if (D.ph === RG.FIN && D.w >= 0) g.feed(nameOf(D.w ? D.b : D.a) + ' gagne le duel');
    } else if (D.ph === RG.COMPTE) {
      g.duel(k, N.M.cfg.bt);
      g.toast(debut ? armes : sc, debut ? 'Contre ' + autre + ', premier à ' + RG.RING.but + ' · ' + N.terrain().n : 'Prépare-toi');
      g.S.pop();
    } else if (D.ph === RG.COMBAT) {
      g.combat();
      g.toast('Combat', '');
      g.S.gate();
    } else if (D.ph === RG.FIN) {
      g.toast(D.w < 0 ? 'Duel arrêté' : D.w === k ? 'Duel gagné' : 'Duel perdu', D.w < 0 ? 'Deux manches sans résultat' : sc);
      D.w === k ? g.S.win() : g.S.fail();
      if (D.w < 0 && N.file) ((N.file = false), send({ dq: null }));
    }
  }
  // les deux lignes de l'écran sous la bulle
  N.ecran = () => {
    const D = ring(),
      T = g.key('KeyT');
    if (!D) return N.on ? ['RING 1 CONTRE 1', ''] : ['RING 1 CONTRE 1', 'S’ouvre quand tu joues en groupe'];
    if (!D.ph) return D.q.length ? [nameOf(D.q[0]) + ' attend', 'Touche ' + T + ' pour l’affronter'] : ['RING 1 CONTRE 1', 'Touche ' + T + ' pour entrer dans la file'];
    if (D.ph === RG.VOTE) return [nameOf(D.a) + ' contre ' + nameOf(D.b), 'Ils votent pour leurs armes : ' + Math.ceil(D.left) + ' s'];
    if (D.ph === RG.FIN) return D.w < 0 ? ['Duel arrêté', ''] : [nameOf(D.w ? D.b : D.a) + ' gagne', Math.max(...D.s) + ' à ' + Math.min(...D.s)];
    return [nameOf(D.a) + '  ' + D.s[0] + ' – ' + D.s[1] + '  ' + nameOf(D.b), (AR.TIRAGES[D.ar]?.n || '') + '  ·  touche ' + g.key('KeyN') + ' pour les caméras'];
  };
  // consigne du haut de l'écran, au hub
  N.ringDit = () => {
    const D = ring(),
      T = '[' + g.key('KeyT') + '] ';
    if (!D || N.srv) return '';
    if (coin(D) >= 0) return T + (D.ph === RG.VOTE ? 'renoncer au duel' : 'sortir du ring');
    const i = D.q.filter((id) => !D.ph || (id !== D.a && id !== D.b)).indexOf(me);
    return !N.file ? T + 'file du ring' : (i < 0 ? 'inscrit' : eme(i + 1)) + ' dans la file du ring, ' + T + 'sortir';
  };

  // ---------- les vagues ----------
  N.vague = false; // je joue, ou je veux jouer
  N.veutVague = (v) => {
    if (!N.on || N.srv || v === N.vague) return;
    N.vague = v;
    if (v && N.file) N.veutRing(); // on ne peut pas être aux deux
    send({ dv: v ? 1 : null });
  };
  // ce que le meneur compte de son côté
  N.vagueTue = (v) => N.host && N.M.va && VG.tue(N.M.va, ...v) && (lastM = 0);
  N.vaguePoint = (id) => N.host && N.M.va && VG.point(N.M.va, id) && (lastM = 0);
  N.nom = nameOf;

  // ---------- temps du parcours et fantômes ----------
  /* Chacun annonce son meilleur temps (pt). Pour courir contre quelqu'un, on lui demande son passage (gq) ; il l'envoie alors en
     morceaux (gh), en boucle jusqu'à ce que plus personne ne le demande : un morceau perdu repasse au tour d'après. */
  let veutF = null, // { id, t, L, n }
    gqDit = '',
    ghI = 0,
    ghT = 0,
    ghOn = false;
  N.monTemps = () => N.on && send({ pt: g.temps() || null });
  // nom : contre qui je veux courir, ou rien
  N.veutFantome = (nom, t) => {
    const r = nom && [...recs.values()].find((o) => o.name === nom && o.pt === t);
    if (r?.id === veutF?.id && t === veutF?.t) return;
    veutF = r ? { id: r.id, t, L: [], n: 0 } : null;
  };
  function fantomes(t) {
    const calme = N.M.ph === 'hub' && !N.srv;
    if (veutF && (!calme || !recs.has(veutF.id))) veutF = null;
    const q = veutF ? veutF.id + '/' + veutF.t : '';
    if (q !== gqDit) ((gqDit = q), send({ gq: veutF ? [veutF.id, veutF.t] : null }));
    const pt = g.temps(),
      sert = calme && pt && [...recs.values()].some((r) => r.gq?.[0] === me && r.gq[1] === pt) && g.fantome();
    if (!sert) {
      if (ghOn) ((ghOn = false), send({ gh: null }));
      return;
    }
    if (t - ghT < 90) return;
    ghT = t;
    ghOn = true;
    const n = Math.ceil(sert.length / TP.MORCEAU);
    ghI = (ghI + 1) % n;
    send({ gh: [pt, ghI, n, sert.slice(ghI * TP.MORCEAU, (ghI + 1) * TP.MORCEAU)] });
  }
  function lireTemps(r, q) {
    const pt = TP.temps(q.pt),
      gq = Array.isArray(q.gq) && typeof q.gq[0] === 'string' ? q.gq : null;
    r.gq = gq;
    if (pt !== r.pt || r.ptN !== r.name) {
      const avant = r.ptN === r.name ? r.pt : 0;
      r.pt = pt;
      r.ptN = r.name;
      if (pt) g.tempsDe(r.name, pt, avant);
    }
    const h = q.gh;
    if (!veutF || veutF.id !== r.id || !Array.isArray(h) || h[0] !== veutF.t || typeof h[3] !== 'string' || h[3].length > TP.MORCEAU) return;
    const n = Math.floor(num(h[2], 1, 80, 1)),
      i = Math.floor(num(h[1], 0, n - 1));
    if (veutF.n !== n) ((veutF.n = n), (veutF.L = []));
    if (veutF.L[i] != null) return;
    veutF.L[i] = h[3];
    if (veutF.L.filter((v) => v != null).length < n) return;
    g.recuFantome(r.name, veutF.t, veutF.L.join(''));
    veutF = null;
  }

  // ---------- à chaque pas ----------
  N.step = () => {
    if (!N.on) return;
    const t = performance.now(),
      dt = Math.min(5, (t - clock) / 1000);
    clock = t;
    read(t);
    for (const r of recs.values()) regle(r, dt);
    if (!me) return;
    if (t - memo > 1500) {
      memo = t;
      noteGroupe({ c: N.code, t: Date.now(), s: !recs.size && N.M.ph === 'hub' && !Object.values(N.M.ab).some((a) => a.t > 0) ? 1 : 0 });
    }
    if (!N.ready) {
      if (!N.srv) N.hostId = ids(t)[0]; // encore au menu : on suit déjà le match
      return;
    }
    const L = ids(t);
    N.chefId = N.srv ? chefS : L[0];
    N.hostId = N.srv ? SRV : L[0];
    const was = N.host;
    N.host = N.arbitre || (!N.srv && L[0] === me);
    N.chef = N.arbitre || N.chefId === me;
    if (N.host) {
      if (!was) {
        N.M.e++;
        lastM = 0;
      }
      // quelqu'un a connu un état plus récent que le mien : je repars au-dessus pour être suivi
      const top = Math.max(0, ...[...recs.values()].map((r) => r.ep || 0));
      if (top > N.M.e) {
        N.M.e = top + 1;
        lastM = 0;
      }
      rule(t, dt);
    } else {
      if (N.M.att > 0) N.M.att = Math.max(0.01, N.M.att - dt);
      else {
        N.M.left = Math.max(0, N.M.left - dt);
        if (N.M.du) N.M.du.left = Math.max(0, N.M.du.left - dt);
        if (N.M.va) N.M.va.left = Math.max(0, N.M.va.left - dt);
        const m = N.M.mal,
          z = N.M.zo;
        if (z && N.M.ph === 'play' && z.a >= 0 && z.a < 2) z.t[z.a] = Math.min(AR.ZN.tenir, z.t[z.a] + dt);
        if (m && N.M.ph === 'play') {
          m.t += dt;
          if (m.e === 2) vol(m, dt);
        }
      }
      if (was) send({ m: null });
    }
    react();
    role();
    duel();
    fantomes(t);
    N.frozen = (N.M.ph === 'count' && !N.M.att) || (N.enDuel && N.M.du?.ph === RG.COMPTE);
    if (cutAt && t > cutAt.at) cut();
    if (pend.length) meilleur(t);
    for (const r of recs.values()) place(r, t);
    bots(t);
    // impacts du pas, regroupés par cible
    for (const [id, o] of out) push(ev, 10, ['h', id, Math.round(o.d), Math.max(0, o.k), o.w, r2(o.x), r2(o.z)]);
    out.clear();
    /* Cadence d'envoi : 60 par seconde si la liaison le permet. En direct, chacun envoie à tous les autres :
       au-delà de 6 joueurs on revient à 30, pour ne pas saturer une petite connexion. */
    const pas = 1000 / (N.srv || N.arbitre || room.relais || (room.vite && recs.size < 6) ? 60 : 30);
    if (t >= prochain - 1) {
      if (N.arbitre && evLu === seq && t - lastM <= 400) return;
      evLu = seq;
      prochain = Math.max(prochain + pas, t); // rendez-vous fixes : la même cadence sur un écran 60, 144 ou 240 Hz
      const q = N.srv ? {} : { ep: N.M.e, e: ev.slice() };
      if (N.arbitre) q.chef = L[0] || '';
      else {
        const own = (q.s = encMoi());
        if (!N.srv || fvLu !== seq) q.f = fv.slice();
        fvLu = seq;
        rec(me, t, own);
      }
      if (BT.moi && partage()) {
        // trente fois par seconde suffisent : ils sont affichés entre deux états, comme les joueurs
        if (t - BT.der > 30) ((BT.der = t), (q.b = encBots()));
      } else if (BT.der) ((BT.der = 0), (q.b = null));
      const hid = document.hidden ? 1 : null;
      if (hid !== BT.hid) q.hid = BT.hid = hid;
      if (N.host && t - lastM > 400) {
        lastM = t;
        const M = N.M;
        q.m = {
          ...M,
          left: r2(M.left),
          sc: M.sc.slice(),
          tm: { ...M.tm },
          st: JSON.parse(JSON.stringify(M.st)),
          pl: M.pl.slice(),
          ab: Object.fromEntries(Object.entries(M.ab).map(([k, a]) => [k, { ...a, t: r2(a.t) }])),
          att: r2(M.att),
          mal: codeMal(M.mal),
          zo: AR.code(M.zo),
          co: CO.code(M.co),
          rg: SU.code(M.rg),
          du: RG.code(M.du),
          va: VG.code(M.va),
          cfg: { ...M.cfg },
        };
      }
      send(q);
    }
  };
  // ---------- affichage ----------
  N.spectate = () => {
    const a = [...recs.values()].filter((r) => r.bot?.alive && (N.M.ph !== 'hub' || (N.M.va && VG.debout(N.M.va, r.id)))).sort((x, y) => N.ami(y.id) - N.ami(x.id));
    return a.length ? a[spec % a.length].bot : null;
  };
  N.nextSpec = () => spec++;
  N.hud = () => {
    const M = N.M,
      t = Math.max(0, M.left),
      mmss = Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'),
      [ok, all] = N.count(),
      mine = N.isOk(me) ? 'Tu es prêt' : '[' + g.key('KeyG') + '] prêt',
      calm = all < 2 ? { time: N.code.toUpperCase(), sub: 'code du groupe, en attente d’un joueur' } : { time: ok + ' / ' + all, sub: 'prêts' };
    const D = ring(),
      k = coin(D);
    if (k >= 0 && D.ph !== RG.VOTE) {
      const s = Math.ceil(D.left);
      return { zone: 'Ring', sub: N.ringDit(), top: { time: D.ph === RG.COMPTE ? String(s) : D.s[k] + ' – ' + D.s[1 - k], sub: 'contre ' + nameOf(k ? D.a : D.b) + (D.ph === RG.COMBAT && s <= 15 ? ' · ' + s + ' s' : '') }, ok: '' };
    }
    if (M.ph === 'hub') return { zone: null, sub: N.matchName(), top: calm, ok: mine };
    if (M.ph === 'tour') return { zone: 'Visite · ' + N.lieu(), sub: N.matchName(), top: calm, ok: mine };
    if (M.att > 0) {
      const qui = Object.values(M.ab).filter((a) => a.t > 0).map((a) => a.n); // prettier-ignore
      return { zone: 'Match en pause', sub: 'Connexion perdue : ' + qui.join(', '), top: { time: String(Math.ceil(M.att)), sub: 'on attend son retour' }, ok: '' };
    }
    const L = N.players().filter((p) => !p.out),
      T = MODES[M.mode].target;
    const solo = N.solo(),
      autres = L.filter((p) => !p.me);
    return {
      zone: M.ph === 'play' ? '' : MODES[M.mode].n + ' · ' + N.lieu(),
      sub: M.ph === 'count' ? '[' + g.key('Tab') + '] tableau des scores' : '',
      top: {
        team: [0, 1].map((k) => L.filter((p) => (p.team === N.team) === !k).map((p) => ({ dead: p.dead, me: p.me }))),
        score: solo ? [kills(me), Math.max(0, ...autres.map((p) => kills(p.id)))] : [M.sc[N.team], M.sc[1 - N.team]], // seul : moi, et le meilleur des autres
        time: M.ph === 'count' ? String(Math.ceil(t)) : M.ph === 'play' ? mmss : M.ph === 'over' ? 'Fin' : '–',
        sub: M.ph === 'count' ? 'prépare-toi' : (M.mal && M.ph === 'play' ? N.malDit() + ' · ' : manches(M.mode) ? N.zoneDit() + (N.regle() ? N.regle()[0].toLowerCase() + N.regle().slice(1) + ' · ' : '') + 'manche ' + M.n + ' · ' : M.mode === 'proie' ? N.proieDit() : M.mode === 'cont' ? N.contDit() : solo ? eme(rang(me)) + ' sur ' + L.length + ' · ' : '') + 'premier à ' + T,
        urgent: M.ph === 'play' && t < 15,
      },
      ok: M.ph === 'over' ? mine + ' · ' + ok + ' sur ' + all : '',
    };
  };
  N.players = () =>
    [...(N.arbitre ? [] : [[me, N.name, N.team, true]]), ...[...recs.values()].filter((r) => !double(r, performance.now())).map((r) => [r.id, r.name, N.M?.tm[r.id] ?? 0, fresh(r)])].map(
      ([id, n, tm, ok]) => ({
        id,
        n,
        team: tm,
        ok,
        me: id === me,
        sk: id === me ? g.skin() : recs.get(id)?.sk || 0,
        gs: recs.get(id)?.gs,
        ec: id === me ? !!g.eclipse() : !!recs.get(id)?.ec, // son ciel passe sur le hub
        kit: recs.get(id)?.kit,
        host: id === N.chefId,
        rd: N.isOk(id),
        out: N.live && !N.M.pl.includes(id),
        st: N.M?.st[id] || [0, 0],
        dead: N.live && !alive(id),
      }),
    );
  N._ = {
    recs,
    get me() {
      return me;
    },
    get recs2() {
      return recs;
    },
  };
  return N;
}
