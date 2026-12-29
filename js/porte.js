// La Mallette à l'écran : l'objet, dans la main du porteur ou par terre, et son repère visible de partout.
import * as THREE from 'three';
const OR = '#ffd23d',
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
function objet() {
  const g = new THREE.Group(),
    M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.32, metalness: 0.15, ...o }),
    or = M(OR, { emissive: OR, emissiveIntensity: 0.22 }),
    clair = M('#ffffff'),
    noir = M('#1d3344', { roughness: 0.5 }),
    b = (m, w, h, l, x, y, z) => {
      const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m);
      q.position.set(x, y, z);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
    };
  // centrée sur elle-même ; la poignée est en haut, la longueur suit z
  b(or, 0.11, 0.27, 0.42, 0, -0.03, 0);
  b(clair, 0.118, 0.035, 0.428, 0, -0.03, 0);
  for (const z of [-0.2, 0.2]) for (const y of [-0.155, 0.095]) b(noir, 0.12, 0.03, 0.035, 0, y, z);
  for (const z of [-0.1, 0.1]) b(noir, 0.124, 0.055, 0.03, 0, -0.03, z);
  for (const z of [-0.065, 0.065]) b(noir, 0.022, 0.045, 0.02, 0, 0.125, z);
  b(noir, 0.026, 0.022, 0.15, 0, 0.15, 0);
  return g;
}
export function createPorte(scene) {
  let g = null,
    halo = null;
  const at = V(),
    q0 = new THREE.Quaternion(),
    haut = V(0, 1, 0);
  let k0 = -1,
    t = 0;
  function pret() {
    g = objet();
    const c = new THREE.CylinderGeometry(0.42, 0.42, 5, 24, 1, true),
      a = c.attributes.position,
      col = new Float32Array(a.count * 3),
      o = new THREE.Color(OR);
    for (let i = 0; i < a.count; i++) {
      const k = a.getY(i) < 0 ? 0.55 : 0; // le halo s'éteint vers le haut
      col.set([o.r * k, o.g * k, o.b * k], i * 3);
    }
    c.setAttribute('color', new THREE.BufferAttribute(col, 3));
    halo = new THREE.Mesh(c, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    scene.add(g, halo);
  }
  return {
    at,
    get objet() {
      return g;
    },
    cache() {
      if (g) g.visible = halo.visible = false;
    },
    /* m : la mallette ; c : le corps du porteur (squelette, orientation, sol), ou rien.
       En main, elle pend sous le poing. Quand le geste demande les deux mains, elle passe contre la hanche gauche. */
    montre(m, c, dt) {
      if (!g) pret();
      t += dt;
      g.visible = true;
      halo.visible = m.e === 0 || m.e === 3;
      if (c) {
        const h = c.m.b.haL,
          k = Math.min(1, Math.max(0, c.m.tucked || 0)),
          pv = c.m.b.pelvis;
        q0.setFromAxisAngle(haut, c.yaw);
        at.set(0, 0.075, 0).applyQuaternion(h.quaternion).add(h.position);
        at.y -= 0.15;
        at.lerp(V(-0.27, 0.02, 0.06).applyQuaternion(q0).add(pv.position), k);
        at.y = Math.max(at.y, c.sol + 0.19);
        g.position.copy(at);
        g.quaternion.copy(q0);
      } else {
        const p = V(m.p.x, m.p.y, m.p.z),
          saut = k0 !== m.k && m.e === 0;
        if (saut || at.distanceTo(p) > 4) at.copy(p);
        else at.lerp(p, 1 - Math.exp(-30 * dt));
        g.position.copy(at);
        if (m.e === 2) (g.rotateY(dt * 5), g.rotateX(dt * 4));
        else {
          g.quaternion.setFromAxisAngle(haut, t * 1.1);
          g.position.y += m.e === 0 ? 0.35 + 0.06 * Math.sin(t * 2.2) : 0.06 + 0.04 * Math.sin(t * 2.2);
        }
        halo.position.set(at.x, at.y + 2.35, at.z);
      }
      k0 = m.k;
    },
  };
}
