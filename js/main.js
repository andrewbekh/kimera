// Kimera home page behaviour: hero slider, carousels, cart, favourites, collab picker, reviews, newsletter.
// Sized copies for small places (2x the shown width): assets/_r/<w>/<path>. Made for: bundle thumbs 164, review cards 174, avatars 80
const R = (src, w) => (src && src.startsWith("assets/") ? `assets/_r/${w}/${src.slice(7)}` : src);

// One slider move, shared by the hero and broq (same code, only the sizes differ): the whole strip glides under the
// main frame's edge by as many slots as needed (the picked one included), new thumbs ride in from the right on the
// same motion, and the picked photo grows out of that edge at the same time (height leads, width follows); the photo
// being covered goes out of focus underneath. Nothing moves after it ends. Returns { finish }.
const REVEAL_K = .65; // picture reveal speed: base durations times this (base minus 35%)
const growInto = (o) => {
  const { box, strip, thumb, src, ms = 1000 } = o;
  const layer = document.createElement("div");
  layer.className = "hero__rise";
  const img = document.createElement("img"); img.src = src; img.alt = ""; layer.appendChild(img);
  if (o.decor) layer.appendChild(o.decor.cloneNode(true));
  box.appendChild(layer);
  const WIDTH_EASE = "cubic-bezier(.7,0,.3,1)";
  const gap = strip ? parseFloat(getComputedStyle(strip).columnGap) || 0 : 0;
  const live = o.tiles ? o.tiles() : [];
  const out = thumb ? live.slice(0, live.indexOf(thumb) + 1) : []; // these leave under the edge
  if (o.addNew) o.addNew(new Set(live.map(o.key)));
  const all = o.tiles ? o.tiles() : [];
  out.forEach((el) => el.classList.add("is-gone"));
  const D = out.reduce((w, el) => w + el.offsetWidth + gap, 0);
  const base = { duration: ms, fill: "both", direction: o.reverse ? "reverse" : "normal" }; // both: a move played back to its start holds there too
  const shift = all.map((el) => el.animate([{ transform: "translateX(0)" }, { transform: `translateX(${-D}px)` }], { ...base, easing: WIDTH_EASE }));
  const a = layer.animate([{ left: "100%" }, { left: "0%" }] /* (left, not width: at the end both edges sit on the slide's own edges, no subpixel shift) */, { ...base, easing: WIDTH_EASE }); // 1px bleed: the old photo never peeks out
  const h = layer.animate([{ height: (thumb ? (thumb.offsetHeight / box.offsetHeight) * 100 : o.h0) + "%" }, { height: "100%" }], { ...base, easing: "cubic-bezier(.5,0,.3,1)" }); // ends exactly on the slide's own box (a 2px larger end read as a blink)
  const under = o.under;
  const F = o.fade ?? .5; // how far the covered photo fades (broq's pieces on their wash go further, to .15)
  const c = under ? under.animate([{ filter: "blur(0px)", transform: "scale(1)", opacity: 1 }, { filter: "blur(12px)", transform: "scale(1.08)", opacity: (1 + F) / 2, offset: .5 }, { filter: "blur(32px)", transform: "scale(1.2)", opacity: F }],
    { ...base, easing: "cubic-bezier(.4,0,.6,1)" }) : null;
  let done = false;
  const end = () => {
    if (done) return; done = true;
    if (o.settle) { // hero: the real slide is switched on UNDER the layer, decoded and painted, then the layer goes
      o.onEnd();
      out.forEach((el) => el.isConnected && el.remove());
      shift.forEach((x) => x.cancel());
      c && c.cancel();
      const gone = () => requestAnimationFrame(() => requestAnimationFrame(() => layer.isConnected && layer.parentNode.removeChild(layer)));
      Promise.race([Promise.resolve(o.settle()).catch(() => {}), new Promise((r) => setTimeout(r, 600))]).then(gone);
      return; }
    layer.style.visibility = "hidden";
    o.onEnd();
    out.forEach((el) => el.isConnected && el.remove());
    shift.forEach((x) => x.cancel()); // the rest now sit exactly where the shift had put them
    layer.remove(); c && c.cancel();
  };
  a.finished.then(end, () => {});
  return { finish: () => { a.cancel(); h.cancel(); c && c.cancel(); end(); if (o.settle && layer.isConnected) layer.parentNode.removeChild(layer); }, anims: [a, h, ...(c ? [c] : []), ...shift] };
};
{
  const D = window.KIMERA;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uah = (n) => n.toLocaleString("uk-UA").replace(/\u202f|\u00a0/g, " ") + " ₴";
  const pad = (n) => `( ${n} )`;
  // calmOS: the visitor's own system setting; reduced: that, or phones while the switch in index.html keeps them still
  const calmOS = matchMedia("(prefers-reduced-motion: reduce)").matches, reduced = calmOS || document.documentElement.classList.contains("m-still");

  const KEY = new URLSearchParams(location.search).has("demo") ? "kimera-demo:" : "kimera:"; // show.html has a cart of its own
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch {} },
  };

  // ---------- Toast ----------
  const toast = $("#toast");
  let toastT;
  // The message appears right by what it is about: under "Корзина" / "Обране" in the menu (right edges level, 2px
  // below), or above the tab in the phone's bottom bar
  const anchorOf = (kind) => {
    const tab = $(`.tabbar a[aria-label="${kind === "fav" ? "Обране" : "Кошик"}"]`);
    if (tab && tab.offsetParent) return { el: tab, up: true };
    return { el: kind === "fav" ? $(".seg--fav") : $("#cartBtn"), up: false };
  };
  const say = (msg, kind = "cart") => {
    toast.textContent = msg;
    const { el, up } = anchorOf(kind);
    if (el) { const r = el.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      toast.style.right = "auto"; toast.style.left = Math.max(12, r.right - toast.offsetWidth) + "px";
      if (up) { toast.style.top = "auto"; toast.style.bottom = innerHeight - r.top + 2 + "px"; }
      else { toast.style.bottom = "auto"; toast.style.top = Math.max(0, r.bottom) + 2 + "px"; } }
    toast.classList.toggle("is-up", up);
    toast.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove("is-on"), 2200);
  };
  // a short move on the icon and a soft change of the number
  // Bag turn: the bag shows itself at three quarters and comes back. A small orthographic box model (11 wide, 5 deep,
  // 8.5 tall) is turned about its vertical axis and redrawn each frame: the front narrows, the side face grows out of
  // its right edge (1px of background between them), the back handle slides out from behind the front one. At rest
  // the drawing is pixel for pixel the original icon. One curve: soft start, short hold at the angle, long settle.
  const bagTurn = (svg) => {
    if (!svg || svg.__turn || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const NS = "http://www.w3.org/2000/svg", orig = [...svg.children];
    const bg = svg.closest(".tabbar") ? "#fff" : "var(--bg-white, #fff)";
    const mk = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); svg.appendChild(e); return e; };
    const hb = mk("path", { stroke: "currentColor", "stroke-width": 1, fill: "none" }), side = mk("path", { fill: "currentColor" }),
      front = mk("path", { fill: "currentColor" }), hf = mk("path", { stroke: "currentColor", "stroke-width": 1, fill: "none" }),
      slot = mk("path", { stroke: bg, "stroke-width": 1 });
    orig.forEach((e) => (e.style.visibility = "hidden")); svg.__turn = 1;
    const D = 5, A = 42 * Math.PI / 180, T = 1500, t0 = performance.now();
    const io = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), out = (t) => 1 - Math.pow(1 - t, 4);
    const ang = (t) => (t < .32 ? io(t / .32) : t < .44 ? 1 : 1 - io(Math.pow((t - .44) / .56, .7))) * A;
    const f = (now) => {
      const t = Math.min(1, (now - t0) / T), a = ang(t), c = Math.cos(a), s = Math.sin(a);
      const X = (x, z) => +(8 + (x - 8) * c + z * s).toFixed(3);
      const handle = (z) => { const l = X(5.5, z), r = X(10.5, z); return `M${l} 6V4.5A${((r - l) / 2).toFixed(3)} 2.5 0 0 1 ${r} 4.5V6`; };
      const x0 = X(2.5, 0), x1 = X(13.5, 0), x2 = X(13.5, D);
      front.setAttribute("d", `M${x0} 6H${x1}V14.5H${x0}Z`);
      const k = +(.7 * s).toFixed(3); // a little perspective: the far edge is shorter
      side.setAttribute("d", x2 - x1 > 1.02 ? `M${x1 + 1} 6L${x2} ${6 + k}V${14.5 - k}L${x1 + 1} 14.5Z` : "M0 0");
      hf.setAttribute("d", handle(0)); hb.setAttribute("d", handle(D)); hb.setAttribute("transform", `translate(0 ${k})`);
      slot.setAttribute("d", `M${X(5.5, 0)} 10.5H${X(10.5, 0)}`);
      if (t < 1) requestAnimationFrame(f);
      else { [hb, side, front, hf, slot].forEach((e) => e.remove()); orig.forEach((e) => (e.style.visibility = "")); svg.__turn = 0; }
    };
    requestAnimationFrame(f);
  };
  window.__bagTurn = bagTurn;
  const nudge = (kind) => {
    if (reducedMotion()) return;
    const ico = kind === "fav" ? [$(".seg--fav .ico"), $('.tabbar a[aria-label="Обране"] svg')] : [$("#cartBtn .ico"), $('.tabbar a[aria-label="Кошик"] svg')];
    if (kind !== "fav") ico.filter(Boolean).forEach(bagTurn); else ico.filter(Boolean).forEach((i) => i.animate(kind === "fav"
      ? [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(.92)" }, { transform: "scale(1)" }]
      : [{ transform: "translateY(0) rotate(0)" }, { transform: "translateY(-3px) rotate(-8deg)" }, { transform: "translateY(0) rotate(4deg)" }, { transform: "none" }],
      { duration: 1300, easing: "cubic-bezier(.45,0,.55,1)" }));
    if (!document.documentElement.classList.contains("m-still")) (kind === "fav" ? [$("#favCount"), $("#tabFav")] : [$("#cartCount"), $("#tabCart")]).filter(Boolean)
      .forEach((c) => c.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: "cubic-bezier(.33,0,.2,1)" }));
  };
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  // the bar itself answers: "до кошика +" turns into "додано" with a tick for 1.5s; price and width stay
  const OK = '<svg class="buy__ok" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="1" stroke-linecap="butt" stroke-linejoin="miter"/></svg>';
  const confirmBar = (b) => {
    if (!b || !b.classList.contains("buy") || b.classList.contains("is-sold")) return;
    clearTimeout(b.__okT);
    if (!b.classList.contains("is-added")) {
      const l = b.querySelector(":scope > .buy__l"), t = l && l.querySelector(".buy__to > span");
      if (l && t) { b.__was = [l.firstChild && l.firstChild.nodeType === 3 ? l.firstChild.nodeValue : null, t.textContent];
        if (l.firstChild && l.firstChild.nodeType === 3) l.firstChild.nodeValue = ""; l.insertAdjacentHTML("afterbegin", OK); t.textContent = "додано"; }
      b.classList.add("is-added");
    } else b.classList.remove("is-pop"), b.offsetWidth;
    b.classList.add("is-pop");
    b.__okT = setTimeout(() => {
      const l = b.querySelector(":scope > .buy__l"), t = l && l.querySelector(".buy__to > span");
      if (l && b.__was) { const ok = l.querySelector(".buy__ok"); ok && ok.remove();
        const tx = [...l.childNodes].find((n) => n.nodeType === 3); if (tx && b.__was[0] != null) tx.nodeValue = b.__was[0]; if (t) t.textContent = b.__was[1]; }
      b.classList.remove("is-added", "is-pop");
    }, 1500);
  };

  // ---------- Cart + favourites ----------
  let cart = store.get("cart", 0);
  const favs = new Set(store.get("favs", []));
  const paintCounts = () => {
    $("#cartCount").textContent = cart ? ` ( ${cart} )` : "";
    $("#tabCart").textContent = cart ? `( ${cart} )` : "";
    $("#favCount").textContent = favs.size ? ` ( ${favs.size} )` : "";
    $("#tabFav").textContent = favs.size ? `( ${favs.size} )` : "";
  };
  const addToCart = (name) => {
    if (window.KShop) cart = window.KShop.add(name); else cart += 1;
    store.set("cart", cart);
    paintCounts(); nudge("cart");
    say(`«${name}» додано до кошика`, "cart");
  };
  document.addEventListener("click", (e) => {
    const face = e.target.closest(".vpick__face");
    if (face) {
      // with a mouse the list is already open under the bar: a click on the bar adds the first volume, like any bar
      if (matchMedia("(hover: hover)").matches && face.dataset.first) { addToCart(face.dataset.first); confirmBar(face); if (e.detail > 0) face.blur(); return; }
      face.parentElement.classList.toggle("is-open"); if (e.detail > 0) face.blur(); return; }
    $$(".vpick.is-open").forEach((v) => { if (!v.contains(e.target)) v.classList.remove("is-open"); });
    const add = e.target.closest("[data-add]");
    if (add) { e.preventDefault(); addToCart(add.dataset.add); confirmBar(add);
      // a mouse click leaves no focus behind, so open pickers close as soon as the cursor goes (keyboard keeps it)
      if (e.detail > 0) { add.blur(); const vp = add.closest(".vpick"); if (vp) vp.classList.remove("is-open"); } }
    const fav = e.target.closest("[data-fav]");
    if (fav) {
      const id = fav.dataset.fav;
      favs.has(id) ? favs.delete(id) : favs.add(id);
      fav.setAttribute("aria-pressed", favs.has(id));
      store.set("favs", [...favs]);
      paintCounts(); nudge("fav");
      say(favs.has(id) ? "Додано в обране" : "Прибрано з обраного", "fav");
      if (!reducedMotion()) fav.animate([{ transform: "scale(1)", easing: "cubic-bezier(.45,0,.55,1)" }, { transform: "scale(1.16)", offset: .25, easing: "cubic-bezier(.45,0,.55,1)" }, { transform: "scale(1.03)", offset: .5, easing: "cubic-bezier(.45,0,.55,1)" }, { transform: "scale(1.1)", offset: .7, easing: "cubic-bezier(.45,0,.55,1)" }, { transform: "scale(1)" }], { duration: 1300, easing: "linear" });
    }
  });

  // ---------- Promo bar ----------
  const promo = $("#promo");
  const header = $("#header");
  const placeHeader = () => { header.style.top = promo.offsetHeight + "px"; };
  // the promo strip comes back on every visit: the cross hides it only until the page is reloaded
  $(".promo__close").addEventListener("click", () => { promo.classList.add("is-hidden"); placeHeader(); });
  placeHeader();
  addEventListener("resize", placeHeader);
  // Sticky header: appears once the big hero header has scrolled out of view
  let stuck = false;
  const onScroll = () => {
    const want = scrollY > promo.offsetHeight + 160;
    if (want === stuck) return;
    stuck = want;
    if (want) { header.classList.remove("is-leaving"); header.classList.add("is-stuck"); }
    else if (reduced) header.classList.remove("is-stuck");
    else {
      header.classList.add("is-leaving");
      setTimeout(() => { if (!stuck) header.classList.remove("is-stuck", "is-leaving"); }, 240);
    }
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- Hero slider ----------
  const slides = D.heroSlides;
  const hero = $("#hero");
  $("#heroSlides").innerHTML = slides.map((s, i) =>
    `<div class="hero__slide${i ? "" : " is-active"}" aria-hidden="${i ? "true" : "false"}"><img src="${esc(s.img)}" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>${s.video ? `<video class="hero__vid" src="${esc(s.video)}" poster="${esc(s.img)}" muted playsinline preload="auto" aria-hidden="true"></video><span class="hero__time t-body-xs" aria-hidden="true"></span>` : ""}</div>`).join("");
  $("#heroTotal").textContent = pad(slides.length);
  const slideEls = $$(".hero__slide");
  let cur = 0, timer, shown = 0, heroLabel = (i) => String(i + 1);
  // Endless back-and-forth order: 1 2 3 4 5 6 5 4 3 2 | 1 2 ...  pos is the place in that loop.
  const cyc = [...slides.keys(), ...[...slides.keys()].slice(1, -1).reverse()];
  const L = cyc.length;
  let pos = 0;
  // Photo change: the main frame is a mask; a 200%-wide strip holding the current and the next photo
  // slides one frame sideways inside it (same motion and curve as the reference), then the real slide
  // underneath is switched and the strip is dropped.
  const swapPhoto = (i, first) => {
    const setActive = () => slideEls.forEach((el, k) => { el.classList.toggle("is-active", k === i); el.setAttribute("aria-hidden", k !== i); });
    if (first || reduced || i === shown) { setActive(); shown = i; return; }
    const box = hero.querySelector(".hero__slides");
    box.querySelectorAll(".hero__swap").forEach((n) => box.removeChild(n));
    const dir = parseFloat(hero.style.getPropertyValue("--dx")) || 1;
    const a = esc(slides[shown].img), b = esc(slides[i].img);
    const layer = document.createElement("div");
    layer.className = "hero__swap";
    layer.innerHTML = `<div class="hero__swap-track ${dir > 0 ? "is-next" : "is-prev"}"><img src="${dir > 0 ? a : b}" alt=""><img src="${dir > 0 ? b : a}" alt=""></div>`;
    box.appendChild(layer);
    setActive();
    shown = i;
    const end = () => layer.isConnected && box.removeChild(layer);
    layer.firstChild.addEventListener("animationend", end);
    setTimeout(end, 900);
  };

  // Fixed layout: title, text and button are sized for the longest slide, so the number,
  // paginator and button never shift; only the copy itself changes.
  const fitHero = () => {
    const t = $("#heroTitle"), d = $("#heroDesc"), c = $("#heroCta"), btn = c.parentElement;
    const keep = [t.textContent, d.textContent, c.textContent];
    [t, d].forEach((el) => (el.style.minHeight = ""));
    btn.style.minWidth = ""; hero.style.removeProperty("--desc-h");
    let ht = 0, hd = 0, wb = 0;
    slides.forEach((s) => {
      t.textContent = s.title; d.textContent = s.text; c.textContent = s.cta;
      ht = Math.max(ht, t.offsetHeight); hd = Math.max(hd, d.offsetHeight); wb = Math.max(wb, btn.offsetWidth);
    });
    [t.textContent, d.textContent, c.textContent] = keep;
    t.style.minHeight = ht + "px"; d.style.minHeight = hd + "px";
    hero.style.setProperty("--desc-h", hd + "px"); // desktop: the button stays put, title-to-text stays 12px
    if (!desk.matches) btn.style.minWidth = wb + "px"; // desktop: the button hugs its own label
  };
  // Thumbnails behave like an endless conveyor: kept ones glide to their new slot, the one that
  // became the main photo slips out, and a new one slides in from the side, one after another (FLIP).
  const tbox = $("#heroThumbs");
  // Is the photo light where the number sits (top-left corner)? Black number on light photos, white on dark.
  const tones = new Map();
  const tone = (src) => {
    if (!tones.has(src)) tones.set(src, new Promise((ok) => {
      const im = new Image();
      // decoded off the main thread first (and from the small copy where there is one), then a tiny read
      im.onload = () => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => {
        try {
          const c = document.createElement("canvas"); c.width = 8; c.height = 4;
          const x = c.getContext("2d", { willReadFrequently: true });
          x.drawImage(im, 0, 0, im.naturalWidth * 0.22, im.naturalHeight * 0.08, 0, 0, 8, 4); // just the corner under the number
          const d = x.getImageData(0, 0, 8, 4).data; let l = 0;
          for (let n = 0; n < d.length; n += 4) l += 0.2126 * d[n] + 0.7152 * d[n + 1] + 0.0722 * d[n + 2];
          ok(l / (d.length / 4) > 140);
        } catch { ok(false); }
      });
      im.onerror = () => ok(false);
      im.src = /assets\/broq\/(?!sm\/|md\/)/.test(src) ? src.replace("assets/broq/", "assets/broq/sm/") : src;
    }));
    return tones.get(src);
  };
  const mkThumb = (q) => {
    const k = cyc[q], b = document.createElement("button");
    b.className = "thumb"; b.dataset.i = k; b.dataset.p = q; b.setAttribute("aria-label", `Слайд ${k + 1}: ${slides[k].title}`);
    b.innerHTML = `<img src="${esc(slides[k].img)}" alt=""><span>${pad(k + 1)}</span>`;
    tone(slides[k].img).then((light) => b.classList.toggle("is-light", light));
    return b;
  };
  const EASE = "cubic-bezier(.76,0,.24,1)"; // reference curve
  const conveyor = (want, instant) => {
    const dir = parseFloat(hero.style.getPropertyValue("--dx")) || 1;
    const live = $$(".thumb", tbox).filter((el) => !el.classList.contains("is-gone"));
    const old = new Map(live.map((el) => [+el.dataset.p, el]));
    const br = tbox.getBoundingClientRect();
    const before = new Map(live.map((el) => [+el.dataset.p, el.getBoundingClientRect()]));
    if (instant) { tbox.replaceChildren(...want.map(mkThumb)); return; }
    old.forEach((el, k) => {
      if (want.includes(k)) return;
      const r = before.get(k);
      el.classList.add("is-gone");
      Object.assign(el.style, { position: "absolute", left: r.left - br.left + "px", top: r.top - br.top + "px",
        transition: `transform 650ms ${EASE}, opacity 250ms ease`, pointerEvents: "none" });
      requestAnimationFrame(() => { el.style.transform = `translateX(${dir * -60}px) scale(.92)`; el.style.opacity = 0; });
      setTimeout(() => el.isConnected && tbox.removeChild(el), 680);
    });
    const els = want.map((k) => old.get(k) || mkThumb(k));
    els.forEach((el) => tbox.appendChild(el));
    els.forEach((el, n) => {
      const k = +el.dataset.p, was = before.get(k), now = el.getBoundingClientRect();
      el.style.transition = "none";
      if (was) el.style.transform = `translateX(${was.left - now.left}px)`;
      else { el.style.transform = `translateX(${dir * 80}px)`; el.style.opacity = 0; }
      el.getBoundingClientRect();
      const delay = (was ? 0 : 60) + n * 30;
      el.style.transition = `transform 650ms ${EASE} ${delay}ms, opacity 250ms ease ${delay}ms`;
      el.style.transform = ""; el.style.opacity = "";
    });
  };
  const thumbsFor = (p) => slides.slice(1).map((_, k) => (p + k + 1) % L); // loop positions
  const desk = matchMedia("(min-width: 768px)");
  // Frame 381 keyframes (1440 layout): the strip slot closes 150 -> 100 -> 50 -> 5 -> 0 while the photo
  // grows from the main frame's right edge; its height leads (220 -> 370 -> 453 -> 600 -> 640 of 640)
  // and its width follows (0 -> 84 -> 225 -> 398 -> 418 of 418).
  let rising = null;
  const RISE_MS = 1000, VID_LEAD = 2000;
  // One continuous move, whatever thumb was picked: the whole strip glides left under the main photo's
  // edge by as many slots as needed (the picked one included), new thumbs ride in from the right on the
  // same motion, and the picked photo grows out of that edge at the same time. Nothing moves after it ends.
  const rise = (thumb, i) => {
    if (rising) rising.finish();
    const box = hero.querySelector(".hero__slides");
    rising = growInto({ box, strip: tbox, thumb, src: slides[i].img, ms: RISE_MS, decor: slideEls[i].querySelector(".hero__time"),
      tiles: () => $$(".thumb", tbox).filter((el) => !el.classList.contains("is-gone")),
      addNew: (have) => thumbsFor(pos).forEach((q) => { if (!have.has(q)) tbox.appendChild(mkThumb(q)); }),
      key: (el) => +el.dataset.p,
      under: slideEls[shown], // the whole slide: the clip's last frame and its poster never show apart
      settle: () => { const im = slideEls[i].querySelector("img"); return im && im.decode ? im.decode() : null; },
      onEnd: () => { rising = null;
        slideEls.forEach((el, k) => { el.style.transition = "none"; el.classList.toggle("is-active", k === i); el.setAttribute("aria-hidden", k !== i); });
        shown = i;
        box.getBoundingClientRect();
        slideEls.forEach((el) => (el.style.transition = ""));
        if (vidOf(i) && cur === i) { startVid(i); restart(); } } }); // the clip starts on the poster frame the layer showed
  };
  // Text swap moves with the photos: one 1s move on the slider's curve. The old copy slides 48px the way
  // the photos go and fades out (first ~45%), the text is swapped while invisible, the new copy slides in
  // from the other side and settles exactly when the photo stops. Lines follow each other by 50ms.
  // The button box and the counter brackets stay put; only their text moves. Fast clicks restart cleanly.
  let textAnims = [], textTimer = 0;
  const swapText = (apply) => {
    const dir = parseFloat(hero.style.getPropertyValue("--dx")) || 1, D = 48 * dir;
    const els = ["#heroTitle", "#heroDesc", "#heroCta"].map((q) => $(q)), num = $("#heroCur");
    textAnims.forEach((x) => x.cancel()); clearTimeout(textTimer);
    const OUT = 450, IN = 550, step = 50; // a light staircase; the last line lands with the photo at 1s
    textAnims = els.map((el, k) => el.animate([{ transform: "translateX(0)", opacity: 1 }, { transform: `translateX(${-D / 2.4}px)`, opacity: 0 }],
      { duration: OUT - step * 2, delay: k * step, easing: "cubic-bezier(.7,0,1,.6)", fill: "forwards" }));
    const ni = () => num.firstElementChild || num; // the digit slides inside a mask between the brackets
    textAnims.push(ni().animate([{ transform: "translateX(0)" }, { transform: `translateX(${-110 * dir}%)` }], { duration: OUT, easing: "cubic-bezier(.7,0,1,.6)", fill: "forwards" }));
    const xti = hero.querySelector(".hero__xtime .xt-i"); // the video time leaves and comes with the counter, one move
    if (xti) textAnims.push(xti.animate([{ transform: "translateX(0)" }, { transform: `translateX(${-110 * dir}%)` }], { duration: OUT, easing: "cubic-bezier(.7,0,1,.6)", fill: "forwards" }));
    textTimer = setTimeout(() => {
      textAnims.forEach((x) => x.cancel());
      apply();
      textAnims = els.map((el, k) => el.animate([{ transform: `translateX(${D}px)`, opacity: 0 }, { transform: "translateX(0)", opacity: 1 }],
        { duration: IN - step * 2, delay: k * step, easing: "cubic-bezier(0,.4,.3,1)", fill: "backwards" }));
      textAnims.push(ni().animate([{ transform: `translateX(${110 * dir}%)` }, { transform: "translateX(0)" }], { duration: IN, easing: "cubic-bezier(0,.4,.3,1)", fill: "backwards" }));
      if (xti) { const xt = xti.closest(".hero__xtime"), t = left(cur); xt.classList.toggle("is-on", !!t); if (t) { xt.dataset.t = t; xti.innerHTML = digits(t); }
        textAnims.push(xti.animate([{ transform: `translateX(${110 * dir}%)` }, { transform: "translateX(0)" }], { duration: IN, easing: "cubic-bezier(0,.4,.3,1)", fill: "backwards" })); }
    }, OUT);
  };
  const render = (i, first, keepPhoto) => {
    const s = slides[i];
    const apply = () => {
      $("#heroCur").innerHTML = `<span class="hero__num-i" data-i="${i}">${heroLabel(i)}</span>`;
      $("#heroTitle").textContent = s.title;
      $("#heroDesc").textContent = s.text;
      $("#heroCta").textContent = s.cta;
      hero.classList.remove("is-changing");
    };
    if (first || reduced) apply();
    else swapText(apply);
    // Desktop: the chosen photo leaves the strip and grows into the main frame (Figma Frame 381)
    const from = !first && !reduced && desk.matches && $$(".thumb", tbox).find((el) => +el.dataset.p === pos && !el.classList.contains("is-gone"));
    if (from) rise(from, i);
    else if (!keepPhoto) swapPhoto(i, first);
    // Desktop: next three slides as numbered thumbnails (Home (Desktop) 2635:3830), swapped with a staggered fade
    if (!from) conveyor(thumbsFor(pos), first || reduced);
  };
  const go = (p, dir) => {
    if (!desk.matches) return pull.go(dir < 0 ? -1 : 1);
    hero.style.setProperty("--dx", dir || 1);
    const was = cur; pos = ((p % L) + L) % L; cur = cyc[pos]; render(cur);
    if (was !== cur) stopVid(was);
    if (!(rising && vidOf(cur))) startVid(cur); else { const v = vidOf(cur); v.pause(); v.currentTime = 0; } // (a rising clip starts when it lands)
    restart();
  };
  // Video slides: the clip plays from its start whenever its slide comes in, and the next change starts
  // exactly RISE_MS before the clip ends (length read from the file), so the clip is still moving during the
  // change and finishes with it. A clip that hasn't loaded or won't play leaves the slide on the photo timer.
  const vidOf = (i) => { const v = slideEls[i] && slideEls[i].querySelector("video"); return v && v.classList.contains("is-ready") ? v : null; };
  slideEls.forEach((el) => { const v = el.querySelector("video"); if (!v) return;
    const ok = () => { if (isFinite(v.duration) && v.duration > RISE_MS / 1000 + .5) v.classList.add("is-ready"); };
    v.addEventListener("loadeddata", ok); v.addEventListener("error", () => v.classList.remove("is-ready")); if (v.readyState >= 2) ok(); });
  let vidPlaying = -1;
  const startVid = (i) => {
    const v = vidOf(i); if (!v) return;
    v.currentTime = 0; vidPlaying = i;
    if (document.documentElement.classList.contains("is-intro")) return; // first frame stays still during the intro
    v.play().catch(() => v.classList.remove("is-ready"));
  };
  // (superseded below: the counter keeps the slide number, the time sits inside the video's picture)
  // Video slide: the counter shows the time left until the slide changes, "( 01:58 )", read from the clip itself
  // (it stops when the clip pauses and reaches 00:00 as the change starts); until the length is known, the number
  // stays. Digits are tabular, so the brackets never twitch; the per-second change has no animation.
  const left = (i) => { const v = vidOf(i); if (!v || !isFinite(v.duration)) return null;
    const sec = Math.max(0, Math.ceil(v.duration - (vidPlaying === i ? v.currentTime : 0))); /* time to the clip's end */ return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0"); };
  // "( 1 )" stays the slide number; the time left "( 00:05 )" stands inside the video's picture, top left corner,
  // and moves and is cut with it. Each digit has its own cell (same width), so nothing twitches and zeros stay plain.
  const digits = (t) => t.split("").map((c) => (c === ":" ? ":" : `<i>${c}</i>`)).join("");
  const cells = (t) => "(\u00a0" + digits(t) + "\u00a0)"; // in brackets with air, like the counter
  // desktop: the time stands OUTSIDE the picture, plain black, on the line of "( 1 )" (it lives in the same row,
  // so the baseline is the layout's, never measured), its right edge 12px from the big photo's left edge
  const xt = document.createElement("span"); xt.className = "hero__xtime"; xt.setAttribute("aria-hidden", "true");
  xt.innerHTML = '(\u00a0<span class="xt-m"><span class="xt-i"></span></span>\u00a0)'; const xi = xt.querySelector(".xt-i");
  const cnt = hero.querySelector(".hero__count"); cnt && cnt.appendChild(xt);
  const placeXt = () => { const sl = hero.querySelector(".hero__slides"); if (!cnt || !sl) return; const was = cnt.style.translate;
    cnt.style.setProperty("--tx", (sl.getBoundingClientRect().left - cnt.getBoundingClientRect().left - 12).toFixed(2) + "px"); };
  addEventListener("resize", placeXt); addEventListener("load", placeXt); addEventListener("intro:done", placeXt); placeXt();
  setInterval(() => { slideEls.forEach((el, i) => { const tm = el.querySelector(".hero__time"); if (!tm) return;
    const t = left(i); tm.style.visibility = t ? "" : "hidden"; if (t && tm.dataset.t !== t) { tm.dataset.t = t; tm.innerHTML = cells(t); }
    if (i === cur && !desk.matches) timeTone(el, tm); });
    const t = left(cur); xt.classList.toggle("is-on", !!t && !hero.classList.contains("is-changing")); if (t && xt.dataset.t !== t) { xt.dataset.t = t; xi.innerHTML = digits(t); } }, 200);
  // the time inverts what lies under it (difference blend, pixel by pixel); on mid greys an inversion is grey too, so there
  // the picture under the letters is measured and the time turns plain black or white (dark -> white, light -> black)
  const tcv = document.createElement("canvas"); tcv.width = 24; tcv.height = 8; const tcx = tcv.getContext("2d", { willReadFrequently: true });
  const timeTone = (el, tm) => { const v = el.querySelector("video.is-ready") || el.querySelector("img"); if (!v || !tcx) return;
    try { const W = v.videoWidth || v.naturalWidth, H = v.videoHeight || v.naturalHeight, bw = el.clientWidth, bh = el.clientHeight; if (!W || !bw) return;
      const k = Math.max(bw / W, bh / H), ox = (W * k - bw) / 2, oy = (H * k - bh) / 2; // object-fit: cover
      const r = tm.getBoundingClientRect(), br = el.getBoundingClientRect();
      tcx.drawImage(v, (r.left - br.left + ox) / k, (r.top - br.top + oy) / k, r.width / k, r.height / k, 0, 0, 24, 8);
      const d = tcx.getImageData(0, 0, 24, 8).data; let L = 0; for (let q = 0; q < d.length; q += 4) L += .2126 * d[q] + .7152 * d[q + 1] + .0722 * d[q + 2]; L /= d.length / 4; let V = 0; for (let q = 0; q < d.length; q += 4) { const y = .2126 * d[q] + .7152 * d[q + 1] + .0722 * d[q + 2] - L; V += y * y; } V = Math.sqrt(V / (d.length / 4));
      const mid = V < 38; /* an even patch: plain black or white by its brightness; light and dark mixed: the per-pixel inversion */ tm.classList.toggle("is-solid", mid); tm.style.color = mid ? (L >= 128 ? "#000" : "#fff") : ""; } catch (e) {} };
  const baseY = (el) => { const m = document.createElement("span"); m.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline;padding:0;margin:0";
    el.prepend(m); const y = m.getBoundingClientRect().top; m.parentNode.removeChild(m); return y; };
  let baseDirty = false;
  const alignBase = () => { return; /* the baseline lift is cancelled: text, "( 1 )" and the time stay where they were */ const tx = hero.querySelector(".hero__text"), sl = hero.querySelector(".hero__slides"); if (!tx || !sl) return;
    if (scrollY > 2) { baseDirty = true; return; } // the text column is sticky: measured only at the top, where it rests
    baseDirty = false;
    const mv = ["#heroTitle", "#heroDesc", ".hero__text .hero__cta"].map((q) => $(q)).filter(Boolean); // only these rise; the "( 1 )" counter stays where it was
    mv.forEach((el) => { el.style.transition = "none"; el.style.translate = ""; }); hero.style.removeProperty("--time-top"); // (no transition: it measured the old place)
    const tr0 = tbox.style.translate; tbox.style.translate = ""; // measured at rest, never from a strip moved by the scroll
    if (!desk.matches || document.documentElement.classList.contains("is-intro")) { tbox.style.translate = tr0; mv.forEach((el) => (el.style.transition = "")); return; }
    const th = $$(".thumb", tbox).find((el) => !el.classList.contains("is-gone")), num = th && th.querySelector("span"), title = $("#heroTitle"); if (!num || !title) { tbox.style.translate = tr0; mv.forEach((el) => (el.style.transition = "")); return; }
    const B = baseY(num), d = B - baseY(title); tbox.style.translate = tr0;
    mv.forEach((el) => (el.style.translate = `0 ${d.toFixed(2)}px`)); tx.getBoundingClientRect(); mv.forEach((el) => (el.style.transition = ""));
    const tm = slideEls.map((el) => el.querySelector(".hero__time")).find(Boolean);
    if (tm) { const was = tm.style.visibility; tm.style.visibility = "hidden"; const off = baseY(tm) - tm.getBoundingClientRect().top; tm.style.visibility = was;
      hero.style.setProperty("--time-top", (B - sl.getBoundingClientRect().top - off).toFixed(2) + "px"); } };
  addEventListener("intro:done", () => requestAnimationFrame(alignBase)); addEventListener("scroll", () => { if (baseDirty && scrollY <= 2) { clearTimeout(alignBase.s); alignBase.s = setTimeout(alignBase, 80); } }, { passive: true }); addEventListener("resize", () => { clearTimeout(alignBase.t); alignBase.t = setTimeout(alignBase, 120); });
  document.fonts && document.fonts.ready.then(alignBase); addEventListener("load", alignBase);
  // the strip of small slides: on scroll it stops 12px under the menu and waits there while the big photo goes up;
  // once their bottoms meet it goes on with the big photo. A pure function of the scroll (no smoothing), on 'translate'
  // (its own transform centres it)
  { const hd = $("#header"), sl = hero.querySelector(".hero__slides"); let sr = 0;
    const stick = () => { sr = 0; if (!desk.matches) { tbox.style.translate = ""; return; }
      tbox.style.translate = ""; const r = tbox.getBoundingClientRect(), s = sl.getBoundingClientRect(), top = Math.max(0, hd ? hd.getBoundingClientRect().bottom : 0) + 2;
      const y = Math.min(Math.max(0, top - r.top), Math.max(0, s.bottom - r.bottom)); tbox.style.translate = y ? `0 ${y.toFixed(2)}px` : ""; };
    if (window.ScrollTimeline) { // smooth: the whole path is one scroll-driven animation on the compositor, no frame lag
      const Z = 64, ease = (n) => (n >= Z ? n : n <= -Z ? 0 : (n + Z) * (n + Z) / (4 * Z)); let an = null, rt = 0;
      const build = () => { rt = 0; if (an) { an.cancel(); an = null; } tbox.style.translate = "";
        if (!desk.matches || document.documentElement.classList.contains("is-intro")) return;
        const sc = document.documentElement, max = sc.scrollHeight - innerHeight; if (max <= 0) return;
        const r = tbox.getBoundingClientRect(), sb = sl.getBoundingClientRect().bottom + scrollY, r0 = r.top + scrollY, h = r.height;
        const T = (hd ? hd.offsetHeight + (parseFloat(getComputedStyle(hd).top) || 0) : 0) + 2; // 2px under the menu
        const s0 = r0 - T, D = sb - r0 - h; if (D <= 0 || s0 + D + Z >= max) return;
        const off = (y) => { const n = s0 - y, m = s0 + D - y; let o = Math.min(Math.max(y - s0, 0), D);
          if (n > -Z && n < Z) o += ease(n) - Math.max(n, 0); // brakes on the last 64px before it stops (as Kimera)
          if (m > -Z && m < Z) o -= ease(m) - Math.max(m, 0); // and sets off just as softly with the big photo
          return Math.min(Math.max(o, 0), D); };
        const kf = [], a0 = Math.max(0, s0 - Z), a1 = s0 + D + Z;
        kf.push({ offset: 0, translate: "0 0px" });
        for (let i = 0; i <= 96; i++) { const y = a0 + (a1 - a0) * i / 96; kf.push({ offset: y / max, translate: `0 ${off(y).toFixed(2)}px` }); }
        kf.push({ offset: 1, translate: `0 ${D.toFixed(2)}px` });
        an = tbox.animate(kf, { timeline: new ScrollTimeline({ source: sc, axis: "block" }), fill: "both", easing: "linear" }); };
      const later = () => { if (!rt) rt = setTimeout(build, 150); };
      addEventListener("resize", later); addEventListener("intro:done", later); addEventListener("load", later);
      new ResizeObserver(later).observe(document.body); later();
    } else { addEventListener("scroll", () => { if (!sr) sr = requestAnimationFrame(stick); }, { passive: true }); addEventListener("resize", stick); } }
  const stopVid = (i) => { const v = slideEls[i] && slideEls[i].querySelector("video"); if (v) setTimeout(() => { if (cur !== i) { v.pause(); v.currentTime = 0; } }, RISE_MS + 50); };
  addEventListener("intro:done", () => { const v = vidOf(cur); if (v) { v.currentTime = 0; v.play().catch(() => {}); restart(); } });
  const restart = () => {
    clearInterval(timer); clearTimeout(timer); if (calmOS) return;
    const v = vidOf(cur);
    if (v && document.documentElement.classList.contains("is-intro")) return; // waits for intro:done
    if (v) return; // a video slide is watched by the clip itself (vidWatch below): it changes at 00:02, always
    else timer = setInterval(() => go(pos + 1, 1), 6000);
  };
  hero.addEventListener("click", (e) => {
    const t = e.target.closest(".thumb");
    if (t) return go(+t.dataset.p, 1);
  });
  // the cursor on the banner holds the slide; the clip never freezes: it loops from its start (seamless clip) and its
  // time left starts again with it; off the banner the slide changes as usual
  // (a video slide never waits for the cursor: it changes at 00:02 with or without it; picture slides still hold)
  hero.addEventListener("mouseenter", () => { if (vidOf(cur)) return; clearInterval(timer); clearTimeout(timer); });
  hero.addEventListener("mouseleave", () => { if (vidOf(cur)) return; restart(); });
  // video slide: the change is tied to the clip's own time (not a timeout counted once): when 2s are left, or at once
  // if that moment was missed (loading, a background tab), and 'ended' as a safety net
  let vidFired = null;
  const vidCheck = () => { const v = vidOf(cur); if (!v || calmOS || document.documentElement.classList.contains("is-intro")) return;
    if (vidFired === v) return; if (!isFinite(v.duration) || v.paused && !v.ended) return;
    if (v.ended || v.duration - v.currentTime <= VID_LEAD / 1000) { vidFired = v; go(pos + 1, 1); } };
  setInterval(vidCheck, 100);
  slideEls.forEach((el) => { const v = el.querySelector("video"); if (!v) return; v.loop = false;
    v.addEventListener("timeupdate", vidCheck); v.addEventListener("ended", vidCheck); v.addEventListener("play", () => { if (v.currentTime < VID_LEAD / 1000 + .5 && vidFired === v) vidFired = null; }); });
  hero.tabIndex = 0;
  hero.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") go(pos + 1, 1); if (e.key === "ArrowLeft") go(pos - 1, -1); });
  // Trackpad: a horizontal two-finger swipe changes the slide (one step per gesture)
  let wx = 0, wlock = false, wt;
  hero.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    clearTimeout(wt); wt = setTimeout(() => { wx = 0; wlock = false; }, 220);
    if (wlock) return;
    wx += e.deltaX;
    if (Math.abs(wx) > 50) { wlock = true; go(pos + (wx > 0 ? 1 : -1), wx > 0 ? 1 : -1); wx = 0; }
  }, { passive: false });
  let sx = null;
  hero.addEventListener("pointerdown", (e) => { sx = e.clientX; });
  hero.addEventListener("pointerup", (e) => { if (desk.matches && sx !== null && Math.abs(e.clientX - sx) > 40) go(pos + (e.clientX < sx ? 1 : -1), e.clientX < sx ? 1 : -1); sx = null; });
  // ---------- Phones: the next slide stands small at the right edge with its number and grows into the whole picture ----------
  // The same move as the photos of the product page (app.js, gal/pull): t = 0 the small picture, t = 1 the whole one; the one
  // after it slides in during the last three quarters. It runs by itself, by a tap on the small picture, or under the finger.
  const pull = (() => {
    const box = hero.querySelector(".hero__slides"), n = slides.length, S0 = 80 / 390, next = (i) => (i + 1) % n, prev = (i) => (i + n - 1) % n;
    const mkL = () => { const l = document.createElement("div"), num = document.createElement("span"); l.className = "hero__pl"; num.className = "hero__pn"; l.setAttribute("aria-hidden", "true"); num.setAttribute("aria-hidden", "true"); box.append(l, num); return { l, num, key: "" }; };
    const A = mkL(), B = mkL(), nx = document.createElement("button"); nx.type = "button"; nx.className = "hero__nx"; nx.setAttribute("aria-label", "Наступний слайд"); hero.append(nx);
    // The slide under the growing one goes out of focus and pales, as on desktop (growInto: 12px halfway, 32px and half as strong at the
    // end, scale 1.2). The blur is painted once, from tiny copies, and only fades in: no live filter on a big picture
    const U = document.createElement("div"), veil = document.createElement("i"), soft = [document.createElement("canvas"), document.createElement("canvas")]; U.className = "hero__pu"; U.setAttribute("aria-hidden", "true"); U.append(...soft, veil); box.prepend(U); let softKey = "";
    const cover = (x, src, w, h) => { const a = src.videoWidth || src.naturalWidth, b = src.videoHeight || src.naturalHeight; if (!a) return false; const k = Math.max(W / a, H / b); x.drawImage(src, (a - W / k) / 2, (b - H / k) / 2, W / k, H / k, 0, 0, w, h); return true; };
    const size = (w, h, src) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); if (src) c.getContext("2d").drawImage(src, 0, 0, c.width, c.height); return c; };
    const blurOf = (i) => { const v = vidOf(i), film = v && v.classList.contains("is-ready") && v.readyState > 1, src = film ? v : slideEls[i].querySelector("img"), key = i + ":" + W + "x" + H; if (!film && softKey === key) return; softKey = "";
      const w = W * .4, h = H * .4; let c = size(w, h); if (!src || !W || !cover(c.getContext("2d"), src, c.width, c.height)) { soft.forEach((o) => (o.width = 1)); return; }
      const steps = [20, 52].map((f) => { while (c.width > W / f * 2) c = size(c.width / 2, c.height / 2, c); return (c = size(W / f, H / f, c)); }); // 20 and 52px a dot: about 12 and 32px of blur
      steps.forEach((s, k) => { while (s.width * 2 < w) s = size(s.width * 2, s.height * 2, s); soft[k].width = Math.round(w); soft[k].height = Math.round(h); const x = soft[k].getContext("2d"); x.drawImage(s, 0, 0, soft[k].width, soft[k].height); x.fillStyle = "rgba(0,0,0,.12)"; x.fillRect(0, 0, soft[k].width, soft[k].height); });
      if (!film) softKey = key; };
    const zoom = (t) => (t > 0 ? `scale(${(1 + .16 * Math.min(t, .5) + .24 * Math.max(0, t - .5)).toFixed(4)})` : "");
    const defocus = () => { const b = mode > 0 ? from : to, on = from !== to && t > 0, z = on ? zoom(t) : ""; slideEls.forEach((el, k) => (el.style.transform = k === b ? z : "")); U.style.visibility = on ? "visible" : "hidden"; U.style.transform = z;
      soft[0].style.opacity = Math.min(1, t * 2).toFixed(3); soft[1].style.opacity = Math.max(0, t * 2 - 1).toFixed(3); veil.style.opacity = (t * .5).toFixed(3); };
    // black or white number: by the part of the picture that shows under it in the small frame
    const spot = new Map(), light = (i) => { if (!spot.has(i)) spot.set(i, new Promise((ok) => { const im = new Image(); im.onload = () => { try { const c = document.createElement("canvas"); c.width = 40; c.height = 64; const x = c.getContext("2d", { willReadFrequently: true }); if (!W) { W = box.clientWidth; H = box.clientHeight; } cover(x, im, 40, 64); const d = x.getImageData(3, 2, 14, 9).data; let l = 0; for (let k = 0; k < d.length; k += 4) l += .2126 * d[k] + .7152 * d[k + 1] + .0722 * d[k + 2]; ok(l / (d.length / 4) > 140); } catch { ok(false); } }; im.onerror = () => ok(false); im.src = slides[i].img; })); return spot.get(i); };
    const fill = (q, i, frame) => { const key = i + (frame ? "v" : ""); if (q.key === key && !frame) return; q.key = key; let pic = null; const v = frame && vidOf(i);
      if (v && v.videoWidth) { pic = document.createElement("canvas"); pic.width = v.videoWidth; pic.height = v.videoHeight; pic.getContext("2d").drawImage(v, 0, 0); } // a film goes away as the frame it stopped on
      else { pic = new Image(); pic.alt = ""; pic.src = slides[i].img; }
      q.l.replaceChildren(pic); q.num.textContent = `(\u00a0${i + 1}\u00a0)`; q.num.classList.remove("is-light"); light(i).then((is) => { if (q.key === key) q.num.classList.toggle("is-light", is); }); };
    // The words belong to their picture: for the time of a move the real ones step aside for two copies. T.old lies on the covered
    // slide (goes out of focus and fades with it), T.new inside the growing picture (scaled and cut by the same box)
    const real = hero.querySelector(".hero__text"), T = { old: null, new: null };
    const copy = (i, name) => { const c = real.cloneNode(true), s = slides[i]; c.querySelector(".hero__logo").remove(); c.querySelector(".hero__cta").remove(); if (name === "new") c.querySelector(".hero__count").remove(); else c.querySelector("#heroCur").textContent = i + 1; // the new number is the one of the small picture
      c.querySelector("#heroTitle").textContent = s.title; c.querySelector("#heroDesc").textContent = s.text; c.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id")); c.querySelectorAll("[style]").forEach((e) => (e.style.opacity = ""));
      if (window.__nbspIn) window.__nbspIn(c); const w = document.createElement("div"); w.className = "hero__pt hero__pt--" + name; w.setAttribute("aria-hidden", "true"); w.inert = true; w.append(c); T[name] && T[name].remove(); T[name] = w; box.append(w); };
    const words = [$("#heroTitle"), $("#heroDesc"), hero.querySelector(".hero__text .hero__count")], label = $("#heroCta"); // the white button stays where it is, only its words change
    let said = 0, t = 0, from = 0, to = 0, mode = 1, raf = 0, done = null, W = 0, H = 0;
    const say = (i) => { if (said === i) return; said = i; const s = slides[i]; words[0].textContent = s.title; words[1].textContent = s.text; $("#heroCta").textContent = s.cta; $("#heroCur").innerHTML = `<span class="hero__num-i" data-i="${i}">${heroLabel(i)}</span>`; };
    const draw = () => { const s = S0 + (1 - S0) * t, v = Math.max(0, (t - .25) / .75), w = W * S0, y = H / 2 - H * S0 / 2;
      A.l.style.transform = t >= 1 ? "none" : `scale(${s.toFixed(4)})`; A.num.style.transform = `translate(${(W - W * s + 6 + 6 * t).toFixed(1)}px, ${(y + 5).toFixed(1)}px)`; A.num.style.color = t > 0 && A.num.classList.contains("is-light") ? `rgb(${Array(3).fill(Math.round(255 * Math.min(1, t * 2.5)))})` : ""; // the number rides along its line to its place
      B.l.style.visibility = B.num.style.visibility = v ? "visible" : "hidden"; B.l.style.transform = `translateX(${(w * (1 - v)).toFixed(1)}px) scale(${S0})`; B.num.style.transform = `translate(${(W - w * v + 6).toFixed(1)}px, ${(y + 5).toFixed(1)}px)`;
      const a = mode > 0 ? from : to, b = mode > 0 ? to : from; on = from !== to; words.forEach((e) => (e.style.opacity = on ? 0 : "")); say(!on ? cur : t < .5 ? a : b); label.style.opacity = on ? Math.min(1, Math.max(0, Math.abs(t - .5) - .05) / .2).toFixed(3) : ""; if (!on) { for (const k in T) if (T[k]) { T[k].remove(); T[k] = null; } }
      else { const g = Math.min(1, t / .55), O = T.old.style, N = T.new.style; O.visibility = g < 1 ? "visible" : "hidden"; O.opacity = (1 - g).toFixed(3); O.filter = g > 0 && g < 1 ? `blur(${(12 * g).toFixed(2)}px)` : "none"; O.transform = zoom(t);
        N.opacity = Math.min(1, Math.max(0, t - .03) / .3).toFixed(3); N.transform = A.l.style.transform; }
      xt.style.opacity = !on ? "" : vidOf(t < .5 ? a : b) ? Math.max(0, 1 - 6 * Math.min(t, 1 - t)).toFixed(3) : 0; defocus(); }; // the time stands over the small picture and leaves before it grows there
    const base = (i) => { slideEls.forEach((el, k) => { el.classList.toggle("is-active", k === i); el.setAttribute("aria-hidden", k !== i); }); shown = i; };
    const rest = () => { if (desk.matches) return; W = box.clientWidth; H = box.clientHeight; from = to = cur; mode = 1; t = 0; base(cur); if (!vidOf(cur)) { const i = cur, im = slideEls[i].querySelector("img"); im.decode && im.decode().then(() => cur === i && from === to && blurOf(i), () => {}); } fill(A, next(cur)); fill(B, next(next(cur))); draw(); };
    // dir 1: the small picture grows over the slide; dir -1: the slide shrinks back into the small picture and shows the one before
    const open = (dir) => { W = box.clientWidth; H = box.clientHeight; mode = dir; from = cur; to = dir > 0 ? next(cur) : prev(cur); copy(dir > 0 ? from : to, "old"); copy(dir > 0 ? to : from, "new"); if (dir > 0) { blurOf(cur); base(cur); fill(A, to); fill(B, next(to)); t = 0; } else { blurOf(to); fill(A, cur, true); fill(B, next(cur)); t = 1; draw(); base(to); } draw(); };
    const run = (goal, ms, ease, end) => { const t0 = performance.now(), a = t; cancelAnimationFrame(raf); done = end;
      const step = (now) => { const k = ms ? Math.min(1, Math.max(0, now - t0) / ms) : 1; t = a + (goal - a) * ease(k); draw(); if (k < 1) raf = requestAnimationFrame(step); else finish(); }; done.goal = goal; raf = requestAnimationFrame(step); };
    const finish = () => { if (!done) return; cancelAnimationFrame(raf); raf = 0; const d = done; done = null; t = d.goal; draw(); d(); };
    const inOut = (k) => (k < .5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2), out = (k) => 1 - (1 - k) ** 3;
    const land = (ms, ease) => { const dir = mode, was = cur; clearInterval(timer); clearTimeout(timer); cur = pos = to; stopVid(was); if (dir < 0) startVid(cur); else { const v = vidOf(cur); if (v) { v.pause(); v.currentTime = 0; } }
      run(dir > 0 ? 1 : 0, calmOS ? 0 : ms, ease, () => { base(cur); if (dir > 0) startVid(cur); restart(); const i = cur, im = slideEls[i].querySelector("img"); // the picture under the grown one is painted before that one goes
        const off = () => { if (cur === i && !done && !drag) rest(); }; im.complete && !im.decode ? off() : im.decode().then(off, off); }); };
    let drag = null;
    const go = (dir) => { if (drag) return; finish(); open(dir); land(900, inOut); };
    nx.addEventListener("click", () => go(1));
    hero.addEventListener("touchstart", (e) => { if (desk.matches || e.touches.length > 1) return; const p = e.touches[0]; drag = null; hero.__t = { x: p.clientX, y: p.clientY, at: performance.now(), v: 0, lx: p.clientX }; }, { passive: true });
    hero.addEventListener("touchmove", (e) => { const s = hero.__t; if (!s || desk.matches) return; const p = e.touches[0], dx = p.clientX - s.x, dy = p.clientY - s.y;
      if (!drag) { if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return; if (Math.abs(dy) >= Math.abs(dx)) { hero.__t = null; return; } finish(); clearInterval(timer); clearTimeout(timer); drag = { dir: 0 }; }
      if (e.cancelable) e.preventDefault(); const dir = dx < 0 ? 1 : -1, now = performance.now(); if (dir !== drag.dir) { drag.dir = dir; open(dir); }
      s.v = .7 * (p.clientX - s.lx) / Math.max(1, now - s.at) + .3 * s.v; s.at = now; s.lx = p.clientX; const d = Math.min(1, Math.abs(dx) / (W * .8)); t = dir > 0 ? d : 1 - d; draw(); }, { passive: false });
    const up = () => { hero.__t && (hero.__t.end = performance.now()); const s = hero.__t; hero.__t = null; if (!drag) return; drag = null; const d = mode > 0 ? t : 1 - t, fast = s && s.end - s.at < 80 && -s.v * mode > .3;
      if (d > .3 || fast) return land(Math.max(260, 620 * (1 - d)), out); run(mode > 0 ? 0 : 1, 300, out, () => { rest(); restart(); }); };
    hero.addEventListener("touchend", up); hero.addEventListener("touchcancel", up);
    new ResizeObserver(() => { if (desk.matches) return; W = box.clientWidth; H = box.clientHeight; draw(); }).observe(box);
    desk.addEventListener("change", () => { finish(); if (desk.matches) { pos = cur; [...words, label].forEach((e) => (e.style.opacity = "")); base(cur); conveyor(thumbsFor(pos), true); } else rest(); });
    return { go, rest };
  })();
  render(0, true); pull.rest();
  fitHero();
  // ---------- First-visit intro (desktop, Figma 2692:5811) ----------
  // The page opens as a tall white menu with a huge wordmark under it. The wordmark shrinks into its
  // corner, the main photo opens up from the middle, and the menu folds up into its 32px row, so the
  // last frame is exactly the normal hero.
  (() => {
    const H = document.documentElement;
    // the page appears from the empty background, softly out of a blur (phones: the whole first screen)
    const reveal = (els, dur) => { H.classList.remove("pre-intro");
      return Promise.all(els.filter(Boolean).map((el) => el.animate([{ opacity: 0, filter: "blur(14px)" }, { opacity: 1, filter: "blur(0px)" }], { duration: dur, easing: "cubic-bezier(.33,0,.2,1)" }).finished.catch(() => {}))); };
    const ready = () => { const im = hero.querySelector(".hero__slides img");
      const wait = Promise.all([document.fonts ? document.fonts.ready : 0, im && im.decode ? im.decode().catch(() => {}) : 0]);
      return Promise.race([wait, new Promise((r) => setTimeout(r, 2200))]); };
    if (!location.hash) { const b = H.style.scrollBehavior; H.style.scrollBehavior = "auto"; scrollTo({ top: 0, left: 0, behavior: "instant" }); H.style.scrollBehavior = b; }
    if (reduced || location.hash) { H.classList.remove("pre-intro"); return; }
    if (!matchMedia("(min-width: 768px)").matches) { ready().then(() => reveal([$(".promo"), $("#header"), hero], 800)); return; }
    const header = $("#header"), logo = $(".hero__logo"), box = hero.querySelector(".hero__slides");
    if (!header || !logo || !box) { H.classList.remove("pre-intro"); return; }
    document.documentElement.classList.add("is-intro");
    const EASE = "cubic-bezier(.7,0,.3,1)";
    const HOLD = 1000, MOVE = 1300; // still frame, then one move
    const vw = innerWidth, vh = innerHeight;
    const lr = logo.getBoundingClientRect(), hr = header.getBoundingClientRect();
    const ratio = lr.height / lr.width;
    // Big wordmark: full width (12px each side), but never taller than the room under the menu row
    const bigW = Math.min(vw - 2 * lr.left, (vh - hr.bottom - 24 - 12) / ratio);
    const tall = Math.max(hr.height, vh - hr.top - bigW * ratio - 24); // menu reaches down to 12px above the big wordmark
    // Keep every label and icon where it sits in the 32px row, at the bottom of the tall white segments
    const segs = $$(".seg", header), kept = [];
    segs.forEach((seg) => {
      const sr = seg.getBoundingClientRect();
      [...seg.children].forEach((c) => {
        if (c.classList.contains("hmore__menu")) return;
        const cr = c.getBoundingClientRect();
        kept.push([c, c.style.marginBottom]);
        c.style.marginBottom = sr.bottom - cr.bottom + "px";
      });
      kept.push([seg, seg.style.cssText]);
      seg.style.alignItems = "flex-end"; seg.style.paddingBottom = "0"; seg.style.height = "auto"; seg.style.alignSelf = "stretch";
    });
    const T = { duration: MOVE, delay: HOLD, easing: EASE, fill: "both" };
    const drop = (w) => `calc(${w}px * -1.64 / 368.6)`; // baseline stays on the photo's bottom edge
    const anims = [
      // menu and wordmark start and stop together, same curve: the gap between them opens up
      header.animate([{ height: tall + "px", marginBottom: hr.height - tall + "px" }, { height: hr.height + "px", marginBottom: "0px" }], T),
      logo.animate([{ width: bigW + "px", bottom: drop(bigW) }, { width: lr.width + "px", bottom: drop(lr.width) }], { ...T, duration: Math.round(MOVE * .88) }), // a touch quicker than the photos: it gets out of the video's way // width, not scale: the letters stay sharp
      // the photos grow in that opening space, from the middle
      box.animate([{ clipPath: "inset(50% 0 50% 0)" }, { clipPath: "inset(0% 0 0% 0)" }], T),
      tbox.animate([{ clipPath: "inset(50% 0 50% 0)" }, { clipPath: "inset(0% 0 0% 0)" }], T),
    ];
    // The left copy (number, title, text, button) is seen only through the same opening between the
    // menu's bottom edge and the wordmark's top, so it is uncovered as they part.
    const menuBottom = hr.top + tall, bigTop = lr.bottom - bigW * ratio;
    const copy = [hero.querySelector(".hero__copy"), hero.querySelector(".hero__count")].filter(Boolean);
    copy.forEach((el) => {
      const r = el.getBoundingClientRect();
      const top = Math.min(r.height, Math.max(0, menuBottom - r.top)), bottom = Math.max(r.height - top, r.bottom - (bigTop - 12)); // fully shut while still, on any window height (the button peeked out)
      anims.push(el.animate([{ clipPath: `inset(${top}px 0 ${bottom}px 0)` }, { clipPath: "inset(0px 0 0px 0)" }], T));
    });
    // held on the first frame until the font, the wordmark and the first photo are ready; then the tall menu and the
    // big wordmark come out of a soft blur, wait a second (HOLD) and part
    anims.forEach((a) => a.pause());
    ready().then(() => reveal([$(".promo"), header, logo], 900)).then(() => anims.forEach((a) => a.play()));
    Promise.all(anims.map((a) => a.finished)).then(() => {
      kept.forEach(([el, v]) => (el === el.closest(".seg") && el.classList.contains("seg") ? (el.style.cssText = v) : (el.style.marginBottom = v)));
      anims.forEach((a) => a.cancel());
      $$(".hero__copy > *, .hero__count", hero).forEach((el) => (el.style.animation = "none")); // already shown: no second entrance
      document.documentElement.classList.remove("is-intro");
      dispatchEvent(new Event("intro:done"));
    });
  })();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fitHero);
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(fitHero, 150); });
  startVid(cur); restart();
  slideEls.forEach((el, k) => { const v = el.querySelector("video"); if (v) v.addEventListener("loadeddata", () => { if (k === cur && v.paused && v.classList.contains("is-ready")) { startVid(k); restart(); } }); });

  window.__hot = '<svg class="hot" viewBox="0 0 16 16" aria-hidden="true"><g class="hot__o"><path d="M7 0C7.500 3.500 12.500 5.500 12.500 10.500 12.500 14 10 16 7 16 4 16 1.500 14 1.500 10.500 1.500 8 3 6.800 3.500 4.500L5.400 6.600C6.700 5 7.300 3 7 0Z"/></g><path class="hot__i" d="M7.200 8.200C7.600 10 9.700 10.700 9.700 12.800 9.700 14.200 8.500 15 7 15 5.500 15 4.300 14.200 4.300 12.800 4.300 11.200 6.700 10.500 7.200 8.200Z"/><path class="hot__s" d="M14.200-.500 14.900 1.800 17.200 2.500 14.900 3.200 14.200 5.500 13.500 3.200 11.200 2.500 13.500 1.800Z"/></svg>'; // the burning flame: search on phones, the sale tile, the phone menu

  // ---------- Living unicode ornaments (₊✩‧₊˚౨ৎ˚ ♡ 彡) ----------
  // Every ornament glyph gets its own little move (stars turn, pluses and dots blink, the heart beats,
  // the bow wiggles), each on its own uneven loop, so most of the time everything is still and now and
  // then something sparkles here or there. Glyphs are inline-blocks, so the text never shifts; they only
  // play while on screen. Text swapped in later (slider copy) is picked up too.
  (() => {
    const KIND = { "✩": "spin", "☆": "spin", "⊹": "spin", "₊": "blink", "‧": "blink", "˚": "blink", "♡": "beat", "౨": "wiggle", "ৎ": "wiggle", "彡": "shimmer" };
    const RE = /[✩☆⊹₊‧˚♡౨ৎ彡]/;
    let n = 0;
    const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("is-live", e.isIntersecting))) : null;
    const wrap = (root) => {
      if (!root || !root.isConnected) return;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: (t) => (RE.test(t.data) && !t.parentElement.closest(".dc, script, style, svg, input, textarea, title") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
      });
      const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach((t) => {
        const frag = document.createDocumentFragment();
        let run = ""; // plain text stays one text node (the non-breaking-space pass needs whole words)
        for (const ch of t.data) {
          if (!KIND[ch]) { run += ch; continue; }
          if (run) { frag.append(run); run = ""; }
          const k = n++, el = document.createElement("span");
          el.className = `dc dc--${KIND[ch]}`; el.textContent = ch; el.setAttribute("aria-hidden", "true");
          // uneven loops: 4.3s to 11.2s, started at different points
          const dur = 4.3 + ((k * 37) % 70) / 10;
          el.style.setProperty("--dur", dur + "s");
          el.style.setProperty("--delay", -((k * 2.9) % dur).toFixed(2) + "s");
          frag.append(el); io && io.observe(el);
        }
        if (run) frag.append(run);
        t.replaceWith(frag);
      });
    };
    wrap(document.body);
    new MutationObserver((ms) => ms.forEach((mu) => mu.addedNodes.forEach((nd) => {
      if (nd.nodeType === 3 && RE.test(nd.data) && !nd.parentElement?.closest(".dc")) wrap(nd.parentElement);
      else if (nd.nodeType === 1 && !nd.classList.contains("dc") && RE.test(nd.textContent)) wrap(nd);
    }))).observe(document.body, { childList: true, subtree: true });
  })();

  // ---------- Black button hover (Figma 2692:5834): label wrapped, arrow added ----------
  $$(".hero__cta, a.btn--primary.btn--sm, #newsForm button[type=submit]").forEach((b) => {
    const toEdge = !!b.closest(".catalog-promo__inner"); // the catalog button grows all the way to 12px before the screen edge
    b.classList.add("btn-grow");
    // grows to 1.5x its width, but never past the screen edge (12px margin) or into a neighbour on its right
    b.addEventListener("pointerenter", () => {
      const r = b.getBoundingClientRect(); let room = document.documentElement.clientWidth - 12 - r.right;
      const nx = b.nextElementSibling; if (nx) { const q = nx.getBoundingClientRect(); if (q.left >= r.right && Math.abs(q.top - r.top) < r.height) room = Math.min(room, q.left - 2 - r.right); }
      // full-width buttons keep their width (they fill their container): only the arrow shows, inside on the right
      if (toEdge) { b.style.setProperty("--gx", Math.max(0, Math.round(document.documentElement.clientWidth - 12 - r.right)) + "px"); return; }
      b.style.setProperty("--gx", b.classList.contains("btn--full") ? "0px" : Math.max(24, Math.min(r.width * 0.5, room)) + "px");
    });
    if (!b.querySelector(".grow__t")) {
      const t = b.querySelector(".hero__cta-t") || document.createElement("span");
      if (!t.parentNode) { t.append(...b.childNodes); b.appendChild(t); }
      t.classList.add("grow__t");
    }
    b.insertAdjacentHTML("beforeend", '<svg class="grow__arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M5.5 3.5 10 8l-4.5 4.5" stroke="currentColor" stroke-width="1" stroke-linecap="butt" stroke-linejoin="miter"/></svg>');
  });

  // ---------- Travelling logo (desktop) ----------
  // The big Kimera wordmark scrolls up with the page until it reaches the middle of the screen and waits
  // there. The next block that actually reaches into the logo's column pushes it up from 12px below,
  // until it leaves the screen. Below that block a new one scrolls in from the bottom and does the same.
  (() => {
    const heroLogo = $(".hero__logo");
    const wide = matchMedia("(min-width: 768px)");
    if (!heroLogo) return;
    const GAP = 12;
    const layer = document.createElement("div");
    layer.className = "flogo"; layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    let segs = [], marks = [], X = 0, W = 0, H = 0;
    // Does this element paint anything (picture, text, fill or border)?
    const paints = (el) => {
      if (/^(IMG|SVG|VIDEO|CANVAS|PICTURE|INPUT|BUTTON)$/i.test(el.tagName)) return true;
      for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return true;
      const cs = getComputedStyle(el);
      if (cs.backgroundImage !== "none") return true;
      if (!/rgba\(.*,\s*0\)|transparent/.test(cs.backgroundColor)) return true;
      return parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderBottomWidth) > 0;
    };
    // Page box from layout offsets, so the reveal-on-scroll lift (translateY) does not skew it
    const box = (el, sy) => {
      if (!(el instanceof HTMLElement)) { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top + sy, bottom: b.bottom + sy, width: b.width, height: b.height }; }
      if (!el.offsetParent) return null;
      let x = 0, y = 0;
      for (let n = el; n; n = n.offsetParent) { x += n.offsetLeft - (n !== el ? n.scrollLeft : 0); y += n.offsetTop; }
      return { left: x, right: x + el.offsetWidth, top: y, bottom: y + el.offsetHeight, width: el.offsetWidth, height: el.offsetHeight };
    };
    const measure = () => {
      if (document.body.classList.contains("is-app")) return; // an inner page is open: nothing to measure
      if (document.documentElement.classList.contains("is-intro")) return;
      document.documentElement.classList.add("measuring"); // pinned blocks measured at their place in the flow
      try { measure0(); } finally { document.documentElement.classList.remove("measuring"); }
    };
    const measure0 = () => {
      heroLogo.style.visibility = "";
      if (!wide.matches) { layer.replaceChildren(); segs = []; return; }
      const r = heroLogo.getBoundingClientRect(), sy = scrollY;
      X = r.left; W = r.width; H = r.height;
      // Everything below the hero that reaches into the logo's column, as page-y spans
      const spans = [];
      $$("main > section:not(.hero), main ~ *").forEach((sec) => {
        [sec, ...sec.querySelectorAll("*")].forEach((el) => {
          if (el.closest(".flogo") || el.closest(".about__content")) return; // the About copy gets out of its way (pushed down under it)
          const b = box(el, sy);
          if (!b || !b.width || !b.height || b.right < X - GAP || b.left > X + W + GAP) return;
          if (getComputedStyle(el).visibility === "hidden" || !paints(el)) return;
          spans.push([b.top, b.bottom]);
        });
      });
      // the About copy is pushed down under the wordmark (see --push): it counts as one block from the photo's top
      // to where the copy ends once pushed, so the next wordmark still starts after it
      { const am = $(".about__media"), ac = $(".about__content");
        if (am && ac && desk.matches) { const m = box(am, sy), c = box(ac, sy), push = parseFloat(getComputedStyle(ac).getPropertyValue("--push")) || 0;
          const st = box($(".about__stats"), sy); if (m && c) spans.push([m.top + 1, Math.max(c.bottom, (st ? st.bottom - push : c.top) + H + 13.5)]); } }
      spans.sort((a, b) => a[0] - b[0]);
      const blocks = [];
      spans.forEach(([t, b]) => {
        const last = blocks[blocks.length - 1];
        if (last && t < last[1] + H + 2 * GAP) last[1] = Math.max(last[1], b); // no room for the logo between them
        else blocks.push([t, b]);
      });
      // A segment: where the logo starts in the page, and the block top that pushes it
      // Only one wordmark on screen at a time: the next one may enter at the bottom edge only once the
      // previous one has gone fully under the menu. Where it can, it starts level with a button in the
      // page (its bottom on the button's bottom), so it reads as part of that block.
      const vh = innerHeight, menu = ($("#header")?.offsetHeight || 32);
      // the page's own end (the footer's bottom), never scrollHeight: the tracks below would keep the old height alive
      const end = Math.max(0, ...$$("main, main ~ *").filter((el) => !el.classList.contains("flogo") && getComputedStyle(el).position !== "absolute" && getComputedStyle(el).position !== "fixed").map((el) => (box(el, sy) || { bottom: 0 }).bottom));
      const btns = $$("main .btn, main ~ * .btn").map((el) => box(el, sy)).filter(Boolean).sort((p, q) => p.bottom - q.bottom);
      const quiz = $(".quiz") && box($(".quiz"), sy);
      const pics = $$("main > section:not(.hero) img").map((el) => box(el, sy)).filter((x) => x && x.width >= 150 && x.height >= 150).sort((p, q) => p.bottom - q.bottom);
      // The hero one: baseline exactly on the main photo's bottom edge
      if (!window.K_TOP_SET) { const g = $("#kimeraLogo"); const p = g && g.querySelector("path"); window.K_TOP_SET = 1; try { window.K_TOP = p ? p.getBBox().y : 0; } catch { window.K_TOP = 0; } }
      const K_TOP = window.K_TOP || 0;
      const heroTop = $(".hero__slides").getBoundingClientRect().bottom + sy + W * 1.64 / 368.6 - H;
      segs = [[heroTop, blocks[0] ? blocks[0][0] : end]];
      blocks.forEach(([, b], k) => {
        const e = blocks[k + 1] ? blocks[k + 1][0] : end;
        const prev = segs[segs.length - 1];
        const gone = prev[1] - GAP - menu + vh; // page y at the bottom edge once the previous one is under the menu
        // Normally it waits until the previous one is gone, then starts level with the next button
        // (its bottom on the button's bottom). Right under the quiz photo it sits 12px below the picture.
        let a = Math.max(b + GAP, gone);
        // Beside the loyalty card: it waits with the K's top on the card's top edge, then sticks mid-screen and
        // rides down the empty left column until the next block pushes it up at 12px
        const ly = $(".loyalty");
        if (ly && desk.matches && innerWidth > 1180) { const r = box(ly, sy);
          if (r && r.top >= b && r.top < e && r.left > X + W) { const stop = r.top - H * K_TOP / 80.1; if (stop >= a) { segs.push([stop, e]); return; } } } // waits there aligned, then rides on down the empty column
        if (quiz && Math.abs(quiz.bottom - b) < 2) a = b + GAP;
        else {
          // It waits on the bottom edge of the next photo in frame (letters' baseline on the photo's bottom),
          // or, with no photo there, level with the next button
          const drop = W * 1.64 / 368.6;
          // (a photo just beside the block counts even if the previous wordmark is still leaving)
          const pic = pics.find((x) => x.bottom + drop - H >= b + GAP && x.bottom + drop - H >= a - 400 && x.bottom <= e - GAP && x.left > X + W);
          const btn = btns.find((x) => x.bottom + drop - H >= a && x.bottom <= e - GAP);
          if (pic) a = pic.bottom + drop - H; else if (btn) a = btn.bottom + drop - H; // baseline on the button's bottom edge
          // the catalog promo row: one shared bottom line. The letters' baseline sits on the button's bottom edge
          // (the sentence's baseline is put on the same line in fitPromo)
          const pb = $(".catalog-promo .btn"), pr = $(".catalog-promo__inner");
          if (pb && pr && desk.matches) { const row = box(pr, sy), bb = box(pb, sy);
            if (row && bb && row.top >= b && row.bottom <= e) a = bb.bottom + drop - H; }
        }
        // About block: the logo waits at the top, the K's top edge exactly on the photo's top edge
        const am = $(".about__media");
        if (am && desk.matches) { const r = box(am, sy);
          if (r && r.top >= b && r.top < e) { const stop = r.top - H * K_TOP / 80.1; $(".about").style.setProperty("--logo-h", (H * (80.1 - K_TOP) / 80.1) + "px"); { const ab = $(".about"), ac = $(".about__content"); ab.style.setProperty("--lh", H + "px"); if (ac) ab.style.setProperty("--txt-h", ac.offsetHeight + "px");
              // the first line's capital tops sit exactly on the photo's top edge (measured from the real font)
              const st = $(".about__stats p"); if (st) { const cs = getComputedStyle(st), cx = document.createElement("canvas").getContext("2d"); cx.font = `${cs.fontSize} ${cs.fontFamily}`;
                const m = cx.measureText("5"), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
                const fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent; ab.style.setProperty("--capfix", ((lh - fa - fd) / 2 + fa - m.actualBoundingBoxAscent) + "px"); } };
            // the one from under the quiz photo rides on down and comes to rest here (track ends exactly at it)
            segs.push([Math.min(a, stop), stop + H + GAP]); return; } }
        if (e - GAP - a >= H) segs.push([a, e]);
      });
      // Each wordmark lives in a track (page coordinates) and is position: sticky inside it, so the
      // browser itself moves it with the scroll: no lag, no jitter. Track bottom = 12px above the block.
      marks = segs.map((_, k) => marks[k] || Object.assign(document.createElement("div"), {
        className: "flogo__track", innerHTML: '<div class="flogo__mark"><svg class="logo" viewBox="0 0 368.6 80.1"><use href="#kimeraLogo"/></svg></div>' }));
      segs = segs.filter(([a]) => a + H <= end); // a track never reaches past the footer
      segs.forEach(([a, e], k) => Object.assign(marks[k].style, { top: a + "px", height: Math.min(end - a, Math.max(H, e - GAP - a)) + "px", left: X + "px", width: W + "px" }));
      layer.style.setProperty("--mid", `calc(50vh - ${H / 2}px)`);
      layer.replaceChildren(...marks.slice(0, segs.length));
      heroLogo.style.visibility = "hidden";
      // broq: while its block is pinned, the wordmark resting on its label rides inside the block (same pixels)
      const cl = $(".collab__label"), co = $("#collab");
      if (cl && co) { const lt = box(cl, sy).top; let best = null, bd = 1e9;
        segs.forEach(([a2, e2], k) => { const d = Math.abs(a2 + Math.max(H, e2 - GAP - a2) - lt); if (d < bd) { bd = d; best = marks[k]; } });
        window.__collabMark = bd < 40 ? best : null;
        co.style.setProperty("--logo-w", W + "px"); co.style.setProperty("--logo-hh", H + "px");
        const st = $(".collab__stage"); co.style.setProperty("--stage-h", st.offsetHeight + "px");
        window.dispatchEvent(new Event("scroll")); }
    };
    let mt; const remeasure = () => { clearTimeout(mt); mt = setTimeout(measure, 120); };
    addEventListener("resize", remeasure);
    new ResizeObserver(remeasure).observe(document.body);
    addEventListener("load", measure);
    addEventListener("intro:done", measure);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(measure);
    setTimeout(measure, 1600); // after the reveal animations have settled
  })();

  // ---------- Product spotlight: glints on the chrome ----------
  // A fixed, looping score (not random) that feels alive: glints of different sizes on the light spots
  // of the ball, uneven gaps, sometimes two at once. Each glint is the Kids App sparkle, a bit quicker.
  const glintsOver = (media, score) => {
    if (!media || reduced) return;
    const STAR = '<svg viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="13" fill="#fff" opacity=".85" filter="url(#sparkGlow)"/><path d="M45 8C46.6 36 54 43.4 82 45 54 46.6 46.6 54 45 82 43.4 54 36 46.6 8 45 36 43.4 43.4 36 45 8Z" fill="#fff"/></svg>';
    // [start ms, x %, y %, size % of the photo, turn deg]
    // The score, written the way it is talked about: each beat is one glint (or two, the second
    // starting a moment later), then an empty pause in seconds from the end of the beat to the next one.
    // Glint: [x %, y %, size % of the photo (all 16.3% = original 90px box +18%), turn deg, start delay inside the beat in ms]
    const BEATS = score || [
      { glints: [[85, 40, 20.38, 0]], pause: 0.5 },                     // 1 right edge, large
      { glints: [[45, 22, 20.38, 20]], pause: 1.8 },                     // 2 top highlight, medium
      { glints: [[12, 52, 20.38, 10], [60, 65, 20.38, 35, 80]], pause: 0.72 },  // 3 left edge small + tiny on the lid seam
      { glints: [[38, 27, 20.38, 5]], pause: 0.4 },                     // 4 top highlight left, large
      { glints: [[82, 52, 20.38, 25], [30, 72, 20.38, 40, 140]], pause: 2.54 }, // 5 right side small + lower left medium
      { glints: [[88, 32, 20.38, 15]], pause: 0.5 },                     // 6 right edge higher, small
      { glints: [[35, 64, 20.38, 0], [75, 62, 20.38, 30, 70]], pause: 1.2 },  // 7 lid seam left + lid seam right
      { glints: [[45, 20, 20.38, 12]], pause: 1.0 },                    // 8 top highlight, largest
      { glints: [[15, 62, 20.38, 45]], pause: 0.3 },                     // 9 left edge lower, small
      { glints: [[70, 72, 20.38, 8]], pause: 0.6 },                      // 10 bottom right, medium
    ];
    const STEP = 30; // Figma: ten 30ms steps, one glint = 0.3s
    const GLINT = STEP * 10;
    const SCORE = []; let at = 0;
    BEATS.forEach(({ glints, pause }) => {
      let endAt = at;
      glints.forEach(([x, y, size, turn, d = 0]) => { SCORE.push([at + d, x, y, size, turn]); endAt = Math.max(endAt, at + d + GLINT); });
      at = endAt + pause * 1000;
    });
    const LOOP = at;
    // Measured from the Kids App states 333-338 (star size inside its 90px box): 0, 17, 31, 40, 46,
    // 53x78 (long tilted rays), 17, 10, 4, 0. Our star is 74 of 90, so these are the same sizes.
    const FRAMES = [0, .23, .42, .54, .62, 1, .23, .135, .05, 0, 0];
    const glint = ([, x, y, size, turn]) => {
      const el = document.createElement("span");
      el.className = "spark";
      Object.assign(el.style, { left: x + "%", top: y + "%", width: size + "%" });
      el.innerHTML = STAR;
      media.appendChild(el);
      const kf = FRAMES.map((k, n) => ({ transform: n === 5 ? `rotate(${turn + 30}deg) scale(.72, 1.05)` : `rotate(${turn + n * 4.5}deg) scale(${k})` }));
      el.firstChild.animate(kf, { duration: STEP * (FRAMES.length - 1), easing: "linear" }).finished.then(() => media.removeChild(el), () => {});
    };
    let timers = [], loop = null;
    const play = () => {
      if (loop) return;
      const round = () => { timers = SCORE.map((g) => setTimeout(() => glint(g), g[0])); };
      round(); loop = setInterval(round, LOOP);
    };
    const stop = () => { clearInterval(loop); loop = null; timers.forEach(clearTimeout); };
    new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop())).observe(media);
  };
  glintsOver($(".spot__media")); window.__glints = glintsOver;

  // ---------- Brand stories ----------
  $("#stories").innerHTML = D.stories.map((s) =>
    `<li><a href="#" class="story${s.seen ? " is-seen" : ""}" aria-label="Сторіз ${esc(s.name)}"><span class="story__circle${s.bg ? " has-bg" : ""}"${s.bg ? ` style="--bg:url('${esc(new URL(s.bg, location.href).href)}')"` : ""}><img src="${esc(s.logo)}" alt=""${s.scale ? ` style="transform:scale(${s.scale})"` : ""}>${s.video ? `<video muted loop playsinline preload="none" data-src="${esc(s.video)}"></video>` : ""}</span></a></li>`).join("");

  // ---------- Product cards ----------
  const heart = `<svg width="16" height="16" viewBox="0 0 16 16"><path class="h" d="M8 4.92412C5.53967 1.53214 1.5 3.0131 1.5 6.35715C1.5 9.62843 6.83189 11.6323 8 14C9.16801 11.6324 14.4999 9.62826 14.5 6.35715C14.5001 3.01377 10.4603 1.53214 8 4.92412Z" fill="none" stroke="#000" stroke-width="2" clip-path="url(#heartClip)"/></svg>`; // 1px inside stroke (Figma 2703:5846); filled when chosen // outline; filled when chosen
  // Card buy button: "+  price"; on hover it turns black and "до кошика" slides out next to the plus
  const STAR = `<svg class="star" viewBox="0 0 10 10" aria-hidden="true"><path fill="currentColor" d="M5.00 0.35 L5.88 4.14 L9.76 3.80 L6.43 5.81 L7.94 9.40 L5.00 6.85 L2.06 9.40 L3.57 5.81 L0.24 3.80 L4.12 4.14Z"/></svg>`;
  const oldP = (o) => (o ? `<s class="buy__old" aria-label="стара ціна ${uah(o)}">${uah(o).replace(" ₴", "")}</s>` : ""); // old price without ₴
  const addBtn = (name, right, cls = "") =>
    `<button class="btn btn--secondary btn--sm btn--full buy${cls}" data-add="${esc(name)}"><span class="buy__l">+<span class="buy__to"><span>до кошика</span></span></span><span class="buy__r">${right}</span></button>`;
  // Several volumes: "від X"; on hover the button unfolds downward into stacked outlined buttons, one per volume
  // a range "cheapest — dearest" (the only dash allowed on the site), no "від", no struck price; nbsp so it never wraps
  const range = (ps) => { const lo = Math.min(...ps), hi = Math.max(...ps); return (lo === hi ? uah(lo) : `${uah(lo).replace(" ₴", "")} — ${uah(hi)}`).replace(/ /g, "\u00a0"); };
  const volPick = (p) => { const n = p.variants.length, t = `<span>${range(p.variants.map((v) => v.price))}</span>`;
    return `<div class="vp" style="--n:${n}">
      <button class="vp__face" type="button" aria-haspopup="true" aria-expanded="false"><span class="vp__t">${t}</span><span class="vp__ink" aria-hidden="true"><span class="vp__t">${t}</span></span></button>
      <div class="vp__list">${p.variants.map((v, k) => `<button class="vp__row" type="button" style="--k:${k}" data-add="${esc((p.addName || p.name) + ", " + v.v)}"><span class="vp__p"><span>${uah(v.price)}</span>${oldP(v.old)}</span><span class="vp__v">${esc(v.v)}</span><span class="vp__to"><span>до кошика</span> +</span></button>`).join("")}</div>
    </div>`; };
  const card = (p, i) => {
    const id = p.id || "p" + i;
    return `<article class="pcard">
      <div class="pcard__media${p.instant ? " is-instant" : ""}${p.cover ? " is-cover" : ""}">
        <img class="prod${p.img2 ? " has-alt" : ""}" src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy">${p.img2 ? `<img class="prod prod--alt" src="${esc(p.img2)}" alt="" decoding="sync">` : ""}${p.old ? `<span class="pbadge">Знижка (${Math.round((p.old - p.price) / p.old * 100)}%)</span>` : p.tag === "new" ? `<span class="pbadge pbadge--new"><svg class="pbadge__i" viewBox="0 0 10 10" aria-hidden="true"><path d="M5.00 0.00 L6.05 3.18 L9.33 2.50 L7.10 5.00 L9.33 7.50 L6.05 6.82 L5.00 10.00 L3.95 6.82 L0.67 7.50 L2.90 5.00 L0.67 2.50 L3.95 3.18Z"/></svg>Новинка</span>` : p.tag === "best" ? `<span class="pbadge pbadge--best"><svg class="pbadge__i" viewBox="0 0 10 10" aria-hidden="true"><path d="M6.2 0 1 5.9h3.7L3.6 10 9 3.9H5.3Z"/></svg>Бестселер</span>` : ""}
        <button class="fav" data-fav="${id}" aria-pressed="${favs.has(id)}" aria-label="До обраного">${heart}</button>
      </div>
      <div class="pcard__body">
        <div>
          <p class="t-body-sm pcard__brand">${esc(p.brand)}</p>
          <p class="t-body-sm pcard__name">${esc(p.name)}${p.rating ? `<span class="pcard__rate"> ${STAR}${p.rating} (${p.reviews})</span>` : ""}</p>
        </div>
        <div>
          ${p.soldOut || p.sizes ? `<button class="btn btn--sm btn--full kgo">${p.soldOut ? "Немає в наявності" : `<span>${uah(p.price)}</span><span>розмір</span>`}</button>` : p.variants ? volPick(p) : addBtn(p.addName || p.name, oldP(p.old) + `<span>${uah(p.price)}</span>`)}
        </div>
      </div>
    </article>`;
  };
  window.__K = { uah, esc, store, favs, say, nudge, card, setCart: (n) => { cart = n; store.set("cart", n); paintCounts(); } };
  $("#bestsellers").innerHTML = D.bestsellers.map(card).join("");

  // Product photos: centre the visible product (not the photo frame) in the card. The product's box is
  // found from the pixels that differ clearly from the photo's own corner colour (soft shadows ignored).
  const prodBox = new Map();
  const FLOOR = 0.77; // product bottoms sit at 77% of the photo height, so a short jar and a tall bottle share the shelf
  const findBox = (img) => {
    const n = 96, c = document.createElement("canvas"), k = n / Math.max(img.naturalWidth, img.naturalHeight);
    const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
    c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
    let d; try { d = x.getImageData(0, 0, w, h).data; } catch (e) { return null; }
    const bg = [0, 1, 2].map((j) => (d[j] + d[(w - 1) * 4 + j]) / 2);
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
      const i = (y * w + X) * 4;
      if (d[i + 3] < 40) continue;
      const diff = Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]);
      if (diff > 60) { if (X < x0) x0 = X; if (X > x1) x1 = X; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    return x1 < 0 ? null : { cx: (x0 + x1 + 1) / 2 / w, by: (y1 + 1) / h };
  };
  const centreProd = (img) => {
    if (!img.naturalWidth || img.src.includes("/products/")) return; // prepared cut-outs are already centred on a shared floor line
    if (!prodBox.has(img.src)) prodBox.set(img.src, findBox(img));
    const b = prodBox.get(img.src); if (!b) return;
    const W = img.clientWidth, H = img.clientHeight, s = Math.min(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s, ox = (W - dw) / 2, oy = (H - dh) / 2;
    img.style.setProperty("--dx", (W / 2 - (ox + b.cx * dw)).toFixed(1) + "px");
    img.style.setProperty("--dy", (H * FLOOR - (oy + b.by * dh)).toFixed(1) + "px"); // every product stands on one floor line
  };
  $$(".pcard__media img.prod").forEach((img) => { img.complete ? centreProd(img) : img.addEventListener("load", () => centreProd(img), { once: true }); });
  addEventListener("resize", () => $$(".pcard__media img.prod").forEach(centreProd));

  // ---------- Categories ----------
  $("#categories").innerHTML = D.categories.map((c) =>
    `<a href="#" class="ccard"><div class="ccard__media${c.img ? "" : " ccard__media--empty"}">${c.img ? `<img src="${esc(c.img)}" alt="" loading="lazy" style="object-position:${c.pos || "center"}">` : ""}<span class="t-caption">${pad(c.letter)}</span></div><span class="btn btn--primary btn--sm"><span class="ccard__t">${esc(c.name)}</span></span></a>`).join("");

  // Staircase hover on category cards: each card gets its distance from the hovered one
  const cats = $("#categories"), ccards = $$(".ccard", cats);
  // Category letter: black on a light photo corner, white on a dark one (same rule as the slider numbers)
  ccards.forEach((c, k) => { const md = c.querySelector(".ccard__media"), im = md.querySelector("img"), ink = D.categories[k] && D.categories[k].ink;
    if (ink) md.classList.toggle("is-light", ink === "black"); // set by eye where the photo under the letter is mixed
    else if (!im) md.classList.add("is-light"); else tone(im.getAttribute("src")).then((light) => md.classList.toggle("is-light", light)); });
  ccards.forEach((c, i) => {
    const on = () => { cats.dataset.hover = i; ccards.forEach((o, j) => (o.dataset.d = Math.abs(i - j))); };
    c.addEventListener("mouseenter", on);
    c.addEventListener("focus", on);
  });
  cats.addEventListener("mouseleave", () => cats.removeAttribute("data-hover"));
  cats.addEventListener("focusout", (e) => { if (!cats.contains(e.relatedTarget)) cats.removeAttribute("data-hover"); });
  // Soft wave (after his reference video): each card's growth is a smooth function of the cursor's distance
  // to its centre (80 / 48 / 24 / 10 one, two, three cards away, in between continuous), and one rAF loop eases the
  // drawn values toward it, frame-rate independent; it stops when everything is still. Transform / clip-path only.
  if (matchMedia("(hover: hover) and (min-width: 768px)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const T = [80, 48, 24, 10, 0];
    const at = (d) => { d = Math.abs(d); const k = Math.floor(d); if (k >= 4) return 0; const f = d - k; return T[k] + (T[k + 1] - T[k]) * (f * f * (3 - 2 * f)); };
    // the first hover was not smooth and it sometimes stuck. Now the wave's place follows the cursor on a
    // critically damped spring (keeps its speed, starts from rest) and its strength rises 0 -> 1 on entry and falls
    // back on exit on a spring too; after a scroll, a blur or a tab change the cursor is checked against the block.
    let cx = [], pitch = 1, px = null, sx = 0, vx = 0, st = 0, vs = 0, raf = 0, last = 0, mx = -1, my = -1;
    const cur = ccards.map(() => 0), WX = 16, WS = 10;
    const geo = () => { const r = ccards.map((c) => c.getBoundingClientRect()); cx = r.map((q) => q.left + q.width / 2); pitch = r.length > 1 ? r[1].left - r[0].left : r[0].width; };
    const spring = (x, v, to, w, dt) => { const a = -w * w * (x - to) - 2 * w * v; v += a * dt; return [x + v * dt, v]; };
    const frame = (now) => { raf = 0; const dt = Math.min(.034, last ? (now - last) / 1000 : 1 / 60); last = now;
      if (px != null) [sx, vx] = spring(sx, vx, px, WX, dt);
      [st, vs] = spring(st, vs, px == null ? 0 : 1, WS, dt); st = Math.max(0, st);
      let moving = Math.abs(vs) > .002 || Math.abs(st - (px == null ? 0 : 1)) > .002 || (px != null && (Math.abs(vx) > .5 || Math.abs(sx - px) > .3));
      ccards.forEach((c, j) => { const v = st * at((sx - cx[j]) / pitch);
        if (Math.abs(v - cur[j]) > .01 || (!moving && v !== cur[j])) { cur[j] = moving ? v : Math.round(v * 100) / 100; c.style.setProperty("--lift", cur[j].toFixed(2) + "px"); const im = c.querySelector(".ccard__media img"); if (im) im.style.transform = ""; } /* the photo stands still inside its frame (it jittered with the cursor) */ });
      if (moving) raf = requestAnimationFrame(frame); else last = 0; };
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const enterAt = (x) => { if (px == null && st < .02) { sx = x; vx = 0; } px = x; go(); }; // from rest: the wave rises where the cursor is
    const off = () => { if (px == null) return; px = null; go(); };
    // the old CSS steps (data-hover -> --lift 80/48/24) must never win for a frame: every card holds its own value from the start
    ccards.forEach((c) => c.style.setProperty("--lift", "0px"));
    cats.classList.add("is-wave"); geo(); addEventListener("resize", () => { geo(); recheck(); });
    cats.addEventListener("pointerenter", (e) => { geo(); if (e.pointerType !== "touch") enterAt(e.clientX); });
    cats.addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; if (e.pointerType !== "touch") enterAt(e.clientX); }, { passive: true });
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
    cats.addEventListener("pointerleave", off);
    const recheck = () => { if (px == null) return; const el = mx >= 0 ? document.elementFromPoint(mx, my) : null; if (!el || !cats.contains(el)) off(); else { geo(); enterAt(mx); } };
    addEventListener("scroll", () => { clearTimeout(recheck.t); recheck.t = setTimeout(recheck, 60); }, { passive: true });
    addEventListener("blur", off); document.addEventListener("visibilitychange", () => { if (document.hidden) off(); });
    document.documentElement.addEventListener("pointerleave", off);
    // the photos are decoded before the block comes on screen, so the first hover never waits for one
    { const io = new IntersectionObserver((es, o) => { if (!es.some((e) => e.isIntersecting)) return; o.disconnect(); ccards.forEach((c) => { const im = c.querySelector(".ccard__media img"); im && im.decode && im.decode().catch(() => {}); }); }, { rootMargin: "800px 0px" }); io.observe(cats); }
    ccards.forEach((c, i) => c.addEventListener("focus", () => { geo(); enterAt(cx[i]); }));
    cats.addEventListener("focusout", (e) => { if (!cats.contains(e.relatedTarget)) off(); });
  }

  // ---------- Bundle ----------
  // Left: thumbs, name, short description, list а б в г, buy bar. Right: four photos on the grid, each with
  // its letter "( а )" outside on the left at the photo's top. A list row, a thumb and its photo light up together.
  const b = D.bundle, BL = ["а", "б", "в", "г"];
  const media = (ph) => ph.video
    ? `<video data-src="${esc(ph.video)}" poster="${esc(ph.img)}" muted loop playsinline preload="none" aria-hidden="true"></video>`
    : `<img src="${esc(ph.img)}" alt="" loading="lazy">`;
  $("#bundle").innerHTML = `
    <div class="bundle__content">
      <div class="bundle__thumbs">${b.thumbs.map((t, i) => `<div data-b="${i}"><img src="${esc(R(t, 164))}" alt="" decoding="async"></div>`).join("")}</div>
      <div class="bundle__text">
        <h3 class="bundle__name">${esc(b.name)}
        </h3>
        <p class="bundle__desc">${esc(b.desc || "")}</p>
        <ol class="bundle__items">${b.items.map((it, i) => `<li data-b="${i}"><span class="bundle__line"><span class="bundle__k">(\u00a0${BL[i]}\u00a0)</span><span class="bundle__n">${esc(it)}</span></span><span class="bundle__ink" aria-hidden="true"><span class="bundle__line"><span class="bundle__k">(\u00a0${BL[i]}\u00a0)</span><span class="bundle__n">${esc(it)}</span></span></span></li>`).join("")}</ol>
      </div>
      ${addBtn(b.name, oldP(b.old) + `<span>${uah(b.price)}</span>`, " buy--plain bundle__buy")}
    </div>
    <div class="bundle__gallery">${[0, 2, 3, 1].map((i, slot) => [b.photos[i], i, slot]).filter(([ph]) => ph).map(([ph, i, slot]) => `<div class="bitem bitem--${"abcd"[slot]}" data-b="${i}"><span class="bitem__k">(\u00a0${BL[i]}\u00a0)</span><div class="bitem__m">${media(ph)}${ph.img2 ? `<img class="bitem__alt" src="${esc(ph.img2)}" alt="" loading="lazy">` : ""}</div></div>`).join("")}</div>`;
  // Letters "( а )": put the bracket glyph's own top (not the line box) on the photo's top, whatever the font
  const kTop = () => { const k = $("#bundle .bitem__k"); if (!k) return; const cs = getComputedStyle(k);
    const cx = document.createElement("canvas").getContext("2d"); cx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = cx.measureText("(а)"), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize);
    const base = (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent; // baseline from the box top
    $("#bundle").style.setProperty("--ktop", -(base - m.actualBoundingBoxAscent) + "px"); };
  kTop(); document.fonts && document.fonts.ready.then(kTop);
  { const bb = $("#bundle .bundle__buy .buy__to > span"); if (bb) bb.textContent = "Купити набір"; }
  const bset = (i) => $$("#bundle [data-b]").forEach((el) => { const on = el.dataset.b === String(i); el.classList.toggle("is-on", on);
    // a tile with a second frame: the video rests while that frame is shown
    const v = el.classList.contains("bitem") && el.querySelector(".bitem__alt") && el.querySelector("video");
    if (v && v.getAttribute("src")) { if (on) v.pause(); else v.play().catch(() => {}); } });
  // a row, thumb or picture does nothing until its big picture has fully opened; a cursor already resting on it
  // then gets its black bar by itself
  const bOpen = (i) => { const m = $(`#bundle .bitem[data-b="${i}"] .bitem__m`); return !m || !m.classList.contains("mrev") || m.classList.contains("mrev-done"); };
  let bHov = -1;
  $$("#bundle [data-b]").forEach((el) => { el.addEventListener("pointerenter", () => { bHov = el.dataset.b; if (bOpen(bHov)) bset(bHov); }); el.addEventListener("pointerleave", () => { bHov = -1; bset(-1); }); });
  $$("#bundle .bitem__m").forEach((m) => new MutationObserver(() => { if (bHov !== -1 && bOpen(bHov)) bset(bHov); }).observe(m, { attributes: true, attributeFilter: ["class"] }));
  $$("#bundle video").forEach((v) => { if (calmOS || !("IntersectionObserver" in window)) return;
    new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { if (!v.getAttribute("src")) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }), { rootMargin: "200px 0px" }).observe(v); });

  // ---------- Collaboration picker ----------
  {
  // Desktop (>=1181): the block pins under the menu and plain scrolling steps through every piece, top to
  // bottom (sticky stage + a track of STEP px per piece, no wheel hijack); then it lets go. Hover still shows
  // a piece; a click scrolls to that piece's step so list and scroll never disagree.
  const list = $("#collabList"), coll = $("#collab"), stage = $(".collab__stage");
  const STEP = 240, pinMQ = matchMedia("(min-width: 1181px)"); // a bit more room per piece: the scroll shows every one
  list.innerHTML = D.collab.map((c, i) => `<li role="option" tabindex="0" aria-selected="${!i}" data-c="${i}" data-t="${esc(c.name)}">${esc(c.name)}</li>`).join("");
  const prev = $(".collab__preview");
  // cut-out pieces come pre-set on their wash (assets/broq/bk/...), so a moving photo never shows without its background
  // one cut-out per piece, the first; the other angles shown are real photos only (files stay)
  D.collab.forEach((c) => { if (c.images) c.images = c.images.filter((m, j) => j === 0 || m.cutout === false); });
  const BAKED = new Set(D.collab.flatMap((c) => (c.images || [{ src: c.img }]).filter((m) => m.cutout !== false).map((m) => m.src)));
  const MD = (u) => BAKED.has(u) ? String(u).replace("assets/broq/", "assets/broq/bk/md/").replace(/\.webp$/, ".jpg") : String(u).replace("assets/broq/", "assets/broq/md/"), SM = (u) => BAKED.has(u) ? String(u).replace("assets/broq/", "assets/broq/bk/sm/").replace(/\.webp$/, ".jpg") : String(u).replace("assets/broq/", "assets/broq/sm/");
  const mainSrc = D.collab.map((c) => (c.images && c.images[0]) || { src: c.img, cutout: true });
  prev.innerHTML = mainSrc.map((m, i) => `<img class="collab__ph${m.cutout === false ? " is-cover" : ""}" data-c="${i}" src="${esc(MD(m.src))}" alt="${esc(D.collab[i].name)}" decoding="async"${innerWidth < 768 ? ' loading="lazy"' : ""}>`).join("");
  prev.insertAdjacentHTML("beforeend", '<span class="cnum" aria-hidden="true">(\u00a01\u00a0)</span>');
  const inkOn = (el, src) => { const m = D.collab.flatMap((c) => c.images || []).find((x) => x.src === src); if (!m || m.cutout !== false) { el && el.classList.remove("is-dark"); return Promise.resolve(); } return tone(src).then((light) => el.classList.toggle("is-dark", !light)).catch(() => {}); };
  { // fetch and decode every photo of every piece ahead, as soon as the block is near, so nothing shows half-loaded
    const all = [...new Set(D.collab.flatMap((c) => (c.images || []).map((m) => SM(m.src)).concat((c.images || []).slice(0, 1).map((m) => MD(m.src)))))]; // tiles + first photos only; the rest decode when their piece is picked
    const io = new IntersectionObserver((es) => { if (!es.some((e) => e.isIntersecting)) return; io.disconnect();
      all.forEach((src) => { const im = new Image(); im.decoding = "async"; im.src = src; im.decode && im.decode().catch(() => {}); }); }, { rootMargin: "1600px 0px" });
    if (innerWidth > 767) io.observe(coll); } // phones have their own broq screen (app.js, broqHome)
  let lastPick = -1, ccur = 0, zTop = 1, lastShown = -1, pchg = null;
  const optSel = {}; // chosen size / variant per piece
  const drawOpt = (i) => {
    const c = D.collab[i], box = $("#collabOpt");
    const opts = c.sizes ? c.sizes.map((s) => ({ label: s })) : c.variants ? c.variants.map((v) => ({ label: v.label.toLowerCase(), price: v.price })) : null;
    if (!opts) { box.innerHTML = ""; box.classList.add("is-empty"); return; }
    box.classList.remove("is-empty");
    const def = c.sizes ? Math.max(0, c.sizes.indexOf("17")) : 0;
    const k = optSel[i] ?? def; optSel[i] = k;
    const name = c.sizes ? "Розмір" : "Варіант";
    box.innerHTML = `<div class="copt" style="--n:${opts.length}"><button class="copt__face" type="button" aria-haspopup="listbox">${name} (\u00a0${esc(opts[k].label)}\u00a0)</button>
      <ul class="copt__list" role="listbox">${opts.map((o, j) => `<li role="option" tabindex="-1" aria-selected="${j === k}" data-o="${j}">${esc(o.label)}</li>`).join("")}</ul></div>`;
  };
  const price = (i) => { const c = D.collab[i]; return c.variants ? c.variants[optSel[i] || 0].price : c.price; };
  const drawBuy = (i) => {
    const c = D.collab[i], b = $("#collabBuy");
    $("#collabPrice").textContent = uah(price(i));
    b.dataset.add = c.name + (c.sizes ? `, розмір ${c.sizes[optSel[i]]}` : c.variants ? `, ${c.variants[optSel[i] || 0].label.toLowerCase()}` : "");
    b.disabled = !!c.soldOut; $(".buy__to > span", b).innerHTML = c.soldOut ? '<svg class="sold__ico" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1"/><path d="M4.1 11.9 11.9 4.1" stroke="currentColor" stroke-width="1"/></svg>немає в наявності' : "до кошика";
    { const l = $(".buy__l", b).firstChild; if (l && l.nodeType === 3) l.nodeValue = c.soldOut ? "" : "+"; }
    b.classList.toggle("is-sold", !!c.soldOut); b.setAttribute("aria-disabled", c.soldOut ? "true" : "false");
    b.closest(".collab__buy") && b.closest(".collab__buy").classList.toggle("is-sold", !!c.soldOut);
    // one bar "price | size | до кошика" with the same picker as the cards: volumes drop one after another
    const wrap = b.closest(".collab__buy"); let vp = wrap && wrap.querySelector(".vp"); if (vp) vp.remove();
    const opts = c.sizes ? c.sizes.map((x) => ({ v: x, price: c.price, add: `${c.name}, розмір ${x}` })) : c.variants ? c.variants.map((x) => ({ v: x.label.toLowerCase(), price: x.price, add: `${c.name}, ${x.label.toLowerCase()}` })) : null;
    const usePick = false; // back to the size table (the row list was too long for rings)
    b.hidden = !!usePick; wrap && wrap.classList.toggle("has-vp", !!usePick);
    if (usePick) { const lo = Math.min(...opts.map((o) => o.price)), hi = Math.max(...opts.map((o) => o.price));
      const t = `<span>${range(opts.map((o) => o.price))}</span><span class="vp__lbl">${c.sizes ? "розмір" : "варіант"}</span>`;
      wrap.insertAdjacentHTML("beforeend", `<div class="vp vp--grid" style="--n:${opts.length};--st:${Math.min(70, Math.round(420 / opts.length))}ms">
        <button class="vp__face" type="button" aria-haspopup="true" aria-expanded="false"><span class="vp__t">${t}</span><span class="vp__ink" aria-hidden="true"><span class="vp__t">${t}</span></span></button>
        <div class="vp__list">${opts.map((o, k) => `<button class="vp__row" type="button" style="--k:${k}" data-add="${esc(o.add)}"><span class="vp__p"><span>${uah(o.price)}</span></span><span class="vp__v">${esc(o.v)}</span><span class="vp__to"><span>до кошика</span> +</span></button>`).join("")}</div></div>`); }
  };
  // other angles: small tiles to the right, tops level with the main photo; a click grows the tile into
  // the main frame (same idea as the hero strip) and the queue shifts
  // the tiles are the hero's strip, smaller: a loop of this piece's photos after the one in the frame; a click runs
  // the hero's move (growInto) with the same numbers. bpos counts places in the loop, photo = place mod count.
  let bpos = 0, brise = null;
  const nOf = (i) => (D.collab[i].images || []).length;
  const mkTile = (i, q) => { const c = D.collab[i], n = nOf(i), j = ((q % n) + n) % n, m = c.images[j], b = document.createElement("button");
    b.className = "cang" + (m.cutout === false ? " is-cover" : ""); b.type = "button"; b.dataset.p = q; b.dataset.j = j; b.setAttribute("aria-label", "Інший ракурс");
    b.innerHTML = `<img src="${esc(SM(m.src))}" alt="" decoding="async"><span class="cnum" aria-hidden="true">(\u00a0${j + 1}\u00a0)</span>`;
    inkOn($(".cnum", b), m.src); return b; };
  const tilesFor = (i, p) => Array.from({ length: Math.max(0, nOf(i) - 1) }, (_, k) => p + k + 1);
  const drawAngles = (i) => {
    if (brise) brise.finish();
    const box = $("#collabAngles"); bpos = 0;
    box.replaceChildren(...tilesFor(i, 0).map((q) => mkTile(i, q)));
    inkOn($(".cnum", prev), D.collab[i].images[0].src);
  };
  $("#collabAngles").addEventListener("click", (e) => {
    const t = e.target.closest(".cang"); if (!t || t.classList.contains("is-gone")) return;
    if (pchg) return; // the strip is on its way: a click lands only on a resting tile
    if (brise) brise.finish(); window.__broqCalm && window.__broqCalm();
    const i = ccur, c = D.collab[i], q = +t.dataset.p, j = +t.dataset.j, m = c.images[j], box = $("#collabAngles");
    const im = $(`.collab__ph[data-c="${i}"]`, prev); if (!im) return;
    const swap = () => { im.src = MD(m.src); im.classList.toggle("is-cover", m.cutout === false); inkOn($(".cnum", prev), m.src); window.__broqHover && window.__broqHover(); };
    bpos = q; window.__broqNum && window.__broqNum(j + 1, 1);
    if (reduced || !matchMedia("(min-width: 1181px)").matches) { swap(); box.replaceChildren(...tilesFor(i, q).map((k) => mkTile(i, k))); return; }
    // the photo being covered: a copy of it over the frame takes the hero's blur-out (the frame's own image is pinned by CSS)
    const un = im.cloneNode(); un.className = "collab__under" + (im.classList.contains("is-cover") ? " is-cover" : ""); un.removeAttribute("data-c"); prev.appendChild(un); im.style.visibility = "hidden";
    prev.classList.add("is-moving");
    brise = growInto({ box: prev, strip: box, thumb: t, src: MD(m.src), ms: 1000, fade: /\/broq\/bk\//.test(un.getAttribute("src") || "") ? .15 : .5,
      tiles: () => $$(".cang", box).filter((el) => !el.classList.contains("is-gone")),
      addNew: (have) => tilesFor(i, q).forEach((k) => { if (!have.has(k)) box.appendChild(mkTile(i, k)); }),
      key: (el) => +el.dataset.p, under: un,
      onEnd: () => { brise = null; if (!pchg) prev.classList.remove("is-moving"); swap(); im.style.visibility = ""; un.parentNode && un.parentNode.removeChild(un);
        if (wantP >= 0 && wantP !== shownP) { const w = wantP; wantP = -1; photoTo(w); } else requestAnimationFrame(() => window.__broqHover && window.__broqHover()); } });
  });
  // The list answers at once (its black box); everything about the piece (big photo, tiles, number, text, price)
  // changes together, in ONE move, when that move starts . While a move runs only the latest
  // name under the cursor is kept; going back to the piece it came from plays the running move backwards.
  let stepNow = 0;
  const markList = (i) => { $$("li", list).forEach((li, k) => li.setAttribute("aria-selected", k === i)); barTo(i); };
  // one black bar that travels from name to name (smooth, not switched on and off): each name shows its white
  // copy only where the moving bar covers it; the bar eases to the new row and width every frame
  let barI = -1, bar = null, barRaf = 0, barT = 0;
  const rowBox = (li) => { const L = list.getBoundingClientRect(), r = li.getBoundingClientRect(); return [r.top - L.top, r.bottom - L.top, r.width]; };
  const barEl = document.createElement("span"); barEl.className = "collab__bar"; barEl.setAttribute("aria-hidden", "true"); list.style.position = list.style.position || "relative"; list.prepend(barEl);
  const barPaint = () => { const lis = $$("li", list); const l0 = lis[0] ? lis[0].getBoundingClientRect().left - list.getBoundingClientRect().left : 0;
    barEl.style.transform = `translate(${l0.toFixed(2)}px, ${bar[0].toFixed(2)}px)`; barEl.style.width = bar[2].toFixed(2) + "px"; barEl.style.height = (bar[1] - bar[0]).toFixed(2) + "px"; // one solid bar, it crosses the gaps too
    lis.forEach((li) => { const [t, b, w] = rowBox(li); const ct = Math.max(0, bar[0] - t), cb = Math.max(0, b - bar[1]), cr = Math.max(0, w - bar[2]);
      li.style.setProperty("--bc", ct >= b - t || cb >= b - t || bar[1] <= t || bar[0] >= b ? "inset(0 100% 0 0)" : `inset(${ct.toFixed(2)}px ${cr.toFixed(2)}px ${cb.toFixed(2)}px 0)`); }); };
  const barTick = (now) => { barRaf = 0; const li = $$("li", list)[barI]; if (!li) return; const tg = rowBox(li);
    const dt = Math.min(48, now - (barT || now)); barT = now; const k = 1 - Math.exp(-dt / 90);
    if (!bar) bar = tg.slice(); else for (let q = 0; q < 3; q++) bar[q] += (tg[q] - bar[q]) * k;
    const done = Math.abs(bar[0] - tg[0]) < .3 && Math.abs(bar[2] - tg[2]) < .3; if (done) bar = tg.slice();
    barPaint(); if (!done) barRaf = requestAnimationFrame(barTick); else barT = 0; };
  const barTo = (i) => { if (i === barI) return; barI = i; if (!bar) { const li = $$("li", list)[i]; if (li) { bar = rowBox(li); bar[2] = 0; } }
    if (!barRaf) barRaf = requestAnimationFrame(barTick); };
  addEventListener("resize", () => { bar = null; const i = barI; barI = -1; if (i >= 0) barTo(i); });
  let stepMode = false; // set by the scroll: go piece by piece, never skipping one
  const pick = (i, viaScroll) => { stepMode = !!viaScroll;
    if (i === lastPick) return;
    const c = D.collab[i];
    if (!viaScroll) markList(i); // scrolling: the row turns black with its own step (photoTo), never ahead of the photo
    lastPick = i;
    // this piece's other angles and the neighbours' first photos are decoded now, so a click or a step is instant
    [...(c.images || []).map((x) => SM(x.src)), ...(c.images || []).slice(1).map((x) => MD(x.src)),
      ...[i - 1, i + 1].filter((k) => k >= 0 && k < D.collab.length).map((k) => MD(mainSrc[k].src))].forEach((u) => { const q = new Image(); q.src = u; q.decode && q.decode().catch(() => {}); });
    photoTo(i);
  };
  // text, size and price of a piece; with `soft` they fade out and in (the block keeps its height: see fitDesc)
  let txtTok = 0;
  const drawText = (i) => { const c = D.collab[i]; $("#collabDesc").innerHTML = (c.desc || []).map((d) => `<p>${esc(d)}</p>`).join(""); drawOpt(i); drawBuy(i); };
  const textEls = () => [$("#collabDesc"), $("#collabOpt"), $("#collabPrice")].filter(Boolean);
  const showText = (i, soft) => { const tok = ++txtTok;
    if (!soft || reduced) { textEls().forEach((el) => el.getAnimations().forEach((x) => x.cancel())); drawText(i); return; }
    const outs = textEls().map((el) => el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 220, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }));
    Promise.all(outs.map((x) => x.finished)).then(() => { if (tok !== txtTok) return; drawText(i);
      textEls().forEach((el) => { el.getAnimations().forEach((x) => x.cancel()); el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "cubic-bezier(0,0,.2,1)" }); }); }, () => {}); };
  // the description box is as tall as the tallest description, so nothing below it jumps when the piece changes
  const fitDesc = () => { const d = $("#collabDesc"); if (!d) return; const keep = d.innerHTML; d.style.minHeight = ""; let mx = 0;
    D.collab.forEach((c) => { d.innerHTML = (c.desc || []).map((x) => `<p>${esc(x)}</p>`).join(""); mx = Math.max(mx, d.offsetHeight); });
    d.innerHTML = keep; d.style.minHeight = mx + "px"; };
  addEventListener("resize", fitDesc); document.fonts && document.fonts.ready.then(fitDesc);
  let shownP = -1, wantP = -1;
  // number of the photo in the frame, outside to its left: "( 1 )", top of the digit on the photo's top, its
  // bracket 12px from the photo; it changes with the hero counter's move, in the photo's rhythm
  const numBox = document.createElement("div"); numBox.className = "collab__num t-body-xs"; numBox.setAttribute("aria-hidden", "true");
  numBox.innerHTML = '<span>(\u00a0<span class="hero__num"><span class="hero__num-i">1</span></span>\u00a0)</span>';
  prev.parentElement.appendChild(numBox); window.__broqNum = (n, d) => setNum(n, d);
  let numNow = 1, numA = [], numT = 0;
  const setNum = (n, dir) => { if (n === numNow) return; numNow = n; const box = $(".hero__num", numBox), ni = () => box.firstElementChild;
    numA.forEach((x) => x.cancel()); clearTimeout(numT);
    if (reduced) { ni().textContent = n; return; }
    numA = [ni().animate([{ transform: "translateX(0)" }, { transform: `translateX(${-110 * dir}%)` }], { duration: 450, easing: "cubic-bezier(.7,0,1,.6)", fill: "forwards" })];
    numT = setTimeout(() => { numA.forEach((x) => x.cancel()); ni().textContent = n;
      numA = [ni().animate([{ transform: `translateX(${110 * dir}%)` }, { transform: "translateX(0)" }], { duration: 550, easing: "cubic-bezier(0,.4,.3,1)", fill: "backwards" })]; }, 450); };
  const firstPhoto = (i) => { const im = $(`.collab__ph[data-c="${i}"]`, prev), m0 = mainSrc[i];
    if (im && im.getAttribute("src") !== MD(m0.src)) { im.src = MD(m0.src); im.classList.toggle("is-cover", m0.cutout === false); } return im; };
  const settle = (i) => { // no move: everything at once
    const ims = $$(".collab__ph", prev), nw = firstPhoto(i);
    ims.forEach((im) => { im.classList.remove("was-on"); im.classList.toggle("is-on", im === nw); }); if (nw) nw.style.zIndex = ++zTop;
    ccur = i; shownP = i; markList(i); stepNow = i; showText(i, false); drawAngles(i); numNow = 0; setNum(1, 1); };
  const photoTo = (i) => {
    if (pchg) {
      wantP = i;
      if (i === pchg.from && !pchg.back) { pchg.back = true; pchg.anims.forEach((a) => a.reverse()); markList(pchg.from); showText(pchg.from, true); setNum(pchg.num0, -pchg.dir); return; }
      if (i === pchg.to && pchg.back) { pchg.back = false; pchg.anims.forEach((a) => a.reverse()); markList(pchg.to); showText(pchg.to, true); setNum(1, pchg.dir); return; }
      if (!pchg.back && Math.abs(i - pchg.to) >= 2) pchg.anims.forEach((a) => { try { const ct = a.effect.getComputedTiming(), left = (ct.endTime - (a.currentTime || 0)) / (a.playbackRate || 1);
        if (left > 160) a.updatePlaybackRate((a.playbackRate || 1) * left / 160); } catch (e) {} }); // a fast scroll caught it mid-move: it finishes quickly, the list never trails far
      return;
    }
    if (brise) { wantP = i; return; } // a tile move is running: the piece change starts when it lands
    if (i === shownP) return;
    const ims = $$(".collab__ph", prev), old = ims.find((im) => im.classList.contains("is-on"));
    if (shownP < 0 || !old || reduced || !pinMQ.matches) { settle(i); return; }
    // scrolling: always the neighbour next; a move with more pieces still to go is shorter (chosen at its start, so the
    // speed never changes midway), the last one has the full 1000ms
    if (stepMode && Math.abs(i - shownP) > 1) { wantP = i; i = shownP + (i > shownP ? 1 : -1); } else wantP = -1;
    markList(i); stepNow = i; if (window.__broqRide) window.__broqRide(); // row, name, text, price, number, photo and the logo: one piece, together
    const rest = wantP >= 0 ? Math.abs(wantP - i) : 0, MS = rest ? (rest >= 3 ? 60 : rest === 2 ? 120 : 260) : 1000; window.__broqMS = MS; // a fast scroll: quick steps, the list never trails it by more than a step or two // a longer queue runs quicker, so the photo never lags the scroll for long
    const from = shownP, dir = i > from ? 1 : -1, num0 = numNow;
    const nw = firstPhoto(i);
    // the swirl does not vanish: the cut-out under the move keeps its live wash, which calms down on its own
    const hov = window.__broqSoft ? window.__broqSoft() : null; // { im, b } when the cut-out was showing
    const bakedOf = (im) => (hov && hov.im === im ? hov.b : im.getAttribute("src"));
    const us = dir < 0 ? nw : old, un = us.cloneNode();
    if (dir < 0) un.src = nw.getAttribute("src");
    un.className = "collab__under" + (us.classList.contains("is-cover") ? " is-cover" : ""); un.removeAttribute("data-c"); un.style.zIndex = ""; un.style.visibility = ""; prev.appendChild(un);
    const riseSrc = dir < 0 ? bakedOf(old) : nw.getAttribute("src");
    ims.forEach((im) => { im.classList.remove("was-on"); im.classList.toggle("is-on", im === nw); });
    nw.style.zIndex = ++zTop; nw.style.visibility = "hidden"; prev.classList.add("is-moving");
    // tiles: the new piece's strip comes in on the same move; going on, the old tiles leave under the photo's edge and the
    // new ones follow from the right; going back, the new ones come out from under the edge and push the old ones out
    const box = $("#collabAngles"), olds = $$(".cang", box), news = tilesFor(i, 0).map((q) => mkTile(i, q));
    const gap = parseFloat(getComputedStyle(box).columnGap) || 0;
    // a spacer keeps the incoming tiles fully outside the strip until they slide in (a piece with one or two tiles
    // would otherwise leave room for the new ones to pop up in view), and lets the leaving ones go fully out
    const sumW = (a) => a.reduce((w, el) => w + el.offsetWidth + gap, 0), sp = document.createElement("span"); sp.className = "cang-sp"; sp.setAttribute("aria-hidden", "true");
    const lead = dir > 0 ? olds : news; sp.style.cssText = `flex:none;width:${Math.max(0, box.clientWidth - sumW(lead))}px;height:1px`;
    if (dir > 0) box.append(sp, ...news); else box.prepend(...news, sp);
    const Dx = sumW(lead) + parseFloat(sp.style.width) + gap;
    const tl = [...box.children].map((el) => el.animate([{ transform: "translateX(0)" }, { transform: `translateX(${-Dx}px)` }],
      { duration: MS, fill: "both", easing: "cubic-bezier(.7,0,.3,1)", direction: dir < 0 ? "reverse" : "normal" }));
    showText(i, true); setNum(1, dir); ccur = i; shownP = i;
    const g = growInto({ box: prev, strip: null, thumb: null, h0: 24.7, src: riseSrc, ms: MS, under: un, reverse: dir < 0, fade: /\/broq\/bk\//.test(dir < 0 ? riseSrc : (un.getAttribute("src") || "")) || /\/broq\/md\/.*\.webp/.test(un.getAttribute("src") || "") ? .15 : .5,
      onEnd: () => { const back = pchg && pchg.back; pchg = null;
        [...(back ? news : olds), sp].forEach((el) => el.parentNode && el.parentNode.removeChild(el)); tl.forEach((x) => x.cancel());
        if (!brise) prev.classList.remove("is-moving"); nw.style.visibility = ""; un.parentNode && un.parentNode.removeChild(un);
        if (back) { ims.forEach((im) => im.classList.toggle("is-on", im === old)); old.style.zIndex = ++zTop; shownP = from; ccur = from; bpos = 0; }
        else { bpos = 0; inkOn($(".cnum", prev), D.collab[i].images[0].src); }
        if (wantP >= 0 && wantP !== shownP) { const w = wantP; wantP = -1; photoTo(w); } else { wantP = -1; requestAnimationFrame(() => window.__broqHover && window.__broqHover()); } } });
    pchg = { ...g, anims: [...g.anims, ...tl], from, to: i, back: false, dir, num0 };
  };
  // on hover over the big photo the wash comes alive (like the bestseller cards): the pre-set picture is swapped
  // unseen for the cut-out over a live copy of the same wash, which drifts; on leave it settles back, then the pre-set
  // picture returns. A slide change always starts from the pre-set picture.
  { const live = document.createElement("div"); live.className = "collab__live"; live.setAttribute("aria-hidden", "true"); prev.prepend(live);
    let anim = null, back = null, cur = null;
    const T = (u) => u.replace("/broq/bk/md/", "/broq/md/").replace(/\.jpg$/, ".webp");
    const restore = () => { if (cur && cur.im.getAttribute("src") === cur.t) cur.im.src = cur.b; cur = null; };
    let seen = false; // the swirl is always there, very slow; under the cursor it turns at its full speed
    const enter = () => { if (calmOS || !seen || brise || pchg) return; const im = $(".collab__ph.is-on", prev); if (!im) return;
      const b = im.getAttribute("src"); if (!b || !b.includes("/broq/bk/md/") || !mainSrc.some((m) => MD(m.src) === b)) return; if (anim) return;
      const t = T(b), q = new Image(); q.src = t;
      (q.decode ? q.decode() : Promise.resolve()).then(() => {
        if (!seen || anim || brise || pchg || im.getAttribute("src") !== b || !im.classList.contains("is-on")) return;
        clearTimeout(back); back = null;
        im.src = t; cur = { im, b, t };
        anim = true; if (window.__swirl) window.__swirl(true); else prev.classList.add("is-live");
      }).catch(() => {}); };
    const leave = () => { if (!anim) { restore(); return; } anim = null;
      if (window.__swirl) { clearTimeout(back); back = null; window.__swirl(false, () => { if (!anim) restore(); }); return; }
      prev.classList.remove("is-live");
      clearTimeout(back); back = setTimeout(() => { back = null; if (!anim) restore(); }, 720); };
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; seen ? enter() : leave(); }).observe(prev);
    window.__broqHover = enter;
    addEventListener("scroll", () => { clearTimeout(window.__bhT); window.__bhT = setTimeout(window.__broqHover, 120); }, { passive: true });
    window.__broqSoft = () => { const h = cur; anim = null; prev.classList.remove("is-live"); clearTimeout(back); back = null;
      if (window.__swirl) window.__swirl(false, () => { if (!anim) restore(); }); else restore(); return h; };
    window.__broqCalm = () => { anim = null; prev.classList.remove("is-live"); window.__swirl && window.__swirl(false); clearTimeout(back); back = null; restore(); };
  }
  { const ob = $(".collab__buy"), op = $("#collabOpt"); if (ob && op) ob.appendChild(op); }
  // size / variant picker: unfolds on hover or click, a pick closes it
  $("#collabOpt").addEventListener("click", (e) => {
    const box = $(".copt", e.currentTarget); if (!box) return;
    const li = e.target.closest("li[data-o]");
    if (li) { optSel[ccur] = +li.dataset.o; drawOpt(ccur); drawBuy(ccur); return; }
    if (e.target.closest(".copt__face")) box.classList.toggle("is-open");
  });
  $(".collab__buy").addEventListener("pointerleave", () => { const b = $(".copt", $("#collabOpt")); b && b.classList.remove("is-open"); });
  // pinned scroll: which step are we on
  const pinStart = () => { const r = coll.getBoundingClientRect(); return r.top + scrollY + parseFloat(getComputedStyle(coll).paddingTop) - parseFloat(getComputedStyle(stage).top || 0); };
  const pinned = () => pinMQ.matches && stage && getComputedStyle(stage).position === "sticky";
  // plays once: the first pass down steps through the pieces; after it (or as soon as the visitor turns back up
  // in the middle) the block becomes an ordinary one with the first piece chosen, until the page is reloaded
  let played = false, prevS = null, collapseT = 0;
  // after the last piece : EXIT more px of track in which the stage starts to move slowly and
  // reaches the scroll's own speed at its end (y = -EXIT*x^2/2, a pure function of the scroll); the block below sits
  // EXIT/2 closer, so nothing jumps and no gap opens when the stage lets go
  const EXIT = 360;
  const setTrack = () => { const on = pinned() && !played; coll.style.setProperty("--track", on ? D.collab.length * STEP + EXIT + "px" : "0px");
    coll.style.marginBottom = on ? -EXIT / 2 + "px" : ""; if (!on && stage) stage.style.translate = ""; };
  const exitMove = (s) => { if (!stage) return; const total = D.collab.length * STEP, x = Math.min(1, Math.max(0, (s - total) / EXIT));
    stage.style.translate = x > 0 ? `0 ${(-EXIT * x * x / 2).toFixed(2)}px` : ""; };
  const collapse = (keepStage) => { // remove the scroll track without anything moving on screen
    if (played) return; played = true;
    const H = document.documentElement; const b = H.style.scrollBehavior; H.style.scrollBehavior = "auto";
    // whatever is on screen stays exactly where it is (the browser may already compensate by itself: measure, don't assume)
    const anchor = keepStage ? stage : (coll.nextElementSibling || coll), before = anchor.getBoundingClientRect().top;
    setTrack(); const after = anchor.getBoundingClientRect().top;
    if (Math.abs(after - before) > .5) scrollTo({ top: scrollY + (after - before), behavior: "instant" }); H.style.scrollBehavior = b;
    pick(0); dispatchEvent(new Event("resize")); };
  setTrack(); pinMQ.addEventListener("change", setTrack);
  let raf = 0;
  // the broq mark on the model photo starts at the top (12px) and comes down to its place at the bottom while
  // the scroll plays the list, as a function of the scroll; once per load, it never goes back up
  let lk = 0, lastS = 0; const lgM = $(".collab__media"), lgL = lgM && $(".collab__logo", lgM);
  const rideLogo = (s) => { if (!lgL) return;
    if (reduced || !pinMQ.matches) { lgL.classList.remove("is-ride"); return; }
    const total = D.collab.length * STEP; if (played && lk < 1) lgL.classList.add("is-land"); lastS = s; lk = played ? 1 : Math.min(1, Math.max(0, s / total)); /* one smooth progress for the whole list (seamless) */ /* follows the scroll both ways, never ahead of the list by more than its own step (they went out of sync) */
    lgL.classList.add("is-ride"); if (!lgRaf) lgRaf = requestAnimationFrame(lgTick); };
  // the drawn logo follows that progress with a soft, frame-time based lag (~160ms): an even scroll gives an even ride
  let lgRaf = 0, lgCur = -1, lgT = 0;
  const lgTick = (now) => { lgRaf = 0; const dt = Math.min(50, now - (lgT || now)); lgT = now;
    if (lgCur < 0) lgCur = lk; else lgCur += (lk - lgCur) * (1 - Math.exp(-dt / 200));
    if (Math.abs(lk - lgCur) < .0005) lgCur = lk;
    const dist = lgM.clientHeight - lgL.offsetHeight - 24; lgL.style.setProperty("--lgy", (-dist * (1 - lgCur)).toFixed(2) + "px");
    if (lgCur !== lk) lgRaf = requestAnimationFrame(lgTick); else lgT = 0; };
  window.__broqRide = () => rideLogo(lastS);
  const onScroll = () => { raf = 0; if (!pinned()) { coll.classList.remove("is-pinned"); rideLogo(scrollY > pinStart() ? 1e9 : -1); if (window.__collabMark) window.__collabMark.style.visibility = ""; return; }
    const s = scrollY - pinStart();
    coll.classList.toggle("is-pinned", s >= -0.5);
    { // the wordmark whose track ends on the label (label's place in the flow = pin start + sticky top + logo slot)
      const lt = pinStart() + parseFloat(getComputedStyle(stage).top) + $(".collab__logoslot").offsetHeight; let bd = 40, best = null;
      $$(".flogo__track").forEach((tr) => { const d = Math.abs(tr.getBoundingClientRect().bottom + scrollY - lt); if (d < bd) { bd = d; best = tr.firstChild; } });
      if (window.__collabMark && window.__collabMark !== best) window.__collabMark.style.visibility = "";
      window.__collabMark = best; }
    if (window.__collabMark) window.__collabMark.style.visibility = s >= -0.5 && !played ? "hidden" : "";
    rideLogo(s);
    if (played) return;
    const total = D.collab.length * STEP; if (prevS == null || s > prevS) prevS = s; const back = s < prevS - 60; /* a real turn back (60px), not a wheel or trackpad wobble */
    /* turned back mid-play: the list simply plays backwards with the scroll (the logo rides back up too) */
    exitMove(s);
    if (s > total) { clearTimeout(collapseT); collapseT = setTimeout(() => { if (!played && coll.getBoundingClientRect().bottom < -innerHeight * .5) collapse(false); }, 450); } // only once the scroll has really stopped, far below // after a full pass, once scrolling has stopped and the block is above the screen
    if (s < 0 || s > total) return;
    pick(Math.min(D.collab.length - 1, Math.max(0, Math.floor(s / STEP + .6))), true); /* the list leads a little: the last piece is on before the block moves */
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(onScroll); }, { passive: true });
  let hovT = 0, mx = -1, my = -1, scT = 0; addEventListener("scroll", () => { scT = performance.now(); }, { passive: true });
  list.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; const moved = e.clientX !== mx || e.clientY !== my; mx = e.clientX; my = e.clientY;
    if (!moved || performance.now() - scT < 300) return; const li = e.target.closest("li"); if (!li || +li.dataset.c === lastPick) return;
    clearTimeout(hovT); hovT = setTimeout(() => pick(+li.dataset.c), 80); });
  list.addEventListener("pointerleave", () => clearTimeout(hovT));
  const goTo = (i) => { if (pinned()) scrollTo({ top: pinStart() + i * STEP + STEP / 2, behavior: reduced ? "auto" : "smooth" }); pick(i); };
  list.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) goTo(+li.dataset.c); });
  list.addEventListener("keydown", (e) => {
    const li = e.target.closest("li"); if (!li) return; const i = +li.dataset.c;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goTo(i); }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = Math.min(D.collab.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1))); $$("li", list)[n].focus(); goTo(n); }
  });
  pick(0); onScroll();
  const fitList = () => { list.style.setProperty("--lt", "0px"); list.style.setProperty("--lb", "0px"); return; // boxes, not letters, now (CSS)
    const lis = list.querySelectorAll("li"); if (!lis.length) return; const cs = getComputedStyle(lis[0]), cx = document.createElement("canvas").getContext("2d");
    cx.font = `${cs.fontSize} ${cs.fontFamily}`; const m = cx.measureText("К");
    const line = (li) => { const r = document.createRange(); r.selectNodeContents(li); const q = r.getClientRects()[0];
      return q.top + (q.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent; }; // baseline
    const L = list.getBoundingClientRect(), b0 = line(lis[0]), b1 = line(lis[lis.length - 1]);
    list.style.setProperty("--lt", (b0 - m.actualBoundingBoxAscent - L.top).toFixed(2) + "px");
    list.style.setProperty("--lb", (L.bottom - b1).toFixed(2) + "px"); };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fitList); addEventListener("resize", fitList);
  { const io = new IntersectionObserver((es, o) => { if (!es.some((e) => e.isIntersecting)) return; o.disconnect();
      $$(".collab__ph", prev).forEach((im) => { im.loading = "eager"; im.decode && im.decode().catch(() => {}); }); }, { rootMargin: "1600px 0px" });
    if (innerWidth > 767) io.observe(coll); } // phones have their own broq screen (app.js, broqHome)
  }

  // broq mark rises into the photo once, when the photo comes on screen
  { const cm = $(".collab__media"); if (cm) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { cm.classList.add("is-in"); io.disconnect(); } }), { threshold: .35 }); io.observe(cm); } }
  // Swirl: the wash under the piece slowly twists around the centre like paint in water while the cursor
  // is on the piece or on the names. Tiny WebGL canvas (low-res, the wash is soft anyway), drawn only
  // while active; it eases in and out, so at rest the CSS gradient shows unchanged.
  (() => {
    const pv = $(".collab__preview"); if (!pv) return; // back on: driven by the hover logic above (window.__swirl)
    // the painter: paints the swirl on any canvas; the shop pages use it too (window.__swirlOn)
    const painter = (cv) => {
    const gl = cv.getContext("webgl", { premultipliedAlpha: false, antialias: false }); if (!gl) return null;
    const vs = "attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
    const fs = `#ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif
      varying vec2 uv;uniform float t;uniform float k;
      vec3 blob(vec2 q,vec2 c,vec2 r,vec3 col,vec3 acc){float d=length((q-c)/r);return mix(acc,col,clamp(1.-d,0.,1.));}
      vec3 wash(vec2 q){ // same stops as the CSS wash (y down)
        vec3 a=mix(vec3(.859,.886,.875),vec3(.780,.808,.824),smoothstep(0.,.5,q.y));
        a=mix(a,vec3(.784,.784,.831),smoothstep(.5,1.,q.y));
        a=blob(q,vec2(.08,.06),vec2(.6,.45),vec3(.894,.918,.902),a);
        a=blob(q,vec2(.96,.08),vec2(.55,.45),vec3(.796,.851,.878),a);
        a=blob(q,vec2(.85,.78),vec2(.6,.45),vec3(.878,.816,.839),a);
        a=blob(q,vec2(.06,.82),vec2(.55,.45),vec3(.741,.749,.812),a);
        return a;}
      // paint in water (it must read): the wash keeps turning one way, the centre about once in 7s, the rim
      // slower, so spiral arms show. Two phases of the same flow cross-fade, each living 6s, so it never winds up
      // into thin threads. Colours a touch richer while it moves (same hues); k = 0 draws exactly the still wash.
      vec2 tw(vec2 d,float tt,float r){float ang=k*3.2*exp(-r*r*2.5)+k*tt*(1.4*exp(-r*r*3.)+.4);float s=sin(ang),co=cos(ang);vec2 w=vec2(co*d.x-s*d.y,s*d.x+co*d.y);w.x/=.8;return w;}
      float ar(float th,float r,float tt){return sin(3.*(th+k*3.2*exp(-r*r*2.5)+k*tt*(1.4*exp(-r*r*3.)+.4)*.5)-r*9.);}
      void main(){
        vec2 q=vec2(uv.x,1.-uv.y),c=vec2(.5),d=q-c; d.x*=.8;
        float r=length(d);
        float P=6.,a=fract(t/P),b=fract(t/P+.5),wa=1.-abs(2.*a-1.),wb=1.-wa;
        vec3 col=wash(c+tw(d,a*P,r))*wa+wash(c+tw(d,b*P,r))*wb;
        float l=dot(col,vec3(.299,.587,.114)); col=l+(col-l)*(1.+2.1*k); col=(col-.82)*(1.+.9*k)+.82;
        // three soft arms: a light one and two tinted, wound by the same twist (gone at k = 0)
        float th=atan(d.y,d.x), arm=ar(th,r,a*P)*wa+ar(th,r,b*P)*wb; // same two phases: it can turn for hours
        float ac=smoothstep(.04,.22,r); col=mix(col,vec3(.97,.98,1.),k*.32*ac*smoothstep(.35,1.,arm)); col=mix(col,vec3(.62,.66,.86),k*.22*ac*smoothstep(.35,1.,-arm));
        float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; // invisible dither: no bands
        gl_FragColor=vec4(col+n/255.,1.);}`;
    const sh = (ty, src) => { const o = gl.createShader(ty); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uT = gl.getUniformLocation(pr, "t"), uK = gl.getUniformLocation(pr, "k");
    return (t, k) => { if (gl.isContextLost()) return false; gl.uniform1f(uT, t % 6); gl.uniform1f(uK, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return true; }; }; // the flow repeats every 6
    window.__swirlOn = painter; if (calmOS) return;
    const cv = document.createElement("canvas"); cv.className = "collab__swirl"; cv.width = 186; cv.height = 248; pv.prepend(cv);
    const paint = painter(cv); if (!paint) { cv.remove(); return; }
    let rate = .12, drawn = 0; const fine = matchMedia("(hover: hover)");
    let on = false, k = 0, t0 = 0, raf = 0, last = 0, kFrom = 0, kT = 0;
    const SS = (x) => x * x * x * (x * (x * 6 - 15) + 10); // smootherstep: soft start and soft finish
    const frame = (now) => {
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      kT += dt; const D = on ? .8 : .9, x = Math.min(1, kT / D); k = kFrom + ((on ? 1 : 0) - kFrom) * SS(x); // in 1.2s, out 0.9s, from wherever it was
      const hot = fine.matches && pv.matches(":hover"); rate += ((hot ? 1 : .12) - rate) * (1 - Math.exp(-dt / .5));
      t0 += dt * k * rate; // the turning itself speeds up from zero with the twist
      if (k < 1 || rate > .15 || now - drawn > 45) { drawn = now; paint(t0, k); } // slow: some 20 pictures a second are plenty
      if (on || k > .003) raf = requestAnimationFrame(frame); else { raf = 0; last = 0; t0 = 0; cv.classList.remove("is-on"); const f = calm; calm = null; f && f(); }
    };
    let calm = null;
    // on: the canvas (k = 0 draws exactly the wash) shows at once and the twist eases in; off: it untwists, then hides
    const set = (v, done) => { if (v !== on) { kFrom = k; kT = 0; } on = v; if (v) { calm = null; cv.classList.add("is-on"); } else calm = done || null; if (!raf) raf = requestAnimationFrame(frame); };
    window.__swirl = set; pv.classList.add("has-swirl");
    // a lost WebGL context (the page has several): fall back to the CSS waves instead of a dead canvas
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; cv.remove(); pv.classList.remove("has-swirl"); if (window.__swirl === set) window.__swirl = null; const f = calm; calm = null; f && f(); });
  })();

  // Quiz banner video: loads only when the banner is near, plays only while on screen; with reduced motion the poster stays
  { const qv = $(".quiz__media"); if (qv && qv.tagName === "VIDEO" && !calmOS && "IntersectionObserver" in window) {
    new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { qv.src = qv.dataset.src; qv.preload = "auto"; o.disconnect(); } }), { rootMargin: "800px 0px" }).observe(qv);
    new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) qv.play().catch(() => {}); else qv.pause(); }), { threshold: .1 }).observe(qv);
  } }

  // ---------- Reviews ----------
  let rv = 0;
  const reviews = $("#reviews");
  // Layout (top to bottom): label, quote + author, arrows in the middle of the free space, product card
  // pressed to the bottom. The quote area is as tall as the longest review, so the arrows never jump.
  const revBody = (r) => `<p class="reviews__quote"><span class="reviews__hang" aria-hidden="true">"</span>${esc(r.text)}"</p>
        <div class="reviews__meta">${r.avatar ? `<img class="reviews__ava" src="${esc(R(r.avatar, 80))}" alt="">` : `<span class="reviews__ava"></span>`}<span><span class="reviews__author">${esc(r.author)}</span><span class="reviews__when">${esc(r.when)}</span></span></div>`;
  const revCard = (p) => `<article class="pcard pcard--mini">
          <div class="pcard__media"><img class="prod${p.img2 ? " has-alt" : ""}" src="${esc(R(p.img, 174))}" alt="${esc(p.name)}" decoding="async">${p.img2 ? `<img class="prod prod--alt" src="${esc(R(p.img2, 174))}" alt="" decoding="async">` : ""}</div>
          <div class="pcard__body"><div><p class="pcard__brand">${esc(p.brand)}</p><p class="pcard__name">${esc(p.name)} <span class="pcard__rate">★ ${p.rating.toFixed(1)} (${p.reviews})</span></p></div>
          <div>${addBtn(p.name, `${oldP(p.old)}<span>${uah(p.price)}</span>`)}</div></div></article>`;
  const prodOf = (r) => (typeof r.product === "number" ? D.bestsellers[r.product] : r.product);
  reviews.innerHTML = `<p class="reviews__label">відгуки</p>
      <div class="reviews__body"></div>
      <div class="reviews__nav"><div class="arrows reviews__arrows">
        <button class="prev" aria-label="Попередній відгук" data-rv="-1"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true"><path d="M5.5 3.5 10 8l-4.5 4.5" stroke="currentColor" stroke-width="1"/></svg></button>
        <button class="next" aria-label="Наступний відгук" data-rv="1"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true"><path d="M5.5 3.5 10 8l-4.5 4.5" stroke="currentColor" stroke-width="1"/></svg></button></div></div>
      <div class="reviews__foot"></div>`;
  const rBody = $(".reviews__body", reviews), rFoot = $(".reviews__foot", reviews);
  const fitReviews = () => { // reserve the longest review's height
    rBody.style.minHeight = ""; let hMax = 0;
    D.reviews.forEach((r) => { rBody.innerHTML = revBody(r); window.__nbspIn && window.__nbspIn(rBody); hMax = Math.max(hMax, rBody.offsetHeight); });
    rBody.style.minHeight = hMax + "px"; rBody.innerHTML = revBody(D.reviews[rv]);
  };
  const paintReview = () => {
    const r = D.reviews[rv];
    rBody.innerHTML = revBody(r); rFoot.innerHTML = revCard(prodOf(r));
    $(".reviews__arrows .prev", reviews).disabled = false; // endless
    $(".reviews__arrows .next", reviews).disabled = false;
  };
  let revAnims = [], revT = 0;
  reviews.addEventListener("click", (e) => {
    const s = e.target.closest("[data-rv]");
    if (!s || s.disabled) return;
    const dir = +s.dataset.rv;
    rv = (rv + dir + D.reviews.length) % D.reviews.length; // round and round
    if (reduced) return paintReview();
    // same feel as the slider copy: out with a short slide and fade, in from the other side, light staircase
    const D0 = 48 * dir, els = [rBody, rFoot];
    revAnims.forEach((x) => x.cancel()); clearTimeout(revT);
    revAnims = els.map((el, k) => el.animate([{ transform: "translateX(0)", opacity: 1 }, { transform: `translateX(${-D0 / 2.4}px)`, opacity: 0 }],
      { duration: 350, delay: k * 50, easing: "cubic-bezier(.7,0,1,.6)", fill: "forwards" }));
    revT = setTimeout(() => {
      revAnims.forEach((x) => x.cancel()); paintReview();
      revAnims = els.map((el, k) => el.animate([{ transform: `translateX(${D0}px)`, opacity: 0 }, { transform: "translateX(0)", opacity: 1 }],
        { duration: 450, delay: k * 50, easing: "cubic-bezier(0,.4,.3,1)", fill: "backwards" }));
    }, 450);
  });
  paintReview();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fitReviews);
  addEventListener("resize", fitReviews); addEventListener("reviews:fit", fitReviews);

  // ---------- Journal ----------
  // Journal cards: the picture opens from the bottom up (a transform mask: frame slides up, picture slides
  // back down inside it, settling from a slight zoom), then the text follows with a short lift. Once.
  $("#journal").innerHTML = D.journal.map((j) =>
    `<a href="#" class="jcard${j.big ? " jcard--big" : ""}"><div class="jcard__media"><div class="jcard__mask"><div class="jcard__pic">${j.video ? `<video data-src="${esc(j.video)}" poster="${esc(j.img)}" muted loop playsinline preload="none" aria-hidden="true"></video>` : `<img src="${esc(j.img)}" alt="" loading="lazy">`}</div></div></div><div class="jcard__body"><p class="jcard__tag">${esc(j.tag)}</p><p class="t-display-md jcard__title">${esc(j.title)}</p></div></a>`).join("");
  { const jr = $("#journal");
    if (!reduced && "IntersectionObserver" in window) { jr.classList.add("j-anim"); // (back to the journal's own appearance)
      new IntersectionObserver(([e], o) => { if (e.isIntersecting) { jr.classList.add("is-in"); o.disconnect(); } }, { threshold: .15 }).observe(jr); }
    $$("video", jr).forEach((v) => { if (calmOS || !("IntersectionObserver" in window)) return;
      new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { if (!v.getAttribute("src")) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }), { rootMargin: "200px 0px" }).observe(v); });
    $$(".jcard", jr).forEach((c, n) => c.style.setProperty("--jd", Math.min(n, 5) * 110 + "ms")); }
  // Journal: the big card first shows at the size of the others, in one even row; a short pause after the
  // pictures open, then it grows down and right from its top-left corner while its neighbours move right with it
  // (the 2px gaps stay). The picture keeps its crop (uniform scale), the caption rides with the bottom edge.
  // The section has its final height all along. Desktop only, once, transform only.
  { const jr = $("#journal"), big = jr && $(".jcard--big", jr);
    if (big && !reduced && matchMedia("(min-width: 1181px)").matches && "IntersectionObserver" in window) {
      const cards = $$(".jcard", jr), small = cards.find((c) => c !== big), after = cards.slice(cards.indexOf(big) + 1);
      const media = $(".jcard__media", big), body = $(".jcard__body", big);
      let st = null;
      const shrink = () => { const W = media.getBoundingClientRect().width, H = media.getBoundingClientRect().height, w = small.querySelector(".jcard__media").getBoundingClientRect().width; if (!W || !w) return null;
        const k = w / W; media.style.transformOrigin = "0 0"; media.style.transform = `scale(${k})`; body.style.transform = `translateY(${-(H * (1 - k)).toFixed(2)}px)`; body.style.clipPath = `inset(-4px ${(W - w).toFixed(2)}px -4px 0)`; // the caption stands from the start, cut to the small card's width so it never runs over the neighbour
        after.forEach((c) => (c.style.transform = `translateX(${-(W - w).toFixed(2)}px)`)); return { k, W, H, w }; };
      st = shrink();
      let done = false;
      const grow = () => { if (done) return; done = true; const E = { duration: 1000, easing: "cubic-bezier(.7,0,.3,1)" };
        const clear = () => { media.style.transform = ""; body.style.transform = ""; body.style.opacity = ""; body.style.clipPath = ""; after.forEach((c) => (c.style.transform = "")); };
        if (!st) return clear();
        const a1 = media.animate([{ transform: `scale(${st.k})` }, { transform: "scale(1)" }], E);
        body.animate([{ transform: body.style.transform, clipPath: body.style.clipPath }, { transform: "none", clipPath: "inset(-4px 0px -4px 0)" }], E); // rides down with the photo's bottom edge
        after.forEach((c) => c.animate([{ transform: c.style.transform }, { transform: "none" }], E));
        clear(); a1.finished.catch(() => {}); };
      const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect();
        setTimeout(grow, 1100 + 300); }, { threshold: .5 });
      io.observe(media);
      // flown past (already above the screen) or a reload further down: final look at once
      const past = () => { if (!done && jr.getBoundingClientRect().bottom < 0) { done = true; media.style.transform = ""; body.style.transform = ""; body.style.opacity = ""; body.style.clipPath = ""; after.forEach((c) => (c.style.transform = "")); io.disconnect(); } };
      addEventListener("scroll", past, { passive: true }); past();
    } }

  // ---------- Shopping benefits marquee (list doubled for a seamless loop) ----------
  const ben = D.benefits.map((x) => `<li><img src="${esc(x.icon)}" alt="">${esc(x.text)}</li>`).join("");
  $("#benefits").innerHTML = ben + ben.replace(/<li>/g, '<li aria-hidden="true">');

  // ---------- Carousel arrows ----------
  $$("[data-carousel]").forEach((sec) => {
    const rail = $(".rail", sec), prev = $(".prev", sec), next = $(".next", sec);
    if (!rail || !prev) return;
    const step = () => Math.max(rail.clientWidth * 0.8, 300);
    // endless (every row with arrows goes round in a circle): a copy of the row on each side; when the scroll
    // settles outside the middle set it jumps by one set width, which shows exactly the same picture
    let items = [...rail.children], W = 0;
    const loopCopies = () => { if (items.length < 2) return;
      const copy = (el) => { const c = el.cloneNode(true); c.setAttribute("aria-hidden", "true"); c.classList.add("is-clone"); c.removeAttribute("id");
        [c, ...$$(".jcard__media, .jcard__body", c)].forEach((x) => { x.style.transform = ""; x.style.opacity = ""; x.style.clipPath = ""; }); // copies show the final look
        $$("[id]", c).forEach((x) => x.removeAttribute("id")); $$("a, button, input, [tabindex]", c).forEach((x) => x.setAttribute("tabindex", "-1"));
        if (c.matches("a")) c.setAttribute("tabindex", "-1");
        $$("video[data-src]", c).forEach((v) => { v.src = v.dataset.src; v.autoplay = true; }); return c; };
      rail.prepend(...items.map(copy)); rail.append(...items.map(copy)); };
    loopCopies();
    rail.__refill = (nodes) => { rail.replaceChildren(...nodes); items = [...nodes]; loopCopies(); cut(); home(); sync(); }; // other cards in the same endless row
    const measure = () => { if (items.length < 2) return; W = rail.children[items.length * 2].offsetLeft - items[0].offsetLeft; };
    const home = () => { measure(); if (W) { const sb = rail.style.scrollBehavior; rail.style.scrollBehavior = "auto"; rail.scrollLeft += 0; rail.scrollLeft = W + (rail.scrollLeft % W || 0) * 0; rail.style.scrollBehavior = sb; } };
    const wrap = () => { if (!W) return; const x = rail.scrollLeft; let d = 0; if (x < W * .5) d = W; else if (x > W * 1.5) d = -W; if (!d) return;
      const sb = rail.style.scrollBehavior, ss = rail.style.scrollSnapType; rail.style.scrollBehavior = "auto"; rail.style.scrollSnapType = "none"; rail.scrollLeft = x + d; rail.style.scrollBehavior = sb; rail.style.scrollSnapType = ss; };
    let wt = 0; const settle = () => { clearTimeout(wt); wt = setTimeout(wrap, 140); };
    const sync = () => {
      // nothing (or only a few px) to scroll: the row stands still and the arrows hide
      const none = rail.scrollWidth - rail.clientWidth < 8;
      sec.classList.toggle("is-static", none); rail.classList.toggle("is-static", none);
      prev.disabled = false; next.disabled = false; // always black and active
      settle();
    };
    // the left margin stays empty: the row is cut on the line where its first card starts
    const cut = () => { if (items.length < 2) return; const pl = parseFloat(getComputedStyle(rail).paddingLeft) || 0, r = rail.getBoundingClientRect();
      rail.style.clipPath = `inset(-100vh -100vw -100vh ${Math.max(0, pl).toFixed(1)}px)`; };
    cut(); addEventListener("resize", cut);
    home(); addEventListener("load", home); addEventListener("resize", () => { const k = W ? (rail.scrollLeft - W) / W : 0; measure(); if (W) rail.scrollLeft = W + k * W; });
    prev.addEventListener("click", () => rail.scrollBy({ left: -step(), behavior: reduced ? "auto" : "smooth" }));
    next.addEventListener("click", () => rail.scrollBy({ left: step(), behavior: reduced ? "auto" : "smooth" }));
    rail.addEventListener("scroll", sync, { passive: true });
    addEventListener("resize", sync);
    sync();
  });

  // ---------- Newsletter ----------
  $("#newsForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#email"), msg = $("#newsMsg");
    if (!input.checkValidity() || !input.value) { msg.textContent = "Перевір, будь ласка, email"; input.focus(); return; }
    msg.textContent = "Дякуємо! Промокод HELLO-10 дає знижку ( 10% ) на перше замовлення ✩";
    e.target.reset();
  });

  // ---------- SEO text ----------
  $("#seoMore").addEventListener("click", (e) => {
    const t = $("#seoText"), open = t.classList.toggle("is-open");
    const b = e.currentTarget, w = b.querySelector(".lk__w"), tn = w ? w.firstChild : null;
    if (tn && tn.nodeType === 3) tn.nodeValue = open ? "Згорнути" : "Розгорнути"; else b.textContent = open ? "Згорнути" : "Розгорнути";
    b.setAttribute("aria-expanded", open);
  });

  // ---------- Header "..." menu ----------
  const hmore = $(".hmore"), hbtn = $(".hmore__btn");
  hbtn.addEventListener("click", (e) => { e.stopPropagation(); const o = hmore.classList.toggle("is-open"); hbtn.setAttribute("aria-expanded", o); if (e.detail > 0) hbtn.blur(); });
  document.addEventListener("click", (e) => { if (!hmore.contains(e.target)) { hmore.classList.remove("is-open"); hbtn.setAttribute("aria-expanded", false); } });

  // ---------- Reveal on scroll ----------
  // Sections and cards rise in softly as they enter the viewport; cards in a row are staggered.
  // Text blocks rise in softly. Pictures open through a mask that grows from the top
  // down: the picture and any text in it stay put, only the mask's bottom edge travels. A row opens as a staircase
  // (next one starts while the one before is still opening); bundle а б в г the same. Once per load; the first
  // screen and the footer are left alone (the footer comes up as one still block).
  const groups = [
    [".stories__head, .story", 60], [".sec-head", 0], [".catalog-promo__inner", 0], // stories keep their old rise (the mask is not for them)
    ["#categories .ccard", 80], // (categories: their old rise, as on the 0901 save)
    [".bundle__text, .bundle__buy", 90], [".spot > *", 60], // (gloss block: as on the save)
    [".about__panel", 120], [".collab__media, .collab__list, .collab__preview, .collab__buy", 100], // (broq: as on the save)
    [".loyalty, .reviews", 140], // (reviews + BEAUTY COINS: as on the save)
  ];
  const pics = [ // one entry per row: its items open in order, STEP apart
    ["#bestsellers .pcard"], /* categories: no reveal (back to the 0901 save) */ /* bundle thumbs: no reveal */ [".bitem__m"], /* broq: no reveal (back to the 0901 save) */ // the photo rectangles only: names, prices, letters stand from the start
    /* quiz banner and About photo: opened by the scroll itself (below); gloss ball and broq: no reveal */
    // (reviews and BEAUTY COINS: no picture reveal at all)
    // (journal: its own appearance)
  ];
  const STEP = Math.round(120 * REVEAL_K); // base 120ms between neighbours, same factor
  const MDUR = (h) => Math.round(REVEAL_K * Math.min(1900, Math.max(1500, 1500 + (h - 400)))); /* base 1500-1900ms (the first soft version), times REVEAL_K (35% faster) */
  if (!reduced && "IntersectionObserver" in window) {
    const firstScreen = (el) => scrollY < 10 && el.getBoundingClientRect().top < innerHeight * .9;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        /* reveal the whole row together: cards scrolled off sideways in a rail would otherwise stay 20px low (a staircase) */
        const row = en.target.parentElement.querySelectorAll(":scope > .reveal:not(.is-in)");
        /* a looping rail (categories): the staircase runs over the cards on screen, left to right; copies off screen just stand */
        if (en.target.closest("#categories")) { let k = 0; [...row].concat(en.target).filter((v, i, x) => x.indexOf(v) === i).sort((p, q) => p.getBoundingClientRect().left - q.getBoundingClientRect().left)
          .forEach((el) => { const r = el.getBoundingClientRect(); const on = r.right > 0 && r.left < innerWidth; el.style.setProperty("--d", on ? (k++ * 80) + "ms" : "0ms"); }); }
        [en.target, ...row].forEach((el) => { el.classList.add("is-in"); io.unobserve(el); });
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    groups.forEach(([sel, step]) => {
      const els = $$(sel);
      els.forEach((el, n) => {
        if (firstScreen(el) && !el.closest(".stories")) return; // (stories: exactly as before)
        el.classList.add("reveal");
        el.style.setProperty("--d", Math.min(n, 6) * step + "ms");
        io.observe(el);
      });
    });
    // pictures: decoded before the mask starts (else it would open on nothing); the clip goes away entirely after
    // the mask waits until every picture in its row is loaded AND decoded (the product must already stand in its
    // wash when the mask opens, never arrive later); a picture that never comes does not hold the row forever (4s)
    const ready = (im) => { im.loading = "eager"; const dec = () => (im.decode ? im.decode().catch(() => {}) : null);
      return im.complete && im.naturalWidth ? dec() : new Promise((r) => { im.addEventListener("load", () => Promise.resolve(dec()).then(r), { once: true }); im.addEventListener("error", r, { once: true }); }); };
    // a video: its poster (or, with none, its first frame) must be ready too, so the mask opens on the picture
    const vready = (v) => v.poster ? ready(Object.assign(new Image(), { src: v.poster })) : (v.readyState >= 2 ? null : new Promise((r) => { if (!v.getAttribute("src") && v.dataset.src) { v.src = v.dataset.src; v.preload = "auto"; } v.addEventListener("loadeddata", r, { once: true }); v.addEventListener("error", r, { once: true }); }));
    const decodeIn = (el) => Promise.race([Promise.all($$("img:not(.prod--alt):not(.bitem__alt)", el).concat(el.tagName === "IMG" ? [el] : []).map(ready).concat($$("video", el).concat(el.tagName === "VIDEO" ? [el] : []).map(vready))), new Promise((r) => setTimeout(r, 4000))]);
    const DL = (el, n) => (el.matches(".bitem__m") ? [0, 390, 640, 1100][n] ?? n * STEP : n * STEP); // bundle а-г: felt, uneven, natural
    const open = (els) => { els.forEach((el, n) => { el.style.setProperty("--md", DL(el, n) + "ms"); el.style.setProperty("--mdur", MDUR(el.offsetHeight) + "ms"); });
      // bestsellers: a wave that dies down: each gap 0.7 of the one before (80, 56, 39...), each opening a bit
      // shorter (1000 -> 700ms); cards outside the screen add no delay and simply stand open
      const bs = els.filter((el) => el.matches("#bestsellers .pcard")); if (bs.length) { const vw = innerWidth;
        const vis = bs.filter((el) => { const r = el.getBoundingClientRect(); return r.right > 0 && r.left < vw; }).sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left);
        bs.forEach((el) => { const k = vis.indexOf(el); if (k < 0) { el.style.transitionDuration = "0ms"; el.style.transitionDelay = "0ms"; return; }
          let d = 0; for (let j = 0; j < k; j++) d += 80 * Math.pow(.7, j);
          el.style.transitionDelay = Math.round(d) + "ms"; el.style.transitionDuration = Math.round(1000 - 300 * k / Math.max(1, vis.length - 1)) + "ms"; }); }
      Promise.all(els.map(decodeIn)).then(() => requestAnimationFrame(() => els.forEach((el, n) => {
        if (el.__open) { el.classList.add("is-in"); el.__open(DL(el, n)); return; } // its own longer mask (journal's first card)
        if (el.__cover) { el.classList.add("is-in"); const cv = el.__cover, gone = () => cv.parentNode && cv.parentNode.removeChild(cv);
          cv.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(100% 0 0 0)" }], { duration: el.matches(".ccard__media") ? 1000 : MDUR(el.offsetHeight), delay: DL(el, n), easing: el.matches(".ccard__media") ? "cubic-bezier(.7,0,.3,1)" : "cubic-bezier(.37,0,.63,1)", fill: "both" } /* categories: the journal's grow curve */).finished.then(gone, gone); return; }
        el.classList.add("is-in"); setTimeout(() => el.classList.add("mrev-done"), MDUR(el.offsetHeight) + 100 + DL(el, n)); }))); };
    // (a fully clipped picture never reports itself as visible: its parent, which is not clipped, is watched instead)
    // start by the picture's own geometry (a clipped picture reports no visibility; its section's first pixel is too early
    // for a tall one): once its top is 18% of the screen up from the bottom edge, or it is already above that
    const pending = [];
    const check = () => { chkR = 0; const lim = innerHeight * .82;
      for (let i = pending.length - 1; i >= 0; i--) { const row = pending[i], t = Math.min(...row.map((el) => el.getBoundingClientRect().top)), h = Math.max(...row.map((el) => el.offsetHeight));
        if (t < (h >= 600 ? Math.min(lim, innerHeight - h * .45) : lim)) /* a tall picture (gloss ball, About) waits until it is well in view, so its mask is seen */ { pending.splice(i, 1); row.forEach((el) => (el.__q = 1)); open(row); } } };
    let chkR = 0; const kick = () => { if (!chkR) chkR = requestAnimationFrame(check); };
    addEventListener("scroll", kick, { passive: true }); addEventListener("resize", kick); addEventListener("load", kick); setTimeout(kick, 300);
    const pre = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { pre.unobserve(en.target); $$("img", en.target).forEach((im) => { im.loading = "eager"; im.decode && im.decode().catch(() => {}); }); } }), { rootMargin: "900px 0px" });
    pics.forEach(([sel]) => { const row = $$(sel).filter((el) => !el.closest("footer")); if (!row.length) return;
      if (row.some(firstScreen)) { row.forEach((el) => el.__done && el.__done()); return; }
      row.forEach((el) => { pre.observe(el);
        if (el.__open) return;
        // cards whose text lies on the picture (badges, heart, category letter): the text stands from the first frame
        // and only the picture opens: a cover in the page's colour, under the text, slides off downwards
        // (same edge, same curve as the mask). A white letter keeps a black twin on the cover, cut by the same edge.
        if (el.matches(".pcard__media, .ccard__media") && !el.closest("#bestsellers")) { const cv = document.createElement("span"); cv.className = "mcover"; cv.setAttribute("aria-hidden", "true");
          const ims = $$("img", el), last = ims[ims.length - 1]; last ? last.after(cv) : el.prepend(cv);
          $$(":scope > .t-caption", el).forEach((t) => { const tw = t.cloneNode(true), cs = getComputedStyle(t);
            Object.assign(tw.style, { position: "absolute", left: t.offsetLeft + "px", top: t.offsetTop + "px", margin: 0, color: "#000", font: cs.font, letterSpacing: cs.letterSpacing, whiteSpace: "nowrap" }); cv.appendChild(tw); });
          el.__cover = cv; return; }
        el.classList.add("mrev"); });
      pending.push(row); });
    document.documentElement.classList.add("anim");
  }

  // Quiz banner and About photo: the mask follows the scroll. The open height is a direct function of the scroll
  // (faster scroll, faster opening; stop, it stops; back, it closes). The last 12px at either end go by themselves (a
  // short ease), and once fully open it stays open. Only the edge moves; the picture never moves or scales.
  { const els = $$(".quiz__banner, .about__media");
    if (els.length && !reduced && window.ScrollTimeline) { // on the compositor (it shook while scrolling): the edge is a
      // linear function of the scroll, open edge 12px above the screen bottom; once fully open it stays open
      const sc = document.documentElement;
      const st = els.map((el) => ({ el, an: null, done: false, a: 0, b: 0 }));
      const build = () => st.forEach((o) => { if (o.done) return; if (o.an) o.an.cancel(); o.an = null;
        const max = sc.scrollHeight - innerHeight, r = o.el.getBoundingClientRect(), h = r.height, top = r.top + scrollY; if (max <= 0 || !h) return;
        o.a = top - innerHeight + 12; o.b = o.a + h; // scroll where the edge starts / where it is fully open
        if (scrollY >= o.b) { o.done = true; o.el.style.clipPath = ""; return; } // a reload lower down = open
        o.el.style.clipPath = "";
        const A = Math.max(0, o.a) / max, B = Math.min(max, o.b) / max, endPx = Math.max(0, o.b - Math.min(max, o.b));
        o.an = o.el.animate([{ offset: 0, clipPath: `inset(0 0 ${h}px 0)` }, { offset: A, clipPath: `inset(0 0 ${(h - Math.max(0, -o.a)).toFixed(1)}px 0)` },
          { offset: Math.max(A, B), clipPath: `inset(0 0 ${endPx.toFixed(1)}px 0)` }, { offset: 1, clipPath: `inset(0 0 ${endPx.toFixed(1)}px 0)` }],
          { timeline: new ScrollTimeline({ source: sc, axis: "block" }), fill: "both", easing: "linear" }); });
      let rt = 0; const later = () => { clearTimeout(rt); rt = setTimeout(build, 150); };
      addEventListener("resize", later); addEventListener("load", later); new ResizeObserver(later).observe(document.body); build();
      addEventListener("scroll", () => st.forEach((o) => { if (!o.done && o.an && scrollY >= o.b - 1) { o.done = true; o.an.cancel(); o.an = null; o.el.style.clipPath = ""; } }), { passive: true });
    } else if (els.length && !reduced) {
      const st = els.map((el) => ({ el, cur: -1, done: false, t0: 0 }));
      const set = (o, px) => { o.cur = px; o.el.style.clipPath = `inset(0 0 ${Math.max(0, o.el.offsetHeight - px).toFixed(1)}px 0)`; };
      let raf = 0, last = 0;
      const frame = (now) => { raf = 0; const ih = innerHeight; let anim = false;
        st.forEach((o) => { if (o.done) return; const r = o.el.getBoundingClientRect(), h = r.height || 1;
          let tg = Math.min(h, Math.max(0, ih - 12 - r.top)); const p = tg / h; // the open edge stands 12px above the screen bottom all the way
          if (o.cur < 0) { if (p >= 1) { o.done = true; o.el.style.clipPath = ""; return; } set(o, tg <= 12 ? 0 : tg); return; } // first look: a reload lower down = open
          if (tg >= h - 12) tg = h; else if (tg <= 12) tg = 0; // the last 12px: by itself
          const snap = tg === h || tg === 0;
          if (snap && Math.abs(o.cur - tg) > .5) { const dt = Math.min(64, now - (last || now)); set(o, o.cur + (tg - o.cur) * (1 - Math.exp(-dt / 70))); anim = true; } // ~250ms ease
          else set(o, tg);
          if (o.cur >= h - .5 && tg === h) { o.done = true; o.el.style.clipPath = ""; } });
        last = now; if (anim) raf = requestAnimationFrame(frame); else last = 0; };
      const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
      addEventListener("scroll", kick, { passive: true }); addEventListener("resize", kick); kick();
    } }

  paintCounts();

  // Story rings spin only while the block is on screen
  const storiesSec = $(".stories");
  if (storiesSec) new IntersectionObserver(([e]) => storiesSec.classList.toggle("is-live", e.isIntersecting)).observe(storiesSec);
  // Hover a story with a video: the logo and shade fade out through blur and a short muted loop plays in the circle.
  // The file is only fetched on the first hover; on leave it stops and the picture with the logo comes back.
  $$(".story").forEach((st) => {
    const v = st.querySelector("video"); if (!v) return;
    // (it sometimes stuck half-way) the play() promise can settle after the cursor has already left, so the
    // class is only added while the cursor is really on the circle, and the stop checks that flag, not the class
    let hov = false, stopT = 0;
    const on = () => { if (hov && !v.paused) st.classList.add("is-playing"); };
    v.addEventListener("playing", on);
    st.addEventListener("pointerenter", () => {
      hov = true; clearTimeout(stopT);
      if (!v.src) v.src = v.dataset.src;
      const pr = v.play(); if (pr) pr.then(on, () => {});
    });
    st.addEventListener("pointerleave", () => { hov = false; st.classList.remove("is-playing"); clearTimeout(stopT);
      stopT = setTimeout(() => { if (!hov) { v.pause(); v.currentTime = 0; } }, 350); });
  });


  // ---------- Living wordmark: a letter morphs under the cursor ----------
  // Hovering a letter of a big Kimera logo makes its outline breathe: every node and handle drifts on a
  // smooth, slowly changing flow field (nearby points move together, so counters in e/a never collapse).
  // The baseline is iron: points on it never move vertically and nothing goes below it. Each letter is
  // fenced between the mid-gaps to its neighbours, so it never touches them. Moving to another letter
  // lets the first ease back to its true shape while the new one eases out, at the same speed.
  // Only active letters are recomputed; the loop sleeps when nothing moves. Off for reduced motion.
  if (!calmOS) {
    const BASE = 78.4645, AMP = 24, EASE_MS = 380; // strength matched to the sketch (Figma 2709-5961)
    const parse = (d) => { // -> [{c:'M'|'L'|'C'|'Z', p:[x,y,...]}] in absolute coords
      const tok = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:e-?\d+)?/g); const out = [];
      let i = 0, cmd = "", x = 0, y = 0, sx = 0, sy = 0;
      const num = () => parseFloat(tok[i++]);
      while (i < tok.length) {
        if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
        const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
        if (C === "Z") { out.push({ c: "Z", p: [] }); x = sx; y = sy; continue; }
        if (C === "M" || C === "L") { let nx = num(), ny = num(); if (rel) { nx += x; ny += y; } x = nx; y = ny;
          if (C === "M") { sx = x; sy = y; out.push({ c: "M", p: [x, y] }); cmd = rel ? "l" : "L"; } else out.push({ c: "L", p: [x, y] }); }
        else if (C === "H") { let nx = num(); if (rel) nx += x; x = nx; out.push({ c: "L", p: [x, y] }); }
        else if (C === "V") { let ny = num(); if (rel) ny += y; y = ny; out.push({ c: "L", p: [x, y] }); }
        else if (C === "C") { const q = [num(), num(), num(), num(), num(), num()]; if (rel) for (let k = 0; k < 6; k += 2) { q[k] += x; q[k + 1] += y; }
          x = q[4]; y = q[5]; out.push({ c: "C", p: q }); }
        else i++; // unsupported: skip
      }
      return out;
    };
    const build = (paths) => {
      const L = paths.map((el) => { const segs = parse(el.getAttribute("d")); let x0 = 1e9, x1 = -1e9, y0 = 1e9;
        segs.forEach((s) => { for (let k = 0; k < s.p.length; k += 2) { x0 = Math.min(x0, s.p[k]); x1 = Math.max(x1, s.p[k]); y0 = Math.min(y0, s.p[k + 1]); } });
        return { el, d0: el.getAttribute("d"), segs, x0, x1, y0, amp: 0, target: 0, ph: [0, 0, 0, 0] }; }).sort((a, b) => a.x0 - b.x0);
      L.forEach((l, k) => { // the fence: halfway into the gap to each neighbour
        l.lo = k ? (L[k - 1].x1 + l.x0) / 2 + .2 : l.x0 - 6; l.hi = k < L.length - 1 ? (l.x1 + L[k + 1].x0) / 2 - .2 : l.x1 + 6; });
      return L;
    };
    const sets = new Map(); // path container -> letters
    const instances = [];
    $$("svg.logo").filter((svg) => !svg.closest(".footer__wordmark")).forEach((svg) => { // the footer one just stands still
      const u = svg.querySelector("use"); const host = u ? document.querySelector(u.getAttribute("href")) : (svg.querySelector("#kimeraLogo") || svg);
      if (!host) return;
      if (!sets.has(host)) { const ps = $$("path", host); if (ps.length < 5) return; sets.set(host, build(ps)); }
      instances.push({ svg, letters: sets.get(host) });
    });
    // the travelling logos are created later: pick them up when they appear
    const addLate = () => $$(".flogo svg.logo").forEach((svg) => { if (!instances.some((n) => n.svg === svg)) { const host = document.querySelector("#kimeraLogo"); if (sets.has(host)) instances.push({ svg, letters: sets.get(host) }); } });
    let raf = 0, t0 = performance.now(), last = performance.now();
    const shape = (l, t) => {
      const a = l.amp * AMP, [p1, p2, p3, p4] = l.ph;
      return l.segs.map((s) => {
        if (s.c === "Z") return "Z";
        const q = [];
        for (let k = 0; k < s.p.length; k += 2) {
          const x = s.p[k], y = s.p[k + 1];
          const w = Math.min(1, Math.max(0, (BASE - y) / BASE)); // 0 on the baseline, 1 at the top: feet stay, tops sway
          let dx = a * w * (Math.sin(y * .09 + t * 1.5 + p1) + .8 * Math.sin(x * .13 - t * 1.1 + p2) + .5 * Math.sin((x + y) * .05 + t * 2.1 + p4)) / 2.3;
          let dy = a * w * ((Math.sin(x * .11 - t * 1.3 + p3) + .6 * Math.sin(y * .1 + t * .9 + p4) + .4 * Math.sin((x - y) * .06 - t * 1.9 + p1)) / 2 * .8
            - .55 * (.6 + .4 * Math.sin(t * 1.2 + x * .04 + p3))); // tops are drawn upward, breathing
          let nx = Math.min(l.hi, Math.max(l.lo, x + dx)), ny = Math.max(-22, Math.min(BASE, y + dy));
          if (y >= BASE - .01) ny = y; // baseline points stay exactly on it
          q.push(nx.toFixed(2), ny.toFixed(2));
        }
        return s.c + q.join(" ");
      }).join("");
    };
    const tick = (now) => {
      const dt = Math.min(64, now - last); last = now; const t = (now - t0) / 1000 * 2.3; // lively: ~2.3x faster
      let busy = false;
      sets.forEach((letters) => letters.forEach((l) => {
        if (l.amp === l.target && l.amp === 0) return;
        const step = dt / EASE_MS; l.amp = l.target > l.amp ? Math.min(l.target, l.amp + step) : Math.max(l.target, l.amp - step);
        const e = l.amp < .5 ? 2 * l.amp * l.amp : 1 - Math.pow(-2 * l.amp + 2, 2) / 2; // ease in-out
        const keep = l.amp; l.amp = e;
        if (keep === 0 && l.target === 0) l.el.setAttribute("d", l.d0); else l.el.setAttribute("d", shape(l, t));
        l.amp = keep; busy = true;
      }));
      raf = busy ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    let hot = null;
    let lastEv = null;
    const hit = (ev) => {
      lastEv = ev;
      if (document.documentElement.classList.contains("is-intro")) return; // the full-screen title intro ignores hover
      addLate();
      let found = null;
      for (const n of instances) {
        const r = n.svg.getBoundingClientRect(); if (!r.width || ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) continue;
        const vb = n.svg.viewBox.baseVal, x = vb.x + (ev.clientX - r.left) / r.width * vb.width;
        found = n.letters.find((l) => x >= l.x0 && x <= l.x1) || null; if (found) break;
      }
      if (found === hot) return;
      if (hot) hot.target = 0;
      if (found) { found.target = 1; if (found.amp === 0) found.ph = [0, 0, 0, 0].map(() => Math.random() * 6.28); }
      hot = found; wake();
    };
    if (!reduced) addEventListener("pointermove", hit, { passive: true });
    addEventListener("intro:done", () => { if (lastEv) hit(lastEv); }); // cursor already on a letter: it starts to live, eased in
    // Liquid drop (the reference video, merged with the breathing above): an invisible drop follows the cursor with a
    // soft lag; near it the letters swell and run together with their neighbours in smooth bridges, small counters
    // close, and behind it they come apart again. A "goo" filter (blur, then a hard alpha threshold: crisp edges) is
    // drawn over the logo only inside a soft circle around the drop, so the rest of the word stays exactly as drawn.
    // Leaving: the drop shrinks to nothing in ~0.75s and the extra layer is removed (the logo at rest is untouched).
    const NS = "http://www.w3.org/2000/svg"; let gooN = 0;
    const mk = (tag, at, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; };
    const gooOf = (n) => { if (n.goo) return n.goo; const id = "kgoo" + ++gooN, svg = n.svg;
      const defs = mk("defs", {}, svg);
      const f = mk("filter", { id: id + "f", x: "-20%", y: "-40%", width: "140%", height: "180%", "color-interpolation-filters": "sRGB" }, defs);
      mk("feGaussianBlur", { in: "SourceGraphic", stdDeviation: "8.5", result: "b" }, f);
      mk("feColorMatrix", { in: "b", type: "matrix", values: "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 17 -7.9", result: "g" }, f); /* a soft threshold: round drops with a slightly blurred edge, counters stay open */
      const rg = mk("radialGradient", { id: id + "r" }, defs); mk("stop", { offset: "0%", "stop-color": "#fff" }, rg); mk("stop", { offset: "62%", "stop-color": "#fff" }, rg); mk("stop", { offset: "100%", "stop-color": "#fff", "stop-opacity": "0" }, rg);
      const rk = mk("radialGradient", { id: id + "k" }, defs); mk("stop", { offset: "0%", "stop-color": "#000" }, rk); mk("stop", { offset: "30%", "stop-color": "#000" }, rk); mk("stop", { offset: "58%", "stop-color": "#000", "stop-opacity": "0" }, rk); /* fades back in only where the liquid is still fully drawn: no grey overlap */
      /* the drawn logo fades out where the liquid fades in: no hard circle, no sharp corners of the plain letters under the drop */
      const im = mk("mask", { id: id + "i", maskUnits: "userSpaceOnUse", x: "-400", y: "-200", width: "1200", height: "500" }, defs);
      mk("rect", { x: -400, y: -200, width: 1200, height: 500, fill: "#fff" }, im); const ic = mk("circle", { cx: 0, cy: 0, r: 0, fill: `url(#${id}k)` }, im);
      const base = mk("g", { mask: `url(#${id}i)` }); [...svg.childNodes].forEach((c) => { if (c !== defs) base.appendChild(c); }); svg.appendChild(base);
      const m = mk("mask", { id: id + "m", maskUnits: "userSpaceOnUse", x: "-400", y: "-200", width: "1200", height: "500" }, defs);
      const mc = mk("circle", { cx: 0, cy: 0, r: 0, fill: `url(#${id}r)` }, m); /* soft edge: the effect fades out with distance */
      const outer = mk("g", { mask: `url(#${id}m)`, "pointer-events": "none" }, svg); outer.style.display = "none";
      const inner = mk("g", { filter: `url(#${id}f)` }, outer);
      mk("use", { href: "#kimeraLogo" }, inner);
      const blob = mk("circle", { cx: 0, cy: 0, r: 0, fill: "currentColor" }, inner);
      const fig = mk("path", { fill: "currentColor" }, inner); fig.style.display = "none"; // phones: the drop takes another shape on every run
      return (n.goo = { outer, mc, ic, base, svg, defs, blob, fig, blur: f.firstChild, shape: null, x: 0, y: 0, tx: 0, ty: 0, r: 0, tr: 0, on: false }); };
    let gRaf = 0, gLast = 0, gHot = null;
    const gTick = (now) => { gRaf = 0; const dt = Math.min(48, now - (gLast || now)); gLast = now; let busy = false;
      instances.forEach((n) => { const g = n.goo; if (!g || (!g.on && g.r === 0)) return;
        const kp = 1 - Math.exp(-dt / 110), kr = 1 - Math.exp(-dt / (g.tr > g.r ? 160 : 190)); // the drop trails the cursor
        g.x += (g.tx - g.x) * kp; g.y += (g.ty - g.y) * kp; g.r += (g.tr - g.r) * kr; if (g.tr === 0 && g.r < .15) g.r = 0;
        const cy = Math.min(g.y, BASE + 2.5 - g.r * .62); // the drop barely dips under the baseline (2-3px)
        if (g.shape) { const q = g.shape, R = g.r * .62, a = q.turn * (g.x - q.x0) / (q.x1 - q.x0); g.fig.setAttribute("transform", `translate(${g.x.toFixed(2)} ${cy.toFixed(2)}) rotate(${a.toFixed(1)}) scale(${(R * q.w).toFixed(3)} ${(R * q.h).toFixed(3)})`); }
        g.blob.setAttribute("cx", g.x.toFixed(2)); g.blob.setAttribute("cy", cy.toFixed(2)); g.blob.setAttribute("r", g.shape ? 0 : (g.r * .62).toFixed(2));
        g.mc.setAttribute("cx", g.x.toFixed(2)); g.mc.setAttribute("cy", cy.toFixed(2)); g.mc.setAttribute("r", (g.r * 3.2).toFixed(2));
        g.ic.setAttribute("cx", g.x.toFixed(2)); g.ic.setAttribute("cy", cy.toFixed(2)); g.ic.setAttribute("r", (g.r * 3.2).toFixed(2));
        [...g.svg.childNodes].forEach((c) => { if (c !== g.defs && c !== g.base && c !== g.outer) g.base.appendChild(c); });
        g.outer.style.display = g.r > 0 ? "" : "none";
        if (g.r > 0 || g.on) busy = true; });
      if (busy) gRaf = requestAnimationFrame(gTick); else gLast = 0; };
    const gWake = () => { if (!gRaf) gRaf = requestAnimationFrame(gTick); };
    const gMove = (ev) => { if (document.documentElement.classList.contains("is-intro")) return; addLate();
      let found = null;
      for (const n of instances) { const r = n.svg.getBoundingClientRect(); if (n.svg.checkVisibility && !n.svg.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; if (!r.width || ev.clientX < r.left - 12 || ev.clientX > r.right + 12 || ev.clientY < r.top - 12 || ev.clientY > r.bottom + 12) continue;
        found = n; const vb = n.svg.viewBox.baseVal, g = gooOf(n);
        g.tx = vb.x + (ev.clientX - r.left) / r.width * vb.width; g.ty = Math.min(BASE, vb.y + (ev.clientY - r.top) / r.height * vb.height);
        if (!g.on) { if (g.r === 0) { g.x = g.tx; g.y = g.ty; } g.on = true; } g.tr = 26; break; }
      if (gHot && gHot !== found && gHot.goo) { gHot.goo.on = false; gHot.goo.tr = 0; }
      gHot = found; gWake(); };
    if (!reduced) addEventListener("pointermove", gMove, { passive: true });
    document.addEventListener("pointerleave", () => { if (gHot && gHot.goo) { gHot.goo.on = false; gHot.goo.tr = 0; gHot = null; gWake(); } });

    document.addEventListener("pointerleave", () => { if (hot) { hot.target = 0; hot = null; wake(); } });

    // Phones: every 7 to 15 seconds a drop of a random shape runs through the small logo of the top bar once, from K to a; then the logo rests.
    // The mask of the drop is taken off between the runs, so the resting letters are drawn as usual.
    const phoneMQ = matchMedia("(max-width: 767px)"), RUN = 1700;
    // outline in units of the drop's radius, softness (blur: small = sharp corners), stretch, turns on the way, how it travels up and down
    const FIGS = [
      { d: "M1 0A1 1 0 1 1-1 0A1 1 0 1 1 1 0Z", blur: 8.5 }, // soft drop
      { d: "M-.95-.95H.95V.95H-.95Z", blur: 2.4, turn: 180 }, // square
      { d: "M0-1.35 .32-.32 1.35 0 .32 .32 0 1.35-.32 .32-1.35 0-.32-.32Z", blur: 1.6, turn: 270, k: 1.25 }, // sharp star
      { d: "M0-1.2 1.1 .8H-1.1Z", blur: 2, turn: 360 }, // triangle
      { d: "M1 0A1 1 0 1 1-1 0A1 1 0 1 1 1 0Z", blur: 6, w: 1.7, h: .6, turn: 180 }, // long drop
      { d: "M-.2-.55A.6 .6 0 1 1-1.4-.55A.6 .6 0 1 1-.2-.55ZM1.4 .5A.7 .7 0 1 1 0 .5A.7 .7 0 1 1 1.4 .5Z", blur: 5, turn: 360 }, // two drops around each other
      { d: "M-1.3-.35H-.35V-1.3H.35V-.35H1.3V.35H.35V1.3H-.35V.35H-1.3Z", blur: 3, turn: 180 }]; // cross
    let lastFig = 0; const rnd = (a, b) => a + Math.random() * (b - a);
    const runLogo = () => {
      if (!phoneMQ.matches || document.hidden || document.documentElement.classList.contains("ks-on") || document.body.classList.contains("is-named")) return;
      const svg = [...document.querySelectorAll(".ktop__l svg.logo, .header__logo svg.logo")].find((x) => { const r = x.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; }); if (!svg) return;
      let n = instances.find((x) => x.svg === svg); if (!n) { const letters = sets.get(document.querySelector("#kimeraLogo")); if (!letters) return; instances.push(n = { svg, letters }); }
      const g = gooOf(n), vb = svg.viewBox.baseVal, L = n.letters, x0 = L[0].x0 - 14, x1 = L[L.length - 1].x1 + 6, t1 = performance.now(); let on = null;
      g.base.setAttribute("mask", g.maskOn ||= g.base.getAttribute("mask")); g.x = g.tx = x0; g.y = g.ty = vb.y + vb.height * .5; g.on = true; g.tr = 25.5;
      { const i = (lastFig + 1 + Math.floor(Math.random() * (FIGS.length - 1))) % FIGS.length, q = FIGS[i], k = (q.k || 1) * rnd(.9, 1.1); lastFig = i; // never the same shape twice in a row
        g.shape = { w: (q.w || 1) * k, h: (q.h || 1) * k, turn: (q.turn || 0) * (Math.random() < .5 ? -1 : 1), x0, x1 }; g.fig.setAttribute("d", q.d); g.fig.style.display = ""; g.blur.setAttribute("stdDeviation", q.blur); }
      const mid = vb.y + vb.height * .5, sway = rnd(8, 24) * (Math.random() < .5 ? -1 : 1), waves = rnd(.5, 1.8), lag = rnd(-.12, .12); // its own way through the word // a smaller drop than under the cursor: the letters here are four times smaller and must stay readable
      const step = (now) => { const k = Math.min(1, Math.max(0, (now - t1) / RUN)), e = .5 - .5 * Math.cos(Math.PI * k) + lag * Math.sin(2 * Math.PI * k), x = g.tx = x0 + (x1 - x0) * e; g.ty = mid + sway * Math.sin(Math.PI * 2 * waves * k);
        const l = k < 1 ? L.find((q) => x >= q.lo && x <= q.hi) || null : null; if (l !== on) { if (on) on.target = 0; if (l) { l.target = .9; if (l.amp === 0) l.ph = [0, 0, 0, 0].map(() => Math.random() * 6.28); } on = l; wake(); }
        gWake(); if (k < 1) return requestAnimationFrame(step); g.on = false; g.tr = 0; setTimeout(() => { if (!g.on && g.r === 0) { g.base.removeAttribute("mask"); g.shape = null; g.fig.style.display = "none"; g.blur.setAttribute("stdDeviation", "8.5"); } }, 1600); };
      requestAnimationFrame(step); };
    if (phoneMQ.matches) { const loop = () => { runLogo(); setTimeout(loop, rnd(7000, 15000)); }; setTimeout(loop, 2500); }
  }

  // Catalog promo uses the bestseller cards above as its grid: the sentence starts where the text of the
  // 2nd card starts (card left + 12px), the button spans cards 4 and 5 (Olaplex..L'Oreal); where card 5 is
  // cut off by the screen, the button ends 12px from the right edge. Measured from the cards' resting places.
  const promoSec = $(".catalog-promo"), rail = $("#bestsellers");
  const fitPromo = () => {
    if (!promoSec || !rail) return;
    const cs = $$(".pcard", rail); if (cs.length < 5) return;
    const r0 = rail.getBoundingClientRect().left + rail.scrollLeft * 0, W = document.documentElement.clientWidth;
    const L = (k) => r0 + cs[k].offsetLeft - cs[0].offsetLeft + (cs[0].getBoundingClientRect().left + rail.scrollLeft - r0);
    const tx = L(1) + 12, bx0 = L(3), bx1 = Math.min(L(4) + cs[4].offsetWidth, W - 12);
    promoSec.style.setProperty("--tx", tx + "px"); promoSec.style.setProperty("--bx0", bx0 + "px"); promoSec.style.setProperty("--bx1", bx1 + "px");
    // the sentence's real baseline (whatever the font's metrics) sits on the button's bottom edge, sparkles ride along
    const P = $(".catalog-promo__inner p"), B = $(".catalog-promo__inner .btn");
    if (P && B) { P.style.translate = ""; if (innerWidth < 768) return;
      const s = document.createElement("span"); s.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline"; P.appendChild(s);
      const d = B.getBoundingClientRect().bottom - s.getBoundingClientRect().top; s.remove();
      P.style.translate = "0 " + d.toFixed(2) + "px"; }
  };
  if (document.fonts) document.fonts.ready.then(fitPromo);
  fitPromo(); addEventListener("resize", fitPromo); addEventListener("load", fitPromo);

  // ---------- Typography: a non-breaking space after short words ----------
  // Prepositions, conjunctions and particles never hang at the end of a line.
  // Runs over all page text once and again on any text the scripts put in later.
  const SHORT = "в|у|з|із|зі|зо|до|від|на|за|для|і|й|та|а|не|ні|по|о|об|при|під|над|без|що|як|чи|ж|же|б|би|ще|це|це|та|то|й|of|the|a|an|by|for|and|in|on|to|with";
  const NB_RE = new RegExp(`(^|[\\s(«"'\u00a0])(${SHORT}) +`, "giu");
  // Our brackets have air inside, like the slider counter "( 2 )": a non-breaking space on each side,
  // so the bracket never parts from what it holds
  const BR_RE = /\(\s*([^()\s][^()]*?)\s*\)/g;
  const fixText = (t) => { NB_RE.lastIndex = 0; return t.replace(NB_RE, (m0, pre, w) => pre + w + "\u00a0").replace(NB_RE, (m0, pre, w) => pre + w + "\u00a0").replace(BR_RE, "(\u00a0$1\u00a0)"); };
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|svg|SVG|CODE)$/;
  const nbspIn = (root) => {
    if (!root || !root.isConnected) return;
    if (root.nodeType === 3) { const v = fixText(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; return; }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => {
      for (let p = n.parentNode; p && p !== root.parentNode; p = p.parentNode) if (p.nodeName && SKIP.test(p.nodeName)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT; } });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach((n) => { const v = fixText(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; });
  };
  nbspIn(document.body); window.__nbspIn = nbspIn;
  addEventListener("load", () => nbspIn(document.body)); setTimeout(() => nbspIn(document.body), 1500); // late-built text too
  new MutationObserver((ms) => ms.forEach((mu) => {
    if (mu.type === "characterData") { const v = fixText(mu.target.nodeValue); if (v !== mu.target.nodeValue) mu.target.nodeValue = v; }
    else mu.addedNodes.forEach((nd) => nbspIn(nd));
  })).observe(document.body, { childList: true, subtree: true, characterData: true });
}

