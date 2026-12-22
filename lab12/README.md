# Packet Tracer  ·  Lab 12

[開啟上機速查](https://48976369.github.io/lab12/)

在 PC0、PC1 欄填入左右兩側主機數，XX 預設為 41。下方會列出路由器指令、終端設定和驗收目標。每側預設多留一個 IP 給閘道，若題目數量已含閘道，可在「其他設定」修改。

## 離線練習

完整解壓縮離線包後開啟 index.html。請保留同一資料夾內的講義和工具。如果只想用計算器，直接開 Lab12-Quick.html。進考場前先確認允許使用的筆記形式。

| 用途 | 檔案 |
| --- | --- |
| XX = 41 · 18 頁實作與排錯 | [Lab12-Guide.pdf](Lab12-Guide.pdf) |
| XX = 41 · 指令速查 | [Lab12-CLI.txt](Lab12-CLI.txt) |
| XX = 15 · 7 頁原版筆記 | [Packet-Tracer-Lab12-Offline.pdf](Packet-Tracer-Lab12-Offline.pdf) |
| XX = 15 · 文字筆記 | [Packet-Tracer-Lab12-Offline.txt](Packet-Tracer-Lab12-Offline.txt) |
| 單檔計算器 | [Lab12-Quick.html](Lab12-Quick.html) |
| 早期腳本工具說明 | [START.txt](tools/START.txt) |

## 設定模式

- 原檔 .15 適用於練習時建立的 200.200.15.0/24 網路。
- 已備好 .41 適用於左 100 台、右 15 台、第三段 41 的練習拓樸。
- 從空白做適用於按講義接線的三台 1941 路由器。

舊版腳本工具需要自備相同配置的拓樸，仍待 Packet Tracer 實機測試。公開資料不含個人拓樸檔或實際登入資料。筆記中的密碼欄請自行填寫。

## SSH 與郵件

01b 可填指定密碼或在本機產生三組實驗密碼，既有 SSH 請用改密碼按鈕，新建請依 A、B 操作。02b 會更新 MAIL IP。把 pc0、pc1 各自的密碼貼到 MAIL Server 與該台 PC，再互寄驗收。重新整理會清除欄位，列印不含輸入值。
