(function (root, factory) {
  const data = (typeof module !== 'undefined' && module.exports)
    ? require('./data.js')
    : root.ComboData;
  const api = factory(data);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ComboLogic = api;
})(typeof self !== 'undefined' ? self : this, function (Data) {
  'use strict';

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function weightedPick(items, rng) {
    const total = items.reduce((sum, item) => sum + item.weight, 0);
    let point = rng() * total;
    for (const item of items) {
      point -= item.weight;
      if (point < 0) return item.value;
    }
    return items[items.length - 1].value;
  }

  function shuffle(values, rng) {
    const result = values.slice();
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function sameOrReverse(a, b, operation, previous) {
    if (!previous || previous.operation !== operation) return false;
    return (a === previous.a && b === previous.b) ||
      (a === previous.b && b === previous.a);
  }

  function makeChoices(answer, rng) {
    const offsetSets = [[-2, -1], [-1, 1], [-1, 2], [1, 2]];
    const valid = offsetSets.filter((offsets) =>
      offsets.every((offset) => answer + offset > 0));
    const offsets = valid[Math.floor(rng() * valid.length)] || [1, 2];
    return shuffle([answer, answer + offsets[0], answer + offsets[1]], rng);
  }

  // Question plan for one battle. operation is 'add', 'sub', or 'mixed'
  // (addition and subtraction shuffled together); carry/borrow say
  // whether carrying addition / borrowing subtraction may appear.
  // Areas own the operation (forest = addition, cave = subtraction,
  // volcano = mixed); free battle only picks a difficulty and the
  // operation is random.
  function questionSpecForArea(areaId, nodeType) {
    const area = Data.areaById(areaId);
    if (area.operation === 'sub') {
      // Cave: plain enemies stay within 10 without borrowing; the
      // strong enemy and the boss use borrowing subtraction.
      return { operation: 'sub', carry: false, borrow: nodeType === 'strong' || nodeType === 'boss' };
    }
    if (area.operation === 'mixed') {
      return { operation: 'mixed', carry: true, borrow: true };
    }
    // Forest adventure addition is a touch harder than free-battle EASY
    // (which stays centered on answers 3-8): plain enemies center on
    // answers 5-10, the strong enemy on 7-10, and the boss on 8-10.
    // Still no carrying; dots follow the enemy difficulty as before.
    const forestWeights = {
      enemy: [0, 0, 0, 2, 3, 5, 5, 5, 4, 3, 3],
      strong: [0, 0, 0, 0, 0, 2, 3, 5, 5, 4, 4],
      boss: [0, 0, 0, 0, 0, 0, 2, 3, 5, 5, 5]
    };
    return {
      operation: 'add', carry: false, borrow: false,
      answerWeights: forestWeights[nodeType] || forestWeights.enemy
    };
  }

  function questionSpecForFree(difficulty) {
    const hard = difficulty === 'HARD';
    return { operation: 'mixed', carry: hard, borrow: hard };
  }

  function generateAddition(difficulty, carry, random, answerWeights) {
    if (carry) {
      // One-digit + one-digit with carrying. Answers 11-14 are weighted
      // more heavily so December first-graders meet gentler carries first.
      const answer = weightedPick([
        { value: 11, weight: 5 }, { value: 12, weight: 5 },
        { value: 13, weight: 4 }, { value: 14, weight: 4 },
        { value: 15, weight: 3 }, { value: 16, weight: 2 },
        { value: 17, weight: 1 }, { value: 18, weight: 1 }
      ], random);
      const minA = Math.max(2, answer - 9);
      const maxA = Math.min(9, answer - 2);
      const a = minA + Math.floor(random() * (maxA - minA + 1));
      return { a, b: answer - a, answer };
    }
    const weights = answerWeights || (difficulty === 'NORMAL'
      ? [0, 0, 1, 1, 2, 3, 5, 5, 5, 4, 4]
      : [0, 0, 1, 3, 4, 4, 4, 3, 3, 1, 1]);
    const answer = weightedPick(
      weights.map((weight, value) => ({ value, weight })).filter((item) => item.weight > 0),
      random
    );
    const a = 1 + Math.floor(random() * (answer - 1));
    return { a, b: answer - a, answer };
  }

  function generateSubtraction(difficulty, borrow, random) {
    if (borrow) {
      // 11-18 minus a one-digit number, always borrowing. Answers 5-9
      // are weighted more heavily, mirroring the gentler carries.
      const answer = weightedPick([
        { value: 2, weight: 1 }, { value: 3, weight: 2 },
        { value: 4, weight: 3 }, { value: 5, weight: 5 },
        { value: 6, weight: 5 }, { value: 7, weight: 4 },
        { value: 8, weight: 4 }, { value: 9, weight: 3 }
      ], random);
      const pairs = [];
      for (let b = 2; b <= 9; b += 1) {
        const a = answer + b;
        if (a >= 11 && a <= 18 && a % 10 < b) pairs.push({ a, b, answer });
      }
      return pairs[Math.floor(random() * pairs.length)];
    }
    // Within 10, no borrowing, and the answer is never 0.
    const weights = difficulty === 'NORMAL'
      ? [0, 1, 2, 3, 4, 5, 5, 4, 3, 2]
      : [0, 1, 3, 4, 4, 4, 3, 2, 1, 1];
    const answer = weightedPick(
      weights.map((weight, value) => ({ value, weight })).filter((item) => item.weight > 0),
      random
    );
    const b = 1 + Math.floor(random() * (10 - answer));
    return { a: answer + b, b, answer };
  }

  function generateQuestion(difficulty, rng, previous, spec) {
    const random = typeof rng === 'function' ? rng : Math.random;
    const plan = spec || { operation: 'add', carry: difficulty === 'HARD', borrow: false };
    let question = null;

    for (let attempt = 0; attempt < 80; attempt += 1) {
      const operation = plan.operation === 'mixed'
        ? (random() < 0.5 ? 'add' : 'sub')
        : plan.operation;
      const generated = operation === 'sub'
        ? generateSubtraction(difficulty, plan.borrow, random)
        : generateAddition(difficulty, plan.carry, random, plan.answerWeights);
      question = { ...generated, operation };
      if (!sameOrReverse(question.a, question.b, operation, previous)) break;
    }

    return {
      a: question.a,
      b: question.b,
      operation: question.operation,
      answer: question.answer,
      choices: makeChoices(question.answer, random),
      difficulty,
      showDots: difficulty === 'EASY'
    };
  }

  function attackComboForMiss(combo) {
    return Math.max(Math.floor(combo) - 1, 1);
  }

  function attackComboForTimeUp(combo) {
    return Math.max(Math.floor(combo), 1);
  }

  function clampRarity(rarity) {
    return clamp(Math.floor(Number(rarity) || 1), 1, 5);
  }

  function rarityMultiplier(rarity) {
    return Data.RARITY_MULTIPLIER[clampRarity(rarity) - 1];
  }

  // Displayed attack value: base attack scaled by rarity, rounded so a
  // star-up always shows a visibly larger number.
  function weaponAttack(weapon, rarity) {
    return Math.round(weapon.baseAttack * rarityMultiplier(rarity));
  }

  function calculateDamage(options) {
    const weapon = options.weapon;
    const combo = Math.max(1, Math.floor(options.combo || 1));
    const difficulty = options.difficulty || 'EASY';
    const multiplier = rarityMultiplier(options.rarity || 1);
    const attack = weapon.baseAttack * multiplier;
    let damage;

    if (weapon.id === 'flame_sword') {
      // Base values keep the confirmed 10-combo damage at 120 for rarity 1:
      // combo * 10 + floor(combo / 5) * 10.
      damage = combo * attack + Math.floor(combo / 5) * 10 * multiplier;
    } else if (weapon.id === 'thunder_hammer') {
      damage = combo * attack * (combo >= 10 ? 1.5 : 1);
    } else if (weapon.id === 'ice_lance') {
      damage = combo * attack + Math.floor(combo / 3) * 8 * multiplier;
    } else if (weapon.id === 'star_staff') {
      damage = combo * attack + combo * 4 * multiplier;
    } else if (weapon.id === 'laser_blaster') {
      damage = combo * attack + Math.max(0, combo - 4) * 6 * multiplier;
    } else if (weapon.id === 'bubble_gun') {
      damage = (combo + 2) * attack;
    } else if (weapon.id === 'star_bomb') {
      damage = combo * attack + 20 * multiplier;
    } else if (weapon.id === 'candy_hammer') {
      damage = combo * attack + (options.missed ? 15 * multiplier : 0);
    } else if (weapon.id === 'thunder_bow') {
      damage = combo * attack + Math.floor(combo / 4) * 12 * multiplier;
    } else if (weapon.id === 'dragon_claw') {
      damage = combo * attack + (options.missed ? combo * 3 * multiplier : 0);
    } else if (weapon.id === 'crystal_bomb') {
      damage = combo * attack + Math.floor(combo / 3) * 10 * multiplier + (options.missed ? 10 * multiplier : 0);
    } else if (weapon.id === 'magma_launcher') {
      damage = combo * attack + 15 * multiplier;
    } else {
      damage = combo * attack;
    }

    const difficultyMultiplier = Data.DIFFICULTY_MULTIPLIER[difficulty] || 1;
    return Math.max(1, Math.floor(damage * difficultyMultiplier));
  }

  // Evolution stages: rarity 1-2 / 3-4 / 5 (final evolution).
  function evolutionStage(rarity) {
    const value = clampRarity(rarity);
    if (value >= 5) return 3;
    if (value >= 3) return 2;
    return 1;
  }

  function materialCount(profile, materialId) {
    const materials = profile && profile.materials ? profile.materials : {};
    return Math.max(0, Math.floor(Number(materials[materialId]) || 0));
  }

  // Unlock needs coins and, for area-limited weapons, boss materials.
  function canUnlockWeapon(profile, weapon) {
    if (!profile || !weapon) return false;
    if (profile.unlockedWeapons && profile.unlockedWeapons[weapon.id]) return false;
    if ((profile.coins || 0) < (weapon.unlockCost || 0)) return false;
    if (weapon.materialId && materialCount(profile, weapon.materialId) < (weapon.materialCost || 0)) return false;
    return true;
  }

  function unlockWeapon(profile, weapon) {
    if (!canUnlockWeapon(profile, weapon)) return false;
    profile.coins -= weapon.unlockCost || 0;
    if (weapon.materialId) {
      if (!profile.materials) profile.materials = {};
      profile.materials[weapon.materialId] = materialCount(profile, weapon.materialId) - (weapon.materialCost || 0);
    }
    if (!profile.unlockedWeapons) profile.unlockedWeapons = {};
    profile.unlockedWeapons[weapon.id] = true;
    return true;
  }

  // One area material drops for certain from the area boss.
  function grantBossMaterial(profile, areaId) {
    const material = Data.materialForArea(areaId);
    if (!profile || !material) return null;
    if (!profile.materials) profile.materials = {};
    profile.materials[material.id] = materialCount(profile, material.id) + 1;
    return material;
  }

  // A weapon that has never been used (collection used count 0) always
  // appears at rarity 1 in the draft and in switch-weapon rewards, so
  // the rarity-1 collection slot can always be filled. Forge-rank odds
  // and the cap guarantee only apply to weapons with a use record.
  function weaponUsedCount(profile, weaponId) {
    const entry = profile && profile.collection ? profile.collection[weaponId] : null;
    return entry ? Math.max(0, Math.floor(Number(entry.used) || 0)) : 0;
  }

  function isUnusedWeapon(profile, weaponId) {
    return weaponUsedCount(profile, weaponId) === 0;
  }

  // A weapon can appear at most one star above the best rarity recorded
  // in the collection (unused weapons cap at 2), so high rarities are
  // earned by using the weapon rather than appearing out of nowhere.
  function rarityCapFor(profile, weaponId) {
    const entry = profile && profile.collection ? profile.collection[weaponId] : null;
    const best = entry ? Math.max(0, Math.floor(Number(entry.bestRarity) || 0)) : 0;
    return clamp(Math.max(2, best + 1), 1, 5);
  }

  // Area cap (balance A): forest ★3 / cave ★4 / volcano ★5, so one
  // adventure cannot always finish at the maximum rarity.
  function areaRarityCap(areaId) {
    if (!areaId) return 5;
    const area = Data.areaById(areaId);
    return clamp(Math.floor(Number(area && area.rarityCap) || 5), 1, 5);
  }

  function effectiveRarityCap(profile, weaponId, areaId) {
    return Math.min(rarityCapFor(profile, weaponId), areaRarityCap(areaId));
  }

  // Forge rank shifts the odds toward the cap; the cap itself comes from
  // the collection record above.
  function rollRarity(forgeRank, rng, bonus, cap) {
    const random = typeof rng === 'function' ? rng : Math.random;
    const rank = clamp(Math.floor(Number(forgeRank) || 1), 1, 5);
    const limit = clamp(Math.floor(Number(cap) || 5), 1, 5);
    const weights = Data.FORGE_RARITY_WEIGHTS[rank - 1].slice(0, limit);
    const rolled = weightedPick(
      weights.map((weight, index) => ({ value: index + 1, weight })).filter((item) => item.weight > 0),
      random
    );
    return Math.min(limit, clampRarity(rolled + Math.max(0, Math.floor(bonus || 0))));
  }

  function unlockedWeaponIds(profile) {
    const unlocked = profile && profile.unlockedWeapons ? profile.unlockedWeapons : {};
    const ids = Data.WEAPONS.filter((weapon) => unlocked[weapon.id]).map((weapon) => weapon.id);
    return ids.length ? ids : ['flame_sword', 'thunder_hammer'];
  }

  // Adventure draft: up to three random candidates from the unlocked pool.
  // Each weapon type appears at most once, so while only the two starter
  // weapons are unlocked the draft shows exactly two candidates. From
  // forge rank 3, one candidate is guaranteed to appear at its rarity cap
  // so raising the forge rank is something the player can feel. Unused
  // weapons always appear at rarity 1 and are excluded from the
  // guarantee; if every candidate is unused, no guarantee is applied.
  function draftCandidates(profile, rng, areaId) {
    const random = typeof rng === 'function' ? rng : Math.random;
    const pool = shuffle(unlockedWeaponIds(profile), random);
    const forgeRank = profile && profile.forgeRank ? profile.forgeRank : 1;
    const candidates = pool.slice(0, 3).map((weaponId) => {
      const cap = effectiveRarityCap(profile, weaponId, areaId);
      const unused = isUnusedWeapon(profile, weaponId);
      return {
        weaponId,
        rarity: unused ? 1 : rollRarity(forgeRank, random, 0, cap),
        cap,
        unused
      };
    });
    const guaranteePool = candidates.filter((item) => !item.unused);
    if (forgeRank >= 3 && guaranteePool.length) {
      const bestCap = Math.max(...guaranteePool.map((item) => item.cap));
      const guaranteed = guaranteePool.filter((item) => item.cap === bestCap);
      const pick = guaranteed[Math.floor(random() * guaranteed.length)];
      pick.rarity = pick.cap;
    }
    return candidates.map(({ weaponId, rarity }) => ({ weaponId, rarity }));
  }

  // Reward after defeating an enemy: switch weapon / raise rarity / item.
  // Balance B: switching inherits the current rarity (within the area
  // cap), so the choice is "forge +1" vs "try a new weapon at the same
  // strength". Exception: switching to a never-used weapon starts it at
  // rarity 1 instead of inheriting, so its rarity-1 slot can be filled.
  // At the area cap the forge slot becomes coins + a stone
  // instead of a meaningless rarity-up.
  function rewardChoices(currentWeapon, profile, strong, rng, areaId) {
    const random = typeof rng === 'function' ? rng : Math.random;
    const pool = unlockedWeaponIds(profile);
    const areaCap = areaRarityCap(areaId);
    const currentRarity = Math.min(areaCap, clampRarity(currentWeapon && currentWeapon.rarity));
    let newWeaponId = pool[Math.floor(random() * pool.length)];
    if (pool.length > 1 && newWeaponId === (currentWeapon && currentWeapon.weaponId)) {
      const others = pool.filter((id) => id !== newWeaponId);
      newWeaponId = others[Math.floor(random() * others.length)];
    }
    const item = Data.ADVENTURE_ITEMS[Math.floor(random() * Data.ADVENTURE_ITEMS.length)];
    const forgeChoice = currentRarity >= areaCap
      ? { kind: 'capReward', coins: 30, stones: 1, rarity: currentRarity }
      : { kind: 'rarityUp', rarity: currentRarity + 1 };
    return [
      {
        kind: 'newWeapon',
        weaponId: newWeaponId,
        rarity: isUnusedWeapon(profile, newWeaponId) ? 1 : currentRarity
      },
      forgeChoice,
      { kind: 'item', itemId: item.id }
    ];
  }

  function forgeRankCost(forgeRank) {
    const rank = clamp(Math.floor(Number(forgeRank) || 1), 1, 5);
    return Data.FORGE_RANK_COSTS[rank] || null;
  }

  // Stone exchange shop: only after the forge rank is maxed, so stones
  // keep their original purpose (raising the rank) until then.
  function canExchangeStones(profile) {
    return Boolean(profile && Math.floor(Number(profile.forgeRank) || 1) >= 5);
  }

  function exchangeStonesForCoins(profile, stoneCount) {
    const count = Math.floor(Number(stoneCount) || 0);
    if (!canExchangeStones(profile) || count < 1) return null;
    if (Math.max(0, Math.floor(Number(profile.stones) || 0)) < count) return null;
    const coins = count * Data.STONE_EXCHANGE_RATES.coinsPerStone;
    profile.stones -= count;
    profile.coins = Math.max(0, Math.floor(Number(profile.coins) || 0)) + coins;
    return { stones: count, coins };
  }

  function exchangeStonesForMaterial(profile, materialId) {
    const material = Data.materialById(materialId);
    const cost = Data.STONE_EXCHANGE_RATES.stonesPerMaterial;
    if (!canExchangeStones(profile) || !material) return null;
    if (Math.max(0, Math.floor(Number(profile.stones) || 0)) < cost) return null;
    if (!profile.materials) profile.materials = {};
    profile.stones -= cost;
    profile.materials[material.id] = materialCount(profile, material.id) + 1;
    return { stones: cost, material };
  }

  // Free battle uses a standard rarity derived from the forge rank, so the
  // permanent bonus is visible without any per-weapon grinding.
  function standardRarity(forgeRank) {
    const rank = clamp(Math.floor(Number(forgeRank) || 1), 1, 5);
    return [1, 2, 2, 3, 3][rank - 1];
  }

  function scoreForBattle(options) {
    let score = (options.correct || 0) * 100;
    if (options.maxCombo >= 5) score += 100;
    if (options.maxCombo >= 10) score += 300;
    if (options.maxCombo >= 15) score += 500;
    if (options.victory) score += 500;
    return score;
  }

  function stoneReward(enemy, rng) {
    const random = typeof rng === 'function' ? rng : Math.random;
    if (enemy.stonesMin === enemy.stonesMax) return enemy.stonesMin;
    return enemy.stonesMin + Math.floor(random() * (enemy.stonesMax - enemy.stonesMin + 1));
  }

  // Node positions as percentages of the map terrain. Desktop runs
  // left-to-right; mobile runs top-to-bottom (mx/my).
  function nodePosition(layer, slot, count) {
    const desktopX = [11, 29, 47, 65, 88];
    const mobileY = [9, 28, 47, 66, 89];
    const spread = count === 1 ? [50] : count === 2 ? [27, 73] : [20, 50, 80];
    return {
      x: desktopX[layer],
      y: spread[slot],
      mx: spread[slot],
      my: mobileY[layer]
    };
  }

  // Scenery gives each stop on the journey its own landmark; the set of
  // landmarks comes from the area (forest, cave, volcano).
  function adventureNode(type, layer, slot, count, scene, area) {
    const base = Data.areaNodeTemplate(area, type, 0);
    return Object.assign({}, base, {
      id: `node-${layer}-${slot}-${type}`,
      layer,
      slot,
      scene: type === 'boss' ? area.bossScene : (scene || area.scenes[(layer * 3 + slot) % area.scenes.length]),
      next: [],
      pos: nodePosition(layer, slot, count)
    });
  }

  // Edges only join neighbouring slots, so route lines never cross:
  // in a 2 -> 3 transition the upper parent reaches slots 0-1 and the
  // lower parent slots 1-2; in a 3 -> 2 transition the outer parents go
  // straight across and only the middle parent may branch.
  function generateEdges(layers, random) {
    for (let layer = 0; layer < layers.length - 1; layer += 1) {
      const from = layers[layer];
      const to = layers[layer + 1];
      const addEdge = (parent, child) => {
        if (!parent.next.includes(child.id)) parent.next.push(child.id);
      };
      if (to.length === 1) {
        from.forEach((parent) => addEdge(parent, to[0]));
      } else if (from.length === 2 && to.length === 3) {
        addEdge(from[0], to[0]);
        addEdge(from[1], to[2]);
        // The middle node is reached from one or both parents.
        const middleFrom = random();
        if (middleFrom < 0.4) addEdge(from[0], to[1]);
        else if (middleFrom < 0.8) addEdge(from[1], to[1]);
        else { addEdge(from[0], to[1]); addEdge(from[1], to[1]); }
      } else if (from.length === 3 && to.length === 2) {
        addEdge(from[0], to[0]);
        addEdge(from[2], to[1]);
        const middleTo = random();
        if (middleTo < 0.4) addEdge(from[1], to[0]);
        else if (middleTo < 0.8) addEdge(from[1], to[1]);
        else { addEdge(from[1], to[0]); addEdge(from[1], to[1]); }
      } else {
        from.forEach((parent, slot) => addEdge(parent, to[Math.min(slot, to.length - 1)]));
        to.forEach((child, slot) => {
          if (!from.some((parent) => parent.next.includes(child.id))) {
            addEdge(from[Math.min(slot, from.length - 1)], child);
          }
        });
      }
    }
  }

  const BATTLE_TYPES = ['enemy', 'strong'];

  // Re-assign a node's type without leaving stale fields from the
  // previous type behind (a treasure/rest node must not keep the
  // enemyId of the plain enemy it was first created as).
  function retargetNode(node, type, area) {
    ['enemyId', 'artId', 'enemyName', 'difficulty', 'maxHp', 'coins', 'stones', 'unlocks']
      .forEach((key) => { delete node[key]; });
    Object.assign(node, Data.areaNodeTemplate(area, type, 0), { type });
    node.id = `node-${node.layer}-${node.slot}-${type}`;
    return node;
  }

  // Normal-enemy nodes mix the area's two monster species so the map
  // does not show the same face everywhere.
  function assignEnemyVariants(layers, area, random) {
    const enemyNodes = shuffle(layers.slice(0, 4).flat().filter((node) => node.type === 'enemy'), random);
    enemyNodes.forEach((node, index) => {
      const variant = index % area.enemies.length;
      Object.assign(node, Data.areaNodeTemplate(area, 'enemy', variant));
    });
  }

  // Node-type rules that keep the route fair for a first-grader:
  // - no rest and no strong enemy among the first choices, and rest
  //   never follows rest
  // - every set of choices ahead includes at least one battle
  // - a strong enemy is never the only way forward
  // - treasure and rest appear at most twice each
  function mapTypesAreFair(layers) {
    const flat = layers.slice(0, 4).flat();
    if (layers[0].some((node) => node.type === 'rest' || node.type === 'strong')) return false;
    const treasureCount = flat.filter((node) => node.type === 'treasure').length;
    const restCount = flat.filter((node) => node.type === 'rest').length;
    if (treasureCount < 1 || treasureCount > 2) return false;
    if (restCount < 1 || restCount > 2) return false;
    if (!layers[0].some((node) => BATTLE_TYPES.includes(node.type))) return false;
    if (layers[0].every((node) => node.type === 'strong')) return false;
    const byId = new Map(layers.flat().map((node) => [node.id, node]));
    for (const node of layers.slice(0, 3).flat()) {
      const next = node.next.map((id) => byId.get(id)).filter(Boolean);
      if (!next.some((child) => BATTLE_TYPES.includes(child.type))) return false;
      if (next.every((child) => child.type === 'strong')) return false;
      if (node.type === 'rest' && next.some((child) => child.type === 'rest')) return false;
    }
    return true;
  }

  // Slay-the-Spire-style node graph: layers of 2 -> 3 -> 2 -> 3 nodes, then
  // the boss. Each node links to only 1-2 neighbouring nodes in the next
  // layer, so the route you pick decides which later nodes you can reach
  // at all, and route lines never cross. Every node has at least one
  // outgoing and one incoming edge, so there are no dead ends and the
  // boss is always reachable.
  function generateAdventureMap(rng, areaId) {
    const random = typeof rng === 'function' ? rng : Math.random;
    const area = Data.areaById(areaId);
    const layerSizes = [2, 3, 2, 3];
    const scenes = shuffle(area.scenes.concat(area.scenes), random);
    let sceneIndex = 0;
    const layers = layerSizes.map((count, layer) =>
      Array.from({ length: count }, (_, slot) =>
        adventureNode('enemy', layer, slot, count, scenes[sceneIndex++], area)));
    layers.push([adventureNode('boss', 4, 0, 1, null, area)]);
    generateEdges(layers, random);

    const pickType = (layer) => {
      const roll = random();
      if (layer === 0) {
        // The very first choice never offers a strong enemy.
        return roll < 0.7 ? 'enemy' : 'treasure';
      }
      // Layer 2 nodes are the only way forward for the outer layer-1
      // nodes, so they are usually plain enemies.
      if (layer === 2) {
        if (roll < 0.72) return 'enemy';
        if (roll < 0.82) return 'strong';
        if (roll < 0.91) return 'treasure';
        return 'rest';
      }
      if (roll < 0.42) return 'enemy';
      if (roll < 0.62) return 'strong';
      if (roll < 0.81) return 'treasure';
      return 'rest';
    };
    // Rejection-sample node types until the fairness rules hold. The
    // fallback pattern below satisfies them for every edge shape the
    // neighbouring-slot generator can produce.
    let assigned = false;
    for (let attempt = 0; attempt < 3000 && !assigned; attempt += 1) {
      layers.slice(0, 4).flat().forEach((node) => {
        retargetNode(node, pickType(node.layer), area);
      });
      // Ids changed with the types, so rebuild edges before checking.
      layers.flat().forEach((node) => { node.next = []; });
      generateEdges(layers, random);
      assigned = mapTypesAreFair(layers);
    }
    if (!assigned) {
      // Middle slots are never the only way forward, so treasure/rest
      // placed there keep a battle among the choices for every shape.
      const fallback = [
        ['enemy', 'enemy'],
        ['enemy', 'treasure', 'enemy'],
        ['enemy', 'enemy'],
        ['enemy', 'rest', 'enemy']
      ];
      layers.slice(0, 4).forEach((row, layer) => row.forEach((node, slot) => {
        retargetNode(node, fallback[layer][slot], area);
      }));
      layers.flat().forEach((node) => { node.next = []; });
      generateEdges(layers, random);
    }
    assignEnemyVariants(layers, area, random);
    return layers;
  }

  // Clears recorded for one area. Saves from before areas existed only
  // have the forest totals, which count as forest clears.
  function areaClears(profile, areaId) {
    const records = profile && profile.records ? profile.records : {};
    const areas = records.areas && typeof records.areas === 'object' ? records.areas : {};
    const entry = areas[areaId];
    if (entry && Number.isFinite(Number(entry.clears))) return Math.max(0, Math.floor(Number(entry.clears)));
    if (areaId === 'forest') return Math.max(0, Math.floor(Number(records.adventureClears) || 0));
    return 0;
  }

  // Areas unlock in order: forest -> cave -> volcano.
  function areaUnlocked(profile, areaId) {
    const index = Data.AREAS.findIndex((area) => area.id === areaId);
    if (index <= 0) return true;
    return areaClears(profile, Data.AREAS[index - 1].id) > 0;
  }

  function mapNodeById(map, nodeId) {
    for (const layer of map || []) {
      const found = layer.find((node) => node.id === nodeId);
      if (found) return found;
    }
    return null;
  }

  // Nodes the player may move to right now. From the start (no current
  // node) every first-layer node is available; afterwards only the current
  // node's outgoing edges count.
  function reachableNodeIds(map, currentNodeId) {
    if (!currentNodeId) return (map && map[0] ? map[0] : []).map((node) => node.id);
    const current = mapNodeById(map, currentNodeId);
    return current ? current.next.slice() : [];
  }

  // Every node reachable at some point from the current position, used to
  // dim nodes that the chosen route has cut off.
  function reachableFromNow(map, currentNodeId) {
    const seen = new Set();
    if (currentNodeId && mapNodeById(map, currentNodeId)) seen.add(currentNodeId);
    const queue = reachableNodeIds(map, currentNodeId);
    while (queue.length) {
      const id = queue.shift();
      if (seen.has(id)) continue;
      seen.add(id);
      const node = mapNodeById(map, id);
      if (node) queue.push(...node.next);
    }
    return seen;
  }

  function adventureStars(misses) {
    const count = Math.max(0, Math.floor(misses || 0));
    if (count <= 1) return 3;
    if (count <= 4) return 2;
    return 1;
  }

  function emptyAdventureItems() {
    return { hintGlasses: 0, startCombo: 0, nextStartCombo: 0 };
  }

  return {
    clamp,
    generateQuestion,
    questionSpecForArea,
    questionSpecForFree,
    makeChoices,
    attackComboForMiss,
    attackComboForTimeUp,
    clampRarity,
    rarityMultiplier,
    weaponAttack,
    calculateDamage,
    evolutionStage,
    materialCount,
    canUnlockWeapon,
    unlockWeapon,
    grantBossMaterial,
    rollRarity,
    weaponUsedCount,
    isUnusedWeapon,
    rarityCapFor,
    areaRarityCap,
    effectiveRarityCap,
    unlockedWeaponIds,
    draftCandidates,
    rewardChoices,
    forgeRankCost,
    canExchangeStones,
    exchangeStonesForCoins,
    exchangeStonesForMaterial,
    standardRarity,
    scoreForBattle,
    stoneReward,
    generateAdventureMap,
    nodePosition,
    mapNodeById,
    reachableNodeIds,
    reachableFromNow,
    adventureStars,
    areaClears,
    areaUnlocked,
    emptyAdventureItems
  };
});
