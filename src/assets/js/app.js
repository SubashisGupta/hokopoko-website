/* Hokopoko shop script: menus, bag, filters, quiz, forms and checkout. No libraries. */
{
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const B = document.body;
const PREVIEW = B.dataset.preview === "true";
const ROOT = B.dataset.root || "/";
const CAT = JSON.parse($("#catalog")?.textContent || "{}");
const P = Object.fromEntries((CAT.products || []).map((p) => [p.id, p]));
const SHIP = CAT.shipping || { free_over: 999, flat_fee: 79 };
const inr = (n) => "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Site links work both at the web root and in the self-contained preview
const link = (p) => (ROOT === "/" ? p : ROOT + p.replace(/^\//, "") + (p.endsWith("/") ? "index.html" : ""));

/* ---------- storage ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let cart = store.get("hp-cart", []).filter((i) => P[i.id]);

/* ---------- drawers ---------- */
const openDlg = (id) => { const d = $("#" + id); if (d && !d.open) { d.showModal(); if (id === "cart") renderCart(); } };
$$("[data-open]").forEach((b) => b.addEventListener("click", () => openDlg(b.dataset.open)));
$$("dialog.drawer").forEach((d) => {
  d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-close]")) d.close(); });
  d.addEventListener("click", (e) => { if (e.target.closest("a[href]")) d.close(); });
});
// close desktop dropdowns when clicking elsewhere
document.addEventListener("click", (e) => $$(".dd[open]").forEach((d) => { if (!d.contains(e.target)) d.open = false; }));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") $$(".dd[open]").forEach((d) => (d.open = false)); });

/* ---------- bag ---------- */
const totals = () => {
  const sub = cart.reduce((s, i) => s + P[i.id].price * i.qty, 0);
  const ship = sub === 0 || sub >= SHIP.free_over ? 0 : SHIP.flat_fee;
  return { sub, ship, total: sub + ship, count: cart.reduce((s, i) => s + i.qty, 0) };
};
const toast = (msg) => { const t = $("[data-toast]"); if (!t) return; t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2600); };
function save() { store.set("hp-cart", cart); updateCount(); renderCart(); renderSummary(); }
function updateCount() {
  const { count } = totals();
  $$("[data-count]").forEach((c) => { c.textContent = count; c.hidden = !count; });
}
function add(id, qty = 1) {
  if (!P[id]) return;
  const it = cart.find((i) => i.id === id);
  if (it) it.qty = Math.min(20, it.qty + qty); else cart.push({ id, qty });
  save();
  const btn = $(".cart-btn"); btn?.classList.remove("bump"); void btn?.offsetWidth; btn?.classList.add("bump");
  toast(`${P[id].title} is in your bag`);
}
function setQty(id, qty) {
  cart = cart.map((i) => (i.id === id ? { ...i, qty: Math.max(0, Math.min(20, qty)) } : i)).filter((i) => i.qty > 0);
  save();
}
function meter() {
  const { sub } = totals();
  if (!sub) return "";
  const left = SHIP.free_over - sub;
  const pct = Math.min(100, (sub / SHIP.free_over) * 100);
  return `${left > 0 ? `Add ${inr(left)} more for free delivery` : "You’ve got free delivery!"}<div class="bar"><i style="width:${pct}%"></i></div>`;
}
function lines(compact) {
  return cart.map((i) => { const p = P[i.id]; return `<div class="ci">
    <img src="${esc(link(p.img))}" alt="" width="72" height="56" loading="lazy">
    <div><b>${esc(p.title)}</b><small>Age ${esc(p.age.replace(/-plus$/, "+").replace("-", "–"))} · ${p.pieces} pieces</small>
      ${compact ? `<div>Qty ${i.qty}</div>` : `<div class="qty" data-line="${esc(i.id)}"><button type="button" data-d="-1" aria-label="One fewer">−</button><input type="number" inputmode="numeric" value="${i.qty}" min="0" max="20" aria-label="Quantity of ${esc(p.title)}"><button type="button" data-d="1" aria-label="One more">+</button></div>
      <button type="button" class="rm" data-rm="${esc(i.id)}">Remove</button>`}</div>
    <b>${inr(p.price * i.qty)}</b></div>`; }).join("");
}
function sumBlock() {
  const t = totals();
  return `<div class="tot"><span>Subtotal</span><span>${inr(t.sub)}</span></div>
    <div class="tot"><span>Delivery</span><span>${t.ship ? inr(t.ship) : "Free"}</span></div>
    <div class="tot big"><span>Total</span><span>${inr(t.total)}</span></div>`;
}
function renderCart() {
  const items = $("[data-items]"), foot = $("[data-foot]"), m = $("[data-meter]");
  if (!items) return;
  m.innerHTML = meter(); m.hidden = !cart.length;
  if (!cart.length) {
    items.innerHTML = `<div class="cart-empty"><img src="${esc(link("/assets/img/tuku.png"))}" alt="" width="120" height="136"><p><b>Your bag is empty.</b><br>Tuku is waiting with six puzzles.</p><a class="btn" href="${esc(link("/shop/"))}">See the puzzles</a></div>`;
    foot.innerHTML = ""; foot.hidden = true; return;
  }
  items.innerHTML = lines(false);
  foot.hidden = false;
  foot.innerHTML = sumBlock() + `<a class="btn full big" href="${esc(link("/checkout/"))}">Checkout</a>`;
}
$("#cart")?.addEventListener("click", (e) => {
  const d = e.target.closest("[data-d]"), rm = e.target.closest("[data-rm]");
  if (d) { const id = d.parentElement.dataset.line; const it = cart.find((i) => i.id === id); setQty(id, it.qty + +d.dataset.d); }
  if (rm) setQty(rm.dataset.rm, 0);
});
$("#cart")?.addEventListener("change", (e) => { const q = e.target.closest("[data-line]"); if (q) setQty(q.dataset.line, parseInt(e.target.value, 10) || 0); });

document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-add],[data-buy]");
  if (!a) return;
  const id = a.dataset.add || a.dataset.buy;
  const qEl = a.dataset.qtyFrom && document.getElementById(a.dataset.qtyFrom);
  const qty = qEl ? Math.max(1, parseInt(qEl.value, 10) || 1) : 1;
  add(id, qty);
  if (a.dataset.buy) location.href = link("/checkout/");
});
// quantity stepper on the product page
$$("[data-qty]").forEach((q) => q.addEventListener("click", (e) => {
  const b = e.target.closest("[data-step]"); if (!b) return;
  const i = $("input", q); i.value = Math.max(1, Math.min(20, (parseInt(i.value, 10) || 1) + +b.dataset.step));
}));

