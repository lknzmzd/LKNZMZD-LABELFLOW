import {
  Printer,
  Download,
  Upload,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Settings2,
  SlidersHorizontal,
  FileText,
  Tag,
  ScanBarcode,
  Barcode,
  Boxes,
  Layers,
  LayoutGrid,
  Package,
  Box,
  Truck,
  QrCode,
  Monitor,
  Globe2,
  Check,
  Plus,
  Minus,
  Maximize2,
  Minimize2,
  Expand,
  RotateCcw,
  RefreshCw,
  Copy,
  Trash2,
  X,
  Save,
  Keyboard,
  ShieldCheck,
  CheckCircle2,
  PanelTop,
  AlertTriangle,
  Menu,
  CircleHelp,
  FileSpreadsheet,
  FileDown,
  FileUp,
  Image as ImageIcon,
  Focus,
  Ruler,
  Users,
  SquareStack,
  Pencil,
  StickyNote,
  Grid2x2,
  WalletCards,
  ClipboardList,
  MoreHorizontal,
  AlignLeft,
  ChevronsUpDown,
  Palette,
  MousePointer2,
  Cloud,
  Undo2,
  Scan,
  Layers3,
  FileCheck2,
  Component,
} from "lucide";
import {
  sizes,
  fields,
  example,
  blank,
  defaultLayout,
  dimensions,
  paper,
  slot,
  qty,
  total,
  inspect,
  guess,
  mapped,
  spreadsheet,
  csv,
  report,
  cleanLayout,
} from "./engine.mjs";
import { getArt, paint, validPaper, formula, exportFile } from "./print.mjs";
import { mountAccount } from "./account.mjs";
const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const de = document.documentElement.lang === "de",
  l = (en, deText) => (de ? deText : en);
const esc = (v) =>
  String(v ?? "").replace(
    /[<>"'&]/g,
    (k) =>
      ({ "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "&": "&amp;" })[
        k
      ],
  );
const icon = (i, cls = "") => {
  if (!i) return "";
  const [tag, attrs, children] = i;
  return (
    "<" +
    tag +
    " " +
    Object.entries(attrs)
      .map(([k, v]) => k + '="' + v + '"')
      .join(" ") +
    (tag === "svg" ? ' aria-hidden="true" class="' + cls + '"' : "") +
    ">" +
    (children || []).map((el) => icon(el)).join("") +
    "</" +
    tag +
    ">"
  );
};
const btn = (a, t, i, cls = "", end = "", props = "") =>
  '<button type="button" class="' +
  cls +
  '" data-a="' +
  a +
  '" ' +
  props +
  ">" +
  icon(i) +
  t +
  icon(end, "small") +
  "</button>";
const ib = (a, t, i) =>
  btn(
    a,
    "",
    i,
    "icon",
    "",
    'title="' + esc(t) + '" aria-label="' + esc(t) + '"',
  );
const opt = (values, sel) =>
  Object.entries(values)
    .map(
      ([v, n]) =>
        '<option value="' +
        esc(v) +
        '" ' +
        (String(sel) === v ? "selected" : "") +
        ">" +
        esc(n) +
        "</option>",
    )
    .join("");
const sel = (values, value, attr) =>
  "<select " + attr + ">" + opt(values, value) + "</select>";
const field = (label, inside, cls = "") =>
  '<label class="' + cls + '">' + label + inside + "</label>";
const input = (value, attr = "", type = "text") =>
  '<input type="' + type + '" value="' + esc(value) + '" ' + attr + ">";
const row = (...arr) => '<div class="row">' + arr.join("") + "</div>";
const between = (a, b) => '<div class="between">' + a + b + "</div>";
const langName = l("English", "Deutsch");
let timer;
function toast(msg) {
  const t = $("#toast");
  t.hidden = false;
  t.textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => (t.hidden = true), 4200);
}
const modal = $("#modal");
function dialog(title, content, large = false) {
  modal.className = large ? "large" : "";
  modal.innerHTML =
    '<div class="between head"><h2 id="modalTitle">' +
    title +
    "</h2>" +
    ib("close", l("Close", "Schließen"), X) +
    '</div><div class="body">' +
    content +
    '<div role="alert" class="error" id="err" hidden></div></div>';
  modal.setAttribute("aria-labelledby", "modalTitle");
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function close() {
  modal.close();
}
function fail(msg) {
  if (modal.open && $("#err")) {
    $("#err").textContent = msg;
    $("#err").hidden = false;
    $("#err").scrollIntoView({ block: "nearest" });
  } else toast(msg);
}
const bucket = "labelflow.v1.";
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(bucket + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(bucket + key, JSON.stringify(value));
    return true;
  } catch {
    fail(
      l(
        "Storage unavailable or full. Export your work.",
        "Speicher voll oder gesperrt. Bitte exportieren.",
      ),
    );
    return false;
  }
}
function download(blob, name) {
  const u = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
const names = {
  product: l("Product label", "Produktetikett"),
  warehouse: l("Warehouse location", "Lagerplatz"),
  shelf: l("Price tag", "Preisschild"),
  receipt: l("Delivery label", "Wareneingang"),
  qr: l("QR code", "QR-Code"),
  simple: l("Barcode label", "Barcode-Etikett"),
};
const fieldNames = {
  name: l("Product name", "Produktname"),
  variant: l("Variant / description", "Variante / Beschreibung"),
  brand: l("Brand", "Marke"),
  price: l("Price", "Preis"),
  code: l("Barcode value", "Barcode-Wert"),
  sku: "SKU",
  ordered: l("Ordered", "Bestellt"),
  received: l("Received", "Erhalten"),
  quantity: l("Quantity", "Anzahl"),
  ref: l("Reference", "Referenz"),
};
const labels = {
  ...fieldNames,
  art: l("Artwork", "Bild"),
  rule: l("Divider", "Trennlinie"),
  symbol: l("Barcode or QR", "Barcode oder QR"),
  value: l("Printed code", "Drucktext"),
};
const icons = {
  product: Package,
  warehouse: Boxes,
  shelf: Tag,
  receipt: Truck,
  qr: QrCode,
  simple: Barcode,
};
const formats = {
  CODE128: "Code 128",
  EAN13: "EAN-13",
  UPC: "UPC-A",
  CODE39: "Code 39",
  QR: l("QR code", "QR-Code"),
};
const issueText = {
  missing: l("Missing code", "Code fehlt"),
  duplicate: l("Duplicate code", "Doppelter Code"),
  invalid: l("Check code and format", "Format oder Code prüfen"),
  amount: l("Check quantities", "Anzahl prüfen"),
  over: l("Over delivery", "Mehr geliefert"),
  receipt: l("Enter received quantity", "Erhaltene Menge fehlt"),
  paper: l(
    "Check paper size, margins and skipped slots.",
    "Papier, Rand und freie Plätze prüfen.",
  ),
  dense: l(
    "Enlarge the code or shorten the value.",
    "Code vergrößern oder kürzen.",
  ),
  memory: l("Split this job into smaller batches.", "Bitte Auftrag aufteilen."),
};
function demo(kind) {
  const r = blank();
  if (kind === "product") return { ...example };
  if (kind === "qr")
    return {
      ...r,
      brand: "LKNZMZD",
      name: "Scan to explore",
      variant: "lknzmzd.xyz",
      code: "https://lknzmzd.xyz/",
    };
  if (kind === "warehouse")
    return {
      ...r,
      brand: l("ZONE A", "ZONE A"),
      name: "A-03-B-12",
      variant: l("Aisle 03 / Bay B / Bin 12", "Gang 03 / Regal B / Fach 12"),
      code: "A-03-B-12",
    };
  if (kind === "receipt")
    return {
      ...r,
      brand: "PO-0128",
      ref: "PO-0128",
      name: "Cotton tee",
      variant: "Navy / M",
      code: "TEE-NV-M",
      received: 24,
      ordered: 80,
    };
  return {
    ...r,
    name: kind === "shelf" ? "Espresso roast" : "Studio notebook",
    brand: "FORMA",
    variant: kind === "shelf" ? "250 g" : "A5 / Sage",
    price: kind === "shelf" ? "€12.90" : "",
    code: kind === "shelf" ? "ESPR-250" : "NOTE-A5-01",
  };
}
const page = document.body.dataset.kind,
  initial =
    page === "sku"
      ? "warehouse"
      : page === "excel"
        ? "simple"
        : page === "thermal"
          ? "product"
          : page;
const key = page === "product" ? "studio" : "tool." + page;
let base = read(key, null),
  cfg = defaultLayout(initial),
  rows = [demo(initial)],
  current = 0,
  tab = "content",
  element = "name",
  zoom = 1,
  view = "single",
  sheetPage = 0,
  templates = read("templates", []),
  untouched = true;
if (page === "thermal") cfg.mode = "roll";
try {
  if (base?.rows?.length) {
    cfg = cleanLayout(base.cfg);
    rows = base.rows;
    current = Math.min(base.current, rows.length - 1);
    untouched = base.untouched;
  }
} catch {}
const active = () => rows[current];
let saveTimer;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 150);
}
function flush() {
  save(key, { cfg, rows, current, untouched });
}
window.addEventListener("pagehide", flush);
const account = mountAccount({
  $,
  btn,
  ib,
  icon,
  l,
  esc,
  dialog,
  close,
  fail,
  save,
  read,
  toast,
  field,
  input,
  cleanLayout,
  getLayout: () => cfg,
  applyLayout: (c) => {
    cfg = cleanLayout(c);
    tab = "design";
    close();
    refresh();
  },
});
const nameStudio = l("Studio", "Studio"),
  nameTemplates = l("Templates", "Vorlagen"),
  nameTools = l("Tools", "Werkzeuge"),
  priceTitle = l("Pricing", "Preise");
