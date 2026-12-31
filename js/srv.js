/* Liaison par le serveur de jeu (serveur/serveur.mjs) : mêmes appels que p2p.js, net.js ne voit pas la différence.
   Le serveur transmet les états des joueurs ; les règles restent chez le chef du groupe, donc tous les modes marchent.
   Une coupure courte se répare toute seule : on revient avec le même identifiant, et tout l'état. */
import { APP } from './p2p.js';
const ADRESSE = '', // wss://… une fois le serveur installé ; vide : liaison directe entre joueurs
  essai = new URLSearchParams(location.search).get('serveur') || '',
  PERMIS = /^(ws:\/\/(localhost|127\.0\.0\.1)(:\d+)?|wss:\/\/[a-z0-9-]+\.hstgr\.cloud)\/?$/, // ?serveur= : chez soi, ou un VPS Hostinger à essayer
  INSISTE = 20000, // coupure : on essaie de revenir pendant ce temps
  PLEIN = 24000;
export const adresse = () => (PERMIS.test(essai) ? essai : ADRESSE);

const ouvre = (url) =>
  new Promise((ok, non) => {
    const ws = new WebSocket(url),
      z = setTimeout(() => (ws.close(), non(new Error('lent'))), 6000);
    ws.onopen = () => (clearTimeout(z), ok(ws));
    ws.onerror = () => (clearTimeout(z), non(new Error('injoignable')));
  });
const hasard = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join('');
const attends = (ms) => new Promise((r) => setTimeout(r, ms));

export async function createServeur() {
  const url = adresse();
  if (!url) return null;
  try {
    (await ouvre(url)).close();
  } catch {
    return null; // serveur éteint : on repasse en liaison directe
  }
  const join = async (name) => {
    const me = hasard(),
      cle = hasard(),
      seen = new Map(),
      fs = new Set(),
      perdu = new Set();
    let ws = null,
      mine = {},
      reste = {}, // ce qui a changé et n'est pas encore parti
      dits = {}, // dernière valeur envoyée de chaque champ
      ms = {},
      snap = null,
      closed = false;
    const patch = (o, p) => {
      const n = { ...o };
      for (const k in p)
        if (p[k] == null) delete n[k];
        else n[k] = p[k];
      return n;
    };
    const peers = () => (snap ||= [{ peer: me, sameTab: true, isMe: true, kind: 'viewer', presence: mine }, ...[...seen].map(([peer, presence]) => ({ peer, sameTab: false, isMe: false, kind: 'viewer', presence }))]);
    const changed = () => {
      snap = null;
      for (const f of fs) f({ peers: peers() });
    };
    // seulement les champs qui ont changé ; si la connexion ne suit pas, ils se fondent dans l'envoi suivant
    const envoie = () => {
      if (closed || ws?.readyState !== 1 || ws.bufferedAmount > PLEIN) return;
      const p = {};
      let n = 0;
      for (const k in reste) {
        const t = JSON.stringify(reste[k] ?? null);
        if (dits[k] === t) continue;
        dits[k] = t;
        p[k] = reste[k] ?? null;
        n++;
      }
      reste = {};
      if (n) ws.send(JSON.stringify({ p }));
    };
    const recoit = (m) => {
      if (m.i) {
        const neuf = !seen.has(m.i);
        seen.set(m.i, patch(m.neuf ? {} : seen.get(m.i), m.p));
        if (neuf) changed();
        else snap = null;
      } else if (m.bye) seen.delete(m.bye) && changed();
      else if (m.ms) ms = m.ms;
    };
    const entre = async () => {
      const w = await ouvre(url);
      await new Promise((ok, non) => {
        const z = setTimeout(() => (w.close(), non({ code: 'upstream_error' })), 6000);
        w.onmessage = (e) => {
          const m = JSON.parse(e.data);
          if (m.non) return (clearTimeout(z), non({ code: m.non }));
          if (!m.moi) return;
          clearTimeout(z);
          seen.clear();
          for (const k in m.tous) seen.set(k, m.tous[k]);
          w.onmessage = (e) => recoit(JSON.parse(e.data));
          ok();
        };
        w.onclose = () => (clearTimeout(z), non({ code: 'upstream_error' }));
        w.send(JSON.stringify({ salle: APP + ':' + name, id: me, cle, p: mine }));
        reste = {};
        dits = Object.fromEntries(Object.entries(mine).map(([k, v]) => [k, JSON.stringify(v)]));
      });
      if (closed) return w.close(); // parti pendant ce temps
      ws = w;
      w.onclose = revient;
      changed();
      envoie();
    };
    const revient = async () => {
      ms = {};
      for (const fin = performance.now() + INSISTE; !closed && performance.now() < fin; await attends(1000))
        try {
          return await entre();
        } catch {}
      if (closed) return;
      closed = true;
      clearInterval(timer);
      for (const f of perdu) f();
    };
    try {
      await entre();
    } catch (e) {
      throw { code: e.code || 'upstream_error' };
    }
    const timer = setInterval(() => {
      for (const _ in reste) return envoie();
    }, 40);
    const bye = () => ws?.readyState === 1 && ws.send('{"bye":1}');
    addEventListener('pagehide', bye);
    return {
      name,
      peers,
      vite: true,
      relais: true, // un seul envoi, quel que soit le nombre de joueurs
      // d'un joueur à l'autre, l'aller-retour passe deux fois par le serveur
      ligne: (id) => (seen.has(id) ? { ms: ms[id] != null && ms[me] != null ? ms[id] + ms[me] : null, perte: 0 } : null),
      connected: () => !closed && ws?.readyState === 1,
      onPeers(f, g) {
        fs.add(f);
        if (g) perdu.add(g);
        return () => fs.delete(f);
      },
      async presence(p) {
        if (closed) return;
        mine = patch(mine, p);
        snap = null;
        Object.assign(reste, p);
        envoie();
      },
      async leave() {
        if (closed) return;
        envoie();
        bye();
        closed = true;
        clearInterval(timer);
        removeEventListener('pagehide', bye);
        ws?.close();
      },
    };
  };
  return { direct: true, join, trouble: () => false, peers: () => [], onPeers: () => () => {}, presence: async () => {} };
}
