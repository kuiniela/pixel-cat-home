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

    /** 导出存档码（同步旧版 PCH1_：Base64 包装 UTF-8 JSON，作为兜底与向下兼容格式） */
    exportSaveCode(data) {
      try {
        const json = JSON.stringify(data);
        const bytes = new TextEncoder().encode(json);
        return 'PCH1_' + this._bytesToBase64(bytes, false);
      } catch (e) {
        console.warn('[Platform] exportSaveCode failed:', e);
        return '';
      }
    },

    /** 是否支持原生无损 DEFLATE 压缩（PCH2_ 存档码） */
    supportsCompressedSave() {
      const CS = global.CompressionStream || (typeof CompressionStream === 'function' ? CompressionStream : null);
      const DS = global.DecompressionStream || (typeof DecompressionStream === 'function' ? DecompressionStream : null);
      return Boolean(CS && DS);
    },

    _bytesToBase64(bytes, urlSafe) {
      let bin = '';
      const CHUNK = 0x8000;
      for (let i = 0; i < bytes.length; i += CHUNK) {
        const end = Math.min(i + CHUNK, bytes.length);
        let part = '';
        for (let j = i; j < end; j++) part += String.fromCharCode(bytes[j]);
        bin += part;
      }
      let b64 = global.btoa(bin);
      if (urlSafe) {
        b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      }
      return b64;
    },

    _base64ToBytes(str, urlSafe) {
      let b64 = str;
      if (urlSafe) {
        b64 = b64.replace(/-/g, '+').replace(/_/g, '/');
        const pad = b64.length % 4;
        if (pad === 2) b64 += '==';
        else if (pad === 3) b64 += '=';
        else if (pad === 1) throw new Error('Invalid base64url length');
      }
      const bin = global.atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    },

    async _runDeflateStream(bytes, stream) {
      const writer = stream.writable.getWriter();
      const reader = stream.readable.getReader();
      const chunks = [];
      let total = 0;
      const readAll = (async () => {
        while (true) {
          const res = await reader.read();
          if (res.done) break;
          if (res.value && res.value.length) {
            chunks.push(res.value);
            total += res.value.length;
          }
        }
      })();
      const writeAll = (async () => {
        await writer.write(bytes);
        await writer.close();
      })();
      await Promise.all([writeAll, readAll]);
      const out = new Uint8Array(total);
      let offset = 0;
      for (let i = 0; i < chunks.length; i++) {
        out.set(chunks[i], offset);
        offset += chunks[i].length;
      }
      return out;
    },

    /** 导出无损 DEFLATE 压缩存档码（PCH2_，带即时解压自检；老环境自动降级为 PCH1_） */
    async exportSaveCodeMetaAsync(data) {
      try {
        const json = JSON.stringify(data);
        const rawBytes = new TextEncoder().encode(json);
        const pch1 = 'PCH1_' + this._bytesToBase64(rawBytes, false);
        const CS = global.CompressionStream || (typeof CompressionStream === 'function' ? CompressionStream : null);
        const DS = global.DecompressionStream || (typeof DecompressionStream === 'function' ? DecompressionStream : null);
        if (CS && DS) {
          try {
            const compressed = await this._runDeflateStream(rawBytes, new CS('deflate-raw'));
            const pch2 = 'PCH2_' + this._bytesToBase64(compressed, true);
            // 导出即时解压自检，确保 100% 字节级无损可导入
            const verifyBytes = await this._runDeflateStream(
              this._base64ToBytes(pch2.slice(5), true),
              new DS('deflate-raw')
            );
            const verifyJson = new TextDecoder().decode(verifyBytes);
            if (verifyJson === json && pch2.length < pch1.length) {
              const savedPct = Math.max(0, Math.round((1 - pch2.length / pch1.length) * 100));
              return {
                code: pch2,
                isCompressed: true,
                length: pch2.length,
                pch1Length: pch1.length,
                savedPct,
              };
            }
          } catch (e) {
            console.warn('[Platform] PCH2 deflate fallback to PCH1:', e);
          }
        }
        return {
          code: pch1,
          isCompressed: false,
          length: pch1.length,
          pch1Length: pch1.length,
          savedPct: 0,
        };
      } catch (e) {
        console.warn('[Platform] exportSaveCodeMetaAsync failed:', e);
        return { code: '', isCompressed: false, length: 0, pch1Length: 0, savedPct: 0 };
      }
    },

    async exportSaveCodeAsync(data) {
      const meta = await this.exportSaveCodeMetaAsync(data);
      return meta.code;
    },

    /** 解析并校验导入的存档码（同步仅处理旧版 PCH1_） */
    importSaveCode(code) {
      try {
        const clean = String(code || '').replace(/\s+/g, '');
        if (!clean.startsWith('PCH1_')) return null;
        const bytes = this._base64ToBytes(clean.slice(5), false);
        const json = new TextDecoder().decode(bytes);
        const parsed = JSON.parse(json);
        if (!parsed || !Array.isArray(parsed.cats) || parsed.cats.length === 0) return null;
        return parsed;
      } catch (e) {
        console.warn('[Platform] importSaveCode failed:', e);
        return null;
      }
    },

    /** 解析并校验导入的存档码（自动兼容新版无损压缩 PCH2_ 与旧版 PCH1_） */
    async importSaveCodeAsync(code) {
      try {
        const clean = String(code || '').replace(/\s+/g, '');
        if (!clean) return null;
        if (clean.startsWith('PCH1_')) return this.importSaveCode(clean);
        if (!clean.startsWith('PCH2_')) return null;
        const DS = global.DecompressionStream || (typeof DecompressionStream === 'function' ? DecompressionStream : null);
        if (!DS) return null;
        const compressedBytes = this._base64ToBytes(clean.slice(5), true);
        const rawBytes = await this._runDeflateStream(compressedBytes, new DS('deflate-raw'));
        const json = new TextDecoder().decode(rawBytes);
        const parsed = JSON.parse(json);
        if (!parsed || !Array.isArray(parsed.cats) || parsed.cats.length === 0) return null;
        return parsed;
      } catch (e) {
        console.warn('[Platform] importSaveCodeAsync failed:', e);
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
