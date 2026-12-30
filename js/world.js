// Décor : boîtes fusionnées par matière, quadrillage au mètre, panneaux, ciel, cibles.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ANG0, AO, ARENE, B, BARS0, COL, DECO, ECRAN, FACADES, PORTES, RUE } from './level.js';
import { CIEL_DA, GEL_DA, U as DAU, fenetresNuit } from './da.js';
import { BULLE } from './bulle.js';
// ---- Frutiger Aero ----
// carreaux de verre laqué : joints clairs, grain à peine visible
const grid = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#eef6fa';
  x.fillRect(0, 0, 256, 256);
  for (const [a, b, k] of [
    [0, 0, 0.94],
    [128, 128, 0.94],
    [128, 0, 1],
    [0, 128, 1],
  ]) {
    const g = x.createLinearGradient(a, b, a + 128, b + 128);
    g.addColorStop(0, `rgba(255,255,255,${k})`);
    g.addColorStop(1, `rgba(214,232,242,${k})`);
    x.fillStyle = g;
    x.fillRect(a, b, 128, 128);
  }
  x.strokeStyle = 'rgba(255,255,255,.95)';
  x.lineWidth = 3;
  for (const a of [0, 128, 256]) {
    x.beginPath();
    x.moveTo(a, 0);
    x.lineTo(a, 256);
    x.moveTo(0, a);
    x.lineTo(256, a);
    x.stroke();
  }
  x.strokeStyle = 'rgba(60,110,150,.22)';
  x.lineWidth = 1;
  for (const a of [2, 130]) {
    x.beginPath();
    x.moveTo(a, 0);
    x.lineTo(a, 256);
    x.moveTo(0, a);
    x.lineTo(256, a);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
function merged(list) {
  const p = [],
    n = [],
    u = [],
    c = [],
    fc = [], // place du point sur sa face (mètres) et taille de la face : sert aux arêtes claires et au reflet
    ix = [];
  let k = 0;
  for (const b of list) {
    const { x1, x2, y1, y2, z1, z2 } = b,
      F = [
        [
          [x2, z2, x2, z1],
          [1, 0, 0],
        ],
        [
          [x1, z1, x1, z2],
          [-1, 0, 0],
        ],
        [
          [x1, z2, x2, z2],
          [0, 0, 1],
        ],
        [
          [x2, z1, x1, z1],
          [0, 0, -1],
        ],
      ],
      lo = y1 <= 0.01 ? 0.74 : 0.88;
    for (const [[ax, az, bx, bz], N] of F) {
      p.push(ax, y1, az, bx, y1, bz, bx, y2, bz, ax, y2, az);
      for (let i = 0; i < 4; i++) n.push(...N);
      const a = N[0] ? az : ax,
        e = N[0] ? bz : bx;
      u.push(a / 2, y1 / 2, e / 2, y1 / 2, e / 2, y2 / 2, a / 2, y2 / 2);
      c.push(lo, lo, lo, lo, lo, lo, 1, 1, 1, 1, 1, 1);
      const W = Math.abs(e - a),
        H = y2 - y1;
      fc.push(0, 0, W, H, W, 0, W, H, W, H, W, H, 0, H, W, H);
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
      k += 4;
    }
    for (const [y, N, o] of [
      [y2, 1, [x1, z2, x2, z2, x2, z1, x1, z1]],
      [y1, -1, [x1, z1, x2, z1, x2, z2, x1, z2]],
    ]) {
      for (let i = 0; i < 4; i++) {
        p.push(o[i * 2], y, o[i * 2 + 1]);
        n.push(0, N, 0);
        u.push(o[i * 2] / 2, o[i * 2 + 1] / 2);
        c.push(1, 1, 1);
        fc.push(o[i * 2] - x1, o[i * 2 + 1] - z1, x2 - x1, -(z2 - z1)); // hauteur négative : face horizontale
      }
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
      k += 4;
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [a, v, s] of [
    ['position', p, 3],
    ['normal', n, 3],
    ['uv', u, 2],
    ['color', c, 3],
    ['fc', fc, 4],
  ])
    g.setAttribute(a, new THREE.Float32BufferAttribute(v, s));
  g.setIndex(ix);
  return g;
}
export function sign(text, { w = 4, h = 1, bg = null, fg = '#ffffff', size = 150, sub = '' } = {}) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round((1024 * h) / w);
  const x = c.getContext('2d');
  if (bg) {
    // plaque brillante : dégradé, moitié haute plus claire, liseré blanc
    const r = Math.min(60, c.height * 0.18),
      g = x.createLinearGradient(0, 0, 0, c.height);
    x.beginPath();
    x.roundRect(6, 6, c.width - 12, c.height - 12, r);
    x.fillStyle = bg;
    x.fill();
    g.addColorStop(0, 'rgba(255,255,255,.62)');
    g.addColorStop(0.47, 'rgba(255,255,255,.16)');
    g.addColorStop(0.48, 'rgba(0,20,60,.1)');
    g.addColorStop(1, 'rgba(255,255,255,.22)');
    x.fillStyle = g;
    x.fill();
    x.lineWidth = 9;
    x.strokeStyle = 'rgba(255,255,255,.9)';
    x.stroke();
    x.shadowColor = 'rgba(0,30,80,.55)';
    x.shadowBlur = 14;
  }
  x.fillStyle = fg;
  x.textBaseline = 'middle';
  let s = size;
  do {
    x.font = `800 ${s}px "Istok Web", "Segoe UI", sans-serif`;
    s -= 4;
  } while (x.measureText(text).width > 960);
  x.fillText(text, 32, sub ? c.height * 0.36 : c.height / 2 + 4);
  if (sub) {
    let q = size * 0.42;
    do {
      x.font = `500 ${q}px "Istok Web", "Segoe UI", sans-serif`;
      q -= 2;
    } while (x.measureText(sub).width > 960);
    x.fillText(sub, 34, c.height * 0.76);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, toneMapped: false }),
  );
}
/* Laque façon Aero : arête blanche, moitié haute plus claire avec une coupe nette, reflets du ciel. */
// lueur : chaque point porte sa propre lumière (attribut em), pour réunir plusieurs teintes dans un seul objet
function gel(o, lueur) {
  const m = new THREE.MeshStandardMaterial(o);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, DAU);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 fc;varying vec4 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=fc;'); // prettier-ignore
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vF;' + GEL_DA.avec).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(da>2.5)roughnessFactor=max(roughnessFactor,.42);').replace(
      '#include <color_fragment>',
      `#include <color_fragment>
        {
          float H=abs(vF.w);
          vec2 e=min(vF.xy,vec2(vF.z,H)-vF.xy);
          float d=min(e.x,e.y),w=fwidth(d)+.0001,big=step(14.,max(vF.z,H));
          float rim=1.-smoothstep(.028,.028+w*1.5,d);
          if(da>.5){${GEL_DA.corps}}else{
          diffuseColor.rgb*=mix(.9,1.,smoothstep(.0,.4,d));
          if(vF.w>0.){float h=vF.y/H;float cut=.56+.05*sin(vF.x*1.1);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),smoothstep(cut-.004,cut+.004,h)*(.1+.16*h)*(1.-big*.6));}
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),rim*.75*(1.-big));}
        }`,
    );
    if (!lueur) return;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 em;varying vec3 vEm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEm=em;'); // prettier-ignore
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vEm;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vEm;');
  };
  m.customProgramCacheKey = () => (lueur ? 'gel-em' : 'gel');
  return m;
}
/* Tous les blocs d'un terrain tiennent en trois objets, un par matière : la teinte est portée par les points.
   Un objet par couleur en faisait une trentaine à préparer à chaque image, et autant pour les ombres. */
