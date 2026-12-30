/* Finitions réservées à une seule arme, chacune sur un modèle d'après une arme réelle, et la collection Origami.
   Ici : le dessin, la lumière et les pièces ajoutées au modèle. Les gestes et les effets sont dans styles.js.
   arme : la seule arme qui peut la porter. sur : le modèle imposé, arme par arme (rien : celui choisi par le joueur).
   Les pièces ajoutées ne touchent ni la bouche, ni la visée, ni les prises de main. Centimètres : f vers l'avant, y vers le haut. */
import { pieces } from './secret.js';
const PI2 = Math.PI * 2,
  rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647,
  OR = [0.2, 0.9, 0],
  LAQ = [0.14, 0.05, 0];
// ---------- enseignes de cartes, centrées, taille 1 ----------
export const ENSEIGNE = {
  pique(x, f, y, s) {
    x.moveTo(f, y + s * 0.62);
    x.bezierCurveTo(f + s * 0.1, y + s * 0.32, f + s * 0.56, y + s * 0.14, f + s * 0.5, y - s * 0.16);
    x.bezierCurveTo(f + s * 0.44, y - s * 0.42, f + s * 0.12, y - s * 0.36, f + s * 0.06, y - s * 0.16);
    x.quadraticCurveTo(f + s * 0.08, y - s * 0.46, f + s * 0.24, y - s * 0.58);
    x.lineTo(f - s * 0.24, y - s * 0.58);
    x.quadraticCurveTo(f - s * 0.08, y - s * 0.46, f - s * 0.06, y - s * 0.16);
    x.bezierCurveTo(f - s * 0.12, y - s * 0.36, f - s * 0.44, y - s * 0.42, f - s * 0.5, y - s * 0.16);
    x.bezierCurveTo(f - s * 0.56, y + s * 0.14, f - s * 0.1, y + s * 0.32, f, y + s * 0.62);
  },
  coeur(x, f, y, s) {
    x.moveTo(f, y - s * 0.58);
    x.bezierCurveTo(f + s * 0.14, y - s * 0.24, f + s * 0.58, y - s * 0.02, f + s * 0.52, y + s * 0.28);
    x.bezierCurveTo(f + s * 0.46, y + s * 0.58, f + s * 0.08, y + s * 0.54, f, y + s * 0.26);
    x.bezierCurveTo(f - s * 0.08, y + s * 0.54, f - s * 0.46, y + s * 0.58, f - s * 0.52, y + s * 0.28);
    x.bezierCurveTo(f - s * 0.58, y - s * 0.02, f - s * 0.14, y - s * 0.24, f, y - s * 0.58);
  },
  trefle(x, f, y, s) {
    for (const [a, b] of [[0, 0.3], [-0.27, -0.08], [0.27, -0.08]]) { x.moveTo(f + s * (a + 0.26), y + s * b); x.arc(f + s * a, y + s * b, s * 0.26, 0, 7); } // prettier-ignore
    x.moveTo(f, y + s * 0.1);
    x.quadraticCurveTo(f + s * 0.06, y - s * 0.44, f + s * 0.24, y - s * 0.58);
    x.lineTo(f - s * 0.24, y - s * 0.58);
    x.quadraticCurveTo(f - s * 0.06, y - s * 0.44, f, y + s * 0.1);
  },
  carreau(x, f, y, s) {
    x.moveTo(f, y + s * 0.62);
    x.quadraticCurveTo(f + s * 0.16, y + s * 0.18, f + s * 0.44, y);
    x.quadraticCurveTo(f + s * 0.16, y - s * 0.18, f, y - s * 0.62);
    x.quadraticCurveTo(f - s * 0.16, y - s * 0.18, f - s * 0.44, y);
    x.quadraticCurveTo(f - s * 0.16, y + s * 0.18, f, y + s * 0.62);
  },
};
// texte à l'endroit, en centimètres
const lettre = (P, t, f, y, h, c, m, a = 0, police = '900 1px Georgia, "Times New Roman", serif') => {
  for (const [q, s] of [[P.x, c], [P.m, `rgb(${m.map((v) => Math.round(v * 255)).join(',')})`]]) { q.save(); q.translate(f, y); q.rotate(a); q.scale(h, -h); q.font = police; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = s; q.fillText(t, 0, 0.06); q.restore(); } // prettier-ignore
};
const tourneP = (P, f, y, a, fn) => {
  for (const x of [P.x, P.m]) { x.save(); x.translate(f, y); x.rotate(a); } // prettier-ignore
  fn();
  for (const x of [P.x, P.m]) x.restore();
};
const rect = (x, a, b, w, h, r) => x.roundRect(a - w / 2, b - h / 2, w, h, r);

