/* 탭마다 다른 놀이. 공통 약속:
   tilt(각도) flick() snuff() 은 움직임을 켰을 때만 불린다(motion.js). 없는 탭은 무시
   layout() start() press() release() update(dt) back(ctx) object(ctx) center() scale, phase: fresh -> on -> end (흔들어 끈 담배는 out)
   G 는 app.js 가 채워주는 화면 정보와 안내 함수 */
const G = { W: 0, H: 0, top: 0, ledge: 0, cx: 0, fade: 1, hint() {}, started() {}, ended() {}, toss() {} };
const ease = t => 1 - Math.pow(1 - Items.clamp(t, 0, 1), 3);
const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };

const Modes = {};

/* ==================== 담배: 누르면 타고, 떼면 연기 ==================== */
Modes.smoke = (() => {
  const TILT = .13, BUTT = .39, { clamp } = Items, T = HINTS.smoke;
  let full, baseX, baseY, skin, left, ash, heat, pull, puffs, flare, enter, holding = false, held, breath, power, wispAcc, breathAcc, outT, crumbs = [];
  const me = {
    phase: 'fresh', scale: .38,
    layout() {
      baseY = G.ledge - 26; full = clamp(baseY - G.top - 14, 120, 540);
      baseX = G.cx - Math.sin(TILT) * full * .5;
    },
    start() {
      skin = SMOKES.find(s => s.id === Store.get().smoke); Smoke.tint(skin.tint);
      me.phase = 'fresh'; left = 1; ash = heat = pull = puffs = flare = enter = held = breath = power = wispAcc = breathAcc = outT = 0; holding = false;
      G.hint(skin.fresh || (Motion.on ? T.motion.fresh : T.fresh));
    },
    press() {
      if (me.phase === 'out') return;
      if (me.phase === 'end') return G.hint(skin.endPress || T.endPress);
      if (me.phase === 'fresh') { me.phase = 'on'; flare = 1; vape() ? Sound.beep() : Sound.light(); G.started(); }
      holding = true; held = breath = 0; G.hint(T.hold); Sound.inhaleStart(vape()); buzz(12);
    },
    release() {
      if (!holding) return;
      holding = false; Sound.inhaleEnd();
      power = clamp(held / CONFIG.lungSeconds, .05, 1);
      breath = .35 + Math.min(held, CONFIG.lungSeconds) * .5; breathAcc = 0; Sound.exhale(breath);
      if (ash > full * .05) dropAsh();
      if (left <= 0) { me.phase = 'end'; G.ended(); return G.hint(T.out, skin.end || T.end); }
      if (held < .5) return G.hint(T.short);
      const last = T.lines.length - 1;
      G.hint(T.out, T.lines[left < .15 ? last : puffs % last]); puffs++;
    },
    leave() { if (ash > 2) dropAsh(); breath = 0; },
    flick() { if (ash > full * .02) { dropAsh(); buzz(8); } },
    /* 세게 흔들면 불이 꺼지고, 잠깐 보여준 뒤 버린다 */
    snuff() {
      if (me.phase === 'fresh') return G.hint(T.motion.unlit, skin.fresh || T.motion.fresh);
      if (me.phase === 'out') return;
      me.release();
      if (me.phase === 'end') return G.toss();
      me.phase = 'out'; outT = .9; breath = flare = 0; if (ash > 2) dropAsh(); buzz(30);
      if (vape()) Sound.beep(); else { Sound.snuff(); const t = tip(); for (let i = 0; i < 14; i++) Smoke.wisp(t.x, t.y, full, 1); }
      G.hint(vape() ? T.motion.vapeOff : T.motion.snuff);
    },
    update(dt) {
      enter = Math.min(1, enter + dt / .8);
      if (outT > 0 && (outT -= dt) <= 0) G.toss();
      if (holding) {
        const before = held; held += dt;
        if (held < CONFIG.lungSeconds) {
          const d = Math.min(left, dt / CONFIG.burnSeconds);
          left -= d; if (!vape()) ash += d * full * (1 - BUTT) * .75;
          if (left <= 1e-6) { left = 0; me.release(); }
        } else if (before < CONFIG.lungSeconds) { G.hint(T.full); Sound.inhaleEnd(); }
      }
      const drawing = holding && held < CONFIG.lungSeconds;
      const target = drawing ? .85 + Math.random() * .15 : me.phase === 'on' && !vape() ? .22 : 0;
      heat += (target - heat) * Math.min(1, dt * (drawing ? 5 : me.phase === 'out' ? 9 : 2));
      pull += ((holding ? 1 : 0) - pull) * Math.min(1, dt * 6);
      flare = Math.max(0, flare - dt * 1.6);
      if (breath > 0) {
        breath -= dt; breathAcc += dt * (45 + power * 45) * skin.breath;
        const b = base();
        for (; breathAcc > 1; breathAcc--) Smoke.breath(b.x, b.y + 14, full, power, skin.puff);
      }
      if (!vape() && G.fade === 1 && (me.phase === 'on' || (me.phase === 'end' && heat > .03))) {
        const t = tip();
        for (wispAcc += dt * 26; wispAcc > 1; wispAcc--) Smoke.wisp(t.x, t.y, full, holding ? .5 : 1);
      }
      for (const p of crumbs) { p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt; }
      crumbs = crumbs.filter(p => p.life > 0 && p.y < G.ledge + 30);
    },
    back() {},
    object(c) {
      const b = base(); c.save(); c.translate(b.x, b.y); c.rotate(TILT);
      Items.smoke(c, skin.id, { len: len(), full, ash, heat: Math.min(1, heat + flare * .5), lit: me.phase !== 'fresh', level: left }); c.restore();
    },
    /* 재는 난간 너머로 떨어져 아래 글자를 가리지 않는다 */
    front(c) { c.save(); c.beginPath(); c.rect(0, 0, G.W, G.ledge); c.clip(); crumbs.forEach(p => Items.ashPiece(c, p)); c.restore(); },
    center() { const b = base(), l = len() / 2; return { x: b.x + Math.sin(TILT) * l, y: b.y - Math.cos(TILT) * l }; }
  };
  const vape = () => skin.id === 'vape';
  const len = () => vape() ? full * .9 : full * (BUTT + (1 - BUTT) * left);
  const base = () => ({ x: baseX, y: baseY + (1 - ease(enter)) * full * 1.5 + pull * full * .035 });
  function tip() { const b = base(), l = len() + ash; return { x: b.x + Math.sin(TILT) * l, y: b.y - Math.cos(TILT) * l }; }
  function dropAsh() {
    const t = tip(), w = full * .05;
    for (let i = 0; i < 9; i++) {
      const k = i ? .12 + Math.random() * .25 : .8;
      crumbs.push({ x: t.x + (Math.random() - .5) * w, y: t.y + Math.random() * ash, vx: 25 + Math.random() * 60, vy: -20 - Math.random() * 40,
        rot: Math.random() * 6, vr: 2 + Math.random() * 4, w: w * k, h: Math.max(2, ash * .5 * k), life: 1.8 });
    }
    ash = 0;
  }
  return me;
})();

