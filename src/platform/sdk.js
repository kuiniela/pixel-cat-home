(function (global) {
  const PixelCat = (global.PixelCat = global.PixelCat || {});

  const SAVE_KEY = 'pixel_cat_home_save_v1';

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
