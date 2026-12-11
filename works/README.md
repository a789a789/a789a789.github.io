# 作品資料夾

作品集首頁的「作品展示」會讀取這個資料夾下面的 `.md` 檔自動產生 Metro 磁貼。

## 新增一件作品

1. 在這個資料夾新增一個 `.md` 檔（檔名用英文小寫加連字號，例如 `my-project.md`）。
2. 把檔名加進 `index.json` 的 `files` 清單。
3. 推送到 GitHub 後，首頁就會自動出現這張磁貼。

## 檔案格式

```markdown
---
title: 作品名稱
tags: 標籤一, 標籤二
link: https://example.com
link_label: 按鈕文字
icon: box
order: 7
---

作品簡介（第一段會顯示在磁貼上）。

- 亮點一
- 亮點二
```

- `title`：磁貼標題（必填）
- `tags`：以逗號分隔的標籤，第一個是主標籤、其餘是次標籤
- `link`：磁貼連結（可省略，省略時只顯示文字）
- `link_label`：連結或文字標籤
- `icon`：磁貼圖示名稱（Windows8_UIKIT 的 data-ico 名稱，例如 map、win、device、chat、check、settings；省略時用 box）
- `order`：排序，數字越小越前面
- 內文支援粗體、連結、段落與 `-` 條列
