/* Affichage de jeu. Trois principes :
   - ce qui se joue à la seconde (adrénaline, balles, ralenti, rechargement, coup reçu) est autour du viseur ;
   - ce qu'on consulte (vie, armes) est dans les deux coins du bas, lisible d'un coup d'œil ;
   - un message n'apparaît que s'il demande une action.
   L'adrénaline se lit en boules : une boule pleine paie un shootdodge, deux paient le ralenti à la demande. */
const NS = 'http://www.w3.org/2000/svg';
const el = (t, c, x) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (x != null) e.textContent = x;
  return e;
};
const svg = (t, a = {}, p) => {
  const e = document.createElementNS(NS, t);
  for (const k in a) e.setAttribute(k, a[k]);
  p?.append(e);
  return e;
};
// arc de cercle, angles en degrés, 0 en haut, sens des aiguilles
const arc = (r, a, b) => {
  const q = (d) => [r * Math.sin((d * Math.PI) / 180), -r * Math.cos((d * Math.PI) / 180)].map((v) => v.toFixed(2)).join(' ');
  return `M${q(a)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${q(b)}`;
};
const HEAD = 'M8 1a6 6 0 0 0-6 6c0 2.3 1 3.6 2 4.4V14h2v-1.6h1V14h2v-1.6h1V14h2v-2.6c1-.8 2-2.1 2-4.4a6 6 0 0 0-6-6ZM5.6 9A1.5 1.5 0 1 1 5.6 6a1.5 1.5 0 0 1 0 3Zm4.8 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z';
const headIcon = () => {
  const s = svg('svg', { viewBox: '0 0 16 15', class: 'hs', 'aria-label': 'tête' });
  svg('path', { d: HEAD }, s);
  return s;
};

