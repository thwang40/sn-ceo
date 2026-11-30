# 超級數字力 CEO 練功房

給 2026/12/18–20《超級數字力 CEO 班》的課前、課後練習。靜態網站，檔案放在倉庫根目錄，給 GitHub Pages 從 `main` 分支的根目錄提供（`https://thwang40.github.io/sn-ceo/`）。

沒有後端。進度、錯題，以及「我的公司診斷準備」裡填的數字，都只存在這台裝置的瀏覽器（localStorage）。不會上傳，也不要把公司數字寫進這個倉庫。

## 本地開啟

在倉庫根目錄：

```bash
python3 -m http.server 8765
```

用瀏覽器打開 `http://127.0.0.1:8765/`。不要用檔案直接點開，否則服務工作執行緒不會安裝，離線與版本檢查也不完整。

## 頁面

| 檔案 | 內容 |
| --- | --- |
| `index.html` | 六個模組與進度 |
| `statements.html` | 三大報表組裝台 |
| `treasure.html` | 海底尋寶 |
| `growth.html` | 增長與資金模擬器 |
| `books.html` | 兩套帳到一套帳 |
| `gravity.html` | 財報地心引力（未知的模型標成待上課補充） |
| `diagnosis.html` | 自己公司的診斷準備 |
| `notebook.html` | 錯題本 |
| `sources.html` | 來源與核對（官方頁截圖） |

手機用 Safari 加入主畫面即可離線使用。版本顯示在每一頁最上方。

## 語音

點句子文字就播放那一句，用的是預錄 MP3，不是瀏覽器的機器人發音。頁面標題旁留一顆灰色小喇叭。檔案在 `audio/clips/`，對照表是 `audio/manifest.json`。改了頁面上的句子之後要重錄：

```bash
node scripts/collect_sentences.mjs
python3 scripts/build_audio.py
```

需要已安裝的 `edge-tts` 與本機的 Chrome。語音角色是 `zh-TW-HsiaoChenNeural`。

## 發新版

三處版本號要一起改，否則使用者看到的號碼、更新提示與離線快取會不一致：

1. `version.json` 的 `version`
2. `js/version.js` 的 `SN_VERSION`
3. `sw.js` 的 `CACHE_VERSION`

改完記到 `RELEASE.md`。

## 海底尋寶用的公開數字

比率由頁面依原值重算（天數 × 365，四捨五入到小數一位）。會計年度不同，比的是結構。

| 公司 | 期間 | 出處 |
| --- | --- | --- |
| Costco（好市多） | 會計年度截至 2026-08-30 | 美國 SEC Form 10-K，XBRL company facts，申報日 2026-10-07，CIK 0000909832 |
| Walmart（沃爾瑪） | 會計年度截至 2026-01-31 | 美國 SEC Form 10-K，申報日 2026-03-13，CIK 0000104169。負債總額為資產減含非控制權益之權益 |
| Apple（蘋果） | 會計年度截至 2026-09-26 | 美國 SEC Form 10-K，申報日 2026-11-03，CIK 0000320193 |
| NVIDIA（輝達） | 會計年度截至 2026-01-25 | 美國 SEC Form 10-K，申報日 2026-02-25，CIK 0001045810。本年度資本支出標籤對不上，卡片不列資本支出 |
| 台積電 | 2024 年度（民國 113 年） | [2024 合併財務報表](https://investor.tsmc.com/sites/ir/financial-report/2024/TSMC%202024Q4%20Consolidated%20Financial%20Statements_E.pdf)；營業現金流與購置設備另見 [2024 Business Overview](https://investor.cld.tsmc.com/sites/ir/annual-report/2024/2024-Business%20Overview.pdf) |
| 統一超商 | 2024 年度（民國 113 年） | [民國 114 及 113 年度合併財務報告](https://ir.7-11.com.tw/taiwan/2912/financial/17/CH/20260226173017-4.pdf) 的 113 年度欄 |
| 達美航空（Delta Air Lines） | 2025 日曆年度 | 美國 SEC Form 10-K，申報日 2026-02-11，CIK 0000027904。沒有可核對的營業成本總額，故不列毛利率與存貨天數。負債總額為資產減股東權益 |
| 摩根大通（JPMorgan Chase） | 2025 日曆年度 | 美國 SEC Form 10-K，申報日 2026-02-13，CIK 0000019617。不用銀行的營業現金流去比「現金是否跟上淨利」 |

原值、科目名稱與推算說明寫在每一張卡揭曉後的「數字從哪裡來」。

## 解說從哪裡來

練習文字是依公開課程大綱自行寫的，不是講義，也不含課堂圖片。李彥德教授「財報地心引力」的正式定義、臨界值，以及基業長青方程式、AI 恆星／流星／黑洞的分類，公開資料不足的部分在頁面上標成「待上課補充」，沒有把缺的公式補完。
