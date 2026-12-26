export function mountAccount({
  $,
  btn,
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
  getLayout,
  applyLayout,
}) {
  let key = read("access", ""),
    state = null,
    billing = false;
  const month = () => "used." + new Date().toISOString().slice(0, 7);
  const title = l("Workspace", "Arbeitsbereich");
  const err = l(
    "Workspace unavailable. Check your key or try again later.",
    "Arbeitsbereich nicht verfügbar. Schlüssel prüfen oder später versuchen.",
  );
  const busy = l(
    "Monthly allowance exceeded. See Pricing.",
    "Monatliches Limit erreicht. Preise öffnen.",
  );
  async function api(path, body = {}, token = key) {
    const res = await fetch("/api/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, key: token }),
    });
    if (!res.ok)
      throw Error(
        res.status === 429
          ? busy
          : res.status === 413
            ? l(
                "Use a smaller image for team sharing.",
                "Kleineres Bild verwenden.",
              )
            : err,
      );
    return res.json();
  }
  const active = () => state && ["business", "pro"].includes(state.plan);
  const plus = (name, en, de) => btn(name, l(en, de), null, "outline");
  const big = (name, en, de) => btn(name, l(en, de), null, "primary");
  function pricing() {
    const plans = [
      [
        "Free",
        "0",
        [
          "100 " + l("labels per month", "Etiketten pro Monat"),
          l("2 local templates", "2 lokale Vorlagen"),
          "CSV, XLSX, PDF, PNG",
        ],
      ],
      [
        "Pro",
        "7.99",
        [
          "5,000 " + l("labels per month", "Etiketten pro Monat"),
          l("More saved templates", "Mehr lokale Vorlagen"),
          l("Thermal ZPL and reports", "Thermo-ZPL und Berichte"),
        ],
      ],
      [
        "Business",
        "24.99",
        [
          l("No monthly label cap", "Kein Monatslimit"),
          l("Shared team layouts", "Teamvorlagen"),
          l("Manage team members", "Mitglieder verwalten"),
        ],
      ],
    ];
    dialog(
      l("Plans and pricing", "Tarife und Preise"),
      (billing
        ? ""
        : "<p>" +
          l(
            "Free preview. All local tools are unlocked. Paid subscriptions and online teams are not active here.",
            "Kostenlose Vorschau. Alle lokalen Funktionen sind freigeschaltet. Abos und Online-Teams sind hier nicht aktiv.",
          ) +
          "</p>") +
        '<div class="choices pricing">' +
        plans
          .map(
            ([plan, price, features], i) =>
              "<section><h3>" +
              plan +
              '</h3><div class="price">€' +
              price +
              "<small>/ " +
              l("month", "Monat") +
              "</small></div><ul>" +
              features.map((f) => "<li>" + f + "</li>").join("") +
              "</ul>" +
              (i === 0
                ? plus("close", "Back to studio", "Zum Studio")
                : billing && !key
                  ? big(
                      "checkout:" + plan.toLowerCase(),
                      "Select " + plan,
                      plan + " wählen",
                    )
                  : key
                    ? plus("workspace", "Workspace", "Arbeitsbereich")
                    : "<small>" + l("Planned", "Geplant") + "</small>") +
              "</section>",
          )
          .join("") +
        "</div><small>" +
        l(
          "One job supports 2,000 rows and up to 10,000 labels. Local template storage depends on browser capacity.",
          "Ein Auftrag umfasst bis zu 2.000 Zeilen und 10.000 Etiketten. Vorlagen sind vom Browserspeicher abhängig.",
        ) +
        "</small>",
      true,
    );
  }
  function workspace() {
    const owner = state?.owner,
      team = state?.plan === "business";
    const actions = team
      ? "<hr><h3>" +
        l("Team designs", "Teamvorlagen") +
        "</h3>" +
        field(
          l("Layout name", "Vorlagenname"),
          input("", 'id="sharedName" maxlength="60"'),
        ) +
        big(
          "share",
          "Share current layout and artwork",
          "Design mit Bild teilen",
        ) +
        state.layouts
          .map(
            (t) =>
              '<div class="between">' +
              btn("shared:" + t.id, esc(t.name), null, "outline") +
              (owner ? plus("remove:" + t.id, "Remove", "Entfernen") : "") +
              "</div>",
          )
          .join("") +
        (owner
          ? "<hr><h3>" +
            l("Members", "Mitglieder") +
            "</h3>" +
            field(
              l("Member name", "Name"),
              input("", 'id="memberName" maxlength="60"'),
            ) +
            plus(
              "invite",
              "Create member key",
              "Mitgliedsschlüssel erstellen",
            ) +
            state.members
              .map(
                (t) =>
                  '<div class="between">' +
                  esc(t.name) +
                  plus("revoke:" + t.id, "Revoke", "Entziehen") +
                  "</div>",
              )
              .join("")
          : "")
      : "";
    dialog(
      title,
      "<p>" +
        l("Labels exported this month", "Diesen Monat exportiert") +
        " · " +
        (state?.used ?? read(month(), 0)) +
        "</p>" +
        "<h3>" +
        esc(
          state?.plan?.toUpperCase() ||
            (billing ? "Free" : l("Local preview", "Lokale Vorschau")),
        ) +
        "</h3>" +
        (key
          ? plus(
              "backup",
              "Show my private key",
              "Meinen privaten Schlüssel anzeigen",
            ) + plus("logout", "Disconnect", "Trennen")
          : "<p>" +
            l(
              "This browser saves your queue and templates locally. Export a copy before clearing site data.",
              "Druckliste und Vorlagen bleiben im Browser. Sichere sie vor dem Löschen.",
            ) +
            "</p>") +
        (owner
          ? plus(
              "portal",
              "Manage subscription with Stripe",
              "Abo bei Stripe verwalten",
            )
          : "") +
        (billing && !key
          ? field(
              l("Existing workspace key", "Arbeitsbereichsschlüssel"),
              input("", 'id="access" autocomplete="off"', "password"),
            ) + plus("connect", "Connect", "Verbinden")
          : "") +
        actions +
        plus("pricing", "View plans", "Preise") +
        plus(
          "privacy",
          "Privacy and local data",
          "Datenschutz und lokale Daten",
        ),
    );
  }
  function showKey(value) {
    dialog(
      l("Private workspace key", "Privater Zugangsschlüssel"),
      "<p>" +
        l(
          "Keep this key in a password manager. Anyone with the key has its access rights. An owner key also controls billing.",
          "Verwahre diesen Schlüssel im Passwortmanager. Er gewährt Zugriff auf den Arbeitsbereich. Inhaberschlüssel erlauben auch die Abrechnung.",
        ) +
        "</p>" +
        field(l("Key", "Schlüssel"), input(value, 'readonly id="copyKey"')) +
        plus("copyKey", "Copy key", "Schlüssel kopieren") +
        plus("workspace", "Back", "Zurück"),
    );
  }
  function redirect(url, host) {
    if (new URL(url).origin !== "https://" + host) throw Error(err);
    location.assign(url);
  }
  async function sync() {
    state = await api("status");
    workspace();
  }
  async function init() {
    const q = new URLSearchParams(location.search);
    if (location.protocol === "file:") return;
    try {
      const r = await fetch("/api/config", { cache: "no-store" });
      if (!r.ok || !r.headers.get("Content-Type")?.includes("application/json"))
        return;
      billing = (await r.json()).billing === true;
      if (!billing) return;
      if (q.has("checkout") && read("pending", "")) {
        const candidate = read("pending", "");
        const s = await api(
          "activate",
          { session: q.get("checkout") },
          candidate,
        );
        if (!save("access", candidate)) return;
        key = candidate;
        state = s;
        save("pending", "");
        history.replaceState(null, "", location.pathname);
        showKey(key);
      } else if (key) state = await api("status");
    } catch {
      if (key || q.has("checkout")) toast(err);
    }
  }
  const actions = {
    workspace,
    pricing,
    backup: () => showKey(key),
    copyKey: async () => {
      await navigator.clipboard.writeText($("#copyKey").value);
      $("#copyKey").select();
    },
    checkout: async (plan) => {
      if (!billing || key) return;
      const secret = Array.from(
          crypto.getRandomValues(new Uint8Array(48)),
          (v) => v.toString(16).padStart(2, "0"),
        ).join(""),
        candidate = secret.slice(0, 32) + "." + secret.slice(32);
      if (!save("pending", candidate)) return;
      const result = await api(
        "checkout",
        { plan, de: document.documentElement.lang === "de" },
        candidate,
      );
      redirect(result.url, "checkout.stripe.com");
    },
    portal: async () =>
      redirect((await api("portal")).url, "billing.stripe.com"),
    connect: async () => {
      const token = $("#access").value.trim();
      const s = await api("status", {}, token);
      if (save("access", token)) {
        key = token;
        state = s;
        workspace();
      }
    },
    logout: () =>
      dialog(
        l("Keep a copy of your key first", "Schlüssel zuerst sichern"),
        "<p>" +
          l(
            "Signing out does not cancel payment. You will need the key to sign back in.",
            "Trennen kündigt das Abo nicht. Zum Verbinden benötigst du den Schlüssel.",
          ) +
          "</p>" +
          plus("backup", "Show key", "Schlüssel anzeigen") +
          plus("disconnect", "Disconnect device", "Gerät trennen"),
      ),
    disconnect: () => {
      save("access", "");
      key = "";
      state = null;
      workspace();
    },
    invite: async () => {
      const name = $("#memberName").value.trim();
      if (!name) return;
      const reply = await api("invite", { name });
      state = await api("status");
      showKey(reply.key);
    },
    revoke: async (id) => {
      await api("revoke", { id });
      await sync();
    },
    remove: async (id) => {
      await api("remove", { id });
      await sync();
    },
    shared: async (id) => applyLayout((await api("get", { id })).layout),
    share: async () => {
      const name = $("#sharedName").value.trim();
      if (!name) return fail(l("Enter a name.", "Namen eingeben."));
      await api("share", { name, layout: cleanLayout(getLayout()) });
      await sync();
    },
  };
  return {
    init,
    actions,
    templatesAllowed: (n) => {
      if (!billing || active() || n <= 2) return true;
      pricing();
      return false;
    },
    premium: () => {
      if (!billing || active()) return true;
      pricing();
      return false;
    },
    meter: async (n) => {
      if (billing && active()) {
        state.used = (await api("use", { count: n })).used;
        return true;
      }
      const k = month(),
        sum = read(k, 0) + n;
      if (billing && sum > 100) {
        pricing();
        return false;
      }
      save(k, sum);
      return true;
    },
  };
}
