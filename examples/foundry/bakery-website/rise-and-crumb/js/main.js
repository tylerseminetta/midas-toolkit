/* Rise & Crumb: menu, preorder logic and page scripts.
 *
 * TO CHANGE THE MENU OR PRICES: edit the MENU list just below.
 *   - price is in dollars (4.5 means $4.50)
 *   - set soldOut: true to mark an item sold out for the week
 *   - max is the most of one item a person can preorder
 * TO CHANGE THE ORDER EMAIL, CUTOFF OR MARKET DETAILS: edit SETTINGS.
 */

var MENU = [
  {
    id: "country-loaf",
    name: "Country loaf",
    price: 9,
    // SAMPLE description: replace with your own words
    desc: "Our everyday sourdough. Crackly crust, soft open crumb, slow-fermented overnight.",
    img: "images/country-loaf.svg",
    max: 6,
    soldOut: false
  },
  {
    id: "seeded-rye",
    name: "Seeded rye",
    price: 10,
    // SAMPLE description
    desc: "Dense, tangy rye packed with seeds. Slices thin and keeps all week.",
    img: "images/seeded-rye.svg",
    max: 6,
    soldOut: false
  },
  {
    id: "croissant",
    name: "Croissant",
    price: 4.5,
    // SAMPLE description
    desc: "Buttery, flaky layers. Best eaten on the walk home.",
    img: "images/croissant.svg",
    max: 12,
    soldOut: false
  },
  {
    id: "cinnamon-knot",
    name: "Cinnamon knot",
    price: 5,
    // SAMPLE description
    desc: "Soft dough tied in a knot with cinnamon sugar and a sticky glaze.",
    img: "images/cinnamon-knot.svg",
    max: 12,
    soldOut: false
  }
];

var SETTINGS = {
  bakeryName: "Rise & Crumb",
  orderEmail: "orders@riseandcrumb.example", // SAMPLE: replace with your real email
  marketName: "Riverside Farmers Market",
  marketHours: "8am to 1pm",
  marketStartHour: 8,
  marketEndHour: 13,
  cutoffDaysBefore: 2, // 2 days before Saturday = Thursday (SAMPLE: your choice)
  cutoffHour: 20, // 8pm (SAMPLE)
  holdUntil: "12:30pm", // SAMPLE: preorders held until this time
  holdUntilHour: 12,
  holdUntilMinute: 30
};

/* ---------- Pure helpers (no page needed; tested in node) ---------- */

var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

function money(n) {
  return "$" + n.toFixed(2).replace(/\.00$/, "");
}

function moneyExact(n) {
  return "$" + n.toFixed(2);
}

function findItem(id) {
  for (var i = 0; i < MENU.length; i++) {
    if (MENU[i].id === id) return MENU[i];
  }
  return null;
}

/* Which Saturday an order placed at `now` is for.
 * Orders close at the cutoff (Thursday 8pm by default). After that,
 * the order rolls over to the following Saturday. */
function nextPickup(now) {
  var sat = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var add = (6 - sat.getDay() + 7) % 7; // days until Saturday (0 if today)
  sat.setDate(sat.getDate() + add);
  var cutoff = new Date(sat.getFullYear(), sat.getMonth(), sat.getDate() - SETTINGS.cutoffDaysBefore,
    SETTINGS.cutoffHour, 0, 0);
  var rolledOver = false;
  if (now.getTime() >= cutoff.getTime()) {
    sat.setDate(sat.getDate() + 7);
    cutoff = new Date(sat.getFullYear(), sat.getMonth(), sat.getDate() - SETTINGS.cutoffDaysBefore,
      SETTINGS.cutoffHour, 0, 0);
    rolledOver = true;
  }
  return { saturday: sat, cutoff: cutoff, rolledOver: rolledOver };
}

function dayLabel(d) {
  return DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()];
}

function shortDayLabel(d) {
  return DAYS[d.getDay()].slice(0, 3) + " " + d.getDate() + " " + MONTHS[d.getMonth()].slice(0, 3);
}

