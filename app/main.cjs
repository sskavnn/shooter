/* L'application PC : une fenêtre qui fait tourner le même jeu que la page web.
   Le jeu est embarqué (jeu/, fabriqué par outils/copie-jeu.mjs). Si la page en ligne porte un numéro de version plus récent,
   c'est elle qui est jouée : tout le groupe reste sur la même version sans réinstaller. Dans les deux cas l'adresse reste
   app://jeu/, donc skins, pièces et réglages restent au même endroit. */
const { app, BrowserWindow, Menu, net, protocol, shell } = require('electron');
const { readFile } = require('node:fs/promises');
const path = require('node:path');

const SITE = 'https://sskavnn.github.io/shooter/',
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
  page = '';
async function choisit() {
  libs = JSON.parse(await readFile(path.join(JEU, 'libs.json'), 'utf8'));
  page = await readFile(path.join(JEU, 'index.html'), 'utf8');
  if (process.argv.includes('--hors-ligne')) return;
  try {
    const r = await net.fetch(SITE + 'index.html', { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    const html = r.ok ? await r.text() : '';
    if (version(html) > version(page)) [enLigne, page] = [true, embarque(html)];
  } catch {
    // pas d'Internet : le jeu embarqué
  }
}

async function sert(requete) {
  const { pathname, search } = new URL(requete.url);
  const chemin = decodeURIComponent(pathname).replace(/^\/+/, '') || 'index.html';
  const reponse = (corps, ext) => new Response(corps, { headers: { 'content-type': TYPES[ext] || 'application/octet-stream' } });
  if (chemin === 'index.html') return reponse(page, '.html');
  const fichier = path.join(JEU, chemin);
  if (!fichier.startsWith(JEU + path.sep)) return new Response(null, { status: 403 });
  if (enLigne && !chemin.startsWith('vendor/')) return net.fetch(SITE + pathname.slice(1) + search);
  try {
    return reponse(await readFile(fichier), path.extname(fichier));
  } catch {
    return new Response(null, { status: 404 });
  }
}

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
  w.loadURL('app://jeu/index.html');
  return w;
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  let w = null;
  app.on('second-instance', () => w && (w.isMinimized() && w.restore(), w.focus()));
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null); // pas de Ctrl+W ni Ctrl+R au milieu d'une partie
    protocol.handle('app', sert);
    await choisit();
    w = fenetre();
  });
  app.on('window-all-closed', () => app.quit());
}
