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

test('area question specs assign addition, subtraction, and mixed by area', () => {
  for (const nodeType of ['enemy', 'strong', 'boss']) {
    const spec = Logic.questionSpecForArea('forest', nodeType);
    assert.equal(spec.operation, 'add');
    assert.equal(spec.carry, false);
    assert.equal(spec.borrow, false);
    assert.ok(Array.isArray(spec.answerWeights), 'forest has its own answer range');
  }
  assert.deepEqual(Logic.questionSpecForArea('cave', 'enemy'),
    { operation: 'sub', carry: false, borrow: false });
  assert.deepEqual(Logic.questionSpecForArea('cave', 'strong'),
    { operation: 'sub', carry: false, borrow: true });
  assert.deepEqual(Logic.questionSpecForArea('cave', 'boss'),
    { operation: 'sub', carry: false, borrow: true });
  assert.deepEqual(Logic.questionSpecForArea('volcano', 'enemy'),
    { operation: 'mixed', carry: true, borrow: true });
  assert.equal(Data.areaById('forest').operation, 'add');
  assert.equal(Data.areaById('cave').operation, 'sub');
  assert.equal(Data.areaById('volcano').operation, 'mixed');
});

test('weapon unlock costs keep forest farming from opening everything at once', () => {
  assert.equal(Data.weaponById('flame_sword').unlockCost, 0);
  assert.equal(Data.weaponById('thunder_hammer').unlockCost, 0);
  assert.equal(Data.weaponById('ice_lance').unlockCost, 200);
  assert.equal(Data.weaponById('star_staff').unlockCost, 400);
});

test('forest adventure addition is a little harder than free-battle EASY', () => {
  const ranges = { enemy: [5, 10], strong: [7, 10], boss: [8, 10] };
  const difficulties = { enemy: 'EASY', strong: 'EASY', boss: 'NORMAL' };
  for (const [nodeType, [low, high]] of Object.entries(ranges)) {
    const rng = seededRng(910 + low);
    const spec = Logic.questionSpecForArea('forest', nodeType);
    let inRange = 0;
    let total = 0;
    for (let i = 0; i < 4000; i += 1) {
      const q = Logic.generateQuestion(difficulties[nodeType], rng, null, spec);
      assert.equal(q.operation, 'add');
      assert.ok(q.a >= 1 && q.b >= 1 && q.answer <= 10, 'no carrying in the forest');
      assert.equal(q.showDots, difficulties[nodeType] === 'EASY');
      if (q.answer >= low && q.answer <= high) inRange += 1;
      total += q.answer;
    }
    assert.ok(inRange / 4000 > 0.7,
      `forest ${nodeType} answers center on ${low}-${high}: ${inRange / 4000}`);
    assert.ok(total / 4000 > 6.2, `forest ${nodeType} mean answer is raised: ${total / 4000}`);
  }
  // Free-battle EASY keeps its gentler 3-8 center.
  const rng = seededRng(920);
  const spec = Logic.questionSpecForFree('EASY');
  let addTotal = 0;
  let addCount = 0;
  for (let i = 0; i < 4000; i += 1) {
    const q = Logic.generateQuestion('EASY', rng, null, spec);
    if (q.operation === 'add') { addTotal += q.answer; addCount += 1; }
  }
  assert.ok(addTotal / addCount < 6.5, 'free EASY addition stays centered on 3-8');
});

test('the first route choices never include a strong enemy or rest', () => {
  for (const areaId of ['forest', 'cave', 'volcano']) {
    for (let seed = 1; seed <= 2000; seed += 1) {
      const map = Logic.generateAdventureMap(seededRng(seed * 13), areaId);
      assert.ok(!map[0].some((node) => node.type === 'strong'),
        `${areaId} seed ${seed}: no strong enemy in the first choices`);
      assert.ok(!map[0].some((node) => node.type === 'rest'));
      const flat = map.slice(0, 4).flat();
      const treasures = flat.filter((node) => node.type === 'treasure').length;
      const rests = flat.filter((node) => node.type === 'rest').length;
      assert.ok(treasures >= 1 && treasures <= 2);
      assert.ok(rests >= 1 && rests <= 2);
      const byId = new Map(map.flat().map((node) => [node.id, node]));
      map.slice(0, 3).flat().forEach((node) => {
        const next = node.next.map((id) => byId.get(id));
        assert.ok(next.some((child) => ['enemy', 'strong'].includes(child.type)),
          'a battle is always among the choices ahead');
        assert.ok(!next.every((child) => child.type === 'strong'),
          'a strong enemy is never the only way forward');
        if (node.type === 'rest') {
          assert.ok(!next.some((child) => child.type === 'rest'), 'rest never follows rest');
        }
      });
      for (let layer = 0; layer < 4; layer += 1) {
        const edges = [];
        map[layer].forEach((parent) => parent.next.forEach((id) =>
          edges.push([parent.slot, byId.get(id).slot])));
        edges.forEach((a) => edges.forEach((b) => {
          assert.ok((a[0] - b[0]) * (a[1] - b[1]) >= 0, 'route lines must not cross');
        }));
      }
    }
  }
});

test('cave plain-enemy subtraction stays within 10 without borrowing or zero answers', () => {
  const rng = seededRng(404);
  const spec = Logic.questionSpecForArea('cave', 'enemy');
  let previous = null;
  for (let i = 0; i < 2000; i += 1) {
    const q = Logic.generateQuestion('NORMAL', rng, previous, spec);
    assert.equal(q.operation, 'sub');
    assert.ok(q.a >= 2 && q.a <= 10);
    assert.ok(q.b >= 1 && q.b <= 9);
    assert.equal(q.answer, q.a - q.b);
    assert.ok(q.answer >= 1, 'answer 0 must never appear');
    assert.equal(q.showDots, false);
    assert.equal(new Set(q.choices).size, 3);
    q.choices.forEach((choice) => assert.ok(choice > 0 && Math.abs(choice - q.answer) <= 2));
    if (previous) {
      assert.ok(!(q.a === previous.a && q.b === previous.b));
      assert.ok(!(q.a === previous.b && q.b === previous.a));
    }
    previous = q;
  }
});

test('cave strong and boss subtraction always borrows from 11-18', () => {
  const rng = seededRng(505);
  for (const nodeType of ['strong', 'boss']) {
    const spec = Logic.questionSpecForArea('cave', nodeType);
    for (let i = 0; i < 2000; i += 1) {
      const q = Logic.generateQuestion(nodeType === 'boss' ? 'HARD' : 'NORMAL', rng, null, spec);
      assert.equal(q.operation, 'sub');
      assert.ok(q.a >= 11 && q.a <= 18);
      assert.ok(q.b >= 2 && q.b <= 9);
      assert.ok(q.a % 10 < q.b, 'borrowing subtraction only');
      assert.equal(q.answer, q.a - q.b);
      assert.ok(q.answer >= 1);
      q.choices.forEach((choice) => assert.ok(choice > 0));
    }
  }
});

