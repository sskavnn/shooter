/* Armes légendaires : leur façon de recharger et les effets qui vont avec.
   Même durée que l'arme normale, au centième près : rien ici ne change une partie.
   Tout dépend seulement de l'avancement du geste (u, de 0 à 1) : les autres joueurs, le film et le ralenti voient la même chose.
   Repère de l'arme, en mètres : l'origine est la main droite, l'avant est vers -z. */
import * as THREE from 'three';
import { STYLES } from './styles.js';
import { fond, tire } from './recharges.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  sm = (t) => ((t = cl(t)), t * t * (3 - 2 * t)),
  part = (u, a, b) => cl((u - a) / (b - a)),
  sort = (t) => 1 - (1 - cl(t)) ** 3, // part vite, finit doucement
  PI2 = Math.PI * 2,
  AXE = V(0, -0.012, -0.03); // le doigt dans le pontet : l'arme tourne autour
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* Le geste. Rend la même chose que la recharge normale (man.js), avec en plus : tour (l'arme tourne au doigt), roule (elle tourne
   sur elle-même), me / mr (taille et rotation du chargeur). */
export function geste(style, m, u, vide, { G0, trajet, bosse, ceint }) {
  const d = m.gun[0].userData,
    court = m.short;
  if (STYLES[style]) return STYLES[style].geste(m, u, vide, { G0, trajet, bosse, ceint }, d);
  if (d.pump) {
    const L = {
      prisme: [[0, ...G0], [0.12, -0.07, -0.17, 0.0], [0.34, -0.09, -0.2, -0.03], [0.72, -0.07, -0.16, -0.08], [0.88, ...G0], [1.01, ...G0]],
      abysse: [[0, ...G0], [0.12, -0.06, -0.18, 0.02], [0.4, -0.1, -0.23, -0.06], [0.72, -0.07, -0.17, -0.12], [0.88, ...G0], [1.01, ...G0]],
      contretemps: [[0, ...G0], [0.12, -0.09, -0.06, -0.01], [0.3, -0.1, -0.03, -0.04], [0.42, -0.07, -0.05, -0.05], [0.5, -0.1, -0.025, -0.03], [0.58, -0.07, -0.05, -0.05], [0.66, -0.1, -0.025, -0.03], [0.74, -0.07, -0.05, -0.05], [0.88, ...G0], [1.01, ...G0]],
      ultime: [[0, ...G0], [0.12, -0.1, -0.09, -0.02], [0.32, -0.13, -0.11, -0.05], [0.42, -0.08, -0.12, -0.05], [0.5, -0.12, -0.1, -0.05], [0.58, -0.08, -0.12, -0.05], [0.66, -0.12, -0.1, -0.05], [0.74, -0.08, -0.12, -0.05], [0.88, ...G0], [1.01, ...G0]],
      dorure: [[0, ...G0], [0.12, -0.085, 0.0, 0.165], [0.2, -0.085, 0.0, 0.165], [0.31, -0.14, 0.06, -0.02], [0.42, -0.1, -0.15, 0.0], [0.74, -0.08, -0.15, -0.12], [0.9, ...G0], [1.01, ...G0]],
    }[style]; // prettier-ignore
    const p = trajet(L, u);
    return { p, o: sm(part(u, 0.04, 0.12)) * (1 - sm(part(u, 0.78, 0.88))) * 0.7, mag: null, voir: false, choc: [0.42, 0.58, 0.74].reduce((a, t) => a + 0.8 * bosse(u, t - 0.02, t + 0.1), 0), rack: bosse(u, 0.89, 1), ouvert: 0, tour: 0, roule: style === 'dorure' ? PI2 * sm(part(u, 0.73, 0.89)) : 0, poing: 0 }; // prettier-ignore
  }
  const maison = V(0, ...d.mag0),
    M0 = V(...d.magB).add(maison).add(V(-0.056, -0.018, 0)),
    b = [M0.x, M0.y, M0.z],
    en = (x, y, z) => [b[0] + x, b[1] + y, b[2] + z - (court ? 0.3 * y : 0)],
    H = court ? null : [-0.085, 0.042, 0.012];
  if (style === 'prisme') {
    const p = trajet([[0, ...G0], [0.1, ...en(-0.09, -0.02, -0.02)], [0.28, ...en(-0.12, -0.1, 0)], [0.48, ...en(-0.07, -0.13, 0.01)], [0.58, ...en(-0.02, -0.045, 0)], [0.62, ...b], [0.66, ...b], [0.8, ...G0], [1.01, ...G0]], u); // prettier-ignore
    const n = part(u, 0.46, 0.57);
    return { p, tenu: [{ s: 'mag', a: 0.62, b: 0.66, fond: 0 }], o: 0.55 * sm(part(u, 0.02, 0.1)) * (1 - sm(part(u, 0.58, 0.64))) + (court ? sm(part(u, 0.66, 0.78)) : 0), mag: maison.clone(), voir: u < 0.12 || u > 0.46, me: u < 0.2 ? 1 : 0.15 + 0.85 * sort(n) + 0.12 * Math.sin(n * Math.PI), choc: bosse(u, 0.59, 0.7), tire: 0, ouvert: vide && u < 0.73 ? 1 : 0, tour: 0, roule: 0 }; // prettier-ignore
  }
  if (style === 'ultime') {
    // le chargeur est arraché, avalé dans la paume, et en ressort plein
    const p = trajet([[0, ...G0], [0.07, ...en(0, -0.02, 0)], [0.11, ...b], [0.2, ...en(-0.05, -0.15, 0)], [0.3, ...en(-0.1, -0.17, -0.01)], [0.42, ...en(-0.105, -0.155, -0.015)], [0.53, ...en(-0.02, -0.1, 0.005)], [0.6, ...b], [0.65, ...b], [0.8, ...G0], [1.01, ...G0]], u), // prettier-ignore
      tient = u > 0.11 && u < 0.6;
    return { p, tenu: [{ s: 'mag', a: 0.11, b: 0.64, fond: 0.6 }], o: 0, mag: tient ? p.clone().sub(M0).add(maison) : maison.clone(), voir: u < 0.31 || u > 0.38, me: Math.max(0.03, u < 0.35 ? 1 - sm(part(u, 0.17, 0.3)) : sort(part(u, 0.38, 0.5))), choc: 0.6 * bosse(u, 0.09, 0.18) + 1.3 * bosse(u, 0.57, 0.7), tire: 0, ouvert: vide && u < 0.72 ? 1 : 0, tour: 0, roule: 0 }; // prettier-ignore
  }
  if (style === 'contretemps') {
    /* Le chargeur tombe, se fige en l'air ; la main remonte le temps d'un tour de cadran, et il revient tout seul, plein. */
    const c = V(-0.1, d.my - 0.045, -0.02), // la main tourne devant le cadran
      tour = (k) => [c.x, c.y + 0.036 * Math.cos(k), c.z + 0.045 * Math.sin(k)],
      p = trajet([[0, ...G0], [0.07, ...en(-0.03, -0.03, 0)], [0.17, ...tour(0)], [0.23, ...tour(1.57)], [0.29, ...tour(3.14)], [0.35, ...tour(4.71)], [0.41, ...tour(6.28)], [0.5, ...en(-0.05, -0.12, 0.01)], [0.6, ...b], [0.65, ...b], [0.8, ...G0], [1.01, ...G0]], u), // prettier-ignore
      y = u < 0.42 ? sort(part(u, 0.04, 0.22)) : 1 - part(u, 0.42, 0.59) ** 2.2,
      flotte = Math.sin(u * 30) * 0.004 * y;
    return { p, tenu: [{ s: 'mag', a: 0.6, b: 0.65, fond: 0 }], o: 0.5 * sm(part(u, 0.08, 0.16)) * (1 - sm(part(u, 0.42, 0.5))), mag: maison.clone().add(V(-0.03 * y, -0.24 * y + flotte, -0.05 * y)), mr: [-0.55 * y, 0.35 * y, 0.5 * y], voir: true, choc: 0.7 * bosse(u, 0.02, 0.1) + 1.1 * bosse(u, 0.57, 0.7), tire: 0, ouvert: vide && u < 0.72 ? 1 : 0, tour: 0, roule: 0 }; // prettier-ignore
  }
  if (style === 'abysse') {
    const e = part(u, 0.26, 0.6),
      k = 1 - sm(e),
      p = trajet([[0, ...G0], [0.12, ...en(-0.1, -0.05, 0)], [0.3, ...en(-0.09, -0.25, 0.04)], [0.52, ...en(-0.08, -0.12, 0.01)], [0.61, ...en(-0.07, -0.05, 0)], [0.67, ...en(-0.07, -0.05, 0)], [0.82, ...G0], [1.01, ...G0]], u); // prettier-ignore
    return { p, o: 0, mag: maison.clone().add(V(Math.cos(e * 8) * 0.075 * k, -0.33 * k, Math.sin(e * 8) * 0.06 * k)), mr: [k * 0.7, k * PI2 * 1.5, k * 0.5], voir: u > 0.27, me: 0.3 + 0.7 * sort(part(u, 0.27, 0.36)), choc: 0.6 * bosse(u, 0.59, 0.74) + 0.25 * Math.sin(u * 14) * sm(part(u, 0.1, 0.2)) * (1 - sm(part(u, 0.55, 0.62))), tire: 0, ouvert: vide && u < 0.75 ? 1 : 0, tour: 0, roule: 0 }; // prettier-ignore
  }
  // dorure
  if (court) {
    const p = trajet([[0, ...G0], [0.06, G0[0] - 0.03, G0[1] - 0.05, G0[2]], [0.24, ...ceint], [0.32, ...ceint], [0.47, ...en(0, -0.09, 0.01)], [0.55, ...b], [0.6, ...b], [0.7, ...en(-0.12, -0.08, 0.05)], [0.95, ...en(-0.12, -0.08, 0.05)], [1.01, ...G0]], u), // prettier-ignore
      tient = u > 0.3 && u < 0.55;
    return { p, tenu: [{ s: 'mag', a: 0.32, b: 0.59, fond: 0.55 }], o: 0, mag: tient ? p.clone().sub(M0).add(maison) : null, voir: u > 0.3, choc: 1.2 * bosse(u, 0.52, 0.64), tire: 0, ouvert: vide && u < 0.62 ? 1 : 0, tour: PI2 * (2 * sm(part(u, 0.08, 0.42)) + 2 * sm(part(u, 0.66, 0.95))), roule: 0 }; // prettier-ignore
  }
  const K = [[0, ...G0], [0.08, G0[0] - 0.04, G0[1] - 0.05, G0[2] + 0.05], [0.17, ...ceint], [0.22, ...ceint], [0.33, ...en(-0.1, -0.05, 0.02)], [0.37, ...en(-0.1, 0.0, 0.01)], [0.43, ...en(-0.1, -0.1, 0.02)], [0.5, ...en(-0.07, -0.06, 0.01)], [0.55, ...en(0, -0.09, 0.01)], [0.61, ...b], [0.64, ...b]]; // prettier-ignore
  if (vide) K.push([0.71, ...H], [0.77, H[0], H[1], H[2] + 0.05], [0.8, H[0] - 0.03, H[1], H[2] + 0.03]);
  K.push([0.86, G0[0] - 0.07, G0[1] - 0.05, G0[2] + 0.02], [0.95, G0[0] - 0.05, G0[1] - 0.04, G0[2]], [1.01, ...G0]);
  const p = trajet(K, u),
    vol = part(u, 0.36, 0.5), // le chargeur est en l'air
    mag = u > 0.21 && u < 0.61 ? p.clone().sub(M0).add(maison) : null;
  if (mag && vol > 0 && vol < 1) {
    const A = trajet(K, 0.36).sub(M0).add(maison),
      B = trajet(K, 0.5).sub(M0).add(maison);
    mag.copy(A.lerp(B, vol)).add(V(-0.02 * Math.sin(vol * Math.PI), 0.2 * 4 * vol * (1 - vol), 0));
  }
  // la poignée en T part de devant ; le levier, lui, est resté au fond avec la culasse
  const T = d.tirette ? (q) => sm(part(q, 0.71, 0.77)) : fond(0.71, 0.77),
    tirer = vide && u > 0.71 ? T(u) * (1 - sm(part(u, 0.785, 0.81))) : 0;
  return { p, tenu: [{ s: 'mag', a: 0.215, b: 0.36, db: 0.04 }, { s: 'mag', a: 0.5, b: 0.64, da: 0.05 }, ...(vide ? [tire(d.tirette ? 'te' : 'levier', 0.71, 0.77, d, T)] : [])], tirette: tirer, o: vide ? sm(part(u, 0.64, 0.71)) * (1 - sm(part(u, 0.8, 0.86))) : 0, mag, mr: vol > 0 && vol < 1 ? [-PI2 * 2 * vol, 0, 0] : null, voir: u > 0.21, choc: 1.2 * bosse(u, 0.58, 0.7) + 0.7 * bosse(u, vide ? 0.76 : 9, vide ? 0.84 : 10), tire: tirer, ouvert: vide && u < 0.77 ? 1 : 0, tour: 0, roule: -1.5 * bosse(u, 0, 0.2) + PI2 * sm(part(u, 0.8, 0.97)), poing: -1.5 * bosse(u, 0, 0.2) }; // prettier-ignore
}

