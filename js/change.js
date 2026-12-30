/* Changement d'arme vu à la première personne. poseMan donne la pose d'arrivée ; ici, on part toujours de ce que l'œil voyait à l'image
   d'avant, pour qu'aucune arme ni aucune main n'apparaisse ou ne disparaisse d'un coup.
   Trois cas, selon ce que devient l'arme longue :
     - vers le pistolet : elle passe dans la main gauche, la droite descend chercher le pistolet ;
     - du pistolet vers elle : la gauche la ramène devant, la droite range le pistolet puis revient sur la poignée ;
     - les autres : l'arme rangée sort par le bas de l'image avec les mains qui la tiennent, la nouvelle arrive ensuite.
   Tout est retenu dans le repère de l'œil (x à droite, y en haut, z derrière) : tourner la tête pendant le geste ne le déforme pas. */
import * as THREE from 'three';
import { handQ, sm } from './man.js';
import { lie } from './liant.js';
import { makeGun } from './guns.js';
import { prises } from './prises.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  eul = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)),
  pose = (p, q) => ({ p: p.clone(), q: q.clone() }),
  fois = (a, b) => ({ p: b.p.clone().applyQuaternion(a.q).add(a.p), q: a.q.clone().multiply(b.q) }),
  inv = (a) => {
    const q = a.q.clone().invert();
    return { p: a.p.clone().negate().applyQuaternion(q), q };
  },
  entre = (a, b, k) => ({ p: a.p.clone().lerp(b.p, k), q: a.q.clone().slerp(b.q, k) }),
  pris = (cle, S) => {
    const r = prises(cle)[S];
    return r && { p: r.p.clone(), q: handQ(S, r.y, r.n, new THREE.Quaternion(), new THREE.Quaternion()) };
  };
// où vont l'arme et la main qui sortent de l'image
const SORTIE = { R: { p: V(0.25, -0.6, -0.2), q: eul(-0.75, 0.2, -0.3) }, L: { p: V(-0.3, -0.66, -0.2), q: eul(-0.6, -0.2, 0.3) } },
  MAIN = { R: { p: V(0.26, -0.6, -0.16), q: eul(-1, 0.2, 0) }, L: { p: V(-0.26, -0.6, -0.16), q: eul(-1, -0.2, 0) } };