// Second photos (hover swaps in cards, bundle, broq) are fetched and decoded ahead, once the page is idle,
// so the first swap is never a stutter
addEventListener("load", () => {
  const go = () => document.querySelectorAll("img.prod--alt, img.bitem__alt, .collab__ph").forEach((im) => {
    im.loading = "eager"; if (im.decode) im.decode().catch(() => {});
  });
  ("requestIdleCallback" in window) ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 1200);
});

// Lip-gloss bar: the price rests in the middle of its fixed 284px box (measured, so any font works)
{
  const sb = document.querySelector(".spot__buy");
  const fit = () => { if (!sb) return; const r = sb.querySelector(".buy__r"); const cs = getComputedStyle(sb);
    const pw = r.getBoundingClientRect().width, pl = parseFloat(cs.paddingLeft), w = sb.getBoundingClientRect().width;
    sb.style.setProperty("--pw", pw + "px"); sb.style.setProperty("--px", ((w - pw) / 2 - pl).toFixed(2) + "px"); };
  fit(); addEventListener("load", fit); if (document.fonts) document.fonts.ready.then(fit);
}

// Price bars: a white copy of the label rides on the black layer (see .buy__ink in home.css). Kept in sync with the
// label whenever scripts change it (prices, sizes, sold out).
{
  const SEL = ".pcard .buy, .buy--plain";
  const ink = (b) => {
    let k = b.querySelector(":scope > .buy__ink");
    if (!k) { k = document.createElement("span"); k.className = "buy__ink"; k.setAttribute("aria-hidden", "true"); b.appendChild(k); }
    if (!b.dataset.bpl) { const cs = getComputedStyle(b); b.dataset.bpl = cs.paddingLeft; b.dataset.bpr = cs.paddingRight; } b.style.setProperty("--bpl", b.dataset.bpl); b.style.setProperty("--bpr", b.dataset.bpr);
    const parts = [...b.childNodes].filter((n) => n !== k).map((n) => n.cloneNode(true));
    parts.forEach((n) => n.nodeType === 1 && [n, ...n.querySelectorAll("[id]")].forEach((e) => e.removeAttribute && e.removeAttribute("id")));
    k.replaceChildren(...parts);
  };
  const all = () => document.querySelectorAll(SEL).forEach((b) => {
    if (b.__ink) return; b.__ink = 1; ink(b);
    new MutationObserver((ms) => { if (ms.some((m) => !(m.target === b.querySelector(":scope > .buy__ink") || (m.target.closest && m.target.closest(".buy__ink"))))) ink(b); })
      .observe(b, { childList: true, subtree: true, characterData: true });
  });
  all(); addEventListener("load", all);
  let inkQ = 0; new MutationObserver(() => { if (!inkQ) inkQ = requestAnimationFrame(() => { inkQ = 0; all(); }); }).observe(document.body, { childList: true, subtree: true });
}

