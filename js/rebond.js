/* Prototype : la balle à rebond. Une balle de pistolet qui frôle une paroi ricoche une fois et peut toucher derrière un angle.
   De face elle s'écrase comme avant. Après le rebond elle fait moins mal et la tête n'est plus mortelle d'un coup.
   Au ralenti, en visant, la trajectoire s'affiche : c'est là que le tir se prépare. */
import * as THREE from 'three';
export const REB = {
  angle: 50, // au plus, entre la balle et la paroi (degrés)
  perte: 0.75, // part des dégâts gardée
  reste: 0.3, // temps de vol après le rebond (s)
};
const S = Math.sin((REB.angle * Math.PI) / 180);
export const ricoche = (wid, n, d) => wid === 'pistolet' && Math.abs(n[0] * d.x + n[1] * d.y + n[2] * d.z) < S;
export function renvoie(n, d) {
  const k = 2 * (n[0] * d.x + n[1] * d.y + n[2] * d.z);
  return new THREE.Vector3(d.x - n[0] * k, d.y - n[1] * k, d.z - n[2] * k).normalize();
}
// La ligne d'aperçu : du point de rebond à ce que la balle touchera, orange si c'est quelqu'un.
export function createApercu(scene) {
  const g = new THREE.CylinderGeometry(0.012, 0.012, 1, 5).translate(0, 0.5, 0).rotateX(Math.PI / 2),
    m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.75, depthWrite: false }),
    f = new THREE.Mesh(g, m),
    b = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), m);
  f.visible = b.visible = false;
  scene.add(f, b);
  return {
    montre(a, z, touche) {
      f.visible = b.visible = true;
      f.position.copy(a);
      f.lookAt(z);
      f.scale.z = Math.max(0.01, a.distanceTo(z));
      b.position.copy(z);
      m.color.set(touche ? '#ff5a26' : '#d9ff5c');
    },
    cache() {
      f.visible = b.visible = false;
    },
    get vu() {
      return f.visible ? { a: f.position.toArray(), z: b.position.toArray(), touche: m.color.getHexString() === 'ff5a26' } : null;
    },
  };
}
