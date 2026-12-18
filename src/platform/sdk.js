(function (global) {
  const PixelCat = (global.PixelCat = global.PixelCat || {});

  const SAVE_KEY = 'pixel_cat_home_save_v1';
  const PHOTO_KEY = 'pixel_cat_home_photos_v1';

  /**
   * 平台适配层：
   * 当前在浏览器使用 localStorage + 模拟激励视频弹窗；
   * 未来打包微信小游戏 / 抖音小游戏时，只需替换本文件中的 wx.* / tt.* 调用。
   */
  const Platform = {
    getEnv() {
      if (typeof wx !== 'undefined' && wx.getStorageSync) return 'wechat';
      if (typeof tt !== 'undefined' && tt.getStorageSync) return 'douyin';
      return 'web';
    },

    loadSave() {
      try {
        const env = this.getEnv();
        let raw = null;
        if (env === 'wechat') raw = wx.getStorageSync(SAVE_KEY);
        else if (env === 'douyin') raw = tt.getStorageSync(SAVE_KEY);
        else raw = global.localStorage.getItem(SAVE_KEY);
        if (!raw) return null;
        return typeof raw === 'string' ? JSON.parse(raw) : raw;
      } catch (e) {
        console.warn('[Platform] loadSave failed:', e);
        return null;
      }
    },

    saveData(data) {
      try {
        const raw = JSON.stringify(data);
        const env = this.getEnv();
        if (env === 'wechat') wx.setStorageSync(SAVE_KEY, raw);
        else if (env === 'douyin') tt.setStorageSync(SAVE_KEY, raw);
        else global.localStorage.setItem(SAVE_KEY, raw);
        return true;
      } catch (e) {
        console.warn('[Platform] saveData failed:', e);
        return false;
      }
    },

    clearSave() {
      try {
        const env = this.getEnv();
        if (env === 'wechat') wx.removeStorageSync(SAVE_KEY);
        else if (env === 'douyin') tt.removeStorageSync(SAVE_KEY);
        else global.localStorage.removeItem(SAVE_KEY);
      } catch (e) {
        console.warn('[Platform] clearSave failed:', e);
      }
    },

    /** 📸 读取萌猫相册本地保存的照片列表（独立存储键，不撑爆主存档码！） */
    loadPhotos() {
      try {
        const env = this.getEnv();
        let raw = null;
        if (env === 'wechat') raw = wx.getStorageSync(PHOTO_KEY);
        else if (env === 'douyin') raw = tt.getStorageSync(PHOTO_KEY);
        else raw = global.localStorage.getItem(PHOTO_KEY);
        if (!raw) return [];
        const list = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return Array.isArray(list) ? list : [];
      } catch (e) {
        console.warn('[Platform] loadPhotos failed:', e);
        return [];
      }
    },

    /** 📸 持久化保存萌猫相册（自动裁剪超额旧照防止 localStorage 溢出） */
    savePhotos(list) {
      const safe = Array.isArray(list) ? list.slice(0, 24) : [];
      const tryWrite = (arr) => {
        const raw = JSON.stringify(arr);
        const env = this.getEnv();
        if (env === 'wechat') wx.setStorageSync(PHOTO_KEY, raw);
        else if (env === 'douyin') tt.setStorageSync(PHOTO_KEY, raw);
        else global.localStorage.setItem(PHOTO_KEY, raw);
      };
      try {
        tryWrite(safe);
        return true;
      } catch (e) {
        // 存储空间紧张时逐步裁剪最旧照片重试，确保最新美照一定能保存成功！
        let trimmed = safe.slice();
        while (trimmed.length > 1) {
          trimmed.pop();
          try { tryWrite(trimmed); return true; } catch (_) {}
        }
        console.warn('[Platform] savePhotos failed:', e);
        return false;
      }
    },

    /** 导出存档码（Base64 包装 UTF-8 JSON，跨手机/换浏览器/防清缓存一键恢复！） */
    exportSaveCode(data) {
      try {
        const json = JSON.stringify(data);
        const bytes = new TextEncoder().encode(json);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return 'PCH1_' + global.btoa(bin);
      } catch (e) {
        console.warn('[Platform] exportSaveCode failed:', e);
        return '';
      }
    },

    /** 解析并校验导入的存档码 */
    importSaveCode(code) {
      try {
        const clean = String(code || '').trim();
        if (!clean.startsWith('PCH1_')) return null;
        const bin = global.atob(clean.slice(5));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const json = new TextDecoder().decode(bytes);
        const parsed = JSON.parse(json);
        if (!parsed || !Array.isArray(parsed.cats) || parsed.cats.length === 0) return null;
        return parsed;
      } catch (e) {
        console.warn('[Platform] importSaveCode failed:', e);
        return null;
      }
    },

    vibrateShort() {
      try {
        const env = this.getEnv();
        if (env === 'wechat' && wx.vibrateShort) wx.vibrateShort({ type: 'light' });
        else if (env === 'douyin' && tt.vibrateShort) tt.vibrateShort();
        else if (global.navigator && global.navigator.vibrate) global.navigator.vibrate(12);
      } catch (_) {}
    },

    /**
     * 激励视频广告占位（M1 Web 演示版使用 2 秒快速模拟弹窗，方便总监体验 IAA 节奏）
     */
    showRewardedAd(placementName, onComplete) {
      if (typeof this._adHandler === 'function') {
        this._adHandler(placementName, onComplete);
      } else {
        onComplete(true);
      }
    },

    setAdUiHandler(fn) {
      this._adHandler = fn;
    },
  };

  PixelCat.Platform = Platform;
})(window);
