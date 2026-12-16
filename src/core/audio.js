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

    click() {
      this._tone(680, 520, 0.035, 'triangle', 0.04, 0);
    },
  };

  PixelCat.Audio = AudioEngine;
})(window);
