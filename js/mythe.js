/* Ce qu'une arme légendaire gagne en étant jouée : traçantes, effet d'élimination, ornements qui s'éveillent, inspection.
   Les niveaux se gagnent en jouant, jamais avec de l'argent, et tout ici n'est que de l'apparence :
   les ornements restent hors de la ligne de mire et se replient dès qu'on vise ; les traçantes d'un adversaire gardent leur couleur d'alerte. */
import * as THREE from 'three';
import { DUREE } from './inspecte.js';
import { duree } from './inspections.js';
import { STYLES, OSF } from './styles.js';
import { compagnon } from './secret.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  sm = (t) => ((t = cl(t)), t * t * (3 - 2 * t)),
  part = (u, a, b) => cl((u - a) / (b - a)),
  cloche = (u, a, b, c, d) => sm(part(u, a, b)) * (1 - sm(part(u, c, d))),
  sort = (t) => 1 - (1 - cl(t)) ** 3,
  PI2 = Math.PI * 2,
  rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---------- niveaux ----------
export const SEUILS = [0, 15, 40, 80, 150]; // éliminations avec l'arme ; un vrai joueur compte pour trois
export const GAINS = ['Recharge et sons', 'Traçantes', 'Effet d’élimination', 'Éveil : l’arme et tes mains changent', 'Mythique : inspection'];
export const niveau = (n) => SEUILS.filter((s) => n >= s).length;
export const EVEIL = 2, // éliminations dans la partie pour passer au stade suivant
  STADES = 3;
// l'état d'une arme tient dans un nombre : niveau × 10 + stade d'éveil
export const nivDe = (c) => Math.floor((c || 0) / 10),
  stadeDe = (c) => (c || 0) % 10;

// ---------- traçantes ----------
export const TRACE = {
  prisme: { c: ['#ff6ad5', '#6fe0ff', '#a98bff'], eclat: ['#ff4fc3', '#35d6ff'], feu: ['#ffd6ff', '#7fb4ff', '#ff7ad9'] },
  dorure: { c: ['#ffc23d'], eclat: ['#ffd36b', '#ff9a1c'], feu: ['#fff0b8', '#ffb52e', '#ffd56a'] },
  abysse: { c: ['#4fe3ff', '#38b6ff'], eclat: ['#8df6ff', '#2f8bff'], feu: ['#d6fbff', '#2fb8ff', '#63f0ff'] },
  ultime: { c: ['#ffd9a0', '#ffffff', '#ff9a4a'], eclat: ['#ffe9c8', '#ff8a2e'], feu: ['#fff6e6', '#ff9a3c', '#ffcf8a'] },
  contretemps: { c: ['#5cffc0', '#c9ffe9'], eclat: ['#5cffc0', '#ffffff'], feu: ['#e4fff5', '#2dffa8', '#8affd6'] },
  ...Object.fromEntries(Object.entries(STYLES).map(([n, s]) => [n, s.trace])),
};

// ---------- ornements ----------
let F = null,
  M = null;
const formes = () => {
  if (F) return F;
  // plume : une lame fine, couchée vers l'arrière
  const p = new THREE.Shape();
  p.moveTo(0, 0);
  p.bezierCurveTo(0.12, 0.13, 0.55, 0.16, 1, 0.02);
  p.bezierCurveTo(0.7, -0.03, 0.3, -0.09, 0, 0);
  const plume = new THREE.ExtrudeGeometry(p, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 10 });
  plume.rotateY(-Math.PI / 2); // la longueur va vers +z, l'arrière de l'arme
  F = { cristal: new THREE.OctahedronGeometry(1, 0).scale(0.22, 0.22, 1).translate(0, 0, 0.55), plume, anneau: new THREE.TorusGeometry(1, 0.09, 8, 40), perle: new THREE.SphereGeometry(1, 10, 8), boule: new THREE.SphereGeometry(1, 40, 26), cloche: new THREE.SphereGeometry(1, 18, 10, 0, PI2, 0, Math.PI * 0.56) };
  return F;
};
const mats = () =>
  (M ||= {
    cristal: new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.3, roughness: 0.05, flatShading: true, emissive: '#5a6bff', emissiveIntensity: 0.25 }),
    or: new THREE.MeshStandardMaterial({ color: '#ffbe48', metalness: 0.65, roughness: 0.18, emissive: '#ff9a1c', emissiveIntensity: 0.35, side: THREE.DoubleSide }),
    lueur: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    voile: new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { c: { value: new THREE.Color('#1fc4ff') } },
      vertexShader: 'varying vec3 n, p; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); p = q.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'uniform vec3 c; varying vec3 n, p; void main() { float f = pow(max(0.0, 1.0 - abs(dot(normalize(n), normalize(-p)))), 1.6); gl_FragColor = vec4(c * (0.85 + f), 0.42 + f * 0.58); }',
    }),
    voile2: new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { c: { value: new THREE.Color('#ff62e0') } },
      vertexShader: 'varying vec3 n, p; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); p = q.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'uniform vec3 c; varying vec3 n, p; void main() { float f = pow(max(0.0, 1.0 - abs(dot(normalize(n), normalize(-p)))), 1.6); gl_FragColor = vec4(c * (0.85 + f), 0.42 + f * 0.58); }',
    }),
    bulle: new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { c: { value: new THREE.Color('#7fe9ff') } },
      vertexShader: 'varying vec3 n, p; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); p = q.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'uniform vec3 c; varying vec3 n, p; void main() { float f = pow(max(0.0, 1.0 - abs(dot(normalize(n), normalize(-p)))), 1.6); gl_FragColor = vec4(c * (0.85 + f), 0.05 + f * f * 0.75); }',
    }),
  });
