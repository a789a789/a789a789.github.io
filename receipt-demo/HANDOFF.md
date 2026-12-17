# 記帳本與日記本 Demo — AI 交接文件

> 作者：張廷愷 × 布布（Muse AI 助理）
> 線上 Demo：https://a789a789.github.io/receipt-demo/
> 這份文件是給下一個接手製作／維護的 AI 看的。先讀完再動手。

## 這是什麼

「記帳本與日記本」是作者張廷愷的私人記帳＋日記 App（真帳本不公開）。
這個 Demo 是它的公開展示版：版面、配色、元件順序、互動與真帳本 1:1 一樣，
但**資料全部虛構示範**，讓別人能體驗功能而不洩漏作者的真實帳目。

## 紅線（不可違反）

- **絕不放個資**：作者真實債務、金額、日記內容、社群帳號／貼文、電話、地址、身分證字號、銀行帳號，一律不得出現在 Demo。
- **不公開雇主**：報到前不得在公開頁面寫出作者的雇主名稱。
- **學歷不寫畢業**：作者大學為休學狀態，公開文案不得寫「畢業」。
- 真帳本維持不公開；Demo 只能用虛構種子資料（假帳號如 `@demo_user`）。
- 不得刪除 repo 根目錄的 Google Search Console 驗證檔 `googled68150341fc7b0f4.html`。
- 署名固定「作者：張廷愷 × 布布」；布布是 Muse AI 助理的名字。

## 檔案位置

| 位置 | 說明 |
|---|---|
| Repo `a789a789/a789a789.github.io` → `receipt-demo/index.html` | Demo 本體，單一自包含檔案（CSS/JS 內嵌） |
| Repo 同目錄 `receipt-demo/HANDOFF.md` | 本文件 |
| 本地 `workspace/receipt-demo-src/receipt-demo/index.html` | 本地來源，改這裡再推 |
| 本地 `workspace/receipt-demo-src/HANDOFF.md` | 本文件本地副本 |
| 首頁 `workspace/github-pages-portfolio-rewrite/` | 作品集首頁本地來源（Win8/WP8 風格） |

## 推送與驗證

1. 改本地 `workspace/receipt-demo-src/receipt-demo/index.html`（與 HANDOFF 同步）。
2. 用 GitHub connector 的 push-files 推到 `a789a789/a789a789.github.io` 的
   `receipt-demo/index.html`（及 `receipt-demo/HANDOFF.md`），只改必要檔案。
3. JS 改動先做語法檢查（抽出 `<script>` 用 `node --check`）。
4. 推前 grep 個資關鍵字確認乾淨（真實姓名以外的個資、雇主、真實金額、帳號）。
5. Pages 部署約 20–60 秒；驗證 https://a789a789.github.io/receipt-demo/ 回 200
   且含新版標記／署名，HANDOFF 連結可開啟。
6. 使用者已授權 GitHub publish 不必逐次確認（限 3 次，2026-12-18 起算；
   超過或不確定時先問作者）。

## 首頁作品磚

- 首頁作品群組第一個大磚（w8-wide）就是「記帳本與日記本 Demo」，
  連結 `receipt-demo/`，標「本站展示」。
- 靜態作品清單在首頁 repo 的 `assets/works.js` 的 `STATIC_WORKS`（第一筆），
  fallback 清單在 `works/receipt-demo.md`＋`works/index.json`（order 0），
  `index.html` 的 noscript 清單也有一列。
- **Cache-busting**：首頁 CSS/JS 引用帶 `?v=YYYYMMDD` 版本參數；
  改首頁資產時務必更新版本號，否則手機會吃舊快取看不到新磚。
- 渲染後有強制 demo 磚顯示的邏輯（防磁貼個人化設定藏磚），不要移除。

## Demo 規格（與真帳本一致）

### 整體框架
- 手機優先 Material Design 3（Material You），繁體中文。
- 底部固定導覽 5 分頁：總覽／記帳／債務／報告／日記，選中項 pill 指示器。
- 新增／編輯一律 bottom sheet（手機滑上、桌機置中 dialog），刪除兩段確認。
- 金額格式 `NT$ 1,234`，收入 `+`、支出 `-`，tabular-nums。
- Snackbar 回饋、區塊 stagger 進場、金額 count-up、prefers-reduced-motion 關動畫。