test('volcano mixed questions shuffle carrying addition and borrowing subtraction', () => {
  const rng = seededRng(606);
  const spec = Logic.questionSpecForArea('volcano', 'enemy');
  const counts = { add: 0, sub: 0 };
  let previous = null;
  for (let i = 0; i < 3000; i += 1) {
    const q = Logic.generateQuestion('HARD', rng, previous, spec);
    counts[q.operation] += 1;
    assert.ok(q.a >= 1 && q.b >= 1, 'no zero operands');
    assert.ok(q.answer >= 1, 'no zero answers');
    if (q.operation === 'add') {
      assert.ok(q.a >= 2 && q.a <= 9 && q.b >= 2 && q.b <= 9);
      assert.ok(q.answer >= 11 && q.answer <= 18);
    } else {
      assert.ok(q.a >= 11 && q.a <= 18 && q.b >= 2 && q.b <= 9);
      assert.ok(q.a % 10 < q.b);
      assert.equal(q.answer, q.a - q.b);
    }
    q.choices.forEach((choice) => assert.ok(choice > 0));
    if (previous && previous.operation === q.operation) {
      assert.ok(!(q.a === previous.a && q.b === previous.b));
      assert.ok(!(q.a === previous.b && q.b === previous.a));
    }
    previous = q;
  }
  assert.ok(counts.add > 1000 && counts.sub > 1000, `both operations should mix: ${JSON.stringify(counts)}`);
});

test('free battle randomizes the operation by difficulty only', () => {
  for (const difficulty of ['EASY', 'NORMAL', 'HARD']) {
    const rng = seededRng(707);
    const spec = Logic.questionSpecForFree(difficulty);
    const counts = { add: 0, sub: 0 };
    for (let i = 0; i < 3000; i += 1) {
      const q = Logic.generateQuestion(difficulty, rng, null, spec);
      counts[q.operation] += 1;
      assert.ok(q.a >= 1 && q.b >= 1 && q.answer >= 1);
      assert.equal(q.showDots, difficulty === 'EASY');
      if (difficulty === 'HARD') {
        if (q.operation === 'add') assert.ok(q.answer >= 11 && q.answer <= 18);
        else assert.ok(q.a >= 11 && q.a <= 18 && q.a % 10 < q.b);
      } else if (q.operation === 'add') {
        assert.ok(q.answer <= 10);
      } else {
        assert.ok(q.a <= 10);
      }
      q.choices.forEach((choice) => assert.ok(choice > 0));
    }
    assert.ok(counts.add > 1000 && counts.sub > 1000,
      `${difficulty} should mix operations: ${JSON.stringify(counts)}`);
  }
});

test('miss and time-up attack combo have a minimum guarantee', () => {
  assert.equal(Logic.attackComboForMiss(0), 1);
  assert.equal(Logic.attackComboForMiss(1), 1);
  assert.equal(Logic.attackComboForMiss(5), 4);
  assert.equal(Logic.attackComboForTimeUp(0), 1);
  assert.equal(Logic.attackComboForTimeUp(7), 7);
});

test('rarity 1 weapon damage matches the design examples', () => {
  const flame = Data.weaponById('flame_sword');
  const thunder = Data.weaponById('thunder_hammer');
  const ice = Data.weaponById('ice_lance');
  const star = Data.weaponById('star_staff');
  assert.equal(Logic.calculateDamage({ weapon: flame, rarity: 1, combo: 5, difficulty: 'EASY' }), 60);
  // The confirmed design formula is combo * 10 + floor(combo / 5) * 10 = 120.
  assert.equal(Logic.calculateDamage({ weapon: flame, rarity: 1, combo: 10, difficulty: 'EASY' }), 120);
  assert.equal(Logic.calculateDamage({ weapon: thunder, rarity: 1, combo: 5, difficulty: 'EASY' }), 40);
  assert.equal(Logic.calculateDamage({ weapon: thunder, rarity: 1, combo: 9, difficulty: 'EASY' }), 72);
  assert.equal(Logic.calculateDamage({ weapon: thunder, rarity: 1, combo: 10, difficulty: 'EASY' }), 120);
  // Ice lance: combo * 9 + floor(combo / 3) * 8.
  assert.equal(Logic.calculateDamage({ weapon: ice, rarity: 1, combo: 6, difficulty: 'EASY' }), 70);
  // Star staff: combo * 7 + combo * 4.
  assert.equal(Logic.calculateDamage({ weapon: star, rarity: 1, combo: 6, difficulty: 'EASY' }), 66);
  assert.ok(Logic.calculateDamage({ weapon: flame, rarity: 1, combo: 1, difficulty: 'EASY' }) > 0);
});

test('difficulty multipliers are applied', () => {
  const flame = Data.weaponById('flame_sword');
  assert.equal(Logic.calculateDamage({ weapon: flame, rarity: 1, combo: 5, difficulty: 'NORMAL' }), 78);
  assert.equal(Logic.calculateDamage({ weapon: flame, rarity: 1, combo: 5, difficulty: 'HARD' }), 120);
});

test('rarity visibly raises attack and damage', () => {
  const flame = Data.weaponById('flame_sword');
  assert.deepEqual([1, 2, 3, 4, 5].map((rarity) => Logic.weaponAttack(flame, rarity)), [10, 13, 16, 19, 23]);
  const damages = [1, 2, 3, 4, 5].map((rarity) =>
    Logic.calculateDamage({ weapon: flame, rarity, combo: 10, difficulty: 'EASY' }));
  assert.deepEqual(damages, [120, 150, 186, 228, 276]);
  assert.equal(Logic.clampRarity(99), 5);
  assert.equal(Logic.clampRarity(0), 1);
});

test('forge rank improves draft rarity odds and free-battle rarity', () => {
  const average = (rank) => {
    const rng = seededRng(4242);
    let total = 0;
    for (let i = 0; i < 4000; i += 1) total += Logic.rollRarity(rank, rng);
    return total / 4000;
  };
  assert.ok(average(5) > average(1) + 0.8, 'higher forge rank should roll better rarity');
  // Rolls respect the collection cap even at the highest forge rank.
  const cappedRng = seededRng(99);
  for (let i = 0; i < 2000; i += 1) {
    assert.ok(Logic.rollRarity(5, cappedRng, 1, 2) <= 2);
    assert.ok(Logic.rollRarity(5, cappedRng, 0, 4) <= 4);
  }
  assert.deepEqual([1, 2, 3, 4, 5].map((rank) => Logic.standardRarity(rank)), [1, 2, 2, 3, 3]);
  assert.equal(Logic.forgeRankCost(1), 2);
  assert.equal(Logic.forgeRankCost(4), 8);
  assert.equal(Logic.forgeRankCost(5), null);
});

