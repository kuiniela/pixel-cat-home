(function (global) {
  const PixelCat = (global.PixelCat = global.PixelCat || {});

  /**
   * 纯代码程序化 8-bit 治愈音效引擎（Web Audio API）
   * V0.4 升级：支持不同猫咪声线 pitch + 按心情动态变化叫声（开心/饿了/应激/生气/见鸟咔咔叫）
   */
  const AudioEngine = {
    ctx: null,
    muted: false,

    _ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    },

    _tone(freqStart, freqEnd, dur, type = 'triangle', vol = 0.08, delay = 0) {
      const ctx = this._ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },

    /**
     * 按猫咪音高(pitch)与心情(moodType)发出不同叫声：
     * - happy: 开心软糯短喵
     * - hungry: 饿了/口渴拉长撒娇抗议喵
     * - stress: 新猫应激委屈颤音小奶喵
     * - angry: 生气低沉警告呜呜声
     */
    meow(pitch = 1.0, moodType = 'happy') {
      const base = 600 * pitch;
      if (moodType === 'hungry') {
        this._tone(base * 0.85, base * 1.18, 0.16, 'sawtooth', 0.035, 0);
        this._tone(base * 1.18, base * 0.72, 0.28, 'triangle', 0.075, 0.14);
      } else if (moodType === 'stress') {
        this._tone(base * 1.38, base * 1.56, 0.09, 'sine', 0.055, 0);
        this._tone(base * 1.48, base * 1.25, 0.13, 'sine', 0.05, 0.1);
      } else if (moodType === 'angry') {
        this._tone(base * 0.42, base * 0.28, 0.2, 'sawtooth', 0.05, 0);
        this.hiss();
      } else {
        this._tone(base, base * 1.3, 0.1, 'triangle', 0.08, 0);
        this._tone(base * 1.3, base * 0.92, 0.14, 'triangle', 0.065, 0.085);
      }
    },

    /** 看到窗外飞鸟时真实的“咔咔咔”短促猎鸟叫声 */
    chatter(pitch = 1.0) {
      const f = 820 * pitch;
      for (let i = 0; i < 3; i++) {
        this._tone(f, f * 0.72, 0.045, 'square', 0.035, i * 0.075);
      }
    },

    /** 打架前弓背对峙的经典拖长低沉“老吴——！”叫声 */
    laowu(pitch = 1.0) {
      const ctx = this._ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const base = 225 * pitch;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.linearRampToValueAtTime(base * 1.48, now + 0.16);
      osc.frequency.linearRampToValueAtTime(base * 1.12, now + 0.34);
      osc.frequency.linearRampToValueAtTime(base * 0.78, now + 0.62);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.67);
    },

    /** 中场停战“嚼口香糖回血”轻微吧唧声 */
    chew() {
      this._tone(320, 420, 0.045, 'sine', 0.035, 0);
      this._tone(360, 290, 0.045, 'sine', 0.03, 0.12);
    },

    purr() {
      this._tone(115, 132, 0.09, 'sine', 0.06, 0);
      this._tone(128, 105, 0.11, 'sine', 0.05, 0.08);
    },

    brush() {
      this._tone(520, 740, 0.07, 'sine', 0.045, 0);
      this._tone(640, 880, 0.08, 'sine', 0.04, 0.07);
    },

    water() {
      this._tone(480, 720, 0.05, 'sine', 0.045, 0);
      this._tone(560, 820, 0.05, 'sine', 0.04, 0.09);
    },

    boxOpen() {
      this._tone(523.2, 523.2, 0.08, 'triangle', 0.07, 0);
      this._tone(659.2, 659.2, 0.08, 'triangle', 0.07, 0.08);
      this._tone(783.9, 1046.5, 0.18, 'triangle', 0.08, 0.16);
    },

    coin() {
      this._tone(987.7, 987.7, 0.08, 'square', 0.045, 0);
      this._tone(1318.5, 1318.5, 0.16, 'square', 0.045, 0.07);
    },

    jump() {
      this._tone(260, 560, 0.13, 'triangle', 0.055, 0);
    },

    kibble() {
      for (let i = 0; i < 4; i++) {
        this._tone(420 + i * 70, 320, 0.045, 'square', 0.035, i * 0.045);
      }
    },

    scoop() {
      this._tone(523.2, 659.2, 0.08, 'triangle', 0.06, 0);
      this._tone(783.9, 1046.5, 0.12, 'triangle', 0.06, 0.07);
    },

    zoomie() {
      this._tone(440, 660, 0.07, 'square', 0.04, 0);
      this._tone(660, 880, 0.07, 'square', 0.04, 0.06);
      this._tone(880, 1174, 0.1, 'square', 0.04, 0.12);
    },

    hiss() {
      const ctx = this._ensure();
      if (!ctx) return;
      const dur = 0.24;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2800;
      const gain = ctx.createGain();
      gain.gain.value = 0.09;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    },

    /** 电动小老鼠吱吱声 */
    squeak() {
      this._tone(1250, 1780, 0.055, 'sine', 0.04, 0);
      this._tone(1650, 1180, 0.055, 'sine', 0.035, 0.06);
    },

    /** 水杯被猫推下桌子的“啪哒”声 */
    cupDrop() {
      this._tone(540, 210, 0.09, 'triangle', 0.07, 0);
      this._tone(310, 140, 0.12, 'square', 0.04, 0.07);
    },

    /** 猫咪感冒打喷嚏 / 吐毛球干呕声 */
    sneeze() {
      this._tone(780, 320, 0.09, 'sawtooth', 0.04, 0);
      this.hiss();
    },

    /** 站立抓挠沙发/猫爬架的沙沙磨爪声 */
    scratch() {
      this._tone(240, 170, 0.055, 'sawtooth', 0.032, 0);
      this._tone(290, 190, 0.055, 'sawtooth', 0.028, 0.07);
    },

    /** 🎹 踩上迷你像素钢琴时随机弹奏治愈 8-bit 音符（C大调五声音阶） */
    pianoNote(idx = null) {
      const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const f = notes[idx != null ? (Math.abs(idx) % notes.length) : Math.floor(Math.random() * notes.length)];
      this._tone(f, f * 1.002, 0.24, 'triangle', 0.075, 0);
      this._tone(f * 2, f * 2, 0.09, 'sine', 0.025, 0);
    },

    /** 🎹 V0.8.8 交互式完整八度像素钢琴键（0..12 对应 C4~C5 全部 13 个黑白键，温暖电钢泛音！） */
    pianoKey(semitone = 0) {
      // C4(261.63) -> C5(523.25) 标准十二平均律
      const idx = Math.max(0, Math.min(12, Math.round(semitone)));
      const freq = 261.6256 * Math.pow(2, idx / 12);
      this._tone(freq, freq * 1.001, 0.42, 'triangle', 0.09, 0);
      this._tone(freq * 2, freq * 2, 0.22, 'sine', 0.032, 0);
      this._tone(freq * 3, freq * 3, 0.08, 'sine', 0.012, 0);
    },

    /** 😉 凯蒂猫抛 Wink 媚眼星光叮铃声 */
    wink() {
      this._tone(1046.5, 1318.5, 0.07, 'sine', 0.055, 0);
      this._tone(1568.0, 2093.0, 0.11, 'triangle', 0.05, 0.065);
    },

    /** 🥊 猫咪打架锁喉抱摔 + 后腿高频蹬击闷咚连击声 */
    grapple() {
      this._tone(160, 95, 0.055, 'triangle', 0.065, 0);
      this._tone(190, 110, 0.055, 'triangle', 0.06, 0.08);
      this._tone(155, 90, 0.06, 'triangle', 0.065, 0.16);
    },

    /** 🧣 给猫猫穿戴套装/围巾时的闪亮换装音效 */
    equipOutfit() {
      this._tone(587.3, 880.0, 0.07, 'triangle', 0.06, 0);
      this._tone(880.0, 1174.6, 0.09, 'triangle', 0.065, 0.065);
      this._tone(1174.6, 1568.0, 0.14, 'sine', 0.055, 0.13);
    },

    /** 🪨 给猫砂盆倒新豆腐猫砂时的颗粒落砂沙沙声 */
    litterPour() {
      const ctx = this._ensure();
      if (!ctx) return;
      const dur = 0.28;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        const env = Math.sin((i / bufSize) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.7;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      const gain = ctx.createGain();
      gain.gain.value = 0.08;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    },

    /** 🛠️ 装修拖拽落位 / 购买新家具落地木质咚声 */
    furnPlace() {
      this._tone(210, 120, 0.085, 'triangle', 0.075, 0);
      this._tone(420, 520, 0.065, 'sine', 0.04, 0.055);
    },

    /** 🏥 生病喂药/医院康复归家的治愈小琶音 */
    vetHeal() {
      this._tone(523.25, 523.25, 0.08, 'triangle', 0.065, 0);
      this._tone(659.25, 659.25, 0.08, 'triangle', 0.065, 0.075);
      this._tone(783.99, 783.99, 0.08, 'triangle', 0.065, 0.15);
      this._tone(1046.5, 1046.5, 0.22, 'triangle', 0.075, 0.225);
    },

    /** 🌱 猫咪啃嫩绿猫草盆栽的清脆咔嚓咀嚼声 */
    grassCrunch() {
      this._tone(620, 380, 0.045, 'square', 0.03, 0);
      this._tone(710, 420, 0.05, 'square', 0.028, 0.075);
    },

    /** 🪲 猫咪咔嚓咬食小零食/小虫子的咀嚼声 */
    eat() {
      this.grassCrunch();
    },

    /** 📂 展开/收起左侧功能抽屉清脆轻弹声 */
    drawerToggle(open = true) {
      this._tone(open ? 440 : 620, open ? 660 : 420, 0.055, 'triangle', 0.045, 0);
    },

    /** 📺 复古像素电视切换频道轻微咔哒声 */
    tvSwitch() {
      this._tone(920, 460, 0.04, 'square', 0.03, 0);
      this._tone(540, 720, 0.05, 'triangle', 0.035, 0.045);
    },

    /** 📸 萌宠抓拍相机快门咔嚓 + 闪光亮音 */
    cameraShutter() {
      this._tone(1200, 320, 0.04, 'square', 0.055, 0);
      this._tone(880, 260, 0.045, 'square', 0.045, 0.06);
      this._tone(1046.5, 1568.0, 0.14, 'triangle', 0.055, 0.12);
    },

    /** 🍼 新生小奶猫软糯高音小奶喵 */
    kittenMeow() {
      this._tone(960, 1280, 0.08, 'sine', 0.06, 0);
      this._tone(1240, 1020, 0.11, 'triangle', 0.055, 0.075);
    },

    /** 🎉 猫咪喜得小奶猫温馨庆祝铃音 */
    birthChime() {
      this._tone(523.25, 523.25, 0.09, 'triangle', 0.07, 0);
      this._tone(659.25, 659.25, 0.09, 'triangle', 0.07, 0.08);
      this._tone(783.99, 783.99, 0.09, 'triangle', 0.07, 0.16);
      this._tone(1046.5, 1318.5, 0.22, 'sine', 0.075, 0.24);
    },

    /** 🩺 宠物医院体检/驱虫/疫苗完成清脆提示音 */
    vetCheck() {
      this._tone(660, 880, 0.07, 'sine', 0.055, 0);
      this._tone(880, 1174.6, 0.14, 'triangle', 0.06, 0.075);
    },

    /** 👅 深度喂猫条/舔舐柔滑吧唧声 */
    lick() {
      this._tone(420, 620, 0.055, 'sine', 0.045, 0);
      this._tone(580, 390, 0.05, 'triangle', 0.035, 0.048);
    },

    /** 🍡 轻挤猫条铝箔袋软弹声 */
    squeeze() {
      this._tone(240, 340, 0.06, 'sine', 0.035, 0);
    },

    /** ✂️ 沿虚线撕开猫条铝箔袋清脆「刺啦」声 */
    tear() {
      this._tone(1400, 760, 0.045, 'sawtooth', 0.032, 0);
      this._tone(1100, 520, 0.055, 'square', 0.028, 0.035);
      this._tone(880, 1320, 0.07, 'triangle', 0.04, 0.08);
    },

    /** 💢 摸到禁区飞机耳轻咬警告音 */
    playBite(pitch = 1.0) {
      const f = 320 * pitch;
      this._tone(f * 1.1, f * 0.55, 0.11, 'sawtooth', 0.05, 0);
      this._tone(f * 0.7, f * 0.45, 0.12, 'triangle', 0.045, 0.08);
    },

    /** ✨ 深度护理完成璀璨满星铃音 */
    careComplete() {
      this._tone(587.33, 587.33, 0.08, 'triangle', 0.065, 0);
      this._tone(739.99, 739.99, 0.08, 'triangle', 0.065, 0.075);
      this._tone(880.0, 880.0, 0.09, 'triangle', 0.07, 0.15);
      this._tone(1174.66, 1479.98, 0.22, 'sine', 0.075, 0.23);
    },

    click() {
      this._tone(680, 520, 0.035, 'triangle', 0.04, 0);
    },
  };

  PixelCat.Audio = AudioEngine;
})(window);