// ---------- effets ----------
const N = 18,
  R = rng(4711),
  ALEA = [...Array(N)].map(() => ({ d: V(R() * 2 - 1, R() * 1.6 - 0.6, R() * 2 - 1).normalize(), a: R() * PI2, s: 0.6 + R() * 0.8, w: R() * 6 - 3, t: R() }));
let mats = null;
const matieres = () =>
  (mats ||= {
    prisme: new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.35, roughness: 0.08, flatShading: true }),
    dorure: new THREE.MeshStandardMaterial({ color: '#ffc04a', metalness: 0.7, roughness: 0.2, emissive: '#ff9a1c', emissiveIntensity: 0.7 }),
    ultime: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    contretemps: new THREE.MeshStandardMaterial({ color: '#5cffc0', roughness: 0.3, emissive: '#12ff9c', emissiveIntensity: 1.6 }),
    abysse: new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 vN, vP; void main() { mat4 I = mat4(1.0);
#ifdef USE_INSTANCING
  I = instanceMatrix;
#endif
  vec4 p = modelViewMatrix * I * vec4(position, 1.0); vP = p.xyz; vN = normalMatrix * mat3(I) * normal; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec3 vN, vP; void main() { vec3 n = normalize(vN), v = normalize(-vP); float f = pow(max(0.0, 1.0 - abs(dot(n, v))), 2.2), h = pow(max(0.0, dot(n, normalize(v + vec3(-0.5, 0.9, 0.3)))), 40.0);
  gl_FragColor = vec4(mix(vec3(0.05, 0.4, 0.75), vec3(0.55, 0.97, 1.0), f) + h, 0.13 + f * 0.75 + h);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    }),
  });