const MATIERE = { sol: { roughness: 0.16, metalness: 0.08 }, vert: { roughness: 0.7 }, dur: { roughness: 0.24 } };
function blocks(parent, list, col = {}) {
  const by = {},
    fam = {};
  for (const b of list) (by[(b.c || b.t) + '|' + b.t] ||= []).push(b);
  for (const k in by) {
    const [c, t] = k.split('|'),
      h = new THREE.Color(col[c] || COL[c] || col[t] || COL[t]),
      g = merged(by[k]),
      q = g.attributes.color,
      // à l'ombre, la lumière bleue du ciel ternit les teintes chaudes : elles gardent un peu de leur éclat
      e = h.r > h.b * 1.15 && t !== 'floor' ? 0.2 : 0,
      em = new Float32Array(q.count * 3);
    for (let i = 0; i < q.count; i++) {
      q.setXYZ(i, q.getX(i) * h.r, q.getY(i) * h.g, q.getZ(i) * h.b);
      em.set([h.r * e, h.g * e, h.b * e], i * 3);
    }
    g.setAttribute('em', new THREE.BufferAttribute(em, 3));
    (fam[t === 'floor' ? 'sol' : c === 'haie' || c === 'herbe' || c === 'planter' ? 'vert' : 'dur'] ||= []).push(g);
  }
  for (const k in fam) {
    const m = new THREE.Mesh(mergeGeometries(fam[k]), gel({ map: grid, vertexColors: true, ...MATIERE[k] }, true));
    m.castShadow = k !== 'sol';
    m.receiveShadow = true;
    parent.add(m);
  }
}
// réunit les pièces fixes de même matière posées dans un groupe (barres, poteaux et leurs attaches)
function soude(parent) {
  const by = new Map();
  parent.updateWorldMatrix(false, true);
  const inv = parent.matrixWorld.clone().invert();
  parent.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.children.length || Array.isArray(m.material)) return;
    const k = [m.material.uuid, m.castShadow, m.receiveShadow, !m.geometry.index, Object.keys(m.geometry.attributes).sort()].join();
    by.has(k) ? by.get(k).push(m) : by.set(k, [m]);
  });
  for (const L of by.values()) {
    if (L.length < 2) continue;
    const m = new THREE.Mesh(mergeGeometries(L.map((q) => q.geometry.clone().applyMatrix4(q.matrixWorld.clone().premultiply(inv)))), L[0].material);
    m.castShadow = L[0].castShadow;
    m.receiveShadow = L[0].receiveShadow;
    for (const q of L) (q.removeFromParent(), q.geometry.dispose());
    parent.add(m);
  }
  for (const g of [...parent.children]) if (g.isGroup && !g.children.length) parent.remove(g);
}
// couronne d'herbe sur les murs d'enceinte : repère visuel, sans collision
const grass = (list) =>
  list
    .filter((b) => b.t === 'wall' && b.y2 - b.y1 >= 4.5)
    .map((b) => ({
      x1: b.x1 - 0.12,
      x2: b.x2 + 0.12,
      z1: b.z1 - 0.12,
      z2: b.z2 + 0.12,
      y1: b.y2 - 0.22,
      y2: b.y2 + 0.28,
      t: 'high',
      c: 'herbe',
    }));
