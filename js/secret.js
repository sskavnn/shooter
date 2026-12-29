/* Le skin secret. Si tu lis ce fichier, la surprise est gâchée : tout ce qu'il fait est ici.
   Comme les autres, il ne change rien à une partie : ni dégâts, ni vitesse, ni visée. */
import * as THREE from 'three';
import { TPS } from './skins.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  mix = (a, b, k) => a + (b - a) * k,
  sm = (t) => ((t = cl(t)), t * t * (3 - 2 * t)),
  part = (u, a, b) => cl((u - a) / (b - a)),
  sort = (t) => 1 - (1 - cl(t)) ** 3,
  PI2 = Math.PI * 2;
export const NOM = new TextDecoder().decode(Uint8Array.from(atob('w4ljbGlwc2U='), (c) => c.charCodeAt(0)));

// ---------- le dessin commun ----------
const BRUIT = `
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
float f2(vec2 p) { return n2(p) * 0.55 + n2(p * 2.1 + 7.3) * 0.3 + n2(p * 4.3 + 1.7) * 0.15; }
`;
/* p : en rayons de l'astre ; off : écart de la lune (0 : cachée en plein) ; ecl : éclat au bord, k : force de la couronne. */
const ASTRE = `
vec3 astre(vec2 p, float off, float ecl, float k, float t, out float noir) {
  float r = length(p); vec2 m = p - vec2(off, off * 0.14); float rm = length(m), a = atan(p.y, p.x);
  float lune = 1.0 - smoothstep(0.995, 1.015, rm), soleil = (1.0 - smoothstep(0.97, 1.0, r)) * (1.0 - lune);
  vec2 q = vec2(cos(a), sin(a));
  float ray = f2(q * 3.2 + vec2(t * 0.05, -t * 0.03) + 10.0) * 0.7 + f2(q * 9.0 + vec2(-t * 0.09, t * 0.07)) * 0.5;
  float lon = 0.55 + 1.1 * pow(clamp(ray, 0.0, 1.2), 2.2) + 0.35 * pow(abs(cos(a * 2.0 + 0.5)), 3.0);
  float d = max(r - 0.97, 0.0), cor = exp(-d * 9.0) * 1.7 + exp(-d * 2.6 / lon) * 0.62 * (0.55 + 0.9 * ray) + exp(-d * 0.9 / lon) * 0.13 * ray;
  cor *= smoothstep(0.9, 1.0, r) * (1.0 - lune) * k;
  // protubérances : de petites langues rouges au ras du bord
  float pr = smoothstep(0.56, 0.86, n2(vec2(a * 5.0, t * 0.12))) * exp(-d * 22.0) * smoothstep(0.96, 1.0, r) * (1.0 - lune);
  vec3 c = mix(vec3(1.0, 0.56, 0.2), vec3(1.0, 0.95, 0.86), clamp(exp(-d * 4.0) * 1.1, 0.0, 1.0)) * cor + vec3(1.0, 0.24, 0.12) * pr * 0.9 * k;
  c += vec3(1.0, 0.94, 0.82) * soleil * 3.4 * smoothstep(0.0, 0.25, off);
  float g = length(p - vec2(0.71, 0.7));
  c += vec3(1.0, 0.96, 0.88) * ecl * (exp(-g * 9.0) * 5.0 + exp(-g * 2.4) * 0.7 + 0.5 * exp(-abs(p.y - 0.7) * 26.0) * exp(-abs(p.x - 0.71) * 1.3));
  noir = lune;
  return c;
}
`;
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

// ---------- la peinture ----------
/* Un vide : on regarde dedans, des étoiles y dérivent avec l'angle. La lumière ne vit que sur le bord. */
export const PEINTURE = {
  n: NOM,
  r: 6,
  leg: 'ultime',
  secret: true,
  teinte: '#ffffff',
  acc: '#ffcf8a',
  dark: ['#030305', 0.62, 0.3],
  steel: ['#ffe0ae', 0.16, 0.95, { emissive: '#ff9a3c', emissiveIntensity: 0.18 }],
  use: 0,
  lum: 2.2,
  fx: `float fr = 1.0 - abs(dot(nv, vv)); vec3 ciel = vec3(0.0);
for (int i = 0; i < 3; i++) { float fi = float(i); vec2 q = cm * (0.55 + fi * 0.32) + vv.xy * (2.2 + fi * 2.6) + vec2(uT * (0.05 + fi * 0.02), fi * 9.1); vec2 c = floor(q), f = fract(q) - 0.5; float h = h21(c + fi * 17.0);
  float s = step(0.8, h) * smoothstep(0.17 - fi * 0.03, 0.0, length(f - (vec2(h21(c + 3.1), h21(c + 7.7)) - 0.5) * 0.6)); ciel += mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.8, 0.55), h21(c + 5.0)) * s * (0.5 + 0.5 * sin(uT * (1.0 + h * 3.0) + h * 60.0)) * (1.6 - fi * 0.4); }
float ne = bruit3(vec3(cm * 0.13 + vv.xy * 1.4, uT * 0.07)); ciel += vec3(0.11, 0.07, 0.22) * pow(max(ne - 0.35, 0.0), 2.0) * 1.3;
float fl = bruit3(vec3(cm * vec2(0.4, 0.55) - vec2(uT * 0.5, 0.0), uT * 0.8));
leE += ciel + mix(vec3(1.0, 0.5, 0.14), vec3(1.0, 0.93, 0.8), pow(fr, 6.0)) * pow(fr, 4.6) * (0.35 + 1.4 * fl) * 1.15;
leE += vec3(1.0, 0.72, 0.36) * leG * (0.55 + 0.45 * sin(uT * 1.4 - cm.x * 0.16)) * 1.5; leG = 0.0; diffuseColor.rgb = vec3(0.003, 0.003, 0.006); leR = 0.5; leM = 0.0;`,
  draw(P) {
    P.fond('#000000', [0.5, 0, 0]);
    // la course d'un astre, gravée : des arcs, des phases, et un disque plein qui en avale un autre
    const L = [0.3, 0.2, 1],
      court = P.id === 'pistolet',
      cx = court ? 9 : 3,
      cy = court ? 5 : 4.6;
    for (const [r, w] of [[court ? 1.05 : 1.5, 0.11], [court ? 1.5 : 2.2, 0.05], [court ? 2.4 : 3.6, 0.05], [court ? 4 : 6.4, 0.04], [court ? 6 : 10.4, 0.035]]) P.trait((x) => x.arc(cx, cy, r, 0, 7), '#ffcf8a', L, w); // prettier-ignore
    P.trait((x) => (x.moveTo(P.f0, cy), x.lineTo(P.f1, cy)), '#ffcf8a', L, 0.05);
    for (let i = -6; i < 9; i++) {
      const f = cx + i * (court ? 2.3 : 6.2) + (i < 0 ? -1 : 1),
        r = court ? 0.34 : 0.55;
      if (!i || f < P.f0 || f > P.f1) continue;
      P.point(f, cy, r, '#ffcf8a', L);
      P.point(f + Math.sign(i) * r * (0.25 + 0.14 * Math.abs(i)), cy, r * 0.98, '#000000', [0.5, 0, 0]);
    }
  },
};

