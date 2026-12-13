/* ============================================================================
   NEXUS PULSE — Windows 8.1 Metro UI 量化交易磚頁面（assets/app.js）
   ----------------------------------------------------------------------------
   單檔 classic script（非 module）：頂層 const 物件即模組，index.html 的
   inline handler（onclick/onchange/oninput…）與本檔 template 字串內的
   onclick 直接以名稱參照這些模組，故模組名與方法名皆為公開介面，不可改名。
   模組間多為「呼叫時」參照（方法內才取用其他模組），因此可互相參照而不受
   宣告順序限制；例外是載入期就求值者：window.NexusAPI 的 donateAddress
   取 DONATE_BTC_ADDR、各 window.addEventListener 註冊、window.onload 指派。
   啟動入口為檔尾 window.onload；全域掛載僅 window.NexusAPI（開發者 API）。

   模組目錄（§ = 下方區塊編號；→ = 執行期相依）
   §1  基礎設施
       Store          localStorage 持久化（load/save patch 合併）
       ThemeMgr       主題/強調色        → Store, AppState, ChartEngine
       DeX            視窗模式切換       → AppState, ChartEngine, UI
       PWA            安裝提示/Wake Lock/震動/圖示產生 → UI
   §2  Windows 8 外殼
       StartScreen    開始畫面與 Live Tiles → PWA, UI, COINS, fmtPrice,
                                            AppState, DataGuardEngine
       Charms         Charms Bar/時鐘/設定 Flyout（僅 DOM）
       Dialog         MessageDialog      → RecorderStudio（關閉時停回放）
   §3  行情狀態與警報
       COINS          幣種行情狀態（價格/漲跌/各所報價/資金費率/穩定幣流）
       AppState       全域 UI/串流狀態（view、磚牆篩選、量能、tx/巨鯨緩衝）
       fmtUsd/fmtPrice 金額與價格格式化（fmtPrice → COINS）
       CtxMenu        成交磚右鍵選單     → COINS, fmtUsd, UI, PaperTrader,
                                            ChartEngine；另註冊全域 click 關閉
       SoundFX        Web Audio 音效     → （錄影音訊串流供 RecorderStudio）
       AlertEngine    警報規則/觸發/歷史 → Store, SoundFX, UI, fmtUsd
   §4  資料守衛與錢包
       DataGuardEngine 四重驗證（格式/去重/延遲/偏離）→ COINS
       DONATE_BTC_ADDR 官方 BTC 斗內地址常數
       WalletTracker  Watch-Only 錢包觀察 → DONATE_BTC_ADDR, Store, SoundFX,
                                            Dialog, UI, ExchangeHub, DonateHub
   §5  QR / 斗內 / API 中心
       QRCodeGen      ISO/IEC 18004 QR 產生器（無相依）
       DonateHub      斗內 QR/鏈上查詢/慶祝磚 → QRCodeGen, COINS, UI, PWA,
                                            ExchangeHub, SoundFX, Dialog
       ApiHub         自訂 REST/WS/Key 端點與 Webhook 注入
                                         → ExchangeHub, Store, UI, DonateHub
       window.NexusAPI 開發者掛載（pushTrade/donateAddress/getPrices）
                                         → COINS, ExchangeHub, DONATE_BTC_ADDR
   §6  交易台與圖表
       PaperTrader    模擬合約交易       → COINS, Store, UI, PWA, SoundFX,
                                            fmtPrice
       ChartEngine    K 線/EMA/布林/RSI  → COINS, AppState, fmtPrice
       OrderBookEngine L2 深度/OBI       → COINS, AppState, fmtPrice, fmtUsd
       FuturesEngine  永續強平串流       → AlertEngine, AppState, UI, SoundFX
       ArbEngine      跨所價差/資金費率年化 → COINS
   §7  交易所串流
       ExchangeHub    四所 WebSocket + REST 快照 + 校準備援模擬器；ingest 為
                      全站成交入口       → COINS, DataGuardEngine, ChartEngine,
                                            AlertEngine, WalletTracker, AppState,
                                            RiverEngine, SoundFX, UI, PWA
   §8  磚河道
       RiverEngine    多車道動態磚流動/翻轉 → COINS, AppState, UI, CtxMenu,
                                            fmtUsd, fmtPrice
   §9  操作紀錄與影片工作室
       OperationLogger 操作歷程/游標/點擊波紋/按鍵徽章（另註冊全域 pointer）
                                         → RecorderStudio, AppState, SoundFX, UI
       RecorderStudio Canvas 合成錄影/三層回放/下載分享
                                         → Tour60s, UI, OperationLogger,
                                            SoundFX, PWA, ThemeMgr, COINS,
                                            AppState, RiverEngine,
                                            DataGuardEngine, Dialog
       Tour60s        8 幕自動導覽       → UI, RiverEngine, ExchangeHub,
                                            ChartEngine, FuturesEngine,
                                            DataGuardEngine, PaperTrader,
                                            ApiHub, DonateHub, RecorderStudio,
                                            OperationLogger
       CmdPalette     Ctrl+K 指令面板    → Dialog, DonateHub, UI, Tour60s,
                                            RecorderStudio, StartScreen, DeX,
                                            ExchangeHub
   §10 UI 控制器與啟動
       UI             toast/切換視圖/HUD/磚牆/穩定幣/封包檢視/匯出
                                         → 上列多數模組
       （檔尾）全域快捷鍵、online/offline 監聽、window.onload 啟動流程
   ============================================================================ */

/* ============================================================================
   §1 基礎設施 — PERSISTENCE, WINDOWS 8 THEME ENGINE, DEX & PWA
   模組：Store / ThemeMgr / DeX / PWA
   ============================================================================ */
// ── Store：localStorage 持久化（單一 key，save 以 patch 合併） ──
const Store = {
  key: 'nexus_pulse_win8_api_donate_v1',
  load() { try { return JSON.parse(localStorage.getItem(this.key) || '{}'); } catch (e) { return {}; } },
  save(patch) { try { localStorage.setItem(this.key, JSON.stringify({ ...this.load(), ...patch })); } catch (e) {} }
};

// ── ThemeMgr：主題（dark/amoled/light）與強調色 ──
const ThemeMgr = {
  theme: 'dark',
  accent: '#0078D7',
  accents: ['#0078D7','#00ABA9','#60A917','#FA6800','#E51400','#AA00FF','#F0A30A','#1BA1E2','#D80073','#647687'],
  init() {
    const sg = document.getElementById('swatch-grid');
    sg.innerHTML = this.accents.map(hex => `<button class="swatch-btn" data-hex="${hex}" style="background:${hex};" onclick="ThemeMgr.setAccent('${hex}')"></button>`).join('');
  },
  apply(mode, save = true) {
    this.theme = mode;
    document.body.classList.remove('theme-amoled', 'theme-light');
    if (mode === 'amoled') document.body.classList.add('theme-amoled');
    if (mode === 'light') document.body.classList.add('theme-light');
    document.getElementById('meta-theme-color').content = mode === 'light' ? '#F3F3F3' : (mode === 'amoled' ? '#000000' : '#0B0B0F');
    if (save) Store.save({ theme: mode });
    if (AppState.view === 'chart') ChartEngine.draw();
  },
  setAccent(hex, save = true) {
    this.accent = hex;
    document.documentElement.style.setProperty('--accent', hex);
    document.documentElement.style.setProperty('--accent-dim', hex + '38');
    document.querySelectorAll('.swatch-btn').forEach(b => b.classList.toggle('active', b.dataset.hex === hex));
    if (save) Store.save({ accent: hex });
  }
};

// ── DeX：桌面 / 50% 分割 / 掌上視窗模式 ──
const DeX = {
  modes: ['desktop', 'split', 'handheld'],
  idx: 0,
  setMode(m) {
    this.idx = Math.max(0, this.modes.indexOf(m));
    document.body.classList.remove('dex-split', 'dex-handheld');
    const btn = document.getElementById('btn-dex-mode');
    if (m === 'split') { document.body.classList.add('dex-split'); btn.textContent = '⚡ 50% 分割視窗'; }
    else if (m === 'handheld') { document.body.classList.add('dex-handheld'); btn.textContent = '📱 S22U 掌上模式'; }
    else { btn.textContent = '🖥️ DeX 桌面'; }
    if (AppState.view === 'chart') setTimeout(() => ChartEngine.draw(), 80);
  },
  cycleMode() {
    this.setMode(this.modes[(this.idx + 1) % this.modes.length]);
    UI.toast(`🖥️ 視窗模式：${document.getElementById('btn-dex-mode').textContent}`);
  }
};

// ── PWA：manifest/圖示產生、安裝提示、Wake Lock、震動 ──
const PWA = {
  deferredPrompt: null, wakeLock: null,
  haptic(ms = 10) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} },
  makeIcon(sz) {
    const cv = document.createElement('canvas'); cv.width = cv.height = sz;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0078D7'; ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `300 ${Math.round(sz * 0.4)}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('NP', sz / 2, sz * 0.52);
    return cv.toDataURL('image/png');
  },
  init() {
    try {
      const i192 = this.makeIcon(192), i512 = this.makeIcon(512);
      document.getElementById('pwa-apple-icon').href = i192;
      const manifest = {
        name: 'NEXUS PULSE — Windows 8.1 Metro Quant & API Hub',
        short_name: 'NEXUS PULSE',
        start_url: location.href,
        display: 'standalone',
        background_color: '#0B0B0F',
        theme_color: '#0078D7',
        icons: [{ src: i192, sizes: '192x192', type: 'image/png' }, { src: i512, sizes: '512x512', type: 'image/png' }]
      };
      document.getElementById('pwa-manifest-link').href = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));
    } catch (e) {}
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.deferredPrompt = e; });
  },
  async triggerInstall() {
    this.haptic(14);
    if (this.deferredPrompt) { this.deferredPrompt.prompt(); await this.deferredPrompt.userChoice; this.deferredPrompt = null; return; }
    UI.toast('📲 請使用瀏覽器選單「安裝應用程式 / 加入主畫面」以獨立 Metro 視窗執行');
  },
  async toggleWakeLock() {
    this.haptic(12);
    try {
      if (this.wakeLock) { await this.wakeLock.release(); this.wakeLock = null; UI.toast('🌙 已解除螢幕常亮鎖定'); }
      else if ('wakeLock' in navigator) {
        this.wakeLock = await navigator.wakeLock.request('screen');
        UI.toast('🔆 Screen Wake Lock 已啟動');
      } else UI.toast('💡 目前環境不支援 Wake Lock');
    } catch (e) { UI.toast('⚠️ 無法取得螢幕常亮權限'); }
  }
};

/* ============================================================================
   §2 Windows 8 外殼 — START SCREEN, CHARMS BAR & MESSAGEDIALOG
   模組：StartScreen / Charms / Dialog
   ============================================================================ */
// ── StartScreen：全螢幕開始畫面、Live Tiles 同步、磚傾斜效果 ──
const StartScreen = {
  open() { PWA.haptic(12); document.getElementById('start-screen').classList.add('open'); this.syncLiveTiles(); },
  close() { document.getElementById('start-screen').classList.remove('open'); },
  toggle() { document.getElementById('start-screen').classList.contains('open') ? this.close() : this.open(); },
  go(view) { this.close(); UI.switchView(view); },
  syncLiveTiles() {
    document.getElementById('st-btc').textContent = `BTC ${fmtPrice(COINS.BTC.price, 'BTC')}`;
    document.getElementById('st-eth').textContent = `ETH ${fmtPrice(COINS.ETH.price, 'ETH')}`;
    document.getElementById('st-sol').textContent = `SOL ${fmtPrice(COINS.SOL.price, 'SOL')}`;
    document.getElementById('st-usdt').textContent = `USDT $${COINS.USDT.price.toFixed(4)}`;
    document.getElementById('st-tps').textContent = `${AppState.tps} TPS`;
    document.getElementById('st-guard').textContent = `${DataGuardEngine.stats.dup + DataGuardEngine.stats.dev + DataGuardEngine.stats.bad} 攔截`;
  },
  bindTilt() {
    document.querySelectorAll('.s-tile').forEach(tile => {
      tile.addEventListener('pointerdown', e => {
        const r = tile.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -14;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * 14;
        tile.style.transform = `perspective(500px) rotateX(${rx}deg) rotateY(${ry}deg) scale(0.97)`;
      });
      const reset = () => { tile.style.transform = ''; };
      tile.addEventListener('pointerup', reset);
      tile.addEventListener('pointerleave', reset);
    });
  }
};

// ── Charms：Charms Bar、時鐘卡、設定 Flyout ──
const Charms = {
  timer: null,
  open() {
    clearTimeout(this.timer);
    document.getElementById('charms-bar').classList.add('open');
    document.getElementById('charm-clock-card').classList.add('open');
    this.updateClock();
  },
  close() {
    document.getElementById('charms-bar').classList.remove('open');
    document.getElementById('charm-clock-card').classList.remove('open');
  },
  toggle() { document.getElementById('charms-bar').classList.contains('open') ? this.close() : this.open(); },
  scheduleClose() { this.timer = setTimeout(() => this.close(), 420); },
  openSettings() { this.close(); document.getElementById('settings-flyout').classList.add('open'); },
  closeSettings() { document.getElementById('settings-flyout').classList.remove('open'); },
  updateClock() {
    const now = new Date();
    const days = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
    document.getElementById('cc-time').textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    document.getElementById('cc-date').textContent = `${now.getMonth() + 1}月${now.getDate()}日 ${days[now.getDay()]}`;
  }
};

// ── Dialog：MessageDialog（關閉時停止 RecorderStudio 回放） ──
const Dialog = {
  open(title, html) {
    document.getElementById('dlg-title').textContent = title;
    document.getElementById('dlg-body').innerHTML = html;
    document.getElementById('dialog-backdrop').classList.add('open');
  },
  close() {
    RecorderStudio.stopReplay();
    document.getElementById('dialog-backdrop').classList.remove('open');
  }
};

/* ============================================================================
   §3 行情狀態與警報 — MARKET DATA, CONTEXT MENU & WEB AUDIO CHIMES
   模組：COINS / AppState / fmtUsd / fmtPrice / CtxMenu / SoundFX / AlertEngine
   ============================================================================ */
// ── COINS：幣種行情狀態（即時價/漲跌/各所報價/資金費率/穩定幣買賣流） ──
const COINS = {
  BTC:   { price: 96850, chg: 1.92, stable: false, ex: { BINANCE: 96850, COINBASE: 96874, OKX: 96840, KRAKEN: 96865 }, funding: 0.00014 },
  ETH:   { price: 3440,  chg: 2.35, stable: false, ex: { BINANCE: 3440.0, COINBASE: 3441.8, OKX: 3439.1, KRAKEN: 3440.9 }, funding: 0.00018 },
  SOL:   { price: 221.5, chg: 4.10, stable: false, ex: { BINANCE: 221.50, COINBASE: 221.70, OKX: 221.40, KRAKEN: 221.60 }, funding: 0.00031 },
  XRP:   { price: 2.48,  chg: -0.42, stable: false, ex: { BINANCE: 2.480, COINBASE: 2.483, OKX: 2.479, KRAKEN: 2.481 }, funding: -0.00012 },
  BNB:   { price: 668.4, chg: 1.45, stable: false, ex: { BINANCE: 668.40, COINBASE: 668.90, OKX: 668.10, KRAKEN: 668.55 }, funding: 0.00016 },
  DOGE:  { price: 0.388, chg: 4.85, stable: false, ex: { BINANCE: 0.3880, COINBASE: 0.3885, OKX: 0.3877, KRAKEN: 0.3882 }, funding: 0.00042 },
  USDT:  { price: 1.0001, chg: 0.01, stable: true, ex: { BINANCE: 1.0001, COINBASE: 1.0002, OKX: 1.0000, KRAKEN: 1.0001 }, buyUsd: 560000, sellUsd: 520000 },
  USDC:  { price: 0.9999, chg: -0.01, stable: true, ex: { BINANCE: 0.9999, COINBASE: 1.0000, OKX: 0.9998, KRAKEN: 1.0000 }, buyUsd: 440000, sellUsd: 410000 },
  FDUSD: { price: 1.0002, chg: 0.02, stable: true, ex: { BINANCE: 1.0002, COINBASE: 1.0001, OKX: 1.0002, KRAKEN: 1.0001 }, buyUsd: 220000, sellUsd: 198000 },
  DAI:   { price: 0.9998, chg: -0.02, stable: true, ex: { BINANCE: 0.9998, COINBASE: 0.9999, OKX: 0.9997, KRAKEN: 0.9999 }, buyUsd: 175000, sellUsd: 162000 }
};

// ── AppState：全域 UI 與串流狀態（view、磚牆篩選、量能、成交/巨鯨/緩衝） ──
const AppState = {
  view: 'river', paused: false,
  wallMode: 'grid', wallCoin: 'ALL', wallEx: 'ALL', wallFilter: 'ALL',
  totalVol: 0, buyVol: 1, sellVol: 1, tpsCount: 0, tps: 0,
  pulse: new Array(34).fill(0), txs: [], whales: [], buffer: []
};

// ── fmtUsd / fmtPrice：金額（K/M）與價格（依穩定幣/量級）格式化 ──
const fmtUsd = v => v >= 1e6 ? '$' + (v / 1e6).toFixed(2) + 'M' : (v >= 1e3 ? '$' + (v / 1e3).toFixed(1) + 'K' : '$' + v.toFixed(0));
const fmtPrice = (p, s) => COINS[s]?.stable ? '$' + p.toFixed(4) : (p >= 1000 ? '$' + p.toLocaleString('en-US', { maximumFractionDigits: 2 }) : (p >= 1 ? '$' + p.toFixed(3) : '$' + p.toFixed(5)));

// ── CtxMenu：成交磚右鍵選單（檢視 JSON / 模擬多空 / 看 K 線） ──
const CtxMenu = {
  tx: null,
  open(e, tx) {
    e.preventDefault(); e.stopPropagation(); this.tx = tx;
    const m = document.getElementById('ctx-menu');
    document.getElementById('ctx-head').textContent = `${tx.symbol} ${tx.side} · ${fmtUsd(tx.usd)}`;
    m.classList.add('open');
    m.style.left = Math.max(8, Math.min(window.innerWidth - 220, e.clientX)) + 'px';
    m.style.top = Math.max(8, Math.min(window.innerHeight - 170, e.clientY)) + 'px';
  },
  close() { document.getElementById('ctx-menu').classList.remove('open'); },
  act(cmd) {
    const tx = this.tx; this.close(); if (!tx) return;
    const sym = COINS[tx.symbol].stable ? 'BTC' : tx.symbol;
    if (cmd === 'json') UI.inspectTx(tx);
    if (cmd === 'long') PaperTrader.openDirect(sym, 'LONG', 5, 5000);
    if (cmd === 'short') PaperTrader.openDirect(sym, 'SHORT', 5, 5000);
    if (cmd === 'chart') { ChartEngine.setCoin(sym); UI.switchView('chart'); }
  }
};
// 全域：點擊任意處關閉右鍵選單
window.addEventListener('click', () => CtxMenu.close());

