/* Serveur de jeu : il relie les joueurs d'un groupe, à la place de la liaison directe entre navigateurs (js/p2p.js).
   Il ne connaît pas les règles : il garde le dernier état de chaque joueur et transmet aux autres ce qui change. Le chef du
   groupe tient toujours le match (js/net.js), et la main passe au suivant s'il part. Rien n'est écrit sur le disque.
   Messages, en JSON. Reçus :  { salle, id, cle, p } pour entrer ou revenir, { p } ce qui change, { bye: 1 }
                      Envoyés : { moi, tous }, { i, p } ce qui change, { i, p, neuf: 1 } l'état entier, { bye: id }, { ms: { id: ping } }, { non: raison }
   Réglages par variables d'environnement : PORT, HOTE. Côté joueur : js/srv.js. */
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
// require et non import : trouve aussi le paquet « node-ws » d'Ubuntu et de Debian
const { WebSocketServer } = createRequire(import.meta.url)('ws');

const PLACES = 24, // par salle, comme en liaison directe ; le jeu en fait jouer 10
  SALLES = 200,
  PAR_IP = 24, // connexions en même temps : plusieurs amis peuvent partager une box
  ENTREES = 60, // par minute et par adresse, contre la recherche de codes au hasard
  DEBIT = 200, // messages par seconde et par joueur ; le jeu en envoie 60
  RETOUR = 10000, // place gardée après une coupure
  MUET = 9000, // plus de réponse : connexion perdue
  PLEIN = 32000; // octets en attente chez un joueur trop lent : au-delà, on ne lui garde que le dernier état

const objet = (o) => !!o && typeof o === 'object' && !Array.isArray(o),
  mot = (s, n) => typeof s === 'string' && s.length >= 8 && s.length <= n && /^[\w:.-]+$/.test(s),
  applique = (o, p) => {
    for (const k of Object.keys(p))
      if (k === '__proto__') continue;
      else if (p[k] === null) delete o[k];
      else o[k] = p[k];
  };