test('draft candidates never repeat a weapon type', () => {
  const profile = Storage.createProfile('blue');
  // Only two weapon types are unlocked at first, so there are two candidates.
  for (let seed = 1; seed <= 200; seed += 1) {
    const candidates = Logic.draftCandidates(profile, seededRng(seed));
    assert.equal(candidates.length, 2);
    assert.equal(new Set(candidates.map((item) => item.weaponId)).size, 2);
    candidates.forEach((item) => {
      assert.ok(['flame_sword', 'thunder_hammer'].includes(item.weaponId), 'locked weapons must not appear');
      assert.ok(item.rarity >= 1 && item.rarity <= 5);
    });
  }
  profile.unlockedWeapons.ice_lance = true;
  const three = Logic.draftCandidates(profile, seededRng(5));
  assert.equal(three.length, 3);
  assert.equal(new Set(three.map((item) => item.weaponId)).size, 3);
  profile.unlockedWeapons.star_staff = true;
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed += 1) {
    const candidates = Logic.draftCandidates(profile, seededRng(seed));
    assert.equal(candidates.length, 3);
    assert.equal(new Set(candidates.map((item) => item.weaponId)).size, 3);
    candidates.forEach((item) => seen.add(item.weaponId));
  }
  assert.deepEqual([...seen].sort(), ['flame_sword', 'ice_lance', 'star_staff', 'thunder_hammer']);
});

test('draft rarity is capped by collection best + 1, forge rank guarantees a cap pick', () => {
  const profile = Storage.createProfile('purple');
  profile.unlockedWeapons.ice_lance = true;
  profile.unlockedWeapons.star_staff = true;
  profile.forgeRank = 5;
  assert.equal(Logic.rarityCapFor(profile, 'ice_lance'), 2, 'unused weapon caps at 2');
  profile.collection.ice_lance.bestRarity = 3;
  assert.equal(Logic.rarityCapFor(profile, 'ice_lance'), 4);
  profile.collection.ice_lance.bestRarity = 5;
  assert.equal(Logic.rarityCapFor(profile, 'ice_lance'), 5);
  profile.collection.ice_lance.bestRarity = 0;
  for (let seed = 1; seed <= 300; seed += 1) {
    Logic.draftCandidates(profile, seededRng(seed)).forEach((item) => {
      assert.ok(item.rarity <= 2, 'no candidate above the unused cap');
    });
  }
  // From forge rank 3, one candidate appears at its cap. The guarantee
  // only applies to weapons with a use record, so mark them used.
  profile.forgeRank = 3;
  Object.values(profile.collection).forEach((entry) => { entry.used = 1; });
  profile.collection.flame_sword.bestRarity = 2; // cap 3
  for (let seed = 1; seed <= 200; seed += 1) {
    const candidates = Logic.draftCandidates(profile, seededRng(seed));
    const caps = candidates.map((item) => Logic.rarityCapFor(profile, item.weaponId));
    const bestCap = Math.max(...caps);
    assert.ok(candidates.some((item, index) => caps[index] === bestCap && item.rarity === bestCap),
      'one candidate is guaranteed at the highest cap');
    candidates.forEach((item, index) => assert.ok(item.rarity <= caps[index]));
  }
});

test('reward choices inherit rarity on switch and cap by area (balance A+B)', () => {
  const profile = Storage.createProfile('red');
  profile.unlockedWeapons.ice_lance = true;
  // Switch candidates inherit rarity only when they have a use record.
  Object.values(profile.collection).forEach((entry) => { entry.used = 1; });
  for (let seed = 1; seed <= 100; seed += 1) {
    const choices = Logic.rewardChoices({ weaponId: 'flame_sword', rarity: 2 }, profile, false, seededRng(seed), 'forest');
    assert.deepEqual(choices.map((choice) => choice.kind), ['newWeapon', 'rarityUp', 'item']);
    assert.equal(choices[0].rarity, 2, 'switching inherits the current rarity');
    assert.notEqual(choices[0].weaponId, 'flame_sword');
    assert.equal(choices[1].rarity, 3);
    assert.ok(Data.ADVENTURE_ITEMS.some((item) => item.id === choices[2].itemId));
    assert.ok(profile.unlockedWeapons[choices[0].weaponId]);
  }
  // Area caps: forest 3 / cave 4 / volcano 5.
  assert.equal(Logic.areaRarityCap('forest'), 3);
  assert.equal(Logic.areaRarityCap('cave'), 4);
  assert.equal(Logic.areaRarityCap('volcano'), 5);
  // At the area cap the forge slot becomes coins + a stone, and the
  // switch candidate stays at the cap instead of exceeding it.
  const capped = Logic.rewardChoices({ weaponId: 'flame_sword', rarity: 3 }, profile, true, seededRng(9), 'forest');
  assert.equal(capped[0].rarity, 3);
  assert.deepEqual(capped[1], { kind: 'capReward', coins: 30, stones: 1, rarity: 3 });
  const cave = Logic.rewardChoices({ weaponId: 'flame_sword', rarity: 3 }, profile, false, seededRng(9), 'cave');
  assert.equal(cave[1].kind, 'rarityUp');
  assert.equal(cave[1].rarity, 4);
  const volcanoMax = Logic.rewardChoices({ weaponId: 'flame_sword', rarity: 5 }, profile, false, seededRng(9), 'volcano');
  assert.equal(volcanoMax[1].kind, 'capReward');
  // A rarity above the area cap (old save) is treated as the cap.
  const over = Logic.rewardChoices({ weaponId: 'flame_sword', rarity: 5 }, profile, false, seededRng(9), 'forest');
  assert.equal(over[0].rarity, 3);
  assert.equal(over[1].kind, 'capReward');
});