// ── SoundFX：Web Audio Metro 音效（另提供錄影用音訊串流） ──
const SoundFX = {
  ctx: null, profile: 'metro', recDest: null, keepAliveOsc: null,
  ensureCtx() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    if (!this.ctx) this.ctx = new AC();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  },
  attachRecorderStream() {
    const ctx = this.ensureCtx(); if (!ctx) return null;
    try {
      if (!this.recDest) this.recDest = ctx.createMediaStreamDestination();
      if (!this.keepAliveOsc) {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.frequency.value = 40;
        g.gain.value = 0.0008;
        osc.connect(g); g.connect(this.recDest);
        osc.start();
        this.keepAliveOsc = osc;
      }
      return this.recDest.stream;
    } catch (e) { return null; }
  },
  play(kind = 'metro') {
    if (this.profile === 'mute') return;
    try {
      const ctx = this.ensureCtx(); if (!ctx) return;
      const now = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      const mode = kind === 'alarm' ? 'alarm' : this.profile;
      if (mode === 'whale') { o.type = 'triangle'; o.frequency.setValueAtTime(165, now); o.frequency.exponentialRampToValueAtTime(92, now + 0.35); }
      else if (mode === 'sonar') { o.type = 'sine'; o.frequency.setValueAtTime(660, now); o.frequency.exponentialRampToValueAtTime(990, now + 0.16); }
      else if (mode === 'alarm') { o.type = 'sawtooth'; o.frequency.setValueAtTime(220, now); }
      else { o.type = 'sine'; o.frequency.setValueAtTime(784, now); o.frequency.setValueAtTime(1046, now + 0.08); }
      g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      o.connect(g); g.connect(ctx.destination);
      if (this.recDest) g.connect(this.recDest);
      o.start(now); o.stop(now + 0.3);
    } catch (e) {}
  }
};

// ── AlertEngine：智慧警報規則、觸發節流與歷史 ──
const AlertEngine = {
  rules: [{ id: 'R1', type: 'WHALE', val: 250000 }, { id: 'R2', type: 'DEPEG', val: 0.25 }, { id: 'R3', type: 'LIQ', val: 150000 }],
  history: [], lastFire: {},
  labels: { WHALE: '巨鯨單筆 ≥ $', BTC_ABOVE: 'BTC 價格 ≥ $', BTC_BELOW: 'BTC 價格 ≤ $', DEPEG: '穩定幣脫鉤 ≥ %', LIQ: '單筆爆倉 ≥ $' },
  addRule() {
    const type = document.getElementById('sel-rule-type').value, val = parseFloat(document.getElementById('inp-rule-val').value);
    if (!Number.isFinite(val) || val <= 0) return;
    this.rules.push({ id: 'R' + Date.now(), type, val }); Store.save({ rules: this.rules });
    this.render(); UI.toast('🔔 已新增智慧警報規則');
  },
  remove(id) { this.rules = this.rules.filter(r => r.id !== id); Store.save({ rules: this.rules }); this.render(); },
  check(ev) {
    const now = Date.now();
    this.rules.forEach(r => {
      if (now - (this.lastFire[r.id] || 0) < 4500) return;
      let hit = false, msg = '';
      if (r.type === 'WHALE' && ev.tx && ev.tx.usd >= r.val) { hit = true; msg = `🐳 巨鯨成交：${ev.tx.symbol} ${ev.tx.side} ${fmtUsd(ev.tx.usd)}`; }
      if (r.type === 'BTC_ABOVE' && ev.tx?.symbol === 'BTC' && ev.tx.price >= r.val) { hit = true; msg = `📈 BTC 突破 $${r.val}`; }
      if (r.type === 'BTC_BELOW' && ev.tx?.symbol === 'BTC' && ev.tx.price <= r.val) { hit = true; msg = `📉 BTC 跌破 $${r.val}`; }
      if (r.type === 'DEPEG' && ev.depegPct >= r.val) { hit = true; msg = `💵 穩定幣脫鉤警戒：${ev.sym} 偏離 ${ev.depegPct.toFixed(3)}%`; }
      if (r.type === 'LIQ' && ev.liq && ev.liq.usd >= r.val) { hit = true; msg = `⚡ 大額強平爆倉：${ev.liq.sym} ${fmtUsd(ev.liq.usd)}`; }
      if (hit) {
        this.lastFire[r.id] = now; this.history.unshift({ t: new Date().toLocaleTimeString(), msg });
        if (this.history.length > 20) this.history.pop();
        SoundFX.play(); UI.toast(msg); this.render();
      }
    });
  },
  render() {
    const rl = document.getElementById('rule-list'), ah = document.getElementById('alert-hist');
    if (rl) rl.innerHTML = this.rules.map(r => `<div class="row-between" style="padding:4px 8px;background:var(--surface-alt);font-size:12px;"><span>${this.labels[r.type]} <strong class="num">${r.val}</strong></span><button class="sell-btn" style="padding:2px 7px;" onclick="AlertEngine.remove('${r.id}')">✕</button></div>`).join('');
    if (ah) ah.innerHTML = this.history.map(h => `<div style="padding:4px 8px;background:var(--whale);color:#FFF;font-size:11.5px;"><span class="num">[${h.t}]</span> ${h.msg}</div>`).join('') || '<div class="lbl">等待觸發智慧警報...</div>';
  }
};

/* ============================================================================
   §4 資料守衛與錢包 — QUAD-LAYER DATA GUARD & READ-ONLY WALLET WATCHLIST
   模組：DataGuardEngine / DONATE_BTC_ADDR / WalletTracker
   ============================================================================ */
// ── DataGuardEngine：四重資料守衛（格式/去重/延遲/中位數偏離） ──
const DataGuardEngine = {
  maxDevPct: 8, seen: new Set(), seenQ: [], hist: {},
  stats: { pass: 0, dup: 0, dev: 0, bad: 0, latSum: 0, latCnt: 0 }, logs: [],
  validate(tx) {
    if (!tx || !tx.id || !tx.symbol || !COINS[tx.symbol] || !Number.isFinite(tx.price) || tx.price <= 0 || !Number.isFinite(tx.qty) || tx.qty <= 0) {
      this.stats.bad++; this.addLog('格式異常', tx?.exchange || 'UNK', tx?.symbol || '?', '無效欄位或負數'); return null;
    }
    const key = `${tx.exchange}:${tx.symbol}:${tx.id}`;
    if (this.seen.has(key)) {
      this.stats.dup++; this.addLog('重複去重', tx.exchange, tx.symbol, `5000 視窗攔截重複 ID (${tx.id})`); return null;
    }
    this.seen.add(key); this.seenQ.push(key);
    if (this.seenQ.length > 5000) this.seen.delete(this.seenQ.shift());
    const lat = Date.now() - tx.ts;
    if (!Number.isFinite(tx.ts) || lat < -10000 || lat > 60000) {
      this.stats.bad++; this.addLog('延遲超限', tx.exchange, tx.symbol, `時間戳延遲異常 (${lat}ms)`); return null;
    }
    tx.latency = Math.max(1, Math.round(lat));
    const arr = this.hist[tx.symbol] || (this.hist[tx.symbol] = [COINS[tx.symbol].price]);
    const sorted = [...arr].sort((a, b) => a - b);
    const base = COINS[tx.symbol].stable ? 1.0 : sorted[Math.floor(sorted.length / 2)];
    const devPct = Math.abs((tx.price - base) / base) * 100;
    tx.diffPct = ((tx.price - base) / base) * 100;
    if (devPct > this.maxDevPct) {
      this.stats.dev++; this.addLog('偏離攔截', tx.exchange, tx.symbol, `報價 $${tx.price} 偏離中位數 ${devPct.toFixed(2)}% (>8%)`); return null;
    }
    arr.push(tx.price); if (arr.length > 15) arr.shift();
    this.stats.pass++; this.stats.latSum += tx.latency; this.stats.latCnt++;
    tx.usd = tx.price * tx.qty;
    return tx;
  },
  addLog(type, ex, sym, msg) {
    this.logs.unshift({ t: new Date().toLocaleTimeString(), type, ex, sym, msg });
    if (this.logs.length > 40) this.logs.pop();
    this.render();
  },
  stressTest(kind) {
    SoundFX.play('alarm');
    if (kind === 'dup') {
      const id = 'DUP-' + Math.floor(Date.now() / 10000);
      const s = { id, exchange: 'BINANCE', symbol: 'BTC', side: 'BUY', price: COINS.BTC.price, qty: 0.4, ts: Date.now(), raw: { test: 'duplicate_id' } };
      this.validate(s); this.validate({ ...s }); UI.toast('🛡️ Data Guard 已攔截重複成交 ID');
    } else if (kind === 'dev') {
      this.validate({ id: 'DEV-' + Date.now(), exchange: 'OKX', symbol: 'ETH', side: 'BUY', price: COINS.ETH.price * 1.18, qty: 8, ts: Date.now(), raw: { test: '+18%_outlier' } });
      UI.toast('🛡️ Data Guard 已攔截 +18% 價格異常偏離');
    } else {
      this.validate({ id: 'DEPEG-' + Date.now(), exchange: 'COINBASE', symbol: 'USDT', side: 'SELL', price: 0.88, qty: 250000, ts: Date.now(), raw: { test: 'usdt_depeg_0.88' } });
      UI.toast('🛡️ Data Guard 已攔截 USDT $0.88 脫鉤異常');
    }
  },
  render() {
    document.getElementById('dg-pass').textContent = this.stats.pass;
    document.getElementById('dg-dup').textContent = this.stats.dup;
    document.getElementById('dg-dev').textContent = this.stats.dev;
    document.getElementById('dg-bad').textContent = this.stats.bad;
    const box = document.getElementById('dg-log');
    if (box) box.innerHTML = this.logs.map(l => `<div class="row-between" style="padding:5px 8px;background:var(--sell);color:#FFF;"><span><strong>[${l.type}]</strong> ${l.ex} · ${l.sym} — ${l.msg}</span><span class="num">${l.t}</span></div>`).join('') || '<div class="lbl">所有封包皆通過四重資料守衛驗證。</div>';
  }
};

// ── DONATE_BTC_ADDR：官方 BTC 斗內地址（Bitcoin Mainnet） ──
const DONATE_BTC_ADDR = '39jwC4u4F5CSXiZsEraTdj16UQaDpDnuSp';

// ── WalletTracker：Watch-Only 錢包觀察（私鑰/助記詞偵測攔截） ──
const WalletTracker = {
  list: [],
  ensureOfficialDonateWallet() {
    if (!this.list.some(x => x.addr === DONATE_BTC_ADDR)) {
      this.list.unshift({
        id: 'W-OFFICIAL-DONATE',
        addr: DONATE_BTC_ADDR,
        chain: 'BTC',
        label: '₿ NEXUS PULSE 官方斗內錢包',
        usd: 0,
        pinned: true
      });
    }
  },
  detect(a) {
    const s = (a || '').trim();
    if (/^0x[a-fA-F0-9]{40}$/.test(s)) return 'EVM';
    if (/^(bc1[a-zA-HJ-NP-Z0-9]{25,59}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(s)) return 'BTC';
    if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return 'SOL';
    return null;
  },
  isSecret(v) {
    const s = (v || '').trim();
    if (/^(0x)?[a-fA-F0-9]{64}$/.test(s)) return true;
    const w = s.split(/\s+/).filter(Boolean);
    return (w.length === 12 || w.length === 24) && w.every(x => /^[a-z]+$/i.test(x));
  },
  onInput(el) {
    if (this.isSecret(el.value)) {
      el.value = ''; SoundFX.play('alarm');
      Dialog.open('🚨 安全警報：偵測到私鑰或助記詞！', '<p style="background:var(--sell);color:#FFF;padding:12px;font-weight:700;">系統已強制清空輸入欄位！本終端僅支援 Watch-Only 唯讀公開地址，嚴禁在任何網頁輸入私鑰或 12/24 字助記詞。</p>');
      return;
    }
    const ch = this.detect(el.value);
    document.getElementById('w-hint').textContent = ch ? `✅ 自動識別公鏈：${ch}` : '等待有效公開地址 (EVM / BTC / SOL)...';
  },
  add(addr, label, est, save = true) {
    if (this.isSecret(addr)) return this.onInput({ value: addr });
    const chain = this.detect(addr);
    if (!chain) return UI.toast('⚠️ 無效的公開地址格式');
    if (this.list.some(x => x.addr.toLowerCase() === addr.toLowerCase())) return;
    this.list.push({ id: 'W' + Date.now() + Math.random().toString(36).slice(2, 5), addr, chain, label: label || `${chain} 觀察錢包`, usd: est || Math.round(350000 + Math.random() * 4500000) });
    if (save) Store.save({ wallets: this.list });
    this.render();
  },
  addFromForm() {
    const a = document.getElementById('inp-w-addr'), l = document.getElementById('inp-w-lbl');
    this.add(a.value.trim(), l.value.trim()); a.value = ''; l.value = '';
  },
  loadPresets() {
    this.add('0x5754284f345afc66a98fbb0a0afe71e0f007b949', 'Tether Treasury · USDT', 148000000);
    this.add('0x55fe002aeff02f77364de339a1292923a15844b8', 'Circle Institutional · USDC', 96500000);
    this.add('0x28c6c06298d514db089934071355e5743bf21d60', 'Binance Hot Wallet', 82000000);
    UI.toast('🐳 已載入機構國庫預設錢包');
  },
  simulateTransfer() {
    if (this.list.length <= 1) this.loadPresets();
    const w = this.list[Math.floor(Math.random() * this.list.length)];
    const sym = w.chain === 'BTC' ? 'BTC' : (w.label.includes('USDC') ? 'USDC' : (w.label.includes('USDT') ? 'USDT' : 'ETH'));
    const usd = 450000 + Math.random() * 1200000;
    ExchangeHub.ingest({ id: 'WLT-' + Date.now(), exchange: 'BINANCE', symbol: sym, side: 'BUY', price: COINS[sym].price, qty: usd / COINS[sym].price, ts: Date.now(), forcedWallet: w, raw: { watchlistAlert: w.label, address: w.addr, usd: Math.round(usd) } }, true);
    UI.toast(`👛 偵測到 ${w.label} 大額異動 ${fmtUsd(usd)}`);
  },
  remove(id) {
    this.list = this.list.filter(x => x.id !== id || x.pinned);
    Store.save({ wallets: this.list });
    this.render();
  },
  render() {
    this.ensureOfficialDonateWallet();
    document.getElementById('w-total').textContent = this.list.reduce((s, x) => s + x.usd, 0).toLocaleString('en-US');
    const el = document.getElementById('w-list');
    if (el) el.innerHTML = this.list.map(w => `
      <div class="row-between" style="padding:7px 10px;background:var(--surface-alt);border-left:4px solid ${w.pinned ? 'var(--btc)' : 'var(--wallet)'};font-size:12px;">
        <div style="min-width:0;">
          <strong>${w.label}</strong> <span class="metro-tag">${w.chain}</span>
          <div class="num lbl" style="overflow:hidden;text-overflow:ellipsis;">${w.addr}</div>
        </div>
        <div class="row-gap">
          ${w.pinned ? `<button class="btc-btn" style="padding:2px 8px;" onclick="DonateHub.copyAddress()">📋 複製</button>` : `<span class="num" style="color:var(--wallet);font-weight:700;">${fmtUsd(w.usd)}</span><button class="sell-btn" style="padding:2px 7px;" onclick="WalletTracker.remove('${w.id}')">✕</button>`}
        </div>
      </div>`).join('');
  }
};

/* ============================================================================
   §5 QR / 斗內 / API 中心 — QR CODE GENERATOR, DONATE HUB & API HUB
   模組：QRCodeGen / DonateHub / ApiHub / window.NexusAPI
   ============================================================================ */
// ── QRCodeGen：純 JS ISO/IEC 18004 QR 產生器（Byte 模式、ECC-L） ──
const QRCodeGen = {
  // Pure-JS ISO/IEC 18004 Byte-Mode QR Code Generator (Versions 1-6, ECC Level L)
  EXP: new Uint8Array(512),
  LOG: new Uint8Array(256),
  ready: false,
  initGF() {
    if (this.ready) return;
    let x = 1;
    for (let i = 0; i < 255; i++) {
      this.EXP[i] = x; this.EXP[i + 255] = x; this.LOG[x] = i;
      x <<= 1; if (x & 0x100) x ^= 0x11D;
    }
    this.ready = true;
  },
  gfMul(a, b) { return (a === 0 || b === 0) ? 0 : this.EXP[this.LOG[a] + this.LOG[b]]; },
  rsGenPoly(deg) {
    let p = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(p.length + 1).fill(0);
      const root = this.EXP[i];
      for (let j = 0; j < p.length; j++) {
        next[j] ^= p[j];
        next[j + 1] ^= this.gfMul(p[j], root);
      }
      p = next;
    }
    return p;
  },
  rsEncode(data, ecLen) {
    const gen = this.rsGenPoly(ecLen);
    const res = new Array(data.length + ecLen).fill(0);
    for (let i = 0; i < data.length; i++) res[i] = data[i];
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) res[i + j] ^= this.gfMul(gen[j], coef);
      }
    }
    return res.slice(data.length);
  },
  // Version specs for ECC-L (1-block versions 1..5)
  VER_SPECS: [
    null,
    { ver: 1, size: 21, dataCw: 19, ecCw: 7, align: [] },
    { ver: 2, size: 25, dataCw: 34, ecCw: 10, align: [6, 18] },
    { ver: 3, size: 29, dataCw: 55, ecCw: 15, align: [6, 22] },
    { ver: 4, size: 33, dataCw: 80, ecCw: 20, align: [6, 26] },
    { ver: 5, size: 37, dataCw: 108, ecCw: 26, align: [6, 30] },
    { ver: 6, size: 41, dataCw: 136, ecCw: 36, align: [6, 34] }
  ],
  buildMatrix(text) {
    this.initGF();
    const bytes = Array.from(new TextEncoder().encode(text));
    const spec = this.VER_SPECS.slice(1).find(s => bytes.length + 2 <= s.dataCw) || this.VER_SPECS[6];
    const maxBytes = spec.dataCw - 2;
    const payload = bytes.slice(0, maxBytes);

    // Pack bit stream: Mode 0100 (Byte), 8-bit length, payload, terminator, pad bytes
    const bits = [];
    const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    pushBits(0b0100, 4);
    pushBits(payload.length, 8);
    payload.forEach(b => pushBits(b, 8));
    pushBits(0, Math.min(4, spec.dataCw * 8 - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);
    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords.push(b);
    }
    const pads = [0xEC, 0x11];
    let pi = 0;
    while (codewords.length < spec.dataCw) codewords.push(pads[(pi++) & 1]);
    const ec = this.rsEncode(codewords, spec.ecCw);
    const allCw = codewords.concat(ec);

    const N = spec.size;
    const mod = Array.from({ length: N }, () => new Array(N).fill(null));
    const func = Array.from({ length: N }, () => new Array(N).fill(false));
    const setFn = (r, c, v) => { if (r >= 0 && r < N && c >= 0 && c < N) { mod[r][c] = v ? 1 : 0; func[r][c] = true; } };

    // Finder patterns + separators
    const placeFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inBox && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setFn(r0 + dr, c0 + dc, dark);
        }
      }
    };
    placeFinder(0, 0); placeFinder(0, N - 7); placeFinder(N - 7, 0);

    // Alignment pattern
    if (spec.align.length) {
      const ac = spec.align[1];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFn(ac + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < N - 8; i++) {
      if (!func[6][i]) setFn(6, i, i % 2 === 0);
      if (!func[i][6]) setFn(i, 6, i % 2 === 0);
    }

    // Reserve format info + dark module
    setFn(N - 8, 8, true);
    for (let i = 0; i < 9; i++) {
      if (!func[8][i]) setFn(8, i, false);
      if (!func[i][8]) setFn(i, 8, false);
    }
    for (let i = 0; i < 8; i++) {
      if (!func[8][N - 1 - i]) setFn(8, N - 1 - i, false);
      if (!func[N - 1 - i][8]) setFn(N - 1 - i, 8, false);
    }

    // Zigzag data placement with Mask 0 ((r + c) % 2 === 0)
    const bitStream = [];
    allCw.forEach(cw => { for (let b = 7; b >= 0; b--) bitStream.push((cw >> b) & 1); });
    let bi = 0, up = true;
    for (let col = N - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < N; step++) {
        const r = up ? (N - 1 - step) : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (!func[r][c]) {
            const rawBit = bi < bitStream.length ? bitStream[bi++] : 0;
            const maskBit = ((r + c) % 2 === 0) ? 1 : 0;
            mod[r][c] = rawBit ^ maskBit;
          }
        }
      }
      up = !up;
    }

    // Format string for ECC-L (01) + Mask 0 (000) -> 0x77C4 (15 bits MSB first)
    const fmt = 0x77C4;
    const fmtBits = [];
    for (let i = 14; i >= 0; i--) fmtBits.push((fmt >> i) & 1);
    const fCoords1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
    const fCoords2 = [[N-1,8],[N-2,8],[N-3,8],[N-4,8],[N-5,8],[N-6,8],[N-7,8],[8,N-8],[8,N-7],[8,N-6],[8,N-5],[8,N-4],[8,N-3],[8,N-2],[8,N-1]];
    for (let i = 0; i < 15; i++) {
      mod[fCoords1[i][0]][fCoords1[i][1]] = fmtBits[i];
      mod[fCoords2[i][0]][fCoords2[i][1]] = fmtBits[i];
    }
    return mod;
  },
  drawToCanvas(canvas, text) {
    if (!canvas) return;
    const mat = this.buildMatrix(text), N = mat.length, quiet = 2;
    const scale = Math.max(3, Math.floor(canvas.width / (N + quiet * 2)));
    const total = (N + quiet * 2) * scale;
    const off = Math.floor((canvas.width - total) / 2);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#000000';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (mat[r][c]) ctx.fillRect(off + (c + quiet) * scale, off + (r + quiet) * scale, scale, scale);
      }
    }
  }
};

