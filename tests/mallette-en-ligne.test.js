// La Mallette à deux navigateurs : prise, pistolet imposé, points, passe, chute du porteur
import test from 'node:test';
import assert from 'node:assert/strict';
import { serveur, relais, navigateur } from './outils.js';

const site = await serveur();
test.after(() => site.ferme());

test('deux joueurs se disputent la mallette', { timeout: 300000 }, async (t) => {
  const r = relais(),
    [chef, ami] = await Promise.all([0, 1].map(() => navigateur(t, site.url, { relais: r, essai: true })));
  const A = chef.page,
    B = ami.page,
    tous = (f, arg) => Promise.all([A, B].map((p) => p.waitForFunction(f, arg, { timeout: 60000 }))),
    photo = async (p, n) => process.env.PHOTOS && p.screenshot({ path: process.env.PHOTOS + '/' + n + '.png' }),
    va = (p, x, y, z, a = 0) => p.evaluate((q) => G.tp(q), [x, y, z, a]);
  await A.evaluate(() => localStorage.setItem('tps-match', JSON.stringify({ mode: 'mal', map: 3, f: 1, bt: 1, vu: 'libre' })));
  await A.click('#mpb');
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
  await tous(() => G.NET.count()[1] === 2);
  await A.keyboard.press('KeyG');
  await B.keyboard.press('KeyG');
  await tous(() => G.NET.M.ph === 'play' && G.NET.M.mal?.e === 0);

  // l'ami (qui n'est pas le meneur) la prend : fusil rangé, points des deux côtés
  const s = await A.evaluate(() => ({ ...G.NET.M.mal.p }));
  await va(A, s.x, 0, s.z + 5);
  await A.waitForTimeout(1500);
  await photo(A, 'socle');
  await A.waitForFunction(() => G.NET.M.mal.t > 3, null, { timeout: 30000 });
  await B.evaluate(() => G.press?.('Digit2'));
  await va(B, s.x, 0, s.z);
  const idB = await B.evaluate(() => G.NET.moi);
  await tous((id) => G.NET.M.mal.h === id, idB);
  await B.waitForFunction(() => G.P.w === 0);
  await tous(() => Math.max(...G.NET.M.sc) >= 2);
  assert.equal(await B.evaluate(() => G.NET.M.sc[G.NET.team] >= 2 && G.NET.M.sc[1 - G.NET.team] === 0), true);
  await A.waitForTimeout(1500);
  await photo(A, 'porteur-vu');
  await photo(B, 'porteur-tps');
  await B.evaluate(() => (G.X.view = 'fps'));
  await B.waitForTimeout(2500);
  await photo(B, 'porteur-fps');
  await B.evaluate(() => (G.X.view = 'tps'));

  // sans bouger, les points s'arrêtent
  await tous(() => G.NET.M.mal.f === 1);
  await photo(B, 'planque');

  // il la lance, tout le monde la voit partir, et il retrouve son arme
  await B.keyboard.press('KeyG');
  await tous(() => G.NET.M.mal.h === '');
  await photo(A, 'lancee');
  await tous(() => G.NET.M.mal.e === 3);
  const p = await A.evaluate(() => ({ ...G.NET.M.mal.p }));
  await va(A, p.x, p.y - 0.15, p.z);
  const idA = await A.evaluate(() => G.NET.moi);
  await tous((id) => G.NET.M.mal.h === id, idA);
  await B.waitForTimeout(800);

  // le porteur meurt : elle tombe
  await A.evaluate(() => G.NET.g.damaged(200, 'body', null, { x: 1, y: 0, z: 0 }));
  await tous(() => G.NET.M.mal.h === '');
  await A.waitForTimeout(1200);
  await photo(B, 'chute');
  await A.waitForFunction(() => G.P.st !== 'dead', null, { timeout: 30000 });
  assert.deepEqual(chef.erreurs, []);
  assert.deepEqual(ami.erreurs, []);
});