// lierre qui retombe du haut des murs d'enceinte
const vine = (() => {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d');
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const l = 30 + r() * r() * 215;
    let px = (i / 46) * 512 + r() * 10;
    for (let y = -6; y < l; y += 5) {
      px += (r() - 0.5) * 4;
      x.fillStyle = `hsl(${82 + r() * 26},${62 + r() * 18}%,${30 + r() * 26}%)`;
      const k = 1 - (y / l) * 0.55;
      x.beginPath();
      x.ellipse(px + (r() - 0.5) * 14, y, 7 * k, 4.4 * k, r() * 3, 0, 7);
      x.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
function ivy(parent, list) {
  const p = [],
    n = [],
    u = [],
    ix = [];
  let k = 0;
  for (const b of list) {
    if (b.t !== 'wall' || b.y2 - b.y1 < 4.5) continue;
    const alongX = b.x2 - b.x1 > b.z2 - b.z1,
      [a, e] = alongX ? [b.x1, b.x2] : [b.z1, b.z2],
      top = b.y2 + 0.05,
      bot = top - 2.4;
    for (const s of [-1, 1]) {
      const w = (alongX ? (s > 0 ? b.z2 : b.z1) : s > 0 ? b.x2 : b.x1) + s * 0.03;
      for (const [q, y] of [
        [a, bot],
        [e, bot],
        [e, top],
        [a, top],
      ]) {
        alongX ? p.push(q, y, w) : p.push(w, y, q);
        alongX ? n.push(0, 0, s) : n.push(s, 0, 0);
        u.push(q / 4.8, y === top ? 1 : 0);
      }
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
      k += 4;
    }
  }
  if (!k) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  const m = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ map: vine, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 }),
  );
  m.receiveShadow = true;
  parent.add(m);
}
// Décor d'une carte de match ; l'ancien est libéré
let cur = null;
// barres de balancier : tube orange vif, collerettes contre les murs
function tubes(group, L) {
  const m = new THREE.MeshStandardMaterial({ color: '#ff8a1f', roughness: 0.28, metalness: 0.15, emissive: '#ff6a00', emissiveIntensity: 0.22 }),
    k = new THREE.MeshStandardMaterial({ color: '#f4fbff', roughness: 0.35 });
  for (const b of L) {
    const g = new THREE.Group(),
      t = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, b.h * 2, 14), m);
    g.add(t);
    for (const s of [1, -1]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 18), k);
      c.position.y = s * (b.h - 0.025);
      g.add(c);
    }
    g.position.set(b.x, b.y, b.z);
    if (b.ax === 'x') g.rotation.z = Math.PI / 2;
    else g.rotation.x = Math.PI / 2;
    g.traverse((o) => (o.castShadow = o.isMesh));
    group.add(g);
  }
}
// barre d'angle : tube rouge en biais devant l'angle, tenu par deux pattes
function coins(group, L) {
  const m = new THREE.MeshStandardMaterial({ color: '#f0203a', roughness: 0.25, metalness: 0.15, emissive: '#ff0a2a', emissiveIntensity: 0.3 }),
    k = new THREE.MeshStandardMaterial({ color: '#f4fbff', roughness: 0.35 }),
    tube = (a, b, r, mt) => {
      const d = b.clone().sub(a),
        q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 14), mt);
      q.position.copy(a).addScaledVector(d, 0.5);
      q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      q.castShadow = true;
      group.add(q);
    };
  for (const b of L) {
    const P = (x, z) => new THREE.Vector3(b.x + b.sx * x, b.y, b.z + b.sz * z),
      a = P(AO, 0.02),
      c = P(0.02, AO);
    tube(a, c, 0.06, m);
    tube(a, P(0, -0.34), 0.045, m);
    tube(c, P(-0.34, 0), 0.045, m);
    for (const q of [a, c]) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), m);
      s.position.copy(q);
      group.add(s);
    }
    for (const [x, z, r] of [[0.02, -0.34, 'z'], [-0.34, 0.02, 'x']]) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 18), k);
      s.position.copy(P(x, z));
      s.rotation[r] = Math.PI / 2;
      group.add(s);
    }
  } // prettier-ignore
}
export function showMap(scene, map) {
  if (cur) {
    scene.remove(cur);
    cur.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) {
        if (o.material.map && o.material.map !== grid && o.material.map !== vine) o.material.map.dispose();
        o.material.dispose();
      }
    });
    cur = null;
  }
  if (!map) return;
  cur = new THREE.Group();
  blocks(cur, [...map.boxes, ...grass(map.boxes)], map.col);
  if (map.deco) blocks(cur, map.deco, map.col);
  for (const h of map.signes || []) {
    if (!h.n) continue;
    const m = sign(h.n, { w: 3, h: 0.9, size: 200 });
    h.ax === 'x' ? m.position.set(h.at + h.sens * 0.02, h.y, h.m) : m.position.set(h.m, h.y, h.at + h.sens * 0.02);
    m.rotation.y = h.ax === 'x' ? (h.sens * Math.PI) / 2 : h.sens > 0 ? 0 : Math.PI;
    cur.add(m);
  }
  ivy(cur, map.boxes);
  if (map.fen) fenetres(cur, map.boxes.filter((b) => map.fen.includes(b.c || b.t)).map((b) => (b.t === 'wall' ? { ...b, y1: 3.2 } : b)));
  if (map.bars?.length) tubes(cur, map.bars);
  if (map.angles?.length) coins(cur, map.angles);
  soude(cur);
  for (const k of map.vide == null ? [1, -1] : []) {
    const m = sign(map.n.toUpperCase(), map.fen ? { w: 7.6, h: 1.9, bg: '#17a9c9' } : { w: 7, h: 1.8 });
    m.position.set(0, map.sy || 4.7, k * (map.lim.z2 - 0.06));
    m.rotation.y = k > 0 ? Math.PI : 0;
    cur.add(m);
  }
  scene.add(cur);
}
/* Fenêtres des immeubles : une rangée par étage de 3 m, cadre blanc et vitre turquoise. */
function fenetres(parent, L) {
  const cad = [],
    vit = [];
  for (const b of L)
    for (const ax of ['x', 'z']) {
      const lo = b[ax + '1'],
        hi = b[ax + '2'],
        n = Math.floor((hi - lo - 0.8) / 2.1),
        o = ax === 'x' ? 'z' : 'x';
      if (n < 1) continue;
      const g = (hi - lo) / n;
      for (let y = b.y1 + 1; y + 1.3 < b.y2 - 0.25; y += 2.9)
        for (let i = 0; i < n; i++) {
          const c = lo + g * (i + 0.5);
          for (const s of [-1, 1]) {
            const f = s < 0 ? b[o + '1'] : b[o + '2'],
              q = (r, e) => ({ [ax + '1']: c - r, [ax + '2']: c + r, [o + '1']: Math.min(f, f + s * e), [o + '2']: Math.max(f, f + s * e) });
            cad.push({ ...q(0.68, 0.02), y1: y - 0.08, y2: y + 1.38 });
            vit.push({ ...q(0.6, 0.032), y1: y, y2: y + 1.3 });
          }
        }
    }
  for (const [l, col, r] of [[cad, '#ffffff', 0.4], [vit, '#38bfe2', 0.08]]) {
    const m = new THREE.Mesh(merged(l), gel({ color: col, vertexColors: true, roughness: r, metalness: r < 0.2 ? 0.15 : 0 }));
    m.receiveShadow = true;
    parent.add(m);
  } // prettier-ignore
}
export function build(scene, base, ecl) {
  blocks(base, [...B, ...grass(B)]);
  blocks(base, DECO);
  ivy(base, B);
  if (BARS0.length) tubes(base, BARS0);
  coins(base, ANG0);
  soude(base);
  fenetres(base, FACADES);
  scene.add(makeSky(ecl));
  scene.fog = new THREE.Fog('#bfe6fa', 110, 380);
  let sd = 7;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // eau calme, collines d'herbe, tours de verre
  const water = new THREE.Mesh(new THREE.CircleGeometry(420, 64), new THREE.MeshStandardMaterial({ color: '#1f8fdc', roughness: 0.07, metalness: 0.25 })); // prettier-ignore
  water.rotation.x = -Math.PI / 2;
  water.position.set(12, -1.05, 0);
  scene.add(water);
  const inst = (g, m, n) => {
    const q = new THREE.InstancedMesh(g, m, n);
    q.frustumCulled = false;
    scene.add(q);
    return q;
  };
  const O = new THREE.Object3D(),
    col = new THREE.Color(),
    hills = inst(new THREE.SphereGeometry(1, 40, 20), new THREE.MeshStandardMaterial({ roughness: 0.75 }), 34);
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + rnd() * 0.12,
      near = i % 3 === 0,
      r = near ? 105 + rnd() * 18 : 165 + rnd() * 60;
    O.position.set(12 + Math.cos(a) * r * 1.12, -3, Math.sin(a) * r);
    O.scale.set(26 + rnd() * 34, (near ? 5 : 12) + rnd() * 13, 20 + rnd() * 26);
    O.rotation.set(0, -a + Math.PI / 2, 0);
    O.updateMatrix();
    hills.setMatrixAt(i, O.matrix);
    hills.setColorAt(i, col.setHSL(0.25 + rnd() * 0.035, 0.66, 0.43 + rnd() * 0.07));
  }
  const N = 20,
    glassM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.05, metalness: 0.55 }),
    tower = inst(new THREE.CylinderGeometry(1, 1.12, 1, 28, 1), glassM, N),
    dome = inst(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), glassM, N),
    ring = inst(
      new THREE.TorusGeometry(1.08, 0.045, 8, 40),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 }),
      N * 3,
    );
  for (let i = 0; i < N; i++) {
    const a = (Math.floor(i / 2) / 10) * Math.PI * 2 + rnd() * 0.3,
      r = 128 + rnd() * 62,
      w = 4 + rnd() * 5.5,
      h = 14 + rnd() * rnd() * 58,
      x = 12 + Math.cos(a) * r * 1.12,
      z = Math.sin(a) * r;
    O.rotation.set(0, 0, 0);
    O.position.set(x, h / 2 - 3, z);
    O.scale.set(w, h, w);
    O.updateMatrix();
    tower.setMatrixAt(i, O.matrix);
    col.setHSL(0.54 + rnd() * 0.05, 0.7, 0.55 + rnd() * 0.2);
    tower.setColorAt(i, col);
    O.position.y = h - 3;
    O.scale.set(w, w * 0.8, w);
    O.updateMatrix();
    dome.setMatrixAt(i, O.matrix);
    dome.setColorAt(i, col);
    for (let k = 0; k < 3; k++) {
      O.position.y = h * (0.35 + k * 0.28) - 3;
      O.rotation.set(Math.PI / 2, 0, 0);
      O.scale.set(w, w, w);
      O.updateMatrix();
      ring.setMatrixAt(i * 3 + k, O.matrix);
    }
  }
  // ville blanche : barres et tours à fenêtres turquoise, toits plantés, grues
  {
    const wc = document.createElement('canvas');
    wc.width = wc.height = 256;
    const x = wc.getContext('2d');
    x.fillStyle = '#fbfeff';
    x.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        const g = x.createLinearGradient(0, j * 64 + 14, 0, j * 64 + 50);
        g.addColorStop(0, '#8fe9f7');
        g.addColorStop(0.5, i * 7 + j * 3 === 13 ? '#e9fbff' : '#35bfe0');
        g.addColorStop(1, '#1378c4');
        x.fillStyle = g;
        x.beginPath();
        x.roundRect(i * 64 + 6, j * 64 + 14, 52, 34, 6);
        x.fill();
        x.fillStyle = 'rgba(255,255,255,.35)';
        x.fillRect(i * 64 + 6, j * 64 + 14, 52, 12);
      }
    const wt = new THREE.CanvasTexture(wc);
    wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
    wt.colorSpace = THREE.SRGBColorSpace;
    wt.anisotropy = 4;
    const city = [],
      green = [];
    for (let i = 0; i < 44; i++) {
      const a = (Math.floor(i / 5) / 9) * Math.PI * 2 + 0.2 + rnd() * 0.42,
        r = 104 + rnd() * 74,
        w = 9 + rnd() * 12,
        d = 9 + rnd() * 10,
        h = 12 + rnd() * rnd() * 64,
        bx = 12 + Math.cos(a) * r * 1.14,
        bz = Math.sin(a) * r,
        b = { x1: bx - w / 2, x2: bx + w / 2, z1: bz - d / 2, z2: bz + d / 2, y1: -3, y2: h };
      city.push(b);
      if (i % 2)
        city.push({ x1: bx - w * 0.28, x2: bx + w * 0.28, z1: bz - d * 0.28, z2: bz + d * 0.28, y1: h, y2: h + 5 + rnd() * 9 });
      green.push({ x1: b.x1 - 0.25, x2: b.x2 + 0.25, z1: b.z1 - 0.25, z2: b.z2 + 0.25, y1: h, y2: h + 0.9 });
    }
    const g = merged(city),
      uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 6, uv.getY(i) / 6);
    scene.add(
      new THREE.Mesh(g, fenetresNuit(new THREE.MeshStandardMaterial({ map: wt, vertexColors: true, roughness: 0.22, metalness: 0.05 }))),
    );
    scene.add(
      new THREE.Mesh(merged(green), new THREE.MeshStandardMaterial({ color: '#7fd02f', vertexColors: true, roughness: 0.7 })),
    );
    const crane = [];
    for (const [cx, cz, h, l] of [
      [-70, -86, 52, 30],
      [104, 78, 58, 34],
      [112, -78, 46, 28],
    ]) {
      crane.push({ x1: cx - 0.8, x2: cx + 0.8, z1: cz - 0.8, z2: cz + 0.8, y1: -2, y2: h + 5 });
      crane.push({ x1: cx - l * 0.35, x2: cx + l, z1: cz - 0.5, z2: cz + 0.5, y1: h, y2: h + 1.2 });
      crane.push({ x1: cx - l * 0.35, x2: cx - l * 0.22, z1: cz - 1.4, z2: cz + 1.4, y1: h - 3, y2: h });
      crane.push({ x1: cx + l * 0.72, x2: cx + l * 0.72 + 0.12, z1: cz - 0.06, z2: cz + 0.06, y1: h - 16, y2: h });
    }
    scene.add(
      new THREE.Mesh(merged(crane), new THREE.MeshStandardMaterial({ color: '#27c3e0', vertexColors: true, roughness: 0.35 })),
    );
  }
  // éoliennes
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 }),
    blade = new THREE.ConeGeometry(0.55, 11, 8).translate(0, 5.5, 0);
  for (const [x, z, h] of [
    [-92, -70, 34],
    [-104, -28, 28],
    [118, 62, 36],
    [70, 104, 30],
    [128, -60, 30],
  ]) {
    const g = new THREE.Group(),
      m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, h, 14), white),
      rot = new THREE.Group();
    m.position.y = h / 2;
    for (let k = 0; k < 3; k++) {
      const b = new THREE.Mesh(blade, white);
      b.rotation.z = (k * Math.PI * 2) / 3;
      b.scale.z = 0.35;
      rot.add(b);
    }
    rot.position.set(0, h, 1.2);
    g.add(m, rot);
    g.position.set(x, -2, z);
    g.rotation.y = Math.atan2(12 - x, -z);
    scene.add(g);
    spin.push(rot);
  }
  // bulles, toujours au-dessus du jeu
  bub = inst(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', // prettier-ignore
      fragmentShader: 'varying vec3 n,v;void main(){float f=pow(max(0.,1.-abs(dot(n,v))),2.4);vec3 c=mix(vec3(.75,.95,1.),vec3(1.,.85,1.),.5+.5*sin(n.y*5.+n.x*3.));float s=smoothstep(.965,.985,dot(n,normalize(vec3(-.45,.6,.65))))+.5*smoothstep(.97,.985,dot(n,normalize(vec3(.5,-.5,.6))));gl_FragColor=vec4(c+s,clamp(f*.75+.04+s,0.,1.));}', // prettier-ignore
    }),
    BN,
  );
  for (let i = 0; i < BN; i++)
    bs.push([
      12 + (rnd() - 0.5) * 190,
      7 + rnd() * 26,
      (rnd() - 0.5) * 170,
      0.25 + rnd() * rnd() * 1.9,
      rnd() * 6.3,
      0.25 + rnd() * 0.5,
    ]);
  const put = (m, x, y, z, ry = 0, flat = false) => {
    m.position.set(x, y, z);
    if (flat) m.rotation.set(-Math.PI / 2, 0, ry);
    else m.rotation.y = ry;
    base.add(m);
    return m;
  };
  put(sign('ARRIVÉE', { w: 5, h: 1.3 }), 0, 0.02, -15.2, 0, true);
  put(sign('ATELIER', { w: 5, h: 1.3 }), 31.4, 0.02, -15.6, -Math.PI / 2, true);
  for (const q of PORTES) {
    const m = sign(q.n, { w: 6.4, h: 1.45, sub: q.sub, size: 170 });
    q.ax === 'x' ? put(m, q.at, 4.5, 0, (q.sens * Math.PI) / 2) : put(m, 0, 4.5, q.at, q.sens > 0 ? 0 : Math.PI);
  }
  anneau(base);
  tableau(base);
  // atelier : nom de chaque module
  const at = (t, s, x, y, z, ry = 0) => put(sign(t, { w: 3, h: 0.95, bg: '#e8a400', sub: s, size: 130 }), x, y, z, ry);
  at('Speed vault', 'sprint vers le muret', 38.2, 0.03, -14.9).rotation.set(-Math.PI / 2, 0, 0);
  at('Glissade', 'sprint puis accroupi', 46.5, 0.03, -14.7).rotation.set(-Math.PI / 2, 0, 0);
  at('Wallrun', 'saute, garde la direction', 42, 3.6, -30.96);
  at('Barres', 'orange devant, rouge à l’angle', 56, 1.7, -24.97);
  at('Grimper', '2, 4,6 et 8,6 m', 40, 3.4, -39.97);
  at('Salto mural', 'recule en sautant contre', 50.4, 2.6, -44.17);
  at('Vitre', 'sprinte dedans, ou plonge', 54.17, 2.8, -39.4, -Math.PI / 2);
  // stand : la rue et les distances des couloirs
  const zr = (RUE.z1 + RUE.z2) / 2;
  put(sign('La rue', { w: 5, h: 1.1, size: 240 }), RUE.x1 - 0.32, 4.35, zr + 0.3, -Math.PI / 2);
  put(sign('Arrivée', { w: 5, h: 1.1, size: 240 }), RUE.x2 - 0.32, 4.35, zr + 0.3, -Math.PI / 2);
  for (const d of [10, 20, 35, 50]) put(sign(d + ' m', { w: 2, h: 0.8, size: 260, fg: '#0f4f9c' }), 17.3 + d, 0.05, 12, -Math.PI / 2, true);
}
/* Le ring : un écran de score, lu des deux côtés, et la bulle au-dessus du hub. Vide, elle attend, toute ronde ; quand un duel
   commence elle prend la taille du terrain, qui sort du plancher. Le plancher est en verre : on suit le combat d'en dessous. */