function navigation() {
  return (
    btn("studio", nameStudio, null, "active") +
    btn("templates", nameTemplates) +
    btn("tools", nameTools, null, "", ChevronDown) +
    btn("pricing", priceTitle)
  );
}
$("#nav").innerHTML = navigation();
$(".right").innerHTML =
  ib("help", l("Help", "Hilfe"), CircleHelp) +
  '<span class="separator"></span>' +
  btn("languages", de ? "DE" : "EN", Globe2, "lang", ChevronDown) +
  btn(
    "workspace",
    "LF",
    null,
    "avatar",
    "",
    'aria-label="' +
      l("Workspace", "Arbeitsbereich") +
      '" title="' +
      l("Workspace", "Arbeitsbereich") +
      '"',
  ) +
  btn("menu", "", Menu, "icon mobile", "", 'aria-label="Menu"');
$("#actions").innerHTML =
  btn("import", l("Import data", "Importieren"), Upload, "outline") +
  btn("export", l("Export", "Export"), Download, "outline", ChevronDown) +
  btn("print", l("Print labels", "Drucken"), Printer, "primary");
$("#studio").innerHTML =
  (["excel", "sku", "warehouse", "receipt"].includes(page)
    ? '<div class="between toolBanner"><p>' +
      $(".doc p").textContent +
      "</p>" +
      (["sku", "warehouse"].includes(page)
        ? btn(
            "sequence",
            l("Generate series", "Serie erstellen"),
            Plus,
            "outline",
          )
        : btn("sample", l("Sample CSV", "Beispiel-CSV"), FileDown, "outline")) +
      "</div>"
    : "") +
  '<div class="work"><section class="card editor"><div class="tabs"></div><div class="panel"></div></section><section class="card canvasCard">' +
  '<div class="canvasHead between"><h2>' +
  l("Live preview", "Vorschau") +
  '</h2><div class="seg"></div></div><div class="stage"><div id="paper"><canvas id="canvas" aria-label="' +
  l("Label proof", "Etikettenvorschau") +
  '"></canvas><div id="handles"></div></div><div class="notice" id="warning" hidden></div></div>' +
  '<div class="canvasFoot between"><div class="flex info" id="measure"></div><div id="pager" class="flex tight"></div><div class="flex zoom">' +
  ib("minusZoom", l("Zoom out", "Verkleinern"), Minus) +
  '<button id="zoom" data-a="resetZoom" title="100%">100%</button>' +
  ib("plusZoom", l("Zoom in", "Vergrößern"), Plus) +
  '<span class="separator"></span>' +
  ib("fit", l("Fit to view", "Einpassen"), Scan) +
  ib("full", l("Full screen", "Vollbild"), Maximize2) +
  "</div></div></section></div>" +
  '<section class="card queue"><div class="between queueHead"><div class="flex"><h2>' +
  l("Print queue", "Druckliste") +
  '</h2><span class="count"></span></div><div class="flex tight">' +
  btn("add", l("Add item", "Hinzufügen"), Plus, "link") +
  ib("queueMenu", l("Queue options", "Optionen"), MoreHorizontal) +
  '</div></div><div class="scroll table"><table><thead></thead><tbody></tbody></table></div></section>';
