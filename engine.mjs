import Papa from "papaparse";
import { unzipSync, strFromU8 } from "fflate";
import JsBarcode from "jsbarcode";
import QRCode from "qrcode";

export const sizes = {
  standard: [100, 60],
  compact: [70, 37],
  shelf: [70, 30],
  thermal: [100, 150],
  square: [50, 50],
  shipping: [101.6, 152.4],
};
export const fields = [
  "name",
  "variant",
  "brand",
  "price",
  "code",
  "sku",
  "ordered",
  "received",
  "quantity",
  "ref",
];
export const example = {
  name: "Aero Runner 02",
  variant: "Cloud White / EU 42",
  brand: "STRIDE",
  price: "€129.00",
  code: "AR02-WHT-42",
  sku: "AR02-WHT-42",
  quantity: 1,
  ordered: "",
  received: "",
  ref: "",
};
export function blank() {
  return {
    ...example,
    name: "",
    variant: "",
    brand: "",
    price: "",
    sku: "",
    code: "",
  };
}
export function defaultLayout(kind = "product") {
  const qr = kind === "qr";
  const positions = {
    brand: [6, 8, 39, 10],
    name: [6, 23, 49, 12],
    variant: [6, 38, 47, 8],
    art: [55, 5, 40, 44],
    rule: [6, 53, 88, 0.35],
    symbol: [5, 60, 58, 23],
    value: [6, 85, 56, 8],
    price: [65, 64, 30, 17],
  };
  if (kind !== "product")
    Object.assign(positions, {
      brand: [6, 7, 50, 10],
      name: [6, 19, 88, 14],
      variant: [6, 35, 88, 9],
      price: [65, 5, 29, 13],
      rule: [6, 48, 88, 0.4],
      symbol: [5, 54, 90, 27],
      value: [6, 84, 88, 10],
    });
  if (kind === "receipt")
    Object.assign(positions, { brand: [6, 6, 36, 10], ref: [43, 6, 23, 10] });
  if (qr)
    Object.assign(positions, {
      name: [6, 31, 42, 12],
      variant: [6, 46, 42, 9],
      symbol: [50, 6, 47, 88],
      brand: [6, 13, 39, 10],
      price: [6, 66, 42, 12],
    });
  return {
    kind,
    format: qr ? "QR" : "CODE128",
    size: kind === "shelf" ? "shelf" : "standard",
    width: 100,
    height: 60,
    art: kind === "product" ? "shoe" : "",
    accent: "#304ffe",
    font: "Inter",
    dpi: 203,
    mode: "sheet",
    gap: 2,
    margin: 4,
    skip: 0,
    marks: true,
    positions,
    hidden: qr ? ["art", "rule", "value"] : kind === "product" ? [] : ["art"],
  };
}
export function dimensions(cfg) {
  return sizes[cfg.size] || [+cfg.width, +cfg.height];
}
export function paper(c) {
  const [w, h] = dimensions(c);
  if (c.mode === "roll")
    return { w, h, x: 0, y: 0, nx: 1, ny: 1, cap: 1, gap: 0, skip: 0 };
  const gap = +c.gap,
    m = +c.margin,
    nx = Math.floor((210 - 2 * m + gap + 1e-6) / (w + gap)),
    ny = Math.floor((297 - 2 * m + gap + 1e-6) / (h + gap));
  return {
    w: 210,
    h: 297,
    x: (210 - (w + gap) * nx + gap) / 2,
    y: (297 - (h + gap) * ny + gap) / 2,
    nx,
    ny,
    gap,
    cap: nx * ny,
    skip: +c.skip,
  };
}
export function slot(index, c) {
  const p = paper(c),
    [w, h] = dimensions(c),
    n = index + p.skip,
    i = n % p.cap;
  return {
    page: Math.floor(n / p.cap),
    x: p.x + (i % p.nx) * (w + p.gap),
    y: p.y + Math.floor(i / p.nx) * (h + p.gap),
    w,
    h,
  };
}
export function qty(r) {
  const value =
    String(r.received ?? "").trim() || String(r.quantity ?? "").trim();
  return /^[0-9]+$/.test(value) ? Number(value) : NaN;
}
export const total = (rows) =>
  rows.reduce(
    (n, r) => n + (Number.isInteger(qty(r)) && qty(r) > 0 ? qty(r) : 0),
    0,
  );