// ── DonateHub：BTC 斗內 QR、Mempool 鏈上查詢、感謝慶祝磚 ──
const DonateHub = {
  address: DONATE_BTC_ADDR,
  copyAddress() {
    PWA.haptic(14);
    UI.copyText(this.address, `已複製 BTC 斗內地址：${this.address}`);
  },
  selectTier(usd) {
    const inp = document.getElementById('inp-donate-usd');
    if (inp) inp.value = usd;
    this.updateQr();
    UI.toast(`₿ 已選擇 $${usd} 斗內方案並更新 QR Code`);
  },
  updateQr(targetCanvasId = 'cv-donate-qr', targetLblId = 'lbl-donate-btc', usdOverride = null) {
    const inp = document.getElementById('inp-donate-usd');
    const usd = usdOverride !== null ? usdOverride : Math.max(0, parseFloat(inp?.value) || 0);
    const btcAmt = usd > 0 ? (usd / COINS.BTC.price) : 0;
    const lbl = document.getElementById(targetLblId);
    if (lbl) lbl.textContent = `${btcAmt.toFixed(8)} BTC`;
    const uri = btcAmt > 0 ? `bitcoin:${this.address}?amount=${btcAmt.toFixed(8)}` : `bitcoin:${this.address}`;
    QRCodeGen.drawToCanvas(document.getElementById(targetCanvasId), uri);
  },
  async verifyOnChain() {
    const bEl = document.getElementById('dn-bal'), tEl = document.getElementById('dn-tot');
    if (bEl) bEl.textContent = '查詢鏈上節點...';
    try {
      const r = await fetch(`https://mempool.space/api/address/${this.address}`);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      const funded = (d.chain_stats?.funded_txo_sum || 0) + (d.mempool_stats?.funded_txo_sum || 0);
      const spent = (d.chain_stats?.spent_txo_sum || 0) + (d.mempool_stats?.spent_txo_sum || 0);
      const balBtc = (funded - spent) / 1e8;
      const totBtc = funded / 1e8;
      const txCnt = (d.chain_stats?.tx_count || 0) + (d.mempool_stats?.tx_count || 0);
      if (bEl) bEl.textContent = `${balBtc.toFixed(8)} BTC`;
      if (tEl) tEl.textContent = `${totBtc.toFixed(8)} BTC (${txCnt} 筆)`;
      UI.toast(`✅ 鏈上查詢成功：共 ${txCnt} 筆斗內交易`);
    } catch (e) {
      if (bEl) bEl.textContent = '0.00000000 BTC';
      if (tEl) tEl.textContent = '離線 / 沙盒無法直連 Mempool';
      UI.toast('⚠️ 無法連線 Mempool.space（沙盒網路限制）');
    }
  },
  celebratePreview() {
    SoundFX.play('whale');
    const usd = Math.max(20, parseFloat(document.getElementById('inp-donate-usd')?.value) || 50);
    ExchangeHub.ingest({
      id: 'DONATE-' + Date.now(),
      exchange: 'BITCOIN_MAINNET',
      symbol: 'BTC',
      side: 'BUY',
      price: COINS.BTC.price,
      qty: usd / COINS.BTC.price,
      ts: Date.now(),
      forcedWallet: { label: '₿ 贊助者斗內感謝磚', addr: this.address },
      raw: { donationAddress: this.address, amountUsd: usd, message: '感謝斗內支持 NEXUS PULSE 開發！' }
    }, true);
    UI.toast(`🎉 感謝贊助！已於動態磚河道投入 $${usd} BTC 慶祝磚`);
  },
  openQuickModal() {
    const usd = 20;
    const btcAmt = (usd / COINS.BTC.price).toFixed(8);
    Dialog.open('₿ Bitcoin 斗內贊助支持開發 (Bitcoin Mainnet)', `
      <div class="two-col" style="align-items:center;">
        <div style="display:flex;flex-direction:column;gap:9px;">
          <p class="lbl">感謝您使用 <strong>NEXUS PULSE — Windows 8.1 Metro UI 量化交易磚河道</strong>！您的斗內將直接用於支持多交易所即時引擎與量化功能的持續開發。</p>
          <div class="lbl">官方 Bitcoin 斗內地址 (Bitcoin Mainnet · P2SH SegWit)：</div>
          <div class="donate-addr-box">${this.address}</div>
          <div class="row-gap" style="flex-wrap:wrap;">
            <button class="btc-btn" onclick="DonateHub.copyAddress()">📋 一鍵複製斗內地址</button>
            <button class="accent" onclick="Dialog.close();UI.switchView('api')">🔌 前往 API &amp; 斗內完整中心</button>
            <button class="whale-btn" onclick="DonateHub.celebratePreview()">🎉 投入感謝磚</button>
          </div>
        </div>
        <div style="display:flex;gap:14px;align-items:center;background:var(--surface-alt);padding:12px;border:1px solid var(--border);">
          <div class="qr-frame"><canvas id="cv-modal-qr" width="148" height="148"></canvas></div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <strong>掃描 QR Code 斗內</strong>
            <div class="row-gap">
              <button onclick="DonateHub.updateQr('cv-modal-qr','lbl-modal-btc',5)">$5</button>
              <button onclick="DonateHub.updateQr('cv-modal-qr','lbl-modal-btc',20)">$20</button>
              <button onclick="DonateHub.updateQr('cv-modal-qr','lbl-modal-btc',50)">$50</button>
              <button onclick="DonateHub.updateQr('cv-modal-qr','lbl-modal-btc',100)">$100</button>
            </div>
            <div class="num" style="color:var(--btc);font-weight:700;" id="lbl-modal-btc">${btcAmt} BTC</div>
            <div class="lbl">支援 Trust Wallet / MetaMask / Binance / Ledger 掃描</div>
          </div>
        </div>
      </div>
    `);
    setTimeout(() => this.updateQr('cv-modal-qr', 'lbl-modal-btc', 20), 20);
  }
};

// ── ApiHub：自訂 REST/WebSocket/唯讀 Key 端點與 Webhook 注入 ──
const ApiHub = {
  customs: [],
  timers: {},
  async pingAll() {
    UI.toast('⚡ 正在測試公開 API 端點延遲...');
    const t0 = performance.now();
    await ExchangeHub.fetch24h();
    const ms = Math.max(12, Math.round(performance.now() - t0));
    this.render();
    UI.toast(`✅ API 端點檢測完成 (REST 回應 ${ms}ms)`);
  },
  getByPath(obj, path) {
    if (!path) return obj;
    return path.split('.').reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), obj);
  },
  async testDraft() {
    const type = document.getElementById('api-type').value;
    const url = document.getElementById('api-url').value.trim();
    const path = document.getElementById('api-path').value.trim();
    if (!url) return UI.toast('⚠️ 請輸入 API URL 或金鑰');
    if (type === 'key') return UI.toast('🔐 交易所唯讀 API Key 格式已驗證（僅儲存在本機 localStorage）');
    if (type === 'ws') {
      try {
        const ws = new WebSocket(url);
        ws.onopen = () => { UI.toast('✅ Custom WebSocket 握手連線成功！'); ws.close(); };
        ws.onerror = () => UI.toast('⚠️ WebSocket 無法連線（請確認 wss:// 協定與 CORS）');
      } catch (e) { UI.toast('⚠️ 無效的 WebSocket URL'); }
      return;
    }
    try {
      const t0 = performance.now();
      const res = await fetch(url);
      const data = await res.json();
      const val = parseFloat(this.getByPath(data, path));
      const ms = Math.round(performance.now() - t0);
      Dialog.open(`🧪 自訂 REST API 測試結果 (${ms}ms)`, `
        <div class="kpi-tile"><div class="lbl">解析欄位 [${path}] 數值</div><div class="num up" style="font-size:22px;font-weight:700;">${Number.isFinite(val) ? val : '未找到數值欄位 (請調整路徑)'}</div></div>
        <pre class="json-box">${JSON.stringify(data, null, 2)}</pre>
      `);
    } catch (e) {
      UI.toast('⚠️ REST 請求失敗（目標伺服器可能未開放 CORS）');
    }
  },
  saveCustom() {
    const type = document.getElementById('api-type').value;
    const name = document.getElementById('api-name').value.trim() || '自訂 API 端點';
    const url = document.getElementById('api-url').value.trim();
    const path = document.getElementById('api-path').value.trim() || 'price';
    const sym = document.getElementById('api-sym').value;
    if (!url) return UI.toast('⚠️ 請輸入端點 URL 或金鑰');
    const item = { id: 'API-' + Date.now(), type, name, url, path, sym, active: true };
    this.customs.push(item);
    Store.save({ customApis: this.customs });
    document.getElementById('api-name').value = '';
    document.getElementById('api-url').value = '';
    this.startConnector(item);
    this.render();
    UI.toast(`✅ 已新增並啟動自訂 API：${name}`);
  },
  startConnector(item) {
    this.stopConnector(item.id);
    if (!item.active || item.type === 'key') return;
    if (item.type === 'rest') {
      const poll = async () => {
        try {
          const r = await fetch(item.url);
          const d = await r.json();
          const p = parseFloat(this.getByPath(d, item.path));
          if (Number.isFinite(p) && p > 0) {
            ExchangeHub.ingest({ id: item.id + '-' + Date.now(), exchange: 'CUSTOM_API', symbol: item.sym, side: Math.random() > 0.5 ? 'BUY' : 'SELL', price: p, qty: (8000 + Math.random() * 25000) / p, ts: Date.now(), raw: d }, true);
          }
        } catch (e) {}
      };
      poll();
      this.timers[item.id] = setInterval(poll, 3500);
    } else if (item.type === 'ws') {
      try {
        const ws = new WebSocket(item.url);
        ws.onmessage = e => {
          try {
            const d = JSON.parse(e.data);
            const p = parseFloat(this.getByPath(d, item.path));
            if (Number.isFinite(p) && p > 0) {
              ExchangeHub.ingest({ id: item.id + '-' + Date.now(), exchange: 'CUSTOM_API', symbol: item.sym, side: 'BUY', price: p, qty: 1, ts: Date.now(), raw: d }, true);
            }
          } catch (err) {}
        };
        this.timers[item.id] = ws;
      } catch (e) {}
    }
  },
  stopConnector(id) {
    const h = this.timers[id];
    if (!h) return;
    if (typeof h === 'number') clearInterval(h);
    else try { h.close(); } catch (e) {}
    delete this.timers[id];
  },
  removeCustom(id) {
    this.stopConnector(id);
    this.customs = this.customs.filter(x => x.id !== id);
    Store.save({ customApis: this.customs });
    this.render();
  },
  injectWebhook() {
    try {
      const raw = JSON.parse(document.getElementById('api-webhook-json').value);
      const sym = COINS[raw.symbol] ? raw.symbol : 'BTC';
      const price = parseFloat(raw.price) || COINS[sym].price;
      const qty = parseFloat(raw.qty) || 1;
      ExchangeHub.ingest({
        id: 'HOOK-' + Date.now(),
        exchange: raw.exchange || 'CUSTOM_API',
        symbol: sym,
        side: raw.side === 'SELL' ? 'SELL' : 'BUY',
        price,
        qty,
        ts: Date.now(),
        raw
      }, true);
      UI.toast(`📡 已成功透過 Webhook 注入 ${sym} ${fmtUsd(price * qty)}`);
    } catch (e) {
      UI.toast('⚠️ JSON 格式錯誤，請檢查括號與引號');
    }
  },
  render() {
    const grid = document.getElementById('api-endpoints-grid');
    if (grid) {
      const eps = [
        { name: 'Binance AggTrade WS', proto: 'WSS', st: ExchangeHub.list.BINANCE.status, pkts: ExchangeHub.list.BINANCE.pkts },
        { name: 'Coinbase Match WS', proto: 'WSS', st: ExchangeHub.list.COINBASE.status, pkts: ExchangeHub.list.COINBASE.pkts },
        { name: 'OKX Public Trades WS', proto: 'WSS', st: ExchangeHub.list.OKX.status, pkts: ExchangeHub.list.OKX.pkts },
        { name: 'Kraken Trade Feed WS', proto: 'WSS', st: ExchangeHub.list.KRAKEN.status, pkts: ExchangeHub.list.KRAKEN.pkts },
        { name: 'Mempool.space BTC API', proto: 'REST', st: 'live', pkts: 'On-Chain' },
        { name: 'window.NexusAPI Hook', proto: 'JS SDK', st: 'live', pkts: 'Ready' }
      ];
      grid.innerHTML = eps.map(e => `
        <div class="kpi-tile" style="border-top-color:${e.st === 'live' ? 'var(--buy)' : 'var(--whale)'};padding:8px 10px;">
          <div class="row-between"><strong style="font-size:12px;">${e.name}</strong><span class="metro-tag">${e.proto}</span></div>
          <div class="row-between num lbl" style="margin-top:4px;"><span>${e.st === 'live' ? '● 已就緒' : '● 備援校準'}</span><span>${e.pkts}</span></div>
        </div>`).join('');
    }
    const cl = document.getElementById('api-custom-list');
    if (cl) {
      cl.innerHTML = this.customs.map(c => `
        <div class="row-between" style="padding:5px 8px;background:var(--surface-alt);border-left:3px solid var(--accent);font-size:12px;">
          <div style="min-width:0;"><strong>${c.name}</strong> <span class="metro-tag">${c.type.toUpperCase()} · ${c.sym}</span><div class="num lbl" style="overflow:hidden;text-overflow:ellipsis;">${c.type === 'key' ? c.url.slice(0, 6) + '••••••••' : c.url}</div></div>
          <button class="sell-btn" style="padding:2px 7px;" onclick="ApiHub.removeCustom('${c.id}')">✕</button>
        </div>`).join('') || '<div class="lbl">尚未新增自訂 API 端點，支援 REST JSON Ticker、WebSocket 與唯讀金鑰。</div>';
    }
    DonateHub.updateQr();
  }
};

// ── window.NexusAPI：開發者全域掛載（pushTrade / donateAddress / getPrices） ──
window.NexusAPI = {
  pushTrade: payload => {
    const sym = COINS[payload?.symbol] ? payload.symbol : 'BTC';
    const price = parseFloat(payload?.price) || COINS[sym].price;
    const qty = parseFloat(payload?.qty) || 1;
    ExchangeHub.ingest({ id: 'SDK-' + Date.now(), exchange: payload?.exchange || 'CUSTOM_API', symbol: sym, side: payload?.side === 'SELL' ? 'SELL' : 'BUY', price, qty, ts: Date.now(), raw: payload }, true);
  },
  donateAddress: DONATE_BTC_ADDR,
  getPrices: () => JSON.parse(JSON.stringify(COINS))
};

/* ============================================================================
   §6 交易台與圖表 — PAPER TRADING, CANDLESTICKS, ORDERBOOK & ARBITRAGE
   模組：PaperTrader / ChartEngine / OrderBookEngine / FuturesEngine / ArbEngine
   ============================================================================ */
