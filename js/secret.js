/* Le skin secret. Si tu lis ce fichier, la surprise est gâchée : tout ce qu'il fait est ici.
   Comme les autres, il ne change rien à une partie : ni dégâts, ni vitesse, ni visée. */
import * as THREE from 'three';
import { TPS } from './skins.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  mix = (a, b, k) => a + (b - a) * k,
  sm = (t) => ((t = cl(t)), t * t * (3 - 2 * t)),
  part = (u, a, b) => cl((u - a) / (b - a)),
  cloche = (u, a, b, c, d) => sm(part(u, a, b)) * (1 - sm(part(u, c, d))),
  sort = (t) => 1 - (1 - cl(t)) ** 3,
  PI2 = Math.PI * 2,
  rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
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
  float r = length(p); vec2 m = p - vec2(off, off * 0.14); float rm = length(m), a = r > 1e-4 ? atan(p.y, p.x) : 0.0;
  float lune = 1.0 - smoothstep(0.995, 1.015, rm), soleil = (1.0 - smoothstep(0.97, 1.0, r)) * (1.0 - lune);
  vec2 q = vec2(cos(a), sin(a));
  float ray = f2(q * 3.2 + vec2(t * 0.05, -t * 0.03) + 10.0) * 0.7 + f2(q * 9.0 + vec2(-t * 0.09, t * 0.07)) * 0.5;
  float lon = 0.55 + 1.1 * pow(clamp(ray, 0.0, 1.2), 2.2) + 0.35 * pow(abs(cos(a * 2.0 + 0.5)), 3.0);
  float d = max(r - 0.97, 0.0), cor = exp(-d * 9.0) * 1.7 + exp(-d * 2.6 / lon) * 0.62 * (0.55 + 0.9 * ray) + exp(-d * 0.9 / lon) * 0.13 * ray;
  cor *= smoothstep(0.9, 1.0, r) * (1.0 - lune) * k;
  // protubérances : de petites langues rouges au ras du bord
  float pr = smoothstep(0.56, 0.86, n2(vec2(a * 5.0, t * 0.12))) * exp(-d * 22.0) * smoothstep(0.96, 1.0, r) * (1.0 - lune);
  vec3 c = mix(vec3(1.0, 0.56, 0.2), vec3(1.0, 0.95, 0.86), clamp(exp(-d * 4.0) * 1.1, 0.0, 1.0)) * cor + vec3(1.0, 0.24, 0.12) * pr * 0.9 * k;
  c += vec3(1.0, 0.94, 0.82) * soleil * 3.4 * smoothstep(0.0, 0.25, abs(off));
  // la face cachée de la lune, à peine éclairée par la terre : des mers, des cratères, un bord qui s'assombrit
  float lr = min(rm, 1.0), mer = f2(m * 2.1 + 4.0), cra = smoothstep(0.45, 0.95, f2(m * 3.7 + m.yx * 1.3 + 20.0));
  c += vec3(0.1, 0.13, 0.24) * lune * (0.35 + 0.9 * mer - 0.25 * cra) * (1.0 - 0.72 * lr * lr) * 0.62;
  float g = length(p - vec2(0.71, 0.7));
  c += vec3(1.0, 0.96, 0.88) * ecl * (exp(-g * 9.0) * 5.0 + exp(-g * 2.4) * 0.7 + 0.5 * exp(-abs(p.y - 0.7) * 26.0) * exp(-abs(p.x - 0.71) * 1.3));
  noir = lune;
  return c;
}
`;
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

// ---------- le ciel du hub ----------
/* Quand un joueur présent le possède, une éclipse passe au-dessus du hub. Le ciel de world.js reçoit ce dessin en plus du sien :
   nuit : 0 jour, 1 totalité ; off, ecl, k : voir ASTRE. */
export const CIEL = {
  U: { nuit: { value: 0 }, off: { value: 2.1 }, ecl: { value: 0 }, k: { value: 0 }, get uT() { return TPS; } }, // TPS n’existe pas encore ici : skins.js nous charge
  glsl: `uniform float nuit, off, ecl, k, uT; ${BRUIT} ${ASTRE}
