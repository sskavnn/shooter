/* La Mallette : une seule sur la carte, un point par seconde à l'équipe qui la tient.
   Le meneur du match décide de tout (prise, chute, points) ; les autres rejouent le même vol entre deux de ses nouvelles.
   e : 0 sur son socle, 1 portée, 2 en l'air, 3 au sol. */
import { B, LIM, free, groundAt, ray, boxNormal } from './level.js';
export const MAL = {
  retour: 10, // secondes au sol avant de revenir au centre
  socle: 3, // attente avant de pouvoir la reprendre sur son socle
  lancer: 14, // vitesse d'une passe (m/s)
  haut: 2.6, // petit arc ajouté vers le haut
  repos: 0.6, // celui qui vient de la lancer ne la rattrape pas tout de suite
  portee: 1.05, // distance où l'on s'en saisit
  coin: 4, // rester à moins de quatre mètres du même endroit...
  planque: 5, // ... pendant cinq secondes arrête les points
};
const RAY = 0.17, // demi-hauteur de la mallette
  num = (v, a, b, d = a) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d),
  r2 = (v) => Math.round(v * 100) / 100;

/* Socle : le sol dégagé le plus proche du centre. Au milieu exact quand il est libre ; sinon sur la ligne médiane, à égale
   distance des deux départs, d'un côté ou de l'autre : la carte est la même vue de chaque bout. */
