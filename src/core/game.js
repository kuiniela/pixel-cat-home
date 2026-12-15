(function (global) {
  const PixelCat = (global.PixelCat = global.PixelCat || {});
  const C = PixelCat.Config;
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
      this.food = 75;
      this.poops = [];
      this.cats = [];
      this.particles = [];
      this.floatingTexts = [];
      this.activeFight = null;
      this.fightCooldown = 48;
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

      // 选中猫猫 / 调试辅助
      this.selectedCatId = null;
      this.showZGuide = false;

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

      this._initFromSaveOrFresh();
    }

    _notifyUI() {
      if (typeof this.onStateChange === 'function') this.onStateChange(this);
    }

    toast(msg) {
      if (typeof this.onToast === 'function') this.onToast(msg);
    }

    _createCatFromBreed(breed, saved = null, spotId = null) {
      const startSpot = spotId ? C.SPOTS[spotId] : null;
      const x = startSpot ? startSpot.x : rand(28, 110);
      const y = startSpot ? startSpot.y : rand(118, 174);
      const z = startSpot ? startSpot.z : 0;

      return {
        id: saved ? saved.id : `${breed.id}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        breedId: breed.id,
        name: saved ? saved.name : breed.name,
        breed: breed.breed,
        trait: breed.trait,
        pitch: breed.pitch,
        statsMod: breed.statsMod,
        palette: breed.palette,
        x, y, z,
        dir: Math.random() > 0.5 ? 1 : -1,
        state: startSpot ? 'sit' : 'wander',
        stateTimer: rand(2.5, 5.5),
        targetX: x,
        targetY: y,
        spotId: spotId || null,
        pendingAction: null,
        jump: null,

        // 生理与情感指标
        hunger: saved ? saved.hunger : rand(68, 92),
        energy: saved ? saved.energy : rand(65, 95),
        mood: saved ? saved.mood : rand(72, 95),
        bladder: saved ? saved.bladder : rand(15, 45),
        affection: saved ? saved.affection : 15,

        // 反馈与表现（Juice）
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
        this.food = typeof save.food === 'number' ? save.food : 75;
        this.poops = Array.isArray(save.poops) ? save.poops : [];
        this.timeMode = save.timeMode || 'realtime';
        this.timeOfDay = this.timeMode === 'realtime' ? this.getRealTimeOfDay() : this.timeMode;
        this.stats = Object.assign(this.stats, save.stats || {});
        const initialSpots = ['treeTop', 'sofaLeft', 'rugCenter', 'windowSill', 'wallShelf', 'cardboardBox'];
        this.cats = save.cats.map((sc, idx) => {
          const breed = C.CAT_BREEDS.find((b) => b.id === sc.breedId) || C.CAT_BREEDS[0];
          return this._createCatFromBreed(breed, sc, initialSpots[idx % initialSpots.length]);
        });
      } else {
        // 初始 2 只个性互补的猫猫
        const orange = C.CAT_BREEDS.find((b) => b.id === 'orange');
        const tuxedo = C.CAT_BREEDS.find((b) => b.id === 'tuxedo');
        this.cats = [
          this._createCatFromBreed(orange, null, 'sofaLeft'),
          this._createCatFromBreed(tuxedo, null, 'treeTop'),
        ];
        // 让大橘开局惬意打盹，奶牛猫在猫爬架顶层悠闲俯视
        this.cats[0].state = 'sleep';
        this.cats[0].stateTimer = 16;
        this.cats[1].state = 'sit';
        this.cats[1].stateTimer = 9;
      }
      this._notifyUI();
    }

    save() {
      const payload = {
        coins: Math.floor(this.coins),
        food: Math.round(this.food),
        poops: this.poops,
        timeMode: this.timeMode,
        timeOfDay: this.timeOfDay,
        stats: this.stats,
        cats: this.cats.map((c) => ({
          id: c.id,
          breedId: c.breedId,
          name: c.name,
          hunger: Math.round(c.hunger),
          energy: Math.round(c.energy),
          mood: Math.round(c.mood),
          bladder: Math.round(c.bladder),
          affection: Math.round(c.affection),
        })),
      };
      Platform.saveData(payload);
    }

    resetSave() {
      Platform.clearSave();
      this.coins = C.INITIAL_COINS;
      this.food = 75;
      this.poops = [];
      this.particles = [];
      this.floatingTexts = [];
      this.activeFight = null;
      this.timeMode = 'realtime';
      this.timeOfDay = this.getRealTimeOfDay();
      this.wandMode = false;
      this.stats = { totalPets: 0, totalScoops: 0, totalWorks: 0, totalBreakups: 0 };
      this._initFromSaveOrFresh();
      this.save();
      this.toast('存档已重置，重新开启撸猫之旅！');
    }

    // ============ 玩家主动交互 ============

    addCoins(amount, fxX = 72, fxY = 95, label = null) {
      this.coins += amount;
      Audio.coin();
      this.spawnFloatingText(fxX, fxY, label || `+${amount}`, '#ffd166');
      this.save();
      this._notifyUI();
    }

    refillFood() {
      if (this.food >= C.FOOD_MAX - 5) {
        this.toast('猫碗还是满满的，不用添粮啦~');
        return false;
      }
      if (this.coins < C.FOOD_REFILL_COST) {
        this.toast(`猫币不够（需要 ${C.FOOD_REFILL_COST}），快去打工赚点猫粮钱！`);
        return false;
      }
      this.coins -= C.FOOD_REFILL_COST;
      this.food = C.FOOD_MAX;
      Audio.kibble();
      Platform.vibrateShort();

      for (let i = 0; i < 10; i++) {
        this.particles.push({
          type: 'kibble',
          x: 112 + rand(0, 12),
          y: 128 - rand(4, 12),
          vx: rand(-10, 10),
          vy: rand(-20, -6),
          life: rand(0.35, 0.6),
          color: i % 2 === 0 ? '#8d5524' : '#b0723b',
        });
      }
      this.spawnFloatingText(118, 124, '满碗香粮!', '#ffe6a7');

      // 饿着的猫立刻闻香赶来
      for (const cat of this.cats) {
        if (cat.state === 'beg' || (cat.hunger < 60 && cat.state !== 'fight' && cat.state !== 'jump')) {
          this._sendCatToEat(cat);
        }
      }
      this.save();
      this._notifyUI();
      return true;
    }

    scoopPoop(specificPoopId = null) {
      if (this.poops.length === 0) {
        this.toast('猫砂盆干干净净，暂时没有便便~');
        return false;
      }
      let removed = 0;
      if (specificPoopId) {
        const idx = this.poops.findIndex((p) => p.id === specificPoopId);
        if (idx >= 0) {
          const p = this.poops[idx];
          this._spawnSparkles(p.x + 2, p.y, 7);
          this.poops.splice(idx, 1);
          removed = 1;
        }
      } else {
        for (const p of this.poops) {
          this._spawnSparkles(p.x + 2, p.y, 6);
        }
        removed = this.poops.length;
        this.poops = [];
      }

      if (removed > 0) {
        const reward = removed * C.SCOOP_REWARD;
        this.coins += reward;
        this.stats.totalScoops += removed;
        Audio.scoop();
        Platform.vibrateShort();
        const lb = C.SPOTS.litterBox;
        this.spawnFloatingText(lb.x + 4, lb.y - 10, `铲屎 +${reward}`, '#72efdd');
        for (const c of this.cats) {
          c.mood = clamp(c.mood + 6 * removed, 0, 100);
        }
        this.save();
        this._notifyUI();
        return true;
      }
      return false;
    }

    adoptCat(breedId) {
      const breed = C.CAT_BREEDS.find((b) => b.id === breedId);
      if (!breed) return false;
      if (this.cats.some((c) => c.breedId === breedId)) {
        this.toast(`${breed.name} 已经在你家住下啦！`);
        return false;
      }
      if (this.coins < breed.price) {
        this.toast(`还差 ${breed.price - this.coins} 猫币，去打工就能领养 ${breed.name}！`);
        return false;
      }
      this.coins -= breed.price;
      const newCat = this._createCatFromBreed(breed, null, null);
      newCat.x = 68;
      newCat.y = 148;
      newCat.z = 20;
      newCat.state = 'sit';
      newCat.stateTimer = 2.5;
      this._startJump(newCat, { x: 68, y: 148, z: 0 }, 'sit', 14);
      this._setBubble(newCat, 'heart', 2.4);
      this.cats.push(newCat);

      Audio.meow(breed.pitch);
      this._spawnHearts(newCat.x + 5, newCat.y - 6, 6);
      this.spawnFloatingText(newCat.x + 4, newCat.y - 14, `欢迎 ${newCat.name}!`, '#ff8fab');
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
      if (this.cats.length < 2) {
        this.toast('至少需要两只猫在场才能打架~');
        return;
      }
      this._startFight(this.cats[0], this.cats[1]);
    }

    handleCanvasTap(pxX, pxY) {
      // 1. 优先检查是否在劝架
      if (this.activeFight) {
        const f = this.activeFight;
        if (dist(pxX, pxY, f.x + 6, f.y - 4) <= 22) {
          this._breakUpFight();
          return;
        }
      }

      // 2. 检查是否点到猫猫（从前景往后景检测）
      const sorted = [...this.cats].sort((a, b) => b.y - a.y);
      for (const cat of sorted) {
        const cy = cat.y - cat.z;
        if (pxX >= cat.x - 4 && pxX <= cat.x + 16 && pxY >= cy - 5 && pxY <= cy + 12) {
          this._petCat(cat);
          return;
        }
      }

      // 3. 检查是否点到猫砂盆（快速铲屎）
      const lb = C.SPOTS.litterBox;
      if (pxX >= lb.x - 8 && pxX <= lb.x + 26 && pxY >= lb.y - 10 && pxY <= lb.y + 18) {
        if (this.poops.length > 0) {
          this.scoopPoop();
        } else {
          this.toast('猫砂盆很干净！');
        }
        return;
      }

      // 4. 检查是否点到猫粮碗（快速添粮）
      if (pxX >= 104 && pxX <= 132 && pxY >= 122 && pxY <= 146) {
        this.refillFood();
        return;
      }
    }

    updateWandPos(pxX, pxY, isActive) {
      this.wandPos.x = clamp(pxX, 8, C.WIDTH - 8);
      this.wandPos.y = clamp(pxY, 12, C.HEIGHT - 8);
      this.wandPos.active = isActive;
    }

    _findWandTargetSpot(wx, wy, cat) {
      const candidates = ['treeTop', 'treeMid', 'windowSill', 'wallShelf', 'sofaLeft', 'sofaRight', 'cardboardBox'];
      let best = null;
      let bestDist = 26;
      for (const id of candidates) {
        const sp = C.SPOTS[id];
        const visualX = sp.x + 6;
        const visualY = sp.y - sp.z + 4;
        const d = dist(wx, wy, visualX, visualY);
        if (d < bestDist && !this._isSpotOccupied(id, cat.id)) {
          bestDist = d;
          best = sp;
        }
      }
      return best;
    }

    _petCat(cat) {
      this.selectedCatId = cat.id;
      cat.squash = 0.28;
      Platform.vibrateShort();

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

      cat.petCd = C.PET_COOLDOWN;
      cat.mood = clamp(cat.mood + 10, 0, 100);
      cat.affection = clamp(cat.affection + 4, 0, 100);
      this.stats.totalPets += 1;

      Audio.meow(cat.pitch);
      this._setBubble(cat, 'heart', 1.5);
      this._spawnHearts(cat.x + 5, cat.y - cat.z - 5, 3);

      // 撸猫开心偶尔掉落小费猫币
      if (Math.random() < 0.45) {
        const bonus = Math.floor(rand(2, 5));
        this.coins += bonus;
        this.spawnFloatingText(cat.x + 5, cat.y - cat.z - 10, `开心 +${bonus}`, '#ffd166');
      } else {
        this.spawnFloatingText(cat.x + 5, cat.y - cat.z - 10, `${cat.name} ♥`, '#ff8fab');
      }

      // 撸猫时如果正在闲逛，短暂停下来享受
      if (cat.state === 'wander') {
        cat.state = 'sit';
        cat.stateTimer = 1.8;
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
    }

    _setBubble(cat, type, dur = 2.0) {
      cat.bubble = type;
      cat.bubbleTimer = dur;
    }

    _startJump(cat, dest, nextState, arc = 18, spotId = null) {
      this._releaseSpot(cat);
      if (spotId) cat.spotId = spotId;
      cat.state = 'jump';
      cat.dir = dest.x >= cat.x ? 1 : -1;
      cat.jump = {
        sx: cat.x, sy: cat.y, sz: cat.z,
        tx: dest.x, ty: dest.y, tz: dest.z,
        t: 0,
        dur: clamp(0.42 + dist(cat.x, cat.y, dest.x, dest.y) / 220, 0.42, 0.72),
        arc,
        nextState,
      };
      Audio.jump();
    }

    _sendCatToEat(cat) {
      const bowl = C.SPOTS.foodBowl;
      const dest = { x: bowl.x + rand(-2, 2), y: bowl.y + rand(-2, 3), z: 0 };
      if (cat.z > 0.5) {
        cat.pendingAction = 'eat';
        this._startJump(cat, dest, 'eat', 16);
      } else {
        this._releaseSpot(cat);
        cat.z = 0;
        cat.state = 'wander';
        cat.targetX = dest.x;
        cat.targetY = dest.y;
        cat.pendingAction = 'eat';
        cat.stateTimer = 8;
      }
    }

    _sendCatToPoop(cat) {
      const lb = C.SPOTS.litterBox;
      const dest = { x: lb.x + rand(-2, 4), y: lb.y + rand(-2, 2), z: 0 };
      if (cat.z > 0.5) {
        cat.pendingAction = 'poop';
        this._startJump(cat, dest, 'poop', 18);
      } else {
        this._releaseSpot(cat);
        cat.z = 0;
        cat.state = 'wander';
        cat.targetX = dest.x;
        cat.targetY = dest.y;
        cat.pendingAction = 'poop';
        cat.stateTimer = 8;
      }
    }

    _startZoomies(cat) {
      this._releaseSpot(cat);
      Audio.zoomie();
      this._setBubble(cat, 'bolt', 3.2);
      cat.zoomWaypoints = Math.floor(rand(3, 5));
      if (cat.z > 0.5) {
        this._startJump(cat, { x: rand(26, 108), y: rand(120, 174), z: 0 }, 'zoomies', 20);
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

    _startFight(catA, catB) {
      this._releaseSpot(catA);
      this._releaseSpot(catB);
      const midX = clamp((catA.x + catB.x) / 2, 26, 108);
      const midY = clamp(Math.max(catA.y, catB.y, 122), 118, 172);
      catA.x = midX - 4; catA.y = midY; catA.z = 0; catA.jump = null; catA.state = 'fight';
      catB.x = midX + 4; catB.y = midY; catB.z = 0; catB.jump = null; catB.state = 'fight';
      this._setBubble(catA, 'angry', 5.0);
      this._setBubble(catB, 'angry', 5.0);

      this.activeFight = {
        x: midX,
        y: midY,
        catA,
        catB,
        timer: 6.5,
      };
      this.fightCooldown = rand(55, 90);
      this.shakeTime = 0.25;
      this.shakeMag = 2.2;
      Audio.hiss();
      this.toast(`💢 ${catA.name} 和 ${catB.name} 打起来了！快点烟雾团劝架！`);
      this._notifyUI();
    }

    _breakUpFight() {
      if (!this.activeFight) return;
      const { x, y, catA, catB } = this.activeFight;
      this.activeFight = null;
      this.stats.totalBreakups += 1;

      this._startJump(catA, { x: clamp(x - 24, 16, 120), y: clamp(y + 4, 108, 182), z: 0 }, 'sit', 14);
      this._startJump(catB, { x: clamp(x + 24, 16, 120), y: clamp(y + 4, 108, 182), z: 0 }, 'sit', 14);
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

    _chooseNextAction(cat) {
      cat.pendingAction = null;

      // 1. 便意满了去猫砂盆
      if (cat.bladder >= 76) {
        if (this.poops.length >= C.MAX_POOPS) {
          cat.mood = clamp(cat.mood - 12, 0, 100);
          this._setBubble(cat, 'angry', 2.6);
          Audio.hiss();
          this.toast(`${cat.name} 嫌猫砂盆太脏了，快帮忙铲屎吧！`);
        } else {
          this._sendCatToPoop(cat);
          return;
        }
      }

      // 2. 饿了去干饭
      if (cat.hunger <= 46) {
        this._sendCatToEat(cat);
        return;
      }

      // 3. 困了找个舒服的高台/沙发/地毯睡懒觉
      if (cat.energy <= 42) {
        const sleepSpots = ['sofaLeft', 'sofaRight', 'treeTop', 'treeMid', 'windowSill', 'cardboardBox', 'rugCenter'];
        const free = sleepSpots.filter((id) => !this._isSpotOccupied(id, cat.id));
        const chosen = C.SPOTS[pick(free.length ? free : ['rugCenter'])];
        this._startJump(cat, chosen, 'sleep', chosen.z > 20 ? 20 : 12, chosen.id);
        return;
      }

      // 4. 偶尔触发跑酷（白天克制，夜晚更常见，保留惊喜感而非整天亢奋）
      const nightBoost = this.timeOfDay === 'night' ? 2.6 : 1.0;
      const zoomProb = 0.045 * cat.statsMod.zoomieChance * nightBoost;
      if (cat.energy >= 68 && Math.random() < zoomProb) {
        this._startZoomies(cat);
        return;
      }

      // 5. 如果当前已经在高台/沙发上，55% 概率继续赖在原地打盹或看风景（像真猫一样懒洋洋！）
      if (cat.spotId && Math.random() < 0.55) {
        cat.state = Math.random() < 0.5 ? 'sleep' : 'sit';
        cat.stateTimer = cat.state === 'sleep' ? rand(14, 24) : rand(7, 13);
        return;
      }

      // 6. 35% 概率跳上一个空着的高台/纸箱看风景，其余在地板悠闲溜达
      if (Math.random() < 0.35) {
        const perchSpots = ['treeTop', 'treeMid', 'windowSill', 'wallShelf', 'sofaLeft', 'sofaRight', 'cardboardBox'];
        const free = perchSpots.filter((id) => !this._isSpotOccupied(id, cat.id));
        if (free.length > 0) {
          const chosen = C.SPOTS[pick(free)];
          this._startJump(cat, chosen, Math.random() < 0.5 ? 'sleep' : 'sit', Math.max(14, Math.abs(chosen.z - cat.z) * 0.35 + 12), chosen.id);
          return;
        }
      }

      // 7. 在地板悠闲闲逛（若在高处必须先跳回 z=0 地板）
      if (cat.z > 0.5) {
        this._startJump(cat, {
          x: rand(C.FLOOR_BOUNDS.minX + 6, C.FLOOR_BOUNDS.maxX - 6),
          y: rand(C.FLOOR_BOUNDS.minY + 6, C.FLOOR_BOUNDS.maxY - 6),
          z: 0,
        }, 'wander', 14);
      } else {
        this._releaseSpot(cat);
        cat.z = 0;
        cat.state = 'wander';
        // 每次走一段舒适的短距离，不来回狂奔
        cat.targetX = clamp(cat.x + rand(-36, 36), C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 4);
        cat.targetY = clamp(cat.y + rand(-24, 24), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 4);
        cat.stateTimer = rand(4.5, 7.5);
      }
    }

    _updateCat(cat, dt) {
      if (cat.petCd > 0) cat.petCd = Math.max(0, cat.petCd - dt);
      if (cat.wandJumpCd > 0) cat.wandJumpCd = Math.max(0, cat.wandJumpCd - dt);
      if (cat.squash > 0) cat.squash = Math.max(0, cat.squash - dt);
      if (cat.bubbleTimer > 0) {
        cat.bubbleTimer -= dt;
        if (cat.bubbleTimer <= 0) cat.bubble = null;
      }

      // 生理数值自然变化（舒缓惬意的养猫节奏）
      if (cat.state === 'sleep') {
        cat.energy = clamp(cat.energy + 4.8 * dt, 0, 100);
        cat.hunger = clamp(cat.hunger - 0.32 * cat.statsMod.hungerDrain * dt, 0, 100);
        cat.mood = clamp(cat.mood + 1.0 * dt, 0, 100);
      } else if (cat.state === 'eat') {
        const eatAmt = Math.min(this.food, 12 * dt);
        this.food = Math.max(0, this.food - eatAmt);
        cat.hunger = clamp(cat.hunger + eatAmt * 1.45, 0, 100);
        cat.bladder = clamp(cat.bladder + eatAmt * 0.65, 0, 100);
        cat.mood = clamp(cat.mood + 3.0 * dt, 0, 100);
      } else if (cat.state === 'zoomies') {
        cat.energy = clamp(cat.energy - 4.5 * dt, 0, 100);
        cat.hunger = clamp(cat.hunger - 1.1 * dt, 0, 100);
        cat.mood = clamp(cat.mood + 2.0 * dt, 0, 100);
      } else {
        cat.hunger = clamp(cat.hunger - 0.52 * cat.statsMod.hungerDrain * dt, 0, 100);
        cat.energy = clamp(cat.energy - 0.45 * cat.statsMod.energyDrain * dt, 0, 100);
        cat.bladder = clamp(cat.bladder + 0.34 * dt, 0, 100);
        if (this.poops.length >= 3) {
          cat.mood = clamp(cat.mood - 1.1 * dt, 0, 100);
        }
      }

      // 防浮空硬性保护：纯地板运动状态强制贴地 (z = 0)；在高台追逗猫棒时允许保留 spotId 的高度
      if (
        cat.state === 'wander' ||
        cat.state === 'zoomies' ||
        cat.state === 'eat' ||
        cat.state === 'beg' ||
        cat.state === 'poop' ||
        (cat.state === 'chase' && !cat.spotId)
      ) {
        cat.z = 0;
      }

      // 打架中由 activeFight 统一驱动
      if (cat.state === 'fight') return;

      // 逗猫棒激活时，全屋任意高度都能吸引猫猫过来追甚至引跳高台！
      if (this.wandMode && this.wandPos.active && cat.state !== 'jump' && cat.state !== 'poop' && cat.state !== 'eat') {
        const catVisualY = cat.y - cat.z + 4;
        const dWand = dist(cat.x + 6, catVisualY, this.wandPos.x, this.wandPos.y);
        if (dWand < 135 && cat.energy > 12) {
          const lureSpot = this._findWandTargetSpot(this.wandPos.x, this.wandPos.y, cat);
          if (lureSpot && cat.spotId !== lureSpot.id && cat.wandJumpCd <= 0) {
            // 逗猫棒悬在窗台/猫爬架/沙发上，引诱猫直接纵身一跃跳上去！
            cat.wandJumpCd = 0.85;
            const arc = Math.max(16, Math.abs(lureSpot.z - cat.z) * 0.45 + 14);
            this._startJump(cat, lureSpot, 'chase', arc, lureSpot.id);
            return;
          }
          if (!lureSpot && this.wandPos.y > 104 && cat.z > 0.5 && cat.wandJumpCd <= 0) {
            // 逗猫棒落回地板，高台上的猫跳下来追！
            cat.wandJumpCd = 0.7;
            this._startJump(
              cat,
              {
                x: clamp(this.wandPos.x - 4, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX),
                y: clamp(this.wandPos.y, C.FLOOR_BOUNDS.minY, C.FLOOR_BOUNDS.maxY),
                z: 0,
              },
              'chase',
              16
            );
            return;
          }
          if (cat.state !== 'chase') {
            cat.state = 'chase';
            cat.stateTimer = 1.5;
          }
        }
      }

      // === 各状态更新 ===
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
          cat.jump = null;
          cat.squash = 0.2;
          this._spawnDust(cat.x + 4, cat.y - cat.z + 7, 3);

          if (next === 'eat') {
            this._enterEatOrBeg(cat);
          } else if (next === 'poop') {
            cat.state = 'poop';
            cat.stateTimer = 2.6;
            this._setBubble(cat, 'poop', 2.6);
          } else if (next === 'sleep') {
            cat.state = 'sleep';
            cat.stateTimer = rand(14.0, 24.0);
          } else if (next === 'zoomies') {
            cat.state = 'zoomies';
            this._pickZoomTarget(cat);
          } else if (next === 'chase') {
            cat.state = 'chase';
            cat.stateTimer = 1.5;
          } else if (next === 'wander') {
            cat.state = 'wander';
            cat.targetX = clamp(cat.x + rand(-34, 34), C.FLOOR_BOUNDS.minX + 4, C.FLOOR_BOUNDS.maxX - 4);
            cat.targetY = clamp(cat.y + rand(-22, 22), C.FLOOR_BOUNDS.minY + 4, C.FLOOR_BOUNDS.maxY - 4);
            cat.stateTimer = rand(4.0, 7.0);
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

        // 场景 A：猫已经在高台（窗台/猫爬架/沙发）上追逗猫棒
        if (cat.spotId) {
          if (dVisual <= 18) {
            // 在高台上伸爪拍到羽毛！
            cat.squash = 0.24;
            cat.mood = clamp(cat.mood + 6, 0, 100);
            cat.affection = clamp(cat.affection + 2, 0, 100);
            if (this.wandRewardCd <= 0) {
              this.wandRewardCd = 1.5;
              const bonus = Math.floor(rand(3, 6));
              this.coins += bonus;
              Audio.meow(cat.pitch * 1.08);
              this._spawnHearts(cat.x + 6, cat.y - cat.z - 6, 3);
              this.spawnFloatingText(cat.x + 6, cat.y - cat.z - 12, `高空扑中 +${bonus}`, '#ff8fab');
              this._notifyUI();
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

        // 如果逗猫棒举在半空、猫已经跑到正下方附近，直接原地起跳凌空飞扑！
        if (this.wandPos.y < cat.y - 16 && Math.abs(this.wandPos.x - catVisualX) < 22 && cat.wandJumpCd <= 0) {
          cat.wandJumpCd = 0.85;
          const jumpArc = clamp(cat.y - this.wandPos.y + 4, 16, 34);
          this._startJump(
            cat,
            { x: clamp(this.wandPos.x - 6, C.FLOOR_BOUNDS.minX, C.FLOOR_BOUNDS.maxX), y: cat.y, z: 0 },
            'chase',
            jumpArc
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
          const spd = 48;
          cat.x += (dx / dFloor) * spd * dt;
          cat.y += (dy / dFloor) * spd * dt;
          cat.dir = dx >= 0 ? 1 : -1;
          if (Math.random() < 0.14) this._spawnDust(cat.x + 4, cat.y + 7, 1);
        } else {
          // 地板扑中逗猫棒
          cat.squash = 0.22;
          cat.mood = clamp(cat.mood + 6, 0, 100);
          cat.affection = clamp(cat.affection + 2, 0, 100);
          if (this.wandRewardCd <= 0) {
            this.wandRewardCd = 1.5;
            const bonus = Math.floor(rand(2, 5));
            this.coins += bonus;
            Audio.meow(cat.pitch * 1.05);
            this._spawnHearts(cat.x + 5, cat.y - 6, 2);
            this.spawnFloatingText(cat.x + 5, cat.y - 10, `抓到了 +${bonus}`, '#ff8fab');
            this._notifyUI();
          }
          if (cat.wandJumpCd <= 0) {
            cat.wandJumpCd = 0.7;
            this._startJump(cat, { x: clamp(cat.x + rand(-10, 10), 16, 120), y: clamp(cat.y + rand(-6, 6), 112, 184), z: 0 }, 'chase', 13);
          }
        }
        return;
      }

      if (cat.state === 'wander') {
        const dx = cat.targetX - cat.x;
        const dy = cat.targetY - cat.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        cat.stateTimer -= dt;
        if (d > 2.5 && cat.stateTimer > 0) {
          const spd = 14; // 优雅慢步闲逛
          cat.x += (dx / d) * spd * dt;
          cat.y += (dy / d) * spd * dt;
          cat.dir = dx >= 0 ? 1 : -1;
        } else {
          if (cat.pendingAction === 'eat') {
            this._enterEatOrBeg(cat);
          } else if (cat.pendingAction === 'poop') {
            cat.state = 'poop';
            cat.stateTimer = 2.8;
            cat.z = 0;
            this._setBubble(cat, 'poop', 2.8);
          } else {
            cat.state = 'sit';
            cat.stateTimer = rand(6.5, 12.0);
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
          const spd = 56;
          cat.x += (dx / d) * spd * dt;
          cat.y += (dy / d) * spd * dt;
          cat.dir = dx >= 0 ? 1 : -1;
        } else {
          cat.zoomWaypoints -= 1;
          if (cat.zoomWaypoints > 0 && cat.energy > 22) {
            this._pickZoomTarget(cat);
          } else {
            // 跑酷收尾：50% 概率帅气跳上沙发或猫爬架高台歇息（不再在高处带着 Z 轴满地滑行！）
            if (Math.random() < 0.5) {
              const high = pick([C.SPOTS.sofaLeft, C.SPOTS.treeMid, C.SPOTS.windowSill]);
              if (!this._isSpotOccupied(high.id, cat.id)) {
                this._startJump(cat, high, 'sit', 22, high.id);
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
        cat.dir = 1;
        if (Math.random() < 0.14) {
          this.particles.push({
            type: 'kibble',
            x: cat.x + 11,
            y: cat.y + 4,
            vx: rand(-8, 10),
            vy: rand(-14, -4),
            life: 0.3,
            color: '#8d5524',
          });
        }
        if (this.food <= 0) {
          this._enterEatOrBeg(cat);
        } else if (cat.hunger >= 95) {
          this._setBubble(cat, 'heart', 1.6);
          cat.state = 'sit';
          cat.stateTimer = 2.5;
          this._notifyUI();
        }
        return;
      }

      if (cat.state === 'beg') {
        cat.stateTimer -= dt;
        if (this.food > 0) {
          this._enterEatOrBeg(cat);
          return;
        }
        if (cat.stateTimer <= 0) {
          this._setBubble(cat, 'hungry', 2.4);
          Audio.meow(cat.pitch * 0.95);
          cat.stateTimer = 5.5;
        }
        return;
      }

      if (cat.state === 'poop') {
        cat.stateTimer -= dt;
        if (cat.stateTimer <= 0) {
          cat.bladder = 0;
          cat.mood = clamp(cat.mood + 10, 0, 100);
          const lb = C.SPOTS.litterBox;
          if (this.poops.length < C.MAX_POOPS) {
            this.poops.push({
              id: `poop_${Date.now()}_${Math.floor(Math.random() * 999)}`,
              x: lb.x + rand(-4, 11),
              y: lb.y + rand(2, 8),
            });
          }
          // 拉完屎开心跑出猫砂盆（真实猫拉完屎就会狂喜冲出去！）
          this._startJump(cat, {
            x: clamp(lb.x - 24 + rand(-10, 8), 20, 96),
            y: clamp(lb.y - 12 + rand(-8, 8), 112, 178),
            z: 0,
          }, 'sit', 14);
          this.save();
          this._notifyUI();
        }
        return;
      }

      if (cat.state === 'sleep') {
        cat.stateTimer -= dt;
        if (cat.energy >= 96 || cat.stateTimer <= 0) {
          cat.state = 'sit';
          cat.stateTimer = rand(2.0, 3.8);
        }
        return;
      }

      if (cat.state === 'sit') {
        cat.stateTimer -= dt;
        if (cat.stateTimer <= 0) {
          this._chooseNextAction(cat);
        }
      }
    }

    _enterEatOrBeg(cat) {
      cat.pendingAction = null;
      if (this.food > 0) {
        cat.state = 'eat';
        cat.dir = 1;
        Audio.kibble();
      } else {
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
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);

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

      // 更新每只猫
      for (const cat of this.cats) {
        this._updateCat(cat, dt);
      }

      // 更新正在进行的打架烟雾团
      if (this.activeFight) {
        const f = this.activeFight;
        f.timer -= dt;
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
          // 没劝架，自己打完气鼓鼓分开
          const { x, y, catA, catB } = f;
          this.activeFight = null;
          catA.mood = clamp(catA.mood - 12, 0, 100);
          catB.mood = clamp(catB.mood - 12, 0, 100);
          this._startJump(catA, { x: clamp(x - 22, 16, 120), y: clamp(y, 108, 182), z: 0 }, 'sit', 14);
          this._startJump(catB, { x: clamp(x + 22, 16, 120), y: clamp(y, 108, 182), z: 0 }, 'sit', 14);
          this._notifyUI();
        }
      } else {
        // 检测两只猫在地板靠近时偶发打架
        this.fightCooldown -= dt;
        if (this.fightCooldown <= 0 && this.cats.length >= 2) {
          const floorCats = this.cats.filter(
            (c) => c.z < 2 && (c.state === 'wander' || c.state === 'sit' || c.state === 'zoomies')
          );
          if (floorCats.length >= 2) {
            for (let i = 0; i < floorCats.length; i++) {
              for (let j = i + 1; j < floorCats.length; j++) {
                const a = floorCats[i], b = floorCats[j];
                if (dist(a.x, a.y, b.x, b.y) < 20) {
                  const chance = 0.18 * ((a.statsMod.fightChance + b.statsMod.fightChance) / 2);
                  if (Math.random() < chance) {
                    this._startFight(a, b);
                  } else {
                    this.fightCooldown = 25;
                  }
                  break;
                }
              }
              if (this.activeFight) break;
            }
          }
        }
      }

      // 便便偶尔飘出像素臭气粒子
      if (this.poops.length > 0 && Math.random() < 0.08 * this.poops.length) {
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
  }

  PixelCat.GameEngine = GameEngine;
})(window);
