/* Pièces, combo, caisses et inventaire de finitions d'armes.
   Les pièces se gagnent en jouant, jamais avec de l'argent. Rien ici ne change une partie : c'est de l'apparence. */
import { WEAPONS, LONGS, kitOk } from './config.js';
import { FINISH, RARITY } from './guns.js';
import { SEUILS, GAINS, niveau, EVEIL, STADES } from './mythe.js';
export const PRICE = 150,
  COMBO = 7, // secondes pour enchaîner
  CADEAU = 10, // caisses offertes à chacun, une seule fois, en plus des pièces de départ
  CHANCE = 10; // % de chances d'une arme de collection dans la caisse légendaire
const NW = WEAPONS.length,
  POOL = [1, 2, 3, 4, 5].map((r) => FINISH.map((f, i) => [f, i]).filter(([f]) => f.r === r).map(([, i]) => i)), // prettier-ignore
  fr = (n) => n.toLocaleString('fr-FR');
const el = (t, c, x) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (x != null) e.textContent = x;
  return e;
};
export function createStash({ store, $, S, feed, onEquip, onKit, snap, onLv, solo = () => false }) {
  const ok = (k) => /^[0-3]:\d+$/.test(k) && FINISH[+k.slice(2)]?.r > 0,
    own = new Set((Array.isArray(store.get('inv', [])) ? store.get('inv', []) : []).filter(ok));
  let coins = Math.max(0, Math.floor(+store.get('coins', PRICE)) || 0), // la première caisse est offerte
    eq = Array.from({ length: NW }, (_, w) => {
      const f = store.get('eq', [])?.[w] | 0;
      return own.has(w + ':' + f) ? f : 0;
    }),
    kit = kitOk(store.get('kit', [0, 1, 2])),
    tireur = store.get('tireur', 0) === 1 ? 1 : 0, // modèle du fusil à verrou : 0 châssis et lunette, 1 M40A3 et ACOG
    // éliminations faites avec chaque légendaire, et celles de la partie en cours
    mait = Object.assign({}, store.get('mait', {})),
    eveil = new Array(NW).fill(0),
    tabW = 1,
    // caisses offertes qui restent : ordinaires, puis légendaires
    dons = [0, 1].map((i) => Math.max(0, Math.min(99, Math.floor(+store.get('dons', [])?.[i]) || 0))),
    rev = Math.max(0, Math.floor(+store.get('rev', 0)) || 0), // monte à chaque changement : dit lequel de deux profils est le plus récent
    rolling = null,
    essai = null,
    comboN = 0,
    comboT = 0;
  const save = () => {
      store.set('coins', coins);
      store.set('inv', [...own]);
      store.set('eq', eq);
      store.set('dons', dons);
      store.set('rev', (rev = rev + 1));
    },
    // finition à l'essai : en solo seulement, jamais gardée ni montrée aux autres
    Z = { fins: () => [...eq.map((f, w) => (essai?.w === w && solo() ? essai.f : f)), tireur], weapon: () => tabW, kit: () => kit };

  // ---------- gagner ----------
  /* Un combo, c'est enchaîner les éliminations avant la fin du chrono. Il multiplie les pièces, jamais la puissance. */
  const leg = (w) => FINISH[Z.fins()[w]]?.leg,
    cle = (w) => w + ':' + Z.fins()[w],
    coll = (w) => FINISH[Z.fins()[w]]?.r === 5, // une arme de collection a tout, tout de suite
    joue = (w) => Math.max(0, Math.floor(+mait[cle(w)] || 0));
  // niveau × 10 + stade, pour chaque arme. À l'essai, tout est débloqué
  Z.lv = () => WEAPONS.map((_, w) => (leg(w) ? (coll(w) || (essai?.w === w && solo()) ? 5 : niveau(joue(w))) * 10 + Math.min(STADES, Math.floor(eveil[w] / EVEIL)) : 0));
  // le personnage de la collection vient avec la première de ses armes
  Z.aCollection = () => [...own].some((k) => FINISH[+k.slice(2)].r === 5);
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
  // cadeau de bienvenue : donné une fois, aux anciens joueurs comme aux nouveaux
  if (!store.get('cadeau', 0)) {
    dons = [dons[0] + CADEAU, dons[1] + 1];
    store.set('cadeau', 1);
    save();
  }
  /* Caisse légendaire : jamais moins qu'une légendaire, parfois une arme de collection, et rien que l'on ait déjà tant qu'il en reste. */
  const pickLeg = (neuf) => {
    const tout = (r) => POOL[r - 1].flatMap((f) => WEAPONS.map((_, w) => ({ w, f }))),
      libre = (r) => (neuf ? tout(r).filter((q) => !own.has(q.w + ':' + q.f)) : tout(r)),
      [a, b] = Math.random() * 100 < CHANCE ? [5, 4] : [4, 5],
      L = [libre(a), libre(b), tout(a)].find((q) => q.length);
    return L[Math.floor(Math.random() * L.length)];
  };
  const pick = () => {
    let q = Math.random() * 100,
      r = 1;
    while (r < 5 && q >= RARITY[r].odds) q -= RARITY[r++].odds;
    const L = POOL[r - 1];
    return { w: Math.floor(Math.random() * NW), f: L[Math.floor(Math.random() * L.length)] };
  };
  const card = ({ w, f }, cls = '') => {
    const c = el('div', 'card r' + FINISH[f].r + ' ' + cls),
      i = el('img');
    i.alt = '';
    snap(w, f, (u) => (i.src = u));
    c.append(i, el('b', '', FINISH[f].n), el('small', '', WEAPONS[w].name));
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
      el('p', '', back ? '+' + back + ' pièces en échange.' : FINISH[it.f].n + ', ' + WEAPONS[it.w].name.toLowerCase() + '.' + (FINISH[it.f].r === 5 ? ' Le personnage Cadran est débloqué avec elle.' : '')),
    );
    if (!back) {
      const b = el('button', '', 'Équiper');
      b.onclick = () => {
        equip(it.w, it.f);
        b.disabled = true;
        b.textContent = 'Équipée';
      };
      d.append(b);
    }
    box.append(d);
    box.hidden = false;
  };
  // or : caisse légendaire offerte. Sinon une caisse offerte s'il en reste, ou 150 pièces
  function open(or) {
    if (rolling || (or ? !dons[1] : !dons[0] && coins < PRICE)) return;
    if (or) dons[1]--;
    else if (dons[0]) dons[0]--;
    else coins -= PRICE;
    const it = or ? pickLeg(true) : pick(),
      key = it.w + ':' + it.f,
      back = own.has(key) ? RARITY[FINISH[it.f].r].back : 0;
    // le résultat est acquis avant l'animation : fermer la page ne le perd pas
    own.add(key);
    coins += back;
    save();
    $('#won').hidden = true;
    const reel = $('#reel'),
      strip = el('div', 'strip'),
      N = 44,
      at = 38,
      step = 138;
    for (let i = 0; i < N; i++) strip.append(card(i === at ? it : or ? pickLeg() : pick()));
    reel.textContent = '';
    reel.append(strip, el('i'));
    reel.hidden = false;
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
      T = calm ? 10 : 4600,
      end = at * step + step / 2 + (Math.random() - 0.5) * 96 - reel.clientWidth / 2,
      t0 = performance.now();
    let last = -1;
    const stop = () => {
      if (!rolling) return;
      cancelAnimationFrame(rolling.id);
      rolling = null;
      strip.style.transform = `translateX(${-end}px)`;
      strip.children[at].classList.add('hit');
      FINISH[it.f].r > 2 ? S.win() : S.gate();
      result(it, back);
      draw();
    };
    const run = () => {
      const u = Math.min(1, (performance.now() - t0) / T),
        x = end * (1 - Math.pow(1 - u, 4)),
        k = Math.floor((x + reel.clientWidth / 2) / step);
      strip.style.transform = `translateX(${-x}px)`;
      if (k !== last) {
        last = k;
        S.tick();
      }
      if (u >= 1) return stop();
      rolling.id = requestAnimationFrame(run);
    };
    rolling = { stop };
    reel.onclick = stop; // cliquer passe l'animation
    draw();
    run();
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

  // ---------- écran ----------
  const draw = () => {
    for (const e of document.querySelectorAll('.purse')) e.textContent = fr(coins);
    const b = $('#open');
    b.disabled = !!rolling || (!dons[0] && coins < PRICE);
    b.textContent = rolling ? 'Ouverture…' : dons[0] ? 'Ouvrir une caisse offerte · reste ' + dons[0] : 'Ouvrir une caisse · ' + PRICE;
    const o = $('#openleg');
    o.hidden = !dons[1];
    o.disabled = !!rolling;
    $('#legnote').hidden = !dons[1];
    $('#legnote').textContent = 'Caisse légendaire offerte : une légendaire garantie, et ' + CHANCE + ' % de chances que ce soit une arme de la collection Contretemps, avec son personnage.';
    // pastille sur le bouton du menu tant qu'il reste des caisses offertes
    for (const e of document.querySelectorAll('[data-dons]')) e.dataset.dons = dons[0] + dons[1] || '';
    $('#opennote').textContent = rolling
      ? 'Clique sur la bande pour passer l’animation.'
      : !dons[0] && coins < PRICE
        ? 'Encore ' + fr(PRICE - coins) + ' pièces : elles se gagnent à chaque élimination.'
        : 'Chances : ' + [1, 2, 3, 4, 5].map((r) => RARITY[r].n.toLowerCase() + ' ' + RARITY[r].odds + ' %').join(', ') + '. Un doublon est remboursé en pièces.'; // prettier-ignore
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
    // deux modèles de fusil à verrou : même puissance, viseur différent
    const mod = $('#gmod'),
      sn = !!WEAPONS[tabW].acog,
      seul = FINISH[Z.fins()[tabW]].modele;
    mod.hidden = !sn;
    if (sn) {
      mod.textContent = '';
      for (const [n, nom, d] of [
        [0, 'Châssis', 'Lunette ×4,7 à croix fine'],
        [1, 'M40A3', 'Viseur ACOG ×1,75 à chevron rouge'],
      ]) {
        const q = el('button', 'kit'),
          m = el('img');
        m.alt = '';
        snap(tabW, seul ? 0 : Z.fins()[tabW], (u) => (m.src = u), n);
        q.append(m, el('b', '', nom), el('small', '', d));
        q.setAttribute('aria-pressed', tireur === n);
        q.onclick = () => {
          tireur = n;
          store.set('tireur', n);
          save();
          draw();
          onEquip();
        };
        mod.append(q);
      }
      if (seul) mod.append(el('p', '', FINISH[Z.fins()[tabW]].n + ' garde son propre modèle : ton choix revient avec une autre finition.'));
    }
    const box = $('#gfins');
    box.textContent = '';
    FINISH.forEach((f, i) => {
      const has = !i || own.has(tabW + ':' + i),
        libre = solo(),
        test = libre && essai?.w === tabW && essai.f === i,
        q = el('button', 'r' + f.r + (has ? '' : ' lock')),
        m = el('img');
      m.alt = '';
      snap(tabW, i, (u) => (m.src = u));
      q.append(m, el('b', '', f.n), el('small', '', test ? 'À l’essai, en solo' : has ? RARITY[f.r].n : libre ? RARITY[f.r].n + ' · essayer' : RARITY[f.r].n + ', à gagner'));
      if (f.leg) q.title = 'Recharge et sons uniques';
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
      lvl.append(el('b', '', FINISH[Z.fins()[tabW]].n + (coll(tabW) ? ' · collection' : v > 4 ? ' · mythique' : ' · niveau ' + v)), el('p', '', v > 4 ? (essai?.w === tabW ? 'À l’essai, tout est débloqué.' : coll(tabW) ? 'Modèle unique, complet dès le départ. Le personnage Cadran est à toi.' : 'Tout est débloqué.') : n + ' éliminations sur ' + SEUILS[v] + ' pour le niveau ' + (v + 1) + '. Un vrai joueur compte pour trois.'));
      const u = el('ol');
      GAINS.forEach((t, i) => u.append(el('li', i < v ? 'ok' : '', t)));
      lvl.append(u);
    }
    $('#gcount').textContent = own.size + ' sur ' + NW * (FINISH.length - 1);
  };
  Z.draw = draw;
  // profil : tout ce qui appartient au joueur, à emporter ou à recevoir
  Z.etat = () => ({ t: tireur, n: rev, inv: [...own], c: coins, d: [...dons], m: { ...mait }, e: [...eq], k: [...kit] });
  Z.pose = (o) => {
    rolling?.stop();
    essai = null;
    own.clear();
    for (const k of o.inv) if (ok(k)) own.add(k);
    coins = o.c;
    dons = [...o.d];
    mait = {};
    for (const k in o.m) if (ok(k)) mait[k] = Math.max(0, Math.floor(+o.m[k]) || 0);
    eq = eq.map((_, w) => (own.has(w + ':' + (o.e[w] | 0)) ? o.e[w] | 0 : 0));
    kit = kitOk(o.k);
    tireur = o.t === 1 ? 1 : 0;
    store.set('tireur', tireur);
    rev = o.n - 1; // l'enregistrement qui suit remet le même numéro
    store.set('cadeau', 1);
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
    draw();
  };
  return Z;
}
// finitions annoncées par un autre joueur : quatre petits entiers, sinon rien
// une finition par arme, puis le modèle du fusil à verrou
export const readFins = (a) => [...Array.from({ length: NW }, (_, w) => (FINISH[a?.[w]] ? a[w] : 0)), a?.[NW] === 1 ? 1 : 0];
