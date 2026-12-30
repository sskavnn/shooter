/* Finitions d'armes. Chaque finition est un dessin composé pour l'arme entière, de la crosse à la bouche, et non un motif
   répété. On peint en centimètres (f vers l'avant, y vers le haut) deux images à la fois : la couleur, et la matière
   (rugosité, métal, lumière). Le reste se fait au pixel : arêtes usées jusqu'au métal, reflets, animation des légendaires.
   Tout est dessiné ici, rien n'est repris d'un autre jeu. Une finition ne change que l'apparence. */
import * as THREE from 'three';
import { PEINTURE } from './secret.js';
import { COMMUNES, SUITE } from './peintures.js';
import { EXCLU } from './exclusives.js';
import { LOT } from './nouveautes.js';
import { LOT2 } from './nouveautes-2.js';
import { LOT3 } from './nouveautes-3.js';

export const RARITY = [
  { n: 'Origine', c: '#7fa6c4' },
  { n: 'Commune', c: '#5fb4e8', odds: 60.9, back: 15 },
  { n: 'Rare', c: '#4f7bff', odds: 26, back: 30 },
  { n: 'Épique', c: '#b04dff', odds: 9, back: 60 },
  { n: 'Légendaire', c: '#ffc21f', odds: 3, back: 200 },
  { n: 'Collection', c: '#1fe39a', odds: 1, back: 600 }, // un modèle à part, et le personnage qui va avec
  { n: 'Secrète', c: '#ffd9a0', odds: 0.1, back: 0 }, // un skin par arme, les quatre d'un coup ; jamais montré avant d'être gagné
];
const PI2 = Math.PI * 2,
  rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647,
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  mix = (a, b, k) => a + (b - a) * k;
// matières usuelles : [rugosité, métal, lumière]
const MAT = [0.62, 0, 0],
  SATIN = [0.4, 0.05, 0],
  LAQUE = [0.16, 0.05, 0],
  NACRE = [0.22, 0.45, 0],
  OR = [0.2, 1, 0],
  ACIER = [0.3, 0.9, 0];

