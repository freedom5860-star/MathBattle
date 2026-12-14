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

  function sameOrReverse(a, b, previous) {
    if (!previous) return false;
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

  function generateQuestion(difficulty, rng, previous) {
    const random = typeof rng === 'function' ? rng : Math.random;
    let a = 1;
    let b = 1;

    for (let attempt = 0; attempt < 80; attempt += 1) {
      if (difficulty === 'HARD') {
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
        a = minA + Math.floor(random() * (maxA - minA + 1));
        b = answer - a;
      } else {
        const weights = difficulty === 'NORMAL'
          ? [0, 0, 1, 1, 2, 3, 5, 5, 5, 4, 4]
          : [0, 0, 1, 3, 4, 4, 4, 3, 3, 1, 1];
        const answer = weightedPick(
          weights.map((weight, value) => ({ value, weight })).filter((item) => item.weight > 0),
          random
        );
        a = 1 + Math.floor(random() * (answer - 1));
        b = answer - a;
      }
      if (!sameOrReverse(a, b, previous)) break;
    }

    const answer = a + b;
    return {
      a,
      b,
      answer,
      choices: makeChoices(answer, random),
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
    } else {
      damage = combo * attack;
    }

    const difficultyMultiplier = Data.DIFFICULTY_MULTIPLIER[difficulty] || 1;
    return Math.max(1, Math.floor(damage * difficultyMultiplier));
  }

  function rollRarity(forgeRank, rng, bonus) {
    const random = typeof rng === 'function' ? rng : Math.random;
    const rank = clamp(Math.floor(Number(forgeRank) || 1), 1, 5);
    const weights = Data.FORGE_RARITY_WEIGHTS[rank - 1];
    const rolled = weightedPick(
      weights.map((weight, index) => ({ value: index + 1, weight })).filter((item) => item.weight > 0),
      random
    );
    return clampRarity(rolled + Math.max(0, Math.floor(bonus || 0)));
  }

  function unlockedWeaponIds(profile) {
    const unlocked = profile && profile.unlockedWeapons ? profile.unlockedWeapons : {};
    const ids = Data.WEAPONS.filter((weapon) => unlocked[weapon.id]).map((weapon) => weapon.id);
    return ids.length ? ids : ['flame_sword', 'thunder_hammer'];
  }

  // Adventure draft: up to three random candidates from the unlocked pool.
  // Each weapon type appears at most once, so while only the two starter
  // weapons are unlocked the draft shows exactly two candidates.
  function draftCandidates(profile, rng) {
    const random = typeof rng === 'function' ? rng : Math.random;
    const pool = shuffle(unlockedWeaponIds(profile), random);
    const forgeRank = profile && profile.forgeRank ? profile.forgeRank : 1;
    return pool.slice(0, 3).map((weaponId) => ({
      weaponId,
      rarity: rollRarity(forgeRank, random)
    }));
  }

  // Reward after defeating an enemy: switch weapon / raise rarity / item.
  // Strong enemies roll a better new weapon (rarity at least the current one).
  function rewardChoices(currentWeapon, profile, strong, rng) {
    const random = typeof rng === 'function' ? rng : Math.random;
    const pool = unlockedWeaponIds(profile);
    const forgeRank = profile && profile.forgeRank ? profile.forgeRank : 1;
    const currentRarity = clampRarity(currentWeapon && currentWeapon.rarity);
    let newWeaponId = pool[Math.floor(random() * pool.length)];
    if (pool.length > 1 && newWeaponId === (currentWeapon && currentWeapon.weaponId) && random() < 0.7) {
      const others = pool.filter((id) => id !== newWeaponId);
      newWeaponId = others[Math.floor(random() * others.length)];
    }
    let newRarity = rollRarity(forgeRank, random, strong ? 1 : 0);
    if (strong) newRarity = Math.max(newRarity, currentRarity);
    const item = Data.ADVENTURE_ITEMS[Math.floor(random() * Data.ADVENTURE_ITEMS.length)];
    return [
      { kind: 'newWeapon', weaponId: newWeaponId, rarity: newRarity },
      { kind: 'rarityUp', rarity: clampRarity(currentRarity + 1) },
      { kind: 'item', itemId: item.id }
    ];
  }

  function forgeRankCost(forgeRank) {
    const rank = clamp(Math.floor(Number(forgeRank) || 1), 1, 5);
    return Data.FORGE_RANK_COSTS[rank] || null;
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
    const spread = count === 1 ? [50] : count === 2 ? [27, 73] : [16, 50, 84];
    return {
      x: desktopX[layer],
      y: spread[slot],
      mx: spread[slot],
      my: mobileY[layer]
    };
  }

  function adventureNode(type, layer, slot, count) {
    const base = Data.ADVENTURE.nodes[type];
    return Object.assign({}, base, {
      id: `node-${layer}-${slot}-${type}`,
      layer,
      slot,
      next: [],
      pos: nodePosition(layer, slot, count)
    });
  }

  // Slay-the-Spire-style node graph: layers of 2 -> 3 -> 2 -> 3 nodes, then
  // the boss. Each node links to only 1-2 nodes in the next layer, so the
  // route you pick decides which later nodes you can reach at all. Every
  // node has at least one outgoing and one incoming edge, so there are no
  // dead ends and the boss is always reachable.
  function generateAdventureMap(rng) {
    const random = typeof rng === 'function' ? rng : Math.random;
    const layerTypePools = [
      [['enemy', 'treasure'], ['enemy', 'enemy'], ['enemy', 'rest'], ['enemy', 'strong']],
      [['enemy', 'strong', 'treasure'], ['strong', 'rest', 'enemy'], ['enemy', 'treasure', 'strong']],
      [['strong', 'rest'], ['enemy', 'treasure'], ['rest', 'strong'], ['enemy', 'strong']],
      [['strong', 'enemy', 'rest'], ['enemy', 'strong', 'treasure'], ['rest', 'strong', 'enemy']]
    ];
    const layers = layerTypePools.map((pool, layer) => {
      const types = shuffle(pool[Math.floor(random() * pool.length)], random);
      return types.map((type, slot) => adventureNode(type, layer, slot, types.length));
    });
    layers.push([adventureNode('boss', 4, 0, 1)]);

    for (let layer = 0; layer < layers.length - 1; layer += 1) {
      const from = layers[layer];
      const to = layers[layer + 1];
      const addEdge = (parent, child) => {
        if (!parent.next.includes(child.id)) parent.next.push(child.id);
      };
      // Every child gets at least one parent (no orphan nodes), keeping
      // each parent at two outgoing edges or fewer.
      to.forEach((child) => {
        const open = from.filter((parent) => parent.next.length < 2);
        const pool = open.length ? open : from;
        addEdge(pool[Math.floor(random() * pool.length)], child);
      });
      // Every parent gets at least one child (no dead ends).
      from.forEach((parent) => {
        if (!parent.next.length) addEdge(parent, to[Math.floor(random() * to.length)]);
      });
      // A few extra edges create merging routes, capped at two per node.
      from.forEach((parent) => {
        if (parent.next.length < 2 && to.length > 1 && random() < 0.45) {
          addEdge(parent, to[Math.floor(random() * to.length)]);
        }
      });
    }
    return layers;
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
    makeChoices,
    attackComboForMiss,
    attackComboForTimeUp,
    clampRarity,
    rarityMultiplier,
    weaponAttack,
    calculateDamage,
    rollRarity,
    unlockedWeaponIds,
    draftCandidates,
    rewardChoices,
    forgeRankCost,
    standardRarity,
    scoreForBattle,
    stoneReward,
    generateAdventureMap,
    nodePosition,
    mapNodeById,
    reachableNodeIds,
    reachableFromNow,
    adventureStars,
    emptyAdventureItems
  };
});
