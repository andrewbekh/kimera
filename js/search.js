// Search in the menu row. Clicking the magnifier turns the menu's search segment into a field in the same place and
// drops a white panel from under it: frequent words + popular products, then live results while typing.
// Needs js/data.js (window.KIMERA) and css/search.css. Every [data-search] element opens it, and the "/" key does too.
{
  const D = window.KIMERA, H = document.documentElement;
  const header = document.getElementById("header"), seg = header && header.querySelector(".seg--search");
  if (D && seg) {
    const old = document.getElementById("search"); if (old) old.remove(); // the former full-screen search

    // ---------- What can be found ----------
    const WORDS = ["Kerastase", "шампунь", "маска для\u00a0волосся", "Olaplex", "сироватка", "крем для\u00a0рук"];
    // what people type besides the name on the label (own language, kind of product, brand by ear); key = product photo
    const ALSO = {
      "davines-oi-oil": "олія для волосся масло давінес",
      "aesop-eternal-karst": "парфуми парфумерія духи аромат езоп",
      "rated-green-real-shea-nourishing-shampoo": "шампунь для волосся ши рейтед грін",
      "sense-education-bath-jelly": "для душу ванни тіла сенс едюкейшн",
      "kerastase-nutritive-masquintense-riche": "маска керастаз",
      "tan-luxe-the-face": "автозасмага обличчя тан люкс",
      "olaplex-no5-conditioner": "кондиціонер бальзам для волосся олаплекс",
      "sense-education-hand-cream": "догляд за руками тіло сенс едюкейшн",
      "loreal-absolut-repair-molecular-serum": "для волосся лореаль serum",
      "keune-shine-therapy": "для волосся кене кьоне",
    };
    const norm = (s) => s.toLowerCase().normalize("NFD").replace(/(?![\u0306\u0308])[\u0300-\u036f]/g, "").normalize("NFC").replace(/[’'ʼ`«»".,]/g, "").replace(/\s+/g, " ").trim();
    const key = (p) => p.img.split("/").pop().replace(/\.\w+(\?.*)?$/, "");
    const thumb = (p) => (p.img.startsWith("assets/products/") ? "assets/_r/96/" + p.img.slice(7) : p.img.replace("assets/broq/", "assets/broq/sm/"));
    const goods = (D.goods || D.bestsellers).map((p) => ({ p, hay: " " + norm([p.brand, p.name, ALSO[key(p)] || "", ...((D.cats || []).filter((c) => c.slug === p.cat).map((c) => [c.name, (c.subs.find((s) => s[0] === p.sub) || [])[1] || ""].join(" "))), p.scent || "", p.brand === "Keune" ? "кене кьоне" : p.brand === "broq" ? "брок срібло" : ""].join(" ")) }));
    const cats = D.categories.filter((c) => { const k = (D.cats || []).find((x) => x.name === c.name); return !k || !D.goods || D.goods.some((p) => p.cat === k.slug); }) // a section without goods is not offered
      .map((c) => ({ c, hay: " " + norm(c.name) }));
    const SMALL = /^(в|у|з|із|зі|до|від|на|за|для|і|й|та|по|при|під|the|for|and|of)$/;
    // every typed word must begin some word of the product
    const match = (list, q) => { const all = q.split(" "), w = all.length > 1 ? all.filter((x) => !SMALL.test(x)) : all;
      return list.filter((g) => (w.length ? w : all).every((x) => g.hay.includes(" " + x))); };
    const uah = (n) => n.toLocaleString("uk-UA").replace(/\u202f|\u00a0/g, " ").replace(/ /g, "\u00a0") + "\u00a0₴";

    // ---------- Markup ----------
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const sf = el("div", "sf");
    sf.innerHTML = `<form class="sf__row" role="search">
      <svg class="sf__glass" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor"/><path d="m9.75 9.75 4.25 4.25" stroke="currentColor"/></svg>
      <div class="sf__in"><div class="sf__tags"></div><input type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="spList" aria-autocomplete="list" aria-label="Пошук: бренд, засіб або категорія"></div>
      <button type="button" class="sf__x" aria-label="Закрити пошук"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" stroke="currentColor"/></svg></button>
    </form>
    <div class="sp"><div class="sp__p"><div class="sp__s"><div><p class="sp__h"></p><div class="sp__w"></div></div><div><p class="sp__h" aria-live="polite"></p><p class="sp__0" hidden></p><div class="sp__g" id="spList" role="listbox" aria-label="Товари"></div></div></div></div></div>`;
    const $ = (s) => sf.querySelector(s);
    const input = $("input"), cross = $(".sf__x"), sp = $(".sp"), panel = $(".sp__p"), scroll = $(".sp__s"), words = $(".sp__w"), grid = $(".sp__g"), none = $(".sp__0"), tagBox = $(".sf__tags");
    // phones: a tapped word becomes a tag in the field, with a cross; brands add up, a brand and a kind of goods narrow each other
    let tags = []; const BRAND = /^(Kerastase|Olaplex)$/;
    const tagged = (list, t = tags) => [true, false].reduce((l, k) => { const g = t.filter((x) => BRAND.test(x) === k); return g.length ? l.filter((x) => g.some((w) => match([x], norm(w.replace(/\u00a0/g, " "))).length)) : l; }, list);
    const paintTags = () => { tagBox.replaceChildren(...tags.map((t) => { const b = el("button", "", t); b.type = "button"; b.dataset.t = t; b.setAttribute("aria-label", "Прибрати " + t); b.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" stroke="currentColor"/></svg>'); return b; })); sf.classList.toggle("has-tags", !!tags.length); tagBox.scrollLeft = 9999; sf.style.setProperty("--tg", tags.length ? tagBox.offsetWidth + 12 + "px" : "0px"); };
    const setTags = (t) => { tags = t; paintTags(); };
    const [leftH, rightH] = sf.querySelectorAll(".sp__h"), leftBox = words.parentElement;
    const phone = matchMedia("(max-width: 767px)"), MQ = matchMedia("(prefers-reduced-motion: reduce)"), calm = { get matches() { return MQ.matches || document.documentElement.classList.contains("m-still"); } };

    // one node per product, made once: typing only moves nodes, photos never load again or blink
    const node = new Map();
    const itemOf = (p) => { let a = node.get(p); if (a) return a;
      a = el("a", "sp__i"); a.href = p.id ? "#product-" + p.id : "#"; a.id = "sp-" + key(p); a.setAttribute("role", "option");
      const m = el("span", "sp__m"), im = el("img"); im.alt = ""; im.width = 48; im.height = 64; im.decoding = "sync"; im.src = phone.matches ? p.img : thumb(p); if (phone.matches) im.loading = "lazy";
      im.onerror = () => { im.onerror = null; im.src = p.img; }; m.append(im);
      const t = el("span", "sp__t"); t.append(el("span", "sp__b", p.brand), el("span", "sp__c", uah(p.price)), el("span", "sp__n", p.name));
      a.append(m, t); node.set(p, a); return a; };

    // ---------- Layout: the field sits exactly on the segment ----------
    let open = false, cols = 1, side = false, shown = [], cur = -1;
    const place = () => {
      const vw = H.clientWidth, vh = (window.visualViewport ? visualViewport.height : innerHeight);
      let W, bottom;
      if (phone.matches) {
        if (sf.parentElement !== document.body) document.body.append(sf);
        // the field stands at the bottom, under the thumb: the box is exactly the part of the screen the keyboard leaves free
        const v = window.visualViewport; sf.style.setProperty("--ty", (v ? v.offsetTop : 0) + "px"); sf.style.setProperty("--vh", vh + "px"); W = vw; bottom = 48;
      } else {
        if (sf.parentElement !== header) header.append(sf);
        const h = header.getBoundingClientRect(), s = seg.getBoundingClientRect();
        W = s.width < 560 ? h.right - s.left : s.width; // a narrow field: the panel runs on to the menu's right edge
        sf.style.setProperty("--sx0", s.left - h.left + "px"); sf.style.setProperty("--sw0", s.width + "px"); sf.style.setProperty("--pw", W + "px");
        bottom = h.top + 32;
        input.placeholder = s.width < 230 ? "Бренд або\u00a0засіб" : "Бренд, засіб або\u00a0категорія";
      }
      if (phone.matches) input.placeholder = tags.length ? "Уточни" : "Бренд, засіб або\u00a0категорія";
      const lw = W > 1000 ? 240 : 200;
      side = W >= 560; const room = W - 24 - (side ? lw + 12 : 0);
      cols = Math.max(1, Math.min(3, Math.floor((room + 2) / 262)));
      sp.classList.toggle("is-side", side); sp.style.setProperty("--lw", lw + "px");
      sp.style.setProperty("--mh", Math.max(160, vh - bottom - 13) + "px");
    };

    // ---------- Content ----------
    // phones: a small flame after "Популярне зараз", it burns all the time and throws a spark
    const HOT = window.__hot;
    const setCur = (i, byKey) => { if (cur === i) return; if (shown[cur]) { shown[cur].classList.remove("is-cur"); shown[cur].setAttribute("aria-selected", "false"); }
      cur = i; const a = shown[i]; if (a) { a.classList.add("is-cur"); a.setAttribute("aria-selected", "true"); input.setAttribute("aria-activedescendant", a.id); if (byKey) a.scrollIntoView({ block: "nearest", behavior: "instant" }); }
      else input.removeAttribute("aria-activedescendant"); };
    let sig = "";
    const paint = () => {
      const q = norm(input.value), on = tags.length, pool = on ? tagged(goods) : goods, found = q ? match(pool, q) : pool, fc = q ? match(cats, q) : [];
      const list = found.slice(0, phone.matches ? (q || on ? 40 : 16) : cols > 1 ? 6 : 4).map((g) => g.p);
      const w = q && fc.length ? fc.map((g) => g.c.name) : on ? WORDS.filter((x) => !tags.includes(x) && tagged(goods, [...tags, x]).length) : WORDS, empty = !list.length;
      setCur(-1);
      leftH.textContent = q && fc.length ? "Категорії" : "Часто шукають";
      const s2 = w.join("|"); if (s2 !== sig) { sig = s2; words.replaceChildren(...w.map((x) => { const b = el("button", "", x); b.type = "button"; b.dataset.k = q && fc.length ? "cat" : "word"; return b; })); }
      rightH.hidden = empty; none.hidden = !empty; grid.hidden = empty;
      rightH.textContent = q || on ? `Товари (\u00a0${found.length}\u00a0)` : "Популярне зараз"; if (!q && !on) rightH.insertAdjacentHTML("beforeend", HOT);
      if (empty) none.textContent = on && !q.length ? "Нічого не\u00a0знайшли" : fc.length ? "Відкрий категорію, щоб\u00a0побачити товари" : `Нічого не\u00a0знайшли за\u00a0запитом «${input.value.trim()}», спробуй назву бренду або\u00a0категорію`;
      leftBox.hidden = !w.length || !!q && !fc.length && !empty && !side; // phone: results come first, nothing above them
      const rows = Math.ceil(list.length / cols) || 1;
      grid.style.setProperty("--sp-cols", cols); grid.style.setProperty("--sp-rows", rows);
      shown = list.map((p, i) => { const a = itemOf(p); a.style.setProperty("--sp-k", i % rows); a.classList.remove("is-cur"); a.setAttribute("aria-selected", "false"); return a; });
      if (phone.matches) grid.scrollLeft = 0;
      if (shown.length !== grid.children.length || shown.some((a, i) => grid.children[i] !== a)) grid.replaceChildren(...shown);
    };
    // the panel's bottom edge glides to the new height; the content itself does not move
    let glide = null;
    const repaint = () => {
      const h0 = glide && glide.playState === "running" ? sf.__h : panel.offsetHeight; sf.classList.add("is-set");
      paint(); scroll.scrollTop = 0;
      const h1 = sf.__h = panel.offsetHeight; if (glide) glide.cancel();
      if (h0 === h1 || calm.matches) return;
      const up = phone.matches; if (h1 < h0 && !up) sp.style.height = h0 + "px";
      glide = panel.animate(up ? [{ clipPath: `inset(${h1 - h0}px 0 0 0)` }, { clipPath: "inset(0px 0 0 0)" }] : [{ clipPath: `inset(0 0 ${h1 - h0}px 0)` }, { clipPath: "inset(0 0 0px 0)" }], { duration: 260, easing: "cubic-bezier(.22,1,.36,1)" });
      const g = glide; g.onfinish = g.oncancel = () => { if (glide === g || g.playState === "finished") sp.style.height = ""; };
    };

    // ---------- Open / close ----------
    let liveT = 0, back = null;
    const build = () => { if (!sf.isConnected || !open) { place(); paint(); } };
    const show = (from) => {
      if (H.classList.contains("is-intro") || H.classList.contains("pre-intro")) return;
      if (open) { input.focus({ preventScroll: true }); return; }
      clearTimeout(liveT); back = from || seg; input.value = ""; setTags([]); sf.classList.remove("is-set"); build(); scroll.scrollTop = 0;
      sf.classList.add("is-live"); panel.getBoundingClientRect(); // the start position is on record before the move
      open = true; sf.classList.add("is-open"); seg.classList.add("is-on"); input.setAttribute("aria-expanded", "true");
      input.focus({ preventScroll: true }); // inside the click itself, so phones bring up the keyboard
      liveT = setTimeout(() => sf.classList.remove("is-live"), 900);
    };
    const hide = (toButton) => {
      if (!open) return; open = false; clearTimeout(liveT); if (glide) glide.cancel(); setCur(-1);
      sf.classList.add("is-live"); sf.classList.remove("is-open"); seg.classList.remove("is-on"); input.setAttribute("aria-expanded", "false");
      if (toButton && back && back.focus) { const b = back; b.classList.add("is-back"); b.focus({ preventScroll: true });
        const off = () => { b.classList.remove("is-back"); b.removeEventListener("blur", off); b.removeEventListener("keydown", off); }; b.addEventListener("blur", off); setTimeout(() => b.addEventListener("keydown", off)); }
       else if (sf.contains(document.activeElement)) document.activeElement.blur();
      liveT = setTimeout(() => { sf.classList.remove("is-live"); input.value = ""; setTags([]); }, 320);
    };

    // ---------- Events ----------
    document.querySelectorAll("[data-search]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); show(b); }));
    $("form").addEventListener("submit", (e) => e.preventDefault());
    cross.addEventListener("click", (e) => hide(e.detail === 0));
    cross.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch" && window.__iconPlay) window.__iconPlay(cross.firstElementChild, [{ transform: "rotate(0)" }, { transform: "rotate(90deg)" }], { duration: 1100 }); });
    input.addEventListener("input", repaint);
    sf.addEventListener("click", (e) => { if (e.target === sf && phone.matches) hide(); }); // the dark page behind the field
    words.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.k === "cat") { const c = (D.cats || []).find((x) => norm(x.name) === norm(b.textContent)); hide(); if (c) location.hash = "cat-" + c.slug; return; }
      if (phone.matches) { input.value = ""; setTags([...tags, b.textContent]); place(); repaint(); return; }
      input.value = b.textContent.replace(/\u00a0/g, " "); repaint(); input.focus({ preventScroll: true }); });
    tagBox.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; setTags(tags.filter((t) => t !== b.dataset.t)); place(); repaint(); });
    grid.addEventListener("click", (e) => { const a = e.target.closest(".sp__i"); if (!a) return; e.preventDefault(); const h = a.getAttribute("href"); hide(); if (h.length > 1) location.hash = h.slice(1); });
    grid.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") setCur(shown.indexOf(e.target.closest(".sp__i"))); });
    grid.addEventListener("pointerleave", () => setCur(-1));
    sf.addEventListener("keydown", (e) => {
      if (e.isComposing) return;
      if (e.key === "Backspace" && e.target === input && !input.value && tags.length) { setTags(tags.slice(0, -1)); place(); repaint(); return; }
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); hide(true); }
      else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && shown.length) { e.preventDefault(); const n = shown.length, d = e.key === "ArrowDown" ? 1 : -1;
        if (document.activeElement !== input) input.focus({ preventScroll: true });
        setCur(cur < 0 ? (d > 0 ? 0 : n - 1) : (cur + d + n) % n, true); }
      else if (e.key === "Enter" && e.target === input) { e.preventDefault(); const a = shown[cur] || ((input.value.trim() || tags.length) && shown[0]); if (a) a.click(); }
    });
    sf.addEventListener("focusout", (e) => { if (e.relatedTarget && !sf.contains(e.relatedTarget)) hide(); });
    document.addEventListener("pointerdown", (e) => { if (open && !sf.contains(e.target) && !(e.target.closest && e.target.closest("[data-search]"))) hide(); }, true);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && open) hide(true);
      else if (e.key === "/" && !open && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); show(); }
    });
    addEventListener("hashchange", () => { if (open && phone.matches) hide(); }); // "back" on a phone leads to the page, not under an open search
    // the menu changes under an open field: window size, the counter by "Корзина", the phone's keyboard, the promo strip
    const again = () => { if (!open) return; const c = cols, s = side; place(); if (c !== cols || s !== side) { sf.classList.add("is-set"); paint(); } };
    addEventListener("resize", again); if (window.visualViewport) ["resize", "scroll"].forEach((n) => visualViewport.addEventListener(n, again));
    if (window.ResizeObserver) new ResizeObserver(again).observe(seg);
    let sq = 0; addEventListener("scroll", () => { if (open && !sq) sq = requestAnimationFrame(() => { sq = 0; if (open) place(); }); }, { passive: true });

    // built and decoded ahead while the page is idle, so the first click is as smooth as the tenth
    const warm = () => { build(); if (!phone.matches) goods.forEach((g) => { const im = itemOf(g.p).querySelector("img"); if (im.decode) im.decode().catch(() => {}); }); };
    const idle = () => (window.requestIdleCallback || ((f) => setTimeout(f, 600)))(warm, { timeout: 3000 });
    if (/intro/.test(H.className)) addEventListener("intro:done", () => setTimeout(idle, 300), { once: true }); else idle();
  }
}
