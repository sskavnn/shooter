/* Filme les courtes vidéos du Lab (img/lab/<nom>.webm et .webp) dans le vrai jeu, image par image : l'horloge est tenue ici, le film
   est donc fluide même sans carte graphique. Les modes tournent avec deux ou trois pages reliées par une liaison factice.
     node outils/filme-lab.mjs grappin parade ...     (rien : toutes)
   SORTIE=dossier : garde les images et n'écrit pas dans img/lab. Il faut ffmpeg avec libvpx-vp9. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { serveur, jsdelivr } from '../tests/outils.js';
import { chromium } from 'playwright';
import { SCENES } from './scenes-lab.mjs';

const L = 640,
  H = 360,
  site = await serveur(),
  ESSAI = process.env.SORTIE || '',
  img = new URL('../img/lab/', import.meta.url).pathname;
mkdirSync(img, { recursive: true });

// dans la page, avant le jeu : la liaison factice, et une horloge que l'on peut arrêter
const avant = ([id, reglages]) => {
  window.__TEST = true;
  for (const k in reglages) localStorage.setItem('tps-' + k, JSON.stringify(reglages[k]));
  Element.prototype.requestPointerLock = () => Promise.reject(new Error('non'));
  const vrai = performance.now.bind(performance);
  let t = null;
  performance.now = () => t ?? vrai();
  window.fige = () => (t = vrai());
  window.avance = (dt) => (t += dt * 1000);
  let autres = [],
    mien = {};
  const pairs = () => [{ peer: id, sameTab: true, isMe: true, kind: 'viewer', presence: mien }, ...autres.map(([peer, presence]) => ({ peer, sameTab: false, isMe: false, kind: 'viewer', presence }))],
    salon = {
      vite: true,
      peers: pairs,
      onPeers: () => () => {},
      connected: () => true,
      ligne: () => ({ ms: 20, perte: 0 }),
      leave: async () => {},
      async presence(p) {
        mien = { ...mien };
        for (const k in p) p[k] == null ? delete mien[k] : (mien[k] = p[k]);
      },
    };
  window.recoit = (o) => (autres = o);
  window.envoie = () => JSON.stringify([id, mien]);
  window.claude = { use: async () => ({ join: async () => salon, peers: () => [], onPeers: () => () => {}, presence: async () => {} }) };
};

async function ouvre(nav, i, reglages, style, erreurs) {
  const page = await (await nav.newContext({ viewport: { width: L, height: H } })).newPage();
  page.on('pageerror', (e) => erreurs.push(e.stack || String(e)));
  await page.route(/^https:\/\//, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.route('https://cdn.jsdelivr.net/**', jsdelivr);
  await page.addInitScript(avant, ['joueur' + i, reglages]);
  await page.goto(site.url);
  await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
  await page.evaluate(([seul, style]) => {
    const gl = G.rd.getContext(),
      D = {};
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) D[k] = gl[k];
    window.dessine = (v) => {
      for (const k in D) gl[k] = v ? D[k] : () => {};
    };
    G.X.hints = false;
    document.head.append(Object.assign(document.createElement('style'), { textContent: '.hud{zoom:.5!important}#style,#toast,#bal{zoom:.62!important}#ret{scale:.62}#state,#fps,#rl,.slots kbd,#toast span{display:none!important}' + style + (seul ? '#zone,#clock{display:none!important}' : '') }));
    // de quoi écrire les scènes
    const cl = (v, a, b) => Math.max(a, Math.min(b, v));
    window.S = {
      t: 0,
      touche: (k) => (G.press(k), G.release(k)),
      tient: (...L) => {
        for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'KeyC', 'KeyE', 'Space']) L.includes(k) ? G.press(k) : G.release(k);
      },
      // tourne le regard vers un point ; v : vitesse
      vise(p, v = 9) {
        const c = G.cam.position,
          x = p.x - c.x,
          y = p.y - c.y,
          z = p.z - c.z,
          a = Math.atan2(-x, -z),
          b = Math.atan2(y, Math.hypot(x, z)),
          k = Math.min(1, v / 60),
          d = Math.atan2(Math.sin(a - G.yaw), Math.cos(a - G.yaw));
        G.yaw += d * k;
        G.pitch += (b - G.pitch) * k;
        return Math.abs(d) + Math.abs(b - G.pitch);
      },
      buste: (b) => ({ x: b.p.x, y: b.p.y + 1.25, z: b.p.z }),
      npc: () => G.bots.filter((b) => b.npc),
      net: (n) => G.bots.find((b) => b.net && b.name === n),
      m: (a, b) => G.m(a, b),
      // des gestes à leur heure (secondes ; avant 0, la caméra se place, rien n'est filmé), et ce qui se fait à chaque pas
      plan(L, chaque) {
        L.sort((a, b) => a[0] - b[0]);
        return (t) => {
          while (L.length && L[0][0] <= t) L.shift()[1]();
          chaque?.(t);
        };
      },
      // un bot de l'arène, seul, posé où l'on veut ; il ne décide plus rien
      bot(x, z, y = 0) {
        G.CERV.pense = () => {};
        for (let i = 0; i < 90 && !S.npc().length; i++) G.tick(1 / 60); // ils naissent quand on entre dans l'arène
        const b = S.npc()[0];
        Object.assign(b, { alive: true, hp: 100, inv: 0, cd: 99, bt: 0 });
        b.pose = (x, z) => {
          for (const o of S.npc()) if (o !== b) o.p.x = 90;
          if (!b.alive) return;
          Object.assign(b.p, { x, y, z });
          b.yaw = Math.atan2(-(G.P.p.x - x), -(G.P.p.z - z));
        };
        b.pose(x, z);
        return b;
      },
      cl,
      // sur la carte du match : une ligne dégagée de d mètres, large, la même dans toutes les pages
      async lieu(d) {
        const { ray, free, groundAt } = await import('./js/level.js');
        for (let r = 0; r < 30; r += 1.5)
          for (let k = 0; k < 24; k++) {
            const x = r * Math.cos((k * Math.PI) / 12),
              z = r * Math.sin((k * Math.PI) / 12),
              y = groundAt(x, z, 1);
            for (let a = 0; a < 16; a++) {
              const w = (a * Math.PI) / 8,
                f = { x: -Math.sin(w), z: -Math.cos(w) },
                c = { x: -f.z, z: f.x };
              let ok = true;
              for (let u = -4; ok && u <= d + 1; u += 1) for (const v of [-2, 0, 2]) if (!free(x + f.x * u + c.x * v, y + 0.05, z + f.z * u + c.z * v, 1.8) || Math.abs(groundAt(x + f.x * u + c.x * v, z + f.z * u + c.z * v, y + 1) - y) > 0.1) ok = false;
              if (ok && !ray({ x, y: y + 1.3, z }, { x: f.x, y: 0, z: f.z }, d).box) return { yaw: w, dos: w + Math.PI, a: (u = 0, v = 0) => [x + f.x * u + c.x * v, y + 0.02, z + f.z * u + c.z * v] };
            }
          }
        throw new Error('pas de place');
      },
      // tire sur un joueur tant qu'il est debout
      feu(b, tire, v = 10) {
        if (b?.alive) S.vise(S.buste(b), v);
        S.m(!!(tire && b?.alive), !!tire);
      },
    };
    window.pas = (joue, montre) => {
      for (let i = 0; i < 2; i++) {
        avance(1 / 60);
        S.t += 1 / 60;
        joue?.(S.t);
        G.tick(1 / 60);
        if (!montre || i) (dessine(montre), G.render(1 / 30));
      }
    };
  }, [!reglages.match, style]);
  return page;
}

async function filme(nom) {
  const c = SCENES[nom],
    n = c.joueurs || 1,
    erreurs = [],
    nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    dos = (ESSAI || '/tmp/filme-lab') + '/' + nom;
  rmSync(dos, { recursive: true, force: true });
  mkdirSync(dos, { recursive: true });
  const noms = ['Alpha', 'Bravo', 'Charlie'],
    P = await Promise.all(Array.from({ length: n }, (_, i) => ouvre(nav, i, { pseudo: noms[i], skin: [0, 3, 5][i], q: 1, ...(c.mode ? { match: { map: c.map ?? 3, f: 1, bt: 1, vu: 'libre', mode: c.mode } } : {}), }, c.style || '', erreurs)));
  let dits = P.map(() => '[]');
  // une image pour tout le monde : chacun reçoit ce que les autres viennent d'envoyer
  const image = async (montre) => {
    const autres = P.map((_, i) => '[' + dits.filter((d, k) => k !== i && d !== '[]').join() + ']');
    dits = await Promise.all(P.map((p, i) => p.evaluate(([o, v]) => (recoit(JSON.parse(o)), pas(window.joue, v), envoie()), [autres[i], montre && !i])));
  };
  if (n > 1) {
    let code;
    for (const [i, p] of P.entries()) {
      await p.click('#mpb');
      if (i) {
        dits = await Promise.all(P.map((p) => p.evaluate(() => envoie())));
        await p.evaluate((o) => recoit(o), dits.slice(0, i).map((d) => JSON.parse(d)));
        await p.fill('#code', code);
        await p.click('#mpjoin button');
      } else await p.click('#mpnew');
      await p.waitForSelector('#mpin:not([hidden])', { timeout: 60000 });
      code ||= await p.textContent('#mpcode');
      await p.evaluate(() => (G.NET.enter(), G.play()));
    }
  } else await P[0].evaluate(() => G.play());
  for (const p of P) await p.evaluate(() => fige());
  for (let i = 0; i < 40; i++) await image(!i);
  if (c.mode) {
    if (c.hasard != null) await P[0].evaluate((v) => (Math.random = () => v), c.hasard);
    for (const p of P) await p.evaluate(() => S.touche('KeyG'));
    for (let i = 0; ; i++) {
      await image(false);
      if (await P[0].evaluate((m) => G.NET.M.ph === 'play' && G.NET.M.mode === m, c.mode)) break;
      if (i > 900) throw new Error(nom + ' : le match ne part pas ' + (await P[0].evaluate(() => JSON.stringify([G.NET.M.ph, G.NET.count()]))));
    }
  }
  let k = 0;
  for (const s of c.scenes) {
    if (s.quand) // le temps passe, sans être filmé
      for (let i = 0; !(await P[0].evaluate(`(${s.quand})()`)); i++) {
        if (i > 900) throw new Error(nom + ' : la suite ne vient pas ' + (await P[0].evaluate(() => JSON.stringify([G.NET.M.ph, G.NET.M.n]))));
        await image(false);
      }
    for (const [i, p] of P.entries()) await p.evaluate(`(async()=>{S.t=${-(s.avant ?? 0.7)};window.joue=null;window.O=${JSON.stringify(s.o || {})};window.joue=await(${(s.j[i] || (() => null)).toString()})()})()`);
    for (let i = 0; i < Math.round((s.avant ?? 0.7) * 30); i++) await image(false); // la caméra se place
    for (let i = 0; i < Math.round(s.duree * 30); i++) {
      await image(true);
      await P[0].screenshot({ path: `${dos}/${String(k++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 });
    }
  }
  if (erreurs.length) console.log(nom, erreurs.slice(0, 3));
  await nav.close();
  const but = ESSAI ? dos + '/../' : img;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', dos + '/%04d.jpg', '-c:v', 'libvpx-vp9', '-crf', '37', '-b:v', '0', '-row-mt', '1', '-g', '90', '-pix_fmt', 'yuv420p', '-an', but + nom + '.webm']);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${dos}/${String(Math.min(k - 1, Math.round((c.affiche ?? 1) * 30))).padStart(4, '0')}.jpg`, '-quality', '78', but + nom + '.webp']);
  if (!ESSAI) rmSync(dos, { recursive: true });
  console.log(nom, k, 'images,', Math.round(readFileSync(but + nom + '.webm').length / 1024), 'Ko');
}

const voulu = process.argv.slice(2);
let rate = 0;
for (const nom of voulu.length ? voulu : Object.keys(SCENES)) await filme(nom).catch((e) => ((rate = 1), console.error(nom, e.message)));
site.ferme();
process.exit(rate);