const O = new THREE.Object3D(),
  _c = new THREE.Color(),
  NUL = new THREE.Matrix4().makeScale(0, 0, 0);
function monteOrn(g, style) {
  const u = g.userData;
  if (u.ornS === style) return u.orn;
  if (u.orn) {
    g.remove(u.orn);
    u.orn.userData.libre();
  }
  u.ornS = style;
  u.orn = null;
  if (!style) return null;
  const G = new THREE.Group(),
    f = formes(),
    m = mats(),
    [f0, f1] = (u.boite || [-30, 40, -12, 9]).map((v) => v / 100),
    L = f1 - f0,
    court = L < 0.4,
    inst = (geo, mat, n) => {
      const I = new THREE.InstancedMesh(geo, mat, n);
      I.frustumCulled = false;
      I.userData.keep = true;
      for (let i = 0; i < n; i++) I.setMatrixAt(i, NUL);
      G.add(I);
      return I;
    },
    D = (G.userData = { t: 0, k: 0, L: [], libre: () => (G.children.forEach((q) => q.dispose?.()), G.userData.libreS?.()) }),
    r = rng(91),
    x0 = court ? 0.0165 : 0.0225;
  if (STYLES[style]) STYLES[style].orne.monte(D, { G, inst, court, u, r });
  else if (style === 'prisme') {
    // grappes de cristaux sur les flancs, couchées vers l'arrière
    const n = court ? 14 : 26,
      I = (D.I = inst(f.cristal, m.cristal, n));
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1,
        gr = court ? 0 : i % 6 < 3 ? 0 : 1, // boîtier, puis garde-main
        z = court ? 0.035 - r() * 0.075 : gr ? -0.16 - r() * 0.15 : 0.06 - r() * 0.15;
      D.L.push({ p: V(s * x0, (court ? 0.046 : 0.034) + r() * 0.028, z), d: V(s * (0.55 + r() * 0.5), r() * 0.5 - 0.12, 0.5 + r() * 0.8).normalize(), l: (court ? 0.026 : 0.042) * (0.55 + r() * 0.75), r: r(), a: r() * 6 });
      I.setColorAt(i, _c.set(['#ff7ad9', '#6fdcff', '#a88bff', '#ffffff'][i % 4]));
    }
  } else if (style === 'dorure') {
    // une paire d'ailes repliées le long du boîtier, une couronne qui tourne à la bouche
    const n = court ? 10 : 14;
    D.I = inst(f.plume, m.or, n);
    D.C = new THREE.Mesh(f.anneau, m.or);
    D.B = inst(f.perle, m.or, 6);
    D.C.userData.keep = true;
    G.add(D.C);
    for (let i = 0; i < n; i++) D.L.push({ s: i % 2 ? 1 : -1, k: (i >> 1) / (n / 2 - 1), l: court ? 0.07 : 0.128 });
  } else {
    // tentacules lumineux sous l'arme, et une petite méduse qui l'accompagne
    D.nb = court ? 4 : 6;
    D.I = inst(f.perle, m.lueur, D.nb * 9 + 75);
    for (let i = 0; i < D.nb; i++) D.L.push({ p: V((i % 2 ? 1 : -1) * 0.012, court ? 0.012 : 0.018, court ? 0.015 - i * 0.03 : 0.1 - i * 0.075), a: r() * 6, l: 0.75 + r() * 0.5 });
    for (let i = 0; i < D.nb * 9 + 75; i++) D.I.setColorAt(i, _c.set(i >= D.nb * 9 ? ((i - D.nb * 9) % 30 < 15 ? '#5ff2ff' : '#ff8cf0') : i % 9 < 5 ? '#3fdcff' : '#ff7ae8'));
    D.C = Array.from({ length: 5 }, (_, i) => {
      const q = new THREE.Mesh(f.cloche, i % 2 ? m.voile2 : m.voile);
      q.userData.keep = true;
      G.add(q);
      return q;
    });
  }
  D.court = court;
  D.x0 = x0;
  g.add(G);
  return (u.orn = G);
}
/* stade : 0 à 3, -1 si l'arme n'a pas encore ses ornements ; vise : 0 à 1, les ornements se replient ; agite : recharge ou inspection. */
export function ornements(g, style, stade, vise, t, dt, agite = 0, nage = 0, choc = 0) {
  if (style === 'ultime' || g.userData.ast) compagnon(g, style === 'ultime', stade, vise, t, dt, nage);
  const G = monteOrn(g, stade >= 0 && style !== 'contretemps' && style !== 'ultime' ? style : null); // la collection a ses propres pièces mobiles
  if (!G) return;
  const D = G.userData,
    but = [0.42, 0.62, 0.82, 1][stade] * (1 - 0.8 * vise);
  D.k += (but - D.k) * (1 - Math.exp(-6 * dt));
  if (D.st != null && stade > D.st) D.pop = 1;
  D.st = stade;
  D.pop = Math.max(0, (D.pop || 0) - dt * 1.6);
  const k = D.k * (1 + 0.35 * Math.sin(D.pop * Math.PI)),
    I = D.I;
  G.visible = k > 0.1;
  if (!G.visible) return;
  if (STYLES[style]) STYLES[style].orne.vit(D, { k, t, dt, stade, agite, nage, vise, choc, d: g.userData });
  else if (style === 'prisme') {
    D.L.forEach((c, i) => {
      const e = cl(k * 1.5 - c.r * 0.55) * (1 + 0.05 * Math.sin(t * 1.8 + c.a));
      O.position.copy(c.p);
      O.lookAt(c.d.x + c.p.x, c.d.y + c.p.y, c.d.z + c.p.z);
      O.rotateZ(c.a);
      O.scale.setScalar(Math.max(1e-4, c.l * e));
      O.updateMatrix();
      I.setMatrixAt(i, O.matrix);
    });
  } else if (style === 'dorure') {
    const ouvre = sm(k) * 0.75 + 0.35 * agite + 0.05 * Math.sin(t * 2.2);
    D.L.forEach((c, i) => {
      O.position.set(c.s * D.x0, D.court ? 0.05 : 0.044, D.court ? 0.015 : -0.005 - c.k * 0.012);
      O.rotation.set(-(0.05 + c.k * 0.95 * ouvre), c.s * (0.12 + 0.42 * ouvre * (0.5 + c.k * 0.5)), 0, 'YXZ');
      O.scale.setScalar(c.l * (0.55 + 0.45 * k) * (1 - 0.32 * c.k));
      O.updateMatrix();
      I.setMatrixAt(i, O.matrix);
    });
    const z = g.userData.muzzle + (D.court ? 0.012 : 0.05),
      R = (D.court ? 0.017 : 0.026) * k;
    D.C.position.set(0, g.userData.my, z);
    D.C.scale.setScalar(Math.max(1e-4, R));
    for (let i = 0; i < 6; i++) {
      const a = t * 1.4 + (i / 6) * PI2;
      O.position.set(Math.cos(a) * R, g.userData.my + Math.sin(a) * R, z);
      O.rotation.set(0, 0, a);
      O.scale.set(R * 0.34, R * 0.13, R * 0.13);
      O.updateMatrix();
      D.B.setMatrixAt(i, O.matrix);
    }
    D.B.instanceMatrix.needsUpdate = true;
  } else {
    O.rotation.set(0, 0, 0);
    let n = 0;
    for (const c of D.L)
      for (let j = 0; j < 9; j++) {
        const q = j / 8,
          l = (D.court ? 0.06 : 0.12) * c.l * k;
        O.position.set(c.p.x + Math.sin(t * 2.1 + c.a + q * 3.4) * 0.022 * q * k, c.p.y - l * q * 0.75, c.p.z + l * q * 0.85 + Math.cos(t * 1.7 + c.a + q * 3) * 0.016 * q * k);
        O.scale.setScalar(Math.max(1e-4, 0.0082 * (1 - q * 0.72) * k));
        O.updateMatrix();
        I.setMatrixAt(n++, O.matrix);
      }
    // la méduse : elle pulse, elle flotte bas, contre l'arme, sans boucher la vue à gauche ; à l'inspection, quatre autres la rejoignent et tournent autour
    D.C.forEach((q, m_) => {
      const tt = t + m_ * 1.7,
        b = Math.sin(tt * 3.1),
        s = (D.court ? 0.015 : 0.022) * k * (m_ ? 1.5 : cl(1 - 1.6 * vise)) * (m_ ? nage * (0.8 + m_ * 0.12) : stade > 0 ? 1 + 0.35 * nage : 0),
        an = tt * 0.9 + (m_ * PI2) / 4,
        R = D.court ? 0.13 : 0.17,
        P = m_
          ? V(Math.cos(an) * R, 0.05 + Math.sin(an) * R * 0.8, (D.court ? 0 : -0.08) + Math.sin(an * 1.7) * (D.court ? 0.07 : 0.24))
          : V(-(D.court ? 0.06 : 0.076) - 0.006 * Math.sin(t * 0.9), (D.court ? 0 : 0.002) + 0.008 * Math.sin(t * 1.3), (D.court ? -0.01 : -0.035) + 0.016 * Math.sin(t * 0.7));
      q.visible = s > 0.002;
      q.position.copy(P);
      q.scale.set(s * (1 - 0.13 * b) + 1e-5, s * (1 + 0.16 * b) + 1e-5, s * (1 - 0.13 * b) + 1e-5);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 3; j++) {
          const a = (i / 5) * PI2 + 0.3;
          O.position.set(P.x + Math.cos(a) * s * 0.55, P.y - s * (0.3 + j * 0.62) * (1 + 0.1 * b), P.z + Math.sin(a) * s * 0.55 + Math.sin(tt * 3 + j + i) * s * 0.14);
          O.scale.setScalar(Math.max(1e-5, s * 0.14 * (1 - j * 0.22)));
          O.updateMatrix();
          I.setMatrixAt(n++, O.matrix);
        }
    });
  }
  I.instanceMatrix.needsUpdate = true;
}