/* ---------- filters (home and shop) ---------- */
// Age 4+ shows every puzzle for 4 and up (6+ and 9+ too); 6+ shows 6+ and 9+; 9+ shows only 9+.
const ageFits = (a, pick) => (/-plus$/.test(pick) ? /-plus$/.test(a) && parseInt(a) >= parseInt(pick) : a === pick);
const grid = $("[data-grid]");
if (grid) {
  const state = { age: "", theme: "" };
  const apply = () => {
    let n = 0;
    $$(".card", grid).forEach((c) => {
      const ok = (!state.age || ageFits(c.dataset.age, state.age)) && (!state.theme || c.dataset.themes.split(" ").includes(state.theme));
      c.hidden = !ok; if (ok) n++;
    });
    const cl = $("[data-countline]"); if (cl) cl.textContent = `${n} puzzle${n === 1 ? "" : "s"}`;
    const em = $("[data-empty]"); if (em) em.hidden = n > 0;
  };
  $$("[data-filter-group]").forEach((g) => g.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-f]"); if (!b) return;
    $$("button", g).forEach((x) => x.setAttribute("aria-pressed", x === b));
    state[g.dataset.filterGroup] = b.dataset.f; apply();
  }));
  $("[data-sort]")?.addEventListener("change", (e) => {
    const v = e.target.value, key = v === "order" ? "order" : "price";
    $$(".card", grid).sort((a, b) => (v === "high" ? -1 : 1) * (a.dataset[key] - b.dataset[key])).forEach((c) => grid.append(c));
  });
  // a link like /shop/#age-6-plus or #theme-logic opens with that filter on
  const h = location.hash.match(/^#(age|theme)-([\w-]+)$/);
  if (h) $(`[data-filter-group="${h[1]}"] [data-f="${h[2]}"]`)?.click(); else apply();
}