// r : 0 d'origine, 1 commune, 2 rare, 3 épique, 4 légendaire. sub : pièces secondaires, acc : détails
export const FINISH = [
  { n: 'Usine', r: 0 },
  { n: 'Menthe', r: 1, sub: '#0d4a5e', acc: '#ffffff', ...COMMUNES['Menthe'] },
  { n: 'Lilas', r: 1, sub: '#3a2d78', acc: '#ffe9ff', ...COMMUNES['Lilas'] },
  { n: 'Ardoise', r: 1, sub: '#171c22', acc: '#ff7a3c', ...COMMUNES['Ardoise'] },
  { n: 'Citron', r: 1, sub: '#1f2a16', acc: '#dff04a', ...COMMUNES['Citron'] },
  { n: 'Pêche', r: 1, sub: '#7a3a50', acc: '#fff6ee', ...COMMUNES['Pêche'] },
  {
    n: 'Vitesse',
    r: 2,
    teinte: '#8fa4c8',
    acc: '#ffffff',
    use: 0.8,
    draw(P) {
      P.fond(P.deg([0, '#0a2a6e'], [0.45, '#1670e8'], [0.8, '#35b8ff'], [1, '#c9f3ff']), [0.24, 0.55, 0]);
      const r = rng(5);
      for (let i = 0; i < 900; i++) P.point(P.f0 + r() * P.L, P.y0 + r() * P.H, 0.05 + r() * 0.07, '#bfe6ff', [0.2, 0.9, 0]); // paillettes
      // bandes couchées qui s'affinent vers la bouche
      const b = (f, w, c, m = LAQUE) => P.forme((x) => P.poly(x, [[f, P.y1 + 2], [f + w, P.y1 + 2], [f + w - P.H * 1.5, P.y0 - 2], [f - P.H * 1.5, P.y0 - 2]]), c, m); // prettier-ignore
      for (const [k, w, c] of [[0.5, 0.17, '#ffffff'], [0.7, 0.03, '#ffffff'], [0.75, 0.012, '#ffffff'], [0.9, 0.1, '#071b48'], [1.03, 0.022, '#ff4a2e'], [1.22, 0.05, '#ffffff'], [1.3, 0.015, '#ffffff']]) b(P.f0 + k * P.L, w * P.L, c); // prettier-ignore
    },
  },
  {
    n: 'Vagues',
    r: 2,
    teinte: '#7f97b8',
    acc: '#eafcff',
    draw(P) {
      P.fond('#e6fbff', SATIN);
      const C = ['#bdeef5', '#6fd3e6', '#2ba3d8', '#1566ad', '#0a3a78', '#06234f'];
      C.forEach((c, i) => {
        const h = (f) => P.y1 - P.H * (0.12 + i * 0.13) + Math.sin(((f - P.f0) / P.L) * PI2 * (1.6 + i * 0.35) + i * 1.7) * P.H * 0.1 + ((f - P.f0) / P.L - 0.5) * P.H * 0.35 * (i % 2 ? 1 : -1);
        const trace = (x, d = 0) => { x.moveTo(P.f0 - 1, h(P.f0 - 1) + d); for (let f = P.f0 - 1; f <= P.f1 + 1; f += 0.4) x.lineTo(f, h(f) + d); }; // prettier-ignore
        P.forme((x) => { trace(x); x.lineTo(P.f1 + 1, P.y0 - 1); x.lineTo(P.f0 - 1, P.y0 - 1); x.closePath(); }, c, [0.3 - i * 0.03, 0.1, 0]); // prettier-ignore
        P.trait((x) => trace(x), '#ffffff', LAQUE, 0.34);
        // écume
        const r = rng(31 + i);
        for (let k = 0; k < 26; k++) { const f = P.f0 + r() * P.L; P.point(f, h(f) + 0.3 + r() * 1.5, 0.08 + r() * 0.2, '#ffffff', LAQUE); } // prettier-ignore
      });
    },
  },
  {
    n: 'Losanges',
    r: 2,
    sub: '#0f2740',
    acc: '#ffd257',
    draw(P) {
      P.fond('#123250', SATIN);
      // grands à la crosse, petits vers la bouche
      let f = P.f0 - 2,
        k = 0;
      while (f < P.f1 + 2) {
        const q = cl((f - P.f0) / P.L),
          w = mix(P.H * 0.3, P.H * 0.12, q),
          h = w * 1.7;
        for (let j = -4; j <= 4; j++) {
          const y = 1 + j * h + (k % 2 ? h / 2 : 0),
            c = (k + j * 2 + 40) % 7,
            los = (e) => (x) => P.poly(x, [[f, y + h / 2 - e], [f + w / 2 - e * 0.6, y], [f, y - h / 2 + e], [f - w / 2 + e * 0.6, y]]); // prettier-ignore
          P.forme(los(0), '#ffd257', OR);
          P.forme(los(0.28), c === 0 ? '#ffd257' : c % 3 === 0 ? '#f4fbff' : c % 2 ? '#1fb8a6' : '#16608a', c === 0 ? OR : c % 2 ? LAQUE : MAT);
        }
        f += w / 2;
        k++;
      }
    },
  },
  {
    n: 'Pastilles',
    r: 2,
    sub: '#4a1f7a',
    acc: '#ffe25a',
    draw(P) {
      P.fond(P.deg([0, '#5a24a8'], [0.45, '#e04fb4'], [1, '#ffb27a']), SATIN);
      // trame d'imprimeur : les points grossissent et passent d'une couleur à l'autre
      const s = P.H * 0.055;
      for (let j = 0; j * s * 0.87 < P.H + s; j++)
        for (let i = 0; i * s < P.L + s; i++) {
          const f = P.f0 + (i + (j % 2) / 2) * s,
            y = P.y0 + j * s * 0.87,
            q = cl((f - P.f0) / P.L + (y - P.y0 - P.H / 2) / P.L),
            a = 0.5 + 0.5 * Math.sin(q * 9.5 - 1.2);
          P.point(f, y, s * (0.1 + 0.37 * a), q > 0.62 ? '#ffffff' : q > 0.3 ? '#ffe25a' : '#ff7fd2', LAQUE);
        }
    },
  },
  {
    n: 'Carbone',
    r: 2,
    sub: '#0c0f13',
    acc: '#37e0ff',
    vernis: 1,
    draw(P) {
      P.fond('#101317', [0.34, 0.3, 0]);
      const s = 0.46;
      for (let j = 0; j * s < P.H + s; j++)
        for (let i = 0; i * s < P.L + s; i++) {
          const o = (i + j) % 4 < 2,
            f = P.f0 + i * s,
            y = P.y0 + j * s;
          P.forme((x) => x.rect(f, y, s * 0.94, s * 0.94), o ? '#3a434d' : '#1b2026', o ? [0.3, 0.55, 0] : [0.5, 0.2, 0]);
        }
      // liseré qui suit la ligne de l'arme, avec un décroché
      const c = P.f0 + P.L * 0.46;
      for (const [d, w, q] of [[0, 0.42, '#37e0ff'], [-0.75, 0.14, '#37e0ff']])
        P.trait((x) => { x.moveTo(P.f0 - 1, 5.4 + d); x.lineTo(c, 5.4 + d); x.lineTo(c + 3, 3.1 + d); x.lineTo(P.f1 + 1, 3.1 + d); }, q, [0.3, 0, 0.5], w); // prettier-ignore
    },
  },
  {
    n: 'Circuit',
    r: 3,
    teinte: '#6f8f86',
    acc: '#5dffc0',
    lum: 2.2,
    // des impulsions courent le long des pistes, de la crosse vers la bouche
    fx: `float on = leG; float q = fract(cm.x * 0.028 - uT * 0.55 + floor(cm.y * 0.45) * 0.37);
leG = on * (0.22 + 1.5 * smoothstep(0.72, 0.98, q) * (1.0 - smoothstep(0.98, 1.0, q)));`,
    draw(P) {
      P.fond(P.deg([0, '#04201c'], [0.6, '#0a3a33'], [1, '#062a25']), [0.42, 0.35, 0]);
      const r = rng(77),
        g = 0.9;
      for (let i = 0; i < 46; i++) P.forme((x) => x.rect(P.f0 + r() * P.L, P.y0 + r() * P.H, 1.4 + r() * 4.5, 0.7 + r() * 1.4), '#0f4d43', [0.55, 0.2, 0]); // prettier-ignore
      const n = Math.round(P.L * 0.75);
      for (let k = 0; k < n; k++) {
        let f = P.f0 + Math.round((r() * P.L) / g) * g,
          y = P.y0 + Math.round((r() * P.H) / g) * g;
        const L = [[f, y]];
        for (let i = 0; i < 4; i++) {
          f += g * (1 + Math.floor(r() * 6));
          L.push([f, y]);
          const d = (r() < 0.5 ? -1 : 1) * g * (1 + Math.floor(r() * 2));
          f += Math.abs(d);
          y += d;
          L.push([f, y]);
        }
        P.trait((x) => L.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))), '#5dffc0', [0.3, 0.2, 1], 0.17);
        P.point(L[0][0], L[0][1], 0.36, '#5dffc0', [0.3, 0.2, 1]);
        P.point(L[0][0], L[0][1], 0.17, '#04201c', MAT);
        P.point(f, y, 0.3, '#eafff6', [0.3, 0.2, 1]);
      }
      // une puce sur le boîtier
      const c = P.id === 'pistolet' ? 11 : 2;
      P.forme((x) => x.rect(c - 2.4, 3.2, 4.8, 3), '#06110f', [0.3, 0.3, 0]);
      P.trait((x) => x.rect(c - 2.4, 3.2, 4.8, 3), '#5dffc0', [0.3, 0.2, 1], 0.14);
    },
  },
  {
    n: 'Écailles',
    r: 3,
    teinte: '#8d86b4',
    acc: '#ffe2a0',
    // la couleur tourne avec l'angle du regard, comme une carapace
    fx: `float fr = pow(max(0.0, 1.0 - abs(dot(nv, vv))), 1.4); vec3 tour = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + fr * 1.1 + cm.x * 0.012));
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.45 + tour * 0.62, (1.0 - step(0.95, leM)) * (0.25 + 0.6 * fr));`,
    draw(P) {
      P.fond('#150a38', [0.3, 0.5, 0]);
      // de grandes écailles à la crosse, de plus en plus fines vers la bouche ; chacune recouvre la suivante
      const L = [];
      for (let f = P.f1 + 2, k = 0; f > P.f0 - 4; k++) {
        const s = mix(P.H * 0.075, P.H * 0.17, cl((P.f1 - f) / P.L));
        for (let y = P.y0 - s + (k % 2) * s * 0.62; y < P.y1 + s; y += s * 1.24) L.push([f, y, s]);
        f -= s * 0.62;
      }
      for (const [f, y, s] of L) {
        const q = cl((f - P.f0) / P.L);
        P.point(f, y, s * 0.76, '#ffe2a0', OR);
        P.point(f - s * 0.05, y, s * 0.68, P.rad(f + s * 0.3, y, 0, s * 0.95, `hsl(${165 + q * 120},85%,64%)`, `hsl(${190 + q * 120},80%,20%)`), [0.18, 0.55, 0]);
      }
    },
  },
  {
    n: 'Relief',
    r: 3,
    teinte: '#9fb4b0',
    acc: '#0f8f86',
    // courbes de niveau calculées au pixel : le terrain respire lentement
    fx: `vec2 rp = cm * vec2(0.085, 0.12); float rh = bruit3(vec3(rp, uT * 0.05)) * 1.5 + bruit3(vec3(rp * 2.3 + 7.0, uT * 0.07)) * 0.5; float rv = rh * 8.5;
float rd = abs(fract(rv) - 0.5) / max(fwidth(rv), 1e-4); float gros = step(0.5, fract(rv * 0.2)) ; float li = 1.0 - smoothstep(0.7, 1.7 + gros * 0.6, rd);
vec3 pays = mix(vec3(0.05, 0.42, 0.42), mix(vec3(0.62, 0.93, 0.8), vec3(1.0, 0.98, 0.92), smoothstep(0.95, 1.4, rh)), smoothstep(0.5, 0.95, rh));
diffuseColor.rgb = mix(pays * pays, vec3(0.9, 0.72, 0.36), li); leM = mix(0.05, 1.0, li); leR = mix(0.42, 0.2, li);`,
    draw: (P) => P.fond('#cfeee4', SATIN),
  },
  {
    n: 'Cubes',
    r: 3,
    sub: '#1d0f3d',
    acc: '#ffffff',
    lum: 1.1,
    // une vague de lumière allume les faces du dessus
    fx: `leG *= smoothstep(0.55, 1.0, sin(cm.x * 0.16 + cm.y * 0.1 - uT * 1.7)) ;`,
    draw(P) {
      const C = [['#ffe25a', '#d39b12', '#7a4f06'], ['#8df0ff', '#1f9fd6', '#0d4279'], ['#ff9ad5', '#c03a94', '#5e1458'], ['#ffffff', '#9fb0dd', '#4a5590']];
      for (let f = P.f0 - 3, i = 0; f < P.f1 + 4; i++) {
        const s = mix(P.H * 0.1, P.H * 0.058, cl((f - P.f0) / P.L)),
          w = s * 0.866;
        for (let j = -1; j * s * 1.5 < P.H + s * 2; j++) {
          const a = f + (j % 2 ? w : 0),
            b = P.y0 + j * s * 1.5,
            c = C[(i * 5 + j * 3 + 40) % 4];
          P.forme((x) => P.poly(x, [[a, b + s], [a + w, b + s / 2], [a, b], [a - w, b + s / 2]]), c[0], [0.3, 0, 1]);
          P.forme((x) => P.poly(x, [[a - w, b + s / 2], [a, b], [a, b - s], [a - w, b - s / 2]]), c[1], [0.45, 0.1, 0]);
          P.forme((x) => P.poly(x, [[a + w, b + s / 2], [a, b], [a, b - s], [a + w, b - s / 2]]), c[2], [0.6, 0.1, 0]);
        }
        f += w * 2;
      }
    },
  },
  {
    n: 'Prisme',
    r: 4,
    leg: 'prisme',
    teinte: '#e8ecff',
    acc: '#ffffff',
    dark: ['#cfd6f2', 0.22, 0.7],
    steel: ['#ffffff', 0.08, 1],
    use: 0,
    lum: 1,
    // cristal taillé : chaque facette a sa propre inclinaison et renvoie sa couleur selon l'angle
    fx: `vec4 ge = gemme(cm * vec2(0.23, 0.27)); vec3 pn = normalize(nv + (ge.xyz - 0.5) * 0.95); float an = dot(pn, vv);
float te = an * 1.15 + ge.x * 0.3 + cm.x * 0.007 + uT * 0.04; vec3 sp = vec3(0.7, 0.72, 0.9) + vec3(0.3, 0.27, 0.12) * cos(6.2832 * (vec3(1.0, 1.0, 0.8) * te + vec3(0.02, 0.36, 0.6)));
float ec = pow(max(0.0, sin(ge.y * 60.0 + uT * 1.1 + an * 8.0)), 18.0);
diffuseColor.rgb = mix(sp * sp * (0.55 + 0.6 * ge.z), vec3(1.0), ge.w * 0.75); leM = 0.42; leR = mix(0.05, 0.2, ge.z); leE += sp * ec * 0.9 + sp * 0.1 + vec3(0.75, 0.9, 1.0) * ge.w * 0.22;`,
    normale: `{ vec4 gb = gemme(vCm * vec2(0.23, 0.27)); normal = normalize(normal + (gb.xyz - 0.5) * 0.45); }`,
    draw: (P) => P.fond('#ffffff', LAQUE),
  },
  {
    n: 'Dorure',
    r: 4,
    leg: 'dorure',
    teinte: '#ffffff',
    acc: '#ffb545',
    dark: ['#1a1410', 0.25, 0.6],
    steel: ['#ffb84a', 0.2, 0.55, { emissive: '#ff9a20', emissiveIntensity: 0.16 }],
    use: 0,
    vernis: 1,
    // un éclat parcourt la gravure de temps en temps
    fx: `float gl = smoothstep(0.0, 1.0, 1.0 - abs(fract(cm.x * 0.0085 + cm.y * 0.006 - uT * 0.16) - 0.5) * 26.0);
leE += diffuseColor.rgb * leM * gl * 1.6; leR = mix(leR, 0.1, gl * leM);`,
    draw(P) {
      P.fond('#07080d', [0.14, 0.05, 0]);
      const or = P.degV('#ffdf8a', '#f0a63a', '#c97a1c'),
        ligne = (L, w) => { for (let i = 1; i < L.length; i++) P.trait((x) => { x.moveTo(...L[i - 1]); x.lineTo(...L[i]); }, or, OR, w(i / L.length)); }, // prettier-ignore
        feuille = (f, y, a, s) => { const c = Math.cos(a) * s, q = Math.sin(a) * s; P.forme((x) => { x.moveTo(f, y); x.quadraticCurveTo(f + c * 0.45 - q * 0.42, y + q * 0.45 + c * 0.42, f + c, y + q); x.quadraticCurveTo(f + c * 0.55 + q * 0.12, y + q * 0.55 - c * 0.12, f, y); }, or, OR); }; // prettier-ignore
      // fond guilloché très fin, puis des rinceaux en bandes : une volute, sa contre-volute, et ainsi de suite
      for (let f = P.f0 - P.H; f < P.f1; f += 0.42) P.trait((x) => { x.moveTo(f, P.y0); x.lineTo(f + P.H, P.y1); }, '#3a2a10', [0.35, 0.8, 0], 0.05); // prettier-ignore
      for (const [y, R_, dec] of [[4.55, 1.95, 0], [-1.2, 2.5, 1.3], [-7.4, 2.7, 0.5]])
        for (let f = P.f0 + dec, k = 0; f < P.f1 + R_; f += R_ * 2.02, k++) {
          const t = k % 2 ? 1 : -1,
            L = [];
          for (let i = 0; i <= 60; i++) {
            const q = i / 60,
              a = Math.PI + t * q * 10.4,
              r = R_ * 0.93 * (1 - q) ** 0.8 + 0.1;
            L.push([f + Math.cos(a) * r, y + Math.sin(a) * r]);
          }
          ligne(L, (q) => 0.4 * (1 - q * 0.55));
          P.point(...L[60], 0.36, or, OR);
          for (const i of [6, 13, 20, 28]) { const a = Math.PI + t * (i / 60) * 10.4; feuille(L[i][0], L[i][1], a - t * 0.5, R_ * (0.42 - i * 0.006)); feuille(L[i][0], L[i][1], a + Math.PI + t * 0.9, R_ * 0.24); } // prettier-ignore
          // la tige passe d'une volute à la suivante
          P.trait((x) => { x.moveTo(f - R_, y); x.bezierCurveTo(f - R_, y + t * R_ * 1.25, f + R_, y + t * R_ * 1.25, f + R_ * 1.02, y); }, or, OR, 0.26); // prettier-ignore
        }
      for (const y of [7.05, 1.95]) P.trait((x) => { x.moveTo(P.f0, y); x.lineTo(P.f1, y); }, or, OR, 0.16); // prettier-ignore
    },
  },
  {
    n: 'Abysse',
    r: 4,
    leg: 'abysse',
    teinte: '#8fa8d8',
    acc: '#59f0ff',
    dark: ['#0a1c3c', 0.2, 0.6],
    steel: ['#9fe9ff', 0.12, 0.9],
    use: 0,
    vernis: 1,
    lum: 2.4,
    // l'eau bouge : les lueurs ondulent, des reflets de surface glissent, le plancton remonte
    fx: `vec2 dv = vec2(sin(cm.y * 0.7 + uT * 1.3) * 0.0022, sin(cm.x * 0.35 + uT * 0.9) * 0.012); vec4 m2 = texture2D(uM, vMapUv + dv);
leG = m2.b * (0.75 + 0.35 * sin(uT * 1.6 + cm.x * 0.12)); diffuseColor.rgb = texture2D(map, vMapUv + dv).rgb * uTeinte;
float ca = caustique(cm * 0.16, uT * 0.55); leE += vec3(0.1, 0.55, 0.9) * ca * 0.3;
vec2 pg = cm * 1.05 + vec2(sin(uT * 0.4) * 0.6, -uT * 0.75); vec2 pc = floor(pg), pf = fract(pg) - 0.5; float ph = h21(pc);
leE += vec3(0.5, 0.95, 1.0) * step(0.8, ph) * smoothstep(0.17, 0.0, length(pf - (vec2(h21(pc + 3.1), h21(pc + 7.7)) - 0.5) * 0.6)) * (0.4 + 0.6 * sin(uT * 2.0 + ph * 40.0));`,
    draw(P) {
      P.fond(P.deg([0, '#020617'], [0.35, '#06245c'], [0.62, '#0a4f97'], [1, '#04153c']), [0.14, 0.25, 0]);
      const r = rng(9),
        meduse = (f, y, s, c, a) => {
          P.x.save();
          P.m.save();
          for (const x of [P.x, P.m]) { x.translate(f, y); x.rotate(a); } // prettier-ignore
          // bras, puis cloche en couches de lumière
          for (let k = -3; k <= 3; k++) P.trait((x) => { x.moveTo(k * s * 0.24, 0); for (let q = 1; q < 22; q++) x.lineTo(k * s * (0.24 + q * 0.006) + Math.sin(q * 0.62 + k * 1.3) * s * 0.07 * (q / 10), -q * s * (0.13 + (3 - Math.abs(k)) * 0.018)); }, c, [0.2, 0, 0.42], s * (k % 2 ? 0.03 : 0.06)); // prettier-ignore
          for (const [e, m] of [[1, 0.28], [0.8, 0.45], [0.5, 0.8]]) P.forme((x) => { x.moveTo(-s * e, 0); x.bezierCurveTo(-s * e, s * 1.25 * e, s * e, s * 1.25 * e, s * e, 0); for (let k = 0; k < 6; k++) x.quadraticCurveTo(s * e * (1 - (k + 0.5) / 3), -s * 0.16, s * e * (1 - (k + 1) / 3), 0); }, c, [0.15, 0, m]); // prettier-ignore
          P.x.restore();
          P.m.restore();
        };
      const S = P.id === 'pistolet' ? [[12.5, 4.1, 1.7, '#59f0ff', -0.5], [3, 4.3, 1.2, '#ff86ee', 0.3], [-1.5, -5, 1.6, '#59f0ff', 0.4]] : [[P.f0 + P.L * 0.1, 1.5, 3, '#59f0ff', 0.5], [2.5, 4.4, 2.3, '#ff86ee', -0.6], [P.f0 + P.L * 0.27, 0.5, 1.6, '#8dfcff', -0.3], [-6, 3.8, 1.5, '#59f0ff', 0.5], [17, 4, 1.9, '#59f0ff', -0.9], [26, 3.4, 1.4, '#ff86ee', 0.6], [34, 4, 1.6, '#59f0ff', -0.7]]; // prettier-ignore
      for (const q of S) meduse(...q);
      for (let i = 0; i < P.L * 5; i++) P.point(P.f0 + r() * P.L, P.y0 + r() * P.H, 0.03 + r() * r() * 0.16, '#c8faff', [0.2, 0, 0.3 + r() * 0.7]);
    },
  },
  {
    n: 'Contretemps',
    r: 5,
    leg: 'contretemps',
    modele: true,
    sub: '#2a3138',
    acc: '#5cffc0',
    dark: ['#14181d', 0.32, 0.55],
    steel: ['#dfe7ea', 0.14, 0.95],
    use: 0,
    vernis: 1,
    lum: 1.6,
    // une onde traverse la céramique à chaque seconde, comme une trotteuse
    fx: `float bat = fract(uT * 0.5), on = 1.0 - smoothstep(0.0, 5.0, abs(cm.x + 34.0 - bat * 150.0)); leE += vec3(0.05, 1.0, 0.6) * leG * on * 2.2 + vec3(0.1, 0.9, 0.6) * on * 0.05;`,
    draw(P) {
      P.fond(P.degV('#ffffff', '#f3f6f6', '#dfe6e8'), [0.13, 0.03, 0]);
      const fil = (L, c, w, t = [0.4, 0.2, 0]) => P.trait((x) => { L.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); }, c, t, w); // prettier-ignore
      // lignes de coque, puis une graduation de montre qui court d'un bout à l'autre
      for (let f = P.f0 + 3; f < P.f1; f += 11.5) fil([[f, P.y1], [f - 1.8, 6], [f + 1.4, 3], [f - 0.6, P.y0]], '#a9b4b9', 0.07); // prettier-ignore
      for (let f = Math.ceil(P.f0), i = 0; f < P.f1; f += 0.6, i++) for (const y of P.id === 'pistolet' ? [6.95, 2.9] : [7.55, 1.75]) fil([[f, y], [f, y - (i % 5 ? 0.26 : 0.6)]], i % 5 ? '#5b676e' : '#17c98a', i % 5 ? 0.05 : 0.11, i % 5 ? [0.4, 0.2, 0] : [0.3, 0, 0.7]); // prettier-ignore
      for (const [f, y] of P.id === 'pistolet' ? [[1.6, 5.1], [-3, -7]] : [[2.2, 4.4], [32, 4.4], [-20, 1], [58, 5]]) for (const r of [3.1, 4.6, 6.4]) P.trait((x) => x.arc(f, y, r, 0, 7), '#c3ccd0', [0.3, 0.1, 0], 0.06); // prettier-ignore
    },
  },
  PEINTURE,
  ...SUITE,
  ...EXCLU,
  ...LOT,
  ...LOT2,
  ...LOT3,
];