export function socle(k) {
  const ok = (x, z) => {
    const y = groundAt(x, z, 1.6);
    if (y < -1) return null;
    for (const [a, b] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) if (Math.abs(groundAt(x + a, z + b, 1.6) - y) > 0.05 || !free(x + a, y + 0.02, z + b, 1.9)) return null; // prettier-ignore
    return { x, y, z };
  };
  let q = null;
  for (let d = 0; d <= 10 && !q; d += 0.25) q = ok(d, 0) || ok(-d, 0);
  for (let d = 0.25; d <= 9 && !q; d += 0.25) for (let a = 0; a < 16 && !q; a++) q = ok(d * Math.cos((a * Math.PI) / 8), d * Math.sin((a * Math.PI) / 8));
  q ||= { x: 0, y: Math.max(0, groundAt(0, 0, 99)), z: 0 };
  return k % 2 ? { x: -q.x, y: q.y, z: -q.z } : q;
}
export function neuve(k = 0) {
  const p = socle(k);
  return { k, e: 0, h: '', p: { x: p.x, y: p.y + RAY, z: p.z }, v: { x: 0, y: 0, z: 0 }, t: 0, by: '', s: [0, 0], f: 0, a: null, at: 0 };
}
const vers = (m, e) => Object.assign(m, { e, t: 0, k: m.k + 1 });
function rentre(m) {
  const n = neuve(m.k + 1);
  return Object.assign(m, n, { s: m.s });
}
// le vol : le même calcul chez tout le monde
export function vol(m, dt) {
  const { p, v } = m;
  for (let n = Math.max(1, Math.ceil(dt / 0.012)), i = 0, d = dt / n; i < n && m.e === 2; i++) {
    v.y -= 20 * d;
    const l = Math.hypot(v.x, v.y, v.z);
    if (l > 0.01) {
      const u = { x: v.x / l, y: v.y / l, z: v.z / l },
        h = ray(p, u, l * d + RAY);
      if (h.box && h.t < l * d + RAY) {
        const c = { x: p.x + u.x * h.t, y: p.y + u.y * h.t, z: p.z + u.z * h.t },
          N = boxNormal(c, h.box),
          k = v.x * N[0] + v.y * N[1] + v.z * N[2];
        if (k < 0) {
          v.x = (v.x - 1.35 * k * N[0]) * 0.72;
          v.y = (v.y - 1.35 * k * N[1]) * (N[1] ? 1 : 0.9);
          v.z = (v.z - 1.35 * k * N[2]) * 0.72;
          if (N[1] > 0.5) {
            p.y = h.box.y2 + RAY;
            if (Math.hypot(v.x, v.y, v.z) < 2.2) {
              v.x = v.y = v.z = 0;
              vers(m, 3);
              break;
            }
          }
          continue;
        }
      }
    }
    p.x += v.x * d;
    p.y += v.y * d;
    p.z += v.z * d;
    for (const c of ['x', 'z']) {
      const q = Math.max(LIM[c + '1'], Math.min(LIM[c + '2'], p[c]));
      if (q !== p[c]) ((p[c] = q), (v[c] *= -0.35));
    }
  }
}
export function lance(m, o, d) {
  const l = Math.hypot(d.x, d.y, d.z) || 1;
  m.by = m.h;
  m.h = '';
  m.p = { x: o.x, y: o.y, z: o.z };
  m.v = { x: (d.x / l) * MAL.lancer, y: (d.y / l) * MAL.lancer + MAL.haut, z: (d.z / l) * MAL.lancer };
  vers(m, 2);
}
function lache(m) {
  const { x, y, z } = m.p;
  lance(m, { x, y: y + 0.9, z }, { x: 0, y: 0, z: 0 });
  m.v.y = 2;
  m.by = '';
}
/* Un pas chez le meneur. joueurs : [{ id, team, p, h }], seulement ceux qui sont en vie. Rend vrai s'il y a du nouveau à dire. */
export function pas(m, dt, joueurs) {
  const k = m.k,
    f = m.f,
    s0 = Math.floor(m.s[0]) + Math.floor(m.s[1]);
  m.t += dt;
  if (m.e === 1) {
    const q = joueurs.find((j) => j.id === m.h);
    if (!q) lache(m);
    else {
      m.p = { x: q.p.x, y: q.p.y, z: q.p.z };
      const a = m.a;
      if (!a || Math.hypot(a.x - m.p.x, a.y - m.p.y, a.z - m.p.z) > MAL.coin) ((m.a = { ...m.p }), (m.at = 0));
      else m.at += dt;
      m.f = m.at >= MAL.planque ? 1 : 0;
      if (!m.f && q.team < 2) m.s[q.team] += dt;
    }
  } else {
    if (m.e === 2) vol(m, dt);
    if ((m.e === 3 && m.t > MAL.retour) || (m.e === 2 && m.t > MAL.retour) || m.p.y < -3) rentre(m);
    else if (m.e !== 0 || m.t > MAL.socle) {
      let best = null,
        bd = MAL.portee;
      for (const j of joueurs) {
        if (j.id === m.by && m.e === 2 && m.t < MAL.repos) continue;
        const y = m.p.y - j.p.y,
          d = Math.hypot(m.p.x - j.p.x, m.p.z - j.p.z);
        if (y > -0.5 && y < (j.h || 1.8) + 0.35 && d < bd) ((bd = d), (best = j));
      }
      if (best) {
        vers(m, 1);
        Object.assign(m, { h: best.id, by: '', p: { ...best.p }, a: null, at: 0, f: 0 });
      }
    }
  }
  return k !== m.k || f !== m.f || s0 !== Math.floor(m.s[0]) + Math.floor(m.s[1]);
}
// ce qui part sur le réseau, et sa lecture : tout est vérifié
export const code = (m) => m && [m.k, m.e, m.h, r2(m.p.x), r2(m.p.y), r2(m.p.z), r2(m.v.x), r2(m.v.y), r2(m.v.z), r2(m.t), r2(m.s[0]), r2(m.s[1]), m.f, m.by, r2(m.at), ...(m.a ? [r2(m.a.x), r2(m.a.y), r2(m.a.z)] : [])];
export function decode(a) {
  if (!Array.isArray(a) || a.length < 15 || ![0, 1, 2, 3].includes(a[1])) return null;
  const n = (i, l) => num(a[i], -l, l, 0);
  return {
    k: num(a[0], 0, 1e6),
    e: a[1],
    h: a[1] === 1 ? String(a[2]).slice(0, 80) : '',
    p: { x: n(3, 90), y: n(4, 60), z: n(5, 90) },
    v: { x: n(6, 60), y: n(7, 60), z: n(8, 60) },
    t: num(a[9], 0, 999),
    s: [num(a[10], 0, 999), num(a[11], 0, 999)],
    f: a[12] ? 1 : 0,
    by: String(a[13] || '').slice(0, 80),
    at: num(a[14], 0, 999),
    a: a.length > 17 ? { x: n(15, 90), y: n(16, 60), z: n(17, 90) } : null,
  };
}
