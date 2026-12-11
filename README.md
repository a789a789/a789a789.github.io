# 張廷愷 Ting-Kai Chang｜作品集

個人作品集網站，以 GitHub Pages 發布：https://a789a789.github.io/

## 內容

- `index.html` — 作品集首頁（關於、作品、經歷、證照、接案服務、聯絡方式）
- `works/` — 作品資料夾：首頁「作品展示」會讀取這裡的 `.md` 檔自動產生卡片，格式與新增方式見 `works/README.md`
- `trains/index.html` — 日系風台灣火車展示（互動圖鑑子頁），程式與圖片在 `trains/assets/`
- `.nojekyll` — 停用 Jekyll，直接發布靜態檔案

## 新增作品

在 `works/` 新增一個 `.md` 檔，並把檔名加進 `works/index.json` 的 `files` 清單，推送後首頁就會自動出現新卡片。

## 定位

測試／IT × AI：Garmin 產品測試實習經驗、資訊工程背景，專注產品測試、自動化與 AI 應用。

## 聯絡

- GitHub：https://github.com/a789a789
- PRO360：https://www.pro360.com.tw/service/235185
- Freelancer：https://www.freelancer.com/u/as753as753

## 設計

本站首頁以 [Windows8_UIKIT](https://github.com/a789a789/Windows8_UIKIT) 建置：Metro 磁貼、KPI 卡、Pivot 分頁與 Charms 側欄，支援深色／淺色與主題色切換。作品展示讀取 `works/` 資料夾的 Markdown 自動產生磁貼。
