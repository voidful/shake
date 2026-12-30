# 搖杯誌 SHAKE · 台灣手搖杯管家

[打開選杯頁](https://eric-lam.com/shake/) · [試找四季春](https://eric-lam.com/shake/?q=四季春#finder) · [資料來源與限制](SOURCES.md) · [AI 使用說明](SKILL.md)

輸入品牌或飲料，例如「50嵐 四季春」。選預算、甜度和冰量，再按「看結果」和「建立點單」。可用鍵盤從搜尋按 Enter 跳到結果，按 Esc 關閉點單。這只會產生文字，沒有下單功能。網址會保存搜尋與選項，分享前請留意查詢內容。

- **要確定牌價**可選「只看官網牌價」和地區。現有 4 款可不可大杯分區價格，未指定地區時按最高價篩選。例如搜尋「可不可 熟成紅茶」並填 40 元，網站會列出符合預算的地區。選擇實際購買地區就能保留其他條件看牌價。
- **要查品名**可選「有品名來源」。23 個品項附連結。有些只有官網品名、舊公告或第三方紀錄，價格仍標估價。標準杯熱量不可直接換算半糖或無糖。
- **想多看選項**可選「手錄品項」。原資料 300 筆品牌記錄共有 242 個不同名稱、13,500 列。網站預設列出生成器內明寫的 966 款，未逐一核對是否仍販售。另 12,001 款去重後的模擬組合僅在「含模擬組合」顯示，不能建立點單。

[技能說明](SKILL.md) · [網站原始檔](website) · [資料來源](SOURCES.md) · [測試](tests)

## 本機使用

在專案根目錄用 Python 3 開頁面。請勿直接雙擊 HTML。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

開啟 [本機網站](http://127.0.0.1:8000/website/)。也可用 Node.js 20 以上離線查詢，不需安裝套件。

```sh
node scripts/find.js 四季春 --budget 50 --source linked
node scripts/find.js 可不可 熟成紅茶 --source priced --region 北部及離島 --budget 40
node scripts/find.js --route milk --exclude --limit 3
node scripts/find.js --help
```

CLI 和網頁共用 [查詢程式](website/catalog.js)。結果含符合總數和前幾筆。空清單代表沒有符合條件的資料。錯誤的預算或地區會回傳狀態碼 2。

## 維護

編輯 [品名及分區來源](data/menu-sources.json) 時，附網址、查閱日、杯型及適用地區。若修改生成器的 `manual_menus`，請同步更新資料並執行 `python3 scripts/build_finder.py` 產生索引。驗證不會改寫資料。

```sh
python3 scripts/build_finder.py --check
node --test tests/*.test.js
```

GitHub Pages 原有流程會把 `data/` 複製到 `website/data/`。本機使用專案根目錄的 `data/`。

**English** · A Taiwan drink finder and offline agent skill. Start with a name and a price cap. Only entries marked 官網牌價 have a regional price from the brand. 估價 means an estimate. Ingredients, customizations and availability need store confirmation.
