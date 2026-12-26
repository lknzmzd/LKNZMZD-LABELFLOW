import { build } from "esbuild";
import fs from "node:fs";
const origin = "https://labelflow.lknzmzd.com";
const pages = [
  [
    "",
    "Free Barcode & QR Label Maker",
    "Kostenloser Barcode- und QR-Etiketten-Generator",
    "product",
    "Design product labels, import Excel or CSV data and print the quantities you receive. Create barcode and QR labels on A4 sheets or thermal rolls.",
    "Gestalte Produktetiketten mit Barcode oder QR-Code. Importiere Excel- oder CSV-Daten und drucke die gelieferten Mengen auf A4 oder Thermorollen.",
  ],
  [
    "barcode-generator",
    "Barcode generator",
    "Barcode erstellen",
    "simple",
    "Turn an existing SKU into a Code 128 barcode. Choose EAN-13 or UPC-A for an existing retail identifier and include its check digit.",
    "Erstelle einen Code 128 aus einer Artikelnummer. Für EAN-13 oder UPC-A brauchst du eine vorhandene Nummer inklusive Prüfziffer.",
    "barcode-erstellen",
  ],
  [
    "excel-to-barcode",
    "Excel to barcode labels",
    "Barcode-Etiketten aus Excel",
    "excel",
    "Import a spreadsheet with columns for name, barcode and quantity. Preview the column mapping before creating one label per unit.",
    "Lade eine Tabelle mit Name, Barcode und Menge. Kontrolliere die Spaltenzuordnung, bevor du ein Etikett pro Stück erstellst.",
    "excel-etiketten",
  ],
  [
    "warehouse-label-generator",
    "Warehouse location labels",
    "Lageretiketten erstellen",
    "warehouse",
    "Generate shelf and bin codes in order, or import your location list. Add the aisle, bay and level so each printed label identifies a single location.",
    "Erstelle fortlaufende Lagerplatznummern oder importiere deine Liste. Ergänze Gang, Regal und Ebene für eindeutige Stellplätze.",
    "lageretiketten",
  ],
  [
    "thermal-label-maker",
    "Thermal label maker",
    "Thermoetiketten drucken",
    "thermal",
    "Set the actual roll width and label height in millimetres. Export a single-label-per-page PDF or monochrome ZPL for a 203 or 300 dpi Zebra printer.",
    "Gib Rollenbreite und Etikettenhöhe in Millimetern an. Exportiere eine PDF-Seite je Etikett oder einfarbiges ZPL für Zebra mit 203 oder 300 dpi.",
    "thermoetiketten",
  ],
  [
    "shopify-received-labels",
    "Labels for Shopify deliveries",
    "Etiketten für Shopify-Lieferungen",
    "receipt",
    "Use a receiving CSV to print labels for a partial delivery. If you ordered 80 items and accepted 24 today, enter 24 in Received. No store connection required.",
    "Nutze eine CSV für den Wareneingang. Bei 80 bestellten und heute 24 angenommenen Artikeln gib 24 unter Erhalten ein. Kein Shop-Zugriff nötig.",
    "shopify-wareneingang",
  ],
  [
    "sku-generator",
    "Bulk SKU generator",
    "Artikelnummern erstellen",
    "sku",
    "Choose a prefix, a starting number and padding to make sequential SKUs. Export the list or print labels for each item.",
    "Erstelle fortlaufende Artikelnummern mit Präfix, Startnummer und führenden Nullen. Lade die Liste herunter oder drucke die Etiketten.",
    "artikelnummern",
  ],
  [
    "qr-code-generator",
    "QR code labels",
    "QR-Code-Etiketten",
    "qr",
    "Enter a web address or text to create a QR label. Keep a clear margin and scan the printed test page with your phone.",
    "Erstelle ein QR-Etikett aus einem Link oder Text. Lasse den Rand frei und scanne den Testdruck mit deinem Smartphone.",
    "qr-code-erstellen",
  ],
  [
    "price-labels",
    "Retail price labels",
    "Preisetiketten drucken",
    "shelf",
    "Set a product name, variant and display price. Use the same template with a CSV list to print a matching set of shelf labels.",
    "Gib Produkt, Variante und Anzeigepreis ein. Nutze dieselbe Vorlage mit einer CSV-Datei, um einheitliche Regaletiketten zu drucken.",
    "preisetiketten",
  ],
];
const href = (p, de) =>
  (de ? "/de/" : "/") + ((de ? p[6] : p[0]) ? (de ? p[6] : p[0]) + "/" : "");
