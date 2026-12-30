# 做裝模擬器

流亡黯道（Path of Exile 1）3.30 的做裝模擬器，物品和詞綴都用台服用語。

## 功能

- 1,063 種底材、4,003 條詞綴，可以查每條詞綴的權重和機率
- 基本通貨、勢力崇高石、支配之玉、喚醒者之玉、破裂石、瓦爾寶珠、腐化祭壇
- 精髓、25 種化石、花園工藝、工藝台（含鎖詞綴）
- 紅王和藍王的異能固定詞綴、插槽和連線、藥劑附魔、星團珠寶
- 設定目標自動洗，模擬 200 次算平均花費
- 複製成 Path of Building 能匯入的文字

## 在自己電腦上開

網頁會讀取 JSON，直接點開 `index.html` 不行，要用本機伺服器：

```
cd site
python -m http.server 8000
```

然後打開 http://localhost:8000

## 檔案

| 檔案 | 用途 |
|---|---|
| `site/` | 網頁本體，不需要編譯 |
| `site/engine.js` | 做裝規則，瀏覽器和 Node 都能用 |
| `site/app.js` | 畫面 |
| `gen.py` | 從遊戲資料產生 `site/*.json` |
| `img.py` | 下載物品圖並拼成圖集 |
| `test.js`、`test6.js` | 規則測試，用 `node test.js` 執行 |
| `ui2.js` | 畫面測試，需要 Windows 版 Edge |

`gen.py` 和 `img.py` 需要另外下載的 RePoE 和市集資料，這裡沒有附。PoeCharm 的位置用環境變數 `POECHARM` 設定，預設是家目錄下的 `PoeCharm2`。

## 準確度

部分機率官方沒有公布，用的是社群數字或估計值，網頁最下方有逐項列出來源和未驗證的地方。

## 版權

這是玩家自製工具，和 Grinding Gear Games 沒有關係。物品圖片、名稱和詞綴文字的權利屬於 Grinding Gear Games。