const fr1 = (v) => v.toFixed(1).replace('.', ',');
export function createHud($, { key, weapons, arme }) {
  const H = {},
    was = new Map(); // n'écrit dans la page que ce qui a changé
  const set = (e, k, v) => {
    let m = was.get(e);
    if (!m) was.set(e, (m = {}));
    if (m[k] === v) return false;
    m[k] = v;
    return true;
  };
  const txt = (e, v) => set(e, 't', v) && (e.textContent = v);
  const cls = (e, c, on) => set(e, 'c' + c, !!on) && e.classList.toggle(c, !!on);
  const sty = (e, p, v) => set(e, 's' + p, v) && e.style.setProperty(p, v);
  const hide = (e, on) => set(e, 'h', !!on) && (e.hidden = !!on);

  // ---------- bas gauche : vie, élan ----------
  const vit = $('#vit'),
    hpN = el('b', 'hpn', '100'),
    hpB = el('div', 'hpb'),
    ghost = el('i', 'gh'),
    fill = el('i', 'fi'),
    flow = el('i', 'fw');
  hpB.append(ghost, fill);
  vit.replaceChildren(hpN, hpB, flow);
  vit.setAttribute('role', 'img');
  let gh = 100,
    ghT = 0,
    lastHp = 100,
    calmT = 0;
  H.vit = ({ hp, adr, on, flow: fl, dt }) => {
    const v = Math.max(0, Math.ceil(hp));
    if (hp < lastHp - 0.5) ghT = 0.45;
    if (hp > lastHp + 4) pop(hpN, 'heal');
    lastHp = hp;
    ghT -= dt;
    if (hp >= gh) gh = hp;
    else if (ghT <= 0) gh = Math.max(hp, gh - dt * 90);
    txt(hpN, String(v));
    sty(fill, 'width', hp.toFixed(1) + '%');
    sty(ghost, 'width', gh.toFixed(1) + '%');
    cls(vit, 'low', hp < 35);
    sty(flow, 'transform', `scaleX(${fl.toFixed(2)})`);
    cls(adrG, 'off', !on);
    if (on)
      B.forEach((b, i) => {
        const u = Math.max(0, Math.min(1, adr / 25 - i));
        if (set(b.f, 'r', (u * 8).toFixed(1))) b.f.setAttribute('r', (u * 8).toFixed(1));
        if (set(b.g, 'full', u >= 1)) {
          b.g.classList.toggle('full', u >= 1);
          if (u >= 1) pop(b.g, 'pop');
        }
      });
    calmT = hp < 99 || adr < 99.5 ? 0 : calmT + dt;
    cls(vit, 'calm', calmT > 3);
  };
  const pop = (e, c) => {
    e.classList.remove(c);
    void e.offsetWidth;
    e.classList.add(c);
  };

  // ---------- bas droite : les armes portées, celle en main en grand ----------
  const am = $('#ammo'),
    name = el('div', 'wname'),
    slots = el('div', 'slots'),
    R = [0, 1, 2].map(() => {
      const r = el('div'),
        k = el('kbd'),
        s = el('i', 'sil');
      r.append(k, s);
      slots.append(r);
      return { r, k, s };
    });
  am.replaceChildren(name, slots);
  // les balles restantes, en petit sous l'adrénaline
  const bal = $('#bal'),
    n = el('b', '', '30'),
    cap = el('span');
  bal.replaceChildren(n, cap);
  const mask = {}; // silhouettes dessinées à partir des vrais modèles
  H.sil = (id, url) => {
    mask[id] = url;
    for (const e of document.querySelectorAll(`[data-g="${id}"]`)) e.style.setProperty('--m', `url(${url})`);
  };
  const gun = (e, id) => {
    if (!set(e, 'g', id)) return;
    e.dataset.g = id;
    if (mask[id]) e.style.setProperty('--m', `url(${mask[id]})`);
    else e.style.removeProperty('--m');
  };
  let nameT = 0,
    curW = null;
  H.arm = ({ sans, kit, w, ammo, rel, dt, dash = null, lame = '', on = true }) => {
    const W = (arme || ((i) => weapons[i]))(w),
      a = ammo[w],
      enLame = dash != null;
    if (W !== curW) {
      curW = W;
      nameT = 1.8;
      txt(name, W.name);
    }
    nameT -= dt;
    cls(name, 'v', nameT > 0);
    hide(bal, !on);
    txt(n, enLame ? (dash > 0 ? fr1(dash * 3) : 'Dash') : rel > 0 ? '–' : String(a));
    txt(cap, enLame || W.single || W.lame ? '' : ' / ' + W.mag);
    cls(bal, 'dry', !enLame && rel <= 0 && a <= Math.max(1, W.mag * 0.25) && !(W.single && a > 0));
    R.forEach((o, i) => {
      // la lame prend la place de la deuxième arme longue
      const estLame = lame && i === 2,
        q = kit[i],
        tenue = estLame ? enLame : q === w && !enLame;
      hide(o.r, !estLame && q == null);
      if (!estLame && q == null) return;
      gun(o.s, estLame ? lame : tenue ? W.ico || W.id : weapons[q].id);
      txt(o.k, key('Digit' + (i + 1)));
      cls(o.r, 'a', tenue);
      cls(o.r, 'z', !estLame && ammo[q] <= 0);
      cls(o.r, 'perdue', !estLame && sans?.includes(q)); // lancée
    });
  };

  // ---------- autour du viseur ----------
  const ret = svg('svg', { id: 'ret', viewBox: '-240 -240 480 480', 'aria-hidden': 'true' });
  $('#cross').after(ret);
  // quatre boules d'adrénaline en courbe sous le viseur
  const adrG = svg('g', { class: 'adr' }, ret),
    B = [0, 1, 2, 3].map((i) => {
      const a = ((213 - i * 22) * Math.PI) / 180,
        c = { cx: (100 * Math.sin(a)).toFixed(1), cy: (-100 * Math.cos(a)).toFixed(1) },
        g = svg('g', {}, adrG);
      svg('circle', { ...c, r: 11, class: 'fd' }, g);
      return { g, f: svg('circle', { ...c, r: 0, class: 'pl' }, g) };
    });
  // ralenti restant : un petit arc au-dessus du viseur
  const RB = 42;
  svg('path', { d: arc(RB, -60, 60), class: 'tr' }, ret);
  const bt = svg('path', { d: arc(RB, -60, 60), class: 'bt', pathLength: 100, 'stroke-dasharray': '100 200' }, ret),
    hits = [0, 1, 2, 3].map(() => ({ e: svg('path', { class: 'hit' }, ret), t: 0, a: 0 }));
  let hi = 0;
  /* Coup reçu : un arc du côté du tireur, plus large et plus épais si le coup est fort. Quatre au plus à la fois. */
  H.hit = (a, d) => {
    let o = hits.find((h) => h.t > 0.35 && Math.abs(Math.atan2(Math.sin(h.a - a), Math.cos(h.a - a))) < 0.3);
    if (!o) o = hits[(hi = (hi + 1) % 4)];
    o.a = a;
    o.t = 1.15;
    const s = Math.min(30, 14 + d * 0.22),
      ep = Math.min(26, 13 + d * 0.16);
    o.e.setAttribute('d', `${arc(200, -s, s)}${arc(200 - ep, s, -s).replace('M', 'L')}Z`);
  };
  H.ret = ({ on, btU, caught, contre, yaw, dt }) => {
    cls(ret, 'off', !on);
    const b = on && (btU > 0 || caught);
    cls(ret, 'slow', b);
    cls(ret, 'caught', caught);
    cls(ret, 'contre', contre); // l'arc se vide : le temps qui reste pour se libérer
    if (b) sty(bt, 'stroke-dasharray', `${(caught && !contre ? 100 : btU * 100).toFixed(1)} 200`);
    for (const h of hits) {
      if (h.t <= 0) continue;
      h.t -= dt;
      h.e.setAttribute('transform', `rotate(${((-(h.a - yaw) * 180) / Math.PI).toFixed(1)})`);
      h.e.style.opacity = Math.max(0, Math.min(1, h.t * 1.8));
    }
  };

  // ---------- réussites : au-dessus du viseur, la plus récente en bas ----------
  const sty_ = $('#style'),
    cb = el('div', 'cb'),
    cbN = el('b'),
    cbR = el('i'),
    list = el('div', 'lst');
  cb.append(cbN, cbR);
  sty_.replaceChildren(list, cb);
  cb.hidden = true;
  H.combo = (k, t) => {
    const on = k > 1 && t > 0;
    hide(cb, !on);
    if (!on) return;
    if (set(cbN, 't', '×' + k)) {
      cbN.textContent = '×' + k;
      pop(cb, 'pop');
    }
    sty(cbR, 'transform', `scaleX(${t.toFixed(2)})`);
  };
  const push = (box, e, max, ms) => {
    box.prepend(e);
    while (box.children.length > max) box.lastChild.remove();
    setTimeout(() => e.classList.add('bye'), ms - 250);
    setTimeout(() => e.remove(), ms);
  };
  H.style = (t, { head, fig, c = '' } = {}) => {
    const d = el('div', c + (fig ? ' fig' : ''));
    if (head) d.append(headIcon());
    d.append(el('span', '', t));
    if (fig) d.append(el('em', '', fig));
    push(list, d, 3, 2400);
  };
  H.coin = (g) => {
    const d = el('div', 'coin');
    d.append(el('i'), el('span', '', '+' + g));
    push(list, d, 3, 1700);
  };

  // ---------- haut droite : journal des éliminations ----------
  H.kill = ({ by, victim, foeBy, foeVictim, me, head, w }) => {
    const d = el('div', 'k' + (me ? ' me' : ''));
    if (by) d.append(el('span', foeBy ? 'foe' : 'ally', by));
    const s = el('i', 'sil');
    const ico = typeof w === 'string' ? w : weapons[w]?.id;
    if (ico) {
      s.dataset.g = ico;
      if (mask[ico]) s.style.setProperty('--m', `url(${mask[ico]})`);
      d.append(s);
    }
    if (head) d.append(headIcon());
    d.append(el('span', foeVictim ? 'foe' : 'ally', victim));
    push($('#feed'), d, 5, 5000);
  };
  H.note = (t, c) => push($('#feed'), el('div', 'n ' + c, t), 5, 3400);

  // ---------- haut centre : score et joueurs encore debout ----------
  const top = $('#clock'),
    side = (c) => {
      const o = { p: el('div', 'pips'), n: el('b', 'sc') };
      o.box = el('div', 'side ' + c);
      o.box.append(...(c === 'ally' ? [o.p, o.n] : [o.n, o.p]));
      return o;
    },
    A = side('ally'),
    F = side('foe'),
    barre = el('div', 'barre'),
    tm = el('b', 'tm'),
    ph = el('small');
  barre.append(A.box, tm, F.box);
  top.replaceChildren(barre, ph);
  const pips = (o, L) => {
    const s = L.map((q) => (q.dead ? 'x' : 'o') + (q.me ? 'm' : '')).join();
    if (!set(o.p, 'p', s)) return;
    o.p.replaceChildren(...L.map((q) => el('i', (q.dead ? 'x' : '') + (q.me ? ' me' : ''))));
  };
  H.top = (d) => {
    hide(top, !d.time && !d.team);
    cls(top, 'match', d.team);
    cls(top, 'urgent', d.urgent);
    hide(A.box, !d.team);
    hide(F.box, !d.team);
    txt(tm, d.time || '');
    txt(ph, d.sub || '');
    hide(ph, !d.sub);
    if (!d.team) return;
    pips(A, d.team[0]);
    pips(F, d.team[1]);
    d.score.forEach((v, i) => {
      const e = [A, F][i].n;
      if (set(e, 't', v)) {
        e.textContent = v;
        pop(e, 'pop');
      }
    });
  };

  // ---------- vote des armes du ring : une carte par tirage, un point par voix ----------
  const vb = $('#vote');
  let cartes = null,
    vbT = null;
  H.vote = (v, T) => {
    hide(vb, !v);
    if (!v) return;
    if (!cartes) {
      vbT = el('p');
      const rang = el('div', 'rang');
      cartes = T.map((t, i) => {
        const c = el('div', 'vc'),
          s = el('span', 'arm'),
          p = el('div', 'pts');
        for (const id of [t.long && weapons[t.long].id, t.pist && weapons[0].id, t.lame && 'lame0'].filter(Boolean)) {
          const e = el('i', 'sil');
          gun(e, id);
          s.append(e);
        }
        c.append(el('kbd', '', i + 1), s, el('b', '', t.n), p);
        rang.append(c);
        return { c, p };
      });
      vb.replaceChildren(vbT, rang);
    }
    txt(vbT, (v.joue ? 'Vote pour vos armes, contre ' + (v.joue === 1 ? v.b : v.a) : 'Vote pour leurs armes : ' + v.a + ' contre ' + v.b) + ' · ' + Math.ceil(v.left) + ' s');
    const n = T.map((_, i) => v.voix.filter((k) => k === i).length),
      max = Math.max(1, ...n);
    cartes.forEach(({ c, p }, i) => {
      cls(c, 'moi', v.moi === i);
      cls(c, 'tete', n[i] === max);
      if (set(p, 'n', n[i])) p.replaceChildren(...Array.from({ length: n[i] }, () => el('i')));
    });
  };

  // ---------- consignes : une touche, un verbe ----------
  /* « [E] monter · [C] lâcher » : les touches entre crochets deviennent des touches dessinées. */
  H.say = (box, t) => {
    if (!set(box, 't', t)) return;
    box.replaceChildren(
      ...t.split(/(\[[^\]]+\])/).filter(Boolean).map((q) => (q[0] === '[' && q.at(-1) === ']' ? el('kbd', '', q.slice(1, -1)) : el('span', '', q.trim()))), // prettier-ignore
    );
  };
  return H;
}
