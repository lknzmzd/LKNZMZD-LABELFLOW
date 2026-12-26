// Paid workspaces are opt-in. Keys never enter a URL, a log or an analytics event.
const json = (obj, status = 200) =>
  Response.json(obj, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const deny = (status = 403) =>
  json({ error: status === 429 ? "limit" : "unavailable" }, status);
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export async function digest(key) {
  return hex(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)),
  );
}
const enabled = (env) =>
  Boolean(
    env.STRIPE_SECRET_KEY &&
    env.PRO_PRICE_ID &&
    env.BUSINESS_PRICE_ID &&
    env.ACCOUNTS,
  );
async function stripe(env, path, body, idempotency) {
  const headers = { Authorization: "Bearer " + env.STRIPE_SECRET_KEY };
  if (idempotency) headers["Idempotency-Key"] = idempotency;
  const res = await fetch("https://api.stripe.com/v1/" + path, {
    method: body ? "POST" : "GET",
    headers,
    body: body ? new URLSearchParams(body) : undefined,
  });
  if (!res.ok) throw Error("Stripe unavailable");
  return res.json();
}
export function tier(sub, env) {
  if (!sub || !["active", "trialing"].includes(sub.status)) return "inactive";
  const id = sub.items?.data?.[0]?.price?.id;
  return id && id === env.BUSINESS_PRICE_ID
    ? "business"
    : id && id === env.PRO_PRICE_ID
      ? "pro"
      : "inactive";
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (!u.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (u.pathname === "/api/config")
      return json({ billing: enabled(env) && u.origin === env.SITE_ORIGIN });
    if (!enabled(env) || u.origin !== env.SITE_ORIGIN) return deny(503);
    if (
      req.method !== "POST" ||
      req.headers.get("Origin") !== u.origin ||
      req.headers.get("Content-Type") !== "application/json"
    )
      return deny();
    if (
      !req.headers.has("content-length") ||
      +req.headers.get("content-length") > 120000
    )
      return deny(413);
    let body;
    try {
      body = await req.json();
    } catch {
      return deny(400);
    }
    const action = u.pathname.slice(5);
    if (
      !body ||
      typeof body.key !== "string" ||
      !/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(body.key)
    )
      return deny(400);
    const [id, secret] = body.key.split("."),
      identity = await digest(secret);
    delete body.key;
    try {
      if (action === "checkout") {
        const cost =
          body.plan === "pro" ? 799 : body.plan === "business" ? 2499 : null;
        if (!cost) return deny(400);
        const price =
          body.plan === "pro" ? env.PRO_PRICE_ID : env.BUSINESS_PRICE_ID;
        const product = await stripe(
          env,
          "prices/" + encodeURIComponent(price),
        );
        if (
          !product.active ||
          product.currency !== "eur" ||
          product.unit_amount !== cost ||
          product.recurring?.interval !== "month" ||
          product.recurring.interval_count !== 1
        )
          return deny(409);
        const target = env.SITE_ORIGIN + (body.de ? "/de/" : "/");
        const session = await stripe(
          env,
          "checkout/sessions",
          {
            mode: "subscription",
            "line_items[0][price]": price,
            "line_items[0][quantity]": "1",
            client_reference_id: id + "-" + identity,
            success_url: target + "?checkout={CHECKOUT_SESSION_ID}",
            cancel_url: target + "?cancelled=1",
          },
          "checkout-" + id + "-" + identity.slice(0, 20),
        );
        return json({ url: session.url });
      }
      const ns = env.ACCOUNTS,
        stub = ns.get(ns.idFromName(id));
      return await stub.fetch("https://workspace.internal/action", {
        method: "POST",
        body: JSON.stringify({ id, identity, action, body }),
      });
    } catch {
      return deny(502);
    }
  },
};
export class LabelAccount {
  constructor(ctx, env) {
    this.storage = ctx.storage;
    this.env = env;
  }
  async fetch(request) {
    const { id, identity, action, body } = await request.json(),
      db = this.storage,
      env = this.env;
    let meta = await db.get("meta");
    if (action === "activate" && !meta) {
      if (!/^cs_(live|test)_[a-zA-Z0-9]+$/.test(body.session)) return deny(400);
      const s = await stripe(env, "checkout/sessions/" + body.session);
      if (
        s.status !== "complete" ||
        s.mode !== "subscription" ||
        s.client_reference_id !== id + "-" + identity ||
        !s.subscription ||
        !s.customer
      )
        return deny();
      meta = {
        owner: identity,
        subscription: s.subscription,
        customer: s.customer,
      };
      await db.transaction(async (txn) => {
        if (await txn.get("meta")) throw Error("Already active");
        await txn.put("meta", meta);
      });
    }
    if (!meta) return deny();
    const owner = meta.owner === identity;
    if (!owner && !(await db.get("member:" + identity))) return deny();
    if (!owner && ["portal", "invite", "revoke", "remove"].includes(action))
      return deny();
    if (action === "portal" && owner) {
      const session = await stripe(env, "billing_portal/sessions", {
        customer: meta.customer,
        return_url: env.SITE_ORIGIN + "/",
      });
      return json({ url: session.url });
    }
    // Check current entitlement on every paid operation, including after cancellation.
    const sub = await stripe(
      env,
      "subscriptions/" + encodeURIComponent(meta.subscription),
    );
    const plan = tier(sub, env),
      month = "usage:" + new Date().toISOString().slice(0, 7);
    if (
      !owner &&
      (plan !== "business" || !(await db.get("member:" + identity)))
    )
      return deny();
    if (action === "status" || action === "activate") {
      const info = { owner, plan, used: (await db.get(month)) || 0 };
      if (plan === "business") {
        info.layouts = Array.from(
          (await db.list({ prefix: "layout:" })).values(),
          (x) => ({ id: x.id, name: x.name }),
        );
        if (owner)
          info.members = Array.from(
            (await db.list({ prefix: "member:" })).values(),
          );
      }
      return json(info);
    }
    if (plan === "inactive") return deny();
    if (action === "use") {
      const n = body.count;
      if (!Number.isInteger(n) || n < 1 || n > 10000) return deny(400);
      const used = await db.transaction(async (txn) => {
        const sum = ((await txn.get(month)) || 0) + n;
        if (plan === "pro" && sum > 5000) return null;
        await txn.put(month, sum);
        return sum;
      });
      return used === null ? deny(429) : json({ used });
    }
    if (plan !== "business") return deny();
    const name =
      typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
    if (action === "invite" && owner && name) {
      if ((await db.list({ prefix: "member:" })).size >= 50) return deny(429);
      const secret = random(),
        hash = await digest(secret);
      await db.put("member:" + hash, { name, id: hash });
      return json({ key: id + "." + secret });
    }
    if (
      action === "share" &&
      name &&
      body.layout &&
      typeof body.layout === "object"
    ) {
      if ((await db.list({ prefix: "layout:" })).size >= 50) return deny(429);
      const key = random();
      await db.put("layout:" + key, { id: key, name, layout: body.layout });
      return json({ ok: true });
    }
    if (!/^[a-f0-9]{64}$/.test(body.id)) return deny(400);
    if (action === "get") {
      const o = await db.get("layout:" + body.id);
      return o ? json(o) : deny(404);
    }
    if (owner && ["remove", "revoke"].includes(action)) {
      await db.delete((action === "remove" ? "layout:" : "member:") + body.id);
      return json({ ok: true });
    }
    return deny();
  }
}