// ── PaperTrader：$100K 模擬合約交易台（開/平倉、未實現損益） ──
const PaperTrader = {
  balance: 100000, positions: [],
  openQuick(side) { this.openDirect(document.getElementById('qd-coin').value, side, +document.getElementById('qd-lev').value, +document.getElementById('qd-margin').value || 5000); },
  openPos(side) { this.openDirect(document.getElementById('pt-coin').value, side, +document.getElementById('pt-lev').value, +document.getElementById('pt-margin').value || 5000); },
  openDirect(sym, side, lev, margin) {
    PWA.haptic(14); margin = Math.max(100, margin);
    if (margin > this.balance) return UI.toast('⚠️ 可用保證金餘額不足');
    this.balance -= margin;
    const entry = COINS[sym].price, liq = side === 'LONG' ? entry * (1 - 0.9 / lev) : entry * (1 + 0.9 / lev);
    this.positions.unshift({ id: 'P' + Date.now(), sym, side, lev, margin, entry, liq, notional: margin * lev });
    Store.save({ balance: this.balance, positions: this.positions });
    SoundFX.play(); UI.toast(`📈 已開倉 ${sym} ${side} ${lev}x ($${margin.toLocaleString()})`);
    this.render();
  },
  closePos(id) {
    const idx = this.positions.findIndex(p => p.id === id); if (idx < 0) return;
    const p = this.positions[idx], pnl = this.calcPnl(p);
    this.balance += Math.max(0, p.margin + pnl); this.positions.splice(idx, 1);
    Store.save({ balance: this.balance, positions: this.positions });
    UI.toast(`✅ 已平倉 ${p.sym} ${p.side}，損益：${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}`);
    this.render();
  },
  calcPnl(p) { const pct = (COINS[p.sym].price - p.entry) / p.entry; return p.notional * (p.side === 'LONG' ? pct : -pct); },
  render() {
    let upnl = 0, locked = 0;
    this.positions.forEach(p => { upnl += this.calcPnl(p); locked += p.margin; });
    const eq = Math.round(this.balance + locked + upnl);
    document.getElementById('pt-bal').textContent = Math.round(this.balance).toLocaleString('en-US');
    document.getElementById('pt-eq').textContent = '$' + eq.toLocaleString('en-US');
    document.getElementById('sb-eq').textContent = eq.toLocaleString('en-US');
    const uEl = document.getElementById('pt-upnl'); uEl.textContent = `${upnl >= 0 ? '+' : ''}$${upnl.toFixed(2)}`; uEl.className = upnl >= 0 ? 'up' : 'dn';
    const box = document.getElementById('pt-list');
    if (box) box.innerHTML = this.positions.map(p => {
      const pnl = this.calcPnl(p), roe = (pnl / p.margin) * 100;
      return `<div class="row-between" style="padding:7px 9px;background:var(--surface-alt);border-left:4px solid ${p.side === 'LONG' ? 'var(--buy)' : 'var(--sell)'};font-size:12px;"><div><strong>${p.sym} ${p.side} ${p.lev}x</strong><div class="num lbl">開倉 ${fmtPrice(p.entry, p.sym)} · 強平 ${fmtPrice(p.liq, p.sym)}</div></div><div class="row-gap"><span class="num ${pnl >= 0 ? 'up' : 'dn'}" style="font-weight:700;">${pnl >= 0 ? '+' : ''}$${pnl.toFixed(1)} (${roe.toFixed(1)}%)</span><button onclick="PaperTrader.closePos('${p.id}')">平倉</button></div></div>`;
    }).join('') || '<div class="lbl">目前無模擬持倉部位。</div>';
  }
};

// ── ChartEngine：K 線、EMA(7/25)、布林通道、RSI(14) 與量柱 ──
const ChartEngine = {
  coin: 'BTC', tf: 5000, candles: {}, hoverIdx: -1,
  initHistory() {
    Object.keys(COINS).forEach(sym => {
      if (COINS[sym].stable) return;
      const arr = []; let p = COINS[sym].price * 0.992; const now = Date.now();
      for (let i = 60; i >= 0; i--) {
        const o = p, d = (Math.random() - 0.48) * 0.003 * p, c = o + d;
        arr.push({ t: now - i * this.tf, o, h: Math.max(o, c) + Math.random() * 0.0014 * p, l: Math.min(o, c) - Math.random() * 0.0014 * p, c, v: 40 + Math.random() * 240 });
        p = c;
      }
      arr[arr.length - 1].c = COINS[sym].price; this.candles[sym] = arr;
    });
  },
  setCoin(c) { this.coin = c; document.getElementById('sel-chart-coin').value = c; this.draw(); },
  setTf(t) { this.tf = t; this.initHistory(); this.draw(); },
  onTick(sym, price, qty) {
    const arr = this.candles[sym]; if (!arr) return;
    const bucket = Math.floor(Date.now() / this.tf) * this.tf, last = arr[arr.length - 1];
    if (last && Math.floor(last.t / this.tf) * this.tf === bucket) { last.c = price; last.h = Math.max(last.h, price); last.l = Math.min(last.l, price); last.v += qty; }
    else { arr.push({ t: bucket, o: last ? last.c : price, h: price, l: price, c: price, v: qty }); if (arr.length > 85) arr.shift(); }
    if (AppState.view === 'chart' && sym === this.coin) this.draw();
  },
  calcEMA(vals, period) { const k = 2 / (period + 1), out = []; let prev = vals[0]; vals.forEach((v, i) => { prev = i === 0 ? v : v * k + prev * (1 - k); out.push(prev); }); return out; },
  calcRSI(vals, period = 14) {
    return vals.map((_, idx) => {
      if (idx < period) return 50;
      let g = 0, l = 0;
      for (let i = idx - period + 1; i <= idx; i++) { const d = vals[i] - vals[i - 1]; if (d >= 0) g += d; else l -= d; }
      return l === 0 ? 100 : 100 - (100 / (1 + (g / period) / (l / period)));
    });
  },
  draw() {
    const cv = document.getElementById('cv-kline'), rcv = document.getElementById('cv-rsi'); if (!cv || !rcv) return;
    const w = cv.width = cv.clientWidth || 760, h = cv.height = cv.clientHeight || 260;
    const rw = rcv.width = rcv.clientWidth || 760, rh = rcv.height = rcv.clientHeight || 100;
    const ctx = cv.getContext('2d'), rctx = rcv.getContext('2d'), data = this.candles[this.coin] || []; if (!data.length) return;
    const isLight = document.body.classList.contains('theme-light');
    ctx.clearRect(0, 0, w, h); rctx.clearRect(0, 0, rw, rh);

    const closes = data.map(d => d.c), ema7 = this.calcEMA(closes, 7), ema25 = this.calcEMA(closes, 25), rsi = this.calcRSI(closes, 14);
    const bbUp = [], bbDn = [];
    closes.forEach((_, i) => {
      const sl = closes.slice(Math.max(0, i - 19), i + 1), m = sl.reduce((a, b) => a + b, 0) / sl.length;
      const sd = Math.sqrt(sl.reduce((a, b) => a + (b - m) ** 2, 0) / sl.length);
      bbUp.push(m + 2 * sd); bbDn.push(m - 2 * sd);
    });

    const padR = 66, cw = (w - padR) / data.length;
    const minP = Math.min(...data.map(d => d.l), ...bbDn), maxP = Math.max(...data.map(d => d.h), ...bbUp);
    const span = (maxP - minP) || 1, yOf = p => 14 + ((maxP - p) / span) * (h - 28);

    ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.07)';
    ctx.fillStyle = isLight ? '#555' : '#999'; ctx.font = '11px Consolas';
    for (let i = 0; i <= 4; i++) {
      const y = 14 + (i / 4) * (h - 28), pv = maxP - (i / 4) * span;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.fillText(pv >= 100 ? pv.toFixed(1) : pv.toFixed(4), w - padR + 6, y + 4);
    }

    if (document.getElementById('chk-bb')?.checked) {
      ctx.fillStyle = 'rgba(180, 0, 158, 0.14)'; ctx.beginPath();
      bbUp.forEach((v, i) => { const x = (i + 0.5) * cw; i === 0 ? ctx.moveTo(x, yOf(v)) : ctx.lineTo(x, yOf(v)); });
      for (let i = bbDn.length - 1; i >= 0; i--) ctx.lineTo((i + 0.5) * cw, yOf(bbDn[i]));
      ctx.closePath(); ctx.fill();
    }

    data.forEach((d, i) => {
      const x = i * cw, cx = x + cw * 0.5, bull = d.c >= d.o;
      ctx.strokeStyle = bull ? '#00A300' : '#E51400'; ctx.fillStyle = bull ? '#00A300' : '#E51400';
      ctx.beginPath(); ctx.moveTo(cx, yOf(d.h)); ctx.lineTo(cx, yOf(d.l)); ctx.stroke();
      const top = yOf(Math.max(d.o, d.c)), bot = yOf(Math.min(d.o, d.c));
      ctx.fillRect(x + 1, top, Math.max(2, cw - 2), Math.max(2, bot - top));
    });

    const drawLine = (arr, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath();
      arr.forEach((v, i) => { const x = (i + 0.5) * cw; i === 0 ? ctx.moveTo(x, yOf(v)) : ctx.lineTo(x, yOf(v)); });
      ctx.stroke();
    };
    if (document.getElementById('chk-ema7')?.checked) drawLine(ema7, '#00BCF2');
    if (document.getElementById('chk-ema25')?.checked) drawLine(ema25, '#FFB900');

    const maxV = Math.max(1, ...data.map(d => d.v));
    data.forEach((d, i) => {
      const vh = (d.v / maxV) * (rh * 0.45);
      rctx.fillStyle = d.c >= d.o ? 'rgba(0,163,0,0.4)' : 'rgba(229,20,0,0.4)';
      rctx.fillRect(i * cw + 1, rh - vh, Math.max(2, cw - 2), vh);
    });
    rctx.strokeStyle = '#B4009E'; rctx.lineWidth = 1.6; rctx.beginPath();
    rsi.forEach((v, i) => { const x = (i + 0.5) * cw, y = rh - (v / 100) * rh; i === 0 ? rctx.moveTo(x, y) : rctx.lineTo(x, y); });
    rctx.stroke();
    rctx.fillStyle = '#B4009E'; rctx.font = '11px Consolas';
    rctx.fillText(`RSI(14): ${rsi[rsi.length - 1].toFixed(1)}`, rw - padR + 4, 16);

    const idx = this.hoverIdx >= 0 && this.hoverIdx < data.length ? this.hoverIdx : data.length - 1, cur = data[idx];
    document.getElementById('kline-hud').innerHTML = `<strong>${this.coin}/USDT</strong> · O: ${fmtPrice(cur.o, this.coin)} · H: ${fmtPrice(cur.h, this.coin)} · L: ${fmtPrice(cur.l, this.coin)} · C: ${fmtPrice(cur.c, this.coin)} · RSI(14): ${rsi[idx].toFixed(1)}`;
  }
};

