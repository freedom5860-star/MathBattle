(function () {
  'use strict';

  const Data = window.ComboData;
  const Logic = window.ComboLogic;
  const Storage = window.ComboStorage;
  const Audio = window.ComboAudio;
  const Art = window.ComboArt;
  const BATTLE_LIMIT_MS = 30000;

  let saveData = Storage.load(window.localStorage);
  let selectedEnemyId = 'slime';
  let upgradeWeaponId = null;
  let draftCandidates = null;
  let battle = null;
  let toastTimer = null;

  const screens = {
    profile: document.getElementById('screen-profile'),
    home: document.getElementById('screen-home'),
    upgrade: document.getElementById('screen-upgrade'),
    battle: document.getElementById('screen-battle'),
    result: document.getElementById('screen-result'),
    adventure: document.getElementById('screen-adventure'),
    adventureResult: document.getElementById('screen-adventure-result')
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function profile() {
    return saveData.profiles.find((item) => item.id === saveData.activeProfileId) || null;
  }

  function persist() {
    // Storage.save sanitizes a copy for writing. Keep the in-memory object
    // identity intact so event handlers holding a profile reference continue
    // to mutate the live save data on subsequent changes.
    const result = Storage.save(window.localStorage, saveData);
    if (!result.ok) showToast('セーブできませんでした。ブラウザのせっていを かくにんしてください。');
    return result.ok;
  }

  function applySettings() {
    const current = profile();
    const settings = current ? current.settings : { sound: true, animation: true };
    Audio.setEnabled(settings.sound);
    document.body.classList.toggle('no-animation', !settings.animation);
  }

  function showScreen(name) {
    Object.entries(screens).forEach(([key, element]) => {
      element.hidden = key !== name;
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.hidden = true; }, 2600);
  }

  function confirmModal(title, message, confirmLabel) {
    return new Promise((resolve) => {
      const root = document.getElementById('modal-root');
      root.innerHTML = `
        <div class="modal-backdrop" role="presentation">
          <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <h2 id="modal-title">${escapeHtml(title)}</h2>
            <p>${escapeHtml(message)}</p>
            <div class="button-row">
              <button class="btn btn-ghost" data-modal-cancel>やめる</button>
              <button class="btn btn-danger" data-modal-confirm>${escapeHtml(confirmLabel || 'OK')}</button>
            </div>
          </div>
        </div>`;
      const finish = (value) => {
        root.innerHTML = '';
        resolve(value);
      };
      root.querySelector('[data-modal-cancel]').addEventListener('click', () => finish(false));
      root.querySelector('[data-modal-confirm]').addEventListener('click', () => finish(true));
      root.querySelector('[data-modal-cancel]').focus();
    });
  }

  function infoModal(title, message, buttonLabel) {
    return new Promise((resolve) => {
      const root = document.getElementById('modal-root');
      root.innerHTML = `
        <div class="modal-backdrop" role="presentation">
          <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <h2 id="modal-title">${escapeHtml(title)}</h2>
            <p>${message}</p>
            <button class="btn btn-primary" data-modal-ok>${escapeHtml(buttonLabel || 'OK')}</button>
          </div>
        </div>`;
      root.querySelector('[data-modal-ok]').addEventListener('click', () => {
        root.innerHTML = '';
        resolve(true);
      });
      root.querySelector('[data-modal-ok]').focus();
    });
  }

  function titleBlock() {
    return `
      <div class="title-block">
        <h1 class="game-title" id="home-title">きたえろ！<span class="forge">コンボフォージ</span></h1>
        <p class="english-title">COMBO FORGE</p>
        <p class="catchcopy">こたえは、<ruby>武器<rt>ぶき</rt></ruby>になる。</p>
      </div>`;
  }

  function colorValue(colorId) {
    const color = Data.PROFILE_COLORS.find((item) => item.id === colorId);
    return color ? color.value : '#2f7de1';
  }

  function colorLabel(colorId) {
    const color = Data.PROFILE_COLORS.find((item) => item.id === colorId);
    return color ? color.label : 'あお';
  }

  function renderProfiles() {
    const canCreate = saveData.profiles.length < Storage.MAX_PROFILES;
    const usedColors = new Set(saveData.profiles.map((item) => item.color));
    const firstFree = Data.PROFILE_COLORS.find((color) => !usedColors.has(color.id));
    screens.profile.innerHTML = `
      ${titleBlock()}
      <div class="panel" style="margin-top:18px">
        <h2 class="section-title" id="profile-title">だれが あそぶ？</h2>
        <p class="muted">いろで えらんでね。プロフィールごとに、<ruby>武器<rt>ぶき</rt></ruby>のずかんやコインがわかれて ほぞんされます。</p>
        <div class="profile-grid">
          ${saveData.profiles.map((item) => `
            <div class="profile-card">
              <button class="delete-profile" data-delete-profile="${item.id}" aria-label="${colorLabel(item.color)}のプロフィールをけす">×</button>
              <div class="avatar-dot" style="background:${colorValue(item.color)}">★</div>
              <h3>${colorLabel(item.color)}</h3>
              <p class="muted small">ベスト ${item.records.bestCombo}コンボ</p>
              <button class="btn btn-blue" data-select-profile="${item.id}">このいろで あそぶ</button>
            </div>`).join('') || '<p class="center muted">まだプロフィールがありません。したで つくってね。</p>'}
        </div>
        ${canCreate ? `
        <form id="create-profile-form" class="create-profile">
          <h3>あたらしいプロフィール</h3>
          <p class="muted small">すきないろを えらんでね。ほかのひとと おなじいろは えらべないよ。</p>
          <div class="color-row" role="radiogroup" aria-label="プロフィールのいろ">
            ${Data.PROFILE_COLORS.map((color) => `
              <label class="color-choice ${usedColors.has(color.id) ? 'color-used' : ''}">
                <input type="radio" name="profile-color" value="${color.id}"
                  ${firstFree && color.id === firstFree.id ? 'checked' : ''}
                  ${usedColors.has(color.id) ? 'disabled' : ''}>
                <span style="background:${color.value}" title="${color.label}">★</span>
                <small>${color.label}${usedColors.has(color.id) ? '（つかっているよ）' : ''}</small>
              </label>`).join('')}
          </div>
          <button class="btn btn-primary" type="submit">プロフィールを つくる</button>
        </form>` : '<p class="center"><strong>プロフィールは4にんまでです。</strong></p>'}
      </div>`;

    screens.profile.querySelectorAll('[data-select-profile]').forEach((button) => {
      button.addEventListener('click', () => {
        Audio.unlock();
        Audio.click();
        saveData.activeProfileId = button.dataset.selectProfile;
        persist();
        applySettings();
        renderHome();
      });
    });
    screens.profile.querySelectorAll('[data-delete-profile]').forEach((button) => {
      button.addEventListener('click', async () => {
        const target = saveData.profiles.find((item) => item.id === button.dataset.deleteProfile);
        if (!target) return;
        const ok = await confirmModal(
          'プロフィールをけしますか？',
          `「${colorLabel(target.color)}」のぶきずかんやコインもきえます。もとにもどせません。`,
          'けす'
        );
        if (!ok) return;
        saveData.profiles = saveData.profiles.filter((item) => item.id !== target.id);
        if (saveData.activeProfileId === target.id) {
          saveData.activeProfileId = saveData.profiles[0] ? saveData.profiles[0].id : null;
        }
        persist();
        renderProfiles();
        showToast('プロフィールをけしました。');
      });
    });
    const form = document.getElementById('create-profile-form');
    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        Audio.unlock();
        const checked = form.querySelector('input[name="profile-color"]:checked');
        if (!checked) return;
        const created = Storage.createProfile(checked.value);
        saveData.profiles.push(created);
        saveData.activeProfileId = created.id;
        persist();
        applySettings();
        Audio.levelUp();
        renderHome();
      });
    }
    showScreen('profile');
  }

  function rarityStars(rarity) {
    const count = Logic.clampRarity(rarity);
    return '★'.repeat(count) + '☆'.repeat(5 - count);
  }

  function weaponInstanceLabel(instance) {
    const weapon = Data.weaponById(instance.weaponId);
    return `${weapon.name} ${rarityStars(instance.rarity)}`;
  }

  function recordWeaponUse(current, weaponId, rarity) {
    const entry = current.collection[weaponId];
    if (!entry) return;
    entry.used += 1;
    entry.bestRarity = Math.max(entry.bestRarity, Logic.clampRarity(rarity));
  }

  function canUnlockAny(current) {
    return Data.WEAPONS.some((weapon) =>
      !current.unlockedWeapons[weapon.id] && current.coins >= weapon.unlockCost);
  }

  function canForgeRankUp(current) {
    const cost = Logic.forgeRankCost(current.forgeRank);
    return Boolean(cost && current.stones >= cost);
  }

  function resourceBar(current) {
    return `
      <div class="resource-bar" aria-label="もっているアイテム">
        <span class="resource-pill">🪙 コイン ${current.coins}</span>
        <span class="resource-pill">💎 <ruby>強化石<rt>きょうかせき</rt></ruby> ${current.stones}</span>
      </div>`;
  }

  function renderHome() {
    const current = profile();
    if (!current) {
      renderProfiles();
      return;
    }
    applySettings();
    if (!current.unlocked[selectedEnemyId]) selectedEnemyId = 'slime';
    if (!current.unlockedWeapons[current.equippedWeaponId]) current.equippedWeaponId = 'flame_sword';
    const equipped = Data.weaponById(current.equippedWeaponId);
    const freeRarity = Logic.standardRarity(current.forgeRank);
    const forgeReady = canUnlockAny(current) || canForgeRankUp(current);

    screens.home.innerHTML = `
      <div class="home-shell">
      <div class="home-header">
      ${titleBlock()}
      <div class="top-bar home-top-bar">
        <span class="profile-chip">
          <span class="avatar-dot" style="background:${colorValue(current.color)}">★</span>
          ${colorLabel(current.color)}
        </span>
        ${resourceBar(current)}
      </div>
      </div>
      <div class="home-layout">
        <section class="panel hero-panel" aria-label="しゅじんこうとフリーバトルのぶき">
          <div class="hero-art">${Art.heroSVG(equipped.id, { rarity: freeRarity, uid: 'home-hero' })}</div>
          <span class="equipped-label">${escapeHtml(equipped.name)} ${rarityStars(freeRarity)}</span>
          <p class="stat-line">こうげきちから ${Logic.weaponAttack(equipped, freeRarity)}</p>
          <p class="muted small">${escapeHtml(equipped.specialDescription)}</p>
          <p class="small muted">かじやランク ${current.forgeRank}：フリーバトルは ほし${freeRarity}、ぼうけんのぶきこうほも よくなるよ</p>
        </section>

          <section class="panel enemy-panel" aria-labelledby="enemy-select-title">
            <h2 class="section-title" id="enemy-select-title">たたかう てきを えらぼう</h2>
            <div class="enemy-grid">
              ${Data.ENEMIES.map((enemy) => {
                const unlocked = current.unlocked[enemy.id];
                return `
                <button class="enemy-card ${selectedEnemyId === enemy.id ? 'selected' : ''}" data-enemy="${enemy.id}" ${unlocked ? '' : 'disabled'} aria-pressed="${selectedEnemyId === enemy.id}">
                  <span class="enemy-art">${Art.enemySVG(enemy.id)}</span>
                  <h3>${enemy.name}</h3>
                  <span class="badge ${enemy.difficulty.toLowerCase()}">${enemy.difficultyLabel}</span>
                  <p class="stat-line">HP ${enemy.maxHp}</p>
                  ${unlocked ? '' : '<span class="lock-cover">🔒<br>まえのてきをたおすと<br>あえるよ</span>'}
                </button>`;
              }).join('')}
            </div>
            <p class="muted center" id="enemy-description">${escapeHtml(Data.enemyById(selectedEnemyId).description)}</p>
          </section>

          <section class="panel weapon-panel" aria-labelledby="weapon-select-title">
            <h2 class="section-title" id="weapon-select-title">フリーバトルの<ruby>武器<rt>ぶき</rt></ruby></h2>
            <div class="weapon-grid weapon-grid-4">
              ${Data.WEAPONS.map((weapon) => {
                const unlocked = current.unlockedWeapons[weapon.id];
                const entry = current.collection[weapon.id];
                return `
                <button class="weapon-card ${current.equippedWeaponId === weapon.id ? 'selected' : ''} ${unlocked ? '' : 'weapon-locked'}" data-weapon="${weapon.id}" ${unlocked ? '' : 'disabled'} aria-pressed="${current.equippedWeaponId === weapon.id}">
                  <span class="weapon-art-box">${Art.weaponSVG(weapon.id, { rarity: unlocked ? freeRarity : 1 })}</span>
                  <h3>${weapon.name}</h3>
                  ${unlocked
                    ? `<p class="stat-line">ほし${freeRarity} ／ こうげき ${Logic.weaponAttack(weapon, freeRarity)}</p>
                       <p class="level-stars">${rarityStars(freeRarity)}</p>`
                    : `<p class="stat-line">🔒 コイン${weapon.unlockCost}で かいほう</p>
                       <p class="level-stars">☆☆☆☆☆</p>`}
                  ${entry.bestRarity ? `<p class="small muted">さいこう ${rarityStars(entry.bestRarity)}</p>` : ''}
                </button>`;
              }).join('')}
            </div>
            <p class="muted small center">ぼうけんでは、スタートのときにぶきを3つから えらぶよ。</p>
          </section>
      </div>

        <section class="panel home-command">
          <div class="home-start-buttons">
            <button id="start-adventure" class="btn btn-adventure start-button">${current.adventure
              ? `🌲 ぼうけんの つづき（${Math.min(current.adventure.stepIndex + 1, 5)}／5）`
              : '🌲 ぼうけん スタート！'}</button>
            <button id="start-battle" class="btn btn-primary start-button">⚔️ フリーバトル！</button>
          </div>
          <div class="home-actions" style="margin-top:14px">
            <button id="open-upgrade" class="btn btn-gold ${forgeReady ? 'enhance-ready' : ''}">🔨 かじや・ずかん${forgeReady ? '<span class="notice-dot">!</span>' : ''}</button>
            <button id="toggle-records" class="btn">🏆 きろく</button>
            <button id="toggle-settings" class="btn">⚙️ せってい</button>
          </div>
          <div id="records-panel" class="home-popover" hidden>
            <h3>きろく</h3>
            <div class="records-grid">
              <div class="record-box"><span>じこベストコンボ</span><strong>${current.records.bestCombo}</strong></div>
              <div class="record-box"><span>じこベストスコア</span><strong>${current.records.bestScore}</strong></div>
              <div class="record-box"><span>バトルかいすう</span><strong>${current.records.totalBattles}</strong></div>
              <div class="record-box"><span>かったかいすう</span><strong>${current.records.totalWins}</strong></div>
              <div class="record-box"><span>もりのぼうけん クリア</span><strong>${current.records.adventureClears || 0}かい</strong></div>
              <div class="record-box"><span>ぼうけん ベストほし</span><strong>${'★'.repeat(current.records.adventureBestStars || 0)}${'☆'.repeat(3 - (current.records.adventureBestStars || 0))}</strong></div>
            </div>
          </div>
          <div id="settings-panel" class="home-popover" hidden>
            <h3>せってい</h3>
            <div class="settings-row">
              <span><strong>おと</strong><br><span class="muted small">せいかいや こうげきの おと</span></span>
              <label class="switch"><input id="setting-sound" type="checkbox" ${current.settings.sound ? 'checked' : ''}><span></span></label>
            </div>
            <div class="settings-row">
              <span><strong>アニメーション</strong><br><span class="muted small">オフにするとうごきが すくなくなります</span></span>
              <label class="switch"><input id="setting-animation" type="checkbox" ${current.settings.animation ? 'checked' : ''}><span></span></label>
            </div>
            <div class="button-row" style="margin-top:16px">
              <button id="switch-profile" class="btn btn-ghost">プロフィールをかえる</button>
            </div>
            <p class="muted small" style="margin:12px 0 0;text-align:right">バージョン ${Data.APP_VERSION}</p>
          </div>
        </section>
      </div>`;

    screens.home.querySelectorAll('[data-enemy]').forEach((button) => {
      button.addEventListener('click', () => {
        selectedEnemyId = button.dataset.enemy;
        Audio.unlock(); Audio.click();
        renderHome();
      });
    });
    screens.home.querySelectorAll('[data-weapon]').forEach((button) => {
      button.addEventListener('click', () => {
        current.equippedWeaponId = button.dataset.weapon;
        persist();
        Audio.unlock(); Audio.click();
        renderHome();
      });
    });
    document.getElementById('start-battle').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      startBattle(selectedEnemyId);
    });
    document.getElementById('start-adventure').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      startOrResumeAdventure();
    });
    document.getElementById('open-upgrade').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      upgradeWeaponId = current.equippedWeaponId;
      renderUpgrade();
    });
    document.getElementById('toggle-records').addEventListener('click', () => {
      const panel = document.getElementById('records-panel');
      const other = document.getElementById('settings-panel');
      panel.hidden = !panel.hidden;
      if (!panel.hidden) other.hidden = true;
    });
    document.getElementById('toggle-settings').addEventListener('click', () => {
      const panel = document.getElementById('settings-panel');
      const other = document.getElementById('records-panel');
      panel.hidden = !panel.hidden;
      if (!panel.hidden) other.hidden = true;
    });
    document.getElementById('setting-sound').addEventListener('change', (event) => {
      current.settings.sound = event.target.checked;
      persist(); applySettings();
      if (current.settings.sound) Audio.click();
    });
    document.getElementById('setting-animation').addEventListener('change', (event) => {
      current.settings.animation = event.target.checked;
      persist(); applySettings();
    });
    document.getElementById('switch-profile').addEventListener('click', renderProfiles);
    showScreen('home');
  }

  function itemDefinition(itemId) {
    return Data.ADVENTURE_ITEMS.find((item) => item.id === itemId) || Data.ADVENTURE_ITEMS[0];
  }

  function adventureItemSummary(adventure) {
    const items = adventure.items;
    const parts = [];
    if (items.barrier) parts.push(`🛡️ バリア ${items.barrier}こ（まちがえても だいじょうぶ）`);
    if (items.startCombo) parts.push(`🔥 さいしょから コンボ${items.startCombo * 2}！`);
    if (items.nextStartCombo) parts.push(`🌙 つぎは さいしょから コンボ${items.nextStartCombo}！`);
    return parts.length ? parts.join(' ／ ') : 'まだアイテムはないよ。てきをたおすと えらべるよ。';
  }

  function startOrResumeAdventure() {
    const current = profile();
    if (!current) { renderProfiles(); return; }
    if (!current.adventure) {
      current.adventure = {
        areaId: 'forest',
        weapon: { weaponId: 'flame_sword', rarity: 1 },
        usedWeaponIds: [],
        map: Logic.generateAdventureMap(Math.random),
        stepIndex: 0,
        history: [],
        phase: 'draft',
        draftCandidates: Logic.draftCandidates(current, Math.random),
        pendingChoices: [],
        lastNodeResult: null,
        items: Logic.emptyAdventureItems(),
        totals: { coins: 0, stones: 0, battles: 0, wins: 0 },
        misses: 0,
        correct: 0,
        maxCombo: 0,
        reachedTenCombo: false,
        bestComboBefore: current.records.bestCombo
      };
    }
    persist();
    renderAdventure();
  }

  function chooseDraftWeapon(index) {
    const current = profile();
    const adventure = current && current.adventure;
    if (!adventure || adventure.phase !== 'draft') return;
    const candidate = adventure.draftCandidates[index];
    if (!candidate) return;
    Audio.unlock(); Audio.enhance();
    adventure.weapon = { weaponId: candidate.weaponId, rarity: candidate.rarity };
    adventure.usedWeaponIds = [candidate.weaponId];
    adventure.draftCandidates = [];
    adventure.phase = 'map';
    recordWeaponUse(current, candidate.weaponId, candidate.rarity);
    persist();
    showToast(`${weaponInstanceLabel(adventure.weapon)}で ぼうけんスタート！`);
    renderAdventure();
  }

  function nodeRewardText(node) {
    if (node.type === 'enemy') return `🪙${node.coins}`;
    if (node.type === 'strong') return `🪙${node.coins} 💎${node.stones} ⭐ごほうび おおきい`;
    if (node.type === 'treasure') return '🎁 アイテム＋🪙10 💎1';
    if (node.type === 'rest') return '🛡️ バリア＋コンボ2';
    if (node.type === 'boss') return `🪙${node.coins} 💎${node.stones}`;
    return '';
  }

  function adventureNodeCard(node, step, slot, adventure) {
    const isCurrent = step === adventure.stepIndex && adventure.phase === 'map';
    const isChosen = adventure.history.includes(node.id);
    const isPast = step < adventure.stepIndex;
    const stateClass = isCurrent ? 'current' : isChosen ? 'chosen' : isPast ? 'skipped' : 'future';
    const enemyArt = node.enemyId
      ? `<span class="adventure-node-art ${node.type}">${Art.enemySVG(node.enemyId)}</span>`
      : `<span class="adventure-node-icon" aria-hidden="true">${node.icon}</span>`;
    return `
      <button class="adventure-node ${node.type} ${stateClass}" data-adventure-node="${step}:${slot}"
        ${isCurrent ? '' : 'disabled'} aria-label="${escapeHtml(node.label)} ${escapeHtml(node.description)} ごほうび ${escapeHtml(nodeRewardText(node))}">
        ${enemyArt}
        <strong>${escapeHtml(node.label)}</strong>
        <span class="adventure-node-desc">${escapeHtml(node.description)}</span>
        <span class="adventure-node-reward">${escapeHtml(nodeRewardText(node))}</span>
        ${isChosen ? '<span class="adventure-node-mark">✓ すすんだ</span>' : ''}
        ${isCurrent ? '<span class="adventure-node-mark current-mark">ここへ すすめるよ</span>' : ''}
      </button>`;
  }

  // Winding path lines behind the node cards. Desktop runs left-to-right,
  // mobile top-to-bottom; CSS shows one of the two SVGs.
  function adventurePathSvg(adventure) {
    const chosenSlot = (step) => {
      const row = adventure.map[step] || [];
      const index = row.findIndex((node) => adventure.history.includes(node.id));
      return index >= 0 ? index : null;
    };
    const desktopX = [10, 30, 50, 70, 90];
    const desktopY = [30, 72];
    const mobileX = [38, 78];
    const mobileY = [10, 30, 50, 70, 90];
    let desktopLines = '';
    let mobileLines = '';
    for (let step = 0; step < 4; step += 1) {
      const fromSlots = step === 0 ? [0, 1] : [0, 1];
      const toSlots = step + 1 >= 4 ? [0] : [0, 1];
      fromSlots.forEach((from) => {
        toSlots.forEach((to) => {
          const isChosenPath = chosenSlot(step) === from
            && (step + 1 >= 4 || chosenSlot(step + 1) === to);
          const isNextPath = adventure.phase === 'map' && step === adventure.stepIndex - 1
            && chosenSlot(step) === from;
          const cls = isChosenPath ? 'path-line chosen-path' : isNextPath ? 'path-line next-path' : 'path-line';
          const toY = step + 1 >= 4 ? 51 : desktopY[to];
          const toX = step + 1 >= 4 ? 50 : mobileX[to];
          desktopLines += `<line class="${cls}" x1="${desktopX[step]}" y1="${desktopY[from]}" x2="${desktopX[step + 1]}" y2="${toY}" vector-effect="non-scaling-stroke"/>`;
          mobileLines += `<line class="${cls}" x1="${mobileX[from]}" y1="${mobileY[step]}" x2="${toX}" y2="${mobileY[step + 1]}" vector-effect="non-scaling-stroke"/>`;
        });
      });
    }
    // Start marker lines into the first fork.
    desktopLines = `<line class="path-line ${adventure.stepIndex > 0 ? 'chosen-path' : 'next-path'}" x1="1" y1="51" x2="10" y2="30" vector-effect="non-scaling-stroke"/>
      <line class="path-line ${adventure.stepIndex > 0 ? 'chosen-path' : 'next-path'}" x1="1" y1="51" x2="10" y2="72" vector-effect="non-scaling-stroke"/>` + desktopLines;
    mobileLines = `<line class="path-line ${adventure.stepIndex > 0 ? 'chosen-path' : 'next-path'}" x1="58" y1="1" x2="38" y2="10" vector-effect="non-scaling-stroke"/>
      <line class="path-line ${adventure.stepIndex > 0 ? 'chosen-path' : 'next-path'}" x1="58" y1="1" x2="78" y2="10" vector-effect="non-scaling-stroke"/>` + mobileLines;
    return `
      <svg class="adventure-path path-desktop" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${desktopLines}</svg>
      <svg class="adventure-path path-mobile" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${mobileLines}</svg>`;
  }

  function draftPanel(adventure) {
    return `
      <section class="panel adventure-choice-panel draft-panel" aria-labelledby="draft-title">
        <h2 class="section-title" id="draft-title">⚔️ ぼうけんの<ruby>武器<rt>ぶき</rt></ruby>を えらぼう！</h2>
        <p class="muted">3つのなかから すきなものを えらんでね。ほしがおおいほど つよいよ。</p>
        <div class="buff-choice-grid draft-grid">
          ${adventure.draftCandidates.map((candidate, index) => {
            const weapon = Data.weaponById(candidate.weaponId);
            return `
            <button class="buff-card draft-card rarity-${candidate.rarity}" data-draft-choice="${index}">
              <span class="draft-weapon-art">${Art.weaponSVG(weapon.id, { rarity: candidate.rarity })}</span>
              <strong>${weapon.icon} ${weapon.name}</strong>
              <span class="rarity-stars">${rarityStars(candidate.rarity)}</span>
              <span>こうげきちから ${Logic.weaponAttack(weapon, candidate.rarity)}</span>
              <span class="small">${escapeHtml(weapon.specialDescription)}</span>
            </button>`;
          }).join('')}
        </div>
      </section>`;
  }

  function rewardPanel(current, adventure) {
    const currentWeapon = Data.weaponById(adventure.weapon.weaponId);
    const currentAttack = Logic.weaponAttack(currentWeapon, adventure.weapon.rarity);
    return `
      <section class="panel adventure-choice-panel" aria-labelledby="reward-choice-title">
        <h2 class="section-title" id="reward-choice-title">✨ ごほうびを えらぼう！</h2>
        <p class="muted">いまのぶき：${escapeHtml(weaponInstanceLabel(adventure.weapon))}（こうげきちから ${currentAttack}）</p>
        <div class="buff-choice-grid">
          ${adventure.pendingChoices.map((choice, index) => {
            if (choice.kind === 'newWeapon') {
              const weapon = Data.weaponById(choice.weaponId);
              const attack = Logic.weaponAttack(weapon, choice.rarity);
              const arrow = attack > currentAttack ? '⬆ つよくなる' : attack < currentAttack ? '⬇ よわくなる' : '➡ おなじくらい';
              return `
              <button class="buff-card rarity-${choice.rarity}" data-reward-choice="${index}">
                <span class="draft-weapon-art">${Art.weaponSVG(weapon.id, { rarity: choice.rarity })}</span>
                <strong>あたらしいぶき</strong>
                <span>${weapon.icon} ${weapon.name}</span>
                <span class="rarity-stars">${rarityStars(choice.rarity)}</span>
                <span>こうげきちから ${currentAttack} → ${attack}</span>
                <span class="buff-stacks">${arrow}</span>
                <span class="small">${escapeHtml(weapon.specialDescription)}</span>
              </button>`;
            }
            if (choice.kind === 'rarityUp') {
              const maxed = adventure.weapon.rarity >= 5;
              const attack = Logic.weaponAttack(currentWeapon, choice.rarity);
              return `
              <button class="buff-card rarity-${choice.rarity}" data-reward-choice="${index}">
                <span class="draft-weapon-art">${Art.weaponSVG(currentWeapon.id, { rarity: choice.rarity })}</span>
                <strong>いまのぶきを きたえる</strong>
                <span>${currentWeapon.icon} ${currentWeapon.name}</span>
                <span class="rarity-stars">${rarityStars(adventure.weapon.rarity)} → ${rarityStars(choice.rarity)}</span>
                <span>${maxed ? 'ほしは さいこうだよ！ コイン30こ もらえる' : `こうげきちから ${currentAttack} → ${attack} ⬆`}</span>
              </button>`;
            }
            const item = itemDefinition(choice.itemId);
            return `
            <button class="buff-card" data-reward-choice="${index}">
              <span class="buff-icon" aria-hidden="true">${item.icon}</span>
              <strong>とくべつアイテム</strong>
              <span>${item.name}</span>
              <span>${escapeHtml(item.description)}</span>
            </button>`;
          }).join('')}
        </div>
      </section>`;
  }

  function nextDestinationText(adventure) {
    if (adventure.stepIndex >= 4) return 'つぎは ボスだよ！';
    const row = adventure.map[adventure.stepIndex] || [];
    return `つぎは ${row.map((node) => node.label).join(' か ')} のみちだよ`;
  }

  function renderAdventure() {
    const current = profile();
    if (!current || !current.adventure) { renderHome(); return; }
    applySettings();
    const adventure = current.adventure;
    const weapon = Data.weaponById(adventure.weapon.weaponId);
    const stepLabel = adventure.stepIndex >= 4 ? 'ボスせん' : `${adventure.stepIndex + 1}つめの わかれみち`;

    let phasePanel = '';
    if (adventure.phase === 'draft') {
      phasePanel = draftPanel(adventure);
    } else if (adventure.phase === 'reward') {
      phasePanel = rewardPanel(current, adventure);
    } else if (adventure.phase === 'node' && adventure.lastNodeResult) {
      phasePanel = `
        <section class="panel adventure-choice-panel adventure-node-result" aria-labelledby="node-result-title">
          <div class="adventure-result-icon" aria-hidden="true">${adventure.lastNodeResult.type === 'treasure' ? '🎁' : '🌙'}</div>
          <div class="adventure-node-result-copy">
            <h2 class="section-title" id="node-result-title">${escapeHtml(adventure.lastNodeResult.title)}</h2>
            <p>${escapeHtml(adventure.lastNodeResult.message)}</p>
            <p class="muted small">${escapeHtml(nextDestinationText(adventure))}</p>
          </div>
          <button id="adventure-continue" class="btn btn-primary adventure-continue-btn">つぎへ すすむ ➜</button>
        </section>`;
    }

    screens.adventure.innerHTML = `
      <div class="adventure-shell">
        <div class="adventure-header">
          <div>
            <h1 class="adventure-title" id="adventure-title">🌲 もりのぼうけん</h1>
            <p class="adventure-subtitle">みちをえらんで、ボスのゴブリンをめざそう。しっぱいでおわりにはならないよ。</p>
          </div>
          <div class="adventure-header-actions">
            ${resourceBar(current)}
            <button id="adventure-home" class="btn btn-ghost btn-small">ホームへ</button>
            <button id="adventure-quit" class="btn btn-ghost btn-small">ぼうけんをやめる</button>
          </div>
        </div>
        <div class="adventure-layout">
          <section class="panel adventure-hero-panel" aria-label="しゅじんこうとぶき">
            <div class="hero-art">${Art.heroSVG(weapon.id, { rarity: adventure.weapon.rarity, uid: 'adventure-hero' })}</div>
            <span class="equipped-label">${escapeHtml(weapon.name)} ${rarityStars(adventure.weapon.rarity)}</span>
            <p class="stat-line">こうげきちから ${Logic.weaponAttack(weapon, adventure.weapon.rarity)}</p>
            <div class="adventure-buff-box">
              <strong>もっているアイテム</strong>
              <p>${escapeHtml(adventureItemSummary(adventure))}</p>
            </div>
            <p class="muted small">ここまで：🪙 ${adventure.totals.coins} ／ 💎 ${adventure.totals.stones}<br>
            ミス ${adventure.misses}かい ／ さいだいコンボ ${adventure.maxCombo}</p>
          </section>
          <section class="panel adventure-map-panel" aria-label="ぼうけんマップ">
            <div class="adventure-map-head">
              <h2 class="section-title">${adventure.phase === 'map' ? stepLabel : 'ぼうけんマップ'}</h2>
              <span class="badge normal">${Math.min(adventure.stepIndex + 1, 5)}／5</span>
            </div>
            <div class="adventure-map-wrap">
              ${adventurePathSvg(adventure)}
              <div class="adventure-map" role="group" aria-label="すすむみちをえらぶ">
                ${adventure.map.map((row, step) => `
                  <div class="adventure-step ${step === adventure.stepIndex && adventure.phase === 'map' ? 'current-step' : ''}">
                    <span class="adventure-step-label">${step === adventure.stepIndex && adventure.phase === 'map' ? '🧭 いまここ' : step >= 4 ? '👹 ボス' : `${step + 1}`}</span>
                    ${row.map((node, slot) => adventureNodeCard(node, step, slot, adventure)).join('')}
                  </div>`).join('')}
              </div>
            </div>
            <p class="muted small center">つよい てきは ごほうびがおおきいよ。たからばこと やすむみちも、りっぱな さくせんだよ。</p>
          </section>
        </div>
        ${phasePanel}
      </div>`;

    document.getElementById('adventure-home').addEventListener('click', () => {
      Audio.click();
      persist();
      renderHome();
    });
    document.getElementById('adventure-quit').addEventListener('click', async () => {
      const ok = await confirmModal(
        'ぼうけんをやめますか？',
        'ここまでにもらったコインと きょうかせきはのこります。ぶきとアイテムはリセットされます。',
        'やめる'
      );
      if (!ok) return;
      current.adventure = null;
      persist();
      Audio.click();
      renderHome();
      showToast('ぼうけんをおわりました。ごほうびはのこっています。');
    });
    screens.adventure.querySelectorAll('[data-adventure-node]').forEach((button) => {
      button.addEventListener('click', () => {
        const [step, slot] = button.dataset.adventureNode.split(':').map(Number);
        chooseAdventureNode(step, slot);
      });
    });
    screens.adventure.querySelectorAll('[data-draft-choice]').forEach((button) => {
      button.addEventListener('click', () => chooseDraftWeapon(Number(button.dataset.draftChoice)));
    });
    screens.adventure.querySelectorAll('[data-reward-choice]').forEach((button) => {
      button.addEventListener('click', () => chooseAdventureReward(Number(button.dataset.rewardChoice)));
    });
    const continueButton = document.getElementById('adventure-continue');
    if (continueButton) {
      continueButton.addEventListener('click', () => {
        adventure.phase = 'map';
        adventure.lastNodeResult = null;
        persist();
        Audio.click();
        renderAdventure();
      });
      continueButton.focus();
    }
    showScreen('adventure');
  }

  function grantAdventureRewards(current, adventure, rewards) {
    const coins = rewards.coins || 0;
    const stones = rewards.stones || 0;
    current.coins += coins;
    current.stones += stones;
    adventure.totals.coins += coins;
    adventure.totals.stones += stones;
  }

  function chooseAdventureNode(step, slot) {
    const current = profile();
    const adventure = current && current.adventure;
    if (!adventure || adventure.phase !== 'map' || step !== adventure.stepIndex) return;
    const node = adventure.map[step] && adventure.map[step][slot];
    if (!node) return;
    Audio.unlock(); Audio.click();

    if (node.type === 'treasure' || node.type === 'rest') {
      adventure.history.push(node.id);
      adventure.stepIndex = Math.min(4, adventure.stepIndex + 1);
      if (node.type === 'treasure') {
        // The main treasure reward is usable right away; coins/stones are a bonus.
        let mainReward;
        if (adventure.weapon.rarity < 5) {
          adventure.weapon.rarity += 1;
          recordWeaponUse(current, adventure.weapon.weaponId, adventure.weapon.rarity);
          mainReward = `ほしのかけらで ${weaponInstanceLabel(adventure.weapon)} に なった！`;
        } else {
          adventure.items.barrier += 1;
          mainReward = 'まもりバリアを もらった！ まちがえても 1かい だいじょうぶ。';
        }
        grantAdventureRewards(current, adventure, { coins: node.coins, stones: node.stones });
        adventure.lastNodeResult = {
          type: 'treasure',
          title: 'たからばこを あけた！',
          message: `${mainReward} おまけに コイン${node.coins}こと きょうかせき${node.stones}こも てにいれたよ。`
        };
        Audio.enhance();
      } else {
        adventure.items.barrier += 1;
        adventure.items.nextStartCombo += 2;
        adventure.lastNodeResult = {
          type: 'rest',
          title: 'きのしたで ひとやすみ',
          message: 'まもりバリアを1こもらったよ。まちがえても 1かい だいじょうぶ。つぎのたたかいは さいしょから コンボ2！'
        };
        Audio.levelUp();
      }
      adventure.phase = 'node';
      persist();
      renderAdventure();
      return;
    }

    startAdventureBattle(node);
  }

  function chooseAdventureReward(index) {
    const current = profile();
    const adventure = current && current.adventure;
    if (!adventure || adventure.phase !== 'reward') return;
    const choice = adventure.pendingChoices[index];
    if (!choice) return;
    Audio.unlock();
    if (choice.kind === 'newWeapon') {
      adventure.weapon = { weaponId: choice.weaponId, rarity: choice.rarity };
      if (!adventure.usedWeaponIds.includes(choice.weaponId)) adventure.usedWeaponIds.push(choice.weaponId);
      recordWeaponUse(current, choice.weaponId, choice.rarity);
      showToast(`${weaponInstanceLabel(adventure.weapon)}に かえたよ！`);
    } else if (choice.kind === 'rarityUp') {
      if (adventure.weapon.rarity >= 5) {
        grantAdventureRewards(current, adventure, { coins: 30 });
        showToast('ほしは さいこう！ コイン30こ もらったよ！');
      } else {
        adventure.weapon.rarity = choice.rarity;
        recordWeaponUse(current, adventure.weapon.weaponId, choice.rarity);
        showToast(`${weaponInstanceLabel(adventure.weapon)}に きたえたよ！`);
      }
    } else {
      const item = itemDefinition(choice.itemId);
      if (choice.itemId === 'barrier') adventure.items.barrier += 1;
      if (choice.itemId === 'startCombo') adventure.items.startCombo += 1;
      if (choice.itemId === 'treasure') grantAdventureRewards(current, adventure, { coins: 25, stones: 1 });
      showToast(`${item.name}をてにいれたよ！`);
    }
    adventure.pendingChoices = [];
    adventure.phase = 'map';
    persist();
    Audio.enhance();
    renderAdventure();
  }

  function adventureEnemyForNode(node) {
    const base = Data.enemyById(node.enemyId);
    return Object.assign({}, base, {
      name: node.enemyName,
      maxHp: node.maxHp,
      coins: node.coins,
      stonesMin: node.stones,
      stonesMax: node.stones
    });
  }

  function startAdventureBattle(node) {
    const current = profile();
    const adventure = current.adventure;
    const enemy = adventureEnemyForNode(node);
    current.records.totalBattles += 1;
    adventure.totals.battles += 1;
    const restBonus = adventure.items.nextStartCombo || 0;
    adventure.items.nextStartCombo = 0;
    persist();
    const startCombo = adventure.items.startCombo * 2 + restBonus;
    battle = {
      mode: 'adventure',
      node,
      enemy,
      weapon: Data.weaponById(adventure.weapon.weaponId),
      rarity: adventure.weapon.rarity,
      enemyHp: enemy.maxHp,
      round: 1,
      combo: startCombo,
      roundStartCombo: adventure.items.startCombo * 2,
      restBonus,
      maxCombo: startCombo,
      correct: 0,
      misses: 0,
      totalDamage: 0,
      reachedTenCombo: startCombo >= 10,
      bestComboBefore: current.records.bestCombo,
      question: null,
      previousQuestion: null,
      locked: false,
      timerId: null,
      roundStartedAt: 0,
      pausedAt: null,
      pausedTotal: 0,
      finished: false
    };
    battle.question = Logic.generateQuestion(enemy.difficulty, Math.random, null);
    renderBattle();
    startRoundTimer();
    if (battle.combo > 0) setFeedback(`さいしょから コンボ${battle.combo}！ こたえを えらぼう！`, 'good');
  }

  function finishAdventureVictory() {
    const current = profile();
    const adventure = current.adventure;
    const node = battle.node;
    const weapon = battle.weapon;
    const isBoss = node.type === 'boss';

    adventure.misses += battle.misses;
    adventure.correct += battle.correct;
    adventure.maxCombo = Math.max(adventure.maxCombo, battle.maxCombo);
    adventure.reachedTenCombo = adventure.reachedTenCombo || battle.reachedTenCombo;
    adventure.totals.wins += 1;
    adventure.history.push(node.id);
    adventure.stepIndex = Math.min(4, adventure.stepIndex + 1);

    const score = Logic.scoreForBattle({ correct: battle.correct, maxCombo: battle.maxCombo, victory: true });
    current.records.totalWins += 1;
    current.records.bestCombo = Math.max(current.records.bestCombo, battle.maxCombo);
    current.records.bestScore = Math.max(current.records.bestScore, score);
    current.records.stageBest[battle.enemy.id] = Math.max(current.records.stageBest[battle.enemy.id] || 0, score);
    if (battle.enemy.unlocks) current.unlocked[battle.enemy.unlocks] = true;
    recordWeaponUse(current, weapon.id, adventure.weapon.rarity);

    grantAdventureRewards(current, adventure, { coins: node.coins, stones: node.stones });

    if (!isBoss) {
      adventure.pendingChoices = Logic.rewardChoices(adventure.weapon, current, node.type === 'strong', Math.random);
      adventure.phase = 'reward';
      battle = null;
      persist();
      renderAdventure();
      return;
    }

    const stars = Logic.adventureStars(adventure.misses);
    current.records.adventureClears = (current.records.adventureClears || 0) + 1;
    current.records.adventureBestStars = Math.max(current.records.adventureBestStars || 0, stars);
    adventure.usedWeaponIds.forEach((weaponId) => {
      if (current.collection[weaponId]) current.collection[weaponId].clears += 1;
    });
    const result = {
      weapon,
      rarity: adventure.weapon.rarity,
      stars,
      misses: adventure.misses,
      correct: adventure.correct,
      maxCombo: adventure.maxCombo,
      totals: Object.assign({}, adventure.totals),
      usedWeaponIds: adventure.usedWeaponIds.slice(),
      canUnlock: canUnlockAny(current),
      canForge: canForgeRankUp(current)
    };
    current.adventure = null;
    battle = null;
    persist();
    renderAdventureResult(result);
  }

  function renderAdventureResult(result) {
    const current = profile();
    screens.adventureResult.innerHTML = `
      <section class="panel result-hero adventure-result-hero">
       <div class="result-layout">
        <div class="result-left">
          <div class="victory-banner">
            <span class="victory-slash" aria-hidden="true"></span>
            <h1 class="victory-title" id="adventure-result-title"><ruby>勝利<rt>しょうり</rt></ruby>！</h1>
            <p class="victory-english">ADVENTURE CLEAR</p>
          </div>
          <p class="result-enemy">🌲 <strong>もりのぼうけん</strong> クリア！</p>
          <div class="adventure-stars" aria-label="ほし${result.stars}つ">${'★'.repeat(result.stars)}${'☆'.repeat(3 - result.stars)}</div>
          <p class="muted small">ミス ${result.misses}かい（ほし3はミス1かいまで、ほし2はミス4かいまで）</p>
          <div class="hero-art">${Art.heroSVG(result.weapon.id, { rarity: result.rarity, uid: 'adventure-result-hero' })}</div>
          <span class="equipped-label">${escapeHtml(result.weapon.name)} ${rarityStars(result.rarity)}</span>
        </div>
        <div class="result-right">
          <div class="reward-grid">
            <div class="reward-box"><span>コインごうけい</span><strong>🪙 +${result.totals.coins}</strong></div>
            <div class="reward-box"><span><ruby>強化石<rt>きょうかせき</rt></ruby>ごうけい</span><strong>💎 +${result.totals.stones}</strong></div>
            <div class="reward-box"><span>たおした てき</span><strong>${result.totals.wins}たい</strong></div>
          </div>
          <p>さいだいコンボ <strong>${result.maxCombo}</strong> ／ せいかい <strong>${result.correct}</strong>もん ／ ミス <strong>${result.misses}</strong>かい</p>
          <h2>ぶきずかんに きろくしたよ</h2>
          <div class="exp-breakdown">
            ${result.usedWeaponIds.map((weaponId) => {
              const item = Data.weaponById(weaponId);
              const entry = current.collection[weaponId];
              return `<div>${item.icon} ${item.name}： さいこう ${rarityStars(entry.bestRarity)} ／ クリア ${entry.clears}かい</div>`;
            }).join('')}
          </div>
          <p class="muted small">ぶきとアイテムはリセットされたよ。コインで あたらしいぶきを かいほうしたり、きょうかせきで かじやランクをあげたりできるよ。</p>
          ${result.canUnlock ? '<div class="unlock-banner">🔓 コインで あたらしいぶきを かいほうできるよ！</div>' : ''}
          ${result.canForge ? '<div class="unlock-banner">🔨 きょうかせきで かじやランクをあげられるよ！</div>' : ''}
          <div class="button-row result-actions">
            <button id="adventure-result-again" class="btn btn-adventure">🌲 もういちどぼうけん</button>
            <button id="adventure-result-upgrade" class="btn btn-gold ${(result.canUnlock || result.canForge) ? 'enhance-ready' : ''}">🔨 かじや・ずかん</button>
            <button id="adventure-result-home" class="btn">ホームへ</button>
          </div>
        </div>
       </div>
      </section>`;
    document.getElementById('adventure-result-again').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      startOrResumeAdventure();
    });
    document.getElementById('adventure-result-upgrade').addEventListener('click', () => {
      upgradeWeaponId = result.weapon.id;
      Audio.click();
      renderUpgrade();
    });
    document.getElementById('adventure-result-home').addEventListener('click', () => {
      Audio.click();
      renderHome();
    });
    showScreen('adventureResult');
  }

  function renderUpgrade(message, success) {
    const current = profile();
    if (!current) { renderProfiles(); return; }
    if (!upgradeWeaponId) upgradeWeaponId = current.equippedWeaponId;
    const weapon = Data.weaponById(upgradeWeaponId);
    const unlocked = current.unlockedWeapons[weapon.id];
    const entry = current.collection[weapon.id];
    const freeRarity = Logic.standardRarity(current.forgeRank);
    const forgeCost = Logic.forgeRankCost(current.forgeRank);
    const canUnlock = !unlocked && current.coins >= weapon.unlockCost;
    const canForge = Boolean(forgeCost && current.stones >= forgeCost);
    const nextFreeRarity = Logic.standardRarity(Math.min(5, current.forgeRank + 1));

    screens.upgrade.innerHTML = `
      <div class="upgrade-shell">
      <div class="top-bar upgrade-top-bar">
        <button id="upgrade-back" class="btn btn-ghost">← ホーム</button>
        ${resourceBar(current)}
      </div>
      <div class="panel upgrade-select">
        <div class="upgrade-select-copy">
          <h1 class="section-title" id="upgrade-title">🔨 かじや・ぶきずかん</h1>
          <p class="muted">コインで あたらしい<ruby>武器<rt>ぶき</rt></ruby>を かいほう。きょうかせきで かじやランクをあげると、ぼうけんのぶきこうほが よくなるよ。</p>
          ${message && !success ? `<div class="unlock-banner">${escapeHtml(message)}</div>` : ''}
        </div>
        <div class="weapon-grid upgrade-weapon-grid weapon-grid-4">
          ${Data.WEAPONS.map((item) => {
            const itemUnlocked = current.unlockedWeapons[item.id];
            const itemEntry = current.collection[item.id];
            const ready = !itemUnlocked && current.coins >= item.unlockCost;
            return `
            <button class="weapon-card ${upgradeWeaponId === item.id ? 'selected' : ''} ${itemUnlocked ? '' : 'weapon-locked'}" data-upgrade-weapon="${item.id}">
              <span class="weapon-art-box">${Art.weaponSVG(item.id, { rarity: itemUnlocked ? Math.max(1, itemEntry.bestRarity) : 1 })}</span>
              <h3>${item.name}${ready ? '<span class="notice-dot">!</span>' : ''}</h3>
              <p class="stat-line">${itemUnlocked
                ? `さいこう ${rarityStars(itemEntry.bestRarity)}`
                : `🔒 コイン${item.unlockCost}`}</p>
            </button>`;
          }).join('')}
        </div>
      </div>
      <div class="upgrade-layout">
        <section class="panel upgrade-hero">
          <div class="hero-art">${Art.heroSVG(weapon.id, { rarity: unlocked ? Math.max(freeRarity, entry.bestRarity) : 1, uid: 'upgrade-hero' })}</div>
          <div class="upgrade-hero-copy">
            <h2>${weapon.icon} ${weapon.name}</h2>
            <p>${escapeHtml(weapon.specialDescription)}</p>
            ${unlocked ? `
              <p><strong>ずかんの きろく</strong></p>
              <ul class="benefit-list collection-list">
                <li>つかったかいすう：${entry.used}かい</li>
                <li>さいこうレアリティ：${entry.bestRarity ? rarityStars(entry.bestRarity) : 'まだないよ'}</li>
                <li>ぼうけんクリア：${entry.clears}かい</li>
                <li>フリーバトル：ほし${freeRarity}／こうげきちから ${Logic.weaponAttack(weapon, freeRarity)}</li>
              </ul>
              <button id="equip-weapon" class="btn ${current.equippedWeaponId === weapon.id ? '' : 'btn-blue'}" ${current.equippedWeaponId === weapon.id ? 'disabled' : ''}>
                ${current.equippedWeaponId === weapon.id ? 'フリーバトルで そうびちゅう' : 'フリーバトルで つかう'}
              </button>`
            : `
              <p><strong>まだ かいほうしていないよ</strong></p>
              <p class="muted">かいほうすると、ぼうけんのぶきこうほと フリーバトルに とうじょうするよ。</p>
              <p class="cost-line"><strong>ひつようなもの：</strong> 🪙 ${weapon.unlockCost}コイン（いま ${current.coins}コイン）</p>`}
          </div>
        </section>
        <section class="panel upgrade-detail">
          <h2 class="section-title">かじやランク ${current.forgeRank}</h2>
          <p class="level-stars forge-rank-stars">${rarityStars(current.forgeRank)}</p>
          <ul class="benefit-list">
            <li>ぼうけんのぶきこうほ：ほしがおおいぶきが でやすくなる</li>
            <li>フリーバトル：ほし${freeRarity}のぶきで たたかえる</li>
            ${forgeCost ? `<li>つぎのランク：フリーバトル ほし${nextFreeRarity}、こうほも よくなる</li>` : '<li>かじやランクは さいこうだよ！</li>'}
          </ul>
          ${success ? `
            <div class="enhance-success" role="status">
              <strong>✨ ${escapeHtml(success.title)}</strong>
              <span>${escapeHtml(success.detail)}</span>
              <span>のこり：🪙 ${current.coins}コイン ／ 💎 きょうかせき ${current.stones}こ</span>
            </div>` : ''}
          ${forgeCost ? `
            <div class="compare-grid">
              <div class="compare-box"><span>いまのランク</span><strong>${current.forgeRank}</strong></div>
              <div class="arrow">→</div>
              <div class="compare-box after"><span>つぎのランク</span><strong>${current.forgeRank + 1}</strong></div>
            </div>
            <p class="center cost-line"><strong>ひつようなもの：</strong> 💎 <ruby>強化石<rt>きょうかせき</rt></ruby> ${forgeCost}こ（いま ${current.stones}こ）</p>`
          : '<div class="unlock-banner">かじやランクはさいだいまであがっています！</div>'}
        </section>
      </div>
      <nav class="upgrade-action-bar" aria-label="かじやのそうさ">
        <button id="upgrade-home" class="btn">🏠 ホームへ</button>
        ${unlocked
          ? `<button id="forge-rank-up" class="btn btn-gold ${canForge ? 'enhance-ready' : ''}" ${canForge ? '' : 'disabled'}>
               ${forgeCost ? (canForge ? '🔨 かじやランクアップ！' : 'きょうかせきが たりないよ') : 'ランクMAX'}
             </button>`
          : `<button id="unlock-weapon" class="btn btn-gold ${canUnlock ? 'enhance-ready' : ''}" ${canUnlock ? '' : 'disabled'}>
               ${canUnlock ? `🔓 コイン${weapon.unlockCost}で かいほう！` : 'コインが たりないよ'}
             </button>`}
        <button id="upgrade-battle" class="btn btn-primary">⚔️ たたかいに いく</button>
      </nav>
      </div>`;

    const goHome = () => { Audio.click(); renderHome(); };
    document.getElementById('upgrade-back').addEventListener('click', goHome);
    document.getElementById('upgrade-home').addEventListener('click', goHome);
    document.getElementById('upgrade-battle').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      if (unlocked) {
        current.equippedWeaponId = weapon.id;
        persist();
      }
      renderHome();
    });
    screens.upgrade.querySelectorAll('[data-upgrade-weapon]').forEach((button) => {
      button.addEventListener('click', () => {
        upgradeWeaponId = button.dataset.upgradeWeapon;
        Audio.click();
        renderUpgrade();
      });
    });
    const equipButton = document.getElementById('equip-weapon');
    if (equipButton) {
      equipButton.addEventListener('click', () => {
        current.equippedWeaponId = weapon.id;
        persist(); Audio.click();
        renderUpgrade(`${weapon.name}をフリーバトルでつかうようにしました。`);
      });
    }
    const unlockButton = document.getElementById('unlock-weapon');
    if (unlockButton) {
      unlockButton.addEventListener('click', () => {
        if (current.unlockedWeapons[weapon.id] || current.coins < weapon.unlockCost) return;
        current.coins -= weapon.unlockCost;
        current.unlockedWeapons[weapon.id] = true;
        current.equippedWeaponId = weapon.id;
        persist();
        Audio.levelUp();
        renderUpgrade(null, {
          title: `${weapon.name}を かいほうした！`,
          detail: 'ぼうけんのぶきこうほと フリーバトルに とうじょうするよ。'
        });
      });
    }
    const forgeButton = document.getElementById('forge-rank-up');
    if (forgeButton) {
      forgeButton.addEventListener('click', () => {
        const cost = Logic.forgeRankCost(current.forgeRank);
        if (!cost || current.stones < cost) return;
        current.stones -= cost;
        current.forgeRank = Math.min(5, current.forgeRank + 1);
        persist();
        Audio.enhance();
        renderUpgrade(null, {
          title: `かじやランク ${current.forgeRank} になった！`,
          detail: 'ぼうけんのぶきこうほが よくなったよ。'
        });
      });
    }
    showScreen('upgrade');
    if (success && window.innerWidth < 900) {
      window.requestAnimationFrame(() => {
        const banner = screens.upgrade.querySelector('.enhance-success');
        if (banner) banner.scrollIntoView({ block: 'center', behavior: current.settings.animation ? 'smooth' : 'auto' });
      });
    }
  }

  function dotsHtml(count, second) {
    return `<span class="dot-group ${second ? 'second' : ''}" aria-hidden="true">${'<span class="dot"></span>'.repeat(count)}</span>`;
  }

  function renderBattle() {
    const current = profile();
    const enemy = battle.enemy;
    const weapon = battle.weapon;
    const hpRatio = Math.max(0, battle.enemyHp / enemy.maxHp * 100);
    screens.battle.innerHTML = `
      <div class="battle-wrap">
        <section class="battle-stage" aria-label="バトルがめん">
          <div class="battle-top">
            <div class="enemy-status">
              <div class="enemy-name" id="battle-title">${enemy.name}</div>
              <div class="hp-track"><div id="enemy-hp-fill" class="hp-fill" style="width:${hpRatio}%"></div></div>
              <div class="hp-text">HP <span id="enemy-hp-text">${battle.enemyHp}</span> / ${enemy.maxHp}</div>
            </div>
            <button id="quit-battle" class="btn btn-ghost btn-small">${battle.mode === 'adventure' ? 'マップへ' : 'ホームへ'}</button>
          </div>
          <div class="battle-field" id="battle-field">
            <span class="round-label">ラウンド ${battle.round}</span>
            ${battle.mode === 'adventure' ? `<span class="adventure-battle-chip">${battle.node.icon} ${escapeHtml(battle.node.label)}${profile().adventure && profile().adventure.items.barrier ? ` ／ 🛡️ バリア ${profile().adventure.items.barrier}` : ''}</span>` : ''}
            <span class="battle-weapon-chip">${weapon.icon} ${escapeHtml(weapon.name)} ${rarityStars(battle.rarity)}</span>
            <div class="battle-enemy ${battle.mode === 'adventure' ? 'adventure-enemy-' + battle.node.type : ''}" id="battle-enemy">${Art.enemySVG(enemy.id)}</div>
            <div class="battle-hero" id="battle-hero">
              ${Art.heroSVG(weapon.id, { rarity: battle.rarity, uid: 'battle-hero' })}
              <div id="hero-barrier" class="hero-barrier" ${battle.mode === 'adventure' && profile().adventure && profile().adventure.items.barrier ? '' : 'hidden'} aria-hidden="true"></div>
              <div id="weapon-effect" class="weapon-effect ${weaponEffectClass(weapon.id)} stage-0" aria-hidden="true">
                <span class="effect-core"></span><span class="effect-arc arc-a"></span><span class="effect-arc arc-b"></span><span class="effect-arc arc-c"></span>
              </div>
            </div>
            <div class="combo-badge" id="combo-badge"><span>コンボ</span><strong id="combo-count">0</strong><span id="special-ready" class="special-ready" hidden></span></div>
          </div>
        </section>
        <section class="panel question-panel" aria-label="たしざんのもんだい">
          <div id="battle-feedback" class="feedback" aria-live="polite">こたえを えらぼう！</div>
          <div id="problem" class="problem"></div>
          <div id="dots" class="dots-row"></div>
          <div id="choices" class="choices"></div>
        </section>
      </div>`;
    document.getElementById('quit-battle').addEventListener('click', quitBattle);
    showScreen('battle');
    updateComboBadge(false);
    renderQuestion();
  }

  function comboEffectStage(combo) {
    if (combo >= 10) return 3;
    if (combo >= 5) return 2;
    if (combo >= 3) return 1;
    return 0;
  }

  function weaponEffectClass(weaponId) {
    if (weaponId === 'thunder_hammer') return 'thunder-effect';
    if (weaponId === 'ice_lance') return 'ice-effect';
    if (weaponId === 'star_staff') return 'star-effect';
    return 'flame-effect';
  }

  function weaponGrowthTier() {
    if (!battle) return 0;
    if (battle.rarity >= 4) return 2;
    if (battle.rarity >= 2) return 1;
    return 0;
  }

  function updateWeaponEffect() {
    const effect = document.getElementById('weapon-effect');
    const special = document.getElementById('special-ready');
    if (!effect || !battle) return;
    const stage = comboEffectStage(battle.combo);
    effect.className = `weapon-effect ${weaponEffectClass(battle.weapon.id)} stage-${stage} growth-${weaponGrowthTier()}`;
    if (special) {
      let label = '';
      if (battle.weapon.id === 'flame_sword' && battle.combo >= 5) label = '🔥 ほのおボーナス OK！';
      if (battle.weapon.id === 'thunder_hammer' && battle.combo >= 10) label = '⚡ 1.5ばい OK！';
      if (battle.weapon.id === 'ice_lance' && battle.combo >= 3) label = '❄️ こおりのつらら OK！';
      if (battle.weapon.id === 'star_staff' && battle.combo >= 3) label = '⭐ ほしが あつまってきた！';
      special.textContent = label;
      special.hidden = !label;
    }
  }

  function updateComboBadge(pop) {
    const badge = document.getElementById('combo-badge');
    const count = document.getElementById('combo-count');
    if (!badge || !count || !battle) return;
    count.textContent = String(battle.combo);
    badge.classList.remove('aura-1', 'aura-2', 'aura-3', 'combo-pop');
    if (battle.combo >= 10) badge.classList.add('aura-3');
    else if (battle.combo >= 5) badge.classList.add('aura-2');
    else if (battle.combo >= 3) badge.classList.add('aura-1');
    updateWeaponEffect();
    if (pop && profile().settings.animation) {
      void badge.offsetWidth;
      badge.classList.add('combo-pop');
    }
  }

  function setFeedback(text, kind) {
    const feedback = document.getElementById('battle-feedback');
    if (!feedback) return;
    feedback.textContent = text;
    feedback.className = `feedback ${kind || ''}`;
  }

  function renderQuestion() {
    if (!battle) return;
    const question = battle.question;
    document.getElementById('problem').textContent = `${question.a} + ${question.b} = ?`;
    document.getElementById('dots').innerHTML = question.showDots
      ? `${dotsHtml(question.a, false)}<span class="dot-plus">+</span>${dotsHtml(question.b, true)}`
      : '';
    const choices = document.getElementById('choices');
    choices.innerHTML = question.choices.map((choice) =>
      `<button class="choice-btn" data-choice="${choice}" aria-label="こたえ ${choice}">${choice}</button>`).join('');
    choices.querySelectorAll('[data-choice]').forEach((button) => {
      button.addEventListener('click', () => answerQuestion(Number(button.dataset.choice), button));
    });
  }

  function nextQuestion() {
    battle.previousQuestion = battle.question;
    battle.question = Logic.generateQuestion(battle.enemy.difficulty, Math.random, battle.previousQuestion);
    battle.locked = false;
    setFeedback('こたえを えらぼう！', '');
    renderQuestion();
  }

  function spawnSparkles() {
    if (!profile().settings.animation) return;
    const field = document.getElementById('battle-field');
    if (!field) return;
    for (let i = 0; i < 7; i += 1) {
      const particle = document.createElement('span');
      particle.className = 'sparkle-particle';
      particle.style.left = `${42 + Math.random() * 22}%`;
      particle.style.top = `${38 + Math.random() * 28}%`;
      particle.style.setProperty('--dx', `${-90 + Math.random() * 70}px`);
      particle.style.setProperty('--dy', `${-70 + Math.random() * 55}px`);
      field.appendChild(particle);
      window.setTimeout(() => particle.remove(), 700);
    }
  }

  function spawnWeaponParticles(burst) {
    if (!battle || !profile().settings.animation) return;
    const field = document.getElementById('battle-field');
    if (!field) return;
    const stage = comboEffectStage(battle.combo);
    const growth = weaponGrowthTier();
    const count = (burst ? 16 : 7) + stage * 3 + growth * 3;
    const particleKind = { thunder_hammer: 'thunder', ice_lance: 'ice', star_staff: 'star' }[battle.weapon.id] || 'flame';
    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement('span');
      particle.className = `weapon-particle ${particleKind}-particle`;
      // Particles start around the combo badge / lower field and gather
      // toward the weapon held on the left side of the hero image.
      const startX = 30 + Math.random() * 38;
      const startY = 42 + Math.random() * 42;
      const targetX = 10 + Math.random() * 8;
      const targetY = 18 + Math.random() * 26;
      particle.style.left = `${startX}%`;
      particle.style.top = `${startY}%`;
      particle.style.setProperty('--dx', `${(targetX - startX) * 3.2}px`);
      particle.style.setProperty('--dy', `${(targetY - startY) * 2.6}px`);
      particle.style.setProperty('--particle-size', `${7 + Math.random() * (7 + stage * 2 + growth * 2)}px`);
      particle.style.animationDelay = `${Math.random() * 0.12}s`;
      field.appendChild(particle);
      window.setTimeout(() => particle.remove(), 900);
    }
  }

  function startBattle(enemyId) {
    const current = profile();
    const enemy = Data.enemyById(enemyId);
    if (!current.unlocked[enemy.id]) {
      showToast('このてきには まだ あえないよ。');
      return;
    }
    current.records.totalBattles += 1;
    persist();
    battle = {
      mode: 'free',
      node: null,
      enemy,
      weapon: Data.weaponById(current.equippedWeaponId),
      rarity: Logic.standardRarity(current.forgeRank),
      enemyHp: enemy.maxHp,
      round: 1,
      combo: 0,
      roundStartCombo: 0,
      restBonus: 0,
      maxCombo: 0,
      correct: 0,
      misses: 0,
      totalDamage: 0,
      reachedTenCombo: false,
      bestComboBefore: current.records.bestCombo,
      question: null,
      previousQuestion: null,
      locked: false,
      timerId: null,
      roundStartedAt: 0,
      pausedAt: null,
      pausedTotal: 0,
      finished: false
    };
    battle.question = Logic.generateQuestion(enemy.difficulty, Math.random, null);
    renderBattle();
    startRoundTimer();
  }

  function startRoundTimer() {
    stopRoundTimer();
    battle.roundStartedAt = performance.now();
    battle.pausedAt = null;
    battle.pausedTotal = 0;
    battle.timerId = window.setInterval(checkRoundTimer, 100);
  }

  function stopRoundTimer() {
    if (battle && battle.timerId) window.clearInterval(battle.timerId);
    if (battle) battle.timerId = null;
  }

  function elapsedMs() {
    if (!battle) return 0;
    const now = battle.pausedAt || performance.now();
    return now - battle.roundStartedAt - battle.pausedTotal;
  }

  function pauseTimer() {
    if (battle && !battle.pausedAt && battle.timerId) battle.pausedAt = performance.now();
  }

  function resumeTimer() {
    if (battle && battle.pausedAt) {
      battle.pausedTotal += performance.now() - battle.pausedAt;
      battle.pausedAt = null;
    }
  }

  function checkRoundTimer() {
    if (!battle || battle.locked || battle.pausedAt || battle.finished) return;
    if (elapsedMs() >= BATTLE_LIMIT_MS) {
      battle.locked = true;
      setFeedback('チャージ かんりょう！ こうげき！', 'good');
      window.setTimeout(() => performAttack(Logic.attackComboForTimeUp(battle.combo)), 450);
    }
  }

  function answerQuestion(choice, button) {
    if (!battle || battle.locked || battle.finished) return;
    battle.locked = true;
    const question = battle.question;
    const buttons = Array.from(document.querySelectorAll('.choice-btn'));
    buttons.forEach((item) => { item.disabled = true; });

    if (choice === question.answer) {
      battle.combo += 1;
      battle.correct += 1;
      battle.maxCombo = Math.max(battle.maxCombo, battle.combo);
      if (battle.combo >= 10) battle.reachedTenCombo = true;
      button.classList.add('correct');
      updateComboBadge(true);
      spawnSparkles();
      spawnWeaponParticles(false);
      Audio.correct(battle.combo);
      const messages = battle.weapon.id === 'flame_sword' && battle.combo === 5
        ? '🔥 5コンボ！ ほのおボーナスOK！'
        : battle.weapon.id === 'thunder_hammer' && battle.combo === 10
          ? '⚡ 10コンボ！ 1.5ばいOK！'
          : battle.weapon.id === 'ice_lance' && battle.combo === 3
            ? '❄️ 3コンボ！ こおりのつららOK！'
            : battle.combo >= 10
              ? 'すごい！ 10コンボいじょう！'
              : battle.combo >= 5
                ? ({ flame_sword: 'ほのおがおおきくなってきた！', thunder_hammer: 'でんきがバチバチしてきた！', ice_lance: 'こおりが きらきらしてきた！', star_staff: 'ほしが たくさん あつまった！' })[battle.weapon.id]
                : battle.combo >= 3
                  ? ({ flame_sword: 'ひのこがけんにあつまってきた！', thunder_hammer: 'ひばながハンマーにあつまってきた！', ice_lance: 'こおりの かけらがあつまってきた！', star_staff: 'ほしがあつまってきた！' })[battle.weapon.id]
                  : 'せいかい！';
      setFeedback(messages, 'good');
      window.setTimeout(() => {
        if (!battle || battle.finished) return;
        if (elapsedMs() >= BATTLE_LIMIT_MS) {
          setFeedback('チャージ かんりょう！ こうげき！', 'good');
          window.setTimeout(() => performAttack(Logic.attackComboForTimeUp(battle.combo)), 350);
        } else {
          nextQuestion();
        }
      }, 340);
    } else {
      battle.misses += 1;
      button.classList.add('wrong');
      const correctButton = buttons.find((item) => Number(item.dataset.choice) === question.answer);
      if (correctButton) correctButton.classList.add('correct');
      const adventure = battle.mode === 'adventure' ? profile().adventure : null;
      if (adventure && adventure.items.barrier > 0) {
        adventure.items.barrier -= 1;
        persist();
        Audio.miss();
        setFeedback(`おしい！ こたえは ${question.answer} だよ。🛡️ バリアがまもってくれた！ まちがえても だいじょうぶ。コンボはそのままつづけよう。`, 'gentle');
        const chip = document.querySelector('.adventure-battle-chip');
        if (chip) chip.textContent = `${battle.node.icon} ${battle.node.label}${adventure.items.barrier ? ` ／ 🛡️ バリア ${adventure.items.barrier}` : ''}`;
        const barrier = document.getElementById('hero-barrier');
        if (barrier && !adventure.items.barrier) barrier.hidden = true;
        pauseTimer();
        window.setTimeout(() => {
          if (!battle || battle.finished) return;
          nextQuestion();
          resumeTimer();
        }, 1400);
        return;
      }
      Audio.miss();
      setFeedback(`おしい！ こたえは ${question.answer} だよ。`, 'gentle');
      const attackCombo = Logic.attackComboForMiss(battle.combo);
      window.setTimeout(() => performAttack(attackCombo), 1150);
    }
  }

  function performAttack(attackCombo) {
    if (!battle || battle.finished) return;
    stopRoundTimer();
    battle.locked = true;
    const current = profile();
    const damage = Logic.calculateDamage({
      weapon: battle.weapon,
      rarity: battle.rarity,
      combo: attackCombo,
      difficulty: battle.enemy.difficulty
    });
    battle.totalDamage += damage;
    battle.enemyHp = Math.max(0, battle.enemyHp - damage);

    const field = document.getElementById('battle-field');
    const hero = document.getElementById('battle-hero');
    const enemyElement = document.getElementById('battle-enemy');
    const effect = document.createElement('div');
    effect.className = battle.weapon.id === 'thunder_hammer' ? 'attack-lightning' : battle.weapon.id === 'star_staff' ? 'attack-stars' : 'attack-slash';
    field.appendChild(effect);
    const damageElement = document.createElement('div');
    damageElement.className = 'damage-number';
    damageElement.textContent = String(damage);
    field.appendChild(damageElement);
    if (current.settings.animation) {
      hero.classList.add('hero-attack');
      enemyElement.classList.add('enemy-hit');
    }
    setFeedback(`${attackCombo}コンボで ${damage}ダメージ！`, 'good');
    const hpTextNow = document.getElementById('enemy-hp-text');
    if (hpTextNow) hpTextNow.textContent = String(battle.enemyHp);
    Audio.attack(battle.weapon.id);
    spawnSparkles();
    spawnWeaponParticles(true);

    window.setTimeout(() => {
      const hpFill = document.getElementById('enemy-hp-fill');
      const hpText = document.getElementById('enemy-hp-text');
      if (hpFill) hpFill.style.width = `${Math.max(0, battle.enemyHp / battle.enemy.maxHp * 100)}%`;
      if (hpText) hpText.textContent = String(battle.enemyHp);
    }, 520);

    window.setTimeout(async () => {
      effect.remove();
      damageElement.remove();
      hero.classList.remove('hero-attack');
      enemyElement.classList.remove('enemy-hit');
      if (battle.enemyHp <= 0) {
        battle.finished = true;
        enemyElement.classList.add('enemy-defeated');
        spawnSparkles();
        Audio.victory();
        setFeedback(`やった！ ${battle.enemy.name}を たおした！`, 'good');
        window.setTimeout(finishVictory, current.settings.animation ? 1050 : 250);
      } else {
        await infoModal(
          'こうげき せいこう！',
          `${battle.enemy.name}のHPは あと <strong>${battle.enemyHp}</strong>。<br>つぎのラウンドに すすもう！`,
          'つぎのラウンドへ'
        );
        if (!battle || battle.finished) return;
        battle.round += 1;
        battle.combo = battle.roundStartCombo || 0;
        updateComboBadge(false);
        if (battle.combo > 0) setFeedback(`さいしょから コンボ${battle.combo}！ こたえを えらぼう！`, 'good');
        const roundLabel = document.querySelector('.round-label');
        if (roundLabel) roundLabel.textContent = `ラウンド ${battle.round}`;
        nextQuestion();
        startRoundTimer();
      }
    }, current.settings.animation ? 1450 : 500);
  }

  async function quitBattle() {
    if (!battle) return;
    pauseTimer();
    const isAdventure = battle.mode === 'adventure';
    const ok = await confirmModal(
      isAdventure ? 'マップへもどりますか？' : 'ホームへもどりますか？',
      isAdventure
        ? 'このてきとのたたかいはさいしょからやりなおしになります。ここまでにもらったごほうびとアイテムはのこります。'
        : 'このバトルのごほうびはまだもらえません。ぶきやコインはそのままのこります。',
      isAdventure ? 'マップへもどる' : 'ホームへもどる'
    );
    if (!ok) {
      resumeTimer();
      return;
    }
    stopRoundTimer();
    if (isAdventure && battle.restBonus && profile().adventure) {
      profile().adventure.items.nextStartCombo += battle.restBonus;
      persist();
    }
    battle = null;
    if (isAdventure) renderAdventure();
    else renderHome();
  }

  function finishVictory() {
    if (battle && battle.mode === 'adventure') {
      finishAdventureVictory();
      return;
    }
    const current = profile();
    const enemy = battle.enemy;
    const weapon = battle.weapon;
    const newBestCombo = battle.maxCombo > battle.bestComboBefore;
    const coins = enemy.coins;
    const stones = Logic.stoneReward(enemy, Math.random);
    const score = Logic.scoreForBattle({
      correct: battle.correct,
      maxCombo: battle.maxCombo,
      victory: true
    });
    const unlockedId = enemy.unlocks;
    const newlyUnlocked = unlockedId && !current.unlocked[unlockedId];

    recordWeaponUse(current, weapon.id, battle.rarity);
    current.coins += coins;
    current.stones += stones;
    current.records.totalWins += 1;
    current.records.bestCombo = Math.max(current.records.bestCombo, battle.maxCombo);
    current.records.bestScore = Math.max(current.records.bestScore, score);
    current.records.stageBest[enemy.id] = Math.max(current.records.stageBest[enemy.id] || 0, score);
    if (unlockedId) current.unlocked[unlockedId] = true;
    persist();

    const result = {
      enemy,
      weapon,
      rarity: battle.rarity,
      coins,
      stones,
      score,
      maxCombo: battle.maxCombo,
      correct: battle.correct,
      misses: battle.misses,
      rounds: battle.round,
      totalDamage: battle.totalDamage,
      newBestCombo,
      newlyUnlocked: newlyUnlocked ? Data.enemyById(unlockedId) : null,
      canUnlock: canUnlockAny(current),
      canForge: canForgeRankUp(current)
    };
    battle = null;
    renderResult(result);
  }

  function renderResult(result) {
    const current = profile();
    const entry = current.collection[result.weapon.id];
    screens.result.innerHTML = `
      <section class="panel result-hero">
       <div class="result-layout">
        <div class="result-left">
        <div class="victory-banner">
          <span class="victory-slash" aria-hidden="true"></span>
          <h1 class="victory-title" id="result-title"><ruby>勝利<rt>しょうり</rt></ruby>！</h1>
          <p class="victory-english">VICTORY</p>
        </div>
        <p class="result-enemy">やった！ <strong>${result.enemy.name}</strong>を たおした！</p>
        <div class="hero-art">${Art.heroSVG(result.weapon.id, { rarity: result.rarity, uid: 'result-hero' })}</div>
        <span class="equipped-label">${escapeHtml(result.weapon.name)} ${rarityStars(result.rarity)}</span>
        ${result.newlyUnlocked ? `<div class="unlock-banner">🔓 あたらしい てき「${result.newlyUnlocked.name}」に あえるようになった！</div>` : ''}
        ${result.newBestCombo ? '<div class="level-up-banner">⭐ じこベストコンボ こうしん！</div>' : ''}
        </div>
        <div class="result-right">
        <div class="reward-grid">
          <div class="reward-box"><span>コイン</span><strong>🪙 +${result.coins}</strong></div>
          <div class="reward-box"><span><ruby>強化石<rt>きょうかせき</rt></ruby></span><strong>💎 +${result.stones}</strong></div>
          <div class="reward-box"><span>スコア</span><strong>${result.score}</strong></div>
        </div>
        <p>さいだいコンボ <strong>${result.maxCombo}</strong> ／ せいかい <strong>${result.correct}</strong>もん ／ ラウンド <strong>${result.rounds}</strong></p>
        <h2>ぶきずかんに きろくしたよ</h2>
        <div class="exp-breakdown">
          <div>${result.weapon.icon} ${result.weapon.name}： つかったかいすう ${entry.used}かい</div>
          <div>さいこうレアリティ： ${rarityStars(entry.bestRarity)}</div>
          <div>ぼうけんクリア： ${entry.clears}かい</div>
        </div>
        ${result.canUnlock ? '<div class="unlock-banner">🔓 コインで あたらしいぶきを かいほうできるよ！</div>' : ''}
        ${result.canForge ? '<div class="unlock-banner">🔨 きょうかせきで かじやランクをあげられるよ！</div>' : ''}
        <div class="button-row result-actions">
          <button id="result-upgrade" class="btn btn-gold ${(result.canUnlock || result.canForge) ? 'enhance-ready' : ''}">🔨 かじや・ずかん</button>
          <button id="result-retry" class="btn btn-blue">もういちどたたかう</button>
          <button id="result-home" class="btn">ホームへ</button>
        </div>
        </div>
       </div>
      </section>`;
    document.getElementById('result-upgrade').addEventListener('click', () => {
      upgradeWeaponId = result.weapon.id;
      Audio.click();
      renderUpgrade();
    });
    document.getElementById('result-retry').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      selectedEnemyId = result.enemy.id;
      startBattle(result.enemy.id);
    });
    document.getElementById('result-home').addEventListener('click', () => {
      Audio.click();
      renderHome();
    });
    showScreen('result');
  }

  document.addEventListener('visibilitychange', () => {
    if (!battle) return;
    if (document.hidden) pauseTimer();
    else resumeTimer();
  });

  applySettings();
  if (profile()) renderHome();
  else renderProfiles();
})();
