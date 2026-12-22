/* #phone on a computer: shows the shop in a window the size of a phone (phone.html in a frame) */
(() => {
  const small = () => Math.min(innerWidth, screen.width) < 500, on = () => location.hash === "#phone";
  const html = `<style>
html, body { margin: 0; height: 100%; background: #eef1ed; overflow: hidden; }
.pw { position: fixed; inset: 0; display: grid; place-items: center; background: #eef1ed; }
.pw iframe { box-sizing: content-box; width: 390px; height: min(844px, calc(100vh - 26px)); border: 1px solid #000; background: #eef1ed; display: block; }
.pw p { position: absolute; margin: 0; width: 300px; font: 14px/1.3 sans-serif; color: #000; }
</style><div class="pw"><p hidden>Вікно телефона тут не відкрилось. Звузь це вікно, і сайт сам стане мобільним</p><iframe src="phone.html" title="Kimera на телефоні"></iframe></div>`;
  if (on() && small()) history.replaceState(null, "", location.pathname + location.search); // on a real phone the link opens the home page
  let ready = 0;
  const watch = () => {
    addEventListener("message", (e) => { if (e.data === "kimera-phone-ready") ready = 1; });
    setTimeout(() => { if (!ready) { const f = document.querySelector(".pw iframe"), p = document.querySelector(".pw p"); if (f && p) { f.remove(); p.hidden = false; } } }, 15000);
  };
  if (on() && !small()) { watch(); document.write(html + '<plaintext hidden style="display:none">'); return; }
  addEventListener("hashchange", (e) => { if (!on() || small()) return; e.stopImmediatePropagation(); watch(); document.body.className = ""; document.body.innerHTML = html; });
})();
