/* 탭마다 다른 놀이. 공통 약속:
   tilt(각도) flick() snuff() 은 움직임을 켰을 때만 불린다(motion.js). 없는 탭은 무시
   layout() start() press() release() update(dt) back(ctx) object(ctx) front(ctx) center() scale, phase: fresh -> on -> end (흔들어 끈 담배는 out)
   G.stage: play -> toss -> done (app.js), G.place: 지금 장소
   G 는 app.js 가 채워주는 화면 정보와 안내 함수 */
const G = { W: 0, H: 0, top: 0, ledge: 0, cx: 0, fade: 1, stage: 'play', place: 'roof', hint() {}, started() {}, ended() {}, toss() {} };
const ease = t => 1 - Math.pow(1 - Items.clamp(t, 0, 1), 3);
const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };

const Modes = {};

/* ==================== 담배: 1인칭. 누르면 손이 입으로 와서 빨고, 떼면 내려가며 연기를 내뿜는다 ==================== */
Modes.smoke = (() => {
  const BUTT = .39, { clamp } = Items, T = HINTS.smoke;
  let U = 150, skin, left, ash, heat, pull, puffs, flare, enter, holding = false, sucking = false, held, breath, power, wispAcc, breathAcc, outT, crumbs = [];
  let lit, lightT, drop, clock = 0;
  /* 손과 담배는 따로 그린 뒤 장소의 빛을 입혀 한 번에 얹는다 */
  const hc = document.createElement('canvas'), hx = hc.getContext('2d');
  const touch = matchMedia('(pointer: coarse)').matches;
  const lookHint = () => Motion.on ? T.look.motion : touch ? T.look.touch : T.look.mouse;

  const me = {
    phase: 'fresh', scale: .5,
    layout() {
      U = clamp(Math.min(G.W * .28, (G.ledge - G.top) * .4), 88, 190);   // 손은 담배의 두 배쯤이라 담배를 작게
      const dpr = Math.min(devicePixelRatio || 1, 2);
      hc.width = Math.ceil(G.W * dpr); hc.height = Math.ceil(G.H * dpr); hx.setTransform(dpr, 0, 0, dpr, 0, 0);
      me.scale = clamp(clamp((G.ledge - G.top) * .42, 90, 190) * .8 / U, .3, 1);
    },
    start() {
      skin = SMOKES.find(s => s.id === Store.get().smoke); Smoke.tint(skin.tint);
      me.phase = 'fresh'; left = 1; ash = heat = pull = puffs = flare = enter = held = breath = power = wispAcc = breathAcc = outT = lightT = drop = 0;
      holding = sucking = lit = false; crumbs = [];
      G.hint(skin.fresh || (Motion.on ? T.motion.fresh : T.fresh), lookHint());
    },
    press() {
      if (me.phase === 'out') return;
      if (me.phase === 'end') return G.hint(skin.endPress || T.endPress);
      holding = true; held = 0; G.hint(lit ? T.hold : T.bring); buzz(12);
    },
    release() {
      if (!holding) return;
      holding = false;
      if (sucking) { sucking = false; Sound.inhaleEnd(); }
      if (!lit) return G.hint(skin.fresh || T.fresh);
      power = clamp(held / CONFIG.lungSeconds, .05, 1);
      breath = .35 + Math.min(held, CONFIG.lungSeconds) * .5; breathAcc = 0; Sound.exhale(breath);
      if (ash > U * .05) dropAsh();
      if (left <= 0) { me.phase = 'end'; G.ended(); return G.hint(T.out, skin.end || T.end); }
      if (held < .5) return G.hint(T.short);
      const last = T.lines.length - 1;
      G.hint(T.out, T.lines[left < .15 ? last : puffs % last]); puffs++;
    },
    leave() { if (ash > 2) dropAsh(); breath = 0; },
    flick() { if (ash > U * .02) { dropAsh(); buzz(8); } },
    /* 세게 흔들면 불이 꺼지고, 잠깐 보여준 뒤 버린다 */
    snuff() {
      if (!lit) return G.hint(T.motion.unlit, skin.fresh || T.motion.fresh);
      if (me.phase === 'out') return;
      me.release();
      if (me.phase === 'end') return G.toss();
      me.phase = 'out'; outT = .9; breath = flare = 0; if (ash > 2) dropAsh(); buzz(30);
      if (vape()) Sound.beep(); else { Sound.snuff(); const t = tip(); for (let i = 0; i < 14; i++) Smoke.wisp(t.x, t.y, U, 1); }
      G.hint(vape() ? T.motion.vapeOff : T.motion.snuff);
    },
    update(dt) {
      clock += dt; enter = Math.min(1, enter + dt / .8);
      if (G.stage === 'toss') drop += dt;
      if (outT > 0 && (outT -= dt) <= 0) G.toss();
      pull += ((holding ? 1 : 0) - pull) * Math.min(1, dt * (holding ? 5.5 : 4));
      /* 입에 닿아야 불이 붙고 빨린다 */
      if (holding && pull > .86) {
        if (!lit) { lit = true; lightT = vape() ? 0 : .75; flare = 1; me.phase = 'on'; vape() ? Sound.beep() : Sound.light(); G.started(); G.hint(T.hold); }
        if (!sucking && held < CONFIG.lungSeconds) { sucking = true; Sound.inhaleStart(vape()); }
        const before = held; held += dt;
        if (held < CONFIG.lungSeconds) {
          const d = Math.min(left, dt / CONFIG.burnSeconds);
          left -= d; if (!vape()) ash += d * U * (1 - BUTT) * .75;
          if (left <= 1e-6) { left = 0; me.release(); }
        } else if (before < CONFIG.lungSeconds) { G.hint(T.full); sucking = false; Sound.inhaleEnd(); }
      }
      lightT = Math.max(0, lightT - dt);
      const drawing = sucking && held < CONFIG.lungSeconds;
      const target = drawing ? .85 + Math.random() * .15 : lit && me.phase === 'on' && !vape() ? .22 : 0;
      heat += (target - heat) * Math.min(1, dt * (drawing ? 5 : me.phase === 'out' ? 9 : 2));
      flare = Math.max(0, flare - dt * 1.6);
      /* 내 입(화면 아래 가운데)에서 앞으로 내뿜는다 */
      if (breath > 0) {
        /* 처음에 훅 나오고 점점 가늘어진다 */
        breath -= dt; breathAcc += dt * (22 + power * 30) * skin.breath * Math.min(1.6, .4 + breath * .6);
        const u = Math.min(G.W, G.H) * .62;
        for (; breathAcc > 1; breathAcc--) Smoke.exhale(G.cx, G.ledge - (G.ledge - G.top) * .04, u, power, skin.puff, 1 / skin.breath);
      }
      if (lit && !vape() && G.stage !== 'toss' && (me.phase === 'on' || (me.phase === 'end' && heat > .03))) {
        const t = tip();
        for (wispAcc += dt * 26; wispAcc > 1; wispAcc--) Smoke.wisp(t.x, t.y, U * t.s, sucking ? .4 : 1);
      }
      for (const p of crumbs) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt; }
      crumbs = crumbs.filter(p => p.life > 0 && p.y < G.H + 40);
    },
    back() {},
    /* 버리는 동안 날아가는 건 담배뿐이다(손은 front 에서 내려간다) */
    object(c) {
      if (G.stage !== 'toss') return;
      const p = pose(); c.save(); place(c, p); cigarette(c, p); c.restore();
    },
    front(c) {
      crumbs.forEach(p => Items.ashPiece(c, p));
      if (G.stage === 'done') return;
      const p = pose(), tossing = G.stage === 'toss';
      p.y += drop * drop * G.H * 1.6;   // 버린 손은 아래로 내려간다
      hx.save(); hx.setTransform(1, 0, 0, 1, 0, 0); hx.clearRect(0, 0, hc.width, hc.height); hx.restore();
      hx.save(); place(hx, p);
      Hand.back(hx, U); if (!tossing) cigarette(hx, p); Hand.front(hx, U);
      hx.restore();
      /* 장소의 빛, 빨 때 불씨가 손가락을 비춘다 */
      const [tint, a] = Places.tint(G.place);
      hx.globalCompositeOperation = 'source-atop';
      hx.globalAlpha = a; hx.fillStyle = tint; hx.fillRect(0, 0, G.W, G.H); hx.globalAlpha = 1;
      const sh = hx.createLinearGradient(0, G.ledge - U * .3, 0, G.H); sh.addColorStop(0, '#0a0c1800'); sh.addColorStop(1, '#0a0c1890');   // 화면 아래쪽 손은 그늘진다
      hx.fillStyle = sh; hx.fillRect(0, 0, G.W, G.H);
      if (!tossing && lit && !vape() && heat > .05) {
        const t = tip(), r = U * p.s * .7, g = hx.createRadialGradient(t.x, t.y, 0, t.x, t.y, r);
        g.addColorStop(0, `rgba(255,120,50,${heat * .45})`); g.addColorStop(1, 'rgba(255,120,50,0)'); hx.fillStyle = g; hx.fillRect(t.x - r, t.y - r, r * 2, r * 2);
      }
      hx.globalCompositeOperation = 'source-over';
      if (lightT > 0 && !tossing) flame(hx, tip(), U * p.s, lightT / .75);
      c.drawImage(hc, 0, 0, G.W, G.H);
    },
    center() { const p = pose(); return at(p, 0, -len() / 2); }
  };

  const vape = () => skin.id === 'vape';
  const len = () => vape() ? U * .9 : U * (BUTT + (1 - BUTT) * left);
  const smooth = k => k * k * (3 - 2 * k);
  /* 쉴 때는 오른쪽 아래에서 들고 있고, 빨 때는 입(화면 아래 가운데)으로 가져온다. 가까워지니 커진다 */
  function pose() {
    const k = smooth(clamp(pull, 0, 1)), s0 = 1, s1 = 1.55;
    const r = { x: G.cx + Math.min(G.W * .06, U * .5), y: G.ledge + U * .1, a: -.3 };
    /* 입에 물면 담배는 앞으로 뻗어 짧아 보이고, 손이 화면 가운데 아래를 크게 가린다 */
    const m = { x: G.cx - U * .05, y: G.ledge + U * .42, a: .12, fy: .5 };
    const bob = Math.sin(clock * 1.4) * U * .012 * (1 - k);
    return {
      x: r.x + (m.x - r.x) * k, y: r.y + (m.y - r.y) * k + bob + (1 - ease(enter)) * U * 1.8,
      a: r.a + (m.a - r.a) * k + Math.sin(clock * .9) * .015 * (1 - k), s: s0 + (s1 - s0) * k, fy: 1 + (m.fy - 1) * k
    };
  }
  function place(c, p) { c.translate(p.x, p.y); c.rotate(p.a); c.scale(p.s, p.s); }
  function at(p, lx, ly) {
    const X = lx * p.s, Y = ly * p.s * p.fy, c = Math.cos(p.a), s = Math.sin(p.a);
    return { x: p.x + X * c - Y * s, y: p.y + X * s + Y * c, s: p.s };
  }
  /* 손은 그대로 두고 담배만 앞뒤로 줄여(fy) 멀리 뻗은 것처럼 보인다 */
  function cigarette(c, p) {
    c.save(); c.scale(1, p.fy);
    Items.smoke(c, skin.id, { len: len(), full: U, ash, heat: Math.min(1, heat + flare * .5), lit, level: left }); c.restore();
  }
  function tip() { return at(pose(), 0, -(len() + (vape() ? 0 : ash + U * .03))); }
  /* 처음 붙일 때 라이터 불꽃 */
  function flame(c, t, u, k) {
    const h = u * .22 * Math.min(1, k * 3), x = t.x - u * .02, y = t.y + u * .02, f = Math.sin(clock * 40) * u * .006;
    const g = c.createRadialGradient(x, y - h * .4, 0, x, y - h * .4, h * 1.6);
    g.addColorStop(0, `rgba(255,200,110,${.45 * k})`); g.addColorStop(1, 'rgba(255,160,60,0)');
    c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - h * 1.6, y - h * 2, h * 3.2, h * 3.2); c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(x - h * .22, y); c.quadraticCurveTo(x - h * .3, y - h * .55, x + f, y - h); c.quadraticCurveTo(x + h * .3, y - h * .5, x + h * .22, y); c.fill();
    c.fillStyle = '#fff2c4'; c.beginPath(); c.moveTo(x - h * .1, y); c.quadraticCurveTo(x - h * .13, y - h * .35, x + f * .5, y - h * .6); c.quadraticCurveTo(x + h * .13, y - h * .3, x + h * .1, y); c.fill();
    c.fillStyle = '#5aa8ff'; c.beginPath(); c.ellipse(x, y - h * .05, h * .1, h * .06, 0, 0, 7); c.fill();
  }
  function dropAsh() {
    const p = pose(), t = tip(), w = U * p.s * .05;
    for (let i = 0; i < 9; i++) {
      const k = i ? .12 + Math.random() * .25 : .8;
      crumbs.push({ x: t.x + (Math.random() - .5) * w, y: t.y + Math.random() * ash * p.s, vx: -10 + Math.random() * 50, vy: -10 - Math.random() * 30,
        rot: Math.random() * 6, vr: 2 + Math.random() * 4, w: w * k, h: Math.max(2, ash * p.s * .5 * k), life: 1.8 });
    }
    ash = 0;
  }
  return me;
})();

