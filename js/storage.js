(function (root, factory) {
  const data = (typeof module !== 'undefined' && module.exports)
    ? require('./data.js')
    : root.ComboData;
  const api = factory(data);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ComboStorage = api;
})(typeof self !== 'undefined' ? self : this, function (Data) {
  'use strict';

  const STORAGE_KEY = 'comboForgeSaveV1';
  const SAVE_VERSION = 2;
  const MAX_PROFILES = 4;

  function safeNumber(value, fallback, min, max) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, Math.floor(number)));
  }

  function createId() {
    return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function defaultWeaponState() {
    return { exp: 0, enhancement: 0 };
  }

  function sanitizeWeaponState(value) {
    const source = value && typeof value === 'object' ? value : {};
    return {
      exp: safeNumber(source.exp, 0, 0, 999999),
      enhancement: safeNumber(source.enhancement, 0, 0, 3)
    };
  }

  const ADVENTURE_NODE_TYPES = ['enemy', 'strong', 'treasure', 'rest', 'boss'];
  const ADVENTURE_BUFF_IDS = ['attack', 'startCombo', 'shield', 'special', 'treasure'];

  function sanitizeAdventureNode(value, step, slot) {
    const source = value && typeof value === 'object' ? value : {};
    const type = ADVENTURE_NODE_TYPES.includes(source.type) ? source.type : (step >= 4 ? 'boss' : 'enemy');
    const base = Data.ADVENTURE.nodes[type];
    // Rebuild from current constants so old or tampered saves cannot invent
    // enemy stats; only the node type and identity survive sanitizing.
    return Object.assign({}, base, {
      id: typeof source.id === 'string' && source.id ? source.id.slice(0, 60) : `step-${step}-${slot}-${type}`
    });
  }

  function sanitizeAdventure(value) {
    if (!value || typeof value !== 'object') return null;
    if (value.areaId !== 'forest') return null;
    const rawMap = Array.isArray(value.map) ? value.map : [];
    const map = [];
    for (let step = 0; step < 4; step += 1) {
      const row = Array.isArray(rawMap[step]) ? rawMap[step] : [];
      map.push([0, 1].map((slot) => sanitizeAdventureNode(row[slot], step, slot)));
    }
    const bossRow = Array.isArray(rawMap[4]) ? rawMap[4] : [];
    map.push([sanitizeAdventureNode(bossRow[0] && bossRow[0].type === 'boss' ? bossRow[0] : { type: 'boss' }, 4, 0)]);

    const buffsSource = value.buffs && typeof value.buffs === 'object' ? value.buffs : {};
    const totalsSource = value.totals && typeof value.totals === 'object' ? value.totals : {};
    const history = Array.isArray(value.history)
      ? value.history.filter((id) => typeof id === 'string').map((id) => id.slice(0, 60)).slice(0, 5)
      : [];
    const stepIndex = safeNumber(value.stepIndex, history.length, 0, 4);
    const phase = ['map', 'buff', 'node'].includes(value.phase) ? value.phase : 'map';
    let pendingBuffChoices = Array.isArray(value.pendingBuffChoices)
      ? value.pendingBuffChoices.filter((id) => ADVENTURE_BUFF_IDS.includes(id)).slice(0, 3)
      : [];
    if (phase === 'buff' && pendingBuffChoices.length < 3) {
      // A corrupt pending choice must not soft-lock the adventure.
      pendingBuffChoices = ADVENTURE_BUFF_IDS.filter((id) => !pendingBuffChoices.includes(id))
        .slice(0, 3 - pendingBuffChoices.length).concat(pendingBuffChoices);
    }
    const last = value.lastNodeResult && typeof value.lastNodeResult === 'object' ? value.lastNodeResult : null;
    return {
      areaId: 'forest',
      weaponId: Data.WEAPONS.some((weapon) => weapon.id === value.weaponId) ? value.weaponId : 'flame_sword',
      map,
      stepIndex,
      history,
      phase,
      pendingBuffChoices,
      lastNodeResult: last ? {
        type: ADVENTURE_NODE_TYPES.includes(last.type) ? last.type : 'treasure',
        title: String(last.title || '').slice(0, 60),
        message: String(last.message || '').slice(0, 160)
      } : null,
      buffs: {
        attack: safeNumber(buffsSource.attack, 0, 0, 99),
        startCombo: safeNumber(buffsSource.startCombo, 0, 0, 99),
        shield: safeNumber(buffsSource.shield, 0, 0, 99),
        special: safeNumber(buffsSource.special, 0, 0, 99),
        treasure: safeNumber(buffsSource.treasure, 0, 0, 99),
        nextStartCombo: safeNumber(buffsSource.nextStartCombo, 0, 0, 99)
      },
      totals: {
        coins: safeNumber(totalsSource.coins, 0, 0, 999999),
        stones: safeNumber(totalsSource.stones, 0, 0, 999999),
        exp: safeNumber(totalsSource.exp, 0, 0, 999999),
        battles: safeNumber(totalsSource.battles, 0, 0, 999),
        wins: safeNumber(totalsSource.wins, 0, 0, 999)
      },
      misses: safeNumber(value.misses, 0, 0, 999999),
      correct: safeNumber(value.correct, 0, 0, 999999),
      maxCombo: safeNumber(value.maxCombo, 0, 0, 999999),
      reachedTenCombo: value.reachedTenCombo === true,
      startExp: safeNumber(value.startExp, 0, 0, 999999),
      bestComboBefore: safeNumber(value.bestComboBefore, 0, 0, 999999)
    };
  }

  function createProfile(name, colorId) {
    const color = Data.PROFILE_COLORS.some((item) => item.id === colorId) ? colorId : 'blue';
    return {
      id: createId(),
      name: String(name || 'ゆうしゃ').trim().slice(0, 8) || 'ゆうしゃ',
      color,
      coins: 0,
      stones: 0,
      equippedWeaponId: 'flame_sword',
      weapons: {
        flame_sword: defaultWeaponState(),
        thunder_hammer: defaultWeaponState()
      },
      unlocked: { slime: true, goblin: false, golem: false },
      records: {
        bestCombo: 0,
        bestScore: 0,
        totalBattles: 0,
        totalWins: 0,
        stageBest: { slime: 0, goblin: 0, golem: 0 },
        adventureClears: 0,
        adventureBestStars: 0
      },
      adventure: null,
      settings: { sound: true, animation: true }
    };
  }

  function sanitizeProfile(value) {
    if (!value || typeof value !== 'object') return null;
    const base = createProfile(value.name, value.color);
    const weapons = value.weapons && typeof value.weapons === 'object' ? value.weapons : {};
    const unlocked = value.unlocked && typeof value.unlocked === 'object' ? value.unlocked : {};
    const records = value.records && typeof value.records === 'object' ? value.records : {};
    const stageBest = records.stageBest && typeof records.stageBest === 'object' ? records.stageBest : {};
    const settings = value.settings && typeof value.settings === 'object' ? value.settings : {};

    return {
      id: typeof value.id === 'string' && value.id ? value.id : base.id,
      name: String(value.name || base.name).trim().slice(0, 8) || base.name,
      color: base.color,
      coins: safeNumber(value.coins, 0, 0, 999999),
      stones: safeNumber(value.stones, 0, 0, 999999),
      equippedWeaponId: Data.WEAPONS.some((weapon) => weapon.id === value.equippedWeaponId)
        ? value.equippedWeaponId
        : 'flame_sword',
      weapons: {
        flame_sword: sanitizeWeaponState(weapons.flame_sword),
        thunder_hammer: sanitizeWeaponState(weapons.thunder_hammer)
      },
      unlocked: {
        slime: true,
        goblin: unlocked.goblin === true,
        golem: unlocked.golem === true
      },
      records: {
        bestCombo: safeNumber(records.bestCombo, 0, 0, 999999),
        bestScore: safeNumber(records.bestScore, 0, 0, 999999999),
        totalBattles: safeNumber(records.totalBattles, 0, 0, 999999),
        totalWins: safeNumber(records.totalWins, 0, 0, 999999),
        stageBest: {
          slime: safeNumber(stageBest.slime, 0, 0, 999999999),
          goblin: safeNumber(stageBest.goblin, 0, 0, 999999999),
          golem: safeNumber(stageBest.golem, 0, 0, 999999999)
        },
        adventureClears: safeNumber(records.adventureClears, 0, 0, 999999),
        adventureBestStars: safeNumber(records.adventureBestStars, 0, 0, 3)
      },
      adventure: sanitizeAdventure(value.adventure),
      settings: {
        sound: settings.sound !== false,
        animation: settings.animation !== false
      }
    };
  }

  function defaultSave() {
    return { version: SAVE_VERSION, profiles: [], activeProfileId: null };
  }

  function sanitizeSave(value) {
    if (!value || typeof value !== 'object') return defaultSave();
    const rawProfiles = Array.isArray(value.profiles) ? value.profiles : [];
    const seen = new Set();
    const profiles = [];
    for (const raw of rawProfiles) {
      const profile = sanitizeProfile(raw);
      if (!profile || seen.has(profile.id)) continue;
      seen.add(profile.id);
      profiles.push(profile);
      if (profiles.length >= MAX_PROFILES) break;
    }
    const activeProfileId = profiles.some((profile) => profile.id === value.activeProfileId)
      ? value.activeProfileId
      : (profiles[0] ? profiles[0].id : null);
    return { version: SAVE_VERSION, profiles, activeProfileId };
  }

  function parseSave(text) {
    if (!text) return defaultSave();
    try {
      return sanitizeSave(JSON.parse(text));
    } catch (error) {
      return defaultSave();
    }
  }

  function load(storage) {
    try {
      return parseSave(storage.getItem(STORAGE_KEY));
    } catch (error) {
      return defaultSave();
    }
  }

  function save(storage, saveData) {
    const clean = sanitizeSave(saveData);
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(clean));
      return { ok: true, data: clean };
    } catch (error) {
      return { ok: false, data: clean, error };
    }
  }

  return {
    STORAGE_KEY,
    SAVE_VERSION,
    MAX_PROFILES,
    createProfile,
    sanitizeProfile,
    sanitizeAdventure,
    defaultSave,
    sanitizeSave,
    parseSave,
    load,
    save
  };
});
