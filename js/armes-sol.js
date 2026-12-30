/* Prototype : le mode « Armes au sol ». On commence les mains vides ; les armes attendent sur la carte. Un seul chargeur par arme :
   vide, on la lance au lieu de recharger, et on court en chercher une autre.
   Les places sont calculées, pas envoyées : même carte et même manche donnent la même chose chez tous. Seules les prises passent par le réseau. */
import * as THREE from 'three';
import { makeGun } from './guns.js';
import { WEAPONS } from './config.js';
export const MODE = {
  n: 'Armes au sol',
  d: 'Une vie par manche, tout le monde commence les mains vides. Les armes sont par terre, avec un seul chargeur : vide, on la lance. Premier à 5',
  target: 5,
  time: 120,
};
export const SOL = {
  paires: 7, // armes par moitié de carte
  retour: 14, // une arme prise revient après ce temps (s)
  prise: 1.3, // distance pour ramasser (m)
  loin: 6, // pas d'arme à moins de ça d'un départ
  ecart: 4.5, // ni aussi près d'une autre
  coups: 3, // balles du fusil à verrou, qui n'a qu'un coup d'habitude
  degats: 45, // une arme lancée fait plus mal que dans les autres modes
};
const SORTES = [1, 0, 2, 3, 0, 1, 2]; // pistolet, assaut, pompe, verrou : numéros de WEAPONS
/* m : carte, n : manche. Les places vont par deux, l'une est le demi-tour de l'autre, avec la même arme : aucun camp n'est avantagé. */
export function places(m, n) {
  let s = (n * 7919 + 13) % 2147483647;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647,
    d = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2),
    tour = ([x, y, z]) => [-x, y, -z],
    dep = [...m.spawns[0], ...m.spawns[1]],
    C = [...m.ffa, ...m.extra].map((q) => [q[0], q[1], q[2]]),
    L = [];
  for (let i = C.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [C[i], C[j]] = [C[j], C[i]];
  }
  // d'abord bien espacées, puis plus serrées s'il manque de la place
  for (const k of [1, 0.6, 0.3])
    for (const c of C) {
      if (L.length >= SOL.paires * 2) break;
      const t = tour(c);
      if (d(c, t) < 1.5 || dep.some((p) => d(p, c) < SOL.loin * k) || L.some((q) => d(q.p, c) < SOL.ecart * k || d(q.p, t) < SOL.ecart * k)) continue;
      const w = SORTES[(L.length / 2 + n) % SORTES.length];
      L.push({ p: c, w }, { p: t, w });
    }
  return L;
}
// ce qu'on voit : l'arme qui tourne au-dessus d'un anneau
export function createSol(scene) {
  const anneau = new THREE.RingGeometry(0.42, 0.5, 28).rotateX(-Math.PI / 2),
    mat = new THREE.MeshBasicMaterial({ color: '#d9ff5c', transparent: true, opacity: 0.85, depthWrite: false });
  let L = [],
    cle = '';
  const vide = () => {
    for (const o of L) scene.remove(o.g, o.a);
    L = [];
    cle = '';
  };
  return {
    get L() {
      return L;
    },
    vide,
    pose(k, P) {
      if (k === cle) return;
      vide();
      cle = k;
      L = P().map(({ p, w }) => {
        const g = makeGun(WEAPONS[w].id, 0, false, 0),
          a = new THREE.Mesh(anneau, mat);
        a.position.set(p[0], p[1] + 0.04, p[2]);
        scene.add(g, a);
        return { p, w, g, a, t: 0 };
      });
    },
    prend(i) {
      if (L[i]) L[i].t = SOL.retour;
    },
    pas(dt, now) {
      for (const [i, o] of L.entries()) {
        o.t = Math.max(0, o.t - dt);
        o.g.visible = o.a.visible = !o.t;
        o.g.position.set(o.p[0], o.p[1] + 0.75 + Math.sin(now * 2 + i) * 0.06, o.p[2]);
        o.g.rotation.set(0, now * 1.4 + i, 0);
      }
    },
    // celle à portée de main, ou -1
    pres: (p) => L.findIndex((o) => !o.t && Math.hypot(o.p[0] - p.x, o.p[2] - p.z) < SOL.prise && Math.abs(o.p[1] - p.y) < 1.4),
  };
}
