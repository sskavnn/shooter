/* Sept légendaires, une pour chaque modèle qui n'en avait pas : Dragon, Spectre, Voxel, Atome, Blizzard, Pharaon, Morpho.
   Mêmes règles que nouveautes.js. Chacune est faite pour un seul modèle : les places sont donc données en centimètres exacts.
   Ici, la peinture et les pièces ajoutées ; les gestes, les effets et les éliminations sont dans styles-lot2.js.
   hau : la hauteur du dessin en mètres, lue par RELIEF qui penche la lumière en conséquence. */
import { ligne, rect } from './nouveautes.js';
const PI2 = Math.PI * 2,
  rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647,
  MAT = [0.72, 0, 0],
  LAQUE = [0.16, 0.04, 0],
  OR = [0.2, 1, 0];
const RELIEF = `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt_ = dot(sx, r1); vec3 gr = sign(dt_) * (dFdx(hau) * r1 + dFdy(hau) * r2) / max(abs(dt_), 1e-12); gr *= min(1.0, 0.8 / max(length(gr), 1e-4)); normal = normalize(normal - gr); }`;

// ==================== dessins ====================
// un nuage enroulé : trois volutes et leur traîne
const nuage = (P, f, y, s, c) => {
  const v = (a, b, r, q) => P.trait((x) => { for (let i = 0; i <= 26; i++) { const t = i / 26, an = q * t * 4.6 + 0.4, R = r * (1 - 0.8 * t); (i ? x.lineTo : x.moveTo).call(x, f + s * (a + Math.cos(an) * R), y + s * (b + Math.sin(an) * R)); } }, c, OR, 0.13 * s); // prettier-ignore
  v(0, 0, 0.9, 1);
  v(1.35, 0.1, 0.7, -1);
  v(-1.25, -0.1, 0.62, 1);
  for (const d of [-0.75, -1.05]) ligne(P, [[f - 2.4 * s, y + d * s], [f + (d < -1 ? 1 : 2.3) * s, y + d * s]], c, OR, 0.1 * s);
};
const dragon = (P) => {
  P.fond('#0b6b4c', LAQUE);
  // la carcasse : laque rouge, nuages d'or
  rect(P, P.f0 - 1, P.y0 - 1, P.L + 2, 3.15 - P.y0 + 1, '#a3121c', LAQUE);
  rect(P, P.f0 - 1, 2.72, P.L + 2, 0.16, '#ffcf6a', OR);
  for (const [f, y, s] of [[12.6, 1.95, 0.5], [6.6, 1.9, 0.48], [0.4, 1.4, 0.62], [-4, -0.4, 0.5], [-1.6, -3.2, 0.66], [-3.6, -11.2, 0.5]]) nuage(P, f, y, s, '#ffcf6a');
};
// une figure pâle : tête allongée, traîne, deux creux et une bouche ouverte
const figure = (P, f, y, s, a) => {
  for (const x of [P.x, P.m]) (x.save(), x.translate(f, y), x.rotate(a), x.scale(s, s)); // prettier-ignore
  P.forme((x) => { x.moveTo(0, 1); x.bezierCurveTo(0.75, 1, 0.78, 0.1, 0.55, -0.35); x.bezierCurveTo(0.5, -1, 0.9, -1.7, 0.35, -2.4); x.bezierCurveTo(0.3, -1.8, 0.05, -1.7, 0, -2.9); x.bezierCurveTo(-0.15, -1.8, -0.35, -1.7, -0.45, -2.2); x.bezierCurveTo(-0.75, -1.5, -0.5, -0.9, -0.55, -0.35); x.bezierCurveTo(-0.78, 0.1, -0.75, 1, 0, 1); }, '#0c1c22', [0.4, 0, 0.8]); // prettier-ignore
  for (const q of [-1, 1]) P.forme((x) => x.ellipse(q * 0.27, 0.32, 0.15, 0.22, q * 0.25, 0, 7), '#04080b', [0.4, 0, 0]);
  P.forme((x) => x.ellipse(0, -0.28, 0.17, 0.32, 0, 0, 7), '#04080b', [0.4, 0, 0]);
  for (const x of [P.x, P.m]) x.restore();
};
const spectre = (P) => {
  P.fond('#0c1c22', [0.4, 0.1, 0]);
  for (const [f, y, s, a] of [[-2.2, 5.6, 0.9, 0.5], [3.4, 1.6, 0.7, 1.4], [10.8, 5.7, 0.85, 1.2], [14.6, 1.9, 0.62, 1.5], [-2.6, -4.4, 1.3, 0.1], [-3.4, -8.6, 0.8, -0.3], [16.4, 5.4, 0.6, 1.3]]) figure(P, f, y, s, a);
};
/* Les traces d'une chambre à bulles : chaque particule laisse une spirale. Le masque garde, en rouge, l'avancée le long de la trace :
   la lumière la parcourt du début à la fin. */
