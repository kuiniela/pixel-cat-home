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
      } else if (type === 'stress') {
        // 蓝色应激冷汗滴
        this.px(bx + 5, by + 1, 1, 1, '#4cc9f0');
        this.px(bx + 4, by + 2, 3, 2, '#4cc9f0');
        this.px(bx + 4, by + 4, 3, 2, '#0096c7');
        this.px(bx + 5, by + 3, 1, 1, '#ffffff');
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
      // 窗外飞鸟奇遇！
      if (game.windowBird) {
        const b = game.windowBird;
        const wing = Math.floor(t * 12) % 2;
        this.px(b.x, b.y, 4, 2, b.color);
        this.px(b.x + 1, b.y - 1 + wing * 2, 2, 1, '#ffffff');
        this.px(b.dir > 0 ? b.x + 4 : b.x - 1, b.y, 1, 1, '#ffd166');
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

      // === 温馨落地暖灯（可升级为复古星空暖灯） ===
      const hasStarLamp = game.furniture && game.furniture.starLamp;
      this.px(60, 74, 2, 18, hasStarLamp ? '#4a3b5c' : '#6b4c3e');
      this.px(57, 91, 8, 3, hasStarLamp ? '#4a3b5c' : '#6b4c3e');
      if (hasStarLamp) {
        this.px(55, 63, 12, 11, '#2d3142');
        this.px(56, 62, 10, 2, '#ffd166');
        const tw = Math.floor(t * 3) % 2;
        this.px(57, 66, 2, 2, tw ? '#ffe6a7' : '#ffd166');
        this.px(63, 68, 2, 2, tw ? '#ffd166' : '#ffe6a7');
        this.px(60, 65, 1, 1, '#ffffff');
        if (tod === 'night' || tod === 'sunset') {
          this.ctx.fillStyle = 'rgba(255, 214, 102, 0.22)';
          this.ctx.beginPath();
          this.ctx.arc(61, 72, 32, 0, Math.PI * 2);
          this.ctx.fill();
        }
      } else {
        this.px(55, 64, 12, 10, tod === 'night' ? '#ffe6a7' : '#e9c46a');
        this.px(56, 63, 10, 2, '#d4a373');
        if (tod === 'night' || tod === 'sunset') {
          this.ctx.fillStyle = 'rgba(255, 224, 130, 0.16)';
          this.ctx.beginPath();
          this.ctx.arc(61, 72, 26, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }

      // === 中心编织地毯 ===
      this.px(42, 132, 56, 30, '#e9c46a');
      this.px(46, 129, 48, 36, '#e9c46a');
      this.px(47, 134, 46, 26, '#f4d58d');
      this.px(52, 138, 36, 18, '#e76f51');
      this.px(56, 141, 28, 12, '#f4d58d');

      // === 左侧毛绒大沙发 (可升级为奶油云朵大沙发！) ===
      const isCream = game.furniture && game.furniture.creamSofa;
      this.px(8, 84, 46, 25, isCream ? '#e6ccb2' : '#d66853');
      this.px(10, 80, 42, 8, isCream ? '#f5ebe0' : '#e07a5f');
      this.px(8, 91, 6, 18, isCream ? '#d5bdaf' : '#b8503d');
      this.px(48, 91, 6, 18, isCream ? '#d5bdaf' : '#b8503d');
      this.px(14, 93, 34, 12, isCream ? '#fffaf3' : '#f29e86');
      this.px(31, 93, 1, 12, isCream ? '#d5bdaf' : '#d66853');
      if (isCream) {
        // 柔软云朵小抱枕
        this.px(15, 86, 7, 6, '#ffcad4');
        this.px(40, 86, 7, 6, '#bde0fe');
      }
      this.px(10, 109, 42, 3, 'rgba(40,20,10,0.22)');

      // === 右侧多层高猫爬架 (可升级为豪华城堡猫爬架！) ===
      const isCastle = game.furniture && game.furniture.castleTree;
      this.px(102, 95, 34, 8, isCastle ? '#cdb4db' : '#d4a373');
      this.px(104, 103, 30, 3, 'rgba(40,20,10,0.22)');
      this.px(118, 40, 5, 56, isCastle ? '#e2d4f0' : '#bc8a5f');
      for (let y = 44; y < 94; y += 3) {
        this.px(118, y, 5, 1, isCastle ? '#ffd166' : '#e6ccb2');
      }
      // 猫窝小木箱 / 城堡门洞
      this.px(112, 78, 22, 16, isCastle ? '#b8a0d2' : '#c08552');
      this.px(117, 83, 11, 11, '#4a2c1d');
      if (isCastle) {
        // 城堡小垛口与金色装饰
        this.px(112, 75, 4, 3, '#cdb4db');
        this.px(121, 75, 4, 3, '#cdb4db');
        this.px(130, 75, 4, 3, '#cdb4db');
        this.px(119, 81, 7, 2, '#ffd166');
      }
      // 中层跳台
      this.px(96, 70, 24, 5, isCastle ? '#cdb4db' : '#d4a373');
      this.px(97, 68, 22, 3, isCastle ? '#ffe5ec' : '#faedcd');
      // 顶层瞭望台
      this.px(106, 40, 28, 5, isCastle ? '#cdb4db' : '#d4a373');
      this.px(107, 38, 26, 3, isCastle ? '#bde0fe' : '#faedcd');
      if (isCastle) {
        // 顶部小旗帜 & 晃动逗猫吊球
        this.px(131, 30, 1, 8, '#ffd166');
        this.px(132, 30, 5, 3, '#ff5e7e');
        const ballSw = Math.round(Math.sin(t * 3) * 1.5);
        this.px(102, 74, 1, 7, '#fff3d6');
        this.px(101 + ballSw, 81, 3, 3, '#ff8fab');
      }

      // === 商店限定高颜值家具：发光像素鱼缸（摆在左侧地板，猫会跑来半身站立看鱼！） ===
      if (game.furniture && game.furniture.fishTank) {
        // 鱼缸底座柜
        this.px(5, 134, 19, 8, '#7f5539');
        this.px(6, 136, 17, 5, '#5c3a21');
        this.px(6, 142, 17, 2, 'rgba(35,18,10,0.22)');
        // 玻璃水缸框架
        this.px(5, 118, 19, 16, '#3d5a80');
        this.px(7, 120, 15, 12, '#48cae4');
        this.px(7, 129, 15, 3, '#e9c46a'); // 底部细沙
        // 摇摆水草
        const sw = Math.floor(t * 2) % 2;
        this.px(8, 124, 2, 5, '#2a9d8f');
        this.px(8 + sw, 122, 2, 2, '#52b788');
        this.px(19, 125, 2, 4, '#2a9d8f');
        // 两条游动的小金鱼！
        const fx1 = 11 + Math.sin(t * 1.6) * 4;
        const fy1 = 123 + Math.cos(t * 2.2) * 1.5;
        this.px(fx1, fy1, 3, 2, '#ff6b35');
        this.px(fx1 + (Math.cos(t * 1.6) > 0 ? -1 : 3), fy1, 1, 2, '#ffd166');
        const fx2 = 14 + Math.cos(t * 1.2) * 3.5;
        const fy2 = 126 + Math.sin(t * 1.9) * 1;
        this.px(fx2, fy2, 2, 2, '#ffd166');
        // 上升水泡
        const by = 128 - ((t * 5) % 7);
        this.px(17, by, 1, 1, '#ffffff');
        // 夜晚水蓝柔光
        if (tod === 'night' || tod === 'sunset') {
          this.ctx.fillStyle = 'rgba(72, 202, 228, 0.16)';
          this.ctx.beginPath();
          this.ctx.arc(14, 126, 18, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }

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

      // === 饮水点：普通水碗 / 自动流动饮水机（位于猫粮碗正下方） ===
      const waterX = 110;
      const waterY = 152;
      if (game.furniture && game.furniture.waterFountain) {
        this.px(waterX, waterY - 2, 16, 10, '#e9ecef');
        this.px(waterX + 2, waterY, 12, 5, '#48cae4');
        this.px(waterX + 6, waterY - 6, 4, 6, '#adb5bd');
        const drip = Math.floor(t * 7) % 2;
        this.px(waterX + 7, waterY - 8 + drip, 2, 2, '#90e0ef');
        this.px(waterX + 5, waterY - 4 + drip, 1, 4, '#90e0ef');
        this.px(waterX + 10, waterY - 4 + drip, 1, 4, '#90e0ef');
      } else {
        this.px(waterX, waterY - 2, 16, 9, '#90e0ef');
        this.px(waterX + 1, waterY, 14, 6, '#48cae4');
        this.px(waterX + 2, waterY + 1, 12, 4, '#2b2d42');
        if (game.water > 0) {
          const wh = Math.max(2, Math.round((game.water / C.WATER_MAX) * 4));
          this.px(waterX + 2, waterY + 5 - wh, 12, wh, '#4cc9f0');
          this.px(waterX + 4, waterY + 5 - wh, 4, 1, '#caf0f8');
        }
      }

      // === 地板浮毛团（完整保留掉毛猫的专属花色：主色+条纹+肚皮斑，一眼认出是谁掉的！） ===
      for (const fur of game.furballs || []) {
        const fx = Math.round(fur.x);
        const fy = Math.round(fur.y);
        const mainC = fur.color || '#efe5d8';
        const stripeC = fur.stripe || '#c8b6a6';
        const bellyC = fur.belly || mainC;
        // 轻微阴影衬底，防止浅色猫毛与地板融在一起
        this.px(fx, fy + 3, 6, 1, 'rgba(40, 20, 10, 0.24)');
        // 蓬松毛团主体 (6x3 + 顶部 4x1)
        this.px(fx + 1, fy - 1, 4, 1, mainC);
        this.px(fx, fy, 6, 3, mainC);
        // 品种辨识花纹斑点（大橘深橘纹 / 奶牛黑白斑 / 三花橘+黑斑 / 暹罗焦糖边 / 蓝猫深灰纹）
        this.px(fx + 1, fy, 2, 1, stripeC);
        this.px(fx + 4, fy + 1, 2, 1, stripeC);
        this.px(fx + 1, fy + 2, 2, 1, bellyC);
        if (fur.breedId === 'calico') {
          // 三花猫毛团明确呈现 白 + 橘 + 深灰三色！
          this.px(fx, fy, 2, 2, '#e76f51');
          this.px(fx + 4, fy + 1, 2, 2, '#3d405b');
        } else if (fur.breedId === 'tuxedo') {
          // 奶牛猫毛团明确呈现 黑 + 纯白双色！
          this.px(fx + 2, fy + 1, 2, 2, '#f8f9fa');
        }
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

    drawCat(cat, game, t) {
      if (cat.state === 'fight') return; // 打架时统一画成卡通烟雾团

      const { body, stripe, belly, ear, eye } = cat.palette;
      const gx = Math.round(cat.x);
      const gy = Math.round(cat.y);
      const oz = Math.round(cat.z);
      const oy = gy - oz;
      const isSelected = game.selectedCatId === cat.id;

      const sq = cat.squash > 0 ? Math.sin((cat.squash / 0.28) * Math.PI) : 0;
      const squishY = sq > 0.1 ? 1 : 0;

      const step = Math.floor(t * (cat.state === 'zoomies' || cat.state === 'chase' ? 12 : 4.5)) % 2;

      const inMidAir = cat.state === 'jump';
      const shadowY = inMidAir ? gy + 8 : oy + 8;
      const shadowScale = inMidAir ? Math.max(0.5, 1 - oz / 95) : 1;
      const sw = Math.max(6, Math.round(11 * shadowScale));
      this.px(gx + Math.round((12 - sw) / 2), shadowY, sw, 2, 'rgba(35, 18, 10, 0.26)');

      if (game.showZGuide && oz > 1) {
        for (let y = oy + 9; y < gy + 8; y += 3) {
          this.px(gx + 6, y, 1, 2, '#00f5d4');
        }
        this.px(gx + 5, gy + 8, 3, 1, '#00f5d4');
      }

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
        this.px(gx + 2, oy + 6, 2, 1, '#2b211e');
        this.px(gx + 5, oy + 6, 2, 1, '#2b211e');
        this.px(gx + 10, oy + 7, 2, 1, stripe);
        const zy = Math.floor((t * 1.6) % 7);
        this.drawZ(gx + 9, oy - 3 - zy);
      } else if (cat.state === 'loaf') {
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
      } else if (cat.state === 'stand' || cat.state === 'watch_bird') {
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
      } else if (cat.state === 'bury') {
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
        // 🥣 专属干饭/喝水动画：头自然前伸探向碗里，不再与身体和前腿重叠缺块！
        const dip = Math.floor(t * 6) % 2;
        const bx = gx;
        // 完整躯干 + 肚皮 + 条纹 + 清晰四条腿
        this.px(bx, oy + 2, 9, 5, body);
        this.px(bx + 2, oy + 6, 5, 1, belly);
        this.px(bx + 2, oy + 2, 2, 2, stripe);
        this.px(bx + 5, oy + 2, 2, 2, stripe);
        this.px(bx + 1, oy + 7, 2, 2, body); // 后腿
        this.px(bx + 6, oy + 7, 2, 2, body); // 前腿（不再被头盖住！）
        // 微微前探低头进食的完整头部（带清晰粉耳与肩颈分界）
        const hx = bx + 7;
        const hy = oy + 1 + dip;
        this.px(hx, hy, 6, 5, body);
        this.px(hx, hy + 1, 1, 3, stripe); // 轻微肩颈分界线，轮廓清晰不糊成一团
        this.px(hx + 1, hy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(hx + 4, hy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(hx + 2, hy, 1, 1, ear);
        this.px(hx + 4, hy, 1, 1, ear);
        if (cat.breedId === 'siamese') this.px(hx + 3, hy + 2, 3, 2, stripe);
        this.px(hx + 4, hy + 2, 1, 1, cat.oddEyes ? '#ffb703' : eye);
        this.px(hx + 5, hy + 3, 1, 1, '#ff9ebb');
        // 身后心情尾巴
        this.drawMoodTail(bx - 1, oy + 3, cat, t, -1);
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
        // 漂浮回血绿色小十字 +
        const py = oy - 6 - (Math.floor(t * 4) % 4);
        this.px(gx + 5, py, 1, 3, '#52b788');
        this.px(gx + 4, py + 1, 3, 1, '#52b788');
        this.drawMoodTail(facingRight ? gx + 1 : gx + 10, oy + 7, cat, t, facingRight ? -1 : 1);
      } else if (cat.state === 'belly_up') {
        // ☁️ 躺倒露肚皮（极度安心 or 打架认怂）：四脚朝天露出大块软白肚皮！
        const pawW = Math.floor(t * 3) % 2;
        // 躺平的背与头
        this.px(gx, oy + 5, 13, 4, body);
        this.px(gx + 3, oy + 4, 8, 4, belly); // 软绵绵大白肚皮！
        this.px(gx + 5, oy + 8, 2, 1, stripe);
        this.px(gx + 9, oy + 8, 2, 1, stripe);
        // 朝天微微晃动的四只小爪
        this.px(gx + 3, oy + 2 + pawW, 2, 2, belly);
        this.px(gx + 6, oy + 2 + (1 - pawW), 2, 2, belly);
        this.px(gx + 9, oy + 2 + (1 - pawW), 2, 2, belly);
        this.px(gx + 11, oy + 3 + pawW, 2, 2, belly);
        // 歪在左侧的小脑袋
        this.px(gx - 2, oy + 4, 5, 5, body);
        this.px(gx - 2, oy + 3, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 1, oy + 3, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        if (cat.breedId === 'siamese') this.px(gx - 1, oy + 5, 3, 2, stripe);
        this.px(gx - 1, oy + 6, 2, 1, '#2b211e');
        this.px(gx + 1, oy + 7, 1, 1, '#ff9ebb');
        // 右侧轻卷的尾巴
        this.px(gx + 13, oy + 7, 3, 1, stripe);
      } else if (cat.state === 'side_stretch') {
        // 📏 多方向侧躺伸大懒腰（4 种自然角度：0左平、1右平、2左上→右下斜躺、3右上→左下斜躺！）
        const ang = cat.stretchAngle || 0;
        const ext = Math.sin(t * 2.5) > 0 ? 1 : 0;
        if (ang === 0 || ang === 1) {
          // 水平朝左 / 朝右抻成超长猫条！
          const headLeft = ang === 0;
          const dir = headLeft ? -1 : 1;
          const bx = gx;
          this.px(bx, oy + 4, 12, 4, body);
          this.px(bx + 2, oy + 7, 8, 2, belly);
          this.px(bx + 4, oy + 4, 2, 2, stripe);
          this.px(bx + 8, oy + 4, 2, 2, stripe);
          // 前后腿笔直向两侧抻长
          this.px(headLeft ? bx - 4 - ext : bx + 12, oy + 6, 4 + ext, 2, belly);
          this.px(headLeft ? bx + 12 : bx - 4 - ext, oy + 6, 4 + ext, 2, body);
          // 贴地侧卧小脑袋
          const hx = headLeft ? bx - 2 : bx + 8;
          this.px(hx, oy + 2, 6, 5, body);
          this.px(hx, oy + 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx + 4, oy + 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx + 1, oy + 2, 1, 1, ear);
          if (cat.breedId === 'siamese') this.px(hx + 1, oy + 4, 4, 2, stripe);
          this.px(hx + (headLeft ? 1 : 3), oy + 4, 2, 1, '#2b211e');
          this.px(hx + (headLeft ? 0 : 5), oy + 5, 1, 1, '#ff9ebb');
          this.px(headLeft ? bx + 14 : bx - 3, oy + 4, 2, 1, stripe);
        } else {
          // 斜向 45° 对角线侧躺伸长（ang=2 头左上→脚右下；ang=3 头右上→脚左下）
          const diagR = ang === 2 ? 1 : -1;
          // 阶梯状斜向拉长的猫条身躯
          this.px(gx + 2, oy + 1, 6, 4, body);
          this.px(gx + 2 + diagR * 2, oy + 3, 7, 4, body);
          this.px(gx + 2 + diagR * 4, oy + 5, 6, 4, body);
          this.px(gx + 3 + diagR * 2, oy + 5, 5, 2, belly);
          this.px(gx + 4 + diagR * 2, oy + 3, 2, 2, stripe);
          // 前爪斜向上前抻长，后腿斜向后下抻长
          this.px(gx + (diagR > 0 ? -1 - ext : 8), oy - 1 - ext, 3 + ext, 2, belly);
          this.px(gx + (diagR > 0 ? 8 : -1 - ext), oy + 8, 3 + ext, 2, body);
          // 贴着前胸的舒展小脑袋
          const hx = diagR > 0 ? gx + 1 : gx + 5;
          this.px(hx, oy, 5, 4, body);
          this.px(hx, oy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx + 3, oy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
          this.px(hx + 1, oy + 2, 2, 1, '#2b211e');
          this.px(hx + (diagR > 0 ? 0 : 4), oy + 3, 1, 1, '#ff9ebb');
          this.px(gx + (diagR > 0 ? 11 : -2), oy + 6, 2, 1, stripe);
        }
      } else if (cat.state === 'sit' || cat.state === 'beg' || cat.state === 'poop' || cat.state === 'cuddle') {
        const strain = cat.state === 'poop' ? (Math.floor(t * 10) % 2) : 0;
        const isMale = cat.gender === 'male';
        this.px(gx + 2, oy + 3 + squishY, 8, 6 - squishY, body);
        this.px(gx + 4, oy + 5 + squishY, 4, 4 - squishY, belly);
        // 公猫微微发腮圆脸（左右各宽 1px），母猫保持精致秀气小脸
        this.px(gx + (isMale ? 1 : 2), oy - 1 + squishY, isMale ? 10 : 8, 5, body);
        this.px(gx + 2, oy - 2 + squishY, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 8, oy - 2 + squishY, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(gx + 3, oy - 1 + squishY, 1, 1, ear);
        this.px(gx + 8, oy - 1 + squishY, 1, 1, ear);
        if (cat.breedId === 'siamese') {
          this.px(gx + 4, oy + 1 + squishY, 4, 3, stripe);
        } else {
          this.px(gx + 5, oy - 1 + squishY, 2, 1, stripe);
        }
        const blink = (Math.floor(t * 2) % 9) === 0 || cat.state === 'poop';
        const leftEye = cat.oddEyes ? '#4cc9f0' : eye;
        const rightEye = cat.oddEyes ? '#ffb703' : eye;
        if (blink) {
          this.px(gx + 3 + strain, oy + 2 + squishY, 2, 1, '#2b211e');
          this.px(gx + 7 - strain, oy + 2 + squishY, 2, 1, '#2b211e');
        } else {
          this.px(gx + 4, oy + 1 + squishY, 1, 2, leftEye);
          this.px(gx + 7, oy + 1 + squishY, 1, 2, rightEye);
        }
        this.px(gx + 5, oy + 3 + squishY, 2, 1, '#ff9ebb');
        this.drawMoodTail(gx + 10, oy + 7, cat, t, 1);
      } else {
        // 走动 / 跑酷 / 飞跃 / 追逗猫棒
        const flip = cat.dir < 0;
        const bx = gx + 1;
        this.px(bx, oy + 2 + squishY, 10, 5 - squishY, body);
        this.px(bx + 2, oy + 6, 6, 1, belly);
        this.px(bx + 3, oy + 2 + squishY, 1, 2, stripe);
        this.px(bx + 6, oy + 2 + squishY, 1, 2, stripe);

        const hx = flip ? gx - 1 : gx + 7;
        const hy = oy + squishY;
        this.px(hx, hy, 6, 5, body);
        this.px(hx, hy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(hx + 4, hy - 1, 2, 1, cat.breedId === 'siamese' ? stripe : body);
        this.px(hx + 1, hy, 1, 1, ear);
        this.px(hx + 4, hy, 1, 1, ear);
        if (cat.breedId === 'siamese') {
          this.px(flip ? hx : hx + 3, hy + 1, 3, 3, stripe);
        }
        const sideEye = cat.oddEyes ? (flip ? '#4cc9f0' : '#ffb703') : eye;
        this.px(flip ? hx + 1 : hx + 4, hy + 1, 1, 2, sideEye);
        this.px(flip ? hx : hx + 5, hy + 3, 1, 1, '#ff9ebb');

        // 心情挂钩尾巴
        const tx = flip ? gx + 11 : gx - 1;
        this.drawMoodTail(tx, oy + 3, cat, t, flip ? 1 : -1);

        // 腿部动画
        if (cat.state === 'jump') {
          this.px(bx, oy + 7, 2, 2, body);
          this.px(bx + 8, oy + 7, 2, 2, body);
        } else if (cat.state === 'zoomies' || cat.state === 'chase') {
          const legOff = step ? 1 : -1;
          this.px(bx + 1 + legOff, oy + 7, 2, 2, body);
          this.px(bx + 7 - legOff, oy + 7, 2, 2, body);
        } else if (cat.state === 'eat' || cat.state === 'drink') {
          this.px(bx + 1, oy + 7, 2, 2, body);
          this.px(bx + 7, oy + 7, 2, 2, body);
        } else {
          this.px(bx + 1, oy + 7 + (step ? 0 : 1), 1, 2, body);
          this.px(bx + 3, oy + 7 + (step ? 1 : 0), 1, 2, body);
          this.px(bx + 7, oy + 7 + (step ? 1 : 0), 1, 2, body);
          this.px(bx + 8, oy + 7 + (step ? 0 : 1), 1, 2, body);
        }
      }

      // 领地老大专属迷你金皇冠 👑
      if (game.getAlphaCatId && game.getAlphaCatId() === cat.id && cat.state !== 'sleep') {
        const crownY = (cat.state === 'stand' || cat.state === 'watch_bird') ? oy - 9 : oy - 5;
        this.px(gx + 4, crownY + 1, 5, 2, '#ffd166');
        this.px(gx + 4, crownY, 1, 1, '#ffd166');
        this.px(gx + 6, crownY, 1, 1, '#fff3b0');
        this.px(gx + 8, crownY, 1, 1, '#ffd166');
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

      // 红色怒气符号（高清中文“点我劝架!”改由高分辨率 HTML 悬浮层渲染）
      this.px(fx + 2, fy - 14 + jitterY, 2, 4, '#e63946');
      this.px(fx + 2, fy - 9 + jitterY, 2, 1, '#e63946');
    }

    drawWand(game, t) {
      if (!game.wandMode || !game.wandPos.active) return;
      const wx = Math.round(game.wandPos.x);
      const wy = Math.round(game.wandPos.y);
      const sway = Math.sin(t * 12) * 2;
      // 逗猫棒细杆：伸到高处时也保持杆身自然可见
      const handleX = Math.min(this.W - 2, wx + 26);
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

      if (game.activeFight && game.activeFight.phase === 'brawl') {
        this.drawFightCloud(game.activeFight, t);
      }

      this.drawParticles(game);
      this.drawWand(game, t);

      // 夜晚轻微冷暖滤镜，让暖灯和窗口更治愈
      if (game.timeOfDay === 'night') {
        this.ctx.fillStyle = 'rgba(20, 28, 56, 0.14)';
        this.ctx.fillRect(0, 0, this.W, this.H);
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
    } else if (iconKey === 'catnip') {
      p(14, 18, 4, 9, '#52b788'); p(8, 11, 8, 8, '#74c69d'); p(16, 9, 8, 8, '#52b788');
      p(12, 6, 8, 7, '#95d5b2'); p(10, 14, 2, 2, '#ffffff');
    }
  };

  /**
   * 静态工具：为盲盒领养揭晓卡绘制 32x32 猫咪大头照（支持蓝金异瞳！）
   */
  PixelRenderer.drawCatPortrait = function (canvas, palette, breedId, oddEyes = false) {
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 32, 32);
    const p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const { body, stripe, belly, ear, eye } = palette;
    p(8, 18, 16, 10, body); p(12, 20, 8, 8, belly);
    p(7, 8, 18, 12, body);
    p(7, 5, 5, 3, breedId === 'siamese' ? stripe : body);
    p(20, 5, 5, 3, breedId === 'siamese' ? stripe : body);
    p(9, 6, 2, 2, ear); p(21, 6, 2, 2, ear);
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