// pickers opened with the mouse close when the cursor leaves them
document.addEventListener("pointerleave", (e) => { const v = e.target.closest && e.target.closest(".vpick"); if (v === e.target && e.pointerType === "mouse") v.classList.remove("is-open"); }, true);

// ---------- Living icons ----------
// Every icon has its own calm move, taken from what it is, once per hover / keyboard focus / tap. Each segment between
// key frames has its own soft ease-in-out, so the speed never jumps; a hover during a move never restarts it.
// Web Animations API, transform only, on their own layer.
{
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const S = "cubic-bezier(.45,0,.55,1)";
  const k = (frames) => frames.map((f) => ({ easing: S, ...f }));
  const play = (el, kf, o) => { if (!el || RM.matches) return; if (el.__a && el.__a.playState === "running") return; el.__a = el.animate(k(kf), { duration: 1200, easing: "linear", ...o }); };
  const lid = document.querySelector(".gift__lid");
  const LIFT = [{ transform: "none" }, { transform: "translate(-.5px,-3px) rotate(-12deg)", offset: .42 }, { transform: "translate(-.5px,-3px) rotate(-11deg)", offset: .58 }, { transform: "none" }]; // quick, the open lid hardly waits (~100ms)
  const openGift = () => { if (!lid || RM.matches) return; if (lid.__o && lid.__o.playState === "running") return; lid.__o = lid.animate(k(LIFT), { duration: 850, easing: "linear" }); };
  window.__iconPlay = play;
  const fx = {
    cat: (r) => r.querySelectorAll(".ic-sq").forEach((q, i) => play(q, [{ transform: "scale(1)" }, { transform: "scale(.6)" }, { transform: "scale(1)" }], { duration: 1000, delay: i * 140 })),
    catTab: (r) => play(r.querySelector("svg"), [{ transform: "rotate(0)" }, { transform: "rotate(90deg)" }], { duration: 1200 }),
    // the glass spins once around its own handle, as if turned between fingers: a 3D turn about the handle's line
    // (the 45° diagonal through the ring's centre 6.5/6.5), so the handle stays put and the ring narrows to a line and opens again
    // the glass turns once around its own handle, as if the handle were rolled between fingers. Only the ring turns:
    // it is drawn each frame as its projection, an ellipse whose long axis lies on the handle's diagonal and whose short
    // axis is r*|cos|. Edge-on it becomes exactly that diagonal (a 1px line from the far side of the ring into the
    // handle), so there is never an empty frame; the handle itself never moves
    search: (r) => { const el = r.querySelector("svg"); if (!el || RM.matches || el.__spin) return;
      const ring = el.querySelector("circle"); if (!ring) return;
      let g = el.querySelector(".ic-ring"); if (!g) { g = document.createElementNS("http://www.w3.org/2000/svg", "path"); g.setAttribute("class", "ic-ring");
        g.setAttribute("stroke", "currentColor"); g.setAttribute("stroke-width", "1"); g.setAttribute("fill", "none"); ring.after(g); }
      const R = 4.5, C = 6.5, u = Math.SQRT1_2, p1 = [C - R * u, C - R * u], p2 = [C + R * u, C + R * u];
      const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, D = 1400, t0 = performance.now();
      ring.style.visibility = "hidden"; el.__spin = 1;
      const f = (now) => { const t = Math.min(1, (now - t0) / D), ry = +(R * Math.abs(Math.cos(ease(t) * Math.PI * 2))).toFixed(3);
        g.setAttribute("d", `M${p1} A${R} ${ry} 45 1 0 ${p2} A${R} ${ry} 45 1 0 ${p1}Z`);
        if (t < 1) requestAnimationFrame(f); else { ring.style.visibility = ""; g.removeAttribute("d"); el.__spin = 0; } };
      requestAnimationFrame(f); },
    fav: (r) => play(r.querySelector("svg"), [{ transform: "scale(1)" }, { transform: "scale(1.14)", offset: .22 }, { transform: "scale(1.02)", offset: .45 }, { transform: "scale(1.1)", offset: .65 }, { transform: "scale(1)" }], { duration: 1300 }),
    cart: (r) => window.__bagTurn && window.__bagTurn(r.querySelector("svg")),
    more: (r) => r.querySelectorAll(".ic-dot").forEach((d, i) => play(d, [{ transform: "none" }, { transform: "translateY(-2.5px)" }, { transform: "none" }], { duration: 900, delay: i * 180 })),
    close: (r) => play(r.querySelector("img, svg"), [{ transform: "rotate(0)" }, { transform: "rotate(90deg)" }], { duration: 1100 }),
    gift: () => openGift(),
  };
  const map = [[".seg--cat", "cat"], ["[data-search]", "search"], [".seg--fav, .tabbar a[aria-label='Обране']", "fav"],
    ["#cartBtn, .tabbar a[aria-label='Кошик']", "cart"], [".hmore__btn", "more"], [".promo__close", "close"], [".promo__t", "gift"],
    [".tabbar a[aria-label='Каталог']", "catTab"]];
  map.forEach(([sel, kk]) => document.querySelectorAll(sel).forEach((el) => {
    const go = () => fx[kk](el);
    el.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") go(); });
    el.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") go(); });
    el.addEventListener("focusin", () => { if (el.matches(":focus-visible") || el.querySelector(":focus-visible")) go(); });
  }));
  // Gift in the pink strip: the lid lifts and tilts a little, stays open a moment, settles back; long rest; again.
  if (lid && !RM.matches) { const loop = () => { openGift(); setTimeout(loop, innerWidth < 768 ? 3850 : 5600); }; /* phones: a pause of 3s after each opening */ setTimeout(loop, 1800); }
}