// ---------- la couronne autour de l'arme ----------
/* Deux enveloppes un peu plus grandes que l'arme, dont on ne voit que le dos : elles débordent en flammes de quelques millimètres. */
let mCor = null;
const matCor = () =>
  (mCor ||= [0, 1].map((n) => {
    const k = { value: 1 },
      m = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        premultipliedAlpha: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor, // du feu, pas du blanc, même sur un ciel clair
        uniforms: { uT: TPS, k },
        vertexShader: `attribute vec3 aL; varying vec3 vP; uniform float uT; ${BRUIT}
void main() { vP = position * 100.0; float f = f2(vec2(vP.z * 0.42 + uT * 1.7, vP.y * 0.5 - uT * 1.1) + vP.x); 
  vec3 p = position + aL * (${n ? '0.0012 + 0.0045 * f' : '0.0006 + 0.0013 * f'}) + vec3(0.0, 0.0022, 0.005) * f * f * ${n ? '1.0' : '0.3'}; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
        fragmentShader: `varying vec3 vP; uniform float uT; ${BRUIT}
void main() { float f = f2(vec2(vP.z * 0.42 + uT * 1.7, vP.y * 0.5 - uT * 1.1) + vP.x);
  float a = ${n ? 'smoothstep(0.25, 0.75, f) * 0.62' : '0.9'}; gl_FragColor = vec4(mix(vec3(1.0, 0.3, 0.05), vec3(1.0, 0.8, 0.45), f * f * 1.4) * a * ${n ? '1.5' : '1.7'}, a); ${FIN} }`,
      });
    m.userData.keep = true;
    return m;
  }));
// normales adoucies : l'enveloppe ne se déchire pas aux arêtes
function lisse(g) {
  if (g.attributes.aL) return;
  const p = g.attributes.position,
    n = g.attributes.normal,
    M = new Map(),
    cle = (i) => Math.round(p.getX(i) * 2e4) + ',' + Math.round(p.getY(i) * 2e4) + ',' + Math.round(p.getZ(i) * 2e4),
    a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const c = cle(i);
    let v = M.get(c);
    if (!v) M.set(c, (v = V()));
    v.x += n.getX(i);
    v.y += n.getY(i);
    v.z += n.getZ(i);
  }
  for (const v of M.values()) v.normalize();
  for (let i = 0; i < p.count; i++) M.get(cle(i)).toArray(a, i * 3);
  g.setAttribute('aL', new THREE.BufferAttribute(a, 3));
}
const SANS = new Set(['verre', 'oeil', 'lens']);
export function couronne(g, on) {
  const u = g.userData;
  if (!!u.cor === on) return;
  if (!on) {
    for (const q of u.cor) q.removeFromParent();
    u.cor = null;
    return;
  }
  u.cor = [];
  const L = [];
  g.traverse((q) => q.isMesh && q.userData.slot && !SANS.has(q.userData.slot) && L.push(q));
  for (const q of L) {
    lisse(q.geometry);
    for (const m of matCor()) {
      const c = new THREE.Mesh(q.geometry, m);
      c.userData.keep = true;
      c.renderOrder = 3;
      c.frustumCulled = false;
      q.add(c);
      u.cor.push(c);
    }
  }
}

// ---------- l'astre qui suit l'arme ----------
const quad = new THREE.PlaneGeometry(2, 2);
const matAstre = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uT: TPS, recul: { value: 0 }, off: { value: 0 }, ecl: { value: 0 }, k: { value: 1 }, graine: { value: 0 } },
    // toujours face à l'œil, à l'échelle de l'objet
    vertexShader: 'varying vec2 p; uniform float recul; void main() { p = position.xy * 3.4; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(modelMatrix[0].xyz), z0 = c.z; c.z -= recul; s *= c.z / z0; c.xy *= c.z / z0; c.xy += position.xy * s; gl_Position = projectionMatrix * c; }',
    fragmentShader: `varying vec2 p; uniform float uT, off, ecl, k, graine; ${BRUIT} ${ASTRE}
void main() { float n; vec3 c = astre(p, off, ecl, k, uT + graine, n) * smoothstep(3.35, 1.6, length(p)); c *= mix(vec3(1.0, 0.72, 0.42), vec3(1.0), clamp(max(c.r, c.g) - 0.6, 0.0, 1.0)); gl_FragColor = vec4(c, max(n, clamp(c.r * 0.75, 0.0, 0.92))); ${FIN} gl_FragColor.rgb = max(gl_FragColor.rgb, 0.0); }`,
  });
const O = new THREE.Object3D(),
  NUL = new THREE.Matrix4().makeScale(0, 0, 0);
let gEc = null,
  mEc = null;
const eclat = () => (gEc ||= new THREE.TetrahedronGeometry(1, 0).scale(0.5, 0.35, 1.5)),
  mEclat = () => (mEc ||= new THREE.MeshBasicMaterial({ color: '#ffd9a0', toneMapped: false }));
/* stade : 0 à 3, monte avec les éliminations de la partie ; vise : il se retire quand on vise ; grand : 0 à 1, inspection. */
export function compagnon(g, on, stade, vise, t, dt, grand = 0) {
  const u = g.userData;
  couronne(g, on);
  if (!on) {
    if (u.ast) {
      g.remove(u.ast);
      u.ast.userData.libre();
      u.ast = null;
    }
    return;
  }
  for (const q of u.cor) q.visible = vise < 0.35; // vue à travers le viseur, elle boucherait la mire
  if (!u.ast) {
    const G = (u.ast = new THREE.Group()),
      A = new THREE.Mesh(quad, matAstre()),
      I = new THREE.InstancedMesh(eclat(), mEclat(), 14);
    for (const q of [A, I]) {
      q.userData.keep = true;
      q.frustumCulled = false;
      G.add(q);
    }
    A.renderOrder = 4;
    G.userData = { A, I, k: 0, ph: Math.random() * 6, libre: () => (A.material.dispose(), I.dispose()) };
    g.add(G);
  }
  const D = u.ast.userData,
    court = u.muzzle > -0.3,
    but = [0.55, 0.72, 0.88, 1.05][cl(stade, 0, 3)] * (1 - 0.92 * vise);
  D.k += (but - D.k) * (1 - Math.exp(-6 * dt));
  const s = (court ? 0.05 : 0.066) * D.k * (1 + 4.2 * grand),
    P = V(-(court ? 0.055 : 0.09) * (1 - grand) - 0.006 * Math.sin(t * 0.9), u.my + (court ? 0.022 : 0.03) * (1 - grand) + 0.008 * Math.sin(t * 1.3), (court ? -0.01 : -0.03) * (1 - grand) - 0.06 * grand);
  D.A.position.copy(P);
  D.A.scale.setScalar(Math.max(1e-4, s));
  D.A.material.uniforms.recul.value = 0.3 * grand; // à l'inspection, il se lève derrière l'arme, où qu'elle tourne
  D.A.material.uniforms.off.value = mix(0.09 + 0.09 * Math.sin(t * 0.5 + D.ph), 0, Math.max(grand, stade / 3));
  D.A.material.uniforms.k.value = 0.8 + 0.25 * stade + grand;
  D.A.material.uniforms.graine.value = D.ph * 9;
  const n = 5 + stade * 3;
  for (let i = 0; i < 14; i++) {
    if (i >= n || D.k < 0.1) {
      D.I.setMatrixAt(i, NUL);
      continue;
    }
    const a = t * (0.9 + (i % 3) * 0.25) + (i / n) * PI2,
      r = s * (0.52 + 0.2 * ((i * 7) % 5) / 5);
    O.position.set(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r * 0.45 + Math.cos(a) * r * 0.25, P.z + Math.sin(a) * r);
    O.rotation.set(a * 2, a + i, 0);
    O.scale.setScalar(s * 0.03 * (0.6 + ((i * 5) % 4) / 5));
    O.updateMatrix();
    D.I.setMatrixAt(i, O.matrix);
  }
  D.I.instanceMatrix.needsUpdate = true;
}

// ---------- la traînée ----------
/* Un pan de nuit accroché au dos, bordé de feu. Il ne paraît qu'en allant vite, et celui d'un adversaire seulement si on le voit lui-même. */
const TN = 22,
  SIL = new Map();
const matSil = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    premultipliedAlpha: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uT: TPS, k: { value: 0 } },
    vertexShader: 'attribute vec2 aU; varying vec2 u; varying vec3 w; void main() { u = aU; w = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 u; varying vec3 w; uniform float uT, k; ${BRUIT}
void main() {
  float q = u.x, e = 1.0 - abs(u.y * 2.0 - 1.0), n = f2(vec2(q * 5.0 - uT * 2.4, u.y * 3.0)), bord = e - (0.1 + 0.9 * q * q + (n - 0.5) * 0.55 * (0.3 + q));
  float in_ = smoothstep(0.0, 0.05, bord), feu = smoothstep(0.17, 0.0, abs(bord - 0.05)) * (1.0 - q * 0.75);
  vec2 g = w.xz * 9.0 + w.y * vec2(3.0, 7.0); float h = h2(floor(g)); float et = step(0.9, h) * smoothstep(0.22, 0.0, length(fract(g) - 0.5)) * (0.5 + 0.5 * sin(uT * 5.0 + h * 50.0));
  float a = in_ * (1.0 - q) * 0.86 * k * smoothstep(0.0, 0.06, q);
  vec3 c = vec3(0.8, 0.85, 1.0) * et * a * 1.2 + mix(vec3(1.0, 0.4, 0.08), vec3(1.0, 0.86, 0.6), n) * feu * k * 1.5 * smoothstep(0.0, 0.05, q);
  if (a + feu < 0.01) discard;
  gl_FragColor = vec4(c, a); ${FIN}
}`,
  });
// on : cette personne porte le skin en main et bouge ; vu : visible à l'écran
export function sillage(scene, m, on, vit, vu, dt) {
  let s = SIL.get(m);
  if (!s && !on) return;
  if (!s) {
    const g = new THREE.BufferGeometry(),
      U = new Float32Array(TN * 4),
      ix = [];
    for (let i = 0; i < TN; i++) U.set([i / (TN - 1), 0, i / (TN - 1), 1], i * 4);
    for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 6), 3));
    g.setAttribute('aU', new THREE.BufferAttribute(U, 2));
    g.setIndex(ix);
    s = { me: new THREE.Mesh(g, matSil()), h: [], t: 0 };
    s.me.frustumCulled = false;
    s.me.renderOrder = 2;
    scene.add(s.me);
    SIL.set(m, s);
  }
  s.vu = true;
  if (!m.root.parent) return void oteSillage(m);
  const k = s.me.material.uniforms.k,
    but = on && vu ? sm((vit - 3.6) / 3.2) : 0;
  k.value += (but - k.value) * (1 - Math.exp(-(but > k.value ? 9 : vu ? 5 : 14) * dt));
  const a = m.b.pelvis.position,
    b = m.b.chest.position;
  if (dt > 0) {
    if (s.h[0] && s.h[0][0].distanceTo(a) > 3) s.h.length = 0; // téléporté
    // des points à intervalles égaux, quelle que soit la cadence d'images
    s.t += dt;
    const p = [V(a.x, a.y - 0.12, a.z), V(b.x, b.y + 0.24, b.z)];
    if (s.t >= 0.024 || !s.h.length) {
      s.t = 0;
      s.h.unshift(p);
    } else s.h[0] = p;
    if (s.h.length > TN) s.h.length = TN;
  }
  s.me.visible = k.value > 0.02 && s.h.length > 2;
  if (!s.me.visible) return;
  const P = s.me.geometry.attributes.position;
  for (let i = 0; i < TN; i++) {
    const [p, q] = s.h[Math.min(i, s.h.length - 1)],
      f = i / (TN - 1),
      r = 0.18 * f, // il se resserre et flotte un peu
      o = Math.sin(f * 5 - TPS.value * 6) * 0.06 * f;
    P.setXYZ(i * 2, mix(p.x, q.x, r) + o, mix(p.y, q.y, r) + 0.05 * f, mix(p.z, q.z, r) - o);
    P.setXYZ(i * 2 + 1, mix(q.x, p.x, r) + o * 1.3, mix(q.y, p.y, r) + 0.05 * f, mix(q.z, p.z, r) - o * 1.3);
  }
  P.needsUpdate = true;
}
// ceux que plus personne ne met à jour disparaissent : joueur parti, personnage refait, film
export function balaie() {
  for (const [m, s] of SIL) if (s.vu) s.vu = false; else oteSillage(m);
}
export function oteSillage(m) {
  const s = SIL.get(m);
  if (!s) return;
  s.me.removeFromParent();
  s.me.geometry.dispose();
  s.me.material.dispose();
  SIL.delete(m);
}

