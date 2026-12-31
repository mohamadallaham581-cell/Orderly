export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/orders") {
      if (!env.ORDERS_KV) {
        return json({ error: "ORDERS_KV binding is missing" }, 500);
      }

      if (request.method === "GET") {
        const raw = await env.ORDERS_KV.get("orders");
        const orders = raw ? JSON.parse(raw) : [];
        return json({ orders });
      }

      if (request.method === "POST") {
        const body = await request.json().catch(() => null);
        const item = String(body?.item || "").trim();
        if (!item) return json({ error: "Item is required" }, 400);

        const raw = await env.ORDERS_KV.get("orders");
        const orders = raw ? JSON.parse(raw) : [];
        const order = { id: Date.now(), item, done: false };
        orders.unshift(order);
        await env.ORDERS_KV.put("orders", JSON.stringify(orders));
        return json({ order, orders }, 201);
      }

      if (request.method === "DELETE") {
        const id = Number(url.searchParams.get("id") || 0);
        const raw = await env.ORDERS_KV.get("orders");
        const orders = raw ? JSON.parse(raw) : [];
        const filtered = orders.filter((o) => o.id !== id);
        await env.ORDERS_KV.put("orders", JSON.stringify(filtered));
        return json({ orders: filtered });
      }
    }

    return new Response(HTML, {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  },
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

const HTML = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Orderly</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#0d0f12;color:#f4f5f7;margin:0;padding:24px}
    .wrap{max-width:520px;margin:0 auto}
    form{display:flex;gap:8px;margin:16px 0}
    input{flex:1;padding:12px;border-radius:10px;border:1px solid #2b303a;background:#161a20;color:#fff}
    button{padding:12px 16px;border-radius:10px;border:0;background:#2563eb;color:#fff;font-weight:600;cursor:pointer}
    ul{list-style:none;padding:0;margin:0;display:grid;gap:8px}
    li{display:flex;justify-content:space-between;align-items:center;background:#161a20;padding:12px;border-radius:10px}
    .del{background:#dc2626;padding:6px 10px;font-size:13px}
  </style>
</head>
<body>
  <div class="wrap">
    <h1>Orderly</h1>
    <form id="f">
      <input id="item" placeholder="اكتب طلباً جديداً..." required />
      <button type="submit">إضافة</button>
    </form>
    <ul id="list"></ul>
  </div>
  <script>
    const list = document.getElementById("list");
    const form = document.getElementById("f");
    const input = document.getElementById("item");

    async function load() {
      const r = await fetch("/api/orders");
      const d = await r.json();
      list.innerHTML = "";
      for (const o of (d.orders || [])) {
        const li = document.createElement("li");
        li.textContent = o.item;
        const btn = document.createElement("button");
        btn.textContent = "حذف";
        btn.className = "del";
        btn.onclick = async () => { await fetch("/api/orders?id=" + o.id, { method: "DELETE" }); load(); };
        li.appendChild(btn);
        list.appendChild(li);
      }
    }

    form.onsubmit = async (e) => {
      e.preventDefault();
      const item = input.value.trim();
      if (!item) return;
      await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ item })
      });
      input.value = "";
      load();
    };
    load();
  </script>
</body>
</html>`;
