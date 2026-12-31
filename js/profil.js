/* Profil attaché au pseudo : skins, pièces, caisses, niveaux et tenue.
   Dans ce navigateur, chaque pseudo garde le sien. Vers un autre appareil, on passe par un lien personnel : tout le profil est écrit
   dans le lien, après le #, que le navigateur n'envoie à aucun serveur. Rien n'est stocké ailleurs. */
import { CADEAUX } from './stash.js';
const cleNom = (n) => String(n || '').trim().toLowerCase(),
  ent = (v, max = 1e9) => Math.max(0, Math.min(max, Math.floor(+v) || 0));
// un profil enregistré avant un cadeau le reçoit à la lecture
const manque = (g) => CADEAUX.slice(ent(g) || 1).reduce((a, b) => a + b, 0);
const code = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (t) => {
  try {
    if (!/^[\w-]{20,12000}$/.test(t)) return null;
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
    // un lien peut être abîmé ou trafiqué : on ne garde que ce qui a la bonne forme (le reste est vérifié par l'inventaire)
    if (o?.v !== 1 || typeof o.i !== 'string' || !/^[a-z0-9]{8,20}$/.test(o.i) || typeof o.p !== 'string' || !Array.isArray(o.inv) || o.inv.length > 400) return null;
    return { v: 1, i: o.i, p: o.p, n: ent(o.n), inv: o.inv.filter((k) => typeof k === 'string'), c: ent(o.c, 1e7), d: [ent(o.d?.[0], 99) + manque(o.g), ent(o.d?.[1], 99)], g: CADEAUX.length, y: ent(o.y, 99), m: o.m && typeof o.m === 'object' ? o.m : {}, e: Array.isArray(o.e) ? o.e : [], k: o.k, l: o.l, t: ent(o.t, 255), s: ent(o.s, 99) };
  } catch {
    return null;
  }
};
/* Réunit deux états. Même profil : le plus récent donne pièces et caisses. Profils nés séparément : on garde le mieux des deux,
   sauf les caisses offertes, qui ne se cumulent pas. Un skin gagné n'est jamais perdu. */