export function barcode(value, format) {
  const s = String(value || "").trim();
  if (!s || s.length > (format === "QR" ? 400 : 80)) throw Error("code");
  if (format === "QR") {
    let m = QRCode.create(s, { errorCorrectionLevel: "M" }).modules;
    return { size: m.size, grid: m.data };
  }
  const obj = {};
  if (
    (format === "EAN13" && !/^[0-9]{13}$/.test(s)) ||
    (format === "UPC" && !/^[0-9]{12}$/.test(s)) ||
    (format === "CODE39" && !/^[0-9A-Z.$/+% -]+$/.test(s)) ||
    (format === "CODE128" && !/^[ -~]+$/.test(s))
  )
    throw Error("format");
  JsBarcode(obj, s, { format, displayValue: false, flat: true });
  return { bits: obj.encodings.map((e) => e.data).join("") };
}
export function inspect(rows, layout) {
  const seen = new Map(),
    warnings = rows.map(() => []),
    issues = rows.map(() => []);
  rows.forEach((r, i) => {
    const v = String(r.code || "").trim();
    if (!v) issues[i].push("missing");
    else {
      try {
        barcode(v, layout.format);
      } catch {
        issues[i].push("invalid");
      }
      if (seen.has(v)) {
        warnings[i].push("duplicate");
        let j = seen.get(v);
        if (!warnings[j].includes("duplicate")) warnings[j].push("duplicate");
      } else seen.set(v, i);
    }
    if (!Number.isSafeInteger(qty(r)) || qty(r) < 0 || qty(r) > 10000)
      issues[i].push("amount");
    if (
      (layout.kind === "receipt" || r.receiving) &&
      !String(r.received ?? "").trim()
    )
      issues[i].push("receipt");
    if (String(r.ordered ?? "").trim() !== "") {
      if (!Number.isSafeInteger(+r.ordered) || +r.ordered < 0)
        issues[i].push("amount");
      if (String(r.received ?? "").trim() === "") {
        if (!issues[i].includes("receipt")) issues[i].push("receipt");
      } else if (+r.received > +r.ordered) warnings[i].push("over");
    }
  });
  return { warnings, issues };
}
const aliases = [
  [
    "name",
    "product",
    "productname",
    "item",
    "title",
    "produktname",
    "artikel",
    "produkt",
    "bezeichnung",
  ],
  [
    "variant",
    "details",
    "description",
    "variante",
    "size",
    "beschreibung",
    "option1value",
  ],
  ["brand", "marke", "vendor", "supplier", "lieferant"],
  ["price", "preis", "variantprice", "unitprice"],
  [
    "barcode",
    "code",
    "ean",
    "upc",
    "gtin",
    "variantbarcode",
    "strichcode",
    "qr",
    "url",
    "ean13",
  ],
  ["sku", "variantsku", "artnr", "artikelnummer", "itemnumber"],
  ["ordered", "bestellt", "orderedquantity", "quantityordered", "bestellmenge"],
  [
    "received",
    "erhalten",
    "receivedquantity",
    "quantityreceived",
    "acceptedquantity",
    "accepted",
    "geliefert",
    "eingang",
    "wareneingang",
    "liefermenge",
  ],
  ["qty", "quantity", "copies", "labels", "menge", "anzahl", "anzahletiketten"],
  [
    "reference",
    "ref",
    "purchaseorder",
    "po",
    "bestellnummer",
    "receipt",
    "delivery",
  ],
];
export function guess(headers) {
  return aliases.map((a) =>
    headers.findIndex((h) =>
      a.includes(
        String(h)
          .toLowerCase()
          .replace(/[^a-z0-9]/g, ""),
      ),
    ),
  );
}
export function mapped(data, map) {
  return data
    .filter((r) => r.some((v) => String(v ?? "").trim()))
    .map((row) => ({
      receiving:
        map[7] >= 0 &&
        (String(row[map[6]] ?? "").trim() !== "" ||
          String(row[map[8]] ?? "").trim() === "" ||
          String(row[map[7]] ?? "").trim() !== ""),
      ...Object.fromEntries(
        fields.map((f, i) => {
          const v = String(row[map[i]] ?? "").trim();
          if (v.length > 500) throw Error("field");
          return [f, f === "quantity" && map[i] < 0 ? 1 : v];
        }),
      ),
    }));
}
function xml(bytes, Parser) {
  const s = strFromU8(bytes);
  if (/<!DOCTYPE|<!ENTITY/i.test(s)) throw Error("xml");
  const d = new Parser().parseFromString(s, "application/xml");
  if (d.getElementsByTagName("parsererror").length) throw Error("xml");
  return d;
}
const el = (node, name) => Array.from(node.getElementsByTagNameNS("*", name));
export function spreadsheet(bytes, Parser = globalThis.DOMParser) {
  if (bytes.length > 8000000) throw Error("limit");
  let rows;
  if (bytes[0] === 80 && bytes[1] === 75) {
    let bytesLeft = 24000000;
    const files = unzipSync(bytes, {
      filter: (f) => {
        if (
          !/^xl\/(sharedStrings|workbook|_rels\/workbook.xml.rels|worksheets\/sheet\d+)\.xml$/.test(
            f.name,
          ) &&
          f.name !== "xl/_rels/workbook.xml.rels"
        )
          return false;
        bytesLeft -= f.originalSize;
        if (bytesLeft < 0) throw Error("limit");
        return true;
      },
    });
    const read = (k) => (files[k] ? xml(files[k], Parser) : null);
    const ss = read("xl/sharedStrings.xml"),
      strings = ss
        ? el(ss, "si").map((si) =>
            el(si, "t")
              .map((t) => t.textContent)
              .join(""),
          )
        : [];
    let file = Object.keys(files).find((k) =>
      /worksheets\/sheet\d+.xml/.test(k),
    );
    const book = read("xl/workbook.xml"),
      rels = read("xl/_rels/workbook.xml.rels");
    if (book && rels) {
      let id = el(book, "sheet")[0]?.getAttribute("r:id");
      let t = el(rels, "Relationship")
        .find((r) => r.getAttribute("Id") === id)
        ?.getAttribute("Target");
      if (t) file = t.startsWith("/") ? t.slice(1) : "xl/" + t;
    }
    if (!file || !files[file]) throw Error("sheet");
    rows = el(read(file), "row").map((row) => {
      const cells = [];
      for (const c of el(row, "c")) {
        const col = (c.getAttribute("r") || "").replace(/[0-9]/g, "");
        const i = col
          ? Array.from(col).reduce(
              (a, ch) => a * 26 + ch.charCodeAt(0) - 64,
              0,
            ) - 1
          : cells.length;
        if (i > 149 || i < 0) continue;
        const type = c.getAttribute("t"),
          v = el(c, "v")[0]?.textContent ?? "";
        cells[i] =
          type === "s"
            ? (strings[+v] ?? "")
            : type === "inlineStr"
              ? el(c, "t")
                  .map((t) => t.textContent)
                  .join("")
              : v;
      }
      return Array.from(cells, (v) => v ?? "");
    });
  } else {
    const csv = Papa.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
      {
        skipEmptyLines: "greedy",
        delimitersToGuess: [",", ";", "\t", "|"],
        preview: 2002,
      },
    );
    if (csv.errors.some((e) => e.type === "Quotes")) throw Error("quotes");
    rows = csv.data;
  }
  rows = rows.filter((row) => row.some((v) => String(v).trim()));
  if (rows.length < 2 || rows.length > 2001 || rows[0].length > 150)
    throw Error("limit");
  return rows;
}
export function csv(rows, options = {}) {
  return "\ufeff" + Papa.unparse(rows, { ...options, escapeFormulae: true });
}
export function report(rows, layout) {
  const { warnings, issues } = inspect(rows, layout);
  return csv(
    rows.map((r, i) => ({
      ...r,
      labels: qty(r),
      difference:
        r.ordered !== "" && r.received !== ""
          ? Number(r.received) - Number(r.ordered)
          : "",
      status: [...issues[i], ...warnings[i]].join(" ") || "OK",
    })),
  );
}
export function cleanLayout(o) {
  if (
    !o ||
    !["product", "shelf", "warehouse", "qr", "receipt", "simple"].includes(
      o.kind,
    )
  )
    throw Error("layout");
  const a = defaultLayout(o.kind);
  if (
    !["QR", "CODE128", "CODE39", "EAN13", "UPC"].includes(o.format) ||
    ![...Object.keys(sizes), "custom"].includes(o.size) ||
    !["roll", "sheet"].includes(o.mode) ||
    !["Inter", "monospace", "Georgia"].includes(o.font) ||
    ![203, 300].includes(o.dpi) ||
    !/^#[0-9a-f]{6}$/i.test(o.accent)
  )
    throw Error("settings");
  for (const [k, min, max] of [
    ["width", 20, 200],
    ["height", 15, 250],
    ["gap", 0, 20],
    ["margin", 0, 40],
    ["skip", 0, 200],
  ]) {
    if (!Number.isFinite(o[k]) || o[k] < min || o[k] > max) throw Error(k);
  }
  for (const k of Object.keys(a.positions)) {
    const p = o.positions?.[k];
    if (
      !Array.isArray(p) ||
      p.length !== 4 ||
      !p.every((n) => Number.isFinite(n) && n >= 0 && n <= 100) ||
      p[2] < 1 ||
      p[3] <= 0 ||
      p[0] + p[2] > 100.01 ||
      p[1] + p[3] > 100.01
    )
      throw Error("position");
    a.positions[k] = [...p];
  }
  if (
    typeof o.art !== "string" ||
    (!["shoe", ""].includes(o.art) &&
      !/^data:image\/png;base64,[a-z0-9+/=]{1,950000}$/i.test(o.art))
  )
    throw Error("art");
  return {
    ...a,
    ...Object.fromEntries(
      [
        "format",
        "size",
        "width",
        "height",
        "art",
        "accent",
        "font",
        "dpi",
        "mode",
        "gap",
        "margin",
        "skip",
        "marks",
      ].map((k) => [k, o[k]]),
    ),
    hidden: Object.keys(a.positions).filter((k) => o.hidden.includes(k)),
  };
}