/* ==================== 술: 누르면 병이 기울어 쪼르르, 잔이 차고 떼면 원샷 ==================== */
Modes.drink = (() => {
  const { clamp } = Items, T = HINTS.drink;
  let s, gx, bx, skin, poured, fill, count, tilt, spin, drinkT, down = false, pouring = false, enter, held, drops = [], angles;
  let tilting = false, armed = false, hand = 0, flow = 1;   // 손으로 기울이는 중인지, 한 번 세웠는지, 병이 따라온 정도, 따르는 빠르기
  const me = {
    phase: 'fresh', scale: .44,
    layout() {
      const span = Math.min(G.W - 32, 540);
      s = Math.min((G.ledge - G.top) * .8, span * .7, 390); gx = G.cx - span * .3; bx = G.cx + span * .2;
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
      if (fill > .995) { drinkT = 1e-4; Sound.gulp(); G.hint(T.out); } else G.hint(T.short);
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
        drinkT += dt / 1.1;
        if (drinkT > .3) fill = clamp(1 - (drinkT - .3) / .35, 0, 1);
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
      /* 마실 때는 잔이 들려 기울었다가 돌아온다 */
      const k = Math.sin(Math.PI * clamp(drinkT, 0, 1)), rot = -k * 1.25, gh = Items.glassHeight(skin.id, s);
      Items.oval(c, gx + 4, G.ledge + 5, gh * .3, 4, '#00000040');
      c.translate(gx + k * s * .12, G.ledge + 4 - gh / 2 - k * s * .42 + inY); c.rotate(rot); c.scale(1 + k * .25, 1 + k * .25); c.translate(0, gh / 2);
      Items.glass(c, skin.id, s, fill, rot); c.restore();
      c.fillStyle = '#ffffffb0'; drops.forEach(p => { c.globalAlpha = (1 - p.t / .35) * G.fade; c.beginPath(); c.arc(p.x, p.y, 1.8, 0, 7); c.fill(); }); c.globalAlpha = 1;
    },
    object(c) {
      const p = pose(); c.save();
      if (tilt < .05 && G.fade === 1) Items.oval(c, bx + 6, G.ledge + 5, s * .19, 5, '#00000040');
      c.globalAlpha = ease(enter); c.translate(p.x, p.y); c.rotate(p.rot);
      Items.bottle(c, skin.id, s, 1 - poured, p.rot, me.phase !== 'fresh', clamp(spin * .035, -.3, .3)); c.restore();
    },
    front() {},
    center() { const p = pose(); return { x: p.x - Math.sin(p.rot) * s / 2, y: p.y + Math.cos(p.rot) * s / 2 }; }
  };
  function stop() { if (pouring) { pouring = false; Sound.pourEnd(); } }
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
