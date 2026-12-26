import { barcode, dimensions, slot, paper, qty, total } from "./engine.mjs";
import { shoe } from "./art.mjs";
import { PDFDocument, rgb } from "pdf-lib";

let lastSrc, lastImage;
export function getArt(c) {
  const src =
    c.art === "shoe"
      ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(shoe(c.accent))
      : c.art;
  if (!src) return Promise.resolve(null);
  if (src !== lastSrc) {
    lastSrc = src;
    lastImage = new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => rej(Error("image"));
      img.src = src;
    });
  }
  return lastImage;
}
export function paint(canvas, c, r, img, dpi = 300) {
  const [w, h] = dimensions(c);
  const W = (canvas.width = Math.round((w * dpi) / 25.4)),
    H = (canvas.height = Math.round((h * dpi) / 25.4));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, W, H);
  const errors = [];
  for (const [key, rect] of Object.entries(c.positions)) {
    if (c.hidden.includes(key)) continue;
    const [x, y, a, b] = rect.map((n, i) =>
      Math.round((n * (i % 2 ? H : W)) / 100),
    );
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#11151c";
    ctx.textBaseline = "middle";
    if (key === "symbol") {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, a, b);
      ctx.fillStyle = "#000";
      try {
        const { size, grid, bits } = barcode(r.code, c.format);
        if (grid) {
          const m = Math.floor(Math.min(a, b) / (size + 8)),
            dx = Math.round((a - m * size) / 2),
            dy = Math.round((b - m * size) / 2);
          if (m < 2) errors.push("dense");
          grid.forEach((v, i) => {
            if (v)
              ctx.fillRect(
                dx + (i % size) * m,
                dy + Math.floor(i / size) * m,
                m,
                m,
              );
          });
        } else {
          const quiet = 12,
            full = bits.length + quiet * 2,
            scale = a / full;
          if (scale < 2) errors.push("dense");
          const step = Math.floor(scale),
            left = Math.round((a - step * bits.length) / 2);
          for (let i = 0; i < bits.length; i++)
            if (bits[i] === "1") ctx.fillRect(left + i * step, 0, step, b);
        }
      } catch {
        errors.push("invalid");
      }
    } else if (key === "art" && img) {
      const ratio = Math.min(a / img.width, b / img.height);
      ctx.drawImage(
        img,
        (a - img.width * ratio) / 2,
        (b - img.height * ratio) / 2,
        img.width * ratio,
        img.height * ratio,
      );
    } else if (key === "rule") {
      ctx.fillStyle = "#a5adb7";
      ctx.fillRect(0, 0, a, Math.max(1, b));
    } else if (key !== "art") {
      const v = String(key === "value" ? r.code : (r[key] ?? ""));
      let size = b * (key === "price" ? 0.79 : 0.87);
      const brand =
        key === "brand" && v && c.kind === "product" && c.art === "shoe";
      const pad = brand ? Math.min(a * 0.25, b * 1.35) : 0;
      if (brand) {
        ctx.save();
        ctx.fillStyle = c.accent;
        ctx.scale(pad / 100, b / 100);
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          const end = 82 - i * 16;
          ctx.moveTo(i * 25, 82);
          ctx.lineTo(i * 25 + 25, 12 + i * 16);
          ctx.lineTo(i * 25 + 46, 12 + i * 16);
          ctx.lineTo(i * 25 + 22, 82);
          ctx.fill();
        }
        ctx.restore();
      }
      const font = key === "value" ? "monospace" : c.font;
      const weight =
        { brand: 850, price: 750, variant: 500, value: 500 }[key] || 740;
      const set = () => {
        ctx.font =
          (brand ? "italic " : "") +
          weight +
          " " +
          size +
          "px " +
          font +
          ", sans-serif";
        if ("letterSpacing" in ctx)
          ctx.letterSpacing =
            (key === "value" ? 0.12 : key === "brand" ? 0.015 : -0.025) * size +
            "px";
      };
      set();
      size *= Math.min(1, (a - pad) / Math.max(1, ctx.measureText(v).width));
      set();
      if (key === "variant") ctx.fillStyle = "#434b59";
      ctx.textAlign =
        key === "value" ? "center" : key === "price" ? "right" : "left";
      ctx.fillText(
        v,
        key === "value" ? a / 2 : key === "price" ? a : pad,
        b * 0.54,
        a - pad,
      );
    }
    ctx.restore();
  }
  return errors;
}
export function graphic(canvas, copies = 1) {
  const W = canvas.width,
    H = canvas.height,
    B = Math.ceil(W / 8),
    data = canvas.getContext("2d").getImageData(0, 0, W, H).data;
  let str = "";
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < B; x++) {
      let byte = 0;
      for (let i = 0; i < 8; i++) {
        const ix = x * 8 + i,
          k = (y * W + ix) * 4;
        if (
          ix < W &&
          data[k] * 0.299 + data[k + 1] * 0.587 + data[k + 2] * 0.114 < 155
        )
          byte |= 128 >> i;
      }
      str += byte.toString(16).padStart(2, "0").toUpperCase();
    }
  }
  let job = "^XA^PW" + W + "^LL" + H;
  const chunk = Math.floor(99000 / B);
  for (let y = 0; y < H; y += chunk) {
    const n = B * Math.min(H - y, chunk);
    job +=
      "^FO0," +
      y +
      "^GFA," +
      n +
      "," +
      n +
      "," +
      B +
      "," +
      str.slice(2 * B * y, 2 * (B * y + n)) +
      "^FS";
  }
  return job + "^PQ" + copies + "^XZ\n";
}
export const formula = (c, n) => {
  const p = paper(c);
  return Math.ceil((p.skip + n) / p.cap);
};
export function validPaper(c) {
  const p = paper(c);
  return p.cap > 0 && p.skip >= 0 && p.skip < p.cap && Number.isInteger(p.skip);
}
export async function exportFile(rows, c, type, progress = () => {}) {
  if (type !== "zpl" && !validPaper(c)) throw Error("paper");
  const canvas = document.createElement("canvas"),
    img = await getArt(c),
    zpl = type === "zpl";
  const doc = zpl ? null : await PDFDocument.create(),
    parts = [];
  const pp = paper(c),
    mm = 72 / 25.4;
  let index = 0,
    page,
    bytes = 0;
  if (!zpl) {
    doc.setCreator("LKNZMZD LabelFlow");
    doc.setTitle("LabelFlow · " + total(rows) + " labels");
  }
  for (const [i, r] of rows.entries()) {
    if (!qty(r)) continue;
    const errors = paint(canvas, c, r, img, zpl ? c.dpi : 300);
    if (errors.length) throw Error(errors[0]);
    if (zpl) {
      const s = graphic(canvas, qty(r));
      bytes += s.length;
      parts.push(s);
    } else {
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      bytes += blob.size;
      const png = await doc.embedPng(await blob.arrayBuffer());
      await png.embed();
      for (let j = 0; j < qty(r); j++, index++) {
        const a = slot(index, c);
        if (!page || a.page >= doc.getPageCount())
          page = doc.addPage([pp.w * mm, pp.h * mm]);
        const box = {
          x: a.x * mm,
          y: (pp.h - a.y - a.h) * mm,
          width: a.w * mm,
          height: a.h * mm,
        };
        page.drawImage(png, box);
        if (c.mode === "sheet" && c.marks)
          page.drawRectangle({
            ...box,
            borderWidth: 0.32,
            borderColor: rgb(0.68, 0.7, 0.74),
          });
      }
    }
    if (bytes > 64000000) throw Error("memory");
    if (i % 5 === 0) {
      progress(i + 1, rows.length);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  return zpl
    ? new Blob(parts, { type: "text/plain" })
    : new Blob([await doc.save()], { type: "application/pdf" });
}