export function demarre({ port = 8090, hote = '127.0.0.1', retour = RETOUR, muet = MUET } = {}) {
  const salles = new Map(), // nom -> Map(id -> joueur)
    ips = new Map(), // adresse -> { n: connexions, e: entrées cette minute }
    http = createServer((q, r) => {
      const joueurs = [...salles.values()].reduce((n, S) => n + S.size, 0);
      r.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }).end(`Serveur de jeu en marche. Groupes : ${salles.size}, joueurs : ${joueurs}.\n`);
    }),
    wss = new WebSocketServer({ server: http, maxPayload: 32768, perMessageDeflate: false });

  const dit = (ws, t) => ws?.readyState === 1 && ws.send(t);
  // un joueur trop lent ne reçoit pas une file d'attente : ses messages en retard sont fondus en un seul
  const vide = (o) => {
    if (!o.attend.size || !o.ws || o.ws.bufferedAmount > PLEIN) return;
    for (const [i, a] of o.attend) dit(o.ws, JSON.stringify(a.neuf ? { i, p: a.p, neuf: 1 } : { i, p: a.p }));
    o.attend.clear();
  };
  const etat = (S, de, p, neuf) => {
    let t;
    for (const o of S.values()) {
      if (o === de || !o.ws) continue;
      const a = o.attend.get(de.id);
      if (!a && o.ws.bufferedAmount <= PLEIN) dit(o.ws, (t ||= JSON.stringify(neuf ? { i: de.id, p, neuf: 1 } : { i: de.id, p })));
      else if (!a || neuf) o.attend.set(de.id, { p: { ...p }, neuf });
      else if (a.neuf) applique(a.p, p);
      else Object.assign(a.p, p); // un null doit rester un null : il efface la valeur à l'arrivée
      if (a) vide(o);
    }
  };
  const sort = (S, o) => {
    clearTimeout(o.fin);
    if (S.get(o.id) !== o) return;
    S.delete(o.id);
    for (const a of S.values()) (a.attend.delete(o.id), dit(a.ws, JSON.stringify({ bye: o.id })));
    if (!S.size) salles.delete(o.salle);
  };

  wss.on('connection', (ws, q) => {
    // derrière Caddy, sur la même machine, la vraie adresse est la dernière de cet en-tête
    const local = /^(::ffff:)?127\.|^::1$/.test(q.socket.remoteAddress || ''),
      ip = (local && q.headers['x-forwarded-for']?.split(',').at(-1).trim()) || q.socket.remoteAddress,
      I = ips.get(ip) || { n: 0, e: 0 };
    ips.set(ip, I);
    I.n++;
    let S = null,
      moi = null,
      jetons = DEBIT,
      vu = Date.now();
    const non = (raison) => (dit(ws, JSON.stringify({ non: raison })), ws.close());
    ws.vu = vu;
    ws.on('error', () => {});
    ws.on('pong', () => {
      ws.vu = Date.now();
      if (ws.top) ws.ms = ws.ms == null ? ws.vu - ws.top : ws.ms * 0.7 + (ws.vu - ws.top) * 0.3;
    });
    ws.on('close', () => {
      if (!--I.n && !I.e) ips.delete(ip);
      if (!moi || moi.ws !== ws) return; // déjà revenu par une autre connexion
      moi.ws = null;
      moi.attend.clear();
      moi.fin = setTimeout(sort, retour, S, moi);
    });
    if (I.n > PAR_IP) return non('trop');
    ws.on('message', (d, binaire) => {
      const t = Date.now();
      jetons = Math.min(DEBIT, jetons + ((t - vu) * DEBIT) / 1000) - 1;
      vu = ws.vu = t;
      if (jetons < -DEBIT) return ws.terminate();
      if (binaire) return;
      let m;
      try {
        m = JSON.parse(d);
      } catch {
        return;
      }
      if (!objet(m)) return;
      if (!moi) {
        if (!mot(m.salle, 64) || !mot(m.id, 40) || !mot(m.cle, 40)) return non('refus');
        if (++I.e > ENTREES) return non('trop');
        S = salles.get(m.salle);
        if (!S) {
          if (salles.size >= SALLES) return non('trop');
          salles.set(m.salle, (S = new Map()));
        }
        const avant = S.get(m.id);
        if (avant ? avant.cle !== m.cle : S.size >= PLACES) return non(avant ? 'refus' : 'pleine');
        moi = avant || { id: m.id, cle: m.cle, salle: m.salle, p: {}, attend: new Map() };
        clearTimeout(moi.fin);
        const vieux = moi.ws;
        moi.ws = ws;
        moi.attend.clear();
        vieux?.terminate();
        S.set(moi.id, moi);
        moi.p = {};
        if (objet(m.p)) applique(moi.p, m.p);
        dit(ws, JSON.stringify({ moi: moi.id, tous: Object.fromEntries([...S].filter(([id]) => id !== moi.id).map(([id, o]) => [id, o.p])) }));
        etat(S, moi, moi.p, true);
      } else if (moi.ws !== ws) return;
      else if (m.bye) (sort(S, moi), ws.close());
      else if (objet(m.p)) {
        applique(moi.p, m.p);
        if (Object.keys(moi.p).length > 80) return ws.terminate();
        etat(S, moi, m.p);
      }
    });
  });

  // le navigateur répond tout seul à ces appels, même quand l'onglet est caché
  const battement = setInterval(() => {
      const t = Date.now();
      for (const ws of wss.clients) {
        if (t - ws.vu > muet) ws.terminate();
        else if (ws.readyState === 1) ((ws.top = t), ws.ping());
      }
      for (const S of salles.values()) {
        const ms = JSON.stringify({ ms: Object.fromEntries([...S.values()].filter((o) => o.ws?.ms != null).map((o) => [o.id, Math.round(o.ws.ms)])) });
        for (const o of S.values()) dit(o.ws, ms);
      }
    }, 1000),
    rattrape = setInterval(() => {
      for (const S of salles.values()) for (const o of S.values()) vide(o);
    }, 15),
    minute = setInterval(() => {
      for (const [ip, I] of ips) if (((I.e = 0), !I.n)) ips.delete(ip);
    }, 60000);

  return new Promise((ok, ko) => {
    http.once('error', ko);
    http.listen(port, hote, () =>
      ok({
        port: http.address().port,
        salles,
        ferme() {
          for (const z of [battement, rattrape, minute]) clearInterval(z);
          for (const S of salles.values()) for (const o of S.values()) clearTimeout(o.fin);
          for (const ws of wss.clients) ws.terminate();
          http.close();
        },
      }),
    );
  });
}

if (process.argv[1] && import.meta.url.endsWith('/serveur.mjs') && process.argv[1].endsWith('serveur.mjs')) {
  const s = await demarre({ port: +process.env.PORT || 8090, hote: process.env.HOTE || '127.0.0.1' });
  console.log('Serveur de jeu prêt sur le port ' + s.port);
}
