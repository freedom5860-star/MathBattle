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
  const SAVE_VERSION = 1;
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
        stageBest: { slime: 0, goblin: 0, golem: 0 }
      },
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
        }
      },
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
    defaultSave,
    sanitizeSave,
    parseSave,
    load,
    save
  };
});