// ---------- la trace de pas ----------
/* La semelle est un astre : une ombre de la même forme glisse dessus, la couvre, une couronne s'allume autour, puis l'ombre s'en va.
   Mêmes règles que les autres traces, tenues par traces.js. */
export const TRACE = {
  leg: PEINTURE.leg,
  o: 5,
  fait: ({ carre, paroi, mat, SEMELLE, FIN: VIT, K, HAUT }) => ({
    sol: [
      carre(),
      mat(
        `attribute vec3 aP; varying vec2 vP; varying vec3 vA; varying float vG; void main() { vP = (uv - 0.5) * ${(0.5 / K).toFixed(4)}; vA = aP; vG = instanceMatrix[3].x + instanceMatrix[3].z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
        `varying vec2 vP; varying vec3 vA; varying float vG; ${SEMELLE} ${BRUIT}
void main() {
  vec2 p = vec2(vP.x * vA.y, vP.y); float u = vA.x, an = atan(p.x, p.y);
  float dec = 0.2 * (1.0 - smoothstep(0.0, 0.18, u)) - 0.05 * smoothstep(0.72, 1.0, u); // l'ombre arrive par l'avant et repart par l'arrière
  float d = semelle(p), o = semelle(p - vec2(dec * 0.25, dec)), plein = 1.0 - smoothstep(0.0, 0.03, abs(dec));
  float astre = 1.0 - smoothstep(-0.001, 0.0015, d), ombre = 1.0 - smoothstep(-0.0015, 0.001, o), e = max(d, 0.0);
  vec2 q = vec2(cos(an), sin(an)); float ray = f2(q * 4.0 + vec2(vG * 3.0, u * 1.6)) * 0.6 + f2(q * 11.0 - vec2(u * 2.2, vG)) * 0.6;
  float cor = (exp(-e * 190.0) * 1.3 + exp(-e * mix(120.0, 34.0, clamp(ray * ray * 1.5, 0.0, 1.0))) * 0.8 * ray) * (1.0 - astre) * (0.35 + 0.65 * plein) * smoothstep(0.125, 0.07, e);
  // le dernier rayon, juste avant que tout soit couvert
  float g = length(p + vec2(0.012, 0.128)), ecl = smoothstep(0.1, 0.16, u) * (1.0 - smoothstep(0.18, 0.32, u)) * (exp(-g * 90.0) * 2.4 + exp(-g * 34.0) * 0.4) * smoothstep(0.1, 0.03, g);
  float jour = astre * (1.0 - ombre), nuit = astre * ombre;
  vec2 c = p * 130.0, k = floor(c); float et = step(0.86, h2(k + floor(vG * 9.0))) * smoothstep(0.3, 0.0, length(fract(c) - 0.5)) * (0.6 + 0.4 * sin(u * 30.0 + h2(k) * 40.0)) * nuit;
  vec3 col = mix(vec3(1.0, 0.4, 0.09), vec3(1.0, 0.9, 0.7), clamp(exp(-e * 90.0), 0.0, 1.0)) * cor * 1.5 + vec3(1.0, 0.9, 0.68) * (jour * 1.6 + ecl) + mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.8, 0.5), h2(k + 5.0)) * et;
  float a = clamp(max(max(nuit * 0.95, jour), max(cor, ecl)), 0.0, 1.0) * vA.z * ${VIT};
  if (a < 0.01) discard;
  gl_FragColor = vec4(col / max(max(max(nuit * 0.95, jour), max(cor, ecl)), 0.35), a); ${FIN}
}`,
      ),
    ],
    vol: [
      paroi(),
      mat(
        `attribute vec3 aP; varying vec2 vU; varying vec3 vA; varying vec2 vS; varying float vG;
void main() {
  vU = uv; vA = aP; vG = instanceMatrix[3].x + instanceMatrix[3].z; vS = position.xz; float h = uv.y, m = smoothstep(0.1, 0.36, aP.x), g = vG * 5.0;
  // des filets de couronne, qui s'écartent du pied au lieu de se refermer
  vec3 p = position; p.x *= aP.y; p.xz *= 1.0 + 0.3 * h * h * m; p.x += 0.012 * h * sin(aP.x * 9.0 + p.z * 30.0 + g);
  p.y = ${(HAUT * 0.75).toFixed(3)} * m * h * (0.55 + 0.45 * sin(uv.x * 18.85 + g) * sin(uv.x * 43.98 + g * 2.0 + aP.x * 5.0));
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
}`,
        `varying vec2 vU; varying vec3 vA; varying vec2 vS; varying float vG; ${BRUIT}
void main() {
  float u = vA.x, n = f2(vec2(vS.x * 90.0 + vS.y * 60.0 + vG, vU.y * 1.5 - u * 4.0));
  float a = pow(1.0 - vU.y, 1.6) * smoothstep(0.38, 0.72, n) * smoothstep(0.1, 0.24, u) * vA.z * ${VIT} * 0.85;
  if (a < 0.008) discard;
  gl_FragColor = vec4(mix(vec3(1.0, 0.86, 0.6), vec3(1.0, 0.36, 0.08), smoothstep(0.0, 0.6, vU.y)) * 1.3, a); ${FIN}
}`,
      ),
    ],
  }),
};

// ---------- la fin du match ----------
/* Quand celui qui le porte signe le kill of the game : les lumières s'éteignent, il ne reste que lui, et l'astre se cache derrière sa tête.
   Le tout tient en deux mesures ; la nuit se fait d'un coup sur le premier temps de la deuxième. */
const R_CIEL = 70;
export function createRite({ scene, cam }) {
  let G = null,
    M = null,
    etat = null;
  const U = { uT: TPS, S: { value: V(0, 0, 1) }, off: { value: 2 }, ecl: { value: 0 }, k: { value: 0 }, jour: { value: 0 }, onde: { value: -1 }, c0: { value: V() } };
  const COMMUN = `uniform float uT, off, ecl, k, jour, onde; uniform vec3 S, c0; ${BRUIT} ${ASTRE}
vec3 ciel(vec3 d) {
  vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), S)), u = cross(S, r); float z = dot(d, S); vec3 c = vec3(0.0); float n = 0.0;
  if (z > 0.05) c = astre(vec2(dot(d, r), dot(d, u)) / z / 0.285, off, ecl, k, uT, n);
  vec3 q = d * 46.0; vec3 i = floor(q); float h = fract(sin(dot(i, vec3(12.98, 78.23, 37.72))) * 43758.5453);
  float e = step(0.972, h) * smoothstep(0.34, 0.0, length(fract(q) - 0.5)) * (0.55 + 0.45 * sin(uT * 2.0 + h * 900.0));
  float ne = f2(d.xy * 2.4 + d.z * 1.7 + 3.0);
  c += (1.0 - n) * k * (vec3(0.85, 0.9, 1.0) * e * 1.3 + vec3(0.16, 0.1, 0.3) * pow(max(ne - 0.38, 0.0), 1.6) * 0.55);
  return c * jour;
}`;
  const monte = () => {
    G = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(R_CIEL, 48, 32),
      new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 d; void main() { d = (modelMatrix * vec4(position, 0.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 d; ${COMMUN} void main() { gl_FragColor = vec4(ciel(normalize(d)), 1.0); ${FIN} }` }),
    );
    // un sol d'eau noire : le ciel s'y retourne, des ronds partent de ses pieds
    const sol = new THREE.Mesh(
      new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `varying vec3 w; ${COMMUN}
void main() { vec3 v = normalize(w - cameraPosition); vec2 q = w.xz - c0.xz; float r = length(q); vec2 dir = q / max(r, 0.01);
  float o = sin(r * 9.0 - uT * 5.0) * exp(-r * 0.55) * 0.05 + (n2(q * 1.4 + uT * 0.35) - 0.5) * 0.05; float an = onde < 0.0 ? 0.0 : exp(-pow((r - onde * 16.0) * 1.8, 2.0)) * exp(-onde * 1.6);
  vec3 nn = normalize(vec3(dir.x * (o + an * 0.3) , 1.0, dir.y * (o + an * 0.3))), rf = reflect(v, nn); rf.y = abs(rf.y);
  float f = 0.22 + 0.78 * pow(1.0 - max(dot(-v, nn), 0.0), 3.0); vec3 c = min(ciel(normalize(rf)), vec3(2.2)) * f * 0.75 + vec3(1.0, 0.7, 0.36) * an * 1.7 * jour;
  c += vec3(1.0, 0.62, 0.26) * exp(-r * 2.4) * 0.05 * k * jour; float ombre = smoothstep(0.1, 0.7, r); gl_FragColor = vec4(c * ombre * smoothstep(38.0, 12.0, r), 1.0); ${FIN} }` }),
    );
    // braises qui montent
    const n = 260,
      a = new Float32Array(n * 3),
      g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { const t = Math.random() * PI2, r = 0.5 + 6 * Math.random() ** 1.4; a.set([Math.cos(t) * r, Math.random(), Math.sin(t) * r], i * 3); } // prettier-ignore
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const br = new THREE.Points(
      g,
      new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, h: { value: 720 } }, vertexShader: `uniform float uT, k, jour, h, onde; varying float a; void main() { vec3 p = position; float t = fract(p.y + uT * (0.05 + 0.06 * fract(p.x * 7.3))); float po = onde < 0.0 ? 0.0 : exp(-onde * 1.2) * 0.6; p.xz *= 1.0 + po * t; p.y = t * 4.2; p.x += sin(uT + p.z * 3.0) * 0.12; a = sin(t * 3.1416) * k * jour; vec4 q = modelViewMatrix * vec4(p, 1.0); gl_PointSize = h * 0.012 * (0.5 + fract(p.z * 5.1)) / max(0.3, -q.z); gl_Position = projectionMatrix * q; }`, fragmentShader: `varying float a; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.66, 0.3) * smoothstep(0.5, 0.0, d) * a * 1.8, 1.0); ${FIN} }` }),
    );
    // deux cercles de graduation autour de lui
    const an = [1.35, 1.62].map((r, i) => {
      const q = new THREE.Mesh(new THREE.TorusGeometry(r, i ? 0.004 : 0.007, 6, 120), new THREE.MeshBasicMaterial({ color: i ? '#ffb45e' : '#ffe3b6', transparent: true, opacity: 0, toneMapped: false }));
      G.add(q);
      return q;
    });
    for (const q of [dome, sol, br]) ((q.frustumCulled = false), G.add(q));
    dome.renderOrder = -5;
    M = { dome, sol, br, an };
  };
  /* p : ses pieds ; vers : direction de la caméra vers lui, à plat. */
  const R = {
    get on() {
      return !!etat;
    },
    debut(p, az) {
      if (etat) return;
      if (!G) monte();
      const L = [];
      scene.traverse((q) => q.isLight && L.push([q, q.intensity, q.color.clone(), q.groundColor?.clone()]));
      etat = { p: V(p.x, p.y, p.z), az, L, env: scene.environmentIntensity, bg: scene.background, fog: scene.fog, vus: new Map() };
      G.position.set(p.x, p.y, p.z);
      U.c0.value.copy(G.position);
      U.S.value.set(Math.sin(az), 0.35, Math.cos(az)).normalize();
      scene.add(G);
      scene.background = new THREE.Color('#000');
      scene.fog = null;
    },
    // t : secondes depuis le début ; garde : ce qui reste visible
    maj(t, garde) {
      if (!etat) return;
      for (const q of scene.children)
        if (q !== G && !q.isLight && !garde.includes(q) && q.visible) {
          etat.vus.set(q, true);
          q.visible = false;
        }
      const nuit = 2.55, // la totalité
        a = t - nuit;
      U.jour.value = sm(t / 0.5);
      U.off.value = a < 0 ? 2.15 * (1 - sm(part(t, 0.1, nuit) ** 0.85)) : 0;
      U.k.value = a < 0 ? 0.1 + 0.25 * sm(part(t, 1.2, nuit)) : 0.35 + 0.75 * sort(a / 0.7);
      U.ecl.value = Math.max(sm(part(t, nuit - 0.55, nuit - 0.02)) * (a < 0 ? 1 : Math.exp(-a * 3.2)), 0);
      U.onde.value = a < 0 ? -1 : a;
      const k = a < 0 ? 0 : sort(a / 0.9);
      M.an.forEach((q, i) => {
        q.position.y = 1.05;
        q.scale.setScalar(Math.max(1e-3, k * (1 + 0.02 * Math.sin(t * 2 + i))));
        q.rotation.set(Math.PI / 2 + (i ? -0.35 : 0.28), t * (i ? -0.5 : 0.35), 0);
        q.material.opacity = 0.9 * k;
      });
      for (const [l, , c, s] of etat.L) {
        if (l.isDirectionalLight) {
          // à contre-jour : la lumière vient de l'astre et ne dessine que son contour
          l.intensity = a < 0 ? mix(3.2, 1.2, part(t, 0, nuit)) : 3.4 * Math.min(1, 0.4 + a * 2);
          l.color.set(a < 0 ? '#ffe9cc' : '#ffb870');
          l.position.copy(U.S.value).multiplyScalar(40).add(etat.p).add(V(0, 16, 0));
          l.target.position.copy(etat.p);
          l.target.updateMatrixWorld();
        } else if (l.isHemisphereLight) {
          l.intensity = 0.5;
          l.color.set('#8f9cff');
          l.groundColor.set('#ffb060');
        } else l.intensity = 0;
      }
      scene.environmentIntensity = 0.12;
    },
    // la caméra tourne lentement, bondit à la totalité, puis recule
    camera(t, o) {
      const nuit = 2.55,
        a = t - nuit,
        az = etat.az + (a < 0 ? 0.5 * (1 - t / nuit) ** 1.4 + 0.02 : -0.02 - 0.05 * a),
        d = a < 0 ? mix(4.6, 3.7, sm(t / nuit)) : mix(2.7, 4.4, sort(a / 2.6)),
        y = a < 0 ? mix(0.5, 0.32, sm(t / nuit)) : mix(0.42, 0.24, sm(a / 2.4)),
        p = etat.p;
      o.at.set(p.x - Math.sin(az) * d, p.y + y, p.z - Math.cos(az) * d);
      o.to.set(p.x, p.y + (a < 0 ? 1.28 : mix(1.5, 1.38, sm(a / 2))), p.z);
      o.fov = a < 0 ? 46 : 44;
      if (a > 0 && a < 0.4) o.at.y += Math.sin(a * 70) * 0.02 * (1 - a / 0.4);
    },
    fin() {
      if (!etat) return;
      scene.remove(G);
      for (const q of etat.vus.keys()) q.visible = true;
      for (const [l, i, c, s] of etat.L) ((l.intensity = i), l.color.copy(c), s && l.groundColor.copy(s));
      scene.environmentIntensity = etat.env;
      scene.background = etat.bg;
      scene.fog = etat.fog;
      etat = null;
    },
  };
  return R;
}