function timeLabel(d) {
  var h = d.getHours();
  var m = d.getMinutes();
  var suffix = h >= 12 ? "pm" : "am";
  var h12 = h % 12 === 0 ? 12 : h % 12;
  return h12 + (m ? ":" + (m < 10 ? "0" : "") + m : "") + suffix;
}

/* cart is an object like { "country-loaf": 2, "croissant": 1 } */
function cartLines(cart) {
  var lines = [];
  for (var i = 0; i < MENU.length; i++) {
    var item = MENU[i];
    var qty = cart[item.id] || 0;
    if (qty > 0 && !item.soldOut) {
      lines.push({ id: item.id, name: item.name, qty: qty, price: item.price, subtotal: qty * item.price });
    }
  }
  return lines;
}

function cartTotal(cart) {
  var lines = cartLines(cart);
  var total = 0;
  for (var i = 0; i < lines.length; i++) total += lines[i].subtotal;
  return Math.round(total * 100) / 100;
}

function cartCount(cart) {
  var lines = cartLines(cart);
  var n = 0;
  for (var i = 0; i < lines.length; i++) n += lines[i].qty;
  return n;
}

function clampQty(item, qty) {
  qty = parseInt(qty, 10);
  if (isNaN(qty) || qty < 0) qty = 0;
  if (item.soldOut) return 0;
  if (qty > item.max) qty = item.max;
  return qty;
}

function makeRef(saturday, rand) {
  rand = rand || Math.random;
  var letters = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  var code = "";
  for (var i = 0; i < 3; i++) code += letters.charAt(Math.floor(rand() * letters.length));
  var mm = saturday.getMonth() + 1;
  var dd = saturday.getDate();
  return "RC-" + (mm < 10 ? "0" : "") + mm + (dd < 10 ? "0" : "") + dd + "-" + code;
}

/* Returns a list of problems; empty list means the order is OK to send. */
function validateOrder(order) {
  var problems = [];
  if (cartCount(order.cart) === 0) problems.push({ field: "items", message: "Choose at least one thing to hold." });
  if (!order.name || !order.name.trim()) problems.push({ field: "name", message: "Add your name so we know whose order it is." });
  if (!order.contact || order.contact.trim().length < 5) {
    problems.push({ field: "contact", message: "Add a phone number or email so we can confirm your order." });
  }
  return problems;
}

function orderText(order) {
  var p = order.pickup;
  var out = [];
  out.push("Preorder for " + dayLabel(p.saturday) + " at the " + SETTINGS.marketName + " (" + SETTINGS.marketHours + ")");
  out.push("Order reference: " + order.ref);
  out.push("");
  var lines = cartLines(order.cart);
  for (var i = 0; i < lines.length; i++) {
    out.push(lines[i].qty + " x " + lines[i].name + "  " + moneyExact(lines[i].subtotal));
  }
  out.push("Total: " + moneyExact(cartTotal(order.cart)) + " (I'll pay at the stall)");
  out.push("");
  out.push("Name: " + order.name.trim());
  out.push("Phone or email: " + order.contact.trim());
  if (order.note && order.note.trim()) out.push("Note: " + order.note.trim());
  out.push("Add me to the weekly menu email: " + (order.newsletter ? "Yes" : "No"));
  return out.join("\n");
}

function mailtoLink(order) {
  var subject = "Preorder " + order.ref + " for " + shortDayLabel(order.pickup.saturday) + ": " + order.name.trim();
  return "mailto:" + SETTINGS.orderEmail +
    "?subject=" + encodeURIComponent(subject) +
    "&body=" + encodeURIComponent(orderText(order));
}

function pad(n) { return (n < 10 ? "0" : "") + n; }

function icsDate(d, h, m) {
  return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "T" + pad(h) + pad(m) + "00";
}

