/* Les légendaires réservées à une arme : gestes, effets, ornements, élimination. Un bloc par style, branché sur
   legendes.js (recharge), inspecte.js (inspection) et mythe.js (ornements, élimination).
   Mêmes règles que les autres : la recharge dure autant que celle de l'arme normale, rien ne passe devant la visée,
   tout dépend de l'avancement du geste. Repère de l'arme, en mètres : la main droite à l'origine, l'avant vers -z. */
import * as THREE from 'three';
import { ENSEIGNE } from './exclusives.js';
import { fond, rapproche, tire } from './recharges.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  sm = (t) => ((t = cl(t)), t * t * (3 - 2 * t)),
  part = (u, a, b) => cl((u - a) / (b - a)),
  cloche = (u, a, b, c, d) => sm(part(u, a, b)) * (1 - sm(part(u, c, d))),
  sort = (t) => 1 - (1 - cl(t)) ** 3,
  mix = (a, b, k) => a + (b - a) * k,
  coup = (u, a, l) => (u < a ? 0 : u < a + l * 0.25 ? sm((u - a) / (l * 0.25)) : Math.exp(-(u - a - l * 0.25) * (3.2 / l)) * Math.cos((u - a - l * 0.25) * (5 / l))),
  h1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, // hasard fixe, de 0 à 1 // prettier-ignore
  PI2 = Math.PI * 2;
const _q = new THREE.Quaternion(),
  O = new THREE.Object3D(),
  NUL = new THREE.Matrix4().makeScale(0, 0, 0);
const rien = (I, i) => I.setMatrixAt(i, NUL);
// pose une pièce : place, taille (une ou trois), rotation
const mets = (I, i, p, s, rx = 0, ry = 0, rz = 0) => {
  O.position.copy(p);
  O.rotation.set(rx, ry, rz, 'YXZ');
  if (Array.isArray(s)) O.scale.set(Math.max(1e-5, s[0]), Math.max(1e-5, s[1]), Math.max(1e-5, s[2]));
  else O.scale.setScalar(Math.max(1e-5, s));
  O.updateMatrix();
  I.setMatrixAt(i, O.matrix);
};
// pièce longue (axe z) tendue de A à B
const tend = (I, i, A, B, w) => {
  const l = A.distanceTo(B);
  O.position.copy(A).lerp(B, 0.5);
  if (l > 1e-5) O.lookAt(B);
  O.scale.set(Math.max(1e-5, w), Math.max(1e-5, w), Math.max(1e-5, l * 1.04));
  O.updateMatrix();
  I.setMatrixAt(i, O.matrix);
};
// éclair brisé de A à B, sur n pièces ; graine : sa forme
const eclair = (I, i0, n, A, B, amp, w, graine) => {
  let a = A.clone();
  for (let k = 1; k <= n; k++) {
    const q = k / n, e = amp * Math.sin(Math.PI * Math.min(q, 0.97)), // prettier-ignore
      b = A.clone().lerp(B, q).add(V((h1(graine + k) - 0.5) * e, (h1(graine + k * 3.7) - 0.5) * e * 0.5, (h1(graine + k * 7.3) - 0.5) * e)); // prettier-ignore
    tend(I, i0 + k - 1, a, b, w * (1 - 0.45 * q));
    a = b;
  }
};
const plan2 = (g1, g2) => {
  // deux faces dos à dos, réunies
  const p = [], n = [], u = []; // prettier-ignore
  for (const g of [g1.toNonIndexed(), g2.toNonIndexed()]) { p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); u.push(...g.attributes.uv.array); } // prettier-ignore
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  return g;
};
const memo = (f) => { let v; return () => (v ||= f()); }; // prettier-ignore