const atome = (P) => {
  const r = rng(23), C = ['#46e0ff', '#ff5fb0', '#ffe066', '#9affd0', '#ffffff']; // prettier-ignore
  P.fond('#0a1430', [0.5, 0.1, 0]);
  const spire = (f, y, R, tours, sens, a0, c, w) => { let px, py; const n = Math.ceil(tours * 26); for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + sens * tours * PI2 * t, q = R * (1 - t) ** 1.25, x1 = f + Math.cos(a) * q, y1 = y + Math.sin(a) * q; if (i) ligne(P, [[px, py], [x1, y1]], c, [t, 0.1, 1], w * (1 - 0.4 * t)); px = x1; py = y1; } }; // prettier-ignore
  const droit = (f, y, L, a, c, w) => { let px = f, py = y; for (let i = 1; i <= 24; i++) { const t = i / 24, x1 = f + Math.cos(a + 0.5 * t) * L * t, y1 = y + Math.sin(a + 0.5 * t) * L * t; ligne(P, [[px, py], [x1, y1]], c, [t, 0.1, 1], w); px = x1; py = y1; } }; // prettier-ignore
  for (let f = P.f0; f < P.f1; f += 9) droit(f, P.y0 + r() * P.H, 13 + 8 * r(), (r() - 0.5) * 0.9, C[Math.floor(r() * 5)], 0.09);
  for (let f = P.f0 + 2, i = 0; f < P.f1; f += 4.6, i++) spire(f + r() * 2, 1.2 + r() * 6, 1.1 + 1.7 * r(), 2 + 2 * r(), i % 2 ? 1 : -1, r() * 6, C[i % 5], 0.13);
  spire(-20, 3, 4.6, 4.2, 1, 0.5, C[0], 0.2);
  spire(-21, 1.5, 3, 3.2, -1, 2.6, C[1], 0.17);
  spire(-4, 4.6, 3, 3.6, -1, 0, C[2], 0.17);
  spire(9.5, 4.4, 2.9, 3.2, 1, 3, C[1], 0.17);
  spire(-3, -5.6, 2.6, 3, 1, 1, C[0], 0.14);
  // la céramique : bague d'entrée et tête du garde-main, talon de crosse, viseur
  for (const [f, w] of [[12.4, 3.1], [35.5, 4], [-27.4, 3.2]]) { rect(P, f, P.y0 - 1, w, P.H + 2, '#eef4fa', LAQUE); for (const d of [0.35, w - 0.45]) rect(P, f + d, P.y0 - 1, 0.12, P.H + 2, '#7f93ad', MAT); } // prettier-ignore
  P.forme((x) => x.rect(-3, 9.3, 16, 6), '#eef4fa', LAQUE);
  // le signe de l'atome, sur le boîtier
  for (let k = 0; k < 3; k++) P.trait((x) => x.ellipse(1.6, 0.7, 1.5, 0.52, (k * Math.PI) / 3 + 0.3, 0, 7), '#ffffff', [0.3, 0.1, 0.9], 0.13);
  P.point(1.6, 0.7, 0.24, '#ff5fb0', [0.3, 0.1, 1]);
};
// des signes inventés, dans l'esprit des bas-reliefs : œil, oiseau, eau, soleil, roseau, coupe, croix bouclée, serpent
const SIGNES = [
  (P, t) => { t((x) => { x.moveTo(-0.8, 0.1); x.quadraticCurveTo(0, 0.75, 0.8, 0.1); x.quadraticCurveTo(0, -0.4, -0.8, 0.1); x.moveTo(0.1, -0.2); x.lineTo(0.15, -0.8); x.moveTo(-0.3, -0.15); x.bezierCurveTo(-0.4, -0.8, -0.8, -0.8, -0.75, -0.5); x.moveTo(-0.8, 0.6); x.quadraticCurveTo(0, 1.1, 0.8, 0.6); }); P.point(0, 0.18, 0.2, '#ffd98a', OR); },
  (P, t) => t((x) => { x.moveTo(-0.8, -0.3); x.quadraticCurveTo(-0.2, 0.5, 0.3, 0.45); x.quadraticCurveTo(0.35, 0.95, 0.65, 0.75); x.lineTo(0.9, 0.62); x.moveTo(-0.8, -0.3); x.quadraticCurveTo(0.2, -0.4, 0.55, 0.45); x.moveTo(0, -0.25); x.lineTo(0, -0.85); x.lineTo(0.3, -0.85); }),
  (P, t) => t((x) => { for (const y of [0.5, 0, -0.5]) for (let i = 0; i <= 6; i++) (i ? x.lineTo : x.moveTo).call(x, -0.8 + i * 0.27, y + (i % 2 ? 0.2 : -0.1)); }),
  (P, t) => { t((x) => x.arc(0, 0.1, 0.55, 0, 7)); P.point(0, 0.1, 0.2, '#ff7a3a', [0.2, 0.3, 0.4]); t((x) => { for (const a of [-0.45, 0, 0.45]) { x.moveTo(a * 1.2, -0.5); x.lineTo(a * 1.6, -0.95); } }); },
  (P, t) => t((x) => { x.moveTo(0, -0.95); x.lineTo(0, 0.2); x.quadraticCurveTo(-0.45, 0.6, 0.05, 1); x.quadraticCurveTo(0.45, 0.6, 0, 0.2); }),
  (P, t) => t((x) => { x.moveTo(-0.7, 0.35); x.lineTo(0.7, 0.35); x.quadraticCurveTo(0.6, -0.6, 0, -0.6); x.quadraticCurveTo(-0.6, -0.6, -0.7, 0.35); x.moveTo(-0.35, 0.7); x.lineTo(0.35, 0.7); }),
  (P, t) => t((x) => { x.moveTo(0, -0.95); x.lineTo(0, 0.1); x.bezierCurveTo(-0.6, 0.6, -0.35, 1.05, 0, 1.05); x.bezierCurveTo(0.35, 1.05, 0.6, 0.6, 0, 0.1); x.moveTo(-0.5, 0.02); x.lineTo(0.5, 0.02); }),
  (P, t) => t((x) => { x.moveTo(-0.85, -0.5); x.bezierCurveTo(-0.5, 0.2, -0.3, -0.9, 0.05, -0.4); x.bezierCurveTo(0.3, 0, 0.2, 0.6, 0.55, 0.75); x.lineTo(0.85, 0.55); }),
]; // prettier-ignore
const pharaon = (P) => {
  const r = rng(77), signe = (k, f, y, s) => { for (const x of [P.x, P.m]) (x.save(), x.translate(f, y), x.scale(s, s)); SIGNES[k % 8](P, (fn) => P.trait(fn, '#ffd071', OR, 0.17)); for (const x of [P.x, P.m]) x.restore(); }; // prettier-ignore
  P.fond('#12349c', [0.24, 0, 0]);
  // les colonnes de signes, séparées par des filets ; de petites frises en haut et en bas
  for (let f = P.f0 + 0.8, i = 0; f < P.f1; f += 2.3, i++) {
    rect(P, f - 1.15, P.y0 - 1, 0.13, P.H + 2, '#ffd071', OR);
    if (f > -12) for (let y = 0.9, j = 0; y < 7.4; y += 2.1, j++) signe(i * 3 + j * 5 + Math.floor(r() * 3), f + 0.05, y + 0.6, 0.82);
    else for (let y = -5, j = 0; y < 6.6; y += 2.2, j++) signe(i + j * 3, f + 0.05, y + 0.5, 0.82);
  }
  // le fût : chevrons d'or, turquoise et cornaline
  for (let f = 19, i = 0; f < 38; f += 1.1, i++) for (const q of [-1, 1]) P.forme((x) => P.poly(x, [[f, 2.05], [f + 0.8, 2.05], [f + 0.8 + 1.6, 2.05 + q * 3.4], [f + 1.6, 2.05 + q * 3.4]]), ['#ffcf6a', '#1fb7a8', '#ffcf6a', '#d8492a'][i % 4], i % 2 ? LAQUE : OR); // prettier-ignore
  // la poignée : plumes d'aile en rangs
  for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { const f = 1.6 - i * 1.5 - j * 0.45, y = -1.6 - j * 1.15; P.forme((x) => x.roundRect(f - 0.68, y - 1.5, 1.3, 1.9, 0.6), '#ffd071', OR); P.forme((x) => x.roundRect(f - 0.56, y - 1.36, 1.06, 1.7, 0.5), ['#1fb7a8', '#12349c', '#d8492a'][j % 3], LAQUE); } // prettier-ignore
  for (const f of [-8.6, 13.2, -25]) { rect(P, f, P.y0 - 1, 1.1, P.H + 2, '#ffcf6a', OR); for (let y = P.y0; y < P.y1; y += 0.9) P.point(f + 0.55, y, 0.26, y % 1.8 < 0.9 ? '#1fb7a8' : '#d8492a', LAQUE); } // prettier-ignore
};