let formes = null;
const FORMES = () =>
  (formes ||= {
    prisme: new THREE.OctahedronGeometry(1, 0).scale(0.55, 1.25, 0.4),
    dorure: new THREE.CylinderGeometry(1, 1, 0.22, 10),
    abysse: new THREE.SphereGeometry(1, 16, 12),
    contretemps: new THREE.BoxGeometry(0.34, 1.7, 0.34), // un trait de cadran
    ultime: new THREE.SphereGeometry(1, 12, 9),
  });
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _s = V(),
  _e = new THREE.Euler(),
  NUL = new THREE.Matrix4().makeScale(0, 0, 0);
// prépare les effets d'une arme, une fois ; ils la suivent partout
function monte(g, style) {
  const u = g.userData;
  if (u.lgS === style) return u.lg;
  if (u.lg) {
    g.remove(u.lg);
    u.lg.userData.grains.dispose();
  }
  u.lgS = style;
  u.lg = null;
  if (!style) return null;
  const G = new THREE.Group(),
    ST = STYLES[style],
    nb = ST?.n || N,
    I = ST ? new THREE.InstancedMesh(ST.forme(), ST.matiere(), nb) : new THREE.InstancedMesh(FORMES()[style], matieres()[style], N);
  if (ST?.teinte) for (let i = 0; i < nb; i++) I.setColorAt(i, new THREE.Color(ST.teinte(i)));
  if (style === 'prisme') for (let i = 0; i < N; i++) I.setColorAt(i, new THREE.Color(['#ff4fc3', '#35d6ff', '#7a5cff', '#ffffff', '#2f8bff', '#ff8ae0'][i % 6]));
  if (style === 'ultime') for (let i = 0; i < N; i++) I.setColorAt(i, new THREE.Color(i ? (i % 3 ? '#ffc079' : '#fff1d6') : '#000000')); // le premier est le puits, noir
  I.frustumCulled = false;
  I.userData.keep = true;
  I.visible = false; // rien à montrer tant que l'arme ne recharge pas
  for (let i = 0; i < nb; i++) I.setMatrixAt(i, NUL);
  G.userData.grains = I;
  G.add(I);
  // copies du chargeur ou de la cartouche : celui qu'on jette, ou les trois cartouches
  G.userData.copies = [];
  if (u.mag)
    for (let i = 0; i < (u.pump ? 3 : 1); i++) {
      const c = u.mag.clone();
      c.visible = false;
      c.traverse((o) => (o.userData = { ...o.userData, keep: true }));
      G.add(c);
      G.userData.copies.push(c);
    }
  g.add(G);
  return (u.lg = G);
}
const pose = (I, i, p, s, a, b = 0) => I.setMatrixAt(i, _m.compose(p, _q.setFromEuler(_e.set(a, b, a * 0.7)), _s.setScalar(s)));