const logo =
  '<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="38" height="38" rx="11" fill="#305BE9"/><g fill="white" transform="translate(6 7) skewX(-10)"><path d="M5 4h3v19H5zM10 4h1.7v19H10zM14 4h5v19h-5zM21 4h2v19h-2zM25 4h3v19h-3z"/></g></svg>';
const write = (file, s) => fs.writeFileSync("dist/" + file, s);
fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist", { recursive: true });
write("logo.svg", logo);
fs.copyFileSync("style.css", "dist/style.css");
fs.copyFileSync(
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  "dist/inter.woff2",
);
await build({
  entryPoints: ["app.mjs"],
  bundle: true,
  format: "iife",
  target: "es2022",
  minify: true,
  legalComments: "eof",
  outfile: "dist/app.js",
});
const urls = [];
for (const de of [false, true])
  for (const page of pages) {
    const lang = de ? "de" : "en",
      l = (a, b) => (de ? b : a);
    const path = href(page, de),
      canon = origin + path,
      title = page[de ? 2 : 1],
      desc = page[de ? 5 : 4];
    fs.mkdirSync("dist" + path, { recursive: true });
    urls.push(canon);
    const alt = href(page, !de);
    const meta = {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "LabelFlow – " + title,
      description: desc,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      inLanguage: lang,
      url: canon,
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    };
    const nav = pages
      .slice(1)
      .map((p) => '<a href="' + href(p, de) + '">' + p[de ? 2 : 1] + "</a>")
      .join("");
    const faq = [
      [
        l(
          "Where are my files processed?",
          "Wo werden meine Dateien verarbeitet?",
        ),
        l(
          "Your browser reads spreadsheets and artwork. Your current queue and local templates stay in this browser when storage is available. You can clear them in Workspace. Only explicitly shared designs go to a team workspace.",
          "Dein Browser verarbeitet Tabellen und Bilder lokal. Warteschlange und Vorlagen bleiben bei verfügbarem Speicher im Browser. Du kannst sie im Arbeitsbereich löschen. Nur geteilte Designs gelangen in den Teambereich.",
        ),
      ],
      [
        l(
          "How should I prepare my spreadsheet?",
          "Wie bereite ich meine Tabelle vor?",
        ),
        l(
          "Use the first worksheet of an XLSX file or a UTF-8 CSV. Keep barcodes as text to preserve leading zeroes. Choose Received for the current delivery only. The report lists any difference from Ordered.",
          "Nutze das erste XLSX-Blatt oder eine UTF-8-CSV. Speichere Barcodes als Text, damit führende Nullen erhalten bleiben. Erhalten gilt für die aktuelle Lieferung. Der Bericht zeigt die Differenz zur Bestellmenge.",
        ),
      ],
      [
        l("Will the labels scan?", "Sind die Etiketten scanbar?"),
        l(
          "Always test a sample with your scanner. Print at actual size, disable scaling, and leave the white space around every code clear. LabelFlow does not issue registered product numbers.",
          "Prüfe ein Muster mit deinem Scanner. Drucke in Originalgröße ohne Skalierung und lasse die Ränder der Codes frei. LabelFlow vergibt keine registrierten Produktnummern.",
        ),
      ],
    ];
    const html = `<!doctype html><html lang="${lang}"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | LabelFlow by LKNZMZD</title><meta name="description" content="${desc}">
<link rel="canonical" href="${canon}"><link rel="alternate" hreflang="en" href="${origin + href(page, false)}"><link rel="alternate" hreflang="de" href="${origin + href(page, true)}"><link rel="alternate" hreflang="x-default" href="${origin + href(page, false)}">
<meta property="og:type" content="website"><meta property="og:title" content="${title} | LabelFlow"><meta property="og:description" content="${desc}"><meta property="og:url" content="${canon}"><meta name="theme-color" content="#305BE9">
<link rel="icon" href="/logo.svg"><link rel="preload" href="/inter.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"><script type="application/ld+json">${JSON.stringify(meta)}</script><script defer src="/app.js"></script></head>
<body data-kind="${page[3]}"><header><div class="top wrap"><a class="logo" href="${href(pages[0], de)}">${logo}LabelFlow</a><nav class="nav" id="nav"></nav><div class="spacer"></div><div class="right flex"><a id="language" class="btn lang" href="${alt}" hreflang="${de ? "en" : "de"}">${de ? "EN" : "DE"}</a></div></div></header>
<main class="wrap"><div class="bar between"><h1>${page[0] ? title : l("Label studio", "Etikettenstudio")}</h1><div id="actions" class="actions"></div></div>
<div id="studio"><noscript>${l("Enable JavaScript to use the editor.", "Bitte aktiviere JavaScript für den Editor.")}</noscript></div>
<article class="doc" id="guide"><h2>${page[0] ? l("How to use this tool", "So funktioniert es") : title}</h2><p>${desc}</p>
${page[0] ? "<p>" + l("Choose a layout, check your data in the queue, then use Print setup to match the paper in your printer. Preview the sheet before exporting.", "Wähle ein Layout aus und prüfe die Druckliste. Stelle das passende Papier im Tab Druck ein. Prüfe vor dem Export die Bogenvorschau.") + "</p>" : ""}
${faq.map(([q, a]) => "<details><summary>" + q + "</summary><p>" + a + "</p></details>").join("")}
<h2>${l("More label tools", "Weitere Werkzeuge")}</h2><div class="flex wraps" id="tools">${nav}</div></article></main>
<footer><div class="wrap between"><span>© 2026 LKNZMZD · LabelFlow 1.0</span><div class="flex wraps"><a href="#privacy" data-a="privacy">${l("Privacy", "Datenschutz")}</a><a href="#help" data-a="help">${l("Help", "Hilfe")}</a><a href="mailto:ilkinazimzade@lknzmzd.com">${l("Contact", "Kontakt")}</a><a href="/licenses.txt">Licenses</a><a href="https://lknzmzd.xyz/">LKNZMZD</a></div></div></footer>
<dialog id="modal"></dialog><div class="toast" id="toast" hidden role="status"></div><div id="progress" hidden role="status"></div></body></html>`;
    write(path.slice(1) + "index.html", html);
  }
