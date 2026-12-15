(function (global) {
  const PixelCat = (global.PixelCat = global.PixelCat || {});

  /**
   * 16 型 MBTI「猫格」完整配置表
   * 四个维度会直接驱动猫猫 AI 行为权重与被动特性：
   * - E / I：社牛贴贴 vs 纸箱/高台独处
   * - N / S：跑酷跳高好奇心 vs 务实干饭打盹
   * - F / T：温柔少打架/高好感 vs 傲娇护食/高反差萌
   * - J / P：作息规律/洁癖铲屎加成 vs 随性爱玩逗猫棒
   */
  const TYPES = {
    ENFJ: { title: '暖心社交官', color: '#2a9d8f', quote: '大家别吵架，来贴贴一起睡！',   perk: '蹭人双倍爱心 · 降低全屋打架率' },
    ENFP: { title: '社牛小话痨', color: '#e76f51', quote: '喵喵喵！快看我新发现的空气！', perk: '超爱追逗猫棒 · 心情恢复极快' },
    ENTJ: { title: '猫窝大统领', color: '#6d597a', quote: '最高那个猫爬架，是朕的宝座。', perk: '高台巡视常客 · 撸猫掉币率高' },
    ENTP: { title: '拆家小戏精', color: '#f4a261', quote: '让我试试把这团猫砂踢出盆外~',  perk: '爱搞小动作 · 逗猫棒奖励翻倍' },
    ESFJ: { title: '粘人小跟班', color: '#e07a5f', quote: '铲屎的你去哪，我也跟着！',     perk: '撸猫好感 +50% · 极少发脾气' },
    ESFP: { title: '派对干饭王', color: '#e9963e', quote: '有饭有玩具就是猫生巅峰！',     perk: '干饭超香 · 吃饱开心掉小费' },
    ESTJ: { title: '准点闹钟猫', color: '#457b9d', quote: '差一秒开饭都不行，快添粮！',   perk: '作息精准 · 铲屎奖励额外加成' },
    ESTP: { title: '跑酷战神',   color: '#d62828', quote: '凌晨三点，全屋漂移启动！',     perk: '精力充沛跑酷王 · 爱找猫切磋' },
    INFJ: { title: '神秘预言猫', color: '#4a4e69', quote: '盯着空白墙面沉思猫生……',       perk: '窗台凝望常客 · 抚摸给双倍好感' },
    INFP: { title: '纸箱小诗人', color: '#9d8189', quote: '别找我，我在快递箱里做梦呢。', perk: '纸箱忠实粉丝 · 温柔从不挑事' },
    INTJ: { title: '高冷傲娇鬼', color: '#3d5a80', quote: '勉强允许摸两下，不许越界。',   perk: '独霸猫爬架顶 · 熟了后反差掉大币' },
    INTP: { title: '液体科学家', color: '#577590', quote: '研究一下猫碗为什么会反光。',   perk: '独自发呆高手 · 低消耗不添乱' },
    ISFJ: { title: '居家小棉袄', color: '#52b788', quote: '安静窝在沙发陪你发呆~',        perk: '爱干净不挑事 · 铲屎给额外小费' },
    ISFP: { title: '窗台艺术家', color: '#d4a024', quote: '今天的阳光晒在毛上刚好~',      perk: '晒太阳专家 · 心情极易保持满格' },
    ISTJ: { title: '洁癖老干部', color: '#5c677d', quote: '砂盆里有一坨屎我都忍不了！',   perk: '洁癖星人 · 铲完屎给双倍心情' },
    ISTP: { title: '冷面捕鼠手', color: '#354f52', quote: '逗猫棒？看我一爪秒杀。',       perk: '独立不粘人 · 扑逗猫棒额外掉币' },
  };

  const MBTI = {
    TYPES,

    getInfo(code) {
      const normalized = TYPES[code] ? code : 'ESFP';
      return Object.assign({ code: normalized }, TYPES[normalized]);
    },

    /**
     * 按品种倾向随机生成 4 字母猫格（既有品种性格辨识度，又有抽卡惊喜感）
     */
    rollForBreed(breed) {
      const bias = (breed && breed.mbtiBias) || { E: 0.5, N: 0.5, F: 0.5, J: 0.5 };
      const a0 = Math.random() < bias.E ? 'E' : 'I';
      const a1 = Math.random() < bias.N ? 'N' : 'S';
      const a2 = Math.random() < bias.F ? 'F' : 'T';
      const a3 = Math.random() < bias.J ? 'J' : 'P';
      return a0 + a1 + a2 + a3;
    },

    /**
     * 把 4 个字母实时换算成猫猫 AI 行为与经济系数
     */
    getModifiers(code) {
      const c = TYPES[code] ? code : 'ESFP';
      const isE = c[0] === 'E';
      const isN = c[1] === 'N';
      const isF = c[2] === 'F';
      const isJ = c[3] === 'J';

      return {
        isE,
        isN,
        isF,
        isJ,
        // 主动找其他猫“贴贴蹭头”的概率
        socialChance: (isE ? 0.34 : 0.08) + (isF ? 0.12 : 0),
        // 偏爱纸箱/猫爬架顶/窗台独处的权重
        soloPerchChance: isE ? 0.28 : 0.55,
        // 跑酷系数（N + P 更容易突发跑酷）
        zoomieMult: (isN ? 1.45 : 0.65) * (isJ ? 0.75 : 1.35),
        // 挑事打架系数（T + P 更容易哈气，F 极少打架）
        fightMult: (isF ? 0.35 : 1.55) * (isJ ? 0.8 : 1.25),
        // 撸猫好感倍率
        petAffectionMult: (isF ? 1.35 : 0.9) * (isE ? 1.15 : 0.95),
        // 撸猫掉币概率加成
        petCoinChance: isE ? 0.58 : isF ? 0.5 : 0.38,
        // 洁癖：J 型在 2 坨便便就开始嫌弃，但铲完屎给额外小费
        dirtyThreshold: isJ ? 2 : 3,
        scoopBonus: isJ ? 3 : 0,
        // 逗猫棒扑中额外猫币
        wandBonus: !isJ ? 2 : 0,
        // 饥饿与精力消耗微调（S 爱吃睡、N 更耗精力）
        hungerMult: isN ? 0.95 : 1.1,
        energyMult: isN ? 1.15 : 0.85,
      };
    },
  };

  PixelCat.MBTI = MBTI;
})(window);