// ==================== la liste, dans l'ordre de leur numéro ====================
export const LOT3 = [
  {
    n: 'Dragon',
    r: 4,
    leg: 'dragon',
    arme: 0,
    sur: [0],
    vif: 0.6,
    teinte: '#ffffff',
    acc: '#ff5a14',
    lueur: 1,
    dark: ['#1b0d0c', 0.35, 0.5],
    steel: ['#fff0cf', 0.3, 0.15],
    use: 0,
    vernis: 1,
    // des écailles couchées vers l'arrière ; le feu qui dort dessous s'éclaire de l'une à l'autre et gagne avec les éliminations
    fx: `float hau = leM * 0.0004;
if (cm.y > 3.15) { vec2 p = cm / vec2(1.7, 1.02); float co = floor(p.x * 2.0) + 2.0, d = 9.0; vec2 ce = p; for (int k = 0; k < 5; k++) { float c = co - float(k), of = 0.5 * mod(c, 2.0); vec2 q = vec2(c * 0.5, floor(p.y - of) + 0.5 + of); float l = length((p - q) * vec2(0.92, 1.0)); if (l < 0.56) { d = l; ce = q; break; } }
  float h = h21(ce + 3.0), te = smoothstep(12.6, 13.6, cm.x), bo = smoothstep(0.46, 0.52, d) * (1.0 - 0.85 * te), ba = exp(-pow((fract(uT * 0.21) * 60.0 - 22.0 - ce.x * 1.7) * 0.22, 2.0)), ch = clamp(uV * 1.25 - 0.35 + 0.3 * h - 0.012 * (18.0 - cm.x) + ba * 0.7, 0.0, 1.0), ne = 0.5 + 0.5 * sin((p.y - ce.y) * 26.0);
  vec3 ja = mix(vec3(0.004, 0.09, 0.055), vec3(0.03, 0.5, 0.27), h * 0.65 + 0.35 * smoothstep(0.5, 0.0, d)); ja = mix(ja, vec3(0.1, 0.75, 0.42), pow(max(0.0, 1.0 - abs(dot(nv, vv))), 2.0) * 0.4);
  ja = mix(ja, vec3(0.006, 0.2, 0.12) * (0.8 + 0.5 * h), te); diffuseColor.rgb = mix(ja * (0.86 + 0.14 * ne), vec3(1.0, 0.68, 0.24), bo); leM = mix(0.35, 1.0, bo); leR = mix(0.16 + 0.1 * h, 0.22, bo); hau = 0.0013 * (1.0 - d * d * 2.6) + 0.0007 * (ce.x - p.x);
  float fe = smoothstep(0.3, 0.02, abs(d - 0.36)) * smoothstep(0.1, 0.9, ch); leE += mix(vec3(1.0, 0.12, 0.01), vec3(1.0, 0.42, 0.05), ch) * (fe * 0.5 + bo * ch * 0.2) * (1.0 - 0.75 * te); }`,
    normale: RELIEF,
    draw: dragon,
  },
  {
    n: 'Spectre',
    r: 4,
    leg: 'spectre',
    arme: 0,
    sur: [1],
    vif: 0.55,
    teinte: '#ffffff',
    acc: '#8dffe0',
    lueur: 1.25,
    dark: ['#05090c', 0.5, 0.4],
    steel: ['#8fa9ad', 0.32, 0.95],
    use: 0.25,
    vernis: 0.4,
    // des voiles passent sous le métal ; les figures s'y dessinent, puis s'effacent
    fx: `float hau = 0.0; vec2 q = cm * vec2(0.085, 0.15); vec2 w = vec2(bruit3(vec3(q * 1.4, uT * 0.14)), bruit3(vec3(q * 1.4 + 7.0, uT * 0.12))) - 0.5; float a1 = bruit3(vec3(q * 2.2 + w * 3.0 - vec2(uT * 0.1, 0.0), uT * 0.07)), a2 = bruit3(vec3(q * 4.6 + w * 4.2 - vec2(uT * 0.16, 0.0), 5.0 + uT * 0.1));
float v1 = pow(max(0.0, 1.0 - abs(a1 * 2.0 - 1.0) * 1.15), 7.0), v2 = pow(max(0.0, 1.0 - abs(a2 * 2.0 - 1.0) * 1.2), 9.0), bo = pow(max(0.0, 1.0 - abs(dot(nv, vv))), 2.5); float zo = floor(cm.x / 5.0) + 7.0 * step(cm.y, 3.2), vi = smoothstep(0.2, 0.85, 0.5 + 0.5 * sin(uT * 0.75 + zo * 2.3) + 0.35 * uV), fi = leG * vi * (0.72 + 0.28 * a2);
diffuseColor.rgb = mix(vec3(0.004, 0.009, 0.014), vec3(0.025, 0.085, 0.1), a1 * a1) + vec3(0.02, 0.06, 0.06) * v1; leR = 0.34 + 0.25 * a2; leM = 0.55; leG = 0.0; hau = 0.0006 * v1 + 0.0005 * fi;
leE += vec3(0.1, 0.75, 0.62) * (v1 * (0.22 + 0.5 * uV) + v2 * 0.16) + mix(vec3(0.25, 0.95, 0.8), vec3(0.85, 1.0, 0.96), fi) * fi * (0.75 + 0.5 * uV) + vec3(0.12, 0.6, 0.55) * bo * 0.35;`,
    normale: RELIEF,
    draw: spectre,
  },
  {
    n: 'Voxel',
    r: 4,
    leg: 'voxel',
    arme: 0,
    sur: [2],
    vif: 0.5,
    teinte: '#ffffff',
    acc: '#ffe14a',
    lueur: 0.9,
    dark: ['#1a0f33', 0.4, 0.2],
    steel: ['#ff5f8a', 0.3, 0.1],
    use: 0,
    vernis: 0.7,
    // un coucher de soleil en petits cubes ; une vague les soulève, et d'autres s'allument à mesure des éliminations
    fx: `float ta = 0.72; vec2 ci = floor(cm / ta), cf = fract(cm / ta) - 0.5, cp = (ci + 0.5) * ta; float h = h21(ci + 5.0), tr = mod(ci.x + ci.y, 2.0) * 0.5 + mod(ci.x, 2.0) * 0.25, g = clamp((cp.y + 9.0) / 17.0, 0.0, 1.0); float ni = floor(clamp(g * 6.2 + (tr - 0.4) * 1.1 + (h - 0.5) * 0.5, 0.0, 5.99));
vec3 c0 = ni < 1.0 ? vec3(1.0, 0.66, 0.16) : ni < 2.0 ? vec3(1.0, 0.33, 0.14) : ni < 3.0 ? vec3(0.92, 0.09, 0.27) : ni < 4.0 ? vec3(0.5, 0.045, 0.42) : ni < 5.0 ? vec3(0.17, 0.03, 0.42) : vec3(0.04, 0.025, 0.2); float so = length((cp - vec2(11.6, 4.6)) * vec2(1.0, 1.0)); if (so < 2.1 && mod(ci.y, 2.0) + step(4.6, cp.y) > 0.5) c0 = mix(vec3(1.0, 0.85, 0.2), vec3(1.0, 0.36, 0.2), clamp((6.4 - cp.y) / 3.4, 0.0, 1.0));
float vi = step(4.0, cp.y + 2.0 * h21(vec2(floor(ci.x / 3.0), 1.0))) , et = step(0.93, h) * step(ni, 5.5) * step(4.5, ni); float va = exp(-pow((fract(uT * 0.16) * 70.0 - 22.0 - cp.x - cp.y * 0.6) * 0.32, 2.0)), li = step(h21(ci + 21.0), uV * 0.42) * (0.55 + 0.45 * sin(uT * 3.0 + h * 40.0));
float e = 0.5 - max(abs(cf.x), abs(cf.y)); hau = 0.0;
diffuseColor.rgb = c0 * (0.78 + 0.44 * h21(ci + 9.0)) * mix(0.35, 1.0, smoothstep(0.015, 0.06, e)); leM = 0.0; leR = 0.22 + 0.3 * h; leE += c0 * (0.1 + 0.8 * va * (0.4 + h) + 0.85 * li) + vec3(1.0, 0.95, 0.8) * (et * (0.4 + 0.6 * sin(uT * 2.0 + h * 90.0)) + 0.25 * va * step(0.75, h)); hau = 0.0011 * smoothstep(0.0, 0.17, e) + 0.0004 * va;`.replace('float ta', 'float hau, ta'),
    normale: RELIEF,
    draw: (P) => P.fond('#8a1550', LAQUE),
  },
  {
    n: 'Atome',
    r: 4,
    leg: 'atome',
    arme: 1,
    sur: [0, 0],
    vif: 0.6,
    teinte: '#ffffff',
    acc: '#59dcff',
    lueur: 1.5,
    dark: ['#0a1022', 0.3, 0.6],
    steel: ['#e9f1f8', 0.16, 0.5],
    use: 0,
    vernis: 0.9,
    // la lumière court le long de chaque trace, du début à la fin ; le cœur éclaire l'intérieur du garde-main
    fx: `float hau = 0.0, on = smoothstep(0.35, 0.75, leG), pr = leR, bl = smoothstep(0.6, 0.85, diffuseColor.g) * (1.0 - on); leR = mix(0.2, 0.3, bl); leG = 0.0; float bn = bruit3(vec3(cm * 0.35, uT * 0.1)); vec3 fo = mix(vec3(0.004, 0.009, 0.03), vec3(0.016, 0.05, 0.15), bn); vec3 tr = diffuseColor.rgb;
float ph = fract(uT * 0.32 - pr + 0.37 * floor(cm.x / 6.0)), pu = exp(-ph * 7.0); diffuseColor.rgb = mix(mix(fo, tr * 0.5, on), tr, bl); leM = mix(0.5, 0.05, bl); hau = 0.0005 * on + 0.0004 * bl;
vec2 gp = cm * 2.6 + vec2(uT * 0.5, 0.0); float gh = h21(floor(gp)), gr = step(0.95, gh) * smoothstep(0.32, 0.05, length(fract(gp) - 0.5)) * (0.5 + 0.5 * sin(uT * 3.0 + gh * 90.0)) * (1.0 - bl) * (1.0 - on);
leE += tr * on * (0.6 + 0.3 * uV + (1.3 + 1.1 * uV) * pu) + vec3(0.3, 0.8, 1.0) * gr * 0.5 + vec3(0.03, 0.34, 0.75) * smoothstep(13.0, 17.0, cm.x) * smoothstep(38.0, 34.0, cm.x) * (1.0 - bl) * (0.14 + 0.1 * sin(uT * 5.0) + 0.2 * uV);`,
    normale: RELIEF,
    draw: atome,
  },
  {
    n: 'Blizzard',
    r: 4,
    leg: 'blizzard',
    arme: 1,
    sur: [0, 2],
    vif: 0.45,
    teinte: '#ffffff',
    acc: '#f4fbff',
    lueur: 0.18,
    dark: ['#0e2238', 0.22, 0.35],
    steel: ['#bdeaff', 0.06, 0.25],
    use: 0,
    vernis: 1,
    // de la glace profonde, fêlée sur deux plans ; le givre descend du dessus et gagne avec les éliminations
    fx: `vec2 pa = vv.xy * 0.55; float n1 = bruit3(vec3(cm * 0.17, 1.0)), n2 = bruit3(vec3(cm * 0.6 + pa * 2.0, 4.0)); vec4 c1 = cellule(cm * vec2(0.17, 0.25) + (n2 - 0.5) * 0.35), c2 = cellule(cm * vec2(0.3, 0.42) + pa + 5.0 + (n2 - 0.5) * 0.3); float f1 = 1.0 - smoothstep(0.0, 0.035, c1.z), f2 = (1.0 - smoothstep(0.0, 0.05, c2.z)) * 0.6, pl = h21(c2.xy);
vec3 gl = mix(vec3(0.006, 0.075, 0.2), vec3(0.05, 0.42, 0.66), clamp(n1 * 0.7 + pl * 0.55 - 0.1, 0.0, 1.0)); gl = mix(gl, vec3(0.4, 0.85, 1.0), f2 * 0.6);
vec2 bu = cm * 1.7 + pa * 3.0; float bh = h21(floor(bu) + 2.0), bb = step(0.86, bh) * smoothstep(0.3, 0.22, length(fract(bu) - 0.5)) * (1.0 - smoothstep(0.0, 0.2, length(fract(bu) - 0.5)) * 0.5);
float fi = bruit3(vec3(cm * vec2(2.2, 1.3), 2.0)) * 0.6 + bruit3(vec3(cm * vec2(6.0, 4.5), 7.0)) * 0.4, ha = bruit3(vec3(cm.x * 0.35, 2.0, 1.0)) * 3.6, gi = smoothstep(-0.12, 0.16, (cm.y - 6.6 + ha * 0.75 + uV * 5.5) * 0.12 + (fi - 0.62) * 1.0 + 0.16 * smoothstep(10.0, 56.0, cm.x)); gi = max(gi, f1 * 0.7);
float sc = step(0.955, h21(floor(cm * 8.0))) * pow(max(0.0, sin(uT * 1.6 + h21(floor(cm * 8.0) + 3.0) * 40.0 + vv.x * 14.0)), 8.0); diffuseColor.rgb = mix(gl + bb * 0.18, vec3(0.86, 0.95, 1.0) * (0.8 + 0.3 * fi), gi); leM = 0.0; leR = mix(0.05, 0.62, gi); float hau = gi * 0.0008 * (0.5 + fi) - f1 * 0.0005;
leE += gl * (0.14 + 0.35 * pow(max(0.0, 1.0 - abs(dot(nv, vv))), 2.0)) * (1.0 - gi) + vec3(0.4, 0.85, 1.0) * f1 * (0.12 + 0.35 * uV * (0.6 + 0.4 * sin(uT * 1.3 + c1.x))) + vec3(0.9, 0.98, 1.0) * sc * (0.5 + 0.5 * gi);`,
    normale: RELIEF,
    draw: (P) => P.fond('#7fd0ee', LAQUE),
  },
  {
    n: 'Pharaon',
    r: 4,
    leg: 'pharaon',
    arme: 2,
    sur: [0, 0, 0],
    vif: 0.55,
    teinte: '#ffffff',
    acc: '#12b5a4',
    lueur: 0.16,
    dark: ['#0c1230', 0.3, 0.4],
    steel: ['#ffc04e', 0.2, 1],
    use: 0,
    vernis: 0.8,
    // du lapis piqué d'or, des signes gravés ; ils s'allument colonne après colonne, comme si on les lisait
    fx: `float me = smoothstep(0.4, 0.8, leM), hau = 0.0011 * me; float bl = step(diffuseColor.r, 0.03) * (1.0 - me), l1 = bruit3(vec3(cm * vec2(0.34, 0.5), 3.0)), l2 = bruit3(vec3(cm * 1.3 + l1 * 2.0, 8.0)); vec3 la = mix(vec3(0.006, 0.018, 0.16), vec3(0.02, 0.1, 0.52), l1 * 0.6 + l2 * 0.5); la = mix(la, vec3(0.55, 0.62, 0.75), smoothstep(0.03, 0.0, abs(l2 - 0.5)) * smoothstep(0.55, 0.75, l1) * 0.35); float py = step(0.978, h21(floor(cm * 5.5))) * smoothstep(0.3, 0.6, l1);
diffuseColor.rgb = mix(diffuseColor.rgb, mix(la, vec3(1.0, 0.72, 0.28), py), bl); leM = mix(leM, 1.0, py * bl); float co = floor((cm.x + 0.35) / 2.3), h = h21(vec2(co, 4.0)), le = fract(uT * 0.13) * 46.0 - 14.0, li = exp(-pow((le - co) * 0.55, 2.0)) + smoothstep(0.55, 1.0, uV * 1.15 - h * 0.6 + 0.35) * (0.55 + 0.45 * sin(uT * 1.7 + h * 30.0));
leR += (l2 - 0.5) * 0.08; float cr = me * (1.0 - smoothstep(0.75, 1.0, leM) * 0.0); leE += vec3(0.05, 0.85, 0.75) * li * (1.0 - me) * smoothstep(0.05, 0.4, leM + 0.25) * 0.12 + mix(vec3(1.0, 0.5, 0.1), vec3(0.3, 1.0, 0.85), 0.55) * me * li * 0.62;`,
    normale: RELIEF,
    draw: pharaon,
  },
  {
    n: 'Morpho',
    r: 4,
    leg: 'morpho',
    arme: 3,
    sur: [0, 0, 0, 0],
    vif: 0.55,
    teinte: '#ffffff',
    acc: '#7ad8ff',
    lueur: 0.7,
    dark: ['#06070f', 0.4, 0.3],
    steel: ['#8fa2d8', 0.18, 0.9],
    use: 0,
    vernis: 0.6,
    // des écailles d'aile : le bleu n'existe que sous le bon angle ; un frisson les retourne d'un bout à l'autre
    fx: `vec2 wq = vec2(cm.x * 0.13 + cm.y * 0.12, cm.y * 0.36 - cm.x * 0.02); vec4 ce = cellule(wq); float h = h21(ce.xy + 2.0), ne = 1.0 - smoothstep(0.045, 0.085, ce.z), gz = bruit3(vec3(cm * 0.3, 2.0)); vec2 ec = cm * vec2(2.4, 5.2); float ra = floor(ec.y); ec.x += 0.5 * mod(ra, 2.0) + 0.3 * h21(vec2(ra, 1.0)); vec2 ef = fract(ec) - vec2(0.5, 0.0); float eh = h21(floor(ec)), eb = smoothstep(0.0, 0.25, 1.0 - ef.y - 1.3 * ef.x * ef.x * 2.0);
float an = 1.0 - abs(dot(nv, vv)), fr = exp(-pow((fract(uT * 0.14) * 150.0 - 45.0 - cm.x + 5.0 * gz) * 0.11, 2.0)), te = 0.16 + an * 0.95 + (eh - 0.5) * 0.22 + (h - 0.5) * 0.25 + 0.12 * sin(cm.x * 0.12 + uT * 0.4) + fr * 0.35; vec3 iv = te < 0.35 ? mix(vec3(0.0, 0.085, 0.62), vec3(0.0, 0.32, 1.0), clamp(te / 0.35, 0.0, 1.0)) : mix(vec3(0.0, 0.32, 1.0), vec3(0.12, 0.9, 0.95), clamp((te - 0.35) / 0.35, 0.0, 1.0)); iv = mix(iv, vec3(0.5, 0.2, 0.95), smoothstep(0.75, 1.1, te));
float ma = smoothstep(0.42, 0.62, abs(cm.y - 1.8) / 7.4 + 0.22 * gz + 0.1 * (h - 0.5)); vec2 pt = vec2(fract(cm.x / 2.4 + 0.3 * h) - 0.5, (abs(cm.y - 1.8) - 3.7) / 2.4); float bl = smoothstep(0.2, 0.13, length(pt)) * ma; float no = max(ne, ma);
diffuseColor.rgb = mix(iv * (0.35 + 0.65 * iv) * (0.42 + 0.4 * eb) * (0.8 + 0.4 * eh), vec3(0.006, 0.005, 0.012), no); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.96, 1.0), bl); leM = 0.35 * (1.0 - no); leR = mix(0.3, 0.6, no); float hau = 0.00035 * eb + 0.0007 * ne;
leE += iv * iv * (1.0 - no) * (0.16 + 0.5 * fr + 0.5 * uV * step(eh, uV * 0.6) * (0.5 + 0.5 * sin(uT * 2.0 + h * 20.0))) + vec3(0.2, 0.7, 1.0) * ne * (1.0 - ma) * (0.06 + 0.5 * uV * fr);`,
    normale: RELIEF,
    draw: (P) => P.fond('#1a55d8', LAQUE),
  },
];

