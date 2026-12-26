// The whole shop around the home page: catalogue, product, cart, checkout, account, journal, quiz, info pages.
// One page, plain #routes (works on any static host). Needs data.js, shop-data.js, main.js (window.__K) and css/app.css.
{
  const D = window.KIMERA, S = D.shop, K = window.__K, H = document.documentElement, B = document.body;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const { esc, uah, store, favs } = K;
  const phone = matchMedia("(max-width: 767px)"), calmOS = matchMedia("(prefers-reduced-motion: reduce)"), calm = { get matches() { return calmOS.matches || document.documentElement.classList.contains("m-still"); } }; // m-still: phones without movement, see index.html
  const EASE = "cubic-bezier(.65,0,.35,1)", OUT = "cubic-bezier(.22,1,.36,1)";
  const byId = new Map(D.goods.map((p) => [p.id, p]));
  const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };
  const goodsN = (n) => `${n} ${plural(n, "товар", "товари", "товарів")}`;
  const coinsN = (n) => `${uah(n).replace(" ₴", "")} ${plural(n, "coin", "coins", "coins")}`;
  const shipWhen = () => (+new Date().toLocaleString("en-GB", { timeZone: "Europe/Kyiv", hour: "2-digit", hour12: false }) % 24 < 15 ? "Відправимо сьогодні, якщо замовиш до 15:00" : "Відправимо завтра");
  const today = () => new Date().toLocaleDateString("uk-UA", { day: "numeric", month: "long" });

  // ---------- Icons: 16 box, 1px lines ----------
  const ic = (d, x = "") => `<svg class="kic" viewBox="0 0 16 16" fill="none" aria-hidden="true"${x}>${d}</svg>`;
  const L = (d) => `<path d="${d}" stroke="currentColor" stroke-width="1"/>`;
  const I = {
    back: ic(L("M10 3.5 5.5 8l4.5 4.5")), next: ic(L("M5.5 3.5 10 8l-4.5 4.5")), close: ic(L("m4 4 8 8m0-8-8 8")), down: ic(L("M3.5 6 8 10.5 12.5 6")),
    menu: ic(L("M2 5.5h12M2 10.5h12")), more: ic('<rect class="ic-dot" x="2" y="7" width="2" height="2" fill="currentColor"/><rect class="ic-dot" x="7" y="7" width="2" height="2" fill="currentColor"/><rect class="ic-dot" x="12" y="7" width="2" height="2" fill="currentColor"/>'),
    filter: ic(L("M2 5.5h6m4 0h2M2 10.5h2m4 0h6") + '<rect x="8" y="3.5" width="4" height="4" fill="currentColor"/><rect x="4" y="8.5" width="4" height="4" fill="currentColor"/>'),
    sort: ic(L("M5 2.5v11m0 0-3-3m3 3 3-3M11 13.5v-11m0 0-3 3m3-3 3 3")), plus: ic(L("M8 3v10M3 8h10")), minus: ic(L("M3 8h10")), ok: ic(L("M3.5 8.5 6.5 11.5 12.5 4.5")),
    bin: ic(L("M2.5 4.5h11M6 4.5v-2h4v2") + '<path d="M4 6h8l-.7 8H4.7z" fill="currentColor"/>'), user: ic('<rect x="5" y="1.5" width="6" height="6" fill="currentColor"/><path d="M2 14.5c0-3.6 2.7-5.5 6-5.5s6 1.9 6 5.5z" fill="currentColor"/>'),
    ruler: ic('<rect x="1.5" y="5" width="13" height="6" stroke="currentColor"/>' + L("M4.5 5v3m3.5-3v3m3.5-3v3")), heart: '<svg class="kic" viewBox="0 0 16 16" aria-hidden="true"><path class="h" d="M8 4.92412C5.53967 1.53214 1.5 3.0131 1.5 6.35715C1.5 9.62843 6.83189 11.6323 8 14C9.16801 11.6324 14.4999 9.62826 14.5 6.35715C14.5001 3.01377 10.4603 1.53214 8 4.92412Z" fill="none" stroke="#000" stroke-width="2" clip-path="url(#heartClip)"/></svg>',
    coin: '<img class="kic" src="assets/i-coin.svg" alt="">', gift: '<img class="kic" src="assets/i-gift.svg" alt="">', truck: '<img class="kic" src="assets/i-delivery.svg" alt="">', shop: '<img class="kic" src="assets/i-store.svg" alt="">', check: '<img class="kic" src="assets/i-check-o.svg" alt="">', time: '<img class="kic" src="assets/i-time.svg" alt="">',
  };
  const logo = '<svg class="logo" viewBox="0 0 368.6 80.1" aria-hidden="true"><use href="#kimeraLogo"/></svg>';
  const btn = (label, href, cls = "") => (href ? `<a class="kb ${cls}" href="${href}">` : `<button type="button" class="kb ${cls}">`) + `<span>${label}</span>${I.next}` + (href ? "</a>" : "</button>");
  const act = (label, a, cls = "") => `<button type="button" class="kb ${cls}" data-act="${a}"><span>${label}</span>${I.next}</button>`;

  // ---------- Cart ----------
  const bag = store.get("bag", []).filter((x) => byId.has(x.id));
  const blank = () => ({ promo: "", coins: false, gift: "", ship: "np", pay: "card", form: {}, user: null, orders: [], bal: 0, spent: 0, subs: [], myRev: [], quiz: [], seen: [] });
  const st = Object.assign(blank(), store.get("st", {}));
  // orders saved by the first version kept a step number and got their coins at once
  st.orders.forEach((o) => { if (typeof o.status === "number") { o.status = ["new", "pack", "sent", "done"][o.status]; o.credited = true; o.paid = !/отриман/.test(o.pay); } });
  const save = () => { store.set("bag", bag); store.set("st", st); K.setCart(count()); syncCards(); };
  const out = new Set(); // goods that sold out while they lay in the cart
  const gone = (x) => !!byId.get(x.id).soldOut || out.has(x.id), active = () => bag.filter((x) => !gone(x));
  const count = () => active().reduce((n, x) => n + x.q, 0);
  const unit = (x) => { const p = byId.get(x.id), v = (p.variants || []).find((q) => q.v === x.v); return v ? v.price : p.price; };
  const oldUnit = (x) => { const p = byId.get(x.id), v = (p.variants || []).find((q) => q.v === x.v); return (v ? v.old : p.old) || unit(x); };
  const PROMO = { "QUIZ-10": 10, "HELLO-10": 10 }; // per cent; a friend's code KIMERA-NAME gives 200 ₴, up to half of the goods
  // the whole code is in Latin letters, so it can be typed without switching the keyboard
  const LAT = { а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ie", ж: "zh", з: "z", и: "y", і: "i", ї: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ю: "iu", я: "ia" };
  const latin = (t) => [...t.toLowerCase().replace(/ія/g, "ia")].map((c) => LAT[c] ?? c.normalize("NFD")).join("").replace(/[^a-z]/g, "").toUpperCase();
  const myCode = () => { const n = latin((st.form.name || "").trim().split(" ")[0]); return "KIMERA-" + (n.length > 1 ? n : "FRIEND"); };
  const isFriend = (c) => /^KIMERA-\S{2,}$/.test(c), bought = () => st.orders.some((o) => !/^(cancelled|expired)$/.test(o.status));
  const promoOff = (c, goods) => (!c ? 0 : isFriend(c) ? Math.min(200, Math.floor(goods / 2)) : Math.round(goods * (PROMO[c] || 0) / 100));
  const promoErr = (c) => (!c ? "Введи код" : !PROMO[c] && !isFriend(c) ? "Такого коду немає, перевір літери" : isFriend(c) && c === myCode() ? "Це твій власний код, він для друзів" : c !== "QUIZ-10" && bought() ? "Цей код діє лише на перше замовлення" : "");
  const SHIP = [["np", "Нова Пошта, відділення", "1–3 дні", 70], ["courier", "Кур’єр Нової Пошти", "1–3 дні", 90], ["ukr", "Укрпошта", "3–5 днів", 45], ["self", "Самовивіз", S.address, 0]];
  const PAY = [["card", "Карткою онлайн", "Visa або Mastercard"], ["wallet", "Apple Pay або Google Pay", "В один дотик"], ["cod", "Після отримання", "Перевізник може взяти комісію за переказ коштів"]];
  const LEVELS = [["Welcome", 0, 3], ["Silver", 8000, 5], ["Gold", 20000, 7], ["Platinum", 45000, 10]];
  const level = () => LEVELS.filter((l) => st.spent >= l[1]).pop();
  const sums = () => {
    const on = active(), goods = on.reduce((n, x) => n + unit(x) * x.q, 0), full = on.reduce((n, x) => n + oldUnit(x) * x.q, 0);
    const off = promoOff(st.promo, goods), after = goods - off;
    const sh = SHIP.find((x) => x[0] === st.ship), ship = !after ? 0 : after >= S.freeFrom && st.ship !== "courier" ? 0 : sh[3];
    const coins = st.user && st.coins ? Math.min(st.bal, Math.floor(after / 2)) : 0, pay = after - coins;
    return { goods, full, off, after, ship, coins, total: pay + ship, earn: Math.floor(pay * level()[2] / 100), gift: after >= S.giftFrom };
  };
  const find = (name) => {
    let p = D.goods.find((x) => x.addName === name); if (p) return { p, v: p.variants ? p.variants[0].v : p.sizes ? p.sizes[0] : "" };
    p = D.goods.filter((x) => name.startsWith(x.addName + ", ")).sort((a, b) => b.addName.length - a.addName.length)[0];
    return p ? { p, v: name.slice(p.addName.length + 2).replace(/^розмір /, "") } : null; };
  const put = (id, v = "", q = 1) => { const x = bag.find((y) => y.id === id && y.v === v); x ? (x.q += q) : bag.push({ id, v, q }); save(); };
  let lastPress = null; document.addEventListener("pointerdown", (e) => { lastPress = e.target; }, true);
  // the product's photo flies into the cart icon
  const fly = () => {
    if (calm.matches || !lastPress) return; const card = lastPress.closest(".pcard, .kp, .bundle, .spot, .collab__main, .kact"); if (!card) return;
    const box = card.matches(".kp, .kact") ? $(".kg__s") : card, im = box && $("img", box), to = phone.matches ? $("#tabCart").parentNode : $("#cartBtn");
    if (!im || !to) return; const a = im.getBoundingClientRect(); let b = to.getBoundingClientRect(); if (!b.width) b = { left: innerWidth / 2 - 20, top: innerHeight - 40, width: 40, height: 40 };
    if (a.bottom < 0 || a.top > innerHeight) return;
    const w = Math.min(120, a.width), h = w * 4 / 3, c = document.createElement("img"); c.src = im.currentSrc || im.src; c.className = "kfly"; c.alt = "";
    Object.assign(c.style, { width: w + "px", height: h + "px", left: a.left + (a.width - w) / 2 + "px", top: a.top + (a.height - h) / 2 + "px" }); B.append(c);
    const r = c.getBoundingClientRect(), dx = b.left + b.width / 2 - r.left - w / 2, dy = b.top + b.height / 2 - r.top - h / 2;
    const y = c.animate([{ translate: "0 0", easing: "cubic-bezier(.3,-.35,.7,.6)" }, { translate: `0 ${dy}px` }], { duration: 720, fill: "both" });
    c.animate([{ transform: "translateX(0) scale(1)", opacity: 1 }, { opacity: 1, offset: .8 }, { transform: `translateX(${dx}px) scale(.12)`, opacity: 0 }], { duration: 720, easing: "cubic-bezier(.45,0,.55,1)", fill: "both" });
    y.finished.then(() => c.remove(), () => c.remove()); };
  window.KShop = { add(name) { const f = find(name); if (f) put(f.p.id, f.v); fly(); setTimeout(paintAct); return count(); }, count };

  // ---------- Snackbar with one action ----------
  const snack = (text, label, fn) => { $$(".ksn").forEach((x) => x.remove()); const n = document.createElement("div"); n.className = "ksn"; n.setAttribute("role", "status");
    n.innerHTML = `<span>${esc(text)}</span>${label ? `<button type="button">${label}</button>` : ""}`; B.append(n);
    const gone = () => { if (!n.isConnected) return; n.classList.add("is-off"); setTimeout(() => n.remove(), 260); };
    if (label) $("button", n).onclick = () => { fn(); gone(); }; setTimeout(gone, label ? 5000 : 2600); };

  // ---------- Sheet: rises from the bottom on phones (drag it down to close), stands on the right on desktop ----------
  let sheet = null;
  const openSheet = ({ title, html, foot = "", cls = "", ready }) => {
    closeSheet(true); const back = document.activeElement, w = document.createElement("div"); w.className = "ks " + cls;
    w.innerHTML = `<div class="ks__sc" data-act="close"></div><section class="ks__p" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"><header class="ks__h"><i class="ks__grip" aria-hidden="true"></i><h2>${title}</h2><button type="button" class="kx" data-act="close" aria-label="Закрити">${I.close}</button></header><div class="ks__b">${html}</div>${foot ? `<div class="ks__f">${foot}</div>` : ""}</section>`;
    B.append(w); H.classList.add("ks-on"); const p = $(".ks__p", w), sc = $(".ks__sc", w), up = phone.matches; sheet = { w, p, sc, back, up };
    if (!calm.matches) { p.animate([{ transform: up ? "translateY(100%)" : "translateX(100%)" }, { transform: "none" }], { duration: 480, easing: OUT }); sc.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320 }); }
    p.focus({ preventScroll: true }); ready && ready(p);
    // drag: from the head anywhere, from the list only when it is scrolled to its top
    let y0 = 0, x0 = 0, dy = 0, t0 = 0, on = 0; const bd = $(".ks__b", w);
    p.addEventListener("touchstart", (e) => { if (!up || e.touches.length > 1) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = e.timeStamp; dy = 0; on = e.target.closest(".ks__h") || bd.scrollTop <= 0 ? 1 : 0; }, { passive: true });
    p.addEventListener("touchmove", (e) => { if (!on) return; const d = e.touches[0].clientY - y0; if (on === 1) { if (Math.abs(d) < 6) return; if (d < 0 || Math.abs(e.touches[0].clientX - x0) > d) { on = 0; return; } on = 2; }
      e.preventDefault(); dy = Math.max(0, d); p.style.transform = `translateY(${dy}px)`; sc.style.opacity = Math.max(0, 1 - dy / p.offsetHeight); }, { passive: false });
    p.addEventListener("touchend", (e) => { if (on !== 2) return; on = 0; if (dy > p.offsetHeight * .3 || dy / (e.timeStamp - t0) > .6) closeSheet(false, dy); else { if (!calm.matches) p.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 320, easing: OUT }); p.style.transform = ""; sc.style.opacity = ""; } });
  };
  function closeSheet(now, from = 0) { if (!sheet) return; const { w, p, sc, back, up } = sheet; sheet = null; H.classList.remove("ks-on"); if (back && back.isConnected && back.focus) back.focus({ preventScroll: true });
    if (now || calm.matches) { w.remove(); return; } w.style.pointerEvents = "none";
    sc.animate([{ opacity: sc.style.opacity || 1 }, { opacity: 0 }], { duration: 260, fill: "both" });
    p.animate([{ transform: up ? `translateY(${from}px)` : "none" }, { transform: up ? "translateY(100%)" : "translateX(100%)" }], { duration: 280, easing: "cubic-bezier(.4,0,.7,.2)", fill: "both" }).finished.then(() => w.remove(), () => w.remove()); }

  // ---------- Small parts ----------
  const card = (p) => (phone.matches ? mCard(p) : K.card(p, p.n));
  const grid = (list, cls = "") => `<div class="kgrid ${cls}">${list.map(card).join("")}</div>`;
  const rail = (title, list, href, more = "Усі товари") => list.length ? `<section class="ksec"><div class="ksec__h"><h2>${title}</h2>${href ? `<a href="${href}">${more}</a>` : ""}</div><div class="krail">${list.map(card).join("")}</div></section>` : "";
  const acc = (items, open = -1) => `<div class="kacc">${items.map(([t, h], i) => `<details${i === open ? " open" : ""}><summary><span>${t}</span>${I.down}</summary><div class="kacc__b">${/^</.test(h) ? h : `<p>${h}</p>`}</div></details>`).join("")}</div>`;
  const crumbs = (...a) => `<nav class="kcr" aria-label="Шлях"><a href="#">Головна</a>${a.map(([t, h]) => h ? `<a href="${h}">${t}</a>` : `<span aria-current="page">${t}</span>`).join("")}</nav>`;
  const head = (t, n, sub) => `<header class="khd"><h1>${t}${n != null ? ` <span>(${n})</span>` : ""}</h1>${sub ? `<p>${sub}</p>` : ""}</header>`;
  const empty = (t, text, ...b) => `<div class="kempty"><p class="kempty__o" aria-hidden="true">₊✩‧₊˚౨ৎ˚₊✩‧₊</p><h1>${t}</h1><p>${text}</p><div class="krow">${b.join("")}</div></div>`;
  const pic = (p, cls = "") => `<span class="kpic ${p.cover ? "is-cover" : ""} ${cls}"><img src="${esc(p.cat === "prykrasy" ? p.img.replace("assets/broq/", "assets/broq/sm/") : p.img)}" alt="" loading="lazy"></span>`;
  const list = (rows) => `<ul class="klist">${rows.map(([t, h, sub, icn]) => `<li><a href="${h}"${/^http/.test(h) ? ' target="_blank" rel="noopener"' : ""}>${icn || ""}<span>${t}</span>${sub ? `<em>${sub}</em>` : ""}${I.next}</a></li>`).join("")}</ul>`;
  const field = (n, label, o = {}) => `<label class="kf"><span>${label}</span><input name="${n}" type="${o.type || "text"}" value="${esc(o.v ?? st.form[n] ?? "")}" placeholder="${o.ph || ""}" ${o.ac ? `autocomplete="${o.ac}"` : ""} ${o.im ? `inputmode="${o.im}"` : ""} ${o.opt ? "" : "required"} ${o.list ? `list="${o.list}"` : ""}><em role="alert"></em></label>`;
  const radio = (name, v, on, t, sub, right = "") => `<label class="kr"><input type="radio" name="${name}" value="${v}"${on ? " checked" : ""}><i></i><span>${t}<em>${sub || ""}</em></span><b>${right}</b></label>`;
  const swapUnit = (s) => s.replace(" ₴", "\u00a0₴");

  // ---------- Listings ----------
  const TYPES = [["suhe", "Сухе"], ["tonke", "Тонке"], ["kucheriave", "Кучеряве"], ["poshkodzhene", "Пошкоджене"], ["blond", "Освітлене"], ["chutlyve", "Чутлива шкіра голови"]];
  const PR = [["a", "До 500 ₴", 0, 500], ["b", "Від 500 до 1 000 ₴", 500, 1000], ["c", "Від 1 000 до 2 000 ₴", 1000, 2000], ["d", "Від 2 000 ₴", 2000, 1e9]];
  const SORT = [["pop", "Популярні", (a, b) => (b.best || 0) - (a.best || 0) || a.n - b.n], ["new", "Новинки", (a, b) => (b.isNew || 0) - (a.isNew || 0)], ["low", "Дешевші", (a, b) => a.price - b.price], ["high", "Дорожчі", (a, b) => b.price - a.price], ["off", "Найбільша знижка", (a, b) => disc(b) - disc(a)], ["choice", "Вибір Кімера", (a, b) => (b.choice || 0) - (a.choice || 0)], ["rate", "За рейтингом", (a, b) => (b.rating || 0) - (a.rating || 0)]];
  const disc = (p) => (p.old ? 1 - p.price / p.old : 0);
  const GROUPS = [["cat", "Категорія", (p) => [p.cat]], ["sub", "Підрозділ", (p) => [p.sub]], ["need", "Потреба", (p) => [...(p.problems || []), ...(p.types?.includes("blond") ? ["blond"] : [])]], // on phones hair type and problem are one group: they named the same products twice
     ["brand", "Бренд", (p) => [p.brand]], ["price", "Ціна", (p) => (p.jewel && phone.matches ? PRJ : PR).filter((r) => p.price >= r[2] && p.price < r[3]).map((r) => r[0])], ["problem", "За проблемою", (p) => p.problems || []], ["type", "Тип волосся", (p) => p.types || []], ["is", "Показати лише", (p) => [p.old && "sale", p.isNew && "new", p.choice && "choice", !p.soldOut && "stock"].filter(Boolean)]];
  const PRJ = [["ja", "До 9 000 ₴", 0, 9000], ["jb", "Від 9 000 до 12 000 ₴", 9000, 12000], ["jc", "Від 12 000 ₴", 12000, 1e9]]; // silver costs more, so it has its own steps
  const OPT = { cat: D.cats.map((c) => [c.slug, c.short]), sub: D.cats.flatMap((c) => c.subs), need: [...D.problems, ["blond", "Освітлене волосся"]], price: [...PR, ...PRJ], problem: D.problems, type: TYPES, is: [["sale", "Зі знижкою"], ["new", "Новинки"], ["choice", "Вибір Кімера"], ["stock", "В наявності"]] };
  const lbl = (g, v) => (g === "brand" ? v : OPT[g].find((o) => o[0] === v)[1]);
  const lists = new Map(); // route -> its filters, so "back" brings them back
  let cur = null;
  const pass = (p, f, skip) => GROUPS.every(([g, , get]) => g === skip || !f[g]?.length || get(p).some((v) => f[g].includes(v)));
  const shown = (c) => c.goods.filter((p) => pass(p, c.f)).sort(SORT.find((s) => s[0] === c.sort)[2]);
  const nF = (c) => Object.values(c.f).reduce((n, a) => n + a.length, 0);
  const listing = (route, title, goods, o = {}) => {
    cur = lists.get(route) || { route, f: {}, sort: "pop", n: 24 }; Object.assign(cur, { goods, title }); lists.set(route, cur);
    if (phone.matches) return mListing(route, title, goods, o);
    return `<div class="kwarm">${o.crumbs || crumbs(["Каталог", "#catalog"], [title])}${o.hero || ""}${head(title, goods.length, o.sub)}${o.nav || ""}
      ${goods.length ? `<div class="ktools"><button type="button" data-act="filters" aria-label="Фільтри">${I.filter}<span id="fN"></span></button><button type="button" data-act="sort">${I.sort}<span id="sN"></span></button></div><div class="kchips kchips--sel" id="sel"></div><div id="kres"></div>` : empty("Уже в дорозі", `У розділі «${title}» товари з’являться зовсім скоро, а поки поглянь на те, що радять наші майстри`, btn("Вибір Кімера", "#choice"))}</div>
      ${o.after || ""}`; };
  const paintList = (soft) => { const box = $("#kres"); if (!box || !cur) return; if (phone.matches) return mPaint(box, soft); const r = shown(cur), n = nF(cur);
    $("#fN").textContent = n ? br(n) : ""; $("#fN").parentElement.setAttribute("aria-label", "Фільтри" + (n ? `, обрано ${n}` : "")); $("#sN").textContent = SORT.find((s) => s[0] === cur.sort)[1];
    const c = $(".khd h1 span"); if (c) c.textContent = `(${r.length})`;
    $("#sel").innerHTML = n ? Object.entries(cur.f).flatMap(([g, a]) => a.map((v) => `<button type="button" data-off="${g}|${esc(v)}">${esc(lbl(g, v))}${I.close}</button>`)).join("") + '<button type="button" class="is-plain" data-act="clear">Скинути все</button>' : "";
    const last = Object.entries(cur.f).filter((x) => x[1].length).pop();
    box.innerHTML = r.length ? grid(r.slice(0, cur.n)) + `<div class="kmore"><p>Показано 1–${Math.min(cur.n, r.length)} з ${r.length}</p>${r.length > cur.n ? act("Показати ще", "more") : ""}</div>`
      : `<div class="kempty"><h2>За такими фільтрами нічого немає</h2><p>Спробуй прибрати останній: ${esc(lbl(last[0], last[1][last[1].length - 1]))}</p><div class="krow"><button type="button" class="kb" data-off="${last[0]}|${esc(last[1][last[1].length - 1])}"><span>Прибрати його</span>${I.next}</button>${act("Скинути все", "clear", "kb--w")}</div></div>`;
    if (soft && !calm.matches) box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: EASE }); live(); };
  const filterSheet = () => { if (phone.matches) return mFilters(); const c = cur; const body = () => GROUPS.filter((g) => !["cat", "sub", "need"].includes(g[0])).map(([g, name, get]) => {
      const base = c.goods.filter((p) => pass(p, c.f, g)), all = g === "brand" ? [...new Set(c.goods.map((p) => p.brand))].sort().map((x) => [x, x]) : OPT[g];
      const rows = all.map(([v, t]) => [v, t, base.filter((p) => get(p).includes(v)).length, c.goods.some((p) => get(p).includes(v))]).filter((r) => r[3]);
      return rows.length < 2 && g !== "is" ? "" : `<fieldset class="kfs"><legend>${name}</legend>${rows.map(([v, t, n]) => { const on = c.f[g]?.includes(v); return `<label class="kck${!n && !on ? " is-0" : ""}"><input type="checkbox" data-g="${g}" value="${esc(v)}"${on ? " checked" : ""}${!n && !on ? " disabled" : ""}><i>${I.ok}</i><span>${esc(t)}</span><em>${n}</em></label>`; }).join("")}</fieldset>`; }).join("");
    const foot = () => { const n = shown(c).length; return `<button type="button" class="kbar kbar--w" data-act="clear">Скинути</button><button type="button" class="kbar" data-act="close"><span>Показати ${goodsN(n)}</span></button>`; };
    openSheet({ title: "Фільтри", html: body(), foot: foot(), ready: (p) => p.addEventListener("change", (e) => { const i = e.target, g = i.dataset.g; if (!g) return; const a = (c.f[g] ||= []); i.checked ? a.push(i.value) : a.splice(a.indexOf(i.value), 1); const b = $(".ks__b", p), y = b.scrollTop, v = i.value; b.innerHTML = body(); b.scrollTop = y; $(".ks__f", p).innerHTML = foot(); $$("input", b).find((q) => q.dataset.g === g && q.value === v)?.focus({ preventScroll: true }); paintList(); }) }); };
  const sortSheet = () => phone.matches ? mFilters() : openSheet({ title: "Сортування", cls: "ks--s", html: SORT.map((s) => radio("sort", s[0], cur.sort === s[0], s[1])).join(""), ready: (p) => p.addEventListener("change", (e) => { cur.sort = e.target.value; paintList(1); setTimeout(closeSheet, 180); }) });
  const chips = (a, on) => `<nav class="kchips" aria-label="Розділи">${a.map(([t, h, n]) => `<a href="${h}"${h === on ? ' class="is-on" aria-current="page"' : ""}>${t}${n != null ? ` (${n})` : ""}</a>`).join("")}</nav>`;
  const SPECIAL = {
    new: ["Новинки", (p) => p.isNew, "Щойно приїхало"], sale: ["Акції", (p) => p.old, "Усе, що зараз дешевше"], best: ["Бестселери", (p) => p.best, "Те, що купують найчастіше"],
    choice: ["Вибір Кімера", (p) => p.choice, "Засоби, які наші майстри беруть додому"], mini: ["Мініатюри", (p) => p.mini, "Маленькі формати: спробувати або взяти в подорож"], all: ["Усі товари", () => 1, ""] };

  const seoFaq = () => `<section class="ksec kwrap"><div class="ksec__h"><h2>Поширені запитання</h2><a href="#faq">Усі відповіді</a></div>${acc(D.faq.slice(0, 4))}</section>`;
  const catPage = (c, sub, route) => { const all = D.goods.filter((p) => p.cat === c.slug), s = c.subs.find((x) => x[0] === sub), g = s ? all.filter((p) => p.sub === sub) : all;
    const nav = c.subs.filter(([k]) => all.some((p) => p.sub === k));
    return listing(route, s ? s[1] : c.name, g, { cat: c, sub, nav0: nav, all, crumbs: s ? crumbs(["Каталог", "#catalog"], [c.name, "#cat-" + c.slug], [s[1]]) : crumbs(["Каталог", "#catalog"], [c.name]),
      nav: nav.length > 1 ? chips([["Усе", "#cat-" + c.slug, all.length], ...nav.map(([k, t]) => [t, `#cat-${c.slug}-${k}`, all.filter((p) => p.sub === k).length])], "#" + route) : "", after: seoFaq() }); };

  // ---------- Catalogue hub ----------
  const catalog = () => { if (phone.matches) return mCatalog(); const n = (f) => D.goods.filter(f).length;
    return `<div class="kwrap">${crumbs(["Каталог"])}${head("Каталог", D.goods.length)}
      <button type="button" class="ksearch" data-act="search">${ic('<circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor"/><path d="m9.75 9.75 4.25 4.25" stroke="currentColor"/>')}<span>Бренд, засіб або категорія</span></button></div>
      ${chips([["Акції", "#sale", n((p) => p.old)], ["Новинки", "#new", n((p) => p.isNew)], ["Вибір Кімера", "#choice", n((p) => p.choice)], ["Подарунки", "#gifts"], ["Бренди", "#brands", D.brands.length], ["Мініатюри", "#mini", n((p) => p.mini)]])}
      <div class="kcats">${D.cats.map((c, i) => { const g = D.goods.filter((p) => p.cat === c.slug);
        return `<details class="kcat" name="kcat"${i ? "" : " open"}><summary><span class="kcat__m"><img src="${c.img}" alt="" loading="lazy"></span><span class="kcat__t">${c.name} <em>(${g.length})</em></span>${I.down}</summary><ul><li><a href="#cat-${c.slug}">Дивитися все</a></li>${c.subs.filter(([k]) => g.some((p) => p.sub === k)).map(([k, t]) => `<li><a href="#cat-${c.slug}-${k}">${t} <em>(${g.filter((p) => p.sub === k).length})</em></a></li>`).join("")}</ul></details>`; }).join("")}</div>
      <section class="ksec"><div class="ksec__h"><h2>За проблемою</h2></div>${chips(D.problems.map(([k, t]) => [t, "#problem-" + k, n((p) => p.problems?.includes(k))]))}</section>
      <section class="kpromo"><a href="#product-${D.bundle.id}"><img src="assets/bundle/bundle-v.webp" alt="" loading="lazy"><span><b>Зберігай (15%) з наборами</b><i>${D.bundle.name}</i></span></a><a href="#quiz"><img src="assets/quiz-poster2.webp" alt="" loading="lazy"><span><b>Не знаєш, що обрати?</b><i>Тест на 1 хвилину підбере догляд</i></span></a></section>
      ${rail("Бестселери", D.bestsellers, "#best")}`; };

  // ---------- Product ----------
  let pv = {}; // chosen volume / size of the open product
  const optsOf = (p) => (p.variants ? p.variants : p.sizes ? p.sizes.map((s) => ({ v: s, price: p.price })) : null);
  const picked = (p) => { const o = optsOf(p); return o ? o.find((x) => x.v === pv[p.id]) || (p.sizes ? null : o[0]) : { v: "", price: p.price, old: p.old }; };
  const priceHtml = (p) => { const o = picked(p) || p; return `${swapUnit(uah(o.price))}${o.old ? ` <s>${uah(o.old).replace(" ₴", "")}</s>` : ""}`; };
  const revOf = (p) => [...st.myRev.filter((r) => r.id === p.id), ...D.reviews.filter((r) => D.bestsellers[r.product] === p), ...(phone.matches ? D.more.filter((r) => r.id === p.id) : [])];
  const revHtml = (r) => `<li class="krev"><div>${r.avatar ? `<img src="${r.avatar}" alt="" loading="lazy">` : ""}<p><b>${esc(r.author)}</b><span>${esc(r.when)}${r.stars ? `, ${"★".repeat(r.stars)}` : ""}</span></p></div><p>${esc(r.text)}</p></li>`;
  const product = (p) => { const c = D.cats.find((x) => x.slug === p.cat), s = c.subs.find((x) => x[0] === p.sub), b = D.brands.find((x) => x.name === p.brand);
    const imgs = [p.img, ...(p.gal || (p.img2 ? [p.img2] : []))], o = optsOf(p), rev = revOf(p), same = D.goods.filter((x) => x !== p && x.cat === p.cat && !x.soldOut).sort((a, d) => (d.sub === p.sub) - (a.sub === p.sub)).slice(0, 8);
    const coins = Math.floor((picked(p) || p).price * level()[2] / 100);
    return `<article class="kp" data-id="${p.id}">${crumbs(["Каталог", "#catalog"], [c.name, "#cat-" + c.slug], ...(s ? [[s[1], `#cat-${c.slug}-${s[0]}`]] : []), [p.name])}
      <div class="kp__in"><div class="kg">${phone.matches ? gal(p, imgs) : `<div class="kg__t" tabindex="0" aria-label="Фото товару">${imgs.map((u, i) => `<div class="kg__s${i || p.cover || p.jewel ? " is-cover" : ""}"><img src="${esc(u)}" alt="${i ? "" : esc(p.name)}" ${i > 1 ? 'loading="lazy"' : ""}></div>`).join("")}</div>`}
        ${imgs.length > 1 ? `<p class="kg__n" aria-hidden="true">( <span id="gN">1</span> )</p>` : ""}${badge(p)}<button type="button" class="kg__f" data-fav="${p.id}" aria-pressed="${favs.has(p.id)}" aria-label="До обраного">${I.heart}</button></div>
      <div class="kp__i"><div class="kp__top"><a class="kp__b" href="#brand-${b.slug}">${esc(p.brand)}</a><h1>${esc(p.name)}</h1>
        ${p.rating || rev.length ? `<a class="kp__r" href="#reviews-${p.id}">★ ${p.rating || "5.0"} <span>(${p.reviews || rev.length})</span></a>` : `<a class="kp__r" href="#review-${p.id}">Напиши перший відгук</a>`}</div>
        <p class="kp__p" id="pP">${priceHtml(p)}</p>
        ${o ? `<div class="kp__o"><div class="kp__oh"><span>${p.sizes ? "Розмір" : p.jewel ? "Кількість" : "Об’єм"}</span>${p.sizes ? `<button type="button" data-act="sizes">${I.ruler}<span>Таблиця розмірів</span></button>` : ""}</div><div class="kopt" role="radiogroup">${o.map((x) => `<button type="button" role="radio" aria-checked="${picked(p)?.v === x.v}" data-opt="${esc(x.v)}"${phone.matches && miniOf(p) === x ? " data-mini" : ""}>${esc(x.v)}</button>`).join("")}</div></div>` : p.vol ? `<p class="kp__v">${p.vol}</p>` : ""}
        <div class="kp__buy">${buyBtn(p)}</div>
        ${phone.matches ? miniBar(p) + setCard(p) + facts(p, coins) : `<ul class="kfacts">${p.soldOut ? "" : `<li>${I.check}<span>В наявності</span></li>`}<li>${I.coin}<span>Повернемо ${coinsN(coins)}</span></li><li>${I.truck}<span>${p.price >= S.freeFrom ? "Доставка безкоштовна, крім кур’єра" : shipWhen()}</span></li>${p.price >= S.giftFrom ? `<li>${I.gift}<span>До замовлення додамо подарунок на вибір</span></li>` : ""}</ul>`}
        ${acc([["Опис", p.desc + (p.scent ? `<br><br>Аромат: ${p.scent[0].toLowerCase() + p.scent.slice(1)}` : "")], ...(p.set ? [["Що в наборі", `<ol class="ksteps">${p.set.map((x, i) => `<li><b>(${"абвг"[i]})</b><span>${x}</span></li>`).join("")}</ol>`]] : []), [p.jewel ? "Матеріал" : "Склад", `<ul class="kkey">${(p.key || []).map((x) => `<li>${x}</li>`).join("")}${p.jewel ? "" : "<li>Повний склад є на упаковці, якщо маєш алергію, запитай нас перед покупкою</li>"}</ul>`], [p.jewel ? "Догляд" : "Застосування", `<ol class="ksteps">${p.how.map((x, i) => `<li><b>(${i + 1})</b><span>${x}</span></li>`).join("")}</ol>`], ["Доставка й повернення", `<ul class="kkey"><li>Нова Пошта 1–3 дні, від 70 ₴, від 3 000 ₴ безкоштовно</li><li>${p.jewel ? "Вироби зі срібла" : "Косметику"} належної якості за законом не повертають, а з дефектом повернемо гроші або замінимо</li></ul>`]], 0)}
      </div></div></article>
      ${p.how && !p.jewel ? "" : ""}${rail("Пасує до цього", same, "#cat-" + c.slug)}
      <section class="ksec kwrap"><div class="ksec__h"><h2>Відгуки (${rev.length})</h2><a href="#review-${p.id}">Написати відгук</a></div>${rev.length ? phone.matches ? mRevs(rev) : `<ul class="krevs">${rev.slice(0, 2).map(revHtml).join("")}</ul>` : `<p class="kwrap__p">Поки що тут тихо. За перший відгук нарахуємо 50 coins, з фото 100</p>`}</section>
      <a class="kquiz" href="#quiz"><img src="assets/quiz-poster2.webp" alt="" loading="lazy"><span>Не впевнена, що це твоє? Пройди тест на 1 хвилину${I.next}</span></a>`.replace("Не впевнена, що це твоє?", "Вагаєшся, чи це твоє?").replace(/<a class="kquiz"[^]*$/, (x) => (phone.matches ? `<div class="kbanw">${banner("quiz").outerHTML}</div>` : x)); };
  const badge = (p) => (p.old ? `<span class="pbadge">Знижка (${Math.round(disc(p) * 100)}%)</span>` : p.isNew ? '<span class="pbadge pbadge--new">✶ Новинка</span>' : "");
  const buyBtn = (p) => p.soldOut ? (st.subs.includes(p.id) ? '<button type="button" class="kbar" disabled>Напишемо, щойно з’явиться</button>' : '<button type="button" class="kbar" data-act="notify"><span>Повідомити про наявність</span></button>')
    : picked(p) ? `<button type="button" class="kbar" data-act="buy"><span>До кошика</span><b>${swapUnit(uah(picked(p).price))}</b></button>` : '<button type="button" class="kbar" data-act="needsize"><span>Обери розмір</span></button>';

  // ---------- Bottom action bar (phones): stands in for the tab bar on product, cart and checkout ----------
  const bar = document.createElement("div"); bar.className = "kact"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Дія"); B.append(bar);
  let barHtml = null;
  function paintAct() { const h = barHtml && (pageP || bag.length) ? barHtml() : ""; if (bar.__h !== h) { bar.__h = h; bar.innerHTML = h && phone.matches ? `<button type="button" class="kact__x" data-act="back" aria-label="Назад">${I.back}</button>${h}` : h; } bar.classList.toggle("is-on", !!h); B.classList.toggle("has-act", !!h); const x = $(".kp__buy"); if (x && pageP) { const q = buyBtn(pageP); if (x.__h !== q) { x.__h = q; x.innerHTML = q; } } }
  let pageP = null, justAdded = 0;

  // ---------- Cart ----------
  const progress = (s) => { const row = (goal, icn, yet, done) => { const k = Math.min(1, s.after / goal); return `<li><p>${icn}<span>${k < 1 ? yet(goal - s.after) : done}</span></p><i><b style="transform:scaleX(${k})"></b></i></li>`; };
    return `<ul class="kprog">${row(S.freeFrom, I.truck, (n) => `Ще ${uah(n)} до безкоштовної доставки`, "Доставка безкоштовна, крім кур’єра")}${row(S.giftFrom, I.gift, (n) => `Ще ${uah(n)} до подарунка`, "Подарунок твій, обереш під час оформлення")}</ul>`; };
  const totals = (s) => `<dl class="ksum"><div><dt>Товари (${count()})</dt><dd>${uah(s.full)}</dd></div>${s.full > s.goods ? `<div><dt>Знижка</dt><dd>−${uah(s.full - s.goods)}</dd></div>` : ""}${s.off ? `<div><dt>Промокод ${st.promo}</dt><dd>−${uah(s.off)}</dd></div>` : ""}${s.coins ? `<div><dt>Beauty coins</dt><dd>−${uah(s.coins)}</dd></div>` : ""}<div><dt>Доставка</dt><dd>${s.ship ? uah(s.ship) : "Безкоштовно"}</dd></div><div class="is-t"><dt>Разом</dt><dd>${uah(s.total)}</dd></div></dl>`;
  const line = (x, i, ro) => { const p = byId.get(x.id), u = x.u ?? unit(x), old = oldUnit(x), no = !ro && gone(x); return `<li class="kln" data-i="${i}">${ro ? "" : `<button type="button" class="kln__del" data-act="del" data-i="${i}" aria-label="Прибрати ${esc(p.name)}">${I.bin}<span>Прибрати</span></button>`}<div class="kln__in"><a href="#product-${p.id}">${pic(p)}</a><div class="kln__t"><a href="#product-${p.id}"><b>${esc(p.brand)}</b>${esc(p.name)}</a><p>${esc(x.v ? (p.sizes ? "Розмір " + x.v : x.v[0].toUpperCase() + x.v.slice(1)) : p.vol || "")}</p></div>${no ? `<p class="kln__p kln__no">Щойно закінчилось</p>` : ro ? `<p class="kln__p">${x.q} × ${uah(u)}</p>` : `<div class="kq"><button type="button" data-act="q-" data-i="${i}" aria-label="Менше">${I.minus}</button><span aria-live="polite">${x.q}</span><button type="button" data-act="q+" data-i="${i}" aria-label="Більше">${I.plus}</button></div><p class="kln__p">${uah(u * x.q)}${old > u ? ` <s>${uah(old * x.q).replace(" ₴", "")}</s>` : ""}</p>`}</div></li>`; };
  const cart = () => { if (!bag.length) return empty("Кошик порожній", "Почни з бестселерів або дай тесту підібрати догляд", btn("До бестселерів", "#best"), btn("Пройти тест", "#quiz", "kb--w")).replace(/<div class="krow">[\s\S]*<\/div>(?=<\/div>$)/, (m) => (phone.matches ? go2() : m)) + (favs.size ? rail("Ти зберігаєш в обраному", [...favs].map((id) => byId.get(id)).filter(Boolean), "#fav", "Обране") : phone.matches ? rail("Радять наші майстри", D.goods.filter((p) => p.choice).slice(0, 8), "#choice", "Усі") : rail("Бестселери", D.bestsellers, "#best"));
    const s = sums(), ok = active().length, sub = new Set(bag.map((x) => x.id)), cross = D.goods.filter((p) => !sub.has(p.id) && !p.soldOut && !p.jewel && p.price < 1000).slice(0, 8);
    return `<div class="kwrap kcart">${crumbs(["Кошик"])}${head("Кошик", count())}<div class="kcols"><div>${ok < bag.length ? `<p class="knote kwarn" role="status">${ok ? "Дещо щойно закінчилось. Ці товари не потраплять у замовлення, решту можна оформити" : "Усе з кошика щойно закінчилось. Прибери ці товари й обери щось схоже"}</p>` : ""}${progress(s)}<ul class="klns">${bag.map((x, i) => line(x, i)).join("")}</ul><p class="khint">Потягни товар ліворуч, щоб прибрати</p></div>
      <aside class="kside"><form class="kpr" data-form="promo"><label class="kf"><span>Промокод</span><input name="code" value="${esc(st.promo)}" autocomplete="off" autocapitalize="characters" placeholder="Є код? Введи його"><em role="alert"></em></label><button class="kb"><span>${st.promo ? "Прибрати" : "Застосувати"}</span>${I.next}</button></form>${totals(s)}<p class="kearn">${I.coin}<span>Повернемо ${coinsN(s.earn)}</span></p>${ok ? `<a class="kbar only-d" href="#checkout"><span>Оформити</span><b>${uah(s.total)}</b></a>` : ""}</aside></div></div>${rail("Додай до замовлення", cross)}`; };
  const repaintCart = () => { const y = scrollY; app.innerHTML = cart(); after(); paintAct(); scrollTo({ top: y, behavior: "instant" }); };

  // ---------- Checkout ----------
  const STEPS = [["checkout", "Контакти"], ["checkout-delivery", "Доставка"], ["checkout-payment", "Оплата"]];
  const checkout = (r) => { if (!active().length) return cart(); const k = STEPS.findIndex((x) => x[0] === r), s = sums(); let b;
    if (k > 0 && !validContacts()) { location.replace("#checkout"); return ""; }
    if (k === 2 && !validShip()) { location.replace("#checkout-delivery"); return ""; }
    if (k === 0) b = `${st.user ? "" : `<p class="knote">Маєш акаунт? <a href="#login">Увійди</a>, і дані підставляться самі</p>`}${field("name", "Ім’я та прізвище", { ac: "name" })}${field("tel", "Телефон", { type: "tel", ac: "tel", im: "tel", ph: "+380" })}${field("mail", "Email", { type: "email", ac: "email", im: "email" })}<div>${tick("nocall", "Не передзвонювати, якщо все зрозуміло", st.form.nocall)}${tick("news", "Надсилати новини й знижки, відписатися можна будь-коли", st.form.news)}</div>`;
    if (k === 1) b = `<div class="krs">${SHIP.map(([v, t, d, n]) => radio("ship", v, st.ship === v, t, d, n && !(s.after >= S.freeFrom && v !== "courier") ? uah(n) : "Безкоштовно")).join("")}</div><div id="shipF">${shipFields()}</div>`;
    if (k === 2) b = `<dl class="ksum kchk"><div><dt>Отримувач</dt><dd>${esc(st.form.name)}<br>${esc(st.form.tel)}<br>${esc(st.form.mail)}</dd><a href="#checkout">Змінити<span class="sr-only"> отримувача</span></a></div><div><dt>Доставка</dt><dd>${SHIP.find((x) => x[0] === st.ship)[1]}<br>${esc(whereTo())}</dd><a href="#checkout-delivery">Змінити<span class="sr-only"> доставку</span></a></div></dl>
      <div class="krs">${PAY.map(([v, t, d]) => radio("pay", v, st.pay === v, v === "cod" && st.ship === "self" ? "У магазині" : t, v === "cod" && st.ship === "self" ? "Коли забиратимеш замовлення" : d)).join("")}</div>
      ${st.user && st.bal ? `<label class="kck kck--row"><input type="checkbox" name="coins"${st.coins ? " checked" : ""}><i>${I.ok}</i><span>Списати ${coinsN(Math.min(st.bal, Math.floor(s.after / 2)))}</span><em>є ${st.bal}</em></label>` : st.user ? "" : `<p class="knote">${I.coin}<span><a href="#login">Увійди</a>, щоб отримати ${coinsN(s.earn)} за це замовлення</span></p>`}
      ${s.gift ? `<fieldset class="kfs"><legend>Обери подарунок</legend><div class="kgifts">${GIFTS.map((id) => { const p = byId.get(id); return `<label><input type="radio" name="gift" value="${id}"${st.gift === id ? " checked" : ""}>${pic(p)}<span>${esc(p.name)}, ${p.vol}</span></label>`; }).join("")}</div></fieldset>` : ""}
      ${field("note", "Коментар до замовлення", { opt: 1 })}`;
    return `<div class="kwrap">${crumbs(["Кошик", "#bag"], ["Оформлення"])}${head("Оформлення")}<ol class="ksts">${STEPS.map((x, i) => `<li class="${i < k ? "is-done" : i === k ? "is-on" : ""}">${i < k ? `<a href="#${x[0]}">${x[1]}</a>` : `<span${i === k ? ' aria-current="step"' : ""}>${x[1]}</span>`}</li>`).join("")}</ol>
      <div class="kcols"><form class="kform" data-form="${r}" novalidate id="coF">${b}<button class="kbar only-d"><span>${k < 2 ? "Далі: " + STEPS[k + 1][1].toLowerCase() : "Оформити замовлення"}</span><b>${k === 2 ? uah(s.total) : ""}</b></button>${k === 2 ? '<p class="knote">Натискаючи «Оформити замовлення», ти погоджуєшся з <a href="#offer">договором оферти</a> та <a href="#policy">політикою конфіденційності</a></p>' : ""}${helpRow}</form>
      <aside class="kside"><ul class="klns klns--ro">${active().map((x, i) => line(x, i, 1)).join("")}</ul><div id="coS">${totals(s)}</div></aside></div></div>`; };
  const tick = (n, t, on) => `<label class="kck"><input type="checkbox" name="${n}"${on ? " checked" : ""}><i>${I.ok}</i><span>${t}</span></label>`;
  const helpRow = `<nav class="khelp" aria-label="Допомога"><a href="#shipping">Доставка та оплата</a><a href="#returns">Повернення</a><button type="button" data-act="support">Підтримка</button></nav>`;
  const whereTo = () => (st.ship === "self" ? S.address : `${st.form.city}, ${st.ship === "courier" ? st.form.addr : st.ship === "ukr" ? "індекс " + st.form.branch : "відділення " + st.form.branch}`);
  const GIFTS = ["sense-education-hand-cream", "keune-the-rock", "keune-shine-therapy"];
  const shipFields = () => st.ship === "self" ? `<p class="knote">${I.shop}<span>${S.address}<br>${S.hours}<br>Напишемо, щойно замовлення можна забрати</span></p>` : field("city", "Місто", { ac: "address-level2", list: "cities" }) + (st.ship === "courier" ? field("addr", "Вулиця, будинок, квартира", { ac: "street-address" }) : field("branch", st.ship === "ukr" ? "Індекс відділення" : "Номер відділення або поштомата", { im: "numeric" })) + '<datalist id="cities"><option>Київ<option>Львів<option>Одеса<option>Дніпро<option>Харків<option>Запоріжжя<option>Вінниця<option>Полтава<option>Чернівці<option>Івано-Франківськ</datalist>';
  const RULE = { name: (v) => (v.trim().length < 2 ? "Напиши ім’я, щоб ми знали, до кого звертатися" : ""), tel: (v) => (/^\+?380\d{9}$/.test(v.replace(/[\s()-]/g, "")) ? "" : "Має бути 12 цифр, наприклад +380 67 123 45 67"), mail: (v) => (/^\S+@\S+\.\S{2,}$/.test(v) ? "" : "Перевір адресу, здається, у ній помилка"),
    city: (v) => (v.trim().length < 2 ? "Вкажи місто" : ""), addr: (v) => (v.trim().length < 5 ? "Вкажи вулицю й будинок" : ""), branch: (v) => (/\d/.test(v) ? "" : "Вкажи номер"), n: (v) => (/\d{4}/.test(v) ? "" : "Номер є в листі, наприклад KM-1001"), ttn: (v) => (v.replace(/\D/g, "").length < 8 ? "Перевір номер, він довший" : "") };
  const validContacts = () => ["name", "tel", "mail"].every((k) => !RULE[k](st.form[k] || ""));
  const validShip = () => st.ship === "self" || (!RULE.city(st.form.city || "") && !RULE[st.ship === "courier" ? "addr" : "branch"](st.form[st.ship === "courier" ? "addr" : "branch"] || ""));
  const check = (form) => { let bad = null; $$("input", form).forEach((i) => { const f = RULE[i.name]; if (!f) return; const m = f(i.value), e = i.closest(".kf") && $("em", i.closest(".kf")); if (e) e.textContent = m; i.setAttribute("aria-invalid", !!m); if (m && !bad) bad = i; }); if (bad) { bad.focus(); if (!calm.matches) bad.closest(".kf").animate([{ transform: "none" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "none" }], { duration: 320, easing: EASE }); } return !bad; };
  // ---------- Orders: every state from "waiting for payment" to "money returned" ----------
  // Payment is not connected: the pay screen says so, takes no card data and lets you choose what the bank answers.
  const HOLD = 30 * 60e3, DEMO = "demo-";
  const online = (o) => !/отриман|магазин/i.test(o.pay), self = (o) => o.ship === "Самовивіз", no = (o) => (o.demo ? "KM-2048" : o.n);
  const STEP = (o) => ["Прийнято", "Збираємо", self(o) ? "Можна забрати" : "У дорозі", "Отримано"];
  const ST = (o) => ({ // name, step, what happens now
    unpaid: ["Чекає на оплату", -1, "Товари відкладено для тебе. Щойно оплата пройде, почнемо збирати"],
    expired: ["Час на оплату вийшов", -2, "Замовлення скасувалося само, гроші не списано. Його можна повторити в один дотик"],
    new: ["Прийнято", 0, o.paid ? "Оплату отримали, скоро почнемо збирати" : self(o) ? "Оплатиш у магазині, коли забиратимеш" : "Оплатиш, коли отримаєш"],
    pack: ["Збираємо", 1, `Пакуємо твоє замовлення. Якщо треба щось змінити, зателефонуй: <a href="tel:${S.tel}">${S.phone}</a>`],
    sent: ["У дорозі", 2, "Посилка їде до тебе. Напишемо, щойно вона буде на місці"],
    ready: self(o) ? ["Можна забрати", 2, `Чекаємо на тебе: ${S.address}, ${S.hours}. Назви номер замовлення`] : ["Чекає у відділенні", 2, "Посилка на місці. Візьми телефон і документ, огляни вміст перед тим, як забрати"],
    done: ["Отримано", 3, "Сподіваємось, усе сподобалось. Якщо щось не так, оформи повернення просто тут"],
    back: ["Не забрали вчасно", -2, "Посилка повертається до нас. Напиши, якщо хочеш, щоб ми відправили її ще раз"],
    cancelled: ["Скасовано", -2, o.paid ? "Гроші повернемо на картку, з якої була оплата" : "Гроші не списано"],
  })[o.status];
  const RT = { review: ["Розглядаємо", 0, "Відповімо протягом робочого дня"], ok: ["Погоджено", 1, "Надішли товар назад. Адресу для посилки ми написали в листі, а сюди впиши номер ТТН"], way: ["Їде до нас", 2, "Щойно отримаємо й перевіримо, завершимо повернення"], paid: ["Завершено", 3, ""], refused: ["Відмовлено", -2, "Ми не підтвердили дефект. Не погоджуєшся? Напиши нам, перевіримо ще раз"] };
  const WHY = [["broken", "Пошкоджено в дорозі", "Розбите, пролите, зім’яте"], ["defect", "Дефект", "Не працює або має дивний вигляд"], ["wrong", "Приїхало не те", "Інший товар, об’єм або розмір"], ["mind", "Не підійшло", "До 14 днів, товар не відкривали"]];
  const WANT = [["money", "Повернути гроші"], ["swap", "Замінити на такий самий"]];
  const retName = (r) => (r.status === "paid" ? (r.want === "swap" ? "Заміну надіслано" : "Гроші повернуто") : RT[r.status][0]);
  const steps = (a, k) => `<ol class="kstat">${a.map((t, i) => `<li class="${i <= k ? "is-on" : ""}"${i === k ? ' aria-current="step"' : ""}>${t}</li>`).join("")}</ol>`;
  const waiting = () => st.orders.reduce((n, o) => n + (o.earn && !o.credited && !/^(cancelled|expired|back)$/.test(o.status) ? o.earn : 0), 0);

  // sample orders for looking at every state (#states); they live only until the page is reloaded
  const demos = new Map();
  const demoOrder = (k) => { if (demos.has(k)) return demos.get(k); const [a, r] = k.split("_"), it = ["keune-smooth-operator", "sense-education-hand-cream"].map((id) => ({ id, v: "", q: 1, u: byId.get(id).price })), shop = a === "pickup", total = it.reduce((n, x) => n + x.u, 0) + (shop ? 0 : 70);
    const status = shop ? "ready" : a; if (!ST({ status, pay: "", ship: "" })) return null;
    const o = { n: DEMO + k, demo: 1, date: today(), items: it, total, ship: shop ? "Самовивіз" : SHIP[0][1], shipCost: shop ? 0 : 70, to: shop ? S.address : "Київ, відділення 12", pay: PAY[0][1], paid: !/unpaid|expired/.test(a), earn: 0, gift: "", status, until: Date.now() + HOLD, ttn: /sent|ready|done|back/.test(a) ? "20450000000000" : "", doneAt: Date.now(), who: { name: "Ім’я Прізвище", tel: "+380 00 000 00 00", mail: "name@example.com" } };
    if (r && RT[r.replace("swap", "paid")]) o.ret = { n: "RT-2048", date: today(), items: [0], why: "broken", want: r === "swap" ? "swap" : "money", text: "Флакон приїхав із тріщиною", photos: 2, status: r === "swap" ? "paid" : r, ttn: /way|paid|swap/.test(r) ? "20450000000001" : "" };
    demos.set(k, o); return o; };
  const late = () => st.orders.forEach((o) => { if (o.status === "unpaid" && Date.now() > o.until) shut(o, "expired"); });
  const getOrder = (n) => { late(); return n.startsWith(DEMO) ? demoOrder(n.slice(DEMO.length)) : st.orders.find((o) => o.n === n); };
  const withOrder = (n, f) => { const o = getOrder(n); return o ? () => f(o) : notFound; };
  const shut = (o, status) => { o.status = status; if (!o.demo && o.coins) { st.bal += o.coins; o.coins = 0; } save(); };
  const setStatus = (o, status) => { o.status = status; if (status === "done") { o.doneAt = Date.now(); o.paid = true; if (o.earn && !o.credited) { st.bal += o.earn; st.spent += o.total; o.credited = true; } } save(); };

  const wait = (t) => { app.innerHTML = `<div class="kwait" role="status"><div class="kmoon"></div><p>${t}</p></div>`; barHtml = null; paintAct(); jump(0); };
  let placing = 0;
  const placeOrder = () => { if (placing) return; const s = sums(); if (!s.goods) return to("bag"); placing = 1; wait("Оформлюємо замовлення");
    setTimeout(() => { placing = 0; if (navigator.onLine === false) { location.replace("#offline"); return; } // the cart stays as it was
      const n = "KM-" + (1001 + st.orders.length), card = st.pay !== "cod", o = { n, date: today(), items: active().map((x) => ({ ...x, u: unit(x) })), total: s.total, ship: SHIP.find((x) => x[0] === st.ship)[1], shipCost: s.ship, off: s.off + s.coins, coins: s.coins, to: whereTo(), pay: card ? PAY.find((x) => x[0] === st.pay)[1] : st.ship === "self" ? "У магазині" : PAY[2][1], paid: false, earn: st.user ? s.earn : 0, gift: s.gift ? st.gift || GIFTS[0] : "", status: card ? "unpaid" : "new", until: Date.now() + HOLD, note: st.form.note || "", nocall: !!st.form.nocall, who: { name: st.form.name, tel: st.form.tel, mail: st.form.mail } };
      st.orders.unshift(o); st.bal -= s.coins; bag.length = 0; out.clear(); st.promo = ""; st.coins = false; st.gift = ""; delete st.form.note; save(); location.replace(card ? "#pay-" + n : "#thanks-" + n); }, 1200); };

  const timer = (o) => `<p class="knote">${I.time}<span>Тримаємо товари для тебе ще <span class="ktime" data-until="${o.until}"></span></span></p>`;
  const payPage = (o) => { if (o.status !== "unpaid") { location.replace("#order-" + o.n); return ""; }
    return `<div class="kwrap knar">${head("Оплата", null, `Замовлення ${no(o)}. ${o.pay}`)}<dl class="ksum"><div class="is-t"><dt>До сплати</dt><dd>${uah(o.total)}</dd></div></dl><div class="kpayt">${timer(o)}</div>
      <section class="kbank"><h2>Тут буде захищена сторінка банку</h2><p>Оплату ще не підключено, гроші не спишуться. Обери відповідь банку, щоб пройти далі</p><div>${[["payok", "Оплата пройшла"], ["payno", "Банк відхилив оплату"], ["paytime", "Час на оплату вийшов"], ["payback", "Повернутися без оплати"]].map(([a, t]) => `<button type="button" data-act="${a}:${o.n}"><span>${t}</span>${I.next}</button>`).join("")}</div></section>${helpRow}</div>`; };
  const declined = (o) => { if (o.status !== "unpaid") { location.replace("#order-" + o.n); return ""; }
    return `<div class="kwrap knar">${head("Оплата не пройшла", null, `Банк відхилив платіж, гроші не списано. Замовлення ${no(o)} на місці`)}${timer(o)}<ul class="kkey kwhy"><li>Перевір, чи вистачає коштів і чи не вичерпано ліміт на оплату в інтернеті</li><li>Підтвердь платіж у застосунку банку, якщо він про це питає</li><li>Спробуй іншу картку</li></ul><div class="krow">${btn("Спробувати ще", "#pay-" + o.n)}${act(self(o) ? "Оплатити в магазині" : "Оплатити після отримання", "paycod:" + o.n, "kb--w")}</div>${helpRow}</div>`; };
  const offline = () => empty("Немає зв’язку", "Замовлення не відправлено, гроші не списано, а кошик на місці. Перевір інтернет і спробуй ще раз", btn("Спробувати ще", "#checkout-payment"), act("Підтримка", "support", "kb--w"));

  const orderBody = (o, quiet) => { const [name, k, text] = ST(o), ttn = o.ttn && k > 1 ? o.ttn : "", url = o.ship === "Укрпошта" ? "https://track.ukrposhta.ua/tracking_UA.html?barcode=" : "https://novaposhta.ua/tracking/?cargo_number=";
    const b = { unpaid: btn("Оплатити", "#pay-" + o.n) + act("Скасувати", "cancel:" + o.n, "kb--w"), new: act("Скасувати замовлення", "cancel:" + o.n, "kb--w"), done: (o.ret ? "" : btn("Повернути або обміняти", "#return-" + o.n)) + btn("Написати відгук", "#review-" + o.items[0].id, "kb--w"), expired: act("Замовити ще раз", "repeat:" + o.n), cancelled: act("Замовити ще раз", "repeat:" + o.n), back: act("Написати нам", "support") }[o.status] || "";
    return `${k >= 0 ? steps(STEP(o), k) : ""}${quiet ? "" : `<div class="know" role="status"><h2>${name}</h2><p>${text}</p>${o.status === "unpaid" ? timer(o) : ""}${ttn ? `<p>ТТН ${ttn}${o.demo ? " (приклад)" : `, <a href="${url + ttn}" target="_blank" rel="noopener">відстежити посилку</a>`}</p>` : ""}${b ? `<div class="krow">${b}</div>` : ""}</div>`}${o.ret ? retBody(o) : ""}
      <ul class="klns klns--ro">${o.items.map((x, i) => line(x, i, 1)).join("")}</ul>${o.gift ? `<p class="kearn">${I.gift}<span>Подарунок: ${esc(byId.get(o.gift).name)}</span></p>` : ""}<dl class="ksum">${o.who ? `<div><dt>Отримувач</dt><dd>${esc(o.who.name)}<br>${esc(o.who.tel)}</dd></div>` : ""}<div><dt>Доставка</dt><dd>${o.ship}, ${o.shipCost ? uah(o.shipCost) : "безкоштовно"}</dd></div><div><dt>Куди</dt><dd>${esc(o.to)}</dd></div><div><dt>Оплата</dt><dd>${o.pay}${o.paid ? ", оплачено" : ""}</dd></div>${o.off ? `<div><dt>Знижка</dt><dd>−${uah(o.off)}</dd></div>` : ""}${o.earn && k >= -1 ? `<div><dt>${o.credited ? "Нараховано" : "Нарахуємо після отримання"}</dt><dd>${coinsN(o.earn)}</dd></div>` : ""}${o.note ? `<div><dt>Коментар</dt><dd>${esc(o.note)}</dd></div>` : ""}<div class="is-t"><dt>Разом</dt><dd>${uah(o.total)}</dd></div></dl>`; };
  const order = (o) => `<div class="kwrap knar">${head("Замовлення " + no(o), null, o.date)}${orderBody(o)}<div class="krow">${o.status === "done" ? act("Повторити", "repeat:" + o.n) : ""}${act("Зберегти підтвердження", "print", "kb--w")}${act("Підтримка", "support", "kb--w")}</div></div>`;
  const thanks = (o) => { if (o.status === "unpaid") { location.replace("#pay-" + o.n); return ""; }
    return `<div class="kwrap kthx"><p class="kempty__o" aria-hidden="true">₊✩‧₊˚౨ৎ˚₊✩‧₊</p>${head("Дякуємо, замовлення прийнято", null, `Номер ${no(o)}. ${o.paid ? "Оплату отримали" : self(o) ? "Оплатиш у магазині" : "Оплатиш, коли отримаєш"}. Деталі надішлемо на ${esc((o.who || st.form).mail || "твою пошту")}`)}${orderBody(o, 1)}<div class="krow">${btn("Стежити за замовленням", "#order-" + o.n)}${act("Зберегти підтвердження", "print", "kb--w")}${st.user ? "" : btn("Створити акаунт", "#login", "kb--w")}</div></div>${rail("Може сподобатися", D.goods.filter((p) => p.choice && !p.jewel).slice(0, 8))}`; };
  const track = () => `<div class="kwrap knar">${head("Де моє замовлення", null, "Номер є в листі-підтвердженні, він починається з KM")}<form class="kform" data-form="track" novalidate>${field("n", "Номер замовлення", { v: "", ph: "Наприклад, KM-1001" })}${field("tel", "Телефон із замовлення", { type: "tel", ac: "tel", im: "tel", ph: "+380" })}<p class="knote" role="alert" id="trE"></p><button class="kbar"><span>Знайти</span></button></form>${st.orders.length ? `<section class="ksec"><div class="ksec__h"><h2>Замовлення з цього пристрою</h2></div>${list(st.orders.slice(0, 5).map((o) => [o.n, "#order-" + o.n, (o.ret ? retName(o.ret) : ST(o)[0]).toLowerCase()]))}</section>` : ""}<div class="krow">${act("Підтримка", "support", "kb--w")}</div></div>`;

  // ---------- Returns ----------
  const returnPage = (o) => { if (o.ret) { location.replace("#order-" + o.n); return ""; }
    if (o.status !== "done") return empty("Ще зарано для повернення", "Оформити його можна, щойно отримаєш замовлення. Якщо посилка пошкоджена, не забирай її та напиши нам", btn("До замовлення", "#order-" + o.n), act("Підтримка", "support", "kb--w"));
    const old = Date.now() - (o.doneAt || Date.now()) > 14 * 864e5;
    return `<div class="kwrap knar">${head("Повернення та обмін", null, `Замовлення ${no(o)}`)}<form class="kform" data-form="return" data-n="${o.n}" novalidate><fieldset class="kfs kfs--0"><legend>Що повертаєш?</legend><div class="krs">${o.items.map((x, i) => { const p = byId.get(x.id); return `<label class="kck kck--row"><input type="checkbox" name="it" value="${i}"${o.items.length === 1 ? " checked" : ""}><i>${I.ok}</i><span>${esc(p.brand)}, ${esc(p.name)}</span><em>${x.q > 1 ? x.q + " × " : ""}${uah(x.u)}</em></label>`; }).join("")}</div><p class="kerr" role="alert" id="rI"></p></fieldset>
      <fieldset class="kfs"><legend>Що сталося?</legend><div class="krs">${WHY.map(([v, t, d], i) => (v === "mind" && old ? `<p class="kr kr--no"><span></span><span>${t}<em>14 днів від отримання вже минуло</em></span></p>` : radio("why", v, !i, t, d))).join("")}</div><p class="knote" id="rW" hidden>Косметику, парфумерію та срібло належної якості за законом не повертають (постанова КМУ №172), тож таку заявку розглянемо окремо</p></fieldset>
      <fieldset class="kfs"><legend>Як це виправити?</legend><div class="krs">${WANT.map(([v, t], i) => radio("want", v, !i, t, v === "swap" ? "Надішлемо, щойно отримаємо твій" : online(o) ? "На картку, з якої була оплата" : "Реквізити попросимо після розгляду")).join("")}</div></fieldset>
      <label class="kf"><span>Розкажи докладніше</span><textarea name="text" rows="4"></textarea><em role="alert"></em></label><div><label class="kfile"><input type="file" name="ph" accept="image/*" multiple><span>Додати фото</span>${I.plus}</label><div class="kphs" id="rP"></div><p class="knote">До 4 фото: упаковка, етикетка, пошкодження</p></div><button class="kbar"><span>Надіслати заявку</span></button></form>${helpRow}</div>`; };
  const sendReturn = (f, v) => { const o = getOrder(f.dataset.n), it = $$('[name="it"]:checked', f).map((x) => +x.value), em = $("textarea", f).parentNode.querySelector("em"); $("#rI").textContent = it.length ? "" : "Познач хоча б один товар"; em.textContent = v.text.trim() ? "" : "Напиши хоча б кілька слів, так вирішимо швидше";
    if (!it.length) return $('[name="it"]', f).focus(); if (!v.text.trim()) return $("textarea", f).focus();
    o.ret = { n: "RT-" + no(o).replace(/\D/g, ""), date: today(), items: it, why: v.why, want: v.want, text: v.text.trim(), photos: Math.min(4, $('[name="ph"]', f).files.length), status: "review", ttn: "" }; save(); location.replace("#order-" + o.n); setTimeout(() => snack("Заявку прийнято"), 500); };
  const retBody = (o) => { const r = o.ret, [, k, text] = RT[r.status], swap = r.want === "swap", end = swap ? "Заміну надіслано" : "Гроші повернуто";
    return `<section class="kret"><div class="know" role="status"><h2>Повернення ${r.n}: ${retName(r).toLowerCase()}</h2>${k >= 0 ? steps(["Розглядаємо", "Погоджено", "Їде до нас", end], k) : ""}<p>${r.status === "paid" ? (swap ? "Новий товар уже їде до тебе, номер ТТН у листі" : "Банк зарахує кошти на картку, час залежить від банку") : text}</p>
      ${r.status === "ok" ? `<form class="kform" data-form="ttn" data-n="${o.n}" novalidate>${field("ttn", "Номер ТТН", { v: "", im: "numeric" })}<button class="kbar"><span>Посилку відправлено</span></button></form>` : ""}${r.status === "refused" ? `<div class="krow">${act("Написати нам", "support")}</div>` : ""}</div>
      <dl class="ksum"><div><dt>Товари</dt><dd>${r.items.map((i) => esc(byId.get(o.items[i].id).name)).join("<br>")}</dd></div><div><dt>Причина</dt><dd>${WHY.find((w) => w[0] === r.why)[1]}</dd></div><div><dt>Рішення</dt><dd>${WANT.find((w) => w[0] === r.want)[1]}</dd></div><div><dt>Коментар</dt><dd>${esc(r.text)}</dd></div>${r.photos ? `<div><dt>Фото</dt><dd>${r.photos}</dd></div>` : ""}${r.ttn ? `<div><dt>ТТН</dt><dd>${esc(r.ttn)}${o.demo ? " (приклад)" : ""}</dd></div>` : ""}</dl>${r.status === "review" ? `<button type="button" class="klink" data-act="retdel:${o.n}">Скасувати заявку</button>` : ""}</section>`; };
  const cancelSheet = (n) => openSheet({ title: "Скасувати замовлення?", cls: "ks--s", html: `<p>Підкажи чому, це допоможе нам стати кращими</p>${["Хочу змінити товари", "Помилка в адресі або контактах", "Довго чекати", "Інше"].map((t, i) => radio("cwhy", t, !i, t)).join("")}`, foot: `<button type="button" class="kbar kbar--w" data-act="close">Залишити</button><button type="button" class="kbar" data-act="cancelok:${n}"><span>Скасувати замовлення</span></button>` });
  // what the buttons of an order do
  const OD = {
    payok: (n) => { wait("Перевіряємо оплату"); setTimeout(() => { const o = getOrder(n); if (o.status !== "unpaid") return location.replace("#order-" + n); o.paid = true; setStatus(o, "new"); location.replace("#thanks-" + n); }, 1200); },
    payno: (n) => { wait("Перевіряємо оплату"); setTimeout(() => location.replace("#declined-" + n), 1200); },
    paytime: (n) => { shut(getOrder(n), "expired"); location.replace("#order-" + n); }, payback: (n) => { location.hash = "order-" + n; },
    paycod: (n) => { const o = getOrder(n); o.pay = self(o) ? "У магазині" : PAY[2][1]; setStatus(o, "new"); location.replace("#thanks-" + n); },
    cancel: cancelSheet, cancelok: (n) => { const o = getOrder(n), w = $('[name="cwhy"]:checked'); o.why = w ? w.value : ""; closeSheet(true); shut(o, "cancelled"); to("order-" + n); snack("Замовлення скасовано"); },
    retdel: (n) => { delete getOrder(n).ret; save(); render(route); snack("Заявку скасовано"); }, print: () => window.print(),
    own: (k) => { const o = st.orders[0], [a, r] = k.split("_"); if (a === "done" && r) { if (o.status !== "done") setStatus(o, "done"); o.ret ||= { n: "RT-" + o.n.replace(/\D/g, ""), date: today(), items: [0], why: "broken", want: "money", text: "Приїхало пошкодженим", photos: 0, ttn: "" }; o.ret.status = r; save(); } else { delete o.ret; if (/cancelled|expired/.test(a)) shut(o, a); else setStatus(o, a); } to("order-" + o.n); },
    demobag: () => { if (!bag.length) { put("keune-smooth-operator"); put("sense-education-hand-cream"); } out.add(bag[0].id); save(); location.hash = "bag"; },
  };
  // a map of every screen, open by address only
  const states = () => { demos.clear(); const row = (a) => list(a.map(([t, h]) => [t, "#" + h])), d = (k) => "order-demo-" + k, sec = (t, a) => `<section class="ksec kst__s"><div class="ksec__h"><h2>${t}</h2></div>${row(a)}</section>`, o = st.orders[0];
    return `<div class="kwrap knar">${head("Усі екрани замовлення", null, "Приклади для перегляду, справжніх замовлень тут немає")}
      ${o ? `<section><div class="ksec__h"><h2>Твоє замовлення ${o.n}: перемкни стан</h2></div><div class="kown">${[["new", "Прийнято"], ["pack", "Збираємо"], ["sent", "У дорозі"], ["ready", "Чекає на тебе"], ["done", "Отримано"], ["back", "Не забрали"], ["cancelled", "Скасовано"], ["done_ok", "Повернення погоджено"], ["done_refused", "Повернення відхилено"], ["done_paid", "Гроші повернуто"]].map(([k, t]) => `<button type="button" data-act="own:${k}">${t}</button>`).join("")}</div></section>` : ""}
      ${sec("Оплата", [["Сторінка оплати", "pay-demo-unpaid"], ["Оплата не пройшла", "declined-demo-unpaid"], ["Замовлення чекає на оплату", d("unpaid")], ["Час на оплату вийшов", d("expired")], ["Немає зв’язку", "offline"], ["Дякуємо, замовлення прийнято", "thanks-demo-new"]])}
      ${sec("Замовлення", [["Прийнято", d("new")], ["Збираємо", d("pack")], ["У дорозі", d("sent")], ["Чекає у відділенні", d("ready")], ["Можна забрати в магазині", d("pickup")], ["Отримано", d("done")], ["Не забрали вчасно", d("back")], ["Скасовано", d("cancelled")], ["Пошук замовлення", "track"]])}
      ${sec("Повернення", [["Заявка", "return-demo-done"], ["Ще зарано", "return-demo-sent"], ["Розглядаємо", d("done_review")], ["Погоджено", d("done_ok")], ["Їде до нас", d("done_way")], ["Гроші повернуто", d("done_paid")], ["Заміну надіслано", d("done_swap")], ["Відмовлено", d("done_refused")]])}
      <section class="ksec"><div class="ksec__h"><h2>Кошик</h2></div><div class="krow">${act("Товар щойно закінчився", "demobag")}</div></section></div>`; };
  // countdowns: time left to pay, and when the login code may be sent again
  const clocks = () => { clearInterval(clock); const t = $$(".ktime", app), re = $("#reS", app); if (!t.length && !re) return; const from = Date.now();
    const f = () => { t.forEach((x) => { const l = Math.max(0, Math.ceil((x.dataset.until - Date.now()) / 1000)); x.textContent = `${String(Math.floor(l / 60)).padStart(2, "0")}:${String(l % 60).padStart(2, "0")}`; if (!l) { const n = route.replace(/^(pay|declined|order)-/, ""); clearInterval(clock); const o = getOrder(n); if (o && o.status === "unpaid") shut(o, "expired"); to("order-" + n); } });
      if (re) { const l = 30 - Math.floor((Date.now() - from) / 1000); re.disabled = l > 0; re.textContent = l > 0 ? `Надіслати код ще раз через ${l} с` : "Надіслати код ще раз"; } };
    clock = setInterval(f, 1000); f(); };
  document.addEventListener("change", (e) => { const i = e.target; if (!i.closest || !i.closest('[data-form="return"]')) return;
    if (i.name === "why") $("#rW").hidden = i.value !== "mind"; else if (i.name === "it") $("#rI").textContent = "";
    else if (i.name === "ph") { $$("#rP img").forEach((m) => URL.revokeObjectURL(m.src)); $("#rP").innerHTML = ""; [...i.files].slice(0, 4).forEach((x) => { const m = new Image(); m.src = URL.createObjectURL(x); m.alt = ""; $("#rP").append(m); }); } });

  // ---------- Account ----------
  let sentTo = "";
  const login = () => `<div class="kwrap knar">${head(sentTo ? "Введи код" : "Вхід і реєстрація", null, sentTo ? `Надіслали 4 цифри на ${esc(sentTo)}` : "Без паролів: надішлемо код на пошту, а акаунт створиться сам")}${sentTo ? `<form class="kform" data-form="code"><div class="kcode"><input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="4" aria-label="Код із листа" required></div><p class="knote" role="alert" id="codeE">Це демоверсія: підійдуть будь-які 4 цифри</p><button class="kbar"><span>Увійти</span></button></form><button type="button" class="klink" data-act="relogin">Змінити пошту</button><br><button type="button" class="klink" data-act="resend" id="reS" disabled>Надіслати код ще раз</button>` : `<form class="kform" data-form="login" novalidate>${field("mail", "Email", { type: "email", ac: "email", im: "email" })}<button class="kbar"><span>Отримати код</span></button></form><ul class="kfacts"><li>${I.coin}<span>Кешбек від 3 до 10% з кожної покупки</span></li><li>${I.time}<span>Адреса й контакти підставляються самі</span></li><li>${I.gift}<span>Знижка (10%) до дня народження</span></li></ul>`}</div>`;
  const need = (f) => () => (st.user ? f() : login());
  const account = need(() => { const l = level(), nx = LEVELS[LEVELS.indexOf(l) + 1];
    return `<div class="kwrap knar">${head("Привіт" + (st.form.name ? ", " + esc(st.form.name.split(" ")[0]) : ""))}<a class="klvl" href="#bonuses"><span>${I.coin}${coinsN(st.bal)}</span><b>${l[0]}, кешбек ${l[2]}%</b>${nx ? `<i><u style="transform:scaleX(${st.spent / nx[1]})"></u></i><em>Ще ${uah(nx[1] - st.spent)} до ${nx[0]}</em>` : ""}${waiting() ? `<em>Ще ${coinsN(waiting())} нарахуємо, щойно отримаєш замовлення</em>` : ""}</a>
      ${list([["Мої замовлення", "#orders", st.orders.length ? br(st.orders.length) : ""], ["Обране", "#fav", favs.size ? br(favs.size) : ""], ["Мої дані", "#profile"], ["Адреса доставки", "#addresses", esc(st.form.city || "")], ["Beauty coins", "#bonuses", br(st.bal)], ["Запросити друга", "#referral", "+200"], ["Повернення та обмін", "#returns"], ["Доставка та оплата", "#shipping"], ["Підтримка", "#contacts"]])}<button type="button" class="klink" data-act="logout">Вийти</button></div>`; });
  const orders = () => (late(), st.orders.length ? `<div class="kwrap knar">${head("Мої замовлення", st.orders.length)}<ul class="kords">${st.orders.map((o) => `<li><a href="#order-${o.n}"><p><b>${o.n}</b><span>${o.date}, ${(o.ret ? "повернення: " + retName(o.ret) : ST(o)[0]).toLowerCase()}</span></p><div>${o.items.slice(0, 4).map((x) => pic(byId.get(x.id))).join("")}</div><em>${uah(o.total)}</em></a></li>`).join("")}</ul></div>` : empty("Замовлень ще немає", "Перше з’явиться тут, щойно ти його оформиш", btn("До каталогу", "#catalog")));
  const profile = need(() => `<div class="kwrap knar">${head("Мої дані")}<form class="kform" data-form="profile" novalidate>${field("name", "Ім’я та прізвище", { ac: "name" })}${field("tel", "Телефон", { type: "tel", ac: "tel", im: "tel", ph: "+380" })}${field("mail", "Email", { type: "email", ac: "email", im: "email" })}${field("bday", "День народження", { type: "date", opt: 1 })}<p class="knote">До дня народження подаруємо знижку (10%)</p><button class="kbar"><span>Зберегти</span></button></form><button type="button" class="klink" data-act="forget">Видалити акаунт і всі дані</button></div>`);
  const addresses = need(() => `<div class="kwrap knar">${head("Адреса доставки")}<form class="kform" data-form="address" novalidate>${field("city", "Місто", { ac: "address-level2" })}${field("branch", "Відділення Нової Пошти", { im: "numeric", opt: 1 })}<button class="kbar"><span>Зберегти</span></button></form></div>`);
  const bonuses = () => `<div class="kwrap">${crumbs(["Beauty coins"])}</div><div class="kloy" id="loyHere"></div><div class="kwrap">${st.user ? `<p class="kbal">На рахунку ${coinsN(st.bal)}</p>` : `<div class="krow">${btn("Створити акаунт", "#login")}</div>`}
      <section class="ksec"><div class="ksec__h"><h2>Рівні</h2></div><ul class="klv">${LEVELS.map((l) => `<li class="${st.user && level() === l ? "is-on" : ""}"><b>${l[2]}%</b><span>${l[0]}</span><em>${l[1] ? "від " + uah(l[1]) : "з першої покупки"}</em></li>`).join("")}</ul></section>
      <section class="ksec"><div class="ksec__h"><h2>Як отримати більше</h2></div><ul class="kpts">${[["Підписка на розсилку", 50], ["Відгук", 50], ["Відгук із фото", 100], ["Згадка в соцмережах, до двох на місяць", 100], ["Друг зробив перше замовлення", 200]].map(([t, n]) => `<li><span>${t}</span><b>+${n}</b></li>`).join("")}</ul></section>
      <section class="ksec"><div class="ksec__h"><h2>На що витратити</h2></div><ul class="kpts">${[["До половини будь-якого замовлення", "1 = 1 ₴"], ["Рік безкоштовної доставки", 900], ["Запрошення на закриті події", 500]].map(([t, n]) => `<li><span>${t}</span><b>${n}</b></li>`).join("")}</ul></section>
      ${acc([["Скільки діють coins?", "12 місяців від дня нарахування"], ["Коли їх нараховують?", "Одразу після отримання замовлення, до того вони чекають у кабінеті, а за відгук після перевірки"]])}</div>`;
  const referral = () => { const code = myCode(); return `<div class="kwrap knar">${head("Запроси друга", null, "Друг отримає знижку 200 ₴ на перше замовлення, а ти 200 coins. Запросити можна до п’яти друзів")}<button type="button" class="kcopy" data-act="copy:${esc(code)}"><b>${esc(code)}</b><span>Скопіювати</span></button><ol class="ksteps">${["Надішли код другові", "Друг вводить його під час першої покупки", "Йому знижка 200 ₴, тобі 200 coins"].map((x, i) => `<li><b>(${i + 1})</b><span>${x}</span></li>`).join("")}</ol></div>`; };

  // ---------- Brands ----------
  const brands = () => { const cnt = (b) => D.goods.filter((p) => p.brand === b.name).length, by = {}; D.brands.forEach((b) => (by[b.name[0].toUpperCase()] ||= []).push(b));
    return `<div class="kwrap">${crumbs(["Бренди"])}${head("Бренди", D.brands.length)}<label class="ksearch"><svg class="kic" viewBox="0 0 16 16" fill="none"><circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor"/><path d="m9.75 9.75 4.25 4.25" stroke="currentColor"/></svg><input type="search" id="brQ" placeholder="Знайти бренд" aria-label="Знайти бренд"></label></div><div class="kaz">${Object.entries(by).sort().map(([l, a]) => `<section><h2>(${l})</h2><ul>${a.map((b) => `<li data-n="${esc(b.name.toLowerCase())}"><a href="#brand-${b.slug}"><span class="kaz__m"><img src="${b.bg}" alt="" loading="lazy"></span><span>${esc(b.name)}</span><em>${cnt(b) ? goodsN(cnt(b)) : "скоро"}</em></a></li>`).join("")}</ul></section>`).join("")}</div><p class="kwrap" id="brE" hidden>Такого бренду в нас поки немає</p>`; };
  const brand = (b, r) => { const g = D.goods.filter((p) => p.brand === b.name), hero = `<div class="kbh"><img src="${b.bg}" alt=""><div><h1>${esc(b.name)}</h1><p>${b.about}</p></div></div>`;
    if (!g.length) return hero + empty("Товари вже в дорозі", `Щойно ${b.name} з’явиться на полицях, ми розкажемо в розсилці`, btn("Усі бренди", "#brands")); return listing(r, b.name, g, { crumbs: crumbs(["Бренди", "#brands"], [b.name]), hero }); };

  // ---------- Reviews ----------
  const reviews = (p) => { const r = revOf(p); return `<div class="kwrap knar">${head("Відгуки", r.length, esc(p.brand + ", " + p.name))}${r.length ? `<ul class="krevs">${r.map(phone.matches ? mRev : revHtml).join("")}</ul>` : "<p>Поки що тут тихо</p>"}<div class="krow">${btn("Написати відгук", "#review-" + p.id)}${btn("До товару", "#product-" + p.id, "kb--w")}</div></div>`; };
  const review = (p) => `<div class="kwrap knar">${head("Новий відгук", null, esc(p.brand + ", " + p.name))}<form class="kform" data-form="review" data-id="${p.id}" novalidate><fieldset class="kstars"><legend class="sr-only">Оцінка</legend>${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="stars" value="${n}"${n === 5 ? " checked" : ""}><span aria-hidden="true">★</span><b class="sr-only">${n}</b></label>`).join("")}</fieldset>${field("name", "Ім’я", { ac: "given-name" })}<label class="kf"><span>Що сподобалось, а що ні</span><textarea name="text" rows="5" required></textarea><em role="alert"></em></label><p class="knote">${I.coin}<span>За відгук нарахуємо 50 coins, з фото 100</span></p><button class="kbar"><span>Надіслати</span></button></form></div>`;

  // ---------- Quiz ----------
  const Q = [["Що доглядаємо?", [["volossia", "Волосся"], ["tilo", "Тіло"], ["ruky", "Руки"]]],
    [(a) => (a[0] === "volossia" ? "Яке в тебе волосся?" : "Яка в тебе шкіра?"), (a) => (a[0] === "volossia" ? TYPES : [["suha", "Суха"], ["norm", "Нормальна"], ["chutl", "Чутлива"]])],
    ["Який результат потрібен?", (a) => (a[0] === "volossia" ? [["tmianist", "Блиск"], ["obiem", "Об’єм"], ["pukhnastist", "Гладкість"], ["poshkodzhennia", "Відновлення"], ["kucheri", "Чіткі локони"]] : [["zvol", "Зволоження"], ["aromat", "Аромат, який чути"], ["relax", "Розслаблення"]])]];
  const quizPick = (a) => { let g; if (a[0] === "volossia") g = D.goods.filter((p) => p.cat === "volossia" && !p.set).map((p) => [p, (p.problems?.includes(a[2]) ? 3 : 0) + (p.types?.includes(a[1]) ? 2 : 0) + (p.choice ? .5 : 0)]);
    else g = D.goods.filter((p) => p.cat === "tilo").map((p) => [p, (a[0] === "ruky" ? p.sub === "ruky" : p.sub !== "ruky") * 4 + (a[2] === "aromat" && p.scent ? 2 : 0) + (a[2] === "relax" && /cooling|jelly/.test(p.id) ? 2 : 0) + (a[2] === "zvol" && p.sub === "kremy" ? 2 : 0) + (a[1] === "suha" && p.problems ? 1 : 0)]);
    const out = [], subs = new Set(); g.sort((x, y) => y[1] - x[1]).forEach(([p]) => { if (out.length < 3 && !subs.has(p.sub)) { out.push(p); subs.add(p.sub); } }); g.forEach(([p]) => { if (out.length < 3 && !out.includes(p)) out.push(p); }); return out; };
  const quiz = () => { const k = st.quiz.length; if (k > 2) return quizRes(); const [q, o] = Q[k], f = (x) => (typeof x === "function" ? x(st.quiz) : x);
    return `<div class="kqz"><video src="assets/quiz.mp4" poster="assets/quiz-poster2.webp" muted loop playsinline autoplay aria-hidden="true"></video><div class="kqz__in"><div class="kqz__top">${k ? `<button type="button" class="kx" data-act="quizback" aria-label="Попереднє запитання">${I.back}</button>` : "<span></span>"}<p class="kph"><span aria-hidden="true">${br(k + 1)}</span><span class="sr-only">Запитання ${k + 1} з 3</span></p><a class="kx" href="#" aria-label="Закрити тест">${I.close}</a></div><h1>${f(q)}</h1><div class="kqz__o">${f(o).map(([v, t]) => `<button type="button" data-q="${v}"><span>${t}</span></button>`).join("")}</div></div></div>`; };
  const quizRes = () => { const g = quizPick(st.quiz), sum = g.reduce((n, p) => n + p.price, 0); return `<div class="kwarm"><div class="kwrap">${head("Твій догляд готовий", null, "Підібрали за твоїми відповідями. Промокод дає знижку (10%) на все замовлення")}<button type="button" class="kcopy" data-act="promoq"><b>QUIZ-10</b><span>${st.promo === "QUIZ-10" ? "Застосовано" : "Застосувати"}</span></button></div>${grid(g, "kgrid--3")}<div class="kwrap"><div class="krow">${act(`Додати все, ${uah(sum)}`, "quizall")}${act("Пройти ще раз", "quizagain", "kb--w")}</div></div></div>`; };

  // ---------- Journal ----------
  const jc = (a, big) => `<a class="kj${big ? " kj--b" : ""}" href="#article-${a.id}"><span class="kj__m"><img src="${a.img}" alt="" loading="lazy">${a.video ? `<video data-src="${a.video}" muted loop playsinline preload="none" aria-hidden="true"></video>` : ""}</span><em>${a.tag}</em><span>${a.title}</span></a>`;
  let jt = ""; const articles = () => { const tags = [...new Set(D.journal.map((a) => a.tag))], g = D.journal.filter((a) => !jt || a.tag === jt); return `<div class="kwrap">${crumbs(["Журнал"])}${head("Журнал", g.length)}</div><div class="kchips"><button type="button" data-tag=""${jt ? "" : ' class="is-on"'}>Усе</button>${tags.map((t) => `<button type="button" data-tag="${t}"${jt === t ? ' class="is-on"' : ""}>${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div><div class="kjs">${g.map((a, i) => jc(a, !i)).join("")}</div>`; };
  const article = (a) => { const nx = D.journal[a.id % D.journal.length]; return `<article class="kart"><div class="kart__m">${a.video ? `<video src="${a.video}" poster="${a.img}" muted loop playsinline autoplay aria-hidden="true"></video>` : `<img src="${a.img}" alt="">`}</div><div class="kart__t">${crumbs(["Журнал", "#articles"], [a.title])}<p>${a.tag}</p><h1>${a.title}</h1>${a.p.map((x) => `<p class="kart__p">${x}</p>`).join("")}</div></article>${rail("Засоби зі статті", a.goods.map((id) => byId.get(id)), "#catalog", "Каталог")}<section class="ksec kwrap"><div class="ksec__h"><h2>Читай далі</h2><a href="#articles">Архів</a></div><div class="kjs">${jc(nx)}${jc(D.journal[(a.id + 1) % D.journal.length])}</div></section>`; };

  // ---------- Info ----------
  const info = (t, body, sub) => `<div class="kwrap knar kinfo">${crumbs([t])}${head(t, null, sub)}${body}</div>`;
  const legal = (t, k) => () => info(t, `<div class="klegal">${window.KLEGAL[k].map((x) => (x.length < 75 && !/[,:]$|^\d+\)|не призначений|здійснюється/.test(x) && (/^\d+\.\s/.test(x) || !/^[а-яії]/.test(x)) && !/^\d+\.\d/.test(x) ? `<h2>${esc(x)}</h2>` : `<p>${esc(x)}</p>`)).join("")}</div>`);
  const contactList = () => list([[S.phone, "tel:" + S.tel, "подзвонити"], [S.mail, "mailto:" + S.mail, "написати"], ["Instagram", S.instagram, "kimera__beauty"], ["Побудувати маршрут", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(S.mapQuery), "мапа"]]);
  const PAGES = {
    "about-us": () => `<div class="kab"><img src="assets/about-kimera.webp" alt="Модель із довгим білявим волоссям на тлі стрічок Kimera"><div>${crumbs(["Про нас"])}<h1>Кімера, простір краси для мешканців міста</h1><p>Назва натхненна Химерою, істотою з давньогрецької міфології, що не підпадає під жодну зрозумілу категорію та образ. Химера це символ постійної трансформації, пошуку себе та гармонії внутрішнього стану і зовнішніх проявів.</p><p>Химерність дорівнює красі. Вона може виглядати тендітно чи яскраво, бути простою або абсолютно знищувати існуючі візуальні шаблони. Це краса, що бере початок у твоєму світовідчутті і перетворюється на зовнішні зміни у Кімері.</p><p>Магазин виріс із салону: тут лише те, чим наші майстри працюють щодня і що готові рекомендувати особисто.</p><div class="krow">${btn("Вибір Кімера", "#choice")}${btn("Контакти", "#contacts", "kb--w")}</div></div></div>`,
    contacts: () => info("Контакти", `<p class="kbig">${S.address}<br>${S.hours}</p>${contactList()}<section class="ksec"><div class="ksec__h"><h2>Продавець</h2></div><dl class="ksum"><div><dt>Назва</dt><dd>${S.seller.name}</dd></div>${S.seller.code ? `<div><dt>РНОКПП</dt><dd>${S.seller.code}</dd></div>` : ""}<div><dt>Адреса</dt><dd>${S.seller.address || S.address}</dd></div><div><dt>Претензії</dt><dd>${S.mail}</dd></div></dl></section><img class="kinfo__m" src="assets/journal/journal-5.webp" alt="" loading="lazy">`),
    shipping: () => info("Доставка та оплата", `<ul class="kpts">${SHIP.map((x) => `<li><span>${x[1]}<em>${x[2]}</em></span><b>${x[3] ? uah(x[3]) : "Безкоштовно"}</b></li>`).join("")}</ul><ul class="kfacts"><li>${I.truck}<span>Від 3 000 ₴ доставка безкоштовна, крім кур’єра</span></li><li>${I.time}<span>Замовлення до 15:00 відправляємо того ж дня</span></li><li>${I.check}<span>Ціни на сайті в гривнях, вартість доставки видно в кошику ще до оформлення</span></li></ul><section class="ksec"><div class="ksec__h"><h2>Оплата</h2></div><ul class="kpts">${PAY.map((x) => `<li><span>${x[1]}<em>${x[2]}</em></span></li>`).join("")}</ul></section><div class="krow"><a class="kb" href="#returns"><span>Повернення та обмін</span>${I.next}</a></div>`),
    returns: () => info("Повернення та обмін", acc([["Косметика й парфумерія", "Засоби належної якості за законом не підлягають поверненню та обміну (постанова КМУ №172). Якщо упаковка пошкоджена або засіб із дефектом, повернемо гроші чи замінимо"], ["Прикраси зі срібла", "Вироби з дорогоцінних металів належної якості теж не повертають, тому перед покупкою перевір розмір за таблицею. Дефект виправимо, замінимо або повернемо гроші"], ["Інші товари", "14 днів від отримання, якщо товар не користувалися й збережено упаковку та чек"], ["Набори", "Повертаємо лише повністю, не окремими засобами"], ["Як оформити", "Відкрий своє замовлення, натисни «Повернути або обміняти», познач товари й опиши, що сталося. Відповімо протягом робочого дня, а стан заявки видно в замовленні"]], 0) + `<div class="krow">${btn("Оформити повернення", "#track")}</div>` + contactList()),
    faq: () => info("Поширені запитання", acc(D.faq, 0) + `<div class="krow">${act("Запитати нас", "support")}</div>`),
    jobs: () => info("Вакансії", `<p>Зараз відкритих вакансій немає, але ми завжди раді познайомитися з майстрами. Надішли кілька слів про себе й роботи</p><div class="krow"><a class="kb" href="mailto:${S.mail}"><span>Написати нам</span>${I.next}</a></div>`),
    offer: legal("Договір оферти", "offer"), policy: legal("Політика конфіденційності", "policy"),
    gifts: () => `<div class="kwarm"><div class="kwrap">${crumbs(["Подарунки"])}${head("Подарунки", null, "Засоби, які приємно розпаковувати")}</div>${chips([["До 500 ₴", "#gifts-500"], ["До 1 000 ₴", "#gifts-1000"], ["Набори", "#cat-volossia-nabory"], ["Прикраси", "#cat-prykrasy"]])}${grid(D.goods.filter((p) => p.gift))}</div>${rail("Прикраси broq", D.goods.filter((p) => p.jewel && !p.soldOut), "#cat-prykrasy", "Усі прикраси")}`,
  };
  const notFound = () => empty("Такої сторінки немає", "Можливо, посилання застаріло. Почнімо з каталогу", btn("До каталогу", "#catalog"), btn("На головну", "#", "kb--w"));
  const fav = () => { const g = [...favs].map((id) => byId.get(id)).filter(Boolean); return g.length ? `<div class="kwarm">${head("Обране", g.length)}${grid(g)}</div>` : empty("Тут житиме твоє обране", "Торкнися серця на картці, і товар з’явиться тут", btn("До каталогу", "#catalog")) + rail("Бестселери", D.bestsellers, "#best"); };

  // ================= Phone catalogue =================
  // Black appears only where something was chosen: a filter that is on, a product that is in the cart, the open tab.
  // Two sizes of type: 20px for headings, 14px for the rest. What you tap is at least 44px tall. A number always stands in ( brackets ).
  const STARP = '<path d="M45 8C46.6 36 54 43.4 82 45 54 46.6 46.6 54 45 82 43.4 54 36 46.6 8 45 36 43.4 43.4 36 45 8Z" fill="currentColor"/>'; // the sparkle of the lip gloss on the home page
  const star = (st = "") => `<svg class="kstar" viewBox="8 8 74 74" aria-hidden="true"${st ? ` style="${st}"` : ""}>${STARP}</svg>`;
  const br = (n) => `(\u00a0${n}\u00a0)`;
  const nOf = (f) => D.goods.filter(f).length;
  const inCat = (slug) => D.goods.filter((p) => p.cat === slug);
  const liveCats = D.cats.filter((c) => inCat(c.slug).length);
  const SUB = { syrovatky: "Сироватки", kremy: "Креми" }; // short names for narrow tiles
  const smallPic = (p) => esc(p.cat === "prykrasy" ? p.img.replace("assets/broq/", "assets/broq/sm/") : p.img);

  // ---------- Glints: the same sparkles, size and rhythm as over the lip gloss; they play only while the picture is on screen ----------
  const SCORE = (spots) => spots.map(([x, y], i) => ({ glints: [[x, y, 20.38, (i * 25) % 45]], pause: [.7, 1.6, .5, 2.1][i % 4] }));
  const sparkle = (box) => { // one short burst over the photo of a product that went into the cart
    if (calm.matches || !box) return;
    [[24, 30, 18], [70, 22, 26], [80, 56, 14], [34, 66, 22], [58, 44, 12]].forEach(([x, y, s], i) => {
      const e = document.createElement("i"); e.className = "kspk"; e.style.cssText = `left:${x}%;top:${y}%;width:${s}px`; e.innerHTML = star(); box.append(e);
      e.animate([{ transform: "scale(0) rotate(0)" }, { transform: "scale(1) rotate(45deg)", offset: .45 }, { transform: "scale(0) rotate(90deg)" }], { duration: 620, delay: i * 70, easing: "cubic-bezier(.45,0,.55,1)", fill: "both" }).finished.finally(() => e.remove()); }); };

  // ---------- Card: a quiet price row; a plus puts the product in the cart, then the row turns black and counts ----------
  const inBag = (id) => bag.filter((x) => x.id === id), qty = (id) => inBag(id).reduce((n, x) => n + x.q, 0);
  const priceRange = (p) => { const a = (p.variants || [p]).map((v) => v.price), lo = Math.min(...a), hi = Math.max(...a); return lo === hi ? uah(lo) : `${uah(lo).replace(/\s?₴/, "")} — ${uah(hi)}`; };
  const volume = (p) => (p.sizes ? `${p.sizes.length} ${plural(p.sizes.length, "розмір", "розміри", "розмірів")}` : p.variants ? `${p.variants.length} ${p.jewel ? "варіанти" : "об’єми"}` : p.vol || "");
  const mFoot = (p) => p.soldOut ? `<div class="kc__f"><span class="kc__p">Немає в наявності</span></div>`
      : `<div class="kc__f" data-cq="${p.id}"><span class="kc__p"><span class="kc__r" data-r="${priceRange(p).replace(/ /g, "\u00a0")}">${priceRange(p).replace(/ /g, "\u00a0")}</span>${p.old && !p.variants ? ` <s>${uah(p.old).replace(/\s?₴/, "")}</s>` : ""}</span>
          <button type="button" class="kc__b kc__m" data-act="qm" data-id="${p.id}" aria-label="Прибрати один">${I.minus}</button><b class="kc__n" aria-live="polite"></b>
          <button type="button" class="kc__b kc__a" data-act="qa" data-id="${p.id}" aria-label="${p.sizes || p.variants ? "Обрати" : "До кошика"}: ${esc(p.name)}"><i>${I.plus}</i></button></div>`;
  const mCard = (p) => { const foot = mFoot(p);
    return K.card(p, p.n).replace(/<\/button>\s*<\/div>\s*<div class="pcard__body">[\s\S]*$/, `</button>${volume(p) ? `<span class="kc__v">${volume(p)}</span>` : ""}${p.img2 ? '<span class="kc__d" aria-hidden="true"><i></i><i></i></span>' : ""}</div>
      <div class="pcard__body"><div><p class="t-body-sm pcard__brand">${esc(p.brand)}</p><p class="t-body-sm pcard__name">${esc(p.name)}</p></div>${foot}</div></article>`); };
  // what is in the cart: the row is black and counts; a price range gives way to the price of the chosen volume
  function syncCards() { document.querySelectorAll("#app [data-cq], #bestsellers [data-cq]").forEach((f) => { const c = f.closest(".kgrid > .pcard"); if (c) { const a = c.getBoundingClientRect(), b = c.parentNode.getBoundingClientRect(); f.classList.toggle("is-l", a.left - b.left < 2); f.classList.toggle("is-r", b.right - a.right < 2); } /* cards at the screen edge */
    const n = qty(f.dataset.cq), t = f.querySelector(".kc__n"), a = f.querySelector(".kc__a"), turn = f.classList.contains("is-in") !== !!n, x0 = turn && f.__on ? a.getBoundingClientRect().left : 0;
    if (n) t.textContent = n; f.classList.toggle("is-in", !!n); f.querySelector(".kc__m").tabIndex = n ? 0 : -1; const r = f.querySelector(".kc__r"); if (r) r.textContent = n ? uah(unit(inBag(f.dataset.cq).pop())) : r.dataset.r;
    if (turn && f.__on && !calm.matches) { const d = x0 - a.getBoundingClientRect().left; if (d) a.animate([{ transform: `translateX(${d}px)` }, { transform: "none" }], { duration: 420, easing: EASE }); } f.__on = 1; }); } // the plus rides to the edge together with the black
  const roll = (el, up) => { if (el && !calm.matches) el.animate([{ transform: `translateY(${up ? 60 : -60}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: OUT }); };

  // after a product went in: how much is left to free delivery, and the way to the cart
  const addedNote = (was) => { const s = sums(), left = S.freeFrom - s.after, k = (x) => Math.max(0, Math.min(1, x / S.freeFrom));
    snack(left > 0 ? `Ще ${uah(left)} до безкоштовної доставки` : "Доставка вже безкоштовна", "Кошик", () => to("bag"));
    const n = $(".ksn"); n.classList.add("ksn--ship"); n.insertAdjacentHTML("afterbegin", "<i><b></b></i>");
    $("i b", n).animate([{ transform: `scaleX(${k(was)})` }, { transform: `scaleX(${k(s.after)})` }], { duration: calm.matches ? 1 : 700, delay: 200, easing: EASE, fill: "both" }); };
  const addOne = (p, v, from) => { const was = sums().after; put(p.id, v); K.nudge("cart"); const c = from && from.closest(".pcard, .kspot");
    if (c) { if (c.matches(".pcard")) { sparkle($(".pcard__media", c)); roll($(".kc__n", c), 1); } lastPress = from; } fly(); addedNote(was); };

  // several volumes or ring sizes: chosen right here, without leaving the list
  const pickSheet = (p, from) => { const o = optsOf(p); let v = p.sizes ? "" : o[0].v; const now = () => o.find((x) => x.v === v);
    const foot = () => (v ? `<button type="button" class="kbar" data-ok><span>До кошика</span><b>${uah(now().price)}</b></button>` : '<button type="button" class="kbar kbar--w" data-ok><span>Обери розмір</span></button>');
    openSheet({ title: p.sizes ? "Обери розмір" : p.jewel ? "Обери варіант" : "Обери об’єм", cls: "ks--s ks--pick", foot: foot(), html: `<a class="kpk" href="#product-${p.id}">${pic(p)}<span><b>${esc(p.brand)}</b>${esc(p.name)}<em>Про товар</em></span></a>
      <div class="${p.sizes ? "kpk__s" : "kpk__v"}" role="radiogroup">${o.map((x) => `<button type="button" role="radio" aria-checked="${x.v === v}" data-v="${esc(x.v)}"><span>${esc(x.v)}</span>${p.sizes ? "" : `<b>${uah(x.price)}</b>`}</button>`).join("")}</div>${p.sizes ? `<button type="button" class="kpk__t" data-act="sizes">${I.ruler}<span>Таблиця розмірів</span></button>` : ""}`,
      ready: (el) => el.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"), ok = e.target.closest("[data-ok]");
        if (b) { v = b.dataset.v; $$("[data-v]", el).forEach((x) => x.setAttribute("aria-checked", x === b)); $(".ks__f", el).innerHTML = foot(); }
        else if (ok && v) { closeSheet(); setTimeout(() => addOne(p, v, from), calm.matches ? 0 : 220); }
        else if (ok && !calm.matches) $(".kpk__s", el).animate([{ transform: "none" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "none" }], { duration: 320, easing: EASE }); }) }); };
  const mDo = {
    mini: (b) => { const o = $$(".kopt [data-opt]", app).find((x) => x.dataset.opt === b.dataset.v); if (o && o.getAttribute("aria-checked") !== "true") o.click(); },
    qa: (b) => { const p = byId.get(b.dataset.id); optsOf(p) ? pickSheet(p, b) : addOne(p, "", b); },
    qm: (b) => { const l = inBag(b.dataset.id).pop(); if (!l) return; const t = b.parentNode.querySelector(".kc__n"); if (--l.q < 1) bag.splice(bag.indexOf(l), 1); save(); roll(t, 0); } };

  // ---------- Banners between the products: one after every eight, only where nothing is filtered ----------
  // They look like the test on the home page: a film or a photo, white words on it, a white button in two parts.
  const BAN = {
    set: ["#product-" + D.bundle.id, "assets/bundle/bundle-b.webp", "Чотири кроки догляду Keune для кучерів, у наборі дешевше", "До набору", "Знижка ( 15% )", "assets/bundle/bundle-b.mp4"],
    sense: ["#brand-sense-education", "assets/shots/sense-education-fluffy-soap-2.webp", "Запахи, які щось нагадують", "Sense Education", () => br(nOf((p) => p.brand === D.brands.find((b) => b.slug === "sense-education").name)), "", [[14, 24], [30, 52], [86, 60]]],
    broq: ["#brand-broq", "assets/collab.webp", "", "Колаборація з broq", () => br(nOf((p) => p.jewel)), "", [[62, 20], [70, 32], [30, 44]]] };
  const gloss = () => { const p = byId.get("kimera-lip-gloss"), a = document.createElement("section"); a.className = "spot kspot"; a.setAttribute("aria-label", p.name);
    a.innerHTML = `<div class="spot__media" data-gl><img src="assets/spotlight-gloss.webp" alt="" loading="lazy"></div><div class="spot__info"><p class="t-body-sm pcard__brand spot__brand">${esc(p.brand)}</p><p class="t-body-sm spot__name">${esc(p.name)}</p><button type="button" class="kbar kspot__b" data-act="qa" data-id="${p.id}"><span>До кошика</span><b>${p.vol}\u00a0 ${uah(p.price)}</b></button></div>`; return a; };
  // The quiz banner has one source, the home page: the same film, words, clock and bar everywhere
  const QUIZ = document.querySelector(".quiz__banner").cloneNode(true), CLOCK = $(".qclock", QUIZ).outerHTML;
  const quizBan = () => { const a = document.createElement("a"); a.className = "quiz__banner kban--quiz"; a.href = "#quiz"; a.innerHTML = `<video class="quiz__media" data-src="assets/quiz.mp4" poster="assets/quiz-poster2.webp" muted loop playsinline preload="none" aria-hidden="true"></video>${$(".quiz__content", QUIZ).outerHTML.replace(/<a [^>]*qb--go[^>]*>([^<]*)<\/a>/, '<span class="qb qb--go">$1</span>')}`; $$("[style]", a).forEach((e) => e.removeAttribute("style")); return a; };
  const banner = (k) => { if (k === "gloss") return gloss(); if (k === "quiz") return quizBan(); const [h, img, t, go, note, film, g] = BAN[k], a = document.createElement("a"); a.className = "kban kban--" + k; a.href = h;
    a.innerHTML = `${film ? `<video data-src="${film}" poster="${img}" muted loop playsinline preload="none" aria-hidden="true"></video>` : `<img src="${img}" alt="" loading="lazy">`}${g ? `<span class="kban__g" data-gl='${JSON.stringify(g)}' aria-hidden="true"></span>` : ""}${t ? `<b class="kban__t">${t}</b>` : '<img class="kban__l" src="assets/collab-logo.webp" alt="broq">'}${k === "set" ? `<span class="kduo"><span class="kduo__r">${D.bundle.items.map((n, i) => `<span class="kduo__c"><i><img src="${D.bundle.thumbs[i]}" alt=""></i><span>${n}</span></span>`).join("")}</span><span class="kduo__d" aria-hidden="true">${D.bundle.items.map((_, i) => `<i${i ? "" : ' class="is-on"'}></i>`).join("")}</span></span>` : ""}<span class="kban__b"><span>${go}</span><span>${typeof note === "function" ? note() : note}</span></span>`;
    const r = $(".kduo__r", a); if (r) r.addEventListener("scroll", () => { const n = Math.round(r.scrollLeft / r.clientWidth); $$(".kduo__d i", a).forEach((d, i) => d.classList.toggle("is-on", i === n)); }, { passive: true }); // the set, one product at a time: the finger moves them
    return a; };
  const bansFor = (c) => c.route.startsWith("cat-volossia") ? ["quiz", "set"] : c.route.startsWith("cat-tilo") ? ["sense"] : c.route.startsWith("cat-prykrasy") ? ["broq"] : c.route.startsWith("brand-") ? [] : ["gloss", "quiz"];

  // the last tile leads on, so a list never ends in a dead end; with an odd number of products it fills the empty place
  const LINE = ["new", "best", "choice", "sale", "mini"];
  const nextOf = (c) => { const o = c.o, r = c.route, after = (a, i) => a[(i + 1) % a.length]; let k;
    if (o.cat && o.sub) { const i = o.nav0.findIndex((x) => x[0] === o.sub); if (o.nav0[i + 1]) { const [s, t] = o.nav0[i + 1], g = o.all.filter((p) => p.sub === s); return ["#cat-" + o.cat.slug + "-" + s, t, g.length, g[0]]; } }
    if (o.cat) { const q = after(liveCats, liveCats.indexOf(o.cat)); return ["#cat-" + q.slug, q.name, inCat(q.slug).length, null, q.img]; }
    if ((k = LINE.indexOf(r)) >= 0) { const q = after(LINE, k), g = D.goods.filter(SPECIAL[q][1]); return ["#" + q, SPECIAL[q][0], g.length, g[1] || g[0]]; }
    if (r.startsWith("problem-")) { const a = D.problems.filter((x) => D.goods.some((p) => p.problems?.includes(x[0]))), q = after(a, a.findIndex((x) => "problem-" + x[0] === r)), g = D.goods.filter((p) => p.problems?.includes(q[0])); return ["#problem-" + q[0], q[1], g.length, g[0]]; }
    if (r.startsWith("brand-")) { const a = D.brands.filter((b) => D.goods.some((p) => p.brand === b.name)), q = after(a, a.findIndex((b) => "brand-" + b.slug === r)); return ["#brand-" + q.slug, q.name, D.goods.filter((p) => p.brand === q.name).length, null, q.bg]; }
    return null; };
  const nextTile = (c, wide) => { const n = nextOf(c); if (!n) return null; const a = document.createElement("a"); a.className = "knx" + (wide ? " knx--w" : ""); a.href = n[0]; a.innerHTML = `<span class="knx__m${n[4] ? " is-cover" : ""}"><img src="${n[4] || smallPic(n[3])}" alt="" loading="lazy"></span><span class="knx__t"><i>Далі</i><b>${n[1]} (${n[2]})</b>${I.next}</span>`; return a; };

  // ---------- The list ----------
  const mListing = (route, title, goods, o) => { cur.o = o; const few = goods.length < 5, seen = st.seen.map((id) => byId.get(id)).filter((p) => p && !goods.includes(p)).slice(0, 8);
    const more = few && goods.length ? rail("Радять наші майстри", D.goods.filter((p) => p.choice && !goods.includes(p) && (!o.cat || p.cat !== "prykrasy")).slice(0, 8), "#choice", "Усі") : "";
    return `<div class="kwarm">${o.hero || ""}${head(title, goods.length, o.sub && !o.cat ? o.sub : "")}
      ${goods.length ? `<div id="kres"></div>` : empty("Уже в дорозі", `У розділі «${title}» товари з’являться зовсім скоро, а поки поглянь на те, що радять наші майстри`, btn("Вибір Кімера", "#choice"))}</div>
      ${more}${seen.length > 1 ? rail("Нещодавно переглянуте", seen) : ""}${o.after || ""}`; };

  const nodes = new Map(); // cards are kept while a list is open: filtering moves them, photos never load twice
  const nodeOf = (p) => { let n = nodes.get(p.id); if (!n) { const t = document.createElement("template"); t.innerHTML = mCard(p); n = t.content.firstElementChild; nodes.set(p.id, n); } return n; };
  // quick filters: only the ones that really narrow this list, the most useful first
  const quick = (c) => { const many = new Set(c.goods.map((p) => p.cat)).size > 1, all = c.goods.length, order = [...(many ? ["cat"] : []), "need", "is", "price"];
    const a = order.flatMap((g) => { const get = GROUPS.find((x) => x[0] === g)[2]; return OPT[g].filter(([v]) => v !== "stock" || !many && c.goods[0].jewel).map(([v, t]) => [g, v, t, c.goods.filter((p) => get(p).includes(v)).length]); }).filter((x) => x[3] > 1 && x[3] < all).slice(0, 10);
    Object.entries(c.f).forEach(([g, l]) => l.forEach((v) => { if (!a.some((x) => x[0] === g && x[1] === v)) a.unshift([g, v, lbl(g, v)]); })); return a; };
  function mPaint(box, soft) { const r = shown(cur), n = nF(cur), bare = !n && cur.sort === "pop", t = $(".khd h1 span", app); if (t) t.textContent = `(${r.length})`; mName();
    paintDock();
    const old = new Map(); if (soft && !calm.matches) nodes.forEach((e, id) => { if (e.isConnected) { const b = e.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight) old.set(id, b); } });
    const part = r.slice(0, cur.n), kids = [];
    if (r.length) { const ban = bare ? bansFor(cur) : []; part.forEach((p, i) => { kids.push(nodeOf(p)); const at = [3, 11].indexOf(i); if (at >= 0 && ban[at] && part.length > i + 2) kids.push(banner(ban[at])); });
      const end = !n && r.length <= cur.n ? nextTile(cur, part.length % 2 === 0) : null; if (end) kids.push(end);
      let g = $(".kgrid", box); if (!g) { box.innerHTML = '<div class="kgrid"></div><div class="kend"></div>'; g = $(".kgrid", box); } g.replaceChildren(...kids);
      const left = r.length - part.length; $(".kend", box).innerHTML = left > 0 ? `<p>${part.length} з ${r.length}</p><i><b style="transform:scaleX(${part.length / r.length})"></b></i><button type="button" class="kbar" data-act="more"><span>Показати ще ${br(left)}</span>${I.down}</button>` : ""; }
    else { const last = Object.entries(cur.f).filter((x) => x[1].length).pop(), v = last[1][last[1].length - 1];
      box.innerHTML = `<div class="kempty">${star("width:20px")}<h2>За такими фільтрами нічого немає</h2><p>Прибери останній або почни спочатку</p><div class="kempty__b"><button type="button" class="kbar" data-off="${last[0]}|${esc(v)}"><span>Без «${esc(lbl(last[0], v))}»</span>${I.close}</button>${n > 1 ? '<button type="button" class="kbar kbar--w" data-act="clear"><span>Скинути все</span></button>' : ""}</div></div>`; }
    syncCards();
    if (soft) { void H.scrollHeight; if (!sheet) { const y = box.getBoundingClientRect().top + scrollY - 56; if (scrollY > y + 1) jump(Math.max(0, y)); }
      if (!calm.matches && r.length) part.slice(0, 24).forEach((p) => { const e = nodeOf(p), b = e.getBoundingClientRect(), a = old.get(p.id); if (b.top > innerHeight || b.bottom < 0) return;
        if (a) { if (Math.abs(a.left - b.left) + Math.abs(a.top - b.top) > 1 && Math.abs(a.top - b.top) < innerHeight) e.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.7,0,.3,1)" }); }
        else e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: 100, easing: EASE, fill: "backwards" }); }); }
    glow(); live(); }

  // ---------- The dock: one row above the tab bar, under the thumb ----------
  // Left: all filters. Beside it: sub-sections, several can be on. They come with photos, then the photos slide down
  // behind their names (after a pause or with the first scroll) and small cards stay. Lists without sub-sections get quick filters.
  let dock = null, dockT = 0;
  const fold = (on) => { clearTimeout(dockT); if (dock) dock.classList.toggle("is-fold", on || !dock.classList.contains("has-pic")); };
  const chip = (g, v, t, on, img, n) => `<button type="button" data-qf="${g}|${esc(v)}" aria-pressed="${!!on}">${img ? `<span class="kdk__m"><img src="${img}" alt=""></span>` : ""}<span class="kdk__t">${esc(t)}<span class="kdk__x">${n == null ? "" : `<em>${br(n)}</em>`}${n != null || on ? I.close : ""}</span></span></button>`;
  const cutDock = () => { clearTimeout(dockT); if (dock) dock.remove(); dock = null; B.classList.remove("has-dock"); };
  const makeDock = () => { cutDock(); if (!cur || cur.route !== route || !$("#kres")) return; const o = cur.o, subs = o.nav0 && o.nav0.length > 1 ? o.nav0 : null; if (!subs && cur.goods.length < 5) return;
    dock = document.createElement("div"); dock.className = "kdk" + (subs ? " has-pic" : ""); dock.setAttribute("role", "group"); dock.setAttribute("aria-label", "Підрозділи й фільтри");
    dock.innerHTML = `<button type="button" class="kdk__f" data-act="filters" aria-label="Фільтр і сортування">${I.filter}<span></span></button><div class="kdk__s">${subs ? subs.map(([k, t]) => chip("sub", k, SUB[k] || t, 0, smallPic(o.all.find((p) => p.sub === k)), 0)).join("") : ""}</div>`;
    B.append(dock); B.classList.add("has-dock"); paintDock(); fold(scrollY > 40); if (subs) dockT = setTimeout(() => fold(true), 3200); };
  function paintDock() { if (!dock) return; const s = $(".kdk__s", dock), c = cur, own = c.o.nav0 && c.o.nav0.length > 1, n = nF(c) - (own ? (c.f.sub || []).length : 0), x = s.scrollLeft;
    { const b = $(".kdk__f", dock), own1 = c.sort !== "pop"; $("span", b).textContent = n ? br(n) : ""; b.classList.toggle("is-on", !!n || own1); // the icon alone, no word; black with "( 2 )" when something is on
      b.setAttribute("aria-label", "Фільтр і сортування" + (n ? `, обрано ${n}` : "") + (own1 ? `, ${ORD[c.sort][0].toLowerCase()}` : "")); }
    if (!own) { s.innerHTML = quick(c).map(([g, v, t]) => chip(g, v, t, c.f[g]?.includes(v))).join(""); s.scrollLeft = x; return; }
    const get = GROUPS.find((g) => g[0] === "sub")[2]; $$('[data-qf^="sub|"]', s).forEach((b) => { const v = b.dataset.qf.slice(4); b.setAttribute("aria-pressed", !!c.f.sub?.includes(v)); $("em", b).textContent = br(c.goods.filter((p) => pass(p, c.f, "sub") && get(p).includes(v)).length); });
    $$('[data-qf]:not([data-qf^="sub|"])', s).forEach((b) => b.remove()); s.insertAdjacentHTML("afterbegin", Object.entries(c.f).filter(([g]) => g !== "sub").flatMap(([g, l]) => l.map((v) => chip(g, v, lbl(g, v), 1))).join("")); if (n > (dock.__n || 0)) s.scrollLeft = 0; dock.__n = n; if (n) fold(true); }

  // ---------- All filters: a short list of questions, one open at a time; a closed one shows what is chosen in it ----------
  const SHORT = { poshkodzhennia: "Пошкоджене", chutlyvist: "Чутлива шкіра", blond: "Освітлене" };
  const mFilters = () => { const c = cur, order = ["cat", "need", "price", "brand", "is"], get = (g) => GROUPS.find((x) => x[0] === g)[2], num = (g, v) => c.goods.filter((p) => get(g)(p).includes(v)).length;
    // only what really narrows this list; needs go from the most common one
    const rows = (g) => { const a = (g === "brand" ? [...new Set(c.goods.map((p) => p.brand))].sort().map((x) => [x, x]) : OPT[g]).filter(([v]) => num(g, v) && num(g, v) < c.goods.length); return g === "need" ? [...a].sort((x, y) => num(g, y[0]) - num(g, x[0])) : a; };
    const groups = order.map((g) => [g, rows(g)]).filter((x) => x[1].length), all = groups.reduce((n, x) => n + x[1].length, 0) < 9; // a handful of options needs no folding
    const html = groups.map(([g, a], i) => { const t = GROUPS.find((x) => x[0] === g)[1]; return `<details class="kfo" data-fo="${g}"${all || !i ? " open" : ""}><summary><span>${t}</span><b></b>${I.down}</summary><div class="kfg" role="group" aria-label="${t}">${a.map(([v, t]) => `<label><input type="checkbox" data-g="${g}" value="${esc(v)}"${c.f[g]?.includes(v) ? " checked" : ""}><span>${esc(SHORT[v] || t)} <em></em></span></label>`).join("")}</div></details>`; }).join("");
    openSheet({ title: "Фільтр і сортування", cls: "ks--f", html: orderBox(c) + html, foot: '<button type="button" class="kbar kbar--w" data-act="clear"><span>Скинути</span></button><button type="button" class="kbar" data-act="close"><span id="fS"></span></button>', ready: (p) => { let was = -1; const ds = $$(".kfo", p), body = $(".ks__b", p);
      if (!all) { // the sheet is as tall as its tallest state, so it never jumps under the finger
        const h = ds.map((d) => { ds.forEach((x) => { x.open = x === d; }); return body.scrollHeight; }); ds.forEach((x, i) => { x.open = !i; }); body.style.height = Math.max(...h) + "px";
        p.addEventListener("click", (e) => { const s = e.target.closest("summary"); if (!s) return; e.preventDefault(); const d = s.parentNode, on = !d.open; ds.forEach((x) => { x.open = x === d && on; }); if (on) d.scrollIntoView({ block: "nearest" }); }); }
      const sync = () => { $$("[data-g]", p).forEach((i) => { const g = i.dataset.g, on = !!c.f[g]?.includes(i.value), n = c.goods.filter((x) => pass(x, c.f, g) && get(g)(x).includes(i.value)).length; i.checked = on; i.disabled = !n && !on; $("em", i.parentNode).textContent = br(n); });
        ds.forEach((d) => { $("summary b", d).textContent = (c.f[d.dataset.fo] || []).map((v) => SHORT[v] || lbl(d.dataset.fo, v)).join(", "); });
        const n = shown(c).length, s = $("#fS", p); s.textContent = n ? `Показати ${goodsN(n)}` : "Нічого не знайшли"; if (was >= 0 && was !== n) roll(s, n > was); was = n; $(".kbar--w", p).disabled = !nF(c) && c.sort === "pop"; $$("[data-o]", p).forEach((x) => x.setAttribute("aria-checked", x.dataset.o === c.sort)); };
      p.addEventListener("click", (e) => { const b = e.target.closest("[data-o]"); if (b) { c.sort = b.dataset.o; sync(); paintList(); } else if (e.target.closest('[data-act="clear"]')) c.sort = "pop"; });
      p.__sync = sync; sync(); p.addEventListener("change", (e) => { const i = e.target, g = i.dataset.g; if (!g) return; const a = (c.f[g] ||= []); i.checked ? a.push(i.value) : a.splice(a.indexOf(i.value), 1); sync(); paintList(); }); } }); };

  // ---------- Product page ----------
  // Photos (Figma 2818:2457): the next one stands small at the right edge, in the middle. The finger pulls it: it grows from there to the
  // whole frame, and the one after it slides in. A plain sideways scroll with stops drives it; after the last photo comes the first.
  const gal = (p, imgs) => { const n = imgs.length, cover = (i) => i || p.cover || p.jewel;
    if (n < 2) return `<div class="kg__t kg__one"><div class="kg__s${cover(0) ? " is-cover" : ""}"><img src="${esc(imgs[0])}" alt="${esc(p.name)}"></div></div>`;
    const lay = [...imgs, imgs[0], imgs[1 % n]].map((u, i) => { const k = i % n; return `<div class="kg__s kg__l${cover(k) ? " is-cover" : ""}" style="z-index:${i + 1}"><img src="${esc(u)}" alt="${i ? "" : esc(p.name)}"></div>`; }).join("");
    return `<div class="kg__t kg__pull" tabindex="0" aria-label="Фото товару"><div class="kg__st">${lay}<button type="button" class="kg__nx" aria-label="Наступне фото"></button></div>${Array(n + 1).fill('<i class="kg__w"></i>').join("")}</div><span class="kg__d" aria-hidden="true">${"<i></i>".repeat(n)}</span>`; };
  const pull = () => { const g = $(".kg__pull", app); if (!g || g.__on) return; g.__on = 1; const ls = $$(".kg__l", g), n = ls.length - 2, ds = $$(".kg__d i", app), S0 = 80 / 390, nx = $(".kg__nx", app); let run = 0, idle = 0;
    const draw = () => { const q = g.scrollLeft / g.clientWidth; ls.forEach((l, i) => { const t = q - (i - 1), away = t <= -1 || t >= 2; l.style.visibility = away ? "hidden" : ""; if (away) return;
      if (t < 0) { const v = Math.max(0, (t + 1 - .25) / .75); l.style.transform = `translateX(${(80 * (1 - v)).toFixed(2)}px) scale(${S0})`; l.style.visibility = v ? "" : "hidden"; }
      else { const s = S0 + (1 - S0) * t; l.style.transform = t >= 1 ? "none" : `scale(${s.toFixed(4)})`; } }); const at = Math.round(q) % n; ds.forEach((d, i) => d.classList.toggle("is-on", i === at)); };
    const rest = () => { if (!run && g.scrollLeft >= g.clientWidth * n - 1) { g.scrollLeft = 0; draw(); } }; // the copy of the first photo gives way to the first one
    g.addEventListener("scroll", () => { draw(); clearTimeout(idle); idle = setTimeout(rest, 140); }, { passive: true }); new ResizeObserver(draw).observe(g); draw();
    const go1 = () => { if (run) return; rest(); const x0 = Math.round(g.scrollLeft / g.clientWidth) * g.clientWidth, x1 = x0 + g.clientWidth, t0 = performance.now(), D1 = calm.matches && calmOS.matches ? 1 : 900; run = 1; g.style.scrollSnapType = "none";
      const step = (now) => { const k = Math.min(1, (now - t0) / D1), e = k < .5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2; g.scrollLeft = x0 + (x1 - x0) * e; if (k < 1) return requestAnimationFrame(step); run = 0; g.style.scrollSnapType = ""; rest(); }; requestAnimationFrame(step); };
    nx.addEventListener("click", go1); g.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { e.preventDefault(); go1(); } }); };
  // Three facts as three cards; the flower of the coins card lives in one element that moves from page to page
  const COIN = '<svg class="kcoin" viewBox="0 0 133 133" fill="none" stroke="#fff" stroke-width="6.6" aria-hidden="true"><path d="M132.026 66.5131C132.026 102.695 102.695 132.026 66.5131 132.026C30.3312 132.026 1 102.695 1 66.5131C1 30.3312 30.3312 1 66.5131 1C102.695 1 132.026 30.3312 132.026 66.5131Z"/><path transform="translate(0.6 24.2)" d="M0.094533 1.43332C10.6847 0.427691 28.5862 0.430967 43.3528 9.89106C64.0615 23.1575 65.5978 43.9841 65.5978 59.8153V93.4628"/><path transform="translate(65.3 24.3)" d="M66.5164 1.43519C55.9262 0.426284 38.0149 0.429559 23.245 9.88965C2.53629 23.156 1 43.9827 1 59.8139"/><path transform="translate(42.7 94)" d="M46.6514 0.707157L23.6792 23.676L0.707056 0.707157"/></svg>';
  let flowerEl = null;
  const flower = (at) => { const h = at && at.nodeType ? at : $(".kfc--coin", app); if (!h) return; if (!window.__flower) { addEventListener("load", flower, { once: true }); return; } if (!flowerEl) { flowerEl = document.createElement("span"); flowerEl.className = "kfc__fl"; flowerEl.setAttribute("data-live", ""); flowerEl.dataset.text = "1.2"; h.prepend(flowerEl); window.__flower(flowerEl); } else h.prepend(flowerEl); };
  // Under the price (Figma 2792:5290): the small format, only where the same product really has one, and the set this product is part of
  const IN_SET = { "keune-confident-curl-shampoo": 0, "keune-shine-therapy": 1, "keune-spring-loaded": 2 }; // their places in D.bundle
  const miniOf = (p) => { const v = !p.jewel && !p.sizes && p.cat !== "parfumeria" && !p.soldOut && p.variants; if (!v || v.length < 2) return null; const m = [...v].sort((a, d) => parseFloat(a.v) - parseFloat(d.v))[0]; return parseFloat(m.v) <= 75 ? m : null; };
  const miniBar = (p) => { const m = miniOf(p); return m ? `<button type="button" class="kmi" data-act="mini" data-v="${esc(m.v)}"><span>Є мініформат ₊˚⊹ спробуй ${m.v.replace(" ", "\u00a0")} за ${uah(m.price).replace(/ /g, "\u00a0")}</span>${I.next}${I.ok}</button>` : ""; };
  const setCard = (p) => { const x = byId.get("keune-basic-care-set"), at = IN_SET[p.id]; if (at === undefined || !x || x.soldOut) return "";
    return `<section class="kinst"><h2>У наборі вигідніше</h2><div class="kinst__c"><a href="#product-${x.id}"><span class="kinst__m">${D.bundle.thumbs.map((u) => `<img src="${esc(u)}" alt="" loading="lazy">`).join("")}</span><span class="kinst__t"><b>${esc(x.name)}</b><span>${uah(x.price)}${x.old ? ` <s>${uah(x.old).replace(" ₴", "")}</s>` : ""}</span></span></a>
      <button type="button" class="kbar" data-act="qa" data-id="${x.id}"><span>Набір до кошика</span>${I.plus}</button></div></section>`; };
  const facts = (p, coins) => `<ul class="kfc">${p.soldOut ? "" : `<li class="kfc--ok">${I.check}<span>В наявності</span></li>`}<li class="kfc--coin">${COIN}<span>Повернемо ${coinsN(coins).replace(/ /g, "\u00a0")}</span></li><li class="kfc--go">${I.truck}<span>${p.price >= S.freeFrom ? "Доставка безкоштовна, крім\u00a0кур’єра" : shipWhen()}</span></li>${p.price >= S.giftFrom ? `<li class="kfc--w">${I.gift}<span>До замовлення додамо подарунок на вибір</span></li>` : ""}</ul>`;
  // Reviews: quote marks hang in the margin; the second paragraph starts with an indent, as in "Про нас"; the next review looks in from the right
  const mRev = (r) => { const s = r.text.match(/[^.!?]+(?:[.!?]+|$)\s*/g) || [r.text], half = r.text.length / 2; let a = "", i = 0; do a += s[i++]; while (i < s.length - 1 && (r.text.length < 140 || a.length + s[i].length / 2 < half)); // a short review stays one paragraph
    const ps = [a, s.slice(i).join("")].map((x) => x.trim()).filter(Boolean);
    return `<li class="krev">${`<div>${r.avatar ? `<img src="${r.avatar}" alt="" loading="lazy">` : ""}<p><b>${esc(r.author)}</b><span>${esc(r.when)}${r.stars ? `, ${"★".repeat(r.stars)}` : ""}</span></p></div>`}<blockquote>${ps.map((x, k) => `<p>${k ? "" : '<span class="krev__q" aria-hidden="true">"</span>'}${esc(x)}${k === ps.length - 1 ? '"' : ""}</p>`).join("")}</blockquote></li>`; };
  // In a row every review takes four lines, so the row keeps its height while it slides; a longer one opens by a tap
  const foldRev = (ul) => { if (!ul) return; const fit = () => ul.querySelectorAll(".krev").forEach((li) => { const q = $("blockquote", li); if (!phone.matches || !q || li.classList.contains("is-open") || !q.clientHeight) return; const long = q.scrollHeight > q.clientHeight + 4; let b = $(".krev__more", q);
      if (long && !b) { b = document.createElement("button"); b.type = "button"; b.className = "krev__more"; b.textContent = "Розгорнути"; b.setAttribute("aria-expanded", "false"); b.addEventListener("click", () => { const on = li.classList.toggle("is-open"); b.textContent = on ? "Згорнути" : "Розгорнути"; b.setAttribute("aria-expanded", on); }); q.append(b); } else if (!long && b) b.remove(); });
    fit(); new ResizeObserver(fit).observe(ul); document.fonts && document.fonts.ready.then(fit); };
  const mRevs = (l) => `<ul class="krevs${l.length > 1 ? " krevs--row" : ""}">${l.slice(0, 8).map(mRev).join("")}</ul>`;

  // ---------- Empty cart: the quiz film and the bestsellers, two big pictures to tap ----------
  function go2() { const p = byId.get("tan-luxe-the-face") || D.bestsellers[5]; return `<div class="kgo2"><a class="is-v" href="#quiz"><video data-src="assets/quiz.mp4" poster="assets/quiz-poster2.webp" muted loop playsinline preload="none" aria-hidden="true"></video><b>Пройти тест</b><span>${CLOCK}1 хвилина</span></a><a href="#best"><img class="kgo2__i" src="${p.img}" alt=""><b>Бестселери</b><span>${br(D.bestsellers.length)}</span></a></div>`; }

  // ---------- Order: on top of the filter sheet, always open, one choice; tiles of another kind than the filters ----------
  // Only the orders that change something here; no "by rating" while the reviews are samples.
  const ORD = { pop: ["Популярні"], new: ["Новинки"], low: ["Дешевші"], high: ["Дорожчі"], off: ["Знижки"], choice: ["Вибір Кімера"] };
  const orderBox = (c) => { const has = { new: (p) => p.isNew, off: (p) => disc(p) > 0, choice: (p) => p.choice }, some = (k) => !has[k] || c.goods.some(has[k]) && !c.goods.every(has[k]);
    return `<div class="kor"><p>${I.sort}<span>Сортування</span></p><div role="radiogroup" aria-label="Сортування">${Object.keys(ORD).filter((k) => some(k) || c.sort === k).map((k) => `<button type="button" role="radio" aria-checked="${c.sort === k}" data-o="${k}">${ORD[k][0].replace(" ", "\u00a0")}</button>`).join("")}</div></div>`; };
  // the frame around the focused button is for a keyboard: after a tap it never shows
  document.addEventListener("pointerdown", () => H.classList.add("by-tap"), true); document.addEventListener("keydown", (e) => { if (/^(Tab|Arrow)/.test(e.key)) H.classList.remove("by-tap"); }, true);

  // ---------- Catalogue: six equal photos, one tap to a section; sub-sections wait inside it, where they have pictures ----------
  const BIG = { tilo: "assets/journal/journal-6.webp" }; // the home page photo is too small for a phone
  // the count and the name lie on the photo itself: which of them is black (k), the rest is white
  const INK = { volossia: "kw", tilo: "kk", kosmetyka: "kw", parfumeria: "wk", prykrasy: "kw" };
  // tiles of the collections: filled, sharp, cut with 1px lines, like the icons of the menu
  const ti = (d, c) => `<svg class="ktl__i ktl__i--${c}" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${d}</svg>`, CUT = 'stroke="#fff" fill="none"';
  const TILE = {
    new: ti('<path d="M6.5 3 8 8 13 9.5 8 11 6.5 16 5 11 0 9.5 5 8Z"/><path class="tw" d="M12.5 0 13.3 2.7 16 3.5 13.3 4.3 12.5 7 11.7 4.3 9 3.5 11.7 2.7Z"/>', "new"),
    sale: ti('<path fill-rule="evenodd" d="M1 1H8.5L15.5 8 8 15.5 1 8.5ZM4.5 3.25a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5Z"/><path d="M6 9.5 9.5 6" '+CUT+'/>', "sale"),
    choice: ti('<path d="M8 .5 10 2.6 12.9 2.1 13.4 5 16 6.4 14.7 9 16 11.6 13.4 13 12.9 15.9 10 15.4 8 17.5 6 15.4 3.1 15.9 2.6 13 0 11.6 1.3 9 0 6.4 2.6 5 3.1 2.1 6 2.6Z" transform="translate(0 -1)"/><path d="M4.8 8.2 7 10.4 11.2 6" '+CUT+'/>', "choice"),
    brands: ti('<path d="M6 0h4v3.5H6ZM5.5 4.5h5L12.5 7v9h-9V7Z"/><path d="M5.5 9.5h5v3h-5Z" fill="#fff"/>', "brands"),
    gifts: ti('<path d="M2 9h5.5v7H2ZM8.5 9H14v7H8.5Z"/><g class="lid"><path d="M1 5h6.5v3H1ZM8.5 5H15v3H8.5Z"/><path d="M8 4.5C7 1.5 5.5.5 4.2 1.2S4 4 8 4.5Zm0 0c1-3 2.500-4 3.800-3.300S12 4 8 4.500Z" stroke="currentColor" fill="none"/></g>', "gifts"),
    mini: ti('<path d="M1 11h3.500v5H1ZM2 9h1.500v1H2ZM6 8h4v8H6ZM7 5h2v2H7ZM11.500 4H16v12h-4.500ZM12.500 0H15v3h-2.500Z"/>', "mini") };
  const TPLAY = { sale: [[{ transform: "rotate(0)" }, { transform: "rotate(-18deg)" }, { transform: "rotate(13deg)" }, { transform: "rotate(-8deg)" }, { transform: "rotate(4deg)" }, { transform: "rotate(0)" }], 1400], gifts: [[{ transform: "none" }, { transform: "translate(-.5px,-2px) rotate(-10deg)" }, { transform: "none" }], 850],
    new: [[{ transform: "scale(1) rotate(0)" }, { transform: "scale(.5) rotate(45deg)" }, { transform: "scale(1) rotate(90deg)" }], 900], choice: [[{ transform: "rotate(0)" }, { transform: "rotate(45deg)" }], 900], brands: [[{ transform: "none" }, { transform: "translateY(-2px)" }, { transform: "none" }], 700], mini: [[{ transform: "scale(1)" }, { transform: "scale(.8)" }, { transform: "scale(1)" }], 700] };
  const tilePlay = (a) => { const k = a && a.getAttribute("href").slice(1), s = a && $("svg", a), m = TPLAY[k]; if (m && window.__iconPlay) window.__iconPlay(k === "gifts" ? $(".lid", s) : k === "new" ? $(".tw", s) : s, m[0], { duration: m[1] }); };
  document.addEventListener("pointerdown", (e) => tilePlay(e.target.closest && e.target.closest(".ktl a")), { passive: true });

  const TOP = () => [["Новинки", "#new"], ["Акції", "#sale"], ["Вибір Кімера", "#choice"], ["Бренди", "#brands"], ["Подарунки", "#gifts"]];
  const NINK = ["suhist", "obiem", "pukhnastist", "kucheri"]; // light photos: a black letter
  const probs = () => D.problems.map(([k, t]) => [k, { poshkodzhennia: "Пошкоджене", chutlyvist: "Чутлива шкіра" }[k] || t, nOf((p) => p.problems?.includes(k))]).filter((x) => x[2]);
  const mCatalog = () => `<h1 class="sr-only">Каталог</h1>
      <div class="kcg">${liveCats.map((c, i) => `<a href="#cat-${c.slug}" class="is-${c.slug}"><img src="${BIG[c.slug] || c.img}" alt=""${i > 3 ? ' loading="lazy"' : ""}><i class="${(INK[c.slug] || "")[0] === "k" ? "is-k" : ""}">${br(inCat(c.slug).length)}</i><b class="${(INK[c.slug] || "")[1] === "k" ? "is-k" : ""}">${c.short}</b></a>`).join("")}</div>
      <section class="ksec"><div class="ksec__h"><h2>Добірки</h2></div><nav class="ktl" aria-label="Добірки">${[...TOP(), ["Малі формати", "#mini"]].map(([t, h]) => `<a href="${h}"${h === "#sale" ? ' class="kfw"' : ""}>${h === "#sale" ? window.__hot : TILE[h.slice(1)]}<span>${t}</span></a>`).join("")}</nav></section>
      <section class="ksec"><div class="ksec__h"><h2>З чим допомогти</h2></div><nav class="knd" aria-label="З чим допомогти">${probs().map(([k, t]) => `<a href="#problem-${k}"${NINK.includes(k) ? ' class="is-k"' : ""}><i><img src="assets/needs/${k}.webp" alt="" loading="lazy"></i><em aria-hidden="true">( ${t[0]} )</em><b>${t}</b></a>`).join("")}${quizBan().outerHTML}</nav></section>
      ${rail("Бестселери", D.bestsellers, "#best")}
      ${gloss().outerHTML}`;

  // ---------- The broq swirl under every broq piece ----------
  // One small WebGL canvas paints the swirl of the home page (main.js, __swirlOn), very slowly; the picture is copied to the
  // canvases of the pieces on screen, so a long list costs as much as one card. Without WebGL the still wash of the CSS stays.
  const swirls = (() => { const CUT = new Set(D.goods.filter((p) => p.jewel).map((p) => p.img.split("/").pop())), all = new Set(), W = 150, H = 200;
    let src = null, paint = null, n = 0, on = 0, last = 0, t = 2;
    const cut = (im) => { const u = im.getAttribute("src") || ""; return u.includes("assets/broq/") && !u.includes("/bk/") && CUT.has(u.split("/").pop()); };
    const start = () => { src = document.createElement("canvas"); src.width = W; src.height = H; paint = window.__swirlOn && window.__swirlOn(src); };
    const copy = (c) => { const g = c.__g; if (c.__turn) g.setTransform(-1, 0, 0, -1, W, H); g.drawImage(src, 0, 0); }; // every other one upside down: neighbours are not twins
    const step = (now) => { all.forEach((c) => { if (!c.isConnected) { io.unobserve(c); all.delete(c); } }); const see = [...all].filter((c) => c.__see); if (!see.length) { on = 0; return; }
      if (now - last > 45) { t += Math.min(.1, (now - last) / 1000) * .12; last = now; if (paint(t, 1)) see.forEach(copy); else { on = 0; paint = null; setTimeout(() => { start(); go(); }, 1000); return; } }
      requestAnimationFrame(step); };
    const go = () => { if (!on && paint && !calmOS.matches) { on = 1; requestAnimationFrame(step); } };
    const io = new IntersectionObserver((es) => { es.forEach((e) => { e.target.__see = e.isIntersecting; }); go(); }, { rootMargin: "80px" });
    const scan = () => $$('img[src*="assets/broq/"]').forEach((im) => { const box = im.parentElement; if (box.__sw || !cut(im) || box.closest(".collab")) return; box.__sw = 1; box.classList.add("is-swirl");
      if (!src) start(); if (!paint) return; const c = document.createElement("canvas"); c.className = "kswirl"; c.width = W; c.height = H; c.setAttribute("aria-hidden", "true"); c.__g = c.getContext("2d", { alpha: false }); c.__turn = n++ % 2;
      paint(t, 1); copy(c); box.prepend(c); all.add(c); io.observe(c); });
    scan.painter = () => { if (!src) start(); return paint && { src, paint }; }; // the broq banner of the home page draws with the same one
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); return scan; })();

  // ---------- Blurred fireworks in our colours: the sale tile in the catalogue and in the menu ----------
  // Drawn on a tiny canvas and stretched, so the blur costs nothing. A shot rises, opens into soft petals, melts; about one a second.
  const FW = ["255,122,60", "255,96,170", "132,92,240", "255,214,64", "72,170,255", "168,220,70"];
  const fire = (root = document) => $$(".kfw", root).forEach((el) => { if (el.__fw || !phone.matches) return; el.__fw = 1; const c = document.createElement("canvas"), g = c.getContext("2d"), W = c.width = 64, Hh = c.height = Math.max(24, Math.round(64 * el.offsetHeight / (el.offsetWidth || 1)) || 64); c.setAttribute("aria-hidden", "true"); el.prepend(c);
    const dot = (x, y, r, col, a) => { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `rgba(${col},${a})`); k.addColorStop(1, `rgba(${col},0)`); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); };
    // the score: where each shot opens, how big, its two colours; the first one is already open when the tile appears
    const SHOTS = [[.68, .34, 1, 0, 1], [.3, .5, .8, 2, 4], [.8, .62, .75, 3, 0], [.46, .28, 1.05, 1, 3], [.2, .3, .7, 5, 4], [.62, .56, .95, 2, 1]], GAP = 1000, LIFE = 2600, ALL = SHOTS.length * GAP;
    const draw = (now) => { g.clearRect(0, 0, W, Hh); SHOTS.forEach(([x, y, z, a, b], i) => { let t = (now - i * GAP) % ALL; if (t < 0) t += ALL; if (t > LIFE) return; const X = x * W, Y = y * Hh, R = 26 * z;
      if (t < 420) { const k = t / 420, e = 1 - (1 - k) ** 2; for (let q = 0; q < 4; q++) dot(X, Hh + 4 - (Hh + 4 - Y) * Math.max(0, e - q * .07), 5 - q, FW[a], .75 - q * .16); return; }
      const k = (t - 420) / (LIFE - 420), e = 1 - (1 - k) ** 4, f = (1 - k) ** 1.1; dot(X, Y, R * (.5 + e * .8), FW[b], .55 * f);
      for (let q = 0; q < 11; q++) { const w = q / 11 * 6.283 + i, l = R * e * (q % 2 ? 1 : .66); for (let u = 0; u < 6; u++) dot(X + Math.cos(w) * l * (1 - u * .12), Y + Math.sin(w) * l * (1 - u * .12) + k * k * 9, (5.6 - u * .7) * z, FW[q % 2 ? a : b], (1 - u * .15) * f); } }); };
    if (calmOS.matches) return draw(1100); let on = 0, last = 0; const t0 = performance.now() - 900;
    const step = (now) => { if (!on) return; if (!el.isConnected) { on = 0; io.disconnect(); return; } if (now - last > 30) { last = now; draw(now - t0); } requestAnimationFrame(step); };
    const io = new IntersectionObserver((e) => { const v = e[e.length - 1].isIntersecting; if (v && !on) { on = 1; requestAnimationFrame(step); } else if (!v) on = 0; }); io.observe(el); });

  // ---------- Menu: the whole screen, on our pink, built of blocks ----------
  // Photos lead to the sections; three living cards are the accents (sale, quiz, coins); then the collections with icons, the quiet
  // links in small rows, and what is yours stands in the bar at the bottom, under the thumb.
  const mMenu = () => { const at = /^cat-/.test(route || "") ? (D.cats.find((c) => route === "cat-" + c.slug || route.startsWith("cat-" + c.slug + "-")) || {}).slug : "";
    const line = (h, k, t) => `<a href="${h}">${TILE[k]}<span>${t}</span></a>`;
    openSheet({ title: "Меню", cls: "ks--menu", html: `
      <nav class="kmc" aria-label="Каталог">${liveCats.map((c) => `<a href="#cat-${c.slug}"${c.slug === at ? ' aria-current="page"' : ""}><img src="${BIG[c.slug] || c.img}" alt=""><b>${c.short}${c.slug === at ? star() : ""}</b></a>`).join("")}<a class="kmc__all" href="#catalog"><span>Увесь каталог ${br(D.goods.length)}</span>${I.next}</a></nav>
      <nav class="kmh" aria-label="Варто глянути"><a class="kfw" href="#sale">${window.__hot}<span>Акції</span></a><a class="kmh__q" href="#quiz"><video data-src="assets/quiz.mp4" poster="assets/quiz-poster2.webp" muted loop playsinline preload="none" aria-hidden="true"></video>${CLOCK}<span>Тест на\u00a0догляд</span></a><a class="kfc--coin" href="#bonuses">${COIN}<span>Beauty coins</span></a></nav>
      <nav class="kml" aria-label="Добірки">${line("#new", "new", "Новинки")}${line("#choice", "choice", "Вибір Кімера")}${line("#brands", "brands", "Бренди")}${line("#gifts", "gifts", "Подарунки")}</nav>
      <nav class="kmq" aria-label="Допомога і\u00a0про нас"><a href="#shipping">Доставка й\u00a0оплата</a><a href="#returns">Повернення</a><a href="#contacts">Контакти</a><button type="button" data-act="support">Підтримка</button><a href="#articles">Журнал</a><a href="#about-us">Про\u00a0нас</a></nav>`,
      foot: `<a class="kbar kbar--w" href="#track">${I.truck}<span>Моє замовлення</span></a><a class="kbar" href="#account">${I.user}<span>Кабінет</span></a>`,
      ready: (p) => { const w = p.parentNode, h = $(".ks__h h2", p); h.innerHTML = `<span class="sr-only">Меню</span>${logo}`; flower($(".kfc--coin", p)); fire(p); live(p);
        const mo = new MutationObserver(() => { if (w.isConnected) return; mo.disconnect(); flower(); }); mo.observe(B, { childList: true }); } }); }; // the flower goes back to the product page

  // ---------- The name of the list in the top bar opens only its neighbours, right under it: where you are and what you can switch to ----------
  let hereBox = null;
  const closeHere = (now) => { const w = hereBox; if (!w) return; hereBox = null; H.classList.remove("ks-on"); const t = $(".ktop__t"); t.setAttribute("aria-expanded", "false"); w.style.pointerEvents = "none"; if (now === true || calm.matches) { w.remove(); return; }
    $(".khr__sc", w).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "both" }); $(".khr__p", w).animate([{ clipPath: "inset(0)" }, { clipPath: "inset(0 0 100% 0)" }], { duration: 300, easing: EASE, fill: "both" }).finished.finally(() => w.remove()); };
  const near = () => { const r = route, live1 = (a, f) => a.map((x) => [...f(x)]).filter((x) => x[2]);
    if (r.startsWith("problem-")) return ["З чим допомогти", probs().map(([k, t, n]) => ["#problem-" + k, t, n]), ["Увесь каталог", "#catalog"]];
    if (r.startsWith("brand-")) return ["Бренди", live1(D.brands, (b) => ["#brand-" + b.slug, b.name, nOf((p) => p.brand === b.name)]), ["Усі бренди", "#brands"]];
    if (LINE.includes(r)) return ["Добірки", LINE.map((k) => ["#" + k, SPECIAL[k][0], nOf(SPECIAL[k][1])]), ["Увесь каталог", "#catalog"]];
    return ["Каталог", liveCats.map((c) => ["#cat-" + c.slug, c.short, inCat(c.slug).length]), ["Увесь каталог", "#catalog"]]; };
  const openHere = (btn) => { if (hereBox) return closeHere(); if (!cur || !cur.o) return menuSheet(); const [t, rows, more] = near(), w = document.createElement("div"); w.className = "khr"; w.style.top = $(".ktop").getBoundingClientRect().bottom + "px"; const here = (h) => h === "#" + route;
    w.innerHTML = `<div class="khr__sc" data-act="here0"></div><nav class="khr__p" aria-label="${esc(t)}"><p>${t}</p>${rows.map(([h, n, c]) => `<a href="${h}"${here(h) ? ' aria-current="page" data-act="here0"' : ""}>${n} ${br(c)}${here(h) ? star() : ""}</a>`).join("")}<a class="khr__m" href="${more[1]}">${more[0]}</a></nav>`;
    B.append(w); hereBox = w; H.classList.add("ks-on"); btn.setAttribute("aria-expanded", "true"); if (calm.matches) return;
    $(".khr__sc", w).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420 }); $(".khr__p", w).animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }], { duration: 420, easing: EASE }); };
  mDo.here = openHere; mDo.here0 = () => closeHere(); document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeHere(); });

  // ---------- Way out of a product: the top left button says where it leads ----------
  const backName = () => { const p = stack[stack.length - 2], r = p ? p.r : PARENT(route), c = D.cats.find((x) => "cat-" + x.slug === r); if (!r) return "Головна"; if (c) return c.short; if (r.startsWith("product-")) return byId.get(r.slice(8))?.brand || "Назад"; return { catalog: "Каталог", bag: "Кошик", fav: "Обране", account: "Кабінет" }[r] || lists.get(r)?.title || "Назад"; };
  const paintBack = () => { const b = $(".ktop .kx"), t = pageP ? backName() : ""; b.classList.toggle("kx--n", !!t); b.innerHTML = I.back + (t ? `<span>${esc(t)}</span>` : ""); b.setAttribute("aria-label", t && t !== "Назад" ? "Назад: " + t : "Назад"); };

  // ---------- Footer on phones: three folding rows, contacts always in sight, every line 44px ----------
  const footPhone = () => { const l = (a) => `<div class="kft">${a.map(([t, h]) => `<a href="${h}">${t}</a>`).join("")}</div>`, get = (s) => $(`.footer__cols a[href^="${s}"]`), tel = get("tel:"), mail = get("mailto:");
    const hours = $$(".footer__cols li").find((x) => /^Пн/.test(x.textContent)).textContent, where = $$(".footer__cols li").find((x) => /^Київ/.test(x.textContent)).textContent;
    $(".footer__cols").insertAdjacentHTML("afterend", `<div class="kfoot">${acc([
      ["Каталог", l([...liveCats.map((c) => [c.short, "#cat-" + c.slug]), ["Бренди", "#brands"], ["Подарунки", "#gifts"], ["Малі формати", "#mini"]])],
      ["Допомога", l([["Де моє замовлення", "#track"], ["Повернення та обмін", "#returns"], ["Доставка та оплата", "#shipping"], ["Поширені запитання", "#faq"]])],
      ["Про Kimera", l([["Про нас", "#about-us"], ["Вакансії", "#jobs"], ["Журнал", "#articles"], ["Договір оферти", "#offer"], ["Політика конфіденційності", "#policy"]])]])}
      <div class="kft kft--c"><a href="${tel.getAttribute("href")}">${tel.textContent}</a><a href="${S.instagram}" target="_blank" rel="noopener">Instagram</a><a href="#contacts">${where}</a><span>${hours}</span><a class="is-w" href="${mail.getAttribute("href")}">${mail.textContent}</a></div></div>`); };

  // ---------- Tab bar: icons never move; under them slides one black box, and the icons inside it are white ----------
  // The box is a second, white on black, copy of the bar seen through a window; only the window (clip-path) moves.
  let tabAt = null, tabI = 1;
  const inkTabs = () => { const t = $(".tabbar"), k = document.createElement("span"); k.className = "ktb__k"; k.setAttribute("aria-hidden", "true"); const g = document.createElement("span"); g.className = "ktb__g"; t.append(g, k);
    const copy = () => { k.innerHTML = $$("a", t).map((a) => `<span>${$("svg", a).outerHTML}${$("b", a) ? `<b>${$("b", a).textContent}</b>` : ""}</span>`).join(""); }; copy();
    $$("b", t).forEach((b, i) => { if (!b.closest(".ktb__k")) new MutationObserver(() => { const c = $$("b", k)[i]; if (c) c.textContent = b.textContent; }).observe(b, { childList: true, characterData: true, subtree: true }); }); };
  function paintTabs(name) { if (tabAt === name) return; tabAt = name; const a = $$(".tabbar a"), i = a.findIndex((x) => x.getAttribute("aria-label") === name), w = 100 / a.length;
    a.forEach((x, n) => { x.classList.toggle("is-cur", n === i); n === i ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"); });
    if (i >= 0) tabI = i; const h = i < 0 ? w / 2 : 0, r = 100 - w * (tabI + 1) + h, l = w * tabI + h, x = i < 0 ? 0 : 1; $(".ktb__g").style.clipPath = `inset(0 ${r}% 0 ${l}%)`; $(".ktb__k").style.clipPath = `inset(0 calc(${r}% + ${tabI < a.length - 1 ? x : 0}px) 0 calc(${l}% + ${tabI ? x : 0}px))`; }

  // ---------- Top bar: away while you scroll down, back at the first move up, with the name of the list in it ----------
  // Lists that have neighbours (sections, collections, needs, brands) carry their name in the top bar from the start, in place of the logo
  const mName = () => { const s = $(".ktop__t span"), h = $("#kres") && cur && cur.o && $(".khd h1", app), named = !!h && near()[1].some((x) => x[0] === "#" + route || cur.o.cat && x[0] === "#cat-" + cur.o.cat.slug);
    B.classList.toggle("is-named", named); $(".ktop__t").tabIndex = named ? 0 : -1; if (!named) return;
    const put = (t) => { s.textContent = t + ` (${shown(cur).length})`; }; put(h.firstChild.textContent.trim()); if (cur.o.cat && !cur.o.sub && s.scrollWidth > s.clientWidth) put(cur.o.cat.short); };
  // A row of products warms the page while it is in view, as the bestsellers do on the home page
  const hot = "IntersectionObserver" in window ? new IntersectionObserver((es) => { es.forEach((e) => { e.target.__in = e.isIntersecting; }); B.classList.toggle("is-heat", $$("#app .krail").some((x) => x.__in)); }, { rootMargin: "-35% 0px -35% 0px" }) : null;
  const heat = () => { if (!hot) return; hot.disconnect(); B.classList.remove("is-heat"); $$("#app .krail").forEach((x) => hot.observe(x)); };
  const glow = () => $$("#app [data-gl]").forEach((g) => { if (g.__gl) return; g.__gl = 1; window.__glints(g, g.dataset.gl ? SCORE(JSON.parse(g.dataset.gl)) : null); });
  const mAfter = () => { if (!phone.matches) return; paintBack(); mName(); heat(); glow(); pull(); flower(); syncCards(); makeDock(); fire(app); };
  { let y0 = 0, run = 0; addEventListener("scroll", () => { const y = Math.max(0, scrollY), d = y - y0; y0 = y; if (!phone.matches || !route || H.classList.contains("ks-on")) return;
      if (dock && Math.abs(d) < 400) { if (y < 4) { fold(false); dockT = setTimeout(() => fold(true), 3200); } else if (y > 24 && !dock.classList.contains("is-fold")) fold(true); }
      if (Math.abs(d) > 400) return; run = d * run > 0 ? run + d : d; // a jump to a remembered place is not a move of the finger
      if (y < 120 || run < -12) B.classList.remove("is-down"); else if (run > 12 && $("#kres")) B.classList.add("is-down"); }, { passive: true }); }

  // ---------- Router ----------
  const home = $("main"), app = document.createElement("main"); app.id = "app"; app.hidden = true; app.tabIndex = -1; home.after(app);
  const top = document.createElement("div"); top.className = "ktop"; top.innerHTML = `<button type="button" class="kx" data-act="back" aria-label="Назад">${I.back}</button><a href="#" class="ktop__l" aria-label="Kimera, на головну">${logo}</a><button type="button" class="ktop__t" data-act="here" aria-expanded="false" aria-label="Змінити розділ" tabindex="-1"><span></span>${I.down}</button><button type="button" class="kx" data-act="menu" aria-label="Меню">${I.menu}</button>`; home.before(top);
  const TITLE = { catalog: "Каталог", bag: "Кошик", fav: "Обране", brands: "Бренди", articles: "Журнал", quiz: "Тест", account: "Кабінет" }, baseTitle = document.title;
  const view = (r) => {
    const m = (p) => (r.startsWith(p) ? r.slice(p.length) : null); let x;
    if (SPECIAL[r]) { const [t, f, sub] = SPECIAL[r]; return () => listing(r, t, D.goods.filter(f), { sub }); }
    if ((x = m("cat-"))) { const c = D.cats.find((q) => x === q.slug || x.startsWith(q.slug + "-")); if (!c) return notFound; const s = x.slice(c.slug.length + 1); return s && !c.subs.some((q) => q[0] === s) ? notFound : () => catPage(c, s, r); }
    if ((x = m("problem-"))) { const p = D.problems.find((q) => q[0] === x); return p ? () => listing(r, p[1], D.goods.filter((g) => g.problems?.includes(x)), { sub: "Засоби, які з цим допомагають" }) : notFound; }
    if ((x = m("gifts-"))) return () => listing(r, `Подарунки до ${uah(+x || 1000)}`, D.goods.filter((g) => g.gift && g.price <= (+x || 1000)), { crumbs: crumbs(["Подарунки", "#gifts"], ["До " + uah(+x || 1000)]) });
    if ((x = m("product-"))) { const p = byId.get(x); return p ? () => ((pageP = p), product(p)) : notFound; }
    if ((x = m("reviews-"))) { const p = byId.get(x); return p ? () => reviews(p) : notFound; }
    if ((x = m("review-"))) { const p = byId.get(x); return p ? () => review(p) : notFound; }
    if ((x = m("brand-"))) { const b = D.brands.find((q) => q.slug === x); return b ? () => brand(b, r) : notFound; }
    if ((x = m("article-"))) { const a = D.journal[x - 1]; return a ? () => article(a) : notFound; }
    if ((x = m("order-"))) return withOrder(x, order);
    if ((x = m("pay-"))) return withOrder(x, payPage);
    if ((x = m("declined-"))) return withOrder(x, declined);
    if ((x = m("thanks-"))) return withOrder(x, thanks);
    if ((x = m("return-"))) return withOrder(x, returnPage);
    if (STEPS.some((s) => s[0] === r)) return () => checkout(r);
    return { catalog, bag: cart, fav, brands, quiz, articles, thanks: () => (st.orders[0] ? thanks(st.orders[0]) : notFound()), declined: () => { const o = st.orders.find((q) => q.status === "unpaid"); return o ? declined(o) : notFound(); }, track, offline, states, login, account, orders, profile, addresses, bonuses, referral, ...PAGES }[r] || notFound; };
  const PARENT = (r) => (r.startsWith("product-") ? "cat-" + byId.get(r.slice(8))?.cat : /^cat-\w+-/.test(r) ? r.replace(/-\w+$/, "") : r.startsWith("brand-") ? "brands" : r.startsWith("article-") ? "articles" : r.startsWith("checkout-") ? "checkout" : r === "checkout" ? "bag" : /^(cat-|problem-)/.test(r) ? "catalog" : /^(orders|profile|addresses|bonuses|referral)$/.test(r) ? "account" : /^(order|pay|declined|thanks)-/.test(r) ? "orders" : r.startsWith("return-") ? "order-" + r.slice(7) : "");
  const TAB = (r) => (!r ? "" : r === "fav" ? "Обране" : /^(bag|checkout)/.test(r) ? "Кошик" : /^(account|orders?|order-|pay-|declined-|thanks|return-|track|profile|addresses|bonuses|referral|login)/.test(r) ? "Кабінет" : /^(catalog|cat-|problem-|new|sale|best|choice|mini|gifts|all|brand|product-)/.test(r) ? "Каталог" : "");
  const stack = []; let route = null, loyMark = null, clock = 0;
  const jump = (y) => scrollTo({ top: y, left: 0, behavior: "instant" });
  const isKnown = () => { const h = decodeURIComponent(location.hash.slice(1)); return h && !document.getElementById(h) ? h : ""; };
  const render = (r) => {
    const was = document.querySelector("body > main .loyalty, #app .loyalty"); if (loyMark && was) { loyMark.replaceWith(was); loyMark = null; }
    clearInterval(clock); nodes.clear(); closeHere(true); cutDock(); B.classList.remove("is-down", "is-named"); pageP = null; justAdded = 0; barHtml = null; $$(".ksn").forEach((x) => x.remove()); route = r; closeSheet(true); closeMega(true);
    if (!r) { app.innerHTML = ""; app.hidden = true; home.hidden = false; B.classList.remove("is-app", "is-w", "is-quiz", "is-co"); document.title = baseTitle; }
    else { const h = view(r)(); if (location.hash.slice(1) !== encodeURI(r) && isKnown() !== r) return; app.innerHTML = h; app.hidden = false; home.hidden = true; B.classList.add("is-app"); after(); const t = $("h1", app); document.title = (t ? t.textContent.replace(/\s*\(.*$/, "") : TITLE[r] || "Kimera") + " | Kimera"; }
    paintTabs(TAB(r)); paintAct(); };
  const go = () => {
    let r = isKnown(), pre = 0; const sc = phone.matches && D.cats.find((c) => r.startsWith("cat-" + c.slug + "-") && c.subs.some((x) => r === `cat-${c.slug}-${x[0]}`));
    if (sc) { const k = r.slice(sc.slug.length + 5); r = "cat-" + sc.slug; pre = 1; history.replaceState(history.state, "", "#" + r); lists.set(r, { route: r, f: new Set(inCat(sc.slug).map((p) => p.sub)).size > 1 ? { sub: [k] } : {}, sort: "pop", n: 24 }); if (r === route) { render(r); jump(0); return; } } // on phones a sub-section is its section with one card on
    if (r === route) return; const prev = stack[stack.length - 1]; if (prev) prev.y = lastY;
    let y = 0; const back = stack.length > 1 && stack[stack.length - 2].r === r; if (!back && !pre && phone.matches) lists.delete(r); if (back) { stack.pop(); y = stack[stack.length - 1].y || 0; } else stack.push({ r, y: 0 });
    if (stack.length > 40) stack.shift();
    const swap = () => { render(r); jump(y); if (!r) { dispatchEvent(new Event("resize")); requestAnimationFrame(() => jump(y)); } };
    // the tapped card's photo becomes the product's photo
    const src = morph; morph = null; if (src) src.style.viewTransitionName = "kphoto";
    if (document.startViewTransition && !calm.matches && route !== null && document.visibilityState === "visible") {
      const t = document.startViewTransition(() => { if (src) src.style.viewTransitionName = ""; swap(); const im = src && $(".kg__s"); if (im) { im.style.viewTransitionName = "kphoto"; t0 = im; } }); let t0 = null;
      t.finished.finally(() => { if (t0) t0.style.viewTransitionName = ""; }); t.ready.catch(() => {}); } else { swap(); if (src) src.style.viewTransitionName = ""; }
    if (r) app.focus({ preventScroll: true }); };
  let morph = null, lastY = 0; addEventListener("scroll", () => { if (!H.classList.contains("ks-on")) lastY = scrollY; }, { passive: true });
  addEventListener("hashchange", go); phone.addEventListener("change", () => { if (route) render(route); });
  const to = (r) => { if (location.hash.slice(1) === r) { render(r); jump(0); } else location.hash = r; };

  // ---------- After each paint ----------
  const phases = { io: null };
  const live = () => { // phones: the card in the middle of the screen plays its colour wave; videos start when seen
    phases.io ||= new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("is-wave", e.isIntersecting && !matchMedia("(hover: hover)").matches)), { rootMargin: "-42% 0px -42% 0px" });
    $$("#app .pcard, #bestsellers.krail .pcard").forEach((c) => { if (!c.__io) { c.__io = 1; phases.io.observe(c); } });
    $$("#app video[data-src], .ks video[data-src], .kban video[data-src]").forEach((v) => { if (v.__io || calmOS.matches) return; v.__io = 1; new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().then(() => v.classList.add("is-on"), () => {}); } else v.pause(); }).observe(v); }); };
  const after = () => {
    B.classList.toggle("is-w", !!$(".kwarm", app) || !!pageP); B.classList.toggle("is-quiz", !!$(".kqz", app)); B.classList.toggle("is-co", /^(checkout|pay-|declined-)/.test(route) && !$(".kempty", app)); clocks(); paintList(); live();
    mAfter(); foldRev($(".krevs--row", app)); const on = $(".kchips .is-on", app); if (on) on.parentNode.scrollLeft = on.offsetLeft - 12;
    const lh = $("#loyHere"), lo = lh && document.querySelector("main .loyalty"); if (lh && lo) { loyMark = document.createComment("loyalty"); lo.replaceWith(loyMark); lh.append(lo); }
    const g = $(".kg__t"); if (g) { let c = 0; g.addEventListener("scroll", () => { const n = Math.round(g.scrollLeft / g.clientWidth) % ($$(".kg__w", g).length - 1 || 1e9); if (n === c || !phone.matches) return; const s = $("#gN"), d = n > c ? 1 : -1; c = n; s.textContent = n + 1; if (!calm.matches) s.animate([{ transform: `translateY(${d * 80}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: OUT }); }, { passive: true }); }
    if (pageP) { const p = pageP; barHtml = () => (justAdded ? `<a class="kbar" href="#bag"><span>До кошика (${count()})</span><b>Оформити</b></a>` : buyBtn(p)); if (!st.seen.includes(p.id)) { st.seen = [p.id, ...st.seen].slice(0, 12); store.set("st", st); } }
    else if (route === "bag" && active().length) barHtml = () => `<a class="kbar" href="#checkout"><span>Оформити</span><b>${uah(sums().total)}</b></a>`;
    else if (/^checkout/.test(route) && active().length) { const k = STEPS.findIndex((x) => x[0] === route); barHtml = () => `<button type="submit" form="coF" class="kbar"><span>${k < 2 ? "Далі: " + STEPS[k + 1][1].toLowerCase() : "Оформити замовлення"}</span><b>${uah(sums().total)}</b></button>`; }
    const bq = $("#brQ"); if (bq) bq.addEventListener("input", () => { const q = bq.value.trim().toLowerCase(); let any = 0; $$(".kaz section").forEach((s) => { let n = 0; $$("li", s).forEach((l) => { const ok = l.dataset.n.includes(q); l.hidden = !ok; n += ok; }); s.hidden = !n; any += n; }); $("#brE").hidden = !!any; });
    const kc = $(".kcode input"); if (kc) { kc.focus(); kc.addEventListener("input", () => { kc.value = kc.value.replace(/\D/g, ""); if (kc.value.length === 4) kc.form.requestSubmit(); }); }
    const tl = $('input[name="tel"]', app); if (tl) { const f = () => { let d = tl.value.replace(/\D/g, ""); if (!d) return; if (d.startsWith("0")) d = "38" + d; else if (!d.startsWith("3")) d = "380" + d; d = d.replace(/^3800+/, "380").slice(0, 12); /* "+380" is already there and people still type 067 */ tl.value = "+" + [d.slice(0, 3), d.slice(3, 5), d.slice(5, 8), d.slice(8, 10), d.slice(10)].filter(Boolean).join(" "); }; tl.addEventListener("focus", () => { if (!tl.value) tl.value = "+380 "; }); tl.addEventListener("input", (e) => { if (e.inputType !== "deleteContentBackward") f(); }); tl.addEventListener("blur", () => { if (tl.value.replace(/\D/g, "").length < 4) tl.value = ""; }); } };

  // ---------- Menu sheet, support, stories ----------
  const menuSheet = () => phone.matches ? mMenu() : openSheet({ title: "Меню", cls: "ks--menu", html: `${list([["Каталог", "#catalog", D.goods.length], ["Новинки", "#new"], ["Акції", "#sale"], ["Вибір Кімера", "#choice"], ["Бренди", "#brands", D.brands.length], ["Подарунки", "#gifts"], ["Підібрати догляд", "#quiz", "1 хвилина"], ["Журнал", "#articles"]])}<div class="ks__2">${list([["Кабінет", "#account"], ["Beauty coins", "#bonuses"], ["Де моє замовлення", "#track"], ["Доставка та оплата", "#shipping"], ["Повернення та обмін", "#returns"], ["Про нас", "#about-us"], ["Контакти", "#contacts"]])}</div><div class="krow">${act("Підтримка", "support")}<a class="kb kb--w" href="${S.instagram}" target="_blank" rel="noopener"><span>Instagram</span>${I.next}</a></div>` });
  const supportSheet = () => openSheet({ title: "Підтримка", cls: "ks--s", html: `<p class="kbig">${S.hours}</p>${contactList()}${list([["Де моє замовлення", "#track"], ["Поширені запитання", "#faq"], ["Доставка та оплата", "#shipping"], ["Повернення", "#returns"]])}` });
  const sizeSheet = () => openSheet({ title: "Таблиця розмірів", cls: "ks--s", html: `<p>Виміряй внутрішній діаметр каблучки, яку вже носиш, або обхват пальця ниткою</p><table class="ktb"><thead><tr><th>Розмір, діаметр у мм</th><th>Обхват, мм</th></tr></thead><tbody>${[[15, "47,1"], [16, "50,3"], [17, "53,4"], [18, "56,5"], [19, "59,7"], [20, "62,8"]].map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join("")}</tbody></table><p>Між розмірами обирай більший, увечері пальці трохи ширші</p>` });
  const notifySheet = () => { const p = pageP; openSheet({ title: "Повідомити про наявність", cls: "ks--s", html: `<p>Напишемо один лист, щойно «${esc(p.name)}» знову буде на полиці</p><form class="kform" data-form="notify" novalidate>${field("mail", "Email", { type: "email", ac: "email", im: "email" })}<button class="kbar"><span>Чекаю</span></button></form>` }); };

  const STORY = { Sisley: ["Чорна троянда для шкіри, яка втомилась", "#brand-sisley"], Aesop: ["Eternal Karst: аромат каменю й води", "#product-aesop-eternal-karst"], Davroe: ["Веганський догляд з Австралії", "#brand-davroe"], "Tan-Luxe": ["Засмага у краплях, без сонця", "#product-tan-luxe-the-face"], "Rated Green": ["Олія ши холодного віджиму для сухого волосся", "#product-rated-green-shea-shampoo"] };
  const stories = (n0) => { let n = n0, a = null, x0 = 0, y0 = 0, t0 = 0, moved = 0; const w = document.createElement("div"); w.className = "kst"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "Сторіз від брендів"); w.tabIndex = -1;
    w.innerHTML = `<div class="kst__f"><div class="kst__bars">${D.stories.map(() => "<i><b></b></i>").join("")}</div><button type="button" class="kx" aria-label="Закрити">${I.close}</button><div class="kst__m"></div><div class="kst__t"></div></div>`; B.append(w); H.classList.add("ks-on"); const back = document.activeElement; w.focus();
    const f = $(".kst__f", w), m = $(".kst__m", w), bars = $$(".kst__bars b", w);
    const end = (dy = 0) => { a && a.cancel(); document.removeEventListener("keydown", key); H.classList.remove("ks-on"); f.animate([{ transform: `translateY(${dy}px)`, opacity: 1 }, { transform: `translateY(${dy + 120}px)`, opacity: 0 }], { duration: calm.matches ? 1 : 260, easing: EASE, fill: "both" }).finished.finally(() => w.remove()); back && back.focus && back.focus({ preventScroll: true }); };
    const show = (i) => { if (i < 0) i = 0; if (i >= D.stories.length) return end(); n = i; const s = D.stories[i], [t, h] = STORY[s.name]; a && (a.onfinish = null, a.cancel()); bars.forEach((b, k) => (b.style.transform = `scaleX(${k < i ? 1 : 0})`));
      m.innerHTML = s.video ? `<video src="${s.video}" poster="${s.bg}" muted loop playsinline autoplay></video>` : `<img src="${s.bg}" alt="">`; $(".kst__t", w).innerHTML = `<p>${esc(s.name)}</p><h2>${t}</h2><a class="kb kb--i" href="${h}"><span>${/product/.test(h) ? "До товару" : "Про бренд"}</span>${I.next}</a>`;
      if (!calm.matches) { m.animate([{ opacity: 0, transform: "scale(1.04)" }, { opacity: 1, transform: "none" }], { duration: 480, easing: OUT }); a = bars[i].animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 5500, fill: "forwards" }); a.onfinish = () => show(n + 1); }
      else if (!calmOS.matches) { bars[i].style.transform = "scaleX(1)"; a = m.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 5500 }); a.onfinish = () => show(n + 1); } // no movement, the stories still follow each other
      const r = $$("#stories .story")[i]; r && r.classList.add("is-seen"); };
    const hold = (on) => { const v = $("video", m); if (on) { a && a.pause(); v && v.pause(); } else { a && a.playState === "paused" && a.play(); v && v.play().catch(() => {}); } };
    f.addEventListener("pointerdown", (e) => { if (e.target.closest("a, button")) return; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; moved = 0; f.setPointerCapture(e.pointerId); hold(1); });
    f.addEventListener("pointermove", (e) => { if (!t0) return; const dy = e.clientY - y0; if (dy > 8 && dy > Math.abs(e.clientX - x0)) { moved = dy; f.style.transform = `translateY(${dy}px) scale(${1 - dy / 3000})`; } });
    const upd = (e) => { if (!t0) return; const quick = e.timeStamp - t0 < 260, dx = e.clientX - x0; t0 = 0; if (moved > 90) return end(moved); f.style.transform = ""; hold(0); if (moved) return; if (Math.abs(dx) > 40) show(n + (dx < 0 ? 1 : -1)); else if (quick) { const r = f.getBoundingClientRect(); show(n + ((e.clientX - r.left) / r.width < .35 ? -1 : 1)); } };
    f.addEventListener("pointerup", upd); f.addEventListener("pointercancel", () => { t0 = 0; f.style.transform = ""; hold(0); });
    w.addEventListener("click", (e) => { if (e.target === w || e.target.closest(".kx")) end(); else if (e.target.closest("a")) { a && a.cancel(); H.classList.remove("ks-on"); document.removeEventListener("keydown", key); w.remove(); } });
    const key = (e) => { if (e.key === "Escape") end(); else if (e.key === "ArrowRight") show(n + 1); else if (e.key === "ArrowLeft") show(n - 1); }; document.addEventListener("keydown", key); show(n); };

  // ---------- Mega menu (desktop) ----------
  const mega = document.createElement("div"); mega.className = "kmg"; mega.innerHTML = `<div class="kmg__p"><ul class="kmg__c">${D.cats.map((c, i) => `<li><a href="#cat-${c.slug}" data-m="${i}"${i ? "" : ' class="is-cur"'}>${c.name}${D.goods.some((p) => p.cat === c.slug) ? `<em>(${D.goods.filter((p) => p.cat === c.slug).length})</em>` : ""}</a></li>`).join("")}</ul><div class="kmg__s"></div><a class="kmg__i" href="#"><img alt=""></a></div>`;
  $("#header").append(mega); let mgT = 0;
  const megaCat = (i) => { const c = D.cats[i], g = D.goods.filter((p) => p.cat === c.slug); $$("[data-m]", mega).forEach((a) => a.classList.toggle("is-cur", +a.dataset.m === i)); $(".kmg__s", mega).innerHTML = `<a href="#cat-${c.slug}">Дивитися все</a>${c.subs.filter(([k]) => g.some((p) => p.sub === k)).map(([k, t]) => `<a href="#cat-${c.slug}-${k}">${t}</a>`).join("")}`; const im = $(".kmg__i", mega); im.href = "#cat-" + c.slug; const q = $("img", im); if (q.getAttribute("src") !== c.img) { q.src = c.img; if (!calm.matches) q.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: EASE }); } };
  megaCat(0); function closeMega(now) { clearTimeout(mgT); if (now) mega.classList.remove("is-open"); else mgT = setTimeout(() => mega.classList.remove("is-open"), 160); }
  const catSeg = $(".seg--cat"); let mx = null; // the menu opens only for a mouse that really moved, not for a page that scrolled under it
  document.addEventListener("pointermove", (e) => { const at = e.screenX + ":" + e.screenY, moved = mx !== at && (mx !== null || !e.isTrusted || e.movementX || e.movementY); mx = at; if (!moved || !catSeg.contains(e.target) || e.pointerType === "touch" || phone.matches || H.classList.contains("is-intro") || mega.classList.contains("is-open")) return; clearTimeout(mgT); mgT = setTimeout(() => mega.classList.add("is-open"), 90); }); catSeg.addEventListener("pointerleave", () => closeMega());
  mega.addEventListener("pointerenter", () => clearTimeout(mgT)); mega.addEventListener("pointerleave", () => closeMega());
  mega.addEventListener("pointerover", (e) => { const a = e.target.closest("[data-m]"); if (a) megaCat(+a.dataset.m); }); mega.addEventListener("focusin", (e) => { const a = e.target.closest("[data-m]"); if (a) megaCat(+a.dataset.m); });

  // ---------- Home page on phones: the catalogue's own card and set banner, no copies: a change there shows here too ----------
  { const row = $("#bestsellers"), wide = D.bestsellers.map((p, i) => row.querySelector(`.pcard:not(.is-clone):nth-child(${D.bestsellers.length + i + 1})`)), set = $("#bundle");
    const node = (h) => { const t = document.createElement("template"); t.innerHTML = h; return t.content.firstElementChild; }; let small = null, ban = null;
    const homeRow = () => { const on = phone.matches; if (on === row.classList.contains("krail")) return; row.classList.toggle("krail", on);
      row.__refill(on ? small ||= D.bestsellers.map((p) => node(mCard(p))) : wide); if (on && !ban) set.after(ban = banner("set")); if (ban) ban.hidden = !on; syncCards(); live(); };
    homeRow(); phone.addEventListener("change", homeRow);
    // Reviews: the quotes of the product page, each with its product right under it; the block is as tall as the review on screen
    const box = node('<div class="hrev"><div class="sec-head"><h2 class="t-body-sm">Відгуки</h2></div><ul class="krevs krevs--row"></ul></div>'), ul = $(".krevs", box);
    ul.innerHTML = D.reviews.map((r) => { const p = D.bestsellers[r.product]; return mRev(r).replace(/<\/li>$/, `<div class="hrev__p"><a href="#product-${p.id}"><span class="hrev__m"><img src="${esc(p.img)}" alt="" loading="lazy"></span><span class="hrev__t"><b>${esc(p.brand)}</b><span>${esc(p.name)}</span></span></a>${mFoot(p).replace(/ data-cq="[^"]*"/, "")}</div></li>`); }).join(""); // the price looks the same in every card, the count stays in the cart
    $("#reviews").before(box); if (window.__nbspIn) window.__nbspIn(ul); foldRev(ul); }

  // ---------- broq on the phone home page: one full screen that stays while the page scrolls ----------
  // The scroll goes through the pieces (STEP a piece). Everything on screen is a function of one number q: 3.4 = piece 3 leaves, piece 4 has
  // grown to 40%. The move is the one of the first screen: the small next picture grows, the covered piece loses focus and fades. When the
  // scroll rests, q rests on a whole piece. A name goes straight to its piece.
  const broqHome = () => { const sec = $("#collab"); if (!phone.matches || !sec || $(".bq", sec)) return;
    const L = D.goods.filter((p) => p.jewel), n = L.length, S = window.KIMERA.collab, say = (i) => (S[i].desc || []).map((x) => `<p>${esc(x)}</p>`).join(""), nm = (i) => `(\u00a0${i + 1}\u00a0)`;
    const cv = (c) => `<canvas class="${c}" aria-hidden="true"></canvas>`, frame = `<div class="bq__p" aria-hidden="true">${cv("bq__w")}${cv("bq__o")}<div class="bq__d"></div></div>`, names = L.map((p, i) => `<li><button type="button" data-i="${i}">${esc(p.name)}</button></li>`).join("");
    const el = document.createElement("div"); el.className = "bq"; el.innerHTML = `<div class="bq__s">${cv("bq__w")}${cv("bq__o")}${cv("bq__f")}<div class="bq__d"></div>${frame}${frame}<span class="bq__n" aria-hidden="true"></span><span class="bq__n" aria-hidden="true"></span><span class="bq__n" aria-hidden="true"></span>
      <a class="bq__go"></a><h2 class="bq__h t-body-sm">Колаборація з broq</h2><ul class="bq__l">${names}</ul><ul class="bq__l bq__l--k" aria-hidden="true" inert>${names}</ul><button type="button" class="bq__nx" aria-label="Наступна прикраса"></button><button type="button" class="kban__b bq__b" data-act="qa"><span></span><span></span></button></div>`;
    sec.append(el); if (window.__nbspIn) window.__nbspIn(el);
    const st = $(".bq__s", el), [w0, wA, wB] = $$(".bq__w", el), [o0, oA, oB] = $$(".bq__o", el), soft = $(".bq__f", el), [d0, dA, dB] = $$(".bq__d", el), [pA, pB] = $$(".bq__p", el), [n0, nA, nB] = $$(".bq__n", el), list = $(".bq__l", el), ink = $(".bq__l--k", el), go = $(".bq__go", el), nx = $(".bq__nx", el), buy = $(".bq__b", el), bts = $$("button", list);
    const pic = L.map(() => null), load = (i) => { if (!L[i] || pic[i]) return; const im = pic[i] = new Image(); im.src = S[i].images[0].src.replace("assets/broq/", "assets/broq/md/"); (im.decode ? im.decode() : new Promise((r) => (im.onload = r))).then(() => { im.ok = 1; key = ""; ask(); }, () => {}); };
    let W = 0, H = 0, S0 = 0, cy = 0, cx = 0, y0 = 0, iw = 0, ih = 0, STEP = 0, HOLD = 0, pinned = true, rows = [], q = 0, goal = 0, key = "", jump = null, raf = 0, seen = false, last = 0, painted = 0, clock = 0, moved = 0, hand = false, told = -1; const art = calmOS.matches ? null : swirls.painter();
    const c2 = (c, w, h) => { c.width = Math.round(w); c.height = Math.round(h); return c.getContext("2d"); }, box = (e, l, t, w, h) => { e.style.cssText += `;left:${l.toFixed(1)}px;top:${t.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`; };
    const fit = () => { W = st.clientWidth; if (!W) return; pinned = innerHeight >= 520; el.classList.toggle("is-free", !pinned); H = st.clientHeight; STEP = Math.round(Math.min(240, H * .28)); HOLD = Math.round(STEP * .4); el.style.height = pinned ? H + STEP * (n - 1) + HOLD * 2 + "px" : "";
      const a = list.offsetTop + list.offsetHeight, b = buy.offsetTop - 12 - 36; S0 = 80 / W; cy = (a + b) / 2; ih = Math.min(W * 1.1, Math.max(240, (b - a) * 1.9)); iw = ih * .75; cx = W * .43; y0 = cy - H * S0 / 2;
      const half = Math.max(cy, H - cy); [w0, wA, wB].forEach((c) => { box(c, W / 2 - half * .75, cy - half, half * 1.5, half * 2); if (c.width !== 150) c2(c, 150, 200); }); [o0, oA, oB, soft].forEach((c) => box(c, cx - iw / 2, cy - ih / 2, iw, ih)); box(go, 48, cy - ih * .3, W - 136, ih * .6); box(nx, W - 80, y0, 80, H * S0);
      rows = bts.map((x) => [x.parentElement.offsetTop, x.parentElement.offsetTop + x.parentElement.offsetHeight, x.offsetWidth]); key = ""; painted = 0; read(); };
    // the piece on its canvas, and a copy out of focus, painted once from tiny copies (no live filter on a picture)
    const mid = (i) => (i === n - 1 ? W / 2 : cx), left = (i) => (mid(i) - iw / 2).toFixed(1) + "px"; // room for the small picture on the right; after the last piece there is none, so it stands in the middle
    const put = (c, i) => { const g = c2(c, iw * 2, ih * 2), im = pic[i]; c.style.left = left(i); load(i); if (im && im.ok) g.drawImage(im, 0, 0, c.width, c.height); };
    const blur = () => { let a = o0; const mk = (w, h, s) => { const c = document.createElement("canvas"); c2(c, Math.max(1, w), Math.max(1, h)).drawImage(s, 0, 0, Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); return c; }; const w = iw / 14, h = ih / 14; while (a.width > w * 2) a = mk(a.width / 2, a.height / 2, a); a = mk(w, h, a); while (a.width * 2 < iw * .6) a = mk(a.width * 2, a.height * 2, a); c2(soft, iw * .6, ih * .6).drawImage(a, 0, 0, soft.width, soft.height); };
    const fill = (a, b, c) => { const k = [a, b, c].join(); if (k === key) return; key = k; put(o0, a); soft.style.left = left(a); blur(); d0.innerHTML = say(a); n0.textContent = nm(a); w0.style.transform = a % 2 ? "scaleX(-1)" : ""; [[pA, oA, dA, nA, wA, b, a + 1], [pB, oB, dB, nB, wB, c, a]].forEach(([p, o, d, m, w, i, odd]) => { p.hidden = m.hidden = !L[i]; if (!L[i]) return; put(o, i); d.innerHTML = say(i); m.textContent = nm(i); w.style.transform = odd % 2 ? "scaleX(-1)" : ""; }); if (window.__nbspIn) [d0, dA, dB].forEach((x) => window.__nbspIn(x)); load(c + 1); load(a - 1); };
    const tell = (i) => { if (told === i) return; told = i; const p = L[i]; bts.forEach((x, k) => (k === i ? x.setAttribute("aria-current", "true") : x.removeAttribute("aria-current"))); go.href = "#product-" + p.id; go.setAttribute("aria-label", p.name); buy.dataset.id = p.id; buy.disabled = !!p.soldOut; buy.children[0].textContent = priceRange(p).replace(/ /g, "\u00a0"); buy.children[1].textContent = p.soldOut ? "немає в\u00a0наявності" : p.sizes ? "обрати розмір" : p.variants ? "обрати варіант" : "до кошика"; };
    const scene = (a, b, c, t) => { fill(a, b, c); if (!L[b]) t = 0; const s = S0 + (1 - S0) * t, v = Math.max(0, (t - .25) / .75), z = t ? `scale(${(1 + .2 * t).toFixed(4)})` : "";
      pA.style.transform = t >= 1 ? "none" : `translate(${(W - W * s).toFixed(2)}px, ${(y0 * (1 - s) / (1 - S0)).toFixed(2)}px) scale(${s.toFixed(4)})`; const inner = (o, i, k) => (o.style.transform = `translate(${((W / 2 - mid(i)) * k).toFixed(2)}px, ${((H / 2 - cy) * k).toFixed(2)}px)`); inner(oA, b, S0 * (1 - t) / s); inner(oB, c, 1); // in the middle of the small picture, then in a straight line to its place in the big one
      nA.style.transform = `translate(${(W - W * s + 6 + 6 * t).toFixed(1)}px, ${(y0 + 5).toFixed(1)}px)`; dA.style.opacity = Math.min(1, Math.max(0, t - .03) / .3).toFixed(3);
      pB.style.visibility = nB.style.visibility = v ? "visible" : "hidden"; pB.style.transform = `translate(${(W - 80 * v).toFixed(2)}px, ${y0.toFixed(2)}px) scale(${S0.toFixed(4)})`; nB.style.transform = `translate(${(W - 80 * v + 6).toFixed(1)}px, ${(y0 + 5).toFixed(1)}px)`; dB.style.opacity = 0; n0.style.transform = `translate(12px, ${(y0 + 5).toFixed(1)}px)`;
      const g = Math.min(1, t / .55); o0.style.opacity = Math.max(0, 1 - t * 2.4).toFixed(3); soft.style.opacity = (Math.min(1, t * 4) * Math.min(1, Math.max(0, .8 - t) / .4)).toFixed(3); o0.style.transform = soft.style.transform = z; [d0, n0].forEach((x) => { x.style.opacity = (1 - g).toFixed(3); x.style.filter = g > 0 && g < 1 ? `blur(${(10 * g).toFixed(1)}px)` : "none"; });
      // the black bar rides from name to name with the picture
      const A = rows[a], N = rows[b] || A, m = (k) => A[k] + (N[k] - A[k]) * t; ink.style.clipPath = `inset(${m(0).toFixed(2)}px ${(ink.offsetWidth - m(2)).toFixed(2)}px ${(ink.offsetHeight - m(1)).toFixed(2)}px 0)`; const i = t < .5 || !L[b] ? a : b; tell(i); [...buy.children].forEach((x) => { x.style.color = t && L[b] ? `rgba(0,0,0,${Math.min(1, Math.max(0, Math.abs(t - .5) - .06) / .2).toFixed(3)})` : ""; }); };
    const at = () => Math.min(n - 1, Math.max(0, (parseFloat(getComputedStyle(st).top) - el.getBoundingClientRect().top - HOLD) / STEP)), shape = (p) => { const i = Math.floor(p), f = Math.min(1, Math.max(0, (p - i - .15) / .7)); return i + f * f * (3 - 2 * f); };
    const read = () => { if (!W || !pinned) return; const p = at(); goal = hand || performance.now() - moved < 160 ? shape(p) : Math.round(p); ask(); };
    const tick = (now) => { raf = 0; if (!seen || !W || document.hidden) { last = 0; return; } const dt = Math.min(50, now - (last || now)); last = now; read();
      if (jump) { const k = Math.min(1, (now - jump.at) / 800), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; scene(jump.a, jump.b, jump.b + 1, calmOS.matches ? 1 : e); if (k === 1 || calmOS.matches) { q = goal = jump.b; jump = null; } }
      if (!jump) { q += (goal - q) * (calmOS.matches ? 1 : 1 - Math.exp(-dt / 80)); if (Math.abs(goal - q) < .002) q = goal; const i = Math.min(n - 1, Math.floor(q)); scene(i, i + 1, i + 2, q - i); }
      if (art && now - painted > 45) { clock += painted ? Math.min(100, now - painted) / 1000 : 0; painted = now; if (art.paint(603 + 1.1 * Math.sin(clock * Math.PI / 14), 1)) [w0, wA, wB].forEach((c) => c.getContext("2d").drawImage(art.src, 0, 0)); } // to and fro, 14 seconds each way
      if (!calmOS.matches || q !== goal || jump) ask(); };
    const ask = () => { if (!raf && seen) raf = requestAnimationFrame(tick); };
    const jumpTo = (j) => { if (jump || j === Math.round(q) || !L[j]) return; jump = { a: Math.round(q), b: j, at: performance.now() }; load(j); if (pinned) scrollTo({ top: scrollY + (j - at()) * STEP, behavior: "instant" }); else goal = j; moved = 0; ask(); };
    list.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) jumpTo(+b.dataset.i); }); nx.addEventListener("click", () => jumpTo(Math.round(q) + 1));
    addEventListener("scroll", () => { if (!seen || jump) return; moved = performance.now(); ask(); }, { passive: true }); addEventListener("touchstart", () => (hand = true), { passive: true }); ["touchend", "touchcancel"].forEach((t) => addEventListener(t, (e) => { if (!e.touches.length) { hand = false; moved = performance.now(); ask(); } }, { passive: true })); document.addEventListener("visibilitychange", ask);
    new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen) { S.forEach((x, i) => load(i)); ask(); } }, { rootMargin: "400px 0px" }).observe(el);
    new ResizeObserver(fit).observe(st); document.fonts && document.fonts.ready.then(fit); fit(); };
  broqHome(); phone.addEventListener("change", broqHome);

  // ---------- Links of the home page ----------
  const link = (sel, h, i = 0) => { const a = $$(sel)[i]; if (a) a.setAttribute("href", h); };
  ["#catalog", "#new", "#brands", "#sale", "#choice"].forEach((h, i) => link(".header__nav a", h, i)); link(".seg--fav", "#fav"); link("#cartBtn", "#bag"); link(".hmore__menu a", "#account", 1);
  B.append($("#heartClip").closest("svg")); // the thin heart is cut by this shape: inside the hidden home page it stops working
  { const t = $(".tabbar"); $$("a", t).forEach((a) => { const h = { Каталог: "#catalog", Обране: "#fav", Кошик: "#bag" }[a.getAttribute("aria-label")]; h && a.setAttribute("href", h); }); inkTabs(); }
  $("#header").insertAdjacentHTML("afterbegin", `<a href="#" class="seg seg--home" aria-label="Kimera, на головну">${logo}</a>`);
  const HERO = ["#catalog", "#product-" + D.bundle.id, "#brand-sense-education", "#product-sense-education-bath-jelly-smereka", "#new", "#cat-oblychchia"];
  $$(".link-u").forEach((a) => a.setAttribute("href", { "Усі товари": "#best", "Усі набори": "#cat-volossia-nabory", Архів: "#articles" }[a.textContent.trim().replace(/\u00a0/g, " ")] || "#catalog"));
  link(".catalog-promo a.btn", "#catalog"); { const i = $('.tabbar a[href="#catalog"] svg'), c = i && i.cloneNode(true); if (c) { c.setAttribute("class", "cpi"); c.setAttribute("aria-hidden", "true"); $(".catalog-promo a.btn").prepend(c); } } // the icon of the tab bar
  $$("#categories .ccard").forEach((c) => { const t = $(".ccard__t", c).textContent.replace(/\u00a0/g, " "), q = D.cats.find((x) => x.name === t); q && c.setAttribute("href", "#cat-" + q.slug); });
  link(".qb--go", "#quiz"); link(".about__content a.btn", "#about-us"); link(".loyalty a.btn", "#bonuses");
  const FOOT = { Обличчя: "#cat-oblychchia", Волосся: "#cat-volossia", Тіло: "#cat-tilo", Косметика: "#cat-kosmetyka", Парфумерія: "#cat-parfumeria", Аксесуари: "#cat-aksesuary", Прикраси: "#cat-prykrasy", Мініатюри: "#mini", "Про нас": "#about-us", Бренди: "#brands", Вакансії: "#jobs", "Поширені запитання": "#faq", "Доставка та Оплата": "#shipping", "Договір оферти": "#offer", "Політика конфіденційності": "#policy", "Політикою конфіденційності": "#policy", Instagram: S.instagram };
  { const ig = $$(".footer__cols a").find((a) => a.textContent.trim() === "Instagram"), tt = $$(".footer__cols a").find((a) => a.textContent.trim() === "TikTok");
    if (tt) tt.closest("li").remove(); // no TikTok page is known yet
    if (ig) ig.closest("ul").insertAdjacentHTML("beforeend", '<li><a href="#contacts">Контакти</a></li><li><a href="#track">Де моє замовлення</a></li><li><a href="#returns">Повернення та обмін</a></li>'); }
  $$(".footer a").forEach((a) => { const h = FOOT[a.textContent.trim().replace(/\u00a0/g, " ")]; if (h) { a.setAttribute("href", h); if (/^http/.test(h)) { a.target = "_blank"; a.rel = "noopener"; } } });
  footPhone();
  { const b = $(".hmore__btn"), name = () => b.setAttribute("aria-label", phone.matches ? "Меню" : "Ще"); b.insertAdjacentHTML("beforeend", I.menu); name(); phone.addEventListener("change", name); } // phones: the menu button of the other pages instead of the dots
  $$("#journal .jcard").forEach((c) => { const t = c.textContent.replace(/\u00a0/g, " "), j = D.journal.find((x) => t.includes(x.title.replace(/\u00a0/g, " "))); if (j) c.setAttribute("href", "#article-" + j.id); });

  // ---------- Clicks ----------
  const goHash = (h) => { location.hash = h.slice(1); };
  document.addEventListener("click", (e) => {
    const t = e.target; if (!t.closest) return;
    if (t.closest(".hmore__btn") && phone.matches) { e.preventDefault(); e.stopPropagation(); menuSheet(); return; }
    if (t.closest(".seg--cat")) closeMega(true);
    const sup = t.closest(".hmore__menu a"); if (sup && sup === $(".hmore__menu a")) { e.preventDefault(); supportSheet(); return; }
    const story = t.closest("#stories .story"); if (story) { e.preventDefault(); stories($$("#stories .story").indexOf(story) % D.stories.length); return; }
    const hero = t.closest(".hero__cta"); if (hero) { e.preventDefault(); goHash(HERO[(+$("#heroCur").textContent || 1) - 1] || "#catalog"); return; }
  }, true);
  document.addEventListener("click", (e) => {
    const t = e.target; if (!t.closest || e.defaultPrevented) return;
    const a = t.closest("a[href]"); if (a && a.closest(".ks")) { if (a.getAttribute("href")[0] === "#") closeSheet(); return; }
    const ac = t.closest("[data-act]"); if (ac) { doAct(ac.dataset.act, ac); return; }
    if (t.closest("[data-add], [data-fav], .vp, button")) { const f = t.closest("[data-fav]"); if (f && f.getAttribute("aria-pressed") === "true") burst(f); if (f && route === "fav") setTimeout(() => { if (route === "fav") { app.innerHTML = fav(); after(); } }, 350);
      if (t.closest(".pcard") && t.closest(".kgo")) goCard(t.closest(".pcard")); return handleBtn(t); }
    if (a && a.getAttribute("href") !== "#") { if (a.getAttribute("href").startsWith("#product-")) morphFrom(a); return; }
    const pc = t.closest(".pcard"); if (pc) { e.preventDefault(); goCard(pc); return; }
    const go1 = t.closest("[data-go]"); if (go1) { e.preventDefault(); goHash(go1.dataset.go); return; }
    if (t.closest(".collab__preview")) { const i = $$("#collabList li").findIndex((l) => l.getAttribute("aria-selected") === "true"); morphFrom(t.closest(".collab__preview")); goHash("#product-" + D.collab[Math.max(0, i)].id); return; }
    if (t.closest(".bundle__name, .bitem, .bundle__thumbs")) { goHash("#product-" + D.bundle.id); return; }
    if (t.closest(".spot__media, .spot__name")) { goHash("#product-kimera-lip-gloss"); return; }
    if (a) { if (!route) { e.preventDefault(); if (a.closest(".header, .footer, .hero")) scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" }); } }
  });
  const morphFrom = (el) => { const im = [...el.querySelectorAll("img")].find((i) => getComputedStyle(i).opacity > .5 && i.offsetWidth > 60); morph = im ? im.closest(".pcard__media, .kpic, .collab__preview") || im : null; };
  const goCard = (c) => { const f = $("[data-fav]", c), id = f ? f.dataset.fav : ""; let p = byId.get(id); if (!p) { const ad = $("[data-add]", c); const q = ad && find(ad.dataset.add); p = q && q.p; } if (p) { morphFrom(c); goHash("#product-" + p.id); } };
  const burst = (b) => { if (calm.matches) return; const r = b.getBoundingClientRect(); for (let i = 0; i < 6; i++) { const s = document.createElement("i"); s.className = "kbst"; s.style.left = r.left + r.width / 2 + "px"; s.style.top = r.top + r.height / 2 + "px"; s.innerHTML = I.heart; B.append(s); const an = i / 6 * 6.283 + .4, d = 24 + (i % 2) * 12; s.animate([{ transform: "translate(-50%,-50%) scale(.2)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(an) * d}px), calc(-50% + ${Math.sin(an) * d}px)) scale(.55)`, opacity: 1, offset: .55 }, { transform: `translate(calc(-50% + ${Math.cos(an) * d * 1.3}px), calc(-50% + ${Math.sin(an) * d * 1.3 + 8}px)) scale(.1)`, opacity: 0 }], { duration: 700, easing: OUT }).finished.finally(() => s.remove()); } };
  const handleBtn = (t) => {
    const off = t.closest("[data-off]"); if (off) { const [g, v] = off.dataset.off.split("|"); cur.f[g] = cur.f[g].filter((x) => x !== v); paintList(1); return; }
    const qf = t.closest("[data-qf]"); if (qf) { const [g, v] = qf.dataset.qf.split("|"), a = (cur.f[g] ||= []); a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v); paintList(1); return; }
    const o = t.closest("[data-opt]"); if (o) { pv[pageP.id] = o.dataset.opt; justAdded = 0; $$("[data-opt]").forEach((x) => x.setAttribute("aria-checked", x === o)); const el = $("#pP"); el.innerHTML = priceHtml(pageP); paintAct(); return; }
    const q = t.closest("[data-q]"); if (q) { q.classList.add("is-on"); setTimeout(() => { st.quiz.push(q.dataset.q); save(); render("quiz"); jump(0); }, 260); return; }
    const tg = t.closest("[data-tag]"); if (tg) { jt = tg.dataset.tag; app.innerHTML = articles(); after(); } };
  const DO = {
    close: () => closeSheet(), menu: menuSheet, support: supportSheet, filters: filterSheet, sort: sortSheet, sizes: sizeSheet, notify: notifySheet,
    back: () => { if (stack.length > 1) history.back(); else location.hash = PARENT(route); },
    clear: () => { cur.f = {}; paintList(1); if (sheet && phone.matches) { sheet.p.__sync(); return; } if (sheet) { closeSheet(true); filterSheet(); } }, more: () => { cur.n += 24; paintList(); },
    ...mDo,
    search: () => (phone.matches ? $(".tabbar [data-search]") : $(".seg--search")).click(),
    needsize: () => { const o = $(".kopt"); o.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" }); if (!calm.matches) o.animate([{ transform: "none" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "none" }], { duration: 360, delay: 250, easing: EASE }); },
    buy: () => { const p = pageP; put(p.id, picked(p).v); fly(); K.nudge("cart"); justAdded = 1; if (!phone.matches) K.say(`«${p.name}» додано до кошика`, "cart"); paintAct(); },
    "q+": (b) => { if (bag[b.dataset.i].q >= 10) return snack("Понад 10 штук оформимо разом із тобою", "Написати", supportSheet); bag[b.dataset.i].q++; save(); repaintCart(); }, "q-": (b) => { const x = bag[b.dataset.i]; if (x.q < 2) return DO.del(b); x.q--; save(); repaintCart(); },
    del: (b) => { const i = +b.dataset.i, x = bag[i], li = b.closest(".kln"), done = () => { bag.splice(i, 1); save(); repaintCart(); snack(`«${byId.get(x.id).name}» прибрано`, "Повернути", () => { bag.splice(i, 0, x); save(); if (route === "bag") repaintCart(); }); };
      if (calm.matches || !li) return done(); li.animate([{ height: li.offsetHeight + "px", opacity: 1 }, { height: 0, opacity: 0 }], { duration: 260, easing: EASE }).finished.then(done, done); },
    relogin: () => { sentTo = ""; render(route); }, resend: () => { render(route); snack("Надіслали новий код"); },
    forget: () => openSheet({ title: "Видалити акаунт?", cls: "ks--s", html: "<p>Зникнуть контакти, адреса, історія замовлень, обране та beauty coins. Повернути їх не вийде</p>", foot: '<button type="button" class="kbar kbar--w" data-act="close">Залишити</button><button type="button" class="kbar" data-act="forgetok"><span>Видалити</span></button>' }),
    forgetok: () => { closeSheet(true); Object.assign(st, blank()); bag.length = 0; favs.clear(); store.set("favs", []); save(); to("account"); snack("Акаунт і дані видалено"); }, logout: () => { st.user = null; sentTo = ""; save(); to("account"); },
    quizback: () => { st.quiz.pop(); save(); render("quiz"); }, quizagain: () => { st.quiz = []; save(); render("quiz"); jump(0); },
    quizall: () => { quizPick(st.quiz).forEach((p) => put(p.id, p.variants ? p.variants[0].v : "")); st.promo = "QUIZ-10"; save(); location.hash = "bag"; }, promoq: () => { st.promo = "QUIZ-10"; save(); render("quiz"); snack("Промокод уже в кошику"); },
  };
  const doAct = (a, b) => { const [k, v] = a.split(/:(.*)/); if (k === "copy") { const ok = () => snack("Код скопійовано"); navigator.clipboard?.writeText(v).then(ok, () => snack("Затисни код, щоб скопіювати")); } else if (k === "repeat") { const a = getOrder(v).items, g = a.filter((x) => !gone(x)); g.forEach((x) => put(x.id, x.v, x.q)); location.hash = "bag"; if (g.length < a.length) setTimeout(() => snack("Дещо з того замовлення вже закінчилось"), 600); } else if (OD[k]) OD[k](v, b); else DO[k] && DO[k](b); };

  // ---------- Forms ----------
  document.addEventListener("submit", (e) => { const f = e.target, k = f.dataset.form; if (!k) return; e.preventDefault(); const v = Object.fromEntries(new FormData(f));
    if (k === "promo") { const c = v.code.trim().toUpperCase(), em = $("em", f); if (st.promo && c === st.promo) st.promo = ""; else { const m = promoErr(c); if (m) { em.textContent = m; return; } st.promo = c; } save(); repaintCart(); return; }
    if (k === "code") { if (!/^\d{4}$/.test(v.code)) { $("#codeE").textContent = "Потрібні 4 цифри"; return; } st.user = sentTo; st.form.mail = sentTo; sentTo = ""; save(); const p = stack[stack.length - 2]; if (route === "login" && p && /^checkout/.test(p.r)) history.back(); else if (route === "login") location.replace("#account"); else render(route); return; }
    if (k === "review") { const em = $("textarea", f).parentNode.querySelector("em"); if (!v.text.trim()) { em.textContent = "Напиши хоча б кілька слів"; return; } if (RULE.name(v.name)) return check(f); st.myRev.unshift({ id: f.dataset.id, author: v.name.trim(), text: v.text.trim(), stars: +v.stars, when: "Щойно" }); if (st.user) st.bal += 50; save(); location.replace("#reviews-" + f.dataset.id); snack(st.user ? "Дякуємо, 50 coins уже твої" : "Дякуємо за відгук"); return; }
    if (k === "return") return sendReturn(f, v);
    if (!check(f)) return;
    if (k === "track") { const d = (x) => (x || "").replace(/\D/g, ""), o = st.orders.find((q) => d(q.n) === d(v.n) && d((q.who || st.form).tel) === d(v.tel)); if (o) to("order-" + o.n); else $("#trE").textContent = "Не знайшли замовлення з таким номером і телефоном. Перевір лист-підтвердження або напиши нам"; return; }
    if (k === "ttn") { const o = getOrder(f.dataset.n); o.ret.ttn = v.ttn.trim(); o.ret.status = "way"; save(); render(route); snack("Дякуємо, чекаємо на посилку"); return; }
    if (k === "checkout") { v.nocall = !!v.nocall; v.news = !!v.news; }
    delete v.coins; delete v.gift; delete v.ship; delete v.pay; Object.assign(st.form, v); save();
    if (k === "login") { sentTo = v.mail.trim(); render(route); } else if (k === "notify") { st.subs.push(pageP.id); save(); closeSheet(); paintAct(); snack("Напишемо, щойно з’явиться"); }
    else if (k === "checkout") location.hash = "checkout-delivery"; else if (k === "checkout-delivery") location.hash = "checkout-payment"; else if (k === "checkout-payment") placeOrder(); else snack("Збережено"); });
  document.addEventListener("change", (e) => { const i = e.target; if (!i.closest || !i.closest("#coF")) return;
    if (i.name === "nocall" || i.name === "news") st.form[i.name] = i.checked; else if (i.name === "ship") { st.ship = i.value; $("#shipF").innerHTML = shipFields(); } else if (i.name === "pay") st.pay = i.value; else if (i.name === "coins") st.coins = i.checked; else if (i.name === "gift") st.gift = i.value; else { st.form[i.name] = i.value; const f = RULE[i.name], em = i.closest(".kf") && $("em", i.closest(".kf")); if (f && em) { const m = f(i.value); em.textContent = m; i.setAttribute("aria-invalid", !!m); } }
    save(); const s = $("#coS"); if (s) s.innerHTML = totals(sums()); paintAct(); });
  document.addEventListener("input", (e) => { const l = e.target.closest && e.target.closest(".kf"); if (l && $("em", l)) $("em", l).textContent = ""; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeSheet(); closeMega(true); } if (e.key === "Tab" && sheet) { const q = $$("a[href], button:not([disabled]), input:not([disabled])", sheet.p), f = q[0], l = q[q.length - 1]; if (e.shiftKey && (document.activeElement === f || document.activeElement === sheet.p)) { e.preventDefault(); l.focus(); } else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); } } });

  // ---------- Touch: second photo in a card, delete in the cart ----------
  { let c = null, x0 = 0, y0 = 0, dx = 0, on = 0;
    document.addEventListener("touchstart", (e) => { const t = e.target; if (!t.closest || e.touches.length > 1) return; c = t.closest(".kgrid .pcard__media") || (t.closest(".kcart .kln__in") && !t.closest(".kq") ? t.closest(".kln__in") : null); if (!c) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; on = 0; }, { passive: true });
    document.addEventListener("touchmove", (e) => { if (!c) return; dx = e.touches[0].clientX - x0; const dy = e.touches[0].clientY - y0; if (!on) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; if (Math.abs(dy) > Math.abs(dx)) { c = null; return; } on = 1; } if (e.cancelable) e.preventDefault(); if (c.matches(".kln__in")) c.style.transform = `translateX(${Math.min(0, Math.max(-140, dx + (c.__o || 0)))}px)`; }, { passive: false });
    document.addEventListener("touchend", () => { if (!c || !on) { c = null; return; } const el = c; c = null;
      if (el.matches(".kln__in")) { const o = dx + (el.__o || 0); if (o < -130) { el.style.transform = "translateX(-100%)"; DO.del($(".kln__del", el.parentNode)); return; } el.__o = o < -44 ? -88 : 0; el.style.transition = `transform 320ms ${OUT}`; el.style.transform = el.__o ? "translateX(-88px)" : ""; setTimeout(() => (el.style.transition = ""), 330); }
      else if (Math.abs(dx) > 28) { el.closest(".pcard").classList.toggle("is-alt"); noTap = performance.now(); } }); 
    let noTap = -1e4; document.addEventListener("click", (e) => { if (performance.now() - noTap < 350) { e.preventDefault(); e.stopPropagation(); } }, true); }

  K.setCart(count()); stack.length = 0; go(); if (route === null) route = "";
  window.__kgo = to;
}