// About: the copy starts on the photo's top edge; when the travelling wordmark comes down over it, the copy is pushed
// down so that it always stays 12px under the wordmark's bottom, and follows it back up the same way
{
  const ac = document.querySelector(".about__content"), am = document.querySelector(".about__media"), ap = document.querySelector(".about__panel");
  if (ac && am && ap) { let q = 0;
    const capfix = () => { const st = document.querySelector(".about__stats p"); if (!st) return; const cs = getComputedStyle(st), cx = document.createElement("canvas").getContext("2d");
      cx.font = `${cs.fontSize} ${cs.fontFamily}`; const m = cx.measureText("5"), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
      ac.style.setProperty("--capfix", ((lh - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent).toFixed(2) + "px"); };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(capfix); addEventListener("resize", capfix);
    // Kimera lands on the photo top and pushes nobody; the facts are part of the copy block
    const tick = () => { q = 0; ac.style.setProperty("--push", "0px"); };
    addEventListener("scroll", () => { if (!q) q = requestAnimationFrame(tick); }, { passive: true }); addEventListener("resize", tick); setTimeout(tick, 1700);
    window.__aboutTick = tick;
    // the paragraphs + button sit in the middle of the photo's height (from the first capital to the button's
    // bottom); they never come closer than 72px to the facts, counted where the wordmark leaves the facts
    const mid = ac.querySelector(".about__mid"), stats = ac.querySelector(".about__stats");
    // facts + paragraphs + button are one still block in the middle of the photo's height; facts→paragraphs 32 and
    // paragraphs→button 32, both between visible edges; the block never comes closer than 12px under the landed Kimera
    const lineOf = (el, ch, base) => { const cs = getComputedStyle(el), cx = document.createElement("canvas").getContext("2d"); cx.font = `${cs.fontSize} ${cs.fontFamily}`;
      const m = cx.measureText(ch), w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.data.trim() ? 1 : 2) }), tn = w.nextNode(); if (!tn) return null;
      const r = document.createRange(); r.selectNodeContents(tn); const q = [...r.getClientRects()].filter((x) => x.width > 1); const L = base ? q[q.length - 1] : q[0]; if (!L) return null;
      const b = L.top + (L.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent; return base ? b : b - m.actualBoundingBoxAscent; };
    const centre = () => { if (!mid || !stats) return; mid.style.marginTop = "0px"; stats.style.marginTop = ""; if (innerWidth < 768) return;
      const t = mid.querySelector(".about__text"), sp = stats.querySelector("p"); if (!t || !sp) return;
      const base = lineOf(sp, "5", true), cap = lineOf(t, "М", false); if (base == null || cap == null) return;
      mid.style.marginTop = (32 - (cap - base)).toFixed(2) + "px";
      const top = lineOf(sp, "5", false), btn = mid.querySelector(".btn").getBoundingClientRect(), ph = am.getBoundingClientRect();
      const H = (document.querySelector(".flogo__mark") || {}).offsetHeight || 45;
      let want = (ph.top + ph.bottom) / 2 - (btn.bottom - top) / 2; // middle of the block on the middle of the photo
      want = Math.max(want, ph.top + H + 12); // 12px under Kimera standing on the photo top
      stats.style.marginTop = (parseFloat(getComputedStyle(stats).marginTop) + want - top).toFixed(2) + "px"; };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { centre(); tick(); }); addEventListener("resize", centre); setTimeout(centre, 1600);
  }
}