function calendarFile(order) {
  var sat = order.pickup.saturday;
  var lines = cartLines(order.cart).map(function (l) { return l.qty + " x " + l.name; }).join(", ");
  var now = new Date();
  var stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + "T" +
    pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + pad(now.getUTCSeconds()) + "Z";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Rise & Crumb//Preorder//EN",
    "BEGIN:VEVENT",
    "UID:" + order.ref + "@riseandcrumb",
    "DTSTAMP:" + stamp,
    "DTSTART:" + icsDate(sat, SETTINGS.marketStartHour, 0),
    "DTEND:" + icsDate(sat, SETTINGS.holdUntilHour, SETTINGS.holdUntilMinute),
    "SUMMARY:Pick up bread from Rise & Crumb (" + order.ref + ")",
    "LOCATION:" + SETTINGS.marketName,
    "DESCRIPTION:" + lines + ". Total " + moneyExact(cartTotal(order.cart)) +
      ", pay at the stall. Held until " + SETTINGS.holdUntil + ".",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
}

/* Is a saved order still worth showing? (until the market closes on pickup day) */
function orderStillActive(saved, now) {
  if (!saved || !saved.pickupISO) return false;
  var sat = new Date(saved.pickupISO);
  var end = new Date(sat.getFullYear(), sat.getMonth(), sat.getDate(), SETTINGS.marketEndHour, 0, 0);
  return now.getTime() < end.getTime();
}

/* ---------- Saving on this device ---------- */

var STORE_KEY = "riseandcrumb-order";

function saveOrder(order) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      ref: order.ref,
      cart: order.cart,
      name: order.name,
      total: cartTotal(order.cart),
      pickupISO: order.pickup.saturday.toISOString(),
      savedAt: new Date().toISOString()
    }));
    return true;
  } catch (e) {
    return false;
  }
}