// ---------- le jour où on l'obtient ----------
/* Une vraie toile de fond, dessinée à part du jeu : l'écran s'éteint, la nuit tombe en plein jour, et les quatre armes en sortent. */
export function eveil({ box, portrait, images, noms, musique, fini }) {
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches,
    T = calme ? 5 : 11,
    cv = document.createElement('canvas'),
    txt = document.createElement('div'),
    gl = cv.getContext('webgl', { antialias: false, alpha: false });
  box.textContent = '';
  txt.className = 'txt';
  txt.innerHTML = '<img class="moi" alt=""><h2></h2><p class="sur"></p><div class="arm"></div><p class="suite"></p>';
  txt.querySelector('.sur').textContent = 'Le plus rare de tous';
  portrait((u) => (txt.querySelector('.moi').src = u));
  const h = txt.querySelector('h2');
  [...NOM].forEach((c, i) => {
    const q = Object.assign(document.createElement('span'), { textContent: c });
    q.style.setProperty('--i', i);
    h.append(q);
  });
  h.setAttribute('aria-label', NOM);
  const arm = txt.querySelector('.arm');
  noms.forEach((n, i) => {
    const f = document.createElement('figure'),
      m = document.createElement('img');
    m.alt = '';
    f.style.setProperty('--i', i);
    images[i]((u) => (m.src = u));
    f.append(m, Object.assign(document.createElement('figcaption'), { textContent: n }));
    arm.append(f);
  });
  txt.querySelector('.suite').textContent = 'Clique pour continuer';
  box.append(cv, txt);
  box.hidden = false;
  box.classList.remove('nuit', 'fin');
  document.body.classList.add('eveil');
  let id = 0,
    mort = false,
    dit = false;
  const t0 = performance.now(),
    stop = musique?.(calme);
  let dessine = () => {};
  if (gl) {
    const sh = (ty, s) => { const q = gl.createShader(ty); gl.shaderSource(q, s); gl.compileShader(q); return q; }, // prettier-ignore
      p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float; uniform vec2 R; uniform float uT, off, ecl, k, jour, zoom, monte; ${BRUIT} ${ASTRE}
void main() { vec2 q = (gl_FragCoord.xy - 0.5 * R) / R.y; float n; vec2 p = (q - vec2(0.0, 0.1 + 0.12 * monte)) / zoom; vec3 c = astre(p, off, ecl, k, uT, n);
  vec2 e = q * 60.0; float h = h2(floor(e)); c += (1.0 - n) * (1.0 - jour) * vec3(0.85, 0.9, 1.0) * step(0.965, h) * smoothstep(0.3, 0.0, length(fract(e) - 0.5)) * (0.5 + 0.5 * sin(uT * 2.0 + h * 80.0)) * k;
  // le jour qui baisse, puis la nuit
  c += (1.0 - n) * jour * mix(vec3(0.85, 0.36, 0.1), vec3(0.1, 0.24, 0.5), clamp(q.y + 0.6, 0.0, 1.0)) * (0.35 + 0.8 * exp(-length(p) * 0.35));
  c += vec3(1.0, 0.45, 0.14) * exp(-pow((q.y + 0.42) * 7.0, 2.0)) * 0.22 * k * (0.6 + 0.4 * f2(q * 3.0 + uT * 0.05));
  c *= 1.0 - 0.45 * dot(q, q); c = c / (1.0 + c * 0.55) * 1.3; gl_FragColor = vec4(pow(max(c, 0.0), vec3(0.4545)) + (h2(gl_FragCoord.xy + uT) - 0.5) / 200.0, 1.0); }`)); // prettier-ignore
    gl.linkProgram(p);
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) {
      gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.bindAttribLocation(p, 0, 'a');
      gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
      const u = Object.fromEntries(['R', 'uT', 'off', 'ecl', 'k', 'jour', 'zoom', 'monte'].map((n) => [n, gl.getUniformLocation(p, n)]));
      dessine = (t) => {
        const w = Math.round(Math.min(1600, innerWidth)),
          H = Math.round((w * innerHeight) / Math.max(1, innerWidth)); // une image par point au plus : c'est flou par nature
        if (cv.width !== w || cv.height !== H) ((cv.width = w), (cv.height = H), gl.viewport(0, 0, w, H));
        const N = 5,
          a = t - N;
        gl.uniform2f(u.R, w, H);
        gl.uniform1f(u.uT, t);
        gl.uniform1f(u.off, a < 0 ? 2.3 * (1 - sm(part(t, 0.8, N) ** 0.9)) : 0);
        gl.uniform1f(u.ecl, sm(part(t, N - 0.7, N - 0.03)) * (a < 0 ? 1 : Math.exp(-a * 2.6)));
        gl.uniform1f(u.k, (a < 0 ? 0.08 + 0.3 * sm(part(t, 2.6, N)) : 0.4 + 0.8 * sort(a / 0.9)) * sm(t / 0.8));
        gl.uniform1f(u.jour, (1 - sm(part(t, 1.6, N - 0.1))) * sm(t / 1.4) * 0.9);
        gl.uniform1f(u.zoom, a < 0 ? mix(0.1, 0.135, sm(t / N)) : mix(0.16, 0.14, sort(a / 3)) + 0.02 * Math.exp(-a * 5) * Math.sin(a * 40));
        gl.uniform1f(u.monte, a < 0 ? 0 : sort((a - 0.9) / 1.6));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    }
  }
  const boucle = () => {
    if (mort) return;
    const t = (performance.now() - t0) / 1000 + (calme ? 6 : 0);
    dessine(t);
    if (t >= 5 && !dit) ((dit = true), box.classList.add('nuit'));
    if (t >= 8.4) box.classList.add('fin');
    id = requestAnimationFrame(boucle);
  };
  const quitte = () => {
    if (mort || performance.now() - t0 < 1500) return;
    // un premier clic avant la fin : on saute à la nuit complète, sans perdre le moment
    mort = true;
    cancelAnimationFrame(id);
    stop?.(0.8);
    box.hidden = true;
    box.textContent = '';
    document.body.classList.remove('eveil');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    removeEventListener('keydown', touche, true);
    fini();
  };
  const touche = (e) => {
    if (!['Escape', 'Enter', 'Space'].includes(e.code)) return;
    e.preventDefault();
    e.stopPropagation();
    quitte();
  };
  box.onclick = quitte;
  addEventListener('keydown', touche, true);
  boucle();
  return { quitte, T };
}

// ---------- musiques, fabriquées par le jeu ----------
const f0 = (m) => 440 * 2 ** ((m - 69) / 12);
/* Une nappe grave, un souffle qui monte, un silence d'un battement, puis l'accord. d : secondes avant l'accord ; apres : combien il dure. */
export function theme(ac, to, d, apres, depart = 0) {
  const g0 = ac.createGain(),
    t0 = ac.currentTime + 0.03 + depart;
  g0.connect(to);
  const env = (t, a, g, r) => { const e = ac.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(Math.max(g, 0.0002), t + a); e.gain.exponentialRampToValueAtTime(0.0006, t + a + r); e.connect(g0); return e; }, // prettier-ignore
    filt = (ty, f, Q, out) => { const q = ac.createBiquadFilter(); q.type = ty; q.frequency.value = f; q.Q.value = Q; q.connect(out); return q; }, // prettier-ignore
    osc = (ty, f, t, l, out, det = 0) => { const o = ac.createOscillator(); o.type = ty; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(out); o.start(t); o.stop(t + l); return o; }, // prettier-ignore
    B = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
    D = B.getChannelData(0);
  for (let i = 0; i < D.length; i++) D[i] = Math.random() * 2 - 1;
  const bruit = (t, l, out) => { const s = ac.createBufferSource(); s.buffer = B; s.loop = true; s.connect(out); s.start(t); s.stop(t + l); }; // prettier-ignore
  const tn = t0 + d;
  // la nappe, qui se tend
  const q = filt('lowpass', 160, 1, env(t0, d * 0.7, 0.2, d * 0.3));
  q.frequency.exponentialRampToValueAtTime(1100, tn - 0.25);
  for (const [m, a] of [[33, 0], [33, 9], [40, -7], [45, 6]]) osc('sawtooth', f0(m), t0, d - 0.18, q, a);
  // un coeur qui bat, de plus en plus près
  for (let t = 0.15, p = Math.min(0.95, d / 3); t < d - 0.35; t += p, p *= 0.9)
    for (const [e, g] of [[0, 0.5], [0.17, 0.3]]) { const o = osc('sine', 92, t0 + t + e, 0.3, env(t0 + t + e, 0.004, g * (0.5 + (0.6 * t) / d), 0.2)); o.frequency.exponentialRampToValueAtTime(38, t0 + t + e + 0.1); } // prettier-ignore
  const r = filt('bandpass', 300, 1.2, env(t0 + d * 0.35, d * 0.65 - 0.22, 0.26, 0.05));
  r.frequency.setValueAtTime(300, t0 + d * 0.35);
  r.frequency.exponentialRampToValueAtTime(7000, tn - 0.2);
  bruit(t0 + d * 0.35, d * 0.65 - 0.15, r);
  // la nuit : un coup, un accord large, des voix qui montent par quintes
  const b = osc('sine', 130, tn, 2.4, env(tn, 0.003, 1, 2.1));
  b.frequency.exponentialRampToValueAtTime(27.5, tn + 0.35);
  bruit(tn, 1.8, filt('lowpass', 900, 0.6, env(tn, 0.002, 0.5, 0.7)));
  bruit(tn, 2.6, filt('highpass', 5200, 0.5, env(tn, 0.002, 0.13, 2.2)));
  const ch = filt('lowpass', 2600, 0.7, env(tn, 0.02, 0.17, apres));
  ch.frequency.exponentialRampToValueAtTime(500, tn + apres);
  for (const m of [33, 45, 52, 57, 60, 64, 69, 71]) for (const u of [-8, 7]) osc('sawtooth', f0(m), tn, apres + 0.1, ch, u); // la mineur, avec sa neuvième
  [76, 83, 88, 93, 95].forEach((m, i) => {
    const t = tn + 0.45 + i * 0.32;
    if (t > tn + apres - 0.3) return;
    for (const [k, g] of [[1, 0.09], [2, 0.03], [3.01, 0.015]]) osc('sine', f0(m) * k, t, 1.8, env(t, 0.012, g, 1.5));
  });
  return (l = 0.12) => {
    g0.gain.setTargetAtTime(0, ac.currentTime, l / 3);
    setTimeout(() => g0.disconnect(), l * 1000 + 500);
  };
}
