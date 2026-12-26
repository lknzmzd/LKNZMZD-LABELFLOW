# Google launch checklist

The planned canonical site is https://labelflow.lknzmzd.com. Use that host in build.mjs, verify.mjs and wrangler.jsonc if you change the domain. The build creates HTML pages with useful text before JavaScript, localized titles and descriptions, self-canonicals, reciprocal English and German hreflang plus x-default, Open Graph metadata, WebApplication JSON-LD, an XML sitemap and robots.txt. There are no fabricated reviews or claims of ranking.

| English | German | Visitor task |
|---|---|---|
| / | /de/ | Design and print a product label |
| /barcode-generator/ | /de/barcode-erstellen/ | Encode SKU, EAN or UPC |
| /excel-to-barcode/ | /de/excel-etiketten/ | Map Excel and CSV columns |
| /warehouse-label-generator/ | /de/lageretiketten/ | Generate warehouse location labels |
| /thermal-label-maker/ | /de/thermoetiketten/ | Prepare thermal PDF or Zebra ZPL |
| /shopify-received-labels/ | /de/shopify-wareneingang/ | Label partial deliveries from a receiving export |
| /sku-generator/ | /de/artikelnummern/ | Generate sequential SKUs |
| /qr-code-generator/ | /de/qr-code-erstellen/ | Create QR labels |
| /price-labels/ | /de/preisetiketten/ | Print retail price tags |

1. Confirm both language versions work at the canonical host over HTTPS. Check that the home page and every sitemap URL return 200 and a nonexistent URL returns 404. Exclude preview hosts from indexing.
2. Add the verified HTTPS product URL to the lknzmzd.xyz product directory when the service is live. Link to the spreadsheet tool from TableXtract where useful.
3. Verify the lknzmzd.com Domain property with Google Search Console or verify the exact URL-prefix property. Submit https://labelflow.lknzmzd.com/sitemap.xml once the production host is live. Do not submit a private preview.
4. Inspect the English and German home pages and receiving tool using Test Live URL. Verify rendering and metadata. Request indexing for the priority pages. Monitor any blocked resources, duplicate canonicals and soft 404s.
5. After launch compare queries, impressions, clicks and click-through rate by language and landing page. Use actual queries and printer feedback to improve instructions and examples. No third-party analytics script is installed. Search visibility and revenue are not guaranteed.

[Google multilingual guidance](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites) · [Search Console URL inspection](https://support.google.com/webmasters/answer/9012289/) · [Submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
