/* Filet contre les sauts d'image, pour les mains et les armes. Un geste interrompu (roulade pendant une recharge, arme changée pendant
   une inspection, main retirée d'un mur) donne d'une image à l'autre une pose très différente : ici, l'écart est gardé puis fondu en
   un peu plus d'un dixième de seconde. Une pose qui avance normalement, même vite, n'est pas touchée.
   Les poses sont données dans un repère qui suit le corps : le buste vu de dehors, l'œil à la première personne. */
import * as THREE from 'three';
const Q = THREE.Quaternion,
  V3 = THREE.Vector3,
  _d = new Q(),
  _i = new Q(),
  _v = new V3(),
  UN = new Q(),
  cl = (x) => Math.max(0, Math.min(1, x)),
  sm = (t) => ((t = cl(t)), t * t * (3 - 2 * t)),
  VITE = 34; // vivacité du fondu (1/s)
/* k : la pièce suivie ; T : sa pose voulue { p, q }, corrigée sur place. */
function suit(S, k, T, dt) {
  let o = S.L[k];
  if (!o || o.n !== S.n - 1) o = S.L[k] = { r: { p: T.p.clone(), q: T.q.clone() }, o: { p: T.p.clone(), q: T.q.clone() }, v: 0, w: 0, x: new V3(), y: new Q(), t: 9 };
  o.n = S.n;
  const pas = o.r.p.distanceTo(T.p),
    an = o.r.q.angleTo(T.q);
  // un saut : bien plus loin que ce qu'un geste parcourt en une image, et sans rapport avec la vitesse d'avant
  if ((pas > 0.03 + 5 * dt && pas > 2.5 * o.v * dt) || (an > 0.15 + 12 * dt && an > 2.5 * o.w * dt)) {
    o.x.copy(o.o.p).sub(T.p);
    o.y.copy(o.o.q).multiply(_i.copy(T.q).invert());
    o.t = 0;
  } else if (dt > 0) {
    const f = Math.exp(-10 * dt);
    o.v = Math.max(pas / dt, o.v * f);
    o.w = Math.max(an / dt, o.w * f);
  }
  o.r.p.copy(T.p);
  o.r.q.copy(T.q);
  if (o.t < 0.4) {
    o.t += dt;
    const e = (1 + VITE * o.t) * Math.exp(-VITE * o.t);
    T.p.addScaledVector(o.x, e);
    T.q.premultiply(_d.copy(UN).slerp(o.y, e));
  }
  o.o.p.copy(T.p);
  o.o.q.copy(T.q);
}
/* F : le repère { p, q } ; armes : [nom, objet], celles qu'on voit ; mains : { R, L }. S : l'état, gardé d'une image à l'autre.
   Une main posée sur une arme suit d'abord la correction de cette arme : elle ne quitte pas sa prise. */
export function lie(S, F, armes, mains, dt) {
  S.L ||= {};
  S.n = (S.n || 0) + 1;
  if (S.c && S.c.distanceTo(F.p) > 1.2) S.n++; // téléporté : on repart de la pose voulue
  (S.c ||= new V3()).copy(F.p);
  const iq = F.q.clone().invert(),
    lit = (o) => ({ p: o.position.clone().sub(F.p).applyQuaternion(iq), q: iq.clone().multiply(o.quaternion) }),
    met = (o, T) => {
      o.position.copy(T.p).applyQuaternion(F.q).add(F.p);
      o.quaternion.copy(F.q).multiply(T.q);
    },
    corr = [];
  for (const [id, g] of armes) {
    const T = lit(g),
      r = { p: T.p.clone(), q: T.q.clone() };
    suit(S, id, T, dt);
    if (S.L[id].t < 0.4) (met(g, T), corr.push([g, r, T]));
  }
  for (const k in mains) {
    const T = lit(mains[k]);
    let bouge = false;
    for (const [g, r, t] of corr) {
      const l = _v.copy(T.p).sub(r.p).applyQuaternion(_i.copy(r.q).invert()),
        z = Math.max(0, l.z - 0.1, 0.75 * g.userData.muzzle - l.z),
        a = 1 - sm((Math.hypot(l.x, l.y + 0.03, z) - 0.1) / 0.12); // à portée de la prise
      if (a < 0.01) continue;
      const D = t.q.clone().multiply(_i),
        p = l.applyQuaternion(t.q).add(t.p);
      T.p.lerp(p, a);
      T.q.slerp(D.multiply(T.q), a);
      bouge = true;
    }
    suit(S, k, T, dt);
    if (bouge || S.L[k].t < 0.4) met(mains[k], T);
  }
}
