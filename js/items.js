/* 담배, 병, 잔, 뽑기 기계, 쓰레기통 그리기. 빛은 항상 왼쪽에서 온다. */
const Items = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const SERIF = '"Gowun Batang", serif', SANS = '"IBM Plex Sans KR", sans-serif';
  /* 원통의 가로 그라데이션 */
  const tube = (c, W, stops) => {
    const g = c.createLinearGradient(-W / 2, 0, W / 2, 0);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  };
  const oval = (c, x, y, a, b, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
  const speck = Array.from({ length: 90 }, () => [Math.random(), Math.random(), Math.random()]);
  const jag = Array.from({ length: 13 }, () => Math.random() - .5);

  /* ==================== 담배 ==================== */
  const CIG = {
    basic:   { paper: ['#e9c9b4', '#fffaf0', '#fbf4e6', '#d9cfcb', '#9a92a6'], filter: ['#b5713f', '#e9b374', '#d99c5a', '#a86c3a', '#6d4436'], fleck: ['#8a522a55', '#ffe0aa55'],
               ring: ['#b98a3d', '#ffe9a8', '#e0b65c', '#8f6527'], text: '끊자', ink: '#34406a', leaf: ['#a06c38', '#6d4420'] },
    menthol: { paper: ['#d8e6dd', '#ffffff', '#f4fbf7', '#cfdcdb', '#8fa0aa'], filter: ['#c9d8d2', '#ffffff', '#eef6f2', '#c3d2d0', '#83959d'], fleck: ['#5fc7a222', '#ffffff55'],
               ring: ['#1f8f72', '#63e0b8', '#2fae8b', '#14614f'], text: '박하', ink: '#1a8268', leaf: ['#a06c38', '#6d4420'], band: '#39c29b' },
    herbal:  { paper: ['#a39a63', '#d9d19b', '#c8be84', '#9c9160', '#655c44'], filter: ['#5d7a45', '#a5c07a', '#86a45c', '#5c7742', '#36482f'], fleck: ['#33482766', '#dcebae44'],
               ring: ['#efe3b0', '#fffbe0', '#e6d9a0', '#9d925f'], text: '금연초', ink: '#3f4d22', leaf: ['#7d8a42', '#4a5626'] },
    rolled:  { paper: ['#c7b194', '#f1e4c8', '#e6d6b6', '#bfac8d', '#84745f'], filter: ['#9b8465', '#d8c19b', '#c4ab83', '#947b5a', '#5f4d39'], fleck: ['#6d553866', '#fff1d044'],
               ring: null, text: '', ink: '', leaf: ['#8a5a2c', '#53341a'], taper: 1.32, filterFrac: .16, seam: true },
    bamboo:  { paper: ['#4f8a3a', '#a8d66c', '#7fb94e', '#4d8738', '#2a5230'], filter: ['#7d9440', '#d8dd8e', '#b7c566', '#7d9142', '#48592f'], fleck: ['#5d722f44', '#f4f7c244'],
               ring: ['#5f7431', '#e3e8a0', '#93a44c', '#4b5c2b'], text: '', ink: '', leaf: ['#5d8a35', '#33571f'], taper: .62, veins: true }
  };

  /* 원점 = 무는 쪽 끝, 위쪽(-y)이 불 붙는 쪽. o: {len, full, ash, heat, lit, level} */
  function smoke(c, id, o) {
    if (id === 'vape') return vape(c, o);
    const k = CIG[id], W = o.full * .112, H = W / 2, top = -o.len, fl = o.full * (k.filterFrac || .31);
    /* y 위치의 반지름: 말아피는 담배는 위로 굵고 대나무 잎은 가늘다 */
    const hw = y => H * (1 + ((k.taper || 1) - 1) * clamp((-y - fl) / (o.full - fl), 0, 1));
    const T = hw(top), e = T * .26;

    c.fillStyle = tube(c, W * Math.max(1, k.taper || 1), k.paper);
    c.beginPath(); c.moveTo(-H, -fl); c.lineTo(-T, top);
    if (o.lit) jag.forEach((j, i) => c.lineTo(-T + T * 2 * i / 12, top + j * W * .16));
    else c.ellipse(0, top, T, e, 0, Math.PI, 0);
    c.lineTo(T, top); c.lineTo(H, -fl); c.fill();
    c.save(); c.clip();
    if (k.veins) {   // 잎맥
      c.strokeStyle = '#2f5f2c66'; c.lineWidth = 1.4;
      [-.6, -.3, 0, .3, .6].forEach(x => { c.beginPath(); c.moveTo(x * W * .55, -fl); c.lineTo(x * W * .34, -o.full); c.stroke(); });
      c.strokeStyle = '#e2f5a655'; c.lineWidth = 2; for (let y = -fl - 20; y > top; y -= 44) { c.beginPath(); c.moveTo(-W, y); c.quadraticCurveTo(0, y - 16, W, y - 50); c.stroke(); }
    } else {
      c.fillStyle = '#8d7f7812'; for (let y = -fl; y > top; y -= 7) c.fillRect(-W, y, W * 2, 1.2);
    }
    if (k.seam) {   // 손으로 만 자국
      c.strokeStyle = '#7d654366'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-W * .1, -fl); c.quadraticCurveTo(W * .34, -o.full * .55, W * .02, -o.full); c.stroke();
      speck.slice(0, 22).forEach(([a, b, s]) => { c.strokeStyle = s > .5 ? '#ffffff55' : '#80694a40'; c.beginPath(); c.moveTo((a - .5) * W, -fl - b * o.full * .8); c.lineTo((a - .4) * W, -fl - b * o.full * .8 - 8 - s * 14); c.stroke(); });
    }
    if (k.band) { c.fillStyle = k.band; c.fillRect(-W, -fl - W * .62, W * 2, W * .16); }
    if (k.text) {   // 종이에 찍힌 글자는 타면서 같이 사라진다
      c.save(); c.translate(0, -fl - W * .95); c.rotate(-Math.PI / 2);
      c.fillStyle = k.ink; c.font = '700 ' + W * .42 + 'px ' + SERIF; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(k.text, 0, 0); c.restore();
    }
    if (o.lit) {
      const ch = c.createLinearGradient(0, top - 2, 0, top + W * .75);
      ch.addColorStop(0, '#1c1210'); ch.addColorStop(.22, '#4a2a1ad9'); ch.addColorStop(.55, '#a8713e66'); ch.addColorStop(1, '#a8713e00');
      c.fillStyle = ch; c.fillRect(-W, top - W * .2, W * 2, W);
    }
    c.restore();

    if (o.lit) ember(c, o, W, T, top);
    else {
      oval(c, 0, top, T, e, k.paper[2]); oval(c, 0, top, T * .86, e * .8, k.leaf[0]);
      c.fillStyle = k.leaf[1];
      speck.slice(0, 26).forEach(([a, r, s]) => c.fillRect(Math.cos(a * 6.28) * T * .75 * r, top + Math.sin(a * 6.28) * e * .65 * r, 2 + s * 2, 1.4));
      if (k.seam) { c.strokeStyle = k.leaf[0]; c.lineWidth = 1.6; speck.slice(0, 7).forEach(([a, b]) => { c.beginPath(); c.moveTo((a - .5) * T, top); c.lineTo((a - .5) * T * 1.6, top - 5 - b * 9); c.stroke(); }); }
    }

    c.fillStyle = tube(c, W, k.filter);
    c.beginPath(); c.moveTo(-H, -fl); c.lineTo(-H, 0); c.ellipse(0, 0, H, W * .13, 0, Math.PI, 0, true); c.lineTo(H, -fl); c.fill();
    c.save(); c.clip();
    speck.forEach(([a, b, s]) => { c.fillStyle = k.fleck[s > .5 ? 0 : 1]; c.beginPath(); c.ellipse(-H + a * W, -b * fl, 1 + s * 2.4, .8 + s, a * 3, 0, 7); c.fill(); });
    c.restore();
    if (k.ring) { c.fillStyle = tube(c, W, k.ring); c.fillRect(-H, -fl - 1, W, W * .07); c.fillRect(-H, -fl + W * .14, W, W * .035); }
    if (k.veins) {   // 줄기 마디와 곁잎
      c.fillStyle = tube(c, W, k.ring); c.beginPath(); c.roundRect(-H - 2, -fl * .55, W + 4, W * .16, 3); c.fill();
      c.fillStyle = '#6fae46'; c.beginPath(); c.moveTo(H, -fl * .5); c.quadraticCurveTo(H + W * .9, -fl * .95, H + W * 1.7, -fl * .62); c.quadraticCurveTo(H + W * .9, -fl * .5, H, -fl * .5); c.fill();
      c.strokeStyle = '#3c6f2e'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(H, -fl * .5); c.quadraticCurveTo(H + W * .8, -fl * .72, H + W * 1.7, -fl * .62); c.stroke();
    }
  }

  function ember(c, o, W, H, top) {
    const ashH = o.ash + W * .3, tip = top - ashH, heat = o.heat, band = W * (.35 + heat * .5);
    c.beginPath(); c.moveTo(-H * .96, top + 2); c.lineTo(-H * .9, tip + W * .2);
    c.quadraticCurveTo(-H * .6, tip - W * .06, 0, tip); c.quadraticCurveTo(H * .7, tip + W * .02, H * .88, tip + W * .24);
    c.lineTo(H * .96, top + 2); c.closePath();
    c.save(); c.clip();
    c.fillStyle = tube(c, H * 2, ['#b7a8a6', '#d9d5d4', '#a9a6ad', '#74717f', '#4c4a5a']); c.fillRect(-H, tip - 5, H * 2, ashH + 10);
    speck.forEach(([a, b, s], i) => { c.fillStyle = i % 2 ? '#3b384880' : '#f3efec80'; c.fillRect(-H + a * H * 2, top - b * (ashH + 4), 1.5 + s * W * .12, 1 + s * 2.5); });
    const g = c.createLinearGradient(0, top + 3, 0, top - band);
    g.addColorStop(0, `rgba(255,${Math.round(90 + heat * 120)},${Math.round(40 + heat * 70)},${.45 + heat * .55})`);
    g.addColorStop(.45, `rgba(255,84,24,${.3 + heat * .6})`); g.addColorStop(1, 'rgba(200,40,10,0)');
    c.fillStyle = g; c.fillRect(-H, top - band, H * 2, band + 4);
    const now = performance.now() * .006;
    speck.slice(0, 40).forEach(([a, b, s]) => {
      c.fillStyle = `rgba(255,225,150,${heat * (.5 + .5 * Math.sin(now * (1 + s) + a * 40)) * .9})`;
      c.fillRect(-H + a * H * 2, top - b * band * .7, 1 + s * 3, 1 + s * 2);
    });
    c.restore();
    if (heat > .02) halo(c, 0, top - W * .15, W * (1.6 + heat * 2.6), '255,120,50', .1 + heat * .3);
  }
  function halo(c, x, y, r, rgb, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over';
  }

  /* 전자담배: 아래가 물부리, 가운데가 액상 통 */
  function vape(c, o) {
    const F = o.full * .9, W = F * .17, H = W / 2, y = k => -F * k;
    c.fillStyle = tube(c, W, ['#5c5a6e', '#2b2a38', '#1d1c28', '#121119']);
    c.beginPath(); c.moveTo(-H * .5, 0); c.ellipse(0, 0, H * .5, W * .07, 0, Math.PI, 0, true); c.lineTo(H * .5, y(.05)); c.quadraticCurveTo(H * .55, y(.1), H * .92, y(.13)); c.lineTo(-H * .92, y(.13)); c.quadraticCurveTo(-H * .55, y(.1), -H * .5, y(.05)); c.fill();
    /* 유리 통과 액상 */
    c.fillStyle = '#e9f3ff2e'; c.fillRect(-H * .88, y(.38), W * .88, F * .25);
    c.fillStyle = '#39384a'; c.fillRect(-W * .07, y(.38), W * .14, F * .25);
    const lv = F * .24 * o.level;
    c.fillStyle = tube(c, W * .88, ['#ffb45ad0', '#ffd99ad0', '#f08f3ed0', '#b85a24d0']); c.fillRect(-H * .88, y(.13) - lv, W * .88, lv);
    if (lv > 2) oval(c, 0, y(.13) - lv, H * .88, W * .05, '#ffe3b0d0');
    if (o.heat > .3) for (let i = 0; i < 9; i++) { const k = (performance.now() * .0012 * (1 + speck[i][2]) + speck[i][1]) % 1; if (k < o.level) oval(c, (speck[i][0] - .5) * W * .7, y(.13) - k * F * .24, 1.8, 1.8, '#fff3d8b0'); }
    c.fillStyle = '#ffffff55'; c.fillRect(-H * .7, y(.37), W * .07, F * .23);
    /* 몸통 */
    c.fillStyle = tube(c, W, ['#8c8a9c', '#e6e5ee', '#a3a1b2', '#4c4a5c']); c.fillRect(-H, y(.15), W, F * .025); c.fillRect(-H, y(.4), W, F * .025);
    c.fillStyle = tube(c, W, ['#f08b6c', '#ff9f7e', '#e2573b', '#a8321f', '#6d1d1a']);
    c.beginPath(); c.moveTo(-H, y(.4)); c.lineTo(-H, y(.97)); c.quadraticCurveTo(-H, y(1), -H * .7, y(1)); c.lineTo(H * .7, y(1)); c.quadraticCurveTo(H, y(1), H, y(.97)); c.lineTo(H, y(.4)); c.fill();
    c.fillStyle = '#ffffff40'; c.fillRect(-H * .66, y(.96), W * .06, F * .53);
    c.save(); c.translate(0, y(.66)); c.rotate(-Math.PI / 2); c.fillStyle = '#fff1e2'; c.font = '700 ' + W * .42 + 'px ' + SERIF; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('끊자', 0, 0); c.restore();
    oval(c, 0, y(.5), W * .2, W * .2, '#7d241a'); oval(c, 0, y(.505), W * .16, W * .16, '#f4f1ee');
    oval(c, 0, y(.585), W * .055, W * .055, o.heat > .05 ? '#9ff4ff' : '#5b1d18');
    if (o.heat > .05) halo(c, 0, y(.585), W * (.4 + o.heat * 1.1), '120,230,255', o.heat * .6);
  }

  function ashPiece(c, p) {
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = clamp(p.life, 0, 1);
    oval(c, 0, 0, p.w, p.h, '#a5a1a8'); oval(c, p.w * .25, p.h * .1, p.w * .6, p.h * .7, '#6a6776'); c.restore();
  }

  /* ==================== 병과 잔 ==================== */
  /* 윤곽 [y, 반너비] 목록으로 만드는 통. 기울어도 수평을 지키는 액체를 채울 수 있다. 좌표는 높이 1 기준 */
  function vessel(pts, square) {
    const y0 = pts[0][0], y1 = pts[pts.length - 1][0];
    const hw = y => {
      let i = 1; while (i < pts.length - 1 && pts[i][0] < y) i++;
      const [a, p] = pts[i - 1], [b, q] = pts[i], t = clamp((y - a) / (b - a || 1), 0, 1);
      return p + (q - p) * (square ? t : t * t * (3 - 2 * t));
    };
    const edge = Array.from({ length: 61 }, (_, i) => { const y = y0 + (y1 - y0) * i / 60; return [y, hw(y)]; });
    const dots = [];
    for (let y = y0 + .005; y < y1; y += .022) for (let x = -hw(y); x < hw(y); x += .022) dots.push(x, y);
    const buf = new Float32Array(dots.length / 2);
    /* 각도 ang 로 기울였을 때 frac 만큼 채운 수면의 높이(회전 뒤 기준) */
    const level = (frac, ang) => {
      const s = Math.sin(ang), k = Math.cos(ang);
      for (let i = 0; i < buf.length; i++) buf[i] = dots[i * 2] * s + dots[i * 2 + 1] * k;
      buf.sort();
      return buf[clamp(Math.floor((1 - frac) * buf.length), 0, buf.length - 1)];
    };
    return {
      y0, y1, hw, level,
      path(c, s, inset = 0) {
        c.beginPath();
        edge.forEach(([y, w], i) => c[i ? 'lineTo' : 'moveTo'](-(w - inset) * s, y * s));
        c.quadraticCurveTo(0, (y1 + .012) * s, (edge[60][1] - inset) * s, y1 * s);
        for (let i = 60; i >= 0; i--) c.lineTo((edge[i][1] - inset) * s, edge[i][0] * s);
        c.closePath();
      },
      fill(c, s, frac, ang, color, foam) {
        if (frac <= .004) return;
        c.save(); this.path(c, s, .012); c.clip(); c.rotate(-ang);
        const y = level(frac, ang) * s;
        c.fillStyle = color; c.fillRect(-3 * s, y, 6 * s, 6 * s);
        c.fillStyle = '#ffffff5a'; c.fillRect(-3 * s, y, 6 * s, Math.max(1, s * .008));
        if (foam) { c.fillStyle = '#fff6df'; c.fillRect(-3 * s, y - foam * s, 6 * s, foam * s); }
        c.restore();
      }
    };
  }

  const BOTTLES = {
    soju: { w: .78, v: vessel([[0, .052], [.05, .052], [.06, .044], [.2, .05], [.44, .15], [.5, .152], [.97, .152], [1, .135]]),
      glass: ['#7fd39a', '#2f9a5c', '#1f7a47', '#10492f'], liquid: '#d8ffe266', cap: ['#8fe0b0', '#2c8c5a', '#14583a'], stream: '#eafff2',
      label: [.53, .86, '#f6faf4', '끊자', '#12663c', '알코올 0.0도', '#d9472e'] },
    beer: { w: .88, v: vessel([[0, .044], [.04, .046], [.05, .038], [.26, .046], [.46, .132], [.52, .135], [.97, .135], [1, .12]]),
      glass: ['#c98a4a', '#7d4a20', '#5a3216', '#2f190c'], liquid: '#ffb63a80', cap: ['#ffe9a8', '#d9a53a', '#8a5f1c'], stream: '#ffcf5a',
      label: [.55, .84, '#f3e3b8', '딱 한 잔만', '#8c1f14', '이라는 거짓말', '#5a3216'] },
    wine: { w: .95, v: vessel([[0, .046], [.05, .047], [.06, .04], [.28, .044], [.36, .12], [.4, .128], [.97, .128], [1, .115]]),
      glass: ['#6a8a5c', '#2d4a34', '#1b3225', '#0c1a15'], liquid: '#7c122ce0', cap: ['#d9566a', '#8c1a33', '#4c0d1f'], capLen: .2, stream: '#9c1838',
      label: [.52, .82, '#f5ecd8', '샤또 안마셔', '#3a1a22', '2026년산 다짐', '#8c1a33'] },
    whisky: { w: .74, v: vessel([[0, .075], [.06, .075], [.07, .06], [.17, .062], [.24, .19], [.27, .198], [.97, .198], [1, .188]], true),
      glass: ['#fff1d6', '#e0c7a0', '#b89468', '#6f5237'], liquid: '#c9701ed9', cap: ['#8c6a4a', '#3f2a1c', '#1d120c'], clear: true, stream: '#e8953a',
      label: [.46, .8, '#1f1a17', '끊은 지 12년', '#f0d59a', '희망사항', '#f0d59a'] },
    brandy: { w: .74, v: vessel([[0, .062], [.07, .062], [.08, .05], [.28, .054], [.5, .22], [.66, .268], [.84, .26], [.96, .17], [1, .165]]),
      glass: ['#ffe6c0', '#dba66c', '#a8703c', '#5b3519'], liquid: '#a84a12e0', cap: ['#ffe9a8', '#c9962f', '#7a5515'], clear: true, stream: '#c9661f',
      label: [.6, .82, '#f3dfae', 'X.O 말고 X', '#6a1f16', '아버지 몰래', '#6a1f16'] }
  };

  /* 원점 = 병 입구. rot 은 이미 ctx 에 적용된 기울기(액체 수평 계산용), open: 뚜껑 땄는지 */
  function bottle(c, id, s, frac, rot, open, slosh = 0) {
    const b = BOTTLES[id], v = b.v, W = v.hw(.7) * 2 * s;
    v.path(c, s); c.globalAlpha *= b.clear ? .34 : .8; c.fillStyle = tube(c, W, b.glass); c.fill(); c.globalAlpha /= b.clear ? .34 : .8;
    v.fill(c, s, frac * .93, rot + slosh, b.liquid);
    c.save(); v.path(c, s); c.clip();
    /* 유리 두께와 반사 */
    c.fillStyle = '#ffffff4d'; c.beginPath(); c.roundRect(-W * .4, s * .42, W * .075, s * .5, W * .04); c.fill();
    c.fillStyle = '#ffffff30'; c.fillRect(-v.hw(.15) * s * .6, s * .09, v.hw(.15) * s * .35, s * .16);
    c.fillStyle = '#0000002e'; c.fillRect(W * .34, 0, W * .3, s); c.fillRect(-W, s * .972, W * 2, s * .03);
    /* 라벨 */
    const [a, z, bg, t1, ink, t2, ink2] = b.label, lw = W * .96, y = a * s, h = (z - a) * s;
    c.fillStyle = bg; c.fillRect(-lw / 2, y, lw, h);
    c.fillStyle = ink2; c.fillRect(-lw / 2, y + h * .05, lw, h * .03); c.fillRect(-lw / 2, y + h * .92, lw, h * .03);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink;
    const fs = Math.min(h * .4, lw * .92 / [...t1].reduce((n, ch) => n + (ch === ' ' ? .35 : /[ -~]/.test(ch) ? .7 : 1), 0));
    c.font = '700 ' + fs + 'px ' + SERIF; c.fillText(t1, 0, y + h * .42);
    c.fillStyle = ink2; c.font = '600 ' + Math.min(h * .15, lw * .12) + 'px ' + SANS; c.fillText(t2, 0, y + h * .76);
    const g = c.createLinearGradient(-lw / 2, 0, lw / 2, 0); g.addColorStop(0, '#ffffff22'); g.addColorStop(.3, '#ffffff00'); g.addColorStop(.6, '#00000000'); g.addColorStop(1, '#00000060');
    c.fillStyle = g; c.fillRect(-lw / 2, y, lw, h);
    c.restore(); c.textBaseline = 'alphabetic';
    v.path(c, s); c.strokeStyle = '#ffffff38'; c.lineWidth = 1.2; c.stroke();
    const n = v.hw(.02) * s;
    if (b.capLen) { c.fillStyle = tube(c, n * 2, b.cap); c.fillRect(-n, s * .05, n * 2, s * b.capLen); }
    if (!open) { c.fillStyle = tube(c, n * 2.3, b.cap); c.beginPath(); c.roundRect(-n * 1.15, -s * .012, n * 2.3, s * .06, 2); c.fill(); }
  }

  /* 잔: y 0 이 잔 속 바닥, -1 이 입술. stem: 다리 길이, size: 병 길이 대비 잔 높이 */
  const GLASSES = {
    soju:   { size: .26, stem: 0, v: vessel([[-1, .4], [0, .28]], true), base: .12 },
    beer:   { size: .42, stem: 0, v: vessel([[-1, .31], [-.5, .28], [0, .22]]), base: .06, foam: .13 },
    wine:   { size: .3, stem: .75, v: vessel([[-1, .31], [-.45, .43], [-.12, .26], [0, .06]]), top: .62 },
    whisky: { size: .28, stem: 0, v: vessel([[-1, .48], [0, .43]], true), base: .1, ice: true, top: .6 },
    brandy: { size: .29, stem: .32, v: vessel([[-1, .27], [-.4, .47], [-.1, .28], [0, .06]]), top: .55 }
  };
  const glassHeight = (id, s) => s * GLASSES[id].size * (1 + GLASSES[id].stem);

  /* 원점 = 잔 바닥 중앙(테이블에 닿는 곳). fill 0~1 */
  function glass(c, id, bottleSize, fill, rot = 0) {
    const g = GLASSES[id], s = bottleSize * g.size, b = BOTTLES[id], v = g.v;
    if (g.stem) {
      const st = g.stem * s, r = s * .34;
      oval(c, 0, -2, r, r * .13, '#ffffff3d'); c.strokeStyle = '#ffffff8c'; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = tube(c, s * .07, ['#ffffffb0', '#ffffff40', '#00000030']); c.fillRect(-s * .03, -st - s * .02, s * .06, st);
      c.translate(0, -st);
    } else if (g.base) {
      const w = v.hw(0) * s; c.fillStyle = tube(c, w * 2, ['#ffffff9c', '#ffffff40', '#ffffff66', '#00000033']);
      c.beginPath(); c.moveTo(-w, -g.base * s); c.lineTo(-w * .97, 0); c.quadraticCurveTo(0, s * .03, w * .97, 0); c.lineTo(w, -g.base * s); c.fill();
      c.translate(0, -g.base * s);
    }
    v.path(c, s); c.fillStyle = '#ffffff1c'; c.fill();
    const f = fill * (g.top || .86);
    v.fill(c, s, f, rot, id === 'soju' ? '#eefff6a6' : b.liquid, g.foam && fill > .05 ? g.foam * Math.min(1, fill * 2) : 0);
    if (g.ice) { c.save(); v.path(c, s, .012); c.clip(); [[-.17, -.2, .3], [.17, -.24, -.25], [-.02, -.5, .15]].forEach(([x, y, r]) => { c.save(); c.translate(x * s, y * s); c.rotate(r); c.fillStyle = '#ffffff66'; c.beginPath(); c.roundRect(-s * .15, -s * .15, s * .3, s * .3, s * .04); c.fill(); c.strokeStyle = '#ffffffa0'; c.lineWidth = 1; c.stroke(); c.restore(); }); c.restore(); }
    const W = v.hw(-.5) * s; c.fillStyle = '#ffffff75'; c.beginPath(); c.roundRect(-W * .78, -s * .84, Math.max(2, W * .12), s * .62, 2); c.fill();
    v.path(c, s); c.strokeStyle = '#ffffffa6'; c.lineWidth = 1.4; c.stroke();
    const t = v.hw(-1) * s; c.beginPath(); c.ellipse(0, -s, t, t * .13, 0, 0, 7); c.strokeStyle = '#ffffffc0'; c.stroke();
  }
  /* 수면 높이(원점에서 위로 몇 px) */
  function glassSurface(id, bottleSize, fill) {
    const g = GLASSES[id], s = bottleSize * g.size;
    return (g.stem + (g.base || 0)) * s - (fill > .01 ? g.v.level(fill * (g.top || .86), 0) * s : 0);
  }

  /* ==================== 뽑기 기계 ==================== */
  const BALLS = ['#e8573f', '#f2b63c', '#4d9ac4', '#6fb07a', '#d985a6', '#8a7bc8'];
  const pile = [];
  for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) pile.push([(i - 2.5 + (r % 2 ? .5 : 0)) * .31 + (speck[r * 6 + i][0] - .5) * .05, .8 - r * .265, speck[r * 6 + i][2] * 6.28, BALLS[(r * 5 + i * 3) % 6]]);
  function ball(c, x, y, r, rot, color, open = 0) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = '#f4f0ea'; c.beginPath(); c.arc(0, 0, r, 0, Math.PI); c.fill();
    c.translate(-open * r * .5, -open * r * .9); c.rotate(-open * .8);
    c.fillStyle = color; c.beginPath(); c.arc(0, 0, r, Math.PI, 0); c.fill();
    oval(c, -r * .35, -r * .5, r * .22, r * .13, '#ffffffa0');
    if (!open) { c.fillStyle = '#00000030'; c.fillRect(-r, -1, r * 2, 2); }
    c.restore();
  }
  /* 원점 = 바닥 중앙. left: 남은 비율, turn: 손잡이 각도, shake: 흔들림 0~1 */
  function machine(c, s, left, turn, shake) {
    const w = s * .62, R = w * .5, dy = -s * .7;
    /* 유리 돔과 캡슐 */
    c.fillStyle = '#1b233a66'; c.beginPath(); c.arc(0, dy, R, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(0, dy, R - 2, 0, 7); c.clip();
    const n = Math.ceil(6 + (pile.length - 6) * left), t = performance.now() * .03;
    pile.slice(0, n).forEach(([x, y, r, col], i) => ball(c, x * R + Math.sin(t + i * 2) * shake * 3, dy + y * R * .95 + Math.cos(t * 1.3 + i) * shake * 4, R * .16, r + Math.sin(t * .4 + i) * shake * .5, col));
    c.restore();
    c.strokeStyle = '#ffffff90'; c.lineWidth = 2; c.beginPath(); c.arc(0, dy, R, 0, 7); c.stroke();
    c.strokeStyle = '#ffffff80'; c.lineWidth = R * .07; c.lineCap = 'round'; c.beginPath(); c.arc(0, dy, R * .82, Math.PI * 1.08, Math.PI * 1.36); c.stroke(); c.lineCap = 'butt';
    const red = ['#ff9a7a', '#f26a4b', '#d9432c', '#a32a1c', '#651712'];
    c.fillStyle = tube(c, w * .6, red); c.beginPath(); c.moveTo(-w * .24, dy - R * .88); c.quadraticCurveTo(0, dy - R * 1.32, w * .24, dy - R * .88); c.quadraticCurveTo(0, dy - R * .78, -w * .24, dy - R * .88); c.fill();
    /* 몸통 */
    c.fillStyle = tube(c, w, red); c.beginPath(); c.moveTo(-w * .4, -s * .42); c.lineTo(w * .4, -s * .42); c.lineTo(w * .47, -s * .02); c.quadraticCurveTo(w * .47, 0, w * .44, 0); c.lineTo(-w * .44, 0); c.quadraticCurveTo(-w * .47, 0, -w * .47, -s * .02); c.fill();
    c.fillStyle = tube(c, w, ['#fff0c8', '#f6d27c', '#c9962f', '#7a5515']); c.beginPath(); c.roundRect(-w * .45, -s * .445, w * .9, s * .04, 4); c.fill();
    c.fillStyle = '#fff3da'; c.beginPath(); c.roundRect(-w * .34, -s * .385, w * .68, s * .075, 4); c.fill();
    c.fillStyle = '#8c1f14'; c.font = '600 ' + s * .038 + 'px ' + SANS; c.textAlign = 'center'; c.fillText('꽝 없음, 돈 없음', 0, -s * .334);
    /* 손잡이 */
    oval(c, 0, -s * .215, w * .155, w * .155, '#7a1f15'); oval(c, 0, -s * .22, w * .14, w * .14, '#e9e4dd');
    c.save(); c.translate(0, -s * .22); c.rotate(turn); c.fillStyle = tube(c, w * .3, ['#ffffff', '#b9b4b4', '#77727c']); c.beginPath(); c.roundRect(-w * .13, -w * .033, w * .26, w * .066, 4); c.fill(); c.restore();
    /* 나오는 구멍 */
    c.fillStyle = '#4a100c'; c.beginPath(); c.roundRect(-w * .17, -s * .115, w * .34, s * .095, 8); c.fill();
    c.fillStyle = '#00000050'; c.beginPath(); c.roundRect(-w * .14, -s * .105, w * .28, s * .05, 6); c.fill();
  }
  /* 뽑기 결과 종이. 원점 = 종이 중앙 */
  function ticket(c, w, rank, text) {
    const h = w * .5, col = { SSR: '#d9432c', SR: '#b5791c', R: '#2f6f9c', N: '#6b6f80' }[rank];
    c.fillStyle = '#0b0f1e40'; c.fillRect(-w / 2 + 4, -h / 2 + 6, w, h);
    c.fillStyle = '#fffaf0'; c.fillRect(-w / 2, -h / 2, w, h);
    c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h * .34);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = '600 ' + h * .24 + 'px ' + SANS; c.fillText(rank, 0, -h * .32);
    c.fillStyle = '#1c2238'; c.font = '700 ' + Math.min(h * .27, w * .86 / text.length) + 'px ' + SERIF; c.fillText(text, 0, h * .17); c.textBaseline = 'alphabetic';
  }

  /* ==================== 쓰레기통 ==================== */
  /* 원점 = 통 바닥 중앙. 물건이 사이로 들어가도록 안쪽과 앞면을 나눠 그린다 */
  function binBack(c, s) {
    const w = s * .72, e = w * .11;
    oval(c, 6, 1, w * .6, e * .8, '#00000050'); oval(c, 0, -s, w / 2, e, '#232740');
  }
  function binFront(c, s, lid, label) {
    const w = s * .72, y = -s, e = w * .11;
    c.fillStyle = tube(c, w, ['#f0a98c', '#e8ecee', '#b9c2cc', '#8b95a8', '#4d5672']);
    c.beginPath(); c.moveTo(-w / 2, y); c.ellipse(0, y, w / 2, e, 0, Math.PI, 0, true); c.lineTo(w * .43, -e * .5);
    c.ellipse(0, -e * .5, w * .43, e * .8, 0, 0, Math.PI); c.closePath(); c.fill();
    c.strokeStyle = '#4d567255'; c.lineWidth = 2;
    [.2, .82].forEach(k => { c.beginPath(); c.ellipse(0, y + s * k, w * (.5 - .07 * k), e, 0, 0, Math.PI); c.stroke(); });
    c.fillStyle = '#24304f'; c.font = '600 ' + s * .13 + 'px ' + SANS; c.textAlign = 'center'; c.fillText(label, 0, y + s * .62);
    c.save(); c.translate(w / 2, y); c.rotate(lid * 1.75); c.translate(-w / 2, 0);
    c.fillStyle = tube(c, w, ['#f7bd9f', '#f5f7f8', '#c5ced6', '#7d879d']);
    c.beginPath(); c.ellipse(0, 0, w * .53, e, 0, 0, Math.PI); c.bezierCurveTo(-w * .5, -s * .15, w * .5, -s * .15, w * .53, 0); c.fill();
    oval(c, 0, -s * .125, w * .09, s * .03, '#4d5672'); c.restore();
  }

  return { clamp, oval, smoke, ashPiece, BOTTLES, GLASSES, bottle, glass, glassHeight, glassSurface, machine, ball, ticket, BALLS, binBack, binFront };
})();
