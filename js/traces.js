/* Traces de pas de la collection Contretemps : une empreinte graduée, et un voile de lumière qui s'en détache et flotte à une douzaine de centimètres.
   Pensées pour ne rien coûter à celui qui les porte : deux au plus par joueur, une seconde de vie, rien quand on avance sans bruit,
   et celles d'un adversaire ne s'affichent que si on le voit lui-même. Elles ne montrent donc jamais où est quelqu'un de caché. */
import * as THREE from 'three';
export const MAX = 2,
  VIE = 1.15,
  HAUT = 0.14; // mètres : le voile ne monte jamais plus haut
const N = 40,
  K = 1.28, // taille de l'empreinte
  L = [],
  NUL = new THREE.Matrix4().makeScale(0, 0, 0),
  nz = new THREE.Vector3(),
  av = new THREE.Vector3(),
  dr = new THREE.Vector3(),
  M = new THREE.Matrix4();
let sol_ = null,
  voile = null,
  att = null;
const FIN = 'smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.55, 1.0, u))';
const mat = (vertexShader, fragmentShader) =>
  new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader, fragmentShader }); // prettier-ignore
// contour de la semelle, vu de dessus, en mètres : demi-largeur le long du pied, cambrure comprise
function contour() {
  const w = (y) => Math.max(0, y > -0.02 ? Math.sqrt(Math.max(0, 0.044 ** 2 - Math.max(0, y - 0.066, 0.018 - y) ** 2)) : 0, y < 0 ? Math.sqrt(Math.max(0, 0.037 ** 2 - Math.max(0, y + 0.072, -0.092 - y) ** 2)) : 0, y > -0.09 && y < 0.05 ? 0.029 : 0),
    P = [],
    n = 26;
  for (let i = 0; i < n; i++) { const y = 0.11 - (0.239 * (1 - Math.cos((i / (n - 1)) * Math.PI))) / 2; P.push([w(y), y]); } // prettier-ignore
  return [...P, ...P.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * K, y * K]);
}
export function init(scene) {
  att = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); // âge de 0 à 1, côté du pied, force
  const g = new THREE.PlaneGeometry(0.5, 0.5).rotateX(-Math.PI / 2);
  g.setAttribute('aP', att);
  sol_ = new THREE.InstancedMesh(
    g,
    mat(
      `attribute vec3 aP; varying vec2 vP; varying vec3 vA; void main() { vP = (uv - 0.5) * ${(0.5 / K).toFixed(4)}; vA = aP; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      `varying vec2 vP; varying vec3 vA;
float cap(vec2 p, vec2 a, vec2 b, float r) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }
void main() {
  vec2 p = vec2(vP.x * vA.y, vP.y); float u = vA.x;
  float d = min(cap(p, vec2(0.004, 0.018), vec2(-0.004, 0.066), 0.043), cap(p, vec2(0.0, -0.092), vec2(0.0, -0.072), 0.036));
  // autour de la semelle, douze traits qui s'éteignent à rebours
  float r = length(p), an = fract(atan(p.x, p.y) / 6.2832 + 1.0), k = floor(an * 12.0 + 0.5), da = abs(an * 12.0 - k) / 12.0 * 6.2832 * r, l = mod(k, 3.0) < 0.5 ? 0.026 : 0.014;
  float t = smoothstep(0.0055, 0.0035, da) * step(r, 0.178) * step(0.178 - l, r) * step(mod(k, 12.0) / 12.0, 1.02 - u * 1.1);
  float s = smoothstep(0.005, 0.0025, abs(d + 0.003)), z = smoothstep(0.0, -0.004, d), cr = step(abs(fract(p.y * 34.0) - 0.5), 0.13) * z, lu = exp(-max(d, 0.0) * 46.0) * 0.4;
  float f = max(max(t, s), cr), a = max(max(f, z * 0.42), lu) * vA.z * ${FIN};
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(0.05, 0.62, 0.42), vec3(0.62, 1.0, 0.84), f), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    ),
    N,
  );
  // le voile : le contour de la semelle tiré vers le haut, en huit étages
  const C = contour(),
    R = 8,
    P = [],
    U = [],
    ix = [];
  for (let j = 0; j <= R; j++) C.forEach(([x, y], i) => { P.push(x, 0, -y); U.push(i / C.length, j / R); if (j < R) { const a = j * C.length + i, b = j * C.length + ((i + 1) % C.length); ix.push(a, b, a + C.length, b, b + C.length, a + C.length); } }); // prettier-ignore
  const v = new THREE.BufferGeometry();
  v.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  v.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  v.setAttribute('aP', att);
  v.setIndex(ix);
  voile = new THREE.InstancedMesh(
    v,
    mat(
      `attribute vec3 aP; varying vec2 vU; varying vec3 vA; varying vec2 vS;
void main() {
  vU = uv; vA = aP; float u = aP.x, h = uv.y, m = 1.0 - pow(clamp(1.0 - u * 1.25, 0.0, 1.0), 2.2), g = float(gl_InstanceID) * 1.7;
  vec3 p = position; p.x *= aP.y; vS = p.xz;
  // il monte, ondule et se resserre comme une flamme sans chaleur
  float o = h * m; p.xz *= 1.0 + 0.1 * o - 0.34 * h * h * u;
  p.x += 0.016 * o * sin(u * 6.0 + p.z * 26.0 + g); p.z += 0.014 * o * cos(u * 5.0 + p.x * 30.0 + g);
  p.y = ${HAUT.toFixed(3)} * m * h * (0.8 + 0.2 * sin(uv.x * 25.13 + g + u * 3.0));
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
}`,
      `varying vec2 vU; varying vec3 vA; varying vec2 vS;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float b(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  float u = vA.x, n = b(vec2(vS.x * 46.0 + vS.y * 30.0, vU.y * 2.6 - u * 5.0)) * 0.65 + b(vec2(vS.y * 80.0 - vS.x * 40.0, vU.y * 5.0 - u * 9.0)) * 0.35;
  float a = pow(clamp(1.0 - vU.y, 0.0, 1.0), 1.15) * smoothstep(0.24, 0.72, n + 0.28 * (1.0 - vU.y)) + smoothstep(0.035, 0.0, abs(vU.y - 0.93)) * smoothstep(0.35, 0.7, n) * 0.55;
  a *= vA.z * ${FIN};
  if (a < 0.008) discard;
  gl_FragColor = vec4(mix(vec3(0.16, 0.95, 0.62), vec3(0.86, 1.0, 0.96), vU.y * 0.8 + 0.2 * n), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    ),
    N,
  );
  for (const I of [sol_, voile]) {
    I.frustumCulled = false;
    I.renderOrder = I === sol_ ? 2 : 3;
    for (let i = 0; i < N; i++) I.setMatrixAt(i, NUL);
    scene.add(I);
  }
}
/* Pose une trace. m : à qui elle est ; e : { x, z, dx, dz, i } venu de l'animation ; sol(x, z) : hauteur du sol. */
export function pose(m, e, sol) {
  const y = sol(e.x, e.z);
  if (!Number.isFinite(y)) return;
  const l = Math.hypot(e.dx, e.dz) || 1,
    fx = e.dx / l,
    fz = e.dz / l,
    pente = (ax, az) => { const q = (sol(e.x + ax * 0.12, e.z + az * 0.12) - sol(e.x - ax * 0.12, e.z - az * 0.12)) / 0.24; return Math.abs(q) < 0.8 ? q : 0; }; // prettier-ignore
  av.set(fx, pente(fx, fz), fz).normalize();
  dr.set(-fz, pente(-fz, fx), fx).normalize();
  nz.crossVectors(dr, av).normalize();
  M.makeBasis(dr, nz, av.clone().negate());
  const mine = L.filter((q) => q.m === m && !q.fin);
  if (mine.length >= MAX) mine[0].fin = true; // la plus ancienne s'efface
  L.push({ m, t: 0, k: -1, si: e.i ? 1 : -1, x: M.clone().setPosition(e.x + fx * 0.045 + nz.x * 0.012, y + 0.012, e.z + fz * 0.045 + nz.z * 0.012) });
  if (L.length > N) L.shift();
}
// vu(m) : cette personne est-elle à l'écran sans mur entre nous ? Sinon ses traces s'effacent aussitôt
export function update(dt, vu) {
  if (!sol_) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const s = L[i];
    s.t += dt;
    if (s.k < 0) s.k = vu(s.m) ? 1 : 0; // posée hors de vue : elle naît invisible
    s.k = Math.max(0, Math.min(1, s.k + (s.fin ? -dt * 7 : vu(s.m) ? dt * 8 : -dt * 10)));
    if (s.t >= VIE || (s.fin && s.k <= 0)) L.splice(i, 1);
  }
  sol_.visible = voile.visible = L.length > 0;
  if (!L.length) return;
  for (let i = 0; i < N; i++) {
    const s = L[i];
    sol_.setMatrixAt(i, s ? s.x : NUL);
    voile.setMatrixAt(i, s ? s.x : NUL);
    if (s) att.setXYZ(i, s.t / VIE, s.si, s.k);
  }
  sol_.instanceMatrix.needsUpdate = voile.instanceMatrix.needsUpdate = att.needsUpdate = true;
}
export const vide = () => (L.length = 0);
export const liste = () => L;