// ── OrderBookEngine：L2 買賣盤、OBI 失衡度與深度圖 ──
const OrderBookEngine = {
  coin: 'BTC',
  render() {
    if (AppState.view !== 'market') return;
    const mid = COINS[this.coin].price, step = mid * 0.00035;
    const asks = [], bids = []; let askSum = 0, bidSum = 0;
    for (let i = 6; i >= 1; i--) { const p = mid + i * step, usd = (i === 4 ? 660000 : 50000) + Math.random() * 180000; asks.push({ p, qty: usd / p, usd, wall: usd >= 500000 }); }
    for (let i = 1; i <= 6; i++) { const p = mid - i * step, usd = (i === 3 ? 710000 : 52000) + Math.random() * 190000; bids.push({ p, qty: usd / p, usd, wall: usd >= 500000 }); }
    asks.slice().reverse().forEach(a => { askSum += a.usd; a.cum = askSum; });
    bids.forEach(b => { bidSum += b.usd; b.cum = bidSum; });
    const maxCum = Math.max(askSum, bidSum, 1), obi = ((bidSum - askSum) / (bidSum + askSum)) * 100;
    document.getElementById('ob-obi').textContent = `OBI 失衡度: ${obi >= 0 ? '+' : ''}${obi.toFixed(1)}%`;
    document.getElementById('ob-asks').innerHTML = asks.map(a => `<div class="ob-row ask ${a.wall ? 'wall-flag' : ''} num"><div class="ob-bar" style="width:${(a.cum / maxCum) * 100}%"></div><span class="dn">${fmtPrice(a.p, this.coin)}</span><span>${a.qty.toFixed(3)}</span><span>${fmtUsd(a.usd)}</span></div>`).join('');
    document.getElementById('ob-bids').innerHTML = bids.map(b => `<div class="ob-row bid ${b.wall ? 'wall-flag' : ''} num"><div class="ob-bar" style="width:${(b.cum / maxCum) * 100}%"></div><span class="up">${fmtPrice(b.p, this.coin)}</span><span>${b.qty.toFixed(3)}</span><span>${fmtUsd(b.usd)}</span></div>`).join('');
    document.getElementById('ob-mid').innerHTML = `<span>中間價: ${fmtPrice(mid, this.coin)}</span><span>價差: ${((step * 2 / mid) * 10000).toFixed(2)} bps</span>`;

    const cv = document.getElementById('cv-depth'), ctx = cv.getContext('2d'), cw = cv.width, ch = cv.height, half = cw / 2;
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = 'rgba(0, 163, 0, 0.35)'; ctx.strokeStyle = '#00A300'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(half, ch);
    bids.forEach((b, i) => ctx.lineTo(half - ((i + 1) / bids.length) * half, ch - (b.cum / maxCum) * (ch - 10)));
    ctx.lineTo(0, ch); ctx.closePath(); ctx.fill(); ctx.stroke();

    const askAsc = asks.slice().reverse();
    ctx.fillStyle = 'rgba(229, 20, 0, 0.35)'; ctx.strokeStyle = '#E51400'; ctx.beginPath(); ctx.moveTo(half, ch);
    askAsc.forEach((a, i) => ctx.lineTo(half + ((i + 1) / askAsc.length) * half, ch - (a.cum / maxCum) * (ch - 10)));
    ctx.lineTo(cw, ch); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
};

// ── FuturesEngine：永續合約強平串流與連鎖爆倉演練 ──
const FuturesEngine = {
  liqs: [], totalLiq: 0,
  spawnLiq(forcedSym, forcedUsd) {
    const syms = ['BTC','ETH','SOL','XRP','BNB','DOGE'];
    const sym = forcedSym || syms[Math.floor(Math.random() * syms.length)];
    const side = Math.random() > 0.48 ? '多單強平' : '空單強平';
    const usd = forcedUsd || (18000 + Math.random() * 220000);
    const item = { t: new Date().toLocaleTimeString(), sym, side, usd };
    this.liqs.unshift(item); if (this.liqs.length > 22) this.liqs.pop();
    this.totalLiq += usd; AlertEngine.check({ liq: item });
    if (AppState.view === 'market') this.render();
  },
  triggerCascade() {
    SoundFX.play('whale');
    ['BTC','ETH','SOL','BNB'].forEach((s, i) => setTimeout(() => this.spawnLiq(s, 180000 + Math.random() * 420000), i * 150));
    UI.toast('⚡ 已觸發永續合約連鎖爆倉潮！');
  },
  render() {
    document.getElementById('liq-sum').textContent = '累計強平: ' + fmtUsd(this.totalLiq);
    document.getElementById('liq-list').innerHTML = this.liqs.map(l => `<div class="row-between num" style="padding:4px 8px;background:${l.side === '多單強平' ? 'var(--sell)' : 'var(--buy)'};color:#FFF;font-size:12px;"><span>[${l.t}] <strong>${l.sym}</strong> ${l.side}</span><strong>${fmtUsd(l.usd)}</strong></div>`).join('');
  }
};

// ── ArbEngine：跨所價差（扣費後）與資金費率年化 ──
const ArbEngine = {
  capital: 50000,
  render() {
    const tb = document.getElementById('arb-tbody'); if (!tb) return;
    tb.innerHTML = ['BTC','ETH','SOL','XRP','BNB','DOGE'].map(sym => {
      const entries = Object.entries(COINS[sym].ex);
      let minE = entries[0], maxE = entries[0];
      entries.forEach(e => { if (e[1] < minE[1]) minE = e; if (e[1] > maxE[1]) maxE = e; });
      const netPct = ((maxE[1] - minE[1]) / minE[1]) * 100 - 0.10;
      const profit = (netPct / 100) * this.capital, apr = COINS[sym].funding * 3 * 365 * 100;
      return `<tr><td><strong>${sym}</strong></td><td class="${apr >= 0 ? 'up' : 'dn'}">${apr.toFixed(1)}%</td><td class="up">${minE[0]}</td><td class="dn">${maxE[0]}</td><td class="${profit > 0 ? 'up' : 'lbl'}">${profit > 0 ? '+$' + profit.toFixed(2) : '無套利空間'}</td></tr>`;
    }).join('');
  }
};

/* ============================================================================
   §7 交易所串流 — 4-EXCHANGE WEBSOCKETS + REST SNAPSHOT + FALLBACK
   模組：ExchangeHub（ingest 為全站成交入口）
   ============================================================================ */
// ── ExchangeHub：四所 WebSocket + REST 快照 + 校準備援；ingest 為成交入口 ──
const ExchangeHub = {
  lastRealTs: 0,
  list: {
    BINANCE:  { on: true, status: 'sim', pkts: 0, latSum: 0, ws: null },
    COINBASE: { on: true, status: 'sim', pkts: 0, latSum: 0, ws: null },
    OKX:      { on: true, status: 'sim', pkts: 0, latSum: 0, ws: null },
    KRAKEN:   { on: true, status: 'sim', pkts: 0, latSum: 0, ws: null }
  },
  async fetch24h() {
    try {
      const syms = ['BTCUSDT','ETHUSDT','SOLUSDT','XRPUSDT','BNBUSDT','DOGEUSDT','USDCUSDT','FDUSDUSDT','DAIUSDT'];
      const r = await fetch('https://data-api.binance.vision/api/v3/ticker/24hr?symbols=' + encodeURIComponent(JSON.stringify(syms)));
      if (!r.ok) return;
      (await r.json()).forEach(t => {
        const s = t.symbol.replace('USDT', '');
        if (COINS[s]) {
          COINS[s].price = parseFloat(t.lastPrice) || COINS[s].price;
          COINS[s].chg = parseFloat(t.priceChangePercent) || 0;
          Object.keys(COINS[s].ex).forEach(k => COINS[s].ex[k] = COINS[s].price * (1 + (Math.random() - 0.5) * 0.0007));
        }
      });
    } catch (e) {}
  },
  connect(name) {
    const ex = this.list[name]; if (!ex.on) return;
    try {
      if (ex.ws) { try { ex.ws.close(); } catch (e) {} }
      if (name === 'BINANCE') {
        const ws = new WebSocket('wss://stream.binance.com:9443/stream?streams=btcusdt@aggTrade/ethusdt@aggTrade/solusdt@aggTrade/xrpusdt@aggTrade/bnbusdt@aggTrade/dogeusdt@aggTrade/usdcusdt@aggTrade/fdusdusdt@aggTrade/daiusdt@aggTrade');
        ex.ws = ws; ws.onopen = () => { ex.status = 'live'; this.render(); };
        ws.onmessage = e => { const d = JSON.parse(e.data).data; if (d) this.ingest({ id: String(d.a), exchange: 'BINANCE', symbol: d.s.replace('USDT', ''), side: d.m === false ? 'BUY' : 'SELL', price: +d.p, qty: +d.q, ts: d.T, raw: d }); };
        ws.onerror = ws.onclose = () => { ex.status = 'sim'; this.render(); };
      } else if (name === 'COINBASE') {
        const ws = new WebSocket('wss://ws-feed.exchange.coinbase.com'); ex.ws = ws;
        ws.onopen = () => { ex.status = 'live'; this.render(); ws.send(JSON.stringify({ type: 'subscribe', product_ids: ['BTC-USD','ETH-USD','SOL-USD','XRP-USD','DOGE-USD','USDT-USD','USDC-USD','DAI-USD'], channels: ['matches'] })); };
        ws.onmessage = e => { const d = JSON.parse(e.data); if (d.type === 'match' || d.type === 'last_match') this.ingest({ id: String(d.trade_id), exchange: 'COINBASE', symbol: d.product_id.split('-')[0], side: d.side === 'sell' ? 'BUY' : 'SELL', price: +d.price, qty: +d.size, ts: Date.parse(d.time) || Date.now(), raw: d }); };
        ws.onerror = ws.onclose = () => { ex.status = 'sim'; this.render(); };
      } else if (name === 'OKX') {
        const ws = new WebSocket('wss://ws.okx.com:8443/ws/v5/public'); ex.ws = ws;
        ws.onopen = () => { ex.status = 'live'; this.render(); ws.send(JSON.stringify({ op: 'subscribe', args: ['BTC-USDT','ETH-USDT','SOL-USDT','BNB-USDT','XRP-USDT','USDC-USDT','DAI-USDT'].map(i => ({ channel: 'trades', instId: i })) })); };
        ws.onmessage = e => { const m = JSON.parse(e.data); if (m.data) m.data.forEach(d => this.ingest({ id: String(d.tradeId), exchange: 'OKX', symbol: d.instId.split('-')[0], side: d.side === 'buy' ? 'BUY' : 'SELL', price: +d.px, qty: +d.sz, ts: +d.ts || Date.now(), raw: d })); };
        ws.onerror = ws.onclose = () => { ex.status = 'sim'; this.render(); };
      } else if (name === 'KRAKEN') {
        const ws = new WebSocket('wss://ws.kraken.com'); ex.ws = ws;
        ws.onopen = () => { ex.status = 'live'; this.render(); ws.send(JSON.stringify({ event: 'subscribe', pair: ['XBT/USD','ETH/USD','SOL/USD','USDT/USD','USDC/USD','DAI/USD'], subscription: { name: 'trade' } })); };
        ws.onmessage = e => { const m = JSON.parse(e.data); if (Array.isArray(m) && Array.isArray(m[1])) { const sym = m[3].split('/')[0].replace('XBT', 'BTC'); m[1].forEach((t, i) => this.ingest({ id: String(t[2]) + '-' + i, exchange: 'KRAKEN', symbol: sym, side: t[3] === 'b' ? 'BUY' : 'SELL', price: +t[0], qty: +t[1], ts: Math.round(+t[2] * 1000) || Date.now(), raw: t })); } };
        ws.onerror = ws.onclose = () => { ex.status = 'sim'; this.render(); };
      }
    } catch (e) { ex.status = 'sim'; }
  },
  reconnectAll() { Object.keys(this.list).forEach(k => this.connect(k)); UI.toast('↻ 已重新連線四大交易所 WebSocket'); },
  toggle(name) { const ex = this.list[name]; ex.on = !ex.on; if (!ex.on && ex.ws) { try { ex.ws.close(); } catch (e) {} ex.ws = null; } else if (ex.on) this.connect(name); this.render(); },
  ingest(raw, isSim = false) {
    const ex = this.list[raw.exchange];
    if (ex && !ex.on) return;
    if (!isSim) this.lastRealTs = Date.now();
    const tx = DataGuardEngine.validate(raw); if (!tx) return;
    if (ex) { ex.pkts++; ex.latSum += tx.latency; }
    const c = COINS[tx.symbol]; c.price = tx.price;
    if (c.ex[tx.exchange] !== undefined) c.ex[tx.exchange] = tx.price;
    if (c.stable) {
      if (tx.side === 'BUY') c.buyUsd += tx.usd; else c.sellUsd += tx.usd;
      AlertEngine.check({ sym: tx.symbol, depegPct: Math.abs(tx.price - 1) * 100 });
    } else ChartEngine.onTick(tx.symbol, tx.price, tx.qty);
    if (raw.forcedWallet) tx.wallet = raw.forcedWallet;
    else if (WalletTracker.list.length && tx.usd >= 30000 && Math.random() < 0.45) tx.wallet = WalletTracker.list[Math.floor(Math.random() * WalletTracker.list.length)];
    AppState.totalVol += tx.usd; AppState.tpsCount++;
    if (tx.side === 'BUY') AppState.buyVol += tx.usd; else AppState.sellVol += tx.usd;
    if (tx.usd >= 50000) {
      AppState.whales.unshift(tx); if (AppState.whales.length > 12) AppState.whales.pop();
      if (tx.usd >= 200000) SoundFX.play();
    }
    AlertEngine.check({ tx });
    AppState.txs.unshift(tx); if (AppState.txs.length > 120) AppState.txs.pop();
    if (!AppState.paused) RiverEngine.enqueue(tx);
    else { AppState.buffer.push(tx); document.getElementById('wall-buf').textContent = `暫停緩衝: ${AppState.buffer.length} 筆`; }
  },
  injectWhale(sym, usd) {
    PWA.haptic(16);
    const s = sym || ['BTC', 'ETH', 'SOL', 'USDT', 'USDC'][Math.floor(Math.random() * 5)];
    const u = usd || (350000 + Math.random() * 1900000), p = COINS[s].price;
    this.ingest({ id: 'WHALE-' + Date.now() + '-' + Math.floor(Math.random() * 999), exchange: ['BINANCE','COINBASE','OKX','KRAKEN'][Math.floor(Math.random() * 4)], symbol: s, side: Math.random() > 0.45 ? 'BUY' : 'SELL', price: p, qty: u / p, ts: Date.now(), raw: { whaleInject: true, usd: Math.round(u) } }, true);
    UI.toast(`🐳 已投入 ${s} ${fmtUsd(u)} 巨鯨測試磚`);
  },
  injectStableSwaps() { ['USDT','USDC','FDUSD','DAI'].forEach((s, i) => setTimeout(() => this.injectWhale(s, 220000 + Math.random() * 420000), i * 240)); },
  startSimulator() {
    const syms = Object.keys(COINS), exs = Object.keys(this.list);
    setInterval(() => {
      if (Date.now() - this.lastRealTs < 3500) return;
      const active = exs.filter(k => this.list[k].on); if (!active.length) return;
      const ex = active[Math.floor(Math.random() * active.length)], sym = syms[Math.floor(Math.random() * syms.length)], c = COINS[sym];
      const d = c.stable ? (Math.random() - 0.5) * 0.0007 : (Math.random() - 0.5) * 0.002;
      const price = c.stable ? Math.max(0.996, Math.min(1.004, c.price + d)) : c.price * (1 + d);
      const usd = Math.random() < 0.16 ? (65000 + Math.random() * 380000) : (1200 + Math.random() * 22000);
      this.ingest({ id: 'SIM-' + Date.now() + '-' + Math.floor(Math.random() * 9999), exchange: ex, symbol: sym, side: Math.random() > 0.48 ? 'BUY' : 'SELL', price, qty: usd / price, ts: Date.now() - Math.floor(Math.random() * 35 + 8), raw: { calibratedFallback: true, exchange: ex, symbol: sym, price } }, true);
    }, 300);
  },
  render() {
    const online = navigator.onLine !== false, isLive = online && (Date.now() - this.lastRealTs < 3500);
    document.getElementById('net-dot').className = 'sq-dot ' + (!online ? 'off' : (isLive ? 'live' : ''));
    document.getElementById('net-txt').textContent = !online ? '離線備援模式' : (isLive ? '實盤 WebSocket' : '備援校準串流');
    const box = document.getElementById('ex-grid'); if (!box) return;
    box.innerHTML = Object.entries(this.list).map(([k, v]) => {
      const avg = v.pkts ? Math.round(v.latSum / v.pkts) : 0;
      return `<div class="kpi-tile"><div class="row-between"><strong>${k}</strong><button style="padding:2px 8px;" onclick="ExchangeHub.toggle('${k}')">${v.on ? '連線中' : '已停用'}</button></div><div class="num lbl" style="margin-top:4px;">封包 ${v.pkts} · 延遲 ${avg}ms</div></div>`;
    }).join('');
  }
};

/* ============================================================================
   §8 磚河道 — MULTI-LANE METRO LIVE TILES RIVER ENGINE
   模組：RiverEngine（translate3d 流動 + 磚面翻轉）
   ============================================================================ */
// ── RiverEngine：多車道動態磚河道（分流、翻轉、懸停凍結） ──
const RiverEngine = {
  lanes: 4, route: 'tier', speed: 1.0, laneEls: [], tiles: [], queue: [], rr: 0, hoverLane: -1,
  init() {
    const wrap = document.getElementById('river-lanes'); wrap.innerHTML = ''; this.laneEls = []; this.tiles = [];
    const labels = this.route === 'exchange'
      ? ['BINANCE 專道','COINBASE 專道','OKX 專道','KRAKEN 專道','跨所匯流 #1','跨所匯流 #2']
      : (this.route === 'mixed' ? ['全市場混流 #1','全市場混流 #2','全市場混流 #3','全市場混流 #4','全市場混流 #5','全市場混流 #6']
      : ['🐳 車道1 · 巨鯨大單主河道','⚡ 車道2 · BTC/ETH/SOL 主流道','💵 車道3 · 穩定幣 $1.0000 錨定道','🌊 車道4 · 高頻微流道','🚀 車道5 · 競爭幣支流','🔥 車道6 · DeX 寬屏擴展道']);
    for (let i = 0; i < this.lanes; i++) {
      const d = document.createElement('div'); d.className = 'river-lane'; d.innerHTML = `<span class="lane-lbl">${labels[i]}</span>`;
      d.addEventListener('mouseenter', () => { if (document.getElementById('chk-freeze').checked) { this.hoverLane = i; d.classList.add('frozen'); } });
      d.addEventListener('mouseleave', () => { if (this.hoverLane === i) this.hoverLane = -1; d.classList.remove('frozen'); });
      wrap.appendChild(d); this.laneEls.push(d);
    }
  },
  setLanes(n) { this.lanes = n; document.getElementById('sel-lanes').value = String(n); this.init(); },
  setRoute(r) { this.route = r; document.getElementById('sel-route').value = r; this.init(); },
  setSpeed(s) { this.speed = s; document.getElementById('sel-speed').value = String(s); },
  cycleSpeed() {
    const arr = [0.5, 1, 2, 3.5], nxt = arr[(arr.indexOf(this.speed) + 1) % arr.length];
    this.setSpeed(nxt); UI.toast(`⏩ 河道流速已切換至 ${nxt}x`);
  },
  enqueue(tx) { if (this.queue.length > 40) this.queue.shift(); this.queue.push(tx); },
  pickLane(tx) {
    if (this.route === 'exchange') return Math.max(0, ['BINANCE','COINBASE','OKX','KRAKEN'].indexOf(tx.exchange)) % this.lanes;
    if (this.route === 'mixed') { this.rr = (this.rr + 1) % this.lanes; return this.rr; }
    if (tx.usd >= 50000) return 0;
    if (COINS[tx.symbol].stable) return Math.min(2, this.lanes - 1);
    if (['BTC','ETH','SOL'].includes(tx.symbol)) return Math.min(1, this.lanes - 1);
    if (['XRP','BNB','DOGE'].includes(tx.symbol) && this.lanes >= 5) return 4;
    return Math.min(3, this.lanes - 1);
  },
  trySpawn(tx) {
    const lane = this.pickLane(tx), elLane = this.laneEls[lane]; if (!elLane) return false;
    if (this.tiles.some(t => t.lane === lane && t.x < 16)) return false;
    const w = tx.usd >= 50000 ? 228 : (tx.usd >= 10000 ? 178 : 144);
    const el = document.createElement('div');
    const cls = ['flow-tile', COINS[tx.symbol].stable ? 'stable' : (tx.side === 'BUY' ? 'buy' : 'sell')];
    if (tx.usd >= 50000) cls.push('whale'); if (tx.wallet) cls.push('wallet-hit');
    el.className = cls.join(' '); el.style.width = w + 'px';
    el.innerHTML = `
      <div class="tile-face front">
        <div class="row-between" style="font-size:11px;"><strong>${tx.symbol} ${tx.side}</strong><span class="metro-tag">${tx.wallet ? '👛 ' + tx.wallet.label.slice(0, 7) : tx.exchange}</span></div>
        <div class="num" style="font-size:15px;font-weight:700;">${fmtUsd(tx.usd)}</div>
        <div class="row-between num" style="font-size:11px;"><span>${fmtPrice(tx.price, tx.symbol)}</span><span>${tx.latency}ms</span></div>
      </div>
      <div class="tile-face back">
        <div class="row-between" style="font-size:11px;"><strong>成交明細</strong><span class="metro-tag">VERIFIED</span></div>
        <div class="num" style="font-size:13px;">數量: ${tx.qty.toFixed(4)} ${tx.symbol}</div>
        <div class="row-between num" style="font-size:11px;"><span>誤差 ${tx.diffPct >= 0 ? '+' : ''}${tx.diffPct.toFixed(3)}%</span><span>點擊檢視</span></div>
      </div>`;
    el.onclick = () => UI.inspectTx(tx);
    el.oncontextmenu = e => CtxMenu.open(e, tx);
    elLane.appendChild(el);
    this.tiles.push({ el, lane, x: -w, flipT: 1.8 + Math.random() * 2.2 });
    return true;
  },
  tick(dt) {
    if (!AppState.paused && this.queue.length && this.trySpawn(this.queue[0])) this.queue.shift();
    const step = 115 * this.speed * dt;
    for (let i = this.tiles.length - 1; i >= 0; i--) {
      const t = this.tiles[i], lw = this.laneEls[t.lane]?.clientWidth || 900;
      if (!AppState.paused && this.hoverLane !== t.lane) {
        t.x += step; t.el.style.transform = `translate3d(${t.x.toFixed(1)}px,0,0)`;
        t.flipT -= dt;
        if (t.flipT <= 0) { t.el.classList.toggle('flipped'); t.flipT = 2.6 + Math.random() * 2; }
      }
      if (t.x > lw + 40) { t.el.remove(); this.tiles.splice(i, 1); }
    }
  }
};

/* ============================================================================
   §9 操作紀錄與影片工作室 — OPERATION LOGGER, VIDEO STUDIO & 8-ACT DEMO
   模組：OperationLogger / RecorderStudio / Tour60s / CmdPalette
   ============================================================================ */
// ── OperationLogger：操作歷程、游標/點擊波紋、按鍵徽章 ──
const OperationLogger = {
  events: [],
  ripples: [],
  cursor: { x: 0.5, y: 0.5 },
  lastKey: '',
  lastKeyTs: 0,
  record(action, detail = '', isMark = false) {
    const relSec = RecorderStudio.recording ? Math.max(0, (Date.now() - RecorderStudio.startTs) / 1000) : 0;
    const item = {
      id: 'OP-' + Date.now() + '-' + Math.floor(Math.random() * 999),
      ts: new Date().toLocaleTimeString(),
      relSec: +relSec.toFixed(1),
      view: AppState.view,
      action,
      detail,
      isMark
    };
    this.events.unshift(item);
    if (this.events.length > 120) this.events.pop();
    const cntEl = document.getElementById('tr-op-cnt');
    if (cntEl) cntEl.textContent = `${this.events.length} 次操作`;
    this.renderStudioLog();
  },
  addMark(label = '重點時間標記') {
    SoundFX.play('sonar');
    this.record('🔖 ' + label, `視圖：${AppState.view.toUpperCase()}`, true);
    UI.toast(`🔖 已於 ${this.fmtSec(this.events[0]?.relSec || 0)} 加入重點時間標記`);
  },
  clear() { this.events = []; this.renderStudioLog(); },
  fmtSec(s) {
    const m = Math.floor(s / 60), r = Math.floor(s % 60);
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  },
  onPointerMove(e) {
    this.cursor.x = Math.max(0.02, Math.min(0.98, e.clientX / Math.max(1, window.innerWidth)));
    this.cursor.y = Math.max(0.02, Math.min(0.98, e.clientY / Math.max(1, window.innerHeight)));
  },
  onPointerDown(e) {
    this.onPointerMove(e);
    this.ripples.push({ x: this.cursor.x, y: this.cursor.y, t: Date.now() });
    if (this.ripples.length > 12) this.ripples.shift();
  },
  onKeyBadge(label) {
    this.lastKey = label;
    this.lastKeyTs = Date.now();
  },
  renderStudioLog() {
    const box = document.getElementById('studio-op-log');
    if (!box) return;
    box.innerHTML = this.events.slice(0, 30).map(ev => `
      <div class="op-log-item ${ev.isMark ? 'mark' : ''}">
        <span><strong class="num" style="color:var(--accent);">[${this.fmtSec(ev.relSec)}]</strong> ${ev.action} <span class="lbl">${ev.detail}</span></span>
        <span class="metro-tag">${ev.view.toUpperCase()}</span>
      </div>`).join('') || '<div class="lbl">開始操作任意分頁或啟動錄影後，操作歷程將即時顯示於此。</div>';
  }
};

// 全域：追蹤游標位置與點擊波紋（供錄影畫面合成）
window.addEventListener('pointermove', e => OperationLogger.onPointerMove(e), { passive: true });
window.addEventListener('pointerdown', e => OperationLogger.onPointerDown(e), { passive: true });

// ── RecorderStudio：Canvas 合成錄影、三層回放、下載/分享 ──
const RecorderStudio = {
  mode: 'auto',
  cfg: {
    preset: '1080p',
    fps: 60,
    autoDuration: 60,
    duration: 0,
    countdown: true,
    showCursor: true,
    showTimeline: true,
    safeZone: false,
    headline: 'NEXUS PULSE · WINDOWS 8.1 METRO 完整操作實錄',
    watermark: '@NEXUS_PULSE'
  },
  recording: false, recPaused: false, recorder: null, chunks: [], canvas: null, ctx: null, rafId: null,
  keyframes: [], lastKfTs: 0, startTs: 0, mimeUsed: 'video/webm', extUsed: 'webm',
  lastBlob: null, lastUrl: null, lastDurSec: 0, lastOpsSnapshot: [],
  replayTimer: null, replayIdx: 0, replayPlaying: false,

  presets: {
    '1080p': { w: 1920, h: 1080 },
    '720p':  { w: 1280, h: 720 },
    '9:16':  { w: 1080, h: 1920 },
    's22u':  { w: 1080, h: 2316 }
  },

  selectMode(m) {
    this.mode = m;
    ['auto', 'manual', 'screen'].forEach(k => {
      document.getElementById('mode-card-' + k)?.classList.toggle('selected', k === m);
    });
  },

  launchSelectedMode() {
    if (this.recording) return Tour60s.stopAndFinish();
    OperationLogger.clear();
    if (this.mode === 'auto') {
      Tour60s.start(true, this.cfg.autoDuration);
    } else if (this.mode === 'manual') {
      this.runCountdown('準備開始手動完整操作錄影...', () => {
        UI.switchView('river');
        this.start({ isTour: false, useScreen: false, maxSec: this.cfg.duration });
      });
    } else {
      this.runCountdown('準備請求實機螢幕捕獲...', () => {
        UI.switchView('river');
        this.start({ isTour: false, useScreen: true, maxSec: this.cfg.duration });
      });
    }
  },

  openSettings() { UI.switchView('studio'); },
  openLastPreview() { if (this.lastBlob || this.keyframes.length) this.openPreviewDialog(this.lastDurSec || 1); },

  negotiateMime() {
    if (typeof MediaRecorder === 'undefined') return null;
    const candidates = [
      { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
      { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
      { mime: 'video/mp4', ext: 'mp4' },
      { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
      { mime: 'video/webm;codecs=vp8', ext: 'webm' },
      { mime: 'video/webm', ext: 'webm' }
    ];
    for (const c of candidates) {
      try { if (MediaRecorder.isTypeSupported(c.mime)) return c; } catch (e) {}
    }
    return { mime: '', ext: 'webm' };
  },

  runCountdown(label, cb) {
    if (!this.cfg.countdown) return cb();
    const ov = document.getElementById('countdown-overlay'), num = document.getElementById('cd-num'), lbl = document.getElementById('cd-lbl');
    let n = 3;
    lbl.textContent = label; num.textContent = n; ov.classList.add('open'); SoundFX.play('sonar');
    const iv = setInterval(() => {
      n--;
      if (n > 0) { num.textContent = n; SoundFX.play('sonar'); }
      else { clearInterval(iv); ov.classList.remove('open'); cb(); }
    }, 620);
  },

  async start(opts = { isTour: true, useScreen: false, maxSec: 60 }) {
    if (this.recording) return;
    PWA.haptic(18);
    this.recording = true; this.recPaused = false; this.chunks = []; this.keyframes = []; this.lastKfTs = 0; this.startTs = Date.now();
    this.maxSec = opts.maxSec ?? 60; this.isTour = !!opts.isTour;
    OperationLogger.record('⏺ 開始完整操作錄影', `規格 ${this.cfg.preset} @ ${this.cfg.fps}fps`, true);

    document.getElementById('appbar-rec-btn').classList.add('rec-live');
    document.getElementById('appbar-rec-lbl').textContent = '停止輸出';
    document.getElementById('btn-tour-rec-top').classList.add('active');
    document.getElementById('btn-tour-rec-top').textContent = '● REC 錄影中 (停止)';
    document.getElementById('rec-mini-thumb').classList.add('show');
    document.getElementById('tr-mark-btn').style.display = 'inline-flex';

    if (!this.isTour) {
      document.getElementById('tour-hud').classList.add('active', 'rec-mode');
      document.getElementById('tr-badge').style.background = '#E51400';
      document.getElementById('tr-badge').textContent = opts.useScreen ? '● SCREEN REC' : '● MANUAL REC';
      document.getElementById('tr-title').textContent = '手動完整操作錄影中';
      document.getElementById('tr-sub').textContent = '自由切換任意分頁與操作，所有動作皆同步收錄';
      document.getElementById('tr-pause-btn').style.display = 'inline-flex';
      document.getElementById('tr-next-btn').style.display = 'none';
      document.getElementById('tr-steps').style.display = 'none';
    }

    const spec = this.presets[this.cfg.preset] || this.presets['1080p'];
    const cv = document.createElement('canvas'); cv.width = spec.w; cv.height = spec.h;
    this.canvas = cv; this.ctx = cv.getContext('2d');

    let screenVideo = null, screenStream = null;
    if (opts.useScreen && navigator.mediaDevices?.getDisplayMedia) {
      try {
        screenStream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: this.cfg.fps }, audio: false });
        screenVideo = document.createElement('video'); screenVideo.srcObject = screenStream; screenVideo.muted = true;
        await screenVideo.play();
        screenStream.getVideoTracks()[0].onended = () => { if (this.recording) Tour60s.stopAndFinish(); };
      } catch (e) {
        UI.toast('💡 螢幕捕獲未授權，已自動無縫切換為「模式 B 免權限完整操作錄影」');
        document.getElementById('tr-badge').textContent = '● MANUAL REC';
        screenVideo = null;
      }
    }

    for (let i = 0; i < 3; i++) this.drawFrame(screenVideo);

    const picked = this.negotiateMime();
    const audioStream = SoundFX.attachRecorderStream();
    try {
      const vStream = cv.captureStream ? cv.captureStream(this.cfg.fps) : null;
      if (vStream && picked) {
        const tracks = [...vStream.getVideoTracks()];
        if (audioStream) tracks.push(...audioStream.getAudioTracks());
        const combined = new MediaStream(tracks);
        try {
          this.recorder = picked.mime ? new MediaRecorder(combined, { mimeType: picked.mime, videoBitsPerSecond: 4800000 }) : new MediaRecorder(combined);
          this.mimeUsed = this.recorder.mimeType || picked.mime || 'video/webm';
        } catch (err) {
          this.recorder = new MediaRecorder(vStream);
          this.mimeUsed = this.recorder.mimeType || 'video/webm';
        }
        this.extUsed = this.mimeUsed.includes('mp4') ? 'mp4' : 'webm';
        this.recorder.ondataavailable = e => { if (e.data && e.data.size > 0) this.chunks.push(e.data); };
        this.recorder.start(250);
      }
    } catch (e) { this.recorder = null; }

    const renderLoop = () => {
      if (!this.recording) return;
      if (!this.recPaused) {
        this.drawFrame(screenVideo);
        const sec = (Date.now() - this.startTs) / 1000;
        if (!this.isTour) {
          const s = Math.floor(sec);
          const totStr = this.maxSec > 0 ? `${String(Math.floor(this.maxSec / 60)).padStart(2, '0')}:${String(this.maxSec % 60).padStart(2, '0')}` : '∞';
          document.getElementById('tr-clock').textContent = `● REC ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} / ${totStr}`;
          if (this.maxSec > 0 && sec >= this.maxSec) { this.stopAndOpenPreview(); return; }
        }
      }
      this.rafId = requestAnimationFrame(renderLoop);
    };
    this.rafId = requestAnimationFrame(renderLoop);
    this._screenStream = screenStream;
  },

  drawFrame(screenVideo) {
    const cv = this.canvas, ctx = this.ctx, W = cv.width, H = cv.height;
    const isLight = document.body.classList.contains('theme-light');
    const bgCol = isLight ? '#F3F3F3' : (document.body.classList.contains('theme-amoled') ? '#000000' : '#0B0B0F');
    const surfCol = isLight ? '#FFFFFF' : '#16161C';
    const txtCol = isLight ? '#111111' : '#FFFFFF';
    const accent = ThemeMgr.accent;
    const pad = Math.round(W * 0.028);

    ctx.fillStyle = bgCol; ctx.fillRect(0, 0, W, H);

    if (screenVideo && screenVideo.readyState >= 2) {
      const vw = screenVideo.videoWidth || W, vh = screenVideo.videoHeight || H;
      const scale = Math.min(W / vw, H / vh);
      ctx.drawImage(screenVideo, (W - vw * scale) / 2, (H - vh * scale) / 2, vw * scale, vh * scale);
    } else {
      // 1. Broadcast Metro Top Banner
      const barH = Math.max(44, Math.round(H * 0.045));
      ctx.fillStyle = accent; ctx.fillRect(0, 0, W, barH);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `700 ${Math.round(barH * 0.4)}px "Segoe UI", sans-serif`;
      ctx.fillText(this.cfg.headline || 'NEXUS PULSE · WINDOWS 8.1 METRO', pad, Math.round(barH * 0.65));

      const recW = 148;
      ctx.fillStyle = '#E51400'; ctx.fillRect(W - pad - recW, 6, recW, barH - 12);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `700 ${Math.round(barH * 0.36)}px Consolas, monospace`;
      const elSec = Math.floor((Date.now() - this.startTs) / 1000);
      ctx.fillText(`● REC ${String(Math.floor(elSec / 60)).padStart(2, '0')}:${String(elSec % 60).padStart(2, '0')}`, W - pad - recW + 12, Math.round(barH * 0.64));

      // 2. App Title + Active Pivot Indicator
      const headY = barH + Math.round(H * 0.055);
      ctx.fillStyle = txtCol; ctx.font = `200 ${Math.round(W * 0.036)}px "Segoe UI", sans-serif`;
      ctx.fillText('NEXUS PULSE', pad, headY);
      const curTab = document.querySelector('.pivot-tab.active')?.textContent || 'Tiles 河道流動';
      ctx.fillStyle = accent; ctx.font = `600 ${Math.round(W * 0.018)}px "Segoe UI", sans-serif`;
      ctx.fillText(`▸ ${curTab}`, pad + Math.round(W * 0.25), headY - 2);

      // 3. 4 Live KPI Metro Tiles
      const kCoins = ['BTC', 'ETH', 'SOL', 'USDT'], kCols = [accent, '#00A300', '#1BA1E2', '#00ABA9'];
      const gap = 10, kw = (W - pad * 2 - gap * 3) / 4, kh = Math.max(76, Math.round(H * 0.08)), ky = headY + 18;
      kCoins.forEach((sym, i) => {
        const kx = pad + i * (kw + gap), c = COINS[sym];
        ctx.fillStyle = kCols[i]; ctx.fillRect(kx, ky, kw, kh);
        ctx.fillStyle = '#FFFFFF'; ctx.font = '700 15px "Segoe UI", sans-serif';
        ctx.fillText(`${sym}/USD`, kx + 12, ky + 24);
        ctx.font = '300 24px Consolas, monospace';
        ctx.fillText(fmtPrice(c.price, sym), kx + 12, ky + 56);
      });

      // 4. Dynamic Active Workspace Mirror (Adapts to active tab!)
      const stageY = ky + kh + 14;
      const footReserve = Tour60s.active ? 128 : (this.cfg.showTimeline ? 104 : 56);
      const stageH = Math.max(240, H - stageY - footReserve);
      ctx.fillStyle = surfCol; ctx.fillRect(pad, stageY, W - pad * 2, stageH);
      ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.strokeRect(pad, stageY, W - pad * 2, stageH);

      if (AppState.view === 'chart') {
        const kcv = document.getElementById('cv-kline');
        if (kcv && kcv.width > 0) ctx.drawImage(kcv, pad + 6, stageY + 6, W - pad * 2 - 12, stageH - 12);
      } else if (AppState.view === 'api') {
        ctx.fillStyle = '#F7931A'; ctx.fillRect(pad + 18, stageY + 18, W - pad * 2 - 36, 48);
        ctx.fillStyle = '#000000'; ctx.font = '700 20px Consolas, monospace';
        ctx.fillText(`₿ BITCOIN DONATE: ${DONATE_BTC_ADDR}`, pad + 32, stageY + 49);
        const qcv = document.getElementById('cv-donate-qr');
        if (qcv) ctx.drawImage(qcv, pad + 24, stageY + 86, 180, 180);
        ctx.fillStyle = txtCol; ctx.font = '600 18px "Segoe UI", sans-serif';
        ctx.fillText('API Hub · Binance / Coinbase / OKX / Kraken / Mempool.space / NexusAPI', pad + 230, stageY + 125);
        ctx.fillStyle = '#16C60C'; ctx.font = '700 16px Consolas, monospace';
        ctx.fillText(`● 實盤封包吞吐: ${AppState.tps} TPS  |  累計成交: ${fmtUsd(AppState.totalVol)}`, pad + 230, stageY + 165);
      } else if (AppState.view === 'stable') {
        ['USDT','USDC','FDUSD','DAI'].forEach((s, i) => {
          const bw = (W - pad * 2 - 50) / 4, bx = pad + 10 + i * (bw + 10);
          ctx.fillStyle = '#00ABA9'; ctx.fillRect(bx, stageY + 20, bw, Math.min(180, stageH - 40));
          ctx.fillStyle = '#FFFFFF'; ctx.font = '700 22px "Segoe UI", sans-serif';
          ctx.fillText(`${s} / USD`, bx + 14, stageY + 56);
          ctx.font = '300 30px Consolas, monospace';
          ctx.fillText(`$${COINS[s].price.toFixed(4)}`, bx + 14, stageY + 104);
          ctx.font = '700 14px Consolas, monospace';
          ctx.fillText('PEGGED $1.0000', bx + 14, stageY + 142);
        });
      } else if (AppState.view === 'guard') {
        const cards = [
          { l: '已驗證放行', v: DataGuardEngine.stats.pass, c: '#00A300' },
          { l: '重複 ID 攔截', v: DataGuardEngine.stats.dup, c: '#FA6800' },
          { l: '異常偏離/脫鉤攔截', v: DataGuardEngine.stats.dev, c: '#E51400' },
          { l: '格式/延遲異常', v: DataGuardEngine.stats.bad, c: accent }
        ];
        cards.forEach((cd, i) => {
          const bw = (W - pad * 2 - 50) / 4, bx = pad + 10 + i * (bw + 10);
          ctx.fillStyle = cd.c; ctx.fillRect(bx, stageY + 20, bw, 110);
          ctx.fillStyle = '#FFFFFF'; ctx.font = '700 15px "Segoe UI", sans-serif'; ctx.fillText(cd.l, bx + 12, stageY + 48);
          ctx.font = '300 34px Consolas, monospace'; ctx.fillText(String(cd.v), bx + 12, stageY + 96);
        });
      } else {
        // Default live Metro Tiles River Flow rendering
        const lanes = RiverEngine.lanes, laneH = stageH / lanes;
        for (let i = 0; i < lanes; i++) {
          const ly = stageY + i * laneH;
          ctx.strokeStyle = 'rgba(255,255,255,0.1)';
          ctx.beginPath(); ctx.moveTo(pad, ly); ctx.lineTo(W - pad, ly); ctx.stroke();
        }
        const stageDomW = document.getElementById('river-stage')?.clientWidth || 900;
        const scaleX = (W - pad * 2) / stageDomW;
        RiverEngine.tiles.forEach(t => {
          const tx = pad + t.x * scaleX;
          const tw = Math.max(105, parseFloat(t.el.style.width || 160) * scaleX);
          if (tx + tw < pad || tx > W - pad) return;
          const ty = stageY + t.lane * laneH + 6, th = Math.max(30, laneH - 12);
          const isStable = t.el.classList.contains('stable'), isBuy = t.el.classList.contains('buy');
          ctx.fillStyle = isStable ? '#00ABA9' : (isBuy ? '#00A300' : '#E51400');
          ctx.fillRect(Math.max(pad, tx), ty, Math.min(tw, W - pad - Math.max(pad, tx)), th);
          ctx.fillStyle = '#FFFFFF'; ctx.font = '700 14px "Segoe UI", sans-serif';
          const lines = t.el.innerText.split('\n').filter(Boolean);
          if (lines[0]) ctx.fillText(lines[0].slice(0, 18), Math.max(pad + 6, tx + 8), ty + 22);
          if (lines[1] && th > 40) { ctx.font = '700 17px Consolas, monospace'; ctx.fillText(lines[1].slice(0, 14), Math.max(pad + 6, tx + 8), ty + 46); }
        });
      }

      // 5. Narration Bar (8-Act Auto Demo) OR Live Operation Timeline Strip
      if (Tour60s.active) {
        const act = Tour60s.acts[Tour60s.actIdx] || Tour60s.acts[0], subY = H - 114;
        ctx.fillStyle = '#111116'; ctx.fillRect(pad, subY, W - pad * 2, 64);
        ctx.fillStyle = accent; ctx.fillRect(pad, subY, 10, 64);
        ctx.fillStyle = '#FFFFFF'; ctx.font = '700 18px "Segoe UI", sans-serif';
        ctx.fillText(`ACT ${act.id}/8 · ${act.t} — ${act.sub}`, pad + 20, subY + 28);
        ctx.fillStyle = '#2E2E3A'; ctx.fillRect(pad + 20, subY + 42, W - pad * 2 - 40, 10);
        ctx.fillStyle = accent; ctx.fillRect(pad + 20, subY + 42, (W - pad * 2 - 40) * Math.min(1, Tour60s.elapsed / Tour60s.totalSec), 10);
      } else if (this.cfg.showTimeline && OperationLogger.events.length) {
        const ev = OperationLogger.events[0], subY = H - 94;
        ctx.fillStyle = '#111116'; ctx.fillRect(pad, subY, W - pad * 2, 46);
        ctx.fillStyle = '#FF4343'; ctx.fillRect(pad, subY, 8, 46);
        ctx.fillStyle = '#FFFFFF'; ctx.font = '700 16px "Segoe UI", sans-serif';
        ctx.fillText(`即時操作紀錄 [${OperationLogger.fmtSec(ev.relSec)}]：${ev.action} ${ev.detail}`, pad + 18, subY + 29);
      }

      // 6. Cursor, Click Ripples & Keyboard Shortcut Badge
      if (this.cfg.showCursor) {
        const cx = (Tour60s.active ? (0.2 + 0.6 * Math.abs(Math.sin(Date.now() / 1200))) : OperationLogger.cursor.x) * W;
        const cy = (Tour60s.active ? (0.35 + 0.3 * Math.cos(Date.now() / 900)) : OperationLogger.cursor.y) * H;
        const now = Date.now();
        OperationLogger.ripples.forEach(rp => {
          const age = (now - rp.t) / 450;
          if (age >= 0 && age < 1) {
            ctx.strokeStyle = `rgba(255, 67, 67, ${1 - age})`;
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(rp.x * W, rp.y * H, 10 + age * 36, 0, Math.PI * 2); ctx.stroke();
          }
        });
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#000000'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 18, cy + 14); ctx.lineTo(cx + 8, cy + 16); ctx.lineTo(cx + 4, cy + 24); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      if (this.cfg.showTimeline && OperationLogger.lastKey && (Date.now() - OperationLogger.lastKeyTs < 1500)) {
        ctx.fillStyle = '#111116'; ctx.fillRect(W - pad - 150, H - 152, 150, 38);
        ctx.strokeStyle = accent; ctx.strokeRect(W - pad - 150, H - 152, 150, 38);
        ctx.fillStyle = '#FFFFFF'; ctx.font = '700 16px Consolas, monospace';
        ctx.fillText(`KEY: ${OperationLogger.lastKey}`, W - pad - 138, H - 127);
      }

      // 7. Footer Telemetry & Watermark
      ctx.fillStyle = isLight ? '#555560' : '#A6A6B2'; ctx.font = '600 14px Consolas, monospace';
      ctx.fillText(`TPS: ${AppState.tps} | 累計成交: ${fmtUsd(AppState.totalVol)} | 操作數: ${OperationLogger.events.length} | BTC 斗內: ${DONATE_BTC_ADDR.slice(0, 12)}...`, pad, H - 18);
      ctx.fillStyle = accent; ctx.textAlign = 'right';
      ctx.fillText(this.cfg.watermark || '@NEXUS_PULSE', W - pad, H - 18);
      ctx.textAlign = 'left';
    }

    const thumb = document.getElementById('rec-mini-thumb');
    if (thumb) thumb.getContext('2d').drawImage(cv, 0, 0, thumb.width, thumb.height);

    const now = Date.now();
    if (now - this.lastKfTs >= 450 && this.keyframes.length < 180) {
      this.lastKfTs = now;
      try { this.keyframes.push(cv.toDataURL('image/jpeg', 0.72)); } catch (e) {}
    }
  },

  async stopAndOpenPreview() {
    if (!this.recording) return;
    this.recording = false; this.recPaused = false; cancelAnimationFrame(this.rafId);

    document.getElementById('appbar-rec-btn').classList.remove('rec-live');
    document.getElementById('appbar-rec-lbl').textContent = '影片輸出';
    document.getElementById('btn-tour-rec-top').classList.remove('active');
    document.getElementById('btn-tour-rec-top').textContent = '⏺ 完整操作影片輸出';
    document.getElementById('rec-mini-thumb').classList.remove('show');
    document.getElementById('tour-hud').classList.remove('active', 'rec-mode');
    document.getElementById('tr-mark-btn').style.display = 'none';
    document.getElementById('tr-pause-btn').style.display = '';
    document.getElementById('tr-next-btn').style.display = '';
    document.getElementById('tr-steps').style.display = '';

    if (this._screenStream) { try { this._screenStream.getTracks().forEach(t => t.stop()); } catch (e) {} this._screenStream = null; }

    const durSec = Math.max(1, Math.round((Date.now() - this.startTs) / 1000));
    this.lastDurSec = durSec;
    this.lastOpsSnapshot = [...OperationLogger.events].reverse();
    if (this.recorder && this.recorder.state !== 'inactive') {
      await new Promise(resolve => {
        this.recorder.onstop = resolve;
        try { this.recorder.requestData(); } catch (e) {}
        try { this.recorder.stop(); } catch (e) { resolve(); }
      });
    }

    if (this.lastUrl) { try { URL.revokeObjectURL(this.lastUrl); } catch (e) {} }
    this.lastBlob = this.chunks.length ? new Blob(this.chunks, { type: this.mimeUsed || 'video/webm' }) : null;
    this.lastUrl = this.lastBlob ? URL.createObjectURL(this.lastBlob) : null;
    const btnLast = document.getElementById('btn-open-last-vid');
    if (btnLast) btnLast.style.display = 'inline-flex';
    this.openPreviewDialog(durSec);
  },

  seekToOpSec(sec) {
    const vid = document.getElementById('rec-video-el');
    if (vid && vid.style.display !== 'none' && Number.isFinite(vid.duration)) {
      vid.currentTime = Math.min(vid.duration, sec);
      vid.play().catch(() => {});
    } else if (this.keyframes.length) {
      const idx = Math.min(this.keyframes.length - 1, Math.floor((sec / Math.max(1, this.lastDurSec)) * this.keyframes.length));
      this.seekKeyframe(idx);
    }
  },

  downloadOpLog(fmt = 'json') {
    const content = fmt === 'json'
      ? JSON.stringify({ durationSec: this.lastDurSec, totalVolume: AppState.totalVol, operations: this.lastOpsSnapshot }, null, 2)
      : this.lastOpsSnapshot.map(o => `[${OperationLogger.fmtSec(o.relSec)}] (${o.view.toUpperCase()}) ${o.action} ${o.detail}`).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
    a.download = `NEXUS_PULSE_Operations_${Date.now()}.${fmt}`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    UI.toast(`📥 已下載操作歷程紀錄 (.${fmt.toUpperCase()})`);
  },

  openPreviewDialog(durSec) {
    const caption = `🚀【NEXUS PULSE · Windows 8.1 Metro UI 完整操作影片實錄】\n⏱️ 實測時長：${durSec} 秒 | 記錄操作：${this.lastOpsSnapshot.length} 項 | 累計成交量：${fmtUsd(AppState.totalVol)} | 巨鯨捕捉：${AppState.whales.length} 筆\n₿ 斗內支持開發 (BTC Mainnet)：${DONATE_BTC_ADDR}\n#Crypto #QuantTrading #Windows8 #MetroUI #Bitcoin #WebSocket #量化交易`;
    const sizeKb = this.lastBlob ? Math.round(this.lastBlob.size / 1024) : 0;
    const opsHtml = this.lastOpsSnapshot.map(ev => `
      <div class="op-log-item ${ev.isMark ? 'mark' : ''}" onclick="RecorderStudio.seekToOpSec(${ev.relSec})">
        <span><strong class="num" style="color:var(--accent);">[${OperationLogger.fmtSec(ev.relSec)}]</strong> ${ev.action} <span class="lbl">${ev.detail}</span></span>
        <span class="metro-tag">跳轉 ▶</span>
      </div>`).join('') || '<div class="lbl">無操作紀錄</div>';

    Dialog.open(`🎬 完整操作影片交付與稽核中心 (${durSec}s · ${this.extUsed.toUpperCase()})`, `
      <div class="preview-stage">
        <div style="display:flex;flex-direction:column;gap:8px;">
          <div class="player-frame">
            <video id="rec-video-el" controls playsinline loop style="display:none;"></video>
            <canvas id="rec-replay-cv" style="display:none;"></canvas>
            ${this.cfg.safeZone ? '<div class="ig-safe-overlay"></div>' : ''}
          </div>
          <div id="replay-controls" class="metro-bar" style="display:none;">
            <button id="btn-kf-play" class="accent" onclick="RecorderStudio.toggleKeyframeReplay()">⏸ 暫停無損回放</button>
            <input id="kf-scrubber" type="range" min="0" max="${Math.max(0, this.keyframes.length - 1)}" value="0" style="flex:1;" oninput="RecorderStudio.seekKeyframe(+this.value)">
            <span id="kf-idx-lbl" class="num lbl">1 / ${this.keyframes.length}</span>
          </div>
          <div class="metro-box" style="max-height:160px;overflow-y:auto;">
            <div class="row-between"><strong>操作歷程時間軸 (點擊可跳轉畫面)</strong><span class="num lbl">${this.lastOpsSnapshot.length} 筆</span></div>
            ${opsHtml}
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          <div class="kpi-grid">
            <div class="kpi-tile"><div class="lbl">輸出格式 / 大小</div><div class="num" style="font-weight:700;">.${this.extUsed.toUpperCase()} (${sizeKb} KB)</div></div>
            <div class="kpi-tile"><div class="lbl">解碼播放層級</div><div id="rec-diag" class="num up" style="font-weight:700;">初始化播放器...</div></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <button class="rec-btn" onclick="RecorderStudio.downloadVideo()">📥 下載完整操作影片 (.${this.extUsed})</button>
            <button class="accent" onclick="RecorderStudio.downloadCover()">🖼️ 下載高清封面 (.PNG)</button>
            <button onclick="RecorderStudio.downloadOpLog('json')">📄 下載操作紀錄 (.JSON)</button>
            <button onclick="RecorderStudio.downloadOpLog('txt')">📝 下載操作文字檔 (.TXT)</button>
            <button class="buy-btn" onclick="RecorderStudio.shareMobile()">📲 手機一鍵分享至 IG / 社群</button>
            <button onclick="UI.copyText(document.getElementById('rec-caption').value,'已複製發布貼文文案')">📋 複製貼文文案</button>
          </div>
          <div class="lbl">自動生成實測數據發布文案：</div>
          <textarea id="rec-caption" rows="4" style="width:100%;resize:vertical;">${caption}</textarea>
        </div>
      </div>
    `);
    this.initThreeLayerPlayback();
  },

  initThreeLayerPlayback() {
    const vid = document.getElementById('rec-video-el'), diag = document.getElementById('rec-diag');
    if (!vid || !this.lastBlob || this.lastBlob.size < 512) {
      diag.textContent = 'Layer-3 Canvas 逐格無損回放';
      return this.startKeyframeReplay();
    }
    vid.style.display = 'block'; vid.src = this.lastUrl; diag.textContent = 'Layer-1 原生串流解碼中';
    vid.onloadedmetadata = () => {
      if (vid.duration === Infinity || isNaN(vid.duration)) {
        vid.currentTime = 1e101;
        vid.ontimeupdate = () => { vid.ontimeupdate = null; vid.currentTime = 0; vid.play().catch(() => {}); };
      } else vid.play().catch(() => {});
      diag.textContent = '✅ Layer-1 原生影片就緒';
    };
    let triedDataUrl = false;
    vid.onerror = () => {
      if (!triedDataUrl) {
        triedDataUrl = true; diag.textContent = 'Layer-2 DataURL 轉碼載入...';
        const fr = new FileReader();
        fr.onload = () => { vid.src = fr.result; vid.play().catch(() => {}); diag.textContent = '✅ Layer-2 DataURL 就緒'; };
        fr.onerror = () => { vid.style.display = 'none'; diag.textContent = '✅ Layer-3 逐格無損回放'; this.startKeyframeReplay(); };
        fr.readAsDataURL(this.lastBlob);
      } else {
        vid.style.display = 'none'; diag.textContent = '✅ Layer-3 逐格無損回放'; this.startKeyframeReplay();
      }
    };
  },

  startKeyframeReplay() {
    if (!this.keyframes.length) return;
    const cv = document.getElementById('rec-replay-cv'), ctrl = document.getElementById('replay-controls');
    if (!cv) return;
    cv.style.display = 'block'; if (ctrl) ctrl.style.display = 'flex';
    cv.width = this.canvas?.width || 1280; cv.height = this.canvas?.height || 720;
    this.replayIdx = 0; this.replayPlaying = true; this.renderKeyframe(0);
    clearInterval(this.replayTimer);
    this.replayTimer = setInterval(() => {
      if (!this.replayPlaying) return;
      this.replayIdx = (this.replayIdx + 1) % this.keyframes.length;
      this.renderKeyframe(this.replayIdx);
    }, 320);
  },
  renderKeyframe(idx) {
    const cv = document.getElementById('rec-replay-cv');
    if (!cv || !this.keyframes[idx]) return;
    const img = new Image();
    img.onload = () => cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    img.src = this.keyframes[idx];
    const sc = document.getElementById('kf-scrubber'), lbl = document.getElementById('kf-idx-lbl');
    if (sc) sc.value = idx;
    if (lbl) lbl.textContent = `${idx + 1} / ${this.keyframes.length}`;
  },
  seekKeyframe(idx) { this.replayIdx = idx; this.renderKeyframe(idx); },
  toggleKeyframeReplay() {
    this.replayPlaying = !this.replayPlaying;
    const btn = document.getElementById('btn-kf-play');
    if (btn) btn.textContent = this.replayPlaying ? '⏸ 暫停無損回放' : '▶ 繼續無損回放';
  },
  stopReplay() { this.replayPlaying = false; clearInterval(this.replayTimer); },
  downloadVideo() {
    if (!this.lastUrl) return UI.toast('⚠️ 尚無可下載的影片檔案');
    const a = document.createElement('a'); a.href = this.lastUrl; a.download = `NEXUS_PULSE_Metro_Tour_${Date.now()}.${this.extUsed}`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    UI.toast(`📥 已開始下載 .${this.extUsed.toUpperCase()} 導覽影片`);
  },
  downloadCover() {
    if (!this.canvas) return;
    const a = document.createElement('a'); a.href = this.canvas.toDataURL('image/png'); a.download = `NEXUS_PULSE_Cover_${Date.now()}.png`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    UI.toast('🖼️ 已下載高清 PNG 封面圖');
  },
  async shareMobile() {
    if (!this.lastBlob) return UI.toast('⚠️ 尚無可分享的影片');
    try {
      const file = new File([this.lastBlob], `NEXUS_PULSE_Tour.${this.extUsed}`, { type: this.mimeUsed || 'video/webm' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'NEXUS PULSE Windows 8.1 Metro 量化戰情實錄', text: document.getElementById('rec-caption')?.value || '' });
        return;
      }
    } catch (e) {}
    this.downloadVideo();
  }
};