test('draft candidates respect the area rarity cap as well as the collection cap', () => {
  const profile = Storage.createProfile('purple');
  profile.unlockedWeapons.ice_lance = true;
  profile.unlockedWeapons.star_staff = true;
  profile.forgeRank = 5;
  Object.values(profile.collection).forEach((entry) => { entry.bestRarity = 5; entry.used = 1; });
  for (let seed = 1; seed <= 300; seed += 1) {
    Logic.draftCandidates(profile, seededRng(seed), 'forest')
      .forEach((item) => assert.ok(item.rarity <= 3, 'forest draft caps at 3'));
    Logic.draftCandidates(profile, seededRng(seed), 'cave')
      .forEach((item) => assert.ok(item.rarity <= 4, 'cave draft caps at 4'));
  }
  // Forge rank 3+ guarantee lands on the effective (area) cap.
  profile.forgeRank = 3;
  for (let seed = 1; seed <= 100; seed += 1) {
    const candidates = Logic.draftCandidates(profile, seededRng(seed), 'forest');
    assert.ok(candidates.some((item) => item.rarity === 3), 'one candidate at the forest cap');
  }
  assert.equal(Logic.effectiveRarityCap(profile, 'ice_lance', 'forest'), 3);
});

test('never-used weapons appear at rarity 1 in draft and switch rewards', () => {
  const profile = Storage.createProfile('blue');
  profile.unlockedWeapons.ice_lance = true;
  profile.unlockedWeapons.star_staff = true;
  // Even at the highest forge rank, unused weapons stay at rarity 1,
  // and the rank-3+ cap guarantee does not lift them.
  profile.forgeRank = 5;
  for (let seed = 1; seed <= 300; seed += 1) {
    Logic.draftCandidates(profile, seededRng(seed), 'volcano').forEach((item) => {
      assert.equal(item.rarity, 1, 'unused draft candidate is rarity 1');
    });
  }
  // Switch reward to an unused weapon starts at rarity 1 instead of
  // inheriting the current rarity.
  for (let seed = 1; seed <= 100; seed += 1) {
    const choices = Logic.rewardChoices(
      { weaponId: 'flame_sword', rarity: 4 }, profile, false, seededRng(seed), 'volcano');
    assert.equal(choices[0].kind, 'newWeapon');
    assert.equal(choices[0].rarity, 1, 'unused switch candidate is rarity 1');
  }
  // Once a weapon has a use record, forge-rank odds and inheritance
  // apply again, while still-unused candidates remain rarity 1.
  profile.collection.flame_sword.used = 1;
  profile.collection.flame_sword.bestRarity = 5;
  profile.collection.thunder_hammer.used = 1;
  profile.collection.thunder_hammer.bestRarity = 5;
  let sawGuaranteedCap = false;
  for (let seed = 1; seed <= 300; seed += 1) {
    const candidates = Logic.draftCandidates(profile, seededRng(seed), 'volcano');
    candidates.forEach((item) => {
      if (Logic.isUnusedWeapon(profile, item.weaponId)) {
        assert.equal(item.rarity, 1, 'unused candidate stays rarity 1 beside used ones');
      }
    });
    if (candidates.some((item) => !Logic.isUnusedWeapon(profile, item.weaponId) && item.rarity === 5)) {
      sawGuaranteedCap = true;
    }
  }
  assert.ok(sawGuaranteedCap, 'cap guarantee still applies to used weapons');
  // Switching to a used weapon inherits rarity as before.
  const usedOnly = Storage.createProfile('red');
  Object.values(usedOnly.collection).forEach((entry) => { entry.used = 1; });
  const inherited = Logic.rewardChoices(
    { weaponId: 'flame_sword', rarity: 3 }, usedOnly, false, seededRng(7), 'cave');
  assert.equal(inherited[0].rarity, 3, 'used switch candidate inherits rarity');
});

test('corrupt save data recovers to a safe default', () => {
  assert.deepEqual(Storage.parseSave('{broken json'), Storage.defaultSave());
  assert.deepEqual(Storage.parseSave('null'), Storage.defaultSave());
  const recovered = Storage.sanitizeSave({
    version: 999,
    activeProfileId: 'missing',
    profiles: [
      { id: 'a', name: 'テスト', color: 'unknown', coins: -50, stones: 'x', forgeRank: 99 },
      null,
      { id: 'a', color: 'red' }
    ]
  });
  assert.equal(recovered.profiles.length, 1);
  assert.equal(recovered.activeProfileId, 'a');
  assert.equal(recovered.profiles[0].coins, 0);
  assert.equal(recovered.profiles[0].stones, 0);
  assert.equal(recovered.profiles[0].forgeRank, 5);
  assert.equal(recovered.profiles[0].unlocked.slime, true);
  assert.equal(recovered.profiles[0].unlockedWeapons.flame_sword, true);
  assert.equal(recovered.profiles[0].unlockedWeapons.ice_lance, false);
});

test('profiles are color-only, capped at four, and keep unique colors', () => {
  const profiles = Array.from({ length: 6 }, (_, index) => {
    const profile = Storage.createProfile('blue');
    profile.coins = index * 10;
    return profile;
  });
  const clean = Storage.sanitizeSave({ profiles, activeProfileId: profiles[0].id });
  assert.equal(clean.profiles.length, 4);
  assert.equal(new Set(clean.profiles.map((profile) => profile.color)).size, 4);
  assert.equal(clean.profiles[0].coins, 0);
  assert.equal(clean.profiles[1].coins, 10);
  clean.profiles.forEach((profile) => assert.equal(profile.name, undefined));
});

