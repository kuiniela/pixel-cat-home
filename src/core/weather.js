(function (global) {
  const PixelCat = (global.PixelCat = global.PixelCat || {});

  /**
   * 真实 IP 定位天气与气温服务（完全免费免密钥，离线或超时时平滑回退默认天气）
   */
  const WeatherService = {
    data: {
      mode: 'auto',      // 'auto' | 'manual'
      city: '本地猫窝',
      outdoorTemp: 22,
      condition: 'sunny', // 'sunny' | 'cloudy' | 'rain' | 'snow' | 'storm'
      loaded: false,
    },

    _mapWmoCode(code) {
      if (code === 0 || code === 1) return 'sunny';
      if (code === 2 || code === 3 || code === 45 || code === 48) return 'cloudy';
      if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
      if (code >= 95) return 'storm';
      if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
      return 'cloudy';
    },

    _fetchJson(url, timeoutMs = 4500) {
      return new Promise((resolve, reject) => {
        if (typeof fetch !== 'function') {
          reject(new Error('no fetch'));
          return;
        }
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = setTimeout(() => {
          if (ctrl) ctrl.abort();
          reject(new Error('timeout'));
        }, timeoutMs);
        fetch(url, ctrl ? { signal: ctrl.signal } : {})
          .then((res) => {
            clearTimeout(timer);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          })
          .then(resolve)
          .catch((err) => {
            clearTimeout(timer);
            reject(err);
          });
      });
    },

    async fetchByIP(onUpdate) {
      try {
        let geo = null;
        try {
          geo = await this._fetchJson('https://get.geojs.io/v1/ip/geo.json', 4000);
        } catch (_) {
          geo = await this._fetchJson('https://ipwho.is/', 4000);
        }
        const lat = parseFloat(geo && (geo.latitude || geo.lat));
        const lon = parseFloat(geo && (geo.longitude || geo.lon));
        const city = (geo && (geo.city || geo.region)) || '本地猫窝';
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

        const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`;
        const w = await this._fetchJson(wUrl, 4500);
        if (w && w.current && typeof w.current.temperature_2m === 'number') {
          this.data.city = city;
          if (this.data.mode === 'auto') {
            this.data.outdoorTemp = Math.round(w.current.temperature_2m);
            this.data.condition = this._mapWmoCode(w.current.weather_code);
          }
          this.data.loaded = true;
          this.data.realTemp = Math.round(w.current.temperature_2m);
          this.data.realCondition = this._mapWmoCode(w.current.weather_code);
          if (typeof onUpdate === 'function') onUpdate(this.data);
        }
      } catch (_) {
        // 离线或被浏览器策略拦住时静默使用本地温和默认天气，不报错
      }
    },

    getConditionInfo(cond) {
      const map = {
        sunny:  { icon: '☀️', label: '晴朗', short: '晴' },
        hot:    { icon: '🥵', label: '酷暑', short: '酷暑' },
        cloudy: { icon: '⛅', label: '多云', short: '多云' },
        rain:   { icon: '🌧️', label: '下雨', short: '雨' },
        snow:   { icon: '❄️', label: '下雪', short: '雪' },
        storm:  { icon: '⛈️', label: '雷雨', short: '雷雨' },
      };
      return map[cond] || map.sunny;
    },

    getSeasonInfo(date = new Date()) {
      const m = date.getMonth() + 1;
      if (m >= 3 && m <= 5) return { id: 'spring', icon: '🌸', label: '春季', short: '春' };
      if (m >= 6 && m <= 8) return { id: 'summer', icon: '🌿', label: '夏季', short: '夏' };
      if (m >= 9 && m <= 11) return { id: 'autumn', icon: '🍁', label: '秋季', short: '秋' };
      return { id: 'winter', icon: '❄️', label: '冬季', short: '冬' };
    },
  };

  PixelCat.Weather = WeatherService;
})(window);
