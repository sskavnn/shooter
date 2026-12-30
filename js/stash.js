/* Pièces, combo, caisses et inventaire de finitions d'armes.
   Les pièces se gagnent en jouant, jamais avec de l'argent. Rien ici ne change une partie : c'est de l'apparence. */
import { WEAPONS, VARIANTES, LONGS, kitOk } from './config.js';
import { FINISH, RARITY } from './guns.js';
import { CHOIX, modDe, modMis, modNom } from './reelles.js';
import { eveil as ouvreScene } from './secret.js';
import { NOMS as LAMES, DITS as LAMES_D } from './lame.js';
import { SEUILS, GAINS, niveau, EVEIL, STADES } from './mythe.js';
export const PRICE = 150,
  COMBO = 7, // secondes pour enchaîner
  CADEAUX = [10, 15], // caisses offertes à chacun, chaque cadeau une seule fois, en plus des pièces de départ
  RARE = 0.5, // % de chances du skin secret dans la caisse légendaire ; 0,1 % dans une caisse ordinaire
  PITIE = 30, // caisses ordinaires au plus pour avoir une légendaire ou mieux
  CHANCE = 10; // % de chances d'une arme de collection dans une légendaire garantie : caisse offerte, ou 30e caisse sans rien
const NW = WEAPONS.length,
  MEL = NW, // l'onglet de la mêlée, après les quatre armes
  POOL = [1, 2, 3, 4, 5, 6].map((r) => FINISH.map((f, i) => [f, i]).filter(([f]) => f.r === r).map(([, i]) => i)), // prettier-ignore
  cl1 = (v) => Math.max(0, Math.min(1, v)),
  fr = (n) => n.toLocaleString('fr-FR');
// le personnage qui vient avec chaque collection
const PERSO = { contretemps: 'Cadran', papier: 'Renard' };
/* Codes cadeaux : une finition offerte à qui connaît le code. Le dépôt est public, seule son empreinte (SHA-256) est écrite ici.
   Le code est lu sans tirets ni espaces, en majuscules. Saisi deux fois, il ne change rien. */