// Small product card (reviews): the brand's capitals start on the photo's top edge, the price's baseline sits on the
// photo's bottom edge, both measured from the page's own font; the short bar (280) appears around the price, 12px
// from the photo, and the text never moves
{
  const fitMini = () => document.querySelectorAll(".pcard--mini").forEach((c) => {
    const br = c.querySelector(".pcard__brand"), pr = c.querySelector(".buy .buy__r > span:last-child") || c.querySelector(".buy .buy__r"), bar = c.querySelector(".buy");
    if (!br || !pr || !bar) return;
    const metric = (el, ch) => { const cs = getComputedStyle(el), cx = document.createElement("canvas").getContext("2d"); cx.font = `${cs.fontSize} ${cs.fontFamily}`;
      const m = cx.measureText(ch), r = document.createRange(); r.selectNodeContents(el); const q = r.getClientRects()[0]; if (!q) return null;
      const base = q.top + (q.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent; return { base, cap: base - m.actualBoundingBoxAscent }; };
    c.style.setProperty("--capfix", "0px"); c.style.setProperty("--barfix", "0px");
    const top = c.querySelector(".pcard__media").getBoundingClientRect(), a = metric(br, "D"), b = metric(pr, "8"); if (!a || !b) return;
    c.style.setProperty("--capfix", (a.cap - top.top).toFixed(2) + "px");
    c.style.setProperty("--barfix", (top.bottom - b.base).toFixed(2) + "px");
  });
  window.__fitMini = fitMini;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { fitMini(); setTimeout(fitMini, 400); });
  addEventListener("resize", fitMini);
  const rv = document.querySelector(".reviews"); if (rv) new MutationObserver(() => requestAnimationFrame(fitMini)).observe(rv, { childList: true, subtree: true });
}