// ---------- inspection ----------
export const INSP = (style, cle) => (!style && duree(cle)) || DUREE[style || '']; // secondes
// écarte les pièces de l'arme, chaque matière dans sa direction
const ECART = { skin: [0, 0.075, 0], sub: [0, -0.085, 0.02], dark: [0, 0.02, 0.13], steel: [0, 0.01, -0.16], acc: [0.085, 0.045, 0], gold: [0.1, 0.01, 0.03], rub: [0, -0.15, 0.05], lens: [0, 0.17, 0], verre: [0, 0.17, 0], oeil: [0, 0.17, 0] };
// la matière de la poignée : elle reste dans la main, ce sont les autres pièces qui s'écartent
const poignee = (g) => {
  const N = {},
    v = V();
  g.traverse((q) => {
    if (!q.isMesh || q.isInstancedMesh || !ECART[q.userData.slot] || (q.parent !== g && q.parent?.parent !== g)) return;
    const P = q.geometry.attributes.position;
    let n = 0;
    for (let i = 0; i < P.count; i++) n += v.fromBufferAttribute(P, i).y < -0.03 && v.y > -0.12 && v.z > 0.01 && v.z < 0.09;
    N[q.userData.slot] = (N[q.userData.slot] || 0) + n;
  });
  const k = Object.keys(N).sort((a, b) => N[b] - N[a])[0];
  return N[k] ? ECART[k] : [0, 0, 0];
};
export function eclate(g, e, t) {
  if (!e && !g.userData.ecl) return;
  g.userData.ecl = e > 0;
  const p = (g.userData.poignee ||= poignee(g));
  g.traverse((q) => {
    const d = q.isMesh && !q.isInstancedMesh && ECART[q.userData.slot];
    if (!d || q.parent?.parent !== g && q.parent !== g) return;
    q.position.set(d[0] - p[0], d[1] - p[1], d[2] - p[2]).multiplyScalar(e);
    if (d !== p) q.position.y += e * 0.006 * Math.sin(t * 2.4 + d[2] * 40);
  });
}

