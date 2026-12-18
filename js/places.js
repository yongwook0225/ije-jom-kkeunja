/* 장소 배경. 장소마다 여러 겹(layer)으로 그리고, 고개를 돌리면 먼 겹은 조금, 가까운 겹은 많이 움직인다(scene.js).
   겹: { depth: 0~1(1 = 가장 가까움), paint(c, w, h, L, vw): 한 번만 그리는 정지 화면, live(c, w, h, L, t, vw): 매 프레임 덧그리는 움직임 }
   w, h, L 은 그 겹 캔버스 기준(고개 돌릴 여유만큼 화면보다 넓다). L = 물건을 올려두는 난간/테이블 높이, vw = 실제 화면 너비 */
const Places = (() => {
  /* 같은 씨앗이면 같은 그림이 나오는 난수 */
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const SERIF = '"Gowun Batang", serif', SANS = '"IBM Plex Sans KR", sans-serif';
  const TAU = Math.PI * 2;

  function fade(c, x, y, w, h, stops) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    stops.forEach((s, i) => g.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s));
    c.fillStyle = g; c.fillRect(x, y, w, h);
  }
  function glow(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function surface(c, w, h, L, base, band, edge) {
    c.fillStyle = base; c.fillRect(0, L, w, h - L);
    c.fillStyle = band; c.fillRect(0, L, w, 9);
    c.fillStyle = edge; c.fillRect(0, L, w, 1.5);
  }
  /* 창문 격자. lit: 불 켜진 비율 */
  function windows(c, R, x, y, w, h, cw, ch, gx, gy, lit, colors, off) {
    for (let yy = y + gy; yy + ch < y + h - 2; yy += ch + gy) for (let xx = x + gx; xx + cw < x + w - 1; xx += cw + gx) {
      c.fillStyle = R() < lit ? colors[Math.floor(R() * colors.length)] : off; c.fillRect(xx, yy, cw, ch);
    }
  }
  const text = (c, t, x, y, size, color, weight = 600, font = SANS, align = 'center') => {
    c.fillStyle = color; c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y);
  };
  /* 부드러운 구름 조각. 한 번 만들어 두고 매 프레임 찍는다 */
  const puffs = {};
  function puff(color) {
    if (puffs[color]) return puffs[color];
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
    const g = cv.getContext('2d'), R = seeded(color.length * 97 + 5);
    for (let i = 0; i < 16; i++) {
      const x = 40 + R() * 176, y = 40 + (R() - .5) * 26, r = 18 + R() * 28;
      const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, color); rg.addColorStop(1, color.slice(0, 7) + '00');
      g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return (puffs[color] = cv);
  }

  /* ==================== 회사 옥상: 해 질 녘 서울을 내려다본다 ==================== */
  const roof = (() => {
    const hz = L => L * .5;   // 눈높이(지평선)
    const sky = {
      depth: .06,
      paint(c, w, h, L) {
        const z = hz(L);
        fade(c, 0, 0, w, h, [[0, '#18244a'], [.22, '#2f3a68'], [z / h * .62, '#6b5a86'], [z / h * .86, '#c8798a'], [z / h, '#f4a77f'], [Math.min(1, z / h + .08), '#f7c08e'], [1, '#e7a283']]);
        const R = seeded(3);
        for (let i = 0; i < 70; i++) { c.globalAlpha = .25 + R() * .5; c.fillStyle = '#fff4e6'; c.fillRect(R() * w, R() * z * .4, 1.2, 1.2); }
        c.globalAlpha = 1;
        glow(c, w * .6, z + 6, Math.min(w, 900) * .45, '#ffcf9a66');
        glow(c, w * .6, z + 4, 70, '#fff0c8cc');
        /* 높은 새털구름 */
        for (let i = 0; i < 9; i++) {
          const y = z * (.18 + R() * .55), cw = 160 + R() * 380, x = R() * w;
          c.fillStyle = i % 3 ? '#f2a6a033' : '#ffd6b03a';
          c.beginPath(); c.ellipse(x, y, cw / 2, 2 + R() * 4, (R() - .5) * .05, 0, TAU); c.fill();
        }
      },
      live(c, w, h, L, t) {
        const z = hz(L);
        /* 천천히 흘러가는 구름 */
        [[.3, .9, '#e9a3a466', 1.2], [.42, .55, '#ffc8a855', .9], [.2, 1.3, '#c58ba060', 1.6], [.55, .7, '#ffd9b04a', .7]].forEach(([k, v, col, s], i) => {
          const img = puff(col), cw = 256 * s * 1.6, x = ((i * 397 + t * v * 6) % (w + cw)) - cw;
          c.drawImage(img, x, z * k - 48 * s, cw, 96 * s);
        });
        /* 비행기: 깜빡이는 불빛 */
        const px = ((t * 14 + 120) % (w + 300)) - 150, py = z * .22 - px * .02;
        c.fillStyle = '#dcd8e4'; c.fillRect(px - 5, py, 10, 1.6);
        if (t % 1.2 < .12) glow(c, px, py, 7, '#ff6b6bff'); if ((t + .6) % 1.2 < .1) glow(c, px + 5, py, 6, '#ffffffff');
        /* 새 떼: 가끔 지나간다 */
        const bt = t % 26;
        if (bt < 14) {
          const bx = -60 + bt / 14 * (w + 120), by = z * .62 - bt * 3;
          c.strokeStyle = '#3b2d45'; c.lineWidth = 1.3;
          for (let i = 0; i < 7; i++) {
            const x = bx - Math.abs(i - 3) * 13 - i * 2, y = by + Math.abs(i - 3) * 7, f = Math.sin(t * 9 + i) * 3;
            c.beginPath(); c.moveTo(x - 5, y - f); c.quadraticCurveTo(x - 2, y - 2, x, y); c.quadraticCurveTo(x + 2, y - 2, x + 5, y - f); c.stroke();
          }
        }
      }
    };

    const far = {
      depth: .2,
      paint(c, w, h, L) {
        const z = hz(L), R = seeded(17);
        /* 먼 산 두 겹 */
        const ridge = (base, amp, col, seed) => {
          const r = seeded(seed); c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
          for (let x = 0, y = base; x <= w + 40; x += 40) { y += (r() - .5) * amp; y = Math.max(base - amp * 2.2, Math.min(base + amp, y)); c.lineTo(x, y); }
          c.lineTo(w, h); c.fill();
        };
        ridge(z - 26, 16, '#8c7a9a', 4); ridge(z - 10, 12, '#7a6a8e', 9);
        /* 남산과 타워 */
        const nx = w * .66, nh = L * .085;
        c.fillStyle = '#6c5c83'; c.beginPath(); c.moveTo(nx - 260, z + 6); c.bezierCurveTo(nx - 120, z - nh * .6, nx - 60, z - nh * 1.05, nx, z - nh);
        c.bezierCurveTo(nx + 70, z - nh * .95, nx + 150, z - nh * .4, nx + 280, z + 6); c.fill();
        const ty = z - nh;
        c.fillStyle = '#5a4b72'; c.fillRect(nx - 3, ty - 46, 6, 46); c.fillRect(nx - 9, ty - 58, 18, 13); c.fillRect(nx - 6, ty - 64, 12, 7); c.fillRect(nx - 1.4, ty - 104, 2.8, 42);
        c.fillStyle = '#ffe2b0'; c.fillRect(nx - 8, ty - 53, 16, 2);
        /* 먼 초고층 건물 */
        const lx = w * .22;
        c.fillStyle = '#665a80'; c.beginPath(); c.moveTo(lx - 16, z + 4); c.lineTo(lx - 9, z - L * .2); c.lineTo(lx - 2, z - L * .26); c.lineTo(lx + 2, z - L * .26); c.lineTo(lx + 9, z - L * .2); c.lineTo(lx + 16, z + 4); c.fill();
        c.fillStyle = '#ffe9c255'; for (let y = z - L * .19; y < z; y += 5) c.fillRect(lx - 8, y, 16, 1);
        /* 지평선의 낮은 도시, 노을에 흐리게 */
        for (let x = -10; x < w;) {
          const bw = 10 + R() * 26, bh = 6 + R() * 20; c.fillStyle = R() < .5 ? '#7e6b8e' : '#735f86'; c.fillRect(x, z + 4 - bh, bw, bh + 30); x += bw + R() * 3;
        }
        fade(c, 0, z - 30, w, 60, [[0, '#f4a77f00'], [.6, '#f4a77f40'], [1, '#f4a77f00']]);
      },
      live(c, w, h, L, t) {
        const z = hz(L), nx = w * .66, ty = z - L * .085;
        if (t % 2 < .9) glow(c, nx, ty - 105, 9, '#ff5a40dd');
        if ((t + .7) % 1.6 < .5) glow(c, w * .22, z - L * .265, 7, '#ff5a40cc');
      }
    };

    const city = {
      depth: .5,
      paint(c, w, h, L) {
        const z = hz(L), R = seeded(41), warm = ['#ffd79a', '#ffe7bd', '#ffc27a', '#cfe6ff'];
        /* 먼 줄부터 가까운 줄로: 가까울수록 크고 어둡고, 지붕이 눈높이 아래로 내려간다 */
        const rows = [
          { b: z + L * .07, hh: [.03, .1], bw: [16, 40], col: ['#7a668a', '#705f84'], lit: .14, win: [2, 2, 3, 3] },
          { b: z + L * .16, hh: [.05, .16], bw: [24, 58], col: ['#5c4c72', '#54476b'], lit: .2, win: [3, 3, 4, 4] },
          { b: z + L * .3, hh: [.08, .24], bw: [34, 80], col: ['#3d3656', '#37314f'], lit: .26, win: [4, 4, 5, 5] },
          { b: L + 20, hh: [.12, .3], bw: [60, 130], col: ['#282640', '#24223a'], lit: .3, win: [5, 6, 6, 6], apt: true }
        ];
        rows.forEach((r, ri) => {
          for (let x = -30; x < w + 30;) {
            const bw = r.bw[0] + R() * (r.bw[1] - r.bw[0]), bh = L * (r.hh[0] + R() * (r.hh[1] - r.hh[0])), y = r.b - bh;
            const apt = r.apt && R() < .4, col = r.col[R() < .5 ? 0 : 1];
            const W2 = apt ? bw * 1.6 : bw;
            c.fillStyle = col; c.fillRect(x, y, W2, bh + 60);
            /* 노을 받는 옆면 */
            c.fillStyle = '#f4a77f' + (ri < 2 ? '22' : '14'); c.fillRect(x, y, Math.max(2, W2 * .12), bh);
            const [cw, ch, gx, gy] = r.win;
            windows(c, R, x + 2, y + 4, W2 - 4, bh, cw, ch, gx, gy, r.lit, warm, '#ffffff08');
            if (apt) {   // 아파트 동 번호
              text(c, `${101 + Math.floor(R() * 9)}`, x + W2 / 2, y + 12, 11, '#c9c2da88', 600);
            }
            /* 옥상 물탱크, 안테나 */
            if (R() < .35) { c.fillStyle = col; c.fillRect(x + W2 * .2, y - 8, W2 * .22, 8); c.fillRect(x + W2 * .7, y - 16, 1.5, 16); }
            /* 교회 십자가 */
            if (ri >= 1 && R() < .07) {
              const cx = x + W2 / 2, cy = y - 18; glow(c, cx, cy, 26, '#ff384a55');
              c.fillStyle = '#ff5a5e'; c.fillRect(cx - 1.5, cy - 12, 3, 22); c.fillRect(cx - 7, cy - 6, 14, 3);
            }
            x += W2 + (R() < .3 ? 6 + R() * 10 : 1);
          }
          if (ri === 2) {   // 강변 고가도로
            const y = z + L * .33; c.fillStyle = '#2d2944'; c.fillRect(0, y, w, 7); c.fillStyle = '#4a4466'; c.fillRect(0, y, w, 1.5);
            for (let x = 20; x < w; x += 90) { c.fillStyle = '#2d2944'; c.fillRect(x, y + 7, 6, 40); glow(c, x + 3, y - 10, 12, '#ffcf8a66'); c.fillStyle = '#ffe1a8'; c.fillRect(x + 1, y - 11, 4, 2); }
          }
        });
        fade(c, 0, z, w, L * .2, [[0, '#f4a77f30'], [1, '#f4a77f00']]);
      },
      live(c, w, h, L, t) {
        const y = hz(L) + L * .33;
        /* 고가도로 차들: 위 차선은 전조등, 아래 차선은 미등 */
        for (let i = 0; i < 18; i++) {
          const k = (i * .618) % 1, x = ((k * (w + 200) + t * (60 + (i % 4) * 12)) % (w + 200)) - 100;
          c.fillStyle = '#fff6dd'; c.fillRect(x, y - 3, 3, 1.6); c.fillRect(x + 5, y - 3, 3, 1.6);
          const x2 = w - (((k * (w + 200) + t * (50 + (i % 3) * 14)) % (w + 200)) - 100);
          c.fillStyle = '#ff5a4a'; c.fillRect(x2, y + 2, 3, 1.6); c.fillRect(x2 + 5, y + 2, 3, 1.6);
        }
        /* 몇몇 창문은 켜졌다 꺼진다 */
        const R = seeded(5);
        for (let i = 0; i < 14; i++) {
          const x = R() * w, yy = hz(L) + L * (.12 + R() * .3), on = Math.sin(t * (.15 + R() * .2) + i * 2) > .3;
          c.fillStyle = on ? '#ffe3ad' : '#2a2640'; c.fillRect(Math.round(x), Math.round(yy), 4, 4);
        }
      }
    };

    const near = {
      depth: 1,
      paint(c, w, h, L, vw) {
        const R = seeded(23), cx = w / 2, side = vw * .5 + 10;
        /* 난간 기둥과 봉 */
        const rh = Math.min(84, L * .14), posts = [];
        for (let x = cx + 80; x < w + 80; x += 170) posts.push(x);
        for (let x = cx - 90; x > -80; x -= 170) posts.push(x);
        const pipe = (x0, y0, x1, y1, lw) => {
          c.lineCap = 'round'; c.strokeStyle = '#23382c'; c.lineWidth = lw + 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
          c.strokeStyle = '#46664f'; c.lineWidth = lw; c.stroke();
          c.strokeStyle = '#e9a58a99'; c.lineWidth = lw * .3; c.beginPath(); c.moveTo(x0, y0 - lw * .25); c.lineTo(x1, y1 - lw * .25); c.stroke();
        };
        pipe(-10, L - rh, w + 10, L - rh, 7); pipe(-10, L - rh * .48, w + 10, L - rh * .48, 5);
        posts.forEach(x => pipe(x, L - rh - 3, x, L, 6));
        /* 흡연구역 팻말 */
        const sx = cx + side + 70;
        c.fillStyle = '#f1eee6'; c.fillRect(sx, L - rh * .48 - 30, 74, 28); c.strokeStyle = '#1f2a3a'; c.lineWidth = 1.5; c.strokeRect(sx + 3, L - rh * .48 - 27, 68, 22);
        text(c, '흡연구역', sx + 37, L - rh * .48 - 16, 13, '#c33b2a', 700);
        /* 콘크리트 난간 벽 */
        fade(c, 0, L - 8, w, 16, ['#b9b0b0', '#8f8790', '#6e6878']);
        c.fillStyle = '#e9a58a'; c.fillRect(0, L - 8, w, 1.5);
        fade(c, 0, L + 8, w, h - L - 8, ['#4b4757', '#3a3646', '#2d2a38']);
        for (let i = 0; i < 26; i++) {   // 빗물 자국
          const x = R() * w; c.fillStyle = '#00000022'; c.fillRect(x, L + 8, 2 + R() * 6, (h - L) * (.2 + R() * .6));
        }
        c.fillStyle = '#1d1b26'; c.fillRect(cx - side - 60, L + 40, 18, 10);   // 배수구
        /* 왼쪽: 물탱크 */
        const tx = cx - side - 170, tw = 150, tt = L - L * .38;
        c.fillStyle = '#2f5d8a'; c.beginPath(); c.roundRect(tx, tt, tw, h - tt + 20, 18); c.fill();
        const tg = c.createLinearGradient(tx, 0, tx + tw, 0); tg.addColorStop(0, '#5f8fbd'); tg.addColorStop(.35, '#3c6e9e'); tg.addColorStop(1, '#1f3f63');
        c.fillStyle = tg; c.beginPath(); c.roundRect(tx + 3, tt + 3, tw - 6, h - tt + 14, 16); c.fill();
        for (let y = tt + 34; y < h; y += 36) { c.fillStyle = '#1f3f6366'; c.fillRect(tx + 3, y, tw - 6, 3); }
        text(c, '음용수', tx + tw / 2, tt + 60, 16, '#e7f0ff', 700);
        c.fillStyle = '#e9a58a66'; c.fillRect(tx + tw - 10, tt + 10, 4, h - tt);
        /* 오른쪽: 실외기 두 대와 깡통 재떨이, 스티로폼 화분 */
        const ax = cx + side + 70;
        [[ax, L - 6 - 96], [ax + 10, L - 6 - 196]].forEach(([x, y]) => {
          fade(c, x, y, 150, 98, ['#e9e6e0', '#c8c4c0', '#a8a3a4']);
          c.strokeStyle = '#7c7780'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, 148, 96);
          c.fillStyle = '#5c5864'; c.beginPath(); c.arc(x + 98, y + 49, 36, 0, TAU); c.fill();
          c.strokeStyle = '#8a8590'; c.lineWidth = 1.5; for (let r = 8; r < 36; r += 6) { c.beginPath(); c.arc(x + 98, y + 49, r, 0, TAU); c.stroke(); }
          c.fillStyle = '#3a3640'; c.fillRect(x + 12, y + 20, 34, 4); c.fillRect(x + 12, y + 30, 34, 4);
        });
        const kx = cx + side + 14;
        fade(c, kx, L - 40, 30, 34, ['#c94f3a', '#a83d2e', '#7a2c22']); c.fillStyle = '#6f6a74'; c.fillRect(kx - 1, L - 42, 32, 4);
        c.fillStyle = '#e9e2d6'; [[6, -44], [12, -45], [20, -44]].forEach(([dx, dy]) => c.fillRect(kx + dx, L + dy, 2.5, 6));
        const fx = cx - side - 125;
        c.fillStyle = '#efeeea'; c.fillRect(fx, L - 34, 110, 30); c.fillStyle = '#d6d3cc'; c.fillRect(fx, L - 34, 110, 4);
        c.strokeStyle = '#4f8f3c'; c.lineWidth = 3; c.lineCap = 'round';
        for (let i = 0; i < 9; i++) { const x = fx + 10 + i * 11; c.beginPath(); c.moveTo(x, L - 34); c.quadraticCurveTo(x + (R() - .5) * 18, L - 64, x + (R() - .5) * 24, L - 80 - R() * 20); c.stroke(); }
      }
    };
    return { layers: [sky, far, city, near], tint: ['#ff9a6a', .13], light: '#ffb48a' };
  })();

  /* ==================== 비 오는 밤 편의점 앞: 파라솔 아래에서 가게를 본다 ==================== */
  const store = (() => {
    const gyOf = L => L * .8;   // 가게 바닥선(거리 겹 기준)
    const sky = {
      depth: .06,
      paint(c, w, h, L) {
        fade(c, 0, 0, w, h, [[0, '#060b13'], [.35, '#0f1a26'], [.62, '#1f2832'], [1, '#2a2b33']]);
        glow(c, w * .3, L * .55, w * .5, '#ff9a5a12');
        const R = seeded(8);
        for (let x = -10; x < w;) {   // 멀리 아파트 실루엣
          const bw = 40 + R() * 80, bh = L * (.2 + R() * .25), y = L * .62 - bh;
          c.fillStyle = R() < .5 ? '#0c141d' : '#0f1822'; c.fillRect(x, y, bw, h);
          windows(c, R, x + 3, y + 6, bw - 6, bh, 3, 3, 5, 6, .12, ['#ffd38a88', '#cde4ff66'], '#ffffff04');
          if (R() < .3) glow(c, x + bw / 2, y - 4, 5, '#ff4a40aa');
          x += bw + 4 + R() * 30;
        }
      }
    };

    const street = {
      depth: .42,
      paint(c, w, h, L, vw) {
        const R = seeded(31), cx = w / 2, gy = gyOf(L), sw = Math.max(320, Math.min(vw * .92, 760)), sx = cx - sw / 2;
        const fh = L * .3, gt = gy - fh, sg = L * .075, bt = gt - sg;
        /* 가운데 상가 건물(편의점 위로 3개 층) */
        const bx = sx - 30, bw = sw + 60;
        c.fillStyle = '#262b31'; c.fillRect(bx, -10, bw, bt + 10);
        for (let y = bt - 6; y > -10; y -= 6) { c.fillStyle = '#ffffff06'; c.fillRect(bx, y, bw, 1); }
        const floors = [['코인노래방', '#b66cff', '#2a173d'], ['수학 학원', '#5fc1ff', '#10283b'], ['치과', '#58d39a', '#0f3022']];
        floors.forEach(([name, col, bg], i) => {
          const fy = bt - (i + 1) * L * .13;
          if (fy < -L * .13) return;
          windows(c, R, bx + 10, fy + L * .045, bw - 20, L * .08, 34, L * .05, 14, 8, i === 1 ? .6 : .35, ['#e8f2ff', '#cfe2f5', '#ffe9c4'], '#141a20');
          const pw = Math.min(bw * .5, 260);
          c.fillStyle = bg; c.fillRect(cx - pw / 2, fy + 4, pw, L * .036);
          c.strokeStyle = col; c.lineWidth = 2; c.strokeRect(cx - pw / 2 + 2, fy + 6, pw - 4, L * .036 - 4);
          text(c, name, cx, fy + 4 + L * .018, Math.min(20, L * .026), col, 700);
        });
        /* 왼쪽 이웃: 치킨집 */
        const lx = bx - 360;
        c.fillStyle = '#1d2227'; c.fillRect(lx, L * .05, 360, gy - L * .05);
        windows(c, R, lx + 14, L * .08, 330, gt - L * .15, 30, L * .05, 16, 14, .4, ['#ffe2a8', '#fff1d6'], '#11161a');
        fade(c, lx + 20, gt, 320, fh, ['#ffcf73', '#e89a3e', '#a95f23']);
        c.fillStyle = '#5a2c10aa'; for (let i = 0; i < 5; i++) c.fillRect(lx + 40 + i * 62, gt + fh * .45, 40, fh * .55);   // 의자 실루엣
        c.fillStyle = '#ffd338'; c.fillRect(lx + 30, bt + 8, 300, sg - 10); text(c, '치킨 · 호프', lx + 180, bt + 8 + (sg - 10) / 2, sg * .5, '#6a1f0d', 700);
        /* 오른쪽 이웃: 문 닫은 세탁소, 위층 약국 */
        const rx = bx + bw;
        c.fillStyle = '#20262b'; c.fillRect(rx, L * .1, 380, gy - L * .1);
        windows(c, R, rx + 14, L * .14, 350, gt - L * .22, 30, L * .05, 16, 14, .22, ['#f4f1e6', '#d8ecff'], '#12171b');
        fade(c, rx + 16, gt, 340, fh, ['#8e959b', '#6c737a', '#50565c']);
        for (let y = gt; y < gy; y += 6) { c.fillStyle = '#00000030'; c.fillRect(rx + 16, y, 340, 2); }
        c.fillStyle = '#e8ecef'; c.fillRect(rx + 30, bt + 8, 220, sg - 10); text(c, '세탁 · 수선', rx + 140, bt + 8 + (sg - 10) / 2, sg * .45, '#2b4a6b', 700);
        /* 편의점 */
        fade(c, sx, gt, sw, fh, ['#e9f6f0', '#c9e4dc', '#a5c9c2']);
        /* 안쪽 냉장고(뒤쪽 오른편) */
        fade(c, sx + sw * .58, gt + fh * .08, sw * .4, fh * .62, ['#f7ffff', '#d4f0f4', '#a9dbe2']);
        for (let i = 0; i < 6; i++) { c.fillStyle = '#7fb3bd'; c.fillRect(sx + sw * .58 + i * sw * .4 / 6, gt + fh * .08, 2, fh * .62); }
        const goods = ['#d4563f', '#e6a63c', '#3f7fb8', '#6fb05a', '#8a5aa6', '#f1e3c2'];
        for (let r = 0; r < 4; r++) {
          const y = gt + fh * (.22 + r * .17);
          for (let x = sx + 10; x < sx + sw * .56;) {
            const pw = 5 + R() * 8, ph = fh * (.06 + R() * .06); c.fillStyle = goods[Math.floor(R() * goods.length)]; c.fillRect(x, y - ph, pw, ph); x += pw + 1.5;
          }
          c.fillStyle = '#7d9c98'; c.fillRect(sx + 6, y, sw * .54, 3);
        }
        /* 계산대 */
        c.fillStyle = '#5f6e70'; c.fillRect(sx + sw * .06, gt + fh * .7, sw * .26, fh * .3); c.fillStyle = '#2d3a3d'; c.fillRect(sx + sw * .1, gt + fh * .6, 22, 14);
        /* 천장 형광등 */
        for (let i = 0; i < 4; i++) { c.fillStyle = '#ffffff'; c.fillRect(sx + sw * (.08 + i * .24), gt + 6, sw * .14, 3); }
        /* 유리 틀, 문, 반사 */
        c.fillStyle = '#26333a'; [0, .3, .62, 1].forEach(k => c.fillRect(sx + sw * k - 4, gt, 8, fh)); c.fillRect(sx, gt, sw, 5); c.fillRect(sx, gy - 6, sw, 6);
        c.fillStyle = '#ffffff1a'; [.08, .42, .76].forEach(k => { const x = sx + sw * k; c.beginPath(); c.moveTo(x + 26, gt); c.lineTo(x + 50, gt); c.lineTo(x + 16, gy); c.lineTo(x - 8, gy); c.fill(); });
        c.fillStyle = '#f2e9d4'; c.fillRect(sx + sw * .44, gt + fh * .46, 34, 12); text(c, '당기세요', sx + sw * .44 + 17, gt + fh * .46 + 6, 8, '#2b3a40', 700);
        [['2+1', .02, '#e4573d'], ['1+1', .2, '#2f6f9c'], ['얼음컵', .66, '#2f8a6c']].forEach(([t, k, col]) => {
          const x = sx + sw * k + 8, y = gt + fh * .6, pw = Math.min(72, sw * .14);
          c.fillStyle = '#fbf3df'; c.fillRect(x, y, pw, pw * .62); text(c, t, x + pw / 2, y + pw * .31, pw * .28, col, 700);
        });
        /* 간판 */
        glow(c, cx, bt + sg / 2, sw * .7, '#58e0c830');
        fade(c, sx - 6, bt, sw + 12, sg, ['#1aa68f', '#12866f']);
        c.fillStyle = '#ffffff'; c.fillRect(sx - 6, bt + sg * .78, sw + 12, sg * .1); c.fillStyle = '#ff8a3d'; c.fillRect(sx - 6, bt + sg * .88, sw + 12, sg * .12);
        text(c, '24시 편의점', cx, bt + sg * .42, sg * .5, '#ffffff', 700);
        /* 가로등 */
        const px = bx - 40; c.fillStyle = '#2b2f33'; c.fillRect(px, L * .12, 6, gy - L * .12); c.fillRect(px - 2, L * .12, 46, 5);
        glow(c, px + 40, L * .12 + 10, 120, '#ffb45a30'); glow(c, px + 40, L * .12 + 8, 18, '#ffe0a8ff');
        /* 젖은 보도와 불빛 반사 */
        fade(c, 0, gy, w, h - gy, ['#1a2328', '#11181c']);
        for (let y = gy + 8; y < h; y += 16) { c.fillStyle = '#ffffff07'; c.fillRect(0, y, w, 1); }
        const refl = (x, rw, col, a) => { const g = c.createLinearGradient(0, gy, 0, gy + (h - gy) * .9); g.addColorStop(0, col + a); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(x, gy, rw, h - gy); };
        refl(sx, sw, '#c9ece4', '40'); refl(sx - 6, sw + 12, '#1aa68f', '22'); refl(lx + 20, 320, '#ffcf73', '33'); refl(px + 30, 20, '#ffd08a', '40');
      },
      live(c, w, h, L, t, vw) {
        const cx = w / 2, gy = gyOf(L), sw = Math.max(320, Math.min(vw * .92, 760)), sx = cx - sw / 2, fh = L * .3, gt = gy - fh;
        /* 점원: 계산대 뒤에서 가끔 움직인다 */
        const ex = sx + sw * (.16 + Math.sin(t * .35) * .06), ey = gt + fh * .5;
        c.fillStyle = '#2b4b55'; c.beginPath(); c.arc(ex, ey, 8, 0, TAU); c.fill(); c.fillStyle = '#2f8a6c'; c.beginPath(); c.roundRect(ex - 12, ey + 8, 24, fh * .22, 6); c.fill();
        /* 손님 한 명이 진열대 사이를 오간다 */
        const k = (t % 30) / 30, gx2 = sx + sw * (.3 + Math.sin(k * TAU) * .12), gy2 = gt + fh * .46;
        c.fillStyle = '#3c3a48'; c.beginPath(); c.arc(gx2, gy2, 9, 0, TAU); c.fill(); c.fillRect(gx2 - 11, gy2 + 8, 22, fh * .3);
        /* 노래방 간판 테두리 불빛이 돌아간다 */
        const fy = gt - L * .075 - L * .13, pw = Math.min((sw + 60) * .5, 260);
        for (let i = 0; i < 18; i++) { if ((i + Math.floor(t * 6)) % 3) continue; glow(c, cx - pw / 2 + 4 + i * (pw - 8) / 17, fy + 4, 5, '#e3a8ffcc'); }
        /* 뒤로 차가 지나가면 불빛이 가게 앞을 훑는다 */
        const ct = t % 11;
        if (ct < 2.2) {
          const x = -300 + ct / 2.2 * (w + 600), g = c.createLinearGradient(x - 220, 0, x + 220, 0);
          g.addColorStop(0, '#fff3d000'); g.addColorStop(.5, '#fff3d01c'); g.addColorStop(1, '#fff3d000');
          c.fillStyle = g; c.fillRect(x - 220, gt - L * .2, 440, h);
        }
      }
    };

    const walk = {
      depth: .68,
      paint(c, w, h, L, vw) {
        const cx = w / 2, R = seeded(66), fy = L * .9;
        /* 옆 파라솔 테이블들(비어 있음) */
        const table = (x, s) => {
          c.fillStyle = '#d6d0c2'; c.fillRect(x - 3, fy - 150 * s, 6, 150 * s);
          c.fillStyle = '#2e7a55'; c.beginPath(); c.ellipse(x, fy - 52 * s, 70 * s, 12 * s, 0, 0, TAU); c.fill();
          c.fillStyle = '#44a073'; c.beginPath(); c.ellipse(x, fy - 54 * s, 70 * s, 10 * s, 0, 0, TAU); c.fill();
          c.fillStyle = '#2e7a55'; c.fillRect(x - 50 * s, fy - 50 * s, 6 * s, 50 * s); c.fillRect(x + 44 * s, fy - 50 * s, 6 * s, 50 * s);
          [-1, 1].forEach(d => { c.fillStyle = '#c23b2b'; c.fillRect(x + d * 92 * s - 22 * s, fy - 40 * s, 44 * s, 6 * s); c.fillRect(x + d * 92 * s - 20 * s, fy - 80 * s, 6 * s, 80 * s); c.fillRect(x + d * 92 * s + 14 * s, fy - 40 * s, 6 * s, 40 * s); c.fillRect(x + d * 92 * s - 22 * s, fy - 80 * s, 44 * s, 6 * s); });
          /* 접힌 파라솔 */
          c.fillStyle = '#b8352a'; c.beginPath(); c.moveTo(x - 8 * s, fy - 150 * s); c.lineTo(x, fy - 230 * s); c.lineTo(x + 8 * s, fy - 150 * s); c.fill();
        };
        table(cx - vw * .5 - 120, 1); table(cx + vw * .5 + 140, 1.1);
        /* 맥주 상자 더미 */
        const bx = cx + vw * .5 + 330;
        for (let r = 0; r < 4; r++) for (let i = 0; i < 2; i++) { c.fillStyle = r % 2 ? '#2f6db3' : '#2a5fa0'; c.fillRect(bx + i * 74, fy - (r + 1) * 34, 70, 32); c.fillStyle = '#1d4a80'; for (let k = 0; k < 4; k++) c.fillRect(bx + i * 74 + 6 + k * 16, fy - (r + 1) * 34 + 6, 10, 20); }
        /* 우산꽂이 */
        const ux = cx - vw * .5 - 300; c.fillStyle = '#5a6066'; c.fillRect(ux, fy - 60, 40, 60);
        ['#d94f3a', '#2d6fb3', '#f2c443', '#3f3f46'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(ux + 8 + i * 8, fy - 60); c.lineTo(ux + 4 + i * 10, fy - 110 - R() * 20); c.stroke(); });
        /* 물웅덩이 */
        for (let i = 0; i < 6; i++) { c.fillStyle = '#9fd7d012'; c.beginPath(); c.ellipse(R() * w, fy + 6 + R() * 30, 40 + R() * 80, 4 + R() * 6, 0, 0, TAU); c.fill(); }
      },
      live(c, w, h, L, t) {
        const fy = L * .9;
        /* 우산 쓴 사람들이 가게 앞을 지나간다 */
        [[0, 22, 1, '#3d6fa8'], [9, 26, -1, '#b8453a'], [17, 19, 1, '#2f2f36'], [23, 30, -1, '#e3b33d']].forEach(([off, dur, dir, col]) => {
          const k = ((t + off) % 34) / dur; if (k > 1) return;
          const x = dir > 0 ? -80 + k * (w + 160) : w + 80 - k * (w + 160), step = Math.sin(t * 7 + off);
          c.fillStyle = '#14191e'; c.beginPath(); c.roundRect(x - 13, fy - 108, 26, 64, 9); c.fill();
          c.fillRect(x - 9 + step * 5, fy - 48, 7, 48); c.fillRect(x + 2 - step * 5, fy - 48, 7, 48);
          c.beginPath(); c.arc(x, fy - 116, 10, 0, TAU); c.fill();
          c.fillStyle = col + 'dd'; c.beginPath(); c.ellipse(x, fy - 128, 44, 24, 0, Math.PI, 0); c.fill();
          c.strokeStyle = '#0d1115'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, fy - 128); c.lineTo(x, fy - 100); c.stroke();
          c.fillStyle = col + '22'; c.beginPath(); c.ellipse(x, fy + 14, 34, 5, 0, 0, TAU); c.fill();   // 바닥 반사
        });
        /* 멀리 내리는 비 */
        c.strokeStyle = '#b8d4dc40'; c.lineWidth = 1; c.beginPath();
        for (let i = 0; i < 90; i++) {
          const a = (i * .7548) % 1, b = (i * .5698) % 1, y = ((b + t * 1.4) % 1) * (h + 40) - 20, x = a * w;
          c.moveTo(x, y); c.lineTo(x - 2, y + 14);
        }
        c.stroke();
      }
    };

    const near = {
      depth: 1,
      paint(c, w, h, L, vw) {
        const cx = w / 2, R = seeded(90), top = Math.max(40, L * .16);
        /* 파라솔 안쪽 천: 빨강과 흰색이 번갈아 */
        const px = cx + vw * .42;
        for (let i = -14; i < 14; i++) {
          c.fillStyle = i % 2 ? '#a3261c' : '#d9d2c4';
          c.beginPath(); c.moveTo(px, -top * 2.2); c.lineTo(px + i * 140, top + 6); c.lineTo(px + (i + 1) * 140, top + 6); c.fill();
        }
        fade(c, 0, 0, w, top + 8, [[0, '#00000099'], [1, '#00000033']]);
        /* 테두리 물결 */
        for (let x = -20, i = 0; x < w + 20; x += 34, i++) { c.fillStyle = i % 2 ? '#8a1f16' : '#bdb6a8'; c.beginPath(); c.moveTo(x, top); c.lineTo(x + 34, top); c.lineTo(x + 34, top + 10); c.arc(x + 17, top + 10, 17, 0, Math.PI); c.fill(); }
        /* 파라솔 기둥 */
        fade(c, px - 5, top, 10, L - top, ['#d8d4cc', '#b9b4aa']); c.fillStyle = '#ffffff55'; c.fillRect(px - 3, top, 2, L - top);
        /* 우리 테이블 */
        const g = c.createLinearGradient(0, L, 0, h); g.addColorStop(0, '#3c9b6c'); g.addColorStop(.08, '#2f8059'); g.addColorStop(1, '#1d5a3e');
        c.fillStyle = g; c.fillRect(0, L, w, h - L);
        c.fillStyle = '#7fd1a8'; c.fillRect(0, L, w, 2);
        for (let x = 0; x < w; x += 22) { c.fillStyle = '#00000014'; c.fillRect(x, L + 4, 2, h - L); }
        /* 가게 불빛이 비친 물기와 빗방울 */
        const sh = c.createLinearGradient(0, L, 0, L + 60); sh.addColorStop(0, '#d8fff422'); sh.addColorStop(1, '#d8fff400'); c.fillStyle = sh; c.fillRect(cx - vw * .4, L, vw * .8, 60);
        for (let i = 0; i < 120; i++) { const x = R() * w, y = L + 6 + R() * (h - L), r = 1 + R() * 2.5; c.fillStyle = '#e3fff066'; c.beginPath(); c.ellipse(x, y, r, r * .7, 0, 0, TAU); c.fill(); c.fillStyle = '#0c3a2666'; c.fillRect(x - r * .3, y + r * .4, r * .9, 1); }
        /* 가장자리 소품: 컵라면, 캔커피 */
        const rx = cx - vw * .5 - 70;
        fade(c, rx, L - 54, 64, 50, ['#f3efe6', '#d8d1c2']); c.fillStyle = '#c8392a'; c.fillRect(rx, L - 40, 64, 14); text(c, '컵라면', rx + 32, L - 33, 10, '#fff', 700);
        c.fillStyle = '#e9e5dc'; c.beginPath(); c.ellipse(rx + 32, L - 54, 32, 5, 0, 0, TAU); c.fill();
        const kx = cx + vw * .5 + 50; fade(c, kx, L - 60, 28, 58, ['#4a3324', '#8b5e3c', '#3a2618']); c.fillStyle = '#c9c6c0'; c.fillRect(kx, L - 62, 28, 4); text(c, '커피', kx + 14, L - 34, 9, '#f6e4c8', 700);
      },
      live(c, w, h, L, t, vw) {
        const top = Math.max(40, L * .16);
        /* 파라솔 끝에서 떨어지는 물방울 */
        for (let i = 0; i < 22; i++) {
          const x = ((i * 137.5) % w), per = 1.1 + (i % 5) * .35, k = ((t + i * .29) % per) / per, y = top + 22 + k * k * (L - top) * 1.1;
          if (y > L) { if (k < .98) { c.strokeStyle = '#cfefff55'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, L + 4, 3 + (k - .9) * 60, 1.2, 0, 0, TAU); c.stroke(); } continue; }
          c.fillStyle = '#d6f2ffaa'; c.beginPath(); c.ellipse(x, y, 1.6, 3.4, 0, 0, TAU); c.fill();
        }
        /* 테이블에 튀는 빗방울 */
        for (let i = 0; i < 10; i++) {
          const k = ((t * 1.7 + i * .37) % 1), x = ((i * 211 + Math.floor(t * 1.7 + i * .37) * 97) % w), y = L + 12 + (i * 53 % Math.max(1, h - L - 20));
          c.globalAlpha = 1 - k; c.strokeStyle = '#d8fff0'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, 2 + k * 10, .6 + k * 2.4, 0, 0, TAU); c.stroke();
        }
        c.globalAlpha = 1;
      }
    };
    return { layers: [sky, street, walk, near], tint: ['#7fd6e0', .12], light: '#bff4ff' };
  })();

  /* ==================== 예전 한 장짜리 배경: 주황 천막 포장마차, 새벽 PC방 ==================== */
  const flat = {
    /* 주황 천막 포장마차 */
    bar(c, w, h, L) {
      fade(c, 0, 0, w, L, ['#3a110d', '#7c2a18', '#b5471f', '#c9602b']);
      for (let x = 0, i = 0; x < w; x += 46, i++) {
        c.fillStyle = i % 2 ? '#00000014' : '#ffb06a12'; c.fillRect(x, 0, 46, L); c.fillStyle = '#2a0b0840'; c.fillRect(x, 0, 2, L);
      }
      const R = seeded(58), n = Math.max(2, Math.round(w / 260)), pw = w / n;
      /* 비닐 창 너머 밤거리 */
      for (let i = 0; i < n; i++) {
        const x = i * pw + 16, y = L * .56, ww = pw - 32, hh = L * .3;
        c.save(); c.beginPath(); c.roundRect(x, y, ww, hh, 14); c.clip();
        fade(c, x, y, ww, hh, ['#1a1d33', '#2d2740', '#4a3040']);
        for (let k = 0; k < 16; k++) { c.fillStyle = ['#ffcf7a66', '#ff8d6a55', '#9ec4ff44'][k % 3]; c.beginPath(); c.arc(x + R() * ww, y + hh * (.25 + R() * .7), 4 + R() * 11, 0, 7); c.fill(); }
        c.fillStyle = '#ffffff12'; c.beginPath(); c.moveTo(x + ww * .2, y); c.lineTo(x + ww * .38, y); c.lineTo(x + ww * .16, y + hh); c.lineTo(x - ww * .02, y + hh); c.fill();
        c.restore(); c.strokeStyle = '#4f170e'; c.lineWidth = 4; c.beginPath(); c.roundRect(x, y, ww, hh, 14); c.stroke();
      }
      /* 줄에 건 메뉴판 */
      c.fillStyle = '#30100b'; c.fillRect(0, L * .385, w, 3);
      const menu = ['골뱅이', '닭발', '어묵탕', '계란말이', '오돌뼈', '홍합탕', '꼼장어'], mw = 34, gap = Math.max(50, w / Math.max(6, Math.floor(w / 62)));
      for (let x = gap / 2, i = 0; x < w; x += gap, i++) {
        const t = menu[i % menu.length], mh = t.length * 19 + 16;
        c.save(); c.translate(x, L * .385); c.rotate((R() - .5) * .07); c.fillStyle = i % 3 === 1 ? '#ffe28a' : '#f8efd9'; c.fillRect(-mw / 2, 0, mw, mh);
        c.fillStyle = '#8c1f14'; c.font = '700 17px ' + SERIF; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; [...t].forEach((ch, k) => c.fillText(ch, 0, 21 + k * 19)); c.restore();
      }
      /* 전구 줄 */
      const span = 120;
      c.strokeStyle = '#230a07'; c.lineWidth = 2;
      for (let x = -20; x < w; x += span) { c.beginPath(); c.moveTo(x, L * .29); c.quadraticCurveTo(x + span / 2, L * .345, x + span, L * .29); c.stroke(); }
      for (let x = -20; x < w + span; x += span / 2) { const y = (Math.round((x + 20) / (span / 2)) % 2 ? L * .3175 : L * .29) + 7; glow(c, x, y, 58, '#ffc46655'); c.fillStyle = '#ffe9b8'; c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fill(); }
      /* 옆 테이블 손님 */
      for (let x = 34; x < w; x += 92 + R() * 60) {
        const s = 30 + R() * 8, y = L - s * 2.1; c.fillStyle = '#4b170f';
        c.beginPath(); c.arc(x, y, s * .5, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - s, L); c.quadraticCurveTo(x - s * .95, y + s * .6, x, y + s * .55); c.quadraticCurveTo(x + s * .95, y + s * .6, x + s, L); c.fill();
      }
      surface(c, w, h, L, '#23110f', '#8f8078', '#f0d9c2');
    },

    /* 새벽 PC방 */
    pc(c, w, h, L) {
      fade(c, 0, 0, w, L, ['#1b1926', '#262235', '#2f2a40']);
      const mid = w / 2;
      c.fillStyle = '#ffffff08'; for (let i = -8; i <= 8; i++) { c.beginPath(); c.moveTo(mid + i * 26, L * .42); c.lineTo(mid + i * 26 + 2, L * .42); c.lineTo(mid + i * 120 + 8, 0); c.lineTo(mid + i * 120, 0); c.fill(); }
      [[-1, '#ff7f6a'], [1, '#5fc4c0']].forEach(([s, col]) => { c.strokeStyle = col + '30'; c.lineWidth = 14; c.beginPath(); c.moveTo(mid + s * w * .62, 0); c.lineTo(mid + s * w * .16, L * .42); c.stroke(); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); });
      c.fillStyle = '#12111a'; c.fillRect(mid - 96, L * .355, 192, 34); c.fillStyle = '#ffd98c'; c.font = '600 16px ' + SANS; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('1시간 1,200원 (후불)', mid, L * .355 + 23);
      const R = seeded(12), cols = [['#4e8fc7', '#1f3d68'], ['#5aa889', '#1f4a44'], ['#c9705a', '#5a2733'], ['#8f79c4', '#36295e']];
      /* 뒷줄, 앞줄 */
      [[.5, 50, 34, '#191722'], [.68, 84, 54, '#14121c'], [.93, 132, 84, '#100e17']].forEach(([k, mw, mh, body], row) => {
        const y = L * k, step = mw * 1.22, n = Math.ceil(w / step) + 1, x0 = mid - n * step / 2 + (row % 2 ? step / 2 : 0);
        c.fillStyle = body; c.fillRect(0, y + mh * .22, w, L - y);
        for (let i = -1; i < n; i++) {
          const x = x0 + i * step, [a, b] = cols[Math.floor(R() * cols.length)];
          glow(c, x + mw / 2, y - mh / 2, mw * .9, a + '2e');
          c.fillStyle = '#0d0c13'; c.fillRect(x, y - mh, mw, mh);
          fade(c, x + 3, y - mh + 3, mw - 6, mh - 7, [a, b]);
          c.fillStyle = '#ffffff40'; c.fillRect(x + 6, y - mh + 7, mw * .28, 2.5); c.fillRect(x + mw * .62, y - 11, mw * .28, 2.5);
          c.fillStyle = b; c.beginPath(); c.arc(x + mw * .5, y - mh * .42, mh * .13, 0, 7); c.fill();
          /* 헤드셋 쓴 뒤통수와 의자 */
          if (R() < .72) {
            const r = mh * .25, hy = y - mh * .12; c.fillStyle = body; c.beginPath(); c.arc(x + mw / 2, hy, r, 0, 7); c.fill();
            c.beginPath(); c.roundRect(x + mw * .2, hy + r * .8, mw * .6, mh, mh * .16); c.fill();
            c.strokeStyle = row === 1 ? '#ff7f6a' : '#5fc4c0'; c.lineWidth = 2; c.beginPath(); c.arc(x + mw / 2, hy, r + 1, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
          }
        }
      });
      surface(c, w, h, L, '#14121d', '#47415f', '#ff9d86');
    }
  };

  const SETS = {
    roof, store,
    bar: { layers: [{ depth: .3, paint: flat.bar }], tint: ['#ff8a3a', .12], light: '#ffc68a' },
    pc: { layers: [{ depth: .3, paint: flat.pc }], tint: ['#8a8cff', .12], light: '#b9c4ff' }
  };

  return {
    layers: id => SETS[id].layers,
    tint: id => SETS[id].tint,
    /* 한 장으로 그리기(고르기 창의 미리보기, 인증 카드). 움직이는 것들도 한 순간을 찍어 넣는다 */
    paint(id, c, w, h, L) {
      SETS[id].layers.forEach(l => { c.save(); l.paint(c, w, h, L, w); if (l.live) l.live(c, w, h, L, 5.3, w); c.restore(); });
    }
  };
})();