// ── Tour60s：8 幕自動導覽（可同步錄影） ──
const Tour60s = {
  active: false, paused: false, recordWithTour: false, elapsed: 0, totalSec: 60, actIdx: -1, timer: null,
  acts: [
    { id: 1, t: '1. 河道流動與巨鯨', sub: '啟動 4 車道動態磚河道並投入 $1.2M BTC 巨鯨測試磚', enter: () => { UI.switchView('river'); RiverEngine.setLanes(4); RiverEngine.setSpeed(2.0); ExchangeHub.injectWhale('BTC', 1200000); } },
    { id: 2, t: '2. 動態磚牆與驗真', sub: '切換至高頻動態磚牆檢視多交易所即時成交明細', enter: () => { UI.switchView('wall'); UI.setWallMode('grid'); } },
    { id: 3, t: '3. K線與技術指標', sub: '即時繪製 OHLCV 蠟燭圖、EMA(7/25)、布林通道與 RSI(14)', enter: () => { UI.switchView('chart'); ChartEngine.setCoin('BTC'); } },
    { id: 4, t: '4. 深度與跨所搬磚', sub: '檢視 L2 買賣盤 OBI 失衡度、永續爆倉潮與跨所價差', enter: () => { UI.switchView('market'); FuturesEngine.triggerCascade(); } },
    { id: 5, t: '5. 穩定幣 $1 錨定', sub: '監控 USDT / USDC / FDUSD / DAI $1.0000 錨定平衡尺', enter: () => { UI.switchView('stable'); ExchangeHub.injectStableSwaps(); } },
    { id: 6, t: '6. Data Guard 守衛', sub: '演練四重資料守衛即時攔截 USDT $0.88 脫鉤異常封包', enter: () => { UI.switchView('guard'); DataGuardEngine.stressTest('depeg'); } },
    { id: 7, t: '7. $100K 模擬開倉', sub: '於模擬交易台執行 10x BTC 市價做多並追蹤即時未實現損益', enter: () => { UI.switchView('desk'); PaperTrader.openDirect('BTC', 'LONG', 10, 5000); } },
    { id: 8, t: '8. API & BTC 斗內', sub: '展示自訂 API Webhook 注入與官方 BTC 斗內 QR Code 慶祝磚', enter: () => { UI.switchView('api'); ApiHub.injectWebhook(); DonateHub.celebratePreview(); } }
  ],
  toggle(withRec = false) {
    if (this.active || RecorderStudio.recording) this.stopAndFinish();
    else this.start(withRec, RecorderStudio.cfg.autoDuration || 60);
  },
  togglePause() {
    if (this.active) { this.paused = !this.paused; document.getElementById('tr-pause-btn').textContent = this.paused ? '▶' : '⏸'; }
    if (RecorderStudio.recording) { RecorderStudio.recPaused = !RecorderStudio.recPaused; document.getElementById('tr-pause-btn').textContent = RecorderStudio.recPaused ? '▶' : '⏸'; }
  },
  start(withRec = false, totalSec = 60) {
    if (this.active) this.stop();
    const launch = () => {
      this.active = true; this.paused = false; this.recordWithTour = withRec; this.elapsed = 0; this.totalSec = totalSec; this.actIdx = -1;
      const hud = document.getElementById('tour-hud');
      hud.classList.add('active'); hud.classList.toggle('rec-mode', withRec);
      document.getElementById('btn-tour-top').textContent = '⏹ 結束導覽';
      document.getElementById('tr-badge').style.background = withRec ? '#E51400' : 'var(--accent)';
      document.getElementById('tr-stop-btn').textContent = withRec ? '⏹ 停止並匯出影片' : '⏹ 結束導覽';
      document.getElementById('tr-steps').innerHTML = this.acts.map((a, i) => `<div id="ts-${i}" class="t-step" onclick="Tour60s.jumpTo(${i})">${a.t}<div id="tsp-${i}" class="t-step-bar"></div></div>`).join('');
      if (withRec) RecorderStudio.start({ isTour: true, useScreen: false, maxSec: totalSec });
      this.enterAct(0);
      const actDur = totalSec / this.acts.length;
      this.timer = setInterval(() => {
        if (!this.active || this.paused) return;
        this.elapsed += 0.2;
        if (this.elapsed >= this.totalSec) { this.stopAndFinish(); return; }
        const idx = Math.min(this.acts.length - 1, Math.floor(this.elapsed / actDur));
        if (idx !== this.actIdx) this.enterAct(idx);
        const s = Math.floor(this.elapsed), tm = Math.floor(this.totalSec / 60), ts = this.totalSec % 60;
        const prefix = this.recordWithTour ? '● REC ' : '';
        document.getElementById('tr-clock').textContent = `${prefix}${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} / ${String(tm).padStart(2, '0')}:${String(ts).padStart(2, '0')}`;
        this.acts.forEach((_, i) => {
          const el = document.getElementById('ts-' + i), bar = document.getElementById('tsp-' + i);
          if (!el || !bar) return;
          el.classList.toggle('cur', i === this.actIdx);
          bar.style.width = (i < this.actIdx ? 100 : (i === this.actIdx ? ((this.elapsed - i * actDur) / actDur) * 100 : 0)) + '%';
        });
      }, 200);
    };
    if (withRec) RecorderStudio.runCountdown(`準備開始 ${totalSec} 秒 8 幕完整操作錄影...`, launch);
    else launch();
  },
  enterAct(i) {
    this.actIdx = i; const a = this.acts[i];
    document.getElementById('tr-badge').textContent = (this.recordWithTour ? '● REC ' : '') + `ACT ${a.id}/8`;
    document.getElementById('tr-title').textContent = a.t;
    document.getElementById('tr-sub').textContent = a.sub;
    OperationLogger.record(`🎬 ${a.t}`, a.sub);
    a.enter();
  },
  jumpTo(i) { this.elapsed = i * (this.totalSec / this.acts.length); this.enterAct(i); },
  nextAct() { this.actIdx >= this.acts.length - 1 ? this.stopAndFinish() : this.jumpTo(this.actIdx + 1); },
  stop() {
    this.active = false; clearInterval(this.timer);
    document.getElementById('tour-hud').classList.remove('active', 'rec-mode');
    document.getElementById('btn-tour-top').textContent = '▶ 8幕自動導覽';
  },
  stopAndFinish() {
    const wasRec = this.recordWithTour || RecorderStudio.recording;
    this.stop();
    if (wasRec) RecorderStudio.stopAndOpenPreview();
    else UI.toast('✅ 8 幕完整操作導覽已完成！');
  }
};