function contentField(k, label = fieldNames[k], extra = "", type = "text") {
  return field(label, input(active()[k], 'data-f="' + k + '" ' + extra, type));
}
function contentPanel() {
  const r = active(),
    q = cfg.format === "QR";
  const choice =
    '<div class="label">' +
    l("Template", "Vorlage") +
    btn(
      "templates",
      esc(names[cfg.kind]) + '<span class="spacer"></span>',
      icons[cfg.kind],
      "field template",
      ChevronDown,
    ) +
    "</div>";
  const format = field(
    l("Barcode type", "Code-Typ"),
    sel(formats, cfg.format, 'data-c="format"'),
  );
  const amount = field(
    fieldNames.quantity,
    '<div class="flex number">' +
      ib("dec", l("Decrease", "Weniger"), Minus) +
      input(
        qty(r),
        'data-f="quantity" min="0" max="10000" aria-label="' +
          fieldNames.quantity +
          '"',
        "number",
      ) +
      ib("inc", l("Increase", "Mehr"), Plus) +
      "</div>",
  );
  const code = field(
    q ? l("URL or text", "URL oder Text") : fieldNames.code,
    '<div class="suffix">' +
      input(
        r.code,
        'data-f="code" maxlength="' + (q ? 400 : 80) + '" dir="ltr"',
      ) +
      (cfg.format === "CODE128"
        ? ib("generate", l("Generate SKU", "SKU erstellen"), RefreshCw)
        : "") +
      "</div>",
  );
  const receipt =
    cfg.kind === "receipt" ||
    r.receiving ||
    r.received !== "" ||
    r.ordered !== "";
  return (
    choice +
    contentField(
      "name",
      cfg.kind === "warehouse"
        ? l("Location", "Lagerplatz")
        : q
          ? l("Heading", "Überschrift")
          : fieldNames.name,
      'maxlength="120"',
    ) +
    contentField("variant", fieldNames.variant, 'maxlength="120"') +
    row(
      contentField("brand", l("Brand", "Marke"), 'maxlength="80"'),
      contentField("price", fieldNames.price, 'maxlength="40"'),
    ) +
    "<hr>" +
    row(format, receipt ? contentField("ref") : amount) +
    code +
    (receipt
      ? row(
          contentField("ordered", fieldNames.ordered, 'min="0"', "number"),
          contentField("received", fieldNames.received, 'min="0"', "number"),
        )
      : "") +
    (cfg.format === "EAN13" || cfg.format === "UPC"
      ? "<small>" +
        l(
          "Enter all digits, including the check digit.",
          "Alle Ziffern mit Prüfziffer eingeben.",
        ) +
        "</small>"
      : "")
  );
}
function designPanel() {
  if (!cfg.positions[element]) element = "name";
  const pos = cfg.positions[element];
  return (
    between(
      "<h3>" + l("Edit layout", "Layout bearbeiten") + "</h3>",
      btn("resetLayout", l("Reset", "Zurücksetzen"), RotateCcw, "link small"),
    ) +
    "<small>" +
    l(
      "Drag a field on the label or adjust its position here. Values are percentages.",
      "Ziehe ein Feld im Etikett oder passe hier die Position in Prozent an.",
    ) +
    "</small>" +
    field(
      l("Element", "Element"),
      sel(
        Object.fromEntries(
          Object.keys(cfg.positions).map((k) => [k, labels[k]]),
        ),
        element,
        'id="element"',
      ),
    ) +
    '<label class="flex"><input type="checkbox" id="visible" ' +
    (!cfg.hidden.includes(element) ? "checked" : "") +
    ">" +
    l("Visible on label", "Auf Etikett anzeigen") +
    "</label>" +
    row(
      ...[
        l("Left", "Links"),
        l("Top", "Oben"),
        l("Width", "Breite"),
        l("Height", "Höhe"),
      ].map((t, i) =>
        field(
          t + " %",
          input(
            +pos[i].toFixed(2),
            'data-pos="' + i + '" min="0" max="100" step="0.1"',
            "number",
          ),
        ),
      ),
    ) +
    row(
      field(
        l("Typeface", "Schrift"),
        sel(
          { Inter: "Inter", monospace: "Mono", Georgia: "Georgia" },
          cfg.font,
          'data-c="font"',
        ),
      ),
      field(
        l("Brand accent", "Akzentfarbe"),
        input(cfg.accent, 'data-c="accent"', "color"),
      ),
    ) +
    row(
      btn("art", l("Add image", "Bild laden"), ImageIcon, "outline"),
      btn("removeArt", l("Remove image", "Bild entfernen"), null, "outline"),
    ) +
    between(
      btn("saveTemplate", l("Save template", "Vorlage sichern"), Save, "link"),
      btn("templates", nameTemplates, Layers, "link"),
    )
  );
}
function printPanel() {
  const preset = Object.fromEntries(
    Object.entries(sizes).map(([k, v]) => [k, v.join(" × ") + " mm"]),
  );
  const num = (k, t, min, max, step = 0.5) =>
    field(
      t,
      input(
        cfg[k],
        'data-c="' +
          k +
          '" min="' +
          min +
          '" max="' +
          max +
          '" step="' +
          step +
          '"',
        "number",
      ),
    );
  return (
    field(
      l("Label size", "Etikettengröße"),
      sel(
        { ...preset, custom: l("Custom size", "Eigene Größe") },
        cfg.size,
        'data-c="size"',
      ),
    ) +
    (cfg.size === "custom"
      ? row(
          num("width", l("Width", "Breite") + " mm", 20, 200),
          num("height", l("Height", "Höhe") + " mm", 15, 250),
        )
      : "") +
    field(
      l("Paper", "Papier"),
      sel(
        {
          sheet: l("A4 sheet", "A4-Bogen"),
          roll: l("Thermal roll", "Thermorolle"),
        },
        cfg.mode,
        'data-c="mode"',
      ),
    ) +
    (cfg.mode === "sheet"
      ? row(
          num("margin", l("Min. margin", "Mindestrand") + " mm", 0, 40),
          num("gap", l("Gap", "Abstand") + " mm", 0, 20),
        ) +
        num(
          "skip",
          l("Skip used labels on first sheet", "Belegte Felder überspringen"),
          0,
          200,
          1,
        ) +
        '<label class="flex"><input type="checkbox" id="marks" ' +
        (cfg.marks ? "checked" : "") +
        ">" +
        l("Show cut lines", "Schnittlinien") +
        "</label>"
      : "") +
    field(
      l("Zebra resolution (ZPL)", "Zebra-Auflösung (ZPL)"),
      sel({ 203: "203 dpi", 300: "300 dpi" }, cfg.dpi, 'data-c="dpi"'),
    ) +
    '<small id="stats"></small>' +
    btn(
      "sheet",
      l("Preview print layout", "Druckvorschau"),
      LayoutGrid,
      "outline",
    )
  );
}
function panel() {
  $(".tabs").innerHTML = [
    ["content", l("Content", "Inhalt"), AlignLeft],
    ["design", l("Design", "Design"), Palette],
    ["print", l("Print setup", "Druck"), Settings2],
  ]
    .map(([k, n, i]) => btn("tab:" + k, n, i, tab === k ? "active" : ""))
    .join("");
  $(".panel").innerHTML =
    tab === "content"
      ? contentPanel()
      : tab === "design"
        ? designPanel()
        : printPanel();
}
function lineIssues(i, check) {
  const a = check.issues[i],
    b = check.warnings[i],
    cls = a.length ? "bad" : b.length ? "warn" : "ok";
  return (
    '<span class="flex tight small ' +
    cls +
    '">' +
    icon(a.length || b.length ? AlertTriangle : CheckCircle2, "small") +
    ([...a, ...b].map((k) => issueText[k]).join(", ") ||
      (qty(rows[i]) ? l("Ready", "Bereit") : l("Skipped", "Übersprungen"))) +
    "</span>"
  );
}
function queue() {
  const check = inspect(rows, cfg);
  $(".count").textContent =
    total(rows) +
    " " +
    (total(rows) === 1 ? l("label", "Etikett") : l("labels", "Etiketten"));
  const receipt = rows.some((r) => r.received !== "" || r.ordered !== "");
  $("thead").innerHTML =
    "<tr>" +
    [
      l("Item", "Artikel"),
      l("Barcode value", "Barcode-Wert"),
      ...(receipt ? [fieldNames.ordered] : []),
      receipt ? fieldNames.received : fieldNames.quantity,
      "Status",
      "",
    ]
      .map((t) => "<th>" + t + "</th>")
      .join("") +
    "</tr>";
  $("tbody").innerHTML = rows
    .map(
      (r, i) =>
        '<tr data-a="edit:' +
        i +
        '" class="' +
        (current === i ? "highlight" : "") +
        '"><td><button class="plain" data-a="edit:' +
        i +
        '">' +
        esc(r.name || r.sku || l("Untitled", "Ohne Titel")) +
        '</button></td><td class="mono">' +
        esc(r.code) +
        "</td>" +
        (receipt ? "<td>" + esc(r.ordered) + "</td>" : "") +
        "<td>" +
        esc(Number.isFinite(qty(r)) ? qty(r) : "—") +
        "</td><td>" +
        lineIssues(i, check) +
        "</td><td>" +
        ib("copy:" + i, l("Duplicate", "Duplizieren"), Copy) +
        ib("delete:" + i, l("Remove", "Entfernen"), Trash2) +
        "</td></tr>",
    )
    .join("");
}

