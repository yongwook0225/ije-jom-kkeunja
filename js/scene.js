/* 장소의 여러 겹을 미리 그려 두고, 시선(cam)에 따라 겹마다 다르게 밀어서 그린다.
   cam.x, cam.y: -1 ~ 1. 0 이 정면. x 가 + 면 오른쪽을 본다(배경은 왼쪽으로 밀린다) */
const Scene = (() => {
  let W = 0, H = 0, L = 0, dpr = 1, span = 0, vspan = 0, id = null, built = [];

  function build() {
    built = Places.layers(id).map(l => {
      const w = Math.ceil(W + span * l.depth * 2), h = Math.ceil(H + vspan * l.depth * 2), Ll = L + vspan * l.depth;
      const k = Math.min(dpr, 2400 / w, 2400 / h), cv = document.createElement('canvas');
      cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
      const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.save(); l.paint(c, w, h, Ll, W); c.restore();
      return { l, cv, w, h, L: Ll };
    });
  }

  return {
    /* 고개를 끝까지 돌렸을 때 가장 가까운 겹이 밀리는 거리(px) */
    get span() { return span; }, get vspan() { return vspan; },
    /* 난간·탁자(물건이 놓이는 곳)가 있는 겹의 깊이. 물건도 이만큼 같이 밀어야 떠 보이지 않는다 */
    get ledge() { return built.reduce((m, b) => Math.max(m, b.l.depth), 0); },
    resize(w, h, ledge, ratio) { W = w; H = h; L = ledge; dpr = ratio; span = Math.min(W * .55, 480); vspan = Math.min(H * .07, 56); if (id) build(); },
    use(place) { id = place; build(); },
    draw(c, t, cam) {
      for (const b of built) {
        const d = b.l.depth, x = -span * d * (1 + cam.x), y = -vspan * d * (1 + cam.y);
        c.drawImage(b.cv, x, y, b.w, b.h);
        if (b.l.live) { c.save(); c.translate(x, y); b.l.live(c, b.w, b.h, b.L, t, W); c.restore(); }
      }
    }
  };
})();
