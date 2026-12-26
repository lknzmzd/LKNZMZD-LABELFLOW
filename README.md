# LKNZMZD LabelFlow 1.0.0

A bilingual browser studio for retail, receiving and warehouse labels. Work with one item, an Excel workbook or a pasted table. The first release is usable without registration or payment. The default deployment does not process payments.

## Run locally

Use Node.js 24 and npm. From the repository root, run the following commands.

```sh
npm ci
npm run check
npm run dry-run
npx wrangler dev
```

Open the URL printed by Wrangler. Use a web server for the generated site. Do not double-click dist/index.html. See [the Cloudflare deployment guide](CLOUDFLARE.md) for GitHub integration, production, billing setup and rollback. See [the search launch checklist](SEO.md) for the routes and launch checks.

## First print

1. Choose **Import data** and **Try sample data**, or select [the CSV example](LabelFlow-sample.csv).
2. Review the column match. The two rows represent an order of 90 units with 30 and 10 accepted. Choose **Import items**. The queue should show 40 labels.
3. In **Design**, drag a field on the preview or enter percentages. PNG, JPEG and WebP files up to 5 MB are resized locally. Templates save the layout with artwork and omit product data.
4. Under **Print setup**, choose A4 or thermal. The 100 × 60 mm default fits eight per A4 sheet with 4 mm minimum margins and 2 mm gaps. The sample therefore needs five sheets. Increase the margin if your printer requires it. You can skip used slots on the first sheet.
5. Export PDF and print at 100% without scaling. Check the first printed label with your scanner. For a Zebra-compatible printer choose 203 or 300 dpi and export ZPL. It uses monochrome graphics and quantity commands. Send the file through your printer's normal raw ZPL utility. LabelFlow does not install drivers or send data directly to hardware.

## Input and output

- The six templates cover products, warehouses, prices, deliveries, QR codes and general barcodes. Tools also include sequential SKUs and warehouse bins.
- Code 128, Code 39, EAN-13, UPC-A and QR are supported. EAN and UPC require complete valid numbers. The app does not allocate official identifiers. Keep quiet zones clear. Do not overlap a code with another field.
- Use UTF-8 CSV, TSV or XLSX with headers. The first worksheet is read. CSV accepts semicolon, tab, comma and pipe delimiters. Use text format for barcodes. Numeric Excel cells with visual zero padding lose those leading zeros. Formulas are not executed. Use their saved results or paste values.
- Files up to 8 MB, 150 columns and 2,000 rows are supported. Split larger lists. A print job is limited to 10,000 copies and a data size limit. Large artwork or complex PDFs may require smaller batches.
- Map **Received** to the additional units accepted on this delivery. Zero means skip. Ordered units never override received quantities. Review duplicate warnings, blank codes and over-deliveries. A manual quantity is used when no receiving data is present. The receiving report compares the current receipt to the order, without previous delivery history.
- Export PDF, PNG, ZPL, CSV, receiving CSV and template JSON. A browser without an embedded PDF viewer can save the PDF and print from its normal reader.
- Shopify workflows use exported tables or manual entry. No store credentials, live API or automatic stock adjustments are involved.
- Queues are saved per tool and templates per browser origin. Clearing browser data removes them. Export important work before changing devices. All local tools are unlocked in preview mode. The hosted team's shared designs contain the artwork you choose to share.

## What runs where

The catalog and SEO pages are built by build.mjs. The editor in app.mjs uses engine.mjs for input, validation and placement. print.mjs renders one design across preview and output. art.mjs contains the original sample shoe. The optional billing and team endpoints live in worker.mjs with the front end in account.mjs. The public dist folder contains no server source or credentials. Dependencies are locked. Client library attributions are generated in dist/licenses.txt.

The test suite covers check digits, import mapping, XML spreadsheet cells, receipt and quantity handling, layout validation, page placement, graphic commands and mocked subscription and team operations. verify.mjs checks all localized pages after the build.