// Optical 12px insets: an element marked .ot loses the air above its capitals, .ob the air under its last baseline
{
  const trim = () => {
    const mark = (sel, cls) => document.querySelectorAll(sel).forEach((e) => e.classList.add(cls));
    mark(".newsletter__title, .footer__cols > div > :first-child, .seo__title", "ot");
    mark(".newsletter__end > p:last-child, .seo > button, .footer__cols > div > :last-child", "ob");
    // an element can be both first and last in its column (a list with no heading): each side is measured on its own line
    [...document.querySelectorAll(".ot, .ob")].flatMap((e) => [...(e.classList.contains("ot") ? [[e, "ot"]] : []), ...(e.classList.contains("ob") ? [[e, "ob"]] : [])]).forEach(([e, side]) => {
      const t = e.matches("ul") ? (side === "ot" ? e.firstElementChild : e.lastElementChild) || e : e;
      const cs = getComputedStyle(t), cx = document.createElement("canvas").getContext("2d"); cx.font = `${cs.fontSize} ${cs.fontFamily}`;
      const m = cx.measureText("Н"), r = document.createRange(); r.selectNodeContents(t); const q = [...r.getClientRects()].filter((x) => x.height && x.height < 40).sort((x, y) => x.top - y.top); if (!q.length) return; // line boxes only, top to bottom
      const half = (L) => (L.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
      const box = e.getBoundingClientRect(), pt = parseFloat(getComputedStyle(e).paddingTop) || 0, pb = parseFloat(getComputedStyle(e).paddingBottom) || 0;
      if (side === "ot") { const L = q[0], cap = L.top + half(L) + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent; e.style.setProperty("--ot", (cap - box.top - (e.style.getPropertyValue("--ot") ? 0 : 0)).toFixed(2) + "px"); }
      if (side === "ob") { const L = q[q.length - 1], base = L.top + half(L) + m.fontBoundingBoxAscent; e.style.setProperty("--ob", (box.bottom - base).toFixed(2) + "px"); }
    });
  };
  const run = () => { document.querySelectorAll(".ot, .ob").forEach((e) => { e.style.removeProperty("--ot"); e.style.removeProperty("--ob"); }); trim(); };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(run); addEventListener("resize", run);
}

// One rule for every icon next to a word: the icon's body (its widest rows, so a roof or a bow on top doesn't
// count) is centred on the middle of the lowercase letters, and the visible gap from the icon's ink to the text is 7px,
// as in the menu. Measured from the drawn icon and the page's own font, then nudged with transform / margin only.
{
  const inkCache = new Map();
  const ink = (el) => {
    const isImg = el.tagName === "IMG", key = isImg ? el.currentSrc || el.src : el.outerHTML;
    if (inkCache.has(key)) return inkCache.get(key);
    const pr = new Promise((ok) => {
      const W = el.getBoundingClientRect().width || 16, Hh = el.getBoundingClientRect().height || 16, S = 8;
      const im = new Image();
      im.onload = () => { try {
        const c = document.createElement("canvas"); c.width = Math.round(W * S); c.height = Math.round(Hh * S);
        const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
        const d = x.getImageData(0, 0, c.width, c.height).data, rows = [];
        let l = 1e9, r = -1;
        for (let y = 0; y < c.height; y++) { let n = 0; for (let xx = 0; xx < c.width; xx++) if (d[(y * c.width + xx) * 4 + 3] > 60) { n++; l = Math.min(l, xx); r = Math.max(r, xx); } rows.push(n); }
        const mx = Math.max(...rows); if (!mx) return ok(null);
        const body = rows.map((n, y) => (n >= mx * .6 ? y : -1)).filter((y) => y >= 0);
        const ink0 = rows.findIndex((n) => n > 0), ink1 = rows.length - 1 - [...rows].reverse().findIndex((n) => n > 0);
        // a body that is only a small part of the drawing (a person's shoulders) is no body: then the whole drawing counts
        const useBody = (body[body.length - 1] - body[0] + 1) >= (ink1 - ink0 + 1) * .5;
        const t0 = useBody ? body[0] : ink0, t1 = useBody ? body[body.length - 1] : ink1;
        // a "square" icon: its body is the whole drawing (no roof, bow, handle or tail); a pointed bottom (heart) sits a hair lower
        const sq = t0 === ink0 && t1 === ink1, point = rows[ink1] < mx * .25;
        ok({ top: t0 / S, bottom: (t1 + 1) / S, left: l / S, right: (r + 1) / S, sq, point, inkBottom: (ink1 + 1) / S, inkTop: ink0 / S });
      } catch { ok(null); } };
      im.onerror = () => ok(null);
      if (isImg) im.src = el.currentSrc || el.src;
      else { const s = el.cloneNode(true); s.setAttribute("width", W); s.setAttribute("height", Hh); s.style.color = "#000"; s.setAttribute("color", "#000");
        im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(s).replace(/currentColor/g, "#000")); }
    });
    inkCache.set(key, pr); return pr;
  };
  const xMid = (t) => { const cs = getComputedStyle(t), cx = document.createElement("canvas").getContext("2d"); cx.font = `${cs.fontSize} ${cs.fontFamily}`;
    const m = cx.measureText("x"), r = document.createRange();
    const tw = document.createTreeWalker(t, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.data.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) }), tn = tw.nextNode();
    if (tn) r.selectNodeContents(tn); else r.selectNodeContents(t); const L = [...r.getClientRects()].find((q) => q.width > 1); if (!L) return null;
    const base = L.top + (L.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent; return { mid: base - m.actualBoundingBoxAscent / 2, left: L.left, capMid: base - cx.measureText("Н").actualBoundingBoxAscent / 2 }; };
  const pairs = () => {
    const out = [];
    document.querySelectorAll(".benefits li").forEach((li) => { const i = li.querySelector("img"); if (i) out.push([i, li]); });
    document.querySelectorAll(".header .seg > .ico").forEach((i) => { const t = i.parentElement.querySelector(".tt"); if (t) out.push([i, t]); });
    document.querySelectorAll(".hmore__menu a > .mi").forEach((i) => out.push([i, i.parentElement]));
    document.querySelectorAll(".promo__t > .gift").forEach((i) => { const t = i.parentElement.querySelector("span"); if (t) out.push([i, t]); });
    return out;
  };
  // Within one row every icon stands on one line : square icons are centred on the lowercase middle,
  // icons with a roof, bow or handle put their body's bottom on the same line and let the extra stick up.
  const run = () => { const ps = pairs(); ps.forEach(([i]) => { i.style.translate = ""; i.style.marginRight = ""; });
    const groups = new Map(); ps.forEach((pr) => { const g = pr[0].closest(".benefits, .header .segs, .header, .hmore__menu, .promo") || document.body; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(pr); });
    groups.forEach((list) => Promise.all(list.map(([i]) => ink(i))).then((ks) => {
      const hs = ks.filter((k) => k && k.sq).map((k) => k.bottom - k.top).sort((a, b) => a - b);
      const all = ks.filter(Boolean).map((k) => k.bottom - k.top).sort((a, b) => a - b);
      const H = (hs.length ? hs : all)[Math.floor(((hs.length ? hs : all).length - 1) / 2)]; if (!H) return;
      list.forEach(([i, t], n) => { const k = ks[n]; if (!k) return; const b = i.getBoundingClientRect(), x = xMid(t); if (!x || !b.width) return;
        const line = x.mid + H / 2 + (k.point ? .5 : 0);
        let dy = line - (b.top + k.inkBottom); // the lowest ink stands on the line, anything extra sticks up
        if (i.closest(".benefits") || (i.closest(".promo") && innerWidth < 768)) dy = x.capMid - (b.top + (k.inkTop + k.inkBottom) / 2); // the drawn icon's middle on the capitals' middle
        // in the menu bar: no font metrics at all (fonts differ between machines): the middle of the whole visible icon
        // goes on the middle of the bar row, which is also the middle of the capitals
        if (i.closest(".header .seg")) { const tr = t.getBoundingClientRect(); dy = (tr.top + tr.height / 2) - (b.top + (k.inkTop + k.inkBottom) / 2); } // tied to its own word, not to the row (the intro stretches the row)
        const gap = x.left - (b.left + k.right);
        i.style.translate = `0 ${dy.toFixed(2)}px`; i.style.marginRight = `${(7 - gap).toFixed(2)}px`;
        i.dataset.al = `${dy.toFixed(1)}|${gap.toFixed(1)}|${k.sq ? "sq" : "body"}`; });
    }));
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(run, 300)); addEventListener("resize", () => setTimeout(run, 100));
  addEventListener("intro:done", () => setTimeout(run, 50)); // the intro stretches the menu: measure again once it stands
}

