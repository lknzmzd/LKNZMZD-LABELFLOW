import test from "node:test";
import assert from "node:assert/strict";
import { zipSync, strToU8 } from "fflate";
import { DOMParser } from "@xmldom/xmldom";
import {
  example,
  barcode,
  cleanLayout,
  defaultLayout,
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
} from "./engine.mjs";
import { formula, validPaper, graphic } from "./print.mjs";
import worker, { LabelAccount, digest, tier } from "./worker.mjs";
const a = defaultLayout(),
  r = { ...example };
test("real barcode encoders and check digits", () => {
  for (const [format, value] of [
    ["EAN13", "4006381333931"],
    ["UPC", "012345678905"],
    ["CODE128", "A-42"],
    ["CODE39", "SAMPLE"],
  ]) {
    assert.match(barcode(value, format).bits, /^[01]+$/);
  }
  assert.throws(() => barcode("4006381333932", "EAN13"));
  assert.throws(() => barcode("012345678906", "UPC"));
  assert.throws(() => barcode("abc", "CODE39"));
  assert.throws(() => barcode("", "QR"));
  const qr = barcode("https://example.com/", "QR");
  assert.equal(qr.grid.length, qr.size ** 2);
});
test("partial receipts, missing entries, zero and duplicate codes", () => {
  const rows = [
    { ...r, ordered: 50, received: 30 },
    { ...r, code: "SK2", ordered: 40, received: 10 },
    { ...r, ordered: 5, received: "0" },
  ];
  assert.equal(total(rows), 40);
  assert.equal(qty(rows[2]), 0);
  assert.deepEqual(inspect(rows, a).warnings, [
    ["duplicate"],
    [],
    ["duplicate"],
  ]);
  assert.match(report(rows, a), /-20/);
  assert.deepEqual(inspect([{ ...r, code: "", ordered: "9" }], a).issues[0], [
    "missing",
    "receipt",
  ]);
  for (const n of [-1, 0.5, "NaN", 10001])
    assert.ok(inspect([{ ...r, quantity: n }], a).issues[0].includes("amount"));
});
test("German CSV, quotes, leading zeroes, formula escaping", () => {
  const [head, ...data] = spreadsheet(
    strToU8('Produkt;Barcode;Geliefert;Bestellt\r\n"Schuh; blau";000123;2;5'),
  );
  const [line] = mapped(data, guess(head));
  assert.equal(line.code, "000123");
  assert.equal(line.name, "Schuh; blau");
  assert.equal(qty(line), 2);
  assert.ok(csv([{ name: "=1+2" }]).includes("'=1+2"));
});
test("XLSX shared strings, inline values, sparse columns and relationships", () => {
  const sheet =
    '<worksheet><sheetData><row><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>Quantity</t></is></c></row><row><c r="A2" t="s"><v>1</v></c><c r="C2"><v>5</v></c></row></sheetData></worksheet>';
  const bytes = zipSync({
    "xl/workbook.xml": strToU8(
      '<workbook xmlns:r="r"><sheet r:id="rId3"/></workbook>',
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      '<Relationships><Relationship Id="rId3" Target="worksheets/sheet3.xml"/></Relationships>',
    ),
    "xl/worksheets/sheet3.xml": strToU8(sheet),
    "xl/sharedStrings.xml": strToU8(
      "<sst><si><t>Barcode</t></si><si><t>000021</t></si></sst>",
    ),
  });
  const [head, ...data] = spreadsheet(bytes, DOMParser);
  const [row] = mapped(data, guess(head));
  assert.equal(row.code, "000021");
  assert.equal(qty(row), 5);
});
test("layout bounds and non-images rejected", () => {
  for (const k of ["product", "warehouse", "shelf", "receipt", "qr", "simple"])
    assert.deepEqual(cleanLayout(defaultLayout(k)), defaultLayout(k));
  assert.throws(() => cleanLayout({ ...a, art: "https://remote/" }));
  const c = structuredClone(a);
  c.positions.name[2] = 101;
  assert.throws(() => cleanLayout(c));
});
test("8 on A4, correct page break, offset, roll and oversized rejection", () => {
  assert.equal(paper(a).cap, 8);
  assert.equal(formula(a, 40), 5);
  assert.equal(slot(8, a).page, 1);
  assert.equal(slot(7, { ...a, skip: 1 }).page, 1);
  assert.equal(slot(3, { ...a, mode: "roll" }).page, 3);
  assert.equal(paper({ ...a, mode: "roll" }).w, 100);
  assert.equal(
    validPaper({ ...a, size: "custom", width: 200, margin: 20 }),
    false,
  );
});
test("Zebra bitmap pads each row and encodes copies", () => {
  const canvas = {
    width: 9,
    height: 1,
    getContext: () => ({ getImageData: () => ({ data: new Uint8Array(36) }) }),
  };
  assert.equal(
    graphic(canvas, 3),
    "^XA^PW9^LL1^FO0,0^GFA,2,2,2,FF80^FS^PQ3^XZ\n",
  );
});
const env = {
  SITE_ORIGIN: "https://labelflow.lknzmzd.com",
  PRO_PRICE_ID: "price_p",
  BUSINESS_PRICE_ID: "price_b",
  STRIPE_SECRET_KEY: "dummy-test",
  ACCOUNTS: {},
};
test("Worker disabled by default, rejects cross-site use and invalid identity", async () => {
  const call = (action, body, origin = env.SITE_ORIGIN) =>
    worker.fetch(
      new Request(env.SITE_ORIGIN + "/api/" + action, {
        method: "POST",
        headers: {
          Origin: origin,
          "Content-Type": "application/json",
          "content-length": "2",
        },
        body: JSON.stringify(body),
      }),
      env,
    );
  assert.deepEqual(
    await (
      await worker.fetch(new Request("https://example.org/api/config"), {})
    ).json(),
    { billing: false },
  );
  assert.equal((await call("status", {}, "https://example.org")).status, 403);
  assert.equal((await call("status", {})).status, 400);
});
test("mocked Stripe and storage enforce activation, roles, revocation and monthly limit", async (t) => {
  const store = new Map(),
    storage = {
      get: (k) => store.get(k),
      put: (k, v) => store.set(k, v),
      delete: (k) => store.delete(k),
      list: ({ prefix }) =>
        new Map([...store].filter(([k]) => k.startsWith(prefix))),
      transaction: (fn) => fn(storage),
    };
  const account = new LabelAccount({ storage }, env);
  const id = "a".repeat(32),
    identity = await digest("owner");
  let sub = {
    status: "active",
    items: { data: [{ price: { id: env.PRO_PRICE_ID } }] },
  };
  const call = async (action, body = {}, who = identity) =>
    account.fetch(
      new Request("https://internal/", {
        method: "POST",
        body: JSON.stringify({ id, identity: who, action, body }),
      }),
    );
  t.mock.method(globalThis, "fetch", async (url) =>
    Response.json(
      url.includes("/checkout/")
        ? {
            status: "complete",
            mode: "subscription",
            subscription: "sub_1",
            customer: "cus_1",
            client_reference_id: id + "-" + identity,
          }
        : sub,
    ),
  );
  assert.equal(
    (await call("activate", { session: "cs_test_x" }, "wrong")).status,
    403,
  );
  assert.equal(
    (await (await call("activate", { session: "cs_test_x" })).json()).plan,
    "pro",
  );
  assert.equal((await call("use", { count: 5000 })).status, 200);
  assert.equal((await call("use", { count: 1 })).status, 429);
  assert.equal((await call("invite", { name: "Test" })).status, 403);
  sub.items.data[0].price.id = env.BUSINESS_PRICE_ID;
  const member = await digest(
    (await (await call("invite", { name: "Operator" })).json()).key.split(
      ".",
    )[1],
  );
  assert.equal((await call("status", {}, member)).status, 200);
  assert.equal((await call("portal", {}, member)).status, 403);
  assert.equal(
    (await call("share", { name: "Layout", layout: a }, member)).status,
    200,
  );
  await call("revoke", { id: member });
  assert.equal((await call("status", {}, member)).status, 403);
  sub.status = "canceled";
  assert.equal(tier(sub, env), "inactive");
  assert.equal((await call("use", { count: 1 })).status, 403);
});

test("empty quantities and blank receipts are not silently counted", () => {
  assert.ok(inspect([{ ...r, quantity: "" }], a).issues[0].includes("amount"));
  assert.ok(
    inspect(
      [{ ...r, received: "", ordered: "", receiving: true }],
      a,
    ).issues[0].includes("receipt"),
  );
  assert.ok(
    inspect(
      [{ ...r, received: "" }],
      defaultLayout("receipt"),
    ).issues[0].includes("receipt"),
  );
});
test("large thermal images are split into bounded Zebra graphic fields", () => {
  const canvas = {
    width: 800,
    height: 1200,
    getContext: () => ({
      getImageData: () => ({ data: new Uint8Array(800 * 1200 * 4) }),
    }),
  };
  const file = graphic(canvas, 2);
  assert.deepEqual(
    [...file.matchAll(/\^GFA,(\d+)/g)].map((m) => Number(m[1])),
    [99000, 21000],
  );
  assert.equal(file.match(/\^PQ2/g).length, 1);
});