let renderId = 0;
function fit() {
  const stage = $(".stage"),
    p = $("#paper"),
    [w, h] =
      view === "sheet" && cfg.mode === "sheet" ? [210, 297] : dimensions(cfg);
  const small = stage.clientWidth < 510;
  const scale =
    Math.min(
      (stage.clientWidth * (small ? 0.83 : 0.69)) / w,
      (stage.clientHeight * (small ? 0.79 : 0.735)) / h,
    ) * zoom;
  p.style.width = w * scale + "px";
  p.style.height = h * scale + "px";
  $("#zoom").textContent = Math.round(zoom * 100) + "%";
}
new ResizeObserver(fit).observe($(".stage"));
function handles() {
  $("#handles").innerHTML =
    view !== "single" || tab !== "design"
      ? ""
      : Object.entries(cfg.positions)
          .filter(([k]) => !cfg.hidden.includes(k))
          .map(
            ([k, [x, y, w, h]]) =>
              '<button class="handle ' +
              (k === element ? "selected" : "") +
              '" title="' +
              labels[k] +
              '" aria-label="' +
              labels[k] +
              '" data-el="' +
              k +
              '" style="left:' +
              x +
              "%;top:" +
              y +
              "%;width:" +
              w +
              "%;height:" +
              h +
              '%"></button>',
          )
          .join("");
}
let drag = null;
$("#handles").addEventListener("pointerdown", (e) => {
  const k = e.target.dataset.el;
  if (!k) return;
  e.preventDefault();
  const p = $("#paper").getBoundingClientRect();
  element = k;
  drag = {
    el: e.target,
    x: e.clientX,
    y: e.clientY,
    w: p.width,
    h: p.height,
    start: [...cfg.positions[k]],
  };
  e.target.setPointerCapture(e.pointerId);
  $$(".handle").forEach((el) =>
    el.classList.toggle("selected", el === e.target),
  );
  panel();
});
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
$("#handles").addEventListener("pointermove", (e) => {
  if (!drag) return;
  const [x, y, w, h] = drag.start,
    dx = ((e.clientX - drag.x) * 100) / drag.w,
    dy = ((e.clientY - drag.y) * 100) / drag.h;
  cfg.positions[element] = [
    clamp(x + dx, 0, 100 - w),
    clamp(y + dy, 0, 100 - h),
    w,
    h,
  ];
  const p = cfg.positions[element];
  drag.el.style.left = p[0] + "%";
  drag.el.style.top = p[1] + "%";
  $$("[data-pos]").forEach((el, i) => (el.value = +p[i].toFixed(1)));
  draw(false);
  persist();
});
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  $("#handles").addEventListener(event, () => (drag = null));
function mark(msg) {
  $("#warning").hidden = !msg;
  $("#warning").textContent = msg || "";
}
async function draw(drawHandles = true) {
  const id = ++renderId;
  const paperInfo = paper(cfg),
    ok = validPaper(cfg),
    n = total(rows),
    count = ok ? Math.max(1, formula(cfg, n)) : 1;
  const canvas = $("#canvas");
  const sheet = view === "sheet";
  $(".seg").innerHTML =
    btn("single", l("Single", "Einzeln"), StickyNote, sheet ? "" : "active") +
    btn(
      "sheet",
      cfg.mode === "roll" ? l("Roll", "Rolle") : l("Sheet", "Bogen"),
      Grid2x2,
      sheet ? "active" : "",
    );
  $("#paper").classList.toggle("sheet", sheet);
  $("#measure").innerHTML =
    icon(Ruler) +
    dimensions(cfg).join(" × ") +
    ' mm<span class="formatName"> · ' +
    formats[cfg.format] +
    "</span>";
  if ($("#stats"))
    $("#stats").textContent = ok
      ? paperInfo.cap +
        " " +
        l("per page", "pro Seite") +
        " · " +
        count +
        " " +
        l("pages", "Seiten")
      : issueText.paper;
  sheetPage = clamp(sheetPage, 0, count - 1);
  const pages = sheet ? count : rows.length;
  $("#pager").innerHTML =
    pages > 1
      ? ib("prev", l("Previous", "Zurück"), ChevronLeft) +
        (sheet ? sheetPage + 1 : current + 1) +
        " / " +
        pages +
        ib("next", l("Next", "Weiter"), ChevronRight)
      : "";
  if (drawHandles) handles();
  fit();
  const img = await getArt(cfg);
  if (id !== renderId) return;
  let errs = [];
  if (!sheet)
    errs = paint(
      canvas,
      cfg,
      active(),
      img,
      cfg.mode === "roll" ? cfg.dpi : 300,
    );
  else if (ok) {
    const pp = paperInfo,
      ratio = Math.min(5, 1500 / pp.h);
    canvas.width = Math.round(pp.w * ratio);
    canvas.height = Math.round(pp.h * ratio);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const tile = document.createElement("canvas");
    let i = 0;
    for (const r of rows) {
      const end = i + (Number.isInteger(qty(r)) && qty(r) > 0 ? qty(r) : 0);
      const first = Math.max(i, sheetPage * pp.cap - pp.skip),
        last = Math.min(end, (sheetPage + 1) * pp.cap - pp.skip);
      if (first < last) {
        errs.push(
          ...paint(tile, cfg, r, img, cfg.mode === "roll" ? cfg.dpi : 300),
        );
        for (let j = first; j < last; j++) {
          const a = slot(j, cfg),
            params = [a.x * ratio, a.y * ratio, a.w * ratio, a.h * ratio];
          ctx.drawImage(tile, ...params);
          if (cfg.marks && cfg.mode === "sheet") {
            ctx.strokeStyle = "#afb5c2";
            ctx.strokeRect(...params);
          }
        }
      }
      i = end;
      if (i + pp.skip >= (sheetPage + 1) * pp.cap) break;
    }
  } else {
    canvas.width = 1;
    canvas.height = 1;
  }
  mark(!ok ? issueText.paper : errs.length ? issueText[errs[0]] : null);
}
function refresh() {
  panel();
  queue();
  draw();
  persist();
}
function adjust(idx, n) {
  const p = cfg.positions[element];
  p[idx] = clamp(
    n,
    idx < 2 ? 0 : idx === 3 && element === "rule" ? 0.1 : 1,
    100 - p[(idx + 2) % 4],
  );
  draw();
  persist();
}
let queueTimer;
document.addEventListener("input", (e) => {
  const t = e.target,
    d = t.dataset;
  if (d.f) {
    active()[d.f] = t.value;
    untouched = false;
    draw();
    persist();
    clearTimeout(queueTimer);
    queueTimer = setTimeout(queue, 160);
  } else if (d.c && (t.type === "number" || t.type === "color")) {
    if (t.type === "number" && !t.validity.valid) return;
    if (t.value === "") return;
    cfg[d.c] = t.type === "number" ? Number(t.value) : t.value;
    draw();
    persist();
  } else if (d.pos !== undefined && t.value !== "") adjust(+d.pos, +t.value);
});
document.addEventListener("change", (e) => {
  const t = e.target,
    d = t.dataset;
  if (d.c && t.tagName === "SELECT") {
    const v = t.value;
    if (d.c === "format" && (v === "QR" || cfg.format === "QR")) {
      const b = defaultLayout(
        v === "QR" ? "qr" : cfg.kind === "qr" ? "simple" : cfg.kind,
      );
      if (cfg.kind === "qr" && v !== "QR") cfg.kind = "simple";
      cfg.positions = b.positions;
      cfg.hidden = b.hidden;
    }
    cfg[d.c] = d.c === "dpi" ? +v : v;
    if (["size", "mode"].includes(d.c)) cfg.skip = 0;
    if (d.c === "format") {
      view = "single";
      element = "name";
    }
    refresh();
  } else if (d.pos !== undefined || (d.c && t.type === "number"))
    t.value = d.c ? cfg[d.c] : +cfg.positions[element][+d.pos].toFixed(2);
  else if (t.id === "element") {
    element = t.value;
    panel();
    handles();
  } else if (t.id === "visible") {
    cfg.hidden = cfg.hidden.filter((k) => k !== element);
    if (!t.checked) cfg.hidden.push(element);
    draw();
    persist();
  } else if (t.id === "marks") {
    cfg.marks = t.checked;
    draw();
    persist();
  }
});
function showTemplates() {
  dialog(
    nameTemplates,
    "<p>" +
      l(
        "Choose a design. Your imported or edited data stays in the queue.",
        "Wähle ein Design. Importierte oder bearbeitete Daten bleiben erhalten.",
      ) +
      '</p><div class="choices">' +
      Object.entries(names)
        .map(([k, v]) =>
          btn(
            "use:" + k,
            '<div class="thumb"><canvas data-demo="' +
              k +
              '"></canvas></div>' +
              v,
            null,
            "choice outline",
          ),
        )
        .join("") +
      "</div><hr>" +
      between(
        "<h3>" + l("My templates", "Meine Vorlagen") + "</h3>",
        btn(
          "saveTemplate",
          l("Save current", "Aktuelle sichern"),
          Save,
          "link",
        ),
      ) +
      templates
        .map((t, i) =>
          between(
            btn("load:" + i, esc(t.name), Layers, "outline"),
            ib("forget:" + i, l("Delete", "Löschen"), Trash2),
          ),
        )
        .join("") +
      row(
        btn("jsonSave", l("Export layout", "Exportieren"), FileDown, "outline"),
        btn("jsonLoad", l("Import layout", "Importieren"), FileUp, "outline"),
      ),
    true,
  );
  $$("[data-demo]").forEach(async (el) => {
    const k = el.dataset.demo,
      c = defaultLayout(k);
    paint(el, c, demo(k), await getArt(c), 105);
  });
}
function fileInput(accept, fn) {
  const f = document.createElement("input");
  f.type = "file";
  f.accept = accept;
  f.onchange = async () => {
    if (!f.files[0]) return;
    try {
      await fn(f.files[0]);
    } catch (e) {
      fail(
        l(
          "This file cannot be read. Check the format and size.",
          "Dateiformat oder Größe prüfen.",
        ),
      );
    }
  };
  f.click();
}
async function uploadArt(file) {
  if (
    file.size > 5000000 ||
    !["image/png", "image/jpeg", "image/webp"].includes(file.type)
  )
    throw Error();
  const img = await createImageBitmap(file),
    r = Math.min(1, 670 / Math.max(img.width, img.height)),
    cn = document.createElement("canvas");
  cn.width = img.width * r;
  cn.height = img.height * r;
  cn.getContext("2d").drawImage(img, 0, 0, cn.width, cn.height);
  img.close();
  const art = cn.toDataURL();
  if (art.length > 945000) throw Error();
  cfg.art = art;
  cfg.hidden = cfg.hidden.filter((k) => k !== "art");
  element = "art";
  view = "single";
  refresh();
}
const sampleRows = [
  {
    name: "Aero Runner 02",
    variant: "White / EU 42",
    barcode: "AR02-WHT-42",
    brand: "STRIDE",
    price: "€129.00",
    ordered: 50,
    received: 30,
    reference: "PO-0128",
  },
  {
    name: "Aero Runner 02",
    variant: "Black / EU 41",
    barcode: "AR02-BLK-41",
    brand: "STRIDE",
    price: "€129.00",
    ordered: 40,
    received: 10,
    reference: "PO-0128",
  },
];
let raw = [];
function showImport() {
  dialog(
    l("Import data", "Daten importieren"),
    '<button data-a="file" id="drop" class="drop">' +
      icon(FileSpreadsheet) +
      l("Choose or drop a spreadsheet", "Tabelle wählen oder hier ablegen") +
      "<small>CSV · TSV · XLSX · 8 MB · 2,000 " +
      l("rows", "Zeilen") +
      "</small></button>" +
      between(
        btn("sample", l("Sample CSV", "Beispiel-CSV"), Download, "link"),
        btn("testData", l("Try sample data", "Beispiel testen"), null, "link"),
      ) +
      field(
        l(
          "Or paste a table with column headers",
          "Oder Tabelle mit Spaltennamen einfügen",
        ),
        '<textarea id="paste" placeholder="name,barcode,quantity"></textarea>',
      ) +
      btn("paste", l("Read table", "Tabelle lesen"), ClipboardList, "outline") +
      "<small>" +
      l(
        "Processed locally. Format barcode cells as text. Use only this delivery’s received quantity.",
        "Lokale Verarbeitung. Barcodes als Text formatieren. Nur den aktuellen Wareneingang angeben.",
      ) +
      "</small>",
  );
  $("#drop").ondragover = (e) => e.preventDefault();
  $("#drop").ondrop = async (e) => {
    e.preventDefault();
    await loadRaw(e.dataTransfer.files[0]);
  };
}
async function loadRaw(file) {
  try {
    if (!file || file.size > 8000000) throw Error();
    raw = spreadsheet(new Uint8Array(await file.arrayBuffer()));
    const heads = raw[0],
      proposed = guess(heads);
    const options = { "-1": l("Ignore", "Ignorieren") };
    heads.forEach((v, i) => (options[i] = v || "#" + (i + 1)));
    dialog(
      l("Map columns", "Spalten zuordnen"),
      "<p>" +
        esc(file.name || l("Table", "Tabelle")) +
        " · " +
        (raw.length - 1) +
        " " +
        l("items", "Einträge") +
        "</p>" +
        '<div class="scroll"><table>' +
        raw
          .slice(0, 3)
          .map(
            (r) =>
              "<tr>" +
              r.map((v) => "<td>" + esc(v) + "</td>").join("") +
              "</tr>",
          )
          .join("") +
        "</table></div>" +
        row(
          ...fields.map((f, i) =>
            field(
              fieldNames[f],
              sel(options, proposed[i], 'data-map="' + f + '"'),
            ),
          ),
        ) +
        "<small>" +
        l(
          "Received overrides Quantity. Only map Received for this shipment. A barcode column is required.",
          "Erhalten überschreibt Anzahl. Verwende nur die Menge dieser Lieferung. Eine Barcode-Spalte ist erforderlich.",
        ) +
        "</small>" +
        field(
          l("Queue action", "Druckliste"),
          sel(
            {
              replace: l("Replace queue", "Liste ersetzen"),
              append: l("Add to queue", "Zur Liste hinzufügen"),
            },
            untouched ? "replace" : "append",
            'id="strategy"',
          ),
        ) +
        btn(
          "apply",
          l("Import items", "Einträge importieren"),
          Check,
          "primary",
        ),
      true,
    );
  } catch {
    fail(
      l(
        "Use a valid CSV or XLSX with headers and 1–2,000 rows.",
        "CSV oder XLSX mit Kopfzeile und 1–2.000 Zeilen verwenden.",
      ),
    );
  }
}
function setRows(next, append) {
  if (!next.length || next.length + (append ? rows.length : 0) > 2000) {
    fail(l("The queue holds up to 2,000 rows.", "Maximal 2.000 Einträge."));
    return;
  }
  if (append && rows.length === 1 && !active().code && !active().name)
    append = false;
  current = append ? rows.length : 0;
  rows = append ? rows.concat(next) : next;
  untouched = false;
  tab = "content";
  view = "single";
  sheetPage = 0;
  close();
  refresh();
}
function apply() {
  const map = $$("[data-map]").map((s) => +s.value);
  if (map[4] < 0) {
    fail(
      l(
        "Select a barcode column or explicitly select the SKU as the barcode.",
        "Bitte die Spalte mit dem Barcode oder ausdrücklich die SKU wählen.",
      ),
    );
    return;
  }
  if (map[6] >= 0 && map[7] < 0) {
    fail(
      l(
        "Map Received too, or ignore Ordered.",
        "Erhalten zuordnen oder Bestellt ignorieren.",
      ),
    );
    return;
  }
  let next;
  try {
    next = mapped(raw.slice(1), map);
  } catch {
    return fail(
      l(
        "One of the cells exceeds 500 characters.",
        "Eine Zelle hat mehr als 500 Zeichen.",
      ),
    );
  }
  if (
    untouched &&
    $("#strategy").value === "replace" &&
    cfg.art === "shoe" &&
    cfg.format !== "QR"
  ) {
    cfg.art = "";
    cfg.hidden.push("art");
    const c = defaultLayout(map[7] >= 0 ? "receipt" : "simple");
    cfg.positions = c.positions;
    cfg.kind = c.kind;
  }
  setRows(next, $("#strategy").value === "append");
  raw = [];
}
function series() {
  dialog(
    l("Generate a series", "Serie erstellen"),
    field(
      l("Prefix", "Präfix"),
      input(
        page === "warehouse" ? "A-03-B-" : "SKU-",
        'id="prefix" maxlength="24"',
      ),
    ) +
      row(
        field(
          l("First number", "Startwert"),
          input(1, 'id="start" min="0" max="9999999"', "number"),
        ),
        field(
          l("Digits", "Stellen"),
          input(3, 'id="digits" min="1" max="10"', "number"),
        ),
      ) +
      field(
        l("Number of items", "Artikelanzahl"),
        input(10, 'id="amount" min="1" max="2000"', "number"),
      ) +
      field(
        l("Queue action", "Druckliste"),
        sel(
          {
            replace: l("Replace queue", "Liste ersetzen"),
            append: l("Add to queue", "Zur Liste hinzufügen"),
          },
          untouched ? "replace" : "append",
          'id="strategy"',
        ),
      ) +
      btn("series", l("Create labels", "Etiketten erstellen"), Plus, "primary"),
  );
}
function createSeries() {
  const a = ["start", "digits", "amount"].map((k) => $("#" + k));
  if (a.some((el) => !el.value || !el.checkValidity()))
    return fail(issueText.amount);
  const [n, d, c] = a.map((el) => +el.value),
    prefix = $("#prefix").value;
  const next = Array.from({ length: c }, (_, i) => {
    const code = prefix + String(n + i).padStart(d, "0");
    return { ...blank(), sku: code, code, name: code };
  });
  if ($("#strategy").value === "replace") cfg = defaultLayout("warehouse");
  setRows(next, $("#strategy").value === "append");
}