export const EXCLU = [
  {
    n: 'Quinte',
    r: 4,
    leg: 'as',
    arme: 0,
    sur: [3],
    teinte: '#ffffff',
    acc: '#ffcf6a',
    dark: ['#15100f', 0.24, 0.5],
    steel: ['#f3c878', 0.18, 0.6, { emissive: '#ff9a20', emissiveIntensity: 0.1 }],
    use: 0,
    vernis: 1,
    lum: 1.5,
    // les enseignes s'allument l'une après l'autre, un reflet de feuille d'or passe
    fx: `float to = uT * 1.5, pl = floor((cm.x + 6.0) / 4.4), al = smoothstep(0.35, 1.0, cos(to - pl * 1.57)); leG *= 0.25 + 1.1 * al;
float gl = smoothstep(0.0, 1.0, 1.0 - abs(fract(cm.x * 0.02 + cm.y * 0.016 - uT * 0.2) - 0.5) * 14.0); leE += (diffuseColor.rgb * 0.9 + 0.05) * gl * (0.25 + leM);`,
    sens: () => [[-2.4, 4]],
    draw(P) {
      // dos de carte : treillis crème sur rouge, sur toute la carcasse
      P.fond(P.degV('#a80f2a', '#c2142f', '#8e0c24'), LAQ);
      for (let f = P.f0 - 24; f < P.f1 + 24; f += 1.1) for (const s of [-1, 1]) P.trait((x) => { x.moveTo(f, 3.1); x.lineTo(f + s * 18, -14); }, '#ffd9c4', [0.3, 0.05, 0], 0.075); // prettier-ignore
      for (let f = P.f0 - 24, i = 0; f < P.f1 + 24; f += 0.55, i++) for (let y = 3.1, j = 0; y > -14; y -= 0.519, j++) if ((i + j) % 2 === 0) P.point(f, y, 0.13, '#ffe9d6', [0.3, 0.05, 0]); // prettier-ignore
      // glissière : laque noire, filets d'or, les quatre enseignes
      P.forme((x) => x.rect(P.f0 - 1, 3.05, P.L + 2, 9), P.degV('#1c1520', '#0b080d'), [0.1, 0.1, 0]);
      for (const [y, w] of [[3.36, 0.13], [7.02, 0.12], [3.62, 0.045], [6.78, 0.045]]) P.trait((x) => { x.moveTo(P.f0, y); x.lineTo(P.f1, y); }, '#f0bb58', OR, w); // prettier-ignore
      const E = ['pique', 'coeur', 'trefle', 'carreau'];
      [[-3.4, 5.15, 2.5], [1, 5.15, 2.5], [5.4, 4.42, 1.15], [9.8, 4.42, 1.15], [15.9, 5.1, 2.1]].forEach(([f, y, s], i) => { const k = E[i % 4], r = i % 2; P.forme((x) => ENSEIGNE[k](x, f, y, s * 1.16), '#f0bb58', OR); P.forme((x) => ENSEIGNE[k](x, f, y, s), r ? '#ff2a44' : '#fff3dc', [0.16, 0.1, r ? 0.75 : 0.6]); }); // prettier-ignore
      for (const f of [3.2, 7.6, 12]) P.forme((x) => ENSEIGNE.carreau(x, f, 4.42, 0.5), '#f0bb58', OR);
      // poignée : l'as de pique, couché dans l'axe de la main
      tourneP(P, -2.55, -7.35, 0.24, () => {
        P.forme((x) => rect(x, 0, 0, 6.4, 9.2, 0.5), '#f0bb58', OR);
        P.forme((x) => rect(x, 0, 0, 6.1, 8.9, 0.45), P.degV('#fffaf0', '#f3e8d2'), [0.32, 0, 0]);
        P.trait((x) => rect(x, 0, 0, 5.4, 8.2, 0.35), '#1a1216', [0.3, 0, 0], 0.06);
        P.forme((x) => ENSEIGNE.pique(x, 0, 0.1, 3.6), '#14101a', [0.12, 0.1, 0]);
        P.forme((x) => ENSEIGNE.pique(x, 0, 0.12, 1.5), '#f0bb58', OR);
        for (const s of [1, -1]) { lettre(P, 'A', -1.95 * s, 3.1 * s, 1.3, '#14101a', [0.2, 0, 0], s > 0 ? 0 : Math.PI); P.forme((x) => ENSEIGNE.pique(x, -1.95 * s, 2.15 * s, 0.75 * s), '#14101a', [0.2, 0, 0]); } // prettier-ignore
      });
    },
  },
  {
    n: 'Orage',
    r: 4,
    leg: 'orage',
    arme: 1,
    sur: [0, 1],
    teinte: '#7d78a0',
    acc: '#a68bff',
    dark: ['#0b0a16', 0.34, 0.5],
    steel: ['#c9c6ec', 0.14, 0.9],
    use: 0,
    vernis: 0.8,
    lum: 4,
    lueur: 0.75,
    /* Les nuages roulent, et de temps en temps un éclair les éclaire de l'intérieur avant de courir le long de l'arme. */
    fx: `vec3 np = vec3(cm * vec2(0.11, 0.17), uT * 0.16); float n1 = bruit3(np + vec3(uT * 0.1, 0.0, 0.0)), n2 = bruit3(np * 2.6 + vec3(uT * 0.22, 3.0, 0.0)), nb = n1 * 0.62 + n2 * 0.38;
float zc = floor((cm.x + 40.0) / 15.0), th = uT * 1.7 + zc * 7.31, ts = floor(th), tf = fract(th), on = step(0.55, h21(vec2(ts, zc)));
float ec = on * (exp(-tf * 9.0) + 0.7 * step(0.2, tf) * exp(-(tf - 0.2) * 14.0));
vec3 nu1 = mix(vec3(0.004, 0.004, 0.014), vec3(0.05, 0.043, 0.13), smoothstep(0.32, 0.7, nb)); nu1 = mix(nu1, vec3(0.3, 0.28, 0.46), smoothstep(0.62, 0.86, nb) * 0.7); leR = 0.5;
diffuseColor.rgb = mix(nu1, diffuseColor.rgb, clamp(leG * 1.6 + leM, 0.0, 1.0)); float cz1 = (cm.x + 40.0) / 15.0 - zc - 0.5;
leE += vec3(0.62, 0.55, 1.0) * ec * smoothstep(0.35, 0.8, nb) * (1.0 - 1.6 * abs(cz1)) * 1.5; leG *= 0.03 + ec * 1.5;`,
    draw(P) {
      P.fond('#3a3466', [0.35, 0.05, 0]);
      const r = rng(23),
        eclair = (f, y, a, l, w, n = 0) => {
          const L = [[f, y]];
          let A = a;
          for (let k = 0; k < l; k++) {
            A = a + (r() - 0.5) * 1.9;
            f += Math.cos(A) * 1.25;
            y += Math.sin(A) * 0.95;
            L.push([f, y]);
            if (n < 2 && r() < 0.3) eclair(f, y, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), Math.floor(l * 0.4), w * 0.55, n + 1);
          }
          P.trait((x) => L.forEach(([p, q], i) => (i ? x.lineTo(p, q) : x.moveTo(p, q))), '#fff6c2', [0.2, 0, 1], w);
        };
      for (let f = P.f0; f < P.f1; f += 13) for (const y of [5.4, 1, -4]) eclair(f + r() * 5, y + (r() - 0.5) * 2, (r() - 0.5) * 0.5, 9, 0.24); // prettier-ignore
    },
  },
  {
    n: 'Vorace',
    r: 4,
    leg: 'vorace',
    arme: 2,
    sur: [0, 0, 1],
    teinte: '#9fd86a',
    acc: '#ff4fa0',
    dark: ['#0f3a24', 0.3, 0.1],
    steel: ['#e9f7c8', 0.22, 0.35],
    use: 0,
    vernis: 1,
    lum: 1.3,
    lueur: 0.5,
    // la sève pousse : une onde claire court dans les nervures, les taches de la gorge palpitent
    fx: `float sv = pow(max(0.0, sin(cm.x * 0.2 - uT * 2.4 + sin(cm.y * 0.8) * 0.6)), 8.0), rose = smoothstep(0.1, 0.4, diffuseColor.r - diffuseColor.g);
leG *= mix(0.12 + 1.3 * sv, 0.35 + 0.3 * sin(uT * 2.1 + cm.x * 0.5), rose); float fr = pow(max(0.0, 1.0 - abs(dot(nv, vv))), 3.0); leE += mix(vec3(0.35, 0.9, 0.15), vec3(1.0, 0.25, 0.6), rose) * fr * 0.35;`,
    draw(P) {
      P.fond(P.deg([0, '#0e5a34'], [0.4, '#1f9a45'], [0.75, '#3cc23e'], [1, '#a6e23a']), [0.22, 0, 0]);
      const r = rng(41),
        feuille = (f, y, l, a, c1, c2) =>
          tourneP(P, f, y, a, () => {
            const w = l * 0.36, corps = (x) => { x.moveTo(0, 0); x.bezierCurveTo(l * 0.2, w * 1.3, l * 0.7, w, l, 0); x.bezierCurveTo(l * 0.7, -w, l * 0.2, -w * 1.3, 0, 0); }; // prettier-ignore
            P.forme((x) => { x.save(); x.translate(0.12, -0.22); corps(x); x.restore(); }, '#07381f', [0.4, 0, 0]); // prettier-ignore
            P.forme(corps, c1, [0.2, 0, 0]);
            P.forme((x) => { x.moveTo(0, 0); x.bezierCurveTo(l * 0.2, w * 1.3, l * 0.7, w, l, 0); x.closePath(); }, c2, [0.2, 0, 0]); // prettier-ignore
            P.trait((x) => { x.moveTo(0, 0); x.lineTo(l * 0.96, 0); }, '#e6ffb0', [0.2, 0, 0.9], l * 0.028); // prettier-ignore
            for (let k = 1; k < 6; k++) for (const s of [-1, 1]) P.trait((x) => { x.moveTo(l * k * 0.14, 0); x.quadraticCurveTo(l * (k * 0.14 + 0.1), s * w * 0.4, l * (k * 0.14 + 0.2), s * w * (0.86 - k * 0.09)); }, '#d2f58a', [0.2, 0, 0.7], l * 0.014); // prettier-ignore
          });
      const C = [['#1b8a43', '#35b04a'], ['#2fae3f', '#6fd247'], ['#0f6e3c', '#1f9a4a'], ['#74cf3c', '#b9ec55']]; // prettier-ignore
      for (let f = P.f0 - 4; f < P.f1 + 2; f += 3.1) for (let y = P.y0 - 1; y < P.y1 + 2; y += 3.4) feuille(f + r() * 2, y + r() * 2, 5.5 + r() * 3.5, (r() - 0.5) * 1.3 + (r() < 0.3 ? 2.6 : 0.2), ...C[Math.floor(r() * 4)]); // prettier-ignore
      // gorge ouverte sur le boîtier : chair rose tachetée, deux rangées de dents
      const haut = (f) => 4.3 + 2.15 * Math.sin((Math.PI * (f + 8.6)) / 21.6) ** 0.7,
        bas = (f) => 4.1 - 2.3 * Math.sin((Math.PI * (f + 8.6)) / 21.6) ** 0.7,
        bord = (x, d) => { for (let i = 0; i <= 40; i++) { const f = -8.5 + i * 0.535; i ? x.lineTo(f, haut(f) + d) : x.moveTo(f, haut(f) + d); } for (let i = 40; i >= 0; i--) { const f = -8.5 + i * 0.535; x.lineTo(f, bas(f) - d); } x.closePath(); }; // prettier-ignore
      P.forme((x) => bord(x, 0.5), '#0a4a28', [0.25, 0, 0]);
      P.forme((x) => bord(x, 0.22), '#d6f56a', [0.2, 0, 0.12]);
      P.forme((x) => bord(x, 0), P.rad(2.2, 4.2, 0.5, 10, '#7a0f45', '#ff5fa8'), [0.12, 0, 0.1]);
      for (let i = 0; i < 70; i++) { const f = -7 + r() * 18.4, y = bas(f) + 0.3 + r() * (haut(f) - bas(f) - 0.6); P.point(f, y, 0.08 + r() * 0.2, '#ffd0e4', [0.15, 0, 0.9]); } // prettier-ignore
      for (let i = 0; i < 17; i++) { const f = -7.2 + i * 1.18; for (const [h, s] of [[haut, -1], [bas, 1]]) P.forme((x) => { x.moveTo(f - 0.42, h(f - 0.42)); x.quadraticCurveTo(f + 0.05, h(f) + s * 0.6, f + 0.16, h(f) + s * 1.25); x.quadraticCurveTo(f + 0.28, h(f) + s * 0.5, f + 0.42, h(f + 0.42)); x.closePath(); }, '#fffbe6', [0.2, 0, 0.15]); } // prettier-ignore
    },
  },
  {
    n: 'Corbeau',
    r: 4,
    leg: 'corbeau',
    arme: 3,
    teinte: '#8b8fa8',
    acc: '#ff2f4a',
    dark: ['#0b0c12', 0.3, 0.4],
    steel: ['#c4cbe0', 0.16, 0.9],
    use: 0,
    vernis: 0.7,
    lum: 1.1,
    lueur: 1.6,
    // plumage : noir de face, violet et vert d'eau en biais ; la lune respire
    fx: `float lu = smoothstep(0.25, 0.6, leG); vec2 bp = vec2(cm.x * 0.5 + cm.y * 0.25, cm.y * 0.9); float fr = 1.0 - abs(dot(nv, vv)), te = fr * 1.1 + bruit3(vec3(bp, uT * 0.12)) * 0.9 + uT * 0.03;
vec3 ir = vec3(0.32, 0.26, 0.55) + vec3(0.32, 0.26, 0.38) * cos(6.2832 * (vec3(1.0, 1.0, 0.9) * te + vec3(0.1, 0.55, 0.25))); float barbe = 0.55 + 0.45 * sin((cm.x * 0.8 + cm.y * 2.2) * 9.0);
float cl2 = dot(diffuseColor.rgb, vec3(0.333)); leE += ir * ir * (0.22 + 1.1 * pow(fr, 1.4)) * barbe * (1.0 - lu) * smoothstep(0.002, 0.02, cl2) * 0.9; leG *= lu * (0.8 + 0.2 * sin(uT * 1.1));`,
    draw(P) {
      P.fond('#07080d', [0.4, 0.1, 0]);
      const r = rng(7),
        plume = (f, y, l, a, g) =>
          tourneP(P, f, y, a, () => {
            const w = l * 0.24, c = (k) => `rgb(${Math.round(16 * g * k)},${Math.round(18 * g * k)},${Math.round(30 * g * k)})`; // prettier-ignore
            const corps = (x) => { x.moveTo(0, 0); x.bezierCurveTo(-l * 0.25, w * 1.2, -l * 0.8, w * 1.1, -l, 0); x.bezierCurveTo(-l * 0.8, -w * 1.1, -l * 0.25, -w * 1.2, 0, 0); }; // prettier-ignore
            P.forme((x) => { x.save(); x.translate(-0.16, -0.16); corps(x); x.restore(); }, '#000000', [0.6, 0, 0]); // prettier-ignore
            P.forme(corps, c(1), [0.26, 0.35, 0]);
            P.forme((x) => { x.moveTo(0, 0); x.bezierCurveTo(-l * 0.25, w * 1.2, -l * 0.8, w * 1.1, -l, 0); x.closePath(); }, c(1.9), [0.22, 0.35, 0]); // prettier-ignore
            P.trait((x) => { x.moveTo(-l * 0.02, 0); x.lineTo(-l * 0.94, 0); }, '#5a5f7c', [0.3, 0.3, 0], l * 0.022); // prettier-ignore
          });
      // rangées qui se recouvrent, de la bouche vers la crosse
      for (let f = P.f0 - 3; f < P.f1 + 6; f += 2.1) for (let y = P.y0 - 1, j = 0; y < P.y1 + 2; y += 1.35, j++) plume(f + (j % 2) * 1.05 + r() * 0.4, y, 4.6 + r() * 0.8, (r() - 0.5) * 0.24 + 0.05, 0.8 + r() * 0.9); // prettier-ignore
      // la lune sur la crosse, une branche, l'oiseau posé
      const [f, y, R] = [-17.5, 1.6, 4.6];
      P.point(f, y, R + 0.5, '#0b0d18', [0.4, 0.1, 0]);
      P.point(f, y, R, P.rad(f + 1.4, y + 1.4, 0.4, R * 1.5, '#ffffff', '#b9c4ee'), [0.4, 0, 0.62]);
      for (const [a, b, s] of [[-1.6, 1.8, 0.8], [1.9, -1.7, 0.6], [2.4, 1.3, 0.42], [-2.6, -1, 0.5], [0.3, 3, 0.4]]) P.point(f + a, y + b, s, '#a9b5e2', [0.45, 0, 0.5]); // prettier-ignore
      P.trait((x) => { x.moveTo(f - R - 1, y - 2.7); x.quadraticCurveTo(f - 1, y - 1.6, f + 1.6, y - 2.2); x.lineTo(f + R + 0.6, y - 1.5); x.moveTo(f + 1.6, y - 2.2); x.lineTo(f + 3, y - 3.4); x.moveTo(f - 2, y - 2); x.lineTo(f - 3.2, y - 0.6); }, '#05060a', [0.5, 0, 0], 0.3); // prettier-ignore
      P.forme((x) => { x.moveTo(f + 2.7, y + 1.35); x.lineTo(f + 1.5, y + 1.9); x.quadraticCurveTo(f + 0.5, y + 2.1, f + 0.1, y + 1.1); x.quadraticCurveTo(f - 1.4, y + 0.6, f - 2.2, y - 0.9); x.lineTo(f - 3.6, y - 2.5); x.lineTo(f - 2, y - 2); x.quadraticCurveTo(f - 0.3, y - 2.1, f + 0.7, y - 1.2); x.quadraticCurveTo(f + 1.5, y - 0.2, f + 1.6, y + 0.9); x.closePath(); }, '#05060a', [0.5, 0, 0]); // prettier-ignore
      P.trait((x) => { x.moveTo(f - 0.2, y - 1.6); x.lineTo(f - 0.1, y - 2.1); x.moveTo(f + 0.3, y - 1.4); x.lineTo(f + 0.5, y - 2.1); }, '#05060a', [0.5, 0, 0], 0.14); // prettier-ignore
      P.point(f + 1.15, y + 1.45, 0.15, '#ff2f4a', [0.2, 0, 1]);
    },
  },
  {
    // la collection de papier : une finition par arme, sur les modèles d'après des armes réelles
    n: 'Origami',
    r: 5,
    leg: 'papier',
    sur: [3, 1, 1],
    teinte: '#ffffff',
    acc: '#e8382c',
    dark: ['#2a2430', 0.6, 0.1],
    steel: ['#f0c060', 0.3, 0.75],
    use: 0,
    vernis: 0,
    lum: 0.9,
    lueur: 0.25,
    /* Papier plié : la feuille est découpée en triangles, chacun penche un peu et prend la lumière à sa façon ; les plis sont marqués.
       Une vague les fait frémir l'un après l'autre. */
    fx: `vec2 tp = cm * vec2(0.36, 0.36); tp.x += tp.y * 0.5; vec2 ti = floor(tp), tf = fract(tp); float hau = step(1.0, tf.x + tf.y); vec2 id2 = ti * 2.0 + hau; float pe = h21(id2 + 3.0);
float bp = min(min(min(tf.x, tf.y), min(1.0 - tf.x, 1.0 - tf.y)), abs(tf.x + tf.y - 1.0) * 0.7); float pli = 1.0 - smoothstep(0.0, 0.05, bp); float va = pow(max(0.0, sin(cm.x * 0.12 - uT * 1.5)), 14.0);
diffuseColor.rgb *= 0.8 + 0.3 * pe + 0.12 * va; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62, pli * 0.7); leR = 0.78; leM *= 0.6; leE += diffuseColor.rgb * (0.05 + va * 0.16);`,
    normale: `{ vec2 tp = vCm * 0.36; tp.x += tp.y * 0.5; vec2 ti = floor(tp), tf = fract(tp); vec2 id2 = ti * 2.0 + step(1.0, tf.x + tf.y); normal = normalize(normal + (vec3(h21(id2 + 1.0), h21(id2 + 7.0), h21(id2 + 13.0)) - 0.5) * 0.55); }`,
    draw(P) {
      const r = rng(17), PAP = [0.8, 0, 0], ROUGE = '#e23a2c', INDIGO = '#25356e', CREME = '#fbf4e4', ORP = [0.35, 0.8, 0]; // prettier-ignore
      P.fond(CREME, PAP);
      // la trame des plis : triangles de 2,78 cm de côté, la même que dans la lumière
      const c = 1 / 0.36, tri = (a, b, h) => { const X = (q, s) => [(q - s * 0.5) * c, s * c]; return h ? [X(a + 1, b), X(a + 1, b + 1), X(a, b + 1)] : [X(a, b), X(a + 1, b), X(a, b + 1)]; }; // prettier-ignore
      const motif = {
        // vagues en écailles ; un seul tracé par triangle, et rien de ce que la découpe cacherait
        vagues(L) { P.forme((x) => P.poly(x, L), ROUGE, PAP); clip(L, () => P.trait((x) => { for (let y = P.y0 - 1, j = 0; y < P.y1 + 1; y += 0.42, j++) if (y > L.y0 - 0.5 && y < L.y1 + 0.5) for (let f = L.f0 - 1; f < L.f1 + 1; f += 0.84) for (const q of [0.4, 0.26, 0.12]) (x.moveTo(f + (j % 2) * 0.42 + q, y), x.arc(f + (j % 2) * 0.42, y, q, 0, 7)); }, '#ffe9d2', PAP, 0.05)); }, // prettier-ignore
        // chanvre : étoiles à six branches
        etoiles(L) { P.forme((x) => P.poly(x, L), INDIGO, PAP); clip(L, () => P.trait((x) => { for (let y = P.y0 - 1, j = 0; y < P.y1 + 1; y += 0.7, j++) if (y > L.y0 - 0.55 && y < L.y1 + 0.55) for (let f = L.f0 - 1; f < L.f1 + 1; f += 0.81) for (let k = 0; k < 6; k++) (x.moveTo(f + (j % 2) * 0.4, y), x.lineTo(f + (j % 2) * 0.4 + Math.cos(k * 1.0472) * 0.46, y + Math.sin(k * 1.0472) * 0.46)); }, '#c9d6ff', PAP, 0.045)); }, // prettier-ignore
        or(L) { P.forme((x) => P.poly(x, L), '#efb840', ORP); },
        rouge(L) { P.forme((x) => P.poly(x, L), ROUGE, PAP); },
      };
      const clip = (L, fn) => { for (const x of [P.x, P.m]) { x.save(); x.beginPath(); P.poly(x, L); x.clip(); } fn(); for (const x of [P.x, P.m]) x.restore(); }; // prettier-ignore
      const bande = (f) => Math.sin(f * 0.13 + 1) + 0.6 * Math.sin(f * 0.31);
      for (let b = Math.floor(P.y0 / c) - 1; b * c < P.y1 + 2; b++)
        for (let a = Math.floor(P.f0 / c) - 3; (a - b) * c < P.f1 + 14; a++)
          for (const h of [0, 1]) {
            const L = tri(a, b, h), f = (L[0][0] + L[1][0] + L[2][0]) / 3, y = (L[0][1] + L[1][1] + L[2][1]) / 3, q = r(), z = bande(f + y * 1.7); // prettier-ignore
            L.f0 = Math.min(...L.map((v) => v[0]));
            L.f1 = Math.max(...L.map((v) => v[0]));
            L.y0 = Math.min(...L.map((v) => v[1]));
            L.y1 = Math.max(...L.map((v) => v[1]));
            if (z > 0.75) motif[q < 0.72 ? 'vagues' : q < 0.86 ? 'rouge' : 'or'](L);
            else if (z < -0.95) motif[q < 0.8 ? 'etoiles' : 'or'](L);
            else if (q > 0.94) motif.rouge(L);
            for (let k = 0; k < 3; k++) P.trait((x) => { x.moveTo(...L[k]); x.lineTo(...L[(k + 1) % 3]); }, '#c9bda6', PAP, 0.035); // prettier-ignore
          }
      // fibres du papier et paillettes d'or
      for (let i = 0; i < P.L * 9; i++) P.point(P.f0 + r() * P.L, P.y0 + r() * P.H, 0.025 + r() * 0.05, r() < 0.3 ? '#f0c050' : '#e6dac2', r() < 0.3 ? ORP : PAP); // prettier-ignore
    },
  },
];

