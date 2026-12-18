/* 휴대폰 기울기와 흔들림 읽기. 켜야만 동작하고, 못 읽는 기기에서는 꾹 누르기만 쓴다.
   tilt(각도)  : 왼쪽으로 기울이면 +, 바로 세우면 0
   flick()     : 가볍게 한 번 털었을 때
   shake()     : 세게 여러 번 흔들었을 때
   손맛이 안 맞으면 MOTION 의 숫자만 고친다 */
const MOTION = {
  flick: 9,         // 재가 떨어지는 세기(m/s²)
  shake: 17,        // 세게 흔든 것으로 치는 세기(m/s²)
  shakeCount: 3,    // 세게 몇 번 흔들어야 꺼지는지
  shakeWindow: 1.3  // 그 횟수를 채워야 하는 시간(초)
};

const Motion = (() => {
  const DO = window.DeviceOrientationEvent, DM = window.DeviceMotionEvent, RAD = Math.PI / 180;
  const asks = [DM, DO].filter(E => E && typeof E.requestPermission === 'function');   // 아이폰과 요즘 크롬은 허락을 받아야 한다
  let deg = null, alive = false, timer = 0, still = null, high = false, lastFlick = 0, hits = [];

  const me = {
    on: false,
    supported: !!(DO && DM && window.isSecureContext && matchMedia('(pointer: coarse)').matches),
    tilt() {}, flick() {}, shake() {}, look() {}, lost() {},
    /* 아이폰 허용 창은 손가락으로 누른 순간에만 뜨므로 click 안에서 바로 불러야 한다. 결과: 'on' | 'denied' */
    async start() {
      if (me.on) return 'on';
      try {
        const got = await Promise.all(asks.map(E => E.requestPermission()));
        if (got.some(x => x !== 'granted')) return 'denied';
      } catch (e) { return 'denied'; }
      me.on = true; alive = false; deg = still = null; high = false; hits = [];
      addEventListener('deviceorientation', onTilt); addEventListener('devicemotion', onMove);
      timer = setTimeout(() => { if (!alive) { me.stop(); me.lost(); } }, 2000);   // 앱 안의 브라우저처럼 값이 안 오는 곳
      return 'on';
    },
    stop() {
      me.on = false; clearTimeout(timer);
      removeEventListener('deviceorientation', onTilt); removeEventListener('devicemotion', onMove);
    }
  };

  /* 자이로가 주는 회전 속도(도/초)를 시간만큼 더한다. 세로로 든 화면 기준: y축 회전 = 좌우, x축 회전 = 위아래 */
  let lookAt = 0;
  function look(r) {
    const now = performance.now() / 1000, dt = Math.min(.1, now - lookAt); lookAt = now;
    if (!r || r.beta === null || r.gamma === null || !dt) return;
    const a = ((screen.orientation ? screen.orientation.angle : window.orientation) || 0) * RAD;
    const yaw = r.gamma * Math.cos(a) + r.beta * Math.sin(a), pitch = r.beta * Math.cos(a) - r.gamma * Math.sin(a);
    me.look(-yaw * dt, -pitch * dt);
  }

  function onTilt(e) {
    if (e.beta === null || e.gamma === null) return;
    alive = true;
    /* 하늘 방향을 기기 좌표로 구한 뒤 화면이 돌아간 만큼 되돌린다. 각도를 그대로 쓰면 세워 들었을 때 값이 튄다 */
    const b = e.beta * RAD, g = e.gamma * RAD, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b);
    const a = ((screen.orientation ? screen.orientation.angle : window.orientation) || 0) * RAD;
    const sx = x * Math.cos(a) - y * Math.sin(a), sy = x * Math.sin(a) + y * Math.cos(a);
    const now = Math.atan2(sx, Math.max(.5, sy)) / RAD;
    deg = deg === null ? now : deg + (now - deg) * .3;
    me.tilt(deg);
  }

  function onMove(e) {
    let a = e.acceleration;
    if (!a || a.x === null) {   // 중력을 뺀 값을 안 주는 기기: 천천히 변하는 부분을 중력으로 보고 뺀다
      const q = e.accelerationIncludingGravity;
      if (!q || q.x === null) return;
      still = still ? { x: still.x + (q.x - still.x) * .1, y: still.y + (q.y - still.y) * .1, z: still.z + (q.z - still.z) * .1 } : { x: q.x, y: q.y, z: q.z };
      a = { x: q.x - still.x, y: q.y - still.y, z: q.z - still.z };
    }
    look(e.rotationRate);
    const f = Math.hypot(a.x, a.y, a.z), t = performance.now() / 1000;
    if (f > MOTION.shake && !high) {
      high = true; hits = hits.filter(h => t - h < MOTION.shakeWindow); hits.push(t);
      if (hits.length >= MOTION.shakeCount) { hits = []; me.shake(); }
    } else if (f < MOTION.shake * .6) high = false;   // 힘이 빠졌다 다시 들어와야 한 번으로 센다
    if (f > MOTION.flick && t - lastFlick > .4) { lastFlick = t; me.flick(); }
  }
  return me;
})();
