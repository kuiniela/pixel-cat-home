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
    }

    px(x, y, w, h, color) {
      this.ctx.fillStyle = color;
      this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }

    drawHeart(x, y, color = '#ff5e7e') {
      this.px(x + 1, y, 1, 1, color);
      this.px(x + 3, y, 1, 1, color);
      this.px(x, y + 1, 5, 1, color);
      this.px(x + 1, y + 2, 3, 1, color);
      this.px(x + 2, y + 3, 1, 1, color);
    }

    drawZ(x, y, color = '#fff3d6') {
      this.px(x, y, 3, 1, color);
      this.px(x + 1, y + 1, 1, 1, color);
      this.px(x, y + 2, 3, 1, color);
    }

    drawBubble(x, y, type, t) {
      const bx = Math.round(x);
      const by = Math.round(y + Math.sin(t * 5) * 1.2);
      // 白色像素小气泡框
      this.px(bx + 1, by, 9, 8, '#fffdf7');
      this.px(bx, by + 1, 11, 6, '#fffdf7');
      this.px(bx + 4, by + 8, 3, 1, '#fffdf7');
      this.px(bx + 5, by + 9, 1, 1, '#fffdf7');
      // 边框阴影
      this.px(bx + 1, by - 1, 9, 1, '#5a3d31');
      this.px(bx - 1, by + 1, 1, 6, '#5a3d31');
      this.px(bx + 11, by + 1, 1, 6, '#5a3d31');

      if (type === 'heart') {
        this.drawHeart(bx + 3, by + 2, '#ff5e7e');
      } else if (type === 'hungry') {
        // 红色感叹号 + 碗意象
        this.px(bx + 5, by + 1, 1, 4, '#e63946');
        this.px(bx + 5, by + 6, 1, 1, '#e63946');
        this.px(bx + 2, by + 5, 2, 2, '#b0723b');
        this.px(bx + 7, by + 5, 2, 2, '#b0723b');
      } else if (type === 'poop') {
        this.px(bx + 4, by + 2, 3, 1, '#7f4f24');
        this.px(bx + 3, by + 3, 5, 2, '#7f4f24');
        this.px(bx + 2, by + 5, 7, 2, '#582f0e');
      } else if (type === 'bolt') {
        this.px(bx + 5, by + 1, 2, 2, '#ffb703');
        this.px(bx + 4, by + 3, 3, 2, '#ffb703');
        this.px(bx + 5, by + 5, 2, 2, '#fb8500');
      } else if (type === 'angry') {
        this.px(bx + 3, by + 2, 2, 1, '#e63946');
        this.px(bx + 6, by + 2, 2, 1, '#e63946');
        this.px(bx + 4, by + 3, 1, 2, '#e63946');
        this.px(bx + 6, by + 3, 1, 2, '#e63946');
        this.px(bx + 3, by + 5, 2, 1, '#e63946');
        this.px(bx + 6, by + 5, 2, 1, '#e63946');
      }
    }

    drawRoom(game, t) {
      const tod = game.timeOfDay;
      const wallColor = tod === 'night' ? '#c9b79c' : tod === 'sunset' ? '#f3d4b0' : '#f6e7cb';
      const wallStripe = tod === 'night' ? '#bfa98a' : tod === 'sunset' ? '#eac69e' : '#efe0bf';

      // === 上半墙面 (y: 0..92) ===
      this.px(0, 0, this.W, C.WALL_BOTTOM, wallColor);
      for (let x = 0; x < this.W; x += 8) {
        this.px(x, 0, 2, C.WALL_BOTTOM, wallStripe);
      }
      // 踢脚线
      this.px(0, C.WALL_BOTTOM - 3, this.W, 3, '#b08968');
      this.px(0, C.WALL_BOTTOM, this.W, 1, '#7f5539');

      // === 阳光大窗户 + 窗台 (猫可跳上 z=36) ===
      this.px(50, 14, 46, 38, '#8d6e63');
      const skyColor = tod === 'night' ? '#1d2d44' : tod === 'sunset' ? '#f48c72' : '#9ad1f5';
      this.px(52, 16, 42, 34, skyColor);

      if (tod === 'night') {
        // 弯月与星星
        this.px(80, 21, 6, 6, '#ffe6a7');
        this.px(82, 21, 4, 4, skyColor);
        const blink = Math.floor(t * 2) % 2 === 0;
        this.px(58, 22, 1, 1, blink ? '#ffffff' : '#a8dadc');
        this.px(66, 28, 1, 1, blink ? '#a8dadc' : '#ffffff');
        this.px(75, 34, 1, 1, '#ffffff');
        this.px(60, 38, 1, 1, '#ffe6a7');
      } else {
        // 飘动的像素白云
        const cx = 54 + ((t * 3) % 30);
        this.px(cx, 22, 9, 3, '#fffdf7');
        this.px(cx + 2, 20, 5, 2, '#fffdf7');
        if (tod === 'sunset') {
          this.px(52, 42, 42, 8, '#ffb703');
        }
      }
      // 窗框十字
      this.px(72, 16, 2, 34, '#8d6e63');
      this.px(52, 32, 42, 2, '#8d6e63');
      // 窗台（宽敞，适合猫晒太阳）
      this.px(47, 52, 52, 4, '#c89b6e');
      this.px(47, 56, 52, 2, '#8d5b3e');

      // === 墙上挂画 ===
      this.px(10, 16, 16, 14, '#7f5539');
      this.px(12, 18, 12, 10, '#fff3d6');
      this.px(15, 21, 6, 5, '#f4a261');
      this.px(15, 20, 2, 1, '#f4a261');
      this.px(19, 20, 2, 1, '#f4a261');

      // === 壁挂猫跳台 (z=34) ===
      this.px(12, 54, 30, 4, '#a47148');
      this.px(15, 58, 3, 4, '#7f4f24');
      this.px(36, 58, 3, 4, '#7f4f24');
      // 小绿植
      this.px(13, 48, 5, 6, '#c96b4b');
      this.px(12, 44, 7, 4, '#52b788');
      this.px(14, 42, 3, 2, '#74c69d');

      // === 下半宽敞木地板 (y: 92..204) ===
      const floorColor = tod === 'night' ? '#b38860' : '#d8a878';
      const floorLine = tod === 'night' ? '#9c734e' : '#c49262';
      this.px(0, C.WALL_BOTTOM + 1, this.W, this.H - C.WALL_BOTTOM, floorColor);
      for (let y = C.WALL_BOTTOM + 9; y < this.H; y += 10) {
        this.px(0, y, this.W, 1, floorLine);
      }
      for (let y = C.WALL_BOTTOM + 1; y < this.H; y += 20) {
        this.px(36, y, 1, 10, floorLine);
        this.px(94, y + 10, 1, 10, floorLine);
      }

      // 窗外光线投射
      if (tod !== 'night') {
        this.ctx.fillStyle = tod === 'sunset' ? 'rgba(255, 190, 118, 0.22)' : 'rgba(255, 245, 185, 0.20)';
        this.ctx.beginPath();
        this.ctx.moveTo(52, 56);
        this.ctx.lineTo(94, 56);
        this.ctx.lineTo(116, 138);
        this.ctx.lineTo(58, 138);
        this.ctx.closePath();
        this.ctx.fill();
      }

      // === 温馨落地暖灯（放在沙发与猫爬架之间，黄昏/夜晚亮起温暖光晕！） ===
      this.px(60, 74, 2, 18, '#6b4c3e');
      this.px(57, 91, 8, 3, '#6b4c3e');
      this.px(55, 64, 12, 10, tod === 'night' ? '#ffe6a7' : '#e9c46a');
      this.px(56, 63, 10, 2, '#d4a373');
      if (tod === 'night' || tod === 'sunset') {
        this.ctx.fillStyle = 'rgba(255, 224, 130, 0.16)';
        this.ctx.beginPath();
        this.ctx.arc(61, 72, 26, 0, Math.PI * 2);
        this.ctx.fill();
      }

      // === 中心编织地毯 ===
      this.px(42, 132, 56, 30, '#e9c46a');
      this.px(46, 129, 48, 36, '#e9c46a');
      this.px(47, 134, 46, 26, '#f4d58d');
      this.px(52, 138, 36, 18, '#e76f51');
      this.px(56, 141, 28, 12, '#f4d58d');

      // === 左侧毛绒大沙发 (z=12) ===
      this.px(8, 84, 46, 25, '#d66853');
      this.px(10, 80, 42, 8, '#e07a5f');
      this.px(8, 91, 6, 18, '#b8503d');
      this.px(48, 91, 6, 18, '#b8503d');
      this.px(14, 93, 34, 12, '#f29e86'); // 坐垫
      this.px(31, 93, 1, 12, '#d66853');  // 坐垫中缝
      this.px(10, 109, 42, 3, 'rgba(40,20,10,0.22)');

      // === 右侧多层高猫爬架 (z=28 中层, z=56 顶层!) ===
      this.px(102, 95, 34, 8, '#d4a373'); // 底座
      this.px(104, 103, 30, 3, 'rgba(40,20,10,0.22)');
      this.px(118, 40, 5, 56, '#bc8a5f'); // 主立柱
      for (let y = 44; y < 94; y += 3) {
        this.px(118, y, 5, 1, '#e6ccb2'); // 剑麻绳纹理
      }
      // 猫窝小木箱
      this.px(112, 78, 22, 16, '#c08552');
      this.px(117, 83, 11, 11, '#4a2c1d');
      // 中层跳台 (z=28)
      this.px(96, 70, 24, 5, '#d4a373');
      this.px(97, 68, 22, 3, '#faedcd');
      // 顶层瞭望台 (z=56)
      this.px(106, 40, 28, 5, '#d4a373');
      this.px(107, 38, 26, 3, '#faedcd');

      // === 快递纸箱 (左下角，猫的最爱！) ===
      this.px(12, 156, 26, 18, '#c68b59');
      this.px(15, 159, 20, 13, '#6f4518');
      this.px(9, 160, 4, 11, '#ddb892');
      this.px(37, 160, 4, 11, '#ddb892');

      // === 地板毛线球 ===
      this.px(48, 178, 6, 6, '#ff5e7e');
      this.px(49, 179, 2, 2, '#ff9ebb');
      this.px(54, 183, 4, 1, '#ff5e7e');

      // === 猫粮碗（固定对齐，猫站在 fb.x=97 刚好低头吃进碗里） ===
      const bowlX = 110;
      const bowlY = 132;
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

      // === 猫砂盆（内含真实便便！） ===
      const lb = C.SPOTS.litterBox;
      this.px(lb.x - 8, lb.y - 2, 28, 18, '#8ecae6');
      this.px(lb.x - 6, lb.y, 24, 14, '#e9d8a6');
      this.px(lb.x - 2, lb.y + 3, 1, 1, '#cbb57c');
      this.px(lb.x + 10, lb.y + 9, 1, 1, '#cbb57c');
      this.px(lb.x + 5, lb.y + 6, 1, 1, '#cbb57c');

      // 绘制猫砂盆里的每一坨便便
      for (const poop of game.poops) {
        const px = Math.round(poop.x);
        const py = Math.round(poop.y);
        this.px(px + 1, py, 3, 1, '#7f4f24');
        this.px(px, py + 1, 5, 2, '#6f4518');
        this.px(px - 1, py + 3, 7, 2, '#582f0e');
        this.px(px + 2, py + 1, 1, 1, '#9c6644');
      }
    }

    drawCat(cat, game, t) {
      if (cat.state === 'fight') return; // 打架时统一画成卡通烟雾团

      const { body, stripe, belly, ear, eye } = cat.palette;
      const gx = Math.round(cat.x);
      const gy = Math.round(cat.y);
      const oz = Math.round(cat.z);
      const oy = gy - oz;
      const isSelected = game.selectedCatId === cat.id;

      // 挤压拉伸反馈（Squash & Stretch Juice）
      const sq = cat.squash > 0 ? Math.sin((cat.squash / 0.28) * Math.PI) : 0;
      const squishY = sq > 0.1 ? 1 : 0;

      const step = Math.floor(t * (cat.state === 'zoomies' || cat.state === 'chase' ? 12 : 4.5)) % 2;
      const tailWag = Math.floor(t * 2.2) % 2;

      // 贴合影子逻辑：
      // - 静止在高台/沙发上时，影子紧贴在猫爪正下方（不会像浮空）；
      // - 起跳在空中时，影子留在地板 (gx, gy) 上体现跃起高度！
      const inMidAir = cat.state === 'jump';
      const shadowY = inMidAir ? gy + 8 : oy + 8;
      const shadowScale = inMidAir ? Math.max(0.5, 1 - oz / 95) : 1;
      const sw = Math.max(6, Math.round(11 * shadowScale));
      this.px(gx + Math.round((12 - sw) / 2), shadowY, sw, 2, 'rgba(35, 18, 10, 0.26)');

      // 可选：Z 轴高度辅助线（仅在手动开启 Z 按钮时显示到地板的参考高度线）
      if (game.showZGuide && oz > 1) {
        for (let y = oy + 9; y < gy + 8; y += 3) {
          this.px(gx + 6, y, 1, 2, '#00f5d4');
        }
        this.px(gx + 5, gy + 8, 3, 1, '#00f5d4');
      }

      // 选中柔和高亮脚环
      if (isSelected) {
        this.px(gx + 1, oy + 9, 10, 1, 'rgba(255, 230, 167, 0.8)');
      }

      if (cat.state === 'sleep') {
        // 蜷成一团睡懒觉
        this.px(gx + 1, oy + 3 + squishY, 10, 6 - squishY, body);
        this.px(gx + 2, oy + 2 + squishY, 8, 1, body);
        this.px(gx + 4, oy + 3 + squishY, 2, 1, stripe);
        this.px(gx + 7, oy + 3 + squishY, 2, 1, stripe);
        this.px(gx + 1, oy + 2 + squishY, 2, 1, body);
        this.px(gx + 4, oy + 2 + squishY, 2, 1, body);
        // 闭眼
        this.px(gx + 2, oy + 6, 2, 1, '#2b211e');
        this.px(gx + 5, oy + 6, 2, 1, '#2b211e');
        this.px(gx + 10, oy + 7, 2, 1, stripe);
        const zy = Math.floor((t * 1.6) % 7);
        this.drawZ(gx + 9, oy - 3 - zy);
      } else if (cat.state === 'sit' || cat.state === 'beg' || cat.state === 'poop') {
        const strain = cat.state === 'poop' ? (Math.floor(t * 10) % 2) : 0;
        // 坐姿
        this.px(gx + 2, oy + 3 + squishY, 8, 6 - squishY, body);
        this.px(gx + 4, oy + 5 + squishY, 4, 4 - squishY, belly);
        // 头
        this.px(gx + 2, oy - 1 + squishY, 8, 5, body);
        this.px(gx + 2, oy - 2 + squishY, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 8, oy - 2 + squishY, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 3, oy - 1 + squishY, 1, 1, ear);
        this.px(gx + 8, oy - 1 + squishY, 1, 1, ear);
        // 花纹 / 暹罗黑脸
        if (cat.breedId === 'siamese') {
          this.px(gx + 4, oy + 1 + squishY, 4, 3, stripe);
        } else {
          this.px(gx + 5, oy - 1 + squishY, 2, 1, stripe);
        }
        // 眨眼 / 拉屎用力表情
        const blink = (Math.floor(t * 2) % 9) === 0 || cat.state === 'poop';
        if (blink) {
          this.px(gx + 3 + strain, oy + 2 + squishY, 2, 1, '#2b211e');
          this.px(gx + 7 - strain, oy + 2 + squishY, 2, 1, '#2b211e');
        } else {
          this.px(gx + 4, oy + 1 + squishY, 1, 2, eye);
          this.px(gx + 7, oy + 1 + squishY, 1, 2, eye);
        }
        this.px(gx + 5, oy + 3 + squishY, 2, 1, '#ff9ebb');
        // 尾巴轻摇
        this.px(gx + 10, oy + 7, 2, 1, stripe);
        this.px(gx + 11 + tailWag, oy + 6, 1, 1, stripe);
      } else {
        // 走动 / 跑酷 / 干饭 / 飞跃 / 追逗猫棒
        const flip = cat.dir < 0;
        const bx = gx + 1;
        this.px(bx, oy + 2 + squishY, 10, 5 - squishY, body);
        this.px(bx + 2, oy + 6, 6, 1, belly);
        this.px(bx + 3, oy + 2 + squishY, 1, 2, stripe);
        this.px(bx + 6, oy + 2 + squishY, 1, 2, stripe);

        const hx = flip ? gx - 1 : gx + 7;
        const hy = cat.state === 'eat' ? oy + 3 + (step ? 1 : 0) : oy + squishY;
        this.px(hx, hy, 6, 5, body);
        this.px(hx, hy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(hx + 4, hy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        if (cat.breedId === 'siamese') {
          this.px(flip ? hx : hx + 3, hy + 1, 3, 3, stripe);
        }
        this.px(flip ? hx + 1 : hx + 4, hy + 1, 1, 2, eye);
        this.px(flip ? hx : hx + 5, hy + 3, 1, 1, '#ff9ebb');

        // 尾巴
        const tx = flip ? gx + 11 : gx - 1;
        this.px(tx, oy + 2 - tailWag, 2, 1, stripe);
        this.px(flip ? tx + 1 : tx - 1, oy + 1 - tailWag, 1, 1, stripe);

        // 腿部动画
        if (cat.state === 'jump') {
          this.px(bx, oy + 7, 2, 2, body);
          this.px(bx + 8, oy + 7, 2, 2, body);
        } else if (cat.state === 'zoomies' || cat.state === 'chase') {
          const legOff = step ? 1 : -1;
          this.px(bx + 1 + legOff, oy + 7, 2, 2, body);
          this.px(bx + 7 - legOff, oy + 7, 2, 2, body);
        } else if (cat.state === 'eat') {
          this.px(bx + 1, oy + 7, 2, 2, body);
          this.px(bx + 7, oy + 7, 2, 2, body);
        } else {
          this.px(bx + 1, oy + 7 + (step ? 0 : 1), 1, 2, body);
          this.px(bx + 3, oy + 7 + (step ? 1 : 0), 1, 2, body);
          this.px(bx + 7, oy + 7 + (step ? 1 : 0), 1, 2, body);
          this.px(bx + 8, oy + 7 + (step ? 0 : 1), 1, 2, body);
        }
      }

      // 头顶心情/状态气泡
      if (cat.bubble) {
        this.drawBubble(gx + 1, oy - 13, cat.bubble, t);
      }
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

      // 红色怒气符号
      this.px(fx + 2, fy - 14 + jitterY, 2, 4, '#e63946');
      this.px(fx + 2, fy - 9 + jitterY, 2, 1, '#e63946');

      // 闪烁提示标签“点我劝架”
      this.ctx.font = 'bold 7px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillStyle = '#2b211e';
      this.ctx.fillText('点我劝架!', fx + 5, fy - 15);
      this.ctx.fillStyle = Math.floor(t * 6) % 2 === 0 ? '#ff5e7e' : '#ffe6a7';
      this.ctx.fillText('点我劝架!', fx + 4, fy - 16);
    }

    drawWand(game, t) {
      if (!game.wandMode || !game.wandPos.active) return;
      const wx = Math.round(game.wandPos.x);
      const wy = Math.round(game.wandPos.y);
      const sway = Math.sin(t * 12) * 2;
      // 逗猫棒细杆与绳子
      this.ctx.strokeStyle = '#6b4c3e';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.moveTo(wx + 24, wy - 28);
      this.ctx.lineTo(wx + 4, wy - 10);
      this.ctx.stroke();

      this.ctx.strokeStyle = '#fff3d6';
      this.ctx.beginPath();
      this.ctx.moveTo(wx + 4, wy - 10);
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

    render(game, t) {
      this.ctx.save();
      // 轻微屏震（Screen Shake Juice）
      if (game.shakeTime > 0) {
        const sx = (Math.random() - 0.5) * 2 * game.shakeMag;
        const sy = (Math.random() - 0.5) * 2 * game.shakeMag;
        this.ctx.translate(Math.round(sx), Math.round(sy));
      }

      this.drawRoom(game, t);

      // 按地板 Y 坐标深度排序，保证前景猫遮挡后景猫
      const sorted = [...game.cats].sort((a, b) => a.y - b.y);
      for (const cat of sorted) {
        this.drawCat(cat, game, t);
      }

      if (game.activeFight) {
        this.drawFightCloud(game.activeFight, t);
      }

      this.drawParticles(game);
      this.drawWand(game, t);
      this.drawFloatingTexts(game);

      // 夜晚轻微冷暖滤镜，让暖灯和窗口更治愈
      if (game.timeOfDay === 'night') {
        this.ctx.fillStyle = 'rgba(20, 28, 56, 0.14)';
        this.ctx.fillRect(0, 0, this.W, this.H);
      }

      this.ctx.restore();
    }
  }

  PixelCat.PixelRenderer = PixelRenderer;
})(window);
