/* Le cerveau des bots de l'arène. Il ne déplace rien lui-même : il regarde, décide, et appuie sur des touches.
   Trois étages :
   - l'œil et la main : ce qu'il voit, avec un retard ; une visée faite de gestes humains (élan, dépassement, corrections) ;
   - la tactique : quoi faire (tenir, glisser, plonger, contourner, se replier…), avec des préférences réglées par des milliers de duels ;
   - le corps : chemins à pied et figures apprises sur le terrain (gestes.js).
   Au-dessus, un directeur garde la pression : il sait où sont les joueurs et envoie les bots dans le bon secteur,
   mais chaque bot ne vise que ce qu'il a lui-même vu ou entendu. */
import { GESTES } from './gestes.js';
import { POIDS } from './poids.js';
export const TACT = ['tenir', 'courir de côté', 'sauter de côté', 'glisser', 'rouler', 'plonger', 'foncer', 'figure', 'se replier', 'contourner', 'hauteur', 'feinte', 'crosse']; // prettier-ignore
/* Ce que les duels ont réglé (poids.js), dans l'ordre : envie de chaque tactique quand la cible est vue de près, vue de loin,
   quand il est blessé, quand il l'a perdue (4 × 13) ; envie de chaque arme de près, à mi-distance, de loin (3 × 4) ;
   distance de combat par arme (4) ; durée d'une décision, seuil de tir, distance où il épaule (3). Tout à zéro : réglage de départ. */
export const NREG = 4 * 13 + 12 + 4 + 3;
const TAU = Math.PI * 2,
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  cl = (v, a, b) => Math.max(a, Math.min(b, v)),
  rnd = (a, b) => a + Math.random() * (b - a),
  hasard = (p) => Math.random() < p,
  gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random()),
  hyp = Math.hypot;

