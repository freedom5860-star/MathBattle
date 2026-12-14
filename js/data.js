(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ComboData = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const APP_VERSION = '0.3.4';

  const DIFFICULTY_MULTIPLIER = Object.freeze({
    EASY: 1.0,
    NORMAL: 1.3,
    HARD: 2.0
  });

  const ENEMIES = Object.freeze([
    Object.freeze({
      id: 'slime',
      name: 'スライム',
      difficulty: 'EASY',
      difficultyLabel: 'かんたん',
      maxHp: 100,
      coins: 20,
      stonesMin: 1,
      stonesMax: 1,
      unlocks: 'goblin',
      description: 'ドットで かぞえながら たたかえるよ'
    }),
    Object.freeze({
      id: 'goblin',
      name: 'ゴブリン',
      difficulty: 'NORMAL',
      difficultyLabel: 'ふつう',
      maxHp: 200,
      coins: 35,
      stonesMin: 1,
      stonesMax: 2,
      unlocks: 'golem',
      description: 'すうじだけで ちょうせん！'
    }),
    Object.freeze({
      id: 'golem',
      name: 'ゴーレム',
      difficulty: 'HARD',
      difficultyLabel: 'むずかしい',
      maxHp: 350,
      coins: 50,
      stonesMin: 2,
      stonesMax: 2,
      unlocks: null,
      description: 'くりあがりの たしざんに ちょうせん！'
    })
  ]);

  const WEAPONS = Object.freeze([
    Object.freeze({
      id: 'flame_sword', name: 'フレイムソード', shortName: 'ほのおのけん', baseAttack: 10,
      icon: '🔥', unlockCost: 0, specialName: 'ほのおバースト',
      specialDescription: '5コンボごとに ついかダメージ'
    }),
    Object.freeze({
      id: 'thunder_hammer', name: 'サンダーハンマー', shortName: 'かみなりのハンマー', baseAttack: 8,
      icon: '⚡', unlockCost: 0, specialName: 'かみなりスマッシュ',
      specialDescription: '10コンボいじょうで ダメージ1.5ばい'
    }),
    Object.freeze({
      id: 'ice_lance', name: 'こおりのランス', shortName: 'こおりのやり', baseAttack: 9,
      icon: '❄️', unlockCost: 120, specialName: 'こおりのつらら',
      specialDescription: '3コンボごとに ついかダメージ'
    }),
    Object.freeze({
      id: 'star_staff', name: 'ほしのスタッフ', shortName: 'ほしのつえ', baseAttack: 7,
      icon: '⭐', unlockCost: 220, specialName: 'ほしのシャワー',
      specialDescription: 'コンボのかずだけ ほしが ふって ついかダメージ'
    })
  ]);

  // Rarity is shown as 1-5 stars. The multiplier is applied to the weapon's
  // base attack and to its special-effect bonus, so a star-up is visible in
  // both the displayed attack value and the damage numbers.
  const RARITY_MULTIPLIER = Object.freeze([1, 1.25, 1.55, 1.9, 2.3]);
  const RARITY_LABELS = Object.freeze(['ふつう', 'よい', 'すごい', 'きらきら', 'でんせつ']);
  // Forge rank improves the rarity odds of adventure draft candidates.
  const FORGE_RARITY_WEIGHTS = Object.freeze([
    Object.freeze([70, 25, 5, 0, 0]),
    Object.freeze([55, 35, 10, 0, 0]),
    Object.freeze([40, 40, 17, 3, 0]),
    Object.freeze([25, 42, 26, 6, 1]),
    Object.freeze([15, 38, 32, 12, 3])
  ]);
  // Index is the current forge rank (1-5); value is the stone cost to rank up.
  const FORGE_RANK_COSTS = Object.freeze([null, 2, 3, 5, 8]);

  // Stage 2 trial: forest adventure. Enemy HP is lower than free battle so a
  // normal fight lasts about 1-2 rounds and the boss about 2-3 rounds.
  const ADVENTURE = Object.freeze({
    areaId: 'forest',
    areaName: 'もりのぼうけん',
    stepsBeforeBoss: 4,
    nodes: Object.freeze({
      enemy: Object.freeze({
        type: 'enemy', label: 'てき', icon: '🟢', enemyId: 'slime',
        enemyName: 'スライム', maxHp: 60, coins: 15, stones: 0,
        description: 'スライム HP60'
      }),
      strong: Object.freeze({
        type: 'strong', label: 'つよい てき', icon: '👑', enemyId: 'slime',
        enemyName: 'つよい スライム', maxHp: 90, coins: 30, stones: 1,
        description: 'つよい スライム HP90'
      }),
      treasure: Object.freeze({
        type: 'treasure', label: 'たからばこ', icon: '🎁',
        coins: 10, stones: 1, description: 'そのばでつかえる ごほうび'
      }),
      rest: Object.freeze({
        type: 'rest', label: 'やすむ', icon: '🌙',
        description: 'ヒントのめがねと さいしょからコンボ2'
      }),
      boss: Object.freeze({
        type: 'boss', label: 'ボス', icon: '👹', enemyId: 'goblin',
        enemyName: 'ゴブリン', maxHp: 150, coins: 50, stones: 2,
        description: 'ボス ゴブリン HP150'
      })
    }),
  });

  const ADVENTURE_ITEMS = Object.freeze([
    Object.freeze({ id: 'hintGlasses', icon: '👓', name: 'ヒントのめがね', description: 'つぎのたたかいで まちがいのこたえが1つ うすくなる' }),
    Object.freeze({ id: 'startCombo', icon: '🔥', name: 'コンボスター', description: 'さいしょから コンボ2！' }),
    Object.freeze({ id: 'treasure', icon: '🎁', name: 'ごほうびばこ', description: 'コイン25こと きょうかせき1こ' })
  ]);

  const PROFILE_COLORS = Object.freeze([
    Object.freeze({ id: 'blue', label: 'あお', value: '#2f7de1' }),
    Object.freeze({ id: 'red', label: 'あか', value: '#e94f4f' }),
    Object.freeze({ id: 'green', label: 'みどり', value: '#35a852' }),
    Object.freeze({ id: 'purple', label: 'むらさき', value: '#8b5cf6' }),
    Object.freeze({ id: 'orange', label: 'オレンジ', value: '#f59e0b' }),
    Object.freeze({ id: 'pink', label: 'ピンク', value: '#ec4899' })
  ]);

  return {
    APP_VERSION,
    DIFFICULTY_MULTIPLIER,
    ENEMIES,
    WEAPONS,
    RARITY_MULTIPLIER,
    RARITY_LABELS,
    FORGE_RARITY_WEIGHTS,
    FORGE_RANK_COSTS,
    PROFILE_COLORS,
    ADVENTURE,
    ADVENTURE_ITEMS,
    enemyById(id) { return ENEMIES.find((enemy) => enemy.id === id) || ENEMIES[0]; },
    weaponById(id) { return WEAPONS.find((weapon) => weapon.id === id) || WEAPONS[0]; }
  };
});
