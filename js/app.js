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
    if (!result.ok) showToast('セーブできませんでした。ブラウザの設定を確認してください。');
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
        <p class="catchcopy">答えは、<ruby>武器<rt>ぶき</rt></ruby>になる。</p>
      </div>`;
  }

  function colorValue(colorId) {
    const color = Data.PROFILE_COLORS.find((item) => item.id === colorId);
    return color ? color.value : '#2f7de1';
  }

  function renderProfiles() {
    const canCreate = saveData.profiles.length < Storage.MAX_PROFILES;
    screens.profile.innerHTML = `
      ${titleBlock()}
      <div class="panel" style="margin-top:18px">
        <h2 class="section-title" id="profile-title">だれが あそぶ？</h2>
        <p class="muted">プロフィールごとに、<ruby>武器<rt>ぶき</rt></ruby>のレベルやコインが分かれて保存されます。</p>
        <div class="profile-grid">
          ${saveData.profiles.map((item) => `
            <div class="profile-card">
              <button class="delete-profile" data-delete-profile="${item.id}" aria-label="${escapeHtml(item.name)}のプロフィールを削除">×</button>
              <div class="avatar-dot" style="background:${colorValue(item.color)}">${escapeHtml(item.name.slice(0, 1))}</div>
              <h3>${escapeHtml(item.name)}</h3>
              <p class="muted small">ベスト ${item.records.bestCombo}コンボ</p>
              <button class="btn btn-blue" data-select-profile="${item.id}">この人で あそぶ</button>
            </div>`).join('') || '<p class="center muted">まだプロフィールがありません。下で作ってね。</p>'}
        </div>
        ${canCreate ? `
        <form id="create-profile-form" class="create-profile">
          <h3>あたらしいプロフィール</h3>
          <label for="profile-name">名前（8文字まで）</label>
          <input id="profile-name" class="name-input" maxlength="8" autocomplete="off" placeholder="れい：ゆうしゃ">
          <div class="color-row" role="radiogroup" aria-label="アイコンの色">
            ${Data.PROFILE_COLORS.map((color, index) => `
              <label class="color-choice">
                <input type="radio" name="profile-color" value="${color.id}" ${index === 0 ? 'checked' : ''}>
                <span style="background:${color.value}" title="${color.label}">★</span>
              </label>`).join('')}
          </div>
          <button class="btn btn-primary" type="submit">プロフィールを 作る</button>
        </form>` : '<p class="center"><strong>プロフィールは4人までです。</strong></p>'}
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
          'プロフィールを消しますか？',
          `「${target.name}」の武器レベルやコインも消えます。元に戻せません。`,
          '消す'
        );
        if (!ok) return;
        saveData.profiles = saveData.profiles.filter((item) => item.id !== target.id);
        if (saveData.activeProfileId === target.id) {
          saveData.activeProfileId = saveData.profiles[0] ? saveData.profiles[0].id : null;
        }
        persist();
        renderProfiles();
        showToast('プロフィールを消しました。');
      });
    });
    const form = document.getElementById('create-profile-form');
    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        Audio.unlock();
        const name = document.getElementById('profile-name').value.trim() || 'ゆうしゃ';
        const color = form.querySelector('input[name="profile-color"]:checked').value;
        const created = Storage.createProfile(name, color);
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

  function weaponState(current, weaponId) {
    return current.weapons[weaponId];
  }

  function weaponSummary(current, weapon) {
    const state = weaponState(current, weapon.id);
    const progress = Logic.expProgress(state.exp);
    const attack = Logic.effectiveAttack(weapon, state);
    return { state, progress, attack };
  }

  function canEnhanceAny(current) {
    return Data.WEAPONS.some((weapon) => Logic.canEnhance(current, weapon.id));
  }

  function resourceBar(current) {
    return `
      <div class="resource-bar" aria-label="所持アイテム">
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
    const equipped = Data.weaponById(current.equippedWeaponId);
    const equippedSummary = weaponSummary(current, equipped);
    const enhanceReady = canEnhanceAny(current);

    screens.home.innerHTML = `
      <div class="home-shell">
      <div class="home-header">
      ${titleBlock()}
      <div class="top-bar home-top-bar">
        <span class="profile-chip">
          <span class="avatar-dot" style="background:${colorValue(current.color)}">${escapeHtml(current.name.slice(0, 1))}</span>
          ${escapeHtml(current.name)}
        </span>
        ${resourceBar(current)}
      </div>
      </div>
      <div class="home-layout">
        <section class="panel hero-panel" aria-label="主人公と装備中の武器">
          <div class="hero-art">${Art.heroSVG(equipped.id, {
            level: equippedSummary.progress.level,
            enhancement: equippedSummary.state.enhancement,
            uid: 'home-hero'
          })}</div>
          <span class="equipped-label">${escapeHtml(equipped.name)} Lv${equippedSummary.progress.level}${equippedSummary.state.enhancement ? ' +' + equippedSummary.state.enhancement : ''}</span>
          <p class="stat-line">こうげき力 ${equippedSummary.attack}</p>
          <p class="muted small">${escapeHtml(equipped.specialDescription)}</p>
          <div class="exp-track" aria-label="経験値"><div class="exp-fill" style="width:${Math.round(equippedSummary.progress.ratio * 100)}%"></div></div>
          <p class="small muted">${equippedSummary.progress.nextThreshold === null
            ? 'レベルMAX！'
            : `つぎのレベルまで あと ${equippedSummary.progress.remaining} EXP`}</p>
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
                  ${unlocked ? '' : '<span class="lock-cover">🔒<br>前の敵を倒すと<br>解放</span>'}
                </button>`;
              }).join('')}
            </div>
            <p class="muted center" id="enemy-description">${escapeHtml(Data.enemyById(selectedEnemyId).description)}</p>
          </section>

          <section class="panel weapon-panel" aria-labelledby="weapon-select-title">
            <h2 class="section-title" id="weapon-select-title"><ruby>武器<rt>ぶき</rt></ruby>を えらぼう</h2>
            <div class="weapon-grid">
              ${Data.WEAPONS.map((weapon) => {
                const summary = weaponSummary(current, weapon);
                return `
                <button class="weapon-card ${current.equippedWeaponId === weapon.id ? 'selected' : ''}" data-weapon="${weapon.id}" aria-pressed="${current.equippedWeaponId === weapon.id}">
                  <span class="weapon-art-box">${Art.weaponSVG(weapon.id, { level: summary.progress.level, enhancement: summary.state.enhancement })}</span>
                  <h3>${weapon.name}</h3>
                  <p class="stat-line">Lv${summary.progress.level}${summary.state.enhancement ? ' +' + summary.state.enhancement : ''} ／ こうげき ${summary.attack}</p>
                  <p class="level-stars">${'★'.repeat(summary.progress.level)}${'☆'.repeat(5 - summary.progress.level)}</p>
                </button>`;
              }).join('')}
            </div>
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
            <button id="open-upgrade" class="btn btn-gold ${enhanceReady ? 'enhance-ready' : ''}">🔨 <ruby>武器<rt>ぶき</rt></ruby>を <ruby>強化<rt>きょうか</rt></ruby>${enhanceReady ? '<span class="notice-dot">!</span>' : ''}</button>
            <button id="toggle-records" class="btn">🏆 きろく</button>
            <button id="toggle-settings" class="btn">⚙️ せってい</button>
          </div>
          <div id="records-panel" class="home-popover" hidden>
            <h3>きろく</h3>
            <div class="records-grid">
              <div class="record-box"><span>自己ベストコンボ</span><strong>${current.records.bestCombo}</strong></div>
              <div class="record-box"><span>自己ベストスコア</span><strong>${current.records.bestScore}</strong></div>
              <div class="record-box"><span>バトル回数</span><strong>${current.records.totalBattles}</strong></div>
              <div class="record-box"><span>勝った回数</span><strong>${current.records.totalWins}</strong></div>
              <div class="record-box"><span>もりのぼうけん クリア</span><strong>${current.records.adventureClears || 0}回</strong></div>
              <div class="record-box"><span>ぼうけん ベスト星</span><strong>${'★'.repeat(current.records.adventureBestStars || 0)}${'☆'.repeat(3 - (current.records.adventureBestStars || 0))}</strong></div>
            </div>
          </div>
          <div id="settings-panel" class="home-popover" hidden>
            <h3>せってい</h3>
            <div class="settings-row">
              <span><strong>効果音</strong><br><span class="muted small">正解や攻撃の音</span></span>
              <label class="switch"><input id="setting-sound" type="checkbox" ${current.settings.sound ? 'checked' : ''}><span></span></label>
            </div>
            <div class="settings-row">
              <span><strong>アニメーション</strong><br><span class="muted small">オフにすると動きが少なくなります</span></span>
              <label class="switch"><input id="setting-animation" type="checkbox" ${current.settings.animation ? 'checked' : ''}><span></span></label>
            </div>
            <div class="button-row" style="margin-top:16px">
              <button id="switch-profile" class="btn btn-ghost">プロフィールを変える</button>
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

  function buffDefinition(buffId) {
    return Data.ADVENTURE_BUFFS.find((buff) => buff.id === buffId) || Data.ADVENTURE_BUFFS[0];
  }

  function buffDescription(buffId, weapon) {
    if (buffId === 'special') {
      return weapon.id === 'flame_sword'
        ? 'ほのおバーストの追加ダメージ +10（重ね取りOK）'
        : '10コンボ以上の倍率 +0.2倍（重ね取りOK）';
    }
    return buffDefinition(buffId).description;
  }

  function adventureBuffSummary(adventure) {
    const buffs = adventure.buffs;
    const items = [];
    if (buffs.attack) items.push(`⚔️ こうげき +${buffs.attack * 2}`);
    if (buffs.startCombo) items.push(`🔥 開始コンボ +${buffs.startCombo * 2}`);
    if (buffs.shield) items.push(`🛡️ 盾 ${buffs.shield}こ`);
    if (buffs.special) items.push(`✨ とくしゅ強化 ×${buffs.special}`);
    if (buffs.nextStartCombo) items.push(`🌙 つぎ開始コンボ +${buffs.nextStartCombo}`);
    return items.length ? items.join(' ／ ') : 'まだ一時強化はないよ。敵を倒すと選べるよ。';
  }

  function startOrResumeAdventure() {
    const current = profile();
    if (!current) { renderProfiles(); return; }
    if (!current.adventure) {
      const weapon = Data.weaponById(current.equippedWeaponId);
      current.adventure = {
        areaId: 'forest',
        weaponId: weapon.id,
        map: Logic.generateAdventureMap(Math.random),
        stepIndex: 0,
        history: [],
        phase: 'map',
        pendingBuffChoices: [],
        lastNodeResult: null,
        buffs: Logic.emptyAdventureBuffs(),
        totals: { coins: 0, stones: 0, exp: 0, battles: 0, wins: 0 },
        misses: 0,
        correct: 0,
        maxCombo: 0,
        reachedTenCombo: false,
        startExp: weaponState(current, weapon.id).exp,
        bestComboBefore: current.records.bestCombo
      };
    }
    current.equippedWeaponId = current.adventure.weaponId;
    persist();
    renderAdventure();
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
        ${isCurrent ? '' : 'disabled'} aria-label="${escapeHtml(node.label)} ${escapeHtml(node.description)}">
        ${enemyArt}
        <strong>${escapeHtml(node.label)}</strong>
        <span class="adventure-node-desc">${escapeHtml(node.description)}</span>
        ${isChosen ? '<span class="adventure-node-mark">✓ すすんだ</span>' : ''}
        ${isCurrent ? '<span class="adventure-node-mark current-mark">ここから選ぼう</span>' : ''}
      </button>`;
  }

  function renderAdventure() {
    const current = profile();
    if (!current || !current.adventure) { renderHome(); return; }
    applySettings();
    const adventure = current.adventure;
    const weapon = Data.weaponById(adventure.weaponId);
    const summary = weaponSummary(current, weapon);
    const stepLabel = adventure.stepIndex >= 4 ? 'ボス戦' : `${adventure.stepIndex + 1}つ目の分かれ道`;

    let phasePanel = '';
    if (adventure.phase === 'buff') {
      phasePanel = `
        <section class="panel adventure-choice-panel" aria-labelledby="buff-choice-title">
          <h2 class="section-title" id="buff-choice-title">✨ 一時強化を えらぼう！</h2>
          <p class="muted">このぼうけんの間だけ強くなるよ。同じものを重ねて選ぶと、さらに強くなるよ。</p>
          <div class="buff-choice-grid">
            ${adventure.pendingBuffChoices.map((buffId) => {
              const buff = buffDefinition(buffId);
              const stacks = adventure.buffs[buffId] || 0;
              return `
              <button class="buff-card" data-buff-choice="${buffId}">
                <span class="buff-icon" aria-hidden="true">${buff.icon}</span>
                <strong>${buffId === 'special' ? `${weapon.name}強化` : buff.name}</strong>
                <span>${escapeHtml(buffDescription(buffId, weapon))}</span>
                ${stacks ? `<span class="buff-stacks">いま ${stacks}こ 持っているよ</span>` : ''}
              </button>`;
            }).join('')}
          </div>
        </section>`;
    } else if (adventure.phase === 'node' && adventure.lastNodeResult) {
      phasePanel = `
        <section class="panel adventure-choice-panel adventure-node-result" aria-labelledby="node-result-title">
          <div class="adventure-result-icon" aria-hidden="true">${adventure.lastNodeResult.type === 'treasure' ? '🎁' : '🌙'}</div>
          <h2 class="section-title" id="node-result-title">${escapeHtml(adventure.lastNodeResult.title)}</h2>
          <p>${escapeHtml(adventure.lastNodeResult.message)}</p>
          <button id="adventure-continue" class="btn btn-primary">つぎへ すすむ</button>
        </section>`;
    }

    screens.adventure.innerHTML = `
      <div class="adventure-shell">
        <div class="adventure-header">
          <div>
            <h1 class="adventure-title" id="adventure-title">🌲 もりのぼうけん</h1>
            <p class="adventure-subtitle">2つの道から選んで、ボスのゴブリンを目指そう。失敗で終わりにはならないよ。</p>
          </div>
          <div class="adventure-header-actions">
            ${resourceBar(current)}
            <button id="adventure-home" class="btn btn-ghost btn-small">ホームへ</button>
            <button id="adventure-quit" class="btn btn-ghost btn-small">ぼうけんをやめる</button>
          </div>
        </div>
        <div class="adventure-layout">
          <section class="panel adventure-hero-panel" aria-label="主人公と一時強化">
            <div class="hero-art">${Art.heroSVG(weapon.id, {
              level: summary.progress.level,
              enhancement: summary.state.enhancement,
              uid: 'adventure-hero'
            })}</div>
            <span class="equipped-label">${escapeHtml(weapon.name)} Lv${summary.progress.level}${summary.state.enhancement ? ' +' + summary.state.enhancement : ''}</span>
            <p class="stat-line">こうげき力 ${summary.attack + adventure.buffs.attack * 2}${adventure.buffs.attack ? `（一時強化 +${adventure.buffs.attack * 2}）` : ''}</p>
            <div class="adventure-buff-box">
              <strong>一時強化</strong>
              <p>${escapeHtml(adventureBuffSummary(adventure))}</p>
            </div>
            <p class="muted small">ここまで：🪙 ${adventure.totals.coins} ／ 💎 ${adventure.totals.stones} ／ EXP +${adventure.totals.exp}<br>
            ミス ${adventure.misses}回 ／ 最大コンボ ${adventure.maxCombo}</p>
          </section>
          <section class="panel adventure-map-panel" aria-label="ぼうけんマップ">
            <div class="adventure-map-head">
              <h2 class="section-title">${adventure.phase === 'map' ? stepLabel : 'ぼうけんマップ'}</h2>
              <span class="badge normal">${Math.min(adventure.stepIndex + 1, 5)}／5</span>
            </div>
            <div class="adventure-map" role="group" aria-label="進む道を選ぶ">
              ${adventure.map.map((row, step) => `
                <div class="adventure-step ${step === adventure.stepIndex ? 'current-step' : ''}">
                  <span class="adventure-step-label">${step >= 4 ? 'ボス' : `${step + 1}`}</span>
                  ${row.map((node, slot) => adventureNodeCard(node, step, slot, adventure)).join('')}
                </div>
                ${step < 4 ? '<span class="adventure-arrow" aria-hidden="true">➜</span>' : ''}`).join('')}
            </div>
            <p class="muted small center">つよい敵はごほうびが多め。たからばこと休憩も、立派な作戦だよ。</p>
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
        'ここまでにもらったコイン・強化石・経験値は残ります。一時強化だけリセットされます。',
        'やめる'
      );
      if (!ok) return;
      current.adventure = null;
      persist();
      Audio.click();
      renderHome();
      showToast('ぼうけんを終了しました。ごほうびは残っています。');
    });
    screens.adventure.querySelectorAll('[data-adventure-node]').forEach((button) => {
      button.addEventListener('click', () => {
        const [step, slot] = button.dataset.adventureNode.split(':').map(Number);
        chooseAdventureNode(step, slot);
      });
    });
    screens.adventure.querySelectorAll('[data-buff-choice]').forEach((button) => {
      button.addEventListener('click', () => chooseAdventureBuff(button.dataset.buffChoice));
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
    }
    showScreen('adventure');
  }

  function grantAdventureRewards(current, adventure, rewards) {
    const coins = rewards.coins || 0;
    const stones = rewards.stones || 0;
    const exp = rewards.exp || 0;
    current.coins += coins;
    current.stones += stones;
    if (exp) weaponState(current, adventure.weaponId).exp += exp;
    adventure.totals.coins += coins;
    adventure.totals.stones += stones;
    adventure.totals.exp += exp;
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
        grantAdventureRewards(current, adventure, { coins: node.coins, stones: node.stones });
        adventure.lastNodeResult = {
          type: 'treasure',
          title: 'たからばこを 開けた！',
          message: `コイン${node.coins}こと強化石${node.stones}こを手に入れたよ。`
        };
        Audio.enhance();
      } else {
        adventure.buffs.shield += 1;
        adventure.buffs.nextStartCombo += 2;
        adventure.lastNodeResult = {
          type: 'rest',
          title: '木陰で ひとやすみ',
          message: '盾を1こもらい、つぎの戦いは開始コンボ+2で始まるよ。'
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

  function chooseAdventureBuff(buffId) {
    const current = profile();
    const adventure = current && current.adventure;
    if (!adventure || adventure.phase !== 'buff' || !adventure.pendingBuffChoices.includes(buffId)) return;
    Audio.unlock();
    if (buffId === 'treasure') {
      adventure.buffs.treasure += 1;
      grantAdventureRewards(current, adventure, { coins: 25, stones: 1 });
      showToast('コイン25こと強化石1こを手に入れたよ！');
    } else {
      adventure.buffs[buffId] = (adventure.buffs[buffId] || 0) + 1;
      showToast(`${buffDefinition(buffId).name}を手に入れたよ！`);
    }
    adventure.pendingBuffChoices = [];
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
    current.equippedWeaponId = adventure.weaponId;
    current.records.totalBattles += 1;
    adventure.totals.battles += 1;
    const restBonus = adventure.buffs.nextStartCombo || 0;
    adventure.buffs.nextStartCombo = 0;
    persist();
    battle = {
      mode: 'adventure',
      node,
      enemy,
      weapon: Data.weaponById(adventure.weaponId),
      enemyHp: enemy.maxHp,
      round: 1,
      combo: adventure.buffs.startCombo * 2 + restBonus,
      roundStartCombo: adventure.buffs.startCombo * 2,
      restBonus,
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
    if (battle.combo > 0) setFeedback(`開始コンボ ${battle.combo}！ こたえを えらぼう！`, 'good');
  }

  function finishAdventureVictory() {
    const current = profile();
    const adventure = current.adventure;
    const node = battle.node;
    const weapon = battle.weapon;
    const state = weaponState(current, weapon.id);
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

    grantAdventureRewards(current, adventure, { coins: node.coins, stones: node.stones, exp: node.exp });

    if (!isBoss) {
      adventure.pendingBuffChoices = Logic.adventureBuffChoices(Math.random);
      adventure.phase = 'buff';
      battle = null;
      persist();
      renderAdventure();
      return;
    }

    // Boss clear: bonus EXP is granted once, then the adventure ends and all
    // temporary buffs reset with it. Permanent rewards were granted per node.
    const bonusExp = Data.ADVENTURE.clearExp
      + (adventure.reachedTenCombo ? Data.ADVENTURE.tenComboExp : 0)
      + (adventure.maxCombo > adventure.bestComboBefore ? Data.ADVENTURE.newBestExp : 0);
    grantAdventureRewards(current, adventure, { exp: bonusExp });
    const stars = Logic.adventureStars(adventure.misses);
    current.records.adventureClears = (current.records.adventureClears || 0) + 1;
    current.records.adventureBestStars = Math.max(current.records.adventureBestStars || 0, stars);
    const result = {
      weapon,
      stars,
      misses: adventure.misses,
      correct: adventure.correct,
      maxCombo: adventure.maxCombo,
      totals: Object.assign({}, adventure.totals),
      buffs: Object.assign({}, adventure.buffs),
      oldExp: adventure.startExp,
      newExp: state.exp,
      oldLevel: Logic.levelForExp(adventure.startExp),
      newLevel: Logic.levelForExp(state.exp),
      bonusExp,
      reachedTenCombo: adventure.reachedTenCombo,
      newBestCombo: adventure.maxCombo > adventure.bestComboBefore,
      canEnhance: Logic.canEnhance(current, weapon.id)
    };
    current.adventure = null;
    battle = null;
    persist();
    renderAdventureResult(result);
    if (result.newLevel > result.oldLevel) window.setTimeout(() => Audio.levelUp(), 450);
  }

  function renderAdventureResult(result) {
    const current = profile();
    const state = weaponState(current, result.weapon.id);
    const oldProgress = Logic.expProgress(result.oldExp);
    const newProgress = Logic.expProgress(result.newExp);
    const levelChanged = result.newLevel > result.oldLevel;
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
          <div class="adventure-stars" aria-label="星${result.stars}つ">${'★'.repeat(result.stars)}${'☆'.repeat(3 - result.stars)}</div>
          <p class="muted small">ミス ${result.misses}回（星3はミス1回まで、星2はミス4回まで）</p>
          <div class="hero-art">${Art.heroSVG(result.weapon.id, {
            level: result.newLevel,
            enhancement: state.enhancement,
            uid: 'adventure-result-hero'
          })}</div>
          ${levelChanged ? `<div class="level-up-banner">⭐ ${result.weapon.name}が Lv${result.newLevel} に レベルアップ！<br><span class="small">${Data.LEVEL_BENEFITS[result.newLevel - 1]}</span></div>` : ''}
        </div>
        <div class="result-right">
          <div class="reward-grid">
            <div class="reward-box"><span>コイン合計</span><strong>🪙 +${result.totals.coins}</strong></div>
            <div class="reward-box"><span>強化石合計</span><strong>💎 +${result.totals.stones}</strong></div>
            <div class="reward-box"><span>倒した敵</span><strong>${result.totals.wins}体</strong></div>
          </div>
          <p>最大コンボ <strong>${result.maxCombo}</strong> ／ 正解 <strong>${result.correct}</strong>問 ／ ミス <strong>${result.misses}</strong>回</p>
          <h2>${result.weapon.name}の経験値</h2>
          <div class="exp-breakdown">
            <div>ぼうけんの戦いとクリア： +${result.totals.exp} EXP</div>
            ${result.reachedTenCombo ? `<div>10コンボ達成ボーナス込み</div>` : ''}
            ${result.newBestCombo ? `<div>自己ベスト更新ボーナス込み</div>` : ''}
            <div><strong>合計： +${result.totals.exp} EXP</strong></div>
          </div>
          <div class="exp-track"><div id="adventure-result-exp-fill" class="exp-fill" style="width:${Math.round(oldProgress.ratio * 100)}%"></div></div>
          <p class="muted">Lv${result.newLevel} ／ EXP ${result.newExp}${newProgress.nextThreshold === null ? ' ／ レベルMAX' : ` ／ つぎまで あと ${newProgress.remaining}`}</p>
          <p class="muted small">一時強化はリセットされました。もう一度ぼうけんすると、新しい道と星評価に挑戦できます。</p>
          ${result.canEnhance ? '<div class="unlock-banner">🔨 武器を強化できるようになったよ！</div>' : ''}
          <div class="button-row result-actions">
            <button id="adventure-result-again" class="btn btn-adventure">🌲 もう一度ぼうけん</button>
            <button id="adventure-result-upgrade" class="btn btn-gold ${result.canEnhance ? 'enhance-ready' : ''}">🔨 武器をきたえる</button>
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
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const fill = document.getElementById('adventure-result-exp-fill');
        if (fill) fill.style.width = `${Math.round(newProgress.ratio * 100)}%`;
      }, 180);
    });
  }


  function renderUpgrade(message, success) {
    const current = profile();
    if (!current) { renderProfiles(); return; }
    if (!upgradeWeaponId) upgradeWeaponId = current.equippedWeaponId;
    const weapon = Data.weaponById(upgradeWeaponId);
    const summary = weaponSummary(current, weapon);
    const cost = Logic.enhancementCost(summary.state.enhancement);
    const nextState = cost
      ? { exp: summary.state.exp, enhancement: summary.state.enhancement + 1 }
      : summary.state;
    const nextAttack = Logic.effectiveAttack(weapon, nextState);
    const affordable = Boolean(cost && current.coins >= cost.coins && current.stones >= cost.stones);

    screens.upgrade.innerHTML = `
      <div class="upgrade-shell">
      <div class="top-bar upgrade-top-bar">
        <button id="upgrade-back" class="btn btn-ghost">← ホーム</button>
        ${resourceBar(current)}
      </div>
      <div class="panel upgrade-select">
        <div class="upgrade-select-copy">
          <h1 class="section-title" id="upgrade-title">🔨 <ruby>武器<rt>ぶき</rt></ruby>を きたえよう</h1>
          <p class="muted">バトルで経験値を集めるとレベルが上がり、コインと<ruby>強化石<rt>きょうかせき</rt></ruby>でさらに強くできます。</p>
          ${message && !success ? `<div class="unlock-banner">${escapeHtml(message)}</div>` : ''}
        </div>
        <div class="weapon-grid upgrade-weapon-grid">
          ${Data.WEAPONS.map((item) => {
            const itemSummary = weaponSummary(current, item);
            const ready = Logic.canEnhance(current, item.id);
            return `
            <button class="weapon-card ${upgradeWeaponId === item.id ? 'selected' : ''}" data-upgrade-weapon="${item.id}">
              <span class="weapon-art-box">${Art.weaponSVG(item.id, { level: itemSummary.progress.level, enhancement: itemSummary.state.enhancement })}</span>
              <h3>${item.name}${ready ? '<span class="notice-dot">!</span>' : ''}</h3>
              <p class="stat-line">Lv${itemSummary.progress.level}${itemSummary.state.enhancement ? ' +' + itemSummary.state.enhancement : ''} ／ こうげき ${itemSummary.attack}</p>
            </button>`;
          }).join('')}
        </div>
      </div>
      <div class="upgrade-layout">
        <section class="panel upgrade-hero">
          <div class="hero-art">${Art.heroSVG(weapon.id, {
            level: summary.progress.level,
            enhancement: summary.state.enhancement,
            uid: 'upgrade-hero'
          })}</div>
          <div class="upgrade-hero-copy">
            <h2>${weapon.name}</h2>
            <p class="level-stars">${'★'.repeat(summary.progress.level)}${'☆'.repeat(5 - summary.progress.level)}</p>
            <p><strong>Lv${summary.progress.level}</strong>${summary.state.enhancement ? ` ／ <ruby>強化<rt>きょうか</rt></ruby> +${summary.state.enhancement}` : ''}</p>
            <div class="exp-track"><div class="exp-fill" style="width:${Math.round(summary.progress.ratio * 100)}%"></div></div>
            <p class="muted">${summary.progress.nextThreshold === null
              ? `EXP ${summary.state.exp} ／ レベルMAX`
              : `EXP ${summary.state.exp} ／ つぎまで あと ${summary.progress.remaining}`}</p>
            <button id="equip-weapon" class="btn ${current.equippedWeaponId === weapon.id ? '' : 'btn-blue'}" ${current.equippedWeaponId === weapon.id ? 'disabled' : ''}>
              ${current.equippedWeaponId === weapon.id ? 'そうび中' : 'この武器を そうびする'}
            </button>
          </div>
        </section>
        <section class="panel upgrade-detail">
          <h2 class="section-title">つよさ</h2>
          <p class="special-copy"><strong>${weapon.specialName}</strong><br>${escapeHtml(summary.progress.level >= 4 ? weapon.specialDescriptionLv4 : weapon.specialDescription)}</p>
          <ul class="benefit-list">
            ${Data.LEVEL_BENEFITS.map((benefit, index) => `<li>${summary.progress.level > index ? '✅' : '⬜'} Lv${index + 1}：${benefit}</li>`).join('')}
          </ul>
          <h3><ruby>素材<rt>そざい</rt></ruby>で <ruby>強化<rt>きょうか</rt></ruby></h3>
          ${success ? `
            <div class="enhance-success" role="status">
              <strong>✨ ${escapeHtml(success.weaponName)}が +${success.enhancement} になった！</strong>
              <span>こうげき力 ${success.beforeAttack} → ${success.afterAttack}</span>
              <span>つかったもの：🪙 ${success.cost.coins}コイン ／ 💎 強化石 ${success.cost.stones}こ</span>
              <span>のこり：🪙 ${current.coins}コイン ／ 💎 強化石 ${current.stones}こ</span>
            </div>` : ''}
          ${cost ? `
            <div class="compare-grid">
              <div class="compare-box"><span>いまの こうげき</span><strong>${summary.attack}</strong></div>
              <div class="arrow">→</div>
              <div class="compare-box after"><span>+${summary.state.enhancement + 1} の こうげき</span><strong>${nextAttack}</strong></div>
            </div>
            <p class="center cost-line"><strong>ひつようなもの：</strong> 🪙 ${cost.coins}コイン ／ 💎 <ruby>強化石<rt>きょうかせき</rt></ruby> ${cost.stones}こ</p>` : '<div class="unlock-banner">素材強化は最大まで完了しています！</div>'}
        </section>
      </div>
      <nav class="upgrade-action-bar" aria-label="武器強化の操作">
        <button id="upgrade-home" class="btn">🏠 ホームへ</button>
        <button id="enhance-weapon" class="btn btn-gold ${affordable ? 'enhance-ready' : ''}" ${affordable ? '' : 'disabled'}>
          ${cost ? (affordable ? (success ? '🔨 もう一度きたえる' : '🔨 きたえる！') : '素材がたりないよ') : '強化MAX'}
        </button>
        <button id="upgrade-battle" class="btn btn-primary">⚔️ バトルへ</button>
      </nav>
      </div>`;

    const goHome = () => { Audio.click(); renderHome(); };
    document.getElementById('upgrade-back').addEventListener('click', goHome);
    document.getElementById('upgrade-home').addEventListener('click', goHome);
    document.getElementById('upgrade-battle').addEventListener('click', () => {
      Audio.unlock(); Audio.click();
      current.equippedWeaponId = weapon.id;
      persist();
      startBattle(selectedEnemyId);
    });
    screens.upgrade.querySelectorAll('[data-upgrade-weapon]').forEach((button) => {
      button.addEventListener('click', () => {
        upgradeWeaponId = button.dataset.upgradeWeapon;
        Audio.click();
        renderUpgrade();
      });
    });
    document.getElementById('equip-weapon').addEventListener('click', () => {
      current.equippedWeaponId = weapon.id;
      persist(); Audio.click();
      renderUpgrade(`${weapon.name}を装備しました。`);
    });
    const enhanceButton = document.getElementById('enhance-weapon');
    if (enhanceButton) {
      enhanceButton.addEventListener('click', () => {
        if (!Logic.canEnhance(current, weapon.id)) return;
        const beforeAttack = Logic.effectiveAttack(weapon, summary.state);
        const currentCost = Logic.enhancementCost(summary.state.enhancement);
        current.coins -= currentCost.coins;
        current.stones -= currentCost.stones;
        summary.state.enhancement += 1;
        persist();
        Audio.enhance();
        renderUpgrade(null, {
          weaponName: weapon.name,
          enhancement: summary.state.enhancement,
          beforeAttack,
          afterAttack: Logic.effectiveAttack(weapon, summary.state),
          cost: currentCost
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
    const state = weaponState(current, weapon.id);
    const level = Logic.levelForExp(state.exp);
    const hpRatio = Math.max(0, battle.enemyHp / enemy.maxHp * 100);
    screens.battle.innerHTML = `
      <div class="battle-wrap">
        <section class="battle-stage" aria-label="バトル画面">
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
            ${battle.mode === 'adventure' ? `<span class="adventure-battle-chip">${battle.node.icon} ${escapeHtml(battle.node.label)}${profile().adventure && profile().adventure.buffs.shield ? ` ／ 🛡️ ${profile().adventure.buffs.shield}` : ''}</span>` : ''}
            <div class="battle-enemy ${battle.mode === 'adventure' ? 'adventure-enemy-' + battle.node.type : ''}" id="battle-enemy">${Art.enemySVG(enemy.id)}</div>
            <div class="battle-hero" id="battle-hero">
              ${Art.heroSVG(weapon.id, { level, enhancement: state.enhancement, uid: 'battle-hero' })}
              <div id="weapon-effect" class="weapon-effect ${weapon.id === 'thunder_hammer' ? 'thunder-effect' : 'flame-effect'} stage-0" aria-hidden="true">
                <span class="effect-core"></span><span class="effect-arc arc-a"></span><span class="effect-arc arc-b"></span><span class="effect-arc arc-c"></span>
              </div>
            </div>
            <div class="combo-badge" id="combo-badge"><span>コンボ</span><strong id="combo-count">0</strong><span id="special-ready" class="special-ready" hidden></span></div>
          </div>
        </section>
        <section class="panel question-panel" aria-label="たしざんの問題">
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

  function weaponGrowthTier() {
    if (!battle) return 0;
    const state = weaponState(profile(), battle.weapon.id);
    const growth = Logic.levelForExp(state.exp) + state.enhancement;
    if (growth >= 6) return 2;
    if (growth >= 3) return 1;
    return 0;
  }

  function updateWeaponEffect() {
    const effect = document.getElementById('weapon-effect');
    const special = document.getElementById('special-ready');
    if (!effect || !battle) return;
    const stage = comboEffectStage(battle.combo);
    effect.className = `weapon-effect ${battle.weapon.id === 'thunder_hammer' ? 'thunder-effect' : 'flame-effect'} stage-${stage} growth-${weaponGrowthTier()}`;
    if (special) {
      let label = '';
      if (battle.weapon.id === 'flame_sword' && battle.combo >= 5) label = '🔥 ほのおボーナス OK！';
      if (battle.weapon.id === 'thunder_hammer' && battle.combo >= 10) label = '⚡ 1.5ばい OK！';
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
      `<button class="choice-btn" data-choice="${choice}" aria-label="答え ${choice}">${choice}</button>`).join('');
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
    const isThunder = battle.weapon.id === 'thunder_hammer';
    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement('span');
      particle.className = `weapon-particle ${isThunder ? 'thunder-particle' : 'flame-particle'}`;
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
      showToast('この敵はまだ解放されていません。');
      return;
    }
    current.records.totalBattles += 1;
    persist();
    battle = {
      mode: 'free',
      node: null,
      enemy,
      weapon: Data.weaponById(current.equippedWeaponId),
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
          : battle.combo >= 10
            ? 'すごい！ 10コンボ以上！'
            : battle.combo >= 5
              ? battle.weapon.id === 'flame_sword' ? '炎が大きくなってきた！' : '電気がバチバチしてきた！'
              : battle.combo >= 3
                ? battle.weapon.id === 'flame_sword' ? '火の粉が剣に集まってきた！' : '火花がハンマーに集まってきた！'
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
      if (adventure && adventure.buffs.shield > 0) {
        adventure.buffs.shield -= 1;
        persist();
        Audio.miss();
        setFeedback(`おしい！ こたえは ${question.answer} だよ。🛡️ 盾が守ってくれた！ コンボはそのまま続けよう。`, 'gentle');
        const chip = document.querySelector('.adventure-battle-chip');
        if (chip) chip.textContent = `${battle.node.icon} ${battle.node.label}${adventure.buffs.shield ? ` ／ 🛡️ ${adventure.buffs.shield}` : ''}`;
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
    const state = weaponState(current, battle.weapon.id);
    const damage = Logic.calculateDamage({
      weapon: battle.weapon,
      weaponState: state,
      combo: attackCombo,
      difficulty: battle.enemy.difficulty,
      buffs: battle.mode === 'adventure' && current.adventure ? current.adventure.buffs : null
    });
    battle.totalDamage += damage;
    battle.enemyHp = Math.max(0, battle.enemyHp - damage);

    const field = document.getElementById('battle-field');
    const hero = document.getElementById('battle-hero');
    const enemyElement = document.getElementById('battle-enemy');
    const effect = document.createElement('div');
    effect.className = battle.weapon.id === 'thunder_hammer' ? 'attack-lightning' : 'attack-slash';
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
        setFeedback('キラキラ消えた！ 勝利！', 'good');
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
        if (battle.combo > 0) setFeedback(`開始コンボ ${battle.combo}！ こたえを えらぼう！`, 'good');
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
      isAdventure ? 'マップへ戻りますか？' : 'ホームへ戻りますか？',
      isAdventure
        ? 'この敵との戦いは最初からやり直しになります。ここまでにもらったごほうびと一時強化は残ります。'
        : 'このバトルの報酬はまだもらえません。武器やコインはそのまま残ります。',
      isAdventure ? 'マップへ戻る' : 'ホームへ戻る'
    );
    if (!ok) {
      resumeTimer();
      return;
    }
    stopRoundTimer();
    if (isAdventure && battle.restBonus && profile().adventure) {
      profile().adventure.buffs.nextStartCombo += battle.restBonus;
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
    const state = weaponState(current, weapon.id);
    const oldExp = state.exp;
    const oldLevel = Logic.levelForExp(oldExp);
    const newBestCombo = battle.maxCombo > battle.bestComboBefore;
    const expReward = Logic.calculateExpReward({
      victory: true,
      reachedTenCombo: battle.reachedTenCombo,
      newBestCombo
    });
    const coins = enemy.coins;
    const stones = Logic.stoneReward(enemy, Math.random);
    const score = Logic.scoreForBattle({
      correct: battle.correct,
      maxCombo: battle.maxCombo,
      victory: true
    });
    const unlockedId = enemy.unlocks;
    const newlyUnlocked = unlockedId && !current.unlocked[unlockedId];

    state.exp += expReward.total;
    current.coins += coins;
    current.stones += stones;
    current.records.totalWins += 1;
    current.records.bestCombo = Math.max(current.records.bestCombo, battle.maxCombo);
    current.records.bestScore = Math.max(current.records.bestScore, score);
    current.records.stageBest[enemy.id] = Math.max(current.records.stageBest[enemy.id] || 0, score);
    if (unlockedId) current.unlocked[unlockedId] = true;
    persist();

    const newLevel = Logic.levelForExp(state.exp);
    const result = {
      enemy,
      weapon,
      oldExp,
      newExp: state.exp,
      oldLevel,
      newLevel,
      expReward,
      coins,
      stones,
      score,
      maxCombo: battle.maxCombo,
      correct: battle.correct,
      misses: battle.misses,
      rounds: battle.round,
      totalDamage: battle.totalDamage,
      newlyUnlocked: newlyUnlocked ? Data.enemyById(unlockedId) : null,
      canEnhance: Logic.canEnhance(current, weapon.id)
    };
    battle = null;
    renderResult(result);
    if (newLevel > oldLevel) window.setTimeout(() => Audio.levelUp(), 450);
  }

  function renderResult(result) {
    const current = profile();
    const state = weaponState(current, result.weapon.id);
    const oldProgress = Logic.expProgress(result.oldExp);
    const newProgress = Logic.expProgress(result.newExp);
    const levelChanged = result.newLevel > result.oldLevel;
    screens.result.innerHTML = `
      <section class="panel result-hero">
       <div class="result-layout">
        <div class="result-left">
        <div class="victory-banner">
          <span class="victory-slash" aria-hidden="true"></span>
          <h1 class="victory-title" id="result-title"><ruby>勝利<rt>しょうり</rt></ruby>！</h1>
          <p class="victory-english">VICTORY</p>
        </div>
        <p class="result-enemy"><strong>${result.enemy.name}</strong>を たおした！</p>
        <div class="hero-art">${Art.heroSVG(result.weapon.id, {
          level: result.newLevel,
          enhancement: state.enhancement,
          uid: 'result-hero'
        })}</div>
        ${result.newlyUnlocked ? `<div class="unlock-banner">🔓 あたらしい敵「${result.newlyUnlocked.name}」が解放された！</div>` : ''}
        ${levelChanged ? `<div class="level-up-banner">⭐ ${result.weapon.name}が Lv${result.newLevel} に レベルアップ！<br><span class="small">${Data.LEVEL_BENEFITS[result.newLevel - 1]}</span></div>` : ''}
        </div>
        <div class="result-right">
        <div class="reward-grid">
          <div class="reward-box"><span>コイン</span><strong>🪙 +${result.coins}</strong></div>
          <div class="reward-box"><span>強化石</span><strong>💎 +${result.stones}</strong></div>
          <div class="reward-box"><span>スコア</span><strong>${result.score}</strong></div>
        </div>
        <p>最大コンボ <strong>${result.maxCombo}</strong> ／ 正解 <strong>${result.correct}</strong>問 ／ ラウンド <strong>${result.rounds}</strong></p>
        <h2>${result.weapon.name}の経験値</h2>
        <div class="exp-breakdown">
          ${result.expReward.breakdown.map((item) => `<div>${escapeHtml(item.label)}： +${item.exp} EXP</div>`).join('')}
          <div><strong>合計： +${result.expReward.total} EXP</strong></div>
        </div>
        <div class="exp-track"><div id="result-exp-fill" class="exp-fill" style="width:${Math.round(oldProgress.ratio * 100)}%"></div></div>
        <p class="muted">Lv${result.newLevel} ／ EXP ${result.newExp}${newProgress.nextThreshold === null ? ' ／ レベルMAX' : ` ／ つぎまで あと ${newProgress.remaining}`}</p>
        ${result.canEnhance ? '<div class="unlock-banner">🔨 武器を強化できるようになったよ！</div>' : ''}
        <div class="button-row result-actions">
          <button id="result-upgrade" class="btn btn-gold ${result.canEnhance ? 'enhance-ready' : ''}">🔨 武器をきたえる</button>
          <button id="result-retry" class="btn btn-blue">もう一度たたかう</button>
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
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const fill = document.getElementById('result-exp-fill');
        if (fill) fill.style.width = `${Math.round(newProgress.ratio * 100)}%`;
      }, 180);
    });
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
