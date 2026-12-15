/* 소리 파일 없이 WebAudio 로 만든 효과음과 장소별 환경음 */
const Sound = (() => {
  let ac, noise, on = true, hiss = null, pour = null, crackleT = 0, amb = null, place = 'roof';

  function init() {
    if (!on) return false;
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return false;
      ac = new C();
      noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }
  /* 계속 흐르는 노이즈 한 줄기: 필터를 지나 gain 으로 나간다 */
  function stream(type, freq, q, gain, out) {
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noise; src.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain;
    src.connect(f).connect(g).connect(out || ac.destination); src.start(0, Math.random() * 3);
    return { src, f, g };
  }
  function burst(type, freq, q, peak, attack, dur, delay = 0, out) {
    if (!init()) return null;
    const t = ac.currentTime + delay, s = stream(type, freq, q, 0, out);
    s.g.gain.setValueAtTime(0.0001, t);
    s.g.gain.exponentialRampToValueAtTime(peak, t + attack);
    s.g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.src.stop(t + dur + .05);
    return s.g;
  }
  function tone(from, to, peak, dur, delay = 0, type = 'sine', out) {
    if (!init()) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out || ac.destination); o.start(t); o.stop(t + dur + .05);
  }
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- 환경음 ---------- */
  const AMB = {
    roof(a) {
      const w = stream('lowpass', 420, 1.2, .22, a.out), h = stream('bandpass', 1100, 2.5, .02, a.out);
      a.nodes.push(w, h);
      a.every(900, 2600, () => {   // 바람이 세졌다 약해졌다
        const t = ac.currentTime, k = Math.random();
        w.g.gain.setTargetAtTime(.1 + k * .3, t, .8); w.f.frequency.setTargetAtTime(260 + k * 420, t, .8);
        h.g.gain.setTargetAtTime(k * .05, t, .7); h.f.frequency.setTargetAtTime(800 + k * 700, t, .9);
      });
    },
    store(a) {
      a.nodes.push(stream('highpass', 2600, .4, .045, a.out), stream('bandpass', 700, .5, .06, a.out));
      a.every(40, 190, () => tone(rnd(900, 2400), rnd(500, 900), rnd(.004, .022), .05, 0, 'sine', a.out));   // 차양에 떨어지는 빗방울
    },
    bar(a) {
      [320, 480, 690, 950].forEach(f => {   // 여러 명이 떠드는 웅성거림
        const v = stream('bandpass', f, 5, .05, a.out); a.nodes.push(v);
        a.every(90, 320, () => { v.g.gain.setTargetAtTime(rnd(.01, .17), ac.currentTime, .06); v.f.frequency.setTargetAtTime(f * rnd(.8, 1.3), ac.currentTime, .08); });
      });
      a.every(2500, 7000, () => { const f = rnd(2100, 2900); tone(f, f * .995, .035, .5, 0, 'sine', a.out); tone(f * 1.51, f * 1.5, .02, .35, .01, 'sine', a.out); });
    },
    pc(a) {
      a.nodes.push(stream('lowpass', 220, .8, .14, a.out));
      a.every(50, 260, () => burst('bandpass', rnd(1600, 3400), 2, rnd(.015, .06), .002, .03, 0, a.out));   // 키보드
      a.every(1400, 5000, () => { burst('highpass', 3000, 1, .05, .001, .015, 0, a.out); burst('highpass', 2600, 1, .04, .001, .015, .09, a.out); });   // 마우스 더블클릭
    }
  };
  function stopAmb() {
    if (!amb) return;
    const a = amb; amb = null; a.dead = true; a.timers.forEach(clearTimeout);
    a.out.gain.setTargetAtTime(0, ac.currentTime, .15);
    setTimeout(() => { a.nodes.forEach(n => n.src.stop()); a.out.disconnect(); }, 900);
  }
  function startAmb() {
    if (amb || !init()) return;
    const a = { out: ac.createGain(), nodes: [], timers: new Set(), dead: false };
    a.every = (lo, hi, fn) => {
      const loop = () => {
        if (a.dead) return;
        fn(); const id = setTimeout(() => { a.timers.delete(id); loop(); }, rnd(lo, hi)); a.timers.add(id);
      };
      loop();
    };
    a.out.gain.value = 0; a.out.connect(ac.destination); a.out.gain.setTargetAtTime(.55, ac.currentTime, .6);
    amb = a; AMB[place](a);
  }

  /* ---------- 누르는 동안 이어지는 소리 ---------- */
  function inhaleEnd() {
    clearTimeout(crackleT);
    if (hiss) { hiss.gain.cancelScheduledValues(ac.currentTime); hiss.gain.setTargetAtTime(0, ac.currentTime, .05); hiss = null; }
  }
  function crackle() {
    burst('bandpass', rnd(2500, 7000), 3, rnd(.03, .12), .002, rnd(.02, .05));
    crackleT = setTimeout(crackle, rnd(30, 190));
  }
  function pourEnd() {
    if (!pour) return;
    const p = pour; pour = null; clearTimeout(p.timer);
    p.s.g.gain.setTargetAtTime(0, ac.currentTime, .04); p.s.src.stop(ac.currentTime + .4);
  }

  return {
    /* 첫 화면에서 저장된 설정만 받아둔다. 소리는 unlock 때 시작 */
    setup(v, id) { on = v; place = id; },
    set(v) {
      on = v;
      if (v) startAmb(); else { inhaleEnd(); pourEnd(); stopAmb(); }
    },
    /* 브라우저는 첫 터치 뒤에만 소리를 허락한다 */
    unlock() { if (init()) startAmb(); },
    pause(hidden) { if (ac && on) hidden ? ac.suspend() : ac.resume(); },
    place(id) { place = id; if (amb) { stopAmb(); startAmb(); } },

    light() { burst('highpass', 3500, 1, .22, .003, .06); burst('lowpass', 900, 1, .2, .05, .5, .07); },
    snuff() { burst('highpass', 2800, .8, .2, .01, .55); },
    beep() { tone(880, 880, .05, .08); tone(1320, 1320, .05, .1, .09); },
    inhaleStart(dry) {
      inhaleEnd();
      hiss = burst('bandpass', dry ? 700 : 1500, dry ? 1.4 : .7, dry ? .09 : .035, .4, CONFIG.lungSeconds + 2);
      if (!dry) crackle();
    },
    inhaleEnd,
    exhale(sec) { burst('lowpass', 750, .6, .12, .15, sec + .5); },

    uncap() { burst('highpass', 2600, 1, .25, .002, .05); tone(300, 120, .2, .09); },
    /* 잔이 찰수록 음이 올라간다 */
    pourStart() {
      if (pour || !init()) return;
      const p = pour = { s: stream('bandpass', 900, 1.6, 0), fill: 0, timer: 0 };
      p.s.g.gain.setTargetAtTime(.11, ac.currentTime, .05);
      const glug = () => { const f = 420 + p.fill * 900; tone(f * rnd(.8, 1.1), f * rnd(1.3, 1.7), rnd(.02, .06), .07); p.timer = setTimeout(glug, rnd(45, 120)); };
      glug();
    },
    pourFill(k) { if (pour) { pour.fill = k; pour.s.f.frequency.setTargetAtTime(800 + k * 1600, ac.currentTime, .05); } },
    pourEnd,
    gulp() { [0, .2, .4].forEach(d => tone(190, 85, .3, .12, d)); },

    ratchet() { burst('bandpass', 2100, 4, .16, .002, .03); },
    drop() { tone(260, 140, .25, .1); tone(340, 190, .16, .08, .13); tone(400, 240, .1, .07, .22); },
    prize(rank) { (rank === 'SSR' ? [523, 659, 784, 1047] : rank === 'SR' ? [523, 784] : [392]).forEach((f, i) => tone(f, f, .09, .22, i * .09, 'triangle')); },
    thud() { burst('lowpass', 170, 2, .9, .004, .25); burst('bandpass', 1900, 9, .2, .002, .35); },
    clink() { tone(2400, 2390, .12, .5); tone(3610, 3600, .06, .35); burst('lowpass', 170, 2, .6, .004, .2); }
  };
})();
