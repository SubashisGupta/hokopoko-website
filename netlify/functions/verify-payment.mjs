// Checks Razorpay's signature so a payment can't be faked from the browser.
import { createHmac, timingSafeEqual } from "node:crypto";
export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s } = await req.json().catch(() => ({}));
  if (!o || !p || !s) return Response.json({ ok: false }, { status: 400 });
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${o}|${p}`).digest("hex");
  const ok = expected.length === s.length && timingSafeEqual(Buffer.from(expected), Buffer.from(s));
  return Response.json({ ok });
};
