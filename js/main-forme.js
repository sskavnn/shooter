/* La main de la figurine : paume et doigts d'un seul tenant, dans le repère et sur les os de mains.js, si bien que toutes les
   prises et toutes les postures marchent sans changement.
   Modèle d'origine : « free low poly Hands models » de GR.blend (johnmodels), main « ps2 better bend »,
   https://sketchfab.com/3d-models/free-low-poly-hands-models-5e02664ad4f241c8aed4bebc88a09319
   Licence CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ . Modifié : proportions, doigts épaissis et redressés sur nos os,
   plis ajoutés à chaque phalange, surface adoucie, poids de peau. */
import * as THREE from 'three';
// prettier-ignore
const S = [-246,48,-904,-329,859,-902,-199,49,-1142,-329,859,-1163,236,49,-853,374,715,-902,220,49,-1118,374,715,-1084,-422,331,-1053,-387,640,-1110,356,573,-1083,356,375,-853,108,49,-1139,-20,49,-1178,-148,49,-1178,-144,854,-1163,23,787,-1163,213,792,-1145,-170,49,-832,-67,49,-804,108,49,-834,213,792,-902,32,855,-902,-144,854,-902,170,392,-871,-337,550,-716,-406,566,-763,-202,623,-1187,-16,607,-1203,170,590,-1157,288,311,-1083,-332,311,-1118,-18,311,-1176,-174,311,-1175,136,311,-1144,-321,951,-912,-323,930,-1106,-160,947,-912,-162,926,-1106,-313,1196,-930,-313,1221,-1089,-168,1193,-930,-168,1218,-1089,-291,1410,-919,-271,1447,-1034,-200,1406,-919,-179,1444,-1034,-228,1466,-973,-147,953,-912,-150,929,-1106,33,940,-912,30,916,-1106,-121,1237,-930,-120,1266,-1089,40,1226,-930,42,1255,-1089,-83,1484,-919,-57,1526,-1034,18,1475,-919,45,1518,-1034,-9,1546,-973,56,930,-921,53,909,-1093,216,916,-921,212,894,-1093,84,1182,-937,86,1208,-1078,227,1169,-937,229,1195,-1078,122,1400,-927,145,1438,-1029,212,1391,-927,236,1429,-1029,189,1455,-976,243,904,-936,232,859,-1088,376,893,-936,374,829,-1070,266,1091,-948,268,1110,-1052,385,1081,-948,387,1100,-1052,297,1253,-940,317,1281,-1016,373,1246,-940,393,1274,-1016,353,1293,-976,-12,370,-814,-405,611,-900,-281,612,-830,-113,520,-812,-476,541,-795,-312,493,-680,-366,414,-630,-452,396,-659,-540,471,-773,-537,414,-702,-459,747,-651,-526,768,-695,-600,733,-719,-454,690,-598,-515,623,-576,-577,612,-595,-649,704,-709,-647,638,-621,-479,857,-585,-530,873,-629,-587,846,-653,-473,791,-551,-522,762,-508,-570,753,-527,-624,825,-645,-623,774,-554,-625,939,-551,376,840,-926,234,871,-926,273,1130,-946,382,1121,-946,91,1224,-935,224,1211,-935,217,957,-924,61,971,-924,34,981,-915,-143,994,-915,-116,1274,-929,37,1262,-929,-309,1238,-928,-175,1235,-928,-162,994,-915,-319,998,-915,-414,609,-625,-423,660,-682,-359,556,-651,-360,580,-706,-406,470,-616], // sommets, en millièmes
  T = [8,88,9,29,7,10,10,5,11,90,92,87,1,36,3,89,25,90,30,4,6,34,6,12,0,31,2,2,33,14,14,32,13,32,12,13,4,24,20,20,87,19,8,91,88,77,5,7,64,21,17,51,22,16,5,24,11,21,22,90,87,93,19,3,27,9,27,16,28,16,29,28,11,30,10,31,8,9,31,27,33,33,28,32,30,29,10,34,28,29,128,42,41,23,38,37,1,37,35,3,38,15,42,44,46,129,41,39,36,42,38,129,40,36,46,47,45,126,44,40,127,46,45,126,45,43,45,47,43,43,47,44,44,47,46,122,55,54,55,57,59,123,54,52,49,55,51,123,53,49,59,60,58,53,56,57,55,58,125,124,58,56,58,60,56,56,60,57,57,60,59,120,68,67,68,70,72,121,67,65,62,68,64,121,66,62,72,73,71,66,69,70,119,72,71,118,71,69,71,73,69,69,73,70,70,73,72,76,81,80,81,83,85,76,78,74,75,81,77,74,79,75,85,86,84,116,83,79,117,85,84,116,84,82,84,86,82,82,86,83,83,86,85,114,21,5,75,21,115,77,17,75,63,22,21,62,22,61,62,17,16,50,23,22,49,23,48,51,15,49,90,23,89,18,93,94,8,96,95,89,1,88,9,1,3,88,26,89,0,94,96,101,130,100,131,100,130,131,98,97,104,110,112,100,109,101,98,107,106,99,111,107,97,108,100,101,110,102,97,106,105,103,112,111,105,106,113,111,112,113,112,110,113,109,108,113,106,107,113,107,111,113,108,105,113,110,109,113,74,75,115,76,115,114,77,76,114,78,117,116,80,81,117,79,78,116,65,119,118,67,68,119,66,65,118,62,61,121,61,120,121,63,64,120,49,48,123,48,122,123,50,51,122,52,125,124,54,55,125,53,52,124,39,127,126,41,42,127,40,39,126,36,35,129,35,128,129,37,38,128,96,102,104,91,98,26,26,131,133,133,130,132,91,103,99,95,104,103,134,102,94,134,130,101,92,134,93,94,93,134,25,132,92,25,26,133,29,17,7,10,7,5,90,25,92,1,35,36,89,26,25,30,11,4,34,30,6,0,8,31,2,31,33,14,33,32,32,34,12,4,11,24,20,24,87,8,95,91,77,114,5,64,63,21,51,50,22,5,21,24,87,24,90,24,21,90,87,92,93,3,15,27,27,15,16,16,17,29,31,9,27,33,27,28,30,34,29,34,32,28,128,38,42,23,15,38,1,23,37,3,36,38,42,40,44,129,128,41,36,40,42,129,39,40,126,43,44,127,42,46,126,127,45,122,51,55,55,53,57,123,122,54,49,53,55,123,52,53,53,124,56,55,59,58,124,125,58,120,64,68,68,66,70,121,120,67,62,66,68,121,65,66,66,118,69,119,68,72,118,119,71,76,77,81,81,79,83,76,80,78,75,79,81,74,78,79,116,82,83,117,81,85,116,117,84,114,115,21,75,17,21,77,7,17,63,61,22,62,16,22,62,64,17,50,48,23,49,15,23,51,16,15,90,22,23,18,19,93,8,0,96,89,23,1,9,88,1,88,91,26,0,18,94,131,97,100,104,102,110,100,108,109,98,99,107,99,103,111,97,105,108,101,109,110,97,98,106,103,104,112,76,74,115,78,80,117,65,67,119,61,63,120,48,50,122,52,54,125,39,41,127,35,37,128,96,94,102,91,99,98,26,98,131,133,131,130,91,95,103,95,96,104,134,101,102,134,132,130,92,132,134,25,133,132]; // triangles
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  mix = (a, b, k) => a + (b - a) * k;
// chaque doigt dans le modèle : hauteur de sa base, de son pli, et son bout [x, y, z]
const SRC = [null, [0.93, 1.215, -0.228, 1.466, -0.973], [0.925, 1.25, -0.009, 1.546, -0.973], [0.91, 1.197, 0.189, 1.455, -0.976], [0.848, 1.105, 0.353, 1.293, -0.976]],
  PIED = [null, [-0.24, -1.01], [-0.055, -1.01], [0.134, -1.007], [0.305, -1.0]], // centre de la base [x, z]
  A = new THREE.Vector3(-0.4, 0.5, -0.72), // pouce : de la paume au bout
  E = new THREE.Vector3(-0.6, 0.935, -0.575);