/* ---------- quiz ---------- */
const quiz = $("[data-quiz]");
if (quiz) {
  quiz.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-qtab]");
    if (tab) {
      $$("[data-qtab]", quiz).forEach((t) => t.setAttribute("aria-pressed", t === tab));
      $$("[data-qpanel]", quiz).forEach((p) => (p.hidden = p.dataset.qpanel !== tab.dataset.qtab));
      return;
    }
    const op = e.target.closest(".op");
    if (op) {
      op.dataset.s = op.dataset.right;
      $(".say", op.closest(".qcard")).textContent = op.dataset.say;
    }
  });
}

/* ---------- product gallery ---------- */
const gal = $("[data-gallery]");
if (gal) {
  const slides = $(".slides", gal), thumbs = $$(".thumbs button", gal);
  const mark = () => { const i = Math.round(slides.scrollLeft / slides.clientWidth); thumbs.forEach((t, j) => t.setAttribute("aria-current", i === j)); };
  thumbs.forEach((t) => t.addEventListener("click", () => document.getElementById(t.dataset.go).scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" })));
  slides.addEventListener("scroll", () => requestAnimationFrame(mark), { passive: true });
  slides.addEventListener("keydown", (e) => {
    if (!/Arrow(Left|Right)/.test(e.key)) return;
    slides.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * slides.clientWidth, behavior: "smooth" });
  });
  mark();
  // sticky add-to-bag bar on phones once the main button scrolls away
  const main = $(".addrow"), bar = $("[data-sticky]");
  if (main && bar && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(([en]) => { bar.hidden = en.isIntersecting || en.boundingClientRect.top > 0; });
    io.observe(main);
  }
}

/* ---------- waitlist and newsletter forms ---------- */
$$("form[data-form]").forEach((f) => f.addEventListener("submit", async (e) => {
  e.preventDefault();
  const done = $(".wl-done", f), btn = $("button[type=submit]", f);
  const data = new URLSearchParams(new FormData(f));
  if (data.get("company")) return; // bot
  btn.disabled = true;
  let ok = false;
  if (PREVIEW) ok = "preview";
  else {
    const cfg = CAT.forms || {};
    const url = cfg.provider === "url" && cfg.url ? cfg.url : "/";
    try { const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: data.toString() }); ok = r.ok; } catch { ok = false; }
  }
  done.hidden = false;
  done.textContent = ok === "preview" ? "Thank you! (This is a preview, so nothing was sent. Sign-ups go live once the site is hosted.)"
    : ok ? "You’re on the list! Tuku will be in touch." : "Sorry, that didn’t go through. Please try again in a moment.";
  if (ok) f.reset();
  btn.disabled = false;
}));

