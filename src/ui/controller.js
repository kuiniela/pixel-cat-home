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
    const btnSettings = document.getElementById('btnSettings');
    const btnCamera = document.getElementById('btnCamera');
    const cameraViewfinder = document.getElementById('cameraViewfinder');
    const vfMomentPill = document.getElementById('vfMomentPill');
    const cameraToolbar = document.getElementById('cameraToolbar');
    const btnOpenAlbum = document.getElementById('btnOpenAlbum');
    const btnSnapPhoto = document.getElementById('btnSnapPhoto');
    const btnExitCamera = document.getElementById('btnExitCamera');
    let cameraMode = false;
    let savedPhotos = Platform.loadPhotos ? Platform.loadPhotos() : [];
    const btnDrawerToggle = document.getElementById('btnDrawerToggle');
    const leftDrawer = document.getElementById('leftDrawer');
    const btnHospital = document.getElementById('btnHospital');
    const hospitalBadge = document.getElementById('hospitalBadge');
    const btnCalendar = document.getElementById('btnCalendar');
    const calendarBadge = document.getElementById('calendarBadge');

    const btnFeed = document.getElementById('btnFeed');
    const btnScoop = document.getElementById('btnScoop');
    const btnWand = document.getElementById('btnWand');
    const btnWork = document.getElementById('btnWork');
    const btnShop = document.getElementById('btnShop');
    const btnBag = document.getElementById('btnBag');
    const btnWardrobe = document.getElementById('btnWardrobe');
    const btnCats = document.getElementById('btnCats');
    const badgeCats = document.getElementById('badgeCats');

    const badgeFeed = document.getElementById('badgeFeed');
    const badgeScoop = document.getElementById('badgeScoop');
    const btnBrushQuick = document.getElementById('btnBrushQuick');
    const furCountBadge = document.getElementById('furCountBadge');
    const btnEditLayout = document.getElementById('btnEditLayout');
    const btnPanLeft = document.getElementById('btnPanLeft');
    const btnPanRight = document.getElementById('btnPanRight');
    const editToolbar = document.getElementById('editToolbar');
    const editToolbarHint = document.getElementById('editToolbarHint');
    const btnSmartArrange = document.getElementById('btnSmartArrange');
    const btnCancelEdit = document.getElementById('btnCancelEdit');
    const btnDoneEdit = document.getElementById('btnDoneEdit');
    const mopToolbar = document.getElementById('mopToolbar');
    const mopToolbarHint = document.getElementById('mopToolbarHint');
    const btnDoneMop = document.getElementById('btnDoneMop');
    const btnWeatherQuick = document.getElementById('btnWeatherQuick');
    const btnSeasonWeather = document.getElementById('btnSeasonWeather');
    const normalBottomBar = document.getElementById('normalBottomBar');
    const decorBottomBar = document.getElementById('decorBottomBar');
    const furnActionPopover = document.getElementById('furnActionPopover');
    const btnFurnPopStore = document.getElementById('btnFurnPopStore');
    const btnFurnPopSell = document.getElementById('btnFurnPopSell');
    let lastDecorDockSig = '';
    let focusedDecorKind = null;
    const btnWindowAirQuick = document.getElementById('btnWindowAirQuick');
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

    // 🤲 V0.9.1 全屏近景深度护理互动台控制器
    let lastMiniCardKey = '';
    const careStage = PixelCat.createCareStageController
      ? PixelCat.createCareStageController(game, { showToast, onRefreshUI: () => syncHUD() })
      : null;

    if (catMiniCard) {
      catMiniCard.addEventListener('pointerenter', () => { game.inspectCardPinned = true; });
      catMiniCard.addEventListener('pointerleave', () => { game.inspectCardPinned = false; });
      catMiniCard.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        game.inspectCardPinned = true;
      });
      catMiniCard.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-open-care-cat]') : null;
        if (btn && careStage) {
          game.inspectCardPinned = false;
          careStage.open(btn.dataset.openCareCat, btn.dataset.openCareTab || null);
        }
      });
    }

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
      if (foodPctVal) foodPctVal.textContent = `${Math.round(game.food)}%`;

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

      const dirtyFloorCnt = (game.furballs ? game.furballs.length : 0) + (game.floorStains ? game.floorStains.length : 0);
      if (dirtyFloorCnt > 0) {
        furCountBadge.style.display = 'flex';
        furCountBadge.textContent = dirtyFloorCnt;
      } else {
        furCountBadge.style.display = 'none';
      }
      if (btnBrushQuick) {
        btnBrushQuick.classList.toggle('active', Boolean(game.mopMode));
      }
      if (mopToolbar) {
        mopToolbar.classList.toggle('show', Boolean(game.mopMode && !game.editMode && !cameraMode));
        if (mopToolbarHint && game.mopMode) {
          mopToolbarHint.textContent = dirtyFloorCnt > 0
            ? `🧼 按住拖地清洁（剩 ${dirtyFloorCnt} 处浮毛/脏污 · 可探沙发/床底）`
            : '🧼 地板已洗得闪闪发亮啦！点右侧收起机器~';
        }
      }
      if (btnCamera) btnCamera.classList.toggle('active', cameraMode);
      if (cameraViewfinder) {
        cameraViewfinder.classList.toggle('show', cameraMode);
        if (cameraMode && vfMomentPill && game.describeCurrentPhotoMoment) {
          vfMomentPill.textContent = game.describeCurrentPhotoMoment().title;
        }
      }
      if (cameraToolbar) {
        cameraToolbar.classList.toggle('show', cameraMode);
        if (btnOpenAlbum) btnOpenAlbum.textContent = `🖼️ 相册(${savedPhotos.length})`;
      }

      btnWand.classList.toggle('active', game.wandMode || (game.rcMouse && game.rcMouse.active));

      // 🛠️ 关键修复：绝不在 syncHUD 高频刷新时重建按钮 innerHTML（防止按下与抬起之间销毁子 span 吞掉 click 事件！）
      const setDockBtn = (btn, ico, txt) => {
        if (!btn) return;
        const icoEl = btn.querySelector('.li-ico');
        const txtEl = btn.querySelector('.li-txt');
        if (icoEl && txtEl) {
          if (icoEl.textContent !== ico) icoEl.textContent = ico;
          if (txtEl.textContent !== txt) txtEl.textContent = txt;
        } else {
          btn.innerHTML = `<span class="li-ico">${ico}</span><span class="li-txt">${txt}</span>`;
        }
      };

      // 🏡 横向全景滑屏按钮 & 🛠️ 装修模式状态同步（左上角上emoji下文字竖排图标栏！）
      if (btnEditLayout) {
        btnEditLayout.classList.toggle('active', Boolean(game.editMode));
        setDockBtn(btnEditLayout, game.editMode ? '✅' : '🛠️', game.editMode ? '装修中' : '装修');
      }
      if (badgeCats) {
        const escCnt = game.cats.filter((c) => c.state === 'escaped').length;
        if (escCnt > 0) {
          badgeCats.style.display = 'flex';
          badgeCats.textContent = escCnt;
        } else {
          badgeCats.style.display = 'none';
        }
      }
      if (btnHospital) {
        const sickCnt = game.cats.filter((c) => c.sick && c.state !== 'at_vet').length;
        btnHospital.classList.toggle('sick-alert', sickCnt > 0);
        if (hospitalBadge) {
          if (sickCnt > 0) {
            hospitalBadge.style.display = 'flex';
            hospitalBadge.textContent = `!${sickCnt}`;
          } else {
            hospitalBadge.style.display = 'none';
          }
        }
      }
      if (calendarBadge && game.getTodayCalendarCount) {
        const calCnt = game.getTodayCalendarCount();
        if (calCnt > 0) {
          calendarBadge.style.display = 'flex';
          calendarBadge.textContent = calCnt > 9 ? '9+' : String(calCnt);
        } else {
          calendarBadge.style.display = 'none';
        }
      }
      if (editToolbar) {
        editToolbar.classList.toggle('show', Boolean(game.editMode));
      }
      if (normalBottomBar && decorBottomBar) {
        if (game.editMode) {
          normalBottomBar.style.display = 'none';
          decorBottomBar.style.display = 'flex';
          renderDecorDock();
        } else {
          normalBottomBar.style.display = '';
          decorBottomBar.style.display = 'none';
          lastDecorDockSig = '';
        }
      }
      const maxCam = game.getMaxCameraX ? game.getMaxCameraX() : 0;
      if (btnPanLeft) btnPanLeft.classList.toggle('show', maxCam > 0 && (game.cameraX || 0) > 2);
      if (btnPanRight) btnPanRight.classList.toggle('show', maxCam > 0 && (game.cameraX || 0) < maxCam - 2);

      // 右侧菜单栏：室内温度 + 季节天气 + 新风开窗 + 暖炉 + 空调
      // 室内温度 & 新风值：适宜猫咪时统一保持与「冬·多云」一致的沉稳灰底，仅在不适宜猫咪时亮色闪烁警示！
      if (btnWeatherQuick) {
        const indoor = game.getIndoorTemp();
        const tooCold = indoor < 16;
        const tooHot = indoor >= 30;
        setDockBtn(btnWeatherQuick, '🌡️', `室内${indoor}°`);
        btnWeatherQuick.classList.toggle('cold', tooCold);
        btnWeatherQuick.classList.toggle('hot', tooHot);
        btnWeatherQuick.classList.toggle('alert-blink', tooCold || tooHot);
      }
      if (btnSeasonWeather) {
        const wInfo = PixelCat.Weather ? PixelCat.Weather.getConditionInfo(game.weatherCondition) : { icon: '☀️', label: '晴朗', short: '晴' };
        const sInfo = (PixelCat.Weather && PixelCat.Weather.getSeasonInfo) ? PixelCat.Weather.getSeasonInfo() : { icon: '❄️', label: '冬季', short: '冬' };
        setDockBtn(btnSeasonWeather, wInfo.icon, `${sInfo.short || sInfo.label.slice(0, 1)}·${wInfo.short || wInfo.label}`);
        btnSeasonWeather.title = `${sInfo.label} · ${wInfo.label}（点击切换预览天气）`;
      }
      if (btnWindowAirQuick) {
        const air = Math.round(Number.isFinite(game.freshAir) ? game.freshAir : 92);
        const badAir = air <= 20;
        const freshLockSec = Math.ceil((game.buffs && game.buffs.airFresh) || 0);
        setDockBtn(btnWindowAirQuick, '🍃', `新风${air}`);
        btnWindowAirQuick.classList.remove('active');
        btnWindowAirQuick.classList.toggle('sick-alert', badAir);
        btnWindowAirQuick.classList.toggle('alert-blink', badAir);
        const lockNote = freshLockSec > 0 ? ` · 🌿清新剂锁定中(${Math.ceil(freshLockSec / 60)}分)` : '';
        btnWindowAirQuick.title = `屋内新风 ${air}%（${game.windowOpen ? '已开窗通风' : '已关窗'} · ${game.curtainClosed ? '窗帘已拉合' : '窗帘已拉开'}${lockNote}）点击开关窗户`;
      }
      if (btnHeaterQuick) {
        btnHeaterQuick.style.display = (game.getFurnitureCount && game.getFurnitureCount('heater') > 0) ? 'flex' : 'none';
        setDockBtn(btnHeaterQuick, '🔥', game.heaterOn ? '暖炉开' : '暖炉关');
        btnHeaterQuick.classList.toggle('hot', Boolean(game.heaterOn));
      }
      if (btnAirConQuick) {
        btnAirConQuick.style.display = (game.getFurnitureCount && game.getFurnitureCount('airCon') > 0) ? 'flex' : 'none';
        const rawMode = game.airConMode || 'off';
        const effMode = game.getAirConMode ? game.getAirConMode() : rawMode;
        const acIco = rawMode === 'heat' ? '☀️' : (rawMode === 'auto' ? '🍃' : '❄️');
        const acTxt = rawMode === 'cool' ? '制冷22°'
          : rawMode === 'heat' ? '制热25°'
            : rawMode === 'auto' ? (effMode === 'heat' ? '自制热' : effMode === 'cool' ? '自制冷' : '恒温24°')
              : '空调关';
        setDockBtn(btnAirConQuick, acIco, acTxt);
        btnAirConQuick.classList.toggle('active', rawMode === 'cool' || (rawMode === 'auto' && effMode !== 'heat'));
        btnAirConQuick.classList.toggle('hot', rawMode === 'heat' || (rawMode === 'auto' && effMode === 'heat'));
      }

      // 点击撸猫后展示 6 秒可交互 MBTI 名片（右侧依次排开 🖐️ / 🍡 / ✂️ / 🛁(💧) 单 emoji 护理直达按钮！）
      const inspected = game.inspectTimer > 0 && game.cats.find((c) => c.id === game.selectedCatId);
      if (inspected && !(careStage && careStage.isOpen())) {
        const st = C.STATE_LABELS[inspected.state] || inspected.state;
        const shownName = game.getDisplayName(inspected);
        const ageStr = game.formatCatAge ? game.formatCatAge(inspected) : '2岁 (成年)';
        const canCare = inspected.state !== 'at_vet' && inspected.state !== 'escaped';
        const careCfg = C.CARE || {};
        const urgPet = Boolean(inspected.wantPetActive);
        const urgTrim = (inspected.clawLength || 0) >= (careCfg.CLAW_LONG_THRESHOLD || 75);
        const urgDry = (inspected.wetness || 0) >= (careCfg.WET_DRY_THRESHOLD || 35);
        const urgBath = !urgDry && (inspected.dirtiness || 0) >= (careCfg.DIRT_BATH_THRESHOLD || 60);
        const bathEmoji = urgDry ? '💧' : '🛁';
        const bathTitle = urgDry ? '去吹干毛毛' : '去洗澡吹干';
        const cardKey = `${inspected.id}|${st}|${Math.round(inspected.affection)}|${urgPet?1:0}${urgTrim?1:0}${urgDry?1:0}${urgBath?1:0}|${canCare}`;
        if (cardKey !== lastMiniCardKey) {
          lastMiniCardKey = cardKey;
          catMiniCard.innerHTML = `
            <div class="cat-mini-info">
              <div class="cat-mini-top">
                <span class="mbti-badge" style="background:${inspected.mbtiInfo.color}">${inspected.mbti}</span>
                <span class="cat-mini-name">${shownName} · ${ageStr}</span>
                <span class="cat-state-tag">${st}</span>
              </div>
              <div class="cat-mini-quote">“${inspected.mbtiInfo.quote}” · 好感 ♥${Math.round(inspected.affection)}</div>
            </div>
            ${canCare ? `
              <div class="cat-mini-care-bar">
                <button class="cat-mini-care-btn ${urgPet ? 'urgent' : ''}" data-open-care-cat="${inspected.id}" data-open-care-tab="pet" title="深度撸猫">${urgPet ? '💗' : '🖐️'}</button>
                <button class="cat-mini-care-btn" data-open-care-cat="${inspected.id}" data-open-care-tab="strip" title="手喂猫条">🍡</button>
                <button class="cat-mini-care-btn ${urgTrim ? 'urgent' : ''}" data-open-care-cat="${inspected.id}" data-open-care-tab="nail" title="剪指甲">✂️</button>
                <button class="cat-mini-care-btn ${(urgDry || urgBath) ? 'urgent' : ''}" data-open-care-cat="${inspected.id}" data-open-care-tab="bath" title="${bathTitle}">${bathEmoji}</button>
              </div>
            ` : ''}
          `;
        }
        catMiniCard.classList.add('show');
      } else {
        if (lastMiniCardKey) lastMiniCardKey = '';
        game.inspectCardPinned = false;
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
    let editDownFurnId = null;
    let didDragFurnMove = false;
    let winLongPressTimer = null;
    let slidingScreenWin = null;
    let didLongPressScreen = false;
    let didDragScreenSlide = false;

    function cancelLongPress() {
      if (winLongPressTimer) {
        clearTimeout(winLongPressTimer);
        winLongPressTimer = null;
      }
    }

    /** 🛠️ 隐藏装修单击快捷操作浮窗 */
    function hideFurnActionPopover() {
      if (furnActionPopover) furnActionPopover.classList.remove('show');
    }

    /** 🛠️ 定位并显示被单击家具上方的「✕ 收起 / 💰 卖掉」浮窗 */
    function updateFurnActionPopover() {
      if (!furnActionPopover) return;
      if (!game.editMode || !game.selectedEditFurnId || game.draggingFurnId) {
        furnActionPopover.classList.remove('show');
        return;
      }
      const all = game.getAllFurnitureItems ? game.getAllFurnitureItems() : [];
      const item = all.find((f) => f.id === game.selectedEditFurnId);
      if (!item) {
        furnActionPopover.classList.remove('show');
        return;
      }
      const stageEl = canvas.parentElement;
      const stageRect = stageEl.getBoundingClientRect();
      const cvRect = canvas.getBoundingClientRect();
      const relLeft = (cvRect.left - stageRect.left) + (((item.x + item.w * 0.5) - (game.cameraX || 0)) / C.WIDTH) * cvRect.width;
      const relTop = (cvRect.top - stageRect.top) + (item.y / C.HEIGHT) * cvRect.height - 6;
      const clampedX = Math.max(58, Math.min(stageRect.width - 58, relLeft));
      const clampedY = Math.max(56, Math.min(stageRect.height - 44, relTop));
      furnActionPopover.style.left = `${Math.round(clampedX)}px`;
      furnActionPopover.style.top = `${Math.round(clampedY)}px`;
      furnActionPopover.classList.add('show');
    }

    /** 🛠️ 单击画布家具时，底部装修栏自动平滑滚动定位并高亮对应的家具卡片！ */
    function focusDecorDockKind(kind) {
      focusedDecorKind = kind || null;
      if (!decorBottomBar) return;
      decorBottomBar.querySelectorAll('.decor-item-btn').forEach((btn) => {
        const match = Boolean(kind && btn.getAttribute('data-decor-kind') === kind);
        btn.classList.toggle('decor-focus', match);
        if (match) {
          try {
            btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
          } catch (_) {
            decorBottomBar.scrollLeft = Math.max(0, btn.offsetLeft - decorBottomBar.clientWidth / 2 + btn.clientWidth / 2);
          }
        }
      });
    }

    if (btnFurnPopStore) {
      btnFurnPopStore.onclick = (e) => {
        e.stopPropagation();
        if (!game.selectedEditFurnId) return;
        const tid = game.selectedEditFurnId;
        if (game.storeFurniture(tid)) {
          hideFurnActionPopover();
          syncHUD();
        }
      };
    }
    if (btnFurnPopSell) {
      btnFurnPopSell.onclick = (e) => {
        e.stopPropagation();
        if (!game.selectedEditFurnId) return;
        const tid = game.selectedEditFurnId;
        if (game.deleteFurniture(tid)) {
          hideFurnActionPopover();
          syncHUD();
        }
      };
    }

    /** 🛠️ 渲染装修模式底部家具仓库栏：展示全部已购家具及数量，摆完自动变灰不可点击，单击即可摆入家中！ */
    function renderDecorDock() {
      if (!decorBottomBar || !game.getDecorInventoryList) return;
      const list = game.getDecorInventoryList();
      const sig = list.map((x) => `${x.kind}:${x.placed}/${x.owned}`).join('|');
      if (sig === lastDecorDockSig && decorBottomBar.childElementCount > 0) {
        updateFurnActionPopover();
        return;
      }
      const prevScroll = decorBottomBar.scrollLeft;
      lastDecorDockSig = sig;
      decorBottomBar.innerHTML = list.map((item) => {
        const exhausted = item.available <= 0;
        const isFocused = Boolean(focusedDecorKind && focusedDecorKind === item.kind);
        const cntText = exhausted ? `已摆${item.placed}/${item.owned}` : `剩${item.available}/${item.owned}`;
        return `
          <button
            class="decor-item-btn ${exhausted ? 'exhausted' : ''} ${isFocused ? 'decor-focus' : ''}"
            data-decor-kind="${item.kind}"
            ${exhausted ? 'disabled' : ''}
            title="${item.name}（已摆 ${item.placed} / 拥有 ${item.owned}${exhausted ? '，已全部摆完' : '，单击放到家中'}）"
          >
            <span class="di-ico">${item.icon}</span>
            <span class="di-name">${item.name}</span>
            <span class="di-cnt">${cntText}</span>
          </button>
        `;
      }).join('');
      decorBottomBar.querySelectorAll('.decor-item-btn:not(:disabled)').forEach((btn) => {
        btn.onclick = () => {
          const kind = btn.getAttribute('data-decor-kind');
          if (kind && game.placeFurnitureFromInventory) {
            game.placeFurnitureFromInventory(kind);
          }
        };
      });
      decorBottomBar.scrollLeft = prevScroll;
      updateFurnActionPopover();
    }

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
        cancelLongPress();
        didDragFurnMove = false;
        editDownFurnId = null;
        const hitId = game.getHitFurniture(wx, wy);
        if (hitId) {
          editDownFurnId = hitId;
          const all = game.getAllFurnitureItems ? game.getAllFurnitureItems() : [];
          const hitItem = all.find((f) => f.id === hitId);
          if (hitItem) {
            dragFurnOffset = { x: wx - hitItem.x, y: wy - hitItem.y };
            if (editToolbarHint) {
              editToolbarHint.textContent = `✋ 按住拖动：${hitItem.name}（红框需调整）`;
            }
          }
          Audio.click();
        } else {
          // 点空白处取消选中并收起浮窗（同时支持滑屏浏览扩建房间）
          game.selectedEditFurnId = null;
          focusedDecorKind = null;
          hideFurnActionPopover();
          if (decorBottomBar) decorBottomBar.querySelectorAll('.decor-item-btn').forEach((b) => b.classList.remove('decor-focus'));
        }
        return;
      }

      if (game.wandMode) {
        game.updateWandPos(wx, wy, true);
        return;
      }

      if (game.mopMode) {
        game.updateMopPos(wx, wy, true);
        return;
      }

      // 🪟 C 款推拉纱窗长按开大/开小（支持长按不动循环切档，也支持长按后左右拖动无级推拉！）
      didLongPressScreen = false;
      didDragScreenSlide = false;
      slidingScreenWin = null;
      if (game.windowOpen && !game.curtainClosed && game.isSlidingScreen && game.isSlidingScreen() && game.isPointInWindowScreen) {
        const hitWin = game.isPointInWindowScreen(wx, wy);
        if (hitWin) {
          cancelLongPress();
          winLongPressTimer = setTimeout(() => {
            if (pointerDown && !didPan && !game.editMode && !game.wandMode) {
              didLongPressScreen = true;
              slidingScreenWin = hitWin;
              if (Platform.vibrateShort) Platform.vibrateShort();
              game.cycleSlidingScreen();
            }
          }, 400);
        }
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      const pt = getLogicalCoords(e);
      lastPointerViewportPt = pt;

      if (game.editMode) {
        if (!pointerDown) return;
        if (editDownFurnId) {
          if (downPt && (Math.abs(pt.x - downPt.x) > 3 || Math.abs(pt.y - downPt.y) > 3)) {
            didDragFurnMove = true;
            game.draggingFurnId = editDownFurnId;
            game.selectedEditFurnId = editDownFurnId;
            hideFurnActionPopover();
          }
          if (didDragFurnMove && game.draggingFurnId) {
            const wx = pt.x + (game.cameraX || 0);
            game.moveFurniture(game.draggingFurnId, wx - dragFurnOffset.x, pt.y - dragFurnOffset.y);
          }
          return;
        }
        if (downPt && game.getMaxCameraX() > 0) {
          const dx = pt.x - downPt.x;
          if (Math.abs(dx) > 3) didPan = true;
          game.setCameraX(downCamX - dx);
          updateFurnActionPopover();
          syncHUD();
        }
        return;
      }

      if (game.wandMode) {
        game.updateWandPos(pt.x + (game.cameraX || 0), pt.y, true);
        return;
      }

      if (game.mopMode) {
        game.updateMopPos(pt.x + (game.cameraX || 0), pt.y, pointerDown);
        return;
      }

      if (slidingScreenWin && pointerDown) {
        const wxNow = pt.x + (game.cameraX || 0);
        const rel = (wxNow - (slidingScreenWin.wx + 8)) / 30;
        const clampedR = Math.max(0.2, Math.min(1.0, rel));
        didDragScreenSlide = true;
        game.setScreenSlideRatio(clampedR, true);
        return;
      }

      if (pointerDown && downPt && game.getMaxCameraX() > 0) {
        const dx = pt.x - downPt.x;
        if (Math.abs(dx) > 5) {
          cancelLongPress();
          didPan = true;
          game.setCameraX(downCamX - dx);
          syncHUD();
        }
      }
    });

    function finishPointer(e) {
      cancelLongPress();
      if (!pointerDown) return;
      const pt = e ? getLogicalCoords(e) : lastPointerViewportPt;
      const wasDraggingFurn = Boolean(game.draggingFurnId);
      const wasSlidingScreen = Boolean(didLongPressScreen);
      const wasDraggedSlide = Boolean(didDragScreenSlide);
      slidingScreenWin = null;
      didLongPressScreen = false;
      didDragScreenSlide = false;
      pointerDown = false;
      lastPointerViewportPt = null;

      if (game.editMode) {
        const clickedId = editDownFurnId;
        editDownFurnId = null;
        if (wasDraggingFurn || didDragFurnMove) {
          game.draggingFurnId = null;
          if (didDragFurnMove && Audio.furnPlace) Audio.furnPlace();
          if (editToolbarHint) editToolbarHint.textContent = '🛠️ 按住拖动 · 单击可收起/卖掉';
          hideFurnActionPopover();
        } else if (clickedId) {
          // 🛠️ V0.8.7 单击家具：上方浮出「✕ 收起 / 💰 卖掉」，同时底部仓库栏自动滚动定位并高亮对应家具！
          game.selectedEditFurnId = clickedId;
          const all = game.getAllFurnitureItems ? game.getAllFurnitureItems() : [];
          const hitItem = all.find((f) => f.id === clickedId);
          if (hitItem) {
            if (editToolbarHint) editToolbarHint.textContent = `✨ 已选中：${hitItem.name}（可上方收起/卖掉）`;
            focusDecorDockKind(hitItem.kind);
          }
          updateFurnActionPopover();
        }
        didDragFurnMove = false;
        syncHUD();
        return;
      }

      if (wasSlidingScreen) {
        if (wasDraggedSlide) {
          game.setScreenSlideRatio(game.screenSlideRatio, false);
        }
        downPt = null;
        didPan = false;
        return;
      }

      if (game.mopMode) {
        if (game.mopPos) game.updateMopPos(game.mopPos.x, game.mopPos.y, false);
        downPt = null;
        didPan = false;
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
      if (game.mopMode && game.mopPos) game.updateMopPos(game.mopPos.x, game.mopPos.y, false);
    });

    // 快捷滑屏箭头 & 装修按钮（仅点「✅ 完成」才保存，点「❌ 取消」撤回本次全部装修修改！）
    if (btnEditLayout) {
      btnEditLayout.onclick = () => {
        if (!game.editMode) game.toggleEditMode(true);
        else game.toast('请点击上方「✅ 完成」保存装修，或「❌ 取消」撤回修改~');
      };
    }
    if (btnDoneEdit) btnDoneEdit.onclick = () => { game.confirmEditMode(); updateFurnActionPopover(); };
    if (btnCancelEdit) btnCancelEdit.onclick = () => { game.cancelEditMode(); hideFurnActionPopover(); };
    if (btnSmartArrange) btnSmartArrange.onclick = () => { game.smartAutoArrangeFurniture(); };
    if (btnDoneMop) btnDoneMop.onclick = () => { game.toggleMopMode(false); };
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

    // 顶部齿轮设置 & 左侧可收起菜单抽屉（防挡看猫！）
    let drawerOpen = true;
    function syncDrawerUI() {
      if (leftDrawer) leftDrawer.classList.toggle('collapsed', !drawerOpen);
      if (btnDrawerToggle) btnDrawerToggle.textContent = drawerOpen ? '📂 菜单 ▴' : '📂 菜单 ▾';
    }
    syncDrawerUI();
    if (btnDrawerToggle) {
      btnDrawerToggle.onclick = () => {
        drawerOpen = !drawerOpen;
        syncDrawerUI();
        if (Audio.drawerToggle) Audio.drawerToggle(drawerOpen);
        else Audio.click();
      };
    }
    if (btnSettings) btnSettings.onclick = () => openSettingsModal();
    if (btnCamera) btnCamera.onclick = () => {
      if (cameraMode) {
        setCameraMode(false);
      } else {
        if (game.editMode) game.toggleEditMode(false);
        if (game.mopMode) game.toggleMopMode(false);
        game.toggleWandMode(false);
        setCameraMode(true);
      }
    };
    if (btnExitCamera) btnExitCamera.onclick = () => setCameraMode(false);
    if (btnSnapPhoto) btnSnapPhoto.onclick = () => capturePolaroidPhoto(false);
    if (btnOpenAlbum) btnOpenAlbum.onclick = () => openAlbumModal(null);

    function setCameraMode(on) {
      cameraMode = Boolean(on);
      Audio.click();
      if (cameraMode) showToast('📸 已进入萌猫取景框！捕捉到可爱瞬间点「📸 咔嚓抓拍」即可保存~');
      syncHUD();
    }

    /** 📸 将当前像素画布无损 4× 放大并合成为带复古拍立得相框与配文的高清 PNG！ */
    function buildPolaroidDataUrl(caption, timeText) {
      const scale = 3; // 144x204 -> 432x612 像素无损锐利，兼顾清晰度与 localStorage 容量！
      const pad = 18;
      const footerH = 72;
      const pw = canvas.width * scale + pad * 2;
      const ph = canvas.height * scale + pad + footerH;
      const off = document.createElement('canvas');
      off.width = pw;
      off.height = ph;
      const g = off.getContext('2d');
      // 奶油拍立得纸基
      g.fillStyle = '#fdf8ee';
      g.fillRect(0, 0, pw, ph);
      g.strokeStyle = '#d9c5ae';
      g.lineWidth = 4;
      g.strokeRect(2, 2, pw - 4, ph - 4);
      // 4× 无损最近邻像素绘制当前游戏画布
      g.imageSmoothingEnabled = false;
      g.drawImage(canvas, pad, pad, canvas.width * scale, canvas.height * scale);
      g.strokeStyle = '#5a3d31';
      g.lineWidth = 2;
      g.strokeRect(pad, pad, canvas.width * scale, canvas.height * scale);
      // 底部温馨手写风配文 + 时间 + 品牌水印
      g.fillStyle = '#3b2820';
      g.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
      g.textBaseline = 'middle';
      const safeTitle = String(caption || '📸 萌猫治愈瞬间').slice(0, 20);
      g.fillText(safeTitle, pad + 2, pad + canvas.height * scale + 28);
      g.fillStyle = '#8b6f5c';
      g.font = '14px "PingFang SC", "Microsoft YaHei", sans-serif';
      g.fillText(`${timeText || ''}  ·  像素猫窝 PixelCatHome`, pad + 2, pad + canvas.height * scale + 54);
      return off.toDataURL('image/jpeg', 0.90);
    }

    /** 📸 咔嚓抓拍并持久化存入本地「🖼️ 萌猫相册」 */
    function capturePolaroidPhoto(silent = false) {
      const meta = game.describeCurrentPhotoMoment ? game.describeCurrentPhotoMoment() : { title: '📸 萌猫瞬间', catNames: [], timeText: '' };
      // 立刻渲染一帧干净像素画面，避免快门白屏还没消退就被拍进照片！
      const savedFlash = game.photoFlashTimer || 0;
      game.photoFlashTimer = 0;
      renderer.render(game, performance.now() / 1000);
      const dataUrl = buildPolaroidDataUrl(meta.title, meta.timeText);
      game.photoFlashTimer = Math.max(savedFlash, 0.45);
      if (!silent) {
        if (Audio.cameraShutter) Audio.cameraShutter();
        else Audio.coin();
        Platform.vibrateShort();
      }
      const photo = {
        id: 'ph_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        title: meta.title,
        timeText: meta.timeText,
        catNames: meta.catNames || [],
        dataUrl,
      };
      savedPhotos.unshift(photo);
      if (savedPhotos.length > 24) savedPhotos = savedPhotos.slice(0, 24);
      if (Platform.savePhotos) Platform.savePhotos(savedPhotos);
      if (!silent) {
        showToast(`📸 咔嚓！「${photo.title}」已存入萌猫相册（共 ${savedPhotos.length} 张）！`);
      }
      syncHUD();
      return photo;
    }
    game.onAutoSnapPhoto = () => capturePolaroidPhoto(true);

    /** 🖼️ 萌猫相册弹窗（浏览拍立得 / 修改配文 / 一键下载保存 PNG 到本地设备 / 删除） */
    function openAlbumModal(selectedPhotoId = null) {
      const detail = selectedPhotoId ? savedPhotos.find((p) => p.id === selectedPhotoId) : null;
      if (detail) {
        openModal('🖼️ 拍立得照片详情', `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
            <button id="btnAlbumBack" class="mini-btn">← 返回相册</button>
            <button id="btnAlbumDelete" class="mini-btn danger">🗑️ 删除</button>
          </div>
          <img src="${detail.dataUrl}" alt="${detail.title}" class="polaroid-full-img" />
          <div class="form-field">
            <label class="form-label">✏️ 照片配文（修改后同步更新）：</label>
            <div style="display:flex;gap:6px">
              <input id="inpPhotoCaption" class="name-input" maxlength="20" value="${detail.title.replace(/"/g, '&quot;')}" />
              <button id="btnSaveCaption" class="mini-btn primary">保存</button>
            </div>
          </div>
          <div class="card-sub">拍摄时间：${detail.timeText || '刚刚'}${detail.catNames && detail.catNames.length ? ` · 出镜猫猫：${detail.catNames.join('、')}` : ''}</div>
          <div class="reward-actions">
            <button id="btnDownloadPhoto" class="mini-btn ad-btn" style="flex:1">⬇️ 保存到本地相册 (JPG/PNG)</button>
          </div>
        `);
        document.getElementById('btnAlbumBack').onclick = () => openAlbumModal(null);
        document.getElementById('btnAlbumDelete').onclick = () => {
          savedPhotos = savedPhotos.filter((p) => p.id !== detail.id);
          if (Platform.savePhotos) Platform.savePhotos(savedPhotos);
          showToast('🗑️ 已删除该照片');
          syncHUD();
          openAlbumModal(null);
        };
        document.getElementById('btnSaveCaption').onclick = () => {
          const inp = document.getElementById('inpPhotoCaption');
          const nextTitle = (inp ? inp.value : '').trim().slice(0, 20);
          if (nextTitle) {
            detail.title = nextTitle;
            if (Platform.savePhotos) Platform.savePhotos(savedPhotos);
            showToast('✅ 已更新照片配文！');
            openAlbumModal(detail.id);
          }
        };
        document.getElementById('btnDownloadPhoto').onclick = () => {
          const a = document.createElement('a');
          a.href = detail.dataUrl;
          const safeFile = (detail.title || 'pixelcat').replace(/[^\u4e00-\u9fa5a-zA-Z0-9_-]/g, '').slice(0, 16) || 'pixelcat';
          a.download = `像素猫窝_${safeFile}.jpg`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          showToast('⬇️ 照片已开始下载到本地设备！');
        };
        return;
      }

      const gridHtml = savedPhotos.length > 0
        ? `<div class="photo-grid">${savedPhotos.map((p) => `
            <div class="polaroid-card" data-open-photo="${p.id}">
              <img src="${p.dataUrl}" alt="${p.title}" class="polaroid-thumb" />
              <div class="polaroid-caption">${p.title}</div>
              <div class="polaroid-time">${p.timeText || ''}</div>
            </div>
          `).join('')}</div>`
        : `<div class="card-item"><div class="card-title">📷 相册还是空的~ 点击下方「📸 拍一张」捕捉猫猫可爱瞬间吧！</div></div>`;

      openModal(`🖼️ 萌猫相册 (${savedPhotos.length}/24)`, `
        <p class="modal-tip">已抓拍珍藏 <strong>${savedPhotos.length}</strong> 张可爱瞬间（本地永久保存，点开任意照片即可<strong>一键下载保存到手机/电脑</strong>！）。</p>
        <div class="reward-actions" style="margin-bottom:4px">
          <button id="btnAlbumSnapNow" class="mini-btn primary" style="flex:1">📸 回到取景框拍新照</button>
        </div>
        ${gridHtml}
      `);
      const bSnap = document.getElementById('btnAlbumSnapNow');
      if (bSnap) bSnap.onclick = () => { closeModal(); setCameraMode(true); };
      modalBody.querySelectorAll('[data-open-photo]').forEach((card) => {
        card.onclick = () => openAlbumModal(card.dataset.openPhoto);
      });
    }
    if (btnHospital) btnHospital.onclick = () => openHospitalModal();
    if (btnCalendar) btnCalendar.onclick = () => openCalendarModal();
    if (vetStatusChip) vetStatusChip.onclick = () => openHospitalModal();

    // 底部 5 大高频操作（喂食 / 铲屎 / 梳毛 / 逗猫 / 猫舍） + 左侧抽屉入口
    btnFeed.onclick = () => openFeedModal([]);
    btnScoop.onclick = () => {
      if (game.poops.length > 0) {
        game.scoopPoop();
      } else {
        openLitterModal();
      }
    };
    game.onOpenFeedModal = () => openFeedModal([]);
    game.onOpenLitterModal = openLitterModal;
    game.onOpenShopTab = (tab) => openShopModal(tab);
    game.onKittensBorn = (mom, babies) => openNewbornNamingModal(mom, babies);
    game.onOpenPianoModal = (pianoId) => openPianoModal(pianoId);
    if (btnWindowAirQuick) btnWindowAirQuick.onclick = () => game.toggleWindow();
    btnWand.onclick = () => openPlayModal();
    btnWork.onclick = () => openWorkModal();
    btnShop.onclick = () => openShopModal('furniture', 'all');
    if (btnBag) btnBag.onclick = () => openBagModal('furniture');
    if (btnWardrobe) btnWardrobe.onclick = () => openWardrobeModal();
    btnCats.onclick = () => openCatsModal();
    btnBrushQuick.onclick = () => openCleanModal();
    if (btnWeatherQuick) btnWeatherQuick.onclick = () => game.cycleWeatherMode();
    if (btnSeasonWeather) btnSeasonWeather.onclick = () => game.cycleWeatherMode();
    if (btnHeaterQuick) btnHeaterQuick.onclick = () => game.toggleHeater();
    if (btnAirConQuick) btnAirConQuick.onclick = () => game.toggleAirCon();

    // ============ ⚙️ 右上角齿轮设置弹窗（时间 / 高度线 / 音效 / 存档与测试快捷入口） ============
    function openSettingsModal() {
      const todLabels = { day: '☀️ 白天', sunset: '🌇 黄昏', night: '🌙 夜晚' };
      const timeStatus = game.timeMode === 'realtime'
        ? `同步现实时间（${game.getRealClockText()} · 丝滑昼夜渐进）`
        : `手动预览：${todLabels[game.timeOfDay] || '白天'}`;
      openModal('⚙️ 游戏设置', `
        <div class="card-list">
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🕒 昼夜时间模式</div>
              <div class="card-sub">${timeStatus}</div>
            </div>
            <button id="btnSetTime" class="mini-btn primary">切换</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🔊 8-bit 治愈音效</div>
              <div class="card-sub">${Audio.muted ? '当前已静音' : '当前已开启（含钢琴/Wink/倒砂等全套音效）'}</div>
            </div>
            <button id="btnSetSound" class="mini-btn">${Audio.muted ? '🔇 开启' : '🔊 静音'}</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">📐 Z 轴高度辅助线</div>
              <div class="card-sub">${game.showZGuide ? '显示猫咪跳跃/高台垂直投影线' : '已隐藏高度投影线'}</div>
            </div>
            <button id="btnSetZGuide" class="mini-btn ${game.showZGuide ? 'gold-btn' : ''}">${game.showZGuide ? '已开启' : '已关闭'}</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">📜 版本更新日志 (${C.VERSION})</div>
              <div class="card-sub">查看从立项到 V0.8.0 生娃育幼与医院升级的历次更新内容</div>
            </div>
            <button id="btnSetChangelog" class="mini-btn">查看</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🛡️ 存档护盾与导演测试工具</div>
              <div class="card-sub">导出/恢复存档码、+2000💰/+200🐟 测试补给与全动作演示</div>
            </div>
            <button id="btnSetTools" class="mini-btn gold-btn">打开</button>
          </div>
        </div>
        <p class="modal-tip" style="text-align:center;margin-top:6px">像素猫窝 PixelCatHome · <strong>${C.VERSION}</strong></p>
      `);
      document.getElementById('btnSetTime').onclick = () => { game.cycleTimeOfDay(); openSettingsModal(); };
      document.getElementById('btnSetSound').onclick = () => { Audio.toggleMute(); openSettingsModal(); };
      document.getElementById('btnSetZGuide').onclick = () => { game.showZGuide = !game.showZGuide; Audio.click(); syncHUD(); openSettingsModal(); };
      document.getElementById('btnSetChangelog').onclick = () => openChangelogModal();
      document.getElementById('btnSetTools').onclick = () => openCatsModal('tools');
    }

    // ============ 📜 版本更新日志弹窗 ============
    function openChangelogModal() {
      const list = C.CHANGELOG || [];
      const cardsHtml = list.map((entry) => `
        <div class="changelog-card">
          <div class="card-title" style="color:#ffd166">✨ ${entry.ver} · ${entry.title}</div>
          <ul class="changelog-list">
            ${(entry.items || []).map((it) => `<li>${it}</li>`).join('')}
          </ul>
        </div>
      `).join('');
      openModal('📜 版本更新日志', `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <button id="btnBackSettings" class="mini-btn">← 返回设置</button>
          <span class="owned-tag">当前 ${C.VERSION}</span>
        </div>
        <div class="card-list">${cardsHtml}</div>
      `);
      const btnBack = document.getElementById('btnBackSettings');
      if (btnBack) btnBack.onclick = () => openSettingsModal();
    }

    // ============ 🏥 V0.8.0 升级版宠物医院弹窗（门诊住院 / 全面体检 / 体内外驱虫 / 猫三联疫苗 / 科学绝育） ============
    function openHospitalModal(tab = 'clinic') {
      const vetCats = game.cats.filter((c) => c.state === 'at_vet');
      const sickCats = game.cats.filter((c) => c.sick && c.state !== 'at_vet');
      const activeCats = game.cats.filter((c) => c.state !== 'at_vet' && c.state !== 'escaped');
      const svcs = C.VET_SERVICES || {};
      const sickLabel = (s) => s === 'hairball' ? '🤢 毛球症' : (s === 'parasite' ? '🐛 寄生虫不适' : (s === 'stomach' ? '🤢 吃虫闹肚子' : '🤧 受凉感冒'));

      const tabsHtml = `
        <div class="tab-bar">
          <button class="tab-btn ${tab === 'clinic' ? 'active' : ''}" data-hosp-tab="clinic">🏥 门诊住院${sickCats.length > 0 ? `(${sickCats.length})` : ''}</button>
          <button class="tab-btn ${tab === 'care' ? 'active' : ''}" data-hosp-tab="care">🩺 体检驱虫</button>
          <button class="tab-btn ${tab === 'neuter' ? 'active' : ''}" data-hosp-tab="neuter">✂️ 科学绝育</button>
        </div>
      `;

      let bodyHtml = '';
      if (tab === 'clinic') {
        const vetHtml = vetCats.map((c) => `
          <div class="card-item" style="border-color:#48cae4">
            <div class="card-left">
              <div class="card-title">🏥 ${game.getDisplayName(c)} · 住院康复中</div>
              <div class="card-sub">医生照料中，约 <strong>${Math.ceil(c.vetTimer || 0)} 秒</strong> 后满血痊愈回家！</div>
            </div>
            <span class="owned-tag">住院中</span>
          </div>
        `).join('');

        const sickHtml = sickCats.map((c) => `
          <div class="card-item" style="border-color:#ff8fab;flex-direction:column;align-items:stretch;gap:6px">
            <div class="card-left">
              <div class="card-title">${sickLabel(c.sick)} · ${game.getDisplayName(c)} ${c.isBaby ? '<span class="baby-tag">🍼 小奶猫</span>' : ''}</div>
              <div class="card-sub">${c.sick === 'parasite' ? '可立刻做「🐛 体内外驱虫」根治并获 20 分钟防护，或住院 40s！' : '可住院 40s 彻底根治，或直接买药立刻见效！'}</div>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end">
              <button class="mini-btn primary" data-hosp-vet="${c.id}">🏥 住院 💰${svcs.hospital ? svcs.hospital.price : 30}</button>
              ${c.sick === 'parasite' || c.sick === 'stomach'
                ? `<button class="mini-btn ad-btn" data-hosp-deworm="${c.id}">🐛 驱虫治疗 💰${svcs.deworm ? svcs.deworm.price : 28}</button>`
                : `<button class="mini-btn gold-btn" data-hosp-med="${c.sick === 'hairball' ? 'hairball_gel' : 'cat_meds'}">${c.sick === 'hairball' ? '🌿 化毛膏💰18' : '💊 常备药💰22'}</button>`}
            </div>
          </div>
        `).join('');

        const reportHtml = game.lastVetReport ? `
          <div class="changelog-card" style="border-color:#72efdd">
            <div class="card-title" style="color:#72efdd">📋 最新体检报告 · ${game.lastVetReport.catName} (${game.lastVetReport.time})</div>
            <ul class="changelog-list">
              ${(game.lastVetReport.notes || []).map((n) => `<li>${n}</li>`).join('')}
            </ul>
          </div>
        ` : '';

        bodyHtml = `
          <p class="modal-tip">当前：生病 <strong>${sickCats.length}</strong> 只 · 住院中 <strong>${vetCats.length}</strong> 只 · 在家健康 <strong>${activeCats.filter((c) => !c.sick).length}</strong> 只（小奶猫体质娇弱，推荐在「🩺 体检驱虫」打疫苗并驱虫哦！）</p>
          <div class="card-list">
            ${vetHtml}
            ${sickHtml}
            ${sickCats.length === 0 && vetCats.length === 0 ? '<div class="card-item"><div class="card-title">✨ 全屋猫猫都很健康，暂时不用看病住院~</div></div>' : ''}
            ${reportHtml}
          </div>
          <div class="reward-actions" style="margin-top:6px">
            <button id="btnHospBuyMeds" class="mini-btn gold-btn">💊 去商店买药品/猫草</button>
          </div>
        `;
      } else if (tab === 'care') {
        const chkPrice = svcs.checkup ? svcs.checkup.price : 25;
        const dewPrice = svcs.deworm ? svcs.deworm.price : 28;
        const vacPrice = svcs.vaccine ? svcs.vaccine.price : 35;
        const reportHtml = game.lastVetReport ? `
          <div class="changelog-card" style="border-color:#72efdd">
            <div class="card-title" style="color:#72efdd">📋 体检单 · ${game.lastVetReport.catName} (${game.lastVetReport.time})</div>
            <ul class="changelog-list">
              ${(game.lastVetReport.notes || []).map((n) => `<li>${n}</li>`).join('')}
            </ul>
          </div>
        ` : '';
        const listHtml = activeCats.map((c) => {
          const dewMin = Math.ceil((c.dewormTimer || 0) / 60);
          const chkMin = Math.ceil((c.checkupBuff || 0) / 60);
          const doses = Number.isFinite(c.vaccineDoses) ? c.vaccineDoses : (c.vaccinated ? 3 : 0);
          const vacCd = game.getVaccineCooldownRemaining ? game.getVaccineCooldownRemaining(c) : 0;
          const vacCdText = vacCd > 0 ? `${Math.floor(vacCd / 60)}分${String(vacCd % 60).padStart(2, '0')}秒` : '';
          const recSec = Math.ceil(c.postMedicalTimer || 0);
          const tags = [
            c.isBaby ? '<span class="baby-tag">🍼 娇弱奶猫</span>' : '',
            doses >= 3 ? '<span class="vet-pill-tag">💉 3/3全免疫</span>' : (doses > 0 ? `<span class="vet-pill-tag">💉 已打${doses}/3针</span>` : '<span class="card-sub" style="color:#f4a261">未打疫苗</span>'),
            recSec > 0 ? `<span class="preg-tag">💤 ${c.postMedicalReason === 'vaccine' ? '疫苗后嗜睡' : '出院静养'}${recSec}s</span>` : '',
            dewMin > 0 ? `<span class="vet-pill-tag">🐛 驱虫余${dewMin}分</span>` : '',
            chkMin > 0 ? `<span class="vet-pill-tag">🩺 免疫盾${chkMin}分</span>` : '',
          ].filter(Boolean).join(' ');
          return `
            <div class="card-item" style="flex-direction:column;align-items:stretch;gap:7px">
              <div class="card-left">
                <div class="card-title" style="flex-wrap:wrap">
                  <span class="cat-dot" style="background:${c.palette.body};border-color:${c.palette.stripe}"></span>
                  ${game.getDisplayName(c)}
                  ${tags}
                </div>
                <div class="card-sub">${game.formatCatAge ? game.formatCatAge(c) : ''} · 体重 ${(c.weight || 4.2).toFixed(1)}kg · ${c.sick ? sickLabel(c.sick) : (recSec > 0 ? '💤 医疗休养(嗜睡/胃口淡)' : '💚 健康')}</div>
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end">
                <button class="mini-btn primary" data-hosp-checkup="${c.id}">🩺 体检 💰${chkPrice}</button>
                <button class="mini-btn ad-btn" data-hosp-deworm="${c.id}">🐛 驱虫 💰${dewPrice}</button>
                ${doses >= 3
                  ? '<span class="owned-tag">💉 3/3 已满</span>'
                  : (vacCd > 0
                    ? `<button class="mini-btn" disabled style="opacity:0.65" title="猫三联每针临床建议间隔 21~28 天（游戏内间隔 5 分钟）">⏳ 第${doses + 1}针 ${vacCdText}</button>`
                    : `<button class="mini-btn gold-btn" data-hosp-vaccine="${c.id}">💉 第${doses + 1}针 💰${vacPrice}</button>`)}
              </div>
            </div>
          `;
        }).join('');
        bodyHtml = `
          <p class="modal-tip">🩺 <strong>全面体检</strong>：10 分钟免疫盾(-75%生病)；🐛 <strong>驱虫</strong>：20 分钟防虫盾；💉 <strong>猫三联疫苗</strong>：共 3 针，按临床标准每针之间需间隔免疫建立期（现实 21~28 天 / 游戏内 5 分钟，不可连打！），打针或出院后一小段时间猫咪会更嗜睡、胃口偏淡~</p>
          ${reportHtml}
          <div class="card-list">${listHtml || '<div class="card-item"><div class="card-title">当前没有在家的猫猫~</div></div>'}</div>
        `;
      } else {
        const neuPrice = svcs.neuter ? svcs.neuter.price : 60;
        // ✂️ V0.8.5 科学绝育严格排序：先展示可以绝育的 → 暂不可(孕/病) → 未成年 → 隐藏款 → 已绝育
        const getNeuterRank = (c) => {
          const isHidden = game.isHiddenCat && game.isHiddenCat(c);
          if (isHidden) return 3;
          if (c.neutered) return 4;
          if (c.isBaby || c.ageStage === 'kitten') return 2;
          if (c.pregnant || c.sick) return 1;
          return 0;
        };
        const sortedNeuterCats = activeCats.slice().sort((a, b) => getNeuterRank(a) - getNeuterRank(b));
        const listHtml = sortedNeuterCats.map((c) => {
          const isHidden = game.isHiddenCat && game.isHiddenCat(c);
          let statusHtml = '';
          let canDo = false;
          if (isHidden) statusHtml = '<span class="owned-tag">✨ 隐藏款无需绝育</span>';
          else if (c.neutered) statusHtml = `<span class="neuter-tag">✂️ 已绝育${(c.coneTimer || 0) > 0 ? ` · 戴圈${Math.ceil(c.coneTimer)}s` : ''}</span>`;
          else if (c.isBaby || c.ageStage === 'kitten') statusHtml = '<span class="baby-tag">🍼 未成年暂不可绝育</span>';
          else if (c.pregnant) statusHtml = `<span class="preg-tag">🤰 怀孕待产中(${Math.ceil(c.pregnant.timer || 0)}s)</span>`;
          else if (c.sick) statusHtml = '<span class="sick-tag">需先治好病</span>';
          else canDo = true;
          return `
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">
                  <span class="cat-dot" style="background:${c.palette.body};border-color:${c.palette.stripe}"></span>
                  ${game.getDisplayName(c)}
                  <span class="gender-tag ${c.gender !== 'female' ? 'male' : 'female'}">${c.gender !== 'female' ? '♂' : '♀'}</span>
                </div>
                <div class="card-sub">${game.formatCatAge ? game.formatCatAge(c) : ''} · ${c.breed}</div>
              </div>
              ${canDo
                ? `<button class="mini-btn primary" data-hosp-neuter="${c.id}">✂️ 绝育 💰${neuPrice}</button>`
                : statusHtml}
            </div>
          `;
        }).join('');
        bodyHtml = `
          <p class="modal-tip">✂️ <strong>科学绝育</strong>（💰${neuPrice}）：成年普通猫绝育后永久不再繁育（避免猫口爆炸），打架/发疯概率降低 40%，术后还会戴上超萌像素<strong>伊丽莎白圈</strong>休养 45 秒！</p>
          <div class="card-list">${listHtml || '<div class="card-item"><div class="card-title">当前没有在家的猫猫~</div></div>'}</div>
        `;
      }

      openModal('🏥 像素宠物医院', tabsHtml + bodyHtml, { fixedHeight: true });

      modalBody.querySelectorAll('[data-hosp-tab]').forEach((b) => {
        b.onclick = () => openHospitalModal(b.dataset.hospTab);
      });
      modalBody.querySelectorAll('[data-hosp-vet]').forEach((b) => {
        b.onclick = () => { if (game.sendCatToVet(b.dataset.hospVet)) openHospitalModal(tab); };
      });
      modalBody.querySelectorAll('[data-hosp-med]').forEach((b) => {
        b.onclick = () => { if (game.buyShopItem(b.dataset.hospMed)) openHospitalModal(tab); };
      });
      modalBody.querySelectorAll('[data-hosp-checkup]').forEach((b) => {
        b.onclick = () => { if (game.vetCheckup(b.dataset.hospCheckup)) openHospitalModal('care'); };
      });
      modalBody.querySelectorAll('[data-hosp-deworm]').forEach((b) => {
        b.onclick = () => { if (game.vetDeworm(b.dataset.hospDeworm)) openHospitalModal(tab); };
      });
      modalBody.querySelectorAll('[data-hosp-vaccine]').forEach((b) => {
        b.onclick = () => { if (game.vetVaccine(b.dataset.hospVaccine)) openHospitalModal('care'); };
      });
      modalBody.querySelectorAll('[data-hosp-neuter]').forEach((b) => {
        b.onclick = () => { if (game.vetNeuter(b.dataset.hospNeuter)) openHospitalModal('neuter'); };
      });
      const btnM = document.getElementById('btnHospBuyMeds');
      if (btnM) btnM.onclick = () => openShopModal('medicine');
    }

    // ============ 📅 V0.8.3 现实时间猫咪日历弹窗（生日 / 1·2·3针疫苗 / 驱虫 / 住院出院精准时间） ============
    function openCalendarModal(viewYear = null, viewMonth = null, selectedDay = null) {
      const now = new Date();
      const y = Number.isFinite(viewYear) ? viewYear : now.getFullYear();
      const m = Number.isFinite(viewMonth) ? viewMonth : (now.getMonth() + 1);
      const isCurMonth = (y === now.getFullYear() && m === (now.getMonth() + 1));
      const selDay = Number.isFinite(selectedDay) ? selectedDay : (isCurMonth ? now.getDate() : 1);

      const firstDow = new Date(y, m - 1, 1).getDay(); // 0=周日
      const daysInMonth = new Date(y, m, 0).getDate();
      const eventsMap = game.getCalendarEventsForMonth ? game.getCalendarEventsForMonth(y, m) : {};

      const wkHeaders = ['日', '一', '二', '三', '四', '五', '六'].map((w) => `<div class="cal-wk">${w}</div>`).join('');
      const cells = [];
      for (let i = 0; i < firstDow; i++) cells.push('<div class="cal-cell empty"></div>');
      for (let d = 1; d <= daysInMonth; d++) {
        const evs = eventsMap[d] || [];
        const icons = Array.from(new Set(evs.map((e) => e.icon))).slice(0, 3).join('');
        const isToday = isCurMonth && d === now.getDate();
        const isSel = d === selDay;
        cells.push(`
          <button class="cal-cell ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}" data-cal-day="${d}">
            <span>${d}</span>
            <span class="cal-dots">${icons || '&nbsp;'}</span>
          </button>
        `);
      }

      const dayEvents = eventsMap[selDay] || [];
      const eventCardsHtml = dayEvents.length > 0
        ? dayEvents.map((ev) => {
            let actionBtn = '';
            if (ev.kind === 'birthday') actionBtn = `<button class="mini-btn primary" data-cal-go="feed">🎂 喂蛋糕</button>`;
            else if (ev.kind === 'vaccine' || ev.kind === 'deworm') actionBtn = `<button class="mini-btn ad-btn" data-cal-go="hosp_care">🏥 去医院</button>`;
            else if (ev.kind === 'vet') actionBtn = `<button class="mini-btn gold-btn" data-cal-go="hosp_clinic">🏥 看住院</button>`;
            return `
              <div class="card-item">
                <div class="card-left">
                  <div class="card-title">${ev.icon} ${ev.title}</div>
                  <div class="card-sub">${ev.detail}</div>
                </div>
                ${actionBtn}
              </div>
            `;
          }).join('')
        : `<div class="card-item"><div class="card-title">✨ ${m}月${selDay}日 暂无待办提醒，安心吸猫摸鱼~</div></div>`;

      openModal('📅 现实时间 · 猫咪日历', `
        <div class="cal-nav">
          <button id="btnCalPrev" class="mini-btn">◀ 上月</button>
          <div class="cal-month-title">${y} 年 ${m} 月</div>
          <div style="display:flex;gap:4px">
            <button id="btnCalToday" class="mini-btn gold-btn">今天</button>
            <button id="btnCalNext" class="mini-btn">下月 ▶</button>
          </div>
        </div>
        <div class="cal-grid">${wkHeaders}${cells.join('')}</div>
        <div class="test-section-title" style="margin:6px 0 2px">
          <span>📌 ${y}年${m}月${selDay}日 猫窝日程 (${dayEvents.length})</span>
          <span style="font-size:10px;color:#cbb59d">🎂生日 · 💉疫苗 · 🐛驱虫 · 🏥出院</span>
        </div>
        <div class="card-list">${eventCardsHtml}</div>
      `);

      document.getElementById('btnCalPrev').onclick = () => {
        const ny = m === 1 ? y - 1 : y;
        const nm = m === 1 ? 12 : m - 1;
        openCalendarModal(ny, nm, 1);
      };
      document.getElementById('btnCalNext').onclick = () => {
        const ny = m === 12 ? y + 1 : y;
        const nm = m === 12 ? 1 : m + 1;
        openCalendarModal(ny, nm, 1);
      };
      document.getElementById('btnCalToday').onclick = () => openCalendarModal();
      modalBody.querySelectorAll('[data-cal-day]').forEach((b) => {
        b.onclick = () => openCalendarModal(y, m, Number(b.dataset.calDay));
      });
      modalBody.querySelectorAll('[data-cal-go]').forEach((b) => {
        b.onclick = () => {
          const to = b.dataset.calGo;
          if (to === 'feed') openFeedModal([]);
          else if (to === 'hosp_care') openHospitalModal('care');
          else if (to === 'hosp_clinic') openHospitalModal('clinic');
        };
      });
    }

    // 弹窗控制
    function openModal(title, html, opts = {}) {
      game.toggleWandMode(false);
      modalTitle.textContent = title;
      modalBody.innerHTML = html;
      const modalCard = modalOverlay.querySelector('.modal-card');
      if (modalCard) modalCard.classList.toggle('modal-fixed-h', Boolean(opts && opts.fixedHeight));
      modalOverlay.classList.add('open');
      Audio.click();
    }

    let activePianoCleanup = null;
    function closeModal() {
      if (typeof activePianoCleanup === 'function') {
        try { activePianoCleanup(); } catch (_) {}
        activePianoCleanup = null;
      }
      modalOverlay.classList.remove('open');
    }

    // ============ 🎹 V0.8.8 可交互弹奏「迷你像素钢琴」演奏台（真实 C4~C5 八度音符 + 吸引猫咪 + 实时同步跳上钢琴的猫咪！） ============
    function openPianoModal(pianoId = 'miniPiano') {
      const WHITE_KEYS = [
        { semi: 0, note: 'Do',  key: 'A' },
        { semi: 2, note: 'Re',  key: 'S' },
        { semi: 4, note: 'Mi',  key: 'D' },
        { semi: 5, note: 'Fa',  key: 'F' },
        { semi: 7, note: 'Sol', key: 'G' },
        { semi: 9, note: 'La',  key: 'H' },
        { semi: 11, note: 'Si', key: 'J' },
        { semi: 12, note: 'Do+', key: 'K' },
      ];
      const BLACK_KEYS = [
        { semi: 1,  note: 'Do#', key: 'W', leftPct: 12.5 },
        { semi: 3,  note: 'Re#', key: 'E', leftPct: 25.0 },
        { semi: 6,  note: 'Fa#', key: 'T', leftPct: 50.0 },
        { semi: 8,  note: 'Sol#',key: 'Y', leftPct: 62.5 },
        { semi: 10, note: 'La#', key: 'U', leftPct: 75.0 },
      ];

      const whiteHtml = WHITE_KEYS.map((k) =>
        `<button class="pkey-white" data-psemi="${k.semi}" data-pnote="${k.note}" type="button">
          <span>${k.note}</span>
          <span style="font-size:8px;opacity:0.55">${k.key}</span>
        </button>`
      ).join('');
      const blackHtml = BLACK_KEYS.map((k) =>
        `<button class="pkey-black" data-psemi="${k.semi}" data-pnote="${k.note}" style="left:${k.leftPct}%" type="button">${k.key}</button>`
      ).join('');

      openModal('🎹 迷你像素钢琴演奏台', `
        <div class="piano-stage-box">
          <canvas id="pianoLiveCanvas" class="piano-stage-cv" width="288" height="108"></canvas>
          <div id="pianoCatStatus" style="font-size:11px;color:#ffd166;text-align:center;min-height:16px">🎵 点击下方琴键（或按键盘 A~K）弹奏乐曲，优美琴声会吸引猫咪跳上钢琴哦~</div>
        </div>
        <div class="piano-kb-wrap" id="pianoKbWrap">
          <div class="piano-white-row">${whiteHtml}</div>
          ${blackHtml}
        </div>
        <div class="reward-actions" style="margin-top:8px">
          <button id="btnPianoTwinkle" class="mini-btn gold-btn">🎵 弹《小星星》招猫上琴</button>
          <button id="btnPianoClose" class="mini-btn">收起琴盖</button>
        </div>
      `);

      const stageCv = document.getElementById('pianoLiveCanvas');
      const sctx = stageCv ? stageCv.getContext('2d') : null;
      const statusEl = document.getElementById('pianoCatStatus');
      const kbWrap = document.getElementById('pianoKbWrap');
      const liveNotes = [];
      let twinkleTimers = [];
      let rafId = null;

      const triggerKey = (semi, noteLabel) => {
        if (game.playPianoKey) game.playPianoKey(pianoId, semi, noteLabel);
        const btn = kbWrap && kbWrap.querySelector(`[data-psemi="${semi}"]`);
        if (btn) {
          btn.classList.add('pressed');
          setTimeout(() => btn.classList.remove('pressed'), 180);
        }
        const cols = ['#ffd166', '#ff8fab', '#72efdd', '#c77dff', '#90e0ef'];
        liveNotes.push({
          x: 12 + (semi / 12) * 48,
          y: 16,
          vy: -12,
          life: 1.1,
          sym: noteLabel,
          col: cols[semi % cols.length],
        });
      };

      if (kbWrap) {
        kbWrap.querySelectorAll('[data-psemi]').forEach((btn) => {
          btn.onpointerdown = (e) => {
            e.preventDefault();
            triggerKey(Number(btn.dataset.psemi), btn.dataset.pnote || 'Do');
          };
        });
      }

      const keyMap = {};
      [...WHITE_KEYS, ...BLACK_KEYS].forEach((k) => { keyMap[k.key.toLowerCase()] = k; });
      const onKeyDown = (e) => {
        if (e.repeat) return;
        const hit = keyMap[String(e.key || '').toLowerCase()];
        if (hit) {
          e.preventDefault();
          triggerKey(hit.semi, hit.note);
        }
      };
      window.addEventListener('keydown', onKeyDown);

      const btnTwinkle = document.getElementById('btnPianoTwinkle');
      if (btnTwinkle) {
        btnTwinkle.onclick = () => {
          twinkleTimers.forEach((id) => clearTimeout(id));
          twinkleTimers = [];
          // 《小星星》主旋律（吸引猫猫围观并跳上钢琴！）
          const melody = [
            [0, 'Do', 0], [0, 'Do', 280], [7, 'Sol', 560], [7, 'Sol', 840],
            [9, 'La', 1120], [9, 'La', 1400], [7, 'Sol', 1680],
            [5, 'Fa', 2160], [5, 'Fa', 2440], [4, 'Mi', 2720], [4, 'Mi', 3000],
            [2, 'Re', 3280], [2, 'Re', 3560], [0, 'Do', 3840],
          ];
          melody.forEach(([semi, note, delay]) => {
            twinkleTimers.push(setTimeout(() => triggerKey(semi, note), delay));
          });
        };
      }
      const btnCloseP = document.getElementById('btnPianoClose');
      if (btnCloseP) btnCloseP.onclick = closeModal;

      // 实时渲染弹窗内 4× 像素钢琴舞台 + 同步每一只跳上钢琴/踩键/围观的猫咪！
      const S = 4;
      const ppx = (x, y, w, h, col) => {
        if (!sctx) return;
        sctx.fillStyle = col;
        sctx.fillRect(Math.round(x) * S, Math.round(y) * S, Math.round(w) * S, Math.round(h) * S);
      };
      let lastTs = performance.now();
      const renderPianoStage = (now) => {
        if (!stageCv || !document.body.contains(stageCv)) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        const t = now / 1000;

        // 温馨室内背景墙与地板
        ppx(0, 0, 72, 20, '#3f2a22');
        for (let x = 0; x < 72; x += 6) ppx(x, 0, 2, 20, '#37231c');
        ppx(0, 20, 72, 7, '#6f4c38');

        // 居中特写像素立式钢琴（x: 16..56, y: 11..25）
        ppx(15, 24, 42, 2, 'rgba(18,10,8,0.4)');
        ppx(16, 11, 40, 14, '#2b211e');
        ppx(17, 12, 38, 6, '#3d2f2b');
        ppx(16, 11, 40, 2, '#5a3d31'); // 琴盖木纹高光
        // 乐谱架
        ppx(29, 7, 14, 4, '#fff8eb');
        ppx(31, 8, 4, 1, '#5a3d31'); ppx(37, 8, 4, 1, '#5a3d31'); ppx(31, 10, 10, 1, '#adb5bd');
        // 特写黑白琴键条
        ppx(18, 18, 36, 4, '#fffdf7');
        for (let k = 0; k < 8; k++) {
          const kx = 19 + k * 4.4;
          ppx(kx, 18, 1, 4, '#d6ccc2');
          if (k !== 2 && k !== 6 && k !== 7) ppx(kx + 2, 18, 2, 2, '#1b1d24');
        }
        // 若猫咪刚才踩了键，同步把下方对应琴键高亮成金色！
        const ps = game.pianoState || {};
        const catKeyFresh = ps.lastCatKey >= 0 && (Date.now() - (ps.lastCatKeyAt || 0)) < 380;
        if (kbWrap) {
          kbWrap.querySelectorAll('[data-psemi]').forEach((b) => {
            b.classList.toggle('cat-pressed', catKeyFresh && Number(b.dataset.psemi) === ps.lastCatKey);
          });
        }

        // 同步渲染当前在钢琴上或围观的猫咪！
        const stageCats = game.getPianoStageCats ? game.getPianoStageCats(pianoId) : [];
        const onTopList = stageCats.filter((s) => s.role === 'on_top');
        const playList = stageCats.filter((s) => s.role === 'playing');
        const sideList = stageCats.filter((s) => s.role === 'listening' || s.role === 'coming');

        const drawMiniCatAt = (cat, cx, cy, bouncing) => {
          const pal = cat.palette || { body: '#f4a261', stripe: '#c86d2d', belly: '#fff3d6', ear: '#ff9ebb', eye: '#2b211e' };
          const hop = bouncing ? (Math.floor(t * 9) % 2 ? -1 : 0) : 0;
          const tailWag = Math.floor(t * 5) % 2;
          // 1px 黑底轮廓感
          ppx(cx - 1, cy + 1 + hop, 10, 6, '#1b1411');
          ppx(cx, cy - 3 + hop, 8, 5, '#1b1411');
          // 身子与肚皮
          ppx(cx, cy + 2 + hop, 8, 4, pal.body);
          ppx(cx + 2, cy + 4 + hop, 4, 2, pal.belly);
          ppx(cx + 3, cy + 2 + hop, 2, 1, pal.stripe);
          // 摇晃尾巴
          ppx(cx + 8, cy + 2 + hop - tailWag, 2, 2, pal.stripe);
          // 猫头与耳朵与眼睛
          ppx(cx + 1, cy - 2 + hop, 6, 4, pal.body);
          ppx(cx + 1, cy - 3 + hop, 2, 1, pal.body);
          ppx(cx + 5, cy - 3 + hop, 2, 1, pal.body);
          ppx(cx + 2, cy - 2 + hop, 1, 1, pal.ear);
          ppx(cx + 5, cy - 2 + hop, 1, 1, pal.ear);
          ppx(cx + 2, cy + hop, 1, 1, cat.oddEyes ? '#4cc9f0' : pal.eye);
          ppx(cx + 5, cy + hop, 1, 1, cat.oddEyes ? '#ffb703' : pal.eye);
          // 踩键小爪爪动画
          const pawStep = bouncing ? (Math.floor(t * 10) % 2) : 0;
          ppx(cx + 1, cy + 6 + (pawStep ? -1 : 0), 2, 1, pal.belly);
          ppx(cx + 5, cy + 6 + (pawStep ? 0 : -1), 2, 1, pal.belly);
        };

        // 跳上钢琴盖的猫（直接画在钢琴顶上！）
        onTopList.slice(0, 2).forEach((entry, idx) => {
          drawMiniCatAt(entry.cat, idx === 0 ? 20 : 44, 5, entry.cat.state === 'play_piano');
        });
        // 在琴键前伴奏的猫
        playList.slice(0, 1).forEach((entry) => {
          drawMiniCatAt(entry.cat, 32, 17, true);
        });
        // 旁边蹲着听音乐的猫
        sideList.slice(0, 2).forEach((entry, idx) => {
          drawMiniCatAt(entry.cat, idx === 0 ? 4 : 58, 19, entry.role === 'coming');
        });

        // 飘升的彩色音符粒子
        for (let i = liveNotes.length - 1; i >= 0; i--) {
          const n = liveNotes[i];
          n.life -= dt;
          n.y += n.vy * dt;
          if (n.life <= 0) { liveNotes.splice(i, 1); continue; }
          ppx(n.x, n.y, 2, 2, n.col);
          ppx(n.x + 1, n.y - 2, 1, 2, n.col);
        }

        if (statusEl) {
          if (stageCats.length > 0) {
            statusEl.textContent = stageCats.slice(0, 2).map((s) => `🐱 ${s.cat.name}：${s.label}`).join(' ｜ ');
          } else {
            statusEl.textContent = '🎵 连续弹奏几个音符，屋里的猫咪会被琴声吸引跳上钢琴哦~';
          }
        }
        rafId = requestAnimationFrame(renderPianoStage);
      };
      rafId = requestAnimationFrame(renderPianoStage);

      activePianoCleanup = () => {
        if (rafId) cancelAnimationFrame(rafId);
        twinkleTimers.forEach((id) => clearTimeout(id));
        window.removeEventListener('keydown', onKeyDown);
      };
    }
    modalClose.onclick = closeModal;
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });

    // ============ 🥣 喂食弹窗（默认 0 只选中，选中不加勾，清空仅点击瞬间变蓝后立即恢复默认底色！） ============
    function openFeedModal(selectedIds = [], flashClear = false) {
      const eligibleCats = game.cats.filter((c) => c.state !== 'at_vet' && c.state !== 'escaped' && c.state !== 'stress' && c.state !== 'fight');
      let selSet;
      if (selectedIds === 'all') {
        selSet = new Set(eligibleCats.map((c) => c.id));
      } else if (selectedIds == null) {
        selSet = new Set();
      } else if (Array.isArray(selectedIds)) {
        selSet = new Set(selectedIds.filter((id) => eligibleCats.some((c) => c.id === id)));
      } else if (selectedIds instanceof Set) {
        selSet = new Set(Array.from(selectedIds).filter((id) => eligibleCats.some((c) => c.id === id)));
      } else {
        selSet = new Set(eligibleCats.some((c) => c.id === selectedIds) ? [selectedIds] : []);
      }
      const selCount = selSet.size;
      const allSelected = eligibleCats.length > 0 && selCount === eligibleCats.length;

      const hasBowl = game.getFurnitureCount ? game.getFurnitureCount('foodBowl') > 0 : true;
      const hasAutoFeeder = game.getFurnitureCount ? game.getFurnitureCount('autoFeeder') > 0 : false;
      const hasWaterBowl = game.getFurnitureCount ? game.getFurnitureCount('waterBowl') > 0 : true;
      const hasWaterFountain = game.getFurnitureCount ? game.getFurnitureCount('waterFountain') > 0 : false;
      const afMax = game.getAutoFeederMax ? game.getAutoFeederMax() : (C.AUTO_FEEDER_MAX || 400);
      const afCur = Math.round(Number.isFinite(game.autoFeederFood) ? game.autoFeederFood : afMax);
      const wfMax = game.getWaterFountainMax ? game.getWaterFountainMax() : (C.WATER_FOUNTAIN_MAX || 400);
      const wfCur = Math.round(Number.isFinite(game.waterFountainWater) ? game.waterFountainWater : wfMax);
      const wMax = C.WATER_MAX || 100;
      const wCur = Math.round(Number.isFinite(game.water) ? game.water : 0);
      const refillAll = game.getRefillAllSummary ? game.getRefillAllSummary() : { anyNeed: false, totalCost: 0, labels: [], minLitter: Math.round(game.litter || 100) };
      const litBags = (game.inventory && game.inventory.litterBags) || 0;
      const litBtnLabel = refillAll.minLitter >= 95
        ? '猫砂已满'
        : (litBags > 0 ? `倒背包1袋 (余${litBags})` : `买并倒满 💰${C.LITTER_BAG_PRICE || 24}`);

      const targetBtns = `
        <button class="cat-pick-btn ${allSelected ? 'selected' : ''}" id="btnFeedSelectAll">全选 (${eligibleCats.length})</button>
        <button class="cat-pick-btn" id="btnFeedClearAll">清空</button>
        ${game.cats.map((c) => {
          const disabled = c.state === 'at_vet' || c.state === 'escaped' || c.state === 'stress' || c.state === 'fight';
          const isSel = selSet.has(c.id);
          const tag = c.state === 'at_vet' ? '🏥' : c.state === 'escaped' ? '🌿' : '';
          return `
            <button class="cat-pick-btn ${isSel ? 'selected' : ''}" data-feedcat="${c.id}" ${disabled ? 'disabled style="opacity:0.45"' : ''}>
              <span class="cat-dot" style="background:${c.palette.body}; border-color:${c.palette.stripe}"></span>
              <span>${tag}${c.name}</span>
            </button>
          `;
        }).join('')}
      `;

      const ownedSnacks = (C.FEED_SNACKS || []).filter((s) => ((game.inventory && game.inventory[s.invKey]) || 0) > 0);
      const snacksHtml = ownedSnacks.length === 0
        ? `
          <div class="card-item" style="flex-direction:column;align-items:center;text-align:center;gap:8px;padding:14px 10px">
            <div class="card-title">🎒 背包里还没有买过的零食哦~</div>
            <div class="card-sub">猫罐头、猫条、冻干、猫薄荷、化毛膏、大虾、牛肉、羊奶、柠檬片、红辣椒等均已上架商店！</div>
            <button id="btnFeedGoShopEmpty" class="mini-btn primary">🛍️ 去商店「🍖 零食」选购</button>
          </div>
        `
        : ownedSnacks.map((s) => {
            const stock = (game.inventory && game.inventory[s.invKey]) || 0;
            const isStrip = s.invKey === 'catStrip';
            if (isStrip) {
              const noCat = eligibleCats.length === 0;
              const disabled = noCat || stock < 1;
              const pickedName = selCount === 1
                ? (() => {
                    const c = eligibleCats.find((x) => selSet.has(x.id));
                    return c ? c.name : '';
                  })()
                : '';
              const btnLabel = noCat ? '暂无可用猫' : (pickedName ? `🍡 亲喂 ${pickedName}` : '🍡 去亲喂猫条');
              return `
                <div class="card-item" style="border-color:rgba(255,209,102,0.5);background:rgba(255,209,102,0.07)">
                  <div class="card-left">
                    <div class="card-title">${s.icon} ${s.name} <span class="owned-tag">余 ${stock} 份</span></div>
                    <div class="card-sub">${s.desc}（支持近景撕袋手喂互动，S 级双倍好感！）</div>
                  </div>
                  <button class="mini-btn ${disabled ? '' : 'gold-btn'}" data-feedsnack="catStrip" ${disabled ? 'disabled' : ''}>${btnLabel}</button>
                </div>
              `;
            }
            const notEnough = selCount === 0 || stock < selCount;
            const btnLabel = selCount === 0
              ? '请先选猫'
              : (stock < selCount ? `数量不足 (需${selCount})` : `投喂 (-${selCount}份)`);
            return `
              <div class="card-item">
                <div class="card-left">
                  <div class="card-title">${s.icon} ${s.name} <span class="owned-tag">余 ${stock} 份</span></div>
                  <div class="card-sub">${s.desc}</div>
                </div>
                <button class="mini-btn ${notEnough ? '' : 'primary'}" data-feedsnack="${s.invKey}" ${notEnough ? 'disabled' : ''}>${btnLabel}</button>
              </div>
            `;
          }).join('');

      openModal('🥣 喂食与补给中心', `
        <div class="card-list" style="margin-bottom:10px">
          <div class="card-item" style="border:1px solid rgba(255,209,102,0.55);background:rgba(255,209,102,0.08)">
            <div class="card-left">
              <div class="card-title">⚡ 一键购买并加满全屋余量</div>
              <div class="card-sub">${refillAll.anyNeed ? `待补给：${refillAll.labels.join('、')}（全屋碗/喂食机/饮水机/猫砂一次补齐！）` : '全屋猫粮碗、自动喂食器、饮水机与猫砂盆都满满的~'}</div>
            </div>
            <button id="btnModalRefillAll" class="mini-btn ${refillAll.anyNeed ? 'gold-btn' : ''}" ${refillAll.anyNeed ? '' : 'disabled'}>${refillAll.anyNeed ? (refillAll.totalCost > 0 ? `一键补满 💰${refillAll.totalCost}` : '一键补满 (用背包)') : '全部已满'}</button>
          </div>
          ${hasBowl || !hasAutoFeeder ? `
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🥣 添满日常猫粮碗（${Math.round(game.food)}/${C.FOOD_MAX}g）</div>
                <div class="card-sub">填满普通猫碗，猫猫们会 360° 围碗干饭或乖乖排队</div>
              </div>
              <button id="btnModalRefillFood" class="mini-btn primary">倒满 💰${C.FOOD_REFILL_COST}</button>
            </div>
          ` : ''}
          ${hasAutoFeeder ? `
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🤖 智能自动喂食器（${afCur}/${afMax}g）</div>
                <div class="card-sub">4 倍超大粮仓！最多 2 只猫一左一右同时吃，画布点击也可直接补满</div>
              </div>
              <button id="btnModalRefillAutoFeeder" class="mini-btn ${afCur < afMax - 10 ? 'primary' : ''}">${afCur >= afMax - 10 ? '粮仓已满' : `加满 💰${C.AUTO_FEEDER_REFILL_COST || 20}`}</button>
            </div>
          ` : ''}
          ${hasWaterBowl || !hasWaterFountain ? `
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">💧 普通猫水碗（${wCur}/${wMax}ml）</div>
                <div class="card-sub">经典陶瓷水碗，画布点击也可直接换满清凉鲜水</div>
              </div>
              <button id="btnModalRefillWater" class="mini-btn ${wCur < wMax - 5 ? 'primary' : ''}">${wCur >= wMax - 5 ? '水碗已满' : `加水 💰${C.WATER_REFILL_COST}`}</button>
            </div>
          ` : ''}
          ${hasWaterFountain ? `
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">⛲ 自动流动饮水机（${wfCur}/${wfMax}ml）</div>
                <div class="card-sub">4 倍超大活水水箱！与普通水碗独立，画布点击也可直接购买加满</div>
              </div>
              <button id="btnModalRefillFountain" class="mini-btn ${wfCur < wfMax - 10 ? 'primary' : ''}">${wfCur >= wfMax - 10 ? '水箱已满' : `加满 💰${C.WATER_FOUNTAIN_REFILL_COST || 12}`}</button>
            </div>
          ` : ''}
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🪨 猫砂盆 / 智能猫砂机（最低余砂 ${refillAll.minLitter}%）</div>
              <div class="card-sub">一次倒满全屋所有猫砂盆与智能猫砂机，画布点击也可自动买并补满</div>
            </div>
            <button id="btnModalRefillLitter" class="mini-btn ${refillAll.minLitter < 95 ? 'primary' : ''}" ${refillAll.minLitter >= 95 ? 'disabled' : ''}>${litBtnLabel}</button>
          </div>
        </div>
        <p class="modal-tip">🐾 <strong>选择要投喂零食的小猫</strong>（已选 <strong>${selCount}</strong> 只，支持单选/多选/全选；背包库存不足选中猫数时无法投喂）：</p>
        <div class="cat-pick-grid" style="margin-bottom:8px">${targetBtns}</div>
        <div class="card-list">${snacksHtml}</div>
        ${ownedSnacks.length > 0 ? `<div style="margin-top:8px;display:flex;justify-content:flex-end"><button id="btnFeedGoShopMore" class="mini-btn">🛍️ 去商店买更多零食</button></div>` : ''}
      `);

      const btnAllSup = document.getElementById('btnModalRefillAll');
      if (btnAllSup) btnAllSup.onclick = () => { if (game.refillAllSupplies()) closeModal(); };
      const btnF = document.getElementById('btnModalRefillFood');
      if (btnF) btnF.onclick = () => { if (game.refillFood()) closeModal(); };
      const btnAF = document.getElementById('btnModalRefillAutoFeeder');
      if (btnAF) btnAF.onclick = () => { if (game.refillAutoFeeder()) closeModal(); };
      const btnW = document.getElementById('btnModalRefillWater');
      if (btnW) btnW.onclick = () => { if (game.refillWater()) closeModal(); };
      const btnWF = document.getElementById('btnModalRefillFountain');
      if (btnWF) btnWF.onclick = () => { if (game.refillWaterFountain()) closeModal(); };
      const btnL = document.getElementById('btnModalRefillLitter');
      if (btnL) btnL.onclick = () => {
        const ok = (game.inventory && game.inventory.litterBags > 0) ? game.pourLitter() : game.quickBuyAndPourLitter();
        if (ok) closeModal();
      };

      const btnAll = document.getElementById('btnFeedSelectAll');
      if (btnAll) btnAll.onclick = () => openFeedModal(eligibleCats.map((c) => c.id));
      const btnClr = document.getElementById('btnFeedClearAll');
      if (btnClr) {
        if (flashClear) {
          btnClr.classList.add('clear-flash');
          setTimeout(() => { btnClr.classList.remove('clear-flash'); }, 220);
        }
        btnClr.onclick = () => openFeedModal([], true);
      }

      modalBody.querySelectorAll('[data-feedcat]').forEach((b) => {
        b.onclick = () => {
          const cid = b.dataset.feedcat;
          const next = new Set(selSet);
          if (next.has(cid)) next.delete(cid);
          else next.add(cid);
          openFeedModal(Array.from(next));
        };
      });
      modalBody.querySelectorAll('[data-feedsnack]').forEach((b) => {
        b.onclick = () => {
          const key = b.dataset.feedsnack;
          if (key === 'catStrip' && careStage) {
            const pickedIds = Array.from(selSet);
            const targetId = pickedIds[0]
              || (eligibleCats.some((c) => c.id === game.selectedCatId) ? game.selectedCatId : (eligibleCats[0] && eligibleCats[0].id));
            if (!targetId) return;
            closeModal();
            careStage.open(targetId, 'strip');
            return;
          }
          if (game.feedSnackToCats(key, Array.from(selSet))) closeModal();
        };
      });
      const btnShopEmpty = document.getElementById('btnFeedGoShopEmpty');
      if (btnShopEmpty) btnShopEmpty.onclick = () => openShopModal('food');
      const btnShopMore = document.getElementById('btnFeedGoShopMore');
      if (btnShopMore) btnShopMore.onclick = () => openShopModal('food');
    }

    // ============ 🧹 猫砂盆管理弹窗（实时同步全屋每台猫砂盆/智能猫砂机余量，买并倒满当场刷新至 100%！） ============
    function openLitterModal() {
      if (game.syncLitterLevels) game.syncLitterLevels();
      const litPct = Math.round(Number.isFinite(game.litter) ? game.litter : 100);
      const price = C.LITTER_BAG_PRICE || 24;
      const statusHint = litPct <= 0
        ? '⚠️ 猫砂已经彻底用完见底，猫猫们正在抗议拒拉！快买一袋新猫砂倒满吧~'
        : litPct <= 25
          ? `⚠️ 猫砂仅剩 ${litPct}% 快见底啦，建议立刻补充新猫砂！`
          : `当前猫砂盆干干净净，盆内余砂 ${litPct}%（每次埋砂与铲屎都会真实消耗猫砂）`;

      openModal('🧹 猫砂盆管理与添砂', `
        <div class="card-list">
          <div class="card-item" style="flex-direction:column;align-items:stretch;gap:6px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div class="card-title">🪨 盆内猫砂余量：${litPct}%</div>
              <button id="btnBuyPourLitter" class="mini-btn gold-btn" ${litPct >= 98 ? 'disabled style="opacity:0.5"' : ''}>${litPct >= 98 ? '✅ 已满 100%' : `买并倒满 💰${price}`}</button>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${litPct}%;background:${litPct <= 20 ? '#e63946' : '#e9d8a6'}"></div></div>
            <div class="card-sub">${statusHint}</div>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🎒 去背包使用猫砂</div>
              <div class="card-sub">在背包「🧴 日用」中查看并一键倒入已囤猫砂</div>
            </div>
            <button id="btnGoBagLitter" class="mini-btn primary">去背包</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🛍️ 去商店批量囤猫砂</div>
              <div class="card-sub">可在商店「🧴 日用」随时囤购多袋猫砂备用</div>
            </div>
            <button id="btnGoShopLitter" class="mini-btn">去商店</button>
          </div>
        </div>
      `);

      document.getElementById('btnBuyPourLitter').onclick = () => {
        game.quickBuyAndPourLitter();
        openLitterModal();
      };
      document.getElementById('btnGoBagLitter').onclick = () => openBagModal('daily');
      document.getElementById('btnGoShopLitter').onclick = () => openShopModal('daily');
    }

    // ============ 👗 独立猫猫换装衣橱弹窗（左侧菜单栏「👗 换装」直达！） ============
    function openWardrobeModal() {
      game.syncOutfitInventory && game.syncOutfitInventory();
      const ownedList = Object.values(C.CAT_OUTFITS || {}).filter((o) => game.getOutfitOwnedCount(o.id) > 0);
      const bodyHtml = ownedList.length === 0
        ? `
          <p class="modal-tip">衣橱里还没有猫猫套装呢~ 先去商店「🧣 套装」选购心仪的配饰吧！</p>
          <div style="display:flex;justify-content:flex-end">
            <button id="btnWardrobeGoShop" class="mini-btn primary">🛍️ 去商店逛套装</button>
          </div>
        `
        : `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
            <span class="modal-tip" style="margin:0">按实际购买件数分配，穿完后需再买或帮其他猫脱下~</span>
            <button id="btnWardrobeGoShop" class="mini-btn gold-btn">🛍️ 买更多</button>
          </div>
          <div class="card-list">
            ${game.cats.map((c) => `
              <div class="card-item" style="flex-direction:column;align-items:stretch;gap:6px">
                <div style="display:flex;align-items:center;gap:8px">
                  <canvas class="cat-avatar-canvas" width="32" height="32" style="width:40px;height:40px;flex-shrink:0" data-wardrobe-portrait="${c.id}"></canvas>
                  <div style="flex:1;min-width:0">
                    <div class="card-title">${c.name} ${c.outfitId && C.CAT_OUTFITS[c.outfitId] ? `<span class="owned-tag">${C.CAT_OUTFITS[c.outfitId].icon} ${C.CAT_OUTFITS[c.outfitId].name}</span>` : '<span class="card-sub">未穿戴</span>'}</div>
                  </div>
                </div>
                <div class="outfit-chip-row">
                  <button class="outfit-chip ${!c.outfitId ? 'active' : ''}" data-w-cat="${c.id}" data-w-oid="">不穿</button>
                  ${ownedList.map((info) => {
                    const oid = info.id;
                    const isSelf = c.outfitId === oid;
                    const ownCnt = game.getOutfitOwnedCount ? game.getOutfitOwnedCount(oid) : 1;
                    const remCnt = game.getOutfitRemainingCount ? game.getOutfitRemainingCount(oid, c.id) : 1;
                    const exhausted = !isSelf && remCnt <= 0;
                    const tag = isSelf ? '穿着中' : (exhausted ? '已穿完' : `剩${remCnt}/${ownCnt}`);
                    return `<button class="outfit-chip ${isSelf ? 'active' : ''} ${exhausted ? 'exhausted' : ''}" ${exhausted ? 'disabled' : ''} data-w-cat="${c.id}" data-w-oid="${oid}">${info.icon} ${info.name}(${tag})</button>`;
                  }).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        `;

      openModal('👗 猫猫换装衣橱', bodyHtml);
      modalBody.querySelectorAll('canvas[data-wardrobe-portrait]').forEach((cv) => {
        const c = game.cats.find((x) => x.id === cv.dataset.wardrobePortrait);
        if (c) drawCatPortraitOnCanvas(cv, c);
      });
      modalBody.querySelectorAll('[data-w-cat]').forEach((b) => {
        b.onclick = () => {
          if (b.disabled) return;
          game.equipOutfit(b.dataset.wCat, b.dataset.wOid || null);
          openWardrobeModal();
        };
      });
      const btnGoShop = document.getElementById('btnWardrobeGoShop');
      if (btnGoShop) btnGoShop.onclick = () => openShopModal('outfit');
    }

    // ============ 🎒 像素背包弹窗（购买进背包后统一在此使用/安装：家具 / 玩具 / 药品 / 日用 / 套装！） ============
    function openBagModal(tab = 'furniture') {
      if (tab === 'med_daily') tab = 'daily';
      game.syncOwnedFurnitureCounts && game.syncOwnedFurnitureCounts();
      game.syncOutfitInventory && game.syncOutfitInventory();

      let content = '';
      if (tab === 'furniture') {
        const list = game.getDecorInventoryList ? game.getDecorInventoryList() : [];
        const ownedCurts = Array.isArray(game.ownedCurtains) ? game.ownedCurtains : ['linen_cream'];
        const curtChips = ownedCurts.map((cid) => {
          const st = C.CURTAIN_STYLES && C.CURTAIN_STYLES[cid];
          if (!st) return '';
          const act = game.curtainStyle === cid;
          return `<button class="outfit-chip ${act ? 'active' : ''}" data-bag-curtain="${cid}">${st.icon} ${st.name}${act ? ' ✓' : ''}</button>`;
        }).join('');
        const ownedScr = Array.isArray(game.ownedScreens) ? game.ownedScreens : [];
        const scrChoices = ['none', ...ownedScr];
        const scrDur = Math.round((game.durability && typeof game.durability.screen === 'number') ? game.durability.screen : 100);
        const scrChips = scrChoices.map((sid) => {
          const info = C.WINDOW_SCREENS && C.WINDOW_SCREENS[sid];
          if (!info) return '';
          const act = (game.windowScreen || 'none') === sid;
          const extra = info.tier === 'nylon' ? `(${scrDur}%)` : '';
          return `<button class="outfit-chip ${act ? 'active' : ''}" data-bag-screen="${sid}">${info.icon} ${info.name}${extra}${act ? ' ✓' : ''}</button>`;
        }).join('');
        const curScrMeta = game.getScreenMeta ? game.getScreenMeta() : { slidable: false };
        const curSlidePct = Math.round((Number.isFinite(game.screenSlideRatio) ? game.screenSlideRatio : 1.0) * 100);
        const slideControlHtml = curScrMeta.slidable ? `
          <div style="margin-top:4px;padding-top:6px;border-top:1px dashed rgba(255,255,255,0.12);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px">
            <span class="card-sub">🪟 C款推拉闭合度：<strong>${curSlidePct}%</strong>（也可长按窗户自由开大/开小）</span>
            <div class="outfit-chip-row">
              <button class="outfit-chip ${curSlidePct >= 85 ? 'active' : ''}" data-bag-slide="1.0">🔒 全闭100%</button>
              <button class="outfit-chip ${curSlidePct >= 45 && curSlidePct < 85 ? 'active' : ''}" data-bag-slide="0.65">🌬️ 半开65%</button>
              <button class="outfit-chip ${curSlidePct < 45 ? 'active' : ''}" data-bag-slide="0.25">✨ 大开25%</button>
            </div>
          </div>
        ` : '';

        const curtainBox = `
          <div class="card-item" style="flex-direction:column;align-items:stretch;gap:6px;margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <div class="card-title">🪟 我的窗帘（共 ${ownedCurts.length} 款）</div>
              <div style="display:flex;gap:4px">
                <button id="btnBagToggleCurtain" class="mini-btn">${game.curtainClosed ? '拉开窗帘' : '拉合窗帘'}</button>
                <button id="btnBagToggleWindow" class="mini-btn ${game.windowOpen ? 'primary' : ''}">${game.windowOpen ? '关窗' : '开窗通风'}</button>
              </div>
            </div>
            <div class="outfit-chip-row">${curtChips}</div>
          </div>
          <div class="card-item" style="flex-direction:column;align-items:stretch;gap:6px;margin-bottom:8px">
            <div class="card-title">🛡️ 封窗纱网（共 ${ownedScr.length}/5 款）</div>
            <div class="card-sub">${ownedScr.length === 0 ? '暂未购买纱窗，去商店「🏠 家具」选购普通A/C 或 高清A/B/C 五款特色纱窗吧！' : (curScrMeta.desc || '切换已购封窗方案，封窗后猫猫可安全在窗台吹风~')}</div>
            <div class="outfit-chip-row">${scrChips}</div>
            ${slideControlHtml}
          </div>
        `;
        content = curtainBox + (list.length === 0
          ? `<p class="modal-tip">背包里还没有其他家具，去商店挑选吧~</p>`
          : `
            <p class="modal-tip">未摆完的家具可直接单击摆进房间，或进装修模式自由拖拽！</p>
            <div class="card-list">
              ${list.map((it) => `
                <div class="card-item">
                  <div class="card-left">
                    <div class="card-title">${it.icon} ${it.name} <span class="owned-tag">共 ${it.owned} 件</span></div>
                    <div class="card-sub">已摆入房间 ${it.placed} 件 · 背包剩余 ${it.available} 件</div>
                  </div>
                  ${it.available > 0
                    ? `<button class="mini-btn primary" data-bag-place="${it.kind}">摆出 1 件</button>`
                    : `<button class="mini-btn" data-bag-decor="1">🛠️ 装修</button>`}
                </div>
              `).join('')}
            </div>
          `);
      } else if (tab === 'food') {
        const snacks = C.FEED_SNACKS || [];
        content = `
          <p class="modal-tip">🍖 这里存放你在商店购买的猫咪零食与试吃品！点击「去喂食」可自由勾选单只/多只/全屋小猫投喂~</p>
          <div class="card-list">
            ${snacks.map((s) => {
              const cnt = (game.inventory && game.inventory[s.invKey]) || 0;
              return `
                <div class="card-item">
                  <div class="card-left">
                    <div class="card-title">${s.icon} ${s.name} <span class="owned-tag">× ${cnt} 份</span></div>
                    <div class="card-sub">${s.desc}</div>
                  </div>
                  <button class="mini-btn ${cnt > 0 ? 'primary' : ''}" data-bag-gofeed="1" ${cnt <= 0 ? 'disabled' : ''}>去喂食</button>
                </div>
              `;
            }).join('')}
          </div>
          <div style="margin-top:8px;display:flex;justify-content:flex-end">
            <button id="btnBagGoShopFood" class="mini-btn">🛍️ 去商店买零食</button>
          </div>
        `;
      } else if (tab === 'toy') {
        const catnipCnt = game.inventory.catnip || 0;
        const ballCnt = game.inventory.catnipBall || 0;
        const mouseOn = Boolean(game.rcMouse && game.rcMouse.active);
        content = `
          <div class="card-list">
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🎣 羽毛逗猫棒</div>
                <div class="card-sub">常备互动玩具，随时可逗全屋猫猫跳跃扑抓</div>
              </div>
              <button id="bagUseWand" class="mini-btn primary">去逗猫</button>
            </div>
            ${game.furniture.rcMouse ? `
              <div class="card-item">
                <div class="card-left">
                  <div class="card-title">🐭 极速电动小老鼠</div>
                  <div class="card-sub">${mouseOn ? `正在全屋乱窜（剩 ${Math.ceil(game.rcMouse.battery || 0)}s）` : '满电待命，放出后高速高跳钻洞！'}</div>
                </div>
                <button id="bagToggleMouse" class="mini-btn ${mouseOn ? 'danger' : 'primary'}">${mouseOn ? '收回老鼠' : '放出乱跑'}</button>
              </div>
            ` : ''}
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🌿 梦幻猫薄荷 <span class="owned-tag">× ${catnipCnt} 包</span></div>
                <div class="card-sub">使用后全屋猫吸嗨瞳孔放大、打滚露肚皮 12 秒！</div>
              </div>
              <button class="mini-btn ${catnipCnt > 0 ? 'gold-btn' : ''}" data-bag-use="catnip" ${catnipCnt <= 0 ? 'disabled' : ''}>使用 1 包</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🍡 木天蓼磨牙棒 <span class="owned-tag">× ${ballCnt} 个</span></div>
                <div class="card-sub">使用后全屋猫心情 +18、精力 +15 并开心舔毛！</div>
              </div>
              <button class="mini-btn ${ballCnt > 0 ? 'primary' : ''}" data-bag-use="catnipBall" ${ballCnt <= 0 ? 'disabled' : ''}>使用 1 个</button>
            </div>
          </div>
          <div style="margin-top:8px;display:flex;justify-content:flex-end">
            <button id="btnBagGoShopToy" class="mini-btn">🛍️ 去商店逛玩具</button>
          </div>
        `;
      } else if (tab === 'medicine') {
        const gelCnt = game.inventory.hairballGel || 0;
        const medCnt = game.inventory.catMeds || 0;
        content = `
          <div class="card-list">
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🌿 草本化毛膏 <span class="owned-tag">× ${gelCnt} 支</span></div>
                <div class="card-sub">治愈误食毛球引起的毛球症，日常使用也可预防并加好感</div>
              </div>
              <button class="mini-btn ${gelCnt > 0 ? 'primary' : ''}" data-bag-use="hairballGel" ${gelCnt <= 0 ? 'disabled' : ''}>使用 1 支</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">💊 猫咪常备药 <span class="owned-tag">× ${medCnt} 盒</span></div>
                <div class="card-sub">治愈受凉感冒与吃虫子闹肚子，全屋补充元气</div>
              </div>
              <button class="mini-btn ${medCnt > 0 ? 'primary' : ''}" data-bag-use="catMeds" ${medCnt <= 0 ? 'disabled' : ''}>使用 1 盒</button>
            </div>
          </div>
          <div style="margin-top:8px;display:flex;justify-content:flex-end">
            <button id="btnBagGoShopMed" class="mini-btn">🛍️ 去商店买药品</button>
          </div>
        `;
      } else if (tab === 'daily') {
        const ballCnt = game.inventory.catnipBall || 0;
        const wipesCnt = game.inventory.petWipes || 0;
        const fdCnt = game.inventory.freezeDried || 0;
        const bags = game.inventory.litterBags || 0;
        const litPct = Math.round(Number.isFinite(game.litter) ? game.litter : 100);
        const trimLeftMin = Math.ceil((game.clawTrimTimer || 0) / 60);
        const mopOn = Boolean(game.mopMode);
        content = `
          <div class="card-list">
            ${game.furniture.wetDryVac ? `
              <div class="card-item">
                <div class="card-left">
                  <div class="card-title">🧼 无线洗脱一体机 ${mopOn ? '<span class="owned-tag">使用中</span>' : ''}</div>
                  <div class="card-sub">手持拖拽拖洗全屋浮毛与脏污，可伸进沙发底、床底与桌底清理！</div>
                </div>
                <button id="btnBagToggleMop" class="mini-btn ${mopOn ? 'danger' : 'primary'}">${mopOn ? '收起机器' : '拿起拖地'}</button>
              </div>
            ` : ''}
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🍡 木天蓼磨牙棒 <span class="owned-tag">× ${ballCnt} 根</span></div>
                <div class="card-sub">使用后全屋猫啃咬洁齿，心情 +18、精力 +15 并开心舔毛</div>
              </div>
              <button class="mini-btn ${ballCnt > 0 ? 'primary' : ''}" data-bag-use="catnipBall" ${ballCnt <= 0 ? 'disabled' : ''}>使用 1 根</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🧻 宠物洁毛湿巾 <span class="owned-tag">× ${wipesCnt} 包</span></div>
                <div class="card-sub">给猫猫擦净浮毛、一键清光地板毛团，全屋新风 +15、心情 +12</div>
              </div>
              <button class="mini-btn ${wipesCnt > 0 ? 'primary' : ''}" data-bag-use="petWipes" ${wipesCnt <= 0 ? 'disabled' : ''}>使用 1 包</button>
            </div>
            ${game.furniture.nailClipper ? `
              <div class="card-item">
                <div class="card-left">
                  <div class="card-title">✂️ 宠物安全指甲剪 ${trimLeftMin > 0 ? `<span class="owned-tag">护家具剩 ${trimLeftMin}分</span>` : ''}</div>
                  <div class="card-sub">永久日用工具！修剪猫爪后 10 分钟内大幅减少抓坏沙发、爬架与纱窗</div>
                </div>
                <button id="btnBagTrimClaws" class="mini-btn primary">${trimLeftMin > 0 ? '重新修剪' : '剪指甲'}</button>
              </div>
            ` : ''}
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🪨 除臭豆腐猫砂 <span class="owned-tag">× ${bags} 袋</span></div>
                <div class="card-sub">当前盆内余砂 ${litPct}% · 倒 1 袋瞬间补满 100%</div>
              </div>
              <button id="btnBagPourLitter" class="mini-btn ${bags > 0 && litPct < 98 ? 'primary' : ''}" ${bags <= 0 ? 'disabled' : ''}>倒 1 袋</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🍗 冻干双拼肉粒 <span class="owned-tag">× ${fdCnt} 袋</span></div>
                <div class="card-sub">可整袋倒满猫碗 + 全屋心情 +15，也可在「🥣 喂食」单猫投喂</div>
              </div>
              <button class="mini-btn ${fdCnt > 0 ? 'primary' : ''}" data-bag-use="freezeDried" ${fdCnt <= 0 ? 'disabled' : ''}>倒满猫碗</button>
            </div>
            ${game.furniture.petBrush ? `
              <div class="card-item">
                <div class="card-left">
                  <div class="card-title">✨ 软齿去毛梳</div>
                  <div class="card-sub">永久生效！日常梳毛与清浮毛猫币收益翻倍</div>
                </div>
                <span class="owned-tag">✓ 生效中</span>
              </div>
            ` : ''}
            ${game.furniture.sphynxSweater ? `
              <div class="card-item">
                <div class="card-left">
                  <div class="card-title">🧥 无毛猫暖绒毛衣</div>
                  <div class="card-sub">永久生效！无毛猫天冷自动穿着保暖</div>
                </div>
                <span class="owned-tag">✓ 生效中</span>
              </div>
            ` : ''}
          </div>
          <div style="margin-top:8px;display:flex;justify-content:flex-end">
            <button id="btnBagGoShopDaily" class="mini-btn">🛍️ 去商店买日用</button>
          </div>
        `;
      } else if (tab === 'prop') {
        const fmtCd = (sec) => {
          const s = Math.ceil(sec || 0);
          if (s <= 0) return '';
          const m = Math.floor(s / 60);
          const r = String(s % 60).padStart(2, '0');
          return `<span class="owned-tag" style="background:rgba(82,183,136,0.28);color:#72efdd">生效中 ${m}:${r}</span>`;
        };
        const buffs = game.buffs || {};
        const cards = game.inventory.renameCards || 0;
        const slotCards = game.inventory.catSlotCards || 0;
        const afCnt = game.inventory.airFreshener || 0;
        const bugCnt = game.inventory.bugSpray || 0;
        const scrCnt = game.inventory.scratchShield || 0;
        const pheroCnt = game.inventory.peacePheromone || 0;
        const odorCnt = game.inventory.odorCapsule || 0;
        const warmCnt = game.inventory.warmPatch || 0;
        const coolCnt = game.inventory.coolMist || 0;
        const rollCnt = game.inventory.furRoller || 0;
        const filmCnt = game.inventory.photoFilm || 0;
        const cubeCnt = game.inventory.tasteReset || 0;
        const bellCnt = game.inventory.luckyBell || 0;
        const rollerLeft = (game.furRoller && game.furRoller.active) ? (game.furRoller.timer || 0) : 0;
        const vacDockOk = Boolean(game.getDockForRobot && game.getDockForRobot(game.robotVac));
        const vacMode = (game.robotVac && game.robotVac.mode) || 'docked';
        const vacBat = Math.round((game.robotVac && Number.isFinite(game.robotVac.battery)) ? game.robotVac.battery : 100);
        const vacOn = vacMode === 'cleaning';
        const vacTag = !vacDockOk ? '🔌 需先摆充电座' : (vacMode === 'stuck' ? '🆘 回充被挡' : (vacMode === 'cleaning' ? `清扫中 ${vacBat}%` : (vacMode === 'returning' ? `回充中 ${vacBat}%` : (vacMode === 'charging' ? `🔌 充电 ${vacBat}%` : `🔋 待机 ${vacBat}%`))));
        const vacBtnTxt = !vacDockOk ? '去摆底座' : (vacMode === 'stuck' ? '抱回底座' : (vacOn ? '召回充电' : '派出清扫'));
        const vacRider = (game.robotVac && game.robotVac.riderCatId)
          ? game.cats.find((c) => c.id === game.robotVac.riderCatId)
          : null;
        content = `
          <div class="card-list">
            ${game.furniture.robotVac ? `
              <div class="card-item" style="border:1px solid rgba(114,239,221,0.45)">
                <div class="card-left">
                  <div class="card-title">🤖 智能扫地机器人 <span class="owned-tag">${vacTag}</span></div>
                  <div class="card-sub">${!vacDockOk ? '请先在「🛠️ 装修」将配套充电座摆放在空旷地面上才能开机！' : (vacMode === 'stuck' ? '🆘 回充被家具挡住啦，点右侧一键抱回充电座！' : (vacRider ? `🐱 ${vacRider.name} 正稳稳骑在扫地机上巡逻兜风！` : '一对一专属充电座：满电按需出动，低电或扫净自动回充~'))}</div>
                </div>
                <button id="btnBagToggleRobotVac" class="mini-btn ${vacMode === 'stuck' || !vacDockOk ? 'gold-btn' : (vacOn ? 'danger' : 'primary')}">${vacBtnTxt}</button>
              </div>
            ` : ''}
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🌿 森林空气清新剂 <span class="owned-tag">× ${afCnt} 瓶</span> ${fmtCd(buffs.airFresh)}</div>
                <div class="card-sub">瞬间恢复新风 100%，且 5 分钟内关窗绝不掉新风！</div>
              </div>
              <button class="mini-btn ${afCnt > 0 ? 'primary' : ''}" data-bag-use="airFreshener" ${afCnt <= 0 ? 'disabled' : ''}>使用 1 瓶</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🛡️ 宠物安全驱虫喷雾 <span class="owned-tag">× ${bugCnt} 瓶</span> ${fmtCd(buffs.bugShield)}</div>
                <div class="card-sub">立刻清光屋内所有飞虫爬虫，8 分钟内 100% 绝不进虫/生虫！</div>
              </div>
              <button class="mini-btn ${bugCnt > 0 ? 'primary' : ''}" data-bag-use="bugSpray" ${bugCnt <= 0 ? 'disabled' : ''}>使用 1 瓶</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">✨ 家具防抓保护喷雾 <span class="owned-tag">× ${scrCnt} 瓶</span> ${fmtCd(buffs.furnShield)}</div>
                <div class="card-sub">8 分钟内沙发、猫爬架、窗帘与普通纱窗被磨爪零损耗！</div>
              </div>
              <button class="mini-btn ${scrCnt > 0 ? 'primary' : ''}" data-bag-use="scratchShield" ${scrCnt <= 0 ? 'disabled' : ''}>使用 1 瓶</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">💜 费洛蒙情绪安抚器 <span class="owned-tag">× ${pheroCnt} 个</span> ${fmtCd(buffs.pheromone)}</div>
                <div class="card-sub">瞬间劝和打架并缓解应激，6 分钟内零打架、贴贴率翻倍！</div>
              </div>
              <button class="mini-btn ${pheroCnt > 0 ? 'primary' : ''}" data-bag-use="peacePheromone" ${pheroCnt <= 0 ? 'disabled' : ''}>使用 1 个</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🫧 静音除臭净化胶囊 <span class="owned-tag">× ${odorCnt} 颗</span> ${fmtCd(buffs.odorShield)}</div>
                <div class="card-sub">消除猫砂盆臭味粒子，6 分钟内未及时铲屎也不扣猫猫心情！</div>
              </div>
              <button class="mini-btn ${odorCnt > 0 ? 'primary' : ''}" data-bag-use="odorCapsule" ${odorCnt <= 0 ? 'disabled' : ''}>使用 1 颗</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🌡️ 恒温宠物暖暖贴 <span class="owned-tag">× ${warmCnt} 贴</span> ${fmtCd(buffs.warmShield)}</div>
                <div class="card-sub">冬季应急保温！5 分钟内全屋猫不怕冷、不打喷嚏、绝不冻感冒</div>
              </div>
              <button class="mini-btn ${warmCnt > 0 ? 'primary' : ''}" data-bag-use="warmPatch" ${warmCnt <= 0 ? 'disabled' : ''}>使用 1 贴</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🧊 冰丝凉感降温喷雾 <span class="owned-tag">× ${coolCnt} 瓶</span> ${fmtCd(buffs.coolShield)}</div>
                <div class="card-sub">酷暑应急解暑！5 分钟内全屋猫清凉不嫌热，瞬间全屋心情 +12</div>
              </div>
              <button class="mini-btn ${coolCnt > 0 ? 'primary' : ''}" data-bag-use="coolMist" ${coolCnt <= 0 ? 'disabled' : ''}>使用 1 瓶</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🧲 自动滚毛吸尘球 <span class="owned-tag">× ${rollCnt} 个</span> ${fmtCd(rollerLeft)}</div>
                <div class="card-sub">放出后在全屋地板自动翻滚 60 秒，帮你粘净沿途浮毛和脏污！</div>
              </div>
              <button class="mini-btn ${rollCnt > 0 ? 'primary' : ''}" data-bag-use="furRoller" ${rollCnt <= 0 ? 'disabled' : ''}>放出 1 个</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">📸 萌宠抓拍相机胶卷 <span class="owned-tag">× ${filmCnt} 卷</span></div>
                <div class="card-sub">咔嚓闪光抓拍全屋合影大片！全屋好感 +10、心情 +15 并获打赏猫币</div>
              </div>
              <button class="mini-btn ${filmCnt > 0 ? 'gold-btn' : ''}" data-bag-use="photoFilm" ${filmCnt <= 0 ? 'disabled' : ''}>咔嚓抓拍</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🔮 性格口味魔法魔方 <span class="owned-tag">× ${cubeCnt} 个</span></div>
                <div class="card-sub">任选一只猫重置虾/牛/羊奶挑食口味，或温和切换社恐/社牛(I↔E)性格</div>
              </div>
              <button id="btnBagMagicCube" class="mini-btn ${cubeCnt > 0 ? 'gold-btn' : ''}" ${cubeCnt <= 0 ? 'disabled' : ''}>选猫施法</button>
            </div>
            ${(game.inventory && game.inventory.cnyRedPacket > 0) ? `
              <div class="card-item" style="border-color:#ff5e7e">
                <div class="card-left">
                  <div class="card-title">🧧 压岁金鱼红包 <span class="owned-tag">× ${game.inventory.cnyRedPacket} 个</span></div>
                  <div class="card-sub">春节限时！给全屋猫猫发压岁惊喜，提升全员心情并随机回礼 💰38~68 猫币！</div>
                </div>
                <button class="mini-btn gold-btn" data-bag-use="cnyRedPacket">发红包</button>
              </div>
            ` : ''}
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🔔 招财幸运挂铃 <span class="owned-tag">× ${bellCnt} 个</span> ${fmtCd(buffs.coinBoost)}</div>
                <div class="card-sub">5 分钟内打工、铲屎、梳毛、洗地与撸猫猫币收益全部 2× 翻倍！</div>
              </div>
              <button class="mini-btn ${bellCnt > 0 ? 'gold-btn' : ''}" data-bag-use="luckyBell" ${bellCnt <= 0 ? 'disabled' : ''}>使用 1 个</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🪪 猫窝扩容许可 <span class="owned-tag">× ${slotCards} 张</span></div>
                <div class="card-sub">当前上限 ${game.getMaxCats()} 只 · 使用 1 张永久 +2 猫位</div>
              </div>
              <button class="mini-btn ${slotCards > 0 ? 'primary' : ''}" data-bag-use="catSlotCards" ${slotCards <= 0 ? 'disabled' : ''}>使用扩容</button>
            </div>
            <div class="card-item">
              <div class="card-left">
                <div class="card-title">🏷️ 猫咪改名卡 <span class="owned-tag">× ${cards} 张</span></div>
                <div class="card-sub">任选家中一只猫咪重新修改大名与小名</div>
              </div>
              <button id="btnBagRenameCard" class="mini-btn ${cards > 0 ? 'gold-btn' : ''}" ${cards <= 0 ? 'disabled' : ''}>使用改名</button>
            </div>
          </div>
          <div style="margin-top:8px;display:flex;justify-content:flex-end">
            <button id="btnBagGoShopProp" class="mini-btn">🛍️ 去商店买道具</button>
          </div>
        `;
      } else if (tab === 'outfit') {
        const allOutfits = Object.values(C.CAT_OUTFITS || {});
        const ownedList = allOutfits.filter((o) => game.getOutfitOwnedCount(o.id) > 0);
        content = ownedList.length === 0
          ? `<p class="modal-tip">背包衣橱空空如也~ 去商店「🧣 套装」挑选漂亮衣服吧！</p><div style="display:flex;justify-content:flex-end"><button id="btnBagGoShopOutfit" class="mini-btn primary">🛍️ 去逛套装</button></div>`
          : `
            <p class="modal-tip">衣服按实际购买件数计算！点左侧「👗 换装」即可给所有猫猫搭配穿戴。</p>
            <div class="card-list">
              ${ownedList.map((o) => {
                const owned = game.getOutfitOwnedCount(o.id);
                const wearers = game.getOutfitWearers(o.id);
                const rem = Math.max(0, owned - wearers.length);
                const wearLine = wearers.length > 0
                  ? `正由 ${wearers.map((c) => c.name).join('、')} 穿着`
                  : '当前无人穿着，随时可去「👗 换装」给主子穿';
                return `
                  <div class="card-item" style="flex-direction:column;align-items:stretch;gap:6px">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                      <div class="card-title">${o.icon} ${o.name} <span class="owned-tag">共 ${owned} 件 · 剩 ${rem}</span></div>
                      <button class="mini-btn primary" data-bag-go-wardrobe="1">👗 去换装</button>
                    </div>
                    <div class="card-sub">${wearLine}</div>
                    ${wearers.length > 0 ? `
                      <div class="outfit-chip-row">
                        ${wearers.map((c) => `<button class="outfit-chip" data-bag-unequip="${c.id}">✨ 帮 ${c.name} 脱下</button>`).join('')}
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
            <div style="margin-top:8px;display:flex;justify-content:flex-end">
              <button id="btnBagGoShopOutfit" class="mini-btn gold-btn">🛍️ 去商店多买几件</button>
            </div>
          `;
      }

      const tabs = `
        <div class="shop-tab-bar bag-tabs" style="margin-bottom:8px">
          <button class="tab-btn ${tab === 'furniture' ? 'active' : ''}" data-bag-tab="furniture">🏠 家具</button>
          <button class="tab-btn ${tab === 'food' ? 'active' : ''}" data-bag-tab="food">🍖 零食</button>
          <button class="tab-btn ${tab === 'toy' ? 'active' : ''}" data-bag-tab="toy">🧸 玩具</button>
          <button class="tab-btn ${tab === 'medicine' ? 'active' : ''}" data-bag-tab="medicine">💊 药品</button>
          <button class="tab-btn ${tab === 'daily' ? 'active' : ''}" data-bag-tab="daily">🧴 日用</button>
          <button class="tab-btn ${tab === 'prop' ? 'active' : ''}" data-bag-tab="prop">🎒 道具</button>
          <button class="tab-btn ${tab === 'outfit' ? 'active' : ''}" data-bag-tab="outfit">🧣 套装</button>
        </div>
      `;

      openModal('🎒 我的像素背包', tabs + content, { fixedHeight: true });

      modalBody.querySelectorAll('[data-bag-tab]').forEach((b) => {
        b.onclick = () => openBagModal(b.dataset.bagTab);
      });
      modalBody.querySelectorAll('[data-bag-place]').forEach((b) => {
        b.onclick = () => {
          if (game.placeFurnitureFromInventory && game.placeFurnitureFromInventory(b.dataset.bagPlace)) {
            openBagModal('furniture');
          }
        };
      });
      modalBody.querySelectorAll('[data-bag-decor]').forEach((b) => {
        b.onclick = () => { closeModal(); game.toggleEditMode(true); };
      });
      modalBody.querySelectorAll('[data-bag-curtain]').forEach((b) => {
        b.onclick = () => { game.equipCurtain(b.dataset.bagCurtain); openBagModal('furniture'); };
      });
      modalBody.querySelectorAll('[data-bag-screen]').forEach((b) => {
        b.onclick = () => { game.equipWindowScreen(b.dataset.bagScreen); openBagModal('furniture'); };
      });
      modalBody.querySelectorAll('[data-bag-slide]').forEach((b) => {
        b.onclick = () => { game.setScreenSlideRatio(parseFloat(b.dataset.bagSlide), false); openBagModal('furniture'); };
      });
      const bCurt = document.getElementById('btnBagToggleCurtain');
      if (bCurt) bCurt.onclick = () => { game.toggleCurtain(); openBagModal('furniture'); };
      const bWin = document.getElementById('btnBagToggleWindow');
      if (bWin) bWin.onclick = () => { game.toggleWindow(); openBagModal('furniture'); };
      modalBody.querySelectorAll('[data-bag-use]').forEach((b) => {
        b.onclick = () => {
          const k = b.dataset.bagUse;
          if (game.useInventoryItem(k)) {
            if (k === 'catnip' || k === 'catnipBall' || k === 'furRoller' || k === 'photoFilm') closeModal();
            else openBagModal(tab);
          }
        };
      });
      modalBody.querySelectorAll('[data-bag-go-wardrobe]').forEach((b) => {
        b.onclick = () => openWardrobeModal();
      });
      modalBody.querySelectorAll('[data-bag-unequip]').forEach((b) => {
        b.onclick = () => {
          game.equipOutfit(b.dataset.bagUnequip, null);
          openBagModal('outfit');
        };
      });
      const bWand = document.getElementById('bagUseWand');
      if (bWand) bWand.onclick = () => { closeModal(); game.toggleWandMode(true); };
      const bMouse = document.getElementById('bagToggleMouse');
      if (bMouse) bMouse.onclick = () => { game.toggleRcMouse(); closeModal(); };
      const bPour = document.getElementById('btnBagPourLitter');
      if (bPour) bPour.onclick = () => { if (game.pourLitter()) openBagModal('daily'); };
      const bTrim = document.getElementById('btnBagTrimClaws');
      if (bTrim) bTrim.onclick = () => { if (game.trimAllCatClaws()) openBagModal('daily'); };
      const bMop = document.getElementById('btnBagToggleMop');
      if (bMop) bMop.onclick = () => { game.toggleMopMode(); closeModal(); };
      const bRob = document.getElementById('btnBagToggleRobotVac');
      if (bRob) bRob.onclick = () => {
        if (game.getDockForRobot && !game.getDockForRobot(game.robotVac)) {
          closeModal();
          game.toggleEditMode(true);
          return;
        }
        game.toggleRobotVac();
        openBagModal('prop');
      };
      modalBody.querySelectorAll('[data-bag-gofeed]').forEach((b) => {
        b.onclick = () => openFeedModal([]);
      });
      const bRen = document.getElementById('btnBagRenameCard');
      if (bRen) bRen.onclick = () => openRenameCardPickerModal();
      const bCube = document.getElementById('btnBagMagicCube');
      if (bCube) bCube.onclick = () => openMagicCubePickerModal();
      const bShopFood = document.getElementById('btnBagGoShopFood');
      if (bShopFood) bShopFood.onclick = () => openShopModal('food');
      const bShopToy = document.getElementById('btnBagGoShopToy');
      if (bShopToy) bShopToy.onclick = () => openShopModal('toy');
      const bShopMed = document.getElementById('btnBagGoShopMed');
      if (bShopMed) bShopMed.onclick = () => openShopModal('medicine');
      const bShopDaily = document.getElementById('btnBagGoShopDaily');
      if (bShopDaily) bShopDaily.onclick = () => openShopModal('daily');
      const bShopProp = document.getElementById('btnBagGoShopProp');
      if (bShopProp) bShopProp.onclick = () => openShopModal('prop');
      const bShopOut = document.getElementById('btnBagGoShopOutfit');
      if (bShopOut) bShopOut.onclick = () => openShopModal('outfit');
    }

    // ============ ✨ 梳毛与全屋清洁中心（梳毛不直接扫地 + 无线洗脱一体机手拖探底 + 扫地机器人自动清洁与骑乘！） ============
    function openCleanModal() {
      const furCnt = (game.furballs && game.furballs.length) || 0;
      const stainCnt = (game.floorStains && game.floorStains.length) || 0;
      const totalDirty = furCnt + stainCnt;
      const hasMop = Boolean(game.furniture && game.furniture.wetDryVac);
      const mopOn = Boolean(game.mopMode);
      const hasRobot = Boolean(game.furniture && game.furniture.robotVac);
      const robotMode = (game.robotVac && game.robotVac.mode) || 'docked';
      const robotBat = Math.round((game.robotVac && Number.isFinite(game.robotVac.battery)) ? game.robotVac.battery : 100);
      const robotOn = robotMode === 'cleaning';
      const robotTag = robotMode === 'cleaning' ? `清扫中 ${robotBat}%` : (robotMode === 'returning' ? `回充中 ${robotBat}%` : (robotMode === 'charging' ? `🔌 充电 ${robotBat}%` : `🔋 待机 ${robotBat}%`));
      const rider = (hasRobot && game.robotVac && game.robotVac.riderCatId)
        ? game.cats.find((c) => c.id === game.robotVac.riderCatId)
        : null;

      openModal('✨ 梳毛与全屋清洁', `
        <p class="modal-tip">当前地板：<strong>${furCnt}</strong> 团浮毛 · <strong>${stainCnt}</strong> 处脏污/积灰（梳毛专心撸顺猫毛，地板请用洗脱一体机或扫地机器人清理~）</p>
        <div class="card-list">
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">✨ 帮全屋猫猫梳毛</div>
              <div class="card-sub">全屋猫心情 +12、好感提升并延缓掉毛，不会直接一键清扫地板</div>
            </div>
            <button id="btnCleanBrushNow" class="mini-btn primary">立即梳毛</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🧼 无线洗脱一体机 ${mopOn ? '<span class="owned-tag">使用中</span>' : (totalDirty > 0 ? `<span class="owned-tag">待清 ${totalDirty}</span>` : '')}</div>
              <div class="card-sub">玩家手动拖拽洗地清洁毛团与脏污，滚刷还能探进沙发底、床底与桌底！</div>
            </div>
            ${hasMop
              ? `<button id="btnCleanToggleMop" class="mini-btn ${mopOn ? 'danger' : 'primary'}">${mopOn ? '收起机器' : '拿起拖地'}</button>`
              : `<button id="btnCleanBuyMop" class="mini-btn gold-btn">去商店买 (💰68)</button>`}
          </div>
          <div class="card-item" style="border:1px solid rgba(114,239,221,0.35)">
            <div class="card-left">
              <div class="card-title">🤖 智能扫地机器人 ${hasRobot ? `<span class="owned-tag">${robotTag}</span>` : '<span class="owned-tag">🐟 氪金神器</span>'}</div>
              <div class="card-sub">${rider ? `🐱 ${rider.name} 正坐在机器人上满屋兜风巡逻中！` : '带真实电量与充电底座：有脏污才自动出动，低电(≤15%)或扫净后自动回座充电！'}</div>
            </div>
            ${hasRobot
              ? `<button id="btnCleanToggleRobot" class="mini-btn ${robotOn ? 'danger' : 'primary'}">${robotOn ? '召回充电' : '派出清扫'}</button>`
              : `<button id="btnCleanBuyRobot" class="mini-btn gold-btn">去商店买 (🐟12)</button>`}
          </div>
        </div>
      `);

      document.getElementById('btnCleanBrushNow').onclick = () => {
        game.brushAndSweepFur();
        closeModal();
      };
      const bMop = document.getElementById('btnCleanToggleMop');
      if (bMop) bMop.onclick = () => { game.toggleMopMode(!mopOn); closeModal(); };
      const bBuyMop = document.getElementById('btnCleanBuyMop');
      if (bBuyMop) bBuyMop.onclick = () => openShopModal('daily');
      const bRob = document.getElementById('btnCleanToggleRobot');
      if (bRob) bRob.onclick = () => { game.toggleRobotVac(!robotOn); openCleanModal(); };
      const bBuyRob = document.getElementById('btnCleanBuyRobot');
      if (bBuyRob) bBuyRob.onclick = () => openShopModal('prop');
    }

    // ============ 逗猫玩具箱弹窗（选择羽毛逗猫棒 / 电动小老鼠，含电量与掏出按钮） ============
    function openPlayModal() {
      const wandOn = Boolean(game.wandMode);
      const hasMouse = Boolean(game.furniture.rcMouse);
      const mouseOn = Boolean(game.rcMouse && game.rcMouse.active);
      const mouseBat = Math.ceil((game.rcMouse && game.rcMouse.battery) || 0);
      const stuckWhere = game.rcMouse && game.rcMouse.stuckUnder;

      const mouseAction = hasMouse
        ? `<button id="btnPickMouse" class="mini-btn ${mouseOn ? 'danger' : 'primary'}">${mouseOn ? '提前收回' : '放出乱跑(40s)'}</button>`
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
        btnBuyMouseNow.onclick = () => openShopModal('toy');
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

    // ============ V0.7.0 清晰分栏双货币商店（药品与日用独立分栏，购买存入背包不直接消耗，套装页纯选购！） ============
    function openShopModal(tab = 'furniture', subCat = 'all', holidayOnly = false) {
      if (tab === 'item' || tab === 'med_daily') tab = 'daily';
      const activeHolidays = game.getActiveHolidays ? game.getActiveHolidays() : [];
      const activeHolMap = new Map(activeHolidays.map((h) => [h.id, h]));

      const buildItemMeta = (item) => {
        const isHouseMax = item.id === 'house_expand' && game.houseLevel >= (C.HOUSE_LEVELS.length - 1);
        const isCatCapMax = item.id === 'cat_slot_expand' && game.getMaxCats() >= (C.ABS_MAX_CATS || 30);
        const outfitOwnedCnt = item.outfitId && game.getOutfitOwnedCount ? game.getOutfitOwnedCount(item.outfitId) : 0;
        const outfitRemCnt = item.outfitId && game.getOutfitRemainingCount ? game.getOutfitRemainingCount(item.outfitId) : 0;
        const isCurtainOwned = Boolean(item.curtainId && Array.isArray(game.ownedCurtains) && game.ownedCurtains.includes(item.curtainId));
        const isScreenOwned = Boolean(item.screenId && Array.isArray(game.ownedScreens) && game.ownedScreens.includes(item.screenId));
        const owned =
          isHouseMax ||
          isCatCapMax ||
          isCurtainOwned ||
          isScreenOwned ||
          (!item.repeatable && !item.outfitId && item.furnitureKey && game.furniture[item.furnitureKey]) ||
          (item.specialBreedId && game.cats.some((c) => c.breedId === item.specialBreedId));
        const isGold = item.currency === 'goldfish';
        const actualPrice = item.id === 'house_expand' ? game.getHouseExpandPrice() : item.price;
        const nextLv = item.id === 'house_expand' && !isHouseMax ? C.HOUSE_LEVELS[game.houseLevel + 1] : null;
        const placedCount = item.placeKind && game.getFurnitureCount ? game.getFurnitureCount(item.placeKind) : 0;
        const alreadyUpgraded = Boolean(item.repeatable && item.furnitureKey && game.furniture[item.furnitureKey]);
        const priceLabel = item.id === 'house_expand' && nextLv
          ? `🐟 ${actualPrice} 升${nextLv.name.slice(0, 4)}`
          : item.outfitId && outfitOwnedCnt > 0
            ? (isGold ? `🐟 ${actualPrice} 再买 1 件` : `💰 ${actualPrice} 再买 1 件`)
            : alreadyUpgraded
              ? (isGold ? `🐟 ${actualPrice} 再摆 1 件` : `💰 ${actualPrice} 再摆 1 件`)
              : (isGold ? `🐟 ${actualPrice} 金鱼干` : `💰 ${actualPrice} 猫币`);
        const btnClass = isGold ? 'shop-buy-btn mini-btn gold-btn' : 'shop-buy-btn mini-btn primary';
        const badge = item.id === 'cat_slot_expand'
          ? `（上限 ${game.getMaxCats()}/${C.ABS_MAX_CATS || 30}）`
          : item.id === 'house_expand'
            ? `（Lv.${(game.houseLevel || 0) + 1}/3）`
            : item.outfitId && outfitOwnedCnt > 0
              ? `（共${outfitOwnedCnt}件·剩${outfitRemCnt}）`
              : (item.placeKind && placedCount > 0)
                ? `（已摆 ${placedCount}）`
                : '';
        const descText = item.id === 'house_expand'
          ? (isHouseMax
            ? '已扩建至最高级「全景三厅豪宅」：3扇观景窗 + 空中长猫道 + 全屋自由装修！'
            : `当前「${C.HOUSE_LEVELS[game.houseLevel].name}」→ 升级「${nextLv.name}」：${nextLv.desc}`)
          : item.desc;
        const ownedText = isHouseMax ? '✓ 已满级豪宅' : isCatCapMax ? '✓ 已达上限' : (isCurtainOwned || isScreenOwned) ? '✓ 已购(在背包)' : '✓ 已拥有';
        return { owned, isGold, priceLabel, btnClass, badge, descText, ownedText };
      };

      const renderCatalog = (cat) => {
        let items = C.SHOP_ITEMS.filter((i) => {
          // 🎉 V0.8.8 节日限时道具/家具/服装仅在对应节日前后 30 天内限时上架！
          if (i.holidayId && !(game.isHolidayActive && game.isHolidayActive(i.holidayId))) return false;
          if (holidayOnly) return Boolean(i.holidayId);
          return i.category === cat || (Array.isArray(i.extraCategories) && i.extraCategories.includes(cat));
        });
        if (!holidayOnly && cat === 'furniture' && subCat !== 'all') {
          items = items.filter((i) => i.subCat === subCat);
        }
        // 🏆 导演敲定方案：「顶部 1 张金色镇店精选 + 节日限时优先前置 + 先猫币后金鱼干」！
        const featured = !holidayOnly ? (items.find((i) => i.featured && i.category === cat) || null) : null;
        const rest = items.filter((i) => i !== featured);
        const holidayFirst = rest.filter((i) => Boolean(i.holidayId));
        const normalRest = rest.filter((i) => !i.holidayId);
        const coinsFirst = normalRest.filter((i) => i.currency !== 'goldfish');
        const goldAfter = normalRest.filter((i) => i.currency === 'goldfish');
        const ordered = [...holidayFirst, ...coinsFirst, ...goldAfter];

        let featuredHtml = '';
        if (featured) {
          const m = buildItemMeta(featured);
          featuredHtml = `
            <div class="shop-featured-card">
              <span class="featured-ribbon">👑 镇店精选</span>
              <canvas class="shop-thumb" width="32" height="32" data-icon="${featured.iconKey}" style="flex-shrink:0"></canvas>
              <div style="flex:1;min-width:0">
                <div class="shop-name" style="color:#ffe6a7">${featured.name}${m.badge}</div>
                <div class="shop-desc" style="margin:2px 0 6px">${m.descText}</div>
                ${
                  m.owned
                    ? `<span class="owned-tag">${m.ownedText}</span>`
                    : `<button class="${m.btnClass}" style="width:auto;padding:5px 12px" data-buy="${featured.id}">${m.priceLabel}</button>`
                }
              </div>
            </div>
          `;
        }

        const gridHtml = `<div class="shop-grid">` + ordered.map((item) => {
          const m = buildItemMeta(item);
          const hol = item.holidayId ? activeHolMap.get(item.holidayId) : null;
          const holTag = hol ? `<span class="holiday-pill-tag">${hol.icon}限时·剩${hol.daysRemaining}天</span>` : '';
          return `
            <div class="shop-card" ${hol ? 'style="border-color:#ffd166"' : ''}>
              <canvas class="shop-thumb" width="32" height="32" data-icon="${item.iconKey}"></canvas>
              <div class="shop-name">${item.name}${m.badge}${holTag}</div>
              <div class="shop-desc">${m.descText}</div>
              ${
                m.owned
                  ? `<span class="owned-tag" style="width:100%;text-align:center">${m.ownedText}</span>`
                  : `<button class="${m.btnClass}" data-buy="${item.id}">${m.priceLabel}</button>`
              }
            </div>
          `;
        }).join('') + `</div>`;

        return featuredHtml + gridHtml;
      };

      const furnSubcatBar = tab === 'furniture'
        ? `<div class="subcat-bar">${(C.FURNITURE_SUBCATS || []).map((sc) =>
            `<button class="subcat-pill ${subCat === sc.id ? 'active' : ''}" data-subcat="${sc.id}">${sc.label}</button>`
          ).join('')}</div>`
        : '';

      const repairTabHtml = (() => {
        const curCurtainInfo = (C.CURTAIN_STYLES && C.CURTAIN_STYLES[game.curtainStyle]) || { name: '客厅窗帘', icon: '🪟' };
        const rows = [
          { key: 'sofa',    icon: '🛋️', name: '客厅大沙发', dur: Math.round((game.durability && game.durability.sofa) ?? 100), cost: 15 },
          { key: 'tree',    icon: '🏰', name: '多层猫爬架', dur: Math.round((game.durability && game.durability.tree) ?? 100), cost: 15 },
          { key: 'bed',     icon: '🛏️', name: '珊瑚绒大床', dur: Math.round((game.durability && game.durability.bed) ?? 100), cost: 15 },
          { key: 'curtain', icon: curCurtainInfo.icon || '🪟', name: `客厅窗帘（${curCurtainInfo.name}）`, dur: Math.round((game.durability && typeof game.durability.curtain === 'number') ? game.durability.curtain : 100), cost: 15 },
        ];
        if (game.furniture && game.furniture.cactusScratcher) {
          rows.push({
            key: 'cactus',
            icon: '🌵',
            name: '仙人掌猫抓柱',
            dur: Math.round((game.durability && typeof game.durability.cactus === 'number') ? game.durability.cactus : 100),
            cost: 15,
          });
        }
        if (game.isNylonScreen && game.isNylonScreen()) {
          const sInfo = game.getScreenMeta ? game.getScreenMeta() : { name: '普通防蚊纱窗', icon: '🕸️' };
          rows.push({
            key: 'screen',
            icon: sInfo.icon || '🕸️',
            name: sInfo.name || '普通防蚊纱窗',
            dur: Math.round((game.durability && typeof game.durability.screen === 'number') ? game.durability.screen : 100),
            cost: 18,
          });
        }
        const repAll = game.getRepairAllSummary ? game.getRepairAllSummary() : { count: 0, totalCost: 0, items: [] };
        return `
          <p class="modal-tip">🔧 <strong>修补与翻新专线</strong>：猫猫磨爪会真实磨损沙发、大床、猫爬架、仙人掌猫抓柱、窗帘与普通纱窗！也可去「🎒 道具」买防抓喷雾保护家具~</p>
          <div class="card-list">
            <div class="card-item" style="border:1px solid rgba(255,209,102,0.55);background:rgba(255,209,102,0.08)">
              <div class="card-left">
                <div class="card-title">⚡ 一键全部修补</div>
                <div class="card-sub">${repAll.count > 0 ? `待翻新 ${repAll.count} 处：${repAll.items.map((x) => `${x.name}(${x.dur}%)`).join('、')}` : '全屋家具、窗帘与纱窗都完好如初，无需修补~'}</div>
              </div>
              <button id="btnRepairAllFurn" class="mini-btn ${repAll.count > 0 ? 'gold-btn' : ''}" ${repAll.count > 0 ? '' : 'disabled'}>${repAll.count > 0 ? `一键修补 💰${repAll.totalCost}` : '全部完好'}</button>
            </div>
            ${rows.map((r) => `
              <div class="card-item" style="flex-direction:column;align-items:stretch;gap:6px">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div class="card-title">${r.icon} ${r.name} · 耐久 ${r.dur}%</div>
                  ${r.dur < 98 ? `<button class="mini-btn primary" data-repair="${r.key}">🧵 翻新修补 💰${r.cost}</button>` : `<span class="owned-tag">✓ 完好如初</span>`}
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${r.dur}%;background:${r.dur < 55 ? '#e63946' : '#52b788'}"></div></div>
              </div>
            `).join('')}
          </div>
        `;
      })();

      const goldfishTabHtml = `
        <p class="modal-tip">🐟 <strong>金鱼干</strong>是猫窝的稀有货币，可买扩建蓝图、高颜值家具、华丽套装与隐藏彩蛋猫，看广告即可免费攒！</p>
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
        <div class="shop-tab-bar">
          <button class="tab-btn ${tab === 'furniture' ? 'active' : ''}" data-stab="furniture">🏠 家具</button>
          <button class="tab-btn ${tab === 'food' ? 'active' : ''}" data-stab="food">🍖 零食</button>
          <button class="tab-btn ${tab === 'toy' ? 'active' : ''}" data-stab="toy">🧸 玩具</button>
          <button class="tab-btn ${tab === 'medicine' ? 'active' : ''}" data-stab="medicine">💊 药品</button>
          <button class="tab-btn ${tab === 'daily' ? 'active' : ''}" data-stab="daily">🧴 日用</button>
          <button class="tab-btn ${tab === 'prop' ? 'active' : ''}" data-stab="prop">🎒 道具</button>
          <button class="tab-btn ${tab === 'outfit' ? 'active' : ''}" data-stab="outfit">🧣 套装</button>
          <button class="tab-btn ${tab === 'repair' ? 'active' : ''}" data-stab="repair">🔧 修补</button>
          <button class="tab-btn ${tab === 'special' ? 'active' : ''}" data-stab="special">🌟 隐藏猫</button>
          <button class="tab-btn ${tab === 'goldfish' ? 'active' : ''}" data-stab="goldfish">🐟 领金鱼</button>
        </div>
      `;

      const holidayBannerHtml = activeHolidays.length > 0 ? `
        <div class="holiday-banner">
          <div style="min-width:0">
            <div style="font-size:12px;font-weight:800;color:#ffe6a7">${activeHolidays.map((h) => `${h.icon} ${h.name}限时开启`).join(' · ')}</div>
            <div style="font-size:10.5px;color:#ffd8be;margin-top:2px">节日前后 1 个月限定家具/服装/道具已上架（剩 ${activeHolidays[0].daysRemaining} 天）</div>
          </div>
          <button id="btnShopHolidayOnly" class="mini-btn ${holidayOnly ? 'gold-btn' : 'primary'}" style="flex-shrink:0">${holidayOnly ? '返回常规分类' : '🎁 看节日限定'}</button>
        </div>
      ` : '';

      const bodyHtml =
        holidayOnly
          ? `${holidayBannerHtml}${renderCatalog(tab)}`
          : tab === 'goldfish'
            ? goldfishTabHtml
            : tab === 'repair'
              ? repairTabHtml
              : `${holidayBannerHtml}<p class="modal-tip">余额：💰 ${Math.floor(game.coins)} 猫币 · 🐟 ${Math.floor(game.goldFish)} 金鱼干 · 购买后均存入 🎒 背包使用</p>${furnSubcatBar}${renderCatalog(tab)}`;

      openModal('🛍️ 像素猫窝商店', tabs + bodyHtml, { fixedHeight: true });

      const btnHolOnly = document.getElementById('btnShopHolidayOnly');
      if (btnHolOnly) btnHolOnly.onclick = () => openShopModal(tab, subCat, !holidayOnly);

      modalBody.querySelectorAll('canvas[data-icon]').forEach((cv) => {
        PixelCat.PixelRenderer.drawShopIcon(cv, cv.dataset.icon);
      });

      modalBody.querySelectorAll('[data-stab]').forEach((b) => {
        b.onclick = () => openShopModal(b.dataset.stab, 'all');
      });
      modalBody.querySelectorAll('[data-subcat]').forEach((b) => {
        b.onclick = () => openShopModal('furniture', b.dataset.subcat);
      });
      modalBody.querySelectorAll('[data-buy]').forEach((b) => {
        b.onclick = () => {
          const res = game.buyShopItem(b.dataset.buy);
          if (res && res.specialAdopt && res.pending) {
            openMysteryRevealModal(res.pending);
          } else if (res) {
            openShopModal(tab, subCat);
          }
        };
      });
      const btnRepairAll = document.getElementById('btnRepairAllFurn');
      if (btnRepairAll) {
        btnRepairAll.onclick = () => {
          if (game.repairAllFurniture()) openShopModal('repair');
        };
      }
      modalBody.querySelectorAll('[data-repair]').forEach((b) => {
        b.onclick = () => {
          if (game.repairFurniture(b.dataset.repair)) openShopModal('repair');
        };
      });
      modalBody.querySelectorAll('[data-equip-cat]').forEach((b) => {
        b.onclick = () => {
          game.equipOutfit(b.dataset.equipCat, b.dataset.equipOid || null);
          openShopModal('outfit');
        };
      });
      const btnShopPourLitter = document.getElementById('btnShopPourLitter');
      if (btnShopPourLitter) {
        btnShopPourLitter.onclick = () => {
          if (game.pourLitter()) openShopModal('med_daily');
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
      document.getElementById('btnBackShop').onclick = () => openBagModal('prop');
    }

    // ============ 🍼 V0.8.5 新生小奶猫免费起名弹窗（生娃落地自动弹出，支持每只小猫自定义或随机骰子起名！） ============
    function openNewbornNamingModal(mom, babies) {
      const list = Array.isArray(babies) ? babies.filter(Boolean) : [];
      if (list.length === 0) return;
      const momName = (mom && mom.name) ? mom.name : '猫妈妈';
      const inheritLabel = (t) => (t === 'father' ? '全像爸爸' : (t === 'mother' ? '全像妈妈' : '双亲混色'));
      const cutePool = ['奶团', '糯米', '汤圆', '布丁', '泡芙', '麻薯', '糖豆', '芋圆', '可颂', '奶盖', '团子', '雪球', '豆包', '奶昔', '桃桃', '椰椰', '米糕', '小橘', '点点', '绵绵'];

      const rowsHtml = list.map((b, idx) => `
        <div class="card-item" style="flex-direction:column;align-items:stretch;gap:7px">
          <div style="display:flex;align-items:center;gap:8px">
            <canvas class="cat-avatar-canvas" width="32" height="32" data-baby-portrait="${b.id}"></canvas>
            <div style="flex:1;min-width:0">
              <div class="card-title">
                <span class="cat-dot" style="background:${b.palette.body};border-color:${b.palette.stripe}"></span>
                第 ${idx + 1} 只小奶猫
                <span class="gender-tag ${b.gender !== 'female' ? 'male' : 'female'}">${b.gender !== 'female' ? '♂' : '♀'}</span>
                ${b.oddEyes ? '<span class="preg-tag">👁️ 稀有异瞳</span>' : ''}
              </div>
              <div class="card-sub">${b.breed} · ${b.mbti} · 基因：${inheritLabel(b.inheritType)}</div>
            </div>
          </div>
          <div style="display:flex;gap:6px;align-items:center">
            <input class="name-input" data-baby-name-input="${b.id}" maxlength="8" value="${b.name}" placeholder="输入 1~8 字可爱名字" style="flex:1;margin:0" />
            <button class="mini-btn" data-baby-rand="${b.id}" type="button">🎲 随机</button>
          </div>
        </div>
      `).join('');

      openModal('🍼 喜迎新生小奶猫 · 免费起名', `
        <p class="modal-tip">🎉 恭喜！<strong>${momName}</strong> 平安生下了 <strong>${list.length}</strong> 只可爱小奶猫！快给小宝贝起个专属名字吧（如果不急，之后也能在「🐾 猫舍」免费改一次哦~）：</p>
        <div class="card-list">${rowsHtml}</div>
        <div class="reward-actions" style="margin-top:8px">
          <button id="btnConfirmBabyNames" class="mini-btn gold-btn">✨ 确认命名</button>
          <button id="btnSkipBabyNames" class="mini-btn">先用乳名，稍后再起</button>
        </div>
      `);

      modalBody.querySelectorAll('canvas[data-baby-portrait]').forEach((cv) => {
        const b = game.cats.find((x) => x.id === cv.dataset.babyPortrait);
        if (b) drawCatPortraitOnCanvas(cv, b);
      });
      modalBody.querySelectorAll('[data-baby-rand]').forEach((btn) => {
        btn.onclick = () => {
          const inp = modalBody.querySelector(`[data-baby-name-input="${btn.dataset.babyRand}"]`);
          if (!inp) return;
          const used = new Set(game.cats.map((c) => c.name));
          modalBody.querySelectorAll('[data-baby-name-input]').forEach((el) => used.add(el.value.trim()));
          const avail = cutePool.filter((n) => !used.has(n));
          const pickName = avail.length > 0 ? avail[Math.floor(Math.random() * avail.length)] : `小奶${Math.floor(Math.random() * 90 + 10)}`;
          inp.value = pickName;
          Audio.click();
        };
      });
      const btnOk = document.getElementById('btnConfirmBabyNames');
      if (btnOk) {
        btnOk.onclick = () => {
          const inputs = Array.from(modalBody.querySelectorAll('[data-baby-name-input]'));
          const seen = new Set();
          for (const inp of inputs) {
            const val = String(inp.value || '').trim().slice(0, 8);
            if (!val) {
              showToast('每只小猫的名字都不能为空哦~');
              inp.focus();
              return;
            }
            if (seen.has(val)) {
              showToast(`两只小猫不能重名「${val}」哦，各起一个专属名字吧！`);
              inp.focus();
              return;
            }
            seen.add(val);
          }
          for (const inp of inputs) {
            const cid = inp.dataset.babyNameInput;
            const res = game.renameBabyKitten(cid, inp.value);
            if (!res.ok) {
              showToast(res.reason || '命名失败');
              inp.focus();
              return;
            }
          }
          closeModal();
        };
      }
      const btnSkip = document.getElementById('btnSkipBabyNames');
      if (btnSkip) btnSkip.onclick = () => closeModal();
    }

    // ============ 🔮 道具「性格口味魔法魔方」选猫施法弹窗 ============
    function openMagicCubePickerModal(selectedId = null) {
      const cubes = (game.inventory && game.inventory.tasteReset) || 0;
      if (cubes < 1) {
        showToast('背包里还没有「🔮 性格口味魔法魔方」，去商店「🎒 道具」买一个吧！');
        return;
      }
      const activeId = selectedId || (game.cats[0] && game.cats[0].id);
      const activeCat = game.cats.find((c) => c.id === activeId) || game.cats[0];
      if (!activeCat) return;

      const tMap = { love: '超爱❤️', neutral: '一般😋', dislike: '挑食💢' };
      const ts = activeCat.tastes || {};
      const curMbti = String(activeCat.mbti || 'INFP');
      const flipMbti = (curMbti[0] === 'I' ? 'E' : 'I') + curMbti.slice(1);
      const pickBtns = game.cats.map((c) => `
        <button class="cat-pick-btn ${c.id === activeCat.id ? 'selected' : ''}" data-cubecat="${c.id}">
          <span class="cat-dot" style="background:${c.palette.body}; border-color:${c.palette.stripe}"></span>
          <span>${c.name} (${c.mbti})</span>
        </button>
      `).join('');

      openModal('🔮 性格口味魔法魔方', `
        <p class="modal-tip">当前持有魔方：<strong>${cubes}</strong> 个 · 选择目标猫咪（每次施法消耗 1 个）：</p>
        <div class="cat-pick-grid" style="margin-bottom:8px">${pickBtns}</div>
        <div class="card-list">
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🍽️ 重置挑食口味（${activeCat.name}）</div>
              <div class="card-sub">当前：虾 ${tMap[ts.shrimp] || '未知'} · 牛 ${tMap[ts.beef] || '未知'} · 奶 ${tMap[ts.milk] || '未知'} → 重新随机（75% 变超爱！）</div>
            </div>
            <button id="btnCubeTaste" class="mini-btn primary">重置口味</button>
          </div>
          <div class="card-item">
            <div class="card-left">
              <div class="card-title">🧠 性格温和微调（${curMbti} → ${flipMbti}）</div>
              <div class="card-sub">${curMbti[0] === 'I' ? '把偏社恐内向的 I 型猫温和调成更爱粘人互动的 E 型猫！' : '把超级精力社牛的 E 型猫温和调成文静优雅的 I 型猫！'}</div>
            </div>
            <button id="btnCubeMbti" class="mini-btn gold-btn">微调性格</button>
          </div>
        </div>
        <div style="margin-top:8px;display:flex;justify-content:flex-end">
          <button id="btnCubeBack" class="mini-btn">返回背包</button>
        </div>
      `);

      modalBody.querySelectorAll('[data-cubecat]').forEach((b) => {
        b.onclick = () => openMagicCubePickerModal(b.dataset.cubecat);
      });
      document.getElementById('btnCubeTaste').onclick = () => {
        const res = game.applyMagicCubeToCat(activeCat.id, 'taste');
        showToast(res.msg);
        if (res.ok) openBagModal('prop');
      };
      document.getElementById('btnCubeMbti').onclick = () => {
        const res = game.applyMagicCubeToCat(activeCat.id, 'mbti');
        showToast(res.msg);
        if (res.ok) openBagModal('prop');
      };
      document.getElementById('btnCubeBack').onclick = () => openBagModal('prop');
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

    /** 🖼️ 实时绘制单只猫咪清晰像素肖像（带当前真实品种/隐藏款/异瞳/老大皇冠/当前所穿服装！） */
    function drawCatPortraitOnCanvas(cv, cat) {
      if (!cv || !cat || !PixelCat.PixelRenderer) return;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#3a2b22';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#4c382c';
      ctx.fillRect(0, 24, cv.width, 8);
      const pr = new PixelCat.PixelRenderer(cv);
      pr.W = cv.width;
      pr.H = cv.height;
      const previewCat = Object.assign({}, cat, {
        x: 10,
        y: 18,
        z: 0,
        dir: 1,
        state: 'sit',
        squash: 0,
        bubble: null,
        sneezeAnim: 0,
        inSmartLitterId: null,
      });
      const dummyGame = {
        furniture: game.furniture || {},
        cats: [],
        timeOfDay: 'day',
        weatherCondition: 'sunny',
        selectedCatId: null,
        showZGuide: false,
        getIndoorTemp: () => (game.getIndoorTemp ? game.getIndoorTemp() : 24),
        getAlphaCatId: () => (game.getAlphaCatId ? game.getAlphaCatId() : null),
      };
      try {
        pr.drawCat(previewCat, dummyGame, 0.25);
      } catch (_) {}
    }

    // ============ 猫舍：头像网格列表 → 点开单猫详情与换装 + 繁育育幼 + 盲盒领养 + 总监测试 ============
    let selectedBreedMaleId = null;
    let selectedBreedFemaleId = null;

    function openCatsModal(tab = 'owned', selectedCatId = null) {
      game.syncOutfitInventory && game.syncOutfitInventory();
      const alphaId = game.getAlphaCatId();

      let ownedHtml = '';
      const detailCat = selectedCatId ? game.cats.find((c) => c.id === selectedCatId) : null;
      if (detailCat) {
        const c = detailCat;
        const st = C.STATE_LABELS[c.state] || c.state;
        const mi = c.mbtiInfo;
        const shownName = game.getDisplayName(c);
        const alphaBadge = alphaId === c.id ? `<span class="alpha-tag">👑 猫窝老大</span>` : '';
        const oddBadge = c.oddEyes ? `<span class="odd-eye-tag">👁️ 异瞳</span>` : '';
        const babyBadge = c.isBaby ? `<span class="baby-tag">🍼 小奶猫</span>` : '';
        const pregBadge = c.pregnant ? `<span class="preg-tag">🤰 待产(${Math.ceil(c.pregnant.timer || 0)}s)</span>` : '';
        const neuterBadge = c.neutered ? `<span class="neuter-tag">✂️ 已绝育${(c.coneTimer || 0) > 0 ? `(圈${Math.ceil(c.coneTimer)}s)` : ''}</span>` : '';
        const vacBadge = c.vaccinated ? `<span class="vet-pill-tag">💉 疫苗</span>` : '';
        const dewBadge = (c.dewormTimer || 0) > 0 ? `<span class="vet-pill-tag">🐛 驱虫</span>` : '';
        const vetBadge = c.state === 'at_vet'
          ? `<span class="sick-tag" style="background:#0077b6;color:#caf0f8">🏥 住院中(${Math.ceil(c.vetTimer || 0)}s)</span>`
          : '';
        const sickBadge = (c.sick && c.state !== 'at_vet')
          ? `<span class="sick-tag">${c.sick === 'hairball' ? '🤢 毛球症' : (c.sick === 'parasite' ? '🐛 寄生虫' : (c.sick === 'stomach' ? '🤢 闹肚子' : '🤧 感冒'))}</span>`
          : '';
        const vetActionBtn = (c.sick && c.state !== 'at_vet')
          ? `<div style="margin-top:8px;display:flex;justify-content:flex-end;gap:6px"><button class="mini-btn primary" data-vet="${c.id}">🏥 送去宠物医院住院 (💰30)</button></div>`
          : '';
        const isMale = c.gender !== 'female';
        const genderBadge = `<span class="gender-tag ${isMale ? 'male' : 'female'}">${isMale ? '♂' : '♀'}</span>`;
        const ageText = game.formatCatAge ? game.formatCatAge(c) : '2岁 (成年)';
        const weightVal = Number.isFinite(c.weight) ? c.weight.toFixed(1) : '4.2';
        const weightNote = (c.weight || 4) >= 6.2 ? `${weightVal}kg(微胖)` : `${weightVal}kg`;
        const temperament = game.isStubborn(c) ? '倔脾气(爱争老大)' : (c.submittedToId ? '已服从老大' : '温顺好说话');
        const originText = game.formatCatOrigin ? game.formatCatOrigin(c) : '📦 街角纸箱盲盒邂逅';
        const bdayText = game.formatCatBirthday ? game.formatCatBirthday(c) : '神秘日期';
        const isBdayToday = game.isCatBirthdayToday ? game.isCatBirthdayToday(c) : false;
        const bdayBadge = isBdayToday ? `<span class="preg-tag">🎉 今天过生日!</span>` : '';
        const recSec = Math.ceil(c.postMedicalTimer || 0);
        const recoveryLine = recSec > 0
          ? `<div class="cat-trait" style="color:#ffd166">💤 ${c.postMedicalReason === 'vaccine' ? '疫苗接种后正常免疫休养中' : '刚出院静养恢复中'}（余 ${recSec}s）：会比较嗜睡、暂时胃口偏淡，可用罐头/猫条/羊奶温柔诱食哦~</div>`
          : '';
        const freeNameBtn = c.freeNamePending
          ? `<div style="margin-top:6px;display:flex;justify-content:flex-end"><button class="mini-btn gold-btn" data-name-baby="${c.id}">✏️ 给新生小猫起名 (免费)</button></div>`
          : '';
        const lineageLine = `<div class="cat-trait" style="color:#ffb3c6">📜 来源：${originText}</div>
          <div class="cat-trait" style="color:#a8f0e4">🎂 生日：${bdayText} ${isBdayToday ? '（快去商店买🎂宠物肉泥蛋糕给它庆生吧！）' : '（商店可买🎂宠物肉泥蛋糕投喂~）'}</div>${recoveryLine}${freeNameBtn}`;
        const babyTrainHtml = c.isBaby ? `
          <div style="margin-top:6px;padding:7px 9px;border-radius:9px;background:#36231c;border:1px solid #6b4c3e;display:flex;flex-direction:column;gap:4px">
            <div style="font-size:11px;font-weight:800;color:#ffd166">🍼 小奶猫成长课堂（由猫妈妈亲自教学）</div>
            <div class="stat-row"><span>🪨 用砂盆</span><div class="bar"><i style="width:${Math.min(100, c.litterSkill || 0)}%;background:#72efdd"></i></div><span>${c.litterTrained ? '✅已学会' : `${c.litterSkill || 0}%`}</span></div>
            <div class="stat-row"><span>🎯 捕猎课</span><div class="bar"><i style="width:${Math.min(100, c.huntSkill || 0)}%;background:#ffd166"></i></div><span>${(c.huntSkill || 0) >= 100 ? '✅已毕业' : `${c.huntSkill || 0}%`}</span></div>
          </div>
        ` : '';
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

        const ownedOids = game.ownedOutfits || [];
        const outfitChipsHtml = ownedOids.length > 0
          ? `
            <div class="outfit-chip-row" style="margin-top:4px">
              <button class="outfit-chip ${!c.outfitId ? 'active' : ''}" data-cat-outfit="${c.id}" data-oid="">不穿</button>
              ${ownedOids.map((oid) => {
                const o = C.CAT_OUTFITS && C.CAT_OUTFITS[oid];
                if (!o) return '';
                const isSelf = c.outfitId === oid;
                const ownCnt = game.getOutfitOwnedCount ? game.getOutfitOwnedCount(oid) : 1;
                const remCnt = game.getOutfitRemainingCount ? game.getOutfitRemainingCount(oid, c.id) : 1;
                const exhausted = !isSelf && remCnt <= 0;
                const wearers = exhausted && game.getOutfitWearers ? game.getOutfitWearers(oid).map((x) => x.name).join('、') : '';
                const lbl = isSelf ? '穿着中' : (exhausted ? '已穿完' : `剩${remCnt}/${ownCnt}`);
                return `<button class="outfit-chip ${isSelf ? 'active' : ''} ${exhausted ? 'exhausted' : ''}" ${exhausted ? 'disabled' : ''} title="${exhausted ? `已由 ${wearers} 穿完，去商店再买一件吧` : `${o.name}（剩余 ${remCnt}/${ownCnt}）`}" data-cat-outfit="${c.id}" data-oid="${oid}">${o.icon}${o.name}(${lbl})</button>`;
              }).join('')}
            </div>
          `
          : `<div class="card-sub" style="margin-top:4px">衣橱里还没有衣服，去商店「🧣 套装」买一件吧~</div>`;

        ownedHtml = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px">
            <button id="btnBackCatGrid" class="mini-btn">← 返回猫咪列表</button>
            <button id="btnGoShopOutfits" class="mini-btn gold-btn">🛍️ 买更多衣服</button>
          </div>
          <div class="cat-card">
            <div class="cat-detail-head">
              <canvas class="cat-avatar-canvas" width="32" height="32" data-cat-portrait="${c.id}"></canvas>
              <div style="flex:1;min-width:0">
                <div class="cat-card-head" style="flex-wrap:wrap">
                  <span class="cat-name">${shownName}</span>
                  ${genderBadge}
                  ${alphaBadge}
                  ${oddBadge}
                  ${bdayBadge}
                  ${babyBadge}
                  ${pregBadge}
                  ${neuterBadge}
                  ${vacBadge}
                  ${dewBadge}
                  ${vetBadge}
                  ${sickBadge}
                </div>
                <div style="display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap">
                  <span class="mbti-badge" style="background:${mi.color}">${c.mbti}</span>
                  <span class="cat-state-tag" style="margin-left:0">${st}</span>
                </div>
              </div>
            </div>
            <div class="cat-quote">“${mi.quote}”</div>
            <div class="cat-perk">✨ ${mi.title} · ${mi.perk}</div>
            <div class="cat-trait">${c.breed} · 🎂 ${ageText} · ⚖️${weightNote} · ${temperament} · 好感 ♥${Math.round(c.affection)}</div>
            ${lineageLine}
            <div class="cat-trait" style="color:#ffd166">${tasteLine}</div>
            ${babyTrainHtml}
            <div class="stat-grid">
              <div class="stat-row"><span>饱食</span><div class="bar"><i style="width:${Math.round(c.hunger)}%;background:#f4a261"></i></div></div>
              <div class="stat-row"><span>精力</span><div class="bar"><i style="width:${Math.round(c.energy)}%;background:#72efdd"></i></div></div>
              <div class="stat-row"><span>心情</span><div class="bar"><i style="width:${Math.round(c.mood)}%;background:#ff8fab"></i></div></div>
              <div class="stat-row"><span>便意</span><div class="bar"><i style="width:${Math.round(c.bladder)}%;background:#c68b59"></i></div></div>
              <div class="stat-row"><span>洁净</span><div class="bar"><i style="width:${Math.max(0, 100 - Math.round(Number.isFinite(c.dirtiness) ? c.dirtiness : 0))}%;background:${(c.dirtiness || 0) >= 60 ? '#e07a5f' : '#90e0ef'}"></i></div></div>
              <div class="stat-row"><span>指甲</span><div class="bar"><i style="width:${Math.round(Number.isFinite(c.clawLength) ? c.clawLength : 25)}%;background:${(c.clawLength || 0) >= 75 ? '#ff5e7e' : '#ffd166'}"></i></div></div>
            </div>
            ${c.state !== 'at_vet' && c.state !== 'escaped' ? (() => {
              const cc = C.CARE || {};
              const uPet = Boolean(c.wantPetActive);
              const uTrim = (c.clawLength || 0) >= (cc.CLAW_LONG_THRESHOLD || 75);
              const uDry = (c.wetness || 0) >= (cc.WET_DRY_THRESHOLD || 35);
              const uBath = !uDry && (c.dirtiness || 0) >= (cc.DIRT_BATH_THRESHOLD || 60);
              return `
                <div style="margin-top:8px;display:grid;grid-template-columns:repeat(4,1fr);gap:6px">
                  <button class="mini-btn ${uPet ? 'gold-btn' : 'primary'}" style="padding:7px 4px" data-detail-care="${c.id}" data-detail-care-tab="pet">${uPet ? '💗' : '🖐️'} 撸猫</button>
                  <button class="mini-btn primary" style="padding:7px 4px" data-detail-care="${c.id}" data-detail-care-tab="strip">🍡 猫条</button>
                  <button class="mini-btn ${uTrim ? 'gold-btn' : ''}" style="padding:7px 4px" data-detail-care="${c.id}" data-detail-care-tab="nail">✂️ 指甲</button>
                  <button class="mini-btn ${(uDry || uBath) ? 'gold-btn' : ''}" style="padding:7px 4px" data-detail-care="${c.id}" data-detail-care-tab="bath">${uDry ? '💧 吹干' : '🛁 洗吹'}</button>
                </div>
              `;
            })() : ''}
            <div style="margin-top:8px;padding-top:8px;border-top:1px solid #593c30">
              <div style="font-size:11.5px;font-weight:800;color:#ffe6a7">🧣 换装衣橱（按实际购买件数分配）</div>
              ${outfitChipsHtml}
            </div>
            ${vetActionBtn}
          </div>
        `;
      } else {
        const escapedCats = game.cats.filter((c) => c.state === 'escaped');
        const escapeBanner = escapedCats.length > 0
          ? `<div class="card-list" style="margin-bottom:8px">${escapedCats.map((ec) => `
              <div class="card-item" style="border-color:#52b788">
                <div class="card-left">
                  <div class="card-title">🌿 ${ec.name} 溜去一楼绿化带冒险啦！</div>
                  <div class="card-sub">它平安躲在草丛里，快抱它回家并记得封窗哦~</div>
                </div>
                <button class="mini-btn primary" data-rescue-cat="${ec.id}">抱回家</button>
              </div>
            `).join('')}</div>`
          : '';
        ownedHtml = escapeBanner + `
          <div class="cat-avatar-grid">
            ${game.cats.map((c) => {
              const pill = c.pregnant ? '🤰' : (c.isBaby ? '🍼' : (c.neutered ? '✂️' : ''));
              return `
                <button class="cat-avatar-card" data-open-cat="${c.id}" title="${c.name}">
                  ${pill ? `<span class="cat-avatar-pill">${pill}</span>` : ''}
                  <canvas class="cat-avatar-canvas" width="32" height="32" data-cat-portrait="${c.id}"></canvas>
                  <div class="cat-avatar-name">${c.name}</div>
                </button>
              `;
            }).join('')}
          </div>
        `;
      }

      // ============ 💕 繁育与育幼分栏 ============
      const pregMoms = game.cats.filter((c) => c.pregnant);
      const babyKittens = game.cats.filter((c) => c.isBaby);
      const adultMales = game.cats.filter((c) => c.gender === 'male' && !game.isHiddenCat(c) && !c.isBaby);
      const adultFemales = game.cats.filter((c) => c.gender === 'female' && !game.isHiddenCat(c) && !c.isBaby);
      if (selectedBreedMaleId && !adultMales.some((c) => c.id === selectedBreedMaleId && game.getBreedEligibility(c, true).ok)) {
        selectedBreedMaleId = null;
      }
      if (selectedBreedFemaleId && !adultFemales.some((c) => c.id === selectedBreedFemaleId && game.getBreedEligibility(c, true).ok)) {
        selectedBreedFemaleId = null;
      }
      if (!selectedBreedMaleId) {
        const firstM = adultMales.find((c) => game.getBreedEligibility(c, true).ok);
        if (firstM) selectedBreedMaleId = firstM.id;
      }
      if (!selectedBreedFemaleId) {
        const firstF = adultFemales.find((c) => game.getBreedEligibility(c, true).ok);
        if (firstF) selectedBreedFemaleId = firstF.id;
      }
      const matchCost = (C.BREEDING && C.BREEDING.MATCH_COST) || 20;
      const pregCardsHtml = pregMoms.map((m) => `
        <div class="card-item" style="border-color:#ff8fab">
          <div class="card-left">
            <div class="card-title">🤰 ${m.name} 怀孕待产中</div>
            <div class="card-sub">伴侣：${m.pregnant.partnerName || '未知'} · 预计 <strong>${Math.ceil(m.pregnant.timer || 0)} 秒</strong> 后生下 <strong>${m.pregnant.litterSize || 1} 只</strong> 小奶猫！</div>
          </div>
          <span class="preg-tag">待产中</span>
        </div>
      `).join('');
      const babyCardsHtml = babyKittens.map((k) => `
        <div class="card-item" style="border-color:#ffb3c6;flex-direction:column;align-items:stretch;gap:5px">
          <div class="card-title">🍼 ${k.name} · 妈妈：${k.motherName || '猫妈'} ${k.vaccinated ? '<span class="vet-pill-tag">💉疫苗</span>' : '<span class="card-sub" style="color:#f4a261">娇弱未免疫</span>'}</div>
          <div class="card-sub">🪨 如厕：${k.litterTrained ? '✅ 已学会用盆' : `学习中 ${k.litterSkill || 0}% (可能拉盆外)`} · 🎯 捕猎：${(k.huntSkill || 0) >= 100 ? '✅ 已毕业' : `${k.huntSkill || 0}%`}</div>
        </div>
      `).join('');

      const malePickHtml = adultMales.map((c) => {
        const el = game.getBreedEligibility(c, true);
        const sel = selectedBreedMaleId === c.id && el.ok;
        return `<button class="cat-pick-btn ${sel ? 'selected' : ''}" ${!el.ok ? 'disabled style="opacity:0.45;cursor:not-allowed"' : ''} data-pick-male="${c.id}">
          <span class="cat-dot" style="background:${c.palette.body};border-color:${c.palette.stripe}"></span>
          <span style="text-align:left;line-height:1.2"><strong>${c.name}</strong><br><small style="font-weight:500;color:#cbb59d">${el.ok ? `♥${Math.round(c.affection)} 可牵线` : el.reason}</small></span>
        </button>`;
      }).join('');
      const femalePickHtml = adultFemales.map((c) => {
        const el = game.getBreedEligibility(c, true);
        const sel = selectedBreedFemaleId === c.id && el.ok;
        return `<button class="cat-pick-btn ${sel ? 'selected' : ''}" ${!el.ok ? 'disabled style="opacity:0.45;cursor:not-allowed"' : ''} data-pick-female="${c.id}">
          <span class="cat-dot" style="background:${c.palette.body};border-color:${c.palette.stripe}"></span>
          <span style="text-align:left;line-height:1.2"><strong>${c.name}</strong><br><small style="font-weight:500;color:#cbb59d">${el.ok ? `♥${Math.round(c.affection)} 可牵线` : el.reason}</small></span>
        </button>`;
      }).join('');

      const breedHtml = `
        <p class="modal-tip">成年未绝育普通公母猫高好感贴贴会自动孕育，或在这里<strong>手动牵线</strong>（隐藏款不参与）。小奶猫会继承双亲毛色/异瞳/MBTI，不想生娃可去「🏥 医院 → ✂️ 绝育」！当前容量：<strong>${game.cats.length}/${game.getMaxCats()}</strong></p>
        ${pregMoms.length > 0 ? `<div class="card-list">${pregCardsHtml}</div>` : ''}
        ${babyKittens.length > 0 ? `<div class="card-list">${babyCardsHtml}</div>` : ''}
        <div class="changelog-card">
          <div class="card-title">💕 猫舍手动牵线室</div>
          <div class="card-sub">1. 选择适龄未绝育公猫 ♂：</div>
          <div class="cat-pick-grid">${malePickHtml || '<div class="card-sub">暂无适龄普通公猫</div>'}</div>
          <div class="card-sub" style="margin-top:4px">2. 选择适龄未绝育母猫 ♀：</div>
          <div class="cat-pick-grid">${femalePickHtml || '<div class="card-sub">暂无适龄普通母猫</div>'}</div>
          <div class="reward-actions" style="margin-top:6px">
            <button id="btnManualBreed" class="mini-btn primary" ${!(selectedBreedMaleId && selectedBreedFemaleId) ? 'disabled style="opacity:0.45"' : ''}>💕 安排牵线约会 (💰${matchCost})</button>
            <button id="btnBreedGoNeuter" class="mini-btn">✂️ 去医院绝育</button>
          </div>
        </div>
      `;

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
          <button id="btnTestIndoorBird" class="mini-btn primary">🐦 飞鸟飞入</button>
          <button id="btnTestIndoorBug" class="mini-btn primary">🪲 闷屋生虫</button>
          <button id="btnTestWinBreeze" class="mini-btn primary">🌬️ 窗台吹风</button>
          <button id="btnTestWinDanger" class="mini-btn danger">⚠️ 未封窗惊险</button>
          <button id="btnTestInstantBirth" class="mini-btn primary">🍼 一键生小猫</button>
          <button id="btnTestCarryKitten" class="mini-btn gold-btn">🐱 叼后颈带娃</button>
          <button id="btnTestNurse" class="mini-btn">🤱 找妈吃奶</button>
          <button id="btnTestTeachLitter" class="mini-btn">🪨 教用砂盆</button>
          <button id="btnTestTeachHunt" class="mini-btn">🎯 教捕猎</button>
          <button id="btnTestPoopOutside" class="mini-btn">💩 盆外拉屎</button>
          <button id="btnTestCarePet" class="mini-btn primary">💗 求摸摸气泡</button>
          <button id="btnTestCareDirty" class="mini-btn gold-btn">🛁 让猫变脏</button>
          <button id="btnTestCareClaw" class="mini-btn danger">✂️ 指甲过长</button>
          <button id="btnTestOpenCare" class="mini-btn primary">🤲 打开护理台</button>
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
            <div class="card-sub">点「导出复制」生成无损压缩存档码存微信收藏；换设备粘贴点「导入恢复」（向下兼容旧 PCH1_）！</div>
            <textarea id="inpSaveCode" class="save-textarea" placeholder="点下方导出生成无损压缩存档码，或粘贴 PCH2_ / PCH1_ 存档码到这里"></textarea>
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
        <div class="tab-bar-4">
          <button class="tab-btn ${tab === 'owned' ? 'active' : ''}" data-tab="owned">猫猫(${game.cats.length})</button>
          <button class="tab-btn ${tab === 'breed' ? 'active' : ''}" data-tab="breed">💕 繁育</button>
          <button class="tab-btn ${tab === 'adopt' ? 'active' : ''}" data-tab="adopt">📦 领养</button>
          <button class="tab-btn ${tab === 'tools' ? 'active' : ''}" data-tab="tools">存档测试</button>
        </div>
      `;

      const content = tab === 'owned' ? ownedHtml : tab === 'breed' ? breedHtml : tab === 'adopt' ? adoptHtml : toolsHtml;
      openModal('🐾 我的像素猫舍', tabs + content, { fixedHeight: true });

      // 渲染每一只猫咪的实时高清像素肖像（带当前真实品种/服装/老大皇冠！）
      modalBody.querySelectorAll('canvas[data-cat-portrait]').forEach((cv) => {
        const c = game.cats.find((x) => x.id === cv.dataset.catPortrait);
        if (c) drawCatPortraitOnCanvas(cv, c);
      });
      modalBody.querySelectorAll('[data-open-cat]').forEach((b) => {
        b.onclick = () => openCatsModal('owned', b.dataset.openCat);
      });
      modalBody.querySelectorAll('[data-name-baby]').forEach((b) => {
        b.onclick = () => {
          const baby = game.cats.find((x) => x.id === b.dataset.nameBaby);
          if (baby) {
            const mom = game.cats.find((x) => x.id === baby.motherId) || { name: baby.motherName || '猫妈妈' };
            openNewbornNamingModal(mom, [baby]);
          }
        };
      });
      modalBody.querySelectorAll('[data-rescue-cat]').forEach((b) => {
        b.onclick = () => { if (game.rescueEscapedCat(b.dataset.rescueCat)) openCatsModal('owned'); };
      });
      modalBody.querySelectorAll('[data-detail-care]').forEach((b) => {
        b.onclick = () => {
          closeModal();
          if (careStage) careStage.open(b.dataset.detailCare, b.dataset.detailCareTab || 'pet');
        };
      });
      const btnBackCatGrid = document.getElementById('btnBackCatGrid');
      if (btnBackCatGrid) btnBackCatGrid.onclick = () => openCatsModal('owned', null);
      const btnGoShopOutfits = document.getElementById('btnGoShopOutfits');
      if (btnGoShopOutfits) btnGoShopOutfits.onclick = () => openShopModal('outfit');

      modalBody.querySelectorAll('[data-tab]').forEach((b) => {
        b.onclick = () => openCatsModal(b.dataset.tab);
      });
      modalBody.querySelectorAll('[data-pose]').forEach((b) => {
        b.onclick = () => { closeModal(); game.triggerPoseDemo(b.dataset.pose); };
      });
      modalBody.querySelectorAll('[data-vet]').forEach((b) => {
        b.onclick = () => {
          if (game.sendCatToVet(b.dataset.vet)) openCatsModal('owned', b.dataset.vet);
        };
      });
      modalBody.querySelectorAll('[data-cat-outfit]').forEach((b) => {
        b.onclick = () => {
          if (b.disabled) return;
          game.equipOutfit(b.dataset.catOutfit, b.dataset.oid || null);
          openCatsModal('owned', b.dataset.catOutfit);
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
      const btnTestIndoorBird = document.getElementById('btnTestIndoorBird');
      if (btnTestIndoorBird) btnTestIndoorBird.onclick = () => { closeModal(); game.toggleWindow(true); game.spawnIndoorCritter('bird', 'window'); };
      const btnTestIndoorBug = document.getElementById('btnTestIndoorBug');
      if (btnTestIndoorBug) btnTestIndoorBug.onclick = () => { closeModal(); game.freshAir = Math.min(game.freshAir || 90, 15); game.spawnIndoorCritter('crawler', 'furniture'); game.spawnIndoorCritter('bug', 'furniture'); };
      const btnTestWinBreeze = document.getElementById('btnTestWinBreeze');
      if (btnTestWinBreeze) btnTestWinBreeze.onclick = () => { closeModal(); game.triggerWindowBreezeDemo(); };
      const btnTestWinDanger = document.getElementById('btnTestWinDanger');
      if (btnTestWinDanger) btnTestWinDanger.onclick = () => { closeModal(); game.triggerWindowDangerDemo(); };
      const btnTestInstantBirth = document.getElementById('btnTestInstantBirth');
      if (btnTestInstantBirth) btnTestInstantBirth.onclick = () => { closeModal(); game.triggerInstantBirthDemo(); };
      const btnTestCarryKitten = document.getElementById('btnTestCarryKitten');
      if (btnTestCarryKitten) btnTestCarryKitten.onclick = () => { closeModal(); game.triggerKittenDemo('carry'); };
      const btnTestNurse = document.getElementById('btnTestNurse');
      if (btnTestNurse) btnTestNurse.onclick = () => { closeModal(); game.triggerKittenDemo('nurse'); };
      const btnTestTeachLitter = document.getElementById('btnTestTeachLitter');
      if (btnTestTeachLitter) btnTestTeachLitter.onclick = () => { closeModal(); game.triggerKittenDemo('litter'); };
      const btnTestTeachHunt = document.getElementById('btnTestTeachHunt');
      if (btnTestTeachHunt) btnTestTeachHunt.onclick = () => { closeModal(); game.triggerKittenDemo('hunt'); };
      const btnTestPoopOutside = document.getElementById('btnTestPoopOutside');
      if (btnTestPoopOutside) btnTestPoopOutside.onclick = () => { closeModal(); game.triggerKittenDemo('poop_outside'); };
      const btnTestCarePet = document.getElementById('btnTestCarePet');
      if (btnTestCarePet) btnTestCarePet.onclick = () => { closeModal(); if (game.triggerCareDemo) game.triggerCareDemo('want_pet'); };
      const btnTestCareDirty = document.getElementById('btnTestCareDirty');
      if (btnTestCareDirty) btnTestCareDirty.onclick = () => { closeModal(); if (game.triggerCareDemo) game.triggerCareDemo('dirty'); };
      const btnTestCareClaw = document.getElementById('btnTestCareClaw');
      if (btnTestCareClaw) btnTestCareClaw.onclick = () => { closeModal(); if (game.triggerCareDemo) game.triggerCareDemo('claws'); };
      const btnTestOpenCare = document.getElementById('btnTestOpenCare');
      if (btnTestOpenCare) btnTestOpenCare.onclick = () => { closeModal(); if (careStage) careStage.open(game.selectedCatId || (game.cats[0] && game.cats[0].id), 'pet'); };
      modalBody.querySelectorAll('[data-pick-male]').forEach((b) => {
        b.onclick = () => { selectedBreedMaleId = b.dataset.pickMale; openCatsModal('breed'); };
      });
      modalBody.querySelectorAll('[data-pick-female]').forEach((b) => {
        b.onclick = () => { selectedBreedFemaleId = b.dataset.pickFemale; openCatsModal('breed'); };
      });
      const btnManualBreed = document.getElementById('btnManualBreed');
      if (btnManualBreed) btnManualBreed.onclick = () => {
        if (selectedBreedMaleId && selectedBreedFemaleId && game.startManualMatch(selectedBreedMaleId, selectedBreedFemaleId)) {
          closeModal();
        }
      };
      const btnBreedGoNeuter = document.getElementById('btnBreedGoNeuter');
      if (btnBreedGoNeuter) btnBreedGoNeuter.onclick = () => openHospitalModal('neuter');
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
      if (btnExportSave) btnExportSave.onclick = async () => {
        if (btnExportSave.disabled) return;
        btnExportSave.disabled = true;
        try {
          const metaPromise = game.exportSaveCodeMetaAsync
            ? game.exportSaveCodeMetaAsync()
            : Promise.resolve((() => {
              const code = game.exportSaveCode();
              return { code, isCompressed: false, length: code.length, pch1Length: code.length, savedPct: 0 };
            })());

          // 优先在点击手势内同步触发 ClipboardItem（兼容 Safari/iOS 异步剪贴板限制）
          let copiedViaItem = false;
          let itemCopyPromise = null;
          if (navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof ClipboardItem === 'function') {
            try {
              const item = new ClipboardItem({
                'text/plain': metaPromise.then((m) => new Blob([m.code || ''], { type: 'text/plain' })),
              });
              itemCopyPromise = navigator.clipboard.write([item]).then(() => { copiedViaItem = true; }).catch(() => {});
            } catch (_) {}
          }

          const meta = await metaPromise;
          const code = meta && meta.code ? meta.code : '';
          if (!code) {
            showToast('❌ 存档码生成失败，请重试！');
            return;
          }
          const box = document.getElementById('inpSaveCode');
          if (box) { box.value = code; box.select(); }

          if (itemCopyPromise) await itemCopyPromise;
          let copied = copiedViaItem;
          if (!copied && navigator.clipboard && navigator.clipboard.writeText) {
            try {
              await navigator.clipboard.writeText(code);
              copied = true;
            } catch (_) {}
          }
          if (!copied && box && document.execCommand) {
            try {
              box.focus();
              box.select();
              copied = Boolean(document.execCommand('copy'));
            } catch (_) {}
          }

          const statTag = meta.isCompressed
            ? `无损压缩 ${meta.savedPct}%，共 ${meta.length} 字`
            : `共 ${meta.length} 字`;
          if (copied) {
            showToast(`📋 存档码已复制（${statTag}）！快存微信收藏防丢吧~`);
          } else {
            showToast(`📋 存档码已生成（${statTag}），全选输入框复制即可！`);
          }
        } finally {
          btnExportSave.disabled = false;
        }
      };
      const btnImportSave = document.getElementById('btnImportSave');
      if (btnImportSave) btnImportSave.onclick = async () => {
        if (btnImportSave.disabled) return;
        btnImportSave.disabled = true;
        try {
          const box = document.getElementById('inpSaveCode');
          const raw = box ? box.value : '';
          const ok = game.importSaveCodeAsync
            ? await game.importSaveCodeAsync(raw)
            : game.importSaveCode(raw);
          if (ok) {
            closeModal();
          } else {
            const clean = String(raw || '').replace(/\s+/g, '');
            if (clean.startsWith('PCH2_') && Platform.supportsCompressedSave && !Platform.supportsCompressedSave()) {
              showToast('❌ 当前浏览器版本较旧，不支持解压 PCH2_ 存档码，请升级浏览器或使用 PCH1_ 存档码！');
            } else {
              showToast('❌ 存档码格式不对或未粘贴完整，请确认完整粘贴以 PCH2_ 或 PCH1_ 开头的文本！');
            }
          }
        } finally {
          btnImportSave.disabled = false;
        }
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
            : ph === 'grapple'
              ? '🥊 抱摔蹬腿中 · 点我劝架!'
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

      try {
        game.update(dt);
        renderer.render(game, t);
        syncFxLayer();

        hudTick += dt;
        if (hudTick >= 0.4) {
          hudTick = 0;
          syncHUD();
        }
      } catch (err) {
        console.error('[PixelCat Loop Error]', err);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  document.addEventListener('DOMContentLoaded', initApp);
})(window);
