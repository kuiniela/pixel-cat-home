(function (global) {
  const PixelCat = (global.PixelCat = global.PixelCat || {});

  /**
   * 纯代码程序化 8-bit 治愈音效引擎（基于 Web Audio API，零外部音频文件）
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

    meow(pitch = 1.0) {
      // 可爱上扬再微微下落的喵叫
      const base = 620 * pitch;
      this._tone(base, base * 1.28, 0.11, 'triangle', 0.08, 0);
      this._tone(base * 1.28, base * 0.88, 0.16, 'triangle', 0.07, 0.09);
    },

    purr() {
      this._tone(115, 130, 0.09, 'sine', 0.06, 0);
      this._tone(125, 105, 0.11, 'sine', 0.05, 0.08);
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
      const dur = 0.18;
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
      filter.frequency.value = 2600;
      const gain = ctx.createGain();
      gain.gain.value = 0.08;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    },

    click() {
      this._tone(680, 520, 0.035, 'triangle', 0.04, 0);
    },
  };

  PixelCat.Audio = AudioEngine;
})(window);