export function createCerveaux(g) {
  const { ray, los, free, groundAt, bots, WEAPONS, R, ARENE, B, C } = g,
    GR = 1.5, // maille du plan
    CAMP = { x1: -ARENE.hx, x2: ARENE.hx, z1: ARENE.z1, z2: ARENE.z2, figures: GESTES };
  let TER = CAMP; // terrain en cours : l'arène du camp, ou une map des Vagues
  // ---------- plan du terrain ----------
  const plans = new Map(); // un par terrain, gardé d'une fois sur l'autre
  let N = null, // points où se tenir debout : { x, y, z, n: [[vers, coût, geste]] }
    grille = null;
  const pres = (x, z, k = 1) => {
    // points à moins de k mailles
    const L = [],
      i = Math.round(x / GR),
      j = Math.round(z / GR);
    for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) L.push(...(grille.get(i + a + ',' + (j + b)) || []));
    return L;
  };
  const proche = (p, max = 1.2) => {
    let best = -1,
      bd = 1e9;
    for (const i of pres(p.x, p.z, 2)) {
      const n = N[i],
        d = hyp(n.x - p.x, n.z - p.z) + Math.abs(n.y - p.y) * 2.5;
      if (d < bd && Math.abs(n.y - p.y) < max) ((bd = d), (best = i));
    }
    return best;
  };
  /* De a vers b en marchant : on avance par pas de 25 cm, le sol peut monter ou descendre d'une marche, ou se dérober.
     Rend le coût en secondes, ou 0 si ça ne passe pas. */
  function marche(a, b) {
    const L = hyp(b.x - a.x, b.z - a.z),
      n = Math.ceil(L / 0.25);
    let y = a.y,
      chute = 0;
    for (let i = 1; i <= n; i++) {
      const x = a.x + ((b.x - a.x) * i) / n,
        z = a.z + ((b.z - a.z) * i) / n;
      let s = -9;
      for (const [ex, ez] of [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]]) s = Math.max(s, groundAt(x + ex * 0.9, z + ez * 0.9, y + 0.46)); // prettier-ignore
      if (s < -1) return 0;
      if (y - s > 0.5) {
        if (chute) return 0;
        chute = y - s;
        if (!free(x, s + 0.5, z, 1.8 + Math.max(0, chute - 0.5))) return 0;
      } else if (!free(x, s + 0.02, z, 1.75) && !(marches(x, z, s) && free(x, s + 0.47, z, 1.3))) return 0;
      y = s;
    }
    if (Math.abs(y - b.y) > 0.5) return 0;
    return L / 7.5 + (chute ? 0.15 + Math.sqrt((2 * chute) / 20) * 0.6 + (chute > 4.2 ? 1.5 : 0) : 0);
  }
  // sur un escalier, la marche d'à côté touche les pieds : on passe quand même
  const marches = (x, z, y) => B.some((b) => b.t === 'stair' && x > b.x1 - 0.5 && x < b.x2 + 0.5 && z > b.z1 && z < b.z2 && Math.abs(b.y2 - y) < 0.7);
  function plan() {
    const T = g.terrain?.() || CAMP;
    if (N && T === TER) return N;
    TER = T;
    if (plans.has(T)) {
      ({ N, grille } = plans.get(T));
      return N;
    }
    N = [];
    grille = new Map();
    plans.set(T, { N, grille });
    for (let i = Math.ceil((TER.x1 + 0.8) / GR); i <= Math.floor((TER.x2 - 0.8) / GR); i++)
      for (let j = Math.ceil((TER.z1 + 0.8) / GR); j <= Math.floor((TER.z2 - 0.8) / GR); j++) {
        const x = i * GR,
          z = j * GR,
          H = new Set([0]);
        for (const b of B) if (b.t !== 'floor' && b.y2 > 0 && b.y2 < 9.5 && x > b.x1 && x < b.x2 && z > b.z1 && z < b.z2) H.add(b.y2);
        for (const y of H)
          if ((free(x, y + 0.02, z, 1.8) || (marches(x, z, y) && free(x, y + 0.47, z, 1.35))) && groundAt(x, z, y + 0.05) > y - 0.1) {
            const k = i + ',' + j;
            if (!grille.has(k)) grille.set(k, []);
            grille.get(k).push(N.length);
            N.push({ x, y, z, i, j, n: [], h: 0 });
          }
      }
    N.forEach((a, ia) => {
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) // prettier-ignore
        for (const ib of grille.get(a.i + dx + ',' + (a.j + dz)) || []) {
          const c = marche(a, N[ib]);
          if (c) a.n.push([ib, c, null]);
        }
    });
    for (const [x, y, z, x2, y2, z2, T, m, o] of TER.figures) {
      const a = proche({ x, y, z }),
        b = proche({ x: x2, y: y2, z: z2 }, 0.6);
      if (a >= 0 && b >= 0 && a !== b) N[a].n.push([b, T, { m, o, x, y, z, x2, y2, z2, T }]);
    }
    // à couvert : combien de directions voient ce point, à hauteur d'homme accroupi
    for (const a of N) {
      let k = 0;
      for (let q = 0; q < 12; q++) if (ray({ x: a.x, y: a.y + 0.9, z: a.z }, { x: Math.cos((q * TAU) / 12), y: 0, z: Math.sin((q * TAU) / 12) }, 5).t < 4.9) k++;
      a.abri = k / 12;
    }
    return N;
  }
  // plus court chemin de `s` à tous les points à moins de `max` secondes. gout : attrait des figures ; fuit(i) : surcoût
  const tas = [];
  function dijkstra(s, { gout = 0, max = 9, fuit = null, recent = null } = {}) {
    const D = new Float32Array(N.length).fill(1e9),
      P = new Int32Array(N.length).fill(-1),
      G = new Array(N.length);
    tas.length = 0;
    const push = (d, i) => {
      let k = tas.length;
      tas.push([d, i]);
      while (k && tas[(k - 1) >> 1][0] > d) ((tas[k] = tas[(k - 1) >> 1]), (k = (k - 1) >> 1));
      tas[k] = [d, i];
    };
    const pop = () => {
      const r = tas[0],
        e = tas.pop();
      if (tas.length) {
        let k = 0;
        for (;;) {
          let c = 2 * k + 1;
          if (c >= tas.length) break;
          if (c + 1 < tas.length && tas[c + 1][0] < tas[c][0]) c++;
          if (tas[c][0] >= e[0]) break;
          tas[k] = tas[c];
          k = c;
        }
        tas[k] = e;
      }
      return r;
    };
    D[s] = 0;
    push(0, s);
    while (tas.length) {
      const [d, i] = pop();
      if (d > D[i]) continue;
      if (d > max) break;
      for (const [j, c, e] of N[i].n) {
        if (e && gout <= 0.05 && !e.o.sobre) continue;
        // arrondi comme D (32 bits) : sinon `d > D[i]` écartait au hasard trois points sur quatre, et les bots perdaient leur chemin
        const q = Math.fround(d + (e ? c * (1.25 - 0.6 * gout) * (recent?.has(e.m) ? 1.8 : 1) + (e.m[0] === 'd' ? 0.9 : 0.12) : c) + (fuit ? fuit(j) : 0));
        if (q < D[j]) {
          D[j] = q;
          P[j] = i;
          G[j] = e;
          push(q, j);
        }
      }
    }
    return { D, P, G };
  }
  const trajet = (r, but) => {
    const L = [];
    for (let i = but; r.P[i] >= 0; i = r.P[i]) L.push({ i, e: r.G[i] });
    return L.reverse();
  };

  // ---------- directeur ----------
  const DIR = { hab: new Map(), role: new Map(), t: 0 };
  // ce qu'on retient des habitudes d'un joueur : il reste planté, il saute, il esquive toujours du même côté
  const habitudes = (id) => {
    let h = DIR.hab.get(id);
    if (!h) DIR.hab.set(id, (h = { plante: 0, saut: 0, cote: 0, x: 0, z: 0, t: 0, long: 0 }));
    return h;
  };
  function directeur(T, L, dt) {
    for (const c of L) {
      const h = habitudes(c.id),
        v = hyp(c.v.x, c.v.z),
        k = 1 - Math.exp(-dt / 12);
      if (hyp(c.p.x - h.x, c.p.z - h.z) > 4) ((h.x = c.p.x), (h.z = c.p.z), (h.long = 0));
      else h.long += dt;
      h.plante += ((v < 1.5 ? 1 : 0) - h.plante) * k;
      h.saut += ((c.g ? 0 : 1) - h.saut) * k;
      const lat = c.v.x * Math.cos(c.yaw) - c.v.z * Math.sin(c.yaw);
      if (Math.abs(lat) > 3) h.cote += (Math.sign(lat) - h.cote) * k * 2;
    }
    if ((DIR.t -= dt) > 0) return;
    DIR.t = 1.2;
    // un bot au plus en frontal par joueur, les autres arrivent par les côtés
    DIR.role.clear();
    const vifs = bots.filter((b) => b.npc && !b.net && b.alive);
    for (const c of L) {
      const Q = vifs.filter((b) => b.cv?.cid === c.id || !b.cv?.cid).sort((a, b) => hyp(a.p.x - c.p.x, a.p.z - c.p.z) - hyp(b.p.x - c.p.x, b.p.z - c.p.z));
      Q.forEach((b, i) => DIR.role.set(b.id, { c: c.id, front: i === 0, k: i }));
    }
  }

  // ---------- un bot ----------
  const CAR = [
    // caractère : appétit, distance préférée, goût des figures
    { ap: 0.6, d: 11, fig: 1 },
    { ap: 0.3, d: 20, fig: 0.9 },
    { ap: 0.95, d: 5, fig: 1.1 },
    { ap: 0.5, d: 14, fig: 1.2 },
    { ap: 0.7, d: 8, fig: 1 },
    { ap: 0.45, d: 16, fig: 0.9 },
    { ap: 0.85, d: 7, fig: 1.15 },
    { ap: 0.55, d: 12, fig: 1 },
  ];
  const X = { TACT, POIDS, DIR, plan, dijkstra };
  let pas = 0,
    vuT = -1,
    LP = [];
  X.reveil = (b) => {
    plan();
    b.cv = {
      vu: new Map(), // par joueur : ce que ce bot sait de lui
      cid: null,
      tac: 0,
      tT: 0,
      sens: hasard(0.5) ? 1 : -1,
      sT: 0,
      ch: [], // chemin
      e: null, // figure en cours
      sub: [], // gestes de visée
      vyaw: 0,
      vpit: 0,
      sac: 0,
      off: { x: 0, y: 0, z: 0, t: 0 },
      feu: 0,
      raf: 0,
      pauseT: 0,
      alerte: 0,
      recent: new Map(),
      bloc: 0,
      f: null,
      car: CAR[b.i % CAR.length],
      deg: 0,
      frappe: 0,
      replan: 0,
      tr: { x: 0, y: 0, p: 0 },
      pref: b.kit?.[1], // l'arme qu'il a envie de jouer dans cette vie
      style: b.cv?.style || { n: 0, vu: {}, use: {}, armes: [], st: '', ft: 0 }, // gardée d'une vie à l'autre
    };
    b.mv = null;
    b.m0 = b.m0p = b.m2 = false;
    for (const k in b.cles) b.cles[k] = false;
  };
  X.depart = (b) => {
    plan();
    const L = g.proies();
    let best = N[0],
      bs = -1e9;
    if (TER.portes) {
      // par une porte rouge ouverte à cette vague : loin des joueurs, libre, et pas deux fois de suite la même
      for (const q of TER.portes) {
        if (q.des > g.vague()) continue;
        const d = Math.min(30, ...L.map((c) => hyp(c.p.x - q.x, c.p.z - q.z)));
        let v = Math.random() * 14 + Math.min(d, 22) * 0.7 - (d < 9 ? 40 : 0) - (q.n === X.der ? 6 : 0);
        for (const o of bots) if (o !== b && o.npc && o.alive && hyp(o.p.x - q.x, o.p.z - q.z) < 1.2) v -= 60;
        if (v > bs) ((bs = v), (best = q));
      }
      X.der = best.n;
      return { x: best.x, y: 0, z: best.z, yaw: best.yaw };
    }
    for (let k = 0; k < 60; k++) {
      const n = N[(Math.random() * N.length) | 0];
      if (n.y > 4 || !n.n.length) continue;
      let v = Math.random() * 6;
      for (const c of L) {
        const d = hyp(c.p.x - n.x, c.p.z - n.z);
        v += Math.min(d, 26) * 0.6 - (d < 40 && los({ x: n.x, y: n.y + 1.5, z: n.z }, { x: c.p.x, y: c.p.y + 1.6, z: c.p.z }) ? 14 : 0);
      }
      for (const o of bots) if (o !== b && o.npc && o.alive && hyp(o.p.x - n.x, o.p.z - n.z) < 4) v -= 8;
      if (v > bs) ((bs = v), (best = n));
    }
    return { x: best.x, y: best.y, z: best.z, yaw: Math.atan2(best.x, best.z - (TER.z1 + TER.z2) / 2) };
  };
  X.cible = (b) => b.cv?.cible || null;
  X.touche = (b, by, dir, part) => {
    const v = b.cv;
    if (!v) return;
    v.frappe = 1;
    v.touT = 0;
    v.deg += 1;
    // la douleur fait sauter la visée
    b.yaw += rnd(-1, 1) * (part === 'head' ? 0.09 : 0.02);
    b.pitch += (part === 'head' ? 0.08 : 0.015) * Math.random();
    v.sub.length = 0;
    v.sac = Math.max(v.sac, rnd(0.04, 0.12));
    const c = LP.find((q) => q.id === by);
    if (c) {
      // il sait d'où ça vient, pas exactement où
      const s = sait(b, c.id),
        d = hyp(c.p.x - b.p.x, c.p.z - b.p.z);
      if (!s.voit) ((s.x = c.p.x + gauss() * d * 0.07), (s.y = c.p.y), (s.z = c.p.z + gauss() * d * 0.07), (s.t = 0), (s.ent = 1));
      if (!v.cid) v.cid = by;
    }
    if (v.tT > 0.12 && !v.e) v.tT = 0.05; // on réagit tout de suite : nouveau choix
  };
  /* Note de style, sur 100. Chaque figure rapporte selon sa rareté récente : la première compte plein, la même répétée presque rien.
     Une élimination compte plus avec une arme qui n'a pas servi depuis longtemps. La note redescend toute seule.
     L'usure va avec : une arme qui tire beaucoup donne envie d'en changer, le fusil à verrou plus vite que les autres. */
  const VAL = { dive: 9, wallrun: 11, wallclimb: 10, corner: 14, barre: 14, wheel: 13, flip: 12, over: 9, vault: 7, slide: 6, roll: 5, lroll: 6, mantle: 4, hang: 8 }; // prettier-ignore
  const USE = { pistolet: 0.05, fusil: 0.045, pompe: 0.16, sniper: 0.62 };
  function style(b, dt) {
    const v = b.cv,
      S = v.style;
    S.use[b.w] = (S.use[b.w] || 0) + dt * 0.15; // garder la même arme en main lasse aussi
    if ((v.prT = (v.prT ?? rnd(9, 15)) - dt) <= 0 && !v.s?.voit) envie(b);
    S.n = Math.max(0, S.n - dt * (2.2 + S.n * 0.045));
    for (const k in S.vu) S.vu[k] = Math.max(0, S.vu[k] - dt / 14);
    for (const i in S.use) S.use[i] = Math.max(0, S.use[i] - dt / 11);
    if (b.st !== S.st) {
      if (VAL[b.st]) {
        const g_ = VAL[b.st] * (1 - Math.min(0.95, S.vu[b.st] || 0));
        S.n = Math.min(100, S.n + g_);
        S.vu[b.st] = Math.min(2, (S.vu[b.st] || 0) + 0.7);
        X.gagne?.(b, g_ * 0.01);
      }
      S.st = b.st;
    }
    if (b.fireT >= 0.29 && S.ft < 0.29) S.use[b.w] = (S.use[b.w] || 0) + USE[WEAPONS[b.w].id];
    S.ft = b.fireT || 0;
    b.fireT = Math.max(0, (b.fireT || 0) - dt);
  }
  /* L'arme qu'il a envie de jouer : une autre après chaque élimination, ou après un moment sans changer. Parmi celles qu'il porte,
     celle qui a le moins servi ; le pistolet de temps en temps. */
  function envie(b) {
    const v = b.cv,
      S = v.style;
    if (!b.kit) return;
    const L = b.kit.map((i) => [i, Math.random() * 0.9 + (S.use[i] || 0) * 0.8 + (S.armes.slice(-3).filter((k) => k === i).length || 0) * 0.6 + (i === 0 ? 0.75 : 0) + (i === v.pref ? 0.7 : 0)]);
    v.pref = L.sort((p, q) => p[1] - q[1])[0][0];
    v.prT = rnd(9, 15);
  }
  X.elimine = (b) => {
    // il vient d'éliminer quelqu'un : bonus si l'arme change, et l'arme s'use d'un coup
    const S = b.cv?.style;
    if (!S) return;
    const neuve = !S.armes.slice(-2).includes(b.w);
    S.n = Math.min(100, S.n + (neuve ? 26 : 9));
    S.armes.push(b.w);
    S.use[b.w] = (S.use[b.w] || 0) + 1.1;
    envie(b);
    X.gagne?.(b, neuve ? 0.35 : 0.08);
  };
  // équipement d'une vie : les armes longues qui ont le moins servi ; le verrou un peu moins souvent que les autres
  X.kit = (b) => {
    const S = b.cv?.style,
      L = [1, 2, 3].map((i) => [i, Math.random() * 1.1 + (S?.use[i] || 0) * 0.8 + (S?.armes.slice(-3).filter((k) => k === i).length || 0) * 0.45 + (i === 3 ? 0.25 : 0)]);
    L.sort((p, q) => p[1] - q[1]);
    return [0, L[0][0], L[1][0]];
  };
  // distance de combat : celle de l'arme en main, un peu selon le caractère
  const PORTEE = { pistolet: 9, fusil: 14, pompe: 4.2, sniper: 21 };
  const portee = (b) => PORTEE[WEAPONS[b.w].id] * (0.75 + b.cv.car.d / 40) * Math.exp(reg(b)[64 + b.w] * 0.3);
  const sait = (b, id) => {
    let s = b.cv.vu.get(id);
    if (!s) b.cv.vu.set(id, (s = { voit: false, vt: 0, t: 99, x: 0, y: 0, z: 0, vx: 0, vz: 0, h: [], ent: 0, der: 0, los: false }));
    return s;
  };
  const oeil = (b) => ({ x: b.p.x, y: b.p.y + Math.max(0.35, b.h - 0.18), z: b.p.z });

  // ---------- perception ----------
  function regarde(b, dt, L) {
    const v = b.cv,
      N_ = g.niveau(),
      e = oeil(b);
    for (const c of LP) {
      if (c.id === b.id || (c.duel != null && c.duel !== b.duel)) continue;
      const s = sait(b, c.id),
        dx = c.p.x - e.x,
        dz = c.p.z - e.z,
        d = hyp(dx, dz);
      if ((pas + b.i) % 3 === 0 || s.los == null) {
        const t = { x: c.p.x, y: c.p.y + Math.max(0.35, c.h - 0.18), z: c.p.z };
        s.los = d < 60 && (los(e, t) || los(e, { x: t.x, y: c.p.y + c.h * 0.5, z: t.z }));
      }
      const a = Math.abs(wrap(Math.atan2(-dx, -dz) - b.yaw)),
        champ = s.voit ? 1.25 : d < 3 ? 2.2 : 0.95;
      const vis = s.los && a < champ;
      s.vt = vis ? s.vt + dt : 0;
      // il lui faut un temps pour réaliser ; plus court s'il s'y attendait
      const re = N_.reac * (s.t < 1.5 ? 0.75 : 1.15) * (d > 25 ? 1.15 : 1) * (a > 0.6 ? 1.2 : 1);
      s.voit = vis && s.vt > re;
      s.h.push({ t: g.temps(), x: c.p.x, y: c.p.y + (c.h || 1.8) * 0.68, z: c.p.z, tete: c.p.y + (c.h || 1.8) - 0.14, vx: c.v.x, vy: c.v.y, vz: c.v.z });
      if (s.h.length > 40) s.h.shift();
      if (s.voit) {
        s.t = 0;
        s.ent = 0;
        s.x = c.p.x;
        s.y = c.p.y;
        s.z = c.p.z;
        s.vx = c.v.x;
        s.vz = c.v.z;
        s.rel = c.rel > 0;
        s.air = !c.g;
        s.vise = Math.abs(wrap(Math.atan2(dx, dz) - c.yaw)) < 0.16;
        s.hp = c.hp;
      } else {
        s.t += dt;
        // l'oreille : un tir jusqu'à 34 m, une course jusqu'à 11 m, une recharge de tout près
        const bruit = c.fireT > 0 ? (c.sil ? 12 : 34) : hyp(c.v.x, c.v.z) > 6 && c.g ? 11 : 0;
        if (d < bruit && (s.oT = (s.oT || 0) - dt) <= 0) {
          s.oT = 0.35;
          s.x = c.p.x + gauss() * d * 0.05;
          s.y = c.p.y;
          s.z = c.p.z + gauss() * d * 0.05;
          s.t = Math.min(s.t, 0.4);
          s.ent = 1;
        }
      }
    }
    for (const id of v.vu.keys()) if (!LP.some((c) => c.id === id)) v.vu.delete(id);
    // qui viser : celui qu'on voit, le plus proche, avec une préférence pour le même
    let best = null,
      bs = 1e9;
    for (const c of LP) {
      if (c.id === b.id || (c.duel != null && c.duel !== b.duel)) continue;
      const s = sait(b, c.id),
        d = hyp(c.p.x - b.p.x, c.p.z - b.p.z),
        q = d + (s.voit ? 0 : 14 + Math.min(20, s.t * 3)) - (c.id === v.cid ? 5 : 0) - (s.vise ? 3 : 0);
      if (q < bs) ((bs = q), (best = c));
    }
    v.cid = best?.id || null;
    const s = best && sait(b, best.id);
    v.s = s || null;
    v.cible = best && (s.voit || s.t < 0.25) ? { id: best.id, d: Math.max(0.5, hyp(best.p.x - e.x, best.p.y + 1.2 - e.y, best.p.z - e.z)), m: best.m, c: best } : null;
    v.c = best || null;
    v.d = s ? hyp(s.x - b.p.x, s.z - b.p.z) : 30;
  }

  // ---------- visée ----------
  const mj = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u)); // geste humain : départ et arrivée en douceur
  function geste(v, dy, dp, T) {
    v.sub.push({ dy, dp, T, t: 0, k: 0, ck: 0, c: hyp(dy, dp) > 0.12 ? gauss() * 0.07 : 0 });
    v.tourne = Math.min(1, (v.tourne || 0) + hyp(dy, dp) * 0.9); // un demi-tour laisse la main moins sûre un instant
  }
  function vise(b, dt, but, large, w) {
    // but : point du monde, ou un cap { yaw, pitch }. large : demi-largeur angulaire de la cible
    const v = b.cv,
      N_ = g.niveau();
    let ty, tp;
    if (but.yaw != null) ((ty = but.yaw), (tp = but.pitch || 0));
    else {
      const e = oeil(b);
      ty = Math.atan2(-(but.x - e.x), -(but.z - e.z));
      tp = Math.atan2(but.y - e.y, Math.max(0.3, hyp(but.x - e.x, but.z - e.z)));
    }
    // suivi : la main accompagne la vitesse apparente, estimée avec un peu d'inertie
    if (v.ty != null && dt > 0) {
      const q = cl(wrap(ty - v.ty) / dt, -9, 9),
        p = cl((tp - v.tp) / dt, -5, 5),
        k = 1 - Math.exp(-dt / 0.07);
      v.vyaw += ((but.libre ? 0 : q) - v.vyaw) * k;
      v.vpit += ((but.libre ? 0 : p) - v.vpit) * k;
    }
    v.ty = ty;
    v.tp = tp;
    let dy = v.vyaw * N_.suivi * dt,
      dp = v.vpit * N_.suivi * 0.8 * dt,
      ry = 0,
      rp = 0;
    for (let i = v.sub.length - 1; i >= 0; i--) {
      const s = v.sub[i];
      s.t += dt;
      const k = mj(s.t / s.T);
      dy += s.dy * (k - s.k);
      dp += s.dp * (k - s.k);
      // la main ne va pas tout droit : un grand geste part en légère courbe et revient dans l'axe
      const c = Math.sin(Math.PI * k) * s.c;
      dy += -s.dp * (c - s.ck);
      dp += s.dy * (c - s.ck);
      s.ck = c;
      s.k = k;
      ry += s.dy * (1 - k);
      rp += s.dp * (1 - k);
      if (k >= 1) v.sub.splice(i, 1);
    }
    // correction suivante : un nouveau geste vers ce qui reste d'écart
    v.sac -= dt;
    const ey = wrap(ty - b.yaw - ry),
      ep = tp - b.pitch - rp,
      D = hyp(ey, ep);
    if (v.sac <= 0 && D > large * 0.22) {
      const lent = b.shakeT > 0 ? 1.7 : 1,
        T = cl(0.07 + 0.038 * Math.log2(1 + D / Math.max(0.012, large)) + Math.max(0, D - 0.7) * 0.07, 0.08, 0.42) * (but.libre && !but.fige ? 1.6 : 1) * (0.8 + 0.2 * N_.main) * (b.m2 ? (w?.scope && b.lun ? 1.45 : 1.25) : 1), // arme épaulée : la main tourne moins vite
        // un grand geste s'arrête souvent un peu court ou un peu loin
        gain = (D > 0.12 ? 0.94 : 0.98) + gauss() * 0.045 * N_.main,
        tr = gauss() * D * 0.045 * N_.main * lent + gauss() * 0.0016 * N_.main * lent;
      geste(v, ey * gain - (ep / (D || 1)) * tr, ep * gain + (ey / (D || 1)) * tr, T);
      v.sac = T * 0.72 + rnd(0.015, 0.05) * N_.main;
    }
    // tremblement léger, plus fort en bougeant
    const t = v.tr,
      a = (0.0016 + 0.00055 * hyp(b.v.x, b.v.z) + 0.006 * (v.tourne = (v.tourne || 0) * Math.exp(-dt / 0.35))) * N_.main * (w?.scope && b.lun ? 0.35 : 1),
      k = Math.exp(-dt / 0.12),
      nx = t.x * k + gauss() * a * Math.sqrt(1 - k * k),
      ny = t.y * k + gauss() * a * Math.sqrt(1 - k * k);
    b.yaw = wrap(b.yaw + cl(dy, -14 * dt, 14 * dt) + nx - t.x);
    b.pitch = cl(b.pitch + cl(dp, -9 * dt, 9 * dt) + ny - t.y, -1.2, 1.1);
    t.x = nx;
    t.y = ny;
    v.err = hyp(wrap(ty - b.yaw), tp - b.pitch);
    return v.err;
  }
  // où il croit que la cible est : ce qu'il a vu il y a un instant, prolongé avec la vitesse d'alors
  function croit(b, c, s) {
    const N_ = g.niveau(),
      v = b.cv,
      now = g.temps(),
      ti = now - N_.recul;
    let h = s.h[0];
    for (const q of s.h) if (q.t <= ti) h = q;
    if (!h) return null;
    const a = now - h.t,
      w = WEAPONS[b.w],
      d = hyp(h.x - b.p.x, h.z - b.p.z),
      tv = d / w.speed;
    if ((v.off.t -= dtC) <= 0) {
      v.off.t = rnd(0.5, 1.3);
      v.off.tete = hasard(N_.tete * (w.one || w.pellets > 1 ? 0.25 : d < 22 ? 1 : 0.6));
      v.off.x = gauss() * 0.06 * N_.main;
      v.off.y = gauss() * 0.07 * N_.main;
      v.off.z = gauss() * 0.06 * N_.main;
    }
    const f = a * 0.92 + tv;
    return { x: h.x + h.vx * f + v.off.x, y: (v.off.tete ? h.tete : h.y) + h.vy * Math.min(0.12, a) * 0.7 + v.off.y, z: h.z + h.vz * f + v.off.z, d };
  }
  let dtC = 0;

  // ---------- armes ----------
  function choisitArme(b, d, voit) {
    const v = b.cv,
      W = reg(b),
      note = (i) => {
        const w = WEAPONS[i];
        if (b.ammo[i] <= 0 && !w.single) return -5;
        let s = w.id === 'pompe' ? (d < 8 ? 9.3 - d * 0.35 : 4 - d * 0.5) : w.id === 'fusil' ? (d < 5 ? 6 : d < 32 ? 8 : 5) : w.id === 'sniper' ? (d < 7 ? 2.5 : d < 14 ? 7 : 8.8) : d < 16 ? 5.2 : 3; // prettier-ignore
        if (w.single && b.chT > 0 && i === b.w) s -= 6 * Math.min(1, b.cd); // verrou à refaire : l'autre arme finit le travail
        return s + W[(d < 7 ? 52 : d < 16 ? 56 : 60) + i] + (i === b.w ? 1.6 : 0) + (i === v.pref ? (voit ? 4.6 : 9) : 0) - Math.min(7, (v.style.use[i] || 0) * 3.4);
      };
    if ((v.arT = (v.arT || 0) - dtC) > 0) return;
    let best = b.w,
      bs = note(b.w);
    for (const i of b.kit) if (note(i) > bs + 0.01) ((bs = note(i)), (best = i));
    if (best !== b.w) {
      b.tape.add('Digit' + (b.kit.indexOf(best) + 1));
      v.arT = 0.7;
    }
  }
  function tire(b, dt, d, aim) {
    const v = b.cv,
      N_ = g.niveau(),
      w = WEAPONS[b.w];
    b.m0p = false;
    const acro = ['dive', 'land', 'slide', 'wallrun', 'corner', 'barre', 'vault', 'wheel', 'flip'].includes(b.st);
    if (b.st === 'hang' || v.accro) return void ((b.m2 = true), (b.m0 = false), (b.m0p = b.st === 'hang' && aim && v.err < 0.03 + 0.2 / Math.max(2, d) && b.cd <= 0 && (v.pauseT -= dt) <= 0 && ((v.pauseT = rnd(0.12, 0.26)), true)));
    // viser : de loin, ou pour la lunette ; de près, au jugé en bougeant
    b.m2 = !!(aim && b.rel <= 0 && !v.e && (w.scope ? d > 6 || acro : (d > 12 * Math.exp(reg(b)[70] * 0.3) && !v.vite && v.s?.vt > N_.reac + 0.3) || (acro && d > 7)));
    const large = Math.max(0.012, 0.21 / Math.max(1.5, d));
    let tol = (large * (w.pellets > 1 ? 1.5 : w.scope ? 0.62 : 0.95) + (w.scope ? 0 : 0.004)) * Math.exp(reg(b)[69] * 0.25);
    const ok = aim && v.cible && v.s.voit && v.err < tol && b.rel <= 0;
    v.feu = ok ? v.feu + dt : Math.max(0, v.feu - dt * 2);
    v.pauseT -= dt;
    let go = ok && v.feu > 0.018 * N_.main && v.pauseT <= 0 && (!w.pellets || w.pellets < 2 || d < 15);
    if (w.auto) {
      // rafales : longues de près, courtes de loin. Une fois lancé, le doigt ne lâche pas au premier écart
      if (go && !b.m0) v.raf = d < 9 ? rnd(0.7, 1.5) : d < 20 ? rnd(0.35, 0.8) : rnd(0.16, 0.36);
      if (b.m0) {
        v.raf -= dt;
        go = v.raf > 0 && v.err < tol * 2.6 && v.s?.voit;
        if (!go) v.pauseT = d < 9 ? rnd(0.03, 0.12) : rnd(0.1, 0.28) * (0.7 + 0.3 * N_.main);
      }
      b.m0 = go;
    } else {
      b.m0 = false;
      if (go && b.cd <= 0 && (!w.scope || !b.m2 || b.lun)) {
        b.m0p = b.m0 = true;
        v.pauseT = w.short ? rnd(0.02, 0.09) * N_.main : 0.05;
      }
    }
    if (w.id === 'pistolet' && b.w === 0 && b.ammo[0] <= 0) b.tape.add('KeyR');
    // recharger quand c'est calme, ou quand c'est vide
    if (!w.single && b.rel <= 0) {
      const f = b.ammo[b.w] / w.mag;
      if (f <= 0 || (f < 0.45 && !v.s?.voit && (v.s?.t ?? 9) > 0.9) || (f < 0.85 && (v.s?.t ?? 9) > 4)) b.tape.add('KeyR');
    }
  }

  // ---------- choix tactique ----------
  function entrees(b) {
    const v = b.cv,
      s = v.s,
      c = v.c,
      w = WEAPONS[b.w],
      dx = c ? s.x - b.p.x : 0,
      dz = c ? s.z - b.p.z : 0,
      d = c ? hyp(dx, dz) : 30,
      h = c ? habitudes(c.id) : null,
      n = N[v.n ?? 0];
    return [
      1,
      cl(d / 30, 0, 1.3),
      d < 4 ? 1 : 0,
      d >= 4 && d < 10 ? 1 : 0,
      d >= 10 && d < 20 ? 1 : 0,
      s?.voit ? 1 : 0,
      s ? Math.exp(-s.t / 2) : 0,
      b.hp / 100,
      b.hp < 40 ? 1 : 0,
      w.single ? (b.cd > 0 ? 0 : 1) : b.ammo[b.w] / w.mag,
      b.rel > 0 ? 1 : 0,
      s?.voit && s.rel ? 1 : 0,
      s?.voit && s.air ? 1 : 0,
      s?.voit && s.vise ? 1 : 0,
      c ? cl((s.y - b.p.y) / 4, -1.5, 1.5) : 0,
      v.frappe,
      b.adr >= C.costDive ? 1 : 0,
      n?.abri || 0,
      (n?.n.filter((q) => q[2]).length || 0) > 0 ? 1 : 0,
      w.id === 'pompe' ? 1 : 0,
      w.id === 'sniper' ? 1 : 0,
      w.id === 'fusil' ? 1 : 0,
      h ? cl(h.long / 6, 0, 1) * (h.plante > 0.5 ? 1 : 0.4) : 0,
      h ? h.saut : 0,
      b.duel == null && DIR.role.get(b.id)?.front === false ? 1 : 0,
      b.g ? 0 : 1,
    ];
  }
  // point de départ raisonnable ; ce que le réseau a appris s'y ajoute
  function base(b, f) {
    const v = b.cv,
      N_ = g.niveau(),
      vis = f[5],
      d = v.d,
      fig = N_.figures * v.car.fig,
      L = new Array(TACT.length).fill(-9);
    if (vis) {
      L[0] = 0.2 + (d > 14 ? 1 : -0.6) + (f[20] ? 0.8 : 0) - f[13] * 0.8;
      L[1] = 1.2;
      L[2] = 0.2 + fig * 0.4 - f[23] * 0;
      L[3] = fig > 0.2 ? 0.1 + fig * 0.5 + f[13] * 0.4 : -2;
      L[4] = fig > 0.2 ? -0.5 + f[13] * 0.6 + f[15] * 0.8 : -3;
      L[5] = fig > 0.3 ? -0.5 + fig * 0.6 + f[16] * 0.8 + f[13] * 0.5 + (d < 5 ? -0.5 : 0) : -4;
      L[6] = v.car.ap - 0.4 + (f[19] ? 1.6 : 0) + (f[11] ? 1.2 : 0) + (d < portee(b) + 2 ? -1.6 : cl((d - portee(b)) / 8, 0.2, 1.4)) + (1 - (v.s.hp ?? 100) / 100) * 0.8;
      L[7] = fig * 1.1 - 0.4 + f[18] * 0.4;
      L[8] = -1 + N_.sens * ((1 - f[7]) * 2.6 - 0.6) + f[10] * 1.6 + (f[9] < 0.1 && !f[10] ? 0.8 : 0);
      L[9] = -0.6 + f[24] * 1.2 * N_.sens + f[22] * 1.2 * N_.sens;
      L[10] = -0.9 + fig * 0.4 + (f[14] > 0.4 ? 0.6 : 0);
      L[11] = N_.sens > 0.7 ? -1.4 + f[22] : -6;
      L[12] = d < 2.4 ? 2.4 : d < 4.2 ? 0.4 + fig * 0.5 : -9;
    } else {
      L[6] = 0.9 + v.car.ap;
      L[9] = 0.4 + f[24] * 1.6 * N_.sens + f[22] * 1.5 * N_.sens;
      L[10] = -0.2 + fig * 0.4;
      L[11] = N_.sens > 0.7 && v.s && v.s.t < 4 ? 0.1 : -6;
      L[8] = -1.2 + N_.sens * (f[8] * 3.2 + f[10] * 0.8);
      L[7] = fig * 0.6 - 0.6;
    }
    return L;
  }
  const ZERO = new Array(NREG).fill(0),
    reg = (b) => b.poids || (g.niveau().sens >= 0.85 && POIDS.length === NREG ? POIDS : ZERO);
  function decide(b) {
    const v = b.cv,
      f = entrees(b),
      L = base(b, f),
      W = reg(b),
      M = L.map((q) => q > -8.5),
      o = f[5] ? (v.d < 10 ? 0 : 13) : 39;
    for (let i = 0; i < L.length; i++) L[i] += W[o + i] + (f[5] && f[8] ? W[26 + i] : 0);
    // répéter la même figure lasse : on varie
    for (const [k, t] of v.recent) if (g.temps() - t < 2.5 && k < 100) L[k] -= 0.9;
    const mx = Math.max(...L),
      E = L.map((q, i) => (M[i] ? Math.exp((q - mx) / 0.75) : 0)),
      S = E.reduce((a, q) => a + q, 0);
    let r = Math.random() * S,
      a = 0;
    for (let i = 0; i < E.length; i++) if ((r -= E[i]) <= 0) { a = i; break } // prettier-ignore
    X.note?.(b, a);
    v.tac = a;
    if ([2, 3, 4, 5, 7, 11].includes(a)) v.recent.set(a, g.temps());
    commence(b, a);
    v.tT *= Math.exp(W[68] * 0.3);
  }
  const chercheChemin = (b, note, max = 7) => {
    // meilleur point à portée selon `note(i, coût)`
    const v = b.cv;
    if (v.n < 0) return false;
    const autres = new Set(bots.filter((o) => o !== b && o.npc && !o.net && o.alive && o.cv?.but != null).map((o) => o.cv.but)),
      rec = new Set([...v.recent].filter(([k, t]) => typeof k === 'string' && g.temps() - t < 5).map((q) => q[0])),
      r = dijkstra(v.n, { gout: g.niveau().figures * v.car.fig, max, recent: rec });
    let best = -1,
      bs = -1e9;
    for (let i = 0; i < N.length; i++) {
      if (r.D[i] > max) continue;
      const q = note(i, r.D[i]) + Math.random() * 0.6 - (autres.has(i) ? 3 : 0);
      if (q > bs) ((bs = q), (best = i));
    }
    if (best < 0 || best === v.n) return false;
    v.ch = trajet(r, best);
    v.but = best;
    return true;
  };
  const voitDe = (n, s, h = 1.5) => los({ x: n.x, y: n.y + h, z: n.z }, { x: s.x, y: s.y + 1.4, z: s.z });
  function commence(b, a) {
    const v = b.cv,
      s = v.s,
      N_ = g.niveau();
    v.tT = rnd(0.35, 0.75);
    v.ch = [];
    v.but = null;
    v.coup = null;
    v.vite = false;
    v.att = 0;
    if (!s) {
      // personne : ronde vers le milieu
      if (chercheChemin(b, (i, c) => Math.random() * 6 - Math.abs(c - 3) * 0.4, 6)) v.tT = 4;
      return;
    }
    const d = v.d,
      aH = habitudes(v.c.id);
    if (a === 0) v.tT = rnd(0.5, 1.1);
    else if (a === 1) v.vite = d < 12;
    else if (a === 2) ((v.coup = 'saut'), (v.tT = 0.62));
    else if (a === 3) ((v.coup = 'glisse'), (v.tT = 0.8), (v.vite = true));
    else if (a === 4) ((v.coup = 'roule'), (v.tT = 0.46));
    else if (a === 5) ((v.coup = 'plonge'), (v.tT = 1.15));
    else if (a === 12) ((v.coup = 'crosse'), (v.tT = 0.7));
    else if (a === 6) {
      const D = s.voit ? portee(b) * 0.8 : Math.min(portee(b) * 0.6, 9);
      if (chercheChemin(b, (i, c) => { const n = N[i], q = hyp(n.x - s.x, n.z - s.z); return -Math.abs(q - D) * 1.1 - Math.abs(n.y - s.y) * 0.8 - c * 0.35; }, 8)) v.tT = s.voit ? 0.9 : 2.6; // prettier-ignore
      v.vite = true;
    } else if (a === 7) {
      // figure : la plus proche qui mène à un endroit d'où l'on voit la cible, de préférence de côté
      const o = Math.atan2(b.p.x - s.x, b.p.z - s.z);
      let best = null,
        bs = -1e9;
      if (v.n >= 0) {
        const r = dijkstra(v.n, { gout: 1, max: 1.1 });
        for (let i = 0; i < N.length; i++) {
          if (r.D[i] > 1.1) continue;
          for (const [j, c, e] of N[i].n) {
            if (!e || e.o.sobre) continue;
            const n = N[j],
              q = hyp(n.x - s.x, n.z - s.z),
              m = -r.D[i] * 2.2 - Math.abs(q - portee(b)) * 0.16 + Math.abs(wrap(Math.atan2(n.x - s.x, n.z - s.z) - o)) * 0.9 + (n.y > s.y + 1 ? 0.8 : 0) + (v.recent.get(e.m) > g.temps() - 9 ? -2.5 : 0) + (/corner|barre|wheel/.test(e.m) ? 1.6 : /wallrun/.test(e.m) ? 0.8 : e.m === 'dive' ? -1 : 0) + Math.random() * 1.6; // prettier-ignore
            if (m > bs) ((bs = m), (best = { i, j, e, r }));
          }
        }
      }
      if (best) {
        v.ch = [...trajet(best.r, best.i), { i: best.j, e: best.e }];
        v.but = best.j;
        v.tT = 3;
      } else {
        v.vite = d < 12;
        v.tac = 1;
      }
    } else if (a === 8 || a === 11) {
      // hors de vue, près de soi ; pour la feinte, là où la cible va sortir
      const ok = chercheChemin(b, (i, c) => {
        const n = N[i],
          q = hyp(n.x - s.x, n.z - s.z),
          cache = !voitDe(n, s, 1.4);
        return (cache ? 5 : -4) - c * 1.5 + n.abri * 1.2 - (q < 5 ? 3 : 0) - (a === 11 ? Math.abs(q - 9) * 0.25 : 0);
      }, 3.2); // prettier-ignore
      v.tT = ok ? (a === 8 ? rnd(2.2, 3.6) : rnd(1.8, 3)) : 0.5;
      v.vite = true;
      v.att = a === 11 ? rnd(0.7, 1.7) : rnd(0.8, 2.2) + (b.hp < 45 ? 1.8 : 0);
    } else if (a === 9) {
      // par le côté ou dans le dos ; s'il esquive toujours du même côté, c'est de ce côté qu'on l'attend
      const o = Math.atan2(b.p.x - s.x, b.p.z - s.z),
        pr = Math.abs(aH.cote) > 0.5 ? Math.sign(aH.cote) : v.sens;
      const ok = chercheChemin(b, (i, c) => {
        const n = N[i],
          q = hyp(n.x - s.x, n.z - s.z),
          an = wrap(Math.atan2(n.x - s.x, n.z - s.z) - o);
        return Math.min(1.9, Math.abs(an)) * 2.2 + (Math.sign(an) === pr ? 0.5 : 0) - Math.abs(q - portee(b)) * 0.3 - c * 0.3 + (voitDe(n, s) ? 1.4 : -1) + (n.y > s.y + 1.5 ? 0.5 : 0); // prettier-ignore
      }, 8);
      v.tT = ok ? 3.4 : 0.4;
      v.vite = true;
    } else if (a === 10) {
      const ok = chercheChemin(b, (i, c) => { const n = N[i], q = hyp(n.x - s.x, n.z - s.z); return (n.y - b.p.y) * 0.9 - c * 0.45 - Math.abs(q - portee(b)) * 0.12 + (voitDe(n, s) ? 1.6 : -1.5); }, 7); // prettier-ignore
      v.tT = ok ? 3.4 : 0.4;
      v.vite = true;
    }
    if (hasard(0.5)) v.sens *= -1;
  }

  // ---------- le corps ----------
  const cap = (x, z) => {
    const l = hyp(x, z) || 1;
    return { x: x / l, z: z / l };
  };
  // place libre devant, à hauteur de corps, et du sol sous les pieds
  const libre = (b, d, L = 1.1) => {
    const x = b.p.x + d.x * L,
      z = b.p.z + d.z * L;
    return free(x, b.p.y + 0.47, z, 1.2) && groundAt(x, z, b.p.y + 0.5) > b.p.y - 1.2 && z > TER.z1 + 0.4 && z < TER.z2 - 0.4;
  };
  function cote(b, k) {
    // de côté par rapport à la cible ; un peu vers elle ou en arrière pour tenir la distance voulue
    const v = b.cv,
      s = v.s,
      u = cap(s.x - b.p.x, s.z - b.p.z),
      w = WEAPONS[b.w],
      D = portee(b),
      q = cl((v.d - D) / 8, -0.55, 0.6);
    for (const e of [v.sens, -v.sens]) {
      const m = cap(-u.z * e + u.x * q, u.x * e + u.z * q);
      if (libre(b, m, k)) {
        v.sens = e;
        return m;
      }
    }
    const m = { x: -u.x, z: -u.z };
    return libre(b, m) ? m : null;
  }
  function figure(b, dt) {
    // rejoue une figure apprise : cap et touches selon l'horloge du geste
    const v = b.cv,
      { e } = v.e,
      E = v.e,
      K = b.cles,
      T = e.o.k; // [[début, fin, touche, valeur?], …] ; 'cap' : direction
    E.t += dt;
    let c = e.o.a;
    for (const [t0, a] of e.o.v || []) if (E.t >= t0) c = a;
    b.mv = { x: -Math.sin(c), z: -Math.cos(c) };
    K.ShiftLeft = true;
    for (const [t0, t1, k] of T) {
      const on = E.t >= t0 && E.t < t1;
      if (on && !E.on?.[k + t0]) ((E.on ||= {})[k + t0] = 1), b.tape.add(k);
      if (on || E.on?.[k + t0]) K[k] = on || T.some((q) => q !== T && q[2] === k && E.t >= q[0] && E.t < q[1]);
    }
    v.regard = e.o.r ? { yaw: c, pitch: 0.1, fige: true } : null;
    // rebord devant une cible : parfois il s'y accroche en visant, au lieu de monter à découvert
    if (E.acc == null && /mantle/.test(e.m)) E.acc = !!v.s?.voit && v.d > 6 && Math.abs(wrap(Math.atan2(b.p.x - v.s.x, b.p.z - v.s.z) - c)) < 0.8 && hasard(0.35 * g.niveau().figures);
    v.accro = !!E.acc;
    const ici = hyp(b.p.x - e.x2, b.p.z - e.z2) < 1.4 && Math.abs(b.p.y - e.y2) < 0.7;
    if ((ici && b.g && b.st === 'move' && E.t > 0.25) || E.t > e.T + 0.9 || (b.g && b.st === 'move' && E.t > (e.o.fin || e.T) + 0.12)) {
      for (const k of ['KeyE', 'KeyC', 'Space']) K[k] = false;
      v.e = null;
      v.accro = false;
      if (!ici) v.tT = 0; // raté : on repense
    }
  }
  /* Ce qu'un joueur ajoute sans y penser : s'élancer d'un muret, tourner dessus, saluer d'un salto, pousser sur un mur pour
     plonger, donner un coup de pied en l'air, rouler allongé, ralentir le temps au bon moment. */
  function fioritures(b, dt) {
    const v = b.cv,
      s = v.s,
      fig = g.niveau().figures * v.car.fig,
      F_ = v.fio || (v.fio = { st: '', de: 0, t: 0 }),
      vu = !!s?.voit;
    if (b.st !== F_.st) ((F_.st = b.st), (F_.de = Math.random()), (F_.fait = false));
    F_.t -= dt;
    if (fig < 0.3 || v.e?.e.o.sobre === 0) return;
    const une = (k, t = 0) => !F_.fait && b.t > t && ((F_.fait = true), b.tape.add(k));
    if (b.st === 'vault' && !v.e) F_.de < 0.22 * fig ? une('KeyE', 0.05) : F_.de < 0.4 * fig && une('KeyC', 0.05);
    else if (b.st === 'move' && !b.g) {
      const h = b.p.y - groundAt(b.p.x, b.p.z, b.p.y),
        air = (b.v.y + Math.sqrt(Math.max(0, b.v.y * b.v.y + 40 * h))) / 20;
      if (vu && v.d < 2.3 && b.melCd <= 0 && Math.abs(s.y - b.p.y) < 1.4) b.tape.add('KeyX');
      else if (!v.e && !vu && air > 0.62 && F_.de < 0.14 * fig) une('KeyV');
      // ta combinaison : mur, saut, plongeon, coup à la lunette
      else if (!v.e && vu && b.styleN === 'walljump' && b.adr >= 0 && F_.de < 0.75 * fig) une('Space', 0.12);
      else if (!v.e && !vu && v.ch.length && h > 0.6 && F_.de > 1 - 0.1 * fig) ((K_(b).KeyC = true), une('KeyC'));
    } else if (b.st === 'wallrun' && !v.e && vu) F_.de < 0.55 * fig ? une('KeyE', 0.28) : une('Space', 0.3);
    else if (b.st === 'land' && b.cles.Space && vu && F_.de < 0.5 * fig) une(hasard(0.5) ? 'KeyA' : 'KeyD', 0.1);
    if (vu && b.bt <= 0 && !b.caught && C.btOn && (g.ralenti?.() ?? 1) && b.adr >= C.costManual && b.adr > 74 && F_.t <= 0 && (b.hp < 55 || !b.g) && hasard(dt * 1.5 * fig)) ((F_.t = 9), b.tape.add('KeyF'));
    if (b.bt > 0 && !vu && s && s.t > 1.2) b.tape.add('KeyF'); // ralenti inutile : il le coupe
  }
  const K_ = (b) => b.cles;
  function bouge(b, dt) {
    const v = b.cv,
      K = b.cles,
      s = v.s,
      w = WEAPONS[b.w];
    v.regard = null;
    fioritures(b, dt);
    if (b.st === 'hang') {
      // suspendu au rebord : il se hisse pour tirer au pistolet, puis monte ou se laisse tomber
      v.susp = (v.susp ?? rnd(0.9, 2)) - dt;
      v.e = null;
      v.ch = [];
      b.mv = { x: -b.wn.x, z: -b.wn.z };
      K.ShiftLeft = false;
      if (v.susp <= 0 || !s || s.t > 1.2) ((v.susp = null), b.tape.add(b.hp < 35 ? 'KeyC' : 'KeyE'), (v.tT = 0));
      return;
    }
    if (v.e) return figure(b, dt);
    K.KeyE = K.Space = K.ShiftLeft = false;
    b.mv = null;
    const sol = b.g && b.st === 'move';
    if (v.ch.length) {
      const q = v.ch[0],
        n = q.e ? N[v.der ?? v.n] : N[q.i];
      if (q.e) {
        // élan : se placer au départ de la figure, puis lancer
        const x = q.e.x - b.p.x,
          z = q.e.z - b.p.z,
          l = hyp(x, z);
        if (l < 0.42 && sol && Math.abs(b.p.y - q.e.y) < 0.4) {
          v.ch.shift();
          v.e = { e: q.e, t: 0 };
          v.recent.set(q.e.m, g.temps());
          v.recent.set(7, g.temps());
          return figure(b, dt);
        }
        b.mv = cap(x, z);
        K.ShiftLeft = l > 1.4;
        if (l < 0.8) b.mv = { x: b.mv.x * 0.6, z: b.mv.z * 0.6 };
      } else {
        // on vise le point le plus loin atteignable en ligne droite
        let k = 0;
        while (k + 1 < v.ch.length && k < 4 && !v.ch[k + 1].e && !v.ch[k].e) {
          const m = N[v.ch[k + 1].i];
          if (Math.abs(m.y - b.p.y) > 0.4 || !marche({ x: b.p.x, y: b.p.y, z: b.p.z }, m)) break;
          k++;
        }
        for (; k > 0; k--) ((v.der = v.ch[0].i), v.ch.shift());
        const m = N[v.ch[0].i],
          x = m.x - b.p.x,
          z = m.z - b.p.z,
          l = hyp(x, z);
        if (l < 0.55 && Math.abs(m.y - b.p.y) < 1) ((v.der = v.ch[0].i), v.ch.shift());
        else {
          b.mv = cap(x, z);
          K.ShiftLeft = !b.m2;
          // grande descente : roulade à la réception
          if (!b.g && b.v.y < -7.5 && g.niveau().figures > 0.3 && b.p.y - groundAt(b.p.x, b.p.z, b.p.y) < 1.6) b.tape.add('KeyV');
          // longue ligne droite : saut glissé, plus rapide que le sprint ; sous le feu, plongeon en chaîne
          const f_ = g.niveau().figures * v.car.fig;
          if (f_ > 0.3) {
            if (b.st === 'slide' && v.hop) (b.tape.add('KeyE'), (v.hop = false));
            else if (sol && v.ch.length > 3 && hyp(b.v.x, b.v.z) > 7.6 && (v.hopT = (v.hopT || 0) - dt) <= 0) {
              const u = cap(b.v.x, b.v.z);
              if (u.x * b.mv.x + u.z * b.mv.z > 0.96 && marche(b.p, { x: b.p.x + u.x * 7.5, y: b.p.y, z: b.p.z + u.z * 7.5 })) {
                if (hasard(0.75 * f_)) (v.s?.vise && hasard(0.5) ? b.tape.add('Space') : (b.tape.add('KeyC'), (v.hop = true)));
                else v.hopT = 0.7;
              } else v.hopT = 0.15;
            }
          }
        }
      }
      // coincé : sauter, puis repenser
      const vit = hyp(b.p.x - (v.px ?? 0), b.p.z - (v.pz ?? 0)) / Math.max(dt, 1e-3);
      v.bloc = vit < 1 && b.mv ? v.bloc + dt : Math.max(0, v.bloc - dt * 2);
      if (v.bloc > 0.35 && v.bloc < 0.45) b.tape.add('KeyE');
      if (v.bloc > 0.9) ((v.ch = []), (v.tT = 0), (v.bloc = 0));
    } else if (v.att > 0) {
      // à l'abri : accroupi, il recharge, se soigne, puis ressort
      v.att -= dt;
      if (sol && !b.crouch && w && N[v.n]?.abri > 0.2) b.tape.add('KeyC');
      if (s?.voit) v.att = 0;
      if (v.att <= 0) v.tT = 0;
    } else if (s) {
      if (b.crouch && sol && !(v.tac === 0 && v.d > 16)) b.tape.add('KeyC');
      const m = cote(b, v.coup ? 1.7 : 0.9);
      if (v.coup && sol) {
        const u = cap(s.x - b.p.x, s.z - b.p.z);
        if (v.coup === 'saut' && m) (b.tape.add('KeyE'), (v.sm = m), (v.coup = 'vol'));
        else if (v.coup === 'glisse' && m) {
          K.ShiftLeft = true;
          b.mv = m;
          if (hyp(b.v.x, b.v.z) > 6.2) (b.tape.add('KeyC'), (v.coup = 'vol'), (v.sm = m));
          return;
        } else if (v.coup === 'roule' && m) (b.tape.add('KeyV'), (v.sm = m), (v.coup = 'vol'));
        else if (v.coup === 'plonge') {
          let p = m || { x: -u.x, z: -u.z };
          // un mur juste à côté : plonger dedans fait rebondir haut, dans l'autre sens
          for (const e of [1, -1]) {
            const q = { x: -u.z * e, z: u.x * e };
            if (g.wallAt(b.p, q.x, q.z, 0.5) && hasard(0.5)) p = q;
          }
          v.sm = p;
          b.tape.add('Space');
          K.Space = hasard(0.35);
          v.solT = K.Space ? rnd(0.3, 0.9) : 0;
          v.coup = 'vol';
        } else if (v.coup === 'crosse') {
          b.mv = u;
          K.ShiftLeft = true;
          if (v.d < 1.35 + hyp(b.v.x, b.v.z) * 0.16 && b.melCd <= 0) (b.tape.add('KeyX'), (v.coup = 'vol'), (v.sm = u));
          return;
        }
      }
      if (v.coup === 'vol') {
        b.mv = v.sm;
        K.ShiftLeft = !b.m2;
        if (b.st === 'land' && (v.solT -= dt) > 0) K.Space = true;
        if (b.st === 'dive' && v.solT > 0) K.Space = true;
        return;
      }
      // pas de côté : on change de sens à un rythme irrégulier
      if ((v.sT -= dt) <= 0) {
        v.sT = rnd(0.28, 0.95);
        if (hasard(0.75)) v.sens *= -1;
      }
      b.mv = v.tac === 0 && v.d > 18 && hasard(0.5) ? (v.mv0 ?? null) : m;
      v.mv0 = m;
      K.ShiftLeft = v.vite && !b.m2 && v.d > 3;
      // un sauteur : on ne le suit pas en l'air, on tire à la réception (voir croit) ; un planté : on garde la tête
      if (v.tac === 1 && sol && g.niveau().figures > 0.5 && hasard(dt * 0.35)) b.tape.add('KeyE');
    }
    v.px = b.p.x;
    v.pz = b.p.z;
  }

  X.pense = (b, dt) => {
    const t = g.temps();
    dtC = dt;
    if (t !== vuT) {
      const q = vuT < 0 ? 0.016 : Math.min(0.1, t - vuT);
      vuT = t;
      pas++;
      LP = (X.proies || g.proies)();
      directeur(t, LP, q);
    }
    if (!b.cv) X.reveil(b);
    const v = b.cv;
    if (b.g || v.n == null) {
      const k = proche(b.p, 1);
      if (k >= 0) v.n = k;
      else v.n ??= 0;
    }
    v.frappe *= Math.exp(-dt / 0.6);
    style(b, dt);
    regarde(b, dt);
    const s = v.s;
    v.tT -= dt;
    const vu0 = v.vu0;
    v.vu0 = !!s?.voit;
    if (!v.e && ['move', 'getup'].includes(b.st) && (v.tT <= 0 || (v.vu0 && !vu0 && ![8, 11, 7].includes(v.tac)))) decide(b);
    // le directeur : personne en vue depuis longtemps, il indique le secteur (à quelques mètres près)
    if (s && !s.voit && s.t > 3.5 && v.c) {
      const e = 5 - 2 * g.niveau().sens;
      s.x = v.c.p.x + rnd(-e, e);
      s.y = v.c.p.y;
      s.z = v.c.p.z + rnd(-e, e);
      s.t = 2;
      s.ent = 1;
    }
    bouge(b, dt);
    // regard : la cible ; sinon l'endroit où elle devrait réapparaître ; sinon le chemin
    let aim = false;
    if (v.regard) vise(b, dt, { ...v.regard, libre: true }, 0.12, null);
    else if (s?.voit || (s && s.t < 0.5 && s.h.length)) {
      const p = croit(b, v.c, s);
      aim = true;
      vise(b, dt, s.voit ? p : { x: s.x, y: s.y + 1.25, z: s.z }, Math.max(0.01, 0.2 / Math.max(1.5, p?.d || 9)), WEAPONS[b.w]);
    } else if (s && s.t < 6 && v.d < 26) {
      v.veT = (v.veT || 0) - dt;
      if (v.veT <= 0) ((v.veT = rnd(0.5, 1.4)), (v.vex = rnd(-1, 1) * 1.6), (v.vez = rnd(-1, 1) * 1.6));
      vise(b, dt, { x: s.x + v.vex, y: s.y + 1.3, z: s.z + v.vez, libre: true }, 0.1, null);
    } else if (b.mv) vise(b, dt, { yaw: Math.atan2(-b.mv.x, -b.mv.z), pitch: -0.02, libre: true }, 0.2, null);
    if (s) choisitArme(b, v.d, s.voit);
    tire(b, dt, v.d ?? 20, aim);
    // tenir l'arme prête quand on l'attend
    if (s && s.t < 3 && !v.vite) b.combat = Math.max(b.combat, 0.3);
  };
  return X;
}
