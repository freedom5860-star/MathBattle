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
  const SAVE_VERSION = 6;
  const MAX_PROFILES = 4;
  const LEGACY_LEVEL_THRESHOLDS = [0, 30, 70, 120, 180];

  function safeNumber(value, fallback, min, max) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, Math.floor(number)));
  }

  function createId() {
    return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function defaultCollectionEntry() {
    return { used: 0, bestRarity: 0, clears: 0, rarities: [false, false, false, false, false] };
  }

  function sanitizeCollectionEntry(value) {
    const source = value && typeof value === 'object' ? value : {};
    const bestRarity = safeNumber(source.bestRarity, 0, 0, 5);
    const rawRarities = Array.isArray(source.rarities) ? source.rarities : null;
    // Older saves only recorded the best rarity; reaching it implies the
    // lower slots were obtained on the way, so fill those in.
    const rarities = [0, 1, 2, 3, 4].map((index) =>
      rawRarities ? rawRarities[index] === true : index < bestRarity);
    if (bestRarity > 0) rarities[bestRarity - 1] = true;
    return {
      used: safeNumber(source.used, 0, 0, 999999),
      bestRarity,
      clears: safeNumber(source.clears, 0, 0, 999999),
      rarities
    };
  }

  function legacyLevel(exp) {
    let level = 1;
    LEGACY_LEVEL_THRESHOLDS.forEach((threshold, index) => {
      if (exp >= threshold) level = index + 1;
    });
    return level;
  }

  const ADVENTURE_NODE_TYPES = ['enemy', 'strong', 'treasure', 'rest', 'boss'];
  const ADVENTURE_NODE_SCENES = Data.AREAS.flatMap((area) => [...area.scenes, area.bossScene]);
  const ITEM_IDS = Data.ADVENTURE_ITEMS.map((item) => item.id);

  function sanitizeAdventureNode(value, layer, slot, count, area) {
    const source = value && typeof value === 'object' ? value : {};
    const type = ADVENTURE_NODE_TYPES.includes(source.type) ? source.type : (layer >= 4 ? 'boss' : 'enemy');
    // Keep the saved monster species when it belongs to this area and
    // node type; stats always come from the area template so corrupt
    // saves cannot invent HP or rewards.
    let enemyIndex = 0;
    if (type === 'enemy' && typeof source.artId === 'string') {
      const found = area.enemies.findIndex((monster) => monster.artId === source.artId);
      if (found >= 0) enemyIndex = found;
    }
    const base = Data.areaNodeTemplate(area, type, enemyIndex);
    const pos = source.pos && typeof source.pos === 'object' ? source.pos : {};
    const fallbackPos = { x: 50, y: 50, mx: 50, my: 50 };
    return Object.assign({}, base, {
      id: typeof source.id === 'string' && source.id ? source.id.slice(0, 60) : `node-${layer}-${slot}-${type}`,
      layer,
      slot,
      scene: ADVENTURE_NODE_SCENES.includes(source.scene)
        ? source.scene
        : (type === 'boss' ? area.bossScene : area.scenes[(layer * 3 + slot) % area.scenes.length]),
      next: Array.isArray(source.next)
        ? source.next.filter((id) => typeof id === 'string').map((id) => id.slice(0, 60)).slice(0, 3)
        : [],
      pos: {
        x: safeNumber(pos.x, fallbackPos.x, 0, 100),
        y: safeNumber(pos.y, fallbackPos.y, 0, 100),
        mx: safeNumber(pos.mx, fallbackPos.mx, 0, 100),
        my: safeNumber(pos.my, fallbackPos.my, 0, 100)
      }
    });
  }

  // Positions are recomputed from layer/slot so corrupt or legacy maps
  // still render on the terrain.
  function layoutAdventureMap(map) {
    const desktopX = [11, 29, 47, 65, 88];
    const mobileY = [9, 28, 47, 66, 89];
    map.forEach((layerNodes, layer) => {
      const count = layerNodes.length;
      const spread = count === 1 ? [50] : count === 2 ? [27, 73] : [20, 50, 80];
      layerNodes.forEach((node, slot) => {
        node.layer = layer;
        node.slot = slot;
        node.pos = { x: desktopX[layer], y: spread[slot], mx: spread[slot], my: mobileY[layer] };
      });
    });
    return map;
  }

  // Repair edges so every node can reach the boss and nothing is stranded.
  // Legacy (<=0.3.0) maps were rows of two choices with no edges; they get
  // a restricted graph, with the already-walked history kept connected.
  // Edges only join neighbouring slots and never cross each other.
  function repairAdventureEdges(map, history) {
    const slotPosition = (slot, count) => (slot + 0.5) / count;
    const isNeighbour = (parent, parentCount, child, childCount) =>
      Math.abs(slotPosition(parent, parentCount) - slotPosition(child, childCount)) <= 0.34;
    for (let layer = 0; layer < map.length - 1; layer += 1) {
      const from = map[layer];
      const to = map[layer + 1];
      const toIds = new Set(to.map((node) => node.id));
      const kept = from.map((node) => [...new Set(node.next.filter((id) => toIds.has(id)))]);
      from.forEach((node) => { node.next = []; });
      const crossesExisting = (parentSlot, childSlot) => from.some((parent, slot) =>
        parent.next.some((id) => {
          const otherChild = to.findIndex((node) => node.id === id);
          return (slot - parentSlot) * (otherChild - childSlot) < 0;
        }));
      const addEdge = (parent, child, force) => {
        if (parent.next.includes(child.id) || parent.next.length >= 2) return false;
        if (!force && crossesExisting(parent.slot, child.slot)) return false;
        parent.next.push(child.id);
        return true;
      };
      // Keep the walked route connected first.
      const walkedFrom = from.find((node) => history.includes(node.id));
      const walkedTo = to.find((node) => history.includes(node.id));
      if (walkedFrom && walkedTo) addEdge(walkedFrom, walkedTo, true);
      // Keep previously saved neighbouring edges where they do not cross.
      from.forEach((parent, slot) => {
        kept[slot].forEach((id) => {
          const child = to.find((node) => node.id === id);
          if (child && isNeighbour(slot, from.length, child.slot, to.length)) addEdge(parent, child);
        });
      });
      // No dead ends: every parent leads somewhere neighbouring.
      from.forEach((parent, slot) => {
        if (parent.next.length) return;
        const candidates = to
          .filter((child) => isNeighbour(slot, from.length, child.slot, to.length))
          .sort((a, b) => Math.abs(a.slot - slot) - Math.abs(b.slot - slot));
        for (const child of candidates) if (addEdge(parent, child)) break;
        if (!parent.next.length) addEdge(parent, to[Math.min(slot, to.length - 1)], true);
      });
      // No orphans: every next-layer node needs an incoming edge.
      to.forEach((child) => {
        if (from.some((parent) => parent.next.includes(child.id))) return;
        const candidates = from
          .filter((parent) => parent.next.length < 2
            && isNeighbour(parent.slot, from.length, child.slot, to.length))
          .sort((a, b) => Math.abs(a.slot - child.slot) - Math.abs(b.slot - child.slot));
        for (const parent of candidates) if (addEdge(parent, child)) break;
        if (!from.some((parent) => parent.next.includes(child.id))) {
          const parent = from.find((item) => item.next.length < 2) || from[0];
          if (parent.next.length >= 2) parent.next.pop();
          addEdge(parent, child, true);
        }
      });
    }
    map[map.length - 1].forEach((node) => { node.next = []; });
    return map;
  }

  function sanitizeWeaponInstance(value, fallbackId) {
    const source = value && typeof value === 'object' ? value : {};
    const weaponId = Data.WEAPONS.some((weapon) => weapon.id === source.weaponId)
      ? source.weaponId
      : (fallbackId || 'flame_sword');
    return { weaponId, rarity: safeNumber(source.rarity, 1, 1, 5) };
  }

  function sanitizeChoice(value, currentWeapon) {
    if (!value || typeof value !== 'object') return null;
    if (value.kind === 'newWeapon') {
      const instance = sanitizeWeaponInstance(value, 'thunder_hammer');
      return { kind: 'newWeapon', weaponId: instance.weaponId, rarity: instance.rarity };
    }
    if (value.kind === 'rarityUp') {
      return { kind: 'rarityUp', rarity: safeNumber(value.rarity, Math.min(5, currentWeapon.rarity + 1), 1, 5) };
    }
    if (value.kind === 'capReward') {
      return {
        kind: 'capReward',
        coins: safeNumber(value.coins, 30, 0, 9999),
        stones: safeNumber(value.stones, 1, 0, 99),
        rarity: safeNumber(value.rarity, currentWeapon.rarity, 1, 5)
      };
    }
    if (value.kind === 'item') {
      return { kind: 'item', itemId: ITEM_IDS.includes(value.itemId) ? value.itemId : 'hintGlasses' };
    }
    return null;
  }

  function isUnusedInCollection(collection, weaponId) {
    const entry = collection && typeof collection === 'object' ? collection[weaponId] : null;
    return !entry || safeNumber(entry.used, 0, 0, 999999) === 0;
  }

  function defaultRewardChoices(currentWeapon, areaCap, collection) {
    const cap = areaCap || 5;
    const other = Data.WEAPONS.find((weapon) => weapon.id !== currentWeapon.weaponId) || Data.WEAPONS[0];
    return [
      {
        kind: 'newWeapon',
        weaponId: other.id,
        // Never-used weapons start at rarity 1 instead of inheriting.
        rarity: isUnusedInCollection(collection, other.id)
          ? 1
          : Math.min(cap, currentWeapon.rarity)
      },
      currentWeapon.rarity >= cap
        ? { kind: 'capReward', coins: 30, stones: 1, rarity: cap }
        : { kind: 'rarityUp', rarity: Math.min(cap, currentWeapon.rarity + 1) },
      { kind: 'item', itemId: 'hintGlasses' }
    ];
  }

  function collectionRarityCap(collection, weaponId) {
    const entry = collection && typeof collection === 'object' ? collection[weaponId] : null;
    const best = entry ? safeNumber(entry.bestRarity, 0, 0, 5) : 0;
    return Math.min(5, Math.max(2, best + 1));
  }

  function sanitizeAdventure(value, collection) {
    if (!value || typeof value !== 'object') return null;
    if (!Data.AREAS.some((area) => area.id === value.areaId)) return null;
    const area = Data.areaById(value.areaId);
    const rawMap = Array.isArray(value.map) ? value.map : [];
    // New maps are layers of 2-3-2-3 nodes plus the boss; legacy maps were
    // four rows of two. Keep whichever shape was saved (1-3 nodes a layer)
    // and repair the edges into a graph either way.
    const map = [];
    for (let layer = 0; layer < 4; layer += 1) {
      const row = Array.isArray(rawMap[layer]) ? rawMap[layer].slice(0, 3) : [];
      const count = Math.max(2, row.length);
      map.push(Array.from({ length: count }, (_, slot) =>
        sanitizeAdventureNode(row[slot], layer, slot, count, area)));
    }
    const bossRow = Array.isArray(rawMap[4]) ? rawMap[4] : [];
    map.push([sanitizeAdventureNode(bossRow[0] && bossRow[0].type === 'boss' ? bossRow[0] : { type: 'boss' }, 4, 0, 1, area)]);
    // Node ids must be unique for edges/history to make sense.
    const seenIds = new Set();
    map.flat().forEach((node) => {
      if (seenIds.has(node.id)) node.id = `node-${node.layer}-${node.slot}-${node.type}`;
      seenIds.add(node.id);
    });
    layoutAdventureMap(map);

    // Legacy (<=0.2.0) adventures stored weaponId + temporary buffs. Convert
    // them so an in-progress adventure survives the redesign: attack/special
    // stacks become rarity, shield/barrier becomes hint glasses.
    const legacyBuffs = value.buffs && typeof value.buffs === 'object' ? value.buffs : null;
    let weapon;
    if (value.weapon && typeof value.weapon === 'object') {
      weapon = sanitizeWeaponInstance(value.weapon, value.weaponId);
    } else {
      const bonus = legacyBuffs
        ? Math.floor((safeNumber(legacyBuffs.attack, 0, 0, 99) + safeNumber(legacyBuffs.special, 0, 0, 99)) / 2)
        : 0;
      weapon = sanitizeWeaponInstance({ weaponId: value.weaponId, rarity: 1 + bonus }, 'flame_sword');
    }
    // Balance A: an in-progress adventure from before 0.7.0 may hold a
    // rarity above its area cap; clamp it on load.
    const areaCap = Math.min(5, Math.max(1, Math.floor(Number(area.rarityCap) || 5)));
    weapon.rarity = Math.min(weapon.rarity, areaCap);
    const itemsSource = value.items && typeof value.items === 'object' ? value.items : {};
    const items = {
      // Barrier was replaced by hint glasses in 0.3.1; convert old counts.
      hintGlasses: safeNumber(
        itemsSource.hintGlasses,
        safeNumber(itemsSource.barrier, legacyBuffs ? safeNumber(legacyBuffs.shield, 0, 0, 99) : 0, 0, 99),
        0, 99),
      startCombo: safeNumber(itemsSource.startCombo, legacyBuffs ? safeNumber(legacyBuffs.startCombo, 0, 0, 99) : 0, 0, 99),
      nextStartCombo: safeNumber(itemsSource.nextStartCombo, legacyBuffs ? safeNumber(legacyBuffs.nextStartCombo, 0, 0, 99) : 0, 0, 99)
    };

    const totalsSource = value.totals && typeof value.totals === 'object' ? value.totals : {};
    const history = Array.isArray(value.history)
      ? value.history.filter((id) => typeof id === 'string').map((id) => id.slice(0, 60)).slice(0, 5)
      : [];
    repairAdventureEdges(map, history);
    const nodeIds = new Set(map.flat().map((node) => node.id));
    const cleanHistory = history.filter((id) => nodeIds.has(id));
    const currentNode = map.flat().find((node) => node.id === value.currentNodeId)
      || map.flat().find((node) => node.id === cleanHistory[cleanHistory.length - 1])
      || null;
    const currentNodeId = currentNode ? currentNode.id : null;
    const stepIndex = currentNode ? Math.min(4, currentNode.layer + 1) : 0;
    let phase = ['draft', 'map', 'reward', 'node'].includes(value.phase) ? value.phase : 'map';
    if (value.phase === 'buff') phase = 'reward';

    let draftCandidates = Array.isArray(value.draftCandidates)
      ? value.draftCandidates.map((item) => sanitizeWeaponInstance(item)).slice(0, 3)
      : [];
    // Draft candidates never repeat a weapon type.
    draftCandidates = draftCandidates.filter((item, index) =>
      draftCandidates.findIndex((other) => other.weaponId === item.weaponId) === index);
    // Candidates saved before the collection cap existed are capped too.
    // Never-used weapons always appear at rarity 1.
    draftCandidates.forEach((item) => {
      item.rarity = isUnusedInCollection(collection, item.weaponId)
        ? 1
        : Math.min(item.rarity, collectionRarityCap(collection, item.weaponId), areaCap);
    });
    if (phase === 'draft' && !draftCandidates.length) {
      draftCandidates = [
        { weaponId: 'flame_sword', rarity: 1 },
        { weaponId: 'thunder_hammer', rarity: 1 }
      ];
    }
    let pendingChoices = Array.isArray(value.pendingChoices)
      ? value.pendingChoices.map((choice) => sanitizeChoice(choice, weapon)).filter(Boolean).slice(0, 3)
      : [];
    pendingChoices.forEach((choice) => {
      // Balance B: a switch candidate inherits the current rarity, so it
      // is only bounded by the area cap, not the collection cap. A
      // never-used weapon instead starts at rarity 1.
      if (choice.kind === 'newWeapon') {
        choice.rarity = isUnusedInCollection(collection, choice.weaponId)
          ? 1
          : Math.min(choice.rarity, areaCap);
      }
      if (choice.kind === 'rarityUp') choice.rarity = Math.min(choice.rarity, areaCap);
    });
    // A saved rarity-up at the area cap becomes the alternative reward.
    pendingChoices = pendingChoices.map((choice) => (
      choice.kind === 'rarityUp' && weapon.rarity >= areaCap
        ? { kind: 'capReward', coins: 30, stones: 1, rarity: areaCap }
        : choice
    ));
    if (phase === 'reward' && pendingChoices.length < 3) {
      pendingChoices = defaultRewardChoices(weapon, areaCap, collection);
    }
    const usedWeaponIds = Array.isArray(value.usedWeaponIds)
      ? value.usedWeaponIds.filter((id) => Data.WEAPONS.some((weaponItem) => weaponItem.id === id)).slice(0, 20)
      : [weapon.weaponId];
    const last = value.lastNodeResult && typeof value.lastNodeResult === 'object' ? value.lastNodeResult : null;
    return {
      areaId: area.id,
      weapon,
      usedWeaponIds,
      map,
      stepIndex,
      history: cleanHistory,
      currentNodeId,
      phase,
      draftCandidates,
      pendingChoices,
      lastNodeResult: last ? {
        type: ADVENTURE_NODE_TYPES.includes(last.type) ? last.type : 'treasure',
        title: String(last.title || '').slice(0, 60),
        message: String(last.message || '').slice(0, 200)
      } : null,
      items,
      totals: {
        coins: safeNumber(totalsSource.coins, 0, 0, 999999),
        stones: safeNumber(totalsSource.stones, 0, 0, 999999),
        battles: safeNumber(totalsSource.battles, 0, 0, 999),
        wins: safeNumber(totalsSource.wins, 0, 0, 999)
      },
      misses: safeNumber(value.misses, 0, 0, 999999),
      correct: safeNumber(value.correct, 0, 0, 999999),
      maxCombo: safeNumber(value.maxCombo, 0, 0, 999999),
      reachedTenCombo: value.reachedTenCombo === true,
      bestComboBefore: safeNumber(value.bestComboBefore, 0, 0, 999999)
    };
  }

  function createProfile(colorId) {
    const color = Data.PROFILE_COLORS.some((item) => item.id === colorId) ? colorId : 'blue';
    const collection = {};
    const unlockedWeapons = {};
    Data.WEAPONS.forEach((weapon) => {
      collection[weapon.id] = defaultCollectionEntry();
      unlockedWeapons[weapon.id] = weapon.unlockCost === 0;
    });
    const materials = {};
    Data.MATERIALS.forEach((material) => { materials[material.id] = 0; });
    return {
      id: createId(),
      color,
      coins: 0,
      stones: 0,
      materials,
      equippedWeaponId: 'flame_sword',
      unlockedWeapons,
      collection,
      forgeRank: 1,
      selectedAreaId: 'forest',
      unlocked: { slime: true, goblin: false, golem: false },
      records: {
        bestCombo: 0,
        bestScore: 0,
        totalBattles: 0,
        totalWins: 0,
        stageBest: { slime: 0, goblin: 0, golem: 0 },
        adventureClears: 0,
        adventureBestStars: 0,
        areas: {
          forest: { clears: 0, bestStars: 0 },
          cave: { clears: 0, bestStars: 0 },
          volcano: { clears: 0, bestStars: 0 }
        }
      },
      adventure: null,
      settings: { sound: true, animation: true }
    };
  }

  function sanitizeProfile(value) {
    if (!value || typeof value !== 'object') return null;
    const base = createProfile(value.color);
    const unlocked = value.unlocked && typeof value.unlocked === 'object' ? value.unlocked : {};
    const records = value.records && typeof value.records === 'object' ? value.records : {};
    const stageBest = records.stageBest && typeof records.stageBest === 'object' ? records.stageBest : {};
    const settings = value.settings && typeof value.settings === 'object' ? value.settings : {};

    // Permanent collection: new fields win; legacy weapon level/enhancement
    // converts into collection records and forge rank so nothing is wasted.
    const collection = {};
    const unlockedWeapons = {};
    const rawCollection = value.collection && typeof value.collection === 'object' ? value.collection : {};
    const rawUnlockedWeapons = value.unlockedWeapons && typeof value.unlockedWeapons === 'object' ? value.unlockedWeapons : {};
    const legacyWeapons = value.weapons && typeof value.weapons === 'object' ? value.weapons : {};
    let legacyGrowth = 0;
    Data.WEAPONS.forEach((weapon) => {
      const entry = sanitizeCollectionEntry(rawCollection[weapon.id]);
      const legacy = legacyWeapons[weapon.id] && typeof legacyWeapons[weapon.id] === 'object'
        ? legacyWeapons[weapon.id]
        : null;
      if (legacy) {
        const exp = safeNumber(legacy.exp, 0, 0, 999999);
        const enhancement = safeNumber(legacy.enhancement, 0, 0, 3);
        const level = legacyLevel(exp);
        legacyGrowth += (level - 1) + enhancement;
        if (exp > 0 && entry.used === 0) entry.used = 1;
        entry.bestRarity = Math.max(entry.bestRarity, Math.min(5, Math.max(level, enhancement + 1)));
        if (exp === 0 && enhancement === 0 && entry.bestRarity === 1) entry.bestRarity = 0;
        entry.rarities = entry.rarities.map((owned, index) => owned || index < entry.bestRarity);
      }
      collection[weapon.id] = entry;
      unlockedWeapons[weapon.id] = weapon.unlockCost === 0 || rawUnlockedWeapons[weapon.id] === true;
    });
    const legacyForgeRank = 1 + Math.floor(legacyGrowth / 3);
    const forgeRank = safeNumber(value.forgeRank, legacyForgeRank, 1, 5);
    const equippedWeaponId = Data.WEAPONS.some((weapon) => weapon.id === value.equippedWeaponId)
      && unlockedWeapons[value.equippedWeaponId]
      ? value.equippedWeaponId
      : 'flame_sword';

    const hasAreaRecords = Boolean(records.areas && typeof records.areas === 'object');
    const rawAreas = hasAreaRecords ? records.areas : {};
    // Legacy totals only seed the forest record when per-area records do
    // not exist yet. Reapplying them on every load made the forest count
    // absorb the all-area total and grow on each save.
    const legacyClears = hasAreaRecords ? 0 : safeNumber(records.adventureClears, 0, 0, 999999);
    const legacyBest = hasAreaRecords ? 0 : safeNumber(records.adventureBestStars, 0, 0, 3);
    const areaRecords = {};
    Data.AREAS.forEach((area) => {
      const entry = rawAreas[area.id] && typeof rawAreas[area.id] === 'object' ? rawAreas[area.id] : {};
      areaRecords[area.id] = {
        clears: Math.max(
          safeNumber(entry.clears, 0, 0, 999999),
          area.id === 'forest' ? legacyClears : 0),
        bestStars: Math.max(
          safeNumber(entry.bestStars, 0, 0, 3),
          area.id === 'forest' ? legacyBest : 0)
      };
    });
    const totalClears = Data.AREAS.reduce((sum, area) => sum + areaRecords[area.id].clears, 0);
    const totalBest = Data.AREAS.reduce((best, area) => Math.max(best, areaRecords[area.id].bestStars), 0);

    const rawMaterials = value.materials && typeof value.materials === 'object' ? value.materials : {};
    const materials = {};
    Data.MATERIALS.forEach((material) => {
      materials[material.id] = safeNumber(rawMaterials[material.id], 0, 0, 999999);
    });
    return {
      id: typeof value.id === 'string' && value.id ? value.id : base.id,
      color: base.color,
      coins: safeNumber(value.coins, 0, 0, 999999),
      stones: safeNumber(value.stones, 0, 0, 999999),
      materials,
      equippedWeaponId,
      unlockedWeapons,
      collection,
      forgeRank: Math.max(forgeRank, Math.min(5, legacyForgeRank)),
      selectedAreaId: Data.AREAS.some((area) => area.id === value.selectedAreaId)
        ? value.selectedAreaId
        : 'forest',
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
        adventureClears: totalClears,
        adventureBestStars: totalBest,
        areas: areaRecords
      },
      adventure: sanitizeAdventure(value.adventure, collection),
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
    const usedColors = new Set();
    const profiles = [];
    for (const raw of rawProfiles) {
      const profile = sanitizeProfile(raw);
      if (!profile || seen.has(profile.id)) continue;
      // Profiles are identified by color only, so colors must be unique.
      if (usedColors.has(profile.color)) {
        const free = Data.PROFILE_COLORS.find((color) => !usedColors.has(color.id));
        if (free) profile.color = free.id;
      }
      seen.add(profile.id);
      usedColors.add(profile.color);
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
