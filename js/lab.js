/* Le Lab : la rubrique du menu qui réunit les nouveautés à l'essai. Une fiche par mécanique et par mode : une courte vidéo, ce que ça
   fait, les touches du joueur (celles qu'il a réglées, avec le nom qu'elles ont sur son clavier) et de quoi essayer tout de suite.
   L'état des interrupteurs est tenu par essais.js ; en groupe il vient du chef.
   Ajouter une nouveauté : son nom dans MECAS (essais.js), sa fiche ici, img/lab/<nom>.webm et .webp (outils/filme-lab.mjs). */
import { ESSAIS, MECAS, MODES_LAB, bit, regleLab } from './essais.js';
import { MODES } from './net.js';
/* k : [touches, ce qu'elles font] ; touches comme dans l'aide (prefs.js) ; r : à savoir ; ou : où l'essayer seul (menu.js). */
const FICHES = {
  grappin: {
    n: 'Grappin',
    d: 'Un crochet se plante dans le mur visé et te tire vers lui. Lâche-le au bon moment : tu gardes l’élan.',
    k: [['KeyZ', 'lancer, puis lâcher'], ['KeyE', 'lâcher en sautant']],
    r: ['24 m de portée, 4 s de repos', 'Une balle reçue coupe le câble', 'Un losange sous le viseur : le mur est à portée'],
    ou: 'hub',
  },
  retour: {
    n: 'Retour arrière',
    d: 'Tu reviens là où tu étais trois secondes plus tôt. De quoi sortir d’un mauvais pas, ou surprendre.',
    k: [['KeyH', 'revenir']],
    r: ['Coûte 30 d’adrénaline', 'La santé ne revient pas', 'Pas dans le ring, ni avec la mallette'],
    ou: 'hub',
  },
  chance: {
    n: 'Dernière chance',
    d: 'Touché à mort, le temps ralentit : élimine celui qui t’a eu et tu survis, de justesse.',
    k: [['Mouse0', 'l’éliminer à temps']],
    r: ['Se déclenche tout seul avec 40 d’adrénaline ou plus', '2,4 s pour réussir', 'Réussi : 25 de vie, plus d’adrénaline'],
    ou: 'arene',
  },
  sacrifice: {
    n: 'Sacrifier son arme',
    d: 'Lance une arme longue encore chargée : elle te propulse. Grand saut au fusil à pompe, ruée vers l’endroit visé avec les autres.',
    k: [['KeyG', 'sacrifier l’arme longue en main'], [['Digit2', 'Digit3'], 'la prendre en main']],
    r: ['L’arme est perdue tant que tu ne l’as pas ramassée', 'Ramassée, elle est vide'],
    ou: 'hub',
  },
  lancer: {
    n: 'Lancer l’arme vide',
    d: 'Plus de balles ? Jette ton arme longue au visage de l’autre. Il est ralenti et vise mal pendant un instant.',
    k: [['KeyG', 'lancer l’arme longue vide']],
    r: ['20 de dégâts, 1,6 s de ralentissement', 'Repasse dessus pour la reprendre'],
    ou: 'arene',
  },
  contre: {
    n: 'Contre du ralenti',
    d: 'Un adversaire te prend dans son ralenti ? Libère-toi tout de suite et le duel redevient égal.',
    k: [['KeyF', 'se libérer']],
    r: ['À faire dans les 0,6 s : le cercle devient jaune', 'Coûte 25 d’adrénaline'],
    ou: 'arene',
  },
  parade: {
    n: 'Parade à la lame',
    d: 'Lame en main, pare un coup de mêlée juste avant qu’il touche : l’attaquant est sonné et ta riposte part aussitôt.',
    k: [['Digit4', 'prendre sa lame'], ['KeyX', 'parer'], ['Mouse0', 'riposter']],
    r: ['Un quart de seconde, de face seulement', 'Ratée, tu restes ouvert', 'La lame se choisit dans Équipement, Armes'],
    ou: 'arene',
  },
  rebond: {
    n: 'Balle à rebond',
    d: 'Au pistolet, une balle qui frôle un mur ricoche une fois. De quoi toucher derrière un angle.',
    k: [['Digit1', 'prendre le pistolet'], [['KeyF', 'Mouse2'], 'ralenti et visée : la trajectoire s’affiche'], ['Mouse0', 'tirer']],
    r: ['Le tir doit raser le mur : moins de 50°', 'Un quart de dégâts en moins, plus de tête mortelle'],
    ou: 'arene',
  },
  arm: { k: [[['Digit1', 'Digit2'], 'prendre les armes tirées au sort']], r: ['À partir de 2 joueurs'] },
  balle: { k: [['Mouse0', 'ta seule balle'], ['KeyX', 'la crosse, qui tue aussi']], r: ['À partir de 2 joueurs'] },
  proie: { k: [['KeyF', 'le ralenti, ton meilleur atout quand tu es la Proie']], r: ['À partir de 3 joueurs', 'La Proie est montrée toutes les 7 s, et tout le temps si elle se planque'] },
  cont: { k: [['Mouse0', 'contaminé : frapper'], ['Mouse2', 'contaminé : foncer d’un dash']], r: ['À partir de 3 joueurs', '75 s à tenir pour les survivants'] },
  suite: { k: [[['Digit1', 'Digit2', 'Digit3'], 'changer d’arme, quand la manche le permet']], r: ['À partir de 2 joueurs', 'La règle de la manche s’affiche en haut à gauche'] },
  sol: { k: [['KeyG', 'lancer son arme'], ['KeyX', 'frapper, mains vides']], r: ['À partir de 2 joueurs', 'Passe sur une arme pour la prendre'] },
  eject: { k: [['Mouse0', 'pousser'], ['KeyE', 'sauter, attraper un rebord']], r: ['À partir de 2 joueurs', 'Plus le coup est fort, plus il pousse : la pompe de près fait décoller'] },
};
const PLACE = { hub: 'dans le hub', arene: 'contre des bots' };
const el = (t, o = {}, ...k) => {
  const e = Object.assign(document.createElement(t), o);
  e.append(...k);
  return e;
};
export function createLab({ $, X, lu, regle, groupe, chef, pret, essaie, mode, joue, touches, annonce }) {
  const L = {},
    ids = [...MECAS.filter((id) => ESSAIS[id] !== 0), ...MODES_LAB.filter((id) => MODES[id])],
    nom = (id) => FICHES[id].n || MODES[id].n,
    estMode = (id) => MODES_LAB.includes(id),
    marche = (id, v = lu()) => !!(v & 1) && (estMode(id) || !!(v & bit(id))),
    calme = matchMedia('(prefers-reduced-motion:reduce)'),
    sw = $('#labsw'),
    liste = $('#lablist'),
    fiche = $('#labf'),
    video = $('#labv'),
    un = $('#lab1'),
    va = $('#labgo');
  let choisi = ids[0],
    ouvert = false,
    vu = -1; // dernier réglage appliqué
  const bout = {};
  for (const [t, G] of [['Mécaniques', ids.filter((id) => !estMode(id))], ['Modes', ids.filter(estMode)]]) {
    if (!G.length) continue;
    liste.append(el('h3', { textContent: t }));
    for (const id of G) {
      const b = (bout[id] = el('button', { textContent: nom(id) }));
      b.dataset.lab = id;
      b.onclick = () => ((choisi = id), (fiche.scrollTop = 0), L.draw(), film());
      liste.append(b);
    }
  }
  // la vidéo de la fiche ouverte, jamais les autres ; rien ne tourne quand le menu est fermé
  const film = () => {
    if (!ouvert) return;
    if (video.dataset.id !== choisi) {
      video.dataset.id = choisi;
      video.hidden = false;
      video.poster = './img/lab/' + choisi + '.webp';
      video.src = './img/lab/' + choisi + '.webm';
    }
    video.controls = calme.matches; // animations réduites : elle attend qu'on la lance
    if (!calme.matches) video.play().catch(() => {});
  };
  video.onerror = () => (video.hidden = true); // fichier absent : la fiche se lit sans elle
  L.montre = (v) => {
    ouvert = v;
    if (v) (L.draw(), film());
    else video.pause();
  };
  // appelé à chaque image : le réglage du groupe peut changer à tout moment
  L.suit = () => {
    const v = lu();
    if (v === vu) return;
    const avant = vu;
    vu = v;
    regleLab(v);
    X.help();
    L.draw();
    if (avant < 0 || groupe() !== 'membre') return;
    if ((avant ^ v) & 1) return annonce(v & 1 ? 'Le chef a allumé le Lab' : 'Le chef a coupé le Lab');
    const D = MECAS.filter((id) => (avant ^ v) & bit(id));
    if (D.length && v & 1) annonce('Lab : ' + D.map((id) => nom(id) + (v & bit(id) ? ' en jeu' : ' coupé')).join(', '));
  };
  const change = (v) => (regle(v), L.suit(), L.draw());
  sw.onclick = () => change(lu() ^ 1);
  un.onclick = () => change(lu() & 1 ? lu() ^ bit(choisi) : lu() | 1 | bit(choisi)); // Lab coupé : l'allumer avec elle
  $('#labk').onclick = touches;
  va.onclick = () => {
    if (!marche(choisi)) change(lu() | 1 | (estMode(choisi) ? 0 : bit(choisi)));
    estMode(choisi) ? joue(choisi) : essaie(FICHES[choisi].ou);
  };
  L.draw = () => {
    if (!ouvert) return;
    const v = lu(),
      g = groupe(),
      membre = g === 'membre',
      f = FICHES[choisi],
      m = estMode(choisi),
      ici = marche(choisi, v);
    sw.setAttribute('aria-checked', !!(v & 1));
    sw.disabled = un.disabled = membre;
    $('#labn').textContent = membre
      ? chef() + ', chef du groupe, choisit ce qui est en jeu.'
      : !(v & 1)
        ? 'Lab coupé : tu joues sans ces nouveautés.'
        : g
          ? 'Tes réglages valent pour tout le groupe.'
          : 'Allume ou coupe chaque nouveauté. En groupe, le chef décide.';
    for (const id of ids) {
      bout[id].classList.toggle('non', !marche(id, v));
      bout[id].setAttribute('aria-pressed', id === choisi);
      bout[id].title = marche(id, v) ? '' : 'Coupé';
    }
    $('#labt').textContent = nom(choisi);
    $('#labd').textContent = m ? MODES[choisi].d + '.' : f.d;
    un.hidden = m;
    un.setAttribute('aria-checked', ici);
    un.setAttribute('aria-label', nom(choisi));
    $('#labc').replaceChildren(...f.k.flatMap(([c, t]) => [el('dt', {}, ...X.caps(c)), el('dd', { textContent: t })]));
    $('#labr').replaceChildren(...f.r.map((t) => el('li', { textContent: t })));
    const pris = m && g && mode() === choisi;
    va.hidden = membre && (m || !ici); // rien à lancer : ce n'est pas à lui de choisir
    va.disabled = pris || (!m && !pret());
    va.textContent = m ? (pris ? 'Mode choisi' : 'Choisir ce mode') : g ? 'Essayer maintenant' : 'Essayer ' + PLACE[f.ou];
  };
  video.setAttribute('aria-label', 'Démonstration');
  return L;
}
export { FICHES };