write(
  "sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => "  <url><loc>" + u + "</loc></url>").join("\n") +
    "\n</urlset>",
);
write(
  "robots.txt",
  "User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: " +
    origin +
    "/sitemap.xml\n",
);
write(
  "404.html",
  '<!doctype html><html lang="en"><title>Page not found | LabelFlow</title><meta name="robots" content="noindex"><link rel="stylesheet" href="/style.css"><main class="wrap"><h1>Page not found</h1><a href="/">Open LabelFlow</a></main></html>',
);
write(
  "_headers",
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; base-uri 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; form-action 'self'
/inter.woff2
  Cache-Control: public, max-age=2592000
`,
);
console.log("Built", urls.length, "localized URLs for", origin);
// Bundle attribution alongside the files served to end users.
const packages = [
  "jsbarcode",
  "qrcode",
  "fflate",
  "papaparse",
  "pdf-lib",
  "@pdf-lib/standard-fonts",
  "@pdf-lib/upng",
  "pako",
  "tslib",
  "lucide",
  "@fontsource-variable/inter",
  "dijkstrajs",
];
write(
  "licenses.txt",
  packages
    .map((name) => {
      const folder = "node_modules/" + name;
      const license = fs
        .readdirSync(folder)
        .find((f) => /^(mit-)?licen[sc]e(\.md|\.txt)?$/i.test(f));
      return (
        name +
        "\n" +
        (license
          ? fs.readFileSync(folder + "/" + license, "utf8")
          : JSON.parse(fs.readFileSync(folder + "/package.json")).license)
      );
    })
    .join("\n\n"),
);