function option(action, title, sub, ic) {
  return btn(
    action,
    "<span><b>" + title + "</b><small>" + sub + "</small></span>",
    ic,
    "option outline",
  );
}
function showExport() {
  dialog(
    l("Export", "Exportieren"),
    option(
      "pdf",
      "PDF",
      l(
        "Print-ready pages at the configured size",
        "Druckfertige Seiten in Originalgröße",
      ),
      FileText,
    ) +
      option(
        "zpl",
        "Zebra ZPL",
        cfg.dpi +
          " dpi · " +
          l(
            "Monochrome, one label per roll position",
            "Einfarbig, ein Etikett pro Position",
          ),
        Printer,
      ) +
      option(
        "report",
        l("Receiving report", "Eingangsbericht"),
        l(
          "CSV with counts, differences and checks",
          "CSV mit Anzahl, Differenzen und Prüfungen",
        ),
        FileSpreadsheet,
      ) +
      option(
        "csv",
        l("Queue as CSV", "Druckliste als CSV"),
        l("All item data and quantities", "Alle Artikel und Mengen"),
        FileDown,
      ) +
      option(
        "png",
        l("Current label as PNG", "Aktuelles Etikett als PNG"),
        "300 dpi · " + dimensions(cfg).join(" × ") + " mm",
        ImageIcon,
      ),
  );
}
let busy = false;
async function produce(type, allow = false) {
  if (busy || (type === "zpl" && !account.premium())) return;
  const list = type === "png" ? [active()] : rows;
  const { issues, warnings } = inspect(list, cfg);
  const n = total(list),
    bad = issues.findIndex((a) => a.length);
  if (bad !== -1) {
    if (type !== "png") current = bad;
    tab = "content";
    refresh();
    close();
    return fail(
      "#" +
        (current + 1) +
        " · " +
        issues[bad].map((k) => issueText[k]).join(", "),
    );
  }
  if (!n || n > 10000)
    return fail(
      l(
        "Select 1–10,000 labels per export.",
        "1–10.000 Etiketten pro Export wählen.",
      ),
    );
  if (!allow && warnings.some((a) => a.length))
    return dialog(
      l("Review the queue", "Liste prüfen"),
      "<p>" +
        l(
          "Some items have duplicate codes or received quantities above the order. Inspect the queue or continue with these values.",
          "Doppelte Codes oder zu hohe Liefermengen gefunden. Prüfe die Liste oder fahre mit diesen Werten fort.",
        ) +
        "</p>" +
        row(
          btn("review", l("Review", "Prüfen"), null, "outline"),
          btn("allow:" + type, l("Continue", "Weiter"), null, "primary"),
        ),
    );
  if (type !== "png" && type !== "zpl" && !validPaper(cfg))
    return fail(issueText.paper);
  if (cfg.hidden.includes("symbol") && allow !== "hidden")
    return dialog(
      l("Code hidden", "Code ausgeblendet"),
      "<p>" +
        l(
          "The barcode or QR symbol is hidden in this layout.",
          "Der Code ist in dieser Vorlage ausgeblendet.",
        ) +
        "</p>" +
        btn(
          "hidden:" + type,
          l("Continue without a code", "Ohne Code fortfahren"),
          null,
          "primary",
        ),
    );
  close();
  const progress = $("#progress");
  busy = true;
  const copies = type === "png" ? 1 : n;
  try {
    progress.hidden = false;
    progress.innerHTML =
      "<span>" +
      l("Preparing labels…", "Etiketten werden erstellt…") +
      "</span>";
    await document.fonts.ready;
    let blob;
    if (type === "png") {
      const cn = document.createElement("canvas"),
        errs = paint(cn, cfg, active(), await getArt(cfg), 300);
      if (errs.length) throw Error(errs[0]);
      blob = await new Promise((resolve) => cn.toBlob(resolve));
    } else
      blob = await exportFile(
        list,
        cfg,
        type,
        (i, m) =>
          (progress.firstChild.textContent =
            l("Preparing", "Erstelle") + " " + i + " / " + m),
      );
    if (!(await account.meter(copies))) return;
    if (type === "print") {
      const url = URL.createObjectURL(blob);
      dialog(
        l("Print labels", "Etiketten drucken"),
        "<p>" +
          n +
          " " +
          l(
            (n === 1 ? "label" : "labels") +
              ". Print at Actual size (100%) and disable Fit to page.",
            (n === 1 ? "Etikett" : "Etiketten") +
              ". Drucke in Originalgröße (100 %) ohne Anpassung.",
          ) +
          '</p><iframe class="proof" title="PDF" src="' +
          url +
          '"></iframe>' +
          row(
            btn("printPDF", l("Print PDF", "PDF drucken"), Printer, "primary"),
            '<a class="btn outline" href="' +
              url +
              '" download="LabelFlow.pdf">' +
              l("Save PDF", "PDF speichern") +
              "</a>",
          ),
        true,
      );
      modal.addEventListener(
        "close",
        () => setTimeout(() => URL.revokeObjectURL(url), 2000),
        { once: true },
      );
    } else {
      download(blob, "LabelFlow." + type);
      toast(l("File prepared", "Datei erstellt"));
    }
  } catch (e) {
    fail(
      issueText[e.message] ||
        l(
          "Export failed. Try a smaller batch.",
          "Export fehlgeschlagen. Kleineren Stapel versuchen.",
        ),
    );
  } finally {
    busy = false;
    progress.hidden = true;
  }
}
function switchRow(i) {
  current = i;
  view = "single";
  tab = "content";
  refresh();
  if (innerWidth < 761) $(".editor").scrollIntoView({ block: "start" });
}
function tools() {
  dialog(
    nameTools,
    option(
      "sequence",
      l("Sequential SKU labels", "Fortlaufende Artikelnummern"),
      l("Prefix, starting number and quantity", "Präfix, Startwert und Menge"),
      ScanBarcode,
    ) +
      '<div class="gridLinks">' +
      $("#tools").innerHTML +
      "</div>",
  );
}
function help() {
  dialog(
    l("LabelFlow help", "LabelFlow-Hilfe"),
    $(".doc").innerHTML.split(
      "<h2>" + l("More label tools", "Weitere Werkzeuge"),
    )[0] +
      "<p>" +
      l(
        "Use Design to select, hide, resize or drag fields. Print setup adjusts the size and margins. ZPL output uses monochrome graphics. Test it on the target printer before a large run.",
        "Im Design-Tab kannst du Felder bewegen, skalieren und ausblenden. Unter Druck stellst du Maße und Ränder ein. ZPL enthält einfarbige Grafiken. Teste zuerst ein Muster.",
      ) +
      "</p>" +
      btn(
        "sample",
        l("Download sample CSV", "Beispiel-CSV laden"),
        FileDown,
        "outline",
      ),
  );
}
const az = () => l("New item", "Neuer Eintrag");
const actions = {
  close,
  help,
  tools,
  templates: showTemplates,
  export: showExport,
  import: showImport,
  sequence: series,
  series: createSeries,
  apply,
  menu: () =>
    dialog(
      "LabelFlow",
      navigation() + btn("workspace", l("Workspace", "Arbeitsbereich"), Users),
    ),
  studio: () => {
    close();
    if (page !== "product") location.href = de ? "/de/" : "/";
    else scrollTo(0, 0);
  },
  languages: () =>
    dialog(
      l("Language", "Sprache"),
      ["en", "de"]
        .map(
          (k) =>
            '<a class="btn outline" href="' +
            $('link[hreflang="' + k + '"]')
              .getAttribute("href")
              .replace("https://labelflow.lknzmzd.com", "") +
            '">' +
            (k === "en" ? "English" : "Deutsch") +
            (document.documentElement.lang === k ? icon(Check) : "") +
            "</a>",
        )
        .join(""),
    ),
  file: () => fileInput(".csv,.tsv,.xlsx", loadRaw),
  paste: () => loadRaw(new Blob([$("#paste").value])),
  testData: () => loadRaw(new Blob([csv(sampleRows)])),
  sample: () =>
    download(
      new Blob([csv(sampleRows)], { type: "text/csv" }),
      "LabelFlow-sample.csv",
    ),
  art: () => fileInput("image/png,image/jpeg,image/webp", uploadArt),
  removeArt: () => {
    cfg.art = "";
    cfg.hidden = [...new Set([...cfg.hidden, "art"])];
    refresh();
  },
  resetLayout: () => {
    const c = defaultLayout(cfg.format === "QR" ? "qr" : cfg.kind);
    cfg.positions = c.positions;
    cfg.hidden = c.hidden;
    refresh();
  },
  tab: (k) => {
    tab = k;
    if (tab === "design") view = "single";
    refresh();
  },
  use: (k) => {
    cfg = defaultLayout(k);
    if (untouched) rows = [demo(k)];
    else if (k === "product") {
      cfg.art = "";
      cfg.hidden.push("art");
    }
    tab = "content";
    view = "single";
    element = "name";
    close();
    refresh();
  },
  saveTemplate: () =>
    dialog(
      l("Save template", "Vorlage speichern"),
      field(
        l("Template name", "Vorlagenname"),
        input(names[cfg.kind], 'id="tpl" maxlength="60"'),
      ) +
        "<small>" +
        l(
          "Saves the layout and artwork without product data.",
          "Speichert Layout und Bild ohne Produktdaten.",
        ) +
        "</small>" +
        btn("store", l("Save template", "Vorlage speichern"), Save, "primary"),
    ),
  store: () => {
    const name = $("#tpl").value.trim();
    if (!name) return fail(l("Enter a name.", "Namen eingeben."));
    const next = [...templates, { name, cfg: structuredClone(cfg) }];
    if (!account.templatesAllowed(next.length)) return;
    if (save("templates", next)) {
      templates = next;
      close();
      toast(l("Template saved", "Vorlage gespeichert"));
    }
  },
  load: (i) => {
    cfg = cleanLayout(templates[i].cfg);
    close();
    refresh();
  },
  forget: (i) => {
    templates.splice(+i, 1);
    save("templates", templates);
    showTemplates();
  },
  jsonSave: () =>
    download(
      new Blob([JSON.stringify(cleanLayout(cfg))]),
      "LabelFlow-template.json",
    ),
  jsonLoad: () =>
    fileInput(".json", async (f) => {
      if (f.size > 1000000) throw Error();
      cfg = cleanLayout(JSON.parse(await f.text()));
      close();
      refresh();
    }),
  add: () => {
    if (rows.length >= 2000) return fail(issueText.amount);
    rows.push(blank());
    untouched = false;
    switchRow(rows.length - 1);
    $('[data-f="name"]').focus();
  },
  edit: (i) => switchRow(+i),
  copy: (i) => {
    if (rows.length >= 2000) return fail(issueText.amount);
    untouched = false;
    rows.splice(+i + 1, 0, { ...rows[i] });
    switchRow(+i + 1);
  },
  delete: (i) => {
    const removed = rows.splice(+i, 1)[0];
    if (!rows.length) rows = [blank()];
    current = clamp(current - (i < current ? 1 : 0), 0, rows.length - 1);
    untouched = false;
    refresh();
  },
  queueMenu: () =>
    dialog(
      l("Print queue", "Druckliste"),
      btn(
        "sequence",
        l("Generate a series", "Serie erstellen"),
        Barcode,
        "outline",
      ) +
        btn(
          "csv",
          l("Export queue", "Druckliste exportieren"),
          FileDown,
          "outline",
        ) +
        btn(
          "clear",
          l("Clear queue", "Druckliste leeren"),
          Trash2,
          "outline bad",
        ),
    ),
  clear: () =>
    dialog(
      l("Clear all items?", "Alle Einträge entfernen?"),
      btn(
        "clearYes",
        l("Yes, clear the queue", "Ja, Druckliste leeren"),
        Trash2,
        "outline bad",
      ),
    ),
  clearYes: () => {
    rows = [blank()];
    untouched = false;
    current = 0;
    cfg = defaultLayout("simple");
    close();
    refresh();
  },
  generate: () => {
    active().code = "SKU-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    untouched = false;
    refresh();
  },
  single: () => {
    view = "single";
    zoom = 1;
    draw();
  },
  sheet: () => {
    view = "sheet";
    zoom = 1;
    sheetPage = 0;
    draw();
  },
  inc: () => {
    active().quantity = clamp(qty(active()) + 1, 0, 10000);
    untouched = false;
    refresh();
  },
  dec: () => {
    active().quantity = clamp(qty(active()) - 1, 0, 10000);
    untouched = false;
    refresh();
  },
  plusZoom: () => {
    zoom = Math.min(3, zoom + 0.1);
    fit();
  },
  minusZoom: () => {
    zoom = Math.max(0.3, zoom - 0.1);
    fit();
  },
  fit: () => {
    zoom = 1;
    fit();
  },
  resetZoom: () => {
    zoom = 1;
    fit();
  },
  full: () => {
    const full = $(".canvasCard").classList.toggle("full");
    $('[data-a="full"]').innerHTML = icon(full ? Minimize2 : Maximize2);
    fit();
  },
  prev: () => paginate(-1),
  next: () => paginate(1),
  csv: () =>
    download(
      new Blob([csv(rows, { columns: fields })], { type: "text/csv" }),
      "LabelFlow-queue.csv",
    ),
  report: () =>
    account.premium() &&
    download(
      new Blob([report(rows, cfg)], { type: "text/csv" }),
      "LabelFlow-receiving.csv",
    ),
  print: () => produce("print"),
  pdf: () => produce("pdf"),
  zpl: () => produce("zpl"),
  png: () => produce("png"),
  allow: (t) => produce(t, true),
  hidden: (t) => produce(t, "hidden"),
  printPDF: () => {
    try {
      $(".proof").contentWindow.print();
    } catch {
      fail(
        l(
          "Save the PDF and print it in your PDF reader.",
          "PDF speichern und im PDF-Programm drucken.",
        ),
      );
    }
  },
  review: () => {
    close();
    $(".queue").scrollIntoView({ block: "center" });
  },
  privacy: () =>
    dialog(
      l("Privacy", "Datenschutz"),
      "<p>" +
        l(
          "Files, artwork, queue data and local templates are processed in this browser. The workspace uses local storage on this device. No advertising trackers or tracking cookies are included.",
          "Dateien, Bilder, Drucklisten und lokale Vorlagen werden im Browser verarbeitet. Der Arbeitsbereich nutzt lokalen Speicher. Keine Werbetracker oder Tracking-Cookies.",
        ) +
        "</p><p>" +
        l(
          "Hosting providers process requests for delivery and security. If enabled, payments are handled by Stripe. A connected workspace sends its access key, print counts and explicitly shared layouts including any embedded images to the workspace service. Do not share confidential designs.",
          "Hosting-Anbieter verarbeiten Anfragen für Bereitstellung und Sicherheit. Zahlungen erfolgen bei Aktivierung über Stripe. Verbundene Arbeitsbereiche übertragen Zugangsschlüssel, Druckmengen und ausdrücklich geteilte Layouts einschließlich Bildern an den Dienst.",
        ) +
        '</p><a href="mailto:ilkinazimzade@lknzmzd.com">LKNZMZD · ilkinazimzade@lknzmzd.com</a>' +
        btn(
          "clearLocal",
          l("Clear local data", "Lokale Daten löschen"),
          Trash2,
          "outline",
        ),
    ),
  clearLocal: () =>
    dialog(
      l(
        "Remove all local LabelFlow data?",
        "Alle lokalen LabelFlow-Daten löschen?",
      ),
      "<p>" +
        l(
          "Export templates and back up your workspace key first. This will not cancel a subscription.",
          "Vorlagen und Zugangsschlüssel zuerst sichern. Ein Abo wird dadurch nicht gekündigt.",
        ) +
        "</p>" +
        btn(
          "wipe",
          l("Delete local data", "Lokale Daten löschen"),
          Trash2,
          "outline bad",
        ),
    ),
  wipe: () => {
    clearTimeout(saveTimer);
    window.removeEventListener("pagehide", flush);
    Object.keys(localStorage)
      .filter((k) => k.startsWith(bucket))
      .forEach((k) => localStorage.removeItem(k));
    location.reload();
  },
  ...account.actions,
};
function paginate(step) {
  if (view === "sheet") {
    sheetPage = clamp(
      sheetPage + step,
      0,
      Math.max(0, formula(cfg, total(rows)) - 1),
    );
    draw();
  } else switchRow((current + step + rows.length) % rows.length);
}
document.addEventListener("click", async (e) => {
  const a = e.target.closest("[data-a]");
  if (!a) return;
  e.preventDefault();
  const [cmd, arg] = a.dataset.a.split(":");
  try {
    await actions[cmd]?.(arg);
  } catch (err) {
    fail(err.message || l("Action failed", "Aktion fehlgeschlagen"));
  }
});
document.addEventListener("keydown", (e) => {
  if (modal.open) return;
  if (e.key === "Escape" && $(".canvasCard.full")) actions.full();
  if (e.target.dataset.el && e.key.startsWith("Arrow")) {
    e.preventDefault();
    element = e.target.dataset.el;
    const i = ["ArrowRight", "ArrowLeft"].includes(e.key) ? 0 : 1;
    adjust(
      i,
      cfg.positions[element][i] +
        (["ArrowUp", "ArrowLeft"].includes(e.key) ? -1 : 1),
    );
    panel();
    $(".handle.selected")?.focus();
  }
});
modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      close();
  }
});
refresh();
document.fonts.ready.then(() => draw());
account.init();
