// Creates a Razorpay order on the server, using prices from products.json (never from the browser).
// Needs two environment variables in Netlify: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.
export default async (req, context) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const origin = new URL(req.url).origin;
  const { products, shipping } = await fetch(origin + "/products.json").then((r) => r.json());
  let body;
  try { body = await req.json(); } catch { return json({ error: "bad request" }, 400); }
  const items = Array.isArray(body.items) ? body.items : [];
  let sub = 0;
  for (const i of items) {
    const p = products[i.id];
    const qty = Math.floor(Number(i.qty));
    if (!p || p.status === "sold_out" || !(qty >= 1 && qty <= 20)) return json({ error: "invalid item" }, 400);
    sub += p.price * qty;
  }
  if (!sub) return json({ error: "empty" }, 400);
  const total = sub + (sub >= shipping.free_over ? 0 : shipping.flat_fee);
  const c = body.customer || {};
  const auth = btoa(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`);
  const r = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: total * 100, currency: "INR", receipt: "hp_" + Date.now(),
      notes: {
        items: items.map((i) => `${products[i.id].sku} x${i.qty}`).join(", ").slice(0, 250),
        name: String(c.name || "").slice(0, 100), phone: String(c.phone || "").slice(0, 15),
        address: `${c.line1 || ""}, ${c.line2 || ""}, ${c.city || ""}, ${c.state || ""} ${c.pincode || ""}`.slice(0, 250),
        gift: c.gift ? "yes" : "no",
      },
    }),
  });
  if (!r.ok) return json({ error: "payment provider error" }, 502);
  const o = await r.json();
  return json({ id: o.id, amount: o.amount, currency: o.currency });
};
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "Content-Type": "application/json" } });