test('forest adventure map is a node graph with no dead ends', () => {
  let routeChoiceMattered = 0;
  for (let seed = 1; seed <= 300; seed += 1) {
    const map = Logic.generateAdventureMap(seededRng(seed));
    assert.deepEqual(map.map((row) => row.length), [2, 3, 2, 3, 1]);
    assert.equal(map[4][0].type, 'boss');
    assert.equal(map[4][0].enemyId, 'goblin');
    assert.equal(map[4][0].maxHp, 150);
    const byId = new Map(map.flat().map((node) => [node.id, node]));
    assert.equal(byId.size, 11, 'node ids are unique');
    map.flat().forEach((node) => {
      if (node.type === 'enemy') {
        assert.equal(node.maxHp, 60);
        assert.ok(['slime', 'mushroom'].includes(node.artId), 'forest mixes slime and mushroom');
        assert.equal(node.difficulty, 'EASY');
      }
      if (node.type === 'strong') {
        assert.equal(node.maxHp, 90);
        assert.equal(node.enemyName, 'つよい スライム');
        assert.ok(node.coins > Data.ADVENTURE.nodes.enemy.coins);
      }
      // Treasure/rest nodes must not carry stale enemy fields, or the
      // map would draw them as plain slimes.
      if (node.type === 'treasure' || node.type === 'rest') {
        assert.equal(node.enemyId, undefined, `${node.type} node has no enemyId`);
        assert.equal(node.enemyName, undefined);
        assert.equal(node.maxHp, undefined);
      }
      if (node.type === 'treasure') assert.equal(node.icon, '🎁');
      if (node.type === 'rest') assert.equal(node.icon, '🌙');
      if (node.layer < 4) {
        assert.ok(node.next.length >= 1 && node.next.length <= 2, 'each node leads to 1-2 places');
        node.next.forEach((nextId) => {
          assert.ok(byId.has(nextId), 'edge points at a real node');
          assert.equal(byId.get(nextId).layer, node.layer + 1, 'edges only go one layer ahead');
        });
      } else {
        assert.deepEqual(node.next, []);
      }
      assert.ok(node.pos.x >= 0 && node.pos.x <= 100 && node.pos.y >= 0 && node.pos.y <= 100);
      assert.ok(node.pos.mx >= 0 && node.pos.mx <= 100 && node.pos.my >= 0 && node.pos.my <= 100);
    });
    // No isolated nodes: every node past layer 0 has an incoming edge.
    map.slice(1).flat().forEach((node) => {
      const incoming = map[node.layer - 1].filter((parent) => parent.next.includes(node.id));
      assert.ok(incoming.length >= 1, `${node.id} must be reachable from the previous layer`);
    });
    // From every node the boss is still reachable (no dead ends).
    map.flat().forEach((node) => {
      assert.ok(Logic.reachableFromNow(map, node.id).has(map[4][0].id),
        `boss must be reachable from ${node.id}`);
    });
    // The choice of route changes which nodes can still be visited.
    const startOptions = Logic.reachableNodeIds(map, null);
    assert.deepEqual(new Set(startOptions), new Set(map[0].map((node) => node.id)));
    const reachableA = Logic.reachableFromNow(map, map[0][0].id);
    const reachableB = Logic.reachableFromNow(map, map[0][1].id);
    const differs = [...reachableA].some((id) => !reachableB.has(id))
      || [...reachableB].some((id) => !reachableA.has(id));
    if (differs) routeChoiceMattered += 1;
    // At least one node is cut off by each first choice.
    assert.ok(reachableA.size < 11 && reachableB.size < 11);
    // Route lines never cross between neighbouring layers.
    for (let layer = 0; layer < 4; layer += 1) {
      const edges = [];
      map[layer].forEach((parent) => parent.next.forEach((id) =>
        edges.push([parent.slot, byId.get(id).slot])));
      edges.forEach((a) => edges.forEach((b) => {
        assert.ok((a[0] - b[0]) * (a[1] - b[1]) >= 0, 'route lines must not cross');
      }));
    }
    // Node-type fairness rules.
    const flat = map.slice(0, 4).flat();
    assert.ok(!map[0].some((node) => node.type === 'rest'), 'no rest among first choices');
    assert.ok(flat.filter((node) => node.type === 'treasure').length <= 2);
    assert.ok(flat.filter((node) => node.type === 'rest').length <= 2);
    map.slice(0, 3).flat().forEach((node) => {
      const next = node.next.map((id) => byId.get(id));
      assert.ok(next.some((child) => ['enemy', 'strong'].includes(child.type)),
        'choices ahead always include a battle');
      assert.ok(!next.every((child) => child.type === 'strong'),
        'a strong enemy is never forced');
      if (node.type === 'rest') {
        assert.ok(!next.some((child) => child.type === 'rest'), 'rest never follows rest');
      }
    });
    flat.forEach((node) => assert.ok(node.scene, 'every node has scenery'));
  }
  assert.ok(routeChoiceMattered > 250, 'route choice should usually change reachable nodes');
});

test('adventure stars follow the miss thresholds', () => {
  assert.equal(Logic.adventureStars(0), 3);
  assert.equal(Logic.adventureStars(1), 3);
  assert.equal(Logic.adventureStars(2), 2);
  assert.equal(Logic.adventureStars(4), 2);
  assert.equal(Logic.adventureStars(5), 1);
});

test('old saves migrate to collection, forge rank, and color profiles', () => {
  const migrated = Storage.sanitizeSave({
    version: 2,
    activeProfileId: 'old',
    profiles: [{
      id: 'old', name: 'ゆうしゃ', color: 'red', coins: 145, stones: 2,
      equippedWeaponId: 'flame_sword',
      weapons: { flame_sword: { exp: 85, enhancement: 2 }, thunder_hammer: { exp: 10, enhancement: 0 } },
      unlocked: { goblin: true }
    }]
  });
  assert.equal(migrated.version, Storage.SAVE_VERSION);
  const profile = migrated.profiles[0];
  assert.equal(profile.name, undefined);
  assert.equal(profile.color, 'red');
  assert.equal(profile.coins, 145);
  assert.equal(profile.stones, 2);
  assert.equal(profile.unlocked.goblin, true);
  assert.equal(profile.collection.flame_sword.used, 1);
  assert.equal(profile.collection.flame_sword.bestRarity, 3);
  assert.equal(profile.collection.thunder_hammer.bestRarity, 1);
  assert.equal(profile.collection.ice_lance.bestRarity, 0);
  assert.equal(profile.forgeRank, 2);
  assert.equal(profile.adventure, null);
});

