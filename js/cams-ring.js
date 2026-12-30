/* Les caméras virtuelles du ring : pendant un duel, ceux qui attendent au hub regardent le combat sous plusieurs angles.
   Le personnage reste où il est, bouger rend la vue normale. game.js donne les deux duellistes, le terrain et la souris. */
import * as THREE from 'three';
import { ray } from './level.js';
import { BULLE } from './bulle.js';
export const VUES_RING = ['Réalisateur', 'Tour', 'Bord', 'Plongée', 'Dessous', 'Épaule', 'Épaule'];
const REGIE = [5, 2, 6, 1], // les plans que le réalisateur enchaîne
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function createCams(cam) {
  const S = { i: -1, plan: 1, t: 0, a: 0.8, vu: -1, pos: V(), but: V(), yaw: 0, pitch: 0, morts: '', k: 0 };
  // un plan : où se met la caméra, ce qu'elle regarde, et le haut de l'image
  const plan = (n, D, T, dt, coupe) => {
    const [A, B] = D,
      y = BULLE.y,
      mx = (A.p.x + B.p.x) / 2,
      mz = (A.p.z + B.p.z) / 2,
      o = { pos: V(), but: V(mx, y + 1, mz), haut: V(0, 1, 0), fov: 58, vite: 5 };
    if (n === 1) {
      S.a += dt * 0.16;
      o.pos.set(Math.cos(S.a) * T.hx * 1.12, y + 6, Math.sin(S.a) * T.hz * 1.12);
    } else if (n === 2) o.pos.set(T.hx * 0.96, y + 6, mz * 0.35);
    else if (n === 3 || n === 4) {
      // la longueur du terrain dans la largeur de l'image
      const h = 1.05 * Math.max(T.hz / cam.aspect, T.hx);
      o.haut.set(1, 0, 0);
      if (n === 3) ((o.pos.set(0, y + h / Math.tan((29 * Math.PI) / 180), 0)), o.but.set(0, y, 0));
      else {
        o.pos.set(mx * 0.5, 1.9, mz * 0.5);
        o.but.set(mx * 0.7, y, mz * 0.7);
        o.fov = 74;
      }
    } else {
      const F = D[n - 5],
        cible = F.yaw,
        k = coupe ? 1 : 1 - Math.exp(-12 * dt);
      S.yaw += wrap(cible - S.yaw) * k;
      S.pitch += ((F.pitch || 0) - S.pitch) * k;
      const d = V(-Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), -Math.cos(S.yaw) * Math.cos(S.pitch)),
        r = V(Math.cos(S.yaw), 0, -Math.sin(S.yaw)),
        piv = V(F.p.x, F.p.y + Math.max(0.9, (F.h || 1.8) - 0.1), F.p.z);
      const lat = Math.max(0, Math.min(0.6, ray(piv, r, 0.85).t - 0.25));
      piv.addScaledVector(r, lat);
      const back = d.clone().negate(),
        l = Math.max(0.3, Math.min(2.9, ray(piv, back, 3.2).t - 0.25));
      o.pos.copy(piv).addScaledVector(back, l);
      o.but.copy(piv).addScaledVector(d, 12);
      o.fov = 70;
      o.vite = 0; // déjà adoucie
    }
    return o;
  };
  return {
    get i() {
      return S.i;
    },
    get plan() {
      return S.i === 0 ? S.plan : S.i;
    },
    va(k) {
      S.i = k < 0 ? -1 : k % VUES_RING.length;
      S.vu = -1;
      S.t = 0;
      S.k = 0;
      S.plan = REGIE[0];
    },
    suivante(s = 1) {
      this.va((S.i + s + VUES_RING.length) % VUES_RING.length);
    },
    nom(noms) {
      const n = S.i;
      return VUES_RING[n] + (n > 4 ? ' de ' + noms[n - 5] : '');
    },
    // D : les deux duellistes [{ p, h, yaw, pitch, alive }]
    rend(dt, D, T) {
      if (!S.i) {
        /* Le réalisateur change de plan toutes les cinq secondes. Quand l'un tombe, il montre l'ensemble ; de près, il évite l'épaule. */
        const morts = D.map((b) => +!b.alive).join(''),
          pres = (D[0].p.x - D[1].p.x) ** 2 + (D[0].p.z - D[1].p.z) ** 2 < 16;
        S.t += dt;
        if (morts !== S.morts && morts !== '00') ((S.plan = 2), (S.t = 1.5));
        else if (S.t > 5) {
          S.t = 0;
          S.plan = REGIE[(S.k = (S.k + 1) % REGIE.length)];
          if (pres && S.plan > 4) S.plan = 2;
        }
        S.morts = morts;
      }
      const n = S.i || S.plan,
        coupe = n !== S.vu,
        o = plan(n, D, T, dt, coupe),
        k = coupe || !o.vite ? 1 : 1 - Math.exp(-o.vite * dt);
      S.vu = n;
      S.pos.lerp(o.pos, k);
      S.but.lerp(o.but, k);
      cam.up.copy(o.haut);
      cam.position.copy(S.pos);
      cam.lookAt(S.but);
      cam.up.set(0, 1, 0);
      cam.fov = cam.userData.fov = o.fov;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    },
  };
}