vec3 eclipse(vec3 c, vec3 e, vec3 s) {
  float la = smoothstep(0.0, 0.06, nuit), h = max(e.y, 0.0); // au tout début, le disque blanc prend la place du soleil
  if (la <= 0.0) return c;
  // un couchant tout autour de l'horizon, la nuit au-dessus, des nuages qu'on devine encore
  vec3 q = mix(mix(vec3(1.0, 0.47, 0.2), vec3(0.5, 0.17, 0.36), smoothstep(0.0, 0.16, h)), mix(vec3(0.1, 0.07, 0.3), vec3(0.012, 0.018, 0.09), smoothstep(0.3, 0.8, h)), smoothstep(0.1, 0.36, h));
  q += q * smoothstep(0.55, 1.0, c.r) * 0.55;
  vec3 g = e * 60.0, i = floor(g); float v = fract(sin(dot(i, vec3(12.98, 78.23, 37.72))) * 43758.5453);
  q += vec3(0.85, 0.9, 1.0) * step(0.975, v) * smoothstep(0.32, 0.0, length(fract(g) - 0.5)) * (0.6 + 0.4 * sin(uT * 2.0 + v * 900.0)) * smoothstep(0.12, 0.4, h) * 1.4;
  c = mix(c, q, nuit * 0.94);
  vec3 S = normalize(mix(s, vec3(-0.52, 0.47, 0.5), nuit)), r = normalize(cross(vec3(0.0, 1.0, 0.0), S)), u = cross(S, r); float z = dot(e, S);
  if (z > 0.3) {
    vec2 p = vec2(-dot(e, r), dot(e, u)) / z / mix(0.05, 0.13, nuit); float n; vec3 a = astre(p, off, ecl, k, uT, n), sol = a * smoothstep(9.0, 3.0, length(p));
float op = n * max(smoothstep(0.0, 0.3, nuit), la * smoothstep(1.0, 0.97, length(p))); // de jour, la lune ne se voit que devant le soleil
    c = c * (1.0 - op) + mix(sol, sol * op, n) * la;
  }
  return c;
}
`,
};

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
  fx: `float fr = max(0.0, 1.0 - abs(dot(nv, vv))); vec3 ciel = vec3(0.0); float ht = cm.y - 2.0 + 1.3 * sin(cm.x * 0.11) + (bruit3(vec3(cm * vec2(0.16, 0.4), uT * 0.06)) - 0.5) * 3.2;
// le ciel d'une éclipse totale : la nuit en haut, un coucher de soleil sur tout l'horizon en bas
vec3 fond = mix(vec3(0.005, 0.006, 0.026), vec3(0.03, 0.012, 0.105), smoothstep(5.5, 0.5, ht)); fond = mix(fond, vec3(0.3, 0.03, 0.115), smoothstep(1.2, -3.2, ht)); fond = mix(fond, vec3(0.95, 0.25, 0.035), smoothstep(-2.0, -7.5, ht)); fond += vec3(1.0, 0.5, 0.12) * 0.1 * exp(-abs(ht + 5.0) * 1.1);
float nui = smoothstep(-2.5, 1.5, ht);
for (int i = 0; i < 3; i++) { float fi = float(i); vec2 q = cm * (0.55 + fi * 0.32) + vv.xy * (2.2 + fi * 2.6) + vec2(uT * (0.05 + fi * 0.02), fi * 9.1); vec2 c = floor(q), f = fract(q) - 0.5; float h = h21(c + fi * 17.0);
  float s = step(0.8, h) * smoothstep(0.17 - fi * 0.03, 0.0, length(f - (vec2(h21(c + 3.1), h21(c + 7.7)) - 0.5) * 0.6)); ciel += mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.8, 0.55), h21(c + 5.0)) * s * nui * (0.5 + 0.5 * sin(uT * (1.0 + h * 3.0) + h * 60.0)) * (1.6 - fi * 0.4); }