// ---------- élimination ----------
const NG = 46,
  finales = [];
let mFin = null;
const matFin = () =>
  (mFin ||= {
    prisme: new THREE.MeshStandardMaterial({ color: '#cfd6ff', metalness: 0.35, roughness: 0.06, flatShading: true, emissive: '#7a5cff', emissiveIntensity: 0.45 }),
    dorure: new THREE.MeshStandardMaterial({ color: '#ffbf4a', metalness: 0.7, roughness: 0.16, emissive: '#ff9418', emissiveIntensity: 0.4 }),
    ultime: null, // une matière par corps : voir gouffre
    contretemps: new THREE.MeshStandardMaterial({ color: '#f2f7f7', metalness: 0.05, roughness: 0.12, emissive: '#17d98c', emissiveIntensity: 0.3 }),
    abysse: new THREE.MeshStandardMaterial({ color: '#052c7c', metalness: 0.2, roughness: 0.06, emissive: '#0b57d0', emissiveIntensity: 0.35 }),
  });
const grain = { prisme: () => formes().cristal, dorure: () => formes().perle, abysse: () => formes().perle, ultime: () => formes().perle, contretemps: () => (gEclat ||= new THREE.CylinderGeometry(1, 1, 0.3, 5)) },
  gMat = { prisme: () => mats().cristal, dorure: () => matFin().dorure, abysse: () => matFin().abysse, ultime: () => (mUlt ||= new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })), contretemps: () => (mEclat ||= new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.14, flatShading: true, emissive: '#18ffa0', emissiveIntensity: 0.22 })) };
