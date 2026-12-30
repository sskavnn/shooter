/* Armes : modèles taillés dans des silhouettes. Les finitions sont dans skins.js. Tout est dessiné ici, rien n'est repris d'un autre jeu. */
import * as THREE from 'three';
import { FINISH, peinture } from './skins.js';
import { MODELES, repos } from './contretemps.js';
import { modele as varie } from './modeles.js';
import { PLUS as PLUS_EX } from './exclusives.js';
import { PLUS_LOT } from './nouveautes.js';
import { PLUS_LOT3 } from './nouveautes-3.js';
import { REELLES, DEFAUT, modDe } from './reelles.js';
import { couronne, compagnon } from './secret.js';
import { prepare, prete, presse } from './prepare.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export { FINISH, RARITY } from './skins.js';
const PLUS = { ...PLUS_EX, ...PLUS_LOT, ...PLUS_LOT3 };
const DEFAULT = {
  pistolet: { skin: '#2a2f36', sub: '#15181c', acc: '#ffffff', metal: 0.6, rough: 0.34 },
  fusil: { skin: '#f4fbff', sub: '#1b3f6b', acc: '#38cdf2' },
  pompe: { skin: '#ffd24a', sub: '#1b3f6b', acc: '#ffffff' },
  sniper: { skin: '#8fe04a', sub: '#1b3f6b', acc: '#ffffff' },
  sniper2: { skin: '#6d7a4c', sub: '#2b2f31', acc: '#ff3a22', rough: 0.62, metal: 0.02 },
  ...DEFAUT,
};
// Matières partagées par tous les joueurs : une finition n'est peinte qu'une fois
const mats = new Map();
const std = (color, roughness, metalness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
/* ---------- viseur holographique du fusil ----------
   Le réticule est dessiné dans la vitre, pas sur l'écran : il n'existe que là où l'œil voit à travers la fenêtre, il apparaît
   quand le viseur arrive en place et ne peut pas en sortir. Vu de dehors, ce n'est qu'une vitre à peine teintée.
   OPT.c : centre de la fenêtre devant l'œil (repère de la caméra) et sa demi-largeur, 0 quand personne ne vise ; tout ce qui,
   sur l'arme, passerait devant l'image (rail, guidon, canon) est effacé dans ce rectangle. */
export const OEIL = { y: 0.1205, z: 0.0135, w: 0.0196, h: 0.0165 };
export const OPT = { c: { value: new THREE.Vector4(0, 0, -1, 0) }, a: { value: 0 }, r: { value: new THREE.Vector2(1, 0) } }; // r : inclinaison de la fenêtre
let vitre = null;
const oeilMat = () =>
  (vitre ||= Object.assign(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uA: OPT.a },
      vertexShader: `
varying vec3 vV; varying vec2 vL; varying vec3 vC; varying vec3 vD;
void main() {
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  vV = p.xyz;
  vL = (position.xy - vec2(0.0, ${OEIL.y.toFixed(4)})) / vec2(${OEIL.w.toFixed(4)}, ${OEIL.h.toFixed(4)});
  vC = (modelViewMatrix * vec4(0.0, ${OEIL.y.toFixed(4)}, ${OEIL.z.toFixed(4)}, 1.0)).xyz;
  vD = normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
  gl_Position = projectionMatrix * p;
}`,
      fragmentShader: `
uniform float uA; varying vec3 vV; varying vec2 vL; varying vec3 vC; varying vec3 vD;
void main() {
  vec2 a = vV.xy / -vV.z;                       // direction du regard ; 0 : centre de l'écran
  float px = max(fwidth(a.x), 1e-5);
  vec2 c = abs(vC.xy) / vec2(${OEIL.w.toFixed(4)}, ${OEIL.h.toFixed(4)}), e = abs(vL);
  float mien = step(vC.z, 0.0) * step(-0.35, vC.z) * smoothstep(0.97, 0.996, vD.z) * uA,
    place = mien * (1.0 - smoothstep(0.45, 0.85, max(c.x, c.y)));
  // vitre : presque invisible au milieu, un liseré froid au bord, un reflet en biais très léger
  float bord = smoothstep(0.86, 1.0, max(e.x, e.y)), reflet = smoothstep(0.24, 0.0, abs(vL.x * 0.8 - vL.y * 0.5 + 0.62));
  vec3 col = mix(vec3(0.66, 0.9, 1.0), vec3(0.1, 0.35, 0.6), bord);
  float al = mix(0.16, 0.025, mien) + bord * 0.22 + reflet * 0.07;
  // hologramme : un cercle, un point, trois repères courts à gauche, à droite et en bas
  float d = length(a), r = max(0.0027, px * 1.7), T = max(0.0013, px * 0.95), Q = 0.024;
  vec2 q = abs(a);
  float n = 1.0 - smoothstep(T - px * 0.5, T + px * 0.5, abs(d - Q));
  float tr = step(Q, d) * step(d, Q + 0.0068);
  n = max(n, tr * (1.0 - smoothstep(T - px * 0.5, T + px * 0.5, q.y)));
  n = max(n, tr * step(a.y, 0.0) * (1.0 - smoothstep(T - px * 0.5, T + px * 0.5, q.x)));
  n = max(n, 1.0 - smoothstep(r - px * 0.5, r + px * 0.5, d)) * place;
  float halo = (exp(-pow((d - Q) / 0.0036, 2.0)) * 0.34 + exp(-pow(d / 0.0062, 2.0)) * 0.5) * place;
  float k = max(n * 0.96, halo);
  col = mix(col, mix(vec3(0.75, 0.0, 0.0), vec3(1.6, 0.03, 0.02), n), smoothstep(0.0, 0.12, k));
  al = max(al, k);
  gl_FragColor = vec4(col, al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    }),
    { userData: { keep: true } },
  ));
// efface ce qui passerait devant l'image, dans la fenêtre du viseur (sert aussi aux mains, voir body.js)
export const FENETRE = `if (uOpt.w > 0.0) { vec3 vq = -vViewPosition; vec2 vk = vq.xy * (uOpt.z / vq.z) - uOpt.xy;
  if (vq.z < uOpt.z - 0.002 && vq.z > -1.1 && all(lessThan(abs(vec2(dot(vk, uOptR), dot(vk, vec2(-uOptR.y, uOptR.x)))), vec2(uOpt.w, uOpt.w * ${(OEIL.h / OEIL.w).toFixed(4)})))) discard; }
`;
const optique = (s) => {
  s.uniforms.uOpt = OPT.c;
  s.uniforms.uOptR = OPT.r;
  s.fragmentShader = s.fragmentShader
    .replace('void main() {', 'uniform vec4 uOpt; uniform vec2 uOptR;\nvoid main() {')
    .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + FENETRE);
};
const degage = (mat) => {
  mat.onBeforeCompile = optique;
  mat.customProgramCacheKey = () => 'optique';
};
// une finition de collection a son propre modèle
const RANG = { pistolet: 0, fusil: 1, pompe: 2, sniper: 3 };
// le modèle vraiment en main : certaines finitions ont le leur (alors l'arme garde ses valeurs d'origine) ou en imposent un
export const modEff = (fins, w) => (FINISH[fins?.[w]]?.modele ? 0 : (FINISH[fins?.[w]]?.sur?.[w] ?? modDe(fins?.[RANG.sniper + 1], w)));
const cleDe = (id, fin, mod = 0) => {
  const f = FINISH[fin];
  if (mod > 3 && id === 'pistolet') return id + (mod + 1); // mêlée : la peinture seulement
  if (f?.modele) return typeof f.modele === 'string' ? id + ':' + f.modele : id + '*';
  const n = f?.sur?.[RANG[id]] ?? mod; // certaines finitions imposent leur modèle
  return (n ? id + (n + 1) : id) + (PLUS[f?.plus || f?.leg] ? '+' + (f.plus || f.leg) : '');
};
// limites de l'arme peinte, en centimètres : [arrière, avant, bas, haut]
function boite(c) {
  const h = shapes.get(c);
  if (h.boite) return h.boite;
  const b = new THREE.Box3();
  for (const g in h.geo) for (const s of ['skin', 'sub']) if (h.geo[g][s]) { h.geo[g][s].computeBoundingBox(); b.union(h.geo[g][s].boundingBox); } // prettier-ignore
  return (h.boite = [-b.max.z * 100, -b.min.z * 100, b.min.y * 100 - 0.5, b.max.y * 100 + 2.2]); // un peu plus haut : le dessus continue le flanc
}
export function finishMats(id, i, petit = false, mod = 0) {
  const c = cleDe(id, i, mod),
    k = c + ':' + (i || 0);
  if (!petit && mats.has(k)) return mats.get(k);
  const f = FINISH[i] || FINISH[0],
    d = DEFAULT[c] || DEFAULT[id],
    fu = id === 'fusil',
    p = i ? peinture(i, id, boite(c), { petit, optique: fu ? optique : null }) : null,
    m = {
      skin: p?.skin || new THREE.MeshPhysicalMaterial({ color: d.skin, roughness: d.rough ?? 0.24, metalness: d.metal ?? 0.06, clearcoat: 0.9, clearcoatRoughness: 0.08 }),
      sub: p?.sub || std(i ? f.sub : d.sub, 0.34, 0.25),
      acc: f.leg === 'dorure' ? std('#ffb84a', 0.2, 0.55, { emissive: '#ff9a20', emissiveIntensity: 0.16 }) : std(i ? f.acc : d.acc, 0.25, 0.1, f.lum > 1.5 ? { emissive: f.acc, emissiveIntensity: 0.8 } : {}), // prettier-ignore
      dark: std(...(f.dark || ['#1a1f26', 0.48, 0.35])),
      steel: std(...(f.steel || ['#b4c0ca', 0.26, 0.85])),
      lens: std('#3f8fc2', 0.04, 0.4, { emissive: '#123c58' }),
      gold: std('#f0b13c', 0.28, 0.75),
      rub: std('#23292f', 0.86, 0.02), // caoutchouc et polymère mat
      verre: std('#bfeaff', 0.05, 0.1, { transparent: true, opacity: 0.13, depthWrite: false }),
    };
  if (!i && d.lueur) m.acc = std(d.acc, 0.2, 0, { emissive: d.acc, emissiveIntensity: d.lueur });
  if (f.secret) m.acc = std('#ffd7a0', 0.3, 0, { emissive: '#ffa04a', emissiveIntensity: 2 });
  if (f.verre) m.verre = std(f.verre[0], 0.06, 0.1, { transparent: true, opacity: f.verre[1], depthWrite: false, emissive: f.verre[2], emissiveIntensity: f.verre[3] });
  if (i && mod > 3 && d.lueur) m.acc = std(f.acc, 0.2, 0, { emissive: f.acc, emissiveIntensity: d.lueur * 0.75 }); // le fil reste lumineux
  if (f.lueur) m.acc = std(f.acc, 0.2, 0, { emissive: f.acc, emissiveIntensity: f.lueur });
  if (f.modele === true) {
    m.acc = std('#5cffc0', 0.3, 0, { emissive: '#12ff9c', emissiveIntensity: 1.5 }); // le cœur de lumière
    m.verre = std('#8affd6', 0.05, 0.1, { transparent: true, opacity: 0.28, depthWrite: false, emissive: '#0fae70', emissiveIntensity: 0.4 });
    m.gold = std('#e8b765', 0.22, 0.85);
    m.lens = std('#1c8f78', 0.04, 0.4, { emissive: '#0a5c48' });
  }
  if (fu) {
    for (const s in m) if (!(p && (s === 'skin' || (s === 'sub' && p.sub)))) degage(m[s]);
    m.oeil = oeilMat();
  }
  if (petit) {
    m.libere = () => { for (const q of [...Object.values(m), p?.map, p?.mask]) if (q?.dispose && q !== m.oeil) q.dispose(); }; // prettier-ignore
    return m;
  }
  for (const q of Object.values(m)) q.userData.keep = true;
  if (p) m.images = () => [p.map, p.mask];
  if (f.vif) m.vivant = () => [p.fait('#ffffff', 0), p.sub && p.fait(f.teinte || '#8090a4', 0)]; // une copie par arme, voir « vive »
  mats.set(k, m);
  return m;
}

// ---------- modèles ----------
/* Repère : f = vers l'avant, y = vers le haut, en centimètres ; l'origine est la main droite.
   Chaque arme est un jeu de silhouettes épaissies et biseautées, fusionnées par matière. */
const shapes = new Map();
function builder() {
  const parts = {}; // groupe -> matière -> géométries
  let grp = 'fixe';
  const put = (slot, g, rond = false) => {
    g = g.index ? g.toNonIndexed() : g;
    if (K.tourne) g.translate(0, -K.tourne[1], 0).rotateZ(K.tourne[0]).translate(0, K.tourne[1], 0); // pièces répétées autour d'un axe
    // projection des motifs : de profil sur les flancs, de dessus sur le reste
    const p = g.attributes.position,
      n = g.attributes.normal,
      u = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      u[i * 2] = -p.getZ(i) / 0.5;
      u[i * 2 + 1] = (p.getY(i) + (Math.abs(n.getX(i)) > 0.5 ? 0 : Math.abs(p.getX(i)))) / 0.25;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
    // arêtes cassées : c'est là que la peinture s'use
    const e = new Float32Array(p.count);
    if (!rond) for (let i = 0; i < p.count; i++) { const a = Math.max(Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))), q = Math.abs(n.getX(i)); e[i] = a < 0.97 && q > 0.12 && q < 0.97 ? 1 : 0; } // prettier-ignore
    g.setAttribute('aE', new THREE.BufferAttribute(e, 1));
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aE'].includes(a)) g.deleteAttribute(a);
    ((parts[grp] ||= {})[slot] ||= []).push(g);
  };
  const K = {
    in: (n) => (grp = n),
    // silhouette : points [f, y], épaisseur w, trous
    ex(slot, pts, w, { holes = [], x = 0, bev = 0.28 } = {}) {
      const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
      for (const h of holes) sh.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))));
      bev = Math.min(bev, w * 0.46);
      const g = new THREE.ExtrudeGeometry(sh, { depth: w - bev * 2, bevelEnabled: true, bevelSize: bev, bevelOffset: -bev, bevelThickness: bev, bevelSegments: bev > 0.4 ? 3 : bev > 0.12 ? 2 : 1, curveSegments: 6 }); // prettier-ignore
      g.translate(0, 0, -w / 2 + bev);
      g.rotateY(Math.PI / 2);
      g.translate(x, 0, 0);
      g.scale(0.01, 0.01, 0.01);
      put(slot, g);
    },
    // cylindre le long du canon, de f1 à f2 ; r2 : rayon à l'avant
    cy(slot, r, f1, f2, y, { x = 0, r2 = r, open = false, n = 20 } = {}) {
      const g = new THREE.CylinderGeometry(r2, r, f2 - f1, n, 1, open);
      g.rotateX(-Math.PI / 2);
      g.translate(x, y, -(f1 + f2) / 2);
      g.scale(0.01, 0.01, 0.01);
      put(slot, g, true);
    },
    // cylindre en travers (axes, molettes) ou debout
    pin(slot, r, f, y, w, { x = 0, up = false } = {}) {
      const g = new THREE.CylinderGeometry(r, r, w, 18);
      if (!up) g.rotateZ(Math.PI / 2);
      g.translate(x, y, -f);
      g.scale(0.01, 0.01, 0.01);
      put(slot, g, true);
    },
    // profil tourné autour de l'axe du canon : points [f, rayon], de l'arrière vers l'avant
    la(slot, pts, y, { x = 0, n = 22 } = {}) {
      const g = new THREE.LatheGeometry(pts.map(([f, r]) => new THREE.Vector2(Math.max(r, 0.001), f)), n);
      g.rotateX(-Math.PI / 2);
      g.translate(x, y, 0);
      g.scale(0.01, 0.01, 0.01);
      put(slot, g, true);
    },
    // section [x, y] tirée le long du canon, arêtes cassées
    xs(slot, pts, f1, f2, { bev = 0.2, lisse = false, holes = [] } = {}) {
      const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
      for (const h of holes) sh.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))));
      const g = new THREE.ExtrudeGeometry(sh, { depth: f2 - f1 - bev * 2, bevelEnabled: bev > 0, bevelSize: bev, bevelOffset: -bev, bevelThickness: bev, bevelSegments: 1 }); // prettier-ignore
      g.translate(0, 0, -f2 + bev);
      g.scale(0.01, 0.01, 0.01);
      put(slot, g, lisse); // lisse : grands pans coupés, pas des arêtes à user
    },
    // vis à tête fendue, sur un flanc ou sur les deux
    vis(f, y, x, r = 0.34) {
      for (const s of [-1, 1]) {
        K.pin('steel', r, f, y, 0.16, { x: s * x });
        K.bx('dark', f - r * 0.75, f + r * 0.75, y - 0.06, y + 0.06, 0.06, { x: s * (x + 0.07), bev: 0.01 });
      }
    },
    bx(slot, f1, f2, y1, y2, w, o) {
      K.ex(slot, [[f1, y1], [f2, y1], [f2, y2], [f1, y2]], w, o); // prettier-ignore
    },
    // vitre en travers du canon, tournée vers l'œil
    vitre(slot, f, x, y1, y2) {
      const g = new THREE.PlaneGeometry(x * 2, y2 - y1);
      g.translate(0, (y1 + y2) / 2, -f);
      g.scale(0.01, 0.01, 0.01);
      put(slot, g);
    },
    ball(slot, r, f, y, x) {
      const g = new THREE.SphereGeometry(r, 14, 10);
      g.translate(x, y, -f);
      g.scale(0.01, 0.01, 0.01);
      put(slot, g, true);
    },
    /* Pour poser une pièce sur n'importe quel modèle : flanc rend la demi-largeur en (f, y), du côté s, ou 0 s'il n'y a rien ;
       rayon, la distance la plus grande à l'axe du canon (hauteur y) entre f1 et f2. */
    flanc(f, y, s) {
      let m = 0;
      for (const g of ['fixe', 'slide'])
        for (const L of Object.values(parts[g] || {}))
          for (const { attributes: { position: p } } of L) // prettier-ignore
            for (let i = 0; i < p.count; i += 3) {
              const F = [0, 1, 2].map((k) => [-p.getZ(i + k) * 100 - f, p.getY(i + k) * 100 - y, p.getX(i + k) * 100 * s]),
                d = [0, 1, 2].map((k) => { const a = F[(k + 1) % 3], b = F[(k + 2) % 3]; return a[0] * b[1] - a[1] * b[0]; }), // prettier-ignore
                D = d[0] + d[1] + d[2];
              if (Math.abs(D) < 1e-6 || d.some((q) => q * D < 0)) continue;
              m = Math.max(m, (d[0] * F[0][2] + d[1] * F[1][2] + d[2] * F[2][2]) / D);
            }
      return m;
    },
    rayon(f1, f2, y) {
      let m = 0;
      for (const L of Object.values(parts.fixe || {}))
        for (const { attributes: { position: p } } of L) // prettier-ignore
          for (let i = 0; i < p.count; i += 3)
            for (let k = 0; k < 3; k++) {
              const a = i + k, b = i + ((k + 1) % 3), fa = -p.getZ(a) * 100, fb = -p.getZ(b) * 100, r = (q) => Math.hypot(p.getX(q) * 100, p.getY(q) * 100 - y); // prettier-ignore
              if (Math.max(fa, fb) >= f1 && Math.min(fa, fb) <= f2) m = Math.max(m, Math.abs(fa - fb) < 1 ? Math.max(r(a), r(b)) : Math.min(r(a), r(b)));
            }
      return m;
    },
    done() {
      const o = {};
      for (const g in parts) {
        o[g] = {};
        for (const s in parts[g]) o[g][s] = mergeGeometries(parts[g][s]);
      }
      return o;
    },
  };
  return K;
}
// rail à crans, commun aux armes longues
const rail = (K, f1, f2, y, w = 2.1) => {
  K.xs('dark', [[-w / 2 + 0.3, y - 0.3], [w / 2 - 0.3, y - 0.3], [w / 2 - 0.3, y + 0.05], [w / 2, y + 0.3], [-w / 2, y + 0.3], [-w / 2 + 0.3, y + 0.05]], f1, f2, { bev: 0.03 }); // prettier-ignore
  for (let f = f1 + 0.1; f < f2 - 0.9; f += 1.6)
    K.xs('dark', [[-w / 2, y + 0.25], [w / 2, y + 0.25], [w / 2 - 0.22, y + 0.72], [-w / 2 + 0.22, y + 0.72]], f, f + 0.95, { bev: 0.05 }); // prettier-ignore
};
// poignée pistolet : dos arrondi, repose-doigts, plaquettes quadrillées, bouchon
const grip = (K, slot) => {
  K.ex(slot, [[2.4, 0.9], [2, -1.6], [1.1, -3.6], [0.9, -5], [-0.2, -6.4], [-0.5, -8], [-1.7, -10.6], [-2.2, -11.7], [-6.6, -10.7], [-6.2, -8.8], [-4.6, -5.4], [-3.9, -2.8], [-4.4, -0.6], [-3.6, 0.9]], 3.1, { bev: 0.95 }); // prettier-ignore
  K.ex('rub', [[0.4, -2.6], [-3, -2.6], [-3.5, -4.4], [-5.2, -8.6], [-5.5, -9.8], [-2.5, -10.5], [-1.3, -7.8], [-0.4, -5.2]], 3.3, { bev: 0.12 }); // prettier-ignore
  for (let i = 0; i < 6; i++) K.ex(slot, [[0.1 - i * 0.44, -3.4 - i * 1.15], [-2.9 - i * 0.46, -2.85 - i * 1.15], [-3 - i * 0.46, -3.1 - i * 1.15], [0 - i * 0.44, -3.65 - i * 1.15]], 3.4, { bev: 0.03 }); // prettier-ignore
  K.ex('dark', [[-1.9, -11.3], [-6.4, -10.3], [-6.7, -11.2], [-2.3, -12.3]], 2.9, { bev: 0.3 }); // prettier-ignore
};
const guard = (K, f1, f2) =>
  K.ex('dark', [[f1, 0.6], [f2, 0.6], [f2, -2.6], [f2 - 0.9, -3.4], [f1 + 0.9, -3.4], [f1 - 0.2, -2.4]], 1.2, { holes: [[[f1 + 0.7, 0], [f2 - 0.7, 0], [f2 - 0.7, -2.2], [f2 - 1.3, -2.7], [f1 + 1.2, -2.7], [f1 + 0.6, -2]]], bev: 0.2 }); // prettier-ignore
const detente = (K, f, y = 0.2, slot = 'steel') => {
  K.in('trig');
  K.ex(slot, [[f, y + 0.33], [f - 0.9, y + 0.33], [f - 0.85, y - 1], [f - 0.4, y - 2], [f + 0.45, y - 2.45], [f + 0.3, y - 1.9], [f - 0.05, y - 1]], 0.75, { bev: 0.14 }); // prettier-ignore
  K.in('fixe');
};
const MAKE = {
  pistolet(K) {
    /* Glissière en trois tronçons : au milieu, la fenêtre d'éjection est ouverte sur le dessus et à droite.
       Quand la glissière recule, on voit la chambre et le canon qui, eux, ne bougent pas. */
    K.in('slide');
    const S = (f1, f2) => K.xs('skin', [[-1.5, 3.2], [1.5, 3.2], [1.5, 6.3], [1.02, 7.25], [-1.02, 7.25], [-1.5, 6.3]], f1, f2, { bev: 0.14 }); // prettier-ignore
    S(-5.3, 2.2);
    S(8, 18.4);
    K.xs('skin', [[-1.5, 3.2], [-0.72, 3.2], [-0.72, 7.25], [-1.02, 7.25], [-1.5, 6.3]], 2, 8.2, { bev: 0.05 }); // prettier-ignore
    K.xs('skin', [[0.7, 3.2], [1.5, 3.2], [1.5, 5], [0.7, 5]], 2, 8.2, { bev: 0.05 }); // prettier-ignore
    for (let i = 0; i < 7; i++) K.ex('dark', [[-4.7 + i * 0.8, 3.7], [-4.4 + i * 0.8, 3.7], [-3.9 + i * 0.8, 6.3], [-4.2 + i * 0.8, 6.3]], 3.1, { bev: 0.03 }); // prettier-ignore
    for (let i = 0; i < 5; i++) K.ex('dark', [[13 + i * 0.8, 3.7], [13.3 + i * 0.8, 3.7], [13.8 + i * 0.8, 6.3], [13.5 + i * 0.8, 6.3]], 3.1, { bev: 0.03 }); // prettier-ignore
    // allègements sur le dessus, extracteur, liseré
    for (const f of [9.6, 11.4, 13.2]) K.xs('dark', [[-0.55, 7.1], [0.55, 7.1], [0.55, 7.3], [-0.55, 7.3]], f, f + 1.1, { bev: 0.04 }); // prettier-ignore
    K.bx('steel', 0.2, 2.6, 5.5, 5.95, 0.3, { x: 1.42, bev: 0.05 });
    K.bx('acc', -5, 18, 3.3, 3.48, 3.06, { bev: 0.02 });
    // cran de mire et guidon, points clairs
    for (const x of [-0.78, 0.78]) K.ex('dark', [[-4.8, 7.1], [-2.8, 7.1], [-3.3, 8.2], [-4.8, 8.2]], 0.74, { x, bev: 0.08 }); // prettier-ignore
    K.bx('dark', -4.8, -2.8, 7.1, 7.45, 2.3, { bev: 0.06 });
    K.ex('dark', [[16, 7.1], [17.5, 7.1], [17.1, 8.1], [16.5, 8.1]], 0.6, { bev: 0.08 }); // prettier-ignore
    for (const x of [-0.8, 0.8]) K.ball('acc', 0.2, -4.85, 7.8, x);
    K.ball('acc', 0.19, 16.42, 7.72, 0);
    K.pin('dark', 0.55, -5.32, 5.2, 0.12, {}); // plaque arrière
    K.in('fixe');
    // canon : bloc de chambre visible par la fenêtre, bouche fraisée
    K.bx('steel', 2.3, 7.92, 4.4, 6.95, 2, { x: 0.25, bev: 0.25 });
    K.bx('dark', 2.6, 4.6, 6.2, 7, 0.5, { x: 0.2, bev: 0.05 });
    K.la('steel', [[7.8, 0], [7.8, 0.82], [18.9, 0.82], [19.4, 0.74], [19.4, 0.48], [18.62, 0.45], [18.62, 0]], 5.3);
    K.la('dark', [[18.72, 0.44], [18.68, 0]], 5.3);
    K.la('steel', [[9, 0.5], [18.2, 0.5], [18.5, 0.42], [18.5, 0]], 3.75, { n: 12 }); // guide du ressort
    // carcasse, pontet et poignée d'une seule pièce
    K.ex('sub', [[-6.9, 3.15], [17.9, 3.15], [17.9, 1.4], [17.2, 0.9], [10.2, 0.8], [9.9, -2.3], [9.4, -3], [8.6, -3.4], [3.9, -3.2], [2.4, -4], [2, -5.2], [1.1, -6.6], [0.9, -8], [-0.6, -11.4], [-0.9, -12.6], [-6.8, -11.4], [-6.4, -9.6], [-4.6, -4.6], [-4.4, -1.6], [-5.4, 0.8], [-7.4, 2.3]], 2.95, { holes: [[[9, 0.6], [8.9, -2], [8.3, -2.6], [4, -2.3], [3.1, -1], [3, 0.6]]], bev: 0.62 }); // prettier-ignore
    for (const f of [11.4, 13.2, 15]) K.xs('dark', [[-1.25, 0.6], [1.25, 0.6], [1.25, 1.1], [-1.25, 1.1]], f, f + 1, { bev: 0.05 }); // prettier-ignore
    // plaquettes de poignée : relief en losanges
    K.ex('rub', [[1, -5.2], [-3.6, -4.4], [-4.4, -6.8], [-5.8, -10.4], [-1.6, -11.2], [-0.1, -7.8]], 3.12, { bev: 0.1 }); // prettier-ignore
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) K.pin('sub', 0.3, -1 - i * 0.42 - j * 1.15, -5.9 - i * 1.08 + j * 0.24, 3.24); // prettier-ignore
    // commandes : arrêtoir, bouton de chargeur, goupilles
    K.ex('dark', [[-0.4, 2.3], [4.4, 2.5], [4.6, 3], [-0.4, 3.2], [-0.9, 2.8]], 0.4, { x: -1.55, bev: 0.08 }); // prettier-ignore
    K.pin('dark', 0.55, 2.3, -2.4, 3.2);
    K.vis(6.4, 1.9, 1.46, 0.3);
    K.vis(-3.4, 1.4, 1.4, 0.26);
    detente(K, 5.8, 0.5);
    K.in('mag');
    K.ex('steel', [[1.6, 2], [-2, 2], [-4.2, -6.4], [-1, -7.1]], 1.9, { bev: 0.15 }); // prettier-ignore
    for (const y of [0, -2, -4]) K.pin('gold', 0.3, -1.1 + y * 0.34, y, 1.96);
    K.la('gold', [[-1.6, 0.42], [0.6, 0.42], [1.4, 0.3], [1.9, 0]], 2.2, { n: 10 });
    K.ex('acc', [[-0.3, -7], [-6, -5.8], [-6.4, -7], [-6.1, -7.5], [-0.8, -8.6], [-0.4, -8.2]], 3.05, { bev: 0.4 }); // prettier-ignore
    return { muzzle: -0.2, fore: null, my: 0.053, mag0: [-0.05, 0.02], magB: [0, -0.082, 0.035], port: [0.02, 0.066, -0.05], course: 0.043 };
  },
  fusil(K) {
    /* Boîtier haut : une âme sombre entre deux flancs. Celui de droite est percé de la fenêtre d'éjection, celui de gauche
       de la fente du levier d'armement. La culasse coulisse entre les deux et entraîne le levier. */
    K.xs('dark', [[-1.3, 2.2], [1.3, 2.2], [1.3, 7.6], [-1.3, 7.6]], -8.5, 12.1, { bev: 0.05 }); // prettier-ignore
    const flanc = [[-9, 2.6], [-8.4, 2], [12.4, 2], [12.4, 7.1], [-8, 7.1], [-9, 6.4]]; // prettier-ignore
    K.ex('skin', flanc, 0.85, { x: 1.72, bev: 0.22, holes: [[[1.2, 4], [8, 4], [8, 6.3], [1.2, 6.3]]] }); // prettier-ignore
    K.ex('skin', flanc, 0.85, { x: -1.72, bev: 0.22, holes: [[[-3.4, 5.7], [6.6, 5.7], [6.6, 6.5], [-3.4, 6.5]]] }); // prettier-ignore
    K.xs('skin', [[-2.12, 6.8], [2.12, 6.8], [1.25, 7.95], [-1.25, 7.95]], -8.8, 12.4, { bev: 0.12 }); // prettier-ignore
    K.ex('dark', [[1.1, 3], [8.2, 3], [8, 3.9], [1.3, 3.9]], 0.4, { x: 2.2, bev: 0.08 }); // volet rabattu
    K.ex('skin', [[-1.6, 4.1], [0.7, 4.3], [0.7, 6.1], [-1, 6.1]], 0.9, { x: 2.1, bev: 0.3 }); // déflecteur
    // boîtier bas, puits de chargeur évasé, commandes
    K.ex('sub', [[-8.6, 2.3], [12, 2.3], [11.9, -1.2], [11.2, -2.6], [4.4, -2.2], [4.2, -0.2], [-2.6, -0.2], [-5.8, 0.7], [-8.6, 1.2]], 3.8, { bev: 0.4 }); // prettier-ignore
    K.ex('sub', [[4, -1.6], [11.8, -2], [12.1, -3.1], [3.8, -2.7]], 4.2, { bev: 0.3 }); // prettier-ignore
    grip(K, 'sub');
    guard(K, 0.6, 5.2);
    K.pin('acc', 0.62, -1.2, 1.1, 4.1);
    for (const x of [-2.1, 2.1]) K.ex('dark', [[-1.6, 0.8], [1, 1.5], [1.1, 1.9], [-1.5, 1.5]], 0.3, { x, bev: 0.06 }); // sélecteur
    K.pin('dark', 0.6, 5.4, 0.7, 4.3);
    K.ex('dark', [[4.7, 1.5], [8, 1.6], [8, 2.2], [4.7, 2.1]], 0.35, { x: -2, bev: 0.08 }); // arrêtoir
    K.vis(-7.4, 1.8, 1.96, 0.4);
    K.vis(10.6, 1.4, 1.96, 0.4);
    // garde-main à huit pans, ajouré, tube et canon visibles dedans
    const g8 = [[-2.35, 3], [-1.35, 1.7], [1.35, 1.7], [2.35, 3], [2.35, 6.2], [1.35, 7.6], [-1.35, 7.6], [-2.35, 6.2]]; // prettier-ignore
    K.xs('skin', g8, 12.5, 15.4, { bev: 0.16 });
    K.xs('skin', g8, 35.6, 39.2, { bev: 0.3 });
    K.xs('skin', [[-1.35, 1.7], [1.35, 1.7], [1.35, 2.3], [-1.35, 2.3]], 15, 36, { bev: 0.08 }); // prettier-ignore
    K.xs('skin', [[-1.35, 7], [1.35, 7], [1.35, 7.6], [-1.35, 7.6]], 15, 36, { bev: 0.08 }); // prettier-ignore
    for (const x of [-2.1, 2.1]) K.ex('skin', [[15.2, 2.2], [35.8, 2.2], [35.8, 7.1], [15.2, 7.1]], 0.5, { x, bev: 0.14, holes: [16.4, 21.2, 26, 30.8].map((f) => [[f, 3.5], [f + 3.2, 3.5], [f + 4, 4.7], [f + 3.2, 5.9], [f, 5.9], [f - 0.8 + 0.8, 4.7]]) }); // prettier-ignore
    K.la('dark', [[12.4, 1.5], [39, 1.5]], 4.8);
    K.bx('acc', 36.2, 38.4, 4.3, 5.1, 4.86, { bev: 0.06 });
    K.vis(14, 4.7, 2.36, 0.36);
    // poignée avant courte, sous le garde-main
    K.ex('rub', [[27, 1.8], [33.6, 1.8], [32.4, 0.2], [29.6, -1.9], [28.2, -1.7], [28.4, 0.2]], 2.3, { bev: 0.55 }); // prettier-ignore
    rail(K, -7.8, 38.6, 7.95);
    // canon, bloc de gaz, frein de bouche à évents
    K.la('dark', [[38, 0.95], [46, 0.95], [46.4, 0.8], [58, 0.8]], 5);
    K.la('steel', [[42.4, 0.9], [42.6, 1.35], [45.6, 1.35], [46, 0.9]], 5);
    K.la('steel', [[36, 0.4], [43.2, 0.4], [43.4, 0]], 6.6, { n: 10 });
    K.la('sub', [[57.4, 0.9], [57.9, 1.4], [64.9, 1.4], [66, 1.2], [66, 0.62], [64.4, 0.55], [64.4, 0]], 5);
    K.la('dark', [[64.5, 0.6], [64.4, 0]], 5);
    for (const f of [59, 61, 63]) for (const s of [-1, 1]) K.ex('dark', [[f, 4.3], [f + 0.8, 4.3], [f + 1.2, 5.7], [f + 0.4, 5.7]], 0.12, { x: s * 1.36, bev: 0.02 }); // prettier-ignore
    for (const f of [59.4, 61.4, 63.4]) K.xs('dark', [[-0.5, 6.3], [0.5, 6.3], [0.5, 6.44], [-0.5, 6.44]], f, f + 0.9, { bev: 0.02 }); // prettier-ignore
    /* Viseur holographique d'une seule pièce : corps bas arrondi vers l'avant, grande fenêtre sous un capot mince,
       réglages en bas sur le socle. */
    K.ex('dark', [[-1.8, 8.6], [9.6, 8.6], [9.2, 9.7], [-1.4, 9.7]], 3.1, { bev: 0.25 }); // prettier-ignore
    for (const f of [0.6, 5.4]) {
      K.pin('steel', 0.7, f, 9.1, 4.1);
      K.pin('dark', 0.38, f, 9.1, 4.26);
    }
    K.ex('skin', [[-1.8, 9.4], [9.8, 9.4], [11, 9.9], [11.6, 10.6], [11.2, 11.4], [10.2, 11.8], [6, 11.8], [4.6, 11.3], [3.8, 10.2], [-1.8, 10.2]], 4.2, { bev: 0.4 }); // prettier-ignore
    K.xs('dark', [[-2.06, 9.8], [2.06, 9.8], [2.06, 10.36], [-2.06, 10.36]], -1.9, 3, { bev: 0.08 }); // prettier-ignore
    for (const x of [-2.1, 2.1]) K.ex('sub', [[-1.2, 9.5], [5.2, 9.5], [4.6, 10.9], [3, 12.6], [2.2, 13.95], [-1.9, 13.95], [-1.6, 12.8]], 0.28, { x, bev: 0.12 }); // prettier-ignore
    K.xs('sub', [[-2.24, 13.72], [2.24, 13.72], [2, 14.04], [-2, 14.04]], -1.9, 2.2, { bev: 0.08 }); // prettier-ignore
    for (const s of [-1, 1]) K.xs('rub', s < 0 ? [[-1.99, 13.44], [-1.69, 13.74], [-1.99, 13.74]] : [[1.99, 13.44], [1.99, 13.74], [1.69, 13.74]], -1.6, 2, { bev: 0.02 }); // prettier-ignore
    K.bx('acc', -0.9, 4.4, 9.9, 10.15, 4.56, { bev: 0.04 });
    for (const f of [7.2, 8.8]) K.pin('acc', 0.42, f, 10.7, 4.4);
    K.vitre('oeil', -1.35, 1.98, 10.38, 13.72);
    K.ex('dark', [[34.2, 8.5], [36.8, 8.5], [36, 11.4], [35.2, 11.4]], 0.9, { bev: 0.1 }); // prettier-ignore
    // tube et crosse réglable
    K.la('dark', [[-19, 0], [-19, 1.4], [-10, 1.4], [-9.8, 1.75], [-8.8, 1.75]], 5);
    for (const f of [-11.6, -13.2, -14.8]) K.bx('steel', f, f + 0.5, 3.5, 3.8, 0.7, { bev: 0.05 });
    K.ex('skin', [[-12.6, 7.1], [-12.4, 3.2], [-14.8, 2.6], [-20.5, -0.6], [-24.8, -3.9], [-27.2, -4.2], [-27.2, 7.4], [-25.6, 7.9], [-14, 7.6]], 3.5, { holes: [[[-17.4, 2.7], [-24.2, -1.2], [-24.2, 2.7]]], bev: 0.6 }); // prettier-ignore
    K.ex('sub', [[-13.6, 7.4], [-24.8, 7.6], [-24.4, 8.4], [-14.4, 8.2]], 2.9, { bev: 0.35 }); // appui-joue
    K.ex('rub', [[-27, -4.6], [-28.7, -4.2], [-29.1, 1.6], [-29, 7], [-27, 7.9]], 3.9, { bev: 0.5 }); // prettier-ignore
    for (let y = -3; y < 7; y += 1.5) K.bx('dark', -29.16, -28.7, y, y + 0.5, 3.4, { bev: 0.05 });
    K.pin('steel', 0.5, -24.9, 0.6, 3.7);
    detente(K, 3.6);
    K.in('slide'); // culasse et levier
    K.bx('steel', 0.4, 8.4, 4.1, 6.2, 0.5, { x: 1.4, bev: 0.14 });
    K.bx('dark', 5.4, 7.9, 4.6, 5.2, 0.1, { x: 1.68, bev: 0.02 });
    K.bx('gold', 6, 7.8, 5.35, 5.8, 0.1, { x: 1.67, bev: 0.02 });
    K.bx('steel', 3.8, 6.2, 5.85, 6.35, 1.2, { x: -2.1, bev: 0.12 });
    K.ex('dark', [[3.4, 5.5], [5.4, 5.6], [6.4, 6.1], [5.4, 6.7], [3.4, 6.7]], 1.4, { x: -2.85, bev: 0.35 }); // prettier-ignore
    K.in('mag');
    K.ex('sub', [[-2.9, 3.4], [2.7, 3.4], [3.3, -2.6], [4.4, -7], [5.4, -10.4], [4.8, -11.2], [-0.6, -11.9], [-1.2, -11], [-2.2, -6.4], [-2.7, -2.6]], 2.6, { bev: 0.35 }); // prettier-ignore
    K.ex('acc', [[-1.1, -10.6], [5.1, -10], [5, -11.6], [4.4, -12], [-0.7, -12.6], [-1.2, -12]], 3, { bev: 0.3 }); // prettier-ignore
    for (const y of [-1.4, -3.6, -5.8, -8]) K.ex('dark', [[-2 - y * 0.09, y], [2.8 - y * 0.2, y + 0.45], [2.85 - y * 0.2, y - 0.05], [-1.95 - y * 0.09, y - 0.5]], 2.72, { bev: 0.04 }); // prettier-ignore
    K.la('gold', [[-2.2, 0.52], [1, 0.52], [1.6, 0.34], [2.4, 0]], 3.6, { n: 10 });
    return { muzzle: -0.66, fore: -0.225, fy: 0.017, my: 0.05, mag0: [-0.035, -0.076], magB: [0, -0.12, -0.022], port: [0.026, 0.052, -0.045], course: 0.052 };
  },
  pompe(K) {
    // boîtier arrondi, fenêtre d'éjection à droite, culasse visible
    K.xs('dark', [[-1.3, 1], [1.3, 1], [1.3, 7.2], [-1.3, 7.2]], -7, 12.6, { bev: 0.05 }); // prettier-ignore
    const flanc = [[-8.6, 2], [-7.6, 0.8], [-3, 0.5], [5.4, 0.3], [13, 1.2], [13, 6.6], [-6.6, 6.6], [-8.6, 5.4]]; // prettier-ignore
    K.ex('skin', flanc, 0.95, { x: 1.72, bev: 0.18, holes: [[[0.4, 3.7], [8.6, 3.7], [8.6, 5.7], [0.4, 5.7]]] }); // prettier-ignore
    K.ex('skin', flanc, 0.95, { x: -1.72, bev: 0.18 });
    K.xs('skin', [[-2.15, 6.2], [2.15, 6.2], [1.7, 7.2], [0.8, 7.9], [-0.8, 7.9], [-1.7, 7.2]], -6.8, 13, { bev: 0.16 }); // prettier-ignore
    K.xs('skin', [[-2.1, 0.4], [2.1, 0.4], [2.1, 1.2], [-2.1, 1.2]], -5, 2.6, { bev: 0.1 }); // prettier-ignore
    K.xs('skin', [[-2.1, 0.7], [2.1, 0.7], [2.1, 1.4], [-2.1, 1.4]], 11, 13, { bev: 0.1 }); // prettier-ignore
    K.bx('steel', 3.4, 10.6, 1.1, 1.5, 2.2, { bev: 0.08 }); // élévateur, sous la trappe
    for (const f of [-5.6, -4.8, -4]) K.bx('dark', f, f + 0.3, 1.6, 5.6, 4.47, { bev: 0.02 });
    grip(K, 'sub');
    guard(K, 0.6, 5.4);
    K.pin('acc', 0.5, 6.4, 0.9, 4);
    K.vis(-2, 2.2, 2.2, 0.42);
    K.vis(10.4, 2.4, 2.2, 0.42);
    // visée : œilleton à l'arrière, plot clair à l'avant
    rail(K, -5.6, 11, 7.9, 1.8);
    K.la('dark', [[-4, 0.95], [-4, 1.35], [-3.1, 1.35], [-3.1, 0.95], [-4, 0.95]], 10.45);
    K.bx('dark', -4.6, -2.4, 8.5, 9.3, 1.5, { bev: 0.15 });
    for (const x of [-1.05, 1.05]) K.ex('dark', [[-4.8, 8.6], [-2.2, 8.6], [-2.8, 10.6], [-4.2, 10.6]], 0.35, { x: x * 1.45, bev: 0.1 }); // prettier-ignore
    // canon, carénage percé, bouche crantée, tube à cartouches
    K.la('dark', [[12, 1.35], [57.5, 1.3], [58, 1.65], [62.6, 1.65], [63.2, 1.45], [63.2, 0.95], [61, 0.9], [61, 0]], 5.9);
    K.la('dark', [[61.1, 0.95], [61, 0]], 5.9);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283;
      K.bx('steel', 59, 61.8, 5.9 + Math.sin(a) * 1.62 - 0.12, 5.9 + Math.sin(a) * 1.62 + 0.12, 0.24, { x: Math.cos(a) * 1.62, bev: 0.03 });
    }
    K.xs('sub', [[-1.75, 5.6], [-1.45, 5.6], [-1.2, 7], [0, 7.5], [1.2, 7], [1.45, 5.6], [1.75, 5.6], [1.5, 7.2], [0, 7.95], [-1.5, 7.2]], 14, 40, { bev: 0.05 }); // prettier-ignore
    for (let f = 16; f < 38; f += 3.6) for (const s of [-1, 1]) K.pin('dark', 0.55, f, 6.6, 0.12, { x: s * 1.56 }); // prettier-ignore
    K.la('sub', [[12, 1.45], [51.6, 1.45]], 2.7);
    K.la('steel', [[51, 1.45], [51.2, 1.7], [53, 1.7], [53.6, 1.2], [53.6, 0]], 2.7);
    K.ex('dark', [[46.6, 1], [49.6, 1], [49.6, 7.7], [46.6, 7.7]], 3.6, { bev: 0.6 }); // prettier-ignore
    K.vis(48.1, 4.3, 1.8, 0.4);
    K.ex('dark', [[56.4, 7.1], [59.6, 7.1], [58.6, 10.1], [57.8, 10.1]], 0.7, { bev: 0.1 }); // prettier-ignore
    K.ball('acc', 0.42, 57.9, 10.35, 0);
    // crosse : plaque de couche en caoutchouc, cartouchière sur le flanc
    K.ex('skin', [[-8, 6.6], [-8, 1.6], [-13, 1.1], [-18, -1.4], [-24.6, -4.6], [-27.2, -4.8], [-27.2, 6.2], [-24.6, 6.9], [-13, 6.9]], 3.6, { bev: 1 }); // prettier-ignore
    K.ex('sub', [[-13, 6.6], [-25, 6.6], [-24.2, 7.7], [-14, 7.7]], 2.8, { bev: 0.45 }); // prettier-ignore
    K.ex('rub', [[-27, -5.1], [-28.9, -4.7], [-29.3, 0.6], [-29.1, 6], [-27, 6.7]], 4, { bev: 0.6 }); // prettier-ignore
    for (let y = -3.6; y < 5.6; y += 1.5) K.bx('dark', -29.3, -28.9, y, y + 0.5, 3.4, { bev: 0.05 });
    K.ex('rub', [[-23.6, -0.4], [-12.4, 2.4], [-12.4, 5.4], [-23.6, 4.6]], 0.6, { x: -1.95, bev: 0.1 }); // prettier-ignore
    for (let i = 0; i < 5; i++) {
      K.pin('acc', 0.88, -13.6 - i * 2.15, 3.9 - i * 0.3, 3.9, { x: -2.85, up: true });
      K.pin('gold', 0.94, -13.6 - i * 2.15, 1.75 - i * 0.3, 0.8, { x: -2.85, up: true });
    }
    detente(K, 3.7);
    K.in('slide');
    K.bx('steel', 0.2, 8.8, 3.7, 5.8, 0.5, { x: 1.42, bev: 0.16 });
    K.bx('dark', 1, 2.6, 4.4, 5.6, 0.1, { x: 1.7, bev: 0.02 });
    K.bx('dark', 6.2, 8.6, 4.8, 5.3, 0.1, { x: 1.7, bev: 0.02 });
    K.in('pump');
    const fu = [[-2.3, 0.6], [-1.5, -0.5], [1.5, -0.5], [2.3, 0.6], [2.3, 3.6], [1.75, 4.6], [-1.75, 4.6], [-2.3, 3.6]]; // prettier-ignore
    K.xs('sub', fu, 20, 37.2, { bev: 0.5 });
    for (let i = 0; i < 7; i++) K.xs('rub', fu.map(([x, y]) => [x * 1.07, 2.05 + (y - 2.05) * 1.07]), 21.6 + i * 2, 22.7 + i * 2, { bev: 0.18 }); // prettier-ignore
    for (const x of [-1.9, 1.9]) K.bx('steel', 9, 20.4, 2.4, 3.1, 0.3, { x, bev: 0.05 }); // tringles
    K.in('mag'); // cartouche tenue pendant la recharge
    K.la('acc', [[-1.4, 0.9], [3.6, 0.9], [3.8, 0.6], [3.8, 0]], 0, { n: 16 });
    K.la('gold', [[-2.6, 0], [-2.6, 1], [-2.3, 1], [-2.3, 0.94], [-1.3, 0.94]], 0, { n: 16 });
    return { muzzle: -0.63, fore: -0.285, fy: -0.007, my: 0.059, mag0: [-0.02, -0.07], port: [0.026, 0.05, -0.045], course: 0.075 };
  },
  sniper(K) {
    // châssis long, évidé sous le canon
    K.ex('skin', [[-8.4, 0.8], [-8.4, 4.1], [19, 4.4], [41.6, 3.8], [44, 2.6], [43.4, 1], [40, 0], [20, -1.4], [12, -2], [8.4, -2], [5.4, -0.4], [-4, -0.2]], 4.3, { holes: [21, 27, 33].map((f) => [[f, 0.4], [f + 3.6, 0.7], [f + 4.4, 2.8], [f + 0.8, 2.7]]), bev: 0.75 }); // prettier-ignore
    for (const s of [-1, 1]) K.ex('sub', [[6, 1.4], [18, 1.6], [18.6, 3.2], [6.6, 3]], 0.16, { x: s * 2.16, bev: 0.05 }); // prettier-ignore
    K.bx('acc', 40.4, 42.2, 1.4, 3, 4.36, { bev: 0.05 });
    // boîtier rond, fenêtre à droite : la culasse coulisse dedans
    K.la('steel', [[-9, 0], [-9, 1.7], [-8.6, 1.95], [0.8, 1.95], [0.8, 1.2]], 5.3);
    K.la('steel', [[10.4, 1.2], [10.4, 1.95], [16.8, 1.95], [17.2, 1.7], [17.2, 1.2]], 5.3);
    K.xs('steel', [[-1.9, 4.2], [-0.4, 3.6], [0.4, 3.6], [0.4, 4], [-1.2, 5], [-1, 6.4], [0.3, 7], [0.2, 7.25], [-1.2, 6.8], [-1.95, 5.6]], 0.6, 10.6, { bev: 0.03 }); // prettier-ignore
    K.la('dark', [[0.6, 0.9], [10.6, 0.9]], 5.3);
    grip(K, 'sub');
    guard(K, 0.8, 5.6);
    K.vis(-5.8, 2, 2.16, 0.45);
    K.vis(13, 0.4, 2.16, 0.45);
    // canon cannelé, frein de bouche à deux chambres
    K.la('dark', [[17, 1.4], [40, 1.25], [89, 0.95]], 5.2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      K.bx('steel', 45, 82, 5.2 + Math.sin(a) * 1.04 - 0.08, 5.2 + Math.sin(a) * 1.04 + 0.08, 0.18, { x: Math.cos(a) * 1.04, bev: 0.02 });
    }
    K.la('sub', [[88, 1], [88.6, 1.6], [90.6, 1.6], [91, 1.2], [91.3, 1.2]], 5.2);
    K.ex('sub', [[91, 3.5], [92.6, 3.3], [93.4, 7.1], [91.4, 6.9]], 3.9, { bev: 0.4 }); // prettier-ignore
    K.ex('sub', [[94.4, 3.4], [96, 3.3], [96.9, 7.1], [94.9, 7]], 3.9, { bev: 0.4 }); // prettier-ignore
    K.la('sub', [[90, 1.05], [98.4, 1.05], [99, 1.3], [99, 0.6], [97, 0.55], [97, 0]], 5.2);
    K.la('dark', [[97.1, 0.6], [97, 0]], 5.2);
    // lunette : tube, bagues, tourelles crantées, verres
    rail(K, -6, 20, 7.1, 2);
    for (const f of [1.2, 13.6]) {
      K.ex('dark', [[f, 7.5], [f + 2.6, 7.5], [f + 2.6, 13], [f, 13]], 3.6, { bev: 0.6 }); // prettier-ignore
      for (const s of [-1, 1]) K.pin('steel', 0.35, f + 1.3, 9, 0.2, { x: s * 1.85 });
    }
    K.la('sub', [[-8, 1.75], [-8.2, 2.05], [-7.8, 2.2], [-4, 2.1], [-2, 1.6], [18.6, 1.6], [22.4, 2.55], [23, 2.65], [30, 2.65], [30.4, 2.5], [30.2, 2.25]], 11.2, { n: 26 }); // prettier-ignore
    K.la('rub', [[-6.8, 2.22], [-6.6, 2.36], [-4.4, 2.32], [-4.2, 2.1]], 11.2, { n: 26 });
    K.la('skin', [[26, 2.66], [26.2, 2.78], [28.8, 2.78], [29, 2.66]], 11.2, { n: 26 });
    K.cy('lens', 2.25, 30, 30.1, 11.2);
    K.cy('lens', 1.72, -8.06, -8, 11.2);
    K.pin('dark', 1.15, 8.6, 13.3, 1.9, { up: true });
    K.pin('dark', 1.05, 8.6, 11.2, 1.9, { x: 2.1 });
    K.pin('acc', 1.2, 8.6, 13.9, 0.35, { up: true });
    for (let i = 0; i < 10; i++) K.bx('steel', 8.6 + Math.cos(i * 0.628) * 1.12 - 0.07, 8.6 + Math.cos(i * 0.628) * 1.12 + 0.07, 12.9, 13.6, 0.14, { x: Math.sin(i * 0.628) * 1.12, bev: 0.02 }); // prettier-ignore
    // crosse percée, appui-joue réglable, talon
    K.ex('skin', [[-8, 4.9], [-8, 0.6], [-14, 0.2], [-20, -2.6], [-28, -5.8], [-30.4, -6], [-30.4, 6.6], [-27.6, 7.2], [-14.6, 7.2], [-12, 5]], 3.6, { holes: [[[-15, 4.4], [-26, 4.4], [-26, -1.8], [-16.4, 1.8]]], bev: 0.75 }); // prettier-ignore
    for (const f of [-17, -23]) K.pin('steel', 0.45, f, 7.4, 1.6, { up: true });
    K.ex('sub', [[-25.8, 7.4], [-14.6, 7.4], [-15.6, 9.2], [-25, 9.2]], 3.4, { bev: 0.8 }); // prettier-ignore
    K.ex('rub', [[-30.2, -6.4], [-32.2, -6], [-32.7, 0.6], [-32.4, 6.3], [-30.2, 7.1]], 4, { bev: 0.6 }); // prettier-ignore
    for (let y = -5; y < 6; y += 1.5) K.bx('dark', -32.7, -32.2, y, y + 0.5, 3.4, { bev: 0.05 });
    // bipied replié
    K.ex('dark', [[40.6, 0.6], [43.4, 0.9], [43, -1.1], [41, -1.1]], 3, { bev: 0.3 }); // prettier-ignore
    for (const x of [-1.75, 1.75]) {
      K.la('dark', [[23.6, 0.45], [34, 0.45], [34.2, 0.62], [42, 0.62]], -0.9, { x, n: 12 });
      K.ball('rub', 0.8, 23.8, -0.9, x);
    }
    detente(K, 3.9, 0.2, 'acc');
    K.in('bolt'); // origine : l'axe du boîtier
    K.la('steel', [[-13.5, 0], [-13.5, 0.75], [-12.6, 1.1], [-9, 1.1], [-8.8, 0.95], [6.2, 0.95], [6.4, 0]], 0);
    for (let i = 0; i < 3; i++) K.pin('dark', 0.16, -1 + i * 2.2, 0.55, 1.7);
    K.ex('steel', [[-8.6, -0.5], [-7, -0.5], [-7, 0.5], [-8.6, 0.5]], 3.4, { x: 1.7, bev: 0.2 }); // prettier-ignore
    K.la('steel', [[-8.3, 0.42], [-7.3, 0.42]], 0, { x: 3.6, n: 10 });
    K.ball('sub', 1.15, -8, -0.3, 4.4);
    return { muzzle: -0.99, fore: -0.3, fy: -0.004, my: 0.052, bolt0: [0.053, 0], port: [0.026, 0.056, -0.05] };
  },
  /* M40A3 : le fusil des tireurs des Marines, dessiné d'après l'arme réelle. Crosse d'une pièce, canon lourd lisse, viseur ACOG court.
     L'axe du canon et la boule du levier sont au même endroit que sur l'autre modèle : les gestes de la main servent aux deux. */
  sniper2(K) {
    // crosse : fût large et plat dessous, poignée bien marquée, busc bas pour laisser reculer la culasse
    K.ex('skin', [[-9.4, 4.2], [18, 4.5], [47, 4.1], [49.4, 3.2], [49.8, 1.6], [48.4, 0.2], [44, -0.6], [20, -1.7], [16.6, -2.1], [6.6, -2.1], [5.6, -0.6], [2.4, 0.1], [2, -1.6], [1.1, -3.6], [0.9, -5], [-0.2, -6.6], [-0.6, -8.6], [-1.7, -11.2], [-3, -11.9], [-6.2, -11.2], [-6.7, -10], [-6.1, -7.6], [-5.2, -4.8], [-5.8, -2.8], [-7.4, -1.7], [-10.4, -1.5], [-16, -2.3], [-23, -4.2], [-28.6, -5.9], [-30.4, -6], [-30.8, 5.4], [-29.4, 5.8], [-20, 4.5], [-14, 3.8]], 4.5, { bev: 1.15 }); // prettier-ignore
    // évidement au-dessus du canon, puits de la boîte de culasse
    K.xs('dark', [[-1.75, 4.3], [1.75, 4.3], [1.75, 4.75], [-1.75, 4.75]], 17, 48.6, { bev: 0.06 });
    // grenure moulée dans la crosse : poignée et fût, même teinte
    K.ex('skin', [[0.2, -2.8], [-3.2, -2.6], [-3.8, -4.6], [-5.4, -8.8], [-5.6, -10], [-2.5, -10.6], [-1.4, -8], [-0.5, -5.4]], 4.66, { bev: 0.12 }); // prettier-ignore
    for (let i = 0; i < 7; i++) K.ex('sub', [[-0.1 - i * 0.42, -3.5 - i], [-3.3 - i * 0.36, -3.2 - i], [-3.3 - i * 0.36, -3.34 - i], [-0.1 - i * 0.42, -3.64 - i]], 4.72, { bev: 0.02 }); // prettier-ignore
    for (const s of [-1, 1]) {
      K.ex('skin', [[23, 0.2], [41, 0.7], [41.5, 2.5], [23.5, 2.3]], 0.16, { x: s * 2.26, bev: 0.06 }); // prettier-ignore
      for (let i = 0; i < 12; i++) K.ex('sub', [[23.8 + i * 1.45, 0.45 + i * 0.03], [23.95 + i * 1.45, 0.45 + i * 0.03], [24.3 + i * 1.45, 2.15 + i * 0.03], [24.15 + i * 1.45, 2.15 + i * 0.03]], 0.05, { x: s * 2.36, bev: 0.01 }); // prettier-ignore
      K.pin('steel', 0.62, -26, -2.6, 0.2, { x: s * 2.22 }); // attache de bretelle encastrée
      K.pin('dark', 0.34, -26, -2.6, 0.26, { x: s * 2.24 });
      K.vis(9.6, 1.4, 2.24, 0.42);
    }
    // appui-joue réglable en selle, sangle et molette
    K.ex('sub', [[-29.4, 3], [-20, 2.4], [-19.2, 5.4], [-20.4, 7], [-22.4, 7.6], [-27.8, 7.9], [-29.6, 7]], 4.9, { bev: 1.25 }); // prettier-ignore
    K.pin('dark', 0.85, -24.6, 4, 5.3);
    K.pin('steel', 0.4, -24.6, 4, 5.5);
    // cales et plaque de couche
    for (const f of [-31.3, -32]) K.ex('dark', [[f, -5.9], [f + 0.5, -5.9], [f + 0.5, 5.5], [f, 5.5]], 4.3, { bev: 0.12 }); // prettier-ignore
    K.ex('rub', [[-32, -6.2], [-34, -5.7], [-34.5, -0.6], [-34.1, 5.2], [-32, 5.9]], 4.5, { bev: 0.7 }); // prettier-ignore
    for (let y = -4.6; y < 5; y += 1.5) K.bx('dark', -34.5, -34, y, y + 0.5, 3.6, { bev: 0.05 });
    // pontet et plancher de magasin en acier
    guard(K, 0.8, 5.6);
    K.ex('dark', [[5.4, -1.7], [17.2, -1.7], [17.6, -2.3], [16.8, -2.75], [6.2, -2.75], [5.4, -2.3]], 2.5, { bev: 0.18 }); // prettier-ignore
    K.pin('steel', 0.42, 16.4, -2.75, 0.2, { up: true });
    K.pin('steel', 0.42, 6.4, -2.78, 0.2, { up: true });
    // boîtier rond, fenêtre à droite : la culasse coulisse dedans
    K.la('dark', [[-9, 0], [-9, 1.7], [-8.6, 1.95], [0.8, 1.95], [0.8, 1.2]], 5.3);
    K.la('dark', [[10.4, 1.2], [10.4, 1.95], [16.8, 1.95], [17.2, 1.7], [17.2, 1.2]], 5.3);
    K.xs('dark', [[-1.9, 4.2], [-0.4, 3.6], [0.4, 3.6], [0.4, 4], [-1.2, 5], [-1, 6.4], [0.3, 7], [0.2, 7.25], [-1.2, 6.8], [-1.95, 5.6]], 0.6, 10.6, { bev: 0.03 }); // prettier-ignore
    K.la('steel', [[0.6, 0.9], [10.6, 0.9]], 5.3);
    K.ex('dark', [[17, 4], [18.1, 4], [18.1, 7.1], [17, 7.1]], 3.4, { bev: 0.3 }); // talon de recul
    K.ex('steel', [[-7.6, 5.4], [-5.6, 5.8], [-5.4, 6.6], [-7.2, 6.6]], 0.4, { x: 2, bev: 0.08 }); // sûreté
    // canon lourd sans frein : épaulement, léger cône, bouche en retrait
    K.la('dark', [[17.8, 1.65], [24, 1.62], [30, 1.42], [83.4, 1.14], [84, 1.02], [84, 0.62], [83.5, 0.5], [83.4, 0]], 5.2, { n: 26 });
    K.la('steel', [[83.95, 0.64], [83.6, 0.46]], 5.2);
    // rail, puis ACOG : corps à prisme, tulipe à l'avant, œilleton court, tourelles à capuchon
    rail(K, -6, 18, 7.1, 2);
    K.ex('dark', [[-2, 7.7], [8.6, 7.7], [8.2, 8.7], [6.8, 9.6], [-0.4, 9.6], [-1.6, 8.7]], 2.7, { holes: [[[1.4, 8.3], [5.2, 8.3], [4.7, 9.1], [1.9, 9.1]]], bev: 0.18 }); // prettier-ignore
    for (const f of [0, 6.6]) {
      K.pin('steel', 0.72, f, 7.95, 0.7, { x: -1.75 });
      K.pin('dark', 0.42, f, 7.95, 0.9, { x: -1.8 });
    }
    K.ex('sub', [[-1.4, 9.6], [6.4, 9.3], [8.2, 9.7], [9.4, 10.1], [9.4, 12.4], [7.6, 13], [5.4, 13.3], [-0.8, 13.3], [-1.8, 12.7], [-1.8, 10.2]], 3.7, { bev: 0.75 }); // prettier-ignore
    K.la('sub', [[-5.2, 1.7], [-5.4, 1.95], [-5, 2.12], [-2.4, 2.05], [-1.4, 1.85]], 11.3, { n: 26 });
    K.la('rub', [[-5.1, 2.1], [-5, 2.24], [-3.6, 2.2], [-3.4, 2.05]], 11.3, { n: 26 });
    K.la('sub', [[8.4, 1.5], [9.6, 1.62], [12.2, 2.35], [12.6, 2.5], [15, 2.5], [15.3, 2.36], [15.1, 2.1]], 11.3, { n: 26 });
    K.la('dark', [[13.2, 2.52], [13.3, 2.6], [14, 2.6], [14.1, 2.52]], 11.3, { n: 26 });
    K.cy('lens', 2.12, 14.5, 14.6, 11.3);
    K.cy('lens', 1.66, -5.06, -5, 11.3);
    // fibre rouge sur le dessus, tenue entre deux joues
    K.bx('acc', 3.2, 11.8, 13.2, 13.72, 0.5, { bev: 0.16 });
    for (const x of [-0.5, 0.5]) K.ex('dark', [[3, 12.9], [11.6, 12.4], [11.6, 13.4], [10.8, 13.75], [3.6, 13.85], [3, 13.6]], 0.34, { x, bev: 0.08 }); // prettier-ignore
    K.pin('dark', 0.98, 1, 13.7, 1, { up: true });
    K.pin('steel', 0.3, 1, 14.24, 0.1, { up: true });
    K.pin('dark', 0.98, 1.4, 11.2, 1, { x: 2.2 });
    K.pin('steel', 0.3, 1.4, 11.2, 0.1, { x: 2.74 });
    // bipied replié vers l'avant : embase, deux jambes à ressort, patins
    K.ex('dark', [[42, -0.4], [47.4, 0], [47.4, -1.5], [46, -2.3], [42.4, -2.3]], 3, { bev: 0.3 }); // prettier-ignore
    for (const x of [-1.9, 1.9]) {
      K.la('dark', [[44.6, 0.62], [56, 0.62], [56.2, 0.8], [57.4, 0.8], [57.6, 0.44], [65, 0.44]], -1.8, { x, n: 14 });
      for (let i = 0; i < 6; i++) K.la('steel', [[46.4 + i * 1.3, 0.62], [46.7 + i * 1.3, 0.72], [47 + i * 1.3, 0.62]], -1.8, { x, n: 12 }); // ressort
      K.la('rub', [[64.6, 0.5], [65, 0.85], [66.8, 0.85], [67.2, 0.5], [67.2, 0]], -1.8, { x, n: 14 });
    }
    detente(K, 3.9, 0.2);
    K.in('bolt'); // origine : l'axe du boîtier
    K.la('steel', [[-11.6, 0], [-11.6, 0.6], [-10.9, 1], [-9, 1.1], [-8.8, 0.95], [6.2, 0.95], [6.4, 0]], 0);
    for (let i = 0; i < 3; i++) K.pin('dark', 0.16, -1 + i * 2.2, 0.55, 1.7);
    K.ex('steel', [[-8.6, -0.5], [-7, -0.5], [-7, 0.5], [-8.6, 0.5]], 3, { x: 1.5, bev: 0.2 }); // prettier-ignore
    K.ex('steel', [[-8.4, -0.55], [-7.4, -0.45], [-7.4, 0.45], [-8.4, 0.35]], 1.6, { x: 3.4, bev: 0.25 }); // prettier-ignore
    K.ball('dark', 1.12, -8, -0.3, 4.4);
    return { muzzle: -0.84, fore: -0.3, fy: -0.007, my: 0.052, bolt0: [0.053, 0], port: [0.026, 0.056, -0.05] };
  },
};
const formeDe = (id, fin, mod) => {
  const c = cleDe(id, fin, mod);
  if (!shapes.has(c)) {
    const K = builder(),
      [base, plus] = c.split('+'),
      info = c.includes(':') ? varie(c.split(':')[1], id, MAKE[id], K) : (c.endsWith('*') ? MODELES[id] : MAKE[base] || REELLES[base])(K);
    if (plus) PLUS[plus](K, id, info);
    shapes.set(c, { geo: K.done(), info });
  }
  return shapes.get(c);
};
/* La peinture d'une finition jamais vue se prépare à part (prepare.js) ; en attendant, l'arme garde celle d'avant,
   ou la peinture de base si son modèle change aussi. */
const lot = (id, fin, mod) => 'arme' + cleDe(id, fin, mod) + ':' + (fin || 0);
export function prepareArme(id, fin = 0, mod = 0, fini) {
  prepare(lot(id, fin, mod), () => {
    const { geo } = formeDe(id, fin, mod),
      M = finishMats(id, fin, false, mod),
      o = new THREE.Group();
    for (const n in geo) for (const s in geo[n]) o.add(new THREE.Mesh(geo[n][s], M[s]));
    o.userData.textures = M.images?.();
    return o;
  }, fini); // prettier-ignore
}
function peint(g, id, fin, mod) {
  const u = g.userData,
    k = lot(id, fin, mod),
    met = () => {
      const M = finishMats(id, fin, false, mod);
      u.attend = null;
      g.traverse((o) => o.isMesh && o.userData.slot && (o.material = M[o.userData.slot]));
    };
  if (prete(k)) return met();
  u.attend = k;
  prepareArme(id, fin, mod, () => g.userData === u && u.attend === k && met());
  presse(k);
}
function remplit(g, id, fin, petit, mod) {
  const c = cleDe(id, fin, mod),
    { geo, info } = formeDe(id, fin, mod),
    dabord = petit || prete(lot(id, fin, mod)),
    M = dabord ? finishMats(id, fin, petit, mod) : finishMats(id, 0),
    u = Object.assign(g.userData, info, { id, mod, vifF: null, fin, cle: c, libere: M.libere, boite: boite(c) });
  for (const n in geo) {
    const p = n === 'fixe' ? g : new THREE.Group();
    for (const s in geo[n]) {
      const m = new THREE.Mesh(geo[n][s], M[s]);
      m.castShadow = s !== 'oeil' && s !== 'verre';
      m.userData = { keep: true, slot: s }; // géométrie et matière partagées : jamais libérées avec un personnage
      p.add(m);
    }
    if (p !== g) {
      g.add(p);
      u[n] = p;
    }
  }
  if (u.mag) u.mag.position.set(0, ...u.mag0);
  if (u.bolt) u.bolt.position.set(0, ...u.bolt0);
  if (u.mag2) u.mag2.visible = false;
  if (id === 'pompe') u.mag.visible = false; // la cartouche n'apparaît que dans la main, pendant la recharge
  repos(g);
  if (FINISH[fin]?.secret) couronne(g, true);
  if (!dabord) peint(g, id, fin, mod);
  return g;
}
/* Finitions qui suivent les éliminations de la partie : chaque arme a sa copie de la matière, pour chauffer ou se remplir seule.
   Les images et le programme restent partagés. but : de 0 à 1 ; choc : un tir, qui réchauffe un instant. */
export function vive(g, but, choc, dt) {
  const u = g.userData;
  if (!FINISH[u.fin]?.vif || u.attend) return;
  if (u.vifF !== u.fin) {
    const M = finishMats(u.id, u.fin, false, u.mod),
      [skin, sub] = M.vivant();
    u.vifF = u.fin;
    u.vifM = [skin, sub].filter(Boolean);
    u.vifK = but;
    u.vifC = 0;
    for (const q of u.vifM) q.userData.keep = true;
    g.traverse((o) => o.isMesh && (o.material === M.skin ? (o.material = skin) : sub && o.material === M.sub && (o.material = sub)));
  }
  u.vifK += (but - u.vifK) * (1 - Math.exp(-1.6 * dt));
  u.vifC = Math.min(1, Math.max(0, u.vifC - dt * 0.7) + (choc ? 0.12 : 0));
  for (const q of u.vifM) q.userData.uV.value = Math.min(1, u.vifK + 0.16 * u.vifC);
}
export { modDe };
// mod : numéro du modèle choisi, 0 pour celui d'origine
export const makeGun = (id, fin = 0, petit = false, mod = 0) => remplit(new THREE.Group(), id, fin, petit, mod);
// change la finition sans reconstruire l'arme, sauf si la finition a son propre modèle
export function paintGun(g, id, fin, mod = 0) {
  const u = g.userData;
  if (u.fin === fin && u.cle === cleDe(id, fin, mod)) return;
  if (u.cle !== cleDe(id, fin, mod)) {
    // les effets montés sur l'arme (chargeurs copiés, ornements) appartiennent à l'ancien modèle
    u.lg?.userData.grains.dispose();
    u.orn?.userData.libre();
    u.ast?.userData.libre();
    g.clear();
    g.userData = {};
    return void remplit(g, id, fin, false, mod);
  }
  u.fin = fin;
  u.vifF = null;
  if (FINISH[fin]?.secret) couronne(g, true);
  else if (u.cor) compagnon(g, false);
  peint(g, id, fin, mod);
}