float fl = bruit3(vec3(cm * vec2(0.4, 0.55) - vec2(uT * 0.5, 0.0), uT * 0.8));
leE += fond * 1.15 + ciel + mix(vec3(1.0, 0.42, 0.1), vec3(1.0, 0.9, 0.72), pow(fr, 6.0)) * pow(fr, 4.6) * (0.3 + 1.1 * fl);
leE += vec3(1.0, 0.68, 0.3) * leG * (0.6 + 0.4 * sin(uT * 1.4 - cm.x * 0.16)) * 1.25; diffuseColor.rgb = mix(fond * 0.4, vec3(0.9, 0.55, 0.2), leG * 0.5); leR = mix(0.42, 0.25, leG); leM = leG * 0.7; leG = 0.0;`,
  draw(P) {
    P.fond('#000000', [0.5, 0, 0]);
    // la course d'un astre, gravée : des arcs, des phases, et un disque plein qui en avale un autre
    const L = [0.3, 0.2, 1],
      court = P.id === 'pistolet',
      cx = court ? 9 : 3,
      cy = court ? 5 : 4.6;
    // les filets de la couronne : ils partent du cadran et balaient toute l'arme, inégaux, serrés le long de l'axe
    const al = rng(29);
    for (let i = 0; i < 74; i++) {
      const a = (i / 74) * PI2 + (al() - 0.5) * 0.05,
        ax = Math.abs(Math.cos(a)) ** 3,
        l = (court ? 2.2 : 4) * (0.6 + al() * 0.9) * (1 + 3.4 * ax * al()),
        r0 = court ? 1.6 : 2.35,
        w = 0.035 + 0.05 * al();
      P.forme((x) => {
        const c = Math.cos(a), q = Math.sin(a), cb = 0.16 * (al() - 0.5) * l; // prettier-ignore
        x.moveTo(cx + c * r0 - q * w, cy + q * r0 + c * w);
        x.quadraticCurveTo(cx + c * (r0 + l * 0.5) - q * cb, cy + q * (r0 + l * 0.5) + c * cb, cx + c * (r0 + l), cy + q * (r0 + l));
        x.quadraticCurveTo(cx + c * (r0 + l * 0.5) - q * (cb - w), cy + q * (r0 + l * 0.5) + c * (cb - w), cx + c * r0 + q * w, cy + q * r0 - c * w);
        x.closePath();
      }, '#ffcf8a', L);
    }
    for (const [r, w] of [[court ? 1.5 : 2.2, 0.06], [court ? 4 : 7.4, 0.05], [court ? 6 : 12.4, 0.04], [court ? 9 : 18.6, 0.035]]) P.trait((x) => x.arc(cx, cy, r, 0, 7), '#ffcf8a', L, w); // prettier-ignore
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
  vec3 p = position + aL * (${n ? '0.0007 + 0.0042 * f * f' : '0.0004 + 0.0007 * f'}) + vec3(0.0, 0.0022, 0.005) * f * f * ${n ? '1.0' : '0.3'}; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
        fragmentShader: `varying vec3 vP; uniform float uT; ${BRUIT}
