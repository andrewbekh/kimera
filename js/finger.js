/* Only in phone.html: the mouse works like a finger (drag scrolls, swipes, pulls sheets), hover is off */
(() => {
  const mm = window.matchMedia.bind(window);
  window.matchMedia = (q) => mm(q.replace(/\(hover(: hover)?\)|\(pointer: fine\)/g, "(max-width: 0px)").replace(/\(hover: none\)|\(pointer: coarse\)/g, "(min-width: 0px)"));
  Object.defineProperty(PointerEvent.prototype, "pointerType", { get: () => "touch" });
  const LOCK = "input, textarea, select";
  let s = null, eat = 0, raf = 0;
  const send = (type, e) => {
    const t = { clientX: e.clientX, clientY: e.clientY, pageX: e.pageX, pageY: e.pageY, target: s.t }, ev = new Event(type, { bubbles: true, cancelable: true });
    ev.touches = type === "touchend" ? [] : [t]; ev.changedTouches = [t]; ev.targetTouches = ev.touches;
    s.t.dispatchEvent(ev); return ev.defaultPrevented;
  };
  const scroller = (el, ax) => {
    for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      const c = getComputedStyle(n), o = ax === "x" ? c.overflowX : c.overflowY;
      if (/auto|scroll/.test(o) && (ax === "x" ? n.scrollWidth > n.clientWidth + 1 : n.scrollHeight > n.clientHeight + 1)) return n;
    }
    return ax === "y" ? document.scrollingElement : null;
  };
  const by = (n, ax, d) => n.scrollBy({ [ax === "x" ? "left" : "top"]: d, behavior: "instant" });
  const settle = (n) => { n.style.scrollSnapType = n.__snap || ""; };
  addEventListener("mousedown", (e) => {
    if (e.button || !(e.target instanceof Element) || e.target.closest(LOCK)) return;
    cancelAnimationFrame(raf); if (s && s.n) settle(s.n);
    s = { t: e.target, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, ax: "", n: null, v: 0, at: performance.now(), own: 0 };
    send("touchstart", e);
  }, true);
  addEventListener("mousemove", (e) => {
    if (!s || s.up) return;
    if (!(e.buttons & 1)) { end(e); return; }
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (send("touchmove", e)) { s.own = 1; s.moved = 1; return; }
    if (!s.ax) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      s.moved = 1; s.ax = Math.abs(dx) > Math.abs(dy) ? "x" : "y"; s.n = s.own ? null : scroller(s.t, s.ax);
      if (s.n) { s.n.__snap = s.n.style.scrollSnapType; s.n.style.scrollSnapType = "none"; }
    }
    const d = s.ax === "x" ? s.lx - e.clientX : s.ly - e.clientY, now = performance.now();
    if (s.n && !s.own) { by(s.n, s.ax, d); s.v = .7 * (d / Math.max(1, now - s.at)) + .3 * s.v; }
    s.at = now; s.lx = e.clientX; s.ly = e.clientY;
  }, true);
  const end = (e) => {
    if (!s || s.up) return;
    const g = s; g.up = 1; send("touchend", e);
    if (g.moved) eat = performance.now();
    if (!g.n) return;
    let v = performance.now() - g.at > 80 ? 0 : g.v, last = performance.now();
    const go = (now) => { const dt = Math.min(40, now - last); last = now; v *= Math.exp(-dt / 325); if (Math.abs(v) < .03) { settle(g.n); return; } by(g.n, g.ax, v * dt); raf = requestAnimationFrame(go); };
    raf = requestAnimationFrame(go);
  };
  addEventListener("mouseup", end, true);
  addEventListener("click", (e) => { if (eat && performance.now() - eat < 60) { e.preventDefault(); e.stopImmediatePropagation(); } eat = 0; }, true);
  addEventListener("dragstart", (e) => e.preventDefault(), true);
  addEventListener("DOMContentLoaded", () => parent.postMessage("kimera-phone-ready", "*"));
})();