export function reunit(a, b) {
  const inv = [...new Set([...a.inv, ...b.inv])],
    m = { ...a.m };
  for (const k in b.m) m[k] = Math.max(ent(m[k]), ent(b.m[k]));
  const meme = a.i === b.i,
    neuf = b.n > a.n ? b : a;
  return meme
    ? { ...neuf, inv, m }
    : { ...b, n: Math.max(a.n, b.n) + 1, inv, m, c: Math.max(a.c, b.c), y: Math.max(a.y, b.y), d: [Math.min(a.d[0], b.d[0]), Math.min(a.d[1], b.d[1])] };
}
export function createProfil({ store, $, STASH, nom, setNom, skin, setSkin, page, base }) {
  const Z = {},
    neuf = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => (x % 36).toString(36)).join('');
  let id = store.get('pid', ''),
    recu = null;
  if (!/^[a-z0-9]{8,20}$/.test(id)) store.set('pid', (id = neuf()));
  const etat = () => ({ v: 1, i: id, p: nom(), ...STASH.etat(), s: skin() }),
    pose = (o) => {
      store.set('pid', (id = o.i));
      STASH.pose(o);
      setSkin(o.s);
    },
    range = () => {
      const t = store.get('profils', {});
      return t && typeof t === 'object' && !Array.isArray(t) ? t : {};
    };
  // un pseudo n'est qu'un nom : en changer garde tout. Les profils mis de côté sont rangés par numéro, pas par nom.
  const garde = (t, o) => (t[o.i] = code(o)),
    autres = () => Object.values(range()).map(decode).filter((o) => o && o.i !== id),
    ote = (i) => {
      const t = {};
      for (const o of autres()) if (o.i !== i) garde(t, o);
      return t;
    };
  Z.nomme = () => {
    $('#profmsg').textContent = 'Pseudo changé : tes skins, tes pièces et tes caisses te suivent.';
    Z.draw();
  };
  // échange : le profil en cours est mis de côté, l'autre prend sa place
  const reprend = (o) => {
    const t = ote(o.i);
    garde(t, etat());
    store.set('profils', t);
    pose(o);
    setNom(o.p, true);
    $('#profmsg').textContent = 'Tu joues avec le profil de ' + nom() + '.';
    Z.draw();
  };
  Z.lien = () => base() + '#profil=' + code(etat());
  const prend = () => {
    const o = recu,
      moi = etat(),
      p = nom();
    recu = null;
    if (o.i !== moi.i && cleNom(p) !== cleNom(o.p) && moi.inv.length && store.get('pseudo', '')) {
      // quelqu'un d'autre joue déjà ici : son profil est mis de côté
      const q = autres().find((q) => q.i === o.i),
        t = ote(o.i);
      garde(t, moi);
      store.set('profils', t);
      pose(q ? reunit(q, o) : o);
    } else pose(reunit(moi, o));
    setNom(o.p, true);
    $('#profmsg').textContent = 'Profil de ' + nom() + ' récupéré sur cet appareil.';
    Z.draw();
  };
  Z.draw = () => {
    const o = STASH.etat(),
      s = (n, t) => n.toLocaleString('fr-FR') + ' ' + t + (n > 1 ? 's' : '');
    $('#pseudo2').value = nom();
    $('#profsum').textContent = s(o.inv.length, 'skin') + ', ' + s(o.c, 'pièce') + (o.d[0] + o.d[1] ? ', ' + s(o.d[0] + o.d[1], 'caisse') + ' à ouvrir' : '') + '.';
    const L = autres(),
      box = $('#profautres');
    box.hidden = !L.length;
    box.textContent = '';
    if (L.length) {
      const h = document.createElement('h3');
      h.className = 'sp';
      h.textContent = 'Autres profils sur cet appareil';
      const d = document.createElement('div');
      d.className = 'row';
      for (const q of L) {
        const e = document.createElement('button');
        e.textContent = q.p + ' · ' + s(q.inv.length, 'skin');
        e.onclick = () => reprend(q);
        d.append(e);
      }
      box.append(h, d);
    }
    $('#profin').hidden = !recu;
    if (recu) $('#profq').textContent = 'Ce lien contient le profil de ' + recu.p + ' : ' + s(recu.inv.length, 'skin') + ' et ' + s(recu.c, 'pièce') + '. Le récupérer sur cet appareil ?';
  };
  Z.boot = () => {
    $('#pseudo2').onchange = (e) => {
      setNom(e.target.value);
      Z.draw();
    };
    $('#proflien').onclick = async () => {
      const l = Z.lien(),
        c = $('#proftxt');
      try {
        await navigator.clipboard.writeText(l);
        $('#profmsg').textContent = 'Lien copié. Ouvre-le sur ton autre appareil.';
        c.hidden = true;
      } catch {
        // copie refusée par le navigateur : le lien s'affiche, prêt à être copié à la main
        c.value = l;
        c.hidden = false;
        c.select();
        $('#profmsg').textContent = 'Copie ce lien et ouvre-le sur ton autre appareil.';
      }
    };
    $('#profoui').onclick = prend;
    $('#profnon').onclick = () => {
      recu = null;
      Z.draw();
    };
    const ouvre = (t) => {
      recu = decode(t);
      $('#profmsg').textContent = recu ? '' : 'Ce lien de profil est incomplet ou abîmé. Refais-en un sur l’autre appareil.';
      page();
      Z.draw();
    };
    const lit = () => {
      const h = /^#profil=(.+)$/.exec(location.hash);
      if (!h) return;
      history.replaceState(null, '', location.pathname + location.search); // le lien ne reste pas dans la barre d'adresse
      ouvre(h[1]);
    };
    // l'application PC n'a pas de barre d'adresse : le lien de profil se colle ici
    if (location.protocol === 'app:') {
      const c = document.createElement('input');
      c.id = 'profcolle';
      c.type = 'text';
      c.placeholder = 'Colle ici un lien de profil';
      c.setAttribute('aria-label', 'Lien de profil à récupérer');
      c.onkeydown = (e) => e.stopPropagation();
      c.oninput = () => {
        const t = /#profil=([\w-]+)/.exec(c.value);
        if (!t) return;
        c.value = '';
        ouvre(t[1]);
      };
      $('#proftxt').after(c);
    }
    addEventListener('hashchange', lit);
    Z.draw();
    lit();
  };
  return Z;
}