function loadOrder() {
  try {
    var raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function forgetOrder() {
  try { localStorage.removeItem(STORE_KEY); } catch (e) { /* storage blocked: nothing to forget */ }
}

/* ---------- Page code (runs only in a browser) ---------- */

function el(tag, attrs, children) {
  var node = document.createElement(tag);
  if (attrs) {
    for (var k in attrs) {
      if (k === "text") node.textContent = attrs[k];
      else if (k === "html") node.innerHTML = attrs[k];
      else node.setAttribute(k, attrs[k]);
    }
  }
  (children || []).forEach(function (c) { if (c) node.appendChild(c); });
  return node;
}

function fillDates() {
  var p = nextPickup(new Date());
  document.querySelectorAll("[data-pickup-day]").forEach(function (n) { n.textContent = dayLabel(p.saturday); });
  document.querySelectorAll("[data-pickup-short]").forEach(function (n) { n.textContent = shortDayLabel(p.saturday); });
  document.querySelectorAll("[data-cutoff]").forEach(function (n) {
    n.textContent = dayLabel(p.cutoff) + " at " + timeLabel(p.cutoff);
  });
  document.querySelectorAll("[data-email]").forEach(function (n) {
    n.textContent = SETTINGS.orderEmail;
    if (n.tagName === "A") n.setAttribute("href", "mailto:" + SETTINGS.orderEmail);
  });
  document.querySelectorAll("[data-hold-until]").forEach(function (n) { n.textContent = SETTINGS.holdUntil; });
  document.querySelectorAll("[data-year]").forEach(function (n) { n.textContent = new Date().getFullYear(); });
  return p;
}

/* Home page: draw this week's bake */
function renderHomeMenu() {
  var list = document.getElementById("bake-list");
  if (!list) return;
  list.innerHTML = "";
  MENU.forEach(function (item) {
    var card = el("li", { "class": "bake-card" + (item.soldOut ? " is-sold-out" : "") }, [
      el("img", { src: item.img, alt: "Drawing of a " + item.name.toLowerCase(), width: "120", height: "90" }),
      el("div", { "class": "bake-body" }, [
        el("h3", { text: item.name }),
        el("p", { "class": "bake-desc", text: item.desc }),
        el("div", { "class": "bake-foot" }, [
          el("span", { "class": "price", text: money(item.price) }),
          item.soldOut
            ? el("span", { "class": "sold-out-tag", text: "Sold out this week" })
            : el("a", { "class": "btn btn-small", href: "order.html?add=" + item.id, text: "Preorder" })
        ])
      ])
    ]);
    list.appendChild(card);
  });
}

function renderSavedOrderBanner() {
  var box = document.getElementById("saved-order");
  if (!box) return;
  var saved = loadOrder();
  if (!orderStillActive(saved, new Date())) { box.hidden = true; return; }
  var sat = new Date(saved.pickupISO);
  var lines = cartLines(saved.cart).map(function (l) { return l.qty + " x " + l.name; }).join(", ");
  box.innerHTML = "";
  box.appendChild(el("p", { "class": "saved-title", text: "Your preorder for " + dayLabel(sat) }));
  box.appendChild(el("p", { text: lines + " (" + moneyExact(saved.total) + ", pay at the stall). Reference " + saved.ref + "." }));
  box.appendChild(el("p", { "class": "small", text: "Saved on this device only. It's held once we reply to your email." }));
  box.hidden = false;
}

/* Preorder page */
function setupOrderPage() {
  var form = document.getElementById("order-form");
  if (!form) return;

  var pickup = nextPickup(new Date());
  var cart = {};

  var params = new URLSearchParams(window.location.search);
  var preset = params.get("add");
  if (preset && findItem(preset) && !findItem(preset).soldOut) cart[preset] = 1;

  var rolled = document.getElementById("rolled-note");
  if (rolled && pickup.rolledOver) rolled.hidden = false;

  var list = document.getElementById("order-items");
  var totalEl = document.getElementById("order-total");
  var countEl = document.getElementById("order-count");
  var itemsError = document.getElementById("items-error");

  function drawItems() {
    list.innerHTML = "";
    MENU.forEach(function (item) {
      var qty = cart[item.id] || 0;
      var label = el("div", { "class": "item-label" }, [
        el("span", { "class": "item-name", id: "name-" + item.id, text: item.name }),
        el("span", { "class": "item-price", text: item.soldOut ? "Sold out this week" : money(item.price) + " each" })
      ]);
      var row = el("li", { "class": "order-row" + (item.soldOut ? " is-sold-out" : "") }, [
        el("img", { src: item.img, alt: "", width: "64", height: "48" }),
        label
      ]);
      if (!item.soldOut) {
        var minus = el("button", { type: "button", "class": "step", "aria-label": "One less " + item.name, text: "−" });
        var input = el("input", {
          type: "number", inputmode: "numeric", min: "0", max: String(item.max), value: String(qty),
          id: "qty-" + item.id, "aria-labelledby": "name-" + item.id, "class": "qty"
        });
        var plus = el("button", { type: "button", "class": "step", "aria-label": "One more " + item.name, text: "+" });
        minus.disabled = qty <= 0;
        plus.disabled = qty >= item.max;
        minus.addEventListener("click", function () { setQty(item, (cart[item.id] || 0) - 1); });
        plus.addEventListener("click", function () { setQty(item, (cart[item.id] || 0) + 1); });
        input.addEventListener("change", function () { setQty(item, input.value); });
        row.appendChild(el("div", { "class": "stepper" }, [minus, input, plus]));
      }
      list.appendChild(row);
    });
    updateTotal();
  }

  function setQty(item, qty) {
    var focusedId = document.activeElement && document.activeElement.getAttribute("aria-label");
    cart[item.id] = clampQty(item, qty);
    drawItems();
    // keep keyboard focus on the same button after redraw
    if (focusedId) {
      var again = list.querySelector('[aria-label="' + focusedId + '"]');
      if (again && !again.disabled) again.focus();
      else {
        var input = document.getElementById("qty-" + item.id);
        if (input) input.focus();
      }
    }
  }

  function updateTotal() {
    var count = cartCount(cart);
    totalEl.textContent = moneyExact(cartTotal(cart));
    var running = document.getElementById("running-total");
    if (running) running.textContent = moneyExact(cartTotal(cart)) + (count ? " (" + count + (count === 1 ? " item)" : " items)") : "");
    countEl.textContent = count === 0 ? "Nothing chosen yet" : count + (count === 1 ? " item" : " items");
    if (count > 0) itemsError.hidden = true;
  }

  drawItems();

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var order = {
      cart: cart,
      name: form.elements["name"].value,
      contact: form.elements["contact"].value,
      note: form.elements["note"].value,
      newsletter: form.elements["newsletter"].checked,
      pickup: nextPickup(new Date())
    };
    ["name", "contact"].forEach(function (f) {
      document.getElementById(f + "-error").hidden = true;
      form.elements[f].removeAttribute("aria-invalid");
    });
    itemsError.hidden = true;

    var problems = validateOrder(order);
    if (problems.length) {
      problems.forEach(function (p) {
        var msg = document.getElementById(p.field + "-error");
        msg.textContent = p.message;
        msg.hidden = false;
        if (form.elements[p.field]) form.elements[p.field].setAttribute("aria-invalid", "true");
      });
      var first = problems[0].field;
      var target = first === "items" ? document.getElementById("items-heading") : form.elements[first];
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      if (target.focus) target.focus({ preventScroll: true });
      return;
    }

    order.ref = makeRef(order.pickup.saturday);
    saveOrder(order);
    showDone(order);
  });
}

