/* Les sept légendaires réservées à un modèle : Dragon, Spectre, Voxel, Atome, Blizzard, Pharaon, Morpho.
   Même contrat que styles.js : geste de recharge, effets, ornements, pièces mobiles (vit), élimination (fin).
   Rien ne flotte à gauche à hauteur de mire, tout s'efface en visant. La peinture et les pièces sont dans nouveautes-3.js.
   Repère de l'arme, en mètres : la main droite à l'origine, l'avant vers -z. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TPS } from './skins.js';
const PI2 = Math.PI * 2,
  memo = (f) => { let v; return () => (v ||= f()); }, // prettier-ignore
  O = new THREE.Object3D();

// ---------- formes : l'avant vers -z ; une couleur par sommet ----------
const teint = (g, c) => {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position, L = new Float32Array(p.count * 3), k = new THREE.Color(); // prettier-ignore
  for (let i = 0; i < p.count; i++) { k.set(typeof c === 'string' ? c : c(p.getX(i), p.getY(i), p.getZ(i))); k.toArray(L, i * 3); } // prettier-ignore
  g.setAttribute('color', new THREE.BufferAttribute(L, 3));
  g.deleteAttribute('uv');
  return g;
};
const boule = (rx, ry, rz, x, y, z, c, n = 10) => teint(new THREE.SphereGeometry(1, n, Math.max(6, n - 2)).scale(rx, ry, rz).translate(x, y, z), c);
const cone = (r, h, x, y, z, rx, rz, c, n = 6) => teint(new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0).rotateX(rx).rotateZ(rz).translate(x, y, z), c);
const JADE = '#0fa868', OR = '#ffc24a', IVOIRE = '#fff1d2'; // prettier-ignore
// un anneau du corps : dos de jade, ventre d'or, une épine de feu
const vertebre = memo(() => mergeGeometries([boule(0.52, 0.56, 0.95, 0, 0, 0, (x, y) => (y < -0.22 ? OR : y > 0.38 ? '#0a7a4c' : JADE), 9), cone(0.2, 0.75, 0, 0.42, 0.05, 0.75, 0, '#ff6a1e', 4)])); // prettier-ignore
const teteDragon = memo(() => {
  const L = [boule(0.72, 0.6, 0.85, 0, 0.1, 0, (x, y) => (y < -0.15 ? OR : JADE), 12), boule(0.46, 0.34, 0.8, 0, 0.12, -1, (x, y) => (y > 0.3 ? '#0a7a4c' : JADE), 12), boule(0.4, 0.15, 0.72, 0, -0.34, -0.82, OR, 10), boule(0.3, 0.08, 0.6, 0, -0.17, -0.85, '#ff4a1a', 8)]; // prettier-ignore
  for (const s of [-1, 1]) {
    L.push(boule(0.17, 0.2, 0.2, s * 0.5, 0.42, -0.42, '#ffe45a', 8), boule(0.07, 0.17, 0.1, s * 0.6, 0.43, -0.54, '#1a0a05', 6), boule(0.13, 0.12, 0.14, s * 0.25, 0.4, -1.65, OR, 6));
    L.push(cone(0.17, 1.5, s * 0.38, 0.52, 0.2, 1.05, -s * 0.28, OR, 6), cone(0.12, 0.7, s * 0.52, 0.5, 0.55, 0.35, -s * 0.5, OR, 5), cone(0.2, 0.95, s * 0.62, 0, 0.3, 1.35, -s * 0.8, '#ff6a1e', 4));
    for (let i = 0; i < 3; i++) L.push(cone(0.06, 0.24, s * (0.36 - i * 0.05), -0.08, -0.85 - i * 0.3, Math.PI, 0, IVOIRE, 4));
    L.push(cone(0.05, 1.7, s * 0.4, 0.05, -1.5, 1.25, -s * 1.15, OR, 4)); // moustache
  }
  return mergeGeometries(L);
});
const matVivante = memo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.25, emissive: '#1a3a1a', emissiveIntensity: 0.4 }));
const braise = memo(() => new THREE.OctahedronGeometry(1, 0));
const matVive = memo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));

// un spectre : tête ronde, traîne qui ondule ; il se voit surtout par les bords
const ame = memo(() => new THREE.LatheGeometry([[0, 1], [0.3, 0.95], [0.54, 0.76], [0.66, 0.46], [0.64, 0.12], [0.52, -0.3], [0.44, -0.8], [0.36, -1.35], [0.2, -1.95], [0.02, -2.5]].map(([r, y]) => new THREE.Vector2(r, y)), 20)); // prettier-ignore
const matAme = memo(() => new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { uT: TPS, uF: { value: 1 } },
  vertexShader: `uniform float uT; varying vec3 vN, vP, vL; void main() { mat4 I = mat4(1.0); float ph = 0.0;
#ifdef USE_INSTANCING
  I = instanceMatrix; ph = float(gl_InstanceID) * 1.7;
#endif
  vec3 q = position; float b = clamp((0.45 - q.y) * 0.4, 0.0, 1.3); q.x += b * 0.34 * sin(uT * 5.0 + q.y * 2.6 + ph); q.z += b * (0.3 * cos(uT * 4.2 + q.y * 2.2 + ph) + 0.35 * b); vL = position;
  vec4 p = modelViewMatrix * I * vec4(q, 1.0); vP = p.xyz; vN = normalMatrix * mat3(I) * normal; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform float uT, uF; varying vec3 vN, vP, vL; void main() { float f = pow(max(0.0, 1.0 - abs(dot(normalize(vN), normalize(-vP)))), 1.5), ba = smoothstep(-2.5, 0.2, vL.y);
  float av = step(vL.z, 0.0), oe = 1.0 - smoothstep(0.75, 1.0, length(vec2((abs(vL.x) - 0.25) / 0.13, (vL.y - 0.48) / 0.2))), bo = 1.0 - smoothstep(0.75, 1.0, length(vec2(vL.x / 0.13, (vL.y - 0.04) / 0.24))), cr = max(oe, bo) * av;
  vec3 c = mix(vec3(0.62, 0.98, 0.92), vec3(0.03, 0.55, 0.5), smoothstep(0.25, 0.9, f)) * (0.72 + 0.28 * smoothstep(-1.2, 0.8, vL.y)); gl_FragColor = vec4(mix(c * 1.15, vec3(0.0, 0.03, 0.04), cr), clamp((0.62 + 0.4 * f) * ba + cr * 0.4, 0.0, 1.0) * uF);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
}));
// un cube aux arêtes cassées
const cube = memo(() => { const c = 0.42, s = new THREE.Shape([[-c, -c], [c, -c], [c, c], [-c, c]].map(([a, b]) => new THREE.Vector2(a, b))); return new THREE.ExtrudeGeometry(s, { depth: 0.84, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 }).translate(0, 0, -c); }); // prettier-ignore
const matCube = memo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.06 }));
const VOX = ['#ffb42a', '#ff5a2a', '#f0204f', '#9a1aa0', '#4a1c98', '#ffe45a'];
const perle = memo(() => new THREE.SphereGeometry(1, 12, 9));
const matNoyau = memo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.18, metalness: 0.1, emissive: '#3a62ff', emissiveIntensity: 0.18 }));
// un flocon à six branches, à plat dans le plan xy
const flocon = memo(() => {
  const L = [], b = (l, w, x, y, a) => new THREE.BoxGeometry(l, w, 0.05).toNonIndexed().rotateZ(a).translate(x, y, 0); // prettier-ignore
  for (let i = 0; i < 6; i++) {
    const G = [b(1, 0.07, 0.5, 0, 0)];
    for (const [d, l] of [[0.34, 0.24], [0.56, 0.32], [0.78, 0.2]]) for (const s of [-1, 1]) G.push(b(l, 0.055, d + (l / 2) * 0.5, s * (l / 2) * 0.87, s * 1.047));
    G.push(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 6).toNonIndexed().rotateX(Math.PI / 2).translate(1, 0, 0));
    for (const g of G) L.push(g.rotateZ((i / 6) * PI2));
  }
  L.push(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 6).toNonIndexed().rotateX(Math.PI / 2));
  return mergeGeometries(L);
});
const matGlace = memo(() => new THREE.MeshStandardMaterial({ color: '#9fdcff', roughness: 0.05, metalness: 0.2, flatShading: true, emissive: '#1a86e0', emissiveIntensity: 0.3 }));
const matGivre = memo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12, metalness: 0.1, flatShading: true, emissive: '#9fdcff', emissiveIntensity: 0.55 }));
const echarde = memo(() => new THREE.OctahedronGeometry(1, 0).scale(0.42, 0.3, 1));
const pointe = memo(() => new THREE.ConeGeometry(0.2, 1, 6, 1).translate(0, 0.5, 0));
// un scarabée : élytres turquoise, corselet, six pattes d'or
const scarabee = memo(() => {
  const B = '#0fa99a', L = [boule(0.5, 0.36, 0.66, 0, 0.12, 0.28, (x, y) => (Math.abs(x) < 0.06 || y < 0 ? OR : B), 14), boule(0.44, 0.3, 0.26, 0, 0.12, -0.42, '#0c6f86', 10), boule(0.26, 0.2, 0.2, 0, 0.08, -0.74, OR, 8)]; // prettier-ignore
  for (const s of [-1, 1]) { for (const [z, a] of [[-0.45, -0.7], [0.05, 0], [0.5, 0.7]]) L.push(teint(new THREE.CylinderGeometry(0.03, 0.07, 0.72, 5).rotateZ(1.25 * -s).translate(s * 0.62, -0.04, 0).rotateY(-s * a).translate(0, 0, z), OR)); L.push(cone(0.06, 0.34, s * 0.14, 0.12, -0.88, -1.3, -s * 0.3, OR, 5)); } // prettier-ignore
  return mergeGeometries(L);
});
const matScarabee = memo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.55, emissive: '#0a4a44', emissiveIntensity: 0.5 }));
const grainSable = memo(() => new THREE.OctahedronGeometry(1, 0).scale(1, 0.7, 0.85));
const matSable = memo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, metalness: 0.2, emissive: '#7a4408', emissiveIntensity: 0.35 }));
const SABLE = ['#f0c068', '#dca048', '#ffd98a', '#c98a3a'];
// un papillon : deux ailes dessinées, qui battent toutes seules
const papillon = memo(() => mergeGeometries([-1, 1].map((s) => { const g = new THREE.PlaneGeometry(1, 1.5, 3, 1).translate(0.5, 0, 0).rotateX(-Math.PI / 2); if (s < 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i)); } return g; }))); // prettier-ignore
const matPapillon = memo(() => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const x = c.getContext('2d');
  x.setTransform(256, 0, 0, -256, 0, 192);
  const H = () => { x.beginPath(); x.moveTo(0.02, 0.1); x.bezierCurveTo(0.2, 0.5, 0.65, 0.78, 0.94, 0.7); x.bezierCurveTo(1, 0.55, 0.86, 0.3, 0.72, 0.06); x.bezierCurveTo(0.5, -0.06, 0.2, -0.04, 0.02, 0.0); }, // prettier-ignore
    B = () => { x.beginPath(); x.moveTo(0.02, 0.05); x.bezierCurveTo(0.3, 0.05, 0.7, 0.06, 0.78, -0.12); x.bezierCurveTo(0.84, -0.4, 0.62, -0.66, 0.42, -0.7); x.bezierCurveTo(0.2, -0.66, 0.08, -0.36, 0.02, -0.1); }; // prettier-ignore
  const g = x.createRadialGradient(0.12, 0, 0.05, 0.12, 0, 0.95);
  g.addColorStop(0, '#0a3fd0'); g.addColorStop(0.35, '#1aa0ff'); g.addColorStop(0.62, '#4fe0ff'); g.addColorStop(0.72, '#1560e8'); g.addColorStop(0.84, '#080a16'); // prettier-ignore
  for (const F of [B, H]) {
    F();
    x.fillStyle = g; x.fill(); // prettier-ignore
    x.lineWidth = 0.05; x.strokeStyle = '#070812'; x.stroke(); // prettier-ignore
    x.save(); x.clip(); x.lineWidth = 0.013; x.beginPath(); // prettier-ignore
    for (let i = 0; i < 7; i++) { const a = F === H ? 0.05 + i * 0.13 : -0.05 - i * 0.19; x.moveTo(0.03, 0); x.quadraticCurveTo(0.45 * Math.cos(a), 0.45 * Math.sin(a) + 0.04, 1.1 * Math.cos(a), 1.1 * Math.sin(a)); } // prettier-ignore
    x.stroke();
    x.restore();
  }
  x.fillStyle = '#eaf6ff';
  for (const [a, b, r] of [[0.86, 0.62, 0.026], [0.8, 0.5, 0.022], [0.76, 0.38, 0.02], [0.7, 0.24, 0.018], [0.7, -0.24, 0.02], [0.66, -0.38, 0.022], [0.57, -0.51, 0.022], [0.46, -0.6, 0.02]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } // prettier-ignore
  x.beginPath(); x.ellipse(0, -0.02, 0.05, 0.3, 0, 0, 7); x.fillStyle = '#0a0a12'; x.fill(); // prettier-ignore
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.3, metalness: 0.2, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.5 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = TPS;
    s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float uT;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
  float ph = 0.0, vi = 4.0;
#ifdef USE_INSTANCING
  ph = float(gl_InstanceID) * 2.399; vi = 13.0 + 5.0 * fract(ph);
#endif
  float ba = 0.35 + 0.85 * sin(uT * vi + ph), ax = abs(position.x); transformed.x *= cos(ba); transformed.y += ax * sin(ba);`);
  };
  m.customProgramCacheKey = () => 'papillon';
  return m;
});
// une onde : un anneau plat qui s'élargit, dans le plan xz
const onde = memo(() => new THREE.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2));
const matOnde = memo(() => new THREE.MeshBasicMaterial({ color: '#28c8ff', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
export const FORMES_LOT2 = { vertebre, matVivante, ame, matAme, cube, matCube, perle, matNoyau, flocon, echarde, matGlace, scarabee, matScarabee, papillon, matPapillon, matVive };

/* Une pièce de plus, accrochée aux grains (elle se cache et s'enlève avec eux). n : nombre d'exemplaires, 0 pour une seule. */
const sup = (I, nom, geo, mat, n, coul) => {
  const S = (I.userData.sup ||= {});
  if (S[nom]) return S[nom];
  const q = n ? new THREE.InstancedMesh(geo(), mat(), n) : new THREE.Mesh(geo(), mat());
  q.frustumCulled = false;
  q.userData.keep = true;
  if (n) for (let i = 0; i < n; i++) { q.setMatrixAt(i, O.matrix.makeScale(0, 0, 0)); if (coul) q.setColorAt(i, new THREE.Color(coul(i))); } // prettier-ignore
  I.add(q);
  return (S[nom] = q);
};
const cache = (I, ...N) => N.forEach((n) => I.userData.sup?.[n] && (I.userData.sup[n].visible = false));

