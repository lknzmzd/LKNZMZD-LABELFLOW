import fs from "node:fs";
import assert from "node:assert/strict";
const read = (f) => fs.readFileSync("dist/" + f, "utf8");
const routes = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(
  (m) => m[1],
);
assert.equal(new Set(routes).size, 18);
const title = new Set();
for (const href of routes) {
  const u = new URL(href),
    s = read(u.pathname.slice(1) + "index.html");
  assert.equal(u.host, "labelflow.lknzmzd.com");
  assert.ok(s.includes('rel="canonical" href="' + href + '"'));
  assert.equal(s.match(/<h1>/g).length, 1);
  title.add(s.match(/<title>(.*?)<\/title>/)[1]);
  for (const match of s.matchAll(
    /hreflang="(?:en|de|x-default)" href="([^"]+)"/g,
  ))
    assert.ok(routes.includes(match[1]));
  assert.equal(
    JSON.parse(s.match(/application\/ld\+json">(.+?)<\/script>/)[1]).url,
    href,
  );
  for (const link of s.matchAll(/(?:href|src)="(\/[^"]*)"/g))
    assert.ok(fs.existsSync("dist" + link[1]), link[1]);
}
assert.equal(title.size, 18);
assert.match(
  read("robots.txt"),
  /Sitemap: https:\/\/labelflow.lknzmzd.com\/sitemap.xml/,
);
assert.ok(!read("app.js").includes("STRIPE_SECRET_KEY"));
console.log(
  "18 localized routes, titles, canonical URLs, alternate links, metadata and assets verified.",
);