function showDone(order) {
  document.getElementById("order-step").hidden = true;
  var done = document.getElementById("done-step");
  done.hidden = false;

  document.getElementById("done-ref").textContent = order.ref;
  document.querySelectorAll("[data-done-day]").forEach(function (n) { n.textContent = dayLabel(order.pickup.saturday); });

  var summary = document.getElementById("done-summary");
  summary.innerHTML = "";
  cartLines(order.cart).forEach(function (l) {
    summary.appendChild(el("li", {}, [
      el("span", { text: l.qty + " x " + l.name }),
      el("span", { text: moneyExact(l.subtotal) })
    ]));
  });
  summary.appendChild(el("li", { "class": "total-line" }, [
    el("span", { text: "Total, pay at the stall" }),
    el("span", { text: moneyExact(cartTotal(order.cart)) })
  ]));

  var send = document.getElementById("send-email");
  send.setAttribute("href", mailtoLink(order));

  var text = orderText(order);
  document.getElementById("order-text").value = "To: " + SETTINGS.orderEmail + "\n\n" + text;

  var copyBtn = document.getElementById("copy-order");
  var copyMsg = document.getElementById("copy-msg");
  copyBtn.onclick = function () {
    var area = document.getElementById("order-text");
    function ok() { copyMsg.textContent = "Copied. Paste it into an email or text to " + SETTINGS.orderEmail + "."; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, function () { area.select(); document.execCommand("copy"); ok(); });
    } else {
      area.select();
      document.execCommand("copy");
      ok();
    }
  };

  var cal = document.getElementById("add-calendar");
  try {
    var blob = new Blob([calendarFile(order)], { type: "text/calendar" });
    cal.setAttribute("href", URL.createObjectURL(blob));
  } catch (e) {
    cal.setAttribute("href", "data:text/calendar;charset=utf-8," + encodeURIComponent(calendarFile(order)));
  }
  cal.setAttribute("download", "rise-and-crumb-pickup-" + order.ref + ".ics");

  var again = document.getElementById("start-again");
  again.onclick = function () { window.location.href = "order.html"; };

  window.scrollTo(0, 0);
  document.getElementById("done-heading").focus();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", function () {
    fillDates();
    renderHomeMenu();
    renderSavedOrderBanner();
    setupOrderPage();
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    MENU: MENU, SETTINGS: SETTINGS, nextPickup: nextPickup, cartLines: cartLines, cartTotal: cartTotal,
    cartCount: cartCount, clampQty: clampQty, makeRef: makeRef, validateOrder: validateOrder,
    orderText: orderText, mailtoLink: mailtoLink, calendarFile: calendarFile,
    orderStillActive: orderStillActive, dayLabel: dayLabel, timeLabel: timeLabel, money: money, findItem: findItem
  };
}