### 配色（MD3 薄荷／鼠尾草，淺色）
- primary `#2e6b4e`、primary-container `#b9e7cb`、secondary-container `#d3e8da`
- tertiary `#3e6570`、tertiary-container `#c1e8f1`
- 背景 `#f6f9f5`、surface 白、文字 `#171d19`、次要 `#5b665e`
- 語意色：收入綠、支出藍綠；紅 `#ba1a1a` 只給逾期／超支／刪除；
  amber 只給即將到期／接近預算／還款折線。
- 分類圓環 cat 色票：`#2e6b4e #3e6570 #6a9a7d #4a7c8c #8a9a5b #5b8a72 #7d8ca3 #95b8a2 #9c8a6d`

### 啟動動畫 splash
- 2/3 冰塊玻璃杯插條紋吸管，冰塊逐顆掉入、吸管插入、蘇打水瓶倒下冒泡、
  杯壁凝結水珠，約 3.2 秒，可點跳過，標題＋副標＋進度條。

### 五分頁
1. **總覽**：日期、收入/支出圓環 hero＋4 快速動作、今日收據列印機、還款提醒
   （1/3/7/14 天 chip）、本月預算上限（正常/接近80%/超支三態）、債務摘要、
   最近記帳 5 筆、本月收入來源圓環、本月花在哪圓環、最近日記 3 篇、
   我的社群卡、2FA 保護卡、Widget 示意。
2. **記帳**：月份切換、三欄收入/支出/結餘、印本月收據、搜尋、
   全部/支出/收入＋分類 chip、依日期分組列表、主 FAB 新增支出＋次 FAB 新增收入。
3. **債務**：總欠款 hero、逾期/最近到期、定期/非定期可點篩選、還款提醒、
   搜尋、狀態 chip、債務卡（還款進度條、分期第 X/共 N 期、剩 N 期、最後一期日）。
4. **報告**：結餘 hero＋儲蓄率、收入/支出/結餘/債務減少四 tile 含上月差異、
   近 6 個月收入支出長條＋還款 amber 折線、分類支出條＋預算對照、小結。
5. **日記**：篇數統計、最近日記收據、搜尋、來源 chip（全部/我的日記/IG/限動/Threads）
   ＋心情 chip、日記卡與假社群卡混合時間軸。

### 表單 sheets
- 支出 9 分類、收入 8 分類、債務 8 分類（含「借人錢」）與定期/非定期、
  週期/每期金額/總期數/已繳期數即時預覽、還款（記一期/全額還清/同時記支出/
  推進期數）、日記（心情 chip＋40 emoji 格）、預算逐分類上限、社群帳號。
- 新增支出/收入/還款/日記成功自動開收據 sheet；預算警告寫進收據頁尾。
- 資料存前端 state＋localStorage（key `receipt-demo-v3`），即時重算。

### 收據系統（核心特色）
- 列印機機身＋深色出紙洞＋滾輪＋電源/用紙燈；紙**尾部先出**
  （謝謝惠顧/條碼端先、標題最後），分段頓挫吐出，Web Audio 合成熱敏滋滋聲＋切紙聲。
- 紙面日式版式全繁中：剪線「沿此剪下」、店名、編號、經手布布、點線 leader 明細、
  雙線合計、謝謝惠顧、印花框、條碼、朱紅圓形印章。
- 拖撕：阻力、毛邊、紙屑、飄落、存根聯、撕紙聲、拉不夠彈回；撕下/重印/再印一張。
- 發 IG 面板：吐收據動畫（停 20 秒、總長約 25 秒、有音效）／靜態圖、
  貼文 4:5／限動 9:16、文案編輯複製、下載 PNG（Demo 不真分享）。
- 藍牙/USB 熱敏真印、鎖定/2FA/指紋在 Demo 只做介面模擬並標示 demo。

### 種子資料要求
全虛構，但要亮出所有條件式區塊：多分類收支、今日收支、近 6 個月趨勢、
逾期＋3 天內到期＋分期＋已還清債務、預算三態、今日日記、
假 IG/限動/Threads 貼文（含長文、讚/留言）。

## 維護注意

- 改版面先對照真帳本，不要簡化成通用記帳 App 外觀——作者曾判定簡化版「全部不一樣」。
- 圖示用 inline SVG（Lucide 風格），不用 emoji 當 UI 圖示（日記 emoji 標記除外）。
- 頁首標「Demo 示範資料・不含個人資料」，署名「作者：張廷愷 × 布布」不可移除。
- 完成後逐分頁目視檢查、驗證線上 200，再回報作者。