void main() { float f = f2(vec2(vP.z * 0.42 + uT * 1.7, vP.y * 0.5 - uT * 1.1) + vP.x);
  float a = ${n ? 'smoothstep(0.38, 0.8, f) * 0.6' : '0.7'}; gl_FragColor = vec4(mix(vec3(1.0, 0.3, 0.05), vec3(1.0, 0.8, 0.45), f * f * 1.4) * a * ${n ? '1.5' : '1.7'}, a); ${FIN} }`,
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

// ---------- les pièces en relief ----------
/* Un planétaire monté sur l'arme. Sur le flanc gauche, un cadran : une lune y passe devant un soleil, à mesure que le chargeur se vide.
   Deux anneaux inclinés tournent autour du canon, celui de devant porte des rayons, l'autre une petite lune. Un croissant sur la crosse.
   Tout est posé d'après la forme du modèle (K.flanc, K.rayon) : les onze modèles l'ont, sans cote à la main. */
const poly = (f, y, r, n = 30) => Array.from({ length: n }, (_, i) => [f + Math.cos((i / n) * PI2) * r, y + Math.sin((i / n) * PI2) * r]);
export function pieces(K, id, I) {
  const court = id === 'pistolet',
    [cx, cy, R] = court ? [9, 5, 1.32] : [3, 4.6, 2.05],
    my = I.my * 100,
    bout = -I.muzzle * 100,
    vis = { pistolet: 8.1, fusil: 12, pompe: 10.4, sniper: 11.2 }[id] - my, // hauteur de la mire au-dessus du canon
    mob = court ? 'slide' : 'fixe',
    x = -(Math.max(...[[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].map(([a, b]) => K.flanc(cx + a * R, cy + b * R, -1))) || 1.5);
  K.in(mob);
  K.ex('steel', poly(cx, cy, R), 0.5, { x: x - 0.12, bev: 0.13, holes: [poly(cx, cy, R * 0.86).reverse()] });
  K.ex('dark', poly(cx, cy, R * 0.9), 0.24, { x: x - 0.02, bev: 0.02 });
  K.ex('acc', poly(cx, cy, R * 0.42), 0.14, { x: x - 0.14, bev: 0.03 });
  for (let i = 0; i < 24; i++) { const a = (i / 24) * PI2, r = R * (i % 6 ? 0.045 : 0.09); K.pin('gold', r, cx + Math.cos(a) * R * 0.93, cy + Math.sin(a) * R * 0.93, 0.1, { x: x - 0.38 }); } // prettier-ignore
  K.in('rayons');
  for (let i = 0; i < 16; i++) { const a = (i / 16) * PI2, c = Math.cos(a), q = Math.sin(a), r1 = R * 0.5, r2 = R * (i % 2 ? 0.66 : 0.8), w = R * 0.05; K.ex('acc', [[c * r1 - q * w, q * r1 + c * w], [c * r2, q * r2], [c * r1 + q * w, q * r1 - c * w]].reverse(), 0.1, { x: x - 0.12, bev: 0.01 }); } // prettier-ignore
  K.in('lune');
  K.ex('rub', poly(0, 0, R * 0.435), 0.16, { x: x - 0.3, bev: 0.06 });
  for (const [a, b, c] of [[0.12, 0.1, 0.1], [-0.16, -0.05, 0.07], [0.02, -0.2, 0.055], [-0.08, 0.22, 0.05]]) K.pin('dark', c * R, a * R, b * R, 0.05, { x: x - 0.38 }); // prettier-ignore
  // les anneaux, devant la main gauche
  const f0 = court ? bout - 1 : Math.max(-I.fore * 100 + 10.5, bout - 30),
    A = court ? [bout - 1.1] : [bout - 5.5, f0 + (bout - f0) * 0.3],
    T = {};
  A.forEach((f, n) => {
    const r = Math.min(vis - (court ? 0.35 : 0.9), Math.max(court ? 2.2 : 1.7, K.rayon(f - 1, f + 1, my) + (n ? 0.75 : 0.55))),
      e = court ? 0.13 : 0.17;
    K.in('a' + n);
    K.la('steel', [[-e, r - e], [-e * 1.5, r], [-e, r + e], [e, r + e], [e * 1.5, r], [e, r - e], [-e, r - e]], 0, { n: 44 }); // prettier-ignore
    for (let i = 0; i < (n ? 12 : 16); i++) {
      K.tourne = [(i / (n ? 12 : 16)) * PI2, 0];
      if (n) K.bx(i % 3 ? 'gold' : 'acc', -0.1, 0.1, r + e, r + e + (i % 3 ? 0.14 : 0.34), 0.12, { bev: 0.02 });
      else K.ex(i % 2 ? 'gold' : 'acc', [[-0.16, r + e * 0.6], [0.16, r + e * 0.6], [-0.3, r + (i % 2 ? 0.55 : 1.05) * (court ? 0.55 : 1)]], 0.2, { bev: 0.05 }); // couchés vers l'arrière, comme soufflés
    }
    K.tourne = null;
    K.ball(n ? 'rub' : 'acc', court ? 0.24 : n ? 0.46 : 0.3, 0, r, 0);
    T['a' + n] = [my, f];
  });
  K.in('fixe');
  // le croissant de la crosse : au premier endroit assez plat
  if (!court)
    for (const [f, y] of [[-20, 2.6], [-18, 3.4], [-22, 1.6], [-16, 4.4], [-23, 3.6], [-14, 5]]) { // prettier-ignore
      const X = [-1, 1].map((s) => [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.2], [0, -1.2]].map(([a, b]) => K.flanc(f + a, y + b, s))); // prettier-ignore
      if (X.flat().some((q) => !q || q < 0.4)) continue;
      const C = [], q = 1.65; // prettier-ignore
      for (let i = 0; i <= 18; i++) { const a = 0.75 + (i / 18) * (PI2 - 1.5); C.push([f + Math.cos(a) * q, y + Math.sin(a) * q]); } // prettier-ignore
      for (let i = 0; i <= 18; i++) { const a = PI2 - 1.02 - (i / 18) * (PI2 - 2.04); C.push([f + q * 0.42 + Math.cos(a) * q * 0.8, y + Math.sin(a) * q * 0.8]); } // prettier-ignore
      for (const s of [-1, 1]) { const d = s * (Math.max(...X[s > 0 ? 1 : 0]) + 0.08); K.ex('steel', C, 0.3, { x: d, bev: 0.08 }); K.pin('acc', 0.42, f + q * 0.52, y, 0.24, { x: d }); } // prettier-ignore
      break;
    }
  I.piv = { rayons: [cy, cx], lune: [cy, cx], ...T };
  I.cadr = R / 100;
}
/* e : comme pour les autres collections, avec iu (avancement de l'inspection ou -1) et charge (ce qu'il reste au chargeur, 0 à 1). */
const passage = (u) => (u < 0.52 ? 1 - sm(part(u, 0.2, 0.44)) : -sm(part(u, 0.6, 0.73))); // la lune traverse : 1, 0 à la totalité, -1
export function vie(g, e) {
  const u = g.userData;
  if (!u.lune) return;
  const D = (u.vieE ||= { a: 0, c: 0, k: 0, o: 1, n: 0 }),
    lent = (v) => 1 - Math.exp(-v * e.dt),
    rem = e.u >= 0 && e.u < 1 ? Math.sin(Math.PI * cl(e.u / 0.85)) : 0,
    H = u.slide && u.muzzle > -0.3 ? u.slide.position.z : 0;
  D.c = Math.max(e.choc, D.c - e.dt * 5);
  D.k += ([0.15, 0.4, 0.7, 1][e.stade | 0] * (1 - e.vise) + 0.7 * rem - D.k) * lent(7);
  D.n += (e.nage - D.n) * lent(16);
  D.a += e.dt * (0.6 + 0.8 * (e.stade | 0) + 20 * D.c + 9 * rem + 3 * D.n);
  // découvert : chargeur plein ; caché : vide, ou éveil complet si on ne connaît pas le chargeur
  const but = e.iu >= 0 ? passage(e.iu) : rem ? Math.cos(Math.PI * cl(e.u / 0.8)) : (e.charge ?? 1 - (e.stade | 0) / 3);
  D.o += (but - D.o) * lent(e.iu >= 0 ? 30 : 9);
  const [cy, cx] = u.piv.lune,
    tot = 1 - Math.min(1, Math.abs(D.o) * 3.2),
    v = 1 + 0.12 * tot + 0.1 * D.c;
  u.lune.position.set(0, cy / 100 + 0.1 * u.cadr * D.o, H - cx / 100 - 0.4 * u.cadr * D.o);
  u.rayons.position.set(0, cy / 100, H - cx / 100);
  u.rayons.rotation.x = e.t * 0.25 + D.a * 0.15;
  u.rayons.scale.set(1, v, v);
  const n = sm(D.n),
    calme = 1 - 0.3 * e.vise,
    inc = 0.5 * D.k * (1 - e.vise);
  for (let i = 0; i < 2; i++) {
    const a = u['a' + i];
    if (!a) break;
    const [py, pf] = u.piv['a' + i],
      s = i ? -1 : 1,
      large = (u.muzzle > -0.3 ? 4.6 : 5.2) + 0.9 * i;
    // à l'inspection, les anneaux quittent le canon, grandissent et tournent autour de toute l'arme
    a.position.set(0, mix(py, 3.5, n) / 100, -mix(pf, u.muzzle > -0.3 ? 5 : 8, n) / 100 + (i ? 0 : 0.012 * D.c));
    a.rotation.set(s * inc * Math.sin(D.a * 0.5 + i) + n * (e.t * 1.1 * s), inc * Math.cos(D.a * 0.42 + i * 2) + n * (0.9 + e.t * 0.8), s * D.a * (1 - 0.3 * n));
    a.scale.setScalar(mix((1 + 0.08 * D.k + 0.12 * D.c) * calme, large * (0.8 + 0.2 * tot), n));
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
    uniforms: { uT: TPS, recul: { value: 0 }, off: { value: 0 }, ecl: { value: 0 }, k: { value: 1 }, graine: { value: 0 }, nuit: { value: 0 } },
    // toujours face à l'œil, à l'échelle de l'objet
    vertexShader: 'varying vec2 p; uniform float recul; void main() { p = position.xy * 3.4; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(modelMatrix[0].xyz), z0 = c.z; c.z -= recul; s *= c.z / z0; c.xy *= c.z / z0; c.xy += position.xy * s; gl_Position = projectionMatrix * c; }',
    fragmentShader: `varying vec2 p; uniform float uT, off, ecl, k, graine, nuit; ${BRUIT} ${ASTRE}