// ---------- peinture ----------
const css = ([a, b, c]) => `rgb(${Math.round(a * 255)},${Math.round(b * 255)},${Math.round(c * 255)})`;
/* Prépare les deux toiles pour une arme : B donne ses limites en centimètres [f0, f1, y0, y1].
   petit : les vignettes arrivent par dizaines ; peintes par le processeur, elles ne font pas attendre la carte graphique, donc le jeu. */
function peindre(f, id, B, W, H, petit) {
  const [f0, f1, y0, y1] = B,
    toile = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const x = c.getContext('2d', { willReadFrequently: petit });
      x.setTransform(w / (f1 - f0), 0, 0, -h / (y1 - y0), (-f0 * w) / (f1 - f0), (y1 * h) / (y1 - y0));
      x.lineCap = x.lineJoin = 'round';
      return x;
    },
    x = toile(W, H),
    m = toile(W / 2, H / 2),
    P = {
      x,
      m,
      id,
      f0,
      f1,
      y0,
      y1,
      L: f1 - f0,
      H: y1 - y0,
      forme(fn, c, t) {
        for (const [q, s] of [[x, c], [m, css(t)]]) { q.beginPath(); fn(q); q.fillStyle = s; q.fill(); } // prettier-ignore
      },
      trait(fn, c, t, w) {
        for (const [q, s] of [[x, c], [m, css(t)]]) { q.beginPath(); fn(q); q.lineWidth = w; q.strokeStyle = s; q.stroke(); } // prettier-ignore
      },
      fond: (c, t) => P.forme((q) => q.rect(f0 - 1, y0 - 1, f1 - f0 + 2, y1 - y0 + 2), c, t),
      point: (a, b, r, c, t) => r > 0 && P.forme((q) => q.arc(a, b, r, 0, 7), c, t),
      poly(q, L) {
        L.forEach(([a, b], i) => (i ? q.lineTo(a, b) : q.moveTo(a, b)));
        q.closePath();
      },
      deg(...S) {
        const g = x.createLinearGradient(f0, 0, f1, 0);
        S.forEach(([k, c]) => g.addColorStop(k, c));
        return g;
      },
      degV(...S) {
        const g = x.createLinearGradient(0, y1, 0, y0);
        S.forEach((c, i) => g.addColorStop(i / (S.length - 1), c));
        return g;
      },
      rad(a, b, r0, r1, c0, c1) {
        const g = x.createRadialGradient(a, b, r0, a, b, r1);
        g.addColorStop(0, c0);
        g.addColorStop(1, c1);
        return g;
      },
    };
  f.draw(P);
  const tex = (q, srgb) => {
    const t = new THREE.CanvasTexture(q.canvas);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    // des coordonnées de l'arme (50 cm sur 25 par unité) vers la toile
    t.repeat.set(50 / (f1 - f0), 25 / (y1 - y0));
    t.offset.set(-f0 / (f1 - f0), -y0 / (y1 - y0));
    return t;
  };
  return [tex(x, true), tex(m, false)];
}

