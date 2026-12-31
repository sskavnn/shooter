/* L'application PC : une fenêtre qui fait tourner le même jeu que la page web.
   Le jeu est embarqué (jeu/, fabriqué par outils/copie-jeu.mjs). Au lancement, une version plus récente publiée sur le serveur
   est téléchargée puis jouée (maj.cjs) : tout le groupe reste sur la même version sans réinstaller. Si le serveur ne répond
   pas, c'est la page en ligne, quand elle est plus récente. Dans tous les cas l'adresse reste app://jeu/, donc skins, pièces et réglages restent au même endroit. */
const { app, BrowserWindow, Menu, net, protocol, shell } = require('electron');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { installee, telecharge } = require('./maj.cjs');

const SERVEUR = process.env.FPS_MAJ || 'https://srv2322363.hstgr.cloud/jeu/',
  SITE = 'https://sskavnn.github.io/shooter/',
  JEU = path.join(__dirname, 'jeu'),
  TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.flac': 'audio/flac', '.woff2': 'font/woff2' };

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
// la vraie carte graphique, même sur un portable qui en a deux ou avec un pilote que Chromium boude
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const version = (html) => Number(/src="js\/game\.js\?v=(\d+)"/.exec(html)?.[1] || 0);
// les bibliothèques embarquées remplacent jsDelivr, à condition que la version demandée soit la même
let libs = [];
const embarque = (html) => libs.reduce((h, [de, vers]) => h.split(de).join(vers), html);

let enLigne = false,
  dossier = JEU, // d'où viennent les fichiers du jeu, sauf vendor/
  page = '';
async function choisit(avance) {
  libs = JSON.parse(await readFile(path.join(JEU, 'libs.json'), 'utf8'));
  page = await readFile(path.join(JEU, 'index.html'), 'utf8');
  const MAJ = path.join(app.getPath('userData'), 'maj'),
    prend = async (o) => {
      const html = await readFile(path.join(o.dossier, 'index.html'), 'utf8').catch(() => '');
      if (version(html) > version(page)) [dossier, page] = [o.dossier, embarque(html)];
    };
  const deja = await installee(MAJ);
  if (deja) await prend(deja);
  if (process.argv.includes('--hors-ligne')) return;
  try {
    const o = await telecharge({ fetch: (u, q) => net.fetch(u, q), serveur: SERVEUR, maj: MAJ, version: version(page), sources: [...new Set([dossier, JEU])], avance });
    if (o) await prend(o);
    return;
  } catch (e) {
    console.error('mise à jour : ' + e.message); // serveur éteint : la page en ligne
  }
  try {
    const r = await net.fetch(SITE + 'index.html', { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    const html = r.ok ? await r.text() : '';
    if (version(html) > version(page)) [enLigne, page] = [true, embarque(html)];
  } catch {
    // pas d'Internet : le jeu qu'on a
  }
}

async function sert(requete) {
  const { pathname, search } = new URL(requete.url);
  const chemin = decodeURIComponent(pathname).replace(/^\/+/, '') || 'index.html';
  const reponse = (corps, ext) => new Response(corps, { headers: { 'content-type': TYPES[ext] || 'application/octet-stream' } });
  if (chemin === 'index.html') return reponse(page, '.html');
  const vendor = chemin.startsWith('vendor/'),
    base = vendor ? JEU : dossier,
    fichier = path.join(base, chemin);
  if (!fichier.startsWith(base + path.sep)) return new Response(null, { status: 403 });
  if (enLigne && !vendor) return net.fetch(SITE + pathname.slice(1) + search);
  try {
    return reponse(await readFile(fichier), path.extname(fichier));
  } catch {
    return new Response(null, { status: 404 });
  }
}

const ATTENTE = '<title>FPS</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#000;color:#bbb;font:20px sans-serif">';

function fenetre() {
  const w = new BrowserWindow({
    width: 1600,
    height: 900,
    backgroundColor: '#000000',
    show: false,
    title: 'FPS',
    icon: path.join(__dirname, 'jeu', 'icone.png'),
    // celui qui héberge la partie continue de tourner même fenêtre réduite
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false, spellcheck: false },
  });
  w.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown' || i.isAutoRepeat) return;
    if (i.key === 'F11') (e.preventDefault(), w.setFullScreen(!w.isFullScreen()));
  });
  // les liens vers ailleurs s'ouvrent dans le navigateur, la fenêtre ne quitte jamais le jeu
  w.webContents.setWindowOpenHandler(({ url }) => (/^https:/.test(url) && shell.openExternal(url), { action: 'deny' }));
  w.webContents.on('will-navigate', (e, url) => url.startsWith('app://jeu/') || e.preventDefault());
  w.once('ready-to-show', () => {
    w.maximize();
    w.show();
    // plein écran de la fenêtre, pas de la page : Échap rend la souris sans en sortir
    if (!process.argv.includes('--fenetre')) w.setFullScreen(true);
  });
  w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(ATTENTE));
  return w;
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  let w = null;
  app.on('second-instance', () => w && (w.isMinimized() && w.restore(), w.focus()));
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null); // pas de Ctrl+W ni Ctrl+R au milieu d'une partie
    protocol.handle('app', sert);
    w = fenetre();
    let dit = -1;
    await choisit((k) => {
      const n = Math.floor(k * 100);
      if (n === dit || w.isDestroyed()) return;
      dit = n;
      w.webContents.executeJavaScript(`document.body.textContent = 'Mise à jour du jeu, ${n} %'`).catch(() => {});
    });
    if (!w.isDestroyed()) w.loadURL('app://jeu/index.html');
  });
  app.on('window-all-closed', () => app.quit());
}
