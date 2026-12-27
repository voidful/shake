# 資料來源與限制

## 怎麼看標籤

2026-12-27 查閱下列資料。[逐杯對照檔](data/menu-sources.json) 保留連結與適用範圍。時間是查閱日，無法保證今日庫存、配方或外送平台價格。

| 來源 | 對照範圍 |
| --- | --- |
| [可不可菜單](https://kebuke.com/menu/) | 熟成紅茶、胭脂紅茶、春芽冷露、白玉歐蕾的大杯標準熱量，以及北部及離島、其他地區、商場特規店三區牌價。金額是新台幣，不含另加配料。 |
| [先喝道四季春茶王](https://www.taotaotea.com.tw/pages/taiwan-spring-oolong)、[飲品](https://www.taotaotea.com.tw/pages/drinks) | 四季春茶王的大杯標準熱量與建議甜度冰量，另三款只對照品名。 |
| [萬波飲品](https://www.wanpotea.com/drink)、[得正飲品](https://dejeng.com/drinks/)、[迷客夏飲品](https://www.milksha.com/products.php) | 對照品名，動態頁可能需開啟 JavaScript。 |
| 清心福全 [烏龍綠茶](https://www.chingshin.tw/product/oolong-green-tea)、[梅子綠茶](https://www.chingshin.tw/product/plum-green-tea)、[優多綠茶](https://www.chingshin.tw/product/yogurt-green-tea) | 從官網搜尋索引對照品名，自動讀取可能受限。 |
| 麻古茶坊 [高山金萱茶](https://www.macutea.com.tw/news_detail.php?id=6755)、[楊枝甘露](https://www.macutea.com.tw/news_detail.php?id=4612)、[葡萄系列](https://www.macutea.com.tw/news_detail.php?id=9801) | 品牌曾公告的品名，可能已下架。 |
| [50嵐第三方菜單](https://madestudio.com.tw/zh/food/50lan-menu/)、[別名說明](https://madestudio.com.tw/zh/food/50lan-recommend/) | 四季春珍波椰大杯採北區和高雄區所列的價格區間。「1 號」是別稱。資料非品牌官網，仍標第三方估價。 |

## 原始資料

[生成器](scripts/generate_all_drinks.py) 以手錄清單加上隨機組合建成 [原始檔](data/drink-database.json)（2026-04-18）。舊版的驗證文字沒有逐筆來源可稽核。當前版本保留舊檔相容性，另由 [索引](data/finder-index.json) 區分手錄和模擬品項。

- 按品牌名、品名、杯型去重。13,500 列縮為 12,967 組。其中 206 組的模擬價格互異，顯示範圍，以高價篩選和排序。舊熱量值有衝突時也取較高值。
- 成本上限包含等於預算。分區牌價優先，其次為標示出處的第三方區間，其餘為原始估價。沒有選地區時用最高價，以免超出預算。單有品名來源不代表確認杯型、價格或配方。
- 「無糖估計」及熱量排序沿用舊檔的模擬值。官網標準杯資料另列。甜度、冰量只改變點單文字，不推算糖量、熱量或價格。品名關鍵字也無法證明飲料不含特定成分。