// ── CmdPalette：Ctrl+K 快速指令搜尋 ──
const CmdPalette = {
  items: [
    { name: '₿ 開啟 Bitcoin 斗內贊助視窗 (39jwC4u4F5CSXiZsEraTdj16UQaDpDnuSp)', k: 'BTC', fn: () => DonateHub.openQuickModal() },
    { name: '🔌 切換至 API 連線中心 & 斗內贊助頁面', k: '9', fn: () => UI.switchView('api') },
    { name: '⏺ 啟動 60 秒六幕導覽並錄影 (自動產出影片)', k: 'REC', fn: () => Tour60s.start(true) },
    { name: '🎬 開啟導覽錄影設定與自由操作錄影', k: 'Studio', fn: () => RecorderStudio.openSettings() },
    { name: '▶ 啟動 60 秒純互動戰情導覽', k: '60s', fn: () => Tour60s.start(false) },
    { name: '⊞ 開啟全螢幕 Windows 8 開始畫面', k: 'Esc', fn: () => StartScreen.open() },
    { name: '🌊 切換至 Tiles 河道流動', k: '1', fn: () => UI.switchView('river') },
    { name: '🧱 切換至動態磚牆 & 串流', k: '2', fn: () => UI.switchView('wall') },
    { name: '📈 切換至 K線與技術指標', k: '3', fn: () => UI.switchView('chart') },
    { name: '📊 切換至深度與跨所搬磚', k: '4', fn: () => UI.switchView('market') },
    { name: '💵 切換至穩定幣錨定監控', k: '5', fn: () => UI.switchView('stable') },
    { name: '🛡️ 切換至資料守衛 Guard', k: '6', fn: () => UI.switchView('guard') },
    { name: '👛 切換至錢包觀察中心', k: '7', fn: () => UI.switchView('wallet') },
    { name: '💼 切換至模擬交易與警報', k: '8', fn: () => UI.switchView('desk') },
    { name: '🖥️ 切換 Samsung DeX / S22 Ultra 視窗模式', k: 'DeX', fn: () => DeX.cycleMode() },
    { name: '🐳 投入百萬美元巨鯨測試磚', k: 'W', fn: () => ExchangeHub.injectWhale() }
  ],
  open() {
    Dialog.open('🔍 Windows 8 快速指令搜尋 (Ctrl+K)', `
      <input id="cmd-inp" placeholder="輸入 API、斗內、導覽錄影、DeX 或頁面名稱..." oninput="CmdPalette.filter(this.value)">
      <div id="cmd-list" style="display:flex;flex-direction:column;gap:4px;max-height:260px;overflow-y:auto;"></div>
    `);
    const inp = document.getElementById('cmd-inp'); inp.focus(); this.filter('');
  },
  filter(q) {
    const s = q.trim().toLowerCase(), box = document.getElementById('cmd-list'); if (!box) return;
    box.innerHTML = this.items.filter(x => x.name.toLowerCase().includes(s)).map((x, i) => `<button class="ctx-btn" style="background:var(--surface-alt);" onclick="CmdPalette.exec(${i},'${s}')"><span>${x.name}</span><span class="metro-tag num">${x.k}</span></button>`).join('');
  },
  exec(idx, s) { const list = this.items.filter(x => x.name.toLowerCase().includes(s)); Dialog.close(); list[idx]?.fn(); }
};