test('in-progress 0.2.0 adventure converts to weapon instance and items', () => {
  const map = Logic.generateAdventureMap(seededRng(777));
  const withAdventure = Storage.sanitizeSave({
    activeProfileId: 'a',
    profiles: [
      {
        id: 'a', color: 'blue',
        adventure: {
          areaId: 'forest', weaponId: 'thunder_hammer', map, stepIndex: 2,
          history: [map[0][0].id, map[1][1].id], phase: 'buff',
          pendingBuffChoices: ['attack', 'shield', 'special'],
          buffs: { attack: 2, shield: 1, startCombo: 1, special: 0, treasure: 0, nextStartCombo: 2 },
          totals: { coins: 45, stones: 1, exp: 25, battles: 2, wins: 2 },
          misses: 1, correct: 14, maxCombo: 8
        }
      },
      { id: 'b', color: 'green' }
    ]
  });
  const resumed = withAdventure.profiles[0].adventure;
  assert.deepEqual(resumed.weapon, { weaponId: 'thunder_hammer', rarity: 2 });
  assert.equal(resumed.stepIndex, 2);
  assert.equal(resumed.phase, 'reward');
  assert.deepEqual(resumed.pendingChoices.map((choice) => choice.kind), ['newWeapon', 'rarityUp', 'item']);
  assert.equal(resumed.items.hintGlasses, 1);
  assert.equal(resumed.items.startCombo, 1);
  assert.equal(resumed.items.nextStartCombo, 2);
  assert.equal(resumed.map[4][0].maxHp, 150);
  assert.equal(withAdventure.profiles[1].adventure, null);

  const corrupt = Storage.sanitizeAdventure({
    areaId: 'forest', weapon: { weaponId: 'unknown', rarity: 99 },
    map: [[{ type: 'hacked', maxHp: 99999 }]],
    stepIndex: 99, phase: 'reward', pendingChoices: [{ kind: 'hacked' }],
    items: { barrier: -5 }
  });
  assert.deepEqual(corrupt.weapon, { weaponId: 'flame_sword', rarity: 3 }, 'forest area cap clamps rarity on load');
  assert.equal(corrupt.stepIndex, 0);
  assert.equal(corrupt.map[0][0].type, 'enemy');
  assert.equal(corrupt.map[0][0].maxHp, 60);
  assert.equal(corrupt.pendingChoices.length, 3);
  assert.equal(corrupt.items.hintGlasses, 0);
  assert.equal(Storage.sanitizeAdventure({ areaId: 'sea' }), null);
  assert.equal(Storage.sanitizeAdventure({ areaId: 'cave' }).areaId, 'cave');

  const draft = Storage.sanitizeAdventure({
    areaId: 'forest', phase: 'draft', draftCandidates: [{ weaponId: 'ice_lance', rarity: 3 }]
  });
  assert.equal(draft.phase, 'draft');
  assert.equal(draft.draftCandidates.length, 1);

  // Draft candidates with a repeated weapon type are de-duplicated on load.
  const dupDraft = Storage.sanitizeAdventure({
    areaId: 'forest', phase: 'draft',
    draftCandidates: [
      { weaponId: 'flame_sword', rarity: 1 },
      { weaponId: 'thunder_hammer', rarity: 2 },
      { weaponId: 'flame_sword', rarity: 3 }
    ]
  });
  assert.deepEqual(dupDraft.draftCandidates.map((item) => item.weaponId), ['flame_sword', 'thunder_hammer']);
  // Draft candidates saved before the collection cap are capped on load.
  const cappedDraft = Storage.sanitizeSave({
    activeProfileId: 'a',
    profiles: [{
      id: 'a', color: 'blue',
      collection: { ice_lance: { used: 0, bestRarity: 0, clears: 0 } },
      adventure: {
        areaId: 'forest', phase: 'draft',
        draftCandidates: [{ weaponId: 'ice_lance', rarity: 4 }, { weaponId: 'flame_sword', rarity: 5 }]
      }
    }]
  });
  // Both are never-used weapons, so they load at rarity 1.
  assert.deepEqual(cappedDraft.profiles[0].adventure.draftCandidates.map((item) => item.rarity), [1, 1]);
});


test('collection records which rarities were obtained', () => {
  const migrated = Storage.sanitizeSave({
    activeProfileId: 'a',
    profiles: [{
      id: 'a', color: 'blue',
      collection: {
        flame_sword: { used: 3, bestRarity: 3, clears: 1 },
        thunder_hammer: { used: 1, bestRarity: 1, clears: 0, rarities: [true, false, false, false, true] }
      }
    }]
  });
  const collection = migrated.profiles[0].collection;
  // Legacy entries backfill slots up to the best rarity.
  assert.deepEqual(collection.flame_sword.rarities, [true, true, true, false, false]);
  // Saved slots are kept, and the best-rarity slot is always owned.
  assert.deepEqual(collection.thunder_hammer.rarities, [true, false, false, false, true]);
  assert.deepEqual(collection.ice_lance.rarities, [false, false, false, false, false]);
  assert.equal(Storage.createProfile('red').collection.flame_sword.rarities.length, 5);
});

test('legacy row map migrates into a connected node graph', () => {
  const legacyMap = [
    [{ id: 'step-0-enemy', type: 'enemy' }, { id: 'step-0-treasure', type: 'treasure' }],
    [{ id: 'step-1-strong', type: 'strong' }, { id: 'step-1-rest', type: 'rest' }],
    [{ id: 'step-2-enemy', type: 'enemy' }, { id: 'step-2-treasure', type: 'treasure' }],
    [{ id: 'step-3-strong', type: 'strong' }, { id: 'step-3-enemy', type: 'enemy' }],
    [{ id: 'step-4-boss', type: 'boss' }]
  ];
  const adventure = Storage.sanitizeAdventure({
    areaId: 'forest', map: legacyMap, phase: 'map', stepIndex: 2,
    history: ['step-0-treasure', 'step-1-rest'],
    weapon: { weaponId: 'flame_sword', rarity: 2 },
    items: { barrier: 2 }
  });
  assert.deepEqual(adventure.map.map((row) => row.length), [2, 2, 2, 2, 1]);
  assert.equal(adventure.currentNodeId, 'step-1-rest');
  assert.equal(adventure.stepIndex, 2);
  assert.equal(adventure.items.hintGlasses, 2, 'barrier converts to hint glasses');
  const byId = new Map(adventure.map.flat().map((node) => [node.id, node]));
  adventure.map.flat().forEach((node) => {
    if (node.layer < 4) assert.ok(node.next.length >= 1 && node.next.length <= 2);
    assert.ok(Logic.reachableFromNow(adventure.map, node.id).has('step-4-boss'));
  });
  // The walked route stays connected, and play can continue from here.
  assert.ok(byId.get('step-0-treasure').next.includes('step-1-rest'));
  const nextOptions = Logic.reachableNodeIds(adventure.map, adventure.currentNodeId);
  assert.ok(nextOptions.length >= 1);
  nextOptions.forEach((id) => assert.equal(byId.get(id).layer, 2));
});



