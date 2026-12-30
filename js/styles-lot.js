/* Les trois légendaires du lot de décembre 2026 : Forge (toutes les armes), Ruche (Benelli M4), Encre vivante (M40A3).
   Même contrat que styles.js, qui fournit les outils : geste de recharge, effets, ornements, élimination.
   Rien ne flotte à gauche à hauteur de mire, tout s'efface en visant. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const PI2 = Math.PI * 2,
  memo = (f) => { let v; return () => (v ||= f()); }; // prettier-ignore

// étincelle : un grain allongé, pointu aux deux bouts, axe z
const braise = memo(() => new THREE.OctahedronGeometry(1, 0));
const matBraise = memo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
// abeille : la tête vers -z, une couleur par sommet
const abeille = memo(() => {
  const teint = (g, c) => {
    g = g.index ? g.toNonIndexed() : g;
    const p = g.attributes.position, L = new Float32Array(p.count * 3), k = new THREE.Color(); // prettier-ignore
    for (let i = 0; i < p.count; i++) { k.set(typeof c === 'string' ? c : c(p.getZ(i))); k.toArray(L, i * 3); } // prettier-ignore
    g.setAttribute('color', new THREE.BufferAttribute(L, 3));
    g.deleteAttribute('uv');
    return g;
  };
  const boule = (rx, ry, rz, x, y, z, c, n = 10) => teint(new THREE.SphereGeometry(1, n, 14).rotateX(Math.PI / 2).scale(rx, ry, rz).translate(x, y, z), c);
  return mergeGeometries([
    boule(0.42, 0.4, 0.72, 0, 0, 0.35, (z) => (Math.floor((z + 2) * 4.4) % 2 ? '#1a1108' : '#ffb81f')),
    boule(0.36, 0.36, 0.36, 0, 0.04, -0.42, '#e8951a'),
    boule(0.27, 0.27, 0.24, 0, 0, -0.84, '#1a1108'),
    ...[-1, 1].map((s) => teint(new THREE.SphereGeometry(1, 8, 6).scale(0.62, 0.03, 0.3).rotateY(s * 0.5).rotateZ(s * 0.45).translate(s * 0.62, 0.5, -0.12), '#eaf6ff')),
  ]);
});
const matAbeille = memo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, emissive: '#5a3208', emissiveIntensity: 0.35 }));
const goutte = memo(() => new THREE.SphereGeometry(1, 14, 10));
const matEncre = memo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.08, metalness: 0.15 }));
export const FORMES_LOT = { braise, matBraise, abeille, matAbeille, goutte, matEncre };

const FEU = ['#fff3c0', '#ffc24a', '#ff8a1e', '#ff5a12', '#ff3208'];
export const stylesLot = ({ V, cl, sm, part, sort, h1, rien, mets, corps, base, papier, vorace }) => {
  const T3 = [0.42, 0.58, 0.74], bouche = V(0, 0, -0.11), tube = V(0, -0.045, -0.22); // prettier-ignore
  // une gerbe : le grain i part de o, monte, retombe ; q de 0 à 1
  const gerbe = (I, i, o, q, R, s, vers = 1) => {
    const a = h1(i * 3.1) * PI2, e = sort(q), r = R * (0.35 + 0.8 * h1(i * 5.3)); // prettier-ignore
    mets(I, i, V(Math.cos(a) * r * e, R * vers * e * (0.3 + 0.9 * h1(i * 7.7)) - 0.3 * q * q, Math.sin(a) * r * e).add(o), [s * (1 - q), s * (1 - q), s * 3.2 * (1 - q)], q * 3 + a, a, 0);
  };
  // trois cartouches qui arrivent l'une après l'autre au-dessus de la trappe, arme retournée
  const cartouches = (C, u, place) => C.forEach((c, i) => {
    const t1 = T3[i], ne = sort(part(u, 0.16 + i * 0.05, 0.32 + i * 0.05)), k = sm(part(u, t1 - 0.12, t1 - 0.02)), q = sm(part(u, t1 - 0.02, t1 + 0.05)); // prettier-ignore
    c.visible = ne > 0.05 && q < 1;
    place(c.position, i, ne);
    c.position.lerp(bouche, k).lerp(tube, q);
    c.rotation.set((1 - ne) * 3, (1 - k) * 0.4 * (i - 1), 0);
    c.scale.setScalar(ne);
  });
  const S = {
    // ==================== Forge : l'acier rougit, le marteau tombe ====================
    forge: {
      id: 11,
      n: 40,
      forme: braise,
      matiere: matBraise,
      teinte: (i) => FEU[i % 5],
      trace: { c: ['#ff7a1e', '#ffc24a'], eclat: ['#ffb03a', '#ff4a10'], feu: ['#fff3c8', '#ff8a24', '#ff4a10'] },
      dose: [0.5, 0.8],
      sons: { mag: [['out', 0.05], ['vol', 0.2], ['in', 0.585], ['fin', 0.74]], pompe: [['vol', 0.06], ['in', 0.42], ['in', 0.58], ['in', 0.74]] },
      insp: [['vol', 0.13], ['in', 0.33], ['in', 0.45, 0.9], ['fin', 0.645]],
      /* L'ancien chargeur fond et tombe en braises ; le neuf sort du feu dans la main, et la paume l'enfonce comme un coup de marteau. */
      geste(m, u, vide, o, d) {
        const r = papier.geste(m, u, vide, o, d);
        if (d.pump) return r;
        const k = 1 - sm(part(u, 0.38, 0.5));
        if (r.mr) r.mr = [0, 0, -0.5 * k];
        if (r.mag && r.mr) { const { maison, M0 } = base(d), B = V(...d.magB); r.mag = r.p.clone().sub(M0).add(maison).add(B).sub(B.clone().applyEuler(new THREE.Euler(...r.mr))); } // prettier-ignore
        r.choc = 0.6 * o.bosse(u, 0.03, 0.12) + 1.7 * o.bosse(u, 0.56, 0.7) + 0.5 * o.bosse(u, 0.66, 0.76);
        return r;
      },
      effets({ I, C, u, v, insp, nage, d, rl, n }) {
        if (u < 0) {
          const o = V(...(d.port || [0.03, 0.05, -0.05])), k = part(v, 0.38, 1); // prettier-ignore
          for (let i = 0; i < n; i++) {
            if (insp >= 0) {
              // deux coups de paume, deux gerbes ; des braises tournent entre-temps
              const c = i % 2 ? 0.33 : 0.45, q = part(insp, c, c + 0.17); // prettier-ignore
              if (i < 26 && q > 0 && q < 1) gerbe(I, i, V(-0.03, 0.03, -0.12), q, 0.24, 0.0045);
              else if (i >= 26 && nage > 0.02) { const a = h1(i) * PI2 + insp * (5 + 3 * h1(i * 2)), r = 0.13 + 0.07 * h1(i * 3); mets(I, i, V(Math.cos(a) * r, 0.02 + Math.sin(a) * r, 0.1 - 0.45 * h1(i * 5)), 0.0042 * nage * (0.6 + 0.6 * h1(i * 7)), a, a); } // prettier-ignore
              else rien(I, i);
            } else if (k > 0 && k < 1) gerbe(I, i, o, cl(k * 1.2 - 0.2 * h1(i)), 0.15, 0.0042);
            else rien(I, i);
          }
          return;
        }
        if (d.pump) cartouches(C, u, (p, i, ne) => p.set(-0.05 - 0.035 * i, 0.075 + 0.03 * i - 0.2 * (1 - ne), -0.06 - 0.05 * i));
        const A = d.pump ? bouche : V(...d.magB).multiplyScalar(0.55).add(V(0, ...d.mag0)),
          M = !d.pump && rl?.mag ? V(...d.magB).multiplyScalar(0.55).applyEuler(new THREE.Euler(...(rl.mr || [0, 0, 0]))).add(rl.mag) : A; // prettier-ignore
        for (let i = 0; i < n; i++) {
          const f = d.pump ? part(u, T3[i % 3], T3[i % 3] + 0.15) : part(u, 0.585, 0.78), x = part(u, 0.045, 0.24 + 0.12 * h1(i)), y = part(u, 0.24 + 0.1 * h1(i * 5), 0.5); // prettier-ignore
          if (f > 0 && f < 1) gerbe(I, i, A, f, 0.17, 0.0048);
          else if (!d.pump && i % 2 && x > 0 && x < 1) mets(I, i, V((h1(i * 3) - 0.5) * 0.06, -0.55 * x * x - 0.05 * h1(i), (h1(i * 9) - 0.5) * 0.07).add(A), 0.007 * (1 - x), i, i);
          else if (!d.pump && !(i % 2) && y > 0 && y < 1) { const a = h1(i) * PI2 + y * 7, r = 0.05 + 0.06 * (1 - y); mets(I, i, V(Math.cos(a) * r, 0.1 * y + (h1(i * 4) - 0.5) * 0.12, Math.sin(a) * r).add(M), 0.0046 * Math.sin(Math.PI * y), a, a); } // prettier-ignore
          else if (d.pump && u < 0.42) { const q = part(u, 0.08 + 0.1 * h1(i), 0.36); if (q > 0 && q < 1) mets(I, i, V(-0.05 - 0.035 * (i % 3) + (h1(i) - 0.5) * 0.05, 0.02 + 0.12 * q, -0.06 - 0.05 * (i % 3)), 0.0042 * Math.sin(Math.PI * q), i, i); else rien(I, i); } // prettier-ignore
          else rien(I, i);
        }
      },
      duree: 5.4,
      // des braises se détachent de l'avant de l'arme et montent ; un tir en souffle davantage
      orne: {
        monte(D, { inst, u }) {
          D.I = inst(braise(), matBraise(), 30);
          for (let i = 0; i < 30; i++) D.I.setColorAt(i, new THREE.Color(FEU[(i * 2) % 5]));
          D.z = [u.muzzle || -0.4, u.my || 0.05];
        },
        vit(D, { k, t, dt, stade, choc, vise }) {
          D.s = Math.max(choc, (D.s || 0) - dt * 1.5);
          const [z, y] = D.z;
          for (let i = 0; i < 30; i++) {
            const q = (t * (0.35 + 0.3 * h1(i)) + h1(i * 7)) % 1, on = i < 8 + 6 * stade + 8 * D.s; // prettier-ignore
            if (!on) { rien(D.I, i); continue; } // prettier-ignore
            const s = 0.0032 * k * Math.sin(Math.PI * q) * (1 - vise) * (0.6 + 0.7 * h1(i * 3));
            mets(D.I, i, V((h1(i * 5) - 0.5) * 0.04 + 0.012 * Math.sin(t * 3 + i), y + 0.012 + 0.055 * q, z * (0.45 + 0.5 * h1(i * 9)) + 0.05 * q), [s, s, s * 1.8], i + t * 2, i);
          }
        },
      },
      /* Il chauffe à blanc, puis vole en éclats de métal en fusion qui roulent au sol et s'éteignent. */
      fin: {
        tf: [0.62, 2.6],
        corps: corps('forge', { color: '#1a1a1d', roughness: 0.6, metalness: 0.5 }, `float a = bz3(vL * 14.0), b = bz3(vL * 34.0 + 5.0), h = clamp(fK * 1.7 - 0.35 + (a - 0.5) * 0.6, 0.0, 1.0), fi = 1.0 - smoothstep(0.0, 0.06, abs(a - 0.5));
        float c = clamp(h + fi * fK * 0.7, 0.0, 1.0); vec3 r = c < 0.5 ? vec3(1.3 * c, 0.1 * c, 0.0) : mix(vec3(0.7, 0.05, 0.0), vec3(1.3, 0.75, 0.28), (c - 0.5) * 2.0); lE = r * (0.35 + 0.65 * b) * (0.6 + 1.1 * c);`),
        grain: braise,
        matiere: matBraise,
        teinte: (i) => FEU[i % 5],
        avant(f, t, c, t1) {
          for (let i = 0; i < f.n; i++) {
            const q = ((t * 2.2 + h1(i)) % 1), a = h1(i * 3) * PI2, p = part(t, 0.1, t1); // prettier-ignore
            mets(f.I, i, V(c.x + Math.cos(a) * (0.2 + 0.25 * q), c.y - 0.6 + 1.1 * h1(i * 7) + 0.4 * q, c.z + Math.sin(a) * (0.2 + 0.25 * q)), 0.016 * p * Math.sin(Math.PI * q), i, a);
          }
        },
        apres(f, q, c0, reste) {
          for (let i = 0; i < f.n; i++) {
            const g = f.L[i], v0 = 2.2 + 2.4 * h1(i * 3), au = V(g.p.x + g.v.x * 0.9 * (1 - Math.exp(-1.7 * q)), g.p.y + v0 * q - 5.2 * q * q, g.p.z + g.v.z * 0.9 * (1 - Math.exp(-1.7 * q))), sol = au.y < g.y + 0.02; // prettier-ignore
            if (sol) au.y = g.y + 0.02;
            const s = 0.034 * g.s * reste * (sol ? 0.75 : 1);
            mets(f.I, i, au, [s, s, s * (sol ? 1 : 2.4)], sol ? g.a : g.a + g.w * q, g.a, 0);
          }
        },
      },
    },
    // ==================== Ruche : l'essaim travaille ====================
    ruche: {
      id: 12,
      n: 30,
      forme: abeille,
      matiere: matAbeille,
      trace: { c: ['#ffc12e', '#ffe9a0'], eclat: ['#ffc12e', '#ff9410'], feu: ['#fff4c8', '#ffbb2a', '#ff9410'] },
      dose: [0.5, 0.8],
      sons: { pompe: [['vol', 0.05], ['in', 0.42], ['in', 0.58], ['in', 0.74]] },
      insp: [['vol', 0.14], ['vol', 0.34, 0.8], ['out', 0.5, 0.7], ['in', 0.645]],
      // l'arme se retourne ; trois escadrilles apportent chacune une cartouche à la trappe
      geste: vorace.geste,
      effets({ I, C, u, insp, nage, n }) {
        if (u < 0) {
          for (let i = 0; i < n; i++) {
            if (!(insp >= 0) || nage < 0.02) { rien(I, i); continue; } // prettier-ignore
            const w = i % 2 ? 1 : -1, a = h1(i) * PI2 + w * insp * (9 + 5 * h1(i * 2)), r = (0.13 + 0.1 * h1(i * 3)) * (0.5 + 0.5 * nage); // prettier-ignore
            mets(I, i, V(Math.cos(a) * r, 0.02 + Math.sin(a * 1.3 + i) * 0.11 + 0.004 * Math.sin(insp * 300 + i), 0.12 - 0.5 * h1(i * 5) + Math.sin(a) * 0.06), 0.0105 * nage, 0.2 * Math.sin(a * 2), -a + (w > 0 ? 0 : Math.PI), 0.3 * w);
          }
          return;
        }
        const place = (p, i, ne) => p.set(-0.1 - 0.05 * i, 0.09 + 0.045 * (i % 2) + 0.012 * Math.sin(u * 26 + i * 2), -0.02 - 0.075 * i).lerp(V(-0.3, -0.3, 0.05), 1 - ne);
        cartouches(C, u, place);
        for (let i = 0; i < n; i++) {
          const j = i % 3, c = C[j], k = (i / 3) | 0, t1 = T3[j], f = part(u, t1, t1 + 0.2), a = (k / 10) * PI2 + u * 9; // prettier-ignore
          if (u < t1 && c.scale.x > 0.05 && k < 7) mets(I, i, V(Math.cos(a) * 0.024, 0.012 + Math.sin(a) * 0.02 + 0.003 * Math.sin(u * 260 + i), (k / 7 - 0.5) * 0.07).add(c.position), 0.0095 * c.scale.x, 0, -1.1, 0.3 * Math.sin(u * 40 + i)); // prettier-ignore
          else if (f > 0 && f < 1) { const b = h1(i) * PI2; mets(I, i, V(Math.cos(b) * 0.24 * f, 0.02 + 0.16 * f * h1(i * 3) + 0.01 * Math.sin(f * 30 + i), Math.sin(b) * 0.24 * f).add(bouche), 0.0095 * (1 - f * f), 0, -b - 1.57, 0.3); } // prettier-ignore
          else rien(I, i);
        }
      },
      duree: 5.4,
      // quelques abeilles gardent l'arme, sous la ligne de mire ; un tir les disperse
      orne: {
        monte(D, { inst }) {
          D.I = inst(abeille(), matAbeille(), 9);
        },
        vit(D, { k, t, dt, stade, choc, vise, nage }) {
          D.s = Math.max(choc, (D.s || 0) - dt * 1.3);
          for (let i = 0; i < 9; i++) {
            if (i >= 3 + 2 * stade) { rien(D.I, i); continue; } // prettier-ignore
            const w = i % 2 ? 1 : -1, a = w * t * (1.5 + 0.7 * h1(i)) + i * 2.1, r = 0.055 + 0.02 * h1(i * 3) + 0.05 * D.s; // prettier-ignore
            mets(D.I, i, V(Math.cos(a) * r, -0.015 + 0.02 * Math.sin(a * 1.7 + i) + 0.002 * Math.sin(t * 60 + i), -0.12 - 0.26 * h1(i * 5) + Math.sin(a) * 0.07), 0.0078 * k * (1 - vise) * (1 - nage), 0, -a + (w > 0 ? 0 : Math.PI), 0.25 * w);
          }
        },
      },
      /* La cire le recouvre alvéole par alvéole, puis tout l'essaim s'envole. */
      fin: {
        tf: [0.66, 2.7],
        corps: corps('ruche', { color: '#7a4a10', roughness: 0.35 }, `vec2 p = vec2(vL.x + vL.z * 0.8, vL.y) * 17.0, s = vec2(1.0, 1.732), a = mod(p, s) - s * 0.5, b = mod(p - s * 0.5, s) - s * 0.5, g = dot(a, a) < dot(b, b) ? a : b; vec2 id = floor((p - g) * 2.0 + 0.5); float d = 0.5 - max(dot(abs(g), vec2(0.5, 0.866)), abs(g.x)), h = hz3(vec3(id, 3.0)), on = step(h, fK * 1.35), mu = 1.0 - smoothstep(0.05, 0.1, d);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(mix(vec3(0.07, 0.03, 0.005), vec3(0.95, 0.45, 0.03), on), vec3(0.95, 0.66, 0.2), mu), smoothstep(0.0, 0.25, fK)); lE = vec3(1.0, 0.48, 0.05) * on * (1.0 - mu) * (0.25 + 0.75 * fK) + vec3(1.0, 0.7, 0.2) * pow(bF, 3.0) * fK * 0.4;`),
        grain: abeille,
        matiere: matAbeille,
        avant(f, t, c, t1) {
          for (let i = 0; i < f.n; i++) {
            if (i > 23) { rien(f.I, i); continue; } // prettier-ignore
            const q = sort(part(t, 0.05 + i * 0.012, t1)), w = i % 2 ? 1 : -1, a = i * 2.4 + w * t * 7, r = 0.9 - 0.5 * q; // prettier-ignore
            mets(f.I, i, V(c.x + Math.cos(a) * r, c.y - 0.6 + (i / 24) * 1.3 + 0.04 * Math.sin(t * 30 + i), c.z + Math.sin(a) * r), 0.045 * q, 0, -a + (w > 0 ? 0 : Math.PI), 0.3 * w);
          }
        },
        apres(f, q, c0, reste) {
          for (let i = 0; i < f.n; i++) {
            const w = i % 2 ? 1 : -1, a = i * 2.4 + w * (3 + q * (2.6 + h1(i))), r = 0.35 + 1.5 * q * (0.5 + 0.7 * h1(i * 3)); // prettier-ignore
            mets(f.I, i, V(c0.x + Math.cos(a) * r, c0.y - 0.5 + (i / f.n) * 1.1 + 1.1 * q * (0.4 + 0.9 * h1(i * 5)) + 0.05 * Math.sin(q * 34 + i), c0.z + Math.sin(a) * r), 0.052 * reste * (0.8 + 0.4 * h1(i * 7)), 0.15, -a + (w > 0 ? -0.5 : Math.PI + 0.5), 0.35 * w);
          }
        },
      },
    },
    // ==================== Encre vivante ====================
    encre: {
      id: 13,
      n: 34,
      forme: goutte,
      matiere: matEncre,
      teinte: (i) => (i % 9 === 4 ? '#c9241f' : '#0b0b10'),
      trace: { c: ['#3a3a48', '#d63a30'], eclat: ['#15151c', '#c9241f'], feu: ['#f7eedb', '#55556a', '#c9241f'] },
      dose: [0.5, 0.8],
      sons: { mag: [['out', 0.1], ['in', 0.55]] },
      insp: [['vol', 0.15], ['vol', 0.3, 0.8], ['vol', 0.45, 0.7], ['fin', 0.65]],
      geste: null, // ce fusil ne recharge pas : tout est dans le verrou
      effets({ I, u, v, insp, nage, d, n }) {
        if (insp >= 0 && v < 0) {
          // le pinceau invisible : un ruban d'encre court autour de l'arme, plein puis délié
          for (let i = 0; i < n; i++) {
            const q = i / n, a = insp * 13 - q * 2.7, r = 0.15 + 0.03 * Math.sin(a * 2.3), w = Math.sin(Math.PI * q) ** 0.6 * nage; // prettier-ignore
            mets(I, i, V(Math.cos(a) * r, 0.02 + Math.sin(a) * r * 0.9, -0.14 + 0.2 * Math.sin(a * 0.5 + 1)), [0.0135 * w, 0.0105 * w, 0.0105 * w], 0, 0, a + Math.PI / 2);
          }
          return;
        }
        const o = V(...(d.port || [0.03, 0.05, -0.05])), k = part(v, 0.38, 1); // prettier-ignore
        for (let i = 0; i < n; i++) {
          const q = cl(k * 1.25 - h1(i * 3) * 0.25);
          if (v < 0 || q <= 0 || q >= 1) { rien(I, i); continue; } // prettier-ignore
          const e = sort(q), s = 0.0075 * (0.4 + h1(i * 13)) * Math.sin(Math.PI * Math.min(1, q + 0.1)); // prettier-ignore
          mets(I, i, V(0.02 + 0.16 * h1(i * 7) * e, 0.15 * e * h1(i * 5) - 0.2 * q * q, (h1(i * 11) - 0.4) * 0.2 * e).add(o), [s, s, s * (1 + 1.6 * (1 - q))], q * 3 + i, h1(i) * 6);
        }
      },
      duree: 5.4,
      // l'encre goutte sous le canon ; chaque stade ajoute des gouttes
      orne: {
        monte(D, { inst }) {
          D.I = inst(goutte(), matEncre(), 14);
          for (let i = 0; i < 14; i++) D.I.setColorAt(i, new THREE.Color(i % 7 === 3 ? '#c9241f' : '#0b0b10'));
        },
        vit(D, { k, t, stade, vise }) {
          for (let i = 0; i < 14; i++) {
            if (i >= 5 + 3 * stade) { rien(D.I, i); continue; } // prettier-ignore
            const q = (t * (0.3 + 0.15 * h1(i)) + h1(i * 7)) % 1, g = sm(q / 0.55), c = cl((q - 0.55) / 0.45), s = 0.0044 * k * g * (1 - c * c) * (1 - vise) * (0.7 + 0.6 * h1(i * 3)); // prettier-ignore
            mets(D.I, i, V((h1(i * 5) - 0.5) * 0.02, -0.022 - 0.006 * g - 0.2 * c * c, -0.1 - 0.24 * h1(i * 9)), [s, s * (1 + 0.9 * Math.sin(Math.PI * cl(q / 0.8))), s]);
          }
        },
      },
      /* L'encre le boit, il n'en reste qu'une éclaboussure qui retombe en taches. */
      fin: {
        tf: [0.55, 2.8],
        corps: corps('encre', { color: '#f1e8d3', roughness: 0.5 }, `float a = bz3(vL * 7.0) * 0.7 + bz3(vL * 26.0) * 0.3, m = 1.0 - smoothstep(fK * 1.25 - 0.03, fK * 1.25 + 0.02, a); diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.88, 0.82, 0.7), smoothstep(0.0, 0.2, fK)), vec3(0.006, 0.006, 0.01), m); lE = vec3(0.25, 0.28, 0.42) * m * pow(bF, 3.0) + vec3(0.8, 0.03, 0.02) * (1.0 - smoothstep(0.0, 0.03, abs(a - fK * 1.25 - 0.03))) * fK * 0.6;`),
        grain: goutte,
        matiere: matEncre,
        teinte: (i) => (i % 11 === 5 ? '#c9241f' : '#0b0b10'),
        avant(f) {
          for (let i = 0; i < f.n; i++) rien(f.I, i);
        },
        apres(f, q, c0, reste) {
          for (let i = 0; i < f.n; i++) {
            const g = f.L[i], x = g.p.x + g.v.x * 0.75 * (1 - Math.exp(-2 * q)), z = g.p.z + g.v.z * 0.75 * (1 - Math.exp(-2 * q)), y = g.p.y + (0.8 + 1.8 * h1(i)) * q - 4.9 * q * q, R = 0.06 * g.s; // prettier-ignore
            if (y > g.y + 0.02) { g.tq = q; mets(f.I, i, V(x, y, z), [R * 0.8, R * 0.8, R * 1.3], g.a + q * 5, g.a); } // prettier-ignore
            else { const e = sort((q - (g.tq || 0)) * 5); mets(f.I, i, V(x, g.y + 0.006 + i * 0.0003, z), [R * (0.9 + 2 * e) * reste, 0.006 * reste, R * (0.9 + 1.5 * e) * reste], 0, g.a); } // prettier-ignore
          }
        },
      },
    },
  };
  return S;
};
