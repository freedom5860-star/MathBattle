(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ComboData = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const APP_VERSION = '0.7.2';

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
      description: 'くりあがりと くりさがりに ちょうせん！'
    })
  ]);

  // Area-limited materials: one drops for certain from each area boss,
  // so the remaining count to a limited weapon is always predictable.
  const MATERIALS = Object.freeze([
    Object.freeze({ id: 'forest_gem', areaId: 'forest', name: 'もりのほうせき', icon: '🌿' }),
    Object.freeze({ id: 'crystal_shard', areaId: 'cave', name: 'すいしょうのかけら', icon: '🔮' }),
    Object.freeze({ id: 'lava_crystal', areaId: 'volcano', name: 'ようがんのけっしょう', icon: '🌋' })
  ]);

  // pose: melee / gun / throw / bow-staff. family: combo (stronger the
  // longer the combo), stable (good even with a short combo), miss
  // (forgiving when a mistake ends the round).
  const WEAPONS = Object.freeze([
    Object.freeze({
      id: 'flame_sword', name: 'フレイムソード', shortName: 'ほのおのけん', baseAttack: 10,
      icon: '🔥', unlockCost: 0, pose: 'melee', family: 'combo', specialName: 'ほのおバースト',
      specialDescription: '5コンボごとに ついかダメージ'
    }),
    Object.freeze({
      id: 'thunder_hammer', name: 'サンダーハンマー', shortName: 'かみなりのハンマー', baseAttack: 8,
      icon: '⚡', unlockCost: 0, pose: 'melee', family: 'combo', specialName: 'かみなりスマッシュ',
      specialDescription: '10コンボいじょうで ダメージ1.5ばい'
    }),
    Object.freeze({
      id: 'bubble_gun', name: 'バブルガン', shortName: 'シャボンだまのじゅう', baseAttack: 7,
      icon: '🫧', unlockCost: 150, pose: 'gun', family: 'stable', specialName: 'あわあわショット',
      specialDescription: 'コンボがすくなくても あわが たすけてくれる'
    }),
    Object.freeze({
      id: 'ice_lance', name: 'こおりのランス', shortName: 'こおりのやり', baseAttack: 9,
      icon: '❄️', unlockCost: 200, pose: 'melee', family: 'stable', specialName: 'こおりのつらら',
      specialDescription: '3コンボごとに ついかダメージ'
    }),
    Object.freeze({
      id: 'candy_hammer', name: 'キャンディハンマー', shortName: 'あめのハンマー', baseAttack: 8,
      icon: '🍭', unlockCost: 250, pose: 'melee', family: 'miss', specialName: 'あまい ごほうび',
      specialDescription: 'まちがえても あまい かおりで ついかダメージ'
    }),
    Object.freeze({
      id: 'laser_blaster', name: 'レーザーブラスター', shortName: 'ひかりのじゅう', baseAttack: 8,
      icon: '🔫', unlockCost: 350, pose: 'gun', family: 'combo', specialName: 'ひかりのれんしゃ',
      specialDescription: 'コンボがのびるほど ひかりのたまが ふえる'
    }),
    Object.freeze({
      id: 'star_staff', name: 'ほしのスタッフ', shortName: 'ほしのつえ', baseAttack: 7,
      icon: '⭐', unlockCost: 400, pose: 'bow', family: 'miss', specialName: 'ほしのシャワー',
      specialDescription: 'コンボのかずだけ ほしが ふって ついかダメージ'
    }),
    Object.freeze({
      id: 'star_bomb', name: 'ほしボム', shortName: 'ほしのばくだん', baseAttack: 9,
      icon: '💣', unlockCost: 500, pose: 'throw', family: 'stable', specialName: 'ほしの だいばくはつ',
      specialDescription: 'コンボがすくなくても おおきな ばくはつ'
    }),
    Object.freeze({
      id: 'thunder_bow', name: 'かみなりのゆみ', shortName: 'かみなりのゆみ', baseAttack: 8,
      icon: '🏹', unlockCost: 650, pose: 'bow', family: 'combo', specialName: 'いかずちのや',
      specialDescription: '4コンボごとに かみなりのやが ついかダメージ'
    }),
    Object.freeze({
      id: 'dragon_claw', name: 'ドラゴンのつめ', shortName: 'ドラゴンのつめ', baseAttack: 10,
      icon: '🐉', unlockCost: 100, materialId: 'forest_gem', materialCost: 3,
      pose: 'melee', family: 'miss', specialName: 'ドラゴンのいかり',
      specialDescription: 'まちがえたときほど つめが するどくなる'
    }),
    Object.freeze({
      id: 'crystal_bomb', name: 'すいしょうボム', shortName: 'すいしょうのばくだん', baseAttack: 9,
      icon: '🔮', unlockCost: 200, materialId: 'crystal_shard', materialCost: 3,
      pose: 'throw', family: 'miss', specialName: 'すいしょうのきらめき',
      specialDescription: '3コンボごとに ついかダメージ、まちがえても きらめく'
    }),
    Object.freeze({
      id: 'magma_launcher', name: 'マグマランチャー', shortName: 'ようがんのほう', baseAttack: 11,
      icon: '🌋', unlockCost: 300, materialId: 'lava_crystal', materialCost: 3,
      pose: 'gun', family: 'stable', specialName: 'マグマショット',
      specialDescription: 'いつでも おもい ようがんの いちげき'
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

  // Stone exchange shop, shown once the forge rank is maxed (5) so
  // surplus stones from repeated adventures still have a use.
  // 1 stone = 10 coins; 10 stones = 1 area material (a boss clear
  // also grants 1 material, so the exchange is a slower shortcut).
  const STONE_EXCHANGE_RATES = Object.freeze({
    coinsPerStone: 10,
    stonesPerMaterial: 10
  });

  // Adventure areas. Enemy HP is lower than free battle so a normal fight
  // lasts about 1-2 rounds and the boss about 2-3 rounds at the 20-second
  // round limit. Rewards grow with each area; all numbers are provisional
  // and will be tuned after playtesting.
  // Each area has two normal-enemy species that mix on the map, a strong
  // enemy, and a boss, all distinguishable by sight.
  function areaEnemy(artId, name, difficulty, maxHp, coins, stones, icon, unlocks) {
    return Object.freeze({
      artId, enemyId: artId, name, difficulty, maxHp, coins, stones, icon,
      unlocks: unlocks || null
    });
  }

  const AREAS = Object.freeze([
    Object.freeze({
      id: 'forest',
      name: 'もりのぼうけん',
      shortName: 'もり',
      icon: '🌲',
      theme: 'forest',
      operation: 'add',
      operationLabel: '➕ たしざん',
      rarityCap: 3,
      bossName: 'ゴブリン',
      landmark: '🏰',
      bossScene: 'castle',
      description: 'ボスのゴブリンをめざそう！',
      unlockText: null,
      restTitle: 'きのしたで ひとやすみ',
      scenes: Object.freeze(['river', 'bigTree', 'flowers', 'hill', 'pond', 'rocks', 'meadow', 'stump']),
      enemies: Object.freeze([
        areaEnemy('slime', 'スライム', 'EASY', 60, 15, 0, '🟢'),
        areaEnemy('mushroom', 'キノコ', 'EASY', 60, 15, 0, '🍄')
      ]),
      strong: areaEnemy('strong_slime', 'つよい スライム', 'EASY', 90, 30, 1, '👑'),
      boss: areaEnemy('goblin', 'ゴブリン', 'NORMAL', 150, 50, 2, '👹', 'goblin'),
      treasure: Object.freeze({ coins: 10, stones: 1 })
    }),
    Object.freeze({
      id: 'cave',
      name: 'どうくつのぼうけん',
      shortName: 'どうくつ',
      icon: '🦇',
      theme: 'cave',
      operation: 'sub',
      operationLabel: '➖ ひきざん',
      rarityCap: 4,
      bossName: 'ゴーレム',
      landmark: '💎',
      bossScene: 'crystalGate',
      description: 'ボスのゴーレムをめざそう！',
      unlockText: 'もりのぼうけんを クリアすると あえるよ',
      restTitle: 'いわのしたで ひとやすみ',
      scenes: Object.freeze(['crystal', 'stalactite', 'undergroundRiver', 'caveMushroom', 'bones', 'torch', 'gem', 'darkHole']),
      enemies: Object.freeze([
        areaEnemy('goblin', 'ゴブリン', 'NORMAL', 110, 25, 0, '👹'),
        areaEnemy('bat', 'コウモリ', 'NORMAL', 95, 25, 1, '🦇')
      ]),
      strong: areaEnemy('armored_goblin', 'よろいゴブリン', 'NORMAL', 160, 50, 2, '🛡️'),
      boss: areaEnemy('golem', 'ゴーレム', 'HARD', 260, 90, 3, '🗿', 'golem'),
      treasure: Object.freeze({ coins: 20, stones: 2 })
    }),
    Object.freeze({
      id: 'volcano',
      name: 'かざんのぼうけん',
      shortName: 'かざん',
      icon: '🌋',
      theme: 'volcano',
      operation: 'mixed',
      operationLabel: '➕➖ たしざん＋ひきざん',
      rarityCap: 5,
      bossName: 'かざんゴーレム',
      landmark: '🌋',
      bossScene: 'volcanoPeak',
      description: 'ボスのかざんゴーレムをめざそう！',
      unlockText: 'どうくつのぼうけんを クリアすると あえるよ',
      restTitle: 'すずしい いわかけで ひとやすみ',
      scenes: Object.freeze(['lavaRiver', 'obsidian', 'ash', 'emberRock', 'basalt', 'smoke', 'magmaPool', 'fireFlower']),
      enemies: Object.freeze([
        areaEnemy('golem', 'ゴーレム', 'HARD', 170, 40, 1, '🗿'),
        areaEnemy('lava_slime', 'ようがんスライム', 'HARD', 150, 40, 1, '🔥')
      ]),
      strong: areaEnemy('magma_golem', 'マグマゴーレム', 'HARD', 240, 75, 3, '🌋'),
      boss: areaEnemy('volcano_golem', 'かざんゴーレム', 'HARD', 380, 130, 5, '🌋'),
      treasure: Object.freeze({ coins: 30, stones: 2 })
    })
  ]);

  function areaById(id) {
    return AREAS.find((area) => area.id === id) || AREAS[0];
  }

  // Fields for one map node in an area. Battle nodes carry the exact
  // monster (art, name, difficulty, HP, reward) so the map icon and the
  // battle screen always agree. enemyIndex picks the normal-enemy species.
  function areaNodeTemplate(area, type, enemyIndex) {
    const labels = { enemy: 'てき', strong: 'つよい てき', treasure: 'たからばこ', rest: 'やすむ', boss: 'ボス' };
    if (type === 'treasure') {
      return {
        type, label: labels[type], icon: '🎁',
        coins: area.treasure.coins, stones: area.treasure.stones,
        description: 'そのばでつかえる ごほうび'
      };
    }
    if (type === 'rest') {
      return {
        type, label: labels[type], icon: '🌙',
        description: 'ヒントのめがねと さいしょからコンボ2'
      };
    }
    const monster = type === 'strong' ? area.strong
      : type === 'boss' ? area.boss
      : area.enemies[Math.abs(Math.floor(enemyIndex) || 0) % area.enemies.length];
    return {
      type,
      label: labels[type],
      icon: monster.icon,
      enemyId: monster.enemyId,
      artId: monster.artId,
      enemyName: monster.name,
      difficulty: monster.difficulty,
      maxHp: monster.maxHp,
      coins: monster.coins,
      stones: monster.stones,
      unlocks: monster.unlocks,
      description: `${type === 'boss' ? 'ボス ' : ''}${monster.name} HP${monster.maxHp}`
    };
  }

  // Backwards-compatible forest adventure definition.
  const ADVENTURE = Object.freeze({
    areaId: 'forest',
    areaName: 'もりのぼうけん',
    stepsBeforeBoss: 4,
    nodes: Object.freeze({
      enemy: Object.freeze(areaNodeTemplate(AREAS[0], 'enemy', 0)),
      strong: Object.freeze(areaNodeTemplate(AREAS[0], 'strong')),
      treasure: Object.freeze(areaNodeTemplate(AREAS[0], 'treasure')),
      rest: Object.freeze(areaNodeTemplate(AREAS[0], 'rest')),
      boss: Object.freeze(areaNodeTemplate(AREAS[0], 'boss'))
    })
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
    MATERIALS,
    RARITY_MULTIPLIER,
    RARITY_LABELS,
    FORGE_RARITY_WEIGHTS,
    FORGE_RANK_COSTS,
    STONE_EXCHANGE_RATES,
    PROFILE_COLORS,
    AREAS,
    ADVENTURE,
    ADVENTURE_ITEMS,
    areaById,
    areaNodeTemplate,
    enemyById(id) { return ENEMIES.find((enemy) => enemy.id === id) || ENEMIES[0]; },
    weaponById(id) { return WEAPONS.find((weapon) => weapon.id === id) || WEAPONS[0]; },
    materialById(id) { return MATERIALS.find((material) => material.id === id) || null; },
    materialForArea(areaId) { return MATERIALS.find((material) => material.areaId === areaId) || null; }
  };
});
