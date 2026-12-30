// Le serveur de jeu et sa liaison (js/srv.js), sans ouvrir le jeu. Le jeu entier par ce serveur : npm run test:serveur
import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { demarre } from '../serveur/serveur.mjs';

// ce que srv.js attend d'un navigateur
globalThis.window ??= globalThis;
globalThis.location = { search: '' };
globalThis.addEventListener ??= () => {};
globalThis.removeEventListener ??= () => {};
const sockets = [];
globalThis.WebSocket = class extends WebSocket {
  constructor(u) {
    super(u);
    sockets.push(this);
  }
};

const jusqua = async (f, ms = 5000) => {
  for (const fin = Date.now() + ms; !f(); await new Promise((r) => setTimeout(r, 10))) assert.ok(Date.now() < fin, 'trop long : ' + f);
};
const lien = async (s, t) => {
  globalThis.location.search = '?serveur=ws://127.0.0.1:' + s.port;
  const { createServeur } = await import('../js/srv.js?' + s.port);
  const l = await createServeur();
  return async (salle) => {
    const r = await l.join(salle);
    t.after(() => r.leave());
    return r;
  };
};
const de = (r, id) => r.peers().find((p) => p.peer === id)?.presence,
  moi = (r) => r.peers()[0].peer;

test('les états passent d’un joueur à l’autre, sans mélanger les groupes', async (t) => {
  const s = await demarre({ port: 0 });
  t.after(() => s.ferme());
  const entre = await lien(s, t),
    a = await entre('tps3-aaaa');
  await a.presence({ n: 'A', x: 1, y: [1, 2] });
  const b = await entre('tps3-aaaa'),
    c = await entre('tps3-bbbb');
  assert.deepEqual(de(b, moi(a)), { n: 'A', x: 1, y: [1, 2] });
  await jusqua(() => a.peers().length === 2);
  assert.equal(c.peers().length, 1);
  const avant = de(b, moi(a));
  await a.presence({ x: null, y: [1, 2], z: 3 });
  await jusqua(() => de(b, moi(a)).z === 3);
  assert.deepEqual(de(b, moi(a)), { n: 'A', y: [1, 2], z: 3 });
  assert.notEqual(de(b, moi(a)), avant); // net.js repère un nouvel état à son objet
  await jusqua(() => b.ligne(moi(a)).ms != null);
  await a.leave();
  await jusqua(() => b.peers().length === 1);
});

test('une coupure se répare avec le même identifiant, même si le serveur a redémarré', async (t) => {
  let s = await demarre({ port: 0 });
  t.after(() => s.ferme());
  const entre = await lien(s, t),
    a = await entre('tps3-aaaa'),
    b = await entre('tps3-aaaa'),
    id = moi(a);
  await a.presence({ n: 'A' });
  sockets.at(-2).terminate(); // a
  await a.presence({ x: 5 });
  await jusqua(() => de(b, id)?.x === 5);
  assert.equal(b.peers().length, 2); // jamais compté deux fois
  s.ferme();
  await new Promise((r) => setTimeout(r, 300));
  await b.presence({ n: 'B' });
  s = await demarre({ port: s.port });
  await jusqua(() => a.connected() && b.connected() && de(a, moi(b))?.n === 'B' && de(b, id)?.x === 5, 8000);
});

test('un départ brutal libère la place, un identifiant ne se vole pas, le débit est borné', async (t) => {
  const s = await demarre({ port: 0, retour: 200 });
  t.after(() => s.ferme());
  const brut = async (m) => {
    const w = new WebSocket('ws://127.0.0.1:' + s.port),
      L = [];
    w.on('message', (d) => L.push(JSON.parse(d)));
    w.on('error', () => {});
    await new Promise((r) => w.once('open', r));
    w.send(JSON.stringify(m));
    await jusqua(() => L.length);
    return { w, L };
  };
  const a = await brut({ salle: 'salle-aaaa', id: 'joueur-a', cle: 'secret-a', p: {} }),
    b = await brut({ salle: 'salle-aaaa', id: 'joueur-b', cle: 'secret-b', p: {} }),
    faux = await brut({ salle: 'salle-aaaa', id: 'joueur-a', cle: 'secret-x', p: {} });
  assert.equal(faux.L[0].non, 'refus');
  assert.equal((await brut({ salle: 'x' })).L[0].non, 'refus');
  a.w.send('pas du json');
  a.w.send('{"p":{"__proto__":{"x":1},"n":1}}');
  await jusqua(() => b.L.some((m) => m.p?.n === 1));
  a.w.terminate();
  await jusqua(() => b.L.some((m) => m.bye === 'joueur-a'));
  for (let k = 0; k < 1000; k++) b.w.send('{"p":{"n":' + k + '}}');
  await jusqua(() => b.w.readyState === 3);
  await jusqua(() => !s.salles.size);
});

test('un joueur trop lent retrouve le dernier état, pas toute la file', async (t) => {
  const s = await demarre({ port: 0 });
  t.after(() => s.ferme());
  const entre = await lien(s, t),
    a = await entre('tps3-aaaa'),
    b = await entre('tps3-aaaa'),
    ws = sockets.at(-1),
    gros = 'x'.repeat(8000);
  let recus = 0;
  ws.on('message', () => recus++);
  ws.pause();
  // assez pour remplir les tampons du système, au débit permis
  for (let k = 1; k <= 1500; k++) {
    await a.presence({ k, gros: gros + k, ...(k === 700 ? { seul: 1 } : k === 1400 ? { seul: null, fin: 1 } : {}) });
    if (k % 2) await new Promise((r) => setTimeout(r, 9));
  }
  const enAttente = [...[...s.salles.values()][0].values()].find((o) => o.id === moi(b)).attend.size;
  ws.resume();
  await jusqua(() => de(b, moi(a)).k === 1500);
  assert.equal(de(b, moi(a)).fin, 1);
  assert.ok(!('seul' in de(b, moi(a))));
  if (enAttente) assert.ok(recus < 1500);
  t.diagnostic(`fondu : ${enAttente ? 'oui' : 'non'}, ${recus} messages reçus sur 1500`);
});