test('cave and volcano areas have their own monsters, difficulty, and rewards', () => {
  const expectations = {
    cave: {
      bossName: 'ゴーレム', bossArt: 'golem', bossHp: 260, bossDifficulty: 'HARD',
      normalArts: ['goblin', 'bat'], normalDifficulty: 'NORMAL',
      strongName: 'よろいゴブリン', strongArt: 'armored_goblin'
    },
    volcano: {
      bossName: 'かざんゴーレム', bossArt: 'volcano_golem', bossHp: 380, bossDifficulty: 'HARD',
      normalArts: ['golem', 'lava_slime'], normalDifficulty: 'HARD',
      strongName: 'マグマゴーレム', strongArt: 'magma_golem'
    }
  };
  for (const [areaId, expected] of Object.entries(expectations)) {
    const area = Data.areaById(areaId);
    let sawBothSpecies = 0;
    for (let seed = 1; seed <= 200; seed += 1) {
      const map = Logic.generateAdventureMap(seededRng(seed * 7), areaId);
      assert.deepEqual(map.map((row) => row.length), [2, 3, 2, 3, 1]);
      const boss = map[4][0];
      assert.equal(boss.enemyName, expected.bossName);
      assert.equal(boss.artId, expected.bossArt);
      assert.equal(boss.maxHp, expected.bossHp);
      assert.equal(boss.difficulty, expected.bossDifficulty);
      assert.equal(boss.scene, area.bossScene);
      const flat = map.slice(0, 4).flat();
      const enemyArts = new Set();
      flat.forEach((node) => {
        assert.ok(area.scenes.includes(node.scene), 'scenery matches the area');
        if (node.type === 'enemy') {
          assert.ok(expected.normalArts.includes(node.artId));
          assert.equal(node.difficulty, expected.normalDifficulty);
          enemyArts.add(node.artId);
        }
        if (node.type === 'strong') {
          assert.equal(node.enemyName, expected.strongName);
          assert.equal(node.artId, expected.strongArt);
          assert.ok(node.coins > area.enemies[0].coins, 'strong enemy pays more');
        }
        if (node.type === 'treasure' || node.type === 'rest') {
          assert.equal(node.enemyId, undefined);
          assert.equal(node.artId, undefined);
        }
      });
      if (enemyArts.size === 2) sawBothSpecies += 1;
      // Fairness rules hold in every area.
      assert.ok(!map[0].some((node) => node.type === 'rest'));
      const byId = new Map(map.flat().map((node) => [node.id, node]));
      map.slice(0, 3).flat().forEach((node) => {
        const next = node.next.map((id) => byId.get(id));
        assert.ok(next.some((child) => ['enemy', 'strong'].includes(child.type)));
        assert.ok(!next.every((child) => child.type === 'strong'));
        if (node.type === 'rest') assert.ok(!next.some((child) => child.type === 'rest'));
      });
      map.flat().forEach((node) => {
        assert.ok(Logic.reachableFromNow(map, node.id).has(boss.id), 'boss always reachable');
      });
      for (let layer = 0; layer < 4; layer += 1) {
        const edges = [];
        map[layer].forEach((parent) => parent.next.forEach((id) =>
          edges.push([parent.slot, byId.get(id).slot])));
        edges.forEach((a) => edges.forEach((b) => {
          assert.ok((a[0] - b[0]) * (a[1] - b[1]) >= 0, 'route lines must not cross');
        }));
      }
    }
    assert.ok(sawBothSpecies > 100, `${areaId} usually mixes both normal species`);
  }
  // Rewards grow area by area; forest numbers are unchanged.
  const [forest, cave, volcano] = Data.AREAS;
  assert.equal(forest.enemies[0].maxHp, 60);
  assert.equal(forest.strong.maxHp, 90);
  assert.equal(forest.boss.maxHp, 150);
  assert.ok(cave.boss.coins > forest.boss.coins && volcano.boss.coins > cave.boss.coins);
  assert.ok(cave.boss.stones > forest.boss.stones && volcano.boss.stones > cave.boss.stones);
  assert.ok(cave.treasure.coins > forest.treasure.coins && volcano.treasure.coins > cave.treasure.coins);
});

test('areas unlock in order from per-area clear records', () => {
  const profile = Storage.createProfile('blue');
  assert.equal(Logic.areaUnlocked(profile, 'forest'), true);
  assert.equal(Logic.areaUnlocked(profile, 'cave'), false);
  assert.equal(Logic.areaUnlocked(profile, 'volcano'), false);
  profile.records.areas.forest.clears = 1;
  assert.equal(Logic.areaUnlocked(profile, 'cave'), true);
  assert.equal(Logic.areaUnlocked(profile, 'volcano'), false);
  profile.records.areas.cave.clears = 1;
  assert.equal(Logic.areaUnlocked(profile, 'volcano'), true);
  // Legacy saves only have forest totals; they still unlock the cave.
  const legacy = { records: { adventureClears: 3, adventureBestStars: 2 } };
  assert.equal(Logic.areaClears(legacy, 'forest'), 3);
  assert.equal(Logic.areaUnlocked(legacy, 'cave'), true);
  assert.equal(Logic.areaUnlocked(legacy, 'volcano'), false);
});

test('old saves migrate area records and keep in-progress adventures', () => {
  const migrated = Storage.sanitizeSave({
    activeProfileId: 'a',
    profiles: [{
      id: 'a', color: 'blue',
      records: { adventureClears: 2, adventureBestStars: 3 },
      adventure: {
        areaId: 'forest', phase: 'map',
        map: Logic.generateAdventureMap(seededRng(31), 'forest'),
        weapon: { weaponId: 'flame_sword', rarity: 2 }
      }
    }]
  });
  const profile = migrated.profiles[0];
  assert.deepEqual(profile.records.areas.forest, { clears: 2, bestStars: 3 });
  assert.deepEqual(profile.records.areas.cave, { clears: 0, bestStars: 0 });
  assert.equal(profile.selectedAreaId, 'forest');
  assert.equal(profile.adventure.areaId, 'forest');
  assert.equal(Logic.areaUnlocked(profile, 'cave'), true);

  // A cave adventure in progress survives a save round-trip with its
  // monster species intact.
  const caveMap = Logic.generateAdventureMap(seededRng(97), 'cave');
  const caveSave = Storage.sanitizeSave({
    activeProfileId: 'b',
    profiles: [{
      id: 'b', color: 'red', selectedAreaId: 'cave',
      records: { areas: { forest: { clears: 1, bestStars: 2 }, cave: { clears: 0, bestStars: 0 } } },
      adventure: { areaId: 'cave', phase: 'map', map: caveMap, weapon: { weaponId: 'ice_lance', rarity: 3 } }
    }]
  });
  const resumed = caveSave.profiles[0];
  assert.equal(resumed.selectedAreaId, 'cave');
  assert.equal(resumed.adventure.areaId, 'cave');
  assert.equal(resumed.adventure.map[4][0].enemyName, 'ゴーレム');
  const before = caveMap.flat().map((node) => node.artId || node.type);
  const after = resumed.adventure.map.flat().map((node) => node.artId || node.type);
  assert.deepEqual(after, before);
  // Corrupt area selection falls back to the forest.
  const corrupt = Storage.sanitizeSave({
    profiles: [{ id: 'c', color: 'green', selectedAreaId: 'moon' }]
  });
  assert.equal(corrupt.profiles[0].selectedAreaId, 'forest');
});