// Volume picker v2 (rebuilt clean): the bar draws in black from the left; from under it the volumes drop one after
// another (transform only). One grid for all rows: price | volume | "до кошика +" (only on the row under the cursor).
// A quick pass of the cursor does not open it (60ms intent); leaving closes it in reverse, faster.
{
  const OPEN_DELAY = 60;
  // no separate range row when open; the first size takes its place, already black (as if hovered). The face's black
  // layer carries a white copy of the first row, each part at the row's own x, so the wipe ends on exactly that row.
  // Exactly one row is black: the last one chosen (first at the start); between rows nothing changes.
  const rows = (v) => [...v.querySelectorAll(".vp__row")];
  const ink = (v) => { const r0 = rows(v)[0], k = v.querySelector(".vp__ink"); if (!r0 || !k) return;
    const L = r0.getBoundingClientRect().left;
    const R = r0.getBoundingClientRect().right; // "до кошика" is pinned by its right edge, so "додано" ends where it ends
    k.innerHTML = [...r0.children].map((c) => { const q = c.getBoundingClientRect(), pos = c.classList.contains("vp__to") ? `right:${(R - q.right).toFixed(2)}px` : `left:${(q.left - L).toFixed(2)}px`;
      return `<span class="vp__c" style="${pos}">${c.outerHTML}</span>`; }).join(""); };
  const cur = (v, r) => { const rs = rows(v); if (!r) r = rs[0]; rs.forEach((x) => x.classList.toggle("is-cur", x === r)); if (r !== rs[0]) v.classList.add("is-moved"); };
  const set = (v, on) => { if (on === v.classList.contains("is-open")) return; clearTimeout(v.__mv);
    if (on) { v.classList.remove("is-moved"); ink(v); cur(v); } else v.__mv = setTimeout(() => { if (!v.classList.contains("is-open")) { v.classList.remove("is-moved"); cur(v); } }, 420);
    v.classList.toggle("is-open", on); const f = v.querySelector(".vp__face"); f && f.setAttribute("aria-expanded", on); };
  const add = (v, r) => { const tos = [r.querySelector(".vp__to > span")]; if (r === rows(v)[0]) { const t = v.querySelector(".vp__ink .vp__to > span"); t && tos.push(t); }
    clearTimeout(r.__ok); r.classList.add("is-added"); v.classList.add("is-added0"); tos.forEach((t) => (t.textContent = "додано"));
    r.__ok = setTimeout(() => { r.classList.remove("is-added"); v.classList.remove("is-added0"); tos.forEach((t) => (t.textContent = "до кошика")); }, 1500); };
  document.addEventListener("pointerover", (e) => { const r = e.target.closest && e.target.closest(".vp__row"); if (r && e.pointerType !== "touch") cur(r.closest(".vp"), r); }, { passive: true });
  document.addEventListener("pointerover", (e) => { const v = e.target.closest && e.target.closest(".vp"); if (!v || e.pointerType === "touch" || v.__in) return;
    v.__in = 1; clearTimeout(v.__t); v.__t = setTimeout(() => v.__in && set(v, true), v.classList.contains("is-open") ? 0 : OPEN_DELAY); });
  document.addEventListener("pointerout", (e) => { const v = e.target.closest && e.target.closest(".vp"); if (!v || e.pointerType === "touch") return;
    if (e.relatedTarget && v.contains(e.relatedTarget)) return; v.__in = 0; clearTimeout(v.__t); set(v, false); });
  document.addEventListener("click", (e) => {
    // the face stands for the first row while open: a click adds it; a click/tap that only opened adds nothing
    const f = e.target.closest(".vp__face"); if (f) { const v = f.parentElement; if (v.classList.contains("is-open")) { const r0 = rows(v)[0]; cur(v, r0); add(v, r0); } else set(v, true); return; }
    document.querySelectorAll(".vp.is-open").forEach((v) => { if (!v.contains(e.target) && !v.__in) set(v, false); });
    const r = e.target.closest(".vp__row"); if (r) { const v = r.closest(".vp"); cur(v, r); add(v, r); if (e.detail > 0) r.blur(); }
  });
  document.addEventListener("focusin", (e) => { const v = e.target.closest && e.target.closest(".vp"); if (!v) return;
    if (e.target.matches(":focus-visible")) set(v, true); const r = e.target.closest(".vp__row"); if (r) cur(v, r); else if (!v.classList.contains("is-moved")) cur(v); });
  document.addEventListener("focusout", (e) => { const v = e.target.closest && e.target.closest(".vp"); if (v && !(e.relatedTarget && v.contains(e.relatedTarget)) && !v.__in) set(v, false); });
  document.addEventListener("keydown", (e) => { const v = e.target.closest && e.target.closest(".vp"); if (!v) return;
    if (e.key === "Escape") { set(v, false); v.querySelector(".vp__face").focus(); }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); set(v, true);
      // the face is the first row while it is hidden under it; once another row was chosen the first row is its own stop
      const rs = rows(v), it = v.classList.contains("is-moved") ? rs : [v.querySelector(".vp__face"), ...rs.slice(1)]; let k = it.indexOf(document.activeElement);
      if (k < 0) k = document.activeElement === v.querySelector(".vp__face") ? 0 : -1;
      const n = it[Math.max(0, Math.min(it.length - 1, k + (e.key === "ArrowDown" ? 1 : -1)))]; n && n.focus(); } });
}