let ecr = null,
  bul = null;
const REPOS = { hx: 6, hz: 6, haut: 6 };
function faitBulle() {
  const g = new THREE.Group();
  g.position.y = BULLE.y;
  // une sphère au creux aplati sous le plancher
  const sph = new THREE.SphereGeometry(1, 64, 40),
    q = sph.attributes.position;
  for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) q.setY(i, (q.getY(i) * BULLE.bas) / BULLE.haut);
  sph.computeVertexNormals();
  const peau = new THREE.Mesh(
      sph,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
        uniforms: { t: { value: 0 } },
        vertexShader: 'varying vec3 n,v,o;void main(){vec4 p=modelViewMatrix*vec4(position,1.);o=position;n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', // prettier-ignore
        // du dehors, des reflets de savon ; du dedans, à peine un voile, pour ne rien cacher
        fragmentShader: 'uniform float t;varying vec3 n,v,o;void main(){float d=abs(dot(normalize(n),normalize(v))),f=pow(1.-d,2.6);vec3 c=mix(vec3(.62,.93,1.),vec3(1.,.8,.98),.5+.5*sin(o.y*6.+o.x*3.+o.z*2.+t*.4));float s=smoothstep(.975,.99,dot(normalize(n),normalize(vec3(-.45,.6,.65))));gl_FragColor=vec4(c+s*.5,gl_FrontFacing?clamp(f*.7+.035+s*.6,0.,.85):f*.22+.02);}', // prettier-ignore
      }),
    ),
    disque = new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2),
    verre = new THREE.Mesh(
      disque,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { h: { value: new THREE.Vector2(6, 6) }, plein: { value: 0 } },
        vertexShader: 'uniform vec2 h;varying vec2 p;void main(){p=position.xz*h;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        // presque opaque vu d'en haut, clair vu d'en bas ; un carreau par mètre, un trait plus fort tous les cinq, la ligne du milieu et le tour
        fragmentShader: `uniform vec2 h;uniform float plein;varying vec2 p;
          float li(float x,float e){float w=fwidth(x);return 1.-smoothstep(e,e+w*1.5,abs(x));}
          void main(){vec2 a=fract(p+.5)-.5,b=fract(p/5.+.5)-.5;b*=5.;
            float g=max(li(a.x,.012),li(a.y,.012))*.32,k=max(li(b.x,.03),li(b.y,.03))*.5,m=li(p.y,.07)*.9;
            float r=length(p/h),t=smoothstep(.965,.972,r);
            float l=max(max(g,k),max(m,t*.9));
            vec3 c=mix(vec3(.13,.5,.82),vec3(1.),l*(gl_FrontFacing?.62:1.));
            gl_FragColor=vec4(c,plein>.5?1.:mix(gl_FrontFacing?.84:.2,.97,l*(gl_FrontFacing?1.:.55)));
            #include <colorspace_fragment>
          }`,
      }),
    ),
    // les ombres se posent sur le verre
    ombre = new THREE.Mesh(disque, new THREE.ShadowMaterial({ color: '#04294f', opacity: 0.42, depthWrite: false }));
  ombre.receiveShadow = true;
  ombre.position.y = 0.012;
  // avant les autres objets transparents : sinon le verre repeint par-dessus la fumée et les balles
  verre.renderOrder = -3;
  ombre.renderOrder = -2;
  /* Pour les deux duellistes, et eux seuls, la bulle est opaque : une voûte bleue, sans rien du dehors. Dessinée avec les objets pleins,
     elle cache tout ce qui est derrière elle, effets compris. */
  const voute = new THREE.Mesh(
    sph,
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      fog: false,
      vertexShader: 'varying vec3 o;void main(){o=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 o;
        void main(){vec3 e=normalize(o);float a=atan(e.x,e.z)*24./6.2831853,h=e.y*9.;
          float u=abs(fract(a+.5)-.5)/max(fwidth(a),1e-4),v=abs(fract(h+.5)-.5)/max(fwidth(h),1e-4);
          float l=(1.-smoothstep(.6,1.6,u))*(1.-smoothstep(.6,.85,e.y))+(1.-smoothstep(.6,1.6,v))*(1.-smoothstep(.75,.9,e.y));
          vec3 c=mix(vec3(.13,.46,.72),vec3(.025,.14,.36),smoothstep(-.05,.75,e.y));
          gl_FragColor=vec4(mix(c,vec3(.45,.8,.95),min(l,1.)*.22),1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  voute.visible = false;
  peau.renderOrder = 4;
  g.add(verre, ombre, peau, voute);
  bul = { g, peau, voute, verre, ombre, tour: null, jeu: null, u: 1, a: { ...REPOS }, b: { ...REPOS } };
  forme(REPOS);
  return g;
}
// le jonc blanc du bord suit la forme
function forme({ hx, hz, haut }) {
  const B_ = bul;
  B_.a = { hx, hz, haut };
  B_.peau.scale.set(hx + 0.12, haut, hz + 0.12);
  for (const m of [B_.verre, B_.ombre]) m.scale.set(hx, 1, hz);
  B_.verre.material.uniforms.h.value.set(hx, hz);
  B_.tour?.geometry.dispose();
  const pts = Array.from({ length: 72 }, (_, i) => new THREE.Vector3(Math.cos((i * Math.PI) / 36) * (hx + 0.14), -0.05, Math.sin((i * Math.PI) / 36) * (hz + 0.14))),
    t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 144, 0.11, 8, true);
  if (B_.tour) B_.tour.geometry = t;
  else B_.g.add((B_.tour = new THREE.Mesh(t, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2, emissive: '#7fe0ff', emissiveIntensity: 0.25 }))));
}
// T : le terrain du duel (bulle.js), ou rien
export function bulle(T) {
  if (!bul) return;
  if (bul.jeu) {
    bul.g.remove(bul.jeu);
    bul.jeu.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    bul.jeu = null;
  }
  bul.b = T ? { hx: T.hx, hz: T.hz, haut: BULLE.haut } : { ...REPOS };
  bul.voute.scale.set(bul.b.hx + BULLE.large, BULLE.dome, bul.b.hz + BULLE.large);
  bul.u = 0;
  bul.de = null;
  if (!T) return;
  const j = (bul.jeu = new THREE.Group());
  blocks(j, T.L.filter((b) => b.t !== 'verre').map((b) => ({ ...b, y1: b.y1 - BULLE.y, y2: b.y2 - BULLE.y })));
  bul.g.add(j);
}
// je suis l'un des deux duellistes : je ne vois plus le dehors ; tous les autres voient toujours à travers
export function dansBulle(oui) {
  if (!bul || bul.voute.visible === oui) return;
  bul.voute.visible = oui;
  bul.peau.visible = !oui;
  bul.verre.material.uniforms.plein.value = oui ? 1 : 0;
}
export const vouteVisible = () => !!bul?.voute.visible;
function animeBulle(dt) {
  const B_ = bul;
  if (!B_) return;
  B_.peau.material.uniforms.t.value += dt;
  if (B_.u >= 1) return;
  B_.de ||= { ...B_.a };
  B_.u = Math.min(1, B_.u + dt / 0.9);
  const e = 1 - (1 - B_.u) ** 3;
  forme({ hx: B_.de.hx + (B_.b.hx - B_.de.hx) * e, hz: B_.de.hz + (B_.b.hz - B_.de.hz) * e, haut: B_.de.haut + (B_.b.haut - B_.de.haut) * e });
  if (B_.jeu) B_.jeu.scale.y = Math.max(0.01, e);
  if (B_.u >= 1) B_.de = null;
}
function anneau(parent) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round((1024 * ECRAN.h) / ECRAN.w);
  const t = new THREE.CanvasTexture(c),
    g = new THREE.PlaneGeometry(ECRAN.w, ECRAN.h),
    m = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false });
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  ECRAN.z.forEach((z, i) => {
    const q = new THREE.Mesh(g, m);
    q.position.set(0, ECRAN.y, z);
    q.rotation.y = i * Math.PI;
    parent.add(q);
  });
  ecr = { c, t, k: '' };
  parent.add(faitBulle());
}
// titre et ligne du dessous ; redessiné seulement quand le texte change
export function ring(titre, sous) {
  if (!ecr) return;
  const k = titre + '|' + sous;
  if (ecr.k === k) return;
  ecr.k = k;
  const { c } = ecr,
    x = c.getContext('2d');
  x.clearRect(0, 0, c.width, c.height);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#ffffff';
  for (const [s, y, max, gras] of [[titre, 0.36, 112, 800], [sous, 0.77, 50, 500]]) {
    let p = max;
    do x.font = `${gras} ${p}px "Istok Web", "Segoe UI", sans-serif`;
    while (x.measureText(s).width > 970 && (p -= 4) > 16);
    x.fillText(s, c.width / 2, c.height * y);
  } // prettier-ignore
  ecr.t.needsUpdate = true;
}
/* Le tableau des temps, au-dessus de la porte du parcours. L : [nom, temps, 1 pour moi, 2 pour celui contre qui on court]. */
let tab = null;
function tableau(parent) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 640;
  const t = new THREE.CanvasTexture(c),
    m = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 4.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  m.position.set(-12.45, 7.6, 0); // posé sur la porte du parcours, visible de tout le hub
  m.rotation.y = Math.PI / 2;
  parent.add(m);
  tab = { c, t, k: null };
}
export function temps(L) {
  const k = JSON.stringify(L);
  if (!tab || tab.k === k) return;
  tab.k = k;
  const { c } = tab,
    x = c.getContext('2d'),
    F = '"Istok Web", "Segoe UI", sans-serif';
  x.clearRect(0, 0, c.width, c.height);
  x.fillStyle = '#0a3a5ce6';
  x.beginPath();
  x.roundRect(0, 0, c.width, c.height, 36);
  x.fill();
  x.textBaseline = 'middle';
  x.fillStyle = '#ffffff';
  x.font = `800 58px ${F}`;
  x.textAlign = 'left';
  x.fillText('Temps du groupe', 44, 66);
  x.font = `700 48px ${F}`;
  if (!L.length) {
    x.font = `500 40px ${F}`;
    x.fillText('Personne n’a encore de temps.', 44, 170);
    x.fillText('Passe le portique pour partir.', 44, 226);
  }
  L.forEach(([nom, s, q], i) => {
    const y = 160 + i * 78;
    if (q) {
      x.fillStyle = q === 1 ? '#19a9c9' : '#8a5cd6';
      x.beginPath();
      x.roundRect(24, y - 36, c.width - 48, 70, 16);
      x.fill();
    }
    x.fillStyle = '#ffffff';
    x.textAlign = 'left';
    x.fillText(nom, 44, y, 470);
    x.textAlign = 'right';
    x.fillText(s, c.width - 44, y);
  });
  tab.t.needsUpdate = true;
}
const BN = 60,
  bs = [],
  spin = [],
  BO = new THREE.Object3D();