// ==================== pièces ajoutées : ni la bouche, ni la visée, ni les prises de main ====================
const deux = (x, fn) => [-1, 1].forEach((s) => fn(s * x, s));
// un ruban courbe : ligne du milieu [f, y], largeur au départ et à l'arrivée
const ruban = (L, a, b) => {
  const n = L.length - 1,
    N = L.map((p, i) => { const q = L[Math.max(0, i - 1)], r = L[Math.min(n, i + 1)], d = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1, w = (a + ((b - a) * i) / n) / 2; return [(-(r[1] - q[1]) / d) * w, ((r[0] - q[0]) / d) * w]; }); // prettier-ignore
  return [...L.map(([f, y], i) => [f + N[i][0], y + N[i][1]]), ...L.map(([f, y], i) => [f - N[i][0], y - N[i][1]]).reverse()];
};
const ovale = (f, y, a, b, n = 22, t0 = 0, t1 = PI2) => Array.from({ length: n }, (_, i) => { const t = t0 + ((t1 - t0) * i) / (t1 - t0 >= PI2 ? n : n - 1); return [f + Math.cos(t) * a, y + Math.sin(t) * b]; }); // prettier-ignore
export const PLUS_LOT3 = {
  // la glissière est sa tête : cornes, œil, crocs, moustaches ; elle recule avec le tir
  dragon(K) {
    K.in('slide');
    deux(1.62, (x, s) => {
      K.ex('gold', ruban([[14.8, 6.35], [12.6, 6.75], [10, 6.7], [7.6, 6.3], [5.2, 6.35], [3.4, 6.9]], 1, 0.12), 0.62, { x: x + s * 0.12, bev: 0.24 }); // la corne
      K.ex('gold', ruban([[12.4, 5.9], [10.6, 5.75], [9.2, 5.3]], 0.6, 0.1), 0.4, { x, bev: 0.16 });
      K.ex('skin', [[18.7, 4.3], [18.5, 5.9], [17.6, 6.5], [16.9, 5.9], [16.2, 5.9], [15.4, 6.8], [14, 6.7], [13.4, 5.6], [14, 4.5], [16, 4.1]], 0.72, { x, bev: 0.3 }); // museau et arcade
      K.pin('dark', 0.24, 17.9, 5.5, 0.2, { x: x + s * 0.34 });
      K.ball('acc', 0.46, 15.3, 5.35, x + s * 0.18);
      K.ex('dark', [[15.3, 4.95], [15.42, 5.35], [15.3, 5.75], [15.18, 5.35]], 0.1, { x: x + s * 0.62, bev: 0.02 });
      for (let i = 0; i < 6; i++) K.ex('steel', [[18.5 - i * 0.85, 3.95], [17.75 - i * 0.85, 3.95], [18.2 - i * 0.85, 2.95 + (i % 2) * 0.35]], 0.3, { x: x + s * 0.02, bev: 0.08 }); // crocs
      K.ex('gold', ruban([[17.8, 4.5], [15.6, 3.7], [12.6, 4.4], [9.8, 3.6], [7, 4.2], [4.8, 3.6]], 0.3, 0.06), 0.16, { x: x + s * 0.3, bev: 0.05 }); // moustache
      for (const [f, y, l] of [[12.8, 5.1, 2.2], [12.4, 4.5, 1.9]]) K.ex('acc', [[f, y + 0.32], [f, y - 0.32], [f - l, y - 0.1]], 0.26, { x: x - s * 0.02, bev: 0.06 }); // branchies de feu
    });
    for (let i = 0; i < 5; i++) K.ex('gold', [[14.8 - i * 1.1, 7.1], [13.9 - i * 1.1, 7.1], [13.5 - i * 1.1, 7.75]], 0.34, { bev: 0.08 }); // crête, sous la ligne de mire
    K.in('fixe');
    deux(1.5, (x) => { K.ex('gold', ruban([[17.4, 1.1], [14, 1.0], [11.4, 1.05]], 0.34, 0.12), 0.24, { x, bev: 0.08 }); for (let i = 0; i < 4; i++) K.ex('steel', [[17.2 - i * 0.9, 2.2], [16.6 - i * 0.9, 2.2], [16.95 - i * 0.9, 2.9]], 0.24, { x, bev: 0.06 }); }); // prettier-ignore
  },
  // le silencieux devient une lanterne : une cage de fer autour d'une flamme froide
  spectre(K) {
    K.in('fixe');
    const Y = 5.3, F = [[20.9, 1.63]]; // prettier-ignore
    for (let i = 0; i <= 20; i++) F.push([21.2 + i * 0.63, 1.79 + 0.11 * Math.sin(i * 1.3)]);
    K.la('acc', [...F, [34, 1.62]], Y, { n: 26 });
    for (const [f, w] of [[20.6, 0.7], [27.1, 0.45], [33.7, 0.8]]) K.la('steel', [[f, 1.6], [f, 2.1], [f + w, 2.1], [f + w, 1.6]], Y, { n: 30 });
    for (let i = 0; i < 6; i++) {
      K.tourne = [(i / 6) * PI2 + 0.5, Y / 100];
      K.ex('steel', ruban([[20.8, Y + 1.95], [22.4, Y + 2.16], [24, Y + 1.98], [25.6, Y + 2.16], [27.3, Y + 1.98], [29, Y + 2.16], [30.8, Y + 1.98], [32.4, Y + 2.16], [34.2, Y + 1.95]], 0.26, 0.26), 0.24, { bev: 0.06 });
    }
    K.tourne = null;
    // un masque sur chaque flanc : la lumière passe par les yeux
    K.in('slide');
    deux(1.66, (x, s) => {
      const y = 5.3, f = 12.6; // prettier-ignore
      K.ex('steel', [[f, y + 1.55], [f + 0.95, y + 1.2], [f + 1.15, y + 0.2], [f + 0.7, y - 0.9], [f, y - 1.75], [f - 0.7, y - 0.9], [f - 1.15, y + 0.2], [f - 0.95, y + 1.2]], 0.5, { x: x + s * 0.05, bev: 0.16, holes: [...[-1, 1].map((q) => ovale(f + q * 0.48, y + 0.35, 0.26, 0.36, 10).reverse()), ovale(f, y - 0.75, 0.16, 0.42, 10).reverse()] }); // prettier-ignore
      K.ex('acc', ovale(f, y - 0.1, 0.8, 1.1, 14), 0.2, { x: x - s * 0.1, bev: 0.02 });
    });
  },
  // des cubes qui dépassent ; ceux de la carcasse se détachent (vxG, vxD)
  voxel(K) {
    const r = rng(12), t = 0.72, C = ['acc', 'steel', 'skin', 'skin', 'dark', 'skin'], cube = (f, y, x, s, w) => K.bx(C[Math.floor(r() * 6)], f + 0.02, f + t - 0.02, y + 0.02, y + t - 0.02, w, { x: x + (s * w) / 2, bev: 0.05 }); // prettier-ignore
    K.in('slide');
    for (const s of [-1, 1]) for (const [a, b, d] of [[13, 18, 0.62], [8.5, 13, 0.34], [-5, -1.8, 0.4]]) for (let i = Math.floor(a / t); i * t < b - t; i++) for (let j = 5; j < 9; j++) if (r() < d * (i * t > 15 ? 1.3 : 1)) cube(i * t, j * t, s * 1.4, s, 0.24 + 0.55 * r() * r()); // prettier-ignore
    for (const s of [-1, 1]) {
      K.in(s < 0 ? 'vxG' : 'vxD');
      for (let i = 16; i < 25; i++) for (let j = 1; j < 4; j++) if (r() < 0.5) cube(i * t, j * t + 0.2, s * 1.42, s, 0.26 + 0.5 * r());
    }
    K.in('fixe');
  },
  // le cœur du garde-main brille ; trois anneaux de gyroscope tournent autour du canon, électron compris
  atome(K) {
    K.in('fixe');
    for (let f = 15.8; f < 35; f += 1.35) K.la('acc', [[f, 1.5], [f + 0.2, 1.78], [f + 0.6, 1.78], [f + 0.8, 1.5]], 4.8, { n: 20 });
    K.la('steel', [[49.6, 0.8], [50, 1.5], [51.4, 1.75], [52.8, 1.5], [53.2, 0.8]], 5);
    K.la('acc', [[51, 1.74], [51.1, 1.86], [51.7, 1.86], [51.8, 1.74]], 5);
    const anneau = (R) => [[51.25, R - 0.16], [51.25, R + 0.12], [51.55, R + 0.12], [51.55, R - 0.16], [51.25, R - 0.16]]; // prettier-ignore
    K.in('an1');
    K.la('steel', anneau(3), 5, { n: 40 });
    K.ball('acc', 0.42, 51.4, 8.05, 0);
    K.in('an2');
    K.ex('acc', ovale(51.4, 5, 2.62, 2.62, 36), 0.2, { bev: 0.05, holes: [ovale(51.4, 5, 2.4, 2.4, 36).reverse()] });
    K.ball('steel', 0.36, 53.9, 5, 0);
    K.in('an3');
    K.la('steel', anneau(2.15).map(([f, r]) => [f, r * 0.98]), 5, { n: 36 });
    K.ball('acc', 0.34, 51.4, 2.85, 0);
    K.in('fixe');
    // bobines sur les flancs du boîtier
    deux(2.3, (x, s) => { K.pin('steel', 1.15, 9.9, 5, 0.34, { x: x - s * 0.06 }); K.pin('acc', 0.78, 9.9, 5, 0.4, { x }); K.pin('dark', 0.42, 9.9, 5, 0.46, { x }); }); // prettier-ignore
  },
  // stalactites, congères et cristaux
  blizzard(K) {
    const r = rng(5), pic = (f, y, l, w, x = 0) => K.ex('steel', [[f - w, y], [f + w, y], [f + w * 0.5, y - l * 0.45], [f + 0.05, y - l], [f - w * 0.55, y - l * 0.4]], w * 1.5, { x, bev: w * 0.5 }); // prettier-ignore
    K.in('fixe');
    for (let f = 27.6; f < 33; f += 0.85) pic(f, 2.75, 1 + 2.4 * r() * r(), 0.3 + 0.16 * r(), (r() - 0.5) * 1.6);
    for (let f = 45.4; f < 56; f += 0.9) pic(f, 4.4, 0.7 + 2.1 * r() * r(), 0.24 + 0.14 * r());
    for (let i = 0; i < 8; i++) pic(-17.6 - i * 0.92, 2.6 - i * 0.78, 0.8 + 1.7 * r(), 0.28 + 0.14 * r(), (r() - 0.5) * 1);
    // la neige tassée sur la crosse, le garde-main et le guidon
    const neige = (f1, f2, y, w, h) => { const L = [[f1, y - 0.3]]; for (let f = f1; f <= f2 + 0.01; f += (f2 - f1) / 11) L.push([f, y + h * (0.35 + 0.65 * r()) * Math.sin(Math.PI * Math.min(1, Math.max(0.06, (f - f1) / (f2 - f1)))) ** 0.4]); L.push([f2, y - 0.3]); K.ex('acc', L.reverse(), w, { bev: 0.3 }); }; // prettier-ignore
    neige(-26.6, -15.2, 7.3, 2.5, 0.7);
    neige(15.4, 31.6, 7.1, 2.7, 0.75);
    neige(34.2, 36.2, 6.3, 1.7, 0.6);
    // des cristaux à six pans percent le boîtier
    deux(2, (x, s) => { for (const [f, y, a, l, w] of [[-6.6, 3.6, 2.5, 3.2, 0.5], [-6.2, 3.2, 2.05, 2.2, 0.4], [-6.8, 4.2, 2.9, 2.4, 0.36], [11, 3.4, 0.6, 2.6, 0.44], [10.8, 3, 0.15, 1.9, 0.36], [11.2, 3.8, 1.05, 1.9, 0.32]]) { const c = Math.cos(a), q = Math.sin(a), P = (u, v) => [f + c * u - q * v, y + q * u + c * v]; K.ex('steel', [P(0, -w), P(l * 0.75, -w), P(l, 0), P(l * 0.75, w), P(0, w)], w * 1.5, { x: x + s * 0.14, bev: w * 0.42 }); } }); // prettier-ignore
  },
  /* À gauche, un scarabée sur le boîtier : ses élytres s'ouvrent (elH, elB). À droite, le même, ailes déployées, sur la crosse.
     Des colliers d'or autour du canon, un cobra dressé devant le tube. */
  pharaon(K) {
    K.in('fixe');
    for (const f of [15, 41.4, 43.6]) K.la('steel', [[f, 1.3], [f, 1.85], [f + 0.3, 2], [f + 1, 2], [f + 1.3, 1.85], [f + 1.3, 1.3]], 5.9, { n: 26 });
    for (let i = 0; i < 10; i++) { K.tourne = [(i / 10) * PI2, 0.059]; K.pin('acc', 0.3, 42.05, 7.95, 0.22, { up: true }); } // prettier-ignore
    K.tourne = null;
    const corps = (f, y, x, s, k) => {
      K.ex('steel', ovale(f - 1 * k, y, 2.5 * k, 1.75 * k, 26), 0.5, { x, bev: 0.18 });
      K.ex('acc', ovale(f + 1.35 * k, y, 0.85 * k, 1.35 * k, 18), 0.62, { x: x + s * 0.12, bev: 0.24 }); // corselet
      K.ex('steel', [[f + 2 * k, y - 0.8 * k], [f + 2.9 * k, y - 0.95 * k], [f + 2.5 * k, y - 0.35 * k], [f + 3.15 * k, y], [f + 2.5 * k, y + 0.35 * k], [f + 2.9 * k, y + 0.95 * k], [f + 2 * k, y + 0.8 * k]], 0.44, { x: x + s * 0.06, bev: 0.12 }); // prettier-ignore
      for (const q of [-1, 1]) for (const [a, b, c, d] of [[1.4, 1.2, 2.6, 2.1], [-0.4, 1.7, 0, 2.7], [-1.8, 1.5, -2.8, 2.5]]) K.ex('steel', ruban([[f + a * k, y + q * b * k], [f + ((a + c) / 2) * k, y + q * (d - 0.1) * k], [f + c * k, y + q * d * k]], 0.36 * k, 0.16 * k), 0.26, { x, bev: 0.08 }); // pattes
    };
    const elytre = (f, y, x, s, k, q) => { K.ex('acc', [[f + 0.5 * k, y + q * 0.08], ...ovale(f - 1 * k, y + q * 0.08, 2.3 * k, 1.55 * k, 14, 0.75, Math.PI).map(([a, b]) => [a, y + q * (b - y)]), [f - 3.2 * k, y + q * 0.08]].sort(() => 0), 0.42, { x: x + s * 0.34, bev: 0.18 }); for (const e of [0.5, 0.95]) K.ex('gold', ruban([[f - 0.2 * k, y + q * e * k], [f - 1.6 * k, y + q * e * k], [f - 2.6 * k, y + q * e * 0.7 * k]], 0.12, 0.06), 0.1, { x: x + s * 0.56, bev: 0.02 }); }; // prettier-ignore
    corps(3.6, 3.6, -2.3, -1, 1);
    K.in('elH');
    elytre(3.6, 3.6, -2.3, -1, 1, 1);
    K.in('elB');
    elytre(3.6, 3.6, -2.3, -1, 1, -1);
    K.in('fixe');
    const [f, y] = [-17.6, 2.6];
    corps(f, y, 1.9, 1, 0.8);
    for (const q of [-1, 1]) elytre(f, y, 1.9, 1, 0.8, q);
    // les ailes : trois rangs de plumes, en éventail
    for (const q of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const a = 0.1 + i * 0.2, l = 1.4 + j * 1.25, F = f - 0.2 - l * Math.sin(a) * (q < 0 ? 0.9 : 0.8) - 1.2, Y = y + q * (1 + l * Math.cos(a) * 0.72); if (Y > 6 || Y < -2.4 + (f - F) * -0.42) continue; K.ex(['steel', 'acc', 'steel'][j], ovale(F, Y, 0.62, 0.34, 10), 0.24 - j * 0.04, { x: 1.86, bev: 0.08 }); } // prettier-ignore
    K.ex('gold', ruban([[53.4, 1.6], [55, 1.1], [56.4, 1.5], [56.9, 2.6], [56.3, 3.5], [57, 4.05], [58.2, 3.9]], 0.7, 0.5), 0.7, { bev: 0.26 }); // cobra
    K.ex('acc', [[56.2, 1.7], [57.1, 2], [57.4, 2.9], [56.9, 3.5], [56.1, 3], [55.9, 2.2]], 1.9, { bev: 0.34 });
    deux(0.36, (x) => K.ball('acc', 0.13, 57.5, 4.15, x));
  },
  // une aile de papillon sur chaque flanc, repliée vers l'arrière ; elles s'ouvrent (ailG, ailD)
  morpho(K) {
    const H = [[23.4, 3.3], [21, 5.2], [17.6, 6.5], [13.4, 7.2], [10.8, 7], [10.6, 6.1], [12, 4.6], [14.2, 3.3], [17, 2.6], [20.6, 2.5]], // l'aile du haut
      B = [[22.6, 2.9], [19, 2.7], [15.2, 2.8], [12, 2.4], [10.4, 1], [10.8, -0.8], [12.6, -1.9], [15.4, -1.7], [18.8, -0.3], [21.6, 1.6]]; // prettier-ignore
    const dans = (L, k) => { const c = L.reduce((a, p) => [a[0] + p[0] / L.length, a[1] + p[1] / L.length], [0, 0]); return L.map(([f, y]) => [c[0] + (f - c[0]) * k, c[1] + (y - c[1]) * k]); }; // prettier-ignore
    deux(2.42, (x, s) => {
      K.in(s < 0 ? 'ailG' : 'ailD');
      for (const [L, q] of [[B, 0], [H, 0.16]]) { // prettier-ignore
        K.ex('dark', L, 0.12, { x: x + s * q, bev: 0.04 });
        K.ex('skin', dans(L, 0.86), 0.1, { x: x + s * (q + 0.07), bev: 0.03 });
      }
      for (const [a, b] of [[13.2, 6.3], [11.8, 5.6], [14.8, 6.55], [12, 0.2], [12.6, -0.9], [14.4, -1.1]]) K.pin('steel', 0.24, a, b, 0.14, { x: x + s * (b > 3 ? 0.27 : 0.12) });
      K.in('fixe');
      K.la('dark', [[17.6, 0], [18.4, 0.34], [21, 0.5], [23.6, 0.42], [24.6, 0.55], [25.4, 0.36], [25.8, 0]], 2.9, { x: x - s * 0.02, n: 12 }); // le corps
      for (const y of [3.5, 2.4]) K.ex('acc', ruban([[25.4, 2.9], [27, y], [28.6, y + (y > 3 ? 0.5 : -0.5)]], 0.14, 0.08), 0.12, { x: x + s * 0.08, bev: 0.03 });
      for (let i = 0; i < 4; i++) K.pin('acc', 0.2, 18.8 + i * 0.95, 2.9, 0.16, { x: x + s * 0.44 });
    });
    // des ailettes le long du canon, comme des écailles qui poussent
    for (let i = 0; i < 7; i++) for (const q of [-1, 1]) K.ex('skin', [[52 + i * 4.6, 5.2 + q * 0.9], [55.4 + i * 4.6, 5.2 + q * 0.9], [51 + i * 4.6, 5.2 + q * (2.1 - i * 0.12)]], 0.2, { bev: 0.05 });
  },
};