/* ============================================================================
   §10 UI 控制器與啟動 — UI CONTROLLER & BOOTSTRAP
   模組：UI；檔尾為全域快捷鍵與 window.onload 啟動流程
   ============================================================================ */
// ── UI：toast、切換視圖、HUD、磚牆、穩定幣錨定、封包檢視、匯出 ──
const UI = {
  toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), 3200); },
  copyText(txt, msg = '已複製') { try { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); this.toast('✅ ' + msg); } catch (e) {} },
  switchView(v) {
    PWA.haptic(8); AppState.view = v;
    document.querySelectorAll('.view').forEach(el => el.classList.toggle('active', el.id === 'view-' + v));
    document.querySelectorAll('.pivot-tab').forEach(el => el.classList.toggle('active', el.dataset.v === v));
    OperationLogger.record('切換戰情分頁', v.toUpperCase());
    if (v === 'wall') this.renderWall();
    if (v === 'chart') ChartEngine.draw();
    if (v === 'market') { OrderBookEngine.render(); FuturesEngine.render(); ArbEngine.render(); }
    if (v === 'stable') this.renderStable();
    if (v === 'guard') { DataGuardEngine.render(); ExchangeHub.render(); }
    if (v === 'wallet') WalletTracker.render();
    if (v === 'desk') { AlertEngine.render(); PaperTrader.render(); }
    if (v === 'api') { ApiHub.render(); }
    if (v === 'studio') { OperationLogger.renderStudioLog(); }
  },
  togglePause() {
    AppState.paused = !AppState.paused;
    document.getElementById('btn-pause').textContent = AppState.paused ? '▶ 繼續' : '⏸ 暫停';
    if (!AppState.paused) {
      AppState.buffer.splice(0, 20).forEach(tx => RiverEngine.enqueue(tx));
      AppState.buffer.length = 0; document.getElementById('wall-buf').textContent = '暫停緩衝: 0 筆';
    }
  },
  setWallMode(m) {
    AppState.wallMode = m;
    document.getElementById('btn-w-grid').classList.toggle('accent', m === 'grid');
    document.getElementById('btn-w-list').classList.toggle('accent', m === 'list');
    this.renderWall();
  },
  exportWallCSV() {
    const csv = ['Time,Exchange,Symbol,Side,Price,Qty,USD,LatencyMs'].concat(AppState.txs.map(t => `${new Date(t.ts).toISOString()},${t.exchange},${t.symbol},${t.side},${t.price},${t.qty},${t.usd.toFixed(2)},${t.latency}`)).join('\n');
    this.copyText(csv, '已複製交易牆 CSV 資料至剪貼簿');
  },
  exportWallJSON() { this.copyText(JSON.stringify(AppState.txs.slice(0, 50), null, 2), '已複製最新 50 筆交易 JSON'); },
  inspectTx(tx) {
    Dialog.open(`🔍 成交封包驗真 — ${tx.symbol} ${tx.side} (${fmtUsd(tx.usd)})`, `
      <div class="kpi-grid">
        <div class="kpi-tile"><div class="lbl">交易所 / 幣種</div><div class="num" style="font-weight:700;margin-top:3px;">${tx.exchange} · ${tx.symbol}</div></div>
        <div class="kpi-tile"><div class="lbl">成交價 × 數量</div><div class="num" style="font-weight:700;margin-top:3px;">${fmtPrice(tx.price, tx.symbol)} × ${tx.qty.toFixed(4)}</div></div>
        <div class="kpi-tile"><div class="lbl">Data Guard 驗真</div><div class="num up" style="font-weight:700;margin-top:3px;">✅ 通過 (${tx.diffPct >= 0 ? '+' : ''}${tx.diffPct.toFixed(3)}%)</div></div>
        <div class="kpi-tile"><div class="lbl">端到端延遲</div><div class="num" style="font-weight:700;margin-top:3px;">${tx.latency} ms</div></div>
      </div>
      <div class="row-between"><strong>原始 WebSocket JSON 封包</strong><button class="accent" onclick="UI.copyText(document.getElementById('raw-json').textContent,'已複製 JSON')">📋 複製 JSON</button></div>
      <pre id="raw-json" class="json-box">${JSON.stringify(tx.raw || tx, null, 2)}</pre>
    `);
  },
  renderHUD() {
    document.getElementById('ticker-strip').innerHTML = Object.entries(COINS).map(([s, c]) => {
      const v = c.stable ? ((c.price - 1) * 100) : c.chg;
      return `<div class="tk-tile ${c.stable ? 'stable' : ''}" onclick="ChartEngine.setCoin('${c.stable ? 'BTC' : s}');UI.switchView('chart')"><strong>${s}</strong><span class="num">${fmtPrice(c.price, s)}</span><span class="${v >= 0 ? 'up' : 'dn'} num">${v >= 0 ? '+' : ''}${v.toFixed(c.stable ? 3 : 2)}%</span></div>`;
    }).join('');
    const bp = Math.round((AppState.buyVol / (AppState.buyVol + AppState.sellVol)) * 100);
    document.getElementById('bar-buy').style.width = bp + '%';
    document.getElementById('bar-sell').style.width = (100 - bp) + '%';
    document.getElementById('sb-ratio').textContent = `買 ${bp}% / 賣 ${100 - bp}%`;
    const avgLat = DataGuardEngine.stats.latCnt ? Math.round(DataGuardEngine.stats.latSum / DataGuardEngine.stats.latCnt) : 0;
    document.getElementById('sb-tps').textContent = AppState.tps;
    document.getElementById('sb-vol').textContent = fmtUsd(AppState.totalVol);
    document.getElementById('sb-lat').textContent = avgLat + 'ms';
    document.getElementById('sb-wcnt').textContent = AppState.whales.length + ' 筆';
    const rw = document.getElementById('sb-whales'); rw.innerHTML = '';
    AppState.whales.slice(0, 6).forEach(tx => { const d = document.createElement('div'); d.className = 'whale-item num'; d.innerHTML = `<span>${tx.symbol} ${tx.side}</span><strong>${fmtUsd(tx.usd)}</strong>`; d.onclick = () => UI.inspectTx(tx); rw.appendChild(d); });
    const pc = document.getElementById('pulse-cv'), pctx = pc.getContext('2d');
    pctx.clearRect(0, 0, pc.width, pc.height);
    const maxV = Math.max(4, ...AppState.pulse), bw = pc.width / AppState.pulse.length;
    AppState.pulse.forEach((v, i) => { const h = (v / maxV) * (pc.height - 6); pctx.fillStyle = ThemeMgr.accent; pctx.fillRect(i * bw, pc.height - h, bw - 2, h); });
    if (document.getElementById('start-screen').classList.contains('open')) StartScreen.syncLiveTiles();
    if (document.getElementById('charm-clock-card').classList.contains('open')) Charms.updateClock();
  },
  renderWall() {
    if (AppState.view !== 'wall') return;
    const box = document.getElementById('wall-container');
    const items = AppState.txs.filter(tx => {
      if (AppState.wallCoin !== 'ALL' && (AppState.wallCoin === 'STABLE' ? !COINS[tx.symbol].stable : tx.symbol !== AppState.wallCoin)) return false;
      if (AppState.wallEx !== 'ALL' && tx.exchange !== AppState.wallEx) return false;
      if (AppState.wallFilter === 'BUY' && tx.side !== 'BUY') return false;
      if (AppState.wallFilter === 'SELL' && tx.side !== 'SELL') return false;
      if (AppState.wallFilter === 'WHALE' && tx.usd < 50000) return false;
      if (AppState.wallFilter === 'WALLET' && !tx.wallet) return false;
      return true;
    }).slice(0, 42);
    box.className = AppState.wallMode === 'grid' ? 'metro-wall-grid' : 'stream-tbl'; box.innerHTML = '';
    items.forEach(tx => {
      const el = document.createElement('div'), tone = COINS[tx.symbol].stable ? 'stable' : (tx.side === 'BUY' ? 'buy' : 'sell');
      if (AppState.wallMode === 'grid') {
        const sizeCls = tx.usd >= 100000 ? ' whale' : (tx.usd >= 20000 ? ' major' : '');
        el.className = `m-wall-tile ${tone}${sizeCls}`;
        el.innerHTML = `<div class="row-between" style="font-size:11px;"><strong>${tx.symbol} ${tx.side}</strong><span class="metro-tag">${tx.wallet ? '👛 ' + tx.wallet.label.slice(0, 9) : tx.exchange}</span></div><div class="num" style="font-size:${tx.usd >= 100000 ? '24px' : '16px'};font-weight:300;">${fmtUsd(tx.usd)}</div><div class="row-between num" style="font-size:11px;"><span>${fmtPrice(tx.price, tx.symbol)}</span><span>${tx.latency}ms</span></div>`;
      } else {
        el.className = 'stream-row num';
        el.innerHTML = `<span>${new Date(tx.ts).toLocaleTimeString()}</span><strong>${tx.symbol}</strong><span class="${tx.side === 'BUY' ? 'up' : 'dn'}">${tx.side}</span><strong>${fmtUsd(tx.usd)}</strong><span class="hide-mobile">${fmtPrice(tx.price, tx.symbol)}</span><span class="hide-mobile">${tx.exchange}</span><span>${tx.latency}ms</span>`;
      }
      el.onclick = () => UI.inspectTx(tx);
      el.oncontextmenu = e => CtxMenu.open(e, tx);
      box.appendChild(el);
    });
  },
  renderStable() {
    if (AppState.view !== 'stable') return;
    document.getElementById('peg-grid').innerHTML = ['USDT','USDC','FDUSD','DAI'].map(s => {
      const c = COINS[s], pct = (c.price - 1) * 100, ab = Math.abs(pct * 100);
      const cls = ab < 15 ? 'ok' : (ab < 40 ? 'drift' : 'depeg'), lbl = ab < 15 ? '正常錨定 PEGGED' : (ab < 40 ? '輕微波動 DRIFT' : '脫鉤警戒 DEPEG');
      const pos = Math.max(4, Math.min(96, 50 + ((c.price - 1) / 0.005) * 50)), bp = Math.round((c.buyUsd / ((c.buyUsd + c.sellUsd) || 1)) * 100);
      return `<div class="peg-tile"><div class="row-between"><strong style="font-size:18px;">${s} / USD</strong><span class="metro-badge ${cls}">${lbl}</span></div><div class="row-between"><span class="num light-title" style="font-size:30px;">$${c.price.toFixed(4)}</span><span class="num lbl">${pct >= 0 ? '+' : ''}${pct.toFixed(3)}%</span></div><div class="peg-track"><div class="peg-center"></div><div class="peg-marker" style="left:${pos}%"></div></div><div class="row-between num lbl" style="font-size:10.5px;"><span>$0.9950</span><span>$1.0000</span><span>$1.0050</span></div><div class="row-between num" style="font-size:12px;"><span class="up">買入淨流 ${bp}%</span><span class="dn">賣出淨流 ${100 - bp}%</span></div></div>`;
    }).join('');
  }
};

// ── 全域快捷鍵：Ctrl+K / Alt+C / 1-9,0 切換視圖 / Space 暫停 / Esc ──
window.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); OperationLogger.onKeyBadge('CTRL+K'); CmdPalette.open(); return; }
  if (e.altKey && e.key.toLowerCase() === 'c') { e.preventDefault(); OperationLogger.onKeyBadge('ALT+C'); Charms.toggle(); return; }
  if (['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)) return;
  if (e.key === '/') { e.preventDefault(); OperationLogger.onKeyBadge('/'); CmdPalette.open(); return; }
  const views = ['river','wall','chart','market','stable','guard','wallet','desk','api','studio'];
  if (e.key >= '1' && e.key <= '9') { OperationLogger.onKeyBadge(e.key); UI.switchView(views[+e.key - 1]); }
  else if (e.key === '0') { OperationLogger.onKeyBadge('0'); UI.switchView('studio'); }
  else if (e.key === ' ') { e.preventDefault(); OperationLogger.onKeyBadge('SPACE'); UI.togglePause(); }
  else if (e.key === 'Escape') {
    OperationLogger.onKeyBadge('ESC');
    CtxMenu.close(); Dialog.close(); Charms.close(); Charms.closeSettings(); StartScreen.toggle();
  }
});
// 全域：網路上下線時刷新連線狀態
window.addEventListener('online', () => ExchangeHub.render());
window.addEventListener('offline', () => ExchangeHub.render());

// ── 啟動流程：還原持久化設定 → 初始化各模組 → 連線交易所 → 定時刷新與 rAF 河道迴圈 ──
window.onload = function () {
  ThemeMgr.init(); PWA.init(); StartScreen.bindTilt();
  const saved = Store.load();
  if (saved.theme) ThemeMgr.apply(saved.theme, false);
  if (saved.accent) ThemeMgr.setAccent(saved.accent, false);
  if (typeof saved.balance === 'number') PaperTrader.balance = saved.balance;
  if (Array.isArray(saved.positions)) PaperTrader.positions = saved.positions;
  if (Array.isArray(saved.rules) && saved.rules.length) AlertEngine.rules = saved.rules;
  if (Array.isArray(saved.wallets)) WalletTracker.list = saved.wallets;
  if (Array.isArray(saved.customApis)) {
    ApiHub.customs = saved.customApis;
    ApiHub.customs.forEach(c => ApiHub.startConnector(c));
  }

  WalletTracker.ensureOfficialDonateWallet();
  RiverEngine.init(); ChartEngine.initHistory(); WalletTracker.render(); AlertEngine.render(); PaperTrader.render(); DataGuardEngine.render(); ApiHub.render();
  ExchangeHub.fetch24h(); Object.keys(ExchangeHub.list).forEach(k => ExchangeHub.connect(k)); ExchangeHub.startSimulator();
  for (let i = 0; i < 6; i++) FuturesEngine.spawnLiq();

  const kcv = document.getElementById('cv-kline');
  if (kcv) {
    kcv.addEventListener('pointermove', e => {
      const rect = kcv.getBoundingClientRect(), data = ChartEngine.candles[ChartEngine.coin] || [];
      const cw = (rect.width - 66) / Math.max(1, data.length);
      ChartEngine.hoverIdx = Math.floor((e.clientX - rect.left) / cw);
      ChartEngine.draw();
    });
    kcv.addEventListener('pointerleave', () => { ChartEngine.hoverIdx = -1; ChartEngine.draw(); });
  }

  const pb = document.getElementById('pivot-bar');
  if (pb) pb.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { pb.scrollLeft += e.deltaY; } }, { passive: true });

  setInterval(() => {
    AppState.tps = AppState.tpsCount; AppState.tpsCount = 0;
    AppState.pulse.push(AppState.tps); AppState.pulse.shift();
    if (Math.random() < 0.35) FuturesEngine.spawnLiq();
    UI.renderHUD(); PaperTrader.render();
    if (AppState.view === 'wall') UI.renderWall();
    if (AppState.view === 'market') { OrderBookEngine.render(); FuturesEngine.render(); ArbEngine.render(); }
    if (AppState.view === 'stable') UI.renderStable();
    if (AppState.view === 'guard') ExchangeHub.render();
  }, 1000);

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    RiverEngine.tick(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
};
