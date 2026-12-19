(function (global) {
  const PixelCat = (global.PixelCat = global.PixelCat || {});
  const C = PixelCat.Config;
  const MBTI = PixelCat.MBTI;
  const Audio = PixelCat.Audio;
  const Platform = PixelCat.Platform;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function dist(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }

  class GameEngine {
    constructor() {
      this.coins = C.INITIAL_COINS;
      this.goldFish = C.INITIAL_GOLDFISH;
      this.inventory = {
        renameCards: 0, litterBags: 0, catnip: 0, catnipBall: 0,
        hairballGel: 0, catMeds: 0, freezeDried: 0, catSlotCards: 0,
        catCan: 0, catStrip: 0, birthdayCake: 0, xmasGingerbread: 0, moonCake: 0, shrimp: 0, beef: 0, goatMilk: 0,
        lemon: 0, chili: 0, petWipes: 0,
        airFreshener: 0, bugSpray: 0, scratchShield: 0, peacePheromone: 0, luckyBell: 0, cnyRedPacket: 0,
        odorCapsule: 0, warmPatch: 0, coolMist: 0, furRoller: 0, photoFilm: 0, tasteReset: 0,
      };
      this.furniture = {
        fishTank: false,
        castleTree: false,
        waterFountain: false,
        petBrush: false,
        nailClipper: false,
        wetDryVac: false,
        robotVac: false,
        creamSofa: false,
        starLamp: false,
        cozyBed: false,
        heater: false,
        airCon: false,
        rcMouse: false,
        sphynxSweater: false,
        table: false,
        bookshelf: false,
        cactusScratcher: false,
        catWheel: false,
        catGrass: false,
        hammockPod: false,
        retroTv: false,
        miniPiano: false,
        plantStand: false,
        autoFeeder: false,
        smartLitter: false,
        catTent: false,
      };
      this.ownedOutfits = [];
      this.outfitInventory = {}; // 按件数计数的服装仓库：{ red_scarf: 2, wizard_hat: 1, ... }
      this.smartLitterTimer = 14;
      this.autoFeederCd = 0;
      this.autoFeederEmptyNotified = false;
      this.clawTrimTimer = 0;
      this.tvChannel = 0;
      this.tvTimer = 16;
      this.heaterOn = false;
      this.airConOn = false;
      this.airConMode = 'off'; // 'off' | 'auto' | 'cool' | 'heat'
      // 家具耐久度（所有可磨爪的家具/窗帘/普通纱窗/仙人掌抓柱均会真实磨损，破损后可花猫币修补！）
      this.durability = { sofa: 100, tree: 100, bed: 100, screen: 100, curtain: 100, cactus: 100 };

      // IP 实时天气与气温系统（带平滑温控室内气温模拟：暖炉恒温上限 23°C，空调自动制冷/制热恒温 24°C！）
      this.weatherMode = 'auto'; // 'auto' | 'sunny' | 'hot' | 'rain' | 'snow' | 'storm'
      this.weatherCondition = 'sunny';
      this.outdoorTemp = 22;
      this.indoorTemp = 24;
      this.weatherCity = '本地猫窝';
      this.coldCheckTimer = 22;

      // 电动小老鼠玩具（限时 40s 电量 + 超高速度/超高弹跳/全屋钻洞乱窜，极大提升猫咪捕捉挑战性！）
      this.rcMouse = {
        active: false,
        x: 72,
        y: 152,
        z: 0,
        vz: 0,
        vx: 88,
        vy: 52,
        turnTimer: 0.7,
        pauseTimer: 0,
        dashTimer: 0,
        squeakCd: 0,
        jumpCd: 0.8,
        dodgeCd: 0,
        perchTimer: 0,
        burrowTimer: 0,
        burrowExitX: 72,
        burrowExitY: 145,
        battery: 40,
        maxBattery: 40,
        stuckUnder: null, // null | 'bed' | 'sofa' | 'table' | 'box'
        stuckTimer: 0,
        hideCd: 3.5,
      };
      this.shelfCup = { fallen: false, x: 38, y: 122 };
      this.boxMagicTimer = 0;
      this.doraGiftTimer = 28;
      // 🎡 V0.8.4 仓鼠轮式「静音猫跑轮」独立物理惯性状态表 (wheelId -> { angle, omega, dir, coasting, rocking, rockT, rockAmp, rockBaseAngle, runnerId, runElapsed })
      this.wheelPhysics = {};
      // 🌧️ V0.8.7 下雨不关窗打进屋内的地面积水列表 + 装修模式当前单击选中的家具 ID
      this.rainPuddles = [];
      this.rainPuddleCd = 2.0;
      this.selectedEditFurnId = null;
      // 🎉 V0.8.8 节日前后一月限时商店预览覆盖（null='按现实日期自动'）+ 🎹 钢琴实时弹奏与猫咪同步状态
      this.previewHolidayId = null;
      this.pianoState = { activePianoId: null, noteCount: 0, lastKey: -1, lastKeyAt: 0, lastCatKey: -1, lastCatKeyAt: 0, lastCatName: '' };
      this.pandaGiftTimer = 36;
      this.kittyGiftTimer = 42;
      this.xiaoheiCleanTimer = 30;
      this.manekiTimer = 38;
      this.totoroGiftTimer = 48;
      this.cupKnockCooldown = 38;
      this.food = 75;
      this.autoFeederFood = C.AUTO_FEEDER_MAX || 400;
      this.water = 80;
      this.waterFountainWater = C.WATER_FOUNTAIN_MAX || 400;
      this.waterFountainWater = C.WATER_FOUNTAIN_MAX || 400;
      this.litter = C.LITTER_MAX;
      this.litterLevels = { base: C.LITTER_MAX };
      this.poops = [];
      this.furballs = [];
      this.floorStains = [];
      this.shedTimer = 75;
      this.stainTimer = 52;
      this.buffs = { airFresh: 0, bugShield: 0, furnShield: 0, pheromone: 0, coinBoost: 0, odorShield: 0, warmShield: 0, coolShield: 0 };
      this.furRoller = { active: false, x: 72, y: 152, vx: 38, vy: 22, timer: 0, spinPhase: 0 };
      this.photoFlashTimer = 0;
      this.mopMode = false;
      this.mopPos = { x: 72, y: 144, active: false };
      this.mopSparkleCd = 0;
      this.robotVac = {
        id: 'rv_1',
        dockUid: 'robotDock',
        active: false,
        mode: 'docked', // 'cleaning' | 'returning' | 'charging' | 'docked' | 'stuck'
        battery: 100,
        dockX: 18,
        dockY: 118,
        idleCleanTimer: 0,
        returnTimer: 0,
        x: 18,
        y: 120,
        vx: 22,
        vy: 10,
        targetX: 98,
        targetY: 146,
        retargetCd: 0,
        riderCatId: null,
        rideTimer: 0,
        rideCd: 5,
        cleanCd: 0,
      };
      this.robotVacs = [this.robotVac];
      this._dockWarnCd = 0;
      this.windowBird = null;
      this.birdCooldown = 36;
      this.cats = [];
      this.particles = [];
      this.floatingTexts = [];
      this.activeFight = null;
      this.crownedAlphaId = null;
      this.fightCooldown = 72;
      this.timeMode = 'realtime'; // 'realtime' | 'day' | 'sunset' | 'night'
      this.timeOfDay = this.getRealTimeOfDay();
      this.dayTimer = 0;
      this._ftSeq = 0;

      // 逗猫棒模式
      this.wandMode = false;
      this.wandPos = { x: 72, y: 144, active: false };
      this.wandRewardCd = 0;

      // 屏幕微震（Juice 手感）
      this.shakeTime = 0;
      this.shakeMag = 0;

      // 选中猫猫名片 / 领养池 / 调试辅助
      this.selectedCatId = null;
      this.inspectTimer = 0;
      this.inspectCardPinned = false;
      this.adoptionPool = [];
      this.cuddleCooldown = 12;
      this.showZGuide = false;

      // 🏡 V0.6.4 横向全景房屋扩容 + 猫窝上限扩容 + 自由装修摆设
      this.houseLevel = 0; // 0: 144px单间, 1: 240px双厅, 2: 336px三厅
      this.catSlotExpands = 0;
      this.cameraX = 0;
      this.editMode = false;
      this._editSnapshot = null;
      this.draggingFurnId = null;
      this.extraFurniture = [];
      this.hiddenBaseFurniture = {};
      this.ownedFurnitureCounts = {};
      this._dynamicSpotIds = [];
      this.furnitureLayout = this._makeDefaultLayout();

      // 🪟 V0.7.0 窗户开关 + 窗帘拉合与换装 + 两档封窗纱网 + 屋内新风系统 + 飞鸟/飞虫/爬虫互动
      this.curtainClosed = false;
      this.curtainStyle = 'linen_cream';
      this.ownedCurtains = ['linen_cream'];
      this.windowScreen = 'none'; // 'none' | 'nylon_a' | 'nylon_c' | 'steel_a' | 'steel_b' | 'steel_c'
      this.ownedScreens = [];
      this.screenSlideRatio = 1.0; // C款推拉纱窗闭合度：1.0=全闭满防护，0.2=大开极速通风
      this.windowOpen = false;
      this.freshAir = 92;
      this.indoorCritters = [];
      this.critterSpawnTimer = 28;
      this._nextCritterId = 1;

      // 🐱 V0.8.0 生娃繁育与育幼定时器
      this.breedCheckTimer = 22;
      this.momCareTimer = 9;
      this.parasiteCheckTimer = 65;
      this.lastVetReport = null;

      // 统计与自动存档
      this.stats = {
        totalPets: 0,
        totalScoops: 0,
        totalWorks: 0,
        totalBreakups: 0,
      };
      this.saveTimer = 0;
      this.onStateChange = null;
      this.onToast = null;
      this.onOpenLitterModal = null;
      this.onOpenShopTab = null;

      this._initFromSaveOrFresh();
      if (PixelCat.Weather && typeof PixelCat.Weather.fetchByIP === 'function') {
        PixelCat.Weather.fetchByIP((w) => {
          this.weatherCity = w.city || '本地猫窝';
          if (this.weatherMode === 'auto') {
            this.outdoorTemp = w.outdoorTemp;
            this.weatherCondition = w.condition;
            this._notifyUI();
          }
        });
      }
    }

    _notifyUI() {
      if (typeof this.onStateChange === 'function') this.onStateChange(this);
    }

    toast(msg) {
      if (typeof this.onToast === 'function') this.onToast(msg);
    }

    // ============ 🏡 横向全景房屋扩容 & 🛠️ 自由装修布局 ============

    _makeDefaultLayout() {
      const out = {};
      const src = C.DEFAULT_FURNITURE_LAYOUT || {};
      for (const k of Object.keys(src)) {
        out[k] = { x: src[k].x, y: src[k].y };
      }
      return out;
    }

    getWorldWidth() {
      const lv = (C.HOUSE_LEVELS && C.HOUSE_LEVELS[this.houseLevel]) || { width: C.WIDTH };
      return lv.width || C.WIDTH;
    }

    getMaxCameraX() {
      return Math.max(0, this.getWorldWidth() - C.WIDTH);
    }

    setCameraX(nx) {
      this.cameraX = clamp(Number.isFinite(nx) ? nx : 0, 0, this.getMaxCameraX());
      return this.cameraX;
    }

    getMaxCats() {
      return Math.min(C.ABS_MAX_CATS || 30, C.MAX_CATS + (this.catSlotExpands || 0) * 2);
    }

    getHouseExpandPrice() {
      if (this.houseLevel === 0) return 18;
      if (this.houseLevel === 1) return 26;
      return 0;
    }

    isFurniturePlaced(id) {
      const def = C.DEFAULT_FURNITURE_LAYOUT && C.DEFAULT_FURNITURE_LAYOUT[id];
      if (def) {
        if (this.hiddenBaseFurniture && this.hiddenBaseFurniture[id]) return false;
        if (def.req) return Boolean(this.furniture[def.req]);
        return true;
      }
      return Array.isArray(this.extraFurniture) && this.extraFurniture.some((e) => e.uid === id);
    }

    /** 同步全屋「已拥有家具库存」与实际已摆放数量（兼容老存档，保证已拥有的家具绝不丢失！） */
    syncOwnedFurnitureCounts() {
      const defs = C.DEFAULT_FURNITURE_LAYOUT || {};
      if (!this.ownedFurnitureCounts || typeof this.ownedFurnitureCounts !== 'object') {
        this.ownedFurnitureCounts = {};
      }
      for (const kind of Object.keys(defs)) {
        const placed = this.getFurnitureCount(kind);
        const cur = Number.isFinite(this.ownedFurnitureCounts[kind]) ? Math.max(0, Math.floor(this.ownedFurnitureCounts[kind])) : 0;
        const def = defs[kind];
        let minOwned = placed;
        if (!def.req && !(this.hiddenBaseFurniture && this.hiddenBaseFurniture[kind])) {
          minOwned = Math.max(1, minOwned);
        } else if (def.req && this.furniture[def.req]) {
          minOwned = Math.max(1, minOwned);
        }
        this.ownedFurnitureCounts[kind] = Math.max(cur, minOwned);
      }
    }

    getOwnedFurnitureCount(kind) {
      this.syncOwnedFurnitureCounts();
      return (this.ownedFurnitureCounts && this.ownedFurnitureCounts[kind]) || 0;
    }

    getAvailableFurnitureCount(kind) {
      return Math.max(0, this.getOwnedFurnitureCount(kind) - this.getFurnitureCount(kind));
    }

    /** 装修底部栏数据源：列出家中已购买/拥有的每类家具、总数量、已摆数量与剩余可摆数量 */
    getDecorInventoryList() {
      this.syncOwnedFurnitureCounts();
      const defs = C.DEFAULT_FURNITURE_LAYOUT || {};
      const iconMap = {
        foodBowl: '🥣', waterBowl: '💧', waterFountain: '⛲', litterBox: '🪨', sofa: '🛋️', cozyBed: '🛏️',
        catTree: '🏰', rug: '🧶', lamp: '💡', cardboardBox: '📦', fishTank: '🐠',
        heater: '🔥', airCon: '❄️', table: '🪑', bookshelf: '📚', cactusScratcher: '🌵',
        catWheel: '🎡', catGrass: '🌱', hammockPod: '🛸', retroTv: '📺', miniPiano: '🎹',
        plantStand: '🪴', autoFeeder: '🤖', smartLitter: '🛸', catTent: '⛺', robotDock: '🔌',
        xmasTree: '🎄', cnyLantern: '🏮', pumpkinLamp: '🎃',
      };
      const out = [];
      for (const kind of Object.keys(defs)) {
        const owned = this.getOwnedFurnitureCount(kind);
        if (owned <= 0) continue;
        const placed = this.getFurnitureCount(kind);
        const available = Math.max(0, owned - placed);
        out.push({
          kind,
          name: defs[kind].name,
          icon: iconMap[kind] || '🪑',
          owned,
          placed,
          available,
        });
      }
      return out;
    }

    /** 检查基础吃/喝/拉功能组总摆放数量：智能猫砂机↔猫砂盆、自动喂食器↔猫粮碗、饮水机↔水碗互为等效，只要同组还有至少 1 件即可删除/收回其他件！ */
    _getEssentialGroupInfo(kind) {
      const groups = [
        { kinds: ['foodBowl', 'autoFeeder'], label: '猫粮碗或自动喂食器' },
        { kinds: ['waterBowl', 'waterFountain'], label: '饮水碗或自动饮水机' },
        { kinds: ['litterBox', 'smartLitter'], label: '猫砂盆或智能猫砂机' },
      ];
      for (const g of groups) {
        if (g.kinds.includes(kind)) {
          let total = 0;
          for (const k of g.kinds) total += this.getFurnitureCount(k);
          return { total, label: g.label };
        }
      }
      return null;
    }

    /** 📦 装修长按将家具收回仓库（不扣拥有总数，之后可随时在底部装修栏单击重新摆出！） */
    storeFurniture(id) {
      const defs = C.DEFAULT_FURNITURE_LAYOUT || {};
      // 1) 收回额外加购件
      const efIdx = (this.extraFurniture || []).findIndex((e) => e.uid === id);
      if (efIdx >= 0) {
        const ef = this.extraFurniture[efIdx];
        const def = defs[ef.kind] || { name: '家具' };
        const grp = this._getEssentialGroupInfo(ef.kind);
        if (grp && grp.total <= 1) {
          this.toast(`⚠️ 至少要留 1 个${grp.label}给主子用哦~`);
          return false;
        }
        this.syncOwnedFurnitureCounts();
        this.extraFurniture.splice(efIdx, 1);
        if (this.selectedEditFurnId === id) this.selectedEditFurnId = null;
        this._releaseCatsFromDeletedFurniture(id);
        this.syncFurnitureLayout();
        Audio.click();
        this.toast(`📦 已将「${def.name}」收回装修仓库，随时可单击放回！`);
        this.save();
        this._notifyUI();
        return true;
      }
      // 2) 收回基础件
      const def = defs[id];
      if (!def || !this.isFurniturePlaced(id)) return false;
      const grp = this._getEssentialGroupInfo(id);
      if (grp && grp.total <= 1) {
        this.toast(`⚠️ 至少要留 1 个${grp.label}给主子用哦~`);
        return false;
      }
      this.syncOwnedFurnitureCounts();
      if (!this.hiddenBaseFurniture) this.hiddenBaseFurniture = {};
      this.hiddenBaseFurniture[id] = true;
      if (this.selectedEditFurnId === id) this.selectedEditFurnId = null;
      this._releaseCatsFromDeletedFurniture(id);
      this.syncFurnitureLayout();
      Audio.click();
      this.toast(`📦 已将「${def.name}」收回装修仓库，随时可单击放回！`);
      if (!this.editMode) this.save();
      this._notifyUI();
      return true;
    }

    /** 🛋️ 装修底部栏单击：把一件尚未摆放的已购家具放到当前镜头视野中！ */
    placeFurnitureFromInventory(kind) {
      const defs = C.DEFAULT_FURNITURE_LAYOUT || {};
      const d = defs[kind];
      if (!d) return null;
      const avail = this.getAvailableFurnitureCount(kind);
      if (avail <= 0) {
        this.toast(`「${d.name}」已经全部摆进屋里啦~`);
        return null;
      }
      const worldW = this.getWorldWidth();
      const camX = this.cameraX || 0;
      const viewMinX = clamp(camX + 6, 4, Math.max(4, worldW - d.w - 4));
      const viewMaxX = clamp(camX + C.WIDTH - d.w - 6, viewMinX, Math.max(viewMinX, worldW - d.w - 4));
      const all = this.getAllFurnitureItems();
      const minY = kind === 'airCon' ? 6 : (kind === 'hammockPod' ? 6 : (kind === 'robotDock' ? 92 : (d.type === 'wall' ? Math.max(10, Math.min(d.y, 82)) : 88)));
      const maxY = kind === 'airCon' ? 30 : (kind === 'hammockPod' ? 74 : (kind === 'robotDock' ? 92 : (d.type === 'wall' ? Math.min(110, Math.max(d.y + 8, 92)) : (C.HEIGHT - d.h - 8))));

      let best = { x: Math.round((viewMinX + viewMaxX) * 0.5), y: clamp(d.y, minY, maxY) };
      let bestScore = -1e9;
      if (kind === 'robotDock') {
        // 🔌 扫地机充电座紧贴墙面摆放(y=92)，插座拐弯接电节省空间；优先在当前视野找不冲突的空墙脚！
        const candidates = [];
        for (let cx = viewMinX; cx <= viewMaxX; cx += 4) candidates.push(cx);
        for (let cx = 4; cx <= Math.max(4, worldW - d.w - 4); cx += 4) candidates.push(cx);
        for (const cx of candidates) {
          if (!this.isRobotDockClear(cx, 92, null)) continue;
          let minDist = 999;
          for (const f of all) {
            if (f.kind === 'rug' || f.kind === 'airCon' || f.kind === 'hammockPod' || f.kind === 'lamp') continue;
            const dd = dist(cx + d.w * 0.5, 92 + d.h * 0.5, f.x + f.w * 0.5, f.y + f.h * 0.5);
            if (dd < minDist) minDist = dd;
          }
          const inViewBonus = (cx >= viewMinX && cx <= viewMaxX) ? 40 : 0;
          if (minDist + inViewBonus > bestScore) {
            bestScore = minDist + inViewBonus;
            best = { x: cx, y: 92 };
          }
        }
        if (bestScore < -1e8) best = { x: Math.round((viewMinX + viewMaxX) * 0.5), y: 92 };
      } else if (kind === 'hammockPod') {
        // 🛸 V0.8.6 太空吊篮：除了窗户与窗帘之外，全墙面任意位置(y: 6..74)皆可自由摆放！
        for (let attempt = 0; attempt < 48; attempt++) {
          const cx = Math.round(rand(attempt < 32 ? viewMinX : 4, attempt < 32 ? viewMaxX : Math.max(4, worldW - d.w - 4)));
          const cy = Math.round(rand(6, 74));
          if (!this.isHammockPodWallValid(cx, cy)) continue;
          let minDist = 999;
          for (const f of all) {
            if (f.type !== 'wall') continue;
            const dd = dist(cx + d.w * 0.5, cy + d.h * 0.5, f.x + f.w * 0.5, f.y + f.h * 0.5);
            if (dd < minDist) minDist = dd;
          }
          if (minDist > bestScore) {
            bestScore = minDist;
            best = { x: cx, y: cy };
          }
        }
        if (!this.isHammockPodWallValid(best.x, best.y)) best = { x: 14, y: 46 };
      } else {
        for (let attempt = 0; attempt < 32; attempt++) {
          const cx = Math.round(rand(viewMinX, viewMaxX));
          const cy = d.type === 'wall'
            ? clamp(Math.round(d.y + rand(-6, 6)), minY, maxY)
            : Math.round(rand(Math.max(116, minY), maxY));
          let minDist = 999;
          for (const f of all) {
            if (f.type !== d.type) continue;
            const dd = dist(cx + d.w * 0.5, cy + d.h * 0.5, f.x + f.w * 0.5, f.y + f.h * 0.5);
            if (dd < minDist) minDist = dd;
          }
          if (minDist > bestScore) {
            bestScore = minDist;
            best = { x: cx, y: cy };
          }
        }
      }
      // 装修中即使暂时放在冲突位置也允许先放出来（外框变红提醒，拖动调整后再点✅完成统一校验！）
      if (kind === 'robotDock' && !this.editMode && !this.isRobotDockClear(best.x, best.y, null)) {
        this.toast('⚠️ 靠墙插座区都被家具占满啦，请进入「🛠️ 装修」挪出一段空墙脚再摆「🔌 扫地机充电座」哦！');
        return null;
      }

      // 若基础槽位空着（先前被收进了仓库），优先还原到基础槽位并落在新坐标
      let placedId = kind;
      if (!this.isFurniturePlaced(kind)) {
        if (!this.hiddenBaseFurniture) this.hiddenBaseFurniture = {};
        delete this.hiddenBaseFurniture[kind];
        if (d.req) this.furniture[d.req] = true;
        if (!this.furnitureLayout) this.furnitureLayout = this._makeDefaultLayout();
        this.furnitureLayout[kind] = { x: best.x, y: best.y };
      } else {
        if (!Array.isArray(this.extraFurniture)) this.extraFurniture = [];
        placedId = `ef_${kind}_${Date.now()}_${Math.floor(Math.random() * 999)}`;
        this.extraFurniture.push({
          uid: placedId,
          kind,
          x: best.x,
          y: best.y,
        });
      }
      if (kind === 'robotDock') {
        this._bindRobotToDock(placedId, best.x, best.y);
      }
      this.syncFurnitureLayout();
      if (Audio.furnPlace) Audio.furnPlace();
      else Audio.click();
      this._spawnSparkles(best.x + d.w * 0.5, best.y + d.h * 0.5, 10);
      this.spawnFloatingText(best.x + d.w * 0.5, Math.max(22, best.y - 6), `✨ 摆出 ${d.name}`, '#72efdd');
      if (!this.editMode) this.save();
      this._notifyUI();
      return best;
    }

    /** 🗑️ 长按装修卖掉删除指定家具（智能猫砂机/自动喂食器/饮水机与对应基础道具互为等效保护！） */
    deleteFurniture(id) {
      const defs = C.DEFAULT_FURNITURE_LAYOUT || {};
      this.syncOwnedFurnitureCounts();
      // 1) 删除额外加购家具
      const efIdx = (this.extraFurniture || []).findIndex((e) => e.uid === id);
      if (efIdx >= 0) {
        const ef = this.extraFurniture[efIdx];
        const def = defs[ef.kind] || { name: '家具' };
        const grp = this._getEssentialGroupInfo(ef.kind);
        if (grp && grp.total <= 1) {
          this.toast(`⚠️ 至少要留 1 个${grp.label}给主子用哦~`);
          return false;
        }
        this.extraFurniture.splice(efIdx, 1);
        if (this.selectedEditFurnId === id) this.selectedEditFurnId = null;
        this.ownedFurnitureCounts[ef.kind] = Math.max(this.getFurnitureCount(ef.kind), (this.ownedFurnitureCounts[ef.kind] || 1) - 1);
        this._releaseCatsFromDeletedFurniture(id);
        this.syncFurnitureLayout();
        this.coins += 12;
        Audio.click();
        this.toast(`🗑️ 已卖掉「${def.name}」（回收补贴 +12💰）`);
        if (!this.editMode) this.save();
        this._notifyUI();
        return true;
      }
      // 2) 删除基础家具
      const def = defs[id];
      if (!def || !this.isFurniturePlaced(id)) return false;
      const grp = this._getEssentialGroupInfo(id);
      if (grp && grp.total <= 1) {
        this.toast(`⚠️ 至少要留 1 个${grp.label}给主子用哦~（有了自动款或同类加购件后即可自由删除！）`);
        return false;
      }
      if (def.req) {
        this.furniture[def.req] = false;
      } else {
        if (!this.hiddenBaseFurniture) this.hiddenBaseFurniture = {};
        this.hiddenBaseFurniture[id] = true;
      }
      if (this.selectedEditFurnId === id) this.selectedEditFurnId = null;
      this.ownedFurnitureCounts[id] = Math.max(this.getFurnitureCount(id), (this.ownedFurnitureCounts[id] || 1) - 1);
      this._releaseCatsFromDeletedFurniture(id);
      this.syncFurnitureLayout();
      this.coins += 15;
      Audio.click();
      this.toast(`🗑️ 已卖掉「${def.name}」（回收补贴 +15💰，随时可在商店重新购买）`);
      this.save();
      this._notifyUI();
      return true;
    }

    _releaseCatsFromDeletedFurniture(furnId) {
      if (!Array.isArray(this.cats)) return;
      for (const c of this.cats) {
        if (c.state === 'at_vet') continue;
        if (
          c.state === 'peek_behind' || c.state === 'hide_under' || c.state === 'hide_box' ||
          c.inSmartLitterId === furnId ||
          (c.spotId && String(c.spotId).includes(furnId))
        ) {
          c.spotId = null;
          c.inSmartLitterId = null;
          c.z = 0;
          c.state = 'sit';
          c.stateTimer = 3;
        }
      }
    }

    /** 统计某类家具当前全屋已摆放总数量（含基础件 + 所有额外加购件，排除已收进仓库的基础件！） */
    getFurnitureCount(kind) {
      let cnt = this.isFurniturePlaced(kind) ? 1 : 0;
      if (Array.isArray(this.extraFurniture)) {
        for (const ef of this.extraFurniture) {
          if (ef.kind === kind) cnt += 1;
        }
      }
      return cnt;
    }

    getMaxPoops() {
      return C.MAX_POOPS * Math.max(1, this.getFurnitureCount('litterBox') + this.getFurnitureCount('smartLitter'));
    }

    /** 返回全屋所有已摆放家具（基础件 + 额外加购件）的统一描述符，供渲染/拖拽/避障/点击共用！ */
    getAllFurnitureItems() {
      const out = [];
      const defs = C.DEFAULT_FURNITURE_LAYOUT || {};
      const L = this.furnitureLayout || {};
      for (const k of Object.keys(defs)) {
        if (!this.isFurniturePlaced(k)) continue;
        const d = defs[k];
        const p = L[k] || d;
        out.push({ id: k, kind: k, x: p.x, y: p.y, w: d.w, h: d.h, type: d.type, name: d.name, isExtra: false });
      }
      if (Array.isArray(this.extraFurniture)) {
        for (const ef of this.extraFurniture) {
          const d = defs[ef.kind];
          if (!d) continue;
          out.push({ id: ef.uid, kind: ef.kind, x: ef.x, y: ef.y, w: d.w, h: d.h, type: d.type, name: d.name, isExtra: true, extra: ef });
        }
      }
      return out;
    }

    /** 为新购买的额外家具挑选最宽敞、少拥挤的新厅/空地落点！ */
    _findBestNewFurniturePos(kind) {
      const defs = C.DEFAULT_FURNITURE_LAYOUT || {};
      const d = defs[kind] || { x: 70, y: 140, w: 20, h: 16, type: 'floor' };
      const worldW = this.getWorldWidth();
      const all = this.getAllFurnitureItems();
      const wings = [];
      if (worldW >= 240) wings.push({ min: 150, max: 230 });
      if (worldW >= 336) wings.push({ min: 246, max: 326 });
      wings.push({ min: 12, max: 132 });

      const rankedWings = wings.map((w) => {
        const cnt = all.filter((f) => f.x + f.w * 0.5 >= w.min && f.x + f.w * 0.5 <= w.max).length;
        return { w, cnt };
      }).sort((a, b) => a.cnt - b.cnt);

      let best = { x: clamp(rankedWings[0].w.min + 12, 6, worldW - d.w - 6), y: d.type === 'wall' ? d.y : clamp(d.y, 118, C.HEIGHT - d.h - 8) };
      let bestScore = -1e9;
      for (const rw of rankedWings) {
        for (let attempt = 0; attempt < 14; attempt++) {
          const cx = Math.round(rand(rw.w.min, Math.max(rw.w.min, rw.w.max - d.w)));
          const cy = d.type === 'wall' ? d.y : Math.round(rand(120, C.HEIGHT - d.h - 8));
          let minDist = 999;
          for (const f of all) {
            if (f.type !== d.type) continue;
            const dd = dist(cx + d.w * 0.5, cy + d.h * 0.5, f.x + f.w * 0.5, f.y + f.h * 0.5);
            if (dd < minDist) minDist = dd;
          }
          const score = minDist - rw.cnt * 18;
          if (score > bestScore) {
            bestScore = score;
            best = { x: clamp(cx, 6, worldW - d.w - 6), y: cy };
          }
        }
        if (bestScore > 26) break;
      }
      return best;
    }

    /** 🛋️ 增设一件全新独立家具实例（不限量！自动同步点位、避障、装修框，并把镜头滑过去展示！） */
    addExtraFurniture(kind) {
      const defs = C.DEFAULT_FURNITURE_LAYOUT || {};
      const d = defs[kind];
      if (!d) return null;
      const pos = this._findBestNewFurniturePos(kind);
      const entry = {
        uid: `ef_${kind}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        kind,
        x: pos.x,
        y: pos.y,
      };
      if (!Array.isArray(this.extraFurniture)) this.extraFurniture = [];
      this.extraFurniture.push(entry);
      this.syncFurnitureLayout();
      if (this.getMaxCameraX() > 0) {
        this.setCameraX(pos.x - 54);
      }
      if (Audio.furnPlace) Audio.furnPlace();
      this._spawnSparkles(pos.x + d.w * 0.5, pos.y + d.h * 0.5, 10);
      return entry;
    }

    /** 🧣 同步按件数统计的猫猫服装仓库（向下兼容旧存档，保证已穿在猫身上的衣服绝不会凭空消失！） */
    syncOutfitInventory() {
      if (!this.outfitInventory || typeof this.outfitInventory !== 'object') {
        this.outfitInventory = {};
      }
      if (Array.isArray(this.ownedOutfits)) {
        for (const oid of this.ownedOutfits) {
          if (C.CAT_OUTFITS && C.CAT_OUTFITS[oid] && !(this.outfitInventory[oid] > 0)) {
            this.outfitInventory[oid] = 1;
          }
        }
      }
      const wornMap = {};
      for (const c of this.cats || []) {
        if (c.outfitId && C.CAT_OUTFITS && C.CAT_OUTFITS[c.outfitId]) {
          wornMap[c.outfitId] = (wornMap[c.outfitId] || 0) + 1;
        }
      }
      for (const oid of Object.keys(wornMap)) {
        this.outfitInventory[oid] = Math.max(this.outfitInventory[oid] || 0, wornMap[oid]);
      }
      this.ownedOutfits = Object.keys(this.outfitInventory).filter((k) => (this.outfitInventory[k] || 0) > 0);
    }

    getOutfitOwnedCount(outfitId) {
      this.syncOutfitInventory();
      return (this.outfitInventory && this.outfitInventory[outfitId]) || 0;
    }

    getOutfitWornCount(outfitId, excludeCatId = null) {
      let n = 0;
      for (const c of this.cats || []) {
        if (c.id === excludeCatId) continue;
        if (c.outfitId === outfitId) n += 1;
      }
      return n;
    }

    getOutfitRemainingCount(outfitId, excludeCatId = null) {
      return Math.max(0, this.getOutfitOwnedCount(outfitId) - this.getOutfitWornCount(outfitId, excludeCatId));
    }

    getOutfitWearers(outfitId) {
      return (this.cats || []).filter((c) => c.outfitId === outfitId);
    }

    /** 🧣 给指定猫咪穿戴或卸下猫猫套装（严格按实际购买件数校验：穿完后其他猫不可再穿，除非再买更多件！） */
    equipOutfit(catId, outfitId) {
      const cat = this.cats.find((c) => c.id === catId);
      if (!cat) return false;
      this.syncOutfitInventory();
      if (outfitId) {
        const info = C.CAT_OUTFITS && C.CAT_OUTFITS[outfitId];
        if (!info) return false;
        const owned = this.getOutfitOwnedCount(outfitId);
        if (owned <= 0) {
          this.toast(`背包里还没有「${info.name}」，去商店「🧣 套装」买一件吧！`);
          return false;
        }
        const rem = this.getOutfitRemainingCount(outfitId, cat.id);
        if (rem <= 0) {
          const wearers = this.getOutfitWearers(outfitId).map((c) => c.name).join('、');
          this.toast(`「${info.name}」已全部穿完（${owned}/${owned}件，正由 ${wearers} 穿着），去商店多买几件或先脱下吧！`);
          return false;
        }
      }
      cat.outfitId = outfitId || null;
      if (Audio.equipOutfit) Audio.equipOutfit();
      else Audio.coin();
      this._spawnSparkles(cat.x + 6, cat.y - cat.z - 2, 8);
      if (outfitId && C.CAT_OUTFITS && C.CAT_OUTFITS[outfitId]) {
        const info = C.CAT_OUTFITS[outfitId];
        this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `${info.icon} 换上${info.name}!`, '#ffd166');
        this.toast(`${info.icon} 已给 ${cat.name} 换上「${info.name}」（剩余 ${this.getOutfitRemainingCount(outfitId)}/${this.getOutfitOwnedCount(outfitId)} 件）！`);
      } else {
        this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '✨ 已卸下套装', '#adb5bd');
        this.toast(`✨ 已帮 ${cat.name} 脱下套装，衣服已放回衣橱~`);
      }
      this.save();
      this._notifyUI();
      return true;
    }

    /** 查询某类功能的所有可用点位 ID（同时覆盖基础家具 + 所有加购的额外家具！） */
    _getSpotIdsByRole(role) {
      const ids = [];
      if (role === 'bed') {
        if (this.furniture.cozyBed) ids.push('bedLeft', 'bedRight');
      } else if (role === 'sofa') {
        ids.push('sofaLeft', 'sofaRight');
      } else if (role === 'treeTop') {
        ids.push('treeTop');
      } else if (role === 'treeMid') {
        ids.push('treeMid');
      } else if (role === 'heater') {
        if (this.furniture.heater) ids.push('heaterSpot1', 'heaterSpot2', 'heaterSpot3');
      } else if (role === 'fishTank') {
        if (this.furniture.fishTank) ids.push('fishTankView');
      } else if (role === 'box') {
        ids.push('cardboardBox');
      } else if (role === 'rug') {
        ids.push('rugCenter');
      } else if (role === 'acVent') {
        if (this.furniture.airCon) ids.push('acVentSpot');
      } else if (role === 'waterCool') {
        ids.push('waterCoolSpot');
      } else if (role === 'underHide') {
        ids.push('underSofa');
        if (this.furniture.cozyBed) ids.push('underBed');
      } else if (role === 'scratchSofa') {
        ids.push('scratchSofa');
      } else if (role === 'scratchTree') {
        ids.push('scratchTree');
      }

      for (const sid of this._dynamicSpotIds || []) {
        const sp = C.SPOTS[sid];
        if (sp && sp.role === role) ids.push(sid);
      }
      return ids;
    }

    /** 同步动态家具坐标 → 实时刷新全部猫点位、360°碗位、偷看点位、地板边界与正在家具上休息的猫！ */
    syncFurnitureLayout() {
      const L = this.furnitureLayout || (this.furnitureLayout = this._makeDefaultLayout());
      const defAll = C.DEFAULT_FURNITURE_LAYOUT || {};
      const worldW = this.getWorldWidth();
      C.FLOOR_BOUNDS.maxX = worldW - 16;
      this.cameraX = clamp(this.cameraX || 0, 0, this.getMaxCameraX());

      const getPos = (id) => {
        const d = defAll[id] || { x: 0, y: 0, w: 16, h: 16 };
        if (!L[id]) L[id] = { x: d.x, y: d.y };
        L[id].x = clamp(Math.round(L[id].x), 2, Math.max(2, worldW - d.w - 2));
        if (d.type === 'wall') {
          if (id === 'airCon') L[id].y = clamp(Math.round(L[id].y), 4, 34);
          else if (id === 'hammockPod') L[id].y = clamp(Math.round(L[id].y), 6, 74);
          else if (id === 'sofa' || id === 'cozyBed') L[id].y = clamp(Math.round(L[id].y), 80, 152);
          else L[id].y = d.y;
        } else {
          // 开放更大可拖放区域：地板家具可一直往上拖到与猫爬架/沙发同一行 (y=86)！
          L[id].y = clamp(Math.round(L[id].y), 86, C.HEIGHT - d.h - 2);
        }
        return L[id];
      };
      if (L.robotDock) getPos('robotDock');
      if (Array.isArray(this.extraFurniture)) {
        for (const ef of this.extraFurniture) {
          if (ef && ef.kind === 'robotDock' && ef.y !== 92) ef.y = 92;
        }
      }

      const sofa = getPos('sofa');
      const bed = getPos('cozyBed');
      const tree = getPos('catTree');
      const box = getPos('cardboardBox');
      const rug = getPos('rug');
      const tank = getPos('fishTank');
      const heater = getPos('heater');
      const ac = getPos('airCon');
      const food = getPos('foodBowl');
      const water = getPos('waterBowl');
      const litter = getPos('litterBox');
      getPos('lamp');

      const sofaDy = sofa.y - 84;
      const bedDy = bed.y - 86;
      C.SPOTS.sofaLeft.x = sofa.x + 8;       C.SPOTS.sofaLeft.y = 107 + sofaDy; C.SPOTS.sofaLeft.depthY = 108 + sofaDy;
      C.SPOTS.sofaRight.x = sofa.x + 26;     C.SPOTS.sofaRight.y = 107 + sofaDy; C.SPOTS.sofaRight.depthY = 108 + sofaDy;
      C.SPOTS.underSofa.x = sofa.x + 16;     C.SPOTS.underSofa.y = 112 + sofaDy; C.SPOTS.underSofa.depthY = 113 + sofaDy;
      C.SPOTS.scratchSofa.x = clamp(sofa.x + 44, 12, worldW - 16); C.SPOTS.scratchSofa.y = 104 + sofaDy;

      C.SPOTS.bedLeft.x = bed.x + 3;         C.SPOTS.bedLeft.y = 109 + bedDy; C.SPOTS.bedLeft.depthY = 109 + bedDy;
      C.SPOTS.bedRight.x = bed.x + 20;       C.SPOTS.bedRight.y = 109 + bedDy; C.SPOTS.bedRight.depthY = 109 + bedDy;
      C.SPOTS.underBed.x = bed.x + 12;       C.SPOTS.underBed.y = 114 + bedDy; C.SPOTS.underBed.depthY = 115 + bedDy;

      C.SPOTS.treeTop.x = tree.x + 12;       C.SPOTS.treeTop.y = 98;
      C.SPOTS.treeMid.x = tree.x;            C.SPOTS.treeMid.y = 98;
      C.SPOTS.scratchTree.x = tree.x + 5;    C.SPOTS.scratchTree.y = 104;

      C.SPOTS.cardboardBox.x = box.x + 7;    C.SPOTS.cardboardBox.y = box.y + 7;
      C.SPOTS.rugCenter.x = rug.x + 22;      C.SPOTS.rugCenter.y = rug.y + 13;
      C.SPOTS.fishTankView.x = clamp(tank.x + 23, 14, worldW - 16); C.SPOTS.fishTankView.y = clamp(tank.y + 18, 114, 186);

      C.SPOTS.heaterSpot1.x = clamp(heater.x - 11, 14, worldW - 16); C.SPOTS.heaterSpot1.y = clamp(heater.y + 4, 116, 186);
      C.SPOTS.heaterSpot2.x = clamp(heater.x + 19, 14, worldW - 16); C.SPOTS.heaterSpot2.y = clamp(heater.y + 4, 116, 186);
      C.SPOTS.heaterSpot3.x = clamp(heater.x + 2, 14, worldW - 16);  C.SPOTS.heaterSpot3.y = clamp(heater.y + 10, 118, 188);

      C.SPOTS.acVentSpot.x = clamp(ac.x + 6, 14, worldW - 16);       C.SPOTS.acVentSpot.y = 118;
      C.SPOTS.waterCoolSpot.x = clamp(water.x - 18, 14, worldW - 16); C.SPOTS.waterCoolSpot.y = clamp(water.y + 3, 114, 186);

      // 清理旧动态家具点位，再为所有加购的额外家具注册独立点位 / 360°碗位 / 厕位 / 偷看位！
      for (const oldId of this._dynamicSpotIds || []) {
        delete C.SPOTS[oldId];
      }
      this._dynamicSpotIds = [];
      const regSpot = (id, obj) => {
        C.SPOTS[id] = Object.assign({ id }, obj);
        this._dynamicSpotIds.push(id);
      };

      // 360° 餐位 / 水位 / 厕位跟随碗盆、自动喂食器、智能猫砂机实时移动（仅注册实际摆放在房间的家具，删掉普通盆后自动使用智能款！）
      C.STATION_SLOTS.food = [];
      C.STATION_SLOTS.water = [];
      C.STATION_SLOTS.litter = [];

      const regFoodSlots = (sid, fx, fy) => {
        C.STATION_SLOTS.food.push(
          { id: `${sid}_L`, stationId: sid, x: clamp(fx - 11, 10, worldW - 14), y: fy - 1, z: 0, dir: 1,  facing: 'right' },
          { id: `${sid}_R`, stationId: sid, x: clamp(fx + 14, 10, worldW - 14), y: fy - 1, z: 0, dir: -1, facing: 'left' },
          { id: `${sid}_T`, stationId: sid, x: fx + 2,                          y: clamp(fy - 7, 112, 186), z: 0, dir: 1, facing: 'down' },
          { id: `${sid}_B`, stationId: sid, x: fx + 2,                          y: clamp(fy + 5, 114, 188), z: 0, dir: 1, facing: 'up' }
        );
      };
      const regAutoFeederSlots = (sid, fx, fy) => {
        // 🤖 自动喂食器一次严格最多两只猫一左一右同时干饭！
        const by = clamp(fy + 9, 112, 186);
        C.STATION_SLOTS.food.push(
          { id: `${sid}_L`, stationId: sid, isAutoFeeder: true, x: clamp(fx - 10, 10, worldW - 14), y: by, z: 0, dir: 1,  facing: 'right' },
          { id: `${sid}_R`, stationId: sid, isAutoFeeder: true, x: clamp(fx + 13, 10, worldW - 14), y: by, z: 0, dir: -1, facing: 'left' }
        );
      };
      const regWaterSlots = (sid, wx, wy, isFountain = false) => {
        C.STATION_SLOTS.water.push(
          { id: `${sid}_L`, stationId: sid, isWaterFountain: isFountain, x: clamp(wx - 11, 10, worldW - 14), y: wy - 1, z: 0, dir: 1,  facing: 'right' },
          { id: `${sid}_R`, stationId: sid, isWaterFountain: isFountain, x: clamp(wx + 14, 10, worldW - 14), y: wy - 1, z: 0, dir: -1, facing: 'left' },
          { id: `${sid}_T`, stationId: sid, isWaterFountain: isFountain, x: wx + 2,                          y: clamp(wy - 7, 112, 186), z: 0, dir: 1, facing: 'down' },
          { id: `${sid}_B`, stationId: sid, isWaterFountain: isFountain, x: wx + 2,                          y: clamp(wy + 5, 114, 188), z: 0, dir: 1, facing: 'up' }
        );
      };
      const regSmartLitterSlots = (sid, sx, sy) => {
        // 🛸 智能猫砂机一次最多同时进入 2 只猫！
        C.STATION_SLOTS.litter.push(
          { id: `${sid}_sl0`, stationId: sid, boxUid: sid, isSmartLitter: true, smartLitterId: sid, x: clamp(sx + 5, 10, worldW - 14), y: clamp(sy + 9, 112, 188), z: 0, dir: 1, facing: 'right' },
          { id: `${sid}_sl1`, stationId: sid, boxUid: sid, isSmartLitter: true, smartLitterId: sid, x: clamp(sx + 7, 10, worldW - 14), y: clamp(sy + 10, 112, 188), z: 0, dir: -1, facing: 'left' }
        );
      };

      if (this.isFurniturePlaced('foodBowl')) regFoodSlots('food', food.x, food.y);
      if (this.isFurniturePlaced('waterBowl')) regWaterSlots('water', water.x, water.y, false);
      if (this.isFurniturePlaced('waterFountain')) {
        const wf = getPos('waterFountain');
        regWaterSlots('waterFountain', wf.x, wf.y, true);
      }
      if (this.isFurniturePlaced('litterBox')) {
        C.STATION_SLOTS.litter.push({ id: 'litter_0', stationId: 'base', boxUid: 'base', x: litter.x + 8, y: litter.y + 3, z: 0, dir: 1, facing: 'right' });
      }
      if (this.isFurniturePlaced('autoFeeder')) {
        const af = getPos('autoFeeder');
        regAutoFeederSlots('autoFeeder', af.x, af.y);
      }
      if (this.isFurniturePlaced('smartLitter')) {
        const sl = getPos('smartLitter');
        regSmartLitterSlots('smartLitter', sl.x, sl.y);
      }

      // 扩建新厅高台点位（Lv.2 阳光侧厅窗台 / Lv.3 全景窗台 + 空中长猫道！）
      if (this.houseLevel >= 1) {
        C.SPOTS.windowSill2 = { id: 'windowSill2', name: '侧厅阳光窗台', x: 184, y: 93, z: 48, elevated: true, warm: false, depthY: 98 };
        C.SPOTS.sunbeam2 = { id: 'sunbeam2', name: '侧厅阳光斑', x: 186, y: 124, z: 0, elevated: false, warm: true };
      } else {
        delete C.SPOTS.windowSill2;
        delete C.SPOTS.sunbeam2;
      }
      if (this.houseLevel >= 2) {
        C.SPOTS.windowSill3 = { id: 'windowSill3', name: '露台全景窗台', x: 280, y: 93, z: 48, elevated: true, warm: false, depthY: 98 };
        C.SPOTS.catwalkL = { id: 'catwalkL', name: '空中猫道左', x: 258, y: 93, z: 48, elevated: true, warm: false, depthY: 98 };
        C.SPOTS.catwalkR = { id: 'catwalkR', name: '空中猫道右', x: 306, y: 93, z: 48, elevated: true, warm: false, depthY: 98 };
      } else {
        delete C.SPOTS.windowSill3;
        delete C.SPOTS.catwalkL;
        delete C.SPOTS.catwalkR;
      }

      // 家具后偷看点位同步更新（只为当前真实摆放在房间里的家具注册偷看点位，彻底杜绝无掩体浮空猫头！）
      C.PEEK_SPOTS = [];
      if (this.isFurniturePlaced('fishTank')) {
        C.PEEK_SPOTS.push({ id: 'peek_tank', name: '鱼缸右侧后', x: tank.x + 19, y: tank.y + 8, side: 1, sortY: tank.y + 22, reqFurniture: 'fishTank', approachX: tank.x + 25, approachY: tank.y + 18 });
      }
      if (this.isFurniturePlaced('cardboardBox')) {
        C.PEEK_SPOTS.push(
          { id: 'peek_box_r', name: '纸箱右侧后', x: box.x + 26, y: box.y + 4, side: 1, sortY: box.y + 16, reqFurniture: null, approachX: box.x + 31, approachY: box.y + 8 },
          { id: 'peek_box_l', name: '纸箱左侧后', x: Math.max(4, box.x), y: box.y + 4, side: -1, sortY: box.y + 16, reqFurniture: null, approachX: Math.max(8, box.x - 6), approachY: Math.max(114, box.y + 8) }
        );
      }
      if (this.isFurniturePlaced('sofa')) {
        C.PEEK_SPOTS.push({ id: 'peek_sofa', name: '沙发右扶手后', x: sofa.x + 46, y: sofa.y + 13, side: 1, sortY: sofa.y + 22, reqFurniture: null, approachX: sofa.x + 47, approachY: sofa.y + 30 });
      }
      if (this.isFurniturePlaced('cozyBed')) {
        C.PEEK_SPOTS.push({ id: 'peek_bed', name: '大床右侧后', x: bed.x + 36, y: bed.y + 13, side: 1, sortY: bed.y + 21, reqFurniture: 'cozyBed', approachX: bed.x + 37, approachY: bed.y + 30 });
      }

      // V0.7.0 全新 12 款家具 + 所有有高度家具的高台跳上点位 & 钻入式窝洞点位注册！
      const regNewKindSpots = (kind, fx, fy, uidPrefix) => {
        if (kind === 'table') {
          regSpot(`${uidPrefix}_tableTop`, { name: '原木餐桌面', role: 'tableTop', x: fx + 9, y: clamp(fy + 16, 118, 188), z: 20, elevated: true, warm: false, depthY: fy + 18.2 });
          regSpot(`${uidPrefix}_underTable`, { name: '餐桌底镂空位', role: 'underHide', x: fx + 9, y: clamp(fy + 7, 114, 186), z: 0, elevated: false, warm: true, depthY: fy + 15.5 });
        } else if (kind === 'bookshelf') {
          regSpot(`${uidPrefix}_shelfTop`, { name: '书架顶层', role: 'bookshelfTop', x: fx + 5, y: 94, z: 59, elevated: true, warm: false, depthY: 99 });
        } else if (kind === 'cactusScratcher') {
          // 🌵 V0.8.6 精准贴合仙人掌柱身磨爪：默认站柱右侧面朝左(-1)狂抓；若仙人掌紧贴右墙则自动改站柱左侧面朝右(+1)！
          const standRight = (fx + 22 <= worldW);
          const sx = standRight ? clamp(fx + 10, 8, worldW - 14) : clamp(fx - 8, 6, worldW - 14);
          const sDir = standRight ? -1 : 1;
          regSpot(`${uidPrefix}_cactus`, { name: '仙人掌抓柱位', role: 'cactus', scratchDir: sDir, x: sx, y: clamp(fy + 13, 114, 186), z: 0, elevated: false, warm: false, depthY: fy + 21 });
        } else if (kind === 'catWheel') {
          const wheelId = uidPrefix === 'base_catWheel' ? 'catWheel' : uidPrefix;
          const wy = clamp(fy + 15, 114, 186);
          const wz = clamp(wy - (fy + 11), 2, 14);
          regSpot(`${uidPrefix}_wheel`, { name: '静音猫跑轮内', role: 'wheel', wheelId, x: fx + 7, y: wy, z: wz, elevated: false, warm: false, depthY: fy + 21 });
        } else if (kind === 'catGrass') {
          regSpot(`${uidPrefix}_grass`, { name: '猫草啃食位', role: 'grass', x: clamp(fx - 9, 10, worldW - 14), y: clamp(fy + 4, 114, 186), z: 0, elevated: false, warm: false });
        } else if (kind === 'hammockPod') {
          regSpot(`${uidPrefix}_hammock`, { name: '太空舱吊篮内', role: 'hammock', enclosed: true, furnId: uidPrefix === 'base_hammockPod' ? 'hammockPod' : uidPrefix, x: fx + 5, y: 95, z: clamp(95 - (fy + 10), 10, 82), elevated: true, warm: true, depthY: 100 });
        } else if (kind === 'retroTv') {
          regSpot(`${uidPrefix}_tvView`, { name: '电视前观影位', role: 'tv', x: clamp(fx + 5, 12, worldW - 14), y: clamp(fy + 22, 118, 188), z: 0, elevated: false, warm: false });
          regSpot(`${uidPrefix}_tvTop`, { name: '复古电视机顶', role: 'tvTop', x: fx + 5, y: clamp(fy + 18, 118, 188), z: 26, elevated: true, warm: true, depthY: fy + 21 });
        } else if (kind === 'miniPiano') {
          regSpot(`${uidPrefix}_piano`, { name: '迷你钢琴演奏位', role: 'piano', x: fx + 5, y: clamp(fy + 6, 114, 186), z: 0, elevated: false, warm: false });
          regSpot(`${uidPrefix}_pianoTop`, { name: '迷你钢琴顶', role: 'pianoTop', x: fx + 5, y: clamp(fy + 11, 114, 188), z: 18, elevated: true, warm: false, depthY: fy + 14 });
        } else if (kind === 'plantStand') {
          regSpot(`${uidPrefix}_plantTop`, { name: '阳台花架顶', role: 'plantTop', x: fx + 2, y: clamp(fy + 20, 116, 188), z: 22, elevated: true, warm: false, depthY: fy + 22 });
          C.PEEK_SPOTS.push({ id: `peek_${uidPrefix}`, name: '花架绿植右侧后', x: fx + 16, y: fy + 8, side: 1, sortY: fy + 20, reqFurniture: null, approachX: clamp(fx + 22, 14, worldW - 14), approachY: clamp(fy + 16, 114, 186) });
        } else if (kind === 'smartLitter') {
          regSpot(`${uidPrefix}_slTop`, { name: '智能猫砂机顶', role: 'slTop', x: fx + 5, y: clamp(fy + 17, 116, 188), z: 24, elevated: true, warm: false, depthY: fy + 20 });
        } else if (kind === 'catTent') {
          regSpot(`${uidPrefix}_tent`, { name: '三角猫帐篷内', role: 'tent', enclosed: true, furnId: uidPrefix === 'base_catTent' ? 'catTent' : uidPrefix, x: fx + 5, y: clamp(fy + 9, 114, 186), z: 0, elevated: false, warm: true, depthY: fy + 16 });
        }
      };

      const v07Kinds = ['table', 'bookshelf', 'cactusScratcher', 'catWheel', 'catGrass', 'hammockPod', 'retroTv', 'miniPiano', 'plantStand', 'autoFeeder', 'smartLitter', 'catTent', 'xmasTree', 'cnyLantern', 'pumpkinLamp'];
      for (const k of v07Kinds) {
        const p = getPos(k);
        if (this.isFurniturePlaced(k)) regNewKindSpots(k, p.x, p.y, `base_${k}`);
      }
      // 🐠 发光鱼缸顶 + ❄️ 壁挂空调顶 + 🏰 猫爬架底层猫窝洞（基础件注册）
      if (this.isFurniturePlaced('fishTank')) {
        regSpot('base_tankTop', { name: '发光鱼缸顶', role: 'tankTop', x: tank.x + 3, y: clamp(tank.y + 22, 118, 188), z: 29, elevated: true, warm: true, depthY: tank.y + 25 });
      }
      if (this.isFurniturePlaced('airCon')) {
        const acPos = getPos('airCon');
        regSpot('base_acTop', { name: '壁挂空调顶', role: 'acTop', x: acPos.x + 12, y: 94, z: clamp(94 - Math.max(6, acPos.y - 3), 62, 88), elevated: true, warm: false, depthY: 98 });
      }
      if (this.isFurniturePlaced('catTree')) {
        regSpot('base_treeHouse', { name: '猫爬架猫窝洞', role: 'treeHouse', enclosed: true, furnId: 'catTree', x: tree.x + 14, y: 98, z: 4, elevated: false, warm: true, depthY: 103 });
      }

      // 🛋️ 为每一件额外加购家具注册完整互动点位（确保猫猫会主动去用所有新买的猫粮碗/自动喂食器/猫砂盆/智能猫砂机/暖炉/大床/沙发/猫爬架/鱼缸！）
      for (const ef of this.extraFurniture || []) {
        const d = defAll[ef.kind];
        if (!d) continue;
        ef.x = clamp(Math.round(ef.x), 2, Math.max(2, worldW - d.w - 2));
        if (d.type === 'wall') {
          if (ef.kind === 'airCon') ef.y = clamp(Math.round(ef.y), 4, 34);
          else if (ef.kind === 'hammockPod') ef.y = clamp(Math.round(ef.y), 6, 74);
          else if (ef.kind === 'sofa' || ef.kind === 'cozyBed') ef.y = clamp(Math.round(ef.y), 80, 152);
          else ef.y = d.y;
        } else {
          ef.y = clamp(Math.round(ef.y), 86, C.HEIGHT - d.h - 2);
        }
        const uid = ef.uid;
        if (ef.kind === 'foodBowl') {
          regFoodSlots(uid, ef.x, ef.y);
        } else if (ef.kind === 'autoFeeder') {
          regAutoFeederSlots(uid, ef.x, ef.y);
        } else if (ef.kind === 'waterBowl') {
          regWaterSlots(uid, ef.x, ef.y, false);
          regSpot(`${uid}_waterCool`, { name: '新水碗纳凉位', role: 'waterCool', x: clamp(ef.x - 16, 14, worldW - 16), y: clamp(ef.y + 3, 114, 186), z: 0, elevated: false, cool: true });
        } else if (ef.kind === 'waterFountain') {
          regWaterSlots(uid, ef.x, ef.y, true);
          regSpot(`${uid}_fountainCool`, { name: '新饮水机纳凉位', role: 'waterCool', x: clamp(ef.x - 16, 14, worldW - 16), y: clamp(ef.y + 3, 114, 186), z: 0, elevated: false, cool: true });
        } else if (ef.kind === 'litterBox') {
          C.STATION_SLOTS.litter.push({ id: `${uid}_0`, stationId: uid, boxUid: uid, x: ef.x + 8, y: ef.y + 3, z: 0, dir: 1, facing: 'right' });
        } else if (ef.kind === 'smartLitter') {
          regSmartLitterSlots(uid, ef.x, ef.y);
        } else if (ef.kind === 'cozyBed') {
          regSpot(`${uid}_bedL`, { name: '新大床枕边', role: 'bed', x: ef.x + 3, y: 109, z: 12, elevated: true, warm: true, depthY: 109 });
          regSpot(`${uid}_bedR`, { name: '新大床被窝', role: 'bed', x: ef.x + 20, y: 109, z: 12, elevated: true, warm: true, depthY: 109 });
          regSpot(`${uid}_underBed`, { name: '新床底缝隙', role: 'underHide', x: ef.x + 12, y: 114, z: 0, elevated: false, warm: true, depthY: 115 });
          C.PEEK_SPOTS.push({ id: `peek_${uid}`, name: '新大床右侧后', x: ef.x + 35, y: 99, side: 1, sortY: 107, reqFurniture: null, approachX: ef.x + 37, approachY: 116 });
        } else if (ef.kind === 'sofa') {
          regSpot(`${uid}_sofaL`, { name: '新沙发左边', role: 'sofa', x: ef.x + 8, y: 107, z: 14, elevated: true, warm: true, depthY: 108 });
          regSpot(`${uid}_sofaR`, { name: '新沙发右边', role: 'sofa', x: ef.x + 26, y: 107, z: 14, elevated: true, warm: true, depthY: 108 });
          regSpot(`${uid}_underSofa`, { name: '新沙发底缝隙', role: 'underHide', x: ef.x + 16, y: 112, z: 0, elevated: false, warm: true, depthY: 113 });
          regSpot(`${uid}_scratchSofa`, { name: '新沙发磨爪位', role: 'scratchSofa', x: clamp(ef.x + 44, 12, worldW - 16), y: 104, z: 0, elevated: false, warm: false });
          C.PEEK_SPOTS.push({ id: `peek_${uid}`, name: '新沙发扶手后', x: ef.x + 45, y: 97, side: 1, sortY: 106, reqFurniture: null, approachX: ef.x + 47, approachY: 114 });
        } else if (ef.kind === 'catTree') {
          regSpot(`${uid}_treeTop`, { name: '新猫爬架顶层', role: 'treeTop', x: ef.x + 12, y: 98, z: 67, elevated: true, warm: true, depthY: 102 });
          regSpot(`${uid}_treeMid`, { name: '新猫爬架中层', role: 'treeMid', x: ef.x, y: 98, z: 37, elevated: true, warm: true, depthY: 102 });
          regSpot(`${uid}_treeHouse`, { name: '新爬架猫窝洞', role: 'treeHouse', enclosed: true, furnId: uid, x: ef.x + 14, y: 98, z: 4, elevated: false, warm: true, depthY: 103 });
          regSpot(`${uid}_scratchTree`, { name: '新爬架磨爪位', role: 'scratchTree', x: ef.x + 5, y: 104, z: 0, elevated: false, warm: false });
        } else if (ef.kind === 'airCon') {
          regSpot(`${uid}_acTop`, { name: '新空调顶', role: 'acTop', x: ef.x + 12, y: 94, z: clamp(94 - Math.max(6, ef.y - 3), 62, 88), elevated: true, warm: false, depthY: 98 });
        } else if (ef.kind === 'heater') {
          regSpot(`${uid}_heat1`, { name: '新暖炉左边', role: 'heater', x: clamp(ef.x - 11, 14, worldW - 16), y: clamp(ef.y + 4, 116, 186), z: 0, elevated: false, warm: true });
          regSpot(`${uid}_heat2`, { name: '新暖炉右边', role: 'heater', x: clamp(ef.x + 19, 14, worldW - 16), y: clamp(ef.y + 4, 116, 186), z: 0, elevated: false, warm: true });
        } else if (ef.kind === 'fishTank') {
          regSpot(`${uid}_tankView`, { name: '新鱼缸观鱼位', role: 'fishTank', x: clamp(ef.x + 23, 14, worldW - 16), y: clamp(ef.y + 18, 114, 186), z: 0, elevated: false, warm: false });
          regSpot(`${uid}_tankTop`, { name: '新鱼缸顶', role: 'tankTop', x: ef.x + 3, y: clamp(ef.y + 22, 118, 188), z: 29, elevated: true, warm: true, depthY: ef.y + 25 });
          C.PEEK_SPOTS.push({ id: `peek_${uid}`, name: '新鱼缸右侧后', x: ef.x + 18, y: ef.y + 8, side: 1, sortY: ef.y + 22, reqFurniture: null, approachX: ef.x + 25, approachY: ef.y + 18 });
        } else if (ef.kind === 'cardboardBox') {
          regSpot(`${uid}_box`, { name: '新快递纸箱', role: 'box', boxUid: uid, x: ef.x + 7, y: ef.y + 7, z: 0, elevated: false, warm: true });
          C.PEEK_SPOTS.push({ id: `peek_${uid}`, name: '新纸箱右侧后', x: ef.x + 25, y: ef.y + 4, side: 1, sortY: ef.y + 16, reqFurniture: null, approachX: ef.x + 31, approachY: ef.y + 8 });
        } else if (ef.kind === 'rug') {
          regSpot(`${uid}_rug`, { name: '新温暖地毯', role: 'rug', x: ef.x + 22, y: ef.y + 13, z: 0, elevated: false, warm: true });
        } else if (ef.kind === 'airCon') {
          regSpot(`${uid}_acVent`, { name: '新空调出风口', role: 'acVent', x: clamp(ef.x + 6, 14, worldW - 16), y: 118, z: 0, elevated: false, warm: true, cool: true });
        } else {
          regNewKindSpots(ef.kind, ef.x, ef.y, uid);
        }
      }

      // 同步主点位与排队点位，自动回退到当前实际摆放的第一件吃/喝/拉设施（删掉普通碗/盆后不指空！）
      const primaryFood = C.STATION_SLOTS.food[0] || { x: clamp(food.x - 11, 12, worldW - 16), y: food.y - 1 };
      const primaryWater = C.STATION_SLOTS.water[0] || { x: clamp(water.x - 11, 12, worldW - 16), y: water.y - 1 };
      const primaryLitter = C.STATION_SLOTS.litter[0] || { x: litter.x + 8, y: litter.y + 3 };
      C.SPOTS.foodBowl.x = primaryFood.x;   C.SPOTS.foodBowl.y = primaryFood.y;
      C.SPOTS.waterBowl.x = primaryWater.x; C.SPOTS.waterBowl.y = primaryWater.y;
      C.SPOTS.litterBox.x = primaryLitter.x; C.SPOTS.litterBox.y = primaryLitter.y;
      C.QUEUE_SPOTS.food   = { x: clamp(primaryFood.x - 16, 18, worldW - 22), y: primaryFood.y };
      C.QUEUE_SPOTS.water  = { x: clamp(primaryWater.x - 16, 18, worldW - 22), y: primaryWater.y };
      C.QUEUE_SPOTS.litter = { x: clamp(primaryLitter.x - 20, 18, worldW - 22), y: primaryLitter.y };

      // 如果有猫正好停在被拖动的家具/点位上，跟着家具平稳同步移动，绝不悬空！
      if (Array.isArray(this.cats)) {
        for (const c of this.cats) {
          if (c.state === 'at_vet' || c.state === 'jump') continue;
          if (c.spotId && C.SPOTS[c.spotId]) {
            const sp = C.SPOTS[c.spotId];
            c.x = sp.x;
            c.y = sp.y;
            c.z = sp.z;
          } else if (c.spotId) {
            const allSlots = [...C.STATION_SLOTS.food, ...C.STATION_SLOTS.water, ...C.STATION_SLOTS.litter];
            const sl = allSlots.find((s) => s.id === c.spotId);
            if (sl) {
              c.x = sl.x; c.y = sl.y; c.z = 0;
            } else {
              const pk = C.PEEK_SPOTS.find((p) => p.id === c.spotId);
              if (pk) { c.x = pk.x; c.y = pk.y; c.peekSortY = pk.sortY; }
            }
          }
          c.x = clamp(c.x, 4, worldW - 14);
        }
      }
    }

    toggleEditMode(forceVal = null) {
      const next = forceVal !== null ? Boolean(forceVal) : !this.editMode;
      if (next && !this.editMode) {
        // 📸 进入装修前先完整快照当前摆设状态（仅在点击「✅ 完成」时才写入存档，点「❌ 取消」可一键还原！）
        this._editSnapshot = JSON.parse(JSON.stringify({
          furnitureLayout: this.furnitureLayout || this._makeDefaultLayout(),
          extraFurniture: this.extraFurniture || [],
          hiddenBaseFurniture: this.hiddenBaseFurniture || {},
          ownedFurnitureCounts: this.ownedFurnitureCounts || {},
          furniture: this.furniture || {},
          coins: this.coins,
          poops: this.poops || [],
        }));
        this.editMode = true;
        this.draggingFurnId = null;
        this.selectedEditFurnId = null;
        this.wandMode = false;
        this.toast('🛠️ 装修模式已开启！按住家具拖动，单击家具可收起或卖掉，点「✅ 完成」保存~');
        Audio.click();
        this._notifyUI();
        return true;
      }
      if (!next && this.editMode) {
        return this.confirmEditMode();
      }
      return this.editMode;
    }

    /** 🛠️ V0.8.7 校验单个家具是否符合当前摆放条件（用于装修中实时绿/红框渲染 + 点击✅完成统一校验！） */
    isFurniturePlacementValid(f) {
      if (!f) return true;
      if (f.kind === 'robotDock') return this.isRobotDockClear(f.x, f.y, f.id);
      if (f.kind === 'hammockPod') return this.isHammockPodWallValid(f.x, f.y);
      return true;
    }

    /** 🛠️ 校验全屋已摆放家具，返回全部不符合摆放条件的列表 */
    validateEditLayout() {
      const invalid = [];
      for (const f of this.getAllFurnitureItems()) {
        if (f.kind === 'robotDock' && !this.isRobotDockClear(f.x, f.y, f.id)) {
          invalid.push({ item: f, reason: '周围紧贴了其他家具，需留出进出净空区' });
        } else if (f.kind === 'hammockPod' && !this.isHammockPodWallValid(f.x, f.y)) {
          invalid.push({ item: f, reason: '挡住了窗户或窗帘，需移到旁边空墙面' });
        }
      }
      return invalid;
    }

    /** ✅ 完成装修：先统一校验所有家具是否符合摆放条件，有红框冲突则拦截并提示修改！ */
    confirmEditMode() {
      const invalid = this.validateEditLayout();
      if (invalid.length > 0) {
        const first = invalid[0].item;
        this.selectedEditFurnId = first.id;
        // 若冲突家具在视野外，自动滑屏过去方便玩家一眼看到红框！
        const maxCam = this.getMaxCameraX();
        if (maxCam > 0) {
          this.setCameraX(clamp(first.x - 60, 0, maxCam));
        }
        const msg = invalid.map((e) => `「${e.item.name}」${e.reason}`).join('；');
        Audio.sneeze ? Audio.sneeze() : Audio.click();
        this.toast(`⚠️ 存在不符合摆放条件的家具：${msg}！请先移到绿框位置再点完成~`);
        this._notifyUI();
        return true;
      }
      this.editMode = false;
      this.draggingFurnId = null;
      this.selectedEditFurnId = null;
      this._editSnapshot = null;
      this.syncFurnitureLayout();
      this.save();
      Audio.click();
      this.toast('✅ 装修摆设已保存生效！');
      this._notifyUI();
      return false;
    }

    /** ❌ 取消装修：彻底撤回本次进入装修后的全部拖动/增删/智能摆好修改！ */
    cancelEditMode() {
      if (this._editSnapshot) {
        const snap = this._editSnapshot;
        this.furnitureLayout = snap.furnitureLayout || this._makeDefaultLayout();
        this.extraFurniture = Array.isArray(snap.extraFurniture) ? snap.extraFurniture : [];
        this.hiddenBaseFurniture = snap.hiddenBaseFurniture || {};
        this.ownedFurnitureCounts = snap.ownedFurnitureCounts || {};
        this.furniture = Object.assign(this.furniture || {}, snap.furniture || {});
        if (typeof snap.coins === 'number') this.coins = snap.coins;
        if (Array.isArray(snap.poops)) this.poops = snap.poops;
      }
      this._editSnapshot = null;
      this.editMode = false;
      this.draggingFurnId = null;
      this.selectedEditFurnId = null;
      this.syncFurnitureLayout();
      Audio.click();
      this.toast('↩️ 已取消本次装修，家具已还原为进入前的摆设！');
      this._notifyUI();
      return false;
    }

    /** ✨ 一键智能摆好：根据当前房屋宽度（1/2/3 厅）均衡分布全屋家具，绝不挤在最左边，按功能分区整齐无重叠！ */
    smartAutoArrangeFurniture() {
      const defs = C.DEFAULT_FURNITURE_LAYOUT || {};
      const worldW = this.getWorldWidth();
      const wings = worldW >= 336 ? 3 : (worldW >= 240 ? 2 : 1);
      const wingBounds = wings === 1
        ? [{ x0: 4, x1: 140 }]
        : wings === 2
          ? [{ x0: 4, x1: 140 }, { x0: 146, x1: 236 }]
          : [{ x0: 4, x1: 140 }, { x0: 146, x1: 236 }, { x0: 242, x1: 332 }];
      const prevLitter = this.furnitureLayout.litterBox ? { ...this.furnitureLayout.litterBox } : { x: 106, y: 174 };
      const all = this.getAllFurnitureItems();

      const placedWall = [];
      const placedFloor = [];
      const wingWallLoad = new Array(wings).fill(0);
      const wingFloorLoad = new Array(wings).fill(0);

      const pickLightestWing = (loads, prefWing = null) => {
        if (prefWing !== null && prefWing < wings && loads[prefWing] <= Math.min(...loads) + 1) return prefWing;
        let best = 0;
        for (let i = 1; i < wings; i++) {
          if (loads[i] < loads[best]) best = i;
        }
        return best;
      };

      const overlaps = (list, x, y, w, h, pad = 2) => list.some((r) => (
        x < r.x + r.w + pad && x + w + pad > r.x && y < r.y + r.h + pad && y + h + pad > r.y
      ));

      const applyPos = (item, x, y) => {
        const d = defs[item.kind] || { w: 16, h: 16 };
        const cx = clamp(Math.round(x), 2, Math.max(2, worldW - d.w - 2));
        const cy = clamp(Math.round(y), 4, C.HEIGHT - d.h - 2);
        if (item.isExtra) {
          const ef = (this.extraFurniture || []).find((e) => e.uid === item.id);
          if (ef) { ef.x = cx; ef.y = cy; }
        } else {
          if (!this.furnitureLayout) this.furnitureLayout = this._makeDefaultLayout();
          this.furnitureLayout[item.kind] = { x: cx, y: cy };
        }
        return { x: cx, y: cy, w: d.w, h: d.h };
      };

      const findFreeSpot = (list, prefX, prefY, w, h, minX, maxX, minY, maxY, stepX = 6, stepY = 8) => {
        const cx0 = clamp(prefX, minX, Math.max(minX, maxX - w));
        const cy0 = clamp(prefY, minY, Math.max(minY, maxY - h));
        if (!overlaps(list, cx0, cy0, w, h, 2)) return { x: cx0, y: cy0 };
        let best = null;
        let bestDist = 1e9;
        for (let y = minY; y <= maxY - h; y += stepY) {
          for (let x = minX; x <= maxX - w; x += stepX) {
            if (!overlaps(list, x, y, w, h, 2)) {
              const dd = dist(x, y, cx0, cy0);
              if (dd < bestDist) { bestDist = dd; best = { x, y }; }
            }
          }
        }
        if (best) return best;
        // 实在放不下再放宽到全屋找空位
        for (let y = minY; y <= maxY - h; y += stepY) {
          for (let x = 4; x <= worldW - w - 4; x += stepX) {
            if (!overlaps(list, x, y, w, h, 1)) {
              const dd = dist(x, y, cx0, cy0);
              if (dd < bestDist) { bestDist = dd; best = { x, y }; }
            }
          }
        }
        return best || { x: cx0, y: cy0 };
      };

      // 1) 靠墙与高空家具：按已解锁厅数均衡分区（1厅全居中，2~3厅自动把大床/书架/吊篮/加购爬架沙发均匀铺进侧厅与露台！）
      const wallPrefWing = {
        sofa: 0, lamp: 0, catTree: 0, airCon: 0, robotDock: 0,
        cozyBed: wings >= 2 ? 1 : 0,
        bookshelf: wings >= 2 ? 1 : 0,
        hammockPod: wings >= 3 ? 2 : (wings >= 2 ? 1 : 0),
      };
      const wallOrder = ['airCon', 'sofa', 'cozyBed', 'catTree', 'bookshelf', 'robotDock', 'hammockPod', 'lamp'];
      const kindCount = {};
      for (const k of wallOrder) {
        const group = all.filter((f) => f.kind === k);
        for (const f of group) {
          const idx = kindCount[k] || 0;
          kindCount[k] = idx + 1;
          const wIdx = idx === 0
            ? pickLightestWing(wingWallLoad, wallPrefWing[k] ?? 0)
            : pickLightestWing(wingWallLoad, (wallPrefWing[k] + idx) % wings);
          wingWallLoad[wIdx] += 1;
          const wb = wingBounds[wIdx];
          const d = defs[k];
          let px = wb.x0 + 6, py = d.y;
          if (k === 'airCon') { px = wb.x1 - d.w - 4; py = 10; }
          else if (k === 'catTree') { px = wb.x1 - d.w - 4; py = 40; }
          else if (k === 'bookshelf') { px = wb.x0 + 4; py = 42; }
          else if (k === 'hammockPod') { px = wb.x0 + 12; py = 46; }
          else if (k === 'lamp') { px = Math.round((wb.x0 + wb.x1) * 0.5) - 6; py = 63; }
          else if (k === 'sofa') { px = wb.x0 + 6; py = 84; }
          else if (k === 'cozyBed') { px = Math.round((wb.x0 + wb.x1 - d.w) * 0.5); py = 86; }
          else if (k === 'robotDock') { px = wb.x0 + 6; py = 92; }
          const pos = (k === 'airCon' || k === 'lamp')
            ? { x: clamp(px, wb.x0, wb.x1 - d.w), y: py }
            : (k === 'robotDock'
              ? findFreeSpot(placedWall, px, 92, d.w, d.h, wb.x0 + 2, wb.x1 - 2, 92, 92, 5, 4)
              : (k === 'hammockPod'
                ? (() => {
                    for (const candX of [wb.x0 + 12, wb.x1 - d.w - 6, wb.x0 + 24, wb.x0 + 4]) {
                      for (const candY of [44, 20, 64]) {
                        if (this.isHammockPodWallValid(candX, candY)) return { x: candX, y: candY };
                      }
                    }
                    return { x: clamp(px, wb.x0, wb.x1 - d.w), y: 64 };
                  })()
                : findFreeSpot(placedWall, px, py, d.w, d.h, wb.x0, wb.x1, Math.max(8, py - 4), Math.min(114, py + 4), 5, 4)));
          placedWall.push(applyPos(f, pos.x, k === 'robotDock' ? 92 : pos.y));
        }
      }

      // 2) 地毯优先均匀铺在各厅中心地板！
      const rugs = all.filter((f) => f.kind === 'rug');
      rugs.forEach((f, idx) => {
        const wb = wingBounds[idx % wings];
        const d = defs.rug;
        applyPos(f, Math.round((wb.x0 + wb.x1 - d.w) * 0.5), 138);
      });

      // 3) 吃喝区与如厕区按厅均衡分布（普通碗盆在主厅、智能喂食器/饮水机/智能猫砂机与加购件自动匀进新厅！）
      const diningGroups = [
        { kind: 'foodBowl',      prefW: 0, ry: 122 },
        { kind: 'waterBowl',     prefW: 0, ry: 148 },
        { kind: 'autoFeeder',    prefW: wings >= 2 ? 1 : 0, ry: 120 },
        { kind: 'waterFountain', prefW: wings >= 2 ? 1 : 0, ry: 148 },
        { kind: 'catGrass',      prefW: wings >= 3 ? 2 : (wings >= 2 ? 1 : 0), ry: 158 },
      ];
      for (const dg of diningGroups) {
        const items = all.filter((x) => x.kind === dg.kind);
        items.forEach((f, idx) => {
          const wIdx = idx === 0 ? dg.prefW : pickLightestWing(wingFloorLoad, (dg.prefW + idx) % wings);
          wingFloorLoad[wIdx] += 1;
          const wb = wingBounds[wIdx];
          const d = defs[dg.kind];
          const prefX = wb.x1 - d.w - 6;
          const pos = findFreeSpot(placedFloor, prefX, dg.ry, d.w, d.h, wb.x0 + 4, wb.x1 - 2, 114, 166, 6, 8);
          placedFloor.push(applyPos(f, pos.x, pos.y));
        });
      }

      const litterGroups = [
        { kind: 'litterBox',   prefW: 0 },
        { kind: 'smartLitter', prefW: wings >= 2 ? 1 : 0 },
      ];
      for (const lg of litterGroups) {
        const items = all.filter((x) => x.kind === lg.kind);
        items.forEach((f, idx) => {
          const wIdx = idx === 0 ? lg.prefW : pickLightestWing(wingFloorLoad, (lg.prefW + idx) % wings);
          wingFloorLoad[wIdx] += 1;
          const wb = wingBounds[wIdx];
          const d = defs[lg.kind];
          const prefX = wb.x1 - d.w - 4;
          const pos = findFreeSpot(placedFloor, prefX, 174, d.w, d.h, wb.x0 + 4, wb.x1 - 2, 168, C.HEIGHT - 2, 6, 4);
          placedFloor.push(applyPos(f, pos.x, pos.y));
        });
      }

      // 4) 休闲娱乐家具严格按「最空房间优先」均匀洒满全屋每个厅，彻底告别全挤在最左边！
      const playKinds = ['fishTank', 'table', 'catWheel', 'cactusScratcher', 'retroTv', 'miniPiano', 'cardboardBox', 'catTent', 'heater', 'plantStand', 'xmasTree', 'pumpkinLamp'];
      const wingRowCursor = new Array(wings).fill(0);
      for (const k of playKinds) {
        for (const f of all.filter((x) => x.kind === k)) {
          const wIdx = pickLightestWing(wingFloorLoad);
          wingFloorLoad[wIdx] += 1;
          const wb = wingBounds[wIdx];
          const d = defs[k];
          const slotIdx = wingRowCursor[wIdx]++;
          const rows = [118, 146, 172];
          const prefY = rows[slotIdx % rows.length];
          const span = Math.max(20, (wb.x1 - wb.x0) - d.w - 10);
          const prefX = wb.x0 + 6 + Math.round(((Math.floor(slotIdx / 3) * 0.5 + (slotIdx % 2) * 0.35) % 0.85) * span);
          const pos = findFreeSpot(placedFloor, prefX, prefY, d.w, d.h, wb.x0 + 2, wb.x1 - 2, 114, C.HEIGHT - 2, 6, 8);
          placedFloor.push(applyPos(f, pos.x, pos.y));
        }
      }

      const nextLitter = this.furnitureLayout.litterBox || { x: 106, y: 174 };
      const dx = nextLitter.x - prevLitter.x;
      const dy = nextLitter.y - prevLitter.y;
      for (const p of this.poops) { p.x = clamp(p.x + dx, 6, worldW - 6); p.y = clamp(p.y + dy, 114, C.HEIGHT - 6); }

      this.syncFurnitureLayout();
      if (!this.editMode) this.save();
      if (Audio.furnPlace) Audio.furnPlace();
      else Audio.click();
      this._spawnSparkles(this.cameraX + 72, 132, 14);
      this.toast(`✨ 已按当前 ${wings} 厅空间均匀智能摆好全屋家具！满意点「✅ 完成」保存，不满意点「❌ 取消」撤回~`);
      this._notifyUI();
    }

    getHitFurniture(wx, wy) {
      const priority = [
        'robotDock', 'catGrass', 'miniPiano', 'cactusScratcher', 'autoFeeder', 'smartLitter', 'catTent', 'xmasTree', 'cnyLantern', 'pumpkinLamp',
        'retroTv', 'catWheel', 'plantStand', 'table', 'heater', 'litterBox', 'waterFountain', 'waterBowl',
        'foodBowl', 'cardboardBox', 'fishTank', 'hammockPod', 'bookshelf', 'airCon', 'lamp',
        'catTree', 'cozyBed', 'sofa', 'rug',
      ];
      const all = this.getAllFurnitureItems();
      for (const kind of priority) {
        for (let i = all.length - 1; i >= 0; i--) {
          const f = all[i];
          if (f.kind !== kind) continue;
          if (wx >= f.x - 2 && wx <= f.x + f.w + 2 && wy >= f.y - 2 && wy <= f.y + f.h + 2) {
            return f.id;
          }
        }
      }
      return null;
    }

    /** 🔌 V0.8.7 紧凑校验紧贴墙面扫地机基座净空区（紧贴墙脚 y=92 + 拐弯插座供电，仅留左右 4px & 前方 8px，大幅减少占地！） */
    isRobotDockClear(x, y, selfId = null) {
      const def = (C.DEFAULT_FURNITURE_LAYOUT && C.DEFAULT_FURNITURE_LAYOUT.robotDock) || { w: 16, h: 12, clearance: 5 };
      const padX = 4;
      const padTop = 0;
      const padBot = 8;
      const aL = x - padX;
      const aR = x + def.w + padX;
      const aT = y - padTop;
      const aB = y + def.h + padBot;
      for (const f of this.getAllFurnitureItems()) {
        if (f.id === selfId) continue;
        if (f.kind === 'rug' || f.kind === 'airCon' || f.kind === 'hammockPod' || f.kind === 'lamp') continue;
        const bL = f.x;
        const bR = f.x + f.w;
        const bT = f.type === 'wall' ? (f.y + Math.max(0, f.h - 14)) : f.y;
        const bB = f.y + f.h;
        if (aL < bR && aR > bL && aT < bB && aB > bT) {
          return false;
        }
      }
      return true;
    }

    /** 🔌 一对一绑定未配对的扫地机器人到刚摆出的紧贴墙充电座 */
    _bindRobotToDock(dockId, x, y) {
      if (!Array.isArray(this.robotVacs) || this.robotVacs.length === 0) {
        this.robotVacs = [this.robotVac];
      }
      const existing = this.robotVacs.find((rv) => rv.dockUid === dockId);
      const target = existing || this.robotVacs.find((rv) => !rv.dockUid || !this.getDockForRobot(rv));
      if (target) {
        target.dockUid = dockId;
        target.dockX = x + 8;
        target.dockY = y + 10;
        if (target.mode === 'docked' || target.mode === 'charging' || !target.active) {
          target.x = target.dockX;
          target.y = target.dockY + 2;
        }
      }
    }

    /** 🔌 查找指定扫地机器人唯一对应的已摆放充电座（一对一配套，绝不共用他人充电座！） */
    getDockForRobot(v) {
      if (!v) return null;
      const docks = this.getAllFurnitureItems().filter((f) => f.kind === 'robotDock');
      if (docks.length === 0) return null;
      if (v.dockUid) {
        const exact = docks.find((d) => d.id === v.dockUid);
        if (exact) return exact;
      }
      // 仅绑定未被其他扫地机占用的充电座
      const claimed = new Set((this.robotVacs || []).filter((o) => o !== v && o.dockUid).map((o) => o.dockUid));
      const free = docks.find((d) => !claimed.has(d.id));
      if (free) {
        v.dockUid = free.id;
        return free;
      }
      return null;
    }

    /** 🛸 V0.8.6 校验太空吊篮墙面位置：除窗户和窗帘之外，全墙面(y: 6..74)任何位置都可以自由摆放！ */
    isHammockPodWallValid(x, y) {
      const worldW = this.getWorldWidth();
      if (x < 2 || x > Math.max(2, worldW - 24) || y < 6 || y > 74) return false;
      const podL = x + 1, podR = x + 21;
      const podT = y - 2, podB = y + 21;
      const wins = this.getWindowXs ? this.getWindowXs() : [50];
      for (const wx of wins) {
        const winL = wx - 7, winR = wx + 53;
        const winT = 10, winB = 60;
        if (podL < winR && podR > winL && podT < winB && podB > winT) {
          return false;
        }
      }
      return true;
    }

    moveFurniture(id, rawX, rawY) {
      const defs = C.DEFAULT_FURNITURE_LAYOUT || {};
      const worldW = this.getWorldWidth();
      const clampYFor = (kind, def, ry) => {
        if (def.type === 'wall') {
          if (kind === 'airCon') return clamp(Math.round(ry), 4, 34);
          if (kind === 'hammockPod') return clamp(Math.round(ry), 6, 74); // 🛸 全墙面自由上下拖动，撞窗变红框，完成时校验！
          if (kind === 'sofa' || kind === 'cozyBed') return clamp(Math.round(ry), 80, 152);
          if (kind === 'robotDock') return 92; // 🔌 紧贴墙脚摆放（拐弯插座供电，大幅减少占地！）
          return def.y;
        }
        return clamp(Math.round(ry), 86, C.HEIGHT - def.h - 2);
      };
      if (defs[id] && this.isFurniturePlaced(id)) {
        const def = defs[id];
        const prev = this.furnitureLayout[id] ? { ...this.furnitureLayout[id] } : { x: def.x, y: def.y };
        const nx = clamp(Math.round(rawX), 2, Math.max(2, worldW - def.w - 2));
        const ny = clampYFor(id, def, rawY);
        // 🛠️ V0.8.7 拖动过程中完全丝滑不卡顿！若触碰禁放区，外框实时由绿变红，点击「✅ 完成」时统一拦截提示！
        this.furnitureLayout[id] = { x: nx, y: ny };
        if (id === 'robotDock') {
          const rv = (this.robotVacs || []).find((r) => r.dockUid === id);
          if (rv) {
            rv.dockX = nx + 8; rv.dockY = ny + 10; rv._path = null;
            if (rv.mode === 'docked' || rv.mode === 'charging') { rv.x = rv.dockX; rv.y = rv.dockY + 2; }
          }
        }
        if (id === 'litterBox') {
          const dx = nx - prev.x;
          const dy = ny - prev.y;
          for (const p of this.poops) {
            if (!p.boxUid || p.boxUid === 'base') { p.x += dx; p.y += dy; }
          }
        }
        this.syncFurnitureLayout();
        return true;
      }
      const ef = (this.extraFurniture || []).find((e) => e.uid === id);
      if (ef && defs[ef.kind]) {
        const def = defs[ef.kind];
        const prevX = ef.x;
        const prevY = ef.y;
        const nx = clamp(Math.round(rawX), 2, Math.max(2, worldW - def.w - 2));
        const ny = clampYFor(ef.kind, def, rawY);
        ef.x = nx;
        ef.y = ny;
        if (ef.kind === 'robotDock') {
          const rv = (this.robotVacs || []).find((r) => r.dockUid === id);
          if (rv) {
            rv.dockX = nx + 8; rv.dockY = ny + 10; rv._path = null;
            if (rv.mode === 'docked' || rv.mode === 'charging') { rv.x = rv.dockX; rv.y = rv.dockY + 2; }
          }
        }
        if (ef.kind === 'litterBox') {
          const dx = ef.x - prevX;
          const dy = ef.y - prevY;
          for (const p of this.poops) {
            if (p.boxUid === ef.uid) { p.x += dx; p.y += dy; }
          }
        }
        this.syncFurnitureLayout();
        return true;
      }
      return false;
    }

    unlockAllTestFurniture() {
      const keys = [
        'fishTank', 'castleTree', 'waterFountain', 'petBrush', 'nailClipper', 'wetDryVac', 'robotVac', 'creamSofa',
        'starLamp', 'cozyBed', 'heater', 'airCon', 'rcMouse', 'sphynxSweater',
        'table', 'bookshelf', 'cactusScratcher', 'catWheel', 'catGrass', 'hammockPod',
        'retroTv', 'miniPiano', 'plantStand', 'autoFeeder', 'smartLitter', 'catTent',
      ];
      for (const k of keys) this.furniture[k] = true;
      this.robotVac.active = true;
      this.robotVac.mode = 'docked';
      this.robotVac.battery = 100;
      this.robotVac.x = this.robotVac.dockX || 16;
      this.robotVac.y = (this.robotVac.dockY || 112) + 2;
      if (!this.outfitInventory) this.outfitInventory = {};
      for (const oid of Object.keys(C.CAT_OUTFITS || {})) {
        this.outfitInventory[oid] = Math.max(2, this.outfitInventory[oid] || 0);
      }
      this.ownedCurtains = Object.keys(C.CURTAIN_STYLES || { linen_cream: 1 });
      this.ownedScreens = ['nylon_a', 'nylon_c', 'steel_a', 'steel_b', 'steel_c'];
      this.syncOutfitInventory();
      this.water = C.WATER_MAX;
      this.waterFountainWater = C.WATER_FOUNTAIN_MAX || 400;
      this.autoFeederFood = C.AUTO_FEEDER_MAX || 400;
      this.airConMode = 'auto';
      this.airConOn = true;
      this.syncFurnitureLayout();
      if (Audio.furnPlace) Audio.furnPlace();
      else Audio.coin();
      this._spawnSparkles(this.cameraX + 72, 118, 14);
      this.save();
      this._notifyUI();
      this.toast('✨ 测试补给：已一键解锁全部 23 件家具 + 6 套猫猫服装！点左侧「🛠️ 装修」即可任意拖放~');
    }

    _createCatFromBreed(breed, saved = null, spotId = null, forcedMbti = null, forcedName = null) {
      const startSpot = spotId ? C.SPOTS[spotId] : null;
      const x = startSpot ? startSpot.x : rand(28, 110);
      const y = startSpot ? startSpot.y : rand(118, 174);
      const z = startSpot ? startSpot.z : 0;
      const mbti = forcedMbti || (saved && saved.mbti) || MBTI.rollForBreed(breed);
      const mbtiInfo = MBTI.getInfo(mbti);
      const mbtiMod = MBTI.getModifiers(mbti);
      const gender = (saved && saved.gender) || (Math.random() < (breed.maleChance || 0.5) ? 'male' : 'female');
      const genderPitch = breed.pitch * (gender === 'female' ? 1.07 : 0.94);
      const isBaby = Boolean(saved && saved.isBaby);
      const ageStage = breed.specialChi
        ? 'kitten'
        : isBaby
          ? 'kitten'
          : ((saved && saved.ageStage) || (() => {
              const r = Math.random();
              return r < 0.25 ? 'kitten' : (r < 0.85 ? 'adult' : 'senior');
            })());
      const ageMonths = breed.specialChi
        ? 4
        : isBaby
          ? ((saved && Number.isFinite(saved.ageMonths)) ? Math.max(1, Math.round(saved.ageMonths)) : 1)
          : ((saved && Number.isFinite(saved.ageMonths))
            ? Math.max(2, Math.round(saved.ageMonths))
            : ageStage === 'kitten'
              ? Math.floor(rand(3, 12))
              : ageStage === 'senior'
                ? Math.floor(rand(96, 168))
                : Math.floor(rand(12, 84)));
      const baseWeight = isBaby
        ? rand(0.6, 1.1)
        : breed.specialTotoro
        ? rand(12.5, 14.8)
        : breed.specialPanda
          ? rand(8.8, 11.4)
          : breed.specialGarfield
            ? rand(7.4, 8.6)
            : breed.specialChi
              ? 1.8
              : breed.specialManeki
                ? 5.2
                : (breed.specialKitty || breed.specialXiaohei || breed.specialLuna)
                  ? rand(3.1, 3.8)
                  : ageStage === 'kitten'
                    ? rand(1.9, 2.8)
                    : (breed.chubby || breed.maine)
                      ? rand(6.6, 8.4)
                      : ageStage === 'senior'
                        ? rand(4.5, 5.9)
                        : rand(3.6, 5.1);
      const weight = (saved && Number.isFinite(saved.weight))
        ? saved.weight
        : Math.round((baseWeight + (gender === 'male' && !breed.specialChi && !isBaby ? 0.4 : 0)) * 10) / 10;

      const rollTaste = (loveP, neutralP) => {
        const r = Math.random();
        return r < loveP ? 'love' : (r < loveP + neutralP ? 'neutral' : 'dislike');
      };
      const defaultTastes = {
        sour: Math.random() < 0.88 ? 'hate' : 'meh',
        spicy: Math.random() < 0.90 ? 'hate' : 'meh',
        shrimp: breed.specialPanda ? 'neutral' : rollTaste(0.55, 0.25),
        beef: breed.specialGarfield ? 'love' : (breed.specialPanda ? 'neutral' : rollTaste(0.55, 0.25)),
        milk: (breed.specialChi || breed.specialPanda || breed.specialKitty) ? 'love' : rollTaste(0.52, 0.26),
      };
      const tastes = Object.assign({}, defaultTastes, (saved && saved.tastes) || {});
      const revealedTastes = Object.assign({}, (saved && saved.revealedTastes) || {});

      return {
        id: (saved && saved.id) ? saved.id : `${breed.id}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        breedId: breed.id,
        name: forcedName || (saved && saved.name) || breed.name,
        nickname: (saved && saved.nickname) ? saved.nickname : '',
        hasNamed: (saved && typeof saved.hasNamed === 'boolean') ? saved.hasNamed : true,
        gender,
        ageStage,
        ageMonths,
        weight,
        tastes,
        revealedTastes,
        breed: breed.breed,
        trait: breed.trait,
        pitch: genderPitch,
        oddEyes: saved ? Boolean(saved.oddEyes) : false,
        submittedToId: saved ? (saved.submittedToId || null) : null,
        stretchAngle: 0,
        mbti,
        mbtiInfo,
        mbtiMod,
        statsMod: breed.statsMod,
        breedMeta: {
          chubby: Boolean(breed.chubby),
          chaotic: Boolean(breed.chaotic),
          nightStealth: Boolean(breed.nightStealth),
          tempDarken: Boolean(breed.tempDarken),
          hairless: Boolean(breed.hairless),
          coldSensitive: Boolean(breed.coldSensitive),
          maine: Boolean(breed.maine),
          flatFace: Boolean(breed.flatFace),
          fluffy: Boolean(breed.fluffy),
          specialTom: Boolean(breed.specialTom),
          specialDora: Boolean(breed.specialDora),
          specialPanda: Boolean(breed.specialPanda),
          specialGarfield: Boolean(breed.specialGarfield),
          specialKitty: Boolean(breed.specialKitty),
          specialXiaohei: Boolean(breed.specialXiaohei),
          specialManeki: Boolean(breed.specialManeki),
          specialLuna: Boolean(breed.specialLuna),
          specialChi: Boolean(breed.specialChi),
          specialTotoro: Boolean(breed.specialTotoro),
        },
        palette: (saved && saved.customPalette && typeof saved.customPalette === 'object')
          ? Object.assign({}, breed.palette, saved.customPalette)
          : breed.palette,
        customPalette: (saved && saved.customPalette && typeof saved.customPalette === 'object')
          ? Object.assign({}, saved.customPalette)
          : null,
        isHidden: Boolean(breed.hidden),
        // 🐱 V0.8.0 生娃遗传、育幼与医院健康档案字段（全量向下兼容旧存档！）
        isBaby,
        origin: (saved && saved.origin) ? saved.origin : (breed.hidden ? 'shop_special' : (saved && saved.motherId ? 'bred' : 'mystery_normal')),
        inheritType: (saved && saved.inheritType) ? saved.inheritType : null,
        birthday: (saved && saved.birthday && Number.isFinite(saved.birthday.month) && Number.isFinite(saved.birthday.day))
          ? { month: clamp(Math.round(saved.birthday.month), 1, 12), day: clamp(Math.round(saved.birthday.day), 1, 28) }
          : (() => {
              const now = new Date();
              if (isBaby) return { month: now.getMonth() + 1, day: Math.min(28, now.getDate()) };
              return { month: Math.floor(rand(1, 13)), day: Math.floor(rand(1, 29)) };
            })(),
        motherId: (saved && saved.motherId) ? saved.motherId : null,
        fatherId: (saved && saved.fatherId) ? saved.fatherId : null,
        motherName: (saved && saved.motherName) ? saved.motherName : '',
        fatherName: (saved && saved.fatherName) ? saved.fatherName : '',
        litterTrained: (saved && typeof saved.litterTrained === 'boolean') ? saved.litterTrained : !isBaby,
        litterSkill: (saved && Number.isFinite(saved.litterSkill)) ? saved.litterSkill : (isBaby ? 0 : 100),
        huntSkill: (saved && Number.isFinite(saved.huntSkill)) ? saved.huntSkill : (isBaby ? 0 : 100),
        growthTimer: (saved && Number.isFinite(saved.growthTimer)) ? saved.growthTimer : 0,
        pregnant: (saved && saved.pregnant && typeof saved.pregnant === 'object') ? Object.assign({}, saved.pregnant) : null,
        breedCooldown: (saved && Number.isFinite(saved.breedCooldown)) ? Math.max(0, saved.breedCooldown) : 0,
        neutered: Boolean(saved && saved.neutered),
        coneTimer: (saved && Number.isFinite(saved.coneTimer)) ? Math.max(0, saved.coneTimer) : 0,
        dewormTimer: (saved && Number.isFinite(saved.dewormTimer)) ? Math.max(0, saved.dewormTimer) : 0,
        vaccinated: Boolean(saved && (saved.vaccinated || (saved.vaccineDoses || 0) >= 1)),
        vaccineDoses: (saved && Number.isFinite(saved.vaccineDoses))
          ? clamp(Math.round(saved.vaccineDoses), 0, 3)
          : (saved && saved.vaccinated ? 3 : 0),
        nextVaccineReadyAt: (saved && Number.isFinite(saved.nextVaccineReadyAt)) ? saved.nextVaccineReadyAt : 0,
        nextVaccineDate: (saved && saved.nextVaccineDate && Number.isFinite(saved.nextVaccineDate.year))
          ? Object.assign({}, saved.nextVaccineDate)
          : ((saved && saved.vaccinated) ? null : this._offsetRealDate(0)),
        nextDewormDate: (saved && saved.nextDewormDate && Number.isFinite(saved.nextDewormDate.year))
          ? Object.assign({}, saved.nextDewormDate)
          : this._offsetRealDate((saved && (saved.dewormTimer || 0) > 0) ? 15 : 0),
        vetReturnAt: (saved && Number.isFinite(saved.vetReturnAt)) ? saved.vetReturnAt : 0,
        checkupBuff: (saved && Number.isFinite(saved.checkupBuff)) ? Math.max(0, saved.checkupBuff) : 0,
        postMedicalTimer: (saved && Number.isFinite(saved.postMedicalTimer)) ? Math.max(0, saved.postMedicalTimer) : 0,
        postMedicalReason: (saved && saved.postMedicalReason) ? saved.postMedicalReason : null,
        freeNamePending: Boolean(saved && saved.freeNamePending),
        // 🤲 V0.9.1 每只猫独立护理指标（指甲长度 / 脏污度 / 淋湿值 / 深度撸猫收益递减）
        clawLength: (saved && Number.isFinite(saved.clawLength)) ? clamp(saved.clawLength, 0, 100) : (isBaby ? 15 : 28),
        dirtiness: (saved && Number.isFinite(saved.dirtiness)) ? clamp(saved.dirtiness, 0, 100) : 0,
        wetness: (saved && Number.isFinite(saved.wetness)) ? clamp(saved.wetness, 0, 100) : 0,
        deepPetCount: (saved && Number.isFinite(saved.deepPetCount)) ? Math.max(0, Math.round(saved.deepPetCount)) : 0,
        deepPetResetTimer: (saved && Number.isFinite(saved.deepPetResetTimer)) ? Math.max(0, saved.deepPetResetTimer) : 0,
        careBubbleCd: rand(8, 18),
        wantPetActive: false,
        wantPetTimer: 0,
        carryingKittenId: null,
        carriedByMomId: null,
        carePartnerId: null,
        carryDest: null,
        babyCuriosityCd: rand(6, 14),
        x, y, z,
        dir: Math.random() > 0.5 ? 1 : -1,
        state: startSpot ? 'sit' : 'wander',
        stateTimer: rand(4.5, 8.5),
        targetX: x,
        targetY: y,
        spotId: spotId || null,
        pendingAction: null,
        pendingJump: null,
        pendingWalkGoal: null,
        pendingFloorGoal: null,
        climbQueue: null,
        peekSide: 1,
        peekSortY: 140,
        cuddlePartnerId: null,
        playPartnerId: null,
        playSwapCd: 0,
        escapePerchCd: 0,
        playRounds: 0,
        jump: null,
        prepJump: null,
        fallVz: 0,

        // 生理与情感指标（严格校验有限数字，防止部分字段缺失导致 NaN！）
        hunger: (saved && Number.isFinite(saved.hunger)) ? saved.hunger : rand(68, 92),
        thirst: (saved && Number.isFinite(saved.thirst)) ? saved.thirst : rand(70, 95),
        energy: (saved && Number.isFinite(saved.energy)) ? saved.energy : rand(65, 95),
        mood: (saved && Number.isFinite(saved.mood)) ? saved.mood : rand(72, 95),
        bladder: (saved && Number.isFinite(saved.bladder)) ? saved.bladder : rand(15, 45),
        affection: (saved && Number.isFinite(saved.affection)) ? saved.affection : 15,
        stressLevel: (saved && Number.isFinite(saved.stressLevel)) ? saved.stressLevel : 0,
        sick: saved && saved.sick ? saved.sick : null, // null | 'hairball' | 'cold'
        vetTimer: (saved && Number.isFinite(saved.vetTimer)) ? saved.vetTimer : 0,
        hidePeek: 'head',
        scratchTarget: null,
        scratchFxCd: 0,
        queueFor: null,   // 'food' | 'water' | 'litter'
        stationDir: 1,
        stationFacing: 'right',
        vaultCd: 0,
        drinkPrep: 0,
        warmSmokeCd: rand(4, 10),
        furEatCd: rand(12, 24),
        tomSkidCd: 0,

        // 反馈与表现（Juice）
        outfitId: (saved && saved.outfitId) ? saved.outfitId : null,
        winkTimer: 0,
        winkCd: rand(10, 20),
        sneezeAnim: 0,
        sneezeCd: rand(6, 13),
        _stuckTimer: 0,
        _lastPosX: x,
        _lastPosY: y,
        squash: 0,
        petCd: 0,
        wandJumpCd: 0,
        bubble: null,
        bubbleTimer: 0,
        zoomWaypoints: 0,
      };
    }

    _initFromSaveOrFresh() {
      const save = Platform.loadSave();
      if (save && Array.isArray(save.cats) && save.cats.length > 0) {
        this.coins = typeof save.coins === 'number' ? save.coins : C.INITIAL_COINS;
        this.goldFish = typeof save.goldFish === 'number' ? save.goldFish : C.INITIAL_GOLDFISH;
        this.inventory = Object.assign(
          {
            renameCards: 0, litterBags: 0, catnip: 0, catnipBall: 0,
            hairballGel: 0, catMeds: 0, freezeDried: 0, catSlotCards: 0,
            catCan: 0, catStrip: 0, birthdayCake: 0, xmasGingerbread: 0, moonCake: 0, shrimp: 0, beef: 0, goatMilk: 0,
            lemon: 0, chili: 0, petWipes: 0,
            airFreshener: 0, bugSpray: 0, scratchShield: 0, peacePheromone: 0, luckyBell: 0, cnyRedPacket: 0,
            odorCapsule: 0, warmPatch: 0, coolMist: 0, furRoller: 0, photoFilm: 0, tasteReset: 0,
          },
          save.inventory || {}
        );
        this.furniture = Object.assign(
          {
            fishTank: false, castleTree: false, waterFountain: false,
            petBrush: false, nailClipper: false, wetDryVac: false, robotVac: false, creamSofa: false, starLamp: false,
            cozyBed: false, heater: false, airCon: false, rcMouse: false, sphynxSweater: false,
            table: false, bookshelf: false, cactusScratcher: false, catWheel: false,
            catGrass: false, hammockPod: false, retroTv: false, miniPiano: false,
            plantStand: false, autoFeeder: false, smartLitter: false, catTent: false,
        xmasTree: false, cnyLantern: false, pumpkinLamp: false,
          },
          save.furniture || {}
        );
        this.buffs = Object.assign({ airFresh: 0, bugShield: 0, furnShield: 0, pheromone: 0, coinBoost: 0, odorShield: 0, warmShield: 0, coolShield: 0 }, save.buffs || {});
        if (Array.isArray(save.robotVacs) && save.robotVacs.length > 0) {
          this.robotVacs = save.robotVacs.map((rv, idx) => ({
            id: rv.id || `rv_${idx + 1}`,
            dockUid: rv.dockUid || (idx === 0 ? 'robotDock' : null),
            active: Boolean(rv.active),
            mode: ['cleaning', 'returning', 'charging', 'docked', 'stuck'].includes(rv.mode) ? rv.mode : 'docked',
            battery: Number.isFinite(rv.battery) ? clamp(rv.battery, 0, 100) : 100,
            dockX: Number.isFinite(rv.dockX) ? rv.dockX : 18,
            dockY: Number.isFinite(rv.dockY) ? rv.dockY : 120,
            idleCleanTimer: 0,
            returnTimer: 0,
            x: Number.isFinite(rv.x) ? rv.x : 18,
            y: Number.isFinite(rv.y) ? rv.y : 122,
            vx: 22, vy: 10, targetX: 98, targetY: 146, retargetCd: 0,
            riderCatId: null, rideTimer: 0, rideCd: 5, cleanCd: 0,
          }));
          this.robotVac = this.robotVacs[0];
        } else {
          this.robotVac.active = Boolean(this.furniture.robotVac && (save.robotVacActive !== undefined ? save.robotVacActive : true));
          this.robotVac.battery = (save.robotVacBattery !== undefined && Number.isFinite(save.robotVacBattery))
            ? clamp(save.robotVacBattery, 0, 100)
            : 100;
          const validModes = ['cleaning', 'returning', 'charging', 'docked', 'stuck'];
          this.robotVac.mode = validModes.includes(save.robotVacMode)
            ? save.robotVacMode
            : (this.robotVac.active ? 'cleaning' : 'docked');
          this.robotVacs = [this.robotVac];
        }
        for (const rv of this.robotVacs) {
          if (rv.mode === 'docked' || rv.mode === 'charging') {
            rv.x = rv.dockX || 18;
            rv.y = (rv.dockY || 120) + 2;
          }
        }
        this.ownedOutfits = Array.isArray(save.ownedOutfits) ? save.ownedOutfits.slice() : [];
        this.outfitInventory = (save.outfitInventory && typeof save.outfitInventory === 'object') ? Object.assign({}, save.outfitInventory) : {};
        this.heaterOn = Boolean(save.heaterOn && this.furniture.heater);
        this.airConOn = Boolean(save.airConOn && this.furniture.airCon);
        this.airConMode = this.furniture.airCon ? (save.airConMode || (this.airConOn ? 'auto' : 'off')) : 'off';
        this.airConOn = this.airConMode !== 'off';
        this.durability = Object.assign({ sofa: 100, tree: 100, bed: 100, screen: 100, curtain: 100, cactus: 100 }, save.durability || {});
        this.weatherMode = save.weatherMode || 'auto';
        if (this.weatherMode !== 'auto') {
          this._applyManualWeather(this.weatherMode);
        }
        this.food = typeof save.food === 'number' ? clamp(save.food, 0, C.FOOD_MAX) : 75;
        this.autoFeederFood = typeof save.autoFeederFood === 'number'
          ? clamp(save.autoFeederFood, 0, C.AUTO_FEEDER_MAX || 400)
          : (C.AUTO_FEEDER_MAX || 400);
        this.water = typeof save.water === 'number'
          ? clamp(save.water, 0, C.WATER_MAX)
          : 80;
        this.waterFountainWater = typeof save.waterFountainWater === 'number'
          ? clamp(save.waterFountainWater, 0, C.WATER_FOUNTAIN_MAX || 400)
          : (this.furniture.waterFountain && typeof save.water === 'number' && save.water > C.WATER_MAX
            ? clamp(save.water, 0, C.WATER_FOUNTAIN_MAX || 400)
            : (C.WATER_FOUNTAIN_MAX || 400));
        this.clawTrimTimer = typeof save.clawTrimTimer === 'number' ? Math.max(0, save.clawTrimTimer) : 0;
        this.litter = typeof save.litter === 'number' ? clamp(save.litter, 0, C.LITTER_MAX) : C.LITTER_MAX;
        this.litterLevels = (save.litterLevels && typeof save.litterLevels === 'object')
          ? Object.assign({}, save.litterLevels)
          : { base: this.litter };
        this.syncLitterLevels();
        this.poops = Array.isArray(save.poops) ? save.poops : [];
        this.furballs = Array.isArray(save.furballs) ? save.furballs : [];
        this.floorStains = Array.isArray(save.floorStains) ? save.floorStains : [];
        this.crownedAlphaId = save.crownedAlphaId || null;
        this.houseLevel = clamp(Number.isFinite(save.houseLevel) ? save.houseLevel : 0, 0, (C.HOUSE_LEVELS ? C.HOUSE_LEVELS.length - 1 : 2));
        this.catSlotExpands = Math.max(0, Number.isFinite(save.catSlotExpands) ? save.catSlotExpands : 0);
        const mergedLayout = this._makeDefaultLayout();
        if (save.furnitureLayout && typeof save.furnitureLayout === 'object') {
          for (const k of Object.keys(mergedLayout)) {
            const sv = save.furnitureLayout[k];
            if (sv && Number.isFinite(sv.x) && Number.isFinite(sv.y)) {
              mergedLayout[k] = { x: sv.x, y: sv.y };
            }
          }
        }
        this.furnitureLayout = mergedLayout;
        this.extraFurniture = Array.isArray(save.extraFurniture)
          ? save.extraFurniture.filter((e) => e && e.uid && e.kind && Number.isFinite(e.x) && Number.isFinite(e.y))
          : [];
        this.hiddenBaseFurniture = (save.hiddenBaseFurniture && typeof save.hiddenBaseFurniture === 'object') ? Object.assign({}, save.hiddenBaseFurniture) : {};
        this.ownedFurnitureCounts = (save.ownedFurnitureCounts && typeof save.ownedFurnitureCounts === 'object') ? Object.assign({}, save.ownedFurnitureCounts) : {};
        this.curtainClosed = Boolean(save.curtainClosed);
        this.ownedCurtains = Array.isArray(save.ownedCurtains) && save.ownedCurtains.length > 0
          ? Array.from(new Set(['linen_cream', ...save.ownedCurtains]))
          : ['linen_cream'];
        this.curtainStyle = (save.curtainStyle && C.CURTAIN_STYLES && C.CURTAIN_STYLES[save.curtainStyle])
          ? save.curtainStyle
          : 'linen_cream';
        const rawOwnedScr = Array.isArray(save.ownedScreens) ? save.ownedScreens : [];
        this.ownedScreens = Array.from(new Set(rawOwnedScr.map((id) => this._normalizeScreenId(id)).filter((id) => id !== 'none')));
        this.windowScreen = this._normalizeScreenId(save.windowScreen);
        this.screenSlideRatio = typeof save.screenSlideRatio === 'number' ? clamp(save.screenSlideRatio, 0.2, 1.0) : 1.0;
        this.windowOpen = Boolean(save.windowOpen);
        this.freshAir = typeof save.freshAir === 'number' ? clamp(save.freshAir, 0, 100) : 92;
        this.indoorCritters = [];
        this.syncOwnedFurnitureCounts();
        this.syncFurnitureLayout();
        this.timeMode = save.timeMode || 'realtime';
        this.timeOfDay = this.timeMode === 'realtime' ? this.getRealTimeOfDay() : this.timeMode;
        this.stats = Object.assign(this.stats, save.stats || {});
        const initialSpots = ['treeTop', 'sofaLeft', 'rugCenter', 'windowSill', 'wallShelf', 'cardboardBox'];
        if (this.houseLevel >= 1) initialSpots.push('windowSill2', 'sunbeam2');
        if (this.houseLevel >= 2) initialSpots.push('catwalkL', 'windowSill3', 'catwalkR');
        this.cats = save.cats.map((sc, idx) => {
          const breed = C.CAT_BREEDS.find((b) => b.id === sc.breedId) || C.CAT_BREEDS[0];
          const cat = this._createCatFromBreed(breed, sc, initialSpots[idx % initialSpots.length]);
          if (cat.vetTimer > 0) {
            cat.state = 'at_vet';
            cat.spotId = null;
          }
          return cat;
        });
      } else {
        // 初始 2 只个性互补的猫猫
        const orange = C.CAT_BREEDS.find((b) => b.id === 'orange');
        const tuxedo = C.CAT_BREEDS.find((b) => b.id === 'tuxedo');
        this.cats = [
          this._createCatFromBreed(orange, { origin: 'starter' }, 'sofaLeft'),
          this._createCatFromBreed(tuxedo, { origin: 'starter' }, 'treeTop'),
        ];
        // 让大橘开局惬意揣手，奶牛猫在猫爬架顶层悠闲俯视
        this.cats[0].state = 'loaf';
        this.cats[0].stateTimer = 14;
        this.cats[1].state = 'sit';
        this.cats[1].stateTimer = 9;
        this.syncFurnitureLayout();
      }
      if (save && Array.isArray(save.adoptionPool) && save.adoptionPool.length === 3) {
        this.adoptionPool = save.adoptionPool.map((o) => {
          const breed = C.CAT_BREEDS.find((b) => b.id === o.breedId) || C.CAT_BREEDS[2];
          return Object.assign({}, o, {
            breed: breed.breed,
            palette: breed.palette,
            mbtiInfo: MBTI.getInfo(o.mbti),
          });
        });
      } else {
        this.refreshAdoptionPool(true);
      }
      this.syncOutfitInventory();
      this._notifyUI();
    }

    save() {
      const payload = {
        saveVersion: C.SAVE_VERSION,
        coins: Math.floor(this.coins),
        goldFish: Math.floor(this.goldFish),
        inventory: this.inventory,
        furniture: this.furniture,
        ownedOutfits: this.ownedOutfits || [],
        outfitInventory: this.outfitInventory || {},
        heaterOn: Boolean(this.heaterOn),
        airConOn: Boolean(this.airConOn),
        airConMode: this.airConMode || 'off',
        durability: {
          sofa: Math.round(this.durability.sofa),
          tree: Math.round(this.durability.tree),
          bed: Math.round(this.durability.bed),
          screen: Math.round(typeof this.durability.screen === 'number' ? this.durability.screen : 100),
          curtain: Math.round(typeof this.durability.curtain === 'number' ? this.durability.curtain : 100),
          cactus: Math.round(typeof this.durability.cactus === 'number' ? this.durability.cactus : 100),
        },
        weatherMode: this.weatherMode,
        food: Math.round(this.food),
        autoFeederFood: Math.round(Number.isFinite(this.autoFeederFood) ? this.autoFeederFood : (C.AUTO_FEEDER_MAX || 400)),
        water: Math.round(this.water),
        waterFountainWater: Math.round(Number.isFinite(this.waterFountainWater) ? this.waterFountainWater : (C.WATER_FOUNTAIN_MAX || 400)),
        clawTrimTimer: Math.round(Number.isFinite(this.clawTrimTimer) ? this.clawTrimTimer : 0),
        litter: Math.round(Number.isFinite(this.litter) ? this.litter : C.LITTER_MAX),
        litterLevels: this.litterLevels || { base: C.LITTER_MAX },
        poops: this.poops,
        furballs: this.furballs,
        floorStains: this.floorStains || [],
        buffs: {
          airFresh: Math.round((this.buffs && this.buffs.airFresh) || 0),
          bugShield: Math.round((this.buffs && this.buffs.bugShield) || 0),
          furnShield: Math.round((this.buffs && this.buffs.furnShield) || 0),
          pheromone: Math.round((this.buffs && this.buffs.pheromone) || 0),
          coinBoost: Math.round((this.buffs && this.buffs.coinBoost) || 0),
          odorShield: Math.round((this.buffs && this.buffs.odorShield) || 0),
          warmShield: Math.round((this.buffs && this.buffs.warmShield) || 0),
          coolShield: Math.round((this.buffs && this.buffs.coolShield) || 0),
        },
        robotVacActive: Boolean(this.robotVac && this.robotVac.active),
        robotVacBattery: Math.round(Number.isFinite(this.robotVac && this.robotVac.battery) ? this.robotVac.battery : 100),
        robotVacMode: (this.robotVac && this.robotVac.mode) || 'docked',
        robotVacs: (this.robotVacs || [this.robotVac]).map((rv) => ({
          id: rv.id || 'rv_1',
          dockUid: rv.dockUid || null,
          active: Boolean(rv.active),
          mode: rv.mode || 'docked',
          battery: Math.round(Number.isFinite(rv.battery) ? rv.battery : 100),
          dockX: Math.round(rv.dockX || 18),
          dockY: Math.round(rv.dockY || 120),
          x: Math.round(rv.x || 18),
          y: Math.round(rv.y || 122),
        })),
        crownedAlphaId: this.crownedAlphaId,
        houseLevel: this.houseLevel || 0,
        catSlotExpands: this.catSlotExpands || 0,
        furnitureLayout: this.furnitureLayout || this._makeDefaultLayout(),
        extraFurniture: this.extraFurniture || [],
        hiddenBaseFurniture: this.hiddenBaseFurniture || {},
        ownedFurnitureCounts: this.ownedFurnitureCounts || {},
        curtainClosed: Boolean(this.curtainClosed),
        curtainStyle: this.curtainStyle || 'linen_cream',
        ownedCurtains: this.ownedCurtains || ['linen_cream'],
        windowScreen: this.windowScreen || 'none',
        ownedScreens: this.ownedScreens || [],
        screenSlideRatio: Math.round((Number.isFinite(this.screenSlideRatio) ? this.screenSlideRatio : 1.0) * 100) / 100,
        windowOpen: Boolean(this.windowOpen),
        freshAir: Math.round(Number.isFinite(this.freshAir) ? this.freshAir : 92),
        timeMode: this.timeMode,
        timeOfDay: this.timeOfDay,
        stats: this.stats,
        adoptionPool: this.adoptionPool.map((o) => ({
          offerId: o.offerId,
          breedId: o.breedId,
          name: o.name,
          price: o.price,
          mbti: o.mbti,
        })),
        cats: this.cats.map((c) => ({
          id: c.id,
          breedId: c.breedId,
          name: c.name,
          nickname: c.nickname || '',
          hasNamed: Boolean(c.hasNamed),
          gender: c.gender || 'male',
          ageStage: c.ageStage || 'adult',
          ageMonths: Number.isFinite(c.ageMonths) ? c.ageMonths : 24,
          weight: Number.isFinite(c.weight) ? Math.round(c.weight * 10) / 10 : 4.2,
          tastes: c.tastes || null,
          revealedTastes: c.revealedTastes || {},
          oddEyes: Boolean(c.oddEyes),
          submittedToId: c.submittedToId || null,
          mbti: c.mbti,
          hunger: Math.round(c.hunger),
          thirst: Math.round(c.thirst),
          energy: Math.round(c.energy),
          mood: Math.round(c.mood),
          bladder: Math.round(c.bladder),
          affection: Math.round(c.affection),
          stressLevel: Math.round(c.stressLevel || 0),
          sick: c.sick || null,
          vetTimer: Math.max(0, Math.round(c.vetTimer || 0)),
          outfitId: c.outfitId || null,
          customPalette: c.customPalette || null,
          isBaby: Boolean(c.isBaby),
          origin: c.origin || 'mystery_normal',
          inheritType: c.inheritType || null,
          birthday: (c.birthday && Number.isFinite(c.birthday.month) && Number.isFinite(c.birthday.day))
            ? { month: c.birthday.month, day: c.birthday.day }
            : { month: 1, day: 1 },
          motherId: c.motherId || null,
          fatherId: c.fatherId || null,
          motherName: c.motherName || '',
          fatherName: c.fatherName || '',
          litterTrained: Boolean(c.litterTrained),
          litterSkill: Math.round(Number.isFinite(c.litterSkill) ? c.litterSkill : (c.isBaby ? 0 : 100)),
          huntSkill: Math.round(Number.isFinite(c.huntSkill) ? c.huntSkill : (c.isBaby ? 0 : 100)),
          growthTimer: Math.round(Number.isFinite(c.growthTimer) ? c.growthTimer : 0),
          pregnant: c.pregnant ? {
            partnerId: c.pregnant.partnerId || null,
            partnerName: c.pregnant.partnerName || '',
            partnerBreedId: c.pregnant.partnerBreedId || c.breedId,
            partnerPalette: c.pregnant.partnerPalette || null,
            partnerMbti: c.pregnant.partnerMbti || c.mbti,
            partnerOddEyes: Boolean(c.pregnant.partnerOddEyes),
            timer: Math.max(0, Math.round(c.pregnant.timer || 0)),
            duration: Math.max(10, Math.round(c.pregnant.duration || 75)),
            litterSize: c.pregnant.litterSize || 1,
          } : null,
          breedCooldown: Math.max(0, Math.round(c.breedCooldown || 0)),
          neutered: Boolean(c.neutered),
          coneTimer: Math.max(0, Math.round(c.coneTimer || 0)),
          dewormTimer: Math.max(0, Math.round(c.dewormTimer || 0)),
          vaccinated: Boolean(c.vaccinated),
          vaccineDoses: Number.isFinite(c.vaccineDoses) ? c.vaccineDoses : (c.vaccinated ? 3 : 0),
          nextVaccineReadyAt: Number.isFinite(c.nextVaccineReadyAt) ? c.nextVaccineReadyAt : 0,
          nextVaccineDate: c.nextVaccineDate || null,
          nextDewormDate: c.nextDewormDate || null,
          vetReturnAt: Number.isFinite(c.vetReturnAt) ? c.vetReturnAt : 0,
          checkupBuff: Math.max(0, Math.round(c.checkupBuff || 0)),
          postMedicalTimer: Math.max(0, Math.round(c.postMedicalTimer || 0)),
          postMedicalReason: c.postMedicalReason || null,
          freeNamePending: Boolean(c.freeNamePending),
          clawLength: Math.round(Number.isFinite(c.clawLength) ? c.clawLength : 25),
          dirtiness: Math.round(Number.isFinite(c.dirtiness) ? c.dirtiness : 0),
          wetness: Math.round(Number.isFinite(c.wetness) ? c.wetness : 0),
          deepPetCount: Math.max(0, Math.round(Number.isFinite(c.deepPetCount) ? c.deepPetCount : 0)),
          deepPetResetTimer: Math.max(0, Math.round(Number.isFinite(c.deepPetResetTimer) ? c.deepPetResetTimer : 0)),
        })),
      };
      Platform.saveData(payload);
      return payload;
    }

    exportSaveCode() {
      return Platform.exportSaveCode(this.save());
    }

    async exportSaveCodeAsync() {
      if (Platform.exportSaveCodeAsync) return Platform.exportSaveCodeAsync(this.save());
      return Platform.exportSaveCode(this.save());
    }

    async exportSaveCodeMetaAsync() {
      if (Platform.exportSaveCodeMetaAsync) return Platform.exportSaveCodeMetaAsync(this.save());
      const code = Platform.exportSaveCode(this.save());
      return { code, isCompressed: false, length: code.length, pch1Length: code.length, savedPct: 0 };
    }

    _applyImportedSave(parsed) {
      if (!parsed) return false;
      Platform.saveData(parsed);
      this.activeFight = null;
      this.particles = [];
      this.floatingTexts = [];
      this.rcMouse.active = false;
      this.shelfCup.fallen = false;
      this._initFromSaveOrFresh();
      this.toast(`✅ 存档恢复成功！欢迎回到你的 ${this.cats.length} 只猫猫身边！`);
      return true;
    }

    importSaveCode(code) {
      return this._applyImportedSave(Platform.importSaveCode(code));
    }

    async importSaveCodeAsync(code) {
      const parsed = Platform.importSaveCodeAsync
        ? await Platform.importSaveCodeAsync(code)
        : Platform.importSaveCode(code);
      return this._applyImportedSave(parsed);
    }

    resetSave() {
      Platform.clearSave();
      this.coins = C.INITIAL_COINS;
      this.goldFish = C.INITIAL_GOLDFISH;
      this.inventory = {
        renameCards: 0, litterBags: 0, catnip: 0, catnipBall: 0,
        hairballGel: 0, catMeds: 0, freezeDried: 0, catSlotCards: 0,
        catCan: 0, catStrip: 0, birthdayCake: 0, xmasGingerbread: 0, moonCake: 0, shrimp: 0, beef: 0, goatMilk: 0,
        lemon: 0, chili: 0, petWipes: 0,
        airFreshener: 0, bugSpray: 0, scratchShield: 0, peacePheromone: 0, luckyBell: 0, cnyRedPacket: 0,
        odorCapsule: 0, warmPatch: 0, coolMist: 0, furRoller: 0, photoFilm: 0, tasteReset: 0,
      };
      this.furniture = {
        fishTank: false, castleTree: false, waterFountain: false,
        petBrush: false, nailClipper: false, wetDryVac: false, robotVac: false, creamSofa: false, starLamp: false,
        cozyBed: false, heater: false, airCon: false, rcMouse: false, sphynxSweater: false,
        table: false, bookshelf: false, cactusScratcher: false, catWheel: false,
        catGrass: false, hammockPod: false, retroTv: false, miniPiano: false,
        plantStand: false, autoFeeder: false, smartLitter: false, catTent: false,
        xmasTree: false, cnyLantern: false, pumpkinLamp: false,
      };
      this.buffs = { airFresh: 0, bugShield: 0, furnShield: 0, pheromone: 0, coinBoost: 0, odorShield: 0, warmShield: 0, coolShield: 0 };
      this.furRoller = { active: false, x: 72, y: 152, vx: 38, vy: 22, timer: 0, spinPhase: 0 };
      this.photoFlashTimer = 0;
      this.floorStains = [];
      this.mopMode = false;
      this.robotVac.active = false;
      this.robotVac.mode = 'docked';
      this.robotVac.battery = 100;
      this.robotVac.dockUid = 'robotDock';
      this.robotVac.x = this.robotVac.dockX || 18;
      this.robotVac.y = (this.robotVac.dockY || 118) + 2;
      this.robotVac.riderCatId = null;
      this.robotVacs = [this.robotVac];
      this.ownedOutfits = [];
      this.outfitInventory = {};
      this.heaterOn = false;
      this.airConOn = false;
      this.airConMode = 'off';
      this.durability = { sofa: 100, tree: 100, bed: 100, screen: 100, curtain: 100, cactus: 100 };
      this.weatherMode = 'auto';
      this.rcMouse.active = false;
      this.shelfCup.fallen = false;
      this.boxMagicTimer = 0;
      this.food = 75;
      this.autoFeederFood = C.AUTO_FEEDER_MAX || 400;
      this.water = 80;
      this.waterFountainWater = C.WATER_FOUNTAIN_MAX || 400;
      this.clawTrimTimer = 0;
      this.litter = C.LITTER_MAX;
      this.litterLevels = { base: C.LITTER_MAX };
      this.poops = [];
      this.furballs = [];
      this.windowBird = null;
      this.particles = [];
      this.floatingTexts = [];
      this.activeFight = null;
      this.crownedAlphaId = null;
      this.houseLevel = 0;
      this.catSlotExpands = 0;
      this.cameraX = 0;
      this.editMode = false;
      this._editSnapshot = null;
      this.draggingFurnId = null;
      this.extraFurniture = [];
      this.hiddenBaseFurniture = {};
      this.ownedFurnitureCounts = {};
      this.curtainClosed = false;
      this.curtainStyle = 'linen_cream';
      this.ownedCurtains = ['linen_cream'];
      this.windowScreen = 'none';
      this.ownedScreens = [];
      this.screenSlideRatio = 1.0;
      this.windowOpen = false;
      this.freshAir = 92;
      this.indoorCritters = [];
      this.furnitureLayout = this._makeDefaultLayout();
      this.syncOwnedFurnitureCounts();
      this.syncFurnitureLayout();
      this.timeMode = 'realtime';
      this.timeOfDay = this.getRealTimeOfDay();
      this.wandMode = false;
      this.stats = { totalPets: 0, totalScoops: 0, totalWorks: 0, totalBreakups: 0 };
      this._initFromSaveOrFresh();
      this.save();
      this.toast('存档已重置，重新开启撸猫之旅！');
    }

    // ============ 玩家主动交互 ============

    getCoinMult() {
      return (this.buffs && (this.buffs.coinBoost || 0) > 0) ? 2 : 1;
    }

    addCoins(amount, fxX = 72, fxY = 95, label = null) {
      const mult = this.getCoinMult();
      const finalAmt = Math.round(amount * mult);
      this.coins += finalAmt;
      Audio.coin();
      this.spawnFloatingText(fxX, fxY, label || (mult > 1 ? `🔔 2× +${finalAmt}` : `+${finalAmt}`), '#ffd166');
      this.save();
      this._notifyUI();
    }

    addGoldFish(amount, fxX = 72, fxY = 85, label = null) {
      this.goldFish += amount;
      Audio.coin();
      this.spawnFloatingText(fxX, fxY, label || `🐟 +${amount} 金鱼干`, '#4cc9f0');
      this.save();
      this._notifyUI();
    }

    exchangeCoinsForGoldFish() {
      if (this.coins < C.COINS_TO_GOLDFISH_COST) {
        this.toast(`需要 ${C.COINS_TO_GOLDFISH_COST} 猫币才能兑换 ${C.COINS_TO_GOLDFISH_AMOUNT} 条金鱼干哦~`);
        return false;
      }
      this.coins -= C.COINS_TO_GOLDFISH_COST;
      this.goldFish += C.COINS_TO_GOLDFISH_AMOUNT;
      Audio.coin();
      Platform.vibrateShort();
      this.spawnFloatingText(72, 96, `兑换 🐟 +${C.COINS_TO_GOLDFISH_AMOUNT}`, '#4cc9f0');
      this.save();
      this._notifyUI();
      return true;
    }

    getDisplayName(cat) {
      return cat.nickname ? `${cat.name}（${cat.nickname}）` : cat.name;
    }

    /** 🎂 格式化猫咪生日 & 检测今天是否为猫咪生日！ */
    formatCatBirthday(cat) {
      const bd = cat && cat.birthday;
      if (!bd || !Number.isFinite(bd.month) || !Number.isFinite(bd.day)) return '神秘日期';
      return `${bd.month}月${bd.day}日`;
    }

    isCatBirthdayToday(cat) {
      const bd = cat && cat.birthday;
      if (!bd) return false;
      const now = new Date();
      return bd.month === (now.getMonth() + 1) && bd.day === now.getDate();
    }

    /** 📜 格式化猫咪身世来源（初始元老 / 街角盲盒 / 珍稀猫笼 / 商店限定 / 由哪两只猫繁育+遗传基因） */
    formatCatOrigin(cat) {
      if (!cat) return '神秘邂逅';
      if (cat.origin === 'bred' || cat.motherName || cat.fatherName) {
        const inheritMap = {
          father: '🧬 全像爸爸',
          mother: '🧬 全像妈妈',
          mixed:  '🧬 部分像爸·部分像妈',
        };
        const geneTag = cat.inheritType && inheritMap[cat.inheritType] ? `（${inheritMap[cat.inheritType]}）` : '';
        return `🍼 由「${cat.motherName || '猫妈'}」×「${cat.fatherName || '猫爸'}」繁育诞生${geneTag}`;
      }
      if (cat.origin === 'starter') return '🏠 猫窝初始元老成员';
      if (cat.origin === 'mystery_rare') return '🎁 珍稀救援猫笼盲盒邂逅';
      if (cat.origin === 'shop_special' || this.isHiddenCat(cat)) return '🌟 商店隐藏限定专区解锁';
      return '📦 街角纸箱盲盒邂逅';
    }

    /** 格式化猫咪具体岁数（新生小奶猫按月/周显示，幼猫按个月，成年/老年按岁！） */
    formatCatAge(cat) {
      if (cat && cat.isBaby) {
        const m = Number.isFinite(cat.ageMonths) ? cat.ageMonths : 1;
        return `${m}个月 (小奶猫)`;
      }
      const m = Number.isFinite(cat && cat.ageMonths) ? cat.ageMonths : 24;
      if (m < 12) return `${m}个月 (幼猫)`;
      const years = Math.floor(m / 12);
      const stage = cat && cat.ageStage === 'senior' ? '老年' : '成年';
      return `${years}岁 (${stage})`;
    }

    /**
     * ⚡ 计算每只猫的真实运动速度倍率（受体重、年龄、品种运动能力共同影响）：
     * - 轻盈幼猫 / 豹猫 / 狸花 / 奶牛 / 汤姆 速度明显更快（最高 ~1.35×）
     * - 微胖大橘 / 加菲 / 老年猫 / 圆滚滚大熊猫 明显偏慢（最低 ~0.66×）
     */
    getCatAgility(cat) {
      if (!cat) return 1.0;
      const w = Number.isFinite(cat.weight) ? cat.weight : 4.2;
      const weightMult = w <= 3.6 ? 1.14 : (w <= 5.5 ? 1.0 : (w <= 7.2 ? 0.87 : 0.75));
      const ageMult = cat.ageStage === 'kitten' ? 1.08 : (cat.ageStage === 'senior' ? 0.80 : 1.02);
      const zc = (cat.statsMod && Number.isFinite(cat.statsMod.zoomieChance)) ? cat.statsMod.zoomieChance : 1.0;
      const breedMult = clamp(0.84 + zc * 0.18, 0.84, 1.20);
      return clamp(weightMult * ageMult * breedMult, 0.64, 1.38);
    }

    getCatMoveSpeed(cat, mode = 'wander') {
      const ag = this.getCatAgility(cat);
      const baseMap = {
        wander:      11.5,
        wander_goal: 22.0,
        panda_roll:  34.0,
        crab_walk:   42.0,
        chase:       46.0,
        chase_mouse: 44.0,
        zoomies:     52.0,
        play_chase:  46.0, // 追逐方正常冲刺
        play_run:    56.0, // 被追方肾上腺素爆发，比平时跑得明显更快！
        flee:        60.0,
      };
      const base = baseMap[mode] || 22.0;
      return base * ag;
    }

    /** 🍖 多选猫猫背包零食投喂（支持全选/单只/多只，消耗对应份数背包库存，库存不足禁止投喂！） */
    feedSnackToCats(invKey, catIds = []) {
      const snack = (C.FEED_SNACKS || []).find((s) => s.invKey === invKey);
      if (!snack) return false;
      const idSet = new Set(Array.isArray(catIds) ? catIds : []);
      const targets = this.cats.filter((c) => idSet.has(c.id) && c.state !== 'at_vet' && c.state !== 'escaped' && c.state !== 'stress' && c.state !== 'fight');
      if (targets.length === 0) {
        this.toast('请先勾选至少 1 只可投喂的猫猫哦（住院、外出或应激中除外）~');
        return false;
      }
      const stock = (this.inventory && this.inventory[invKey]) || 0;
      if (stock < targets.length) {
        this.toast(`背包「${snack.name}」数量不足（已选 ${targets.length} 只猫，当前仅剩 ${stock} 份），去商店补点货或少选几只吧！`);
        return false;
      }
      this.inventory[invKey] = stock - targets.length;
      Platform.vibrateShort();

      if (snack.type === 'meal' || snack.type === 'cake') {
        const isCake = snack.type === 'cake';
        if (isCake && Audio.birthChime) Audio.birthChime();
        else if (Audio.eat) Audio.eat();
        else Audio.kibble();
        let birthdayStars = [];
        let refusedLowAppetite = [];
        const isTemptingWet = isCake || invKey === 'catCan' || invKey === 'catStrip' || invKey === 'goatMilk';
        for (const c of targets) {
          // 💉🏥 V0.8.5 打完疫苗或刚出院恢复期内的猫咪胃口较淡：非湿粮/罐头/猫条/羊奶有概率礼貌拒食（不扣库存！）
          if ((c.postMedicalTimer || 0) > 0 && !isTemptingWet && Math.random() < 0.55) {
            this.inventory[invKey] = (this.inventory[invKey] || 0) + 1;
            refusedLowAppetite.push(c.name);
            c.state = 'sleep';
            c.stateTimer = rand(10, 16);
            this.spawnFloatingText(c.x + 6, c.y - c.z - 12, `😿 ${c.name}刚${c.postMedicalReason === 'vaccine' ? '打完针' : '出院'}没胃口...`, '#cbb59d');
            continue;
          }
          if (c.state === 'hide_box' || c.state === 'hide_under' || c.state === 'peek_behind') {
            this._releaseSpot(c);
            c.x = clamp(c.x + 12, C.FLOOR_BOUNDS.minX + 6, C.FLOOR_BOUNDS.maxX - 8);
            c.y = clamp(Math.max(c.y, 126), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
          }
          c.jump = null;
          c.climbQueue = null;
          c.state = 'sit';
          c.stateTimer = 4.5;
          c.squash = 0.28;
          const isBday = isCake && this.isCatBirthdayToday(c);
          const affGain = isBday ? (snack.affection || 14) * 2 : (snack.affection || 6);
          const eatMult = (c.postMedicalTimer || 0) > 0 ? 0.7 : 1.0;
          c.hunger = clamp(c.hunger + Math.round((snack.hunger || 20) * eatMult), 0, 100);
          c.mood = clamp(c.mood + (isBday ? 100 : (snack.mood || 18)), 0, 100);
          c.affection = clamp(c.affection + affGain, 0, 100);
          this._setBubble(c, 'heart', 3.4);
          this._spawnHearts(c.x + 6, c.y - c.z - 5, isBday ? 7 : 4);
          if (isCake) this._spawnSparkles(c.x + 6, c.y - c.z - 4, isBday ? 12 : 6);
          if (isBday) {
            birthdayStars.push(c.name);
            this.coins += 20;
            this.spawnFloatingText(c.x + 6, c.y - c.z - 14, `🎉 ${c.name}生日快乐! +${affGain}♥ +20💰`, '#ffd166');
          } else {
            this.spawnFloatingText(c.x + 6, c.y - c.z - 12, `${snack.icon} 炫${snack.name}! +${affGain}♥`, '#ffd166');
          }
        }
        const eatenCnt = targets.length - refusedLowAppetite.length;
        if (birthdayStars.length > 0) {
          for (const oc of this.cats) {
            if (oc.state !== 'at_vet' && oc.state !== 'escaped') oc.mood = clamp(oc.mood + 18, 0, 100);
          }
          this.toast(`🎉 生日派对！${birthdayStars.join('、')} 在生日当天吃到「🎂 宠物肉泥蛋糕」，好感双倍 + 全屋欢庆 + 寿星红包💰20！`);
        } else if (refusedLowAppetite.length > 0 && eatenCnt === 0) {
          this.toast(`😿 ${refusedLowAppetite.join('、')} 刚打完针/出院胃口不佳没吃（已退回库存），可以试试猫罐头、猫条或羊奶诱食，或让它先睡一会儿~`);
        } else if (refusedLowAppetite.length > 0) {
          this.toast(`${snack.icon} 已投喂 ${eatenCnt} 只猫；${refusedLowAppetite.join('、')} 刚医疗休养没胃口未吃（已退回 ${refusedLowAppetite.length} 份）~`);
        } else {
          this.toast(`${snack.icon} 已给 ${targets.length} 只猫猫投喂「${snack.name}」（消耗 ${targets.length} 份，背包余 ${this.inventory[invKey]} 份）！`);
        }
      } else if (snack.type === 'hairball') {
        if (Audio.vetHeal) Audio.vetHeal();
        else Audio.purr();
        const healed = [];
        for (const c of targets) {
          if (c.sick === 'hairball') {
            c.sick = null;
            c.state = 'sit';
            c.stateTimer = 4.2;
            c.mood = clamp(c.mood + 20, 0, 100);
            c.affection = clamp(c.affection + 8, 0, 100);
            this._spawnSparkles(c.x + 6, c.y - c.z - 4, 8);
            this.spawnFloatingText(c.x + 6, c.y - c.z - 12, `🌿 ${c.name} 毛球症痊愈!`, '#72efdd');
            healed.push(c.name);
          } else {
            c.hunger = clamp(c.hunger + 6, 0, 100);
            c.mood = clamp(c.mood + 12, 0, 100);
            c.affection = clamp(c.affection + 5, 0, 100);
            this._spawnHearts(c.x + 6, c.y - c.z - 5, 2);
            this.spawnFloatingText(c.x + 6, c.y - c.z - 12, '🌿 舔化毛膏预防吐毛!', '#95d5b2');
          }
        }
        this.toast(healed.length
          ? `🌿 喂完化毛膏，${healed.join('、')} 毛球症痊愈啦！（消耗 ${targets.length} 支）`
          : `🌿 已给 ${targets.length} 只猫喂完化毛膏，预防毛球症 + 好感提升！`);
      } else if (snack.type === 'catnip') {
        Audio.purr();
        for (const c of targets) {
          c.mood = 100;
          c.affection = clamp(c.affection + 8, 0, 100);
          if (c.breedMeta && c.breedMeta.specialDora) {
            this._setBubble(c, 'heart', 3.5);
            this.spawnFloatingText(c.x + 6, c.y - c.z - 12, '💙 机器猫: 谢谢好香~', '#90e0ef');
            continue;
          }
          this._setBubble(c, 'catnip', 12);
          this._spawnHearts(c.x + 6, c.y - c.z - 5, 4);
          if (c.state !== 'jump' && c.state !== 'fight' && c.state !== 'standoff') {
            c.state = 'catnip_high';
            c.stateTimer = 12;
          }
          this.spawnFloatingText(c.x + 6, c.y - c.z - 12, '🌿 吸嗨打滚露肚皮!', '#72efdd');
        }
        this.toast(`🌿 已给 ${targets.length} 只猫撒上梦幻猫薄荷（消耗 ${targets.length} 包），吸嗨打滚 12 秒！`);
      } else {
        // 味觉试吃（鲜虾 / 牛肉 / 羊奶 / 酸柠檬 / 红辣椒）
        Audio.kibble();
        const tKey = snack.tasteKey || 'shrimp';
        let buryCount = 0;
        let loveCount = 0;
        let mehCount = 0;
        for (const c of targets) {
          if (!c.tastes) c.tastes = { sour: 'hate', spicy: 'hate', shrimp: 'love', beef: 'love', milk: 'neutral' };
          if (!c.revealedTastes) c.revealedTastes = {};
          c.revealedTastes[tKey] = true;
          const pref = c.tastes[tKey] || 'neutral';

          if (c.state === 'hide_box' || c.state === 'hide_under' || c.state === 'peek_behind') {
            this._releaseSpot(c);
            c.x = clamp(c.x + 12, C.FLOOR_BOUNDS.minX + 6, C.FLOOR_BOUNDS.maxX - 8);
            c.y = clamp(Math.max(c.y, 126), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
          }
          c.jump = null;
          c.climbQueue = null;

          if (pref === 'hate' || pref === 'dislike') {
            buryCount++;
            c.state = 'bury_food';
            c.stateTimer = 3.4;
            c.mood = clamp(c.mood - (pref === 'hate' ? 4 : 2), 10, 100);
            this._setBubble(c, 'angry', 2.4);
            const msg = tKey === 'sour'
              ? '🍋 酸死了! 疯狂虚空刨屎!'
              : tKey === 'spicy'
                ? '🌶️ 辣眼睛! 虚空刨屎埋掉!'
                : `💢 不爱吃${snack.name}! 刨空气埋掉!`;
            this.spawnFloatingText(c.x + 6, c.y - c.z - 12, msg, '#ff8fab');
          } else if (pref === 'meh') {
            mehCount++;
            c.state = 'sit';
            c.stateTimer = 4.2;
            const msg = tKey === 'sour' ? '😐 居然不怕酸?! 铁胃猫!' : '😎 居然不怕辣?! 淡定~';
            this.spawnFloatingText(c.x + 6, c.y - c.z - 12, msg, '#72efdd');
          } else if (pref === 'love') {
            loveCount++;
            c.state = 'sit';
            c.stateTimer = 4.5;
            c.squash = 0.25;
            const isChiMilk = Boolean(c.breedMeta && c.breedMeta.specialChi && tKey === 'milk');
            const affGain = isChiMilk ? 16 : 8;
            c.hunger = clamp(c.hunger + 16, 0, 100);
            c.mood = clamp(c.mood + 20, 0, 100);
            c.affection = clamp(c.affection + affGain, 0, 100);
            this._setBubble(c, 'heart', 3.0);
            this._spawnHearts(c.x + 6, c.y - c.z - 5, isChiMilk ? 6 : 4);
            this.spawnFloatingText(c.x + 6, c.y - c.z - 12, isChiMilk ? `🍼 小起最爱羊奶! +${affGain}♥` : `❤️ 超爱${snack.name}! +${affGain}♥`, '#ff8fab');
          } else {
            c.state = 'sit';
            c.stateTimer = 3.6;
            c.hunger = clamp(c.hunger + 10, 0, 100);
            c.mood = clamp(c.mood + 6, 0, 100);
            this.spawnFloatingText(c.x + 6, c.y - c.z - 12, `😋 尝了口${snack.name}`, '#ffe6a7');
          }
        }
        if (buryCount > 0 && mehCount > 0) {
          this.toast(`${snack.icon} ${buryCount} 只猫嫌弃虚空刨屎，${mehCount} 只铁胃猫淡定！（耗 ${targets.length} 份）`);
        } else if (buryCount > 0 && loveCount > 0) {
          this.toast(`${snack.icon} ${loveCount} 只猫超爱，${buryCount} 只挑食猫当场虚空刨屎！（耗 ${targets.length} 份）`);
        } else if (buryCount > 0) {
          this.toast(`${snack.icon} 猫猫们嫌弃得直眯眼，触发「虚空刨屎」！（耗 ${targets.length} 份）`);
        } else if (loveCount > 0) {
          this.toast(`${snack.icon} 投喂大成功！${loveCount} 只猫超爱 ${snack.name}，好感暴涨！（耗 ${targets.length} 份）`);
        } else {
          this.toast(`${snack.icon} 已投喂 ${targets.length} 份「${snack.name}」，猫猫口味档案已更新！`);
        }
      }
      this.save();
      this._notifyUI();
      return true;
    }

    /** 兼容旧调用：按味觉 ID 投喂背包库存 */
    feedTreat(treatId, targetCatId = 'all') {
      const t = (C.TASTE_TREATS || []).find((x) => x.id === treatId);
      if (!t || !t.invKey) return false;
      const ids = targetCatId === 'all' ? this.cats.map((c) => c.id) : [targetCatId];
      return this.feedSnackToCats(t.invKey, ids);
    }

    /** 仅限使用背包里的「改名卡」道具选择任意猫猫改名（领养时已完成唯一免费起名） */
    renameCatWithCard(catId, formalName, nickname) {
      const cat = this.cats.find((c) => c.id === catId);
      if (!cat) return { ok: false, msg: '找不到这只猫猫' };
      const cleanFormal = (formalName || '').trim().slice(0, 8);
      const cleanNick = (nickname || '').trim().slice(0, 8);
      if (!cleanFormal) return { ok: false, msg: '请至少给猫猫填一个大名哦~' };
      if ((this.inventory.renameCards || 0) < 1) {
        return { ok: false, needCard: true, msg: '背包里没有改名卡，请先去商店购买！' };
      }
      this.inventory.renameCards -= 1;
      cat.name = cleanFormal;
      cat.nickname = cleanNick;
      cat.hasNamed = true;
      Audio.meow(cat.pitch, 'happy');
      this._spawnHearts(cat.x + 6, cat.y - cat.z - 6, 4);
      const shown = this.getDisplayName(cat);
      this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `新名字：${shown}!`, '#ffe6a7');
      this.save();
      this._notifyUI();
      return { ok: true, msg: `🏷️ 改名成功！已命名为 ${shown}` };
    }

    /** 判断猫是否性格倔强（倔猫被打败后不服输，仍会继续找老大争地位！） */
    isStubborn(cat) {
      if (!cat) return false;
      return !cat.mbtiMod.isF || cat.breedId === 'tuxedo' || cat.breedId === 'siamese';
    }

    /** 计算猫窝「领地老大」（至少 2 只猫时生效；决斗胜出者正式加冕！） */
    getAlphaCatId() {
      if (this.cats.length < 2) return null;
      if (this.crownedAlphaId && this.cats.some((c) => c.id === this.crownedAlphaId)) {
        return this.crownedAlphaId;
      }
      const candidates = this.cats.filter((c) => (c.stressLevel || 0) <= 0);
      if (candidates.length < 2) return null;
      let best = candidates[0];
      let bestScore = -1;
      for (const c of candidates) {
        const mod = c.mbtiMod || { isE: false, isF: true };
        const maleBoost = c.gender === 'male' ? 8 : 0;
        const score = c.affection * 1.1 + maleBoost + (mod.isE ? 10 : 0) + (mod.isF ? 0 : 18);
        if (score > bestScore) {
          bestScore = score;
          best = c;
        }
      }
      return best.id;
    }

    buyShopItem(itemId) {
      const item = C.SHOP_ITEMS.find((i) => i.id === itemId);
      if (!item) return false;
      if (item.furnitureKey && !item.repeatable && this.furniture[item.furnitureKey]) {
        this.toast(`${item.name} 已经拥有啦！`);
        return false;
      }
      if (item.curtainId && Array.isArray(this.ownedCurtains) && this.ownedCurtains.includes(item.curtainId)) {
        this.toast(`${item.name} 已在背包里啦，去「🎒 背包 → 🏠 家具」随时切换！`);
        return false;
      }
      if (item.screenId && Array.isArray(this.ownedScreens) && this.ownedScreens.includes(item.screenId)) {
        this.toast(`${item.name} 已在背包里啦，去「🎒 背包 → 🏠 家具」随时安装！`);
        return false;
      }
      if (item.id === 'cat_slot_expand' && this.getMaxCats() >= (C.ABS_MAX_CATS || 30)) {
        this.toast(`猫窝收容上限已达最高 ${C.ABS_MAX_CATS || 30} 只啦！`);
        return false;
      }
      if (item.id === 'house_expand' && this.houseLevel >= (C.HOUSE_LEVELS.length - 1)) {
        this.toast('🏡 猫窝已经扩建至最高级「全景三厅豪宅」啦！');
        return false;
      }
      if (item.specialBreedId) {
        if (this.cats.some((c) => c.breedId === item.specialBreedId)) {
          this.toast(`${item.name} 已经住进你的猫窝啦！`);
          return false;
        }
        if (this.cats.length >= this.getMaxCats()) {
          this.toast(`猫窝目前最多容纳 ${this.getMaxCats()} 只猫哦~（可在商店买 🪪 猫窝扩容许可！）`);
          return false;
        }
      }

      const actualPrice = item.id === 'house_expand' ? this.getHouseExpandPrice() : item.price;
      if (item.currency === 'goldfish') {
        if (this.goldFish < actualPrice) {
          this.toast(`金鱼干不足（需要 🐟${actualPrice}），看一次激励广告即可免费领 🐟${C.AD_GOLDFISH_REWARD}！`);
          return false;
        }
        this.goldFish -= actualPrice;
      } else {
        if (this.coins < actualPrice) {
          this.toast(`猫币不足（需要 💰${actualPrice}），去打工赚点钱吧！`);
          return false;
        }
        this.coins -= actualPrice;
      }

      Audio.coin();
      Platform.vibrateShort();

      if (item.specialBreedId) {
        const breed = C.CAT_BREEDS.find((b) => b.id === item.specialBreedId);
        if (!breed) return false;
        const mbti = MBTI.rollForBreed(breed);
        Audio.boxOpen();
        this.save();
        this._notifyUI();
        return {
          specialAdopt: true,
          pending: {
            breedId: breed.id,
            breed: breed.breed,
            gender: 'male',
            rarity: 'legend',
            rarityLabel: '隐藏款',
            oddEyes: false,
            defaultName: breed.name,
            palette: breed.palette,
            mbti,
            mbtiInfo: MBTI.getInfo(mbti),
            tier: 'special',
          },
        };
      } else if (item.id === 'cat_slot_expand') {
        this.inventory.catSlotCards = (this.inventory.catSlotCards || 0) + 1;
        this.toast(`🪪 已购入「猫窝扩容许可」×1 并放入 🎒 背包「🎒 道具」（当前持有 ${this.inventory.catSlotCards} 张）！`);
      } else if (item.id === 'house_expand') {
        this.houseLevel = Math.min(C.HOUSE_LEVELS.length - 1, (this.houseLevel || 0) + 1);
        this.syncFurnitureLayout();
        this.setCameraX(this.getMaxCameraX());
        Audio.boxOpen();
        const lvInfo = C.HOUSE_LEVELS[this.houseLevel];
        this._spawnSparkles(this.cameraX + 72, 112, 14);
        this.spawnFloatingText(this.cameraX + 72, 98, `🏗️ 升级「${lvInfo.name}」!`, '#ffd166');
        const newMinX = this.houseLevel === 1 ? 156 : 252;
        const newMaxX = this.getWorldWidth() - 26;
        const scouts = this.cats.filter((c) => c.state !== 'at_vet' && c.state !== 'escaped' && c.state !== 'fight' && c.state !== 'stress' && !c.sick).slice(0, 3);
        scouts.forEach((sc, idx) => {
          const destX = clamp(newMinX + idx * 24 + rand(-6, 8), newMinX, newMaxX);
          const destY = rand(122, 174);
          this._goToSpot(sc, { id: null, x: destX, y: destY, z: 0 }, 'sit', 12);
          sc.stateTimer = Math.max(18, dist(sc.x, sc.y, destX, destY) / 14 + 5);
        });
        this.toast(`🏗️ 扩建完成！「${lvInfo.name}」已落成！猫猫们正兴冲冲去巡视新房间，点 🛠️ 装修 可搬家具过去！`);
      } else if (item.curtainId) {
        if (!Array.isArray(this.ownedCurtains)) this.ownedCurtains = ['linen_cream'];
        if (!this.ownedCurtains.includes(item.curtainId)) this.ownedCurtains.push(item.curtainId);
        this.toast(`${item.icon} 已购入「${item.name}」并放入 🎒 背包「🏠 家具」，前往背包即可换上！`);
      } else if (item.screenId) {
        if (!Array.isArray(this.ownedScreens)) this.ownedScreens = [];
        if (!this.ownedScreens.includes(item.screenId)) this.ownedScreens.push(item.screenId);
        if (this.isNylonScreen(item.screenId)) this.durability.screen = 100;
        this.toast(`${item.icon} 已购入「${item.name}」并放入 🎒 背包「🏠 家具」，前往背包即可安装封窗！`);
      } else if (item.outfitId) {
        if (!this.outfitInventory) this.outfitInventory = {};
        this.outfitInventory[item.outfitId] = (this.outfitInventory[item.outfitId] || 0) + 1;
        this.syncOutfitInventory();
        const cnt = this.getOutfitOwnedCount(item.outfitId);
        if (Audio.equipOutfit) Audio.equipOutfit();
        this.toast(`${item.icon} 已购入「${item.name}」×1（当前共 ${cnt} 件），点左侧「👗 换装」给主子穿吧！`);
      } else if (item.id === 'cat_can') {
        this.inventory.catCan = (this.inventory.catCan || 0) + 1;
        this.toast(`🥫 已购入「主食猫罐头」×1 并放入背包（当前 ${this.inventory.catCan} 罐），点底部「🥣 喂食」投喂吧！`);
      } else if (item.id === 'birthday_cake') {
        this.inventory.birthdayCake = (this.inventory.birthdayCake || 0) + 1;
        this.toast(`🎂 已购入「宠物肉泥生日蛋糕」×1 并放入背包（当前 ${this.inventory.birthdayCake} 个），点底部「🥣 喂食」给爱猫庆生吧！`);
      } else if (item.id === 'xmas_gingerbread') {
        this.inventory.xmasGingerbread = (this.inventory.xmasGingerbread || 0) + 1;
        this.toast(`🍪 已购入圣诞限时「圣诞姜饼猫饼干」×1 并放入背包（当前 ${this.inventory.xmasGingerbread} 个），去「🥣 喂食」投喂吧！`);
      } else if (item.id === 'moon_cake') {
        this.inventory.moonCake = (this.inventory.moonCake || 0) + 1;
        this.toast(`🥮 已购入中秋限时「宠物肉松月饼」×1 并放入背包（当前 ${this.inventory.moonCake} 个），去「🥣 喂食」赏月投喂吧！`);
      } else if (item.id === 'cny_redpacket') {
        this.inventory.cnyRedPacket = (this.inventory.cnyRedPacket || 0) + 1;
        this.toast(`🧧 已购入春节限时「压岁金鱼红包」×1 并放入 🎒 背包「🎒 道具」（当前 ${this.inventory.cnyRedPacket} 个）！`);
      } else if (item.id === 'cat_strip') {
        this.inventory.catStrip = (this.inventory.catStrip || 0) + 1;
        this.toast(`🍡 已购入「美味营养猫条」×1 并放入背包（当前 ${this.inventory.catStrip} 条），点底部「🥣 喂食」投喂吧！`);
      } else if (item.id === 'treat_shrimp') {
        this.inventory.shrimp = (this.inventory.shrimp || 0) + 1;
        this.toast(`🍤 已购入「鲜甜大虾仁」×1 并放入背包（当前 ${this.inventory.shrimp} 份），点底部「🥣 喂食」投喂吧！`);
      } else if (item.id === 'treat_beef') {
        this.inventory.beef = (this.inventory.beef || 0) + 1;
        this.toast(`🥩 已购入「鲜嫩牛肉粒」×1 并放入背包（当前 ${this.inventory.beef} 份），点底部「🥣 喂食」投喂吧！`);
      } else if (item.id === 'treat_milk') {
        this.inventory.goatMilk = (this.inventory.goatMilk || 0) + 1;
        this.toast(`🥛 已购入「温热宠物羊奶」×1 并放入背包（当前 ${this.inventory.goatMilk} 瓶），点底部「🥣 喂食」投喂吧！`);
      } else if (item.id === 'treat_lemon') {
        this.inventory.lemon = (this.inventory.lemon || 0) + 1;
        this.toast(`🍋 已购入「酸柠檬片」×1 并放入背包（当前 ${this.inventory.lemon} 片），点底部「🥣 喂食」测试猫咪反应吧！`);
      } else if (item.id === 'treat_chili') {
        this.inventory.chili = (this.inventory.chili || 0) + 1;
        this.toast(`🌶️ 已购入「红辣椒」×1 并放入背包（当前 ${this.inventory.chili} 份），点底部「🥣 喂食」测试猫咪反应吧！`);
      } else if (item.id === 'pet_wipes') {
        this.inventory.petWipes = (this.inventory.petWipes || 0) + 1;
        this.toast(`🧻 已购入「宠物洁毛湿巾」×1 并放入 🎒 背包「🧴 日用」（当前持有 ${this.inventory.petWipes} 包）！`);
      } else if (item.id === 'nail_clipper') {
        this.furniture.nailClipper = true;
        this.toast('✂️ 已购入「宠物安全指甲剪」并放入 🎒 背包「🧴 日用」，去背包一键帮主子剪指甲吧！');
      } else if (item.id === 'catnip_ball') {
        this.inventory.catnipBall = (this.inventory.catnipBall || 0) + 1;
        this.toast(`🍡 已购入「木天蓼磨牙棒」×1 并放入 🎒 背包「🧴 日用」（当前持有 ${this.inventory.catnipBall} 根）！`);
      } else if (item.id === 'hairball_gel') {
        this.inventory.hairballGel = (this.inventory.hairballGel || 0) + 1;
        this.toast(`🌿 已购入「草本化毛膏」×1 并放入背包（当前 ${this.inventory.hairballGel} 支），可在「🥣 喂食」或背包使用！`);
      } else if (item.id === 'cat_meds') {
        this.inventory.catMeds = (this.inventory.catMeds || 0) + 1;
        this.toast(`💊 已购入「猫咪常备药」×1 并放入 🎒 背包「💊 药品」（当前持有 ${this.inventory.catMeds} 盒）！`);
      } else if (item.id === 'rc_mouse') {
        this.furniture.rcMouse = true;
        this.toast('🐭 已购入「电动小老鼠」并放入 🎒 背包「🧸 玩具」，去背包或逗猫菜单放出吧！');
      } else if (item.id === 'sphynx_sweater') {
        this.furniture.sphynxSweater = true;
        this.toast('🧥 已购入「无毛猫暖绒毛衣」并存入 🎒 背包「🧴 日用」，天冷自动护暖无毛猫！');
      } else if (item.id === 'rename_card') {
        this.inventory.renameCards = (this.inventory.renameCards || 0) + 1;
        this.toast(`🏷️ 已购入「猫咪改名卡」×1 并放入 🎒 背包「🎒 道具」（当前持有 ${this.inventory.renameCards} 张）！`);
      } else if (item.id === 'air_freshener') {
        this.inventory.airFreshener = (this.inventory.airFreshener || 0) + 1;
        this.toast(`🌿 已购入「森林空气清新剂」×1 并放入 🎒 背包「🎒 道具」（当前 ${this.inventory.airFreshener} 瓶）！`);
      } else if (item.id === 'bug_spray') {
        this.inventory.bugSpray = (this.inventory.bugSpray || 0) + 1;
        this.toast(`🛡️ 已购入「宠物安全驱虫喷雾」×1 并放入 🎒 背包「🎒 道具」（当前 ${this.inventory.bugSpray} 瓶）！`);
      } else if (item.id === 'scratch_shield') {
        this.inventory.scratchShield = (this.inventory.scratchShield || 0) + 1;
        this.toast(`✨ 已购入「家具防抓保护喷雾」×1 并放入 🎒 背包「🎒 道具」（当前 ${this.inventory.scratchShield} 瓶）！`);
      } else if (item.id === 'peace_pheromone') {
        this.inventory.peacePheromone = (this.inventory.peacePheromone || 0) + 1;
        this.toast(`💜 已购入「费洛蒙情绪安抚器」×1 并放入 🎒 背包「🎒 道具」（当前 ${this.inventory.peacePheromone} 个）！`);
      } else if (item.id === 'lucky_bell') {
        this.inventory.luckyBell = (this.inventory.luckyBell || 0) + 1;
        this.toast(`🔔 已购入「招财幸运挂铃」×1 并放入 🎒 背包「🎒 道具」（当前 ${this.inventory.luckyBell} 个）！`);
      } else if (item.id === 'odor_capsule') {
        this.inventory.odorCapsule = (this.inventory.odorCapsule || 0) + 1;
        this.toast(`🫧 已购入「静音除臭净化胶囊」×1 并放入 🎒 背包「🎒 道具」（当前 ${this.inventory.odorCapsule} 颗）！`);
      } else if (item.id === 'warm_patch') {
        this.inventory.warmPatch = (this.inventory.warmPatch || 0) + 1;
        this.toast(`🌡️ 已购入「恒温宠物暖暖贴」×1 并放入 🎒 背包「🎒 道具」（当前 ${this.inventory.warmPatch} 贴）！`);
      } else if (item.id === 'cool_mist') {
        this.inventory.coolMist = (this.inventory.coolMist || 0) + 1;
        this.toast(`🧊 已购入「冰丝凉感降温喷雾」×1 并放入 🎒 背包「🎒 道具」（当前 ${this.inventory.coolMist} 瓶）！`);
      } else if (item.id === 'fur_roller') {
        this.inventory.furRoller = (this.inventory.furRoller || 0) + 1;
        this.toast(`🧲 已购入「自动滚毛吸尘球」×1 并放入 🎒 背包「🎒 道具」（当前 ${this.inventory.furRoller} 个）！`);
      } else if (item.id === 'photo_film') {
        this.inventory.photoFilm = (this.inventory.photoFilm || 0) + 1;
        this.toast(`📸 已购入「萌宠抓拍相机胶卷」×1 并放入 🎒 背包「🎒 道具」（当前 ${this.inventory.photoFilm} 卷）！`);
      } else if (item.id === 'taste_reset') {
        this.inventory.tasteReset = (this.inventory.tasteReset || 0) + 1;
        this.toast(`🔮 已购入「性格口味魔法魔方」×1 并放入 🎒 背包「🎒 道具」（当前 ${this.inventory.tasteReset} 个）！`);
      } else if (item.id === 'wet_dry_vac') {
        this.furniture.wetDryVac = true;
        if (Audio.water) Audio.water();
        this._spawnSparkles(this.cameraX + 72, 146, 10);
        this.toast('🧼 已购入「无线洗脱一体机」！点底部「✨ 梳毛」即可手持拖拽拖地，还能探进沙发/床底深层除毛除污！');
      } else if (item.id === 'robot_vac') {
        const curCnt = this.furniture.robotVac ? (this.robotVacs ? this.robotVacs.length : 1) : 0;
        if (curCnt >= 3) {
          this.goldFish += item.price;
          this.toast('🤖 家里最多配置 3 台智能扫地机器人（每厅 1 台）哦~');
          return false;
        }
        const wasOwned = Boolean(this.furniture.robotVac);
        this.furniture.robotVac = true;
        if (!this.ownedFurnitureCounts) this.ownedFurnitureCounts = {};
        this.ownedFurnitureCounts.robotDock = curCnt + 1;
        if (!wasOwned) {
          // 首次购入：配套充电座先放进装修家具栏，引导玩家亲手摆到空旷地面后再启动！
          if (!this.hiddenBaseFurniture) this.hiddenBaseFurniture = {};
          this.hiddenBaseFurniture.robotDock = true;
          this.robotVac.active = false;
          this.robotVac.mode = 'docked';
          this.robotVac.battery = 100;
          this.robotVac.dockUid = 'robotDock';
          this.robotVacs = [this.robotVac];
        } else {
          const idx = this.robotVacs.length + 1;
          this.robotVacs.push({
            id: `rv_${idx}`,
            dockUid: null,
            active: false,
            mode: 'docked',
            battery: 100,
            dockX: 18, dockY: 120,
            idleCleanTimer: 0, returnTimer: 0,
            x: 18, y: 122, vx: 22, vy: 10, targetX: 98, targetY: 146, retargetCd: 0,
            riderCatId: null, rideTimer: 0, rideCd: 5, cleanCd: 0,
          });
        }
        this.syncFurnitureLayout();
        this.toast(`🤖 已购入第 ${curCnt + 1} 台「智能扫地机器人」+ 配套「🔌 扫地机充电座」！请点「🛠️ 装修」先将充电座摆放在空旷地面上即可启动！`);
      } else if (item.id === 'freeze_dried') {
        this.inventory.freezeDried = (this.inventory.freezeDried || 0) + 1;
        this.toast(`🍗 已购入「冻干双拼肉粒」×1 并放入背包（当前 ${this.inventory.freezeDried} 份），可在「🥣 喂食」或背包使用！`);
      } else if (item.id === 'cat_litter') {
        this.inventory.litterBags = (this.inventory.litterBags || 0) + 1;
        this.toast(`🪨 已购入「除臭豆腐猫砂」×1 袋并放入 🎒 背包「🧴 日用」（当前持有 ${this.inventory.litterBags} 袋）！`);
      } else if (item.id === 'catnip') {
        this.inventory.catnip = (this.inventory.catnip || 0) + 1;
        this.toast(`🌿 已购入「梦幻猫薄荷」×1 并放入背包（当前 ${this.inventory.catnip} 包），可在「🥣 喂食」或背包使用！`);
      } else if (item.id === 'pet_brush') {
        this.furniture.petBrush = true;
        Audio.brush();
        this.toast('✨ 获得软齿去毛梳！以后梳毛清浮毛团收益翻倍！');
      } else if (item.category === 'furniture') {
        const alreadyHasBase = item.furnitureKey ? Boolean(this.furniture[item.furnitureKey]) : true;
        const pKind = item.placeKind;
        if (item.furnitureKey && !alreadyHasBase) {
          this.furniture[item.furnitureKey] = true;
          if (pKind && this.hiddenBaseFurniture && this.hiddenBaseFurniture[pKind]) {
            delete this.hiddenBaseFurniture[pKind];
          }
          if (pKind) {
            this.syncOwnedFurnitureCounts();
            if (item.furnitureKey === pKind) {
              this.ownedFurnitureCounts[pKind] = Math.max(1, this.ownedFurnitureCounts[pKind] || 0);
            }
          }
          if (item.furnitureKey === 'waterFountain') this.waterFountainWater = C.WATER_FOUNTAIN_MAX || 400;
          if (item.furnitureKey === 'autoFeeder') {
            this.autoFeederFood = C.AUTO_FEEDER_MAX || 400;
            this.autoFeederEmptyNotified = false;
          }
          if (item.furnitureKey === 'heater') {
            this.heaterOn = true;
            const ht = (this.furnitureLayout && this.furnitureLayout.heater) || { x: 48, y: 172 };
            this.spawnFloatingText(ht.x + 8, ht.y, '🔥 小太阳暖炉已开启!', '#ffb703');
          }
          if (item.furnitureKey === 'airCon') {
            this.airConMode = this.outdoorTemp < 18 ? 'heat' : this.outdoorTemp >= 28 ? 'cool' : 'auto';
            this.airConOn = true;
            const ac = (this.furnitureLayout && this.furnitureLayout.airCon) || { x: 100, y: 10 };
            this.spawnFloatingText(ac.x + 12, ac.y + 18, this.airConMode === 'heat' ? '☀️ 空调制热 25°C!' : '❄️ 空调制冷/恒温已开!', '#72efdd');
          }
          this.syncFurnitureLayout();
          if (Audio.furnPlace) Audio.furnPlace();
          for (const c of this.cats) c.mood = clamp(c.mood + 12, 0, 100);
          this._spawnSparkles(this.cameraX + 72, 118, 12);
          this.spawnFloatingText(this.cameraX + 72, 110, `已布置 ${item.name}!`, '#72efdd');
          this.toast(`✨ 已购买并布置「${item.name}」（还可继续加购摆进其他房间！）`);
          if (item.furnitureKey === 'cozyBed' || item.furnitureKey === 'creamSofa' || item.furnitureKey === 'castleTree') {
            this.boxMagicTimer = 26;
            const boxCat = this.cats.find((c) => c.state !== 'fight' && c.state !== 'jump' && c.state !== 'stress' && c.state !== 'at_vet' && !(c.breedMeta && c.breedMeta.specialDora));
            if (boxCat) {
              this._goToSpot(boxCat, C.SPOTS.cardboardBox, 'hide_box', 12);
              this.spawnFloatingText(C.SPOTS.cardboardBox.x + 6, C.SPOTS.cardboardBox.y - 10, '📦 买贵家具却偏钻快递箱!', '#ffe6a7');
            }
          } else if (item.furnitureKey === 'fishTank' && this.cats.length > 0) {
            const watcher = this.cats.find((c) => c.state !== 'fight' && c.state !== 'jump' && c.state !== 'stress') || this.cats[0];
            this._sendCatToFishTank(watcher);
          }
        } else if (item.placeKind) {
          // 🛋️ 不限量加购！增加已购库存并自动安放进最空的新厅，猫猫会就近使用！
          this.syncOwnedFurnitureCounts();
          this.ownedFurnitureCounts[item.placeKind] = (this.ownedFurnitureCounts[item.placeKind] || 0) + 1;
          const added = this.addExtraFurniture(item.placeKind);
          if (item.placeKind === 'heater') this.heaterOn = true;
          if (item.placeKind === 'airCon') {
            this.airConMode = this.outdoorTemp < 18 ? 'heat' : this.outdoorTemp >= 28 ? 'cool' : 'auto';
            this.airConOn = true;
          }
          for (const c of this.cats) c.mood = clamp(c.mood + 6, 0, 100);
          const totalCnt = this.getFurnitureCount(item.placeKind);
          if (added) {
            this.spawnFloatingText(added.x + 12, Math.max(24, added.y - 6), `✨ 新添 ${item.name} (#${totalCnt})`, '#72efdd');
          }
          this.toast(`✨ 已新添「${item.name}」（全屋共 ${totalCnt} 件），点右侧 🛠️ 装修 可任意拖放！`);
        }
      }

      this.save();
      this._notifyUI();
      return true;
    }

    _sendCatToFishTank(cat) {
      this._goToSpot(cat, C.SPOTS.fishTankView, 'stand', 12);
    }

    /** 🔮 使用「性格口味魔法魔方」对指定猫咪重置挑食口味或温和微调社恐/社牛(I↔E)性格！ */
    applyMagicCubeToCat(catId, mode = 'taste') {
      const cat = this.cats.find((c) => c.id === catId);
      if (!cat) return { ok: false, msg: '找不到这只猫猫~' };
      if ((this.inventory.tasteReset || 0) < 1) {
        return { ok: false, msg: '背包里没有「🔮 性格口味魔法魔方」啦，去商店「🎒 道具」买一个吧！' };
      }
      this.inventory.tasteReset -= 1;
      if (mode === 'mbti') {
        const cur = String(cat.mbti || 'INFP');
        const nextFirst = cur[0] === 'I' ? 'E' : 'I';
        const nextMbti = nextFirst + cur.slice(1);
        cat.mbti = nextMbti;
        cat.mbtiInfo = MBTI.getInfo(nextMbti);
        cat.mbtiMod = MBTI.getModifiers(nextMbti);
        Audio.meow(cat.pitch, 'happy');
        this._spawnSparkles(cat.x + 6, cat.y - cat.z - 6, 10);
        const dirLbl = nextFirst === 'E' ? '变得更开朗社牛啦' : '变得更文静温柔啦';
        this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `🔮 ${cat.name} → ${nextMbti}!`, '#c77dff');
        this.save();
        this._notifyUI();
        return { ok: true, msg: `🔮 魔法生效！${cat.name} 的猫格从 ${cur} 微调为 ${nextMbti}（${dirLbl}）！` };
      }
      // 重置虾/牛/羊奶口味（75% 概率变为超爱！）
      const rollNice = () => {
        const r = Math.random();
        return r < 0.75 ? 'love' : (r < 0.95 ? 'neutral' : 'dislike');
      };
      if (!cat.tastes) cat.tastes = { sour: 'hate', spicy: 'hate', shrimp: 'love', beef: 'love', milk: 'love' };
      if (!cat.revealedTastes) cat.revealedTastes = {};
      cat.tastes.shrimp = rollNice();
      cat.tastes.beef = rollNice();
      cat.tastes.milk = rollNice();
      cat.revealedTastes.shrimp = true;
      cat.revealedTastes.beef = true;
      cat.revealedTastes.milk = true;
      cat.mood = clamp(cat.mood + 15, 0, 100);
      Audio.meow(cat.pitch, 'happy');
      this._spawnHearts(cat.x + 6, cat.y - cat.z - 6, 5);
      const tMap = { love: '超爱', neutral: '一般', dislike: '挑食' };
      const summary = `虾:${tMap[cat.tastes.shrimp]} · 牛:${tMap[cat.tastes.beef]} · 奶:${tMap[cat.tastes.milk]}`;
      this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `🔮 ${cat.name}口味焕新!`, '#ffd166');
      this.save();
      this._notifyUI();
      return { ok: true, msg: `🔮 ${cat.name} 的味蕾焕然一新（${summary}）！` };
    }

    /** 🎒 从背包消耗并使用物品（严格实现「购买 ≠ 使用」，全部消耗品在背包里按需使用！） */
    useInventoryItem(invKey) {
      if (!this.inventory) return false;
      const count = this.inventory[invKey] || 0;
      if (count < 1) {
        this.toast('背包里这件物品用完啦，去商店补点货吧！');
        return false;
      }

      if (invKey === 'catnip') {
        this.inventory.catnip -= 1;
        Audio.purr();
        for (const c of this.cats) {
          if (c.state === 'at_vet' || c.state === 'escaped') continue;
          c.mood = 100;
          c.affection = clamp(c.affection + 8, 0, 100);
          if (c.breedMeta && c.breedMeta.specialDora) {
            this._setBubble(c, 'heart', 3.5);
            continue;
          }
          this._setBubble(c, 'catnip', 12);
          this._spawnHearts(c.x + 6, c.y - c.z - 5, 4);
          if (c.state !== 'jump' && c.state !== 'fight' && c.state !== 'standoff') {
            c.state = 'catnip_high';
            c.stateTimer = 12;
          }
        }
        this.spawnFloatingText(this.cameraX + 72, 120, '🌿 猫薄荷吸嗨! 瞳孔放大打滚!', '#72efdd');
        this.toast('🌿 已使用背包里的梦幻猫薄荷！全屋猫吸嗨打滚 12 秒！');
      } else if (invKey === 'catnipBall') {
        this.inventory.catnipBall -= 1;
        Audio.purr();
        for (const c of this.cats) {
          if (c.state === 'at_vet' || c.state === 'escaped') continue;
          c.mood = clamp(c.mood + 18, 0, 100);
          c.energy = clamp(c.energy + 15, 0, 100);
          this._setBubble(c, 'heart', 2.8);
          this._spawnHearts(c.x + 6, c.y - c.z - 4, 2);
        }
        this.spawnFloatingText(this.cameraX + 72, 118, '🍡 木天蓼棒! 全屋元气 +15!', '#72efdd');
        this.toast('🍡 猫猫们抱着木天蓼磨牙棒啃得超开心！全屋心情 +18、精力 +15！');
      } else if (invKey === 'hairballGel') {
        this.inventory.hairballGel -= 1;
        if (Audio.vetHeal) Audio.vetHeal();
        else Audio.purr();
        const healed = [];
        for (const c of this.cats) {
          if (c.state === 'at_vet' || c.state === 'escaped') continue;
          if (c.sick === 'hairball') {
            c.sick = null;
            c.state = 'sit';
            c.stateTimer = 4;
            c.mood = clamp(c.mood + 20, 0, 100);
            c.affection = clamp(c.affection + 8, 0, 100);
            this._spawnSparkles(c.x + 6, c.y - c.z - 4, 8);
            this.spawnFloatingText(c.x + 6, c.y - c.z - 12, `🌿 ${c.name} 毛球症痊愈!`, '#72efdd');
            healed.push(c.name);
          } else {
            c.mood = clamp(c.mood + 8, 0, 100);
            c.affection = clamp(c.affection + 2, 0, 100);
          }
        }
        this.toast(healed.length ? `🌿 喂完化毛膏，${healed.join('、')} 毛球症痊愈啦！` : '🌿 大家舔了香甜的化毛膏，预防毛球症 + 心情变好！');
      } else if (invKey === 'catMeds') {
        this.inventory.catMeds -= 1;
        if (Audio.vetHeal) Audio.vetHeal();
        else Audio.purr();
        const healed = [];
        for (const c of this.cats) {
          if (c.state === 'at_vet' || c.state === 'escaped') continue;
          if (c.sick) {
            c.sick = null;
            c.state = 'sit';
            c.stateTimer = 4;
            c.energy = clamp(c.energy + 22, 0, 100);
            c.mood = clamp(c.mood + 18, 0, 100);
            this._spawnSparkles(c.x + 6, c.y - c.z - 4, 8);
            this.spawnFloatingText(c.x + 6, c.y - c.z - 12, `💊 ${c.name} 病好啦!`, '#72efdd');
            healed.push(c.name);
          } else {
            c.energy = clamp(c.energy + 12, 0, 100);
          }
        }
        this.toast(healed.length ? `💊 喂完常备药，${healed.join('、')} 满血复活！` : '💊 喂了宠物营养补充，猫猫们元气满满！');
      } else if (invKey === 'freezeDried') {
        this.inventory.freezeDried -= 1;
        this.food = C.FOOD_MAX;
        Audio.kibble();
        for (const c of this.cats) {
          if (c.state !== 'at_vet' && c.state !== 'escaped') c.mood = clamp(c.mood + 15, 0, 100);
        }
        const fd = (this.furnitureLayout && this.furnitureLayout.foodBowl) || { x: 110, y: 127 };
        this.spawnFloatingText(fd.x + 8, fd.y - 5, '🍗 冻干豪华满碗!', '#ffe6a7');
        this.toast('🍗 已倒入冻干双拼粮，全屋猫猫心情 +15！');
      } else if (invKey === 'petWipes') {
        this.inventory.petWipes -= 1;
        const cleared = this.furballs.length;
        for (const f of this.furballs) this._spawnSparkles(f.x + 2, f.y, 4);
        this.furballs = [];
        this.freshAir = clamp((this.freshAir || 80) + 15, 0, 100);
        Audio.brush();
        for (const c of this.cats) {
          if (c.state === 'at_vet' || c.state === 'escaped') continue;
          c.mood = clamp(c.mood + 12, 0, 100);
          c.affection = clamp(c.affection + 3, 0, 100);
          c.dirtiness = clamp((Number.isFinite(c.dirtiness) ? c.dirtiness : 0) - 35, 0, 100);
          if (c.bubble === 'need_bath' && c.dirtiness < ((C.CARE && C.CARE.DIRT_BATH_THRESHOLD) || 60)) {
            c.bubble = null;
            c.bubbleTimer = 0;
          }
          this._spawnSparkles(c.x + 6, c.y - c.z - 4, 4);
        }
        this.spawnFloatingText(this.cameraX + 72, 118, '🧻 湿巾洁毛! 新风 +15!', '#72efdd');
        this.toast(cleared > 0
          ? `🧻 已用洁毛湿巾帮主子擦香香并清理 ${cleared} 团浮毛！全屋新风 +15、心情 +12！`
          : '🧻 已用洁毛湿巾帮全屋猫猫擦净爪爪与浮毛！全屋新风 +15、心情 +12！');
      } else if (invKey === 'catSlotCards') {
        if (this.getMaxCats() >= (C.ABS_MAX_CATS || 30)) {
          this.toast(`猫窝收容上限已达最高 ${C.ABS_MAX_CATS || 30} 只啦！`);
          return false;
        }
        this.inventory.catSlotCards -= 1;
        this.catSlotExpands = (this.catSlotExpands || 0) + 1;
        Audio.boxOpen();
        this._spawnSparkles(this.cameraX + 72, 118, 10);
        this.spawnFloatingText(this.cameraX + 72, 108, `🪪 猫窝扩容! 上限 ${this.getMaxCats()} 只!`, '#72efdd');
        this.toast(`🪪 猫窝扩容许可生效！收容上限已提升至 ${this.getMaxCats()} 只猫猫！`);
      } else if (invKey === 'airFreshener') {
        this.inventory.airFreshener -= 1;
        this.freshAir = 100;
        if (!this.buffs) this.buffs = { airFresh: 0, bugShield: 0, furnShield: 0, pheromone: 0, coinBoost: 0 };
        this.buffs.airFresh = Math.max(this.buffs.airFresh || 0, 300);
        if (Audio.water) Audio.water();
        else Audio.click();
        this._spawnSparkles(this.cameraX + 72, 92, 12);
        this.spawnFloatingText(this.cameraX + 72, 82, '🌿 全屋清新! 新风锁 100% (5分钟)', '#52b788');
        this.toast('🌿 已喷洒「森林空气清新剂」！新风瞬间回满 100%，接下来 5 分钟关窗也不会掉新风！');
      } else if (invKey === 'bugSpray') {
        this.inventory.bugSpray -= 1;
        if (!this.buffs) this.buffs = { airFresh: 0, bugShield: 0, furnShield: 0, pheromone: 0, coinBoost: 0 };
        this.buffs.bugShield = Math.max(this.buffs.bugShield || 0, 480);
        let clearedBugs = 0;
        if (Array.isArray(this.indoorCritters)) {
          const kept = [];
          for (const cr of this.indoorCritters) {
            if (cr.kind === 'bug' || cr.kind === 'crawler') {
              clearedBugs += 1;
              this._spawnSparkles(cr.x + 2, cr.y - (cr.z || 0), 5);
            } else {
              kept.push(cr);
            }
          }
          this.indoorCritters = kept;
          for (const c of this.cats) {
            if (c.state === 'chase_critter' && !kept.some((k) => k.id === c.chaseCritterId)) {
              c.chaseCritterId = null;
              c.state = 'sit';
              c.stateTimer = 3.5;
            }
          }
        }
        if (Audio.water) Audio.water();
        else Audio.click();
        this._spawnSparkles(this.cameraX + 72, 124, 12);
        this.spawnFloatingText(this.cameraX + 72, 112, `🛡️ 全屋驱虫护盾 (8分钟)!`, '#72efdd');
        this.toast(clearedBugs > 0
          ? `🛡️ 已喷洒驱虫喷雾！瞬间清除 ${clearedBugs} 只害虫，且 8 分钟内绝不会进虫子或生虫！`
          : '🛡️ 已开启 8 分钟「宠物安全驱虫护盾」，开窗或关窗都 100% 不会进虫/生虫！');
      } else if (invKey === 'scratchShield') {
        this.inventory.scratchShield -= 1;
        if (!this.buffs) this.buffs = { airFresh: 0, bugShield: 0, furnShield: 0, pheromone: 0, coinBoost: 0 };
        this.buffs.furnShield = Math.max(this.buffs.furnShield || 0, 480);
        Audio.click();
        this._spawnSparkles(this.cameraX + 72, 108, 12);
        this.spawnFloatingText(this.cameraX + 72, 98, '✨ 全屋家具防抓护盾 (8分钟)!', '#ffe6a7');
        this.toast('✨ 已喷涂「家具防抓保护喷雾」！8 分钟内沙发、猫爬架、窗帘和普通纱窗被磨爪零损耗！');
      } else if (invKey === 'peacePheromone') {
        this.inventory.peacePheromone -= 1;
        if (!this.buffs) this.buffs = { airFresh: 0, bugShield: 0, furnShield: 0, pheromone: 0, coinBoost: 0 };
        this.buffs.pheromone = Math.max(this.buffs.pheromone || 0, 360);
        if (this.activeFight) this._breakUpFight();
        Audio.purr();
        for (const c of this.cats) {
          if (c.state === 'at_vet' || c.state === 'escaped') continue;
          c.mood = clamp(c.mood + 24, 0, 100);
          if (c.state === 'stress') {
            c.stressLevel = 0;
            this._releaseSpot(c);
            c.state = 'sit';
            c.stateTimer = 5;
          }
          this._spawnHearts(c.x + 6, c.y - c.z - 5, 3);
        }
        this.spawnFloatingText(this.cameraX + 72, 104, '💜 费洛蒙安抚! 6分钟零打架!', '#c77dff');
        this.toast('💜 已插上「费洛蒙情绪安抚器」！全屋猫心情大涨，6 分钟内绝不打架哈气、贴贴率翻倍！');
      } else if (invKey === 'luckyBell') {
        this.inventory.luckyBell -= 1;
        if (!this.buffs) this.buffs = { airFresh: 0, bugShield: 0, furnShield: 0, pheromone: 0, coinBoost: 0, odorShield: 0, warmShield: 0, coolShield: 0 };
        this.buffs.coinBoost = Math.max(this.buffs.coinBoost || 0, 300);
        Audio.coin();
        this._spawnSparkles(this.cameraX + 72, 100, 14);
        this.spawnFloatingText(this.cameraX + 72, 90, '🔔 招财挂铃! 5分钟全额 2× 猫币!', '#ffd166');
        this.toast('🔔 已挂上「招财幸运挂铃」！接下来 5 分钟打工、铲屎、梳毛、洗地与撸猫收益全部翻倍（2×）！');
      } else if (invKey === 'cnyRedPacket') {
        this.inventory.cnyRedPacket -= 1;
        const bonus = Math.floor(rand(38, 69));
        this.coins += bonus;
        for (const c of this.cats) {
          if (c.state !== 'at_vet' && c.state !== 'escaped') {
            c.mood = clamp(c.mood + 24, 0, 100);
            c.affection = clamp(c.affection + 5, 0, 100);
            this._spawnHearts(c.x + 6, c.y - (c.z || 0) - 6, 3);
          }
        }
        if (Audio.birthChime) Audio.birthChime();
        else Audio.coin();
        this._spawnSparkles(this.cameraX + 72, 96, 18);
        this.spawnFloatingText(this.cameraX + 72, 86, `🧧 压岁红包大吉! +${bonus}💰`, '#ff5e7e');
        this.toast(`🧧 给全屋猫猫发了「压岁金鱼红包」！全员心情大涨 + 招财回礼 💰+${bonus} 猫币！`);
      } else if (invKey === 'odorCapsule') {
        this.inventory.odorCapsule -= 1;
        if (!this.buffs) this.buffs = { airFresh: 0, bugShield: 0, furnShield: 0, pheromone: 0, coinBoost: 0, odorShield: 0, warmShield: 0, coolShield: 0 };
        this.buffs.odorShield = Math.max(this.buffs.odorShield || 0, 360);
        this.particles = (this.particles || []).filter((p) => p.type !== 'stink');
        if (Audio.water) Audio.water();
        else Audio.click();
        this._spawnSparkles(this.cameraX + 72, 152, 12);
        this.spawnFloatingText(this.cameraX + 72, 140, '🫧 除臭净化生效! 6分钟零异味!', '#72efdd');
        this.toast('🫧 已放入「静音除臭净化胶囊」！猫砂盆异味瞬间消失，6 分钟内未及时铲屎也不扣猫猫心情！');
      } else if (invKey === 'warmPatch') {
        this.inventory.warmPatch -= 1;
        if (!this.buffs) this.buffs = { airFresh: 0, bugShield: 0, furnShield: 0, pheromone: 0, coinBoost: 0, odorShield: 0, warmShield: 0, coolShield: 0 };
        this.buffs.warmShield = Math.max(this.buffs.warmShield || 0, 300);
        Audio.purr();
        for (const c of this.cats) {
          if (c.state === 'at_vet' || c.state === 'escaped') continue;
          if (c.state === 'shiver') { c.state = 'loaf'; c.stateTimer = 8; }
          c.mood = clamp(c.mood + 10, 0, 100);
          this._spawnHearts(c.x + 6, c.y - c.z - 5, 2);
        }
        this._spawnSparkles(this.cameraX + 72, 118, 12);
        this.spawnFloatingText(this.cameraX + 72, 106, '🌡️ 暖暖贴保温中! 5分钟不怕冷!', '#ffb703');
        this.toast('🌡️ 已贴上「恒温宠物暖暖贴」！接下来 5 分钟全屋猫猫暖洋洋，绝不发抖打喷嚏或冻感冒！');
      } else if (invKey === 'coolMist') {
        this.inventory.coolMist -= 1;
        if (!this.buffs) this.buffs = { airFresh: 0, bugShield: 0, furnShield: 0, pheromone: 0, coinBoost: 0, odorShield: 0, warmShield: 0, coolShield: 0 };
        this.buffs.coolShield = Math.max(this.buffs.coolShield || 0, 300);
        if (Audio.water) Audio.water();
        else Audio.click();
        for (const c of this.cats) {
          if (c.state === 'at_vet' || c.state === 'escaped') continue;
          c.mood = clamp(c.mood + 12, 0, 100);
          this._spawnSparkles(c.x + 6, c.y - c.z - 5, 3);
        }
        this.spawnFloatingText(this.cameraX + 72, 106, '🧊 冰丝凉感喷雾! 5分钟清凉解暑!', '#90e0ef');
        this.toast('🧊 已喷洒「冰丝凉感降温喷雾」！全屋猫瞬间清凉舒爽，5 分钟内酷暑不嫌热、心情 +12！');
      } else if (invKey === 'furRoller') {
        this.inventory.furRoller -= 1;
        const worldW = this.getWorldWidth();
        this.furRoller.active = true;
        this.furRoller.timer = Math.max(this.furRoller.timer || 0, 60);
        this.furRoller.x = clamp(this.cameraX + 72, 16, worldW - 16);
        this.furRoller.y = 150;
        const ang = rand(0, Math.PI * 2);
        this.furRoller.vx = Math.cos(ang) * 44;
        this.furRoller.vy = Math.sin(ang) * 30;
        Audio.click();
        this._spawnSparkles(this.furRoller.x, this.furRoller.y, 10);
        this.spawnFloatingText(this.furRoller.x, this.furRoller.y - 10, '🧲 自动吸尘球滚起来啦 (60s)!', '#ff8fab');
        this.toast('🧲 已放出「自动滚毛吸尘球」！接下来 60 秒它会在全屋自动翻滚粘净浮毛和脏污~');
      } else if (invKey === 'photoFilm') {
        this.inventory.photoFilm -= 1;
        this.photoFlashTimer = 0.62;
        if (Audio.cameraShutter) Audio.cameraShutter();
        else Audio.coin();
        Platform.vibrateShort();
        let activeCount = 0;
        for (const c of this.cats) {
          if (c.state === 'at_vet' || c.state === 'escaped') continue;
          activeCount += 1;
          c.mood = clamp(c.mood + 15, 0, 100);
          c.affection = clamp(c.affection + 10, 0, 100);
          c.squash = 0.30;
          c.winkTimer = Math.max(c.winkTimer || 0, 1.8);
          this._setBubble(c, 'heart', 3.2);
          this._spawnHearts(c.x + 6, c.y - c.z - 6, 4);
        }
        const tip = Math.round((20 + activeCount * 4) * this.getCoinMult());
        this.coins += tip;
        if (typeof this.onAutoSnapPhoto === 'function') this.onAutoSnapPhoto();
        this.spawnFloatingText(this.cameraX + 72, 92, `📸 咔嚓! 萌宠大片打赏 +${tip}💰`, '#ffd166');
        this.toast(`📸 咔嚓！拍下了 ${activeCount} 只猫猫的超萌合影大片并自动存入「🖼️ 萌猫相册」！全屋好感 +10、心情 +15，打赏 +${tip}💰！`);
      } else if (invKey === 'litterBags') {
        return this.pourLitter();
      } else {
        return false;
      }

      this.save();
      this._notifyUI();
      return true;
    }

    /** 🛡️ 纱窗 ID 标准化（无缝兼容旧存档 'nylon'→'nylon_a'、'steel'→'steel_a'） */
    _normalizeScreenId(id) {
      if (id === 'nylon') return 'nylon_a';
      if (id === 'steel') return 'steel_a';
      if (C.WINDOW_SCREENS && C.WINDOW_SCREENS[id]) return id;
      return 'none';
    }

    getScreenMeta(id = null) {
      const sid = this._normalizeScreenId(id !== null ? id : this.windowScreen);
      return (C.WINDOW_SCREENS && C.WINDOW_SCREENS[sid]) || C.WINDOW_SCREENS.none;
    }

    isNylonScreen(id = null) {
      return this.getScreenMeta(id).tier === 'nylon';
    }

    isSteelScreen(id = null) {
      return this.getScreenMeta(id).tier === 'steel';
    }

    isSlidingScreen(id = null) {
      return Boolean(this.getScreenMeta(id).slidable);
    }

    /** 🛡️ 五款高透封窗纱网安全判断：高清永不破、普通耐久 >20%；C款推拉纱窗闭合 >= 70% 时安全防猫探头！ */
    isWindowScreenSafe() {
      const meta = this.getScreenMeta();
      if (meta.tier === 'none') return false;
      if (meta.slidable && (Number.isFinite(this.screenSlideRatio) ? this.screenSlideRatio : 1.0) < 0.70) {
        return false;
      }
      if (meta.unbreakable) return true;
      const d = (this.durability && typeof this.durability.screen === 'number') ? this.durability.screen : 100;
      return d > 20;
    }

    /** 🛡️ 当前窗户纱网对窗外飞虫的拦截率：普通A 75% / 普通C 78% / 高清A 90% / 高清B 92% / 高清C 95%（C款按闭合度折算！） */
    getWindowBugBlockRate() {
      const meta = this.getScreenMeta();
      if (meta.tier === 'none') return 0;
      if (!meta.unbreakable) {
        const d = (this.durability && typeof this.durability.screen === 'number') ? this.durability.screen : 100;
        if (d <= 20) return 0;
      }
      const ratio = meta.slidable ? clamp(Number.isFinite(this.screenSlideRatio) ? this.screenSlideRatio : 1.0, 0.2, 1.0) : 1.0;
      return (meta.bugBlockRate || 0) * ratio;
    }

    isNylonScreenTorn() {
      if (!this.isNylonScreen()) return false;
      const d = (this.durability && typeof this.durability.screen === 'number') ? this.durability.screen : 100;
      return d <= 20;
    }

    isCurtainTorn() {
      const d = (this.durability && typeof this.durability.curtain === 'number') ? this.durability.curtain : 100;
      return d <= 20;
    }

    /** 判断画布逻辑坐标是否落在任意窗户的纱窗区域内（用于 C 款纱窗长按开大/开小！） */
    isPointInWindowScreen(pxX, pxY) {
      const wins = this.getWindowXs ? this.getWindowXs() : [50];
      for (const wx of wins) {
        if (pxX >= wx + 2 && pxX <= wx + 44 && pxY >= 14 && pxY <= 52) {
          return { wx };
        }
      }
      return null;
    }

    /** 🪟 调节 C 款推拉纱窗开合度（0.20 = 大开极速通风 ↔ 1.00 = 全闭满防护） */
    setScreenSlideRatio(ratio, silent = false) {
      if (!this.isSlidingScreen()) return false;
      const next = Math.round(clamp(ratio, 0.2, 1.0) * 100) / 100;
      this.screenSlideRatio = next;
      const pct = Math.round(next * 100);
      if (!silent) {
        if (Audio.click) Audio.click();
        const blockPct = Math.round(this.getWindowBugBlockRate() * 100);
        const safeTip = next >= 0.70 ? '安全封窗' : '开口较大·留意猫猫探头';
        this.spawnFloatingText(this.cameraX + 72, 28, `🪟 纱窗闭合 ${pct}% (防虫${blockPct}%)`, next >= 0.70 ? '#72efdd' : '#ffd166');
        this.toast(`🪟 推拉纱窗已调至闭合 ${pct}%（拦截飞虫 ${blockPct}% · ${safeTip}）`);
        this.save();
        this._notifyUI();
      }
      return true;
    }

    /** 长按窗户一键在 100%(全闭) → 65%(半开加速通风) → 25%(大开赏景通风) → 100% 之间循环调节！ */
    cycleSlidingScreen() {
      if (!this.isSlidingScreen()) return false;
      const cur = Number.isFinite(this.screenSlideRatio) ? this.screenSlideRatio : 1.0;
      let next = 1.0;
      if (cur >= 0.85) next = 0.65;
      else if (cur >= 0.45) next = 0.25;
      else next = 1.0;
      return this.setScreenSlideRatio(next, false);
    }

    /** 从背包安装 / 切换 5 款封窗纱网 */
    equipWindowScreen(screenId) {
      const sid = this._normalizeScreenId(screenId);
      if (sid !== 'none') {
        if (!Array.isArray(this.ownedScreens) || !this.ownedScreens.includes(sid)) {
          this.toast('还没有购买这款纱窗，去商店「🏠 家具」看看吧！');
          return false;
        }
      }
      this.windowScreen = sid;
      const meta = this.getScreenMeta(sid);
      if (meta.unbreakable) {
        this.durability.screen = 100;
      }
      if (meta.slidable) {
        this.screenSlideRatio = 1.0;
      }
      if (Audio.furnPlace) Audio.furnPlace();
      else Audio.click();
      this._spawnSparkles(this.cameraX + 72, 34, 10);
      if (sid === 'none') {
        this.toast('⚠️ 已拆下封窗纱网，开窗时请留意好奇猫不要探头溜出去哦~');
      } else {
        const slideHint = meta.slidable ? '（长按窗户可自由推拉开大/开小！）' : '';
        this.toast(`${meta.icon} 已安装「${meta.name}」：拦截 ${Math.round(meta.bugBlockRate * 100)}% 飞虫${meta.unbreakable ? ' · 猫爪永不破' : ' · 猫抓会损耐久'}${slideHint}`);
      }
      this.save();
      this._notifyUI();
      return true;
    }

    /** 😮‍💨 及时抱回未封窗惊险探头的猫猫！ */
    rescueDangerCat(cat) {
      if (!cat || cat.state !== 'window_danger') return false;
      this._releaseSpot(cat);
      const land = { x: clamp(cat.x, C.FLOOR_BOUNDS.minX + 12, C.FLOOR_BOUNDS.maxX - 12), y: 124, z: 0 };
      this._startJump(cat, land, 'sit', 12, null, { skipPrep: true, forceSuccess: true });
      cat.affection = clamp(cat.affection + 5, 0, 100);
      Audio.meow(cat.pitch, 'happy');
      this._spawnHearts(cat.x + 6, cat.y - cat.z - 6, 4);
      this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `😮‍💨 好险！抱回 ${cat.name}!`, '#72efdd');
      this.toast(`😮‍💨 好险！及时把探出窗台的 ${cat.name} 抱回屋里了！快去商店买纱窗封窗吧~`);
      this._notifyUI();
      return true;
    }

    /** 🌿 去一楼绿化带平安抱回溜出去冒险的猫猫（温暖科普，绝不刀猫！） */
    rescueEscapedCat(catId) {
      const cat = this.cats.find((c) => c.id === catId && c.state === 'escaped');
      if (!cat) return false;
      cat.state = 'sit';
      cat.stateTimer = 6;
      cat.spotId = null;
      cat.x = clamp(this.cameraX + rand(48, 96), C.FLOOR_BOUNDS.minX + 8, C.FLOOR_BOUNDS.maxX - 8);
      cat.y = 148;
      cat.z = 0;
      cat.mood = clamp(cat.mood + 10, 45, 100);
      cat.stressLevel = Math.min(35, (cat.stressLevel || 0) + 18);
      Audio.meow(cat.pitch, 'happy');
      this._spawnHearts(cat.x + 6, cat.y - 6, 6);
      this.spawnFloatingText(cat.x + 6, cat.y - 12, `🌿 ${cat.name} 平安回家啦!`, '#72efdd');
      this.toast(`🌿 在一楼绿化带找到并抱回了 ${cat.name}！它有点受惊，摸摸安抚并记得给窗户装上纱窗哦~`);
      this.save();
      this._notifyUI();
      return true;
    }

    /** 🌬️ 测试快捷：让一只猫上窗台体验「眯眼吹风」 */
    triggerWindowBreezeDemo() {
      this.windowOpen = true;
      this.curtainClosed = false;
      if (!this.isWindowScreenSafe()) {
        if (!Array.isArray(this.ownedScreens)) this.ownedScreens = [];
        if (!this.ownedScreens.includes('steel_a')) this.ownedScreens.push('steel_a');
        this.windowScreen = 'steel_a';
        this.screenSlideRatio = 1.0;
      }
      const cat = this.cats.find((c) => c.state !== 'at_vet' && c.state !== 'escaped' && c.state !== 'fight');
      if (cat && C.SPOTS.windowSill) {
        this._goToSpot(cat, C.SPOTS.windowSill, 'window_breeze', 18);
        this.toast(`🌬️ 已开窗封窗，${cat.name} 正奔向窗台眯眼吹小风~`);
      }
      this._notifyUI();
    }

    /** ⚠️ 测试快捷：演示未封窗开窗的「惊险探头」小插曲 */
    triggerWindowDangerDemo() {
      this.windowOpen = true;
      this.curtainClosed = false;
      this.windowScreen = 'none';
      const cat = this.cats.find((c) => c.state !== 'at_vet' && c.state !== 'escaped' && c.state !== 'fight' && !(c.breedMeta && c.breedMeta.specialDora));
      if (cat && C.SPOTS.windowSill) {
        this._releaseSpot(cat);
        cat.spotId = 'windowSill';
        cat.x = C.SPOTS.windowSill.x;
        cat.y = C.SPOTS.windowSill.y;
        cat.z = C.SPOTS.windowSill.z;
        cat.state = 'window_danger';
        cat.stateTimer = 12;
        Audio.meow(cat.pitch * 1.15, 'stress');
        this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `⚠️ ${cat.name} 探出窗外啦! 快点我!`, '#ff5e7e');
        this.toast(`⚠️ 危险！未封窗开窗，${cat.name} 探出窗台快滑下去啦！12 秒内快点它抱回屋里！`);
      }
      this._notifyUI();
    }

    /** 获取当前全部窗户左上角 X 坐标（随全景扩建 1/2/3 扇窗自动扩展！） */
    getWindowXs() {
      const worldW = this.getWorldWidth ? this.getWorldWidth() : C.WIDTH;
      if (worldW >= 336) return [50, 168, 264];
      if (worldW >= 240) return [50, 168];
      return [50];
    }

    /** 切换已购窗帘款式 */
    equipCurtain(curtainId) {
      if (!C.CURTAIN_STYLES || !C.CURTAIN_STYLES[curtainId]) return false;
      if (!Array.isArray(this.ownedCurtains)) this.ownedCurtains = ['linen_cream'];
      if (!this.ownedCurtains.includes(curtainId)) {
        this.toast('还没有买这款窗帘哦，去商店看看吧！');
        return false;
      }
      this.curtainStyle = curtainId;
      const st = C.CURTAIN_STYLES[curtainId];
      if (Audio.click) Audio.click();
      this._spawnSparkles(this.cameraX + 72, 34, 8);
      this.spawnFloatingText(this.cameraX + 72, 26, `${st.icon} 换上${st.name}`, '#ffe6a7');
      this.save();
      this._notifyUI();
      return true;
    }

    /** 拉开 / 拉合全屋窗帘（拉合微暗保温 + 挡住窗外小鸟；开窗+拉合触发微风吹起特效！） */
    toggleCurtain(forceVal = null) {
      this.curtainClosed = forceVal !== null ? Boolean(forceVal) : !this.curtainClosed;
      if (Audio.click) Audio.click();
      if (this.curtainClosed) {
        // 拉上窗帘后挡住窗外视野，清除窗外小鸟并让盯鸟猫咪自然收回视线
        this.windowBird = null;
        for (const c of this.cats) {
          if (c.state === 'watch_bird') {
            c.state = 'sit';
            c.stateTimer = 4;
          }
        }
        const st = (C.CURTAIN_STYLES && C.CURTAIN_STYLES[this.curtainStyle]) || { name: '窗帘', thermalBonus: 1.5 };
        if (this.windowOpen) {
          this.toast(`🌬️ 已拉合「${st.name}」！推开的窗户正把窗帘微微吹起，房间更暗更保温~`);
        } else {
          this.toast(`🌙 已拉合「${st.name}」！房间变暗更保温（±${st.thermalBonus}°C），但看不到窗外小鸟哦~`);
        }
      } else {
        this.toast('☀️ 已拉开窗帘！阳光洒进猫窝，可以清晰看到窗外风景和路过的小鸟啦~');
      }
      this.save();
      this._notifyUI();
      return this.curtainClosed;
    }

    /** 推开 / 关上窗户（通风恢复新风度；开窗偶发飞鸟/飞虫飞入；长期关窗易掉毛生虫！） */
    toggleWindow(forceVal = null) {
      this.windowOpen = forceVal !== null ? Boolean(forceVal) : !this.windowOpen;
      if (Audio.click) Audio.click();
      if (this.windowOpen) {
        if (this.curtainClosed) {
          this.toast('🌬️ 已推开窗户通风！微风正把窗帘轻轻吹起，屋内新风度正在恢复~');
        } else {
          this.toast('🌬️ 已推开窗户通风！屋内新风度迅速上升，小心偶尔会有小鸟或小虫飞进来哦~');
        }
      } else {
        this.toast('🪟 已关上窗户！长时间关窗会让新风下降、浮毛变多并容易在家具底生虫哦~');
      }
      this.save();
      this._notifyUI();
      return this.windowOpen;
    }

    /** 生成屋内飞鸟 / 飞虫 / 家具底小爬虫（支持开窗飞入、闷屋床底滋生与测试按钮一键演示！） */
    spawnIndoorCritter(kind = null, source = 'window') {
      if (!Array.isArray(this.indoorCritters)) this.indoorCritters = [];
      if (this.indoorCritters.length >= 3) return null;
      const worldW = this.getWorldWidth();
      const chosenKind = kind || (source === 'window' ? (Math.random() < 0.42 ? 'bird' : 'bug') : (Math.random() < 0.62 ? 'crawler' : 'bug'));
      let x = 72, y = 128, z = 0;

      if (source === 'window') {
        const wins = this.getWindowXs();
        const wx = pick(wins);
        x = wx + rand(14, 32);
        y = 104;
        z = chosenKind === 'bird' ? 46 : 38;
      } else {
        // 从床底、沙发底、书架底、桌子底等家具缝隙窜出！
        const furns = this.getAllFurnitureItems().filter((f) =>
          f.kind === 'cozyBed' || f.kind === 'sofa' || f.kind === 'bookshelf' || f.kind === 'table' || f.kind === 'cardboardBox'
        );
        const host = furns.length > 0 ? pick(furns) : { x: 30, y: 112, w: 36, h: 20 };
        x = clamp(host.x + rand(4, Math.max(8, host.w - 4)), 14, worldW - 14);
        y = clamp(host.y + host.h + 2, 110, 178);
        z = chosenKind === 'crawler' ? 0 : rand(10, 22);
      }

      const id = 'cr_' + (this._nextCritterId++);
      const cr = {
        id,
        kind: chosenKind, // 'bird' | 'bug' | 'crawler'
        x,
        y,
        z,
        vx: rand(-26, 26),
        vy: rand(-14, 14),
        vz: 0,
        dir: Math.random() < 0.5 ? 1 : -1,
        life: chosenKind === 'bird' ? rand(75, 130) : rand(85, 160),
        escapeCheckCd: rand(12, 22),
        exiting: false,
        exitWinX: 72,
        targetX: clamp(rand(18, worldW - 18), 14, worldW - 14),
        targetY: rand(110, 178),
        targetZ: chosenKind === 'crawler' ? 0 : (chosenKind === 'bird' ? rand(18, 52) : rand(12, 42)),
        retargetCd: rand(1.4, 3.0),
        color: chosenKind === 'bird' ? pick(['#4ea8de', '#f4a261', '#52b788', '#ffb703']) : (chosenKind === 'crawler' ? '#5c2c16' : '#22222a'),
      };
      this.indoorCritters.push(cr);

      if (chosenKind === 'bird') {
        this.spawnFloatingText(cr.x, cr.y - cr.z - 8, '🐦 小鸟飞进屋啦!', '#90e0ef');
        this.toast('🐦 有一只小鸟从开着的窗户飞进屋里到处乱飞啦！点它可拍走，猫猫们正准备追击！');
      } else if (chosenKind === 'crawler') {
        this.spawnFloatingText(cr.x, cr.y - 8, '🪲 家具底爬出小虫!', '#ffb703');
        this.toast('🪲 长时间关窗新风不足，家具底下爬出小虫子啦！快点死它，小心猫猫吃掉会生病！');
      } else {
        this.spawnFloatingText(cr.x, cr.y - cr.z - 8, source === 'window' ? '🪰 窗外飞进小虫!' : '🪰 闷屋滋生飞虫!', '#ffd166');
        this.toast(source === 'window'
          ? '🪰 有只小飞虫从窗外飞进来了！点击可以拍死它，小心猫猫追着吃掉会生病哦~'
          : '🪰 屋内长期不通风滋生了小飞虫！点死它并推开窗户通通风吧~');
      }
      this._alertCatsToCritter(cr);
      this._notifyUI();
      return cr;
    }

    _alertCatsToCritter(cr) {
      if (!cr) return;
      let hunters = 0;
      for (const c of this.cats) {
        if (hunters >= 3) break;
        if (
          c.state === 'at_vet' || c.state === 'fight' || c.state === 'standoff' ||
          c.state === 'stress' || c.state === 'sleep' || c.state === 'poop' ||
          c.state === 'eat' || c.state === 'drink' || c.sick ||
          c.carriedByMomId || c.carryingKittenId || c.carePartnerId
        ) continue;
        // 机器猫和懒洋洋的加菲猫通常不追虫子，除非是小鸟好奇观望
        if (c.breedMeta && (c.breedMeta.specialDora || c.breedMeta.specialGarfield) && cr.kind !== 'bird') continue;
        if (Math.random() < 0.72 || hunters === 0) {
          this._releaseSpot(c);
          if (c.z > 1) {
            this._startJump(c, this._nearbyFloorPoint(c.x, c.y), 'chase_critter', 10, null, { skipPrep: true });
          } else {
            c.state = 'chase_critter';
          }
          c.chaseCritterId = cr.id;
          c.stateTimer = rand(18, 30);
          hunters += 1;
        }
      }
    }

    /** 玩家点击打死飞虫/爬虫或拍走误入小鸟！ */
    hitIndoorCritter(critterId) {
      if (!Array.isArray(this.indoorCritters)) return false;
      const idx = this.indoorCritters.findIndex((c) => c.id === critterId);
      if (idx < 0) return false;
      const cr = this.indoorCritters[idx];
      this.indoorCritters.splice(idx, 1);
      for (const c of this.cats) {
        if (c.state === 'chase_critter' && c.chaseCritterId === cr.id) {
          c.chaseCritterId = null;
          c.state = 'sit';
          c.stateTimer = 3.5;
        }
      }
      const fxY = cr.y - (cr.z || 0);
      if (Audio.click) Audio.click();
      Platform.vibrateShort();
      this._spawnSparkles(cr.x + 2, fxY, 7);
      if (cr.kind === 'bird') {
        this.coins += 4;
        this.spawnFloatingText(cr.x + 2, fxY - 8, '🐦 赶走小鸟 +4💰', '#90e0ef');
        this.toast('🐦 轻轻一拍把误入的小鸟赶出窗外啦！奖励 +4 猫币~');
      } else if (cr.kind === 'crawler') {
        this.coins += 3;
        this.spawnFloatingText(cr.x + 2, fxY - 8, '💥 啪！拍死小爬虫 +3💰', '#ffd166');
        this.toast('💥 啪！及时拍死了床底爬出的小虫子，保护了猫猫肠胃健康！+3 猫币');
      } else {
        this.coins += 3;
        this.spawnFloatingText(cr.x + 2, fxY - 8, '💥 啪！打死小飞虫 +3💰', '#ffd166');
        this.toast('💥 啪！一巴掌拍死了乱飞的小飞虫！+3 猫币');
      }
      this.save();
      this._notifyUI();
      return true;
    }

    /** 计算当前目标室内温度：空调支持手动制冷(22°C)/制热(25°C)/自动恒温(24°C)；暖炉温和制热上限 23°C；拉合窗帘保温隔热更好！ */
    getTargetIndoorTemp() {
      let ambient = clamp(Math.round(this.outdoorTemp + 3), 7, 34);
      const cStyle = (C.CURTAIN_STYLES && C.CURTAIN_STYLES[this.curtainStyle]) || { thermalBonus: 1.5 };
      if (this.curtainClosed) {
        const bonus = cStyle.thermalBonus || 1.5;
        // 冬天/偏冷时拉窗帘更保暖，夏天/偏热时拉窗帘更隔热！
        if (ambient < 22) ambient = Math.min(22, ambient + bonus);
        else if (ambient > 26) ambient = Math.max(25, ambient - bonus);
      }
      if (this.windowOpen) {
        // 开窗通风会引入轻微室外气流（拉合窗帘时阻挡一半气流）
        const draft = (this.outdoorTemp - ambient) * (this.curtainClosed ? 0.16 : 0.32);
        ambient = clamp(ambient + draft, 6, 35);
      }
      if (this.furniture.airCon && this.airConOn) {
        if (this.airConMode === 'cool') return Math.min(ambient, 22);
        if (this.airConMode === 'heat') return Math.max(ambient, 25);
        return 24; // auto 模式：既能制冷又能制热，自动恒温 24°C
      }
      if (this.furniture.heater && this.heaterOn) {
        return ambient < 23 ? 23 : ambient;
      }
      return ambient;
    }

    getIndoorTemp() {
      return Math.round(Number.isFinite(this.indoorTemp) ? this.indoorTemp : this.getTargetIndoorTemp());
    }

    getAirConMode() {
      if (!this.furniture.airCon || !this.airConOn || this.airConMode === 'off') return 'off';
      if (this.airConMode === 'cool' || this.airConMode === 'heat') return this.airConMode;
      const ambient = clamp(Math.round(this.outdoorTemp + 3), 7, 34);
      if (ambient > 25) return 'cool';
      if (ambient < 22) return 'heat';
      return 'eco';
    }

    isColdForCat(cat) {
      if (this.buffs && (this.buffs.warmShield || 0) > 0) return false;
      const indoor = this.getIndoorTemp();
      const wearingWarm = cat && (cat.outfitId === 'stripe_sweater' || cat.outfitId === 'red_scarf' || cat.outfitId === 'berry_cape');
      // 🍼 新生小奶猫体质娇弱更怕冷（<19°C 就觉得冷，穿毛衣/围巾可改善）
      if (cat && cat.isBaby) {
        return indoor < (wearingWarm ? 15 : 19);
      }
      if (cat && cat.breedMeta && cat.breedMeta.coldSensitive && !this.furniture.sphynxSweater && !wearingWarm) {
        return indoor < 20;
      }
      return indoor < (wearingWarm ? 11 : 16);
    }

    isHotForCat() {
      if (this.buffs && (this.buffs.coolShield || 0) > 0) return false;
      return this.getIndoorTemp() >= 30;
    }

    _applyManualWeather(mode) {
      const presets = {
        sunny: { cond: 'sunny', temp: 24 },
        hot:   { cond: 'hot',   temp: 34 },
        rain:  { cond: 'rain',  temp: 12 },
        snow:  { cond: 'snow',  temp: 1 },
        storm: { cond: 'storm', temp: 10 },
      };
      const p = presets[mode];
      if (p) {
        this.weatherCondition = p.cond;
        this.outdoorTemp = p.temp;
      }
    }

    cycleWeatherMode() {
      const order = ['auto', 'sunny', 'hot', 'rain', 'snow', 'storm'];
      const next = order[(order.indexOf(this.weatherMode) + 1) % order.length];
      this.weatherMode = next;
      Audio.click();
      if (next === 'auto') {
        const w = PixelCat.Weather && PixelCat.Weather.data;
        if (w && w.loaded) {
          this.weatherCondition = w.realCondition || w.condition;
          this.outdoorTemp = typeof w.realTemp === 'number' ? w.realTemp : w.outdoorTemp;
          this.weatherCity = w.city || '本地猫窝';
        } else {
          this.weatherCondition = 'sunny';
          this.outdoorTemp = 22;
        }
        this.toast(`🌍 已同步 ${this.weatherCity} 实时天气（室外 ${this.outdoorTemp}°C · 室内 ${this.getIndoorTemp()}°C）`);
      } else {
        this._applyManualWeather(next);
        const info = PixelCat.Weather ? PixelCat.Weather.getConditionInfo(this.weatherCondition) : { icon: '☀️', label: next };
        this.toast(`${info.icon} 天气预览：${info.label} ${this.outdoorTemp}°C（室内 ${this.getIndoorTemp()}°C）`);
        if (this.getIndoorTemp() < 15 && !this.heaterOn && !this.airConOn) {
          this._reactCatsToCold();
        } else if (this.isHotForCat()) {
          this._reactCatsToHeat();
        }
      }
      this.save();
      this._notifyUI();
    }

    toggleAirCon(forceMode = null) {
      if (!this.furniture.airCon) {
        this.toast('还没有空调哦，去商店「🏠 家具」买一台壁挂变频空调吧！');
        return false;
      }
      const order = ['off', 'auto', 'cool', 'heat'];
      const next = (typeof forceMode === 'string' && order.includes(forceMode))
        ? forceMode
        : order[(order.indexOf(this.airConMode || 'off') + 1) % order.length];
      this.airConMode = next;
      this.airConOn = next !== 'off';
      Audio.click();
      if (next === 'heat') {
        this.spawnFloatingText(112, 30, '☀️ 空调制热 → 25°C!', '#ffb703');
        this.toast('☀️ 空调已切换「制热模式」：吹暖风，最高恒温 25°C！');
      } else if (next === 'cool') {
        this.spawnFloatingText(112, 30, '❄️ 空调制冷 → 22°C!', '#72efdd');
        this.toast('❄️ 空调已切换「制冷模式」：吹冷风，舒适恒温 22°C！');
      } else if (next === 'auto') {
        this.spawnFloatingText(112, 30, '🍃 空调自动恒温 24°C!', '#72efdd');
        this.toast('🍃 空调已切换「自动恒温模式」：冬暖夏凉恒定 24°C！');
      } else {
        this.spawnFloatingText(112, 30, '空调已关闭', '#adb5bd');
        this.toast('空调已关闭~');
      }
      this.save();
      this._notifyUI();
      return this.airConOn;
    }

    _reactCatsToHeat() {
      for (const c of this.cats) {
        if (c.state === 'fight' || c.state === 'jump' || c.state === 'stress') continue;
        // 酷暑炎热时猫猫爱摊在凉爽地板上翻肚皮/侧躺散热！
        if (c.z > 0.5) {
          this._startJump(c, this._nearbyFloorPoint(c.x, c.y), 'belly_up', 10);
        } else {
          c.state = Math.random() < 0.6 ? 'belly_up' : 'side_stretch';
          c.stretchAngle = Math.floor(Math.random() * 4);
          c.stateTimer = 14;
        }
      }
      if (!this.furniture.airCon) {
        this.toast(`🥵 室内高达 ${this.getIndoorTemp()}°C！猫猫热得摊成猫饼，去商店买「❄️ 壁挂变频空调」吧！`);
      }
    }

    toggleHeater(forceVal = null) {
      if (!this.furniture.heater) {
        this.toast('还没有电暖炉哦，去商店「🏠 家具」买一台复古小太阳吧！');
        return false;
      }
      this.heaterOn = forceVal !== null ? forceVal : !this.heaterOn;
      Audio.click();
      if (this.heaterOn) {
        const alreadyWarm = this.getIndoorTemp() >= 23;
        this.spawnFloatingText(56, 170, alreadyWarm ? '🔥 暖炉恒温待机(23°C)' : '🔥 暖炉供暖 → 23°C!', '#ffb703');
        this.toast(alreadyWarm ? '🔥 暖炉已开启（室内已达舒适温度，不会继续升温）~' : '🔥 小太阳暖炉已开启，室内将平稳暖到舒适 23°C！');
        if (this.outdoorTemp < 18) this._gatherCatsAtHeater();
      } else {
        this.spawnFloatingText(56, 170, '❄️ 暖炉已关闭', '#a8dadc');
        this.toast('暖炉已关闭~');
      }
      this.save();
      this._notifyUI();
      return this.heaterOn;
    }

    _reactCatsToCold() {
      const warmSpots = [];
      if (this.furniture.cozyBed) warmSpots.push('bedLeft', 'bedRight');
      warmSpots.push('sofaLeft', 'sofaRight', 'cardboardBox', 'rugCenter');
      for (const c of this.cats) {
        if (c.state === 'fight' || c.state === 'jump' || c.state === 'stress') continue;
        if (!this.isColdForCat(c)) continue;
        const onWarm = c.spotId && C.SPOTS[c.spotId] && C.SPOTS[c.spotId].warm;
        if (!onWarm) {
          const free = warmSpots.filter((id) => !this._isSpotOccupied(id, c.id));
          if (free.length > 0) {
            this._goToSpot(c, C.SPOTS[free[0]], this.getIndoorTemp() < 13 ? 'shiver' : 'loaf', 14);
          } else {
            c.state = 'shiver';
            c.stateTimer = 8;
          }
          this._setBubble(c, 'cold', 4.5);
        }
      }
      if (!this.furniture.heater) {
        this.toast(`🥶 室内仅 ${this.getIndoorTemp()}°C！猫猫嫌地板太冰，快去商店买「🔥 复古小太阳暖炉」吧！`);
      }
    }

    _gatherCatsAtHeater() {
      const spots = ['heaterSpot1', 'heaterSpot2', 'heaterSpot3'];
      let idx = 0;
      // 优先让最怕冷的无毛猫抢占第一个烤火位！
      const sorted = [...this.cats].sort((a, b) => (b.breedMeta && b.breedMeta.coldSensitive ? 1 : 0) - (a.breedMeta && a.breedMeta.coldSensitive ? 1 : 0));
      for (const c of sorted) {
        if (idx >= spots.length) break;
        if (c.state === 'fight' || c.state === 'jump' || c.state === 'stress') continue;
        this._goToSpot(c, C.SPOTS[spots[idx++]], 'warm_heater', 12);
      }
    }

    toggleRcMouse(forceVal = null) {
      if (!this.furniture.rcMouse && forceVal === null) {
        this.toast('还没有电动小老鼠，去商店「🛍️ 道具与粮」买一个吧！');
        return false;
      }
      const next = forceVal !== null ? forceVal : !this.rcMouse.active;
      this.rcMouse.active = next;
      Audio.click();
      if (next) {
        const camX = this.cameraX || 0;
        const worldW = this.getWorldWidth();
        this.rcMouse.x = clamp(camX + rand(28, 112), C.FLOOR_BOUNDS.minX + 6, worldW - 18);
        this.rcMouse.y = rand(124, 176);
        this.rcMouse.z = 0;
        this.rcMouse.vz = 0;
        const ang = rand(0, Math.PI * 2);
        const spd = rand(88, 118);
        this.rcMouse.vx = Math.cos(ang) * spd;
        this.rcMouse.vy = Math.sin(ang) * spd;
        this.rcMouse.battery = this.rcMouse.maxBattery || 40;
        this.rcMouse.stuckUnder = null;
        this.rcMouse.stuckTimer = 0;
        this.rcMouse.burrowTimer = 0;
        this.rcMouse.perchTimer = 0;
        this.rcMouse.jumpCd = 0.8;
        this.rcMouse.dodgeCd = 0;
        this.rcMouse.hideCd = 2.6;
        Audio.squeak();
        this.spawnFloatingText(this.rcMouse.x, this.rcMouse.y - 10, '🐭 极速电动鼠出动 (电量40s)!', '#ffe6a7');
        this._alertCatsToMouse();
      } else {
        this.rcMouse.stuckUnder = null;
        this.rcMouse.burrowTimer = 0;
        this.rcMouse.z = 0;
        this.rcMouse.vz = 0;
        this.spawnFloatingText(this.rcMouse.x, this.rcMouse.y - 10, '🐭 已收回电动小老鼠', '#adb5bd');
        for (const c of this.cats) {
          if (c.state === 'chase_mouse' || c.state === 'mouse_release') {
            c.state = 'sit';
            c.stateTimer = 4;
          }
        }
      }
      this._notifyUI();
      return next;
    }

    /** 把钻进床底/沙发底/桌底/箱底的电动小老鼠掏出来继续疯跑！ */
    pokeOutRcMouse() {
      if (!this.rcMouse.active || !this.rcMouse.stuckUnder) return false;
      const nameMap = { bed: '床底', sofa: '沙发底', table: '桌底', box: '纸箱底' };
      const where = nameMap[this.rcMouse.stuckUnder] || '家具底';
      const L = this.furnitureLayout || this._makeDefaultLayout();
      if (this.rcMouse.stuckUnder === 'bed') {
        const bd = L.cozyBed || { x: 58, y: 86 };
        this.rcMouse.x = bd.x + 18;
        this.rcMouse.y = Math.max(122, bd.y + 34);
      } else if (this.rcMouse.stuckUnder === 'sofa') {
        const sf = L.sofa || { x: 8, y: 84 };
        this.rcMouse.x = sf.x + 22;
        this.rcMouse.y = Math.max(122, sf.y + 34);
      } else {
        this.rcMouse.y = clamp(this.rcMouse.y + 10, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
      }
      const ang = rand(-0.7, 0.7) + (Math.random() < 0.5 ? 0 : Math.PI);
      const spd = rand(105, 138);
      this.rcMouse.vx = Math.cos(ang) * spd;
      this.rcMouse.vy = Math.abs(Math.sin(ang)) * spd * 0.7 + 34;
      this.rcMouse.z = 1;
      this.rcMouse.vz = rand(95, 135);
      this.rcMouse.stuckUnder = null;
      this.rcMouse.stuckTimer = 0;
      this.rcMouse.hideCd = 4.2;
      Audio.squeak();
      this._spawnDust(this.rcMouse.x, this.rcMouse.y, 5);
      this.spawnFloatingText(this.rcMouse.x, this.rcMouse.y - 12, `🖐️ 从${where}掏出极速鼠!`, '#72efdd');
      this._alertCatsToMouse();
      this._notifyUI();
      return true;
    }

    /** 点击摇晃的纸箱 / 床底沙发底露出的头或尾巴，把躲藏猫猫轻轻赶出来！ */
    shooHidingCat(cat) {
      if (!cat) return false;
      const fromBox = cat.state === 'hide_box';
      const fromSpot = cat.spotId === 'underBed' ? '床底' : cat.spotId === 'underSofa' ? '沙发底' : '纸箱';
      this._releaseSpot(cat);
      const land = {
        x: clamp(cat.x + rand(-14, 18), C.FLOOR_BOUNDS.minX + 6, C.FLOOR_BOUNDS.maxX - 8),
        y: clamp(fromBox ? 154 : 126 + rand(0, 12), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6),
        z: 0,
      };
      cat.z = 0;
      this._startJump(cat, land, 'sit', 13);
      Audio.meow(cat.pitch, cat.mood < 45 ? 'angry' : 'happy');
      this.selectedCatId = cat.id;
      this.inspectTimer = 4.0;
      this.spawnFloatingText(land.x + 6, land.y - 12, `👋 把${cat.name}从${fromSpot}赶出来了!`, '#ffe6a7');
      this.toast(`👋 赶出了躲在${fromSpot}里的 ${cat.name}！`);
      this._notifyUI();
      return true;
    }

    /** 🔧 统计全屋全部破损的家具、窗帘与普通纱窗清单，供「一键全部修补」使用！ */
    getRepairAllSummary() {
      const defs = [
        { key: 'sofa', name: '客厅大沙发', cost: 15, active: true },
        { key: 'tree', name: '猫爬架', cost: 15, active: true },
        { key: 'bed', name: '珊瑚绒大床', cost: 15, active: Boolean(this.furniture && this.furniture.cozyBed) },
        { key: 'cactus', name: '仙人掌猫抓柱', cost: 15, active: Boolean(this.furniture && this.furniture.cactusScratcher) },
        { key: 'curtain', name: '客厅窗帘', cost: 15, active: true },
        { key: 'screen', name: '普通防蚊纱窗', cost: 18, active: Boolean(this.isNylonScreen && this.isNylonScreen()) },
      ];
      const items = [];
      let totalCost = 0;
      for (const d of defs) {
        if (!d.active) continue;
        const val = (this.durability && typeof this.durability[d.key] === 'number' && Number.isFinite(this.durability[d.key])) ? this.durability[d.key] : 100;
        if (val < 98) {
          items.push({ ...d, dur: Math.round(val) });
          totalCost += d.cost;
        }
      }
      return { items, totalCost, count: items.length };
    }

    /** ⚡ 一键修补全屋所有受损家具、窗帘与普通纱窗至 100%！ */
    repairAllFurniture() {
      const s = this.getRepairAllSummary();
      if (s.count === 0) {
        this.toast('✨ 全屋家具、窗帘和纱窗都完好无损，不需要修补啦~');
        return false;
      }
      if (this.coins < s.totalCost) {
        this.toast(`猫币不足（一键修补 ${s.count} 处共需 💰${s.totalCost}）`);
        return false;
      }
      this.coins -= s.totalCost;
      for (const it of s.items) {
        this.durability[it.key] = 100;
      }
      Audio.coin();
      Platform.vibrateShort();
      this._spawnSparkles(this.cameraX + 72, 92, 16);
      this.spawnFloatingText(this.cameraX + 72, 82, `⚡ 一键翻新 ${s.count} 处 100%!`, '#72efdd');
      this.toast(`⚡ 一键修补完成！已将 ${s.items.map((x) => x.name).join('、')} 全部翻新至 100%（共花费 💰${s.totalCost}）！`);
      this.save();
      this._notifyUI();
      return true;
    }

    /** 修补被猫抓坏的所有可磨爪家具、仙人掌抓柱、窗帘与普通纱窗耐久度（💰15~18 修补回 100%） */
    repairFurniture(key) {
      const names = { sofa: '沙发', tree: '猫爬架', bed: '大床', cactus: '仙人掌猫抓柱', curtain: '客厅窗帘', screen: '普通防蚊纱窗' };
      if (!names[key]) return false;
      if (key === 'screen' && !this.isNylonScreen()) {
        this.toast('当前未安装普通防蚊纱窗，不需要修补哦~');
        return false;
      }
      const curDur = (this.durability && typeof this.durability[key] === 'number' && Number.isFinite(this.durability[key])) ? this.durability[key] : 100;
      if (curDur >= 98) {
        this.toast(`${names[key]}还完好无损，不需要修补哦~`);
        return false;
      }
      const cost = key === 'screen' ? 18 : 15;
      if (this.coins < cost) {
        this.toast(`猫币不足（修补${names[key]}需要 💰${cost}）`);
        return false;
      }
      this.coins -= cost;
      this.durability[key] = 100;
      Audio.coin();
      const cacPos = this.furnitureLayout && this.furnitureLayout.cactusScratcher;
      const fxX = key === 'cactus' && cacPos ? (cacPos.x + 7) : ((key === 'screen' || key === 'curtain') ? 72 : (key === 'sofa' ? 30 : 112));
      const fxY = key === 'cactus' && cacPos ? (cacPos.y + 8) : ((key === 'screen' || key === 'curtain') ? 36 : 95);
      this._spawnSparkles(fxX, fxY, 10);
      this.spawnFloatingText(fxX, fxY - 9, `🧵 ${names[key]}翻新 100%!`, '#72efdd');
      this.toast(`🧵 已将「${names[key]}」修补翻新如初（耐久 100%）！`);
      this.save();
      this._notifyUI();
      return true;
    }

    /** 送生病猫去宠物医院住院治疗（💰30，住院 40 秒不在家，出院彻底痊愈！） */
    sendCatToVet(catId) {
      const cat = this.cats.find((c) => c.id === catId);
      if (!cat) return false;
      if (cat.state === 'at_vet') {
        this.toast(`🏥 ${cat.name} 已经在医院住院治疗中啦（还剩 ${Math.ceil(cat.vetTimer)} 秒）~`);
        return false;
      }
      if (!cat.sick) {
        this.toast(`${cat.name} 健健康康的，不需要去医院哦~`);
        return false;
      }
      const cost = (C.VET_SERVICES && C.VET_SERVICES.hospital ? C.VET_SERVICES.hospital.price : 30);
      if (this.coins < cost) {
        this.toast(`送去宠物医院需要 💰${cost} 猫币，先打工赚点医药费吧！`);
        return false;
      }
      this.coins -= cost;
      this._releaseCareLink(cat);
      this._releaseSpot(cat);
      cat.state = 'at_vet';
      cat.vetTimer = 40;
      cat.vetReturnAt = Date.now() + 40 * 1000;
      cat.jump = null;
      cat.pendingJump = null;
      cat.pendingWalkGoal = null;
      cat.pendingFloorGoal = null;
      if (this.selectedCatId === cat.id) this.selectedCatId = null;
      Audio.click();
      this.spawnFloatingText(72, 120, `🏥 送${cat.name}去医院住院(40s)`, '#72efdd');
      this.toast(`🏥 已送 ${cat.name} 去宠物医院住院治疗！40 秒后痊愈出院回家~`);
      this.save();
      this._notifyUI();
      return true;
    }

    /** 🛡️ 计算猫咪当前生病风险倍率（小奶猫更娇弱；疫苗/驱虫/体检护盾会大幅降低生病风险！） */
    getCatIllnessRiskMult(cat, kind = 'cold') {
      if (!cat) return 1.0;
      if (cat.breedMeta && cat.breedMeta.specialDora) return 0;
      let mult = cat.isBaby ? 2.15 : (cat.ageStage === 'senior' ? 1.25 : 1.0);
      if ((cat.checkupBuff || 0) > 0) mult *= 0.25;
      if (kind === 'cold' && (cat.vaccineDoses || (cat.vaccinated ? 3 : 0)) > 0) {
        const d = cat.vaccineDoses || (cat.vaccinated ? 3 : 0);
        mult *= (d >= 3 ? 0.30 : (d === 2 ? 0.50 : 0.70));
      }
      if ((kind === 'stomach' || kind === 'parasite') && (cat.dewormTimer || 0) > 0) mult *= 0.15;
      if (kind === 'parasite' && cat.vaccinated) mult *= 0.7;
      return clamp(mult, 0.05, 3.0);
    }

    /** 🩺 医院项目 1：全面健康体检（💰25，出具详尽趣味体检报告 + 10 分钟免疫护盾 + 顺手治好潜伏小毛病） */
    vetCheckup(catId) {
      const cat = this.cats.find((c) => c.id === catId);
      if (!cat) return null;
      if (cat.state === 'at_vet' || cat.state === 'escaped') {
        this.toast(`${cat.name} 目前不在家，等它回来再体检吧~`);
        return null;
      }
      const svc = (C.VET_SERVICES && C.VET_SERVICES.checkup) || { price: 25, dur: 600 };
      if (this.coins < svc.price) {
        this.toast(`全面体检需要 💰${svc.price} 猫币，先打工赚点零花钱吧！`);
        return null;
      }
      this.coins -= svc.price;
      cat.checkupBuff = Math.max(cat.checkupBuff || 0, svc.dur || 600);
      cat.mood = clamp(cat.mood + 12, 0, 100);
      cat.energy = clamp(cat.energy + 15, 0, 100);
      let curedNote = '';
      if (cat.sick) {
        const sickNames = { hairball: '毛球症', cold: '受凉感冒', stomach: '肠胃不适', parasite: '寄生虫不适' };
        curedNote = `发现并顺手治愈了「${sickNames[cat.sick] || '小毛病'}」`;
        cat.sick = null;
        if (cat.state === 'sick') {
          cat.state = 'sit';
          cat.stateTimer = 4;
        }
      }
      const notes = [];
      const tempC = (38.1 + Math.random() * 0.8).toFixed(1);
      notes.push(`体温 ${tempC}°C（猫咪正常范围 38.0~39.2°C）`);
      if (cat.isBaby) {
        notes.push(`娇弱小奶猫体重 ${(cat.weight || 0.8).toFixed(1)}kg，需保持室温 ≥19°C 并建议接种疫苗与驱虫`);
      } else if ((cat.weight || 4.2) >= 6.4) {
        notes.push(`体重 ${(cat.weight || 4.2).toFixed(1)}kg 略微超标，医生建议多跑静音猫跑轮减肥哦`);
      } else {
        notes.push(`体重 ${(cat.weight || 4.2).toFixed(1)}kg 体态标准，毛发顺滑有光泽`);
      }
      if (cat.pregnant) {
        notes.push(`🤰 B 超确认怀孕中！预计 ${Math.ceil(cat.pregnant.timer || 0)} 秒后喜迎 ${cat.pregnant.litterSize || 1} 只小奶猫`);
      } else if (cat.neutered) {
        notes.push('✂️ 已完成科学绝育，情绪平稳健康');
      } else if (!this.isHiddenCat(cat) && cat.ageStage === 'adult' && !cat.isBaby) {
        notes.push('适龄未绝育成年猫，可在猫舍繁育或视需要在医院绝育');
      }
      notes.push(`免疫：${cat.vaccinated ? '💉 已打疫苗' : '⚠️ 未打猫三联'} · 驱虫：${(cat.dewormTimer || 0) > 0 ? '🛡️ 有效防护中' : '⚠️ 建议驱虫'}`);
      if (curedNote) notes.unshift(`✨ ${curedNote}`);

      const report = {
        catId: cat.id,
        catName: this.getDisplayName(cat),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        notes,
      };
      this.lastVetReport = report;
      if (Audio.vetCheck) Audio.vetCheck();
      else Audio.coin();
      this._spawnSparkles(cat.x + 6, cat.y - cat.z - 4, 8);
      this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `🩺 ${cat.name} 体检达标! 免疫盾10m`, '#72efdd');
      this.toast(`🩺 ${cat.name} 全面体检完成！${curedNote ? curedNote + '，并' : ''}获得 10 分钟免疫防护盾（生病率 -75%）！`);
      this.save();
      this._notifyUI();
      return report;
    }

    /** 🐛 医院项目 2：体内外驱虫（💰28，治愈寄生虫/吃虫闹肚子 + 20 分钟强效驱虫防护！） */
    vetDeworm(catId) {
      const cat = this.cats.find((c) => c.id === catId);
      if (!cat) return false;
      if (cat.state === 'at_vet' || cat.state === 'escaped') {
        this.toast(`${cat.name} 目前不在家，等它回来再驱虫吧~`);
        return false;
      }
      const svc = (C.VET_SERVICES && C.VET_SERVICES.deworm) || { price: 28, dur: 1200 };
      if (this.coins < svc.price) {
        this.toast(`体内外驱虫需要 💰${svc.price} 猫币，先打工赚点钱吧！`);
        return false;
      }
      this.coins -= svc.price;
      cat.dewormTimer = Math.max(cat.dewormTimer || 0, svc.dur || 1200);
      cat.nextDewormDate = this._offsetRealDate(15);
      let healed = false;
      if (cat.sick === 'parasite' || cat.sick === 'stomach') {
        cat.sick = null;
        healed = true;
        if (cat.state === 'sick') {
          cat.state = 'sit';
          cat.stateTimer = 4;
        }
      }
      cat.mood = clamp(cat.mood + 10, 0, 100);
      if (Audio.vetCheck) Audio.vetCheck();
      else Audio.coin();
      this._spawnSparkles(cat.x + 6, cat.y - cat.z - 4, 8);
      this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `🐛 ${cat.name} 驱虫完成! 防护20m`, '#95d5b2');
      this.toast(`🐛 已为 ${cat.name} 完成体内外驱虫！${healed ? '肚子不适已痊愈，并' : ''}获得 20 分钟强效驱虫防护！`);
      this.save();
      this._notifyUI();
      return true;
    }

    /** 💉 获取猫咪下一针疫苗还需等待的间隔秒数（模拟临床 21~28 天免疫建立间隔，游戏内每针间隔 5 分钟 = 300s，离线也同步倒计时！） */
    getVaccineCooldownRemaining(cat) {
      if (!cat) return 0;
      const doses = Number.isFinite(cat.vaccineDoses) ? cat.vaccineDoses : (cat.vaccinated ? 3 : 0);
      if (doses <= 0 || doses >= 3) return 0;
      const readyAt = Number.isFinite(cat.nextVaccineReadyAt) ? cat.nextVaccineReadyAt : 0;
      if (readyAt <= 0) return 0;
      return Math.max(0, Math.ceil((readyAt - Date.now()) / 1000));
    }

    /** 💉 医院项目 3：猫三联免疫疫苗（严格执行每针免疫间隔，模拟现实 21~28 天兽医标准 + 接种后 55s 嗜睡/胃口偏淡反应！） */
    vetVaccine(catId) {
      const cat = this.cats.find((c) => c.id === catId);
      if (!cat) return false;
      if (cat.state === 'at_vet' || cat.state === 'escaped') {
        this.toast(`${cat.name} 目前不在家，等它回来再打疫苗吧~`);
        return false;
      }
      const curDoses = Number.isFinite(cat.vaccineDoses) ? cat.vaccineDoses : (cat.vaccinated ? 3 : 0);
      if (curDoses >= 3) {
        this.toast(`💉 ${cat.name} 已经打完 3 针猫三联全套疫苗啦，满级免疫中~`);
        return false;
      }
      const cdSec = this.getVaccineCooldownRemaining(cat);
      if (cdSec > 0) {
        const mm = Math.floor(cdSec / 60);
        const ss = cdSec % 60;
        const leftStr = mm > 0 ? `${mm}分${ss}秒` : `${ss}秒`;
        this.toast(`⏳ 猫三联每针之间需间隔免疫建立期（现实临床标准 21~28 天），${cat.name} 第 ${curDoses + 1} 针还需等待 ${leftStr}！`);
        return false;
      }
      if (cat.sick) {
        this.toast(`⚠️ ${cat.name} 正在生病中，请先治好病再接种疫苗哦！`);
        return false;
      }
      const svc = (C.VET_SERVICES && C.VET_SERVICES.vaccine) || { price: 35 };
      if (this.coins < svc.price) {
        this.toast(`接种第 ${curDoses + 1} 针疫苗需要 💰${svc.price} 猫币！`);
        return false;
      }
      this.coins -= svc.price;
      const nextDoses = curDoses + 1;
      cat.vaccineDoses = nextDoses;
      cat.vaccinated = true;
      // 现实临床标准：猫三联第 1→2 针、第 2→3 针均间隔 21~28 天（日历排期 +21 天，游戏内间隔 5 分钟 = 300s 不可连打！）
      cat.nextVaccineReadyAt = nextDoses < 3 ? (Date.now() + 300 * 1000) : 0;
      cat.nextVaccineDate = nextDoses < 3 ? this._offsetRealDate(21) : null;
      // 💉 接种后正常免疫应答（现实中 24~48h 轻微嗜睡、胃口变淡 -> 游戏内 55s 嗜睡静养期！）
      cat.postMedicalTimer = 55;
      cat.postMedicalReason = 'vaccine';
      cat.energy = Math.min(cat.energy, 34);
      cat.mood = clamp(cat.mood + 4, 0, 100);
      this._releaseCareLink(cat);
      cat.jump = null;
      cat.pendingJump = null;
      cat.pendingFloorGoal = null;
      cat.state = 'sleep';
      cat.stateTimer = rand(15, 22);
      if (Audio.vetCheck) Audio.vetCheck();
      else Audio.coin();
      this._spawnSparkles(cat.x + 6, cat.y - cat.z - 4, 10);
      this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `💉 ${cat.name} 完成第${nextDoses}/3针! 犯困静养中~`, '#72efdd');
      const nextHint = nextDoses < 3
        ? `第 ${nextDoses + 1} 针需间隔 5 分钟（模拟现实 21 天，已排入日历 ${cat.nextVaccineDate.month}月${cat.nextVaccineDate.day}日）；`
        : '3 针全满免疫达成，着凉风险直降 70%！';
      this.toast(`💉 ${cat.name} 已接种第 ${nextDoses}/3 针猫三联！${nextHint}打完针一小段时间会比较嗜睡、胃口偏淡，让它多休息哦~`);
      this.save();
      this._notifyUI();
      return true;
    }

    /** 🎉 V0.8.8 计算指定节日当年的现实公历日期（含 2025~2030 春节与中秋精准日期表） */
    _getHolidayAnchorDate(holidayId, year) {
      const cnyTable = {
        2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3],
      };
      const midTable = {
        2025: [10, 6], 2026: [9, 25], 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12],
      };
      if (holidayId === 'christmas') return new Date(year, 11, 25);
      if (holidayId === 'valentine') return new Date(year, 1, 14);
      if (holidayId === 'halloween') return new Date(year, 9, 31);
      if (holidayId === 'cny') {
        const pair = cnyTable[year] || [2, 1];
        return new Date(year, pair[0] - 1, pair[1]);
      }
      if (holidayId === 'midautumn') {
        const pair = midTable[year] || [9, 25];
        return new Date(year, pair[0] - 1, pair[1]);
      }
      return null;
    }

    /** 🎉 V0.8.8 返回当前正在进行的全部现实节日列表（每个节日前后各 30 天自动限时开启；支持测试模式手动切换预览！） */
    getActiveHolidays(nowDate = null) {
      const list = C.HOLIDAYS || [];
      if (this.previewHolidayId && this.previewHolidayId !== 'auto') {
        const h = list.find((x) => x.id === this.previewHolidayId);
        return h ? [{ ...h, daysRemaining: 30, daysOffset: 0, isPreview: true }] : [];
      }
      const now = nowDate instanceof Date ? nowDate : new Date();
      const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const dayMs = 86400 * 1000;
      const active = [];
      for (const h of list) {
        const win = h.windowDays || 30;
        let bestDiff = 9999;
        // 跨年窗口校验（例如圣诞节 12/25 在次年 1 月中旬仍在 +30 天窗口内！）
        for (const yr of [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]) {
          const anchor = this._getHolidayAnchorDate(h.id, yr);
          if (!anchor) continue;
          const diffDays = Math.round((todayMs - anchor.getTime()) / dayMs);
          if (Math.abs(diffDays) < Math.abs(bestDiff)) bestDiff = diffDays;
        }
        if (Math.abs(bestDiff) <= win) {
          active.push({ ...h, daysOffset: bestDiff, daysRemaining: Math.max(1, win - bestDiff) });
        }
      }
      return active;
    }

    isHolidayActive(holidayId, nowDate = null) {
      if (!holidayId) return true;
      return this.getActiveHolidays(nowDate).some((h) => h.id === holidayId);
    }

    /** 🎹 V0.8.8 玩家弹奏钢琴键：发出精准八度乐音 + 飘出音符 + 吸引猫咪凑来听琴甚至跳上钢琴一起弹！ */
    playPianoKey(pianoId = 'miniPiano', semitoneIdx = 0, noteLabel = 'Do') {
      const idx = clamp(Math.round(semitoneIdx), 0, 12);
      if (Audio.pianoKey) Audio.pianoKey(idx);
      else if (Audio.pianoNote) Audio.pianoNote(idx);

      const all = this.getAllFurnitureItems();
      const piano = all.find((f) => f.kind === 'miniPiano' && (f.id === pianoId || pianoId === 'miniPiano')) || all.find((f) => f.kind === 'miniPiano');
      const px = piano ? (piano.x + 11) : 78;
      const py = piano ? (piano.y + 4) : 168;
      const uidPrefix = piano ? (piano.isExtra ? piano.id : 'base_miniPiano') : 'base_miniPiano';

      if (!this.pianoState) this.pianoState = { activePianoId: pianoId, noteCount: 0, lastKey: -1, lastKeyAt: 0, lastCatKey: -1, lastCatKeyAt: 0, lastCatName: '' };
      this.pianoState.activePianoId = piano ? piano.id : 'miniPiano';
      this.pianoState.noteCount = (this.pianoState.noteCount || 0) + 1;
      this.pianoState.lastKey = idx;
      this.pianoState.lastKeyAt = Date.now();

      // 屋内飘起彩色音符粒子
      const noteColors = ['#ffd166', '#ff8fab', '#72efdd', '#c77dff', '#90e0ef'];
      this.particles.push({
        type: 'sparkle',
        x: px + rand(-8, 8),
        y: py - 2,
        vx: rand(-5, 5),
        vy: rand(-18, -10),
        life: 0.72,
        color: noteColors[idx % noteColors.length],
      });
      if (this.pianoState.noteCount % 3 === 1) {
        this.spawnFloatingText(px + rand(-6, 6), py - 8, pick(['♪', '♫', '🎵', `♪${noteLabel}`]), noteColors[idx % noteColors.length]);
      }

      // 🎵 优美琴声吸引屋里的猫咪过来围观、陶醉听音乐或直接跳上钢琴盖/琴键！
      const topSpotId = `${uidPrefix}_pianoTop`;
      const playSpotId = `${uidPrefix}_piano`;
      const attracted = [];
      for (const c of this.cats) {
        if (c.state === 'at_vet' || c.state === 'escaped' || c.sick || c.state === 'fight' || c.state === 'carried_by_mom') continue;
        // 已经在钢琴上/旁边的猫立刻提升心情与好感！
        if (c.spotId === topSpotId || c.spotId === playSpotId || dist(c.x + 6, c.y, px, py + 6) <= 28) {
          c.mood = clamp(c.mood + 1.4, 0, 100);
          c.affection = clamp(c.affection + 0.35, 0, 100);
          if (Math.random() < 0.24) this._spawnHearts(c.x + 6, c.y - (c.z || 0) - 6, 1);
          continue;
        }
        attracted.push(c);
      }
      // 每弹 2 个音符就有一只好奇猫被琴声吸引（优先选空闲且精力够的猫跳上钢琴顶或琴前！）
      if (attracted.length > 0 && this.pianoState.noteCount % 2 === 0) {
        attracted.sort((a, b) => dist(a.x, a.y, px, py) - dist(b.x, b.y, px, py));
        const chosen = attracted[0];
        const topSpot = C.SPOTS[topSpotId];
        const playSpot = C.SPOTS[playSpotId];
        if (topSpot && !this._isSpotOccupied(topSpotId, chosen.id)) {
          this._goToSpot(chosen, topSpot, 'play_piano', 14);
          this.spawnFloatingText(chosen.x + 6, chosen.y - (chosen.z || 0) - 12, `🎵 ${chosen.name}被琴声吸引跳上钢琴!`, '#ffd166');
        } else if (playSpot && !this._isSpotOccupied(playSpotId, chosen.id)) {
          this._goToSpot(chosen, playSpot, 'play_piano', 10);
          this.spawnFloatingText(chosen.x + 6, chosen.y - (chosen.z || 0) - 12, `🎹 ${chosen.name}跑来一起弹琴啦!`, '#72efdd');
        } else {
          const listenPt = this._pickClearFloorPoint(px + rand(-18, 18), clamp(py + 12, 118, 184), 10, 6, chosen.id);
          this._goToSpot(chosen, { id: null, x: listenPt.x, y: listenPt.y, z: 0 }, 'sit', 10);
          this.spawnFloatingText(chosen.x + 6, chosen.y - (chosen.z || 0) - 12, `🎶 ${chosen.name}凑过来听琴~`, '#ff8fab');
        }
      }
      return true;
    }

    /** 🎹 获取当前正在指定钢琴上（琴盖/琴键）或正被琴声吸引赶来的猫咪实时状态列表，供钢琴窗口同步渲染！ */
    getPianoStageCats(pianoId = 'miniPiano') {
      const all = this.getAllFurnitureItems();
      const piano = all.find((f) => f.kind === 'miniPiano' && (f.id === pianoId || pianoId === 'miniPiano')) || all.find((f) => f.kind === 'miniPiano');
      if (!piano) return [];
      const uidPrefix = piano.isExtra ? piano.id : 'base_miniPiano';
      const topSpotId = `${uidPrefix}_pianoTop`;
      const playSpotId = `${uidPrefix}_piano`;
      const res = [];
      for (const c of this.cats) {
        if (c.state === 'at_vet' || c.state === 'escaped') continue;
        const onTop = c.spotId === topSpotId && c.state !== 'wander';
        const atKeys = (c.spotId === playSpotId && c.state !== 'wander') || (c.state === 'play_piano' && !onTop);
        const headingTo = Boolean(
          (c.pendingJump && (c.pendingJump.spotId === topSpotId || c.pendingJump.spotId === playSpotId)) ||
          (c.pendingFloorGoal && (c.pendingFloorGoal.spotId === topSpotId || c.pendingFloorGoal.spotId === playSpotId)) ||
          (c.jump && (c.spotId === topSpotId || c.spotId === playSpotId))
        );
        const nearby = dist(c.x + 6, c.y, piano.x + 11, piano.y + 8) <= 32;
        if (onTop || atKeys || headingTo || nearby) {
          res.push({
            cat: c,
            role: onTop ? 'on_top' : (atKeys ? 'playing' : (headingTo ? 'coming' : 'listening')),
            label: onTop
              ? (c.state === 'play_piano' ? '跳上琴盖跟着节奏踩拍子 ♪' : '跳上钢琴顶陶醉听曲 ♥')
              : (atKeys ? '在琴键上亲自踩键伴奏 🎹' : (headingTo ? '被琴声吸引正奔向钢琴...' : '蹲在琴旁歪头听音乐 🎶')),
          });
        }
      }
      return res;
    }

    /** 📅 现实时间日期偏移工具（返回 { year, month, day }） */
    _offsetRealDate(daysFromToday = 0) {
      const d = new Date();
      d.setDate(d.getDate() + daysFromToday);
      return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
    }

    /** 📅 按现实年月生成全屋猫咪日历事件表（生日 / 第1·2·3针疫苗 / 定期驱虫 / 医院出院时间 / 孕期预产期！） */
    getCalendarEventsForMonth(year, month) {
      const now = new Date();
      const todayY = now.getFullYear(), todayM = now.getMonth() + 1, todayD = now.getDate();
      const map = {};
      const pushEv = (day, ev) => {
        if (!day || day < 1 || day > 31) return;
        if (!map[day]) map[day] = [];
        map[day].push(ev);
      };

      for (const c of this.cats) {
        const name = this.getDisplayName(c);
        // 1) 🎂 猫咪生日（每年同月同日）
        if (c.birthday && c.birthday.month === month) {
          pushEv(c.birthday.day, {
            kind: 'birthday',
            icon: '🎂',
            catId: c.id,
            title: `${name} 的生日`,
            detail: '当天喂「🎂 宠物肉泥蛋糕」触发全屋派对 + 双倍好感 + 红包 💰20！',
          });
        }
        // 2) 💉 第 1/2/3 针猫三联疫苗提醒
        const doses = Number.isFinite(c.vaccineDoses) ? c.vaccineDoses : (c.vaccinated ? 3 : 0);
        if (doses < 3 && c.nextVaccineDate && c.nextVaccineDate.year === year && c.nextVaccineDate.month === month) {
          pushEv(c.nextVaccineDate.day, {
            kind: 'vaccine',
            icon: '💉',
            catId: c.id,
            title: `${name} · 第 ${doses + 1} 针猫三联疫苗`,
            detail: `当前已打 ${doses}/3 针，去「🏥 医院 → 🩺 体检驱虫」即可接种！`,
          });
        }
        // 3) 🐛 定期体内外驱虫提醒
        if (c.nextDewormDate && c.nextDewormDate.year === year && c.nextDewormDate.month === month) {
          pushEv(c.nextDewormDate.day, {
            kind: 'deworm',
            icon: '🐛',
            catId: c.id,
            title: `${name} · 定期体内外驱虫`,
            detail: '建议在「🏥 医院 → 🩺 体检驱虫」做一次定期驱虫，防虫防拉肚子~',
          });
        }
        // 4) 🏥 住院康复出院精确现实时间（今日）
        if (c.state === 'at_vet' && year === todayY && month === todayM) {
          const etaMs = (c.vetReturnAt && c.vetReturnAt > Date.now()) ? c.vetReturnAt : (Date.now() + (c.vetTimer || 0) * 1000);
          const eta = new Date(etaMs);
          const hhmmss = eta.toTimeString().slice(0, 8);
          pushEv(todayD, {
            kind: 'vet',
            icon: '🏥',
            catId: c.id,
            title: `${name} · 预计 ${hhmmss} 出院回家`,
            detail: `宠物医院康复中，还剩约 ${Math.ceil(c.vetTimer || 0)} 秒满血归来！`,
          });
        }
        // 5) 🤰 孕期预产期（今日）
        if (c.pregnant && year === todayY && month === todayM) {
          pushEv(todayD, {
            kind: 'pregnant',
            icon: '🤰',
            catId: c.id,
            title: `${name} · 今日预计生娃 (${c.pregnant.litterSize || 1} 只)`,
            detail: `距离诞下小奶猫约剩 ${Math.ceil(c.pregnant.timer || 0)} 秒！`,
          });
        }
      }
      return map;
    }

    getTodayCalendarCount() {
      const now = new Date();
      const map = this.getCalendarEventsForMonth(now.getFullYear(), now.getMonth() + 1);
      const list = map[now.getDate()] || [];
      return list.length;
    }

    /** ✂️ 医院项目 4：科学绝育手术（💰60，仅限成年未怀孕普通猫，术后佩戴超萌像素伊丽莎白圈 45s，永久不再繁育且更温顺！） */
    vetNeuter(catId) {
      const cat = this.cats.find((c) => c.id === catId);
      if (!cat) return false;
      if (cat.state === 'at_vet' || cat.state === 'escaped') {
        this.toast(`${cat.name} 目前不在家，等它回来再做手术吧~`);
        return false;
      }
      if (this.isHiddenCat(cat)) {
        this.toast(`✨ ${cat.name} 是特殊隐藏限定猫，不参与繁育也无需绝育哦~`);
        return false;
      }
      if (cat.neutered) {
        this.toast(`✂️ ${cat.name} 已经完成绝育啦~`);
        return false;
      }
      if (cat.isBaby || cat.ageStage === 'kitten') {
        this.toast(`🍼 ${cat.name} 还是未成年小猫，等长大成年后再考虑绝育吧~`);
        return false;
      }
      if (cat.pregnant) {
        this.toast(`🤰 ${cat.name} 正在怀孕待产中，不可进行绝育手术！`);
        return false;
      }
      if (cat.sick) {
        this.toast(`⚠️ ${cat.name} 正在生病中，请先治愈后再绝育哦！`);
        return false;
      }
      const svc = (C.VET_SERVICES && C.VET_SERVICES.neuter) || { price: 60, dur: 45 };
      if (this.coins < svc.price) {
        this.toast(`科学绝育手术需要 💰${svc.price} 猫币！`);
        return false;
      }
      this.coins -= svc.price;
      this._releaseCareLink(cat);
      cat.neutered = true;
      cat.coneTimer = svc.dur || 45;
      cat.mood = clamp(cat.mood + 6, 0, 100);
      cat.squash = 0.25;
      if (cat.state !== 'sleep') {
        cat.state = 'sit';
        cat.stateTimer = 5;
      }
      if (Audio.vetHeal) Audio.vetHeal();
      else Audio.coin();
      this._spawnSparkles(cat.x + 6, cat.y - cat.z - 4, 10);
      this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `✂️ ${cat.name} 绝育完成! 戴伊丽莎白圈~`, '#90e0ef');
      this.toast(`✂️ ${cat.name} 已顺利完成科学绝育并戴上超萌伊丽莎白圈（休养 45 秒）！今后不再繁育且脾气更温顺~`);
      this.save();
      this._notifyUI();
      return true;
    }

    // ============ 🐱 V0.8.0 猫咪生娃、遗传与育幼系统 ============

    isHiddenCat(cat) {
      if (!cat) return false;
      if (cat.isHidden) return true;
      const b = C.CAT_BREEDS.find((x) => x.id === cat.breedId);
      return Boolean(b && b.hidden);
    }

    /** 评估一只猫当前是否满足繁育条件（返回 { ok, reason }） */
    getBreedEligibility(cat, isManual = false) {
      if (!cat) return { ok: false, reason: '未找到猫咪' };
      if (this.isHiddenCat(cat)) return { ok: false, reason: '隐藏限定猫不参与繁育' };
      if (cat.isBaby || cat.ageStage === 'kitten') return { ok: false, reason: '未成年幼猫不可繁育' };
      if (cat.ageStage === 'senior') return { ok: false, reason: '老年猫安心养老不繁育' };
      if (cat.neutered) return { ok: false, reason: '✂️ 已绝育' };
      if (cat.pregnant) return { ok: false, reason: `🤰 怀孕待产中 (${Math.ceil(cat.pregnant.timer || 0)}s)` };
      if ((cat.breedCooldown || 0) > 0) return { ok: false, reason: `产后休养中 (${Math.ceil(cat.breedCooldown)}s)` };
      if (cat.sick) return { ok: false, reason: '生病中需先治愈' };
      if (cat.state === 'at_vet' || cat.state === 'escaped' || cat.state === 'stress') return { ok: false, reason: '暂不在可互动状态' };
      const minAff = isManual
        ? ((C.BREEDING && C.BREEDING.MIN_MATCH_AFFECTION) || 20)
        : ((C.BREEDING && C.BREEDING.MIN_NATURAL_AFFECTION) || 45);
      if ((cat.affection || 0) < minAff) return { ok: false, reason: `好感不足 ♥${Math.round(cat.affection || 0)}/${minAff}` };
      return { ok: true, reason: '适龄可繁育' };
    }

    /** 💕 猫舍手动牵线：让选中的适龄未绝育公猫与母猫贴贴约会并顺利怀上宝宝！ */
    startManualMatch(maleId, femaleId) {
      if (this.cats.length >= this.getMaxCats()) {
        this.toast(`猫窝已满员（${this.cats.length}/${this.getMaxCats()}），先去商店买「🪪 猫窝扩容许可」再准备迎新吧~`);
        return false;
      }
      const male = this.cats.find((c) => c.id === maleId);
      const female = this.cats.find((c) => c.id === femaleId);
      if (!male || !female || male.id === female.id) {
        this.toast('请选择一只适龄公猫和一只适龄母猫进行牵线哦~');
        return false;
      }
      if (male.gender !== 'male' || female.gender !== 'female') {
        this.toast('需要一公一母才能繁育小奶猫哦~');
        return false;
      }
      const mEl = this.getBreedEligibility(male, true);
      if (!mEl.ok) { this.toast(`${male.name}：${mEl.reason}`); return false; }
      const fEl = this.getBreedEligibility(female, true);
      if (!fEl.ok) { this.toast(`${female.name}：${fEl.reason}`); return false; }

      const cost = (C.BREEDING && C.BREEDING.MATCH_COST) || 20;
      if (this.coins < cost) {
        this.toast(`安排温馨牵线约会需要 💰${cost} 猫币！`);
        return false;
      }
      this.coins -= cost;
      this._releaseCareLink(male);
      this._releaseCareLink(female);
      this._startCuddle(male, female);
      this._impregnateFemale(female, male, true);
      this.save();
      this._notifyUI();
      return true;
    }

    /** 🤰 让母猫怀上宝宝（记录父本全部基因以便出生时精准遗传！） */
    _impregnateFemale(female, male, isManual = false) {
      if (!female || !male || female.pregnant || female.neutered || male.neutered) return false;
      if (this.cats.length >= this.getMaxCats()) return false;
      const dur = (C.BREEDING && C.BREEDING.PREGNANCY_DURATION) || 75;
      const freeSlots = Math.max(1, this.getMaxCats() - this.cats.length);
      const maxLitter = Math.min(freeSlots, (C.BREEDING && C.BREEDING.MAX_LITTER_SIZE) || 2);
      const litterSize = (maxLitter >= 2 && Math.random() < 0.48) ? 2 : 1;
      female.pregnant = {
        partnerId: male.id,
        partnerName: male.name,
        partnerBreedId: male.breedId,
        partnerPalette: Object.assign({}, male.palette),
        partnerMbti: male.mbti,
        partnerOddEyes: Boolean(male.oddEyes),
        timer: dur,
        duration: dur,
        litterSize,
      };
      female.mood = clamp(female.mood + 15, 0, 100);
      male.mood = clamp(male.mood + 15, 0, 100);
      this._setBubble(female, 'pregnant', 5.0);
      this._spawnHearts(female.x + 6, female.y - female.z - 6, 6);
      Audio.purr();
      this.spawnFloatingText(female.x + 6, female.y - female.z - 14, `🤰 ${female.name} 怀上小宝宝啦!`, '#ff8fab');
      this.toast(`💕 喜讯！${female.name} 与 ${male.name} ${isManual ? '牵线成功' : '情投意合'}，${female.name} 怀上宝宝啦（约 ${dur} 秒后生产）！`);
      return true;
    }

    /** 💕 自然孕育判定（高好感成年未绝育公母普通猫贴贴/互舔时有概率自然怀上！） */
    _tryNaturalBreeding(catA, catB, chance = 0.34) {
      if (!catA || !catB || catA.id === catB.id) return false;
      if (this.cats.length >= this.getMaxCats()) return false;
      if (catA.gender === catB.gender) return false;
      const male = catA.gender === 'male' ? catA : catB;
      const female = catA.gender === 'female' ? catA : catB;
      if (!this.getBreedEligibility(male, false).ok) return false;
      if (!this.getBreedEligibility(female, false).ok) return false;
      if (Math.random() < chance) {
        return this._impregnateFemale(female, male, false);
      }
      return false;
    }

    /** 🧬 遗传算法（严格符合经典概率学）：30% 全像爸爸 · 30% 全像妈妈 · 40% 逐部位父母混色遗传！ */
    _buildInheritedKittenSpec(mom, preg) {
      const momBreed = C.CAT_BREEDS.find((b) => b.id === mom.breedId && !b.hidden) || C.CAT_BREEDS[0];
      const dadBreed = C.CAT_BREEDS.find((b) => b.id === preg.partnerBreedId && !b.hidden) || momBreed;
      const momPal = Object.assign({}, momBreed.palette, mom.palette || {});
      const dadPal = Object.assign({}, dadBreed.palette, preg.partnerPalette || {});

      const gRoll = Math.random();
      let inheritType = 'mixed';
      let chosenBreed = momBreed;
      let customPalette = null;

      if (gRoll < 0.30) {
        // 30% 全像爸爸（品种与整套配色全部遗传爸爸！）
        inheritType = 'father';
        chosenBreed = dadBreed;
        customPalette = Object.assign({}, dadPal);
      } else if (gRoll < 0.60) {
        // 30% 全像妈妈（品种与整套配色全部遗传妈妈！）
        inheritType = 'mother';
        chosenBreed = momBreed;
        customPalette = Object.assign({}, momPal);
      } else {
        // 40% 部分像爸 · 部分像妈（按 5 个外观位点独立 50/50 自由组合，并确保父/母特征至少各占 1 位！）
        inheritType = 'mixed';
        chosenBreed = Math.random() < 0.5 ? momBreed : dadBreed;
        const keys = ['body', 'stripe', 'belly', 'ear', 'eye'];
        const picks = keys.map(() => (Math.random() < 0.5 ? 'mom' : 'dad'));
        if (picks.every((p) => p === 'mom')) picks[Math.floor(Math.random() * keys.length)] = 'dad';
        if (picks.every((p) => p === 'dad')) picks[Math.floor(Math.random() * keys.length)] = 'mom';
        customPalette = {};
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          customPalette[k] = picks[i] === 'mom' ? momPal[k] : dadPal[k];
        }
      }

      // 异瞳高遗传率
      let oddChance = chosenBreed.oddEyeChance || 0.04;
      if (mom.oddEyes && preg.partnerOddEyes) oddChance = 0.72;
      else if (mom.oddEyes || preg.partnerOddEyes) oddChance = 0.42;
      const oddEyes = Math.random() < oddChance;

      // MBTI 四维逐位遗传（40% 随妈、40% 随爸、20% 基因突变）
      const mMbti = (mom.mbti || 'ENFP').split('');
      const dMbti = (preg.partnerMbti || 'ISFJ').split('');
      const axes = [['E', 'I'], ['N', 'S'], ['F', 'T'], ['J', 'P']];
      let mbti = '';
      for (let i = 0; i < 4; i++) {
        const r = Math.random();
        if (r < 0.4) mbti += mMbti[i] || axes[i][0];
        else if (r < 0.8) mbti += dMbti[i] || axes[i][1];
        else mbti += axes[i][Math.random() < 0.5 ? 0 : 1];
      }

      const usedNames = new Set(this.cats.map((c) => c.name));
      const cutePrefixes = ['小', '奶', '糯', '团', '糖', '豆', '咪', '萌'];
      const basePool = [
        ...(chosenBreed.altNames || []),
        `小${mom.name.slice(0, 2)}`,
        `奶${chosenBreed.name.slice(0, 1)}`,
        `${pick(cutePrefixes)}${chosenBreed.name.slice(-1)}`,
      ];
      let name = basePool.find((n) => n && !usedNames.has(n));
      if (!name) {
        let idx = 1;
        while (usedNames.has(`小${mom.name.slice(0, 2)}${idx}`)) idx++;
        name = `小${mom.name.slice(0, 2)}${idx}`;
      }
      const gender = Math.random() < (chosenBreed.maleChance || 0.5) ? 'male' : 'female';
      return { chosenBreed, customPalette, inheritType, oddEyes, mbti, name, gender };
    }

    /** 🍼 母猫平安分娩：在温暖位置产下 1~2 只迷你小奶猫！ */
    _deliverKittens(mom) {
      if (!mom || !mom.pregnant) return [];
      const preg = mom.pregnant;
      mom.pregnant = null;
      mom.breedCooldown = (C.BREEDING && C.BREEDING.POSTPARTUM_COOLDOWN) || 150;

      const freeSlots = Math.max(0, this.getMaxCats() - this.cats.length);
      if (freeSlots <= 0) {
        this.toast(`⚠️ 猫窝已满员，${mom.name} 暂时把小奶猫寄养在猫咖育婴室啦（扩容后再领新娃吧）~`);
        return [];
      }
      const count = clamp(preg.litterSize || 1, 1, freeSlots);

      // 让猫妈回到地板舒适区方便带娃
      if ((mom.z || 0) > 1) {
        const floorPt = this._nearbyFloorPoint(mom.x, mom.y, mom.id);
        this._releaseSpot(mom);
        mom.x = floorPt.x;
        mom.y = floorPt.y;
        mom.z = 0;
      }
      mom.state = 'sit';
      mom.stateTimer = 8;

      const babies = [];
      for (let i = 0; i < count; i++) {
        const spec = this._buildInheritedKittenSpec(mom, preg);
        const bx = clamp(mom.x + (i === 0 ? -9 : 11), C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 8);
        const by = clamp(mom.y + 4, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
        const nowBd = new Date();
        const baby = this._createCatFromBreed(
          spec.chosenBreed,
          {
            isBaby: true,
            freeNamePending: true,
            origin: 'bred',
            inheritType: spec.inheritType || 'mixed',
            birthday: { month: nowBd.getMonth() + 1, day: Math.min(28, nowBd.getDate()) },
            ageStage: 'kitten',
            ageMonths: 1,
            gender: spec.gender,
            oddEyes: spec.oddEyes,
            customPalette: spec.customPalette,
            motherId: mom.id,
            fatherId: preg.partnerId || null,
            motherName: mom.name,
            fatherName: preg.partnerName || '',
            litterTrained: false,
            litterSkill: 0,
            huntSkill: 0,
            growthTimer: 0,
            hunger: 72,
            energy: 95,
            mood: 92,
            affection: 32,
          },
          null,
          spec.mbti,
          spec.name
        );
        baby.x = bx;
        baby.y = by;
        baby.z = 0;
        baby.state = 'follow_mom';
        baby.stateTimer = rand(8, 14);
        baby.pitch = Math.min(1.55, (baby.pitch || 1.1) * 1.28);
        this._setBubble(baby, 'heart', 4.5);
        this.cats.push(baby);
        babies.push(baby);
      }

      if (Audio.birthChime) Audio.birthChime();
      else Audio.boxOpen();
      this._spawnHearts(mom.x + 6, mom.y - 6, 8);
      this._spawnSparkles(mom.x + 6, mom.y - 4, 12);
      const namesStr = babies.map((b) => `${b.name}(${b.oddEyes ? '👁️异瞳·' : ''}${b.mbti})`).join('、');
      this.spawnFloatingText(mom.x + 6, mom.y - 16, `🎉 ${mom.name}生了${babies.length}只小奶猫!`, '#ff8fab');
      this.toast(`🍼 恭喜！${mom.name} 平安产下 ${babies.length} 只小奶猫：${namesStr}！快给新生小宝贝起个好听的名字吧~`);
      this.save();
      this._notifyUI();
      if (typeof this.onKittensBorn === 'function') {
        try { this.onKittensBorn(mom, babies); } catch (e) {}
      }
      return babies;
    }

    /** ✏️ V0.8.5 给家里生出来的新生小奶猫免费起名（出生弹窗 & 猫舍详情均可免费命名一次！） */
    renameBabyKitten(catId, rawName) {
      const cat = this.cats.find((c) => c.id === catId);
      if (!cat) return { ok: false, reason: '找不到这只小猫' };
      const cleaned = String(rawName || '').trim().slice(0, 8);
      if (!cleaned) return { ok: false, reason: '名字不能为空哦~' };
      if (this.cats.some((o) => o.id !== cat.id && o.name === cleaned)) {
        return { ok: false, reason: `猫窝里已经有叫「${cleaned}」的猫啦，换一个独一无二的名字吧！` };
      }
      const oldName = cat.name;
      cat.name = cleaned;
      cat.freeNamePending = false;
      if (Audio.vetHeal) Audio.vetHeal();
      else Audio.coin();
      this._spawnHearts(cat.x + 6, cat.y - (cat.z || 0) - 6, 4);
      this.spawnFloatingText(cat.x + 6, cat.y - (cat.z || 0) - 12, `✨ 小猫定名「${cleaned}」!`, '#ffd166');
      this.toast(`🍼 新生小猫已正式命名为「${cleaned}」（原乳名：${oldName}）！`);
      this.save();
      this._notifyUI();
      return { ok: true, name: cleaned };
    }

    /** 安全解除母子绑定关系（防止任何一方被中断/送医院时卡死！） */
    _releaseCareLink(cat) {
      if (!cat) return;
      if (cat.carryingKittenId) {
        const kid = this.cats.find((c) => c.id === cat.carryingKittenId);
        if (kid) {
          kid.carriedByMomId = null;
          kid.z = 0;
          kid.y = clamp(cat.y + 3, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
          kid.state = 'sit';
          kid.stateTimer = 4;
        }
        cat.carryingKittenId = null;
        cat.carryDest = null;
      }
      if (cat.carriedByMomId) {
        const mom = this.cats.find((c) => c.id === cat.carriedByMomId);
        if (mom && mom.carryingKittenId === cat.id) {
          mom.carryingKittenId = null;
          mom.carryDest = null;
          if (mom.state === 'carry_kitten') { mom.state = 'sit'; mom.stateTimer = 3; }
        }
        cat.carriedByMomId = null;
        cat.z = 0;
      }
      if (cat.carePartnerId) {
        const other = this.cats.find((c) => c.id === cat.carePartnerId);
        if (other && other.carePartnerId === cat.id) {
          other.carePartnerId = null;
          if (['nursing_mom', 'nurse', 'teach_litter', 'learn_litter', 'teach_hunt', 'learn_hunt'].includes(other.state)) {
            other.state = 'sit';
            other.stateTimer = 3.5;
          }
        }
        cat.carePartnerId = null;
      }
    }

    /** 找小奶猫的猫妈妈（还在家且未住院/未逃出） */
    _getAvailableMom(kitten) {
      if (!kitten || !kitten.motherId) return null;
      const mom = this.cats.find((c) => c.id === kitten.motherId);
      if (!mom || mom.state === 'at_vet' || mom.state === 'escaped' || mom.state === 'fight' || mom.state === 'standoff' || mom.state === 'grapple') return null;
      return mom;
    }

    /** 🍼 小奶猫找猫妈妈吃奶（妈妈温柔侧卧，小奶猫钻进妈妈怀里咕咚喝奶！） */
    _startNursing(kitten, mom) {
      if (!kitten || !mom || mom.sick || mom.state === 'at_vet' || mom.carryingKittenId) return false;
      this._releaseCareLink(kitten);
      this._releaseCareLink(mom);
      this._releaseSpot(kitten);
      this._releaseSpot(mom);
      const pt = this._pickClearFloorPoint(clamp(mom.x, 26, this.getWorldWidth() - 28), clamp(Math.max(mom.y, 124), 120, 172), 18, 12);
      mom.x = pt.x; mom.y = pt.y; mom.z = 0; mom.jump = null; mom.dir = 1;
      kitten.x = clamp(pt.x + 2, C.FLOOR_BOUNDS.minX + 2, C.FLOOR_BOUNDS.maxX - 6);
      kitten.y = clamp(pt.y + 3, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 4);
      kitten.z = 0; kitten.jump = null; kitten.dir = -1;

      const dur = rand(5.2, 7.0);
      mom.state = 'nursing_mom';
      mom.stateTimer = dur;
      mom.carePartnerId = kitten.id;
      kitten.state = 'nurse';
      kitten.stateTimer = dur;
      kitten.carePartnerId = mom.id;
      this._setBubble(kitten, 'milk', dur);
      this._setBubble(mom, 'heart', dur);
      if (Audio.kittenMeow) Audio.kittenMeow();
      else Audio.purr();
      this._spawnHearts(mom.x + 6, mom.y - 5, 3);
      this.spawnFloatingText(kitten.x + 4, kitten.y - 12, `🍼 ${kitten.name}找妈妈吃奶~`, '#fff3d6');
      return true;
    }

    /** 🐱 猫妈妈叼着小猫后颈带去妈妈想去的地方！（经典后颈锁定姿势！） */
    _startCarryKitten(mom, kitten, destPt = null) {
      if (!mom || !kitten || mom.sick || mom.carryingKittenId || kitten.carriedByMomId) return false;
      if (mom.state === 'at_vet' || kitten.state === 'at_vet' || mom.state === 'fight' || kitten.state === 'fight') return false;
      this._releaseCareLink(mom);
      this._releaseCareLink(kitten);
      this._releaseSpot(mom);
      this._releaseSpot(kitten);
      mom.z = 0; mom.jump = null; mom.pendingJump = null; mom.pendingWalkGoal = null; mom.pendingFloorGoal = null;
      kitten.z = 0; kitten.jump = null; kitten.pendingJump = null; kitten.pendingWalkGoal = null; kitten.pendingFloorGoal = null;

      // 让妈妈瞬间靠到小猫旁叼起后颈，然后运去妈妈想去的位置（如暖炉/地毯/纸箱/沙发旁/砂盆旁）
      mom.x = clamp(kitten.x - 4, C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 10);
      mom.y = clamp(kitten.y, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
      let dest = destPt;
      if (!dest) {
        const candidates = [];
        if (this.furniture.heater && this.heaterOn && C.SPOTS.heaterSpot1) candidates.push({ x: C.SPOTS.heaterSpot1.x, y: C.SPOTS.heaterSpot1.y, label: '暖炉边' });
        if (C.SPOTS.rugCenter) candidates.push({ x: C.SPOTS.rugCenter.x + rand(-10, 10), y: C.SPOTS.rugCenter.y + rand(-6, 6), label: '温暖地毯' });
        if (C.SPOTS.sofaLeft) candidates.push({ x: C.SPOTS.sofaLeft.x + 8, y: 120, label: '沙发旁' });
        if (this.furniture.cozyBed && C.SPOTS.bedLeft) candidates.push({ x: C.SPOTS.bedLeft.x + 8, y: 122, label: '大床边' });
        const picked = candidates.length > 0 ? pick(candidates) : { x: rand(34, this.getWorldWidth() - 34), y: rand(126, 168), label: '安全角落' };
        const clear = this._pickClearFloorPoint(picked.x, picked.y, 16, 12, mom.id);
        dest = { x: clear.x, y: clear.y, label: picked.label };
      }
      mom.carryingKittenId = kitten.id;
      mom.carryDest = dest;
      mom.state = 'carry_kitten';
      mom.targetX = dest.x;
      mom.targetY = dest.y;
      mom.stateTimer = Math.max(5.0, dist(mom.x, mom.y, dest.x, dest.y) / 14 + 3.5);
      kitten.carriedByMomId = mom.id;
      kitten.state = 'carried_by_mom';
      kitten.stateTimer = mom.stateTimer + 2;
      if (Audio.kittenMeow) Audio.kittenMeow();
      this._setBubble(mom, 'heart', 3.5);
      this.spawnFloatingText(mom.x + 6, mom.y - 14, `🐱 ${mom.name}叼着${kitten.name}后颈带娃!`, '#ffd166');
      return true;
    }

    /** 💩 未学会用砂盆的小奶猫在猫砂盆外面就地拉了迷你小便便！ */
    _babyPoopOutside(kitten) {
      kitten.bladder = 0;
      kitten.mood = clamp(kitten.mood + 6, 0, 100);
      const px = clamp(kitten.x + rand(-2, 6), C.FLOOR_BOUNDS.minX + 4, this.getWorldWidth() - 10);
      const py = clamp(kitten.y + 4, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 4);
      if (this.poops.length < this.getMaxPoops() + 3) {
        this.poops.push({
          id: `poop_baby_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          boxUid: 'outside',
          outside: true,
          x: px,
          y: py,
        });
      }
      kitten.state = 'sit';
      kitten.stateTimer = 3.5;
      this._setBubble(kitten, 'poop', 3.0);
      if (Audio.kittenMeow) Audio.kittenMeow();
      this.spawnFloatingText(kitten.x + 4, kitten.y - 12, `💩 哎呀！${kitten.name}拉在盆外啦!`, '#f4a261');
      this.toast(`💩 ${kitten.name} 还没学会用猫砂盆，拉在地板外面了！点「🧹 铲屎」清理，猫妈妈马上会教它哦~`);
      // 猫妈妈看到宝宝拉外面，立刻来教用猫砂盆！
      const mom = this._getAvailableMom(kitten);
      if (mom && !mom.sick && !mom.carryingKittenId && Math.random() < 0.72) {
        this._startTeachLitter(mom, kitten);
      }
      this.save();
      this._notifyUI();
    }

    /** 🪨 猫妈妈亲自演示教小奶猫哪里上厕所！（教满 2 次彻底学会独立用盆！） */
    _startTeachLitter(mom, kitten) {
      if (!mom || !kitten || mom.sick || mom.carryingKittenId || kitten.carriedByMomId) return false;
      this._releaseCareLink(mom);
      this._releaseCareLink(kitten);
      this._releaseSpot(mom);
      this._releaseSpot(kitten);
      const lt = (this.furnitureLayout && this.furnitureLayout.litterBox) || { x: 106, y: 174 };
      const tx = clamp(lt.x + 8, C.FLOOR_BOUNDS.minX + 8, this.getWorldWidth() - 16);
      const ty = clamp(lt.y + 3, C.FLOOR_BOUNDS.minY + 8, C.FLOOR_BOUNDS.maxY - 4);
      mom.x = tx; mom.y = ty; mom.z = 0; mom.jump = null; mom.dir = -1;
      kitten.x = clamp(tx - 16, C.FLOOR_BOUNDS.minX + 4, this.getWorldWidth() - 18);
      kitten.y = clamp(ty + 2, C.FLOOR_BOUNDS.minY + 6, C.FLOOR_BOUNDS.maxY - 4);
      kitten.z = 0; kitten.jump = null; kitten.dir = 1;

      const dur = 5.4;
      mom.state = 'teach_litter';
      mom.stateTimer = dur;
      mom.carePartnerId = kitten.id;
      kitten.state = 'learn_litter';
      kitten.stateTimer = dur;
      kitten.carePartnerId = mom.id;
      this._setBubble(mom, 'teach', dur);
      this._setBubble(kitten, 'teach', dur);
      Audio.purr();
      this.spawnFloatingText(mom.x + 4, mom.y - 15, `🪨 ${mom.name}教${kitten.name}用猫砂盆!`, '#72efdd');
      return true;
    }

    /** 🎯 猫妈妈亲自示范教小奶猫怎么伏击捕猎！（学满后获捕猎小能手加成！） */
    _startTeachHunt(mom, kitten) {
      if (!mom || !kitten || mom.sick || mom.carryingKittenId || kitten.carriedByMomId) return false;
      this._releaseCareLink(mom);
      this._releaseCareLink(kitten);
      this._releaseSpot(mom);
      this._releaseSpot(kitten);
      const pt = this._pickClearFloorPoint(clamp(mom.x, 34, this.getWorldWidth() - 36), clamp(Math.max(mom.y, 130), 124, 170), 20, 14);
      mom.x = pt.x - 6; mom.y = pt.y; mom.z = 0; mom.jump = null; mom.dir = 1;
      kitten.x = pt.x + 8; kitten.y = pt.y + 3; kitten.z = 0; kitten.jump = null; kitten.dir = 1;

      const dur = 5.6;
      mom.state = 'teach_hunt';
      mom.stateTimer = dur;
      mom.carePartnerId = kitten.id;
      kitten.state = 'learn_hunt';
      kitten.stateTimer = dur;
      kitten.carePartnerId = mom.id;
      this._setBubble(mom, 'teach', dur);
      this._setBubble(kitten, 'bolt', dur);
      Audio.meow(mom.pitch, 'happy');
      this.spawnFloatingText(mom.x + 6, mom.y - 14, `🎯 ${mom.name}教${kitten.name}伏击捕猎!`, '#ffd166');
      return true;
    }

    /** 🎬 导演测试：一键生小奶猫（或让已怀孕猫立刻分娩！） */
    triggerInstantBirthDemo() {
      if (this.cats.length >= this.getMaxCats()) {
        this.toast(`猫窝已满员（${this.cats.length}/${this.getMaxCats()}），先扩容再演示生小猫吧~`);
        return false;
      }
      const pregMom = this.cats.find((c) => c.pregnant);
      if (pregMom) {
        pregMom.pregnant.timer = 0.2;
        this.toast(`🍼 ${pregMom.name} 即将分娩，请看画布！`);
        return true;
      }
      let mom = this.cats.find((c) => c.gender === 'female' && !this.isHiddenCat(c) && !c.isBaby && !c.neutered && c.state !== 'at_vet');
      let dad = this.cats.find((c) => c.gender === 'male' && !this.isHiddenCat(c) && !c.isBaby && !c.neutered && c.state !== 'at_vet');
      if (!mom) {
        mom = this.cats.find((c) => !this.isHiddenCat(c) && !c.isBaby && c.state !== 'at_vet') || this.cats[0];
        if (mom) { mom.gender = 'female'; mom.neutered = false; mom.ageStage = 'adult'; }
      }
      if (!dad) {
        dad = this.cats.find((c) => c.id !== (mom && mom.id) && !this.isHiddenCat(c) && !c.isBaby && c.state !== 'at_vet') || mom;
      }
      if (!mom || !dad) return false;
      mom.breedCooldown = 0;
      mom.affection = Math.max(mom.affection || 0, 60);
      dad.affection = Math.max(dad.affection || 0, 60);
      this._impregnateFemale(mom, dad, true);
      if (mom.pregnant) mom.pregnant.timer = 1.5;
      this.save();
      this._notifyUI();
      return true;
    }

    /** 🎬 导演测试：演示猫妈叼后颈 / 哺乳 / 教砂盆 / 教捕猎 */
    triggerKittenDemo(kind = 'carry') {
      let baby = this.cats.find((c) => c.isBaby && c.state !== 'at_vet');
      if (!baby) {
        this.toast('家里还没有小奶猫呢，先点「🍼 一键生小猫」迎来小宝宝吧！');
        return false;
      }
      const mom = this._getAvailableMom(baby) || this.cats.find((c) => !c.isBaby && c.id !== baby.id && c.state !== 'at_vet');
      if (!mom) return false;
      if (!baby.motherId) { baby.motherId = mom.id; baby.motherName = mom.name; }
      if (kind === 'nurse') return this._startNursing(baby, mom);
      if (kind === 'litter') return this._startTeachLitter(mom, baby);
      if (kind === 'hunt') return this._startTeachHunt(mom, baby);
      if (kind === 'poop_outside') { baby.litterTrained = false; this._babyPoopOutside(baby); return true; }
      return this._startCarryKitten(mom, baby);
    }

    triggerHideCorner(where = 'auto') {
      const cat = this.cats.find((c) => c.state !== 'fight' && c.state !== 'jump' && c.state !== 'at_vet' && !(c.breedMeta && c.breedMeta.specialDora)) || this.cats[0];
      if (!cat) return;
      if (where === 'box') {
        this._goToSpot(cat, C.SPOTS.cardboardBox, 'hide_box', 12);
        this.toast(`📦 ${cat.name} 钻进快递纸箱啦！纸箱会左右晃动，点纸箱可赶它出来~`);
      } else {
        const spot = (this.furniture.cozyBed && !this._isSpotOccupied('underBed', cat.id))
          ? C.SPOTS.underBed
          : C.SPOTS.underSofa;
        cat.hidePeek = Math.random() < 0.55 ? 'head' : 'tail';
        this._goToSpot(cat, spot, 'hide_under', 12);
        this.toast(`👀 ${cat.name} 钻到${spot.name}躲起来了！点击露出的猫头/尾巴可赶它出来~`);
      }
    }

    triggerScratchFurniture() {
      const cat = this.cats.find((c) => c.state !== 'fight' && c.state !== 'jump' && c.state !== 'at_vet' && !(c.breedMeta && c.breedMeta.specialDora)) || this.cats[0];
      if (!cat) return;
      const cactusIds = this.furniture.cactusScratcher ? this._getSpotIdsByRole('cactus').filter((id) => C.SPOTS[id] && !this._isSpotOccupied(id, cat.id)) : [];
      if (cactusIds.length > 0 && Math.random() < 0.6) {
        cat.scratchTarget = 'cactus';
        this._goToSpot(cat, C.SPOTS[pick(cactusIds)], 'scratch_furn', 12);
        this.toast(`🌵 ${cat.name} 跑去仙人掌猫抓柱前开心磨爪啦（保护沙发不掉耐久！）`);
        return;
      }
      const target = Math.random() < 0.6 ? 'sofa' : 'tree';
      cat.scratchTarget = target;
      this._goToSpot(cat, target === 'sofa' ? C.SPOTS.scratchSofa : C.SPOTS.scratchTree, 'scratch_furn', 12);
      this.toast(`🐾 ${cat.name} 跑去${target === 'sofa' ? '沙发' : '猫爬架'}前站立磨爪了！`);
    }

    triggerMouseHideUnder() {
      if (!this.furniture.rcMouse) this.furniture.rcMouse = true;
      if (!this.rcMouse.active) this.toggleRcMouse(true);
      this.rcMouse.stuckUnder = this.furniture.cozyBed ? 'bed' : 'sofa';
      this.rcMouse.stuckTimer = 10;
      this.rcMouse.x = this.rcMouse.stuckUnder === 'bed' ? 74 : 30;
      this.rcMouse.y = 113;
      Audio.squeak();
      this.spawnFloatingText(this.rcMouse.x, 102, `🐭 老鼠钻进${this.rcMouse.stuckUnder === 'bed' ? '床底' : '沙发底'}!点它掏出`, '#ff5e7e');
      this.toast(`🐭 电动老鼠钻进${this.rcMouse.stuckUnder === 'bed' ? '床底' : '沙发底'}了！点缝隙里露出的天线/尾巴把它掏出来~`);
      this._notifyUI();
    }

    /** 演示半蹲摇尾蓄力高跳（支持演示成功起跳 & 体重/年龄触发的爪滑摔落！） */
    triggerCrouchJump(forceFail = false) {
      const cat = this.cats.find((c) => c.state !== 'fight' && c.state !== 'at_vet' && c.state !== 'stress') || this.cats[0];
      if (!cat) return;
      this._releaseSpot(cat);
      const targetSpot = C.SPOTS.treeTop;
      // 直接放到猫爬架下方起跳位，立刻开始经典的半蹲摇尾蓄力！
      cat.x = targetSpot.x - 16;
      cat.y = 114;
      cat.z = 0;
      cat.jump = null;
      cat.pendingJump = null;
      cat.pendingWalkGoal = null;
      cat.pendingFloorGoal = null;
      this._startJump(cat, targetSpot, 'loaf', 18, targetSpot.id, { forceFail, forceSuccess: !forceFail });
      this.selectedCatId = cat.id;
      this.inspectTimer = 6;
      this.toast(forceFail
        ? `🍊 看 ${cat.name}(${cat.weight}kg) 半蹲摇尾蓄力跳猫爬架——小心爪滑摔下来！`
        : `🦘 看 ${cat.name}(${cat.weight}kg) 半蹲压低前身、摇尾蓄力跃上高台！`);
      this._notifyUI();
    }

    triggerHeatwave() {
      this.weatherMode = 'hot';
      this._applyManualWeather('hot');
      this._reactCatsToHeat();
      this.save();
      this._notifyUI();
    }

    _alertCatsToMouse() {
      for (const c of this.cats) {
        if (c.state === 'fight' || c.state === 'standoff' || c.state === 'stress' || c.state === 'at_vet' || c.carriedByMomId || c.carryingKittenId || c.carePartnerId) continue;
        // 隐藏彩蛋：未来蓝胖子(机器猫) 极度怕老鼠，立刻吓得原地跳上床/高台！
        if (c.breedMeta && c.breedMeta.specialDora) {
          const safeList = this.furniture.cozyBed
            ? ['bedRight', 'bedLeft', 'sofaRight', 'treeTop', 'treeMid']
            : ['sofaRight', 'sofaLeft', 'treeTop', 'treeMid', 'windowSill'];
          const free = safeList.filter((id) => !this._isSpotOccupied(id, c.id));
          const targetSpot = C.SPOTS[free[0] || 'treeTop'];
          Audio.meow(c.pitch * 1.25, 'stress');
          this._setBubble(c, 'angry', 5);
          this.spawnFloatingText(c.x + 6, c.y - c.z - 12, '🐭 啊!! 老鼠!! 救命!!', '#ff5e7e');
          this._startJump(c, targetSpot, 'shiver', 22, targetSpot.id);
          continue;
        }
        // 经典加菲猫绝不抓老鼠，和电动老鼠和平共处！
        if (c.breedMeta && c.breedMeta.specialGarfield) {
          this.spawnFloatingText(c.x + 6, c.y - c.z - 12, '🍝 加菲: 老鼠? 懒得管~', '#ffd166');
          continue;
        }
        // 隐藏彩蛋：汤姆猫看到电动老鼠 100% 疯狂追击！
        if ((c.breedMeta && c.breedMeta.specialTom) || c.breedId === 'tabby' || c.breedId === 'bengal' || Math.random() < 0.65) {
          if (c.z > 0.5) {
            this._startJump(c, this._nearbyFloorPoint(c.x, c.y), 'chase_mouse', 10);
          } else {
            this._releaseSpot(c);
            c.state = 'chase_mouse';
            c.stateTimer = 14;
          }
          if (c.breedMeta && c.breedMeta.specialTom) {
            this.spawnFloatingText(c.x + 6, c.y - c.z - 12, '🐱 汤姆: 老鼠别跑!!', '#72efdd');
          }
        }
      }
    }

    knockShelfCup(cat) {
      if (this.shelfCup.fallen) return;
      this.shelfCup.fallen = true;
      this.shelfCup.x = 38;
      this.shelfCup.y = 122;
      this.cupKnockCooldown = rand(65, 110);
      Audio.cupDrop();
      this.shakeTime = 0.14;
      this.shakeMag = 1.4;
      this._spawnSparkles(38, 120, 6);
      this.spawnFloatingText(34, 52, `☕ ${cat.name}把水杯推下去了!`, '#ffe6a7');
      this.toast(`☕ ${cat.name} 直勾勾盯着你把架子上的水杯推下去了！点地上的水杯捡起来吧~`);
      this._notifyUI();
    }

    pickUpShelfCup() {
      if (!this.shelfCup.fallen) return false;
      this.shelfCup.fallen = false;
      this.coins += 4;
      Audio.coin();
      this._spawnSparkles(38, 118, 5);
      this.spawnFloatingText(38, 112, '☕ 捡回水杯 +4', '#72efdd');
      this.save();
      this._notifyUI();
      return true;
    }

    triggerPoseDemo(pose) {
      const cat = this.cats.find((c) => c.state !== 'fight' && c.state !== 'jump') || this.cats[0];
      if (!cat) return;
      if (pose === 'side_stretch') {
        cat.stretchAngle = Math.floor(Math.random() * 4);
        cat.state = 'side_stretch';
        cat.stateTimer = 4.2;
      } else if (pose === 'belly_up') {
        cat.state = 'belly_up';
        cat.stateTimer = 10;
      } else if (pose === 'hiss') {
        cat.state = 'hiss';
        cat.stateTimer = 4.0;
        Audio.hiss();
        this._setBubble(cat, 'angry', 3.5);
        this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '😾 哈——!! 别惹我!', '#ff5e7e');
      } else if (pose === 'scratch_ear') {
        cat.state = 'scratch_ear';
        cat.stateTimer = 4.5;
      } else if (pose === 'crab_walk') {
        if (cat.z > 0.5) {
          this._startJump(cat, this._nearbyFloorPoint(cat.x, cat.y), 'crab_walk', 10);
        } else {
          this._releaseSpot(cat);
          cat.state = 'crab_walk';
          cat.targetX = cat.x < 72 ? rand(85, 116) : rand(18, 48);
          cat.targetY = clamp(cat.y + rand(-10, 10), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
          cat.stateTimer = 3.6;
        }
        Audio.hiss();
        this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '🦀 螃蟹步横走警告!', '#ffb703');
      } else if (pose === 'sick_hairball') {
        cat.sick = 'hairball';
        cat.state = 'sick';
        cat.stateTimer = 999;
        Audio.sneeze();
        this._setBubble(cat, 'sick', 6);
        this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '🤢 吃毛球干呕! 快买化毛膏🌿', '#95d5b2');
        this.toast(`🤢 ${cat.name} 误食毛球得了毛球症！去商店买「🌿 草本化毛膏」治好它吧！`);
        this.save();
      } else if (pose === 'stand') {
        if (this.furniture.fishTank) {
          this._sendCatToFishTank(cat);
          this.toast(`${cat.name} 跑去发光鱼缸前半身站立看金鱼啦！`);
          return;
        }
        cat.state = 'stand';
        cat.stateTimer = 7.5;
      } else {
        cat.state = pose;
        cat.stateTimer = pose === 'stretch' ? 3.5 : 7.5;
      }
      if (pose === 'knead') Audio.purr();
      this.selectedCatId = cat.id;
      this.inspectTimer = 4.5;
      this._notifyUI();
      if (pose !== 'sick_hairball') {
        this.toast(`已让 ${cat.name} 表演：${C.STATE_LABELS[pose] || pose}`);
      }
    }

    /** ⚡ 统计全屋所有喂食碗/自动喂食器/普通水碗/自动饮水机/猫砂盆需要补充的清单与总价，供「喂食弹窗一键买并加满」使用！ */
    getRefillAllSummary() {
      const hasBowl = this.getFurnitureCount('foodBowl') > 0;
      const hasAutoFeeder = this.getFurnitureCount('autoFeeder') > 0;
      const hasWaterBowl = this.getFurnitureCount('waterBowl') > 0;
      const hasWaterFountain = this.getFurnitureCount('waterFountain') > 0;
      const afMax = this.getAutoFeederMax();
      const wfMax = this.getWaterFountainMax();

      const needFoodBowl = (hasBowl || !hasAutoFeeder) && this.food < C.FOOD_MAX - 5;
      const needAutoFeeder = hasAutoFeeder && (this.autoFeederFood || 0) < afMax - 10;
      const needWaterBowl = (hasWaterBowl || !hasWaterFountain) && this.water < C.WATER_MAX - 5;
      const needWaterFountain = hasWaterFountain && (this.waterFountainWater || 0) < wfMax - 10;

      this.syncLitterLevels && this.syncLitterLevels();
      const litVals = Object.values(this.litterLevels || { base: this.litter || 0 });
      const minLitter = litVals.length > 0 ? Math.min(...litVals) : (this.litter || 0);
      const needLitter = minLitter < 95 || (this.litter || 0) < 95;
      const useLitterBag = needLitter && ((this.inventory && this.inventory.litterBags) || 0) > 0;

      let totalCost = 0;
      const labels = [];
      if (needFoodBowl) { totalCost += C.FOOD_REFILL_COST; labels.push('猫粮碗'); }
      if (needAutoFeeder) { totalCost += (C.AUTO_FEEDER_REFILL_COST || 20); labels.push('自动喂食器'); }
      if (needWaterBowl) { totalCost += C.WATER_REFILL_COST; labels.push('普通水碗'); }
      if (needWaterFountain) { totalCost += (C.WATER_FOUNTAIN_REFILL_COST || 12); labels.push('自动饮水机'); }
      if (needLitter) {
        if (!useLitterBag) totalCost += (C.LITTER_BAG_PRICE || 24);
        labels.push(useLitterBag ? '猫砂(用背包1袋)' : '猫砂盆/智能猫砂机');
      }
      return {
        needFoodBowl, needAutoFeeder, needWaterBowl, needWaterFountain, needLitter, useLitterBag,
        totalCost, labels, anyNeed: labels.length > 0, minLitter: Math.round(minLitter),
      };
    }

    /** ⚡ 一键购买并加满全屋所有猫粮碗、自动喂食器、普通水碗、自动饮水机与猫砂盆/智能猫砂机！ */
    refillAllSupplies() {
      const s = this.getRefillAllSummary();
      if (!s.anyNeed) {
        this.toast('✨ 全屋粮碗、自动喂食器、水碗、饮水机和猫砂盆都满满当当的，不需要补货啦~');
        return false;
      }
      if (this.coins < s.totalCost) {
        this.toast(`猫币不足（一键补满 ${s.labels.join('、')} 共需 💰${s.totalCost}）`);
        return false;
      }
      this.coins -= s.totalCost;
      if (s.needFoodBowl) this.food = C.FOOD_MAX;
      if (s.needAutoFeeder) {
        this.autoFeederFood = this.getAutoFeederMax();
        this.autoFeederEmptyNotified = false;
      }
      if (s.needWaterBowl) this.water = C.WATER_MAX;
      if (s.needWaterFountain) this.waterFountainWater = this.getWaterFountainMax();
      if (s.needLitter) {
        if (s.useLitterBag) this.inventory.litterBags = Math.max(0, (this.inventory.litterBags || 1) - 1);
        this.litter = C.LITTER_MAX;
        this.syncLitterLevels && this.syncLitterLevels();
        for (const k of Object.keys(this.litterLevels || {})) {
          this.litterLevels[k] = C.LITTER_MAX;
        }
      }
      Audio.kibble();
      if (s.needWaterBowl || s.needWaterFountain) Audio.water();
      Platform.vibrateShort();
      this._spawnSparkles(this.cameraX + 72, 132, 14);
      this.spawnFloatingText(this.cameraX + 72, 118, `⚡ 一键补满全屋余量! (-💰${s.totalCost})`, '#72efdd');
      this.toast(`⚡ 一键补货完成！已加满：${s.labels.join('、')}${s.totalCost > 0 ? `（共花费 💰${s.totalCost}）` : '（已使用背包囤货）'}！`);
      for (const cat of this.cats) {
        if (cat.state === 'beg' || (cat.hunger < 60 && cat.state !== 'fight' && cat.state !== 'jump' && cat.state !== 'stress' && cat.state !== 'at_vet' && cat.state !== 'escaped')) {
          this._sendCatToEat(cat);
        }
      }
      this.save();
      this._notifyUI();
      return true;
    }

    /** ✂️ 使用永久日用工具「宠物安全指甲剪」：给全屋猫修剪尖爪，10 分钟内抓挠沙发/猫爬架/普通纱窗损耗降低 75%！ */
    trimAllCatClaws() {
      if (!this.furniture.nailClipper) {
        this.toast('还没有指甲剪，去商店「🧴 日用」买一把宠物安全指甲剪吧！');
        return false;
      }
      this.clawTrimTimer = 600;
      Audio.click();
      for (const c of this.cats) {
        if (c.state === 'at_vet' || c.state === 'escaped') continue;
        c.clawLength = 0;
        if (c.bubble === 'need_trim') { c.bubble = null; c.bubbleTimer = 0; }
        c.affection = clamp(c.affection + 2, 0, 100);
        this._spawnSparkles(c.x + 6, c.y - c.z - 4, 4);
      }
      this.spawnFloatingText(this.cameraX + 72, 118, '✂️ 尖爪已修剪! 护家具 10 分钟!', '#72efdd');
      this.toast('✂️ 已帮全屋猫猫安全修剪指甲！接下来 10 分钟内抓挠沙发、猫爬架和普通纱窗损耗大幅降低 75%！');
      this.save();
      this._notifyUI();
      return true;
    }

    getWaterMax() {
      return C.WATER_MAX || 100;
    }

    getWaterFountainMax() {
      return C.WATER_FOUNTAIN_MAX || 400;
    }

    hasAnyWater() {
      const hasBowl = this.getFurnitureCount('waterBowl') > 0;
      const hasFountain = this.getFurnitureCount('waterFountain') > 0;
      if (hasBowl && this.water > 0) return true;
      if (hasFountain && (this.waterFountainWater || 0) > 0) return true;
      if (!hasBowl && !hasFountain && this.water > 0) return true;
      return false;
    }

    getAutoFeederMax() {
      return C.AUTO_FEEDER_MAX || 400;
    }

    hasAnyFood() {
      const hasBowl = this.getFurnitureCount('foodBowl') > 0;
      const hasAuto = this.getFurnitureCount('autoFeeder') > 0;
      if (hasBowl && this.food > 0) return true;
      if (hasAuto && (this.autoFeederFood || 0) > 0) return true;
      if (!hasBowl && !hasAuto && this.food > 0) return true;
      return false;
    }

    refillFood() {
      if (this.getFurnitureCount('foodBowl') <= 0 && this.getFurnitureCount('autoFeeder') > 0) {
        return this.refillAutoFeeder();
      }
      const needFood = this.food < C.FOOD_MAX - 5;
      const needWater = !this.furniture.waterFountain && this.water < C.WATER_MAX - 8;
      if (!needFood && !needWater) {
        this.toast('猫粮碗已经满满的，不用添啦~');
        return false;
      }
      if (!needFood && needWater) {
        return this.refillWater();
      }
      if (this.coins < C.FOOD_REFILL_COST) {
        this.toast(`猫币不够（需要 ${C.FOOD_REFILL_COST}），快去打工赚点猫粮钱！`);
        return false;
      }
      this.coins -= C.FOOD_REFILL_COST;
      this.food = C.FOOD_MAX;
      if (needWater) this.water = C.WATER_MAX;
      Audio.kibble();
      Platform.vibrateShort();

      const foodSpot = C.SPOTS.foodBowl || { x: 112, y: 128 };
      for (let i = 0; i < 10; i++) {
        this.particles.push({
          type: 'kibble',
          x: foodSpot.x + 6 + rand(0, 10),
          y: foodSpot.y - rand(4, 12),
          vx: rand(-10, 10),
          vy: rand(-20, -6),
          life: rand(0.35, 0.6),
          color: i % 2 === 0 ? '#8d5524' : '#b0723b',
        });
      }
      this.spawnFloatingText(foodSpot.x + 8, foodSpot.y - 4, needWater ? '香粮+净水加满!' : '满碗香粮!', '#ffe6a7');

      for (const cat of this.cats) {
        if (cat.state === 'beg' || (cat.hunger < 60 && cat.state !== 'fight' && cat.state !== 'jump' && cat.state !== 'stress' && cat.state !== 'at_vet' && cat.state !== 'escaped')) {
          this._sendCatToEat(cat);
        }
      }
      this.save();
      this._notifyUI();
      return true;
    }

    /** 🤖 给大容量智能自动喂食器补满 400g 超大粮仓（普通猫碗容量的 4 倍！） */
    refillAutoFeeder() {
      if (this.getFurnitureCount('autoFeeder') <= 0) {
        this.toast('家里还没有摆放智能自动喂食器哦~');
        return false;
      }
      const afMax = this.getAutoFeederMax();
      if ((this.autoFeederFood || 0) >= afMax - 10) {
        this.toast(`🤖 自动喂食器粮仓还满满的（${Math.round(this.autoFeederFood)}/${afMax}g）~`);
        return false;
      }
      const cost = C.AUTO_FEEDER_REFILL_COST || 20;
      if (this.coins < cost) {
        this.toast(`猫币不够（加满 400g 自动喂食器需要 💰${cost}）`);
        return false;
      }
      this.coins -= cost;
      this.autoFeederFood = afMax;
      this.autoFeederEmptyNotified = false;
      Audio.kibble();
      Platform.vibrateShort();

      const afItem = this.getAllFurnitureItems().find((f) => f.kind === 'autoFeeder');
      const afPos = afItem || (this.furnitureLayout && this.furnitureLayout.autoFeeder) || { x: 92, y: 118 };
      for (let i = 0; i < 12; i++) {
        this.particles.push({
          type: 'kibble',
          x: afPos.x + 3 + rand(0, 8),
          y: afPos.y - rand(2, 10),
          vx: rand(-10, 10),
          vy: rand(-20, -6),
          life: rand(0.35, 0.65),
          color: i % 2 === 0 ? '#8d5524' : '#b0723b',
        });
      }
      this.spawnFloatingText(afPos.x + 7, afPos.y - 6, `🤖 粮仓加满 ${afMax}g!`, '#72efdd');
      this.toast(`🤖 已将智能自动喂食器加满至 ${afMax}g 超大容量（最多 2 只猫一左一右同时吃）！`);

      for (const cat of this.cats) {
        if (cat.state === 'beg' || (cat.hunger < 60 && cat.state !== 'fight' && cat.state !== 'jump' && cat.state !== 'stress' && cat.state !== 'at_vet' && cat.state !== 'escaped')) {
          this._sendCatToEat(cat);
        }
      }
      this.save();
      this._notifyUI();
      return true;
    }

    refillWater() {
      if (this.getFurnitureCount('waterBowl') <= 0 && this.getFurnitureCount('waterFountain') > 0) {
        return this.refillWaterFountain();
      }
      const wMax = C.WATER_MAX || 100;
      const cost = C.WATER_REFILL_COST;
      if (this.water >= wMax - 5) {
        this.toast('💧 普通猫水碗里水还满满的~');
        return false;
      }
      if (this.coins < cost) {
        this.toast(`猫币不够（换水需要 💰${cost}）`);
        return false;
      }
      this.coins -= cost;
      this.water = wMax;
      Audio.water();
      Platform.vibrateShort();
      const waterSpot = C.SPOTS.waterBowl || { x: 116, y: 150 };
      this._spawnSparkles(waterSpot.x + 6, waterSpot.y, 7);
      this.spawnFloatingText(waterSpot.x + 6, waterSpot.y - 6, '💧 清凉净水满碗!', '#72efdd');
      this.save();
      this._notifyUI();
      return true;
    }

    /** ⛲ 给独立大容量自动流动饮水机加满 400ml 超大水箱（普通水碗的 4 倍！） */
    refillWaterFountain() {
      if (this.getFurnitureCount('waterFountain') <= 0) {
        this.toast('家里还没有摆放自动流动饮水机哦~');
        return false;
      }
      const wfMax = this.getWaterFountainMax();
      const cost = C.WATER_FOUNTAIN_REFILL_COST || 12;
      if ((this.waterFountainWater || 0) >= wfMax - 10) {
        this.toast(`⛲ 自动饮水机水箱还满满的（${Math.round(this.waterFountainWater)}/${wfMax}ml）~`);
        return false;
      }
      if (this.coins < cost) {
        this.toast(`猫币不够（加满 400ml 自动饮水机需要 💰${cost}）`);
        return false;
      }
      this.coins -= cost;
      this.waterFountainWater = wfMax;
      Audio.water();
      Platform.vibrateShort();
      const wfItem = this.getAllFurnitureItems().find((f) => f.kind === 'waterFountain');
      const wfPos = wfItem || (this.furnitureLayout && this.furnitureLayout.waterFountain) || { x: 92, y: 150 };
      this._spawnSparkles(wfPos.x + 8, wfPos.y, 10);
      this.spawnFloatingText(wfPos.x + 8, wfPos.y - 8, `⛲ 饮水机加满 ${wfMax}ml!`, '#72efdd');
      this.toast(`⛲ 已将自动流动饮水机加满至 ${wfMax}ml 超大水箱！`);
      this.save();
      this._notifyUI();
      return true;
    }

    /** ✨ 帮全屋猫猫梳毛（不再一键清扫地板脏污和毛团！地板浮毛和脏污请点单个毛团或用 🧼 洗脱一体机 / 🤖 扫地机器人清理！） */
    brushAndSweepFur(specificFurId = null) {
      const mult = this.furniture.petBrush ? 2 : 1;
      const cMult = this.getCoinMult();
      if (specificFurId) {
        const idx = this.furballs.findIndex((f) => f.id === specificFurId);
        if (idx >= 0) {
          const f = this.furballs[idx];
          this.furballs.splice(idx, 1);
          const reward = C.FUR_SWEEP_REWARD * mult * cMult;
          this.coins += reward;
          Audio.brush();
          this._spawnSparkles(f.x + 2, f.y, 6);
          const who = f.catName ? `清${f.catName}的毛` : '清毛团';
          this.spawnFloatingText(f.x + 2, f.y - 6, `${who} +${reward}`, '#ffe6a7');
          this.save();
          this._notifyUI();
          return true;
        }
      }

      const reward = C.BRUSH_REWARD * mult * cMult;
      this.coins += reward;
      // 勤梳毛能有效延缓下次掉毛！
      this.shedTimer = Math.min(180, (Number.isFinite(this.shedTimer) ? this.shedTimer : 75) + 28);
      Audio.brush();
      Audio.purr();
      Platform.vibrateShort();

      for (const c of this.cats) {
        if (c.state === 'stress' || c.state === 'at_vet' || c.state === 'escaped') continue;
        c.mood = clamp(c.mood + 12, 0, 100);
        c.affection = clamp(c.affection + 3 * mult, 0, 100);
        c.squash = 0.22;
        this._spawnHearts(c.x + 6, c.y - c.z - 5, 2);
      }
      const msg = cMult > 1 ? `✨ 舒服梳毛 2× +${reward}` : `✨ 舒服梳毛 +${reward}`;
      this.spawnFloatingText(this.cameraX + 72, 124, msg, '#ffe6a7');
      const floorDirtyCount = (this.furballs ? this.furballs.length : 0) + (this.floorStains ? this.floorStains.length : 0);
      this.toast(floorDirtyCount > 0
        ? `✨ 已帮全屋猫猫舒服梳毛（延缓掉毛）！地上还有 ${floorDirtyCount} 处浮毛/脏污，可用 🧼 洗脱一体机 或 🤖 扫地机器人清理~`
        : '✨ 已帮全屋猫猫舒服地梳了一遍毛，毛发亮晶晶~');
      this.save();
      this._notifyUI();
      return true;
    }

    /** 🐾 生成地板脏污（小泥爪印 / 水渍 / 家具底积灰，可藏在沙发底、床底、桌底！） */
    spawnFloorStain(forceUnder = false) {
      if (!Array.isArray(this.floorStains)) this.floorStains = [];
      if (this.floorStains.length >= (C.MAX_FLOOR_STAINS || 5)) return null;
      const worldW = this.getWorldWidth();
      const underFurns = this.getAllFurnitureItems().filter((f) => f.kind === 'sofa' || f.kind === 'cozyBed' || f.kind === 'table');
      let x = rand(20, worldW - 22);
      let y = rand(116, 180);
      let underFurn = null;
      if ((forceUnder || Math.random() < 0.48) && underFurns.length > 0) {
        const host = pick(underFurns);
        x = clamp(host.x + rand(6, Math.max(10, host.w - 8)), 14, worldW - 14);
        y = host.kind === 'table' ? clamp(host.y + host.h - 2, 114, 178) : clamp(host.y + host.h - 3, 108, 116);
        underFurn = host.kind;
      }
      const stain = {
        id: `st_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        x: Math.round(x),
        y: Math.round(y),
        kind: underFurn ? 'dust' : pick(['paw', 'spill', 'dust']),
        underFurn,
      };
      this.floorStains.push(stain);
      this._notifyUI();
      return stain;
    }

    /** 🧼 / 🤖 在指定坐标执行洗地清洁（可探入家具底部清理毛团 + 脏污！） */
    cleanAtPoint(pxX, pxY, source = 'mop') {
      const radius = source === 'mop' ? 16 : 14;
      const cMult = this.getCoinMult();
      const brushMult = this.furniture.petBrush ? 2 : 1;
      let cleanedCount = 0;
      let totalReward = 0;
      let underHit = false;

      if (Array.isArray(this.furballs)) {
        for (let i = this.furballs.length - 1; i >= 0; i--) {
          const f = this.furballs[i];
          if (dist(pxX, pxY, f.x + 2, f.y + 1) <= radius) {
            this.furballs.splice(i, 1);
            const r = C.FUR_SWEEP_REWARD * brushMult * cMult;
            totalReward += r;
            cleanedCount += 1;
            this._spawnSparkles(f.x + 2, f.y, 5);
          }
        }
      }
      if (Array.isArray(this.floorStains)) {
        for (let i = this.floorStains.length - 1; i >= 0; i--) {
          const s = this.floorStains[i];
          if (dist(pxX, pxY, s.x + 2, s.y + 1) <= radius) {
            if (s.underFurn) underHit = true;
            this.floorStains.splice(i, 1);
            const r = (C.STAIN_CLEAN_REWARD || 5) * cMult;
            totalReward += r;
            cleanedCount += 1;
            this._spawnSparkles(s.x + 2, s.y, 6);
          }
        }
      }

      if (Array.isArray(this.rainPuddles)) {
        for (let i = this.rainPuddles.length - 1; i >= 0; i--) {
          const rp = this.rainPuddles[i];
          if (dist(pxX, pxY, rp.x, rp.y) <= radius + (rp.r || 5)) {
            this.rainPuddles.splice(i, 1);
            cleanedCount += 1;
            this._spawnSparkles(rp.x, rp.y, 5);
          }
        }
      }

      if (cleanedCount > 0) {
        this.coins += totalReward;
        if (source === 'mop') {
          if (Audio.water) Audio.water();
          else Audio.brush();
          Platform.vibrateShort();
        } else if (Audio.brush) {
          Audio.brush();
        }
        const tag = source === 'robot'
          ? (underHit ? `🤖 钻底吸净 +${totalReward}` : `🤖 自动清洁 +${totalReward}`)
          : source === 'roller'
            ? `🧲 滚球粘净 +${totalReward}`
            : (underHit ? `🧼 探底洗净 +${totalReward}` : `🧼 洗脱干净 +${totalReward}`);
        this.spawnFloatingText(pxX, Math.max(24, pxY - 10), tag, '#72efdd');
        this.save();
        this._notifyUI();
        return cleanedCount;
      }
      return 0;
    }

    /** 🧼 切换无线洗脱一体机手持拖地模式（拖拽机身即可擦净全屋脏污与浮毛，还能探进沙发/大床/桌子底下！） */
    toggleMopMode(forceVal = null) {
      if (!this.furniture.wetDryVac && forceVal !== false) {
        this.toast('还没有洗脱一体机哦，去商店「🧴 日用」买一台无线洗脱一体机吧！');
        return false;
      }
      const next = forceVal !== null ? Boolean(forceVal) : !this.mopMode;
      this.mopMode = next;
      if (next) {
        this.wandMode = false;
        this.wandPos.active = false;
        this.mopPos.x = clamp(this.cameraX + 72, 14, this.getWorldWidth() - 14);
        this.mopPos.y = 148;
        this.mopPos.active = false;
        Audio.click();
        this.toast('🧼 洗脱一体机已就绪！按住并在地板/沙发底/床底拖动洗拖刷，即可吸净浮毛和脏污~');
      } else {
        this.mopPos.active = false;
        Audio.click();
      }
      this._notifyUI();
      return this.mopMode;
    }

    updateMopPos(pxX, pxY, isActive) {
      const worldW = this.getWorldWidth();
      this.mopPos.x = clamp(pxX, 10, worldW - 10);
      // 允许洗脱刷头一直探进 y = 104 的沙发底/床底深处清理！
      this.mopPos.y = clamp(pxY, 104, C.HEIGHT - 6);
      this.mopPos.active = Boolean(isActive);
      if (isActive && this.mopMode) {
        this.cleanAtPoint(this.mopPos.x, this.mopPos.y, 'mop');
        if ((this.mopSparkleCd || 0) <= 0) {
          this.mopSparkleCd = 0.14;
          this.particles.push({
            type: 'sparkle',
            x: this.mopPos.x + rand(-5, 5),
            y: this.mopPos.y + rand(-2, 2),
            vx: rand(-8, 8),
            vy: rand(-12, -4),
            life: 0.35,
            color: Math.random() < 0.5 ? '#90e0ef' : '#ffffff',
          });
        }
      }
    }

    /** 🤖 开启 / 暂停智能扫地机器人（全屋自动巡航清洁 + 吸引猫猫站上去当车夫！） */
    /** 🔌 手动点击将卡住的扫地机器人抱回其专属一对一充电座！ */
    manualReturnRobotVac(robotId = null) {
      const list = this.robotVacs && this.robotVacs.length > 0 ? this.robotVacs : [this.robotVac];
      const v = robotId ? list.find((r) => r.id === robotId) : (list.find((r) => r.mode === 'stuck') || list[0]);
      if (!v) return false;
      const dock = this.getDockForRobot(v);
      if (!dock) {
        this.toast('🔌 找不到这台扫地机对应的充电座！请先去「🛠️ 装修」把充电座摆到空旷地面上~');
        return false;
      }
      this._dismountRobotVacRider(true, v);
      v.dockX = dock.x + 8;
      v.dockY = dock.y + 10;
      v.x = v.dockX;
      v.y = v.dockY + 2;
      v.dir = 1;
      v.returnTimer = 0;
      v._path = null;
      v.mode = (v.battery || 0) < 99 ? 'charging' : 'docked';
      Audio.furnPlace ? Audio.furnPlace() : Audio.click();
      this._spawnSparkles(v.x, v.y - 2, 8);
      this.spawnFloatingText(v.x + 6, v.y - 12, '🔌 已手动放回充电座!', '#72efdd');
      this.toast(`🔌 已手动把扫地机器人放回专属充电座，正在安心充电（当前 ${Math.round(v.battery || 0)}%）~`);
      this.save();
      this._notifyUI();
      return true;
    }

    /** 🔌 V0.8.5 点击扫地机靠墙充电基座：一键召回对应扫地机器人返航充电！ */
    recallRobotVacByDock(dockId) {
      if (!this.furniture.robotVac) return false;
      const list = this.robotVacs && this.robotVacs.length > 0 ? this.robotVacs : [this.robotVac];
      const dock = this.getAllFurnitureItems().find((f) => f.kind === 'robotDock' && f.id === dockId);
      if (!dock) return false;
      let v = list.find((r) => r && r.dockUid === dockId);
      if (!v) v = list.find((r) => r && this.getDockForRobot(r) && this.getDockForRobot(r).id === dockId);
      if (!v) {
        this.toast('🔌 这台充电座暂未绑定扫地机器人~');
        return false;
      }
      const bat = Math.round(Number.isFinite(v.battery) ? v.battery : 100);
      if (v.mode === 'stuck') {
        return this.manualReturnRobotVac(v.id);
      }
      Audio.click();
      if (v.mode === 'charging' || v.mode === 'docked') {
        this._spawnSparkles(dock.x + 8, dock.y + 4, 5);
        this.spawnFloatingText(dock.x + 8, dock.y - 8, v.mode === 'charging' ? `🔋 充电中 (${bat}%)` : `✅ 已满电待机 (${bat}%)`, '#72efdd');
        this.toast(`🔌 扫地机器人已在基座${v.mode === 'charging' ? '安心充电' : '满电待机'}（电量 ${bat}%），点击机器人本体可派它出发扫地~`);
        return true;
      }
      if (v.mode === 'returning') {
        v._path = null;
        v._pathCd = 0;
        this.spawnFloatingText(dock.x + 8, dock.y - 8, '📡 扫地机正绕路回充中~', '#ffd166');
        this.toast(`🔌 扫地机器人正在智能绕路返回基座充电（当前电量 ${bat}%）~`);
        return true;
      }
      this._dismountRobotVacRider(false, v);
      v.active = true;
      v.mode = 'returning';
      v.returnTimer = 0;
      v._path = null;
      v._pathCd = 0;
      this._spawnSparkles(dock.x + 8, dock.y + 4, 6);
      this.spawnFloatingText(dock.x + 8, dock.y - 10, '📡 已召回扫地机回座充电!', '#72efdd');
      this.spawnFloatingText(v.x, v.y - 12, '🔌 收到召回! 智能绕路回充中~', '#ffd166');
      this.toast(`🔌 已通过充电基座召回扫地机器人回座充电（当前电量 ${bat}%）！`);
      this.save();
      this._notifyUI();
      return true;
    }

    toggleRobotVac(forceVal = null, robotId = null) {
      if (!this.furniture.robotVac && forceVal !== false) {
        this.toast('还没有智能扫地机器人哦，去商店「🎒 道具」买一台吧（含专属充电座）！');
        return false;
      }
      const list = this.robotVacs && this.robotVacs.length > 0 ? this.robotVacs : [this.robotVac];
      const v = robotId ? list.find((r) => r.id === robotId) : list[0];
      if (!v) return false;
      const dock = this.getDockForRobot(v);
      if (!dock) {
        this.toast('🔌 请先点左侧「🛠️ 装修」把配套的「扫地机充电座」摆放在空旷地面上，才能启动机器人哦！');
        return false;
      }
      v.dockX = dock.x + 8;
      v.dockY = dock.y + 8;
      if (v.mode === 'stuck') {
        return this.manualReturnRobotVac(v.id);
      }
      const bat = Math.round(Number.isFinite(v.battery) ? v.battery : 100);
      const isWorking = v.mode === 'cleaning';
      const wantClean = forceVal !== null ? Boolean(forceVal) : !isWorking;
      Audio.click();
      if (wantClean) {
        if (bat < 25) {
          this.spawnFloatingText(v.x, v.y - 10, `🔋 电量不足 ${bat}% 充电中`, '#ffd166');
          this.toast(`🔋 扫地机器人当前电量仅 ${bat}%，在充电座充到 25% 以上再出发吧~`);
          return false;
        }
        v.active = true;
        v.mode = 'cleaning';
        v.idleCleanTimer = 0;
        v.returnTimer = 0;
        v.rideCheckCd = 1.5;
        v.retargetCd = 0;
        this._spawnSparkles(v.x, v.y, 8);
        this.spawnFloatingText(v.x, v.y - 10, `🤖 扫地机出发 (${bat}%)!`, '#72efdd');
        this.toast(`🤖 智能扫地机器人已出发清扫（当前电量 ${bat}%）！扫净或低电时会自动回充~`);
      } else {
        this._dismountRobotVacRider(true, v);
        v.active = true;
        v.returnTimer = 0;
        v.mode = (dist(v.x, v.y, v.dockX, v.dockY + 2) <= 6) ? (bat < 100 ? 'charging' : 'docked') : 'returning';
        this.spawnFloatingText(v.x, v.y - 10, '🔋 扫地机返回充电座', '#ffd166');
        this.toast(`🔋 已召回扫地机器人回充电底座休眠充电（当前电量 ${bat}%）~`);
      }
      this.save();
      this._notifyUI();
      return wantClean;
    }

    /** 📸 识别当前镜头可见画面中的猫咪与最萌瞬间，自动生成拍立得相片标题与出镜名单！ */
    describeCurrentPhotoMoment() {
      const camX = this.cameraX || 0;
      const visCats = this.cats.filter(
        (c) => c.state !== 'at_vet' && c.state !== 'escaped' && c.x >= camX - 10 && c.x <= camX + C.WIDTH + 10
      );
      const names = visCats.map((c) => c.name);
      const priorityMatchers = [
        { test: (c) => c.state === 'carry_kitten' || c.state === 'carried_by_mom', label: (c) => `🐱 ${c.name}的叼后颈带娃名场面` },
        { test: (c) => c.state === 'nurse' || c.state === 'nursing_mom', label: (c) => `🍼 ${c.name}的温馨哺乳时光` },
        { test: (c) => c.state === 'teach_litter' || c.state === 'learn_litter', label: (c) => `🪨 ${c.name}的猫砂盆教学课` },
        { test: (c) => c.state === 'teach_hunt' || c.state === 'learn_hunt', label: (c) => `🎯 ${c.name}的捕猎特训瞬间` },
        { test: (c) => c.state === 'ride_vac', label: (c) => `🤖 ${c.name}骑扫地机器人兜风!` },
        { test: (c) => (c.coneTimer || 0) > 0, label: (c) => `✂️ ${c.name}的绝育伊丽莎白圈萌照` },
        { test: (c) => c.state === 'play_piano', label: (c) => `🎹 音乐家${c.name}的钢琴独奏` },
        { test: (c) => c.state === 'belly_up', label: (c) => `☁️ ${c.name}翻肚皮求摸摸` },
        { test: (c) => c.state === 'cuddle' || c.state === 'mutual_groom', label: (c) => `💕 ${c.name}的暖心贴贴时刻` },
        { test: (c) => c.state === 'fight' || c.state === 'standoff' || c.state === 'grapple', label: (c) => `🥊 ${c.name}的“老吴”决斗抓拍` },
        { test: (c) => c.state === 'window_breeze', label: (c) => `🌬️ ${c.name}窗台眯眼吹微风` },
        { test: (c) => c.state === 'warm_heater', label: (c) => `🔥 ${c.name}围着小太阳烤暖炉` },
        { test: (c) => c.state === 'peek_behind', label: (c) => `👀 ${c.name}暗中探头偷看` },
        { test: (c) => c.isBaby, label: (c) => `🍼 迷你小奶猫${c.name}的日常` },
        { test: (c) => c.pregnant, label: (c) => `🤰 准妈妈${c.name}的幸福孕照` },
        { test: (c) => c.state === 'sleep', label: (c) => `💤 ${c.name}香甜打盹 Zzz` },
      ];
      let title = names.length > 1 ? `📸 ${names.slice(0, 3).join('、')}的猫窝合影` : (names.length === 1 ? `📸 ${names[0]}的治愈瞬间` : '🏠 温馨像素猫窝一角');
      for (const m of priorityMatchers) {
        const hit = visCats.find(m.test);
        if (hit) {
          title = m.label(hit);
          break;
        }
      }
      return {
        title,
        catNames: names,
        catCount: names.length,
        timeText: new Date().toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
      };
    }

    _dismountRobotVacRider(silent = false, vacObj = null) {
      const v = vacObj || this.robotVac;
      if (!v || !v.riderCatId) return;
      const rider = this.cats.find((c) => c.id === v.riderCatId);
      v.riderCatId = null;
      v.riderTimer = 0;
      if (rider && rider.state === 'ride_vac') {
        const land = this._pickClearFloorPoint(v.x + rand(-14, 14), Math.max(122, v.y + 8), 10, 8, rider.id);
        rider.x = land.x;
        rider.y = land.y;
        rider.z = 0;
        rider.state = 'sit';
        rider.stateTimer = rand(4, 7);
        rider.squash = 0.2;
        if (!silent) {
          this.spawnFloatingText(rider.x + 6, rider.y - 10, `🐾 ${rider.name} 满意下车啦~`, '#ffe6a7');
        }
      }
    }

    _updateFurRoller(dt) {
      const r = this.furRoller;
      if (!r || !r.active) return;
      r.timer = (Number.isFinite(r.timer) ? r.timer : 0) - dt;
      r.spinPhase = (r.spinPhase || 0) + dt * 16;
      if (r.timer <= 0) {
        r.active = false;
        r.timer = 0;
        this._spawnSparkles(r.x, r.y, 6);
        this.spawnFloatingText(r.x, r.y - 10, '🧲 吸尘球电量耗尽收工啦~', '#adb5bd');
        this._notifyUI();
        return;
      }
      const worldW = this.getWorldWidth();
      // 优先自动滚向全屋最近的浮毛团或脏污！
      let target = null;
      let bestD = 9999;
      for (const f of this.furballs || []) {
        const d = dist(r.x, r.y, f.x + 2, f.y + 1);
        if (d < bestD) { bestD = d; target = { x: f.x + 2, y: clamp(f.y + 1, 108, C.FLOOR_BOUNDS.maxY - 4) }; }
      }
      for (const s of this.floorStains || []) {
        const d = dist(r.x, r.y, s.x + 2, s.y + 1);
        if (d < bestD) { bestD = d; target = { x: s.x + 2, y: clamp(s.y + 1, 108, C.FLOOR_BOUNDS.maxY - 4) }; }
      }
      if (target && bestD > 3) {
        const dx = target.x - r.x;
        const dy = target.y - r.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        r.vx = r.vx * 0.8 + (dx / d) * 48 * 0.2;
        r.vy = r.vy * 0.8 + (dy / d) * 48 * 0.2;
      }
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      if (r.x < 14 || r.x > worldW - 14) {
        r.vx = -r.vx;
        r.x = clamp(r.x, 14, worldW - 14);
      }
      if (r.y < 108 || r.y > C.FLOOR_BOUNDS.maxY - 4) {
        r.vy = -r.vy;
        r.y = clamp(r.y, 108, C.FLOOR_BOUNDS.maxY - 4);
      }
      this.cleanAtPoint(r.x, r.y, 'roller');
    }

    /** 🎡 V0.8.4 获取/初始化指定「静音猫跑轮」的独立物理与惯性状态 */
    getWheelPhysics(wheelId = 'catWheel') {
      if (!this.wheelPhysics) this.wheelPhysics = {};
      if (!this.wheelPhysics[wheelId]) {
        this.wheelPhysics[wheelId] = {
          angle: 0,
          omega: 0,          // rad/s（>0 顺时针：猫朝右跑脚向后蹬底面；<0 逆时针：猫朝左跑）
          dir: 1,
          coasting: false,   // 猫下轮后的惯性自由滑行阶段
          rocking: false,    // 即将停稳时的轻微重力往复回摆阶段
          rockT: 0,
          rockAmp: 0,
          rockBaseAngle: 0,
          runnerId: null,
          runElapsed: 0,
        };
      }
      return this.wheelPhysics[wheelId];
    }

    /** 🎡 猫猫跳进仓鼠式跑轮开始加速试跑（支持精力旺盛小奶猫与成猫！） */
    _enterRunWheel(cat) {
      if (!cat) return;
      const sp = cat.spotId ? C.SPOTS[cat.spotId] : null;
      const wheelId = (sp && sp.wheelId) ? sp.wheelId : 'catWheel';
      const phys = this.getWheelPhysics(wheelId);
      if (sp) {
        cat.x = sp.x;
        cat.y = sp.y;
        cat.z = sp.z || 4;
      }
      cat.state = 'run_wheel';
      cat.wheelId = wheelId;
      cat.stateTimer = cat.isBaby ? rand(5.2, 8.2) : rand(6.5, 10.5);
      // 如果跑轮本身还在惯性转动，猫优先顺着当前轮子方向起跑；否则随机选左右方向！
      const runDir = Math.abs(phys.omega) > 1.2 ? (phys.omega > 0 ? 1 : -1) : (Math.random() < 0.72 ? 1 : -1);
      cat.dir = runDir;
      cat.wheelRunPhase = cat.wheelRunPhase || 0;
      cat.wheelOmega = phys.omega;
      phys.runnerId = cat.id;
      phys.dir = runDir;
      phys.runElapsed = 0;
      phys.coasting = false;
      phys.rocking = false;
      const label = cat.isBaby ? '🎡 小奶猫好奇试跑仓鼠轮!' : (cat.energy >= 75 ? '🎡 精力爆棚跑轮狂奔!' : '🎡 跑轮有氧慢跑中~');
      this.spawnFloatingText(cat.x + 6, cat.y - (cat.z || 0) - 14, label, '#72efdd');
    }

    /** 🎡 猫猫从跑轮优雅跳下：保留轮圈当前角速度，触发真实惯性空转减速与微摆回停！ */
    _dismountCatWheel(cat, awardWeightLoss = false) {
      if (!cat) return;
      const sp = cat.spotId ? C.SPOTS[cat.spotId] : null;
      const wheelId = (sp && sp.wheelId) ? sp.wheelId : (cat.wheelId || 'catWheel');
      const phys = this.getWheelPhysics(wheelId);
      if (phys.runnerId === cat.id) {
        phys.runnerId = null;
        if (Math.abs(phys.omega) > 0.35) {
          phys.coasting = true;
          phys.rocking = false;
        }
      }
      if (awardWeightLoss && !cat.isBaby && (cat.weight || 4.2) > 2.4 && !(cat.breedMeta && cat.breedMeta.specialChi)) {
        cat.weight = Math.max(2.4, Math.round((cat.weight - 0.1) * 10) / 10);
        this.spawnFloatingText(cat.x + 6, cat.y - (cat.z || 0) - 12, `🎡 运动瘦身 ${cat.weight}kg!`, '#72efdd');
      } else if (awardWeightLoss) {
        this.spawnFloatingText(cat.x + 6, cat.y - (cat.z || 0) - 12, cat.isBaby ? '🎡 奶猫跳下，轮子还在惯性转~' : '🎡 跑爽下轮，轮子惯性滑行中~', '#ffe6a7');
      }
      const exitX = clamp(cat.x + (cat.dir > 0 ? 18 : -16), C.FLOOR_BOUNDS.minX + 4, this.getWorldWidth() - 16);
      const exitY = clamp(cat.y + 4, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
      const land = this._pickClearFloorPoint(exitX, exitY, 8, 6, cat.id);
      this._releaseSpot(cat);
      cat.wheelId = null;
      cat.wheelOmega = 0;
      this._startJump(cat, land, 'sit', 6, null, { skipPrep: true, forceSuccess: true });
      this._notifyUI();
    }

    /** 🎡 V0.8.4 每帧推进所有猫跑轮的物理角速度：起步加速 / 高速狂奔 / 下轮后轴承阻尼惯性空转 / 停转前重力微摆回弹 */
    _updateWheelPhysics(dt) {
      if (!this.wheelPhysics) this.wheelPhysics = {};
      for (const [wheelId, phys] of Object.entries(this.wheelPhysics)) {
        if (!phys) continue;
        let runner = phys.runnerId ? this.cats.find((c) => c.id === phys.runnerId && c.state === 'run_wheel') : null;
        if (!runner) {
          // 兜底查找任何正在此跑轮内奔跑的猫
          runner = this.cats.find((c) => c.state === 'run_wheel' && ((c.wheelId === wheelId) || (c.spotId && C.SPOTS[c.spotId] && C.SPOTS[c.spotId].wheelId === wheelId))) || null;
          if (runner) phys.runnerId = runner.id;
        }
        if (runner) {
          phys.coasting = false;
          phys.rocking = false;
          phys.runElapsed = (phys.runElapsed || 0) + dt;
          const dir = runner.dir >= 0 ? 1 : -1;
          phys.dir = dir;
          // 精力越多、年龄越小/小奶猫，冲刺转速越高；刚上轮前 1.1s 模拟好奇试探起步加速！
          const energyFactor = clamp(0.62 + (runner.energy || 60) / 145, 0.65, 1.32);
          const weightFactor = runner.isBaby ? 1.08 : clamp(1.22 - ((runner.weight || 4.2) - 3.5) * 0.12, 0.58, 1.18);
          const baseSpeed = runner.isBaby ? 11.2 : (runner.ageStage === 'kitten' ? 11.8 : 9.4);
          const curiosityRamp = runner.isBaby ? clamp(0.45 + phys.runElapsed * 0.6, 0.45, 1.0) : clamp(0.55 + phys.runElapsed * 0.55, 0.55, 1.0);
          // 奔跑尾声前 1.0s 猫咪会自然放缓脚步准备跳下，但轮子仍保持可观转速进入惯性滑行！
          const windDown = runner.stateTimer < 0.9 ? 0.72 : 1.0;
          const targetOmega = dir * baseSpeed * energyFactor * weightFactor * curiosityRamp * windDown;
          phys.omega += (targetOmega - phys.omega) * Math.min(1, 2.3 * dt);
          phys.angle += phys.omega * dt;
        } else {
          if (phys.runnerId) {
            phys.runnerId = null;
            if (Math.abs(phys.omega) > 0.35) {
              phys.coasting = true;
              phys.rocking = false;
            }
          }
          if (phys.rocking) {
            // 阶段 3：动能耗尽后的轻微偏心重力往复回摆，约 1.8 秒后完全静止
            phys.rockT = (phys.rockT || 0) + dt;
            const damp = Math.exp(-1.95 * phys.rockT);
            phys.angle = phys.rockBaseAngle + phys.rockAmp * Math.sin(phys.rockT * 4.8) * damp;
            phys.omega = phys.rockAmp * 4.8 * Math.cos(phys.rockT * 4.8) * damp;
            if (damp < 0.03) {
              phys.rocking = false;
              phys.coasting = false;
              phys.omega = 0;
            }
          } else if (Math.abs(phys.omega) > 0.05) {
            // 阶段 2：猫跳下后的真实轴承惯性滑行（指数阻尼 + 微弱库仑轴承摩擦，自然续转 4~6 秒！）
            phys.coasting = true;
            phys.angle += phys.omega * dt;
            const sign = Math.sign(phys.omega);
            let nextMag = Math.abs(phys.omega) * Math.exp(-0.52 * dt) - 0.14 * dt;
            if (nextMag <= 0.42) {
              // 速度降到阈值以下，自然衔接微摆回停！
              phys.omega = 0;
              phys.rocking = true;
              phys.rockT = 0;
              phys.rockAmp = sign * 0.24;
              phys.rockBaseAngle = phys.angle;
            } else {
              phys.omega = sign * nextMag;
            }
          } else {
            phys.omega = 0;
            phys.coasting = false;
          }
        }
      }
    }

    _updateRobotVac(dt) {
      if ((this._dockWarnCd || 0) > 0) this._dockWarnCd = Math.max(0, this._dockWarnCd - dt);
      if (!this.furniture.robotVac) return;
      if (!Array.isArray(this.robotVacs) || this.robotVacs.length === 0) this.robotVacs = [this.robotVac];
      for (const v of this.robotVacs) {
        this._updateSingleRobotVac(v, dt);
      }
    }

    /** 🧭 V0.8.5 扫地机器人 2D 网格 A* 智能绕路寻路（6px 网格，自动避开所有实体家具、支持从原木镂空餐桌底穿过！） */
    _findRobotPath(sx, sy, gx, gy, ignoreDockId = null, strictGoal = false) {
      const STEP = 6;
      const worldW = this.getWorldWidth();
      const minX = 8, maxX = Math.max(20, worldW - 8);
      const minY = 108, maxY = Math.max(120, C.FLOOR_BOUNDS.maxY - 4);
      const cols = Math.floor((maxX - minX) / STEP) + 1;
      const rows = Math.floor((maxY - minY) / STEP) + 1;
      const total = cols * rows;
      const blocked = new Uint8Array(total);

      const items = this.getAllFurnitureItems();
      for (const f of items) {
        if (!f) continue;
        // 地毯 / 墙上高空家具 / 自己的充电座 / 下方真镂空的原木小餐桌 均不阻挡扫地机器人！
        if (f.id === ignoreDockId || f.kind === 'rug' || f.kind === 'airCon' || f.kind === 'hammockPod' || f.kind === 'lamp' || f.kind === 'table') continue;
        if (f.type === 'wall' && f.kind !== 'sofa' && f.kind !== 'cozyBed' && f.kind !== 'catTree' && f.kind !== 'bookshelf' && f.kind !== 'robotDock') continue;
        const oMinX = f.x - 3;
        const oMaxX = f.x + f.w + 3;
        const oMinY = f.type === 'wall' ? (f.y + Math.max(0, f.h - 9)) : (f.y + 1);
        const oMaxY = f.y + f.h + 2;
        const c0 = clamp(Math.floor((oMinX - minX) / STEP), 0, cols - 1);
        const c1 = clamp(Math.ceil((oMaxX - minX) / STEP), 0, cols - 1);
        const r0 = clamp(Math.floor((oMinY - minY) / STEP), 0, rows - 1);
        const r1 = clamp(Math.ceil((oMaxY - minY) / STEP), 0, rows - 1);
        for (let r = r0; r <= r1; r++) {
          const py = minY + r * STEP;
          if (py < oMinY || py > oMaxY) continue;
          for (let c = c0; c <= c1; c++) {
            const px = minX + c * STEP;
            if (px >= oMinX && px <= oMaxX) blocked[r * cols + c] = 1;
          }
        }
      }

      const toCol = (x) => clamp(Math.round((x - minX) / STEP), 0, cols - 1);
      const toRow = (y) => clamp(Math.round((y - minY) / STEP), 0, rows - 1);
      const findNearestOpen = (c0, r0, maxRad) => {
        if (!blocked[r0 * cols + c0]) return [c0, r0];
        for (let rad = 1; rad <= maxRad; rad++) {
          let best = null, bestD = 9999;
          for (let dr = -rad; dr <= rad; dr++) {
            for (let dc = -rad; dc <= rad; dc++) {
              if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
              const nc = c0 + dc, nr = r0 + dr;
              if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
              if (!blocked[nr * cols + nc]) {
                const dd = dc * dc + dr * dr;
                if (dd < bestD) { bestD = dd; best = [nc, nr]; }
              }
            }
          }
          if (best) return best;
        }
        return null;
      };

      const startPair = findNearestOpen(toCol(sx), toRow(sy), 3) || [toCol(sx), toRow(sy)];
      const sc = startPair[0], sr = startPair[1];
      blocked[sr * cols + sc] = 0;

      let gc = toCol(gx), gr = toRow(gy);
      if (blocked[gr * cols + gc]) {
        if (strictGoal) {
          // 回充目标被完全压死在障碍下时：尝试基座正前方 1 格，若也被堵死则判定无通路
          const nearDock = findNearestOpen(gc, gr, 1);
          if (!nearDock) return null;
          gc = nearDock[0]; gr = nearDock[1];
        } else {
          const nearGoal = findNearestOpen(gc, gr, 4);
          if (!nearGoal) return null;
          gc = nearGoal[0]; gr = nearGoal[1];
        }
      }

      const startIdx = sr * cols + sc;
      const goalIdx = gr * cols + gc;
      if (startIdx === goalIdx) return [{ x: gx, y: gy }];

      const gScore = new Float32Array(total);
      gScore.fill(1e9);
      const fScore = new Float32Array(total);
      fScore.fill(1e9);
      const cameFrom = new Int32Array(total);
      cameFrom.fill(-1);
      const closed = new Uint8Array(total);
      const inOpen = new Uint8Array(total);
      const open = [startIdx];
      inOpen[startIdx] = 1;
      gScore[startIdx] = 0;
      fScore[startIdx] = Math.hypot(gc - sc, gr - sr);

      const dirs = [
        [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
        [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414],
      ];

      let found = false;
      while (open.length > 0) {
        let bestI = 0;
        let cur = open[0];
        let bestF = fScore[cur];
        for (let i = 1; i < open.length; i++) {
          const idx = open[i];
          if (fScore[idx] < bestF) { bestF = fScore[idx]; cur = idx; bestI = i; }
        }
        if (cur === goalIdx) { found = true; break; }
        open[bestI] = open[open.length - 1];
        open.pop();
        inOpen[cur] = 0;
        closed[cur] = 1;

        const cc = cur % cols;
        const cr = (cur - cc) / cols;
        for (let d = 0; d < 8; d++) {
          const dc = dirs[d][0], dr = dirs[d][1], cost = dirs[d][2];
          const nc = cc + dc, nr = cr + dr;
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
          const nIdx = nr * cols + nc;
          if (closed[nIdx] || blocked[nIdx]) continue;
          // 禁止对角线穿墙角（相邻两直格均须可通行）
          if (dc !== 0 && dr !== 0 && (blocked[cr * cols + nc] || blocked[nr * cols + cc])) continue;
          const tentG = gScore[cur] + cost;
          if (tentG < gScore[nIdx]) {
            cameFrom[nIdx] = cur;
            gScore[nIdx] = tentG;
            fScore[nIdx] = tentG + Math.hypot(gc - nc, gr - nr);
            if (!inOpen[nIdx]) {
              open.push(nIdx);
              inOpen[nIdx] = 1;
            }
          }
        }
      }

      if (!found) return null;

      // 回溯网格路径并进行平滑抽稀（跳过共线与无遮挡中间点，让机器人流畅斜向绕行！）
      const raw = [];
      let cur = goalIdx;
      while (cur !== -1 && cur !== startIdx) {
        const c = cur % cols;
        const r = (cur - c) / cols;
        raw.push({ x: clamp(minX + c * STEP, minX, maxX), y: clamp(minY + r * STEP, minY, maxY) });
        cur = cameFrom[cur];
      }
      raw.reverse();
      if (raw.length > 0) {
        raw[raw.length - 1] = { x: clamp(gx, minX, maxX), y: clamp(gy, minY, maxY) };
      }

      const lineClear = (ax, ay, bx, by) => {
        const distAB = Math.hypot(bx - ax, by - ay);
        const samples = Math.max(2, Math.ceil(distAB / 4));
        for (let s = 1; s < samples; s++) {
          const u = s / samples;
          const px = ax + (bx - ax) * u;
          const py = ay + (by - ay) * u;
          if (blocked[toRow(py) * cols + toCol(px)]) return false;
        }
        return true;
      };

      const smooth = [];
      let anchorX = sx, anchorY = sy;
      let idx = 0;
      while (idx < raw.length) {
        let far = idx;
        for (let j = raw.length - 1; j > idx; j--) {
          if (lineClear(anchorX, anchorY, raw[j].x, raw[j].y)) { far = j; break; }
        }
        smooth.push(raw[far]);
        anchorX = raw[far].x;
        anchorY = raw[far].y;
        idx = far + 1;
      }
      return smooth;
    }

    /** 🧭 按 A* 航点平滑驱动扫地机器人移动，返回 true 表示有路推进，false 表示彻底无路可走 */
    _stepRobotAlongPath(v, gx, gy, spd, dt, ignoreDockId, strictGoal = false) {
      const worldW = this.getWorldWidth();
      v._pathCd = (Number.isFinite(v._pathCd) ? v._pathCd : 0) - dt;
      const goalMoved = !v._pathGoal || dist(v._pathGoal.x, v._pathGoal.y, gx, gy) > 6;
      if (!Array.isArray(v._path) || v._path.length === 0 || goalMoved || v._pathCd <= 0) {
        const p = this._findRobotPath(v.x, v.y, gx, gy, ignoreDockId, strictGoal);
        v._pathCd = 0.75;
        v._pathGoal = { x: gx, y: gy };
        if (!p || p.length === 0) {
          v._path = null;
          return false;
        }
        v._path = p;
      }
      let wp = v._path[0];
      while (wp && dist(v.x, v.y, wp.x, wp.y) <= 3.5 && v._path.length > 1) {
        v._path.shift();
        wp = v._path[0];
      }
      if (!wp) return true;
      const dx = wp.x - v.x;
      const dy = wp.y - v.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.5) {
        const step = Math.min(d, spd * dt);
        v.x = clamp(v.x + (dx / d) * step, 8, worldW - 8);
        v.y = clamp(v.y + (dy / d) * step, 108, C.FLOOR_BOUNDS.maxY - 4);
        if (Math.abs(dx) > 0.8) v.dir = dx >= 0 ? 1 : -1;
      }
      return true;
    }

    _updateSingleRobotVac(v, dt) {
      if (!v) return;
      if (!Number.isFinite(v.battery)) v.battery = 100;
      const dock = this.getDockForRobot(v);
      // 🔌 必须先摆好一对一靠墙专属充电座才能运行！充电座收进仓库后机器人自动休眠待摆！
      if (!dock) {
        if (v.riderCatId) this._dismountRobotVacRider(true, v);
        v.active = false;
        v.mode = 'docked';
        return;
      }
      const dockX = dock.x + 8;
      const dockY = dock.y + 12;
      v.dockX = dockX;
      v.dockY = dock.y + 10;
      const worldW = this.getWorldWidth();
      const hasMess = ((this.furballs && this.furballs.length > 0) || (this.floorStains && this.floorStains.length > 0));

      // 模式 0：回充通道被家具彻底围死求助（stuck）—— 静止红闪等玩家点击机器人或基座一键抱回充电座！
      if (v.mode === 'stuck') {
        if (v.riderCatId) this._dismountRobotVacRider(false, v);
        return;
      }

      // 模式 1：停靠充电中（charging）—— 安静回血，不会一直出来扫地！
      if (v.mode === 'charging') {
        v.x = dockX;
        v.y = dockY;
        v.dir = 1;
        v.returnTimer = 0;
        v._path = null;
        v.battery = clamp(v.battery + 3.6 * dt, 0, 100);
        if (v.battery >= 100) {
          v.battery = 100;
          v.mode = 'docked';
          this._spawnSparkles(dockX, dockY - 3, 6);
          this.spawnFloatingText(dockX + 6, dockY - 10, '🔋 扫地机充满电啦 (100%)!', '#72efdd');
        }
        return;
      }

      // 模式 2：停靠充电座待机（docked）—— 只有屋里变脏且电量 >= 40% 才会自动出动！
      if (v.mode === 'docked' || !v.active) {
        v.x = dockX;
        v.y = dockY;
        v.dir = 1;
        v.returnTimer = 0;
        v._path = null;
        if (v.battery < 100) {
          v.battery = clamp(v.battery + 3.6 * dt, 0, 100);
        }
        if (hasMess && v.battery >= 40) {
          v.active = true;
          v.mode = 'cleaning';
          v.idleCleanTimer = 0;
          v.rideCheckCd = 2.0;
          this.spawnFloatingText(dockX + 6, dockY - 10, `🤖 发现脏污! 自动出动 (${Math.round(v.battery)}%)`, '#72efdd');
        }
        return;
      }

      // 模式 3：低电/扫净/手动召回返回靠墙专属充电座（returning）—— 使用 2D 网格 A* 智能绕过所有家具回充！
      if (v.mode === 'returning') {
        if (v.riderCatId) this._dismountRobotVacRider(false, v);
        const d = dist(v.x, v.y, dockX, dockY);
        v.battery = clamp(v.battery - 0.45 * dt, 0, 100);
        if (d <= 5) {
          v.x = dockX;
          v.y = dockY;
          v.dir = 1;
          v.returnTimer = 0;
          v._path = null;
          v.mode = v.battery < 99 ? 'charging' : 'docked';
          this.spawnFloatingText(dockX + 6, dockY - 10, v.mode === 'charging' ? `🔌 已回座充电 (${Math.round(v.battery)}%)` : '🤖 扫地机回座待机', '#95d5b2');
          return;
        }
        const prevX = v.x, prevY = v.y;
        const hasPath = this._stepRobotAlongPath(v, dockX, dockY, 28, dt, dock.id, true);
        const moved = dist(prevX, prevY, v.x, v.y);
        if (hasPath && moved > 0.15) {
          // 正常绕路前进中：清空卡顿计时，绝不误报卡住！
          v.returnTimer = Math.max(0, (v.returnTimer || 0) - dt * 1.5);
        } else {
          // 只有真正被家具彻底围死无路可走时才累计卡顿求助！
          v.returnTimer = (Number.isFinite(v.returnTimer) ? v.returnTimer : 0) + dt;
        }
        if (v.returnTimer >= 8) {
          v.mode = 'stuck';
          v.returnTimer = 0;
          v._path = null;
          Audio.sneeze ? Audio.sneeze() : Audio.click();
          this.spawnFloatingText(v.x, v.y - 12, '🆘 回充路径被彻底堵死! 点我或基座抱回', '#ff5e7e');
          this.toast('🆘 扫地机器人回充电座的路被家具彻底围死啦！点击机器人或基座即可抱回充电座~');
          this._notifyUI();
        }
        return;
      }

      // 模式 4：清扫巡航中（cleaning）—— A* 智能绕路前往脏污，低电 (<=15%) 或扫净 8 秒后自动绕路回充！
      v.sweepPhase = (v.sweepPhase || 0) + dt * 10;
      const drainRate = v.riderCatId ? 2.4 : 1.8;
      v.battery = clamp(v.battery - drainRate * dt, 0, 100);
      if (v.battery <= 15) {
        if (v.riderCatId) this._dismountRobotVacRider(false, v);
        v.mode = 'returning';
        v.returnTimer = 0;
        v._path = null;
        this.spawnFloatingText(v.x, v.y - 11, '🪫 电量低(15%)，智能绕路回充!', '#ffd166');
        return;
      }

      // 1) 寻找最近毛团或地板脏污
      let bestMess = null;
      let bestD = 9999;
      for (const f of this.furballs || []) {
        const d = dist(v.x, v.y, f.x + 2, f.y + 1);
        if (d < bestD) { bestD = d; bestMess = { x: f.x + 2, y: clamp(f.y + 1, 108, C.FLOOR_BOUNDS.maxY - 4) }; }
      }
      for (const s of this.floorStains || []) {
        const d = dist(v.x, v.y, s.x + 2, s.y + 1);
        if (d < bestD) { bestD = d; bestMess = { x: s.x + 2, y: clamp(s.y + 1, 108, C.FLOOR_BOUNDS.maxY - 4) }; }
      }

      if (bestMess) {
        v.idleCleanTimer = 0;
        v.targetX = clamp(bestMess.x, 12, worldW - 12);
        v.targetY = clamp(bestMess.y, 108, C.FLOOR_BOUNDS.maxY - 4);
      } else {
        v.idleCleanTimer = (Number.isFinite(v.idleCleanTimer) ? v.idleCleanTimer : 0) + dt;
        if (v.idleCleanTimer >= 8 && !v.riderCatId) {
          v.idleCleanTimer = 0;
          v.returnTimer = 0;
          v._path = null;
          v.mode = 'returning';
          this.spawnFloatingText(v.x, v.y - 11, '✨ 全屋扫净，智能绕路回座~', '#72efdd');
          return;
        }
        v.retargetCd = (Number.isFinite(v.retargetCd) ? v.retargetCd : 0) - dt;
        const dCur = dist(v.x, v.y, v.targetX || 72, v.targetY || 148);
        if (dCur < 6 || v.retargetCd <= 0) {
          v.retargetCd = rand(4.5, 9.0);
          v.targetX = rand(18, worldW - 18);
          v.targetY = rand(114, C.FLOOR_BOUNDS.maxY - 6);
        }
      }

      // 2) 使用 A* 智能绕开家具平滑巡航（有猫搭顺风车时略放慢巡航速度，稳稳当当不颠簸！）
      const spd = v.riderCatId ? 20 : 28;
      const stepped = this._stepRobotAlongPath(v, v.targetX || 72, v.targetY || 148, spd, dt, dock.id, false);
      if (!stepped) {
        // 若随机巡逻点正好落在实体家具内，立即换一个新的空旷目标点
        v.retargetCd = 0;
        v.targetX = rand(18, worldW - 18);
        v.targetY = rand(116, C.FLOOR_BOUNDS.maxY - 6);
      }

      // 3) 自动吸尘洗净沿途浮毛和脏污（连沙发底/床底也能钻进去打扫！）
      this.cleanAtPoint(v.x, v.y, 'robot');

      // 4) 🐱 猫咪骑乘扫地机器人互动！
      if (v.riderCatId) {
        const rider = this.cats.find((c) => c.id === v.riderCatId && c.state === 'ride_vac');
        if (!rider) {
          v.riderCatId = null;
          v.riderTimer = 0;
        } else {
          // 钻进太靠墙的沙发/床底时轻轻请猫先下车，避免撞头穿模
          if (v.y < 114 || rider.hunger < 26 || (rider.thirst || 80) < 26 || rider.bladder > 86) {
            this._dismountRobotVacRider(false);
            v.rideCheckCd = rand(8, 14);
          } else {
            rider.x = v.x - 6;
            rider.y = v.y;
            rider.z = 9;
            rider.dir = v.dir || 1;
            rider.mood = clamp(rider.mood + 1.8 * dt, 0, 100);
            v.riderTimer = (Number.isFinite(v.riderTimer) ? v.riderTimer : 12) - dt;
            if (Math.random() < 0.04) this._spawnHearts(rider.x + 6, rider.y - 10, 1);
            if (v.riderTimer <= 0) {
              this._dismountRobotVacRider(false);
              v.rideCheckCd = rand(10, 18);
            }
          }
        }
      } else {
        v.rideCheckCd = (Number.isFinite(v.rideCheckCd) ? v.rideCheckCd : 3) - dt;
        if (v.rideCheckCd <= 0 && v.y >= 118) {
          v.rideCheckCd = rand(2.2, 4.0);
          const candidate = this.cats.find((c) =>
            c.z < 1 &&
            !c.sick &&
            !c.isBaby &&
            !c.carriedByMomId &&
            (c.state === 'sit' || c.state === 'wander' || c.state === 'loaf') &&
            dist(c.x + 6, c.y + 4, v.x, v.y) < 30
          );
          if (candidate && Math.random() < 0.62) {
            this._releaseSpot(candidate);
            candidate.pendingJump = null;
            candidate.pendingFloorGoal = null;
            candidate.pendingWalkGoal = null;
            candidate.jump = null;
            candidate.state = 'ride_vac';
            candidate.x = v.x - 6;
            candidate.y = v.y;
            candidate.z = 9;
            candidate.dir = v.dir || 1;
            candidate.squash = 0.25;
            candidate.mood = clamp(candidate.mood + 12, 0, 100);
            v.riderCatId = candidate.id;
            v.riderTimer = rand(11, 19);
            Audio.jump();
            this._spawnHearts(candidate.x + 6, candidate.y - 10, 3);
            this.spawnFloatingText(candidate.x + 6, candidate.y - 14, `🤖 ${candidate.name} 骑上扫地机兜风啦!`, '#72efdd');
            this._notifyUI();
          }
        }
      }
    }

    spawnFurball(cat = null) {
      if (this.furballs.length >= C.MAX_FURBALLS) return;
      // 机器猫和无毛猫不会掉毛，住院中的猫也不在家掉毛！
      const shedders = this.cats.filter((c) => c.state !== 'at_vet' && !(c.breedMeta && (c.breedMeta.specialDora || c.breedMeta.hairless)));
      const src = cat || (shedders.length > 0 ? pick(shedders) : null);
      if (!src) return;
      this.furballs.push({
        id: `fur_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        x: clamp(src.x + rand(-8, 12), 18, Math.max(114, this.getWorldWidth() - 24)),
        y: clamp(src.z > 2 ? rand(118, 178) : src.y + rand(-4, 6), 114, 184),
        color: src.palette.body,
        stripe: src.palette.stripe,
        belly: src.palette.belly,
        breedId: src.breedId,
        catName: src.name,
      });
      this._notifyUI();
    }

    _rollWeightedBreed(tier = 'normal') {
      const pool = C.CAT_BREEDS.filter((b) => !b.hidden);
      const key = tier === 'rare' ? 'weightRare' : 'weightNormal';
      let total = 0;
      for (const b of pool) total += b[key] || 10;
      let r = Math.random() * total;
      for (const b of pool) {
        r -= b[key] || 10;
        if (r <= 0) return b;
      }
      return pool[0];
    }

    /** 惊喜盲盒领养第一步：扣费开箱，按稀有度权重揭晓品种 + 极低概率异瞳 + MBTI 猫格 */
    openMysteryBox(tier = 'normal') {
      if (this.cats.length >= this.getMaxCats()) {
        this.toast(`猫窝目前最多容纳 ${this.getMaxCats()} 只猫哦~（去商店买 🪪 猫窝扩容许可 可 +2 猫位！）`);
        return null;
      }
      const isRare = tier === 'rare';
      if (isRare) {
        if (this.goldFish < C.MYSTERY_BOX_GOLDFISH) {
          this.toast(`金鱼干不足（需要 🐟${C.MYSTERY_BOX_GOLDFISH}），去商店看广告免费领！`);
          return null;
        }
        this.goldFish -= C.MYSTERY_BOX_GOLDFISH;
      } else {
        if (this.coins < C.MYSTERY_BOX_COINS) {
          this.toast(`猫币不足（需要 💰${C.MYSTERY_BOX_COINS}），去打工赚点钱就能开箱领养！`);
          return null;
        }
        this.coins -= C.MYSTERY_BOX_COINS;
      }

      const breed = this._rollWeightedBreed(tier);
      const gender = Math.random() < (breed.maleChance || 0.5) ? 'male' : 'female';
      const oddChance = (breed.oddEyeChance || 0.03) * (isRare ? 1.8 : 1.0);
      const oddEyes = Math.random() < oddChance;
      const usedNames = new Set(this.cats.map((c) => c.name));
      const poolNames = [breed.name, ...(breed.altNames || [])].filter((n) => !usedNames.has(n));
      const defaultName = poolNames.length > 0 ? pick(poolNames) : `${breed.name}${this.cats.length + 1}`;
      const mbti = MBTI.rollForBreed(breed);

      Audio.boxOpen();
      Platform.vibrateShort();
      this.save();
      this._notifyUI();

      return {
        breedId: breed.id,
        breed: breed.breed,
        gender,
        rarity: breed.rarity || 'common',
        rarityLabel: breed.rarityLabel || '常见',
        oddEyes,
        defaultName,
        palette: breed.palette,
        mbti,
        mbtiInfo: MBTI.getInfo(mbti),
        tier,
      };
    }

    /** 惊喜盲盒领养第二步：当场完成唯一大名+小名命名，并让新猫带着轻微「应激期」躲进纸箱入户！ */
    finalizeAdoptedCat(pending, formalName, nickname) {
      const breed = C.CAT_BREEDS.find((b) => b.id === pending.breedId) || C.CAT_BREEDS[0];
      const cleanFormal = (formalName || pending.defaultName || breed.name).trim().slice(0, 8);
      const cleanNick = (nickname || '').trim().slice(0, 8);
      const isDora = Boolean(breed.specialDora);
      const isPanda = Boolean(breed.specialPanda);
      const isLegendDirect = Boolean(
        isDora || isPanda || breed.specialGarfield || breed.specialKitty ||
        breed.specialXiaohei || breed.specialManeki || breed.specialLuna ||
        breed.specialChi || breed.specialTotoro
      );
      const startSpot = (isDora || breed.specialGarfield)
        ? (this.furniture.cozyBed ? 'bedLeft' : 'sofaLeft')
        : breed.specialLuna
          ? 'windowSill'
          : isLegendDirect
            ? 'rugCenter'
            : 'cardboardBox';
      const originTag = isLegendDirect
        ? 'shop_special'
        : (pending.tier === 'rare' ? 'mystery_rare' : 'mystery_normal');
      const newCat = this._createCatFromBreed(breed, { gender: pending.gender, origin: originTag }, startSpot, pending.mbti, cleanFormal);
      newCat.nickname = cleanNick;
      newCat.gender = pending.gender || newCat.gender;
      newCat.oddEyes = Boolean(pending.oddEyes);
      newCat.hasNamed = true;
      if (isLegendDirect) {
        // 隐藏限定款大方登场，不钻纸箱不应激！
        newCat.state = breed.specialManeki ? 'maneki_beckon' : 'sit';
        newCat.stressLevel = 0;
        newCat.stateTimer = 8;
        this._setBubble(newCat, 'heart', 3.5);
        this.cats.push(newCat);
        this.selectedCatId = newCat.id;
        this.inspectTimer = 5.0;
        Audio.boxOpen();
        this._spawnSparkles(newCat.x + 6, newCat.y - newCat.z - 4, 8);
        const dn = this.getDisplayName(newCat);
        if (isPanda) {
          this._startPandaRoll(newCat);
          this.spawnFloatingText(newCat.x + 6, newCat.y - newCat.z - 12, `🐼 国宝 ${dn} 滚进猫窝啦!`, '#72efdd');
          this.toast(`🐼 隐藏款国宝大熊猫「${dn}」入住猫窝！吃饭啃嫩竹子、边滚边卖萌送猫币~`);
        } else if (isDora) {
          this.spawnFloatingText(newCat.x + 6, newCat.y - newCat.z - 12, `🚪 ${dn} 从任意门来啦!`, '#4cc9f0');
          this.toast(`🚪 未来蓝胖子「${dn}」大方入住猫窝！他爱吃铜锣烧、爱躺大床沙发，不拉屎不掉毛不打架~`);
        } else {
          const welcomeMap = {
            garfield_vip: [`🍝 ${dn} 霸占床沙发啦!`, `🍝 隐藏款经典加菲猫「${dn}」入住！爱捧千层面吃、绝不追老鼠、常驻床沙发睡大觉~`],
            kitty:        [`🎀 ${dn} 带着治愈光环来啦!`, `🎀 隐藏款凯蒂猫「${dn}」入住！双手捧红苹果、温柔治愈全屋、定时送蝴蝶结小礼~`],
            xiaohei:      [`🌑 ${dn} 带双黑咻登场!`, `🌑 隐藏款罗小黑「${dn}」入住！两只小黑咻定时帮你自动清浮毛，跳高台绝不爪滑~`],
            maneki:       [`🌸 ${dn} 举爪招财进宝!`, `🌸 隐藏款招财猫「${dn}」入住！定时举右爪疯狂招财降猫币雨 +12💰！`],
            luna:         [`🌙 ${dn} 额头金月闪耀!`, `🌙 隐藏款露娜「${dn}」入住！夜晚金月发光不隐身、爱蹲窗台赏月、身手满分绝不爪滑~`],
            chi:          [`🍼 小奶猫 ${dn} 蹦跶入住!`, `🍼 隐藏款小起「${dn}」入住！永远迷你小奶猫蹦跶走、100% 最爱喝温热羊奶！`],
            totoro:       [`🍃 大萌宠 ${dn} 来做客啦!`, `🍃 隐藏跨界款龙猫「${dn}」入住！下雨天自动撑绿荷叶伞、定时送橡果幸运币 +10💰！`],
          };
          const [fMsg, tMsg] = welcomeMap[breed.id] || [`✨ 隐藏款 ${dn} 入住啦!`, `✨ 隐藏限定款「${dn}」正式入住猫窝！`];
          this.spawnFloatingText(newCat.x + 6, newCat.y - newCat.z - 12, fMsg, '#ffe6a7');
          this.toast(tMsg);
        }
      } else {
        newCat.state = 'stress';
        newCat.stressLevel = 100;
        newCat.stateTimer = 38;
        this._setBubble(newCat, 'stress', 38);
        this.cats.push(newCat);
        this.selectedCatId = newCat.id;
        this.inspectTimer = 5.0;

        Audio.meow(breed.pitch, 'stress');
        this.spawnFloatingText(newCat.x + 6, newCat.y - 12, `😰 ${this.getDisplayName(newCat)} 有点怕生`, '#72efdd');
        this.toast(`📦 新猫「${this.getDisplayName(newCat)}」刚到家躲在纸箱应激，轻抚纸箱安抚它出来吧！`);
      }
      this.save();
      this._notifyUI();
      return newCat;
    }

    /** 窗外飞鸟奇遇：像素小鸟掠过窗户，引诱猫猫跑去窗台下方起跳盯鸟！（拉合窗帘时看不到窗外飞鸟！） */
    spawnWindowBird() {
      if (this.curtainClosed) {
        this.birdCooldown = rand(25, 45);
        return;
      }
      const dir = Math.random() > 0.5 ? 1 : -1;
      this.windowBird = {
        x: dir > 0 ? 52 : 92,
        y: rand(22, 38),
        dir,
        color: pick(['#e76f51', '#ffb703', '#52b788', '#4cc9f0']),
        life: 6.5,
      };
      this.birdCooldown = rand(48, 80);

      const awake = this.cats.filter((c) => c.state !== 'fight' && c.state !== 'jump' && c.state !== 'poop' && c.state !== 'stress');
      if (awake.length > 0) {
        const jumper = awake[0];
        Audio.chatter(jumper.pitch);
        if (!this._isSpotOccupied('windowSill', jumper.id)) {
          this._goToSpot(jumper, C.SPOTS.windowSill, 'watch_bird', 18);
        } else {
          jumper.state = 'watch_bird';
          jumper.stateTimer = 6.0;
        }
        this.spawnFloatingText(72, 46, '🐦 窗外飞过小鸟!', '#ffe6a7');
        this.toast(`🐦 窗外有小鸟飞过，${jumper.name} 立刻奔向窗台“咔咔咔”盯梢！`);
      }
      this._notifyUI();
    }

    triggerMutualGroom() {
      const ok = this.cats.filter((c) => c.state !== 'stress' && c.state !== 'at_vet' && !(c.breedMeta && c.breedMeta.specialDora));
      if (ok.length < 2) {
        this.toast('至少需要两只适应新家的普通猫猫才能互相舔毛~（机器猫不舔毛）');
        return;
      }
      if (this.activeFight) this._breakUpFight();
      this._startMutualGroom(ok[0], ok[1]);
    }

    scoopPoop(specificPoopId = null) {
      if (this.poops.length === 0) {
        this.toast('猫砂盆干干净净，暂时没有便便~');
        return false;
      }
      let removed = 0;
      let removedInBox = 0;
      if (specificPoopId) {
        const idx = this.poops.findIndex((p) => p.id === specificPoopId);
        if (idx >= 0) {
          const p = this.poops[idx];
          this._spawnSparkles(p.x + 2, p.y, 7);
          if (!p.outside) removedInBox += 1;
          this.poops.splice(idx, 1);
          removed = 1;
        }
      } else {
        for (const p of this.poops) {
          this._spawnSparkles(p.x + 2, p.y, 6);
          if (!p.outside) removedInBox += 1;
        }
        removed = this.poops.length;
        this.poops = [];
      }

      if (removed > 0) {
        const hasTidyJ = this.cats.some((c) => c.mbtiMod && c.mbtiMod.isJ);
        const jBonus = hasTidyJ ? 3 : 0;
        const reward = (removed * C.SCOOP_REWARD + jBonus) * this.getCoinMult();
        this.coins += reward;
        this.stats.totalScoops += removed;
        // 铲屎带走对应猫砂盆内的结团猫砂（小奶猫拉在地板外面的便便不消耗猫砂盆余砂！）
        if (removedInBox > 0) {
          this.consumeBoxLitter('base', removedInBox * (C.LITTER_SCOOP_COST || 8));
        }
        Audio.scoop();
        Platform.vibrateShort();
        const firstLt = this.getAllFurnitureItems().find((f) => f.kind === 'litterBox' || f.kind === 'smartLitter');
        const lb = C.SPOTS.litterBox || firstLt || { x: (this.cameraX || 0) + 106, y: 174 };
        const label = jBonus > 0 ? `洁癖加成 +${reward}` : `铲屎 +${reward}`;
        this.spawnFloatingText(lb.x + 4, lb.y - 10, label, '#72efdd');
        for (const c of this.cats) {
          const moodGain = (c.mbtiMod && c.mbtiMod.isJ ? 11 : 6) * removed;
          c.mood = clamp(c.mood + moodGain, 0, 100);
        }
        if (this.litter <= 0) {
          this.toast('🪨 猫砂用完见底啦！点击猫砂盆或「🧹 铲屎」购买并倒入新猫砂吧！');
        } else if (this.litter <= 24) {
          this.toast(`🪨 猫砂快用完啦（仅剩 ${Math.round(this.litter)}%），记得去商店买「除臭豆腐猫砂」补充~`);
        }
        this.save();
        this._notifyUI();
        return true;
      }
      return false;
    }

    /** 🪨 每台猫砂盆 / 智能猫砂机独立猫砂量管理（一只盆没砂时猫会自动去还有砂的智能猫砂机/其他盆！） */
    getAllLitterStationIds() {
      const ids = [];
      if (this.isFurniturePlaced('litterBox')) ids.push('base');
      if (this.isFurniturePlaced('smartLitter')) ids.push('smartLitter');
      for (const ef of this.extraFurniture || []) {
        if (ef.kind === 'litterBox' || ef.kind === 'smartLitter') ids.push(ef.uid);
      }
      return ids;
    }

    syncLitterLevels() {
      if (!this.litterLevels || typeof this.litterLevels !== 'object') {
        this.litterLevels = { base: Number.isFinite(this.litter) ? this.litter : C.LITTER_MAX };
      }
      const ids = this.getAllLitterStationIds();
      for (const id of ids) {
        if (typeof this.litterLevels[id] !== 'number' || !Number.isFinite(this.litterLevels[id])) {
          this.litterLevels[id] = C.LITTER_MAX;
        } else {
          this.litterLevels[id] = clamp(this.litterLevels[id], 0, C.LITTER_MAX);
        }
      }
      if (ids.length > 0) {
        let minVal = C.LITTER_MAX;
        for (const id of ids) {
          if (this.litterLevels[id] < minVal) minVal = this.litterLevels[id];
        }
        this.litter = minVal;
      }
    }

    getBoxLitter(boxUid = 'base') {
      const uid = boxUid || 'base';
      if (!this.litterLevels || typeof this.litterLevels !== 'object') this.syncLitterLevels();
      if (typeof this.litterLevels[uid] !== 'number' || !Number.isFinite(this.litterLevels[uid])) {
        this.litterLevels[uid] = C.LITTER_MAX;
      }
      return clamp(this.litterLevels[uid], 0, C.LITTER_MAX);
    }

    consumeBoxLitter(boxUid = 'base', amount = 14) {
      const uid = boxUid || 'base';
      const isSmart = uid === 'smartLitter' || (this.extraFurniture || []).some((e) => e.uid === uid && e.kind === 'smartLitter');
      const cost = isSmart ? Math.max(4, Math.round(amount * 0.55)) : amount;
      const cur = this.getBoxLitter(uid);
      this.litterLevels[uid] = Math.max(0, cur - cost);
      this.syncLitterLevels();
      return this.litterLevels[uid];
    }

    hasAnyLitterBoxWithSand() {
      this.syncLitterLevels();
      const ids = this.getAllLitterStationIds();
      return ids.some((id) => this.getBoxLitter(id) > 0);
    }

    refillAllLitterBoxes() {
      this.syncLitterLevels();
      const allKeys = new Set([
        ...Object.keys(this.litterLevels || {}),
        ...this.getAllLitterStationIds(),
        'base',
      ]);
      for (const id of allKeys) {
        this.litterLevels[id] = C.LITTER_MAX;
      }
      this.litter = C.LITTER_MAX;
    }

    /** 🪨 从背包倒 1 袋囤货猫砂进盆（瞬间把全屋猫砂盆/智能猫砂机都补满 100%！） */
    pourLitter() {
      this.syncLitterLevels();
      if ((this.litter || 0) >= 98) {
        this.toast('所有猫砂盆现在都满满当当的，不需要再倒啦~');
        return false;
      }
      if ((this.inventory.litterBags || 0) < 1) {
        this.toast(`背包里没有猫砂了！需要 💰${C.LITTER_BAG_PRICE || 24} 购买「🪨 除臭豆腐猫砂」`);
        return false;
      }
      this.inventory.litterBags -= 1;
      this.refillAllLitterBoxes();
      if (Audio.litterPour) Audio.litterPour();
      else Audio.kibble();
      Platform.vibrateShort();
      const firstLitter = this.getAllFurnitureItems().find((f) => f.kind === 'litterBox' || f.kind === 'smartLitter');
      const lb = C.SPOTS.litterBox || firstLitter || { x: (this.cameraX || 0) + 106, y: 174 };
      this._spawnSparkles(lb.x + 6, lb.y + 4, 9);
      this.spawnFloatingText(lb.x + 6, lb.y - 10, '🪨 倒入新猫砂 100%!', '#72efdd');
      for (const c of this.cats) c.mood = clamp(c.mood + 6, 0, 100);
      this.toast(`🪨 倒满清香新猫砂啦！（背包还剩 ${this.inventory.litterBags} 袋）`);
      this.save();
      this._notifyUI();
      return true;
    }

    /** 🛒 快捷当场购买 1 袋猫砂并立刻倒满（💰24） */
    quickBuyAndPourLitter() {
      const price = C.LITTER_BAG_PRICE || 24;
      this.syncLitterLevels();
      if ((this.litter || 0) >= 98) {
        this.toast('所有猫砂盆都已经满啦~');
        return false;
      }
      if (this.coins < price) {
        this.toast(`猫币不足（购买猫砂需要 💰${price}），去打工赚点钱吧！`);
        return false;
      }
      this.coins -= price;
      this.refillAllLitterBoxes();
      Audio.coin();
      Audio.kibble();
      Platform.vibrateShort();
      const firstLitter = this.getAllFurnitureItems().find((f) => f.kind === 'litterBox' || f.kind === 'smartLitter');
      const lb = C.SPOTS.litterBox || firstLitter || { x: (this.cameraX || 0) + 106, y: 174 };
      this._spawnSparkles(lb.x + 6, lb.y + 4, 9);
      this.spawnFloatingText(lb.x + 6, lb.y - 10, '🪨 买砂倒满 100%!', '#72efdd');
      for (const c of this.cats) c.mood = clamp(c.mood + 6, 0, 100);
      this.toast('🪨 已花 💰24 购买并倒满「除臭豆腐猫砂」，猫猫们安心啦！');
      this.save();
      this._notifyUI();
      return true;
    }

    _makeOffer(breed, usedNames) {
      const namePool = [breed.name, ...(breed.altNames || [])];
      const available = namePool.filter((n) => !usedNames.has(n));
      const chosenName = available.length > 0 ? pick(available) : `${breed.name}${Math.floor(rand(2, 9))}`;
      usedNames.add(chosenName);
      const mbti = MBTI.rollForBreed(breed);
      return {
        offerId: `offer_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
        breedId: breed.id,
        name: chosenName,
        breed: breed.breed,
        palette: breed.palette,
        price: breed.price,
        mbti,
        mbtiInfo: MBTI.getInfo(mbti),
      };
    }

    refreshAdoptionPool(silent = false) {
      const usedNames = new Set(this.cats.map((c) => c.name));
      const unowned = C.CAT_BREEDS.filter((b) => !this.cats.some((c) => c.breedId === b.id));
      const poolSource = unowned.length >= 3 ? [...unowned] : [...unowned, ...C.CAT_BREEDS];
      const pickedBreeds = [];
      for (let i = 0; i < 3; i++) {
        const candidates = poolSource.filter((b) => !pickedBreeds.includes(b));
        const b = pick(candidates.length ? candidates : C.CAT_BREEDS);
        pickedBreeds.push(b);
      }
      this.adoptionPool = pickedBreeds.map((b) => this._makeOffer(b, usedNames));
      if (!silent) {
        Audio.click();
        this.toast('✨ 领养中心已刷出一批新猫格的猫猫！');
        this.save();
        this._notifyUI();
      }
    }

    refreshPoolWithCoins() {
      if (this.coins < C.POOL_REFRESH_COST) {
        this.toast(`猫币不足（需要 ${C.POOL_REFRESH_COST}），可以看广告免费刷新！`);
        return false;
      }
      this.coins -= C.POOL_REFRESH_COST;
      this.refreshAdoptionPool(false);
      return true;
    }

    adoptOffer(offerId) {
      const idx = this.adoptionPool.findIndex((o) => o.offerId === offerId);
      if (idx < 0) return false;
      if (this.cats.length >= this.getMaxCats()) {
        this.toast(`猫窝目前最多容纳 ${this.getMaxCats()} 只猫哦~（去商店买 🪪 猫窝扩容许可 可 +2 猫位！）`);
        return false;
      }
      const offer = this.adoptionPool[idx];
      const breed = C.CAT_BREEDS.find((b) => b.id === offer.breedId);
      if (!breed) return false;
      if (this.coins < offer.price) {
        this.toast(`还差 ${offer.price - this.coins} 猫币，去打工就能领养 ${offer.name}！`);
        return false;
      }
      this.coins -= offer.price;
      const newCat = this._createCatFromBreed(breed, null, null, offer.mbti, offer.name);
      newCat.x = 68;
      newCat.y = 148;
      newCat.z = 20;
      newCat.state = 'sit';
      newCat.stateTimer = 4.0;
      this._startJump(newCat, { x: 68, y: 148, z: 0 }, 'sit', 14);
      this._setBubble(newCat, 'heart', 2.6);
      this.cats.push(newCat);
      this.selectedCatId = newCat.id;
      this.inspectTimer = 5.0;

      // 立刻补齐这一个领养空位
      const usedNames = new Set([...this.cats.map((c) => c.name), ...this.adoptionPool.map((o) => o.name)]);
      const nextBreed = pick(C.CAT_BREEDS);
      this.adoptionPool.splice(idx, 1, this._makeOffer(nextBreed, usedNames));

      Audio.meow(breed.pitch);
      this._spawnHearts(newCat.x + 5, newCat.y - 6, 6);
      this.spawnFloatingText(newCat.x + 4, newCat.y - 14, `欢迎 [${newCat.mbti}] ${newCat.name}!`, '#ff8fab');
      this.save();
      this._notifyUI();
      return true;
    }

    getRealTimeOfDay() {
      const h = new Date().getHours();
      if (h >= 6 && h < 17) return 'day';
      if (h >= 17 && h < 19) return 'sunset';
      return 'night';
    }

    /** 🌅 V0.7.0 丝滑渐进昼夜系统：按现实分钟平滑插值黎明(05:30~07:00)、正午、黄昏(17:00~19:00)、暮色(19:00~20:30)与深夜，彻底告别 6 点瞬间切屏！ */
    getDaylightState() {
      let hour = 12.0;
      if (this.timeMode === 'realtime') {
        const d = new Date();
        hour = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
      } else if (this.timeMode === 'day') {
        hour = 12.0;
      } else if (this.timeMode === 'sunset') {
        hour = 18.0;
      } else {
        hour = 23.0;
      }
      // nightFactor: 0 = full bright day, 1 = deep night
      let nightFactor = 0;
      let sunsetFactor = 0;
      if (hour >= 5.5 && hour < 7.0) {
        // 05:30 -> 07:00 温柔晨曦渐亮！
        const p = (hour - 5.5) / 1.5;
        nightFactor = 1 - p;
        sunsetFactor = Math.sin(p * Math.PI) * 0.72;
      } else if (hour >= 7.0 && hour < 17.0) {
        nightFactor = 0;
        sunsetFactor = 0;
      } else if (hour >= 17.0 && hour < 19.0) {
        // 17:00 -> 19:00 金橙晚霞渐变！
        const p = (hour - 17.0) / 2.0;
        sunsetFactor = Math.sin(p * Math.PI) * 0.95 + p * 0.15;
        nightFactor = p * 0.35;
      } else if (hour >= 19.0 && hour < 20.5) {
        // 19:00 -> 20:30 暮蓝入夜渐变！
        const p = (hour - 19.0) / 1.5;
        sunsetFactor = (1 - p) * 0.65;
        nightFactor = 0.35 + p * 0.65;
      } else {
        nightFactor = 1;
        sunsetFactor = 0;
      }
      const tod = nightFactor >= 0.65 ? 'night' : (sunsetFactor >= 0.45 ? 'sunset' : 'day');
      return { hour, nightFactor: clamp(nightFactor, 0, 1), sunsetFactor: clamp(sunsetFactor, 0, 1), tod };
    }

    getRealClockText() {
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      return `${hh}:${mm}`;
    }

    toggleWandMode(forceVal = null) {
      this.wandMode = forceVal !== null ? forceVal : !this.wandMode;
      Audio.click();
      if (this.wandMode) {
        this.toast('逗猫棒已拿在手上！伸到窗台、猫爬架或高空，就能引猫猫跳上去抓！');
      }
      this._notifyUI();
      return this.wandMode;
    }

    cycleTimeOfDay() {
      const order = ['realtime', 'day', 'sunset', 'night'];
      const next = order[(order.indexOf(this.timeMode) + 1) % order.length];
      this.timeMode = next;
      this.timeOfDay = next === 'realtime' ? this.getRealTimeOfDay() : next;
      this.dayTimer = 0;
      Audio.click();
      const todNames = { day: '白天', sunset: '黄昏', night: '夜晚' };
      if (next === 'realtime') {
        this.toast(`🕒 已同步现实时间（${this.getRealClockText()} · ${todNames[this.timeOfDay]}）`);
      } else {
        const labels = { day: '☀️ 手动预览：白天', sunset: '🌇 手动预览：黄昏', night: '🌙 手动预览：夜晚' };
        this.toast(`${labels[next]}（再点可切回现实时间）`);
      }
      this.save();
      this._notifyUI();
    }

    // 主动触发趣味事件（方便总监测试验证）
    triggerRandomZoomies() {
      const candidate = this.cats.find((c) => c.state !== 'fight' && c.state !== 'jump');
      if (!candidate) return;
      this._startZoomies(candidate);
      this.toast(`${candidate.name} 突然进入发疯跑酷模式！`);
    }

    triggerCatFight() {
      if (this.activeFight) {
        this.toast('已经在打架啦！快点烟雾团劝架！');
        return;
      }
      const fighters = this.cats.filter((c) => c.state !== 'at_vet' && !(c.breedMeta && (c.breedMeta.specialDora || c.breedMeta.specialPanda || c.breedMeta.specialKitty || c.breedMeta.specialManeki || c.breedMeta.specialTotoro)));
      if (fighters.length < 2) {
        this.toast('至少需要两只普通猫猫才能打架~（机器猫和国宝熊猫性格温和不打架）');
        return;
      }
      this._startFight(fighters[0], fighters[1]);
    }

    triggerCatCuddle() {
      if (this.cats.length < 2) {
        this.toast('至少需要两只猫才能贴贴蹭头~');
        return;
      }
      if (this.activeFight) this._breakUpFight();
      this._startCuddle(this.cats[0], this.cats[1]);
    }

    /** 🐾 触发双猫满屋互相追逐（你追我赶 + 拍到互换角色！） */
    triggerPlayChase() {
      const ok = this.cats.filter((c) => c.state !== 'at_vet' && c.state !== 'stress' && c.state !== 'fight');
      if (ok.length < 2) {
        this.toast('至少需要两只猫才能玩你追我赶哦~');
        return;
      }
      if (this.activeFight) this._breakUpFight();
      const chaser = ok[0];
      const runner = ok[1];
      this._startPlayChase(chaser, runner);
      this.toast(`🐾 ${chaser.name} 和 ${runner.name} 玩起你追我赶啦！拍到对方还会互换角色哦~`);
    }

    handleCanvasTap(pxX, pxY) {
      // 1. 优先检查是否在劝架（对峙老吴 / 烟雾团 / 嚼口香糖 三个阶段都可点它们劝架！）
      if (this.activeFight) {
        const f = this.activeFight;
        if (dist(pxX, pxY, f.x + 5, f.y - 2) <= 28) {
          this._breakUpFight();
          return;
        }
      }

      // 1.2 检查是否点到室内乱飞的小鸟 / 飞虫 / 地板小爬虫（直接打死或赶走！）
      if (Array.isArray(this.indoorCritters) && this.indoorCritters.length > 0) {
        for (let i = this.indoorCritters.length - 1; i >= 0; i--) {
          const cr = this.indoorCritters[i];
          const cy = cr.y - (cr.z || 0);
          if (dist(pxX, pxY, cr.x + 2, cy) <= 15) {
            this.hitIndoorCritter(cr.id);
            return;
          }
        }
      }

      // 1.5 检查是否点到钻进床底/沙发底的电动小老鼠（掏出来继续跑！）
      const L = this.furnitureLayout || this._makeDefaultLayout();
      const sofaP = L.sofa || { x: 8, y: 84 };
      const bedP = L.cozyBed || { x: 58, y: 86 };
      const boxP = L.cardboardBox || { x: 12, y: 156 };
      const heatP = L.heater || { x: 48, y: 172 };
      const acP = L.airCon || { x: 100, y: 10 };
      const foodP = L.foodBowl || { x: 110, y: 127 };
      const waterP = L.waterBowl || { x: 110, y: 153 };

      if (this.rcMouse.active && this.rcMouse.stuckUnder) {
        const hitBed = this.rcMouse.stuckUnder === 'bed' && pxX >= bedP.x - 2 && pxX <= bedP.x + 38 && pxY >= 102 && pxY <= 126;
        const hitSofa = this.rcMouse.stuckUnder === 'sofa' && pxX >= sofaP.x && pxX <= sofaP.x + 46 && pxY >= 102 && pxY <= 126;
        const hitDirect = dist(pxX, pxY, this.rcMouse.x, this.rcMouse.y) <= 18;
        if (hitBed || hitSofa || hitDirect) {
          this.pokeOutRcMouse();
          return;
        }
      }

      // 1.6 检查是否点到摇晃的纸箱（新猫应激躲箱内优先安抚！普通猫藏箱内直接赶出！）
      const stressBoxCat = this.cats.find((c) => c.state === 'stress' && c.spotId === 'cardboardBox');
      if (stressBoxCat && pxX >= boxP.x - 3 && pxX <= boxP.x + 29 && pxY >= boxP.y - 4 && pxY <= boxP.y + 20) {
        this._petCat(stressBoxCat);
        return;
      }
      const boxHider = this.cats.find((c) => c.state === 'hide_box');
      if (boxHider && pxX >= boxP.x - 3 && pxX <= boxP.x + 29 && pxY >= boxP.y - 4 && pxY <= boxP.y + 20) {
        this.shooHidingCat(boxHider);
        return;
      }
      const underSofaHider = this.cats.find((c) => c.state === 'hide_under' && c.spotId === 'underSofa');
      if (underSofaHider && pxX >= sofaP.x && pxX <= sofaP.x + 46 && pxY >= 102 && pxY <= 122) {
        this.shooHidingCat(underSofaHider);
        return;
      }
      const underBedHider = this.cats.find((c) => c.state === 'hide_under' && c.spotId === 'underBed');
      if (underBedHider && pxX >= bedP.x - 2 && pxX <= bedP.x + 38 && pxY >= 102 && pxY <= 122) {
        this.shooHidingCat(underBedHider);
        return;
      }

      // 1.7 检查是否点到躲在家具后探出半个脑袋偷看的猫（被抓包跳出来！）
      for (const peeker of this.cats) {
        if (peeker.state !== 'peek_behind') continue;
        if (dist(pxX, pxY, peeker.x + 2, peeker.y + 2) <= 13) {
          this._bustPeekingCat(peeker);
          return;
        }
      }

      // 2. 检查是否点到猫猫（按 2.5D 前景→后景、高台→低台严格排序，跳过住院/溜走不在家或藏进暗处的猫）
      const sorted = [...this.cats].sort((a, b) => (b.y - a.y) || ((b.z || 0) - (a.z || 0)));
      for (const cat of sorted) {
        if (cat.state === 'at_vet' || cat.state === 'escaped' || cat.state === 'hide_box' || cat.state === 'hide_under' || cat.state === 'peek_behind' || (cat.state === 'stress' && cat.spotId === 'cardboardBox')) continue;
        const cy = cat.y - cat.z;
        if (pxX >= cat.x - 4 && pxX <= cat.x + 16 && pxY >= cy - 5 && pxY <= cy + 12) {
          if (cat.state === 'window_danger') {
            this.rescueDangerCat(cat);
          } else {
            this._petCat(cat);
          }
          return;
        }
      }

      // 3. 检查是否点到地板浮毛团或地板脏污（单点可清理；或推荐用洗脱一体机畅快拖拽洗地！）
      for (const fur of this.furballs) {
        if (dist(pxX, pxY, fur.x + 2, fur.y + 1) <= 10) {
          this.brushAndSweepFur(fur.id);
          return;
        }
      }
      for (const st of this.floorStains || []) {
        if (dist(pxX, pxY, st.x + 2, st.y + 1) <= 11) {
          if (st.underFurn && !this.furniture.wetDryVac) {
            this.toast('🧼 这块脏污藏在家具底下，手够不到啦！去商店「🧴 日用」买无线洗脱一体机即可探底洗净~');
            return;
          }
          this.cleanAtPoint(st.x + 2, st.y + 1, 'mop');
          return;
        }
      }
      // 3.0b 🌧️ 检查是否点到室内雨水积水（点击顺手擦干地面雨水！）
      for (let i = (this.rainPuddles || []).length - 1; i >= 0; i--) {
        const rp = this.rainPuddles[i];
        if (dist(pxX, pxY, rp.x, rp.y) <= (rp.r || 5) + 6) {
          this.rainPuddles.splice(i, 1);
          if (Audio.water) Audio.water();
          else Audio.brush();
          this._spawnSparkles(rp.x, rp.y, 6);
          this.spawnFloatingText(rp.x, rp.y - 8, '🧻 擦干地面雨水!', '#90e0ef');
          return;
        }
      }
      // 3.1 检查是否点到任意智能扫地机器人本体（被挡住时一键抱回充电座，有猫骑乘时撸猫，否则启停！）
      if (this.furniture.robotVac) {
        const list = (this.robotVacs && this.robotVacs.length > 0) ? this.robotVacs : [this.robotVac];
        const hitVac = list.find((rv) => rv && this.getDockForRobot(rv) && dist(pxX, pxY, rv.x, rv.y) <= 11);
        if (hitVac) {
          const rider = hitVac.riderCatId ? this.cats.find((c) => c.id === hitVac.riderCatId) : null;
          if (hitVac.mode === 'stuck') {
            this.manualReturnRobotVac(hitVac.id);
          } else if (rider) {
            this._petCat(rider);
          } else {
            this.toggleRobotVac(null, hitVac.id);
          }
          return;
        }
        // 3.1b 🔌 V0.8.5 点击扫地机靠墙充电基座（含墙面插座区域）：一键召回对应扫地机回座充电！
        const hitDock = this.getAllFurnitureItems().find((f) =>
          f.kind === 'robotDock' &&
          pxX >= f.x - 4 && pxX <= f.x + f.w + 4 &&
          pxY >= f.y - 12 && pxY <= f.y + f.h + 4
        );
        if (hitDock) {
          this.recallRobotVacByDock(hitDock.id);
          return;
        }
      }

      // 3.2 检查是否点到被打翻在地上的水杯（捡回 +4💰）
      if (this.shelfCup.fallen && dist(pxX, pxY, this.shelfCup.x, this.shelfCup.y) <= 11) {
        this.pickUpShelfCup();
        return;
      }

      // 3.2b 🎹 V0.8.8 检查是否点到「迷你像素钢琴」→ 弹出可交互弹奏的像素钢琴窗口！
      if (this.furniture.miniPiano) {
        const hitPiano = this.getAllFurnitureItems().find((f) =>
          f.kind === 'miniPiano' &&
          pxX >= f.x - 3 && pxX <= f.x + f.w + 3 &&
          pxY >= f.y - 5 && pxY <= f.y + f.h + 4
        );
        if (hitPiano) {
          if (Audio.click) Audio.click();
          if (typeof this.onOpenPianoModal === 'function') {
            this.onOpenPianoModal(hitPiano.id);
          } else {
            this.playPianoKey(hitPiano.id, Math.floor(Math.random() * 13));
          }
          return;
        }
      }

      // 3.3 检查是否点到任意窗户或窗帘（点击破洞纱窗进修补；点击窗帘拉开/关闭；点击玻璃推开/关闭窗户！）
      const winXs = this.getWindowXs();
      for (const wx of winXs) {
        // 普通纱窗抓破冒红 ! 时，点破洞感叹号直接进「商店 - 🔧 修补」！
        if ((this.isNylonScreenTorn() || this.isCurtainTorn()) && pxX >= wx + 10 && pxX <= wx + 36 && pxY >= 4 && pxY <= 22) {
          if (Audio.click) Audio.click();
          if (typeof this.onOpenShopTab === 'function') this.onOpenShopTab('repair');
          return;
        }
        if (pxX >= wx - 7 && pxX <= wx + 53 && pxY >= 10 && pxY <= 58) {
          if (!this.curtainClosed) {
            if (pxX <= wx + 7 || pxX >= wx + 39) {
              if (this.isCurtainTorn() && typeof this.onOpenShopTab === 'function') {
                if (Audio.click) Audio.click();
                this.onOpenShopTab('repair');
                return;
              }
              this.toggleCurtain();
              return;
            }
            if (pxY >= 14 && pxY <= 52) {
              if (this.isNylonScreenTorn() && typeof this.onOpenShopTab === 'function') {
                if (Audio.click) Audio.click();
                this.onOpenShopTab('repair');
                return;
              }
              this.toggleWindow();
              return;
            }
          } else {
            if (pxY >= 51 && pxY <= 58) {
              this.toggleWindow();
              return;
            }
            this.toggleCurtain();
            return;
          }
        }
      }

      // 3.4 检查是否点到任意有破损（耐久 < 98%）的家具 → 直接跳转「商店 - 🔧 修补」界面！（耐久 <= 12% 时额外在画布上方闪烁红感叹号 !）
      const allFurnCheck = this.getAllFurnitureItems();
      for (const f of allFurnCheck) {
        let durKey = null;
        if (f.kind === 'sofa') durKey = 'sofa';
        else if (f.kind === 'catTree') durKey = 'tree';
        else if (f.kind === 'cozyBed') durKey = 'bed';
        else if (f.kind === 'cactusScratcher') durKey = 'cactus';
        if (!durKey) continue;
        const dVal = (this.durability && typeof this.durability[durKey] === 'number') ? this.durability[durKey] : 100;
        const padTop = dVal <= 12 ? 18 : 2;
        if (dVal < 98 && pxX >= f.x - 4 && pxX <= f.x + f.w + 4 && pxY >= f.y - padTop && pxY <= f.y + f.h + 4) {
          if (Audio.click) Audio.click();
          if (typeof this.onOpenShopTab === 'function') {
            this.onOpenShopTab('repair');
          } else {
            this.toast('🔧 这件家具已经有破损啦！快去商店「🔧 修补」专区翻新吧~');
          }
          return;
        }
      }

      // 3.5~6 检查是否点到任意暖炉 / 空调 / 猫砂盆 / 猫粮碗 / 水碗（完整支持基础件 + 所有加购额外家具！）
      const allFurn = this.getAllFurnitureItems();
      for (const f of allFurn) {
        if (f.kind === 'heater' && pxX >= f.x - 4 && pxX <= f.x + 20 && pxY >= f.y - 4 && pxY <= f.y + 18) {
          this.toggleHeater();
          return;
        }
        if (f.kind === 'airCon' && pxX >= f.x - 2 && pxX <= f.x + 38 && pxY >= f.y - 2 && pxY <= f.y + 16) {
          this.toggleAirCon();
          return;
        }
        if ((f.kind === 'litterBox' || f.kind === 'smartLitter') && pxX >= f.x - 2 && pxX <= f.x + f.w + 2 && pxY >= f.y - 12 && pxY <= f.y + f.h + 3) {
          const boxLit = this.getBoxLitter ? this.getBoxLitter(f.id) : (this.litter || 0);
          if (f.kind === 'smartLitter') {
            if (boxLit <= 0) {
              if ((this.inventory.litterBags || 0) > 0) this.pourLitter();
              else this.quickBuyAndPourLitter();
              return;
            }
            const inside = this.cats.filter((c) => (c.state === 'poop' || c.state === 'bury') && c.inSmartLitterId === f.id);
            if (inside.length > 0) {
              this.toast(`🛸 智能猫砂机使用中（${inside.length}/2）：${inside.map((c) => c.name).join('、')} 正在如厕~`);
              return;
            }
          }
          if (this.poops.length > 0) {
            this.scoopPoop();
          } else if (boxLit < 95 || (this.litter || 0) < 95) {
            if ((this.inventory.litterBags || 0) > 0) {
              this.pourLitter();
            } else {
              this.quickBuyAndPourLitter();
            }
          } else {
            this.toast(f.kind === 'smartLitter' ? '🛸 智能猫砂机绿灯待机中，猫砂充足（100%）！' : '猫砂盆干干净净，猫砂也很充足（100%）！');
          }
          return;
        }
        if (f.kind === 'autoFeeder' && pxX >= f.x - 6 && pxX <= f.x + f.w + 6 && pxY >= f.y - 14 && pxY <= f.y + f.h + 4) {
          this.refillAutoFeeder();
          return;
        }
        if (f.kind === 'foodBowl' && pxX >= f.x - 6 && pxX <= f.x + f.w + 6 && pxY >= f.y - 8 && pxY <= f.y + f.h + 4) {
          this.refillFood();
          return;
        }
        if (f.kind === 'waterFountain' && pxX >= f.x - 6 && pxX <= f.x + 22 && pxY >= f.y - 16 && pxY <= f.y + 12) {
          this.refillWaterFountain();
          return;
        }
        if (f.kind === 'waterBowl' && pxX >= f.x - 6 && pxX <= f.x + 22 && pxY >= f.y - 10 && pxY <= f.y + 12) {
          this.refillWater();
          return;
        }
      }
    }

    updateWandPos(pxX, pxY, isActive) {
      this.wandPos.x = clamp(pxX, 8, this.getWorldWidth() - 8);
      this.wandPos.y = clamp(pxY, 12, C.HEIGHT - 8);
      this.wandPos.active = isActive;
    }

    _getAllHighPerchIds() {
      const ids = [
        ...this._getSpotIdsByRole('sofa'),
        ...this._getSpotIdsByRole('bed'),
        ...this._getSpotIdsByRole('treeMid'),
        ...this._getSpotIdsByRole('treeTop'),
        ...this._getSpotIdsByRole('tableTop'),
        ...this._getSpotIdsByRole('bookshelfTop'),
        ...this._getSpotIdsByRole('hammock'),
        'windowSill', 'wallShelf',
      ];
      if (this.houseLevel >= 1 && C.SPOTS.windowSill2) ids.push('windowSill2');
      if (this.houseLevel >= 2 && C.SPOTS.windowSill3) ids.push('windowSill3', 'catwalkL', 'catwalkR');
      return ids;
    }

    _findWandTargetSpot(wx, wy, cat) {
      const candidates = [...this._getAllHighPerchIds(), 'cardboardBox'];
      let best = null;
      let bestDist = 36;
      for (const id of candidates) {
        const sp = C.SPOTS[id];
        if (!sp) continue;
        const visualX = sp.x + 6;
        const visualY = sp.y - sp.z + 4;
        const d = dist(wx, wy, visualX, visualY);
        if (d < bestDist && !this._isSpotOccupied(id, cat.id)) {
          bestDist = d;
          best = sp;
        }
      }
      // 逗猫棒举在高处 (wy < 92) 且最高点未命中或已被占时，依次优先找附近最高空位，其次找下方沙发/大床/爬架中层抢占制高点！
      if (!best && wy < 92) {
        const tiers = wy < 62
          ? [
              ['wallShelf', 'windowSill', 'treeTop'],
              ['sofaLeft', 'sofaRight', 'treeMid', ...(this.furniture.cozyBed ? ['bedLeft', 'bedRight'] : [])],
            ]
          : [
              ['sofaLeft', 'sofaRight', 'treeMid', ...(this.furniture.cozyBed ? ['bedLeft', 'bedRight'] : [])],
            ];
        for (const group of tiers) {
          let bestXDist = 54;
          for (const id of group) {
            const sp = C.SPOTS[id];
            if (!sp || this._isSpotOccupied(id, cat.id)) continue;
            const dx = Math.abs(wx - (sp.x + 6));
            if (dx < bestXDist) {
              bestXDist = dx;
              best = sp;
            }
          }
          if (best) break;
        }
      }
      return best;
    }

    /** 🪜 计算逗猫棒高空「阶梯跳板」二段路径（经沙发→壁挂架、经大床/沙发→窗台、经中层→猫爬架顶！） */
    _buildClimbPath(cat, finalSpot) {
      if (!finalSpot || (cat.z || 0) >= 10) return [finalSpot];
      const pickFree = (ids) => {
        for (const id of ids) {
          if (C.SPOTS[id] && !this._isSpotOccupied(id, cat.id)) return C.SPOTS[id];
        }
        return C.SPOTS[ids[0]] || null;
      };
      if (finalSpot.id === 'wallShelf') {
        const step = pickFree(['sofaLeft', 'sofaRight']);
        return step ? [step, finalSpot] : [finalSpot];
      }
      if (finalSpot.id === 'windowSill') {
        const stepIds = this.furniture.cozyBed ? ['bedLeft', 'bedRight', 'sofaRight'] : ['sofaRight', 'sofaLeft'];
        const step = pickFree(stepIds);
        return step ? [step, finalSpot] : [finalSpot];
      }
      if (finalSpot.id === 'treeTop') {
        const step = pickFree(['treeMid']);
        return step ? [step, finalSpot] : [finalSpot];
      }
      return [finalSpot];
    }

    _startLadderClimb(cat, finalSpot, nextState = 'chase') {
      const path = this._buildClimbPath(cat, finalSpot);
      if (path.length >= 2) {
        cat.climbQueue = { remaining: path.slice(1), nextState, finalId: finalSpot.id };
        this._goToSpot(cat, path[0], 'climb_step', 15);
      } else {
        cat.climbQueue = null;
        this._goToSpot(cat, finalSpot, nextState, 16);
      }
    }

    /** 👀 派猫偷偷躲到家具(鱼缸/纸箱/沙发/大床)后面探出半个脑袋暗中观察！ */
    _sendCatToPeek(cat, forcedSpot = null) {
      const valid = (C.PEEK_SPOTS || []).filter((p) =>
        (!p.reqFurniture || this.furniture[p.reqFurniture]) && !this._isSpotOccupied(p.id, cat.id)
      );
      const chosen = forcedSpot || (valid.length > 0 ? pick(valid) : null);
      if (!chosen) return false;
      cat.peekSide = chosen.side || 1;
      cat.peekSortY = chosen.sortY;
      this._goToSpot(cat, { id: chosen.id, x: chosen.x, y: chosen.y, z: 0 }, 'peek_behind', 12);
      return true;
    }

    /** 😳 点击家具后探出半个脑袋的偷看猫：被你抓包原地蹦出来！ */
    _bustPeekingCat(cat) {
      if (!cat) return;
      this._releaseSpot(cat);
      const land = this._pickClearFloorPoint(cat.x + (cat.peekSide || 1) * 14, Math.max(cat.y + 8, 126), 12, 8, cat.id);
      this._startJump(cat, land, 'sit', 13, null, { skipPrep: true, forceSuccess: true });
      cat.mood = clamp(cat.mood + 8, 0, 100);
      cat.affection = clamp(cat.affection + 3, 0, 100);
      this.selectedCatId = cat.id;
      this.inspectTimer = 4.2;
      Audio.meow(cat.pitch, 'happy');
      this._spawnHearts(land.x + 6, land.y - 6, 3);
      this.spawnFloatingText(land.x + 6, land.y - 12, `😳 ${cat.name}: 被发现偷看啦!`, '#ffe6a7');
      this.toast(`👀 抓包成功！躲在家具后偷看的 ${cat.name} 尴尬蹦出来啦~`);
      this._notifyUI();
    }

    triggerPeekBehind() {
      const cat = this.cats.find((c) => c.state !== 'fight' && c.state !== 'jump' && c.state !== 'at_vet' && c.state !== 'stress') || this.cats[0];
      if (!cat) return;
      if (this._sendCatToPeek(cat)) {
        this.toast(`👀 ${cat.name} 悄悄躲到家具后面探出半个脑袋偷看你啦！点它的小脑袋抓包~`);
      } else {
        this.toast('家具后面都已经藏满偷看猫啦！');
      }
    }

    _petCat(cat) {
      this.selectedCatId = cat.id;
      this.inspectTimer = 6.0;
      cat.squash = 0.28;
      Platform.vibrateShort();

      // 生病中的猫：提示买对应药物治疗或去宠物医院
      if (cat.sick) {
        Audio.sneeze();
        const medName = cat.sick === 'hairball'
          ? '🌿 草本化毛膏'
          : (cat.sick === 'parasite' ? '🐛 医院驱虫' : '💊 猫咪常备药');
        const reason = cat.sick === 'hairball'
          ? '误食毛球得了毛球症'
          : (cat.sick === 'parasite' ? '肚子有寄生虫不适' : (cat.sick === 'stomach' ? '乱吃虫子闹肚子生病' : '着凉感冒打喷嚏'));
        this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `🤒 需要${medName}`, '#95d5b2');
        this.toast(`🤒 ${cat.name} ${reason}啦！去「🏥 医院」治疗/驱虫，或去商店买 ${medName} 吧！`);
        this._notifyUI();
        return;
      }

      // 🍼 新生小奶猫被撸：软糯小奶喵特别互动
      if (cat.isBaby) {
        cat.mood = clamp(cat.mood + 10, 0, 100);
        cat.affection = clamp(cat.affection + 3, 0, 100);
        if (Audio.kittenMeow) Audio.kittenMeow();
        else Audio.meow(1.35, 'happy');
        this._setBubble(cat, 'heart', 2.4);
        this._spawnHearts(cat.x + 5, cat.y - cat.z - 5, 3);
        const tip = cat.litterTrained ? '🍼 奶咪呼噜呼噜~' : '🍼 软萌小奶猫喵呜~';
        this.spawnFloatingText(cat.x + 5, cat.y - cat.z - 11, tip, '#ffb3c6');
        this.stats.totalPets += 1;
        this._notifyUI();
        return;
      }

      // 🤰 孕期母猫被轻抚：温柔摸摸孕肚，提示待产剩余秒数！
      if (cat.pregnant) {
        cat.mood = clamp(cat.mood + 10, 0, 100);
        cat.affection = clamp(cat.affection + 2, 0, 100);
        Audio.purr();
        this._setBubble(cat, 'pregnant', 3.0);
        this._spawnHearts(cat.x + 6, cat.y - cat.z - 6, 4);
        this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `🤰 轻抚孕肚~ 距生娃 ${Math.ceil(cat.pregnant.timer || 0)}s`, '#ff8fab');
        this.stats.totalPets += 1;
        this._notifyUI();
        return;
      }

      // 极度生气时被硬撸：直接炸毛哈气警告！（机器猫脾气超级好，绝不会哈气！）
      if (cat.mood < 28 && cat.state !== 'hiss' && !(cat.breedMeta && cat.breedMeta.specialDora)) {
        cat.state = 'hiss';
        cat.stateTimer = 3.2;
        Audio.hiss();
        this._setBubble(cat, 'angry', 3.0);
        this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '😾 哈——!! 别烦我!', '#ff5e7e');
        this._notifyUI();
        return;
      }

      // 新猫应激期（躲在纸箱里发抖）：轻抚纸箱安抚，降低应激值直到开心钻出纸箱！
      if (cat.state === 'stress') {
        cat.stressLevel = Math.max(0, (cat.stressLevel || 0) - 38);
        cat.affection = clamp(cat.affection + 5, 0, 100);
        if (cat.stressLevel <= 0) {
          this._releaseSpot(cat);
          this._startJump(cat, { x: 46, y: 158, z: 0 }, 'sit', 13, null, { skipPrep: true, forceSuccess: true });
          this._setBubble(cat, 'heart', 2.4);
          Audio.meow(cat.pitch, 'happy');
          this._spawnHearts(cat.x + 6, cat.y - 6, 5);
          this.spawnFloatingText(cat.x + 6, cat.y - 12, `✨ ${cat.name}适应新家钻出纸箱啦!`, '#72efdd');
          this.toast(`💕 ${this.getDisplayName(cat)} 已经彻底放松，从纸箱里钻出来融入猫窝啦！`);
        } else {
          Audio.meow(cat.pitch, 'stress');
          this._spawnHearts(cat.x + 6, cat.y - 5, 2);
          this.spawnFloatingText(cat.x + 6, cat.y - 10, `📦 轻抚纸箱安抚中…`, '#72efdd');
        }
        this.save();
        this._notifyUI();
        return;
      }

      // 躺倒露肚皮被撸：超治愈专属“揉软软肚皮”奖励！
      if (cat.state === 'belly_up') {
        Audio.purr();
        const callName = cat.nickname || cat.name;
        const bonus = 5;
        this.coins += bonus;
        cat.affection = clamp(cat.affection + 5, 0, 100);
        cat.mood = 100;
        this._spawnHearts(cat.x + 6, cat.y - cat.z - 5, 4);
        this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 10, `揉${callName}软肚皮 +${bonus}`, '#ff8fab');
        this.save();
        this._notifyUI();
        return;
      }

      if (cat.state === 'sleep') {
        Audio.purr();
        this._spawnHearts(cat.x + 5, cat.y - cat.z - 4, 2);
        this.spawnFloatingText(cat.x + 5, cat.y - cat.z - 8, '呼噜噜~', '#ff8fab');
        cat.affection = clamp(cat.affection + 2, 0, 100);
        this._notifyUI();
        return;
      }

      if (cat.petCd > 0) {
        Audio.purr();
        this._spawnHearts(cat.x + 5, cat.y - cat.z - 4, 1);
        this._notifyUI();
        return;
      }

      const mod = cat.mbtiMod;
      cat.petCd = C.PET_COOLDOWN;
      cat.mood = clamp(cat.mood + 10, 0, 100);
      cat.affection = clamp(cat.affection + Math.round(4 * mod.petAffectionMult), 0, 100);
      this.stats.totalPets += 1;

      Audio.meow(cat.pitch, cat.mood < 42 ? 'angry' : 'happy');
      this._setBubble(cat, 'heart', 1.6);
      this._spawnHearts(cat.x + 5, cat.y - cat.z - 5, mod.isF ? 4 : 3);

      // 撸猫时亲切喊小名或大名；MBTI 影响回馈
      const callName = cat.nickname && Math.random() < 0.6 ? cat.nickname : cat.name;
      if (Math.random() < mod.petCoinChance) {
        const isTsundereMelt = !mod.isF && cat.affection >= 45;
        const bonus = isTsundereMelt ? Math.floor(rand(4, 7)) : Math.floor(rand(2, 5));
        this.coins += bonus;
        const text = isTsundereMelt ? `${callName}傲娇松口 +${bonus}` : `${callName}开心 +${bonus}`;
        this.spawnFloatingText(cat.x + 5, cat.y - cat.z - 10, text, '#ffd166');
      } else {
        this.spawnFloatingText(cat.x + 5, cat.y - cat.z - 10, `${callName} ♥`, '#ff8fab');
      }

      // 撸猫后猫可能停下来享受，或顺便舔毛理顺被摸乱的毛（机器猫不舔毛，开心坐着笑！）
      if (cat.state === 'wander') {
        cat.state = (Math.random() < 0.35 && !(cat.breedMeta && cat.breedMeta.specialDora)) ? 'groom' : 'sit';
        cat.stateTimer = 3.8;
      }

      // 💕 争宠行为：附近高好感/粘人 E/F 型猫看到你在撸别的猫，有概率吃醋跑过来往你手边挤！
      if (cat.z < 1 && this.cats.length >= 2 && Math.random() < 0.32) {
        const jealous = this.cats.find((o) =>
          o.id !== cat.id &&
          o.z < 1 &&
          !(o.breedMeta && o.breedMeta.specialDora) &&
          (o.state === 'sit' || o.state === 'wander' || o.state === 'loaf') &&
          ((o.mbtiMod && (o.mbtiMod.isE || o.mbtiMod.isF)) || o.affection >= 45) &&
          dist(o.x, o.y, cat.x, cat.y) < 58
        );
        if (jealous) {
          jealous.state = 'wander';
          jealous.targetX = clamp(cat.x + (jealous.x < cat.x ? -10 : 10), C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 4);
          jealous.targetY = clamp(cat.y + 4, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
          jealous.intentConflict = 'attention';
          jealous.stateTimer = 4.5;
          this.spawnFloatingText(jealous.x + 6, jealous.y - 10, `💕 ${jealous.name}吃醋争宠!`, '#ff8fab');
        }
      }

      this.save();
      this._notifyUI();
    }

    // ============ 猫猫 AI 状态机核心 ============

    _isSpotOccupied(spotId, excludeCatId) {
      return this.cats.some((c) => c.id !== excludeCatId && c.spotId === spotId);
    }

    _releaseSpot(cat) {
      cat.spotId = null;
      cat.inSmartLitterId = null;
    }

    _setBubble(cat, type, dur = 2.0) {
      cat.bubble = type;
      cat.bubbleTimer = dur;
    }

    /** 计算猫咪起跳失手概率（体重过重 / 幼猫 / 老年猫跳高台更容易爪滑摔下来！罗小黑与露娜身手绝佳绝不爪滑！） */
    _calcJumpFailChance(cat, dz) {
      if (dz < 26) return 0;
      if (cat && cat.breedMeta && (cat.breedMeta.specialXiaohei || cat.breedMeta.specialLuna)) return 0;
      let chance = 0.05;
      const w = cat.weight || 4.2;
      if (w >= 7.5) chance += 0.30;
      else if (w >= 6.2) chance += 0.20;
      else if (w >= 5.5) chance += 0.10;
      if (cat.ageStage === 'kitten') chance += 0.16;
      else if (cat.ageStage === 'senior') chance += 0.20;
      if (dz >= 55) chance += 0.06;
      return clamp(chance, 0.04, 0.58);
    }

    _startJump(cat, dest, nextState, arc = 18, spotId = null, options = {}) {
      const dz = (dest.z || 0) - (cat.z || 0);
      // 面对比较高的地方（dz >= 26）：先触发半蹲压低前身 + 摇尾巴蓄力测距动作，再一跃而起！
      if (dz >= 26 && !options.skipPrep) {
        this._releaseSpot(cat);
        cat.state = 'jump_prep';
        cat.stateTimer = rand(0.78, 1.05);
        cat.dir = dest.x >= cat.x ? 1 : -1;
        cat.prepJump = {
          dest,
          nextState,
          arc,
          spotId,
          forceFail: Boolean(options.forceFail),
          forceSuccess: Boolean(options.forceSuccess),
        };
        return;
      }

      this._releaseSpot(cat);
      const willFail = options.forceFail
        ? true
        : options.forceSuccess
          ? false
          : (dz >= 26 && Math.random() < this._calcJumpFailChance(cat, dz));

      if (spotId && !willFail) cat.spotId = spotId;
      cat.state = 'jump';
      cat.dir = dest.x >= cat.x ? 1 : -1;
      const tx = willFail ? clamp(dest.x - cat.dir * 6, 14, 126) : dest.x;
      const tz = willFail ? Math.max(12, (dest.z || 0) - 6) : (dest.z || 0);
      cat.jump = {
        sx: cat.x, sy: cat.y, sz: cat.z,
        tx, ty: dest.y, tz,
        t: 0,
        dur: clamp(0.42 + dist(cat.x, cat.y, dest.x, dest.y) / 220, 0.42, 0.72),
        arc,
        nextState,
        failLedge: willFail,
        vaultResume: options.vaultResume || null,
      };
      Audio.jump();
    }

    /**
     * 统一 2.5D 地板立式家具「真实脚底接地投影占地框」（以猫坐标 x, y 计，猫脚在 y+9）：
     * - 鱼缸(fishTank) 为高大玻璃柜，不可跨跳(jumpable:false)，只允许绕后被遮挡或绕前走过！
     * - 纸箱/暖炉/猫粮碗/饮水机/猫砂盆 均为低矮地面物件(jumpable:true)，猫路过时会自动优雅绕开或帅气一跃跳过去！
     */
    _getFloorObstacles(cat = null) {
      const obs = [];
      const goingToPeek = cat && (
        cat.state === 'peek_behind' ||
        (cat.pendingFloorGoal && cat.pendingFloorGoal.nextState === 'peek_behind')
      );
      const goingToBox = cat && (
        cat.spotId === 'cardboardBox' ||
        (cat.spotId && String(cat.spotId).endsWith('_box')) ||
        cat.state === 'hide_box' ||
        cat.state === 'stress' ||
        goingToPeek ||
        (cat.pendingFloorGoal && (cat.pendingFloorGoal.spotId === 'cardboardBox' || String(cat.pendingFloorGoal.spotId || '').endsWith('_box')))
      );
      const usingFood = cat && (
        cat.state === 'eat' || cat.state === 'bury_food' || cat.state === 'beg' ||
        (cat.spotId && (String(cat.spotId).startsWith('food_') || String(cat.spotId).startsWith('ef_foodBowl_'))) ||
        (cat.pendingFloorGoal && cat.pendingFloorGoal.nextState === 'eat')
      );
      const usingWater = cat && (
        cat.state === 'drink' ||
        (cat.spotId && (String(cat.spotId).startsWith('water_') || String(cat.spotId).startsWith('ef_waterBowl_'))) ||
        (cat.pendingFloorGoal && cat.pendingFloorGoal.nextState === 'drink')
      );
      const usingLitter = cat && (
        cat.state === 'poop' || cat.state === 'bury' ||
        cat.spotId === 'litter_0' || cat.spotId === 'litterBox' ||
        (cat.spotId && String(cat.spotId).startsWith('ef_litterBox_')) ||
        (cat.pendingFloorGoal && cat.pendingFloorGoal.nextState === 'poop')
      );

      for (const f of this.getAllFurnitureItems()) {
        if (f.kind === 'fishTank' && !goingToPeek) {
          obs.push({ id: f.id, minX: f.x - 5, maxX: f.x + 18, minY: f.y + 7, maxY: f.y + 16, jumpable: false });
        } else if (f.kind === 'cardboardBox' && !goingToBox) {
          obs.push({ id: f.id, minX: f.x - 8, maxX: f.x + 27, minY: f.y - 3, maxY: f.y + 9, jumpable: true });
        } else if (f.kind === 'heater') {
          obs.push({ id: f.id, minX: f.x - 7, maxX: f.x + 15, minY: f.y - 3, maxY: f.y + 5, jumpable: true });
        } else if (f.kind === 'foodBowl' && !usingFood) {
          obs.push({ id: f.id, minX: f.x - 7, maxX: f.x + 15, minY: f.y - 7, maxY: f.y - 1, jumpable: true });
        } else if (f.kind === 'waterBowl' && !usingWater) {
          obs.push({ id: f.id, minX: f.x - 7, maxX: f.x + 15, minY: f.y - 7, maxY: f.y - 1, jumpable: true });
        } else if (f.kind === 'litterBox' && !usingLitter) {
          obs.push({ id: f.id, minX: f.x - 7, maxX: f.x + 27, minY: f.y - 7, maxY: f.y + 8, jumpable: true });
        } else if (f.kind === 'table') {
          // 🪵 V0.8.4 原木小餐桌下方真镂空！猫猫可以直接从桌底腿间自由穿行，露出一截小脚丫与圆肚皮！
        } else if (f.kind === 'retroTv' && !(cat && cat.state === 'watch_tv')) {
          obs.push({ id: f.id, minX: f.x - 5, maxX: f.x + 21, minY: f.y + 5, maxY: f.y + 16, jumpable: false });
        } else if (f.kind === 'catWheel' && !(cat && (cat.state === 'run_wheel' || (cat.pendingFloorGoal && cat.pendingFloorGoal.nextState === 'run_wheel') || (cat.pendingJump && cat.pendingJump.nextState === 'run_wheel')))) {
          obs.push({ id: f.id, minX: f.x - 4, maxX: f.x + 24, minY: f.y + 8, maxY: f.y + 20, jumpable: false });
        } else if (f.kind === 'plantStand' && !goingToPeek) {
          obs.push({ id: f.id, minX: f.x - 5, maxX: f.x + 15, minY: f.y + 6, maxY: f.y + 16, jumpable: false });
        } else if (f.kind === 'smartLitter' && !usingLitter) {
          obs.push({ id: f.id, minX: f.x - 5, maxX: f.x + 21, minY: f.y + 2, maxY: f.y + 14, jumpable: true });
        } else if (f.kind === 'autoFeeder' && !usingFood) {
          obs.push({ id: f.id, minX: f.x - 4, maxX: f.x + 13, minY: f.y + 2, maxY: f.y + 12, jumpable: true });
        }
      }
      return obs;
    }

    /** 判断地板坐标是否撞进实心立式家具脚底占地 */
    _isBlockedByFurniture(x, y, cat = null) {
      const obsList = this._getFloorObstacles(cat);
      for (const o of obsList) {
        if (x >= o.minX && x <= o.maxX && y >= o.minY && y <= o.maxY) return true;
      }
      return false;
    }

    /**
     * 🐾 真实猫咪遇家具行为：先预判前方是否挡路——
     * - 低矮家具(纸箱/暖炉/碗盆/猫砂盆)挡在路中间时，有概率敏捷一跃直接「跳过去」并无缝继续赶路；
     * - 高大家具(鱼缸)或选择贴地走时，平滑切向「绕开」家具边缘，绝不硬撞穿模！
     */
    _steerOrVaultFurniture(cat, vx, vy, spd, targetX, targetY) {
      const vLen = Math.sqrt(vx * vx + vy * vy);
      if (vLen < 0.1) return { vx, vy, vaulted: false };
      const ux = vx / vLen;
      const uy = vy / vLen;
      const lookX = cat.x + ux * 9;
      const lookY = cat.y + uy * 9;
      const obsList = this._getFloorObstacles(cat);

      let outVx = vx;
      let outVy = vy;

      for (const o of obsList) {
        const pad = 2;
        const hitLook = lookX >= o.minX - pad && lookX <= o.maxX + pad && lookY >= o.minY - pad && lookY <= o.maxY + pad;
        const insideNow = cat.x >= o.minX - 1 && cat.x <= o.maxX + 1 && cat.y >= o.minY - 1 && cat.y <= o.maxY + 1;
        if (!hitLook && !insideNow) continue;

        // 1) 切向绕行预判 + 跑步遇过不去障碍时主动飞跃跨跳！（平常慢走一律贴地绕行绝不乱跳！）
        const cx = (o.minX + o.maxX) * 0.5;
        const cy = (o.minY + o.maxY) * 0.5;
        const rx = cat.x - cx;
        const ry = cat.y - cy;
        const rLen = Math.sqrt(rx * rx + ry * ry) || 1;
        const rnx = rx / rLen;
        const rny = ry / rLen;

        // 比较顺时针 / 逆时针两个切向，选更朝向目标且既不顶墙也不撞其他家具的一侧
        const t1x = -rny, t1y = rnx;
        const t2x = rny,  t2y = -rnx;
        const gdx = targetX - cat.x;
        const gdy = targetY - cat.y;
        const score1 = t1x * gdx + t1y * gdy;
        const score2 = t2x * gdx + t2y * gdy;
        const worldMaxX = Math.max(C.FLOOR_BOUNDS.maxX, this.getWorldWidth() - 16);
        const p1x = cat.x + t1x * 13;
        const p1y = cat.y + t1y * 13;
        const p2x = cat.x + t2x * 13;
        const p2y = cat.y + t2y * 13;
        const p1Ok = p1x >= C.FLOOR_BOUNDS.minX && p1x <= worldMaxX && p1y >= C.FLOOR_BOUNDS.minY && p1y <= C.FLOOR_BOUNDS.maxY && !this._isBlockedByFurniture(p1x, p1y, cat);
        const p2Ok = p2x >= C.FLOOR_BOUNDS.minX && p2x <= worldMaxX && p2y >= C.FLOOR_BOUNDS.minY && p2y <= C.FLOOR_BOUNDS.maxY && !this._isBlockedByFurniture(p2x, p2y, cat);

        // 🏃 猫咪在跑步状态遇见过不去/挡正前方的障碍物时，主动尝试一跃跳过去！
        const distToGoal = dist(cat.x, cat.y, targetX, targetY);
        const isRunning = (
          cat.state === 'zoomies' || cat.state === 'flee' ||
          cat.state === 'play_chase' || cat.state === 'play_run' ||
          cat.state === 'chase_mouse' || cat.state === 'chase_pursuit' || cat.state === 'chase_evade' ||
          spd >= 36
        );
        const blockedAround = (!p1Ok && !p2Ok) || ((!p1Ok || !p2Ok) && insideNow);
        const headOnBlocked = o.jumpable && (score1 * score2 < 0 || Math.abs(rnx * ux + rny * uy) > 0.72);
        const shouldAttemptJump = isRunning && (cat.vaultCd || 0) <= 0 && distToGoal > 16 && (blockedAround || headOnBlocked);
        if (shouldAttemptJump) {
          let land = null;
          for (let stepD = 16; stepD <= 46; stepD += 3) {
            const lx = cat.x + ux * stepD;
            const ly = cat.y + uy * stepD;
            if (lx < C.FLOOR_BOUNDS.minX + 2 || lx > worldMaxX - 2 || ly < C.FLOOR_BOUNDS.minY + 2 || ly > C.FLOOR_BOUNDS.maxY - 4) break;
            if (!this._isBlockedByFurniture(lx, ly, cat)) {
              land = { x: lx, y: ly, z: 0 };
              break;
            }
          }
          if (land) {
            cat.vaultCd = 2.6;
            const arcH = o.jumpable ? 14 : 21;
            this._startJump(cat, land, cat.state, arcH, null, {
              skipPrep: true,
              forceSuccess: true,
              vaultResume: {
                targetX,
                targetY,
                stateTimer: Math.max(cat.stateTimer || 3, 2.5),
              },
            });
            return { vx: 0, vy: 0, vaulted: true };
          }
          cat.vaultCd = 1.6;
        }

        const pick1 = p1Ok && (!p2Ok || score1 >= score2);
        const tx = pick1 ? t1x : t2x;
        const ty = pick1 ? t1y : t2y;

        const radialWeight = insideNow ? 1.15 : 0.55;
        outVx = (tx * 0.95 + rnx * radialWeight) * spd;
        outVy = (ty * 0.95 + rny * radialWeight) * spd;
      }

      return { vx: outVx, vy: outVy, vaulted: false };
    }

    /** 找到一个既不撞家具、又和其他地板猫保持充足间距的安全地板点 */
    _pickClearFloorPoint(baseX, baseY, spreadX = 36, spreadY = 24, excludeCatId = null) {
      let best = {
        x: clamp(baseX, C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 4),
        y: clamp(baseY, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6),
        z: 0,
      };
      let bestScore = -999;
      for (let attempt = 0; attempt < 10; attempt++) {
        const cx = clamp(baseX + rand(-spreadX, spreadX), C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 4);
        const cy = clamp(baseY + rand(-spreadY, spreadY), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
        if (this._isBlockedByFurniture(cx, cy)) continue;
        let minD = 999;
        for (const other of this.cats) {
          if (other.id === excludeCatId || other.z >= 1 || other.state === 'at_vet' || other.state === 'hide_box' || other.state === 'hide_under') continue;
          const d = dist(cx, cy, other.x, other.y);
          if (d < minD) minD = d;
        }
        if (minD >= 22) return { x: cx, y: cy, z: 0 };
        if (minD > bestScore) {
          bestScore = minD;
          best = { x: cx, y: cy, z: 0 };
        }
      }
      return best;
    }

    /** 🏡 全屋跨厅散步选点：房屋扩建后（Lv.2/Lv.3）主动引导猫猫往右侧新厅探索巡逻，偏向人少宽敞的区域！ */
    _pickRoamPoint(cat) {
      const worldW = this.getWorldWidth();
      if (this.houseLevel >= 1 && Math.random() < 0.62) {
        // 统计各厅猫数，优先挑人少的新厅或随机全屋漫步
        const wings = [{ min: 18, max: 132 }];
        if (worldW >= 240) wings.push({ min: 150, max: 226 });
        if (worldW >= 336) wings.push({ min: 246, max: 320 });
        const scored = wings.map((w) => {
          const cnt = this.cats.filter((c) => c.id !== cat.id && c.state !== 'at_vet' && c.x >= w.min - 8 && c.x <= w.max + 8).length;
          return { w, score: cnt + Math.random() * 1.4 };
        }).sort((a, b) => a.score - b.score);
        const targetWing = scored[0].w;
        const rx = rand(targetWing.min, targetWing.max);
        const ry = rand(C.FLOOR_BOUNDS.minY + 6, C.FLOOR_BOUNDS.maxY - 8);
        return this._pickClearFloorPoint(rx, ry, 20, 14, cat.id);
      }
      return this._pickClearFloorPoint(cat.x, cat.y, this.houseLevel >= 1 ? 68 : 38, 24, cat.id);
    }

    /** 计算当前高台正下方附近的自然落地地板点（禁止跨屏斜飞，且避开家具和地板上已有猫猫！） */
    _nearbyFloorPoint(x, y, excludeCatId = null) {
      return this._pickClearFloorPoint(x, Math.max(y + 12, C.FLOOR_BOUNDS.minY + 4), 18, 10, excludeCatId);
    }

    /**
     * 真实猫咪移动与跳跃寻路：
     * - 想上高台：先在地板走到家具下方附近（<= 32px）再起跳！
     * - 想下高台：先跳落到正下方附近地板，再走去目的地！
     * - 只有紧邻的高台之间（<= 42px，例如猫爬架中层↔顶层）才允许直接凌空横跳！
     */
    _goToSpot(cat, destSpot, nextState, arc = 14) {
      cat.pendingAction = null;
      cat.pendingJump = null;
      cat.pendingWalkGoal = null;
      cat.pendingFloorGoal = null;

      const d = dist(cat.x, cat.y, destSpot.x, destSpot.y);

      // 情况 1：猫目前在高台上
      if (cat.z > 0.5) {
        // 紧邻高台之间允许帅气短距直跳（如猫爬架中层↔顶层、沙发↔壁挂架）
        if (destSpot.z > 0.5 && d <= 42) {
          this._startJump(cat, destSpot, nextState, Math.min(18, arc), destSpot.id);
          return;
        }
        // 否则必须先跳落到当前家具正下方附近地板，落地后再走过去！
        const land = this._nearbyFloorPoint(cat.x, cat.y);
        cat.pendingWalkGoal = { destSpot, nextState, arc };
        this._startJump(cat, land, 'wander', 10, null);
        return;
      }

      // 情况 2：猫已经在地板上
      if (destSpot.z <= 0.5) {
        // 目的地也在地板上：优雅走过去，绝不飞着过去！（按实际跨厅距离动态给足行走时间！）
        this._releaseSpot(cat);
        cat.z = 0;
        cat.state = 'wander';
        cat.targetX = destSpot.x;
        cat.targetY = destSpot.y;
        cat.pendingFloorGoal = { nextState, spotId: destSpot.id, x: destSpot.x, y: destSpot.y };
        cat.stateTimer = Math.max(12, d / 12 + 5);
        return;
      }

      // 目的地是高台：靠近了再起跳，太远就先走到家具脚下！
      if (d <= 34) {
        this._startJump(cat, destSpot, nextState, Math.min(18, arc), destSpot.id);
      } else {
        this._releaseSpot(cat);
        cat.z = 0;
        cat.state = 'wander';
        cat.targetX = clamp(destSpot.x + rand(-8, 8), C.FLOOR_BOUNDS.minX + 2, C.FLOOR_BOUNDS.maxX - 2);
        cat.targetY = clamp(Math.max(destSpot.y + 10, C.FLOOR_BOUNDS.minY + 2), C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY - 4);
        cat.pendingJump = { dest: destSpot, nextState, arc: Math.min(18, arc), spotId: destSpot.id };
        cat.stateTimer = Math.max(10, d / 14 + 4);
      }
    }

    /** 检查 360° 餐位/水位/厕位是否已被其他猫占用或预约（防止多只猫挤在同一个点位互相顶！） */
    _isStationSlotBusy(slotId, excludeCatId) {
      return this.cats.some((c) => {
        if (c.id === excludeCatId || c.state === 'at_vet') return false;
        if (c.spotId === slotId) return true;
        if (c.pendingFloorGoal && c.pendingFloorGoal.spotId === slotId) return true;
        if (c.pendingWalkGoal && c.pendingWalkGoal.destSpot && c.pendingWalkGoal.destSpot.id === slotId) return true;
        return false;
      });
    }

    /** 分配全屋多盆 360° 环绕空位：上厕所时自动跳过已空猫砂盆，优先奔向还有猫砂的智能猫砂机/其他盆！ */
    _sendCatToStation(cat, type, targetState) {
      let slots = C.STATION_SLOTS[type] || [];
      if (type === 'litter') {
        this.syncLitterLevels();
        const withSand = slots.filter((sl) => this.getBoxLitter(sl.boxUid || sl.stationId || 'base') > 0);
        if (withSand.length > 0) slots = withSand;
      } else if (type === 'food') {
        const withFood = slots.filter((sl) => (sl.isAutoFeeder ? (this.autoFeederFood || 0) > 0 : this.food > 0));
        if (withFood.length > 0) slots = withFood;
      } else if (type === 'water') {
        const withWater = slots.filter((sl) => (sl.isWaterFountain ? (this.waterFountainWater || 0) > 0 : this.water > 0));
        if (withWater.length > 0) slots = withWater;
      }
      const freeSlots = slots.filter((sl) => !this._isStationSlotBusy(sl.id, cat.id));
      if (freeSlots.length > 0) {
        // 统计每个盆/碗目前已经被占用或预约了几个位子，自动把新来的猫分流到更空闲/更近的那个碗或猫砂盆！
        const stationLoad = {};
        for (const sl of slots) {
          const sid = sl.stationId || 'base';
          if (!stationLoad[sid]) stationLoad[sid] = 0;
          if (this._isStationSlotBusy(sl.id, cat.id)) stationLoad[sid] += 1;
        }
        freeSlots.sort((a, b) => {
          const loadA = (stationLoad[a.stationId || 'base'] || 0) * 32;
          const loadB = (stationLoad[b.stationId || 'base'] || 0) * 32;
          const scoreA = dist(cat.x, cat.y, a.x, a.y) + loadA + rand(0, 14);
          const scoreB = dist(cat.x, cat.y, b.x, b.y) + loadB + rand(0, 14);
          return scoreA - scoreB;
        });
        const bestSlot = freeSlots[0];
        cat.queueFor = null;
        cat.stationDir = bestSlot.dir || 1;
        cat.stationFacing = bestSlot.facing || (cat.stationDir < 0 ? 'left' : 'right');
        cat.stationBoxUid = bestSlot.boxUid || bestSlot.stationId || 'base';
        cat.usingAutoFeeder = Boolean(bestSlot.isAutoFeeder);
        cat.usingWaterFountain = Boolean(bestSlot.isWaterFountain);
        cat.pendingSmartLitterId = bestSlot.isSmartLitter ? bestSlot.smartLitterId : null;
        this._goToSpot(cat, { id: bestSlot.id, x: bestSlot.x, y: bestSlot.y, z: 0 }, targetState, 12);
        return true;
      }
      // 全部碗/盆都满啦 → 选离我最近的那个盆后方乖乖排队等着！
      let nearestSlot = slots[0] || C.QUEUE_SPOTS[type] || { x: 82, y: 145 };
      let bestD = 1e9;
      for (const sl of slots) {
        const dd = dist(cat.x, cat.y, sl.x, sl.y);
        if (dd < bestD) { bestD = dd; nearestSlot = sl; }
      }
      const qBase = { x: clamp(nearestSlot.x - 18, 18, this.getWorldWidth() - 22), y: nearestSlot.y };
      const waitersAhead = this.cats.filter((c) => c.id !== cat.id && c.queueFor === type).length;
      const qx = clamp(qBase.x - waitersAhead * 13, C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 8);
      const qy = clamp(qBase.y + (waitersAhead % 2 === 0 ? -4 : 5), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
      cat.queueFor = type;
      cat.stationDir = 1;
      const qSpotId = `queue_${type}_${cat.id}`;
      this._goToSpot(cat, { id: qSpotId, x: qx, y: qy, z: 0 }, 'wait_queue', 12);
      const labelMap = { food: '⏳ 排队等干饭~', water: '⏳ 排队等喝水~', litter: '⏳ 排队等厕所!' };
      this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 10, labelMap[type] || '⏳ 排队中~', '#ffe6a7');
      return false;
    }

    _sendCatToEat(cat) {
      this._sendCatToStation(cat, 'food', 'eat');
    }

    _sendCatToDrink(cat) {
      this._sendCatToStation(cat, 'water', 'drink');
    }

    _sendCatToPoop(cat) {
      this._sendCatToStation(cat, 'litter', 'poop');
    }

    /** 演示全屋干饭 360° 围碗 + 挤不下排队等候！ */
    triggerGroupDinner() {
      this.food = C.FOOD_MAX;
      let count = 0;
      for (const c of this.cats) {
        if (c.state === 'at_vet' || c.state === 'stress' || c.state === 'fight') continue;
        c.hunger = 35;
        this._sendCatToEat(c);
        count++;
      }
      Audio.kibble();
      this.toast(`🥣 放饭啦！${count} 只猫猫围着碗 360° 干饭，挤不下的会乖乖在后面排队~`);
      this._notifyUI();
    }

    _startZoomies(cat) {
      this._releaseSpot(cat);
      cat.pendingJump = null;
      cat.pendingWalkGoal = null;
      cat.pendingFloorGoal = null;
      Audio.zoomie();
      this._setBubble(cat, 'bolt', 3.2);
      cat.zoomWaypoints = Math.floor(rand(3, 5));
      if (cat.z > 0.5) {
        // 先就近跳落到正下方地板再起跑！
        this._startJump(cat, this._nearbyFloorPoint(cat.x, cat.y), 'zoomies', 10);
      } else {
        cat.z = 0;
        cat.state = 'zoomies';
        this._pickZoomTarget(cat);
      }
    }

    _pickZoomTarget(cat) {
      cat.targetX = rand(C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 4);
      cat.targetY = rand(C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
      cat.stateTimer = 2.5;
    }

    /**
     * 完整真实猫群打架 & 争老大闭环：
     * 阶段 1 (standoff): 低头扭半头 + 身子半弓 + 轮流大叫“老吴——!”
     * 阶段 2 (气势判定): 胆小/温顺猫可能直接躺倒露肚皮认怂或逃跑，否则开干！
     * 阶段 3 (brawl): 卡通烟雾团真打
     * 阶段 4 (chew_pause): 不劝架则停手分开「嚼口香糖回血」，随后继续对峙开打，直到决出👑老大！
     */
    _startFight(catA, catB) {
      this._releaseSpot(catA);
      this._releaseSpot(catB);
      catA.pendingJump = null; catA.pendingWalkGoal = null; catA.pendingFloorGoal = null;
      catB.pendingJump = null; catB.pendingWalkGoal = null; catB.pendingFloorGoal = null;

      const maxMidX = Math.max(96, this.getWorldWidth() - 32);
      const pt = this._pickClearFloorPoint(clamp((catA.x + catB.x) / 2, 34, maxMidX), clamp(Math.max(catA.y, catB.y, 126), 120, 168), 16, 12);
      const midX = clamp(pt.x, 34, maxMidX);
      const midY = clamp(pt.y, 120, 168);
      catA.x = midX - 11; catA.y = midY; catA.z = 0; catA.jump = null; catA.dir = 1; catA.state = 'standoff';
      catB.x = midX + 8;  catB.y = midY; catB.z = 0; catB.jump = null; catB.dir = -1; catB.state = 'standoff';
      this._setBubble(catA, 'angry', 4.0);
      this._setBubble(catB, 'angry', 4.0);

      this.activeFight = {
        phase: 'standoff',
        x: midX,
        y: midY,
        catA,
        catB,
        hpA: 100,
        hpB: 100,
        round: 1,
        timer: 3.4,
        yowlTimer: 0.2,
        yowlTurn: 0,
      };
      this.fightCooldown = rand(85, 130);
      Audio.laowu(catA.pitch);
      this.spawnFloatingText(catA.x + 5, catA.y - 12, '老吴——!', '#ffb703');
      this.toast(`😾 ${catA.name} 和 ${catB.name} 弓背叫“老吴”对峙了！点它们可随时劝架`);
      this._notifyUI();
    }

    _breakUpFight() {
      if (!this.activeFight) return;
      const { x, y, catA, catB } = this.activeFight;
      this.activeFight = null;
      this.stats.totalBreakups += 1;

      const maxX = this.getWorldWidth() - 18;
      this._startJump(catA, { x: clamp(x - 20, 16, maxX), y: clamp(y + 4, 112, 182), z: 0 }, 'sit', 11);
      this._startJump(catB, { x: clamp(x + 20, 16, maxX), y: clamp(y + 4, 112, 182), z: 0 }, 'sit', 11);
      catA.mood = clamp(catA.mood + 8, 0, 100);
      catB.mood = clamp(catB.mood + 8, 0, 100);
      catA.affection = clamp(catA.affection + 3, 0, 100);
      catB.affection = clamp(catB.affection + 3, 0, 100);

      this.coins += C.FIGHT_BREAKUP_REWARD;
      Audio.coin();
      Platform.vibrateShort();
      this._spawnSparkles(x + 4, y - 4, 10);
      this.spawnFloatingText(x + 4, y - 14, `劝架成功 +${C.FIGHT_BREAKUP_REWARD}`, '#72efdd');
      this.save();
      this._notifyUI();
    }

    _resolveFightOutcome(winner, loser, bySurrender = false) {
      const f = this.activeFight;
      this.activeFight = null;
      this.crownedAlphaId = winner.id;
      winner.mood = clamp(winner.mood + 10, 0, 100);
      winner.state = 'sit';
      winner.stateTimer = 10;
      this._setBubble(winner, 'heart', 2.4);

      if (bySurrender) {
        if (Math.random() < 0.58) {
          loser.state = 'belly_up';
          loser.stateTimer = 11;
          loser.submittedToId = winner.id;
          this.spawnFloatingText(loser.x + 6, loser.y - 12, `🏳️ ${loser.name}认怂露肚皮!`, '#72efdd');
          this.toast(`🏳️ ${loser.name} 认怂翻肚皮投降，${winner.name} 成为👑猫窝老大！`);
        } else {
          loser.state = 'flee';
          const wMid = this.getWorldWidth() * 0.5;
          loser.targetX = loser.x < wMid ? rand(wMid + 16, this.getWorldWidth() - 22) : rand(16, Math.max(38, wMid - 24));
          loser.targetY = rand(118, 182);
          loser.stateTimer = 3.0;
          loser.submittedToId = winner.id;
          this.spawnFloatingText(loser.x + 6, loser.y - 12, `💨 ${loser.name}认怂逃跑!`, '#ffe6a7');
          this.toast(`💨 ${loser.name} 气势输了掉头开溜，${winner.name} 稳坐👑老大宝座！`);
        }
      } else {
        if (!this.isStubborn(loser)) {
          loser.state = 'belly_up';
          loser.stateTimer = 12;
          loser.submittedToId = winner.id;
          loser.mood = clamp(loser.mood - 6, 0, 100);
          this.spawnFloatingText(winner.x + 6, winner.y - 14, `👑 ${winner.name} 夺得老大!`, '#ffd166');
          this.spawnFloatingText(loser.x + 6, loser.y - 4, `🏳️ 打服认老大`, '#72efdd');
          this.toast(`👑 ${winner.name} 打赢争霸成为猫窝老大，${loser.name} 躺倒露肚皮服从！`);
        } else {
          loser.submittedToId = null;
          loser.mood = clamp(loser.mood - 10, 0, 100);
          this._startJump(loser, { x: clamp(f.x + (loser === f.catA ? -22 : 22), 16, this.getWorldWidth() - 20), y: clamp(f.y + 4, 114, 182), z: 0 }, 'sit', 11);
          this.spawnFloatingText(winner.x + 6, winner.y - 14, `👑 ${winner.name} 暂居老大!`, '#ffd166');
          this.spawnFloatingText(loser.x + 6, loser.y - 4, `💢 ${loser.name}倔脾气不服!`, '#ff8fab');
          this.toast(`👑 ${winner.name} 赢得本轮，但倔脾气的 ${loser.name} 不服气，下次还要争！`);
        }
      }
      this.save();
      this._notifyUI();
    }

    _startCuddle(catA, catB) {
      this._releaseSpot(catA);
      this._releaseSpot(catB);
      const maxMidX = Math.max(98, this.getWorldWidth() - 30);
      const pt = this._pickClearFloorPoint(clamp((catA.x + catB.x) / 2, 32, maxMidX), clamp(Math.max(catA.y, catB.y, 126), 120, 168), 16, 12);
      const midX = clamp(pt.x, 32, maxMidX);
      const midY = clamp(pt.y, 120, 168);
      catA.x = midX - 7; catA.y = midY; catA.z = 0; catA.jump = null; catA.dir = 1;
      catB.x = midX + 7; catB.y = midY; catB.z = 0; catB.jump = null; catB.dir = -1;
      catA.state = 'cuddle'; catA.stateTimer = rand(4.5, 6.5);
      catB.state = 'cuddle'; catB.stateTimer = catA.stateTimer;
      this._setBubble(catA, 'heart', catA.stateTimer);
      this._setBubble(catB, 'heart', catB.stateTimer);
      catA.mood = clamp(catA.mood + 12, 0, 100);
      catB.mood = clamp(catB.mood + 12, 0, 100);
      catA.affection = clamp(catA.affection + 2, 0, 100);
      catB.affection = clamp(catB.affection + 2, 0, 100);
      this.cuddleCooldown = rand(26, 44);
      Audio.purr();
      this._spawnHearts(midX + 5, midY - 6, 4);
      this.spawnFloatingText(midX + 5, midY - 12, `💕 ${catA.name} & ${catB.name} 贴贴`, '#ff8fab');
      this._tryNaturalBreeding(catA, catB, 0.36);
      this._notifyUI();
    }

    _startMutualGroom(catA, catB) {
      this._releaseSpot(catA);
      this._releaseSpot(catB);
      const maxMidX = Math.max(98, this.getWorldWidth() - 30);
      const pt = this._pickClearFloorPoint(clamp((catA.x + catB.x) / 2, 32, maxMidX), clamp(Math.max(catA.y, catB.y, 128), 120, 168), 16, 12);
      const midX = clamp(pt.x, 32, maxMidX);
      const midY = clamp(pt.y, 120, 168);
      // 紧挨着坐下（间距 11px），方便探头舔到对方的脸颊和头顶！
      catA.x = midX - 6; catA.y = midY; catA.z = 0; catA.jump = null; catA.dir = 1;
      catB.x = midX + 5; catB.y = midY; catB.z = 0; catB.jump = null; catB.dir = -1;
      catA.state = 'mutual_groom'; catA.stateTimer = 6.2; catA.groomRole = 'licker'; catA.groomSwapTimer = 3.0;
      catB.state = 'mutual_groom'; catB.stateTimer = 6.2; catB.groomRole = 'receiver'; catB.groomSwapTimer = 3.0;
      this._setBubble(catA, 'heart', 6.2);
      this._setBubble(catB, 'heart', 6.2);
      catA.mood = clamp(catA.mood + 15, 0, 100);
      catB.mood = clamp(catB.mood + 15, 0, 100);
      catA.affection = clamp(catA.affection + 4, 0, 100);
      catB.affection = clamp(catB.affection + 4, 0, 100);
      this.cuddleCooldown = rand(28, 46);
      Audio.purr();
      this._spawnHearts(midX + 4, midY - 6, 4);
      this.spawnFloatingText(midX + 4, midY - 12, `👅 ${catA.name} & ${catB.name} 互相舔毛`, '#ff8fab');
      this._tryNaturalBreeding(catA, catB, 0.30);
      this._notifyUI();
    }

    /** 🐼 国宝滚滚：挑一个远处的空地目标，咕噜咕噜边翻跟头边在地板上滚动位移！ */
    _startPandaRoll(cat) {
      this._releaseSpot(cat);
      cat.z = 0;
      cat.jump = null;
      cat.pendingJump = null;
      cat.pendingFloorGoal = null;
      cat.pendingWalkGoal = null;
      const worldW = this.getWorldWidth();
      const farX = cat.x < worldW * 0.5 ? rand(worldW * 0.52, worldW - 24) : rand(24, Math.max(62, worldW * 0.45));
      const farY = clamp(cat.y + rand(-24, 24), C.FLOOR_BOUNDS.minY + 6, C.FLOOR_BOUNDS.maxY - 8);
      const pt = this._pickClearFloorPoint(farX, farY, 18, 12, cat.id);
      cat.state = 'panda_roll';
      cat.targetX = pt.x;
      cat.targetY = pt.y;
      cat.dir = pt.x >= cat.x ? 1 : -1;
      cat.stateTimer = rand(2.8, 4.4);
      this.spawnFloatingText(cat.x + 6, cat.y - 10, '🐼 滚滚翻滚出发~', '#72efdd');
    }

    /** 🏃‍♂️ 双猫互相追逐打闹（一方撒丫子跑、一方紧追不舍，拍到对方就互换角色！） */
    _startPlayChase(chaser, runner) {
      this._releaseSpot(chaser);
      this._releaseSpot(runner);
      chaser.pendingJump = null; chaser.pendingWalkGoal = null; chaser.pendingFloorGoal = null; chaser.climbQueue = null;
      runner.pendingJump = null; runner.pendingWalkGoal = null; runner.pendingFloorGoal = null; runner.climbQueue = null;
      if (chaser.z > 0.5) {
        const p1 = this._nearbyFloorPoint(chaser.x, chaser.y, chaser.id);
        chaser.x = p1.x; chaser.y = p1.y; chaser.z = 0;
      }
      if (runner.z > 0.5) {
        const p2 = this._nearbyFloorPoint(runner.x, runner.y, runner.id);
        runner.x = p2.x; runner.y = p2.y; runner.z = 0;
      }
      chaser.jump = null; runner.jump = null;
      const dur = rand(14.0, 20.0);
      const rounds = Math.floor(rand(2, 4)); // 连续追逐 2~3 个精彩回合（含高台跑酷追击！）
      chaser.state = 'play_chase';
      chaser.stateTimer = dur;
      chaser.playPartnerId = runner.id;
      chaser.playSwapCd = 1.6;
      chaser.playRounds = rounds;
      chaser.escapePerchCd = 0.8;

      runner.state = 'play_run';
      runner.stateTimer = dur;
      runner.playPartnerId = chaser.id;
      runner.playSwapCd = 1.6;
      runner.playRounds = rounds;
      runner.escapePerchCd = 0.8;
      const wMid = this.getWorldWidth() * 0.5;
      const fleePt = this._pickClearFloorPoint(runner.x < wMid ? rand(wMid + 14, this.getWorldWidth() - 24) : rand(24, Math.max(48, wMid - 14)), rand(122, 174), 18, 16, runner.id);
      runner.targetX = fleePt.x;
      runner.targetY = fleePt.y;

      this.cuddleCooldown = rand(22, 38);
      Audio.zoomie();
      this._setBubble(chaser, 'bolt', 2.4);
      this._setBubble(runner, 'heart', 2.4);
      this.spawnFloatingText(chaser.x + 6, chaser.y - 12, `🐾 ${chaser.name}: 别跑! 追你啦!`, '#ffd166');
      this.spawnFloatingText(runner.x + 6, runner.y - 12, `💨 ${runner.name}: 追不到我~`, '#72efdd');
      this._notifyUI();
    }

    /** 🐾 奔跑/追逐绕猫转向：追逐者与逃跑者遇到路上挡道的其他猫时，平滑拐弯绕开（排除正在互追的搭档本身！） */
    _avoidOtherCats(cat, vx, vy, spd, targetX, targetY, excludeId = null) {
      let outVx = vx;
      let outVy = vy;
      const vLen = Math.sqrt(vx * vx + vy * vy) || 1;
      const ux = vx / vLen;
      const uy = vy / vLen;
      let steered = false;

      for (const other of this.cats) {
        if (
          other.id === cat.id ||
          other.id === excludeId ||
          (other.z || 0) >= 1 ||
          other.state === 'at_vet' ||
          other.state === 'hide_box' ||
          other.state === 'hide_under' ||
          other.state === 'peek_behind'
        ) continue;

        const rx = cat.x - other.x;
        const ry = cat.y - other.y;
        const od = Math.sqrt(rx * rx + ry * ry);
        if (od >= 22) continue;

        // 只有在前方挡路或已经非常靠近(<16px)时才绕开，避免影响远处的自由路线
        const dotAhead = (-rx * ux + -ry * uy) / (od || 1);
        if (od >= 16 && dotAhead < 0.25) continue;

        const rnx = od > 0.1 ? rx / od : 1;
        const rny = od > 0.1 ? ry / od : 0;
        const t1x = -rny, t1y = rnx;
        const t2x = rny,  t2y = -rnx;
        const gdx = targetX - cat.x;
        const gdy = targetY - cat.y;
        const s1 = t1x * gdx + t1y * gdy;
        const s2 = t2x * gdx + t2y * gdy;
        const p1Ok = (cat.x + t1x * 14 >= C.FLOOR_BOUNDS.minX) && (cat.x + t1x * 14 <= C.FLOOR_BOUNDS.maxX) && (cat.y + t1y * 14 >= C.FLOOR_BOUNDS.minY) && (cat.y + t1y * 14 <= C.FLOOR_BOUNDS.maxY);
        const p2Ok = (cat.x + t2x * 14 >= C.FLOOR_BOUNDS.minX) && (cat.x + t2x * 14 <= C.FLOOR_BOUNDS.maxX) && (cat.y + t2y * 14 >= C.FLOOR_BOUNDS.minY) && (cat.y + t2y * 14 <= C.FLOOR_BOUNDS.maxY);
        const pick1 = p1Ok && (!p2Ok || s1 >= s2);
        const tx = pick1 ? t1x : t2x;
        const ty = pick1 ? t1y : t2y;

        const weight = clamp((22 - od) / 10, 0.35, 1.35);
        outVx += (tx * 0.9 + rnx * (od < 14 ? 0.95 : 0.45)) * spd * weight;
        outVy += (ty * 0.9 + rny * (od < 14 ? 0.95 : 0.45)) * spd * weight;
        steered = true;
      }

      if (steered) {
        const nLen = Math.sqrt(outVx * outVx + outVy * outVy) || 1;
        return { vx: (outVx / nLen) * spd, vy: (outVy / nLen) * spd };
      }
      return { vx: outVx, vy: outVy };
    }

    /** 🎯 严格同高度真碰触判定：地板猫(z=0)绝不能隔空抓到沙发(z=14)/大床(z=12)/窗台/猫爬架上的猫，必须跳上去同一高度碰到才算成功！ */
    _canTagChasePartner(chaser, runner) {
      if (!chaser || !runner) return false;
      if ((chaser.playSwapCd || 0) > 0 || (runner.playSwapCd || 0) > 0) return false;
      if (chaser.state === 'jump' || runner.state === 'jump') return false;
      const az = chaser.z || 0;
      const bz = runner.z || 0;
      const bothFloor = az < 2 && bz < 2;
      const bothElevatedSameHeight = az >= 4 && bz >= 4 && Math.abs(az - bz) <= 4;
      if (!bothFloor && !bothElevatedSameHeight) return false;
      return dist(chaser.x, chaser.y, runner.x, runner.y) <= 16;
    }

    /** 🎯 真正碰到对方视为一次「追逐成功！」：高台碰到就在高台拍肩换边，地面碰到就地面换边，绝不强迫逃跑猫跳下来送人头！ */
    _onChaseTagSuccess(chaser, runner) {
      if (!chaser || !runner) return;
      const onPerch = (chaser.z || 0) > 4 || (runner.z || 0) > 4;
      chaser.playRounds = Math.max(0, (chaser.playRounds || 1) - 1);
      runner.playRounds = chaser.playRounds;
      chaser.playSwapCd = 2.0;
      runner.playSwapCd = 2.0;
      chaser.squash = 0.24;
      runner.squash = 0.24;
      chaser.mood = clamp(chaser.mood + 8, 0, 100);
      runner.mood = clamp(runner.mood + 8, 0, 100);
      chaser.affection = clamp(chaser.affection + 2, 0, 100);
      runner.affection = clamp(runner.affection + 2, 0, 100);
      Audio.meow(chaser.pitch * 1.06, 'happy');
      this._spawnHearts((chaser.x + runner.x) / 2 + 6, Math.min(chaser.y - (chaser.z || 0), runner.y - (runner.z || 0)) - 6, 3);

      if (chaser.playRounds <= 0) {
        chaser.playPartnerId = null;
        runner.playPartnerId = null;
        chaser.state = onPerch ? 'loaf' : 'groom';
        chaser.stateTimer = 6;
        runner.state = onPerch ? 'sit' : 'belly_up';
        runner.stateTimer = 7;
        this.spawnFloatingText(chaser.x + 6, chaser.y - (chaser.z || 0) - 12, '🎉 追逐成功! 玩累收工~', '#72efdd');
        return;
      }

      // 还有剩余回合：正式互换追逃角色！原追逐者变逃跑者，原逃跑者变追逐者！
      chaser.escapePerchCd = 1.8;
      runner.escapePerchCd = 1.8;
      this.spawnFloatingText(
        chaser.x + 6,
        chaser.y - (chaser.z || 0) - 12,
        onPerch ? `🐾 高台追逐成功! 换${runner.name}追我!` : `🐾 追逐成功! 换${runner.name}追我!`,
        '#ff8fab'
      );

      if (onPerch) {
        // 高台上碰到了：新逃跑者立刻纵身跃向另一处高台或跳落地板逃跑，新追逐者稍后紧跟追击！
        const otherPerches = this._getAllHighPerchIds()
          .map((id) => C.SPOTS[id])
          .filter((sp) => sp && sp.id !== chaser.spotId && sp.id !== runner.spotId && !this._isSpotOccupied(sp.id, chaser.id) && dist(sp.x, sp.y, chaser.x, chaser.y) <= 68);
        if (otherPerches.length > 0 && Math.random() < 0.5) {
          const hop = pick(otherPerches);
          this._startJump(chaser, hop, 'play_perch', 16, hop.id, { skipPrep: true, forceSuccess: true });
          runner.state = 'play_chase';
          runner.stateTimer = Math.max(runner.stateTimer || 8, 6.0);
        } else {
          this._startJump(chaser, this._nearbyFloorPoint(chaser.x, chaser.y, chaser.id), 'play_run', 11, null, { skipPrep: true, forceSuccess: true });
          runner.state = 'play_chase';
          runner.stateTimer = Math.max(runner.stateTimer || 8, 6.0);
        }
      } else {
        chaser.state = 'play_run';
        runner.state = 'play_chase';
        const worldMid = this.getWorldWidth() * 0.5;
        const fleePt = this._pickClearFloorPoint(chaser.x < worldMid ? Math.min(this.getWorldWidth() - 26, chaser.x + 70) : Math.max(24, chaser.x - 70), rand(122, 174), 18, 14, chaser.id);
        chaser.targetX = fleePt.x;
        chaser.targetY = fleePt.y;
      }
    }

    /** 👃 猫界经典社交：闻闻屁屁友好打招呼！ */
    _startSniffGreet(catA, catB) {
      this._releaseSpot(catA);
      this._releaseSpot(catB);
      const maxMidX = Math.max(98, this.getWorldWidth() - 30);
      const pt = this._pickClearFloorPoint(clamp((catA.x + catB.x) / 2, 32, maxMidX), clamp(Math.max(catA.y, catB.y, 128), 120, 168), 16, 12);
      const midX = clamp(pt.x, 32, maxMidX);
      const midY = clamp(pt.y, 120, 168);
      catA.x = midX - 8; catA.y = midY; catA.z = 0; catA.jump = null; catA.dir = 1;
      catB.x = midX + 5; catB.y = midY; catB.z = 0; catB.jump = null; catB.dir = 1;
      const dur = rand(3.4, 4.8);
      catA.state = 'sniff_greet'; catA.stateTimer = dur;
      catB.state = 'sniff_greet'; catB.stateTimer = dur;
      this._setBubble(catA, 'heart', dur);
      this._setBubble(catB, 'heart', dur);
      catA.mood = clamp(catA.mood + 10, 0, 100);
      catB.mood = clamp(catB.mood + 10, 0, 100);
      catA.affection = clamp(catA.affection + 3, 0, 100);
      catB.affection = clamp(catB.affection + 3, 0, 100);
      this.cuddleCooldown = rand(24, 40);
      Audio.purr();
      this._spawnHearts(midX + 2, midY - 6, 3);
      this.spawnFloatingText(midX + 2, midY - 12, `👃 ${catA.name} 闻闻 ${catB.name} 打招呼~`, '#ffe6a7');
      this._notifyUI();
    }

    _chooseNextAction(cat) {
      cat.pendingAction = null;
      const mod = cat.mbtiMod;
      const isAlpha = this.getAlphaCatId() === cat.id;
      const isDora = Boolean(cat.breedMeta && cat.breedMeta.specialDora);

      // 0. 住院中或生病中的猫保持对应状态；正在被妈妈叼后颈/哺乳/教学中的猫保持互动状态
      if (cat.state === 'at_vet' || (cat.vetTimer || 0) > 0) {
        cat.state = 'at_vet';
        return;
      }
      if (cat.sick) {
        cat.state = 'sick';
        cat.stateTimer = 8;
        return;
      }
      if (cat.state === 'carried_by_mom' || cat.state === 'carry_kitten' || cat.state === 'nursing_mom' || cat.state === 'nurse' || cat.state === 'teach_litter' || cat.state === 'learn_litter' || cat.state === 'teach_hunt' || cat.state === 'learn_hunt') {
        return;
      }

      // 💉🏥 V0.8.5 打完疫苗 / 刚住院出院恢复期：明显更加嗜睡、暂时胃口较淡（不到极饿不去吃粮！）
      if ((cat.postMedicalTimer || 0) > 0) {
        if (cat.hunger <= 18) {
          this._sendCatToEat(cat);
          return;
        }
        if (cat.bladder >= 84 && this.poops.length < C.MAX_POOPS && !isDora) {
          if (this.hasAnyLitterBoxWithSand()) {
            this._sendCatToPoop(cat);
            return;
          }
        }
        if ((cat.thirst || 80) <= 22) {
          this._sendCatToDrink(cat);
          return;
        }
        if (Math.random() < 0.78) {
          const cozySpots = [...this._getSpotIdsByRole('bed'), ...this._getSpotIdsByRole('sofa'), ...this._getSpotIdsByRole('rug'), ...this._getSpotIdsByRole('tent')];
          const free = cozySpots.filter((id) => C.SPOTS[id] && !this._isSpotOccupied(id, cat.id));
          if (free.length > 0 && !cat.spotId && Math.random() < 0.55) {
            this._goToSpot(cat, C.SPOTS[pick(free)], 'sleep', 11);
            return;
          }
          cat.state = 'sleep';
          cat.stateTimer = rand(14, 22);
          return;
        }
        cat.state = 'loaf';
        cat.stateTimer = rand(10, 15);
        return;
      }

      // 🍼 新生小奶猫专属高活力+黏妈行为树：紧跟妈妈、饿了吃奶、未学会用盆可能拉外面、精力极旺好奇心极重！
      if (cat.isBaby) {
        const mom = this._getAvailableMom(cat);
        // 1) 饿了优先找猫妈妈吃奶（妈妈不在家才去舔猫粮碗）
        if (cat.hunger <= 55) {
          if (mom && !mom.sick && !mom.carryingKittenId && mom.state !== 'sleep' && mom.state !== 'poop') {
            if (this._startNursing(cat, mom)) return;
          }
          this._sendCatToEat(cat);
          return;
        }
        // 2) 便意满了：没学会用猫砂盆时大概率直接拉在猫砂盆外面！学会后乖乖自己去盆！
        if (cat.bladder >= 74) {
          if (!cat.litterTrained && Math.random() < 0.72) {
            this._babyPoopOutside(cat);
            return;
          }
          if (this.hasAnyLitterBoxWithSand()) {
            this._sendCatToPoop(cat);
            return;
          }
          this._babyPoopOutside(cat);
          return;
        }
        // 3) 渴了喝点水
        if ((cat.thirst || 80) <= 40) {
          this._sendCatToDrink(cat);
          return;
        }
        // 4) 偶尔玩累打个小盹
        if (cat.energy <= 22) {
          cat.state = 'sleep';
          cat.stateTimer = rand(8, 13);
          return;
        }
        // 5) 平时基本一直紧跟在猫妈妈身边（52% 概率 follow_mom）！
        if (mom && Math.random() < 0.52) {
          this._releaseSpot(cat);
          cat.z = 0;
          cat.state = 'follow_mom';
          cat.stateTimer = rand(7.5, 13.0);
          return;
        }
        // 5.5) 🎡 V0.8.4 精力旺盛的小奶猫超爱好奇尝试「仓鼠轮式静音猫跑轮」！
        if (this.furniture.catWheel && cat.energy > 42 && Math.random() < (cat.energy > 68 ? 0.42 : 0.26)) {
          const freeWheels = this._getSpotIdsByRole('wheel').filter((id) => C.SPOTS[id] && !this._isSpotOccupied(id, cat.id));
          if (freeWheels.length > 0) {
            this._goToSpot(cat, C.SPOTS[pick(freeWheels)], 'run_wheel', 9);
            return;
          }
        }
        // 6) 精力极旺盛 + 好奇心极重：迷你跑酷 / 好奇乱逛探索家具！
        if (cat.energy > 45 && Math.random() < 0.42) {
          this._startZoomies(cat);
          this.spawnFloatingText(cat.x + 5, cat.y - 10, '⚡ 奶猫好奇乱窜!', '#ffd166');
          return;
        }
        this._releaseSpot(cat);
        cat.z = 0;
        cat.state = 'wander';
        const pt = mom
          ? this._pickClearFloorPoint(clamp(mom.x + rand(-24, 24), C.FLOOR_BOUNDS.minX + 4, this.getWorldWidth() - 14), clamp(mom.y + rand(-16, 16), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6), 14, 10, cat.id)
          : this._pickRoamPoint(cat);
        cat.targetX = pt.x;
        cat.targetY = pt.y;
        cat.stateTimer = rand(4.0, 6.5);
        return;
      }

      // 🤰 孕期母猫更喜欢找温暖柔软的地方休息待产
      if (cat.pregnant && cat.hunger > 42 && cat.bladder < 76 && Math.random() < 0.42) {
        const cozySpots = [...this._getSpotIdsByRole('bed'), ...this._getSpotIdsByRole('sofa'), ...this._getSpotIdsByRole('rug'), ...this._getSpotIdsByRole('tent')];
        const free = cozySpots.filter((id) => C.SPOTS[id] && !this._isSpotOccupied(id, cat.id));
        if (free.length > 0) {
          this._goToSpot(cat, C.SPOTS[pick(free)], Math.random() < 0.55 ? 'sleep' : 'loaf', 13);
          return;
        }
      }

      // 🌟 机器猫专属温和行为树（绝不拉屎、绝不舔毛、绝不磨爪、绝不哈气打架、绝不钻纸箱床底；爱吃铜锣烧、爱像人一样躺大床/沙发睡午觉！）
      if (isDora) {
        cat.bladder = 0;
        if (cat.hunger <= 42) {
          this._sendCatToEat(cat);
          return;
        }
        if ((cat.thirst || 80) <= 40) {
          this._sendCatToDrink(cat);
          return;
        }
        // 困了或想午睡：专门找任意大床或沙发像人一样躺倒睡大觉！
        const humanBeds = [...this._getSpotIdsByRole('bed'), ...this._getSpotIdsByRole('sofa')];
        if (cat.energy <= 48 || Math.random() < 0.45) {
          const freeBed = humanBeds.filter((id) => !this._isSpotOccupied(id, cat.id));
          if (freeBed.length > 0) {
            const chosen = C.SPOTS[pick(freeBed)];
            this._goToSpot(cat, chosen, cat.energy <= 55 ? 'sleep' : 'belly_up', 14);
            return;
          }
        }
        // 天冷烤火 / 吹空调暖风，天热吹空调冷风（覆盖全屋所有暖炉与空调！）
        if (this.furniture.heater && this.heaterOn && this.outdoorTemp < 16 && Math.random() < 0.35) {
          const hs = this._getSpotIdsByRole('heater').filter((id) => !this._isSpotOccupied(id, cat.id));
          if (hs.length > 0) { this._goToSpot(cat, C.SPOTS[pick(hs)], 'warm_heater', 12); return; }
        }
        if (this.furniture.airCon && this.airConOn && Math.random() < 0.3) {
          const acs = this._getSpotIdsByRole('acVent').filter((id) => !this._isSpotOccupied(id, cat.id));
          if (acs.length > 0) { this._goToSpot(cat, C.SPOTS[pick(acs)], 'sit', 12); return; }
        }
        // 偶尔和家里其他猫温和贴贴（不互相舔毛、不打架）
        if (this.cats.length >= 2 && this.cuddleCooldown <= 0 && !this.activeFight && Math.random() < 0.16) {
          const partner = this.cats.find((o) => o.id !== cat.id && o.z < 1 && (o.state === 'sit' || o.state === 'wander' || o.state === 'loaf'));
          if (partner && cat.z < 1) {
            this._startCuddle(cat, partner);
            return;
          }
        }
        // 留在床上/沙发上舒舒服服继续躺，或者下地悠闲散步
        if (cat.spotId && Math.random() < 0.68) {
          cat.state = Math.random() < 0.5 ? 'sleep' : (Math.random() < 0.5 ? 'belly_up' : 'sit');
          cat.stateTimer = rand(14, 24);
          return;
        }
        if (cat.z > 0.5) {
          this._startJump(cat, this._nearbyFloorPoint(cat.x, cat.y), 'wander', 10);
        } else {
          this._releaseSpot(cat);
          cat.z = 0;
          cat.state = 'wander';
          const pt = this._pickRoamPoint(cat);
          cat.targetX = pt.x;
          cat.targetY = pt.y;
          cat.stateTimer = Math.max(rand(4.5, 7.0), dist(cat.x, cat.y, pt.x, pt.y) / 10 + 2);
        }
        return;
      }

      // 🐼 国宝大熊猫专属温和行为树（吃嫩竹子、瘫床/地毯翻肚睡、滚滚打滚卖萌，绝不打架哈气！）
      const isPanda = Boolean(cat.breedMeta && cat.breedMeta.specialPanda);
      if (isPanda) {
        if (cat.hunger <= 48) { this._sendCatToEat(cat); return; }
        if ((cat.thirst || 80) <= 44) { this._sendCatToDrink(cat); return; }
        if (cat.bladder >= 82 && this.poops.length < C.MAX_POOPS) { this._sendCatToPoop(cat); return; }
        if (Math.random() < 0.24) {
          if (cat.z > 0.5) {
            this._startJump(cat, this._nearbyFloorPoint(cat.x, cat.y, cat.id), 'panda_roll', 10);
          } else {
            this._startPandaRoll(cat);
          }
          return;
        }
        if (cat.energy <= 52 || Math.random() < 0.45) {
          const restSpots = this.furniture.cozyBed ? ['bedLeft', 'bedRight', 'sofaLeft', 'rugCenter'] : ['sofaLeft', 'sofaRight', 'rugCenter'];
          const free = restSpots.filter((id) => !this._isSpotOccupied(id, cat.id));
          if (free.length > 0) {
            this._goToSpot(cat, C.SPOTS[pick(free)], Math.random() < 0.65 ? 'sleep' : 'belly_up', 14);
            return;
          }
        }
        if (cat.z > 0.5) {
          this._startJump(cat, this._nearbyFloorPoint(cat.x, cat.y, cat.id), 'wander', 10);
        } else {
          this._releaseSpot(cat);
          cat.state = 'wander';
          const pt = this._pickRoamPoint(cat);
          cat.targetX = pt.x; cat.targetY = pt.y;
          cat.stateTimer = Math.max(rand(4.5, 7.0), dist(cat.x, cat.y, pt.x, pt.y) / 10 + 2);
        }
        return;
      }

      // 🌟 隐藏限定款专属小偏好：加菲超爱占沙发大床睡、露娜入夜爱蹲窗台赏月、招财猫偶尔举爪招财！
      if (cat.breedMeta && cat.breedMeta.specialGarfield && Math.random() < 0.55) {
        const cozy = this.furniture.cozyBed ? ['bedLeft', 'bedRight', 'sofaLeft', 'sofaRight'] : ['sofaLeft', 'sofaRight'];
        const free = cozy.filter((id) => !this._isSpotOccupied(id, cat.id));
        if (free.length > 0) {
          this._goToSpot(cat, C.SPOTS[pick(free)], 'sleep', 14);
          return;
        }
      }
      if (cat.breedMeta && cat.breedMeta.specialLuna && this.timeOfDay === 'night' && !this._isSpotOccupied('windowSill', cat.id) && Math.random() < 0.55) {
        this._goToSpot(cat, C.SPOTS.windowSill, 'sit', 16);
        return;
      }
      if (cat.breedMeta && cat.breedMeta.specialManeki && Math.random() < 0.25) {
        cat.state = 'maneki_beckon';
        cat.stateTimer = rand(4.5, 6.5);
        return;
      }

      // 0.5 极度生气(心情<26)会炸毛哈气警告！（温柔隐藏款绝不哈气）
      const isGentleLegend = Boolean(cat.breedMeta && (cat.breedMeta.specialKitty || cat.breedMeta.specialManeki || cat.breedMeta.specialTotoro));
      if (!isGentleLegend && cat.mood < 26 && Math.random() < 0.55) {
        cat.state = 'hiss';
        cat.stateTimer = 3.5;
        Audio.hiss();
        this._setBubble(cat, 'angry', 3.2);
        this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '😾 哈——!!', '#ff5e7e');
        return;
      }

      // 0.8 买贵家具后的「纸箱魔咒」：偏要钻进破纸箱摇晃起来！
      if (this.boxMagicTimer > 0 && !this._isSpotOccupied('cardboardBox', cat.id) && Math.random() < 0.55) {
        this._goToSpot(cat, C.SPOTS.cardboardBox, 'hide_box', 12);
        return;
      }

      // 0.85 🌧️ V0.8.7 若屋里地板上有下雨打进来的积水，口渴或好奇的猫猫会凑过去舔地上雨水解渴！
      if (Array.isArray(this.rainPuddles) && this.rainPuddles.length > 0 && !cat.sick && ((cat.thirst || 80) < 72 || Math.random() < 0.24)) {
        const p = pick(this.rainPuddles);
        const dest = { id: null, x: clamp(p.x - 6, C.FLOOR_BOUNDS.minX + 2, C.FLOOR_BOUNDS.maxX - 4), y: clamp(p.y - 2, C.FLOOR_BOUNDS.minY + 2, C.FLOOR_BOUNDS.maxY - 4), z: 0 };
        cat.targetPuddleId = p.id;
        this._goToSpot(cat, dest, 'drink_rain', 10);
        return;
      }

      // 0.9 社恐猫(I型)更高概率钻进床底 / 沙发底 / 纸箱躲猫猫，或躲在家具后探出半个脑袋偷看！
      const hideProb = mod.isE ? 0.08 : 0.24;
      if (Math.random() < hideProb) {
        if (Math.random() < (mod.isN ? 0.52 : 0.36)) {
          if (this._sendCatToPeek(cat)) return;
        }
        const hideCandidates = [];
        if (!this._isSpotOccupied('cardboardBox', cat.id)) hideCandidates.push({ spot: C.SPOTS.cardboardBox, st: 'hide_box' });
        if (!this._isSpotOccupied('underSofa', cat.id)) hideCandidates.push({ spot: C.SPOTS.underSofa, st: 'hide_under' });
        if (this.furniture.cozyBed && !this._isSpotOccupied('underBed', cat.id)) hideCandidates.push({ spot: C.SPOTS.underBed, st: 'hide_under' });
        if (hideCandidates.length > 0) {
          const chosen = pick(hideCandidates);
          if (chosen.st === 'hide_under') cat.hidePeek = Math.random() < 0.55 ? 'head' : 'tail';
          this._goToSpot(cat, chosen.spot, chosen.st, 12);
          return;
        }
      }

      // 0.95 偶尔去仙人掌猫抓柱 / 沙发边 / 猫爬架麻绳柱 / 窗帘 / 窗纱 站立磨爪！（买了仙人掌抓柱优先吸引 60% 的磨爪！）
      if (cat.energy > 35 && Math.random() < 0.18) {
        const cactusSpots = this.furniture.cactusScratcher ? this._getSpotIdsByRole('cactus').filter((id) => C.SPOTS[id] && !this._isSpotOccupied(id, cat.id)) : [];
        if (cactusSpots.length > 0 && Math.random() < 0.58) {
          cat.scratchTarget = 'cactus';
          this._goToSpot(cat, C.SPOTS[pick(cactusSpots)], 'scratch_furn', 12);
          return;
        }
        // 🪟 调皮猫也会被摇曳的窗帘和窗纱吸引上去磨爪抓破！
        const winSill = C.SPOTS.windowSill;
        if (winSill && !this._isSpotOccupied('windowSill', cat.id) && Math.random() < 0.28) {
          const canScratchScreen = this.windowOpen && !this.curtainClosed && this.windowScreen !== 'none' && !this.isNylonScreenTorn();
          if (canScratchScreen && Math.random() < 0.52) {
            cat.scratchTarget = 'screen';
            this._goToSpot(cat, winSill, 'scratch_furn', 12);
            return;
          }
          cat.scratchTarget = 'curtain';
          this._goToSpot(cat, winSill, 'scratch_furn', 12);
          return;
        }
        const target = Math.random() < 0.52 ? 'sofa' : 'tree';
        const spot = target === 'sofa' ? C.SPOTS.scratchSofa : C.SPOTS.scratchTree;
        if (spot && !this._isSpotOccupied(spot.id, cat.id)) {
          cat.scratchTarget = target;
          this._goToSpot(cat, spot, 'scratch_furn', 12);
          return;
        }
      }

      // 1. 便意满了去猫砂盆（只要全屋还有任一猫砂盆/智能猫砂机有砂，猫就会自动去找有砂的盆，绝不守着旁边空盆干抗议！）
      if (cat.bladder >= 76) {
        if (!this.hasAnyLitterBoxWithSand()) {
          cat.mood = clamp(cat.mood - 10, 0, 100);
          this._setBubble(cat, 'angry', 2.8);
          Audio.meow(cat.pitch, 'angry');
          this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '🪨 所有盆都没猫砂了!', '#ff5e7e');
          this.toast(`🪨 全屋猫砂盆都用完啦！${cat.name} 蹲在空盆前抗议，快点「🧹 铲屎」或去商店买新猫砂！`);
        } else if (!(this.buffs && (this.buffs.odorShield || 0) > 0) && (this.poops.length >= this.getMaxPoops() || ((this.getFurnitureCount('litterBox') + this.getFurnitureCount('smartLitter')) === 1 && this.poops.length >= mod.dirtyThreshold + 2))) {
          cat.mood = clamp(cat.mood - 12, 0, 100);
          this._setBubble(cat, 'angry', 2.6);
          Audio.meow(cat.pitch, 'angry');
          this.toast(`[${cat.mbti}] ${cat.name} 嫌猫砂盆太脏了，快帮忙铲屎吧！`);
        } else {
          this._sendCatToPoop(cat);
          return;
        }
      }

      // 2. 饿了去干饭，渴了去喝水！（智能挑选离自己最近且最不拥挤的碗！）
      if (cat.hunger <= 46) {
        this._sendCatToEat(cat);
        return;
      }
      if ((cat.thirst || 80) <= 44) {
        this._sendCatToDrink(cat);
        return;
      }

      // 2.2 🏡 扩容新厅主动探索机制：即使右侧新厅还没摆满家具，精力充足的猫也会主动溜达过去逛新房间、晒窗台或上空中猫道！
      if (this.houseLevel >= 1 && cat.energy > 42 && cat.hunger > 46 && (cat.thirst || 80) > 44) {
        const rightCount = this.cats.filter((c) => c.state !== 'at_vet' && c.x >= 142).length;
        const rightRatio = rightCount / Math.max(1, this.cats.length);
        const exploreChance = cat.x < 142
          ? (rightRatio < 0.35 ? 0.42 : 0.24)
          : 0.14;
        if (Math.random() < exploreChance) {
          const rightPerches = Object.values(C.SPOTS).filter((sp) =>
            sp && sp.x >= 146 && sp.id && !this._isSpotOccupied(sp.id, cat.id) &&
            (sp.elevated || sp.id === 'sunbeam2' || sp.role === 'rug' || sp.role === 'box' || sp.role === 'heater' || sp.role === 'fishTank')
          );
          if (rightPerches.length > 0 && Math.random() < 0.48) {
            const sp = pick(rightPerches);
            const st = sp.role === 'box' ? 'hide_box' : sp.role === 'heater' ? 'warm_heater' : sp.role === 'fishTank' ? 'stand' : (Math.random() < 0.5 ? 'loaf' : 'sit');
            this._goToSpot(cat, sp, st, 15);
            return;
          }
          // 即使右侧新厅空无一物，也悠闲溜达过去满地探索打滚！
          const worldW = this.getWorldWidth();
          const targetWingMin = (worldW >= 336 && Math.random() < 0.5) ? 248 : 152;
          const targetWingMax = targetWingMin >= 248 ? worldW - 22 : 228;
          const pt = this._pickClearFloorPoint(rand(targetWingMin, targetWingMax), rand(118, 178), 18, 14, cat.id);
          if (cat.z > 0.5) {
            const land = this._nearbyFloorPoint(cat.x, cat.y, cat.id);
            cat.pendingWalkGoal = { destSpot: { id: null, x: pt.x, y: pt.y, z: 0 }, nextState: 'sit', arc: 12 };
            this._startJump(cat, land, 'wander', 10, null);
          } else {
            this._releaseSpot(cat);
            cat.z = 0;
            cat.state = 'wander';
            cat.targetX = pt.x;
            cat.targetY = pt.y;
            cat.stateTimer = Math.max(8, dist(cat.x, cat.y, pt.x, pt.y) / 10.5 + 3);
          }
          return;
        }
      }

      // 2.5 真实气温生态偏好：天冷 vs 天热！（覆盖全屋所有暖炉/空调/大床/沙发/鱼缸！）
      const indoorNow = this.getIndoorTemp();
      const isCold = this.isColdForCat(cat) || (this.outdoorTemp < 16 && indoorNow < 19);
      const isHot = this.isHotForCat() || (this.outdoorTemp >= 29 && indoorNow >= 28);
      const acHeating = Boolean(this.furniture.airCon && this.airConOn && this.getAirConMode() === 'heat');
      const acCooling = Boolean(this.furniture.airCon && this.airConOn && this.getAirConMode() === 'cool');

      // ❄️ 天冷模式：优先抢占全屋任意暖炉、空调制热风口、大床、沙发
      if (isCold) {
        if (this.furniture.heater && this.heaterOn && Math.random() < 0.45) {
          const hSpots = this._getSpotIdsByRole('heater').filter((id) => !this._isSpotOccupied(id, cat.id));
          if (hSpots.length > 0) {
            this._goToSpot(cat, C.SPOTS[pick(hSpots)], 'warm_heater', 12);
            return;
          }
        }
        if (acHeating && Math.random() < 0.36) {
          const acs = this._getSpotIdsByRole('acVent').filter((id) => !this._isSpotOccupied(id, cat.id));
          if (acs.length > 0) {
            this._goToSpot(cat, C.SPOTS[pick(acs)], 'warm_heater', 12);
            return;
          }
        }
        if (Math.random() < 0.62) {
          const warmPlaces = [
            ...this._getSpotIdsByRole('bed'),
            ...this._getSpotIdsByRole('sofa'),
            ...this._getSpotIdsByRole('box'),
            ...this._getSpotIdsByRole('rug'),
          ];
          const freeWarm = warmPlaces.filter((id) => !this._isSpotOccupied(id, cat.id));
          if (freeWarm.length > 0) {
            const chosen = C.SPOTS[pick(freeWarm)];
            const st = (indoorNow < 13 && !this.heaterOn && !this.airConOn)
              ? 'shiver'
              : ((chosen.id === 'cardboardBox' || chosen.role === 'box') ? 'hide_box' : (Math.random() < 0.45 ? 'sleep' : 'loaf'));
            this._goToSpot(cat, chosen, st, 15);
            return;
          }
        }
      }

      // 🥵 天热模式：主动吹全屋任意空调冷风、靠近鱼缸/水碗蹭水汽、直接摊在凉爽地板上翻肚皮！
      if (isHot) {
        if (acCooling && Math.random() < 0.44) {
          const acs = this._getSpotIdsByRole('acVent').filter((id) => !this._isSpotOccupied(id, cat.id));
          if (acs.length > 0) {
            this._goToSpot(cat, C.SPOTS[pick(acs)], 'belly_up', 12);
            return;
          }
        }
        if (this.furniture.fishTank && Math.random() < 0.34) {
          const tanks = this._getSpotIdsByRole('fishTank').filter((id) => !this._isSpotOccupied(id, cat.id));
          if (tanks.length > 0) {
            this._goToSpot(cat, C.SPOTS[pick(tanks)], Math.random() < 0.5 ? 'loaf' : 'stand', 12);
            return;
          }
        }
        if (Math.random() < 0.28) {
          const cools = this._getSpotIdsByRole('waterCool').filter((id) => !this._isSpotOccupied(id, cat.id));
          if (cools.length > 0) {
            this._goToSpot(cat, C.SPOTS[pick(cools)], 'belly_up', 12);
            return;
          }
        }
        if (Math.random() < 0.65) {
          // 远离闷热大床和纸箱，直接下到冰凉地板摊成猫饼！
          if (cat.z > 0.5) {
            this._startJump(cat, this._nearbyFloorPoint(cat.x, cat.y), 'belly_up', 10);
          } else {
            this._releaseSpot(cat);
            cat.z = 0;
            cat.state = Math.random() < 0.65 ? 'belly_up' : 'side_stretch';
            cat.stretchAngle = Math.floor(Math.random() * 4);
            cat.stateTimer = rand(14, 24);
          }
          return;
        }
      }

      // 3. 困了找个舒服的地方睡懒觉或揣手（覆盖全屋所有大床/沙发/猫爬架/地毯/纸箱/窗台/猫道！）
      if (cat.energy <= 42) {
        const hasSun = (this.timeOfDay === 'day' || this.timeOfDay === 'sunset') && this.weatherCondition === 'sunny';
        const sleepSpots = [];
        if (!isHot) sleepSpots.push(...this._getSpotIdsByRole('bed'));
        if (mod.isE) sleepSpots.push(...this._getSpotIdsByRole('sofa'), ...this._getSpotIdsByRole('rug'), ...this._getSpotIdsByRole('treeMid'), ...this._getSpotIdsByRole('treeHouse'), ...this._getSpotIdsByRole('tent'), ...this._getSpotIdsByRole('hammock'));
        else sleepSpots.push(...this._getSpotIdsByRole('box'), ...this._getSpotIdsByRole('sofa'), ...this._getSpotIdsByRole('treeTop'), ...this._getSpotIdsByRole('treeMid'), ...this._getSpotIdsByRole('treeHouse'), ...this._getSpotIdsByRole('tent'), ...this._getSpotIdsByRole('hammock'));
        if (!isCold) {
          sleepSpots.push('windowSill', 'wallShelf');
          if (this.houseLevel >= 1 && C.SPOTS.windowSill2) sleepSpots.push('windowSill2');
          if (this.houseLevel >= 2 && C.SPOTS.windowSill3) sleepSpots.push('windowSill3', 'catwalkL', 'catwalkR');
        }
        if (hasSun && !isHot) {
          sleepSpots.unshift('sunbeam');
          if (this.houseLevel >= 1 && C.SPOTS.sunbeam2) sleepSpots.unshift('sunbeam2');
        }
        const free = sleepSpots.filter((id) => C.SPOTS[id] && !this._isSpotOccupied(id, cat.id));
        const chosen = C.SPOTS[pick(free.length ? free : ['rugCenter'])];
        const restState = (isCold && this.getIndoorTemp() < 13 && !this.heaterOn && !this.airConOn)
          ? 'shiver'
          : (Math.random() < 0.35 ? 'loaf' : 'sleep');
        this._goToSpot(cat, chosen, restState, 16);
        return;
      }

      // 3.5 V0.7.0 12 款新家具专属交互（猫草化毛 / 钢琴弹曲 / 跑轮减肥 / 看电视 / 仙人掌抓柱 / 吊篮 / 书架 / 餐桌 / 帐篷）
      const isDoraCat = Boolean(cat.breedMeta && cat.breedMeta.specialDora);
      if (cat.sick === 'hairball' && this.furniture.catGrass) {
        const gSpots = this._getSpotIdsByRole('grass').filter((id) => !this._isSpotOccupied(id, cat.id));
        if (gSpots.length > 0) {
          this._goToSpot(cat, C.SPOTS[pick(gSpots)], 'eat_grass', 12);
          return;
        }
      }
      // 🎡 V0.8.4 精力充沛的小猫与运动派猫猫超喜欢主动去尝试仓鼠式猫跑轮！
      if (this.furniture.catWheel && cat.energy >= 58 && !cat.pregnant && !isDoraCat) {
        const wheelChance = (cat.ageStage === 'kitten' ? 0.34 : (cat.energy >= 78 ? 0.22 : 0.12)) * (mod.zoomieChance || 1);
        if (Math.random() < clamp(wheelChance, 0.08, 0.45)) {
          const freeWheels = this._getSpotIdsByRole('wheel').filter((id) => C.SPOTS[id] && !this._isSpotOccupied(id, cat.id));
          if (freeWheels.length > 0) {
            this._goToSpot(cat, C.SPOTS[pick(freeWheels)], 'run_wheel', 10);
            return;
          }
        }
      }
      if (Math.random() < 0.42) {
        const funPool = [];
        // ⬆️ 所有有高度的家具猫咪都可以尝试起跳登顶（根据体重/年龄/高度会真实触发蓄力起跳或没跳稳滑落！）
        if (this.furniture.table) this._getSpotIdsByRole('tableTop').forEach((id) => funPool.push({ id, st: 'loaf' }));
        if (this.furniture.bookshelf) this._getSpotIdsByRole('bookshelfTop').forEach((id) => funPool.push({ id, st: 'sit' }));
        if (this.furniture.retroTv) {
          this._getSpotIdsByRole('tv').forEach((id) => funPool.push({ id, st: 'watch_tv' }));
          this._getSpotIdsByRole('tvTop').forEach((id) => funPool.push({ id, st: 'loaf' }));
        }
        if (this.furniture.fishTank) this._getSpotIdsByRole('tankTop').forEach((id) => funPool.push({ id, st: 'loaf' }));
        if (this.furniture.airCon && !isDoraCat) this._getSpotIdsByRole('acTop').forEach((id) => funPool.push({ id, st: 'sit' }));
        if (this.furniture.plantStand) this._getSpotIdsByRole('plantTop').forEach((id) => funPool.push({ id, st: 'sit' }));
        if (this.furniture.miniPiano) {
          this._getSpotIdsByRole('piano').forEach((id) => funPool.push({ id, st: 'play_piano' }));
          this._getSpotIdsByRole('pianoTop').forEach((id) => funPool.push({ id, st: 'loaf' }));
        }
        if (this.furniture.smartLitter) this._getSpotIdsByRole('slTop').forEach((id) => funPool.push({ id, st: 'sit' }));
        // ⛺ 钻入式温馨猫窝（猫爬架猫窝洞 / 三角猫帐篷 / 太空舱吊篮窝 — 钻进去后会显示状态猫猫头！）
        if (!isDoraCat) this._getSpotIdsByRole('treeHouse').forEach((id) => funPool.push({ id, st: 'sleep' }));
        if (this.furniture.hammockPod) this._getSpotIdsByRole('hammock').forEach((id) => funPool.push({ id, st: 'sleep' }));
        if (this.furniture.catTent) this._getSpotIdsByRole('tent').forEach((id) => funPool.push({ id, st: 'sleep' }));
        if (this.furniture.catWheel && cat.energy > 45) this._getSpotIdsByRole('wheel').forEach((id) => funPool.push({ id, st: 'run_wheel' }));
        if (this.furniture.catGrass && !isDoraCat) this._getSpotIdsByRole('grass').forEach((id) => funPool.push({ id, st: 'eat_grass' }));
        if (this.furniture.cactusScratcher && !isDoraCat) this._getSpotIdsByRole('cactus').forEach((id) => funPool.push({ id, st: 'scratch_furn', target: 'cactus' }));
        const freeFun = funPool.filter((f) => C.SPOTS[f.id] && !this._isSpotOccupied(f.id, cat.id));
        if (freeFun.length > 0) {
          const chosenFun = pick(freeFun);
          if (chosenFun.target) cat.scratchTarget = chosenFun.target;
          this._goToSpot(cat, C.SPOTS[chosenFun.id], chosenFun.st, 15);
          return;
        }
      }

      // 3.55 如果买了发光像素鱼缸，11% 概率主动走去任意鱼缸前半身站立看金鱼
      if (this.furniture.fishTank && Math.random() < 0.11) {
        const tanks = this._getSpotIdsByRole('fishTank').filter((id) => !this._isSpotOccupied(id, cat.id));
        if (tanks.length > 0) {
          this._goToSpot(cat, C.SPOTS[pick(tanks)], 'stand', 12);
          return;
        }
      }

      // 3.65 🌬️ 开窗 + 拉开窗帘 + 已安全封窗时，猫咪超爱主动跳上窗台眯眼吹小风！
      if (this.windowOpen && !this.curtainClosed && !isCold && Math.random() < (this.isWindowScreenSafe() ? 0.24 : 0.08)) {
        const wSpots = ['windowSill'];
        if (this.houseLevel >= 1 && C.SPOTS.windowSill2) wSpots.push('windowSill2');
        if (this.houseLevel >= 2 && C.SPOTS.windowSill3) wSpots.push('windowSill3');
        const freeW = wSpots.filter((id) => C.SPOTS[id] && !this._isSpotOccupied(id, cat.id));
        if (freeW.length > 0) {
          const targetW = C.SPOTS[pick(freeW)];
          if (this.isWindowScreenSafe()) {
            this._goToSpot(cat, targetW, 'window_breeze', 16);
            return;
          } else if (!(cat.breedMeta && cat.breedMeta.specialDora) && Math.random() < 0.45) {
            this._goToSpot(cat, targetW, 'window_danger', 16);
            return;
          }
        }
      }

      // 3.6 白天/黄昏偶尔专门走去阳光光斑里揣手晒太阳（含侧厅新阳光斑！）
      if ((this.timeOfDay === 'day' || this.timeOfDay === 'sunset') && Math.random() < 0.16) {
        const sunCandidates = ['sunbeam'];
        if (this.houseLevel >= 1 && C.SPOTS.sunbeam2) sunCandidates.push('sunbeam2');
        const freeSun = sunCandidates.filter((id) => !this._isSpotOccupied(id, cat.id));
        if (freeSun.length > 0) {
          this._goToSpot(cat, C.SPOTS[pick(freeSun)], Math.random() < 0.6 ? 'loaf' : 'sleep', 12);
          return;
        }
      }

      // 4. MBTI 与奶牛猫(猫中哈士奇)驱动的跑酷/螃蟹步概率
      const nightBoost = this.timeOfDay === 'night' ? 2.4 : 1.0;
      const chaoticMult = (cat.breedMeta && cat.breedMeta.chaotic) ? 1.6 : 1.0;
      const zoomProb = 0.042 * cat.statsMod.zoomieChance * mod.zoomieMult * nightBoost;
      if (cat.energy >= 66 && Math.random() < zoomProb) {
        if (Math.random() < 0.32 * chaoticMult) {
          if (cat.z > 0.5) {
            this._startJump(cat, this._nearbyFloorPoint(cat.x, cat.y), 'crab_walk', 10);
          } else {
            this._releaseSpot(cat);
            cat.state = 'crab_walk';
            const wMid = this.getWorldWidth() * 0.5;
            cat.targetX = cat.x < wMid ? rand(wMid + 12, this.getWorldWidth() - 22) : rand(18, Math.max(48, wMid - 14));
            cat.targetY = clamp(cat.y + rand(-10, 10), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
            cat.stateTimer = 3.2;
          }
          Audio.hiss();
          this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '🦀 螃蟹步横走!', '#ffb703');
        } else {
          this._startZoomies(cat);
        }
        return;
      }

      // 5. 多猫丰富社交互动：互相追逐打闹 / 互相舔毛 / 闻屁屁打招呼 / 贴贴蹭头！
      if (this.cats.length >= 2 && this.cuddleCooldown <= 0 && !this.activeFight && Math.random() < Math.min(0.65, mod.socialChance * 1.35)) {
        const partner = this.cats.find(
          (other) => other.id !== cat.id && other.z < 1 && (other.state === 'sit' || other.state === 'wander' || other.state === 'loaf')
        );
        if (partner) {
          const partnerIsDora = Boolean(partner.breedMeta && partner.breedMeta.specialDora);
          const partnerIsPanda = Boolean(partner.breedMeta && partner.breedMeta.specialPanda);
          if (cat.z > 0.5) {
            this._startJump(cat, this._nearbyFloorPoint(cat.x, cat.y), 'wander', 10);
          } else {
            const roll = Math.random();
            if (roll < 0.42 && cat.energy > 42 && partner.energy > 38) {
              this._startPlayChase(cat, partner);
            } else if (roll < 0.64 && !partnerIsDora && !partnerIsPanda) {
              this._startMutualGroom(cat, partner);
            } else if (roll < 0.84 && !partnerIsDora) {
              this._startSniffGreet(cat, partner);
            } else {
              this._startCuddle(cat, partner);
            }
          }
          return;
        }
      }

      // 5.5 领地老大专属习性：偏爱先走到猫爬架下方再跳上顶层俯视全场！
      if (isAlpha && cat.spotId !== 'treeTop' && !this._isSpotOccupied('treeTop', cat.id) && Math.random() < 0.3) {
        this._goToSpot(cat, C.SPOTS.treeTop, 'loaf', 16);
        return;
      }

      // 6. 如果当前已经在高台/大床/沙发上，大部分时间懒洋洋赖着不动
      if (cat.spotId && Math.random() < (mod.isE ? 0.65 : 0.78)) {
        // 梗 #4：在壁挂猫架上偶尔手欠把水杯推下去！
        if (cat.spotId === 'wallShelf' && !this.shelfCup.fallen && this.cupKnockCooldown <= 0 && Math.random() < (cat.breedMeta && cat.breedMeta.chaotic ? 0.55 : 0.28)) {
          this.knockShelfCup(cat);
        }
        const onSoft = cat.spotId === 'sofaLeft' || cat.spotId === 'sofaRight' || cat.spotId === 'bedLeft' || cat.spotId === 'bedRight' || cat.spotId === 'rugCenter';
        const kneadChance = onSoft ? (this.furniture.creamSofa || this.furniture.cozyBed ? 0.28 : 0.16) : 0;
        const r = Math.random();
        if (r < kneadChance && cat.mood >= 60) {
          cat.state = 'knead';
          cat.stateTimer = rand(6.5, 10.0);
          Audio.purr();
        } else if (onSoft && cat.mood >= 72 && r < 0.34) {
          cat.state = 'belly_up';
          cat.stateTimer = rand(12.0, 20.0);
        } else if (cat.spotId === 'windowSill' && r < 0.1) {
          cat.state = 'stand';
          cat.stateTimer = rand(4.0, 6.0);
        } else if (r < 0.54) {
          cat.state = 'loaf';
          cat.stateTimer = rand(14.0, 24.0);
        } else if (r < 0.64) {
          cat.state = 'scratch_ear';
          cat.stateTimer = rand(3.5, 5.2);
        } else if (r < 0.72) {
          cat.state = 'groom';
          cat.stateTimer = rand(4.5, 7.0);
        } else if (r < 0.80) {
          cat.stretchAngle = Math.floor(Math.random() * 4);
          cat.state = 'side_stretch';
          cat.stateTimer = 3.4;
        } else {
          cat.state = 'sleep';
          cat.stateTimer = rand(22.0, 36.0);
        }
        return;
      }

      // 7. 根据 I/E 与大床/天气偏好决定是否前往全屋任意高台/纸箱（温和克制跳高频率，只在真想上高台时才起跳！）
      if (Math.random() < (isCold ? 0.42 : isHot ? 0.16 : mod.soloPerchChance * 0.52)) {
        const perchSpots = mod.isE
          ? [...this._getSpotIdsByRole('sofa'), ...this._getSpotIdsByRole('treeMid'), ...this._getSpotIdsByRole('treeTop'), ...(isCold ? [] : ['windowSill'])]
          : [...this._getSpotIdsByRole('box'), ...this._getSpotIdsByRole('treeTop'), ...this._getSpotIdsByRole('treeMid'), ...this._getSpotIdsByRole('sofa'), ...(isCold ? [] : ['wallShelf', 'windowSill'])];
        if (!isHot) perchSpots.unshift(...this._getSpotIdsByRole('bed'));
        if (this.furniture.table) perchSpots.push(...this._getSpotIdsByRole('tableTop'));
        if (this.furniture.bookshelf) perchSpots.push(...this._getSpotIdsByRole('bookshelfTop'));
        if (this.furniture.hammockPod) perchSpots.push(...this._getSpotIdsByRole('hammock'));
        if (this.houseLevel >= 1 && C.SPOTS.windowSill2 && !isCold) perchSpots.push('windowSill2');
        if (this.houseLevel >= 2 && C.SPOTS.windowSill3 && !isCold) perchSpots.push('windowSill3', 'catwalkL', 'catwalkR');
        const free = perchSpots.filter((id) => C.SPOTS[id] && !this._isSpotOccupied(id, cat.id));
        if (free.length > 0) {
          const chosen = C.SPOTS[pick(free)];
          let landState = 'loaf';
          if (chosen.id === 'cardboardBox' || chosen.role === 'box') landState = 'hide_box';
          else if ((chosen.id === 'windowSill' || chosen.id === 'windowSill2' || chosen.id === 'windowSill3') && Math.random() < 0.14) landState = 'stand';
          else if ((chosen.id === 'sofaLeft' || chosen.id === 'sofaRight' || chosen.id === 'bedLeft' || chosen.id === 'bedRight' || chosen.role === 'sofa' || chosen.role === 'bed') && Math.random() < 0.32) landState = 'knead';
          else if (Math.random() < 0.42) landState = 'sleep';
          this._goToSpot(cat, chosen, landState, 16);
          return;
        }
      }

      // 8. 在地板悠闲闲逛（扩建后主动跨厅探索右侧新房间，动态算足走路时长，绝不半路停下！）
      if (cat.z > 0.5) {
        this._startJump(cat, this._nearbyFloorPoint(cat.x, cat.y, cat.id), 'wander', 10);
      } else {
        this._releaseSpot(cat);
        cat.z = 0;
        cat.state = 'wander';
        const pt = this._pickRoamPoint(cat);
        cat.targetX = pt.x;
        cat.targetY = pt.y;
        const walkNeed = dist(cat.x, cat.y, pt.x, pt.y) / 10.5 + 2.5;
        cat.stateTimer = isCold ? Math.min(8.5, Math.max(3.5, walkNeed * 0.7)) : Math.max(rand(4.5, 7.5), walkNeed);
      }
    }

    _updateCat(cat, dt) {
      // 🌿 未封窗溜去一楼绿化带冒险中：暂时不在屋内，等主人一键抱回家（绝不永久丢失！）
      if (cat.state === 'escaped') return;

      // 🏥 住院治疗中：真的不在家，倒计时结束后痊愈出院回家（出院后进入 50s 嗜睡与低胃口静养恢复期！）
      if (cat.state === 'at_vet') {
        cat.vetTimer = Math.max(0, (cat.vetTimer || 0) - dt);
        if (cat.vetTimer <= 0) {
          cat.sick = null;
          cat.mood = 76;
          cat.energy = 38;
          cat.hunger = Math.max(cat.hunger, 64);
          cat.postMedicalTimer = 50;
          cat.postMedicalReason = 'hospital';
          cat.x = 68;
          cat.y = 148;
          cat.z = 16;
          this._startJump(cat, { x: 68, y: 148, z: 0 }, 'sleep', 10);
          if (Audio.vetHeal) Audio.vetHeal();
          else Audio.meow(cat.pitch, 'happy');
          this._spawnSparkles(72, 142, 10);
          this._spawnHearts(72, 138, 4);
          this.spawnFloatingText(72, 132, `🏥 ${cat.name}出院啦! 犯困静养中~`, '#72efdd');
          this.toast(`🏥 ${this.getDisplayName(cat)} 病好出院回家啦！刚治疗完一小段时间会比较嗜睡、不爱吃饭，让它安安静静多睡会儿哦~`);
          this.save();
          this._notifyUI();
        }
        return;
      }

      if (cat.petCd > 0) cat.petCd = Math.max(0, cat.petCd - dt);
      if (cat.wandJumpCd > 0) cat.wandJumpCd = Math.max(0, cat.wandJumpCd - dt);
      if (cat.vaultCd > 0) cat.vaultCd = Math.max(0, cat.vaultCd - dt);
      if (cat.playSwapCd > 0) cat.playSwapCd = Math.max(0, cat.playSwapCd - dt);
      if (cat.escapePerchCd > 0) cat.escapePerchCd = Math.max(0, cat.escapePerchCd - dt);
      if (cat.squash > 0) cat.squash = Math.max(0, cat.squash - dt);
      if ((cat.breedCooldown || 0) > 0) cat.breedCooldown = Math.max(0, cat.breedCooldown - dt);
      if ((cat.dewormTimer || 0) > 0) cat.dewormTimer = Math.max(0, cat.dewormTimer - dt);
      if ((cat.checkupBuff || 0) > 0) cat.checkupBuff = Math.max(0, cat.checkupBuff - dt);
      if ((cat.postMedicalTimer || 0) > 0) {
        cat.postMedicalTimer = Math.max(0, cat.postMedicalTimer - dt);
        if (cat.postMedicalTimer <= 0) {
          cat.postMedicalReason = null;
          cat.energy = Math.max(cat.energy, 72);
          this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `✨ ${cat.name}恢复元气和好胃口啦!`, '#95d5b2');
        }
      }
      if ((cat.coneTimer || 0) > 0) {
        cat.coneTimer = Math.max(0, cat.coneTimer - dt);
        if (cat.coneTimer <= 0) {
          this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `✨ ${cat.name} 摘掉伊丽莎白圈啦!`, '#72efdd');
        }
      }

      // 🤰 孕期倒计时推进 & 到点平安分娩小奶猫！
      if (cat.pregnant && Number.isFinite(cat.pregnant.timer)) {
        cat.pregnant.timer = Math.max(0, cat.pregnant.timer - dt);
        if (Math.random() < 0.004 && !cat.bubble) {
          this._setBubble(cat, 'pregnant', 2.8);
        }
        if (cat.pregnant.timer <= 0) {
          this._deliverKittens(cat);
        }
      }

      // 🌱 家庭繁育小猫温和成长：先做可爱小奶猫，学会上盆与捕猎会加速成长，最终长成帅气成年猫！
      if (cat.motherId && (cat.isBaby || cat.ageStage === 'kitten')) {
        const learnBoost = (cat.litterTrained ? 1.25 : 1.0) * ((cat.huntSkill || 0) >= 100 ? 1.25 : 1.0);
        cat.growthTimer = (Number.isFinite(cat.growthTimer) ? cat.growthTimer : 0) + dt * learnBoost;
        const babyDur = (C.BREEDING && C.BREEDING.BABY_GROW_DURATION) || 260;
        const adultDur = (C.BREEDING && C.BREEDING.ADULT_GROW_DURATION) || 540;
        if (cat.isBaby && cat.growthTimer >= babyDur) {
          cat.isBaby = false;
          cat.ageMonths = 4;
          cat.litterTrained = true;
          cat.weight = Math.max(cat.weight || 1.2, Math.round(rand(2.0, 2.6) * 10) / 10);
          this._releaseCareLink(cat);
          this._spawnSparkles(cat.x + 6, cat.y - cat.z - 4, 10);
          if (Audio.vetHeal) Audio.vetHeal();
          this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 14, `🎉 ${cat.name}长成活泼小幼猫啦!`, '#ffd166');
          this.toast(`🌱 喜报！小奶猫 ${cat.name} 已经断奶长大成 4 个月的小幼猫，学会自己照顾自己啦~`);
          this.save();
          this._notifyUI();
        } else if (!cat.isBaby && cat.ageStage === 'kitten' && cat.growthTimer >= adultDur) {
          cat.ageStage = 'adult';
          cat.ageMonths = 12;
          cat.weight = Math.max(cat.weight || 3.2, Math.round(rand(3.6, 4.8) * 10) / 10);
          this._spawnSparkles(cat.x + 6, cat.y - cat.z - 4, 12);
          if (Audio.vetHeal) Audio.vetHeal();
          this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 14, `🎂 ${cat.name}成年啦!`, '#72efdd');
          this.toast(`🎂 ${cat.name} 满 1 岁成年啦！现在既可以去医院绝育，也能组建自己的小家庭哦~`);
          this.save();
          this._notifyUI();
        }
      }
      if (cat.bubbleTimer > 0) {
        cat.bubbleTimer -= dt;
        if (cat.bubbleTimer <= 0) cat.bubble = null;
      }
      if ((cat.sneezeAnim || 0) > 0) {
        cat.sneezeAnim = Math.max(0, cat.sneezeAnim - dt);
      }
      // 🤧 寒冷打喷嚏机制：室温偏低且没保暖时，猫猫会缩着身子时不时“阿嚏!”打喷嚏并喷出小白气！
      if (
        !cat.sick &&
        !(cat.breedMeta && cat.breedMeta.specialDora) &&
        this.isColdForCat(cat) &&
        cat.state !== 'at_vet' && cat.state !== 'fight' && cat.state !== 'jump' &&
        cat.state !== 'hide_box' && cat.state !== 'stress' && cat.state !== 'warm_heater'
      ) {
        const rate = cat.state === 'shiver' ? 2.1 : 1.0;
        cat.sneezeCd = (cat.sneezeCd ?? rand(6, 12)) - dt * rate;
        if (cat.sneezeCd <= 0) {
          cat.sneezeCd = rand(9, 17);
          cat.sneezeAnim = 0.65;
          cat.squash = 0.25;
          Audio.sneeze();
          this._setBubble(cat, 'cold', 3.0);
          const dir = cat.dir >= 0 ? 1 : -1;
          for (let i = 0; i < 3; i++) {
            this.particles.push({
              type: 'dust',
              x: cat.x + (dir > 0 ? 11 : 1),
              y: cat.y - cat.z + 2,
              vx: dir * rand(14, 26),
              vy: rand(-8, 4),
              life: 0.35,
            });
          }
          this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '🤧 阿嚏! 好冷喵~', '#90e0ef');
        }
      }
      // 😉 凯蒂猫专属定时抛 Wink 媚眼（附星光叮铃声 + 粉色小星星！）
      if (cat.breedMeta && cat.breedMeta.specialKitty) {
        if ((cat.winkTimer || 0) > 0) {
          cat.winkTimer = Math.max(0, cat.winkTimer - dt);
        } else if (cat.state !== 'sleep' && cat.state !== 'belly_up' && cat.state !== 'side_stretch' && cat.state !== 'hide_box') {
          cat.winkCd = (cat.winkCd || 14) - dt;
          if (cat.winkCd <= 0) {
            cat.winkCd = rand(14, 24);
            cat.winkTimer = 1.6;
            if (Audio.wink) Audio.wink();
            this._spawnHearts(cat.x + 8, cat.y - cat.z - 6, 1);
            this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '😉 Wink~', '#ff8fab');
          }
        }
      }

      // 🧭 V0.7.0 修正版防卡死脱困检测：按 1.6 秒真实总位移判定（彻底修复高刷新率逐帧误判导致猫咪动不动原地起跳的 BUG！脱困改用平滑重选步行目标，绝不乱跳！）
      const movingFloorStates = (
        cat.state === 'wander' || cat.state === 'zoomies' ||
        cat.state === 'play_run' || cat.state === 'play_chase' ||
        cat.state === 'chase_mouse' || cat.state === 'crab_walk'
      );
      if (movingFloorStates && cat.z < 1 && !cat.jump) {
        if (!Number.isFinite(cat._stuckSampleX)) {
          cat._stuckSampleX = cat.x;
          cat._stuckSampleY = cat.y;
          cat._stuckTimer = 0;
        }
        cat._stuckTimer = (cat._stuckTimer || 0) + dt;
        if (cat._stuckTimer >= 1.6) {
          const totalMoved = dist(cat.x, cat.y, cat._stuckSampleX, cat._stuckSampleY);
          cat._stuckSampleX = cat.x;
          cat._stuckSampleY = cat.y;
          cat._stuckTimer = 0;
          if (totalMoved < 2.8) {
            // 确实原地被家具或同伴死死顶住了 → 平滑换一个空旷步行目标或坐下休息（绝不乱起跳！）
            if (cat.state === 'wander' && !cat.pendingJump && !cat.pendingFloorGoal) {
              const freePt = this._pickClearFloorPoint(
                clamp(cat.x + rand(-28, 28), C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 4),
                clamp(cat.y + rand(-20, 20), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6),
                16, 12, cat.id
              );
              cat.targetX = freePt.x;
              cat.targetY = freePt.y;
              cat.stateTimer = Math.max(cat.stateTimer || 4, 4);
            } else {
              cat.pendingFloorGoal = null;
              cat.pendingJump = null;
              cat.state = 'sit';
              cat.stateTimer = rand(3.5, 6.0);
            }
          }
        }
      } else {
        cat._stuckTimer = 0;
        cat._stuckSampleX = cat.x;
        cat._stuckSampleY = cat.y;
      }

      // 生理数值自然变化（更加佛系舒缓的养猫节奏，减少频繁吃喝拉屎！）
      const isDoraCat = Boolean(cat.breedMeta && cat.breedMeta.specialDora);
      if (isDoraCat) cat.bladder = 0;

      if (cat.state === 'sleep') {
        cat.energy = clamp(cat.energy + 3.6 * dt, 0, 100);
        cat.hunger = clamp(cat.hunger - 0.10 * cat.statsMod.hungerDrain * dt, 0, 100);
        cat.mood = clamp(cat.mood + 1.0 * dt, 0, 100);
      } else if (cat.state === 'eat') {
        if (cat.usingAutoFeeder) {
          const eatAmt = Math.min(this.autoFeederFood || 0, 11 * dt);
          this.autoFeederFood = Math.max(0, (this.autoFeederFood || 0) - eatAmt);
          cat.hunger = clamp(cat.hunger + eatAmt * 1.55, 0, 100);
          if (!isDoraCat) cat.bladder = clamp(cat.bladder + eatAmt * 0.28, 0, 100);
          cat.mood = clamp(cat.mood + 3.0 * dt, 0, 100);
        } else {
          const eatAmt = Math.min(this.food, 11 * dt);
          this.food = Math.max(0, this.food - eatAmt);
          cat.hunger = clamp(cat.hunger + eatAmt * 1.55, 0, 100);
          if (!isDoraCat) cat.bladder = clamp(cat.bladder + eatAmt * 0.28, 0, 100);
          cat.mood = clamp(cat.mood + 3.0 * dt, 0, 100);
        }
      } else if (cat.state === 'drink') {
        if (cat.usingWaterFountain) {
          const drinkAmt = Math.min(this.waterFountainWater || 0, 18 * dt);
          this.waterFountainWater = Math.max(0, (this.waterFountainWater || 0) - drinkAmt * 0.55);
          cat.thirst = clamp((cat.thirst || 50) + drinkAmt * 1.7, 0, 100);
          if (!isDoraCat) cat.bladder = clamp(cat.bladder + drinkAmt * 0.22, 0, 100);
          cat.mood = clamp(cat.mood + 2.5 * dt, 0, 100);
        } else {
          const drinkAmt = Math.min(this.water, 18 * dt);
          this.water = Math.max(0, this.water - drinkAmt * 0.55);
          cat.thirst = clamp((cat.thirst || 50) + drinkAmt * 1.7, 0, 100);
          if (!isDoraCat) cat.bladder = clamp(cat.bladder + drinkAmt * 0.22, 0, 100);
          cat.mood = clamp(cat.mood + 2.5 * dt, 0, 100);
        }
      } else if (cat.state === 'zoomies') {
        cat.energy = clamp(cat.energy - 4.0 * dt, 0, 100);
        cat.hunger = clamp(cat.hunger - 0.55 * dt, 0, 100);
        cat.thirst = clamp((cat.thirst || 80) - 0.50 * dt, 0, 100);
        cat.mood = clamp(cat.mood + 2.0 * dt, 0, 100);
      } else {
        const pregHungerMult = cat.pregnant ? 1.45 : (cat.isBaby ? 1.25 : 1.0);
        const babyEnergyDrainMult = cat.isBaby ? 0.42 : 1.0; // 小奶猫精力极旺盛，很难玩累！
        cat.hunger = clamp(cat.hunger - 0.16 * cat.statsMod.hungerDrain * cat.mbtiMod.hungerMult * pregHungerMult * dt, 0, 100);
        cat.thirst = clamp((cat.thirst || 80) - 0.14 * dt, 0, 100);
        cat.energy = clamp(cat.energy - 0.26 * cat.statsMod.energyDrain * cat.mbtiMod.energyMult * babyEnergyDrainMult * dt, 0, 100);
        if (!isDoraCat) cat.bladder = clamp(cat.bladder + (cat.isBaby ? 0.18 : 0.10) * dt, 0, 100);
        const odorProtected = Boolean(this.buffs && (this.buffs.odorShield || 0) > 0);
        if ((!odorProtected && this.poops.length >= cat.mbtiMod.dirtyThreshold) || this.furballs.length >= 4) {
          cat.mood = clamp(cat.mood - 0.7 * dt, 0, 100);
        }
        if (this.furniture.castleTree) {
          cat.mood = clamp(cat.mood + 0.35 * dt, 0, 100);
        }
      }

      // 新猫应激状态：缩在纸箱缓慢适应，不受逗猫棒吸引，适应完开心跳出纸箱！
      if (cat.state === 'stress') {
        cat.stressLevel = Math.max(0, (cat.stressLevel || 0) - 2.6 * dt);
        cat.stateTimer -= dt;
        if (cat.stressLevel <= 0 || cat.stateTimer <= 0) {
          cat.stressLevel = 0;
          this._releaseSpot(cat);
          this._startJump(cat, { x: 46, y: 158, z: 0 }, 'sit', 13, null, { skipPrep: true, forceSuccess: true });
          this._setBubble(cat, 'heart', 2.0);
          Audio.meow(cat.pitch, 'happy');
          this.spawnFloatingText(cat.x + 6, cat.y - 12, `✨ ${cat.name}适应新家钻出纸箱啦!`, '#72efdd');
          this._notifyUI();
        }
        return;
      }

      // 防浮空硬性保护：纯地板运动状态强制贴地 (z = 0)；在高台追逗猫棒时允许保留 spotId 的高度
      if (
        cat.state === 'wander' ||
        cat.state === 'zoomies' ||
        cat.state === 'crab_walk' ||
        cat.state === 'chase_mouse' ||
        cat.state === 'eat' ||
        cat.state === 'bury_food' ||
        cat.state === 'hide_box' ||
        cat.state === 'hide_under' ||
        cat.state === 'peek_behind' ||
        cat.state === 'panda_roll' ||
        (cat.state === 'play_chase' && !cat.spotId) ||
        cat.state === 'play_run' ||
        cat.state === 'sniff_greet' ||
        (cat.state === 'scratch_furn' && cat.scratchTarget !== 'curtain' && cat.scratchTarget !== 'screen') ||
        cat.state === 'play_piano' ||
        cat.state === 'run_wheel' ||
        cat.state === 'watch_tv' ||
        cat.state === 'eat_grass' ||
        cat.state === 'mouse_release' ||
        cat.state === 'wait_queue' ||
        cat.state === 'drink' ||
        cat.state === 'beg' ||
        cat.state === 'poop' ||
        cat.state === 'bury' ||
        cat.state === 'follow_mom' ||
        cat.state === 'nurse' ||
        cat.state === 'nursing_mom' ||
        cat.state === 'carry_kitten' ||
        cat.state === 'teach_litter' ||
        cat.state === 'learn_litter' ||
        cat.state === 'teach_hunt' ||
        cat.state === 'learn_hunt' ||
        (cat.state === 'chase' && !cat.spotId)
      ) {
        cat.z = 0;
      }

      // ============ 🍼 V0.8.0 母子育幼专属状态机 ============
      // 1) 小奶猫被猫妈妈叼着后颈：位置精准同步挂在妈妈嘴边！
      if (cat.state === 'carried_by_mom') {
        const mom = this.cats.find((c) => c.id === cat.carriedByMomId);
        if (!mom || mom.state !== 'carry_kitten' || mom.carryingKittenId !== cat.id) {
          cat.carriedByMomId = null;
          cat.z = 0;
          cat.state = 'sit';
          cat.stateTimer = 3.5;
          return;
        }
        const mDir = mom.dir >= 0 ? 1 : -1;
        cat.x = mom.x + (mDir > 0 ? 8 : -4);
        cat.y = mom.y + 1;
        cat.z = 2;
        cat.dir = mDir;
        return;
      }

      // 2) 猫妈妈叼着小奶猫后颈走向目的地
      if (cat.state === 'carry_kitten') {
        const kid = this.cats.find((c) => c.id === cat.carryingKittenId);
        if (!kid || kid.state !== 'carried_by_mom') {
          cat.carryingKittenId = null;
          cat.carryDest = null;
          cat.state = 'sit';
          cat.stateTimer = 3.5;
          return;
        }
        cat.stateTimer -= dt;
        const dest = cat.carryDest || { x: cat.targetX, y: cat.targetY, label: '温暖角落' };
        const dx = dest.x - cat.x;
        const dy = dest.y - cat.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > 5 && cat.stateTimer > 0) {
          const spd = this.getCatMoveSpeed(cat, 'wander_goal') * 0.82;
          const nav = this._steerOrVaultFurniture(cat, (dx / d) * spd, (dy / d) * spd, spd, dest.x, dest.y);
          cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
          cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
          cat.dir = dx >= 0 ? 1 : -1;
          kid.x = cat.x + (cat.dir >= 0 ? 8 : -4);
          kid.y = cat.y + 1;
          kid.z = 2;
          kid.dir = cat.dir;
        } else {
          // 温柔把小奶猫放到目的地并蹭蹭它！
          kid.carriedByMomId = null;
          kid.x = clamp(cat.x + (cat.dir >= 0 ? 8 : -6), C.FLOOR_BOUNDS.minX + 3, C.FLOOR_BOUNDS.maxX - 6);
          kid.y = clamp(cat.y + 2, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 4);
          kid.z = 0;
          kid.state = 'sit';
          kid.stateTimer = rand(4.5, 7.0);
          kid.mood = clamp(kid.mood + 10, 0, 100);
          cat.carryingKittenId = null;
          cat.carryDest = null;
          cat.state = 'groom';
          cat.stateTimer = rand(3.5, 5.5);
          this._spawnHearts(kid.x + 4, kid.y - 6, 3);
          this.spawnFloatingText(kid.x + 4, kid.y - 12, `💕 送到${dest.label || '安全区'}啦~`, '#ff8fab');
        }
        return;
      }

      // 3) 小奶猫紧跟猫妈妈（follow_mom）
      if (cat.state === 'follow_mom') {
        cat.stateTimer -= dt;
        const mom = this._getAvailableMom(cat);
        if (!mom) {
          this._chooseNextAction(cat);
          return;
        }
        // 饿了立刻就近找妈妈吃奶！
        if (cat.hunger <= 55 && !mom.sick && !mom.carryingKittenId && mom.state !== 'sleep' && mom.state !== 'poop') {
          if (this._startNursing(cat, mom)) return;
        }
        const goalX = clamp(mom.x + (mom.dir >= 0 ? -9 : 11), C.FLOOR_BOUNDS.minX + 3, C.FLOOR_BOUNDS.maxX - 6);
        const goalY = clamp(Math.max(mom.y + 2, C.FLOOR_BOUNDS.minY + 3), C.FLOOR_BOUNDS.minY + 3, C.FLOOR_BOUNDS.maxY - 5);
        const dx = goalX - cat.x;
        const dy = goalY - cat.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > 11) {
          const spd = this.getCatMoveSpeed(cat, 'wander_goal') * 1.12;
          const nav = this._steerOrVaultFurniture(cat, (dx / d) * spd, (dy / d) * spd, spd, goalX, goalY);
          cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
          cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
          cat.dir = dx >= 0 ? 1 : -1;
        } else {
          cat.dir = mom.x >= cat.x ? 1 : -1;
        }
        if (cat.stateTimer <= 0) {
          this._chooseNextAction(cat);
        }
        return;
      }

      // 4) 小奶猫吃奶（nurse）与猫妈妈哺乳（nursing_mom）
      if (cat.state === 'nurse' || cat.state === 'nursing_mom') {
        cat.stateTimer -= dt;
        if (cat.state === 'nurse') {
          cat.hunger = clamp(cat.hunger + 7.5 * dt, 0, 100);
          cat.thirst = clamp((cat.thirst || 70) + 5.0 * dt, 0, 100);
          cat.mood = clamp(cat.mood + 3.5 * dt, 0, 100);
          cat.affection = clamp(cat.affection + 0.6 * dt, 0, 100);
          if (Math.random() < 0.08) this._spawnHearts(cat.x + 4, cat.y - 5, 1);
        } else {
          cat.hunger = clamp(cat.hunger - 0.8 * dt, 10, 100);
          cat.mood = clamp(cat.mood + 2.5 * dt, 0, 100);
          cat.affection = clamp(cat.affection + 0.5 * dt, 0, 100);
        }
        if (cat.stateTimer <= 0) {
          const wasBaby = cat.state === 'nurse';
          cat.carePartnerId = null;
          cat.state = 'sit';
          cat.stateTimer = rand(3.5, 5.5);
          if (wasBaby) {
            this.spawnFloatingText(cat.x + 4, cat.y - 11, '🍼 喝饱饱打奶嗝~', '#fff3d6');
          }
        }
        return;
      }

      // 5) 猫妈妈演示教用猫砂盆（teach_litter）与小奶猫学习（learn_litter）
      if (cat.state === 'teach_litter' || cat.state === 'learn_litter') {
        cat.stateTimer -= dt;
        if (cat.state === 'teach_litter' && Math.random() < 0.25) {
          this.particles.push({
            type: 'kibble',
            x: cat.x + rand(2, 10),
            y: cat.y + 6,
            vx: rand(-10, 10),
            vy: rand(-14, -5),
            life: 0.3,
            color: '#e9d8a6',
          });
        }
        if (cat.stateTimer <= 0) {
          const wasLearner = cat.state === 'learn_litter';
          cat.carePartnerId = null;
          cat.state = 'sit';
          cat.stateTimer = rand(3.5, 5.5);
          if (wasLearner) {
            const prevTrained = Boolean(cat.litterTrained);
            cat.litterSkill = clamp((cat.litterSkill || 0) + 50, 0, 100);
            if (cat.litterSkill >= 100) {
              cat.litterTrained = true;
              if (!prevTrained) {
                if (Audio.vetHeal) Audio.vetHeal();
                this._spawnSparkles(cat.x + 5, cat.y - 4, 8);
                this.spawnFloatingText(cat.x + 5, cat.y - 13, `🎓 ${cat.name}学会用猫砂盆啦!`, '#72efdd');
                this.toast(`🎓 太棒了！在猫妈妈示范下，小奶猫 ${cat.name} 彻底学会自己去猫砂盆上厕所啦！`);
              }
            } else {
              this.spawnFloatingText(cat.x + 5, cat.y - 12, `🪨 如厕学习进度 ${cat.litterSkill}%`, '#ffe6a7');
            }
            this.save();
            this._notifyUI();
          }
        }
        return;
      }

      // 6) 猫妈妈演示教捕猎（teach_hunt）与小奶猫练习（learn_hunt）
      if (cat.state === 'teach_hunt' || cat.state === 'learn_hunt') {
        cat.stateTimer -= dt;
        if (Math.random() < 0.14) this._spawnDust(cat.x + 4, cat.y + 6, 1);
        if (cat.stateTimer <= 0) {
          const wasLearner = cat.state === 'learn_hunt';
          cat.carePartnerId = null;
          cat.state = 'sit';
          cat.stateTimer = rand(3.5, 5.5);
          if (wasLearner) {
            const prevDone = (cat.huntSkill || 0) >= 100;
            cat.huntSkill = clamp((cat.huntSkill || 0) + 50, 0, 100);
            cat.mood = clamp(cat.mood + 12, 0, 100);
            if (cat.huntSkill >= 100 && !prevDone) {
              if (Audio.vetHeal) Audio.vetHeal();
              this._spawnSparkles(cat.x + 5, cat.y - 4, 8);
              this.spawnFloatingText(cat.x + 5, cat.y - 13, `🎯 ${cat.name}学会捕猎啦!`, '#ffd166');
              this.toast(`🎯 酷！小奶猫 ${cat.name} 跟着妈妈完成了捕猎课程，成为小小捕猎能手！`);
            } else {
              this.spawnFloatingText(cat.x + 5, cat.y - 12, `🎯 捕猎学习进度 ${cat.huntSkill}%`, '#ffd166');
            }
            this.save();
            this._notifyUI();
          }
        }
        return;
      }

      // 地板浮毛误食风险：若地板积了 2 团以上毛球，贪吃/好奇猫有概率偷吃并引发毛球症（机器猫绝不吃毛球！）
      if (!isDoraCat && !cat.sick && cat.z < 1 && this.furballs.length >= 2 && (cat.state === 'wander' || cat.state === 'sit')) {
        cat.furEatCd = (cat.furEatCd || 18) - dt;
        if (cat.furEatCd <= 0) {
          cat.furEatCd = rand(28, 52);
          const nearFurIdx = this.furballs.findIndex((f) => dist(cat.x + 5, cat.y + 4, f.x + 2, f.y) < 22);
          if (nearFurIdx >= 0 && Math.random() < 0.34) {
            this.furballs.splice(nearFurIdx, 1);
            if (Math.random() < 0.58) {
              cat.sick = 'hairball';
              cat.state = 'sick';
              cat.stateTimer = 999;
              Audio.sneeze();
              this._setBubble(cat, 'sick', 6);
              this.spawnFloatingText(cat.x + 6, cat.y - 10, `🤢 ${cat.name}误食毛球生病!`, '#95d5b2');
              this.toast(`🤢 ${cat.name} 偷吃了地上的毛球得了毛球症！快去商店买「🌿 草本化毛膏」给它吃！`);
            } else {
              this.spawnFloatingText(cat.x + 6, cat.y - 10, `😳 ${cat.name}偷舔了毛球!快梳毛`, '#ffe6a7');
            }
            this._notifyUI();
            return;
          }
        }
      }

      // 打架各阶段（对峙老吴 / 锁喉抱摔蹬腿 / 烟雾团 / 嚼口香糖）由 activeFight 统一驱动
      if (cat.state === 'fight' || cat.state === 'standoff' || cat.state === 'grapple' || cat.state === 'chew_pause') return;
      // 🤖 骑在扫地机器人上兜风由 _updateRobotVac 统一同步位置与心情！
      if (cat.state === 'ride_vac') {
        const vacList = (this.robotVacs && this.robotVacs.length > 0) ? this.robotVacs : [this.robotVac];
        const riding = vacList.some((rv) => rv && rv.mode === 'cleaning' && rv.riderCatId === cat.id);
        if (!this.furniture.robotVac || !riding) {
          cat.z = 0;
          cat.state = 'sit';
          cat.stateTimer = 4;
        }
        return;
      }

      // 逗猫棒激活时，全屋任意高度都能吸引猫猫过来追，高处自动通过沙发/大床/猫爬架中层「阶梯接力」爬上去！
      if (
        this.wandMode &&
        this.wandPos.active &&
        cat.state !== 'jump' &&
        cat.state !== 'jump_prep' &&
        cat.state !== 'jump_slip' &&
        cat.state !== 'jump_fall' &&
        cat.state !== 'poop' &&
        cat.state !== 'eat' &&
        cat.state !== 'hide_box' &&
        cat.state !== 'hide_under' &&
        cat.state !== 'peek_behind' &&
        cat.state !== 'sick' &&
        !cat.carriedByMomId &&
        !cat.carryingKittenId &&
        !cat.carePartnerId
      ) {
        const catVisualY = cat.y - cat.z + 4;
        const dWand = dist(cat.x + 6, catVisualY, this.wandPos.x, this.wandPos.y);
        if (dWand < 165 && cat.energy > 12) {
          // 正在执行阶梯爬高（走向跳板脚下或蓄力起跳中）时，绝不覆盖为地板 chase！
          const isClimbing = Boolean(cat.climbQueue || cat.pendingJump || cat.pendingWalkGoal);
          const lureSpot = this._findWandTargetSpot(this.wandPos.x, this.wandPos.y, cat);

          if (!isClimbing && lureSpot && cat.spotId !== lureSpot.id && cat.wandJumpCd <= 0) {
            const path = this._buildClimbPath(cat, lureSpot);
            if (path.length >= 2) {
              // 高处目标（壁挂架/窗台/爬架顶）：通过沙发、大床或爬架中层作为跳板接力攀爬！
              cat.wandJumpCd = 0.85;
              this._startLadderClimb(cat, lureSpot, 'chase');
              return;
            }
            const dPerch = dist(cat.x, cat.y, lureSpot.x, lureSpot.y);
            if (dPerch <= 46) {
              cat.wandJumpCd = 0.8;
              const arc = Math.min(18, Math.max(12, Math.abs(lureSpot.z - cat.z) * 0.35 + 10));
              this._startJump(cat, lureSpot, 'chase', arc, lureSpot.id, { skipPrep: true });
              return;
            } else {
              cat.wandJumpCd = 0.6;
              this._goToSpot(cat, lureSpot, 'chase', 16);
              return;
            }
          }
          if (!isClimbing && !lureSpot && this.wandPos.y > 106 && cat.z > 0.5 && cat.wandJumpCd <= 0) {
            // 逗猫棒落回地板，高台上的猫先就近跳落到正下方地板再跑过去追！
            cat.wandJumpCd = 0.7;
            this._startJump(cat, this._nearbyFloorPoint(cat.x, cat.y), 'chase', 10);
            return;
          }
          if (!isClimbing && cat.state !== 'chase') {
            cat.state = 'chase';
            cat.stateTimer = 1.5;
          }
        }
      }

      // === 各状态更新 ===
      // 🦘 半蹲摇尾蓄力状态：蓄满力气一跃而起！
      if (cat.state === 'jump_prep') {
        cat.stateTimer -= dt;
        if (cat.stateTimer <= 0) {
          const pj = cat.prepJump;
          cat.prepJump = null;
          if (pj) {
            this._startJump(cat, pj.dest, pj.nextState, pj.arc, pj.spotId, {
              skipPrep: true,
              forceFail: pj.forceFail,
              forceSuccess: pj.forceSuccess,
            });
          } else {
            cat.state = 'sit';
            cat.stateTimer = 4;
          }
        }
        return;
      }

      // 😱 起跳失手趴台边爪滑抓空状态！
      if (cat.state === 'jump_slip') {
        cat.stateTimer -= dt;
        if (cat.stateTimer <= 0) {
          cat.state = 'jump_fall';
          cat.fallVz = 18;
        }
        return;
      }

      // 💫 噗通摔回地板 → 强行挽尊淡定舔毛（平滑过渡 cat.y 绝不第一帧瞬移！）
      if (cat.state === 'jump_fall') {
        cat.fallVz = (cat.fallVz || 20) + 280 * dt;
        cat.z = Math.max(0, cat.z - cat.fallVz * dt);
        if (cat.y < C.FLOOR_BOUNDS.minY + 2) {
          cat.y = Math.min(C.FLOOR_BOUNDS.minY + 2, cat.y + 36 * dt);
        } else {
          cat.y = Math.min(C.FLOOR_BOUNDS.maxY - 6, cat.y + 12 * dt);
        }
        if (cat.z <= 0) {
          cat.z = 0;
          cat.fallVz = 0;
          cat.squash = 0.28;
          this.shakeTime = 0.16;
          this.shakeMag = 1.6;
          this._spawnDust(cat.x + 5, cat.y + 7, 5);
          this.particles.push({ type: 'star', x: cat.x + 2, y: cat.y - 4, vx: -12, vy: -18, life: 0.55 });
          this.particles.push({ type: 'star', x: cat.x + 9, y: cat.y - 4, vx: 12, vy: -18, life: 0.55 });
          // 经典养猫神梗：摔下来立刻坐定假装舔毛挽尊（机器猫则是挠头傻笑坐好！）
          cat.state = isDoraCat ? 'sit' : 'groom';
          cat.stateTimer = 4.5;
          this.spawnFloatingText(cat.x + 6, cat.y - 12, isDoraCat ? '😅 哎呀腿太短没跳上去!' : '😳 没事! 我就是想下来舔个毛!', '#ffe6a7');
          this._notifyUI();
        }
        return;
      }

      if (cat.state === 'jump' && cat.jump) {
        const j = cat.jump;
        j.t = Math.min(1, j.t + dt / j.dur);
        const u = j.t;
        const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        cat.x = j.sx + (j.tx - j.sx) * ease;
        cat.y = j.sy + (j.ty - j.sy) * ease;
        const baseZ = j.sz + (j.tz - j.sz) * u;
        cat.z = baseZ + 4 * j.arc * u * (1 - u);

        if (j.t >= 1) {
          cat.x = j.tx; cat.y = j.ty; cat.z = j.tz;
          const next = j.nextState;
          const isFailLedge = Boolean(j.failLedge);
          const vaultResume = j.vaultResume || null;
          cat.jump = null;

          if (isFailLedge) {
            this._releaseSpot(cat);
            cat.state = 'jump_slip';
            cat.stateTimer = 0.42;
            Audio.hiss();
            const reason = (cat.weight || 4) >= 6.2 ? '太胖爪滑' : (cat.ageStage === 'kitten' ? '小短腿没够着' : '脚滑抓空');
            this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `😱 ${cat.name}${reason}!!`, '#ff5e7e');
            this._notifyUI();
            return;
          }

          cat.squash = 0.2;
          this._spawnDust(cat.x + 4, cat.y - cat.z + 7, 3);

          // 跨过矮家具落地后，无缝恢复原本路线继续赶路！
          if (vaultResume) {
            cat.state = next;
            cat.targetX = vaultResume.targetX;
            cat.targetY = vaultResume.targetY;
            cat.stateTimer = vaultResume.stateTimer;
            return;
          }

          if (next === 'eat') {
            this._enterEatOrBeg(cat);
          } else if (next === 'drink') {
            this._enterDrink(cat);
          } else if (next === 'watch_bird') {
            cat.state = 'watch_bird';
            cat.stateTimer = 5.8;
          } else if (next === 'poop') {
            this._enterPoopOrProtest(cat);
          } else if (next === 'sleep') {
            cat.state = 'sleep';
            cat.stateTimer = rand(14.0, 24.0);
          } else if (next === 'loaf') {
            cat.state = 'loaf';
            cat.stateTimer = rand(8.0, 14.0);
          } else if (next === 'stand') {
            cat.state = 'stand';
            cat.stateTimer = rand(5.5, 9.0);
            if (cat.spotId === 'fishTankView') cat.dir = -1;
          } else if (next === 'knead') {
            cat.state = 'knead';
            cat.stateTimer = rand(5.5, 8.5);
            Audio.purr();
          } else if (next === 'zoomies') {
            cat.state = 'zoomies';
            this._pickZoomTarget(cat);
          } else if (next === 'crab_walk') {
            cat.state = 'crab_walk';
            const wMid = this.getWorldWidth() * 0.5;
            cat.targetX = cat.x < wMid ? rand(wMid + 12, this.getWorldWidth() - 22) : rand(18, Math.max(48, wMid - 14));
            cat.targetY = clamp(cat.y + rand(-10, 10), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
            cat.stateTimer = 3.2;
          } else if (next === 'chase_mouse') {
            cat.state = 'chase_mouse';
            cat.stateTimer = 14;
          } else if (next === 'warm_heater') {
            cat.state = 'warm_heater';
            cat.stateTimer = rand(18, 30);
          } else if (next === 'shiver') {
            cat.state = 'shiver';
            cat.stateTimer = rand(8, 14);
          } else if (next === 'hide_box') {
            cat.state = 'hide_box';
            cat.stateTimer = rand(10, 19);
          } else if (next === 'hide_under') {
            cat.state = 'hide_under';
            cat.stateTimer = rand(12, 22);
          } else if (next === 'peek_behind') {
            cat.state = 'peek_behind';
            cat.stateTimer = rand(9, 16);
          } else if (next === 'run_wheel') {
            this._enterRunWheel(cat);
          } else if (next === 'panda_roll') {
            this._startPandaRoll(cat);
          } else if (next === 'play_perch') {
            cat.state = 'play_perch';
            cat.stateTimer = Math.max(cat.stateTimer || 6, 4.0);
          } else if (next === 'play_run') {
            cat.state = 'play_run';
            cat.stateTimer = Math.max(cat.stateTimer || 8, 5.0);
            const wMid = this.getWorldWidth() * 0.5;
            const pt = this._pickClearFloorPoint(cat.x < wMid ? rand(wMid + 14, this.getWorldWidth() - 24) : rand(24, Math.max(48, wMid - 14)), rand(124, 176), 18, 14, cat.id);
            cat.targetX = pt.x;
            cat.targetY = pt.y;
          } else if (next === 'play_chase') {
            cat.state = 'play_chase';
            cat.stateTimer = Math.max(cat.stateTimer || 8, 5.0);
            // 若追逐者真正跳上同一高度(如沙发/大床/猫爬架/窗台)且贴身碰到了逃跑者，才判定高台追逐成功！
            const prey = this.cats.find((o) => o.id === cat.playPartnerId && (o.state === 'play_perch' || o.state === 'play_run'));
            if (prey && this._canTagChasePartner(cat, prey)) {
              this._onChaseTagSuccess(cat, prey);
            }
          } else if (next === 'climb_step') {
            // 🪜 落地中间跳板（沙发/大床/爬架中层），立刻二段发力跃上最高处（追逐战允许直接跳上逃跑猫所在高台！）
            if (cat.climbQueue && cat.climbQueue.remaining && cat.climbQueue.remaining.length > 0) {
              const nextHop = cat.climbQueue.remaining.shift();
              const finalNext = cat.climbQueue.remaining.length === 0 ? cat.climbQueue.nextState : 'climb_step';
              if (cat.climbQueue.remaining.length === 0) cat.climbQueue = null;
              const allowChasePerch = finalNext === 'play_chase' && cat.playPartnerId && this.cats.some((o) => o.id === cat.playPartnerId && o.spotId === nextHop.id);
              if (allowChasePerch || !this._isSpotOccupied(nextHop.id, cat.id)) {
                this._startJump(cat, nextHop, finalNext, 16, nextHop.id, { skipPrep: true, forceSuccess: true });
              } else {
                cat.climbQueue = null;
                cat.state = finalNext === 'play_chase' ? 'play_chase' : 'chase';
                cat.stateTimer = finalNext === 'play_chase' ? 6.0 : 1.5;
              }
            } else {
              cat.climbQueue = null;
              cat.state = cat.playPartnerId ? 'play_chase' : 'chase';
              cat.stateTimer = cat.playPartnerId ? 6.0 : 1.5;
            }
          } else if (next === 'scratch_furn') {
            cat.state = 'scratch_furn';
            cat.stateTimer = rand(4.5, 7.2);
            const spScr = cat.spotId ? C.SPOTS[cat.spotId] : null;
            cat.dir = (spScr && Number.isFinite(spScr.scratchDir))
              ? spScr.scratchDir
              : ((cat.scratchTarget === 'sofa' || cat.scratchTarget === 'cactus') ? -1 : 1);
            Audio.scratch();
          } else if (next === 'wait_queue') {
            cat.state = 'wait_queue';
            cat.stateTimer = 20;
            cat.dir = 1;
          } else if (next === 'chase') {
            cat.state = 'chase';
            cat.stateTimer = 1.5;
          } else if (next === 'wander') {
            if (cat.pendingWalkGoal) {
              const g = cat.pendingWalkGoal;
              cat.pendingWalkGoal = null;
              this._goToSpot(cat, g.destSpot, g.nextState, g.arc);
            } else {
              cat.state = 'wander';
              const pt = this._pickRoamPoint(cat);
              cat.targetX = pt.x;
              cat.targetY = pt.y;
              cat.stateTimer = Math.max(rand(4.0, 7.0), dist(cat.x, cat.y, pt.x, pt.y) / 10.5 + 2);
            }
          } else {
            cat.state = 'sit';
            cat.stateTimer = rand(7.0, 13.0);
          }
        }
        return;
      }

      if (cat.state === 'chase') {
        if (!this.wandMode || !this.wandPos.active) {
          cat.state = 'sit';
          cat.stateTimer = 3.5;
          return;
        }

        const catVisualX = cat.x + 6;
        const catVisualY = cat.y - cat.z + 4;
        const dVisual = dist(catVisualX, catVisualY, this.wandPos.x, this.wandPos.y);
        cat.dir = this.wandPos.x >= catVisualX ? 1 : -1;

        // 场景 A：猫已经在高台（窗台/猫爬架/沙发/大床/壁挂架）上追逗猫棒
        if (cat.spotId) {
          if (dVisual <= 22) {
            // 在高台上伸爪拍到羽毛！
            cat.squash = 0.24;
            cat.mood = clamp(cat.mood + 6, 0, 100);
            cat.affection = clamp(cat.affection + 2, 0, 100);
            if (this.wandRewardCd <= 0) {
              this.wandRewardCd = 1.5;
              const bonus = Math.floor(rand(3, 6)) + (cat.mbtiMod ? cat.mbtiMod.wandBonus : 0);
              this.coins += bonus;
              Audio.meow(cat.pitch * 1.08);
              this._spawnHearts(cat.x + 6, cat.y - cat.z - 6, 3);
              this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `高空扑中 +${bonus}`, '#ff8fab');
              this._notifyUI();
            }
          } else if (this.wandPos.y < catVisualY - 8 && Math.abs(this.wandPos.x - catVisualX) <= 24 && dVisual <= 42 && cat.wandJumpCd <= 0) {
            // 逗猫棒悬在当前高台上方一点点：原地高空纵身跃起扑抓再稳稳落回高台！
            const perch = C.SPOTS[cat.spotId];
            if (perch) {
              cat.wandJumpCd = 0.95;
              const arc = clamp(catVisualY - this.wandPos.y + 6, 14, 28);
              this._startJump(cat, perch, 'chase', arc, perch.id, { skipPrep: true, forceSuccess: true });
              if (this.wandRewardCd <= 0) {
                this.wandRewardCd = 1.5;
                const bonus = Math.floor(rand(4, 7)) + (cat.mbtiMod ? cat.mbtiMod.wandBonus : 0);
                this.coins += bonus;
                Audio.meow(cat.pitch * 1.1);
                this._spawnHearts(this.wandPos.x, this.wandPos.y - 4, 3);
                this.spawnFloatingText(this.wandPos.x, this.wandPos.y - 10, `高空飞扑 +${bonus}`, '#ff8fab');
                this._notifyUI();
              }
            }
          }
          return;
        }

        // 场景 B：猫在地板上追逗猫棒
        const tx = clamp(this.wandPos.x - 6, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
        const ty = clamp(this.wandPos.y, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
        const dx = tx - cat.x;
        const dy = ty - cat.y;
        const dFloor = Math.sqrt(dx * dx + dy * dy);
        const wandHeightAboveCat = catVisualY - this.wandPos.y;

        // 只有逗猫棒悬在猫正上方「够得着的半空 (16..38px)」时才允许地板原地飞扑抓到；太高 (>38px) 必须先借家具爬上去，绝不隔空假抓！
        if (wandHeightAboveCat >= 16 && wandHeightAboveCat <= 38 && Math.abs(this.wandPos.x - catVisualX) < 22 && cat.wandJumpCd <= 0) {
          cat.wandJumpCd = 0.85;
          const jumpArc = clamp(wandHeightAboveCat + 6, 16, 34);
          this._startJump(
            cat,
            { x: clamp(this.wandPos.x - 6, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX), y: cat.y, z: 0 },
            'chase',
            jumpArc,
            null,
            { skipPrep: true }
          );
          if (this.wandRewardCd <= 0) {
            this.wandRewardCd = 1.6;
            const bonus = Math.floor(rand(3, 6));
            this.coins += bonus;
            Audio.meow(cat.pitch * 1.08);
            this._spawnHearts(this.wandPos.x, this.wandPos.y - 4, 2);
            this.spawnFloatingText(this.wandPos.x, this.wandPos.y - 10, `飞扑 +${bonus}`, '#ff8fab');
            this._notifyUI();
          }
          return;
        }

        if (dFloor > 6) {
          const spd = this.getCatMoveSpeed(cat, 'chase');
          const nav = this._steerOrVaultFurniture(cat, (dx / dFloor) * spd, (dy / dFloor) * spd, spd, tx, ty);
          if (nav.vaulted) return;
          cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
          cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
          cat.dir = dx >= 0 ? 1 : -1;
          if (Math.random() < 0.14) this._spawnDust(cat.x + 4, cat.y + 7, 1);
        } else if (dVisual <= 20) {
          // 真正够到地板上的逗猫棒（必须满足真实 2D 视觉距离 dVisual <= 20px，杜绝 80px 隔空假抓！）
          cat.squash = 0.22;
          cat.mood = clamp(cat.mood + 6, 0, 100);
          cat.affection = clamp(cat.affection + 2, 0, 100);
          if (this.wandRewardCd <= 0) {
            this.wandRewardCd = 1.5;
            const bonus = Math.floor(rand(2, 5)) + (cat.mbtiMod ? cat.mbtiMod.wandBonus : 0);
            this.coins += bonus;
            Audio.meow(cat.pitch * 1.05);
            this._spawnHearts(cat.x + 5, cat.y - 6, 2);
            this.spawnFloatingText(cat.x + 5, cat.y - 10, `抓到了 +${bonus}`, '#ff8fab');
            this._notifyUI();
          }
          if (cat.wandJumpCd <= 0) {
            cat.wandJumpCd = 0.7;
            this._startJump(cat, { x: clamp(cat.x + rand(-10, 10), 16, this.getWorldWidth() - 18), y: clamp(cat.y + rand(-6, 6), 112, 184), z: 0 }, 'chase', 13);
          }
        } else {
          // 逗猫棒太高（且上方高台都已占满）：在下方仰头眼巴巴盯着逗猫棒，绝不隔空假抓！
          cat.state = 'stand';
          cat.stateTimer = 1.2;
        }
        return;
      }

      if (cat.state === 'flee') {
        const dx = cat.targetX - cat.x;
        const dy = cat.targetY - cat.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        cat.stateTimer -= dt;
        if (Math.random() < 0.3) this._spawnDust(cat.x + 4, cat.y + 7, 1);
        if (d > 4 && cat.stateTimer > 0) {
          const spd = this.getCatMoveSpeed(cat, 'flee');
          const nav = this._steerOrVaultFurniture(cat, (dx / d) * spd, (dy / d) * spd, spd, cat.targetX, cat.targetY);
          if (nav.vaulted) return;
          cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
          cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
          cat.dir = dx >= 0 ? 1 : -1;
        } else {
          cat.state = 'loaf';
          cat.stateTimer = rand(10, 16);
        }
        return;
      }

      if (cat.state === 'wander') {
        const dx = cat.targetX - cat.x;
        const dy = cat.targetY - cat.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        cat.stateTimer -= dt;
        if (d > 3 && cat.stateTimer > 0) {
          const hasGoal = Boolean(cat.pendingJump || cat.pendingFloorGoal || cat.pendingAction);
          const spd = this.getCatMoveSpeed(cat, hasGoal ? 'wander_goal' : 'wander');
          let vx = (dx / d) * spd;
          let vy = (dy / d) * spd;

          // 🐾 智能礼貌绕行：除非这只猫正有意争宠、抢饭抢水或找对手争老大，否则走路遇到别的猫会平滑拐弯绕开！
          const wantsContestFood = cat.pendingFloorGoal && (cat.pendingFloorGoal.nextState === 'eat' || cat.pendingFloorGoal.nextState === 'drink') && (cat.hunger < 32 || (cat.thirst || 80) < 32);
          const bypassAvoid = Boolean(cat.intentConflict === 'attention' || wantsContestFood);
          if (!bypassAvoid) {
            for (const other of this.cats) {
              if (other.id === cat.id || other.z >= 1 || other.state === 'at_vet' || other.state === 'hide_box' || other.state === 'hide_under') continue;
              // 两只倔脾气敌对猫争老大时不礼让，允许正面碰上！
              const areRivals = this.isStubborn(cat) && this.isStubborn(other) && cat.submittedToId !== other.id && other.submittedToId !== cat.id && !(cat.breedMeta && cat.breedMeta.specialDora) && !(other.breedMeta && other.breedMeta.specialDora);
              if (areRivals) continue;
              const ox = cat.x - other.x;
              const oy = cat.y - other.y;
              const od = Math.sqrt(ox * ox + oy * oy);
              if (od > 0.1 && od < 16) {
                // 侧向绕行转向力（像真猫一样优雅绕过小伙伴！）
                const steer = (16 - od) * 1.4;
                vx += (ox / od) * steer;
                vy += (oy / od) * steer;
              }
            }
          }

          const nav = this._steerOrVaultFurniture(cat, vx, vy, spd, cat.targetX, cat.targetY);
          if (nav.vaulted) return;
          const minWalkX = cat.pendingFloorGoal ? Math.min(C.FLOOR_BOUNDS.minX, cat.targetX) : C.FLOOR_BOUNDS.minX;
          const maxWalkX = cat.pendingFloorGoal ? Math.max(C.FLOOR_BOUNDS.maxX, cat.targetX) : C.FLOOR_BOUNDS.maxX;
          const minWalkY = cat.pendingFloorGoal ? Math.min(C.FLOOR_BOUNDS.minY, cat.targetY) : C.FLOOR_BOUNDS.minY;
          cat.x = clamp(cat.x + nav.vx * dt, minWalkX, maxWalkX);
          cat.y = clamp(cat.y + nav.vy * dt, minWalkY, C.FLOOR_BOUNDS.maxY);
          cat.dir = dx >= 0 ? 1 : -1;
        } else {
          cat.intentConflict = null;
          if (cat.pendingJump) {
            const pj = cat.pendingJump;
            cat.pendingJump = null;
            this._startJump(cat, pj.dest, pj.nextState, pj.arc, pj.spotId);
          } else if (cat.pendingFloorGoal) {
            const fg = cat.pendingFloorGoal;
            cat.pendingFloorGoal = null;
            // 🛡️ 严格到达校验：若因为被阻挡导致超时还没走到家具旁边(d > 12)，绝不在空地板上强行进入 hide_under / peek_behind / hide_box / 家具交互！
            const locationBound = (
              fg.nextState === 'hide_under' || fg.nextState === 'peek_behind' || fg.nextState === 'hide_box' ||
              fg.nextState === 'scratch_furn' || fg.nextState === 'play_piano' || fg.nextState === 'run_wheel' ||
              fg.nextState === 'watch_tv' || fg.nextState === 'eat_grass'
            );
            if (locationBound && d > 12) {
              this._releaseSpot(cat);
              cat.state = 'sit';
              cat.stateTimer = rand(4.0, 7.0);
              return;
            }
            if (locationBound && Number.isFinite(fg.x) && Number.isFinite(fg.y)) {
              cat.x = fg.x;
              cat.y = fg.y;
            }
            if (fg.spotId) cat.spotId = fg.spotId;
            if (fg.nextState === 'eat') this._enterEatOrBeg(cat);
            else if (fg.nextState === 'drink') this._enterDrink(cat);
            else if (fg.nextState === 'poop') {
              this._enterPoopOrProtest(cat);
            } else if (fg.nextState === 'stand') {
              cat.state = 'stand';
              if (fg.spotId === 'fishTankView') cat.dir = -1;
              cat.stateTimer = rand(6.0, 9.5);
            } else if (fg.nextState === 'sleep') {
              cat.state = 'sleep';
              cat.stateTimer = rand(22.0, 36.0);
            } else if (fg.nextState === 'loaf') {
              cat.state = 'loaf';
              cat.stateTimer = rand(14.0, 24.0);
            } else if (fg.nextState === 'warm_heater') {
              cat.state = 'warm_heater';
              cat.stateTimer = rand(18.0, 30.0);
            } else if (fg.nextState === 'shiver') {
              cat.state = 'shiver';
              cat.stateTimer = rand(8.0, 14.0);
            } else if (fg.nextState === 'hide_box') {
              cat.state = 'hide_box';
              cat.stateTimer = rand(10.0, 19.0);
            } else if (fg.nextState === 'hide_under') {
              cat.state = 'hide_under';
              cat.stateTimer = rand(12.0, 22.0);
            } else if (fg.nextState === 'peek_behind') {
              cat.state = 'peek_behind';
              cat.stateTimer = rand(9.0, 16.0);
            } else if (fg.nextState === 'scratch_furn') {
              cat.state = 'scratch_furn';
              cat.stateTimer = rand(4.5, 7.2);
              const spScr = cat.spotId ? C.SPOTS[cat.spotId] : null;
              cat.dir = (spScr && Number.isFinite(spScr.scratchDir))
                ? spScr.scratchDir
                : ((cat.scratchTarget === 'sofa' || cat.scratchTarget === 'cactus') ? -1 : 1);
              Audio.scratch();
            } else if (fg.nextState === 'play_piano') {
              cat.state = 'play_piano';
              cat.stateTimer = rand(4.8, 7.6);
              cat.pianoCd = 0.1;
              if (Audio.pianoNote) Audio.pianoNote();
              this.spawnFloatingText(cat.x + 6, cat.y - 12, '🎹 喵星人即兴弹琴~', '#ffd166');
            } else if (fg.nextState === 'run_wheel') {
              this._enterRunWheel(cat);
            } else if (fg.nextState === 'watch_tv') {
              cat.state = 'watch_tv';
              cat.stateTimer = rand(8.0, 14.0);
              cat.dir = 1;
              if (Audio.tvSwitch) Audio.tvSwitch();
              this.spawnFloatingText(cat.x + 6, cat.y - 12, '📺 追剧看小鸟频道!', '#90e0ef');
            } else if (fg.nextState === 'eat_grass') {
              cat.state = 'eat_grass';
              cat.stateTimer = rand(4.0, 6.2);
              cat.dir = 1;
              if (Audio.grassCrunch) Audio.grassCrunch();
              this.spawnFloatingText(cat.x + 6, cat.y - 12, '🌱 咔嚓嚼猫草化毛!', '#52b788');
            } else if (fg.nextState === 'drink_rain') {
              cat.state = 'drink_rain';
              cat.stateTimer = rand(3.5, 6.0);
              cat.dir = 1;
              if (Audio.water) Audio.water();
              this.spawnFloatingText(cat.x + 6, cat.y - 12, '🌧️ 舔地上雨水解渴~', '#90e0ef');
            } else if (fg.nextState === 'wait_queue') {
              cat.state = 'wait_queue';
              cat.stateTimer = 20;
              cat.dir = 1;
            } else {
              cat.state = 'sit';
              cat.stateTimer = rand(10.0, 16.0);
            }
          } else if (cat.pendingAction === 'eat') {
            this._enterEatOrBeg(cat);
          } else if (cat.pendingAction === 'drink') {
            this._enterDrink(cat);
          } else if (cat.pendingAction === 'poop') {
            this._enterPoopOrProtest(cat);
          } else {
            if (isDoraCat) {
              cat.state = Math.random() < 0.45 ? 'belly_up' : 'sit';
              cat.stateTimer = rand(10.0, 16.0);
            } else {
              const roll = Math.random();
              if (roll < 0.36) {
                cat.state = 'loaf';
                cat.stateTimer = rand(14.0, 24.0);
              } else if (roll < 0.50 && cat.mood >= 68) {
                cat.state = 'belly_up';
                cat.stateTimer = rand(12.0, 20.0);
              } else if (roll < 0.55) {
                cat.state = 'stand';
                cat.stateTimer = rand(3.5, 5.5);
              } else if (roll < 0.65) {
                cat.stretchAngle = Math.floor(Math.random() * 4);
                cat.state = 'side_stretch';
                cat.stateTimer = 3.4;
              } else if (roll < 0.74) {
                cat.state = 'scratch_ear';
                cat.stateTimer = rand(3.5, 5.2);
              } else if (roll < (cat.gender === 'female' ? 0.85 : 0.80)) {
                cat.state = 'groom';
                cat.stateTimer = rand(4.5, 7.0);
              } else {
                cat.state = 'sit';
                cat.stateTimer = rand(11.0, 18.0);
              }
            }
          }
        }
        return;
      }

      if (cat.state === 'zoomies') {
        const dx = cat.targetX - cat.x;
        const dy = cat.targetY - cat.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        cat.stateTimer -= dt;
        if (Math.random() < 0.32) this._spawnDust(cat.x + 4, cat.y + 7, 1);

        if (d > 4 && cat.stateTimer > 0) {
          const spd = this.getCatMoveSpeed(cat, 'zoomies');
          const nav = this._steerOrVaultFurniture(cat, (dx / d) * spd, (dy / d) * spd, spd, cat.targetX, cat.targetY);
          if (nav.vaulted) return;
          cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
          cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
          cat.dir = dx >= 0 ? 1 : -1;
        } else {
          cat.zoomWaypoints -= 1;
          if (cat.zoomWaypoints > 0 && cat.energy > 22) {
            this._pickZoomTarget(cat);
          } else {
            // 跑酷收尾：只有刚好跑在沙发或猫爬架附近时才顺势跃上高台，绝不跨屏飞！
            if (Math.random() < 0.45) {
              const high = pick([C.SPOTS.sofaLeft, C.SPOTS.treeMid, C.SPOTS.windowSill]);
              if (!this._isSpotOccupied(high.id, cat.id)) {
                this._goToSpot(cat, high, 'sit', 16);
                return;
              }
            }
            cat.state = 'sit';
            cat.stateTimer = rand(6.0, 10.0);
          }
        }
        return;
      }

      if (cat.state === 'eat') {
        cat.dir = cat.stationDir || 1;
        if (Math.random() < 0.14) {
          const f = cat.stationFacing || (cat.dir < 0 ? 'left' : 'right');
          const pxSpawn = f === 'down' || f === 'up' ? cat.x + 6 : cat.x + (f === 'right' ? 11 : 1);
          const pySpawn = f === 'down' ? cat.y + 8 : f === 'up' ? cat.y + 1 : cat.y + 4;
          this.particles.push({
            type: 'kibble',
            x: pxSpawn,
            y: pySpawn,
            vx: rand(-8, 10),
            vy: rand(-14, -4),
            life: 0.3,
            color: '#8d5524',
          });
        }
        const curFoodLeft = cat.usingAutoFeeder ? (this.autoFeederFood || 0) : this.food;
        if (curFoodLeft <= 0) {
          this._enterEatOrBeg(cat);
        } else if (cat.hunger >= 95) {
          // 吃饱慢慢长一点肉（大橘最容易吃胖！）
          const maxW = (cat.breedMeta && (cat.breedMeta.chubby || cat.breedMeta.maine)) ? 9.2 : 6.8;
          cat.weight = Math.min(maxW, Math.round(((cat.weight || 4.2) + (cat.breedMeta && cat.breedMeta.chubby ? 0.08 : 0.03)) * 10) / 10);
          this._releaseSpot(cat);
          this._setBubble(cat, 'heart', 1.6);
          cat.state = isDoraCat ? 'sit' : (Math.random() < 0.65 ? 'groom' : 'loaf');
          cat.stateTimer = rand(4.5, 7.0);
          this._notifyUI();
        }
        return;
      }

      if (cat.state === 'crab_walk') {
        // 🦀 螃蟹步弓背侧身一蹦一蹦横着走！
        const dx = cat.targetX - cat.x;
        const dy = cat.targetY - cat.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        cat.stateTimer -= dt;
        if (Math.random() < 0.28) this._spawnDust(cat.x + 5, cat.y + 7, 1);
        if (d > 4 && cat.stateTimer > 0) {
          const spd = 44;
          const nav = this._steerOrVaultFurniture(cat, (dx / d) * spd, (dy / d) * spd, spd, cat.targetX, cat.targetY);
          if (nav.vaulted) return;
          cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
          cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
          cat.dir = dx >= 0 ? 1 : -1;
        } else {
          cat.state = 'sit';
          cat.stateTimer = rand(5, 9);
        }
        return;
      }

      // 🐼 滚滚边翻跟头边沿地板滚动位移（扬起小烟尘 + 自动绕家具！）
      if (cat.state === 'panda_roll') {
        const dx = (cat.targetX ?? cat.x) - cat.x;
        const dy = (cat.targetY ?? cat.y) - cat.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        cat.stateTimer -= dt;
        if (Math.random() < 0.34) this._spawnDust(cat.x + (cat.dir >= 0 ? 1 : 10), cat.y + 7, 1);
        if (d > 5 && cat.stateTimer > 0) {
          const spd = 34;
          const prevVault = cat.vaultCd;
          cat.vaultCd = 2.0; // 滚球走贴地绕行，不生硬起跳
          const nav = this._steerOrVaultFurniture(cat, (dx / d) * spd, (dy / d) * spd, spd, cat.targetX, cat.targetY);
          cat.vaultCd = prevVault;
          cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
          cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
          if (Math.abs(nav.vx) > 1) cat.dir = nav.vx >= 0 ? 1 : -1;
        } else {
          cat.state = Math.random() < 0.55 ? 'belly_up' : 'sit';
          cat.stateTimer = rand(7, 12);
        }
        return;
      }

      // 🏃‍♂️ 双猫多回合追逐战（逃跑方 play_run：肾上腺素加速 + 跳上高处躲避后并不结束，等追逐猫跟着跳上来再继续多回合追逐！）
      if (cat.state === 'play_run') {
        cat.stateTimer -= dt;
        const partner = this.cats.find((o) => o.id === cat.playPartnerId && (o.state === 'play_chase' || o.state === 'jump' || o.state === 'wander' || o.state === 'jump_prep' || o.state === 'jump_slip' || o.state === 'jump_fall'));
        if (cat.stateTimer <= 0 || !partner || (cat.playRounds || 1) <= 0) {
          cat.playPartnerId = null;
          cat.state = 'sit';
          cat.stateTimer = rand(5, 9);
          return;
        }
        const distPartner = dist(cat.x, cat.y, partner.x, partner.y);

        // 🪜 危急躲避：被逼近时跳上高处安全台，引诱追逐猫跟着一起跳上去追！
        if ((cat.escapePerchCd || 0) <= 0 && (distPartner < 34 || Math.random() < 0.016)) {
          const perchIds = this._getAllHighPerchIds();
          let bestPerch = null;
          let bestDist = 56;
          for (const id of perchIds) {
            const sp = C.SPOTS[id];
            if (!sp || this._isSpotOccupied(id, cat.id)) continue;
            const dp = dist(cat.x, cat.y, sp.x, sp.y);
            if (dp < bestDist) {
              bestDist = dp;
              bestPerch = sp;
            }
          }
          if (bestPerch) {
            cat.escapePerchCd = 5.0;
            this._startJump(cat, bestPerch, 'play_perch', Math.min(18, Math.max(12, bestPerch.z * 0.32 + 10)), bestPerch.id, { skipPrep: true, forceSuccess: true });
            this.spawnFloatingText(cat.x + 6, cat.y - 12, `🏃‍♂️ 跳上${bestPerch.name}躲避!`, '#72efdd');
            // 追逐者直接瞄准逃跑猫所在的同一个高台一起跳上去抓它！
            if (partner.state === 'play_chase') {
              const chasePerch = {
                id: bestPerch.id,
                x: clamp(bestPerch.x + (partner.x < bestPerch.x ? -5 : 5), 10, this.getWorldWidth() - 16),
                y: bestPerch.y,
                z: bestPerch.z,
              };
              this.spawnFloatingText(partner.x + 6, partner.y - 12, `🐾 别跑! 我也跳上${bestPerch.name}追你!`, '#ffd166');
              const path = this._buildClimbPath(partner, bestPerch);
              if (path.length >= 2) {
                const hops = path.slice(1);
                hops[hops.length - 1] = chasePerch;
                partner.climbQueue = { remaining: hops, nextState: 'play_chase', finalId: bestPerch.id };
                this._goToSpot(partner, path[0], 'climb_step', 15);
              } else {
                this._goToSpot(partner, chasePerch, 'play_chase', 16);
              }
            }
            return;
          }
        }

        const dx = (cat.targetX ?? 72) - cat.x;
        const dy = (cat.targetY ?? 145) - cat.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (Math.random() < 0.30) this._spawnDust(cat.x + 5, cat.y + 7, 1);
        if (d > 8) {
          const spd = this.getCatMoveSpeed(cat, 'play_run');
          const av = this._avoidOtherCats(cat, (dx / d) * spd, (dy / d) * spd, spd, cat.targetX, cat.targetY, partner.id);
          const nav = this._steerOrVaultFurniture(cat, av.vx, av.vy, spd, cat.targetX, cat.targetY);
          if (nav.vaulted) return;
          cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
          cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
          cat.dir = nav.vx >= 0 ? 1 : -1;
        } else {
          const worldW = this.getWorldWidth();
          const fleeX = partner.x < worldW * 0.5 ? rand(worldW * 0.55, worldW - 22) : rand(20, Math.max(56, worldW * 0.45));
          const fleeY = partner.y < 148 ? rand(154, 180) : rand(118, 144);
          const pt = this._pickClearFloorPoint(fleeX, fleeY, 16, 12, cat.id);
          cat.targetX = pt.x;
          cat.targetY = pt.y;
        }
        return;
      }

      // 🏃‍♂️ 逃跑猫在高台上挑衅观望（play_perch）：绝不主动跳下去送人头！只有被追上真正碰到才算追逐成功，灵活猫还能横跳去另一高台继续溜！
      if (cat.state === 'play_perch') {
        cat.stateTimer -= dt;
        const partner = this.cats.find((o) => o.id === cat.playPartnerId);
        if (!partner || (cat.playRounds || 1) <= 0) {
          cat.playPartnerId = null;
          cat.state = 'loaf';
          cat.stateTimer = rand(6, 10);
          return;
        }
        cat.dir = partner.x >= cat.x ? 1 : -1;

        // 1) 只有追逐猫真正跳上同一高台(高度差 <= 4px)并且贴身碰到我 → 才判定一次高台追逐成功！
        const d3 = dist(cat.x, cat.y, partner.x, partner.y);
        if (this._canTagChasePartner(partner, cat)) {
          this._onChaseTagSuccess(partner, cat);
          return;
        }

        // 2) 追逐猫刚跃上高台但还差几步：敏捷逃跑猫有概率凌空飞跃到旁边另一个空高台继续高空跑酷！
        if ((partner.z || 0) >= 4 && Math.abs((cat.z || 0) - (partner.z || 0)) <= 16 && d3 > 16 && d3 < 38 && (cat.escapePerchCd || 0) <= 0) {
          const nextPerches = this._getAllHighPerchIds()
            .map((id) => C.SPOTS[id])
            .filter((sp) => sp && sp.id !== cat.spotId && !this._isSpotOccupied(sp.id, cat.id) && dist(sp.x, sp.y, cat.x, cat.y) <= 68);
          if (nextPerches.length > 0 && Math.random() < 0.03) {
            const hop = pick(nextPerches);
            cat.escapePerchCd = 3.5;
            this._startJump(cat, hop, 'play_perch', 16, hop.id, { skipPrep: true, forceSuccess: true });
            this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `💨 飞跃到${hop.name}!`, '#72efdd');
            return;
          }
        }

        // 3) 只有追逐者彻底放弃/超时了才自己跳下来继续挑衅
        const chaserStalled = partner.state !== 'play_chase' && partner.state !== 'jump' && partner.state !== 'wander' && partner.state !== 'jump_prep' && partner.state !== 'jump_slip' && partner.state !== 'jump_fall';
        if (cat.stateTimer <= 0 || chaserStalled) {
          if (chaserStalled) {
            cat.playPartnerId = null;
            cat.state = 'loaf';
            cat.stateTimer = rand(6, 10);
          } else {
            const outPt = this._nearbyFloorPoint(cat.x, cat.y, cat.id);
            this._startJump(cat, outPt, 'play_run', 12, null, { skipPrep: true, forceSuccess: true });
            this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '😜 跳下来接着溜你!', '#72efdd');
          }
        }
        return;
      }

      // 🐾 双猫多回合追逐战（追逐方 play_chase：逃跑猫上高台就跟着一起跳上同一高台抓，真正碰到对方才算一次追逐成功！）
      if (cat.state === 'play_chase') {
        cat.stateTimer -= dt;
        const partner = this.cats.find((o) => o.id === cat.playPartnerId && (o.state === 'play_run' || o.state === 'play_perch' || o.state === 'jump'));
        if (cat.stateTimer <= 0 || !partner || (cat.playRounds || 1) <= 0) {
          cat.playPartnerId = null;
          cat.state = 'sit';
          cat.stateTimer = rand(5, 9);
          return;
        }
        // 统一 3D 同层物理接触判定：必须同在地板或同在高台(高度差 <= 4px)且距离 <= 16px → 追逐成功！
        if ((partner.state === 'play_run' || partner.state === 'play_perch') && this._canTagChasePartner(cat, partner)) {
          this._onChaseTagSuccess(cat, partner);
          return;
        }

        // 如果逃跑者在地板上而追逐者还在高台，立刻跳回地板接着追！
        if (cat.z > 0.5 && partner.z < 1) {
          this._startJump(cat, this._nearbyFloorPoint(cat.x, cat.y, cat.id), 'play_chase', 11, null, { skipPrep: true, forceSuccess: true });
          return;
        }
        // 如果逃跑者在高台上（play_perch）：追逐者直接瞄准逃跑者的同一个高台跳上去贴身抓！
        if (partner.state === 'play_perch' && !cat.pendingJump && !cat.climbQueue) {
          const chasePerch = {
            id: partner.spotId || 'perch_tag',
            x: clamp(partner.x + (cat.x < partner.x ? -5 : 5), 10, this.getWorldWidth() - 16),
            y: partner.y,
            z: partner.z,
          };
          if (cat.z > 0.5) {
            // 追逐者已经在另一个高台：直接凌空飞跃到逃跑者所在高台贴身抓！
            this._startJump(cat, chasePerch, 'play_chase', 16, chasePerch.id, { skipPrep: true, forceSuccess: true });
            return;
          }
          const targetSpotObj = partner.spotId && C.SPOTS[partner.spotId] ? C.SPOTS[partner.spotId] : chasePerch;
          const path = this._buildClimbPath(cat, targetSpotObj);
          if (path.length >= 2) {
            const hops = path.slice(1);
            hops[hops.length - 1] = chasePerch;
            cat.climbQueue = { remaining: hops, nextState: 'play_chase', finalId: chasePerch.id };
            this._goToSpot(cat, path[0], 'climb_step', 15);
          } else {
            this._goToSpot(cat, chasePerch, 'play_chase', 16);
          }
          return;
        }

        const dx = partner.x - cat.x;
        const dy = partner.y - cat.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (Math.random() < 0.28) this._spawnDust(cat.x + 5, cat.y + 7, 1);
        if (d > 4 && cat.z < 1) {
          const spd = this.getCatMoveSpeed(cat, 'play_chase');
          const av = this._avoidOtherCats(cat, (dx / d) * spd, (dy / d) * spd, spd, partner.x, partner.y, partner.id);
          const nav = this._steerOrVaultFurniture(cat, av.vx, av.vy, spd, partner.x, partner.y);
          if (nav.vaulted) return;
          cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
          cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
          cat.dir = nav.vx >= 0 ? 1 : -1;
        }
        return;
      }

      if (cat.state === 'window_breeze') {
        cat.stateTimer -= dt;
        const breezeMult = 1 + (this.getScreenMeta().breezeBonus || 0);
        cat.mood = clamp(cat.mood + 2.0 * breezeMult * dt, 0, 100);
        cat.affection = clamp(cat.affection + 0.35 * breezeMult * dt, 0, 100);
        if (Math.random() < 0.06) {
          this.particles.push({
            type: 'heart',
            x: cat.x + rand(2, 10),
            y: cat.y - cat.z - 6,
            vx: rand(-5, 6),
            vy: rand(-14, -7),
            life: 0.75,
          });
        }
        // 普通防蚊纱窗（A/C款）：调皮猫在窗台吹风时偶尔会手痒抓几下纱窗，消耗耐久！（防抓保护喷雾期内 0 损耗，剪过指甲保护期内损耗降 75%！）
        const hasFurnShield = Boolean(this.buffs && (this.buffs.furnShield || 0) > 0);
        if (!hasFurnShield && this.isNylonScreen() && !(cat.breedMeta && cat.breedMeta.specialDora) && Math.random() < (this.getCatClawWearMult(cat) < 0.5 ? 0.002 : (this.getCatClawWearMult(cat) > 1.2 ? 0.013 : 0.008))) {
          const cur = (this.durability && typeof this.durability.screen === 'number') ? this.durability.screen : 100;
          const clawMult = this.getCatClawWearMult(cat);
          const nextDur = Math.max(0, Math.round(cur - rand(14, 24) * clawMult));
          this.durability.screen = nextDur;
          if (Audio.scratch) Audio.scratch();
          if (nextDur <= 20 && cur > 20) {
            this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '🕳️ 糟糕！普通纱窗被抓破了!', '#ff5e7e');
            this.toast(`🕳️ ${cat.name} 把普通防蚊纱窗抓出破洞啦！点窗户可修补，或去商店升级「🛡️ 高清隐形金刚网」永不破！`);
            this._notifyUI();
          }
        }
        if (!this.windowOpen || this.curtainClosed || !this.isWindowScreenSafe() || cat.stateTimer <= 0) {
          this._chooseNextAction(cat);
        }
        return;
      }

      if (cat.state === 'window_danger') {
        if (!cat.stateTimer || cat.stateTimer > 13) cat.stateTimer = 12;
        cat.stateTimer -= dt;
        if (!this.windowOpen || this.curtainClosed || this.isWindowScreenSafe()) {
          cat.state = 'sit';
          cat.stateTimer = 4;
          return;
        }
        if (cat.stateTimer <= 0) {
          this._releaseSpot(cat);
          cat.state = 'escaped';
          cat.spotId = null;
          Audio.meow(cat.pitch * 1.15, 'stress');
          this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 10, `🌿 ${cat.name} 溜去绿化带啦!`, '#ffd166');
          this.toast(`🌿 哎呀！未封窗开窗，${cat.name} 溜去一楼绿化带冒险啦！去「🐾 猫舍」一键平安抱回它吧，记得装纱窗哦~`);
          this.save();
          this._notifyUI();
        }
        return;
      }

      if (cat.state === 'chase_critter') {
        const cr = Array.isArray(this.indoorCritters)
          ? this.indoorCritters.find((x) => x.id === cat.chaseCritterId) || this.indoorCritters[0]
          : null;
        if (!cr) {
          cat.chaseCritterId = null;
          cat.state = 'sit';
          cat.stateTimer = 3.5;
          return;
        }
        cat.chaseCritterId = cr.id;
        cat.stateTimer -= dt;
        const dx = cr.x - (cat.x + 5);
        const dy = cr.y - (cat.y + 4);
        const d = Math.sqrt(dx * dx + dy * dy);
        const dz = Math.abs((cr.z || 0) - (cat.z || 0));
        const spd = this.getCatMoveSpeed(cat, 'chase_mouse') * 1.08;

        // 飞鸟或飞虫在半空盘旋时，猫跑到下方起跳飞扑抓捕！
        if (dz > 12) {
          if (d < 22 && (cat.vaultCd || 0) <= 0 && (cat.z || 0) < 4) {
            cat.vaultCd = 2.6;
            const land = { x: clamp(cr.x - 4, C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 4), y: clamp(cr.y, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6), z: 0 };
            this._startJump(cat, land, 'chase_critter', Math.min(38, Math.round((cr.z || 18) + 8)), null, { skipPrep: true, forceSuccess: true });
            return;
          }
          if (d > 6) {
            const nav = this._steerOrVaultFurniture(cat, (dx / d) * spd, (dy / d) * spd, spd, cr.x, cr.y);
            if (nav.vaulted) return;
            cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
            cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
            cat.dir = dx >= 0 ? 1 : -1;
          }
        } else if (d > 8.5) {
          const nav = this._steerOrVaultFurniture(cat, (dx / d) * spd, (dy / d) * spd, spd, cr.x, cr.y);
          if (nav.vaulted) return;
          cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
          cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
          cat.dir = dx >= 0 ? 1 : -1;
          if (Math.random() < 0.22) this._spawnDust(cat.x + 5, cat.y + 7, 1);
        } else {
          // 🐾 猫咪扑抓成功！
          const idx = this.indoorCritters.findIndex((x) => x.id === cr.id);
          if (idx >= 0) this.indoorCritters.splice(idx, 1);
          for (const other of this.cats) {
            if (other.id !== cat.id && other.state === 'chase_critter' && other.chaseCritterId === cr.id) {
              other.chaseCritterId = null;
              other.state = 'sit';
              other.stateTimer = 3.5;
            }
          }
          cat.chaseCritterId = null;
          cat.squash = 0.24;
          const fxY = cr.y - (cr.z || 0);
          if (cr.kind === 'bird') {
            this._spawnSparkles(cr.x + 2, fxY, 8);
            cat.mood = clamp(cat.mood + 10, 0, 100);
            Audio.meow(cat.pitch * 1.1, 'happy');
            this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '🐦 扑落羽毛，小鸟吓飞了!', '#90e0ef');
            cat.state = 'sit';
            cat.stateTimer = 5;
          } else {
            // 🪲 吃掉小飞虫 / 小爬虫 → 42% 概率闹肚子生病！
            this._spawnDust(cr.x + 2, fxY, 5);
            if (Audio.eat) Audio.eat();
            else if (Audio.grassCrunch) Audio.grassCrunch();
            const bugLabel = cr.kind === 'crawler' ? '小爬虫' : '小飞虫';
            const stomachChance = clamp(0.42 * this.getCatIllnessRiskMult(cat, 'stomach'), 0.04, 0.85);
            if (!cat.sick && !(cat.breedMeta && cat.breedMeta.specialDora) && Math.random() < stomachChance) {
              cat.sick = 'stomach';
              cat.state = 'sick';
              cat.mood = clamp(cat.mood - 18, 10, 100);
              this._setBubble(cat, 'sick', 5);
              Audio.sneeze();
              this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `🤢 吃${bugLabel}闹肚子啦!`, '#95d5b2');
              this.toast(`🤒 ${cat.name} 追到并吃掉了${bugLabel}，结果闹肚子生病了！去「🏥 医院」驱虫/住院或买💊药治好它吧~`);
            } else {
              cat.mood = clamp(cat.mood + 6, 0, 100);
              this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `🪲 啊呜！吃掉${bugLabel}`, '#ffd166');
              cat.state = 'groom';
              cat.stateTimer = 4.5;
            }
            this._notifyUI();
          }
          return;
        }
        if (cat.stateTimer <= 0) {
          cat.chaseCritterId = null;
          cat.state = 'sit';
          cat.stateTimer = 4;
        }
        return;
      }

      if (cat.state === 'chase_mouse') {
        if (!this.rcMouse.active) {
          cat.state = 'sit';
          cat.stateTimer = 4;
          return;
        }
        const m = this.rcMouse;
        // 如果电动小老鼠钻洞穿梭或钻进了家具底，追击的猫会围在洞口/家具边干瞪眼蹲守！
        if (m.stuckUnder || (m.burrowTimer || 0) > 0) {
          const waitX = m.x;
          const waitY = clamp(m.y + 8, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
          const dx = waitX - cat.x;
          const dy = waitY - cat.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d > 10) {
            const spd = this.getCatMoveSpeed(cat, 'chase_mouse') * 0.8;
            cat.x = clamp(cat.x + (dx / d) * spd * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
            cat.y = clamp(cat.y + (dy / d) * spd * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
            cat.dir = dx >= 0 ? 1 : -1;
          }
          return;
        }
        cat.stateTimer -= dt;
        if (cat.tomSkidCd > 0) cat.tomSkidCd -= dt;
        const dx = m.x - (cat.x + 5);
        const dy = m.y - (cat.y + 4);
        const d = Math.sqrt(dx * dx + dy * dy);
        const dz = Math.abs((m.z || 0) - (cat.z || 0));
        const isFastHunter = (cat.breedMeta && cat.breedMeta.specialTom) || cat.breedId === 'tabby' || cat.breedId === 'bengal';
        const spd = this.getCatMoveSpeed(cat, 'chase_mouse') * (isFastHunter ? 1.18 : 1.02);

        // 老鼠跳到高空/家具高台时，猫在地面够不着，只能奋力起跳扑抓！
        if (dz > 10) {
          if (d < 24 && (cat.vaultCd || 0) <= 0 && (cat.z || 0) < 4) {
            cat.vaultCd = 2.4;
            const land = { x: clamp(m.x - 4, C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 4), y: clamp(m.y, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6), z: 0 };
            this._startJump(cat, land, 'chase_mouse', Math.min(34, Math.round((m.z || 14) + 8)), null, { skipPrep: true, forceSuccess: true });
            return;
          }
          if (d > 8) {
            const nav = this._steerOrVaultFurniture(cat, (dx / d) * spd, (dy / d) * spd, spd, m.x, m.y);
            if (nav.vaulted) return;
            cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
            cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
            cat.dir = dx >= 0 ? 1 : -1;
          }
          return;
        }

        if (d > 5.8) {
          const nav = this._steerOrVaultFurniture(cat, (dx / d) * spd, (dy / d) * spd, spd, m.x, m.y);
          if (nav.vaulted) return;
          cat.x = clamp(cat.x + nav.vx * dt, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
          cat.y = clamp(cat.y + nav.vy * dt, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
          cat.dir = dx >= 0 ? 1 : -1;
          if (Math.random() < 0.24) this._spawnDust(cat.x + 5, cat.y + 7, 1);
          // 汤姆猫追鼠专属彩蛋：偶尔刹不住车打滑！
          if (cat.breedMeta && cat.breedMeta.specialTom && cat.tomSkidCd <= 0 && (cat.x <= 18 || cat.x >= C.FLOOR_BOUNDS.maxX - 10)) {
            cat.tomSkidCd = 5.5;
            this._spawnDust(cat.x + 5, cat.y + 6, 4);
            this.spawnFloatingText(cat.x + 6, cat.y - 10, '💥 汤姆刹不住滑倒啦!', '#ffe6a7');
          }
        } else {
          // 🐭 极速灵巧鼠濒危闪避：快被抓到时大概率凌空起跳或急转甩开猫爪，增加抓捕难度！
          if ((m.dodgeCd || 0) <= 0 && Math.random() < 0.54) {
            m.dodgeCd = 2.0;
            const away = Math.atan2(m.y - (cat.y + 4), m.x - (cat.x + 5)) + rand(-0.9, 0.9);
            const burst = rand(122, 152);
            m.vx = Math.cos(away) * burst;
            m.vy = Math.sin(away) * burst;
            m.z = Math.max(m.z || 0, 2);
            m.vz = rand(125, 165);
            m.turnTimer = rand(0.35, 0.75);
            Audio.squeak();
            this._spawnDust(m.x, m.y, 4);
            this.spawnFloatingText(m.x, m.y - 14, '🐭 凌空闪避!', '#72efdd');
            return;
          }
          // 🐾 真的扑中后：猫退开一步进入伏低观望(mouse_release)，老鼠趁机高速蹿走！
          cat.squash = 0.25;
          cat.mood = clamp(cat.mood + 8, 0, 100);
          const awayAngle = Math.atan2(m.y - (cat.y + 4), m.x - (cat.x + 5)) + rand(-0.6, 0.6);
          const dashSpd = rand(110, 140);
          m.vx = Math.cos(awayAngle) * dashSpd;
          m.vy = Math.sin(awayAngle) * dashSpd;
          m.z = 2;
          m.vz = rand(95, 130);
          m.x = clamp(m.x + Math.cos(awayAngle) * 16, C.FLOOR_BOUNDS.minX + 6, C.FLOOR_BOUNDS.maxX - 6);
          m.y = clamp(m.y + Math.sin(awayAngle) * 12, C.FLOOR_BOUNDS.minY + 6, C.FLOOR_BOUNDS.maxY - 6);
          m.turnTimer = rand(0.45, 0.9);
          m.pauseTimer = 0;
          m.dodgeCd = 1.6;
          cat.x = clamp(cat.x - Math.cos(awayAngle) * 10, C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 4);
          cat.y = clamp(cat.y - Math.sin(awayAngle) * 8, C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
          cat.state = 'mouse_release';
          cat.stateTimer = rand(1.0, 1.5);
          Audio.squeak();
          if (this.wandRewardCd <= 0) {
            this.wandRewardCd = 2.4;
            this.coins += 5;
            this._spawnHearts(cat.x + 6, cat.y - 6, 2);
            this.spawnFloatingText(cat.x + 6, cat.y - 12, `🐭 ${cat.name}神扑捉鼠 +5`, '#ffd166');
            this._notifyUI();
          }
          return;
        }
        if (cat.stateTimer <= 0 && !(cat.breedMeta && cat.breedMeta.specialTom)) {
          cat.state = 'sit';
          cat.stateTimer = 6;
        }
        return;
      }

      // 🐾 捉到老鼠后退开一旁伏低目送老鼠跑开，片刻后再冲上去追！
      if (cat.state === 'mouse_release') {
        cat.stateTimer -= dt;
        cat.dir = this.rcMouse.x >= cat.x ? 1 : -1;
        if (!this.rcMouse.active) {
          cat.state = 'sit';
          cat.stateTimer = 4;
          return;
        }
        if (cat.stateTimer <= 0) {
          cat.state = 'chase_mouse';
          cat.stateTimer = rand(6, 10);
        }
        return;
      }

      // 🎹 踩迷你像素钢琴随机弹奏治愈 8-bit 音符（同步点亮钢琴演奏窗口的琴键！）
      if (cat.state === 'play_piano') {
        cat.stateTimer -= dt;
        cat.mood = clamp(cat.mood + 2.5 * dt, 0, 100);
        cat.pianoCd = (cat.pianoCd || 0.4) - dt;
        if (cat.pianoCd <= 0) {
          cat.pianoCd = rand(0.45, 0.85);
          const whiteSemis = [0, 2, 4, 5, 7, 9, 11, 12];
          const kIdx = pick(whiteSemis);
          if (Audio.pianoKey) Audio.pianoKey(kIdx);
          else if (Audio.pianoNote) Audio.pianoNote();
          if (this.pianoState) {
            this.pianoState.lastCatKey = kIdx;
            this.pianoState.lastCatKeyAt = Date.now();
            this.pianoState.lastCatName = cat.name;
          }
          this.particles.push({
            type: 'sparkle',
            x: cat.x + rand(2, 12),
            y: cat.y - (cat.z || 0) - 4,
            vx: rand(-6, 6),
            vy: rand(-16, -10),
            life: 0.65,
            color: pick(['#ffd166', '#ff8fab', '#72efdd']),
          });
        }
        if (cat.stateTimer <= 0) this._chooseNextAction(cat);
        return;
      }

      // 🎡 V0.8.4 仓鼠轮式静音猫跑轮：由物理引擎同步驱动角速度、腿部步频与下轮后惯性滑行！
      if (cat.state === 'run_wheel') {
        const sp = cat.spotId ? C.SPOTS[cat.spotId] : null;
        const wheelId = (sp && sp.wheelId) ? sp.wheelId : (cat.wheelId || 'catWheel');
        if (sp) {
          cat.x = sp.x;
          cat.y = sp.y;
          cat.z = sp.z || 4;
        }
        const phys = this.getWheelPhysics(wheelId);
        cat.wheelOmega = phys.omega;
        cat.wheelRunPhase = (cat.wheelRunPhase || 0) + Math.max(2.0, Math.abs(phys.omega) * 1.45) * dt;
        cat.stateTimer -= dt;
        const drainRate = cat.isBaby ? 2.4 : 1.9;
        cat.energy = clamp(cat.energy - drainRate * dt, 10, 100);
        cat.mood = clamp(cat.mood + 3.2 * dt, 0, 100);
        if (Math.abs(phys.omega) > 5.0 && Math.random() < 0.24) {
          this._spawnDust(cat.x + (cat.dir > 0 ? 2 : 9), cat.y - cat.z + 7, 1);
        }
        if (cat.stateTimer <= 0 || cat.energy <= 15) {
          this._dismountCatWheel(cat, true);
        }
        return;
      }

      // 📺 围坐复古电视看小鸟与猫鼠频道！
      if (cat.state === 'watch_tv') {
        cat.stateTimer -= dt;
        cat.mood = clamp(cat.mood + 2.2 * dt, 0, 100);
        if (cat.stateTimer <= 0) this._chooseNextAction(cat);
        return;
      }

      // 🌱 啃食嫩绿猫草：天然治愈并预防毛球症！
      if (cat.state === 'eat_grass') {
        cat.stateTimer -= dt;
        cat.mood = clamp(cat.mood + 2.0 * dt, 0, 100);
        if (Math.random() < 0.08 && Audio.grassCrunch) Audio.grassCrunch();
        if (cat.stateTimer <= 0) {
          if (cat.sick === 'hairball') {
            cat.sick = null;
            if (Audio.vetHeal) Audio.vetHeal();
            this._spawnSparkles(cat.x + 6, cat.y - 4, 8);
            this.spawnFloatingText(cat.x + 6, cat.y - 12, `🌱 ${cat.name}吃猫草治好毛球症!`, '#52b788');
            this.toast(`🌱 ${cat.name} 主动啃了嫩绿猫草，毛球症自然痊愈啦！`);
          }
          this._chooseNextAction(cat);
        }
        return;
      }

      if (cat.state === 'sick') {
        if (!cat.sick) {
          cat.state = 'sit';
          cat.stateTimer = 4;
          return;
        }
        cat.mood = clamp(cat.mood - 0.5 * dt, 10, 100);
        if (Math.random() < 0.015) {
          Audio.sneeze();
          this._setBubble(cat, 'sick', 3.5);
          this.spawnFloatingText(
            cat.x + 6,
            cat.y - cat.z - 10,
            cat.sick === 'hairball'
              ? '呕..毛球症'
              : (cat.sick === 'parasite' ? '🐛 肚子长虫不适' : (cat.sick === 'stomach' ? '🤢 吃虫闹肚子' : '阿嚏!感冒了')),
            '#95d5b2'
          );
        }
        return;
      }

      if (cat.state === 'catnip_high') {
        cat.stateTimer -= dt;
        if (Math.random() < 0.14) {
          this.particles.push({
            type: 'heart',
            x: cat.x + rand(0, 12),
            y: cat.y - cat.z - 4,
            vx: rand(-8, 8),
            vy: rand(-18, -8),
            life: 0.75,
          });
        }
        if (cat.stateTimer <= 0) {
          cat.state = 'belly_up';
          cat.stateTimer = 8;
        }
        return;
      }

      if (cat.state === 'warm_heater') {
        cat.stateTimer -= dt;
        cat.mood = clamp(cat.mood + 1.5 * dt, 0, 100);
        cat.warmSmokeCd = (cat.warmSmokeCd || 7) - dt;
        // 梗 #8：🔥 烤火烤糊屁股 / 胡子烤卷啦！
        if (cat.warmSmokeCd <= 0 && this.heaterOn) {
          cat.warmSmokeCd = rand(9, 16);
          this._spawnDust(cat.x + 6, cat.y - 4, 3);
          this.spawnFloatingText(cat.x + 6, cat.y - 12, Math.random() < 0.5 ? '🔥 屁股要烤冒烟啦!' : '🔥 胡子烤卷了喵~', '#ffb703');
        }
        if (!this.heaterOn || cat.stateTimer <= 0) {
          this._chooseNextAction(cat);
        }
        return;
      }

      if (cat.state === 'drink') {
        cat.dir = cat.stationDir || 1;
        // 梗 #3：🥛 喝水前先伸爪拍两下水面溅水花！
        if (cat.drinkPrep > 0) {
          cat.drinkPrep -= dt;
          if (Math.random() < 0.35) {
            const f = cat.stationFacing || (cat.dir < 0 ? 'left' : 'right');
            const pxSpawn = f === 'down' || f === 'up' ? cat.x + 6 : cat.x + (f === 'right' ? 12 : 0);
            const pySpawn = f === 'down' ? cat.y + 8 : f === 'up' ? cat.y + 1 : cat.y + 4;
            this.particles.push({
              type: 'sparkle',
              x: pxSpawn,
              y: pySpawn,
              vx: rand(-10, 10),
              vy: rand(-18, -8),
              life: 0.3,
              color: '#90e0ef',
            });
          }
          return;
        }
        if (Math.random() < 0.14) {
          const f = cat.stationFacing || (cat.dir < 0 ? 'left' : 'right');
          const pxSpawn = f === 'down' || f === 'up' ? cat.x + 6 : cat.x + (f === 'right' ? 11 : 1);
          const pySpawn = f === 'down' ? cat.y + 8 : f === 'up' ? cat.y + 1 : cat.y + 4;
          this.particles.push({
            type: 'sparkle',
            x: pxSpawn,
            y: pySpawn,
            vx: rand(-6, 6),
            vy: rand(-12, -4),
            life: 0.25,
            color: '#90e0ef',
          });
        }
        const curWaterLeft = cat.usingWaterFountain ? (this.waterFountainWater || 0) : this.water;
        if (curWaterLeft <= 0) {
          if (this.hasAnyWater()) {
            this._releaseSpot(cat);
            this._sendCatToDrink(cat);
            return;
          }
          this._releaseSpot(cat);
          this._setBubble(cat, 'thirsty', 2.6);
          Audio.meow(cat.pitch, 'hungry');
          this.toast(cat.usingWaterFountain
            ? `${cat.name} 口渴了，自动饮水机水箱见底啦，快点它加水吧！`
            : `${cat.name} 口渴了，快点水碗换点清水吧！`);
          cat.state = 'sit';
          cat.stateTimer = 4.0;
        } else if (cat.thirst >= 95) {
          this._releaseSpot(cat);
          cat.state = isDoraCat ? 'sit' : 'groom';
          cat.stateTimer = 3.8;
          this._notifyUI();
        }
        return;
      }

      // 🌧️ V0.8.7 猫咪低头舔地板上的雨水解渴（若窗户还没关且仍在下雨，淋久了也会着凉感冒！）
      if (cat.state === 'drink_rain') {
        cat.stateTimer -= dt;
        cat.thirst = clamp((cat.thirst || 60) + 14 * dt, 0, 100);
        cat.mood = clamp(cat.mood + 1.0 * dt, 0, 100);
        if (Math.random() < 0.16) {
          this.particles.push({
            type: 'sparkle',
            x: cat.x + (cat.dir > 0 ? 11 : 1),
            y: cat.y + 6,
            vx: rand(-5, 5),
            vy: rand(-10, -4),
            life: 0.28,
            color: '#90e0ef',
          });
        }
        const puddle = (this.rainPuddles || []).find((p) => p.id === cat.targetPuddleId);
        if (puddle) {
          puddle.life = Math.max(0, puddle.life - dt * 4.5);
          if (puddle.life <= 0) {
            this.rainPuddles = this.rainPuddles.filter((p) => p.id !== puddle.id);
          }
        }
        if (cat.stateTimer <= 0 || !puddle || cat.thirst >= 96) {
          cat.targetPuddleId = null;
          cat.state = isDoraCat ? 'sit' : 'groom';
          cat.stateTimer = 3.5;
          this._notifyUI();
        }
        return;
      }

      if (cat.state === 'wait_queue') {
        // ⏳ 乖乖在后面排队等候：一旦前面空出 360° 餐位/水位/厕位立刻补位！
        cat.dir = 1;
        cat.stateTimer -= dt;
        const qType = cat.queueFor;
        if (qType) {
          let slots = C.STATION_SLOTS[qType] || [];
          if (qType === 'litter') {
            const withSand = slots.filter((sl) => this.getBoxLitter(sl.boxUid || sl.stationId || 'base') > 0);
            if (withSand.length > 0) slots = withSand;
          } else if (qType === 'food') {
            const withFood = slots.filter((sl) => (sl.isAutoFeeder ? (this.autoFeederFood || 0) > 0 : this.food > 0));
            if (withFood.length > 0) slots = withFood;
          } else if (qType === 'water') {
            const withWater = slots.filter((sl) => (sl.isWaterFountain ? (this.waterFountainWater || 0) > 0 : this.water > 0));
            if (withWater.length > 0) slots = withWater;
          }
          const freeSlots = slots.filter((sl) => !this._isStationSlotBusy(sl.id, cat.id));
          if (freeSlots.length > 0) {
            freeSlots.sort((a, b) => dist(cat.x, cat.y, a.x, a.y) - dist(cat.x, cat.y, b.x, b.y));
            const freeSlot = freeSlots[0];
            const nextMap = { food: 'eat', water: 'drink', litter: 'poop' };
            cat.queueFor = null;
            cat.stationDir = freeSlot.dir || 1;
            cat.stationFacing = freeSlot.facing || (cat.stationDir < 0 ? 'left' : 'right');
            cat.stationBoxUid = freeSlot.boxUid || freeSlot.stationId || 'base';
            cat.usingAutoFeeder = Boolean(freeSlot.isAutoFeeder);
            cat.usingWaterFountain = Boolean(freeSlot.isWaterFountain);
            cat.pendingSmartLitterId = freeSlot.isSmartLitter ? freeSlot.smartLitterId : null;
            this._goToSpot(cat, { id: freeSlot.id, x: freeSlot.x, y: freeSlot.y, z: 0 }, nextMap[qType] || 'eat', 12);
            return;
          }
        }
        if (cat.stateTimer <= 0 || !qType) {
          cat.queueFor = null;
          this._releaseSpot(cat);
          this._chooseNextAction(cat);
        }
        return;
      }

      if (cat.state === 'beg') {
        cat.stateTimer -= dt;
        if (this.hasAnyFood()) {
          this._sendCatToEat(cat);
          return;
        }
        if (cat.stateTimer <= 0) {
          this._setBubble(cat, 'hungry', 2.4);
          Audio.meow(cat.pitch, 'hungry');
          cat.stateTimer = 6.5;
        }
        return;
      }

      if (cat.state === 'poop') {
        cat.stateTimer -= dt;
        if (cat.stateTimer <= 0) {
          cat.bladder = 0;
          cat.mood = clamp(cat.mood + 10, 0, 100);
          // 拉屎埋砂只消耗猫当前所在的那个猫砂盆/智能猫砂机余砂！
          const usedBoxUid = cat.inSmartLitterId || cat.stationBoxUid || 'base';
          this.consumeBoxLitter(usedBoxUid, C.LITTER_POOP_COST || 14);
          if (cat.inSmartLitterId) {
            this.coins += 4;
            this._spawnSparkles(cat.x + 6, cat.y - 2, 6);
            this.spawnFloatingText(cat.x + 6, cat.y - 16, '🛸 自动清理 +4💰', '#72efdd');
          } else {
            const boxUid = cat.stationBoxUid || 'base';
            const boxEf = boxUid !== 'base' ? (this.extraFurniture || []).find((e) => e.uid === boxUid) : null;
            const baseLt = (this.furnitureLayout && this.furnitureLayout.litterBox) || { x: 106, y: 174 };
            const bx = boxEf ? boxEf.x + 8 : baseLt.x + 8;
            const by = boxEf ? boxEf.y + 3 : baseLt.y + 3;
            if (this.poops.length < this.getMaxPoops()) {
              this.poops.push({
                id: `poop_${Date.now()}_${Math.floor(Math.random() * 999)}`,
                boxUid,
                x: bx + rand(-4, 11),
                y: by + rand(2, 8),
              });
            }
          }
          // 拉完先认真刨两下猫砂埋屎！
          cat.state = 'bury';
          cat.stateTimer = 1.8;
          this.save();
          this._notifyUI();
        }
        return;
      }

      if (cat.state === 'bury') {
        cat.stateTimer -= dt;
        if (Math.random() < 0.35) {
          this.particles.push({
            type: 'kibble',
            x: cat.x + rand(2, 10),
            y: cat.y + 6,
            vx: rand(-12, 12),
            vy: rand(-16, -6),
            life: 0.32,
            color: '#e9d8a6',
          });
        }
        if (cat.stateTimer <= 0) {
          cat.inSmartLitterId = null;
          // 梗 #2：💨 拉完屎埋完砂 65% 概率原地触发「拉屎跑酷」飙车起飞！
          if (Math.random() < 0.65 && cat.energy > 28) {
            this.spawnFloatingText(cat.x + 4, cat.y - 10, '💨 拉爽了起飞!!', '#ffd166');
            this._startZoomies(cat);
          } else {
            const outPt = this._pickClearFloorPoint(cat.x - 18, cat.y - 10, 14, 10, cat.id);
            this._startJump(cat, outPt, 'sit', 14);
          }
          this._notifyUI();
        }
        return;
      }

      if (cat.state === 'sleep') {
        cat.stateTimer -= dt;
        if (cat.energy >= 96 || cat.stateTimer <= 0) {
          if (isDoraCat) {
            cat.state = 'sit';
            cat.stateTimer = 6.0;
          } else if (Math.random() < 0.5) {
            cat.stretchAngle = Math.floor(Math.random() * 4);
            cat.state = 'side_stretch';
            cat.stateTimer = 3.2;
          } else {
            cat.state = 'stretch';
            cat.stateTimer = 2.8;
          }
        }
        return;
      }

      if (cat.state === 'knead') {
        cat.stateTimer -= dt;
        cat.mood = clamp(cat.mood + 1.8 * dt, 0, 100);
        if (Math.random() < 0.04) this._spawnHearts(cat.x + 5, cat.y - cat.z - 4, 1);
        if (cat.stateTimer <= 0) {
          this._chooseNextAction(cat);
        }
        return;
      }

      if (cat.state === 'mutual_groom') {
        cat.stateTimer -= dt;
        cat.groomSwapTimer = (cat.groomSwapTimer || 3.0) - dt;
        if (cat.groomSwapTimer <= 0) {
          // 中途角色互换：原本被舔的猫反过来帮对方舔毛！
          cat.groomRole = cat.groomRole === 'licker' ? 'receiver' : 'licker';
          cat.groomSwapTimer = 3.0;
          if (cat.groomRole === 'licker') {
            Audio.purr();
            this._spawnHearts(cat.x + (cat.dir > 0 ? 10 : 1), cat.y - 6, 2);
          }
        }
        if (cat.stateTimer <= 0) {
          this._chooseNextAction(cat);
        }
        return;
      }

      if (cat.state === 'scratch_furn') {
        // 🐾 站立抓挠沙发/猫爬架/仙人掌猫抓柱/窗帘/窗纱磨爪：严格面向被抓物体 + 掉碎屑 + 真实消耗对应耐久度！
        cat.stateTimer -= dt;
        cat.mood = clamp(cat.mood + 2.5 * dt, 0, 100);
        const target = (cat.scratchTarget === 'cactus' || cat.scratchTarget === 'tree' || cat.scratchTarget === 'curtain' || cat.scratchTarget === 'screen')
          ? cat.scratchTarget
          : 'sofa';
        const spScr = cat.spotId ? C.SPOTS[cat.spotId] : null;
        cat.dir = (spScr && Number.isFinite(spScr.scratchDir))
          ? spScr.scratchDir
          : ((target === 'sofa' || target === 'cactus') ? -1 : 1);

        // 🛡️ 如果猫试图抓高清隐形金刚网：纹丝不动零损耗，震麻小爪爪后乖乖放弃！
        if (target === 'screen' && this.isSteelScreen && this.isSteelScreen()) {
          if (Audio.click) Audio.click();
          this._spawnSparkles(cat.x + 6, cat.y - cat.z - 4, 4);
          this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '🛡️ 抓不动金刚网! 爪爪震麻了~', '#72efdd');
          this._chooseNextAction(cat);
          return;
        }

        const prev = (this.durability && typeof this.durability[target] === 'number' && Number.isFinite(this.durability[target]))
          ? this.durability[target]
          : 100;
        const hasFurnShield = Boolean(this.buffs && (this.buffs.furnShield || 0) > 0);
        if (!hasFurnShield) {
          const clawMult = this.getCatClawWearMult(cat);
          const baseRate = target === 'screen'
            ? 3.2
            : target === 'curtain'
              ? 2.4
              : target === 'cactus'
                ? 2.0
                : (target === 'sofa' ? (this.furniture.cactusScratcher ? 1.1 : 2.6) : 1.1);
          this.durability[target] = Math.max(0, prev - baseRate * clawMult * dt);
        }
        cat.scratchFxCd = (cat.scratchFxCd || 0) - dt;
        if (cat.scratchFxCd <= 0) {
          cat.scratchFxCd = 0.45;
          Audio.scratch();
          const pColor = target === 'sofa' ? '#f29e86' : target === 'curtain' ? '#fff3d6' : target === 'screen' ? '#ffffff' : target === 'cactus' ? '#74c69d' : '#e6ccb2';
          this.particles.push({
            type: 'kibble',
            x: cat.x + (cat.dir < 0 ? 1 : 10),
            y: cat.y - (cat.z || 0) - 2,
            vx: rand(-10, 10),
            vy: rand(-18, -6),
            life: 0.38,
            color: pColor,
          });
        }
        if (target === 'screen' && prev > 20 && this.durability.screen <= 20) {
          this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '🕳️ 普通纱窗被抓破洞啦!', '#ff5e7e');
          this.toast(`🕳️ ${cat.name} 把普通防蚊纱窗抓出破洞啦！点窗户或去商店「🔧 修补」翻新吧~`);
          this._notifyUI();
        } else if (target === 'curtain' && prev > 20 && this.durability.curtain <= 20) {
          this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '🪟 窗帘被抓出大破洞啦!', '#ff5e7e');
          this.toast(`🪟 ${cat.name} 把客厅窗帘抓破啦！点窗帘或去商店「🔧 修补」缝补翻新吧~`);
          this._notifyUI();
        } else if (target === 'cactus' && prev > 20 && this.durability.cactus <= 20) {
          this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, '🌵 仙人掌抓柱被抓烂啦!', '#ff5e7e');
          this.toast(`🌵 ${cat.name} 把仙人掌猫抓柱磨得破破烂烂啦！点仙人掌或去商店「🔧 修补」翻新吧~`);
          this._notifyUI();
        } else if (prev >= 55 && this.durability[target] < 55) {
          const nameMap = { sofa: '沙发', tree: '猫爬架', cactus: '仙人掌猫抓柱', curtain: '窗帘', screen: '普通纱窗' };
          const fname = nameMap[target] || '家具';
          this.spawnFloatingText(cat.x + 5, cat.y - (cat.z || 0) - 12, `🐾 ${fname}被抓起毛啦!`, '#ff8fab');
          this.toast(`🐾 ${cat.name} 把${fname}抓出破损痕迹了！可去商店「🔧 修补」翻新~`);
        }
        if (cat.stateTimer <= 0) {
          this._chooseNextAction(cat);
        }
        return;
      }

      // 📦 钻进任意快递纸箱一段时间后，自动从当前纸箱里帅气跳出来！
      if (cat.state === 'hide_box') {
        cat.stateTimer -= dt;
        if (cat.stateTimer <= 0) {
          this._releaseSpot(cat);
          const outPt = this._pickClearFloorPoint(cat.x + 22, cat.y + 4, 12, 8, cat.id);
          this._startJump(cat, outPt, 'sit', 13, null, { skipPrep: true, forceSuccess: true });
          this.spawnFloatingText(outPt.x + 6, outPt.y - 10, `📦 ${cat.name}自己跳出纸箱啦!`, '#ffe6a7');
          this._notifyUI();
        }
        return;
      }

      // 👀 躲在床底/沙发底或家具后探头偷看：实时校验掩体家具是否仍在身边（绝不出现空地板浮空猫头！）
      if (cat.state === 'hide_under' || cat.state === 'peek_behind') {
        if (cat.state === 'peek_behind') {
          const pk = (C.PEEK_SPOTS || []).find((p) => p.id === cat.spotId);
          if (!pk || dist(cat.x, cat.y, pk.x, pk.y) > 10) {
            this._releaseSpot(cat);
            cat.state = 'sit';
            cat.stateTimer = 4;
            return;
          }
          cat.x = pk.x; cat.y = pk.y; cat.peekSortY = pk.sortY; cat.peekSide = pk.side || 1;
        } else {
          const sp = cat.spotId && C.SPOTS[cat.spotId];
          const isValidUnder = sp && (
            cat.spotId === 'underSofa' || cat.spotId === 'underBed' ||
            sp.role === 'underHide'
          ) && dist(cat.x, cat.y, sp.x, sp.y) <= 10;
          if (!isValidUnder) {
            this._releaseSpot(cat);
            cat.state = 'sit';
            cat.stateTimer = 4;
            return;
          }
          cat.x = sp.x; cat.y = sp.y;
        }
        cat.stateTimer -= dt;
        if (cat.state === 'peek_behind' && this.cuddleCooldown <= 0 && !this.activeFight) {
          const victim = this.cats.find((o) =>
            o.id !== cat.id && o.z < 1 && (o.state === 'wander' || o.state === 'sit') &&
            dist(cat.x, cat.y, o.x, o.y) < 32
          );
          if (victim && Math.random() < 0.04) {
            this._releaseSpot(cat);
            const jumpOut = this._pickClearFloorPoint(cat.x + (cat.peekSide || 1) * 14, Math.max(cat.y + 6, 124), 10, 8, cat.id);
            cat.x = jumpOut.x; cat.y = jumpOut.y; cat.z = 0;
            this.spawnFloatingText(cat.x + 6, cat.y - 14, `💥 ${cat.name}: 嘿! 吓你一跳!`, '#ffd166');
            this.spawnFloatingText(victim.x + 6, victim.y - 14, `🙀 ${victim.name}: 吓我一跳!`, '#ff8fab');
            this._startPlayChase(cat, victim);
            return;
          }
        }
        if (cat.stateTimer <= 0) {
          const isPeek = cat.state === 'peek_behind';
          this._releaseSpot(cat);
          const baseOutX = isPeek ? cat.x + (cat.peekSide || 1) * 14 : cat.x;
          const baseOutY = isPeek ? Math.max(cat.y + 6, 124) : 126;
          const outPt = this._pickClearFloorPoint(baseOutX, baseOutY, 12, 8, cat.id);
          this._startJump(cat, outPt, 'sit', 11, null, { skipPrep: true, forceSuccess: true });
          this._notifyUI();
        }
        return;
      }

      if (
        cat.state === 'sit' ||
        cat.state === 'cuddle' ||
        cat.state === 'sniff_greet' ||
        cat.state === 'watch_bird' ||
        cat.state === 'loaf' ||
        cat.state === 'belly_up' ||
        cat.state === 'stand' ||
        cat.state === 'groom' ||
        cat.state === 'scratch_ear' ||
        cat.state === 'hiss' ||
        cat.state === 'bury_food' ||
        cat.state === 'maneki_beckon' ||
        cat.state === 'shiver' ||
        cat.state === 'stretch' ||
        cat.state === 'side_stretch'
      ) {
        cat.stateTimer -= dt;
        if (cat.stateTimer <= 0) {
          this._chooseNextAction(cat);
        }
      }
    }

    _enterPoopOrProtest(cat) {
      cat.pendingAction = null;
      const slId = cat.pendingSmartLitterId || null;
      cat.pendingSmartLitterId = null;
      const targetBoxUid = slId || cat.stationBoxUid || 'base';
      if (this.getBoxLitter(targetBoxUid) <= 0) {
        // 如果当前这个盆没砂了，但屋里还有智能猫砂机或其他有砂的盆，猫会自动转头去找有砂的盆，绝不干站着抗议！
        if (this.hasAnyLitterBoxWithSand()) {
          this._releaseSpot(cat);
          this._sendCatToStation(cat, 'litter', 'poop');
          return;
        }
        this._releaseSpot(cat);
        cat.state = 'sit';
        cat.stateTimer = 4.0;
        cat.mood = clamp(cat.mood - 8, 0, 100);
        this._setBubble(cat, 'angry', 2.8);
        Audio.meow(cat.pitch, 'angry');
        this.spawnFloatingText(cat.x + 6, cat.y - 10, '🪨 所有盆都没猫砂!', '#ff5e7e');
        this.toast(`🪨 ${cat.name} 发现所有猫砂盆都空啦！快买新猫砂倒进去吧~`);
      } else {
        // 🛸 若进入智能猫砂机：确认舱内当前不足 2 只猫才进入（一次最多进 2 只！）
        if (slId) {
          const curInside = this.cats.filter((c) => c.id !== cat.id && (c.state === 'poop' || c.state === 'bury') && c.inSmartLitterId === slId).length;
          if (curInside >= 2) {
            cat.inSmartLitterId = null;
            this._sendCatToStation(cat, 'litter', 'poop');
            return;
          }
          cat.inSmartLitterId = slId;
          cat.state = 'poop';
          cat.stateTimer = 3.6;
          cat.z = 0;
          cat.bubble = null; // 舱内猫猫头会直接显示在智能猫砂机顶部的状态框中！
        } else {
          cat.inSmartLitterId = null;
          cat.state = 'poop';
          cat.stateTimer = 2.6;
          cat.z = 0;
          this._setBubble(cat, 'poop', 2.6);
        }
      }
      this._notifyUI();
    }

    _enterDrink(cat) {
      cat.pendingAction = null;
      const curWater = cat.usingWaterFountain ? (this.waterFountainWater || 0) : this.water;
      if (curWater <= 0 && this.hasAnyWater()) {
        this._releaseSpot(cat);
        this._sendCatToDrink(cat);
        return;
      }
      if (curWater > 0) {
        cat.state = 'drink';
        cat.drinkPrep = 0.9; // 先拍两下水面试温！
        cat.dir = cat.stationDir || 1;
        Audio.water();
      } else {
        this._releaseSpot(cat);
        this._setBubble(cat, 'thirsty', 2.8);
        Audio.meow(cat.pitch, 'hungry');
        this.toast(cat.usingWaterFountain
          ? `${cat.name} 蹲在空饮水机前抗议：水箱见底啦，快加水！`
          : `${cat.name} 蹲在空水碗前抗议：快加水！`);
        cat.state = 'sit';
        cat.stateTimer = 4.0;
      }
      this._notifyUI();
    }

    _enterEatOrBeg(cat) {
      cat.pendingAction = null;
      const curFoodAmt = cat.usingAutoFeeder ? (this.autoFeederFood || 0) : this.food;
      if (curFoodAmt <= 0 && this.hasAnyFood()) {
        this._releaseSpot(cat);
        this._sendCatToEat(cat);
        return;
      }
      if (curFoodAmt > 0) {
        // 梗 #5：🍽️ 偶尔嫌弃猫粮，在碗边刨两下空气假装埋食（机器猫爱吃铜锣烧绝不埋食！）
        const isDora = Boolean(cat.breedMeta && cat.breedMeta.specialDora);
        if (!isDora && cat.hunger > 34 && Math.random() < (cat.mbtiMod && cat.mbtiMod.isJ ? 0.24 : 0.12)) {
          cat.state = 'bury_food';
          cat.dir = cat.stationDir || 1;
          cat.stateTimer = 2.6;
          this.spawnFloatingText(cat.x + 6, cat.y - 10, '🍽️ 刨空气埋猫粮...', '#ffe6a7');
          this._notifyUI();
          return;
        }
        cat.state = 'eat';
        cat.dir = cat.stationDir || 1;
        Audio.kibble();
        const diningOther = this.cats.find((o) => o.id !== cat.id && o.state === 'eat');
        if (diningOther && !isDora && cat.hunger < 36) {
          this.spawnFloatingText(cat.x + 6, cat.y - 12, `🥣 ${cat.name}围过来干饭!`, '#ffd166');
          if (this.isStubborn(diningOther) && Math.random() < 0.35) {
            Audio.hiss();
            this.spawnFloatingText(diningOther.x + 6, diningOther.y - 14, '😾 别抢我饭!', '#ff5e7e');
          }
        } else if (isDora) {
          this.spawnFloatingText(cat.x + 6, cat.y - 12, '🥞 啃最爱的红豆铜锣烧!', '#ffd166');
        } else if (cat.breedMeta && cat.breedMeta.specialPanda) {
          this.spawnFloatingText(cat.x + 6, cat.y - 12, '🎋 咔嚓咔嚓啃嫩竹子!', '#72efdd');
        } else if (cat.breedMeta && cat.breedMeta.specialGarfield) {
          this.spawnFloatingText(cat.x + 6, cat.y - 12, '🍝 炫金黄拉丝千层面!', '#ffd166');
        } else if (cat.breedMeta && cat.breedMeta.specialKitty) {
          this.spawnFloatingText(cat.x + 6, cat.y - 12, '🍎 双手捧香甜红苹果!', '#ff8fab');
        } else if (cat.breedMeta && cat.breedMeta.specialChi) {
          this.spawnFloatingText(cat.x + 6, cat.y - 12, '🍼 小起抱盆咕噜喝奶!', '#90e0ef');
        } else if (cat.breedMeta && cat.breedMeta.specialTotoro) {
          this.spawnFloatingText(cat.x + 6, cat.y - 12, '🌰 龙猫咔嚓啃橡果子!', '#ffe6a7');
        }
      } else {
        this._releaseSpot(cat);
        cat.state = 'beg';
        cat.stateTimer = 4.0;
        this._setBubble(cat, 'hungry', 3.0);
        Audio.meow(cat.pitch * 0.95);
        this.toast(`${cat.name} 蹲在空碗前抗议：快添猫粮！`);
      }
      this._notifyUI();
    }

    // ============ 粒子与反馈 ============

    _spawnHearts(x, y, count = 3) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          type: 'heart',
          x: x + rand(-5, 5),
          y: y + rand(-3, 2),
          vx: rand(-6, 6),
          vy: rand(-20, -12),
          life: rand(0.7, 1.05),
        });
      }
    }

    _spawnDust(x, y, count = 2) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          type: 'dust',
          x: x + rand(-3, 3),
          y: y + rand(-1, 2),
          vx: rand(-10, 10),
          vy: rand(-8, -2),
          life: rand(0.25, 0.45),
        });
      }
    }

    _spawnSparkles(x, y, count = 6) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          type: 'sparkle',
          x: x + rand(-6, 6),
          y: y + rand(-4, 4),
          vx: rand(-18, 18),
          vy: rand(-24, -6),
          life: rand(0.4, 0.75),
          color: i % 2 === 0 ? '#72efdd' : '#ffe6a7',
        });
      }
    }

    spawnFloatingText(x, y, text, color = '#ffe6a7') {
      this.floatingTexts.push({
        id: `ft_${++this._ftSeq}`,
        x,
        y,
        text,
        color,
        life: 1.35,
        maxLife: 1.35,
      });
    }

    // ============ 主循环 ============

    update(dt) {
      if (this.wandRewardCd > 0) this.wandRewardCd -= dt;
      if (this.mopSparkleCd > 0) this.mopSparkleCd = Math.max(0, this.mopSparkleCd - dt);
      const pheroMult = (this.buffs && (this.buffs.pheromone || 0) > 0) ? 2.0 : 1.0;
      if (this.cuddleCooldown > 0) this.cuddleCooldown = Math.max(0, this.cuddleCooldown - dt * pheroMult);
      if (this.boxMagicTimer > 0) this.boxMagicTimer = Math.max(0, this.boxMagicTimer - dt);
      if (this.cupKnockCooldown > 0) this.cupKnockCooldown = Math.max(0, this.cupKnockCooldown - dt);
      if (this.inspectTimer > 0 && !this.inspectCardPinned) {
        this.inspectTimer = Math.max(0, this.inspectTimer - dt);
      }
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
      // 🎒 道具持续增益倒计时（清新剂 / 驱虫盾 / 防抓盾 / 费洛蒙 / 招财挂铃 / 除臭 / 暖暖贴 / 凉感喷雾）
      if (this.buffs) {
        for (const bk of ['airFresh', 'bugShield', 'furnShield', 'pheromone', 'coinBoost', 'odorShield', 'warmShield', 'coolShield']) {
          if (this.buffs[bk] > 0) this.buffs[bk] = Math.max(0, this.buffs[bk] - dt);
        }
      }
      if (this.photoFlashTimer > 0) {
        this.photoFlashTimer = Math.max(0, this.photoFlashTimer - dt);
      }

      // 🐭 极速灵巧电动小老鼠：全屋扩建区高速乱窜 + 躲猫急转 + 超高凌空跳跃 + 频繁钻洞穿梭，极难捉住！
      if (this.rcMouse.active) {
        const m = this.rcMouse;
        const worldMaxX = Math.max(C.FLOOR_BOUNDS.maxX, this.getWorldWidth() - 14);
        m.battery = Math.max(0, (m.battery || 0) - dt);
        if (m.hideCd > 0) m.hideCd = Math.max(0, m.hideCd - dt);
        if (m.jumpCd > 0) m.jumpCd = Math.max(0, m.jumpCd - dt);
        if (m.dodgeCd > 0) m.dodgeCd = Math.max(0, m.dodgeCd - dt);

        if (m.battery <= 0) {
          m.active = false;
          m.stuckUnder = null;
          m.burrowTimer = 0;
          m.z = 0;
          m.vz = 0;
          for (const c of this.cats) {
            if (c.state === 'chase_mouse' || c.state === 'mouse_release') { c.state = 'sit'; c.stateTimer = 4; }
          }
          this.spawnFloatingText(m.x, m.y - 10, '🔋 电动鼠没电自动收回!', '#adb5bd');
          this.toast('🔋 电动小老鼠玩累没电啦，已自动收回充电（去「🎣 逗猫」可随时再放）~');
          this._notifyUI();
        } else if ((m.burrowTimer || 0) > 0) {
          // 🕳️ 正在暗洞穿梭中，结束后从房间另一头的家具/墙角突然钻出！
          m.burrowTimer -= dt;
          if (m.burrowTimer <= 0) {
            m.x = clamp(m.burrowExitX || rand(24, worldMaxX - 10), C.FLOOR_BOUNDS.minX + 4, worldMaxX - 4);
            m.y = clamp(m.burrowExitY || rand(C.FLOOR_BOUNDS.minY + 6, C.FLOOR_BOUNDS.maxY - 8), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 6);
            const ang = rand(0, Math.PI * 2);
            const spd = rand(102, 138);
            m.vx = Math.cos(ang) * spd;
            m.vy = Math.sin(ang) * spd;
            m.z = 2;
            m.vz = rand(95, 135);
            m.hideCd = 3.2;
            Audio.squeak();
            this._spawnDust(m.x, m.y, 5);
            this.spawnFloatingText(m.x, m.y - 12, '🕳️ 钻洞突袭出现!', '#ffd166');
            this._alertCatsToMouse();
          }
        } else if (m.stuckUnder) {
          m.stuckTimer -= dt;
          if (m.stuckTimer <= 0) {
            this.pokeOutRcMouse();
          }
        } else {
          // 1) 垂直弹跳物理（支持高空跃过家具/猫咪，甚至跳上高台！）
          if ((m.z || 0) > 0 || (m.vz || 0) > 0) {
            m.vz = (m.vz || 0) - 270 * dt;
            m.z = (m.z || 0) + m.vz * dt;
            if (m.z <= 0) {
              m.z = 0;
              m.vz = 0;
              this._spawnDust(m.x, m.y, 2);
            }
          }

          // 2) 扫描最近的追击猫，智能急转躲避 + 濒危高跳 / 钻洞逃生！
          let nearestCat = null;
          let nearestDist = 999;
          for (const c of this.cats) {
            if (c.state === 'at_vet') continue;
            const cd = dist(m.x, m.y, c.x + 5, c.y + 4);
            if (cd < nearestDist) { nearestDist = cd; nearestCat = c; }
          }

          if (nearestCat && nearestDist < 36) {
            // 远离猫的方向 + 随机蛇皮变向
            const escAng = Math.atan2(m.y - (nearestCat.y + 4), m.x - (nearestCat.x + 5)) + rand(-0.55, 0.55);
            const panicSpd = rand(118, 152);
            m.vx = m.vx * 0.45 + Math.cos(escAng) * panicSpd * 0.55;
            m.vy = m.vy * 0.45 + Math.sin(escAng) * panicSpd * 0.55;
            // 猫逼近时：高概率凌空高跳飞过猫头！
            if (nearestDist < 24 && (m.z || 0) === 0 && (m.jumpCd || 0) <= 0 && Math.random() < 0.45) {
              m.vz = rand(130, 175);
              m.z = 2;
              m.jumpCd = rand(1.4, 2.3);
              Audio.squeak();
              this._spawnDust(m.x, m.y, 3);
            }
          }

          if (m.pauseTimer > 0) {
            m.pauseTimer -= dt;
            if (m.pauseTimer <= 0 || (nearestCat && nearestDist < 34)) {
              m.pauseTimer = 0;
              const ang = rand(0, Math.PI * 2);
              const spd = rand(88, 122);
              m.vx = Math.cos(ang) * spd;
              m.vy = Math.sin(ang) * spd;
              m.turnTimer = rand(0.35, 0.9);
            }
          } else {
            m.turnTimer -= dt;
            if (m.turnTimer <= 0) {
              if (Math.random() < 0.08 && (!nearestCat || nearestDist > 42)) {
                m.pauseTimer = rand(0.18, 0.36);
                Audio.squeak();
              } else {
                const curAng = Math.atan2(m.vy, m.vx);
                const newAng = curAng + rand(-2.4, 2.4);
                const spd = Math.random() < 0.45 ? rand(105, 138) : rand(80, 108);
                m.vx = Math.cos(newAng) * spd;
                m.vy = Math.sin(newAng) * spd;
                m.turnTimer = rand(0.28, 0.85);
                // 奔跑中偶尔自带超强弹跳四处蹦跶！
                if ((m.z || 0) === 0 && (m.jumpCd || 0) <= 0 && Math.random() < 0.34) {
                  m.vz = rand(115, 165);
                  m.z = 2;
                  m.jumpCd = rand(1.6, 2.8);
                }
              }
            }
            const wobble = Math.sin(performance.now() * 0.018) * 18;
            const prevMx = m.x;
            const prevMy = m.y;
            m.x += m.vx * dt;
            m.y += (m.vy + wobble * 0.28) * dt;

            // 3) 遇家具：高弹跳直接飞越，或在家具底/墙角极速钻洞穿梭！
            const allFurn = this.getAllFurnitureItems();
            const mouseObs = [];
            for (const f of allFurn) {
              if (f.kind === 'fishTank') mouseObs.push({ kind: f.kind, x: f.x, y: f.y, minX: f.x - 1, maxX: f.x + 20, minY: f.y + 14, maxY: f.y + 26 });
              else if (f.kind === 'cardboardBox') mouseObs.push({ kind: f.kind, x: f.x, y: f.y, minX: f.x - 2, maxX: f.x + 28, minY: f.y + 4, maxY: f.y + 20, burrow: true });
              else if (f.kind === 'table' || f.kind === 'catTent') mouseObs.push({ kind: f.kind, x: f.x, y: f.y, minX: f.x - 2, maxX: f.x + f.w + 2, minY: f.y + 4, maxY: f.y + f.h, burrow: true });
              else if (f.kind === 'heater') mouseObs.push({ kind: f.kind, x: f.x, y: f.y, minX: f.x - 1, maxX: f.x + 17, minY: f.y + 4, maxY: f.y + 16 });
              else if (f.kind === 'foodBowl' || f.kind === 'waterBowl') mouseObs.push({ kind: f.kind, x: f.x, y: f.y, minX: f.x - 1, maxX: f.x + 17, minY: f.y, maxY: f.y + 10 });
              else if (f.kind === 'litterBox' || f.kind === 'smartLitter') mouseObs.push({ kind: f.kind, x: f.x, y: f.y, minX: f.x - 1, maxX: f.x + f.w + 1, minY: f.y, maxY: f.y + f.h });
            }
            // 在空中 (z > 10) 直接飞过家具！在地面遇障碍则优先起跳或钻洞！
            if ((m.z || 0) <= 10) {
              for (const o of mouseObs) {
                if (m.x >= o.minX && m.x <= o.maxX && m.y >= o.minY && m.y <= o.maxY) {
                  if (o.burrow && (m.hideCd || 0) <= 0 && Math.random() < 0.55) {
                    // 钻入桌底/箱底/帐篷暗洞，从屋里另一侧钻出！
                    m.burrowTimer = rand(1.1, 2.0);
                    m.burrowExitX = rand(C.FLOOR_BOUNDS.minX + 10, worldMaxX - 10);
                    m.burrowExitY = rand(C.FLOOR_BOUNDS.minY + 6, C.FLOOR_BOUNDS.maxY - 10);
                    m.hideCd = 3.5;
                    Audio.squeak();
                    this._spawnDust(m.x, m.y, 4);
                    this.spawnFloatingText(m.x, m.y - 10, '🕳️ 老鼠钻洞逃跑!', '#72efdd');
                    break;
                  } else if ((m.jumpCd || 0) <= 0 && Math.random() < 0.68) {
                    // 直接弹跳飞越家具！
                    m.vz = rand(125, 168);
                    m.z = 11;
                    m.jumpCd = 1.4;
                    this._spawnDust(m.x, m.y, 2);
                    break;
                  } else {
                    m.x = prevMx;
                    m.y = prevMy;
                    const cx = (o.minX + o.maxX) * 0.5;
                    const cy = (o.minY + o.maxY) * 0.5;
                    if (Math.abs(prevMx - cx) > Math.abs(prevMy - cy)) m.vx = -m.vx;
                    else m.vy = -m.vy;
                    m.turnTimer = rand(0.22, 0.55);
                    break;
                  }
                }
              }
            }

            // 4) 窜到沙发底、大床底或墙根鼠洞时，极高概率钻洞穿梭或躲进家具缝隙！
            if ((m.burrowTimer || 0) <= 0 && (m.z || 0) <= 6 && (m.hideCd || 0) <= 0 && m.y <= C.FLOOR_BOUNDS.minY + 8) {
              const L = this.furnitureLayout || this._makeDefaultLayout();
              const sf = L.sofa || { x: 8, y: 84 };
              const bd = L.cozyBed || { x: 58, y: 86 };
              const underBed = this.furniture.cozyBed && m.x >= bd.x && m.x <= bd.x + 36;
              const underSofa = m.x >= sf.x + 2 && m.x <= sf.x + 44;
              if ((underBed || underSofa) && Math.random() < 0.58) {
                if (Math.random() < 0.55) {
                  // 高能钻洞闪现到房间另一头！
                  m.burrowTimer = rand(1.1, 2.1);
                  m.burrowExitX = rand(C.FLOOR_BOUNDS.minX + 10, worldMaxX - 10);
                  m.burrowExitY = rand(C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 12);
                  m.hideCd = 3.2;
                  Audio.squeak();
                  this._spawnDust(m.x, m.y, 5);
                  this.spawnFloatingText(m.x, 102, `🕳️ 钻进${underBed ? '床底' : '沙发底'}暗洞!`, '#72efdd');
                } else {
                  m.stuckUnder = underBed ? 'bed' : 'sofa';
                  m.stuckTimer = 6.0;
                  m.x = underBed ? bd.x + 16 : sf.x + 22;
                  m.y = underBed ? 113 : 112;
                  Audio.squeak();
                  this.spawnFloatingText(m.x, 102, `🐭 钻进${underBed ? '床底' : '沙发底'}啦!点它掏出`, '#ff5e7e');
                }
              } else if (Math.random() < 0.34) {
                // 墙根踢脚线鼠洞穿梭！
                m.burrowTimer = rand(1.0, 1.9);
                m.burrowExitX = rand(C.FLOOR_BOUNDS.minX + 10, worldMaxX - 10);
                m.burrowExitY = C.FLOOR_BOUNDS.minY + rand(4, 24);
                m.hideCd = 3.5;
                Audio.squeak();
                this._spawnDust(m.x, m.y, 4);
                this.spawnFloatingText(m.x, 104, '🕳️ 钻进墙角鼠洞!', '#ffe6a7');
              }
            }

            // 5) 全屋边界高速反弹（支持扩建后的双厅/三厅全屋乱窜！）
            if (m.x < C.FLOOR_BOUNDS.minX + 2 || m.x > worldMaxX - 2) {
              m.vx = -m.vx + rand(-24, 24);
              m.vy += rand(-28, 28);
              m.x = clamp(m.x, C.FLOOR_BOUNDS.minX + 2, worldMaxX - 2);
              m.turnTimer = rand(0.25, 0.7);
            }
            if (m.y < C.FLOOR_BOUNDS.minY + 2 || m.y > C.FLOOR_BOUNDS.maxY - 4) {
              m.vy = -m.vy + rand(-24, 24);
              m.vx += rand(-28, 28);
              m.y = clamp(m.y, C.FLOOR_BOUNDS.minY + 2, C.FLOOR_BOUNDS.maxY - 4);
              m.turnTimer = rand(0.25, 0.7);
            }
          }
          m.squeakCd -= dt;
          if (m.squeakCd <= 0) {
            m.squeakCd = rand(2.6, 5.2);
            Audio.squeak();
          }
        }
      }

      // 隐藏彩蛋：未来蓝胖子(机器猫)每隔一段从四次元口袋掏猫币送你！
      const dora = this.cats.find((c) => c.breedMeta && c.breedMeta.specialDora && !c.sick);
      if (dora) {
        this.doraGiftTimer -= dt;
        if (this.doraGiftTimer <= 0) {
          this.doraGiftTimer = rand(38, 58);
          this.coins += 8;
          Audio.coin();
          this._spawnSparkles(dora.x + 6, dora.y - dora.z - 4, 6);
          this.spawnFloatingText(dora.x + 6, dora.y - dora.z - 12, '🔔 叮当掏口袋 +8💰', '#4cc9f0');
          this._notifyUI();
        }
      }

      // 隐藏彩蛋：国宝大熊猫(滚滚)偶尔卖萌吸引围观打赏 +10💰！
      const panda = this.cats.find((c) => c.breedMeta && c.breedMeta.specialPanda && !c.sick && c.state !== 'at_vet');
      if (panda) {
        this.pandaGiftTimer -= dt;
        if (this.pandaGiftTimer <= 0) {
          this.pandaGiftTimer = rand(44, 66);
          this.coins += 10;
          Audio.coin();
          this._spawnSparkles(panda.x + 6, panda.y - panda.z - 4, 6);
          this.spawnFloatingText(panda.x + 6, panda.y - panda.z - 12, '🐼 滚滚卖萌打赏 +10💰', '#72efdd');
          this._notifyUI();
        }
      }

      // 隐藏彩蛋：凯蒂猫定时触发温柔治愈光环 + 送粉红蝴蝶结小礼 +8💰！
      const kitty = this.cats.find((c) => c.breedMeta && c.breedMeta.specialKitty && !c.sick && c.state !== 'at_vet');
      if (kitty) {
        this.kittyGiftTimer -= dt;
        if (this.kittyGiftTimer <= 0) {
          this.kittyGiftTimer = rand(42, 62);
          this.coins += 8;
          for (const c of this.cats) c.mood = clamp(c.mood + 8, 0, 100);
          Audio.coin();
          this._spawnHearts(kitty.x + 6, kitty.y - kitty.z - 5, 4);
          this.spawnFloatingText(kitty.x + 6, kitty.y - kitty.z - 12, '🎀 凯蒂治愈小礼 +8💰', '#ff8fab');
          this._notifyUI();
        }
      }

      // 隐藏彩蛋：罗小黑的小黑咻定时自动帮主人清理地板浮毛 +6💰！
      const xiaohei = this.cats.find((c) => c.breedMeta && c.breedMeta.specialXiaohei && !c.sick && c.state !== 'at_vet');
      if (xiaohei) {
        this.xiaoheiCleanTimer -= dt;
        if (this.xiaoheiCleanTimer <= 0) {
          this.xiaoheiCleanTimer = rand(30, 46);
          if (this.furballs.length > 0) {
            const swept = this.furballs.shift();
            this.coins += 6;
            Audio.brush();
            this._spawnSparkles(swept.x + 2, swept.y, 6);
            this.spawnFloatingText(xiaohei.x + 6, xiaohei.y - xiaohei.z - 12, '🌑 小黑咻自动清毛 +6💰', '#70e000');
          } else {
            this.coins += 5;
            Audio.coin();
            this._spawnSparkles(xiaohei.x + 6, xiaohei.y - xiaohei.z - 4, 4);
            this.spawnFloatingText(xiaohei.x + 6, xiaohei.y - xiaohei.z - 12, '🌑 小黑咻巡逻 +5💰', '#70e000');
          }
          this._notifyUI();
        }
      }

      // 隐藏彩蛋：招财猫定时举右爪疯狂招财，降下金色猫币雨 +12💰！
      const maneki = this.cats.find((c) => c.breedMeta && c.breedMeta.specialManeki && !c.sick && c.state !== 'at_vet');
      if (maneki) {
        this.manekiTimer -= dt;
        if (this.manekiTimer <= 0) {
          this.manekiTimer = rand(38, 56);
          if (maneki.state !== 'jump' && maneki.state !== 'eat' && maneki.state !== 'drink') {
            maneki.state = 'maneki_beckon';
            maneki.stateTimer = 5.2;
          }
          this.coins += 12;
          Audio.coin();
          this._spawnSparkles(maneki.x + 6, maneki.y - maneki.z - 6, 8);
          this.spawnFloatingText(maneki.x + 6, maneki.y - maneki.z - 12, '🌸 招财猫币雨 +12💰', '#ffd166');
          this._notifyUI();
        }
      }

      // 隐藏彩蛋：森林龙猫定时送橡果幸运币 +10💰，雨天撑伞安抚全屋！
      const totoro = this.cats.find((c) => c.breedMeta && c.breedMeta.specialTotoro && !c.sick && c.state !== 'at_vet');
      if (totoro) {
        this.totoroGiftTimer -= dt;
        if (this.totoroGiftTimer <= 0) {
          this.totoroGiftTimer = rand(46, 68);
          this.coins += 10;
          for (const c of this.cats) c.mood = clamp(c.mood + 6, 0, 100);
          Audio.coin();
          this._spawnSparkles(totoro.x + 6, totoro.y - totoro.z - 6, 6);
          this.spawnFloatingText(totoro.x + 6, totoro.y - totoro.z - 12, '🍃 龙猫橡果幸运币 +10💰', '#52b788');
          this._notifyUI();
        }
      }

      // 低温提醒与着凉检测（小奶猫 <19°C 更娇弱易生病；疫苗与体检护盾可大幅防护！）
      this.coldCheckTimer -= dt;
      if (this.coldCheckTimer <= 0) {
        this.coldCheckTimer = 32;
        const coldCats = this.cats.filter((c) => !c.sick && c.state !== 'stress' && c.state !== 'at_vet' && this.isColdForCat(c));
        if (coldCats.length > 0 && !this.heaterOn) {
          const victim = pick(coldCats);
          const baseColdProb = victim.isBaby ? 0.34 : (this.getIndoorTemp() < 13 ? 0.25 : 0);
          const finalColdProb = clamp(baseColdProb * this.getCatIllnessRiskMult(victim, 'cold'), 0, 0.72);
          if (finalColdProb > 0 && Math.random() < finalColdProb) {
            this._releaseCareLink(victim);
            victim.sick = 'cold';
            victim.state = 'sick';
            victim.stateTimer = 999;
            Audio.sneeze();
            this._setBubble(victim, 'sick', 6);
            this.spawnFloatingText(victim.x + 6, victim.y - victim.z - 12, `🤧 ${victim.name}冻感冒了!`, '#a8dadc');
            this.toast(`🤧 室温偏低，${victim.isBaby ? '娇弱小奶猫 ' : ''}${victim.name} 着凉感冒了！去「🏥 医院」打疫苗/治疗或开暖炉吧！`);
            this._notifyUI();
          } else if (!this.furniture.heater) {
            this.toast(`🥶 室内仅 ${this.getIndoorTemp()}°C，${victim.name} 嫌地板冰凉！快去商店买「🔥 复古小太阳暖炉」吧~`);
          }
        }
      }

      // 🐛 定期寄生虫健康风险检测（未驱虫且屋内有虫/地板脏污时，小奶猫更易触发轻度寄生虫不适，在医院「🐛 驱虫」可彻底防住！）
      this.parasiteCheckTimer = (Number.isFinite(this.parasiteCheckTimer) ? this.parasiteCheckTimer : 65) - dt;
      if (this.parasiteCheckTimer <= 0) {
        this.parasiteCheckTimer = rand(60, 95);
        const dirtyEnv = (this.indoorCritters && this.indoorCritters.length > 0) || (this.floorStains && this.floorStains.length >= 2) || this.poops.length >= 3;
        if (dirtyEnv) {
          const candidates = this.cats.filter((c) => !c.sick && !this.isHiddenCat(c) && c.state !== 'at_vet' && c.state !== 'escaped' && c.state !== 'stress' && (c.dewormTimer || 0) <= 0);
          if (candidates.length > 0) {
            const target = candidates.find((c) => c.isBaby) || pick(candidates);
            const pChance = clamp(0.16 * this.getCatIllnessRiskMult(target, 'parasite'), 0.02, 0.45);
            if (Math.random() < pChance) {
              this._releaseCareLink(target);
              target.sick = 'parasite';
              target.state = 'sick';
              target.stateTimer = 999;
              Audio.sneeze();
              this._setBubble(target, 'sick', 6);
              this.spawnFloatingText(target.x + 6, target.y - target.z - 12, `🐛 ${target.name}肚子有虫不适!`, '#95d5b2');
              this.toast(`🐛 ${target.name} 还没定期驱虫，肚子有点寄生虫不适！去「🏥 医院 → 🐛 驱虫」治好并获得 20 分钟防护吧！`);
              this._notifyUI();
            }
          }
        }
      }

      // 🤱 猫妈妈主动育幼总控：定期叼后颈搬运小奶猫 / 教用猫砂盆 / 教伏击捕猎！
      this.momCareTimer = (Number.isFinite(this.momCareTimer) ? this.momCareTimer : 10) - dt;
      if (this.momCareTimer <= 0) {
        this.momCareTimer = rand(11, 18);
        const babies = this.cats.filter((c) => c.isBaby && !c.sick && c.state !== 'at_vet' && c.state !== 'escaped' && !c.carriedByMomId && !c.carePartnerId);
        if (babies.length > 0) {
          const baby = pick(babies);
          const mom = this._getAvailableMom(baby);
          if (mom && !mom.sick && !mom.carryingKittenId && !mom.carePartnerId && (mom.state === 'sit' || mom.state === 'wander' || mom.state === 'loaf' || mom.state === 'groom')) {
            const dMom = dist(mom.x, mom.y, baby.x, baby.y);
            const roll = Math.random();
            if (!baby.litterTrained && roll < 0.36) {
              this._startTeachLitter(mom, baby);
            } else if ((baby.huntSkill || 0) < 100 && roll < 0.66) {
              this._startTeachHunt(mom, baby);
            } else if (dMom > 24 || roll < 0.88) {
              this._startCarryKitten(mom, baby);
            }
          }
        }
      }

      // 💕 自然孕育巡检：高好感适龄未绝育公母普通猫在一起时有小概率自然怀上宝宝
      this.breedCheckTimer = (Number.isFinite(this.breedCheckTimer) ? this.breedCheckTimer : 25) - dt;
      if (this.breedCheckTimer <= 0) {
        this.breedCheckTimer = rand(28, 45);
        if (this.cats.length < this.getMaxCats()) {
          const eligFemales = this.cats.filter((c) => c.gender === 'female' && this.getBreedEligibility(c, false).ok);
          const eligMales = this.cats.filter((c) => c.gender === 'male' && this.getBreedEligibility(c, false).ok);
          if (eligFemales.length > 0 && eligMales.length > 0) {
            const fem = pick(eligFemales);
            const nearMale = eligMales.find((m) => dist(m.x, m.y, fem.x, fem.y) < 38);
            if (nearMale) {
              this._tryNaturalBreeding(fem, nearMale, 0.22);
            }
          }
        }
      }

      // 同步现实世界时间（每 5 秒检查一次本机时钟，自然随真实白天/黄昏/夜晚过渡）
      if (this.timeMode === 'realtime') {
        this.dayTimer += dt;
        if (this.dayTimer >= 5) {
          this.dayTimer = 0;
          const realTod = this.getRealTimeOfDay();
          if (realTod !== this.timeOfDay) {
            this.timeOfDay = realTod;
            this._notifyUI();
          }
        }
      }

      // 更新窗外飞鸟奇遇（拉合窗帘时完全挡住窗外事件，不会触发窗外飞鸟！）
      if (this.curtainClosed) {
        this.windowBird = null;
      } else if (this.windowBird) {
        this.windowBird.x += this.windowBird.dir * 12 * dt;
        this.windowBird.life -= dt;
        if (this.windowBird.life <= 0 || this.windowBird.x < 48 || this.windowBird.x > 96) {
          this.windowBird = null;
        }
      } else if (this.timeOfDay === 'day' || this.timeOfDay === 'sunset') {
        this.birdCooldown -= dt;
        if (this.birdCooldown <= 0) {
          this.spawnWindowBird();
        }
      }

      // 🌬️ V0.7.0 屋内新风度 + 开窗飞鸟/飞虫飞入 + 久关窗家具底滋生虫子系统 + 🌧️ V0.8.7 雨天不关窗雨水打入与淋湿感冒
      this._updateFreshAirAndCritters(dt);
      this._updateIndoorRain(dt);

      // ✂️ 修剪指甲护家具保护倒计时
      if (this.clawTrimTimer > 0) {
        this.clawTrimTimer = Math.max(0, this.clawTrimTimer - dt);
      }

      // 🤲 V0.9.1 每只猫独立指甲生长、脏污积累、淋湿干燥与需求气泡驱动
      this._updateCatCareStates(dt);

      // 🤖 智能自动喂食器（400g 超大粮仓）：有普通猫粮碗且碗快空时，消耗自身粮仓自动给猫粮碗补满！用光则提醒补粮！
      if (this.getFurnitureCount('autoFeeder') > 0) {
        if (this.autoFeederCd > 0) this.autoFeederCd = Math.max(0, this.autoFeederCd - dt);
        if (this.getFurnitureCount('foodBowl') > 0 && this.food < 20 && (this.autoFeederFood || 0) > 0 && this.autoFeederCd <= 0) {
          const need = C.FOOD_MAX - this.food;
          const give = Math.min(this.autoFeederFood, need);
          this.autoFeederFood = Math.max(0, this.autoFeederFood - give);
          this.food = Math.min(C.FOOD_MAX, this.food + give);
          this.autoFeederCd = 10;
          Audio.kibble();
          const afItem = this.getAllFurnitureItems().find((f) => f.kind === 'autoFeeder');
          const af = afItem || (this.furnitureLayout && this.furnitureLayout.autoFeeder) || { x: 92, y: 118 };
          this._spawnSparkles(af.x + 7, af.y + 8, 8);
          this.spawnFloatingText(af.x + 7, af.y - 4, `🤖 自动出粮 (仓余 ${Math.round(this.autoFeederFood)}g)`, '#72efdd');
          this._notifyUI();
        }
        if ((this.autoFeederFood || 0) <= 0 && !this.autoFeederEmptyNotified) {
          this.autoFeederEmptyNotified = true;
          this.toast('🤖 自动喂食器 400g 粮仓空啦！点击喂食器或在「🥣 喂食」里加满吧~');
          this._notifyUI();
        }
      }

      // 🛸 V0.7.0 智能猫砂机：定时自动清理盆内便便并给主人送小额猫币（仅消耗智能猫砂机自身砂量！）
      if (this.getFurnitureCount('smartLitter') > 0 && this.poops.length > 0 && this.hasAnyLitterBoxWithSand()) {
        this.smartLitterTimer -= dt;
        if (this.smartLitterTimer <= 0) {
          this.smartLitterTimer = 16;
          const p = this.poops.shift();
          const slItem = this.getAllFurnitureItems().find((f) => f.kind === 'smartLitter');
          const slUid = slItem ? slItem.id : 'smartLitter';
          this.consumeBoxLitter(slUid, C.LITTER_SCOOP_COST || 8);
          this.coins += 4;
          Audio.scoop();
          if (p) this._spawnSparkles(p.x + 2, p.y, 6);
          const sl = slItem || (this.furnitureLayout && this.furnitureLayout.smartLitter) || { x: 80, y: 174 };
          this.spawnFloatingText(sl.x + 10, sl.y - 6, '🛸 智能猫砂机自清洁 +4💰', '#72efdd');
          this._notifyUI();
        }
      }

      // 📺 复古电视自动切换频道（小鸟频道 / 猫鼠频道）
      if (this.furniture.retroTv) {
        this.tvTimer -= dt;
        if (this.tvTimer <= 0) {
          this.tvTimer = 14;
          this.tvChannel = (this.tvChannel + 1) % 2;
        }
      }

      // 定时掉落轻柔像素浮毛团（长期关窗新风低时，空气里猫毛增多、掉毛略加快！）
      const airShedMult = (this.freshAir <= 35) ? 1.45 : 1.0;
      this.shedTimer -= dt * airShedMult;
      if (this.shedTimer <= 0) {
        this.shedTimer = rand(85, 135);
        if (this.cats.length > 0 && this.furballs.length < C.MAX_FURBALLS) {
          this.spawnFurball();
        }
      }

      // 🐾 定时出现轻微地板脏污 / 家具底积灰（可用 🧼 洗脱一体机 或 🤖 扫地机器人清理！）
      this.stainTimer = (Number.isFinite(this.stainTimer) ? this.stainTimer : 70) - dt;
      if (this.stainTimer <= 0) {
        this.stainTimer = rand(65, 110);
        if (this.cats.length > 0 && (this.floorStains ? this.floorStains.length : 0) < (C.MAX_FLOOR_STAINS || 5)) {
          this.spawnFloorStain();
        }
      }

      // 🤖 智能扫地机器人自主巡航清污 + 🧲 限时自动滚毛吸尘球 + 🎡 仓鼠式静音猫跑轮物理惯性系统！
      this._updateRobotVac(dt);
      this._updateFurRoller(dt);
      this._updateWheelPhysics(dt);

      // 更新每只猫
      for (const cat of this.cats) {
        this._updateCat(cat, dt);
      }

      // 室内温度平滑温控（逐步逼近舒适目标温度：暖炉上限 23°C、空调制冷/制热恒温 24°C，绝不会无上限狂飙！）
      const targetTemp = this.getTargetIndoorTemp();
      if (!Number.isFinite(this.indoorTemp)) this.indoorTemp = targetTemp;
      const diffT = targetTemp - this.indoorTemp;
      if (Math.abs(diffT) > 0.05) {
        const stepT = Math.sign(diffT) * Math.min(Math.abs(diffT), 1.6 * dt);
        this.indoorTemp += stepT;
      } else {
        this.indoorTemp = targetTemp;
      }

      // 1) 兜底防穿模（平时靠 _steerOrVaultFurniture 主动绕开或跨跳，仅当新买家具正好刷在猫脚下时温和滑出最近边缘）
      for (const c of this.cats) {
        if (c.z >= 1 || c.state === 'carried_by_mom' || c.state === 'ride_vac' || c.state === 'run_wheel' || c.state === 'jump' || c.state === 'jump_slip' || c.state === 'jump_fall' || c.state === 'at_vet' || c.state === 'hide_box' || c.state === 'hide_under' || c.state === 'peek_behind' || c.state === 'stress') continue;
        const obsList = this._getFloorObstacles(c);
        for (const o of obsList) {
          if (c.x >= o.minX && c.x <= o.maxX && c.y >= o.minY && c.y <= o.maxY) {
            const dL = c.x - o.minX;
            const dR = o.maxX - c.x;
            const dT = c.y - o.minY;
            const dB = o.maxY - c.y;
            const m = Math.min(dL, dR, dT, dB);
            const push = 30 * dt;
            if (m === dR) c.x = Math.min(C.FLOOR_BOUNDS.maxX, c.x + push);
            else if (m === dL) c.x = Math.max(C.FLOOR_BOUNDS.minX, c.x - push);
            else if (m === dT) c.y = Math.max(C.FLOOR_BOUNDS.minY, c.y - push);
            else c.y = Math.min(C.FLOOR_BOUNDS.maxY, c.y + push);
          }
        }
      }

      // 2) 智能碰撞：吃饭/喝水/上厕所免触发碰撞（除非对方是有意敌对争老大的猫！）；追逐战双猫彼此可贴身抓，但与路人猫严格保持错开绕行！
      const noCollideStates = new Set([
        'cuddle', 'mutual_groom', 'sniff_greet', 'fight', 'standoff', 'grapple', 'chew_pause',
        'at_vet', 'hide_box', 'hide_under', 'peek_behind', 'stress', 'jump', 'jump_slip', 'jump_fall', 'ride_vac', 'run_wheel',
        'carried_by_mom', 'carry_kitten', 'nurse', 'nursing_mom', 'teach_litter', 'learn_litter', 'teach_hunt', 'learn_hunt',
      ]);
      const protectedRoutine = new Set(['eat', 'drink', 'poop', 'bury']);
      for (let i = 0; i < this.cats.length; i++) {
        const a = this.cats[i];
        if (a.z >= 1 || noCollideStates.has(a.state)) continue;
        for (let j = i + 1; j < this.cats.length; j++) {
          const b = this.cats[j];
          if (b.z >= 1 || noCollideStates.has(b.state)) continue;
          // 正在互相追逐的两只搭档允许正面贴身碰触判定追逐成功
          if (a.playPartnerId === b.id || b.playPartnerId === a.id) continue;
          const areRivals = this.isStubborn(a) && this.isStubborn(b) && a.submittedToId !== b.id && b.submittedToId !== a.id && !(a.breedMeta && a.breedMeta.specialDora) && !(b.breedMeta && b.breedMeta.specialDora);
          // 吃饭/喝水/上厕所期间不触发普通碰撞（只有敌对争老大关系才会硬挤！）
          if ((protectedRoutine.has(a.state) || protectedRoutine.has(b.state)) && !areRivals) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minX = 9;
          const minY = 7;
          const ex = dx / minX;
          const ey = dy / minY;
          const ellDist = Math.sqrt(ex * ex + ey * ey);
          if (ellDist < 1) {
            const nx = ellDist > 0.05 ? ex / ellDist : (i % 2 === 0 ? 1 : -1);
            const ny = ellDist > 0.05 ? ey / ellDist : 0.4;
            const nudgeX = Math.min(10 * dt, (1 - ellDist) * 3.0);
            const nudgeY = Math.min(8 * dt, (1 - ellDist) * 2.5);
            const isFreeA = a.state === 'wander' || a.state === 'play_run' || a.state === 'play_chase';
            const isFreeB = b.state === 'wander' || b.state === 'play_run' || b.state === 'play_chase';
            const lockA = !isFreeA;
            const lockB = !isFreeB;
            const wA = lockA && !lockB ? 0 : (!lockA && lockB ? 1 : 0.5);
            const wB = 1 - wA;
            a.x = clamp(a.x - nx * nudgeX * wA * 2, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
            a.y = clamp(a.y - ny * nudgeY * wA * 2, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
            b.x = clamp(b.x + nx * nudgeX * wB * 2, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX);
            b.y = clamp(b.y + ny * nudgeY * wB * 2, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY);
          }
        }
      }

      // 更新多阶段真实打架争老大状态机（弓背叫老吴 → 认怂/烟雾团真打 → 嚼口香糖回血 → 循环决老大）
      if (this.activeFight) {
        const f = this.activeFight;
        f.timer -= dt;

        if (f.phase === 'standoff') {
          f.yowlTimer -= dt;
          if (f.yowlTimer <= 0) {
            f.yowlTimer = 1.45;
            const speaker = f.yowlTurn % 2 === 0 ? f.catA : f.catB;
            f.yowlTurn += 1;
            Audio.laowu(speaker.pitch);
            this.spawnFloatingText(speaker.x + 5, speaker.y - 12, '老吴——!', '#ffb703');
          }
          if (f.timer <= 0) {
            const aGentle = !this.isStubborn(f.catA) || f.catA.submittedToId === f.catB.id;
            const bGentle = !this.isStubborn(f.catB) || f.catB.submittedToId === f.catA.id;
            if (f.round === 1 && (aGentle !== bGentle) && Math.random() < 0.42) {
              const loser = aGentle ? f.catA : f.catB;
              const winner = aGentle ? f.catB : f.catA;
              this._resolveFightOutcome(winner, loser, true);
            } else {
              // 🥊 V0.7.0 先进入真实猫科「锁喉抱摔 + 后腿狂蹬」贴身肉搏阶段，再卷起烟雾团大乱斗！
              f.phase = 'grapple';
              f.timer = 2.2;
              f.grappleFxCd = 0.2;
              f.catA.x = f.x - 6; f.catA.state = 'grapple'; f.catA.dir = 1;
              f.catB.x = f.x + 2; f.catB.state = 'grapple'; f.catB.dir = -1;
              if (Audio.grapple) Audio.grapple();
              else Audio.hiss();
              this.spawnFloatingText(f.x + 3, f.y - 14, '🥊 躺倒抱摔后腿狂蹬!', '#ff5e7e');
              this._notifyUI();
            }
          }
        } else if (f.phase === 'grapple') {
          f.grappleFxCd = (f.grappleFxCd || 0.3) - dt;
          if (f.grappleFxCd <= 0) {
            f.grappleFxCd = 0.52;
            if (Audio.grapple) Audio.grapple();
            this._spawnDust(f.x + rand(-4, 8), f.y + 4, 2);
          }
          if (f.timer <= 0) {
            f.phase = 'brawl';
            f.timer = 2.4;
            f.catA.x = f.x - 4; f.catA.state = 'fight';
            f.catB.x = f.x + 4; f.catB.state = 'fight';
            this.shakeTime = 0.25;
            this.shakeMag = 2.0;
            Audio.hiss();
            this._notifyUI();
          }
        } else if (f.phase === 'brawl') {
          if (Math.random() < 0.35) {
            this.particles.push({
              type: 'star',
              x: f.x + rand(-8, 12),
              y: f.y + rand(-10, 4),
              vx: rand(-22, 22),
              vy: rand(-26, -8),
              life: 0.45,
            });
          }
          if (f.timer <= 0) {
            const dmgA = rand(30, 54) * (f.catA.gender === 'male' ? 0.9 : 1.05);
            const dmgB = rand(30, 54) * (f.catB.gender === 'male' ? 0.9 : 1.05);
            f.hpA = Math.max(0, f.hpA - dmgA);
            f.hpB = Math.max(0, f.hpB - dmgB);

            if (f.hpA <= 0 || f.hpB <= 0 || f.round >= 3) {
              const winner = f.hpA >= f.hpB ? f.catA : f.catB;
              const loser = winner === f.catA ? f.catB : f.catA;
              this._resolveFightOutcome(winner, loser, false);
            } else {
              f.phase = 'chew_pause';
              f.timer = 2.8;
              f.catA.x = f.x - 11; f.catA.state = 'chew_pause'; f.catA.dir = 1;
              f.catB.x = f.x + 8;  f.catB.state = 'chew_pause'; f.catB.dir = -1;
              f.hpA = Math.min(100, f.hpA + 14);
              f.hpB = Math.min(100, f.hpB + 14);
              Audio.chew();
              this.spawnFloatingText(f.x + 3, f.y - 14, '🍬 停手嚼口香糖回血!', '#72efdd');
              this._notifyUI();
            }
          }
        } else if (f.phase === 'chew_pause') {
          if (Math.random() < 0.08) {
            this.particles.push({
              type: 'sparkle',
              x: (Math.random() < 0.5 ? f.catA.x : f.catB.x) + 5,
              y: f.y - 4,
              vx: rand(-4, 4),
              vy: -12,
              life: 0.45,
              color: '#52b788',
            });
          }
          if (f.timer <= 0) {
            f.round += 1;
            f.phase = 'standoff';
            f.timer = 2.6;
            f.yowlTimer = 0.1;
            f.catA.state = 'standoff';
            f.catB.state = 'standoff';
            this._notifyUI();
          }
        }
      } else if (!(this.buffs && (this.buffs.pheromone || 0) > 0)) {
        this.fightCooldown -= dt;
        if (this.fightCooldown <= 0 && this.cats.length >= 2) {
          const floorCats = this.cats.filter(
            (c) =>
              c.z < 2 &&
              !c.isBaby &&
              !c.pregnant &&
              !c.carryingKittenId &&
              !c.carriedByMomId &&
              !c.carePartnerId &&
              !(c.breedMeta && (c.breedMeta.specialDora || c.breedMeta.specialPanda || c.breedMeta.specialKitty || c.breedMeta.specialManeki || c.breedMeta.specialTotoro)) &&
              (c.state === 'wander' || c.state === 'sit' || c.state === 'zoomies')
          );
          if (floorCats.length >= 2) {
            for (let i = 0; i < floorCats.length; i++) {
              for (let j = i + 1; j < floorCats.length; j++) {
                const a = floorCats[i], b = floorCats[j];
                if (dist(a.x, a.y, b.x, b.y) < 20) {
                  const peacefulSub =
                    (a.submittedToId === b.id && !this.isStubborn(a)) ||
                    (b.submittedToId === a.id && !this.isStubborn(b));
                  const hasPeacemaker = this.cats.some((c) => c.mbti === 'ENFJ');
                  const maleBoost = (a.gender === 'male' || b.gender === 'male') ? 1.15 : 0.85;
                  const neuterCalm = (a.neutered ? 0.6 : 1.0) * (b.neutered ? 0.6 : 1.0);
                  const mbtiFight = ((a.mbtiMod.fightMult + b.mbtiMod.fightMult) / 2) * (hasPeacemaker ? 0.55 : 1.0);
                  const chance = 0.13 * maleBoost * neuterCalm * (peacefulSub ? 0.2 : 1.0) * ((a.statsMod.fightChance + b.statsMod.fightChance) / 2) * mbtiFight;
                  if (Math.random() < chance) {
                    this._startFight(a, b);
                  } else {
                    this.fightCooldown = 35;
                  }
                  break;
                }
              }
              if (this.activeFight) break;
            }
          }
        }
      }

      // 便便偶尔飘出像素臭气粒子（静音除臭胶囊生效期内零臭气！）
      if (!(this.buffs && (this.buffs.odorShield || 0) > 0) && this.poops.length > 0 && Math.random() < 0.08 * this.poops.length) {
        const p = pick(this.poops);
        this.particles.push({
          type: 'stink',
          x: p.x + rand(0, 4),
          y: p.y - 2,
          vx: rand(-3, 3),
          vy: -10,
          life: 0.75,
        });
      }

      // 更新粒子
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.x += (pt.vx || 0) * dt;
        pt.y += (pt.vy || 0) * dt;
        if (pt.type === 'kibble') pt.vy += 60 * dt;
      }

      // 更新漂浮文字
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life -= dt;
        ft.y -= 14 * dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }

      // 定时自动存档（每 6 秒）
      this.saveTimer += dt;
      if (this.saveTimer >= 6) {
        this.saveTimer = 0;
        this.save();
        this._notifyUI();
      }
    }

    /** 🌧️ V0.8.7 下雨/暴雨不关窗系统：雨水斜打进屋形成地面积水，猫会舔水但淋雨太久会着凉感冒！ */
    _updateIndoorRain(dt) {
      if (!Array.isArray(this.rainPuddles)) this.rainPuddles = [];
      const isRaining = this.weatherCondition === 'rain' || this.weatherCondition === 'storm';
      const rainEntering = Boolean(isRaining && this.windowOpen);
      const wins = this.getWindowXs ? this.getWindowXs() : [50];

      if (rainEntering) {
        const rate = this.weatherCondition === 'storm' ? 1.65 : 1.0;
        this.rainPuddleCd = (Number.isFinite(this.rainPuddleCd) ? this.rainPuddleCd : 2.5) - dt * rate;
        const maxPuddles = Math.min(4, wins.length * 2);
        if (this.rainPuddleCd <= 0) {
          this.rainPuddleCd = rand(4.5, 7.5);
          if (this.rainPuddles.length < maxPuddles) {
            const wx = pick(wins);
            const px = clamp(wx + rand(6, 38), 16, this.getWorldWidth() - 16);
            const py = rand(113, 134);
            this.rainPuddles.push({
              id: `rp_${Date.now()}_${Math.floor(Math.random() * 999)}`,
              x: px,
              y: py,
              r: rand(4.2, 6.2),
              life: 48,
              maxLife: 48,
              winX: wx,
            });
            if (!this._rainWindowWarned) {
              this._rainWindowWarned = true;
              this.toast('🌧️ 外面在下雨还没关窗！雨水打进屋里形成积水啦，猫咪淋久了会着凉感冒哦~');
            }
          }
        }
        // 持续打雨维持并略微扩大积水
        for (const rp of this.rainPuddles) {
          rp.life = Math.min(50, (rp.life || 30) + dt * 1.2);
          rp.r = Math.min(7.2, (rp.r || 5) + dt * 0.08);
        }
        // 判定屋里在开窗雨淋区内的猫咪：累计淋湿时长，太久就会着凉感冒！
        for (const cat of this.cats) {
          if (cat.state === 'at_vet' || cat.state === 'escaped' || cat.state === 'hide_box' || cat.state === 'hide_under' || cat.state === 'carried_by_mom') continue;
          const onWinSill = Boolean(cat.spotId && String(cat.spotId).startsWith('windowSill'));
          const cx = cat.x + 6;
          const underOpenWin = wins.some((wx) => cx >= wx - 2 && cx <= wx + 48 && cat.y <= 140);
          if (onWinSill || underOpenWin) {
            const prevWet = cat.wetTimer || 0;
            cat.wetTimer = prevWet + dt * rate * (onWinSill ? 1.4 : 1.0);
            cat.wetness = clamp((Number.isFinite(cat.wetness) ? cat.wetness : 0) + dt * 10 * rate * (onWinSill ? 1.3 : 1.0), 0, 100);
            if (Math.random() < 0.14) {
              this.particles.push({
                type: 'sparkle',
                x: cat.x + rand(2, 10),
                y: cat.y - (cat.z || 0) + rand(-2, 4),
                vx: rand(-6, 6),
                vy: rand(-10, -3),
                life: 0.25,
                color: '#90e0ef',
              });
            }
            if (prevWet < 5 && cat.wetTimer >= 5) {
              this.spawnFloatingText(cat.x + 6, cat.y - (cat.z || 0) - 12, '🌧️ 淋湿毛毛啦! 快关窗~', '#90e0ef');
            }
            if (cat.wetTimer >= 12) {
              // 检查疫苗与体检护盾防护；未免疫或穿透则着凉感冒！
              if (!cat.sick) {
                let resist = 0;
                const doses = Number.isFinite(cat.vaccineDoses) ? cat.vaccineDoses : (cat.vaccinated ? 3 : 0);
                if (doses > 0) resist += Math.min(0.65, doses * 0.22);
                if ((cat.checkupBuff || 0) > 0) resist += 0.35;
                if (this.buffs && (this.buffs.warmShield || 0) > 0) resist += 0.45;
                if (Math.random() >= Math.min(0.85, resist)) {
                  cat.sick = 'cold';
                  cat.state = 'sick';
                  cat.stateTimer = 12;
                  cat.mood = clamp(cat.mood - 18, 0, 100);
                  cat.wetTimer = 0;
                  if (Audio.sneeze) Audio.sneeze();
                  else Audio.meow(cat.pitch, 'sad');
                  this.spawnFloatingText(cat.x + 6, cat.y - (cat.z || 0) - 14, `🤧 ${cat.name}淋雨太久感冒啦!`, '#ff5e7e');
                  this.toast(`🌧️ 下雨没关窗，${this.getDisplayName(cat)} 淋雨太久着凉感冒啦！快关窗并照顾它去医院/吃药~`);
                  this._notifyUI();
                } else {
                  cat.wetTimer = 4;
                  if (Audio.sneeze) Audio.sneeze();
                  this.spawnFloatingText(cat.x + 6, cat.y - (cat.z || 0) - 12, '🛡️ 淋湿打喷嚏! 幸好有防护~', '#72efdd');
                }
              } else {
                cat.wetTimer = 0;
              }
            }
          } else if ((cat.wetTimer || 0) > 0) {
            cat.wetTimer = Math.max(0, cat.wetTimer - dt * 0.55);
          }
        }
      } else {
        this._rainWindowWarned = false;
        // 关窗或雨停后，室内地面积水自然蒸发变干，猫咪身上的水汽也逐渐晾干！
        for (let i = this.rainPuddles.length - 1; i >= 0; i--) {
          this.rainPuddles[i].life -= dt * 1.4;
          if (this.rainPuddles[i].life <= 0) this.rainPuddles.splice(i, 1);
        }
        for (const cat of this.cats) {
          if ((cat.wetTimer || 0) > 0) cat.wetTimer = Math.max(0, cat.wetTimer - dt * 0.9);
        }
      }
    }

    /** 🌬️ 更新屋内新风度、开窗飞鸟/飞虫飞入、久关窗家具底生虫与虫鸟乱飞/飞出窗口行为 */
    _updateFreshAirAndCritters(dt) {
      const worldW = this.getWorldWidth();
      const prevAirInt = Math.round(this.freshAir || 0);
      if (this.buffs && (this.buffs.airFresh || 0) > 0) {
        this.freshAir = 100;
      } else if (this.windowOpen) {
        const sMeta = this.getScreenMeta();
        const slideOpenBonus = sMeta.slidable ? (1 - clamp(this.screenSlideRatio || 1.0, 0.2, 1.0)) * 0.45 : 0;
        const airMult = 1 + (sMeta.airBonus || 0) + slideOpenBonus;
        const gain = (this.curtainClosed ? 1.2 : 2.2) * airMult;
        this.freshAir = clamp((Number.isFinite(this.freshAir) ? this.freshAir : 92) + gain * dt, 0, 100);
      } else {
        // 关窗大约每游玩 0.5 分钟（30 秒）下降 1 点新风（猫多/地上猫毛和便便多时微幅加快！）
        const extraLoad = Math.min(0.012, (this.cats ? this.cats.length : 1) * 0.0005 + (this.furballs ? this.furballs.length : 0) * 0.001 + (this.poops ? this.poops.length : 0) * 0.0015);
        const drain = (1 / 30) + extraLoad;
        this.freshAir = clamp((Number.isFinite(this.freshAir) ? this.freshAir : 92) - drain * dt, 0, 100);
      }
      if (Math.abs(Math.round(this.freshAir) - prevAirInt) >= 1) {
        this._notifyUI();
      }

      const bugShieldActive = Boolean(this.buffs && (this.buffs.bugShield || 0) > 0);
      this.critterSpawnTimer = (Number.isFinite(this.critterSpawnTimer) ? this.critterSpawnTimer : 28) - dt;
      if (this.critterSpawnTimer <= 0) {
        if (this.windowOpen) {
          const bugBlock = this.getWindowBugBlockRate();
          this.critterSpawnTimer = this.curtainClosed ? rand(55, 95) : rand(30, 58);
          if (bugBlock > 0) {
            // 🛡️ 已安装完好纱窗：100% 挡住飞鸟；普通纱窗拦截 75% 飞虫（25% 漏网），高清隐形金刚网拦截 90% 飞虫（10% 漏网）！
            const baseTry = this.curtainClosed ? 0.35 : 0.62;
            const slipChance = baseTry * (1 - bugBlock);
            if (!bugShieldActive && (this.indoorCritters ? this.indoorCritters.length : 0) < 2 && Math.random() < slipChance) {
              this.spawnIndoorCritter('bug', 'window');
            }
          } else {
            if ((this.indoorCritters ? this.indoorCritters.length : 0) < 3 && Math.random() < (this.curtainClosed ? 0.35 : 0.62)) {
              const isDay = this.timeOfDay === 'day' || this.timeOfDay === 'sunset';
              const kind = (isDay && !this.curtainClosed && Math.random() < 0.44) ? 'bird' : 'bug';
              if (kind === 'bird' || !bugShieldActive) {
                this.spawnIndoorCritter(kind, 'window');
              }
            }
          }
        } else if (!bugShieldActive && this.freshAir <= 20) {
          // 新风 20 以下才开始滋生虫子，且新风越低生虫概率逐步加大！
          const severity = clamp((20 - this.freshAir) / 20, 0.05, 1);
          this.critterSpawnTimer = rand(24, 48) * (1.25 - severity * 0.52);
          const spawnChance = 0.12 + severity * 0.68;
          if ((this.indoorCritters ? this.indoorCritters.length : 0) < 3 && Math.random() < spawnChance) {
            this.spawnIndoorCritter(Math.random() < 0.62 ? 'crawler' : 'bug', 'furniture');
          }
        } else {
          this.critterSpawnTimer = rand(30, 48);
        }
      }

      if (!Array.isArray(this.indoorCritters) || this.indoorCritters.length === 0) return;

      const wins = this.getWindowXs();
      for (let i = this.indoorCritters.length - 1; i >= 0; i--) {
        const cr = this.indoorCritters[i];
        cr.life -= dt;

        if (cr.kind !== 'crawler') {
          cr.escapeCheckCd -= dt;
          if (!cr.exiting && this.windowOpen && cr.escapeCheckCd <= 0) {
            cr.escapeCheckCd = rand(12, 20);
            if (Math.random() < (this.curtainClosed ? 0.12 : 0.28) || cr.life < 10) {
              cr.exiting = true;
              let nearestW = wins[0];
              let bestD = 1e9;
              for (const wx of wins) {
                const dd = Math.abs((wx + 23) - cr.x);
                if (dd < bestD) { bestD = dd; nearestW = wx; }
              }
              cr.exitWinX = nearestW + 23;
              cr.targetX = cr.exitWinX;
              cr.targetY = 102;
              cr.targetZ = 48;
            }
          }
          if (cr.exiting && !this.windowOpen) {
            cr.exiting = false;
          }
        }

        cr.retargetCd -= dt;
        if (!cr.exiting && cr.retargetCd <= 0) {
          if (cr.kind === 'crawler') {
            cr.retargetCd = rand(1.0, 2.4);
            cr.targetX = clamp(cr.x + rand(-48, 48), 14, worldW - 14);
            cr.targetY = clamp(cr.y + rand(-24, 24), 108, 180);
            cr.targetZ = 0;
          } else {
            cr.retargetCd = rand(1.2, 2.8);
            cr.targetX = clamp(rand(14, worldW - 14), 14, worldW - 14);
            cr.targetY = rand(104, 178);
            cr.targetZ = cr.kind === 'bird' ? rand(18, 54) : rand(10, 42);
          }
        }

        const dx = cr.targetX - cr.x;
        const dy = cr.targetY - cr.y;
        const dz = (cr.targetZ || 0) - (cr.z || 0);
        const d3 = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        const spd = cr.kind === 'bird' ? (cr.exiting ? 58 : 46) : (cr.kind === 'bug' ? (cr.exiting ? 44 : 34) : 26);

        cr.vx = (dx / d3) * spd;
        cr.vy = (dy / d3) * spd;
        cr.vz = (dz / d3) * spd;
        cr.x = clamp(cr.x + cr.vx * dt, 10, worldW - 10);
        cr.y = clamp(cr.y + cr.vy * dt, 98, 182);
        cr.z = cr.kind === 'crawler' ? 0 : clamp((cr.z || 0) + cr.vz * dt, 8, 58);
        if (Math.abs(cr.vx) > 2) cr.dir = cr.vx >= 0 ? 1 : -1;

        if (cr.exiting && this.windowOpen && Math.abs(cr.x - cr.exitWinX) < 8 && cr.y < 108 && cr.z > 40) {
          this.indoorCritters.splice(i, 1);
          for (const c of this.cats) {
            if (c.state === 'chase_critter' && c.chaseCritterId === cr.id) {
              c.chaseCritterId = null;
              c.state = 'sit';
              c.stateTimer = 3;
            }
          }
          this.spawnFloatingText(cr.exitWinX, 34, cr.kind === 'bird' ? '🪟 小鸟飞出窗外啦~' : '🪟 小虫飞出去了~', '#90e0ef');
          this._notifyUI();
          continue;
        }

        if (cr.life <= 0) {
          this.indoorCritters.splice(i, 1);
          for (const c of this.cats) {
            if (c.state === 'chase_critter' && c.chaseCritterId === cr.id) {
              c.chaseCritterId = null;
              c.state = 'sit';
              c.stateTimer = 3;
            }
          }
          continue;
        }

        if (Math.random() < 0.015) {
          const chasingCount = this.cats.filter((c) => c.state === 'chase_critter' && c.chaseCritterId === cr.id).length;
          if (chasingCount < 2) {
            this._alertCatsToCritter(cr);
          }
        }
      }
    }

    // ============ 🤲 V0.9.1 深度护理生态：独立指甲生长 / 脏污联动 / 需求气泡 / 一期小游戏结算 ============

    /** 根据单只猫的指甲长度返回抓挠家具磨损倍率（太长加速 1.8 倍磨损！） */
    getCatClawWearMult(cat) {
      const CARE = C.CARE || {};
      const longTh = CARE.CLAW_LONG_THRESHOLD || 75;
      const longMult = CARE.CLAW_LONG_WEAR_MULT || 1.8;
      const cl = Number.isFinite(cat && cat.clawLength) ? cat.clawLength : 25;
      if (this.clawTrimTimer > 0 && cl < 35) return 0.25;
      if (cl >= longTh) return longMult;
      if (cl <= 20) return 0.45;
      return 1.0;
    }

    /** 实时驱动每只猫的指甲生长周期、随屋子脏污变脏、雨水干燥与需求气泡 */
    _updateCatCareStates(dt) {
      const CARE = C.CARE || {};
      const clawRate = Number.isFinite(CARE.CLAW_GROW_PER_SEC) ? CARE.CLAW_GROW_PER_SEC : 0.18;
      const clawTh = CARE.CLAW_LONG_THRESHOLD || 75;
      const bathTh = CARE.DIRT_BATH_THRESHOLD || 60;
      const wetTh = CARE.WET_DRY_THRESHOLD || 35;

      const stains = (this.floorStains && this.floorStains.length) || 0;
      const poops = (this.poops && this.poops.length) || 0;
      const furs = (this.furballs && this.furballs.length) || 0;
      const roomDirtyRate = (CARE.DIRT_BASE_PER_SEC || 0.012)
        + stains * (CARE.DIRT_STAIN_PER_SEC || 0.095)
        + poops * (CARE.DIRT_POOP_PER_SEC || 0.115)
        + furs * (CARE.DIRT_FUR_PER_SEC || 0.04);

      const busyStates = new Set(['sleep', 'eat', 'drink', 'poop', 'bury', 'fight', 'stress', 'hide_box', 'hide_under', 'jump', 'jump_prep', 'jump_slip', 'jump_fall', 'window_danger', 'carry_kitten', 'carried_by_mom', 'nurse_baby']);

      for (const cat of this.cats) {
        if (cat.state === 'at_vet' || cat.state === 'escaped') continue;

        // 1. 固定指甲生长周期（全品种统一参与）
        const curClaw = Number.isFinite(cat.clawLength) ? cat.clawLength : 25;
        cat.clawLength = clamp(curClaw + clawRate * dt, 0, 100);

        // 2. 屋子脏污联动猫咪脏污度（在地板跑跳/刨砂脏得更快，高处睡觉较慢）
        const curDirt = Number.isFinite(cat.dirtiness) ? cat.dirtiness : 0;
        const actMult = (cat.state === 'sleep' && (cat.z || 0) > 10)
          ? 0.42
          : ((cat.state === 'wander' || cat.state === 'play_chase' || cat.state === 'bury' || cat.state === 'zoom') ? 1.25 : 0.85);
        cat.dirtiness = clamp(curDirt + roomDirtyRate * actMult * dt, 0, 100);

        // 3. 淋湿值自然缓干（开暖炉干得更快）
        const curWet = Number.isFinite(cat.wetness) ? cat.wetness : 0;
        if (curWet > 0) {
          const dryRate = this.heaterOn ? 0.65 : 0.22;
          cat.wetness = Math.max(0, curWet - dryRate * dt);
        }

        // 4. 深度撸猫收益递减倒计时重置
        if (Number.isFinite(cat.deepPetResetTimer) && cat.deepPetResetTimer > 0) {
          cat.deepPetResetTimer = Math.max(0, cat.deepPetResetTimer - dt);
          if (cat.deepPetResetTimer === 0) cat.deepPetCount = 0;
        }

        // 5. 「求摸摸」持续倒计时
        if (Number.isFinite(cat.wantPetTimer) && cat.wantPetTimer > 0) {
          cat.wantPetTimer = Math.max(0, cat.wantPetTimer - dt);
          if (cat.wantPetTimer === 0) cat.wantPetActive = false;
        }

        // 6. 需求气泡驱动（不覆盖饥饿/生病/应激等高优气泡）
        const cd = Number.isFinite(cat.careBubbleCd) ? cat.careBubbleCd : 14;
        cat.careBubbleCd = cd - dt;
        if (cat.careBubbleCd <= 0) {
          cat.careBubbleCd = rand(18, 28);
          if (!cat.sick && !cat.bubble && !busyStates.has(cat.state)) {
            if (cat.wetness >= wetTh) {
              this._setBubble(cat, 'need_dry', 5.8);
            } else if (cat.clawLength >= clawTh) {
              this._setBubble(cat, 'need_trim', 5.8);
            } else if (cat.dirtiness >= bathTh) {
              this._setBubble(cat, 'need_bath', 5.8);
            } else if ((cat.mood || 0) >= 62 && (cat.affection || 0) >= 12 && Math.random() < 0.36) {
              cat.wantPetActive = true;
              cat.wantPetTimer = 20;
              this._setBubble(cat, 'want_pet', 6.0);
            }
          }
        }
      }
    }

    /** 获取单只猫当前最优先的护理需求（驱动点猫名片按钮文案与目标 Tab） */
    getCatCareNeed(cat) {
      if (!cat) return { kind: 'none', btnText: '🤲 抱过来', tab: 'pet', urgent: false };
      const CARE = C.CARE || {};
      const wet = Number.isFinite(cat.wetness) ? cat.wetness : 0;
      const claw = Number.isFinite(cat.clawLength) ? cat.clawLength : 25;
      const dirt = Number.isFinite(cat.dirtiness) ? cat.dirtiness : 0;
      if (wet >= (CARE.WET_DRY_THRESHOLD || 35)) {
        return { kind: 'dry', btnText: '💧 去吹干', tab: 'bath', urgent: true };
      }
      if (claw >= (CARE.CLAW_LONG_THRESHOLD || 75)) {
        return { kind: 'trim', btnText: '✂️ 去剪指甲', tab: 'nail', urgent: true };
      }
      if (dirt >= (CARE.DIRT_BATH_THRESHOLD || 60)) {
        return { kind: 'bath', btnText: '🛁 去洗澡', tab: 'bath', urgent: true };
      }
      if (cat.wantPetActive || cat.bubble === 'want_pet') {
        return { kind: 'pet', btnText: '💗 去摸摸', tab: 'pet', urgent: false };
      }
      return { kind: 'none', btnText: '🤲 抱过来', tab: 'pet', urgent: false };
    }

    /** 按猫咪 ID + MBTI + 亲密度生成稳定的撸猫部位偏好（love / like / hate） */
    getCatPetZonePrefs(cat) {
      const mbti = String((cat && cat.mbti) || 'ENFP').toUpperCase();
      const idStr = String((cat && cat.id) || 'cat');
      let h = 0;
      for (let i = 0; i < idStr.length; i++) h = (h * 31 + idStr.charCodeAt(i)) | 0;
      h = Math.abs(h);
      const isE = mbti[0] === 'E';
      const isF = mbti[2] === 'F';
      const isP = mbti[3] === 'P';
      const highAff = (cat && (cat.affection || 0) >= 65);

      const prefs = {
        head: 'like',
        chin: 'love',
        back: 'like',
        belly: highAff ? 'love' : 'hate',
        paws: 'hate',
        tail: 'hate',
        tailBase: 'like',
      };

      if (isE && isF) {
        prefs.head = 'love';
        prefs.chin = 'love';
        prefs.back = 'love';
        prefs.tailBase = isP ? 'love' : 'like';
      } else if (isE && isP) {
        prefs.tailBase = 'love';
        prefs.chin = 'love';
        prefs.back = 'like';
      } else if (!isE && !isP) {
        // 高冷 I+J 猫最爱头顶耳根，摸后背/尾根较挑剔，手手/尾巴绝对禁区
        prefs.head = 'love';
        prefs.chin = 'like';
        prefs.back = h % 2 === 0 ? 'hate' : 'like';
        prefs.tailBase = 'hate';
      } else {
        prefs.chin = 'love';
        prefs.head = h % 2 === 0 ? 'love' : 'like';
        prefs.back = 'like';
      }
      // 肚子严格看亲密度：高亲密度(>=65)可尽情撸肚皮，低亲密度(<65)必触发抱脚狂踢！
      prefs.belly = highAff ? 'love' : 'hate';
      prefs.paws = 'hate';
      prefs.tail = 'hate';
      return prefs;
    }

    /** 获取某只猫当前深度撸猫的收益递减倍率（随时可玩，连续刷同猫温和递减） */
    getDeepPetRewardMult(cat) {
      const cnt = Math.max(0, Number.isFinite(cat && cat.deepPetCount) ? cat.deepPetCount : 0);
      if (cnt === 0) return 1.0;
      if (cnt === 1) return 0.65;
      if (cnt === 2) return 0.35;
      return 0.15;
    }

    /** 🖐️ 完成一次「深度撸猫」小游戏结算 */
    completeDeepPetCare(catId, quality = 1.0) {
      const cat = this.cats.find((c) => c.id === catId);
      if (!cat) return null;
      const CARE = C.CARE || {};
      const mult = this.getDeepPetRewardMult(cat);
      const q = clamp(Number.isFinite(quality) ? quality : 1.0, 0.5, 1.25);
      const wantBonus = cat.wantPetActive ? 1.35 : 1.0;

      const affectionGain = Math.max(1, Math.round(8 * q * mult * wantBonus));
      const moodGain = Math.max(4, Math.round(22 * q * mult * wantBonus));
      const coinGain = Math.max(1, Math.round(6 * q * mult * wantBonus));

      cat.affection = clamp((cat.affection || 0) + affectionGain, 0, 100);
      cat.mood = clamp((cat.mood || 0) + moodGain, 0, 100);
      cat.stressLevel = Math.max(0, (cat.stressLevel || 0) - 25);
      cat.deepPetCount = (Number.isFinite(cat.deepPetCount) ? cat.deepPetCount : 0) + 1;
      cat.deepPetResetTimer = CARE.DEEP_PET_COOLDOWN_SEC || 180;
      cat.wantPetActive = false;
      cat.wantPetTimer = 0;
      if (cat.bubble === 'want_pet') { cat.bubble = null; cat.bubbleTimer = 0; }
      this._setBubble(cat, 'heart', 3.5);
      this.coins += coinGain;
      this.stats.totalPets = (this.stats.totalPets || 0) + 3;
      this.stats.totalCoinsEarned = (this.stats.totalCoinsEarned || 0) + coinGain;
      this._spawnHearts(cat.x + 6, cat.y - (cat.z || 0) - 6, 7);
      this.spawnFloatingText(cat.x + 6, cat.y - (cat.z || 0) - 14, `💖 呼噜满分! ♥+${affectionGain} 💰+${coinGain}`, '#ff8fab');
      this.save();
      this._notifyUI();
      return { affectionGain, moodGain, coinGain, mult, wantBonus: wantBonus > 1 };
    }

    /** 🍡 快捷购入 1 根猫条（在手喂猫条界面库存为 0 时直接购买） */
    buyQuickCatStrip() {
      const price = (C.CARE && C.CARE.QUICK_STRIP_PRICE) || 12;
      if (this.coins < price) {
        this.toast(`猫币不足（需要 💰${price}），先去打工或撸猫赚点猫币吧~`);
        return false;
      }
      this.coins -= price;
      this.inventory.catStrip = (this.inventory.catStrip || 0) + 1;
      Audio.coin();
      this.save();
      this._notifyUI();
      return true;
    }

    /** 🍡 正式开始挤猫条时扣除 1 根库存 */
    consumeCatStripForCare() {
      if ((this.inventory.catStrip || 0) <= 0) return false;
      this.inventory.catStrip -= 1;
      this.save();
      this._notifyUI();
      return true;
    }

    /** 🍡 完成一次「手喂猫条」小游戏结算（S 级双倍好感！） */
    completeCatStripCare(catId, grade = 'S', alreadyConsumed = false) {
      const cat = this.cats.find((c) => c.id === catId);
      if (!cat) return null;
      if (!alreadyConsumed) {
        if (!this.consumeCatStripForCare()) return null;
      }
      const g = grade === 'S' ? 'S' : (grade === 'A' ? 'A' : 'B');
      const affectionGain = g === 'S' ? 18 : (g === 'A' ? 13 : 9);
      const hungerGain = g === 'S' ? 38 : (g === 'A' ? 34 : 30);
      const moodGain = g === 'S' ? 32 : (g === 'A' ? 26 : 20);
      const coinGain = g === 'S' ? 10 : (g === 'A' ? 6 : 3);

      cat.affection = clamp((cat.affection || 0) + affectionGain, 0, 100);
      cat.hunger = clamp((cat.hunger || 0) + hungerGain, 0, 100);
      cat.mood = clamp((cat.mood || 0) + moodGain, 0, 100);
      cat.stressLevel = Math.max(0, (cat.stressLevel || 0) - 45);
      this._setBubble(cat, 'heart', 4.0);
      this.coins += coinGain;
      this.stats.totalCoinsEarned = (this.stats.totalCoinsEarned || 0) + coinGain;
      this._spawnHearts(cat.x + 6, cat.y - (cat.z || 0) - 6, 9);
      this._spawnSparkles(cat.x + 6, cat.y - (cat.z || 0) - 4, 8);
      this.spawnFloatingText(cat.x + 6, cat.y - (cat.z || 0) - 14, `🍡 ${g}级亲喂! ♥+${affectionGain} 💰+${coinGain}`, '#ffd166');
      this.save();
      this._notifyUI();
      return { grade: g, affectionGain, hungerGain, moodGain, coinGain };
    }

    /** 🧪 导演测试工具：一键触发护理需求状态（变脏/长指甲/求摸摸/淋湿） */
    triggerCareDemo(mode = 'dirty') {
      const cat = this.cats.find((c) => c.state !== 'at_vet' && c.state !== 'escaped') || this.cats[0];
      if (!cat) return null;
      this.selectedCatId = cat.id;
      this.inspectTimer = 6.5;
      if (mode === 'dirty') {
        cat.dirtiness = 78;
        this._setBubble(cat, 'need_bath', 8.0);
        this.toast(`🛁 ${cat.name} 滚了一身灰（脏污 78%，毛色变暗沉），快点它名片体验需求气泡！`);
      } else if (mode === 'claws') {
        cat.clawLength = 88;
        this._setBubble(cat, 'need_trim', 8.0);
        this.toast(`✂️ ${cat.name} 的指甲长到 88% 啦（抓挠家具磨损 1.8×）！`);
      } else if (mode === 'wet') {
        cat.wetness = 72;
        this._setBubble(cat, 'need_dry', 8.0);
        this.toast(`💧 ${cat.name} 淋得湿漉漉啦（湿度 72%）！`);
      } else {
        cat.wantPetActive = true;
        cat.wantPetTimer = 25;
        this._setBubble(cat, 'want_pet', 8.0);
        this.toast(`💗 ${cat.name} 正在撒娇求摸摸！点下方名片「💗 去摸摸」立刻进近景撸猫！`);
      }
      this._notifyUI();
      return cat;
    }
  }

  PixelCat.GameEngine = GameEngine;
})(window);