/* ---------- checkout ---------- */
function renderSummary() {
  const s = $("[data-sum]"); if (!s) return;
  if (!cart.length) { s.innerHTML = `<p>Your bag is empty.</p>`; $("[data-pay]")?.setAttribute("disabled", ""); return; }
  s.innerHTML = lines(true) + `<div style="margin-top:12px">${sumBlock()}</div>`;
  const pb = $("[data-pay]"); if (pb) { pb.removeAttribute("disabled"); pb.textContent = `Place order · ${inr(totals().total)}`; }
}
const form = $("#coForm");
if (form) {
  const C = CAT.checkout || {};
  const notes = {
    demo: "<b>Preview checkout.</b> Nothing will be charged. You’ll see the order confirmation page.",
    whatsapp: "<b>Order on WhatsApp.</b> We’ll open WhatsApp with your order. Our team replies with a secure UPI or card payment link.",
    razorpay: "<b>Pay securely online</b> with UPI, cards, netbanking or wallets. Payments are handled by Razorpay; we never see your card details.",
  };
  $("[data-paynote]").innerHTML = notes[C.mode] || notes.demo;
  // keep what the shopper typed if they leave and come back
  const saved = store.get("hp-addr", {});
  $$("input,select", form).forEach((el) => { if (el.name && saved[el.name] != null) el.type === "checkbox" ? (el.checked = saved[el.name]) : (el.value = saved[el.name]); });
  form.addEventListener("input", () => { const o = {}; $$("input,select", form).forEach((el) => el.name && (o[el.name] = el.type === "checkbox" ? el.checked : el.value)); store.set("hp-addr", o); });
  renderSummary();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("[data-err]"); err.hidden = true;
    let bad = null;
    $$("input,select", form).forEach((el) => { const ok = el.checkValidity(); el.setAttribute("aria-invalid", !ok); if (!ok && !bad) bad = el; });
    if (bad) { err.hidden = false; err.textContent = "Please check the highlighted details."; bad.focus(); return; }
    if (!cart.length) return;
    const fd = Object.fromEntries(new FormData(form));
    const t = totals();
    const order = { items: cart.map((i) => ({ id: i.id, qty: i.qty })), customer: fd, total: t.total };
    const finish = (ref) => { store.set("hp-last", { ref, items: cart, ...t }); cart = []; save(); location.href = link("/order-confirmed/"); };
    const btn = $("[data-pay]"); btn.disabled = true;

    if (C.mode === "whatsapp" && CAT.whatsapp) {
      const msg = [`Hello ${CAT.name}! I'd like to order:`, ...cart.map((i) => `• ${P[i.id].title} × ${i.qty} = ${inr(P[i.id].price * i.qty)}`), `Delivery: ${t.ship ? inr(t.ship) : "Free"}`, `Total: ${inr(t.total)}`, "", `${fd.name}, ${fd.phone}, ${fd.email}`, `${fd.line1}, ${fd.line2 || ""}, ${fd.city}, ${fd.state} ${fd.pincode}`].join("\n");
      window.open(`https://wa.me/${CAT.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      finish("WA-" + Date.now().toString(36).toUpperCase());
      return;
    }
    if (C.mode === "razorpay") {
      try {
        const r = await fetch(C.create, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(order) });
        if (!r.ok) throw new Error("order");
        const o = await r.json(); // { id, amount, currency }
        await loadScript("https://checkout.razorpay.com/v1/checkout.js");
        const rz = new window.Razorpay({
          key: C.key, order_id: o.id, amount: o.amount, currency: o.currency, name: CAT.name,
          description: `${t.count} puzzle${t.count > 1 ? "s" : ""}`, image: link("/assets/icons/icon-192.png"),
          prefill: { name: fd.name, email: fd.email, contact: "+91" + fd.phone },
          notes: { address: `${fd.line1}, ${fd.line2 || ""}, ${fd.city}, ${fd.state} ${fd.pincode}`, gift: fd.gift ? "yes" : "no" },
          theme: { color: "#00857B" },
          handler: async (res) => {
            const v = await fetch(C.verify, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(res) }).then((x) => x.json()).catch(() => ({}));
            if (v.ok) finish(res.razorpay_payment_id); else { err.hidden = false; err.textContent = "We couldn’t confirm your payment. If money left your account, don’t worry, write to us and we’ll sort it out."; btn.disabled = false; }
          },
          modal: { ondismiss: () => (btn.disabled = false) },
        });
        rz.open();
      } catch {
        err.hidden = false; err.textContent = "Payment couldn’t start. Please check your connection and try again."; btn.disabled = false;
      }
      return;
    }
    finish("DEMO-" + Date.now().toString(36).toUpperCase());
  });
}
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }); }

// order confirmed page
const conf = $("[data-conf]");
if (conf) {
  const last = store.get("hp-last", null);
  if (last) conf.innerHTML = `<p><b>Order reference:</b> ${esc(last.ref)}</p>` + last.items.filter((i) => P[i.id]).map((i) => `<p>${esc(P[i.id].title)} × ${i.qty}</p>`).join("") + `<p><b>Total: ${inr(last.total)}</b></p>`;
  else conf.hidden = true;
}

updateCount();
renderCart();

/* ---------- installable app (PWA) ---------- */
if (!PREVIEW && "serviceWorker" in navigator && location.protocol === "https:") {
  addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
}
