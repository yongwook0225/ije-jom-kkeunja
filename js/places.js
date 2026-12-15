/* 장소 배경. paint: 한 번만 그리는 정지 화면, live: 매 프레임 덧그리는 움직임. ledge = 물건을 올려두는 난간/테이블 높이 */
const Places = (() => {
  /* 같은 씨앗이면 같은 그림이 나오는 난수 */
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const SERIF = '"Gowun Batang", serif', SANS = '"IBM Plex Sans KR", sans-serif';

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

  const paint = {
    /* 해 질 녘 옥상, 남산 */
    roof(c, w, h, L) {
      fade(c, 0, 0, w, L, [[0, '#1d2f52'], [.38, '#46517f'], [.66, '#a36f86'], [.86, '#e2917c'], [1, '#f6b98a']]);
      const R = seeded(77);
      for (let i = 0; i < 7; i++) {
        const y = L * (.42 + i * .065), cw = Math.min(w, 900) * (.3 + R() * .5), x = w * R();
        c.fillStyle = i < 3 ? '#c98a9838' : '#ffd0a850';
        c.beginPath(); c.ellipse(x, y, cw / 2, 3 + R() * 6, 0, 0, 7); c.fill();
      }
      const mx = w * .76, mh = L * .15, ty = L - mh * 1.42;
      c.fillStyle = '#8a6384';
      c.beginPath(); c.moveTo(mx - 330, L);
      c.bezierCurveTo(mx - 160, L - mh * .7, mx - 70, L - mh * 1.5, mx, L - mh * 1.45);
      c.bezierCurveTo(mx + 90, L - mh * 1.4, mx + 180, L - mh * .5, mx + 360, L); c.fill();
      [[-3, 46, 6, 50], [-9, 58, 18, 13], [-6, 64, 12, 7], [-1.5, 104, 3, 42]].forEach(([x, y, a, b]) => c.fillRect(mx + x, ty - y, a, b));
      c.fillStyle = '#ff7a55'; c.beginPath(); c.arc(mx, ty - 105, 2.4, 0, 7); c.fill();
      [['#5f4f78', '#f7b98b', .16, 46, .16], ['#33375c', '#ffd79a', .11, 64, .24]].forEach(([wall, lit, hh, bw, on]) => {
        for (let x = -20; x < w;) {
          const ww = bw * (.8 + R() * .7), bh = L * hh * (.55 + R() * .75), y = L - bh;
          c.fillStyle = wall; c.fillRect(x, y, ww, bh); c.fillRect(x + ww * .3, y - 7, ww * .25, 8);
          for (let yy = y + 8; yy < L - 8; yy += 11) for (let xx = x + 6; xx < x + ww - 8; xx += 10) {
            c.fillStyle = R() < on ? lit : '#ffffff0d'; c.fillRect(xx, yy, 5, 6);
          }
          x += ww + (R() < .35 ? 14 : 2);
        }
      });
      surface(c, w, h, L, '#171d30', '#3a3f5e', '#e9a58a');
    },

    /* 비 오는 밤 편의점 앞 파라솔 테이블 */
    store(c, w, h, L) {
      fade(c, 0, 0, w, L, ['#0f1b26', '#1b2e39', '#22363f']);
      const R = seeded(31), sw = Math.min(w, 760), sx = (w - sw) / 2;
      for (let y = 8; y < L; y += 13) for (let x = (y % 2) * 14 - 20; x < w; x += 30) { c.fillStyle = R() < .5 ? '#ffffff05' : '#00000012'; c.fillRect(x, y, 28, 11); }
      /* 2층 창문 */
      for (let i = 0; i < 3; i++) {
        const x = sx + sw * (.1 + i * .3), y = L * .2, ww = sw * .19, hh = L * .12;
        c.fillStyle = '#0c161d'; c.fillRect(x - 3, y - 3, ww + 6, hh + 6);
        c.fillStyle = i === 2 ? '#d9a35a' : '#2b4450'; c.fillRect(x, y, ww, hh);
        c.fillStyle = '#0c161d'; c.fillRect(x + ww / 2 - 1.5, y, 3, hh);
      }
      /* 유리창 안 진열대 */
      const wy = L * .5, wh = L * .46;
      fade(c, sx, wy, sw, wh, ['#86aca0', '#5c8681', '#476b6c']);
      const goods = ['#c9654f', '#d8a24a', '#e6dcc3', '#4f7fa3', '#7d5a86', '#a8b65e'];
      for (let r = 0; r < 4; r++) {
        const y = wy + wh * (.2 + r * .2);
        for (let x = sx + 12; x < sx + sw - 18;) {
          const bw = 7 + R() * 9, bh = wh * (.07 + R() * .06);
          c.fillStyle = goods[Math.floor(R() * goods.length)]; c.globalAlpha = .62; c.fillRect(x, y - bh, bw, bh); c.globalAlpha = 1; x += bw + 2;
        }
        c.fillStyle = '#2c4a4d'; c.fillRect(sx, y, sw, 3);
      }
      c.fillStyle = '#16262d'; [0, .34, .67, 1].forEach(k => c.fillRect(sx + sw * k - 4, wy, 8, wh)); c.fillRect(sx, wy + wh - 8, sw, 8);
      c.fillStyle = '#ffffff14'; [.05, .4, .74].forEach(k => { const x = sx + sw * k; c.beginPath(); c.moveTo(x + 30, wy); c.lineTo(x + 58, wy); c.lineTo(x + 18, wy + wh); c.lineTo(x - 10, wy + wh); c.fill(); });
      [['2+1', .05, '#e4573d'], ['얼음컵', .73, '#2f6f9c']].forEach(([t, k, col]) => {
        const x = sx + sw * k, y = wy + wh * .62, pw = Math.min(84, sw * .21);
        c.fillStyle = '#f4ead2'; c.fillRect(x, y, pw, pw * .62); c.fillStyle = col; c.font = '600 ' + pw * .3 + 'px ' + SANS; c.textAlign = 'center'; c.fillText(t, x + pw / 2, y + pw * .42);
      });
      /* 간판 */
      const gy = L * .41, gh = L * .075;
      glow(c, w / 2, gy + gh / 2, sw * .6, '#ff7d5a33');
      c.fillStyle = '#d9472e'; c.fillRect(sx - 4, gy, sw + 8, gh); c.fillStyle = '#ff9a6a'; c.fillRect(sx - 4, gy, sw + 8, 3);
      c.fillStyle = '#fff6e4'; c.font = '600 ' + gh * .56 + 'px ' + SANS; c.textAlign = 'center'; c.fillText('24시 편의점', w / 2, gy + gh * .7);
      for (let x = sx - 4, i = 0; x < sx + sw + 4; x += 22, i++) { c.fillStyle = i % 2 ? '#f1e6cf' : '#b5351f'; c.beginPath(); c.moveTo(x, gy + gh); c.lineTo(x + 22, gy + gh); c.lineTo(x + 22, gy + gh + 9); c.arc(x + 11, gy + gh + 9, 11, 0, Math.PI); c.fill(); }
      fade(c, 0, L * .96, w, L * .04, ['#172229', '#22343c']);
      surface(c, w, h, L, '#121f29', '#3b6272', '#a9d2d8');
      for (let i = 0; i < 40; i++) { c.fillStyle = '#d7f0f326'; c.beginPath(); c.ellipse(R() * w, L + 3 + R() * 5, 1 + R() * 4, 1, 0, 0, 7); c.fill(); }
    },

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
        c.fillStyle = '#8c1f14'; c.font = '700 17px ' + SERIF; c.textAlign = 'center'; [...t].forEach((ch, k) => c.fillText(ch, 0, 21 + k * 19)); c.restore();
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
      c.fillStyle = '#12111a'; c.fillRect(mid - 96, L * .355, 192, 34); c.fillStyle = '#ffd98c'; c.font = '600 16px ' + SANS; c.textAlign = 'center'; c.fillText('1시간 1,200원 (후불)', mid, L * .355 + 23);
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

  const drops = Array.from({ length: 110 }, () => [Math.random(), Math.random(), .7 + Math.random() * .6]);
  const live = {
    store(c, w, L, t) {
      c.strokeStyle = '#cfe6ec4d'; c.lineWidth = 1.2; c.beginPath();
      for (const [a, b, v] of drops) {
        const y = ((b + t * v * 1.5) % 1) * (L + 30) - 20, x = ((a * 1.1 + 1 - (y / L) * .06) % 1.1) * w;
        c.moveTo(x, y); c.lineTo(x - 3, y + 17 * v);
      }
      c.stroke();
      c.strokeStyle = '#d7f0f38c'; c.lineWidth = 1;
      for (let i = 0; i < 16; i++) { const k = (t * 1.8 + drops[i][1]) % 1, x = ((drops[i][0] + Math.floor(t * 1.8 + drops[i][1]) * .37) % 1) * w; c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(x, L + 4, 2 + k * 9, .6 + k * 2, 0, 0, 7); c.stroke(); }
      c.globalAlpha = 1;
    },
    roof(c, w, L, t) { if (t % 2 < 1) glow(c, w * .76, L - L * .15 * 1.42 - 105, 13, '#ff7a55cc'); }
  };

  return {
    paint(id, c, w, h, ledge) { c.save(); paint[id](c, w, h, ledge); c.restore(); },
    live(id, c, w, ledge, t) { if (live[id]) { c.save(); live[id](c, w, ledge, t); c.restore(); } }
  };
})();
