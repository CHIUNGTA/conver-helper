# ConverHelper

100% 瀏覽器本地端執行的開發者資料格式轉換工具（Vue 3 + Vite + TypeScript + Tailwind CSS），資料不上傳伺服器。

- **線上頁面（GitHub Pages）**：https://chiungta.github.io/conver-helper/

## 功能特色

- **多元來源輸入**：支援直接貼上文字或拖曳/上傳檔案（`.xlsx` / `.xls` / `.ods` / `.csv` / `.tsv` / `.json` / `.jsonl` / `.xml` / `.md`）
- **自動偵測格式**：自動識別來源格式，並支援 Excel 多工作表切換與 JSON 外層陣列自動展開
- **7 種目標輸出格式**：`JSON`、`CSV`（支援 UTF-8 BOM 防 Excel 中文亂碼）、`Excel (.xlsx)`、`XML`、`TSV`、`SQL INSERT`（含 `CREATE TABLE` 推斷與批量插入）、`Markdown Table`
- **巢狀結構處理**：支援 `Flatten`（扁平化）與 `Unflatten`（還原巢狀 JSON）
- **互動式表格預覽**：即時搜尋篩選、欄位排序與分頁

## 本地開發

```bash
npm install
npm run dev
```

## 測試與建置

```bash
npm test
npm run build
```