let mUlt = null;
/* Le corps devient noir, son contour s'embrase, et tout tombe vers un point au milieu du buste. */
const gouffre = () => {
  const a = new THREE.MeshStandardMaterial({ color: '#010102', roughness: 1, metalness: 0 }),
    U = { k: { value: 0 }, c: { value: V() } };
  a.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { fK: U.k, fC: U.c });
    s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float fK; uniform vec3 fC;\nvoid main() {').replace('#include <project_vertex>', `
  vec4 mw = modelMatrix * vec4(transformed, 1.0); vec3 dc = mw.xyz - fC; float l = length(dc), q = clamp(fK * 2.1 - l * 0.9, 0.0, 1.0); q = q * q * (3.0 - 2.0 * q);
  float an = q * 3.4, cs = cos(an), sn = sin(an); dc.xz = mat2(cs, sn, -sn, cs) * dc.xz; mw.xyz = fC + dc * (1.0 - q * 0.985);
  vec4 mvPosition = viewMatrix * mw; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float f = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); totalEmissiveRadiance += mix(vec3(1.0, 0.45, 0.1), vec3(1.0, 0.9, 0.7), pow(max(f, 0.0), 4.0)) * pow(max(f, 0.0), 2.4) * 2.6; }`);
  };
  a.customProgramCacheKey = () => 'gouffre';
  a.userData.U = U;
  return a;
};
let gEclat = null,
  mEclat = null;
/* Or et eau : le corps fond. Tout ce qui dépasse la hauteur h s'affaisse et s'étale, avec des coulures ; il finit en flaque. */
const FLAQUE = { dorure: 1, abysse: 1 };
const fond = (style) => {
  const a = matFin()[style].clone(),
    U = { h: { value: 3 }, y0: { value: 0 }, c: { value: V() }, t: { value: 0 } };
  a.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { fH: U.h, fY: U.y0, fC: U.c, fT: U.t });
    s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float fH, fY, fT; uniform vec3 fC;\nvoid main() {').replace('#include <project_vertex>', `
  vec4 mw = modelMatrix * vec4(transformed, 1.0);
  float hh = max(mw.y - fY, 0.0), an = atan(mw.z - fC.z, mw.x - fC.x), co = fH * (1.0 + 0.3 * sin(an * 5.0 + mw.y * 3.0) + 0.16 * sin(an * 11.0 + 1.7)), av = clamp(1.0 - fH / 1.9, 0.0, 1.0);
  float nh = co * tanh(hh / max(co, 0.001));
  mw.xz = fC.xz + (mw.xz - fC.xz) * (1.0 + 1.1 * av * av * (1.0 - nh / 2.0)) + vec2(sin(mw.y * 9.0 + fT * 7.0), cos(mw.y * 8.0 + fT * 6.0)) * 0.018 * av;
  mw.y = fY + nh;
  vec4 mvPosition = viewMatrix * mw; gl_Position = projectionMatrix * mvPosition;`);
  };
  a.customProgramCacheKey = () => 'fonte';
  a.userData.U = U;
  return a;
};
let gFlaques = null;
// trois flaques au contour irrégulier, bombées, avec leurs éclaboussures autour
const flaques = () =>
  (gFlaques ||= [3, 17, 58].map((graine) => {
    const r = rng(graine),
      P = [],
      N_ = [],
      ix = [],
      goutte = (cx, cz, R, ep, onde) => {
        const n = onde ? 72 : 18,
          m_ = 6,
          b = P.length / 3,
          f = [...Array(5)].map((_, k) => [k + 2, r() * 6.28, (0.16 / (k + 1.2)) * (0.6 + r())]),
          ray = (a) => R * (onde ? 1 + f.reduce((s, [k, p, q]) => s + q * Math.sin(a * k + p), 0) : 1 + 0.12 * Math.sin(a * 2 + graine));
        for (let j = 0; j <= m_; j++)
          for (let i = 0; i < n; i++) {
            const a = (i / n) * PI2,
              q = j / m_,
              e = q ** 0.6, // plus de points près du bord
              rr = ray(a) * e;
            P.push(cx + Math.cos(a) * rr, ep * Math.sqrt(Math.max(0, 1 - e ** 5)), cz + Math.sin(a) * rr);
            const pe = 0.9 * e ** 7;
            const l = Math.hypot(pe, 1);
            N_.push((Math.cos(a) * pe) / l, 1 / l, (Math.sin(a) * pe) / l);
            if (j < m_) { const A = b + j * n + i, B = b + j * n + ((i + 1) % n); ix.push(A, B, A + n, B, B + n, A + n); } // prettier-ignore
          }
      };
    goutte(0, 0, 0.62, 0.028, true);
    for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 0.78 + r() * 0.42; goutte(Math.cos(a) * d, Math.sin(a) * d, 0.03 + r() * 0.075, 0.014, false); } // prettier-ignore
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N_, 3));
    g.setIndex(ix);
    return g;
  }));
// la surface vit : des ronds s'écartent du centre et se calment, puis elle devient lisse
const matFlaque = (style) => {
  const o = style === 'dorure',
    a = new THREE.MeshPhysicalMaterial({ color: o ? '#ffb02e' : '#04246e', metalness: o ? 0.65 : 0.1, roughness: o ? 0.14 : 0.04, clearcoat: 1, clearcoatRoughness: 0.03, emissive: o ? '#ff9418' : '#0a3fae', emissiveIntensity: o ? 0.26 : 0.25, transparent: true, opacity: o ? 1 : 0.95, side: THREE.DoubleSide }), // prettier-ignore
    T = { value: 0 };
  a.onBeforeCompile = (s) => {
    s.uniforms.fT = T;
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vF; varying vec3 vNf;\nvoid main() { vF = position.xz; vNf = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'uniform float fT; varying vec2 vF; varying vec3 vNf;\nvoid main() {')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float d = length(vF), k = exp(-fT * 0.9) * 0.55 + 0.05; vec2 q = normalize(vF + 1e-4) * cos(d * ${o ? '26.0' : '42.0'} - fT * ${o ? '6.0' : '11.0'}) * k * smoothstep(0.0, 0.12, d)
      + vec2(cos(vF.x * 13.0 + vF.y * 5.0 + fT * 1.6), cos(vF.y * 11.0 - vF.x * 6.0 - fT * 1.3)) * 0.07;
    normal = normalize(normal + (viewMatrix * vec4(-q.x, 0.0, -q.y, 0.0)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float f = max(0.0, 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)))); totalEmissiveRadiance += ${o ? 'vec3(1.0, 0.72, 0.25)' : 'vec3(0.35, 0.9, 1.0)'} * (pow(f, 3.0) * ${o ? '0.45' : '0.3'} + ${o ? '0.0' : 'smoothstep(0.62, 0.25, normalize(vNf).y) * 1.1'} + ${o ? '0.0' : 'smoothstep(0.86, 1.0, sin(vF.x * 21.0 + sin(vF.y * 17.0 + fT * 1.7) * 1.6) * sin(vF.y * 19.0 + sin(vF.x * 15.0 - fT * 1.3) * 1.6)) * 0.9'}); }`);
  };
  a.customProgramCacheKey = () => 'flaque' + style;
  a.userData.T = T;
  return a;
};
/* Le corps prend la matière de l'arme, puis part en cristaux, fond en flaque d'or ou d'eau, ou se fige en morceaux suspendus.
   m : personnage touché, sol(x, z, y) : hauteur du sol, vivant() : vrai dès qu'il est de retour en jeu. */
