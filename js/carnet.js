/* Carnet de parties : si le joueur l'active, le jeu note ce qu'il fait face à ses adversaires, pour apprendre aux bots à jouer
   comme lui. Tout reste dans son navigateur jusqu'à ce qu'il télécharge le fichier lui-même. Les adversaires n'y ont ni nom
   ni identifiant, seulement un numéro : « 1 », « 2 »… */
const HZ = 15,
  LOT = 450, // une demi-minute par paquet
  MAX = 720; // six heures au plus, les plus anciennes s'effacent
const r = (v, k = 100) => Math.round(v * k) / k;
const base = () =>
  new Promise((ok, non) => {
    const q = indexedDB.open('tps-carnet', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('lots', { autoIncrement: true });
    q.onsuccess = () => ok(q.result);
    q.onerror = () => non(q.error);
  });
const sur = async (mode, f) => {
  const db = await base();
  return new Promise((ok, non) => {
    const t = db.transaction('lots', mode),
      q = f(t.objectStore('lots'));
    t.oncomplete = () => (db.close(), ok(q?.result));
    t.onerror = () => (db.close(), non(t.error));
  });
};
export function createCarnet({ actif }) {
  let L = [],
    t = 0,
    nums = new Map(),
    seance = Date.now().toString(36);
  const range = async () => {
    if (L.length < 15) return (L = []);
    const lot = { v: 1, s: seance, d: new Date().toISOString().slice(0, 10), hz: HZ, L };
    L = [];
    try {
      await sur('readwrite', (S) => S.add(lot));
      const n = await sur('readonly', (S) => S.count());
      if (n > MAX) await sur('readwrite', (S) => ((S.openCursor().onsuccess = (e) => e.target.result?.delete()), null));
    } catch {} // navigation privée ou place pleine : on joue sans noter
  };
  return {
    // moi : état du joueur ; foes : [{ id, p, v, h, st, w, hp, vu, bot }]
    pas(dt, moi, foes, lieu) {
      if (!actif()) return void (L.length && range());
      if ((t += dt) < 1 / HZ) return;
      t = 0;
      if (!foes.length) return void (L.length && range());
      const num = (id) => nums.get(id) || (nums.set(id, nums.size + 1), nums.size);
      L.push([
        lieu,
        [r(moi.p.x), r(moi.p.y), r(moi.p.z), r(moi.v.x, 10), r(moi.v.y, 10), r(moi.v.z, 10), r(moi.yaw, 1000), r(moi.pitch, 1000), moi.st, moi.w, Math.round(moi.hp), Math.round(moi.adr), r(moi.ammo), moi.touches],
        ...foes.map((f) => [num(f.id), f.bot ? 1 : 0, r(f.p.x), r(f.p.y), r(f.p.z), r(f.v.x, 10), r(f.v.y, 10), r(f.v.z, 10), r(f.h), f.st, f.w, Math.round(f.hp), f.vu ? 1 : 0]),
      ]);
      if (L.length >= LOT) range();
    },
    range,
    async minutes() {
      try {
        return Math.round(((await sur('readonly', (S) => S.count())) * LOT) / HZ / 60 + L.length / HZ / 60);
      } catch {
        return 0;
      }
    },
    async fichier() {
      await range();
      const lots = await sur('readonly', (S) => S.getAll()),
        txt = JSON.stringify({ jeu: 'shooter-tps', version: 1, lots });
      if (typeof CompressionStream === 'undefined') return new File([txt], 'mes-parties.json', { type: 'application/json' });
      const b = await new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
      return new File([b], 'mes-parties.json.gz', { type: 'application/gzip' });
    },
    efface: () => ((L = []), sur('readwrite', (S) => S.clear())),
  };
}
