/* Préparer un effet avant de le montrer. La première fois qu'une matière est dessinée, la carte graphique fabrique son programme, et
   le jeu l'attend : c'était la cause des arrêts au chargement et au changement de skin. Ici le pilote le fabrique à part, et la
   matière n'est portée qu'une fois prête. Un lot : une clé, faire() qui rend les objets à préparer, et ce qui attend le résultat.
   Un programme préparé n'est plus jamais jeté : three l'oublierait avec sa dernière matière, et il faudrait le refaire. */
let rd = null,
  lieux = null; // () => [[scène, caméra, cible], …] : les mêmes matières n'ont pas le même programme au menu et en jeu
const lots = new Map(),
  file = [],
  vol = [],
  gardes = new WeakSet(),
  EN_VOL = 4; // en jeu ; pendant le chargement, le pilote en reçoit davantage à la fois

// rendu : le moteur, une fois le décor construit. Avant, tout est tenu pour prêt : rien n'est encore à l'écran
export function init(moteur, ou) {
  rd = moteur;
  lieux = ou;
}
export const prete = (k) => !rd || !!lots.get(k)?.ok;
export const enCours = () => file.length + vol.length;
export function prepare(k, faire, fini) {
  if (prete(k)) return void fini?.();
  let l = lots.get(k);
  if (!l) {
    lots.set(k, (l = { faire, fin: [], ok: false, P: new Set(), T: [] }));
    file.push(l);
  }
  if (fini) l.fin.push(fini);
}
/* Quelqu'un attend déjà ce lot à l'écran : il passe devant ceux qu'on prépare d'avance. */
export function presse(k) {
  const l = lots.get(k),
    i = file.indexOf(l);
  if (i > 0) file.unshift(...file.splice(i, 1));
}
const finit = (l) => {
  l.ok = true;
  for (const f of l.fin.splice(0)) f();
};
function lance(l) {
  const o = l.faire(),
    rt = rd.getRenderTarget(),
    M = new Set();
  o.traverse((q) => q.material && M.add(q.material));
  for (const [scene, cam, cible] of lieux()) {
    if (o.isScene && o !== scene) continue; // un décor entier n'est vu que chez lui
    rd.setRenderTarget(cible);
    rd.compile(o, cam, scene);
    for (const m of M) {
      const p = rd.properties.get(m).currentProgram;
      if (!p) continue;
      l.P.add(p);
      if (!gardes.has(p)) (gardes.add(p), p.usedTimes++);
    }
  }
  rd.setRenderTarget(rt);
  l.T = [...(o.userData.textures || [])];
}
/* Une fois par image. Un seul pas lourd à la fois : lancer un lot, ou lire un programme fini, ou envoyer une image à la carte. */
export function avance(plein = EN_VOL) {
  if (!rd) return;
  for (const l of [...vol]) {
    if (![...l.P].every((p) => p.isReady())) continue;
    l.lus ||= [...l.P];
    if (l.lus.length) return void l.lus.pop().getUniforms();
    if (l.T.length) return void rd.initTexture(l.T.pop());
    vol.splice(vol.indexOf(l), 1);
    finit(l);
  }
  if (!file.length || vol.length >= plein) return;
  const l = file.shift();
  try {
    lance(l);
    vol.push(l);
  } catch (e) {
    console.warn('Préparation impossible, la matière sera faite au premier affichage', e);
    finit(l);
  }
}
/* Pendant le chargement : tout ce qui est demandé est préparé, sans figer la page. Après d secondes, on continue quand même. */
export async function tout(d = 60) {
  const t = performance.now();
  while (enCours() && performance.now() - t < d * 1000) {
    const a = performance.now();
    do {
      const n = enCours(),
        b = performance.now();
      avance(24);
      if (n === enCours() && performance.now() - b < 0.3) break; // rien à faire tant que le pilote travaille
    } while (performance.now() - a < 12);
    await new Promise((r) => setTimeout(r, 4));
  }
}