// ---------- matière ----------
export const TPS = { value: 0 }; // temps partagé par toutes les finitions animées
const OUTILS = `
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float bruit3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
// facettes : le plan est découpé en cellules irrégulières, chacune avec sa valeur
vec4 cellule(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; vec2 id = i;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = vec2(h21(i + g), h21(i + g + 17.3)); vec2 r = g + o - f; float d = dot(r, r);
    if (d < a) { b = a; a = d; id = i + g; } else if (d < b) b = d; }
  return vec4(id, sqrt(b) - sqrt(a), 0.0); }
// pierre taillée : une table au centre de chaque cellule, une couronne de facettes autour ; w : arête
vec4 gemme(vec2 p) { vec4 c = cellule(p); vec2 o = c.xy + vec2(h21(c.xy), h21(c.xy + 17.3)), r = p - o; float n = 5.0 + floor(h21(c.xy + 4.0) * 3.0), a = (atan(r.y, r.x) / 6.2832 + h21(c.xy + 8.0)) * n, k = floor(a), l = length(r);
  float table = step(l * cos((fract(a) - 0.5) * 6.2832 / n), 0.2); vec2 id = c.xy * 7.0 + (table > 0.5 ? 99.0 : mod(k, n)); float e = min(c.z, table > 0.5 ? 1.0 : min(fract(a), 1.0 - fract(a)) * l * 6.2832 / n); e = min(e, abs(l * cos((fract(a) - 0.5) * 6.2832 / n) - 0.2));
  return vec4(h21(id + 1.7), h21(id + 5.1), h21(id + 9.4), 1.0 - smoothstep(0.004, 0.022, e)); }
float caustique(vec2 p, float t) { float s = 0.0; vec2 q = p; for (int i = 0; i < 3; i++) { q += vec2(sin(q.y * 1.7 + t), cos(q.x * 1.9 - t * 0.8)) * 0.55; s += abs(sin(q.x * 1.3) * sin(q.y * 1.5)); } return pow(max(0.0, 1.0 - s / 3.0), 5.0); }
`;
/* Branche la peinture sur une matière standard. use : usure des arêtes, de 0 à 1 ; decoupe : code du viseur (fusil). */
export function peau(mat, { mask, fx = '', trouble = '', sens = null, bords = [0, 1], normale = '', lum = 1, use = 1, optique = null, cle = '', vif = 0 }) {
  const u = { uV: { value: vif }, uM: { value: mask }, uT: TPS, uLum: { value: lum }, uUse: { value: use }, uTeinte: { value: mat.color } };
  /* Zones à lire (texte, numéro) : [centre, demi-largeur]. Sur le flanc gauche l'image est vue à l'envers, on la retourne zone par zone.
     Toujours 14 places, celles en trop hors de l'arme : un autre modèle change les valeurs, pas le shader. */
  const Z = (sens || []).slice(0, 14);
  if (Z.length) ((u.uZones = { value: Array.from({ length: 14 }, (_, k) => new THREE.Vector2(...(Z[k] || [1e4, 0]))) }), (u.uBords = { value: new THREE.Vector2(bords[1] - bords[0], bords[3] - bords[2] || 1) }), (fx = `vec2 dt = vec2(0.0); ${trouble} float mg = 0.0;
if (vPg.x < 0.0) for (int i = 0; i < 14; i++) if (abs(cm.x - uZones[i].x) < uZones[i].y) mg = 2.0 * (uZones[i].x - cm.x);
vec2 vz = vMapUv + (vec2(mg, 0.0) + dt) / uBords; diffuseColor.rgb = textureGrad(map, vz, dFdx(vMapUv), dFdy(vMapUv)).rgb * uTeinte; mk = textureGrad(uM, vz, dFdx(vMapUv), dFdy(vMapUv)); leR = mk.r; leM = mk.g; leG = mk.b;
` + fx)); // prettier-ignore
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    optique?.(s);
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'attribute float aE; varying float vE; varying vec2 vCm; varying vec3 vPg;\nvoid main() { vE = aE; vCm = uv * vec2(50.0, 25.0); vPg = position;');
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'uniform sampler2D uM; uniform float uT, uLum, uUse, uV; uniform vec3 uTeinte; varying float vE; varying vec2 vCm; varying vec3 vPg;\n' + (Z.length ? 'uniform vec2 uZones[14], uBords;\n' : '') + OUTILS + 'void main() {')
      .replace('#include <map_fragment>', `#include <map_fragment>
  vec4 mk = texture2D(uM, vMapUv); float leR = mk.r, leM = mk.g, leG = mk.b; vec3 leE = vec3(0.0); vec2 cm = vCm; vec3 nv = normalize(vNormal), vv = normalize(vViewPosition);
  ${fx}
  float nu = bruit3(vPg * 95.0) * 0.6 + bruit3(vPg * 260.0) * 0.4;
  float us = uUse * vE * smoothstep(0.6, 0.67, nu);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.4, 0.42, 0.45), us); leR = mix(leR + (nu - 0.5) * 0.1, 0.34, us); leM = mix(leM, 0.95, us); leG *= 1.0 - us;
  float chaud = leM * smoothstep(0.12, 0.5, diffuseColor.r - diffuseColor.b);
  leE += diffuseColor.rgb * vec3(1.0, 0.72, 0.4) * chaud * (0.3 + 0.35 * pow(max(0.0, dot(nv, normalize(vv + vec3(0.2, 0.7, 0.1)))), 6.0)); diffuseColor.rgb *= mix(vec3(1.0), vec3(1.0, 0.8, 0.62), chaud);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(leR, 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(leM, 0.0, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normale)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += leE + diffuseColor.rgb * leG * uLum;'); // prettier-ignore
  };
  mat.userData.uV = u.uV;
  mat.customProgramCacheKey = () => 'peau' + cle + (optique ? 'o' : '');
  return mat;
}
/* Matières peintes d'une arme. petit : pour les vignettes de l'inventaire, toile quatre fois plus légère. */
export function peinture(i, id, B, { petit = false, optique = null } = {}) {
  const f = FINISH[i],
    k = petit ? 0.5 : 1,
    [map, mask] = peindre(f, id, B, (id === 'pistolet' ? 1024 : 2048) * k, (id === 'pistolet' ? 768 : 512) * k, petit),
    fait = (color, vif = f.vif) =>
      peau(new THREE.MeshPhysicalMaterial({ color, map, clearcoat: f.vernis ?? 0.35, clearcoatRoughness: f.vernis ? 0.05 : 0.22 }), {
        mask,
        fx: f.fx,
        trouble: f.trouble,
        sens: f.sens?.(id, B),
        bords: B,
        normale: f.normale,
        lum: f.lum ?? 0.8,
        use: f.use ?? 1,
        optique,
        cle: '' + i,
        vif,
      });
  return { skin: fait('#ffffff'), sub: f.sub ? null : fait(f.teinte || '#8090a4'), map, mask, fait };
}