// ---------- formes ----------
// cartes : quatre as et un dos sur une planche ; chaque exemplaire prend son enseigne tout seul
const carte = memo(() => {
  const cell = (g, i) => { const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, (u.getX(k) + i) / 5); return g; }; // prettier-ignore
  return plan2(cell(new THREE.PlaneGeometry(0.66, 0.92), 0), cell(new THREE.PlaneGeometry(0.66, 0.92).rotateY(Math.PI).translate(0, 0, -0.012), 4));
});
const matCarte = memo(() => {
  const c = document.createElement('canvas');
  c.width = 5 * 132;
  c.height = 184;
  const x = c.getContext('2d');
  for (let i = 0; i < 5; i++) {
    x.save();
    x.setTransform(100, 0, 0, -100, i * 132 + 66, 92);
    x.fillStyle = '#e8b85a';
    x.fillRect(-0.66, -0.92, 1.32, 1.84);
    x.fillStyle = i < 4 ? '#fffaf0' : '#c2142f';
    x.fillRect(-0.62, -0.88, 1.24, 1.76);
    x.beginPath();
    if (i < 4) {
      x.fillStyle = i % 2 ? '#e0182f' : '#17121c';
      const E = ENSEIGNE[['pique', 'coeur', 'trefle', 'carreau'][i]];
      E(x, 0, 0, 0.82);
      for (const s of [1, -1]) E(x, -0.44 * s, 0.4 * s, 0.24);
      x.fill();
      for (const s of [1, -1]) { x.save(); x.translate(-0.44 * s, 0.7 * s); x.scale(0.01 * s, -0.01 * s); x.font = '900 30px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('A', 0, 0); x.restore(); } // prettier-ignore
    } else {
      x.strokeStyle = '#ffd9c4';
      x.lineWidth = 0.03;
      for (let k = -3; k < 3; k += 0.18) { x.moveTo(k, -0.8); x.lineTo(k + 1.6, 0.8); x.moveTo(k + 1.6, -0.8); x.lineTo(k, 0.8); } // prettier-ignore
      x.save(); x.rect(-0.54, -0.8, 1.08, 1.6); x.clip(); x.stroke(); x.restore(); // prettier-ignore
    }
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.32, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_INSTANCING\n  float qA = uv.x < 0.21 ? float(gl_InstanceID % 4) * 0.2 : 0.0; vMapUv.x += qA; vEmissiveMapUv.x += qA;\n#endif');
  };
  m.customProgramCacheKey = () => 'carte';
  return m;
});
const barre = memo(() => new THREE.BoxGeometry(1, 1, 1));
const matEclair = memo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
const perle = memo(() => new THREE.SphereGeometry(1, 12, 9));
// pétale : bombé, large au milieu, attaché en bas (axe y)
const petale = memo(() => {
  const g = new THREE.PlaneGeometry(1, 1, 6, 8).translate(0, 0.5, 0), p = g.attributes.position; // prettier-ignore
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = Math.sin(Math.PI * Math.min(1, y * 0.92 + 0.06)) ** 0.75; p.setX(i, p.getX(i) * w * 0.72); p.setZ(i, 0.42 * y * y - 0.9 * p.getX(i) * p.getX(i)); } // prettier-ignore
  g.computeVertexNormals();
  return g;
});
const matVif = memo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.32, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.12 }));
// plume : lame courbe, pointe en bas de l'axe z
const plume = memo(() => {
  const g = new THREE.PlaneGeometry(1, 1, 4, 10).rotateX(-Math.PI / 2), p = g.attributes.position; // prettier-ignore
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + 0.5, w = Math.sin(Math.PI * Math.min(1, z * 0.86 + 0.1)) ** 0.7; p.setX(i, p.getX(i) * w * 0.3 + 0.1 * z * z); p.setY(i, 0.16 * z * z - 0.8 * (p.getX(i) - 0.1 * z * z) ** 2); p.setZ(i, z); } // prettier-ignore
  g.computeVertexNormals();
  return g;
});
const irise = memo(() => {
  const m = new THREE.MeshStandardMaterial({ color: '#0c0d14', roughness: 0.32, metalness: 0.4, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float f = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); vec3 c = vec3(0.32, 0.26, 0.55) + vec3(0.32, 0.26, 0.38) * cos(6.2832 * (vec3(1.0, 1.0, 0.9) * (f * 1.3) + vec3(0.1, 0.55, 0.25))); totalEmissiveRadiance += c * c * (0.12 + 0.8 * pow(f, 1.5)); }`);
  };
  m.customProgramCacheKey = () => 'irise';
  return m;
});
// aile d'oiseau : charnière en x = 0, l'envergure vers +x, l'avant vers -z
const aile = memo(() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0.3);
  s.quadraticCurveTo(0.45, 0.62, 1, 0.34);
  for (const [x, y] of [[0.98, 0.1], [0.86, 0.14], [0.84, -0.12], [0.7, -0.02], [0.66, -0.26], [0.5, -0.14], [0.42, -0.34], [0.24, -0.22], [0, -0.3]]) s.lineTo(x, y); // prettier-ignore
  return new THREE.ShapeGeometry(s, 6).rotateX(-Math.PI / 2);
});
const corpsO = memo(() => {
  const g = new THREE.LatheGeometry([[0, -1.25], [0.14, -1.2], [0.1, -0.7], [0.24, -0.35], [0.3, 0], [0.24, 0.34], [0.17, 0.46], [0.2, 0.62], [0.15, 0.78], [0.05, 0.86], [0.035, 0.98], [0, 1.1]].map(([a, b]) => new THREE.Vector2(a, b)), 12); // prettier-ignore
  return g.rotateX(-Math.PI / 2);
});
// grue de papier, d'un seul tenant : ailes levées, cou, queue ; l'avant vers -z. Écrasée en hauteur, elle bat des ailes
const grue = memo(() => {
  const T = [], f = (...P) => { for (let i = 1; i < P.length - 1; i++) T.push(...P[0], ...P[i], ...P[i + 1]); }; // prettier-ignore
  for (const s of [-1, 1]) {
    f([0, 0.02, -0.3], [s * 1, 0.62, 0.02], [0, 0.02, 0.3]);
    f([0, 0.02, -0.3], [s * 0.18, -0.16, 0], [0, 0.02, 0.3]);
    f([0, 0.02, -0.26], [s * 0.07, -0.06, -0.3], [0, 0.42, -0.86]);
    f([0, 0.42, -0.86], [s * 0.03, 0.36, -0.82], [0, 0.26, -1.12]);
    f([0, 0.02, 0.26], [s * 0.07, -0.06, 0.3], [0, 0.4, 1.06]);
  }
  f([0.18, -0.16, 0], [-0.18, -0.16, 0], [0, 0.02, -0.3]);
  f([0.18, -0.16, 0], [-0.18, -0.16, 0], [0, 0.02, 0.3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3));
  g.computeVertexNormals();
  return g;
});
const matPapier = memo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, side: THREE.DoubleSide, flatShading: true, emissive: '#ffffff', emissiveIntensity: 0.1 }));
const feuille = memo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.4, 0, 0.5, -0.4, 0, 0, 0.5, 0.14], 3)); g.computeVertexNormals(); return g; }); // prettier-ignore
const COUL = ['#fbf4e4', '#e23a2c', '#fbf4e4', '#25356e', '#fbf4e4', '#efb840'];
// matière du corps touché : la matière d'origine, plus un dessin calculé en 3D ; k monte de 0 à 1
const corps = (nom, base, code) => () => {
  const a = new THREE.MeshStandardMaterial(base), U = { k: { value: 0 }, t: { value: 0 } }; // prettier-ignore
  a.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { fK: U.k, fT: U.t });
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vL;\nvoid main() { vL = position;');
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `uniform float fK, fT; varying vec3 vL;
float hz3(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float bz3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hz3(i), hz3(i + vec3(1, 0, 0)), f.x), mix(hz3(i + vec3(0, 1, 0)), hz3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hz3(i + vec3(0, 0, 1)), hz3(i + vec3(1, 0, 1)), f.x), mix(hz3(i + vec3(0, 1, 1)), hz3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main() {`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ vec3 lE = vec3(0.0); float bF = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); ${code} totalEmissiveRadiance += lE; }`);
  };
  a.customProgramCacheKey = () => 'corps-' + nom;
  a.userData.U = U;
  return a;
};
const cacheArmes = (f) => { if (!f.arme && !f.rendu) (f.arme = Object.values(f.m.guns || {}).map((q) => q[0])).forEach((q) => (q.visible = false)); }; // prettier-ignore
const OS = ['head', 'chest', 'pelvis', 'faL', 'faR', 'uaL', 'uaR', 'thL', 'thR', 'shL', 'shR'];

// repères de la recharge à chargeur, comme dans legendes.js
const base = (d) => {
  const maison = V(0, ...d.mag0), M0 = V(...d.magB).add(maison).add(V(-0.056, -0.018, 0)), b = [M0.x, M0.y, M0.z]; // prettier-ignore
  return { maison, M0, b, en: (x, y, z) => [b[0] + x, b[1] + y, b[2] + z - (d.magB[2] > 0 ? 0.3 * y : 0)] };
};
// l'ancien chargeur s'en va (copie), v de 0 à 1
const jette = (c, d, v, dx, dy, dz, rx, ry, rz) => {
  c.visible = v > 0 && v < 1;
  c.scale.setScalar(1);
  c.position.set(dx * v, d.mag0[0] + dy * v - 0.95 * v * v, d.mag0[1] + dz * v);
  c.rotation.set(rx * v, ry * v, rz * v);
};
const _a = V(), _b = V(); // prettier-ignore

export const STYLES = {
  // ==================== Quinte : cartes et jetons ====================
  as: {
    id: 6,
    n: 26,
    forme: carte,
    matiere: matCarte,
    trace: { c: ['#ffd27a', '#ff5a6e'], eclat: ['#ffd27a', '#ff2a44'], feu: ['#fff1cf', '#ffb84a', '#ff6a5a'] },
    dose: [0.6, 0.85],
    sons: { mag: [['out', 0.06], ['vol', 0.13], ['in', 0.4], ['fin', 0.72]] },
    insp: [['vol', 0.14], ['vol', 0.3, 0.7], ['out', 0.44, 0.7], ['in', 0.62], ['fin', 0.86, 0.6]],
    /* Tir rapproché : coup de poignet, un jeu de cartes jaillit de la manche et se range en chargeur, la paume le claque. */
    geste(m, u, vide, { G0, trajet, bosse }, d) {
      const { maison, b, en } = base(d),
        S = [-0.072, 0.06, 0.04], N = [-0.074, 0.03, -0.1], // prettier-ignore
        p = trajet([[0, ...G0], [0.05, ...G0], [0.12, -0.085, -0.2, -0.15], [0.26, -0.08, -0.22, -0.17], [0.35, ...en(-0.01, -0.12, 0.012)], [0.41, ...b], [0.45, ...b], ...(vide ? [[0.54, ...S], [0.58, S[0], S[1], S[2] + 0.045], [0.6, S[0] - 0.02, S[1], S[2] + 0.05]] : []), [0.7, ...N], [0.74, N[0], N[1], N[2] + 0.014], [0.79, N[0], N[1], N[2] + 0.014], [0.82, ...N], [0.95, ...G0], [1.01, ...G0]], u), // prettier-ignore
        y = 1 - part(u, 0.35, 0.41),
        serre = sm(part(u, 0, 0.09)) * (1 - sm(part(u, 0.87, 0.99))),
        puits = sm(part(u, 0.06, 0.12)) * (1 - sm(part(u, 0.44, 0.52))),
        coin = sm(part(u, 0.68, 0.74)) * (1 - sm(part(u, 0.81, 0.87)));
      const T = fond(0.54, 0.58), N_ = (q) => 0.32 * sm(part(q, 0.7, 0.74)) * (1 - sm(part(q, 0.79, 0.82))); // prettier-ignore
      return { p, tenu: [{ s: 'mag', a: 0.36, b: 0.45, fond: 0.41 }, ...(vide ? [tire('gliss', 0.54, 0.58, d, T)] : []), tire('bout', 0.7, 0.82, d, N_)], o: u < 0.05 || u > 0.46 ? 1 : 1 - 0.7 * cloche(u, 0.05, 0.12, 0.3, 0.46), mag: maison.clone().add(V(0, -0.125 * y, 0.02 * y)), voir: u < 0.05 || u > 0.24, me: u < 0.1 ? 1 : Math.max(0.05, sort(part(u, 0.25, 0.36))), choc: 0.9 * bosse(u, 0.04, 0.14) + 1.3 * bosse(u, 0.385, 0.5) + 0.8 * bosse(u, vide ? 0.575 : 9, vide ? 0.68 : 10), tire: Math.max(vide && u > 0.54 ? T(u) * (1 - sm(part(u, 0.585, 0.605))) : 0, N_(u)), ouvert: vide && u < 0.58 ? 1 : 0, tour: 0, roule: 0, ...rapproche(serre, puits, coin, bosse(u, 0.03, 0.14)) }; // prettier-ignore
    },
    effets({ I, C, u, v, insp, nage, d, rl, n }) {
      if (u < 0 && insp >= 0) {
        // un anneau de cartes défile autour de l'arme
        for (let i = 0; i < n; i++) {
          const a = (i / n) * PI2 + insp * 11, r = mix(0.05, 0.19, nage), q = sm(cl(nage * 1.6 - (i / n) * 0.6)); // prettier-ignore
          mets(I, i, V(-0.03 * Math.sin(a * 2), 0.01 + Math.sin(a) * r, -0.05 - Math.cos(a) * r), 0.05 * q, 0, -Math.PI / 2 + 0.25 * Math.sin(a), a - Math.PI / 2);
        }
        return;
      }
      if (u < 0) return void Array.from({ length: n }, (_, i) => rien(I, i));
      jette(C[0], d, part(u, 0.06, 0.26), 0.12, -0.55, -0.25, 6, 0, 3);
      const M = V(d.magB[0], d.mag0[0] + d.magB[1] * 0.55 - 0.125, d.mag0[1] + d.magB[2] * 0.55 + 0.02);
      for (let i = 0; i < n; i++) {
        const t0 = 0.09 + (i / n) * 0.17, q = part(u, t0, t0 + 0.13), f = part(u, 0.41, 0.72); // prettier-ignore
        if (q > 0 && q < 1) {
          // de la manche au chargeur, en arc serré, chacune un peu décalée
          const e = sm(q);
          _a.set(-0.03, -0.19, -0.23).lerp(M, e);
          _a.x += 0.09 * Math.sin(Math.PI * e) + (h1(i) - 0.5) * 0.02;
          _a.z -= 0.07 * Math.sin(Math.PI * e);
          mets(I, i, _a, 0.05 * Math.min(1, q * 8) * (1 - 0.35 * e), 0.4 + 5 * (1 - e), 1.57 * e + (1 - e) * 3 * (h1(i * 3) - 0.5), 6 * (1 - e));
        } else if (f > 0 && f < 1 && i % 3 === 0) {
          const a = h1(i * 5) * PI2; // à la claque, quelques-unes s'échappent et retombent
          mets(I, i, V(Math.cos(a) * 0.17 * sort(f), 0.05 * sort(f) - 0.2 * f * f, Math.sin(a) * 0.14 * sort(f)).add(M).add(V(0, 0.12, 0)), 0.036 * (1 - f * f), f * 9 + i, a, f * 5);
        } else rien(I, i);
      }
    },
    duree: 5.2,
    vue: [[0, 0.13, -0.16, 0.36, 0, 0, 0], [0.05, 0.15, -0.2, 0.33, -8, -8, 6], [0.15, 0.08, -0.1, 0.48, 66, 18, -16], [0.28, 0.05, -0.055, 0.56, 82, 8, -4], [0.45, 0.04, -0.045, 0.57, 88, 5, 2], [0.58, 0.05, -0.06, 0.55, 80, 9, -2], [0.66, 0.03, -0.1, 0.48, 30, 34, 6], [0.75, -0.08, -0.09, 0.47, -62, 18, 22], [0.87, -0.09, -0.08, 0.47, -72, 11, 9], [0.94, 0.07, -0.17, 0.36, -6, 14, -10], [1, 0.13, -0.16, 0.36, 0, 0, 0]], // prettier-ignore
    leve: [0.16, 0.24, 0.87, 0.94, 0.64],
    // la main lance le jeu, dirige l'anneau de cartes du bout des doigts, puis referme le poing
    main(r, u, { av, boit, talon }) {
      r.nage = cloche(u, 0.17, 0.32, 0.56, 0.64);
      r.haut = 0.02 * r.nage;
      r.lib = cloche(u, 0.16, 0.22, 0.54, 0.6);
      r.choc = 1.2 * coup(u, 0.635, 0.12);
      return { O: cloche(u, 0.59, 0.635, 0.66, 0.7), K: [[0, ...av], [0.12, ...av], [0.18, -0.1, -0.16, 0.02], [0.26, -0.13, -0.23, 0.06], [0.36, -0.14, -0.2, 0], [0.46, -0.13, -0.24, 0.05], [0.55, -0.15, -0.18, 0.02], [0.635, ...boit], [0.67, ...boit], [0.76, ...talon], [0.88, ...talon], [0.95, ...av], [1, ...av]] }; // prettier-ignore
    },
    // un as de plus flotte à gauche de l'arme à chaque stade
    orne: {
      monte(D, { inst }) { D.I = inst(carte(), matCarte(), 4); }, // prettier-ignore
      vit(D, { k, t, stade, agite }) {
        for (let i = 0; i < 4; i++) {
          D.p ||= [0, 0, 0, 0];
          D.p[i] += ((i <= stade ? 1 : 0) - D.p[i]) * 0.12;
          const a = t * 0.9 + (i * PI2) / 4, R = 0.045 + 0.05 * agite; // prettier-ignore
          mets(D.I, i, V(-0.085 - 0.03 * agite + Math.cos(a) * R * 0.45, 0.03 + Math.sin(a) * R, -0.07 + Math.cos(a) * R), 0.036 * k * D.p[i], 0.15 * Math.sin(t * 2 + i), -0.35 + Math.sin(t * 1.3 + i * 2) * 0.5, 0.2 * Math.sin(t + i));
        }
      },
    },
    // à chaque tir, le jeton avance d'un cran
    vit(g, e) {
      const u = g.userData, D = (u.vieS ||= { a: 0, b: 0 }); // prettier-ignore
      if (e.choc && !D.c) D.b += PI2 / 8;
      D.c = e.choc;
      D.a += (D.b + (e.u >= 0 ? e.u * PI2 * 2 : 0) - D.a) * (1 - Math.exp(-14 * e.dt));
      if (u.jeton) u.jeton.rotation.x = -D.a;
    },
    /* Le corps devient château de cartes : dos rouge et treillis crème, puis tout s'envole et retombe en tourbillonnant. */
    fin: {
      tf: [0.42, 2.7],
      corps: corps('as', { color: '#b8102b', roughness: 0.3 }, `vec3 q = vL * 15.0; vec2 g = vec2(q.x + q.y + q.z * 0.6, q.y - q.x - q.z * 0.6); vec2 e = abs(fract(g) - 0.5); float l = smoothstep(0.43, 0.46, max(e.x, e.y)); vec2 c = abs(fract(vec2(q.x + q.z, q.y * 0.7) * 0.55) - 0.5); float b = smoothstep(0.455, 0.47, max(c.x, c.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.84, 0.7), l * 0.8); lE = mix(vec3(0.5, 0.02, 0.06), vec3(1.0, 0.72, 0.3), max(b, l * 0.5)) * 0.35 + vec3(1.0, 0.7, 0.3) * b * (0.5 + fK) + vec3(1.0, 0.8, 0.5) * pow(bF, 3.0) * 0.5;`),
      grain: carte,
      matiere: matCarte,
      avant(f, t, c, t1) {
        // des cartes se décollent du corps et se mettent à tourner autour
        for (let i = 0; i < f.n; i++) {
          const q = part(t, 0.06 + (i / f.n) * 0.26, t1), a = i * 2.4 + t * 9, r = 0.18 + 0.4 * sm(q); // prettier-ignore
          if (q <= 0) rien(f.I, i);
          else mets(f.I, i, V(c.x + Math.cos(a) * r, c.y - 0.75 + (i / f.n) * 1.4 + 0.1 * q, c.z + Math.sin(a) * r), 0.17 * sort(q * 3), 0, -a + Math.PI / 2, 0.2);
        }
      },
      apres(f, q, c0, reste) {
        for (let i = 0; i < f.n; i++) {
          const g = f.L[i], a = i * 2.4 + 4, vx = Math.cos(a) * (1.1 + 1.5 * h1(i)), vz = Math.sin(a) * (1.1 + 1.5 * h1(i * 2)), e = 1 - Math.exp(-2.6 * q); // prettier-ignore
          const y = c0.y - 0.5 + (i / f.n) * 1.3 + (1.5 + 1.3 * h1(i * 3)) * e - 0.75 * q * (0.8 + 0.5 * h1(i * 7)), so = g.y + 0.012 + i * 0.0004, pose = y < so; // prettier-ignore
          const w = pose ? 0 : 1;
          if (!pose) g.tq = q;
          const tt = g.tq || 0;
          mets(f.I, i, V(c0.x + vx * (1 - Math.exp(-2.6 * tt)) * 0.55 + 0.1 * Math.sin(tt * 4 + i), Math.max(y, so), c0.z + vz * (1 - Math.exp(-2.6 * tt)) * 0.55 + 0.1 * Math.cos(tt * 3.3 + i)), 0.17 * reste, w ? 0.9 * Math.sin(tt * 5 + i) - 1.2 : i % 2 ? Math.PI / 2 : -Math.PI / 2, a + tt * 2.2, w * 0.7 * Math.cos(tt * 4 + i));
        }
      },
    },
    bras: {
      e: 'float tq=floor((y+uT*0.)*26.)/26.;e=uZ.x-(d+(tq-y)*.6)+(hz(vec3(floor(vec2(an*1.6,y*26.)),cote+4.))-.5)*.2;e0=-1.;',
      k: 'vec2 gq=vec2(an*2.6+y*58.,an*2.6-y*58.);vec2 eq=abs(fract(gq)-.5);float lq=smoothstep(.42,.46,max(eq.x,eq.y));float cq=abs(fract(y*9.)-.5),bq=smoothstep(.455,.47,cq)*(1.-smoothstep(.485,.49,cq))+smoothstep(.43,.435,cq)*(1.-smoothstep(.44,.445,cq));K=mix(vec3(.62,.01,.03),vec3(1.,.78,.62),lq*.75);K=mix(K,vec3(1.,.6,.18),bq);L=vec3(1.,.66,.25);mzR=mix(.22,.16,bq);mzM=bq*.7;mzE=vec3(1.,.6,.2)*bq*.25+K*.06;',
    },
  },

  // ==================== Orage ====================
  orage: {
    id: 7,
    n: 40,
    forme: barre,
    matiere: matEclair,
    teinte: (i) => (i % 5 === 4 ? '#fff3a0' : i % 2 ? '#ffffff' : '#b9a8ff'),
    trace: { c: ['#c9b8ff', '#fff3a0', '#ffffff'], eclat: ['#ffffff', '#b9a8ff'], feu: ['#ffffff', '#a58cff', '#fff3a0'] },
    dose: [0.5, 0.8],
    sons: { mag: [['out', 0.04], ['vol', 0.2], ['in', 0.585], ['fin', 0.72]] },
    insp: [['vol', 0.12], ['out', 0.27, 0.8], ['in', 0.44], ['fin', 0.62, 0.8]],
    /* La main se lève et appelle la foudre : elle frappe la paume, un chargeur s'y forme, encore parcouru d'arcs, et part dans l'arme. */
    geste(m, u, vide, { G0, trajet, bosse }, d) {
      const { maison, M0, b, en } = base(d),
        H = [-0.2, 0.125, -0.17],
        p = trajet([[0, ...G0], [0.09, ...en(-0.05, -0.05, 0.01)], [0.24, ...H], [0.36, H[0], H[1] - 0.012, H[2]], [0.5, ...en(-0.01, -0.12, 0.012)], [0.585, ...b], [0.62, ...b], [0.7, -0.1, 0.03, -0.12], [0.76, -0.1, 0.03, -0.12], [0.92, ...G0], [1.01, ...G0]], u), // prettier-ignore
        tient = u > 0.29 && u < 0.585,
        k = 1 - sm(part(u, 0.36, 0.5));
      const mr = [-0.3 * k, 0, -2.5 * k], B = V(...d.magB), at = p.clone().sub(M0).add(maison); // prettier-ignore
      if (tient) at.add(B).sub(B.clone().applyEuler(new THREE.Euler(...mr)));
      return { p, tenu: [{ s: 'mag', a: 0.3, b: 0.62, fond: 0.585 }], o: cloche(u, 0.63, 0.69, 0.78, 0.86), mag: tient ? at : null, mr: tient ? mr : null, voir: u < 0.04 || u > 0.29, me: u < 0.2 ? 1 : 0.1 + 0.9 * sort(part(u, 0.29, 0.33)), choc: 0.6 * bosse(u, 0.02, 0.12) + 1.1 * bosse(u, 0.285, 0.4) + 1.3 * bosse(u, 0.56, 0.7) + 0.4 * bosse(u, 0.69, 0.78), tire: 0, ouvert: vide && u < 0.7 ? 1 : 0, tour: 0, roule: -0.55 * bosse(u, 0, 0.2) }; // prettier-ignore
    },
    effets({ I, C, u, insp, nage, d, rl, n }) {
      for (let i = 0; i < n; i++) rien(I, i);
      if (u < 0) {
        if (!(insp >= 0) || nage < 0.02) return;
        // l'arme flotte dans une cage d'éclairs
        const s = Math.floor(insp * 78);
        for (let j = 0; j < 5; j++) {
          const a = h1(s + j * 9) * PI2, z0 = 0.12 - h1(s * 2 + j) * 0.3, r = 0.16 + 0.06 * h1(j + s); // prettier-ignore
          if (h1(s * 3 + j) < 0.75) eclair(I, j * 8, 8, V(Math.cos(a) * r, 0.03 + Math.sin(a) * r, z0), V(Math.cos(a + 1.2) * 0.03, 0.045, z0 - 0.22), 0.09, 0.0042 * nage, s + j * 31);
        }
        return;
      }
      jette(C[0], d, part(u, 0.04, 0.24), 0.2, 0.02, -0.12, -2, 0.6, -2);
      const s = Math.floor(u * 70),
        main = rl ? _b.copy(rl.p).add(V(0.045, 0.06, 0)) : V(),
        f = part(u, 0.285, 0.4);
      if (f > 0 && f < 1) {
        // la frappe, deux fois, avec ses branches
        const w = (f < 0.35 || (f > 0.5 && f < 0.8) ? 1 : 0.15) * (1 - f * 0.6), haut = V(main.x + 0.12, main.y + 0.75, main.z - 0.45); // prettier-ignore
        eclair(I, 0, 12, haut, main, 0.2, 0.02 * w, 5 + (f > 0.45 ? 3 : 0));
        const m1 = haut.clone().lerp(main, 0.45);
        eclair(I, 12, 6, m1, V(main.x - 0.3, main.y + 0.12, main.z - 0.2), 0.12, 0.006 * w, 9);
        eclair(I, 18, 6, m1, V(main.x + 0.34, main.y + 0.05, main.z - 0.3), 0.12, 0.006 * w, 14);
      }
      if (rl?.mag && u > 0.3 && u < 0.6) {
        // arcs autour du chargeur neuf
        const M = V(...d.magB).multiplyScalar(0.55);
        if (rl.mr) M.applyEuler(new THREE.Euler(...rl.mr));
        M.add(rl.mag);
        for (let j = 0; j < 3; j++) { const a = h1(s + j) * PI2; eclair(I, 24 + j * 5, 5, V(Math.cos(a) * 0.045, 0.07, Math.sin(a) * 0.045).add(M), V(Math.cos(a + 2) * 0.04, -0.075, Math.sin(a + 2) * 0.05).add(M), 0.05, 0.003, s + j * 13); } // prettier-ignore
      }
      const g = part(u, 0.585, 0.82);
      if (g > 0 && g < 1) for (let j = 0; j < 4; j++) { // la charge remonte le canon
        const z = mix(-0.02, d.muzzle, sort(cl(g * 1.5 - j * 0.12))), a = h1(s + j * 5) * PI2; // prettier-ignore
        eclair(I, j * 6, 6, V(Math.cos(a) * 0.035, d.my + Math.sin(a) * 0.035, z + 0.1), V(Math.cos(a + 1.5) * 0.03, d.my + Math.sin(a + 1.5) * 0.03, z - 0.08), 0.06, 0.004 * (1 - g), s + j * 17);
      }
    },
    duree: 5.4,
    vue: [[0, 0.13, -0.16, 0.36, 0, 0, 0], [0.05, 0.15, -0.21, 0.33, -6, -10, 6], [0.16, 0.08, -0.12, 0.48, 58, 26, -16], [0.29, 0.03, -0.055, 0.58, 82, 12, -4], [0.45, 0.02, -0.04, 0.59, 88, 6, 0], [0.6, 0.03, -0.055, 0.57, 80, 12, -4], [0.68, 0.03, -0.1, 0.48, 26, 38, 6], [0.77, -0.08, -0.08, 0.48, -64, 18, 22], [0.88, -0.09, -0.08, 0.48, -74, 11, 9], [0.95, 0.07, -0.17, 0.36, -6, 14, -10], [1, 0.13, -0.16, 0.36, 0, 0, 0]], // prettier-ignore
    leve: [0.16, 0.24, 0.87, 0.94, 0.62],
    // la main s'ouvre vers le ciel ; quand la foudre tombe, elle se referme
    main(r, u, { av, boit, talon }) {
      r.nage = cloche(u, 0.2, 0.34, 0.56, 0.66);
      r.roule = PI2 * sm(part(u, 0.3, 0.6)) * 1;
      r.haut = 0.04 * r.nage + 0.006 * Math.sin(u * 60) * r.nage;
      r.lib = cloche(u, 0.14, 0.2, 0.56, 0.62);
      r.choc = 1.3 * coup(u, 0.44, 0.1) + 0.8 * coup(u, 0.65, 0.12);
      return { O: cloche(u, 0.61, 0.65, 0.68, 0.72), K: [[0, ...av], [0.12, ...av], [0.22, -0.13, -0.18, -0.14], [0.34, -0.15, -0.2, -0.16], [0.44, -0.14, -0.23, -0.12], [0.55, -0.15, -0.2, -0.1], [0.65, ...boit], [0.69, ...boit], [0.77, ...talon], [0.88, ...talon], [0.95, ...av], [1, ...av]] }; // prettier-ignore
    },
    // un petit nuage noir accompagne l'arme ; plus elle s'éveille, plus il grossit et plus il foudroie
    orne: {
      monte(D, { G, inst }) {
        D.N = inst(perle(), (D.mn = new THREE.MeshStandardMaterial({ color: '#4b4768', roughness: 1, emissive: '#6a5cd0', emissiveIntensity: 0.06 })), 9);
        D.I = inst(barre(), matEclair(), 21);
        for (let i = 0; i < 21; i++) D.I.setColorAt(i, new THREE.Color(i % 2 ? '#ffffff' : '#c3b4ff'));
      },
      vit(D, { k, t, stade, agite, d, vise }) {
        const s = Math.floor(t * 13), feu = h1(s) < 0.06 + 0.06 * stade + 0.15 * agite, P = V(-0.12 - 0.012 * Math.sin(t * 0.8), 0.105 + 0.008 * Math.sin(t * 1.3), -0.17), R = (0.02 + 0.006 * stade) * k * (stade > 0 ? 1 : 0.7); // prettier-ignore
        [[0, 0, 0, 1], [-0.9, -0.15, 0.2, 0.78], [0.95, -0.12, 0, 0.8], [-0.35, 0.55, 0.1, 0.82], [0.5, 0.5, -0.2, 0.74], [-1.6, -0.25, 0, 0.5], [1.65, -0.22, 0.1, 0.52], [0.2, -0.1, 0.7, 0.72], [-0.3, -0.05, -0.7, 0.7]].forEach(([x, y, z, q], i) => mets(D.N, i, V(P.x + z * R, P.y + y * R, P.z + x * R), R * q * (1 + 0.06 * Math.sin(t * 2 + i * 2)))); // prettier-ignore
        D.N.instanceMatrix.needsUpdate = true;
        D.mn.emissiveIntensity = feu ? 1.5 : 0.06;
        if (feu && !vise) eclair(D.I, 0, 6, V(P.x, P.y - R * 0.6, P.z), V(P.x + 0.075, d.my, P.z - 0.05 + 0.1 * h1(s * 3)), 0.04, 0.0035 * k, s);
        else for (let i = 0; i < 6; i++) rien(D.I, i);
        // arcs entre les électrodes
        for (let j = 0; j < 3; j++) { const on = h1(s * 2 + j * 7) < 0.25 + 0.2 * stade, y = [0.064, 0.064, 0.031], x = [-0.0155, 0.0155, 0], b = (j + 1) % 3, z = -0.47 - 0.11 * h1(s + j); if (on) eclair(D.I, 6 + j * 5, 5, V(x[j], y[j], z), V(x[b], y[b], z), 0.02, 0.0022 * k, s + j * 5); else for (let i = 0; i < 5; i++) rien(D.I, 6 + j * 5 + i); } // prettier-ignore
      },
    },
    /* La foudre tombe sur lui, il se charbonne, des braises violettes courent dans les fissures, puis il part en cendres. */
    fin: {
      tf: [0.5, 2.2],
      corps: corps('orage', { color: '#0b0a14', roughness: 0.75 }, `float n = bz3(vL * 9.0), n2 = bz3(vL * 21.0 + 4.0), l = 1.0 - smoothstep(0.0, 0.05 + 0.05 * fK, abs(n * 0.65 + n2 * 0.35 - 0.5)); float fl = exp(-fT * 7.0) + 0.5 * step(0.5, fract(fT * 11.0)) * exp(-fT * 3.0);
        lE = mix(vec3(0.45, 0.3, 1.0), vec3(1.0, 0.95, 0.8), l) * (l * (1.2 + 1.5 * fK) + pow(bF, 2.0) * 0.7) + vec3(0.8, 0.78, 1.0) * fl * 2.2;`),
      grain: barre,
      matiere: matEclair,
      teinte: (i) => (i < 22 ? (i % 3 ? '#ffffff' : '#b9a8ff') : i % 2 ? '#17141f' : '#2c2838'),
      avant(f, t, c) {
        const a = part(t, 0.02, 0.3), w = (a < 0.3 || (a > 0.45 && a < 0.75) ? 1 : 0.12) * (1 - a * 0.7), s = Math.floor(t * 40); // prettier-ignore
        if (a > 0 && a < 1) {
          const H = V(c.x + 0.5, c.y + 3, c.z + 0.2);
          eclair(f.I, 0, 14, H, c, 0.7, 0.05 * w, 3 + (a > 0.4 ? 5 : 0));
          eclair(f.I, 14, 8, H.clone().lerp(c, 0.5), V(c.x - 0.7, c.y - 0.3, c.z + 0.4), 0.35, 0.02 * w, 21);
        } else for (let i = 0; i < 22; i++) rien(f.I, i);
        for (let j = 0; j < 4; j++) { const b = h1(s + j) * PI2, y = -0.7 + 1.3 * h1(s * 2 + j); if (a > 0.1) eclair(f.I, 22 + j * 6, 6, V(c.x + Math.cos(b) * 0.3, c.y + y, c.z + Math.sin(b) * 0.3), V(c.x + Math.cos(b + 1.6) * 0.32, c.y + y + 0.3, c.z + Math.sin(b + 1.6) * 0.32), 0.16, 0.011, s + j * 9); } // prettier-ignore
      },
      apres(f, q, c0, reste) {
        for (let i = 0; i < f.n; i++) {
          const g = f.L[i], e = sort(q / 1.3), braise = i < 22; // prettier-ignore
          if (braise) mets(f.I, i, V(g.p.x + g.v.x * 0.2 * e + 0.1 * Math.sin(q * 5 + i), g.p.y + 0.5 * q * (0.6 + h1(i)), g.p.z + g.v.z * 0.2 * e + 0.1 * Math.cos(q * 4 + i)), 0.02 * g.s * reste * (0.6 + 0.4 * Math.sin(q * 30 + i)), q * 3, i);
          else { const y = Math.max(g.y + 0.012, g.p.y + 0.35 * e - 1.5 * q * q * (0.5 + 0.5 * h1(i))), bas = y <= g.y + 0.013; mets(f.I, i, V(g.p.x + g.v.x * 0.26 * e, y, g.p.z + g.v.z * 0.26 * e), [0.085 * g.s * reste, 0.012, 0.06 * g.s * reste], bas ? 0 : g.a + q * 5, g.a, bas ? 0 : q * 4); } // prettier-ignore
        }
      },
    },
    bras: {
      e: 'float bq=bz(vec3(ro*2.4,y*6.-uT*.3))*.6+bz(vec3(ro*6.,y*15.-uT*.6))*.4;e=uZ.x-d+(bq-.5)*.3;e0=e;',
      k: 'float n1=bz(vB*13.+vec3(0.,-uT*.35,uT*.2)),n2=bz(vB*34.+vec3(0.,-uT*.7,0.));float nq=n1*.62+n2*.38;K=mix(vec3(.004,.004,.014),vec3(.045,.04,.12),smoothstep(.34,.68,nq));K=mix(K,vec3(.26,.24,.42),smoothstep(.62,.85,nq)*.7);float tq=uT*1.9+cote,fq=step(.45,hz(vec3(floor(tq),cote,2.)))*(exp(-fract(tq)*8.)+.6*step(.22,fract(tq))*exp(-(fract(tq)-.22)*13.));float rq=(1.-smoothstep(0.,.02,abs(bz(vB*vec3(30.,13.,30.)+floor(tq)*3.7)-.5)))*smoothstep(.45,.6,bz(vB*9.+floor(tq)*2.));L=vec3(.72,.62,1.);mzR=.55;mzM=0.;mzE=vec3(.5,.42,1.)*fq*smoothstep(.35,.8,nq)*.8+vec3(.9,.86,1.)*rq*(.1+2.4*fq);',
    },
  },

  // ==================== Vorace : la plante ====================
  vorace: {
    id: 8,
    n: 44,
    forme: perle,
    matiere: matVif,
    teinte: (i) => (i < 27 ? (i % 9 < 6 ? '#2fa044' : '#8fdc3e') : i % 3 ? '#ff5fa8' : '#ffd0e4'),
    trace: { c: ['#b6f24a', '#ff7ab8'], eclat: ['#b6f24a', '#ff4fa0'], feu: ['#f2ffd0', '#9be83a', '#ff7ab8'] },
    dose: [0.55, 0.85],
    sons: { pompe: [['vol', 0.05], ['in', 0.42], ['in', 0.58], ['in', 0.74]] },
    insp: [['vol', 0.13], ['out', 0.3], ['vol', 0.42, 0.7], ['out', 0.56, 0.9], ['in', 0.64]],
    // l'arme se retourne ; trois lianes montent, chacune gave la trappe d'une cartouche
    geste(m, u, vide, { G0, trajet, bosse }) {
      const p = trajet([[0, ...G0], [0.12, -0.15, -0.12, 0.03], [0.32, -0.2, -0.09, -0.01], [0.42, -0.17, -0.06, -0.02], [0.5, -0.2, -0.09, 0], [0.58, -0.17, -0.06, -0.02], [0.66, -0.2, -0.09, 0], [0.74, -0.17, -0.06, -0.02], [0.88, ...G0], [1.01, ...G0]], u), // prettier-ignore
        k = sm(part(u, 0.02, 0.14)) * (1 - sm(part(u, 0.77, 0.88)));
      return { p, o: 0, mq: [[0.45, 0.55, -0.7], [0.75, 0.6, 0.1], k], mag: null, voir: false, choc: [0.42, 0.58, 0.74].reduce((a, t) => a + 0.9 * bosse(u, t - 0.02, t + 0.1), 0), rack: 0, tire: 0, ouvert: vide && u < 0.86 ? 1 : 0, tour: 0, roule: Math.PI * (sm(part(u, 0.03, 0.17)) - sm(part(u, 0.76, 0.88))), fp: { k, o: [0.105, -0.105, 0.4], g: [-0.8, 0.02, 0.6], u: [-0.1, 0.78, -0.55] }, corps: { k, av: -0.05, ht: -0.07, lac: 0.5, cant: -0.2 } }; // prettier-ignore
    },
    effets({ I, C, u, insp, nage, d, n }) {
      const T = [0.42, 0.58, 0.74];
      if (u < 0) {
        for (let i = 0; i < n; i++) {
          if (!(insp >= 0) || nage < 0.02) { rien(I, i); continue; } // prettier-ignore
          // trois lianes s'enroulent autour de l'arme, des pollens dérivent
          if (i < 27) { const q = (i % 9) / 8, a = q * 5 + ((i / 9) | 0) * 2.1 + insp * 5, r = 0.1 + 0.05 * Math.sin(q * 6 + insp * 8); mets(I, i, V(Math.cos(a) * r, 0.03 + Math.sin(a) * r, 0.18 - 0.6 * q * sm(nage * 1.3)), [0.008 * nage, 0.008 * nage, 0.034 * nage], 0.5 * Math.cos(a), 0.6 * Math.sin(a)); } // prettier-ignore
          else { const a = h1(i) * PI2 + insp * (3 + 4 * h1(i * 2)), r = 0.15 + 0.12 * h1(i * 3); mets(I, i, V(Math.cos(a) * r, 0.03 + Math.sin(a * 1.2) * 0.17, 0.12 - 0.5 * h1(i * 5)), 0.0065 * nage * (0.6 + h1(i * 7))); } // prettier-ignore
        }
        return;
      }
      // l'arme est retournée : la trappe est en haut
      const bouche = V(0, 0.0, -0.11), tube = V(0, -0.045, -0.22); // prettier-ignore
      C.forEach((c, i) => {
        const t1 = T[i], ne = sort(part(u, 0.1 + i * 0.03, 0.26 + i * 0.05)), k = part(u, t1 - 0.12, t1 - 0.02), g = part(u, t1 - 0.02, t1 + 0.05), re = part(u, t1 + 0.04, t1 + 0.16); // prettier-ignore
        const repos = V(-0.1 - 0.05 * i, 0.09 + 0.045 * (i % 2) + 0.012 * Math.sin(u * 22 + i * 2), -0.02 - 0.075 * i),
          bout = V(-0.24, -0.3, 0.06 - 0.1 * i).lerp(repos, ne).lerp(bouche, sm(k)); // prettier-ignore
        c.visible = ne > 0.05 && g < 1;
        c.position.copy(bout).lerp(tube, sm(g));
        c.rotation.set((1 - sm(k)) * 0.5 * Math.sin(u * 14 + i), (1 - sm(k)) * (0.6 - i * 0.3), 0);
        c.scale.setScalar(ne);
        // la liane : une courbe du bas gauche au bout, qui se retire une fois la cartouche livrée
        const A = V(-0.3, -0.42, 0.1 - 0.1 * i), B = bout.clone().add(V(-0.02, 0.012, 0.02)).lerp(A, sm(re)), M = A.clone().lerp(B, 0.6).add(V(-0.09, 0.07, 0.05)); // prettier-ignore
        for (let j = 0; j < 9; j++) {
          const f_ = (q) => A.clone().multiplyScalar((1 - q) ** 2).addScaledVector(M, 2 * q * (1 - q)).addScaledVector(B, q * q), q = (j + 0.5) / 9; // prettier-ignore
          if (ne < 0.03 || re >= 1) rien(I, i * 9 + j);
          else { tend(I, i * 9 + j, f_(j / 9), f_((j + 1) / 9), 0.013 * (1 - 0.4 * q)); O.scale.z *= 0.62; O.updateMatrix(); I.setMatrixAt(i * 9 + j, O.matrix); } // prettier-ignore
        }
      });
      for (let i = 27; i < n; i++) {
        const j = i % 3, f = part(u, T[j], T[j] + 0.17); // prettier-ignore
        if (f > 0 && f < 1) { const a = h1(i) * PI2; mets(I, i, V(Math.cos(a) * 0.12 * sort(f), 0.1 * sort(f) * h1(i * 2) - 0.08 * f * f, Math.sin(a) * 0.12 * sort(f)).add(bouche), 0.0085 * (1 - f) * (0.6 + h1(i * 3))); } // prettier-ignore
        else rien(I, i);
      }
    },
    duree: 5.4,
    vue: [[0, 0.13, -0.16, 0.36, 0, 0, 0], [0.05, 0.15, -0.21, 0.33, -6, -10, 6], [0.16, 0.08, -0.1, 0.5, 64, 22, -18], [0.28, 0.04, -0.05, 0.57, 82, 8, 4], [0.36, 0.05, -0.06, 0.55, 78, 14, -8], [0.44, 0.03, -0.045, 0.57, 86, 4, 6], [0.56, 0.05, -0.065, 0.55, 76, 12, -6], [0.66, 0.03, -0.1, 0.48, 28, 36, 6], [0.76, -0.08, -0.09, 0.48, -64, 18, 22], [0.88, -0.09, -0.08, 0.48, -74, 12, 9], [0.95, 0.07, -0.17, 0.36, -6, 14, -10], [1, 0.13, -0.16, 0.36, 0, 0, 0]], // prettier-ignore
    leve: [0.16, 0.24, 0.87, 0.94, 0.62],
    // la main approche des mâchoires, elles claquent, elle se retire ; puis une caresse, et elles se calment
    main(r, u, { av, boit, talon, d }) {
      r.nage = cloche(u, 0.17, 0.36, 0.58, 0.68);
      r.ecl = 0;
      r.haut = 0.02 * r.nage * (1 + Math.sin(u * 20));
      r.lib = cloche(u, 0.32, 0.36, 0.42, 0.48);
      r.choc = 1.2 * coup(u, 0.335, 0.1) + 0.8 * coup(u, 0.64, 0.1);
      return { O: cloche(u, 0.5, 0.55, 0.66, 0.7), K: [[0, ...av], [0.13, ...av], [0.24, -0.08, d.my - 0.14, -0.34], [0.31, -0.05, d.my - 0.09, -0.44], [0.345, -0.12, d.my - 0.24, -0.26], [0.44, -0.13, d.my - 0.26, -0.18], [0.52, -0.06, d.my - 0.13, -0.24], [0.6, -0.07, d.my - 0.12, -0.12], [0.65, ...boit], [0.68, ...boit], [0.77, ...talon], [0.88, ...talon], [0.95, ...av], [1, ...av]] }; // prettier-ignore
    },
    // des vrilles, des feuilles et des fleurs poussent le long du flanc gauche
    orne: {
      monte(D, { inst }) {
        D.I = inst(perle(), matVif(), 28);
        D.P = inst(petale(), matVif(), 34);
        for (let i = 0; i < 28; i++) D.I.setColorAt(i, new THREE.Color(i < 24 ? (i % 2 ? '#2c9a42' : '#4fbf3f') : '#ffd84a'));
        for (let i = 0; i < 34; i++) D.P.setColorAt(i, new THREE.Color(i < 14 ? (i % 2 ? '#3cb84a' : '#8fdc3e') : ['#ff4fa0', '#ff7ab8', '#ff5fa8', '#ffa6cf'][((i - 14) / 5) | 0]));
      },
      vit(D, { k, t, stade, agite }) {
        const L = sm(0.35 + 0.65 * k), z = (q) => 0.05 - 0.5 * q * L, P = (q) => V(-0.036 - 0.012 * Math.sin(q * 11 + 0.6), 0.03 + 0.02 * Math.sin(q * 15 + t * 0.7), z(q)); // prettier-ignore
        for (let j = 0; j < 24; j++) tend(D.I, j, P(j / 24), P((j + 1) / 24), 0.0042 * k), (O.scale.z *= 0.6), O.updateMatrix(), D.I.setMatrixAt(j, O.matrix);
        for (let i = 0; i < 14; i++) { const q = (i + 0.7) / 14.5; mets(D.P, i, P(q), 0.036 * k * (0.7 + 0.5 * h1(i)), 0.5 + 0.2 * Math.sin(t * 1.6 + i), 1.9 + 0.3 * Math.sin(t + i), (i % 2 ? 1 : -1) * 0.9); } // prettier-ignore
        for (let j = 0; j < 4; j++) {
          D.o ||= [0, 0, 0, 0];
          D.o[j] += ((j <= stade ? 0.75 + 0.25 * Math.sin(t * 1.4 + j) * 0.3 + 0.35 * agite : 0) - D.o[j]) * 0.08;
          const c = P([0.2, 0.5, 0.78, 0.36][j]).add(V(-0.012, 0.004, 0)), o = D.o[j], s = 0.027 * k * Math.min(1, o * 1.4) * (1 + 0.12 * j); // prettier-ignore
          mets(D.I, 24 + j, c, 0.0062 * k * Math.min(1, o * 1.4));
          for (let i = 0; i < 5; i++) { O.position.copy(c); O.rotation.set(0, 0, 0); O.quaternion.setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)).multiply(_q.setFromEuler(new THREE.Euler(0, 0, (i / 5) * PI2 + t * 0.12))).multiply(_q.setFromEuler(new THREE.Euler(0.35 + 0.5 * o, 0, 0))); O.scale.setScalar(Math.max(1e-5, s)); O.updateMatrix(); D.P.setMatrixAt(14 + j * 5 + i, O.matrix); } // prettier-ignore
        }
        D.P.instanceMatrix.needsUpdate = true;
      },
    },
    // les mâchoires du canon : elles respirent, s'ouvrent, et claquent à chaque tir
    vit(g, e) {
      const u = g.userData, D = (u.vieS ||= { o: 0.2, c: 0 }); // prettier-ignore
      D.c = Math.max(e.choc, D.c - e.dt * 5);
      const but = [0.16, 0.26, 0.36, 0.48][e.stade | 0] + 0.05 * Math.sin(e.t * 1.8) + 0.45 * e.nage * (0.6 + 0.4 * Math.sin(e.t * 9)) + (e.u >= 0 ? 0.25 * Math.max(0, Math.sin(e.u * 40)) : 0);
      D.o += (but * (1 - 0.6 * e.vise) - D.o) * (1 - Math.exp(-9 * e.dt));
      const o = D.o * (1 - D.c) + 0.62 * Math.sin(Math.min(1, D.c * 1.4) * Math.PI);
      if (u.machG) { u.machG.position.x = -0.0205; u.machD.position.x = 0.0205; u.machG.rotation.y = o; u.machD.rotation.y = -o; } // prettier-ignore
    },
    /* La sève le gagne, des fleurs lui poussent partout, et il se défait en pluie de pétales. */
    fin: {
      tf: [0.72, 3],
      corps: corps('vorace', { color: '#1c7a38', roughness: 0.4 }, `float a = bz3(vL * vec3(11.0, 7.0, 11.0)), v = 1.0 - smoothstep(0.0, 0.035, abs(fract(vL.y * 6.0 + a * 1.8) - 0.5)), v2 = 1.0 - smoothstep(0.0, 0.06, abs(fract((vL.x + vL.z) * 13.0 + a * 1.5 + vL.y * 9.0) - 0.5));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.82, 0.16), smoothstep(0.35, 0.75, a)); lE = vec3(0.55, 1.0, 0.25) * (v * 0.7 + v2 * 0.25) * (0.35 + 0.65 * sin(fT * 9.0 - vL.y * 6.0)) + vec3(1.0, 0.3, 0.6) * pow(bF, 2.6) * (0.3 + fK);`),
      grain: petale,
      matiere: matVif,
      teinte: (i) => (i < 40 ? ['#ff4fa0', '#ff8ac4', '#ffd34f', '#ff5f7a', '#ffb0d8', '#c77dff', '#ff4fa0', '#ff9a5a'][(i / 5) | 0] : '#5fcf4a'),
      // huit fleurs, une par os : elles s'ouvrent l'une après l'autre
      avant(f, t, c, t1) {
        for (let j = 0; j < 8; j++) {
          const os = f.m.b[['chest', 'head', 'uaL', 'thR', 'chest', 'pelvis', 'uaR', 'thL'][j]], q = sort(part(t, 0.08 + j * 0.055, 0.34 + j * 0.055)); // prettier-ignore
          const p = (os || f.m.b.chest).getWorldPosition(V()), n = p.clone().sub(V(c.x, p.y, c.z)).add(V(Math.cos(j * 2.4) * 0.6, 0.35, Math.sin(j * 2.4) * 0.6)).normalize(); // prettier-ignore
          p.addScaledVector(n, j === 1 ? 0.13 : 0.15);
          for (let i = 0; i < 5; i++) {
            O.position.copy(p);
            O.quaternion.setFromUnitVectors(V(0, 0, 1), n).multiply(_q.setFromEuler(new THREE.Euler(0, 0, (i / 5) * PI2 + q * 1.2))).multiply(_q.setFromEuler(new THREE.Euler(1.3 - 0.95 * q, 0, 0)));
            O.scale.setScalar(Math.max(1e-5, 0.2 * q * (1 + 0.12 * Math.sin(t * 20 + j))));
            O.updateMatrix();
            f.I.setMatrixAt(j * 5 + i, O.matrix);
            (f.P0 ||= [])[j * 5 + i] = p.clone();
          }
        }
        for (let i = 40; i < f.n; i++) rien(f.I, i);
      },
      apres(f, q, c0, reste) {
        for (let i = 0; i < f.n; i++) {
          const g = f.L[i], p = f.P0?.[i] || g.p, a = i * 2.4, e = 1 - Math.exp(-3 * q); // prettier-ignore
          const y = p.y + (0.5 + 0.8 * h1(i)) * e - 0.62 * q * (0.8 + 0.5 * h1(i * 3)), so = g.y + 0.01 + i * 0.0005, au = y > so; // prettier-ignore
          if (au) g.tq = q;
          const tt = g.tq || 0, r = (0.35 + 0.75 * h1(i * 5)) * (1 - Math.exp(-3 * tt)); // prettier-ignore
          mets(f.I, i, V(p.x + Math.cos(a) * r + 0.12 * Math.sin(tt * 3 + i), Math.max(so, y), p.z + Math.sin(a) * r + 0.12 * Math.cos(tt * 2.6 + i)), 0.17 * reste, au ? 1.2 * Math.sin(tt * 3.4 + i) - 1.2 : -1.45, a + tt * 1.6, au ? 0.8 * Math.cos(tt * 3 + i) : 0);
        }
      },
    },
    bras: {
      e: 'float bq=bz(vec3(ro*2.2,y*4.+cote*3.)),sq=sin(an*1.+y*30.+cote)*.5+.5;e=uZ.x-d+(bq-.5)*.16+pow(sq,3.)*.13-.05;e0=e;vec3 pq=vec3(an*2.2,y*22.,cote);float fq=length((fract(pq.xy)-.5)*vec2(1.,1.6)+.25*(hz(floor(pq))-.5));e=max(e,(.3-fq)*.03-step(e,-.1)-step(hz(floor(pq)+2.),.5));',
      k: 'vec3 pq=vec3(an*2.2,y*22.,cote);vec2 cq=fract(pq.xy)-.5;float iq=hz(floor(pq)+5.),aq=iq*6.28;vec2 rq=vec2(cos(aq)*cq.x+sin(aq)*cq.y,-sin(aq)*cq.x+cos(aq)*cq.y);float nq=1.-smoothstep(.012,.03,abs(rq.y)),vq=1.-smoothstep(.03,.07,abs(fract(rq.x*6.-abs(rq.y)*5.)-.5));K=mix(vec3(.02,.22,.06),vec3(.25,.62,.07),iq);K=mix(K,vec3(.55,.9,.3),max(nq,vq*.45)*.7);float tq=smoothstep(.1,.02,length(cq))*step(.72,iq);K=mix(K,vec3(1.,.12,.4),tq);L=vec3(.7,1.,.3);mzR=.28;mzM=0.;mzE=vec3(.5,1.,.2)*nq*(.12+.5*pow(max(0.,sin(y*16.-uT*2.4)),8.))+vec3(1.,.2,.5)*tq*.5;',
    },
  },

  // ==================== Corbeau ====================
  corbeau: {
    id: 9,
    n: 30,
    forme: plume,
    matiere: irise,
    trace: { c: ['#a08bff', '#ff5a72'], eclat: ['#8f7dff', '#ff2f4a'], feu: ['#e6e0ff', '#7a68ff', '#ff5a72'] },
    dose: [0.5, 0.75],
    sons: { mag: [['out', 0.1], ['in', 0.55]] },
    insp: [['vol', 0.14], ['sort', 0.22, 0.6], ['vol', 0.42, 0.7], ['fin', 0.6]],
    geste: null, // ce fusil ne recharge pas : tout est dans le verrou
    effets({ I, u, v, insp, nage, d, n }) {
      if (insp >= 0 && v < 0) {
        // une spirale de plumes
        for (let i = 0; i < n; i++) { const a = (i / n) * PI2 * 3 + insp * 9, r = (0.13 + 0.07 * h1(i)) * (0.4 + 0.6 * nage), z = 0.16 - (((i / n + insp * 1.4) % 1) * 0.72); mets(I, i, V(Math.cos(a) * r, 0.04 + Math.sin(a) * r, z), 0.085 * nage, 0.3 * Math.sin(a), a * 0.3, a); } // prettier-ignore
        return;
      }
      const o = V(...(d.port || [0.03, 0.05, -0.05])), k = part(v, 0.38, 1); // prettier-ignore
      for (let i = 0; i < n; i++) {
        const q = cl(k * 1.25 - h1(i * 3) * 0.25);
        if (v < 0 || k <= 0 || q <= 0 || q >= 1) { rien(I, i); continue; } // prettier-ignore
        const e = sort(q), a = h1(i) * PI2; // prettier-ignore
        mets(I, i, V(0.03 + 0.17 * h1(i * 7) * e + 0.02 * Math.sin(q * 9 + i), 0.13 * e * h1(i * 5) - 0.12 * q * q + 0.02, (h1(i * 11) - 0.35) * 0.22 * e).add(o), 0.062 * (0.6 + 0.6 * h1(i * 13)) * Math.sin(Math.PI * Math.min(1, q * 1.15 + 0.08)) ** 0.6, 1.4 * Math.sin(q * 7 + i), a + q * 3, q * 4 + i);
      }
    },
    duree: 5.4,
    vue: [[0, 0.13, -0.16, 0.36, 0, 0, 0], [0.05, 0.15, -0.21, 0.33, -6, -10, 6], [0.17, 0.07, -0.1, 0.52, 66, 22, -20], [0.29, 0.03, -0.05, 0.6, 84, 8, -4], [0.45, 0.02, -0.04, 0.61, 90, 4, 4], [0.58, 0.04, -0.055, 0.58, 80, 10, -4], [0.67, 0.02, -0.1, 0.5, 26, 36, 6], [0.76, -0.08, -0.08, 0.5, -64, 16, 24], [0.88, -0.09, -0.08, 0.5, -74, 12, 9], [0.95, 0.07, -0.17, 0.36, -6, 14, -10], [1, 0.13, -0.16, 0.36, 0, 0, 0]], // prettier-ignore
    leve: [0.17, 0.25, 0.87, 0.94, 0.63],
    // la main tend le poing, l'oiseau vient s'y poser puis repart
    main(r, u, { av, boit, talon }) {
      r.nage = cloche(u, 0.17, 0.34, 0.56, 0.68);
      r.haut = 0.03 * r.nage;
      r.lib = cloche(u, 0.14, 0.2, 0.56, 0.62);
      r.choc = 0.5 * coup(u, 0.3, 0.1) + 1 * coup(u, 0.65, 0.12);
      return { O: cloche(u, 0.61, 0.65, 0.68, 0.72), K: [[0, ...av], [0.12, ...av], [0.22, -0.12, -0.17, -0.2], [0.34, -0.14, -0.2, -0.22], [0.5, -0.14, -0.19, -0.2], [0.57, -0.15, -0.17, -0.14], [0.65, ...boit], [0.69, ...boit], [0.77, ...talon], [0.88, ...talon], [0.95, ...av], [1, ...av]] }; // prettier-ignore
    },
    // un corbeau perché sur le canon ; il regarde autour de lui, bat des ailes au tir et vole autour de l'arme pendant l'inspection
    orne: {
      monte(D, { G }) {
        const B = (D.B = new THREE.Group()), piece = (g, m) => { const q = new THREE.Mesh(g, m); q.userData.keep = true; return q; }; // prettier-ignore
        B.add(piece(corpsO(), irise()));
        D.A = [-1, 1].map((s) => { const q = piece(aile(), irise()); q.scale.x = s; B.add(q); return q; }); // prettier-ignore
        const oeil = (D.mo = new THREE.MeshBasicMaterial({ color: '#ff3048', toneMapped: false }));
        for (const s of [-1, 1]) { const q = piece(perle(), oeil); q.scale.setScalar(0.045); q.position.set(s * 0.155, 0.08, -0.68); B.add(q); } // prettier-ignore
        const bec = piece(new THREE.ConeGeometry(0.07, 0.34, 8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a2c36', roughness: 0.35 }));
        bec.position.set(0, -0.02, -0.98);
        B.add(bec);
        G.add(B);
        D.I = { instanceMatrix: {} }; // rien d'instancié ici
        D.libre = () => { oeil.dispose(); bec.geometry.dispose(); bec.material.dispose(); }; // prettier-ignore
      },
      vit(D, { k, t, dt, stade, agite, nage, choc }) {
        D.v = (D.v || 0) + ((nage > 0.05 || choc || D.pop > 0 ? 1 : 0) - (D.v || 0)) * (1 - Math.exp(-(nage > 0.05 || choc ? 14 : 3) * dt));
        const vol = D.v, per = V(-0.05, 0.1, -0.27), a = t * 2.6, R = 0.2, // prettier-ignore
          S = (0.032 + 0.005 * stade) * k;
        D.n = (D.n || 0) + ((nage > 0.05 ? 1 : 0) - (D.n || 0)) * (1 - Math.exp(-4 * dt));
        const P = per.clone().add(V(0, 0.03 * vol + 0.001 * Math.sin(t * 2), 0)).lerp(V(Math.cos(a) * R, 0.06 + Math.sin(a) * R * 0.8, -0.16 + 0.16 * Math.sin(a * 0.7)), D.n), // prettier-ignore
          bat = Math.sin(t * 17); // prettier-ignore
        D.B.position.copy(P);
        const saut = Math.floor(t * 0.7), tete = (h1(saut) - 0.5) * 1.6 * (1 - vol); // prettier-ignore
        D.y = (D.y || 0) + (tete - (D.y || 0)) * (1 - Math.exp(-12 * dt));
        D.B.rotation.set(0.35 * (1 - vol), mix(D.y * 0.6, -a, D.n), 0, 'YXZ');
        D.B.scale.setScalar(Math.max(1e-4, S));
        D.A.forEach((q, i) => { const s = i ? 1 : -1; q.rotation.set(0, s * mix(1.25, 0, vol), s * mix(0.2, 0.75 * bat, vol), 'ZYX'); q.position.set(s * 0.17, 0.12, mix(-0.2, 0, vol)); }); // prettier-ignore
      },
    },
    /* Des plumes le recouvrent, puis il s'éparpille en une nuée de corbeaux. */
    fin: {
      tf: [0.46, 2.3],
      corps: corps('corbeau', { color: '#0a0b12', roughness: 0.4, metalness: 0.3 }, `vec3 q = vL * vec3(1.0, 1.0, 1.0); float r = vL.y * 24.0, l = floor(r), c = fract((vL.x + vL.z) * 11.0 + mod(l, 2.0) * 0.5) - 0.5, e = fract(r) - (0.55 - 1.8 * c * c); float b = 1.0 - smoothstep(0.0, 0.12, abs(e));
        vec3 ir = vec3(0.32, 0.26, 0.55) + vec3(0.32, 0.26, 0.38) * cos(6.2832 * (vec3(1.0, 1.0, 0.9) * (bF * 1.2 + hz3(vec3(l, floor((vL.x + vL.z) * 11.0), 1.0)) * 0.3) + vec3(0.1, 0.55, 0.25))); lE = ir * ir * (0.2 + 0.9 * pow(bF, 1.4)) + ir * b * 0.35;`),
      grain: aile,
      matiere: irise,
      // chaque oiseau : deux ailes et un corps, taillés dans la même forme
      oiseau(f, i, p, dir, s, bat) {
        const lac = Math.atan2(-dir.x, -dir.z), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25, lac, 0, 'YXZ')); // prettier-ignore
        [[1, s], [-1, s], [0.32, s * 0.9]].forEach(([sx, e], j) => {
          O.position.copy(p);
          O.quaternion.copy(Q).multiply(_q.setFromEuler(new THREE.Euler(0, 0, j < 2 ? (j ? -bat : bat) : 0)));
          if (j === 2) O.translateX(-0.16 * e);
          O.scale.set(sx * e, e, e * (j === 2 ? 1.9 : 1));
          O.updateMatrix();
          f.I.setMatrixAt(i * 3 + j, O.matrix);
        });
      },
      avant(f, t, c, t1) {
        // ils tournent déjà autour de lui
        for (let i = 0; i < 15; i++) { const q = sort(part(t, 0.08 + i * 0.012, t1)), a = i * 2.4 + t * 8, r = 0.6 - 0.2 * q; this.oiseau(f, i, V(c.x + Math.cos(a) * r, c.y - 0.6 + (i / 15) * 1.3, c.z + Math.sin(a) * r), V(-Math.sin(a), 0, Math.cos(a)), 0.13 * q, Math.sin(t * 34 + i)); } // prettier-ignore
        rien(f.I, 45);
      },
      apres(f, q, c0, reste) {
        for (let i = 0; i < 15; i++) {
          const a = i * 2.4 + 3.7 + q * (1.6 - q * 0.3), r = 0.4 + 1.9 * q * (0.7 + 0.5 * h1(i)), dir = V(Math.cos(a) * 0.8 - Math.sin(a), 0, Math.sin(a) * 0.8 + Math.cos(a)).normalize(); // prettier-ignore
          this.oiseau(f, i, V(c0.x + Math.cos(a) * r, c0.y - 0.6 + (i / 15) * 1.3 + 1.5 * q * (0.6 + 0.6 * h1(i * 3)), c0.z + Math.sin(a) * r), dir, 0.2 * reste * (0.8 + 0.4 * h1(i * 5)), 0.85 * Math.sin(q * 24 + i * 2));
        }
        rien(f.I, 45);
      },
    },
    bras: {
      e: 'float lq=floor(y*24.),cq=fract(an*2.2+mod(lq,2.)*.5)-.5;float yq=(lq+.5+2.2*cq*cq)/24.-.75+(x<0.?.05:0.);e=uZ.x-yq+(hz(vec3(floor(an*2.2+mod(lq,2.)*.5),lq,cote))-.5)*.2;e0=-1.;',
      k: 'float rq=y*24.,lq=floor(rq),cq=fract(an*2.2+mod(lq,2.)*.5)-.5,eq=fract(rq)-(.5-1.9*cq*cq);float bq=1.-smoothstep(0.,.09,abs(eq)),sq=1.-smoothstep(.01,.04,abs(cq));float f=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));vec3 ir=vec3(.32,.26,.55)+vec3(.32,.26,.38)*cos(6.2832*(vec3(1.,1.,.9)*(f*1.2+hz(vec3(lq,floor(an*2.2+mod(lq,2.)*.5),3.))*.35+uT*.03)+vec3(.1,.55,.25)));K=vec3(.012,.013,.024)+.05*sq;L=vec3(.55,.4,1.);mzR=.3;mzM=.35;mzE=ir*ir*(.08+.8*pow(max(f,0.),1.5))+ir*bq*.22;',
    },
  },

  // ==================== Origami : la collection ====================
  papier: {
    id: 10,
    n: 28,
    forme: feuille,
    matiere: matPapier,
    teinte: (i) => COUL[i % 6],
    trace: { c: ['#ff6a52', '#fff1d8', '#ffc95a'], eclat: ['#ff5a44', '#ffe9c8'], feu: ['#fff6e6', '#ff7a5a', '#ffd27a'] },
    dose: [0.55, 0.8],
    sons: { mag: [['out', 0.05], ['vol', 0.17], ['in', 0.585], ['fin', 0.74]], pompe: [['vol', 0.06], ['in', 0.42], ['in', 0.58], ['in', 0.74]] },
    insp: [['sort', 0.12], ['vol', 0.24], ['vol', 0.42, 0.8], ['in', 0.645], ['fin', 0.86, 0.6]],
    /* L'ancien chargeur se déplie en feuilles qui s'envolent ; d'autres se replient au creux de la main en chargeur neuf. */
    geste(m, u, vide, { G0, trajet, bosse }, d) {
      if (d.pump) {
        const p = trajet([[0, ...G0], [0.12, -0.14, -0.1, 0.0], [0.3, -0.15, -0.08, -0.03], [0.42, -0.11, -0.055, -0.04], [0.5, -0.15, -0.08, -0.03], [0.58, -0.11, -0.055, -0.04], [0.66, -0.15, -0.08, -0.03], [0.74, -0.11, -0.055, -0.04], [0.88, ...G0], [1.01, ...G0]], u), // prettier-ignore
          k = sm(part(u, 0.02, 0.14)) * (1 - sm(part(u, 0.77, 0.88)));
        return { p, o: 0, mq: [[0.45, 0.55, -0.7], [0.75, 0.6, 0.1], k], mag: null, voir: false, choc: [0.42, 0.58, 0.74].reduce((a, t) => a + 0.8 * bosse(u, t - 0.02, t + 0.1), 0), rack: 0, tire: 0, ouvert: vide && u < 0.86 ? 1 : 0, tour: 0, roule: Math.PI * (sm(part(u, 0.03, 0.17)) - sm(part(u, 0.76, 0.88))), fp: { k, o: [0.105, -0.115, 0.4], g: [-0.7, 0.1, 0.7], u: [-0.1, 0.78, -0.55] }, corps: { k, av: -0.05, ht: -0.07, lac: 0.5, cant: -0.2 } }; // prettier-ignore
      }
      const { maison, M0, b, en } = base(d),
        H = d.mag0 && m.short ? en(-0.05, -0.14, -0.03) : en(-0.09, -0.07, -0.05),
        p = trajet([[0, ...G0], [0.1, ...en(-0.05, -0.04, 0.01)], [0.2, ...H], [0.4, H[0], H[1] - 0.01, H[2]], [0.5, ...en(-0.01, -0.11, 0.01)], [0.585, ...b], [0.63, ...b], [0.8, ...G0], [1.01, ...G0]], u), // prettier-ignore
        tient = u > 0.3 && u < 0.585,
        k = 1 - sm(part(u, 0.38, 0.5));
      const mr = [0, 0, -0.9 * k], B = V(...d.magB), at = p.clone().sub(M0).add(maison); // prettier-ignore
      if (tient) at.add(B).sub(B.clone().applyEuler(new THREE.Euler(...mr)));
      return { p, tenu: [{ s: 'mag', a: 0.31, b: 0.62, fond: 0.585 }], o: m.short ? sm(part(u, 0.64, 0.78)) : 0, mag: tient ? at : null, mr: tient ? mr : null, voir: u < 0.05 || u > 0.3, me: u < 0.2 ? 1 : 0.1 + 0.9 * sort(part(u, 0.3, 0.42)), choc: 0.5 * bosse(u, 0.03, 0.12) + 1.1 * bosse(u, 0.56, 0.7), tire: 0, ouvert: vide && u < 0.72 ? 1 : 0, tour: 0, roule: 0.35 * bosse(u, 0, 0.18) }; // prettier-ignore
    },
    effets({ I, C, u, v, insp, nage, d, rl, n }) {
      if (u < 0) {
        const o = V(...(d.port || [0.03, 0.05, -0.05])), k = part(v, 0.38, 1); // prettier-ignore
        for (let i = 0; i < n; i++) {
          if (insp >= 0 && nage > 0.02) { const a = (i / n) * PI2 * 2 + insp * 8, r = 0.13 + 0.05 * h1(i); mets(I, i, V(-0.02 + 0.05 * Math.cos(a * 2), 0.02 + Math.sin(a) * r, 0.05 - Math.cos(a) * r * 1.5 - 0.08), 0.034 * nage * (0.6 + 0.6 * h1(i * 3)), a * 2 + i, -1.2 + Math.sin(a), a); } // prettier-ignore
          else if (v >= 0 && k > 0 && k < 1) { const q = cl(k * 1.2 - h1(i) * 0.2), e = sort(q); mets(I, i, V(0.02 + 0.15 * e * h1(i * 7), 0.1 * e * h1(i * 5) - 0.1 * q * q, (h1(i * 11) - 0.4) * 0.2 * e).add(o), 0.03 * Math.sin(Math.PI * q), q * 9 + i, i, q * 6); } // prettier-ignore
          else rien(I, i);
        }
        return;
      }
      if (d.pump) {
        // trois cartouches se plient au-dessus de la trappe et y plongent
        const T = [0.42, 0.58, 0.74], bouche = V(0, 0.0, -0.11), tube = V(0, -0.045, -0.22); // prettier-ignore
        C.forEach((c, i) => {
          const t1 = T[i], ne = sort(part(u, 0.2 + i * 0.05, 0.34 + i * 0.05)), k = sm(part(u, t1 - 0.12, t1 - 0.02)), q = sm(part(u, t1 - 0.02, t1 + 0.05)); // prettier-ignore
          c.visible = ne > 0.05 && q < 1;
          c.position.set(-0.05 - 0.035 * i, 0.075 + 0.03 * i + 0.006 * Math.sin(u * 20 + i), -0.06 - 0.05 * i).lerp(bouche, k).lerp(tube, q);
          c.rotation.set(0, (1 - ne) * 4, (1 - k) * 0.3 * (i - 1));
          c.scale.setScalar(ne);
        });
        for (let i = 0; i < n; i++) {
          const j = i % 3, q = part(u, 0.05 + j * 0.05 + h1(i) * 0.05, 0.3 + j * 0.05), f = part(u, T[j], T[j] + 0.16), a = h1(i * 3) * PI2; // prettier-ignore
          const c = _a.set(-0.05 - 0.035 * j, 0.075 + 0.03 * j, -0.06 - 0.05 * j);
          if (f > 0 && f < 1) mets(I, i, V(Math.cos(a) * 0.12 * sort(f), 0.07 * sort(f), Math.sin(a) * 0.12 * sort(f)).add(bouche), 0.024 * (1 - f), f * 8 + i, a, f * 5);
          else if (q > 0 && q < 1) { const r = 0.22 * (1 - sm(q)); mets(I, i, V(Math.cos(a + q * 5) * r, 0.1 * (1 - q), Math.sin(a + q * 5) * r).add(c), 0.045 * Math.min(1, q * 5) * (1 - 0.4 * q), q * 8 + i, a, q * 5); } // prettier-ignore
          else rien(I, i);
        }
        return;
      }
      const M = rl?.mag ? V(...d.magB).multiplyScalar(0.55).applyEuler(new THREE.Euler(...(rl.mr || [0, 0, 0]))).add(rl.mag) : V(...d.magB).multiplyScalar(0.55).add(V(0, ...d.mag0)), // prettier-ignore
        A = V(...d.magB).multiplyScalar(0.55).add(V(0, ...d.mag0));
      if (!rl?.mag && rl && u > 0.12 && u < 0.4) M.copy(rl.p).add(V(0.04, 0.03, 0));
      for (let i = 0; i < n; i++) {
        const a = h1(i * 3) * PI2, x = part(u, 0.045, 0.3 + 0.1 * h1(i)), y = part(u, 0.14 + 0.1 * h1(i * 5), 0.36 + 0.06 * h1(i * 5)), f = part(u, 0.585, 0.78); // prettier-ignore
        if (i % 2 && x > 0 && x < 1) mets(I, i, V(Math.cos(a) * 0.16 * sort(x), -0.02 + 0.03 * sort(x) - 0.42 * x * x * (0.6 + 0.5 * h1(i * 7)), Math.sin(a) * 0.16 * sort(x)).add(A), 0.055 * (1 - 0.5 * x), 2.5 * Math.sin(x * 7 + i), a + x * 3, x * 5); // prettier-ignore
        else if (!(i % 2) && y > 0 && y < 1) { const r = 0.2 * (1 - sm(y)); mets(I, i, V(Math.cos(a + y * 6) * r, 0.12 * (1 - y) * h1(i), Math.sin(a + y * 6) * r).add(M), 0.055 * Math.min(1, y * 5) * (1 - 0.35 * y), y * 9 + i, a + y * 5, y * 4); } // prettier-ignore
        else if (f > 0 && f < 1) mets(I, i, V(Math.cos(a) * 0.13 * sort(f), 0.03 * sort(f), Math.sin(a) * 0.13 * sort(f)).add(A), 0.022 * (1 - f), f * 9, a, f * 5); // prettier-ignore
        else rien(I, i);
      }
    },
    duree: 5.4,
    vue: [[0, 0.13, -0.16, 0.36, 0, 0, 0], [0.05, 0.15, -0.21, 0.33, -6, -10, 6], [0.16, 0.08, -0.1, 0.5, 64, 22, -18], [0.29, 0.03, -0.05, 0.58, 84, 8, -4], [0.45, 0.02, -0.04, 0.6, 90, 4, 2], [0.58, 0.04, -0.055, 0.57, 80, 10, -4], [0.67, 0.02, -0.1, 0.49, 26, 36, 6], [0.76, -0.08, -0.08, 0.49, -64, 16, 22], [0.88, -0.09, -0.08, 0.49, -74, 12, 9], [0.95, 0.07, -0.17, 0.36, -6, 14, -10], [1, 0.13, -0.16, 0.36, 0, 0, 0]], // prettier-ignore
    leve: [0.16, 0.24, 0.87, 0.94, 0.63],
    // les deux mains s'ouvrent, l'arme bat des ailes et s'élève, un tour, puis elle revient se poser
    main(r, u, { av, boit, talon }) {
      r.nage = cloche(u, 0.17, 0.34, 0.56, 0.68);
      r.haut = 0.05 * r.nage + 0.014 * Math.sin(u * 62) * r.nage;
      r.lib = cloche(u, 0.14, 0.2, 0.56, 0.62);
      r.choc = 1.1 * coup(u, 0.645, 0.12);
      return { O: cloche(u, 0.6, 0.645, 0.68, 0.72), K: [[0, ...av], [0.12, ...av], [0.22, -0.13, -0.2, -0.14], [0.34, -0.15, -0.24, -0.1], [0.46, -0.13, -0.22, -0.12], [0.56, -0.15, -0.2, -0.08], [0.645, ...boit], [0.69, ...boit], [0.77, ...talon], [0.88, ...talon], [0.95, ...av], [1, ...av]] }; // prettier-ignore
    },
    // une grue par stade vole autour de l'arme
    orne: {
      monte(D, { inst }) {
        D.I = inst(grue(), matPapier(), 6);
        ['#ffffff', '#ff5a46', '#5470d8', '#ffc850', '#ffffff', '#ff5a46'].forEach((c, i) => D.I.setColorAt(i, new THREE.Color(c)));
      },
      vit(D, { k, t, stade, nage, agite }) {
        D.p ||= [0, 0, 0, 0, 0, 0];
        for (let i = 0; i < 6; i++) {
          D.p[i] += ((i <= stade || (nage > 0.1 && i < 6) ? 1 : 0) - D.p[i]) * 0.1;
          const a = t * (0.8 + 0.1 * i) + i * 1.7, R = 0.05 + 0.13 * nage, z0 = -0.14 - 0.02 * i; // prettier-ignore
          const p = V(mix(-0.095, 0, nage) + Math.cos(a) * R * 0.6, 0.05 + 0.016 * Math.sin(a * 1.3 + i) + Math.sin(a) * R * (0.3 + 0.8 * nage), z0 + Math.sin(a) * R * 1.4 * (1 - 0.4 * nage));
          mets(D.I, i, p, [0.026 * k * D.p[i], 0.026 * k * D.p[i] * (0.35 + 0.75 * Math.sin(t * 11 + i * 2)), 0.026 * k * D.p[i]], 0.1, Math.PI / 2 - a + 1.2 * (1 - nage), 0.25);
        }
      },
    },
    // les ailes : repliées en visant, ouvertes avec l'éveil ; elles battent à l'inspection et claquent au tir
    vit(g, e) {
      const u = g.userData, D = (u.vieS ||= { o: 0, c: 0 }); // prettier-ignore
      D.c = Math.max(e.choc, D.c - e.dt * 5);
      const but = ([0.12, 0.3, 0.5, 0.72][e.stade | 0] + 0.04 * Math.sin(e.t * 1.7) + (e.u >= 0 ? 0.35 * Math.sin(Math.PI * cl(e.u / 0.85)) : 0)) * (1 - 0.92 * e.vise) + e.nage * (0.5 + 0.55 * Math.sin(e.t * 9));
      D.o += (but - D.o) * (1 - Math.exp(-12 * e.dt));
      const o = D.o + 0.3 * D.c * (1 - e.vise);
      if (u.ailG) for (const [q, s] of [[u.ailG, -1], [u.ailD, 1]]) { q.position.x = s * (u.mag0 && !u.pump && u.muzzle > -0.3 ? 0.0165 : 0.0235); q.rotation.set(0.62 * e.vise, s * 0.55 * o, -s * 0.95 * o, 'ZYX'); q.scale.setScalar(1 - 0.45 * e.vise); } // prettier-ignore
    },
    /* Il devient papier, se plie sur lui-même, et une volée de grues s'en échappe. */
    fin: {
      tf: [0.5, 2.4],
      corps: corps('papier', { color: '#fbf4e4', roughness: 0.85 }, `vec3 q = vL * 9.0; q.x += q.y * 0.5; vec3 i = floor(q), w = fract(q); float h = step(1.0, w.x + w.y), id = hz3(i * 2.0 + h), b = min(min(min(w.x, w.y), min(1.0 - w.x, 1.0 - w.y)), abs(w.x + w.y - 1.0) * 0.7), l = 1.0 - smoothstep(0.0, 0.05, b);
        vec3 c = id < 0.62 ? vec3(0.96, 0.9, 0.78) : id < 0.84 ? vec3(0.76, 0.05, 0.03) : id < 0.93 ? vec3(0.025, 0.045, 0.19) : vec3(0.9, 0.52, 0.06); diffuseColor.rgb = c * (0.8 + 0.3 * hz3(i + 9.0)) * (1.0 - 0.45 * l); lE = c * (0.12 + 0.2 * fK); normal = normalize(normal + (vec3(hz3(i + h + 3.0), hz3(i + h + 5.0), hz3(i + h + 7.0)) - 0.5) * 0.7);`),
      grain: grue,
      matiere: matPapier,
      teinte: (i) => ['#ffffff', '#ff5a46', '#ffffff', '#5470d8', '#ffc850'][i % 5],
      avant(f, t, c, t1) {
        for (let i = 0; i < f.n; i++) {
          if (i > 11) { rien(f.I, i); continue; } // prettier-ignore
          const q = sort(part(t, 0.1 + i * 0.02, t1)), a = i * 2.4 + t * 6, r = 0.35 + 0.2 * q; // prettier-ignore
          mets(f.I, i, V(c.x + Math.cos(a) * r, c.y - 0.5 + (i / 12) * 1.1, c.z + Math.sin(a) * r), [0.14 * q, 0.14 * q * (0.4 + 0.7 * Math.sin(t * 24 + i)), 0.14 * q], 0, -a, 0);
        }
      },
      apres(f, q, c0, reste) {
        for (let i = 0; i < f.n; i++) {
          if (i > 27) { rien(f.I, i); continue; } // prettier-ignore
          const a = i * 2.4 + 3 + q * 1.1, r = 0.3 + 1.7 * q * (0.6 + 0.6 * h1(i)), s = 0.17 * reste * (0.75 + 0.5 * h1(i * 5)) * sort(q * 6 + (i < 12 ? 1 : 0)); // prettier-ignore
          mets(f.I, i, V(c0.x + Math.cos(a) * r, c0.y - 0.5 + (i / 28) * 1.1 + 1.25 * q * (0.6 + 0.7 * h1(i * 3)), c0.z + Math.sin(a) * r), [s, s * (0.4 + 0.75 * Math.sin(q * 20 + i * 2)), s], 0.25, -a - 0.6, 0.3 * Math.sin(i));
        }
      },
    },
    bras: {
      e: 'vec2 tq=vec2(an*2.4,y*24.);tq.x+=tq.y*.5;vec2 iq=floor(tq),fq=fract(tq);float hq=step(1.,fq.x+fq.y),yq=((iq.y+.5+(hq-.5)*.35)/24.)-.75+(x<0.?.05:0.);e=uZ.x-yq+(hz(vec3(iq*2.+hq,cote))-.5)*.2;e0=-1.;',
      k: 'vec2 tq=vec2(an*2.4,y*24.);tq.x+=tq.y*.5;vec2 iq=floor(tq),fq=fract(tq);float hq=step(1.,fq.x+fq.y),nq=hz(vec3(iq*2.+hq,cote+3.)),bq=min(min(min(fq.x,fq.y),min(1.-fq.x,1.-fq.y)),abs(fq.x+fq.y-1.)*.7);K=nq<.66?vec3(.95,.88,.75):nq<.86?vec3(.74,.045,.025):nq<.94?vec3(.02,.04,.17):vec3(.88,.5,.05);K*=.76+.34*hz(vec3(iq*2.+hq,cote+9.));K*=1.-.45*(1.-smoothstep(0.,.05,bq));L=vec3(.9,.2,.1);mzR=.8;mzM=0.;mzE=K*.08;bord*=.2;',
    },
  },
};
export const OSF = OS;
export { cacheArmes };
