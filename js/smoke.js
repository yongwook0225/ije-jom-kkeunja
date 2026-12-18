/* 연기: 노이즈로 만든 솜뭉치 텍스처를 작은 캔버스에 겹쳐 그린 뒤 확대한다(폰에서도 가볍게). */
const Smoke = (() => {
  const SCALE = .5, MAX = 640, TEX = 128;
  const cv = document.createElement('canvas'), cx = cv.getContext('2d');
  let list = [], clock = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function texture(rgb) {
    const grids = [4, 8, 16].map(n => ({ n, v: Array.from({ length: (n + 1) * (n + 1) }, Math.random) }));
    const smooth = t => t * t * (3 - 2 * t);
    const at = (g, x, y) => {
      const fx = x * g.n, fy = y * g.n, x0 = Math.floor(fx), y0 = Math.floor(fy);
      const a = smooth(fx - x0), b = smooth(fy - y0), p = (i, j) => g.v[j * (g.n + 1) + i];
      return (p(x0, y0) * (1 - a) + p(x0 + 1, y0) * a) * (1 - b) + (p(x0, y0 + 1) * (1 - a) + p(x0 + 1, y0 + 1) * a) * b;
    };
    const c = document.createElement('canvas'); c.width = c.height = TEX;
    const g = c.getContext('2d'), im = g.createImageData(TEX, TEX);
    for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
      const u = x / TEX, v = y / TEX, i = (y * TEX + x) * 4;
      const n = at(grids[0], u, v) * .55 + at(grids[1], u, v) * .3 + at(grids[2], u, v) * .15;
      const fall = Math.max(0, 1 - Math.hypot(u - .5, v - .5) * 2);
      im.data[i] = rgb[0]; im.data[i + 1] = rgb[1]; im.data[i + 2] = rgb[2];
      im.data[i + 3] = 255 * Math.min(1, fall * fall * 1.5) * Math.max(0, Math.min(1, (n - .25) * 2.2));
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  /* 색마다 텍스처 한 벌을 처음 쓸 때 만든다 */
  const sets = {};
  let tex = null;

  function add(p) {
    if (list.length >= MAX) list.shift();
    list.push(Object.assign({ t: 0, rot: rnd(0, 6.28), vr: rnd(-.35, .35), tex: tex[Math.floor(rnd(0, tex.length))], seed: rnd(0, 100) }, p));
  }

  return {
    resize(w, h) { cv.width = Math.ceil(w * SCALE); cv.height = Math.ceil(h * SCALE); },

    tint(rgb) { tex = sets[rgb] || (sets[rgb] = Array.from({ length: 5 }, () => texture(rgb))); },
    clear() { list = []; },

    /* 입에서 내뿜는 연기. unit = 담배 길이(px) */
    breath(x, y, unit, power, size) {
      const a = rnd(-.3, .3), v = unit * rnd(.75, 1.5) * (.6 + power * .5);
      add({
        x: x + rnd(-8, 8), y, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, drag: 1.35, lift: unit * .13,
        r0: unit * .05, r1: unit * rnd(.32, .6) * size, life: rnd(3, 5.5) * Math.sqrt(size), alpha: rnd(.16, .3), sway: unit * .12
      });
    },
    /* 1인칭: 화면 아래(내 입)에서 앞으로 내뿜는 연기. unit = 화면 크기 기준 길이(px) */
    exhale(x, y, unit, power, size, thin = 1) {
      const a = rnd(-.6, .6), v = unit * rnd(1.1, 1.9) * (.6 + power * .5);
      add({
        x: x + rnd(-unit * .16, unit * .16), y: y + rnd(-unit * .05, unit * .05), vx: Math.sin(a) * v, vy: -Math.cos(a) * v, drag: 1.5, lift: unit * .1,
        r0: unit * .12, r1: unit * rnd(.32, .56) * size, life: rnd(2.6, 4.6) * Math.sqrt(size), alpha: rnd(.28, .44) * thin, sway: unit * .08
      });
    },
    /* 고개를 돌리면 떠 있는 연기도 같이 밀린다 */
    shift(dx, dy) { for (const p of list) { p.x += dx; p.y += dy; } },
    /* 담배 끝에서 피어오르는 실연기 */
    wisp(x, y, unit, k) {
      add({
        x: x + rnd(-2, 2), y, vx: rnd(-3, 3), vy: -unit * .2, drag: .25, lift: unit * .03,
        r0: unit * .018, r1: unit * rnd(.1, .2), life: rnd(2, 3.4), alpha: .3 * k, sway: unit * .09, line: true
      });
    },

    step(dt) {
      clock += dt;
      for (const p of list) {
        p.t += dt; p.rot += p.vr * dt;
        const d = Math.exp(-p.drag * dt);
        p.vx *= d; p.vy = p.vy * d - p.lift * dt;
        /* 실연기는 같은 흐름을 타서 한 줄로 흔들리고, 내뿜은 연기는 제각각 흩어진다 */
        const ph = p.line ? clock * 1.3 + p.y * .012 : clock * .6 + p.y * .007 + p.seed;
        p.x += (p.vx + Math.sin(ph) * p.sway * Math.min(1, p.t)) * dt;
        p.y += p.vy * dt;
      }
      list = list.filter(p => p.t < p.life);
    },

    draw(ctx, w, h) {
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
      for (const p of list) {
        const k = p.t / p.life, r = (p.r0 + (p.r1 - p.r0) * Math.sqrt(k)) * SCALE;
        cx.globalAlpha = p.alpha * Math.min(1, p.t * 7) * Math.pow(1 - k, 1.4);
        const c = Math.cos(p.rot), s = Math.sin(p.rot);
        cx.setTransform(c, s, -s, c, p.x * SCALE, p.y * SCALE);
        cx.drawImage(p.tex, -r, -r, r * 2, r * 2);
      }
      cx.globalAlpha = 1;
      ctx.drawImage(cv, 0, 0, w, h);
    }
  };
})();
