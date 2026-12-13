(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ComboData = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const APP_VERSION = '0.2.0';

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
      description: 'くり上がりの たしざんに ちょうせん！'
    })
  ]);

  const WEAPONS = Object.freeze([
    Object.freeze({
      id: 'flame_sword',
      name: 'フレイムソード',
      shortName: 'ほのおの剣',
      baseAttack: 10,
      specialName: 'ほのおバースト',
      specialDescription: '5コンボごとに ついかダメージ',
      specialDescriptionLv4: 'Lv4で ほのおバーストが さらに つよくなる'
    }),
    Object.freeze({
      id: 'thunder_hammer',
      name: 'サンダーハンマー',
      shortName: 'かみなりのハンマー',
      baseAttack: 8,
      specialName: 'かみなりスマッシュ',
      specialDescription: '10コンボ以上で ダメージ1.5倍',
      specialDescriptionLv4: 'Lv4で かみなりスマッシュが 1.7倍になる'
    })
  ]);

  // Stage 2 trial: forest adventure. Enemy HP is lower than free battle so a
  // normal fight lasts about 1-2 rounds and the boss about 2-3 rounds.
  const ADVENTURE = Object.freeze({
    areaId: 'forest',
    areaName: 'もりのぼうけん',
    stepsBeforeBoss: 4,
    nodes: Object.freeze({
      enemy: Object.freeze({
        type: 'enemy', label: 'てき', icon: '🟢', enemyId: 'slime',
        enemyName: 'スライム', maxHp: 60, coins: 15, stones: 0, exp: 10,
        description: 'スライム HP60'
      }),
      strong: Object.freeze({
        type: 'strong', label: 'つよい てき', icon: '👑', enemyId: 'slime',
        enemyName: 'つよいスライム', maxHp: 90, coins: 30, stones: 1, exp: 15,
        description: 'つよいスライム HP90・ごほうび多め'
      }),
      treasure: Object.freeze({
        type: 'treasure', label: 'たからばこ', icon: '🎁',
        coins: 25, stones: 1, description: 'コインと強化石がもらえる'
      }),
      rest: Object.freeze({
        type: 'rest', label: 'やすむ', icon: '🌙',
        description: '盾+1・つぎの戦い開始コンボ+2'
      }),
      boss: Object.freeze({
        type: 'boss', label: 'ボス', icon: '👹', enemyId: 'goblin',
        enemyName: 'ゴブリン', maxHp: 150, coins: 50, stones: 2, exp: 20,
        description: 'ボス ゴブリン HP150'
      })
    }),
    clearExp: 10,
    tenComboExp: 5,
    newBestExp: 5
  });

  const ADVENTURE_BUFFS = Object.freeze([
    Object.freeze({ id: 'attack', icon: '⚔️', name: 'こうげきアップ', description: 'こうげき力 +2（重ね取りOK）' }),
    Object.freeze({ id: 'startCombo', icon: '🔥', name: 'スタートコンボ', description: 'ラウンド開始コンボ +2（重ね取りOK）' }),
    Object.freeze({ id: 'shield', icon: '🛡️', name: 'まもりの盾', description: 'ミスを1回守って続けられる（重ね取りOK）' }),
    Object.freeze({ id: 'special', icon: '✨', name: '武器のとくしゅ強化', description: '装備武器の特殊効果が強くなる（重ね取りOK）' }),
    Object.freeze({ id: 'treasure', icon: '🎁', name: 'ごほうび宝箱', description: 'コイン25・強化石1を今もらう' })
  ]);

  const LEVEL_THRESHOLDS = Object.freeze([0, 30, 70, 120, 180]);
  // Index 0 is Lv1. Values are the total attack bonus granted by weapon level.
  const LEVEL_ATTACK_BONUS = Object.freeze([0, 1, 2, 2, 2]);
  const LEVEL_BENEFITS = Object.freeze([
    'はじめの すがた',
    'こうげき力 +1',
    'こうげき力 +2（合計）',
    'とくしゅ効果が パワーアップ',
    '武器が 光る すがたに へんしん'
  ]);

  // Index is the current enhancement stage; value is the next enhancement cost.
  const ENHANCEMENT_COSTS = Object.freeze([
    Object.freeze({ stones: 1, coins: 10, attackGain: 1 }),
    Object.freeze({ stones: 2, coins: 20, attackGain: 1 }),
    Object.freeze({ stones: 3, coins: 30, attackGain: 2 })
  ]);
  const ENHANCEMENT_ATTACK_BONUS = Object.freeze([0, 1, 2, 4]);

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
    LEVEL_THRESHOLDS,
    LEVEL_ATTACK_BONUS,
    LEVEL_BENEFITS,
    ENHANCEMENT_COSTS,
    ENHANCEMENT_ATTACK_BONUS,
    PROFILE_COLORS,
    ADVENTURE,
    ADVENTURE_BUFFS,
    enemyById(id) { return ENEMIES.find((enemy) => enemy.id === id) || ENEMIES[0]; },
    weaponById(id) { return WEAPONS.find((weapon) => weapon.id === id) || WEAPONS[0]; }
  };
});