/* ==================== 술: 누르면 병이 기울어 쪼르르, 잔이 차고 떼면 내 손이 잔을 들어 원샷 ==================== */
Modes.drink = (() => {
  const { clamp } = Items, T = HINTS.drink, SIP = 2.7;   // 손이 와서 마시고 내려놓기까지(초)
  const smooth = k => (k = clamp(k, 0, 1)) * k * (3 - 2 * k);
  const hc = document.createElement('canvas'), hx = hc.getContext('2d');
  let s, gx, bx, skin, poured, fill, count, tilt, spin, drinkT, down = false, pouring = false, enter, held, drops = [], angles;
  let tilting = false, armed = false, hand = 0, flow = 1;   // 손으로 기울이는 중인지, 한 번 세웠는지, 병이 따라온 정도, 따르는 빠르기
  const me = {
    phase: 'fresh', scale: .44,
    layout() {
      const span = Math.min(G.W - 32, 540);
      s = Math.min((G.ledge - G.top) * .8, span * .7, 390); gx = G.cx - span * .3; bx = G.cx + span * .2;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      hc.width = Math.ceil(G.W * dpr); hc.height = Math.ceil(G.H * dpr); hx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    start() {
      skin = DRINKS.find(d => d.id === Store.get().drink); angles = {};
      me.phase = 'fresh'; poured = fill = count = tilt = spin = drinkT = enter = held = 0; down = pouring = tilting = armed = false; drops = [];
      G.hint(Motion.on ? T.motion.fresh : T.fresh);
    },
    press() {
      if (me.phase === 'end') return G.hint(T.endPress);
      if (me.phase === 'fresh') { me.phase = 'on'; Sound.uncap(); G.started(); }
      down = true; held = 0; buzz(12);
      if (!drinkT) G.hint(T.hold);
    },
    release() {
      if (!down) return;
      down = false; stop();
      if (drinkT) return;
      if (fill > .995) { drinkT = 1e-4; G.hint(T.out); } else G.hint(T.short);
    },
    leave() { down = tilting = armed = false; drinkT = 0; stop(); },
    /* 휴대폰을 기울인 만큼 병이 기운다. 세우면 손을 뗀 것과 같다. 새 병은 한 번 세운 뒤부터 따른다 */
    tilt(deg) {
      if (deg < 8) {
        armed = true;
        if (!tilting) return;
        const poured = fill > 0 || drinkT; if (!poured) { down = false; stop(); if (me.phase === 'on') G.hint(T.motion.fresh); }
        me.release(); tilting = false;
      } else if (tilting) { hand = clamp((deg - 8) / 14, 0, 1); flow = clamp(.6 + (deg - 22) / 22, .6, 1.8); }
      else if (deg > 12 && armed && !down) { armed = false; tilting = true; hand = 0; flow = .6; me.press(); }
    },
    update(dt) {
      enter = Math.min(1, enter + dt / .7);
      const want = down && !drinkT && fill < 1 && me.phase === 'on' ? (tilting ? hand : 1) : 0, was = tilt;
      tilt += (want - tilt) * Math.min(1, dt * (want ? 7 : 6)); spin = (tilt - was) / Math.max(dt, .001);
      if (want && tilt > .86) {
        if (!pouring) { pouring = true; Sound.pourStart(); }
        const d = Math.min(1 - fill, dt / skin.sec * (tilting ? flow : 1));
        fill += d; poured += d / skin.glasses; Sound.pourFill(fill);
        if (Math.random() < dt * 40) { const y = G.ledge + 2 - Items.glassSurface(skin.id, s, fill); drops.push({ x: gx, y, vx: (Math.random() - .5) * 70, vy: -50 - Math.random() * 70, t: 0 }); }
        if (fill > .9999) { fill = 1; stop(); G.hint(tilting ? T.motion.full : T.full); buzz(20); }
      } else stop();
      for (const p of drops) { p.t += dt; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      drops = drops.filter(p => p.t < .35);
      if (drinkT) {
        const was = drinkT; drinkT += dt / SIP;
        if (was < .45 && drinkT >= .45) { Sound.gulp(); buzz(15); }
        if (drinkT > .45) fill = clamp(1 - (drinkT - .45) / .27, 0, 1);
        if (drinkT >= 1) {
          drinkT = fill = 0; count++;
          if (count >= skin.glasses) { poured = 1; me.phase = 'end'; down = false; G.ended(); G.hint(T.end); Sound.clink(); }
          else {
            const n = skin.glasses - count;
            G.hint(down ? T.hold : `${count}잔째. ` + T.lines[n === 1 ? T.lines.length - 1 : (count - 1) % (T.lines.length - 1)]);
          }
        }
      }
    },
    back(c) {
      const inY = (1 - ease(enter)) * s * .4;
      c.save(); c.globalAlpha = G.fade * ease(enter);
      if (pouring) stream(c);
      /* 마시는 동안 잔은 손에 들려 앞(front)에 그린다 */
      const gh = Items.glassHeight(skin.id, s), up = drinkT ? grip().up : 0;
      Items.oval(c, gx + 4, G.ledge + 5, gh * .3 * (1 - up), 4, '#00000040');
      if (!drinkT) { c.translate(gx, G.ledge + 4 + inY); Items.glass(c, skin.id, s, fill, 0); }
      c.restore();
      c.fillStyle = '#ffffffb0'; drops.forEach(p => { c.globalAlpha = (1 - p.t / .35) * G.fade; c.beginPath(); c.arc(p.x, p.y, 1.8, 0, 7); c.fill(); }); c.globalAlpha = 1;
    },
    object(c) {
      const p = pose(); c.save();
      if (tilt < .05 && G.fade === 1) Items.oval(c, bx + 6, G.ledge + 5, s * .19, 5, '#00000040');
      c.globalAlpha = ease(enter); c.translate(p.x, p.y); c.rotate(p.rot);
      Items.bottle(c, skin.id, s, 1 - poured, p.rot, me.phase !== 'fresh', clamp(spin * .035, -.3, .3)); c.restore();
    },
    /* 손이 와서 잔을 쥐고, 입으로 가져와 기울여 비우고, 내려놓고 간다 */
    front(c) {
      if (!drinkT) return;
      const p = grip(), g = Items.GLASSES[skin.id], sz = s * g.size, HU = s * .4;
      const w = g.v.hw(-.5) * sz, gy = -((g.stem + (g.base || 0)) * sz + sz * (g.stem ? .55 : .5));
      const at = (x, y) => { hx.translate(x, y); hx.rotate(p.rot); hx.scale(p.sc, p.sc); };
      hx.save(); hx.setTransform(1, 0, 0, 1, 0, 0); hx.clearRect(0, 0, hc.width, hc.height); hx.restore();
      hx.save(); at(p.x + p.hx, p.y + p.hy); Hand.cupBack(hx, HU, w, gy); hx.restore();
      hx.save(); at(p.x, p.y); Items.glass(hx, skin.id, s, fill, p.rot); hx.restore();
      hx.save(); at(p.x + p.hx, p.y + p.hy); Hand.cupFront(hx, HU, w, gy, .95 + p.up * .35 - p.rot); hx.restore();
      const [tint, a] = Places.tint(G.place);
      hx.globalCompositeOperation = 'source-atop'; hx.globalAlpha = a; hx.fillStyle = tint; hx.fillRect(0, 0, G.W, G.H);
      hx.globalAlpha = 1; hx.globalCompositeOperation = 'source-over';
      c.drawImage(hc, 0, 0, G.W, G.H);
    },
    /* 잔을 들어 마시는 동안 고개를 젖힌다(-1 이 위) */
    pitch() { return drinkT ? -.9 * grip().up : 0; },
    center() { const p = pose(); return { x: p.x - Math.sin(p.rot) * s / 2, y: p.y + Math.cos(p.rot) * s / 2 }; }
  };
  function stop() { if (pouring) { pouring = false; Sound.pourEnd(); } }
  /* 손에 든 잔의 자리: 탁자 -> 화면 아래 가운데(입 앞)로 크게 다가와 기울어진다 */
  function grip() {
    const t = drinkT, gh = Items.glassHeight(skin.id, s), big = clamp(G.H * .2 / gh, 1.2, 1.8);
    const up = smooth((t - .2) / .25) * (1 - smooth((t - .76) / .16));
    const tip = ease((t - .45) / .27) * (1 - smooth((t - .76) / .1));
    const sc = 1 + up * (big - 1), rot = up * .25 + tip * .9;   // 오른쪽으로 기울여 손이 아래에서 받친다
    const mx = G.cx - gh * big * .35, my = G.ledge + (G.H - G.ledge) * .55;
    const away = 1 - ease(t / .2) + smooth((t - .9) / .1);   // 손이 들어오고 나가는 정도
    return { x: gx + (mx - gx) * up, y: G.ledge + 4 + (my - G.ledge - 4) * up, rot, sc, up, hx: away * G.W * .55, hy: away * G.H * .5 };
  }
  /* 남은 술이 병 입구에 닿는 최소 각도. 빌수록 더 기울어진다 */
  function pourAngle() {
    const key = Math.round((1 - poured) * 60), v = Items.BOTTLES[skin.id].v;
    if (angles[key]) return angles[key];
    let a = 1;
    while (a < 2.2 && v.level(key / 60 * .93, -a) > v.hw(0) * Math.sin(a) * .5) a += .04;
    return (angles[key] = a);
  }
  function pose() {
    const a = pourAngle(), k = Items.clamp(tilt / .97, 0, 1), gh = Items.glassHeight(skin.id, s);
    const ty = G.ledge - Math.max(gh + s * .1, Math.cos(a) * s + Math.sin(a) * s * .24 + 6);
    const uy = G.ledge + 5 - s;
    return { x: bx + (gx + s * .05 - bx) * k, y: uy + (ty - uy) * k - Math.sin(k * Math.PI) * s * .08, rot: -a * k };
  }
  function stream(c) {
    const p = pose(), w = Items.BOTTLES[skin.id].v.hw(0) * s * .8, t = performance.now() * .02;
    const x0 = p.x - w * Math.cos(p.rot), y0 = p.y - w * Math.sin(p.rot), y1 = G.ledge + 3 - Items.glassSurface(skin.id, s, fill);
    c.strokeStyle = Items.BOTTLES[skin.id].stream; c.lineCap = 'round';
    [[s * .024, .75], [s * .009, 1]].forEach(([lw, a], i) => {
      c.globalAlpha = a * G.fade; c.lineWidth = lw * (1 + Math.sin(t + i) * .18); if (i) c.strokeStyle = '#ffffffb0';
      c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0 - s * .03, y0 + 2, gx + Math.sin(t * .7) * 1.5, y0 + s * .05, gx + Math.sin(t) * 1.2, y1); c.stroke();
    });
    c.globalAlpha = G.fade;
    Items.oval(c, gx, y1, s * .035 * (1 + Math.sin(t) * .2), s * .009, '#ffffff80');
  }
  return me;
})();

/* ==================== 게임: 누르면 손잡이가 돌고, 떼면 캡슐이 나온다 ==================== */
Modes.game = (() => {
  const T = HINTS.game, NEED = .9;
  let s, enter, pulls, turn, charge, tick, shake, down = false, ready, cap, last;
  const me = {
    phase: 'fresh', scale: .3,
    layout() { s = Math.min((G.ledge - G.top) * .94, (G.W - 40) * 1.3, 470); },
    start() { me.phase = 'fresh'; enter = pulls = turn = charge = tick = shake = 0; down = ready = false; cap = last = null; G.hint(T.fresh); },
    press() {
      if (me.phase === 'end') return G.hint(T.endPress);
      if (cap && cap.t < .7) return;   // 나오는 중에는 기다린다
      if (me.phase === 'fresh') { me.phase = 'on'; G.started(); }
      if (pulls >= CONFIG.gachaPulls) return;
      down = true; charge = tick = 0; ready = false; cap = null; G.hint(T.hold); buzz(12);
    },
    release() {
      if (!down) return;
      down = false;
      if (!ready) return G.hint(T.short);
      ready = false; pulls++;
      let p = PITY;
      if (pulls < CONFIG.gachaPulls) do p = PRIZES[Math.floor(Math.random() * PRIZES.length)]; while (p === last);
      last = p; cap = { t: 0, rank: p[0], text: p[1], color: Items.BALLS[Math.floor(Math.random() * 6)], shown: false };
      Sound.drop(); G.hint(T.out);
    },
    leave() { down = false; cap = null; },
    update(dt) {
      enter = Math.min(1, enter + dt / .8);
      if (down && !ready) {
        charge += dt; turn += dt * 5.5; tick += dt;
        if (tick > .09) { tick = 0; Sound.ratchet(); }
        if (charge >= NEED) { ready = true; G.hint(T.full); buzz(25); }
      }
      shake += ((down && !ready ? 1 : 0) - shake) * Math.min(1, dt * 8);
      if (cap) {
        cap.t += dt;
        if (cap.t > .7 && !cap.shown) {
          cap.shown = true; Sound.prize(cap.rank); buzz(15);
          if (pulls >= CONFIG.gachaPulls) { me.phase = 'end'; G.ended(); G.hint(T.end); }
          else G.hint(`${pulls}번째 뽑기. ${CONFIG.gachaPulls - pulls}번 남았어요`);
        }
      }
    },
    back() {},
    object(c) {
      const y = G.ledge + 5 + (1 - ease(enter)) * s * 1.2;
      c.save(); c.beginPath(); c.rect(0, -999, G.W, G.ledge + 1012); if (enter < 1) c.clip();
      c.translate(G.cx, y); Items.oval(c, 5, 0, s * .3, 6, '#00000050');
      Items.machine(c, s, 1 - pulls / CONFIG.gachaPulls, turn, shake); c.restore();
    },
    front(c) {
      if (!cap) return;
      const k = Items.clamp(cap.t / .5, 0, 1), b = k < .6 ? k / .6 : 1 - Math.sin((k - .6) / .4 * Math.PI) * .18, r = s * .062;
      c.save(); c.globalAlpha = G.fade;
      Items.ball(c, G.cx + k * s * .2, G.ledge + 4 - r - s * .05 * (1 - b), r, k * 5 * (1 - k), cap.color, ease((cap.t - .55) / .2) * .9);
      const o = ease((cap.t - .65) / .35);
      if (o > 0) { c.translate(G.cx + s * .2 * (1 - o), G.ledge - s * .1 - s * .58 * o); c.scale(o, o); c.rotate(-.04 * o); Items.ticket(c, Math.min(s * .62, G.W - 60), cap.rank, cap.text); }
      c.restore();
    },
    center() { return { x: G.cx, y: G.ledge + 5 - s * .5 }; }
  };
  return me;
})();
