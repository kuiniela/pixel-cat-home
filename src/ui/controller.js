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
    const catCountVal = document.getElementById('catCountVal');
    const foodPctVal = document.getElementById('foodPctVal');
    const btnTime = document.getElementById('btnTime');
    const btnSound = document.getElementById('btnSound');
    const btnZGuide = document.getElementById('btnZGuide');

    const btnFeed = document.getElementById('btnFeed');
    const btnScoop = document.getElementById('btnScoop');
    const btnWand = document.getElementById('btnWand');
    const btnWork = document.getElementById('btnWork');
    const btnCats = document.getElementById('btnCats');

    const badgeFeed = document.getElementById('badgeFeed');
    const badgeScoop = document.getElementById('badgeScoop');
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

      badgeFeed.style.display = game.food <= 20 ? 'flex' : 'none';
      if (game.poops.length > 0) {
        badgeScoop.style.display = 'flex';
        badgeScoop.textContent = game.poops.length;
      } else {
        badgeScoop.style.display = 'none';
      }

      btnWand.classList.toggle('active', game.wandMode);
      btnZGuide.classList.toggle('active', game.showZGuide);

      // 点击撸猫后展示 4 秒轻量 MBTI 名片
      const inspected = game.inspectTimer > 0 && game.cats.find((c) => c.id === game.selectedCatId);
      if (inspected) {
        const st = C.STATE_LABELS[inspected.state] || inspected.state;
        catMiniCard.innerHTML = `
          <div class="cat-mini-top">
            <span class="mbti-badge" style="background:${inspected.mbtiInfo.color}">${inspected.mbti}</span>
            <span>${inspected.name} · ${inspected.mbtiInfo.title}</span>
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

    // 坐标换算：屏幕点击 → 逻辑像素 (144x204)
    function getLogicalCoords(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * C.WIDTH,
        y: ((clientY - rect.top) / rect.height) * C.HEIGHT,
      };
    }

    canvas.addEventListener('pointerdown', (e) => {
      const pt = getLogicalCoords(e);
      if (game.wandMode) {
        game.updateWandPos(pt.x, pt.y, true);
      } else {
        game.handleCanvasTap(pt.x, pt.y);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!game.wandMode) return;
      const pt = getLogicalCoords(e);
      game.updateWandPos(pt.x, pt.y, true);
    });

    canvas.addEventListener('pointerleave', () => {
      if (game.wandMode) game.updateWandPos(72, 144, false);
    });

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

    // 底部 5 大主操作
    btnFeed.onclick = () => game.refillFood();
    btnScoop.onclick = () => game.scoopPoop();
    btnWand.onclick = () => game.toggleWandMode();
    btnWork.onclick = () => openWorkModal();
    btnCats.onclick = () => openCatsModal();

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
              <button id="btnClaimNormal" class="mini-btn">直接领取 +${activeGig.reward}</button>
              <button id="btnClaimAd" class="mini-btn ad-btn">📺 看广告领 2× (+${activeGig.reward * 2})</button>
            </div>
          </div>
        `;
        document.getElementById('btnClaimNormal').onclick = () => {
          game.addCoins(activeGig.reward, 72, 110, `打工 +${activeGig.reward}`);
          closeModal();
        };
        document.getElementById('btnClaimAd').onclick = () => {
          Platform.showRewardedAd('打工收益翻倍', (ok) => {
            if (ok) {
              game.addCoins(activeGig.reward * 2, 72, 110, `双倍工资 +${activeGig.reward * 2}`);
              showToast(`📺 广告奖励到账！获得 ${activeGig.reward * 2} 猫币`);
              closeModal();
            }
          });
        };
      }
    }

    // ============ 猫舍：MBTI 猫格身份证 + 随机猫格领养池 + 总监测试 ============
    function openCatsModal(tab = 'owned') {
      const ownedHtml = game.cats.map((c) => {
        const st = C.STATE_LABELS[c.state] || c.state;
        const mi = c.mbtiInfo;
        return `
          <div class="cat-card">
            <div class="cat-card-head">
              <span class="cat-dot" style="background:${c.palette.body}; border-color:${c.palette.stripe}"></span>
              <span class="cat-name">${c.name}</span>
              <span class="mbti-badge" style="background:${mi.color}">${c.mbti}</span>
              <span class="cat-breed">${mi.title}</span>
              <span class="cat-state-tag">${st}</span>
            </div>
            <div class="cat-quote">“${mi.quote}”</div>
            <div class="cat-perk">✨ ${mi.perk}</div>
            <div class="cat-trait">${c.breed} · 好感度 ♥${Math.round(c.affection)}</div>
            <div class="stat-grid">
              <div class="stat-row"><span>饱食</span><div class="bar"><i style="width:${Math.round(c.hunger)}%;background:#f4a261"></i></div></div>
              <div class="stat-row"><span>精力</span><div class="bar"><i style="width:${Math.round(c.energy)}%;background:#72efdd"></i></div></div>
              <div class="stat-row"><span>心情</span><div class="bar"><i style="width:${Math.round(c.mood)}%;background:#ff8fab"></i></div></div>
              <div class="stat-row"><span>便意</span><div class="bar"><i style="width:${Math.round(c.bladder)}%;background:#c68b59"></i></div></div>
            </div>
          </div>
        `;
      }).join('');

      const poolCards = game.adoptionPool.map((o) => `
        <div class="cat-card">
          <div class="cat-card-head">
            <span class="cat-dot" style="background:${o.palette.body}; border-color:${o.palette.stripe}"></span>
            <span class="cat-name">${o.name}</span>
            <span class="mbti-badge" style="background:${o.mbtiInfo.color}">${o.mbti}</span>
            <span class="cat-breed">${o.mbtiInfo.title}</span>
          </div>
          <div class="cat-quote">“${o.mbtiInfo.quote}”</div>
          <div class="pool-bar" style="margin-top:2px">
            <span class="cat-trait">${o.breed} · ${o.mbtiInfo.perk}</span>
            <button class="mini-btn primary" data-offer="${o.offerId}">领养 💰${o.price}</button>
          </div>
        </div>
      `).join('');

      const adoptHtml = `
        <div class="pool-bar">
          <span class="modal-tip">当前猫窝 ${game.cats.length}/${C.MAX_CATS} 只 · 随机刷出不同猫格</span>
          <div class="pool-actions">
            <button id="btnRefreshAd" class="mini-btn ad-btn">📺 看广告刷猫格</button>
            <button id="btnRefreshCoin" class="mini-btn">💰${C.POOL_REFRESH_COST} 刷新</button>
          </div>
        </div>
        <div class="card-list">${poolCards}</div>
      `;

      const toolsHtml = `
        <p class="modal-tip">方便总监快速体验各种猫猫生态事件，不用苦等随机触发：</p>
        <div class="card-list">
          <div class="card-item">
            <div class="card-left"><div class="card-title">💕 触发两猫贴贴</div><div class="card-sub">测试 E/F 社牛猫主动贴贴蹭头互动</div></div>
            <button id="btnTestCuddle" class="mini-btn primary">触发</button>
          </div>
          <div class="card-item">
            <div class="card-left"><div class="card-title">⚡ 触发发疯跑酷</div><div class="card-sub">让一只猫立刻全屋高速冲刺</div></div>
            <button id="btnTestZoom" class="mini-btn primary">触发</button>
          </div>
          <div class="card-item">
            <div class="card-left"><div class="card-title">💢 触发两猫打架</div><div class="card-sub">测试打架烟雾团与点击劝架奖励</div></div>
            <button id="btnTestFight" class="mini-btn primary">触发</button>
          </div>
          <div class="card-item">
            <div class="card-left"><div class="card-title">📺 免费看广告领罐头钱</div><div class="card-sub">测试激励视频赞助 +50 猫币</div></div>
            <button id="btnAdCoins" class="mini-btn ad-btn">+50💰</button>
          </div>
          <div class="card-item">
            <div class="card-left"><div class="card-title">🗑️ 重置本地存档</div><div class="card-sub">恢复初始 2 只猫与 45 猫币（重新随机猫格）</div></div>
            <button id="btnReset" class="mini-btn danger">重置</button>
          </div>
        </div>
      `;

      const tabs = `
        <div class="tab-bar">
          <button class="tab-btn ${tab === 'owned' ? 'active' : ''}" data-tab="owned">我家猫猫 (${game.cats.length})</button>
          <button class="tab-btn ${tab === 'adopt' ? 'active' : ''}" data-tab="adopt">领养中心</button>
          <button class="tab-btn ${tab === 'tools' ? 'active' : ''}" data-tab="tools">总监测试</button>
        </div>
      `;

      const content = tab === 'owned' ? ownedHtml : tab === 'adopt' ? adoptHtml : toolsHtml;
      openModal('🐾 我的像素猫舍', tabs + content);

      modalBody.querySelectorAll('[data-tab]').forEach((b) => {
        b.onclick = () => openCatsModal(b.dataset.tab);
      });

      modalBody.querySelectorAll('[data-offer]').forEach((b) => {
        b.onclick = () => {
          if (game.adoptOffer(b.dataset.offer)) {
            openCatsModal('adopt');
          }
        };
      });

      const btnRefreshAd = document.getElementById('btnRefreshAd');
      if (btnRefreshAd) {
        btnRefreshAd.onclick = () => {
          closeModal();
          Platform.showRewardedAd('刷新领养池猫格', (ok) => {
            if (ok) {
              game.refreshAdoptionPool(false);
              openCatsModal('adopt');
            }
          });
        };
      }
      const btnRefreshCoin = document.getElementById('btnRefreshCoin');
      if (btnRefreshCoin) {
        btnRefreshCoin.onclick = () => {
          if (game.refreshPoolWithCoins()) openCatsModal('adopt');
        };
      }

      const btnTestCuddle = document.getElementById('btnTestCuddle');
      if (btnTestCuddle) btnTestCuddle.onclick = () => { closeModal(); game.triggerCatCuddle(); };
      const btnTestZoom = document.getElementById('btnTestZoom');
      if (btnTestZoom) btnTestZoom.onclick = () => { closeModal(); game.triggerRandomZoomies(); };
      const btnTestFight = document.getElementById('btnTestFight');
      if (btnTestFight) btnTestFight.onclick = () => { closeModal(); game.triggerCatFight(); };
      const btnAdCoins = document.getElementById('btnAdCoins');
      if (btnAdCoins) {
        btnAdCoins.onclick = () => {
          closeModal();
          Platform.showRewardedAd('免费猫币补给', (ok) => {
            if (ok) game.addCoins(50, 72, 100, '赞助 +50');
          });
        };
      }
      const btnReset = document.getElementById('btnReset');
      if (btnReset) btnReset.onclick = () => { closeModal(); game.resetSave(); };
    }

    // ============ 高清中文悬浮层渲染 ============
    const floatNodes = new Map();
    let fightNode = null;

    function syncFxLayer() {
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
        el.style.left = `${(ft.x / C.WIDTH) * 100}%`;
        el.style.top = `${(ft.y / C.HEIGHT) * 100}%`;
        el.style.opacity = String(Math.min(1, ft.life / (ft.maxLife * 0.45)));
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
          fightNode.textContent = '点我劝架!';
          fxLayer.appendChild(fightNode);
        }
        fightNode.style.left = `${((game.activeFight.x + 4) / C.WIDTH) * 100}%`;
        fightNode.style.top = `${((game.activeFight.y - 14) / C.HEIGHT) * 100}%`;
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