const quel = (x, y, z) => {
  if (x < -0.41 && (y - A.y) * 0.8 - (x - A.x) * 0.45 + (z - A.z) * 0.35 > 0.1) return 0;
  if (y < 0.82) return -1;
  const h = y > 1.03;
  if (x > (h ? 0.25 : 0.225)) return 4;
  if (y < 0.89) return -1;
  return x > 0.048 ? 3 : x > -0.155 ? 2 : y > 0.92 ? 1 : -1;
};
function pieces(DOIGTS, gros) {
  const P = [], // [x, y, z, doigt, hauteur le long du doigt]
    a = E.clone().sub(A),
    la = a.length();
  a.divideScalar(la);
  const e1 = new THREE.Vector3(0, 0, 1).addScaledVector(a, -a.z).normalize(),
    e2 = new THREE.Vector3(1, 0, 0).addScaledVector(a, -a.x).addScaledVector(e1, -e1.x).normalize(),
    v = new THREE.Vector3();
  for (let i = 0; i < S.length; i += 3) {
    const x = S[i] / 1000, y = S[i + 1] / 1000, z = S[i + 2] / 1000, d = quel(x, y, z); // prettier-ignore
    if (d < 0) {
      // paume : simple mise à l'échelle, le renflement du pouce ramené vers la main
      P.push([z < -0.8 ? (z + 1) * 0.15 - 0.003 : 0.027 + (z + 0.8) * 0.06, -0.036 + (y - 0.05) * 0.1114, x > -0.33 ? -0.0045 + x * 0.12 : -0.044 + (x + 0.33) * 0.05, -1, -1]);
      continue;
    }
    const D = DOIGTS[d],
      L = D.l[0] + D.l[1] + D.l[2],
      fin = L + D.r[3] * 0.95;
    let t, u, w, h;
    if (!d) {
      v.set(x, y, z).sub(A);
      const s = cl(v.dot(a) / la);
      u = v.dot(e1);
      w = v.dot(e2);
      h = mix(0.1, 0.075, s);
      t = s < 0.55 ? mix(0.02, 0.05, (s - 0.2) / 0.35) : mix(0.05, fin, (s - 0.55) / 0.45);
    } else {
      const [y0, yp, tx, ty, tz] = SRC[d],
        s = (y - y0) / (ty - y0);
      u = z - mix(PIED[d][1], tz, cl(s));
      w = x - mix(PIED[d][0], tx, cl(s));
      h = mix(0.088, 0.05, cl(s));
      t = y < yp ? ((y - y0) / (yp - y0)) * D.l[0] : mix(D.l[0], fin, (y - yp) / (ty - yp));
    }
    const g = cl(t / L) * 3,
      j = Math.min(2, Math.floor(g)),
      R = mix(D.r[j], D.r[j + 1], g - j) * gros;
    P.push([D.p[0] + (u / h) * R, D.p[1] + t, D.p[2] + (w / h) * R, d, t]);
  }
  return P;
}
// un pli de plus : coupe les triangles du doigt d à la hauteur t
function coupe(P, F, d, t) {
  const m = new Map(),
    au = (i) => P[i][3] === d && P[i][4] > t,
    mil = (i, j) => {
      const k = i < j ? i + '_' + j : j + '_' + i;
      if (!m.has(k)) {
        const q = cl((t - P[i][4]) / (P[j][4] - P[i][4]), 0.05, 0.95);
        m.set(k, P.push([...[0, 1, 2].map((c) => mix(P[i][c], P[j][c], q)), d, t]) - 1);
      }
      return m.get(k);
    };
  return F.flatMap((f) => {
    if (f.some((i) => P[i][3] !== d)) return [f];
    const n = f.filter(au).length;
    if (!n || n === 3) return [f];
    const r = f.findIndex((i) => au(i) === (n === 1)),
      [x, y, z] = [f[r], f[(r + 1) % 3], f[(r + 2) % 3]],
      p = mil(x, y),
      q = mil(z, x);
    return [[x, p, q], [p, y, z], [p, z, q]]; // prettier-ignore
  });
}
// un tour de subdivision de Loop : les arêtes s'adoucissent, la forme reste
function lisse(P, F) {
  const ar = new Map(),
    vo = P.map(() => new Set()),
    k = (i, j) => (i < j ? i * 1e4 + j : j * 1e4 + i);
  for (const [a, b, c] of F)
    for (const [i, j, o] of [[a, b, c], [b, c, a], [c, a, b]]) { // prettier-ignore
      vo[i].add(j);
      vo[j].add(i);
      if (!ar.has(k(i, j))) ar.set(k(i, j), { i, j, o: [] });
      ar.get(k(i, j)).o.push(o);
    }
  const Q = P.map((p, i) => {
    const n = vo[i].size,
      b = n === 3 ? 3 / 16 : 3 / (8 * n),
      r = p.slice();
    for (let c = 0; c < 3; c++) r[c] = p[c] * (1 - n * b) + b * [...vo[i]].reduce((s, j) => s + P[j][c], 0);
    return r;
  });
  for (const e of ar.values()) {
    const [p, q] = [P[e.i], P[e.j]],
      d = p[3] === q[3] ? p[3] : Math.max(p[3], q[3]),
      r = [0, 1, 2].map((c) => (e.o.length === 2 ? (3 * (p[c] + q[c]) + P[e.o[0]][c] + P[e.o[1]][c]) / 8 : (p[c] + q[c]) / 2));
    e.n = Q.push([...r, d, p[3] === q[3] ? (p[4] + q[4]) / 2 : (Math.max(p[4], -0.012) + Math.max(q[4], -0.012)) / 2]) - 1;
  }
  const m = (i, j) => ar.get(k(i, j)).n;
  return [Q, F.flatMap(([a, b, c]) => { const x = m(a, b), y = m(b, c), z = m(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; })]; // prettier-ignore
}
/* sd : 1 à droite, -1 à gauche. Os 0 à 14 : les phalanges ; os 15 : la paume. facettes : arêtes vives. */
export function formeMain(sd, DOIGTS, pouce, facettes = false, tours = 2) {
  let P = pieces(DOIGTS, facettes ? 0.92 : 1.06),
    F = [];
  for (let i = 0; i < T.length; i += 3) F.push([T[i], T[i + 1], T[i + 2]]);
  // le poignet : un petit dôme ferme la coupe
  const bord = new Map();
  for (const [a, b, c] of F) for (const [i, j] of [[a, b], [b, c], [c, a]]) bord.has(j + '_' + i) ? bord.delete(j + '_' + i) : bord.set(i + '_' + j, [i, j]); // prettier-ignore
  const tour = [...bord.values()],
    c = [0, 1, 2].map((q) => tour.reduce((s, [i]) => s + P[i][q], 0) / tour.length);
  P.push([c[0], c[1] - (facettes ? 0 : 0.011), c[2], -1, -1]);
  for (const [i, j] of tour) F.push([j, i, P.length - 1]);
  DOIGTS.forEach((D, d) => { for (const y of [D.l[0] - 0.005, D.l[0] + 0.005, D.l[0] + D.l[1] - 0.005, D.l[0] + D.l[1] + 0.005]) if (!d || y > D.l[0] + 0.01) F = coupe(P, F, d, y); }); // prettier-ignore
  const poids = ([, , , d, t]) => {
      if (d < 0) return [[15, 0, 0, 0], [1, 0, 0, 0]]; // prettier-ignore
      const D = DOIGTS[d],
        m = (j, w) => cl((t - j) / w + 0.5),
        w0 = d ? m(0.002, 0.022) : m(0.018, 0.036),
        w1 = m(D.l[0], 0.016),
        w2 = m(D.l[0] + D.l[1], 0.014);
      return [[15, d * 3, d * 3 + 1, d * 3 + 2], [1 - w0, w0 * (1 - w1), w0 * w1 * (1 - w2), w0 * w1 * w2]]; // prettier-ignore
    },
    /* Les os du pouce partent de la paume, droits comme les autres doigts : là, il se replie dans la main. On l'écarte le temps
       d'adoucir la surface, puis chaque point revient à sa place. */
    D0 = DOIGTS[0],
    os = [],
    M = new THREE.Matrix4(),
    v = new THREE.Vector3(),
    deplace = (inverse) => {
      for (const p of P) {
        const [I, w] = poids(p);
        if (I[1] !== 0 || w[0] === 1) continue;
        M.elements.fill(0);
        for (let k = 0; k < 4; k++) for (let e = 0; e < 16; e++) M.elements[e] += w[k] * (k ? os[k - 1].elements[e] : e % 5 ? 0 : 1);
        v.set(p[0], p[1], p[2]).applyMatrix4(inverse ? M.invert() : M);
        [p[0], p[1], p[2]] = [v.x, v.y, v.z];
      }
    };
  let y0 = 0;
  const cour = new THREE.Matrix4().makeTranslation(...D0.p);
  for (let j = 0; j < 3; j++) {
    cour.multiply(new THREE.Matrix4().makeRotationFromQuaternion(pouce[j]));
    os.push(cour.clone().multiply(new THREE.Matrix4().makeTranslation(-D0.p[0], -D0.p[1] - y0, -D0.p[2])));
    cour.multiply(new THREE.Matrix4().makeTranslation(0, D0.l[j], 0));
    y0 += D0.l[j];
  }
  if (!facettes) {
    deplace(false);
    for (let n = 0; n < tours; n++) [P, F] = lisse(P, F);
    deplace(true);
  }
  const W = P.map(poids),
    ordre = facettes ? F.flat() : [...P.keys()],
    g = new THREE.BufferGeometry(),
    n = ordre.length;
  g.setAttribute('position', new THREE.Float32BufferAttribute(ordre.flatMap((i) => [P[i][0] * sd, P[i][1], P[i][2]]), 3)); // prettier-ignore
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ordre.flatMap((i) => W[i][0]), 4)); // prettier-ignore
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(ordre.flatMap((i) => W[i][1]), 4)); // prettier-ignore
  g.setAttribute('ed', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('pid', new THREE.Float32BufferAttribute(new Float32Array(n).fill(3), 1));
  // côté et distance au bout du doigt, de 0 à 0,2 au poignet : les effets de skin avancent dessus (effets-mains.js)
  const loin = ([, y, , d, t]) => {
    if (d < 0) return 0.162 - y;
    const D = DOIGTS[d], fin = D.l[0] + D.l[1] + D.l[2] + D.r[3] * 0.95; // prettier-ignore
    return Math.max(0, fin - t) + (0.162 - D.p[1] - fin) * (1 - cl(t / 0.035)); // en vrais mètres, l'écart rattrapé à la base
  };
  g.setAttribute('fh', new THREE.Float32BufferAttribute(ordre.map((i) => sd * (1 + loin(P[i]))), 1));
  const f = facettes ? F.map((_, i) => [i * 3, i * 3 + 1, i * 3 + 2]) : F;
  g.setIndex(f.flatMap(([a, b, q]) => (sd > 0 ? [a, q, b] : [a, b, q]))); // le modèle est une main gauche
  g.computeVertexNormals();
  return g;
}