// ---------- pièces ajoutées au modèle ----------
const deux = (x, fn) => [-1, 1].forEach((s) => fn(s * x, s));
export const PLUS = {
  ultime: (K, id, I) => pieces(K, id, I),
  /* Un jeton de casino monté sous le canon : il tourne d'un cran à chaque tir. */
  as(K, id, I) {
    K.in('fixe');
    K.ex('dark', [[11.4, 1.5], [17.6, 2], [17.4, 1], [16.4, 0.2], [15.2, -0.4], [13.6, -0.4], [12.2, 0.3]], 0.9, { bev: 0.16 }); // prettier-ignore
    deux(1.42, (x) => K.ex('gold', [[-5.6, 2.55], [17, 2.55], [17.2, 2.72], [-5.8, 2.72]], 0.14, { x, bev: 0.03 })); // prettier-ignore
    K.in('jeton');
    K.pin('skin', 1.7, 0, 0, 1.3);
    K.pin('gold', 1.76, 0, 0, 0.36);
    deux(0.66, (x, s) => { K.pin('acc', 1.12, 0, 0, 0.12, { x }); K.pin('dark', 0.92, 0, 0, 0.12, { x: x + s * 0.04 }); K.ex('acc', [[0, 0.62], [0.42, 0], [0, -0.62], [-0.42, 0]], 0.12, { x: x + s * 0.08, bev: 0.02 }); }); // prettier-ignore
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI2; K.ex('acc', [[-0.3, 1.42], [0.3, 1.42], [0.26, 1.8], [-0.26, 1.8]].map(([u, v]) => [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)]), 1.36, { bev: 0.04 }); } // prettier-ignore
    K.in('fixe');
    I.piv = { jeton: [-0.2, 14.4] };
  },
  /* Bobine de cuivre sur le canon et deux électrodes qui l'encadrent. */
  orage(K, id, I) {
    K.in('fixe');
    K.la('dark', [[45.2, 1.05], [45.4, 1.5], [46.2, 1.5], [46.4, 1.05]], 5, { n: 24 });
    for (let i = 0; i < 6; i++) K.la('gold', [[46.6 + i * 0.62, 1], [46.68 + i * 0.62, 1.42], [46.96 + i * 0.62, 1.42], [47.04 + i * 0.62, 1]], 5, { n: 24 }); // prettier-ignore
    for (const [x, y] of [[-1, 5.9], [1, 5.9], [0, 3.5]]) { K.la('steel', [[45.4, 0.34], [58, 0.24], [58.4, 0]], y + (y > 5 ? 0.5 : -0.4), { x: x * 1.55, n: 10 }); K.ball('acc', 0.42, 58.4, y + (y > 5 ? 0.5 : -0.4), x * 1.55); } // prettier-ignore
    deux(1.72, (x) => { for (const [a, b] of [[-16.4, 0.9], [-18.9, 1.2], [-21.4, 1.5]]) K.ex('acc', [[a, 6.2], [a - b, 5.2], [a - b * 0.35, 5.2], [a - b * 1.1, 4.1], [a + 0.5, 5.4], [a - 0.15, 5.4]], 0.16, { x, bev: 0.03 }); }); // prettier-ignore
  },
  /* Deux mâchoires bordées de dents de part et d'autre du canon, des feuilles sur la crosse. */
  vorace(K, id, I) {
    K.in('fixe');
    const f = (f0, y0, l, a, w, x, slot = 'skin') => { const c = Math.cos(a), s = Math.sin(a), L = [[0, 0], [0.2, 0.5], [0.5, 0.56], [0.8, 0.32], [1, 0], [0.8, -0.32], [0.5, -0.56], [0.2, -0.5]].map(([u, v]) => [f0 + (u * c - v * w * s) * l, y0 + (u * s + v * w * c) * l]); K.ex(slot, L, 0.42, { x, bev: 0.18 }); K.ex('steel', [[f0, y0], [f0 + c * l * 0.92, y0 + s * l * 0.92], [f0 + c * l * 0.92, y0 + s * l * 0.92 + 0.12], [f0, y0 + 0.24]], 0.5, { x, bev: 0.04 }); }; // prettier-ignore
    deux(1.75, (x, s) => { f(-13.6, 5.2, 11, Math.PI + 0.42, 0.62, x); f(-16, 5.4, 9.5, Math.PI - 0.12, 0.6, x + s * 0.24); f(-13.4, 5.8, 7, Math.PI + 0.95, 0.6, x + s * 0.1); f(13.6, 3.2, 7.4, 0.3, 0.6, x * 1.18); f(13.2, 5, 6, -0.25, 0.6, x * 1.24); }); // prettier-ignore
    for (const [a, b, s] of [[-14, 5.6, 1.1], [13.4, 4.1, 0.95]]) deux(2.35, (x, q) => { for (let i = 0; i < 5; i++) { const t = (i / 5) * PI2; K.ball('acc', s * 0.44, a + Math.cos(t) * s * 0.6, b + Math.sin(t) * s * 0.6, x); } K.ball('gold', s * 0.36, a, b, x + q * 0.3); }); // prettier-ignore
    // mâchoires : une coquille de chaque côté, la gorge à l'intérieur
    for (const [n, s] of [['machG', -1], ['machD', 1]]) { // prettier-ignore
      K.in(n);
      K.ex('skin', [[0, 0], [1.4, 1.5], [5, 2.5], [9, 2.4], [11.6, 1.2], [12.4, 0], [11.6, -1.2], [9, -2.3], [5, -2.4], [1.4, -1.5]], 0.7, { x: s * 0.42, bev: 0.32 }); // prettier-ignore
      K.ex('acc', [[1.6, 0], [2.6, 1], [5.2, 1.8], [8.8, 1.7], [10.8, 0.8], [11.3, 0], [10.8, -0.8], [8.8, -1.6], [5.2, -1.7], [2.6, -1]], 0.24, { x: 0, bev: 0.08 }); // prettier-ignore
      for (let i = 0; i < 6; i++) for (const h of [1, -1]) { const a = 2.6 + i * 1.65, y = 2.45 * Math.sin((Math.PI * a) / 12.4) ** 0.6; K.ex('steel', [[a - 0.42, h * (y - 0.5)], [a + 0.42, h * (y - 0.5)], [a + 0.7, h * (y + 0.85)]], 0.34, { x: -s * 0.05, bev: 0.1 }); } // prettier-ignore
    }
    K.in('fixe');
    I.piv = { machG: [5.4, 50.8], machD: [5.4, 50.8] };
  },
  /* Des serres agrippent le canon, un éventail de rémiges prolonge la crosse. */
  corbeau(K, id, I) {
    K.in('fixe');
    const rem = (f, y, l, a, x, w = 0.2, nerv = true) => { const c = Math.cos(a), s = Math.sin(a); K.ex('skin', [[0, -0.05], [0.1, -0.1], [0.7, -0.13], [1, -0.02], [0.86, 0.08], [0.3, 0.1], [0, 0.05]].map(([u, v]) => [f + (u * c - v * s * (w / 0.1)) * l, y + (u * s + v * c * (w / 0.1)) * l]), 0.34, { x, bev: 0.12 }); if (nerv) K.ex('steel', [[0, -0.012], [0.9, -0.012], [0.9, 0.012], [0, 0.012]].map(([u, v]) => [f + (u * c - v * s) * l, y + (u * s + v * c) * l]), 0.44, { x, bev: 0.03 }); }; // prettier-ignore
    deux(2.1, (x, s) => { for (let i = 0; i < 5; i++) rem(-13 - i * 2.4, -1.6 - i * 0.55, 13 - i * 0.5, Math.PI + 0.5 - i * 0.05, x * 0.62 + s * (0.1 + i * 0.04), 0.13, false); }); // prettier-ignore
    // serres : trois doigts par flanc, une bague de plumes derrière
    for (const f of [30, 31.8, 33.6]) deux(1.55, (x) => { K.ex('dark', [[f - 0.4, 6.7], [f + 0.5, 6.9], [f + 1.1, 5.6], [f + 1.2, 4.4], [f + 0.4, 3.2], [f + 0.5, 4.6], [f + 0.2, 5.5]], 0.6, { x, bev: 0.2 }); K.ex('steel', [[f + 0.35, 4.2], [f + 1.2, 4.5], [f + 0.95, 3.4], [f + 0.1, 2.5]], 0.42, { x, bev: 0.14 }); }); // prettier-ignore
    K.la('dark', [[28.4, 1.3], [28.8, 1.95], [30.4, 1.85], [35.4, 1.7], [35.8, 1.3]], 5.2, { n: 22 });
    deux(1.7, (x, s) => { for (let i = 0; i < 3; i++) rem(29.6, 5.2 + (i - 1) * 0.8, 8.5 - Math.abs(i - 1) * 1.4, Math.PI + (i - 1) * -0.14, x + s * 0.2, 0.14); K.ball('acc', 0.42, 34.6, 6.1, x * 1.02); }); // prettier-ignore
  },
  /* Deux ailes de grue repliées sur les flancs, un éventail plissé à la crosse, un bec de papier à l'avant. */
  papier(K, id, I) {
    const pan = (slot, L, w, x = 0) => K.ex(slot, L, w, { x, bev: w * 0.35 }), // prettier-ignore
      S = { pistolet: 0.62, fusil: 1, pompe: 1, sniper: 1.1 }[id],
      at = { pistolet: [4.2, -1], fusil: [5.4, 9], pompe: [5.2, 9], sniper: [4.2, 12] }[id];
    for (const [n, s] of [['ailG', -1], ['ailD', 1]]) { // prettier-ignore
      // trois pans couchés vers l'arrière, chacun un peu plus sorti que le précédent
      K.in(n);
      pan('skin', [[3 * S, -1.1 * S], [2.2 * S, 1.6 * S], [-9.5 * S, 3.6 * S], [-3 * S, -1 * S]], 0.2, s * 0.16);
      pan('acc', [[2.4 * S, 0.9 * S], [1.6 * S, 2.3 * S], [-12.5 * S, 5.6 * S], [-8 * S, 2.6 * S]], 0.16, s * 0.4);
      pan('skin', [[2 * S, 1.8 * S], [0.8 * S, 3 * S], [-14.6 * S, 8 * S], [-10.4 * S, 4.4 * S]], 0.14, s * 0.62);
    }
    K.in('fixe');
    I.piv = { ailG: at, ailD: at };
    if (id === 'pistolet') {
      deux(1.44, (x) => pan('acc', [[12.4, 1.3], [17.2, 2.9], [17.2, 1.2], [15, 0.2]], 0.5, x * 0.5));
      return;
    }
    // éventail : des plis en accordéon qui rayonnent sous la crosse
    const [ef, ey, er] = { fusil: [-13.4, 4.2, 12.6], pompe: [-13.6, 4, 12.4], sniper: [-13, 3.4, 13] }[id];
    for (let i = 0; i < 7; i++) {
      const a0 = 3.22 + i * 0.155, a1 = a0 + 0.155, am = (a0 + a1) / 2, R = er * (1 - 0.035 * i); // prettier-ignore
      const L = [[ef + Math.cos(am) * 2.4, ey + Math.sin(am) * 2.4], [ef + Math.cos(a0) * R, ey + Math.sin(a0) * R], [ef + Math.cos(am) * (R + 0.7), ey + Math.sin(am) * (R + 0.7)], [ef + Math.cos(a1) * R, ey + Math.sin(a1) * R]]; // prettier-ignore
      deux(i % 2 ? 1.95 : 1.62, (x) => pan(i % 2 ? 'skin' : 'acc', L, 0.3, x));
    }
    // bec et cou de grue sous l'avant du garde-main
    const b = { fusil: 45, pompe: 51, sniper: 41 }[id], h = { fusil: 3.2, pompe: 1.6, sniper: 1.4 }[id]; // prettier-ignore
    pan('skin', [[b - 7, h], [b - 1, h - 0.2], [b + 4.4, h - 3.4], [b + 3, h - 4], [b - 2, h - 2.2]], 1.5);
    pan('acc', [[b + 4, h - 3], [b + 9.4, h - 3.9], [b + 3.2, h - 4.4]], 0.9);
  },
};
