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

  function levelForExp(exp) {
    const safeExp = Math.max(0, Math.floor(Number(exp) || 0));
    let level = 1;
    Data.LEVEL_THRESHOLDS.forEach((threshold, index) => {
      if (safeExp >= threshold) level = index + 1;
    });
    return level;
  }

  function expProgress(exp) {
    const safeExp = Math.max(0, Math.floor(Number(exp) || 0));
    const level = levelForExp(safeExp);
    const currentThreshold = Data.LEVEL_THRESHOLDS[level - 1];
    const nextThreshold = level >= Data.LEVEL_THRESHOLDS.length
      ? null
      : Data.LEVEL_THRESHOLDS[level];
    if (nextThreshold === null) {
      return { level, exp: safeExp, currentThreshold, nextThreshold, remaining: 0, ratio: 1 };
    }
    return {
      level,
      exp: safeExp,
      currentThreshold,
      nextThreshold,
      remaining: nextThreshold - safeExp,
      ratio: clamp((safeExp - currentThreshold) / (nextThreshold - currentThreshold), 0, 1)
    };
  }

  function effectiveAttack(weapon, weaponState) {
    const state = weaponState || {};
    const level = levelForExp(state.exp || 0);
    const enhancement = clamp(Math.floor(state.enhancement || 0), 0, 3);
    return weapon.baseAttack +
      Data.LEVEL_ATTACK_BONUS[level - 1] +
      Data.ENHANCEMENT_ATTACK_BONUS[enhancement];
  }

  function calculateDamage(options) {
    const weapon = options.weapon;
    const weaponState = options.weaponState || {};
    const combo = Math.max(1, Math.floor(options.combo || 1));
    const difficulty = options.difficulty || 'EASY';
    const level = levelForExp(weaponState.exp || 0);
    const buffs = options.buffs || {};
    const attack = effectiveAttack(weapon, weaponState) + Math.max(0, Math.floor(buffs.attack || 0)) * 2;
    const specialStacks = Math.max(0, Math.floor(buffs.special || 0));
    let damage;

    if (weapon.id === 'flame_sword') {
      const burst = (level >= 4 ? 15 : 10) + specialStacks * 10;
      damage = combo * attack + Math.floor(combo / 5) * burst;
    } else if (weapon.id === 'thunder_hammer') {
      const multiplier = combo >= 10 ? (level >= 4 ? 1.7 : 1.5) + specialStacks * 0.2 : 1;
      damage = Math.ceil(combo * attack * multiplier);
    } else {
      damage = combo * attack;
    }

    const difficultyMultiplier = Data.DIFFICULTY_MULTIPLIER[difficulty] || 1;
    return Math.max(1, Math.floor(damage * difficultyMultiplier));
  }

  function calculateExpReward(options) {
    const breakdown = [{ label: 'バトルに さんか', exp: 5 }];
    if (options.victory) breakdown.push({ label: 'てきを たおした', exp: 15 });
    if (options.reachedTenCombo) breakdown.push({ label: '10コンボ たっせい', exp: 5 });
    if (options.newBestCombo) breakdown.push({ label: 'じこベスト こうしん', exp: 5 });
    return {
      total: breakdown.reduce((sum, item) => sum + item.exp, 0),
      breakdown
    };
  }

  function enhancementCost(currentEnhancement) {
    const stage = Math.floor(currentEnhancement || 0);
    if (stage < 0 || stage >= Data.ENHANCEMENT_COSTS.length) return null;
    return Data.ENHANCEMENT_COSTS[stage];
  }

  function canEnhance(profile, weaponId) {
    const state = profile && profile.weapons ? profile.weapons[weaponId] : null;
    if (!state) return false;
    const cost = enhancementCost(state.enhancement);
    return Boolean(cost && profile.coins >= cost.coins && profile.stones >= cost.stones);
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

  function adventureNode(type, step, slot) {
    const base = Data.ADVENTURE.nodes[type];
    return Object.assign({}, base, { id: `step-${step}-${slot}-${type}` });
  }

  // Four branching steps (two choices each) plus the boss: five steps total.
  // Curated pairs keep every route playable: at least two battles are always
  // available before the boss, and strong enemies are optional risk/reward.
  function generateAdventureMap(rng) {
    const random = typeof rng === 'function' ? rng : Math.random;
    const pairPools = [
      [['enemy', 'treasure'], ['enemy', 'enemy'], ['enemy', 'rest']],
      [['enemy', 'strong'], ['strong', 'rest'], ['enemy', 'treasure']],
      [['strong', 'treasure'], ['enemy', 'rest'], ['enemy', 'strong']],
      [['rest', 'strong'], ['enemy', 'treasure'], ['rest', 'enemy']]
    ];
    const map = pairPools.map((pool, step) => {
      const pair = pool[Math.floor(random() * pool.length)];
      const ordered = random() < 0.5 ? pair : [pair[1], pair[0]];
      return ordered.map((type, slot) => adventureNode(type, step, slot));
    });
    map.push([adventureNode('boss', 4, 0)]);
    return map;
  }

  function adventureBuffChoices(rng) {
    const random = typeof rng === 'function' ? rng : Math.random;
    return shuffle(Data.ADVENTURE_BUFFS.map((buff) => buff.id), random).slice(0, 3);
  }

  function adventureStars(misses) {
    const count = Math.max(0, Math.floor(misses || 0));
    if (count <= 1) return 3;
    if (count <= 4) return 2;
    return 1;
  }

  function emptyAdventureBuffs() {
    return { attack: 0, startCombo: 0, shield: 0, special: 0, treasure: 0, nextStartCombo: 0 };
  }

  return {
    clamp,
    generateQuestion,
    makeChoices,
    attackComboForMiss,
    attackComboForTimeUp,
    levelForExp,
    expProgress,
    effectiveAttack,
    calculateDamage,
    calculateExpReward,
    enhancementCost,
    canEnhance,
    scoreForBattle,
    stoneReward,
    generateAdventureMap,
    adventureBuffChoices,
    adventureStars,
    emptyAdventureBuffs
  };
});