void main() { float n; vec3 c = astre(p, off, ecl, k, uT + graine, n) * smoothstep(3.35, 1.6, length(p)); c *= mix(vec3(1.0, 0.72, 0.42), vec3(1.0), clamp(max(c.r, c.g) - 0.6, 0.0, 1.0)); float o = nuit * smoothstep(3.3, 0.9, length(p)); c += vec3(0.012, 0.012, 0.05) * o; gl_FragColor = vec4(c, max(n, clamp(max(c.r * 0.75, o), 0.0, 0.92))); ${FIN} gl_FragColor.rgb = max(gl_FragColor.rgb, 0.0); }`,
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
    iu = u.insU ?? -1, // avancement de l'inspection
    montre = grand > 0.02 && iu >= 0,
    but = [0.45, 0.55, 0.66, 0.8][cl(stade, 0, 3)] * (1 - vise);
  D.k += (but - D.k) * (1 - Math.exp(-6 * dt));
  const s = (court ? 0.05 : 0.066) * D.k * (1 + 7 * grand),
    P = V(-(court ? 0.055 : 0.09) * (1 - grand) - 0.006 * Math.sin(t * 0.9), u.my + (court ? 0.022 : 0.03) * (1 - grand) + 0.008 * Math.sin(t * 1.3), (court ? -0.01 : -0.03) * (1 - grand) - 0.06 * grand);
  D.A.position.copy(P);
  u.ast.visible = D.k > 0.07; // en visée, rien ne reste au bord de l'œil
  D.A.scale.setScalar(Math.max(1e-4, s));
  D.A.material.uniforms.recul.value = 0.3 * grand; // à l'inspection, il se lève derrière l'arme, où qu'elle tourne
  D.A.material.uniforms.off.value = montre ? 2.1 * passage(iu) : (D.off = (D.off ?? 1) + ([0.95, 0.6, 0.3, 0][cl(stade, 0, 3)] - (D.off ?? 1)) * (1 - Math.exp(-2.5 * dt)));
  // le dernier rayon, juste avant la totalité et juste après
  D.A.material.uniforms.ecl.value = montre ? sm(part(iu, 0.4, 0.435)) * (1 - sm(part(iu, 0.45, 0.52))) + sm(part(iu, 0.575, 0.6)) * (1 - sm(part(iu, 0.61, 0.67))) : 0;
  D.A.material.uniforms.k.value = montre ? 0.45 + 1.5 * cloche(iu, 0.41, 0.46, 0.59, 0.64) : 0.6 + 0.25 * stade;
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

// ---------- l'élimination ----------
/* L'éclipse se lève derrière lui : la lune mord le soleil, l'ombre gagne le sol, semé de petits croissants de lumière.
   À la totalité, la couronne éclate, une onde part au ras du sol et son corps s'en va en braises vers l'astre. */
export const T_FIN = [1, 2.3]; // le corps n'est plus là, tout est fini
const TOT = 0.62;
const ombreCorps = () => {
  const a = new THREE.MeshStandardMaterial({ color: '#020206', roughness: 1, metalness: 0 }),
    U = { k: { value: 0 }, c: { value: 0 } };
  a.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { fK: U.k, fC: U.c, uT: TPS });
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vL;\nvoid main() { vL = position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vL; uniform float fK, fC, uT; ${BRUIT}\nvoid main() {`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float n = f2(vL.xy * 9.0 + vL.z * 7.0) * 0.55 + f2(vL.zy * 23.0 + vL.x * 11.0) * 0.45, b = n * 0.55 + (1.9 - vL.y) * 0.3 - fK * 1.35; if (fK > 0.0 && b < 0.0) discard; // de la tête aux pieds
    float f = max(0.0, 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)))), br = fK > 0.0 ? smoothstep(0.13, 0.0, b) : 0.0;
    totalEmissiveRadiance += mix(vec3(1.0, 0.4, 0.08), vec3(1.0, 0.88, 0.66), pow(f, 4.0)) * pow(f, 2.2) * (0.5 + 2.6 * fC) + mix(vec3(1.0, 0.28, 0.04), vec3(1.0, 0.86, 0.55), br) * br * br * 3.0; }`);
  };
  a.customProgramCacheKey = () => 'ombre-corps';
  a.userData.U = U;
  return a;
};
const matSol = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: { uT: TPS, off: { value: 2 }, nuit: { value: 0 }, onde: { value: -1 } },
    vertexShader: 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 p; uniform float uT, off, nuit, onde; ${BRUIT}
void main() {
  float r = length(p), a = r > 1e-4 ? atan(p.y, p.x) : 0.0, b = f2(vec2(cos(a), sin(a)) * 2.4 + uT * 0.12);
  float omb = nuit * smoothstep(3.1, 0.5, r + (b - 0.5) * 0.9);
  // sous les arbres, pendant une éclipse, chaque trou de lumière dessine un croissant : ils s'amincissent avec elle
  vec3 c = vec3(0.0); float lu = 0.0;
  for (int i = 0; i < 2; i++) { vec2 q = p * (3.1 + float(i) * 1.7) + float(i) * 7.3, k = floor(q), f = fract(q) - 0.5 - (vec2(h2(k + 1.7), h2(k + 9.2)) - 0.5) * 0.36; float R = 0.2 + 0.1 * h2(k + 4.0);
    lu += step(0.32, h2(k)) * smoothstep(R, R * 0.8, length(f)) * smoothstep(R * 0.86, R * 1.02, length(f - vec2(off, off * 0.14) * R)); }
  lu = min(lu, 1.0) * smoothstep(3.0, 1.2, r) * smoothstep(0.0, 0.35, nuit) * step(0.02, abs(off));
  float an = 0.0; if (onde >= 0.0) { float R = 3.6 * (1.0 - pow(1.0 - onde, 3.0)), d = r - R; an = (exp(-d * d * 90.0) + 0.45 * exp(-max(-d, 0.0) * 3.0) * step(d, 0.0) * (0.3 + b)) * pow(1.0 - onde, 1.5); }
  float ray = onde < 0.0 ? 0.0 : pow(clamp(f2(vec2(cos(a), sin(a)) * 7.0 + 3.0) * 1.35, 0.0, 1.2), 4.0) * smoothstep(3.0, 0.4, r) * (1.0 - onde);
  c = vec3(1.0, 0.8, 0.45) * lu * 1.2 + mix(vec3(1.0, 0.35, 0.06), vec3(1.0, 0.86, 0.58), clamp(an, 0.0, 1.0)) * (an * 1.6 + ray * 1.1);
  float al = clamp(omb * 0.88 + an * 0.7 + ray * 0.5, 0.0, 0.96); if (al < 0.004) discard;
  gl_FragColor = vec4(c, al); ${FIN}
}`,
  });