// Links are never underlined: a link icon sits right of the text instead, 7px from the ink, on the middle of the
// lowercase letters, glued to the last word. Diagonal arrow for a link, down arrow for "Розгорнути" (turns over once open).
{
  // two joined chain links, 1px , only where the footer had underlines
  const LINK = '<path class="lk__a" d="M7.2 8.8a2.6 2.6 0 0 0 3.7 0l2-2a2.6 2.6 0 0 0-3.7-3.7l-.9.9" stroke="currentColor" stroke-width="1" fill="none"/><path class="lk__b" d="M8.8 7.2a2.6 2.6 0 0 0-3.7 0l-2 2a2.6 2.6 0 0 0 3.7 3.7l.9-.9" stroke="currentColor" stroke-width="1" fill="none"/>';
  const add = (el, down) => {
    if (el.querySelector(".lk__w")) return;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let last = null, n; while ((n = walk.nextNode())) if (n.data.trim()) last = n; if (!last) return;
    const m = last.data.match(/(\S+)(\s*)$/); if (!m) return;
    const word = m[1]; last.data = last.data.slice(0, m.index);
    const w = document.createElement("span"); w.className = "lk__w"; w.textContent = word;
    w.insertAdjacentHTML("beforeend", `<span class="lk${down ? " lk--down" : ""}" aria-hidden="true"><svg viewBox="0 0 16 16" width="16" height="16">${LINK}</svg></span>`);
    last.parentNode.insertBefore(w, last.nextSibling);
    el.classList.add("has-lk");
  };
  document.querySelectorAll(".footer a.u").forEach((a) => add(a, false));
  const sm = document.getElementById("seoMore"); if (sm) { add(sm, true); sm.setAttribute("aria-expanded", "false"); sm.setAttribute("aria-controls", "seoText"); }
  // hover: the arrow leaves up-right (or down) and comes back from the other side, once per hover
  document.addEventListener("pointerover", (e) => { const a = e.target.closest && e.target.closest(".has-lk"); if (!a || (e.relatedTarget && a.contains(e.relatedTarget))) return;
    const la = a.querySelector(".lk__a"), lb = a.querySelector(".lk__b"); if (!la || la.getAnimations().length) return;
    const o = { duration: 460, easing: "cubic-bezier(.65,0,.35,1)" }; // the links part a little and join again
    la.animate([{ translate: "0 0" }, { translate: "1.2px -1.2px" }, { translate: "0 0" }], o); lb.animate([{ translate: "0 0" }, { translate: "-1.2px 1.2px" }, { translate: "0 0" }], o); });
}

// Images start loading well before they come into view (saw photos appear on screen): every lazy image is
// switched to eager about two and a half screens ahead; after the first screen has loaded, small files go at once.
{
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.loading = "eager"; io.unobserve(e.target); } }), { rootMargin: "250% 200% 250% 200%" }) : null;
  const scan = () => document.querySelectorAll('img[loading="lazy"]:not([data-io])').forEach((im) => { im.dataset.io = 1; io ? io.observe(im) : (im.loading = "eager"); });
  scan(); new MutationObserver(() => scan()).observe(document.body, { childList: true, subtree: true });
}

// Kimera parks softly: on the whole way it moves exactly as sticky moves it; only in the last 64px before it
// parks (reaches its sticky place, from either side) it brakes, gently at first, then more, and settles with no bump.
// A pure function of the scroll position (no time, no catching up): n = px left to the parking place by the plain
// sticky motion; for -64 < n < 64 the drawn distance is r = (n + 64)^2 / 256, so speed matches at the entry and is 0
// on the spot. The drawn logo is shifted by r - max(n, 0) (0..14px) with transform. Reduced motion: no effect.
{
  const Z = 64, off = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0;
  const frame = () => {
    raf = 0;
    document.querySelectorAll(".flogo__mark").forEach((m) => {
      const svg = m.firstElementChild; if (!svg) return;
      if (off.matches || innerWidth < 768 || m.style.visibility === "hidden") { svg.style.transform = ""; return; }
      const tr = m.parentElement.getBoundingClientRect(), h = m.offsetHeight, top = parseFloat(getComputedStyle(m).top);
      if (!isFinite(top)) { svg.style.transform = ""; return; }
      const ease = (n) => (n >= Z ? n : n <= -Z ? 0 : (n + Z) * (n + Z) / (4 * Z)); // drawn distance for a plain distance n
      // from below: the track's start comes up to the sticky place; from above: the track's end comes down to it
      const nA = tr.top - top, nB = top - (tr.bottom - h);
      let d = 0;
      if (nA > -Z && nA < Z) d = ease(nA) - Math.max(nA, 0);          // drawn lower than sticky puts it
      else if (nB > -Z && nB < Z) d = -(ease(nB) - Math.max(nB, 0)); // drawn higher than sticky puts it
      svg.style.transform = d ? `translate3d(0, ${d.toFixed(2)}px, 0)` : "";
    });
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(frame); }, { passive: true });
  addEventListener("resize", () => { if (!raf) raf = requestAnimationFrame(frame); });
}

// Marching ants on the dashed lines at the bottom of the page (see .ants in home.css)
{
  const spec = [[".benefits", ["t", "b"]], [".seo", ["t"]], [".footer__wordmark", ["t"]]];
  const add = (el, sides) => { if (!el || el.querySelector(":scope > .ants")) return;
    { // the line takes the place of the 1px border (inside the box, so overflow: hidden can't clip it), same height
      const cs = getComputedStyle(el); el.style.paddingTop = parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth) + "px";
      el.style.paddingBottom = parseFloat(cs.paddingBottom) + parseFloat(cs.borderBottomWidth) + "px"; el.style.borderTopWidth = "0"; el.style.borderBottomWidth = "0";
      if (sides.includes("r")) { el.style.paddingRight = parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth) + "px"; el.style.borderRightWidth = "0"; } }
    el.classList.add("has-ants");
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    sides.forEach((s) => { const a = document.createElement("span"); a.className = "ants ants--" + s; a.setAttribute("aria-hidden", "true"); a.appendChild(document.createElement("i")); el.appendChild(a); }); };
  spec.forEach(([sel, sides]) => document.querySelectorAll(sel).forEach((el) => add(el, sides)));
  const nl = document.querySelector(".newsletter"); if (nl) add(nl, matchMedia("(min-width: 768px)").matches ? ["r"] : ["b"]);
  // the strip itself runs at the ants' speed: 16px a second
  const tr = document.querySelector(".benefits__track"); const speed = () => { if (tr) tr.style.animationDuration = (tr.scrollWidth / 2 / 16).toFixed(1) + "s"; };
  speed(); addEventListener("resize", speed); if (document.fonts) document.fonts.ready.then(speed);
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.querySelectorAll(":scope > .ants").forEach((a) => a.classList.toggle("is-off", !e.isIntersecting))));
  document.querySelectorAll(".has-ants").forEach((el) => io.observe(el));
}

// Short hover animations for the icons lower on the page (every icon has its own, once per hover)
{
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const E = "cubic-bezier(.65,0,.35,1)";
    const once = (el, kf, o) => { if (!el || el.getAnimations().some((a) => a.id === "ih")) return; const a = el.animate(kf, { duration: 420, easing: E, ...o }); a.id = "ih"; };
    const byIcon = { "i-check-o": [{ scale: 1 }, { scale: .8 }, { scale: 1 }], "i-delivery": [{ translate: "0 0" }, { translate: "3px 0" }, { translate: "-2px 0", offset: .5001 }, { translate: "0 0" }],
      "i-time": [{ rotate: "0deg" }, { rotate: "90deg" }], "i-gift": [{ rotate: "0deg" }, { rotate: "-10deg" }, { rotate: "8deg" }, { rotate: "0deg" }],
      "i-store": [{ translate: "0 0" }, { translate: "0 -2px" }, { translate: "0 0" }], "i-coin": [{ transform: "rotateY(0deg)" }, { transform: "rotateY(180deg)" }, { transform: "rotateY(360deg)" }],
      "i-users": [{ scale: 1 }, { scale: 1.15 }, { scale: 1 }] };
    document.addEventListener("pointerover", (e) => {
      const li = e.target.closest && e.target.closest(".benefits li"); if (li && !(e.relatedTarget && li.contains(e.relatedTarget))) {
        const im = li.querySelector("img"), k = im && Object.keys(byIcon).find((n) => im.src.includes(n)); if (k) once(im, byIcon[k], k === "i-coin" ? { duration: 600 } : { composite: "add" }); }
      const ar = e.target.closest && e.target.closest(".reviews__arrows button:not(:disabled)"); if (ar && !(e.relatedTarget && ar.contains(e.relatedTarget))) {
        const d = ar.classList.contains("prev") ? -3 : 3; once(ar.querySelector("svg"), [{ translate: "0 0" }, { translate: `${d}px 0` }, { translate: "0 0" }], { duration: 360, composite: "add" }); }
      const sd = e.target.closest && e.target.closest(".is-sold"); if (sd && !(e.relatedTarget && sd.contains(e.relatedTarget))) once(sd.querySelector(".sold__ico"), [{ rotate: "0deg" }, { rotate: "90deg" }], { duration: 380 });
    }, { passive: true });
  }
}

// Volume picker: snap the picker to whole device pixels (its card can sit on a fraction), so the edges stay crisp
{
  const snap1 = (v) => { v.style.translate = ""; const r = v.getBoundingClientRect(), d = devicePixelRatio || 1;
    const dy = Math.round(r.top * d) / d - r.top, dx = Math.round(r.left * d) / d - r.left; if (Math.abs(dy) > .01 || Math.abs(dx) > .01) v.style.translate = `${dx.toFixed(3)}px ${dy.toFixed(3)}px`; };
  const snap = () => document.querySelectorAll(".vp").forEach(snap1);
  // only the card under the pointer, once per entry (measuring every picker on each pointerover cost frames)
  let last = null; document.addEventListener("pointerover", (e) => { const c = e.target.closest && e.target.closest(".pcard"); if (c === last) return; last = c; const v = c && c.querySelector(".vp"); if (v && !v.classList.contains("is-open")) snap1(v); }, { passive: true });
  addEventListener("load", snap); addEventListener("resize", snap);
}

// Reviews: author photo, arrows and product photo stand still for every review; arrows midway between the
// author photo and the product photo; the review's last line sits 40px (baseline to photo top) above the author photo,
// so a short review simply starts lower. The space is the longest review's; recounted only on resize, never on paging.
{
  const body = document.querySelector(".reviews__body"); if (body) {
    const gap = () => { const q = body.querySelector(".reviews__quote"), meta = body.querySelector(".reviews__meta"); if (!q || !meta) return;
      body.style.setProperty("--rv-gap", "0px"); const cs = getComputedStyle(q), cx = document.createElement("canvas").getContext("2d"); cx.font = `${cs.fontSize} ${cs.fontFamily}`;
      const m = cx.measureText("Н"), r = document.createRange(); r.selectNodeContents(q); const L = [...r.getClientRects()].filter((x) => x.width > 1).sort((a, b) => a.top - b.top).pop(); if (!L) return;
      const base = L.top + (L.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
      const ava = meta.querySelector(".reviews__ava") || meta; body.style.setProperty("--rv-gap", (40 - (ava.getBoundingClientRect().top - base)).toFixed(2) + "px");
      dispatchEvent(new Event("reviews:fit")); };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(gap)); addEventListener("resize", gap); addEventListener("load", gap);
  }
}

// Bundle label: "Зберігай ( 15% ) з наборами" starts on the same line as the bundle text below, by the first letter's ink
{
  const fit = () => { const h = [...document.querySelectorAll(".sec-head h2")].find((x) => x.closest("section") && x.closest("section").querySelector("#bundle")), n = document.querySelector(".bundle__name"); if (!h || !n) return;
    h.style.marginLeft = "0px";
    const ink = (el) => { const cs = getComputedStyle(el), cx = document.createElement("canvas").getContext("2d"); cx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const r = document.createRange(); r.selectNodeContents(el); const L = r.getClientRects()[0]; return L ? L.left - cx.measureText(el.textContent.trim()[0]).actualBoundingBoxLeft : 0; };
    const d = ink(n) - ink(h); if (d > 0 && d < 80) h.style.marginLeft = d.toFixed(2) + "px"; };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(fit)); addEventListener("resize", fit); addEventListener("load", fit);
}

// Badge icons: the drawn middle of the star / bolt sits on the middle of the capitals, measured from the font that
// is actually loaded (whatever it is), and each icon plays a short move once when the cursor enters its card.
{
  const fit = () => { const bd = [...document.querySelectorAll(".pbadge")].find((b) => b.querySelector(".pbadge__i") && b.offsetParent); if (!bd) return;
    const R = document.documentElement; R.style.setProperty("--pbi-y", "0px");
    const ic = bd.querySelector(".pbadge__i"), tn = [...bd.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); if (!tn) return;
    const rg = document.createRange(); rg.selectNodeContents(tn); const r = rg.getBoundingClientRect(), cs = getComputedStyle(bd);
    const cx = document.createElement("canvas").getContext("2d"); cx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = cx.measureText("Н"), fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent;
    const base = r.top + (r.height - fa - fd) / 2 + fa, capMid = base - m.actualBoundingBoxAscent / 2;
    const ir = ic.getBoundingClientRect(), icMid = ir.top + ir.height / 2;
    R.style.setProperty("--pbi-y", (capMid - icMid).toFixed(2) + "px"); };
  addEventListener("load", fit); document.fonts && document.fonts.ready.then(fit); addEventListener("resize", () => { clearTimeout(fit.t); fit.t = setTimeout(fit, 150); });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  document.addEventListener("pointerover", (e) => { const c = e.target.closest && e.target.closest(".pcard"); if (!c || reduced.matches) return;
    if (e.relatedTarget && c.contains(e.relatedTarget)) return; const i = c.querySelector(".pbadge__i"); if (!i || i.getAnimations().length) return;
    const star = !!i.closest(".pbadge--new");
    i.animate(star ? [{ transform: "rotate(0) scale(1)" }, { transform: "rotate(30deg) scale(1.18)", offset: .5 }, { transform: "rotate(60deg) scale(1)" }]
      : [ // bolt: a strike from above with a spring, "ka-bam": a short lift, a stretched dive, squash on impact, two fading bounces
        { transform: "translateY(0) scale(1, 1)", easing: "cubic-bezier(.3,0,.5,1)" },
        { transform: "translateY(-3px) scale(1, 1)", offset: .14, easing: "cubic-bezier(.6,0,1,.6)" },
        { transform: "translateY(0) scale(.8, 1.45)", offset: .31, easing: "cubic-bezier(0,.5,.4,1)" },
        { transform: "translateY(0) scale(1.15, .8)", offset: .42, easing: "cubic-bezier(.4,0,.6,1)" },
        { transform: "translateY(0) scale(.94, 1.12)", offset: .6, easing: "cubic-bezier(.4,0,.6,1)" },
        { transform: "translateY(0) scale(1.04, .95)", offset: .78, easing: "cubic-bezier(.4,0,.6,1)" },
        { transform: "translateY(0) scale(1, 1)" }],
      { duration: star ? 560 : 660, easing: star ? "cubic-bezier(.45,0,.25,1)" : "linear" }); }, { passive: true });
}

// Bundle thumbs (the pick, "Кола на воді"): on hover, soft light rings spread from under the product, as if it stood on
// water: ellipses in perspective centred on its floor point, a new one every 1.6s, each fading out towards the frame's
// edge. They run behind the product (transform + opacity only). The ring picture (with its +8px blur) is drawn
// once into an image, so nothing is blurred live. Leaving starts no new rings; the ones out finish.
{
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let ringURL = null;
  const ringImg = (cssW) => { if (ringURL) return ringURL;
    const S = 2, W = Math.round(cssW * S), H = Math.round(W / 2.4), c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d"), pad = 8 * S * 2.5;
    const g = document.createElement("canvas"); g.width = W; g.height = H; const gx = g.getContext("2d");
    gx.translate(W / 2, H / 2); gx.scale(1, H / W); const rad = W / 2 - pad;
    const gr = gx.createRadialGradient(0, 0, 0, 0, 0, rad);
    gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(.45, "rgba(255,255,255,0)");
    gr.addColorStop(.66, "rgba(255,255,255,1)"); gr.addColorStop(.74, "rgba(255,255,255,.75)");
    gr.addColorStop(.84, "rgba(110,124,128,.85)"); gr.addColorStop(1, "rgba(84,96,92,0)");
    gx.fillStyle = gr; gx.beginPath(); gx.arc(0, 0, rad, 0, Math.PI * 2); gx.fill();
    x.filter = `blur(${8 * S}px)`; x.drawImage(g, 0, 0);
    ringURL = c.toDataURL("image/png"); return ringURL; };
  const floorOf = (img) => { try { const W = 60, H = Math.round(W * img.naturalHeight / img.naturalWidth) || 75, c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data;
      let by = -1, sx = 0, n = 0; for (let y = H - 1; y >= 0 && by < 0; y--) for (let i = 0; i < W; i++) if (d[(y * W + i) * 4 + 3] > 40) { by = y; }
      if (by < 0) return null; for (let y = Math.max(0, by - Math.round(H * .08)); y <= by; y++) for (let i = 0; i < W; i++) if (d[(y * W + i) * 4 + 3] > 40) { sx += i; n++; }
      return { x: n ? sx / n / W : .5, y: (by - H * .015) / H }; } catch { return null; } };
  document.querySelectorAll(".bundle__thumbs > div").forEach((box) => {
    const img = box.querySelector("img"); if (!img) return;
    box.style.position = "relative"; img.style.position = "relative"; img.style.zIndex = "1";
    const pond = document.createElement("span"); pond.className = "bpond"; pond.setAttribute("aria-hidden", "true"); box.insertBefore(pond, img);
    let tm = 0, f = null;
    const ring = () => { if (!f) { const r = img.naturalWidth ? floorOf(img) : null; f = r || { x: .5, y: .78 };
        // object-fit: contain: map the image's own fractions onto the box
        const bw = box.clientWidth, bh = box.clientHeight, s = Math.min(bw / img.naturalWidth, bh / img.naturalHeight) || 1, iw = img.naturalWidth * s, ih = img.naturalHeight * s;
        f = { x: ((bw - iw) / 2 + f.x * iw) / bw, y: ((bh - ih) / 2 + f.y * ih) / bh };
        pond.style.setProperty("--ring", `url(${ringImg(bw * 2.4)})`); }
      const e = document.createElement("i"); e.style.left = f.x * 100 + "%"; e.style.top = `calc(${f.y * 100}% + 6px)`; /* 3px lower, then 3px more */ pond.appendChild(e);
      const gone = () => e.parentNode && e.parentNode.removeChild(e);
      e.animate([{ transform: "translate(-50%,-50%) scale(.08)", opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: .95, offset: .65 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 0 }],
        { duration: 4800, easing: "cubic-bezier(.25,.55,.35,1)" }).finished.then(gone, gone); };
    box.addEventListener("pointerenter", () => { if (reduced.matches || tm) return; ring(); tm = setInterval(ring, 1600); });
    box.addEventListener("pointerleave", () => { clearInterval(tm); tm = 0; });
  });
}


// Journal photos breathe while the cursor is on the card: in about 2s up to 1.04, out about 2.7s, a short rest,
// again. A critically damped spring follows the breath, so entering, leaving (back to 1 in about a second) and coming
// back mid-breath never jump. Only the picture inside its frame scales.
{
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const IN = 2, OUT = 2.7, REST = .5, T = IN + OUT + REST, A = .04;
  const ease = (x) => .5 - .5 * Math.cos(Math.PI * x);
  const breath = (t) => { t %= T; return t < IN ? ease(t / IN) : t < IN + OUT ? 1 - ease((t - IN) / OUT) : 0; };
  document.querySelectorAll("#journal .jcard").forEach((card) => {
    const pic = card.querySelector(".jcard__pic"); if (!pic) return;
    let on = false, t = 0, x = 0, v = 0, raf = 0, last = 0;
    const frame = (now) => { const dt = Math.min(.05, last ? (now - last) / 1000 : 1 / 60); last = now; if (on) t += dt;
      const to = on ? A * breath(t) : 0, w = 5.5; v += (-w * w * (x - to) - 2 * w * v) * dt; x += v * dt;
      pic.style.transform = x > .0002 ? `scale(${(1 + x).toFixed(5)})` : "";
      if (on || Math.abs(x) > .0002 || Math.abs(v) > .0002) raf = requestAnimationFrame(frame); else { raf = 0; last = 0; x = 0; v = 0; pic.style.transform = ""; } };
    card.addEventListener("pointerenter", (e) => { if (RM.matches || e.pointerType === "touch") return; if (!on) t = 0; on = true; if (!raf) raf = requestAnimationFrame(frame); });
    card.addEventListener("pointerleave", () => { on = false; if (!raf && x) raf = requestAnimationFrame(frame); });
  });
}

/* bestsellers warm the page background while they are in view (15:52) */
(() => { const s = document.querySelector("#bestsellers"); if (!s || !("IntersectionObserver" in window)) return;
  new IntersectionObserver((es) => es.forEach((e) => document.body.classList.toggle("is-warm", e.isIntersecting)), { rootMargin: "-35% 0px -35% 0px" }).observe(s); })();

/* price bars: the black keeps 12px from the screen edges (16:05). A product card that touches a screen edge moves
   its whole text column (brand, name, price bar) in by the missing amount, so the bar starts 12px from the edge, the
   price stays in line with the name and nothing moves on hover (rules) */
(() => { const set = (c) => { const body = c.querySelector(".pcard__body"); if (!body || c.closest(".kgrid, .krail")) return; // lists of the shop have their own 2px (app.css)
    const r = c.getBoundingClientRect(), W = document.documentElement.clientWidth;
    const el = Math.min(12, Math.max(0, 12 - r.left)), er = Math.min(12, Math.max(0, r.right - (W - 12)));
    body.style.paddingLeft = (12 + el).toFixed(1) + "px"; body.style.paddingRight = (12 + er).toFixed(1) + "px";
    c.querySelectorAll(".buy:not(.vpick__opt):not(.vpick__face)").forEach((b) => { if (el || er) b.style.setProperty("width", "calc(100% + 24px)", "important"); else b.style.removeProperty("width"); }); };
  const all = (root) => root.querySelectorAll(".pcard").forEach(set);
  document.querySelectorAll(".rail").forEach((r) => { let q = 0; r.addEventListener("scroll", () => { if (!q) q = requestAnimationFrame(() => { q = 0; all(r); }); }, { passive: true }); });
  const every = () => all(document); addEventListener("load", every); addEventListener("resize", every); setTimeout(every, 800);
  document.addEventListener("pointerover", (e) => { const c = e.target.closest && e.target.closest(".pcard"); if (c) set(c); }, true); })();

/* categories carousel: hover staircase down (16:09). The card under the cursor grows 80px down, its neighbours
   48 / 24 / 10, copies of the loop count too; the tops stay on one line. Clip-path and transform only (CSS). */
(() => { const rail = document.querySelector("#categories"); if (!rail || !matchMedia("(hover: hover) and (min-width: 768px)").matches) return;
  const T = [80, 48, 24, 10]; let mx = null, q = 0;
  const paint = () => { q = 0; const cs = [...rail.querySelectorAll(".ccard")];
    let k = -1; if (mx != null) k = cs.findIndex((c) => { const r = c.getBoundingClientRect(); return mx >= r.left && mx < r.right + 2; });
    cs.forEach((c, j) => { const d = k < 0 ? 9 : Math.abs(j - k); c.style.setProperty("--lw", (T[d] || 0) + "px"); }); };
  const go = () => { if (!q) q = requestAnimationFrame(paint); };
  rail.addEventListener("pointermove", (e) => { mx = e.clientX; go(); });
  rail.addEventListener("pointerleave", () => { mx = null; go(); });
  rail.addEventListener("scroll", () => { if (mx != null) go(); }, { passive: true }); })();
