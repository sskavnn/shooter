/* L'arme longue vide qu'on lance. Le lanceur juge le choc ; les autres rejouent le même vol, avec le même calcul (celui de la mallette).
   Elle reste ensuite au sol : seul son propriétaire peut la ramasser, sinon elle revient avec lui au retour en jeu. */
import * as THREE from 'three';
import { vol } from './mallette.js';
import { makeGun } from './guns.js';
import { WEAPONS, LANCER } from './config.js';
const num = (v, l) => (Number.isFinite(v) ? Math.max(-l, Math.min(l, v)) : 0);
/* De quoi arriver là où l'on vise : la vitesse est fixe, la courbe compense la chute. Trop loin, elle tombe avant. */
export function elan(o, pt) {
  const x = pt.x - o.x,
    y = pt.y - o.y,
    z = pt.z - o.z,
    l = Math.hypot(x, y, z) || 1,
    k = LANCER.vitesse / l;
  return { x: x * k, y: y * k + 10 * Math.min(LANCER.volMax, l / LANCER.vitesse), z: z * k }; // 10 : la moitié de la gravité du vol (mallette.js)
}
// o : départ, v : vitesse. Rend l'état du vol.
export const part = (o, v) => ({
  e: 2,
  k: 0,
  t: 0,
  p: { x: o.x, y: o.y, z: o.z },
  v: { x: v.x, y: v.y, z: v.z },
  sol: false, // a déjà touché quelque chose : elle ne blesse plus
});
export function avance(m, dt) {
  if (m.e !== 2) return void (m.t += dt);
  const { x, y, z } = m.v;
  vol(m, dt);
  if (m.e === 3 || Math.abs(m.v.x - x) + Math.abs(m.v.z - z) > 0.01 || m.v.y > y) m.sol = true;
}
export const lu = (a) => [{ x: num(a[0], 90), y: num(a[1], 60), z: num(a[2], 90) }, { x: num(a[3], 30), y: num(a[4], 30), z: num(a[5], 30) }];

export function createLancer(scene) {
  const L = new Map(), // propriétaire:arme -> { m, g }
    q = new THREE.Vector3();
  const ote = (k) => {
    const o = L.get(k);
    if (!o) return;
    scene.remove(o.g); // géométries et matières partagées avec les autres armes : rien à libérer
    L.delete(k);
  };
  return {
    L,
    lance(qui, w, o, v, fin, mod, lacet) {
      const k = qui + ':' + w,
        g = makeGun(WEAPONS[w].id, fin, false, mod);
      ote(k);
      g.rotation.set(0, lacet, 0);
      scene.add(g);
      const u = { qui, w, m: part(o, v), g, lacet, tour: 0, choc: null };
      g.position.set(o.x, o.y, o.z);
      L.set(k, u);
      return u;
    },
    ote,
    // retire ce que « garde » refuse
    trie(garde) {
      for (const [k, o] of L) if (!garde(o)) ote(k);
    },
    vide() {
      for (const k of [...L.keys()]) ote(k);
    },
    // enVol(o, avant) : appelé à chaque petit pas de vol, pour chercher un choc
    pas(dt, enVol) {
      for (const o of L.values()) {
        const n = o.m.e === 2 ? Math.max(1, Math.ceil(dt / 0.012)) : 1;
        for (let i = 0; i < n; i++) {
          const libre = !o.m.sol;
          avance(o.m, dt / n);
          if (libre && !o.choc) enVol(o);
        }
        const { p, e } = o.m;
        o.g.position.copy(q.set(p.x, p.y, p.z));
        if (e === 2) o.g.rotation.set((o.tour += dt * (o.m.sol ? 7 : 15)), o.lacet, 0);
        else {
          // posée à plat sur le côté
          o.g.rotation.set(0, o.lacet, Math.PI / 2);
          o.g.position.y = p.y - 0.13;
        }
      }
    },
  };
}
