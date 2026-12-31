/* Ce qu'il faut pour lancer le jeu sans Internet : un serveur de fichiers, les bibliothèques prises dans node_modules
   au lieu de jsDelivr, et un petit relais Nostr en mémoire à la place des relais publics. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { demarre } from '../serveur/serveur.mjs';

const RACINE = fileURLToPath(new URL('..', import.meta.url)),
  RELAIS = 'wss://relais.test/',
  TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.flac': 'audio/flac', '.webm': 'video/webm', '.webp': 'image/webp' };

export async function serveur() {
  const s = createServer(async (q, r) => {
    const chemin = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)),
      f = join(RACINE, chemin.endsWith(sep) ? chemin + 'index.html' : chemin);
    try {
      const corps = await readFile(f);
      r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }).end(corps);
    } catch {
      r.writeHead(chemin === '/favicon.ico' ? 204 : 404).end();
    }
  });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  // SERVEUR=1 : les mêmes essais, reliés par le serveur de jeu au lieu de la liaison directe ; ou SERVEUR=wss://… pour un serveur installé
  const loin = /^wss:/.test(process.env.SERVEUR) && process.env.SERVEUR,
    jeu = process.env.SERVEUR && !loin ? await demarre({ port: 0 }) : null,
    lien = loin || (jeu && `ws://127.0.0.1:${jeu.port}`);
  return {
    url: `http://127.0.0.1:${s.address().port}/` + (lien ? `?serveur=${lien}` : ''),
    ferme: () => (jeu?.ferme(), s.closeAllConnections(), s.close()),
  };
}

// Les mêmes fichiers que sur jsDelivr. Une version différente de celle d'index.html est une erreur.
export async function jsdelivr(route) {
  const [, nom, version, fichier] = new URL(route.request().url()).pathname.match(/^\/npm\/([^@/]+)@([^/]+)\/(.+)$/),
    base = join(RACINE, 'node_modules', nom),
    { version: ici } = JSON.parse(await readFile(join(base, 'package.json'), 'utf8'));
  if (ici !== version) {
    console.error(`index.html demande ${nom} ${version}, package.json installe ${ici} : mets la même version aux deux endroits.`);
    return route.abort();
  }
  const corps = await readFile(join(base, fichier)).catch(() => null);
  return route.fulfill({ status: corps ? 200 : 404, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: corps || '' });
}

// Relais Nostr réduit au nécessaire : chaque message est transmis à ceux qui se sont abonnés à son sujet.
export function relais() {
  const abonnes = new Map(); // connexion -> { abonnement: filtre }
  return (ws) => {
    const moi = new Map(),
      dit = (o, a = ws) => a.send(JSON.stringify(o));
    abonnes.set(ws, moi);
    ws.onClose(() => abonnes.delete(ws));
    ws.onMessage((t) => {
      const [type, a, filtre] = JSON.parse(t);
      if (type === 'REQ') {
        moi.set(a, filtre);
        dit(['EOSE', a]);
      } else if (type === 'CLOSE') moi.delete(a);
      else if (type === 'EVENT') {
        dit(['OK', a.id, true, '']);
        const sujets = a.tags.filter((x) => x[0] === 'x').map((x) => x[1]);
        for (const [autre, L] of abonnes)
          for (const [id, f] of L) if (f.kinds.includes(a.kind) && f['#x'].some((x) => sujets.includes(x))) dit(['EVENT', id, a], autre);
      }
    });
  };
}

/* Ouvre le jeu dans un navigateur à part et note toutes les erreurs de la page.
   essai : le jeu expose ses réglages dans window.G (voir la fin de js/game.js) mais ne tourne plus tout seul ; on fait donc
   avancer les images ici. Le navigateur se ferme à la fin du test t, même s'il échoue. */
export async function navigateur(t, url, { relais, essai = false } = {}) {
  const nav = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  t.after(() => nav.close());
  const page = await nav.newPage({ viewport: { width: 640, height: 360 } }),
    erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.stack || String(e)));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text() + ' ' + m.location().url));
  await page.route(/^https:\/\//, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' })); // polices de Google
  await page.route('https://cdn.jsdelivr.net/**', jsdelivr);
  if (relais) await page.routeWebSocket(RELAIS, relais);
  await page.addInitScript(
    ([adresse, essai]) => {
      window.P2P_RELAYS = [adresse];
      if (!essai) return;
      window.__TEST = true;
      // sans fenêtre, une souris capturée invente parfois un déplacement au clic, qui dérègle la visée ; le jeu sait s'en passer
      Element.prototype.requestPointerLock = () => Promise.reject(new Error('capture refusée'));
      let avant = performance.now();
      const image = (t) => {
        requestAnimationFrame(image);
        // sans carte graphique, une image peut prendre une demi-seconde : on rattrape par petits pas pour rester en temps réel
        const dt = Math.min(1.2, Math.max(0.001, (t - avant) / 1000));
        avant = t;
        if (!window.ready) return;
        if (!G.NET.ready) return G.NET.step();
        for (let reste = dt; reste > 0; reste -= 0.04) G.tick(Math.min(reste, 0.04));
        G.render(Math.min(dt, 0.05));
      };
      requestAnimationFrame(image);
    },
    [RELAIS, essai],
  );
  await page.goto(url);
  // le jeu est prêt, ou il a affiché son message d'échec
  await page.waitForFunction(() => window.ready || window.koed, null, { timeout: 60000 }).catch(() => {
    throw new Error('Le jeu n’a pas démarré en une minute.\n' + erreurs.join('\n'));
  });
  if (await page.evaluate(() => !!window.koed)) throw new Error((await page.textContent('#load')) + '\n' + erreurs.join('\n'));
  return { page, erreurs };
}
