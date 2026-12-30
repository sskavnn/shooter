/* Prototype : le grappin. Un crochet part droit devant, se plante dans une paroi et tire le joueur vers elle.
   L'élan est gardé en lâchant. Pour que les duels restent justes : portée courte, plusieurs secondes de repos,
   le câble se voit, et une balle reçue le coupe. */
import * as THREE from 'three';
import { B, ray } from './level.js';
import { BULLE } from './bulle.js';
export const GRAP = {
  pres: 3.5, // en dessous, inutile
  loin: 24, // portée (m)
  vol: 95, // vitesse du crochet (m/s) : on le voit partir
  vite: 15.5, // vitesse de traction (m/s)
  mord: 5.5, // à quelle allure on prend cette vitesse
  guide: 5, // part laissée aux touches de déplacement (m/s)
  duree: 1.6, // traction la plus longue (s)
  repos: 4, // avant de pouvoir relancer (s)
  bord: 3.5, // l'accroche reste au moins à cette distance sous le haut du décor : on n'enjambe pas l'enceinte
};
let nB = -1,
  haut = 0;
const plafond = () => {
  if (nB !== B.length) ((nB = B.length), (haut = B.reduce((m, b) => (b.bulle ? m : Math.max(m, b.y2)), 0)));
  return haut - GRAP.bord;
};
// o : poitrine du joueur, pt : point visé. Rend l'accroche, ou rien si c'est trop loin, trop haut ou sur un objet.
export function vise(o, pt) {
  const d = { x: pt.x - o.x, y: pt.y - o.y, z: pt.z - o.z },
    l = Math.hypot(d.x, d.y, d.z);
  if (l < GRAP.pres) return null;
  for (const k in d) d[k] /= l;
  const h = ray(o, d, GRAP.loin);
  if (!h.box || h.t < GRAP.pres || h.t >= GRAP.loin) return null;
  const p = { x: o.x + d.x * h.t, y: o.y + d.y * h.t, z: o.z + d.z * h.t };
  if (h.box.bulle) return o.y > BULLE.y && p.y > BULLE.y + 0.3 ? { p, l: h.t } : null; // le terrain du ring : jamais du dehors, ni son plancher
  return p.y > plafond() || (d.y < -0.5 && p.y < o.y - 1) ? null : { p, l: h.t }; // pas dans le sol à ses pieds
}
export const lance = (a) => ({ p: a.p, t: 0, vol: a.l / GRAP.vol, tire: false, bute: 0 });
/* Un pas de traction : change la vitesse v du joueur (o : sa poitrine, w : la direction de ses touches).
   Rend vrai quand le câble doit lâcher : arrivé, trop long, ou bloqué contre un mur. */
export function tire(g, o, v, w, dt) {
  const x = g.p.x - o.x,
    y = g.p.y - o.y,
    z = g.p.z - o.z,
    l = Math.hypot(x, y, z) || 1,
    k = 1 - Math.exp(-GRAP.mord * dt),
    av = (v.x * x + v.y * y + v.z * z) / l;
  g.t += dt;
  g.bute = g.t > 0.25 && av < 2.5 ? g.bute + dt : 0;
  if (l < 1.7 || g.t > GRAP.duree || g.bute > 0.15) return true;
  v.x += ((x / l) * GRAP.vite + w.x * GRAP.guide - v.x) * k;
  v.y += ((y / l) * GRAP.vite + 1.2 - v.y) * k;
  v.z += ((z / l) * GRAP.vite + w.z * GRAP.guide - v.z) * k;
  return false;
}
// Les câbles à l'écran, un par joueur accroché. trace(cle, main, accroche, u) : u de 0 à 1 pendant que le crochet part.
export function createCables(scene) {
  const L = new Map(),
    fil = new THREE.CylinderGeometry(0.014, 0.014, 1, 5).translate(0, 0.5, 0).rotateX(Math.PI / 2),
    croc = new THREE.OctahedronGeometry(0.07),
    matF = new THREE.MeshBasicMaterial({ color: '#0a4f8f' }),
    matC = new THREE.MeshBasicMaterial({ color: '#d9ff5c' }),
    bout = new THREE.Vector3();
  return {
    trace(cle, a, p, u = 1) {
      let o = L.get(cle);
      if (!o) {
        o = { f: new THREE.Mesh(fil, matF), c: new THREE.Mesh(croc, matC) };
        scene.add(o.f, o.c);
        L.set(cle, o);
      }
      bout.set(p.x, p.y, p.z).sub(a).multiplyScalar(Math.min(1, u)).add(a);
      o.f.position.copy(a);
      o.f.lookAt(bout);
      o.f.scale.z = Math.max(0.01, a.distanceTo(bout));
      o.c.position.copy(bout);
      o.vu = true;
    },
    // à appeler après tous les trace() de l'image : retire les câbles qui n'ont pas été redessinés
    balaie() {
      for (const [k, o] of L) {
        if (!o.vu) {
          scene.remove(o.f, o.c);
          L.delete(k);
        }
        o.vu = false;
      }
    },
    n: () => L.size,
  };
}
