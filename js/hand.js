/* 1인칭으로 보는 내 오른손. 담배는 검지와 중지 사이에 끼운다.
   좌표: 원점 = 담배 무는 쪽 끝, 담배는 위쪽(-y)으로 뻗는다(items.js 의 smoke 와 같은 기준). U = 담배 길이(px)
   back(): 담배보다 뒤에 있는 것(소매, 손등, 접은 손가락, 중지) / front(): 담배를 덮는 것(검지, 엄지) */
const Hand = (() => {
  const SKIN = '#e2a789', LIGHT = '#f5cbb0', SHADE = '#b7765d', OUT = '#5e3326';

  function path(c, pts, U) {
    c.beginPath(); c.moveTo(pts[0][0] * U, pts[0][1] * U);
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i], [nx, ny] = pts[i + 1];
      c.quadraticCurveTo(x * U, y * U, (x + nx) / 2 * U, (y + ny) / 2 * U);
    }
    const [lx, ly] = pts[pts.length - 1]; c.lineTo(lx * U, ly * U);
  }
  /* 손가락 하나: 굵은 선 위에 그림자와 빛을 한 번씩 더 긋는다. 빛은 왼쪽 위에서 온다 */
  function finger(c, pts, w, U, joints = []) {
    const lw = w * U;
    c.lineCap = c.lineJoin = 'round';
    path(c, pts, U); c.strokeStyle = OUT; c.lineWidth = lw + Math.max(2, U * .014); c.stroke();
    c.strokeStyle = SKIN; c.lineWidth = lw; c.stroke();
    c.save(); c.translate(lw * .16, lw * .17); path(c, pts, U); c.strokeStyle = SHADE + 'aa'; c.lineWidth = lw * .5; c.stroke(); c.restore();
    c.save(); c.translate(-lw * .17, -lw * .16); path(c, pts, U); c.strokeStyle = LIGHT; c.lineWidth = lw * .36; c.stroke(); c.restore();
    /* 마디 주름 */
    c.strokeStyle = SHADE; c.lineWidth = Math.max(1, U * .008);
    joints.forEach(i => {
      const [x, y] = pts[i], [px, py] = pts[i - 1], a = Math.atan2(y - py, x - px) + Math.PI / 2, r = lw * .3;
      c.beginPath(); c.moveTo((x * U) + Math.cos(a) * r, (y * U) + Math.sin(a) * r); c.quadraticCurveTo(x * U - Math.cos(a - Math.PI / 2) * lw * .12, y * U - Math.sin(a - Math.PI / 2) * lw * .12, x * U - Math.cos(a) * r * .2, y * U - Math.sin(a) * r * .2); c.stroke();
    });
  }
  function nail(c, x, y, a, U, s = 1) {
    c.save(); c.translate(x * U, y * U); c.rotate(a);
    c.fillStyle = '#f2c1ab'; c.strokeStyle = SHADE; c.lineWidth = Math.max(1, U * .006);
    c.beginPath(); c.ellipse(0, 0, U * .045 * s, U * .03 * s, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#ffffff66'; c.beginPath(); c.ellipse(-U * .012 * s, -U * .008 * s, U * .018 * s, U * .009 * s, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  return {
    back(c, U) {
      /* 소매: 손목에서 팔 방향(오른쪽 아래)으로 화면 밖까지 길게. 넓은 화면에서도 끊겨 보이지 않게 */
      const sg = c.createLinearGradient(.3 * U, .9 * U, 1.6 * U, .2 * U); sg.addColorStop(0, '#2a3150'); sg.addColorStop(.55, '#20263a'); sg.addColorStop(1, '#141827');
      c.fillStyle = sg;
      c.beginPath(); c.moveTo(.86 * U, -.34 * U); c.quadraticCurveTo(1.6 * U, .4 * U, 5.6 * U, 6.2 * U); c.lineTo(4.2 * U, 8.4 * U); c.quadraticCurveTo(.9 * U, 2.6 * U, .5 * U, .62 * U); c.closePath(); c.fill();
      c.strokeStyle = '#11141f'; c.lineWidth = U * .02;
      [[1.05, .25, 2.4, 2.2], [.8, .95, 1.8, 2.9]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a * U, b * U); c.quadraticCurveTo((a + d) / 2 * U + U * .12, (b + e) / 2 * U, d * U, e * U); c.stroke(); });
      /* 소매 끝 시보리 */
      c.fillStyle = '#2b3350'; c.beginPath(); c.moveTo(.82 * U, -.4 * U); c.lineTo(1.08 * U, -.3 * U); c.lineTo(.72 * U, .78 * U); c.lineTo(.46 * U, .68 * U); c.closePath(); c.fill();
      c.strokeStyle = '#1b2033'; c.lineWidth = U * .008;
      for (let i = 1; i < 6; i++) { const k = i / 6; c.beginPath(); c.moveTo((.82 + .26 * k) * U, (-.4 + .1 * k) * U); c.lineTo((.46 + .26 * k) * U, (.68 + .1 * k) * U); c.stroke(); }
      /* 손등 */
      const g = c.createLinearGradient(.3 * U, -.3 * U, .9 * U, .5 * U); g.addColorStop(0, LIGHT); g.addColorStop(.45, SKIN); g.addColorStop(1, SHADE);
      c.fillStyle = g; c.strokeStyle = OUT; c.lineWidth = Math.max(2, U * .014);
      c.beginPath(); c.moveTo(.4 * U, -.3 * U); c.quadraticCurveTo(.66 * U, -.4 * U, .9 * U, -.32 * U); c.lineTo(.82 * U, .52 * U);
      c.quadraticCurveTo(.62 * U, .6 * U, .44 * U, .44 * U); c.quadraticCurveTo(.3 * U, .1 * U, .4 * U, -.3 * U); c.fill(); c.stroke();
      /* 손등 힘줄 */
      c.strokeStyle = SHADE + '88'; c.lineWidth = U * .012;
      [[.48, -.2, .8, -.1], [.5, -.05, .8, .08]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a * U, b * U); c.lineTo(d * U, e * U); c.stroke(); });
      /* 접은 새끼와 약지, 그리고 중지 */
      finger(c, [[.56, .27], [.34, .24], [.25, .33], [.3, .4]], .13, U, [1]);
      finger(c, [[.56, .1], [.24, .05], [.11, .14], [.15, .25]], .16, U, [1]);
      finger(c, [[.56, -.07], [.15, -.16], [-.1, -.13], [-.24, -.04]], .17, U, [1, 2]);
    },
    front(c, U) {
      /* 검지: 담배 위를 덮는다 */
      finger(c, [[.54, -.23], [.12, -.31], [-.11, -.29], [-.22, -.2]], .165, U, [1, 2]);
      nail(c, -.205, -.245, 2.1, U, .9);
      /* 엄지 */
      finger(c, [[.74, .3], [.46, .2], [.24, .1], [.14, .03]], .19, U, [2]);
      nail(c, .155, .02, -2.6, U);
    }
  };
})();
