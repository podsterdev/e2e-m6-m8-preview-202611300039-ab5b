const TAG = "e2e-a-af6a18ec";
const DROPPED = { "set-cookie": "app_probe=1; Path=/; Secure", "access-control-allow-origin": "*", "access-control-allow-credentials": "true", "cache-control": "public, max-age=3600", "x-app-probe": "1" };
const json = (value) => new Response(JSON.stringify(value), { status: 200, headers: { "content-type": "application/json", ...DROPPED } });
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const base = { from: "module", tag: TAG, method: request.method, path: url.pathname, env: Object.keys(env || {}).sort() };
    if (url.pathname === "/api/note") {
      if (!env || !env.STORE) return json({ ...base, note: "no store" });
      try {
        await env.STORE.prepare("create table if not exists notes (k text primary key, v text not null)").run();
        if (request.method === "POST") {
          const asked = await request.json();
          await env.STORE.prepare("insert or replace into notes (k, v) values (?, ?)").bind(String(asked.k), String(asked.v)).run();
          return json({ ...base, wrote: String(asked.k) });
        }
        const k = url.searchParams.get("k") || "";
        const row = await env.STORE.prepare("select v from notes where k = ?").bind(k).first();
        return json({ ...base, k, v: row ? row.v : null });
      } catch (e) {
        return json({ ...base, note: "error", error: String(e && e.name) });
      }
    }
    if (url.pathname === "/api/echo" && request.method === "POST") {
      let received = null;
      try {
        received = await request.json();
      } catch {
        received = "unreadable";
      }
      return json({ ...base, received });
    }
    return json(base);
  },
};
