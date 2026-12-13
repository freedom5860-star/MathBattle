'use strict';

const assert = require('node:assert/strict');
const Data = require('../js/data.js');
const Logic = require('../js/logic.js');
const Storage = require('../js/storage.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

function seededRng(seed) {
  let state = seed >>> 0;
  return function rng() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

test('EASY questions stay within no-carry addition up to 10 and show dots', () => {
  const rng = seededRng(101);
  let previous = null;
  for (let i = 0; i < 2000; i += 1) {
    const q = Logic.generateQuestion('EASY', rng, previous);
    assert.ok(q.a >= 1 && q.b >= 1);
    assert.ok(q.answer >= 2 && q.answer <= 10);
    assert.equal(q.showDots, true);
    assert.equal(new Set(q.choices).size, 3);
    assert.ok(q.choices.includes(q.answer));
    q.choices.forEach((choice) => assert.ok(Math.abs(choice - q.answer) <= 2 && choice > 0));
    if (previous) {
      assert.ok(!(q.a === previous.a && q.b === previous.b));
      assert.ok(!(q.a === previous.b && q.b === previous.a));
    }
    previous = q;
  }
});

test('NORMAL questions stay within no-carry addition up to 10 without dots', () => {
  const rng = seededRng(202);
  let answerTotal = 0;
  for (let i = 0; i < 2000; i += 1) {
    const q = Logic.generateQuestion('NORMAL', rng, null);
    assert.ok(q.a >= 1 && q.b >= 1);
    assert.ok(q.answer >= 2 && q.answer <= 10);
    assert.equal(q.showDots, false);
    answerTotal += q.answer;
  }
  assert.ok(answerTotal / 2000 > 6.5, 'NORMAL answers should be centered on 6-10');
});

test('HARD questions are one-digit carrying addition with answers 11-18', () => {
  const rng = seededRng(303);
  for (let i = 0; i < 2000; i += 1) {
    const q = Logic.generateQuestion('HARD', rng, null);
    assert.ok(q.a >= 2 && q.a <= 9);
    assert.ok(q.b >= 2 && q.b <= 9);
    assert.ok(q.answer >= 11 && q.answer <= 18);
    assert.equal(q.showDots, false);
    assert.equal(new Set(q.choices).size, 3);
  }
});

test('miss and time-up attack combo have a minimum guarantee', () => {
  assert.equal(Logic.attackComboForMiss(0), 1);
  assert.equal(Logic.attackComboForMiss(1), 1);
  assert.equal(Logic.attackComboForMiss(5), 4);
  assert.equal(Logic.attackComboForTimeUp(0), 1);
  assert.equal(Logic.attackComboForTimeUp(7), 7);
});

test('initial weapon damage matches the design examples', () => {
  const flame = Data.weaponById('flame_sword');
  const thunder = Data.weaponById('thunder_hammer');
  const fresh = { exp: 0, enhancement: 0 };
  assert.equal(Logic.calculateDamage({ weapon: flame, weaponState: fresh, combo: 5, difficulty: 'EASY' }), 60);
  // The design formula is combo * 10 + floor(combo / 5) * 10.
  assert.equal(Logic.calculateDamage({ weapon: flame, weaponState: fresh, combo: 10, difficulty: 'EASY' }), 120);
  assert.equal(Logic.calculateDamage({ weapon: thunder, weaponState: fresh, combo: 5, difficulty: 'EASY' }), 40);
  assert.equal(Logic.calculateDamage({ weapon: thunder, weaponState: fresh, combo: 9, difficulty: 'EASY' }), 72);
  assert.equal(Logic.calculateDamage({ weapon: thunder, weaponState: fresh, combo: 10, difficulty: 'EASY' }), 120);
  assert.ok(Logic.calculateDamage({ weapon: flame, weaponState: fresh, combo: 1, difficulty: 'EASY' }) > 0);
});

test('difficulty multipliers are applied', () => {
  const flame = Data.weaponById('flame_sword');
  const fresh = { exp: 0, enhancement: 0 };
  assert.equal(Logic.calculateDamage({ weapon: flame, weaponState: fresh, combo: 5, difficulty: 'NORMAL' }), 78);
  assert.equal(Logic.calculateDamage({ weapon: flame, weaponState: fresh, combo: 5, difficulty: 'HARD' }), 120);
});

test('weapon level, attack bonus, and Lv4 special upgrade work', () => {
  assert.equal(Logic.levelForExp(0), 1);
  assert.equal(Logic.levelForExp(29), 1);
  assert.equal(Logic.levelForExp(30), 2);
  assert.equal(Logic.levelForExp(70), 3);
  assert.equal(Logic.levelForExp(120), 4);
  assert.equal(Logic.levelForExp(180), 5);
  assert.equal(Logic.expProgress(25).remaining, 5);
  const flame = Data.weaponById('flame_sword');
  assert.equal(Logic.effectiveAttack(flame, { exp: 30, enhancement: 0 }), 11);
  assert.equal(Logic.effectiveAttack(flame, { exp: 70, enhancement: 3 }), 16);
  assert.equal(
    Logic.calculateDamage({ weapon: flame, weaponState: { exp: 120, enhancement: 0 }, combo: 5, difficulty: 'EASY' }),
    75
  );
  const thunder = Data.weaponById('thunder_hammer');
  assert.equal(
    Logic.calculateDamage({ weapon: thunder, weaponState: { exp: 120, enhancement: 0 }, combo: 10, difficulty: 'EASY' }),
    170
  );
});

test('experience rewards and enhancement costs match the design', () => {
  assert.equal(Logic.calculateExpReward({ victory: true, reachedTenCombo: true, newBestCombo: true }).total, 30);
  assert.equal(Logic.calculateExpReward({ victory: true }).total, 20);
  assert.deepEqual(Logic.enhancementCost(0), { stones: 1, coins: 10, attackGain: 1 });
  assert.deepEqual(Logic.enhancementCost(1), { stones: 2, coins: 20, attackGain: 1 });
  assert.deepEqual(Logic.enhancementCost(2), { stones: 3, coins: 30, attackGain: 2 });
  assert.equal(Logic.enhancementCost(3), null);
});

test('corrupt save data recovers to a safe default', () => {
  assert.deepEqual(Storage.parseSave('{broken json'), Storage.defaultSave());
  assert.deepEqual(Storage.parseSave('null'), Storage.defaultSave());
  const recovered = Storage.sanitizeSave({
    version: 999,
    activeProfileId: 'missing',
    profiles: [
      { id: 'a', name: 'テスト', color: 'unknown', coins: -50, stones: 'x', weapons: { flame_sword: { exp: -1, enhancement: 99 } } },
      null,
      { id: 'a', name: '重複' }
    ]
  });
  assert.equal(recovered.profiles.length, 1);
  assert.equal(recovered.activeProfileId, 'a');
  assert.equal(recovered.profiles[0].coins, 0);
  assert.equal(recovered.profiles[0].stones, 0);
  assert.equal(recovered.profiles[0].weapons.flame_sword.enhancement, 3);
  assert.equal(recovered.profiles[0].unlocked.slime, true);
});

test('profiles are capped at four and keep separate weapon progress', () => {
  const profiles = Array.from({ length: 6 }, (_, index) => {
    const profile = Storage.createProfile(`p${index}`, 'blue');
    profile.weapons.flame_sword.exp = index * 10;
    return profile;
  });
  const clean = Storage.sanitizeSave({ profiles, activeProfileId: profiles[0].id });
  assert.equal(clean.profiles.length, 4);
  assert.equal(clean.profiles[0].weapons.flame_sword.exp, 0);
  assert.equal(clean.profiles[1].weapons.flame_sword.exp, 10);
});

console.log(`\n${passed} tests passed.`);