/* Avant poseMan. f : l'état de la vue ; T : temps de sortie de l'arme. Rend le changement en cours, ou null. */
export function changeDebut(f, m, T, dt) {
  const a = f.vu;
  if (a && (a.wid !== m.wid || a.lame !== !!m.lame)) {
    const cas = m.short && !m.lame && a.main && a.main !== m.wid && a.main === m.lw && !a.lame ? 'garde' : !m.short && a.gauche === m.wid ? 'prend' : 'range',
      t1 = (cas === 'range' ? 0.31 : 0.38) * T;
    f.tr = { t: 0, T, t1, ta: cas === 'range' ? 0.17 * T : t1, t2: Math.max(T * 1.06, t1 + 0.14), cas, a, tient: cas === 'garde' ? a.main : cas === 'prend' ? m.wid : null, s1: null, s2: null };
  }
  const c = f.tr;
  if (!c) return null;
  c.t += dt;
  if (c.t > c.T + 0.22) return (f.tr = null);
  // part de la nouvelle arme encore hors de l'image ; elle monte pendant que la main finit de ranger l'autre
  c.e = c.cas === 'prend' ? 0 : (1 - Math.max(0, Math.min(1, (c.t - c.ta) / (c.t2 - c.ta)))) ** 2.2; // entre vite, arrive en douceur
  return c;
}
// la copie de la lame, une par modèle et par finition ; géométries et matières sont partagées
function fantome(f, m, { wid, dl }) {
  const k = dl.join();
  f.fan ||= {};
  if (!f.fan[k]) {
    f.fan[k] = makeGun(wid, dl[0], false, 4 + dl[1]);
    f.fan[k].visible = false;
    m.root.add(f.fan[k]);
  }
  return f.fan[k];
}
/* Après poseMan : remet armes et mains sur leur trajet, puis retient ce que l'œil voit. */
export function changePose(f, m, dt) {
  const s = f.s,
    B = m.b;
  for (const k in f.fan) f.fan[k].visible = false;
  if (!s) return void ((f.vu = null), (f.tr = null), (f.li = null));
  const E = { p: s.eye, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(s.r, s.up, s.d0.clone().negate())) },
    iE = inv(E),
    lit = (o) => fois(iE, pose(o.position, o.quaternion)),
    met = (o, x) => {
      const w = fois(E, x);
      o.position.copy(w.p);
      o.quaternion.copy(w.q);
    },
    c = f.tr;
  if (c) {
    const { t, T, t1, ta, t2, a } = c,
      fin = sm((t - T) / 0.2),
      part = Math.min(1, t / t1) ** 1.5,
      nR = lit(B.haR),
      nL = lit(B.haL),
      M = {};
    for (const id in a.guns) {
      if (id === c.tient || id === m.wid || !m.guns[id] || (a.lame && id === a.wid)) continue; // la lame est la même pièce que le pistolet, déjà redevenue lui
      // l'arme qu'on range : elle sort par le bas, dans la main qui la tenait
      const S = id === a.main ? 'R' : 'L',
        d = a.guns[id],
        x = entre(d, { p: SORTIE[S].p, q: SORTIE[S].q.clone().multiply(d.q) }, part);
      m.guns[id][0].visible = t < t1;
      if (t < t1) met(m.guns[id][0], x);
      if (S === 'R') M.R = fois(x, fois(inv(d), a.R));
      if (S === 'L' || (a.deux && !M.L)) M.L = fois(x, fois(inv(d), a.L));
    }
    if (a.lame && a.dl && !m.lame && t < t1) {
      // la lame et le pistolet sont la même pièce : c'est une copie qui descend dans la main, pendant que la vraie redevient pistolet
      const d = a.guns[a.wid],
        g = fantome(f, m, a),
        x = entre(d, { p: SORTIE.R.p, q: SORTIE.R.q.clone().multiply(d.q) }, part);
      g.visible = true;
      met(g, x);
      M.R = fois(x, fois(inv(d), a.R));
    }
    let gauche = null;
    if (c.tient) {
      const g = m.guns[c.tient][0],
        cle = g.userData.cle,
        but = lit(g),
        pl = pris(cle, 'L');
      if (c.cas === 'garde' && m.sw) but.p = fois(iE, { p: s.lh.clone().addScaledVector(s.d0, 0.1), q: E.q }).p.sub(pl.p.clone().applyQuaternion(but.q));
      // deux filtres à la suite : départ et arrivée en douceur, même si la cible saute
      c.s1 ||= a.guns[c.tient];
      c.s2 ||= a.guns[c.tient];
      const k = 1 - Math.exp(-(c.cas === 'garde' ? 21 : 24) * dt);
      c.s1 = entre(c.s1, but, k);
      c.s2 = entre(c.s2, c.s1, k);
      const x = entre(c.s2, but, fin);
      x.p.y -= 0.035 * Math.sin(Math.PI * Math.min(1, t / 0.34)); // le poids la fait plonger au milieu du trajet
      x.q.premultiply(eul(0, 0, (c.cas === 'garde' ? 0.22 : -0.16) * Math.sin(Math.PI * Math.min(1, t / 0.34))));
      met(g, x);
      g.visible = true;
      gauche = entre(entre(a.L, fois(x, pl), sm(t / 0.09)), nL, fin);
      if (c.cas === 'prend') {
        const pr = fois(x, pris(cle, 'R'));
        M.R = t < t1 ? M.R || entre(a.R, MAIN.R, part) : entre(entre(MAIN.R, pr, sm((t - t1) / (t2 - t1))), nR, fin);
      }
    }
    if (c.cas !== 'prend') m.gun[0].visible = t >= ta || !!m.lame;
    // la droite : avec ce qu'elle range, ou seule vers la hanche ; ensuite elle suit déjà la nouvelle arme
    if (c.cas === 'prend' || (t < t1 && (M.R || !m.lame))) met(B.haR, M.R || entre(a.R, MAIN.R, part));
    if (gauche) met(B.haL, gauche);
    else if (t < t1 && M.L) met(B.haL, M.L);
    else met(B.haL, M.L ? entre(M.L, nL, sm((t - t1) / 0.16)) : entre(a.L, nL, sm(t / 0.2)));
  }
  lie((f.li ||= {}), E, Object.keys(m.guns).filter((id) => m.guns[id][0].visible).map((id) => [id, m.guns[id][0]]), { R: B.haR, L: B.haL }, dt);
  const guns = {};
  let gch = null;
  for (const id in m.guns)
    if (m.guns[id][0].visible) {
      guns[id] = lit(m.guns[id][0]);
      if (id !== m.wid && !m.lame) gch = id;
    }
  if (m.lame) fantome(f, m, { wid: m.wid, dl: [m.lameF || 0, m.lameN || 0] }); // prête d'avance : rien à fabriquer au moment du geste
  f.vu = { dl: m.lame && [m.lameF || 0, m.lameN || 0], wid: m.wid, lame: !!m.lame, main: m.lame ? null : m.wid, gauche: gch, deux: !m.short, guns, R: lit(B.haR), L: lit(B.haL) };
}
/* Le poids de l'arme : un ressort par axe, moins vif quand elle est lourde. Il retarde sur le regard et sur les pas, et dépasse un peu
   à l'arrêt. w : vivacité ; z : amortissement ; k : ampleur. */
export const POIDS_FP = {
  pistolet: { w: 17, z: 0.6, k: 0.8 },
  fusil: { w: 14, z: 0.54, k: 1 },
  pompe: { w: 12.5, z: 0.54, k: 1.1 },
  sniper: { w: 11.5, z: 0.52, k: 1.25 },
  gauche: { w: 11, z: 0.5, k: 0.9 },
};
const AX = ['x', 'y', 'z', 'l', 'h', 'r']; // place (droite, haut, avant), puis lacet, hauteur du canon, roulis
export function ressort(o, but, { w, z }, dt) {
  const n = Math.max(1, Math.ceil(dt * 240)),
    h = Math.min(dt, 0.1) / n;
  for (const a of AX) {
    const q = (o[a] ||= { x: 0, v: 0 });
    for (let i = 0; i < n; i++) {
      q.v += (w * w * (but[a] - q.x) - 2 * z * w * q.v) * h;
      q.x += q.v * h;
    }
  }
  return o;
}