export const stylesLot2 = ({ V, cl, sm, part, sort, mix, h1, rien, mets, corps, base, papier, vorace }) => {
  const creneau = (u, a, b, c, d) => sm(part(u, a, b)) * (1 - sm(part(u, c, d))),
    T3 = [0.42, 0.58, 0.74], bouche = V(0, 0, -0.11), tube = V(0, -0.045, -0.22), _a = V(), _b = V(), _c = V(); // prettier-ignore
  // pose une pièce dont l'avant (-z) regarde dans la direction d
  const vers = (I, i, p, d, s, roule = 0) => {
    O.position.copy(p);
    O.up.set(0, 1, 0);
    O.lookAt(_c.copy(p).sub(d));
    if (roule) O.rotateZ(roule);
    if (Array.isArray(s)) O.scale.set(...s.map((v) => Math.max(1e-5, v)));
    else O.scale.setScalar(Math.max(1e-5, s));
    O.updateMatrix();
    if (I.isInstancedMesh) I.setMatrixAt(i, O.matrix);
    else (I.position.copy(O.position), I.quaternion.copy(O.quaternion), I.scale.copy(O.scale), (I.visible = O.scale.x > 1e-4));
  };
  // le serpent : n anneaux le long du chemin P, la tête en q ; pas : l'écart entre deux anneaux
  const serpent = (I, T, n, P, q, pas, s, k0 = 1) => {
    for (let i = 0; i < n; i++) {
      const a = q - (i + 1) * pas, t = i / (n - 1), e = s * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.18))) * (1 - 0.72 * t * t) * cl(k0 * 2.2 - t); // prettier-ignore
      P(_a, a);
      P(_b, a + pas * 0.5);
      vers(I, i, _a.clone(), _b.sub(_a).normalize().clone(), e);
    }
    const p = P(_a, q).clone(), d = P(_b, q + pas * 0.6).clone().sub(p).normalize(); // prettier-ignore
    vers(T, 0, p, d, s * 1.05 * cl(k0 * 2.2));
    return { p, d };
  };
  const gerbe = (I, i, o, q, R, s, haut = 1) => { const a = h1(i * 3.1) * PI2, e = sort(q), r = R * (0.35 + 0.8 * h1(i * 5.3)); mets(I, i, V(Math.cos(a) * r * e, R * haut * e * (0.3 + 0.9 * h1(i * 7.7)) - 0.3 * q * q, Math.sin(a) * r * e).add(o), s * (1 - q), q * 6 + a, a, q * 4); }; // prettier-ignore
  const vide = (I, n) => { for (let i = 0; i < n; i++) rien(I, i); }; // prettier-ignore
  // le creux de la main gauche, dans le repère de l'arme
  const paume = (rl, h = 0.06) => (rl?.p && rl.qL ? V(-1, 0, 0).multiplyScalar(h).add(V(0, 0.045, 0)).applyQuaternion(rl.qL).add(rl.p) : V(-0.14, -0.05, -0.2));
  /* La recharge à chargeur, commune : l'ancien se défait en grains, le neuf se fait dans la main, un éclat quand il s'enclenche.
     s : taille ; tour : combien les grains tournent en se rassemblant ; leve : l'ancien monte au lieu de tomber. */
  const refait = ({ I, u, d, rl, n }, s, tour = 6, leve = 0) => {
    const A = V(...d.magB).multiplyScalar(0.55).add(V(0, ...d.mag0)),
      M = rl?.mag ? V(...d.magB).multiplyScalar(0.55).applyEuler(new THREE.Euler(...(rl.mr || [0, 0, 0]))).add(rl.mag) : A.clone(); // prettier-ignore
    if (!rl?.mag && rl?.p && u > 0.12 && u < 0.4) M.copy(rl.p).add(V(0.04, 0.03, 0));
    for (let i = 0; i < n; i++) {
      const a = h1(i * 3) * PI2, x = part(u, 0.045, 0.28 + 0.1 * h1(i)), y = part(u, 0.15 + 0.1 * h1(i * 5), 0.4 + 0.07 * h1(i * 5)), f = part(u, 0.585, 0.78); // prettier-ignore
      if (i % 2 && x > 0 && x < 1) mets(I, i, V(Math.cos(a + x * 2) * 0.12 * sort(x), leve ? 0.22 * x * h1(i * 7) - 0.06 : 0.02 - 0.5 * x * x * (0.6 + 0.5 * h1(i * 7)), Math.sin(a + x * 2) * 0.12 * sort(x)).add(A), s * (1 - x), x * 6 + i, a, x * 4); // prettier-ignore
      else if (!(i % 2) && y > 0 && y < 1) { const r = 0.17 * (1 - sm(y)); mets(I, i, V(Math.cos(a + y * tour) * r, 0.14 * (1 - y) * (h1(i) - 0.3), Math.sin(a + y * tour) * r).add(M), s * Math.min(1, y * 5) * (1 - 0.4 * y), y * 8 + i, a - y * tour, y * 3); } // prettier-ignore
      else if (f > 0 && f < 1) gerbe(I, i, A, f, 0.15, s * 0.7);
      else rien(I, i);
    }
    return { A, M };
  };
  // la recharge du fusil à pompe : trois cartouches portées à la trappe
  const cartouches = (C, u, place) => C.forEach((c, i) => {
    const t1 = T3[i], ne = sort(part(u, 0.16 + i * 0.05, 0.32 + i * 0.05)), k = sm(part(u, t1 - 0.12, t1 - 0.02)), q = sm(part(u, t1 - 0.02, t1 + 0.05)); // prettier-ignore
    c.visible = ne > 0.05 && q < 1;
    place(c.position, i, ne);
    c.position.lerp(bouche, k).lerp(tube, q);
    c.rotation.set((1 - ne) * 3, (1 - k) * 0.4 * (i - 1), 0);
    c.scale.setScalar(ne);
  });
  // la main serre plus fort, et claque le chargeur
  const forgeste = (m, u, v, o, d) => { const r = papier.geste(m, u, v, o, d); r.choc = 0.5 * o.bosse(u, 0.03, 0.12) + 1.4 * o.bosse(u, 0.56, 0.7) + 0.4 * o.bosse(u, 0.68, 0.77); return r; }; // prettier-ignore
  // fait tourner un groupe de pièces autour d'un point fixe de l'arme
  const autour = (g, C, e) => { if (!g) return; g.rotation.set(...e); g.position.copy(C).sub(_a.copy(C).applyEuler(g.rotation)); }; // prettier-ignore
  const doux = (D, k, but, dt, v = 8) => (D[k] = (D[k] || 0) + (but - (D[k] || 0)) * (1 - Math.exp(-v * dt)));
  const MAG = [['out', 0.05], ['vol', 0.18], ['in', 0.585], ['fin', 0.74]];
  // l'élimination : un éventail d'os, pour savoir d'où part chaque morceau
  const retombe = (g, q, v0, gr = 5.2, fr = 0.9) => { const e = (1 - Math.exp(-1.7 * q)) * fr, y = g.p.y + v0 * q - gr * q * q, sol = y < g.y + 0.02; return [V(g.p.x + g.v.x * e, sol ? g.y + 0.02 : y, g.p.z + g.v.z * e), sol]; }; // prettier-ignore

  return {
    // ==================== Dragon ====================
    dragon: {
      id: 14,
      n: 40,
      forme: vertebre,
      matiere: matVivante,
      trace: { c: ['#ff8a2a', '#3dffa0'], eclat: ['#ffb03a', '#ff4a10'], feu: ['#fff0b8', '#ff7a1e', '#37d98a'] },
      dose: [0.55, 0.8],
      sons: { mag: MAG },
      insp: [['sort', 0.13], ['vol', 0.27], ['tir', 0.475, 0.55], ['vol', 0.56, 0.7], ['fin', 0.645]],
      geste: forgeste,
      effets({ I, u, insp, nage, d, rl, n }) {
        const T = sup(I, 'tete', teteDragon, matVivante, 0), F = sup(I, 'feu', braise, matVive, 44, (i) => ['#fff3c0', '#ffc24a', '#ff8a1e', '#ff4a0c'][i % 4]); // prettier-ignore
        F.instanceMatrix.needsUpdate = true;
        if (u < 0) {
          if (!(insp >= 0) || nage < 0.02) { vide(I, n); T.visible = false; vide(F, 44); return; } // prettier-ignore
          // il se déroule de la glissière, passe au-dessus de la paume, fait le tour de l'arme et crache
          const P0 = paume(rl, 0.05), P = (o, q) => { const a = q * PI2, w = 0.5 - 0.5 * Math.cos(a), r = mix(0.034, 0.118, nage) * (1 + 0.16 * Math.sin(q * 5)); return o.set(Math.cos(a) * r, 0.03 + Math.sin(a) * r * 0.9, -0.05 - 0.09 * Math.sin(q * 2.6)).lerp(P0, 0.62 * nage * w ** 4); }; // prettier-ignore
          const q = 0.2 + insp * 5.76, { p, d: di } = serpent(I, T, n, P, q, 0.027, 0.0215 * (0.4 + 0.6 * nage), cl(nage * 1.3)); // prettier-ignore
          const s = part(insp, 0.46, 0.6), vise = creneau(insp, 0.42, 0.47, 0.57, 0.6);
          // il tourne la tête vers l'avant pour cracher
          vers(T, 0, p, di.lerp(V(-0.12, 0.1, -1), vise).normalize().clone(), 0.0245 * (0.4 + 0.6 * nage));
          for (let i = 0; i < 44; i++) {
            const t = s * 2.6 - h1(i * 7) * 1.5, k = cl(t); // prettier-ignore
            if (s <= 0 || s >= 1 || t <= 0 || t >= 1) { rien(F, i); continue; } // prettier-ignore
            const l = 0.035 + 0.42 * sort(k), e = 0.11 * k; // prettier-ignore
            mets(F, i, p.clone().addScaledVector(di, l).add(V((h1(i) - 0.5) * e, (h1(i * 3) - 0.3) * e + 0.05 * k * k, (h1(i * 5) - 0.5) * e)), 0.0125 * Math.sin(Math.PI * Math.min(1, k + 0.12)), k * 5 + i, i);
          }
          return;
        }
        // le dragon s'enroule autour du chargeur neuf, puis plonge avec lui dans la poignée
        const A = V(...d.magB).multiplyScalar(0.55).add(V(0, ...d.mag0)), M = rl?.mag ? V(...d.magB).multiplyScalar(0.5).applyEuler(new THREE.Euler(...(rl.mr || [0, 0, 0]))).add(rl.mag) : rl?.p && u < 0.4 ? rl.p.clone().add(V(0.04, 0.03, 0)) : A.clone(); // prettier-ignore
        const k = sm(part(u, 0.1, 0.22)) * (1 - sm(part(u, 0.6, 0.7)));
        if (k > 0.01) serpent(I, T, n, (o, q) => { const a = q * PI2, y = Math.sin(q * 1.9); return o.set(Math.cos(a) * 0.043, y * 0.05, Math.sin(a) * 0.052).add(M); }, 0.4 + u * 5.2, 0.046, 0.0135 * k, 1); // prettier-ignore
        else { vide(I, n); T.visible = false; } // prettier-ignore
        for (let i = 0; i < 44; i++) {
          const x = part(u, 0.045, 0.24 + 0.12 * h1(i)), f = part(u, 0.585, 0.78); // prettier-ignore
          if (f > 0 && f < 1) gerbe(F, i, A, f, 0.18, 0.006);
          else if (x > 0 && x < 1) mets(F, i, V((h1(i * 3) - 0.5) * 0.07, 0.14 * x - 0.06 * h1(i), (h1(i * 9) - 0.5) * 0.08).add(A), 0.0075 * (1 - x), x * 4 + i, i);
          else rien(F, i);
        }
      },
      duree: 5.6,
      // un petit dragon s'enroule autour du canon et veille ; un tir le réveille
      orne: {
        monte(D, { inst, G }) {
          D.I = inst(vertebre(), matVivante(), 20);
          D.T = new THREE.Mesh(teteDragon(), matVivante());
          D.T.userData.keep = true;
          G.add(D.T);
        },
        vit(D, { k, t, dt, stade, vise, nage, choc }) {
          D.s = Math.max(choc, (D.s || 0) - dt * 1.5);
          D.q = (D.q || 0) + dt * (0.13 + 0.05 * stade + 0.9 * D.s);
          const e = k * (1 - vise) * (1 - nage);
          serpent(D.I, D.T, 20, (o, q) => { const a = q * PI2, r = 0.0285 + 0.005 * D.s; return o.set(Math.cos(a) * r, 0.027 + Math.sin(a) * r * 0.98, -0.105 + 0.055 * Math.sin(q * 0.9)); }, D.q, 0.042, 0.0098 * e, 0.55 + 0.15 * stade); // prettier-ignore
        },
      },
      /* Un dragon monte en spirale autour de lui, le corps se fissure de feu ; puis il l'emporte vers le ciel dans une gerbe de braises. */
      fin: {
        tf: [0.85, 3],
        corps: corps('dragon', { color: '#0c5a3c', roughness: 0.3, metalness: 0.35 }, `vec2 p = vec2(atan(vL.z, vL.x) * 3.2, vL.y * 15.0); float ro = floor(p.y), of = 0.5 * mod(ro, 2.0); vec2 q = vec2(fract(p.x * 1.6 + of) - 0.5, fract(p.y)); float d = length(vec2(q.x, q.y - 0.15) * vec2(1.0, 0.75)), on = smoothstep(fK * 2.1 - 1.05, fK * 2.1 - 1.25, vL.y - 0.95 + 0.2 * bz3(vL * 6.0)), bo = smoothstep(0.42, 0.52, d), fi = 1.0 - smoothstep(0.0, 0.07, abs(bz3(vL * 11.0) - 0.5));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.01, 0.3, 0.17) * (0.7 + 0.6 * hz3(vec3(floor(p.x * 1.6 + of), ro, 1.0))), vec3(1.0, 0.62, 0.18), bo), on); lE = (vec3(1.0, 0.3, 0.03) * fi * smoothstep(0.35, 1.0, fK) * 2.2 + vec3(1.0, 0.5, 0.1) * bo * on * 0.35) + vec3(1.0, 0.4, 0.08) * pow(bF, 2.5) * fK;`),
        grain: vertebre,
        matiere: matVivante,
        _p: (c, haut) => (o, q) => { const a = q * PI2, y = q * 0.42; return o.set(c.x + Math.cos(a) * haut(q), c.y - 1 + y, c.z + Math.sin(a) * haut(q)); }, // prettier-ignore
        _feu: (f) => sup(f.I, 'feu', braise, matVive, 90, (i) => ['#fff3c0', '#ffc24a', '#ff8a1e', '#ff4a0c'][i % 4]),
        avant(f, t, c, t1) {
          const T = sup(f.I, 'tete', teteDragon, matVivante, 0), F = this._feu(f), q = part(t, 0.05, t1); // prettier-ignore
          (f.cd ||= c.clone()).lerp(c, 0.3);
          serpent(f.I, T, f.n, this._p(f.cd, (x) => 0.44 + 0.05 * Math.sin(x * 4)), q * 4.4, 0.043, 0.118 * sort(q * 3), 1);
          for (let i = 0; i < 90; i++) { const v = (t * 1.6 + h1(i)) % 1, a = h1(i * 3) * PI2; mets(F, i, V(f.cd.x + Math.cos(a) * (0.25 + 0.3 * v), f.cd.y - 0.9 + 1.7 * h1(i * 7) + 0.35 * v, f.cd.z + Math.sin(a) * (0.25 + 0.3 * v)), 0.017 * q * Math.sin(Math.PI * v), i + v * 4, a); } // prettier-ignore
          F.instanceMatrix.needsUpdate = true;
        },
        apres(f, q, c0, reste) {
          const T = sup(f.I, 'tete', teteDragon, matVivante, 0), F = this._feu(f), w = q * (1 + 0.5 * q); // prettier-ignore
          serpent(f.I, T, f.n, this._p(f.cd || c0, (x) => 0.44 + 0.16 * Math.max(0, x - 4.4)), 4.4 + w * 3.4, 0.043, 0.118 * reste, 1);
          for (let i = 0; i < 90; i++) {
            const g = f.L[i % f.L.length], v0 = 1.2 + 3.4 * h1(i * 3), [p, sol] = retombe(g, q, v0, 4.2, 0.5 + 1.3 * h1(i * 9)); // prettier-ignore
            mets(F, i, p, 0.034 * (0.5 + h1(i)) * reste * (sol ? 0.6 : 1) * (1 - 0.4 * cl(q)), q * 6 + i, i);
          }
          F.instanceMatrix.needsUpdate = true;
        },
      },
    },
    // ==================== Spectre ====================
    spectre: {
      id: 15,
      n: 9,
      forme: ame,
      matiere: matAme,
      trace: { c: ['#7dffe0', '#d8fff5'], eclat: ['#7dffe0', '#1f9c8a'], feu: ['#eafffa', '#5fe8cf', '#1f8f80'] },
      dose: [0.55, 0.8],
      sons: { mag: MAG },
      insp: [['sort', 0.14], ['vol', 0.3, 0.8], ['vol', 0.45, 0.8], ['in', 0.6, 0.7], ['fin', 0.645]],
      geste: forgeste,
      effets({ I, u, insp, nage, d, rl, n }) {
        if (u < 0) {
          // ils sortent de la lanterne l'un après l'autre, viennent voir la main, traversent l'arme, et rentrent aspirés
          const L0 = V(0, 0.053, -0.28), P0 = paume(rl, 0.07); // prettier-ignore
          for (let i = 0; i < n; i++) {
            const a0 = 0.17 + i * 0.022, k = insp >= 0 ? sm(part(insp, a0, a0 + 0.12)) * (1 - sm(part(insp, 0.52 + i * 0.01, 0.6 + i * 0.008))) : 0; // prettier-ignore
            if (k < 0.01) { rien(I, i); continue; } // prettier-ignore
            const t = insp * (7.5 + (i % 3)) + i * 2.1, w = i % 2 ? 1 : -1, P = (o, q) => o.set(Math.cos(q * w) * 0.13, 0.03 + 0.075 * Math.sin(q * 1.4 + i), -0.12 + 0.15 * Math.sin(q * 0.8 + i)).lerp(P0, i < 3 ? 0.75 : 0.1).lerp(L0, 1 - k); // prettier-ignore
            const p = P(_a, t).clone(), v = P(_b, t + 0.06).clone().sub(p).normalize(), s = (i < 3 ? 0.034 : 0.024) * k; // prettier-ignore
            // couché dans le sens du vol, la tête devant
            O.position.copy(p);
            O.quaternion.setFromUnitVectors(V(0, 1, 0), v.lerp(V(0, 1, 0), 0.45).normalize());
            O.rotateY(2.2 + 0.7 * Math.sin(t));
            O.scale.set(s, s * (1 + 0.8 * (1 - k)), s);
            O.updateMatrix();
            I.setMatrixAt(i, O.matrix);
          }
          return;
        }
        // l'ancien chargeur rend son âme ; une autre entre dans le neuf
        const { A, M } = (() => { const A = V(...d.magB).multiplyScalar(0.55).add(V(0, ...d.mag0)); return { A, M: rl?.mag ? V(...d.magB).multiplyScalar(0.5).applyEuler(new THREE.Euler(...(rl.mr || [0, 0, 0]))).add(rl.mag) : A.clone() }; })(); // prettier-ignore
        for (let i = 0; i < n; i++) {
          const a = i * 2.4, x = part(u, 0.04 + 0.02 * i, 0.34 + 0.02 * i), y = part(u, 0.24 + 0.02 * i, 0.5 + 0.01 * i), f = part(u, 0.585, 0.8); // prettier-ignore
          if (i % 2 && x > 0 && x < 1) mets(I, i, V(Math.cos(a) * 0.05 * x - 0.02, 0.16 * x - 0.04, Math.sin(a) * 0.05 * x).add(A), 0.023 * Math.sin(Math.PI * x), 0, 2 + a * 0.3);
          else if (!(i % 2) && y > 0 && y < 1) { const r = 0.12 * (1 - sm(y)); mets(I, i, V(Math.cos(a + y * 7) * r, 0.05 * (1 - y), Math.sin(a + y * 7) * r).add(M), 0.021 * Math.sin(Math.PI * Math.min(1, y + 0.15)), 0.8 * y, a + y * 7); } // prettier-ignore
          else if (f > 0 && f < 1) mets(I, i, V(Math.cos(a) * 0.12 * sort(f), 0.09 * f, Math.sin(a) * 0.12 * sort(f)).add(A), 0.016 * (1 - f), 0, a);
          else rien(I, i);
        }
      },
      duree: 5.6,
      // des feux follets passent sous le canon, derrière la lanterne
      orne: {
        monte(D, { inst }) { D.I = inst(ame(), matAme(), 5); }, // prettier-ignore
        vit(D, { k, t, stade, vise, nage }) {
          for (let i = 0; i < 5; i++) {
            if (i > 1 + stade) { rien(D.I, i); continue; } // prettier-ignore
            const a = t * (0.7 + 0.12 * i) + i * 1.9;
            mets(D.I, i, V(0.032 * Math.cos(a), 0.012 + 0.014 * Math.sin(a * 1.6), -0.17 - 0.075 * (0.5 + 0.5 * Math.sin(a * 0.7 + i))), 0.0088 * k * (1 - vise) * (1 - nage) * (0.7 + 0.3 * Math.sin(a * 2.3)), 0.5, 2.4 + 0.5 * Math.sin(a), 0.3 * Math.cos(a));
          }
        },
      },
      /* Son âme le quitte : un grand spectre se lève du corps, l'emporte, et les petits tournent en remontant. */
      fin: {
        tf: [0.75, 3],
        corps: corps('spectre', { color: '#0b1a1f', roughness: 0.5, metalness: 0.1 }, `float n = bz3(vL * 7.0 - vec3(0.0, fT * 1.5, 0.0)), v = pow(max(0.0, 1.0 - abs(n * 2.0 - 1.0)), 6.0), mo = smoothstep(fK * 2.4 - 0.4, fK * 2.4 - 0.9, vL.y + 0.3 * n); if (fK > 0.45 && hz3(floor(gl_FragCoord.xyz * vec3(0.5, 0.5, 0.0))) < (fK - 0.45) * 1.7) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.01, 0.03, 0.035), mo); lE = vec3(0.12, 0.85, 0.72) * (v * 0.9 + pow(bF, 1.8) * 1.3) * mo;`),
        grain: ame,
        matiere: matAme,
        _g(f, y, s, c, t) { const G = sup(f.I, 'grande', ame, matAme, 0); G.position.set(c.x, c.y + y, c.z); G.scale.set(s * 0.9, s, s * 0.9); G.rotation.y = 0.5 * Math.sin(t * 1.4) + Math.PI; G.visible = s > 0.01; }, // prettier-ignore
        avant(f, t, c, t1) {
          const q = part(t, 0.1, t1);
          for (let i = 0; i < f.n; i++) { if (i > 15) { rien(f.I, i); continue; } const a = i * 2.4 + t * 5, r = 0.75 - 0.35 * q; mets(f.I, i, V(c.x + Math.cos(a) * r, c.y - 0.8 + (i / 16) * 1.5 + 0.2 * q, c.z + Math.sin(a) * r), 0.09 * sort(q * 2), 0.5, -a + 1.57, 0); } // prettier-ignore
          this._g(f, 0.05 + 0.25 * q, 0.42 * sm(part(q, 0.4, 1)), c, t);
        },
        apres(f, q, c0, reste) {
          for (let i = 0; i < f.n; i++) {
            const g = f.L[i], w = i % 2 ? 1 : -1, a = i * 2.4 + w * q * (2.2 + h1(i)), r = 0.3 + 0.75 * q * (0.5 + 0.8 * h1(i * 3)); // prettier-ignore
            mets(f.I, i, V(c0.x + Math.cos(a) * r, g.p.y - 0.2 + q * (0.5 + 1.1 * h1(i * 5)), c0.z + Math.sin(a) * r), 0.085 * reste * (0.5 + 0.7 * h1(i * 7)) * sort(q * 5 + 0.2), 0.35, -a, 0.2 * w);
          }
          this._g(f, 0.3 + 0.62 * q + 0.25 * q * q, 0.42 * (1 + 0.35 * sort(q)) * reste, c0, q + 0.75);
        },
      },
    },
    // ==================== Voxel ====================
    voxel: {
      id: 16,
      n: 54,
      forme: cube,
      matiere: matCube,
      teinte: (i) => VOX[(i * 7 + (i / 5 | 0)) % 6],
      trace: { c: ['#ff4f7a', '#ffc23d', '#9a4dff'], eclat: ['#ffe45a', '#ff3d6e'], feu: ['#fff3b0', '#ff5a4a', '#a03cff'] },
      dose: [0.55, 0.8],
      sons: { mag: MAG },
      insp: [['out', 0.15], ['vol', 0.24, 0.8], ['in', 0.345, 0.7], ['in', 0.405, 0.7], ['in', 0.465, 0.7], ['sort', 0.55, 0.7], ['fin', 0.645]],
      geste: forgeste,
      effets(e) {
        const { I, u, insp, rl, n } = e;
        if (u >= 0) return void refait(e, 0.0135, 4);
        /* Vingt-sept cubes quittent l'arme, se rangent dans la paume en un casse-tête dont trois tranches tournent, puis repartent.
           Les autres dessinent un escalier qui court le long du flanc. */
        const P0 = paume(rl, 0.085), T = 0.0205, R = [[0, 0.33, 0.375], [1, 0.39, 0.435], [2, 0.45, 0.495]]; // prettier-ignore
        const g = new THREE.Euler(0.5, insp * 7, 0.25);
        for (let i = 0; i < n; i++) {
          const de = V((i % 2 ? 1 : -1) * 0.018, 0.02 + 0.045 * h1(i * 3), 0.03 - 0.2 * h1(i * 5)), a0 = 0.15 + 0.1 * h1(i * 11), k = insp >= 0 ? sm(part(insp, a0, a0 + 0.09)) * (1 - sm(part(insp, 0.53 + 0.05 * h1(i), 0.61 + 0.03 * h1(i)))) : 0; // prettier-ignore
          if (k < 0.004) { rien(I, i); continue; } // prettier-ignore
          if (i < 27) {
            const x = [(i % 3) - 1, ((i / 3) | 0) % 3 - 1, ((i / 9) | 0) - 1], q = new THREE.Quaternion(), p = V(...x); // prettier-ignore
            for (const [ax, t0, t1] of R) { const an = (Math.PI / 2) * sm(part(insp, t0, t1)); if (Math.round(p.getComponent(ax)) === 1 || (an > 0 && an < 1.57 && x[ax] === 1 && ax === 0)) { const r = new THREE.Quaternion().setFromAxisAngle(V(ax === 0 ? 1 : 0, ax === 1 ? 1 : 0, ax === 2 ? 1 : 0), an); p.applyQuaternion(r); q.premultiply(r); } } // prettier-ignore
            const G = new THREE.Quaternion().setFromEuler(g);
            p.multiplyScalar(T).applyQuaternion(G).add(P0);
            O.position.copy(de).lerp(p, k).add(V(0, 0.09 * Math.sin(Math.PI * k), 0));
            O.quaternion.identity().slerp(G.multiply(q), k);
            O.scale.setScalar(T * 0.97 * (0.4 + 0.6 * k));
          } else {
            const j = i - 27, t = (insp * 3.2 + j / 27) % 1, a = t * PI2; // prettier-ignore
            O.position.set(Math.cos(a) * 0.075, 0.035 + Math.round((Math.sin(a) * 0.075) / 0.012) * 0.012, 0.03 - 0.012 * Math.round(19 * ((j % 9) / 9)));
            O.quaternion.identity();
            O.scale.setScalar(0.0105 * k);
          }
          O.updateMatrix();
          I.setMatrixAt(i, O.matrix);
        }
      },
      duree: 5.6,
      // des cubes montent marche par marche le long de la carcasse
      orne: {
        monte(D, { inst }) { D.I = inst(cube(), matCube(), 18); for (let i = 0; i < 18; i++) D.I.setColorAt(i, new THREE.Color(VOX[(i * 5) % 6])); }, // prettier-ignore
        vit(D, { k, t, dt, stade, vise, choc, nage }) {
          D.s = Math.max(choc, (D.s || 0) - dt * 2);
          for (let i = 0; i < 18; i++) {
            if (i >= 6 + 4 * stade) { rien(D.I, i); continue; } // prettier-ignore
            const q = (t * 0.22 + h1(i * 7)) % 1, s = i % 2 ? 1 : -1, p = 0.0072; // prettier-ignore
            mets(D.I, i, V(s * (0.021 + p * Math.floor(2.5 * q + 2 * D.s * h1(i))), Math.round((-0.012 + 0.042 * q) / p) * p, 0.02 - Math.round((0.17 * h1(i * 3)) / p) * p), 0.0068 * k * Math.sin(Math.PI * q) * (1 - vise) * (1 - nage));
          }
        },
      },
      // au tir, les cubes de la carcasse s'écartent puis se remettent en place ; à l'inspection ils s'en vont
      vit(g, e) {
        const u = g.userData, D = (u.vieS ||= {}); // prettier-ignore
        D.c = Math.max(e.choc, (D.c || 0) - e.dt * 4);
        for (const [q, s] of [[u.vxG, -1], [u.vxD, 1]]) { if (!q) continue; q.position.set(s * 0.011 * D.c * (1 - e.vise), 0, 0); q.scale.set(Math.max(0.02, 1 - e.nage), 1, 1); } // prettier-ignore
      },
      /* Le corps perd ses détails, bloc par bloc, puis s'effondre en cubes qui s'empilent et s'éteignent un à un. */
      fin: {
        tf: [0.7, 3],
        corps() {
          const a = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, flatShading: true }), U = { k: { value: 0 }, t: { value: 0 } }; // prettier-ignore
          a.onBeforeCompile = (s) => {
            Object.assign(s.uniforms, { fK: U.k, fT: U.t });
            s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float fK; varying vec3 vMo;\nvoid main() {').replace('#include <project_vertex>', `
  vec4 mw = modelMatrix * vec4(transformed, 1.0); float pa = mix(0.012, 0.13, smoothstep(0.0, 0.75, fK)); mw.xyz = mix(mw.xyz, (floor(mw.xyz / pa) + 0.5) * pa, smoothstep(0.0, 0.12, fK)); vMo = mw.xyz; vec4 mvPosition = viewMatrix * mw; gl_Position = projectionMatrix * mvPosition;`);
            s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float fK, fT; varying vec3 vMo;\nvoid main() {').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float pa = mix(0.03, 0.13, smoothstep(0.0, 0.75, fK)); vec3 c = floor(vMo / pa + 0.01); float h = fract(sin(dot(c, vec3(12.98, 78.23, 37.71))) * 43758.5), g = floor(clamp((vMo.y - floor(vMo.y / 3.0) * 3.0) / 1.8 * 5.0 + h * 1.4 - 0.4, 0.0, 4.99));
    vec3 k = g < 1.0 ? vec3(1.0, 0.5, 0.05) : g < 2.0 ? vec3(1.0, 0.13, 0.04) : g < 3.0 ? vec3(0.85, 0.02, 0.1) : g < 4.0 ? vec3(0.32, 0.015, 0.36) : vec3(0.08, 0.015, 0.32); vec3 e = abs(fract(vMo / pa) - 0.5); float ar = smoothstep(0.44, 0.49, max(max(min(e.x, e.y), min(e.y, e.z)), min(e.x, e.z)));
    diffuseColor.rgb = k * (0.75 + 0.5 * h); diffuseColor.rgb *= 1.0 - 0.5 * ar; totalEmissiveRadiance += k * (0.15 + 1.1 * step(0.82, fract(h + fT * 1.3)) * fK); }`);
          };
          a.customProgramCacheKey = () => 'corps-voxel';
          a.userData.U = U;
          return a;
        },
        grain: cube,
        matiere: matCube,
        teinte: (i) => VOX[(i * 7) % 6],
        _s: (f) => sup(f.I, 'plus', cube, matCube, 110, (i) => VOX[(i * 5 + (i / 7 | 0)) % 6]),
        avant(f, t, c, t1) {
          const q = part(t, 0.25, t1), p = 0.13; // prettier-ignore
          this._s(f);
          for (let i = 0; i < f.n; i++) { const v = cl(q * 1.6 - 0.6 * h1(i)), a = h1(i * 3) * PI2, r = 0.22 + 0.4 * v; mets(f.I, i, V(Math.round((c.x + Math.cos(a) * r) / p) * p, Math.round((c.y - 0.9 + 1.6 * h1(i * 7)) / p) * p, Math.round((c.z + Math.sin(a) * r) / p) * p), 0.062 * Math.sin(Math.PI * v)); } // prettier-ignore
        },
        apres(f, q, c0, reste) {
          const S = this._s(f);
          S.instanceMatrix.needsUpdate = true;
          for (let i = 0; i < f.n + 110; i++) {
            const J = i < f.n ? f.I : S, j = i < f.n ? i : i - f.n, g = f.L[i % f.L.length], p = 0.11 * (0.7 + 0.5 * h1(i * 9)), v0 = 0.4 + 2 * h1(i * 5) ** 2, r = 0.35 + 0.8 * h1(i * 3); // prettier-ignore
            const x = g.p.x + (h1(i * 13) - 0.5) * 0.3 + g.v.x * r * 0.8 * (1 - Math.exp(-2 * q)), z = g.p.z + (h1(i * 17) - 0.5) * 0.3 + g.v.z * r * 0.8 * (1 - Math.exp(-2 * q)), sol = g.y + p / 2 + (i % 5 === 0 ? 0.1 : 0), y0 = g.p.y + (h1(i * 19) - 0.5) * 0.3, y = y0 + v0 * q - 5.6 * q * q; // prettier-ignore
            const au = y <= sol, eteint = cl((q - 0.95 - 1.1 * h1(i * 23)) * 9); // prettier-ignore
            const t = Math.min(q, (v0 + Math.sqrt(v0 * v0 + 22.4 * Math.max(0, y0 - sol))) / 11.2), w = Math.round(t * g.w * 0.35) * (Math.PI / 2), k = au ? w : t * g.w * 0.35 * 1.57; // prettier-ignore
            mets(J, j, V(x, Math.max(sol, y), z), p * (1 - eteint) * reste, au ? 0 : k, au ? Math.round(g.a) * 0.4 : k * 0.6, 0);
          }
        },
      },
    },
    // ==================== Atome ====================
    atome: {
      id: 17,
      n: 52,
      forme: perle,
      matiere: matNoyau,
      teinte: (i) => (i < 16 ? (i % 2 ? '#ff2f78' : '#2f8cff') : ['#12c4ff', '#ff4fae', '#ffc81e'][i % 3]),
      trace: { c: ['#59dcff', '#ff6ab8', '#ffe066'], eclat: ['#59dcff', '#ffffff'], feu: ['#ffffff', '#59dcff', '#3a6cff'] },
      dose: [0.5, 0.75],
      sons: { mag: MAG },
      insp: [['sort', 0.15], ['vol', 0.26], ['vol', 0.4, 0.8], ['in', 0.545], ['fin', 0.645]],
      geste: forgeste,
      effets(e) {
        const { I, u, insp, nage, rl, n, d } = e, W = sup(I, 'onde', onde, matOnde, 3); // prettier-ignore
        W.instanceMatrix.needsUpdate = true;
        // un noyau de seize billes, trois orbites de douze points, chacune inclinée
        const noyau = (P, R, k, t) => {
          for (let i = 0; i < 16; i++) { const y = 1 - (2 * (i + 0.5)) / 16, r = Math.sqrt(1 - y * y), a = i * 2.4 + t * 1.5, v = R * 0.24 * (1 + 0.12 * Math.sin(t * 9 + i * 2)); mets(I, i, V(Math.cos(a) * r * v, y * v, Math.sin(a) * r * v).add(P), R * 0.13 * k); } // prettier-ignore
          for (let i = 16; i < n; i++) { const o = i % 3, j = ((i - 16) / 3) | 0, a = t * (5 + o) + o * 2 - j * 0.13, x = Math.cos(a) * R, y = Math.sin(a) * R, b = (o * Math.PI) / 3 + 0.3; mets(I, i, V(x * Math.cos(b), x * Math.sin(b), y).applyAxisAngle(V(0, 0.4, 0.9).normalize(), t * 0.4).add(P), R * (j ? 0.062 * (1 - j / 13) : 0.115) * k); } // prettier-ignore
        };
        if (u < 0) {
          const k = insp >= 0 ? sm(part(insp, 0.16, 0.3)) * (1 - sm(part(insp, 0.54, 0.565))) : 0,
            f = part(insp, 0.55, 0.7), B = 1 + 0.25 * Math.sin(insp * 60) * part(insp, 0.44, 0.54); // prettier-ignore
          if (k > 0.01) noyau(paume(rl, 0.105), mix(0.02, 0.088, k) * B, k, insp * 5.5);
          else if (insp >= 0 && f > 0 && f < 1) {
            // le poing se ferme : la fission court dans l'arme, de l'arrière vers la bouche
            for (let i = 0; i < n; i++) { const q = cl(f * 1.5 - 0.5 * h1(i)), a = h1(i * 3) * PI2 + q * 9, r = 0.05 + 0.05 * Math.sin(Math.PI * q); mets(I, i, V(Math.cos(a) * r, 0.045 + Math.sin(a) * r, 0.18 - 0.85 * q), 0.0085 * Math.sin(Math.PI * q)); } // prettier-ignore
          } else vide(I, n);
          for (let i = 0; i < 3; i++) { const q = part(f, i * 0.16, 0.62 + i * 0.16); if (insp >= 0 && q > 0 && q < 1) mets(W, i, V(0, 0.048, 0.2 - 0.85 * q), 0.03 + 0.07 * Math.sin(Math.PI * q) ** 0.6, Math.PI / 2); else rien(W, i); } // prettier-ignore
          return;
        }
        // le chargeur neuf se construit autour d'un noyau
        const y = part(u, 0.12, 0.42), f = part(u, 0.585, 0.75); // prettier-ignore
        if (y > 0 && u < 0.585) noyau(rl?.mag ? V(...d.magB).multiplyScalar(0.5).applyEuler(new THREE.Euler(...(rl.mr || [0, 0, 0]))).add(rl.mag) : V(-0.01, 0.03, 0).add(rl?.p || V()), 0.075 - 0.02 * y, sm(part(u, 0.12, 0.24)) * (1 - 0.7 * sm(part(u, 0.45, 0.58))), u * 4);
        else if (f > 0 && f < 1) for (let i = 0; i < n; i++) gerbe(I, i, V(...d.magB).multiplyScalar(0.4).add(V(0, ...d.mag0)), f, 0.2, 0.006);
        else vide(I, n);
        for (let i = 0; i < 3; i++) { const q = part(u, 0.585 + i * 0.02, 0.72 + i * 0.02); if (q > 0 && q < 1) mets(W, i, V(0, -0.04, -0.07), 0.05 + 0.13 * sort(q) * (1 - 0.15 * i), 0.1 * i); else rien(W, i); } // prettier-ignore
      },
      duree: 5.6,
      // des électrons longent le canon
      orne: {
        monte(D, { inst }) { D.I = inst(perle(), matVive(), 27); for (let i = 0; i < 27; i++) D.I.setColorAt(i, new THREE.Color(['#59dcff', '#ff6ab8', '#ffe066'][i % 3])); }, // prettier-ignore
        vit(D, { k, t, stade, vise, nage }) {
          for (let i = 0; i < 27; i++) { const o = i % 3, j = (i / 3) | 0; if (o > stade) { rien(D.I, i); continue; } const a = t * (3.4 + o * 0.7) * (o === 1 ? -1 : 1) + o * 2 - j * 0.12 * (o === 1 ? -1 : 1); mets(D.I, i, V(Math.cos(a) * 0.036, 0.046 + Math.sin(a) * 0.03, -0.27 + 0.1 * Math.sin(a * 0.5 + o * 2)), 0.0026 * k * (1 - j / 9) * (1 - vise) * (1 - 0.7 * nage)); } // prettier-ignore
        },
      },
      // les trois anneaux tournent, plus vite après un tir et pendant l'inspection
      vit(g, e) {
        const u = g.userData, D = (u.vieS ||= {}), C = V(0, 0.05, -0.514); // prettier-ignore
        D.c = Math.max(e.choc, (D.c || 0) - e.dt * 0.8);
        const v = (0.7 + 0.35 * e.stade + 9 * D.c + 5 * e.nage) * e.dt;
        D.a = (D.a || 0) + v;
        autour(u.an1, C, [D.a, D.a * 0.35, 0]);
        autour(u.an2, C, [0.4, D.a * 1.4, D.a * 0.5]);
        autour(u.an3, C, [D.a * -1.7, 0, D.a * 0.8]);
      },
      /* Trois orbites se resserrent, le corps devient lumière et se scinde : une onde au sol, des particules qui s'éloignent en spirales. */
      fin: {
        tf: [0.75, 2.6],
        corps: corps('atome', { color: '#0a1430', roughness: 0.3, metalness: 0.3 }, `vec3 p = vL * 10.0; float n = bz3(p + vec3(0.0, -fT * 3.0, 0.0)), l = 1.0 - smoothstep(0.0, 0.1, abs(bz3(vL * 6.0 + fT * 0.6) - 0.5)), g = step(0.93, hz3(floor(vL * 42.0) + floor(fT * 14.0))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.01, 0.03, 0.09), fK); lE = mix(vec3(0.08, 0.5, 1.0), vec3(1.0), smoothstep(0.75, 1.0, fK)) * (l * 1.1 + pow(bF, 2.0) * 1.6 + g * 0.9 + 2.2 * smoothstep(0.7, 1.0, fK)) * smoothstep(0.0, 0.25, fK);`),
        grain: perle,
        matiere: matVive,
        teinte: (i) => ['#59dcff', '#ff6ab8', '#ffe066'][i % 3],
        avant(f, t, c, t1) {
          const q = part(t, 0.05, t1), R = mix(1.05, 0.34, sm(q) ** 2); // prettier-ignore
          (f.cd ||= c.clone()).lerp(c, 0.3);
          for (let i = 0; i < f.n; i++) { const o = i % 3, j = (i / 3) | 0, a = t * (9 + 13 * q) + o * 2.1 - j * 0.1, x = Math.cos(a) * R, y = Math.sin(a) * R, b = (o - 1) * 1.05; mets(f.I, i, V(f.cd.x + x, f.cd.y - 0.15 + y * Math.sin(b), f.cd.z + y * Math.cos(b)), 0.052 * sort(q * 4) * (1 - j / 17)); } // prettier-ignore
        },
        apres(f, q, c0, reste) {
          const W = sup(f.I, 'onde', onde, matOnde, 3), c = f.cd || c0; // prettier-ignore
          W.instanceMatrix.needsUpdate = true;
          for (let i = 0; i < 3; i++) { const e = part(q, i * 0.09, 0.6 + i * 0.12); if (e > 0 && e < 1) mets(W, i, V(c.x, i ? f.L[0].y + 0.05 : c.y - 0.1, c.z), [(0.3 + 3 * sort(e)) * (1 - 0.2 * i), 1, (0.3 + 3 * sort(e)) * (1 - 0.2 * i)], i ? 0 : 0.35); else rien(W, i); } // prettier-ignore
          const N = sup(f.I, 'trace', perle, matVive, 180, (i) => ['#59dcff', '#ff6ab8', '#ffe066', '#ffffff'][((i / 15) | 0) % 4]);
          N.instanceMatrix.needsUpdate = true;
          // douze particules laissent leur trace enroulée, comme sur l'arme
          for (let i = 0; i < 180; i++) {
            const p = (i / 15) | 0, j = i % 15, t = Math.max(0, Math.min(q, 1.25) * 1.15 - j * 0.028), a0 = p * 2.4, w = (p % 2 ? 1 : -1) * (3.2 + 2 * h1(p)), R = 1.5 * (0.6 + 0.6 * h1(p * 3)); // prettier-ignore
            const r = R * sort(t) * (1 - 0.35 * t), a = a0 + w * t * t * 0.8; // prettier-ignore
            mets(N, i, V(c.x + Math.cos(a) * r, c.y - 0.2 + (h1(p * 7) - 0.35) * 1.5 * sort(t), c.z + Math.sin(a) * r), 0.034 * (1 - j / 16) * reste * (t > 0 ? 1 : 0));
          }
          for (let i = 0; i < f.n; i++) { const g = f.L[i], e = 1 - Math.exp(-3 * q); mets(f.I, i, V(g.p.x + g.v.x * 0.7 * e, g.p.y + g.v.y * 0.5 * e, g.p.z + g.v.z * 0.7 * e), 0.026 * g.s * reste * (1 - 0.6 * cl(q))); } // prettier-ignore
        },
      },
    },
    // ==================== Blizzard ====================
    blizzard: {
      id: 18,
      n: 44,
      forme: flocon,
      matiere: matGlace,
      trace: { c: ['#bfeeff', '#ffffff'], eclat: ['#dff7ff', '#5ec8ff'], feu: ['#ffffff', '#a8e4ff', '#4aaef0'] },
      dose: [0.5, 0.75],
      sons: { mag: MAG },
      insp: [['vol', 0.14], ['sort', 0.27], ['vol', 0.4, 0.7], ['in', 0.535], ['fin', 0.645]],
      geste: forgeste,
      effets(e) {
        const { I, u, insp, nage, rl, n } = e, G = sup(I, 'grand', flocon, matGlace, 0), E = sup(I, 'eclats', echarde, matGlace, 40); // prettier-ignore
        E.instanceMatrix.needsUpdate = true;
        if (u >= 0) {
          const { A } = refait(e, 0.012, 7);
          G.visible = false;
          for (let i = 0; i < 40; i++) { const x = part(u, 0.045, 0.3 + 0.1 * h1(i)), f = part(u, 0.585, 0.78); if (f > 0 && f < 1) gerbe(E, i, A, f, 0.19, 0.013); else if (x > 0 && x < 1) mets(E, i, V((h1(i * 3) - 0.5) * 0.09 * (1 + x), -0.55 * x * x + 0.05 * (h1(i * 5) - 0.5), (h1(i * 7) - 0.5) * 0.1).add(A), 0.017 * (1 - 0.6 * x), x * 7 + i, i, x * 5); else rien(E, i); } // prettier-ignore
          return;
        }
        if (!(insp >= 0)) { vide(I, n); vide(E, 40); G.visible = false; return; } // prettier-ignore
        // un grand flocon pousse branche après branche au-dessus de la main, puis le poing l'écrase ; la neige tourne autour de l'arme
        const P = paume(rl, 0.115), k = sort(part(insp, 0.18, 0.4)) * (insp < 0.535 ? 1 : 0), f = part(insp, 0.535, 0.7); // prettier-ignore
        G.visible = k > 0.01;
        G.position.copy(P);
        G.rotation.set(0, 1.57 + 0.55 * Math.sin(insp * 16), insp * 7);
        G.scale.set(0.088 * k, 0.088 * k, 0.16 * k);
        if (f > 0 && !e.d.eclP) e.d.eclP = P.clone();
        else if (f <= 0) e.d.eclP = null;
        for (let i = 0; i < 40; i++) { if (f > 0 && f < 1) gerbe(E, i, e.d.eclP, f, 0.24, 0.02); else rien(E, i); } // prettier-ignore
        for (let i = 0; i < n; i++) { const w = insp * (7 + 4 * h1(i)) + h1(i * 3) * PI2, z = 0.16 - ((h1(i * 5) + insp * 1.2) % 1) * 0.62, r = 0.07 + 0.09 * h1(i * 7); mets(I, i, V(Math.cos(w) * r, 0.03 + Math.sin(w) * r, z), 0.0095 * (0.6 + h1(i * 9)) * nage * Math.sin(Math.PI * cl((0.16 - z) / 0.62)) ** 0.5, w, i, w * 2); } // prettier-ignore
      },
      duree: 5.6,
      // la neige tombe de l'arme, doucement, vers le bas
      orne: {
        monte(D, { inst }) { D.I = inst(flocon(), matGlace(), 26); }, // prettier-ignore
        vit(D, { k, t, dt, stade, vise, choc }) {
          D.s = Math.max(choc, (D.s || 0) - dt * 1.5);
          for (let i = 0; i < 26; i++) { if (i > 7 + 6 * stade) { rien(D.I, i); continue; } const q = (t * (0.24 + 0.14 * h1(i)) + h1(i * 7)) % 1; mets(D.I, i, V((h1(i * 3) - 0.5) * 0.07 * (1 + D.s) + 0.012 * Math.sin(t * 1.7 + i), 0.012 - 0.13 * q, -0.06 - 0.4 * h1(i * 5) + 0.03 * q), 0.0042 * k * Math.sin(Math.PI * q) * (1 - vise) * (0.6 + 0.8 * h1(i * 9)), t + i, i, t * 1.4 + i); } // prettier-ignore
        },
      },
      /* Il gèle debout, des lames de glace sortent du sol autour de lui, puis tout éclate. */
      fin: {
        tf: [0.95, 3.1],
        corps: corps('blizzard', { color: '#9fdcf6', roughness: 0.08, metalness: 0.1 }, `float n = bz3(vL * 9.0) * 0.6 + bz3(vL * 30.0) * 0.4, on = smoothstep(fK * 2.6 - 0.1, fK * 2.6 - 0.4, vL.y + 0.35 * n), fr = 1.0 - smoothstep(0.0, 0.035, abs(bz3(vL * 5.0 + 3.0) - 0.5)), gi = smoothstep(0.5, 0.75, n);
        diffuseColor.rgb = mix(vec3(0.03, 0.06, 0.1), mix(mix(vec3(0.02, 0.2, 0.38), vec3(0.2, 0.7, 0.92), n), vec3(0.88, 0.96, 1.0), max(gi, fr)), on); lE = on * (vec3(0.05, 0.4, 0.7) * (0.22 + pow(bF, 2.0) * 1.1) + vec3(0.5, 0.85, 1.0) * fr * smoothstep(0.6, 1.0, fK) * 1.4) + vec3(0.6, 0.9, 1.0) * (1.0 - smoothstep(0.0, 0.06, abs(on - 0.5))) * 0.8;`),
        grain: echarde,
        matiere: matGivre,
        _p(f, c, k) {
          const S = sup(f.I, 'lames', pointe, matGivre, 22), y = (f.sy ??= f.sol(c.x, c.z, c.y + 0.2)); // prettier-ignore
          S.instanceMatrix.needsUpdate = true;
          for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.32 + 0.38 * h1(i * 3), l = (0.5 + 0.85 * h1(i * 5) ** 1.5) * sort(cl(k * 1.7 - 0.7 * h1(i * 7))); O.position.set(c.x + Math.cos(a) * r, y - 0.02, c.z + Math.sin(a) * r); O.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5).normalize()); O.scale.set(Math.max(1e-5, 0.55 * l), Math.max(1e-5, l), Math.max(1e-5, 0.55 * l)); O.updateMatrix(); S.setMatrixAt(i, O.matrix); } // prettier-ignore
        },
        _n(f, c, t, k) {
          const N = sup(f.I, 'neige', flocon, matGlace, 60);
          N.instanceMatrix.needsUpdate = true;
          for (let i = 0; i < 60; i++) { const a = h1(i * 3) * PI2 + t * (2.6 + h1(i)), r = 0.5 + 0.8 * h1(i * 5); mets(N, i, V(c.x + Math.cos(a) * r, c.y - 0.95 + ((h1(i * 7) * 2.2 + t * 0.5) % 2.2), c.z + Math.sin(a) * r), 0.03 * k * (0.5 + h1(i * 9)), a, t * 2 + i, i); } // prettier-ignore
        },
        avant(f, t, c, t1) {
          (f.cd ||= c.clone()).lerp(c, 0.2);
          vide(f.I, f.n);
          this._p(f, f.cd, part(t, 0.25, t1 * 0.85));
          this._n(f, f.cd, t, sm(part(t, 0.05, 0.4)));
        },
        apres(f, q, c0, reste) {
          for (let i = 0; i < f.n; i++) {
            const g = f.L[i], [p, sol] = retombe(g, q, 1 + 2.4 * h1(i * 3), 5.4, 1.1), s = 0.115 * g.s * reste; // prettier-ignore
            const w = sol ? g.a : g.a + g.w * q; // prettier-ignore
            mets(f.I, i, p, s, sol ? 0 : w, w, sol ? 0 : w * 0.5);
          }
          this._p(f, f.cd || c0, reste);
          this._n(f, f.cd || c0, q + 0.95, reste * (1 - 0.5 * cl(q * 0.6)));
        },
      },
    },
    // ==================== Pharaon ====================
    pharaon: {
      id: 19,
      n: 14,
      forme: scarabee,
      matiere: matScarabee,
      trace: { c: ['#ffcf6a', '#1fd0bd'], eclat: ['#ffcf6a', '#1fd0bd'], feu: ['#fff2c0', '#ffc04e', '#1fd0bd'] },
      dose: [0.5, 0.8],
      sons: { pompe: [['vol', 0.05], ['in', 0.42], ['in', 0.58], ['in', 0.74]] },
      insp: [['vol', 0.13], ['out', 0.22], ['vol', 0.36, 0.9], ['vol', 0.5, 0.7], ['fin', 0.645]],
      geste: vorace.geste,
      effets({ I, C, u, insp, nage, rl, n }) {
        const S = sup(I, 'sable', grainSable, matSable, 130, (i) => SABLE[i % 4]);
        S.instanceMatrix.needsUpdate = true;
        if (u < 0) {
          if (!(insp >= 0)) { vide(I, n); vide(S, 130); return; } // prettier-ignore
          // le sable coule du poing, puis se relève en ruban autour de l'arme ; les scarabées volent en ronde
          const P = paume(rl, 0.01), k = sm(part(insp, 0.17, 0.24)) * (1 - sm(part(insp, 0.4, 0.48))), r2 = sm(part(insp, 0.36, 0.48)) * (1 - sm(part(insp, 0.58, 0.66))); // prettier-ignore
          for (let i = 0; i < 130; i++) {
            const q = (insp * 11 + h1(i * 7)) % 1;
            if (i < 60) { if (k > 0.01) mets(S, i, V((h1(i) - 0.5) * (0.012 + 0.03 * q), -0.02 - 0.3 * q * q - 0.03 * q, (h1(i * 3) - 0.5) * (0.012 + 0.03 * q)).add(P), 0.0058 * k * (0.6 + 0.7 * h1(i * 9)) * (1 - q ** 4), i + q * 5, i); else rien(S, i); } // prettier-ignore
            else { const a = (i / 70) * PI2 * 2.6 + insp * 16, z = 0.2 - ((i - 60) / 70) * 0.72; if (r2 > 0.01) mets(S, i, V(Math.cos(a) * (0.085 + 0.012 * h1(i)), 0.03 + Math.sin(a) * (0.08 + 0.012 * h1(i * 3)), z), 0.0068 * r2 * (0.5 + 0.8 * h1(i * 5)), a, i); else rien(S, i); } // prettier-ignore
          }
          for (let i = 0; i < n; i++) {
            const w = i % 2 ? 1 : -1, a = h1(i) * PI2 + w * insp * (6 + 3 * h1(i * 2)), r = (0.11 + 0.07 * h1(i * 3)) * (0.4 + 0.6 * nage), z = 0.1 - 0.5 * h1(i * 5); // prettier-ignore
            vers(I, i, V(Math.cos(a) * r, 0.03 + Math.sin(a) * r * 0.85, z + 0.03 * Math.sin(a * 2)), V(-Math.sin(a) * w, Math.cos(a) * w * 0.85, 0.15).normalize(), 0.0225 * nage, 0.4 * w);
          }
          return;
        }
        // trois scarabées poussent chacun une cartouche jusqu'à la trappe
        cartouches(C, u, (p, i, ne) => p.set(-0.06 - 0.04 * i, 0.08 + 0.035 * i - 0.25 * (1 - ne), -0.04 - 0.06 * i + 0.006 * Math.sin(u * 24 + i)));
        for (let i = 0; i < n; i++) { const j = i % 3, c = C[j], v = (i / 3) | 0, f = part(u, T3[j], T3[j] + 0.2); if (u < T3[j] && c.scale.x > 0.05 && v < 3) vers(I, i, V((v - 1) * 0.02, v === 1 ? 0.017 : 0.002, 0.03 + 0.004 * Math.sin(u * 60 + i)).add(c.position), V(0, 0, -1), 0.0115 * c.scale.x); else if (f > 0 && f < 1) { const a = i * 2.4; vers(I, i, V(Math.cos(a) * 0.2 * f, 0.02 + 0.1 * f, Math.sin(a) * 0.2 * f).add(bouche), V(Math.cos(a), 0.4, Math.sin(a)).normalize(), 0.0115 * (1 - f * f)); } else rien(I, i); } // prettier-ignore
        for (let i = 0; i < 130; i++) { const j = i % 3, f = part(u, T3[j], T3[j] + 0.17), y = part(u, 0.06 + 0.16 * h1(i), 0.24 + 0.16 * h1(i)); if (f > 0 && f < 1) gerbe(S, i, bouche, f, 0.13, 0.0042); else if (y > 0 && y < 1) mets(S, i, V(Math.cos(i + y * 6) * 0.05 * (1 - y), -0.2 * (1 - y), Math.sin(i + y * 6) * 0.05 * (1 - y)).add(V(-0.06 - 0.04 * j, 0.08 + 0.035 * j, -0.04 - 0.06 * j)), 0.0042 * Math.sin(Math.PI * y), i, i); else rien(S, i); } // prettier-ignore
      },
      duree: 5.6,
      // du sable file sous l'arme, et des scarabées marchent le long du tube
      orne: {
        monte(D, { inst }) { D.I = inst(scarabee(), matScarabee(), 5); D.S = inst(grainSable(), matSable(), 30); for (let i = 0; i < 30; i++) D.S.setColorAt(i, new THREE.Color(SABLE[i % 4])); }, // prettier-ignore
        vit(D, { k, t, stade, vise, nage }) {
          const e = k * (1 - vise);
          for (let i = 0; i < 5; i++) { if (i > stade + 1) { rien(D.I, i); continue; } const a = t * 0.11 * (1 + 0.2 * i) + i * 0.31, q = Math.abs((a % 2) - 1), av = a % 2 < 1 ? 1 : -1, s = i % 2 ? 1 : -1; mets(D.I, i, V(s * 0.0185, 0.0275, -0.15 - 0.3 * q), 0.0062 * e * (1 - nage), 0, av > 0 ? Math.PI : 0, -s * av * 1.1); } // prettier-ignore
          for (let i = 0; i < 30; i++) { const q = (t * (0.5 + 0.3 * h1(i)) + h1(i * 7)) % 1; if (i > 8 + 7 * stade) { rien(D.S, i); continue; } mets(D.S, i, V((h1(i * 3) - 0.5) * 0.02, -0.004 - 0.14 * q * q, 0.03 - 0.36 * h1(i * 5) + 0.02 * q), 0.0021 * e * Math.sin(Math.PI * Math.min(1, q + 0.1)), i, i); } // prettier-ignore
          D.S.instanceMatrix.needsUpdate = true;
        },
      },
      // le scarabée du boîtier entrouvre ses élytres au tir, et les ouvre grand à l'inspection
      vit(g, e) {
        const u = g.userData, D = (u.vieS ||= {}); // prettier-ignore
        D.c = Math.max(e.choc, (D.c || 0) - e.dt * 3);
        const o = doux(D, 'o', (0.08 * e.stade + 0.06 * Math.sin(e.t * 1.6) + (e.u >= 0 ? 0.5 : 0)) * (1 - 0.8 * e.vise) + e.nage * (0.9 + 0.2 * Math.sin(e.t * 26)), e.dt, 12) + 0.5 * D.c;
        autour(u.elH, V(-0.025, 0.037, -0.041), [-0.75 * o, 0.35 * o, 0]);
        autour(u.elB, V(-0.025, 0.035, -0.041), [0.75 * o, 0.35 * o, 0]);
      },
      /* Il devient une statue gravée, qui s'effrite en sable ; les scarabées en sortent et s'enfuient au ras du sol. */
      fin: {
        tf: [0.95, 3.4],
        corps: corps('pharaon', { color: '#c99a52', roughness: 0.8, metalness: 0.05 }, `float an = atan(vL.z, vL.x) * 2.2, on = smoothstep(fK * 2.6 - 0.1, fK * 2.6 - 0.35, vL.y + 0.25 * bz3(vL * 8.0)), n = bz3(vL * 60.0); vec2 c = vec2(an, vL.y * 7.0), f = fract(c), i = floor(c); float h = hz3(vec3(i, 2.0)), t = step(0.12, f.x) * step(f.x, 0.88) * step(0.15, f.y) * step(f.y, 0.85); vec2 q = f - 0.5; float si = h < 0.3 ? abs(length(q) - 0.22) : h < 0.55 ? min(abs(q.x), abs(q.y + 0.1)) : h < 0.8 ? abs(q.y - 0.12 * sin(q.x * 22.0)) : abs(abs(q.x) + abs(q.y) - 0.24); float gr = (1.0 - smoothstep(0.03, 0.07, si)) * t, li = 1.0 - smoothstep(0.0, 0.05, min(f.x, 1.0 - f.x));
        float ef = smoothstep(0.55, 1.0, fK); if (ef > 0.0 && bz3(vL * 26.0) < ef * 0.62) discard; diffuseColor.rgb = mix(vec3(0.05, 0.045, 0.04), vec3(0.8, 0.52, 0.22) * (0.72 + 0.5 * n) * (1.0 - 0.6 * max(gr, li)), on); lE = vec3(0.1, 1.0, 0.85) * gr * on * (0.5 + 1.3 * fK) + vec3(1.0, 0.6, 0.15) * (1.0 - smoothstep(0.0, 0.1, abs(on - 0.5))) * 1.2;`),
        grain: scarabee,
        matiere: matScarabee,
        _s: (f) => sup(f.I, 'sable', grainSable, matSable, 260, (i) => SABLE[i % 4]),
        avant(f, t, c, t1) {
          const S = this._s(f), q = part(t, 0.1, t1); // prettier-ignore
          S.instanceMatrix.needsUpdate = true;
          vide(f.I, f.n);
          for (let i = 0; i < 260; i++) { const a = h1(i * 3) * PI2 + t * 6, v = h1(i * 7), r = 0.75 - 0.4 * q + 0.15 * v; mets(S, i, V(c.x + Math.cos(a) * r, c.y - 1 + 1.9 * v * sort(q * 1.6), c.z + Math.sin(a) * r), 0.017 * sort(q * 2) * (0.5 + h1(i * 9)), a, i); } // prettier-ignore
        },
        apres(f, q, c0, reste) {
          const S = this._s(f);
          S.instanceMatrix.needsUpdate = true;
          for (let i = 0; i < 260; i++) {
            const g = f.L[i % f.L.length], y0 = g.p.y + (h1(i * 5) - 0.5) * 0.35, re = 0.35 * h1(i * 11), t = Math.max(0, q - re * 1.6), a = h1(i * 3) * PI2, R = 0.62 * Math.sqrt(h1(i * 7)), tas = g.y + 0.2 * (1 - R / 0.62) * (0.5 + 0.5 * h1(i * 13)), y = Math.max(tas, y0 - 4.6 * t * t), k = cl((y0 - y) / Math.max(0.01, y0 - tas)); // prettier-ignore
            mets(S, i, V(mix(g.p.x + (h1(i * 17) - 0.5) * 0.25, c0.x + Math.cos(a) * R, k), y, mix(g.p.z + (h1(i * 19) - 0.5) * 0.25, c0.z + Math.sin(a) * R, k)), 0.036 * (0.6 + 0.6 * h1(i * 9)) * reste, i, i * 2);
          }
          for (let i = 0; i < f.n; i++) {
            if (i > 23) { rien(f.I, i); continue; } // prettier-ignore
            const t = Math.max(0, q - 0.35 - 0.3 * h1(i * 3)), a = i * 2.4 + 0.5 * Math.sin(t * 5 + i), r = 0.12 + 1.5 * t * (0.7 + 0.5 * h1(i)), y = f.L[i].y + 0.03 + 0.17 * Math.max(0, 1 - r / 0.6); // prettier-ignore
            mets(f.I, i, V(c0.x + Math.cos(a) * r, y + 0.006 * Math.abs(Math.sin(t * 40 + i)), c0.z + Math.sin(a) * r), 0.075 * (0.7 + 0.5 * h1(i * 7)) * sort(t * 7) * reste, 0, -a - Math.PI / 2 + 0.25 * Math.sin(t * 5 + i));
          }
        },
      },
    },
    // ==================== Morpho ====================
    morpho: {
      id: 20,
      n: 30,
      forme: papillon,
      matiere: matPapillon,
      trace: { c: ['#4fe0ff', '#2a6cff', '#b06cff'], eclat: ['#7ad8ff', '#2a6cff'], feu: ['#eaf8ff', '#4fc8ff', '#5a4cff'] },
      dose: [0.45, 0.7],
      sons: { mag: [['out', 0.1], ['in', 0.55]] },
      insp: [['vol', 0.14], ['sort', 0.26, 0.8], ['vol', 0.44, 0.8], ['vol', 0.55, 0.7], ['fin', 0.65]],
      geste: null, // ce fusil ne recharge pas : tout est dans le verrou
      effets({ I, u, v, insp, nage, d, rl, n }) {
        const G = sup(I, 'grand', papillon, matPapillon, 0);
        if (insp >= 0) {
          // un grand papillon quitte le fût, se pose au bout du doigt, puis rentre ; les autres montent en spirale autour du canon
          const D = V(-0.034, 0.06, -0.1), F = rl?.p && rl.qL ? V(0, 0.105, 0).applyQuaternion(rl.qL).add(rl.p).add(V(0, 0.012, 0)) : D, a = sm(part(insp, 0.17, 0.3)), b = sm(part(insp, 0.52, 0.64)), k = sm(part(insp, 0.16, 0.22)) * (1 - sm(part(insp, 0.6, 0.65))); // prettier-ignore
          G.visible = k > 0.01;
          G.position.copy(D).lerp(F, a * (1 - b)).add(V(0.02 * Math.sin(insp * 40), 0.07 * Math.sin(Math.PI * a) + 0.06 * Math.sin(Math.PI * b), 0));
          G.rotation.set(0.5, 0.35 * Math.sin(insp * 9), 0.95); // les ailes ouvertes vers l'œil
          G.scale.setScalar(0.09 * k + 1e-5);
          for (let i = 0; i < n; i++) {
            const w = i % 2 ? 1 : -1, q = (insp * 1.6 + h1(i * 5)) % 1, t = h1(i) * PI2 + w * insp * (8 + 3 * h1(i * 2)), r = 0.07 + 0.09 * h1(i * 3); // prettier-ignore
            vers(I, i, V(Math.cos(t) * r, 0.03 + Math.sin(t) * r, 0.16 - 0.75 * q), V(-Math.sin(t) * w * 0.7, Math.cos(t) * w * 0.7, -0.6).normalize(), 0.0235 * nage * (0.7 + 0.6 * h1(i * 7)) * Math.sin(Math.PI * q) ** 0.5);
          }
          return;
        }
        G.visible = false;
        const o = V(...(d.port || [0.03, 0.05, -0.05])), k = part(v, 0.38, 1); // prettier-ignore
        for (let i = 0; i < n; i++) {
          const q = cl(k * 1.2 - 0.2 * h1(i * 3));
          if (v < 0 || q <= 0 || q >= 1 || i > 15) { rien(I, i); continue; } // prettier-ignore
          const e = sort(q);
          vers(I, i, V(0.02 + 0.17 * h1(i * 7) * e, 0.12 * e * (h1(i * 5) - 0.1), (h1(i * 11) - 0.35) * 0.26 * e).add(o), V(0.8, 0.5, h1(i) - 0.5).normalize(), 0.017 * Math.sin(Math.PI * q) * (0.6 + 0.7 * h1(i * 9)));
        }
      },
      duree: 5.8,
      // quelques papillons suivent l'arme, plus bas que la lunette
      orne: {
        monte(D, { inst }) { D.I = inst(papillon(), matPapillon(), 7); }, // prettier-ignore
        vit(D, { k, t, dt, stade, vise, nage, choc }) {
          D.s = Math.max(choc, (D.s || 0) - dt);
          for (let i = 0; i < 7; i++) { if (i > 1 + stade * 1.7) { rien(D.I, i); continue; } const w = i % 2 ? 1 : -1, a = w * t * (0.8 + 0.3 * h1(i)) + i * 2.1, r = 0.045 + 0.02 * h1(i * 3) + 0.05 * D.s; vers(D.I, i, V(Math.cos(a) * r, 0 + 0.028 * Math.sin(a * 1.6 + i), -0.2 - 0.3 * h1(i * 5) + 0.05 * Math.sin(a)), V(-Math.sin(a) * w, 0.3, Math.cos(a) * w).normalize(), 0.0125 * k * (1 - vise) * (1 - nage)); } // prettier-ignore
        },
      },
      // les ailes du fût respirent, claquent au tir, battent à l'inspection
      vit(g, e) {
        const u = g.userData, D = (u.vieS ||= {}); // prettier-ignore
        D.c = Math.max(e.choc, (D.c || 0) - e.dt * 3);
        const o = doux(D, 'o', (0.12 + 0.1 * e.stade + 0.05 * Math.sin(e.t * 1.5)) * (1 - 0.9 * e.vise) + e.nage * (0.62 + 0.42 * Math.sin(e.t * 7)), e.dt, 14) + 0.45 * D.c * (1 - e.vise);
        autour(u.ailG, V(-0.024, 0.029, -0.234), [0, -0.95 * o, 0]);
        autour(u.ailD, V(0.024, 0.029, -0.234), [0, 0.95 * o, 0]);
      },
      /* La soie l'enveloppe ; de grandes ailes s'ouvrent dans son dos, et il n'est plus qu'une nuée de papillons. */
      fin: {
        tf: [0.95, 3.2],
        corps: corps('morpho', { color: '#e8eefc', roughness: 0.5 }, `float n = bz3(vL * 5.0), a = atan(vL.z, vL.x), so = max(smoothstep(0.72, 0.95, sin(vL.y * 70.0 + a * 3.0 + n * 7.0)), smoothstep(0.75, 0.95, sin(vL.y * 55.0 - a * 4.0 + n * 9.0))), on = smoothstep(fK * 3.0 - 0.1, fK * 3.0 - 0.5, abs(vL.y - 0.95) * 1.2 + 0.3 * n), ou = smoothstep(0.55, 1.0, fK + 0.25 * (n - 0.5));
        vec3 iv = mix(vec3(0.0, 0.12, 0.85), vec3(0.1, 0.8, 1.0), bF); diffuseColor.rgb = mix(vec3(0.05, 0.06, 0.12), mix(vec3(0.72, 0.8, 0.95), vec3(1.0), so), on); diffuseColor.rgb = mix(diffuseColor.rgb, iv, ou); lE = vec3(0.35, 0.5, 0.9) * so * on * 0.35 + iv * (ou * (0.8 + 1.2 * so) + pow(bF, 3.0) * on * 0.6);`),
        grain: papillon,
        matiere: matPapillon,
        _a(f, c, s, y) { const G = sup(f.I, 'ailes', papillon, matPapillon, 0); G.visible = s > 0.01; G.position.set(c.x, c.y + y, c.z); G.rotation.set(1.35, f.m.root.rotation.y || 0, 0, 'YXZ'); G.scale.setScalar(Math.max(1e-4, s)); }, // prettier-ignore
        avant(f, t, c, t1) {
          for (let i = 0; i < f.n; i++) { const q = part(t, 0.1 + 0.4 * h1(i), t1), a = i * 2.4 + t * 5, r = 0.8 - 0.35 * q; vers(f.I, i, V(c.x + Math.cos(a) * r, c.y - 0.8 + (i / f.n) * 1.6, c.z + Math.sin(a) * r), V(-Math.sin(a), 0.2, Math.cos(a)).normalize(), 0.075 * sort(q * 2) * (0.6 + 0.6 * h1(i * 7))); } // prettier-ignore
          this._a(f, c, 0.95 * sort(part(t, t1 * 0.5, t1)), 0.1);
        },
        apres(f, q, c0, reste) {
          for (let i = 0; i < f.n; i++) {
            const g = f.L[i], w = i % 2 ? 1 : -1, a = i * 2.4 + w * (1 + 1.8 * q), r = 0.25 + 1.6 * sort(q * 0.6) * (0.45 + 0.8 * h1(i * 3)), y = g.p.y + q * (0.35 + 0.95 * h1(i * 5)) + 0.07 * Math.sin(q * 7 + i); // prettier-ignore
            vers(f.I, i, V(c0.x + Math.cos(a) * r, y, c0.z + Math.sin(a) * r), V(Math.cos(a) * 0.6 - Math.sin(a) * w, 0.55, Math.sin(a) * 0.6 + Math.cos(a) * w).normalize(), 0.125 * reste * (0.6 + 0.7 * h1(i * 7)));
          }
          this._a(f, c0, 0.95 * (1 - sm(part(q, 0.5, 1.5))), 0.1 + 1.1 * q * q);
        },
      },
    },
  };
};
