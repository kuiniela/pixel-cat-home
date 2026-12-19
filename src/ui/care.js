(function (global) {
  const PixelCat = (global.PixelCat = global.PixelCat || {});
  const C = PixelCat.Config;
  const Audio = PixelCat.Audio;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function shadeHex(hex, delta) {
    if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return hex || '#f4a261';
    const raw = hex.length === 4
      ? hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex.slice(1, 7);
    const num = parseInt(raw, 16);
    if (Number.isNaN(num)) return hex;
    const r = clamp(((num >> 16) & 255) + delta, 0, 255);
    const g = clamp(((num >> 8) & 255) + delta, 0, 255);
    const b = clamp((num & 255) + delta, 0, 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  /**
   * 离屏像素绘图层 + 4 邻域 1px 经典深炭黑描边（与主画布 Renderer._endCatBuffer 血统完全一致！）
   */
  function createPixelLayer(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;

    const m = document.createElement('canvas');
    m.width = w;
    m.height = h;
    const mg = m.getContext('2d');
    mg.imageSmoothingEnabled = false;

    return {
      c, g, w, h,
      clear() {
        g.clearRect(0, 0, w, h);
      },
      px(x, y, rw, rh, col) {
        g.fillStyle = col;
        g.fillRect(Math.round(x), Math.round(y), Math.round(rw), Math.round(rh));
      },
      ell(cx, cy, rx, ry, col) {
        g.fillStyle = col;
        const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
        const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const nx = (x - cx) / rx;
            const ny = (y - cy) / ry;
            if (nx * nx + ny * ny <= 1.0) g.fillRect(x, y, 1, 1);
          }
        }
      },
      tri(x0, y0, x1, y1, x2, y2, col) {
        g.fillStyle = col;
        const minX = Math.floor(Math.min(x0, x1, x2)), maxX = Math.ceil(Math.max(x0, x1, x2));
        const minY = Math.floor(Math.min(y0, y1, y2)), maxY = Math.ceil(Math.max(y0, y1, y2));
        const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
        if (Math.abs(area) < 0.01) return;
        for (let y = minY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            const w0 = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / area;
            const w1 = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / area;
            const w2 = 1 - w0 - w1;
            if (w0 >= -0.02 && w1 >= -0.02 && w2 >= -0.02) g.fillRect(x, y, 1, 1);
          }
        }
      },
      applyDirtTint(dirtiness) {
        const th = (C.CARE && C.CARE.DIRT_VISUAL_THRESHOLD) || 30;
        if (dirtiness < th) return;
        const ratio = Math.min(1, (dirtiness - th) / (100 - th));
        const alpha = (0.10 + ratio * 0.17).toFixed(3);
        g.save();
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = `rgba(64, 52, 44, ${alpha})`;
        g.fillRect(0, 0, w, h);
        g.restore();
      },
      blitOutlined(target, outlineCol = '#1a1412') {
        mg.globalCompositeOperation = 'source-over';
        mg.clearRect(0, 0, w, h);
        mg.drawImage(c, 0, 0);
        mg.globalCompositeOperation = 'source-in';
        mg.fillStyle = outlineCol;
        mg.fillRect(0, 0, w, h);
        mg.globalCompositeOperation = 'source-over';

        target.drawImage(m, -1, 0);
        target.drawImage(m, 1, 0);
        target.drawImage(m, 0, -1);
        target.drawImage(m, 0, 1);
        target.drawImage(c, 0, 0);
      },
    };
  }

  /**
   * 🤲 V0.9.1 全屏近景深度护理互动台（方案 D · 56×56 复古大像素高辨识豆豆眼，与主画布颗粒零割裂！）
   * 一期完整实装：🖐️ 深度撸猫（5部位探索+MBTI偏好+呼噜槽+飞机耳轻咬） & 🍡 手喂猫条（按住挤肉泥黄金节奏+狂舔+糊鼻溢流+S/A/B评级）
   * 二期预留 Tab：✂️ 剪指甲 & 🛁 洗澡吹干（展示实时指甲/脏污/湿度状态，二期无缝接入）
   */
  function createCareStageController(game, opts = {}) {
    const showToast = opts.showToast || ((msg) => game.toast && game.toast(msg));
    const onRefreshUI = opts.onRefreshUI || (() => {});

    const overlay = document.getElementById('careOverlay');
    const canvas = document.getElementById('careCanvas');
    const ctx = canvas ? canvas.getContext('2d') : null;
    const btnClose = document.getElementById('btnCareClose');
    const btnPrevCat = document.getElementById('btnCarePrevCat');
    const btnNextCat = document.getElementById('btnCareNextCat');
    const elMbti = document.getElementById('careMbtiBadge');
    const elName = document.getElementById('careCatName');
    const elTabs = document.getElementById('careTabs');
    const elMeters = document.getElementById('careMeters');
    const elZonePill = document.getElementById('careZonePill');
    const elFxLayer = document.getElementById('careFxLayer');
    const elResultCard = document.getElementById('careResultCard');
    const elBottomBar = document.getElementById('careBottomBar');

    if (!overlay || !canvas || !ctx) {
      return {
        isOpen: () => false,
        open: () => {},
        close: () => {},
      };
    }

    // 方案 D 复古大像素逻辑分辨率（56×56，猫体严格按 48×48 复古豆豆眼比例，两侧留足尾巴与猫条袋空间！）
    const W = 56;
    const H = 56;
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;
    const catLayer = createPixelLayer(W, H);
    const propLayer = createPixelLayer(W, H);

    const state = {
      open: false,
      catId: null,
      tab: 'pet', // 'pet' | 'strip' | 'nail' | 'bath'
      rafId: null,
      lastTs: 0,
      t: 0,
      shake: 0,
      particles: [],
      floaters: [],

      // 🖐️ 深度撸猫状态（含：不喜欢烦躁甩尾、摸手手抽走、推倒露肚皮、高亲密撸肚/低亲密抱脚兔踢！）
      pet: {
        purr: 0,
        patience: 100,
        rubbing: false,
        ptrX: 28,
        ptrY: 28,
        lastX: 28,
        lastY: 28,
        activeZone: null,
        zonePrefs: null,
        discovered: {},
        hateHoldSec: 0,
        biteTimer: 0,
        pushedOver: false,
        tailWhipTimer: 0,
        pawPullTimer: 0,
        pawPullSide: 0,
        bunnyKickTimer: 0,
        pawWarnCd: 0,
        whipWarnCd: 0,
        kickWarnCd: 0,
        purrSfxCd: 0,
        heartCd: 0,
        finished: false,
        failed: false,
        qualityAcc: 1.0,
        happyPulse: 0,
      },

      // 🍡 手喂猫条状态（阶段1: 沿虚线撕开猫条+顶部撕片掉落；阶段2: 自由移动喂食+图2扁口出肉泥+图3双爪抱袋贴嘴啃咬）
      strip: {
        phase: 'tear',      // 'tear' | 'feed'
        flavorIdx: 0,       // 0 红(金枪鱼虾) | 1 橙(金枪鱼鸡肉) | 2 青绿(三文鱼海苔) —— 对应图 1 三色包装！
        tearProg: 0,        // 0..1 沿虚线撕开进度
        tearing: false,
        tearStartX: 0,
        tornCap: null,      // { x, y, vx, vy, rot, vrot } 撕掉的顶部铝箔片物理掉落！
        started: false,
        consumed: false,
        progress: 0,
        blob: 0,
        holding: false,
        tipX: 36,
        tipY: 28,
        targetTipX: 36,
        targetTipY: 28,
        facing: 1,          // -1 左 | 0 正面 | 1 右
        hugStand: false,    // 是否半站立双爪抱猫条
        standLerp: 0,       // 0..1 站立平滑过渡
        chompTimer: 0,      // >0 一咬把猫条咬进嘴里一直咬 + 靠近猫条侧闭眼卖力啃！
        chompElapsed: 0,
        chompCd: 4.0,
        chewSfxCd: 0,
        teaseTimer: 0,      // 撕开后一直不给吃：眼巴巴→喵喵叫→半身站起拜一拜！
        begMeowTimer: 0,
        begMeowCd: 2.2,
        begPray: false,
        impatience: 0,
        spillCount: 0,
        sweetSec: 0,
        totalSec: 0,
        combo: 0,
        maxCombo: 0,
        lickPhase: 0,
        lickSfxCd: 0,
        squeezeSfxCd: 0,
        noseBlobTimer: 0,
        pawBatTimer: 0,
        finished: false,
      },
    };

    // 坐姿互动部位命中框（贴合 56×56 方案 D 猫体，含趴地甩动尾巴区域！）
    const PET_ZONES_SIT = [
      { id: 'paws', label: '手手肉垫', x: 18, y: 38, w: 20, h: 9 },
      { id: 'tail', label: '尾巴',     x: 37, y: 26, w: 17, h: 20 },
      { id: 'chin', label: '下巴脸颊', x: 18, y: 26, w: 20, h: 6 },
      { id: 'head', label: '耳根头顶', x: 14, y: 9,  w: 28, h: 17 },
      { id: 'back', label: '后背肩胛', x: 15, y: 31, w: 23, h: 8 },
    ];
    // 推倒露肚皮姿态命中框（头微微歪斜在上，大软肚皮在正中，两只蜷起前爪在胸侧，尾巴平贴地面！）
    const PET_ZONES_PUSHED = [
      { id: 'paws',  label: '手手肉垫', x: 12, y: 23, w: 10, h: 8 },
      { id: 'paws',  label: '手手肉垫', x: 30, y: 20, w: 10, h: 8 },
      { id: 'belly', label: '软肚皮',   x: 21, y: 25, w: 15, h: 14 },
      { id: 'tail',  label: '尾巴',     x: 37, y: 37, w: 18, h: 11 },
      { id: 'chin',  label: '下巴脸颊', x: 15, y: 20, w: 16, h: 5 },
      { id: 'head',  label: '耳根头顶', x: 11, y: 7,  w: 24, h: 14 },
    ];
    const PET_ZONE_TAGS = [
      { id: 'chin',  label: '下巴' },
      { id: 'head',  label: '耳根' },
      { id: 'back',  label: '后背' },
      { id: 'paws',  label: '手手' },
      { id: 'tail',  label: '尾巴' },
      { id: 'belly', label: '肚皮' },
    ];
    const BELLY_TRUST_AFFECTION = 65;

    function getAvailableCats() {
      return (game.cats || []).filter((c) => c.state !== 'at_vet' && c.state !== 'escaped');
    }

    function getCat() {
      const list = getAvailableCats();
      if (list.length === 0) return null;
      let cat = list.find((c) => c.id === state.catId);
      if (!cat) {
        cat = list[0];
        state.catId = cat.id;
      }
      return cat;
    }

    function spawnParticle(x, y, vx, vy, color, size, life, kind = 'dot') {
      state.particles.push({ x, y, vx, vy, color, size, life, maxLife: life, kind });
    }

    function clearFloaters() {
      state.floaters = [];
      if (elFxLayer) elFxLayer.innerHTML = '';
    }

    function spawnFloater(x, y, text, color = '#ffe6a7') {
      if (!elFxLayer) return;
      const pctX = clamp((x / W) * 100, 20, 80);
      const pctY = clamp((y / H) * 100, 22, 80);
      const el = document.createElement('div');
      el.className = 'care-floater';
      el.textContent = text;
      el.style.color = color;
      el.style.left = `${pctX.toFixed(1)}%`;
      el.style.top = `${pctY.toFixed(1)}%`;
      el.style.opacity = '1';
      elFxLayer.appendChild(el);
      state.floaters.push({ el, pctX, pctY, life: 1.15, maxLife: 1.15 });
    }

    function resetPetRound(cat) {
      const p = state.pet;
      p.purr = 0;
      p.patience = 100;
      p.rubbing = false;
      p.activeZone = null;
      p.zonePrefs = game.getCatPetZonePrefs ? game.getCatPetZonePrefs(cat) : { head: 'love', chin: 'love', back: 'like', belly: 'hate', tailBase: 'like' };
      p.discovered = {};
      p.hateHoldSec = 0;
      p.biteTimer = 0;
      p.pushedOver = false;
      p.tailWhipTimer = 0;
      p.pawPullTimer = 0;
      p.pawPullSide = 0;
      p.bunnyKickTimer = 0;
      p.pawWarnCd = 0;
      p.whipWarnCd = 0;
      p.kickWarnCd = 0;
      p.purrSfxCd = 0;
      p.heartCd = 0;
      p.finished = false;
      p.failed = false;
      p.qualityAcc = 1.0;
      p.happyPulse = 0;
      state.particles = [];
      clearFloaters();
      hideResultCard();
    }

    function resetStripRound() {
      const s = state.strip;
      s.phase = 'tear';
      s.flavorIdx = Math.floor(Math.random() * 3);
      s.tearProg = 0;
      s.tearing = false;
      s.tornCap = null;
      s.started = false;
      s.consumed = false;
      s.progress = 0;
      s.blob = 0;
      s.holding = false;
      s.tipX = 36;
      s.tipY = 28;
      s.targetTipX = 36;
      s.targetTipY = 28;
      s.facing = 1;
      s.hugStand = false;
      s.standLerp = 0;
      s.chompTimer = 0;
      s.chompElapsed = 0;
      s.chompCd = 4.0;
      s.chewSfxCd = 0;
      s.teaseTimer = 0;
      s.begMeowTimer = 0;
      s.begMeowCd = 2.2;
      s.begPray = false;
      s.impatience = 0;
      s.spillCount = 0;
      s.sweetSec = 0;
      s.totalSec = 0;
      s.combo = 0;
      s.maxCombo = 0;
      s.lickPhase = 0;
      s.lickSfxCd = 0;
      s.squeezeSfxCd = 0;
      s.noseBlobTimer = 0;
      s.pawBatTimer = 0;
      s.finished = false;
      state.particles = [];
      clearFloaters();
      hideResultCard();
    }

    function hideResultCard() {
      if (elResultCard) {
        elResultCard.classList.remove('show');
        elResultCard.innerHTML = '';
      }
    }

    function showResultCard(html) {
      if (!elResultCard) return;
      elResultCard.innerHTML = html;
      elResultCard.classList.add('show');
    }

    function updateHeaderAndTabs() {
      const cat = getCat();
      if (!cat) {
        close();
        return;
      }
      if (elMbti) {
        elMbti.textContent = cat.mbti || 'ENFP';
        elMbti.style.background = (cat.mbtiInfo && cat.mbtiInfo.color) || '#e76f51';
      }
      if (elName) {
        const shown = game.getDisplayName ? game.getDisplayName(cat) : cat.name;
        elName.textContent = `${shown} · ♥${Math.round(cat.affection || 0)}`;
      }
      const need = game.getCatCareNeed ? game.getCatCareNeed(cat) : { kind: 'none' };
      const stripCnt = (game.inventory && game.inventory.catStrip) || 0;
      if (elTabs) {
        elTabs.querySelectorAll('[data-care-tab]').forEach((btn) => {
          const tKey = btn.dataset.careTab;
          btn.classList.toggle('active', tKey === state.tab);
          const oldDot = btn.querySelector('.tab-dot');
          if (oldDot) oldDot.remove();
          let dotText = '';
          if (tKey === 'pet' && need.kind === 'pet') dotText = '💗';
          else if (tKey === 'strip' && stripCnt > 0) dotText = `×${stripCnt}`;
          else if (tKey === 'nail') dotText = need.kind === 'trim' ? '长!' : '二期';
          else if (tKey === 'bath') dotText = (need.kind === 'dry' ? '湿!' : (need.kind === 'bath' ? '脏!' : '二期'));
          if (dotText) {
            const sp = document.createElement('span');
            sp.className = 'tab-dot';
            if (dotText === '二期') sp.style.background = '#6c757d';
            else if (tKey === 'strip') sp.style.background = '#2a9d8f';
            sp.textContent = dotText;
            btn.appendChild(sp);
          }
        });
      }
    }

    function renderMetersAndBottom() {
      const cat = getCat();
      if (!cat) return;

      if (state.tab === 'pet') {
        const p = state.pet;
        const mult = game.getDeepPetRewardMult ? game.getDeepPetRewardMult(cat) : 1.0;
        const multHint = mult < 1 ? ` · 刚撸过收益 ${Math.round(mult * 100)}%` : (cat.wantPetActive ? ' · 💗 求摸摸加成!' : '');
        elMeters.innerHTML = `
          <div class="care-meter-row">
            <span class="care-meter-label">💖 呼噜值</span>
            <div class="care-meter-track"><div id="careBar1" class="care-meter-fill" style="width:${Math.round(p.purr)}%;background:linear-gradient(90deg,#ff8fab,#ff4d6d)"></div></div>
            <span id="careVal1" class="care-meter-val">${Math.round(p.purr)}%</span>
          </div>
          <div class="care-meter-row">
            <span class="care-meter-label">😸 耐心值</span>
            <div class="care-meter-track"><div id="careBar2" class="care-meter-fill" style="width:${Math.round(p.patience)}%;background:linear-gradient(90deg,#72efdd,#52b788)"></div></div>
            <span id="careVal2" class="care-meter-val">${Math.round(p.patience)}%</span>
          </div>
        `;
        const tags = PET_ZONE_TAGS.map((z) => {
          const d = p.discovered[z.id];
          if (!d) return `<span style="opacity:0.55">${z.label}?</span>`;
          const ic = d === 'love' ? '💖' : (d === 'like' ? '💛' : (d === 'paw' ? '🐾' : (d === 'kick' ? '🦵' : '💢')));
          const col = d === 'love' ? '#ff8fab' : (d === 'like' ? '#ffd166' : '#ff6b6b');
          return `<span style="color:${col};font-weight:800">${ic}${z.label}</span>`;
        }).join(' · ');
        const aff = Math.round(cat.affection || 0);
        const bellyOk = aff >= BELLY_TRUST_AFFECTION;
        const bellyBadge = bellyOk
          ? `<span style="color:#72efdd;font-weight:800">♥${aff}≥${BELLY_TRUST_AFFECTION} 可撸肚皮</span>`
          : `<span style="color:#ff8fab;font-weight:800">♥${aff}&lt;${BELLY_TRUST_AFFECTION} 摸肚会抱脚踢!</span>`;
        elBottomBar.innerHTML = `
          <div class="care-action-row" style="align-items:center;justify-content:space-between;gap:8px">
            <button id="btnPetTogglePush" class="mini-btn ${p.pushedOver ? 'primary' : 'gold-btn'}" style="padding:7px 12px;font-size:12px">${p.pushedOver ? '🐾 让猫坐起来' : '🤸 推倒露肚皮'}</button>
            <div class="care-hint" style="text-align:right;font-size:11px;flex:1">${bellyBadge}${multHint}</div>
          </div>
          <div class="care-hint" style="font-size:11px">部位探索：${tags}</div>
        `;
        const bPush = document.getElementById('btnPetTogglePush');
        if (bPush) {
          bPush.onclick = () => {
            if (p.finished || p.failed) return;
            p.pushedOver = !p.pushedOver;
            p.pawPullTimer = 0;
            p.bunnyKickTimer = 0;
            p.activeZone = null;
            if (Audio.meow) Audio.meow((cat.pitch || 1.0), p.pushedOver ? (bellyOk ? 'happy' : 'hungry') : 'happy');
            if (p.pushedOver) {
              spawnFloater(28, 22, bellyOk ? '🤸 噗通~给你摸肚肚!' : '😾 推我干嘛…别碰肚子!', bellyOk ? '#72efdd' : '#ffd166');
              setZonePill(
                bellyOk ? '🤸 推倒成功！亲密度够高，尽情揉软乎乎大肚皮吧~' : `🤸 推倒露肚皮啦！但亲密度不足 ♥${BELLY_TRUST_AFFECTION}，摸肚子会被抱脚狂踢！`,
                bellyOk ? '#72efdd' : '#f4a261'
              );
            } else {
              spawnFloater(28, 22, '🐾 乖乖坐好~', '#ffe6a7');
              setZonePill('👆 在猫猫身上轻柔揉搓，避开手手与尾巴雷区~', '#8d6e63');
            }
            renderMetersAndBottom();
          };
        }
      } else if (state.tab === 'strip') {
        const s = state.strip;
        const stripCnt = (game.inventory && game.inventory.catStrip) || 0;
        const quickPrice = (C.CARE && C.CARE.QUICK_STRIP_PRICE) || 12;
        elMeters.innerHTML = `
          <div class="care-meter-row">
            <span class="care-meter-label">🍡 吃完度</span>
            <div class="care-meter-track"><div id="careBar1" class="care-meter-fill" style="width:${Math.round(s.progress)}%;background:linear-gradient(90deg,#ffd166,#f4a261)"></div></div>
            <span id="careVal1" class="care-meter-val">${Math.round(s.progress)}%</span>
          </div>
          <div class="care-meter-row">
            <span class="care-meter-label">✨ 肉泥量</span>
            <div class="care-meter-track">
              <div style="position:absolute;left:30%;width:48%;top:0;bottom:0;background:rgba(114,239,221,0.25);border-left:1px dashed #72efdd;border-right:1px dashed #72efdd;pointer-events:none"></div>
              <div id="careBar2" class="care-meter-fill" style="width:${Math.round(s.blob)}%;background:${s.blob > 78 ? '#ff5e7e' : (s.blob >= 30 ? '#72efdd' : '#ffe6a7')}"></div>
            </div>
            <span id="careVal2" class="care-meter-val">${s.combo > 1 ? `×${s.combo}` : `${Math.round(s.blob)}%`}</span>
          </div>
        `;
        if (stripCnt <= 0 && !s.consumed) {
          elBottomBar.innerHTML = `
            <div class="care-hint">🎒 背包里暂无 <strong>🍡 鲜肉猫条</strong>，点下方快捷购入 1 根立刻开喂（S 级亲喂双倍好感）！</div>
            <div class="care-action-row">
              <button id="btnCareQuickBuyStrip" class="mini-btn gold-btn" style="flex:1;padding:9px">💰 快捷买 1 根鲜肉猫条 (${quickPrice} 币)</button>
            </div>
          `;
          const bBuy = document.getElementById('btnCareQuickBuyStrip');
          if (bBuy) {
            bBuy.onclick = () => {
              if (game.buyQuickCatStrip && game.buyQuickCatStrip()) {
                updateHeaderAndTabs();
                renderMetersAndBottom();
                onRefreshUI();
              }
            };
          }
        } else if (s.phase === 'tear') {
          elBottomBar.innerHTML = `
            <div class="care-hint">第一步：在画布<strong>沿顶部虚线向右划开</strong>（或点下方按钮），撕开这根新鲜猫条吧！（余 ${stripCnt} 根）</div>
            <div class="care-action-row">
              <button id="btnStripTearNow" class="mini-btn gold-btn" style="flex:1;padding:10px;font-size:13px">✂️ 沿虚线撕开猫条</button>
            </div>
          `;
          const bTear = document.getElementById('btnStripTearNow');
          if (bTear) bTear.onclick = () => completeTearOpen();
        } else {
          elBottomBar.innerHTML = `
            <div class="care-hint">在画布<strong>按住拖动猫条</strong>（左/正中/右/举高），猫猫会转头追舔、<strong>半站立抱袋</strong>，舔嗨还会<strong>贴嘴啃咬</strong>！（余 ${stripCnt} 根）</div>
            <div class="care-action-row">
              <button id="btnStripSqueeze" class="care-hold-btn">🍡 按住挤出猫条（画布可拖移位置）</button>
            </div>
          `;
          const bSq = document.getElementById('btnStripSqueeze');
          if (bSq) {
            const startHold = (ev) => {
              ev.preventDefault();
              beginStripHold();
              bSq.classList.add('pressing');
            };
            const endHold = () => {
              state.strip.holding = false;
              bSq.classList.remove('pressing');
            };
            bSq.onpointerdown = startHold;
            bSq.onpointerup = endHold;
            bSq.onpointerleave = endHold;
            bSq.onpointercancel = endHold;
          }
        }
      } else if (state.tab === 'nail') {
        const cl = Math.round(Number.isFinite(cat.clawLength) ? cat.clawLength : 25);
        const isLong = cl >= ((C.CARE && C.CARE.CLAW_LONG_THRESHOLD) || 75);
        elMeters.innerHTML = `
          <div class="care-meter-row">
            <span class="care-meter-label">✂️ 指甲长</span>
            <div class="care-meter-track"><div class="care-meter-fill" style="width:${cl}%;background:${isLong ? '#ff5e7e' : '#ffd166'}"></div></div>
            <span class="care-meter-val">${cl}%</span>
          </div>
        `;
        elBottomBar.innerHTML = `
          <div class="care-hint">${isLong ? '⚠️ 指甲已过长，抓挠家具磨损加速 1.8×！' : '指甲按固定周期生长，长到 75% 以上会加速家具磨损。'}<strong>剪指甲小游戏将在二期（V0.9.2）上线！</strong></div>
          <div class="care-action-row">
            ${game.furniture && game.furniture.nailClipper
              ? `<button id="btnCarePhase1QuickTrim" class="mini-btn primary">✂️ 暂用全屋指甲剪修剪</button>`
              : `<button id="btnCareGoPetTab" class="mini-btn primary">🖐️ 先去深度撸猫</button>`}
          </div>
        `;
        const bTrim = document.getElementById('btnCarePhase1QuickTrim');
        if (bTrim) {
          bTrim.onclick = () => {
            if (game.trimAllCatClaws && game.trimAllCatClaws()) {
              updateHeaderAndTabs();
              renderMetersAndBottom();
              onRefreshUI();
            }
          };
        }
        const bPet = document.getElementById('btnCareGoPetTab');
        if (bPet) bPet.onclick = () => switchTab('pet');
      } else if (state.tab === 'bath') {
        const dirt = Math.round(Number.isFinite(cat.dirtiness) ? cat.dirtiness : 0);
        const wet = Math.round(Number.isFinite(cat.wetness) ? cat.wetness : 0);
        elMeters.innerHTML = `
          <div class="care-meter-row">
            <span class="care-meter-label">🛁 脏污度</span>
            <div class="care-meter-track"><div class="care-meter-fill" style="width:${dirt}%;background:${dirt >= 60 ? '#e07a5f' : '#a8dadc'}"></div></div>
            <span class="care-meter-val">${dirt}%</span>
          </div>
          <div class="care-meter-row">
            <span class="care-meter-label">💧 淋湿值</span>
            <div class="care-meter-track"><div class="care-meter-fill" style="width:${wet}%;background:#48cae4"></div></div>
            <span class="care-meter-val">${wet}%</span>
          </div>
        `;
        elBottomBar.innerHTML = `
          <div class="care-hint">${dirt >= 30 ? '毛发因屋子脏污略显暗沉，保持地面清洁可减缓变脏~ ' : '当前毛发很清爽！'}<strong>洗澡与吹干小游戏将在二期（V0.9.2）上线！</strong></div>
          <div class="care-action-row">
            ${(game.inventory && game.inventory.petWipes > 0)
              ? `<button id="btnCarePhase1Wipes" class="mini-btn primary">🧻 暂用洁毛湿巾擦净 (余 ${game.inventory.petWipes})</button>`
              : `<button id="btnCareGoStripTab" class="mini-btn gold-btn">🍡 先去手喂猫条</button>`}
          </div>
        `;
        const bWipe = document.getElementById('btnCarePhase1Wipes');
        if (bWipe) {
          bWipe.onclick = () => {
            if (game.useBagItem && game.useBagItem('petWipes')) {
              updateHeaderAndTabs();
              renderMetersAndBottom();
              onRefreshUI();
            }
          };
        }
        const bStr = document.getElementById('btnCareGoStripTab');
        if (bStr) bStr.onclick = () => switchTab('strip');
      }
    }

    function fastSyncMeters() {
      const bar1 = document.getElementById('careBar1');
      const val1 = document.getElementById('careVal1');
      const bar2 = document.getElementById('careBar2');
      const val2 = document.getElementById('careVal2');
      if (!bar1 || !val1 || !bar2 || !val2) return;
      if (state.tab === 'pet') {
        const p = state.pet;
        bar1.style.width = `${Math.round(p.purr)}%`;
        val1.textContent = `${Math.round(p.purr)}%`;
        bar2.style.width = `${Math.round(p.patience)}%`;
        bar2.style.background = p.patience < 35
          ? 'linear-gradient(90deg,#ff5e7e,#e63946)'
          : (p.patience < 65 ? 'linear-gradient(90deg,#ffd166,#f4a261)' : 'linear-gradient(90deg,#72efdd,#52b788)');
        val2.textContent = `${Math.round(p.patience)}%`;
      } else if (state.tab === 'strip') {
        const s = state.strip;
        bar1.style.width = `${Math.round(s.progress)}%`;
        val1.textContent = `${Math.round(s.progress)}%`;
        bar2.style.width = `${Math.round(s.blob)}%`;
        bar2.style.background = s.blob > 78 ? '#ff5e7e' : (s.blob >= 30 ? '#72efdd' : '#ffe6a7');
        val2.textContent = s.combo > 1 ? `×${s.combo}` : `${Math.round(s.blob)}%`;
      }
    }

    function setZonePill(text, borderColor = '#8d6e63') {
      if (!elZonePill) return;
      if (elZonePill.textContent !== text) elZonePill.textContent = text;
      elZonePill.style.borderColor = borderColor;
    }

    function completeTearOpen() {
      const s = state.strip;
      if (s.phase !== 'tear') return;
      if (!s.consumed) {
        if (!game.consumeCatStripForCare || !game.consumeCatStripForCare()) {
          showToast('🎒 猫条用完啦，点下方快捷补买 1 根吧~');
          renderMetersAndBottom();
          return;
        }
        s.consumed = true;
      }
      s.tearProg = 1;
      s.tearing = false;
      s.phase = 'feed';
      s.started = true;
      s.blob = 0; // 撕开后不强行立刻给吃：一直不挤会眼巴巴看着你、冲你叫、甚至半身站起拜一拜！
      s.teaseTimer = 0;
      s.begMeowTimer = 0;
      s.begMeowCd = 2.1;
      s.begPray = false;
      s.tipX = 40;
      s.tipY = 26;
      s.targetTipX = 40;
      s.targetTipY = 26;
      // 撕下的顶部铝箔条向右上弹起后自然翻滚掉落！
      s.tornCap = { x: 40, y: 17, vx: 16, vy: -18, rot: 0, vrot: 7.5 };
      if (Audio.tear) Audio.tear();
      else if (Audio.brush) Audio.brush();
      for (let i = 0; i < 6; i++) {
        spawnParticle(39 + (Math.random() - 0.5) * 6, 18, (Math.random() - 0.5) * 18, -10 - Math.random() * 10, '#fff5e6', 1, 0.55, 'dot');
      }
      spawnFloater(38, 15, '刺啦~撕开!', '#ffd166');
      updateHeaderAndTabs();
      renderMetersAndBottom();
      onRefreshUI();
    }

    function beginStripHold() {
      const s = state.strip;
      if (s.finished) return;
      if (s.phase === 'tear') {
        completeTearOpen();
        return;
      }
      if (!s.consumed) {
        if (!game.consumeCatStripForCare || !game.consumeCatStripForCare()) {
          showToast('🎒 猫条用完啦，点下方快捷补买 1 根吧~');
          renderMetersAndBottom();
          return;
        }
        s.consumed = true;
        s.started = true;
        updateHeaderAndTabs();
        onRefreshUI();
      }
      s.holding = true;
      if (Audio.squeeze && s.squeezeSfxCd <= 0) {
        Audio.squeeze();
        s.squeezeSfxCd = 0.25;
      }
    }

    function hitPetZone(lx, ly) {
      const list = state.pet.pushedOver ? PET_ZONES_PUSHED : PET_ZONES_SIT;
      for (let i = 0; i < list.length; i++) {
        const z = list[i];
        if (lx >= z.x && lx <= z.x + z.w && ly >= z.y && ly <= z.y + z.h) return z;
      }
      return null;
    }

    function triggerPawPull(cat, pt) {
      const p = state.pet;
      p.pawPullTimer = 1.2;
      p.pawPullSide = p.pushedOver ? 0 : (pt.x < 28 ? -1 : 1);
      p.tailWhipTimer = Math.max(p.tailWhipTimer, 0.95);
      p.patience = clamp(p.patience - 4.5, 0, 100);
      if (!p.discovered.paws) {
        p.discovered.paws = 'paw';
        renderMetersAndBottom();
      }
      setZonePill('🐾 不让摸手手！猫猫嗖地把小爪子抽走藏起来啦~', '#f4a261');
      if (p.pawWarnCd <= 0) {
        p.pawWarnCd = 0.85;
        if (Audio.click) Audio.click();
        spawnFloater(pt.x, Math.max(18, pt.y - 6), '🐾 嗖~抽走手手!', '#ffe6a7');
      }
    }

    function toCanvasLogical(ev) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: clamp(((ev.clientX - rect.left) / rect.width) * W, 0, W),
        y: clamp(((ev.clientY - rect.top) / rect.height) * H, 0, H),
      };
    }

    // ============ 指针触控交互（适配 56×56 复古像素坐标，支持鼠标与手机触屏） ============
    canvas.addEventListener('pointerdown', (ev) => {
      if (!state.open) return;
      const pt = toCanvasLogical(ev);
      if (state.tab === 'pet') {
        if (state.pet.finished || state.pet.failed) return;
        try { canvas.setPointerCapture(ev.pointerId); } catch (_) {}
        state.pet.rubbing = true;
        state.pet.ptrX = pt.x;
        state.pet.ptrY = pt.y;
        state.pet.lastX = pt.x;
        state.pet.lastY = pt.y;
        const z = hitPetZone(pt.x, pt.y);
        state.pet.activeZone = z ? z.id : null;
        if (z && z.id === 'paws') {
          triggerPawPull(getCat(), pt);
        }
      } else if (state.tab === 'strip') {
        if (state.strip.finished) return;
        try { canvas.setPointerCapture(ev.pointerId); } catch (_) {}
        if (state.strip.phase === 'tear') {
          if ((game.inventory && game.inventory.catStrip || 0) <= 0 && !state.strip.consumed) {
            showToast('🎒 猫条用完啦，先快捷买 1 根吧~');
            return;
          }
          state.strip.tearing = true;
          state.strip.tearStartX = pt.x;
          state.strip.tearProg = Math.max(state.strip.tearProg, 0.12);
          return;
        }
        state.strip.targetTipX = clamp(pt.x, 12, 44);
        state.strip.targetTipY = clamp(pt.y, 17, 35);
        beginStripHold();
      }
    });

    canvas.addEventListener('pointermove', (ev) => {
      if (!state.open) return;
      const pt = toCanvasLogical(ev);
      if (state.tab === 'strip' && !state.strip.finished) {
        if (state.strip.phase === 'tear') {
          if (state.strip.tearing) {
            // 沿虚线横向划动 10px 即可清脆撕开！
            const delta = Math.abs(pt.x - state.strip.tearStartX);
            state.strip.tearProg = clamp(delta / 10, state.strip.tearProg, 1);
            if (state.strip.tearProg >= 0.96) {
              completeTearOpen();
            }
          }
          return;
        }
        if (state.strip.holding || ev.pointerType === 'mouse') {
          state.strip.targetTipX = clamp(pt.x, 12, 44);
          state.strip.targetTipY = clamp(pt.y, 17, 35);
        }
        return;
      }
      if (state.tab === 'pet' && state.pet.rubbing && !state.pet.finished && !state.pet.failed) {
        const p = state.pet;
        const dx = pt.x - p.lastX;
        const dy = pt.y - p.lastY;
        const dist = Math.hypot(dx, dy);
        p.ptrX = pt.x;
        p.ptrY = pt.y;
        p.lastX = pt.x;
        p.lastY = pt.y;

        const z = hitPetZone(pt.x, pt.y);
        p.activeZone = z ? z.id : null;
        if (!z || dist < 0.18) return;

        const cat = getCat();
        const aff = (cat && cat.affection) || 0;
        const bellyAllowed = aff >= BELLY_TRUST_AFFECTION;

        // 1) 摸小手手：立刻抽走躲开并微甩尾巴！
        if (z.id === 'paws') {
          triggerPawPull(cat, pt);
          return;
        }

        // 2) 推倒后摸肚皮：亲密度高 (>=65) 暴击爽区，亲密度低 (<65) 抱住狂用后脚蹬踢！
        if (z.id === 'belly' && !bellyAllowed) {
          if (!p.discovered.belly) {
            p.discovered.belly = 'kick';
            renderMetersAndBottom();
          }
          p.bunnyKickTimer = 1.25;
          p.tailWhipTimer = Math.max(p.tailWhipTimer, 1.35);
          p.hateHoldSec += Math.min(0.22, dist * 0.045);
          p.patience = clamp(p.patience - dist * 1.45, 0, 100);
          p.qualityAcc = Math.max(0.65, p.qualityAcc - 0.01);
          setZonePill(`🦵 亲密度不足 ♥${BELLY_TRUST_AFFECTION}！猫猫抱住你的手用后脚疯狂蹬踢！`, '#ff5e7e');
          if (p.kickWarnCd <= 0) {
            p.kickWarnCd = 0.72;
            state.shake = 0.24;
            if (Audio.playBite) Audio.playBite((cat && cat.pitch) || 1.0);
            else if (Audio.hiss) Audio.hiss();
            spawnFloater(32, 24, '🦵 抱住狂踢!!', '#ff5e7e');
            spawnParticle(32, 32, (Math.random() - 0.5) * 16, -12, '#ff5e7e', 1, 0.5, 'dot');
          }
          if (p.patience <= 0) {
            p.failed = true;
            p.rubbing = false;
            showResultCard(`
              <div class="care-result-grade" style="font-size:28px;color:#ff8fab">🦵 蹬踢翻脸啦</div>
              <div class="care-result-title">${cat ? cat.name : '猫猫'}气呼呼翻身跳走啦！</div>
              <div class="care-result-rewards">亲密度达到 <strong>♥${BELLY_TRUST_AFFECTION}</strong> 后才给摸肚皮哦，先喂猫条或摸下巴提升好感吧~</div>
              <button id="btnCareRetryPet" class="mini-btn primary" style="margin-top:4px;padding:8px 18px">重新哄回来摸</button>
            `);
            const br = document.getElementById('btnCareRetryPet');
            if (br) br.onclick = () => { resetPetRound(cat); renderMetersAndBottom(); };
          }
          return;
        }

        const pref = z.id === 'belly'
          ? (bellyAllowed ? 'love' : 'hate')
          : ((p.zonePrefs && p.zonePrefs[z.id]) || 'like');
        if (!p.discovered[z.id]) {
          p.discovered[z.id] = pref;
          renderMetersAndBottom();
        }

        // 56×56 坐标系下手速判定；不喜欢部位直接触发明显烦躁甩尾巴！
        const tooRough = dist > 5.8;
        if (pref === 'hate' || tooRough) {
          p.tailWhipTimer = Math.max(p.tailWhipTimer, 1.3);
          p.hateHoldSec += Math.min(0.18, dist * 0.032);
          p.patience = clamp(p.patience - (pref === 'hate' ? dist * 1.15 : dist * 0.52), 0, 100);
          p.qualityAcc = Math.max(0.65, p.qualityAcc - 0.008);
          setZonePill(
            pref === 'hate' ? `💢 不喜欢摸「${z.label}」！猫猫疯狂甩尾巴表示烦躁！` : '⚡ 搓太快啦！慢一点轻柔摸~',
            '#ff5e7e'
          );
          if (pref === 'hate' && p.whipWarnCd <= 0) {
            p.whipWarnCd = 1.15;
            spawnFloater(40, 25, '💢 甩尾烦躁!', '#ff8fab');
          }
          if (p.hateHoldSec > 0.42 && p.biteTimer <= 0) {
            p.biteTimer = 0.78;
            p.hateHoldSec = 0;
            state.shake = 0.28;
            if (Audio.playBite) Audio.playBite((cat && cat.pitch) || 1.0);
            else if (Audio.hiss) Audio.hiss();
            spawnFloater(pt.x, pt.y - 4, '咬!', '#ff5e7e');
            p.patience = clamp(p.patience - 14, 0, 100);
            if (p.patience <= 0) {
              p.failed = true;
              p.rubbing = false;
              showResultCard(`
                <div class="care-result-grade" style="font-size:28px;color:#ff8fab">🙀 跑掉啦</div>
                <div class="care-result-title">${cat ? cat.name : '猫猫'}甩着尾巴跳下软垫啦！</div>
                <div class="care-result-rewards">记得看猫猫甩尾预警，避开 💢 尾巴/手手禁区哦~</div>
                <button id="btnCareRetryPet" class="mini-btn primary" style="margin-top:4px;padding:8px 18px">重新哄回来摸</button>
              `);
              const br = document.getElementById('btnCareRetryPet');
              if (br) br.onclick = () => { resetPetRound(cat); renderMetersAndBottom(); };
            }
          }
        } else {
          p.hateHoldSec = Math.max(0, p.hateHoldSec - 0.08);
          p.patience = clamp(p.patience + dist * 0.12, 0, 100);
          const gain = (pref === 'love' ? (z.id === 'belly' ? 1.28 : 1.12) : 0.56) * Math.min(dist, 2.6);
          p.purr = clamp(p.purr + gain, 0, 100);
          p.happyPulse = 0.38;
          setZonePill(
            z.id === 'belly'
              ? '💖 亲密度满分！猫猫敞开软肚皮呼噜踩奶中~'
              : (pref === 'love' ? `💖 暴击爽区「${z.label}」呼噜震天响！` : `💛 舒服「${z.label}」眯眼享受中~`),
            pref === 'love' ? '#ff758f' : '#ffd166'
          );
          if (p.purrSfxCd <= 0) {
            if (Audio.purr) Audio.purr();
            p.purrSfxCd = pref === 'love' ? 0.36 : 0.62;
          }
          if (p.heartCd <= 0) {
            spawnParticle(pt.x + (Math.random() - 0.5) * 5, pt.y - 2, (Math.random() - 0.5) * 6, -12 - Math.random() * 8, pref === 'love' ? '#ff4d6d' : '#ff8fab', 1, 0.9, 'heart');
            p.heartCd = pref === 'love' ? 0.14 : 0.28;
          }
          if (p.purr >= 100 && !p.finished) {
            finishPetRound(cat);
          }
        }
      }
    });

    function endPointer() {
      state.pet.rubbing = false;
      state.pet.activeZone = null;
      state.strip.holding = false;
      if (state.strip.tearing && state.strip.phase === 'tear') {
        state.strip.tearing = false;
        if (state.strip.tearProg >= 0.45) completeTearOpen();
        else state.strip.tearProg = 0;
      }
      const bSq = document.getElementById('btnStripSqueeze');
      if (bSq) bSq.classList.remove('pressing');
    }
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    function finishPetRound(cat) {
      const p = state.pet;
      p.finished = true;
      p.rubbing = false;
      if (Audio.careComplete) Audio.careComplete();
      for (let i = 0; i < 14; i++) {
        spawnParticle(28 + (Math.random() - 0.5) * 18, 24 + (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 22, -14 - Math.random() * 14, i % 2 ? '#ff758f' : '#ffd166', 1, 1.2, i % 2 ? 'heart' : 'star');
      }
      const res = game.completeDeepPetCare ? game.completeDeepPetCare(cat.id, p.qualityAcc) : { affectionGain: 8, moodGain: 20, coinGain: 6, mult: 1 };
      updateHeaderAndTabs();
      onRefreshUI();
      const multNote = res.mult < 1 ? `<br><span style="color:#ffd166;font-size:11px">（同猫连续撸毛温和递减 ${Math.round(res.mult * 100)}%，过会儿再撸恢复满收益）</span>` : '';
      showResultCard(`
        <div class="care-result-grade">💖 呼噜满分!</div>
        <div class="care-result-title">${cat.name} 已经瘫成一滩液体猫饼啦~</div>
        <div class="care-result-rewards">好感度 <strong>+${res.affectionGain} ♥</strong> · 心情 <strong>+${res.moodGain}</strong> · 猫币 <strong>+${res.coinGain} 💰</strong>${res.wantBonus ? '<br>✨ 响应「💗 求摸摸」额外加成！' : ''}${multNote}</div>
        <div class="care-action-row" style="margin-top:6px">
          <button id="btnCarePetAgain" class="mini-btn primary" style="padding:8px 14px">🖐️ 再摸一轮</button>
          <button id="btnCarePetToStrip" class="mini-btn gold-btn" style="padding:8px 14px">🍡 奖励猫条</button>
        </div>
      `);
      const bAgain = document.getElementById('btnCarePetAgain');
      if (bAgain) bAgain.onclick = () => { resetPetRound(cat); renderMetersAndBottom(); };
      const bStrip = document.getElementById('btnCarePetToStrip');
      if (bStrip) bStrip.onclick = () => switchTab('strip');
    }

    function finishStripRound(cat) {
      const s = state.strip;
      s.finished = true;
      s.holding = false;
      const sweetRatio = s.totalSec > 0 ? (s.sweetSec / s.totalSec) : 0.8;
      const grade = (sweetRatio >= 0.62 && s.spillCount === 0)
        ? 'S'
        : ((sweetRatio >= 0.42 && s.spillCount <= 1) ? 'A' : 'B');
      if (Audio.careComplete) Audio.careComplete();
      for (let i = 0; i < 16; i++) {
        spawnParticle(26 + (Math.random() - 0.5) * 18, 24 + (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 24, -14 - Math.random() * 14, i % 2 ? '#ffd166' : '#72efdd', 1, 1.25, 'star');
      }
      const res = game.completeCatStripCare ? game.completeCatStripCare(cat.id, grade, s.consumed) : { grade, affectionGain: 18, hungerGain: 38, moodGain: 32, coinGain: 10 };
      updateHeaderAndTabs();
      renderMetersAndBottom();
      onRefreshUI();
      showResultCard(`
        <div class="care-result-grade">${grade} 级亲喂!</div>
        <div class="care-result-title">${cat.name} 舔得干干净净，连袋口都闪闪发亮~</div>
        <div class="care-result-rewards">
          甜区节奏 <strong>${Math.round(sweetRatio * 100)}%</strong> · 最高连舔 <strong>×${Math.max(1, s.maxCombo)}</strong> · 糊鼻 ${s.spillCount} 次<br>
          好感度 <strong>+${res.affectionGain} ♥</strong>${grade === 'S' ? ' (双倍!)' : ''} · 饱食 +${res.hungerGain} · 心情 +${res.moodGain} · 💰+${res.coinGain}
        </div>
        <div class="care-action-row" style="margin-top:6px">
          <button id="btnCareStripAgain" class="mini-btn gold-btn" style="padding:8px 14px">🍡 再喂一根</button>
          <button id="btnCareStripBack" class="mini-btn primary" style="padding:8px 14px">✓ 返回猫窝</button>
        </div>
      `);
      const bAgain = document.getElementById('btnCareStripAgain');
      if (bAgain) bAgain.onclick = () => { resetStripRound(); renderMetersAndBottom(); };
      const bBack = document.getElementById('btnCareStripBack');
      if (bBack) bBack.onclick = () => close();
    }

    // ============ 每帧更新 ============
    function step(dt) {
      state.t += dt;
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);

      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 10 * dt;
        pt.life -= dt;
        if (pt.life <= 0) state.particles.splice(i, 1);
      }
      for (let i = state.floaters.length - 1; i >= 0; i--) {
        const fl = state.floaters[i];
        fl.pctY = Math.max(15, fl.pctY - 12 * dt);
        fl.life -= dt;
        if (fl.life <= 0) {
          if (fl.el && fl.el.parentNode) fl.el.parentNode.removeChild(fl.el);
          state.floaters.splice(i, 1);
        } else if (fl.el) {
          fl.el.style.top = `${fl.pctY.toFixed(1)}%`;
          fl.el.style.opacity = clamp(fl.life / (fl.maxLife * 0.45), 0, 1).toFixed(2);
        }
      }

      const cat = getCat();
      if (!cat) return;

      if (state.tab === 'pet') {
        const p = state.pet;
        if (p.purrSfxCd > 0) p.purrSfxCd = Math.max(0, p.purrSfxCd - dt);
        if (p.heartCd > 0) p.heartCd = Math.max(0, p.heartCd - dt);
        if (p.biteTimer > 0) p.biteTimer = Math.max(0, p.biteTimer - dt);
        if (p.tailWhipTimer > 0) p.tailWhipTimer = Math.max(0, p.tailWhipTimer - dt);
        if (p.pawPullTimer > 0) p.pawPullTimer = Math.max(0, p.pawPullTimer - dt);
        if (p.bunnyKickTimer > 0) p.bunnyKickTimer = Math.max(0, p.bunnyKickTimer - dt);
        if (p.pawWarnCd > 0) p.pawWarnCd = Math.max(0, p.pawWarnCd - dt);
        if (p.whipWarnCd > 0) p.whipWarnCd = Math.max(0, p.whipWarnCd - dt);
        if (p.kickWarnCd > 0) p.kickWarnCd = Math.max(0, p.kickWarnCd - dt);
        if (p.happyPulse > 0) p.happyPulse = Math.max(0, p.happyPulse - dt);
        if (!p.rubbing && !p.finished && !p.failed) {
          p.hateHoldSec = Math.max(0, p.hateHoldSec - dt * 0.8);
          p.patience = clamp(p.patience + dt * 3.5, 0, 100);
          if (p.purr === 0 && p.tailWhipTimer <= 0 && p.pawPullTimer <= 0 && p.bunnyKickTimer <= 0) {
            setZonePill(p.pushedOver ? '🤸 猫猫正摊开肚皮躺着呢~（高亲密度可摸肚子）' : '👆 在猫猫身上轻柔揉搓，探索最爱部位~', '#8d6e63');
          }
        }
      } else if (state.tab === 'strip') {
        const s = state.strip;
        if (s.lickSfxCd > 0) s.lickSfxCd = Math.max(0, s.lickSfxCd - dt);
        if (s.squeezeSfxCd > 0) s.squeezeSfxCd = Math.max(0, s.squeezeSfxCd - dt);
        if (s.chewSfxCd > 0) s.chewSfxCd = Math.max(0, s.chewSfxCd - dt);
        if (s.noseBlobTimer > 0) s.noseBlobTimer = Math.max(0, s.noseBlobTimer - dt);
        if (s.pawBatTimer > 0) s.pawBatTimer = Math.max(0, s.pawBatTimer - dt);
        if (s.chompCd > 0) s.chompCd = Math.max(0, s.chompCd - dt);

        // 撕下的猫条顶部包装纸物理旋转掉落动画
        if (s.tornCap) {
          s.tornCap.x += s.tornCap.vx * dt;
          s.tornCap.y += s.tornCap.vy * dt;
          s.tornCap.vy += 95 * dt;
          s.tornCap.rot += s.tornCap.vrot * dt;
          if (s.tornCap.y > H + 10) s.tornCap = null;
        }

        if (s.phase === 'tear') {
          s.facing = 1;
          s.hugStand = false;
          s.standLerp += (0 - s.standLerp) * Math.min(1, dt * 8);
          const stripCnt = (game.inventory && game.inventory.catStrip) || 0;
          setZonePill(stripCnt > 0 ? '✂️ 沿猫条顶部虚线划开，撕掉封口开始喂猫~' : '🛒 请先快捷购入 1 根鲜肉猫条~', '#ffd166');
          fastSyncMeters();
          return;
        }

        // 平滑跟随主人的猫条位置 + 实时判定猫猫朝向（左 / 正面 / 右）与半站立抱猫条
        s.tipX += (s.targetTipX - s.tipX) * Math.min(1, dt * 16);
        s.tipY += (s.targetTipY - s.tipY) * Math.min(1, dt * 16);
        if (s.tipX < 23.5) s.facing = -1;
        else if (s.tipX > 32.5) s.facing = 1;
        else s.facing = 0;

        const liftedHigh = s.tipY <= 23.5;
        const nearMouth = Math.hypot(s.tipX - 28, s.tipY - 25) <= 15.5;
        const activelyFeeding = s.started && !s.finished && (s.holding || (s.blob > 6 && nearMouth) || s.chompTimer > 0);
        if (s.begMeowTimer > 0) s.begMeowTimer = Math.max(0, s.begMeowTimer - dt);

        if (s.started && !s.finished && !activelyFeeding) {
          // 🥺 撕开后一直不给吃：眼巴巴盯着看 → 冲你喵喵叫 → 半身站起双手「拜一拜」！
          s.teaseTimer += dt;
          s.combo = 0;
          s.begMeowCd = (Number.isFinite(s.begMeowCd) ? s.begMeowCd : 2.2) - dt;
          if (s.teaseTimer >= 4.4) {
            s.begPray = true;
          }
          if (s.teaseTimer >= 2.0 && s.begMeowCd <= 0) {
            s.begMeowTimer = 0.72;
            s.begMeowCd = s.begPray ? 2.6 : 2.3;
            if (Audio.meow) Audio.meow(cat.pitch || 1.0, 'hungry');
            spawnFloater(28, s.begPray ? 13 : 16, s.begPray ? '🙏 拜一拜~给口吃!' : '喵呜~ 快给我!', '#ffe6a7');
          }
          s.hugStand = false;
          s.standLerp += ((s.begPray ? 1 : 0) - s.standLerp) * Math.min(1, dt * 8);
          if (s.begPray) setZonePill('🙏 急得半身站起「拜一拜」求猫条啦！快按住挤给它吃~', '#ffd166');
          else if (s.teaseTimer >= 2.0) setZonePill('😿 冲着你喵喵叫讨吃呢！把猫条靠过去按住挤肉泥~', '#f4a261');
          else setZonePill('🥺 猫猫正眼巴巴盯着已撕开的猫条看呢…（按住挤肉泥给它）', '#ffe6a7');
          fastSyncMeters();
          return;
        }

        // 进入正常喂食：清零逗猫讨吃计时
        s.teaseTimer = 0;
        s.begPray = false;
        const eagerHug = s.started && !s.finished && (liftedHigh || s.combo >= 3 || s.chompTimer > 0 || s.impatience >= 30);
        s.hugStand = eagerHug;
        s.standLerp += ((eagerHug ? 1 : 0) - s.standLerp) * Math.min(1, dt * 9);

        if (s.started && !s.finished) {
          s.totalSec += dt;
          const isE = String(cat.mbti || 'E')[0] === 'E';
          const lickDrain = isE ? 27 : 20;
          const squeezeRate = 56;

          if (s.holding) {
            s.blob = clamp(s.blob + squeezeRate * dt, 0, 100);
          }

          // 🦷 抱着舔基础上伸头一咬，把猫条咬进嘴里一直咬（近侧闭眼卖力咬！）
          if (s.chompTimer > 0) {
            s.chompTimer = Math.max(0, s.chompTimer - dt);
            s.chompElapsed = (Number.isFinite(s.chompElapsed) ? s.chompElapsed : 0) + dt;
            s.sweetSec += dt;
            s.progress = clamp(s.progress + 14 * dt, 0, 100);
            s.blob = Math.max(12, s.blob - 16 * dt);
            if (s.chewSfxCd <= 0) {
              if (Audio.chew) Audio.chew();
              s.chewSfxCd = 0.24;
              spawnParticle(s.tipX, s.tipY - 2, (Math.random() - 0.5) * 9, -10 - Math.random() * 6, '#ffd166', 1, 0.7, 'heart');
            }
            if (s.blob > 84) {
              s.blob = 36;
              s.chompTimer = 0;
              s.chompElapsed = 0;
              s.spillCount += 1;
              s.combo = 0;
              s.noseBlobTimer = 1.1;
              state.shake = 0.24;
              if (Audio.sneeze) Audio.sneeze();
              spawnFloater(28, 18, '爆浆糊鼻!', '#ff8fab');
              setZonePill('🤧 猫猫正把袋子咬进嘴里呢，挤太猛爆浆糊鼻子啦！', '#ff5e7e');
            } else {
              setZonePill('🦷 把猫条咬进嘴里卖力一直嚼！近侧闭眼超认真~(松手防爆浆)', '#ffd166');
            }
          } else if (s.blob > 84) {
            s.blob = 38;
            s.spillCount += 1;
            s.combo = 0;
            s.noseBlobTimer = 1.1;
            state.shake = 0.22;
            if (Audio.sneeze) Audio.sneeze();
            spawnFloater(28, 18, '糊鼻!', '#ff8fab');
            setZonePill('🤧 哎呀挤太满糊在鼻尖啦！松一松手~', '#ff5e7e');
          } else if (s.blob >= 30 && s.blob <= 78) {
            s.sweetSec += dt;
            s.impatience = Math.max(0, s.impatience - dt * 35);
            s.blob = Math.max(0, s.blob - lickDrain * dt);
            const progRate = isE ? 17.5 : 15.5;
            s.progress = clamp(s.progress + progRate * dt, 0, 100);
            s.lickPhase += dt * 13.5;
            if (s.lickSfxCd <= 0) {
              if (Audio.lick) Audio.lick();
              s.lickSfxCd = 0.26;
              s.combo += 1;
              if (s.combo > s.maxCombo) s.maxCombo = s.combo;
              spawnParticle(s.tipX, s.tipY - 2, (Math.random() - 0.5) * 9, -10 - Math.random() * 7, '#ffd166', 1, 0.75, 'heart');
              if (s.combo >= 5 && s.chompCd <= 0 && s.progress < 86) {
                s.chompTimer = 2.4;
                s.chompElapsed = 0;
                s.chompCd = 5.5;
                spawnFloater(28, 16, '🦷 咬进嘴里啦!', '#ffd166');
              }
            }
            const hugTag = s.hugStand ? '🐾 抱袋' : '👅 ';
            setZonePill(`${hugTag}黄金节奏狂舔中！连舔 ×${Math.max(1, s.combo)}`, '#72efdd');
          } else if (s.blob > 6) {
            s.blob = Math.max(0, s.blob - lickDrain * 0.75 * dt);
            s.progress = clamp(s.progress + 7.5 * dt, 0, 100);
            s.lickPhase += dt * 8.5;
            if (s.lickSfxCd <= 0) {
              if (Audio.lick) Audio.lick();
              s.lickSfxCd = 0.42;
            }
            setZonePill('🍡 再多挤一点点进入青色甜区~', '#ffd166');
          } else {
            s.impatience = clamp(s.impatience + dt * 28, 0, 100);
            s.combo = 0;
            if (s.impatience >= 45 && s.pawBatTimer <= 0) {
              s.pawBatTimer = 0.65;
              s.impatience = 18;
              if (Audio.meow) Audio.meow(cat.pitch || 1.0, 'hungry');
              spawnFloater(28, 19, '快挤!', '#ffe6a7');
            }
            setZonePill('🐾 猫猫急得抱手催啦！快按住挤出肉泥~', '#f4a261');
          }

          if (s.progress >= 100) {
            finishStripRound(cat);
          }
        } else if (!s.started) {
          const stripCnt = (game.inventory && game.inventory.catStrip) || 0;
          setZonePill(stripCnt > 0 ? '🍡 在画布左右移动并按住猫条，猫猫会转头抱袋狂舔~' : '🛒 请先快捷购入 1 根鲜肉猫条~', '#ffd166');
        }
      } else if (state.tab === 'nail') {
        setZonePill('✂️ 剪指甲小游戏（二期上线）· 当前实时状态', '#ffd166');
      } else if (state.tab === 'bath') {
        setZonePill('🛁 洗澡吹干小游戏（二期上线）· 当前实时状态', '#48cae4');
      }

      fastSyncMeters();
    }

    // ============ 方案 D · 56×56 复古大像素高辨识豆豆眼渲染 ============
    function px(x, y, w, h, col) {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }

    function drawPixelHeart(x, y, col) {
      px(x + 1, y, 1, 1, col); px(x + 3, y, 1, 1, col);
      px(x, y + 1, 5, 1, col);
      px(x + 1, y + 2, 3, 1, col);
      px(x + 2, y + 3, 1, 1, col);
    }

    function drawStyleDCat(cat, mode) {
      const pal = cat.palette || { body: '#f4a261', stripe: '#c9712e', belly: '#fff3d6', ear: '#ffafcc', eye: '#2b211e' };
      const meta = cat.breedMeta || {};
      const bid = cat.breedId || '';
      const t = state.t;
      const isPet = mode === 'pet';
      const isStrip = mode === 'strip';
      const p = state.pet;
      const s = state.strip;
      const pref = (isPet && p.activeZone && p.zonePrefs) ? p.zonePrefs[p.activeZone] : null;
      const tailWhipping = isPet && (p.tailWhipTimer > 0 || p.biteTimer > 0 || (p.rubbing && pref === 'hate'));
      const pawPulling = isPet && p.pawPullTimer > 0;
      const angry = isPet && (p.biteTimer > 0 || p.bunnyKickTimer > 0 || (p.rubbing && pref === 'hate') || p.tailWhipTimer > 0.35);
      const biting = isPet && p.biteTimer > 0;
      const chomping = isStrip && s.phase === 'feed' && s.chompTimer > 0 && !s.finished;
      const begging = isStrip && s.phase === 'feed' && s.teaseTimer > 0 && !s.finished;
      const begMeowing = begging && s.begMeowTimer > 0;
      const happy = (isPet && !tailWhipping && !pawPulling && (p.happyPulse > 0 || p.finished)) || (isStrip && s.phase === 'feed' && !chomping && !begging && s.blob >= 30 && s.blob <= 78 && s.started);
      const licking = isStrip && s.phase === 'feed' && s.started && !chomping && !begging && s.blob > 6 && s.noseBlobTimer <= 0 && !s.finished;
      const blink = !angry && !happy && !licking && !chomping && !begging && (Math.floor(t * 2.2) % 8 === 0);
      const facing = isStrip ? (s.facing || 0) : 0;
      const gaze = isStrip ? facing : 0;
      const bob = Math.round(Math.sin(t * 2.6) * 0.6);
      const tailSw = Math.round(Math.sin(t * (tailWhipping ? 16 : 3.8)) * (tailWhipping ? 4 : 2));
      const floorWhipSnap = tailWhipping ? Math.tanh(Math.sin(t * 14.5) * 2.2) : 0;
      const baseCx = isStrip && s.phase === 'tear' ? 21 : 28;
      const standLift = isStrip ? Math.round((s.standLerp || 0) * 4) : 0;
      const baseCy = 23 + bob + (happy && isPet ? 1 : 0) - standLift;
      const bodyY = 36 - Math.round(standLift * 0.55);
      const pawBat = isStrip && s.phase === 'feed' && !begging && s.pawBatTimer > 0;
      const noseBlob = isStrip && s.phase === 'feed' && s.noseBlobTimer > 0;

      // 👅 4 阶段自然卷舌舔猫条 + 🦷 一咬把猫条咬进嘴里一直卖力嚼（靠近猫条一侧眼睛用力闭上！）
      const lickU = licking ? ((((s.lickPhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2)) : 0;
      const chompReach = chomping ? Math.min(1, (s.chompElapsed || 0) / 0.20) : 0;
      const chewBit = chomping && chompReach >= 0.65 ? (Math.floor(t * 9.5) % 2) : 0;
      const squintR = chomping && chompReach >= 0.50 && facing >= 0;
      const squintL = chomping && chompReach >= 0.50 && facing < 0;
      let lickDx = 0, lickDy = 0;
      if (chomping) {
        // 伸过头去一口咬进猫条后一直咬住不松口，上下卖力咀嚼！
        const toTipX = clamp(s.tipX - baseCx, -8, 8);
        const toTipY = clamp(s.tipY - (baseCy + 4), -3, 4);
        lickDx = Math.round(toTipX * 0.55 * chompReach);
        lickDy = Math.round(toTipY * 0.52 * chompReach + (chewBit ? 1 : 0));
      } else if (licking) {
        const dirSign = facing === 0 ? 0 : facing;
        if (lickU < 0.25) { lickDx = dirSign; lickDy = 1; }
        else if (lickU < 0.62) { lickDx = dirSign * 2; lickDy = 0; }
        else if (lickU < 0.85) { lickDx = dirSign; lickDy = -1; }
      }
      const cx = baseCx;
      const hx = baseCx + (isStrip && s.phase === 'tear' ? 1 : (chomping ? 0 : facing * 2)) + lickDx;
      const cy = baseCy + lickDy;
      s._mouthX = hx + (facing < 0 ? -1 : 1);
      s._mouthY = cy + 4;
      s._muzzleCol = pal.belly || pal.body || '#fff3d6';
      s._chompReach = chompReach;
      const lickChewBlink = (licking && lickU >= 0.65 && lickU <= 0.86);
      const drawOrganicTongue = (mx, my) => {
        s._mouthX = Math.round(mx);
        s._mouthY = Math.round(my);
        if (begMeowing) {
          // 😿 眼巴巴冲着主人张嘴「喵~」叫求吃！
          catLayer.px(mx - 1, my, 3, 3, '#7d1d30');
          catLayer.px(mx, my + 1, 2, 2, '#ff758f');
          return;
        }
        if (chomping) {
          // 🦷 咬进嘴里一直嚼：张开口腔迎入猫条顶端（上唇与尖牙会在猫条层后压住形成真·咬进嘴里！）
          const openH = chewBit ? 2 : 3;
          catLayer.px(mx - 2, my, 5, openH, '#4a1822');
          catLayer.px(mx - 1, my + openH - 1, 3, 1, '#ff8fab');
          return;
        }
        if (facing === 0) {
          // 正对猫条抬头卷舌舔！
          if (lickU < 0.22) {
            catLayer.px(mx - 1, my, 3, 2, '#6d2e46');
            catLayer.px(mx - 1, my + 1, 3, 2, '#ff758f');
          } else if (lickU < 0.50) {
            catLayer.px(mx - 2, my, 4, 2, '#6d2e46');
            catLayer.px(mx - 1, my + 1, 3, 3, '#ff758f');
            catLayer.px(mx, my + 2, 1, 2, '#ffc2d1');
          } else if (lickU < 0.74) {
            catLayer.px(mx - 2, my, 4, 2, '#6d2e46');
            catLayer.px(mx - 1, my - 1, 3, 3, '#ff758f');
            catLayer.px(mx, my - 1, 1, 1, '#fff3d6');
          } else {
            catLayer.px(mx - 2, my, 2, 1, '#4a2e28');
            catLayer.px(mx + 1, my, 2, 1, '#4a2e28');
            catLayer.px(mx, my + 1, 1, 1, '#ff758f');
          }
          return;
        }
        const d = facing; // +1 向右舔 | -1 向左舔
        if (lickU < 0.22) {
          catLayer.px(mx - 1, my, 3, 2, '#6d2e46');
          catLayer.px(mx + (d < 0 ? -1 : 0), my + 1, 2, 2, '#ff758f');
        } else if (lickU < 0.44) {
          catLayer.px(mx - 1, my, 3, 2, '#6d2e46');
          catLayer.px(d > 0 ? mx : mx - 3, my + 1, 4, 2, '#ff758f');
          catLayer.px(d > 0 ? mx + 2 : mx - 4, my + 2, 3, 1, '#ff758f');
          catLayer.px(d > 0 ? mx + 3 : mx - 4, my + 1, 2, 1, '#ffc2d1');
        } else if (lickU < 0.68) {
          catLayer.px(mx - 1, my, 3, 2, '#6d2e46');
          catLayer.px(d > 0 ? mx : mx - 3, my + 1, 4, 2, '#ff758f');
          catLayer.px(d > 0 ? mx + 3 : mx - 5, my, 3, 2, '#ff758f');
          catLayer.px(d > 0 ? mx + 4 : mx - 5, my - 1, 2, 2, '#ff8fab');
          catLayer.px(d > 0 ? mx + 5 : mx - 5, my - 1, 1, 1, '#fff3d6');
        } else if (lickU < 0.86) {
          catLayer.px(mx - 1, my, 3, 2, '#6d2e46');
          catLayer.px(d > 0 ? mx + 1 : mx - 2, my, 2, 2, '#ff8fab');
        } else {
          catLayer.px(mx - 2, my, 2, 1, '#4a2e28');
          catLayer.px(mx + 1, my, 2, 1, '#4a2e28');
          catLayer.px(mx + d * 2, my + 1, 1, 1, '#ff758f');
        }
      };

      // 温暖复古软垫
      px(baseCx - 16, 40, 32, 7, '#8d5b4c');
      px(baseCx - 14, 39, 28, 5, '#b57b66');
      px(baseCx - 11, 40, 22, 2, '#cf9880');

      catLayer.clear();

      // 统一绘制猫老大皇冠辅助（自动锚定头顶随头部律动）
      const drawCrownAt = (topY) => {
        if (game.getAlphaCatId && game.getAlphaCatId() === cat.id) {
          catLayer.px(hx - 4, topY - 3, 8, 3, '#ffd166');
          catLayer.px(hx - 4, topY - 5, 2, 2, '#ffd166');
          catLayer.px(hx - 1, topY - 5, 2, 2, '#ffd166');
          catLayer.px(hx + 2, topY - 5, 2, 2, '#ffd166');
          catLayer.px(hx - 1, topY - 2, 2, 1, '#ff4d6d');
        }
      };

      // ================= 1. 未来蓝胖子 · 机器猫（原版贴图 3× 高清重置！） =================
      if (meta.specialDora) {
        s._muzzleCol = '#ffffff';
        const blue = '#1e96fc', dBlue = '#1076d1', lBlue = '#5cb8ff', w = '#ffffff', red = '#e63946', gold = '#ffd166', dk = '#1d1d24';
        // 圆滚滚蓝胖身体 + 大白圆肚 + 四次元百宝袋 + 双白圆手 + 双白椭圆脚（绝无猫耳无猫尾！）
        catLayer.ell(cx, bodyY, 10.5, 8.2, blue);
        catLayer.ell(cx, bodyY + 1, 7.6, 6.2, w);
        // 四次元百宝袋（半圆灰线袋口 + 浅灰袋影）
        catLayer.px(cx - 5, bodyY + 1, 10, 1, '#5c677d');
        catLayer.ell(cx, bodyY + 2, 4.6, 3.2, '#e9ecef');
        catLayer.ell(cx, bodyY + 1.5, 4.0, 2.2, w);
        catLayer.px(cx - 4, bodyY + 1, 8, 1, '#5c677d');
        // 标志性两只雪白小圆球手（摸手手时立刻缩回胸前藏起！）
        const pullL = pawPulling && p.pawPullSide <= 0;
        const pullR = pawPulling && p.pawPullSide >= 0;
        const handY = (angry || pawBat) ? bodyY - 5 : bodyY - 1;
        const batOff = pawBat ? Math.round(Math.sin(t * 24) * 2) : 0;
        catLayer.ell(cx - (pullL ? 6 : 11), handY - (pullL ? 2 : 0), 3.0, 3.0, w);
        catLayer.ell(cx + (pullR ? 6 : 11 + (pawBat ? 2 : 0)), handY + batOff - (pullR ? 2 : 0), 3.0, 3.0, w);
        // 两只并排雪白椭圆脚丫
        catLayer.ell(cx - 5, bodyY + 7, 4.2, 2.3, w);
        catLayer.ell(cx + 5, bodyY + 7, 4.2, 2.3, w);
        // 红项圈 + 立体金铃铛
        catLayer.px(cx - 8, bodyY - 7, 16, 2, red);
        catLayer.ell(cx, bodyY - 5, 2.5, 2.5, gold);
        catLayer.px(cx - 2, bodyY - 5, 4, 1, '#e09f3e');
        catLayer.px(cx, bodyY - 4, 1, 1, '#6b4c3e');

        // 超大圆圆蓝脑袋 + 亮蓝顶光 + 柔和纯白大脸罩（随舔猫条自然探头！）
        catLayer.ell(hx, cy - 1, 12.8, 11.2, blue);
        catLayer.ell(hx, cy - 6, 8.5, 3.5, lBlue);
        catLayer.px(hx - 12, cy - 1, 1, 4, dBlue); catLayer.px(hx + 11, cy - 1, 1, 4, dBlue);
        catLayer.ell(hx, cy + 2, 10.6, 8.4, w);
        // 招牌并排紧贴的大白椭圆眼（带淡灰眼框线）
        catLayer.ell(hx - 3.2, cy - 4.5, 3.2, 3.8, '#adb5bd');
        catLayer.ell(hx + 3.2, cy - 4.5, 3.2, 3.8, '#adb5bd');
        catLayer.ell(hx - 3.2, cy - 4.5, 2.6, 3.2, w);
        catLayer.ell(hx + 3.2, cy - 4.5, 2.6, 3.2, w);
        if (happy || lickChewBlink) {
          catLayer.px(hx - 5, cy - 4, 3, 1, dk); catLayer.px(hx - 4, cy - 5, 1, 1, dk);
          catLayer.px(hx + 2, cy - 4, 3, 1, dk); catLayer.px(hx + 3, cy - 5, 1, 1, dk);
          catLayer.px(hx - 9, cy + 2, 3, 2, '#ff8fab'); catLayer.px(hx + 6, cy + 2, 3, 2, '#ff8fab');
        } else if (blink) {
          catLayer.px(hx - 5, cy - 4, 3, 1, dk); catLayer.px(hx + 2, cy - 4, 3, 1, dk);
        } else {
          if (squintL) {
            catLayer.px(hx - 5, cy - 5, 2, 1, dk); catLayer.px(hx - 4, cy - 4, 2, 1, dk); catLayer.px(hx - 5, cy - 3, 2, 1, dk);
          } else {
            catLayer.px(hx - 3 + gaze, cy - 5, 2, 3, dk); catLayer.px(hx - 3 + gaze, cy - 5, 1, 1, w);
          }
          if (squintR) {
            catLayer.px(hx + 3, cy - 5, 2, 1, dk); catLayer.px(hx + 2, cy - 4, 2, 1, dk); catLayer.px(hx + 3, cy - 3, 2, 1, dk);
          } else {
            catLayer.px(hx + 2 + gaze, cy - 5, 2, 3, dk); catLayer.px(hx + 2 + gaze, cy - 5, 1, 1, w);
          }
          if (angry) { catLayer.px(hx - 6, cy - 8, 4, 1, dk); catLayer.px(hx + 2, cy - 8, 4, 1, dk); }
        }
        // 亮红圆球鼻 + 湿润高光 + 人中竖线 + 3 根胡须 + 大微笑/自然卷舌舔
        catLayer.ell(hx, cy - 0.5, 2.4, 2.2, red);
        catLayer.px(hx - 1, cy - 2, 1, 1, '#ff8fa3');
        catLayer.px(hx, cy + 2, 1, 3, '#495057');
        catLayer.px(hx - 10, cy, 4, 1, '#495057'); catLayer.px(hx - 10, cy + 2, 4, 1, '#495057'); catLayer.px(hx - 9, cy + 4, 3, 1, '#495057');
        catLayer.px(hx + 6, cy, 4, 1, '#495057');  catLayer.px(hx + 6, cy + 2, 4, 1, '#495057');  catLayer.px(hx + 6, cy + 4, 3, 1, '#495057');
        if (biting) {
          catLayer.ell(hx, cy + 6, 4.5, 2.8, red);
        } else if (licking || chomping || begMeowing) {
          drawOrganicTongue(hx + (begMeowing ? 0 : facing), cy + 5);
        } else {
          catLayer.px(hx - 5, cy + 5, 10, 1, '#333333');
          catLayer.px(hx - 6, cy + 4, 1, 1, '#333333'); catLayer.px(hx + 5, cy + 4, 1, 1, '#333333');
        }
        if (noseBlob) { catLayer.px(hx - 2, cy - 2, 4, 3, '#ffd6a5'); catLayer.px(hx - 1, cy - 2, 2, 1, '#fffdf7'); }
        drawCrownAt(cy - 12);
      }

      // ================= 2. 国宝大熊猫 · 滚滚（原版贴图 3× 高清重置！） =================
      else if (meta.specialPanda) {
        s._muzzleCol = '#fcfcfc';
        const w = '#fcfcfc', sh = '#e5e8ec', bk = '#1e1e24', pk = '#ff9ebb';
        // 胖乎乎白肚身 + 经典黑色肩带横贯肩胸 + 粗短黑手臂 + 黑圆脚掌（带粉肉垫，无长猫尾！）
        catLayer.ell(cx, bodyY, 11.2, 8.4, w);
        catLayer.ell(cx, bodyY + 3, 9.0, 5.0, sh);
        catLayer.ell(cx, bodyY + 1, 8.2, 5.2, w);
        // 黑色肩带 + 左右圆润黑手臂
        catLayer.px(cx - 11, bodyY - 6, 22, 4, bk);
        catLayer.ell(cx - 10, bodyY - 1, 3.6, 5.0, bk);
        catLayer.ell(cx + 10 + (pawBat ? 2 : 0), bodyY - 1 + (pawBat ? Math.round(Math.sin(t * 24) * 2) : 0), 3.6, 5.0, bk);
        // 坐姿两只圆黑脚掌 + 粉红熊掌肉垫（摸手手时迅速缩回！）
        const pullL = pawPulling && p.pawPullSide <= 0;
        const pullR = pawPulling && p.pawPullSide >= 0;
        catLayer.ell(cx - (pullL ? 4 : 6), bodyY + (pullL ? 2 : 6), 4.0, 3.0, bk);
        catLayer.ell(cx + (pullR ? 4 : 6), bodyY + (pullR ? 2 : 6), 4.0, 3.0, bk);
        if (!pullL) catLayer.px(cx - 7, bodyY + 6, 2, 2, '#5c5c66');
        if (!pullR) catLayer.px(cx + 5, bodyY + 6, 2, 2, '#5c5c66');

        // 圆润黑熊耳（生气时微压，随头部律动）
        const earOff = angry ? 2 : 0;
        catLayer.ell(hx - 9, cy - 9 + earOff, 3.8, 3.6, bk);
        catLayer.ell(hx + 9, cy - 9 + earOff, 3.8, 3.6, bk);
        // 饱满大圆雪白糯米团脸
        catLayer.ell(hx, cy, 12.6, 10.2, sh);
        catLayer.ell(hx, cy - 0.5, 12.2, 9.6, w);
        // 招牌八字大黑眼圈（柔和倾斜椭圆！）
        catLayer.ell(hx - 5.5, cy, 3.5, 4.2, bk);
        catLayer.ell(hx + 5.5, cy, 3.5, 4.2, bk);
        if (happy || lickChewBlink) {
          catLayer.px(hx - 7, cy, 3, 1, w); catLayer.px(hx - 6, cy - 1, 1, 1, w);
          catLayer.px(hx + 4, cy, 3, 1, w); catLayer.px(hx + 5, cy - 1, 1, 1, w);
        } else if (!blink) {
          if (squintL) {
            catLayer.px(hx - 7, cy - 1, 2, 1, w); catLayer.px(hx - 6, cy, 2, 1, w); catLayer.px(hx - 7, cy + 1, 2, 1, w);
          } else {
            catLayer.px(hx - 5 + gaze, cy - 1, 2, 2, w); catLayer.px(hx - 5 + gaze, cy, 1, 1, '#ced4da');
          }
          if (squintR) {
            catLayer.px(hx + 5, cy - 1, 2, 1, w); catLayer.px(hx + 4, cy, 2, 1, w); catLayer.px(hx + 5, cy + 1, 2, 1, w);
          } else {
            catLayer.px(hx + 4 + gaze, cy - 1, 2, 2, w); catLayer.px(hx + 4 + gaze, cy, 1, 1, '#ced4da');
          }
          if (angry) { catLayer.px(hx - 8, cy - 4, 4, 1, '#3c3c48'); catLayer.px(hx + 4, cy - 4, 4, 1, '#3c3c48'); }
        }
        // 招牌圆圆粉腮红 + 黑三角小鼻 + 萌嘴
        catLayer.px(hx - 10, cy + 3, 3, 2, pk);
        catLayer.px(hx + 7, cy + 3, 3, 2, pk);
        catLayer.px(hx - 2, cy + 2, 4, 2, bk); catLayer.px(hx - 1, cy + 4, 2, 1, bk);
        if (biting) {
          catLayer.px(hx - 2, cy + 5, 4, 3, '#a4161a'); catLayer.px(hx - 2, cy + 5, 1, 1, w); catLayer.px(hx + 1, cy + 5, 1, 1, w);
        } else if (licking || chomping || begMeowing) {
          drawOrganicTongue(hx + (begMeowing ? 0 : facing), cy + 5);
        } else {
          catLayer.px(hx - 3, cy + 5, 2, 1, '#444444'); catLayer.px(hx + 1, cy + 5, 2, 1, '#444444');
        }
        if (noseBlob) { catLayer.px(hx - 2, cy + 1, 4, 3, '#ffd6a5'); catLayer.px(hx - 1, cy + 1, 2, 1, '#fffdf7'); }
        drawCrownAt(cy - 10);
      }

      // ================= 3. 凯蒂猫 Hello Kitty（原版蓝背带裤+红衣+大红蝴蝶结 3× 高清重置！） =================
      else if (meta.specialKitty) {
        s._muzzleCol = '#ffffff';
        const w = '#ffffff', wSh = '#edf0f5', red = '#e63946', blue = '#3a86ff', dBlue = '#2667d4', yel = '#ffd166', bk = '#1d1d24';
        // 招牌红短袖 + 蓝色背带裤 + 两颗金黄圆扣 + 小白圆手 + 小白圆脚（无侧猫尾！）
        catLayer.ell(cx, bodyY + 1, 9.2, 7.6, blue);
        catLayer.px(cx - 8, bodyY - 6, 16, 4, red); // 红色上衣
        catLayer.px(cx - 6, bodyY - 6, 3, 6, blue); // 左蓝背带
        catLayer.px(cx + 3, bodyY - 6, 3, 6, blue); // 右蓝背带
        catLayer.px(cx - 6, bodyY - 1, 2, 2, yel);  // 左黄纽扣
        catLayer.px(cx + 4, bodyY - 1, 2, 2, yel);  // 右黄纽扣
        catLayer.px(cx - 5, bodyY + 4, 10, 2, dBlue);
        // 左右小白手（红袖口！）+ 小白脚（摸手手时迅速缩起！）
        const wave = pawBat ? Math.round(Math.sin(t * 24) * 2) : (happy ? -2 : 0);
        const pullL = pawPulling && p.pawPullSide <= 0;
        const pullR = pawPulling && p.pawPullSide >= 0;
        catLayer.ell(cx - 10, bodyY - 3, 2.5, 2.5, red);
        catLayer.ell(cx - (pullL ? 6 : 11), bodyY - (pullL ? 4 : 1) + wave, 2.4, 2.2, w);
        catLayer.ell(cx + 10, bodyY - 3, 2.5, 2.5, red);
        catLayer.ell(cx + (pullR ? 6 : 11 + (pawBat ? 1 : 0)), bodyY - (pullR ? 4 : 1) + wave, 2.4, 2.2, w);
        catLayer.ell(cx - 4, bodyY + (pullL ? 4 : 7), 3.6, 2.2, w);
        catLayer.ell(cx + 4, bodyY + (pullR ? 4 : 7), 3.6, 2.2, w);

        // 纯白经典三角形猫耳（随头部律动，生气时微压）
        if (angry) {
          catLayer.px(hx - 15, cy - 3, 6, 4, w); catLayer.px(hx + 9, cy - 3, 6, 4, w);
        } else {
          catLayer.tri(hx - 11, cy - 13, hx - 13, cy - 3, hx - 4, cy - 8, w);
          catLayer.tri(hx + 11, cy - 13, hx + 13, cy - 3, hx + 4, cy - 8, w);
        }
        // 标志性略宽椭圆纯白大圆脸
        catLayer.ell(hx, cy + 0.5, 13.2, 9.6, wSh);
        catLayer.ell(hx, cy, 12.8, 9.1, w);
        // 招牌右耳（屏幕右侧）大号经典大红蝴蝶结！
        catLayer.ell(hx + 6, cy - 9, 3.2, 2.6, red);
        catLayer.ell(hx + 11, cy - 7, 3.2, 2.6, red);
        catLayer.ell(hx + 8.5, cy - 8, 2.0, 2.0, '#c1121f');
        catLayer.px(hx + 8, cy - 8, 1, 1, '#ff8fa3');
        catLayer.px(hx + 5, cy - 10, 1, 1, '#ff8fa3');

        // 标志性纯黑椭圆豆豆眼（开心弯眼+粉腮红）+ 金黄椭圆小鼻子 + 3 根经典短胡须
        if (happy || lickChewBlink) {
          catLayer.px(hx - 8, cy, 4, 1, bk); catLayer.px(hx - 7, cy - 1, 2, 1, bk);
          catLayer.px(hx + 4, cy, 4, 1, bk); catLayer.px(hx + 5, cy - 1, 2, 1, bk);
          catLayer.px(hx - 10, cy + 3, 3, 2, '#ff8fab'); catLayer.px(hx + 7, cy + 3, 3, 2, '#ff8fab');
        } else if (blink) {
          catLayer.px(hx - 8, cy, 4, 1, bk); catLayer.px(hx + 4, cy, 4, 1, bk);
        } else {
          if (squintL) {
            catLayer.px(hx - 7, cy - 1, 2, 1, bk); catLayer.px(hx - 6, cy, 2, 1, bk); catLayer.px(hx - 7, cy + 1, 2, 1, bk);
          } else {
            catLayer.px(hx - 7, cy - 1, 2, 3, bk);
          }
          if (squintR) {
            catLayer.px(hx + 5, cy - 1, 2, 1, bk); catLayer.px(hx + 4, cy, 2, 1, bk); catLayer.px(hx + 5, cy + 1, 2, 1, bk);
          } else {
            catLayer.px(hx + 5, cy - 1, 2, 3, bk);
          }
          if (angry) { catLayer.px(hx - 8, cy - 3, 4, 1, bk); catLayer.px(hx + 4, cy - 3, 4, 1, bk); }
        }
        catLayer.px(hx - 1, cy + 2, 3, 2, yel); catLayer.px(hx, cy + 2, 1, 1, '#fff3b0');
        // 经典两侧三根黑胡须
        catLayer.px(hx - 15, cy - 1, 3, 1, bk); catLayer.px(hx - 15, cy + 1, 3, 1, bk); catLayer.px(hx - 14, cy + 3, 3, 1, bk);
        catLayer.px(hx + 12, cy - 1, 3, 1, bk); catLayer.px(hx + 12, cy + 1, 3, 1, bk); catLayer.px(hx + 11, cy + 3, 3, 1, bk);
        if (licking || chomping || begMeowing) {
          drawOrganicTongue(hx + (begMeowing ? 0 : facing), cy + 5);
        } else if (biting) {
          catLayer.px(hx - 2, cy + 5, 4, 2, '#a4161a');
        }
        if (noseBlob) { catLayer.px(hx - 2, cy + 1, 4, 3, '#ffd6a5'); catLayer.px(hx - 1, cy + 1, 2, 1, '#fffdf7'); }
        drawCrownAt(cy - 10);
      }

      // ================= 4. 森林龙猫 Totoro（原版梨形巨肚+头顶嫩叶+月牙斑 3× 高清重置！） =================
      else if (meta.specialTotoro) {
        s._muzzleCol = '#7d858c';
        const g = '#7d858c', hiG = '#9aa2a9', dg = '#5a626a', crm = '#f4f1de', leaf = '#52b788', leaf2 = '#2d6a4f';
        // 一体化梨形巨大毛绒灰身（头与圆滚大肚自然融合，无细脖子、无细长猫尾！）
        catLayer.ell(cx, bodyY - 2, 13.8, 12.2, g);
        catLayer.ell(cx, cy + 1, 11.4, 9.6, g);
        catLayer.ell(cx, cy - 3, 7.5, 3.8, hiG);
        // 标志性高耸长尖耳（生气时向外压斜）
        if (angry) {
          catLayer.tri(cx - 15, cy - 6, cx - 9, cy - 4, cx - 6, cy - 9, g);
          catLayer.tri(cx + 15, cy - 6, cx + 9, cy - 4, cx + 6, cy - 9, g);
        } else {
          catLayer.tri(cx - 7, cy - 17, cx - 9, cy - 5, cx - 4, cy - 7, g);
          catLayer.tri(cx + 7, cy - 17, cx + 9, cy - 5, cx + 4, cy - 7, g);
        }
        // 头顶正中一片翠绿小荷叶！
        catLayer.px(cx - 2, cy - 11, 5, 2, leaf);
        catLayer.px(cx - 1, cy - 12, 4, 1, leaf2);
        catLayer.px(cx, cy - 9, 1, 2, '#6b4c3e');

        // 超大饱满奶油圆肚皮 + 两排招牌深灰 ^ 月牙花纹！
        catLayer.ell(cx, bodyY, 10.6, 8.6, crm);
        // 第一排 3 个月牙斑
        [-6, 0, 6].forEach((ox) => {
          catLayer.px(cx + ox - 1, bodyY - 4, 3, 1, dg);
          catLayer.px(cx + ox - 2, bodyY - 3, 1, 1, dg);
          catLayer.px(cx + ox + 2, bodyY - 3, 1, 1, dg);
        });
        // 第二排 4 个月牙斑
        [-7, -2, 2, 7].forEach((ox) => {
          catLayer.px(cx + ox - 1, bodyY, 2, 1, dg);
          catLayer.px(cx + ox - 2, bodyY + 1, 1, 1, dg);
          catLayer.px(cx + ox + 1, bodyY + 1, 1, 1, dg);
        });
        // 两侧圆润短臂 + 底部深灰小熊爪
        catLayer.ell(cx - 12, bodyY - 2, 2.8, 5.2, dg);
        catLayer.ell(cx + 12 + (pawBat ? 1 : 0), bodyY - 2 + (pawBat ? Math.round(Math.sin(t * 24) * 2) : 0), 2.8, 5.2, dg);
        catLayer.px(cx - 7, bodyY + 8, 5, 2, dg);
        catLayer.px(cx + 2, bodyY + 8, 5, 2, dg);

        // 宽间距大圆白眼 + 小黑瞳 + 经典宽扁灰鼻 + 左右 3 根长胡须（随舔舐微探！）
        const tHx = Math.round((cx + hx) * 0.5);
        if (happy || lickChewBlink) {
          catLayer.px(tHx - 8, cy - 1, 4, 1, '#1d1d24'); catLayer.px(tHx - 7, cy - 2, 2, 1, '#1d1d24');
          catLayer.px(tHx + 4, cy - 1, 4, 1, '#1d1d24'); catLayer.px(tHx + 5, cy - 2, 2, 1, '#1d1d24');
          catLayer.px(tHx - 10, cy + 2, 3, 2, '#ff8fab'); catLayer.px(tHx + 7, cy + 2, 3, 2, '#ff8fab');
        } else if (blink) {
          catLayer.px(tHx - 8, cy - 1, 4, 1, '#1d1d24'); catLayer.px(tHx + 4, cy - 1, 4, 1, '#1d1d24');
        } else {
          if (squintL) {
            catLayer.px(tHx - 8, cy - 2, 2, 1, '#1d1d24'); catLayer.px(tHx - 7, cy - 1, 2, 1, '#1d1d24'); catLayer.px(tHx - 8, cy, 2, 1, '#1d1d24');
            catLayer.px(tHx - 9, cy + 2, 2, 1, '#ff8fab');
          } else {
            catLayer.ell(tHx - 6.5, cy - 1, 2.5, 2.5, '#ffffff');
            catLayer.px(tHx - 7 + gaze, cy - 2, 2, 2, '#111111');
          }
          if (squintR) {
            catLayer.px(tHx + 6, cy - 2, 2, 1, '#1d1d24'); catLayer.px(tHx + 5, cy - 1, 2, 1, '#1d1d24'); catLayer.px(tHx + 6, cy, 2, 1, '#1d1d24');
            catLayer.px(tHx + 7, cy + 2, 2, 1, '#ff8fab');
          } else {
            catLayer.ell(tHx + 6.5, cy - 1, 2.5, 2.5, '#ffffff');
            catLayer.px(tHx + 6 + gaze, cy - 2, 2, 2, '#111111');
          }
          if (angry) { catLayer.px(tHx - 9, cy - 4, 4, 1, '#1d1d24'); catLayer.px(tHx + 5, cy - 4, 4, 1, '#1d1d24'); }
        }
        catLayer.px(tHx - 2, cy, 4, 2, '#222222'); catLayer.px(tHx - 1, cy + 2, 2, 1, '#222222');
        catLayer.px(tHx - 15, cy, 4, 1, '#2b211e'); catLayer.px(tHx - 15, cy + 2, 4, 1, '#2b211e'); catLayer.px(tHx - 14, cy + 4, 3, 1, '#2b211e');
        catLayer.px(tHx + 11, cy, 4, 1, '#2b211e'); catLayer.px(tHx + 11, cy + 2, 4, 1, '#2b211e'); catLayer.px(tHx + 11, cy + 4, 3, 1, '#2b211e');
        if (biting) {
          catLayer.px(tHx - 4, cy + 3, 8, 3, '#ffffff');
          catLayer.px(tHx - 2, cy + 3, 1, 3, '#222'); catLayer.px(tHx + 1, cy + 3, 1, 3, '#222');
        } else if (licking || chomping || begMeowing) {
          drawOrganicTongue(tHx + (begMeowing ? 0 : facing), cy + 3);
        } else {
          catLayer.px(tHx - 3, cy + 3, 6, 1, '#2b211e');
        }
        if (noseBlob) { catLayer.px(tHx - 2, cy - 1, 4, 3, '#ffd6a5'); catLayer.px(tHx - 1, cy - 1, 2, 1, '#fffdf7'); }
        drawCrownAt(cy - 13);
      }

      // ================= 5. 经典加菲猫（半睁大白死鱼眼+奶油胖嘴套 3× 高清重置！） =================
      else if (meta.specialGarfield) {
        s._muzzleCol = '#ffdd99';
        const org = '#f77f00', hiO = '#ff9f1c', dk = '#2b211e', crm = '#ffdd99', pk = '#ff8fab';
        if (!isStrip) {
          if (tailWhipping) {
            const wx = floorWhipSnap * 17;
            catLayer.ell(cx + wx * 0.45, bodyY + 6, 4.2, 2.2, org);
            catLayer.ell(cx + wx * 0.78, bodyY + 6.4, 3.6, 2.1, dk);
            catLayer.ell(cx + wx, bodyY + 5.6, 3.2, 2.0, org);
          } else {
            catLayer.ell(cx + 11, bodyY + 1, 5, 3, org);
            catLayer.ell(cx + 14 + tailSw * 0.4, bodyY - 3, 3, 4.2, dk);
          }
        }
        catLayer.ell(cx, bodyY, 11.0, 8.2, org);
        catLayer.px(cx - 7, bodyY - 3, 4, 2, dk); catLayer.px(cx + 4, bodyY - 3, 4, 2, dk);
        catLayer.ell(cx, bodyY + 2, 7.2, 5.2, hiO);
        const pullL = pawPulling && p.pawPullSide <= 0;
        const pullR = pawPulling && p.pawPullSide >= 0;
        catLayer.px(cx - 6, bodyY + (pullL ? 2 : 6), 4, 3, org);
        catLayer.px(cx + 2, bodyY + (pullR ? 2 : 6), 4, 3, org);
        if (angry) { catLayer.px(hx - 15, cy - 3, 6, 4, org); catLayer.px(hx + 9, cy - 3, 6, 4, org); }
        else { catLayer.tri(hx - 10, cy - 13, hx - 12, cy - 3, hx - 3, cy - 7, org); catLayer.tri(hx + 10, cy - 13, hx + 12, cy - 3, hx + 3, cy - 7, org); }
        catLayer.ell(hx, cy, 12.2, 9.6, org);
        // 招牌左右紧挨的超大白死鱼眼 + 厚重橘色半遮眼皮！
        if (happy || lickChewBlink) {
          catLayer.px(hx - 8, cy - 1, 5, 1, dk); catLayer.px(hx + 3, cy - 1, 5, 1, dk);
          catLayer.px(hx - 10, cy + 3, 3, 2, pk); catLayer.px(hx + 7, cy + 3, 3, 2, pk);
        } else {
          const lidH = angry ? 2 : 3;
          if (squintL) {
            catLayer.px(hx - 6, cy - 2, 2, 1, dk); catLayer.px(hx - 5, cy - 1, 2, 1, dk); catLayer.px(hx - 6, cy, 2, 1, dk);
          } else {
            catLayer.ell(hx - 4.2, cy - 2, 4.0, 4.2, '#ffffff');
            catLayer.px(hx - 4 + gaze, cy - 2, 2, 3, dk);
            catLayer.px(hx - 8, cy - 6, 8, lidH, org);
            catLayer.px(hx - 8, cy - 6 + lidH, 8, 1, dk);
          }
          if (squintR) {
            catLayer.px(hx + 4, cy - 2, 2, 1, dk); catLayer.px(hx + 3, cy - 1, 2, 1, dk); catLayer.px(hx + 4, cy, 2, 1, dk);
          } else {
            catLayer.ell(hx + 4.2, cy - 2, 4.0, 4.2, '#ffffff');
            catLayer.px(hx + 3 + gaze, cy - 2, 2, 3, dk);
            catLayer.px(hx, cy - 6, 8, lidH, org);
            catLayer.px(hx, cy - 6 + lidH, 8, 1, dk);
          }
        }
        // 超圆润奶油胖双颊嘴套 + 粉圆鼻
        catLayer.ell(hx - 4, cy + 4, 5.2, 3.6, crm);
        catLayer.ell(hx + 4, cy + 4, 5.2, 3.6, crm);
        catLayer.ell(hx, cy + 2, 2.2, 1.6, pk);
        if (biting) { catLayer.px(hx - 3, cy + 5, 6, 3, '#a4161a'); catLayer.px(hx - 2, cy + 5, 1, 1, '#fff'); catLayer.px(hx + 1, cy + 5, 1, 1, '#fff'); }
        else if (licking || chomping || begMeowing) { drawOrganicTongue(hx + (begMeowing ? 0 : facing), cy + 5); }
        else { catLayer.px(hx - 4, cy + 6, 8, 1, dk); }
        if (noseBlob) { catLayer.px(hx - 2, cy + 1, 4, 3, '#ffd6a5'); }
        drawCrownAt(cy - 10);
      }

      // ================= 6. 普通猫 + 仙女布偶 + 招财 + 罗小黑 + 露娜 + 小起 + 汤姆（全品种高清重制！） =================
      else {
        let body = pal.body || '#f4a261';
        let stripe = pal.stripe || shadeHex(body, -36);
        let belly = pal.belly || '#fff3d6';
        let ear = pal.ear || '#ffafcc';
        let nose = pal.nose || '#f2798f';
        let eyeL = cat.oddEyes ? '#38b6ff' : (pal.eye || '#1a1412');
        let eyeR = cat.oddEyes ? '#ffd166' : (pal.eye || '#1a1412');
        let useColoredEye = Boolean(cat.oddEyes || bid === 'ragdoll' || bid === 'siamese' || bid === 'british' || bid === 'russian_blue' || bid === 'black' || bid === 'tuxedo' || meta.specialXiaohei || meta.specialLuna || meta.specialTom);

        if (meta.specialXiaohei) { body = '#1e1e26'; stripe = '#323242'; belly = '#272732'; ear = '#3c3c48'; eyeL = '#70e000'; eyeR = '#70e000'; useColoredEye = true; }
        else if (meta.specialLuna) { body = '#23203b'; stripe = '#3a3461'; belly = '#2d294d'; ear = '#9d4edd'; eyeL = '#e63946'; eyeR = '#e63946'; useColoredEye = true; }
        else if (meta.specialManeki) { body = '#fffdf7'; stripe = '#f77f00'; belly = '#ffffff'; ear = '#ffafcc'; nose = '#e63946'; useColoredEye = false; }
        else if (meta.specialChi) { body = '#c8ccd0'; stripe = '#5c636a'; belly = '#ffffff'; ear = '#ff9ebb'; nose = '#ff9ebb'; useColoredEye = false; }

        const hi = shadeHex(body, 22);
        const isCalico = bid === 'calico';
        const isRagdoll = bid === 'ragdoll';
        const isSiamese = bid === 'siamese';
        const isTuxedo = bid === 'tuxedo';
        const isBaby = Boolean(cat.isBaby || meta.specialChi);
        s._muzzleCol = isRagdoll ? '#ffffff' : (isSiamese ? stripe : (isCalico || meta.specialManeki ? body : belly));

        const hCy = isBaby ? cy + 3 : cy;
        const bY = isBaby ? bodyY + 2 : bodyY;
        const headRx = isBaby ? 10.4 : 12.2;
        const headRy = isBaby ? 8.6 : 9.8;
        const bodyRx = isBaby ? 8.4 : 10.2;
        const bodyRy = isBaby ? 6.2 : 7.5;

        // 尾巴（喂猫条时绕反方向；烦躁甩尾时尾巴压低平贴地面左右啪啪扫地，绝不翘着甩！）
        const tailCol = (isRagdoll || isSiamese) ? stripe : body;
        const tailLeft = isStrip && facing >= 0;
        if (tailWhipping && !isStrip) {
          const wx = floorWhipSnap * 17.5;
          catLayer.ell(cx + wx * 0.42, bY + 5.6, isRagdoll ? 4.6 : 3.8, 2.3, tailCol);
          catLayer.ell(cx + wx * 0.74, bY + 6.4, isRagdoll ? 4.0 : 3.4, 2.2, stripe);
          catLayer.ell(cx + wx, bY + 5.5 + Math.abs(floorWhipSnap) * 0.8, isRagdoll ? 3.5 : 3.0, 2.1, tailCol);
        } else if (tailLeft) {
          catLayer.ell(cx - 10, bY + 1, isRagdoll ? 5.5 : 4.5, isRagdoll ? 3.5 : 2.8, tailCol);
          catLayer.ell(cx - 13 - tailSw * 0.4, bY - 3, isRagdoll ? 3.5 : 2.8, 4.2, stripe);
          catLayer.ell(cx - 12 - tailSw, bY - 7, 3.0, 2.5, tailCol);
        } else {
          catLayer.ell(cx + 11, bY + 1, isRagdoll ? 6.0 : 5.0, isRagdoll ? 3.8 : 3.0, tailCol);
          catLayer.ell(cx + 14 + tailSw * 0.5, bY - 3, isRagdoll ? 3.8 : 3.0, 4.6, stripe);
          catLayer.ell(cx + 13 + tailSw, bY - 7, 3.2, 2.6, tailCol);
        }

        // 身体（半站立抱猫条时躯干自然直立拉长！）+ 蓬松白围脖
        catLayer.ell(cx, bY, bodyRx - standLift * 0.2, bodyRy + standLift * 0.65, body);
        if (isCalico) {
          catLayer.ell(cx + 5, bY - 1, 4.5, 4, '#e76f51');
          catLayer.ell(cx - 5, bY + 1, 4, 3.5, '#3d405b');
        }
        catLayer.ell(cx, bY + 1, bodyRx * 0.65, bodyRy * 0.74, belly);
        if (isRagdoll) {
          // 仙女布偶专属蓬松纯白大围脖！
          catLayer.ell(cx, bY - 4, 9.2, 4.2, '#ffffff');
          catLayer.tri(cx - 4, bY - 2, cx, bY + 3, cx + 4, bY - 2, '#ffffff');
        }

        // 招财猫专属：红项圈金铃 + 胸口大金判 + 从肩部自然连出抬起挥舞的招财右臂（绝不断手！）
        if (meta.specialManeki) {
          catLayer.px(cx - 7, bY - 6, 14, 2, '#e63946');
          catLayer.px(cx - 1, bY - 5, 3, 2, '#ffd166');
          catLayer.ell(cx, bY + 1, 4.5, 4.8, '#ffd166');
          catLayer.px(cx - 1, bY - 1, 2, 4, '#d4822a');
          const mWave = Math.sin(t * 6.5) * 1.25;
          catLayer.ell(cx - 9, bY - 1, 3.8, 3.6, '#fffdf7');               // 肩部紧连身躯
          catLayer.ell(cx - 11, bY - 3 + mWave * 0.4, 3.2, 3.2, '#fffdf7'); // 曲肘过渡不断开
          catLayer.ell(cx - 11, bY - 6 + mWave, 3.0, 2.8, '#fffdf7');       // 招财小爪尖轻轻点挥
          catLayer.px(cx - 12, bY - 7 + Math.round(mWave), 2, 2, '#ff9ebb');
        }

        // 前爪（暹罗深巧爪、普通白/粉肉垫爪；摸手手时嗖地把爪子抽走藏进胸前！）
        const pawCol = isSiamese ? stripe : belly;
        const pullL = pawPulling && p.pawPullSide <= 0;
        const pullR = pawPulling && p.pawPullSide >= 0;
        if (pullL) {
          catLayer.px(cx - 5, bY, 4, 3, pawCol);
        } else {
          catLayer.px(cx - 6, bY + 5, 4, 3, pawCol);
          if (!isSiamese) catLayer.px(cx - 5, bY + 7, 2, 1, '#ffafcc');
        }
        if (pullR) {
          catLayer.px(cx + 1, bY, 4, 3, pawCol);
        } else {
          catLayer.px(cx + 2, bY + 5, 4, 3, pawCol);
          if (!isSiamese) catLayer.px(cx + 3, bY + 7, 2, 1, '#ffafcc');
        }
        if (pawBat) {
          const bat = Math.round(Math.sin(t * 26) * 2);
          catLayer.px(cx + 7, bY - 4 + bat, 7, 4, body);
          catLayer.px(cx + 12, bY - 3 + bat, 2, 2, pawCol);
        }

        // 耳朵（招财三花耳 / 布偶海豹棕柔耳 / 暹罗巧耳 / 飞机耳，随头部律动）
        const earL = (isRagdoll || isSiamese) ? stripe : (meta.specialManeki ? '#f77f00' : (isCalico ? '#e76f51' : body));
        const earR = (isRagdoll || isSiamese) ? stripe : (meta.specialManeki ? '#2b211e' : (isCalico ? '#3d405b' : body));
        if (angry) {
          catLayer.px(hx - headRx - 3, hCy - 3, 6, 4, earL);
          catLayer.px(hx + headRx - 3, hCy - 3, 6, 4, earR);
        } else {
          const drop = (happy || lickChewBlink) ? 1 : 0;
          catLayer.tri(hx - 10, hCy - 13 + drop, hx - 12, hCy - 3, hx - 3, hCy - 7, earL);
          catLayer.px(hx - 10, hCy - 9 + drop, 3, 4, ear);
          catLayer.tri(hx + 10, hCy - 13 + drop, hx + 12, hCy - 3, hx + 3, hCy - 7, earR);
          catLayer.px(hx + 7, hCy - 9 + drop, 3, 4, ear);
        }

        // 大圆脸
        catLayer.ell(hx, hCy, headRx, headRy, body);
        catLayer.ell(hx, hCy - 4, headRx * 0.65, headRy * 0.36, hi);
        if (isRagdoll) {
          catLayer.px(hx - 13, hCy + 1, 2, 3, '#ffffff');
          catLayer.px(hx + 11, hCy + 1, 2, 3, '#ffffff');
          catLayer.tri(hx - 11, hCy - 5, hx - 4, hCy - 8, hx - 10, hCy + 1, '#a99382');
          catLayer.tri(hx + 11, hCy - 5, hx + 4, hCy - 8, hx + 10, hCy + 1, '#a99382');
          catLayer.tri(hx, hCy - 5, hx - 8, hCy + 8, hx + 8, hCy + 8, '#ffffff');
        } else if (isSiamese) {
          catLayer.ell(hx, hCy + 1, 6.2, 4.6, stripe);
        } else if (isCalico) {
          catLayer.ell(hx - 7, hCy - 5, 5.5, 4.2, '#e76f51');
          catLayer.ell(hx + 7, hCy - 4, 5.2, 4.2, '#3d405b');
        } else if (meta.specialManeki) {
          catLayer.ell(hx - 8, hCy - 5, 4.5, 3.8, '#f77f00');
          catLayer.ell(hx + 8, hCy - 4, 4.5, 3.8, '#2b211e');
        } else if (isTuxedo) {
          catLayer.tri(hx, hCy - 1, hx - 8, hCy + 9, hx + 8, hCy + 9, belly);
        } else if (meta.specialLuna) {
          catLayer.px(hx - 2, hCy - 7, 4, 3, '#ffd60a');
          catLayer.px(hx - 1, hCy - 7, 2, 2, body);
        } else {
          catLayer.px(hx - 3, hCy - 9, 2, 3, stripe);
          catLayer.px(hx, hCy - 10, 1, 4, stripe);
          catLayer.px(hx + 2, hCy - 9, 2, 3, stripe);
          catLayer.ell(hx, hCy + 4, 6, 3.5, belly);
        }

        // 眼睛（布偶深海蓝星光美瞳 / 罗小黑发光翠绿眼 / 露娜红眸 / 豆豆眼；咬进嘴时靠近猫条侧用力闭眼「< / >」！）
        if (happy || lickChewBlink) {
          catLayer.px(hx - 8, hCy, 4, 1, '#1a1412'); catLayer.px(hx - 7, hCy - 1, 2, 1, '#1a1412');
          catLayer.px(hx + 4, hCy, 4, 1, '#1a1412'); catLayer.px(hx + 5, hCy - 1, 2, 1, '#1a1412');
          catLayer.px(hx - 10, hCy + 3, 3, 2, '#ff758f'); catLayer.px(hx + 7, hCy + 3, 3, 2, '#ff758f');
        } else if (blink) {
          catLayer.px(hx - 8, hCy, 4, 1, '#1a1412'); catLayer.px(hx + 4, hCy, 4, 1, '#1a1412');
        } else if (isRagdoll) {
          if (squintL) {
            catLayer.px(hx - 8, hCy - 2, 2, 1, '#1a1412'); catLayer.px(hx - 7, hCy - 1, 2, 1, '#1a1412'); catLayer.px(hx - 8, hCy, 2, 1, '#1a1412');
            catLayer.px(hx - 9, hCy + 2, 2, 1, '#ff8fab');
          } else {
            catLayer.px(hx - 8, hCy - 2, 4, 4, '#0077b6'); catLayer.px(hx - 7, hCy, 2, 2, '#72d4ff');
            catLayer.px(hx - 7 + gaze, hCy - 1, 2, 2, '#0b1d2e'); catLayer.px(hx - 8 + gaze, hCy - 2, 1, 1, '#ffffff');
          }
          if (squintR) {
            catLayer.px(hx + 6, hCy - 2, 2, 1, '#1a1412'); catLayer.px(hx + 5, hCy - 1, 2, 1, '#1a1412'); catLayer.px(hx + 6, hCy, 2, 1, '#1a1412');
            catLayer.px(hx + 7, hCy + 2, 2, 1, '#ff8fab');
          } else {
            catLayer.px(hx + 4, hCy - 2, 4, 4, '#0077b6'); catLayer.px(hx + 5, hCy, 2, 2, '#72d4ff');
            catLayer.px(hx + 5 + gaze, hCy - 1, 2, 2, '#0b1d2e'); catLayer.px(hx + 4 + gaze, hCy - 2, 1, 1, '#ffffff');
          }
          if (angry) { catLayer.px(hx - 8, hCy - 4, 4, 1, '#1a1412'); catLayer.px(hx + 4, hCy - 4, 4, 1, '#1a1412'); }
        } else {
          const cL = useColoredEye ? eyeL : '#1a1412';
          const cR = useColoredEye ? eyeR : '#1a1412';
          if (squintL) {
            catLayer.px(hx - 7, hCy - 2, 2, 1, '#1a1412'); catLayer.px(hx - 6, hCy - 1, 2, 1, '#1a1412'); catLayer.px(hx - 7, hCy, 2, 1, '#1a1412');
            catLayer.px(hx - 9, hCy + 2, 2, 1, '#ff8fab');
          } else {
            catLayer.px(hx - 7, hCy - 2, 3, 4, cL);
            if (useColoredEye) catLayer.px(hx - 6 + gaze, hCy - 1, 1, 3, '#111');
            catLayer.px(hx - 7 + gaze, hCy - 2, 1, 1, '#ffffff');
          }
          if (squintR) {
            catLayer.px(hx + 5, hCy - 2, 2, 1, '#1a1412'); catLayer.px(hx + 4, hCy - 1, 2, 1, '#1a1412'); catLayer.px(hx + 5, hCy, 2, 1, '#1a1412');
            catLayer.px(hx + 7, hCy + 2, 2, 1, '#ff8fab');
          } else {
            catLayer.px(hx + 4, hCy - 2, 3, 4, cR);
            if (useColoredEye) catLayer.px(hx + 5 + gaze, hCy - 1, 1, 3, '#111');
            catLayer.px(hx + 4 + gaze, hCy - 2, 1, 1, '#ffffff');
          }
          if (angry) {
            catLayer.px(hx - 8, hCy - 4, 4, 1, '#1a1412');
            catLayer.px(hx + 4, hCy - 4, 4, 1, '#1a1412');
          }
        }

        // 小鼻子 + 嘴巴（自然卷舌舔 / 伸头一咬 / 眼巴巴喵呜叫！）
        catLayer.px(hx - 1, hCy + 2, 2, 1, nose);
        if (biting) {
          catLayer.px(hx - 2, hCy + 4, 4, 3, '#a4161a');
          catLayer.px(hx - 2, hCy + 4, 1, 1, '#ffffff'); catLayer.px(hx + 1, hCy + 4, 1, 1, '#ffffff');
        } else if (licking || chomping || begMeowing) {
          drawOrganicTongue(hx + (begMeowing ? 0 : facing), hCy + 4);
        } else {
          catLayer.px(hx - 2, hCy + 4, 2, 1, '#4a2e28');
          catLayer.px(hx + 1, hCy + 4, 2, 1, '#4a2e28');
        }
        if (noseBlob) { catLayer.px(hx - 2, hCy + 1, 4, 3, '#ffd6a5'); catLayer.px(hx - 1, hCy + 1, 2, 1, '#fffdf7'); }
        drawCrownAt(hCy - headRy);

        // 罗小黑身边永驻的两只蹦跶小黑咻！
        if (meta.specialXiaohei) {
          const h1 = Math.round(Math.sin(t * 5) * 2);
          const h2 = Math.round(Math.cos(t * 5.5) * 2);
          catLayer.ell(cx - 16, hCy + 2 + h1, 2.8, 2.8, '#1e1e26');
          catLayer.px(cx - 17, hCy + 1 + h1, 2, 2, '#ffffff');
          if (!isStrip) {
            catLayer.ell(cx + 16, hCy + 5 + h2, 2.8, 2.8, '#1e1e26');
            catLayer.px(cx + 15, hCy + 4 + h2, 2, 2, '#ffffff');
          }
        }
      }

      // 脏污毛发暗沉（仅作用于猫体像素，绝不糊掉 1px 黑色像素描边！）
      const dirt = Number.isFinite(cat.dirtiness) ? cat.dirtiness : 0;
      catLayer.applyDirtTint(dirt);

      // 一次性合成到主画布（带经典 4 邻域 1px 深炭黑像素描边！）
      catLayer.blitOutlined(ctx, '#1a1412');

      // 较脏微尘点 / 淋湿水滴 / 愤怒标志
      if (dirt >= 60) {
        px(cx - 8, cy - 5, 1, 1, 'rgba(116, 94, 78, 0.9)');
        px(cx + 6, bodyY + 1, 1, 1, 'rgba(116, 94, 78, 0.9)');
      }
      const wet = Number.isFinite(cat.wetness) ? cat.wetness : 0;
      if (wet >= 35) {
        const dOff = Math.floor(t * 7) % 4;
        px(cx - 10, cy + 4 + dOff, 1, 2, '#90e0ef');
        px(cx + 9, cy + 2 + ((dOff + 2) % 4), 1, 2, '#48cae4');
      }
      if (tailWhipping && !isStrip && Math.abs(floorWhipSnap) > 0.65) {
        // 💢 尾巴在地上左右拍打的地面尘星与速度线！
        const sgn = floorWhipSnap >= 0 ? 1 : -1;
        const tipX = Math.round(cx + floorWhipSnap * 17.5);
        px(tipX + sgn * 3, bodyY + 4, 2, 1, '#ffe6a7');
        px(tipX + sgn * 4, bodyY + 6, 1, 1, '#ff8fab');
        px(tipX - sgn * 2, bodyY + 8, 2, 1, 'rgba(255, 230, 167, 0.7)');
      }
      if (pawPulling) {
        // 🐾 抽走手手的白色嗖嗖速度残影！
        const sx = p.pawPullSide < 0 ? cx - 6 : (p.pawPullSide > 0 ? cx + 3 : cx - 2);
        px(sx, bodyY + 5, 1, 2, '#fffdf7');
        px(sx + 2, bodyY + 4, 1, 2, '#ffe6a7');
      }
      if (angry) {
        px(cx + 10, cy - 11, 4, 4, '#ff4d6d');
        px(cx + 11, cy - 10, 2, 2, '#2f201b');
      }
    }

    /** 🤸 推倒露肚皮姿态（自然微歪头仰躺，头身同轴绝不 90° 扭头！支持高亲密敞肚踩奶 + 低亲密抱脚兔踢 + 摸手抽走 + 贴地左右甩尾！） */
    function drawPushedOverCat(cat) {
      const pal = cat.palette || { body: '#f4a261', stripe: '#c9712e', belly: '#fff3d6', ear: '#ffafcc', eye: '#1a1412' };
      const meta = cat.breedMeta || {};
      const bid = cat.breedId || '';
      const t = state.t;
      const p = state.pet;
      const kicking = p.bunnyKickTimer > 0;
      const pawPulling = p.pawPullTimer > 0;
      const tailWhipping = p.tailWhipTimer > 0 || kicking || p.biteTimer > 0;
      const happy = !kicking && !tailWhipping && !pawPulling && (p.happyPulse > 0 || p.finished);
      const blink = !kicking && !happy && !tailWhipping && (Math.floor(t * 2.2) % 8 === 0);
      const bob = Math.round(Math.sin(t * 2.6) * 0.5);
      const floorWhipSnap = tailWhipping ? Math.tanh(Math.sin(t * 14.5) * 2.2) : 0;

      // 俯视整张大号圆角软垫（从上往下看猫猫整只平躺在软垫上 + 贴垫接触阴影！）
      px(7, 8, 44, 42, 'rgba(20, 11, 8, 0.42)');
      px(6, 7, 44, 42, '#633e32');
      px(7, 6, 42, 44, '#633e32');
      px(7, 7, 42, 42, '#8d5b4c');
      px(10, 10, 36, 36, '#b57b66');
      px(11, 10, 34, 2, '#cf9880');
      px(11, 44, 34, 2, '#9a6554');
      // 软垫四角绗缝小走线细节，强化俯视平面感
      px(12, 12, 2, 1, '#d9a790'); px(12, 12, 1, 2, '#d9a790');
      px(42, 12, 2, 1, '#d9a790'); px(43, 12, 1, 2, '#d9a790');
      px(12, 43, 2, 1, '#9a6554'); px(12, 42, 1, 2, '#9a6554');
      px(42, 43, 2, 1, '#9a6554'); px(43, 42, 1, 2, '#9a6554');
      // 猫猫躺垫接触阴影（头下 + 背下 + 臀下，牢牢贴在垫面上！）
      ctx.fillStyle = 'rgba(38, 21, 15, 0.32)';
      ctx.beginPath(); ctx.ellipse(24, 20, 11, 8.5, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(29, 32.5, 11.8, 10, 0, 0, Math.PI * 2); ctx.fill();

      let body = pal.body || '#f4a261';
      let stripe = pal.stripe || shadeHex(body, -36);
      let belly = pal.belly || '#fff3d6';
      let ear = pal.ear || '#ffafcc';
      let nose = pal.nose || '#f2798f';
      let pawCol = bid === 'siamese' ? stripe : belly;
      let padCol = bid === 'siamese' ? '#6b4c3e' : '#ff9ebb';
      let eyeL = cat.oddEyes ? '#38b6ff' : (pal.eye || '#1a1412');
      let eyeR = cat.oddEyes ? '#ffd166' : (pal.eye || '#1a1412');
      let useColoredEye = Boolean(cat.oddEyes || bid === 'ragdoll' || bid === 'siamese' || bid === 'british' || bid === 'russian_blue' || bid === 'black' || bid === 'tuxedo' || meta.specialXiaohei || meta.specialLuna);
      const isRagdoll = bid === 'ragdoll';
      const isCalico = bid === 'calico';

      if (meta.specialDora) { body = '#1e96fc'; stripe = '#1076d1'; belly = '#ffffff'; ear = '#1e96fc'; nose = '#e63946'; pawCol = '#ffffff'; padCol = '#e9ecef'; }
      else if (meta.specialPanda) { body = '#fcfcfc'; stripe = '#1e1e24'; belly = '#ffffff'; ear = '#1e1e24'; nose = '#1e1e24'; pawCol = '#1e1e24'; padCol = '#5c5c66'; }
      else if (meta.specialKitty) { body = '#ffffff'; stripe = '#3a86ff'; belly = '#3a86ff'; ear = '#ffffff'; nose = '#ffd166'; pawCol = '#ffffff'; }
      else if (meta.specialTotoro) { body = '#7d858c'; stripe = '#5a626a'; belly = '#f4f1de'; ear = '#7d858c'; nose = '#222222'; pawCol = '#5a626a'; padCol = '#444'; }
      else if (meta.specialGarfield) { body = '#f77f00'; stripe = '#2b211e'; belly = '#ff9f1c'; ear = '#f77f00'; nose = '#ff8fab'; pawCol = '#f77f00'; }
      else if (meta.specialXiaohei) { body = '#1e1e26'; stripe = '#323242'; belly = '#272732'; ear = '#3c3c48'; eyeL = '#70e000'; eyeR = '#70e000'; useColoredEye = true; pawCol = '#1e1e26'; }
      else if (meta.specialLuna) { body = '#23203b'; stripe = '#3a3461'; belly = '#2d294d'; ear = '#9d4edd'; eyeL = '#e63946'; eyeR = '#e63946'; useColoredEye = true; pawCol = '#23203b'; }
      else if (meta.specialManeki) { body = '#fffdf7'; stripe = '#f77f00'; belly = '#ffffff'; nose = '#e63946'; pawCol = '#ffffff'; }
      else if (meta.specialChi) { body = '#c8ccd0'; stripe = '#5c636a'; belly = '#ffffff'; nose = '#ff9ebb'; pawCol = '#ffffff'; }

      // 自然 ~20° 微斜仰躺轴线：头在上方偏左 (23, 18) → 顺滑连到居中软肚皮 (28, 31) → 后腿在下两侧，绝无 90° 扭头！
      const hx = 23;
      const hy = 18 + bob + (kicking ? (Math.floor(t * 14) % 2) : 0);
      const bx = 28;
      const by = 31 + Math.round(bob * 0.5);

      catLayer.clear();

      // 1) 尾巴平贴在地面上：平静时轻搭右地面，摸到不该摸的地方则在地上左右来回猛甩！
      if (!meta.specialDora && !meta.specialPanda && !meta.specialKitty && !meta.specialTotoro) {
        const tCol = (isRagdoll || bid === 'siamese') ? stripe : body;
        if (tailWhipping) {
          const wx = floorWhipSnap * 18.5;
          catLayer.ell(bx + wx * 0.42, 41.5, 4.2, 2.2, tCol);
          catLayer.ell(bx + wx * 0.74, 42.3, 3.6, 2.1, stripe);
          catLayer.ell(bx + wx, 41.6 + Math.abs(floorWhipSnap) * 0.7, 3.2, 2.0, tCol);
        } else {
          const calmTw = Math.round(Math.sin(t * 3.5) * 1.4);
          catLayer.ell(bx + 10, 41.2, 4.5, 2.3, tCol);
          catLayer.ell(bx + 15, 41.8, 3.6, 2.1, stripe);
          catLayer.ell(bx + 18 + calmTw, 41.0, 3.0, 2.0, tCol);
        }
      }

      // 2) 仰躺露出的软乎乎大肚皮身体（自然衔接微歪的头颈！）
      catLayer.ell(25.5, 24.5, 7.2, 5.2, body); // 顺滑脖肩过渡
      catLayer.ell(bx, by, 10.6, 9.4, body);
      if (isCalico) {
        catLayer.ell(bx - 6, by + 2, 4.2, 3.8, '#e76f51');
        catLayer.ell(bx + 6, by + 1, 4.2, 3.8, '#3d405b');
      }
      if (meta.specialPanda) {
        catLayer.px(bx - 10, by - 7, 20, 4, '#1e1e24');
      }
      if (meta.specialKitty) {
        catLayer.px(bx - 8, by - 7, 16, 4, '#e63946');
      }
      // 软乎乎大肚皮核心区域
      catLayer.ell(bx, by + 0.5, 7.4, 6.8, belly);
      if (meta.specialDora) {
        catLayer.px(bx - 4, by, 8, 1, '#5c677d');
        catLayer.ell(bx, by + 2, 4.0, 2.6, '#e9ecef');
        catLayer.px(bx - 7, by - 8, 14, 2, '#e63946');
        catLayer.ell(bx - 1, by - 6, 2.0, 2.0, '#ffd166');
      } else if (meta.specialTotoro) {
        [-4, 0, 4].forEach((ox) => {
          catLayer.px(bx + ox - 1, by - 2, 3, 1, '#5a626a');
          catLayer.px(bx + ox - 1, by + 2, 3, 1, '#5a626a');
        });
      } else if (meta.specialKitty) {
        catLayer.px(bx - 5, by - 2, 2, 2, '#ffd166');
        catLayer.px(bx + 3, by - 2, 2, 2, '#ffd166');
      } else if (meta.specialManeki) {
        catLayer.ell(bx, by, 3.8, 4.2, '#ffd166');
        catLayer.px(bx - 1, by - 1, 2, 3, '#d4822a');
      }

      // 3) 微微歪着的小脑袋（左耳略低、右耳略高，约 20° 自然倾角顺着脊柱躺下！）
      if (!meta.specialDora) {
        if (meta.specialPanda) {
          catLayer.ell(hx - 8, hy - 6 + (kicking ? 2 : 0), 3.3, 3.1, '#1e1e24');
          catLayer.ell(hx + 6, hy - 8 + (kicking ? 2 : 0), 3.3, 3.1, '#1e1e24');
        } else if (kicking || tailWhipping) {
          catLayer.px(hx - 14, hy - 2, 5, 3, isRagdoll ? stripe : body);
          catLayer.px(hx + 7, hy - 5, 5, 3, isRagdoll ? stripe : body);
        } else {
          const eCol = (isRagdoll || bid === 'siamese') ? stripe : body;
          catLayer.tri(hx - 10, hy - 8, hx - 10, hy + 1, hx - 3, hy - 4, eCol);
          catLayer.px(hx - 9, hy - 5, 2, 3, ear);
          catLayer.tri(hx + 7, hy - 11, hx + 10, hy - 2, hx + 1, hy - 6, eCol);
          catLayer.px(hx + 5, hy - 8, 2, 3, ear);
        }
      }
      catLayer.ell(hx, hy, 10.6, 8.3, body);
      if (meta.specialDora) {
        catLayer.ell(hx + 0.5, hy + 1.5, 8.6, 6.4, '#ffffff');
      } else if (meta.specialKitty) {
        catLayer.ell(hx + 4, hy - 8, 2.5, 2.1, '#e63946');
        catLayer.ell(hx + 8, hy - 7, 2.5, 2.1, '#e63946');
      } else if (meta.specialTotoro) {
        catLayer.px(hx - 2, hy - 9, 4, 2, '#52b788');
      } else if (isRagdoll) {
        catLayer.tri(hx, hy - 3, hx - 6, hy + 6, hx + 7, hy + 5, '#ffffff');
      } else if (!meta.specialPanda && !meta.specialGarfield) {
        catLayer.px(hx - 3, hy - 7, 2, 2, stripe);
        catLayer.px(hx, hy - 8, 1, 3, stripe);
        catLayer.px(hx + 2, hy - 8, 2, 2, stripe);
        catLayer.ell(hx + 0.5, hy + 3, 5.0, 2.8, belly);
      }

      // 眼睛顺着微微歪斜的头型排布（左眼略低 1px、右眼略高 1px，可爱自然不扭曲！）
      if (meta.specialPanda) {
        catLayer.ell(hx - 4.5, hy, 2.6, 3.0, '#1e1e24');
        catLayer.ell(hx + 3.5, hy - 1.5, 2.6, 3.0, '#1e1e24');
      }
      const eyeInk = meta.specialPanda ? '#ffffff' : '#1a1412';
      if (happy) {
        catLayer.px(hx - 6, hy, 3, 1, eyeInk); catLayer.px(hx - 5, hy - 1, 1, 1, eyeInk);
        catLayer.px(hx + 2, hy - 1, 3, 1, eyeInk); catLayer.px(hx + 3, hy - 2, 1, 1, eyeInk);
        catLayer.px(hx - 8, hy + 2, 2, 2, '#ff8fab'); catLayer.px(hx + 5, hy + 1, 2, 2, '#ff8fab');
      } else if (blink) {
        catLayer.px(hx - 6, hy, 3, 1, eyeInk); catLayer.px(hx + 2, hy - 1, 3, 1, eyeInk);
      } else {
        if (meta.specialDora || meta.specialGarfield || meta.specialTotoro) {
          catLayer.ell(hx - 3.2, hy - 1, 2.5, 2.7, '#ffffff');
          catLayer.ell(hx + 3.0, hy - 2, 2.5, 2.7, '#ffffff');
          catLayer.px(hx - 3, hy - 1, 2, 2, '#1a1412');
          catLayer.px(hx + 2, hy - 2, 2, 2, '#1a1412');
        } else {
          catLayer.px(hx - 6, hy - 1, 3, 3, useColoredEye ? eyeL : eyeInk);
          catLayer.px(hx + 2, hy - 2, 3, 3, useColoredEye ? eyeR : eyeInk);
          catLayer.px(hx - 5, hy - 1, 1, 1, '#ffffff');
          catLayer.px(hx + 3, hy - 2, 1, 1, '#ffffff');
        }
        if (kicking || tailWhipping) {
          catLayer.px(hx - 6, hy - 3, 3, 1, '#1a1412');
          catLayer.px(hx + 2, hy - 4, 3, 1, '#1a1412');
        }
      }
      catLayer.px(hx - 1, hy + 1, 2, 1, nose);
      if (kicking || p.biteTimer > 0) {
        catLayer.px(hx - 1, hy + 3, 4, 3, '#a4161a');
        catLayer.px(hx - 1, hy + 3, 1, 1, '#ffffff');
        catLayer.px(hx + 2, hy + 3, 1, 1, '#ffffff');
      } else {
        catLayer.px(hx - 2, hy + 3, 2, 1, '#4a2e28');
        catLayer.px(hx + 1, hy + 3, 2, 1, '#4a2e28');
      }

      // 4) 前爪小手手（蜷在胸前两侧 / 高亲密踩奶 / 摸手手缩回 / 低亲密兔踢时合拢抱住！）
      if (kicking) {
        const hugBob = Math.round(Math.sin(t * 22) * 1.2);
        catLayer.ell(bx - 5, by - 4 + hugBob, 3.0, 2.4, body);
        catLayer.ell(bx - 3, by - 3 + hugBob, 2.6, 2.2, pawCol);
        catLayer.px(bx - 3, by - 3 + hugBob, 1, 1, padCol);
        catLayer.ell(bx + 5, by - 5 - hugBob, 3.0, 2.4, body);
        catLayer.ell(bx + 3, by - 4 - hugBob, 2.6, 2.2, pawCol);
        catLayer.px(bx + 2, by - 4 - hugBob, 1, 1, padCol);
      } else if (pawPulling) {
        // 摸手手嗖地把爪子缩到下巴下面藏好！
        catLayer.ell(hx - 1, hy + 7, 2.5, 2.1, pawCol);
        catLayer.ell(hx + 5, hy + 6, 2.5, 2.1, pawCol);
      } else {
        const knead = happy ? Math.round(Math.sin(t * 8) * 1.5) : 0;
        catLayer.ell(bx - 10, by - 4 + knead, 2.8, 2.4, pawCol);
        catLayer.px(bx - 10, by - 5 + knead, 2, 1, padCol);
        catLayer.ell(bx + 6, by - 7 - knead, 2.8, 2.4, pawCol);
        catLayer.px(bx + 6, by - 8 - knead, 2, 1, padCol);
      }

      // 5) 后腿小脚脚（平时惬意敞在下方两侧；低亲密摸肚时蜷起向肚皮正中疯狂交替兔子蹬！）
      if (kicking) {
        const k1 = Math.round(Math.sin(t * 30) * 3.5);
        const k2 = -k1;
        // 左后脚向上猛蹬
        catLayer.ell(bx - 6, by + 6 + Math.round(k1 * 0.3), 3.4, 2.8, body);
        catLayer.ell(bx - 4, by + 2 + k1, 3.2, 2.6, pawCol);
        catLayer.px(bx - 5, by + 1 + k1, 2, 2, padCol);
        // 右后脚交替向上猛蹬
        catLayer.ell(bx + 6, by + 5 + Math.round(k2 * 0.3), 3.4, 2.8, body);
        catLayer.ell(bx + 4, by + 1 + k2, 3.2, 2.6, pawCol);
        catLayer.px(bx + 3, by + k2, 2, 2, padCol);
      } else {
        const restW = happy ? Math.round(Math.sin(t * 5) * 1) : 0;
        catLayer.ell(bx - 7, by + 8 + restW, 3.4, 2.6, pawCol);
        catLayer.px(bx - 8, by + 7 + restW, 2, 1, padCol);
        catLayer.ell(bx + 8, by + 7 - restW, 3.5, 2.6, pawCol);
        catLayer.px(bx + 7, by + 6 - restW, 2, 1, padCol);
      }

      // 脏污微暗沉 + 一次性 1px 黑边合成
      const dirt = Number.isFinite(cat.dirtiness) ? cat.dirtiness : 0;
      catLayer.applyDirtTint(dirt);
      catLayer.blitOutlined(ctx, '#1a1412');

      // 兔踢火花 / 贴地甩尾尘星 / 抽手速度线！
      if (kicking) {
        const sp = Math.floor(t * 18) % 2;
        px(bx - 1, by - 1 + sp * 2, 2, 1, '#fffdf7');
        px(bx + 1, by - 3 - sp, 1, 2, '#ff5e7e');
        px(bx - 3, by + 1 - sp, 2, 1, '#ffd166');
        px(hx + 9, hy - 9, 4, 4, '#ff4d6d');
        px(hx + 10, hy - 8, 2, 2, '#2f201b');
      }
      if (tailWhipping && Math.abs(floorWhipSnap) > 0.65) {
        const sgn = floorWhipSnap >= 0 ? 1 : -1;
        const tipX = Math.round(bx + floorWhipSnap * 18.5);
        px(tipX + sgn * 3, 40, 2, 1, '#ffe6a7');
        px(tipX + sgn * 4, 42, 1, 1, '#ff8fab');
        px(tipX - sgn * 2, 44, 2, 1, 'rgba(255, 230, 167, 0.7)');
      }
      if (pawPulling) {
        px(bx - 10, by - 4, 2, 1, '#fffdf7');
        px(bx + 6, by - 7, 2, 1, '#ffe6a7');
      }
    }

    // 图 1 三款经典猫条口味配色（红：金枪鱼虾 / 橙：金枪鱼鸡肉 / 青绿：三文鱼海苔）
    const STRIP_FLAVORS = [
      { main: '#c9182b', hi: '#e63946', sh: '#8d0f1d' },
      { main: '#eb6f0e', hi: '#ff9233', sh: '#b84f05' },
      { main: '#009688', hi: '#26b8a8', sh: '#00695f' },
    ];

    /** 🍡 图 1 + 图 2 写实直边铝箔猫条（含顶部易撕口长虚线撕开动画、撕片掉落、图 2 平口挤淡奶油肉泥、图 3 贴嘴啃咬） */
    function drawCatStripTube() {
      const s = state.strip;
      const flav = STRIP_FLAVORS[s.flavorIdx % STRIP_FLAVORS.length] || STRIP_FLAVORS[0];

      // === 阶段 1：未撕开的图 1 直立猫条 + 长虚线撕口互动 ===
      if (s.phase === 'tear') {
        const x0 = 37;
        const y0 = 13;
        const w = 9;
        const h = 32;
        const cutY = y0 + 6;
        const ripPx = Math.round(s.tearProg * w);

        propLayer.clear();
        // 顶部待撕开的封口段（向右微抬掀开表现撕裂！）
        const liftOff = s.tearProg > 0.05 ? 1 : 0;
        for (let dy = 0; dy < 6; dy++) {
          for (let dx = 0; dx < w; dx++) {
            // 两侧 V 形易撕小缺口
            if (dy === 5 && (dx === 0 || dx === w - 1)) continue;
            const col = dy <= 1 ? '#b8946e' : '#d2b08a';
            const rx = x0 + dx + (dx < ripPx ? 0 : 0);
            const ry = y0 + dy - (dx < ripPx ? liftOff : 0);
            propLayer.px(rx, ry, 1, 1, dx === 1 ? '#e8cda8' : col);
          }
        }
        // 袋身主体：上半段米棕印猫区 + 斜白装饰线 + 下半段图 1 纯色口味区 + 底部网格压纹封口！
        for (let dy = 6; dy < h; dy++) {
          for (let dx = 0; dx < w; dx++) {
            let col = '#d7ba98';
            if (dy >= 7 && dy <= 14) {
              // 包装上可爱的小猫剪影底色区
              col = (dx >= 2 && dx <= 6 && dy >= 9 && dy <= 13) ? '#fff6eb' : '#d2b38f';
              if (dy === 10 && (dx === 3 || dx === 5)) col = '#7c6354';
            } else if (dy === 15 + Math.floor(dx / 4)) {
              col = '#ffffff'; // 图 1 经典斜向白色分界线
            } else if (dy > 15 && dy < h - 3) {
              col = dx === 1 ? flav.hi : (dx === w - 1 ? flav.sh : flav.main);
              // 模拟包装白色英文印刷点阵
              if ((dy === 19 || dy === 23) && dx >= 2 && dx <= 6 && dx % 2 === 0) col = '#fff8f0';
            } else if (dy >= h - 3) {
              // 底部压纹封口
              col = (dx + dy) % 2 === 0 ? flav.sh : flav.hi;
            }
            propLayer.px(x0 + dx, y0 + dy, 1, 1, col);
          }
        }
        propLayer.blitOutlined(ctx, '#1a1412');

        // ✂️ 醒目长虚线撕开引导线（跨越易撕口左右各延出 5px！）
        const blinkOn = Math.floor(state.t * 4) % 2 === 0;
        for (let lx = x0 - 5 + ripPx; lx <= x0 + w + 4; lx += 3) {
          px(lx, cutY, 2, 1, blinkOn ? '#fffdf7' : '#ffd166');
        }
        // 沿虚线来回滑动的引导小箭头
        const arrowX = x0 - 4 + Math.round(((state.t * 14) % (w + 7)));
        px(arrowX, cutY - 2, 1, 1, '#ffd166');
        px(arrowX + 1, cutY - 1, 1, 1, '#ffd166');
        px(arrowX, cutY, 1, 1, '#ffd166');
        return;
      }

      // === 阶段 2：已撕开的平口猫条（图 1 造型 + 规则棕色贴边细肉泥柱 + 咬进嘴里一直咬！） ===
      const prog = clamp(s.progress, 0, 100) / 100;
      const chomping = s.chompTimer > 0 && !s.finished;
      const reach = chomping ? (s._chompReach || 1) : 0;
      const chewBit = chomping && reach >= 0.7 ? (Math.floor(state.t * 9.5) % 2) : 0;

      // 一咬直接顺滑把猫条顶端咬进猫嘴角（s._mouthX, s._mouthY）并持续咬住咀嚼！
      const biteTargetX = (s._mouthX || 31);
      const biteTargetY = (s._mouthY || 26) + 1 + (chewBit ? 1 : 0);
      const tipX = Math.round(s.tipX + (biteTargetX - s.tipX) * reach);
      const tipY = Math.round(s.tipY + (biteTargetY - s.tipY) * reach) + (s.holding && !chomping ? 1 : 0);

      // 根据在猫的左侧 / 正中 / 右侧，像图 2 一样自然斜向伸向猫嘴
      const dirX = s.facing < 0 ? -0.58 : (s.facing > 0 ? 0.58 : 0.14);
      const dirY = s.facing === 0 ? 0.99 : 0.81;
      const totalLen = 22;
      const remainLen = Math.max(7, Math.round(totalLen * (1 - prog * 0.55)));

      const lickU = (s.started && !chomping && s.blob > 6 && s.noseBlobTimer <= 0 && !s.finished)
        ? ((((s.lickPhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2))
        : 0;
      const lickHit = lickU >= 0.42 && lickU <= 0.68;

      propLayer.clear();

      // 1) 规则工整的棕色贴边细肉泥柱（咬进嘴里时肉泥已含在口腔内，不再外露！）
      if (s.blob > 4 && !(chomping && reach >= 0.5)) {
        const pasteLen = Math.max(2, Math.min(4, Math.round((s.blob / 100) * 4.2) - (lickHit ? 1 : 0)));
        const brownMain = '#b57b52';
        const brownHi = '#d49d72';
        const nx0 = -dirY, ny0 = dirX;
        const edgeW = s.facing > 0 ? 1.5 : (s.facing < 0 ? -1.5 : -1.2);
        const inStep = s.facing > 0 ? -1.0 : 1.0;
        for (let k = 1; k <= pasteLen; k++) {
          const bx0 = tipX - dirX * k + nx0 * edgeW;
          const by0 = tipY - dirY * k + ny0 * edgeW;
          propLayer.px(bx0, by0, 1, 1, brownMain);
          propLayer.px(bx0 + nx0 * inStep, by0 + ny0 * inStep, 1, 1, k === pasteLen ? brownMain : brownHi);
        }
      }

      // 2) 图 1 + 图 2 平行直边长条铝箔包装主体（宽 6px 匀称平口，绝无怪异尖嘴或多余人手！）
      const nx = -dirY;
      const ny = dirX;
      for (let i = 0; i < totalLen; i++) {
        const bx = tipX + dirX * i;
        const by = tipY + dirY * i;
        const isCrimped = i >= remainLen;
        const halfW = isCrimped ? 2.1 : 2.6;
        let col = '#d7ba98';
        if (i === 0) col = '#f1ede6'; // 刚撕开的平直铝箔内口边
        else if (i <= 5) col = '#d4b592'; // 上半段米棕区域
        else if (i === 6) col = '#ffffff'; // 图 1/图 2 经典白色斜线腰带
        else if (!isCrimped) col = flav.main; // 图 1 纯色口味区（红/橙/青绿）
        else col = (i % 2 === 0 ? flav.sh : '#adb5bd'); // 底部挤扁压纹
        for (let w = -3; w <= 3; w++) {
          if (Math.abs(w) > halfW) continue;
          let c = col;
          if (!isCrimped && i > 0 && w === -2) c = (i <= 5 ? '#ebd5b8' : flav.hi);
          else if (!isCrimped && i > 6 && w === 2) c = flav.sh;
          else if (!isCrimped && (i === 9 || i === 12) && w === 0) c = '#fff8f0';
          propLayer.px(bx + nx * w, by + ny * w, 1, 1, c);
        }
      }
      propLayer.blitOutlined(ctx, '#1a1412');

      // 3) 咬进嘴里时的上唇与小尖牙咬合压边（把猫条袋口真实夹进猫猫上下颚之间！）
      if (chomping && reach >= 0.55) {
        const mx = Math.round(s._mouthX || 30);
        const my = Math.round(s._mouthY || 25);
        const mCol = s._muzzleCol || '#fff3d6';
        // 上唇毛颊压住猫条顶角 + 深棕上嘴缘 + 两颗细小尖牙咬实包装袋口
        px(mx - 2, my - 1, 5, 1, mCol);
        px(mx - 2, my, 5, 1, '#4a2e28');
        px(mx - 1, my + (chewBit ? 1 : 0), 1, 1, '#ffffff');
        px(mx + 1, my + (chewBit ? 1 : 0), 1, 1, '#ffffff');
      }

      // 4) 撕下的顶部铝箔封口片物理旋转掉落动画！
      if (s.tornCap) {
        const cap = s.tornCap;
        ctx.save();
        ctx.translate(Math.round(cap.x), Math.round(cap.y));
        ctx.rotate(cap.rot);
        ctx.fillStyle = '#1a1412';
        ctx.fillRect(-5, -3, 10, 6);
        ctx.fillStyle = '#d2b08a';
        ctx.fillRect(-4, -2, 8, 4);
        ctx.fillStyle = '#b8946e';
        ctx.fillRect(-4, -2, 8, 1);
        ctx.restore();
      }
    }

    /** 🐾 半站立前爪层：不给吃时在胸前双手上下「拜一拜」求猫条；给吃时双爪紧紧抱住猫条袋身！ */
    function drawStripHugPaws(cat) {
      const s = state.strip;
      if (s.phase === 'tear') return;
      const praying = Boolean(s.begPray && s.teaseTimer > 0 && !s.finished);
      if (!praying && (s.standLerp || 0) < 0.35 && s.pawBatTimer <= 0 && s.chompTimer <= 0) return;
      const pal = cat.palette || { body: '#f4a261', belly: '#fff3d6', stripe: '#b85d1f' };
      const meta = cat.breedMeta || {};
      let pawCol = pal.belly || pal.body || '#fff3d6';
      let armCol = pal.body || '#f4a261';
      let padCol = '#ffafcc';
      if (meta.specialDora) { armCol = '#1e96fc'; pawCol = '#ffffff'; padCol = '#e9ecef'; }
      else if (meta.specialPanda) { armCol = '#1e1e24'; pawCol = '#1e1e24'; padCol = '#5c5c66'; }
      else if (meta.specialKitty) { armCol = '#e63946'; pawCol = '#ffffff'; padCol = '#ffafcc'; }
      else if (meta.specialTotoro) { armCol = '#7d858c'; pawCol = '#5a626a'; padCol = '#5a626a'; }
      else if (meta.specialXiaohei) { armCol = '#1e1e26'; pawCol = '#1e1e26'; padCol = '#4a4a5a'; }
      else if (cat.breedId === 'siamese') { armCol = pal.body; pawCol = pal.stripe || '#4a3525'; padCol = '#6b4c3e'; }

      // 🙏 半身站起双手合拢上下「拜一拜」求吃！
      if (praying) {
        const prayBob = Math.round(Math.sin(state.t * 11) * 2.4);
        const py = 29 + prayBob;
        propLayer.clear();
        propLayer.ell(24, py + 1, 2.6, 2.3, armCol);
        propLayer.ell(25, py, 2.3, 2.1, pawCol);
        propLayer.px(25, py, 1, 1, padCol);
        propLayer.ell(32, py + 1, 2.6, 2.3, armCol);
        propLayer.ell(31, py, 2.3, 2.1, pawCol);
        propLayer.px(30, py, 1, 1, padCol);
        propLayer.blitOutlined(ctx, '#1a1412');
        return;
      }

      const chomping = s.chompTimer > 0 && !s.finished;
      const reach = chomping ? (s._chompReach || 1) : 0;
      const chewBit = chomping && reach >= 0.7 ? (Math.floor(state.t * 9.5) % 2) : 0;
      const biteTargetX = (s._mouthX || 31);
      const biteTargetY = (s._mouthY || 26) + 1 + (chewBit ? 1 : 0);
      const tx = Math.round(s.tipX + (biteTargetX - s.tipX) * reach);
      const ty = Math.round(s.tipY + (biteTargetY - s.tipY) * reach) + (s.holding && !chomping ? 1 : 0);
      const dirX = s.facing < 0 ? -0.58 : (s.facing > 0 ? 0.58 : 0.14);
      const dirY = s.facing === 0 ? 0.99 : 0.81;
      const grabX = tx + dirX * 8;
      const grabY = ty + dirY * 8;
      const wag = s.pawBatTimer > 0 ? Math.round(Math.sin(state.t * 24) * 2) : 0;

      propLayer.clear();
      // 左右两只毛茸茸大爪紧握猫条中段两侧（抱着舔 & 伸头一咬时始终稳稳抱住！）
      propLayer.ell(grabX - 3.6, grabY + wag, 2.8, 2.3, armCol);
      propLayer.ell(grabX - 2.6, grabY - 0.5 + wag, 2.3, 2.1, pawCol);
      propLayer.px(grabX - 3, grabY - 1 + wag, 1, 1, padCol);

      propLayer.ell(grabX + 3.6, grabY - wag * 0.5, 2.8, 2.3, armCol);
      propLayer.ell(grabX + 2.6, grabY - 0.5 - wag * 0.5, 2.3, 2.1, pawCol);
      propLayer.px(grabX + 2, grabY - 1 - wag * 0.5, 1, 1, padCol);

      propLayer.blitOutlined(ctx, '#1a1412');
    }

    /** ✨ 轻柔触点微光涟漪（不画多余人手，清爽聚焦猫猫！） */
    function drawPetHand() {
      const p = state.pet;
      if (!p.rubbing) return;
      const rx = Math.round(p.ptrX);
      const ry = Math.round(p.ptrY);
      const pulse = Math.floor(state.t * 10) % 2;
      px(rx - 2 - pulse, ry, 1, 1, 'rgba(255, 230, 167, 0.85)');
      px(rx + 2 + pulse, ry, 1, 1, 'rgba(255, 230, 167, 0.85)');
      px(rx, ry - 2 - pulse, 1, 1, 'rgba(255, 175, 204, 0.9)');
      px(rx, ry + 2 + pulse, 1, 1, 'rgba(255, 175, 204, 0.9)');
    }

    function render() {
      const cat = getCat();
      if (!cat) return;
      ctx.save();
      if (state.shake > 0) {
        const mag = Math.ceil(state.shake * 3.5);
        ctx.translate(Math.round((Math.random() - 0.5) * mag), Math.round((Math.random() - 0.5) * mag));
      }

      // 背景视角随姿态自然切换：推倒露肚皮=俯视木地板+整张大软垫；坐姿/喂猫条=正视房间木桌！
      const isTopDown = state.tab === 'pet' && state.pet.pushedOver;
      if (isTopDown) {
        // 俯视温暖木地板纹理（无墙壁地平线，100% 从上往下看猫躺在软垫上！）
        for (let py = 0; py < H; py += 11) {
          const alt = ((py / 11) | 0) % 2;
          px(0, py, W, 11, alt ? '#4c3226' : '#54382b');
          px(0, py, W, 1, '#39231a');
          const jointX = alt ? 18 : 37;
          px(jointX, py, 1, 11, '#3d261c');
          px((jointX + 9) % W, py + 4, 4, 1, '#5e4032');
        }
        ctx.fillStyle = 'rgba(255, 232, 190, 0.08)';
        ctx.beginPath();
        ctx.arc(28, 28, 25, 0, Math.PI * 2);
        ctx.fill();
        drawPushedOverCat(cat);
      } else {
        // 温暖复古房间背景 + 柔光聚光 + 木桌面
        px(0, 0, W, H, '#2f201b');
        px(0, 0, W, 38, '#382620');
        ctx.fillStyle = 'rgba(255, 228, 178, 0.10)';
        ctx.beginPath();
        ctx.arc(28, 26, 22, 0, Math.PI * 2);
        ctx.fill();
        px(0, 40, W, H - 40, '#4a3026');
        px(0, 40, W, 1, '#634133');
        drawStyleDCat(cat, state.tab);
      }

      // 专项道具/手势
      if (state.tab === 'strip') {
        drawCatStripTube();
        drawStripHugPaws(cat);
      } else if (state.tab === 'pet') {
        drawPetHand();
      }

      // 像素粒子（爱心/星星；高清飘字由独立 DOM 层 #careFxLayer 渲染，避免被 56×56 放大糊掉！）
      for (let i = 0; i < state.particles.length; i++) {
        const pt = state.particles[i];
        if (pt.kind === 'heart') {
          drawPixelHeart(pt.x, pt.y, pt.color);
        } else {
          px(pt.x, pt.y, pt.size, pt.size, pt.color);
        }
      }
      ctx.restore();
    }

    function loop(ts) {
      if (!state.open) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - (state.lastTs || ts)) / 1000));
      state.lastTs = ts;
      step(dt);
      render();
      state.rafId = global.requestAnimationFrame(loop);
    }

    function switchTab(tabKey) {
      const valid = ['pet', 'strip', 'nail', 'bath'];
      state.tab = valid.includes(tabKey) ? tabKey : 'pet';
      const cat = getCat();
      clearFloaters();
      if (state.tab === 'pet' && cat) resetPetRound(cat);
      else if (state.tab === 'strip') resetStripRound();
      else hideResultCard();
      updateHeaderAndTabs();
      renderMetersAndBottom();
    }

    function switchCatBy(delta) {
      const list = getAvailableCats();
      if (list.length <= 1) return;
      const idx = Math.max(0, list.findIndex((c) => c.id === state.catId));
      const next = list[(idx + delta + list.length) % list.length];
      state.catId = next.id;
      game.selectedCatId = next.id;
      switchTab(state.tab);
    }

    function open(catId = null, initialTab = null) {
      const list = getAvailableCats();
      if (list.length === 0) {
        showToast('当前没有在家的猫猫可以互动哦~');
        return;
      }
      const target = (catId && list.find((c) => c.id === catId)) || list[0];
      state.catId = target.id;
      game.selectedCatId = target.id;
      game.inspectCardPinned = false;
      game.inspectTimer = 0;

      const need = game.getCatCareNeed ? game.getCatCareNeed(target) : { tab: 'pet' };
      const tab = initialTab || need.tab || 'pet';
      state.open = true;
      overlay.classList.add('show');
      switchTab(tab);

      if (state.rafId) global.cancelAnimationFrame(state.rafId);
      state.lastTs = performance.now();
      state.rafId = global.requestAnimationFrame(loop);
      if (Audio.drawerToggle) Audio.drawerToggle(true);
    }

    function close() {
      if (!state.open) return;
      state.open = false;
      state.pet.rubbing = false;
      state.strip.holding = false;
      if (state.rafId) {
        global.cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
      overlay.classList.remove('show');
      clearFloaters();
      hideResultCard();
      if (Audio.drawerToggle) Audio.drawerToggle(false);
      onRefreshUI();
    }

    if (btnClose) btnClose.onclick = close;
    if (btnPrevCat) btnPrevCat.onclick = () => switchCatBy(-1);
    if (btnNextCat) btnNextCat.onclick = () => switchCatBy(1);
    if (elTabs) {
      elTabs.querySelectorAll('[data-care-tab]').forEach((btn) => {
        btn.onclick = () => switchTab(btn.dataset.careTab);
      });
    }

    return {
      isOpen: () => state.open,
      open,
      close,
      switchTab,
    };
  }

  PixelCat.createCareStageController = createCareStageController;
})(window);
