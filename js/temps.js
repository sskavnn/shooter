/* Le parcours entre amis : les temps de chacun, et son meilleur passage à rejouer en fantôme.
   Un passage fait 25 à 60 s, un point toutes les 70 ms : trop gros pour un message. Il est mis en nombres courts, coupé en morceaux,
   et envoyé seulement à qui le demande (voir net.js). Ce qui arrive est vérifié ; les fantômes reçus restent dans le navigateur. */
const MODES = ['ground', 'air', 'cover', 'dive', 'land', 'getup', 'slide', 'roll', 'vault', 'mantle', 'wallrun', 'lroll', 'wheel', 'flip', 'hang', 'wallclimb', 'corner', 'barre', 'over', 'dead'],
  // [facteur, borne] de chaque nombre : t, x, y, z, regard, geste, vitesses, avancée, direction, mur, côté
  F = [[100, 320], [100, 90], [100, 60], [100, 90], [1000, 7], [1, 40], [100, 40], [100, 40], [100, 40], [1000, 2], [1000, 1], [1000, 1], [1000, 1], [1000, 1], [1, 1]], // prettier-ignore
  N = F.length,
  MAXI = 1500; // points
export const MORCEAU = 900; // caractères
export function emballe(rec) {
  const pas = Math.ceil(rec.length / MAXI),
    L = rec.filter((_, i) => i % pas === 0 || i === rec.length - 1).slice(0, MAXI + 1),
    a = new Int16Array(L.length * N);
  L.forEach((q, i) => {
    const w = q[12] || [0, 0, 0],
      v = [q[0], q[1], q[2], q[3], q[4], Math.max(0, MODES.indexOf(q[5])), q[6], q[7], q[8], q[9] || 0, q[10], q[11], w[0], w[1], w[2]];
    v.forEach((x, k) => (a[i * N + k] = Math.round(Math.max(-F[k][1], Math.min(F[k][1], Number.isFinite(x) ? x : 0)) * F[k][0])));
  });
  let s = '';
  for (const o of new Uint8Array(a.buffer)) s += String.fromCharCode(o);
  return btoa(s);
}
// rend le passage, ou null s'il n'est pas lisible
export function deballe(b64) {
  try {
    if (typeof b64 !== 'string' || b64.length > ((MAXI + 1) * N * 2 * 4) / 3 + 8) return null;
    const s = atob(b64),
      n = s.length / 2 / N;
    if (!Number.isInteger(n) || n < 2) return null;
    const a = new Int16Array(Uint8Array.from(s, (c) => c.charCodeAt(0)).buffer),
      L = [];
    for (let i = 0; i < n; i++) {
      const v = F.map(([k, m], j) => Math.max(-m, Math.min(m, a[i * N + j] / k)));
      if (v[0] < (i ? L[i - 1][0] : 0)) return null; // le temps ne recule pas
      L.push([...v.slice(0, 5), MODES[v[5]] || 'ground', ...v.slice(6, 12), v[12] || v[13] ? [v[12], v[13], v[14] < 0 ? -1 : 1] : 0]);
    }
    return L;
  } catch {
    return null;
  }
}
export const temps = (v) => (Number.isFinite(v) && v >= 5 && v < 600 ? Math.round(v * 100) / 100 : 0);

/* Le carnet des temps des autres : { pseudo: { t, g } }, g : le fantôme emballé, s'il a été reçu. */
const GARDE = 12;
export function note(A, nom, t) {
  t = temps(t);
  if (!t || !nom || A[nom]?.t === t) return false;
  A[nom] = { t }; // nouveau temps : l'ancien fantôme ne vaut plus
  const L = Object.entries(A).sort((a, b) => a[1].t - b[1].t);
  for (const [n] of L.slice(GARDE)) delete A[n];
  return nom in A;
}
// le tableau, du plus rapide au plus lent ; ici : les pseudos présents dans le groupe
export function tableau(A, moi, t, ici = []) {
  const L = Object.entries(A).filter(([n]) => n !== moi).map(([n, o]) => ({ n, t: o.t, g: !!o.g, ici: ici.includes(n) })); // prettier-ignore
  if (t) L.push({ n: moi, t: temps(t), g: true, moi: true, ici: true });
  return L.sort((a, b) => a.t - b.t);
}
/* Contre qui courir : le choix du joueur s'il existe encore, sinon le pote juste devant lui, sinon son propre record.
   choix : un pseudo, '' pour lui-même, '-' pour personne, null si rien n'est choisi. Rend un pseudo, '' ou null. */
export function rival(T, choix) {
  if (choix === '-') return null;
  if (choix && T.some((q) => q.n === choix && !q.moi)) return choix;
  const i = T.findIndex((q) => q.moi);
  if (choix === '') return i < 0 ? null : '';
  if (i > 0) return T[i - 1].n;
  return i === 0 ? '' : (T.at(-1)?.n ?? null); // pas encore de temps à moi : le plus lent des potes
}
// l'appui suivant : chaque pote, puis moi, puis personne
export function suivant(T, actuel) {
  const L = [...T.map((q) => (q.moi ? '' : q.n)), '-'];
  return L[(L.indexOf(actuel ?? '-') + 1) % L.length];
}
