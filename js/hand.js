/* 1인칭으로 보는 내 오른손. 굵은 선 대신 손가락마다 끝이 가늘어지는 면으로 그린다.
   손 좌표(H): 손가락은 왼쪽(-x)으로 뻗고 손목은 오른쪽(+x). 손등이 보이고, 아래(+y)가 검지·엄지 쪽, 위(-y)가 새끼 쪽.
   단위 U = 담배 길이(실제 약 8.5cm). 손가락 굵기 .2U ≈ 1.7cm, 손등 길이 1U 쯤

   담배: back(c,U) -> 담배 -> front(c,U). 원점 = 담배 무는 쪽 끝, 담배는 위(-y)로. 검지와 중지 사이에 끼운다
   잔:   cupBack(c,U,w,y) -> 잔 -> cupFront(c,U,w,y). 원점 = 잔 중심선, w = 잔 반폭, y = 쥐는 높이.
         오른쪽에서 감싸 쥐고, 네 손가락은 잔 너머(유리 뒤), 엄지는 이쪽 면을 지난다 */
const Hand = (() => {
  const SKIN = '#e9b293', LIGHT = '#f6cfb4', SHADE = '#c88a6d', DEEP = '#a5664d', LINE = '#7a4232', NAIL = '#f4c8b6';

  const v = (x, y) => ({ x, y });
  /* 마디를 따라 꺾이는 손가락 뼈대. dirs: 마디마다 방향(라디안), lens: 마디 길이 */
  function bones(x, y, dirs, lens) {
    const p = [v(x, y)];
    dirs.forEach((a, i) => { const q = p[p.length - 1]; p.push(v(q.x + Math.cos(a) * lens[i], q.y + Math.sin(a) * lens[i])); });
    return p;
  }
  /* 뼈대를 따라 끝이 둥글고 가늘어지는 면 */
  function outline(c, p, w0, w1) {
    const n = p.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const w = (w0 + (w1 - w0) * i / (n - 1)) / 2, nx = -dy / d * w, ny = dx / d * w;
      L.push(v(p[i].x + nx, p[i].y + ny)); R.push(v(p[i].x - nx, p[i].y - ny));
    }
    const curve = q => { for (let i = 1; i < q.length - 1; i++) c.quadraticCurveTo(q[i].x, q[i].y, (q[i].x + q[i + 1].x) / 2, (q[i].y + q[i + 1].y) / 2); c.lineTo(q[q.length - 1].x, q[q.length - 1].y); };
    const t = p[n - 1], u = p[n - 2], ang = Math.atan2(t.y - u.y, t.x - u.x), r = w1 / 2;
    c.beginPath(); c.moveTo(L[0].x, L[0].y); curve(L);
    /* 손끝은 살짝 납작한 반원 */
    c.bezierCurveTo(L[n - 1].x + Math.cos(ang) * r * 1.25, L[n - 1].y + Math.sin(ang) * r * 1.25, R[n - 1].x + Math.cos(ang) * r * 1.25, R[n - 1].y + Math.sin(ang) * r * 1.25, R[n - 1].x, R[n - 1].y);
    curve(R.slice().reverse()); c.closePath();
  }
  /* 면 칠하기: 위(빛 받는 쪽) 밝고 아래 어둡게, 가는 테두리 */
  function paint(c, U, p, w0, w1, light = -1) {
    const a = p[0], b = p[p.length - 1], ang = Math.atan2(b.y - a.y, b.x - a.x), nx = -Math.sin(ang) * light, ny = Math.cos(ang) * light;
    const m = v((a.x + b.x) / 2, (a.y + b.y) / 2), hw = w0 / 2;
    const g = c.createLinearGradient(m.x + nx * hw, m.y + ny * hw, m.x - nx * hw, m.y - ny * hw);
    g.addColorStop(0, LIGHT); g.addColorStop(.38, SKIN); g.addColorStop(1, SHADE);
    outline(c, p, w0, w1); c.fillStyle = g; c.fill();
    c.strokeStyle = LINE + '99'; c.lineWidth = Math.max(1, U * .007); c.lineJoin = 'round'; c.stroke();
  }
  /* 마디 주름: 손가락을 가로지르는 짧은 호 두세 개 */
  function crease(c, U, p, i, w, k = 1) {
    const a = p[i - 1], b = p[i], q = p[i + 1] || b, ang = Math.atan2(q.y - a.y, q.x - a.x);
    c.save(); c.translate(b.x, b.y); c.rotate(ang); c.strokeStyle = DEEP + '80'; c.lineWidth = Math.max(.8, U * .0055); c.lineCap = 'round';
    for (let j = -1; j <= 1; j++) {
      const h = w * (.26 - Math.abs(j) * .07) * k;
      c.beginPath(); c.moveTo(j * w * .07, -h); c.quadraticCurveTo(j * w * .07 + w * .05, 0, j * w * .07, h); c.stroke();
    }
    c.restore();
  }
  /* 손톱: 끝 마디 위, 손끝 쪽으로 */
  function nail(c, U, p, w, k = 1) {
    const t = p[p.length - 1], u = p[p.length - 2], ang = Math.atan2(t.y - u.y, t.x - u.x), len = w * .62 * k, wid = w * .3;
    c.save(); c.translate(t.x - Math.cos(ang) * len * .38, t.y - Math.sin(ang) * len * .38); c.rotate(ang);
    c.fillStyle = NAIL; c.beginPath(); c.roundRect(-len / 2, -wid, len, wid * 2, [wid * .7, wid, wid, wid * .7]); c.fill();
    c.strokeStyle = SHADE; c.lineWidth = Math.max(.8, U * .005); c.stroke();
    c.fillStyle = '#fff3ea'; c.beginPath(); c.roundRect(len / 2 - len * .16, -wid * .92, len * .16, wid * 1.84, wid); c.fill();
    c.fillStyle = '#ffffff55'; c.beginPath(); c.ellipse(-len * .05, -wid * .35, len * .26, wid * .22, 0, 0, 7); c.fill();
    c.restore();
  }
  /* 손가락 하나 = 칠하기 + 주름 + 손톱 */
  function finger(c, U, f) {
    const p = bones(f.x * U, f.y * U, f.dirs, f.lens.map(l => l * U)), w0 = f.w * U, w1 = f.w * U * (f.taper || .8);
    paint(c, U, p, w0, w1, f.light || -1);
    (f.creases || []).forEach(i => crease(c, U, p, i, w0 * .9));
    if (f.nail !== false) nail(c, U, p, w1, f.nail || 1);
    if (f.glaze) { outline(c, p, w0, w1); c.globalAlpha = f.glaze[1]; c.fillStyle = f.glaze[0]; c.fill(); c.globalAlpha = 1; }
    return p;
  }
  /* 매끈한 닫힌 면 */
  function blob(c, U, pts) {
    const q = pts.map(([x, y]) => v(x * U, y * U)), n = q.length;
    c.beginPath(); c.moveTo((q[n - 1].x + q[0].x) / 2, (q[n - 1].y + q[0].y) / 2);
    for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; c.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); }
    c.closePath();
  }
  /* 소매. ang = 팔이 뻗어 나가는 방향, w = 소매 굵기 */
  function sleeve(c, U, x, y, ang, w) {
    c.save(); c.translate(x * U, y * U); c.rotate(ang);
    const sg = c.createLinearGradient(0, -w * U, 0, w * U); sg.addColorStop(0, '#3a4362'); sg.addColorStop(.5, '#262d45'); sg.addColorStop(1, '#161a2a');
    c.fillStyle = sg; c.beginPath(); c.moveTo(0, -w * U * .5); c.quadraticCurveTo(2 * U, -w * U * .8, 9 * U, -w * U * 1.1); c.lineTo(9 * U, w * U * 1.2); c.quadraticCurveTo(2 * U, w * U * .85, 0, w * U * .52); c.closePath(); c.fill();
    c.fillStyle = '#2f3753'; c.beginPath(); c.roundRect(-.02 * U, -w * U * .53, .13 * U, w * U * 1.06, U * .03); c.fill();
    c.strokeStyle = '#1a1f31'; c.lineWidth = Math.max(1, U * .006);
    for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo((-.02 + .032 * i) * U, -w * U * .5); c.lineTo((-.02 + .032 * i) * U, w * U * .5); c.stroke(); }
    c.beginPath(); c.moveTo(.6 * U, -w * U * .15); c.quadraticCurveTo(1.3 * U, w * U * .12, 2.2 * U, -w * U * .05); c.stroke();
    c.restore();
  }
  /* 손등: 손가락 뿌리를 덮고 손목으로 좁아진다 */
  function back(c, U, pts, knuckles) {
    const g = c.createLinearGradient(0, -.45 * U, 0, .55 * U); g.addColorStop(0, LIGHT); g.addColorStop(.45, SKIN); g.addColorStop(1, SHADE);
    blob(c, U, pts); c.fillStyle = g; c.fill(); c.strokeStyle = LINE + '99'; c.lineWidth = Math.max(1, U * .007); c.stroke();
    /* 뼈마디는 살짝 밝게, 그 뒤로 힘줄이 손목 쪽으로 모인다 */
    knuckles.forEach(([x, y]) => {
      const k = c.createRadialGradient(x * U, y * U, 0, x * U, y * U, U * .09); k.addColorStop(0, '#fff1e455'); k.addColorStop(1, '#fff1e400');
      c.fillStyle = k; c.fillRect(x * U - U * .1, y * U - U * .1, U * .2, U * .2);
      c.strokeStyle = SHADE + '30'; c.lineWidth = U * .016; c.lineCap = 'round';
      c.beginPath(); c.moveTo((x + .1) * U, y * U); c.quadraticCurveTo((x + .4) * U, y * U * .8, (x + .72) * U, y * U * .45); c.stroke();
    });
  }

  /* ---------- 담배 쥔 손 ---------- */
  const CIG = { gx: -.36, gy: .29, rot: .36 };   // 담배 무는 끝이 손 좌표의 어디에 오는지, 손이 얼마나 돌아가 있는지
  const IDX = { x: .12, y: .34, w: .215, dirs: [Math.PI + .05, Math.PI + .12, Math.PI + .24], lens: [.52, .26, .2], creases: [1, 2] };
  const MID = { x: .1, y: .11, w: .225, dirs: [Math.PI - .04, Math.PI + .05, Math.PI + .17], lens: [.56, .29, .22], creases: [1, 2] };
  const PALM = [[.1, -.43], [.5, -.42], [1.12, -.26], [1.16, .12], [.98, .4], [.66, .54], [.3, .52], [.04, .46], [-.04, .22], [-.04, -.06], [.02, -.32]];
  function into(c, U) { c.rotate(CIG.rot); c.translate(-CIG.gx * U, -CIG.gy * U); }

  /* ---------- 잔 쥔 손 ---------- */
  const THROUGH = '#bfd8e0';   // 유리 너머로 비치는 손가락에 얹는 빛
  return {
    back(c, U) {
      c.save(); into(c, U);
      /* 엄지: 손바닥 밑에서 나와 검지 아래에 붙는다 */
      finger(c, U, { x: .62, y: .4, w: .27, dirs: [Math.PI - .42, Math.PI - .12, Math.PI + .12], lens: [.3, .24, .18], creases: [2], taper: .8, nail: 1.05 });
      /* 접은 새끼, 약지: 첫 마디가 보이고 그 다음은 손바닥 쪽으로 말려 들어간다 */
      finger(c, U, { x: .14, y: -.32, w: .18, dirs: [Math.PI - .02, Math.PI - 1.1], lens: [.3, .07], nail: false, taper: .9, creases: [1] });
      finger(c, U, { x: .12, y: -.11, w: .205, dirs: [Math.PI - .04, Math.PI - 1.0], lens: [.33, .07], nail: false, taper: .9, creases: [1] });
      finger(c, U, MID);   // 중지는 담배 뒤
      c.restore();
    },
    front(c, U) {
      c.save(); into(c, U);
      finger(c, U, IDX);
      back(c, U, PALM, [[.06, .33], [.04, .11], [.06, -.11], [.1, -.31]]);
      sleeve(c, U, 1.06, .07, .52, .78);
      c.restore();
    },
    /* 잔 뒤: 유리 너머로 비치는 손가락. 작은 잔이면 손가락이 잔 아래로 넘친다 */
    cupBack(c, U, w, y, h) {
      c.save(); c.translate(0, y);
      const x = w / U + .1, n = 4;
      for (let i = 0; i < n; i++) {
        const fy = [-.3, -.11, .07, .23][i], fw = [.2, .21, .19, .16][i], L = w * 2 / U * [.86, .9, .84, .7][i];
        finger(c, U, { x, y: fy, w: fw, dirs: [Math.PI + .02, Math.PI + .08, Math.PI + .3], lens: [L * .55, L * .28, L * .2], nail: false, creases: [1], taper: .85, glaze: [THROUGH, .3] });
      }
      c.restore();
    },
    /* 잔 앞: 손 옆면, 잔 모서리를 감는 검지 뿌리, 이쪽 면을 지나는 엄지 */
    cupFront(c, U, w, y, armAng = .95) {
      c.save(); c.translate(0, y);
      const x = w / U;
      /* 검지 뿌리 마디가 잔 모서리를 감아 돈다. 엄지는 이쪽 면을 가로질러 잔을 누른다 */
      finger(c, U, { x: x + .14, y: -.31, w: .2, dirs: [Math.PI + .02, Math.PI + .5], lens: [.18, .05], nail: false, taper: .95 });
      finger(c, U, { x: x + .42, y: .3, w: .26, dirs: [Math.PI - .2, Math.PI + .08, Math.PI + .2], lens: [.26, .24, .19], creases: [2], taper: .8, nail: 1.05 });
      /* 손등 옆면: 왼쪽 가장자리가 손가락 뿌리 마디, 오른쪽 아래로 손목 */
      back(c, U, [[x - .04, -.42], [x + .22, -.44], [x + .62, -.3], [x + .86, -.12], [x + .98, .22], [x + .7, .4], [x + .4, .36], [x + .08, .36], [x - .05, .3], [x - .08, .1], [x - .02, -.06], [x - .08, -.24]], [[x - .02, -.31], [x - .02, -.11], [x - .01, .07]]);
      sleeve(c, U, x + .86, .1, armAng, .72);
      c.restore();
    }
  };
})();
