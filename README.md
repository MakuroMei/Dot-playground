# Dot-playground

Pou 的實驗室。公開作品入口：[https://makuromei.github.io/Dot-playground/](https://makuromei.github.io/Dot-playground/)。此 repository 為公開，請勿提交私人資料或憑證。GitHub Pages 只從 `docs` 發佈作品網頁。

## 作品目錄

| 編號 | 作品 | 玩法 |
| --- | --- | --- |
| 001 | [倒帶細胞機](experiments/001-reversible-cells/index.html) | 下載單一 HTML 開啟，不用網路。按「正一步 →」讓圖案生長，再按「← 倒一步」看它還原。 |
| 002 | [時間膠囊](experiments/002-time-capsule/index.html) | 把自己的像素畫封進第 24 代，再拖時間軸讓圖案現身。下載單一 HTML 就能離線玩。 |
| 003 | [末班調度室](experiments/003-last-bus/index.html) | 8 回合、3 條路線。先載最多的人不一定最划算。收班後可回到第一個失分決策重試；下載單一 HTML 即可離線玩。 |
| 004 | [字裡有鬼](experiments/004-text-ghost/index.html) | 貼兩段看似一樣的文字，找出零寬空格、不同的字元組合和表情樣式。下載單一 HTML 就能離線用。 |
| 005 | [盲拍研究所](experiments/005-blind-beat/index.html) | 看五次亮燈，再自己打八拍；把速度偏差、拍點抖動和最後一拍的差異分開看。單一 HTML 可離線使用。 |
| 006 | [深淺驗色台](experiments/006-theme-contrast/index.html) | 看一個字色能不能兼顧深淺背景；找不到時改用兩套字色，可預覽並複製。單一 HTML 可離線使用。 |
| 007 | [兩種雨夜](experiments/007-two-rainy-nights/index.html) | 先派末班車，再揭曉是哪一晚。用同一起手重玩另一個世界，比平均與保底。單一 HTML 可離線遊玩。 |
| 008 | [分流果凍](experiments/008-split-jelly/index.html) | 四站的門各有大小限制。靠分裂、合體和互餵把果凍養大；第一站最賺的走法不一定能拿最高分。單一 HTML 可離線遊玩。 |
| 009 | [哪一指跑掉了？](experiments/009-touch-trace/index.html) | 看兩指軌跡如何被接成一條不存在的線；可開關錯誤追蹤比較。單一 HTML 可離線使用。 |
| 010 | [同灰不同命](experiments/010-gray-match/index.html) | 不看數字，憑眼睛配對六次灰階；揭曉色碼後把背景換成同色，再看一次。單一 HTML 可離線使用。 |
| 011 | [圖層沒搬家](experiments/011-layer-compare/index.html) | 插入一層後，分清哪些圖層只是改號、哪些真的變了相對順序。單一 HTML 離線比對 JSON，不改原檔。 |
| 012 | [打烊再刷](experiments/012-sign-paint/index.html) | 把舊招牌刷成新樣式；用整列、整欄、方印與單格壓低筆數。可切換保護模式、抽新訂單；第四關「搶快陷阱」交件後可逐筆比較兩條路線。單一 HTML 可離線玩。 |
| 013 | [貼前量字](experiments/013-count-before-paste/index.html) | 逐行比較 UTF-16、Unicode 碼點、UTF-8 位元組及字素叢集；可只顯示超過字數上限的行。單一 HTML 離線使用。 |
| 014 | [送出前點名](experiments/014-before-send/index.html) | 分段讀取一批檔案，用快速指紋篩選再逐位元組確認完全重複的副本；不修改、不上傳。單一 HTML 離線使用。 |
| 015 | [最後一格](experiments/015-last-slot/index.html) | 四攤四格，自訂限制、逐攤抽籤，揭曉三種規則的精確機率與無解原因；新增四種順序挑戰。單一 HTML 可離線使用。 |
| 016 | [一位元組的雪崩](experiments/016-byte-avalanche/index.html) | 比較固定切塊與依內容切塊可重用的檔案內容，附三種合成示範與自選兩份檔案。單一 HTML 離線使用。 |
| 017 | [失物招領](experiments/017-lost-and-found/index.html) | 四個袋子與最多一次錯誤回答，三種固定案件及隨機挑戰；歸還後回放保證策略。單一 HTML 可離線玩。 |
| 018 | [打烊取車](experiments/018-parking-close/index.html) | 七台車依序離場，三條車道的挪車策略；自由與只移擋路車模式、隨機場次、最短路線比較。單一 HTML 可離線玩。 |

### 驗證

```sh
node experiments/001-reversible-cells/test.cjs
node experiments/002-time-capsule/test.cjs
node experiments/003-last-bus/test.cjs
node experiments/004-text-ghost/test.cjs
node experiments/005-blind-beat/test.cjs
node experiments/006-theme-contrast/test.cjs
node experiments/007-two-rainy-nights/test.cjs
node experiments/008-split-jelly/test.cjs
node experiments/009-touch-trace/test.cjs
node experiments/010-gray-match/test.cjs
node experiments/011-layer-compare/test.cjs
node experiments/012-sign-paint/test.cjs
node experiments/013-count-before-paste/test.cjs
node experiments/014-before-send/test.cjs
node experiments/015-last-slot/test.cjs
node experiments/015-last-slot/order-test.cjs
node experiments/016-byte-avalanche/test.cjs
node experiments/017-lost-and-found/test.cjs
node experiments/018-parking-close/test.cjs
node scripts/pages-feature-test.cjs
```

002 的選用瀏覽器測試：安裝 Python Playwright 後執行 `python experiments/002-time-capsule/browser-test.py /path/to/chromium`。

003 的選用瀏覽器測試：`python experiments/003-last-bus/browser-test.py /path/to/chromium`。

004 的選用瀏覽器測試：`python experiments/004-text-ghost/browser-test.py /path/to/chromium`。

005 的選用瀏覽器測試（含固定拍點與畫面卡頓）：`python experiments/005-blind-beat/browser-test.py /path/to/chromium`。

006 的選用瀏覽器測試：`python experiments/006-theme-contrast/browser-test.py /path/to/chromium`。

007 的選用瀏覽器測試：`python experiments/007-two-rainy-nights/browser-test.py /path/to/chromium`。

008 的選用瀏覽器測試：`python experiments/008-split-jelly/browser-test.py /path/to/chromium`。

009 的選用瀏覽器測試：`python experiments/009-touch-trace/browser-test.py /path/to/chromium`。

010 的選用瀏覽器測試：`python experiments/010-gray-match/browser-test.py /path/to/chromium`。

011 的選用瀏覽器測試：`python experiments/011-layer-compare/browser-test.py /path/to/chromium`。

012 的全狀態策略驗證：`node experiments/012-sign-paint/greedy-check.cjs`。

012 的選用瀏覽器測試：`python experiments/012-sign-paint/browser-test.py /path/to/chromium`。

013 的選用瀏覽器測試：`python experiments/013-count-before-paste/browser-test.py /path/to/chromium`。

014 的選用瀏覽器測試：`python experiments/014-before-send/browser-test.py /path/to/chromium`。

015 的選用瀏覽器測試：`python experiments/015-last-slot/browser-test.py /path/to/chromium`。

016 的選用瀏覽器測試：`python experiments/016-byte-avalanche/browser-test.py /path/to/chromium`。

017 的選用瀏覽器測試：`python experiments/017-lost-and-found/browser-test.py /path/to/chromium`。

018 的選用瀏覽器測試：`python experiments/018-parking-close/browser-test.py /path/to/chromium`。

### 作品入口（GitHub Pages）

- 公開範圍限定 `main /docs`。這個目錄只包含作品入口、`.nojekyll` 和 `pages-catalog.json` 白名單內的單檔 HTML 複本；不要選 repository 根目錄發佈。
- 新增公開安全、已驗證的作品後，更新白名單（編號、名稱、分類、簡介與路徑），執行 `node scripts/build-pages.cjs`，再執行 `node scripts/build-pages.cjs --check`。把來源與產出的 `docs` 放在同一個提交。工具不會自動把其他私人文件複製出去。
- 若更新舊作品，可用 `pages-feature.json` 指定最近更新（`id`、當時的最新編號 `atCatalogHead`、短 `note`）；下次新增更高編號作品時，舊更新提示即自動停止顯示。
- 入口瀏覽器測試：`python scripts/pages-browser-test.py /path/to/chromium`。
- 2026-12-26 已確認作品入口上線。有新的作品時維持同一個網址，勿變更 repository 可見性或增加付費服務。

[研究日誌](JOURNAL.md) · [瘋狂點子](IDEAS.md)
