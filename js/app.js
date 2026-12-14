(function () {
  'use strict';

  const Data = window.ComboData;
  const Logic = window.ComboLogic;
  const Storage = window.ComboStorage;
  const Audio = window.ComboAudio;
  const Art = window.ComboArt;
  const BATTLE_LIMIT_MS = 20000;

  let saveData = Storage.load(window.localStorage);
  let selectedEnemyId = 'slime';
  let upgradeWeaponId = null;
  let draftCandidates = null;
  let battle = null;
  let toastTimer = null;

  const screens = {
    profile: document.getElementById('screen-profile'),
    home: document.getElementById('screen-home'),
    free: document.getElementById('screen-free'),
    upgrade: document.getElementById('screen-upgrade'),
    zukan: document.getElementById('screen-zukan'),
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

  function unlockCostText(weapon) {
    const material = weapon.materialId ? Data.materialById(weapon.materialId) : null;
    return material
      ? `コイン${weapon.unlockCost}＋${material.icon}${material.name}${weapon.materialCost}こ`
      : `コイン${weapon.unlockCost}`;
  }

  function materialSummary(current) {
    return Data.MATERIALS.map((material) =>
      `<span class="resource-pill material-pill">${material.icon} ${material.name} ${Logic.materialCount(current, material.id)}</span>`).join('');
  }

  // Rarity-up / evolution celebration. Skippable by tapping anywhere;
  // it never rushes the calculation because it only appears between
  // battles, after a reward choice.
  function showEvolution(weapon, fromRarity, toRarity) {
    const evolved = Logic.evolutionStage(toRarity) > Logic.evolutionStage(fromRarity);
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop evolution-backdrop" role="presentation">
        <div class="evolution-card rarity-frame-${toRarity}" role="dialog" aria-modal="true" aria-label="レアリティアップ">
          <p class="evolution-title">${evolved ? '✨ しんかした！ ✨' : '★ レアリティアップ！ ★'}</p>
          <div class="evolution-art">${Art.heroSVG(weapon.id, { rarity: toRarity, uid: 'evolution-hero' })}</div>
          <p class="evolution-name">${weapon.icon} ${escapeHtml(weapon.name)}</p>
          <p class="evolution-stars">${rarityStars(fromRarity)} → ${rarityStars(toRarity)}</p>
          <button class="btn btn-primary" data-evolution-close>やったね！</button>
          <p class="muted small">タップでも とじられるよ</p>
        </div>
      </div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('.evolution-backdrop').addEventListener('click', close);
    const timer = window.setTimeout(close, 4000);
    root.querySelector('[data-evolution-close]').addEventListener('click', (event) => {
      event.stopPropagation();
      window.clearTimeout(timer);
      close();
    });
    root.querySelector('[data-evolution-close]').focus();
  }

  function weaponInstanceLabel(instance) {
    const weapon = Data.weaponById(instance.weaponId);
    return `${weapon.name} ${rarityStars(instance.rarity)}`;
  }

  function recordWeaponUse(current, weaponId, rarity) {
    const entry = current.collection[weaponId];
    if (!entry) return;
    entry.used += 1;
    const clamped = Logic.clampRarity(rarity);
    entry.bestRarity = Math.max(entry.bestRarity, clamped);
    if (!Array.isArray(entry.rarities)) entry.rarities = [false, false, false, false, false];
    entry.rarities[clamped - 1] = true;
  }

  function canUnlockAny(current) {
    return Data.WEAPONS.some((weapon) => Logic.canUnlockWeapon(current, weapon));
  }

  function canForgeRankUp(current) {
    const cost = Logic.forgeRankCost(current.forgeRank);
    return Boolean(cost && current.stones >= cost);
  }

  // Header wallet: coins and stones only. Area materials are shown
  // inside the forge screen, where they are actually spent.
  function resourceBar(current) {
    return `
      <div class="resource-bar" aria-label="もっているアイテム">
        <span class="resource-pill">🪙 コイン ${current.coins}</span>
        <span class="resource-pill">💎 <ruby>強化石<rt>きょうかせき</rt></ruby> ${current.stones}</span>
      </div>`;
  }

  function forgeMaterialBar(current) {
    return `
      <div class="resource-bar forge-material-bar" aria-label="エリアのそざい">
        ${materialSummary(current)}
      </div>`;
  }

  function areaRecord(current, areaId) {
    const areas = current.records.areas || {};
    return areas[areaId] || { clears: 0, bestStars: 0 };
  }

  function currentArea(current) {
    if (current.adventure) return Data.areaById(current.adventure.areaId);
    const selected = Data.areaById(current.selectedAreaId);
    return Logic.areaUnlocked(current, selected.id) ? selected : Data.AREAS[0];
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
    const adventureStep = current.adventure
      ? Math.min((current.adventure.history ? current.adventure.history.length : 0) + 1, 5)
      : 1;
    const area = currentArea(current);
    const areaButtons = Data.AREAS.map((item) => {
      const unlocked = Logic.areaUnlocked(current, item.id);
      const record = areaRecord(current, item.id);
      const isCurrent = current.adventure && current.adventure.areaId === item.id;
      const disabled = !unlocked || (current.adventure && !isCurrent);
      const note = !unlocked
        ? `🔒 ${item.id === 'cave' ? 'もりクリアでかいほう' : 'どうくつクリアでかいほう'}`
        : isCurrent
          ? 'とちゅうだよ'
          : record.clears
            ? `クリア ${record.clears}かい ${'🏅'.repeat(record.bestStars)}`
            : '';
      return `
            <button class="area-choice area-${item.theme} ${area.id === item.id ? 'selected' : ''} ${unlocked ? '' : 'area-locked'}"
              data-area="${item.id}" ${disabled ? 'disabled' : ''} aria-pressed="${area.id === item.id}">
              <span class="area-choice-icon" aria-hidden="true">${unlocked ? item.icon : '🔒'}</span>
              <strong>${item.shortName}</strong>
              <span class="area-choice-operation">${item.operationLabel}</span>
              <span class="area-choice-note">${escapeHtml(note)}</span>
            </button>`;
    }).join('');
    const collectedStars = Data.WEAPONS.reduce((sum, weapon) => {
      const entry = current.collection[weapon.id];
      return sum + (entry && Array.isArray(entry.rarities) ? entry.rarities.filter(Boolean).length : 0);
    }, 0);
    const totalStars = Data.WEAPONS.length * 5;

    screens.home.innerHTML = `
      <div class="home-shell">
      <div class="home-header">
      ${titleBlock()}
      <div class="home-tools">
        <span class="profile-chip">
          <span class="avatar-dot" style="background:${colorValue(current.color)}">★</span>
          ${colorLabel(current.color)}
        </span>
        ${resourceBar(current)}
        <button id="toggle-records" class="btn home-tool-button" aria-label="きろく">🏆<span>きろく</span></button>
        <button id="toggle-settings" class="btn home-tool-button" aria-label="せってい">⚙️<span>せってい</span></button>
      </div>
      </div>
      <div class="home-main">
        <section class="panel adventure-main-panel area-theme-${area.theme}" aria-labelledby="adventure-main-title">
          <div class="area-selector" role="group" aria-label="ぼうけんエリアをえらぶ">${areaButtons}
          </div>
          <div class="adventure-main-hero">
            <div class="hero-art home-hero-plain">${Art.heroPlain()}</div>
          </div>
          <div class="adventure-main-copy">
            <h2 class="adventure-main-title" id="adventure-main-title">${area.icon} ${area.name}</h2>
            <p class="adventure-operation-badge">${area.operationLabel}の ぼうけん</p>
            <p class="adventure-main-desc">${escapeHtml(area.description).replace(/\n/g, '<br>')}</p>
            <button id="start-adventure" class="btn btn-adventure adventure-start-button">${current.adventure
              ? `${area.icon} ぼうけんの つづき（${adventureStep}／5）`
              : `${area.icon} ぼうけん スタート！`}</button>
          </div>
          <div id="records-panel" class="home-popover" hidden>
            <button class="popover-close" data-close-popover="records-panel" aria-label="きろくをとじる">×</button>
            <h3>きろく</h3>
            <div class="records-grid">
              <div class="record-box"><span>じこベストコンボ</span><strong>${current.records.bestCombo}</strong></div>
              <div class="record-box"><span>じこベストスコア</span><strong>${current.records.bestScore}</strong></div>
              <div class="record-box"><span>バトルかいすう</span><strong>${current.records.totalBattles}</strong></div>
              <div class="record-box"><span>かったかいすう</span><strong>${current.records.totalWins}</strong></div>
              ${Data.AREAS.map((item) => {
                const record = areaRecord(current, item.id);
                return `<div class="record-box"><span>${item.icon} ${item.name}</span><strong>${record.clears ? `クリア ${record.clears}かい ${'🏅'.repeat(record.bestStars)}` : 'まだクリアしていないよ'}</strong></div>`;
              }).join('')}
            </div>
          </div>
          <div id="settings-panel" class="home-popover" hidden>
            <button class="popover-close" data-close-popover="settings-panel" aria-label="せっていをとじる">×</button>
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
            <p class="muted small" style="margin:12px 0 0;line-height:1.7">📱 ホームがめんに ついかすると、アプリみたいに あそべるよ。<br>iPhoneは きょうゆうメニューから「ホームがめんに ついか」、Androidは メニューから「アプリを インストール」か「ホームがめんに ついか」を えらんでね。</p>
            <p class="muted small" style="margin:12px 0 0;text-align:right">バージョン ${Data.APP_VERSION}</p>
          </div>
        </section>

        <nav class="home-entrances" aria-label="ホームのメニュー">
          <button id="open-upgrade" class="home-entrance home-entrance-forge ${forgeReady ? 'enhance-ready' : ''}">
            ${forgeReady ? '<span class="home-notice" aria-label="できることがあるよ">!</span>' : ''}
            <span class="home-entrance-icon" aria-hidden="true">🔨</span><strong>かじや</strong>
          </button>
          <button id="open-zukan" class="home-entrance home-entrance-zukan">
            <span class="home-entrance-icon" aria-hidden="true">📖</span><strong>ぶきずかん</strong>
            <span class="home-entrance-sub">★ ${collectedStars}／${totalStars}</span>
          </button>
          <button id="open-free" class="home-entrance home-entrance-free">
            <span class="home-entrance-icon" aria-hidden="true">⚔️</span><strong>フリーバトル</strong>
          </button>
        </nav>
      </div>
      </div>`;

    screens.home.querySelectorAll('[data-area]').forEach((button) => {
      button.addEventListener('click', () => {
        if (current.adventure) return;
        current.selectedAreaId = button.dataset.area;
        persist();
        Audio.unlock(); Audio.click();
        renderHome();
      });
    });
    document.getElementById('start-adventure').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      startOrResumeAdventure(area.id);
    });
    document.getElementById('open-upgrade').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      upgradeWeaponId = current.equippedWeaponId;
      renderUpgrade();
    });
    document.getElementById('open-free').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      renderFreeBattle();
    });
    document.getElementById('open-zukan').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      renderZukan();
    });
    const recordsPanel = document.getElementById('records-panel');
    const settingsPanel = document.getElementById('settings-panel');
    document.getElementById('toggle-records').addEventListener('click', () => {
      recordsPanel.hidden = !recordsPanel.hidden;
      if (!recordsPanel.hidden) settingsPanel.hidden = true;
    });
    document.getElementById('toggle-settings').addEventListener('click', () => {
      settingsPanel.hidden = !settingsPanel.hidden;
      if (!settingsPanel.hidden) recordsPanel.hidden = true;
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
    screens.home.querySelectorAll('[data-close-popover]').forEach((button) => {
      button.addEventListener('click', () => {
        document.getElementById(button.dataset.closePopover).hidden = true;
      });
    });
    showScreen('home');
  }

  // Free battle lives on its own screen so choosing a monster or weapon
  // never scrolls the home screen back to the top.
  function renderFreeBattle() {
    const current = profile();
    if (!current) { renderProfiles(); return; }
    applySettings();
    if (!current.unlocked[selectedEnemyId]) selectedEnemyId = 'slime';
    if (!current.unlockedWeapons[current.equippedWeaponId]) current.equippedWeaponId = 'flame_sword';
    const equipped = Data.weaponById(current.equippedWeaponId);
    const freeRarity = Logic.standardRarity(current.forgeRank);
    screens.free.innerHTML = `
      <div class="free-shell">
        <div class="top-bar free-top-bar">
          <h1 class="section-title free-battle-title" id="free-battle-title">⚔️ フリーバトル</h1>
          ${resourceBar(current)}
        </div>
        <section class="panel free-battle-panel" aria-label="フリーバトルのじゅんび">
          <p class="muted small free-battle-note">けいさんは ランダムだよ</p>
          <div class="enemy-grid free-enemy-grid">
            ${Data.ENEMIES.map((enemy) => {
              const unlocked = current.unlocked[enemy.id];
              return `
              <button class="enemy-card ${selectedEnemyId === enemy.id ? 'selected' : ''} ${unlocked ? '' : 'enemy-locked'}" data-enemy="${enemy.id}" ${unlocked ? '' : 'disabled'} aria-pressed="${selectedEnemyId === enemy.id}">
                <span class="enemy-art">${Art.enemyArt(enemy.id)}</span>
                <h3>${enemy.name}</h3>
                ${unlocked
                  ? `<span class="badge ${enemy.difficulty.toLowerCase()}">${enemy.difficultyLabel}</span>`
                  : '<span class="lock-note">🔒 まえのてきを<br>たおすと あえるよ</span>'}
                <p class="stat-line">HP ${enemy.maxHp}</p>
              </button>`;
            }).join('')}
          </div>
          <p class="free-weapon-selected" aria-live="polite">${escapeHtml(equipped.name)} ${rarityStars(freeRarity)}／こうげきりょく ${Logic.weaponAttack(equipped, freeRarity)}</p>
          <div class="free-weapon-strip" role="group" aria-label="フリーバトルのぶきをえらぶ">
            ${Data.WEAPONS.filter((weapon) => current.unlockedWeapons[weapon.id]).map((weapon) => `
              <button class="weapon-card free-weapon-chip ${current.equippedWeaponId === weapon.id ? 'selected' : ''}" data-weapon="${weapon.id}" aria-pressed="${current.equippedWeaponId === weapon.id}" aria-label="${escapeHtml(weapon.name)} ${rarityStars(freeRarity)}">
                <span class="weapon-art-box">${Art.weaponArt(weapon.id, { rarity: freeRarity })}</span>
                <h3>${weapon.name}</h3>
                <p class="level-stars">${rarityStars(freeRarity)}</p>
              </button>`).join('')}
          </div>
          <button id="start-battle" class="btn btn-primary free-start-button">⚔️ スタート</button>
        </section>
        <nav class="upgrade-action-bar free-action-bar" aria-label="フリーバトルのそうさ">
          <button id="free-home" class="btn">🏠 ホームへ</button>
        </nav>
      </div>`;
    screens.free.querySelectorAll('[data-enemy]').forEach((button) => {
      button.addEventListener('click', () => {
        selectedEnemyId = button.dataset.enemy;
        Audio.unlock(); Audio.click();
        renderFreeBattle();
      });
    });
    screens.free.querySelectorAll('[data-weapon]').forEach((button) => {
      button.addEventListener('click', () => {
        current.equippedWeaponId = button.dataset.weapon;
        persist();
        Audio.unlock(); Audio.click();
        renderFreeBattle();
      });
    });
    document.getElementById('start-battle').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      startBattle(selectedEnemyId);
    });
    document.getElementById('free-home').addEventListener('click', () => {
      Audio.click();
      renderHome();
    });
    showScreen('free');
    const weaponStrip = screens.free.querySelector('.free-weapon-strip');
    const selectedChip = weaponStrip && weaponStrip.querySelector('.free-weapon-chip.selected');
    if (weaponStrip && selectedChip) {
      requestAnimationFrame(() => {
        weaponStrip.scrollLeft = Math.max(0, selectedChip.offsetLeft - (weaponStrip.clientWidth - selectedChip.clientWidth) / 2);
      });
    }
  }

  function itemDefinition(itemId) {
    return Data.ADVENTURE_ITEMS.find((item) => item.id === itemId) || Data.ADVENTURE_ITEMS[0];
  }

  function adventureItemSummary(adventure) {
    const items = adventure.items;
    const parts = [];
    if (items.hintGlasses) parts.push(`👓 ヒントのめがね ${items.hintGlasses}こ`);
    if (items.startCombo) parts.push(`🔥 さいしょから コンボ${items.startCombo * 2}！`);
    if (items.nextStartCombo) parts.push(`🌙 つぎは さいしょから コンボ${items.nextStartCombo}！`);
    return parts.length ? parts.join(' ／ ') : 'まだアイテムはないよ。';
  }

  function startOrResumeAdventure(areaId) {
    const current = profile();
    if (!current) { renderProfiles(); return; }
    if (!current.adventure) {
      const area = Data.areaById(areaId || current.selectedAreaId);
      if (!Logic.areaUnlocked(current, area.id)) {
        showToast(area.unlockText || 'まだ いけないよ。');
        return;
      }
      current.selectedAreaId = area.id;
      current.adventure = {
        areaId: area.id,
        weapon: { weaponId: 'flame_sword', rarity: 1 },
        usedWeaponIds: [],
        map: Logic.generateAdventureMap(Math.random, area.id),
        stepIndex: 0,
        history: [],
        currentNodeId: null,
        phase: 'draft',
        draftCandidates: Logic.draftCandidates(current, Math.random, area.id),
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

  // One round map node. Reachable nodes glow, visited nodes turn green,
  // and nodes the chosen route has cut off are dimmed.
  const SCENE_ART = {
    river: '🌊', bigTree: '🌳', flowers: '🌸', hill: '⛰️',
    pond: '🪷', rocks: '🪨', meadow: '🌻', stump: '🪵', castle: '🏰',
    crystal: '💎', stalactite: '🪨', undergroundRiver: '🌊', caveMushroom: '🍄',
    bones: '🦴', torch: '🔥', gem: '💠', darkHole: '🕳️', crystalGate: '💎',
    lavaRiver: '🌋', obsidian: '⬛', ash: '🌫️', emberRock: '🔥',
    basalt: '🪨', smoke: '💨', magmaPool: '🫧', fireFlower: '🌺', volcanoPeak: '🌋'
  };

  function adventureMapNode(node, adventure, reachableNow, reachableEver) {
    const visited = adventure.history.includes(node.id);
    const isCurrent = adventure.currentNodeId === node.id;
    const canGo = adventure.phase === 'map' && reachableNow.has(node.id);
    const cutOff = !visited && !reachableEver.has(node.id);
    const stateClass = canGo ? 'reachable' : visited ? 'visited' : cutOff ? 'cut-off' : 'future';
    const art = `<span class="map-node-art">${Art.nodeArtSVG(node)}</span>`;
    return `
      <button class="map-node ${node.type} ${stateClass}" data-adventure-node="${node.id}"
        style="--x:${node.pos.x}%;--y:${node.pos.y}%;--mx:${node.pos.mx}%;--my:${node.pos.my}%"
        ${canGo ? '' : 'disabled'}
        aria-label="${escapeHtml(node.label)} ${escapeHtml(node.description)}">
        ${isCurrent ? '<span class="map-hero-marker" aria-hidden="true">🧭</span>' : ''}
        <span class="map-scene scene-${escapeHtml(node.scene || 'meadow')}" aria-hidden="true">${SCENE_ART[node.scene] || '🌿'}</span>
        <span class="map-node-circle">${art}</span>
        <span class="map-node-label">${escapeHtml(node.label)}</span>
        <span class="map-node-desc">${escapeHtml(node.description)}</span>
        ${visited ? '<span class="map-node-mark">✓ すすんだ</span>' : ''}
      </button>`;
  }

  function adventureMapHtml(adventure) {
    const reachableNow = new Set(Logic.reachableNodeIds(adventure.map, adventure.currentNodeId));
    const reachableEver = Logic.reachableFromNow(adventure.map, adventure.currentNodeId);
    const byId = new Map(adventure.map.flat().map((node) => [node.id, node]));
    const startPos = { x: 2.5, y: 50, mx: 50, my: 2.5 };
    let desktopLines = '';
    let mobileLines = '';
    const addLine = (from, to, cls) => {
      // Glow is a wide translucent underlay stroke instead of an SVG
      // drop-shadow filter, which is expensive on low-end tablet GPUs.
      if (cls) {
        desktopLines += `<line class="path-glow ${cls}" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" vector-effect="non-scaling-stroke"/>`;
        mobileLines += `<line class="path-glow ${cls}" x1="${from.mx}" y1="${from.my}" x2="${to.mx}" y2="${to.my}" vector-effect="non-scaling-stroke"/>`;
      }
      desktopLines += `<line class="path-line ${cls}" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" vector-effect="non-scaling-stroke"/>`;
      mobileLines += `<line class="path-line ${cls}" x1="${from.mx}" y1="${from.my}" x2="${to.mx}" y2="${to.my}" vector-effect="non-scaling-stroke"/>`;
    };
    // Start marker into the first layer.
    (adventure.map[0] || []).forEach((node) => {
      const cls = adventure.history.length
        ? (adventure.history[0] === node.id ? 'chosen-path' : '')
        : 'next-path';
      addLine(startPos, node.pos, cls);
    });
    adventure.map.flat().forEach((node) => {
      node.next.forEach((nextId) => {
        const to = byId.get(nextId);
        if (!to) return;
        const walked = adventure.history.includes(node.id) && adventure.history.includes(nextId);
        const isNext = adventure.phase === 'map'
          && adventure.currentNodeId === node.id && reachableNow.has(nextId);
        addLine(node.pos, to.pos, walked ? 'chosen-path' : isNext ? 'next-path' : '');
      });
    });
    const currentNode = byId.get(adventure.currentNodeId);
    const heroPos = currentNode ? currentNode.pos : startPos;
    // The hero walks in from the previous stop; footprints mark the
    // route already travelled.
    const historyNodes = adventure.history.map((id) => byId.get(id)).filter(Boolean);
    const previousNode = historyNodes.length >= 2 ? historyNodes[historyNodes.length - 2] : null;
    const fromPos = historyNodes.length ? (previousNode ? previousNode.pos : startPos) : heroPos;
    let footprints = '';
    const walkedStops = [startPos, ...historyNodes.map((node) => node.pos)];
    for (let i = 0; i < walkedStops.length - 1; i += 1) {
      const a = walkedStops[i];
      const b = walkedStops[i + 1];
      [0.32, 0.58, 0.82].forEach((t, index) => {
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t;
        const mx = a.mx + (b.mx - a.mx) * t;
        const my = a.my + (b.my - a.my) * t;
        footprints += `<span class="map-footprint ${index % 2 ? 'step-b' : 'step-a'}" style="--x:${x}%;--y:${y}%;--mx:${mx}%;--my:${my}%" aria-hidden="true">👣</span>`;
      });
    }
    const progress = currentNode ? currentNode.layer + 1 : 0;
    const area = Data.areaById(adventure.areaId);
    return `
      <div class="adventure-terrain terrain-${area.theme} terrain-progress-${progress}" role="group" aria-label="すすむみちをえらぶ">
        <span class="terrain-sky" aria-hidden="true"></span>
        <span class="terrain-castle" aria-hidden="true">${area.landmark}</span>
        <svg class="adventure-path path-desktop" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${desktopLines}</svg>
        <svg class="adventure-path path-mobile" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${mobileLines}</svg>
        ${footprints}
        <span class="map-start-marker" style="--x:${startPos.x}%;--y:${startPos.y}%;--mx:${startPos.mx}%;--my:${startPos.my}%" aria-hidden="true">🏁</span>
        ${adventure.map.flat().map((node) => adventureMapNode(node, adventure, reachableNow, reachableEver)).join('')}
        <span class="map-hero-pin" style="--x:${heroPos.x}%;--y:${heroPos.y}%;--mx:${heroPos.mx}%;--my:${heroPos.my}%;--from-x:${fromPos.x}%;--from-y:${fromPos.y}%;--from-mx:${fromPos.mx}%;--from-my:${fromPos.my}%" aria-hidden="true"><span class="map-hero-pin-inner">⭐</span></span>
      </div>`;
  }

  function draftPanel(adventure) {
    const count = adventure.draftCandidates.length;
    return `
      <section class="panel adventure-choice-panel draft-panel draft-stage" aria-labelledby="draft-title">
        <p class="draft-kicker">${Data.areaById(adventure.areaId).icon} ${Data.areaById(adventure.areaId).name} スタート！</p>
        <h2 class="section-title draft-title" id="draft-title">⚔️ ぼうけんの<ruby>武器<rt>ぶき</rt></ruby>を えらぼう！</h2>
        <p class="muted">ほしがおおいほど つよいよ</p>
        <div class="buff-choice-grid draft-grid draft-grid-${count}">
          ${adventure.draftCandidates.map((candidate, index) => {
            const weapon = Data.weaponById(candidate.weaponId);
            return `
            <button class="buff-card draft-card rarity-${candidate.rarity} rarity-frame-${candidate.rarity}" data-draft-choice="${index}">
              <span class="draft-weapon-art">${Art.weaponArt(weapon.id, { rarity: candidate.rarity })}</span>
              <strong>${weapon.icon} ${weapon.name}</strong>
              <span class="rarity-stars">${rarityStars(candidate.rarity)}</span>
              <span>こうげきりょく ${Logic.weaponAttack(weapon, candidate.rarity)}</span>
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
        <p class="muted">いまのぶき：${escapeHtml(weaponInstanceLabel(adventure.weapon))}（こうげきりょく ${currentAttack}）</p>
        <div class="buff-choice-grid">
          ${adventure.pendingChoices.map((choice, index) => {
            if (choice.kind === 'newWeapon') {
              const weapon = Data.weaponById(choice.weaponId);
              const attack = Logic.weaponAttack(weapon, choice.rarity);
              const arrow = attack > currentAttack ? '⬆ つよくなる' : attack < currentAttack ? '⬇ よわくなる' : '➡ おなじくらい';
              return `
              <button class="buff-card rarity-${choice.rarity} rarity-frame-${choice.rarity}" data-reward-choice="${index}">
                <span class="draft-weapon-art">${Art.weaponArt(weapon.id, { rarity: choice.rarity })}</span>
                <strong>あたらしいぶき</strong>
                <span>${weapon.icon} ${weapon.name}</span>
                <span class="rarity-stars">${rarityStars(choice.rarity)}</span>
                <span>こうげきりょく ${currentAttack} → ${attack}</span>
                <span class="buff-stacks">${arrow}</span>
                <span class="small">${escapeHtml(weapon.specialDescription)}</span>
              </button>`;
            }
            if (choice.kind === 'rarityUp') {
              const maxed = adventure.weapon.rarity >= Logic.areaRarityCap(adventure.areaId);
              const attack = Logic.weaponAttack(currentWeapon, choice.rarity);
              return `
              <button class="buff-card rarity-${choice.rarity} rarity-frame-${choice.rarity}" data-reward-choice="${index}">
                <span class="draft-weapon-art">${Art.weaponArt(currentWeapon.id, { rarity: choice.rarity })}</span>
                <strong>いまのぶきを きたえる</strong>
                <span>${currentWeapon.icon} ${currentWeapon.name}</span>
                <span class="rarity-stars reward-stars"><span>${rarityStars(adventure.weapon.rarity)}</span><span aria-hidden="true">→</span><span>${rarityStars(choice.rarity)}</span></span>
                <span>${maxed ? 'このエリアでは さいこうの★だよ' : `こうげきりょく ${currentAttack} → ${attack} ⬆`}</span>
              </button>`;
            }
            if (choice.kind === 'capReward') {
              return `
              <button class="buff-card rarity-${adventure.weapon.rarity} rarity-frame-${adventure.weapon.rarity}" data-reward-choice="${index}">
                <span class="buff-icon" aria-hidden="true">🪙💎</span>
                <strong>ごほうびをもらう</strong>
                <span>このエリアでは さいこうの★だよ</span>
                <span>コイン${choice.coins}こ＋きょうかせき${choice.stones}こ</span>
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

  function adventureHeader(current) {
    const area = Data.areaById(current.adventure ? current.adventure.areaId : current.selectedAreaId);
    return `
        <div class="adventure-header adventure-header-${area.theme}">
          <div>
            <h1 class="adventure-title" id="adventure-title">${area.icon} ${area.name}</h1>
          </div>
          <div class="adventure-header-actions">
            ${resourceBar(current)}
            <button id="adventure-home" class="btn btn-header-action btn-small">🏠 ホームへ<span class="btn-sub">つづきから さいかい</span></button>
            <button id="adventure-quit" class="btn btn-header-quit btn-small">🚪 おわる<span class="btn-sub">ごほうびは のこる</span></button>
          </div>
        </div>`;
  }

  function bindAdventureHeader(current) {
    document.getElementById('adventure-home').addEventListener('click', () => {
      Audio.click();
      persist();
      renderHome();
    });
    document.getElementById('adventure-quit').addEventListener('click', async () => {
      const ok = await confirmModal(
        'ぼうけんをおわりますか？',
        'ここまでにもらったコインと きょうかせきはのこります。ぶきとアイテムはリセットされます。つづきから さいかいしたいときは「いったんホームへ」をえらんでね。',
        'ぼうけんをおわる'
      );
      if (!ok) return;
      current.adventure = null;
      persist();
      Audio.click();
      renderHome();
      showToast('ぼうけんをおわりました。ごほうびはのこっています。');
    });
  }

  function renderAdventure() {
    const current = profile();
    if (!current || !current.adventure) { renderHome(); return; }
    applySettings();
    const adventure = current.adventure;
    const weapon = Data.weaponById(adventure.weapon.weaponId);

    // The draft is the next action at adventure start, so it owns the
    // whole stage instead of sitting under a clipped map.
    if (adventure.phase === 'draft') {
      screens.adventure.innerHTML = `
      <div class="adventure-shell draft-shell">
        ${adventureHeader(current)}
        ${draftPanel(adventure)}
      </div>`;
      bindAdventureHeader(current);
      screens.adventure.querySelectorAll('[data-draft-choice]').forEach((button) => {
        button.addEventListener('click', () => chooseDraftWeapon(Number(button.dataset.draftChoice)));
      });
      showScreen('adventure');
      return;
    }

    let rightPanel;
    if (adventure.phase === 'reward') {
      rightPanel = rewardPanel(current, adventure);
    } else if (adventure.phase === 'node' && adventure.lastNodeResult) {
      rightPanel = `
        <section class="panel adventure-choice-panel adventure-node-result" aria-labelledby="node-result-title">
          <div class="adventure-result-icon" aria-hidden="true">${adventure.lastNodeResult.type === 'treasure' ? '🎁' : '🌙'}</div>
          <div class="adventure-node-result-copy">
            <h2 class="section-title" id="node-result-title">${escapeHtml(adventure.lastNodeResult.title)}</h2>
            <p class="node-result-message">${escapeHtml(adventure.lastNodeResult.message)}</p>
          </div>
          <button id="adventure-continue" class="btn btn-primary adventure-continue-btn">つぎへ すすむ ➜</button>
        </section>`;
    } else {
      const progress = Math.min(adventure.history.length + 1, 5);
      rightPanel = `
          <section class="panel adventure-map-panel" aria-label="ぼうけんマップ">
            <div class="adventure-map-head">
              <h2 class="section-title">ぼうけんマップ</h2>
              <span class="badge normal">${progress}／5</span>
            </div>
            ${adventureMapHtml(adventure)}
            <p class="muted small center adventure-map-hint">ひかっている まるを おして すすもう</p>
          </section>`;
    }

    screens.adventure.innerHTML = `
      <div class="adventure-shell">
        ${adventureHeader(current)}
        <div class="adventure-layout">
          <section class="panel adventure-hero-panel" aria-label="しゅじんこうとぶき">
            <div class="hero-art">${Art.heroSVG(weapon.id, { rarity: adventure.weapon.rarity, uid: 'adventure-hero' })}</div>
            <span class="equipped-label">${escapeHtml(weapon.name)} ${rarityStars(adventure.weapon.rarity)}</span>
            <p class="stat-line">こうげきりょく ${Logic.weaponAttack(weapon, adventure.weapon.rarity)}</p>
            <div class="adventure-buff-box">
              <strong>もっているアイテム</strong>
              <p>${escapeHtml(adventureItemSummary(adventure))}</p>
            </div>
            <p class="muted small">ここまで：🪙 ${adventure.totals.coins} ／ 💎 ${adventure.totals.stones}<br>
            ミス ${adventure.misses}かい ／ さいだいコンボ ${adventure.maxCombo}</p>
          </section>
          ${rightPanel}
        </div>
      </div>`;

    bindAdventureHeader(current);
    screens.adventure.querySelectorAll('[data-adventure-node]').forEach((button) => {
      button.addEventListener('click', () => chooseAdventureNode(button.dataset.adventureNode));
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

  function chooseAdventureNode(nodeId) {
    const current = profile();
    const adventure = current && current.adventure;
    if (!adventure || adventure.phase !== 'map') return;
    if (!Logic.reachableNodeIds(adventure.map, adventure.currentNodeId).includes(nodeId)) return;
    const node = Logic.mapNodeById(adventure.map, nodeId);
    if (!node) return;
    Audio.unlock(); Audio.click();

    if (node.type === 'treasure' || node.type === 'rest') {
      adventure.history.push(node.id);
      adventure.currentNodeId = node.id;
      adventure.stepIndex = Math.min(4, node.layer + 1);
      if (node.type === 'treasure') {
        // The main treasure reward is usable right away; coins/stones are a bonus.
        let mainReward;
        if (adventure.weapon.rarity < Logic.areaRarityCap(adventure.areaId)) {
          const beforeRarity = adventure.weapon.rarity;
          adventure.weapon.rarity += 1;
          recordWeaponUse(current, adventure.weapon.weaponId, adventure.weapon.rarity);
          window.setTimeout(() => showEvolution(Data.weaponById(adventure.weapon.weaponId), beforeRarity, adventure.weapon.rarity), 350);
          mainReward = `ほしのかけらで ${weaponInstanceLabel(adventure.weapon)} に なった！`;
        } else {
          adventure.items.hintGlasses += 1;
          adventure.items.nextStartCombo += 2;
          mainReward = '👓 ヒントのめがねを 1こ もらったよ\n⭐ つぎのたたかいは さいしょから コンボ2！';
        }
        grantAdventureRewards(current, adventure, { coins: node.coins, stones: node.stones });
        adventure.lastNodeResult = {
          type: 'treasure',
          title: 'たからばこを あけた！',
          message: `${mainReward}\nおまけに コイン${node.coins}こと きょうかせき${node.stones}こも てにいれたよ。`
        };
        Audio.enhance();
      } else {
        adventure.items.hintGlasses += 1;
        adventure.items.nextStartCombo += 2;
        adventure.lastNodeResult = {
          type: 'rest',
          title: Data.areaById(adventure.areaId).restTitle,
          message: '👓 ヒントのめがねを 1こ もらったよ\n⭐ つぎのたたかいは さいしょから コンボ2！'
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
    } else if (choice.kind === 'capReward') {
      grantAdventureRewards(current, adventure, { coins: choice.coins || 30, stones: choice.stones || 1 });
      showToast(`コイン${choice.coins || 30}こと きょうかせき${choice.stones || 1}こ もらったよ！`);
    } else if (choice.kind === 'rarityUp') {
      if (adventure.weapon.rarity >= Logic.areaRarityCap(adventure.areaId)) {
        grantAdventureRewards(current, adventure, { coins: 30, stones: 1 });
        showToast('このエリアでは さいこうの★！ コインと きょうかせきを もらったよ！');
      } else {
        const beforeRarity = adventure.weapon.rarity;
        adventure.weapon.rarity = choice.rarity;
        recordWeaponUse(current, adventure.weapon.weaponId, choice.rarity);
        showToast(`${weaponInstanceLabel(adventure.weapon)}に きたえたよ！`);
        window.setTimeout(() => showEvolution(Data.weaponById(adventure.weapon.weaponId), beforeRarity, choice.rarity), 350);
      }
    } else {
      const item = itemDefinition(choice.itemId);
      if (choice.itemId === 'hintGlasses') adventure.items.hintGlasses += 1;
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
    return {
      id: node.enemyId,
      artId: node.artId || node.enemyId,
      name: node.enemyName,
      difficulty: node.difficulty || 'EASY',
      maxHp: node.maxHp,
      coins: node.coins,
      stonesMin: node.stones,
      stonesMax: node.stones,
      unlocks: node.unlocks || null
    };
  }

  function startAdventureBattle(node) {
    const current = profile();
    const adventure = current.adventure;
    const enemy = adventureEnemyForNode(node);
    current.records.totalBattles += 1;
    adventure.totals.battles += 1;
    const restBonus = adventure.items.nextStartCombo || 0;
    adventure.items.nextStartCombo = 0;
    const hint = adventure.items.hintGlasses > 0;
    if (hint) adventure.items.hintGlasses -= 1;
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
      hint,
      maxCombo: startCombo,
      correct: 0,
      misses: 0,
      missedThisRound: false,
      totalDamage: 0,
      reachedTenCombo: startCombo >= 10,
      bestComboBefore: current.records.bestCombo,
      question: null,
      previousQuestion: null,
      questionSpec: Logic.questionSpecForArea(adventure.areaId, node.type),
      locked: false,
      timerId: null,
      roundStartedAt: 0,
      pausedAt: null,
      pausedTotal: 0,
      finished: false
    };
    battle.question = Logic.generateQuestion(enemy.difficulty, Math.random, null, battle.questionSpec);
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
    adventure.currentNodeId = node.id;
    adventure.stepIndex = Math.min(4, node.layer + 1);

    const score = Logic.scoreForBattle({ correct: battle.correct, maxCombo: battle.maxCombo, victory: true });
    current.records.totalWins += 1;
    current.records.bestCombo = Math.max(current.records.bestCombo, battle.maxCombo);
    current.records.bestScore = Math.max(current.records.bestScore, score);
    current.records.stageBest[battle.enemy.id] = Math.max(current.records.stageBest[battle.enemy.id] || 0, score);
    if (battle.enemy.unlocks) current.unlocked[battle.enemy.unlocks] = true;
    recordWeaponUse(current, weapon.id, adventure.weapon.rarity);

    grantAdventureRewards(current, adventure, { coins: node.coins, stones: node.stones });

    if (!isBoss) {
      adventure.pendingChoices = Logic.rewardChoices(adventure.weapon, current, node.type === 'strong', Math.random, adventure.areaId);
      adventure.phase = 'reward';
      battle = null;
      persist();
      renderAdventure();
      return;
    }

    const bossMaterial = Logic.grantBossMaterial(current, adventure.areaId);
    const stars = Logic.adventureStars(adventure.misses);
    const area = Data.areaById(adventure.areaId);
    const areaIndex = Data.AREAS.findIndex((item) => item.id === area.id);
    const nextArea = Data.AREAS[areaIndex + 1] || null;
    const nextAreaWasUnlocked = nextArea ? Logic.areaUnlocked(current, nextArea.id) : true;
    if (!current.records.areas) current.records.areas = {};
    if (!current.records.areas[area.id]) current.records.areas[area.id] = { clears: 0, bestStars: 0 };
    current.records.areas[area.id].clears += 1;
    current.records.areas[area.id].bestStars = Math.max(current.records.areas[area.id].bestStars, stars);
    current.records.adventureClears = (current.records.adventureClears || 0) + 1;
    current.records.adventureBestStars = Math.max(current.records.adventureBestStars || 0, stars);
    const newlyUnlockedArea = nextArea && !nextAreaWasUnlocked && Logic.areaUnlocked(current, nextArea.id)
      ? nextArea
      : null;
    adventure.usedWeaponIds.forEach((weaponId) => {
      if (current.collection[weaponId]) current.collection[weaponId].clears += 1;
    });
    const result = {
      areaId: area.id,
      newlyUnlockedArea,
      weapon,
      rarity: adventure.weapon.rarity,
      stars,
      misses: adventure.misses,
      correct: adventure.correct,
      maxCombo: adventure.maxCombo,
      totals: Object.assign({}, adventure.totals),
      usedWeaponIds: adventure.usedWeaponIds.slice(),
      canUnlock: canUnlockAny(current),
      canForge: canForgeRankUp(current),
      bossMaterial
    };
    current.adventure = null;
    battle = null;
    persist();
    renderAdventureResult(result);
  }

  function renderAdventureResult(result) {
    const current = profile();
    const area = Data.areaById(result.areaId);
    screens.adventureResult.innerHTML = `
      <section class="panel result-hero adventure-result-hero">
       <div class="result-layout">
        <div class="result-left">
          <div class="victory-banner">
            <span class="victory-slash" aria-hidden="true"></span>
            <h1 class="victory-title" id="adventure-result-title"><ruby>勝利<rt>しょうり</rt></ruby>！</h1>
            <p class="victory-english">ADVENTURE CLEAR</p>
          </div>
          <p class="result-enemy">${area.icon} <strong>${area.name}</strong> クリア！</p>
          ${result.newlyUnlockedArea ? `<div class="unlock-banner">🔓 あたらしいエリア「${result.newlyUnlockedArea.icon} ${result.newlyUnlockedArea.name}」に いけるようになった！</div>` : ''}
          ${result.bossMaterial ? `<div class="unlock-banner">${result.bossMaterial.icon} ボスから「${result.bossMaterial.name}」を 1こ てにいれた！（いま ${Logic.materialCount(current, result.bossMaterial.id)}こ）</div>` : ''}
          <div class="clear-evaluation" aria-label="クリアひょうか メダル${result.stars}こ">
            <span class="clear-evaluation-label">クリアひょうか</span>
            <span class="clear-medals">${'🏅'.repeat(result.stars)}${'<span class="medal-empty">🏅</span>'.repeat(3 - result.stars)}</span>
          </div>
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
          <div class="exp-breakdown">
            ${result.usedWeaponIds.map((weaponId) => {
              const item = Data.weaponById(weaponId);
              const entry = current.collection[weaponId];
              return `<div>${item.icon} ${item.name}： さいこう ${rarityStars(entry.bestRarity)} ／ クリア ${entry.clears}かい</div>`;
            }).join('')}
          </div>
          ${result.canUnlock ? '<div class="unlock-banner">🔓 コインで あたらしいぶきを かいほうできるよ！</div>' : ''}
          ${result.canForge ? '<div class="unlock-banner">🔨 きょうかせきで かじやランクをあげられるよ！</div>' : ''}
          <div class="button-row result-actions">
            <button id="adventure-result-home" class="btn btn-adventure">🏠 ホームへ</button>
            <button id="adventure-result-again" class="btn">${area.icon} もういちど おなじエリア</button>
            <button id="adventure-result-upgrade" class="btn btn-gold ${(result.canUnlock || result.canForge) ? 'enhance-ready' : ''}">🔨 かじや</button>
            <button id="adventure-result-zukan" class="btn btn-gold">📖 ぶきずかん</button>
          </div>
        </div>
       </div>
      </section>`;
    document.getElementById('adventure-result-again').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      startOrResumeAdventure(result.areaId);
    });
    document.getElementById('adventure-result-upgrade').addEventListener('click', () => {
      upgradeWeaponId = result.weapon.id;
      Audio.click();
      renderUpgrade();
    });
    document.getElementById('adventure-result-zukan').addEventListener('click', () => {
      Audio.click();
      renderZukan();
    });
    document.getElementById('adventure-result-home').addEventListener('click', () => {
      Audio.click();
      renderHome();
    });
    showScreen('adventureResult');
  }

  // Forge screen: items -> forge rank -> unowned weapons only.
  // Owned weapons live in the collection screen; the forge is for
  // unlocking new weapons and raising the shared forge rank.
  function renderUpgrade() {
    const current = profile();
    if (!current) { renderProfiles(); return; }
    const freeRarity = Logic.standardRarity(current.forgeRank);
    const forgeCost = Logic.forgeRankCost(current.forgeRank);
    const canForge = Boolean(forgeCost && current.stones >= forgeCost);
    const lockedWeapons = Data.WEAPONS.filter((weapon) => !current.unlockedWeapons[weapon.id]);
    const exchangeRates = Data.STONE_EXCHANGE_RATES;

    screens.upgrade.innerHTML = `
      <div class="upgrade-shell">
      <div class="top-bar upgrade-top-bar">
        <h1 class="section-title forge-title" id="upgrade-title">🔨 かじや</h1>
      </div>
      <section class="panel forge-items" aria-label="もっているアイテム">
        <h2 class="section-title forge-section-title">もっているアイテム</h2>
        <div class="resource-bar forge-item-bar">
          <span class="resource-pill">🪙 コイン ${current.coins}</span>
          <span class="resource-pill">💎 <ruby>強化石<rt>きょうかせき</rt></ruby> ${current.stones}</span>
          ${materialSummary(current)}
        </div>
      </section>
      <section class="panel forge-rank-panel" aria-label="かじやランク">
        <div class="forge-rank-copy">
          <h2 class="section-title forge-section-title">かじやランク ${current.forgeRank}</h2>
          <p class="level-stars forge-rank-stars">${rarityStars(current.forgeRank)}</p>
          <p class="forge-rank-note">★がおおいぶきが でやすくなるよ。フリーバトルは ${rarityStars(freeRarity)} のぶきで たたかえるよ。</p>
          ${forgeCost
            ? `<p class="cost-line"><strong>ひつようなもの：</strong> 💎 <ruby>強化石<rt>きょうかせき</rt></ruby> ${forgeCost}こ（いま ${current.stones}こ）</p>`
            : '<div class="unlock-banner">かじやランクは さいこうだよ！</div>'}
        </div>
        ${forgeCost ? `
        <button id="forge-rank-up" class="btn btn-gold forge-rank-button ${canForge ? 'enhance-ready' : ''}" ${canForge ? '' : 'disabled'}>
          ${canForge ? '🔨 かじやランクを あげる！' : 'きょうかせきが たりないよ'}
        </button>` : `
        <div class="stone-exchange" aria-label="きょうかせきの こうかんしょ">
          <h3 class="stone-exchange-title">🔁 きょうかせき こうかんしょ</h3>
          <p class="stone-exchange-note">あまった 💎きょうかせきを こうかんできるよ。（いま ${current.stones}こ）</p>
          <div class="stone-exchange-grid">
            <button class="btn btn-gold stone-exchange-button" data-exchange-coins="1" ${current.stones >= 1 ? '' : 'disabled'}>
              💎 1こ → 🪙 ${exchangeRates.coinsPerStone}コイン
            </button>
            <button class="btn btn-gold stone-exchange-button" data-exchange-coins="5" ${current.stones >= 5 ? '' : 'disabled'}>
              💎 5こ → 🪙 ${exchangeRates.coinsPerStone * 5}コイン
            </button>
            ${Data.MATERIALS.map((material) => `
            <button class="btn btn-gold stone-exchange-button" data-exchange-material="${material.id}" ${current.stones >= exchangeRates.stonesPerMaterial ? '' : 'disabled'}>
              💎 ${exchangeRates.stonesPerMaterial}こ → ${material.icon} ${material.name} 1こ（いま ${Logic.materialCount(current, material.id)}こ）
            </button>`).join('')}
          </div>
        </div>`}
      </section>
      <section class="panel forge-unlock-panel" aria-label="まだ かいほうしていないぶき">
        <h2 class="section-title forge-section-title">あたらしいぶきの かいほう</h2>
        ${lockedWeapons.length ? `
        <div class="forge-locked-grid">
          ${lockedWeapons.map((weapon) => {
            const ready = Logic.canUnlockWeapon(current, weapon);
            const material = weapon.materialId ? Data.materialById(weapon.materialId) : null;
            return `
            <article class="forge-locked-card ${ready ? 'forge-locked-ready' : ''}">
              <span class="weapon-art-box forge-locked-art">${Art.weaponArt(weapon.id, { rarity: 1, silhouette: true })}</span>
              <h3>${weapon.icon} ${weapon.name}${ready ? '<span class="notice-dot">!</span>' : ''}</h3>
              <p class="forge-locked-desc">${escapeHtml(weapon.specialDescription)}</p>
              <p class="cost-line forge-locked-cost"><strong>かいほう：</strong> 🪙 ${weapon.unlockCost}コイン（いま ${current.coins}）${material ? `<br>${material.icon} ${material.name} ${weapon.materialCost}こ（いま ${Logic.materialCount(current, material.id)}こ）<br><span class="muted small">${Data.areaById(material.areaId).name}のボスを たおすと 1こ もらえるよ</span>` : ''}</p>
              <button class="btn btn-gold forge-unlock-button ${ready ? 'enhance-ready' : ''}" data-unlock-weapon="${weapon.id}" ${ready ? '' : 'disabled'}>
                ${ready ? `🔓 ${unlockCostText(weapon)}で かいほう！` : 'まだ かいほうできないよ'}
              </button>
            </article>`;
          }).join('')}
        </div>`
        : '<div class="unlock-banner forge-all-unlocked">🎉 ぶきは ぜんぶ かいほうしたよ！</div>'}
      </section>
      <nav class="upgrade-action-bar forge-action-bar" aria-label="かじやのそうさ">
        <button id="upgrade-home" class="btn">🏠 ホームへ</button>
        <button id="upgrade-zukan" class="btn btn-gold">📖 ぶきずかんを みる</button>
      </nav>
      </div>`;

    const goHome = () => { Audio.click(); renderHome(); };
    document.getElementById('upgrade-home').addEventListener('click', goHome);
    document.getElementById('upgrade-zukan').addEventListener('click', () => {
      Audio.click();
      renderZukan();
    });
    screens.upgrade.querySelectorAll('[data-unlock-weapon]').forEach((button) => {
      button.addEventListener('click', () => {
        const weapon = Data.weaponById(button.dataset.unlockWeapon);
        if (!Logic.unlockWeapon(current, weapon)) return;
        current.equippedWeaponId = weapon.id;
        persist();
        Audio.levelUp();
        renderUpgrade();
        showToast(`✨ ${weapon.name}を かいほうした！ ぼうけんと フリーバトルで つかえるよ。`);
      });
    });
    const forgeButton = document.getElementById('forge-rank-up');
    if (forgeButton) {
      forgeButton.addEventListener('click', () => {
        const cost = Logic.forgeRankCost(current.forgeRank);
        if (!cost || current.stones < cost) return;
        current.stones -= cost;
        current.forgeRank = Math.min(5, current.forgeRank + 1);
        persist();
        Audio.enhance();
        renderUpgrade();
        showToast(current.forgeRank >= 5
          ? '✨ かじやランク 5 になった！ きょうかせき こうかんしょが つかえるよ。'
          : `✨ かじやランク ${current.forgeRank} になった！ ★がおおいぶきが でやすくなったよ。`);
      });
    }
    screens.upgrade.querySelectorAll('[data-exchange-coins]').forEach((button) => {
      button.addEventListener('click', () => {
        const result = Logic.exchangeStonesForCoins(current, Number(button.dataset.exchangeCoins));
        if (!result) return;
        persist();
        Audio.enhance();
        const scrollY = window.scrollY;
        renderUpgrade();
        window.scrollTo({ top: scrollY, behavior: 'auto' });
        showToast(`🔁 💎${result.stones}こ → 🪙${result.coins}コインに こうかんしたよ！`);
      });
    });
    screens.upgrade.querySelectorAll('[data-exchange-material]').forEach((button) => {
      button.addEventListener('click', () => {
        const result = Logic.exchangeStonesForMaterial(current, button.dataset.exchangeMaterial);
        if (!result) return;
        persist();
        Audio.enhance();
        const scrollY = window.scrollY;
        renderUpgrade();
        window.scrollTo({ top: scrollY, behavior: 'auto' });
        showToast(`🔁 💎${result.stones}こ → ${result.material.icon} ${result.material.name} 1こに こうかんしたよ！`);
      });
    });
    showScreen('upgrade');
  }

  // Collection screen: big weapon cards with a slot for every rarity.
  function renderZukan() {
    const current = profile();
    if (!current) { renderProfiles(); return; }
    const totalSlots = Data.WEAPONS.length * 5;
    const ownedSlots = Data.WEAPONS.reduce((sum, weapon) => {
      const entry = current.collection[weapon.id];
      return sum + (Array.isArray(entry.rarities) ? entry.rarities.filter(Boolean).length : 0);
    }, 0);
    const percent = Math.round(ownedSlots / totalSlots * 100);

    screens.zukan.innerHTML = `
      <div class="zukan-shell">
        <div class="top-bar upgrade-top-bar zukan-top-bar">
          ${resourceBar(current)}
        </div>
        <section class="panel zukan-head">
          <div>
            <h1 class="section-title" id="zukan-title">📖 ぶきずかん</h1>
          </div>
          <div class="zukan-progress" aria-label="あつめたわりあい ${percent}パーセント">
            <strong>${ownedSlots}／${totalSlots}</strong>
            <span>あつめた★ ${percent}％</span>
            <span class="zukan-progress-track"><span class="zukan-progress-fill" style="width:${percent}%"></span></span>
          </div>
        </section>
        <div class="zukan-grid">
          ${Data.WEAPONS.map((weapon) => {
            const unlocked = current.unlockedWeapons[weapon.id];
            const entry = current.collection[weapon.id];
            return `
            <section class="panel zukan-card ${unlocked ? '' : 'zukan-locked'}" aria-label="${escapeHtml(weapon.name)}">
              <div class="zukan-card-main">
                <span class="zukan-weapon-art">${Art.weaponArt(weapon.id, { rarity: Math.max(1, entry.bestRarity), silhouette: !unlocked })}</span>
                <div class="zukan-card-copy">
                  <h2>${weapon.icon} ${weapon.name}</h2>
                  <p>${escapeHtml(weapon.specialDescription)}</p>
                  ${unlocked ? `
                  <ul class="benefit-list zukan-record-list">
                    <li>つかったかいすう：${entry.used}かい</li>
                    <li>さいこうレアリティ：${entry.bestRarity ? rarityStars(entry.bestRarity) : 'まだないよ'}</li>
                    <li>ぼうけんクリア：${entry.clears}かい</li>
                  </ul>`
                  : `<p class="muted">まだ かいほうしていないよ。<br>かじやで ${unlockCostText(weapon)}で かいほうできるよ。</p>`}
                </div>
              </div>
              <div class="rarity-slots zukan-rarity-slots" aria-label="${escapeHtml(weapon.name)}のレアリティコレクション">
                ${[1, 2, 3, 4, 5].map((rarity) => {
                  const owned = Array.isArray(entry.rarities) && entry.rarities[rarity - 1];
                  return `<span class="rarity-slot rarity-${rarity} ${owned ? 'owned' : 'not-owned'}" title="${rarityStars(rarity)} ${owned ? 'てにいれたよ' : 'まだだよ'}">
                    <span class="rarity-slot-art">${Art.weaponArt(weapon.id, { rarity, silhouette: !owned })}</span>
                    <span class="rarity-slot-stars">${'★'.repeat(rarity)}</span>
                  </span>`;
                }).join('')}
              </div>
            </section>`;
          }).join('')}
        </div>
        <nav class="upgrade-action-bar zukan-action-bar" aria-label="ぶきずかんのそうさ">
          <button id="zukan-home" class="btn">🏠 ホームへ</button>
          <button id="zukan-forge" class="btn btn-gold">🔨 かじやへ</button>
        </nav>
      </div>`;

    const goHome = () => { Audio.click(); renderHome(); };
    document.getElementById('zukan-home').addEventListener('click', goHome);
    document.getElementById('zukan-forge').addEventListener('click', () => {
      Audio.click();
      upgradeWeaponId = current.equippedWeaponId;
      renderUpgrade();
    });
    showScreen('zukan');
  }

  function dotsHtml(count, second) {
    return `<span class="dot-group ${second ? 'second' : ''}" aria-hidden="true">${'<span class="dot"></span>'.repeat(count)}</span>`;
  }

  // Subtraction dots: show all a dots, with the b dots being taken away
  // faded and crossed out so the remaining answer dots stand out.
  function subtractionDotsHtml(a, b) {
    const kept = '<span class="dot"></span>'.repeat(a - b);
    const removed = '<span class="dot dot-removed"></span>'.repeat(b);
    return `<span class="dot-group subtraction-dots" aria-hidden="true">${kept}${removed}</span>`;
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
              <div class="battle-top-row">
                <div class="enemy-name" id="battle-title">${enemy.name}</div>
                <span class="battle-round-tag">ラウンド ${battle.round}</span>
                ${battle.mode === 'adventure' ? `<span class="battle-node-tag">${battle.node.icon} ${escapeHtml(battle.node.label)}${battle.hint ? ' ／ 👓 ヒントのめがね' : ''}</span>` : ''}
              </div>
              <div class="hp-track"><div id="enemy-hp-fill" class="hp-fill" style="width:${hpRatio}%"></div></div>
              <div class="battle-top-row battle-weapon-row">
                <span class="hp-text">HP <span id="enemy-hp-text">${battle.enemyHp}</span> / ${enemy.maxHp}</span>
                <span class="battle-weapon-tag">${weapon.icon} ${escapeHtml(weapon.name)} ${rarityStars(battle.rarity)}</span>
                <span class="battle-effect-tag">${escapeHtml(weapon.specialDescription)}</span>
              </div>
            </div>
            <button id="quit-battle" class="btn btn-ghost btn-small">${battle.mode === 'adventure' ? 'マップへ' : 'ホームへ'}</button>
          </div>
          <div class="battle-field" id="battle-field">
            <div class="battle-enemy ${battle.mode === 'adventure' ? 'adventure-enemy-' + battle.node.type : ''}" id="battle-enemy">${Art.enemyArt(enemy.artId || enemy.id)}</div>
            <div class="battle-hero" id="battle-hero">
              ${Art.heroSVG(weapon.id, { rarity: battle.rarity, uid: 'battle-hero' })}
              <div id="weapon-effect" class="weapon-effect ${weaponEffectClass(weapon.id)} stage-0" aria-hidden="true">
                <span class="effect-core"></span><span class="effect-arc arc-a"></span><span class="effect-arc arc-b"></span><span class="effect-arc arc-c"></span>
              </div>
            </div>
            <div class="combo-badge" id="combo-badge"><span>コンボ</span><strong id="combo-count">0</strong><span id="special-ready" class="special-ready" hidden></span></div>
          </div>
        </section>
        <section class="panel question-panel" aria-label="けいさんのもんだい">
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
      if (!label && battle.combo >= 5) label = `${battle.weapon.icon} ${battle.weapon.specialName} OK！`;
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
    const operator = question.operation === 'sub' ? '−' : '+';
    const problem = document.getElementById('problem');
    problem.innerHTML = `${question.a} <span class="problem-operator ${question.operation === 'sub' ? 'operator-sub' : 'operator-add'}" aria-hidden="true">${operator}</span> ${question.b} = ?`;
    problem.setAttribute('aria-label', `${question.a} ${question.operation === 'sub' ? 'ひく' : 'たす'} ${question.b} は いくつ？`);
    document.getElementById('dots').innerHTML = !question.showDots
      ? ''
      : question.operation === 'sub'
        ? subtractionDotsHtml(question.a, question.b)
        : `${dotsHtml(question.a, false)}<span class="dot-plus">+</span>${dotsHtml(question.b, true)}`;
    const choices = document.getElementById('choices');
    // Hint glasses fade out one wrong answer so the choice is easier.
    const fadedChoice = battle.hint
      ? question.choices.find((choice) => choice !== question.answer)
      : null;
    choices.innerHTML = question.choices.map((choice) => {
      const faded = choice === fadedChoice;
      return `<button class="choice-btn ${faded ? 'hint-faded' : ''}" data-choice="${choice}" ${faded ? 'disabled' : ''} aria-label="こたえ ${choice}${faded ? '（ヒントで うすくなっているよ）' : ''}">${choice}${faded ? '<span class="hint-mark" aria-hidden="true">👓</span>' : ''}</button>`;
    }).join('');
    choices.querySelectorAll('[data-choice]').forEach((button) => {
      button.addEventListener('click', () => answerQuestion(Number(button.dataset.choice), button));
    });
  }

  function nextQuestion() {
    battle.previousQuestion = battle.question;
    battle.question = Logic.generateQuestion(battle.enemy.difficulty, Math.random, battle.previousQuestion, battle.questionSpec);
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
      hint: false,
      maxCombo: 0,
      correct: 0,
      misses: 0,
      missedThisRound: false,
      totalDamage: 0,
      reachedTenCombo: false,
      bestComboBefore: current.records.bestCombo,
      question: null,
      previousQuestion: null,
      questionSpec: Logic.questionSpecForFree(enemy.difficulty),
      locked: false,
      timerId: null,
      roundStartedAt: 0,
      pausedAt: null,
      pausedTotal: 0,
      finished: false
    };
    battle.question = Logic.generateQuestion(enemy.difficulty, Math.random, null, battle.questionSpec);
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
                ? (({ flame_sword: 'ほのおがおおきくなってきた！', thunder_hammer: 'でんきがバチバチしてきた！', ice_lance: 'こおりが きらきらしてきた！', star_staff: 'ほしが たくさん あつまった！' })[battle.weapon.id] || `${battle.weapon.icon} ${battle.weapon.specialName} OK！`)
                : battle.combo >= 3
                  ? (({ flame_sword: 'ひのこがけんにあつまってきた！', thunder_hammer: 'ひばながハンマーにあつまってきた！', ice_lance: 'こおりの かけらがあつまってきた！', star_staff: 'ほしがあつまってきた！' })[battle.weapon.id] || `${battle.weapon.icon} ${battle.weapon.specialName}の じゅんびが できてきた！`)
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
      battle.missedThisRound = true;
      button.classList.add('wrong');
      const correctButton = buttons.find((item) => Number(item.dataset.choice) === question.answer);
      if (correctButton) correctButton.classList.add('correct');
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
      difficulty: battle.enemy.difficulty,
      missed: Boolean(battle.missedThisRound)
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
        battle.missedThisRound = false;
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
    if (isAdventure && profile().adventure) {
      if (battle.restBonus) profile().adventure.items.nextStartCombo += battle.restBonus;
      if (battle.hint) profile().adventure.items.hintGlasses += 1;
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
        <div class="exp-breakdown">
          <div>${result.weapon.icon} ${result.weapon.name}： つかったかいすう ${entry.used}かい</div>
          <div>さいこうレアリティ： ${rarityStars(entry.bestRarity)}</div>
          <div>ぼうけんクリア： ${entry.clears}かい</div>
        </div>
        ${result.canUnlock ? '<div class="unlock-banner">🔓 コインで あたらしいぶきを かいほうできるよ！</div>' : ''}
        ${result.canForge ? '<div class="unlock-banner">🔨 きょうかせきで かじやランクをあげられるよ！</div>' : ''}
        <div class="button-row result-actions">
          <button id="result-upgrade" class="btn btn-gold ${(result.canUnlock || result.canForge) ? 'enhance-ready' : ''}">🔨 かじや</button>
          <button id="result-zukan" class="btn btn-gold">📖 ぶきずかん</button>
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
    document.getElementById('result-zukan').addEventListener('click', () => {
      Audio.click();
      renderZukan();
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

  // Clicking anywhere outside an open home popover closes it, including
  // the page background outside the home screen element.
  document.addEventListener('click', (event) => {
    const recordsPanel = document.getElementById('records-panel');
    const settingsPanel = document.getElementById('settings-panel');
    if (!recordsPanel || !settingsPanel) return;
    if (recordsPanel.hidden && settingsPanel.hidden) return;
    if (event.target.closest('#records-panel, #settings-panel, #toggle-records, #toggle-settings')) return;
    recordsPanel.hidden = true;
    settingsPanel.hidden = true;
  });

  document.addEventListener('visibilitychange', () => {
    if (!battle) return;
    if (document.hidden) pauseTimer();
    else resumeTimer();
  });

  applySettings();
  if (profile()) renderHome();
  else renderProfiles();

  // PWA: register the service worker (relative path keeps the GitHub
  // Pages subpath scope). Save data in localStorage is unaffected.
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then((registration) => {
        registration.update().catch(() => {});
      }).catch(() => {});
    });
  }
})();
