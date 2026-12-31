// Le Lab : interrupteurs seul, touches affichées, vidéos présentes ; puis à deux, le réglage du chef vaut pour tous
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { serveur, relais, navigateur } from './outils.js';
import { MECAS, MODES_LAB, TOUT, actif, bit, labOk, regleLab } from '../js/essais.js';

const site = await serveur();
test.after(() => site.ferme());

test('règles des interrupteurs', () => {
  assert.ok(MECAS.every((id) => actif(id)));
  regleLab(TOUT ^ bit('grappin'));
  assert.deepEqual(MECAS.filter((id) => !actif(id)), ['grappin']);
  regleLab(TOUT ^ 1); // le Lab coupé coupe tout
  assert.ok(!MECAS.some((id) => actif(id)));
  assert.deepEqual([labOk(undefined), labOk('3'), labOk(-1), labOk(TOUT + 1), labOk(0)], [TOUT, TOUT, TOUT, TOUT, 0]);
  regleLab(TOUT);
  for (const id of [...MECAS, ...MODES_LAB]) for (const x of ['webm', 'webp']) assert.ok(existsSync(new URL(`../img/lab/${id}.${x}`, import.meta.url)), id + '.' + x);
});

test('seul : couper, rallumer, lire ses touches, essayer', { timeout: 180000 }, async (t) => {
  const { page, erreurs } = await navigateur(t, site.url, { essai: true });
  await page.click('#labb');
  await page.waitForFunction(() => document.querySelector('#labv').currentTime > 0.1); // la vidéo tourne
  await page.click('[data-lab=retour]');
  assert.equal(await page.textContent('#labc kbd'), 'H');
  await page.evaluate(() => {
    localStorage.setItem('tps-bind', JSON.stringify({ KeyH: ['KeyP', null] }));
  });
  await page.click('#lab1');
  const etat = () =>
    page.evaluate(() => {
      const f = (k, n = 1) => {
        G.press(k);
        G.release(k);
        for (let i = 0; i < n; i++) G.tick(1 / 60);
      };
      G.CERV.pense = () => {};
      G.play();
      G.tp([0, 0, 17, Math.PI]);
      Object.assign(G.P, { adr: 100, reCd: 0, sans: [], w: 1, cd: 0, rel: 0, inv: 0, hp: 100 });
      for (let i = 0; i < 90; i++) G.tick(1 / 60);
      const a = G.P.adr;
      f('KeyH');
      const retour = G.P.adr < a - 20;
      Object.assign(G.P, { w: 1, cd: 0, rel: 0 });
      G.P.ammo[1] = 0;
      f('KeyG');
      document.querySelector('#menu').hidden = false;
      return { retour, lancer: G.P.w !== 1 };
    });
  assert.deepEqual(await etat(), { retour: false, lancer: true });
  await page.click('#lab1');
  assert.deepEqual(await etat(), { retour: true, lancer: true });
  await page.click('#labsw');
  assert.deepEqual(await etat(), { retour: false, lancer: false });
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('tps-lab')) & 1), 0);
  // essayer rallume le Lab, et lance la partie au bon endroit
  await page.click('[data-lab=lancer]');
  await page.click('#labgo');
  await page.waitForFunction(() => document.querySelector('#menu').hidden && G.P.p.z > 14);
  assert.deepEqual(await etat(), { retour: true, lancer: true });
  assert.equal(await page.evaluate(() => document.querySelector('#labv').paused), true);
  // la touche changée par le joueur est celle qu'on lit
  await page.reload();
  await page.waitForFunction(() => window.ready, null, { timeout: 60000 });
  await page.click('#labb');
  await page.click('[data-lab=retour]');
  assert.equal(await page.textContent('#labc kbd'), 'P');
  assert.deepEqual(erreurs, []);
});

test('en groupe : le chef règle, l’ami suit', { timeout: 240000 }, async (t) => {
  const r = relais(),
    J = await Promise.all([0, 1].map(() => navigateur(t, site.url, { relais: r, essai: true }))),
    [A, B] = J.map((j) => j.page),
    lab = (v) => B.waitForFunction((v) => G.NET.M.cfg.lab === v, v, { timeout: 30000 });
  // l'ami a son propre réglage, qui ne compte pas dans le groupe
  await B.click('#labb');
  await B.click('#labsw');
  await A.click('#labb');
  await A.click('[data-lab=cont]');
  await A.click('#labgo'); // choisi avant même de créer le groupe
  await A.fill('#pseudo', 'Chef');
  await A.click('#mpnew');
  await A.waitForSelector('#mpin:not([hidden])');
  const code = await A.textContent('#mpcode');
  await A.click('#mpgo');
  await B.click('#mpb');
  await B.fill('#pseudo', 'Ami');
  await B.fill('#code', code);
  await B.click('#mpjoin button');
  await B.waitForSelector('#mpin:not([hidden])', { timeout: 60000 });
  await B.click('#mpgo');
  await Promise.all([A, B].map((p) => p.waitForFunction(() => G.NET.count()[1] === 2, null, { timeout: 60000 })));
  await lab(TOUT);
  assert.equal(await B.evaluate(() => G.NET.M.cfg.mode), 'cont');
  const menu = async (p, id) => {
    await p.evaluate(() => (document.querySelector('#menu').hidden = false));
    await p.click('#labb');
    await p.click(`[data-lab=${id}]`);
  };
  await menu(A, 'grappin');
  await menu(B, 'grappin');
  assert.equal(await B.isDisabled('#lab1'), true);
  assert.match(await B.textContent('#labn'), /^Chef/);
  await A.click('#lab1');
  await lab(TOUT ^ bit('grappin'));
  await B.waitForFunction(() => document.querySelector('#lab1').getAttribute('aria-checked') === 'false');
  // le Lab coupé retire aussi ses modes
  await A.click('#labsw');
  await B.waitForFunction(() => !(G.NET.M.cfg.lab & 1) && G.NET.M.cfg.mode === 'elim');
  await A.click('#mpb');
  assert.deepEqual(await A.evaluate(() => ['cont', 'arm', 'elim', 'mal'].map((k) => document.querySelector(`[data-cfg=mode] [data-v=${k}]`).hidden)), [true, true, false, false]);
  await A.click('#mpquit');
  await B.evaluate(() => G.NET.leave());
  await B.waitForFunction(() => document.querySelector('#labsw').getAttribute('aria-checked') === 'false'); // l'ami retrouve le sien
  assert.deepEqual(J.flatMap((j) => j.erreurs), []);
});