// un trait posé en rond autour du canon, comme une graduation
const trait = (I, i, a, r, c, s) => I.setMatrixAt(i, _m.compose(V(Math.sin(a) * r, Math.cos(a) * r, 0).add(c), _q.setFromEuler(_e.set(0, 0, -a)), _s.setScalar(Math.max(s, 1e-5))));

/* e : { style, u : avancement de la recharge ou -1, v : avancement du verrou ou -1, rl : le geste }. */
export function effets(g, e) {
  const G = monte(g, e.style);
  if (!G) return;
  const { grains: I, copies: C } = G.userData,
    d = g.userData,
    actif = e.u >= 0 || e.v >= 0 || e.insp >= 0;
  if (!actif && !G.userData.vu) return;
  G.userData.vu = actif;
  I.visible = actif;
  for (const c of C) c.visible = false;
  // l'arme tourne au doigt, pas ce qui vole autour
  const rl = e.rl,
    tour = rl?.tour || 0,
    roule = rl?.roule || 0;
  G.quaternion.setFromEuler(_e.set(tour, 0, roule, 'XYZ')).invert();
  G.position.copy(AXE).sub(AXE.clone().applyQuaternion(G.quaternion));
  if (!actif) return;
  const u = e.u,
    P = V(),
    ST = STYLES[e.style];
  if (ST) {
    ST.effets({ I, C, u, v: u >= 0 || e.insp >= 0 ? -1 : e.v, insp: u < 0 ? e.insp : -1, nage: e.nage, d, rl, n: ST.n });
    I.instanceMatrix.needsUpdate = true;
    return;
  }
  if (e.u < 0 && e.insp >= 0) {
    // inspection : éclats en orbite, pièces qui montent, ou méduses et bulles en liberté
    const k = e.style === 'prisme' || e.style === 'contretemps' ? e.ecl : e.style === 'abysse' || e.style === 'ultime' ? e.nage : 0;
    for (let i = 0; i < N; i++) {
      const a = ALEA[i];
      if (e.style === 'dorure') {
        const q = part(e.insp, 0.44 + a.t * 0.1, 0.74 + a.t * 0.1);
        if (q <= 0 || q >= 1) I.setMatrixAt(i, NUL);
        else pose(I, i, P.set(a.d.x * 0.24, -0.05 + 1.5 * q * (1 - q), a.d.z * 0.3 - 0.1), 0.011 * a.s, a.a + a.w * q * 7, a.a);
      } else if (k < 0.02) I.setMatrixAt(i, NUL);
      else if (e.style === 'ultime') { const t = a.a + e.insp * (7 + a.w), r = (0.16 + 0.12 * a.t) * (0.3 + 0.7 * k); if (!i) I.setMatrixAt(0, NUL); else pose(I, i, P.set(Math.cos(t) * r, d.my + Math.sin(t) * r * 0.8, -0.06 + 0.22 * Math.sin(t * 0.7 + a.a) * k), 0.0045 * a.s * k, 0); }
      else if (e.style === 'contretemps') { if (i > 11) trait(I, i, (i - 12) * 1.047 + e.insp * 9, 0.14, V(0, d.my, -0.12), 0.011 * k); else trait(I, i, i * 0.5236 - Math.floor(e.insp * 40) * 0.13, 0.24, V(0, d.my, -0.12), (i % 3 ? 0.012 : 0.02) * k); }
      else if (e.style === 'prisme') { const t = a.a + e.insp * 9, r = 0.17 + 0.07 * a.t; pose(I, i, P.set(Math.cos(t) * r, Math.sin(t) * r + 0.03, 0.16 - a.t * 0.55), 0.017 * a.s * k, t * 2, t); } // prettier-ignore
      else { const t = a.a + e.insp * (4 + a.w), r = (0.14 + 0.1 * a.t) * (0.4 + 0.6 * k); pose(I, i, P.set(Math.cos(t) * r, Math.sin(t * 1.3) * 0.13 + 0.03, 0.12 - a.t * 0.5 + 0.05 * Math.sin(t)), 0.016 * a.s * k * (i % 4 ? 0.7 : 1.7), 0); } // prettier-ignore
    }
  } else if (e.u < 0) {
    // sniper : la culasse s'ouvre et l'arme souffle ce qu'elle a dans le ventre
    const o = V(...(d.port || [0.03, 0.05, -0.05])),
      k = part(e.v, 0.42, 0.95);
    for (let i = 0; i < N; i++) {
      const a = ALEA[i];
      if (k <= 0 || k >= 1) { I.setMatrixAt(i, NUL); continue; } // prettier-ignore
      const q = cl(k * 1.25 - a.t * 0.25);
      P.copy(o).add(V(0.05 + Math.abs(a.d.x) * 0.16, a.d.y * 0.08 + (e.style === 'abysse' ? 0.16 * q : 0.05 - 0.16 * q * q), a.d.z * 0.09).multiplyScalar(sort(q)));
      pose(I, i, P, (e.style === 'abysse' ? 0.015 : e.style === 'ultime' ? 0.005 : 0.014) * a.s * Math.sin(q * Math.PI) ** 0.6, a.w * q * 3 + a.a, a.a);
    }
  } else if (d.pump) {
    // trois cartouches, chacune entre à son tour
    const T = [0.42, 0.58, 0.74],
      E_ = V(0, -0.004, -0.1),
      S_ = V(0, -0.055, -0.03);
    C.forEach((c, i) => {
      const t1 = T[i],
        k = part(u, t1 - 0.13, t1),
        ne = part(u, 0.1 + i * 0.035, 0.26 + i * 0.035);
      c.visible = ne > 0 && u < t1;
      if (!c.visible) return;
      if (e.style === 'prisme') P.set(-0.12, -0.045 + i * 0.045, -0.05);
      else if (e.style === 'contretemps') { const a = 0.6 + i * 0.75 - (Math.floor(u * 22) + sm((u * 22) % 1 * 3)) * 0.13; P.set(-0.07 - Math.sin(a) * 0.1, d.my + Math.cos(a) * 0.13, -0.05); } // sur les heures d'un cadran, un cran à la fois
      else if (e.style === 'ultime') { const a = u * 17 + (i * PI2) / 3; P.set(-0.12 + Math.cos(a) * 0.045, -0.06 + Math.sin(a) * 0.045, -0.05); }
      else if (e.style === 'abysse') { const a = u * 13 + (i * PI2) / 3; P.set(Math.cos(a) * 0.12, 0.03 + Math.sin(a) * 0.1, -0.07 + 0.02 * i); } // prettier-ignore
      else { const a = part(u, 0.26, t1 - 0.05); P.set(-0.11 + 0.07 * a, 0.02 + 0.8 * a * (1 - a) - 0.05 * a, 0.02 - 0.07 * a); if (u < 0.28) P.set(-0.11, 0.02, 0.16 - 0.14 * part(u, 0.2, 0.28)); } // prettier-ignore
      const L = k < 0.6 ? P.clone().lerp(S_, sm(k / 0.6)) : S_.clone().lerp(E_, sm((k - 0.6) / 0.4));
      c.position.copy(L);
      c.rotation.set(e.style === 'dorure' ? -u * 40 * (1 - sm(k)) : (1 - sm(k)) * u * 9, (1 - sm(k)) * u * 6, 0);
      c.scale.setScalar(e.style === 'dorure' ? 1 : sort(ne));
    });
    if (e.style === 'ultime') {
      // un puits dans la paume, trois cartouches en sortent
      const k = sm(part(u, 0.06, 0.16)) * (1 - sm(part(u, 0.72, 0.8)));
      for (let i = 0; i < N; i++) {
        const a = ALEA[i],
          t = a.a + u * (22 + a.w * 2),
          f = part(u, T[i % 3], T[i % 3] + 0.13);
        if (!i) pose(I, 0, P.set(-0.12, -0.06, -0.05), 0.026 * k + 1e-5, 0);
        else if (f > 0 && f < 1 && i % 2) pose(I, i, P.copy(E_).add(a.d.clone().multiplyScalar(0.12 * sort(f))), 0.006 * a.s * (1 - f), 0);
        else pose(I, i, P.set(-0.12 + Math.cos(t) * (0.04 + 0.03 * a.t), -0.06 + Math.sin(t) * 0.018, -0.05 + Math.sin(t) * (0.04 + 0.03 * a.t)), 0.004 * a.s * k + 1e-5, 0);
      }
      I.instanceMatrix.needsUpdate = true;
      return;
    }
    for (let i = 0; i < N; i++) {
      const a = ALEA[i],
        j = i % 3,
        t1 = T[j],
        k = part(u, t1, t1 + 0.14), // éclat à chaque entrée
        n = part(u, 0.06 + j * 0.035, 0.24 + j * 0.035); // naissance
      if (k > 0 && k < 1) pose(I, i, P.copy(E_).add(a.d.clone().multiplyScalar(0.12 * sort(k))), 0.017 * a.s * (1 - k), a.w * k * 4, a.a);
      else if (n > 0 && n < 1 && e.style !== 'dorure') pose(I, i, P.set(-0.12, -0.045 + j * 0.045, -0.05).add(a.d.clone().multiplyScalar(0.16 * (1 - sm(n)))), 0.018 * a.s * Math.sin(n * Math.PI), a.a + n * 7);
      else I.setMatrixAt(i, NUL);
    }
  } else {
    const M = V(...d.magB).add(V(0, ...d.mag0)).add(V(0, 0.035, 0)),
      c = C[0];
    if (e.style === 'prisme') {
      for (let i = 0; i < N; i++) {
        const a = ALEA[i],
          x = part(u, 0.1, 0.32), // éclate
          y = part(u, 0.27 + a.t * 0.08, 0.5 + a.t * 0.07), // revient en tournant
          f = part(u, 0.57, 0.72); // éclat final
        if (y > 0 && y < 1) { const r = 0.24 * (1 - sm(y)), t = a.a + y * 6.5; pose(I, i, P.set(Math.cos(t) * r, a.d.y * 0.16 * (1 - y) + (a.t - 0.5) * 0.09, Math.sin(t) * r).add(M), 0.024 * a.s * Math.min(1, y * 5) * (1 - 0.4 * y), a.a + y * 9, t); } // prettier-ignore
        else if (x > 0 && x < 1 && y <= 0) pose(I, i, P.copy(a.d).multiplyScalar(0.03 + 0.24 * sort(x)).add(M).add(V(0, -0.12 * x * x + (a.t - 0.5) * 0.08, 0)), 0.03 * a.s * (1 - 0.35 * x), a.a + a.w * x * 2.5, a.w * x); // prettier-ignore
        else if (f > 0 && f < 1) pose(I, i, P.copy(a.d).multiplyScalar(0.05 + 0.1 * sort(f)).add(M), 0.014 * a.s * (1 - f), a.a + f * 5);
        else I.setMatrixAt(i, NUL);
      }
    } else if (e.style === 'ultime') {
      // la matière tombe en spirale dans un point noir au creux de la main, puis en ressort
      const x = part(u, 0.15, 0.34),
        y = part(u, 0.36, 0.52),
        f = part(u, 0.59, 0.76),
        q = rl?.mag ? V(rl.mag.x, rl.mag.y + d.magB[1] * 0.6, rl.mag.z + d.magB[2] * 0.6) : M,
        k = Math.max(sm(part(u, 0.15, 0.3)) * (1 - sm(part(u, 0.44, 0.53))), 0);
      for (let i = 0; i < N; i++) {
        const a = ALEA[i],
          t = a.a + u * (30 + a.w * 3);
        if (!i) pose(I, 0, q, 0.034 * k + 1e-5, 0);
        else if (f > 0 && f < 1) pose(I, i, P.set(Math.cos(a.a) * 0.19 * sort(f), 0, Math.sin(a.a) * 0.19 * sort(f)).add(M), 0.0065 * a.s * (1 - f), 0);
        else if (x > 0 && y < 1) { const r = 0.045 + (y > 0 ? 0.12 * sort(y) : 0.17 * (1 - sm(x)) * (0.5 + a.t)); pose(I, i, P.set(Math.cos(t) * r, Math.sin(t * 1.0) * r * 0.35, Math.sin(t) * r).add(q), 0.0055 * a.s * Math.min(1, x * 5) * (1 - y), 0); } // prettier-ignore
        else I.setMatrixAt(i, NUL);
      }
    } else if (e.style === 'contretemps') {
      // une graduation se forme autour du chargeur figé, tourne à l'envers, puis se referme avec lui
      const n = sort(part(u, 0.14, 0.26)) * (1 - sm(part(u, 0.44, 0.58))),
        f = part(u, 0.58, 0.76),
        q = rl?.mag ? V(rl.mag.x, rl.mag.y + d.magB[1] * 0.5, rl.mag.z + d.magB[2] * 0.5) : M;
      for (let i = 0; i < N; i++) {
        if (i < 12 && n > 0.01) trait(I, i, i * 0.5236 - (Math.floor(u * 34) + sm(((u * 34) % 1) * 2.5)) * 0.2618, 0.085 + 0.05 * n, q, (i % 3 ? 0.007 : 0.012) * n);
        else if (f > 0 && f < 1) trait(I, i, (i / N) * PI2, 0.05 + 0.13 * sort(f), M, 0.011 * (1 - f));
        else I.setMatrixAt(i, NUL);
      }
    } else if (e.style === 'abysse') {
      // l'ancien chargeur descend dans sa bulle, qui éclate
      const x = part(u, 0.05, 0.27);
      c.visible = x > 0 && x < 1;
      c.position.set(Math.sin(x * 7) * 0.03 - 0.03 * x, d.mag0[0] - 0.3 * sm(x), d.mag0[1] + 0.05 * x);
      c.rotation.set(x * 0.9, x * 2.2, x * 0.5);
      c.scale.setScalar(1 - 0.75 * sm(part(x, 0.7, 1)));
      const suit = (p, k) => pose(I, 0, p, k, 0);
      if (x > 0 && x < 1) suit(P.copy(c.position).add(V(0, d.magB[1] + 0.03, d.magB[2]).applyEuler(c.rotation)), 0.085 * sm(x * 3) * (1 + 0.5 * part(x, 0.9, 1)));
      else if (rl?.mag && u > 0.27 && u < 0.62) suit(P.copy(rl.mag).add(V(0, d.magB[1] + 0.03, d.magB[2])), 0.088 * sm(part(u, 0.27, 0.34)) * (1 - sm(part(u, 0.57, 0.62))) + 0.004 * Math.sin(u * 60));
      else I.setMatrixAt(0, NUL);
      for (let i = 1; i < N; i++) {
        const a = ALEA[i],
          t = part(u, 0.06 + a.t * 0.4, 0.34 + a.t * 0.4),
          f = part(u, 0.59, 0.8);
        if (t > 0 && t < 1) pose(I, i, P.set(a.d.x * 0.11 + Math.sin(t * 9 + a.a) * 0.014, -0.24 + 0.42 * t + a.d.y * 0.04, a.d.z * 0.1).add(M), 0.016 * a.s * Math.sin(t * Math.PI) ** 0.5, 0); // prettier-ignore
        else if (f > 0 && f < 1) pose(I, i, P.set(Math.cos(a.a) * 0.13, -0.03 + 0.1 * f, Math.sin(a.a) * 0.13).multiplyScalar(sort(f)).add(M), 0.009 * a.s * (1 - f), 0); // prettier-ignore
        else I.setMatrixAt(i, NUL);
      }
    } else {
      // l'ancien chargeur est éjecté d'un coup de poignet
      const x = part(u, 0.03, 0.3);
      c.visible = x > 0 && x < 1;
      c.position.set(-0.55 * x, d.mag0[0] + 0.1 * x - 0.95 * x * x, d.mag0[1] - 0.12 * x);
      c.rotation.set(x * 5, 0, x * 11);
      c.scale.setScalar(1);
      const T = d.course && !d.bolt && e.court ? [0.55, 0.95] : [0.61, 0.97];
      for (let i = 0; i < N; i++) {
        const a = ALEA[i],
          f = part(u, i % 2 ? T[0] : T[1] - 0.12, (i % 2 ? T[0] : T[1] - 0.12) + 0.16);
        if (f > 0 && f < 1) pose(I, i, P.copy(a.d).multiplyScalar(0.03 + 0.17 * sort(f)).add(i % 2 ? M : V(0, 0.04, -0.08)).add(V(0, -0.1 * f * f, 0)), 0.0085 * a.s * (1 - f * f), a.a + a.w * f * 5, a.a); // prettier-ignore
        else I.setMatrixAt(i, NUL);
      }
    }
  }
  I.instanceMatrix.needsUpdate = true;
}
// fait tourner l'arme elle-même, la main restant en place ; un chargeur tenu dans l'autre main (tenu) ne tourne pas avec elle
export function tourne(g, tour, roule, tenu) {
  if (!tour && !roule) return;
  const avant = AXE.clone().applyQuaternion(g.quaternion),
    q = new THREE.Quaternion().setFromEuler(_e.set(tour, 0, roule, 'XYZ'));
  g.quaternion.multiply(q);
  g.position.add(avant).sub(AXE.clone().applyQuaternion(g.quaternion));
  if (tenu) {
    q.invert();
    tenu.position.sub(AXE).applyQuaternion(q).add(AXE);
    tenu.quaternion.premultiply(q);
  }
}
