# Money Moves

A small, private money tracker that can be installed to a phone’s home screen. It uses Malaysian ringgit (RM), keeps cents, and stores transactions on the device.

## Install on a phone

This is an installable web app (PWA). First run `build-pwa.ps1` on Windows, then host the generated `dist` folder at an HTTPS address. Publish **only `dist`**: the workspace root contains the private October statement data.

- **Android:** open the HTTPS app link in Chrome and tap **Install app**.
- **iPhone:** open the HTTPS app link in Safari, tap **Share**, then **Add to Home Screen**.

To move your current transactions to the installed app, choose **Backup** in the Imported files section, install the PWA, then choose **Restore** and select that backup. The app shell works offline after its first load. Transactions stay in that browser’s local storage; there is no account or cloud sync.

## What it does

- **Overview:** monthly money in, money out, balance, and spending by category.
- **Bank statement:** import text-based PDF, CSV, or TXT and review categories before saving. PDF text is read in the browser on your device. Scanned image-only PDFs need to be exported as text or CSV first. October 2026 data is included only in the local workspace preview, not in the public PWA build.
- **Calendar:** shows income and spending on each day, with the day’s transactions when selected.
- **Imported files:** view each file’s transactions and remove the file with its imported entries.

The categories are **Food**, **Transport**, **Academic**, **Transfer**, **Touch 'n Go**, and **Other**. Add categories from the Import tab, then assign them during statement review or from an imported file’s transaction list. Corrected merchant categories are remembered on this device for future imports.

Transactions and corrected merchant categories are stored in this browser’s local storage. They are not sent to an AI service or uploaded anywhere. If a shop is unfamiliar, it is marked **Other** for you to choose. If you change a suggested category during statement review, that merchant choice is remembered on this device for future imports.

## Statement format

CSV imports work with common English and Chinese column names. A file should include:

- a date, such as `Date` or `日期`;
- a merchant or description, such as `Description`, `Merchant`, `摘要`, or `交易說明`;
- either a signed `Amount` column (negative for spending, positive for income), or separate `Withdrawal` and `Deposit` columns. English and common Malay column labels, including `Tarikh`, `Perkara`, `Pengeluaran`, and `Simpanan`, are recognized.

For example:

```csv
Date,Description,Amount
2026-11-03,7-ELEVEN,-85
2026-11-05,Salary,32000
```

Text-based PDF statements, CSV, and TXT are supported. PDF parsing runs on your device; PDFs are not sent to an AI service or uploaded by the app. Scanned image-only PDFs need an OCR or text-based export before importing. Convert Excel statements to CSV before importing.

PDF reading is powered by Mozilla PDF.js, distributed under the Apache License 2.0. See `vendor/pdfjs/LICENSE`.
