/* =====================================================================
   Ojay Cuisine - site logic.
   You normally do NOT need to edit this file: change prices and products
   in products.js, and business details and homepage text in config.js.

   Sections: 1 Helpers  2 Cart  3 Pages  4 Checkout  5 Router and events
   ===================================================================== */
(function () {
  "use strict";
  const S = window.SHOP, CATS = window.CATEGORIES, BASE_PRODUCTS = window.PRODUCTS.filter((p) => !p.hidden);
  let PRODUCTS = BASE_PRODUCTS; // updated from the Google Sheet, if one is connected
  const view = document.getElementById("view");

  /* ---------- 1. Helpers ---------- */
  const $ = (sel) => document.querySelector(sel);
  // Makes any text safe to place inside HTML
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => S.currency + Number(n).toLocaleString("en-NG");
  const find = (id) => PRODUCTS.find((p) => p.id === id);
  // Every product is treated as having a list of options, even if it has one price
  const optionsOf = (p) => p.options || [{ label: p.unit || "each", price: p.price }];
  const priceLabel = (p) => {
    const o = optionsOf(p);
    return o.length > 1 ? "From " + money(Math.min(...o.map((x) => x.price))) : money(o[0].price);
  };
  // Browser storage can be blocked (private mode), so keep a copy in memory too
  const memory = {};
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); if (v !== null) return JSON.parse(v); } catch (e) {}
      return key in memory ? memory[key] : fallback;
    },
    set(key, value) {
      memory[key] = value;
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
    }
  };
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }
  const waLink = (text) => "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(text);

  /* ---------- 2. Cart ---------- */
  // A cart line is { id, option (label), qty }. Prices are always read fresh from products.js.
  let cart = store.get("ojay-cart", []);
  if (!Array.isArray(cart)) cart = [];

  function lines() {
    return cart.map((item, index) => {
      const product = find(item.id);
      const option = product && optionsOf(product).find((o) => o.label === item.option);
      return option ? { ...item, index, product, price: option.price, total: option.price * item.qty } : null;
    }).filter(Boolean); // skips items you have since removed or renamed
  }
  const subtotal = () => lines().reduce((sum, l) => sum + l.total, 0);
  const count = () => lines().reduce((sum, l) => sum + l.qty, 0);

  function save() { store.set("ojay-cart", cart); updateBadges(); }
  function add(id, option, qty) {
    const found = cart.find((i) => i.id === id && i.option === option);
    if (found) found.qty = Math.min(99, found.qty + qty);
    else cart.push({ id, option, qty });
    save();
    toast(find(id).name + " added to cart");
  }
  function updateBadges() {
    const n = count();
    $("#cart-count").textContent = n;
    const bar = $("#cart-bar"), page = currentRoute();
    const show = n > 0 && !["cart", "checkout", "order-confirmed"].includes(page);
    bar.hidden = !show;
    document.body.classList.toggle("has-bar", show);
    bar.innerHTML = `<span>View cart (${n})</span><span>${money(subtotal())}</span>`;
  }

  /* ---------- 3. Pages ---------- */
  function card(p) {
    const single = optionsOf(p).length === 1;
    return `<article class="card">
      <a href="#product-${p.id}" tabindex="-1" aria-hidden="true"><img src="${esc(p.image)}" alt="" loading="lazy" width="800" height="1000"></a>
      <div class="card-body">
        <h3><a href="#product-${p.id}">${esc(p.name)}</a></h3>
        <p>${esc(p.short)}</p>
        <div class="price">${priceLabel(p)}</div>
        ${single
          ? `<button class="btn small" data-add="${p.id}" aria-label="Add ${esc(p.name)} to cart">Add to cart</button>`
          : `<a class="btn small alt" href="#product-${p.id}" aria-label="Choose size for ${esc(p.name)}">Choose size</a>`}
      </div></article>`;
  }
  const grid = (list) => `<div class="grid">${list.map(card).join("")}</div>`;

  function home() {
    return `
    <section class="hero"><div class="wrap hero-grid">
      <div class="stack">
        <h1><span class="script">${esc(S.heroScript)}</span> ${esc(S.heroTitle)}</h1>
        <p>${esc(S.heroText)}</p>
        <div class="actions"><a class="btn gold" href="#menu">Order now</a><a class="btn alt" href="#cakes">See our cakes</a></div>
      </div>
      <img src="${esc(S.heroImage)}" alt="${esc(S.heroImageText)}" width="844" height="844">
    </div></section>
    <section class="wrap section"><h2>What are you craving?</h2>
      <div class="cats">${CATS.map((c) => `<a class="cat" href="#${c.id}"><img src="${esc(c.image)}" alt="" width="800" height="1000"><span>${esc(c.name)}</span></a>`).join("")}</div>
    </section>
    <section class="wrap section"><div class="section-head"><h2>Customer favourites</h2><a href="#menu">See the full menu</a></div>
      ${grid(PRODUCTS.filter((p) => p.featured).slice(0, 8))}
    </section>
    <section class="wrap section"><h2>How ordering works</h2>
      <ol class="steps">
        <li><h3>Fill your cart</h3><p>Choose your dishes, sizes and quantities.</p></li>
        <li><h3>Tell us where and when</h3><p>${esc(S.deliveryNote)}</p></li>
        <li><h3>Pay and relax</h3><p>Pay online or by manual bank transfer. We confirm your order and start cooking.</p></li>
      </ol>
    </section>
    <div class="wrap">${mapSection()}</div>`;
  }

  function menu() {
    return `<div class="wrap section stack"><h1>Full menu</h1>
      ${CATS.map((c) => `<section class="section"><div class="section-head"><h2>${esc(c.name)}</h2><a href="#${c.id}">Only ${esc(c.name.toLowerCase())}</a></div>${grid(PRODUCTS.filter((p) => p.category === c.id))}</section>`).join("")}</div>`;
  }

  function category(c) {
    const list = PRODUCTS.filter((p) => p.category === c.id);
    return `<div class="wrap section"><div class="stack"><h1>${esc(c.name)}</h1><p class="muted">${esc(c.intro)}</p></div>
      ${list.length ? grid(list) : `<p class="section">New items are coming soon. <a href="#menu">See the full menu</a>.</p>`}</div>`;
  }

  const noticeText = (days) => days > 0 ? `Order at least ${days} day${days > 1 ? "s" : ""} ahead` : "Available for same-day orders";

  function productPage(p) {
    const c = CATS.find((x) => x.id === p.category), opts = optionsOf(p);
    const related = PRODUCTS.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4);
    return `<div class="wrap section">
      <p class="crumb"><a href="#${c.id}">Back to ${esc(c.name)}</a></p>
      <div class="product">
        <img src="${esc(p.image)}" alt="${esc(p.name)}" width="800" height="1000">
        <form id="product-form" data-id="${p.id}">
          <h1>${esc(p.name)}</h1>
          <div class="price" id="p-price">${money(opts[0].price)}</div>
          <p>${esc(p.description)}</p>
          <span class="tag">${noticeText(p.noticeDays)}</span>
          <fieldset class="options"><legend>${opts.length > 1 ? "Choose a size" : "You get"}</legend>
            ${opts.map((o, i) => `<label class="choice"><input type="radio" name="option" value="${i}" ${i ? "" : "checked"}><span>${esc(o.label)}</span><b>${money(o.price)}</b></label>`).join("")}
          </fieldset>
          <div class="actions">
            <div class="qty"><button type="button" data-step="-1" aria-label="Reduce quantity">−</button><output id="p-qty" aria-label="Quantity">1</output><button type="button" data-step="1" aria-label="Increase quantity">+</button></div>
            <button class="btn" type="submit">Add to cart</button>
          </div>
        </form>
      </div>
      ${related.length ? `<section class="section"><h2>You may also like</h2>${grid(related)}</section>` : ""}</div>`;
  }

  function cartPage() {
    const ls = lines();
    if (!ls.length) return `<div class="wrap section stack"><h1>Your cart is empty</h1><p>Add some jollof, puff puff or a cake to get started.</p><div class="actions"><a class="btn" href="#menu">Browse the menu</a></div></div>`;
    return `<div class="wrap section"><h1>Your cart</h1><div class="two">
      <div class="panel">${ls.map((l) => `
        <div class="line"><img src="${esc(l.product.image)}" alt="">
          <div><h3>${esc(l.product.name)}</h3><div class="small muted">${esc(l.option)}, ${money(l.price)}</div>
            <div class="line-tools">
              <div class="qty"><button data-qty="${l.index}" data-d="-1" aria-label="Reduce ${esc(l.product.name)}">−</button><output>${l.qty}</output><button data-qty="${l.index}" data-d="1" aria-label="Increase ${esc(l.product.name)}">+</button></div>
              <span class="price">${money(l.total)}</span>
              <button class="linkbtn" data-remove="${l.index}">Remove</button>
            </div></div></div>`).join("")}
      </div>
      <aside class="panel stack">
        <dl class="totals"><div class="total"><dt>Subtotal</dt><dd>${money(subtotal())}</dd></div></dl>
        <p class="small muted">Delivery fee is added at checkout.</p>
        <a class="btn block" href="#checkout">Go to checkout</a>
        <a class="btn alt block" href="#menu">Add more food</a>
      </aside></div></div>`;
  }

  // Google map for the homepage and Contact page (needs internet; no account or key)
  const locationNotice = () => S.locationNotice ? `<p class="loc-note">${esc(S.locationNotice)}</p>` : "";

  function mapSection() {
    if (!S.mapLocation) return "";
    const q = encodeURIComponent(S.mapLocation);
    // The private preview cannot show outside maps, so it displays a note instead
    const frame = window.SHOP_PREVIEW
      ? `<div class="map map-note">The live map appears here on your published website.</div>`
      : `<iframe class="map" title="Map showing ${esc(S.name)}" src="https://www.google.com/maps?q=${q}&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`;
    return `<section class="section stack"><h2>Find us</h2>${locationNotice()}${frame}
      <div class="actions"><a class="btn alt" href="https://www.google.com/maps/dir/?api=1&destination=${q}" target="_blank" rel="noopener">Get directions</a></div></section>`;
  }

  function contact() {
    return `<div class="wrap section"><div class="stack"><h1>Contact us</h1><p class="muted">Planning a party or need a custom cake? Send us a message.</p></div>
    <div class="two">
      <form id="contact-form" class="panel" novalidate>
        ${field("c-name", "Your name", `<input id="c-name" type="text" autocomplete="name">`)}
        ${field("c-msg", "Your message", `<textarea id="c-msg" placeholder="Example: Small chops for 50 guests on Saturday"></textarea>`)}
        <button class="btn" type="submit">Continue on WhatsApp</button>
        <p class="small muted">WhatsApp opens with your message typed in. Press send there.</p>
      </form>
      <div class="panel"><dl class="info">
        <div><dt>Phone and WhatsApp</dt><dd>${esc(S.phone)}</dd></div>
        <div><dt>Email</dt><dd>${esc(S.email)}</dd></div>
        ${S.facebook ? `<div><dt>Facebook</dt><dd>${esc(S.facebook)}</dd></div>` : ""}
        ${S.instagram ? `<div><dt>Instagram</dt><dd>${esc(S.instagram)}</dd></div>` : ""}
        <div><dt>Kitchen address</dt><dd>${esc(S.address)}</dd></div>
        <div><dt>Opening hours</dt>${S.hours.map((h) => `<dd>${esc(h.days)}: ${esc(h.time)}</dd>`).join("")}</div>
        <div><dt>Delivery</dt><dd>${esc(S.deliveryNote)}</dd></div>
      </dl></div></div>${mapSection()}</div>`;
  }

  /* ---------- Automatic payment (Paystack popup) ---------- */
  // Only a PUBLIC key switches this on
  const onlineReady = () => /^pk_(test|live)_\w+$/.test(S.paystackPublicKey || "");

  // Payment choices that go through Paystack, and what each one offers there
  const CHANNELS = { "Card payment": ["card"], "Online payment": ["bank_transfer", "ussd"] };

  // Loads Paystack's script only when it is needed
  let paystackLoading;
  function loadPaystack() {
    if (window.PaystackPop) return Promise.resolve();
    paystackLoading = paystackLoading || new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://js.paystack.co/v2/inline.js";
      script.onload = resolve;
      script.onerror = () => { script.remove(); paystackLoading = null; reject(new Error("load failed")); };
      document.head.appendChild(script);
    });
    return paystackLoading;
  }

  let paying = false; // stops two payment windows opening at once
  function payNow() {
    const o = store.get("ojay-order", null);
    if (!o || !CHANNELS[o.payment] || !o.email || o.fee === null || o.paidRef || paying || !onlineReady()) return;
    if (window.SHOP_PREVIEW) { toast("Payment opens on your published website"); return; }
    paying = true;
    const failed = () => { paying = false; toast("Payment could not start. Check your internet and try again."); };
    loadPaystack().then(() => {
      new window.PaystackPop().newTransaction({
        key: S.paystackPublicKey,
        email: o.email,
        amount: Math.round(o.total * 100), // Paystack counts in kobo
        reference: o.ref + "-" + Date.now(),
        channels: CHANNELS[o.payment],
        metadata: { custom_fields: [
          { display_name: "Order", variable_name: "order", value: o.ref },
          { display_name: "Phone", variable_name: "phone", value: o.phone }
        ] },
        // This tells the customer it worked. Always confirm in your Paystack dashboard.
        onSuccess: (t) => {
          paying = false;
          o.paidRef = t.reference; store.set("ojay-order", o);
          if (currentRoute() === "order-confirmed") render();
        },
        onCancel: () => { paying = false; toast("Payment not completed. You can try again."); },
        onError: failed
      });
    }).catch(failed);
  }

  /* ---------- 4. Checkout and confirmation ---------- */
  const field = (id, label, control) => `<div class="field"><label for="${id}">${label}</label>${control}<span class="error" id="${id}-error"></span></div>`;

  // Earliest date allowed, based on the item in the cart that needs the most notice
  const leadDays = () => Math.max(0, ...lines().map((l) => l.product.noticeDays || 0));
  function dateAfter(days) {
    const d = new Date(); d.setDate(d.getDate() + days);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  }
  const feeText = (fee) => fee === null ? "To be confirmed" : fee === 0 ? "Free" : money(fee);

  function checkout() {
    if (!lines().length) return cartPage();
    const d = store.get("ojay-details", {}); // remembers the customer's details on this phone
    const lead = leadDays();
    return `<div class="wrap section"><h1>Checkout</h1><div class="two">
      <form id="checkout-form" class="panel" novalidate>
        ${field("name", "Full name", `<input id="name" type="text" autocomplete="name" value="${esc(d.name)}">`)}
        ${field("phone", "Phone number", `<input id="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0801 234 5678" value="${esc(d.phone)}">`)}
        ${field("area", "Delivery area", `<select id="area"><option value="">Choose your area</option>${S.deliveryAreas.map((a, i) => `<option value="${i}">${esc(a.name)} (${feeText(a.fee)})</option>`).join("")}</select>`)}
        <div id="pickup-note" hidden>${locationNotice()}</div>
        <div id="address-wrap">${field("address", "Delivery address", `<textarea id="address" autocomplete="street-address" placeholder="House number, street, nearest landmark">${esc(d.address)}</textarea>`)}</div>
        ${field("date", lead ? `Delivery or pickup date (at least ${lead} day${lead > 1 ? "s" : ""} from today)` : "Delivery or pickup date", `<input id="date" type="date" min="${dateAfter(lead)}" value="${dateAfter(lead)}">`)}
        ${field("note", "Order note (optional)", `<textarea id="note" placeholder="Cake message, pepper level, preferred time"></textarea>`)}
        <fieldset class="options"><legend>How will you pay?</legend>
          <label class="choice"><input type="radio" name="payment" value="Card payment" ${onlineReady() ? "checked" : ""}><span><strong>Pay with card</strong><br><span class="small muted">${onlineReady() ? "Verve, Mastercard or Visa, in Paystack's secure window." : "Not switched on yet. We will send you a payment link."}</span></span></label>
          <label class="choice"><input type="radio" name="payment" value="Online payment"><span><strong>Pay online by transfer or USSD</strong><br><span class="small muted">${onlineReady() ? "Automatic payment through Paystack." : "Not switched on yet. We will send you a payment link."}</span></span></label>
          <label class="choice"><input type="radio" name="payment" value="Bank transfer" ${onlineReady() ? "" : "checked"}><span><strong>Manual bank transfer</strong><br><span class="small muted">Transfer to our account, then send us your receipt.</span></span></label>
        </fieldset>
        ${field("email", "Email (needed for card and online payment)", `<input id="email" type="email" autocomplete="email" value="${esc(d.email)}">`)}
        <button class="btn block" type="submit">Place order</button>
      </form>
      <aside class="panel stack"><h2>Your order</h2>
        ${lines().map((l) => `<div class="small">${l.qty} × ${esc(l.product.name)} (${esc(l.option)}): <strong>${money(l.total)}</strong></div>`).join("")}
        <dl class="totals">
          <div><dt>Subtotal</dt><dd>${money(subtotal())}</dd></div>
          <div><dt>Delivery</dt><dd id="sum-fee">Choose area</dd></div>
          <div class="total"><dt>Total</dt><dd id="sum-total">${money(subtotal())}</dd></div>
        </dl>
        <a href="#cart">Edit cart</a>
      </aside></div></div>`;
  }

  function onAreaChange() {
    const a = S.deliveryAreas[$("#area").value === "" ? -1 : +$("#area").value];
    $("#address-wrap").hidden = !!a?.pickup;
    $("#pickup-note").hidden = !a?.pickup;
    $("#sum-fee").textContent = a ? feeText(a.fee) : "Choose area";
    $("#sum-total").textContent = money(subtotal() + (a?.fee || 0)) + (a && a.fee === null ? " + delivery" : "");
  }

  function placeOrder(form) {
    const val = (id) => $("#" + id).value.trim();
    const area = val("area") === "" ? null : S.deliveryAreas[+val("area")];
    const phone = val("phone").replace(/[\s\-()]/g, "");
    const checks = {
      name: val("name").length < 2 && "Enter your full name.",
      phone: !/^(\+?234|0)[789]\d{9}$/.test(phone) && "Enter a Nigerian mobile number, for example 0801 234 5678.",
      area: !area && "Choose your delivery area, or pickup.",
      address: area && !area.pickup && val("address").length < 8 && "Enter your house number and street.",
      email: ((onlineReady() && CHANNELS[form.querySelector("[name=payment]:checked").value]) || val("email")) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val("email")) && "Enter your email address, for example name@gmail.com.",
      date: (!val("date") || val("date") < dateAfter(leadDays())) && "Choose a date on or after " + dateAfter(leadDays()) + "."
    };
    let firstBad = null;
    Object.entries(checks).forEach(([id, msg]) => {
      $("#" + id + "-error").textContent = msg || "";
      $("#" + id).setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg && !firstBad) firstBad = $("#" + id);
    });
    if (firstBad) { firstBad.focus(); return; }

    const order = {
      ref: "OJ-" + Date.now().toString(36).toUpperCase().slice(-6),
      name: val("name"), phone: val("phone"), email: val("email"), paidRef: "",
      area: area.name, pickup: !!area.pickup, address: area.pickup ? "" : val("address"),
      date: val("date"), note: val("note"),
      payment: form.querySelector("[name=payment]:checked").value,
      items: lines().map((l) => ({ name: l.product.name, option: l.option, qty: l.qty, total: l.total })),
      subtotal: subtotal(), fee: area.fee, total: subtotal() + (area.fee || 0),
      emailed: false
    };
    store.set("ojay-details", { name: order.name, phone: order.phone, address: val("address"), email: order.email });
    store.set("ojay-order", order);
    cart = []; save();

    // Optional automatic copy of the order to the owner
    if (S.orderEndpoint) {
      fetch(S.orderEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ ...order, summary: orderText(order) }) })
        .then((r) => { if (!r.ok) return; order.emailed = true; store.set("ojay-order", order); if (currentRoute() === "order-confirmed") render(); })
        .catch(() => {}); // the customer can still send it on WhatsApp
    }
    location.hash = "order-confirmed";
    payNow(); // opens the payment window straight away (if set up)
  }

  function orderText(o) {
    return [
      `${S.name} order ${o.ref}`, "",
      ...o.items.map((i) => `${i.qty} x ${i.name} (${i.option}) - ${money(i.total)}`), "",
      `Subtotal: ${money(o.subtotal)}`,
      `Delivery: ${feeText(o.fee)}`,
      `Total: ${money(o.total)}${o.fee === null ? " + delivery" : ""}`, "",
      `Name: ${o.name}`, `Phone: ${o.phone}`,
      o.pickup ? "Pickup from kitchen" : `Deliver to: ${o.address} (${o.area})`,
      `Date: ${o.date}`, `Payment: ${o.payment}`,
      o.note ? `Note: ${o.note}` : "",
      o.paidRef ? `Paid online, reference ${o.paidRef} (please confirm)` : ""
    ].join("\n").trim();
  }

  function confirmation() {
    const o = store.get("ojay-order", null);
    if (!o) return `<div class="wrap section stack"><h1>No order yet</h1><p>Your order details appear here after checkout.</p><div class="actions"><a class="btn" href="#menu">Browse the menu</a></div></div>`;
    const transfer = o.payment === "Bank transfer";
    const waiting = o.fee === null;
    let pay;
    if (waiting) pay = `<p>We will call you to confirm the delivery fee. Please pay after that.</p>`;
    else if (o.paidRef) pay = `<p><strong>Payment submitted: ${money(o.total)}</strong></p><p>Paystack reference: ${esc(o.paidRef)}</p><p class="small muted">We will confirm it before preparing your order.</p>`;
    else if (transfer) pay = `<p>Transfer <strong>${money(o.total)}</strong> to:</p>
      <dl class="info"><div><dt>Bank</dt><dd>${esc(S.bank.bankName)}</dd></div><div><dt>Account name</dt><dd>${esc(S.bank.accountName)}</dd></div>
      <div><dt>Account number</dt><dd class="copyrow"><span class="big">${esc(S.bank.accountNumber)}</span><button class="btn small alt" data-copy="${esc(S.bank.accountNumber)}">Copy number</button></dd></div></dl>
      <p class="small muted">Use ${esc(o.ref)} as the transfer description, then send us your receipt on WhatsApp.</p>`;
    else if (onlineReady()) pay = `<p>Total to pay: <strong>${money(o.total)}</strong></p><div class="actions"><button class="btn" data-pay>${o.payment === "Card payment" ? "Pay with card" : "Pay now"}</button></div><p class="small muted">If you already paid, do not pay again. Message us on WhatsApp.</p>`;
    else pay = `<p>We will send a secure payment link for <strong>${money(o.total)}</strong> to your WhatsApp. Never share your card PIN with anyone.</p>`;

    return `<div class="wrap section narrow stack">
      <h1>${o.emailed ? `Thank you, ${esc(o.name)}. We have your order.` : `Almost done, ${esc(o.name)}. Send us your order.`}</h1>
      <p>Order reference <span class="big">${esc(o.ref)}</span></p>
      <div class="panel stack">
        <h2>${o.emailed ? "Chat with us" : "Send your order on WhatsApp"}</h2>
        <p>${o.emailed ? "You can also message us about this order." : "We receive your order only after you press send in WhatsApp."}</p>
        <div class="actions"><a class="btn" href="${esc(waLink(orderText(o)))}" target="_blank" rel="noopener">Send order on WhatsApp</a>
        <button class="btn alt" data-copy-order>Copy order</button></div>
        <p class="small muted">WhatsApp not opening? Copy the order and send it to ${esc(S.phone)}.</p>
      </div>
      <div class="panel stack"><h2>Payment: ${esc(o.payment.toLowerCase())}</h2>${pay}</div>
      <div class="panel stack"><h2>Order summary</h2><pre id="order-text">${esc(orderText(o))}</pre></div>
      <div class="actions"><a class="btn alt" href="#home">Back to home</a></div></div>`;
  }

  /* ---------- Prices from a Google Sheet ---------- */
  // Reads CSV text into rows of cells (handles commas inside quotes)
  function readCsv(text) {
    const rows = [[]];
    let cell = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === ",") { rows[rows.length - 1].push(cell); cell = ""; }
      else if (c === "\n") { rows[rows.length - 1].push(cell); cell = ""; rows.push([]); }
      else if (c !== "\r") cell += c;
    }
    rows[rows.length - 1].push(cell);
    return rows;
  }
  const clean = (v) => String(v || "").trim().toLowerCase().replace(/\s+/g, " ");

  // Applies the sheet. Returns false if the text is not our price list.
  function applySheet(text) {
    const rows = readCsv(String(text).replace(/^\uFEFF/, ""));
    const head = rows[0].map(clean);
    const col = { food: head.indexOf("food"), size: head.indexOf("size"), price: head.indexOf("price"), show: head.indexOf("show on website") };
    if (col.food < 0 || col.size < 0 || col.price < 0) return false;
    const sheet = new Map(rows.slice(1).map((r) => [clean(r[col.food]) + "|" + clean(r[col.size]), r]));
    PRODUCTS = BASE_PRODUCTS.map((p) => {
      const options = optionsOf(p).map((o) => {
        const row = sheet.get(clean(p.name) + "|" + clean(o.label));
        if (!row) return o; // not in the sheet: keep the website price
        if (col.show >= 0 && clean(row[col.show]) === "no") return null;
        // Accepts 4500, 4,500 or ₦4,500. Anything else keeps the old price.
        const typed = String(row[col.price] || "").replace(/₦|ngn|,|\s/gi, "");
        return /^\d+(\.\d{1,2})?$/.test(typed) && +typed > 0 ? { label: o.label, price: +typed } : o;
      }).filter(Boolean);
      return options.length ? { ...p, options } : null;
    }).filter(Boolean);
    return true;
  }

  // Redraws the page without losing what the customer has typed
  function renderKeepingInput() {
    const fields = () => [...view.querySelectorAll("input, select, textarea")];
    const key = (f) => f.id || f.name + "=" + f.value;
    const saved = new Map(fields().map((f) => [key(f), f.type === "radio" ? f.checked : f.value]));
    const qty = $("#p-qty")?.textContent;
    render();
    fields().forEach((f) => {
      if (!saved.has(key(f))) return;
      if (f.type === "radio") f.checked = saved.get(key(f)); else f.value = saved.get(key(f));
    });
    if (qty && $("#p-qty")) $("#p-qty").textContent = qty;
    if ($("#area")) onAreaChange();
    const chosen = view.querySelector("#product-form [name=option]:checked");
    if (chosen) chosen.dispatchEvent(new Event("change", { bubbles: true }));
  }

  const sheetOn = () => /^https:\/\//.test(S.priceSheetLink || "") && !window.SHOP_PREVIEW;
  let sheetText = "";
  function refreshPrices() {
    if (!sheetOn()) return;
    fetch(S.priceSheetLink, { cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then((text) => {
        if (text === sheetText || !applySheet(text)) return;
        sheetText = text;
        store.set("ojay-prices", { link: S.priceSheetLink, text });
        renderKeepingInput();
      })
      .catch(() => {}); // offline or wrong link: keep the last prices
  }

  // Start with the last prices this phone saw, then ask for new ones
  function startPrices() {
    const last = store.get("ojay-prices", null);
    if (sheetOn() && last && last.link === S.priceSheetLink && applySheet(last.text)) sheetText = last.text;
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshPrices(); });

  /* ---------- 5. Router and events ---------- */
  // The part after # decides which page to show, e.g. index.html#cakes
  function currentRoute() { return location.hash.slice(1) || "home"; }

  function render() {
    const route = currentRoute();
    const cat = CATS.find((c) => c.id === route);
    const product = route.startsWith("product-") && find(route.slice(8));
    const pages = { home, menu, cart: cartPage, checkout, contact, "order-confirmed": confirmation };
    let html, title;
    if (cat) { html = category(cat); title = cat.name; }
    else if (product) { html = productPage(product); title = product.name; }
    else if (pages[route]) { html = pages[route](); title = { menu: "Menu", cart: "Cart", checkout: "Checkout", contact: "Contact", "order-confirmed": "Your order" }[route]; }
    else { html = `<div class="wrap section stack"><h1>Page not found</h1><div class="actions"><a class="btn" href="#menu">Browse the menu</a></div></div>`; title = "Page not found"; }
    view.innerHTML = html;
    document.title = title ? `${title} | ${S.name}` : S.name;
    const active = product ? product.category : route;
    document.querySelectorAll("#nav a").forEach((a) => a.hash === "#" + active ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    updateBadges();
  }

  function setUpShell() {
    const links = [["home", "Home"], ["menu", "Menu"], ...CATS.map((c) => [c.id, c.name]), ["contact", "Contact"]];
    $("#nav").innerHTML = links.map(([id, label]) => `<a href="#${id}">${esc(label)}</a>`).join("");
    $("#footer").innerHTML = `
      <div><h3>${esc(S.name)}</h3><p>${esc(S.tagline)}.</p></div>
      <div><h3>Opening hours</h3>${S.hours.map((h) => `<p>${esc(h.days)}: ${esc(h.time)}</p>`).join("")}</div>
      <div><h3>Reach us</h3><p>WhatsApp: ${esc(S.phone)}</p><p>${esc(S.email)}</p><p>Facebook: ${esc(S.facebook)}</p><p>${esc(S.address)}</p><p><a href="#contact">Contact page</a></p></div>`;
    if (S.showSampleNotice) { $("#notice").hidden = false; $("#notice").textContent = "Preview: prices, delivery fees, opening hours and bank details are samples."; }
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.pay !== undefined) payNow();
    if (t.dataset.add) { const p = find(t.dataset.add); add(p.id, optionsOf(p)[0].label, 1); }
    if (t.dataset.step) { const out = $("#p-qty"); out.textContent = Math.min(99, Math.max(1, +out.textContent + +t.dataset.step)); }
    if (t.dataset.qty || t.dataset.remove) {
      const i = +(t.dataset.qty ?? t.dataset.remove), d = +t.dataset.d;
      if (t.dataset.remove) cart.splice(i, 1);
      else cart[i].qty = Math.min(99, Math.max(1, cart[i].qty + d));
      save(); render();
      // keep keyboard users on the button they just pressed
      if (t.dataset.qty) $(`[data-qty="${i}"][data-d="${d}"]`)?.focus();
    }
    if (t.dataset.copy !== undefined || t.dataset.copyOrder !== undefined) {
      const text = t.dataset.copy ?? $("#order-text").textContent;
      Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => toast("Copied"))
        .catch(() => toast("Press and hold the text to copy it"));
    }
  });

  // Clear a form error as soon as the customer corrects that field
  document.addEventListener("input", (e) => {
    const error = e.target.id && document.getElementById(e.target.id + "-error");
    if (error) { error.textContent = ""; e.target.removeAttribute("aria-invalid"); }
  });

  document.addEventListener("change", (e) => {
    if (e.target.name === "option") {
      const p = find($("#product-form").dataset.id);
      $("#p-price").textContent = money(optionsOf(p)[+e.target.value].price);
    }
    if (e.target.id === "area") onAreaChange();
  });

  document.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.id === "product-form") {
      const p = find(f.dataset.id);
      const option = optionsOf(p)[+f.querySelector("[name=option]:checked").value];
      add(p.id, option.label, +$("#p-qty").textContent);
    }
    if (f.id === "checkout-form") placeOrder(f);
    if (f.id === "contact-form") {
      const name = $("#c-name").value.trim(), msg = $("#c-msg").value.trim();
      $("#c-name-error").textContent = name ? "" : "Enter your name.";
      $("#c-msg-error").textContent = msg ? "" : "Write your message.";
      if (name && msg) window.open(waLink(`Hello ${S.name}, my name is ${name}.\n${msg}`), "_blank", "noopener");
    }
  });

  window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); view.focus({ preventScroll: true }); });
  setUpShell();
  startPrices();
  render();
  refreshPrices();
})();
