(function (global) {
  const PixelCat = (global.PixelCat = global.PixelCat || {});

  const Config = {
    // 逻辑像素分辨率（搭配顶部 HUD 和底部操作栏后正好组成标准 9:16 竖屏）
    WIDTH: 144,
    HEIGHT: 204,

    // 房间划分：上方 0..92 为高墙立体区，下方 92..204 为宽敞 2.5D 地板
    WALL_BOTTOM: 92,
    FLOOR_BOUNDS: {
      minX: 14,
      maxX: 120,
      minY: 112,
      maxY: 188,
    },

    // 经济与生态核心数值
    INITIAL_COINS: 45,
    FOOD_REFILL_COST: 8,
    FOOD_MAX: 100,
    SCOOP_REWARD: 6,
    PET_COOLDOWN: 1.4,
    FIGHT_BREAKUP_REWARD: 10,
    MAX_POOPS: 5,

    // 关键家具与高台点位（像素级校准：脚底 oy+9 = (y - z) + 9 精准落在家具表面）
    SPOTS: {
      treeTop:      { id: 'treeTop',      name: '猫爬架顶层', x: 114, y: 98,  z: 67, elevated: true },
      treeMid:      { id: 'treeMid',      name: '猫爬架中层', x: 102, y: 98,  z: 37, elevated: true },
      windowSill:   { id: 'windowSill',   name: '阳光窗台',   x: 67,  y: 93,  z: 48, elevated: true },
      wallShelf:    { id: 'wallShelf',    name: '壁挂猫架',   x: 25,  y: 93,  z: 47, elevated: true },
      sofaLeft:     { id: 'sofaLeft',     name: '沙发左边',   x: 16,  y: 107, z: 14, elevated: true },
      sofaRight:    { id: 'sofaRight',    name: '沙发右边',   x: 34,  y: 107, z: 14, elevated: true },
      cardboardBox: { id: 'cardboardBox', name: '快递纸箱',   x: 19,  y: 163, z: 0,  elevated: false },
      rugCenter:    { id: 'rugCenter',    name: '温暖地毯',   x: 64,  y: 145, z: 0,  elevated: false },
      foodBowl:     { id: 'foodBowl',     name: '猫粮碗',     x: 97,  y: 131, z: 0,  elevated: false },
      litterBox:    { id: 'litterBox',    name: '猫砂盆',     x: 114, y: 176, z: 0,  elevated: false },
    },

    // 猫咪品种与性格预设（含 MBTI 品种倾向概率）
    CAT_BREEDS: [
      {
        id: 'orange',
        name: '橘座',
        altNames: ['胖橘', '蛋黄', '柿子', '橘大爷'],
        breed: '中华大橘',
        trait: '贪吃爱睡 · 圆滚滚',
        price: 60,
        starter: true,
        pitch: 0.92,
        mbtiBias: { E: 0.65, N: 0.25, F: 0.75, J: 0.4 },
        statsMod: { hungerDrain: 1.25, energyDrain: 1.0, zoomieChance: 0.7, fightChance: 0.8 },
        palette: { body: '#f4a261', stripe: '#d97736', belly: '#ffe5c4', ear: '#f9b4c4', eye: '#2b211e' },
      },
      {
        id: 'tuxedo',
        name: '奥利奥',
        altNames: ['奶牛', '警长', '墨水', '曲奇'],
        breed: '精力奶牛猫',
        trait: '爱爬高 · 半夜跑酷王',
        price: 75,
        starter: true,
        pitch: 1.08,
        mbtiBias: { E: 0.8, N: 0.78, F: 0.35, J: 0.22 },
        statsMod: { hungerDrain: 0.95, energyDrain: 0.85, zoomieChance: 1.5, fightChance: 1.35 },
        palette: { body: '#2d3142', stripe: '#191c26', belly: '#f8f9fa', ear: '#e5989b', eye: '#72efdd' },
      },
      {
        id: 'calico',
        name: '布丁',
        altNames: ['花花', '招财', '焦糖', '奶茶'],
        breed: '招财三花',
        trait: '傲娇粘人 · 爱蹲窗台',
        price: 80,
        starter: false,
        pitch: 1.18,
        mbtiBias: { E: 0.45, N: 0.55, F: 0.7, J: 0.5 },
        statsMod: { hungerDrain: 1.0, energyDrain: 0.95, zoomieChance: 1.1, fightChance: 1.0 },
        palette: { body: '#fff8f0', stripe: '#e76f51', belly: '#3d405b', ear: '#ffb5c2', eye: '#2b211e' },
      },
      {
        id: 'british',
        name: '团子',
        altNames: ['蓝胖', '馒头', '灰灰', '糯米'],
        breed: '英短蓝猫',
        trait: '佛系稳重 · 沙发常驻',
        price: 120,
        starter: false,
        pitch: 0.85,
        mbtiBias: { E: 0.25, N: 0.25, F: 0.72, J: 0.75 },
        statsMod: { hungerDrain: 1.15, energyDrain: 1.1, zoomieChance: 0.5, fightChance: 0.5 },
        palette: { body: '#7c8ea6', stripe: '#5c6e85', belly: '#cfd8e3', ear: '#e6b8c4', eye: '#ffb703' },
      },
      {
        id: 'siamese',
        name: '煤球',
        altNames: ['挖煤工', '黑脸', '可可', '摩卡'],
        breed: '话痨暹罗',
        trait: '好奇宝宝 · 拆家能手',
        price: 180,
        starter: false,
        pitch: 1.26,
        mbtiBias: { E: 0.85, N: 0.75, F: 0.55, J: 0.3 },
        statsMod: { hungerDrain: 1.0, energyDrain: 0.8, zoomieChance: 1.45, fightChance: 1.2 },
        palette: { body: '#efe1ce', stripe: '#4a3728', belly: '#f7efe3', ear: '#3d2b1f', eye: '#4cc9f0' },
      },
      {
        id: 'white',
        name: '雪球',
        altNames: ['棉花糖', '汤圆', '云朵', '白白'],
        breed: '长毛小白',
        trait: '优雅仙女 · 爱干净',
        price: 240,
        starter: false,
        pitch: 1.22,
        mbtiBias: { E: 0.22, N: 0.6, F: 0.4, J: 0.8 },
        statsMod: { hungerDrain: 0.9, energyDrain: 1.0, zoomieChance: 0.9, fightChance: 0.6 },
        palette: { body: '#fcfcfc', stripe: '#e5e5e5', belly: '#ffffff', ear: '#ffc2d1', eye: '#4895ef' },
      },
    ],
    MAX_CATS: 8,
    POOL_REFRESH_COST: 12,

    // 打工小任务列表
    WORK_GIGS: [
      { id: 'neighbor', title: '帮邻居喂猫铲屎', desc: '快速跑腿，立等结账', clicks: 5, reward: 18, icon: '🧹' },
      { id: 'cafe',     title: '猫咖兼职端咖啡', desc: '手速越快小费越高',   clicks: 8, reward: 32, icon: '☕' },
      { id: 'photo',    title: '接单拍萌猫写真', desc: '捕捉绝美瞬间赚大钱', clicks: 12, reward: 52, icon: '📷' },
    ],

    // 状态中文映射（用于猫咪档案与头顶调试/观察）
    STATE_LABELS: {
      wander:  '闲逛中',
      jump:    '飞跃中',
      sit:     '发呆卖萌',
      sleep:   '睡懒觉 Zzz',
      eat:     '埋头干饭',
      poop:    '认真拉屎',
      zoomies: '⚡发疯跑酷!',
      fight:   '💢哈气打架!',
      cuddle:  '💕贴贴蹭头',
      chase:   '追逗猫棒!',
      beg:     '抗议没粮!',
    },
  };

  PixelCat.Config = Config;
})(window);