export function finale(scene, m, style, sol, vivant) {
  if (!m || finales.some((f) => f.m === m)) return;
  const peau = [];
  m.root.traverse((q) => q.userData.skin && peau.push([q, q.material]));
  if (!peau.length) return;
  const SF = STYLES[style]?.fin,
    I = SF ? new THREE.InstancedMesh(SF.grain(), SF.matiere(), NG) : new THREE.InstancedMesh(grain[style](), gMat[style](), NG);
  I.frustumCulled = false;
  for (let i = 0; i < NG; i++) {
    I.setMatrixAt(i, NUL);
    if (SF?.teinte) I.setColorAt(i, _c.set(SF.teinte(i)));
    if (style === 'contretemps') I.setColorAt(i, _c.set(i < 12 ? '#3dffb2' : i % 3 ? '#ffffff' : '#39434b'));
    if (style === 'prisme') I.setColorAt(i, _c.set(['#ff7ad9', '#6fdcff', '#a88bff', '#ffffff'][i % 4]));
  }
  scene.add(I);
  const f = { m, style, peau, I, t: 0, sol, vivant, L: [], scene, fl: null, n: NG };
  if (SF) f.mat = SF.corps();
  if (FLAQUE[style]) {
    f.mat = fond(style);
    f.fl = new THREE.Mesh(flaques()[(finales.length + Math.floor(Math.random() * 3)) % 3], matFlaque(style));
    f.fl.rotation.y = Math.random() * PI2;
    f.fl.visible = false;
    f.fl.receiveShadow = true;
    scene.add(f.fl);
  }
  if (style === 'ultime') {
    f.mat = gouffre();
    for (let i = 0; i < NG; i++) I.setColorAt(i, _c.set(i ? (i % 3 ? '#ffb468' : '#fff4de') : '#000000'));
  }
  finales.push(f);
}
const TF = { prisme: [0.5, 1.9], dorure: [1.05, 4.2], abysse: [0.85, 4], contretemps: [0.2, 1.75], ultime: [0.62, 1.7], ...Object.fromEntries(Object.entries(STYLES).map(([n, s]) => [n, s.fin.tf])) }; // [le corps se défait, tout est fini]
const rend = (f) => {
  for (const [q, a] of f.peau) q.material = a;
  f.arme?.forEach((q) => (q.visible = true));
  f.arme = null;
};
export function majFinales(dt) {
  for (let n = finales.length - 1; n >= 0; n--) {
    const f = finales[n],
      [t1, t2] = TF[f.style];
    f.t += dt;
    const t = f.t,
      mort = !f.m.root.parent; // personnage refait entre-temps
    // il est de retour en jeu : son corps lui est rendu tout de suite, la flaque, elle, finit de sécher
    if ((f.vivant() || mort) && !f.rendu) {
      f.rendu = true;
      rend(f);
      if (f.cache && !mort) f.m.root.visible = true;
    }
    if ((f.rendu && !(f.fl && f.cache && t < t2)) || t > t2 + 3) {
      if (!f.rendu) {
        rend(f);
        if (f.cache && !mort) f.m.root.visible = true;
      }
      f.scene.remove(f.I);
      f.I.dispose();
      if (f.fl) {
        f.scene.remove(f.fl);
        f.fl.material.dispose();
      }
      f.mat?.dispose();
      finales.splice(n, 1);
      continue;
    }
    if (t > 0.05 && t - dt <= 0.05 && !f.rendu) for (const p of f.peau) p[0].material = f.mat || matFin()[f.style];
    const c = f.rendu ? f.c0 || V() : f.m.b.chest.getWorldPosition(V());
    const SF = STYLES[f.style]?.fin;
    if (SF && !f.cache && !f.rendu) {
      f.mat.userData.U.k.value = part(t, 0.05, t1);
      f.mat.userData.U.t.value = t;
      if (t < t1) SF.avant(f, t, c, t1);
    }
    if (f.style === 'prisme' && t < t1) {
      // des cristaux percent la peau avant que tout éclate
      const O_ = ['head', 'chest', 'chest', 'chest'];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * PI2,
          p = f.m.b[O_[i % 4]]?.getWorldPosition(V()) || c,
          d = V(Math.cos(a), 0.5 * Math.sin(i * 2.7), Math.sin(a)).normalize();
        O.position.copy(p).addScaledVector(d, 0.08);
        O.lookAt(O.position.clone().add(d));
        O.scale.setScalar(0.34 * sort((t - 0.06) / 0.3) * (0.6 + (i % 5) * 0.12) + 1e-4);
        O.updateMatrix();
        f.I.setMatrixAt(i, O.matrix);
      }
    }
    if (f.style === 'ultime') {
      const c1 = (f.c1 ||= c.clone());
      if (!f.cache) c1.lerp(c, 0.4);
      const u = part(t, 0.12, t1),
        fin = part(t, t1 + 0.2, t1 + 0.42);
      f.mat.userData.U.k.value = u ** 1.7;
      f.mat.userData.U.c.value.copy(c1);
      if (u > 0.5 && !f.arme && !f.rendu) (f.arme = Object.values(f.m.guns || {}).map((q) => q[0])).forEach((q) => (q.visible = false));
      for (let i = 0; i < NG; i++) {
        const a = i * 2.4,
          s = 0.6 + ((i * 7) % 10) / 12,
          ex = part(t, t1 + 0.3, t1 + 0.95);
        if (!i) O.position.copy(c1), O.scale.setScalar(Math.max(1e-4, 0.2 * sm(part(t, 0.2, t1)) * (1 - fin)));
        else if (ex <= 0) { const r = 0.24 + (1.5 - 1.25 * sm(u)) * (((i * 13) % 9) / 9), w = a + t * (5 + 9 * u); O.position.set(c1.x + Math.cos(w) * r, c1.y + Math.sin(w * 0.9 + i) * r * 0.28, c1.z + Math.sin(w) * r); O.scale.setScalar(0.013 * s * sm(u * 3) * (1 - fin * 0.5)); } // prettier-ignore
        else { const r = 0.1 + 2 * sort(ex); O.position.set(c1.x + Math.cos(a) * r, c1.y + 0.05 * Math.sin(i), c1.z + Math.sin(a) * r); O.scale.setScalar(Math.max(1e-4, 0.017 * s * (1 - ex))); } // prettier-ignore
        O.rotation.set(0, 0, 0);
        O.updateMatrix();
        f.I.setMatrixAt(i, O.matrix);
      }
    }
    if (f.fl) {
      if (!f.cache && !f.rendu) {
        // il s'affaisse : le sommet descend de plus en plus vite, la flaque le devance un peu
        const u = part(t, 0.1, t1);
        f.y0 = f.sol(c.x, c.z, c.y + 0.2);
        f.c0 = V(c.x, f.y0, c.z);
        // ses armes disparaissent quand il n'est plus assez haut pour les tenir
        if (u > 0.45 && !f.arme) (f.arme = Object.values(f.m.guns || {}).map((q) => q[0])).forEach((q) => (q.visible = false));
        const U = f.mat.userData.U;
        U.h.value = Math.max(0.012, 1.95 * (1 - u ** 1.35) ** 1.25);
        U.y0.value = f.y0 + 0.012;
        U.c.value.copy(c);
        U.t.value = t;
        f.fl.position.set(c.x, f.y0 + 0.008, c.z);
      }
      const n = sort(part(t, t1 * 0.38, t1 * 1.45)) * (1 + 0.06 * Math.sin(Math.min(9, t * 7)) * Math.exp(-2.2 * Math.max(0, t - t1))),
        sec = 1 - sm(part(t, t2 - 0.8, t2));
      f.fl.visible = n > 0.02 && !!f.c0 && sec > 0;
      f.fl.scale.set(Math.max(1e-3, 1.6 * n * (0.25 + 0.75 * sec)), Math.max(1e-3, sec * (1.6 - 0.6 * part(t, t1, t1 + 0.7))), Math.max(1e-3, 1.6 * n * (0.25 + 0.75 * sec)));
      f.fl.material.userData.T.value = Math.max(0, t - t1 * 0.6);
    }
    if (t >= t1 && !f.cache && !f.rendu) {
      f.cache = true;
      const B = OSF.map((k) => f.m.b[k]).filter(Boolean);
      for (let i = 0; i < NG; i++) {
        const p = (B[i % B.length] || f.m.b.chest).getWorldPosition(V()).add(V((Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.16)),
          d = p.clone().sub(c).setY(0).normalize(),
          k = 1;
        f.L.push({ p, v: V(d.x * (0.6 + Math.random() * 2.2) * k, 1.4 * Math.random() * k + 0.5, d.z * (0.6 + Math.random() * 2.2) * k), a: Math.random() * 6, w: 6 + Math.random() * 12, s: 0.6 + Math.random() * 0.8, y: f.sol(p.x, p.z, p.y + 0.3) });
      }
      rend(f);
      f.m.root.visible = false;
    }
    if (f.cache && f.style !== 'ultime') {
      const q = t - t1,
        fin = part(t, t2 - 0.5, t2);
      f.c0 ||= c.clone();
      if (SF) SF.apres(f, q, f.c0, 1 - fin);
      else f.L.forEach((g, i) => {
        if (f.style === 'contretemps') {
          /* Tout éclate, puis le temps s'arrête : les morceaux restent suspendus. Un cadran fait un tour, et tout est ravalé d'un coup. */
          const ex = sort(q / 0.22) + 0.05 * q,
            re = part(q, 1.0, 1.36) ** 3;
          if (i < 12) {
            const a = i * 0.5236 - Math.floor(q * 16) * 0.2618,
              r = 0.95 * sort(q / 0.3) * (1 - re);
            // à plat autour de lui : on le lit comme une horloge, d'où qu'on regarde
            O.position.set(f.c0.x + Math.sin(a) * r, f.c0.y - 0.25, f.c0.z + Math.cos(a) * r);
            O.rotation.set(Math.PI / 2, a, 0, 'YXZ');
            O.scale.set(0.02, i % 3 ? 0.32 : 0.8, 0.02).multiplyScalar(re < 1 ? 1 : 1e-4);
          } else {
            O.position.copy(g.p).addScaledVector(g.v, 0.17 * ex);
            O.position.lerp(f.c0, re);
            O.rotation.set(g.a + g.w * 0.16 * ex, g.a * 2 - 5 * re, g.w * 0.1 * ex, 'XYZ');
            O.scale.setScalar(Math.max(1e-4, 0.075 * g.s * (1 - re)));
          }
        } else if (f.fl) {
          // éclaboussures : quelques gouttes sautent de la flaque, retombent et s'y aplatissent
          const a = g.a * 1.05,
            vy = 1.3 + 1.5 * ((g.s - 0.6) / 0.8),
            tv = (2 * vy) / 9.5,
            qq = q + 0.12 - (i % 5) * 0.03,
            vol = cl(qq / tv),
            r = 0.3 + vol * (0.45 + 0.6 * ((g.w - 6) / 12)),
            la = i < 20 && qq > 0 && qq < tv + 0.5;
          O.position.set(f.c0.x + Math.cos(a) * r, f.y0 + 0.02 + Math.max(0, vy * qq - 4.75 * qq * qq), f.c0.z + Math.sin(a) * r);
          O.rotation.set(0, 0, 0);
          const s = 0.032 * g.s,
            e = part(qq, tv, tv + 0.12);
          O.scale.set(s * (1 + 0.8 * e), s * (1.3 - 1.15 * e), s * (1 + 0.8 * e)).multiplyScalar(la ? 1 - 0.99 * part(qq, tv + 0.2, tv + 0.5) : 1e-4);
        } else {
          // chute avec un rebond, puis posé
          const G = 9.5,
            h = Math.max(0, g.p.y - g.y - 0.012),
            tc = (g.v.y + Math.sqrt(g.v.y * g.v.y + 2 * G * h)) / G,
            vr = (G * tc - g.v.y) * 0.32,
            tr = (2 * vr) / G,
            b = q - tc,
            y = b < 0 ? g.p.y + g.v.y * q - (G / 2) * q * q : g.y + 0.012 + (b < tr ? vr * b - (G / 2) * b * b : 0),
            e = b < 0 ? q : tc + Math.min(b, tr) * 0.5;
          O.position.set(g.p.x + g.v.x * e, y, g.p.z + g.v.z * e);
          O.rotation.set(b < tr ? g.a + g.w * q : g.a, g.a, b < tr ? g.w * q * 0.6 : 0);
          O.scale.setScalar(Math.max(1e-4, 0.13 * g.s * (1 - fin)));
        }
        O.updateMatrix();
        f.I.setMatrixAt(i, O.matrix);
      });
    }
    f.I.instanceMatrix.needsUpdate = true;
  }
}