const OFFERTS = {
  '976531aa54be493983995bc93f563474642015ff531c7d1d489963d534c6e7c7': { w: 'sniper', f: 'Contretemps' },
};
const el = (t, c, x) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (x != null) e.textContent = x;
  return e;
};
/* Finition réservée : le modèle qui seul peut la porter, écrit en toutes lettres partout où on la voit. */
export const reserve = (w, f) => {
  const q = FINISH[f];
  if (!q || q.arme == null || q.secret) return null;
  const m = q.sur?.[w];
  return m != null ? { nom: modNom(w, m), dit: 'Exclu à ce modèle' } : { nom: WEAPONS[w].name, dit: 'Exclu à cette arme' };
};
const bande = (s) => {
  const e = el('em', 'res');
  e.append(el('span', '', s.dit), ' ', s.nom);
  return e;
};
export function createStash({ store, $, S, feed, onEquip, onKit, onMel, snap, onLv, musique, perso, solo = () => false, revoir = () => false }) {
  // certaines finitions n'existent que pour une arme
  const va = (w, f) => FINISH[f].arme == null || FINISH[f].arme === w,
    tirage = (r) => { const f = POOL[r - 1][Math.floor(Math.random() * POOL[r - 1].length)]; return { w: FINISH[f].arme ?? Math.floor(Math.random() * NW), f }; }, // prettier-ignore
    TOTAL = FINISH.reduce((n, f) => n + (!f.r || f.secret ? 0 : f.arme == null ? NW : 1), 0),
    ok = (k) => /^[0-3]:\d+$/.test(k) && FINISH[+k.slice(2)]?.r > 0 && va(+k[0], +k.slice(2)),
    own = new Set((Array.isArray(store.get('inv', [])) ? store.get('inv', []) : []).filter(ok));
  let coins = Math.max(0, Math.floor(+store.get('coins', PRICE)) || 0), // la première caisse est offerte
    eq = Array.from({ length: NW }, (_, w) => {
      const f = store.get('eq', [])?.[w] | 0;
      return own.has(w + ':' + f) ? f : 0;
    }),
    kit = kitOk(store.get('kit', [0, 1, 2])),
    // arme de mêlée : portée ou non, le modèle, une finition par modèle
    mel = melOk(store.get('mel', { m: store.get('lame', 0) })),
    tireur = Math.max(0, Math.min(255, store.get('tireur', 0) | 0)), // modèle choisi pour chaque arme (voir reelles.js)
    // éliminations faites avec chaque légendaire, et celles de la partie en cours
    mait = Object.assign({}, store.get('mait', {})),
    eveil = new Array(NW).fill(0),
    tabW = 1,
    // caisses offertes qui restent : ordinaires, puis légendaires
    dons = [0, 1].map((i) => Math.max(0, Math.min(99, Math.floor(+store.get('dons', [])?.[i]) || 0))),
    rev = Math.max(0, Math.floor(+store.get('rev', 0)) || 0), // monte à chaque changement : dit lequel de deux profils est le plus récent
    serie = Math.max(0, Math.min(PITIE - 1, Math.floor(+store.get('serie', 0)) || 0)), // caisses ordinaires ouvertes depuis la dernière légendaire
    rolling = null,
    scene = false, // la scène du skin secret est à l'écran
    essai = null,
    comboN = 0,
    comboT = 0;
  const save = () => {
      store.set('mel', mel);
      store.set('coins', coins);
      store.set('inv', [...own]);
      store.set('eq', eq);
      store.set('dons', dons);
      store.set('serie', serie);
      store.set('rev', (rev = rev + 1));
    },
    // finition à l'essai : en solo seulement, jamais gardée ni montrée aux autres
    Z = { fins: () => [...eq.map((f, w) => (essai?.w === w && solo() ? essai.f : f)), tireur], weapon: () => tabW, kit: () => kit };
  /* Mêlée : elle porte toutes les finitions qui ne sont que de la peinture. En posséder une sur n'importe quelle arme suffit. */
  const vaL = (f) => { const q = FINISH[f]; return !!q && !q.secret && q.arme == null; }, // prettier-ignore
    aL = (f) => !f || (vaL(f) && WEAPONS.some((_, w) => own.has(w + ':' + f))),
    finL = (m) => (aL(mel.f[m]) ? mel.f[m] : 0);
  Z.lame = () => ({ on: !!mel.on, m: mel.m, f: essai?.w === MEL && solo() ? essai.f : finL(mel.m) });
  Z.poseLame = (o) => {
    Object.assign(mel, o);
    save();
    draw();
  };

  // ---------- gagner ----------
  /* Un combo, c'est enchaîner les éliminations avant la fin du chrono. Il multiplie les pièces, jamais la puissance. */
  const leg = (w) => FINISH[Z.fins()[w]]?.leg,
    cle = (w) => w + ':' + Z.fins()[w],
    coll = (w) => FINISH[Z.fins()[w]]?.r >= 5, // une arme de collection a tout, tout de suite
    joue = (w) => Math.max(0, Math.floor(+mait[cle(w)] || 0));
  // niveau × 10 + stade, pour chaque arme. À l'essai, tout est débloqué
  Z.lv = () => WEAPONS.map((_, w) => (leg(w) ? (coll(w) || (essai?.w === w && solo()) ? 5 : niveau(joue(w))) * 10 + Math.min(STADES, Math.floor(eveil[w] / EVEIL)) : 0));
  // le personnage de la collection vient avec la première de ses armes
  Z.aCollection = (l) => [...own].some((k) => FINISH[+k.slice(2)].leg === l);
  Z.aSecret = () => own.has('0:' + FINISH.findIndex((f) => f.secret));
  Z.partie = () => eveil.fill(0);
  // une élimination de plus avec cette arme ; pts : ce qu'elle vaut pour les niveaux, 0 sur un mannequin
  Z.eveille = (w, pts) => {
    if (!leg(w)) return;
    const a = Z.lv()[w];
    eveil[w]++;
    if (pts && !coll(w) && !(essai?.w === w && solo())) {
      mait[cle(w)] = joue(w) + pts;
      store.set('mait', mait);
      save();
    }
    const b = Z.lv()[w];
    if (b !== a) onLv?.(w, a, b);
  };
  Z.kill = ({ net, head, fig, w = 0 }) => {
    Z.eveille(w, net ? 3 : 1);
    comboN = Math.min(5, comboN + 1);
    comboT = COMBO;
    const g = Math.round((net ? 20 : 3) * (1 + (head ? 0.5 : 0) + (fig ? 0.5 : 0)) * comboN);
    coins += g;
    save();
    feed(g);
    draw();
    return g;
  };
  Z.drop = () => (comboN = comboT = 0); // mort ou nouvelle manche : le combo tombe
  Z.tick = (dt) => {
    if (comboT > 0 && (comboT -= dt) <= 0) comboN = 0;
  };
  Z.combo = () => ({ n: comboN, t: comboT / COMBO });

  // ---------- caisse ----------
  // cadeaux : chacun est donné une fois, aux anciens joueurs comme aux nouveaux ; le premier compte aussi une caisse légendaire
  const recus = +store.get('cadeau', 0) || 0;
  if (recus < CADEAUX.length) {
    dons = [dons[0] + CADEAUX.slice(recus).reduce((a, b) => a + b, 0), dons[1] + (recus ? 0 : 1)];
    store.set('cadeau', CADEAUX.length);
    save();
  }
  /* Caisse légendaire : jamais moins qu'une légendaire, parfois une arme de collection, et rien que l'on ait déjà tant qu'il en reste. */
  const SEC = FINISH.findIndex((f) => f.secret),
    aSec = () => own.has('0:' + SEC),
    auSort = () => ({ w: Math.floor(Math.random() * NW), f: SEC });
  const pickLeg = (neuf) => {
    if (neuf && !aSec() && Math.random() * 100 < RARE) return auSort();
    const tout = (r) => POOL[r - 1].flatMap((f) => WEAPONS.map((_, w) => ({ w, f })).filter((q) => va(q.w, f))),
      libre = (r) => (neuf ? tout(r).filter((q) => !own.has(q.w + ':' + q.f)) : tout(r)),
      [a, b] = Math.random() * 100 < CHANCE ? [5, 4] : [4, 5],
      L = [libre(a), libre(b), tout(a)].find((q) => q.length);
    return L[Math.floor(Math.random() * L.length)];
  };
  const pick = (vrai) => {
    let q = Math.random() * 100,
      r = 1;
    while (r < 6 && q >= RARITY[r].odds) q -= RARITY[r++].odds;
    // le secret ne passe jamais pour faire joli, et ne se gagne qu'une fois
    if (r === 6) {
      if (vrai && !aSec()) return auSort();
      r = 5;
    }
    return tirage(r);
  };
  const card = ({ w, f }, cls = '') => {
    const c = el('div', 'card r' + FINISH[f].r + ' ' + cls),
      i = el('img');
    i.alt = '';
    snap(w, f, (u) => (i.src = u));
    const s = reserve(w, f);
    c.append(i);
    if (s) c.append(bande(s), el('b', '', FINISH[f].n));
    else c.append(el('b', '', FINISH[f].n), el('small', '', WEAPONS[w].name));
    return c;
  };
  const result = (it, back) => {
    const box = $('#won'),
      R = RARITY[FINISH[it.f].r];
    box.textContent = '';
    box.append(card(it, 'large'));
    const d = el('div');
    d.append(el('strong', '', back ? 'Déjà dans ton inventaire' : R.n + (FINISH[it.f].r > 3 ? ' !' : '')));
    d.append(
      el('p', '', back ? '+' + back + ' pièces en échange.' : FINISH[it.f].secret ? FINISH[it.f].n + '. Les quatre armes et le personnage ' + perso.nom() + ' sont à toi.' : FINISH[it.f].n + ', ' + WEAPONS[it.w].name.toLowerCase() + '.' + (reserve(it.w, it.f) ? ' Seul modèle qui peut la porter : ' + reserve(it.w, it.f).nom + '.' : '') + (FINISH[it.f].r === 5 ? ' Le personnage ' + PERSO[FINISH[it.f].leg] + ' est débloqué avec elle.' : '')),
    );
    if (!back) {
      const tout = FINISH[it.f].secret,
        b = el('button', '', tout ? 'Tout équiper' : 'Équiper');
      b.onclick = () => {
        if (tout) {
          WEAPONS.forEach((_, w) => equip(w, it.f));
          perso.met();
        }
        equip(it.w, it.f);
        b.disabled = true;
        b.textContent = tout ? 'Équipé' : 'Équipée';
      };
      d.append(b);
    }
    box.append(d);
    box.hidden = false;
  };
  /* Cartes du décor, choisies et dessinées à l'avance, une par image, pendant qu'on regarde l'onglet : la caisse part sans attendre. */
  const avance = [null, null],
    prepare = (or) => {
      if (avance[or]) return avance[or];
      const L = Array.from({ length: 14 }, () => (or ? pickLeg() : pick()));
      L.forEach((q) => snap(q.w, q.f, () => (q.pret = true)));
      return (avance[or] = L);
    };
  // or : caisse légendaire offerte. Sinon une caisse offerte s'il en reste, ou 150 pièces
  function open(or) {
    if (rolling || scene || (or ? !dons[1] : !dons[0] && coins < PRICE)) return;
    if (or) dons[1]--;
    else if (dons[0]) dons[0]--;
    else coins -= PRICE;
    // la 30e caisse sans légendaire suit les règles de la caisse légendaire
    const it = or || serie >= PITIE - 1 ? pickLeg(true) : pick(true),
      sec = it.f === SEC,
      key = it.w + ':' + it.f,
      back = own.has(key) ? RARITY[FINISH[it.f].r].back : 0;
    if (!or) serie = FINISH[it.f].r > 3 ? 0 : serie + 1;
    // le résultat est acquis avant l'animation : fermer la page ne le perd pas
    own.add(key);
    if (sec) WEAPONS.forEach((_, w) => own.add(w + ':' + SEC)); // les quatre armes d'un coup
    coins += back;
    save();
    $('#won').hidden = true;
    const reel = $('#reel'),
      strip = el('div', 'strip'),
      N = 44,
      at = 38,
      step = 138,
      calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
      T = calm ? 10 : 4600;
    /* Toutes les images sont prêtes avant que la bande parte : en fabriquer une pendant qu'elle défile la faisait sauter.
       Une douzaine de cartes différentes suffit, elles reviennent dans le désordre. */
    const jeu = prepare(or ? 1 : 0),
      L = Array.from({ length: N }, (_, i) => (i === at ? it : jeu[(i * 5 + (i >> 3)) % jeu.length])),
      att = [];
    for (const [i, q] of L.entries()) {
      if (i === at && sec) {
        const c = el('div', 'card r6 inconnu');
        c.append(el('i', '', '?'), el('b', '', '???'), el('small', '', '???'));
        strip.append(c);
        continue;
      }
      const c = card(q),
        m = c.querySelector('img');
      att.push(new Promise((ok_) => snap(q.w, q.f, () => (m.decode ? m.decode().then(ok_, ok_) : ok_()))));
      strip.append(c);
    }
    reel.textContent = '';
    reel.append(strip, el('i'));
    reel.hidden = false;
    let anim = null,
      last = -1,
      end = 0;
    const stop = () => {
      if (!rolling) return;
      cancelAnimationFrame(rolling.id);
      rolling = null;
      anim?.cancel();
      end ||= at * step + step / 2 - reel.clientWidth / 2;
      strip.style.transform = `translateX(${-end}px)`;
      strip.children[at].classList.add('hit');
      if (sec) return void revele();
      FINISH[it.f].r > 2 ? S.win() : S.gate();
      result(it, back);
      draw();
    };
    // un temps mort, puis la suite se passe de mots
    const revele = () => {
      scene = true;
      draw();
      perso.portrait(() => {});
      WEAPONS.forEach((_, w) => snap(w, SEC, () => {})); // les images se préparent pendant le noir
      setTimeout(
        () =>
          ouvreScene({
            box: $('#rideau'),
            noms: WEAPONS.map((w) => w.name),
            portrait: perso.portrait,
            images: WEAPONS.map((_, w) => (cb) => snap(w, SEC, cb)),
            musique,
            fini() {
              scene = false;
              result(it, 0);
              draw();
            },
          }),
        calm ? 100 : 900,
      );
    };
    const run = () => {
      if (!rolling) return;
      const u = cl1((anim?.currentTime ?? 0) / T),
        k = Math.floor((end * (1 - (1 - u) ** 4) + reel.clientWidth / 2) / step);
      if (k !== last) {
        last = k;
        S.tick();
      }
      if (u >= 1) return stop();
      rolling.id = requestAnimationFrame(run);
    };
    rolling = { stop, id: 0 };
    reel.onclick = stop; // cliquer passe l'animation
    draw();
    Promise.race([Promise.all(att), new Promise((r) => setTimeout(r, 2500))]).then(() => {
      if (!rolling || rolling.stop !== stop) return;
      rolling.file = true;
      avance[or ? 1 : 0] = null; // la prochaine en aura d'autres
      // une image encore en retard : sa carte laisse la place à une autre
      const la = jeu.filter((q) => q.pret);
      if (la.length) L.forEach((q, i) => i !== at && !q.pret && strip.children[i].replaceWith(card(la[i % la.length])));
      end = at * step + step / 2 + (Math.random() - 0.5) * 96 - reel.clientWidth / 2;
      // le navigateur la fait défiler lui-même, à part du jeu : elle reste fluide quand la partie calcule beaucoup
      anim = strip.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-end}px)` }], { duration: T, easing: 'cubic-bezier(.25,1,.5,1)', fill: 'forwards' });
      run();
    });
  }
  // un code cadeau ajoute à l'inventaire, sans toucher aux pièces, aux caisses ni à ce qu'on possède déjà
  async function offert(texte) {
    const net = texte.toUpperCase().replace(/[^A-Z0-9]/g, ''),
      h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(net)),
      c = OFFERTS[Array.from(new Uint8Array(h), (x) => x.toString(16).padStart(2, '0')).join('')];
    if (!c) return 'Ce code ne marche pas. Vérifie-le et recommence.';
    if (rolling || scene) return 'Attends la fin de l’ouverture de la caisse.';
    const w = WEAPONS.findIndex((a) => a.id === c.w),
      f = FINISH.findIndex((q) => q.n === c.f);
    if (own.has(w + ':' + f)) return 'Tu as déjà ce cadeau.';
    own.add(w + ':' + f);
    save();
    $('#reel').hidden = true;
    result({ w, f }, 0);
    draw();
    S.win();
    return 'Cadeau reçu !';
  }
  const essaie = (w, f) => {
    essai = essai?.w === w && essai.f === f ? null : { w, f };
    draw();
    onEquip();
  };
  const equip = (w, f) => {
    essai = null;
    eq[w] = f;
    tabW = w;
    save();
    draw();
    onEquip();
  };

  const equipL = (f) => {
    essai = null;
    mel.f[mel.m] = f;
    save();
    draw();
    onEquip();
  };

  // ---------- écran ----------
  const draw = () => {
    for (const e of document.querySelectorAll('.purse')) e.textContent = fr(coins);
    const b = $('#open');
    b.disabled = !!rolling || scene || (!dons[0] && coins < PRICE);
    b.textContent = rolling ? 'Ouverture…' : dons[0] ? 'Ouvrir une caisse offerte · reste ' + dons[0] : 'Ouvrir une caisse · ' + PRICE;
    const o = $('#openleg');
    o.hidden = !dons[1];
    o.disabled = !!rolling || scene;
    $('#legnote').hidden = !dons[1];
    $('#legnote').textContent = 'Caisse légendaire offerte : une légendaire garantie, et ' + CHANCE + ' % de chances que ce soit une arme de collection, Contretemps ou Origami, avec son personnage.' + (aSec() ? '' : ' Et ' + fr(RARE) + ' % de chances que ce soit ???.');
    // pendant l'ouverture, le compteur attend : il dirait le résultat avant la bande
    if (!rolling && !scene) {
      const n = PITIE - serie;
      $('#pity').style.setProperty('--p', (100 * serie) / (PITIE - 1) + '%');
      $('#pity b').textContent = n > 1 ? 'Légendaire garantie dans ' + n + ' caisses' : 'Légendaire garantie dans la prochaine caisse';
      $('#pity small').textContent = 'Avec ' + CHANCE + ' % de chances que ce soit une arme de collection' + (aSec() ? '.' : ' et ' + fr(RARE) + ' % que ce soit ???.') + ' Le compteur repart à zéro dès qu’une légendaire ou mieux sort.';
    }
    // pastille sur le bouton du menu tant qu'il reste des caisses offertes
    for (const e of document.querySelectorAll('[data-dons]')) e.dataset.dons = dons[0] + dons[1] || '';
    $('#opennote').textContent = rolling
      ? 'Clique sur la bande pour passer l’animation.'
      : !dons[0] && coins < PRICE
        ? 'Encore ' + fr(PRICE - coins) + ' pièces : elles se gagnent à chaque élimination.'
        : 'Chances : ' + [1, 2, 3, 4, 5].map((r) => RARITY[r].n.toLowerCase() + ' ' + fr(RARITY[r].odds) + ' %').join(', ') + ', ??? ' + fr(RARITY[6].odds) + ' %. Un doublon est remboursé en pièces.'; // prettier-ignore
    if (!$('#t-caisses').hidden && !rolling && !scene) (prepare(0), dons[1] && prepare(1));
    if ($('#t-armes').hidden) return;
    // armes portées : choisir une arme déjà prise à l'autre place échange les deux
    for (const n of [1, 2]) {
      const row = $('#kit' + n);
      row.textContent = '';
      for (const i of LONGS) {
        const q = el('button', 'kit'),
          m = el('img');
        m.alt = '';
        snap(i, eq[i], (u) => (m.src = u));
        q.append(m, el('b', '', WEAPONS[i].name), el('small', '', WEAPONS[i].role));
        q.setAttribute('aria-pressed', kit[n] === i);
        q.onclick = () => {
          const k = [...kit];
          if (k[3 - n] === i) k[3 - n] = k[n];
          k[n] = i;
          kit = kitOk(k);
          store.set('kit', kit);
          tabW = i;
          draw();
          onKit();
          onEquip();
        };
        row.append(q);
      }
    }
    // mêlée : elle prend la deuxième place, celle de la deuxième arme longue
    const rm = $('#kitm');
    rm.textContent = '';
    [-1, 0, 1, 2, 3].forEach((n) => {
      const q = el('button', 'kit' + (n < 0 ? ' rien' : ''));
      if (n >= 0) {
        const m = el('img');
        m.alt = '';
        snap(0, finL(n), (u) => (m.src = u), 4 + n);
        q.append(m);
      }
      q.append(el('b', '', n < 0 ? 'Aucune' : LAMES[n]), el('small', '', n < 0 ? 'Deux armes longues' : LAMES_D[n]));
      q.setAttribute('aria-pressed', n < 0 ? !mel.on : !!mel.on && mel.m === n);
      q.onclick = () => {
        mel.on = n < 0 ? 0 : 1;
        if (n >= 0) ((mel.m = n), (tabW = MEL));
        else if (tabW === MEL) tabW = kit[2];
        essai = null;
        save();
        draw();
        onEquip();
        onMel?.();
      };
      rm.append(q);
    });
    $('#kit2').classList.toggle('pris', !!mel.on);
    $('#kitn').textContent = mel.on ? LAMES[mel.m] + ' à la place de « ' + WEAPONS[kit[2]].name + ' », qui revient dès que tu choisis « Aucune ». Deux coups de face, un seul dans le dos ; clic droit : dash ; touche du coup de crosse : parer. Aussi en ligne.' : 'Une arme de mêlée prend la place de ta deuxième arme longue et te donne le dash.'; // prettier-ignore
    const tabs = $('#gtabs');
    tabs.textContent = '';
    WEAPONS.forEach((w, i) => {
      const q = el('button', '', w.name);
      q.setAttribute('aria-pressed', i === tabW);
      q.onclick = () => {
        tabW = i;
        draw();
        onEquip();
      };
      tabs.append(q);
    });
    const tm = el('button', '', 'Mêlée');
    tm.setAttribute('aria-pressed', tabW === MEL);
    tm.onclick = () => {
      tabW = MEL;
      draw();
      onEquip();
    };
    tabs.append(tm);
    $('#gcount').textContent = own.size + ' sur ' + (aSec() ? TOTAL + NW : TOTAL + ' + ???');
    if (tabW === MEL) return dessineL();
    // plusieurs modèles par arme : même temps pour éliminer, à peu de chose près, mais un autre caractère
    const mod = $('#gmod'),
      seul = FINISH[Z.fins()[tabW]].modele || FINISH[Z.fins()[tabW]].sur?.[tabW] != null;
    mod.hidden = false;
    mod.textContent = '';
    CHOIX[tabW].forEach(([nom, d], n) => {
      const q = el('button', 'kit'),
        m = el('img');
      m.alt = '';
      snap(tabW, seul ? 0 : Z.fins()[tabW], (u) => (m.src = u), n);
      const v = VARIANTES[WEAPONS[tabW].id]?.[n];
      q.append(m, el('b', '', nom), el('small', '', d));
      if (v) q.append(el('small', 'plus', v.plus), el('small', 'moins', v.moins));
      q.setAttribute('aria-pressed', modDe(tireur, tabW) === n);
      q.onclick = () => {
        tireur = modMis(tireur, tabW, n);
        store.set('tireur', tireur);
        save();
        draw();
        onEquip();
      };
      mod.append(q);
    });
    const impose = FINISH[Z.fins()[tabW]].sur?.[tabW];
    if (seul) mod.append(el('p', '', impose != null ? FINISH[Z.fins()[tabW]].n + ' n’existe que sur ce modèle : ' + modNom(tabW, impose) + '. L’arme se comporte comme lui. Ton choix revient avec une autre finition.' : FINISH[Z.fins()[tabW]].n + ' a son propre modèle et se comporte comme l’arme d’origine. Ton choix revient avec une autre finition.'));
    const box = $('#gfins');
    box.textContent = '';
    // rangées par rareté : les numéros, eux, suivent l'ordre d'arrivée
    FINISH.map((f, i) => [f, i]).filter(([, i]) => va(tabW, i)).sort(([a, i], [b, j]) => a.r - b.r || (a.arme ?? 9) - (b.arme ?? 9) || i - j).forEach(([f, i]) => {
      if (f.secret && !own.has(tabW + ':' + i)) {
        // on sait qu'il existe, rien de plus
        const q = el('button', 'r6 lock inconnu');
        q.append(el('i', '', '?'), el('b', '', '???'), el('small', '', 'Secret'));
        q.disabled = true;
        box.append(q);
        return;
      }
      const has = !i || own.has(tabW + ':' + i),
        libre = solo(),
        test = libre && essai?.w === tabW && essai.f === i,
        q = el('button', 'r' + f.r + (has ? '' : ' lock')),
        m = el('img');
      m.alt = '';
      snap(tabW, i, (u) => (m.src = u));
      const s = reserve(tabW, i);
      q.append(m);
      if (s) q.append(bande(s));
      q.append(el('b', '', f.n), el('small', '', test ? 'À l’essai, en solo' : has ? RARITY[f.r].n : libre ? RARITY[f.r].n + ' · essayer' : RARITY[f.r].n + ', à gagner'));
      if (f.leg) q.title = s ? 'Seul modèle qui peut la porter : ' + s.nom + '. Recharge et sons uniques' : 'Recharge et sons uniques';
      else if (s) q.title = 'Seul modèle qui peut la porter : ' + s.nom;
      else if (f.modele) q.title = 'Modèle unique';
      q.setAttribute('aria-pressed', test || (eq[tabW] === i && !(libre && essai?.w === tabW)));
      q.disabled = !has && !libre;
      q.onclick = () => (has ? equip : essaie)(tabW, i);
      box.append(q);
    });
    const lvl = $('#gniv');
    lvl.textContent = '';
    lvl.hidden = !leg(tabW);
    if (leg(tabW)) {
      const n = joue(tabW),
        v = Math.floor(Z.lv()[tabW] / 10);
      lvl.append(el('b', '', FINISH[Z.fins()[tabW]].n + (FINISH[Z.fins()[tabW]].secret ? ' · secret' : coll(tabW) ? ' · collection' : v > 4 ? ' · mythique' : ' · niveau ' + v)), el('p', '', v > 4 ? (essai?.w === tabW ? 'À l’essai, tout est débloqué.' : FINISH[Z.fins()[tabW]].secret ? 'Complet dès le départ. Il se réveille à mesure que tu élimines, et il a sa propre fin de match.' : coll(tabW) ? 'Modèle unique, complet dès le départ. Le personnage ' + PERSO[leg(tabW)] + ' est à toi.' : 'Tout est débloqué.') : n + ' éliminations sur ' + SEUILS[v] + ' pour le niveau ' + (v + 1) + '. Un vrai joueur compte pour trois.'));
      const u = el('ol');
      GAINS.forEach((t, i) => u.append(el('li', i < v ? 'ok' : '', t)));
      lvl.append(u);
      if (FINISH[Z.fins()[tabW]].secret) {
        const b = el('button', '', 'Voir ma fin de match'),
          p = el('p', '', 'Elle se joue à la fin d’un match en ligne, quand le kill of the game est à toi.');
        b.disabled = !solo();
        b.onclick = () => revoir(tabW) === false && (p.textContent = 'Pas assez de place ici : reviens au hub, puis réessaie.');
        lvl.append(p, b);
      }
    }
  };
  // l'onglet Mêlée : les quatre modèles, puis les finitions
  const dessineL = () => {
    const mod = $('#gmod'),
      box = $('#gfins');
    $('#gniv').hidden = true;
    mod.hidden = false;
    mod.textContent = box.textContent = '';
    LAMES.forEach((nom, n) => {
      const q = el('button', 'kit'),
        m = el('img');
      m.alt = '';
      snap(0, n === mel.m ? Z.lame().f : finL(n), (u) => (m.src = u), 4 + n);
      q.append(m, el('b', '', nom), el('small', '', LAMES_D[n]));
      q.setAttribute('aria-pressed', mel.m === n);
      q.onclick = () => {
        mel.m = n;
        essai = null;
        save();
        draw();
        onEquip();
      };
      mod.append(q);
    });
    mod.append(el('p', '', 'Chaque modèle garde sa finition. Une finition gagnée sur n’importe quelle arme marche aussi ici.'));
    FINISH.map((f, i) => [f, i]).filter(([, i]) => !i || vaL(i)).sort(([a, i], [b, j]) => a.r - b.r || i - j).forEach(([f, i]) => { // prettier-ignore
      const has = aL(i),
        libre = solo(),
        test = libre && essai?.w === MEL && essai.f === i,
        q = el('button', 'r' + f.r + (has ? '' : ' lock')),
        m = el('img');
      m.alt = '';
      snap(0, i, (u) => (m.src = u), 4 + mel.m);
      q.append(m, el('b', '', f.n), el('small', '', test ? 'À l’essai, en solo' : has ? RARITY[f.r].n : libre ? RARITY[f.r].n + ' · essayer' : RARITY[f.r].n + ', à gagner'));
      q.setAttribute('aria-pressed', test || (finL(mel.m) === i && !(libre && essai?.w === MEL)));
      q.disabled = !has && !libre;
      q.onclick = () => (has ? equipL(i) : essaie(MEL, i));
      box.append(q);
    });
  };
  Z.draw = draw;
  // la bande défile ou la scène secrète est à l'écran : le décor en 3D derrière peut attendre
  Z.occupe = () => (rolling?.file ? 1 : scene ? 2 : 0);
  // profil : tout ce qui appartient au joueur, à emporter ou à recevoir
  Z.etat = () => ({ t: tireur, n: rev, inv: [...own], c: coins, d: [...dons], g: CADEAUX.length, y: serie, m: { ...mait }, e: [...eq], k: [...kit], l: { ...mel, f: [...mel.f] } });
  Z.pose = (o) => {
    rolling?.stop();
    essai = null;
    own.clear();
    for (const k of o.inv) if (ok(k)) own.add(k);
    coins = o.c;
    dons = [...o.d];
    serie = Math.max(0, Math.min(PITIE - 1, Math.floor(+o.y) || 0));
    mait = {};
    for (const k in o.m) if (ok(k)) mait[k] = Math.max(0, Math.floor(+o.m[k]) || 0);
    eq = eq.map((_, w) => (own.has(w + ':' + (o.e[w] | 0)) ? o.e[w] | 0 : 0));
    kit = kitOk(o.k);
    tireur = o.t | 0;
    mel = melOk(o.l);
    store.set('tireur', tireur);
    rev = o.n - 1; // l'enregistrement qui suit remet le même numéro
    store.set('cadeau', CADEAUX.length); // les cadeaux manquants ont été ajoutés à la lecture du profil
    store.set('mait', mait);
    store.set('kit', kit);
    save();
    $('#won').hidden = $('#reel').hidden = true;
    draw();
    onKit();
    onEquip();
  };
  Z.boot = () => {
    $('#open').onclick = () => open(false);
    $('#openleg').onclick = () => open(true);
    $('#cadeau').onsubmit = async (e) => {
      e.preventDefault();
      const c = $('#cadeaucode'),
        dit = await offert(c.value);
      $('#cadeaumsg').textContent = dit;
      if (dit === 'Cadeau reçu !') c.value = '';
    };
    document.querySelector('[data-tab=caisses]').addEventListener('click', () => setTimeout(draw)); // les cartes se préparent dès qu'on ouvre l'onglet
    draw();
  };
  return Z;
}
function melOk(o) {
  const n = (v, m) => Math.max(0, Math.min(m, Math.floor(+v) || 0));
  return { on: o?.on ? 1 : 0, m: n(o?.m, 3), f: [0, 1, 2, 3].map((i) => n(o?.f?.[i], FINISH.length - 1)) };
}
// finitions annoncées par un autre joueur : quatre petits entiers, sinon rien
// une finition par arme, puis le modèle du fusil à verrou
export const readFins = (a) => [...Array.from({ length: NW }, (_, w) => (FINISH[a?.[w]] ? a[w] : 0)), Math.max(0, Math.min(255, a?.[NW] | 0))];