const N_BR = 46;
export const FINALE = {
  monte(f) {
    f.mat = ombreCorps();
    f.ast = new THREE.Mesh(quad, matAstre());
    f.ombre = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48).rotateX(-Math.PI / 2), matSol());
    for (const q of [f.ast, f.ombre]) ((q.frustumCulled = false), (q.visible = false), f.scene.add(q));
    f.ast.renderOrder = 3;
    f.ombre.renderOrder = 1;
    for (let i = 0; i < N_BR; i++) f.I.setColorAt(i, new THREE.Color(i % 3 ? '#ffa24c' : '#fff0d0'));
  },
  libre(f) {
    for (const q of [f.ast, f.ombre]) (q.removeFromParent(), q.material.dispose());
    f.ombre.geometry.dispose();
  },
  // c : le buste, à cet instant
  maj(f, t, c) {
    const [t1, t2] = T_FIN,
      p = (f.lieu ||= V(c.x, c.y, c.z)),
      sol = (f.y0 ??= f.sol(c.x, c.z, c.y + 0.2)),
      a = t - TOT,
      off = a < 0 ? 2.1 * (1 - sm(part(t, 0.12, TOT))) : -2.1 * sm(part(t, 1.32, 1.9)),
      fin = 1 - sm(part(t, 1.85, t2 - 0.05)),
      A = f.ast,
      U = A.material.uniforms,
      S = f.ombre.material.uniforms;
    f.mat.userData.U.k.value = part(t, TOT, t1);
    f.mat.userData.U.c.value = sm(part(t, 0.1, TOT));
    A.visible = f.ombre.visible = fin > 0.01;
    A.position.set(p.x, sol + mix(1.2, 2.5, sm(part(t, 0.1, t1 + 0.15))), p.z);
    A.scale.setScalar(Math.max(1e-3, 2 * sort(part(t, 0.04, 0.4)) * (1 + 0.16 * (a > 0 ? Math.exp(-a * 6) * Math.cos(a * 22) : 0)) * (0.35 + 0.65 * fin)) * (fin > 0.3 ? 1 : fin / 0.3));
    U.recul.value = 0.55; // derrière lui, d'où qu'on regarde
    U.off.value = off;
    U.nuit.value = 0.8 * sm(part(t, 0.3, TOT)) * (1 - sm(part(t, 1.35, 1.8))); // la nuit tombe autour de lui, les rayons s'y détachent
    U.ecl.value = Math.max(sm(part(t, TOT - 0.16, TOT - 0.01)) * (a < 0 ? 1 : Math.exp(-a * 5)), sm(part(t, 1.28, 1.35)) * (1 - sm(part(t, 1.42, 1.62)))) * 1.3;
    U.k.value = a < 0 ? 0.35 : 1.2 + 1.7 * Math.exp(-a * 1.8);
    f.ombre.position.set(p.x, sol + 0.02, p.z);
    S.off.value = off;
    S.nuit.value = sm(part(t, 0.08, TOT)) * (1 - sm(part(t, 1.45, 2.15)));
    S.onde.value = a < 0 ? -1 : cl(a / 1.05);
    // les braises quittent le corps, montent en spirale vers la couronne, puis tout s'éparpille avec le retour du jour
    for (let i = 0; i < N_BR; i++) {
      const h = (i * 0.618) % 1, d = TOT - 0.1 + h * 0.6, q = part(t, d, d + 0.85), w = i * 2.4 + t * 3.4, s = 0.6 + ((i * 7) % 10) / 12; // prettier-ignore
      if (q <= 0 || q >= 1) { f.I.setMatrixAt(i, NUL); continue; } // prettier-ignore
      const r = 0.22 + 0.75 * Math.sin(Math.PI * q) * (0.4 + 0.6 * ((i * 13) % 9) / 9);
      O.position.set(mix(c.x, p.x, q) + Math.cos(w) * r, mix(c.y - 0.55 + 1.1 * ((i * 5) % 11) / 11, A.position.y + 0.5, sort(q)), mix(c.z, p.z, q) + Math.sin(w) * r);
      O.rotation.set(w, i, 0);
      O.scale.setScalar(0.021 * s * Math.sin(Math.PI * q) ** 0.5);
      O.updateMatrix();
      f.I.setMatrixAt(i, O.matrix);
    }
  },
};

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
  float a = pow(clamp(1.0 - vU.y, 0.0, 1.0), 1.6) * smoothstep(0.38, 0.72, n) * smoothstep(0.1, 0.24, u) * vA.z * ${VIT} * 0.85;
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
  float o = sin(r * 9.0 - uT * 5.0) * exp(-r * 0.55) * 0.05 + (n2(q * 1.4 + uT * 0.35) - 0.5) * 0.05; float da = (r - onde * 16.0) * 1.8, an = onde < 0.0 ? 0.0 : exp(-da * da) * exp(-onde * 1.6);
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
  c += vec3(1.0, 0.45, 0.14) * exp(-(q.y + 0.42) * (q.y + 0.42) * 49.0) * 0.22 * k * (0.6 + 0.4 * f2(q * 3.0 + uT * 0.05));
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
