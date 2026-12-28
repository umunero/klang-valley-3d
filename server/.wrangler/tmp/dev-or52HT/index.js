var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// ../src/transit/notices.js
var HOUR = 36e5;
var DAY = 24 * HOUR;
var EARLY = 7 * DAY;
var LASTS = { official: DAY, report: 2 * HOUR };
var WHAT = { maintenance: "Maintenance", down: "Train down", delay: "Delays", crowded: "Very crowded", lift: "Lift or escalator broken", closed: "Station closed", other: "Notice" };
var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function timeOf(text) {
  const m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)$/.exec(text);
  if (!m) return null;
  const [y, mo, d, h, min] = m.slice(1).map(Number), at = new Date(Date.UTC(y, mo - 1, d, h, min));
  if (at.getUTCMonth() !== mo - 1 || at.getUTCDate() !== d || h > 23 || min > 59) return null;
  return at.getTime() - 8 * HOUR;
}
__name(timeOf, "timeOf");
function timeText(at) {
  const t = new Date(at + 8 * HOUR), two = /* @__PURE__ */ __name((n) => String(n).padStart(2, "0"), "two");
  return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}, ${two(t.getUTCHours())}:${two(t.getUTCMinutes())}`;
}
__name(timeText, "timeText");
function wrongWith(n, lines) {
  if (!n || typeof n !== "object") return "it is no notice";
  if (!Object.prototype.hasOwnProperty.call(LASTS, n.kind)) return 'kind has to be "official" or "report"';
  if (!Object.prototype.hasOwnProperty.call(WHAT, n.what)) return `what has to be one of ${Object.keys(WHAT).join(", ")}`;
  if (typeof n.line !== "string" || lines && !lines[n.line]) return `line "${n.line}" is not known`;
  if (typeof n.text !== "string" || !n.text.trim() || n.text.length > 300) return "text has to be 1 to 300 letters long";
  const from = timeOf(n.from), to = n.to === void 0 ? null : timeOf(n.to);
  if (from === null) return 'from has to look like "2027-01-03 23:00"';
  if (n.to !== void 0 && (to === null || to <= from)) return 'to has to look like "2027-01-04 05:00" and be later than from';
  if (n.link !== void 0 && !/^https:\/\/[^\s]+$/.test(n.link)) return "link has to start with https://";
  if (n.kind === "official" && !n.link) return "an official notice needs the link to the announcement";
  if (n.stations !== void 0) {
    if (!Array.isArray(n.stations) || n.stations.length < 1 || n.stations.length > 2) return "stations has to be one code, or the first and the last one";
    const bad = lines && n.stations.find((code) => !lines[n.line].includes(code));
    if (bad) return `station "${bad}" is not on line ${n.line}`;
  }
  return "";
}
__name(wrongWith, "wrongWith");
function current(file, now, { lines, tell = /* @__PURE__ */ __name(() => {
}, "tell") } = {}) {
  const out = [];
  for (const [i, n] of (Array.isArray(file?.notices) ? file.notices : []).entries()) {
    const wrong = wrongWith(n, lines);
    if (wrong) {
      tell(`Notice ${i + 1}: ${wrong}`);
      continue;
    }
    const from = timeOf(n.from), end = n.to === void 0 ? from + LASTS[n.kind] : timeOf(n.to);
    if (now >= end || now < from - (n.kind === "official" ? EARLY : 0)) continue;
    out.push({ ...n, start: from, end, open: n.to === void 0, soon: now < from });
  }
  return out.sort((a, b) => (a.kind === "report") - (b.kind === "report") || a.soon - b.soon || a.start - b.start);
}
__name(current, "current");

// ../src/transit/saved.js
var keyOf = /* @__PURE__ */ __name((n) => JSON.stringify([n.kind, n.what, n.line, n.stations, n.text, n.from, n.to, n.soon]), "keyOf");

// post.js
var MINUTE = 6e4;
var HOUR2 = 60 * MINUTE;
var DAY2 = 24 * HOUR2;
var AT_ONCE = 40;
var LATE = 3 * HOUR2;
var TRIES = 5;
var FORGET = 2 * DAY2;
var UNSEEN = 365 * DAY2;
var MOST = 5e4;
var HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|([\w-]+\.)+notify\.windows\.com|([\w-]+\.)+push\.apple\.com)$/;
var b64 = /* @__PURE__ */ __name((bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "b64");
var text64 = /* @__PURE__ */ __name((value) => b64(new TextEncoder().encode(JSON.stringify(value))), "text64");
function goodAddress(text) {
  if (typeof text !== "string" || text.length > 1e3) return false;
  try {
    const url = new URL(text);
    return url.protocol === "https:" && !url.port && !url.username && HOSTS.test(url.hostname);
  } catch {
    return false;
  }
}
__name(goodAddress, "goodAddress");
var Post = class {
  static {
    __name(this, "Post");
  }
  // run: runs a line of SQL and gives the rows. site: the address of Klang Valley 3D.
  constructor({ run, site, fetch: fetch2, now = Date.now }) {
    Object.assign(this, { run, site, fetch: fetch2, now, busy: false });
    run("CREATE TABLE IF NOT EXISTS keys (id INTEGER PRIMARY KEY, private TEXT, public TEXT)");
    run("CREATE TABLE IF NOT EXISTS devices (address TEXT PRIMARY KEY, lines TEXT, seen INTEGER, due INTEGER DEFAULT 0, tries INTEGER DEFAULT 0)");
    run("CREATE TABLE IF NOT EXISTS told (key TEXT PRIMARY KEY, notice TEXT, gone INTEGER DEFAULT 0)");
  }
  async answer(request) {
    const { pathname } = new URL(request.url), way = `${request.method} ${pathname}`;
    const say = /* @__PURE__ */ __name((value, status = 200) => new Response(JSON.stringify(value), {
      status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" }
    }), "say");
    if (way === "GET /tick") return say(await this.tick());
    if (way === "GET /key") return say({ key: (await this.keys()).public });
    if (way === "GET /news") return say({ news: this.news() });
    if (way === "POST /me") return say(...await this.write(request));
    return say({ error: "Not found" }, 404);
  }
  // The pair of keys that shows Google and the others that it is always the same server. Made once, and it never leaves the store.
  async keys() {
    let [row] = this.run("SELECT private, public FROM keys");
    if (!row) {
      const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
      const own = JSON.stringify(await crypto.subtle.exportKey("jwk", pair.privateKey)), open = b64(await crypto.subtle.exportKey("raw", pair.publicKey));
      this.run("INSERT OR IGNORE INTO keys VALUES (1, ?, ?)", own, open);
      [row] = this.run("SELECT private, public FROM keys");
    }
    return row;
  }
  // A device says which lines it wants to hear of. No lines: it is deleted.
  async write(request) {
    if (request.headers.get("Origin") !== new URL(this.site).origin) return [{ error: "Only from Klang Valley 3D" }, 403];
    let wish;
    try {
      const text = await request.text();
      wish = text.length < 2e3 ? JSON.parse(text) : null;
    } catch {
      wish = null;
    }
    const { address, lines } = wish ?? {};
    if (!goodAddress(address) || !Array.isArray(lines) || lines.length > 12 || !lines.every((l) => /^[A-Z]{2}$/.test(l))) return [{ error: "Not understood" }, 400];
    if (!lines.length) {
      this.run("DELETE FROM devices WHERE address = ?", address);
      return [{ lines }];
    }
    const [known] = this.run("SELECT 1 FROM devices WHERE address = ?", address);
    if (!known && this.run("SELECT COUNT(*) AS n FROM devices")[0].n >= MOST) return [{ error: "Full" }, 503];
    this.run(
      "INSERT INTO devices (address, lines, seen) VALUES (?, ?, ?) ON CONFLICT (address) DO UPDATE SET lines = excluded.lines, seen = excluded.seen",
      address,
      ` ${[...new Set(lines)].sort().join(" ")} `,
      this.now()
    );
    return [{ lines }];
  }
  news() {
    return this.run("SELECT key, notice FROM told WHERE gone = 0").map((r) => ({ ...JSON.parse(r.notice), key: r.key }));
  }
  // ---------- every minute ----------
  async tick() {
    if (this.busy) return { busy: true };
    this.busy = true;
    try {
      const fresh = await this.look();
      return { fresh, sent: await this.send() };
    } finally {
      this.busy = false;
    }
  }
  // Reads the notices and marks the devices that have to hear of a new one. Gives how many are new.
  async look() {
    let file;
    try {
      const res = await this.fetch(new URL("notices.json", this.site).href, { signal: AbortSignal.timeout(1e4) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      file = await res.json();
      if (!Array.isArray(file?.notices)) throw new Error("no notices");
    } catch (err) {
      console.warn("notices.json", err.message);
      return 0;
    }
    const now = this.now(), list = new Map(current(file, now).map((n) => [keyOf(n), n]));
    const known = new Map(this.run("SELECT key, gone FROM told").map((r) => [r.key, r.gone]));
    let fresh = 0;
    for (const [key, n] of list) {
      if (known.get(key) > 0) this.run("UPDATE told SET gone = 0 WHERE key = ?", key);
      if (known.has(key)) continue;
      const { kind, what, line, stations, text, soon } = n;
      this.run("INSERT INTO told (key, notice) VALUES (?, ?)", key, JSON.stringify({ kind, what, line, stations, text, soon, at: timeText(n.start) }));
      if (/^[A-Z]{2}$/.test(line)) this.run("UPDATE devices SET due = ?, tries = 0 WHERE lines LIKE ?", now, `% ${line} %`);
      fresh++;
    }
    for (const [key, gone] of known) {
      if (list.has(key)) continue;
      if (!gone) this.run("UPDATE told SET gone = ? WHERE key = ?", now, key);
      else if (now - gone > FORGET) this.run("DELETE FROM told WHERE key = ?", key);
    }
    if (now % DAY2 < MINUTE) this.run("DELETE FROM devices WHERE seen < ?", now - UNSEEN);
    return fresh;
  }
  // Wakes the next devices. Gives how many could be woken.
  async send() {
    const rows = this.run("SELECT address, due FROM devices WHERE due > ? AND tries < ? ORDER BY tries, due LIMIT ?", this.now() - LATE, TRIES, AT_ONCE);
    if (!rows.length) return 0;
    const passes = /* @__PURE__ */ new Map(), keys = await this.keys();
    const sign = await crypto.subtle.importKey("jwk", JSON.parse(keys.private), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
    const pass = /* @__PURE__ */ __name((origin) => {
      if (!passes.has(origin)) passes.set(origin, this.pass(origin, sign));
      return passes.get(origin);
    }, "pass");
    const done = await Promise.all(rows.map(async ({ address, due }) => {
      let status = 0;
      try {
        const res = await this.fetch(address, {
          method: "POST",
          // Topic: when a phone was off, only the last call waits for it.
          headers: { Authorization: `vapid t=${await pass(new URL(address).origin)}, k=${keys.public}`, TTL: String(6 * 3600), Urgency: "high", Topic: "trains" },
          redirect: "manual",
          signal: AbortSignal.timeout(1e4)
        });
        ({ status } = res);
        await res.body?.cancel();
      } catch (err) {
        console.warn("push", err.message);
      }
      if (status === 404 || status === 410) this.run("DELETE FROM devices WHERE address = ?", address);
      else if (status >= 200 && status < 300) {
        this.run("UPDATE devices SET due = 0, tries = 0 WHERE address = ? AND due = ?", address, due);
        return true;
      } else this.run("UPDATE devices SET tries = tries + 1 WHERE address = ?", address);
      return false;
    }));
    return done.filter(Boolean).length;
  }
  // The signed paper for one of the servers that wake devices (RFC 8292).
  async pass(origin, key) {
    const words = `${text64({ typ: "JWT", alg: "ES256" })}.${text64({ aud: origin, exp: Math.floor(this.now() / 1e3) + 12 * 3600, sub: this.site })}`;
    return `${words}.${b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(words)))}`;
  }
};

// index.js
var office = /* @__PURE__ */ __name((env) => env.POST.get(env.POST.idFromName("all")), "office");
var index_default = {
  fetch(request, env) {
    if (new URL(request.url).pathname === "/tick") return new Response("Not found", { status: 404 });
    return office(env).fetch(request);
  },
  // Every minute, see wrangler.jsonc.
  async scheduled(event, env) {
    await office(env).fetch("https://post/tick");
  }
};
var PostOffice = class {
  static {
    __name(this, "PostOffice");
  }
  constructor(state, env) {
    const run = /* @__PURE__ */ __name((text, ...values) => state.storage.sql.exec(text, ...values).toArray(), "run");
    this.post = new Post({ run, site: env.SITE, fetch: /* @__PURE__ */ __name((...a) => fetch(...a), "fetch") });
  }
  fetch(request) {
    return this.post.answer(request);
  }
};

// ../../../../tmp/claude-0/s/227020567476/scratchpad/wr/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../../tmp/claude-0/s/227020567476/scratchpad/wr/node_modules/wrangler/templates/middleware/middleware-scheduled.ts
var scheduled = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  const url = new URL(request.url);
  if (url.pathname === "/__scheduled") {
    const cron = url.searchParams.get("cron") ?? "";
    await middlewareCtx.dispatch("scheduled", { cron });
    return new Response("Ran scheduled event");
  }
  const resp = await middlewareCtx.next(request, env);
  if (request.headers.get("referer")?.endsWith("/__scheduled") && url.pathname === "/favicon.ico" && resp.status === 500) {
    return new Response(null, { status: 404 });
  }
  return resp;
}, "scheduled");
var middleware_scheduled_default = scheduled;

// ../../../../tmp/claude-0/s/227020567476/scratchpad/wr/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-dSPVa9/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_scheduled_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = index_default;

// ../../../../tmp/claude-0/s/227020567476/scratchpad/wr/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-dSPVa9/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  PostOffice,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
