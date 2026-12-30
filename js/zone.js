// La zone des Armes imposées à l'écran : un cercle au sol, un mur de lumière bas, et la part déjà tenue qui se remplit.
import * as THREE from 'three';
import { ZN } from './armes.js';
const NEUTRE = '#ffd23d',
  NOUS = '#3fc41a',
  EUX = '#ff4b3a',
  DISPUTE = '#ffffff';
export function createZone(scene) {
  let g = null,
    mur,
    fond,
    part;
  const plat = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false };
  function pret() {
    g = new THREE.Group();
    const h = 1.5,
      c = new THREE.CylinderGeometry(ZN.rayon, ZN.rayon, h, 48, 1, true).translate(0, h / 2, 0);
    mur = new THREE.Mesh(
      c,
      new THREE.ShaderMaterial({
        ...plat,
        uniforms: { c: { value: new THREE.Color(NEUTRE) }, k: { value: 1 } },
        vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform vec3 c;uniform float k;varying float h;void main(){gl_FragColor=vec4(c,k*(.5*pow(1.-h,1.6)+.9*smoothstep(.05,.0,h)));}',
      }),
    );
    fond = new THREE.Mesh(new THREE.CircleGeometry(ZN.rayon, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...plat, opacity: 0.1 }));
    part = new THREE.Mesh(new THREE.CircleGeometry(ZN.rayon * 0.96, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...plat, opacity: 0.34 }));
    fond.position.y = 0.03;
    part.position.y = 0.045;
    g.add(mur, fond, part);
    scene.add(g);
  }
  return {
    cache() {
      if (g) g.visible = false;
    },
    // z : la zone (armes.js), moi : mon équipe, ouverte : elle compte déjà, t : l'heure
    montre(z, moi, ouverte, t) {
      if (!g) pret();
      g.visible = true;
      g.position.set(z.p.x, z.p.y, z.p.z);
      const mieux = z.t[moi] >= z.t[1 - moi] ? moi : 1 - moi,
        c = !ouverte ? NEUTRE : z.a === 2 ? DISPUTE : z.a === moi ? NOUS : z.a >= 0 ? EUX : NEUTRE;
      mur.material.uniforms.c.value.set(c);
      mur.material.uniforms.k.value = ouverte ? 1 : 0.35 + 0.25 * Math.sin(t * 6);
      fond.material.color.set(c);
      part.material.color.set(mieux === moi ? NOUS : EUX);
      part.scale.setScalar(Math.max(0.001, z.t[mieux] / ZN.tenir));
      return c;
    },
  };
}