let bub = null;
// décor vivant : bulles qui montent, éoliennes
let avant = 0;
export function live(t) {
  animeBulle(Math.min(0.1, Math.max(0, t - avant)));
  avant = t;
  for (const r of spin) r.rotation.z = t * 0.5;
  if (!bub) return;
  for (let i = 0; i < BN; i++) {
    const [x, y, z, r, p, v] = bs[i];
    BO.position.set(x + Math.sin(t * 0.3 + p) * 1.6, 6.5 + ((y + t * v) % 28), z + Math.cos(t * 0.24 + p) * 1.6);
    // aucune ne traverse la bulle du ring
    const dedans = bul && BO.position.y > BULLE.y - 4 && BO.position.y < BULLE.y + 12 && (BO.position.x / (bul.a.hx + 3)) ** 2 + (BO.position.z / (bul.a.hz + 3)) ** 2 < 1;
    BO.scale.setScalar(dedans ? 0 : r * (1 + Math.sin(t * 1.4 + p) * 0.03));
    BO.updateMatrix();
    bub.setMatrixAt(i, BO.matrix);
  }
  bub.instanceMatrix.needsUpdate = true;
}
// ciel : azur profond, horizon laiteux, nuages ronds, soleil blanc
// ecl : un dessin en plus par-dessus, avec ses réglages (voir CIEL dans secret.js)
export function makeSky(ecl) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(450, 40, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { s: { value: new THREE.Vector3(-0.5, 0.62, 0.46).normalize() }, ...DAU, ...ecl?.U },
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', // prettier-ignore
      fragmentShader: `varying vec3 d;uniform vec3 s;
        ${ecl ? ecl.glsl : 'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}'}
        float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
        float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*ns(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return r;}
        ${CIEL_DA}
        void main(){
          vec3 e=normalize(d);float h=e.y;
          vec3 c=mix(vec3(.72,.92,1.),vec3(.2,.63,.97),smoothstep(0.,.3,h));
          c=mix(c,vec3(.02,.3,.82),smoothstep(.2,.95,h));
          if(h>0.){vec2 p=e.xz/(h+.16)*1.15;float n=fb(p*1.5+3.);float m=smoothstep(.5,.68,n)*smoothstep(.0,.1,h);
            float lit=smoothstep(.45,.8,fb(p*1.5+3.+vec2(-.14,.12)));c=mix(c,mix(vec3(1.),vec3(.74,.88,.98),lit*.75),m*.95);}
          else c=mix(vec3(.72,.92,1.),vec3(.1,.5,.82),smoothstep(0.,-.25,h));
          if(da>.5)c=cielDA(c,e);
          float k_=da>.5?0.:max(dot(e,s),0.);${ecl ? 'c+=vec3(.55,.7,.8)*pow(k_,14.)*.5*(1.-nuit);if(nuit<.06&&da<.5)c+=(vec3(2.2)*smoothstep(.9982,.9992,k_)+vec3(.8)*pow(k_,220.))*(1.-smoothstep(0.,.06,nuit));c=eclipse(c,e,s);' : 'c+=vec3(.55,.7,.8)*pow(k_,14.)*.5+vec3(2.2)*smoothstep(.9982,.9992,k_)+vec3(.8)*pow(k_,220.);'}
          gl_FragColor=vec4(c,1.);}`,
    }),
  );
}
export function gate(scene, b, n = 0) {
  // portique d'un point de passage
  const [x1, x2, z1, z2, y1, y2] = b,
    alongX = x2 - x1 < z2 - z1,
    g = new THREE.Group(),
    m = new THREE.MeshBasicMaterial({
      color: '#b6ff3a',
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
    w = alongX ? z2 - z1 : x2 - x1,
    h = Math.min(3, y2 - y1),
    p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  if (alongX) p.rotation.y = Math.PI / 2;
  g.add(p);
  const e = new THREE.LineSegments(
    new THREE.EdgesGeometry(p.geometry),
    new THREE.LineBasicMaterial({ color: '#e4ffb0', toneMapped: false }),
  );
  e.rotation.copy(p.rotation);
  g.add(e);
  g.position.set((x1 + x2) / 2, y1 + h / 2 + 0.02, (z1 + z2) / 2);
  g.userData.m = m;
  if (n) {
    // numéro d'étape, lisible des deux côtés
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#17a9c9';
    x.beginPath();
    x.roundRect(3, 3, 122, 122, 26);
    x.fill();
    x.lineWidth = 5;
    x.strokeStyle = x.fillStyle = '#ffffff';
    x.stroke();
    x.font = '800 92px "Istok Web", "Segoe UI", sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(n, 64, 70);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, toneMapped: false }));
    q.scale.setScalar(1.3);
    q.position.y = h / 2 + 0.85;
    g.add(q);
  }
  scene.add(g);
  return g;
}
const bodyG = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.2, 0);
    s.lineTo(0.2, 0);
    s.lineTo(0.27, 0.62);
    s.quadraticCurveTo(0.27, 0.78, 0.12, 0.8);
    s.lineTo(-0.12, 0.8);
    s.quadraticCurveTo(-0.27, 0.78, -0.27, 0.62);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
  })(),
  headG = new THREE.CylinderGeometry(0.15, 0.15, 0.03, 28).rotateX(Math.PI / 2).translate(0, 0.96, 0.015);
