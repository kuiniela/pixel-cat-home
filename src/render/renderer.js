(function (global) {
  const PixelCat = (global.PixelCat = global.PixelCat || {});
  const C = PixelCat.Config;

  class PixelRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.W = C.WIDTH;
      this.H = C.HEIGHT;

      // 离屏精灵缓冲：为所有猫猫姿势自动生成清晰锐利的 1px 经典像素黑边（绝不误描阴影与气泡！）
      this._bufW = 48;
      this._bufH = 48;
      this._bufPadX = 16;
      this._bufPadY = 18;
      this._catBuf = document.createElement('canvas');
      this._catBuf.width = this._bufW;
      this._catBuf.height = this._bufH;
      this._catCtx = this._catBuf.getContext('2d');
      this._catCtx.imageSmoothingEnabled = false;

      this._maskBuf = document.createElement('canvas');
      this._maskBuf.width = this._bufW;
      this._maskBuf.height = this._bufH;
      this._maskCtx = this._maskBuf.getContext('2d');
      this._maskCtx.imageSmoothingEnabled = false;

      this._targetCtx = null;
      this._bufOx = 0;
      this._bufOy = 0;
      this._deferredEffects = [];
    }

    px(x, y, w, h, color) {
      if (this._targetCtx) {
        this._targetCtx.fillStyle = color;
        this._targetCtx.fillRect(Math.round(x) - this._bufOx, Math.round(y) - this._bufOy, Math.round(w), Math.round(h));
        return;
      }
      this.ctx.fillStyle = color;
      this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }

    _beginCatBuffer(gx, oy, dirtiness = 0, wetness = 0) {
      this._catCtx.clearRect(0, 0, this._bufW, this._bufH);
      this._bufOx = Math.round(gx) - this._bufPadX;
      this._bufOy = Math.round(oy) - this._bufPadY;
      this._bufDirtiness = Number.isFinite(dirtiness) ? dirtiness : 0;
      this._bufWetness = Number.isFinite(wetness) ? wetness : 0;
      this._targetCtx = this._catCtx;
      this._deferredEffects = [];
    }

    _endCatBuffer(drawOutline = true) {
      this._targetCtx = null;
      const dx = this._bufOx;
      const dy = this._bufOy;
      const dirtyTh = (C.CARE && C.CARE.DIRT_VISUAL_THRESHOLD) || 30;
      if (this._bufDirtiness >= dirtyTh) {
        // 🛁 V0.9.1 脏污毛发轻微暗沉（source-atop 仅作用于猫体像素，绝不糊掉 1px 黑色像素描边！）
        const ratio = Math.min(1, (this._bufDirtiness - dirtyTh) / (100 - dirtyTh));
        const alpha = (0.10 + ratio * 0.17).toFixed(3);
        const c = this._catCtx;
        c.save();
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = `rgba(64, 52, 44, ${alpha})`;
        c.fillRect(0, 0, this._bufW, this._bufH);
        c.restore();
      }
      if (drawOutline) {
        // 经典 1px 像素深炭黑 4 邻域十字描边（清晰分离同色猫与浅色家具，保持纯正像素锐利感！）
        const m = this._maskCtx;
        m.globalCompositeOperation = 'source-over';
        m.clearRect(0, 0, this._bufW, this._bufH);
        m.drawImage(this._catBuf, 0, 0);
        m.globalCompositeOperation = 'source-in';
        m.fillStyle = '#1a1412';
        m.fillRect(0, 0, this._bufW, this._bufH);
        m.globalCompositeOperation = 'source-over';

        this.ctx.drawImage(this._maskBuf, dx - 1, dy);
        this.ctx.drawImage(this._maskBuf, dx + 1, dy);
        this.ctx.drawImage(this._maskBuf, dx, dy - 1);
        this.ctx.drawImage(this._maskBuf, dx, dy + 1);
      }
      this.ctx.drawImage(this._catBuf, dx, dy);
      if (this._bufDirtiness >= 65) {
        // 较脏时猫身旁添 2 粒细小像素微尘点，一眼看出该洗香香啦
        this.px(dx + this._bufPadX + 1, dy + this._bufPadY + 2, 1, 1, 'rgba(122, 102, 86, 0.85)');
        this.px(dx + this._bufPadX + 10, dy + this._bufPadY + 5, 1, 1, 'rgba(104, 86, 72, 0.85)');
      }
      if (this._bufWetness >= 35) {
        // 淋湿时猫身旁透出细小蓝水滴
        const dropOff = Math.floor(Date.now() / 220) % 3;
        this.px(dx + this._bufPadX + 2, dy + this._bufPadY + 4 + dropOff, 1, 1, '#90e0ef');
        this.px(dx + this._bufPadX + 9, dy + this._bufPadY + 2 + ((dropOff + 1) % 3), 1, 1, '#48cae4');
      }
      this._bufDirtiness = 0;
      this._bufWetness = 0;
      if (this._deferredEffects.length > 0) {
        const list = this._deferredEffects;
        this._deferredEffects = [];
        for (const fn of list) fn();
      }
    }

    drawHeart(x, y, color = '#ff5e7e') {
      this.px(x + 1, y, 1, 1, color);
      this.px(x + 3, y, 1, 1, color);
      this.px(x, y + 1, 5, 1, color);
      this.px(x + 1, y + 2, 3, 1, color);
      this.px(x + 2, y + 3, 1, 1, color);
    }

    drawZ(x, y, color = '#fff3d6') {
      if (this._targetCtx) {
        this._deferredEffects.push(() => this.drawZ(x, y, color));
        return;
      }
      this.px(x, y, 3, 1, color);
      this.px(x + 1, y + 1, 1, 1, color);
      this.px(x, y + 2, 3, 1, color);
    }

    _parseRgb(col) {
      if (!col || typeof col !== 'string') return [0, 0, 0];
      const s = col.trim();
      if (s.startsWith('#')) {
        const hex = s.length === 4
          ? s[1] + s[1] + s[2] + s[2] + s[3] + s[3]
          : s.slice(1, 7);
        const n = parseInt(hex, 16);
        if (Number.isNaN(n)) return [0, 0, 0];
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      const m = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
      if (m) return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
      return [0, 0, 0];
    }

    _lerpColor(colA, colB, f) {
      const t = Math.max(0, Math.min(1, f));
      const [ar, ag, ab] = this._parseRgb(colA);
      const [br, bg, bb] = this._parseRgb(colB);
      const r = Math.round(ar * (1 - t) + br * t);
      const g = Math.round(ag * (1 - t) + bg * t);
      const bl = Math.round(ab * (1 - t) + bb * t);
      return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
    }

    drawBubble(x, y, type, t) {
      const bx = Math.round(x) - 1;
      const by = Math.round(y + Math.sin(t * 5) * 1.2);
      // 白色像素小气泡框 (13x9 高清排版)
      this.px(bx + 1, by, 11, 9, '#fffdf7');
      this.px(bx, by + 1, 13, 7, '#fffdf7');
      this.px(bx + 5, by + 9, 3, 1, '#fffdf7');
      this.px(bx + 6, by + 10, 1, 1, '#fffdf7');
      // 边框阴影
      this.px(bx + 1, by - 1, 11, 1, '#5a3d31');
      this.px(bx + 1, by + 9, 4, 1, '#5a3d31');
      this.px(bx + 8, by + 9, 4, 1, '#5a3d31');
      this.px(bx - 1, by + 1, 1, 7, '#5a3d31');
      this.px(bx + 13, by + 1, 1, 7, '#5a3d31');

      if (type === 'heart') {
        this.drawHeart(bx + 4, by + 2, '#ff5e7e');
      } else if (type === 'hungry') {
        // 🐟 V0.7.0 重绘：一眼认出的清晰小鱼干图标（金黄鱼身+黑眼+分叉鱼尾！）
        this.px(bx + 2, by + 3, 6, 3, '#f4a261');
        this.px(bx + 3, by + 2, 4, 5, '#f4a261');
        this.px(bx + 4, by + 2, 3, 1, '#ffd166');
        this.px(bx + 3, by + 3, 1, 1, '#2b211e');
        this.px(bx + 5, by + 4, 2, 1, '#c9712e');
        this.px(bx + 8, by + 3, 1, 3, '#c9712e');
        this.px(bx + 9, by + 2, 2, 2, '#e07a5f');
        this.px(bx + 9, by + 5, 2, 2, '#e07a5f');
      } else if (type === 'thirsty') {
        // 💧 经典大蓝水滴（居中饱满水滴+高光！）
        this.px(bx + 6, by + 1, 1, 1, '#48cae4');
        this.px(bx + 5, by + 2, 3, 1, '#48cae4');
        this.px(bx + 4, by + 3, 5, 2, '#00b4d8');
        this.px(bx + 4, by + 5, 5, 2, '#0077b6');
        this.px(bx + 5, by + 7, 3, 1, '#0077b6');
        this.px(bx + 5, by + 4, 1, 2, '#caf0f8');
      } else if (type === 'poop') {
        this.px(bx + 5, by + 2, 3, 1, '#8d5524');
        this.px(bx + 4, by + 3, 5, 2, '#7f4f24');
        this.px(bx + 3, by + 5, 7, 2, '#582f0e');
      } else if (type === 'bolt') {
        // ⚡ 真正像闪电的细长斜折经典闪电（清晰上下斜角+中段锐折+琥珀描边！）
        const y1 = '#ffea00', y2 = '#ffb703', ed = '#b45309';
        this.px(bx + 7, by + 1, 2, 1, y1); this.px(bx + 9, by + 1, 1, 1, ed);
        this.px(bx + 6, by + 2, 2, 1, y1); this.px(bx + 8, by + 2, 1, 1, ed);
        this.px(bx + 5, by + 3, 2, 1, y1); this.px(bx + 7, by + 3, 1, 1, y2);
        this.px(bx + 3, by + 4, 6, 1, y1); this.px(bx + 9, by + 4, 1, 1, ed);
        this.px(bx + 6, by + 5, 2, 1, y2); this.px(bx + 8, by + 5, 1, 1, ed);
        this.px(bx + 5, by + 6, 2, 1, y2); this.px(bx + 7, by + 6, 1, 1, ed);
        this.px(bx + 4, by + 7, 1, 1, y1); this.px(bx + 5, by + 7, 1, 1, ed);
      } else if (type === 'angry') {
        this.px(bx + 3, by + 2, 2, 1, '#e63946');
        this.px(bx + 8, by + 2, 2, 1, '#e63946');
        this.px(bx + 4, by + 3, 1, 2, '#e63946');
        this.px(bx + 8, by + 3, 1, 2, '#e63946');
        this.px(bx + 3, by + 6, 2, 1, '#e63946');
        this.px(bx + 8, by + 6, 2, 1, '#e63946');
        this.px(bx + 5, by + 4, 3, 1, '#ff5e7e');
      } else if (type === 'stress') {
        // 漫画风格高频颤抖波纹线（三道紫蓝锯齿颤抖线 + 左右高频抖动！）
        const j = Math.floor(t * 16) % 2;
        const c1 = '#3a506b', c2 = '#5e60ce';
        const cols = [bx + 3, bx + 6, bx + 9];
        for (let i = 0; i < cols.length; i++) {
          const cx = cols[i];
          const sh = (j + i) % 2;
          this.px(cx + sh,     by + 1, 1, 2, c1);
          this.px(cx + 1 - sh, by + 3, 1, 2, c2);
          this.px(cx + sh,     by + 5, 1, 2, c1);
        }
      } else if (type === 'cold') {
        // ❄️ 冰蓝小雪花
        this.px(bx + 6, by + 1, 1, 7, '#4cc9f0');
        this.px(bx + 3, by + 4, 7, 1, '#4cc9f0');
        this.px(bx + 5, by + 3, 3, 3, '#90e0ef');
      } else if (type === 'sick') {
        // ➕ 经典医疗红十字（鲜红主干 + 柔粉高光！）
        this.px(bx + 5, by + 1, 3, 7, '#e63946');
        this.px(bx + 3, by + 3, 7, 3, '#e63946');
        this.px(bx + 6, by + 2, 1, 5, '#ff758f');
      } else if (type === 'catnip') {
        // 🌿 猫薄荷吸嗨叶+星
        this.px(bx + 3, by + 2, 4, 4, '#52b788');
        this.px(bx + 4, by + 3, 2, 2, '#95d5b2');
        this.px(bx + 8, by + 4, 2, 2, '#ff8fab');
      } else if (type === 'milk') {
        // 🍼 奶瓶/小奶滴气泡（小奶猫吃奶专属！）
        this.px(bx + 5, by + 1, 3, 1, '#ffd166');
        this.px(bx + 4, by + 2, 5, 1, '#90e0ef');
        this.px(bx + 4, by + 3, 5, 5, '#ffffff');
        this.px(bx + 5, by + 4, 3, 3, '#e0f7fa');
        this.px(bx + 5, by + 3, 1, 4, '#90e0ef');
      } else if (type === 'teach') {
        // 💡 教学小灯泡（猫妈教砂盆 / 教捕猎专属！）
        this.px(bx + 5, by + 1, 3, 1, '#ffd166');
        this.px(bx + 4, by + 2, 5, 3, '#ffea00');
        this.px(bx + 5, by + 5, 3, 1, '#f4a261');
        this.px(bx + 5, by + 6, 3, 1, '#adb5bd');
        this.px(bx + 5, by + 2, 1, 2, '#ffffff');
      } else if (type === 'pregnant') {
        // 🤰 孕期双粉心暖光气泡
        this.drawHeart(bx + 4, by + 2, '#ff8fab');
        this.px(bx + 9, by + 1, 2, 2, '#ffd166');
      } else if (type === 'need_trim') {
        // ✂️ V0.9.1 指甲过长需求气泡（粉红手柄 + 银钢交叉剪刀刃）
        this.px(bx + 2, by + 1, 2, 2, '#ff5e7e');
        this.px(bx + 2, by + 5, 2, 2, '#ff5e7e');
        this.px(bx + 3, by + 2, 1, 1, '#fffdf7');
        this.px(bx + 3, by + 6, 1, 1, '#fffdf7');
        this.px(bx + 4, by + 3, 3, 2, '#6c757d');
        this.px(bx + 6, by + 3, 1, 1, '#ffd166'); // 枢轴钉
        this.px(bx + 7, by + 2, 3, 1, '#adb5bd');
        this.px(bx + 9, by + 1, 2, 1, '#dee2e6');
        this.px(bx + 7, by + 5, 3, 1, '#adb5bd');
        this.px(bx + 9, by + 6, 2, 1, '#dee2e6');
      } else if (type === 'need_bath') {
        // 🛁 V0.9.1 脏污洗澡需求气泡（3 颗灵动青白肥皂泡泡）
        const bob = Math.floor(t * 4) % 2;
        this.px(bx + 2, by + 3, 4, 4, '#48cae4');
        this.px(bx + 3, by + 4, 2, 2, '#caf0f8');
        this.px(bx + 3, by + 3, 1, 1, '#ffffff');
        this.px(bx + 7, by + 1 + bob, 3, 3, '#90e0ef');
        this.px(bx + 8, by + 1 + bob, 1, 1, '#ffffff');
        this.px(bx + 8, by + 5 - bob, 3, 3, '#48cae4');
        this.px(bx + 9, by + 6 - bob, 1, 1, '#ffffff');
      } else if (type === 'need_dry') {
        // 💧 V0.9.1 淋湿吹干需求气泡（双颤水滴 + 暖风提示）
        const dr = Math.floor(t * 5) % 2;
        this.px(bx + 4, by + 1 + dr, 1, 1, '#90e0ef');
        this.px(bx + 3, by + 2 + dr, 3, 3, '#00b4d8');
        this.px(bx + 4, by + 5 + dr, 1, 1, '#0077b6');
        this.px(bx + 3, by + 3 + dr, 1, 1, '#ffffff');
        this.px(bx + 8, by + 2 - dr, 1, 1, '#90e0ef');
        this.px(bx + 7, by + 3 - dr, 3, 3, '#48cae4');
        this.px(bx + 8, by + 6 - dr, 1, 1, '#0077b6');
        this.px(bx + 7, by + 4 - dr, 1, 1, '#ffffff');
      } else if (type === 'want_pet') {
        // 💗 V0.9.1 求摸摸撒娇气泡（脉冲粉心 + 双金星芒）
        const pulse = Math.floor(t * 4) % 2;
        this.drawHeart(bx + 4, by + 2, pulse ? '#ff4d6d' : '#ff758f');
        this.px(bx + 2, by + 1 + pulse, 1, 1, '#ffd166');
        this.px(bx + 10, by + 5 - pulse, 1, 1, '#ffd166');
      }
    }

    /** 🪟 V0.7.0 复用晴雨雪实时联动像素大窗户 + 自然规律单一日月运行轨迹 + 开关窗扇 + 5 款像素窗帘与开窗微风吹起特效！ */
    drawWindow(wx, game, t, hasBird = false) {
      const dl = game.getDaylightState ? game.getDaylightState() : { hour: 12, nightFactor: game.timeOfDay === 'night' ? 1 : 0, sunsetFactor: game.timeOfDay === 'sunset' ? 1 : 0, tod: game.timeOfDay };
      const tod = dl.tod;
      const hour = Number.isFinite(dl.hour) ? dl.hour : (tod === 'night' ? 23 : (tod === 'sunset' ? 18 : 12));
      const weather = game.weatherCondition || 'sunny';
      const worldW = game.getWorldWidth ? game.getWorldWidth() : this.W;
      const curtainClosed = Boolean(game.curtainClosed);
      const windowOpen = Boolean(game.windowOpen);
      const styleMap = C.CURTAIN_STYLES || {};
      const cStyle = styleMap[game.curtainStyle] || styleMap.linen_cream || {
        main: '#efe4cf', fold: '#d6c4a5', edge: '#b8a281', rod: '#7f5539', tie: '#c08552', accent: '#fffaf0', pattern: 'linen',
      };

      this.px(wx, 14, 46, 38, '#8d6e63');
      // 🌅 6 层细腻像素渐变天空（彻底告别三色死板色块！晴朗蓝天 / 吉卜力暖橙金黄昏 / 璀璨星空夜！）
      let dayBands = ['#76c2f0', '#8fd2f7', '#a8defb', '#c2ebff', '#d6f2ff', '#e5f7ff'];
      let nightBands = ['#111a30', '#182542', '#203156', '#283d68', '#314978', '#3a5485'];
      if (weather === 'hot') {
        dayBands = ['#f5b452', '#fbc466', '#ffd27d', '#ffe099', '#ffebb5', '#fff4cf'];
        nightBands = ['#1d2238', '#252c47', '#2f3757', '#3a4266', '#454d73', '#505880'];
      } else if (weather === 'cloudy') {
        dayBands = ['#8fa5b5', '#9cb1c0', '#a9bdcb', '#b8cad6', '#c7d6e0', '#d5e1e9'];
        nightBands = ['#1b2536', '#222f43', '#293950', '#31435d', '#3a4d6a', '#435776'];
      } else if (weather === 'rain') {
        dayBands = ['#667e92', '#738c9f', '#8099ac', '#8ea6b9', '#9cb3c5', '#aabfd0'];
        nightBands = ['#141d2b', '#1b2638', '#223045', '#2a3a52', '#32445e', '#3a4e6b'];
      } else if (weather === 'snow') {
        dayBands = ['#a8c3d9', '#b6cfe3', '#c5dbed', '#d3e6f5', '#e1f0fa', '#eef7ff'];
        nightBands = ['#1e2c40', '#26374f', '#2f435e', '#384f6e', '#425b7d', '#4c678c'];
      } else if (weather === 'storm') {
        dayBands = ['#313b4d', '#3a465b', '#445269', '#4f5e77', '#5a6a85', '#657692'];
        nightBands = ['#131824', '#192030', '#20293d', '#27324a', '#2e3b56', '#364463'];
      }
      const winIdx = wx < 120 ? 0 : (wx < 220 ? 1 : 2);
      const maxWinIdx = worldW >= 336 ? 2 : (worldW >= 240 ? 1 : 0);
      const sunsetBands = ['#d85d4d', '#ea7b52', '#f49959', '#f9b965', '#ffd478', '#ffe9a8'];
      const antiSunsetBands = ['#6a6494', '#8f7ba6', '#c48ea0', '#e3a598', '#f3c59e', '#fce0b6'];
      const bandYs = [16, 22, 28, 34, 40, 45];
      const bandHs = [6, 6, 6, 6, 5, 5];
      const computedSky = [];
      for (let bi = 0; bi < 6; bi++) {
        let c = this._lerpColor(dayBands[bi], nightBands[bi], dl.nightFactor);
        if (dl.sunsetFactor > 0.04 && (weather === 'sunny' || weather === 'hot' || weather === 'cloudy')) {
          const sf = Math.min(1, dl.sunsetFactor);
          const duskFade = dl.nightFactor > 0.42 ? Math.min(1, (dl.nightFactor - 0.42) / 0.58) : 0;
          // 🧭 不同窗户呈现真实方位视角：日出东窗最炽金、西窗淡紫霞；黄昏西窗最炽橙金、东窗温柔紫粉背霞！
          let dirStrength = 1.0;
          if (maxWinIdx > 0) {
            const isMorning = hour < 12;
            const facingSun = isMorning ? (1 - winIdx / maxWinIdx) : (winIdx / maxWinIdx);
            dirStrength = 0.52 + facingSun * 0.48;
          }
          const targetBand = (maxWinIdx > 0 && dirStrength < 0.72) ? antiSunsetBands[bi] : sunsetBands[bi];
          const sunsetMix = sf * (1 - duskFade * 0.85) * (weather === 'cloudy' ? 0.65 : 0.96) * dirStrength;
          c = this._lerpColor(c, targetBand, sunsetMix);
        }
        computedSky.push(c);
        this.px(wx + 2, bandYs[bi], 42, bandHs[bi], c);
      }
      const skyTop = computedSky[0];
      const skyMid = computedSky[2];
      const skyLow = computedSky[4];

      // 🌞🌙 自然规律全屋单一日月轨迹（绝不同时出现太阳和月亮，也绝不多个窗户同时重复看到太阳/月亮！）
      const spanLeft = 52;
      const spanRight = worldW >= 336 ? 306 : (worldW >= 240 ? 210 : 90);
      const spanW = Math.max(24, spanRight - spanLeft);
      const clearForAstro = weather !== 'rain' && weather !== 'storm' && weather !== 'snow';

      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.rect(wx + 2, 16, 42, 34);
      this.ctx.clip();

      // 单一太阳（06:00 东窗升起 → 12:15 中窗中天 → 18:30 西窗西落；严格只在对应方位的那 1 扇窗可见！）
      if (clearForAstro && hour >= 6.0 && hour <= 18.5) {
        const sp = Math.max(0, Math.min(1, (hour - 6.0) / 12.5));
        const sunX = Math.round(spanLeft + sp * (spanW - 8));
        const sunY = Math.round(41 - Math.sin(sp * Math.PI) * 23);
        if (sunX >= wx - 8 && sunX <= wx + 46) {
          const isLowSun = sp < 0.16 || sp > 0.80 || game.timeMode === 'sunset';
          if (isLowSun) {
            this.px(sunX - 2, sunY - 1, 12, 10, 'rgba(255, 198, 102, 0.34)');
            this.px(sunX - 1, sunY, 10, 8, 'rgba(255, 166, 66, 0.55)');
          }
          const outerC = weather === 'hot' ? '#ff7b00' : (isLowSun ? '#ff9f1c' : (weather === 'cloudy' ? 'rgba(255,240,190,0.68)' : '#ffb703'));
          const innerC = weather === 'hot' ? '#ffe600' : (isLowSun ? '#ffe680' : (weather === 'cloudy' ? 'rgba(255,250,225,0.75)' : '#fff3b0'));
          this.px(sunX, sunY, 8, 8, outerC);
          this.px(sunX + 1, sunY + 1, 6, 6, innerC);
        }
      }

      // 单一弯月（19:00 东升 ~ 00:15 午夜中天 ~ 05:30 西落）+ 每扇窗各自独立闪烁的远方星空
      if (dl.nightFactor >= 0.45 && clearForAstro) {
        const blink = Math.floor(t * 2 + wx * 0.07) % 2 === 0;
        const seed = (wx * 13) % 19;
        this.px(wx + 6 + (seed % 7), 20 + (seed % 5), 1, 1, blink ? '#ffffff' : '#a8dadc');
        this.px(wx + 18 + (seed % 9), 26 + ((seed * 3) % 7), 1, 1, blink ? '#a8dadc' : '#ffffff');
        if (dl.nightFactor >= 0.72) {
          this.px(wx + 31 + (seed % 6), 31 + ((seed * 2) % 6), 1, 1, '#ffffff');
          this.px(wx + 10 + ((seed * 5) % 8), 37, 1, 1, '#ffe6a7');
        }
        if (hour >= 19.0 || hour <= 5.5) {
          const mElapsed = hour >= 19.0 ? (hour - 19.0) : (hour + 5.0);
          const mp = Math.max(0, Math.min(1, mElapsed / 10.5));
          const moonX = Math.round(spanLeft + mp * (spanW - 6));
          const moonY = Math.round(40 - Math.sin(mp * Math.PI) * 21);
          if (moonX >= wx - 8 && moonX <= wx + 46) {
            const moonBg = moonY < 28 ? skyTop : (moonY < 39 ? skyMid : skyLow);
            this.px(moonX, moonY, 6, 6, '#ffe6a7');
            this.px(moonX + 2, moonY, 4, 4, moonBg);
          }
        }
      }

      if (weather === 'storm' && Math.floor(t * 7) % 23 === 0) {
        this.px(wx + 2, 16, 42, 34, 'rgba(255,255,230,0.45)');
        this.px(wx + 18, 17, 2, 8, '#fff7cc');
        this.px(wx + 16, 25, 4, 2, '#fff7cc');
        this.px(wx + 19, 27, 2, 9, '#fff7cc');
      }

      // ☁️ 蓬松像素双层云朵（黄昏镀上蜜桃金边！）
      if (dl.nightFactor < 0.58 || weather !== 'sunny') {
        const cx = wx + 4 + ((t * (weather === 'storm' ? 6 : 3) + wx * 0.1) % 28);
        let cloudC = (weather === 'rain' || weather === 'storm') ? '#5d6d7e' : weather === 'cloudy' ? '#d9e2ec' : '#fffdf7';
        let cloudRim = '#ffffff';
        if (dl.sunsetFactor > 0.08 && weather !== 'rain' && weather !== 'storm') {
          const sm = Math.min(1, dl.sunsetFactor);
          cloudC = this._lerpColor(cloudC, '#ffcaa0', sm * 0.82);
          cloudRim = '#fff1c9';
        }
        if (dl.nightFactor > 0.38) {
          cloudC = this._lerpColor(cloudC, '#6c7a96', (dl.nightFactor - 0.38) * 0.9);
          cloudRim = cloudC;
        }
        this.px(cx, 21, 11, 3, cloudC);
        this.px(cx + 2, 19, 6, 2, cloudC);
        if (dl.sunsetFactor > 0.12 && weather !== 'rain' && weather !== 'storm') {
          this.px(cx + 1, 23, 9, 1, cloudRim);
        }
        // 第二朵远景小云
        const cx2 = wx + 22 - ((t * 1.8 + wx * 0.05) % 18);
        this.px(cx2, 31, 7, 2, cloudC);
      }

      // 🌳 不同窗户专属远景剪影（东窗：远山与小屋屋檐；中窗：公园连绵树冠；西窗：湖面反光与高松林！）
      if (weather === 'snow') {
        this.px(wx + 2, 46, 42, 4, '#e2f1ff');
        this.px(wx + 5, 44, 10, 3, '#f1f8ff');
        this.px(wx + 29, 44, 11, 3, '#cbe2f5');
      } else {
        const isSunsetScene = dl.sunsetFactor > 0.25 && dl.nightFactor < 0.65;
        let treeBase = dl.nightFactor >= 0.65 ? '#16243b' : (isSunsetScene ? '#6f4538' : '#52b788');
        let treeTop = dl.nightFactor >= 0.65 ? '#1e3150' : (isSunsetScene ? '#8a5642' : '#40916c');
        if (weather === 'rain' || weather === 'storm') {
          treeBase = dl.nightFactor >= 0.6 ? '#142030' : '#3d6e5c';
          treeTop = dl.nightFactor >= 0.6 ? '#1b2a3d' : '#2f5748';
        }
        if (winIdx === 0) {
          // 东窗：远山丘陵 + 温暖小镇小红屋檐 + 树冠
          this.px(wx + 2, 46, 42, 4, treeBase);
          this.px(wx + 5, 43, 9, 4, treeTop);
          this.px(wx + 7, 42, 5, 2, treeTop);
          this.px(wx + 18, 44, 7, 4, dl.nightFactor >= 0.65 ? '#26344f' : '#d8c3a5');
          this.px(wx + 17, 43, 9, 2, dl.nightFactor >= 0.65 ? '#3d2c3e' : '#c85a3a');
          if (dl.nightFactor >= 0.55) this.px(wx + 20, 46, 2, 2, '#ffd166'); // 夜晚远屋小暖灯
          this.px(wx + 29, 44, 10, 3, treeTop);
          if (isSunsetScene && weather !== 'rain' && weather !== 'storm') this.px(wx + 7, 42, 5, 1, '#f4a261');
        } else if (winIdx === 1) {
          // 中窗：宽阔公园起伏树海
          this.px(wx + 2, 46, 42, 4, treeBase);
          this.px(wx + 4, 43, 12, 4, treeTop);
          this.px(wx + 18, 42, 11, 5, treeTop);
          this.px(wx + 31, 44, 11, 3, treeBase);
          if (isSunsetScene && weather !== 'rain' && weather !== 'storm') this.px(wx + 20, 42, 7, 1, '#f4a261');
        } else {
          // 西窗：平静湖面晚霞倒影 + 高挑松柏林
          const lakeC = dl.nightFactor >= 0.65 ? '#1b3152' : (isSunsetScene ? '#f4a261' : '#74c0fc');
          this.px(wx + 2, 47, 42, 3, lakeC);
          this.px(wx + 12, 48, 16, 1, isSunsetScene ? '#ffe680' : '#caf0f8');
          this.px(wx + 3, 42, 4, 6, treeTop); this.px(wx + 4, 40, 2, 2, treeTop);
          this.px(wx + 8, 44, 5, 4, treeBase);
          this.px(wx + 34, 41, 4, 7, treeTop); this.px(wx + 35, 39, 2, 2, treeTop);
          this.px(wx + 39, 43, 4, 5, treeBase);
        }
      }

      if (weather === 'rain' || weather === 'storm') {
        const dropCount = weather === 'storm' ? 14 : 9;
        for (let i = 0; i < dropCount; i++) {
          const rx = wx + 3 + ((i * 7 + Math.floor(t * 14)) % 40);
          const ry = 17 + ((i * 11 + Math.floor(t * 36)) % 31);
          this.px(rx, ry, 1, 3, '#cde8ff');
        }
      } else if (weather === 'snow') {
        for (let i = 0; i < 12; i++) {
          const sx = wx + 3 + ((i * 9 + Math.round(Math.sin(t * 2 + i) * 3) + 40) % 40);
          const sy = 17 + ((i * 7 + Math.floor(t * 11)) % 31);
          this.px(sx, sy, 1, 1, '#ffffff');
        }
      }
      if (hasBird && !curtainClosed && game.windowBird) {
        const b = game.windowBird;
        const wing = Math.floor(t * 12) % 2;
        this.px(b.x, b.y, 4, 2, b.color);
        this.px(b.x + 1, b.y - 1 + wing * 2, 2, 1, '#ffffff');
        this.px(b.dir > 0 ? b.x + 4 : b.x - 1, b.y, 1, 1, '#ffd166');
      }
      this.ctx.restore();

      // 窗扇开关状态：推开窗时两侧立起半透窗扇 + 飘进微风丝；关窗时显示经典十字窗框 + 小银把手！
      if (windowOpen) {
        this.px(wx + 2, 16, 6, 34, '#7f5539');
        this.px(wx + 3, 18, 4, 30, 'rgba(218, 242, 255, 0.50)');
        this.px(wx + 38, 16, 6, 34, '#7f5539');
        this.px(wx + 39, 18, 4, 30, 'rgba(218, 242, 255, 0.50)');
        if (!curtainClosed) {
          const bOff = Math.floor(t * 12 + wx) % 14;
          this.px(wx + 12 + (bOff % 10), 28, 6, 1, 'rgba(255,255,255,0.62)');
          this.px(wx + 20 + ((bOff + 5) % 10), 37, 5, 1, 'rgba(202,240,248,0.62)');
        }
      } else {
        this.px(wx + 22, 16, 2, 34, '#8d6e63');
        this.px(wx + 2, 32, 42, 2, '#8d6e63');
        this.px(wx + 22, 35, 2, 3, '#e9ecef');
      }

      // 🛡️ 5 款独立高透封窗纱网（普通 A/C + 高清金刚网 A/B/C，C 款支持长按自由推拉开大/开小！）
      const sMeta = game.getScreenMeta ? game.getScreenMeta() : { tier: 'none', style: 'none' };
      if (sMeta && sMeta.tier !== 'none') {
        const sx0 = windowOpen ? (wx + 8) : (wx + 2);
        const sw0 = windowOpen ? 30 : 42;
        const sy0 = 16;
        const sh0 = 34;
        const isSteel = sMeta.tier === 'steel';
        const isTorn = !isSteel && game.isNylonScreenTorn && game.isNylonScreenTorn();
        const ctx = this.ctx;

        if (sMeta.style === 'A') {
          // ⭐ A 款：精致材质副框 + 四边 5px 渐隐微网 + 锁扣/底部拉手（中心 95% 彻底通透！）
          const frameOuter = isSteel ? '#5c677d' : '#ede4d5';
          this.px(sx0, sy0, sw0, 1, frameOuter);
          this.px(sx0, sy0 + sh0 - 1, sw0, 1, frameOuter);
          this.px(sx0, sy0, 1, sh0, frameOuter);
          this.px(sx0 + sw0 - 1, sy0, 1, sh0, frameOuter);
          ctx.save();
          ctx.strokeStyle = isSteel ? 'rgba(226,242,255,0.55)' : 'rgba(255,250,240,0.52)';
          ctx.lineWidth = 0.45;
          ctx.strokeRect(sx0 + 1.25, sy0 + 1.25, sw0 - 2.5, sh0 - 2.5);
          ctx.strokeStyle = isSteel ? 'rgba(210,234,255,0.22)' : 'rgba(255,250,240,0.20)';
          ctx.lineWidth = 0.25;
          ctx.beginPath();
          const step = isSteel ? 3 : 4;
          for (let gx0 = sx0 + 3; gx0 < sx0 + sw0 - 2; gx0 += step) {
            ctx.moveTo(gx0, sy0 + 1.5); ctx.lineTo(gx0, sy0 + 5.5);
            ctx.moveTo(gx0, sy0 + sh0 - 5.5); ctx.lineTo(gx0, sy0 + sh0 - 1.5);
          }
          for (let gy0 = sy0 + 3; gy0 < sy0 + sh0 - 2; gy0 += step) {
            ctx.moveTo(sx0 + 1.5, gy0); ctx.lineTo(sx0 + 5.5, gy0);
            ctx.moveTo(sx0 + sw0 - 5.5, gy0); ctx.lineTo(sx0 + sw0 - 1.5, gy0);
          }
          ctx.stroke();
          ctx.strokeStyle = isSteel ? 'rgba(220,240,255,0.06)' : 'rgba(255,255,255,0.055)';
          ctx.lineWidth = 0.22;
          ctx.beginPath();
          for (let gx0 = sx0 + 6; gx0 < sx0 + sw0 - 4; gx0 += 6) { ctx.moveTo(gx0, sy0 + 5.5); ctx.lineTo(gx0, sy0 + sh0 - 5.5); }
          for (let gy0 = sy0 + 6; gy0 < sy0 + sh0 - 4; gy0 += 6) { ctx.moveTo(sx0 + 5.5, gy0); ctx.lineTo(sx0 + sw0 - 5.5, gy0); }
          ctx.stroke();
          ctx.restore();
          if (isSteel) {
            this.px(sx0, sy0, 2, 2, '#e2e8f0'); this.px(sx0 + sw0 - 2, sy0, 2, 2, '#e2e8f0');
            this.px(sx0, sy0 + sh0 - 2, 2, 2, '#e2e8f0'); this.px(sx0 + sw0 - 2, sy0 + sh0 - 2, 2, 2, '#e2e8f0');
            this.px(sx0 + sw0 - 2, sy0 + 15, 2, 4, '#94a3b8');
            this.px(sx0 + sw0 - 1, sy0 + 16, 1, 2, '#38bdf8');
          } else {
            this.px(sx0 + Math.floor(sw0 / 2) - 3, sy0 + sh0 - 2, 6, 1, '#fffdf7');
            this.px(sx0 + Math.floor(sw0 / 2) - 2, sy0 + sh0 - 1, 4, 1, '#c8b89d');
          }
        } else if (sMeta.style === 'B') {
          // ✨ 高清 B 款：中间 100% 零网线 + 左上/右下 45° 阳光微光网纹 + 四角角码 + 翡翠安全锁
          this.px(sx0, sy0, sw0, 1, '#64748b'); this.px(sx0, sy0 + sh0 - 1, sw0, 1, '#64748b');
          this.px(sx0, sy0, 1, sh0, '#64748b'); this.px(sx0 + sw0 - 1, sy0, 1, sh0, '#64748b');
          ctx.save();
          ctx.strokeStyle = 'rgba(225,245,255,0.28)';
          ctx.lineWidth = 0.28;
          ctx.beginPath();
          for (let k = 2; k <= 8; k += 2) {
            ctx.moveTo(sx0 + 1, sy0 + 1 + k); ctx.lineTo(sx0 + 1 + k, sy0 + 1);
            ctx.moveTo(sx0 + sw0 - 1 - k, sy0 + sh0 - 1); ctx.lineTo(sx0 + sw0 - 1, sy0 + sh0 - 1 - k);
          }
          ctx.stroke();
          ctx.restore();
          this.px(sx0, sy0, 2, 2, '#f8fafc'); this.px(sx0 + sw0 - 2, sy0, 2, 2, '#f8fafc');
          this.px(sx0, sy0 + sh0 - 2, 2, 2, '#f8fafc'); this.px(sx0 + sw0 - 2, sy0 + sh0 - 2, 2, 2, '#f8fafc');
          this.px(sx0 + sw0 - 3, sy0 + 14, 2, 5, '#475569');
          this.px(sx0 + sw0 - 2, sy0 + 15, 1, 3, '#72efdd');
        } else if (sMeta.style === 'C') {
          // 🪟 C 款推拉滑轨纱窗（普通C / 高清C）：上下全长滑轨 + 按 screenSlideRatio 平滑推拉的侧竖条拉手 + 极细高透网！
          const targetSlide = windowOpen ? (Number.isFinite(game.screenSlideRatio) ? game.screenSlideRatio : 1.0) : 1.0;
          if (!Number.isFinite(this._screenSlideVis)) this._screenSlideVis = targetSlide;
          this._screenSlideVis += (targetSlide - this._screenSlideVis) * 0.22;
          const curSlide = Math.max(0.18, Math.min(1.0, this._screenSlideVis));
          const panelW = Math.max(6, Math.round(sw0 * curSlide));

          // 上下全长滑轨槽
          this.px(sx0, sy0, sw0, 2, isSteel ? '#475569' : '#b8a99a');
          this.px(sx0, sy0 + sh0 - 2, sw0, 2, isSteel ? '#475569' : '#b8a99a');
          // 左侧边框 + 可推拉极细纱网 + 右侧可移动竖条拉手
          this.px(sx0, sy0 + 1, 1, sh0 - 2, isSteel ? '#94a3b8' : '#e6dccb');
          ctx.save();
          ctx.strokeStyle = isSteel ? 'rgba(220,240,255,0.12)' : 'rgba(255,252,245,0.11)';
          ctx.lineWidth = 0.24;
          ctx.beginPath();
          for (let gx0 = sx0 + 4.5; gx0 < sx0 + panelW - 3; gx0 += 5) {
            ctx.moveTo(gx0, sy0 + 2); ctx.lineTo(gx0, sy0 + sh0 - 2);
          }
          for (let gy0 = sy0 + 5.5; gy0 < sy0 + sh0 - 2; gy0 += 5) {
            ctx.moveTo(sx0 + 1, gy0); ctx.lineTo(sx0 + panelW - 3, gy0);
          }
          ctx.stroke();
          ctx.restore();
          // 推拉竖边条 + 拉手（磁吸款带亮银把手 + 微蓝磁吸点）
          const barX = sx0 + panelW - 3;
          this.px(barX, sy0 + 1, 3, sh0 - 2, isSteel ? '#64748b' : '#e6dccb');
          this.px(barX + 1, sy0 + 14, 1, 6, isSteel ? '#f1f5f9' : '#8d6e63');
          if (isSteel) this.px(barX + 2, sy0 + 16, 1, 2, '#38bdf8');
        }

        if (isTorn) {
          // 抓破锯齿裂口 + 翻卷白纱须 + 顶部闪烁红 ! 修补提示
          const hx = wx + 18;
          this.px(hx, 30, 1, 7, 'rgba(255, 255, 255, 0.85)');
          this.px(hx + 10, 29, 1, 8, 'rgba(255, 255, 255, 0.85)');
          this.px(hx + 1, 29, 3, 1, '#ffffff');
          this.px(hx + 6, 28, 3, 1, '#ffffff');
          this.px(hx + 2, 37, 3, 1, '#ffffff');
          this.px(hx + 7, 36, 3, 1, '#ffffff');
          if (!curtainClosed && Math.floor(t * 3.2) % 2 === 0) {
            this.px(wx + 21, 6, 3, 6, '#e63946');
            this.px(wx + 22, 7, 1, 4, '#ffd166');
            this.px(wx + 21, 13, 3, 2, '#e63946');
          }
        }
      }
      // 窗台
      this.px(wx - 3, 52, 52, 4, '#c89b6e');
      this.px(wx - 3, 56, 52, 2, '#8d5b3e');

      // 🪟 罗马杆 + 5 款像素窗帘（拉开束两侧 / 拉合遮全窗 / 开窗+拉合触发微风波浪吹起特效！）
      const wy = 14;
      this.px(wx - 6, wy - 3, 58, 2, cStyle.rod);
      this.px(wx - 7, wy - 4, 2, 4, cStyle.rod);
      this.px(wx + 51, wy - 4, 2, 4, cStyle.rod);

      if (curtainClosed) {
        const billow = windowOpen ? Math.sin(t * 3.4 + wx * 0.05) : 0;
        const gust = windowOpen ? (Math.sin(t * 2.1 + wx * 0.03) * 0.5 + 0.5) : 0;
        const totalH = 40;
        for (let row = 0; row < totalH; row++) {
          const frac = row / totalH;
          const waveL = windowOpen ? Math.round(Math.sin(t * 4.5 - frac * 3.2) * (1.2 + frac * 2.3) + gust * frac * 2.1) : 0;
          const waveR = windowOpen ? Math.round(Math.sin(t * 4.5 - frac * 3.2 + 0.8) * (1.2 + frac * 2.3) - gust * frac * 2.1) : 0;
          const lift = windowOpen && row >= totalH - 4 ? Math.round(gust * 2) : 0;
          const y = wy - 1 + row - lift;
          const lx = wx - 2 + waveL;
          const rx = wx + 23 + waveR;
          this.px(lx, y, 25, 1, cStyle.main);
          this.px(rx, y, 25, 1, cStyle.main);
          this.px(lx + 4, y, 2, 1, cStyle.fold);
          this.px(lx + 12, y, 2, 1, cStyle.fold);
          this.px(lx + 20, y, 2, 1, cStyle.fold);
          this.px(rx + 3, y, 2, 1, cStyle.fold);
          this.px(rx + 11, y, 2, 1, cStyle.fold);
          this.px(rx + 19, y, 2, 1, cStyle.fold);
          this.px(lx + 24, y, 1, 1, cStyle.fold);
          this.px(rx, y, 1, 1, cStyle.fold);
          if (cStyle.pattern === 'plaid' && row % 6 === 0) {
            this.px(lx, y, 25, 1, cStyle.edge);
            this.px(rx, y, 25, 1, cStyle.edge);
          }
          if (cStyle.pattern === 'lace' && row >= totalH - 3) {
            for (let k = 0; k < 25; k += 2) {
              this.px(lx + k, y, 1, 1, cStyle.accent);
              this.px(rx + k, y, 1, 1, cStyle.accent);
            }
          } else if (row === totalH - 1) {
            this.px(lx, y, 25, 1, cStyle.edge);
            this.px(rx, y, 25, 1, cStyle.edge);
          }
        }
        const midShift = windowOpen ? Math.round(billow * 2) : 0;
        if (cStyle.pattern === 'starry') {
          const tw = Math.floor(t * 2.5) % 2;
          this.px(wx + 6 + midShift, wy + 8, 2, 2, cStyle.edge);
          this.px(wx + 7 + midShift, wy + 8, 1, 1, cStyle.main);
          this.px(wx + 15 + midShift, wy + 18, 1, 1, tw ? cStyle.accent : cStyle.edge);
          this.px(wx + 32 - midShift, wy + 12, 1, 1, tw ? cStyle.edge : cStyle.accent);
          this.px(wx + 38 - midShift, wy + 26, 2, 2, cStyle.edge);
          this.px(wx + 9 + midShift, wy + 29, 1, 1, cStyle.accent);
        } else if (cStyle.pattern === 'leaf') {
          for (let k = 0; k < 4; k++) {
            this.px(wx + 7 + midShift + (k % 2), wy + 6 + k * 8, 3, 2, cStyle.accent);
            this.px(wx + 35 - midShift - (k % 2), wy + 8 + k * 8, 3, 2, cStyle.accent);
          }
        } else if (cStyle.pattern === 'plaid') {
          const py = wy + 31 - (windowOpen ? Math.round(gust * 2) : 0);
          this.px(wx + 8 + midShift, py + 2, 3, 2, cStyle.tie);
          this.px(wx + 7 + midShift, py + 1, 1, 1, cStyle.tie);
          this.px(wx + 9 + midShift, py, 1, 1, cStyle.tie);
          this.px(wx + 11 + midShift, py + 1, 1, 1, cStyle.tie);
          this.px(wx + 34 - midShift, py + 2, 3, 2, cStyle.tie);
          this.px(wx + 33 - midShift, py + 1, 1, 1, cStyle.tie);
          this.px(wx + 35 - midShift, py, 1, 1, cStyle.tie);
          this.px(wx + 37 - midShift, py + 1, 1, 1, cStyle.tie);
        }
        if (windowOpen) {
          const w1 = Math.floor(t * 18 + wx) % 24;
          this.px(wx + 4 + w1, wy + 39, 7, 1, 'rgba(224,251,252,0.82)');
          this.px(wx + 18 + ((w1 + 11) % 22), wy + 42, 6, 1, 'rgba(144,224,239,0.72)');
        }
      } else {
        const sway = windowOpen ? Math.round(Math.sin(t * 4 + wx * 0.05) * 1) : 0;
        // 左侧束带帘布
        this.px(wx - 4, wy - 1, 9, 20, cStyle.main);
        this.px(wx - 2, wy - 1, 2, 20, cStyle.fold);
        this.px(wx + 2, wy - 1, 2, 18, cStyle.fold);
        this.px(wx - 5, wy + 19, 8, 2, cStyle.tie);
        this.px(wx - 4 + sway, wy + 21, 9, 18, cStyle.main);
        this.px(wx - 2 + sway, wy + 21, 2, 18, cStyle.fold);
        this.px(wx - 4 + sway, wy + 38, 9, 1, cStyle.edge);
        // 右侧束带帘布
        this.px(wx + 41, wy - 1, 9, 20, cStyle.main);
        this.px(wx + 43, wy - 1, 2, 18, cStyle.fold);
        this.px(wx + 47, wy - 1, 2, 20, cStyle.fold);
        this.px(wx + 43, wy + 19, 8, 2, cStyle.tie);
        this.px(wx + 41 - sway, wy + 21, 9, 18, cStyle.main);
        this.px(wx + 46 - sway, wy + 21, 2, 18, cStyle.fold);
        this.px(wx + 41 - sway, wy + 38, 9, 1, cStyle.edge);
      }

      // 🐾 窗帘被猫猫磨爪抓损的视觉痕迹（<65% 抽丝起毛，<=20% 撕裂破洞+垂挂线头+闪烁红感叹号 !）
      const curtDur = (game.durability && typeof game.durability.curtain === 'number') ? game.durability.curtain : 100;
      if (curtDur < 65) {
        if (curtainClosed) {
          this.px(wx + 5, wy + 24, 3, 1, '#5a3d31');
          this.px(wx + 6, wy + 26, 2, 1, '#fffdf7');
          this.px(wx + 36, wy + 29, 3, 1, '#5a3d31');
          if (curtDur <= 20) {
            this.px(wx + 7, wy + 31, 4, 4, '#2b2422');
            this.px(wx + 8, wy + 35, 1, 3, cStyle.main);
            this.px(wx + 10, wy + 35, 1, 2, cStyle.accent);
            this.px(wx + 33, wy + 33, 5, 4, '#2b2422');
            this.px(wx + 35, wy + 37, 1, 3, cStyle.main);
            this._drawAlertBadge(wx + 23, 5, t);
          }
        } else {
          this.px(wx - 2, wy + 27, 3, 1, '#5a3d31');
          this.px(wx + 43, wy + 29, 3, 1, '#5a3d31');
          if (curtDur <= 20) {
            this.px(wx - 3, wy + 33, 4, 4, '#5a3d31');
            this.px(wx - 2, wy + 37, 1, 3, cStyle.main);
            this.px(wx + 43, wy + 33, 4, 4, '#5a3d31');
            this.px(wx + 45, wy + 37, 1, 3, cStyle.main);
            this._drawAlertBadge(wx + 23, 5, t);
          }
        }
      }
    }

    drawRoom(game, t) {
      const dl = game.getDaylightState ? game.getDaylightState() : { nightFactor: game.timeOfDay === 'night' ? 1 : 0, sunsetFactor: game.timeOfDay === 'sunset' ? 1 : 0, tod: game.timeOfDay };
      const tod = dl.tod;
      const worldW = game.getWorldWidth ? game.getWorldWidth() : this.W;
      const L = game.furnitureLayout || C.DEFAULT_FURNITURE_LAYOUT || {};
      let wallColor = this._lerpColor('#f6e7cb', '#c9b79c', dl.nightFactor);
      let wallStripe = this._lerpColor('#efe0bf', '#bfa98a', dl.nightFactor);
      if (dl.sunsetFactor > 0.05) {
        wallColor = this._lerpColor(wallColor, '#f3d4b0', dl.sunsetFactor * 0.7);
        wallStripe = this._lerpColor(wallStripe, '#eac69e', dl.sunsetFactor * 0.7);
      }

      // === 上半墙面（横跨全部扩建房间 worldW！） ===
      this.px(0, 0, worldW, C.WALL_BOTTOM, wallColor);
      for (let x = 0; x < worldW; x += 8) {
        this.px(x, 0, 2, C.WALL_BOTTOM, wallStripe);
      }
      // 扩建房间木拱柱分隔装饰
      if (worldW >= 240) {
        this.px(142, 0, 5, C.WALL_BOTTOM, '#b08968');
        this.px(143, 0, 2, C.WALL_BOTTOM, '#c89b6e');
        this.px(140, 0, 9, 6, '#8d5b3e');
      }
      if (worldW >= 336) {
        this.px(238, 0, 5, C.WALL_BOTTOM, '#b08968');
        this.px(239, 0, 2, C.WALL_BOTTOM, '#c89b6e');
        this.px(236, 0, 9, 6, '#8d5b3e');
      }
      // 踢脚线
      this.px(0, C.WALL_BOTTOM - 3, worldW, 3, '#b08968');
      this.px(0, C.WALL_BOTTOM, worldW, 1, '#7f5539');

      // === 主厅 & 扩建厅实时天气大窗户 ===
      const weather = game.weatherCondition || 'sunny';
      this.drawWindow(50, game, t, true);
      if (worldW >= 240) {
        this.drawWindow(168, game, t, false);
        // 侧厅清新猫爪挂画 + 绿植小架
        this.px(220, 22, 14, 12, '#7f5539');
        this.px(222, 24, 10, 8, '#e8f5e9');
        this.px(225, 27, 4, 3, '#52b788');
        this.px(226, 26, 2, 1, '#74c69d');
      }
      if (worldW >= 336) {
        this.drawWindow(264, game, t, false);
        // Lv.3 豪华空中木质长猫道（可跳上去俯视全景豪宅！）
        this.px(250, 54, 74, 4, '#a47148');
        this.px(254, 58, 3, 4, '#7f4f24');
        this.px(286, 58, 3, 4, '#7f4f24');
        this.px(317, 58, 3, 4, '#7f4f24');
        this.px(316, 48, 5, 6, '#c96b4b');
        this.px(315, 44, 7, 4, '#52b788');
      }

      // === 主厅墙上挂画 ===
      this.px(10, 16, 16, 14, '#7f5539');
      this.px(12, 18, 12, 10, '#fff3d6');
      this.px(15, 21, 6, 5, '#f4a261');
      this.px(15, 20, 2, 1, '#f4a261');
      this.px(19, 20, 2, 1, '#f4a261');

      // === 商店家具：壁挂变频空调（支持基础件 + 所有额外加购空调自由移动！） ===
      const drawAirConAt = (ax, ay) => {
        this.px(ax, ay, 36, 11, '#f8f9fa');
        this.px(ax + 1, ay - 1, 34, 1, '#ffffff');
        this.px(ax, ay + 10, 36, 2, '#ced4da');
        this.px(ax + 1, ay + 12, 34, 1, 'rgba(40,20,10,0.18)');
        this.px(ax + 3, ay + 8, 30, 2, '#495057');
        this.px(ax + 4, ay + 9, 28, 1, game.airConOn ? '#adb5bd' : '#6c757d');
        const acMode = game.getAirConMode ? game.getAirConMode() : (game.airConOn ? 'cool' : 'off');
        const isWarmMode = acMode === 'heat';
        const ledColor = !game.airConOn ? '#adb5bd' : (isWarmMode ? '#ff9f1c' : '#00f5d4');
        this.px(ax + 29, ay + 3, 4, 2, '#2b2d42');
        this.px(ax + 30, ay + 3, 2, 2, ledColor);
        if (game.airConOn) {
          const wave = Math.floor(t * 7) % 4;
          const windC = isWarmMode ? 'rgba(255, 183, 3, 0.72)' : 'rgba(114, 239, 221, 0.78)';
          for (let i = 0; i < 3; i++) {
            const wx = ax + 7 + i * 9;
            const wy = ay + 13 + ((wave + i) % 4) * 2;
            this.px(wx, wy, 3, 1, windC);
            this.px(wx + 1, wy + 1, 2, 1, windC);
          }
        }
      };
      if (game.furniture && game.furniture.airCon) {
        const acP = L.airCon || { x: 100, y: 10 };
        drawAirConAt(acP.x, acP.y);
      }
      for (const ef of game.extraFurniture || []) {
        if (ef.kind === 'airCon') drawAirConAt(ef.x, ef.y);
      }

      // === 壁挂猫跳台 (z=47) ===
      this.px(12, 54, 30, 4, '#a47148');
      this.px(15, 58, 3, 4, '#7f4f24');
      this.px(36, 58, 3, 4, '#7f4f24');
      this.px(13, 48, 5, 6, '#c96b4b');
      this.px(12, 44, 7, 4, '#52b788');
      this.px(14, 42, 3, 2, '#74c69d');
      if (game.shelfCup && !game.shelfCup.fallen) {
        this.px(35, 49, 4, 5, '#fffdf7');
        this.px(36, 50, 2, 2, '#4cc9f0');
        this.px(39, 50, 1, 3, '#fffdf7');
      }

      // === 下半宽敞木地板 (横跨全部房间 worldW，丝滑昼夜色温过渡！) ===
      const floorColor = this._lerpColor('#d8a878', '#b38860', dl.nightFactor);
      const floorLine = this._lerpColor('#c49262', '#9c734e', dl.nightFactor);
      this.px(0, C.WALL_BOTTOM + 1, worldW, this.H - C.WALL_BOTTOM, floorColor);
      for (let y = C.WALL_BOTTOM + 9; y < this.H; y += 10) {
        this.px(0, y, worldW, 1, floorLine);
      }
      for (let y = C.WALL_BOTTOM + 1; y < this.H; y += 20) {
        for (let sx = 36; sx < worldW; sx += 58) {
          this.px(sx, y, 1, 10, floorLine);
          if (sx + 28 < worldW) this.px(sx + 28, y + 10, 1, 10, floorLine);
        }
      }

      // 窗外光线投射（拉合窗帘时挡住阳光，拉开窗帘每扇窗柔和透光！）
      if (!game.curtainClosed && tod !== 'night' && (weather === 'sunny' || weather === 'cloudy')) {
        this.ctx.fillStyle = weather === 'cloudy'
          ? 'rgba(220, 232, 242, 0.10)'
          : (tod === 'sunset' ? 'rgba(255, 190, 118, 0.22)' : 'rgba(255, 245, 185, 0.20)');
        const winXs = [50];
        if (worldW >= 240) winXs.push(168);
        if (worldW >= 336) winXs.push(264);
        for (const wx of winXs) {
          this.ctx.beginPath();
          this.ctx.moveTo(wx + 2, 56);
          this.ctx.lineTo(wx + 44, 56);
          this.ctx.lineTo(wx + 66, 138);
          this.ctx.lineTo(wx + 8, 138);
          this.ctx.closePath();
          this.ctx.fill();
        }
      }

      // === 温馨落地暖灯（基础件 + 额外加购灯！） ===
      const hasStarLamp = game.furniture && game.furniture.starLamp;
      const drawLampAt = (pxX) => {
        const lx = pxX + 5;
        this.px(lx, 74, 2, 18, hasStarLamp ? '#4a3b5c' : '#6b4c3e');
        this.px(lx - 3, 91, 8, 3, hasStarLamp ? '#4a3b5c' : '#6b4c3e');
        if (hasStarLamp) {
          this.px(lx - 5, 63, 12, 11, '#2d3142');
          this.px(lx - 4, 62, 10, 2, '#ffd166');
          const tw = Math.floor(t * 3) % 2;
          this.px(lx - 3, 66, 2, 2, tw ? '#ffe6a7' : '#ffd166');
          this.px(lx + 3, 68, 2, 2, tw ? '#ffd166' : '#ffe6a7');
          this.px(lx, 65, 1, 1, '#ffffff');
          if (tod === 'night' || tod === 'sunset') {
            this.ctx.fillStyle = 'rgba(255, 214, 102, 0.22)';
            this.ctx.beginPath();
            this.ctx.arc(lx + 1, 72, 32, 0, Math.PI * 2);
            this.ctx.fill();
          }
        } else {
          this.px(lx - 5, 64, 12, 10, tod === 'night' ? '#ffe6a7' : '#e9c46a');
          this.px(lx - 4, 63, 10, 2, '#d4a373');
          if (tod === 'night' || tod === 'sunset') {
            this.ctx.fillStyle = 'rgba(255, 224, 130, 0.16)';
            this.ctx.beginPath();
            this.ctx.arc(lx + 1, 72, 26, 0, Math.PI * 2);
            this.ctx.fill();
          }
        }
      };
      if (!game.isFurniturePlaced || game.isFurniturePlaced('lamp')) {
        drawLampAt((L.lamp || { x: 55 }).x);
      }
      for (const ef of game.extraFurniture || []) { if (ef.kind === 'lamp') drawLampAt(ef.x); }

      // === 中心编织地毯（基础件 + 额外加购地毯！沙发与大床移入下方 Y 轴排序队列以实现完美暗中观察遮挡！） ===
      const drawRugAt = (rx, ry) => {
        this.px(rx, ry, 56, 30, '#e9c46a');
        this.px(rx + 4, ry - 3, 48, 36, '#e9c46a');
        this.px(rx + 5, ry + 2, 46, 26, '#f4d58d');
        this.px(rx + 10, ry + 6, 36, 18, '#e76f51');
        this.px(rx + 14, ry + 9, 28, 12, '#f4d58d');
      };
      if (!game.isFurniturePlaced || game.isFurniturePlaced('rug')) {
        const rugP = L.rug || { x: 42, y: 132 };
        drawRugAt(rugP.x, rugP.y);
      }
      for (const ef of game.extraFurniture || []) { if (ef.kind === 'rug') drawRugAt(ef.x, ef.y); }

      // === 多层高猫爬架 (基础件 + 额外加购猫爬架！) ===
      const isCastle = game.furniture && game.furniture.castleTree;
      const treeDur = (game.durability && typeof game.durability.tree === 'number') ? game.durability.tree : 100;
      const drawTreeAt = (tx) => {
        this.px(tx, 95, 34, 8, isCastle ? '#cdb4db' : '#d4a373');
        this.px(tx + 2, 103, 30, 3, 'rgba(40,20,10,0.22)');
        this.px(tx + 16, 40, 5, 56, isCastle ? '#e2d4f0' : '#bc8a5f');
        for (let y = 44; y < 94; y += 3) {
          this.px(tx + 16, y, 5, 1, isCastle ? '#ffd166' : '#e6ccb2');
        }
        if (treeDur < 65) {
          // 轻度抓毛：抓柱边缘起毛散绳 + 抓痕
          this.px(tx + 14, 82, 2, 1, '#582f0e');
          this.px(tx + 13, 83, 3, 1, '#faedcd');
          this.px(tx + 21, 86, 3, 1, '#faedcd');
          this.px(tx + 14, 89, 2, 1, '#582f0e');
          this.px(tx + 17, 74, 3, 1, '#6f4518');
        }
        if (treeDur < 35) {
          // 严重抓烂：麻绳大片松脱露木芯 + 垂落断绳 + 垫面抓破！
          this.px(tx + 16, 56, 5, 10, '#6f4518');
          this.px(tx + 14, 58, 2, 4, '#faedcd');
          this.px(tx + 21, 61, 3, 2, '#faedcd');
          this.px(tx + 22, 63, 2, 3, '#e6ccb2');
          this.px(tx + 12, 85, 4, 2, '#faedcd');
          this.px(tx + 21, 88, 4, 2, '#ffffff');
        }
        if (treeDur <= 12) {
          // 彻底损毁(<=12%/0%)：柱体大豁口 + 顶部醒目红黄感叹号提示修补！
          this.px(tx + 16, 48, 5, 18, '#3b2416');
          this.px(tx + 15, 52, 7, 2, '#ffffff');
          if (Math.floor(t * 3) % 2 === 0) {
            this.px(tx + 17, 26, 3, 7, '#e63946');
            this.px(tx + 18, 27, 1, 4, '#ffd166');
            this.px(tx + 17, 34, 3, 2, '#e63946');
          }
        }
        this.px(tx + 10, 78, 22, 16, isCastle ? '#b8a0d2' : '#c08552');
        this.px(tx + 15, 83, 11, 11, '#4a2c1d');
        if (isCastle) {
          this.px(tx + 10, 75, 4, 3, '#cdb4db');
          this.px(tx + 19, 75, 4, 3, '#cdb4db');
          this.px(tx + 28, 75, 4, 3, '#cdb4db');
          this.px(tx + 17, 81, 7, 2, '#ffd166');
        }
        this.px(tx - 6, 70, 24, 5, isCastle ? '#cdb4db' : '#d4a373');
        this.px(tx - 5, 68, 22, 3, isCastle ? '#ffe5ec' : '#faedcd');
        this.px(tx + 4, 40, 28, 5, isCastle ? '#cdb4db' : '#d4a373');
        this.px(tx + 5, 38, 26, 3, isCastle ? '#bde0fe' : '#faedcd');
        if (isCastle) {
          this.px(tx + 29, 30, 1, 8, '#ffd166');
          this.px(tx + 30, 30, 5, 3, '#ff5e7e');
          const ballSw = Math.round(Math.sin(t * 3) * 1.5);
          this.px(tx, 74, 1, 7, '#fff3d6');
          this.px(tx - 1 + ballSw, 81, 3, 3, '#ff8fab');
        }
      };
      if (!game.isFurniturePlaced || game.isFurniturePlaced('catTree')) {
        drawTreeAt((L.catTree || { x: 102 }).x);
      }
      for (const ef of game.extraFurniture || []) { if (ef.kind === 'catTree') drawTreeAt(ef.x); }

      // === 打翻在地上的水渍 ===
      if (game.shelfCup && game.shelfCup.fallen) {
        const cx = Math.round(game.shelfCup.x);
        const cy = Math.round(game.shelfCup.y);
        this.px(cx - 5, cy + 2, 11, 3, 'rgba(76, 201, 240, 0.55)');
      }

      // === 地板浮毛团 ===
      for (const fur of game.furballs || []) {
        const fx = Math.round(fur.x);
        const fy = Math.round(fur.y);
        const mainC = fur.color || '#efe5d8';
        const stripeC = fur.stripe || '#c8b6a6';
        const bellyC = fur.belly || mainC;
        this.px(fx, fy + 3, 6, 1, 'rgba(40, 20, 10, 0.24)');
        this.px(fx + 1, fy - 1, 4, 1, mainC);
        this.px(fx, fy, 6, 3, mainC);
        this.px(fx + 1, fy, 2, 1, stripeC);
        this.px(fx + 4, fy + 1, 2, 1, stripeC);
        this.px(fx + 1, fy + 2, 2, 1, bellyC);
        if (fur.breedId === 'calico') {
          this.px(fx, fy, 2, 2, '#e76f51');
          this.px(fx + 4, fy + 1, 2, 2, '#3d405b');
        } else if (fur.breedId === 'tuxedo') {
          this.px(fx + 2, fy + 1, 2, 2, '#f8f9fa');
        }
      }

      // === 地板脏污 / 泥爪印 / 家具底积灰（可用 🧼 洗脱一体机 或 🤖 扫地机器人清理！） ===
      for (const st of game.floorStains || []) {
        const sx = Math.round(st.x);
        const sy = Math.round(st.y);
        if (st.kind === 'paw') {
          // 泥爪印
          this.px(sx + 1, sy + 1, 4, 2, 'rgba(92, 58, 33, 0.72)');
          this.px(sx, sy, 1, 1, 'rgba(92, 58, 33, 0.72)');
          this.px(sx + 2, sy - 1, 1, 1, 'rgba(92, 58, 33, 0.72)');
          this.px(sx + 4, sy, 1, 1, 'rgba(92, 58, 33, 0.72)');
        } else if (st.kind === 'spill') {
          // 奶渍/水渍小污点
          this.px(sx, sy, 6, 3, 'rgba(130, 110, 88, 0.48)');
          this.px(sx + 1, sy - 1, 4, 1, 'rgba(130, 110, 88, 0.42)');
          this.px(sx + 2, sy + 1, 2, 1, 'rgba(255, 250, 240, 0.45)');
        } else {
          // 家具底/墙角小灰团
          this.px(sx, sy + 2, 7, 1, 'rgba(30, 22, 18, 0.25)');
          this.px(sx + 1, sy, 5, 2, '#9a9690');
          this.px(sx, sy + 1, 7, 1, '#7c7872');
          this.px(sx + 2, sy, 2, 1, '#bdb9b2');
        }
      }

      // === 猫砂盆底盘（支持基础盆 + 所有加购额外猫砂盆，仅绘制实际摆放中的盆，并独立显示各自余砂量！） ===
      const drawLitterBaseAt = (lx2, ly2, boxUid) => {
        const litPct = game.getBoxLitter ? game.getBoxLitter(boxUid) : (Number.isFinite(game.litter) ? game.litter : 100);
        this.px(lx2, ly2, 28, 18, '#8ecae6');
        this.px(lx2 + 2, ly2 + 2, 24, 14, '#54849e');
        if (litPct >= 60) {
          this.px(lx2 + 2, ly2 + 2, 24, 14, '#e9d8a6');
          this.px(lx2 + 6, ly2 + 5, 1, 1, '#cbb57c');
          this.px(lx2 + 18, ly2 + 11, 1, 1, '#cbb57c');
          this.px(lx2 + 13, ly2 + 8, 1, 1, '#cbb57c');
          this.px(lx2 + 20, ly2 + 5, 1, 1, '#d8c38c');
        } else if (litPct >= 25) {
          this.px(lx2 + 2, ly2 + 5, 24, 11, '#dfd09c');
          this.px(lx2 + 3, ly2 + 4, 22, 2, '#d1c088');
          this.px(lx2 + 8, ly2 + 8, 1, 1, '#b8a369');
          this.px(lx2 + 18, ly2 + 11, 1, 1, '#b8a369');
        } else if (litPct > 0) {
          this.px(lx2 + 3, ly2 + 8, 11, 6, '#d6c58f');
          this.px(lx2 + 15, ly2 + 9, 9, 5, '#d6c58f');
          this.px(lx2 + 6, ly2 + 12, 14, 3, '#c8b47b');
        } else {
          this.px(lx2 + 4, ly2 + 4, 20, 10, '#49768e');
          if (Math.floor(t * 3) % 2 === 0) {
            this.px(lx2 + 13, ly2 - 7, 2, 4, '#e63946');
            this.px(lx2 + 13, ly2 - 2, 2, 1, '#e63946');
          }
        }
      };
      if (!game.isFurniturePlaced || game.isFurniturePlaced('litterBox')) {
        const lt = L.litterBox || { x: 106, y: 174 };
        drawLitterBaseAt(lt.x, lt.y, 'base');
      }
      for (const ef of game.extraFurniture || []) { if (ef.kind === 'litterBox') drawLitterBaseAt(ef.x, ef.y, ef.uid); }

      for (const poop of game.poops) {
        const px = Math.round(poop.x);
        const py = Math.round(poop.y);
        if (poop.outside) {
          // 💩 奶猫盆外迷你便便（比成猫更小一圈，一眼看出是奶猫干的好事！）
          this.px(px + 1, py + 1, 2, 1, '#8d5524');
          this.px(px, py + 2, 4, 2, '#6f4518');
          this.px(px + 1, py + 2, 1, 1, '#a97142');
        } else {
          this.px(px + 1, py, 3, 1, '#7f4f24');
          this.px(px, py + 1, 5, 2, '#6f4518');
          this.px(px - 1, py + 3, 7, 2, '#582f0e');
          this.px(px + 2, py + 1, 1, 1, '#9c6644');
        }
      }
    }

    /**
     * 心情挂钩的真实猫尾巴：
     * - 烦躁/生气 (mood < 40 或 beg)：炸毛变粗 + 快速左右狂甩
     * - 开心 (mood >= 75)：高高竖起的问号尾 ? 优雅轻晃
     * - 平静 (40..74)：放松低垂轻缓摇摆
     */
    drawMoodTail(tx, ty, cat, t, side = 1) {
      const { body, stripe } = cat.palette;
      const angry = cat.mood < 40 || cat.state === 'beg';
      const happy = cat.mood >= 75;

      if (angry) {
        // 炸毛鸡毛掸子狂甩！
        const lash = Math.round(Math.sin(t * 16) * 1.5);
        this.px(tx, ty - 1, 2, 2, stripe);
        this.px(tx + side, ty - 3 + lash, 3, 3, body);
        this.px(tx + side * 2, ty - 5 + lash, 3, 2, stripe);
      } else if (happy) {
        // 开心问号竖尾 ?
        const sw = Math.round(Math.sin(t * 3.2));
        this.px(tx, ty - 1, 2, 2, stripe);
        this.px(tx + side, ty - 4, 1, 4, stripe);
        this.px(tx + side + sw, ty - 6, 2, 2, body);
        this.px(tx + side * 2 + sw, ty - 6, 1, 1, stripe);
      } else {
        // 平静轻摇
        const sw = Math.floor(t * 2.2) % 2;
        this.px(tx, ty, 2, 1, stripe);
        this.px(tx + side * 2, ty - sw, 2, 1, body);
      }
    }

    /**
     * 🌟 隐藏款「未来蓝胖子（机器猫）」全姿势专属像素绘制：
     * - 吃饭：端坐双手捧着红豆铜锣烧大口幸福开吃！
     * - 睡觉/躺倒：像人一样舒舒服服平躺在床（头枕枕头仰卧）或沙发（横躺仰卧露白肚百宝袋）上！
     * - 其他动作：严格保持「无耳圆蓝头 + 大白脸 + 并排白眼 + 红圆鼻 + 红项圈金铃铛 + 白肚百宝袋」经典造型！
     */
    drawDoraemon(cat, gx, oy, squishY, t) {
      const st = cat.state;
      const blue = '#1e96fc';
      const darkBlue = '#1076d1';
      const white = '#ffffff';
      const red = '#e63946';
      const gold = '#ffd166';
      const dark = '#1d1d24';
      const facingLeft = cat.dir < 0;
      const step = st === 'run_wheel'
        ? (Math.floor(cat.wheelRunPhase || t * 12) % 2)
        : Math.floor(t * (st === 'zoomies' || st === 'chase' || st === 'chase_mouse' ? 12 : 5)) % 2;

      // === 姿势 1：像人一样仰卧睡在大床上（头枕在枕头上，双手安详放肚皮，两只白脚并排，呼吸起伏 + Zzz！） ===
      const onBed = cat.spotId === 'bedLeft' || cat.spotId === 'bedRight';
      if ((st === 'sleep' || st === 'belly_up' || st === 'side_stretch') && onBed) {
        const breath = Math.floor(t * 1.5) % 2;
        const bx = gx;
        const by = oy;
        // 圆圆蓝头枕在床枕上
        this.px(bx + 2, by - 7, 8, 1, blue);
        this.px(bx + 1, by - 6, 10, 7, blue);
        this.px(bx + 2, by - 4, 8, 5, white);
        // 安详闭眼睡觉 ^ ^ + 红鼻子 + 微笑
        this.px(bx + 3, by - 4, 2, 1, dark);
        this.px(bx + 7, by - 4, 2, 1, dark);
        this.px(bx + 5, by - 2, 2, 2, red);
        this.px(bx + 5, by - 2, 1, 1, '#ff8fa3');
        this.px(bx + 4, by, 4, 1, '#495057');
        // 红项圈 + 金铃铛
        this.px(bx + 2, by + 1, 8, 1, red);
        this.px(bx + 5, by + 1, 2, 2, gold);
        // 平躺的圆滚滚蓝身白肚 + 四次元百宝袋 + 双手安详搭在肚子上（呼吸起伏！）
        this.px(bx + 2, by + 2, 8, 6, blue);
        this.px(bx + 3, by + 3, 6, 4, white);
        this.px(bx + 4, by + 5, 4, 1, '#5c677d');
        this.px(bx + 2, by + 4 + breath, 2, 2, white); // 左圆手搭肚子
        this.px(bx + 8, by + 4 + breath, 2, 2, white); // 右圆手搭肚子
        // 并排伸直的小白脚丫
        this.px(bx + 2, by + 8, 3, 2, white);
        this.px(bx + 7, by + 8, 3, 2, white);
        if (st === 'sleep') {
          const zy = Math.floor((t * 1.6) % 7);
          this.drawZ(bx + 10, by - 6 - zy);
        }
        return;
      }

      // === 姿势 2：在沙发或地板上像人一样横着仰躺午睡（完整清晰朝上的大圆脸、红鼻、金铃铛、白肚百宝袋、两只小圆脚！） ===
      if (st === 'sleep' || st === 'belly_up' || st === 'side_stretch') {
        const breath = Math.floor(t * 1.6) % 2;
        const bx = gx - 2;
        const by = oy + 1;
        // 左侧躺平的大圆蓝头（清晰朝上，不糊脸！）
        this.px(bx, by, 7, 7, blue);
        this.px(bx + 1, by - 1, 5, 1, blue);
        this.px(bx + 1, by + 1, 5, 5, white);
        // 闭眼安详午睡 / 悠闲微笑
        this.px(bx + 2, by + 1, 1, 2, dark);
        this.px(bx + 2, by + 4, 1, 2, dark);
        this.px(bx + 4, by + 2, 2, 2, red); // 红鼻子朝上！
        // 红项圈 + 金铃铛
        this.px(bx + 7, by + 1, 1, 6, red);
        this.px(bx + 7, by + 3, 2, 2, gold);
        // 仰躺伸直的蓝胖子身体 + 大白肚皮 + 四次元百宝袋
        this.px(bx + 8, by + 1, 6, 6, blue);
        this.px(bx + 9, by + 2 - breath * 0, 4, 4, white);
        this.px(bx + 11, by + 2, 1, 4, '#5c677d'); // 百宝袋线
        // 一只小白手悠闲搭在肚子上，另一只枕在头顶！
        this.px(bx + 10, by + 3 + breath, 2, 2, white);
        this.px(bx - 1, by + 2, 2, 2, white);
        // 右侧两只并排小白脚丫
        this.px(bx + 14, by + 1, 2, 2, white);
        this.px(bx + 14, by + 5, 2, 2, white);
        if (st === 'sleep') {
          const zy = Math.floor((t * 1.6) % 7);
          this.drawZ(bx + 4, by - 5 - zy);
        }
        return;
      }

      // === 姿势 3：吃饭 / 喝水专属——坐着双手捧着金黄红豆铜锣烧大口幸福开吃！ ===
      if (st === 'eat' || st === 'drink') {
        const chomp = Math.floor(t * 6) % 2;
        const bx = gx;
        const by = oy;
        // 圆滚滚坐姿身体 + 白肚皮 + 红项圈金铃铛
        this.px(bx + 2, by + 2, 8, 6, blue);
        this.px(bx + 3, by + 3, 6, 4, white);
        this.px(bx + 2, by + 2, 8, 1, red);
        this.px(bx + 5, by + 2, 2, 2, gold);
        this.px(bx + 2, by + 8, 3, 1, white);
        this.px(bx + 7, by + 8, 3, 1, white);
        // 圆圆蓝头 + 幸福眯眼 ^ ^ + 红鼻子 + 张嘴大口咬铜锣烧！
        this.px(bx + 2, by - 6, 8, 1, blue);
        this.px(bx + 1, by - 5, 10, 7, blue);
        this.px(bx + 2, by - 3, 8, 5, white);
        this.px(bx + 3, by - 4, 2, 1, dark);
        this.px(bx + 7, by - 4, 2, 1, dark);
        this.px(bx + 5, by - 2, 2, 2, red);
        this.px(bx + 5, by - 2, 1, 1, '#ff8fa3');
        if (chomp) {
          this.px(bx + 4, by, 4, 2, red); // 开心张嘴咬！
        } else {
          this.px(bx + 4, by, 4, 1, '#333333');
        }
        // 双手在胸前捧着一块金黄夹心红豆铜锣烧（喝水时捧着蓝色小茶杯）！
        this.px(bx + 2, by + 2 - chomp, 2, 2, white); // 左白手
        this.px(bx + 8, by + 2 - chomp, 2, 2, white); // 右白手
        if (st === 'eat') {
          this.px(bx + 4, by + 1 - chomp, 4, 1, '#f4a261'); // 铜锣烧上饼
          this.px(bx + 4, by + 2 - chomp, 4, 1, '#5c2c16'); // 香甜红豆馅！
          this.px(bx + 4, by + 3 - chomp, 4, 1, '#d4822a'); // 铜锣烧下饼
        } else {
          this.px(bx + 4, by + 1 - chomp, 4, 3, '#90e0ef'); // 小茶杯
          this.px(bx + 5, by + 1 - chomp, 2, 1, '#48cae4');
        }
        return;
      }

      // 通用立体萌版蓝胖子（支持发抖吓坏、半蹲蓄力、爪滑摔落、走路摇摆、开心坐姿、烤火红脸、生病！）
      const isScared = st === 'shiver' || st === 'stress' || st === 'jump_slip' || st === 'jump_fall';
      const sh = isScared ? (Math.floor(t * 18) % 2 ? 1 : -1) : (st === 'jump_prep' ? (Math.floor(t * 14) % 2) : 0);
      const bx = gx + sh;
      const by = oy + squishY + (st === 'jump_prep' ? 1 : 0);

      // === 1. 身体（圆滚滚蓝胖子 + 大白肚皮 + 四次元百宝袋） ===
      this.px(bx + 2, by + 2, 8, 6 - squishY, blue);
      this.px(bx + 3, by + 3, 6, 4 - squishY, white);
      this.px(bx + 4, by + 5, 4, 1, '#5c677d'); // 百宝袋平口
      this.px(bx + 5, by + 6, 2, 1, '#dee2e6'); // 百宝袋底弧

      // === 2. 小红球尾巴（在背后微微露出来） ===
      this.px(facingLeft ? bx + 10 : bx + 1, by + 6, 1, 2, red);

      // === 3. 标志性红项圈 + 金铃铛 ===
      this.px(bx + 2, by + 2, 8, 1, red);
      this.px(bx + 5, by + 2, 2, 2, gold);
      this.px(bx + 5, by + 3, 2, 1, '#e09f3e');

      // === 4. 白色小短圆手（吓坏/站立时举高双手，平时自然垂在两侧） ===
      const handsUp = isScared || st === 'stand' || st === 'watch_bird';
      this.px(bx, by + (handsUp ? 0 : 4), 2, 2, white);
      this.px(bx + 10, by + (handsUp ? 0 : 4), 2, 2, white);

      // === 5. 白色小圆脚（走路/跑酷/跑轮交替迈步） ===
      const isMoving = st === 'wander' || st === 'zoomies' || st === 'chase' || st === 'chase_mouse' || st === 'flee' || st === 'run_wheel';
      this.px(bx + 2, by + 8 - (isMoving && step ? 1 : 0), 3, 1, white);
      this.px(bx + 7, by + 8 - (isMoving && !step ? 1 : 0), 3, 1, white);

      // === 6. 超大圆圆蓝脑袋（无猫耳！顶部圆角 + 大白脸罩） ===
      this.px(bx + 2, by - 6, 8, 1, blue);  // 头顶圆弧
      this.px(bx + 1, by - 5, 10, 7, blue); // 蓝头主体
      this.px(bx + 1, by - 5, 1, 1, darkBlue);
      this.px(bx + 10, by - 5, 1, 1, darkBlue);
      // 白色大脸颊
      this.px(bx + 2, by - 3, 8, 5, white);
      // 并排两只大白圆眼
      this.px(bx + 3, by - 5, 3, 3, white);
      this.px(bx + 6, by - 5, 3, 3, white);
      this.px(bx + 5, by - 5, 1, 3, '#ced4da');

      // 眼睛表情
      const happyClosed = st === 'loaf' || st === 'warm_heater' || st === 'knead' || st === 'window_breeze';
      const blink = (Math.floor(t * 2) % 9) === 0;
      if (happyClosed || (blink && !isScared)) {
        this.px(bx + 3, by - 4, 2, 1, dark);
        this.px(bx + 7, by - 4, 2, 1, dark);
      } else if (isScared) {
        this.px(bx + 4, by - 4, 1, 1, dark);
        this.px(bx + 7, by - 4, 1, 1, dark);
      } else {
        const look = facingLeft ? 0 : 1;
        this.px(bx + 3 + look, by - 4, 1, 2, dark);
        this.px(bx + 6 + look, by - 4, 1, 2, dark);
      }

      // 招牌亮红圆鼻子
      this.px(bx + 5, by - 2, 2, 2, red);
      this.px(bx + 5, by - 2, 1, 1, '#ff8fa3');

      // 小胡须 + 嘴巴
      this.px(bx + 2, by - 1, 1, 1, '#495057');
      this.px(bx + 9, by - 1, 1, 1, '#495057');
      if (isScared) {
        this.px(bx + 4, by, 4, 2, red);
      } else if (st === 'sick') {
        this.px(bx + 4, by, 4, 1, '#52b788');
      } else {
        this.px(bx + 4, by, 4, 1, '#333333');
        if (st === 'warm_heater') {
          this.px(bx + 2, by, 1, 1, '#ff758f');
          this.px(bx + 9, by, 1, 1, '#ff758f');
        }
      }
    }

    /**
     * 🐼 隐藏款「国宝大熊猫（滚滚）」全姿势专属像素绘制：
     * - 吃饭：盘腿端坐双手捧着翠绿嫩竹子咔嚓啃！
     * - 睡觉/躺倒：摊平翻大白肚皮安详打呼噜！
     * - 翻滚/跑酷/吸嗨：团成黑白糯米团咕噜咕噜滚动！
     * - 其他姿势：经典圆白头 + 黑圆熊耳 + 招牌大黑眼圈 + 黑色肩带四肢 + 粉腮红！
     */
    drawPanda(cat, gx, oy, squishY, t) {
      const st = cat.state;
      const w = '#fcfcfc';
      const bk = '#1e1e24';
      const pk = '#ff9ebb';
      const g1 = '#52b788';
      const g2 = '#2d6a4f';
      const bx = gx;
      const by = oy + squishY;

      // 1) 重绘版：边滚边移动的圆滚滚黑白球翻跟头（按前进方向 cat.dir 4 帧顺畅滚转！）
      if (st === 'panda_roll' || st === 'zoomies' || st === 'catnip_high' || st === 'play_chase' || st === 'play_run') {
        const rawPhase = Math.floor(t * 9) % 4;
        const phase = cat.dir >= 0 ? rawPhase : (3 - rawPhase);
        const bob = (phase % 2) ? -1 : 0;
        this.px(bx + 2, by + bob, 8, 9, w);
        this.px(bx + 1, by + 1 + bob, 10, 7, w);
        this.px(bx + 3, by - 1 + bob, 6, 1, w);
        this.px(bx + 3, by + 9 + bob, 6, 1, w);
        if (phase === 0) {
          this.px(bx + 2, by + bob, 2, 2, bk);
          this.px(bx + 8, by + bob, 2, 2, bk);
          this.px(bx + 4, by + 1 + bob, 2, 2, bk);
          this.px(bx + 7, by + 1 + bob, 2, 2, bk);
          this.px(bx + 5, by + 1 + bob, 1, 1, w);
          this.px(bx + 7, by + 1 + bob, 1, 1, w);
          this.px(bx + 1, by + 4 + bob, 10, 3, bk);
        } else if (phase === 1) {
          this.px(bx + 4, by + bob, 3, 9, bk);
          this.px(bx + 8, by + 2 + bob, 2, 2, bk);
          this.px(bx + 8, by + 6 + bob, 2, 2, bk);
          this.px(bx + 1, by + 2 + bob, 2, 3, bk);
        } else if (phase === 2) {
          this.px(bx + 2, by + bob, 3, 2, bk);
          this.px(bx + 7, by + bob, 3, 2, bk);
          this.px(bx + 1, by + 3 + bob, 10, 3, bk);
          this.px(bx + 4, by + 6 + bob, 2, 2, bk);
          this.px(bx + 7, by + 6 + bob, 2, 2, bk);
        } else {
          this.px(bx + 5, by + bob, 3, 9, bk);
          this.px(bx + 1, by + 2 + bob, 2, 2, bk);
          this.px(bx + 1, by + 6 + bob, 2, 2, bk);
          this.px(bx + 9, by + 5 + bob, 2, 3, bk);
        }
        return;
      }

      // 2) 重绘版：趴地「摊熊猫饼」睡觉（圆脸枕在前爪上，背脊柔和微起伏，小黑脚贴地放松！）
      const sh = '#e9ecef';
      const br = Math.floor(t * 1.4) % 2;
      if (st === 'sleep') {
        this.px(bx + 2, by + 2 + br, 10, 6 - br, w);
        this.px(bx + 3, by + 1 + br, 8, 1, w);
        this.px(bx + 3, by + 7, 8, 1, sh);
        this.px(bx + 3, by + 2 + br, 3, 5 - br, bk);
        this.px(bx + 2, by + 5, 3, 3, bk);
        this.px(bx + 9, by + 6, 4, 2, bk);
        this.px(bx + 11, by + 5, 2, 2, bk);
        this.px(bx + 12, by + 3 + br, 1, 2, w);
        // 舒适低趴枕在前爪上的大圆白脸
        this.px(bx - 2, by + 2, 7, 6, w);
        this.px(bx - 1, by + 1, 5, 1, w);
        this.px(bx - 2, by, 2, 2, bk);
        this.px(bx + 3, by, 2, 2, bk);
        this.px(bx - 1, by + 3, 2, 2, bk);
        this.px(bx + 2, by + 3, 2, 2, bk);
        this.px(bx - 1, by + 4, 2, 1, '#555555');
        this.px(bx + 2, by + 4, 2, 1, '#555555');
        this.px(bx + 1, by + 5, 2, 1, bk);
        this.px(bx - 2, by + 6, 1, 1, pk);
        this.px(bx - 2, by + 7, 3, 2, bk);
        const zy = Math.floor((t * 1.6) % 7);
        this.drawZ(bx + 7, by - 4 - zy);
        return;
      }

      // 3) V0.7.0 生理结构修正：真正仰躺晒圆白肚皮（头向后平枕、圆黑耳水平向后贴地、眼鼻朝天！）
      if (st === 'belly_up') {
        const wag = Math.floor(t * 2.6) % 2;
        this.px(bx - 3, by + 3, 2, 2, bk); // 左水平圆耳
        this.px(bx - 2, by + 6, 2, 2, bk); // 下水平圆耳
        this.px(bx - 1, by + 1, 6, 7, w);  // 仰躺圆白头
        this.px(bx, by, 4, 1, w);
        this.px(bx, by, 2, 1, bk);         // 黑鼻朝天
        this.px(bx + 1, by + 2, 2, 2, bk); // 黑眼圈朝天
        this.px(bx + 2, by + 2, 1, 1, '#666');
        this.px(bx + 3, by + 4, 1, 1, pk);
        this.px(bx + 5, by + 1, 3, 7, bk); // 黑肩带
        this.px(bx + 8, by - br, 8, 8 + br, w);
        this.px(bx + 9, by - 1 - br, 6, 1, w);
        this.px(bx + 8, by + 7, 8, 1, sh);
        this.px(bx + 9, by + 3 + br, 3, 2, bk);
        this.px(bx + 16, by + 2, 3, 6, bk);
        this.px(bx + 17, by + wag, 2, 2, bk);
        this.px(bx + 18, by + 5 + (1 - wag), 2, 2, bk);
        return;
      }

      // 4) 重绘版：2.5D 侧躺伸大懒腰（黑前臂向前舒展、圆白躯干舒长、黑后腿向后蹬直！）
      if (st === 'side_stretch') {
        const ext = Math.sin(t * 2.2) > 0.15 ? 1 : 0;
        this.px(bx - 4 - ext, by + 6, 5 + ext, 2, bk);
        this.px(bx + 1, by + 2, 11, 5, w);
        this.px(bx + 3, by + 1, 7, 1, w);
        this.px(bx + 2, by + 6, 9, 2, sh);
        this.px(bx + 2, by + 2, 3, 5, bk);
        this.px(bx + 10, by + 5, 5 + ext, 2, bk);
        this.px(bx + 11, by + 4, 3, 2, bk);
        this.px(bx + 12, by + 2, 2, 2, w);
        this.px(bx - 1, by, 6, 5, w);
        this.px(bx, by - 1, 4, 1, w);
        this.px(bx - 1, by - 2, 2, 2, bk);
        this.px(bx + 3, by - 2, 2, 2, bk);
        this.px(bx, by + 1, 2, 2, bk);
        this.px(bx + 3, by + 1, 2, 2, bk);
        this.px(bx, by + 2, 1, 1, '#555555');
        this.px(bx + 3, by + 2, 1, 1, '#555555');
        this.px(bx + 1, by + 3, 2, 1, bk);
        this.px(bx, by + 4, 1, 1, pk);
        return;
      }

      // 3) 吃饭/喝水：盘腿端坐双手抱脆绿嫩竹子咔嚓啃！
      if (st === 'eat' || st === 'drink') {
        const chomp = Math.floor(t * 6) % 2;
        this.px(bx + 2, by + 2, 9, 7, w);
        this.px(bx + 1, by + 2, 11, 2, bk);
        this.px(bx, by + 7, 3, 2, bk);
        this.px(bx + 10, by + 7, 3, 2, bk);
        this.px(bx + 2, by - 6, 9, 1, w);
        this.px(bx + 1, by - 5, 11, 7, w);
        this.px(bx + 1, by - 7, 3, 2, bk);
        this.px(bx + 9, by - 7, 3, 2, bk);
        this.px(bx + 2, by - 4, 3, 3, bk);
        this.px(bx + 8, by - 4, 3, 3, bk);
        this.px(bx + 3, by - 3, 1, 1, w);
        this.px(bx + 9, by - 3, 1, 1, w);
        this.px(bx + 5, by - 1, 3, 1, bk);
        this.px(bx + 5, by, 3, chomp ? 2 : 1, chomp ? pk : '#444');
        this.px(bx + 2, by + 3 - chomp, 2, 2, bk);
        this.px(bx + 9, by + 3 - chomp, 2, 2, bk);
        if (st === 'eat') {
          this.px(bx + 4, by + 2 - chomp, 6, 2, g1);
          this.px(bx + 6, by + 2 - chomp, 1, 2, g2);
          this.px(bx + 10, by + 1 - chomp, 3, 1, g1);
          this.px(bx + 11, by - chomp, 2, 1, g2);
        } else {
          this.px(bx + 4, by + 2 - chomp, 4, 3, '#90e0ef');
          this.px(bx + 5, by + 2 - chomp, 2, 1, '#48cae4');
        }
        return;
      }

      // 4) 嫌弃虚空刨屎（吃到酸/辣或不爱吃的零食！）
      if (st === 'bury_food') {
        const paw = Math.floor(t * 10) % 2;
        this.px(bx + 2, by + 2, 9, 7, w);
        this.px(bx + 1, by + 2, 11, 2, bk);
        this.px(bx + 2, by - 6, 9, 1, w);
        this.px(bx + 1, by - 5, 11, 7, w);
        this.px(bx + 1, by - 7, 3, 2, bk);
        this.px(bx + 9, by - 7, 3, 2, bk);
        this.px(bx + 2, by - 4, 3, 3, bk);
        this.px(bx + 8, by - 4, 3, 3, bk);
        this.px(bx + 3, by - 3, 2, 1, w);
        this.px(bx + 8, by - 3, 2, 1, w);
        this.px(bx + 5, by - 1, 3, 1, bk);
        this.px(bx + 9 + paw, by + 6, 3, 2, bk);
        this.px(bx + 2, by + 7, 3, 2, bk);
        return;
      }

      // 5) 通用立体圆滚滚国宝大熊猫（走路摇晃迈短腿 / 跑轮 / 端坐卖萌 / 烤火 / 蓄力！）
      const isMoving = st === 'wander' || st === 'chase' || st === 'chase_mouse' || st === 'flee' || st === 'run_wheel';
      const step = st === 'run_wheel' ? (Math.floor(cat.wheelRunPhase || t * 10) % 2) : (Math.floor(t * 5) % 2);
      const blink = (Math.floor(t * 2) % 9) === 0 || st === 'loaf' || st === 'warm_heater' || st === 'window_breeze';
      this.px(bx + 2, by + 2, 9, 7 - squishY, w);
      this.px(bx + 1, by + 2, 11, 2, bk);
      this.px(bx + 1, by + 4, 2, 3, bk);
      this.px(bx + 10, by + 4, 2, 3, bk);
      this.px(bx + 2, by + 7 - (isMoving && step ? 1 : 0), 3, 2, bk);
      this.px(bx + 8, by + 7 - (isMoving && !step ? 1 : 0), 3, 2, bk);

      this.px(bx + 2, by - 6, 9, 1, w);
      this.px(bx + 1, by - 5, 11, 7, w);
      this.px(bx + 1, by - 7, 3, 2, bk);
      this.px(bx + 9, by - 7, 3, 2, bk);
      this.px(bx + 2, by - 4, 3, 3, bk);
      this.px(bx + 8, by - 4, 3, 3, bk);
      if (!blink) {
        const look = cat.dir < 0 ? 0 : 1;
        this.px(bx + 2 + look, by - 3, 1, 1, w);
        this.px(bx + 8 + look, by - 3, 1, 1, w);
      }
      this.px(bx + 5, by - 1, 3, 1, bk);
      this.px(bx + 5, by, 3, 1, '#555555');
      this.px(bx + 2, by, 1, 1, pk);
      this.px(bx + 10, by, 1, 1, pk);
    }

    /**
     * 🌟 7 大全新隐藏限定款全姿势专属像素绘师（全部享受统一 1px 像素黑边，绝不变形！）：
     * - garfield_vip (经典加菲猫): 半睁死鱼眼 + 捧拉丝千层面 + 跷脚瘫睡
     * - kitty (凯蒂猫): 左耳大红蝴蝶结 + 蓝背带裤 + 双手捧红苹果吃!
     * - xiaohei (罗小黑): 翠绿大眼 + 身边永驻两只蹦跶小黑咻
     * - maneki (招财猫): 三花耳 + 红项圈金判 + 举右爪疯狂招财
     * - luna (露娜): 蓝黑修长身 + 额头金月入夜闪光
     * - chi (小起): 永远迷你娇小奶猫 + 蹦蹦跳跳走 + 抱奶盆喝羊奶
     * - totoro (龙猫): 灰白大肚月牙斑 + 雨天自动撑绿荷叶伞
     */
    drawLegendSpecial(cat, gx, oy, squishY, game, t) {
      const id = cat.breedId;
      const st = cat.state;
      const bx = gx;
      const by = oy + squishY;
      const bob = Math.floor(t * 6) % 2;
      const br = Math.floor(t * 1.5) % 2;
      const isMoving = st === 'wander' || st === 'zoomies' || st === 'chase' || st === 'chase_mouse' || st === 'play_chase' || st === 'play_run' || st === 'flee' || st === 'run_wheel';
      const step = st === 'run_wheel' ? (Math.floor(cat.wheelRunPhase || t * 12) % 2) : (Math.floor(t * (isMoving ? 10 : 4)) % 2);
      const isSleeping = st === 'sleep' || st === 'belly_up' || st === 'side_stretch';

      // === 1. 🍝 经典加菲猫 ===
      if (id === 'garfield_vip') {
        const org = '#f77f00', dark = '#2b211e', crm = '#ffdd99', pk = '#ff8fab';
        if (isSleeping) {
          // V0.7.0 修正：单爪枕头的自然侧躺（身子侧卧而不是扭脖子肚皮朝天！）
          this.px(bx + 2, by + 3 - br, 12, 6 + br, org);
          this.px(bx + 5, by + 3 - br, 2, 2, dark); this.px(bx + 9, by + 3 - br, 2, 2, dark);
          this.px(bx + 3, by + 7, 9, 2, '#ff9f1c');
          this.px(bx + 14, by + 5, 3, 2, org); this.px(bx + 13, by + 7, 4, 2, org);
          this.px(bx + 16, by + 4 + br, 2, 2, dark);
          this.px(bx - 4, by + 1, 7, 7, org);
          this.px(bx - 4, by, 2, 1, org); this.px(bx + 1, by, 2, 1, org);
          this.px(bx - 3, by + 2, 2, 2, '#ffffff'); this.px(bx, by + 2, 2, 2, '#ffffff');
          this.px(bx - 3, by + 2, 2, 1, org); this.px(bx, by + 2, 2, 1, org);
          this.px(bx - 2, by + 3, 1, 1, dark); this.px(bx + 1, by + 3, 1, 1, dark);
          this.px(bx - 2, by + 4, 3, 2, crm); this.px(bx - 1, by + 4, 1, 1, pk);
          this.px(bx - 3, by + 7, 4, 2, org);
          if (st === 'sleep') this.drawZ(bx + 7, by - 4 - Math.floor((t * 1.6) % 7));
          return;
        }
        this.px(bx + 1, by + 2, 10, 7 - squishY, org);
        this.px(bx + 2, by + 3, 2, 1, dark); this.px(bx + 8, by + 3, 2, 1, dark);
        this.px(bx + 3, by + 5, 6, 3, '#ff9f1c');
        this.px(bx + 2, by + 8 - (isMoving && step ? 1 : 0), 3, 1, org);
        this.px(bx + 7, by + 8 - (isMoving && !step ? 1 : 0), 3, 1, org);
        this.px(bx + 11, by + 6, 2, 2, org); this.px(bx + 12, by + 5, 2, 1, dark);
        // 招牌大圆头 + 橘色半遮大白死鱼眼 + 奶油胖嘴套！
        this.px(bx + 1, by - 5, 10, 7, org);
        this.px(bx + 1, by - 7, 3, 2, org); this.px(bx + 8, by - 7, 3, 2, org);
        this.px(bx + 2, by - 4, 4, 3, '#ffffff'); this.px(bx + 6, by - 4, 4, 3, '#ffffff');
        this.px(bx + 2, by - 4, 4, 1, org); this.px(bx + 6, by - 4, 4, 1, org);
        const look = cat.dir < 0 ? 0 : 1;
        this.px(bx + 3 + look, by - 3, 1, 2, dark); this.px(bx + 7 + look, by - 3, 1, 2, dark);
        this.px(bx + 2, by - 1, 8, 3, crm); this.px(bx + 5, by - 1, 2, 1, pk);
        if (st === 'eat' || st === 'drink') {
          this.px(bx + 1, by + 3 - bob, 2, 2, org); this.px(bx + 9, by + 3 - bob, 2, 2, org);
          if (st === 'eat') {
            this.px(bx + 3, by + 2 - bob, 6, 1, '#ffd166');
            this.px(bx + 3, by + 3 - bob, 6, 1, '#e63946');
            this.px(bx + 3, by + 4 - bob, 6, 1, '#f4a261');
            this.px(bx + 3, by + 5 - bob, 6, 1, '#e63946');
          } else {
            this.px(bx + 4, by + 2 - bob, 4, 3, '#90e0ef');
          }
        } else if (st === 'bury_food') {
          this.px(bx + 9 + bob, by + 6, 3, 2, crm);
        }
        return;
      }

      // === 2. 🎀 凯蒂猫 Hello Kitty（V0.7.0 重绘侧躺午睡 + 定时抛 Wink 媚眼！） ===
      if (id === 'kitty') {
        const w = '#ffffff', red = '#e63946', blue = '#3a86ff', yel = '#ffd166', bk = '#1d1d24';
        if (isSleeping) {
          // 安心横向侧睡：双耳+蝴蝶结顺着身子横向平卧！
          this.px(bx - 4, by + 1, 2, 2, w); this.px(bx - 4, by + 6, 2, 2, w);
          this.px(bx - 3, by, 3, 3, red); this.px(bx - 2, by + 1, 1, 1, '#ff8fa3');
          this.px(bx - 2, by + 1, 6, 8, w);
          this.px(bx, by + 3, 1, 1, bk); this.px(bx, by + 6, 1, 1, bk);
          this.px(bx + 1, by + 4, 1, 2, yel);
          this.px(bx + 4, by + 2, 2, 6, red);
          this.px(bx + 6, by + 2 - br, 7, 6 + br, blue);
          this.px(bx + 8, by + 5, 2, 2, w);
          this.px(bx + 13, by + 3, 3, 2, w); this.px(bx + 13, by + 6, 3, 2, w);
          if (st === 'sleep') this.drawZ(bx + 6, by - 4 - Math.floor((t * 1.6) % 7));
          return;
        }
        this.px(bx + 2, by + 2, 8, 6 - squishY, blue);
        this.px(bx + 2, by + 2, 8, 2, red);
        this.px(bx + 3, by + 2, 1, 2, blue); this.px(bx + 8, by + 2, 1, 2, blue);
        this.px(bx + 3, by + 4, 1, 1, yel); this.px(bx + 8, by + 4, 1, 1, yel);
        this.px(bx + 2, by + 8 - (isMoving && step ? 1 : 0), 3, 1, w);
        this.px(bx + 7, by + 8 - (isMoving && !step ? 1 : 0), 3, 1, w);
        // 圆润纯白大头 + 左耳大红蝴蝶结 + 黑豆眼（winkTimer > 0 时右眼俏皮眨眼 😉 + 腮红星光！）
        this.px(bx + 1, by - 5, 10, 7, w); this.px(bx + 2, by - 6, 8, 1, w);
        this.px(bx + 1, by - 7, 3, 2, w); this.px(bx + 8, by - 7, 3, 2, w);
        this.px(bx + 7, by - 7, 5, 3, red); this.px(bx + 9, by - 6, 1, 1, '#ff8fa3');
        const isWink = (cat.winkTimer || 0) > 0;
        this.px(bx + 3, by - 2, 1, 2, bk);
        if (isWink) {
          this.px(bx + 7, by - 2, 2, 1, bk);
          this.px(bx + 8, by - 1, 1, 1, bk);
          this.px(bx + 2, by, 1, 1, '#ff8fa3');
          this.px(bx + 9, by, 1, 1, '#ff8fa3');
          this._deferredEffects.push(() => {
            this.px(bx + 12, by - 5, 1, 3, '#ffd166');
            this.px(bx + 11, by - 4, 3, 1, '#ffd166');
          });
        } else {
          this.px(bx + 8, by - 2, 1, 2, bk);
        }
        this.px(bx + 5, by - 1, 2, 1, yel);
        this.px(bx, by - 2, 1, 1, bk); this.px(bx + 11, by - 2, 1, 1, bk);

        if (st === 'eat' || st === 'drink') {
          // 🍎 修正：双手稳稳在胸前捧着红苹果（喝水时捧粉色小茶杯）！
          this.px(bx + 2, by + 2 - bob, 2, 2, w); // 左白手捧住！
          this.px(bx + 8, by + 2 - bob, 2, 2, w); // 右白手捧住！
          if (st === 'eat') {
            this.px(bx + 4, by + 2 - bob, 4, 3, red);
            this.px(bx + 5, by + 1 - bob, 2, 1, '#52b788');
            this.px(bx + 5, by + 2 - bob, 1, 1, '#ff8fa3');
          } else {
            this.px(bx + 4, by + 2 - bob, 4, 3, '#ffcad4');
            this.px(bx + 5, by + 2 - bob, 2, 1, '#ffffff');
          }
        } else if (st === 'bury_food') {
          this.px(bx, by + 4, 2, 2, w);
          this.px(bx + 9 + bob, by + 5, 3, 2, w);
        } else {
          const wave = (st === 'stand' || st === 'sit' || st === 'cuddle') ? (bob ? -2 : -1) : 0;
          this.px(bx, by + 3 + wave, 2, 2, w);
          this.px(bx + 10, by + 3, 2, 2, w);
        }
        return;
      }

      // === 3. 🌑 罗小黑（身边永驻两只蹦跶小黑咻！） ===
      if (id === 'xiaohei') {
        const bk = '#1e1e26', grn = '#70e000', grn2 = '#ccff33', ear = '#3c3c48';
        const h1y = by - 3 + Math.round(Math.sin(t * 5) * 2);
        const h2y = by + 2 + Math.round(Math.cos(t * 5.5) * 2);
        this.px(bx - 4, h1y, 3, 3, bk); this.px(bx - 3, h1y + 1, 1, 1, '#ffffff');
        this.px(bx + 13, h2y, 3, 3, bk); this.px(bx + 14, h2y + 1, 1, 1, '#ffffff');

        if (isSleeping) {
          this.px(bx + 1, by + 3 + br, 10, 6 - br, bk);
          this.px(bx + 2, by + 2 + br, 2, 1, bk); this.px(bx + 6, by + 2 + br, 2, 1, bk);
          this.px(bx + 3, by + 5, 2, 1, grn); this.px(bx + 6, by + 5, 2, 1, grn);
          if (st === 'sleep') this.drawZ(bx + 8, by - 4 - Math.floor((t * 1.6) % 7));
          return;
        }
        const hop = isMoving ? (step ? -1 : 0) : 0;
        this.px(bx + 3, by + 3 + hop, 6, 6 - squishY, bk);
        this.px(bx + 10, by + 5 + hop, 2, 2, bk); this.px(bx + 11, by + 3 + hop, 1, 2, bk);
        this.px(bx + 2, by - 4 + hop, 8, 7, bk);
        this.px(bx + 2, by - 6 + hop, 2, 2, bk); this.px(bx + 8, by - 6 + hop, 2, 2, bk);
        this.px(bx + 3, by - 5 + hop, 1, 1, ear); this.px(bx + 8, by - 5 + hop, 1, 1, ear);
        this.px(bx + 3, by - 2 + hop, 2, 3, grn); this.px(bx + 7, by - 2 + hop, 2, 3, grn);
        this.px(bx + 3, by - 2 + hop, 1, 1, grn2); this.px(bx + 7, by - 2 + hop, 1, 1, grn2);
        this.px(bx + 4, by - 1 + hop, 1, 2, '#111111'); this.px(bx + 7, by - 1 + hop, 1, 2, '#111111');
        if (st === 'eat' || st === 'drink') {
          this.px(bx + 2, by + 3 - bob, 2, 2, bk); this.px(bx + 8, by + 3 - bob, 2, 2, bk);
          this.px(bx + 4, by + 2 - bob, 4, 2, st === 'eat' ? '#ff9f1c' : '#90e0ef');
        } else if (st === 'bury_food') {
          this.px(bx + 9 + bob, by + 6, 3, 2, bk);
        }
        return;
      }

      // === 4. 🌸 招财猫（定时举右爪疯狂招财！） ===
      if (id === 'maneki') {
        const w = '#fffdf7', red = '#e63946', gold = '#ffd166', org = '#f77f00', bk = '#2b211e';
        if (isSleeping) {
          this.px(bx + 1, by + 3 + br, 10, 6 - br, w);
          this.px(bx + 2, by + 2, 3, 2, org); this.px(bx + 7, by + 3, 3, 2, bk);
          this.px(bx + 2, by + 6, 2, 1, bk); this.px(bx + 6, by + 6, 2, 1, bk);
          this.px(bx + 4, by + 7, 3, 1, red);
          if (st === 'sleep') this.drawZ(bx + 8, by - 4 - Math.floor((t * 1.6) % 7));
          return;
        }
        this.px(bx + 1, by + 2, 10, 7 - squishY, w);
        this.px(bx + 2, by + 2, 8, 1, red); this.px(bx + 5, by + 2, 2, 2, gold);
        this.px(bx + 4, by + 4, 4, 4, gold); this.px(bx + 5, by + 5, 2, 2, '#d4822a');
        this.px(bx + 2, by + 8 - (isMoving && step ? 1 : 0), 3, 1, w);
        this.px(bx + 7, by + 8 - (isMoving && !step ? 1 : 0), 3, 1, w);
        // 招牌招财右爪（maneki_beckon 时疯狂快速招财，平时微微招手！）
        const wave = st === 'maneki_beckon' ? (Math.floor(t * 9) % 2) * 2 : (Math.floor(t * 2.5) % 2);
        this.px(bx, by - 1 + wave, 2, 4, w);
        this.px(bx, by - 1 + wave, 2, 1, '#ff9ebb');
        this.px(bx + 10, by + 4, 2, 3, w);
        this.px(bx + 2, by - 5, 8, 7, w);
        this.px(bx + 2, by - 7, 2, 2, org); this.px(bx + 8, by - 7, 2, 2, bk);
        this.px(bx + 2, by - 5, 2, 2, org); this.px(bx + 8, by - 4, 2, 2, bk);
        this.px(bx + 3, by - 2, 2, 1, bk); this.px(bx + 7, by - 2, 2, 1, bk);
        this.px(bx + 5, by - 1, 2, 1, red);
        if (st === 'eat' || st === 'drink') {
          this.px(bx + 4, by + 3 - bob, 4, 2, st === 'eat' ? '#4cc9f0' : '#90e0ef');
        }
        return;
      }

      // === 5. 🌙 露娜 · 月野黑猫（入夜额头金色弯月发光，绝不隐身！） ===
      if (id === 'luna') {
        const navy = '#23203b', dark = '#161429', moon = '#ffd60a', eye = '#e63946', ear = '#9d4edd';
        const nightGlow = game.timeOfDay === 'night' || st === 'stand' || st === 'watch_bird';
        const moonC = (nightGlow && bob) ? '#fff3b0' : moon;
        if (isSleeping) {
          this.px(bx + 1, by + 3 + br, 10, 6 - br, navy);
          this.px(bx + 2, by + 2, 2, 1, navy); this.px(bx + 6, by + 2, 2, 1, navy);
          this.px(bx + 4, by + 3, 2, 1, moonC);
          this.px(bx + 3, by + 6, 2, 1, '#ffffff'); this.px(bx + 6, by + 6, 2, 1, '#ffffff');
          if (st === 'sleep') this.drawZ(bx + 8, by - 4 - Math.floor((t * 1.6) % 7));
          return;
        }
        this.px(bx + 3, by + 2, 6, 7 - squishY, navy);
        this.px(bx + 4, by + 4, 4, 5 - squishY, '#2d294d');
        this.px(bx + 3, by + 8 - (isMoving && step ? 1 : 0), 2, 1, navy);
        this.px(bx + 7, by + 8 - (isMoving && !step ? 1 : 0), 2, 1, navy);
        this.px(bx + 9, by + 6, 2, 2, navy); this.px(bx + 11, by + 3, 1, 4, navy); this.px(bx + 10, by + 2, 2, 1, dark);
        this.px(bx + 2, by - 4, 8, 6, navy);
        this.px(bx + 2, by - 7, 2, 3, navy); this.px(bx + 8, by - 7, 2, 3, navy);
        this.px(bx + 3, by - 6, 1, 2, ear); this.px(bx + 8, by - 6, 1, 2, ear);
        this.px(bx + 5, by - 4, 2, 1, moonC); this.px(bx + 5, by - 3, 1, 1, moonC); this.px(bx + 6, by - 3, 1, 1, '#ffbe0b');
        this.px(bx + 3, by - 1, 2, 2, eye); this.px(bx + 7, by - 1, 2, 2, eye);
        this.px(bx + 3, by - 1, 1, 1, '#ffffff'); this.px(bx + 7, by - 1, 1, 1, '#ffffff');
        this.px(bx + 5, by + 1, 2, 1, '#ff8fab');
        if (st === 'eat' || st === 'drink') {
          this.px(bx + 4, by + 3 - bob, 4, 2, st === 'eat' ? '#ffe6a7' : '#90e0ef');
        } else if (st === 'bury_food') {
          this.px(bx + 9 + bob, by + 6, 3, 2, navy);
        }
        return;
      }

      // === 6. 🍼 甜甜私房猫 · 小起（永远娇小迷你奶猫，走路一蹦一蹦！） ===
      if (id === 'chi') {
        const g = '#c8ccd0', stC = '#5c636a', w = '#ffffff', pk = '#ff9ebb';
        if (isSleeping) {
          this.px(bx + 2, by + 4 + br, 8, 5 - br, g);
          this.px(bx + 4, by + 4 + br, 2, 1, stC); this.px(bx + 7, by + 4 + br, 2, 1, stC);
          this.px(bx + 3, by + 7, 2, 1, '#222222'); this.px(bx + 6, by + 7, 2, 1, '#222222');
          if (st === 'sleep') this.drawZ(bx + 8, by - 2 - Math.floor((t * 1.6) % 6));
          return;
        }
        const hop = isMoving ? (step ? -2 : 0) : 0;
        this.px(bx + 3, by + 4 + hop, 6, 5 - squishY, g);
        this.px(bx + 4, by + 5 + hop, 4, 4 - squishY, w);
        this.px(bx + 9, by + 7 + hop, 2, 1, stC);
        this.px(bx + 2, by - 2 + hop, 8, 6, g);
        this.px(bx + 3, by + 1 + hop, 6, 3, w);
        this.px(bx + 2, by - 4 + hop, 2, 2, g); this.px(bx + 8, by - 4 + hop, 2, 2, g);
        this.px(bx + 3, by - 3 + hop, 1, 1, pk); this.px(bx + 8, by - 3 + hop, 1, 1, pk);
        this.px(bx + 4, by - 2 + hop, 1, 2, stC); this.px(bx + 6, by - 2 + hop, 1, 2, stC); this.px(bx + 7, by - 2 + hop, 1, 1, stC);
        this.px(bx + 3, by + hop, 2, 2, '#1d1d24'); this.px(bx + 7, by + hop, 2, 2, '#1d1d24');
        this.px(bx + 3, by + hop, 1, 1, '#ffffff'); this.px(bx + 7, by + hop, 1, 1, '#ffffff');
        this.px(bx + 5, by + 2 + hop, 2, 1, pk);
        if (st === 'eat' || st === 'drink') {
          this.px(bx + 2, by + 5 - bob, 2, 2, w); this.px(bx + 8, by + 5 - bob, 2, 2, w);
          this.px(bx + 3, by + 4 - bob, 6, 3, '#90e0ef');
          this.px(bx + 4, by + 4 - bob, 4, 1, '#ffffff');
        } else if (st === 'bury_food') {
          this.px(bx + 9 + bob, by + 7, 3, 2, w);
        }
        return;
      }

      // === 7. 🍃 森林龙猫 Totoro（V0.7.0 重绘真仰躺：脸鼻朝天+双尖耳水平贴地+大肚皮顶荷叶！） ===
      if (id === 'totoro') {
        const g = '#7d858c', dg = '#5a626a', crm = '#f4f1de', leaf = '#52b788', leaf2 = '#2d6a4f';
        if (isSleeping) {
          const wag = Math.floor(t * 2.5) % 2;
          // 水平向后贴地的双长尖耳！
          this.px(bx - 6, by + 2, 4, 2, g);
          this.px(bx - 7, by + 5, 5, 2, dg);
          // 仰躺平枕的龙猫头（脸/鼻子/闭眼/胡须全部朝向天空！）
          this.px(bx - 2, by + 1, 6, 7, g);
          this.px(bx - 1, by, 4, 1, g);
          this.px(bx - 1, by, 2, 1, '#222222');
          this.px(bx, by + 2, 1, 2, '#222222');
          this.px(bx + 2, by, 1, 1, '#333333');
          // 朝天呼吸起伏的巨大月牙奶油圆肚 + 肚皮小绿叶！
          this.px(bx + 4, by - 1 - br, 11, 9 + br, g);
          this.px(bx + 5, by - 2 - br, 9, 1, crm);
          this.px(bx + 4, by - 1 - br, 10, 5 + br, crm);
          this.px(bx + 6, by - br, 1, 2, dg);
          this.px(bx + 9, by - 1 - br, 1, 2, dg);
          this.px(bx + 12, by - br, 1, 2, dg);
          this.px(bx + 8, by - 4 - br, 3, 2, leaf);
          this.px(bx + 9, by - 5 - br, 2, 1, leaf2);
          // 搭在肚边的短爪 + 右侧脚丫
          this.px(bx + 6, by + 4, 3, 2, dg);
          this.px(bx + 15, by + 3, 2, 4, g);
          this.px(bx + 16, by + 2 + wag, 2, 2, dg);
          this.px(bx + 15, by + 6, 3, 2, dg);
          if (st === 'sleep') this.drawZ(bx + 9, by - 8 - Math.floor((t * 1.6) % 7));
          return;
        }
        this.px(bx, by, 12, 9 - squishY, g);
        this.px(bx + 1, by - 2, 10, 3, g);
        this.px(bx + 2, by + 2, 8, 6 - squishY, crm);
        this.px(bx + 3, by + 3, 2, 1, dg); this.px(bx + 7, by + 3, 2, 1, dg); this.px(bx + 5, by + 5, 2, 1, dg);
        this.px(bx + 2, by + 9 - (isMoving && step ? 1 : 0), 3, 1, dg);
        this.px(bx + 7, by + 9 - (isMoving && !step ? 1 : 0), 3, 1, dg);
        this.px(bx + 2, by - 6, 2, 4, g); this.px(bx + 8, by - 6, 2, 4, g);
        this.px(bx + 2, by - 2, 2, 2, '#ffffff'); this.px(bx + 8, by - 2, 2, 2, '#ffffff');
        this.px(bx + 3, by - 2, 1, 1, '#111111'); this.px(bx + 8, by - 2, 1, 1, '#111111');
        this.px(bx + 5, by - 1, 2, 1, '#222222');
        const isRainy = game.weatherCondition === 'rain' || game.weatherCondition === 'storm' || st === 'stand' || st === 'watch_bird';
        if (isRainy) {
          this.px(bx + 11, by - 7, 1, 12, '#6b4c3e');
          this.px(bx + 2, by - 10, 14, 3, leaf);
          this.px(bx + 4, by - 11, 10, 1, leaf2);
        } else {
          this.px(bx + 5, by - 5, 2, 2, leaf);
          this.px(bx + 6, by - 6, 2, 1, leaf2);
        }
        if (st === 'eat' || st === 'drink') {
          this.px(bx + 2, by + 3 - bob, 2, 2, g); this.px(bx + 8, by + 3 - bob, 2, 2, g);
          this.px(bx + 4, by + 2 - bob, 4, 3, st === 'eat' ? '#b0723b' : '#90e0ef');
          if (st === 'eat') this.px(bx + 4, by + 1 - bob, 4, 1, '#5c3a21');
        }
      }
    }

    drawCat(cat, game, t) {
      // 打架烟雾团、住院不在家(at_vet)、溜去一楼绿化带(escaped)、钻进晃动纸箱(hide_box)、新领养应激躲箱内、正在智能猫砂机舱内、或钻入猫爬架窝洞/帐篷/太空舱吊篮时不画整只猫（由家具顶部状态猫猫头清晰标示！）
      const sp = cat.spotId && C.SPOTS ? C.SPOTS[cat.spotId] : null;
      const inEnclosedNest = Boolean(
        sp && sp.enclosed &&
        cat.state !== 'wander' && cat.state !== 'jump' && cat.state !== 'jump_prep' &&
        cat.state !== 'jump_slip' && cat.state !== 'jump_fall' && cat.state !== 'fight'
      );
      if (
        cat.state === 'fight' ||
        cat.state === 'at_vet' ||
        cat.state === 'escaped' ||
        cat.state === 'hide_box' ||
        inEnclosedNest ||
        ((cat.state === 'poop' || cat.state === 'bury') && cat.inSmartLitterId) ||
        (cat.state === 'stress' && cat.spotId === 'cardboardBox')
      ) return;

      const meta = cat.breedMeta || {};
      const indoorTemp = game.getIndoorTemp ? game.getIndoorTemp() : 22;
      let { body, stripe, belly, ear, eye } = cat.palette;

      // 👀 V0.7.0 重绘 + 严格家具边沿裁切：只有家具真实在身边才画半脸，并精准沿家具边缘 clip 绝不漏出隐藏半脸！
      if (cat.state === 'peek_behind') {
        const edgeX = Math.round(cat.x);
        const py0 = Math.round(cat.y);
        const side = cat.peekSide || 1;
        const blink = (Math.floor(t * 2) % 7) === 0;
        const lean = Math.sin(t * 2.0 + (cat.pitch || 1) * 3) > -0.35 ? 1 : 0;
        const hx = side > 0 ? (edgeX - 4 + lean) : (edgeX - 4 - lean);
        const isSiamese = cat.breedId === 'siamese';

        this._beginCatBuffer(hx, py0);
        if (meta.specialPanda) {
          this.px(hx, py0, 8, 6, '#fcfcfc'); this.px(hx + 1, py0 - 1, 6, 1, '#fcfcfc');
          this.px(hx, py0 - 2, 2, 2, '#1e1e24'); this.px(hx + 6, py0 - 2, 2, 2, '#1e1e24');
          this.px(hx + 1, py0 + 1, 2, 2, '#1e1e24'); this.px(hx + 5, py0 + 1, 2, 2, '#1e1e24');
          if (!blink) { this.px(hx + 2, py0 + 2, 1, 1, '#fcfcfc'); this.px(hx + 5, py0 + 2, 1, 1, '#fcfcfc'); }
          this.px(hx + 3, py0 + 3, 2, 1, '#1e1e24');
        } else if (meta.specialDora) {
          this.px(hx, py0 - 1, 8, 7, '#1e96fc');
          this.px(hx + 1, py0 + 1, 6, 5, '#ffffff');
          this.px(hx + 1, py0, 2, 2, '#ffffff'); this.px(hx + 5, py0, 2, 2, '#ffffff');
          if (!blink) { this.px(hx + 2, py0 + 1, 1, 1, '#111'); this.px(hx + 5, py0 + 1, 1, 1, '#111'); }
          this.px(hx + 3, py0 + 2, 2, 2, '#e63946');
        } else if (meta.specialKitty) {
          this.px(hx, py0, 8, 6, '#ffffff'); this.px(hx + 1, py0 - 1, 6, 1, '#ffffff');
          this.px(hx, py0 - 2, 2, 2, '#ffffff'); this.px(hx + 6, py0 - 2, 2, 2, '#ffffff');
          if (side < 0) { this.px(hx - 1, py0 - 2, 4, 2, '#e63946'); this.px(hx, py0 - 1, 1, 1, '#ff8fa3'); }
          else { this.px(hx + 5, py0 - 2, 4, 2, '#e63946'); this.px(hx + 7, py0 - 1, 1, 1, '#ff8fa3'); }
          if (!blink) { this.px(hx + 1, py0 + 2, 1, 2, '#1d1d24'); this.px(hx + 6, py0 + 2, 1, 2, '#1d1d24'); }
          this.px(hx + 3, py0 + 3, 2, 1, '#ffd166');
        } else if (meta.specialTotoro) {
          this.px(hx, py0, 8, 6, '#7d858c'); this.px(hx + 1, py0 - 1, 6, 1, '#7d858c');
          this.px(hx + 1, py0 - 4, 2, 3, '#7d858c'); this.px(hx + 5, py0 - 4, 2, 3, '#7d858c');
          this.px(hx + 1, py0 + 1, 2, 2, '#ffffff'); this.px(hx + 5, py0 + 1, 2, 2, '#ffffff');
          if (!blink) { this.px(hx + 2, py0 + 1, 1, 1, '#111'); this.px(hx + 5, py0 + 1, 1, 1, '#111'); }
          this.px(hx + 3, py0 + 3, 2, 1, '#222');
          this.px(hx - 1, py0 + 3, 2, 1, '#5a626a'); this.px(hx + 7, py0 + 3, 2, 1, '#5a626a');
        } else if (meta.specialXiaohei) {
          this.px(hx, py0, 8, 6, '#1e1e26');
          this.px(hx, py0 - 2, 2, 2, '#1e1e26'); this.px(hx + 6, py0 - 2, 2, 2, '#1e1e26');
          this.px(hx + 1, py0 - 1, 1, 1, '#3c3c48'); this.px(hx + 6, py0 - 1, 1, 1, '#3c3c48');
          if (!blink) {
            this.px(hx + 1, py0 + 1, 2, 3, '#70e000'); this.px(hx + 5, py0 + 1, 2, 3, '#70e000');
            this.px(hx + 2, py0 + 2, 1, 2, '#111'); this.px(hx + 5, py0 + 2, 1, 2, '#111');
          }
        } else {
          this.px(hx, py0, 8, 6, body);
          this.px(hx, py0 - 2, 2, 2, isSiamese ? stripe : body);
          this.px(hx + 6, py0 - 2, 2, 2, isSiamese ? stripe : body);
          this.px(hx + 1, py0 - 1, 1, 1, ear);
          this.px(hx + 6, py0 - 1, 1, 1, ear);
          this.px(hx, py0 + 2, 1, 1, stripe);
          this.px(hx + 7, py0 + 2, 1, 1, stripe);
          this.px(hx + 3, py0, 2, 1, stripe);
          if (isSiamese) this.px(hx + 2, py0 + 2, 4, 3, stripe);
          if (!blink) {
            this.px(hx + 1, py0 + 2, 1, 2, cat.oddEyes ? '#4cc9f0' : eye);
            this.px(hx + 6, py0 + 2, 1, 2, cat.oddEyes ? '#ffb703' : eye);
          }
          this.px(hx + 3, py0 + 4, 2, 1, '#ff9ebb');
        }
        // 严格沿家具立边裁切，确保隐藏那半张脸绝不漏到空地上！
        this.ctx.save();
        this.ctx.beginPath();
        if (side > 0) this.ctx.rect(edgeX, py0 - 10, 24, 26);
        else this.ctx.rect(edgeX - 24, py0 - 10, 24, 26);
        this.ctx.clip();
        this._endCatBuffer(true);
        this.ctx.restore();
        return;
      }

      // 躲在床底 / 沙发底镂空暗缝里：只露出一半眨眼猫脑袋，或者一截左右晃动的尾巴（同样带 1px 清晰黑边！）
      if (cat.state === 'hide_under') {
        const hx = Math.round(cat.x);
        const hy = Math.round(cat.y);
        this._beginCatBuffer(hx, hy);
        if (cat.hidePeek === 'tail') {
          const sw = Math.round(Math.sin(t * 6) * 2);
          this.px(hx + 2, hy - 1, 6, 2, body);
          this.px(hx + 4, hy - 1, 2, 2, stripe);
          this.px(hx + 7, hy - 1 + Math.round(sw * 0.5), 4, 2, meta.specialDora ? '#e63946' : body);
          if (!meta.specialDora) this.px(hx + 9, hy - 1 + Math.round(sw * 0.5), 2, 2, stripe);
        } else {
          // 从缝隙里警惕探出半个小猫脑袋并眨眼！
          const blink = (Math.floor(t * 2) % 8) === 0;
          if (meta.specialDora) {
            this.px(hx + 2, hy - 3, 8, 4, '#1e96fc');
            this.px(hx + 3, hy - 1, 6, 2, '#ffffff');
            this.px(hx + 4, hy - 2, 1, 1, '#111');
            this.px(hx + 7, hy - 2, 1, 1, '#111');
            this.px(hx + 5, hy - 1, 2, 1, '#e63946');
          } else {
            this.px(hx + 2, hy - 2, 8, 3, body);
            this.px(hx + 2, hy - 3, 2, 1, cat.breedId === 'siamese' ? stripe : body);
            this.px(hx + 8, hy - 3, 2, 1, cat.breedId === 'siamese' ? stripe : body);
            if (!blink) {
              this.px(hx + 4, hy - 1, 1, 1, cat.oddEyes ? '#4cc9f0' : eye);
              this.px(hx + 7, hy - 1, 1, 1, cat.oddEyes ? '#ffb703' : eye);
            }
            this.px(hx + 5, hy, 2, 1, '#ff9ebb');
          }
        }
        this._endCatBuffer(true);
        return;
      }

      // 梗 #9：⛏️ 暹罗猫随室温动态变“挖煤工”（越冷脸耳越焦黑，越暖越浅！）
      if (cat.breedId === 'siamese') {
        if (indoorTemp <= 14) { stripe = '#1d1410'; ear = '#1d1410'; }
        else if (indoorTemp <= 19) { stripe = '#3d2b1f'; ear = '#3d2b1f'; }
        else if (indoorTemp >= 24) { stripe = '#7a5c47'; ear = '#6b4d3a'; }
      }

      // 梗 #10：🐈‍⬛ 煤球黑猫入夜“隐身”（身体融进夜色，只剩两只亮黄大眼睛！）
      const nightStealthActive = Boolean(meta.nightStealth && game.timeOfDay === 'night');
      if (nightStealthActive) {
        body = '#16161f';
        stripe = '#101018';
        belly = '#1a1a24';
        ear = '#1d1d28';
        eye = '#ffe600';
      }

      const gx = Math.round(cat.x) + (cat.state === 'window_danger' ? Math.round(Math.sin(t * 14)) : 0);
      const gy = Math.round(cat.y);
      const oz = Math.round(cat.z);
      const oy = gy - oz;
      const isSelected = game.selectedCatId === cat.id;
      const hasSweater = Boolean(meta.hairless && game.furniture && game.furniture.sphynxSweater);

      const sq = cat.squash > 0 ? Math.sin((cat.squash / 0.28) * Math.PI) : 0;
      const squishY = sq > 0.1 ? 1 : 0;

      const step = cat.state === 'run_wheel'
        ? (Math.floor(cat.wheelRunPhase || t * 10) % 2)
        : Math.floor(t * (cat.state === 'zoomies' || cat.state === 'chase' || cat.state === 'chase_mouse' || cat.state === 'chase_critter' || cat.state === 'play_chase' || cat.state === 'play_run' ? 12 : 4.5)) % 2;

      const inMidAir = cat.state === 'jump' || cat.state === 'jump_slip' || cat.state === 'jump_fall';
      if (cat.state !== 'ride_vac' && cat.state !== 'run_wheel') {
        const shadowY = inMidAir ? gy + 8 : oy + 8;
        const shadowScale = inMidAir ? Math.max(0.5, 1 - oz / 95) : 1;
        const sw = Math.max(6, Math.round(11 * shadowScale));
        this.px(gx + Math.round((12 - sw) / 2), shadowY, sw, 2, 'rgba(35, 18, 10, 0.26)');
      }

      if (game.showZGuide && oz > 1) {
        for (let y = oy + 9; y < gy + 8; y += 3) {
          this.px(gx + 6, y, 1, 2, '#00f5d4');
        }
        this.px(gx + 5, gy + 8, 3, 1, '#00f5d4');
      }

      if (isSelected) {
        this.px(gx + 1, oy + 9, 10, 1, 'rgba(255, 230, 167, 0.8)');
      }

      // 🌟 隐藏款「未来蓝胖子(机器猫)」全状态走专属像素绘师 + 穿戴套装 + 统一 1px 像素黑边！
      if (meta.specialDora) {
        this._beginCatBuffer(gx, oy, cat.dirtiness, cat.wetness);
        this.drawDoraemon(cat, gx, oy, squishY, t);
        this.drawCatOutfit(cat, gx, oy, squishY, t);
        if (game.getAlphaCatId && game.getAlphaCatId() === cat.id && cat.state !== 'sleep') {
          this.drawAlphaCrown(cat, gx, oy, squishY, t);
        }
        this._endCatBuffer(true);
        if (game.isCatBirthdayToday && game.isCatBirthdayToday(cat)) {
          this.drawBirthdayCakeHalo(cat, gx, oy, t);
        }
        if (cat.bubble) {
          this.drawBubble(gx + 1, oy - 16, cat.bubble, t);
        }
        return;
      }

      // 🐼 隐藏款「国宝大熊猫(滚滚)」全状态走专属像素绘师 + 穿戴套装 + 统一 1px 像素黑边！
      if (meta.specialPanda) {
        this._beginCatBuffer(gx, oy, cat.dirtiness, cat.wetness);
        this.drawPanda(cat, gx, oy, squishY, t);
        this.drawCatOutfit(cat, gx, oy, squishY, t);
        if (game.getAlphaCatId && game.getAlphaCatId() === cat.id && cat.state !== 'sleep') {
          this.drawAlphaCrown(cat, gx, oy, squishY, t);
        }
        this._endCatBuffer(true);
        if (game.isCatBirthdayToday && game.isCatBirthdayToday(cat)) {
          this.drawBirthdayCakeHalo(cat, gx, oy, t);
        }
        if (cat.bubble) {
          this.drawBubble(gx + 1, oy - 16, cat.bubble, t);
        }
        return;
      }

      // 🌟 7 大全新隐藏限定款（加菲猫 / 凯蒂猫 / 罗小黑 / 招财猫 / 露娜 / 小起 / 龙猫）全状态走专属像素绘师 + 穿戴套装！
      if (
        meta.specialGarfield || meta.specialKitty || meta.specialXiaohei ||
        meta.specialManeki || meta.specialLuna || meta.specialChi || meta.specialTotoro
      ) {
        this._beginCatBuffer(gx, oy, cat.dirtiness, cat.wetness);
        this.drawLegendSpecial(cat, gx, oy, squishY, game, t);
        this.drawCatOutfit(cat, gx, oy, squishY, t);
        if (game.getAlphaCatId && game.getAlphaCatId() === cat.id && cat.state !== 'sleep') {
          this.drawAlphaCrown(cat, gx, oy, squishY, t);
        }
        this._endCatBuffer(true);
        if (game.isCatBirthdayToday && game.isCatBirthdayToday(cat)) {
          this.drawBirthdayCakeHalo(cat, gx, oy, t);
        }
        if (cat.bubble) {
          this.drawBubble(gx + 1, oy - 16, cat.bubble, t);
        }
        return;
      }

      // 🍼 V0.8.0 新生迷你小奶猫专属绘制（紧凑圆润 8×6 奶猫体格，支持双亲遗传色/异瞳/被妈妈叼后颈/吃奶/学砂盆/学捕猎 + 统一 1px 像素黑边！）
      if (cat.isBaby) {
        this._beginCatBuffer(gx, oy, cat.dirtiness, cat.wetness);
        this.drawBabyKitten(cat, gx, oy, squishY, body, stripe, belly, ear, eye, t);
        this._endCatBuffer(!nightStealthActive);
        if (game.isCatBirthdayToday && game.isCatBirthdayToday(cat)) {
          this.drawBirthdayCakeHalo(cat, gx, oy, t);
        }
        if (cat.bubble) {
          this.drawBubble(gx, oy - 11, cat.bubble, t);
        }
        return;
      }

      // 开启猫猫本体离屏绘制（黑猫入夜隐身时自动跳过黑边，保留只剩两只亮黄大眼彩蛋！）
      this._beginCatBuffer(gx, oy, cat.dirtiness, cat.wetness);

      if (cat.state === 'jump_prep' || cat.state === 'teach_hunt') {
        // 🦘 经典跳高前蓄力：前身压低贴地 + 后臀微翘扭动校准 + 尾巴左右摇动 + 抬头盯高台！
        const flip = cat.dir < 0;
        const wiggle = Math.floor(t * 14) % 2;
        const tailSw = Math.round(Math.sin(t * 18) * 2);
        const bx = gx + 1;
        if (!flip) {
          // 朝右蓄力：左侧后臀微翘轻晃、右侧前胸压低、低尾快速左右摆！
          this.px(bx - 3, oy + 5 + Math.round(tailSw * 0.5), 4, 2, stripe); // 摇摆低尾
          this.px(bx, oy + 2 + wiggle, 5, 5, body);                         // 翘起微晃的后臀
          this.px(bx + 1, oy + 2 + wiggle, 2, 2, stripe);
          this.px(bx + 4, oy + 4, 5, 4, body);                              // 压低的前胸
          this.px(bx + 5, oy + 7, 4, 1, belly);
          this.px(bx + 1, oy + 7, 2, 2, body);                              // 蓄力后腿
          this.px(bx + 7, oy + 7, 3, 2, belly);                             // 贴地前爪
          // 抬头直勾勾仰望目标的脑袋！
          this.px(bx + 6, oy - 1, 6, 5, body);
          this.px(bx + 6, oy - 2, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(bx + 10, oy - 2, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(bx + 10, oy, 1, 2, eye);                                  // 向上盯紧目标！
          this.px(bx + 11, oy + 1, 1, 1, '#ff9ebb');
        } else {
          // 镜像朝左蓄力
          this.px(bx + 9, oy + 5 + Math.round(tailSw * 0.5), 4, 2, stripe);
          this.px(bx + 5, oy + 2 + wiggle, 5, 5, body);
          this.px(bx + 7, oy + 2 + wiggle, 2, 2, stripe);
          this.px(bx + 1, oy + 4, 5, 4, body);
          this.px(bx + 1, oy + 7, 4, 1, belly);
          this.px(bx + 7, oy + 7, 2, 2, body);
          this.px(bx, oy + 7, 3, 2, belly);
          this.px(bx - 2, oy - 1, 6, 5, body);
          this.px(bx - 2, oy - 2, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(bx + 2, oy - 2, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(bx - 1, oy, 1, 2, eye);
          this.px(bx - 2, oy + 1, 1, 1, '#ff9ebb');
        }
      } else if (cat.state === 'jump_slip') {
        // 😱 扒住高台边爪滑抓空：两前爪死扒台边，胖身子悬空，后腿绝望狂蹬！
        const flail = Math.floor(t * 22) % 2;
        const flip = cat.dir < 0;
        this.px(gx + (flip ? 0 : 9), oy + 1, 3, 2, belly); // 扒台边前爪
        this.px(gx + 2, oy + 1, 8, 7, body);
        this.px(gx + 3, oy + 8 + flail, 2, 3, body);       // 悬空狂蹬后腿1
        this.px(gx + 7, oy + 8 - flail, 2, 3, body);       // 悬空狂蹬后腿2
        this.px(gx + 2, oy - 4, 8, 5, body);
        this.px(gx + 3, oy - 2, 2, 2, '#ffe66d'); this.px(gx + 4, oy - 2, 1, 2, '#111');
        this.px(gx + 7, oy - 2, 2, 2, '#ffe66d'); this.px(gx + 7, oy - 2, 1, 2, '#111');
      } else if (cat.state === 'jump_fall') {
        // 💫 噗通四脚朝天摔下来！
        this.px(gx + 1, oy + 2, 10, 5, body);
        this.px(gx + 3, oy + 1, 6, 3, belly);
        this.px(gx + 2, oy - 1, 2, 2, belly);
        this.px(gx + 8, oy - 1, 2, 2, belly);
        this.px(gx + 7, oy + 1, 5, 5, body);
      } else if (cat.state === 'hiss') {
        // 😾 极度生气哈气：高弓背 + 炸毛背刺 + 压平飞机耳 + 黄瞳竖眼 + 张红嘴露两颗白尖牙 + 白色哈气气流！
        const tr = Math.floor(t * 20) % 2;
        const flip = cat.dir < 0;
        const bx = gx + tr;
        // 炸毛弓背与四条绷直细腿
        this.px(bx + 1, oy + 1, 9, 5, body);
        this.px(bx + 3, oy - 1, 5, 2, body);
        this.px(bx + 4, oy - 2, 3, 1, stripe); // 背部炸毛刺
        this.px(bx + 2, oy + 6, 2, 3, body);
        this.px(bx + 8, oy + 6, 2, 3, body);
        // 头部 + 水平压平飞机耳
        const hx = flip ? bx - 2 : bx + 7;
        const hy = oy + 1;
        this.px(hx, hy, 7, 6, body);
        this.px(hx - 2, hy + 1, 2, 1, stripe); // 左飞机耳压平
        this.px(hx + 7, hy + 1, 2, 1, stripe); // 右飞机耳压平
        // 瞪圆竖瞳黄眼
        this.px(hx + 1, hy + 1, 2, 2, '#ffe66d'); this.px(hx + 2, hy + 1, 1, 2, '#111');
        this.px(hx + 4, hy + 1, 2, 2, '#ffe66d'); this.px(hx + 5, hy + 1, 1, 2, '#111');
        // 张开红嘴 + 两颗白色小尖牙！
        this.px(hx + 2, hy + 4, 3, 2, '#d90429');
        this.px(hx + 2, hy + 4, 1, 1, '#ffffff');
        this.px(hx + 4, hy + 4, 1, 1, '#ffffff');
        // 哈气白气流线条
        if (Math.floor(t * 10) % 2 === 0) {
          const pxOut = flip ? hx - 4 : hx + 8;
          this.px(pxOut, hy + 3, 3, 1, '#ffffff');
          this.px(pxOut + (flip ? -1 : 1), hy + 5, 3, 1, '#ffffff');
        }
        // 炸毛大竖尾
        const tx = flip ? bx + 10 : bx - 2;
        this.px(tx, oy - 3, 3, 6, body);
        this.px(tx + 1, oy - 2, 1, 4, stripe);
      } else if (cat.state === 'scratch_ear') {
        // 🦵 修正版后脚蹬脸挠痒：两只前爪稳稳撑地，脑袋明显向下向后歪过去，后腿从臀部斜向上前高频猛蹬脸颊/耳根！
        const kick = Math.floor(t * 14) % 2;
        const flip = cat.dir < 0;
        if (!flip) {
          // 朝右坐姿：前爪在右侧稳稳撑地，后臀在左侧，后腿斜向右上蹬歪过来的脸！
          this.px(gx + 1, oy + 4, 6, 5, body);          // 臀部与后腰
          this.px(gx + 6, oy + 3, 4, 5, body);          // 挺起的前胸
          this.px(gx + 7, oy + 5, 2, 3, belly);         // 胸毛
          this.px(gx + 7, oy + 7, 2, 2, belly);         // 前脚1（稳稳踩地！）
          this.px(gx + 9, oy + 7, 2, 2, belly);         // 前脚2（稳稳踩地！）
          // 明显向下向后歪过去的脑袋（配合后脚蹬脸！）
          this.px(gx + 5, oy + 1, 6, 4, body);
          this.px(gx + 5, oy, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(gx + 9, oy, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(gx + 6, oy + 1, 1, 1, ear);
          this.px(gx + 9, oy + 1, 1, 1, ear);
          this.px(gx + 7, oy + 3, 2, 1, '#2b211e');     // 眯眼享受
          this.px(gx + 10, oy + 3, 1, 1, '#ff9ebb');    // 小粉鼻
          // 后腿从左下臀部伸出，斜向右上直接蹬在歪着的脸颊/耳根上！
          this.px(gx + 1, oy + 6, 3, 3, stripe);        // 后大腿根
          this.px(gx + 2, oy + 4 - kick, 2, 3, body);   // 后小腿斜伸向上
          this.px(gx + 4, oy + 2 - kick, 2, 2, belly);  // 高频蹬脸的后脚丫！
          if (kick) {
            this.px(gx + 2, oy + 1, 1, 1, '#fff3d6');
            this.px(gx + 3, oy, 1, 1, '#fff3d6');
          }
          this.px(gx - 1, oy + 7, 2, 1, stripe);        // 地面小尾巴
        } else {
          // 镜像朝左坐姿：前爪在左侧稳稳撑地，后腿从右下臀部斜向左上蹬脸！
          this.px(gx + 5, oy + 4, 6, 5, body);
          this.px(gx + 2, oy + 3, 4, 5, body);
          this.px(gx + 3, oy + 5, 2, 3, belly);
          this.px(gx + 1, oy + 7, 2, 2, belly);         // 前脚1撑地
          this.px(gx + 3, oy + 7, 2, 2, belly);         // 前脚2撑地
          // 歪向右后方的脑袋
          this.px(gx + 1, oy + 1, 6, 4, body);
          this.px(gx + 1, oy, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(gx + 5, oy, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(gx + 2, oy + 1, 1, 1, ear);
          this.px(gx + 5, oy + 1, 1, 1, ear);
          this.px(gx + 3, oy + 3, 2, 1, '#2b211e');
          this.px(gx + 1, oy + 3, 1, 1, '#ff9ebb');
          // 后腿从右下臀部斜向左上猛蹬脸颊！
          this.px(gx + 8, oy + 6, 3, 3, stripe);
          this.px(gx + 8, oy + 4 - kick, 2, 3, body);
          this.px(gx + 6, oy + 2 - kick, 2, 2, belly);
          if (kick) {
            this.px(gx + 9, oy + 1, 1, 1, '#fff3d6');
            this.px(gx + 8, oy, 1, 1, '#fff3d6');
          }
          this.px(gx + 11, oy + 7, 2, 1, stripe);
        }
      } else if (cat.state === 'scratch_furn') {
        // 🐾 站立高举前爪狂抓沙发 / 猫爬架磨爪！
        const sc = Math.floor(t * 10) % 2;
        const facingLeft = cat.dir < 0;
        // 挺直身体与稳站后腿
        this.px(gx + 3, oy, 6, 7, body);
        this.px(gx + 4, oy + 2, 4, 5, belly);
        this.px(gx + 3, oy + 7, 2, 2, body);
        this.px(gx + 7, oy + 7, 2, 2, body);
        // 高举交替狂抓家具的两只前爪！
        const pawX = facingLeft ? gx : gx + 9;
        this.px(pawX, oy - 1 + sc * 2, 3, 2, belly);
        this.px(pawX, oy + 2 - sc * 2, 3, 2, belly);
        // 认真专注的猫头
        this.px(gx + 3, oy - 5, 6, 5, body);
        this.px(gx + 3, oy - 6, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 7, oy - 6, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 4, oy - 5, 1, 1, ear);
        this.px(gx + 7, oy - 5, 1, 1, ear);
        this.px(facingLeft ? gx + 4 : gx + 7, oy - 3, 1, 2, eye);
        this.drawMoodTail(facingLeft ? gx + 9 : gx + 1, oy + 7, cat, t, facingLeft ? 1 : -1);
      } else if (cat.state === 'crab_walk') {
        // 🦀 真实猫咪螃蟹步：高高弓起炸毛拱背 + 清晰探出的侧前方飞机耳大眼猫脑袋 + 炸毛倒钩耷拉下垂大尾巴，四腿绷直一蹦一蹦横跳！
        const hop = Math.floor(t * 12) % 2;
        const hy = oy - hop * 2;
        const flip = cat.dir < 0;
        const bx = gx + (flip ? 2 : 0);

        // 1. 高高弓起的拱桥炸毛背 + 绷直弹簧四肢
        this.px(bx + 2, hy - 2, 6, 3, body);              // 高弓驼峰背
        this.px(bx + 3, hy - 3, 4, 1, stripe);            // 背脊炸毛刺
        this.px(bx + 1, hy + 1, 8, 4, body);              // 侧身躯干
        this.px(bx + 3, hy + 4, 4, 1, belly);             // 肚皮轮廓
        this.px(bx + 3, hy - 1, 2, 2, stripe);
        this.px(bx + 6, hy, 2, 2, stripe);
        // 四条绷直小腿（蹦跳时微微收拢）
        this.px(bx + 2, hy + 5, 2, 4 - hop, body);
        this.px(bx + 7, hy + 5, 2, 4 - hop, body);

        // 2. 清晰独立探出在侧前方的「歪头斜瞪」猫脑袋（左右耳和眼睛斜错落，还原经典螃蟹步歪头杀！）
        const hx = flip ? gx - 3 : gx + 7;
        const headY = hy + 1;
        // 阶梯状斜歪猫头轮廓（外侧微低、内侧微高，形成 30° 歪头角度！）
        if (!flip) {
          this.px(hx, headY - 1, 4, 4, body);
          this.px(hx + 2, headY, 5, 5, body);
          this.px(hx, headY, 1, 3, stripe); // 肩颈清晰轮廓分界
          // 歪斜错落的飞机耳（左耳高、右耳低！）
          this.px(hx - 2, headY - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx + 7, headY + 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx, headY - 1, 2, 1, ear);
          this.px(hx + 5, headY, 2, 1, ear);
          if (cat.breedId === 'siamese') this.px(hx + 1, headY, 5, 3, stripe);
          // 歪头错落的警惕大黄眼 + 小粉鼻
          this.px(hx + 1, headY, 2, 2, '#ffe66d'); this.px(hx + 2, headY, 1, 2, '#111111');
          this.px(hx + 4, headY + 1, 2, 2, '#ffe66d'); this.px(hx + 5, headY + 1, 1, 2, '#111111');
          this.px(hx + 3, headY + 3, 1, 1, '#ff9ebb');
        } else {
          this.px(hx + 3, headY - 1, 4, 4, body);
          this.px(hx, headY, 5, 5, body);
          this.px(hx + 6, headY, 1, 3, stripe);
          // 镜像歪斜错落的飞机耳（左耳低、右耳高！）
          this.px(hx - 2, headY + 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx + 7, headY - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx, headY, 2, 1, ear);
          this.px(hx + 5, headY - 1, 2, 1, ear);
          if (cat.breedId === 'siamese') this.px(hx + 1, headY, 5, 3, stripe);
          // 镜像歪头错落大黄眼 + 小粉鼻
          this.px(hx + 1, headY + 1, 2, 2, '#ffe66d'); this.px(hx + 2, headY + 1, 1, 2, '#111111');
          this.px(hx + 4, headY, 2, 2, '#ffe66d'); this.px(hx + 5, headY, 1, 2, '#111111');
          this.px(hx + 3, headY + 3, 1, 1, '#ff9ebb');
        }

        // 3. 炸毛变粗的「倒钩耷拉下垂尾」（从高翘屁股后方向下垂落并随跳跃微晃！）
        const tailDir = flip ? 1 : -1;
        const tailRootX = flip ? bx + 9 : bx - 1;
        const tailTipX = tailRootX + tailDir;
        this.px(tailRootX, hy + 1, 2, 2, body);             // 尾根微拱
        this.px(tailTipX, hy + 2, 3, 5, body);              // 炸毛粗尾向下耷拉！
        this.px(tailTipX + (flip ? 1 : 0), hy + 3, 2, 2, stripe);
        this.px(tailTipX + (flip ? 1 : 0), hy + 6, 2, 2, stripe); // 尾尖下垂贴近地面！
      } else if (cat.state === 'catnip_high') {
        // 🌿 吸猫薄荷上头：打滚扭动 + 超大圆瞳 + 飘粉星！
        const roll = Math.floor(t * 6) % 2;
        this.px(gx, oy + 4 + roll, 12, 4, body);
        this.px(gx + 2, oy + 3 + roll, 8, 3, belly);
        this.px(gx + 2, oy + 1 + (1 - roll), 2, 2, belly);
        this.px(gx + 8, oy + 1 + roll, 2, 2, belly);
        this.px(gx - 1, oy + 3, 6, 5, body);
        this.px(gx, oy + 4, 2, 2, '#111111'); // 瞳孔放大!
        this.px(gx + 3, oy + 4, 2, 2, '#111111');
        this.px(gx, oy + 4, 1, 1, '#ff8fab');
        this.px(gx + 3, oy + 4, 1, 1, '#ff8fab');
        if (roll) this.px(gx + 5, oy - 2, 2, 2, '#ff8fab');
      } else if (cat.state === 'bury_food') {
        // 🍽️ 嫌弃埋食：对着空气疯狂扒拉前爪！
        const paw = Math.floor(t * 10) % 2;
        this.px(gx + 2, oy + 3, 8, 6, body);
        this.px(gx + 4, oy + 5, 4, 4, belly);
        this.px(gx + 2, oy - 1, 8, 5, body);
        this.px(gx + 2, oy - 2, 2, 1, body);
        this.px(gx + 8, oy - 2, 2, 1, body);
        this.px(gx + 3, oy + 1, 2, 1, '#2b211e'); // 嫌弃死鱼眼
        this.px(gx + 7, oy + 1, 2, 1, '#2b211e');
        this.px(gx + 9 + paw, oy + 7, 3, 2, belly); // 扒空气前爪
        this.drawMoodTail(gx, oy + 7, cat, t, -1);
      } else if (cat.state === 'shiver' || cat.state === 'warm_heater') {
        // 🥶 冻得瑟瑟发抖 / 🔥 烤火幸福揣手
        const isWarm = cat.state === 'warm_heater';
        const sh = isWarm ? 0 : (Math.floor(t * 18) % 2);
        this.px(gx + 1 + sh, oy + 3, 10, 6, body);
        this.px(gx + 2 + sh, oy + 2, 8, 1, body);
        if (hasSweater) {
          this.px(gx + 2 + sh, oy + 4, 8, 4, '#ff8fab');
          this.px(gx + 2 + sh, oy + 5, 8, 1, '#fff3d6');
        }
        this.px(gx + 1 + sh, oy - 1, 7, 5, body);
        if (!meta.specialDora) {
          this.px(gx + 1 + sh, oy - 2, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(gx + 6 + sh, oy - 2, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        }
        this.px(gx + 2 + sh, oy + 2, 2, 1, '#2b211e');
        this.px(gx + 5 + sh, oy + 2, 2, 1, '#2b211e');
        if (isWarm) {
          // 暖炉烤红小腮红
          this.px(gx + 1 + sh, oy + 3, 1, 1, '#ff5e7e');
          this.px(gx + 7 + sh, oy + 3, 1, 1, '#ff5e7e');
        } else {
          // 冷气小蓝线
          this.px(gx + 10, oy - 2, 2, 1, '#90e0ef');
        }
      } else if (cat.state === 'sick') {
        // 🤒 生病干呕/打喷嚏
        const heave = Math.floor(t * 4) % 2;
        this.px(gx + 1, oy + 4, 10, 5, body);
        this.px(gx + 2, oy + 1 + heave, 7, 5, body);
        if (!meta.specialDora) {
          this.px(gx + 1, oy + 2 + heave, 2, 1, stripe);
          this.px(gx + 8, oy + 2 + heave, 2, 1, stripe);
        }
        this.px(gx + 3, oy + 3 + heave, 2, 1, '#2b211e');
        this.px(gx + 6, oy + 3 + heave, 2, 1, '#2b211e');
        this.px(gx + 4, oy + 4 + heave, 3, 2, '#95d5b2'); // 发绿小脸
      } else if (cat.state === 'sleep' || cat.state === 'nursing_mom') {
        // 蜷成一团睡懒觉 / 温柔侧卧哺乳小奶猫
        this.px(gx + 1, oy + 3 + squishY, 10, 6 - squishY, body);
        this.px(gx + 2, oy + 2 + squishY, 8, 1, body);
        this.px(gx + 4, oy + 3 + squishY, 2, 1, stripe);
        this.px(gx + 7, oy + 3 + squishY, 2, 1, stripe);
        this.px(gx + 1, oy + 2 + squishY, 2, 1, body);
        this.px(gx + 4, oy + 2 + squishY, 2, 1, body);
        this.px(gx + 2, oy + 6, 2, 1, '#2b211e');
        this.px(gx + 5, oy + 6, 2, 1, '#2b211e');
        this.px(gx + 10, oy + 7, 2, 1, stripe);
        if (cat.state === 'nursing_mom') {
          this.px(gx + 3, oy + 7, 6, 2, belly);
        } else {
          const zy = Math.floor((t * 1.6) % 7);
          this.drawZ(gx + 9, oy - 3 - zy);
        }
      } else if (cat.state === 'loaf' || cat.state === 'window_breeze') {
        // 🍞 农民揣（揣手）：圆润吐司面包造型，两只前爪收进胸口！
        const br = Math.floor(t * 1.5) % 2;
        this.px(gx + 1, oy + 3 + squishY, 10, 6 - squishY, body);
        this.px(gx + 2, oy + 2 + squishY, 8, 1, body);
        this.px(gx + 5, oy + 3 + squishY, 2, 2, stripe);
        this.px(gx + 8, oy + 3 + squishY, 2, 2, stripe);
        // 揣进胸口的两团小前爪
        this.px(gx + 2, oy + 8, 3, 1, belly);
        this.px(gx + 6, oy + 8, 3, 1, belly);
        // 安心眯眼的圆头
        this.px(gx + 1, oy - 1 + br * 0 + squishY, 7, 5, body);
        this.px(gx + 1, oy - 2 + squishY, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 6, oy - 2 + squishY, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 2, oy - 1 + squishY, 1, 1, ear);
        this.px(gx + 6, oy - 1 + squishY, 1, 1, ear);
        if (cat.breedId === 'siamese') this.px(gx + 2, oy + 1, 4, 2, stripe);
        this.px(gx + 2, oy + 2 + squishY, 2, 1, '#2b211e');
        this.px(gx + 5, oy + 2 + squishY, 2, 1, '#2b211e');
        this.px(gx + 4, oy + 3 + squishY, 1, 1, '#ff9ebb');
        this.drawMoodTail(gx + 10, oy + 7, cat, t, 1);
      } else if (cat.state === 'stand' || cat.state === 'watch_bird' || cat.state === 'window_danger') {
        // 👀 半身站立观望（狐獴站立）：后腿撑地、前爪垂胸前，尾巴自然贴地从背后伸出保持平衡！
        const facingLeft = cat.dir < 0;
        const look = Math.sin(t * 2.2) > 0 ? 0 : (facingLeft ? -1 : 1);
        const pawBob = Math.floor(t * 3.5) % 2;
        // 贴地平衡尾巴：从屁股背后贴近地板向后延伸（修复原本悬空诡异的问题！）
        const tailBaseX = facingLeft ? gx + 9 : gx + 1;
        const tailDir = facingLeft ? 1 : -1;
        const tailTipSw = Math.floor(t * 2.5) % 2;
        this.px(tailBaseX, oy + 7, 2, 2, stripe);
        this.px(tailBaseX + tailDir * 2, oy + 8, 2, 1, body);
        this.px(tailBaseX + tailDir * 3, oy + 8 - tailTipSw, 2, 1, stripe);
        // 后腿与挺直上半身
        this.px(gx + 3, oy + 7, 2, 2, body);
        this.px(gx + 7, oy + 7, 2, 2, body);
        this.px(gx + 3, oy, 6, 7, body);
        this.px(gx + 4, oy + 2, 4, 5, belly);
        // 胸前下垂的小前爪
        const pawX = facingLeft ? gx + 1 : gx + 8;
        this.px(pawX, oy + 2 + pawBob, 2, 2, belly);
        // 高高抬起的警觉小脑袋
        const hx = gx + 3 + look;
        this.px(hx, oy - 5, 6, 5, body);
        this.px(hx, oy - 6, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(hx + 4, oy - 6, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(hx + 1, oy - 5, 1, 1, ear);
        this.px(hx + 4, oy - 5, 1, 1, ear);
        if (cat.breedId === 'siamese') this.px(hx + 1, oy - 3, 4, 2, stripe);
        this.px(facingLeft ? hx + 1 : hx + 4, oy - 3, 1, 2, eye);
        this.px(facingLeft ? hx : hx + 5, oy - 2, 1, 1, '#ff9ebb');
      } else if (cat.state === 'knead') {
        // 🐾 踩奶：两只前爪一上一下交替踩踏（保留完整花纹、内耳、暹罗面罩）
        const kStep = Math.floor(t * 5) % 2;
        this.px(gx + 2, oy + 3, 9, 5, body);
        this.px(gx + 4, oy + 6, 4, 2, belly);
        this.px(gx + 5, oy + 3, 2, 2, stripe);
        this.px(gx + 8, oy + 3, 2, 2, stripe);
        this.px(gx + 2, oy + 7 + (kStep ? 1 : 0), 2, 2, belly);
        this.px(gx + 5, oy + 7 + (kStep ? 0 : 1), 2, 2, belly);
        this.px(gx + 9, oy + 7, 2, 2, body);
        this.px(gx + 1, oy - 1, 7, 5, body);
        this.px(gx + 1, oy - 2, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 6, oy - 2, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 2, oy - 1, 1, 1, ear);
        this.px(gx + 6, oy - 1, 1, 1, ear);
        if (cat.breedId === 'siamese') this.px(gx + 2, oy + 1, 4, 2, stripe);
        this.px(gx + 2, oy + 2, 2, 1, '#2b211e');
        this.px(gx + 5, oy + 2, 2, 1, '#2b211e');
        this.px(gx + 4, oy + 3, 1, 1, '#ff9ebb');
        this.drawMoodTail(gx + 10, oy + 6, cat, t, 1);
      } else if (cat.state === 'groom') {
        // 🧼 自己舔毛洗脸：端坐抬爪抹脸（保留完整花纹与内耳）
        const lick = Math.floor(t * 5) % 2;
        this.px(gx + 2, oy + 3, 8, 6, body);
        this.px(gx + 4, oy + 5, 4, 4, belly);
        this.px(gx + 2, oy - 1 + lick, 8, 5, body);
        this.px(gx + 2, oy - 2 + lick, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 8, oy - 2 + lick, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 3, oy - 1 + lick, 1, 1, ear);
        this.px(gx + 8, oy - 1 + lick, 1, 1, ear);
        if (cat.breedId === 'siamese') this.px(gx + 4, oy + 1 + lick, 4, 3, stripe);
        else this.px(gx + 5, oy - 1 + lick, 2, 1, stripe);
        this.px(gx + 3, oy + 2 + lick, 2, 1, '#2b211e');
        this.px(gx + 7, oy + 2 + lick, 2, 1, '#2b211e');
        this.px(gx + 5, oy + 3 + lick, 2, 1, '#ff9ebb');
        this.px(gx + 8, oy + 2 - lick, 3, 2, belly);
        this.drawMoodTail(gx + 10, oy + 7, cat, t, 1);
      } else if (cat.state === 'mutual_groom') {
        // 👅 真正的双猫互相舔毛动画：一方探头伸粉舌头舔对方脑袋，另一方眯眼低头陶醉享受，中途互换角色！
        const facingRight = cat.dir >= 0;
        const isLicker = cat.groomRole !== 'receiver';
        const lickBeat = Math.floor(t * 4.5) % 2;

        if (isLicker) {
          // 舔毛方：身体稳坐，头向前探出、伸出粉红小舌头轻舔对方！
          const lean = facingRight ? (1 + lickBeat) : -(1 + lickBeat);
          this.px(gx + 2, oy + 3, 8, 6, body);
          this.px(gx + 4, oy + 5, 4, 4, belly);
          this.px(gx + 5, oy + 3, 2, 2, stripe);
          const hx = gx + 2 + lean;
          const hy = oy + (lickBeat ? 0 : -1);
          this.px(hx, hy, 7, 5, body);
          this.px(hx, hy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx + 5, hy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx + 1, hy, 1, 1, ear);
          this.px(hx + 5, hy, 1, 1, ear);
          if (cat.breedId === 'siamese') this.px(facingRight ? hx + 3 : hx, hy + 1, 4, 3, stripe);
          // 温柔眯眼
          this.px(facingRight ? hx + 4 : hx + 1, hy + 2, 2, 1, '#2b211e');
          // 伸向对方脸颊的粉红小舌头！
          if (lickBeat === 1) {
            const tongueX = facingRight ? hx + 7 : hx - 2;
            this.px(tongueX, hy + 2, 2, 2, '#ff6b9d');
          }
          this.drawMoodTail(facingRight ? gx + 1 : gx + 10, oy + 7, cat, t, facingRight ? -1 : 1);
        } else {
          // 被舔方：放松压低身子、满足闭眼微晃，享受小伙伴的理毛按摩！
          const bliss = lickBeat ? 1 : 0;
          this.px(gx + 2, oy + 4, 8, 5, body);
          this.px(gx + 4, oy + 6, 4, 3, belly);
          this.px(gx + 5, oy + 4, 2, 1, stripe);
          const hx = gx + 2;
          const hy = oy + 1 + bliss;
          this.px(hx, hy, 8, 4, body);
          this.px(hx, hy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx + 6, hy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx + 1, hy, 1, 1, ear);
          this.px(hx + 6, hy, 1, 1, ear);
          if (cat.breedId === 'siamese') this.px(hx + 2, hy + 1, 4, 3, stripe);
          else this.px(hx + 3, hy, 2, 1, stripe);
          // 陶醉眯眼 ^_^ + 小粉腮红
          this.px(hx + 1, hy + 2, 2, 1, '#2b211e');
          this.px(hx + 5, hy + 2, 2, 1, '#2b211e');
          this.px(hx + 3, hy + 3, 2, 1, '#ff9ebb');
          this.drawMoodTail(facingRight ? gx + 1 : gx + 10, oy + 7, cat, t, facingRight ? -1 : 1);
        }
      } else if (cat.state === 'stretch') {
        // 🤸 睡醒弓背伸大懒腰：前爪拉长贴地，屁股高高翘起（保留完整花纹与内耳）
        const s = Math.sin(t * 2.5) > 0 ? 1 : 0;
        this.px(gx - 1 - s, oy + 7, 5, 2, belly);
        this.px(gx + 3, oy + 4, 5, 4, body);
        this.px(gx + 4, oy + 7, 4, 1, belly);
        this.px(gx + 7, oy + 1 - s, 5, 6, body);
        this.px(gx + 10, oy + 6, 2, 3, body);
        this.px(gx + 8, oy + 1 - s, 2, 2, stripe);
        this.px(gx + 1, oy + 2, 5, 4, body);
        this.px(gx + 1, oy + 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 4, oy + 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 2, oy + 2, 1, 1, ear);
        if (cat.breedId === 'siamese') this.px(gx + 1, oy + 3, 3, 2, stripe);
        this.px(gx + 2, oy + 4, 2, 1, '#2b211e');
        this.drawMoodTail(gx + 11, oy + 2 - s, cat, t, 1);
      } else if (cat.state === 'bury' || cat.state === 'teach_litter') {
        // 🏖️ 修复版认真埋屎：保留全部品种色块（肚皮/条纹/粉耳/鼻头/异瞳），前爪清晰往前刨砂！
        const dig = Math.floor(t * 10) % 2;
        const leftEye = cat.oddEyes ? '#4cc9f0' : eye;
        const rightEye = cat.oddEyes ? '#ffb703' : eye;
        // 身体 + 肚皮 + 背纹
        this.px(gx + 2, oy + 3, 9, 5, body);
        this.px(gx + 4, oy + 6, 5, 2, belly);
        this.px(gx + 6, oy + 3, 2, 2, stripe);
        this.px(gx + 9, oy + 3, 1, 2, stripe);
        // 微微低头看猫砂的完整头部
        this.px(gx + 1, oy - 1 + dig, 7, 5, body);
        this.px(gx + 1, oy - 2 + dig, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 6, oy - 2 + dig, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 2, oy - 1 + dig, 1, 1, ear);
        this.px(gx + 6, oy - 1 + dig, 1, 1, ear);
        if (cat.breedId === 'siamese') this.px(gx + 2, oy + 1 + dig, 4, 2, stripe);
        else this.px(gx + 4, oy - 1 + dig, 2, 1, stripe);
        this.px(gx + 2, oy + 1 + dig, 1, 2, leftEye);
        this.px(gx + 5, oy + 1 + dig, 1, 2, rightEye);
        this.px(gx + 3, oy + 3 + dig, 2, 1, '#ff9ebb');
        // 稳稳站住的后腿 + 来回刨猫砂的小前爪
        this.px(gx + 9, oy + 7, 2, 2, body);
        this.px(gx + 6, oy + 7, 2, 2, body);
        this.px(gx + (dig ? 0 : 2), oy + 7, 3, 2, belly);
        this.drawMoodTail(gx + 11, oy + 5, cat, t, 1);
      } else if (cat.state === 'eat' || cat.state === 'drink') {
        // 🥣 真 2.5D 360° 四方向围碗干饭/喝水动画：左(右朝向)、右(左镜像)、上(面朝下被碗沿遮挡)、下(背对镜头毛屁股挡碗前)！
        const dip = Math.floor(t * 6) % 2;
        const facing = cat.stationFacing || (cat.dir < 0 ? 'left' : 'right');
        const isSiamese = cat.breedId === 'siamese';
        const leftEye = cat.oddEyes ? '#4cc9f0' : eye;
        const rightEye = cat.oddEyes ? '#ffb703' : eye;

        if (facing === 'down') {
          // 碗上方：面朝下蹲着低头探进碗里，前爪与胸口会被碗沿自然遮挡！
          this.px(gx + 2, oy + 1, 8, 6, body);
          if (hasSweater) {
            this.px(gx + 2, oy + 2, 8, 4, '#ff8fab');
            this.px(gx + 2, oy + 3, 8, 1, '#fff3d6');
          } else {
            this.px(gx + 4, oy + 1, 2, 2, stripe);
            this.px(gx + 7, oy + 2, 2, 2, stripe);
          }
          this.px(gx + 3, oy + 7, 2, 2, belly);
          this.px(gx + 7, oy + 7, 2, 2, belly);
          // 向下低头探碗的脑袋
          const hy = oy + 3 + dip;
          this.px(gx + 2, hy, 8, 5, body);
          this.px(gx + 2, hy - 1, 2, 1, isSiamese ? stripe : body);
          this.px(gx + 8, hy - 1, 2, 1, isSiamese ? stripe : body);
          this.px(gx + 3, hy, 1, 1, ear);
          this.px(gx + 8, hy, 1, 1, ear);
          if (isSiamese) this.px(gx + 4, hy + 2, 4, 2, stripe);
          this.px(gx + 4, hy + 2, 1, 1, leftEye);
          this.px(gx + 7, hy + 2, 1, 1, rightEye);
          this.px(gx + 5, hy + 3, 2, 1, '#ff9ebb');
          // 身后微晃小尾巴
          this.px(gx + 5 + (dip ? 1 : 0), oy - 2, 2, 3, stripe);
        } else if (facing === 'up') {
          // 碗下方：背对镜头俯身探头进碗，露出圆屁股、花纹脊背和朝镜头轻甩的小尾巴！
          const hy = oy - 1 + dip;
          this.px(gx + 3, hy, 6, 4, body);
          this.px(gx + 3, hy - 1, 2, 1, isSiamese ? stripe : body);
          this.px(gx + 7, hy - 1, 2, 1, isSiamese ? stripe : body);
          this.px(gx + 2, oy + 2, 8, 6, body);
          if (hasSweater) {
            this.px(gx + 2, oy + 3, 8, 4, '#ff8fab');
            this.px(gx + 2, oy + 5, 8, 1, '#fff3d6');
          } else {
            this.px(gx + 4, oy + 3, 4, 2, stripe);
            this.px(gx + 3, oy + 6, 2, 1, stripe);
            this.px(gx + 7, oy + 6, 2, 1, stripe);
          }
          this.px(gx + 2, oy + 7, 2, 2, body);
          this.px(gx + 8, oy + 7, 2, 2, body);
          const sw = Math.round(Math.sin(t * 4));
          this.px(gx + 5, oy + 7, 2, 2, stripe);
          this.px(gx + 5 + sw, oy + 9, 2, 2, body);
        } else {
          // 碗左侧(面向右) / 碗右侧(镜像面向左)
          const facingLeft = facing === 'left';
          const bx = facingLeft ? gx + 3 : gx;
          this.px(bx, oy + 2, 9, 5, body);
          this.px(bx + 2, oy + 6, 5, 1, belly);
          if (hasSweater) {
            this.px(bx + 2, oy + 2, 5, 4, '#ff8fab');
            this.px(bx + 2, oy + 4, 5, 1, '#fff3d6');
          } else {
            this.px(bx + 2, oy + 2, 2, 2, stripe);
            this.px(bx + 5, oy + 2, 2, 2, stripe);
          }
          this.px(bx + 1, oy + 7, 2, 2, body);
          this.px(bx + 6, oy + 7, 2, 2, body);
          const hx = facingLeft ? bx - 4 : bx + 7;
          const hy = oy + 1 + dip;
          this.px(hx, hy, 6, 5, body);
          this.px(facingLeft ? hx + 5 : hx, hy + 1, 1, 3, stripe);
          this.px(hx + 1, hy - 1, 2, 1, isSiamese ? stripe : body);
          this.px(hx + 4, hy - 1, 2, 1, isSiamese ? stripe : body);
          this.px(hx + 2, hy, 1, 1, ear);
          this.px(hx + 4, hy, 1, 1, ear);
          if (isSiamese) this.px(facingLeft ? hx : hx + 3, hy + 2, 3, 2, stripe);
          this.px(facingLeft ? hx + 1 : hx + 4, hy + 2, 1, 1, cat.oddEyes ? '#ffb703' : eye);
          this.px(facingLeft ? hx : hx + 5, hy + 3, 1, 1, '#ff9ebb');
          this.drawMoodTail(facingLeft ? bx + 9 : bx - 1, oy + 3, cat, t, facingLeft ? 1 : -1);
        }
      } else if (cat.state === 'stress') {
        // 😰 新猫到家应激：瑟瑟发抖缩成一小团，睁大警惕眼睛！
        const shiver = Math.floor(t * 14) % 2;
        this.px(gx + 1 + shiver, oy + 4, 10, 5, body);
        this.px(gx + 2 + shiver, oy + 3, 8, 1, body);
        this.px(gx + 2 + shiver, oy, 8, 4, body);
        this.px(gx + 1 + shiver, oy + 1, 2, 1, body); // 飞机耳（紧张压低！）
        this.px(gx + 9 + shiver, oy + 1, 2, 1, body);
        this.px(gx + 3 + shiver, oy + 1, 2, 2, '#2b211e');
        this.px(gx + 7 + shiver, oy + 1, 2, 2, '#2b211e');
        this.px(gx + 3 + shiver, oy + 1, 1, 1, '#ffffff');
        this.px(gx + 7 + shiver, oy + 1, 1, 1, '#ffffff');
      } else if (cat.state === 'standoff') {
        // 😾 低头扭半头 + 身子半弓 + 飞机耳 + 炸毛狂甩尾大叫“老吴——!”
        const flip = cat.dir < 0;
        const bob = Math.floor(t * 6) % 2;
        const bx = gx + 1;
        // 半弓的背部脊柱
        this.px(bx, oy + 2, 10, 5, body);
        this.px(bx + 2, oy, 6, 2, body);
        this.px(bx + 3, oy, 2, 3, stripe);
        this.px(bx + 6, oy + 1, 2, 2, stripe);
        this.px(bx + 2, oy + 6, 5, 1, belly);
        // 紧绷撑直的四条腿
        this.px(bx + 1, oy + 7, 2, 2, body);
        this.px(bx + 7, oy + 7, 2, 2, body);
        // 低头扭半头的凶凶小脑袋
        const hx = flip ? gx - 2 : gx + 8;
        const hy = oy + 3 + bob;
        this.px(hx, hy, 6, 5, body);
        // 紧张压平的飞机耳（扭半头微斜）
        this.px(hx - 1, hy + 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(hx + 5, hy, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        if (cat.breedId === 'siamese') this.px(flip ? hx : hx + 2, hy + 1, 4, 3, stripe);
        this.px(flip ? hx + 1 : hx + 4, hy + 1, 1, 2, cat.oddEyes ? '#ffb703' : eye);
        // 张嘴大叫“老吴！”
        this.px(flip ? hx + 1 : hx + 4, hy + 3, 2, 1, bob ? '#ff5e7e' : '#2b211e');
        // 炸毛狂甩尾
        const tx = flip ? gx + 11 : gx - 1;
        const lash = Math.round(Math.sin(t * 16) * 1.5);
        this.px(tx, oy + 1, 2, 3, stripe);
        this.px(tx + (flip ? 2 : -2), oy - 2 + lash, 3, 3, body);
      } else if (cat.state === 'chew_pause') {
        // 🍬 停手嚼口香糖回血：端坐互瞪，腮帮一鼓一鼓嚼空气 + 头顶绿十字回血！
        const chew = Math.floor(t * 6) % 2;
        const facingRight = cat.dir >= 0;
        this.px(gx + 2, oy + 3, 8, 6, body);
        this.px(gx + 4, oy + 5, 4, 4, belly);
        this.px(gx + 2, oy - 1, 8, 5, body);
        this.px(gx + 2, oy - 2, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 8, oy - 2, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 3, oy - 1, 1, 1, ear);
        this.px(gx + 8, oy - 1, 1, 1, ear);
        if (cat.breedId === 'siamese') this.px(gx + 4, oy + 1, 4, 3, stripe);
        else this.px(gx + 5, oy - 1, 2, 1, stripe);
        // 死死盯着对手的半眯眼
        this.px(facingRight ? gx + 4 : gx + 3, oy + 1, 2, 1, eye);
        this.px(facingRight ? gx + 7 : gx + 6, oy + 1, 2, 1, eye);
        // 一鼓一鼓嚼口香糖的腮帮和嘴！
        this.px(gx + 4, oy + 3, 4, 1 + chew, chew ? belly : '#ff9ebb');
        // 漂浮回血绿色小十字 +（延迟在黑边之外绘制，不误描黑边！）
        const py = oy - 6 - (Math.floor(t * 4) % 4);
        this._deferredEffects.push(() => {
          this.px(gx + 5, py, 1, 3, '#52b788');
          this.px(gx + 4, py + 1, 3, 1, '#52b788');
        });
        this.drawMoodTail(facingRight ? gx + 1 : gx + 10, oy + 7, cat, t, facingRight ? -1 : 1);
      } else if (cat.state === 'grapple') {
        // 🥊 V0.7.0 真实猫科打架锁喉抱摔：躺倒抱住对手，两只后腿高频兔子蹬狂踹！
        const kick = Math.floor(t * 16) % 2;
        const flip = cat.dir < 0;
        if (!flip) {
          // 仰躺抱摔方（左侧躺倒，前爪抱住对方，后腿高频蹬踹！）
          this.px(gx - 2, oy + 4, 2, 2, cat.breedId === 'siamese' ? stripe : body);
          this.px(gx, oy + 3, 5, 5, body);
          this.px(gx + 1, oy + 4, 2, 2, '#ffe66d'); this.px(gx + 2, oy + 4, 1, 2, '#111');
          this.px(gx + 4, oy + 4, 9, 5, body);
          this.px(gx + 5, oy + 3, 6, 3, belly);
          this.px(gx + 5, oy + 1, 3, 2, belly); // 前爪抱住对手！
          this.px(gx + 9 + kick, oy + 1 - kick, 3, 2, belly); // 高频兔子蹬后腿1！
          this.px(gx + 10 - kick, oy + 2 + kick, 3, 2, body); // 高频兔子蹬后腿2！
        } else {
          // 被抱住还击的对手（镜像压上互蹬！）
          this.px(gx + 11, oy + 4, 2, 2, cat.breedId === 'siamese' ? stripe : body);
          this.px(gx + 6, oy + 3, 5, 5, body);
          this.px(gx + 7, oy + 4, 2, 2, '#ffe66d'); this.px(gx + 7, oy + 4, 1, 2, '#111');
          this.px(gx - 1, oy + 4, 8, 5, body);
          this.px(gx + 1, oy + 3, 5, 3, belly);
          this.px(gx + 3, oy + 1, 3, 2, belly);
          this.px(gx - 1 - kick, oy + 1 - kick, 3, 2, belly);
          this.px(gx - 2 + kick, oy + 2 + kick, 3, 2, body);
        }
      } else if (cat.state === 'belly_up') {
        // ☁️ V0.7.0 生理结构修正：真正四脚朝天仰躺（耳朵水平贴地向左，闭眼与粉鼻朝天，四爪朝天微晃！）
        const pawW = Math.floor(t * 3) % 2;
        const br = Math.floor(t * 1.5) % 2;
        this.px(gx - 3, oy + 4, 2, 2, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx - 2, oy + 5, 1, 1, ear);
        this.px(gx - 3, oy + 7, 2, 2, stripe);
        this.px(gx - 1, oy + 3, 5, 6, body);
        this.px(gx, oy + 2, 3, 1, body);
        this.px(gx, oy + 2, 1, 1, '#ff9ebb'); // 粉鼻朝天
        this.px(gx + 1, oy + 4, 1, 2, '#2b211e'); // 闭眼朝天
        this.px(gx + 4, oy + 4, 11, 5, body);
        this.px(gx + 5, oy + 2 - br, 9, 4 + br, belly);
        this.px(gx + 7, oy + 7, 2, 2, stripe);
        this.px(gx + 11, oy + 7, 2, 2, stripe);
        this.px(gx + 5, oy + pawW, 2, 2, belly);
        this.px(gx + 8, oy + (1 - pawW), 2, 2, belly);
        this.px(gx + 11, oy + (1 - pawW), 2, 2, belly);
        this.px(gx + 14, oy + 1 + pawW, 2, 2, belly);
        this.px(gx + 15, oy + 7, 3, 2, stripe);
      } else if (cat.state === 'side_stretch') {
        // 📏 重绘版 2.5D 贴地透视 4 方向侧躺伸大懒腰（0:水平左 1:水平右 2:贴地斜20°左上→右下 3:贴地斜20°右上→左下）
        const ang = cat.stretchAngle || 0;
        const ext = Math.sin(t * 2.2) > 0.15 ? 1 : 0;
        const headLeft = (ang === 0 || ang === 2);
        const slope = (ang === 2 || ang === 3) ? 1 : 0;
        const isSiamese = cat.breedId === 'siamese';
        const syHead = slope ? -1 : 0;
        const syRear = slope ? 1 : 0;

        if (headLeft) {
          // 向前下方笔直舒展的前爪
          this.px(gx - 4 - ext, oy + 6 + syHead, 5 + ext, 2, belly);
          this.px(gx - 3 - ext, oy + 5 + syHead, 3 + ext, 1, body);
          // 侧躺修长猫条躯干 + 柔软白肚皮 + 背纹
          this.px(gx + 1, oy + 3 + syHead, 5, 4, body);
          this.px(gx + 5, oy + 3,          5, 4, body);
          this.px(gx + 9, oy + 3 + syRear, 4, 4, body);
          this.px(gx + 2, oy + 6,          9, 2, belly);
          this.px(gx + 5, oy + 3,          2, 2, stripe);
          this.px(gx + 9, oy + 3 + syRear, 2, 2, stripe);
          // 向后方笔直蹬直的后腿 + 轻卷尾巴
          this.px(gx + 12, oy + 5 + syRear, 4 + ext, 2, body);
          this.px(gx + 14 + ext, oy + 6 + syRear, 2, 1, belly);
          this.px(gx + 12, oy + 2 + syRear, 3, 1, stripe);
          this.px(gx + 14, oy + 1 + syRear, 2, 1, body);
          // 舒服侧卧的清晰小脑袋（带肩颈分界、粉耳、满足闭眼、粉鼻头）
          const hx = gx - 1;
          const hy = oy + 1 + syHead;
          this.px(hx, hy, 6, 5, body);
          this.px(hx + 5, hy + 1, 1, 3, stripe);
          this.px(hx + 1, hy - 1, 2, 1, isSiamese ? stripe : body);
          this.px(hx + 4, hy - 1, 2, 1, isSiamese ? stripe : body);
          this.px(hx + 2, hy, 1, 1, ear);
          if (isSiamese) this.px(hx, hy + 2, 4, 2, stripe);
          this.px(hx + 1, hy + 2, 2, 1, '#2b211e');
          this.px(hx, hy + 3, 1, 1, '#ff9ebb');
        } else {
          // 镜像：头在右、屁股在左
          this.px(gx + 12, oy + 6 + syHead, 5 + ext, 2, belly);
          this.px(gx + 13, oy + 5 + syHead, 3 + ext, 1, body);
          this.px(gx + 7, oy + 3 + syHead, 5, 4, body);
          this.px(gx + 3, oy + 3,          5, 4, body);
          this.px(gx,     oy + 3 + syRear, 4, 4, body);
          this.px(gx + 2, oy + 6,          9, 2, belly);
          this.px(gx + 6, oy + 3,          2, 2, stripe);
          this.px(gx + 2, oy + 3 + syRear, 2, 2, stripe);
          this.px(gx - 3 - ext, oy + 5 + syRear, 4 + ext, 2, body);
          this.px(gx - 3 - ext, oy + 6 + syRear, 2, 1, belly);
          this.px(gx - 2, oy + 2 + syRear, 3, 1, stripe);
          this.px(gx - 3, oy + 1 + syRear, 2, 1, body);
          const hx = gx + 8;
          const hy = oy + 1 + syHead;
          this.px(hx, hy, 6, 5, body);
          this.px(hx, hy + 1, 1, 3, stripe);
          this.px(hx, hy - 1, 2, 1, isSiamese ? stripe : body);
          this.px(hx + 3, hy - 1, 2, 1, isSiamese ? stripe : body);
          this.px(hx + 3, hy, 1, 1, ear);
          if (isSiamese) this.px(hx + 2, hy + 2, 4, 2, stripe);
          this.px(hx + 3, hy + 2, 2, 1, '#2b211e');
          this.px(hx + 5, hy + 3, 1, 1, '#ff9ebb');
        }
      } else if (cat.state === 'sit' || cat.state === 'ride_vac' || cat.state === 'wait_queue' || cat.state === 'beg' || cat.state === 'poop' || cat.state === 'cuddle' || cat.state === 'sniff_greet' || cat.state === 'play_perch' || cat.state === 'watch_tv' || cat.state === 'play_piano' || cat.state === 'eat_grass' || cat.state === 'mouse_release') {
        const strain = cat.state === 'poop' ? (Math.floor(t * 10) % 2) : 0;
        const isMale = cat.gender === 'male';
        const chubbyPad = meta.chubby ? 1 : 0;
        if (meta.specialDora) {
          // 🌟 隐藏款：未来蓝胖子（圆蓝头无猫耳、白脸白肚四次元口袋、红鼻、红项圈金铃铛！）
          this.px(gx + 1, oy + 3 + squishY, 10, 6 - squishY, '#1e96fc');
          this.px(gx + 3, oy + 4 + squishY, 6, 5 - squishY, '#ffffff');
          this.px(gx + 4, oy + 6 + squishY, 4, 1, '#495057'); // 百宝袋口
          this.px(gx + 2, oy + 3 + squishY, 8, 1, '#e63946'); // 红项圈
          this.px(gx + 5, oy + 3 + squishY, 2, 2, '#ffd166'); // 金铃铛
          this.px(gx + 1, oy - 2 + squishY, 10, 6, '#1e96fc'); // 圆圆无耳蓝头
          this.px(gx + 2, oy - 1 + squishY, 8, 4, '#ffffff');
          this.px(gx + 4, oy - 1 + squishY, 1, 2, '#111111');
          this.px(gx + 7, oy - 1 + squishY, 1, 2, '#111111');
          this.px(gx + 5, oy + 1 + squishY, 2, 2, '#e63946'); // 红鼻子
        } else if (meta.specialTom) {
          // 🌟 隐藏款：蓝灰绅士猫（汤姆）——高挑蓝灰身、白胸口白手套、招牌黄眼白嘴套！
          this.px(gx + 2, oy + 2 + squishY, 8, 7 - squishY, '#6b849e');
          this.px(gx + 4, oy + 4 + squishY, 4, 5 - squishY, '#f1f5f9');
          this.px(gx + 2, oy + 8, 2, 1, '#ffffff');
          this.px(gx + 8, oy + 8, 2, 1, '#ffffff');
          this.px(gx + 2, oy - 2 + squishY, 8, 5, '#6b849e');
          this.px(gx + 2, oy - 4 + squishY, 2, 2, '#6b849e');
          this.px(gx + 8, oy - 4 + squishY, 2, 2, '#6b849e');
          this.px(gx + 3, oy - 3 + squishY, 1, 2, '#f4acb7');
          this.px(gx + 8, oy - 3 + squishY, 1, 2, '#f4acb7');
          this.px(gx + 3, oy - 1 + squishY, 2, 2, '#ffe066'); this.px(gx + 4, oy - 1 + squishY, 1, 2, '#1b4332');
          this.px(gx + 7, oy - 1 + squishY, 2, 2, '#ffe066'); this.px(gx + 7, oy - 1 + squishY, 1, 2, '#1b4332');
          this.px(gx + 3, oy + 1 + squishY, 6, 2, '#ffffff');
          this.px(gx + 5, oy + 1 + squishY, 2, 1, '#222222');
          this.drawMoodTail(gx + 10, oy + 7, cat, t, 1);
        } else {
          this.px(gx + 2 - chubbyPad, oy + 3 + squishY, 8 + chubbyPad * 2, 6 - squishY, body);
          this.px(gx + 4, oy + 5 + squishY, 4, 4 - squishY, belly);
          if (meta.maine) {
            // 缅因大蓬松围脖
            this.px(gx + 1, oy + 3 + squishY, 10, 2, belly);
          }
          if (hasSweater) {
            // 梗 #12：无毛猫暖绒小毛衣
            this.px(gx + 2, oy + 4 + squishY, 8, 4 - squishY, '#ff8fab');
            this.px(gx + 2, oy + 5 + squishY, 8, 1, '#fff3d6');
          }
          // 公猫/加菲发腮圆脸
          const wideFace = isMale || meta.flatFace || meta.chubby;
          this.px(gx + (wideFace ? 1 : 2), oy - 1 + squishY, wideFace ? 10 : 8, 5, body);
          if (meta.hairless) {
            // 斯芬克斯超大招风耳 + 额头褶皱
            this.px(gx, oy - 3 + squishY, 3, 3, body);
            this.px(gx + 9, oy - 3 + squishY, 3, 3, body);
            this.px(gx + 1, oy - 2 + squishY, 1, 2, ear);
            this.px(gx + 10, oy - 2 + squishY, 1, 2, ear);
            this.px(gx + 4, oy + squishY, 4, 1, stripe);
          } else {
            this.px(gx + 2, oy - 2 + squishY, 2, 1, cat.breedId === 'siamese' ? stripe : body);
            this.px(gx + 8, oy - 2 + squishY, 2, 1, cat.breedId === 'siamese' ? stripe : body);
            if (meta.maine) {
              this.px(gx + 2, oy - 3 + squishY, 1, 1, stripe);
              this.px(gx + 9, oy - 3 + squishY, 1, 1, stripe);
            }
            this.px(gx + 3, oy - 1 + squishY, 1, 1, ear);
            this.px(gx + 8, oy - 1 + squishY, 1, 1, ear);
          }
          if (cat.breedId === 'siamese') {
            this.px(gx + 4, oy + 1 + squishY, 4, 3, stripe);
          } else if (meta.flatFace) {
            this.px(gx + 3, oy + 2 + squishY, 6, 2, belly);
          } else {
            this.px(gx + 5, oy - 1 + squishY, 2, 1, stripe);
          }
          const blink = (Math.floor(t * 2) % 9) === 0 || cat.state === 'poop';
          const leftEye = cat.oddEyes ? '#4cc9f0' : eye;
          const rightEye = cat.oddEyes ? '#ffb703' : eye;
          if (blink && !nightStealthActive) {
            this.px(gx + 3 + strain, oy + 2 + squishY, 2, 1, '#2b211e');
            this.px(gx + 7 - strain, oy + 2 + squishY, 2, 1, '#2b211e');
          } else {
            this.px(gx + 4, oy + 1 + squishY, nightStealthActive ? 2 : 1, 2, leftEye);
            this.px(gx + 7, oy + 1 + squishY, nightStealthActive ? 2 : 1, 2, rightEye);
          }
          this.px(gx + 5, oy + 3 + squishY, 2, 1, nightStealthActive ? '#2c2c38' : '#ff9ebb');
          this.drawMoodTail(gx + 10, oy + 7, cat, t, 1);
        }
      } else {
        // 走动 / 跑酷 / 飞跃 / 追逗猫棒 / 追电动老鼠
        const flip = cat.dir < 0;
        const bx = gx + 1;
        this.px(bx, oy + 2 + squishY, 10, 5 - squishY + (meta.chubby ? 1 : 0), body);
        this.px(bx + 2, oy + 6, 6, 1, belly);
        if (hasSweater) {
          this.px(bx + 2, oy + 2 + squishY, 6, 4, '#ff8fab');
          this.px(bx + 2, oy + 4 + squishY, 6, 1, '#fff3d6');
        } else {
          this.px(bx + 3, oy + 2 + squishY, 1, 2, stripe);
          this.px(bx + 6, oy + 2 + squishY, 1, 2, stripe);
        }
        if (meta.specialDora) {
          this.px(flip ? bx + 2 : bx + 7, oy + 3 + squishY, 1, 3, '#e63946');
          this.px(flip ? bx + 1 : bx + 8, oy + 4 + squishY, 2, 2, '#ffd166');
        }

        const hx = flip ? gx - 1 : gx + 7;
        const hy = oy + squishY;
        this.px(hx, hy, 6, 5, body);
        if (!meta.specialDora) {
          this.px(hx, hy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx + 4, hy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx + 1, hy, 1, 1, ear);
          this.px(hx + 4, hy, 1, 1, ear);
        } else {
          this.px(flip ? hx : hx + 2, hy + 1, 4, 4, '#ffffff');
        }
        if (cat.breedId === 'siamese') {
          this.px(flip ? hx : hx + 3, hy + 1, 3, 3, stripe);
        }
        const sideEye = cat.oddEyes ? (flip ? '#4cc9f0' : '#ffb703') : eye;
        this.px(flip ? hx + 1 : hx + 4, hy + 1, nightStealthActive ? 2 : 1, 2, sideEye);
        this.px(flip ? hx : hx + 5, hy + 3, 1, 1, meta.specialDora ? '#e63946' : (nightStealthActive ? '#2c2c38' : '#ff9ebb'));

        // 心情挂钩尾巴
        if (!meta.specialDora) {
          const tx = flip ? gx + 11 : gx - 1;
          this.drawMoodTail(tx, oy + 3, cat, t, flip ? 1 : -1);
        }

        // 腿部动画
        if (cat.state === 'jump') {
          this.px(bx, oy + 7, 2, 2, body);
          this.px(bx + 8, oy + 7, 2, 2, body);
        } else if (cat.state === 'run_wheel' || cat.state === 'zoomies' || cat.state === 'chase' || cat.state === 'chase_mouse' || cat.state === 'chase_critter' || cat.state === 'play_chase' || cat.state === 'play_run') {
          const legOff = step ? 1 : -1;
          this.px(bx + 1 + legOff, oy + 7, 2, 2, body);
          this.px(bx + 7 - legOff, oy + 7, 2, 2, body);
        } else if (cat.state === 'eat' || cat.state === 'drink' || cat.state === 'drink_rain') {
          this.px(bx + 1, oy + 7, 2, 2, body);
          this.px(bx + 7, oy + 7, 2, 2, body);
        } else {
          this.px(bx + 1, oy + 7 + (step ? 0 : 1), 1, 2, body);
          this.px(bx + 3, oy + 7 + (step ? 1 : 0), 1, 2, body);
          this.px(bx + 7, oy + 7 + (step ? 1 : 0), 1, 2, body);
          this.px(bx + 8, oy + 7 + (step ? 0 : 1), 1, 2, body);
        }
      }

      // 🤰 孕期母猫圆滚滚小孕肚微视觉表现
      if (cat.pregnant && cat.state !== 'sleep' && cat.state !== 'belly_up' && cat.state !== 'side_stretch') {
        this.px(gx + 3, oy + 7, 6, 2, belly);
        this.px(gx + 4, oy + 8, 4, 1, body);
      }

      // 🧣 统一精准全姿态穿戴套装层（自动按当前动作锚点精准贴合头/眼/颈/身！）
      this.drawCatOutfit(cat, gx, oy, squishY, t);

      // ✂️ 医院绝育术后专属超萌透明「伊丽莎白圈」（在黑边外层轻透绘制，不遮萌脸！）
      if ((cat.coneTimer || 0) > 0) {
        const coneAnchor = this._getOutfitAnchor(cat, gx, oy, squishY, t);
        this._deferredEffects.push(() => {
          this.drawElizabethCone(coneAnchor, gx, oy);
        });
      }

      // 领地老大专属迷你金皇冠 👑（统一精准锚定在猫头正上方 1px！）
      if (game.getAlphaCatId && game.getAlphaCatId() === cat.id && cat.state !== 'sleep') {
        this.drawAlphaCrown(cat, gx, oy, squishY, t);
      }

      // 🌬️ 窗台眯眼吹风微风丝 + ⚠️ 未封窗惊险探头急闪红感叹号（绘制在黑边外层！）
      if (cat.state === 'window_breeze') {
        const w1 = Math.floor(t * 12) % 10;
        this._deferredEffects.push(() => {
          this.px(gx - 3 + w1, oy + 1, 5, 1, 'rgba(255,255,255,0.82)');
          this.px(gx + ((w1 + 5) % 10), oy + 5, 4, 1, 'rgba(202,240,248,0.75)');
        });
      } else if (cat.state === 'window_danger' && Math.floor(t * 5) % 2 === 0) {
        this._deferredEffects.push(() => {
          this.px(gx + 5, oy - 14, 3, 6, '#e63946');
          this.px(gx + 6, oy - 13, 1, 4, '#fff3b0');
          this.px(gx + 5, oy - 7, 3, 2, '#e63946');
        });
      }
      // 🌧️ V0.8.7 淋到雨水时身上出现晶莹蓝色小水滴提示
      if ((cat.wetTimer || 0) >= 3.5) {
        const dropOff = Math.floor(t * 7) % 3;
        this._deferredEffects.push(() => {
          this.px(gx + 2, oy + 1 + dropOff, 1, 2, '#90e0ef');
          this.px(gx + 9, oy + ((dropOff + 1) % 3), 1, 2, '#48cae4');
        });
      }

      // 🤧 寒冷打喷嚏时嘴边喷出白色小气团（在黑边外绘制！）
      if ((cat.sneezeAnim || 0) > 0) {
        const puffX = cat.dir >= 0 ? gx + 12 : gx - 4;
        const puffY = oy + 1;
        this._deferredEffects.push(() => {
          this.px(puffX, puffY, 3, 1, '#ffffff');
          this.px(puffX + (cat.dir >= 0 ? 1 : -1), puffY + 2, 2, 1, '#caf0f8');
        });
      }

      // 刷出 1px 经典像素黑边 + 猫咪本体（以及延迟的 Zzz / 绿十字特效）
      this._endCatBuffer(!nightStealthActive);

      // 🎂 V0.8.9 生日当天专属（方案 G）：斜上方悬浮点蜡烛迷你小蛋糕徽章（与猫老大皇冠/帽子零冲突！）
      if (game.isCatBirthdayToday && game.isCatBirthdayToday(cat)) {
        this.drawBirthdayCakeHalo(cat, gx, oy, t);
      }

      // 头顶心情/状态气泡
      if (cat.bubble) {
        this.drawBubble(gx + 1, oy - 13, cat.bubble, t);
      }
    }

    /** 🎂 V0.8.9 方案 G：猫咪生日当天斜上方悬浮伴飞「点蜡烛迷你小蛋糕徽章」（与猫老大皇冠/圣诞帽/巫师帽完全零冲突！） */
    drawBirthdayCakeHalo(cat, gx, oy, t) {
      if (!cat) return;
      const meta = cat.breedMeta || {};
      const isSpecialTall = Boolean(meta.specialDora || meta.specialPanda || meta.specialTotoro);
      const floatY = Math.round(Math.sin(t * 3.4 + (gx * 0.1)) * 1.1);
      const pulse = Math.floor(t * 3.5) % 2;
      const cx = cat.isBaby ? (gx + 5.5) : (gx + 6);
      const headTopY = isSpecialTall ? (oy - 7) : (cat.isBaby ? (oy - 3) : (oy - 2));
      const bx = Math.round(cx) + 6;
      const by = headTopY - 4 + floatY;

      // 柔和暖白小光晕底衬
      this.px(bx - 1, by - 2, 8, 7, 'rgba(255, 248, 232, 0.48)');
      // 精致 6×5 像素点蜡烛迷你生日蛋糕
      this.px(bx, by + 3, 6, 1, '#e9d8a6');         // 金色蛋糕托盘
      this.px(bx + 1, by, 4, 3, '#fff8f0');         // 蓬松奶油胚
      this.px(bx + 1, by + 1, 4, 1, '#ff8fab');     // 草莓粉夹层
      this.px(bx + 3, by - 2, 1, 2, '#72efdd');     // 迷你生日蜡烛
      this.px(bx + 3, by - 3, 1, 1, pulse ? '#ffd166' : '#ff5e7e'); // 摇曳小烛火
      // 交替闪烁的寿星小星芒
      if (pulse) this.px(bx + 6, by - 3, 1, 1, '#ffd166');
      else this.px(bx - 1, by - 3, 1, 1, '#ff8fab');
    }

    /**
     * 🍼 V0.8.0 迷你小奶猫专属像素绘师：
     * - 大圆头 + 尖尖小耳 + 水汪汪大眼（支持蓝金异瞳）+ 迷你小短腿
     * - 专属动作：被妈妈叼后颈悬空蜷缩(carried_by_mom)、侧趴咕咚吃奶(nurse)、
     *   伏低摇屁股学捕猎(learn_hunt)、认真盯砂盆(learn_litter)、蹦蹦跳跳跟妈走(follow_mom/wander/zoomies)
     */
    drawBabyKitten(cat, gx, oy, squishY, body, stripe, belly, ear, eye, t) {
      const st = cat.state;
      const flip = cat.dir < 0;
      const leftEye = cat.oddEyes ? '#4cc9f0' : eye;
      const rightEye = cat.oddEyes ? '#ffb703' : eye;
      const blink = (Math.floor(t * 2.2) % 8) === 0;
      const bx = gx + 2;

      if (st === 'carried_by_mom') {
        // 🐱 被猫妈妈叼着后颈：四脚悬空自然垂下 + 后颈触发乖巧开关蜷缩微晃！
        const sway = Math.round(Math.sin(t * 9) * 0.7);
        // 挂在妈妈嘴下的圆润小奶猫背与肚皮
        this.px(bx + 1 + sway, oy + 1, 6, 4, body);
        this.px(bx + 2 + sway, oy + 3, 4, 2, belly);
        this.px(bx + 3 + sway, oy + 1, 2, 1, stripe);
        // 悬空乖巧耷拉的四只迷你小短爪 + 夹紧的小尾巴
        this.px(bx + 1 + sway, oy + 5, 1, 2, belly);
        this.px(bx + 5 + sway, oy + 5, 1, 2, belly);
        this.px(bx + (flip ? 7 : 0) + sway, oy + 3, 1, 2, stripe);
        // 呆萌小脑袋
        const hx = bx + (flip ? -1 : 3) + sway;
        this.px(hx, oy - 2, 5, 4, body);
        this.px(hx, oy - 3, 1, 1, body);
        this.px(hx + 4, oy - 3, 1, 1, body);
        this.px(hx + 1, oy, 1, 1, leftEye);
        this.px(hx + 3, oy, 1, 1, rightEye);
        this.px(hx + 2, oy + 1, 1, 1, '#ff9ebb');
        return;
      }

      if (st === 'sleep') {
        const br = Math.floor(t * 1.6) % 2;
        this.px(bx + 1, oy + 4 + br, 6, 4 - br, body);
        this.px(bx + 2, oy + 3 + br, 4, 1, body);
        this.px(bx + 3, oy + 4 + br, 2, 1, stripe);
        this.px(bx + 2, oy + 6, 1, 1, '#2b211e');
        this.px(bx + 5, oy + 6, 1, 1, '#2b211e');
        this.drawZ(bx + 6, oy - 1 - Math.floor((t * 1.6) % 5));
        return;
      }

      if (st === 'nurse') {
        // 🍼 侧趴在妈妈肚皮边小嘴一拱一拱咕咚吃奶！
        const suck = Math.floor(t * 8) % 2;
        this.px(bx + 1, oy + 4, 6, 4, body);
        this.px(bx + 2, oy + 5, 4, 2, belly);
        this.px(bx - 1 - suck, oy + 2, 5, 4, body);
        this.px(bx - 1 - suck, oy + 1, 1, 1, body);
        this.px(bx + 3 - suck, oy + 1, 1, 1, body);
        this.px(bx - suck, oy + 4, 1, 1, '#2b211e');
        this.px(bx + 7, oy + 4 + suck, 2, 1, stripe);
        return;
      }

      if (st === 'learn_hunt') {
        // 🎯 学捕猎：有样学样压低迷你前胸 + 翘小屁股摇小尾巴！
        const wig = Math.floor(t * 14) % 2;
        this.px(bx, oy + 4 + wig, 4, 4, body);
        this.px(bx + 3, oy + 5, 4, 3, body);
        this.px(bx - 2, oy + 4 + wig, 2, 1, stripe);
        this.px(bx + 4, oy + 1, 5, 4, body);
        this.px(bx + 4, oy, 1, 1, body);
        this.px(bx + 8, oy, 1, 1, body);
        this.px(bx + 7, oy + 2, 1, 2, rightEye);
        this.px(bx + 8, oy + 3, 1, 1, '#ff9ebb');
        return;
      }

      const isMoving = st === 'wander' || st === 'follow_mom' || st === 'zoomies' || st === 'chase' || st === 'chase_mouse' || st === 'chase_critter' || st === 'play_chase' || st === 'play_run' || st === 'run_wheel';
      const step = st === 'run_wheel'
        ? (Math.floor(cat.wheelRunPhase || t * 12) % 2)
        : Math.floor(t * (st === 'zoomies' ? 14 : 8)) % 2;
      const hop = isMoving ? (step ? -1 : 0) : 0;

      // 迷你小身子 + 奶白小肚皮 + 翘起的小三角奶猫尾巴
      this.px(bx + 1, oy + 4 + hop, 6, 4 - squishY, body);
      this.px(bx + 2, oy + 5 + hop, 4, 3 - squishY, belly);
      this.px(bx + 3, oy + 4 + hop, 2, 1, stripe);
      const tx = flip ? bx + 7 : bx - 1;
      this.px(tx, oy + 3 + hop, 2, 1, stripe);
      this.px(tx + (flip ? 1 : -1), oy + 2 + hop, 1, 2, body);
      // 迷你小短脚
      this.px(bx + 1, oy + 8 + (isMoving && step ? -1 : 0), 2, 1, belly);
      this.px(bx + 5, oy + 8 + (isMoving && !step ? -1 : 0), 2, 1, belly);

      // 圆滚滚大比例小奶猫脑袋 + 粉粉小耳尖 + 水汪汪大眼睛！
      const hx = bx + (isMoving ? (flip ? -1 : 2) : 0);
      this.px(hx, oy - 1 + hop, 7, 5, body);
      this.px(hx, oy - 3 + hop, 2, 2, cat.breedId === 'siamese' ? stripe : body);
      this.px(hx + 5, oy - 3 + hop, 2, 2, cat.breedId === 'siamese' ? stripe : body);
      this.px(hx + 1, oy - 2 + hop, 1, 1, ear);
      this.px(hx + 5, oy - 2 + hop, 1, 1, ear);
      if (cat.breedId === 'siamese') this.px(hx + 2, oy + 1 + hop, 3, 2, stripe);
      else this.px(hx + 3, oy - 1 + hop, 1, 2, stripe);
      if (st === 'sick') {
        this.px(hx + 1, oy + 1 + hop, 2, 1, '#2b211e');
        this.px(hx + 4, oy + 1 + hop, 2, 1, '#2b211e');
        this.px(hx + 2, oy + 3 + hop, 3, 1, '#95d5b2');
      } else if (!blink) {
        this.px(hx + 1, oy + 1 + hop, 2, 2, leftEye);
        this.px(hx + 4, oy + 1 + hop, 2, 2, rightEye);
        this.px(hx + 1, oy + 1 + hop, 1, 1, '#ffffff');
        this.px(hx + 4, oy + 1 + hop, 1, 1, '#ffffff');
      } else {
        this.px(hx + 1, oy + 2 + hop, 2, 1, '#2b211e');
        this.px(hx + 4, oy + 2 + hop, 2, 1, '#2b211e');
      }
      this.px(hx + 3, oy + 3 + hop, 1, 1, '#ff9ebb');
    }

    /** ✂️ 医院绝育术后超萌透明像素伊丽莎白圈（轻透环绕猫颈，不挡萌脸！） */
    drawElizabethCone(anchor, gx, oy) {
      const cx = (anchor && Number.isFinite(anchor.neckX)) ? anchor.neckX : (gx + 2);
      const cy = (anchor && Number.isFinite(anchor.neckY)) ? anchor.neckY : (oy + 3);
      const cw = (anchor && Number.isFinite(anchor.neckW)) ? Math.max(6, anchor.neckW) : 8;
      // 半透明冰蓝白塑料喇叭边 + 顶部弧形护圈
      this.px(cx - 2, cy - 2, cw + 4, 2, 'rgba(202, 240, 248, 0.72)');
      this.px(cx - 3, cy - 4, 2, 4, 'rgba(224, 247, 250, 0.78)');
      this.px(cx + cw + 1, cy - 4, 2, 4, 'rgba(224, 247, 250, 0.78)');
      this.px(cx - 2, cy - 5, cw + 4, 1, 'rgba(144, 224, 239, 0.85)');
      this.px(cx - 1, cy, cw + 2, 1, '#48cae4');
    }

    /**
     * 🧣 全猫全姿态精准穿戴系统（同时支持普通猫 + 全部 10 位隐藏款，并在坐/走/跑/吃/站/揣手/伸腰/睡觉等所有动作下严丝合缝贴合头/眼/颈/身！）
     */
    _getOutfitAnchor(cat, gx, oy, squishY, t) {
      const st = cat.state;
      const meta = cat.breedMeta || {};
      const by = oy + squishY;
      const flip = cat.dir < 0;
      const isLying = (st === 'sleep' || st === 'belly_up' || st === 'side_stretch' || st === 'catnip_high' || st === 'grapple');

      // 1) 隐藏款专属精准骨骼锚点
      if (meta.specialDora) {
        if (isLying) return { lying: true, bodyX: gx + 8, bodyY: oy + 1, bodyW: 6, bodyH: 6, neckX: gx + 7, neckY: oy + 1, verticalNeck: true };
        return { headX: gx + 1, headY: by - 6, headW: 10, eyeY: by - 4, neckX: gx + 2, neckY: by + 2, neckW: 8, bodyX: gx + 2, bodyY: by + 2, bodyW: 8, bodyH: 6 - squishY };
      }
      if (meta.specialPanda) {
        if (st === 'panda_roll' || st === 'zoomies' || st === 'catnip_high' || st === 'play_chase' || st === 'play_run') return { hidden: true };
        if (isLying) return { lying: true, bodyX: gx + 3, bodyY: by + 2, bodyW: 9, bodyH: 5, neckX: gx + 3, neckY: by + 2, verticalNeck: true };
        return { headX: gx + 1, headY: by - 6, headW: 11, eyeY: by - 3, neckX: gx + 2, neckY: by + 2, neckW: 9, bodyX: gx + 2, bodyY: by + 2, bodyW: 9, bodyH: 6 - squishY };
      }
      if (meta.specialTotoro) {
        if (isLying) return { lying: true, bodyX: gx + 4, bodyY: by, bodyW: 10, bodyH: 7, neckX: gx + 4, neckY: by + 1, verticalNeck: true };
        return { headX: gx + 1, headY: by - 3, headW: 10, eyeY: by - 2, neckX: gx + 1, neckY: by + 1, neckW: 10, bodyX: gx + 1, bodyY: by + 1, bodyW: 10, bodyH: 7 - squishY };
      }
      if (meta.specialGarfield || meta.specialKitty || meta.specialManeki) {
        if (isLying) return { lying: true, bodyX: gx + 4, bodyY: by + 2, bodyW: 9, bodyH: 6, neckX: gx + 4, neckY: by + 2, verticalNeck: true };
        return { headX: gx + 1, headY: by - 6, headW: 10, eyeY: by - 3, neckX: gx + 2, neckY: by + 2, neckW: 8, bodyX: gx + 2, bodyY: by + 2, bodyW: 8, bodyH: 6 - squishY };
      }
      if (meta.specialXiaohei || meta.specialLuna) {
        if (isLying) return { lying: true, bodyX: gx + 2, bodyY: by + 3, bodyW: 8, bodyH: 5 };
        return { headX: gx + 2, headY: by - 4, headW: 8, eyeY: by - 1, neckX: gx + 3, neckY: by + 2, neckW: 6, bodyX: gx + 3, bodyY: by + 2, bodyW: 6, bodyH: 6 - squishY };
      }
      if (meta.specialChi) {
        if (isLying) return { lying: true, bodyX: gx + 2, bodyY: by + 4, bodyW: 8, bodyH: 5 };
        return { headX: gx + 2, headY: by - 2, headW: 8, eyeY: by, neckX: gx + 3, neckY: by + 4, neckW: 6, bodyX: gx + 3, bodyY: by + 4, bodyW: 6, bodyH: 5 - squishY };
      }
      if (meta.specialTom) {
        if (isLying) return { lying: true, bodyX: gx + 2, bodyY: oy + 3, bodyW: 9, bodyH: 5 };
      }

      // 2) 普通猫 / 汤姆猫 全姿态精准锚点
      if (isLying) {
        return { lying: true, bodyX: gx + 2, bodyY: oy + 3, bodyW: 9, bodyH: 5 };
      }
      if (st === 'stand' || st === 'watch_bird' || st === 'scratch_furn' || st === 'window_danger') {
        return { headX: gx + 3, headY: oy - 5, headW: 6, eyeY: oy - 3, neckX: gx + 3, neckY: oy, neckW: 6, bodyX: gx + 3, bodyY: oy, bodyW: 6, bodyH: 7 };
      }
      if (st === 'sit' || st === 'ride_vac' || st === 'wait_queue' || st === 'beg' || st === 'poop' || st === 'cuddle' || st === 'sniff_greet' || st === 'play_perch' || st === 'watch_tv' || st === 'play_piano' || st === 'eat_grass' || st === 'mouse_release' || st === 'groom' || st === 'chew_pause') {
        return { headX: gx + 2, headY: by - 1, headW: 8, eyeY: by + 1, neckX: gx + 2, neckY: by + 3, neckW: 8, bodyX: gx + 2, bodyY: by + 3, bodyW: 8, bodyH: 5 - squishY };
      }
      if (st === 'loaf' || st === 'shiver' || st === 'warm_heater' || st === 'knead' || st === 'bury' || st === 'stress' || st === 'sick' || st === 'window_breeze') {
        return { headX: gx + 1, headY: oy - 1, headW: 7, eyeY: oy + 1, neckX: gx + 2, neckY: oy + 3, neckW: 8, bodyX: gx + 1, bodyY: oy + 3, bodyW: 10, bodyH: 5 };
      }
      if (st === 'eat' || st === 'drink') {
        const f = cat.stationFacing || (flip ? 'left' : 'right');
        const dip = Math.floor(t * 6) % 2;
        if (f === 'down') return { headX: gx + 2, headY: oy + 3 + dip, headW: 8, eyeY: oy + 5 + dip, neckX: gx + 2, neckY: oy + 2, neckW: 8, bodyX: gx + 2, bodyY: oy + 1, bodyW: 8, bodyH: 6 };
        if (f === 'up') return { headX: gx + 3, headY: oy - 1 + dip, headW: 6, backView: true, neckX: gx + 2, neckY: oy + 2, neckW: 8, bodyX: gx + 2, bodyY: oy + 2, bodyW: 8, bodyH: 6 };
        const bx = f === 'left' ? gx + 3 : gx;
        const hx = f === 'left' ? bx - 4 : bx + 7;
        return { headX: hx, headY: oy + 1 + dip, headW: 6, eyeY: oy + 3 + dip, sideView: true, flip: f === 'left', neckX: f === 'left' ? bx : bx + 6, neckY: oy + 2, neckW: 3, bodyX: bx + 1, bodyY: oy + 2, bodyW: 7, bodyH: 5 };
      }
      if (st === 'scratch_ear') {
        const hx = flip ? gx + 1 : gx + 5;
        return { headX: hx, headY: oy + 1, headW: 6, eyeY: oy + 3, neckX: flip ? gx + 2 : gx + 5, neckY: oy + 4, neckW: 5, bodyX: flip ? gx + 2 : gx + 3, bodyY: oy + 4, bodyW: 7, bodyH: 4 };
      }
      if (st === 'stretch') {
        return { headX: gx + 1, headY: oy + 2, headW: 5, eyeY: oy + 4, sideView: true, flip: true, neckX: gx + 4, neckY: oy + 4, neckW: 3, bodyX: gx + 4, bodyY: oy + 3, bodyW: 7, bodyH: 4 };
      }
      if (st === 'hiss' || st === 'standoff' || st === 'crab_walk') {
        const hx = flip ? gx - 2 : gx + 7;
        return { headX: hx, headY: oy + 1, headW: 6, eyeY: oy + 2, sideView: true, flip, neckX: flip ? gx + 1 : gx + 7, neckY: oy + 2, neckW: 3, bodyX: gx + 2, bodyY: oy + 1, bodyW: 7, bodyH: 5 };
      }
      if (st === 'jump_prep') {
        const hx = flip ? gx - 1 : gx + 7;
        return { headX: hx, headY: oy - 1, headW: 6, eyeY: oy, sideView: true, flip, neckX: flip ? gx + 2 : gx + 6, neckY: oy + 3, neckW: 3, bodyX: gx + 2, bodyY: oy + 3, bodyW: 7, bodyH: 4 };
      }
      // 走动 / 跑酷 / 飞跃 / 追逐 / 跑轮默认侧身姿势
      const hx = flip ? gx - 1 : gx + 7;
      return { headX: hx, headY: by, headW: 6, eyeY: by + 1, sideView: true, flip, neckX: flip ? gx + 3 : gx + 6, neckY: by + 2, neckW: 3, bodyX: gx + 2, bodyY: by + 2, bodyW: 8, bodyH: 5 - squishY };
    }

    /**
     * 👑 领地老大专属金皇冠：精准追踪所有品种与全姿态猫头正中心，严格浮于猫头/耳尖正上方 1 像素位置！
     */
    drawAlphaCrown(cat, gx, oy, squishY, t) {
      const st = cat.state;
      const meta = cat.breedMeta || {};
      const by = oy + squishY;
      const flip = cat.dir < 0;
      const isLying = (st === 'sleep' || st === 'belly_up' || st === 'side_stretch' || st === 'catnip_high' || st === 'grapple');
      if (meta.specialPanda && (st === 'panda_roll' || st === 'zoomies' || st === 'catnip_high' || st === 'play_chase' || st === 'play_run')) return;

      const isMoving = st === 'wander' || st === 'zoomies' || st === 'chase' || st === 'chase_mouse' || st === 'play_chase' || st === 'play_run' || st === 'flee' || st === 'run_wheel';
      const step = st === 'run_wheel' ? (Math.floor(cat.wheelRunPhase || t * 12) % 2) : (Math.floor(t * (isMoving ? 10 : 4)) % 2);
      const isSleeping = st === 'sleep' || st === 'belly_up' || st === 'side_stretch';
      const br = Math.floor(t * 1.5) % 2;

      let cx = gx + 6;
      let headTopY = by - 2; // 默认坐姿耳尖高度

      if (meta.specialDora) {
        const onBed = cat.spotId === 'bedLeft' || cat.spotId === 'bedRight';
        if (isSleeping && onBed) {
          cx = gx + 6;
          headTopY = oy - 7;
        } else if (isSleeping) {
          cx = gx + 1;
          headTopY = oy;
        } else {
          const isEat = st === 'eat' || st === 'drink';
          const isScared = st === 'shiver' || st === 'stress' || st === 'jump_slip' || st === 'jump_fall';
          const sh = isEat ? 0 : (isScared ? (Math.floor(t * 18) % 2 ? 1 : -1) : (st === 'jump_prep' ? (Math.floor(t * 14) % 2) : 0));
          cx = gx + 6 + sh;
          headTopY = (isEat ? oy : (by + (st === 'jump_prep' ? 1 : 0))) - 6;
        }
      } else if (meta.specialPanda) {
        if (st === 'sleep') { cx = gx + 1.5; headTopY = by; }
        else if (st === 'belly_up') { cx = gx + 2; headTopY = by; }
        else if (st === 'side_stretch') { cx = gx + 2; headTopY = by - 2; }
        else { cx = gx + 6.5; headTopY = by - 7; }
      } else if (meta.specialTotoro) {
        cx = isSleeping ? gx + 1 : gx + 6;
        headTopY = isSleeping ? by : by - 6;
      } else if (meta.specialGarfield) {
        cx = isSleeping ? gx - 0.5 : gx + 6;
        headTopY = isSleeping ? by : by - 7;
      } else if (meta.specialKitty) {
        cx = isSleeping ? gx + 1 : gx + 6;
        headTopY = isSleeping ? by : by - 7;
      } else if (meta.specialManeki) {
        cx = isSleeping ? gx + 5 : gx + 6;
        headTopY = isSleeping ? by + 2 : by - 7;
      } else if (meta.specialXiaohei) {
        const hop = isMoving ? (step ? -1 : 0) : 0;
        cx = isSleeping ? gx + 5 : gx + 6;
        headTopY = isSleeping ? (by + 2 + br) : (by - 6 + hop);
      } else if (meta.specialLuna) {
        cx = isSleeping ? gx + 5 : gx + 6;
        headTopY = isSleeping ? by + 2 : by - 7;
      } else if (meta.specialChi) {
        const hop = isMoving ? (step ? -2 : 0) : 0;
        cx = isSleeping ? gx + 5.5 : gx + 6;
        headTopY = isSleeping ? (by + 4 + br) : (by - 4 + hop);
      } else if (st === 'stand' || st === 'watch_bird' || st === 'scratch_furn' || st === 'window_danger') {
        const look = (st === 'stand' || st === 'watch_bird') ? (Math.sin(t * 2.2) > 0 ? 0 : (flip ? -1 : 1)) : 0;
        cx = gx + 6 + look;
        headTopY = oy - 6;
      } else if (st === 'loaf' || st === 'shiver' || st === 'warm_heater' || st === 'knead' || st === 'bury' || st === 'window_breeze') {
        const sh = st === 'shiver' ? (Math.floor(t * 18) % 2) : 0;
        const dig = st === 'bury' ? (Math.floor(t * 10) % 2) : 0;
        cx = gx + 4 + sh;
        headTopY = by - 2 + dig;
      } else if (st === 'hiss') {
        const tr = Math.floor(t * 20) % 2;
        const bx = gx + tr;
        const hx = flip ? bx - 2 : bx + 7;
        cx = hx + 3;
        headTopY = oy + 1;
      } else if (st === 'scratch_ear') {
        const hx = flip ? gx + 1 : gx + 5;
        cx = hx + 3;
        headTopY = oy;
      } else if (st === 'stretch') {
        cx = gx + 3;
        headTopY = oy + 1;
      } else if (st === 'jump_prep') {
        const bx = gx + 1;
        const hx = flip ? bx - 2 : bx + 6;
        cx = hx + 3;
        headTopY = oy - 2;
      } else if (st === 'side_stretch') {
        const ang = cat.stretchAngle || 0;
        const headLeft = (ang === 0 || ang === 2);
        const slope = (ang === 2 || ang === 3) ? 1 : 0;
        const syHead = slope ? -1 : 0;
        const hx = headLeft ? (gx - 1) : (gx + 8);
        cx = hx + 3;
        headTopY = oy + syHead;
      } else if (st === 'belly_up') {
        cx = gx + 1;
        headTopY = oy + 2;
      } else if (st === 'eat' || st === 'drink') {
        const f = cat.stationFacing || (flip ? 'left' : 'right');
        const dip = Math.floor(t * 6) % 2;
        if (f === 'down') { cx = gx + 6; headTopY = oy + 2 + dip; }
        else if (f === 'up') { cx = gx + 6; headTopY = oy - 2 + dip; }
        else {
          const bx = f === 'left' ? gx + 3 : gx;
          const hx = f === 'left' ? bx - 4 : bx + 7;
          cx = hx + 3;
          headTopY = oy + dip;
        }
      } else if (
        st === 'sit' || st === 'ride_vac' || st === 'wait_queue' || st === 'beg' || st === 'poop' || st === 'cuddle' ||
        st === 'sniff_greet' || st === 'play_perch' || st === 'watch_tv' || st === 'play_piano' ||
        st === 'eat_grass' || st === 'mouse_release' || st === 'groom' || st === 'chew_pause'
      ) {
        cx = gx + 6;
        headTopY = meta.specialTom ? (by - 4) : (by - 2);
      } else {
        // 走路 / 跑酷 / 飞跃 / 追逐侧身猫头
        const hx = flip ? gx - 1 : gx + 7;
        cx = hx + 3;
        headTopY = by - 1;
      }

      // 若佩戴星空巫师帽（且非横向左戴），皇冠轻巧上移避让帽尖，否则严格悬停在猫头正上方 1 像素处！
      const horizHat = cat.outfitId === 'wizard_hat' && (
        (meta.specialDora && isSleeping && !(cat.spotId === 'bedLeft' || cat.spotId === 'bedRight')) ||
        (meta.specialPanda && st === 'belly_up') ||
        ((meta.specialKitty || meta.specialTotoro) && isSleeping)
      );
      const hatShift = (cat.outfitId === 'wizard_hat' && st !== 'belly_up' && !horizHat) ? 4 : 0;
      const baseY = headTopY - 3 - hatShift; // 底边在 headTopY - 2，与猫头顶留出清晰 1 格间隙！
      const leftX = Math.round(cx) - 2;
      this.px(leftX,     baseY,     5, 2, '#ffd166');
      this.px(leftX,     baseY - 1, 1, 1, '#ffd166');
      this.px(leftX + 2, baseY - 1, 1, 1, '#fff3b0');
      this.px(leftX + 4, baseY - 1, 1, 1, '#ffd166');
    }

    drawCatOutfit(cat, gx, oy, squishY, t) {
      if (!cat.outfitId) return;
      const oid = cat.outfitId;
      const st = cat.state;
      const meta = cat.breedMeta || {};
      const by = oy + squishY;
      const flip = cat.dir < 0;

      const drawWizardHatAt = (cx, brimY, maxBrimW = 10) => {
        const brimW = Math.min(10, maxBrimW);
        const bx = Math.round(cx - brimW * 0.5);
        this.px(bx, brimY, brimW, 1, '#5a189a');
        this.px(Math.round(cx) - 2, brimY - 2, 4, 2, '#7b2cbf');
        this.px(Math.round(cx) - 1, brimY - 4, 2, 2, '#5a189a');
        this.px(Math.round(cx) - 1, brimY - 1, 2, 1, '#ffd166');
      };
      const drawSideShadesAt = (headX, headW, eyeY, isFlip) => {
        const sx = isFlip ? headX : headX + headW - 4;
        this.px(sx, eyeY, 4, 2, '#111111');
        this.px(sx + (isFlip ? 1 : 2), eyeY, 1, 1, '#90e0ef');
      };
      const drawFrontShadesAt = (cx, eyeY, w = 6) => {
        const sx = Math.round(cx - w * 0.5);
        this.px(sx, eyeY, w, 2, '#111111');
        this.px(sx + 1, eyeY, 1, 1, '#90e0ef');
        this.px(sx + w - 2, eyeY, 1, 1, '#90e0ef');
      };

      const drawDefaultFromAnchor = () => {
        const a = this._getOutfitAnchor(cat, gx, oy, squishY, t);
        if (!a || a.hidden) return;
        if (a.lying) {
          if (oid === 'stripe_sweater') {
            this.px(a.bodyX + 1, a.bodyY + 1, Math.max(4, a.bodyW - 2), Math.max(3, a.bodyH - 2), '#e07a5f');
            this.px(a.bodyX + 1, a.bodyY + 2, Math.max(4, a.bodyW - 2), 1, '#fff3d6');
          } else if (oid === 'berry_cape') {
            this.px(a.bodyX + 1, a.bodyY + 1, Math.max(4, a.bodyW - 2), Math.max(3, a.bodyH - 2), '#e63946');
            this.px(a.bodyX + 2, a.bodyY + 2, 1, 1, '#ffe6a7');
            this.px(a.bodyX + 5, a.bodyY + 2, 1, 1, '#ffe6a7');
          } else if (oid === 'red_scarf') {
            const sx = a.verticalNeck ? a.neckX : a.bodyX;
            this.px(sx, a.bodyY, 2, a.bodyH, '#e63946');
            this.px(sx, a.bodyY + 1, 2, 1, '#ffffff');
            this.px(sx, a.bodyY + 3, 2, 1, '#ffffff');
          } else if (oid === 'bowtie') {
            const sx = a.verticalNeck ? a.neckX : a.bodyX + 1;
            this.px(sx, a.bodyY + 1, 2, 3, '#e63946');
            this.px(sx, a.bodyY + 2, 2, 1, '#ff8fa3');
          }
          return;
        }
        const cx = Math.round(a.headX + a.headW * 0.5);
        if (oid === 'red_scarf') {
          if (a.sideView) {
            this.px(a.neckX, a.neckY, 3, 4, '#e63946');
            this.px(a.neckX, a.neckY + 1, 3, 1, '#ffffff');
            this.px(a.flip ? a.neckX + 2 : a.neckX - 1, a.neckY + 3, 2, 2, '#e63946');
          } else {
            this.px(a.neckX, a.neckY, a.neckW, 2, '#e63946');
            this.px(a.neckX + 1, a.neckY, 2, 1, '#ffffff');
            this.px(a.neckX + a.neckW - 3, a.neckY, 2, 1, '#ffffff');
            this.px(a.neckX + a.neckW - 2, a.neckY + 2, 2, 2, '#e63946');
          }
        } else if (oid === 'bowtie') {
          if (a.sideView) {
            this.px(a.neckX, a.neckY + 1, 3, 2, '#e63946');
            this.px(a.neckX + 1, a.neckY + 1, 1, 2, '#ff8fa3');
          } else {
            const bx = Math.round(a.neckX + a.neckW * 0.5) - 3;
            this.px(bx, a.neckY, 2, 2, '#e63946');
            this.px(bx + 4, a.neckY, 2, 2, '#e63946');
            this.px(bx + 2, a.neckY, 2, 2, '#ff8fa3');
          }
        } else if (oid === 'berry_cape') {
          this.px(a.bodyX, a.bodyY, a.bodyW, 2, '#52b788');
          this.px(a.bodyX, a.bodyY + 1, a.bodyW, Math.max(3, a.bodyH - 1), '#e63946');
          this.px(a.bodyX + 1, a.bodyY + 2, 1, 1, '#ffe6a7');
          this.px(a.bodyX + Math.floor(a.bodyW / 2), a.bodyY + 3, 1, 1, '#ffe6a7');
          this.px(a.bodyX + a.bodyW - 2, a.bodyY + 2, 1, 1, '#ffe6a7');
        } else if (oid === 'stripe_sweater') {
          this.px(a.bodyX, a.bodyY, a.bodyW, Math.max(3, a.bodyH), '#e07a5f');
          this.px(a.bodyX, a.bodyY + 1, a.bodyW, 1, '#fff3d6');
          if (a.bodyH >= 4) this.px(a.bodyX, a.bodyY + 3, a.bodyW, 1, '#f4a261');
        } else if (oid === 'cool_shades' && !a.backView) {
          if (a.sideView) drawSideShadesAt(a.headX, a.headW, a.eyeY, a.flip);
          else drawFrontShadesAt(cx, a.eyeY, Math.min(8, a.headW - 2));
        } else if (oid === 'wizard_hat') {
          drawWizardHatAt(cx, a.headY - 1, a.headW + 2);
        } else if (oid === 'santa_hat') {
          // 🎅 圣诞红绒帽（白绒边 + 红尖顶 + 右侧垂落小白球！）
          const bw = Math.min(9, a.headW + 2);
          const bx = Math.round(cx - bw * 0.5);
          this.px(bx, a.headY - 1, bw, 1, '#ffffff');
          this.px(bx + 1, a.headY - 3, Math.max(4, bw - 2), 2, '#e63946');
          this.px(bx + 2, a.headY - 4, Math.max(2, bw - 4), 1, '#d62828');
          this.px(bx + bw - 2, a.headY - 3, 2, 2, '#ffffff');
        } else if (oid === 'cny_tangzhuang') {
          // 🧧 喜庆唐装小袄（大红底 + 金色盘扣 + 金边立领！）
          this.px(a.bodyX, a.bodyY, a.bodyW, Math.max(3, a.bodyH), '#d62828');
          this.px(a.bodyX + 1, a.bodyY, Math.max(2, a.bodyW - 2), 1, '#ffd166');
          this.px(Math.round(a.bodyX + a.bodyW * 0.5) - 1, a.bodyY + 1, 2, 1, '#ffd166');
          if (a.bodyH >= 4) this.px(Math.round(a.bodyX + a.bodyW * 0.5) - 1, a.bodyY + 3, 2, 1, '#ffd166');
        } else if (oid === 'pumpkin_cape') {
          // 🦇 万圣蝙蝠斗篷（暗黑披风 + 亮橙领口！）
          this.px(a.bodyX, a.bodyY, a.bodyW, 1, '#f77f00');
          this.px(a.bodyX, a.bodyY + 1, a.bodyW, Math.max(3, a.bodyH - 1), '#2b2d42');
          this.px(a.bodyX + 1, a.bodyY + 2, 1, 1, '#f77f00');
          this.px(a.bodyX + a.bodyW - 2, a.bodyY + 2, 1, 1, '#f77f00');
        } else if (oid === 'rose_collar') {
          // 🌹 玫瑰花环项圈（绿叶环 + 粉红玫瑰花苞！）
          this.px(a.neckX, a.neckY, a.neckW || 4, 2, '#52b788');
          this.px(a.neckX + 1, a.neckY, 2, 2, '#ff4d6d');
          if ((a.neckW || 4) >= 5) this.px(a.neckX + a.neckW - 3, a.neckY, 2, 2, '#ff8fab');
        }
      };

      // === V0.7.0 精修隐藏款全 10 只猫专属分支（横躺帽/竖墨镜/团睡规则/开衫护食/蹦跳与发抖同步跟随！） ===
      const isSpecial = meta.specialDora || meta.specialPanda || meta.specialTotoro ||
        meta.specialGarfield || meta.specialKitty || meta.specialManeki ||
        meta.specialXiaohei || meta.specialLuna || meta.specialChi;
      const isTomSit = meta.specialTom && (
        st === 'sit' || st === 'wait_queue' || st === 'beg' || st === 'poop' || st === 'cuddle' ||
        st === 'sniff_greet' || st === 'play_perch' || st === 'watch_tv' || st === 'play_piano' ||
        st === 'eat_grass' || st === 'mouse_release' || st === 'groom' || st === 'chew_pause'
      );
      if (isSpecial || isTomSit) {
        const isMoving = st === 'wander' || st === 'zoomies' || st === 'chase' || st === 'chase_mouse' || st === 'play_chase' || st === 'play_run' || st === 'flee';
        const step = Math.floor(t * (isMoving ? 10 : 4)) % 2;
        const isSleeping = st === 'sleep' || st === 'belly_up' || st === 'side_stretch';

        const drawHorizWizardHatLeft = (brimX, cy, brimH = 8) => {
          const hy = Math.round(cy - brimH * 0.5);
          this.px(brimX, hy, 1, brimH, '#5a189a');
          this.px(brimX - 2, Math.round(cy) - 2, 2, 4, '#7b2cbf');
          this.px(brimX - 4, Math.round(cy) - 1, 2, 2, '#5a189a');
          this.px(brimX - 1, Math.round(cy) - 1, 1, 2, '#ffd166');
        };
        const drawVertShadesAt = (x, y, h = 6) => {
          this.px(x, y, 2, h, '#111111');
          this.px(x, y + 1, 1, 1, '#90e0ef');
          this.px(x, y + h - 2, 1, 1, '#90e0ef');
        };
        const drawFrontNeckScarf = (nx, ny, nw, tailH = 2) => {
          this.px(nx, ny, nw, 2, '#e63946');
          this.px(nx + 1, ny, 2, 1, '#ffffff');
          if (nw >= 7) this.px(nx + nw - 3, ny, 2, 1, '#ffffff');
          this.px(nx + nw - 2, ny + 2, 2, tailH, '#e63946');
        };
        const drawFrontBowtie = (cx, ny) => {
          const btx = Math.round(cx) - 3;
          this.px(btx, ny, 2, 2, '#e63946');
          this.px(btx + 2, ny, 2, 2, '#ff8fa3');
          this.px(btx + 4, ny, 2, 2, '#e63946');
        };
        const drawVertNeckScarf = (nx, ny, nh) => {
          this.px(nx, ny, 2, nh, '#e63946');
          this.px(nx, ny + 1, 2, 1, '#ffffff');
          if (nh >= 5) this.px(nx, ny + nh - 2, 2, 1, '#ffffff');
          this.px(nx + 1, ny + nh - 1, 2, 1, '#e63946');
        };
        const drawVertBowtie = (nx, cy) => {
          const ty = Math.round(cy) - 2;
          this.px(nx, ty, 2, 2, '#e63946');
          this.px(nx, ty + 2, 2, 1, '#ff8fa3');
          this.px(nx, ty + 3, 2, 2, '#e63946');
        };
        const drawFrontCapeTie = (nx, ny, nw) => {
          this.px(nx, ny, nw, 1, '#52b788');
          const mid = Math.round(nx + nw * 0.5) - 1;
          this.px(mid, ny + 1, 2, 1, '#40916c');
        };
        const drawSweaterBox = (x, y, w, h, openMiddle = false) => {
          if (openMiddle) {
            this.px(x, y, 2, h, '#e07a5f');
            this.px(x + w - 2, y, 2, h, '#e07a5f');
            this.px(x, y + 1, 2, 1, '#fff3d6');
            this.px(x + w - 2, y + 1, 2, 1, '#fff3d6');
            this.px(x, y + h - 2, w, 2, '#e07a5f');
            this.px(x, y + h - 1, w, 1, '#f4a261');
          } else {
            this.px(x, y, w, h, '#e07a5f');
            this.px(x, y + 1, w, 1, '#fff3d6');
            if (h >= 4) this.px(x, y + 3, w, 1, '#f4a261');
          }
        };
        const drawVertSweaterBox = (x, y, w, h) => {
          this.px(x, y, w, h, '#e07a5f');
          if (w >= 4) this.px(x + 2, y, 1, h, '#fff3d6');
          if (w >= 6) this.px(x + 4, y, 1, h, '#f4a261');
          if (w >= 8) this.px(x + 7, y, 1, h, '#fff3d6');
        };
        const drawCurledSleepOutfit = (bx, ey, br, isTiny) => {
          const topY = isTiny ? (by + 4 + br) : (by + 3 + br);
          const bodyH = isTiny ? (5 - br) : (6 - br);
          if (oid === 'red_scarf') {
            if (isTiny) {
              this.px(bx + 2, by + 8, 5, 1, '#e63946');
              this.px(bx + 3, by + 8, 1, 1, '#ffffff');
              this.px(bx + 5, by + 8, 1, 1, '#ffffff');
            } else {
              this.px(bx + 1, by + 7, 6, 2, '#e63946');
              this.px(bx + 2, by + 7, 1, 1, '#ffffff');
              this.px(bx + 5, by + 7, 1, 1, '#ffffff');
            }
          } else if (oid === 'bowtie') {
            if (isTiny) {
              this.px(bx + 3, by + 8, 2, 1, '#e63946');
              this.px(bx + 5, by + 8, 1, 1, '#ff8fa3');
              this.px(bx + 6, by + 8, 1, 1, '#e63946');
            } else {
              this.px(bx + 2, by + 7, 2, 2, '#e63946');
              this.px(bx + 4, by + 7, 1, 2, '#ff8fa3');
              this.px(bx + 5, by + 7, 2, 2, '#e63946');
            }
          } else if (oid === 'berry_cape') {
            const cw = isTiny ? 3 : 4;
            this.px(bx + 7, topY, cw, Math.max(3, bodyH - 1), '#e63946');
            this.px(bx + 7, topY, 1, Math.max(3, bodyH - 1), '#52b788');
            this.px(bx + 8, topY + 1, 1, 1, '#ffe6a7');
            if (!isTiny) this.px(bx + 9, topY + 3, 1, 1, '#ffe6a7');
          } else if (oid === 'stripe_sweater') {
            const cw = isTiny ? 3 : 4;
            this.px(bx + 7, topY, cw, Math.max(3, bodyH - 1), '#e07a5f');
            this.px(bx + 8, topY, 1, Math.max(3, bodyH - 1), '#fff3d6');
            if (!isTiny) this.px(bx + 10, topY + 1, 1, Math.max(2, bodyH - 2), '#f4a261');
          } else if (oid === 'cool_shades') {
            this.px(bx + 2, ey - 1, 6, 2, '#111111');
            this.px(bx + 3, ey - 1, 1, 1, '#90e0ef');
            this.px(bx + 6, ey - 1, 1, 1, '#90e0ef');
          } else if (oid === 'wizard_hat') {
            drawWizardHatAt(isTiny ? bx + 5.5 : bx + 5, isTiny ? (by + 3 + br) : (by + 1 + br), isTiny ? 7 : 8);
          }
        };

        // 1) 🤖 机器猫 (dora)
        if (meta.specialDora) {
          const onBed = cat.spotId === 'bedLeft' || cat.spotId === 'bedRight';
          if (isSleeping && onBed) {
            const bx = gx, y0 = oy;
            if (oid === 'wizard_hat') drawWizardHatAt(bx + 6, y0 - 8, 10);
            else if (oid === 'cool_shades') drawFrontShadesAt(bx + 6, y0 - 4, 6);
            else if (oid === 'red_scarf') drawFrontNeckScarf(bx + 2, y0 + 1, 8, 2);
            else if (oid === 'bowtie') drawFrontBowtie(bx + 6, y0 + 1);
            else if (oid === 'berry_cape') {
              drawFrontCapeTie(bx + 2, y0 + 1, 8);
              this.px(bx + 1, y0 + 2, 1, 6, '#e63946');
              this.px(bx + 10, y0 + 2, 1, 6, '#e63946');
            } else if (oid === 'stripe_sweater') drawSweaterBox(bx + 2, y0 + 2, 8, 5);
            return;
          }
          if (isSleeping && !onBed) {
            const bx = gx - 2, y0 = oy + 1;
            if (oid === 'wizard_hat') drawHorizWizardHatLeft(bx - 1, y0 + 3, 8);
            else if (oid === 'cool_shades') drawVertShadesAt(bx + 1, y0 + 1, 5);
            else if (oid === 'red_scarf') drawVertNeckScarf(bx + 6, y0 + 1, 6);
            else if (oid === 'bowtie') drawVertBowtie(bx + 6, y0 + 3);
            else if (oid === 'berry_cape') {
              this.px(bx + 7, y0 + 1, 1, 6, '#52b788');
              this.px(bx + 8, y0 + 6, 6, 2, '#e63946');
              this.px(bx + 9, y0 + 7, 1, 1, '#ffe6a7');
              this.px(bx + 12, y0 + 7, 1, 1, '#ffe6a7');
            } else if (oid === 'stripe_sweater') drawVertSweaterBox(bx + 8, y0 + 1, 6, 6);
            return;
          }
          const isEat = st === 'eat' || st === 'drink';
          const isScared = st === 'shiver' || st === 'stress' || st === 'jump_slip' || st === 'jump_fall';
          const sh = isEat ? 0 : (isScared ? (Math.floor(t * 18) % 2 ? 1 : -1) : (st === 'jump_prep' ? (Math.floor(t * 14) % 2) : 0));
          const bx = gx + sh;
          const y0 = isEat ? oy : (by + (st === 'jump_prep' ? 1 : 0));
          if (oid === 'wizard_hat') drawWizardHatAt(bx + 6, y0 - 7, 10);
          else if (oid === 'cool_shades') drawFrontShadesAt(bx + 6, y0 - 4, 6);
          else if (oid === 'red_scarf') drawFrontNeckScarf(bx + 2, y0 + 2, 8, 2);
          else if (oid === 'bowtie') drawFrontBowtie(bx + 6, y0 + 2);
          else if (oid === 'berry_cape') {
            drawFrontCapeTie(bx + 2, y0 + 2, 8);
            if (st === 'stand' || st === 'watch_bird') {
              this.px(bx + 1, y0 + 3, 1, 5, '#e63946');
              this.px(bx + 10, y0 + 3, 1, 5, '#e63946');
            }
          } else if (oid === 'stripe_sweater') drawSweaterBox(bx + 2, y0 + 2, 8, Math.max(4, 6 - (isEat ? 0 : squishY)), isEat);
          return;
        }

        // 2) 🐼 国宝大熊猫 (panda)
        if (meta.specialPanda) {
          if (st === 'panda_roll' || st === 'zoomies' || st === 'catnip_high' || st === 'play_chase' || st === 'play_run') return;
          const bx = gx;
          const br = Math.floor(t * 1.4) % 2;
          if (st === 'sleep') {
            if (oid === 'wizard_hat') drawWizardHatAt(bx + 1.5, by, 8);
            else if (oid === 'cool_shades') {
              this.px(bx - 1, by + 3, 5, 2, '#111111');
              this.px(bx - 1, by + 3, 1, 1, '#90e0ef');
              this.px(bx + 2, by + 3, 1, 1, '#90e0ef');
            } else if (oid === 'red_scarf') {
              this.px(bx - 1, by + 6, 6, 2, '#e63946');
              this.px(bx, by + 6, 1, 1, '#ffffff');
              this.px(bx + 3, by + 6, 1, 1, '#ffffff');
            } else if (oid === 'bowtie') {
              this.px(bx - 1, by + 6, 2, 2, '#e63946');
              this.px(bx + 1, by + 6, 1, 2, '#ff8fa3');
              this.px(bx + 2, by + 6, 2, 2, '#e63946');
            } else if (oid === 'berry_cape') {
              this.px(bx + 3, by + 2 + br, 1, 6 - br, '#52b788');
              this.px(bx + 4, by + 1 + br, 8, 1, '#e63946');
              this.px(bx + 4, by + 2 + br, 9, 6 - br, '#e63946');
              this.px(bx + 6, by + 3 + br, 1, 1, '#ffe6a7');
              this.px(bx + 9, by + 2 + br, 1, 1, '#ffe6a7');
              this.px(bx + 10, by + 5, 1, 1, '#ffe6a7');
              this.px(bx + 7, by + 6, 1, 1, '#ffe6a7');
            } else if (oid === 'stripe_sweater') drawVertSweaterBox(bx + 4, by + 2 + br, 8, 6 - br);
            return;
          }
          if (st === 'belly_up') {
            if (oid === 'wizard_hat') drawHorizWizardHatLeft(bx - 2, by + 4, 7);
            else if (oid === 'cool_shades') {
              this.px(bx + 1, by + 2, 2, 3, '#111111');
              this.px(bx + 1, by + 2, 1, 1, '#90e0ef');
            } else if (oid === 'red_scarf') drawVertNeckScarf(bx + 4, by + 1, 7);
            else if (oid === 'bowtie') drawVertBowtie(bx + 4, by + 4);
            else if (oid === 'berry_cape') {
              this.px(bx + 5, by + 1, 1, 7, '#52b788');
              this.px(bx + 6, by + 6, 10, 2, '#e63946');
              this.px(bx + 8, by + 7, 1, 1, '#ffe6a7');
              this.px(bx + 12, by + 7, 1, 1, '#ffe6a7');
            } else if (oid === 'stripe_sweater') drawVertSweaterBox(bx + 6, by + 1 - br, 9, 6 + br);
            return;
          }
          if (st === 'side_stretch') {
            if (oid === 'wizard_hat') drawWizardHatAt(bx + 2, by - 2, 8);
            else if (oid === 'cool_shades') {
              this.px(bx, by + 1, 5, 2, '#111111');
              this.px(bx, by + 1, 1, 1, '#90e0ef');
              this.px(bx + 3, by + 1, 1, 1, '#90e0ef');
            } else if (oid === 'red_scarf') drawVertNeckScarf(bx + 3, by + 2, 5);
            else if (oid === 'bowtie') {
              this.px(bx, by + 4, 2, 2, '#e63946');
              this.px(bx + 2, by + 4, 1, 2, '#ff8fa3');
              this.px(bx + 3, by + 4, 2, 2, '#e63946');
            } else if (oid === 'berry_cape') {
              this.px(bx + 4, by + 2, 8, 4, '#e63946');
              this.px(bx + 4, by + 2, 1, 5, '#52b788');
              this.px(bx + 6, by + 3, 1, 1, '#ffe6a7');
              this.px(bx + 10, by + 4, 1, 1, '#ffe6a7');
            } else if (oid === 'stripe_sweater') drawVertSweaterBox(bx + 4, by + 2, 7, 5);
            return;
          }
          const isEat = st === 'eat' || st === 'drink';
          if (oid === 'wizard_hat') drawWizardHatAt(bx + 6.5, by - 7, 10);
          else if (oid === 'cool_shades') drawFrontShadesAt(bx + 6.5, by - 4, 8);
          else if (oid === 'red_scarf') drawFrontNeckScarf(bx + 2, by + 2, 9, 2);
          else if (oid === 'bowtie') drawFrontBowtie(bx + 6.5, by + 2);
          else if (oid === 'berry_cape') drawFrontCapeTie(bx + 2, by + 2, 9);
          else if (oid === 'stripe_sweater') drawSweaterBox(bx + 2, by + 2, 9, Math.max(4, 6 - squishY), isEat);
          return;
        }

        // 3) 🍝 经典加菲猫 (garfield_vip)
        if (meta.specialGarfield) {
          const bx = gx, br = Math.floor(t * 1.5) % 2;
          if (isSleeping) {
            if (oid === 'wizard_hat') drawWizardHatAt(bx - 0.5, by, 8);
            else if (oid === 'cool_shades') {
              this.px(bx - 3, by + 2, 5, 2, '#111111');
              this.px(bx - 3, by + 2, 1, 1, '#90e0ef');
              this.px(bx, by + 2, 1, 1, '#90e0ef');
            } else if (oid === 'red_scarf') drawVertNeckScarf(bx + 1, by + 3, 5);
            else if (oid === 'bowtie') {
              this.px(bx - 3, by + 6, 2, 2, '#e63946');
              this.px(bx - 1, by + 6, 1, 2, '#ff8fa3');
              this.px(bx, by + 6, 2, 2, '#e63946');
            } else if (oid === 'berry_cape') {
              this.px(bx + 3, by + 3 - br, 10, 5 + br, '#e63946');
              this.px(bx + 2, by + 3 - br, 1, 5 + br, '#52b788');
              this.px(bx + 5, by + 4 - br, 1, 1, '#ffe6a7');
              this.px(bx + 9, by + 6, 1, 1, '#ffe6a7');
              this.px(bx + 11, by + 4 - br, 1, 1, '#ffe6a7');
            } else if (oid === 'stripe_sweater') drawVertSweaterBox(bx + 3, by + 3 - br, 10, 5 + br);
            return;
          }
          const isEat = st === 'eat' || st === 'drink';
          if (oid === 'wizard_hat') drawWizardHatAt(bx + 6, by - 7, 10);
          else if (oid === 'cool_shades') drawFrontShadesAt(bx + 6, by - 3, 8);
          else if (oid === 'red_scarf') drawFrontNeckScarf(bx + 2, by + 2, 8, 2);
          else if (oid === 'bowtie') drawFrontBowtie(bx + 6, by + 2);
          else if (oid === 'berry_cape') drawFrontCapeTie(bx + 2, by + 2, 8);
          else if (oid === 'stripe_sweater') drawSweaterBox(bx + 1, by + 2, 10, Math.max(4, 6 - squishY), isEat);
          return;
        }

        // 4) 🎀 凯蒂猫 (kitty)
        if (meta.specialKitty) {
          const bx = gx, br = Math.floor(t * 1.5) % 2;
          if (isSleeping) {
            if (oid === 'wizard_hat') drawHorizWizardHatLeft(bx - 3, by + 5, 8);
            else if (oid === 'cool_shades') drawVertShadesAt(bx - 1, by + 2, 6);
            else if (oid === 'red_scarf') drawVertNeckScarf(bx + 3, by + 2, 6);
            else if (oid === 'bowtie') drawVertBowtie(bx + 3, by + 4);
            else if (oid === 'berry_cape') {
              this.px(bx + 4, by + 2, 1, 6, '#52b788');
              this.px(bx + 5, by + 7, 8, 2, '#e63946');
              this.px(bx + 7, by + 8, 1, 1, '#ffe6a7');
              this.px(bx + 10, by + 8, 1, 1, '#ffe6a7');
            } else if (oid === 'stripe_sweater') drawVertSweaterBox(bx + 4, by + 2 - br, 8, 6 + br);
            return;
          }
          const isEat = st === 'eat' || st === 'drink';
          if (oid === 'wizard_hat') drawWizardHatAt(bx + 6, by - 7, 10);
          else if (oid === 'cool_shades') drawFrontShadesAt(bx + 6, by - 2, 8);
          else if (oid === 'red_scarf') drawFrontNeckScarf(bx + 2, by + 2, 8, 2);
          else if (oid === 'bowtie') drawFrontBowtie(bx + 6, by + 2);
          else if (oid === 'berry_cape') drawFrontCapeTie(bx + 2, by + 2, 8);
          else if (oid === 'stripe_sweater') drawSweaterBox(bx + 2, by + 2, 8, Math.max(4, 6 - squishY), isEat);
          return;
        }

        // 5) 🌑 罗小黑 (xiaohei)
        if (meta.specialXiaohei) {
          const bx = gx, br = Math.floor(t * 1.5) % 2;
          if (isSleeping) { drawCurledSleepOutfit(bx, by + 5, br, false); return; }
          const hop = isMoving ? (step ? -1 : 0) : 0;
          const isEat = st === 'eat' || st === 'drink';
          if (oid === 'wizard_hat') drawWizardHatAt(bx + 6, by - 6 + hop, 8);
          else if (oid === 'cool_shades') drawFrontShadesAt(bx + 6, by - 2 + hop, 6);
          else if (oid === 'red_scarf') drawFrontNeckScarf(bx + 3, by + 3 + hop, 6, 2);
          else if (oid === 'bowtie') drawFrontBowtie(bx + 6, by + 3 + hop);
          else if (oid === 'berry_cape') drawFrontCapeTie(bx + 3, by + 3 + hop, 6);
          else if (oid === 'stripe_sweater') drawSweaterBox(bx + 3, by + 3 + hop, 6, Math.max(4, 5 - squishY), isEat);
          return;
        }

        // 6) 🌸 招财猫 (maneki)
        if (meta.specialManeki) {
          const bx = gx, br = Math.floor(t * 1.5) % 2;
          if (isSleeping) { drawCurledSleepOutfit(bx, by + 6, br, false); return; }
          if (oid === 'wizard_hat') drawWizardHatAt(bx + 6, by - 7, 9);
          else if (oid === 'cool_shades') drawFrontShadesAt(bx + 6, by - 2, 6);
          else if (oid === 'red_scarf') drawFrontNeckScarf(bx + 2, by + 2, 8, 2);
          else if (oid === 'bowtie') drawFrontBowtie(bx + 6, by + 2);
          else if (oid === 'berry_cape') drawFrontCapeTie(bx + 2, by + 2, 8);
          else if (oid === 'stripe_sweater') drawSweaterBox(bx + 1, by + 2, 10, Math.max(4, 6 - squishY), st === 'eat' || st === 'drink');
          return;
        }

        // 7) 🌙 露娜 (luna)
        if (meta.specialLuna) {
          const bx = gx, br = Math.floor(t * 1.5) % 2;
          if (isSleeping) { drawCurledSleepOutfit(bx, by + 6, br, false); return; }
          if (oid === 'wizard_hat') drawWizardHatAt(bx + 6, by - 6, 8);
          else if (oid === 'cool_shades') drawFrontShadesAt(bx + 6, by - 1, 6);
          else if (oid === 'red_scarf') drawFrontNeckScarf(bx + 3, by + 2, 6, 2);
          else if (oid === 'bowtie') drawFrontBowtie(bx + 6, by + 2);
          else if (oid === 'berry_cape') drawFrontCapeTie(bx + 3, by + 2, 6);
          else if (oid === 'stripe_sweater') drawSweaterBox(bx + 3, by + 2, 6, Math.max(4, 6 - squishY), st === 'eat' || st === 'drink');
          return;
        }

        // 8) 🍼 小起 (chi)
        if (meta.specialChi) {
          const bx = gx, br = Math.floor(t * 1.5) % 2;
          if (isSleeping) { drawCurledSleepOutfit(bx, by + 7, br, true); return; }
          const hop = isMoving ? (step ? -2 : 0) : 0;
          const isEat = st === 'eat' || st === 'drink';
          if (oid === 'wizard_hat') drawWizardHatAt(bx + 6, by - 4 + hop, 8);
          else if (oid === 'cool_shades') drawFrontShadesAt(bx + 6, by + hop, 6);
          else if (oid === 'red_scarf') drawFrontNeckScarf(bx + 3, by + 4 + hop, 6, 1);
          else if (oid === 'bowtie') drawFrontBowtie(bx + 6, by + 4 + hop);
          else if (oid === 'berry_cape') drawFrontCapeTie(bx + 3, by + 4 + hop, 6);
          else if (oid === 'stripe_sweater') drawSweaterBox(bx + 3, by + 4 + hop, 6, Math.max(3, 4 - squishY), isEat);
          return;
        }

        // 9) 🍃 龙猫 (totoro)
        if (meta.specialTotoro) {
          const bx = gx, br = Math.floor(t * 1.5) % 2;
          if (isSleeping) {
            if (oid === 'wizard_hat') drawHorizWizardHatLeft(bx - 3, by + 4, 7);
            else if (oid === 'cool_shades') {
              this.px(bx, by + 1, 2, 3, '#111111');
              this.px(bx, by + 1, 1, 1, '#90e0ef');
            } else if (oid === 'red_scarf') drawVertNeckScarf(bx + 3, by + 1, 7);
            else if (oid === 'bowtie') drawVertBowtie(bx + 3, by + 4);
            else if (oid === 'berry_cape') {
              this.px(bx + 4, by + 1, 1, 7, '#52b788');
              this.px(bx + 5, by + 6, 10, 2, '#e63946');
              this.px(bx + 7, by + 7, 1, 1, '#ffe6a7');
              this.px(bx + 11, by + 7, 1, 1, '#ffe6a7');
            } else if (oid === 'stripe_sweater') {
              this.px(bx + 5, by - 2 - br, 9, 1, '#e07a5f');
              this.px(bx + 4, by - 1 - br, 11, 9 + br, '#e07a5f');
              this.px(bx + 6, by - 2 - br, 1, 10 + br, '#fff3d6');
              this.px(bx + 9, by - 2 - br, 1, 10 + br, '#f4a261');
              this.px(bx + 12, by - 2 - br, 1, 10 + br, '#fff3d6');
            }
            return;
          }
          const isEat = st === 'eat' || st === 'drink';
          if (oid === 'wizard_hat') drawWizardHatAt(bx + 6, by - 5, 10);
          else if (oid === 'cool_shades') drawFrontShadesAt(bx + 6, by - 2, 8);
          else if (oid === 'red_scarf') drawFrontNeckScarf(bx + 1, by + 1, 10, 2);
          else if (oid === 'bowtie') drawFrontBowtie(bx + 6, by + 1);
          else if (oid === 'berry_cape') drawFrontCapeTie(bx + 1, by + 1, 10);
          else if (oid === 'stripe_sweater') drawSweaterBox(bx + 1, by + 1, 10, Math.max(4, 7 - squishY), isEat);
          return;
        }

        // 10) 🎩 汤姆猫 (tom) 高挑坐姿精准对齐真眼/真耳/真脖
        if (isTomSit) {
          if (oid === 'wizard_hat') drawWizardHatAt(gx + 6, by - 4, 9);
          else if (oid === 'cool_shades') drawFrontShadesAt(gx + 6, by - 1, 6);
          else if (oid === 'red_scarf') drawFrontNeckScarf(gx + 2, by + 2, 8, 2);
          else if (oid === 'bowtie') drawFrontBowtie(gx + 6, by + 2);
          else if (oid === 'berry_cape') drawFrontCapeTie(gx + 2, by + 2, 8);
          else if (oid === 'stripe_sweater') drawSweaterBox(gx + 2, by + 2, 8, Math.max(4, 6 - squishY));
          return;
        }
      }

      // === 1. 坐姿 (正面面对镜头：草莓披风仅露脖前绿条系绳 + 小系结，红披风垂在身后！) ===
      if (
        st === 'sit' || st === 'ride_vac' || st === 'wait_queue' || st === 'beg' || st === 'poop' || st === 'cuddle' ||
        st === 'sniff_greet' || st === 'play_perch' || st === 'watch_tv' || st === 'play_piano' ||
        st === 'eat_grass' || st === 'mouse_release' || st === 'groom' || st === 'chew_pause'
      ) {
        if (oid === 'berry_cape') {
          this.px(gx + 2, by + 3, 8, 1, '#52b788');
          this.px(gx + 5, by + 4, 2, 1, '#40916c');
          return;
        }
        drawDefaultFromAnchor();
        return;
      }

      // === 2. 吃饭 / 喝水 (侧身参考走路披风样式，正面吃露绿系绳，背对吃显完整红披风) ===
      if (st === 'eat' || st === 'drink') {
        const f = cat.stationFacing || (flip ? 'left' : 'right');
        if (oid === 'berry_cape') {
          if (f === 'down') {
            this.px(gx + 2, oy + 2, 8, 1, '#52b788');
            this.px(gx + 5, oy + 3, 2, 1, '#40916c');
          } else if (f === 'up') {
            this.px(gx + 2, oy + 2, 8, 1, '#52b788');
            this.px(gx + 2, oy + 3, 8, 5, '#e63946');
            this.px(gx + 3, oy + 4, 1, 1, '#ffe6a7');
            this.px(gx + 6, oy + 6, 1, 1, '#ffe6a7');
            this.px(gx + 8, oy + 4, 1, 1, '#ffe6a7');
          } else {
            const isLeft = f === 'left';
            const bx = isLeft ? gx + 3 : gx;
            this.px(isLeft ? bx : bx + 6, oy + 2, 2, 4, '#52b788');
            this.px(isLeft ? bx + 1 : bx, oy + 2, 7, 4, '#e63946');
            this.px(isLeft ? bx + 3 : bx + 1, oy + 3, 1, 1, '#ffe6a7');
            this.px(isLeft ? bx + 6 : bx + 4, oy + 4, 1, 1, '#ffe6a7');
          }
          return;
        }
        drawDefaultFromAnchor();
        return;
      }

      // === 3. 侧卧睡 (sleep) ===
      if (st === 'sleep') {
        if (oid === 'red_scarf') {
          this.px(gx + 1, oy + 7, 6, 2, '#e63946');
          this.px(gx + 2, oy + 7, 1, 1, '#ffffff');
          this.px(gx + 5, oy + 7, 1, 1, '#ffffff');
        } else if (oid === 'bowtie') {
          this.px(gx + 2, oy + 8, 2, 2, '#e63946');
          this.px(gx + 4, oy + 8, 1, 2, '#ff8fa3');
          this.px(gx + 5, oy + 8, 2, 2, '#e63946');
        } else if (oid === 'berry_cape') {
          this.px(gx + 6, by + 2, 4, 1, '#e63946');
          this.px(gx + 6, by + 3, 5, 4, '#e63946');
          this.px(gx + 7, by + 7, 3, 2, '#e63946');
          this.px(gx + 6, by + 3, 1, 5, '#52b788');
          this.px(gx + 8, by + 4, 1, 1, '#ffe6a7');
          this.px(gx + 9, by + 6, 1, 1, '#ffe6a7');
          this.px(gx + 7, by + 7, 1, 1, '#ffe6a7');
        } else if (oid === 'stripe_sweater') {
          this.px(gx + 7, by + 3, 4, 4, '#e07a5f');
          this.px(gx + 7, by + 7, 3, 2, '#e07a5f');
          this.px(gx + 8, by + 3, 1, 6, '#fff3d6');
          this.px(gx + 10, by + 4, 1, 3, '#f4a261');
        } else if (oid === 'cool_shades') {
          this.px(gx + 2, oy + 5, 5, 2, '#111111');
          this.px(gx + 2, oy + 5, 1, 1, '#90e0ef');
          this.px(gx + 5, oy + 5, 1, 1, '#90e0ef');
        } else if (oid === 'wizard_hat') {
          drawWizardHatAt(gx + 3.5, by + 1, 8);
        }
        return;
      }

      // === 4. 露肚皮 (belly_up) ===
      if (st === 'belly_up') {
        const br = Math.floor(t * 1.5) % 2;
        if (oid === 'red_scarf') {
          this.px(gx + 3, oy + 3, 2, 6, '#e63946');
          this.px(gx + 3, oy + 4, 2, 1, '#ffffff');
          this.px(gx + 3, oy + 6, 2, 1, '#ffffff');
          this.px(gx + 4, oy + 8, 2, 1, '#e63946');
        } else if (oid === 'bowtie') {
          this.px(gx + 3, oy + 2, 2, 2, '#e63946');
          this.px(gx + 3, oy + 4, 2, 1, '#ff8fa3');
          this.px(gx + 3, oy + 5, 2, 2, '#e63946');
        } else if (oid === 'berry_cape') {
          this.px(gx + 4, oy + 3, 1, 6, '#52b788');
          this.px(gx + 5, oy + 6, 9, 3, '#e63946');
          this.px(gx + 6, oy + 7, 1, 1, '#ffe6a7');
          this.px(gx + 9, oy + 7, 1, 1, '#ffe6a7');
          this.px(gx + 12, oy + 7, 1, 1, '#ffe6a7');
        } else if (oid === 'stripe_sweater') {
          this.px(gx + 5, oy + 3 - br, 8, 6 + br, '#e07a5f');
          this.px(gx + 7, oy + 3 - br, 1, 6 + br, '#fff3d6');
          this.px(gx + 10, oy + 3 - br, 1, 6 + br, '#f4a261');
          this.px(gx + 5, oy + 3 - br, 1, 5 + br, '#fff3d6');
        } else if (oid === 'cool_shades') {
          this.px(gx + 1, oy + 3, 2, 3, '#111111');
          this.px(gx + 1, oy + 3, 1, 1, '#90e0ef');
        } else if (oid === 'wizard_hat') {
          this.px(gx - 2, oy + 2, 1, 8, '#5a189a');
          this.px(gx - 4, oy + 4, 2, 4, '#7b2cbf');
          this.px(gx - 6, oy + 5, 2, 2, '#5a189a');
          this.px(gx - 3, oy + 5, 1, 2, '#ffd166');
        }
        return;
      }

      // === 5. 侧躺伸懒腰 (side_stretch) ===
      if (st === 'side_stretch') {
        const ang = cat.stretchAngle || 0;
        const headLeft = (ang === 0 || ang === 2);
        const slope = (ang === 2 || ang === 3) ? 1 : 0;
        const syHead = slope ? -1 : 0;
        const syRear = slope ? 1 : 0;
        const hx = headLeft ? (gx - 1) : (gx + 8);
        const hy = oy + 1 + syHead;
        if (oid === 'red_scarf') {
          const sx = headLeft ? gx + 4 : gx + 7;
          this.px(sx, oy + 2 + syHead, 2, 5, '#e63946');
          this.px(sx, oy + 3 + syHead, 2, 1, '#ffffff');
          this.px(sx, oy + 5 + syHead, 2, 1, '#ffffff');
          this.px(headLeft ? sx + 2 : sx - 2, oy + 5 + syHead, 2, 1, '#e63946');
        } else if (oid === 'bowtie') {
          const bx = headLeft ? gx + 2 : gx + 8;
          this.px(bx, oy + 5 + syHead, 3, 2, '#e63946');
          this.px(bx + 1, oy + 5 + syHead, 1, 2, '#ff8fa3');
        } else if (oid === 'berry_cape') {
          if (headLeft) {
            this.px(gx + 4, oy + 3 + syHead, 2, 4, '#52b788');
            this.px(gx + 5, oy + 3, 5, 4, '#e63946');
            this.px(gx + 9, oy + 3 + syRear, 4, 4, '#e63946');
            this.px(gx + 6, oy + 4, 1, 1, '#ffe6a7');
            this.px(gx + 8, oy + 5, 1, 1, '#ffe6a7');
            this.px(gx + 11, oy + 4 + syRear, 1, 1, '#ffe6a7');
          } else {
            this.px(gx + 7, oy + 3 + syHead, 2, 4, '#52b788');
            this.px(gx + 3, oy + 3, 5, 4, '#e63946');
            this.px(gx,     oy + 3 + syRear, 4, 4, '#e63946');
            this.px(gx + 6, oy + 4, 1, 1, '#ffe6a7');
            this.px(gx + 4, oy + 5, 1, 1, '#ffe6a7');
            this.px(gx + 1, oy + 4 + syRear, 1, 1, '#ffe6a7');
          }
        } else if (oid === 'stripe_sweater') {
          const sx = headLeft ? gx + 5 : gx + 2;
          this.px(sx, oy + 3, 6, 4, '#e07a5f');
          this.px(sx + 1, oy + 3, 1, 4, '#fff3d6');
          this.px(sx + 4, oy + 3, 1, 4, '#f4a261');
          if (slope) this.px(headLeft ? sx + 4 : sx, oy + 3 + syRear, 2, 4, '#e07a5f');
        } else if (oid === 'cool_shades') {
          drawSideShadesAt(hx, 6, hy + 2, headLeft);
        } else if (oid === 'wizard_hat') {
          drawWizardHatAt(hx + 3, hy - 1, 8);
        }
        return;
      }

      // === 6. 踹手 (loaf / shiver / warm_heater / knead / bury) ===
      if (st === 'loaf' || st === 'shiver' || st === 'warm_heater' || st === 'knead' || st === 'bury' || st === 'window_breeze') {
        const sh = st === 'shiver' ? (Math.floor(t * 18) % 2) : 0;
        const dig = st === 'bury' ? (Math.floor(t * 10) % 2) : 0;
        const lx = gx + sh;
        if (oid === 'red_scarf') {
          this.px(lx + 1, by + 4, 7, 2, '#e63946');
          this.px(lx + 2, by + 4, 2, 1, '#ffffff');
          this.px(lx + 5, by + 4, 2, 1, '#ffffff');
          this.px(lx + 6, by + 6, 2, 2, '#e63946');
        } else if (oid === 'bowtie') {
          this.px(lx + 2, by + 4, 2, 2, '#e63946');
          this.px(lx + 4, by + 4, 1, 2, '#ff8fa3');
          this.px(lx + 5, by + 4, 2, 2, '#e63946');
        } else if (oid === 'berry_cape') {
          this.px(lx + 1, by + 4, 6, 1, '#52b788');
          this.px(lx + 7, by + 2, 3, 1, '#e63946');
          this.px(lx + 8, by + 3, 3, 1, '#e63946');
          this.px(lx + 7, by + 3, 1, 2, '#52b788');
          this.px(lx + 6, by + 4, 5, 4, '#e63946');
          this.px(lx + 5, by + 5, 1, 3, '#e63946');
          this.px(lx + 8, by + 3, 1, 1, '#ffe6a7');
          this.px(lx + 7, by + 5, 1, 1, '#ffe6a7');
          this.px(lx + 9, by + 6, 1, 1, '#ffe6a7');
        } else if (oid === 'stripe_sweater') {
          this.px(lx + 2, by + 4, 9, 4, '#e07a5f');
          this.px(lx + 2, by + 5, 9, 1, '#fff3d6');
          this.px(lx + 2, by + 7, 9, 1, '#f4a261');
        } else if (oid === 'cool_shades') {
          drawFrontShadesAt(lx + 4.5, by + 1 + dig, 6);
        } else if (oid === 'wizard_hat') {
          drawWizardHatAt(lx + 4.5, by - 2 + dig, 9);
        }
        return;
      }

      // === 7. 站立 (stand / watch_bird / scratch_furn) ===
      if (st === 'stand' || st === 'watch_bird' || st === 'scratch_furn' || st === 'window_danger') {
        const look = (st === 'stand' || st === 'watch_bird') ? (Math.sin(t * 2.2) > 0 ? 0 : (flip ? -1 : 1)) : 0;
        const hx = gx + 3 + look;
        if (oid === 'cool_shades') {
          drawSideShadesAt(hx, 6, oy - 3, flip);
        } else if (oid === 'wizard_hat') {
          drawWizardHatAt(hx + 3, oy - 6, 8);
        } else if (oid === 'red_scarf') {
          this.px(gx + 3, oy, 6, 2, '#e63946');
          this.px(gx + 4, oy, 1, 1, '#ffffff');
          this.px(gx + 7, oy, 1, 1, '#ffffff');
          this.px(gx + 7, oy + 2, 2, 2, '#e63946');
        } else if (oid === 'bowtie') {
          this.px(gx + 3, oy + 1, 2, 2, '#e63946');
          this.px(gx + 5, oy + 1, 2, 2, '#ff8fa3');
          this.px(gx + 7, oy + 1, 2, 2, '#e63946');
        } else if (oid === 'berry_cape') {
          this.px(gx + 3, oy, 6, 1, '#52b788');
          this.px(gx + 5, oy + 1, 2, 1, '#40916c');
          if (!flip) {
            this.px(gx + 1, oy, 2, 2, '#52b788');
            this.px(gx,     oy + 1, 3, 5, '#e63946');
            this.px(gx - 1, oy + 4, 2, 3, '#e63946');
            this.px(gx + 1, oy + 3, 1, 1, '#ffe6a7');
            this.px(gx,     oy + 5, 1, 1, '#ffe6a7');
          } else {
            this.px(gx + 9, oy, 2, 2, '#52b788');
            this.px(gx + 9, oy + 1, 3, 5, '#e63946');
            this.px(gx + 11, oy + 4, 2, 3, '#e63946');
            this.px(gx + 10, oy + 3, 1, 1, '#ffe6a7');
            this.px(gx + 11, oy + 5, 1, 1, '#ffe6a7');
          }
        } else if (oid === 'stripe_sweater') {
          this.px(gx + 3, oy + 1, 6, 6, '#e07a5f');
          this.px(gx + 3, oy + 2, 6, 1, '#fff3d6');
          this.px(gx + 3, oy + 4, 6, 1, '#f4a261');
        }
        return;
      }

      // === 8. 挠头 (scratch_ear)：围巾与披风下移 1px 贴合脖颈(oy+5)，不压歪着的下巴！ ===
      if (st === 'scratch_ear') {
        const kick = Math.floor(t * 14) % 2;
        const hx = flip ? gx + 1 : gx + 5;
        if (oid === 'red_scarf') {
          const sx = flip ? gx + 2 : gx + 6;
          this.px(sx, oy + 5, 4, 2, '#e63946');
          this.px(sx + 1, oy + 5, 1, 1, '#ffffff');
          this.px(sx + 3, oy + 5, 1, 1, '#ffffff');
          this.px(flip ? gx + 1 : gx + 9, oy + 6, 2, 2, '#e63946');
        } else if (oid === 'bowtie') {
          const bx = flip ? gx + 2 : gx + 7;
          this.px(bx, oy + 5, 3, 2, '#e63946');
          this.px(bx + 1, oy + 5, 1, 2, '#ff8fa3');
        } else if (oid === 'berry_cape') {
          if (!flip) {
            this.px(gx + 5, oy + 5, 5, 1, '#52b788');
            this.px(gx + 1, oy + 5, 5, 3, '#e63946');
            this.px(gx + 5, oy + 6, 5, 2, '#e63946');
            this.px(gx + 3, oy + 6, 1, 1, '#ffe6a7');
            this.px(gx + 7, oy + 7, 1, 1, '#ffe6a7');
            this.px(gx + 2, oy + 7, 1, 1, '#ffe6a7');
            this.px(gx + 2, oy + 4 - kick, 2, 3, cat.palette.body);
            this.px(gx + 4, oy + 2 - kick, 2, 2, cat.palette.belly);
          } else {
            this.px(gx + 2, oy + 5, 5, 1, '#52b788');
            this.px(gx + 6, oy + 5, 5, 3, '#e63946');
            this.px(gx + 2, oy + 6, 5, 2, '#e63946');
            this.px(gx + 8, oy + 6, 1, 1, '#ffe6a7');
            this.px(gx + 4, oy + 7, 1, 1, '#ffe6a7');
            this.px(gx + 9, oy + 7, 1, 1, '#ffe6a7');
            this.px(gx + 8, oy + 4 - kick, 2, 3, cat.palette.body);
            this.px(gx + 6, oy + 2 - kick, 2, 2, cat.palette.belly);
          }
        } else if (oid === 'stripe_sweater') {
          if (!flip) {
            this.px(gx + 6, oy + 5, 4, 3, '#e07a5f');
            this.px(gx + 4, oy + 5, 2, 3, '#e07a5f');
            this.px(gx + 4, oy + 6, 6, 1, '#fff3d6');
            this.px(gx + 5, oy + 7, 5, 1, '#f4a261');
          } else {
            this.px(gx + 2, oy + 5, 4, 3, '#e07a5f');
            this.px(gx + 6, oy + 5, 2, 3, '#e07a5f');
            this.px(gx + 2, oy + 6, 6, 1, '#fff3d6');
            this.px(gx + 2, oy + 7, 5, 1, '#f4a261');
          }
        } else if (oid === 'cool_shades') {
          drawSideShadesAt(hx, 6, oy + 2, flip);
        } else if (oid === 'wizard_hat') {
          drawWizardHatAt(hx + 3, oy, 8);
        }
        return;
      }

      // === 9. 抬屁股伸腰 (stretch) ===
      if (st === 'stretch') {
        const s = Math.sin(t * 2.5) > 0 ? 1 : 0;
        if (oid === 'red_scarf') {
          this.px(gx + 4, oy + 4, 2, 3, '#e63946');
          this.px(gx + 3, oy + 5, 3, 2, '#e63946');
          this.px(gx + 4, oy + 5, 1, 1, '#ffffff');
          this.px(gx + 5, oy + 6, 2, 1, '#e63946');
        } else if (oid === 'bowtie') {
          this.px(gx + 2, oy + 6, 3, 2, '#e63946');
          this.px(gx + 3, oy + 6, 1, 2, '#ff8fa3');
        } else if (oid === 'berry_cape') {
          this.px(gx + 3, oy + 4, 2, 3, '#52b788');
          this.px(gx + 4, oy + 4, 4, 4, '#e63946');
          this.px(gx + 7, oy + 1 - s, 5, 6, '#e63946');
          this.px(gx + 5, oy + 5, 1, 1, '#ffe6a7');
          this.px(gx + 8, oy + 3 - s, 1, 1, '#ffe6a7');
          this.px(gx + 10, oy + 5 - s, 1, 1, '#ffe6a7');
        } else if (oid === 'stripe_sweater') {
          this.px(gx + 4, oy + 4, 4, 3, '#e07a5f');
          this.px(gx + 7, oy + 2 - s, 4, 4, '#e07a5f');
          this.px(gx + 5, oy + 5, 2, 1, '#fff3d6');
          this.px(gx + 7, oy + 3 - s, 4, 1, '#fff3d6');
          this.px(gx + 7, oy + 5 - s, 4, 1, '#f4a261');
        } else if (oid === 'cool_shades') {
          drawSideShadesAt(gx + 1, 5, oy + 3, true);
        } else if (oid === 'wizard_hat') {
          drawWizardHatAt(gx + 3.5, oy + 1, 7);
        }
        return;
      }

      // === 10. 哈气 (hiss) ===
      if (st === 'hiss') {
        const tr = Math.floor(t * 20) % 2;
        const bx = gx + tr;
        const hx = flip ? bx - 2 : bx + 7;
        const hy = oy + 1;
        if (oid === 'red_scarf') {
          const sx = flip ? bx + 3 : bx + 6;
          this.px(sx, oy + 4, 3, 2, '#e63946');
          this.px(sx + 1, oy + 4, 1, 1, '#ffffff');
          this.px(flip ? sx + 2 : sx - 1, oy + 5, 2, 2, '#e63946');
        } else if (oid === 'bowtie') {
          const btx = flip ? bx + 3 : bx + 6;
          this.px(btx, oy + 5, 3, 2, '#e63946');
          this.px(btx + 1, oy + 5, 1, 2, '#ff8fa3');
        } else if (oid === 'berry_cape') {
          this.px(bx + 3, oy - 1, 5, 2, '#e63946');
          if (!flip) {
            this.px(bx + 1, oy + 1, 6, 5, '#e63946');
            this.px(bx + 6, oy + 1, 1, 5, '#52b788');
            this.px(bx + 4, oy, 1, 1, '#ffe6a7');
            this.px(bx + 2, oy + 3, 1, 1, '#ffe6a7');
            this.px(bx + 5, oy + 4, 1, 1, '#ffe6a7');
          } else {
            this.px(bx + 5, oy + 1, 5, 5, '#e63946');
            this.px(bx + 5, oy + 1, 1, 5, '#52b788');
            this.px(bx + 5, oy, 1, 1, '#ffe6a7');
            this.px(bx + 8, oy + 3, 1, 1, '#ffe6a7');
            this.px(bx + 6, oy + 4, 1, 1, '#ffe6a7');
          }
        } else if (oid === 'stripe_sweater') {
          this.px(bx + 3, oy, 5, 1, '#e07a5f');
          this.px(flip ? bx + 5 : bx + 1, oy + 1, flip ? 5 : 6, 5, '#e07a5f');
          this.px(flip ? bx + 5 : bx + 1, oy + 2, flip ? 5 : 6, 1, '#fff3d6');
          this.px(flip ? bx + 5 : bx + 1, oy + 4, flip ? 5 : 6, 1, '#f4a261');
        } else if (oid === 'cool_shades') {
          this.px(hx + 1, hy + 1, 5, 2, '#111111');
          this.px(hx + 1, hy + 1, 1, 1, '#90e0ef');
          this.px(hx + 4, hy + 1, 1, 1, '#90e0ef');
        } else if (oid === 'wizard_hat') {
          drawWizardHatAt(hx + 3.5, hy - 1, 9);
        }
        return;
      }

      // === 11. 蓄力起跳 (jump_prep) ===
      if (st === 'jump_prep') {
        const wiggle = Math.floor(t * 14) % 2;
        const bx = gx + 1;
        const hx = flip ? bx - 2 : bx + 6;
        if (oid === 'red_scarf') {
          const sx = flip ? bx + 2 : bx + 5;
          this.px(sx, oy + 3, 3, 2, '#e63946');
          this.px(sx + 1, oy + 3, 1, 1, '#ffffff');
          this.px(flip ? sx + 2 : sx - 1, oy + 4, 2, 2, '#e63946');
        } else if (oid === 'bowtie') {
          const btx = flip ? bx + 1 : bx + 6;
          this.px(btx, oy + 5, 3, 2, '#e63946');
          this.px(btx + 1, oy + 5, 1, 2, '#ff8fa3');
        } else if (oid === 'berry_cape') {
          if (!flip) {
            this.px(bx + 5, oy + 3, 2, 2, '#52b788');
            this.px(bx + 4, oy + 4, 4, 3, '#e63946');
            this.px(bx, oy + 2 + wiggle, 5, 5, '#e63946');
            this.px(bx + 2, oy + 3 + wiggle, 1, 1, '#ffe6a7');
            this.px(bx + 5, oy + 5, 1, 1, '#ffe6a7');
          } else {
            this.px(bx + 3, oy + 3, 2, 2, '#52b788');
            this.px(bx + 2, oy + 4, 4, 3, '#e63946');
            this.px(bx + 5, oy + 2 + wiggle, 5, 5, '#e63946');
            this.px(bx + 7, oy + 3 + wiggle, 1, 1, '#ffe6a7');
            this.px(bx + 4, oy + 5, 1, 1, '#ffe6a7');
          }
        } else if (oid === 'stripe_sweater') {
          if (!flip) {
            this.px(bx + 4, oy + 4, 4, 3, '#e07a5f');
            this.px(bx + 1, oy + 2 + wiggle, 4, 4, '#e07a5f');
            this.px(bx + 1, oy + 3 + wiggle, 4, 1, '#fff3d6');
            this.px(bx + 4, oy + 5, 4, 1, '#fff3d6');
            this.px(bx + 1, oy + 5 + wiggle, 3, 1, '#f4a261');
          } else {
            this.px(bx + 2, oy + 4, 4, 3, '#e07a5f');
            this.px(bx + 5, oy + 2 + wiggle, 4, 4, '#e07a5f');
            this.px(bx + 5, oy + 3 + wiggle, 4, 1, '#fff3d6');
            this.px(bx + 2, oy + 5, 4, 1, '#fff3d6');
            this.px(bx + 6, oy + 5 + wiggle, 3, 1, '#f4a261');
          }
        } else if (oid === 'cool_shades') {
          drawSideShadesAt(hx, 6, oy, flip);
        } else if (oid === 'wizard_hat') {
          drawWizardHatAt(hx + 3, oy - 2, 8);
        }
        return;
      }

      // === 12. 走路 / 跑酷 / 飞跃 / 追逐默认侧身姿势 ===
      const isOther = (st === 'stress' || st === 'sick' || st === 'standoff' || st === 'crab_walk' || st === 'catnip_high' || st === 'grapple');
      if (!isOther) {
        const hx = flip ? gx - 1 : gx + 7;
        if (oid === 'red_scarf') {
          if (!flip) {
            this.px(gx + 7, by + 3, 2, 3, '#e63946');
            this.px(gx + 8, by + 4, 3, 2, '#e63946');
            this.px(gx + 8, by + 4, 1, 1, '#ffffff');
            this.px(gx + 10, by + 4, 1, 1, '#ffffff');
            this.px(gx + 5, by + 4, 2, 1, '#e63946');
            this.px(gx + 4, by + 5, 2, 1, '#e63946');
          } else {
            this.px(gx + 3, by + 3, 2, 3, '#e63946');
            this.px(gx + 1, by + 4, 3, 2, '#e63946');
            this.px(gx + 3, by + 4, 1, 1, '#ffffff');
            this.px(gx + 1, by + 4, 1, 1, '#ffffff');
            this.px(gx + 5, by + 4, 2, 1, '#e63946');
            this.px(gx + 6, by + 5, 2, 1, '#e63946');
          }
        } else if (oid === 'bowtie') {
          const btx = flip ? gx : gx + 9;
          this.px(btx, by + 5, 3, 2, '#e63946');
          this.px(btx + 1, by + 5, 1, 2, '#ff8fa3');
        } else if (oid === 'berry_cape') {
          const cx0 = flip ? gx + 4 : gx + 1;
          this.px(flip ? gx + 4 : gx + 6, by + 2, 2, 4, '#52b788');
          this.px(cx0, by + 2, 6, 4 - squishY, '#e63946');
          this.px(cx0 + 1, by + 3, 1, 1, '#ffe6a7');
          this.px(cx0 + 4, by + 4, 1, 1, '#ffe6a7');
        } else if (oid === 'stripe_sweater') {
          const sx0 = flip ? gx + 4 : gx + 2;
          this.px(sx0, by + 2, 6, 5 - squishY, '#e07a5f');
          this.px(sx0, by + 3, 6, 1, '#fff3d6');
          this.px(sx0, by + 5, 6, 1, '#f4a261');
        } else if (oid === 'cool_shades') {
          drawSideShadesAt(hx, 6, by + 1, flip);
        } else if (oid === 'wizard_hat') {
          drawWizardHatAt(hx + 3, by - 1, 8);
        }
        return;
      }

      drawDefaultFromAnchor();
    }

    drawFightCloud(fight, t) {
      const fx = Math.round(fight.x);
      const fy = Math.round(fight.y);
      const jitterX = Math.round(Math.sin(t * 36) * 2);
      const jitterY = Math.round(Math.cos(t * 28) * 1.5);

      // 旋转像素烟雾团
      this.px(fx - 7 + jitterX, fy - 6 + jitterY, 22, 14, '#f8f9fa');
      this.px(fx - 4 - jitterX, fy - 9 - jitterY, 16, 18, '#e9ecef');
      this.px(fx - 9, fy - 2, 26, 8, '#fffdf7');

      // 偶尔探出的两只猫颜色块与爪影
      const flip = Math.floor(t * 10) % 2 === 0;
      this.px(fx + (flip ? -6 : 8), fy - 4, 5, 4, fight.catA.palette.body);
      this.px(fx + (flip ? 7 : -5), fy + 2, 5, 4, fight.catB.palette.body);

      // 红色怒气符号（高清中文“点我劝架!”改由高分辨率 HTML 悬浮层渲染）
      this.px(fx + 2, fy - 14 + jitterY, 2, 4, '#e63946');
      this.px(fx + 2, fy - 9 + jitterY, 2, 1, '#e63946');
    }

    drawWand(game, t) {
      if (!game.wandMode || !game.wandPos.active) return;
      const wx = Math.round(game.wandPos.x);
      const wy = Math.round(game.wandPos.y);
      const sway = Math.sin(t * 12) * 2;
      const worldW = game.getWorldWidth ? game.getWorldWidth() : this.W;
      // 逗猫棒细杆：伸到高处或右侧扩建厅时都保持杆身自然可见
      const handleX = Math.min(worldW - 2, wx + 26);
      const handleY = wy < 46 ? wy + 18 : wy - 24;
      const tipX = wx + 3;
      const tipY = Math.max(4, wy - 9);

      this.ctx.strokeStyle = '#6b4c3e';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.moveTo(handleX, handleY);
      this.ctx.lineTo(tipX, tipY);
      this.ctx.stroke();

      this.ctx.strokeStyle = '#fff3d6';
      this.ctx.beginPath();
      this.ctx.moveTo(tipX, tipY);
      this.ctx.lineTo(wx + sway, wy);
      this.ctx.stroke();

      // 彩色像素羽毛头 + 小铃铛
      this.px(wx + sway - 1, wy - 2, 3, 2, '#ffd166');
      this.px(wx + sway - 3, wy, 6, 2, '#ff5e7e');
      this.px(wx + sway - 2, wy + 2, 4, 2, '#72efdd');
      this.px(wx + sway - 1, wy + 4, 2, 2, '#ffe6a7');
    }

    drawParticles(game) {
      for (const p of game.particles) {
        if (p.type === 'heart') {
          this.drawHeart(p.x, p.y, '#ff5e7e');
        } else if (p.type === 'dust') {
          this.px(p.x, p.y, 2, 2, 'rgba(255, 248, 230, 0.8)');
        } else if (p.type === 'sparkle') {
          this.px(p.x, p.y, 2, 2, p.color || '#72efdd');
        } else if (p.type === 'kibble') {
          this.px(p.x, p.y, 2, 2, p.color || '#8d5524');
        } else if (p.type === 'stink') {
          this.px(p.x, p.y, 2, 2, 'rgba(138, 201, 38, 0.72)');
        } else if (p.type === 'star') {
          this.px(p.x, p.y, 2, 2, '#ffd166');
        }
      }
    }

    drawFloatingTexts(game) {
      this.ctx.font = 'bold 8px sans-serif';
      this.ctx.textAlign = 'center';
      for (const ft of game.floatingTexts) {
        const alpha = Math.min(1, ft.life / (ft.maxLife * 0.45));
        this.ctx.globalAlpha = alpha;
        this.ctx.fillStyle = '#2b211e';
        this.ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
        this.ctx.fillStyle = ft.color;
        this.ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      }
      this.ctx.globalAlpha = 1;
    }

    /** 🛋️ 独立 2.5D 大沙发与大床（带清晰 3 档抓痕/爆棉/破损警告，一眼看清家具耐久度！） */
    drawSofa(game, pos, t = 0) {
      const sx = pos.x, sy = pos.y;
      const isCream = game.furniture && game.furniture.creamSofa;
      const sofaDur = (game.durability && typeof game.durability.sofa === 'number') ? game.durability.sofa : 100;
      this.px(sx, sy, 46, 25, isCream ? '#e6ccb2' : '#d66853');
      this.px(sx + 2, sy - 4, 42, 8, isCream ? '#f5ebe0' : '#e07a5f');
      this.px(sx, sy + 7, 6, 18, isCream ? '#d5bdaf' : '#b8503d');
      this.px(sx + 40, sy + 7, 6, 18, isCream ? '#d5bdaf' : '#b8503d');
      this.px(sx + 6, sy + 9, 34, 12, isCream ? '#fffaf3' : '#f29e86');
      this.px(sx + 23, sy + 9, 1, 12, isCream ? '#d5bdaf' : '#d66853');
      if (isCream) {
        this.px(sx + 7, sy + 2, 7, 6, '#ffcad4');
        this.px(sx + 32, sy + 2, 7, 6, '#bde0fe');
      }
      this.px(sx + 1, sy + 25, 3, 4, '#582f0e');
      this.px(sx + 42, sy + 25, 3, 4, '#582f0e');
      this.px(sx + 4, sy + 25, 38, 4, 'rgba(26, 14, 8, 0.54)');
      if (sofaDur < 65) {
        // 轻度抓花：右扶手明显深色猫爪划痕 + 挑起线头
        this.px(sx + 40, sy + 10, 5, 1, '#582f0e');
        this.px(sx + 41, sy + 13, 5, 1, '#3b2416');
        this.px(sx + 40, sy + 16, 5, 1, '#582f0e');
        this.px(sx + 44, sy + 18, 3, 2, '#ffffff');
      }
      if (sofaDur < 35) {
        // 严重破损：扶手与坐垫撕裂大口子 + 蓬松白棉絮爆出来！
        this.px(sx + 41, sy + 11, 4, 6, '#3b2416');
        this.px(sx + 43, sy + 12, 4, 3, '#ffffff');
        this.px(sx + 44, sy + 15, 3, 2, '#e9ecef');
        this.px(sx + 8, sy + 11, 7, 3, '#582f0e');
        this.px(sx + 10, sy + 12, 4, 2, '#ffffff');
        this.px(sx + 27, sy + 13, 6, 3, '#582f0e');
        this.px(sx + 29, sy + 14, 3, 2, '#ffffff');
      }
      if (sofaDur <= 12) {
        // 彻底抓烂(<=12%/0%)：靠背大破洞露木架 + 闪烁红色待修补惊叹号！
        this.px(sx + 15, sy - 2, 10, 4, '#3b2416');
        this.px(sx + 17, sy - 1, 5, 2, '#ffffff');
        this.px(sx + 1, sy + 11, 4, 6, '#3b2416');
        this.px(sx - 1, sy + 13, 3, 3, '#ffffff');
        if (Math.floor(t * 3) % 2 === 0) {
          this.px(sx + 21, sy - 13, 3, 6, '#e63946');
          this.px(sx + 22, sy - 12, 1, 4, '#ffd166');
          this.px(sx + 21, sy - 6, 3, 2, '#e63946');
        }
      }
    }

    drawCozyBed(game, pos, t = 0) {
      const bx = pos.x, by = pos.y;
      const bedDur = (game && game.durability && typeof game.durability.bed === 'number') ? game.durability.bed : 100;
      this.px(bx, by - 7, 36, 9, '#7f4f24');
      this.px(bx + 2, by - 5, 32, 6, '#9c6644');
      this.px(bx, by + 2, 36, 22, '#fff8f0');
      this.px(bx + 3, by + 3, 13, 6, '#ffffff');
      this.px(bx + 20, by + 3, 13, 6, '#ffffff');
      this.px(bx + 4, by + 4, 11, 4, '#ffe5ec');
      this.px(bx + 21, by + 4, 11, 4, '#e0fbfc');
      this.px(bx + 1, by + 10, 34, 14, '#e58e8e');
      this.px(bx + 1, by + 10, 34, 3, '#f7c6c6');
      this.px(bx + 3, by + 15, 30, 1, '#d67676');
      this.px(bx + 1, by + 24, 3, 5, '#582f0e');
      this.px(bx + 32, by + 24, 3, 5, '#582f0e');
      this.px(bx + 4, by + 24, 28, 5, 'rgba(26, 14, 8, 0.56)');
      if (bedDur < 65) {
        this.px(bx + 6, by + 13, 6, 1, '#6b2c20');
        this.px(bx + 23, by + 17, 7, 1, '#6b2c20');
      }
      if (bedDur < 35) {
        this.px(bx + 7, by + 14, 6, 4, '#582f0e');
        this.px(bx + 9, by + 15, 4, 3, '#ffffff');
        this.px(bx + 24, by + 16, 5, 3, '#582f0e');
        this.px(bx + 26, by + 17, 3, 2, '#ffffff');
      }
      if (bedDur <= 12 && Math.floor(t * 3) % 2 === 0) {
        this.px(bx + 16, by - 14, 3, 6, '#e63946');
        this.px(bx + 17, by - 13, 1, 4, '#ffd166');
        this.px(bx + 16, by - 7, 3, 2, '#e63946');
      }
    }

    /** 🪵 V0.8.4 原木小餐桌（2.5D 双层真镂空绘制：桌底阴影+后腿在后层，桌面+前腿在前层，猫经过桌底时腿间完全透出小脚丫！） */
    drawWoodTableBack(pos) {
      const x = pos.x, y = pos.y;
      // 桌底柔和投影
      this.px(x + 2, y + 15, 26, 3, 'rgba(35,18,10,0.19)');
      // 后侧两条较暗桌腿（营造纵深立体感）
      this.px(x + 4, y + 7, 2, 8, '#6b422a');
      this.px(x + 24, y + 7, 2, 8, '#6b422a');
      // 桌面下沿暗影横梁（紧贴桌面底部，下方大面积保持透明镂空！）
      this.px(x + 4, y + 7, 22, 1, 'rgba(55,30,16,0.28)');
    }

    drawWoodTableFront(pos) {
      const x = pos.x, y = pos.y;
      // 前侧两条粗木腿（中间 x+5..x+25, y+8..y+18 完全镂空透明，绝不挡住路过猫咪的小爪子与肚皮！）
      this.px(x + 2, y + 7, 3, 11, '#8d5b3e');
      this.px(x + 2, y + 8, 1, 10, '#a66f4b');
      this.px(x + 25, y + 7, 3, 11, '#8d5b3e');
      this.px(x + 25, y + 8, 1, 10, '#a66f4b');
      // 温润原木桌面
      this.px(x, y, 30, 7, '#c89b6e');
      this.px(x + 1, y + 1, 28, 4, '#ddb892');
      this.px(x, y + 6, 30, 2, '#9c6644');
      // 桌角可爱小花瓶
      this.px(x + 22, y - 3, 3, 4, '#fffdf7');
      this.px(x + 23, y - 5, 1, 2, '#52b788');
      this.px(x + 22, y - 6, 3, 2, '#ff8fab');
    }

    drawWoodTable(pos) {
      this.drawWoodTableBack(pos);
      this.drawWoodTableFront(pos);
    }

    drawBookshelf(pos) {
      const x = pos.x, y = pos.y;
      this.px(x, y, 22, 50, '#7f5539');
      this.px(x + 2, y + 3, 18, 12, '#4a3222');
      this.px(x + 2, y + 18, 18, 12, '#4a3222');
      this.px(x + 2, y + 33, 18, 13, '#4a3222');
      // 彩色像素精装书
      const books1 = ['#e63946', '#457b9d', '#e9c46a', '#2a9d8f', '#f4a261'];
      books1.forEach((c, i) => this.px(x + 3 + i * 3, y + 5 + (i % 2), 2, 10 - (i % 2), c));
      const books2 = ['#a8dadc', '#ff8fab', '#ffd166', '#9d4edd'];
      books2.forEach((c, i) => this.px(x + 4 + i * 4, y + 20, 3, 10, c));
      // 下层小猫摆件
      this.px(x + 6, y + 39, 10, 6, '#e9ecef');
      this.px(x + 9, y + 36, 4, 3, '#f4a261');
    }

    /** 🌵 V0.8.6 仙人掌猫抓柱（支持 3 阶段磨爪破损视觉：起毛散绳 / 露纸筒芯 / 大破口+红黄感叹号提示修补！） */
    drawCactusScratcher(pos, game = null, t = 0) {
      const x = pos.x, y = pos.y;
      const dur = (game && game.durability && typeof game.durability.cactus === 'number') ? game.durability.cactus : 100;
      // 底座托盘
      this.px(x + 2, y + 18, 10, 4, '#ddb892');
      this.px(x + 2, y + 21, 10, 1, '#b08968');
      // 绿色剑麻仙人掌主干与左右分支
      this.px(x + 5, y + 3, 4, 16, '#52b788');
      this.px(x + 6, y + 4, 2, 14, '#74c69d');
      this.px(x + 1, y + 8, 4, 3, '#52b788'); this.px(x + 1, y + 5, 2, 4, '#52b788');
      this.px(x + 9, y + 10, 4, 3, '#52b788'); this.px(x + 11, y + 7, 2, 4, '#52b788');

      // 阶段 1 (<65%)：轻度抓毛，绿色剑麻绳起毛散丝 + 抓痕
      if (dur < 65) {
        this.px(x + 4, y + 12, 1, 1, '#faedcd');
        this.px(x + 9, y + 14, 2, 1, '#faedcd');
        this.px(x + 6, y + 11, 2, 1, '#2d6a4f');
        this.px(x + 5, y + 15, 3, 1, '#2d6a4f');
      }
      // 阶段 2 (<35%)：严重抓烂，麻绳大片脱落露出棕色内筒纸芯 + 垂落断绳
      if (dur < 35) {
        this.px(x + 5, y + 10, 4, 6, '#7f5539');
        this.px(x + 4, y + 11, 1, 3, '#faedcd');
        this.px(x + 9, y + 12, 2, 2, '#faedcd');
        this.px(x + 10, y + 14, 1, 3, '#e6ccb2');
        this.px(x + 3, y + 17, 3, 1, '#95d5b2');
      }
      // 阶段 3 (<=12%)：彻底抓坏大豁口 + 小花歪斜 + 顶部闪烁红黄感叹号提示修补！
      if (dur <= 12) {
        this.px(x + 5, y + 8, 4, 9, '#3b2416');
        this.px(x + 4, y + 13, 6, 1, '#faedcd');
        this.px(x + 7, y + 2, 2, 2, '#ff5e7e'); // 歪掉的小红花
        if (Math.floor(t * 3) % 2 === 0) {
          this.px(x + 6, y - 10, 3, 6, '#e63946');
          this.px(x + 7, y - 9, 1, 4, '#ffd166');
          this.px(x + 6, y - 3, 3, 2, '#e63946');
        }
      } else {
        this.px(x + 6, y + 1, 2, 2, '#ff5e7e'); // 完好顶上小红花
      }
    }

    /** 🎡 V0.8.4 仓鼠轮式「静音猫跑轮」后层（A型底座 + 旋转辐条 + 软木跑道防滑格 + 铜轴承，猫在轮内奔跑时 100% 清晰可见！） */
    drawCatWheelBack(pos, game, t, wheelId = 'catWheel') {
      const x = pos.x, y = pos.y;
      const cx = x + 13, cy = y + 11;
      const phys = (game && game.getWheelPhysics) ? game.getWheelPhysics(wheelId) : { angle: 0, omega: 0, coasting: false };
      const angle = phys.angle || 0;

      // 1. 地面投影与后底座横梁
      this.px(x + 3, y + 23, 20, 2, 'rgba(35,18,10,0.22)');
      this.px(x + 4, y + 21, 18, 3, '#7f5539');
      this.px(x + 5, y + 21, 16, 1, '#9c6644');

      // 2. 后侧 A 型原木支架（承托中心轴）
      for (let i = 0; i <= 10; i++) {
        const py = cy + i;
        const spread = Math.round(i * 0.5);
        this.px(cx - spread, py, 1, 1, '#6b442a');
        this.px(cx + spread, py, 1, 1, '#6b442a');
      }
      this.px(cx, cy + 1, 1, 10, '#7f5539');

      // 3. 仓鼠轮通透亚克力浅背板（极轻透明感，绝不遮挡，突出开放空间）
      for (let dy = -9; dy <= 9; dy++) {
        const span = Math.floor(Math.sqrt(Math.max(0, 86 - dy * dy)));
        this.px(cx - span, cy + dy, span * 2 + 1, 1, 'rgba(255,248,232,0.16)');
      }

      // 4. 6 根随真实物理角速度 angle 旋转的木质辐条！
      for (let k = 0; k < 6; k++) {
        const th = angle + (k * Math.PI) / 3;
        const cosT = Math.cos(th), sinT = Math.sin(th);
        const col = (k % 2 === 0) ? 'rgba(156,102,68,0.68)' : 'rgba(196,154,108,0.56)';
        for (let r = 2; r <= 8.5; r += 1.2) {
          this.px(Math.round(cx + cosT * r), Math.round(cy + sinT * r), 1, 1, col);
        }
      }

      // 5. 跑轮后圈外木框 + 内侧软木跑道圈（随 angle 滚动的防滑格纹！）
      const steps = 40;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const ox = Math.round(cx + Math.cos(a) * 10.6);
        const oy = Math.round(cy + Math.sin(a) * 10.6);
        this.px(ox, oy, 1, 1, '#9c6644');
        const ix = Math.round(cx + Math.cos(a) * 9.3);
        const iy = Math.round(cy + Math.sin(a) * 9.3);
        this.px(ix, iy, 1, 1, '#e6ccb2');
      }
      // 12 块清晰旋转的软木防滑横条（肉眼一眼看清顺/逆时针与惯性慢停！）
      for (let k = 0; k < 12; k++) {
        const th = angle + (k * Math.PI) / 6;
        const tx = Math.round(cx + Math.cos(th) * 9.4);
        const ty = Math.round(cy + Math.sin(th) * 9.4);
        this.px(tx, ty, 1, 1, (k % 2 === 0) ? '#7f5539' : '#fff8eb');
      }

      // 6. 中心静音黄铜轴承盖
      this.px(cx - 1, cy - 1, 3, 3, '#5a3d31');
      this.px(cx, cy, 1, 1, '#ffd166');
    }

    /** 🎡 V0.8.4 仓鼠轮式「静音猫跑轮」前层（仅外圈细木框 + 4颗旋转铆钉 + 底部静音滚轮托块 + 高速/惯性动感风纹，中央 100% 镂空！） */
    drawCatWheelFront(pos, game, t, wheelId = 'catWheel') {
      const x = pos.x, y = pos.y;
      const cx = x + 13, cy = y + 11;
      const phys = (game && game.getWheelPhysics) ? game.getWheelPhysics(wheelId) : { angle: 0, omega: 0, coasting: false };
      const angle = phys.angle || 0;
      const speed = Math.abs(phys.omega || 0);

      // 1. 前圈开放式细原木外环（中间全透，猫猫奔跑毫无遮挡！）
      const steps = 48;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const rx = Math.round(cx + Math.cos(a) * 11.0);
        const ry = Math.round(cy + Math.sin(a) * 11.0);
        const col = Math.sin(a) < 0 ? '#ddb892' : '#c89b6e';
        this.px(rx, ry, 1, 1, col);
      }

      // 2. 前框 4 颗随轮旋转的深木定位点（下轮空转时清晰可见减速惯性与微摆回停！）
      for (let k = 0; k < 4; k++) {
        const th = angle + (k * Math.PI) / 2;
        const dx = Math.round(cx + Math.cos(th) * 10.9);
        const dy = Math.round(cy + Math.sin(th) * 10.9);
        this.px(dx, dy, 1, 1, '#5a3d31');
      }

      // 3. 底部左右两颗静音轴承托轮座（卡住圆轮下沿）
      this.px(x + 5, y + 21, 3, 3, '#8d5b3e');
      this.px(x + 6, y + 20, 2, 1, '#3d405b');
      this.px(x + 18, y + 21, 3, 3, '#8d5b3e');
      this.px(x + 18, y + 20, 2, 1, '#3d405b');

      // 4. 旋转速度感风弧（跑得越快越亮，猫下轮惯性空转时会平滑淡出！）
      if (speed > 2.2) {
        const alpha = Math.min(0.68, (speed - 2.0) / 11.0);
        const arcColor = phys.coasting
          ? `rgba(114, 239, 221, ${alpha.toFixed(2)})`
          : `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        const dirSign = phys.omega >= 0 ? 1 : -1;
        for (let s = 0; s < 2; s++) {
          const baseA = angle * 1.15 + s * Math.PI;
          for (let j = 0; j < 3; j++) {
            const aa = baseA - dirSign * j * 0.14;
            const ax = Math.round(cx + Math.cos(aa) * 12.2);
            const ay = Math.round(cy + Math.sin(aa) * 12.2);
            this.px(ax, ay, 1, 1, arcColor);
          }
        }
      }
    }

    drawCatWheel(pos, game, t, wheelId = 'catWheel') {
      this.drawCatWheelBack(pos, game, t, wheelId);
      this.drawCatWheelFront(pos, game, t, wheelId);
    }

    drawCatGrass(pos, t) {
      const x = pos.x, y = pos.y;
      const sway = Math.floor(t * 2.5) % 2;
      this.px(x + 2, y + 6, 8, 6, '#e07a5f');
      this.px(x + 1, y + 5, 10, 2, '#f28482');
      this.px(x + 2 + sway, y + 1, 2, 5, '#52b788');
      this.px(x + 5, y, 2, 6, '#74c69d');
      this.px(x + 8 - sway, y + 1, 2, 5, '#40916c');
    }

    /** 🛸 V0.8.6 太空舱墙面吊篮（带墙面膨胀壁挂支架，除窗户窗帘外全墙面皆可自由挂装！） */
    drawHammockPod(pos, t, game = null) {
      const x = pos.x, y = pos.y;
      const sw = Math.round(Math.sin(t * 2) * 0.6);
      // 墙面固定壁挂支架底座 + 金属吊杆
      this.px(x + 8, y - 4, 6, 3, '#8d6e63');
      this.px(x + 10, y - 3, 2, 1, '#ffd166');
      this.px(x + 10, y - 2, 2, 5, '#adb5bd');
      this.px(x + 2 + sw, y + 2, 18, 18, '#e9ecef');
      this.px(x + 4 + sw, y + 4, 14, 14, '#caf0f8');
      this.px(x + 5 + sw, y + 13, 12, 5, '#ffcad4');
      this.px(x + 6 + sw, y + 6, 3, 2, '#ffffff');
    }

    drawRetroTv(pos, game, t) {
      const x = pos.x, y = pos.y;
      this.px(x + 1, y + 20, 20, 2, 'rgba(35,18,10,0.22)');
      this.px(x + 6, y - 3, 1, 4, '#adb5bd');
      this.px(x + 15, y - 3, 1, 4, '#adb5bd');
      this.px(x, y, 22, 18, '#8d5b3e');
      this.px(x + 2, y + 2, 14, 12, '#1d3557');
      // 屏幕循环播放小鸟 / 猫鼠频道动画！
      const ch = game.tvChannel || 0;
      const anim = Math.floor(t * 5) % 8;
      if (ch === 0) {
        this.px(x + 2, y + 2, 14, 12, '#48cae4');
        this.px(x + 3 + anim, y + 5 + (anim % 2), 3, 2, '#ffd166');
        this.px(x + 2, y + 11, 14, 3, '#52b788');
      } else {
        this.px(x + 2, y + 2, 14, 12, '#f4d58d');
        this.px(x + 3 + anim, y + 9, 3, 2, '#9ea7b0');
        this.px(x + 1 + anim, y + 7, 3, 4, '#6b849e');
      }
      this.px(x + 17, y + 4, 3, 3, '#ffd166');
      this.px(x + 17, y + 9, 3, 3, '#e63946');
      this.px(x + 3, y + 18, 2, 3, '#5c3a21');
      this.px(x + 17, y + 18, 2, 3, '#5c3a21');
    }

    /** 🎄 V0.8.8 圣诞限时家具：闪烁圣诞树（三层松绿树冠 + 交替闪烁彩灯 + 顶部金色五角星！） */
    drawXmasTree(pos, t) {
      const x = pos.x, y = pos.y;
      const blink = Math.floor(t * 3.2) % 2;
      this.px(x + 3, y + 26, 14, 2, 'rgba(35,18,10,0.22)');
      this.px(x + 8, y + 22, 4, 5, '#7f5539');
      // 三层圣诞松树
      this.px(x + 2, y + 17, 16, 6, '#2d6a4f');
      this.px(x + 4, y + 11, 12, 7, '#40916c');
      this.px(x + 6, y + 5, 8, 7, '#52b788');
      this.px(x + 8, y + 3, 4, 3, '#52b788');
      // 树顶金色大星星
      this.px(x + 9, y, 2, 3, '#ffd166');
      this.px(x + 8, y + 1, 4, 1, '#fff3b0');
      // 闪烁彩灯与小礼物盒
      this.px(x + 6, y + 19, 2, 2, blink ? '#ff5e7e' : '#ffd166');
      this.px(x + 12, y + 18, 2, 2, blink ? '#72efdd' : '#ff5e7e');
      this.px(x + 8, y + 13, 2, 2, blink ? '#ffd166' : '#4cc9f0');
      this.px(x + 11, y + 9, 2, 2, blink ? '#ff8fab' : '#ffd166');
      this.px(x + 3, y + 23, 4, 4, '#e63946'); this.px(x + 4, y + 23, 2, 4, '#ffd166');
      this.px(x + 13, y + 24, 4, 3, '#48cae4'); this.px(x + 14, y + 24, 2, 3, '#ffffff');
    }

    /** 🏮 V0.8.8 春节限时墙饰：喜庆红灯笼（大红灯身 + 金框 + 随风轻摆金色流苏！） */
    drawCnyLantern(pos, t) {
      const x = pos.x, y = pos.y;
      const sw = Math.round(Math.sin(t * 2.4) * 0.6);
      this.px(x + 6, y, 2, 4, '#ffd166');
      this.px(x + 4 + sw, y + 4, 6, 2, '#ffd166');
      this.px(x + 2 + sw, y + 6, 10, 8, '#d62828');
      this.px(x + 3 + sw, y + 5, 8, 10, '#e63946');
      this.px(x + 5 + sw, y + 6, 4, 8, '#ff4d6d');
      this.px(x + 6 + sw, y + 8, 2, 4, '#ffd166'); // 福字金芯
      this.px(x + 4 + sw, y + 15, 6, 1, '#ffd166');
      this.px(x + 6 + sw * 2, y + 16, 2, 4, '#f4a261');
    }

    /** 🎃 V0.8.8 万圣限时家具：暖橙闪烁发光南瓜灯 */
    drawPumpkinLamp(pos, t) {
      const x = pos.x, y = pos.y;
      const glow = Math.floor(t * 5) % 2;
      this.px(x + 2, y + 12, 10, 2, 'rgba(35,18,10,0.22)');
      this.px(x + 6, y + 1, 2, 3, '#40916c');
      this.px(x + 2, y + 4, 10, 8, '#f77f00');
      this.px(x + 3, y + 3, 8, 10, '#fc9d26');
      const eyeC = glow ? '#fff3b0' : '#ffd166';
      this.px(x + 4, y + 6, 2, 2, eyeC);
      this.px(x + 8, y + 6, 2, 2, eyeC);
      this.px(x + 4, y + 10, 6, 1, eyeC);
      this.px(x + 5, y + 9, 1, 1, eyeC);
      this.px(x + 8, y + 9, 1, 1, eyeC);
    }

    drawMiniPiano(pos, t) {
      const x = pos.x, y = pos.y;
      this.px(x, y, 22, 12, '#2b211e');
      this.px(x + 2, y + 5, 18, 5, '#ffffff');
      for (let kx = x + 4; kx <= x + 16; kx += 3) {
        this.px(kx, y + 5, 2, 3, '#1d1d24');
      }
      this.px(x + 2, y + 12, 2, 2, '#2b211e');
      this.px(x + 18, y + 12, 2, 2, '#2b211e');
      if (Math.floor(t * 3) % 2 === 0) this.px(x + 9, y + 1, 4, 2, '#ffd166');
    }

    drawPlantStand(pos) {
      const x = pos.x, y = pos.y;
      this.px(x + 2, y + 12, 12, 10, '#8d5b4c');
      this.px(x + 3, y + 13, 10, 7, '#a8705e');
      this.px(x, y + 6, 16, 7, '#40916c');
      this.px(x + 2, y + 2, 12, 5, '#52b788');
      this.px(x + 5, y, 6, 3, '#74c69d');
      this.px(x + 4, y + 4, 2, 2, '#ffcad4');
      this.px(x + 10, y + 7, 2, 2, '#ffd166');
    }

    /** ❗ 统一精致像素感叹号警报气泡（用于智能喂食器/饮水机/猫砂机空仓缺料提示！） */
    _drawAlertBadge(cx, topY, t) {
      const bob = Math.floor(t * 4) % 2 === 0 ? 0 : -1;
      const flash = Math.floor(t * 3.5) % 2 === 0;
      const bx = Math.round(cx - 3);
      const by = Math.round(topY + bob);
      // 外框描边 + 白底气泡 + 下指小三角
      this.px(bx, by + 1, 7, 7, '#3d281f');
      this.px(bx + 1, by, 5, 9, '#3d281f');
      this.px(bx + 1, by + 1, 5, 7, flash ? '#fffdf7' : '#ffe5ec');
      this.px(bx + 3, by + 9, 1, 1, '#3d281f');
      // 醒目红感叹号 !
      const markColor = flash ? '#e63946' : '#d90429';
      this.px(bx + 3, by + 2, 1, 3, markColor);
      this.px(bx + 3, by + 6, 1, 1, markColor);
    }

    drawAutoFeeder(pos, game, t) {
      const x = pos.x, y = pos.y;
      const afMax = (C.AUTO_FEEDER_MAX || 400);
      const afVal = (game && typeof game.autoFeederFood === 'number') ? game.autoFeederFood : afMax;
      const ratio = Math.max(0, Math.min(1, afVal / afMax));
      const isEmpty = ratio <= 0;

      // 机身外壳 + 顶盖
      this.px(x + 2, y, 10, 12, isEmpty ? '#e9ecef' : '#f8f9fa');
      this.px(x + 3, y - 1, 8, 1, '#ced4da');
      if (isEmpty) {
        // 空仓专属贴图：暗色中空玻璃仓 + 斜向玻璃反光 + 空不锈钢食槽（无一粒猫粮！）
        this.px(x + 3, y + 1, 8, 5, '#2b3340');
        this.px(x + 4, y + 2, 1, 2, '#6c7a89');
        this.px(x + 5, y + 3, 1, 2, '#6c7a89');
        this.px(x + 9, y + 2, 1, 1, '#495057');
        // 闪烁红灯警报
        this.px(x + 5, y + 7, 4, 2, Math.floor(t * 4.5) % 2 === 0 ? '#e63946' : '#ff8fa3');
        // 底部空金属碗（深灰中空 + 边缘冷高光）
        this.px(x, y + 11, 14, 5, '#adb5bd');
        this.px(x + 1, y + 12, 12, 3, '#343a40');
        this.px(x + 2, y + 13, 10, 1, '#212529');
        this.px(x + 3, y + 12, 3, 1, '#6c757d');
        this._drawAlertBadge(x + 7, y - 11, t);
      } else {
        // 有粮贴图：透明蓝仓内清晰可见棕黄猫粮余量 + 绿/琥珀指示灯 + 满满猫粮托盘
        this.px(x + 3, y + 1, 8, 5, '#90e0ef');
        const fh = Math.max(1, Math.round(ratio * 4));
        this.px(x + 4, y + 6 - fh, 6, fh, '#8d5524');
        this.px(x + 5, y + 6 - fh, 4, 1, '#b0723b');
        const ledColor = ratio <= 0.15
          ? '#ffb703'
          : (Math.floor(t * 2) % 2 === 0 ? '#52b788' : '#72efdd');
        this.px(x + 5, y + 7, 4, 2, ledColor);
        this.px(x, y + 11, 14, 5, '#ced4da');
        this.px(x + 2, y + 12, 10, 3, '#8d5524');
        this.px(x + 4, y + 12, 6, 1, '#c68642');
      }
    }

    /** 🐱 绘制 9x8 迷你像素猫猫头（专供智能猫砂机顶部如厕状态框使用，完整还原普通猫与全部 10 位隐藏款特征！） */
    _drawMiniCatHead(cat, hx, hy) {
      const meta = cat.breedMeta || {};
      const pal = cat.palette || { body: '#f4a261', stripe: '#d97724', belly: '#fff3d6', ear: '#ff9ebb', eye: '#264653' };
      const { body, stripe, ear, eye } = pal;
      const isSiamese = cat.breedId === 'siamese';

      if (meta.specialDora) {
        this.px(hx + 1, hy + 1, 7, 6, '#1e96fc');
        this.px(hx + 2, hy + 3, 5, 4, '#ffffff');
        this.px(hx + 2, hy + 2, 2, 2, '#ffffff');
        this.px(hx + 5, hy + 2, 2, 2, '#ffffff');
        this.px(hx + 3, hy + 3, 1, 1, '#111111');
        this.px(hx + 5, hy + 3, 1, 1, '#111111');
        this.px(hx + 4, hy + 4, 1, 1, '#e63946');
        return;
      }
      if (meta.specialPanda) {
        this.px(hx + 1, hy + 1, 7, 6, '#fcfcfc');
        this.px(hx + 1, hy, 2, 2, '#1e1e24');
        this.px(hx + 6, hy, 2, 2, '#1e1e24');
        this.px(hx + 2, hy + 3, 2, 2, '#1e1e24');
        this.px(hx + 5, hy + 3, 2, 2, '#1e1e24');
        this.px(hx + 3, hy + 3, 1, 1, '#ffffff');
        this.px(hx + 5, hy + 3, 1, 1, '#ffffff');
        this.px(hx + 4, hy + 5, 1, 1, '#1e1e24');
        return;
      }
      if (meta.specialKitty) {
        this.px(hx + 1, hy + 2, 7, 5, '#ffffff');
        this.px(hx + 1, hy + 1, 2, 1, '#ffffff');
        this.px(hx + 6, hy + 1, 2, 1, '#ffffff');
        this.px(hx + 5, hy, 3, 2, '#e63946'); // 经典红蝴蝶结
        this.px(hx + 2, hy + 4, 1, 1, '#1d1d24');
        this.px(hx + 6, hy + 4, 1, 1, '#1d1d24');
        this.px(hx + 4, hy + 5, 1, 1, '#ffd166');
        return;
      }
      if (meta.specialTotoro) {
        this.px(hx + 1, hy + 2, 7, 5, '#7d858c');
        this.px(hx + 2, hy, 1, 2, '#7d858c');
        this.px(hx + 6, hy, 1, 2, '#7d858c');
        this.px(hx + 2, hy + 3, 2, 2, '#ffffff');
        this.px(hx + 5, hy + 3, 2, 2, '#ffffff');
        this.px(hx + 3, hy + 3, 1, 1, '#111111');
        this.px(hx + 5, hy + 3, 1, 1, '#111111');
        this.px(hx + 4, hy + 5, 1, 1, '#222222');
        return;
      }
      if (meta.specialXiaohei) {
        this.px(hx + 1, hy + 2, 7, 5, '#1e1e26');
        this.px(hx + 1, hy, 2, 2, '#1e1e26');
        this.px(hx + 6, hy, 2, 2, '#1e1e26');
        this.px(hx + 2, hy + 3, 2, 2, '#70e000');
        this.px(hx + 5, hy + 3, 2, 2, '#70e000');
        this.px(hx + 3, hy + 4, 1, 1, '#111111');
        this.px(hx + 5, hy + 4, 1, 1, '#111111');
        return;
      }
      if (meta.specialLuna) {
        this.px(hx + 1, hy + 2, 7, 5, '#262338');
        this.px(hx + 1, hy, 2, 2, '#262338');
        this.px(hx + 6, hy, 2, 2, '#262338');
        this.px(hx + 4, hy + 2, 1, 1, '#ffd166'); // 额头新月
        this.px(hx + 2, hy + 4, 1, 2, '#ffb703');
        this.px(hx + 6, hy + 4, 1, 2, '#ffb703');
        return;
      }
      if (meta.specialGarfield) {
        this.px(hx + 1, hy + 2, 7, 5, '#f48c06');
        this.px(hx + 1, hy + 1, 2, 1, '#f48c06');
        this.px(hx + 6, hy + 1, 2, 1, '#f48c06');
        this.px(hx + 2, hy + 3, 2, 2, '#ffffff');
        this.px(hx + 5, hy + 3, 2, 2, '#ffffff');
        this.px(hx + 2, hy + 3, 2, 1, '#d97724'); // 懒洋洋半睁眼皮
        this.px(hx + 5, hy + 3, 2, 1, '#d97724');
        this.px(hx + 3, hy + 4, 1, 1, '#111111');
        this.px(hx + 5, hy + 4, 1, 1, '#111111');
        this.px(hx + 4, hy + 5, 1, 1, '#ff9ebb');
        return;
      }
      if (meta.specialTom) {
        this.px(hx + 1, hy + 2, 7, 5, '#6b849e');
        this.px(hx + 1, hy, 2, 2, '#6b849e');
        this.px(hx + 6, hy, 2, 2, '#6b849e');
        this.px(hx + 2, hy + 3, 2, 2, '#ffe066');
        this.px(hx + 5, hy + 3, 2, 2, '#ffe066');
        this.px(hx + 3, hy + 3, 1, 2, '#1b4332');
        this.px(hx + 5, hy + 3, 1, 2, '#1b4332');
        this.px(hx + 3, hy + 5, 3, 2, '#ffffff');
        this.px(hx + 4, hy + 5, 1, 1, '#222222');
        return;
      }
      if (meta.specialManeki) {
        this.px(hx + 1, hy + 2, 7, 5, '#ffffff');
        this.px(hx + 1, hy, 2, 2, '#e76f51');
        this.px(hx + 6, hy, 2, 2, '#2b2d42');
        this.px(hx + 2, hy + 4, 2, 1, '#2b211e');
        this.px(hx + 5, hy + 4, 2, 1, '#2b211e');
        this.px(hx + 4, hy + 5, 1, 1, '#ff9ebb');
        return;
      }
      // 普通猫 / 小起等通用高辨识迷你猫头
      this.px(hx + 1, hy + 2, 7, 5, body);
      this.px(hx + 1, hy + 1, 2, 1, isSiamese ? stripe : body);
      this.px(hx + 6, hy + 1, 2, 1, isSiamese ? stripe : body);
      this.px(hx + 2, hy + 2, 1, 1, ear);
      this.px(hx + 6, hy + 2, 1, 1, ear);
      if (isSiamese) this.px(hx + 2, hy + 3, 5, 3, stripe);
      else this.px(hx + 4, hy + 2, 1, 1, stripe);
      const lEye = cat.oddEyes ? '#4cc9f0' : eye;
      const rEye = cat.oddEyes ? '#ffb703' : eye;
      this.px(hx + 2, hy + 4, 1, 2, lEye);
      this.px(hx + 6, hy + 4, 1, 2, rEye);
      this.px(hx + 4, hy + 5, 1, 1, '#ff9ebb');
    }

    /** 🐱 通用钻入式家具顶部状态猫猫头气泡（统一用于智能猫砂机 / 猫爬架窝洞 / 三角帐篷 / 太空舱吊篮 / 快递纸箱！） */
    drawSmartLitterStatusBubble(pos, occupants, t, opts = null) {
      if (!occupants || occupants.length === 0) return;
      const cnt = Math.min(2, occupants.length);
      const cx = Math.round((opts && Number.isFinite(opts.cx)) ? opts.cx : (pos.x + 11));
      const bob = Math.round(Math.sin(t * 4.5) * 1);
      const bw = cnt === 2 ? 23 : 13;
      const bh = 11;
      const bx = Math.round(cx - bw * 0.5);
      const baseTopY = (opts && Number.isFinite(opts.topY)) ? opts.topY : (pos.y - 15);
      const by = Math.max(2, Math.round(baseTopY + bob));

      // 深棕 1px 经典像素气泡外框 + 奶白底
      this.px(bx, by - 1, bw, 1, '#2b1d17');
      this.px(bx, by + bh, bw, 1, '#2b1d17');
      this.px(bx - 1, by, 1, bh, '#2b1d17');
      this.px(bx + bw, by, 1, bh, '#2b1d17');
      this.px(bx, by, bw, bh, '#fffdf7');
      // 向下小三角箭头
      this.px(cx - 1, by + bh, 3, 1, '#fffdf7');
      this.px(cx, by + bh + 1, 1, 1, '#fffdf7');
      this.px(cx - 2, by + bh + 1, 1, 1, '#2b1d17');
      this.px(cx + 2, by + bh + 1, 1, 1, '#2b1d17');
      this.px(cx - 1, by + bh + 2, 3, 1, '#2b1d17');

      // 右上角状态指示小圆点（猫砂机闪红、猫窝/帐篷/吊篮/纸箱闪温馨绿或暖金！）
      const dotA = (opts && opts.dotA) || '#e63946';
      const dotB = (opts && opts.dotB) || '#ff758f';
      this.px(bx + bw - 2, by + 1, 1, 1, Math.floor(t * 5) % 2 === 0 ? dotA : dotB);

      if (cnt === 1) {
        this._drawMiniCatHead(occupants[0], bx + 2, by + 2);
      } else {
        this._drawMiniCatHead(occupants[0], bx + 1, by + 2);
        this.px(bx + 11, by + 2, 1, 7, '#e2d5c5'); // 中间柔和分隔线
        this._drawMiniCatHead(occupants[1], bx + 13, by + 2);
      }
    }

    drawSmartLitter(pos, game, t, furnId = 'smartLitter') {
      const occupants = (game.cats || []).filter(
        (c) => (c.state === 'poop' || c.state === 'bury') && c.inSmartLitterId === furnId
      ).slice(0, 2);
      const hasCat = occupants.length > 0;
      const burying = occupants.some((c) => c.state === 'bury');
      const wig = burying ? (Math.floor(t * 10) % 2) : 0;
      const x = pos.x + wig, y = pos.y;

      const slLit = game.getBoxLitter ? game.getBoxLitter(furnId) : (game.litter || 0);
      const isEmpty = slLit <= 0;
      this.px(x + 1, y, 20, 18, isEmpty ? '#e9ecef' : '#f8f9fa');
      this.px(x + 3, y - 1, 16, 2, isEmpty ? '#dee2e6' : '#e9ecef');
      this.px(x + 4, y + 3, 14, 12, '#3d405b');
      if (isEmpty) {
        // 无猫砂空仓贴图：露出深灰塑料底盘与条纹漏网格（零米黄猫砂！）+ 顶灯闪红黄 + 上方感叹号！
        this.px(x + 5, y + 11, 12, 4, '#212529');
        this.px(x + 6, y + 12, 10, 2, '#495057');
        this.px(x + 7, y + 12, 2, 2, '#6c757d');
        this.px(x + 11, y + 12, 2, 2, '#6c757d');
        this.px(x + 14, y + 12, 1, 2, '#6c757d');
        this.px(x + 9, y + 1, 4, 1, Math.floor(t * 4.5) % 2 === 0 ? '#e63946' : '#ffd166');
        if (!hasCat) this._drawAlertBadge(x + 11, y - 11, t);
      } else {
        const sandH = Math.max(2, Math.round(Math.min(1, slLit / (C.LITTER_MAX || 100)) * 4));
        this.px(x + 5, y + 15 - sandH, 12, sandH, '#e9d8a6');
        this.px(x + 7, y + 15 - sandH, 3, 1, '#f4ebd0');
        this.px(x + 13, y + 14, 2, 1, '#d4c089');
        // 🔴 有猫在里面上厕所时指示灯显示红色；🟢 没有猫时显示绿色！
        if (hasCat) {
          this.px(x + 9, y + 1, 4, 1, '#e63946');
          if (Math.floor(t * 6) % 2 === 0) this.px(x + 10, y + 1, 2, 1, '#ff5964');
        } else {
          this.px(x + 9, y + 1, 4, 1, '#2ecc71');
          this.px(x + 10, y + 1, 2, 1, '#52e38f');
        }
      }
      this.px(x + 2, y + 18, 18, 2, '#adb5bd');
    }

    drawCatTent(pos) {
      const x = pos.x, y = pos.y;
      this.px(x + 9, y, 4, 2, '#8d5b3e');
      this.px(x + 7, y + 2, 8, 4, '#f4d58d');
      this.px(x + 4, y + 6, 14, 5, '#f4d58d');
      this.px(x + 1, y + 11, 20, 7, '#e9c46a');
      this.px(x + 7, y + 9, 8, 9, '#5a3d31');
      this.px(x + 8, y + 15, 6, 3, '#ffcad4');
    }

    /** 独立立式家具 1：发光像素鱼缸（支持基础件 + 所有加购鱼缸，动态 2.5D 遮挡！） */
    drawFishTank(game, t, posOverride = null) {
      const tod = game.timeOfDay;
      const pos = posOverride || (game.furnitureLayout && game.furnitureLayout.fishTank) || { x: 5, y: 118 };
      const fx = pos.x, fy = pos.y;
      this.px(fx, fy + 16, 19, 8, '#7f5539');
      this.px(fx + 1, fy + 18, 17, 5, '#5c3a21');
      this.px(fx + 1, fy + 24, 17, 2, 'rgba(35,18,10,0.22)');
      this.px(fx, fy, 19, 16, '#3d5a80');
      this.px(fx + 2, fy + 2, 15, 12, '#48cae4');
      this.px(fx + 2, fy + 11, 15, 3, '#e9c46a');
      const sw = Math.floor(t * 2) % 2;
      this.px(fx + 3, fy + 6, 2, 5, '#2a9d8f');
      this.px(fx + 3 + sw, fy + 4, 2, 2, '#52b788');
      this.px(fx + 14, fy + 7, 2, 4, '#2a9d8f');
      const fx1 = fx + 6 + Math.sin(t * 1.6) * 4;
      const fy1 = fy + 5 + Math.cos(t * 2.2) * 1.5;
      this.px(fx1, fy1, 3, 2, '#ff6b35');
      this.px(fx1 + (Math.cos(t * 1.6) > 0 ? -1 : 3), fy1, 1, 2, '#ffd166');
      const fx2 = fx + 9 + Math.cos(t * 1.2) * 3.5;
      const fy2 = fy + 8 + Math.sin(t * 1.9) * 1;
      this.px(fx2, fy2, 2, 2, '#ffd166');
      const by = fy + 10 - ((t * 5) % 7);
      this.px(fx + 12, by, 1, 1, '#ffffff');
      if (tod === 'night' || tod === 'sunset') {
        this.ctx.fillStyle = 'rgba(72, 202, 228, 0.16)';
        this.ctx.beginPath();
        this.ctx.arc(fx + 9, fy + 8, 18, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    /** 独立立式家具 2：快递纸箱（支持基础件 + 所有加购纸箱，各自独立摇晃！） */
    drawCardboardBox(game, t, posOverride = null, boxSpotId = 'cardboardBox') {
      const pos = posOverride || (game.furnitureLayout && game.furnitureLayout.cardboardBox) || { x: 12, y: 156 };
      const bx = pos.x, by = pos.y;
      const stressInBox = game.cats && game.cats.find((c) => c.state === 'stress' && c.spotId === boxSpotId);
      const hasBoxHider = Boolean(stressInBox) || (game.cats && game.cats.some((c) => c.state === 'hide_box' && c.spotId === boxSpotId));
      const wobBurst = hasBoxHider && (stressInBox ? true : (Math.floor(t * 1.4) % 2 === 0));
      const bxOff = wobBurst ? (Math.floor(t * (stressInBox ? 16 : 20)) % 2 === 0 ? -1 : 1) : 0;
      this.px(bx + bxOff, by, 26, 18, '#c68b59');
      this.px(bx + 3 + bxOff, by + 3, 20, 13, '#6f4518');
      this.px(bx - 3 + bxOff, by + 4, 4, 11, '#ddb892');
      this.px(bx + 25 + bxOff, by + 4, 4, 11, '#ddb892');
      if (wobBurst) {
        this.px(bx - 5, by + 6, 1, 3, '#fff3d6');
        this.px(bx + 30, by + 6, 1, 3, '#fff3d6');
        this.px(bx + 9 + bxOff, by - 3, 8, 1, stressInBox ? '#72efdd' : '#ffe6a7');
      } else if (game.boxMagicTimer > 0 && Math.floor(t * 4) % 2 === 0) {
        this.px(bx + 7, by - 3, 12, 2, '#ffe6a7');
      }
      if (stressInBox) {
        this.drawBubble(bx + 7 + bxOff, by - 12, 'stress', t);
      }
    }

    /** 独立立式家具 3：复古小太阳电暖炉（支持多台独立摆放！） */
    drawHeater(game, t, posOverride = null) {
      const pos = posOverride || (game.furnitureLayout && game.furnitureLayout.heater) || { x: 48, y: 172 };
      const hx = pos.x, hy = pos.y;
      if (game.heaterOn) {
        const glowA = 0.22 + Math.sin(t * 5) * 0.05;
        this.ctx.fillStyle = `rgba(255, 125, 45, ${glowA})`;
        this.ctx.beginPath();
        this.ctx.ellipse(hx + 8, hy + 8, 22, 12, 0, 0, Math.PI * 2);
        this.ctx.fill();
      }
      this.px(hx, hy, 16, 12, '#49403c');
      this.px(hx + 2, hy + 2, 12, 8, '#2b2422');
      const tubeC = game.heaterOn ? (Math.floor(t * 6) % 2 === 0 ? '#ff6b35' : '#ff9f1c') : '#5e5552';
      this.px(hx + 3, hy + 4, 10, 1, tubeC);
      this.px(hx + 3, hy + 7, 10, 1, tubeC);
      for (let gx = hx + 4; gx <= hx + 12; gx += 3) {
        this.px(gx, hy + 2, 1, 8, '#7a706c');
      }
      this.px(hx + 3, hy + 12, 10, 2, '#38302d');
    }

    /** 独立立式道具 4：猫粮碗（支持多碗独立摆放！） */
    drawFoodBowl(game, t, posOverride = null) {
      const pos = posOverride || (game.furnitureLayout && game.furnitureLayout.foodBowl) || { x: 110, y: 127 };
      const bowlX = pos.x;
      const bowlY = pos.y;
      this.px(bowlX, bowlY - 2, 16, 10, '#e9ecef');
      this.px(bowlX + 1, bowlY, 14, 7, '#adb5bd');
      this.px(bowlX + 2, bowlY + 1, 12, 5, '#495057');
      if (game.food > 0) {
        const fillH = Math.max(2, Math.round((game.food / C.FOOD_MAX) * 5));
        this.px(bowlX + 2, bowlY + 6 - fillH, 12, fillH, '#8d5524');
        this.px(bowlX + 4, bowlY + 6 - fillH, 4, 1, '#b0723b');
        this.px(bowlX + 9, bowlY + 7 - fillH, 3, 1, '#b0723b');
      } else if (Math.floor(t * 3) % 2 === 0) {
        this.px(bowlX + 7, bowlY - 7, 2, 4, '#e63946');
        this.px(bowlX + 7, bowlY - 2, 2, 1, '#e63946');
      }
    }

    /** 独立立式道具 5A：普通陶瓷猫水碗（100ml 容量，对标猫粮碗和猫砂盆！） */
    drawWaterBowl(game, t, posOverride = null) {
      const pos = posOverride || (game.furnitureLayout && game.furnitureLayout.waterBowl) || { x: 110, y: 153 };
      const waterX = pos.x;
      const waterY = pos.y;
      this.px(waterX, waterY - 2, 16, 9, '#90e0ef');
      this.px(waterX + 1, waterY, 14, 6, '#48cae4');
      this.px(waterX + 2, waterY + 1, 12, 4, '#2b2d42');
      if (game.water > 0) {
        const wh = Math.max(2, Math.round((game.water / C.WATER_MAX) * 4));
        this.px(waterX + 2, waterY + 5 - wh, 12, wh, '#4cc9f0');
        this.px(waterX + 4, waterY + 5 - wh, 4, 1, '#caf0f8');
      } else {
        this._drawAlertBadge(waterX + 8, waterY - 12, t);
      }
    }

    /** 独立立式道具 5B：自动流动饮水机（400ml 超大容量，与普通猫水碗彻底独立！） */
    drawWaterFountain(game, t, posOverride = null) {
      const pos = posOverride || (game.furnitureLayout && game.furnitureLayout.waterFountain) || { x: 92, y: 150 };
      const waterX = pos.x;
      const waterY = pos.y;
      const wMax = C.WATER_FOUNTAIN_MAX || 400;
      const wfVal = (game && typeof game.waterFountainWater === 'number') ? game.waterFountainWater : wMax;
      const wRatio = Math.max(0, Math.min(1, wfVal / wMax));
      const isEmpty = wRatio <= 0;
      this.px(waterX, waterY - 2, 16, 10, isEmpty ? '#dee2e6' : '#e9ecef');
      this.px(waterX + 2, waterY, 12, 5, '#2b2d42');
      if (!isEmpty) {
        const wh = Math.max(1, Math.round(wRatio * 5));
        this.px(waterX + 2, waterY + 5 - wh, 12, wh, '#48cae4');
        this.px(waterX + 4, waterY + 5 - wh, 4, 1, '#caf0f8');
        this.px(waterX + 6, waterY - 6, 4, 6, '#adb5bd');
        const drip = Math.floor(t * 7) % 2;
        this.px(waterX + 7, waterY - 8 + drip, 2, 2, '#90e0ef');
        this.px(waterX + 5, waterY - 4 + drip, 1, 4, '#90e0ef');
        this.px(waterX + 10, waterY - 4 + drip, 1, 4, '#90e0ef');
        this.px(waterX + 7, waterY + 6, 2, 1, wRatio <= 0.15 ? '#ffb703' : '#52b788');
      } else {
        this.px(waterX + 3, waterY + 2, 10, 2, '#3a3f51');
        this.px(waterX + 4, waterY + 3, 3, 1, '#495057');
        this.px(waterX + 6, waterY - 6, 4, 6, '#8d99ae');
        this.px(waterX + 7, waterY - 6, 2, 1, '#495057');
        this.px(waterX + 7, waterY + 6, 2, 1, Math.floor(t * 4.5) % 2 === 0 ? '#e63946' : '#ff8fa3');
        this._drawAlertBadge(waterX + 8, waterY - 17, t);
      }
    }

    /** 独立立式道具 6：猫砂盆蓝色前边框（支持多盆独立摆放！） */
    drawLitterFrontLip(game, posOverride = null) {
      const lt = posOverride || (game && game.furnitureLayout && game.furnitureLayout.litterBox) || { x: 106, y: 174 };
      this.px(lt.x, lt.y + 15, 28, 3, '#8ecae6');
      this.px(lt.x + 1, lt.y + 17, 26, 1, '#68b0d1');
    }

    /** 🛠️ V0.8.7 装修模式辅助层：实时绿框(合法)/红框(冲突不可完成) + 拖拽吊篮时标出窗帘禁放区 + 单击选中高亮！ */
    drawEditOverlay(game, t) {
      const worldW = game.getWorldWidth ? game.getWorldWidth() : this.W;
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 243, 214, 0.16)';
      for (let x = 12; x < worldW; x += 12) ctx.fillRect(x, C.WALL_BOTTOM + 2, 1, this.H - C.WALL_BOTTOM - 4);
      for (let y = C.WALL_BOTTOM + 12; y < this.H; y += 12) ctx.fillRect(0, y, worldW, 1);

      const items = game.getAllFurnitureItems ? game.getAllFurnitureItems() : [];
      const activeId = game.draggingFurnId || game.selectedEditFurnId;
      const activeItem = activeId ? items.find((x) => x.id === activeId) : null;

      // 正在拖动或选中太空吊篮时，用柔和红虚线提示窗户/窗帘禁放区
      if (activeItem && activeItem.kind === 'hammockPod') {
        const wins = game.getWindowXs ? game.getWindowXs() : [50];
        ctx.strokeStyle = 'rgba(255, 77, 109, 0.65)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        for (const wx of wins) {
          ctx.strokeRect(wx - 7, 10, 60, 50);
        }
        ctx.setLineDash([]);
      }

      for (const f of items) {
        const isDrag = game.draggingFurnId === f.id;
        const isSel = game.selectedEditFurnId === f.id;
        const isValid = game.isFurniturePlacementValid ? game.isFurniturePlacementValid(f) : true;
        const strokeCol = !isValid
          ? '#ff4d6d'
          : (isDrag || isSel ? '#2ec4b6' : 'rgba(255, 209, 102, 0.90)');
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = (!isValid || isDrag || isSel) ? 1.5 : 1;
        ctx.setLineDash((!isValid || isDrag || isSel) ? [] : [3, 2]);
        ctx.strokeRect(f.x - 0.5, f.y - 0.5, f.w + 1, f.h + 1);
        ctx.setLineDash([]);
        if (!isValid) {
          ctx.fillStyle = 'rgba(255, 77, 109, 0.24)';
          ctx.fillRect(f.x, f.y, f.w, f.h);
        } else if (isDrag || isSel) {
          ctx.fillStyle = 'rgba(46, 196, 182, 0.20)';
          ctx.fillRect(f.x, f.y, f.w, f.h);
        }
        const c = !isValid ? '#ff4d6d' : ((isDrag || isSel) ? '#72efdd' : '#ffd166');
        this.px(f.x - 1, f.y - 1, 2, 2, c);
        this.px(f.x + f.w - 1, f.y - 1, 2, 2, c);
        this.px(f.x - 1, f.y + f.h - 1, 2, 2, c);
        this.px(f.x + f.w - 1, f.y + f.h - 1, 2, 2, c);
      }
      ctx.restore();
    }

    /** 🗺️ 横向全景小地图胶囊条（扩建至双厅/三厅后显示在底部中央，绝不遮挡左上角温控芯片，实时指示镜头位置与每只猫方位！） */
    drawPanoramicMinimap(game) {
      const worldW = game.getWorldWidth ? game.getWorldWidth() : this.W;
      if (worldW <= this.W) return;
      const barW = 58;
      const barH = 7;
      const bx = Math.round((this.W - barW) / 2);
      const by = game.editMode ? (this.H - 28) : (this.H - 10);
      this.ctx.fillStyle = 'rgba(30, 20, 16, 0.70)';
      this.ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      this.ctx.fillStyle = 'rgba(255, 230, 167, 0.16)';
      this.ctx.fillRect(bx, by, barW, barH);
      // 房间分隔线
      const rooms = Math.round(worldW / 96);
      if (worldW >= 240) {
        const div1 = bx + Math.round((144 / worldW) * barW);
        this.ctx.fillStyle = 'rgba(255, 230, 167, 0.35)';
        this.ctx.fillRect(div1, by, 1, barH);
      }
      if (worldW >= 336) {
        const div2 = bx + Math.round((240 / worldW) * barW);
        this.ctx.fillStyle = 'rgba(255, 230, 167, 0.35)';
        this.ctx.fillRect(div2, by, 1, barH);
      }
      // 每只猫的实时小色点
      for (const c of game.cats || []) {
        if (c.state === 'at_vet') continue;
        const cx = bx + Math.round((c.x / worldW) * (barW - 2));
        const cy = by + 2 + (c.y > 145 ? 2 : 0);
        this.ctx.fillStyle = (c.palette && c.palette.body) || '#ffd166';
        this.ctx.fillRect(cx, cy, 2, 2);
      }
      // 当前镜头取景框高亮
      const vx = bx + Math.round(((game.cameraX || 0) / worldW) * barW);
      const vw = Math.max(10, Math.round((this.W / worldW) * barW));
      this.ctx.strokeStyle = '#ffd166';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(vx + 0.5, by + 0.5, vw - 1, barH - 1);
    }

    /** 独立小道具 7：地板毛线球（sortY=188） */
    drawYarnBall() {
      this.px(82, 182, 6, 6, '#ff5e7e');
      this.px(83, 183, 2, 2, '#ff9ebb');
      this.px(88, 187, 4, 1, '#ff5e7e');
    }

    /** 独立小道具 8：打翻在地上的水杯杯身（点它捡回 +4💰） */
    drawFallenCup(game) {
      const cx = Math.round(game.shelfCup.x);
      const cy = Math.round(game.shelfCup.y);
      this.px(cx - 2, cy - 1, 5, 3, '#fffdf7');
      this.px(cx + 2, cy, 1, 2, '#4cc9f0');
    }

    /** 电动小老鼠（参与 2.5D 前后遮挡排序，支持高速冲刺、超高腾空跳跃与钻洞穿梭！） */
    drawRcMouse(game, t) {
      const m = game.rcMouse;
      const mx = Math.round(m.x);
      const my = Math.round(m.y);
      const mz = Math.max(0, Math.round(m.z || 0));
      if (m.burrowTimer > 0) {
        // 正在地下/家具暗洞穿梭：在洞口露出小灰洞和抖动尾尖！
        const wig = Math.floor(t * 14) % 2;
        this.px(mx - 3, my - 2, 6, 4, '#2b1d17');
        this.px(mx - 2, my - 1, 4, 2, '#140c09');
        if (m.burrowTimer > 0.6) {
          this.px(mx - 1 + wig, my, 3, 1, '#ff8fab');
        }
        return;
      }
      if (m.stuckUnder) {
        const wig = Math.floor(t * 10) % 2;
        this.px(mx - 3, my + 1, 5, 1, '#ff8fab');
        this.px(mx + 2, my - 2, 1, 4, '#495057');
        if (wig) this.px(mx + 2, my - 3, 2, 2, '#ff4d6d');
      } else {
        const right = m.vx >= 0;
        const airborne = mz > 2;
        const dy = my - mz;
        // 贴地投影（跳得越高影子越轻巧）
        const shadowW = airborne ? Math.max(3, 6 - Math.floor(mz / 12)) : 6;
        this.px(mx - Math.floor(shadowW / 2) + 1, my + 2, shadowW, 1, airborne ? 'rgba(35,18,10,0.16)' : 'rgba(35,18,10,0.24)');
        // 高速疾跑/飞跃残影尘线
        if (airborne || Math.hypot(m.vx || 0, m.vy || 0) > 88) {
          this.px(right ? mx - 6 : mx + 6, dy - 1, 2, 1, 'rgba(255,248,230,0.55)');
        }
        // 小粉尾巴（起跳时俏皮翘起）
        this.px(right ? mx - 4 : mx + 4, dy + (airborne ? -1 : 0), 2, 1, '#ff8fab');
        // 鼠身（腾空时微微拉长飞扑）
        this.px(mx - 2, dy - 2, airborne ? 7 : 6, 3, '#9ea7b0');
        this.px(mx - 1, dy - 2, 4, 1, '#ced4da');
        // 红鼻尖 + 粉耳朵 + 发射天线
        this.px(right ? mx + (airborne ? 5 : 4) : mx - 3, dy - 1, 1, 1, '#e63946');
        this.px(right ? mx + 1 : mx - 1, dy - 3, 2, 1, '#ff8fab');
        this.px(mx, dy - 5, 1, 3, '#495057');
        if (Math.floor(t * 10) % 2 === 0) this.px(mx, dy - 6, 1, 1, '#ff4d6d');
      }
    }

    /** 🐦🪰🪲 绘制屋内乱飞的小鸟、嗡嗡小飞虫、床底爬出的小爬虫（支持点击拍死/赶走与猫咪扑抓！） */
    drawIndoorCritter(cr, t) {
      const cx = Math.round(cr.x);
      const cy = Math.round(cr.y);
      const cz = Math.max(0, Math.round(cr.z || 0));
      const dy = cy - cz;
      const right = (cr.dir || 1) >= 0;

      if (cr.kind === 'bird') {
        // 地上小投影
        this.px(cx, cy + 2, 4, 1, 'rgba(35,18,10,0.16)');
        const flap = Math.floor(t * 14) % 2;
        this.px(cx, dy + 1, 5, 3, cr.color || '#4ea8de');
        this.px(cx + 1, dy + 2, 3, 2, '#f8f9fa');
        this.px(right ? cx + 4 : cx - 1, dy, 2, 2, '#1d3557');
        this.px(right ? cx + 6 : cx - 2, dy + 1, 2, 1, '#ffd166');
        this.px(right ? cx - 2 : cx + 5, dy + 1, 2, 1, '#1d3557');
        if (flap) {
          this.px(cx + 1, dy - 2, 3, 3, '#90e0ef');
          this.px(cx + 2, dy - 3, 2, 1, '#ffffff');
        } else {
          this.px(cx + 1, dy + 3, 3, 2, '#90e0ef');
        }
      } else if (cr.kind === 'bug') {
        this.px(cx, cy + 2, 2, 1, 'rgba(35,18,10,0.12)');
        const wUp = Math.floor(t * 24) % 2;
        this.px(cx, dy, 3, 2, '#22222a');
        this.px(right ? cx + 2 : cx, dy, 1, 1, '#e63946');
        if (wUp) {
          this.px(cx - 1, dy - 2, 2, 2, 'rgba(220,245,255,0.85)');
          this.px(cx + 2, dy - 2, 2, 2, 'rgba(220,245,255,0.85)');
        } else {
          this.px(cx - 2, dy, 2, 2, 'rgba(220,245,255,0.72)');
          this.px(cx + 3, dy, 2, 2, 'rgba(220,245,255,0.72)');
        }
      } else {
        // 地板爬行小爬虫（6条快速倒腾小腿 + 触角！）
        const leg = Math.floor(t * 18) % 2;
        this.px(cx, cy, 5, 3, '#4a2511');
        this.px(cx + 1, cy + 1, 3, 1, '#7f4222');
        this.px(right ? cx + 5 : cx - 2, cy - 1, 2, 1, '#2b160a');
        this.px(right ? cx + 5 : cx - 2, cy + 3, 2, 1, '#2b160a');
        this.px(cx + leg, cy - 1, 1, 1, '#2b160a');
        this.px(cx + 2 + (1 - leg), cy - 1, 1, 1, '#2b160a');
        this.px(cx + (1 - leg), cy + 3, 1, 1, '#2b160a');
        this.px(cx + 2 + leg, cy + 3, 1, 1, '#2b160a');
      }
    }

    /** 🔌 V0.8.7 紧贴墙面超薄扫地机充电基座（墙面插座 + L型拐弯电源线接入侧边，大幅减少占地；装修绿/红净空框实时切换！） */
    drawRobotDock(game, t, pos = null, dockId = 'robotDock') {
      const vacList = (game.robotVacs && game.robotVacs.length > 0) ? game.robotVacs : (game.robotVac ? [game.robotVac] : []);
      const v = vacList.find((r) => r && r.dockUid === dockId) || vacList[0] || {};
      const bx = Math.round(pos ? pos.x : ((v.dockX || 18) - 8));
      const by = Math.round(pos ? pos.y : ((v.dockY || 102) - 10));
      const dx = bx + 8;
      const dy = by + 9;
      const bat = Math.max(0, Math.min(100, Number.isFinite(v.battery) ? v.battery : 100));
      const charging = v.mode === 'charging';

      // 🛠️ 装修模式下画出紧凑净空区虚线框：合规亮绿，撞到家具变亮红（丝毫不卡拖动，点完成统一校验！）
      if (game.editMode && pos) {
        const cx = bx - 4;
        const cy = by;
        const cw = 24, ch = 20;
        const ok = game.isRobotDockClear ? game.isRobotDockClear(pos.x, pos.y, dockId) : true;
        const col = ok ? 'rgba(0, 245, 160, 0.88)' : 'rgba(255, 77, 109, 0.96)';
        for (let i = 0; i < cw; i += 4) {
          this.px(cx + i, cy, 2, 1, col);
          this.px(cx + i, cy + ch, 2, 1, col);
        }
        for (let j = 0; j < ch; j += 4) {
          this.px(cx, cy + j, 1, 2, col);
          this.px(cx + cw, cy + j, 1, 2, col);
        }
      }

      // === 1. 墙面 86 型电源插座（错位贴在上方墙面 + L型拐弯黑色电源线优雅接入紧贴墙的基座侧边！） ===
      const sx = dx + 1;
      const sy = by - 9;
      this.px(sx - 1, sy + 1, 9, 7, 'rgba(35,18,10,0.14)');
      this.px(sx, sy, 7, 7, '#f8f9fa');
      this.px(sx, sy, 7, 1, '#ffffff');
      this.px(sx, sy + 6, 7, 1, '#ced4da');
      // 两孔插槽 + 通电状态微灯
      this.px(sx + 1, sy + 1, 1, 2, '#2b2d42');
      this.px(sx + 4, sy + 1, 1, 2, '#2b2d42');
      this.px(sx + 5, sy + 1, 1, 1, charging ? '#52b788' : '#e63946');
      // 黑色插头 + L 型拐弯贴墙电源线（先垂直下垂、再拐弯水平接入基座右上背板！）
      this.px(sx + 1, sy + 4, 4, 2, '#2b2d42');
      this.px(sx + 2, sy + 6, 2, 4, '#212529');
      this.px(dx, sy + 9, 4, 1, '#212529');
      this.px(dx, sy + 10, 1, 2, '#2b2d42');

      // === 2. 紧贴墙脚的超薄充电基座本体 + 极窄落地充电唇片 ===
      this.px(dx - 8, dy + 1, 16, 3, '#2b2d42');
      this.px(dx - 7, dy + 2, 14, 1, '#3d405b');
      this.px(dx - 6, dy - 7, 12, 8, '#343a40');
      this.px(dx - 5, dy - 6, 10, 6, '#495057');
      this.px(dx - 5, dy - 7, 10, 1, '#6c757d');
      // 金色充电触片
      this.px(dx - 3, dy + 1, 2, 1, '#ffd166');
      this.px(dx + 1, dy + 1, 2, 1, '#ffd166');

      // === 3. 顶部呼吸状态灯 + 实时电量槽 ===
      const led = v.mode === 'stuck'
        ? (Math.floor(t * 7) % 2 === 0 ? '#ff5e7e' : '#ffd166')
        : charging
          ? (Math.floor(t * 4) % 2 === 0 ? '#52b788' : '#b7e4c7')
          : (v.mode === 'returning' ? '#ffd166' : (v.mode === 'docked' ? '#72efdd' : '#48cae4'));
      this.px(dx - 1, dy - 5, 2, 1, led);
      this.px(dx - 4, dy - 3, 8, 2, '#1b1d24');
      const fillW = Math.max(1, Math.round((bat / 100) * 8));
      const barCol = bat <= 20 ? '#ff5e7e' : (bat <= 50 ? '#ffd166' : '#52b788');
      this.px(dx - 4, dy - 3, fillW, 2, barCol);
    }

    /** 🤖 智能扫地机器人（带电量指示灯、专属回充底座、卡住红灯求助、猫咪稳坐圆盘顶面！） */
    drawRobotVac(game, t, vacObj = null) {
      const v = vacObj || game.robotVac;
      if (!v) return;
      const vx = Math.round(v.x);
      const vy = Math.round(v.y);
      const mode = v.mode || (v.active ? 'cleaning' : 'docked');
      const isMoving = mode === 'cleaning' || mode === 'returning';
      const bat = Math.max(0, Math.min(100, Number.isFinite(v.battery) ? v.battery : 100));
      // 柔和贴地投影
      this.px(vx - 7, vy + 3, 14, 2, 'rgba(30, 18, 12, 0.28)');
      // 旋转小边刷（仅清扫巡航时高速扫尘！）
      if (mode === 'cleaning') {
        const sw = Math.floor(t * 14) % 2;
        this.px(vx - 9, vy + 1 + sw, 2, 1, '#72efdd');
        this.px(vx + 7, vy + 2 - sw, 2, 1, '#72efdd');
      }
      // 底部深灰防撞圈 + 机身侧边
      this.px(vx - 7, vy + 1, 14, 3, '#343a40');
      this.px(vx - 6, vy + 3, 12, 1, '#212529');
      // 顶部银白圆盘机身
      this.px(vx - 7, vy - 1, 14, 3, '#dee2e6');
      this.px(vx - 5, vy - 2, 10, 4, '#f8f9fa');
      // 激光导航雷达小圆顶 + 模式电量 LED 灯环
      this.px(vx - 2, vy - 2, 4, 2, '#adb5bd');
      const ledColor = mode === 'stuck'
        ? (Math.floor(t * 8) % 2 === 0 ? '#e63946' : '#ffd166')
        : mode === 'charging'
          ? (Math.floor(t * 3.5) % 2 === 0 ? '#52b788' : '#b7e4c7')
          : mode === 'returning'
            ? (Math.floor(t * 6) % 2 === 0 ? '#ffd166' : '#ff5e7e')
            : mode === 'cleaning'
              ? (bat <= 25 ? '#ff5e7e' : (Math.floor(t * 4) % 2 === 0 ? '#00f5d4' : '#72efdd'))
              : '#48cae4';
      this.px(vx - 1, vy - 2, 2, 1, ledColor);
      // 方向前进小指示灯
      const fOff = (v.dir || 1) >= 0 ? 4 : -5;
      this.px(vx + fOff, vy, 1, 1, isMoving ? '#48cae4' : '#6c757d');
      // 🆘 回充被家具挡住卡住求助感叹号（闪烁提醒玩家点我抱回充电座！）
      if (mode === 'stuck' && Math.floor(t * 5) % 2 === 0) {
        this.px(vx - 1, vy - 11, 3, 5, '#e63946');
        this.px(vx, vy - 10, 1, 3, '#fff3b0');
        this.px(vx - 1, vy - 5, 3, 2, '#e63946');
      } else if (isMoving && !v.riderCatId) {
        // 工作中/低电时在机身顶部浮现超迷你 8px 电量条
        this.px(vx - 4, vy - 5, 8, 2, 'rgba(25, 20, 18, 0.72)');
        const bw = Math.max(1, Math.round((bat / 100) * 6));
        const bc = bat <= 20 ? '#ff5e7e' : (bat <= 50 ? '#ffd166' : '#72efdd');
        this.px(vx - 3, vy - 5, bw, 1, bc);
      }
    }

    /** 🧲 限时自动滚毛吸尘球（60 秒全屋自动翻滚吸粘毛团与脏污！） */
    drawFurRoller(game, t) {
      const r = game.furRoller;
      if (!r || !r.active) return;
      const rx = Math.round(r.x);
      const ry = Math.round(r.y);
      const ph = Math.floor(r.spinPhase || t * 14) % 4;
      this.px(rx - 4, ry + 3, 8, 1, 'rgba(30, 18, 12, 0.25)');
      // 绒毛粘尘滚球本体（粉+青双色条纹高速自转！）
      this.px(rx - 3, ry - 4, 6, 7, '#ff8fab');
      this.px(rx - 4, ry - 3, 8, 5, '#ff8fab');
      if (ph === 0 || ph === 2) {
        this.px(rx - 1, ry - 4, 2, 7, '#72efdd');
      } else {
        this.px(rx - 4, ry - 1, 8, 2, '#72efdd');
      }
      // 高光白点
      this.px(rx - 2, ry - 3, 2, 1, '#fffdf7');
      // 外圈粘毛小绒点
      const spark = Math.floor(t * 10) % 2;
      this.px(rx + (spark ? 4 : -5), ry - 2, 1, 1, '#caf0f8');
    }

    /** 🧼 无线洗脱一体机手持拖拽刷头（可探进沙发底/床底/桌底清理脏污和浮毛！） */
    drawMopTool(game, t) {
      if (!game.mopMode || !game.mopPos) return;
      const mx = Math.round(game.mopPos.x);
      const my = Math.round(game.mopPos.y);
      const scrubbing = Boolean(game.mopPos.active);
      const vib = scrubbing ? (Math.floor(t * 24) % 2) : 0;

      // 洗地水雾光晕（伸进家具底或拖拽擦地时格外清晰！）
      if (scrubbing) {
        this.ctx.fillStyle = 'rgba(114, 239, 221, 0.24)';
        this.ctx.beginPath();
        this.ctx.arc(mx, my + 1, 11, 0, Math.PI * 2);
        this.ctx.fill();
      }

      // 底部高速滚刷头
      this.px(mx - 8, my + 2, 16, 2, 'rgba(30, 18, 12, 0.24)');
      this.px(mx - 8, my - 1, 16, 4, '#2b3340');
      this.px(mx - 7, my, 14, 2, scrubbing ? (vib ? '#48cae4' : '#90e0ef') : '#adb5bd');
      // 滚刷保护白盖
      this.px(mx - 7, my - 2, 14, 2, '#f8f9fa');
      this.px(mx - 2, my - 2, 4, 1, '#00b4d8');

      // 斜向上延伸的净水箱机身 + 无线手持杆（伸进沙发底时只露出倾斜长杆与水箱！）
      for (let i = 0; i < 16; i++) {
        const pxX = mx + Math.round(i * 0.45);
        const pxY = my - 3 - i;
        this.px(pxX, pxY, 2, 2, i >= 3 && i <= 10 ? '#48cae4' : '#e9ecef');
        if (i >= 4 && i <= 9) {
          this.px(pxX - 1, pxY, 1, 1, '#caf0f8');
        }
      }
      // 顶部握把
      this.px(mx + 6, my - 21, 5, 2, '#2b3340');
      this.px(mx + 7, my - 20, 2, 1, '#00f5d4');
    }

    /** 🌧️ V0.8.7 地板室内雨水积水（晶莹蓝绿透明水洼 + 下雨时跳动的水花涟漪，猫咪会凑过来舔！） */
    drawRainPuddles(game, t) {
      const list = game.rainPuddles || [];
      if (list.length === 0) return;
      const isRaining = (game.weatherCondition === 'rain' || game.weatherCondition === 'storm') && game.windowOpen;
      for (const p of list) {
        const x = Math.round(p.x), y = Math.round(p.y);
        const r = Math.max(3, Math.round(p.r || 5));
        const fade = Math.min(1, (p.life || 20) / 10);
        const a1 = (0.34 * fade).toFixed(2);
        const a2 = (0.55 * fade).toFixed(2);
        this.px(x - r, y - 1, r * 2, 3, `rgba(72, 202, 228, ${a1})`);
        this.px(x - r + 2, y - 2, Math.max(2, (r - 2) * 2), 5, `rgba(144, 224, 239, ${a1})`);
        this.px(x - r + 2, y - 1, Math.max(2, r - 1), 1, `rgba(202, 240, 248, ${a2})`);
        if (isRaining && Math.floor(t * 7 + x) % 3 === 0) {
          this.px(x - 1, y - 3, 1, 1, '#caf0f8');
          this.px(x + 2, y - 2, 1, 1, '#90e0ef');
        }
      }
    }

    /** 🌧️ V0.8.7 下雨/暴雨没关窗时，斜吹打进屋里的像素雨丝与窗下水花！ */
    drawIndoorWindowRain(game, t) {
      if (!game.windowOpen) return;
      const cond = game.weatherCondition;
      if (cond !== 'rain' && cond !== 'storm') return;
      const wins = game.getWindowXs ? game.getWindowXs() : [50];
      const count = cond === 'storm' ? 14 : 8;
      const col = cond === 'storm' ? 'rgba(202, 240, 248, 0.72)' : 'rgba(144, 224, 239, 0.58)';
      for (const wx of wins) {
        for (let i = 0; i < count; i++) {
          const prog = ((t * (cond === 'storm' ? 2.4 : 1.7) + i * 0.23) % 1);
          const rx = wx + 5 + ((i * 11) % 36) + prog * (cond === 'storm' ? 12 : 6);
          const ry = 36 + prog * 92;
          this.px(rx, ry, 1, 3, col);
          if (prog > 0.90) {
            this.px(rx - 1, ry + 2, 3, 1, 'rgba(202, 240, 248, 0.65)');
          }
        }
      }
    }

    /** 💨 长期关窗低新风度时，屋内空气中缓慢飘散的猫毛絮与微尘粒子 */
    drawLowFreshAirMotes(game, t) {
      const air = Number.isFinite(game.freshAir) ? game.freshAir : 92;
      if (air >= 68) return;
      const worldW = game.getWorldWidth ? game.getWorldWidth() : this.W;
      const count = Math.min(24, Math.max(4, Math.round((68 - air) * 0.36)));
      const alpha = Math.min(0.75, 0.22 + ((68 - air) / 68) * 0.52);
      for (let i = 0; i < count; i++) {
        const fx = ((i * 37 + Math.sin(t * 0.9 + i * 1.7) * 9 + t * 2.2) % (worldW - 12)) + 6;
        const fy = 42 + ((i * 23 + Math.cos(t * 0.75 + i * 1.3) * 7 + t * 1.4) % 146);
        this.px(fx, fy, 2, 1, i % 2 === 0 ? `rgba(255,245,226,${alpha.toFixed(2)})` : `rgba(218,194,166,${alpha.toFixed(2)})`);
        if (i % 3 === 0) this.px(fx + 1, fy + 1, 1, 1, `rgba(255,245,226,${(alpha * 0.75).toFixed(2)})`);
      }
    }

    render(game, t) {
      this.ctx.save();
      // 轻微屏震（Screen Shake Juice）
      if (game.shakeTime > 0) {
        const sx = (Math.random() - 0.5) * 2 * game.shakeMag;
        const sy = (Math.random() - 0.5) * 2 * game.shakeMag;
        this.ctx.translate(Math.round(sx), Math.round(sy));
      }

      // 🏡 横向全景镜头平移（始终维持 144x204 黄金近景比例，绝不缩小猫咪！）
      this.ctx.save();
      const camX = Math.round(game.cameraX || 0);
      if (camX) this.ctx.translate(-camX, 0);

      this.drawRoom(game, t);
      this.drawRainPuddles(game, t);

      // 统一 2.5D Y 轴前后遮挡渲染队列：覆盖全屋基础件 + 所有加购立式家具/碗盆/猫砂盆前边框 + 电动老鼠 + 所有猫猫！
      const queue = [];
      const allItems = game.getAllFurnitureItems ? game.getAllFurnitureItems() : [];
      const postOverlays = [];
      for (const f of allItems) {
        const pos = { x: f.x, y: f.y };
        if (f.kind === 'sofa') {
          queue.push({ sortY: f.y + 23.5, z: 0, draw: () => this.drawSofa(game, pos, t) });
        } else if (f.kind === 'cozyBed') {
          queue.push({ sortY: f.y + 22.5, z: 0, draw: () => this.drawCozyBed(game, pos, t) });
        } else if (f.kind === 'fishTank') {
          queue.push({ sortY: f.y + 24, z: 0, draw: () => this.drawFishTank(game, t, pos) });
        } else if (f.kind === 'cardboardBox') {
          const boxSpotId = f.isExtra ? `${f.id}_box` : 'cardboardBox';
          queue.push({ sortY: f.y + 18, z: 0, draw: () => this.drawCardboardBox(game, t, pos, boxSpotId) });
          postOverlays.push(() => {
            const boxCats = (game.cats || []).filter((c) =>
              (c.state === 'hide_box' && c.spotId === boxSpotId) ||
              (c.state === 'stress' && c.spotId === boxSpotId)
            ).slice(0, 2);
            if (boxCats.length > 0) {
              this.drawSmartLitterStatusBubble(pos, boxCats, t, { cx: f.x + 13, topY: f.y - 13, dotA: '#f4a261', dotB: '#ffd166' });
            }
          });
        } else if (f.kind === 'catTree') {
          const houseSpotId = f.isExtra ? `${f.id}_treeHouse` : 'base_treeHouse';
          postOverlays.push(() => {
            const houseCats = (game.cats || []).filter((c) =>
              c.spotId === houseSpotId && c.state !== 'wander' && c.state !== 'jump' && c.state !== 'jump_prep' && c.state !== 'jump_slip' && c.state !== 'jump_fall'
            ).slice(0, 2);
            if (houseCats.length > 0) {
              this.drawSmartLitterStatusBubble(pos, houseCats, t, { cx: f.x + 20, topY: f.y + 24, dotA: '#2ecc71', dotB: '#72efdd' });
            }
          });
        } else if (f.kind === 'heater') {
          queue.push({ sortY: f.y + 14, z: 0, draw: () => this.drawHeater(game, t, pos) });
        } else if (f.kind === 'foodBowl') {
          queue.push({ sortY: f.y + 6, z: 0, draw: () => this.drawFoodBowl(game, t, pos) });
        } else if (f.kind === 'waterBowl') {
          queue.push({ sortY: f.y + 6, z: 0, draw: () => this.drawWaterBowl(game, t, pos) });
        } else if (f.kind === 'waterFountain') {
          queue.push({ sortY: f.y + 6, z: 0, draw: () => this.drawWaterFountain(game, t, pos) });
        } else if (f.kind === 'litterBox') {
          queue.push({ sortY: f.y + 18, z: 0, draw: () => this.drawLitterFrontLip(game, pos) });
        } else if (f.kind === 'bookshelf') {
          queue.push({ sortY: 96, z: 0, draw: () => this.drawBookshelf(pos) });
        } else if (f.kind === 'hammockPod') {
          const hamSpotId = f.isExtra ? `${f.id}_hammock` : 'base_hammockPod_hammock';
          queue.push({ sortY: 97, z: 0, draw: () => this.drawHammockPod(pos, t, game) });
          postOverlays.push(() => {
            const hamCats = (game.cats || []).filter((c) =>
              c.spotId === hamSpotId && c.state !== 'wander' && c.state !== 'jump' && c.state !== 'jump_prep' && c.state !== 'jump_slip' && c.state !== 'jump_fall'
            ).slice(0, 2);
            if (hamCats.length > 0) {
              this.drawSmartLitterStatusBubble(pos, hamCats, t, { cx: f.x + 11, topY: f.y - 12, dotA: '#48cae4', dotB: '#90e0ef' });
            }
          });
        } else if (f.kind === 'table') {
          // 🪵 V0.8.4 原木小餐桌 2.5D 真镂空双层渲染：后腿+投影(y+11) < 穿行猫咪(y+12~17) < 桌面+前腿(y+18)
          queue.push({ sortY: f.y + 11, z: 0, draw: () => this.drawWoodTableBack(pos) });
          queue.push({ sortY: f.y + 18, z: 0, draw: () => this.drawWoodTableFront(pos) });
        } else if (f.kind === 'cactusScratcher') {
          queue.push({ sortY: f.y + 20, z: 0, draw: () => this.drawCactusScratcher(pos, game, t) });
        } else if (f.kind === 'catWheel') {
          // 🎡 V0.8.4 仓鼠轮式猫跑轮 2.5D 双层渲染：后层支架辐条跑道(y+18) < 轮内狂奔猫咪(y+21) < 前层开放木框(y+23)
          const wId = f.id;
          queue.push({ sortY: f.y + 18, z: 0, draw: () => this.drawCatWheelBack(pos, game, t, wId) });
          queue.push({ sortY: f.y + 23, z: 0, draw: () => this.drawCatWheelFront(pos, game, t, wId) });
        } else if (f.kind === 'catGrass') {
          queue.push({ sortY: f.y + 11, z: 0, draw: () => this.drawCatGrass(pos, t) });
        } else if (f.kind === 'retroTv') {
          queue.push({ sortY: f.y + 20, z: 0, draw: () => this.drawRetroTv(pos, game, t) });
        } else if (f.kind === 'miniPiano') {
          queue.push({ sortY: f.y + 12, z: 0, draw: () => this.drawMiniPiano(pos, t) });
        } else if (f.kind === 'xmasTree') {
          queue.push({ sortY: f.y + 26, z: 0, draw: () => this.drawXmasTree(pos, t) });
        } else if (f.kind === 'cnyLantern') {
          queue.push({ sortY: 96, z: 0, draw: () => this.drawCnyLantern(pos, t) });
        } else if (f.kind === 'pumpkinLamp') {
          queue.push({ sortY: f.y + 13, z: 0, draw: () => this.drawPumpkinLamp(pos, t) });
        } else if (f.kind === 'plantStand') {
          queue.push({ sortY: f.y + 21, z: 0, draw: () => this.drawPlantStand(pos) });
        } else if (f.kind === 'autoFeeder') {
          queue.push({ sortY: f.y + 15, z: 0, draw: () => this.drawAutoFeeder(pos, game, t) });
        } else if (f.kind === 'smartLitter') {
          const slId = f.id;
          queue.push({ sortY: f.y + 18, z: 0, draw: () => this.drawSmartLitter(pos, game, t, slId) });
          postOverlays.push(() => {
            const occ = (game.cats || []).filter((c) => (c.state === 'poop' || c.state === 'bury') && c.inSmartLitterId === slId).slice(0, 2);
            if (occ.length > 0) this.drawSmartLitterStatusBubble(pos, occ, t);
          });
        } else if (f.kind === 'robotDock') {
          const dkId = f.id;
          queue.push({ sortY: f.y + 12, z: 0, draw: () => this.drawRobotDock(game, t, pos, dkId) });
        } else if (f.kind === 'catTent') {
          const tentSpotId = f.isExtra ? `${f.id}_tent` : 'base_catTent_tent';
          queue.push({ sortY: f.y + 17, z: 0, draw: () => this.drawCatTent(pos) });
          postOverlays.push(() => {
            const tentCats = (game.cats || []).filter((c) =>
              c.spotId === tentSpotId && c.state !== 'wander' && c.state !== 'jump' && c.state !== 'jump_prep' && c.state !== 'jump_slip' && c.state !== 'jump_fall'
            ).slice(0, 2);
            if (tentCats.length > 0) {
              this.drawSmartLitterStatusBubble(pos, tentCats, t, { cx: f.x + 11, topY: f.y - 14, dotA: '#2ecc71', dotB: '#ffd166' });
            }
          });
        }
      }
      queue.push({ sortY: 188, z: 0, draw: () => this.drawYarnBall() });
      if (game.shelfCup && game.shelfCup.fallen) {
        queue.push({ sortY: Math.round(game.shelfCup.y) + 2, z: 0, draw: () => this.drawFallenCup(game) });
      }
      if (game.rcMouse && game.rcMouse.active) {
        const mSortY = game.rcMouse.stuckUnder
          ? (game.rcMouse.stuckUnder === 'bed' ? 115 : game.rcMouse.stuckUnder === 'sofa' ? 113 : (game.rcMouse.y + 1))
          : (game.rcMouse.y + 2);
        queue.push({ sortY: mSortY, z: game.rcMouse.z || 0, draw: () => this.drawRcMouse(game, t) });
      }
      if (game.furniture && game.furniture.robotVac) {
        const vacList = (game.robotVacs && game.robotVacs.length > 0) ? game.robotVacs : (game.robotVac ? [game.robotVac] : []);
        for (const rv of vacList) {
          if (!rv) continue;
          if (game.getDockForRobot && !game.getDockForRobot(rv)) continue;
          queue.push({ sortY: rv.y + 4, z: 0, draw: () => this.drawRobotVac(game, t, rv) });
        }
      }
      if (game.furRoller && game.furRoller.active) {
        queue.push({ sortY: game.furRoller.y + 3, z: 0, draw: () => this.drawFurRoller(game, t) });
      }
      if (Array.isArray(game.indoorCritters)) {
        for (const cr of game.indoorCritters) {
          queue.push({
            sortY: cr.kind === 'crawler' ? (cr.y + 2) : 206,
            z: cr.z || 0,
            draw: () => this.drawIndoorCritter(cr, t),
          });
        }
      }
      // 精准 2.5D 高台家具景深表（同时自动读取所有加购大床/沙发/猫爬架点位的 sp.depthY！）
      const PERCH_DEPTH = {
        wallShelf: 98,
        windowSill: 98,
        windowSill2: 98,
        windowSill3: 98,
        catwalkL: 98,
        catwalkR: 98,
        treeTop: 102,
        treeMid: 102,
        sofaLeft: 108,
        sofaRight: 108,
        bedLeft: 109,
        bedRight: 109,
      };
      const getPerchDepth = (spotId) => {
        if (!spotId) return null;
        if (PERCH_DEPTH[spotId]) return PERCH_DEPTH[spotId];
        const sp = C.SPOTS && C.SPOTS[spotId];
        return sp && Number.isFinite(sp.depthY) ? sp.depthY : null;
      };
      for (const cat of game.cats) {
        let cSortY = cat.y + 9;
        const pDepth = getPerchDepth(cat.spotId);
        if (cat.state === 'hide_under') {
          if (String(cat.spotId || '').endsWith('_underTable') && pDepth !== null) {
            cSortY = pDepth;
          } else {
            cSortY = (cat.spotId === 'underBed' || String(cat.spotId || '').endsWith('_underBed')) ? 115 : 113;
          }
        } else if (cat.state === 'carried_by_mom' && cat.carriedByMomId) {
          const mom = game.cats.find((m) => m.id === cat.carriedByMomId);
          cSortY = mom ? (mom.y + 11.5) : (cat.y + 11);
        } else if (cat.state === 'ride_vac' && game.robotVac) {
          cSortY = game.robotVac.y + 5.2;
        } else if (cat.state === 'peek_behind') {
          cSortY = Number.isFinite(cat.peekSortY) ? cat.peekSortY : (cat.y + 4);
        } else if (cat.state !== 'jump' && cat.state !== 'jump_slip' && cat.state !== 'jump_fall' && pDepth !== null) {
          cSortY = pDepth;
        } else if (cat.state === 'jump' && cat.jump && pDepth !== null) {
          const startDepth = cat.jump.sy + 9;
          cSortY = startDepth + (pDepth - startDepth) * (cat.jump.t || 0);
        }
        queue.push({ sortY: cSortY, z: cat.z || 0, draw: () => this.drawCat(cat, game, t) });
      }

      queue.sort((a, b) => {
        if (Math.abs(a.sortY - b.sortY) > 0.5) return a.sortY - b.sortY;
        return a.z - b.z;
      });
      for (const item of queue) {
        item.draw();
      }
      for (const drawOv of postOverlays) {
        drawOv();
      }

      if (game.activeFight && game.activeFight.phase === 'brawl') {
        this.drawFightCloud(game.activeFight, t);
      }

      this.drawLowFreshAirMotes(game, t);
      this.drawIndoorWindowRain(game, t);
      this.drawParticles(game);
      this.drawWand(game, t);
      this.drawMopTool(game, t);

      if (game.editMode) {
        this.drawEditOverlay(game, t);
      }

      this.ctx.restore();

      // 🪟 关闭窗帘时的温馨微暗遮光氛围（遮光绒帘更暗一点，保留猫咪清晰度！）
      if (game.curtainClosed) {
        const cStyle = (C.CURTAIN_STYLES && C.CURTAIN_STYLES[game.curtainStyle]) || { dimAlpha: 0.14 };
        const a = Math.max(0.08, Math.min(0.24, cStyle.dimAlpha || 0.14));
        this.ctx.fillStyle = cStyle.pattern === 'starry'
          ? `rgba(16, 20, 40, ${a.toFixed(3)})`
          : `rgba(28, 19, 14, ${a.toFixed(3)})`;
        this.ctx.fillRect(0, 0, this.W, this.H);
      }

      // 🌅 V0.7.0 丝滑渐进昼夜环境氛围滤镜（按现实分钟平滑淡入淡出，彻底告别 6 点瞬间闪切！）
      const dl = game.getDaylightState ? game.getDaylightState() : { nightFactor: game.timeOfDay === 'night' ? 1 : 0, sunsetFactor: game.timeOfDay === 'sunset' ? 1 : 0 };
      if (dl.sunsetFactor > 0.03) {
        this.ctx.fillStyle = `rgba(255, 140, 75, ${(dl.sunsetFactor * 0.09).toFixed(3)})`;
        this.ctx.fillRect(0, 0, this.W, this.H);
      }
      if (dl.nightFactor > 0.03) {
        this.ctx.fillStyle = `rgba(20, 28, 56, ${(dl.nightFactor * 0.16).toFixed(3)})`;
        this.ctx.fillRect(0, 0, this.W, this.H);
      }

      // 横向全景小地图胶囊条（屏幕空间置顶）
      this.drawPanoramicMinimap(game);

      // 📸 萌宠抓拍相机闪光灯与取景框闪烁特效！
      if (game.photoFlashTimer > 0) {
        const p = Math.min(1, game.photoFlashTimer / 0.62);
        this.ctx.fillStyle = `rgba(255, 253, 240, ${(p * p * 0.85).toFixed(3)})`;
        this.ctx.fillRect(0, 0, this.W, this.H);
        const cornerA = Math.min(0.9, p * 1.4).toFixed(3);
        const fc = `rgba(255, 209, 102, ${cornerA})`;
        this.px(6, 6, 10, 2, fc); this.px(6, 6, 2, 10, fc);
        this.px(this.W - 16, 6, 10, 2, fc); this.px(this.W - 8, 6, 2, 10, fc);
        this.px(6, this.H - 8, 10, 2, fc); this.px(6, this.H - 16, 2, 10, fc);
        this.px(this.W - 16, this.H - 8, 10, 2, fc); this.px(this.W - 8, this.H - 16, 2, 10, fc);
      }

      this.ctx.restore();
    }
  }

  /**
   * 静态工具：为图文卡片商店绘制精致 32x32 像素商品图
   */
  PixelRenderer.drawShopIcon = function (canvas, iconKey) {
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 32, 32);
    const p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

    if (iconKey === 'fishtank') {
      p(5, 7, 22, 16, '#3d5a80'); p(7, 9, 18, 12, '#48cae4'); p(7, 18, 18, 3, '#e9c46a');
      p(9, 13, 2, 5, '#2a9d8f'); p(14, 12, 4, 2, '#ff6b35'); p(13, 12, 1, 2, '#ffd166');
      p(20, 11, 1, 1, '#ffffff'); p(5, 23, 22, 5, '#7f5539');
    } else if (iconKey === 'castle') {
      p(6, 23, 20, 5, '#cdb4db'); p(14, 7, 4, 16, '#e2d4f0'); p(9, 17, 14, 6, '#b8a0d2');
      p(13, 19, 6, 4, '#4a2c1d'); p(8, 6, 16, 3, '#bde0fe'); p(23, 3, 1, 4, '#ffd166');
      p(24, 3, 4, 2, '#ff5e7e'); p(9, 14, 10, 2, '#ffe5ec');
    } else if (iconKey === 'fountain') {
      p(7, 17, 18, 9, '#e9ecef'); p(9, 15, 14, 4, '#48cae4'); p(14, 9, 4, 7, '#adb5bd');
      p(15, 7, 2, 3, '#90e0ef'); p(12, 11, 2, 5, '#90e0ef'); p(18, 11, 2, 5, '#90e0ef');
    } else if (iconKey === 'water_bowl') {
      // 💧 普通陶瓷猫水碗 32x32 像素图标
      p(6, 15, 20, 10, '#90e0ef'); p(7, 17, 18, 7, '#48cae4');
      p(8, 16, 16, 5, '#00b4d8'); p(10, 17, 7, 2, '#caf0f8'); p(14, 9, 4, 4, '#4cc9f0'); p(15, 7, 2, 2, '#90e0ef');
    } else if (iconKey === 'sofa') {
      p(4, 12, 24, 13, '#e6ccb2'); p(6, 9, 20, 5, '#f5ebe0'); p(7, 15, 18, 7, '#fffaf3');
      p(8, 12, 5, 4, '#ffcad4'); p(19, 12, 5, 4, '#bde0fe');
    } else if (iconKey === 'lamp') {
      p(15, 15, 2, 12, '#4a3b5c'); p(11, 26, 10, 2, '#4a3b5c'); p(9, 6, 14, 10, '#2d3142');
      p(10, 5, 12, 2, '#ffd166'); p(12, 9, 2, 2, '#ffe6a7'); p(18, 11, 2, 2, '#ffd166');
    } else if (iconKey === 'brush') {
      p(13, 18, 6, 10, '#e07a5f'); p(8, 7, 16, 11, '#f4a261'); p(10, 9, 12, 7, '#fff3d6');
      for (let x = 11; x <= 20; x += 3) for (let y = 10; y <= 14; y += 2) p(x, y, 1, 1, '#6b4c3e');
    } else if (iconKey === 'card') {
      p(4, 8, 24, 16, '#ffe6a7'); p(5, 9, 22, 14, '#fffdf7'); p(7, 11, 6, 6, '#f4a261');
      p(15, 12, 10, 2, '#6b4c3e'); p(15, 16, 7, 2, '#adb5bd'); p(22, 6, 4, 4, '#ff5e7e');
    } else if (iconKey === 'food') {
      p(6, 17, 20, 9, '#e9ecef'); p(8, 18, 16, 6, '#adb5bd'); p(9, 13, 14, 7, '#8d5524');
      p(11, 11, 10, 3, '#b0723b'); p(13, 13, 3, 2, '#ffe6a7'); p(18, 14, 3, 2, '#ffe6a7');
    } else if (iconKey === 'litter') {
      // 🪨 除臭豆腐猫砂袋 32x32 像素图标
      p(7, 6, 18, 3, '#48cae4'); p(9, 4, 14, 3, '#90e0ef');
      p(6, 9, 20, 18, '#8ecae6'); p(8, 11, 16, 14, '#fffdf7');
      p(10, 13, 12, 8, '#e9d8a6'); p(12, 15, 2, 2, '#cbb57c'); p(17, 16, 2, 2, '#cbb57c');
      p(13, 22, 6, 2, '#219ebc');
    } else if (iconKey === 'catnip') {
      p(14, 18, 4, 9, '#52b788'); p(8, 11, 8, 8, '#74c69d'); p(16, 9, 8, 8, '#52b788');
      p(12, 6, 8, 7, '#95d5b2'); p(10, 14, 2, 2, '#ffffff');
    } else if (iconKey === 'bed') {
      p(4, 7, 24, 6, '#7f4f24'); p(4, 13, 24, 12, '#fff8f0');
      p(6, 14, 8, 4, '#ffe5ec'); p(18, 14, 8, 4, '#e0fbfc');
      p(5, 18, 22, 8, '#e58e8e'); p(5, 18, 22, 2, '#f7c6c6');
    } else if (iconKey === 'heater') {
      p(6, 9, 20, 15, '#49403c'); p(8, 11, 16, 11, '#2b2422');
      p(10, 14, 12, 2, '#ff6b35'); p(10, 18, 12, 2, '#ff9f1c');
      p(10, 24, 12, 3, '#38302d');
    } else if (iconKey === 'aircon') {
      p(3, 9, 26, 10, '#f8f9fa'); p(4, 8, 24, 1, '#ffffff');
      p(3, 18, 26, 2, '#ced4da'); p(6, 16, 20, 2, '#495057');
      p(23, 11, 4, 2, '#00f5d4');
      p(8, 22, 4, 2, '#72efdd'); p(15, 23, 4, 2, '#72efdd'); p(22, 22, 4, 2, '#72efdd');
    } else if (iconKey === 'mouse') {
      p(6, 19, 4, 2, '#ff8fab'); p(10, 14, 13, 7, '#9ea7b0');
      p(23, 16, 3, 3, '#9ea7b0'); p(25, 16, 2, 2, '#e63946');
      p(18, 11, 4, 3, '#ff8fab'); p(14, 7, 2, 7, '#495057'); p(13, 5, 4, 3, '#ff4d6d');
    } else if (iconKey === 'gel') {
      p(10, 9, 12, 16, '#74c69d'); p(12, 6, 8, 3, '#ffffff');
      p(13, 13, 6, 6, '#ffffff'); p(15, 14, 2, 4, '#2d6a4f'); p(14, 15, 4, 2, '#2d6a4f');
    } else if (iconKey === 'meds') {
      p(6, 12, 10, 8, '#ff5e7e'); p(16, 12, 10, 8, '#ffffff');
      p(8, 14, 3, 2, '#ff9ebb'); p(12, 22, 8, 2, '#adb5bd');
    } else if (iconKey === 'sweater') {
      p(9, 10, 14, 14, '#ff8fab'); p(5, 12, 4, 8, '#ff8fab'); p(23, 12, 4, 8, '#ff8fab');
      p(9, 14, 14, 2, '#fff3d6'); p(9, 19, 14, 2, '#fff3d6'); p(12, 8, 8, 3, '#e56b6f');
    } else if (iconKey === 'tom') {
      p(9, 19, 14, 9, '#6b849e'); p(12, 20, 8, 8, '#f1f5f9');
      p(8, 9, 16, 11, '#6b849e'); p(8, 5, 4, 4, '#6b849e'); p(20, 5, 4, 4, '#6b849e');
      p(10, 12, 4, 3, '#ffe066'); p(18, 12, 4, 3, '#ffe066');
      p(11, 16, 10, 4, '#ffffff'); p(15, 16, 2, 2, '#222');
    } else if (iconKey === 'dora') {
      // 超还原圆滚滚蓝胖子 32x32 图标
      p(9, 19, 14, 10, '#1e96fc'); p(11, 20, 10, 8, '#ffffff');
      p(13, 24, 6, 1, '#5c677d'); p(14, 25, 4, 2, '#dee2e6');
      p(6, 21, 3, 3, '#ffffff'); p(23, 21, 3, 3, '#ffffff');
      p(9, 19, 14, 2, '#e63946'); p(14, 19, 4, 4, '#ffd166');
      p(9, 5, 14, 2, '#1e96fc'); p(7, 7, 18, 12, '#1e96fc');
      p(9, 10, 14, 9, '#ffffff');
      p(11, 7, 5, 6, '#ffffff'); p(16, 7, 5, 6, '#ffffff');
      p(15, 7, 1, 6, '#ced4da');
      p(13, 9, 2, 3, '#111111'); p(17, 9, 2, 3, '#111111');
      p(14, 12, 4, 3, '#e63946'); p(15, 12, 1, 1, '#ff8fa3');
      p(12, 16, 8, 1, '#333333'); p(9, 14, 2, 1, '#495057'); p(21, 14, 2, 1, '#495057');
    } else if (iconKey === 'panda') {
      // 🐼 超萌圆滚滚国宝大熊猫 32x32 图标（带脆绿嫩竹子！）
      p(8, 18, 16, 10, '#fcfcfc'); p(6, 18, 20, 4, '#1e1e24');
      p(6, 22, 4, 5, '#1e1e24'); p(22, 22, 4, 5, '#1e1e24');
      p(9, 26, 5, 3, '#1e1e24'); p(18, 26, 5, 3, '#1e1e24');
      p(8, 6, 16, 2, '#fcfcfc'); p(6, 8, 20, 11, '#fcfcfc');
      p(6, 4, 5, 4, '#1e1e24'); p(21, 4, 5, 4, '#1e1e24');
      p(8, 10, 5, 5, '#1e1e24'); p(19, 10, 5, 5, '#1e1e24');
      p(10, 12, 2, 2, '#ffffff'); p(20, 12, 2, 2, '#ffffff');
      p(14, 14, 4, 2, '#1e1e24'); p(14, 16, 4, 1, '#555555');
      p(8, 16, 2, 1, '#ff9ebb'); p(22, 16, 2, 1, '#ff9ebb');
      p(12, 22, 12, 3, '#52b788'); p(17, 22, 1, 3, '#2d6a4f'); p(24, 20, 4, 2, '#52b788');
    } else if (iconKey === 'garfield_vip') {
      p(8, 18, 16, 10, '#f77f00'); p(10, 20, 4, 2, '#2b211e'); p(18, 20, 4, 2, '#2b211e');
      p(7, 7, 18, 12, '#f77f00'); p(7, 4, 5, 3, '#f77f00'); p(20, 4, 5, 3, '#f77f00');
      p(9, 9, 7, 5, '#ffffff'); p(16, 9, 7, 5, '#ffffff');
      p(9, 9, 7, 2, '#f77f00'); p(16, 9, 7, 2, '#f77f00');
      p(12, 11, 2, 3, '#2b211e'); p(18, 11, 2, 3, '#2b211e');
      p(9, 14, 14, 5, '#ffdd99'); p(15, 14, 2, 2, '#ff8fab');
      p(10, 22, 12, 2, '#ffd166'); p(10, 24, 12, 2, '#e63946');
    } else if (iconKey === 'kitty') {
      p(9, 18, 14, 10, '#3a86ff'); p(9, 18, 14, 3, '#e63946'); p(11, 21, 2, 2, '#ffd166'); p(19, 21, 2, 2, '#ffd166');
      p(7, 7, 18, 11, '#ffffff'); p(7, 4, 5, 3, '#ffffff'); p(20, 4, 5, 3, '#ffffff');
      p(18, 4, 9, 5, '#e63946'); p(22, 6, 2, 2, '#ff8fa3');
      p(10, 12, 2, 3, '#1d1d24'); p(20, 12, 2, 3, '#1d1d24'); p(14, 14, 4, 2, '#ffd166');
      p(12, 22, 8, 5, '#e63946'); p(15, 20, 2, 2, '#52b788');
    } else if (iconKey === 'xiaohei') {
      p(10, 19, 12, 9, '#1e1e26'); p(8, 8, 16, 11, '#1e1e26');
      p(8, 4, 4, 4, '#1e1e26'); p(20, 4, 4, 4, '#1e1e26');
      p(10, 11, 4, 5, '#70e000'); p(18, 11, 4, 5, '#70e000');
      p(12, 12, 2, 3, '#111'); p(18, 12, 2, 3, '#111');
      p(2, 10, 5, 5, '#1e1e26'); p(4, 12, 1, 1, '#fff');
      p(25, 16, 5, 5, '#1e1e26'); p(27, 18, 1, 1, '#fff');
    } else if (iconKey === 'maneki') {
      p(8, 17, 16, 11, '#fffdf7'); p(9, 17, 14, 2, '#e63946'); p(14, 17, 4, 3, '#ffd166');
      p(12, 21, 8, 6, '#ffd166'); p(14, 23, 4, 2, '#d4822a');
      p(4, 11, 4, 7, '#fffdf7'); p(4, 11, 4, 2, '#ff9ebb');
      p(9, 6, 14, 11, '#fffdf7'); p(9, 3, 4, 3, '#f77f00'); p(19, 3, 4, 3, '#2b211e');
      p(11, 11, 3, 2, '#2b211e'); p(18, 11, 3, 2, '#2b211e'); p(15, 13, 2, 2, '#e63946');
    } else if (iconKey === 'luna') {
      p(11, 18, 10, 10, '#23203b'); p(9, 8, 14, 10, '#23203b');
      p(9, 3, 4, 5, '#23203b'); p(19, 3, 4, 5, '#23203b');
      p(10, 5, 2, 3, '#9d4edd'); p(20, 5, 2, 3, '#9d4edd');
      p(14, 9, 4, 2, '#ffd60a'); p(14, 11, 2, 1, '#ffd60a');
      p(11, 13, 3, 3, '#e63946'); p(18, 13, 3, 3, '#e63946');
    } else if (iconKey === 'chi') {
      p(11, 20, 10, 8, '#c8ccd0'); p(13, 21, 6, 7, '#ffffff');
      p(9, 10, 14, 10, '#c8ccd0'); p(11, 15, 10, 5, '#ffffff');
      p(9, 7, 4, 3, '#c8ccd0'); p(19, 7, 4, 3, '#c8ccd0');
      p(13, 10, 2, 3, '#5c636a'); p(17, 10, 2, 3, '#5c636a');
      p(11, 14, 3, 3, '#1d1d24'); p(18, 14, 3, 3, '#1d1d24');
      p(11, 14, 1, 1, '#fff'); p(18, 14, 1, 1, '#fff'); p(15, 17, 2, 2, '#ff9ebb');
    } else if (iconKey === 'totoro') {
      p(6, 12, 20, 16, '#7d858c'); p(8, 9, 16, 4, '#7d858c');
      p(9, 15, 14, 11, '#f4f1de');
      p(11, 17, 3, 2, '#5a626a'); p(18, 17, 3, 2, '#5a626a'); p(14, 21, 4, 2, '#5a626a');
      p(9, 3, 4, 6, '#7d858c'); p(19, 3, 4, 6, '#7d858c');
      p(10, 11, 3, 3, '#ffffff'); p(19, 11, 3, 3, '#ffffff');
      p(11, 11, 1, 2, '#111'); p(20, 11, 1, 2, '#111');
      p(14, 4, 5, 3, '#52b788'); p(16, 2, 4, 2, '#2d6a4f');
    } else if (iconKey === 'expand_cat') {
      // 🪪 猫窝扩容许可 (+2猫位)
      p(4, 7, 24, 18, '#ffd166'); p(6, 9, 20, 14, '#fffdf7');
      p(8, 12, 7, 7, '#f4a261'); p(8, 10, 2, 2, '#f4a261'); p(13, 10, 2, 2, '#f4a261');
      p(10, 14, 1, 2, '#2b211e'); p(13, 14, 1, 2, '#2b211e');
      p(19, 12, 2, 7, '#2a9d8f'); p(17, 14, 6, 2, '#2a9d8f');
    } else if (iconKey === 'expand_house') {
      // 🏗️ 房屋横厅扩容蓝图
      p(3, 6, 26, 20, '#1d3557'); p(5, 8, 22, 16, '#264653');
      p(6, 13, 8, 9, '#a8dadc'); p(15, 11, 11, 11, '#72efdd');
      p(15, 13, 1, 9, '#1d3557');
      p(17, 15, 3, 3, '#ffd166'); p(22, 15, 3, 3, '#ffd166');
      p(8, 10, 4, 2, '#ffd166'); p(12, 10, 2, 1, '#ffd166');
    } else if (iconKey === 'litterbox') {
      // 🪨 像素猫砂盆图标
      p(4, 11, 24, 15, '#8ecae6'); p(6, 13, 20, 11, '#e9d8a6');
      p(9, 16, 2, 2, '#cbb57c'); p(18, 19, 2, 2, '#cbb57c'); p(14, 17, 2, 2, '#cbb57c');
      p(4, 23, 24, 3, '#68b0d1');
    } else if (iconKey === 'box') {
      // 📦 快递纸箱图标
      p(6, 11, 20, 15, '#c68b59'); p(8, 13, 16, 10, '#6f4518');
      p(3, 12, 4, 9, '#ddb892'); p(25, 12, 4, 9, '#ddb892');
    } else if (iconKey === 'rug') {
      // 🧶 温暖编织地毯图标
      p(4, 10, 24, 14, '#e9c46a'); p(7, 8, 18, 18, '#e9c46a');
      p(7, 11, 18, 12, '#f4d58d'); p(10, 13, 12, 8, '#e76f51'); p(12, 15, 8, 4, '#f4d58d');
    } else if (iconKey === 'table') {
      p(4, 10, 24, 5, '#c89b6e'); p(5, 11, 22, 3, '#ddb892');
      p(6, 15, 3, 11, '#8d5b3e'); p(23, 15, 3, 11, '#8d5b3e');
      p(20, 6, 4, 4, '#fffdf7'); p(20, 4, 4, 2, '#ff8fab');
    } else if (iconKey === 'bookshelf') {
      p(6, 4, 20, 24, '#7f5539'); p(8, 6, 16, 6, '#4a3222'); p(8, 14, 16, 6, '#4a3222'); p(8, 22, 16, 4, '#4a3222');
      p(9, 7, 3, 5, '#e63946'); p(13, 7, 3, 5, '#457b9d'); p(17, 7, 3, 5, '#e9c46a');
      p(10, 15, 3, 5, '#2a9d8f'); p(15, 15, 4, 5, '#ff8fab');
    } else if (iconKey === 'cactus') {
      p(10, 22, 12, 5, '#ddb892'); p(14, 7, 4, 16, '#52b788');
      p(8, 12, 6, 3, '#52b788'); p(8, 9, 3, 4, '#52b788');
      p(18, 14, 6, 3, '#52b788'); p(21, 11, 3, 4, '#52b788');
      p(14, 4, 4, 3, '#ff5e7e');
    } else if (iconKey === 'cat_wheel') {
      p(7, 24, 18, 3, '#7f5539'); p(6, 6, 20, 19, '#c89b6e');
      p(9, 9, 14, 13, '#5a3d31'); p(11, 11, 10, 9, '#e9d8a6');
    } else if (iconKey === 'cat_grass') {
      p(9, 17, 14, 9, '#e07a5f'); p(7, 15, 18, 3, '#f28482');
      p(10, 8, 3, 8, '#52b788'); p(14, 6, 4, 10, '#74c69d'); p(19, 8, 3, 8, '#40916c');
    } else if (iconKey === 'hammock') {
      p(15, 3, 2, 6, '#adb5bd'); p(6, 9, 20, 17, '#e9ecef');
      p(8, 11, 16, 13, '#caf0f8'); p(9, 19, 14, 5, '#ffcad4');
    } else if (iconKey === 'retro_tv') {
      p(10, 4, 2, 5, '#adb5bd'); p(20, 4, 2, 5, '#adb5bd');
      p(4, 9, 24, 16, '#8d5b3e'); p(6, 11, 14, 11, '#48cae4');
      p(10, 14, 4, 3, '#ffd166'); p(22, 12, 4, 4, '#ffd166'); p(22, 18, 4, 4, '#e63946');
    } else if (iconKey === 'mini_piano') {
      p(4, 10, 24, 13, '#2b211e'); p(6, 15, 20, 6, '#ffffff');
      p(9, 15, 2, 4, '#1d1d24'); p(14, 15, 2, 4, '#1d1d24'); p(19, 15, 2, 4, '#1d1d24');
      p(6, 23, 3, 4, '#2b211e'); p(23, 23, 3, 4, '#2b211e');
    } else if (iconKey === 'plant_stand') {
      p(8, 17, 16, 10, '#8d5b4c'); p(5, 11, 22, 7, '#40916c');
      p(8, 6, 16, 6, '#52b788'); p(12, 4, 8, 3, '#74c69d'); p(10, 9, 3, 3, '#ffcad4');
    } else if (iconKey === 'auto_feeder') {
      p(9, 6, 14, 15, '#f8f9fa'); p(11, 8, 10, 7, '#90e0ef'); p(12, 10, 8, 4, '#8d5524');
      p(6, 20, 20, 6, '#ced4da'); p(9, 21, 14, 4, '#8d5524'); p(14, 16, 4, 2, '#00f5d4');
    } else if (iconKey === 'smart_litter') {
      p(5, 6, 22, 20, '#f8f9fa'); p(8, 10, 16, 13, '#3d405b');
      p(9, 18, 14, 5, '#e9d8a6'); p(13, 7, 6, 2, '#00f5d4');
    } else if (iconKey === 'cat_tent') {
      p(14, 6, 4, 3, '#8d5b3e'); p(10, 9, 12, 6, '#f4d58d'); p(5, 15, 22, 11, '#e9c46a');
      p(11, 16, 10, 10, '#5a3d31'); p(12, 23, 8, 3, '#ffcad4');
    } else if (iconKey === 'catnip_ball') {
      p(14, 14, 4, 13, '#ddb892'); p(10, 6, 12, 10, '#74c69d'); p(12, 8, 8, 6, '#52b788');
      p(12, 8, 3, 2, '#ffffff');
    } else if (iconKey === 'outfit_scarf') {
      p(6, 10, 20, 7, '#e63946'); p(9, 10, 4, 3, '#fff'); p(17, 10, 4, 3, '#fff');
      p(18, 17, 6, 9, '#e63946'); p(19, 20, 4, 2, '#fff');
    } else if (iconKey === 'outfit_bowtie') {
      p(5, 11, 9, 10, '#e63946'); p(18, 11, 9, 10, '#e63946'); p(13, 13, 6, 6, '#ff8fa3');
    } else if (iconKey === 'outfit_cape') {
      p(9, 8, 14, 4, '#52b788'); p(6, 12, 20, 13, '#e63946');
      p(10, 15, 2, 2, '#ffe6a7'); p(15, 19, 2, 2, '#ffe6a7'); p(20, 15, 2, 2, '#ffe6a7');
    } else if (iconKey === 'outfit_shades') {
      p(4, 12, 10, 7, '#111111'); p(18, 12, 10, 7, '#111111'); p(14, 13, 4, 2, '#111111');
      p(6, 13, 3, 2, '#90e0ef'); p(20, 13, 3, 2, '#90e0ef');
    } else if (iconKey === 'outfit_wizard') {
      p(4, 21, 24, 4, '#5a189a'); p(9, 13, 14, 8, '#7b2cbf'); p(13, 6, 6, 7, '#5a189a');
      p(14, 15, 4, 4, '#ffd166');
    } else if (iconKey === 'outfit_sweater') {
      p(9, 9, 14, 16, '#e07a5f'); p(5, 11, 4, 9, '#e07a5f'); p(23, 11, 4, 9, '#e07a5f');
      p(9, 13, 14, 3, '#fff3d6'); p(9, 19, 14, 3, '#f4a261');
    } else if (iconKey === 'curtain_sakura' || iconKey === 'curtain_forest' || iconKey === 'curtain_starry' || iconKey === 'curtain_plaid') {
      const cmap = {
        curtain_sakura: ['#ffc2d1', '#f497b0', '#ffffff', '#ff758f'],
        curtain_forest: ['#b7e4c7', '#74c69d', '#2d6a4f', '#40916c'],
        curtain_starry: ['#2b3a67', '#1c2541', '#ffd166', '#fff3b0'],
        curtain_plaid:  ['#e9c46a', '#d4a352', '#e76f51', '#f4a261'],
      };
      const [m, f, a, t2] = cmap[iconKey];
      p(3, 5, 26, 3, '#7f5539');
      p(5, 8, 10, 19, m); p(17, 8, 10, 19, m);
      p(8, 8, 2, 19, f); p(22, 8, 2, 19, f);
      p(4, 17, 10, 2, t2); p(18, 17, 10, 2, t2);
      p(5, 25, 10, 2, a); p(17, 25, 10, 2, a);
      if (iconKey === 'curtain_starry') { p(7, 11, 2, 2, a); p(21, 13, 2, 2, a); p(10, 21, 2, 2, t2); }
      if (iconKey === 'curtain_plaid') { p(5, 12, 10, 1, t2); p(17, 12, 10, 1, t2); p(5, 21, 10, 1, t2); p(17, 21, 10, 1, t2); }
    } else if (iconKey === 'screen_nylon' || iconKey === 'screen_steel' || iconKey === 'screen_nylon_a' || iconKey === 'screen_nylon_c' || iconKey === 'screen_steel_a' || iconKey === 'screen_steel_b' || iconKey === 'screen_steel_c') {
      const isSteel = iconKey.includes('steel');
      const isB = iconKey.endsWith('_b');
      const isC = iconKey.endsWith('_c');
      p(4, 5, 24, 22, isSteel ? '#5c677d' : '#d8cbb8');
      p(6, 7, 20, 18, '#9ad8fa');
      p(9, 10, 7, 2, '#fffdf7');
      p(6, 22, 20, 3, '#52b788');
      if (isB) {
        // B款：四角微光斜线 + 侧翡翠锁
        p(6, 9, 3, 1, 'rgba(255,255,255,0.7)'); p(6, 11, 5, 1, 'rgba(255,255,255,0.55)');
        p(23, 21, 3, 1, 'rgba(255,255,255,0.7)'); p(21, 23, 5, 1, 'rgba(255,255,255,0.55)');
        p(24, 13, 2, 5, '#475569'); p(25, 14, 1, 3, '#72efdd');
      } else if (isC) {
        // C款：上下滑轨 + 中右推拉竖拉手
        p(4, 5, 24, 3, isSteel ? '#475569' : '#b8a99a');
        p(4, 24, 24, 3, isSteel ? '#475569' : '#b8a99a');
        p(19, 7, 3, 18, isSteel ? '#64748b' : '#e6dccb');
        p(20, 13, 1, 6, isSteel ? '#f8fafc' : '#8d6e63');
        for (let x = 9; x < 19; x += 4) p(x, 8, 1, 16, 'rgba(255,255,255,0.28)');
      } else {
        // A款：边缘渐隐微网 + 角码/下扣
        for (let x = 8; x < 26; x += 3) { p(x, 7, 1, 3, 'rgba(255,255,255,0.45)'); p(x, 22, 1, 3, 'rgba(255,255,255,0.45)'); }
        for (let y = 9; y < 24; y += 3) { p(6, y, 3, 1, 'rgba(255,255,255,0.45)'); p(23, y, 3, 1, 'rgba(255,255,255,0.45)'); }
        if (isSteel) { p(24, 14, 2, 4, '#94a3b8'); p(25, 15, 1, 2, '#38bdf8'); }
        else { p(13, 24, 6, 2, '#fffdf7'); }
      }
      if (isSteel && !isC) {
        p(5, 6, 3, 3, '#edf2f4'); p(24, 6, 3, 3, '#edf2f4');
        p(5, 23, 3, 3, '#edf2f4'); p(24, 23, 3, 3, '#edf2f4');
      }
    } else if (iconKey === 'cat_can') {
      // 🥫 主食猫罐头
      p(6, 10, 20, 14, '#adb5bd'); p(7, 8, 18, 3, '#e9ecef'); p(14, 7, 5, 2, '#6c757d');
      p(6, 13, 20, 8, '#f4a261'); p(6, 13, 20, 2, '#ffd166');
      p(11, 16, 8, 3, '#fffdf7'); p(19, 15, 3, 5, '#fffdf7'); p(13, 17, 1, 1, '#264653');
    } else if (iconKey === 'cat_strip') {
      // 🍡 美味营养猫条
      p(12, 9, 8, 17, '#ff8fab'); p(13, 10, 6, 15, '#ffc2d1');
      p(12, 14, 8, 5, '#ffe5ec'); p(14, 15, 4, 2, '#e63946');
      p(13, 5, 6, 4, '#f4a261'); p(14, 4, 4, 2, '#ffd166');
    } else if (iconKey === 'treat_shrimp') {
      // 🍤 鲜甜大虾仁
      p(10, 8, 11, 5, '#ff6b35'); p(8, 11, 5, 9, '#ff6b35'); p(10, 18, 10, 5, '#ff885b');
      p(18, 11, 5, 5, '#ffd166'); p(12, 9, 2, 3, '#fffdf7'); p(9, 14, 3, 2, '#fffdf7');
      p(19, 18, 5, 4, '#e63946');
    } else if (iconKey === 'treat_beef') {
      // 🥩 鲜嫩牛肉粒
      p(6, 10, 20, 13, '#b5173b'); p(8, 8, 16, 3, '#d90429');
      p(8, 12, 16, 9, '#e63946'); p(10, 14, 4, 2, '#fff3d6'); p(17, 13, 5, 2, '#fff3d6'); p(13, 18, 6, 2, '#ffccd5');
    } else if (iconKey === 'treat_milk') {
      // 🥛 温热宠物羊奶
      p(12, 5, 8, 3, '#48cae4'); p(11, 8, 10, 4, '#e9ecef');
      p(9, 12, 14, 15, '#ffffff'); p(9, 16, 14, 6, '#90e0ef'); p(12, 18, 8, 2, '#ffffff');
    } else if (iconKey === 'treat_lemon') {
      // 🍋 酸柠檬片
      p(7, 10, 18, 12, '#ffd60a'); p(5, 13, 22, 6, '#ffd60a');
      p(9, 12, 14, 8, '#fff3b0'); p(15, 12, 2, 8, '#ffd60a'); p(9, 15, 14, 2, '#ffd60a');
      p(22, 9, 4, 3, '#52b788');
    } else if (iconKey === 'treat_chili') {
      // 🌶️ 红辣椒
      p(19, 6, 4, 4, '#52b788'); p(16, 9, 6, 5, '#e63946');
      p(12, 12, 8, 6, '#e63946'); p(8, 16, 8, 6, '#d90429'); p(6, 20, 5, 4, '#d90429');
      p(15, 11, 2, 2, '#ff8fa3');
    } else if (iconKey === 'pet_wipes') {
      // 🧻 宠物洁毛湿巾
      p(5, 13, 22, 12, '#90e0ef'); p(6, 14, 20, 10, '#caf0f8');
      p(10, 17, 12, 4, '#48cae4'); p(12, 7, 9, 8, '#ffffff'); p(14, 5, 5, 3, '#ffffff');
    } else if (iconKey === 'nail_clipper') {
      // ✂️ 宠物安全指甲剪
      p(12, 7, 8, 6, '#adb5bd'); p(14, 5, 4, 4, '#e9ecef'); p(15, 11, 2, 4, '#495057');
      p(8, 15, 6, 11, '#ff758f'); p(18, 15, 6, 11, '#ff758f');
      p(10, 17, 2, 6, '#fffdf7'); p(20, 17, 2, 6, '#fffdf7');
    } else if (iconKey === 'air_freshener') {
      // 🌿 森林空气清新剂
      p(12, 6, 8, 4, '#ffffff'); p(18, 7, 4, 2, '#95d5b2');
      p(10, 10, 12, 16, '#52b788'); p(11, 11, 10, 14, '#74c69d');
      p(13, 14, 6, 6, '#ffffff'); p(14, 15, 4, 4, '#2d6a4f');
      p(23, 5, 2, 1, '#caf0f8'); p(25, 7, 2, 1, '#caf0f8'); p(24, 9, 2, 1, '#90e0ef');
    } else if (iconKey === 'bug_spray') {
      // 🛡️ 宠物安全驱虫喷雾
      p(12, 6, 8, 4, '#f8f9fa'); p(19, 7, 4, 2, '#ffd166');
      p(10, 10, 12, 16, '#0096c7'); p(11, 11, 10, 14, '#48cae4');
      p(13, 13, 6, 7, '#ffffff'); p(14, 14, 4, 4, '#00b4d8'); p(15, 18, 2, 2, '#00b4d8');
      p(24, 6, 2, 2, '#ffd166'); p(26, 9, 2, 1, '#caf0f8');
    } else if (iconKey === 'scratch_shield') {
      // ✨ 家具防抓保护喷雾
      p(12, 6, 8, 4, '#fffdf7'); p(19, 7, 3, 2, '#ff8fab');
      p(10, 10, 12, 16, '#f4a261'); p(11, 11, 10, 14, '#ffd166');
      p(13, 14, 6, 6, '#fffdf7'); p(15, 15, 2, 4, '#e76f51'); p(14, 16, 4, 2, '#e76f51');
      p(23, 5, 2, 2, '#fff3b0'); p(25, 8, 2, 2, '#ffe6a7');
    } else if (iconKey === 'peace_pheromone') {
      // 💜 费洛蒙情绪安抚器
      p(12, 5, 2, 4, '#adb5bd'); p(18, 5, 2, 4, '#adb5bd');
      p(8, 9, 16, 17, '#7b2cbf'); p(10, 11, 12, 13, '#9d4edd');
      p(12, 14, 8, 6, '#ff8fab'); p(14, 20, 4, 2, '#ff8fab');
      p(13, 15, 2, 2, '#ffc2d1');
    } else if (iconKey === 'lucky_bell') {
      // 🔔 招财幸运挂铃
      p(11, 5, 10, 4, '#e63946'); p(9, 7, 4, 3, '#ff5e7e'); p(19, 7, 4, 3, '#ff5e7e');
      p(9, 10, 14, 13, '#ffd166'); p(11, 9, 10, 15, '#ffd166');
      p(11, 12, 3, 4, '#fff3b0'); p(10, 17, 12, 2, '#d4822a');
      p(14, 18, 4, 4, '#5c3a21');
    } else if (iconKey === 'wet_dry_vac') {
      // 🧼 无线洗脱一体机
      p(19, 4, 5, 2, '#2b3340'); p(17, 6, 3, 7, '#e9ecef');
      p(14, 10, 5, 11, '#48cae4'); p(15, 11, 2, 8, '#caf0f8');
      p(7, 21, 18, 5, '#2b3340'); p(8, 20, 16, 2, '#f8f9fa');
      p(9, 23, 14, 2, '#72efdd'); p(5, 24, 2, 1, '#90e0ef'); p(25, 24, 2, 1, '#90e0ef');
    } else if (iconKey === 'robot_vac') {
      // 🤖 智能扫地机器人
      p(5, 13, 22, 10, '#343a40'); p(6, 10, 20, 11, '#dee2e6');
      p(8, 9, 16, 11, '#f8f9fa');
      p(11, 12, 10, 5, '#00f5d4'); p(13, 13, 6, 3, '#adb5bd');
      p(15, 14, 2, 1, '#ffffff');
      p(3, 19, 3, 2, '#72efdd'); p(26, 19, 3, 2, '#72efdd');
    } else if (iconKey === 'odor_capsule') {
      // 🫧 静音除臭净化胶囊
      p(9, 11, 14, 14, '#72efdd'); p(11, 9, 10, 18, '#48cae4');
      p(11, 9, 10, 9, '#caf0f8'); p(13, 11, 3, 5, '#ffffff');
      p(6, 6, 3, 3, '#caf0f8'); p(23, 8, 4, 4, '#90e0ef'); p(24, 9, 1, 1, '#ffffff');
    } else if (iconKey === 'warm_patch') {
      // 🌡️ 恒温宠物暖暖贴
      p(6, 11, 20, 15, '#ff885b'); p(8, 13, 16, 11, '#ffd166');
      p(13, 16, 6, 5, '#e63946'); p(12, 14, 2, 2, '#e63946'); p(15, 13, 2, 2, '#e63946'); p(18, 14, 2, 2, '#e63946');
      p(10, 6, 2, 4, '#ff6b35'); p(15, 5, 2, 5, '#ff6b35'); p(20, 6, 2, 4, '#ff6b35');
    } else if (iconKey === 'cool_mist') {
      // 🧊 冰丝凉感降温喷雾
      p(12, 5, 8, 4, '#ffffff'); p(19, 6, 4, 2, '#90e0ef');
      p(10, 9, 12, 17, '#00b4d8'); p(11, 10, 10, 15, '#90e0ef');
      p(15, 13, 2, 8, '#ffffff'); p(12, 16, 8, 2, '#ffffff'); p(13, 14, 2, 2, '#caf0f8'); p(17, 18, 2, 2, '#caf0f8');
      p(24, 5, 2, 2, '#caf0f8'); p(26, 8, 2, 2, '#ffffff');
    } else if (iconKey === 'fur_roller') {
      // 🧲 自动滚毛吸尘球
      p(9, 7, 14, 18, '#ff8fab'); p(7, 9, 18, 14, '#ff8fab');
      p(14, 7, 4, 18, '#72efdd'); p(7, 14, 18, 4, '#72efdd');
      p(11, 10, 3, 3, '#fffdf7');
      p(4, 21, 3, 2, '#caf0f8'); p(25, 9, 3, 2, '#ffe6a7');
    } else if (iconKey === 'photo_film') {
      // 📸 萌宠抓拍相机胶卷
      p(4, 10, 24, 15, '#fff3d6'); p(6, 12, 20, 11, '#f4a261');
      p(10, 7, 10, 3, '#e76f51'); p(21, 8, 4, 2, '#ffd166');
      p(11, 13, 10, 9, '#2b3340'); p(13, 15, 6, 5, '#48cae4'); p(14, 15, 2, 2, '#ffffff');
      p(6, 13, 3, 3, '#ffd166'); p(23, 5, 3, 3, '#fffdf7');
    } else if (iconKey === 'taste_reset') {
      // 🔮 性格口味魔法魔方
      p(8, 8, 16, 16, '#7b2cbf'); p(10, 10, 12, 12, '#9d4edd');
      p(15, 8, 2, 16, '#ffd166'); p(8, 15, 16, 2, '#ffd166');
      p(11, 11, 3, 3, '#c77dff'); p(18, 18, 3, 3, '#72efdd');
      p(5, 6, 2, 2, '#ffe6a7'); p(25, 23, 2, 2, '#ffe6a7');
    } else if (iconKey === 'birthday_cake') {
      // 🎂 宠物肉泥生日蛋糕（底盘 + 鸡肉奶油胚 + 三文鱼粉夹层 + 小鱼干顶饰 + 暖黄小蜡烛！）
      p(5, 24, 22, 3, '#e9d8a6'); p(7, 26, 18, 2, '#c9b382');
      p(7, 13, 18, 11, '#f4d58d'); p(7, 18, 18, 3, '#ff8fab');
      p(7, 13, 18, 3, '#fff8f0'); p(9, 16, 3, 2, '#fff8f0'); p(16, 16, 4, 2, '#fff8f0'); p(22, 16, 2, 2, '#fff8f0');
      p(15, 7, 2, 6, '#72efdd'); p(15, 4, 2, 3, '#ffd166'); p(15, 3, 2, 1, '#ff5e7e');
      p(10, 10, 3, 2, '#f4a261'); p(19, 10, 3, 2, '#f4a261');
    } else if (iconKey === 'xmas_tree') {
      p(14, 23, 4, 5, '#7f5539');
      p(6, 18, 20, 6, '#2d6a4f'); p(9, 12, 14, 7, '#40916c'); p(12, 7, 8, 6, '#52b788');
      p(14, 3, 4, 4, '#ffd166'); p(10, 20, 2, 2, '#ff5e7e'); p(20, 19, 2, 2, '#ffd166'); p(15, 14, 2, 2, '#72efdd');
    } else if (iconKey === 'outfit_santa_hat') {
      p(6, 20, 20, 5, '#ffffff'); p(8, 12, 14, 8, '#e63946'); p(12, 7, 10, 6, '#d62828'); p(21, 9, 5, 5, '#ffffff');
    } else if (iconKey === 'xmas_gingerbread') {
      p(11, 6, 10, 9, '#c87d4b'); p(9, 15, 14, 10, '#c87d4b'); p(5, 16, 5, 3, '#c87d4b'); p(22, 16, 5, 3, '#c87d4b');
      p(13, 9, 2, 2, '#ffffff'); p(17, 9, 2, 2, '#ffffff'); p(15, 17, 2, 2, '#e63946'); p(15, 21, 2, 2, '#52b788');
    } else if (iconKey === 'cny_lantern') {
      p(15, 3, 2, 4, '#ffd166'); p(11, 7, 10, 3, '#ffd166');
      p(7, 10, 18, 12, '#e63946'); p(10, 10, 12, 12, '#ff4d6d'); p(14, 13, 4, 6, '#ffd166');
      p(11, 22, 10, 2, '#ffd166'); p(14, 24, 4, 5, '#f4a261');
    } else if (iconKey === 'outfit_cny_tangzhuang') {
      p(7, 9, 18, 16, '#d62828'); p(10, 8, 12, 3, '#ffd166'); p(15, 11, 2, 12, '#ffd166');
      p(13, 13, 6, 2, '#ffd166'); p(13, 18, 6, 2, '#ffd166');
    } else if (iconKey === 'cny_redpacket') {
      p(7, 5, 18, 22, '#d62828'); p(7, 5, 18, 8, '#e63946'); p(13, 10, 6, 6, '#ffd166'); p(15, 12, 2, 2, '#d62828');
    } else if (iconKey === 'outfit_rose_collar') {
      p(6, 13, 20, 6, '#52b788'); p(8, 11, 5, 5, '#ff4d6d'); p(14, 12, 5, 5, '#ff8fab'); p(20, 11, 5, 5, '#ff4d6d');
    } else if (iconKey === 'moon_cake') {
      p(7, 9, 18, 15, '#e9a752'); p(9, 7, 14, 19, '#f4b860'); p(11, 11, 10, 11, '#c87d32'); p(13, 13, 6, 7, '#ffd166');
    } else if (iconKey === 'pumpkin_lamp') {
      p(14, 4, 4, 4, '#40916c'); p(6, 9, 20, 17, '#f77f00'); p(9, 8, 14, 19, '#fc9d26');
      p(10, 13, 4, 4, '#fff3b0'); p(18, 13, 4, 4, '#fff3b0'); p(11, 20, 10, 3, '#fff3b0');
    } else if (iconKey === 'outfit_pumpkin_cape') {
      p(6, 9, 20, 4, '#f77f00'); p(5, 13, 22, 13, '#2b2d42'); p(9, 17, 3, 3, '#f77f00'); p(20, 17, 3, 3, '#f77f00');
    }
  };

  /**
   * 静态工具：为盲盒领养揭晓卡绘制 32x32 猫咪大头照（支持世界名猫/无毛猫/全 10 位隐藏款/蓝金异瞳！）
   */
  PixelRenderer.drawCatPortrait = function (canvas, palette, breedId, oddEyes = false) {
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 32, 32);
    const p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const specialIcons = ['tom', 'dora', 'panda', 'garfield_vip', 'kitty', 'xiaohei', 'maneki', 'luna', 'chi', 'totoro'];
    if (specialIcons.includes(breedId)) {
      PixelRenderer.drawShopIcon(canvas, breedId);
      return;
    }
    const { body, stripe, belly, ear, eye } = palette;
    p(8, 18, 16, 10, body); p(12, 20, 8, 8, belly);
    if (breedId === 'maine') p(7, 17, 18, 4, belly);
    p(7, 8, 18, 12, body);
    if (breedId === 'sphynx') {
      p(3, 4, 6, 7, body); p(23, 4, 6, 7, body);
      p(5, 5, 3, 5, ear); p(24, 5, 3, 5, ear);
      p(12, 10, 8, 1, stripe);
    } else {
      p(7, 5, 5, 3, breedId === 'siamese' ? stripe : body);
      p(20, 5, 5, 3, breedId === 'siamese' ? stripe : body);
      p(9, 6, 2, 2, ear); p(21, 6, 2, 2, ear);
    }
    if (breedId === 'siamese') p(11, 11, 10, 7, stripe);
    else { p(14, 8, 4, 3, stripe); }
    p(11, 12, 2, 3, oddEyes ? '#4cc9f0' : eye);
    p(19, 12, 2, 3, oddEyes ? '#ffb703' : eye);
    if (oddEyes) {
      p(11, 12, 1, 1, '#ffffff');
      p(19, 12, 1, 1, '#ffffff');
    }
    p(15, 16, 2, 2, '#ff9ebb');
  };

  PixelCat.PixelRenderer = PixelRenderer;
})(window);
