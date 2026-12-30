// Les finitions réservées à un modèle : elles ne sortent que pour lui, et sa carte dit lequel
import test from 'node:test';
import assert from 'node:assert/strict';
import { WEAPONS } from '../js/config.js';
import { FINISH, RARITY } from '../js/guns.js';
import { LOT } from '../js/nouveautes.js';
import { CHOIX, modNom } from '../js/reelles.js';
import { STYLES } from '../js/styles.js';
import { IXL } from '../js/sonsleg.js';
import { reserve } from '../js/stash.js';

test('chaque finition a un nom à elle et une rareté connue', () => {
  const noms = FINISH.map((f) => f.n);
  assert.equal(new Set(noms).size, noms.length, 'deux finitions portent le même nom');
  for (const f of FINISH) assert.ok(RARITY[f.r], f.n);
  assert.deepEqual(FINISH.slice(-LOT.length), LOT, 'le lot reste à la fin : les numéros enregistrés chez les joueurs en dépendent');
});

test('une finition réservée annonce son modèle, les autres rien', () => {
  let n = 0;
  FINISH.forEach((f, i) => {
    WEAPONS.forEach((w, k) => {
      const s = f.arme === k ? reserve(k, i) : null;
      if (f.arme !== k) return;
      n++;
      assert.ok(s?.nom, f.n + ' ne dit pas son modèle');
      if (f.sur) {
        assert.ok(CHOIX[k][f.sur[k]], f.n + ' : modèle inconnu');
        assert.equal(s.nom, modNom(k, f.sur[k]));
      } else assert.equal(s.nom, w.name);
    });
    if (f.arme == null) assert.equal(reserve(0, i), null, f.n);
  });
  assert.ok(n >= 15);
});

test('les légendaires du lot ont leurs gestes et leurs sept sons', () => {
  for (const f of LOT.filter((q) => q.leg)) {
    assert.ok(STYLES[f.leg], f.n);
    for (const s of ['tir', 'out', 'vol', 'in', 'fin', 'sort', 'elim']) assert.ok(IXL[f.leg + '_' + s], f.n + ' : ' + s);
  }
});
