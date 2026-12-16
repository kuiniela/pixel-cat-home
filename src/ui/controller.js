(function (global) {
  const PixelCat = (global.PixelCat = global.PixelCat || {});
  const C = PixelCat.Config;
  const Audio = PixelCat.Audio;
  const Platform = PixelCat.Platform;

  function initApp() {
    const canvas = document.getElementById('gameCanvas');
    const game = new PixelCat.GameEngine();
    const renderer = new PixelCat.PixelRenderer(canvas);
    global.__PIXEL_CAT_GAME__ = game; // 方便调试观察

    // DOM refs
    const coinVal = document.getElementById('coinVal');
    const goldFishVal = document.getElementById('goldFishVal');
    const catCountVal = document.getElementById('catCountVal');
    const foodPctVal = document.getElementById('foodPctVal');
    const btnTime = document.getElementById('btnTime');
    const btnSound = document.getElementById('btnSound');
    const btnZGuide = document.getElementById('btnZGuide');

    const btnFeed = document.getElementById('btnFeed');
    const btnScoop = document.getElementById('btnScoop');
    const btnWand = document.getElementById('btnWand');
    const btnWork = document.getElementById('btnWork');
    const btnShop = document.getElementById('btnShop');
    const btnCats = document.getElementById('btnCats');

    const badgeFeed = document.getElementById('badgeFeed');
    const badgeScoop = document.getElementById('badgeScoop');
    const btnBrushQuick = document.getElementById('btnBrushQuick');
    const furCountBadge = document.getElementById('furCountBadge');
    const btnEditLayout = document.getElementById('btnEditLayout');
    const btnPanLeft = document.getElementById('btnPanLeft');
    const btnPanRight = document.getElementById('btnPanRight');
    const editToolbar = document.getElementById('editToolbar');
    const editToolbarHint = document.getElementById('editToolbarHint');
    const btnResetLayout = document.getElementById('btnResetLayout');
    const btnDoneEdit = document.getElementById('btnDoneEdit');
    const btnWeatherQuick = document.getElementById('btnWeatherQuick');
    const btnHeaterQuick = document.getElementById('btnHeaterQuick');
    const btnAirConQuick = document.getElementById('btnAirConQuick');
    const vetStatusChip = document.getElementById('vetStatusChip');
    const fxLayer = document.getElementById('fxLayer');
    const catMiniCard = document.getElementById('catMiniCard');
    const toastEl = document.getElementById('toast');

    const modalOverlay = document.getElementById('modalOverlay');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    const modalClose = document.getElementById('modalClose');

    const adOverlay = document.getElementById('adOverlay');
    const adLabel = document.getElementById('adLabel');
    const adCountdown = document.getElementById('adCountdown');
    const adBar = document.getElementById('adBar');

    let toastTimer = null;
    function showToast(msg) {
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
    }
    game.onToast = showToast;

    // 接入模拟激励视频广告 UI（M1 体验 IAA 变现节奏）
    Platform.setAdUiHandler((placementName, onComplete) => {
      adLabel.textContent = `模拟微信/抖音激励视频 · ${placementName}`;
      adOverlay.classList.add('open');
      let remain = 2.0;
      const total = 2.0;
      adBar.style.width = '0%';
      adCountdown.textContent = '2 秒后领取双倍奖励...';

      const timer = setInterval(() => {
        remain = Math.max(0, remain - 0.1);
        const pct = Math.round(((total - remain) / total) * 100);
        adBar.style.width = `${pct}%`;
        adCountdown.textContent = remain > 0 ? `${Math.ceil(remain)} 秒后领取奖励...` : '观看完成！';
        if (remain <= 0) {
          clearInterval(timer);
          adOverlay.classList.remove('open');
          onComplete(true);
        }
      }, 100);
    });

    // 更新 HUD
    function syncHUD() {
      coinVal.textContent = Math.floor(game.coins);
      goldFishVal.textContent = Math.floor(game.goldFish);
      catCountVal.textContent = game.cats.length;
      foodPctVal.textContent = `${Math.round(game.food)}%`;

      const todIcons = { day: '☀️', sunset: '🌇', night: '🌙' };
      const icon = todIcons[game.timeOfDay] || '☀️';
      if (game.timeMode === 'realtime') {
        btnTime.textContent = `${icon}${game.getRealClockText()}`;
        btnTime.title = '已同步现实世界时间（点击可手动预览昼夜）';
      } else {
        btnTime.textContent = `${icon}预览`;
        btnTime.title = '手动预览模式（继续点击可切回同步现实时间）';
      }

      badgeFeed.style.display = (game.food <= 20 || (!game.furniture.waterFountain && game.water <= 20)) ? 'flex' : 'none';
      if (game.poops.length > 0) {
        badgeScoop.style.display = 'flex';
        badgeScoop.textContent = game.poops.length;
      } else if ((game.litter ?? 100) <= 20) {
        badgeScoop.style.display = 'flex';
        badgeScoop.textContent = '!';
      } else {
        badgeScoop.style.display = 'none';
      }

      if (game.furballs && game.furballs.length > 0) {
        furCountBadge.style.display = 'inline-flex';
        furCountBadge.textContent = game.furballs.length;
      } else {
        furCountBadge.style.display = 'none';
      }

      btnWand.classList.toggle('active', game.wandMode || (game.rcMouse && game.rcMouse.active));
      btnZGuide.classList.toggle('active', game.showZGuide);

      // 🏡 横向全景滑屏按钮 & 🛠️ 装修模式状态同步
      if (btnEditLayout) {
        btnEditLayout.classList.toggle('active', Boolean(game.editMode));
        btnEditLayout.textContent = game.editMode ? '✅ 装修中' : '🛠️ 装修';
      }
      if (editToolbar) {
        editToolbar.classList.toggle('show', Boolean(game.editMode));
      }
      const maxCam = game.getMaxCameraX ? game.getMaxCameraX() : 0;
      if (btnPanLeft) btnPanLeft.classList.toggle('show', maxCam > 0 && (game.cameraX || 0) > 2);
      if (btnPanRight) btnPanRight.classList.toggle('show', maxCam > 0 && (game.cameraX || 0) < maxCam - 2);

      // 左上角天气与室温 / 暖炉 / 空调快捷芯片
      if (btnWeatherQuick) {
        const wInfo = PixelCat.Weather ? PixelCat.Weather.getConditionInfo(game.weatherCondition) : { icon: '☀️', label: '晴' };
        const indoor = game.getIndoorTemp();
        btnWeatherQuick.textContent = `${wInfo.icon} 室内${indoor}°C`;
        btnWeatherQuick.classList.toggle('cold', indoor < 16);
        btnWeatherQuick.classList.toggle('hot', indoor >= 30 || Boolean(game.furniture.heater && game.heaterOn));
      }
      if (btnHeaterQuick) {
        btnHeaterQuick.style.display = game.furniture.heater ? 'inline-flex' : 'none';
        btnHeaterQuick.textContent = game.heaterOn ? '🔥 暖炉开' : '🔥 暖炉关';
        btnHeaterQuick.classList.toggle('hot', Boolean(game.heaterOn));
      }
      if (btnAirConQuick) {
        btnAirConQuick.style.display = game.furniture.airCon ? 'inline-flex' : 'none';
        const rawMode = game.airConMode || 'off';
        const effMode = game.getAirConMode ? game.getAirConMode() : rawMode;
        btnAirConQuick.textContent =
          rawMode === 'cool' ? '❄️ 制冷22°'
            : rawMode === 'heat' ? '☀️ 制热25°'
              : rawMode === 'auto' ? (effMode === 'heat' ? '🍃 自动制热' : effMode === 'cool' ? '🍃 自动制冷' : '🍃 恒温24°')
                : '❄️ 空调关';
        btnAirConQuick.classList.toggle('active', rawMode === 'cool' || (rawMode === 'auto' && effMode !== 'heat'));
        btnAirConQuick.classList.toggle('hot', rawMode === 'heat' || (rawMode === 'auto' && effMode === 'heat'));
      }
      if (vetStatusChip) {
        const atVetCat = game.cats.find((c) => c.state === 'at_vet');
        if (atVetCat) {
          vetStatusChip.style.display = 'inline-flex';
          vetStatusChip.textContent = `🏥 ${atVetCat.name}住院 ${Math.ceil(atVetCat.vetTimer || 0)}s`;
        } else {
          vetStatusChip.style.display = 'none';
        }
      }

      // 点击撸猫后展示 4 秒轻量 MBTI 名片（展示大名+小名 + 具体岁数！）
      const inspected = game.inspectTimer > 0 && game.cats.find((c) => c.id === game.selectedCatId);
      if (inspected) {
        const st = C.STATE_LABELS[inspected.state] || inspected.state;
        const shownName = game.getDisplayName(inspected);
        const ageStr = game.formatCatAge ? game.formatCatAge(inspected) : '2岁 (成年)';
        catMiniCard.innerHTML = `
          <div class="cat-mini-top">
            <span class="mbti-badge" style="background:${inspected.mbtiInfo.color}">${inspected.mbti}</span>
            <span>${shownName} · ${ageStr}</span>
            <span class="cat-state-tag">${st}</span>
          </div>
          <div class="cat-mini-quote">“${inspected.mbtiInfo.quote}” · 好感 ♥${Math.round(inspected.affection)}</div>
        `;
        catMiniCard.classList.add('show');
      } else {
        catMiniCard.classList.remove('show');
      }
    }
    game.onStateChange = syncHUD;
    syncHUD();

    // 坐标换算：屏幕点击 → 视口逻辑像素 (144x204)
    function getLogicalCoords(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * C.WIDTH,
        y: ((clientY - rect.top) / rect.height) * C.HEIGHT,
      };
    }

    // 🏡 横向全景滑屏 + 🛠️ 自由拖拽家具交互状态
    let pointerDown = false;
    let downPt = null;
    let downCamX = 0;
    let didPan = false;
    let dragFurnOffset = { x: 0, y: 0 };
    let lastPointerViewportPt = null;
    let panGlideTarget = null;

    canvas.addEventListener('pointerdown', (e) => {
      const pt = getLogicalCoords(e);
      pointerDown = true;
      downPt = pt;
      downCamX = game.cameraX || 0;
      didPan = false;
      panGlideTarget = null;
      lastPointerViewportPt = pt;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}

      const wx = pt.x + (game.cameraX || 0);
      const wy = pt.y;

      if (game.editMode) {
        const hitId = game.getHitFurniture(wx, wy);
        if (hitId) {
          game.draggingFurnId = hitId;
          const all = game.getAllFurnitureItems ? game.getAllFurnitureItems() : [];
          const hitItem = all.find((f) => f.id === hitId);
          if (hitItem) {
            dragFurnOffset = { x: wx - hitItem.x, y: wy - hitItem.y };
            if (editToolbarHint) {
              editToolbarHint.textContent = `✋ 拖动：${hitItem.name}${hitItem.type === 'wall' ? '(沿墙横移)' : '(地板任摆)'}`;
            }
          }
          Audio.click();
        }
        return;
      }

      if (game.wandMode) {
        game.updateWandPos(wx, wy, true);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      const pt = getLogicalCoords(e);
      lastPointerViewportPt = pt;

      if (game.editMode) {
        if (!pointerDown) return;
        if (game.draggingFurnId) {
          const wx = pt.x + (game.cameraX || 0);
          game.moveFurniture(game.draggingFurnId, wx - dragFurnOffset.x, pt.y - dragFurnOffset.y);
          return;
        }
        if (downPt && game.getMaxCameraX() > 0) {
          const dx = pt.x - downPt.x;
          if (Math.abs(dx) > 3) didPan = true;
          game.setCameraX(downCamX - dx);
          syncHUD();
        }
        return;
      }

      if (game.wandMode) {
        game.updateWandPos(pt.x + (game.cameraX || 0), pt.y, true);
        return;
      }

      if (pointerDown && downPt && game.getMaxCameraX() > 0) {
        const dx = pt.x - downPt.x;
        if (Math.abs(dx) > 5) {
          didPan = true;
          game.setCameraX(downCamX - dx);
          syncHUD();
        }
      }
    });

    function finishPointer(e) {
      if (!pointerDown) return;
      const pt = e ? getLogicalCoords(e) : lastPointerViewportPt;
      const wasDraggingFurn = Boolean(game.draggingFurnId);
      pointerDown = false;
      lastPointerViewportPt = null;

      if (game.editMode) {
        if (wasDraggingFurn) {
          game.draggingFurnId = null;
          game.save();
          if (editToolbarHint) editToolbarHint.textContent = '🛠️ 拖家具自由摆(拖边缘自动滑屏)';
        }
        syncHUD();
        return;
      }

      if (!game.wandMode && !didPan && pt) {
        game.handleCanvasTap(pt.x + (game.cameraX || 0), pt.y);
      }
      downPt = null;
      didPan = false;
    }

    canvas.addEventListener('pointerup', finishPointer);
    canvas.addEventListener('pointercancel', finishPointer);
    canvas.addEventListener('pointerleave', () => {
      if (game.wandMode) game.updateWandPos((game.cameraX || 0) + 72, 144, false);
    });

    // 快捷滑屏箭头 & 装修按钮
    if (btnEditLayout) btnEditLayout.onclick = () => { game.toggleEditMode(); };
    if (btnDoneEdit) btnDoneEdit.onclick = () => { game.toggleEditMode(false); };
    if (btnResetLayout) btnResetLayout.onclick = () => { game.resetFurnitureLayout(); };
    if (btnPanLeft) {
      btnPanLeft.onclick = () => {
        Audio.click();
        panGlideTarget = Math.max(0, (game.cameraX || 0) - 96);
      };
    }
    if (btnPanRight) {
      btnPanRight.onclick = () => {
        Audio.click();
        panGlideTarget = Math.min(game.getMaxCameraX(), (game.cameraX || 0) + 96);
      };
    }

    // 顶部功能按钮
    btnTime.onclick = () => game.cycleTimeOfDay();
    btnSound.onclick = () => {
      const muted = Audio.toggleMute();
      btnSound.textContent = muted ? '🔇' : '🔊';
      showToast(muted ? '已静音' : '音效已开启');
    };
    btnZGuide.onclick = () => {
      game.showZGuide = !game.showZGuide;
      Audio.click();
      syncHUD();
      showToast(game.showZGuide ? '已显示 Z 轴高度辅助线' : '已关闭高度辅助线');
    };

    // 底部 6 大主操作 + 快捷梳毛
    btnFeed.onclick = () => openFeedModal('all');
    btnScoop.onclick = () => {
      if (game.poops.length > 0) {
        game.scoopPoop();
      } else {
        openLitterModal();
      }
    };
    game.onOpenLitterModal = openLitterModal;
    btnWand.onclick = () => openPlayModal();
    btnWork.onclick = () => openWorkModal();
    btnShop.onclick = () => openShopModal('furniture');
    btnCats.onclick = () => openCatsModal();
    btnBrushQuick.onclick = () => game.brushAndSweepFur();
    if (btnWeatherQuick) btnWeatherQuick.onclick = () => game.cycleWeatherMode();
    if (btnHeaterQuick) btnHeaterQuick.onclick = () => game.toggleHeater();
    if (btnAirConQuick) btnAirConQuick.onclick = () => game.toggleAirCon();

    // 弹窗控制
    function openModal(title, html) {
      game.toggleWandMode(false);
      modalTitle.textContent = title;
      modalBody.innerHTML = html;
      modalOverlay.classList.add('open');
      Audio.click();
    }

    function closeModal() {
      modalOverlay.classList.remove('open');
    }
    modalClose.onclick = closeModal;
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });

    // ============ 喂食与趣味味觉试吃弹窗（添粮 / 换水 / 🍋酸辣虚空刨屎 & 🍤虾/🥩牛肉/🥛羊奶试吃！） ============
    function openFeedModal(targetCatId = 'all') {
      const targetBtns = `
        <button class="cat-pick-btn ${targetCatId === 'all' ? 'selected' : ''}" data-feedtarget="all">🌟 全屋一起试吃</button>
        ${game.cats.map((c) => `
          <button class="cat-pick-btn ${targetCatId === c.id ? 'selected' : ''}" data-feedtarget="${c.id}">
            <span class="cat-dot" style="background:${c.palette.body}; border-color:${c.palette.stripe}"></span>
            <span>${c.name}</span>
          </button>
        `).join('')}
      `;

      const treatsHtml = (C.TASTE_TREATS || []).map((t) => `
        <div class="card-item">
          <div class="card-left">
            <div class="card-title">${t.icon} ${t.name}</div>
            <div class="card-sub">${t.desc}</div>
          </div>
          <button class="mini-btn primary" data-treat="${t.id}">喂食 💰${t.price}</button>
        </div>
      `).join('');

      openModal('🥣 喂食与口味试吃', `
        <div class="card-list" style="margin-bottom:10px">
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🥣 添满日常猫粮（当前余粮 ${Math.round(game.food)}%）</div>
              <div class="card-sub">填满猫粮碗，猫猫们会 360° 围碗干饭或乖乖排队</div>
            </div>
            <button id="btnModalRefillFood" class="mini-btn primary">倒满 💰${C.FOOD_REFILL_COST}</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">💧 换满日常清水（${game.furniture.waterFountain ? '自动饮水机已满' : `当前 ${Math.round(game.water)}%`}）</div>
              <div class="card-sub">${game.furniture.waterFountain ? '已装备自动流动饮水机，永不断水~' : '换上清凉鲜水，猫猫喝前还会拍两下水面'}</div>
            </div>
            ${game.furniture.waterFountain ? '<span class="owned-tag">活水满</span>' : `<button id="btnModalRefillWater" class="mini-btn">换水 💰${C.WATER_REFILL_COST}</button>`}
          </div>
        </div>
        <p class="modal-tip">👅 <strong>趣味试吃 & 口味探索</strong>：大部分猫讨厌酸辣会触发「虚空刨屎」（极少数铁胃猫不敏感！）；每只猫对虾、牛肉、羊奶都有独立好恶，喂完自动写入猫猫详情档案！</p>
        <div class="cat-pick-grid" style="margin-bottom:8px">${targetBtns}</div>
        <div class="card-list">${treatsHtml}</div>
      `);

      document.getElementById('btnModalRefillFood').onclick = () => {
        if (game.refillFood()) closeModal();
      };
      const btnW = document.getElementById('btnModalRefillWater');
      if (btnW) {
        btnW.onclick = () => {
          if (game.refillWater()) closeModal();
        };
      }
      modalBody.querySelectorAll('[data-feedtarget]').forEach((b) => {
        b.onclick = () => openFeedModal(b.dataset.feedtarget);
      });
      modalBody.querySelectorAll('[data-treat]').forEach((b) => {
        b.onclick = () => {
          if (game.feedTreat(b.dataset.treat, targetCatId)) closeModal();
        };
      });
    }

    // ============ 🧹 猫砂盆管理弹窗（查看猫砂余量 / 倒入囤货猫砂 / 快捷购买新猫砂！） ============
    function openLitterModal() {
      const litPct = Math.round(Number.isFinite(game.litter) ? game.litter : 100);
      const bags = game.inventory.litterBags || 0;
      const price = C.LITTER_BAG_PRICE || 24;
      const statusHint = litPct <= 0
        ? '⚠️ 猫砂已经彻底用完见底，猫猫们正在抗议拒拉！快买一袋新猫砂倒满吧~'
        : litPct <= 25
          ? `⚠️ 猫砂仅剩 ${litPct}% 快见底啦，建议立刻补充新猫砂！`
          : `当前猫砂盆干干净净，盆内余砂 ${litPct}%（每次埋砂与铲屎都会真实消耗猫砂）`;

      openModal('🧹 猫砂盆管理与添砂', `
        <div class="card-list">
          <div class="card-item" style="flex-direction:column;align-items:stretch;gap:6px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="card-title">🪨 盆内猫砂余量：${litPct}%</div>
              <span class="owned-tag">囤货 ${bags} 袋</span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${litPct}%;background:${litPct <= 20 ? '#e63946' : '#e9d8a6'}"></div></div>
            <div class="card-sub">${statusHint}</div>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🎒 倒入背包囤货猫砂</div>
              <div class="card-sub">当前持有 ${bags} 袋，倒 1 袋即可瞬间补满至 100%</div>
            </div>
            <button id="btnPourBag" class="mini-btn ${bags > 0 && litPct < 98 ? 'primary' : ''}">倒 1 袋</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🛒 快捷购买并倒满猫砂</div>
              <div class="card-sub">当场买 1 袋「除臭豆腐猫砂」并直接倒满整盆（100%）</div>
            </div>
            <button id="btnBuyPourLitter" class="mini-btn gold-btn">买并倒满 💰${price}</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🛍️ 去商店批量囤猫砂</div>
              <div class="card-sub">可在商店「🛍️ 药/玩具」随时囤购多袋猫砂备用</div>
            </div>
            <button id="btnGoShopLitter" class="mini-btn">去商店</button>
          </div>
        </div>
      `);

      document.getElementById('btnPourBag').onclick = () => {
        if (game.pourLitter()) closeModal();
      };
      document.getElementById('btnBuyPourLitter').onclick = () => {
        if (game.quickBuyAndPourLitter()) closeModal();
      };
      document.getElementById('btnGoShopLitter').onclick = () => openShopModal('item');
    }

    // ============ 逗猫玩具箱弹窗（选择羽毛逗猫棒 / 电动小老鼠，含电量与掏出按钮） ============
    function openPlayModal() {
      const wandOn = Boolean(game.wandMode);
      const hasMouse = Boolean(game.furniture.rcMouse);
      const mouseOn = Boolean(game.rcMouse && game.rcMouse.active);
      const mouseBat = Math.ceil((game.rcMouse && game.rcMouse.battery) || 0);
      const stuckWhere = game.rcMouse && game.rcMouse.stuckUnder;

      const mouseAction = hasMouse
        ? `<button id="btnPickMouse" class="mini-btn ${mouseOn ? 'danger' : 'primary'}">${mouseOn ? '提前收回' : '放出乱跑(30s)'}</button>`
        : `<button id="btnBuyMouseNow" class="mini-btn gold-btn">去商店买 (💰55)</button>`;

      const mouseStatusTag = mouseOn
        ? `<span class="owned-tag">${stuckWhere ? `钻进${stuckWhere === 'bed' ? '床底' : '沙发底'}!` : `🔋剩 ${mouseBat}s`}</span>`
        : '';

      modalTitle.textContent = '🎣 选择逗猫玩具';
      modalBody.innerHTML = `
        <p class="modal-tip">选一种玩具陪猫猫玩耍吧！电动老鼠每次充满电可跑 30 秒，还会钻进床底/沙发底哦~</p>
        <div class="card-list">
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🎣 羽毛逗猫棒 ${wandOn ? '<span class="owned-tag">使用中</span>' : ''}</div>
              <div class="card-sub">手指/鼠标在画布任意高度滑动，可引猫跳上窗台和猫爬架！</div>
            </div>
            <button id="btnPickWand" class="mini-btn ${wandOn ? 'danger' : 'primary'}">${wandOn ? '收起逗猫棒' : '拿起逗猫棒'}</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🐭 电动小老鼠 ${mouseStatusTag}</div>
              <div class="card-sub">全屋无规则急转乱窜！钻进床底/沙发底时，点缝隙即可掏出~</div>
            </div>
            ${mouseAction}
          </div>
        </div>
      `;
      modalOverlay.classList.add('open');
      Audio.click();

      document.getElementById('btnPickWand').onclick = () => {
        game.toggleWandMode(!wandOn);
        closeModal();
      };
      const btnPickMouse = document.getElementById('btnPickMouse');
      if (btnPickMouse) {
        btnPickMouse.onclick = () => {
          game.toggleRcMouse(!mouseOn);
          closeModal();
        };
      }
      const btnBuyMouseNow = document.getElementById('btnBuyMouseNow');
      if (btnBuyMouseNow) {
        btnBuyMouseNow.onclick = () => openShopModal('item');
      }
    }

    // ============ 打工赚猫币弹窗 ============
    let activeGig = null;
    let gigProgress = 0;

    function openWorkModal() {
      activeGig = null;
      gigProgress = 0;
      const listHtml = C.WORK_GIGS.map((g) => `
        <div class="card-item">
          <div class="card-left">
            <div class="card-title">${g.icon} ${g.title}</div>
            <div class="card-sub">${g.desc}（连点 ${g.clicks} 下）</div>
          </div>
          <button class="mini-btn primary" data-gig="${g.id}">赚 +${g.reward}</button>
        </div>
      `).join('');

      openModal('💼 打工赚猫币', `
        <p class="modal-tip">选一份零工快速赚猫粮钱，完工后可体验「看激励广告 2× 翻倍」！</p>
        <div class="card-list">${listHtml}</div>
      `);

      modalBody.querySelectorAll('[data-gig]').forEach((btn) => {
        btn.onclick = () => {
          const gig = C.WORK_GIGS.find((x) => x.id === btn.dataset.gig);
          if (gig) startWorkGig(gig);
        };
      });
    }

    function startWorkGig(gig) {
      activeGig = gig;
      gigProgress = 0;
      renderGigProgress();
    }

    function renderGigProgress() {
      const pct = Math.round((gigProgress / activeGig.clicks) * 100);
      if (gigProgress < activeGig.clicks) {
        modalBody.innerHTML = `
          <div class="work-box">
            <div class="work-icon">${activeGig.icon}</div>
            <div class="work-name">${activeGig.title}</div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            <div class="work-count">进度：${gigProgress} / ${activeGig.clicks}</div>
            <button id="btnWorkTap" class="big-tap-btn">疯狂打工！点我 (+1)</button>
          </div>
        `;
        document.getElementById('btnWorkTap').onclick = () => {
          gigProgress += 1;
          Audio.click();
          Platform.vibrateShort();
          renderGigProgress();
        };
      } else {
        game.stats.totalWorks += 1;
        Audio.coin();
        modalBody.innerHTML = `
          <div class="work-box">
            <div class="work-icon">🎉</div>
            <div class="work-name">打工完成！赚到 ${activeGig.reward} 猫币</div>
            <p class="modal-tip">提示：这是纯广告变现（IAA）最核心的高转化触点</p>
            <div class="reward-actions">
              <button id="btnClaimNormal" class="mini-btn">直接领取 💰+${activeGig.reward}</button>
              <button id="btnClaimAd" class="mini-btn ad-btn">📺 看广告 2× (+🐟2)</button>
            </div>
          </div>
        `;
        document.getElementById('btnClaimNormal').onclick = () => {
          game.addCoins(activeGig.reward, 72, 110, `打工 +${activeGig.reward}`);
          closeModal();
        };
        document.getElementById('btnClaimAd').onclick = () => {
          Platform.showRewardedAd('打工双倍工资+金鱼干', (ok) => {
            if (ok) {
              game.addCoins(activeGig.reward * 2, 72, 110, `双倍工资 +${activeGig.reward * 2}`);
              game.addGoldFish(2, 72, 92, '🐟 +2 金鱼干');
              showToast(`📺 广告奖励到账！获得 💰${activeGig.reward * 2} + 🐟2 金鱼干`);
              closeModal();
            }
          });
        };
      }
    }

    // ============ 图文卡片式双货币商店（像素商品图 + 商品名 + 描述 + 价格 + 隐藏彩蛋猫专区） ============
    function openShopModal(tab = 'furniture') {
      const renderGrid = (cat) =>
        `<div class="shop-grid">` +
        C.SHOP_ITEMS.filter((i) => i.category === cat).map((item) => {
          const isHouseMax = item.id === 'house_expand' && game.houseLevel >= (C.HOUSE_LEVELS.length - 1);
          const isCatCapMax = item.id === 'cat_slot_expand' && game.getMaxCats() >= (C.ABS_MAX_CATS || 30);
          const owned =
            isHouseMax ||
            isCatCapMax ||
            (!item.repeatable && item.furnitureKey && game.furniture[item.furnitureKey]) ||
            (item.specialBreedId && game.cats.some((c) => c.breedId === item.specialBreedId));
          const isGold = item.currency === 'goldfish';
          const actualPrice = item.id === 'house_expand' ? game.getHouseExpandPrice() : item.price;
          const nextLv = item.id === 'house_expand' && !isHouseMax ? C.HOUSE_LEVELS[game.houseLevel + 1] : null;
          const placedCount = item.placeKind && game.getFurnitureCount ? game.getFurnitureCount(item.placeKind) : 0;
          const alreadyUpgraded = Boolean(item.repeatable && item.furnitureKey && game.furniture[item.furnitureKey]);
          const priceLabel = item.id === 'house_expand' && nextLv
            ? `🐟 ${actualPrice} 升${nextLv.name.slice(0, 4)}`
            : alreadyUpgraded
              ? (isGold ? `🐟 ${actualPrice} 再摆 1 件` : `💰 ${actualPrice} 再摆 1 件`)
              : (isGold ? `🐟 ${actualPrice} 金鱼干` : `💰 ${actualPrice} 猫币`);
          const btnClass = isGold ? 'shop-buy-btn mini-btn gold-btn' : 'shop-buy-btn mini-btn primary';
          const badge = item.id === 'rename_card'
            ? `（持有 ${game.inventory.renameCards || 0}）`
            : item.id === 'cat_litter'
              ? `（囤货 ${game.inventory.litterBags || 0}袋）`
              : item.id === 'cat_slot_expand'
                ? `（上限 ${game.getMaxCats()}/${C.ABS_MAX_CATS || 30}）`
                : item.id === 'house_expand'
                  ? `（Lv.${(game.houseLevel || 0) + 1}/3）`
                  : (item.placeKind && placedCount > 0)
                    ? `（已摆 ${placedCount}）`
                    : '';
          const descText = item.id === 'house_expand'
            ? (isHouseMax
              ? '已扩建至最高级「全景三厅豪宅」：3扇观景窗 + 空中长猫道 + 全屋自由装修！'
              : `当前「${C.HOUSE_LEVELS[game.houseLevel].name}」→ 升级「${nextLv.name}」：${nextLv.desc}`)
            : item.desc;
          const ownedText = isHouseMax ? '✓ 已满级豪宅' : isCatCapMax ? '✓ 已达上限' : '✓ 已拥有';
          return `
            <div class="shop-card">
              <canvas class="shop-thumb" width="32" height="32" data-icon="${item.iconKey}"></canvas>
              <div class="shop-name">${item.name}${badge}</div>
              <div class="shop-desc">${descText}</div>
              ${
                owned
                  ? `<span class="owned-tag" style="width:100%;text-align:center">${ownedText}</span>`
                  : `<button class="${btnClass}" data-buy="${item.id}">${priceLabel}</button>`
              }
            </div>
          `;
        }).join('') +
        `</div>`;

      const useCardBar =
        tab === 'item'
          ? `
            <div class="card-item" style="margin-bottom:6px">
              <div class="card-left">
                <div class="card-title">🪨 猫砂余量 ${Math.round(game.litter ?? 100)}% · 囤货 ${game.inventory.litterBags || 0} 袋</div>
                <div class="card-sub">铲屎和埋砂会消耗猫砂，点此一键倒入囤货新砂</div>
              </div>
              <button id="btnShopPourLitter" class="mini-btn ${(game.inventory.litterBags || 0) > 0 && (game.litter ?? 100) < 98 ? 'primary' : ''}">倒满猫砂</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🎒 我的改名卡：${game.inventory.renameCards || 0} 张</div>
                <div class="card-sub">使用改名卡可任选家中一只猫重新起大名/小名</div>
              </div>
              <button id="btnUseRenameCard" class="mini-btn ${(game.inventory.renameCards || 0) > 0 ? 'gold-btn' : ''}">选猫改名</button>
            </div>
          `
          : '';

      const goldfishTabHtml = `
        <p class="modal-tip">🐟 <strong>金鱼干</strong>是猫窝的稀有货币，可买高颜值家具、珍稀盲盒、隐藏彩蛋猫与改名卡，看广告即可免费攒！</p>
        <div class="card-list">
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">📺 看激励广告领金鱼干</div>
              <div class="card-sub">免费赞助猫窝，每次立刻领取 🐟 +${C.AD_GOLDFISH_REWARD} 条金鱼干</div>
            </div>
            <button id="btnShopAdFish" class="mini-btn ad-btn">领 🐟+${C.AD_GOLDFISH_REWARD}</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🔄 猫币兑换金鱼干</div>
              <div class="card-sub">打工攒的普通猫币 💰${C.COINS_TO_GOLDFISH_COST} 换 🐟${C.COINS_TO_GOLDFISH_AMOUNT} 金鱼干</div>
            </div>
            <button id="btnExchangeFish" class="mini-btn primary">💰${C.COINS_TO_GOLDFISH_COST} 换 🐟${C.COINS_TO_GOLDFISH_AMOUNT}</button>
          </div>
        </div>
      `;

      const tabs = `
        <div class="tab-bar">
          <button class="tab-btn ${tab === 'furniture' ? 'active' : ''}" data-stab="furniture">🏠 家具</button>
          <button class="tab-btn ${tab === 'item' ? 'active' : ''}" data-stab="item">🛍️ 药/玩具</button>
          <button class="tab-btn ${tab === 'special' ? 'active' : ''}" data-stab="special">🌟 隐藏猫</button>
          <button class="tab-btn ${tab === 'goldfish' ? 'active' : ''}" data-stab="goldfish">🐟 领金鱼</button>
        </div>
      `;

      const specialHint =
        tab === 'special'
          ? `<p class="modal-tip">🌟 <strong>隐藏限定彩蛋猫</strong>：拥有独一无二的像素外形与专属彩蛋交互（放电动小老鼠试试看！）</p>`
          : '';

      const durBar =
        tab === 'furniture'
          ? (() => {
              const sDur = Math.round((game.durability && game.durability.sofa) ?? 100);
              const tDur = Math.round((game.durability && game.durability.tree) ?? 100);
              return `
                <div class="card-item" style="margin-bottom:8px">
                  <div class="card-left">
                    <div class="card-title">🧵 家具磨爪耐久：🛋️沙发 ${sDur}% · 🏰爬架 ${tDur}%</div>
                    <div class="card-sub">猫站立磨爪会损耗耐久并出现抓痕，可随时花 💰15 翻新修补</div>
                  </div>
                  <div class="pool-actions">
                    ${sDur < 96 ? `<button class="mini-btn primary" data-repair="sofa">修沙发💰15</button>` : ''}
                    ${tDur < 96 ? `<button class="mini-btn primary" data-repair="tree">修爬架💰15</button>` : ''}
                    ${sDur >= 96 && tDur >= 96 ? `<span class="owned-tag">完好</span>` : ''}
                  </div>
                </div>
              `;
            })()
          : '';

      const bodyHtml =
        tab === 'goldfish'
          ? goldfishTabHtml
          : `<p class="modal-tip">余额：💰 ${Math.floor(game.coins)} 猫币 · 🐟 ${Math.floor(game.goldFish)} 金鱼干</p>${specialHint}${durBar}${useCardBar}${renderGrid(tab)}`;

      openModal('🛍️ 像素猫窝商店', tabs + bodyHtml);

      // 绘制每个商品卡片的 32x32 像素缩略图！
      modalBody.querySelectorAll('canvas[data-icon]').forEach((cv) => {
        PixelCat.PixelRenderer.drawShopIcon(cv, cv.dataset.icon);
      });

      modalBody.querySelectorAll('[data-stab]').forEach((b) => {
        b.onclick = () => openShopModal(b.dataset.stab);
      });
      modalBody.querySelectorAll('[data-buy]').forEach((b) => {
        b.onclick = () => {
          const res = game.buyShopItem(b.dataset.buy);
          if (res && res.specialAdopt && res.pending) {
            openMysteryRevealModal(res.pending);
          } else if (res) {
            openShopModal(tab);
          }
        };
      });
      modalBody.querySelectorAll('[data-repair]').forEach((b) => {
        b.onclick = () => {
          if (game.repairFurniture(b.dataset.repair)) openShopModal('furniture');
        };
      });
      const btnShopPourLitter = document.getElementById('btnShopPourLitter');
      if (btnShopPourLitter) {
        btnShopPourLitter.onclick = () => {
          if (game.pourLitter()) openShopModal('item');
        };
      }
      const btnUseCard = document.getElementById('btnUseRenameCard');
      if (btnUseCard) {
        btnUseCard.onclick = () => openRenameCardPickerModal();
      }
      const btnShopAdFish = document.getElementById('btnShopAdFish');
      if (btnShopAdFish) {
        btnShopAdFish.onclick = () => {
          closeModal();
          Platform.showRewardedAd('免费领取金鱼干', (ok) => {
            if (ok) {
              game.addGoldFish(C.AD_GOLDFISH_REWARD, 72, 100, `🐟 +${C.AD_GOLDFISH_REWARD} 金鱼干`);
              openShopModal('goldfish');
            }
          });
        };
      }
      const btnExchangeFish = document.getElementById('btnExchangeFish');
      if (btnExchangeFish) {
        btnExchangeFish.onclick = () => {
          if (game.exchangeCoinsForGoldFish()) openShopModal('goldfish');
        };
      }
    }

    // ============ 道具「改名卡」选猫改名弹窗 ============
    function openRenameCardPickerModal(selectedId = null) {
      const cards = game.inventory.renameCards || 0;
      if (cards < 1) {
        showToast('背包里还没有改名卡，先用 🐟5 金鱼干买一张吧！');
        return;
      }
      const activeId = selectedId || (game.cats[0] && game.cats[0].id);
      const activeCat = game.cats.find((c) => c.id === activeId) || game.cats[0];
      if (!activeCat) return;

      const pickBtns = game.cats.map((c) => `
        <button class="cat-pick-btn ${c.id === activeCat.id ? 'selected' : ''}" data-pickcat="${c.id}">
          <span class="cat-dot" style="background:${c.palette.body}; border-color:${c.palette.stripe}"></span>
          <span>${c.name}</span>
        </button>
      `).join('');

      openModal('🏷️ 使用改名卡（选猫改名）', `
        <p class="modal-tip">当前持有改名卡：<strong>${cards}</strong> 张 · 请选择要改名的猫猫：</p>
        <div class="cat-pick-grid">${pickBtns}</div>
        <div class="form-field">
          <label class="form-label">新大名（必填，最多 8 字）</label>
          <input id="inpCardFormal" class="name-input" maxlength="8" value="${activeCat.name}" />
        </div>
        <div class="form-field">
          <label class="form-label">新小名（选填，最多 8 字）</label>
          <input id="inpCardNick" class="name-input" maxlength="8" value="${activeCat.nickname || ''}" placeholder="例如：胖墩儿 / 乖宝" />
        </div>
        <div class="reward-actions">
          <button id="btnApplyCard" class="mini-btn gold-btn">消耗 1 张改名卡并确认</button>
          <button id="btnBackShop" class="mini-btn">返回商店</button>
        </div>
      `);

      modalBody.querySelectorAll('[data-pickcat]').forEach((b) => {
        b.onclick = () => openRenameCardPickerModal(b.dataset.pickcat);
      });
      document.getElementById('btnApplyCard').onclick = () => {
        const res = game.renameCatWithCard(
          activeCat.id,
          document.getElementById('inpCardFormal').value,
          document.getElementById('inpCardNick').value
        );
        showToast(res.msg);
        if (res.ok) openCatsModal('owned');
      };
      document.getElementById('btnBackShop').onclick = () => openShopModal('item');
    }

    // ============ 惊喜盲盒揭晓 & 领养当场唯一命名弹窗 ============
    function openMysteryRevealModal(pending) {
      const rarityColors = { common: '#6c757d', uncommon: '#457b9d', rare: '#e9963e', epic: '#9b5de5', legend: '#e63946' };
      const rarityBg = rarityColors[pending.rarity] || '#6c757d';
      const isMale = pending.gender === 'male';
      const genderBadge = `<span class="gender-tag ${isMale ? 'male' : 'female'}">${isMale ? '♂ 男孩' : '♀ 女孩'}</span>`;
      const rareMaleCalico = pending.breedId === 'calico' && isMale
        ? `<span class="alpha-tag">🌟 极稀有·公三花</span>`
        : '';
      const oddBadge = pending.oddEyes
        ? `<span class="odd-eye-tag">👁️ 极稀有·蓝金异瞳</span>`
        : '';

      openModal('✨ 惊喜盲盒开箱！', `
        <div class="mystery-hero">
          <canvas id="revealPortrait" class="reveal-portrait" width="32" height="32"></canvas>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center">
            <span class="mbti-badge" style="background:${rarityBg}">${pending.rarityLabel || '常见'}</span>
            <strong style="font-size:15px;color:#ffe6a7">${pending.breed}</strong>
            ${genderBadge}
            <span class="mbti-badge" style="background:${pending.mbtiInfo.color}">${pending.mbti}</span>
            ${rareMaleCalico}
            ${oddBadge}
          </div>
          <div style="font-size:12px;color:#72efdd">${pending.mbtiInfo.title}</div>
          <div class="cat-quote">“${pending.mbtiInfo.quote}”</div>
          <div class="cat-perk">✨ ${pending.mbtiInfo.perk}</div>
        </div>
        <p class="modal-tip">🪪 <strong>领养唯一一次免费起名</strong>：入户后即锁定大名和小名，之后改名需在商店购买「🏷️ 改名卡」。</p>
        <div class="form-field">
          <label class="form-label">给它取个大名（必填，最多 8 字）</label>
          <input id="inpAdoptFormal" class="name-input" maxlength="8" value="${pending.defaultName}" />
        </div>
        <div class="form-field">
          <label class="form-label">再取个亲昵小名（选填，平时撸猫会喊它）</label>
          <input id="inpAdoptNick" class="name-input" maxlength="8" placeholder="例如：小糯米 / 煤蛋儿" />
        </div>
        <button id="btnConfirmAdoptName" class="big-tap-btn">🎉 确认命名，带新猫回家！</button>
      `);

      const portrait = document.getElementById('revealPortrait');
      if (portrait) PixelCat.PixelRenderer.drawCatPortrait(portrait, pending.palette, pending.breedId, pending.oddEyes);

      document.getElementById('btnConfirmAdoptName').onclick = () => {
        const formal = document.getElementById('inpAdoptFormal').value;
        const nick = document.getElementById('inpAdoptNick').value;
        game.finalizeAdoptedCat(pending, formal, nick);
        closeModal();
      };
    }

    // ============ 猫舍：MBTI 猫格身份证（含老大👑） + 盲盒领养 + 总监测试 ============
    function openCatsModal(tab = 'owned') {
      const alphaId = game.getAlphaCatId();
      const ownedHtml = game.cats.map((c) => {
        const st = C.STATE_LABELS[c.state] || c.state;
        const mi = c.mbtiInfo;
        const shownName = game.getDisplayName(c);
        const alphaBadge = alphaId === c.id ? `<span class="alpha-tag">👑 猫窝老大</span>` : '';
        const oddBadge = c.oddEyes ? `<span class="odd-eye-tag">👁️ 异瞳</span>` : '';
        const vetBadge = c.state === 'at_vet'
          ? `<span class="sick-tag" style="background:#0077b6;color:#caf0f8">🏥 住院中(${Math.ceil(c.vetTimer || 0)}s)</span>`
          : '';
        const sickBadge = (c.sick && c.state !== 'at_vet')
          ? `<span class="sick-tag">${c.sick === 'hairball' ? '🤢 毛球症' : '🤧 感冒'}</span>`
          : '';
        const vetActionBtn = (c.sick && c.state !== 'at_vet')
          ? `<div style="margin-top:6px;display:flex;justify-content:flex-end"><button class="mini-btn primary" data-vet="${c.id}">🏥 送去宠物医院住院 (💰30)</button></div>`
          : '';
        const isMale = c.gender !== 'female';
        const genderBadge = `<span class="gender-tag ${isMale ? 'male' : 'female'}">${isMale ? '♂' : '♀'}</span>`;
        const ageText = game.formatCatAge ? game.formatCatAge(c) : '2岁 (成年)';
        const weightVal = Number.isFinite(c.weight) ? c.weight.toFixed(1) : '4.2';
        const weightNote = (c.weight || 4) >= 6.2 ? `${weightVal}kg(微胖)` : `${weightVal}kg`;
        const temperament = game.isStubborn(c) ? '倔脾气(爱争老大)' : (c.submittedToId ? '已服从老大' : '温顺好说话');
        const tasteChips = [];
        const rev = c.revealedTastes || {};
        const ts = c.tastes || {};
        if (rev.sour) tasteChips.push(ts.sour === 'hate' ? '🍋怕酸(刨屎)' : '🍋不怕酸');
        if (rev.spicy) tasteChips.push(ts.spicy === 'hate' ? '🌶️怕辣(刨屎)' : '🌶️不怕辣');
        if (rev.shrimp) tasteChips.push(ts.shrimp === 'love' ? '🍤❤️爱虾' : ts.shrimp === 'dislike' ? '🍤💢不吃虾' : '🍤一般');
        if (rev.beef) tasteChips.push(ts.beef === 'love' ? '🥩❤️爱牛肉' : ts.beef === 'dislike' ? '🥩💢不吃牛' : '🥩一般');
        if (rev.milk) tasteChips.push(ts.milk === 'love' ? '🥛❤️爱羊奶' : ts.milk === 'dislike' ? '🥛💢不爱奶' : '🥛一般');
        const tasteLine = tasteChips.length > 0
          ? `👅 口味：${tasteChips.join(' · ')}`
          : '👅 口味：未知（点底部「喂食 → 趣味试吃」解锁偏好）';
        return `
          <div class="cat-card">
            <div class="cat-card-head">
              <span class="cat-dot" style="background:${c.palette.body}; border-color:${c.palette.stripe}"></span>
              <span class="cat-name">${shownName}</span>
              ${genderBadge}
              ${alphaBadge}
              ${oddBadge}
              ${vetBadge}
              ${sickBadge}
              <span class="mbti-badge" style="background:${mi.color}">${c.mbti}</span>
              <span class="cat-state-tag">${st}</span>
            </div>
            <div class="cat-quote">“${mi.quote}”</div>
            <div class="cat-perk">✨ ${mi.title} · ${mi.perk}</div>
            <div class="cat-trait">${c.breed} · 🎂 ${ageText} · ⚖️${weightNote} · ${temperament} · 好感 ♥${Math.round(c.affection)}</div>
            <div class="cat-trait" style="color:#ffd166">${tasteLine}</div>
            <div class="stat-grid">
              <div class="stat-row"><span>饱食</span><div class="bar"><i style="width:${Math.round(c.hunger)}%;background:#f4a261"></i></div></div>
              <div class="stat-row"><span>精力</span><div class="bar"><i style="width:${Math.round(c.energy)}%;background:#72efdd"></i></div></div>
              <div class="stat-row"><span>心情</span><div class="bar"><i style="width:${Math.round(c.mood)}%;background:#ff8fab"></i></div></div>
              <div class="stat-row"><span>便意</span><div class="bar"><i style="width:${Math.round(c.bladder)}%;background:#c68b59"></i></div></div>
            </div>
            ${vetActionBtn}
          </div>
        `;
      }).join('');

      const adoptHtml = `
        <div class="mystery-hero">
          <div class="box-wobble">📦</div>
          <div style="font-size:14px;font-weight:800;color:#ffe6a7">门口传来神秘小猫叫声！</div>
          <p class="modal-tip">拆开盲盒随机邂逅不同品种与 16 型 MBTI 猫格，<strong>现场完成唯一大名+小名命名</strong>！新猫到家会短暂应激，记得轻抚安抚哦~</p>
          <div class="modal-tip">当前猫窝容量：${game.cats.length} / ${game.getMaxCats()} 只（商店买 🪪 扩容许可可扩至 ${C.ABS_MAX_CATS || 30} 只）</div>
        </div>
        <div class="card-list">
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">📦 街角纸箱邂逅</div>
              <div class="card-sub">囊括 15 种世界名猫：大橘/奶牛/狸花/黑猫为主，低概率邂逅三花/缅因/无毛/布偶/小白</div>
            </div>
            <button id="btnOpenBoxNormal" class="mini-btn primary">开箱 💰${C.MYSTERY_BOX_COINS}</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🎁 珍稀救援猫笼</div>
              <div class="card-sub">大幅提升缅因/无毛猫/布偶/银渐层/金渐层/加菲/豹猫与异瞳概率！（隐藏款在商店🌟专区）</div>
            </div>
            <button id="btnOpenBoxRare" class="mini-btn gold-btn">开箱 🐟${C.MYSTERY_BOX_GOLDFISH}</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">📺 金鱼干不够？看广告免费领</div>
              <div class="card-sub">立刻领 🐟 +${C.AD_GOLDFISH_REWARD} 条金鱼干</div>
            </div>
            <button id="btnAdoptAdFish" class="mini-btn ad-btn">领 🐟+${C.AD_GOLDFISH_REWARD}</button>
          </div>
        </div>
      `;

      const toolsHtml = `
        <p class="modal-tip">当前版本：<strong>${C.VERSION}</strong> · 房屋等级：<strong>Lv.${(game.houseLevel || 0) + 1} ${C.HOUSE_LEVELS[game.houseLevel || 0].name}</strong></p>

        <div class="test-section-title"><span>🎁 测试补给（高额一键畅玩）</span><span style="font-size:10px;color:#d6c0aa">买隐藏猫/扩建/家具无压力</span></div>
        <div class="card-item" style="margin-bottom:8px">
          <div class="pool-actions" style="width:100%;display:grid;grid-template-columns:repeat(3,1fr);gap:6px">
            <button id="btnTestCoins" class="mini-btn primary">+2000💰</button>
            <button id="btnTestFish" class="mini-btn gold-btn">+200🐟</button>
            <button id="btnTestAllFurn" class="mini-btn ad-btn">✨ 一键全家具</button>
          </div>
        </div>

        <div class="test-section-title"><span>🐾 互动与事件测试</span><span style="font-size:10px;color:#d6c0aa">点击关闭弹窗立刻演示</span></div>
        <div class="test-btn-grid">
          <button id="btnTestPlayChase" class="mini-btn primary">🐾 追逐战</button>
          <button id="btnTestDinner" class="mini-btn primary">🥣 围碗干饭</button>
          <button id="btnTestFight" class="mini-btn">😾 老吴打架</button>
          <button id="btnTestMutual" class="mini-btn">👅 互相舔毛</button>

          <button id="btnTestPeek" class="mini-btn">👀 暗中偷看</button>
          <button id="btnTestBoxHide" class="mini-btn">📦 摇晃纸箱</button>
          <button id="btnTestScratchFurn" class="mini-btn">🐾 站立磨爪</button>
          <button id="btnTestCup" class="mini-btn">☕ 推倒水杯</button>

          <button id="btnTestJumpOk" class="mini-btn">🦘 蓄力起跳</button>
          <button id="btnTestJumpFail" class="mini-btn gold-btn">🍊 起跳摔落</button>
          <button id="btnTestZoom" class="mini-btn">⚡ 发疯跑酷</button>
          <button id="btnTestBird" class="mini-btn">🐦 窗外飞鸟</button>

          <button id="btnTestMouse" class="mini-btn">🐭 电动老鼠</button>
          <button id="btnTestMouseUnder" class="mini-btn">🕳️ 鼠钻床底</button>
          <button id="btnTestFur" class="mini-btn">🧶 掉浮毛团</button>
          <button id="btnTestHot" class="mini-btn">🥵 酷暑热浪</button>
        </div>

        <div class="test-section-title"><span>😸 猫咪单人动作演示</span><span style="font-size:10px;color:#d6c0aa">选中首只猫展示</span></div>
        <div class="pose-grid">
          <button class="mini-btn primary" data-pose="hiss">😾 炸毛哈气</button>
          <button class="mini-btn primary" data-pose="scratch_ear">🦵 后脚蹬脸</button>
          <button class="mini-btn primary" data-pose="crab_walk">🦀 螃蟹步</button>
          <button class="mini-btn" data-pose="loaf">🍞 揣手</button>
          <button class="mini-btn" data-pose="belly_up">☁️ 翻肚皮</button>
          <button class="mini-btn" data-pose="side_stretch">📏 侧躺伸腰</button>
          <button class="mini-btn" data-pose="stretch">🤸 抬屁股伸腰</button>
          <button class="mini-btn" data-pose="stand">👀 半身站立</button>
          <button class="mini-btn" data-pose="sick_hairball">🤢 毛球症</button>
        </div>

        <div class="test-section-title"><span>🛡️ 存档护盾与重置</span></div>
        <div class="card-list">
          <div class="card-item" style="flex-direction:column;align-items:stretch;gap:6px">
            <div class="card-sub">点「导出复制」把存档码存微信收藏；换设备时粘贴点「导入恢复」即可！</div>
            <textarea id="inpSaveCode" class="save-textarea" placeholder="点下方导出生成存档码，或粘贴 PCH1_... 存档码到这里"></textarea>
            <div class="pool-actions">
              <button id="btnExportSave" class="mini-btn primary">📋 导出并复制存档码</button>
              <button id="btnImportSave" class="mini-btn gold-btn">📥 导入恢复存档</button>
            </div>
          </div>
          <div class="card-item">
            <div class="card-left"><div class="card-title">🗑️ 重置本地存档</div><div class="card-sub">恢复初始 2 只猫与初始双货币</div></div>
            <button id="btnReset" class="mini-btn danger">重置</button>
          </div>
        </div>
      `;

      const tabs = `
        <div class="tab-bar">
          <button class="tab-btn ${tab === 'owned' ? 'active' : ''}" data-tab="owned">我家猫猫 (${game.cats.length})</button>
          <button class="tab-btn ${tab === 'adopt' ? 'active' : ''}" data-tab="adopt">📦 盲盒领养</button>
          <button class="tab-btn ${tab === 'tools' ? 'active' : ''}" data-tab="tools">存档与测试</button>
        </div>
      `;

      const content = tab === 'owned' ? ownedHtml : tab === 'adopt' ? adoptHtml : toolsHtml;
      openModal('🐾 我的像素猫舍', tabs + content);

      modalBody.querySelectorAll('[data-tab]').forEach((b) => {
        b.onclick = () => openCatsModal(b.dataset.tab);
      });
      modalBody.querySelectorAll('[data-pose]').forEach((b) => {
        b.onclick = () => { closeModal(); game.triggerPoseDemo(b.dataset.pose); };
      });
      modalBody.querySelectorAll('[data-vet]').forEach((b) => {
        b.onclick = () => {
          if (game.sendCatToVet(b.dataset.vet)) openCatsModal('owned');
        };
      });

      const btnOpenNormal = document.getElementById('btnOpenBoxNormal');
      if (btnOpenNormal) {
        btnOpenNormal.onclick = () => {
          const pending = game.openMysteryBox('normal');
          if (pending) openMysteryRevealModal(pending);
        };
      }
      const btnOpenRare = document.getElementById('btnOpenBoxRare');
      if (btnOpenRare) {
        btnOpenRare.onclick = () => {
          const pending = game.openMysteryBox('rare');
          if (pending) openMysteryRevealModal(pending);
        };
      }
      const btnAdoptAdFish = document.getElementById('btnAdoptAdFish');
      if (btnAdoptAdFish) {
        btnAdoptAdFish.onclick = () => {
          closeModal();
          Platform.showRewardedAd('免费领取金鱼干', (ok) => {
            if (ok) {
              game.addGoldFish(C.AD_GOLDFISH_REWARD, 72, 100, `🐟 +${C.AD_GOLDFISH_REWARD} 金鱼干`);
              openCatsModal('adopt');
            }
          });
        };
      }

      const btnTestBird = document.getElementById('btnTestBird');
      if (btnTestBird) btnTestBird.onclick = () => { closeModal(); game.spawnWindowBird(); };
      const btnTestDinner = document.getElementById('btnTestDinner');
      if (btnTestDinner) btnTestDinner.onclick = () => { closeModal(); game.triggerGroupDinner(); };
      const btnTestJumpOk = document.getElementById('btnTestJumpOk');
      if (btnTestJumpOk) btnTestJumpOk.onclick = () => { closeModal(); game.triggerCrouchJump(false); };
      const btnTestJumpFail = document.getElementById('btnTestJumpFail');
      if (btnTestJumpFail) btnTestJumpFail.onclick = () => { closeModal(); game.triggerCrouchJump(true); };
      const btnTestHot = document.getElementById('btnTestHot');
      if (btnTestHot) btnTestHot.onclick = () => { closeModal(); game.triggerHeatwave(); };
      const btnTestPeek = document.getElementById('btnTestPeek');
      if (btnTestPeek) btnTestPeek.onclick = () => { closeModal(); game.triggerPeekBehind(); };
      const btnTestBoxHide = document.getElementById('btnTestBoxHide');
      if (btnTestBoxHide) btnTestBoxHide.onclick = () => { closeModal(); game.triggerHideCorner('box'); };
      const btnTestUnderHide = document.getElementById('btnTestUnderHide');
      if (btnTestUnderHide) btnTestUnderHide.onclick = () => { closeModal(); game.triggerHideCorner('under'); };
      const btnTestScratchFurn = document.getElementById('btnTestScratchFurn');
      if (btnTestScratchFurn) btnTestScratchFurn.onclick = () => { closeModal(); game.triggerScratchFurniture(); };
      const btnTestMouseUnder = document.getElementById('btnTestMouseUnder');
      if (btnTestMouseUnder) btnTestMouseUnder.onclick = () => { closeModal(); game.triggerMouseHideUnder(); };
      const btnTestMouse = document.getElementById('btnTestMouse');
      if (btnTestMouse) btnTestMouse.onclick = () => { closeModal(); game.toggleRcMouse(!game.rcMouse.active); };
      const btnTestSnow = document.getElementById('btnTestSnow');
      if (btnTestSnow) btnTestSnow.onclick = () => {
        closeModal();
        game.weatherMode = 'snow';
        game._applyManualWeather('snow');
        game._reactCatsToCold();
        game.save();
        game._notifyUI();
      };
      const btnTestCup = document.getElementById('btnTestCup');
      if (btnTestCup) btnTestCup.onclick = () => { closeModal(); if (game.cats[0]) game.knockShelfCup(game.cats[0]); };
      const btnTestPlayChase = document.getElementById('btnTestPlayChase');
      if (btnTestPlayChase) btnTestPlayChase.onclick = () => { closeModal(); game.triggerPlayChase(); };
      const btnTestMutual = document.getElementById('btnTestMutual');
      if (btnTestMutual) btnTestMutual.onclick = () => { closeModal(); game.triggerMutualGroom(); };
      const btnTestFur = document.getElementById('btnTestFur');
      if (btnTestFur) btnTestFur.onclick = () => { closeModal(); game.spawnFurball(); game.spawnFurball(); showToast('🧶 地板上多了 2 团浮毛，不清理猫猫可能会偷吃生病哦！'); };
      const btnTestZoom = document.getElementById('btnTestZoom');
      if (btnTestZoom) btnTestZoom.onclick = () => { closeModal(); game.triggerRandomZoomies(); };
      const btnTestFight = document.getElementById('btnTestFight');
      if (btnTestFight) btnTestFight.onclick = () => { closeModal(); game.triggerCatFight(); };
      const btnTestCoins = document.getElementById('btnTestCoins');
      if (btnTestCoins) btnTestCoins.onclick = () => { closeModal(); game.addCoins(2000, (game.cameraX || 0) + 72, 95, '测试赞助 +2000💰'); };
      const btnTestFish = document.getElementById('btnTestFish');
      if (btnTestFish) btnTestFish.onclick = () => { closeModal(); game.addGoldFish(200, (game.cameraX || 0) + 72, 95, '测试赞助 🐟+200'); };
      const btnTestAllFurn = document.getElementById('btnTestAllFurn');
      if (btnTestAllFurn) btnTestAllFurn.onclick = () => { closeModal(); game.unlockAllTestFurniture(); };
      const btnExportSave = document.getElementById('btnExportSave');
      if (btnExportSave) btnExportSave.onclick = () => {
        const code = game.exportSaveCode();
        const box = document.getElementById('inpSaveCode');
        if (box) { box.value = code; box.select(); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(
            () => showToast('📋 存档码已复制！快发到微信收藏防丢吧~'),
            () => showToast('📋 存档码已生成在输入框里，长按全选复制即可！')
          );
        } else {
          showToast('📋 存档码已生成在输入框里，复制保存即可！');
        }
      };
      const btnImportSave = document.getElementById('btnImportSave');
      if (btnImportSave) btnImportSave.onclick = () => {
        const box = document.getElementById('inpSaveCode');
        const ok = game.importSaveCode(box ? box.value : '');
        if (ok) closeModal();
        else showToast('❌ 存档码格式不对，请确认完整粘贴以 PCH1_ 开头的文本！');
      };
      const btnReset = document.getElementById('btnReset');
      if (btnReset) btnReset.onclick = () => { closeModal(); game.resetSave(); };
    }

    // ============ 高清中文悬浮层渲染 ============
    const floatNodes = new Map();
    let fightNode = null;

    function syncFxLayer() {
      const camX = game.cameraX || 0;
      const aliveIds = new Set();
      for (const ft of game.floatingTexts) {
        aliveIds.add(ft.id);
        let el = floatNodes.get(ft.id);
        if (!el) {
          el = document.createElement('div');
          el.className = 'float-tag';
          el.textContent = ft.text;
          el.style.color = ft.color;
          fxLayer.appendChild(el);
          floatNodes.set(ft.id, el);
        }
        const vx = ft.x - camX;
        if (vx < -18 || vx > C.WIDTH + 18) {
          el.style.opacity = '0';
        } else {
          el.style.left = `${(vx / C.WIDTH) * 100}%`;
          el.style.top = `${(ft.y / C.HEIGHT) * 100}%`;
          el.style.opacity = String(Math.min(1, ft.life / (ft.maxLife * 0.45)));
        }
      }
      for (const [id, el] of floatNodes.entries()) {
        if (!aliveIds.has(id)) {
          el.remove();
          floatNodes.delete(id);
        }
      }

      if (game.activeFight) {
        if (!fightNode) {
          fightNode = document.createElement('div');
          fightNode.className = 'fight-callout';
          fxLayer.appendChild(fightNode);
        }
        const ph = game.activeFight.phase;
        fightNode.textContent =
          ph === 'standoff'
            ? '😾 弓背老吴中 · 点我劝架!'
            : ph === 'chew_pause'
              ? '🍬 嚼口香糖回血 · 点我劝架!'
              : '💢 打起来了 · 点我劝架!';
        const fvx = game.activeFight.x + 4 - camX;
        fightNode.style.display = (fvx < -16 || fvx > C.WIDTH + 16) ? 'none' : 'block';
        fightNode.style.left = `${(fvx / C.WIDTH) * 100}%`;
        fightNode.style.top = `${((game.activeFight.y - 16) / C.HEIGHT) * 100}%`;
      } else if (fightNode) {
        fightNode.remove();
        fightNode = null;
      }
    }

    // ============ 主渲染循环 ============
    let last = performance.now();
    let hudTick = 0;

    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      // 🏡 快捷箭头平滑滑屏 + 拖拽家具贴近左右边缘自动滑屏！
      if (panGlideTarget !== null) {
        const diff = panGlideTarget - (game.cameraX || 0);
        if (Math.abs(diff) <= 1.2) {
          game.setCameraX(panGlideTarget);
          panGlideTarget = null;
          syncHUD();
        } else {
          game.setCameraX((game.cameraX || 0) + diff * Math.min(1, dt * 11));
        }
      } else if (game.editMode && game.draggingFurnId && lastPointerViewportPt && game.getMaxCameraX() > 0) {
        const edgeSpeed = 76 * dt;
        let movedCam = false;
        if (lastPointerViewportPt.x < 18 && game.cameraX > 0) {
          game.setCameraX(game.cameraX - edgeSpeed);
          movedCam = true;
        } else if (lastPointerViewportPt.x > C.WIDTH - 18 && game.cameraX < game.getMaxCameraX()) {
          game.setCameraX(game.cameraX + edgeSpeed);
          movedCam = true;
        }
        if (movedCam) {
          const wx = lastPointerViewportPt.x + game.cameraX;
          game.moveFurniture(game.draggingFurnId, wx - dragFurnOffset.x, lastPointerViewportPt.y - dragFurnOffset.y);
          syncHUD();
        }
      }

      game.update(dt);
      renderer.render(game, t);
      syncFxLayer();

      hudTick += dt;
      if (hudTick >= 0.4) {
        hudTick = 0;
        syncHUD();
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  document.addEventListener('DOMContentLoaded', initApp);
})(window);