test('twelve weapons cover poses, families, and unlock routes', () => {
  assert.equal(Data.WEAPONS.length, 12);
  const poses = new Set(Data.WEAPONS.map((w) => w.pose));
  assert.deepEqual([...poses].sort(), ['bow', 'gun', 'melee', 'throw']);
  const families = new Set(Data.WEAPONS.map((w) => w.family));
  assert.deepEqual([...families].sort(), ['combo', 'miss', 'stable']);
  Data.WEAPONS.forEach((w) => {
    assert.ok(w.baseAttack > 0 && w.specialName && w.specialDescription, w.id);
    const dmg = (combo, missed) => Logic.calculateDamage({ weapon: w, rarity: 1, combo, difficulty: 'EASY', missed });
    assert.ok(dmg(10, false) > dmg(3, false), `${w.id} grows with combo`);
    assert.ok(dmg(3, false) >= 20, `${w.id} is usable at short combo`);
  });
  // Miss-family weapons hit harder after a mistake.
  ['candy_hammer', 'dragon_claw', 'crystal_bomb'].forEach((id) => {
    const w = Data.weaponById(id);
    const normal = Logic.calculateDamage({ weapon: w, rarity: 1, combo: 4, difficulty: 'EASY' });
    const missed = Logic.calculateDamage({ weapon: w, rarity: 1, combo: 4, difficulty: 'EASY', missed: true });
    assert.ok(missed > normal, id);
  });
  assert.equal(Logic.calculateDamage({ weapon: Data.weaponById('flame_sword'), rarity: 1, combo: 10, difficulty: 'EASY' }), 120);
});

test('evolution stages map rarity 1-2 / 3-4 / 5', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((r) => Logic.evolutionStage(r)), [1, 1, 2, 2, 3]);
});

test('boss materials drop for certain and unlock limited weapons', () => {
  const profile = Storage.createProfile('blue');
  assert.deepEqual(profile.materials, { forest_gem: 0, crystal_shard: 0, lava_crystal: 0 });
  const claw = Data.weaponById('dragon_claw');
  profile.coins = 1000;
  assert.equal(Logic.canUnlockWeapon(profile, claw), false);
  for (let i = 0; i < 3; i += 1) {
    const material = Logic.grantBossMaterial(profile, 'forest');
    assert.equal(material.id, 'forest_gem');
  }
  assert.equal(Logic.materialCount(profile, 'forest_gem'), 3);
  assert.equal(Logic.canUnlockWeapon(profile, claw), true);
  assert.equal(Logic.unlockWeapon(profile, claw), true);
  assert.equal(profile.unlockedWeapons.dragon_claw, true);
  assert.equal(profile.coins, 900);
  assert.equal(Logic.materialCount(profile, 'forest_gem'), 0);
  assert.equal(Logic.unlockWeapon(profile, claw), false);
  assert.equal(Logic.grantBossMaterial(profile, 'cave').id, 'crystal_shard');
  assert.equal(Logic.grantBossMaterial(profile, 'volcano').id, 'lava_crystal');
  assert.equal(Logic.grantBossMaterial(profile, 'moon'), null);
});

test('old saves keep weapons, collection, coins, stones, forge rank, and areas', () => {
  const migrated = Storage.sanitizeSave({
    activeProfileId: 'old',
    profiles: [{
      id: 'old', color: 'purple', coins: 777, stones: 9, forgeRank: 4,
      equippedWeaponId: 'ice_lance',
      unlockedWeapons: { flame_sword: true, thunder_hammer: true, ice_lance: true },
      collection: { ice_lance: { used: 5, bestRarity: 4, clears: 2, rarities: [true, true, true, true, false] } },
      records: { areas: { forest: { clears: 3, bestStars: 3 }, cave: { clears: 1, bestStars: 2 }, volcano: { clears: 0, bestStars: 0 } } }
    }]
  });
  const profile = migrated.profiles[0];
  assert.equal(profile.coins, 777);
  assert.equal(profile.stones, 9);
  assert.equal(profile.forgeRank, 4);
  assert.equal(profile.unlockedWeapons.ice_lance, true);
  assert.equal(profile.collection.ice_lance.bestRarity, 4);
  assert.equal(profile.records.areas.forest.clears, 3);
  assert.deepEqual(profile.materials, { forest_gem: 0, crystal_shard: 0, lava_crystal: 0 });
  assert.equal(Object.keys(profile.collection).length, 12);
  assert.equal(Logic.areaUnlocked(profile, 'volcano'), true);
});

test('per-area clear records do not grow on repeated save loads', () => {
  const save = {
    activeProfileId: 'a',
    profiles: [{
      id: 'a', color: 'blue',
      records: {
        adventureClears: 23, adventureBestStars: 3,
        areas: {
          forest: { clears: 12, bestStars: 3 },
          cave: { clears: 8, bestStars: 2 },
          volcano: { clears: 3, bestStars: 1 }
        }
      }
    }]
  };
  const once = Storage.sanitizeSave(save);
  const twice = Storage.sanitizeSave(once);
  assert.deepEqual(twice.profiles[0].records.areas, save.profiles[0].records.areas);
  assert.equal(twice.profiles[0].records.adventureClears, 23);
});

test('stone exchange shop opens only at max forge rank and trades at fixed rates', () => {
  const profile = Storage.createProfile('blue');
  profile.coins = 100;
  profile.stones = 30;
  profile.forgeRank = 4;
  assert.equal(Logic.canExchangeStones(profile), false);
  assert.equal(Logic.exchangeStonesForCoins(profile, 1), null);
  assert.equal(Logic.exchangeStonesForMaterial(profile, 'forest_gem'), null);
  assert.equal(profile.stones, 30);
  assert.equal(profile.coins, 100);

  profile.forgeRank = 5;
  assert.equal(Logic.canExchangeStones(profile), true);
  assert.deepEqual(Logic.exchangeStonesForCoins(profile, 1), { stones: 1, coins: 10 });
  assert.equal(profile.stones, 29);
  assert.equal(profile.coins, 110);
  assert.deepEqual(Logic.exchangeStonesForCoins(profile, 5), { stones: 5, coins: 50 });
  assert.equal(profile.stones, 24);
  assert.equal(profile.coins, 160);

  const materialResult = Logic.exchangeStonesForMaterial(profile, 'crystal_shard');
  assert.equal(materialResult.stones, 10);
  assert.equal(materialResult.material.id, 'crystal_shard');
  assert.equal(profile.stones, 14);
  assert.equal(Logic.materialCount(profile, 'crystal_shard'), 1);

  // Not enough stones / unknown material / invalid counts change nothing.
  assert.equal(Logic.exchangeStonesForCoins(profile, 15), null);
  assert.equal(Logic.exchangeStonesForCoins(profile, 0), null);
  assert.equal(Logic.exchangeStonesForMaterial(profile, 'moon_gem'), null);
  profile.stones = 9;
  assert.equal(Logic.exchangeStonesForMaterial(profile, 'forest_gem'), null);
  assert.equal(profile.stones, 9);
  assert.equal(profile.coins, 160);
  assert.equal(Logic.materialCount(profile, 'forest_gem'), 0);
});

console.log(`\n${passed} tests passed.`);