export function target(scene, x, y, z, o = {}) {
  // silhouette d'acier basculante, tournée vers -x
  const g = new THREE.Group(),
    m = new THREE.MeshStandardMaterial({ color: o.ami ? '#7ccf2a' : '#f6fcff', roughness: 0.18, metalness: 0.05 }),
    r = new THREE.MeshStandardMaterial({ color: o.ami ? '#4fae1e' : '#ff5a26', roughness: 0.2 }),
    k = new THREE.MeshStandardMaterial({ color: '#1c6fb8', roughness: 0.3, metalness: 0.3 });
  for (const [G, M] of [
    [bodyG, m],
    [headG, r],
  ]) {
    const q = new THREE.Mesh(G, M);
    q.castShadow = true;
    g.add(q);
  }
  const c = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), r);
  c.position.set(0, 0.52, 0.034);
  g.add(c);
  const piv = new THREE.Group();
  piv.position.set(x, y + 0.45, z);
  piv.rotation.y = -Math.PI / 2;
  piv.add(g);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.2), k);
  base.position.set(0, -0.225, 0);
  base.castShadow = true;
  piv.add(base);
  scene.add(piv);
  return { piv, g, m, x, y: y + 0.45, z, z0: z, up: 1, want: 1, sw: 0, swv: 0, t: 0, flash: 0, ...o };
}
