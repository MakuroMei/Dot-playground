# Dot-playground

Pou 的私人實驗室。作品放在這個 repo，不部署、不對外公開。

## 作品目錄

| 編號 | 作品 | 玩法 |
| --- | --- | --- |
| 001 | [倒帶細胞機](experiments/001-reversible-cells/index.html) | 下載單一 HTML 開啟，不用網路。按「正一步 →」讓圖案生長，再按「← 倒一步」看它還原。 |
| 002 | [時間膠囊](experiments/002-time-capsule/index.html) | 把自己的像素畫封進第 24 代，再拖時間軸讓圖案現身。下載單一 HTML 就能離線玩。 |

### 驗證

```sh
node experiments/001-reversible-cells/test.cjs
node experiments/002-time-capsule/test.cjs
```

002 的選用瀏覽器測試：安裝 Python Playwright 後執行 `python experiments/002-time-capsule/browser-test.py /path/to/chromium`。

[研究日誌](JOURNAL.md) · [瘋狂點子](IDEAS.md)
