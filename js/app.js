/* 화면 껍데기: 탭, 버튼, 버리기 연출, 고르기 창, 영수증. 놀이 자체는 modes.js */
const $ = id => document.getElementById(id);

/* 캔버스 글씨도 웹폰트로 나오도록 쓰는 글자를 미리 불러온다(최대 4초만 기다림) */
const Fonts = { ready: Promise.resolve() };
if (document.fonts) {
  const text = [...new Set(JSON.stringify([ITEMS, TABS, SMOKES, DRINKS, PLACES, HINTS, PRIZES, PITY]) +
    '이제 좀 끊자 샤또 안마셔 X.O 말고 아버지 몰래 희망사항 다짐 골뱅이 닭발 어묵탕 계란말이 오돌뼈 홍합탕 꼼장어 시간 원 후불 얼음컵 ' +
    '방금 허공에 태우고 벌었습니다 천장까지 돌리고 안주도 비우고 수명 연장 장소 년월일 오전후 니코틴 타르 숙취 현질 0123456789,+%')].join('');
  const all = [['700', 'Gowun Batang'], ['600', 'IBM Plex Sans KR'], ['400', 'IBM Plex Sans KR']].map(([w, f]) => document.fonts.load(`${w} 20px "${f}"`, text));
  Fonts.ready = Promise.race([Promise.all(all).catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
}

(() => {
  const cv = $('view'), ctx = cv.getContext('2d'), { clamp } = Items;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode, stage = 'play';          // play -> toss -> done (G.stage 에도 같이 적는다)
  const setStage = s => { stage = G.stage = s; };
  let tossT = 0, thudded = false, early = false, binUp = 0, shake = 0, clock = 0, hintTimer = 0, cardUrl = '', cardFile = null;
  const tab = () => Store.get().tab;

  /* ---------- 화면 크기와 배경 ---------- */
  function layout() {
    const box = $('stage'), y0 = box.getBoundingClientRect().top, W = G.W = box.clientWidth, H = G.H = box.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    G.cx = W / 2; G.top = $('top').getBoundingClientRect().bottom - y0; G.ledge = $('bottom').getBoundingClientRect().top - y0 - 14;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Smoke.resize(W, H); for (const k in Modes) Modes[k].layout();
    Scene.resize(W, H, G.ledge, dpr); backdrop();
  }
  function backdrop() { G.place = Store.get().place; Scene.use(G.place); }

  /* ---------- 시선: 담배 탭에서만 고개를 돌려 둘러본다 ---------- */
  const cam = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, fine = matchMedia('(pointer: fine)').matches;
  let dragging = false, gyroAt = -9;
  const lookable = () => tab() === 'smoke' && stage === 'play' && !document.querySelector('dialog[open]');
  const turn = (dx, dy) => { aim.x = clamp(aim.x + dx, -1, 1); aim.y = clamp(aim.y + dy, -1, 1); };
  function look(dt) {
    let tx = 0, ty = 0;
    if (lookable()) {
      /* 손을 놓고 있으면 시선이 천천히 정면으로 돌아온다(마우스는 그대로 둔다) */
      if (!dragging && !fine) { const k = Math.exp(-dt * (clock - gyroAt < 1.5 ? .08 : .35)); aim.x *= k; aim.y *= k; }
      tx = aim.x + (calm ? 0 : Math.sin(clock * .23) * .035 + Math.sin(clock * .61) * .012);
      ty = aim.y + (calm ? 0 : Math.sin(clock * .31) * .05);
    } else { aim.x = aim.y = 0; }
    if (mode.pitch && stage === 'play') ty += mode.pitch();   // 술을 마실 때는 고개가 젖혀진다
    const nx = cam.x + (tx - cam.x) * Math.min(1, dt * 5), ny = cam.y + (ty - cam.y) * Math.min(1, dt * 5);
    Smoke.shift(-(nx - cam.x) * Scene.span * .7, -(ny - cam.y) * Scene.vspan * .7);   // 떠 있는 연기도 같이 밀린다
    cam.x = nx; cam.y = ny;
  }

  /* ---------- 글자와 버튼 ---------- */
  G.hint = (text, next) => {
    clearTimeout(hintTimer); $('hint').textContent = text;
    if (next) hintTimer = setTimeout(() => { $('hint').textContent = next; }, 1700);
  };
  G.started = () => mainBtn(TABS[tab()].early, true);
  G.ended = () => mainBtn(TABS[tab()].toss);
  G.toss = () => toss();
  function mainBtn(text, quiet) {
    const b = $('btnMain'); b.hidden = !text; b.classList.toggle('early', !!quiet); if (text) b.textContent = text;
    $('btnCard').hidden = $('btnMotion').hidden = true;
  }
  function labels() {
    const s = Store.get(), t = s.tab, sum = Store.sum(s.all);
    document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === t));
    $('btnSkin').hidden = t === 'game';
    if (t !== 'game') $('skinName').textContent = (t === 'smoke' ? SMOKES : DRINKS).find(x => x.id === s[t]).name;
    $('placeName').textContent = PLACES.find(p => p.id === s.place).name;
    $('stMoney').textContent = Card.won(sum.money); $('stLife').textContent = '+' + sum.life.toLocaleString('ko-KR') + '분';
    $('btnSound').textContent = s.sound ? '소리 켬' : '소리 끔';
    $('btnMove').hidden = !Motion.supported; $('btnMove').textContent = Motion.on ? '움직임 켬' : '움직임 끔';
  }

  /* ---------- 새로 꺼내기 / 버리기 ---------- */
  function fresh() {
    setStage('play'); G.fade = 1; $('say').hidden = true; mainBtn('');
    mode = Modes[tab()]; mode.start(); labels(); offer();
  }
  /* 움직임을 아직 안 켠 휴대폰에는 시작 전에 켜기 버튼을 보여준다 */
  function offer() {
    const m = HINTS[tab()].motion; $('btnMotion').hidden = !(m && Motion.supported && !Motion.on && stage === 'play' && mode.phase === 'fresh');
    if (m) $('btnMotion').textContent = m.ask;
  }
  function toss() {
    if (stage !== 'play' || mode.phase === 'fresh') return;
    mode.release(); early = mode.phase !== 'end'; setStage('toss'); tossT = 0; thudded = false;
    mode.leave(); mainBtn(''); G.hint('');
  }
  const subject = w => w + ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? '이' : '가');   // 받침에 맞는 조사
  function tossed() {
    setStage('done');
    const t = tab(), r = Store.toss(t, early), life = t === 'smoke' ? `, 수명 +${CONFIG.lifePerCigarette}분` : '';
    $('sayBefore').textContent = TABS[t].before; $('sayTail').textContent = r.text;
    $('sayGain').textContent = `방금 참아서 아낀 돈 ${Card.won(r.item.price)}${life}`;
    $('say').hidden = false; labels();
    G.hint(early ? TABS[t].earlyDone : TABS[t].done, r.opened.length ? `히든 스킨 ${subject(r.opened[0].name)} 열렸어요` : '');
    mainBtn(TABS[t].again, true); $('btnCard').hidden = false;
  }

  /* ---------- 매 프레임 ---------- */
  function update(dt) {
    clock += dt; if (stage !== 'done') mode.update(dt);
    look(dt);
    Smoke.step(dt); shake = Math.max(0, shake - dt * 3);
    if (stage === 'toss') {
      tossT += dt; G.fade = clamp(1 - tossT * 4, 0, .999);
      if (tossT > 1.25 && !thudded) { thudded = true; shake = calm ? 0 : 1; tab() === 'drink' ? Sound.clink() : Sound.thud(); buzz(30); }
      if (tossT > 1.6) tossed();
    }
    binUp = clamp(binUp + (stage === 'play' ? -dt / .3 : dt / .35), 0, 1);
  }
  function draw() {
    Scene.draw(ctx, calm ? 0 : clock, cam);
    const size = clamp((G.ledge - G.top) * .42, 90, 190), binY = G.ledge + 5;
    const atBin = paint => {   // 통은 난간 뒤에서 올라온다
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, G.W, binY + 12); ctx.clip();
      ctx.translate(G.cx + Math.sin(shake * 22) * shake * 5, binY + (1 - ease(binUp)) * size * 1.5); paint(); ctx.restore();
    };
    /* 시선을 돌리면 난간 위 물건도 난간과 같이 밀린다 */
    const ld = Scene.ledge; ctx.save(); ctx.translate(-Scene.span * ld * cam.x, -Scene.vspan * ld * cam.y);
    if (binUp > 0) atBin(() => Items.binBack(ctx, size));
    if (stage !== 'done') mode.back(ctx);

    let inFront = null;   // 던져 올리는 동안은 통 앞에, 떨어질 때는 통 속에 그린다
    if (stage === 'play') mode.object(ctx);
    else if (stage === 'toss') {
      const k = clamp((tossT - .25) / .85, 0, 1), q = 1 - k, a = mode.center(), sc = 1 - (1 - mode.scale) * ease(k * 1.3);
      const ey = binY - size * .4, cy = Math.min(a.y, binY - size) - (G.ledge - G.top) * .7;
      const x = q * q * a.x + (2 * q * k + k * k) * G.cx, y = q * q * a.y + 2 * q * k * cy + k * k * ey;
      const fly = () => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(k * Math.PI * (calm ? 1 : 3)); ctx.scale(sc, sc); ctx.translate(-a.x, -a.y);
        mode.object(ctx); ctx.restore();
      };
      if (k < .55) inFront = fly; else if (k < 1) fly();
    }
    if (binUp > 0) {
      const lid = stage === 'toss' ? ease((tossT - .2) / .3) * (1 - ease((tossT - 1.1) / .15)) : 0;
      atBin(() => Items.binFront(ctx, size, lid, TABS[tab()].bin));
    }
    if (inFront) inFront();
    ctx.restore();
    if (stage !== 'done') mode.front(ctx);
    Smoke.draw(ctx, G.W, G.H);
    if (stage === 'done') {   // 완성된 문장이 잘 읽히도록 위쪽을 어둡게
      const g = ctx.createLinearGradient(0, 0, 0, G.top + 230); g.addColorStop(0, '#0b1020c8'); g.addColorStop(.7, '#0b1020b8'); g.addColorStop(1, '#0b102000');
      ctx.fillStyle = g; ctx.fillRect(0, 0, G.W, G.top + 230);
    }
  }
  let last = 0;
  function frame(now) {
    /* 프레임이 느려도 실제 시간만큼 진행하도록 잘게 나눠 계산한다 */
    let dt = Math.min(.5, (now - last) / 1000 || 0); last = now;
    for (; dt > 0; dt -= .033) update(Math.min(dt, .033));
    draw(); requestAnimationFrame(frame);
  }

  /* ---------- 누르기 입력 ---------- */
  const isUi = e => e.target.closest && e.target.closest('button, a, dialog');
  let pointer = null;
  const press = () => { if (stage === 'play' && !document.querySelector('dialog[open]')) mode.press(); };
  const letGo = () => { pointer = null; if (stage === 'play') mode.release(); };
  addEventListener('pointerdown', e => {
    Sound.unlock();   // 브라우저는 손이 닿은 뒤에만 소리를 허락한다
    if (isUi(e) || e.button > 0 || pointer !== null) return;
    pointer = e.pointerId; press();
  });
  const up = e => { Sound.unlock(); if (e.pointerId === pointer) { dragging = false; letGo(); } };
  /* 누른 채로 밀면 둘러본다. 마우스는 누르지 않아도 움직이는 쪽을 본다 */
  let px = 0, py = 0;
  addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; }, true);
  addEventListener('pointermove', e => {
    if (!lookable()) return;
    if (e.pointerType === 'mouse') { aim.x = clamp((e.clientX / innerWidth - .5) * 1.7, -1, 1); aim.y = clamp((e.clientY / innerHeight - .5) * 1.1, -1, 1); return; }
    if (e.pointerId !== pointer) return;
    dragging = true; turn(-(e.clientX - px) / (G.W * .55), -(e.clientY - py) / (G.H * .5)); px = e.clientX; py = e.clientY;
  });
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('contextmenu', e => { if (e.target.id !== 'cardImg') e.preventDefault(); });   // 카드 이미지는 길게 눌러 저장할 수 있게 둔다
  addEventListener('keydown', e => { if (e.code === 'Space' && !isUi(e)) { e.preventDefault(); Sound.unlock(); if (!e.repeat) press(); } });
  addEventListener('keyup', e => { if (e.code === 'Space' && !isUi(e)) letGo(); });
  addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); Sound.pause(document.hidden); });
  addEventListener('resize', layout);

  /* 버튼에 포커스가 남으면 스페이스바가 버튼을 다시 누르므로 바로 뗀다 */
  const on = (id, fn) => $(id).addEventListener('click', () => { $(id).blur(); fn(); });
  on('btnMain', () => stage === 'done' ? fresh() : toss());
  on('btnSound', () => { Store.set({ sound: !Store.get().sound }); Sound.set(Store.get().sound); labels(); });

  /* ---------- 기울이기와 흔들기 ---------- */
  const playing = () => stage === 'play' && !document.querySelector('dialog[open]');
  for (const [from, to] of [['tilt', 'tilt'], ['flick', 'flick'], ['shake', 'snuff']]) Motion[from] = v => { if (playing() && mode[to]) mode[to](v); };
  Motion.look = (lr, ud) => { if (lookable()) { gyroAt = clock; turn(lr / 35, -ud / 28); } };
  const moved = text => { labels(); offer(); if (stage === 'play' && mode.phase === 'fresh') { mode.start(); offer(); } if (text) G.hint(text, stage === 'play' && mode.phase === 'fresh' ? HINTS[tab()].fresh : ''); };
  Motion.lost = () => { Store.set({ motion: false }); moved('여기서는 움직임을 못 읽어요'); };
  async function moveOn() {
    const ok = await Motion.start() === 'on'; Store.set({ motion: ok }); moved(ok ? '' : '움직임 허용이 꺼져 있어요');
  }
  on('btnMotion', moveOn);
  on('btnMove', () => { if (!Motion.on) return moveOn(); mode.leave(); Motion.stop(); Store.set({ motion: false }); moved(); });

  document.querySelectorAll('.nb').forEach(a => a.addEventListener('click', () => a.blur()));
  document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => {
    b.blur(); if (stage === 'toss' || b.dataset.tab === tab()) return;
    mode.release(); mode.leave(); Smoke.clear(); Store.set({ tab: b.dataset.tab }); fresh();
  }));
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('.close')) d.close(); }));

  /* ---------- 고르기 창 (스킨, 장소) ---------- */
  function pick(title, list, current, thumb, choose) {
    $('pickTitle').textContent = title;
    $('pickList').replaceChildren(...list.map(x => {
      const b = document.createElement('button'), c = document.createElement('canvas'), n = document.createElement('b'), d = document.createElement('span');
      const ok = Store.unlocked(x), k = c.getContext('2d');
      c.width = 220; c.height = 260; k.scale(2, 2); thumb(k, x);
      if (!ok) { k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1; k.globalCompositeOperation = 'source-in'; k.fillStyle = '#1c2238'; k.fillRect(0, 0, 220, 260); }
      b.type = 'button'; b.disabled = !ok; b.setAttribute('aria-pressed', x.id === current);
      n.textContent = ok ? x.name : '히든 스킨'; d.textContent = ok ? x.desc : x.how;
      b.append(c, n, d); b.addEventListener('click', () => { $('dlgPick').close(); choose(x.id); });
      return b;
    }));
    $('dlgPick').showModal();
  }
  on('btnSkin', () => {
    if (stage === 'toss') return;
    const t = tab();
    pick(t === 'smoke' ? '무엇을 끊을까요' : '무엇을 비울까요', t === 'smoke' ? SMOKES : DRINKS, Store.get()[t], (c, x) => {
      if (t === 'smoke') { c.translate(48, 122); c.rotate(.13); Items.smoke(c, x.id, { len: x.id === 'vape' ? 101 : 112, full: 112, ash: 0, heat: 0, lit: false, level: 1 }); }
      else { c.translate(40, 14); Items.bottle(c, x.id, 108, 1, 0, false); c.translate(45, 109); Items.glass(c, x.id, 108, 1); }
    }, id => { mode.release(); mode.leave(); Store.set({ [t]: id }); fresh(); });
  });
  on('btnPlace', () => pick('어디서 끊을까요', PLACES, Store.get().place,
    (c, x) => { c.scale(110 / 375, 110 / 375); Places.paint(x.id, c, 375, 443, 400); },
    id => { Store.set({ place: id }); Sound.place(id); Sound.unlock(); backdrop(); labels(); }));

  /* ---------- 영수증 ---------- */
  const li = (cls, ...kids) => { const e = document.createElement('li'); if (cls) e.className = cls; e.append(...kids); return e; };
  const row = (a, b, cls) => { const v = document.createElement('b'); v.textContent = b; return li(cls, a, v); };
  const hours = m => m >= 60 ? `+${Math.floor(m / 60)}시간 ${m % 60}분` : `+${m}분`;
  on('btnReceipt', () => {
    const s = Store.get(), day = Store.sum(s.today), all = Store.sum(s.all), t = TABS[tab()];
    $('rcDate').textContent = new Date().toLocaleString('ko-KR', { dateStyle: 'long', timeStyle: 'short' });
    const lines = r => r.rows.map(i => row(`${i.name} ${i.n}${i.unit}`, Card.won(i.money)));
    $('rcToday').replaceChildren(...(day.rows.length ? lines(day) : [li('', '오늘은 아직 안 버렸어요')]),
      row('오늘 아낀 돈', Card.won(day.money), 'sum'), row('오늘 늘어난 수명', hours(day.life), 'sum'));
    $('rcAll').replaceChildren(row('누적 아낀 돈', Card.won(all.money), 'sum'), row('누적 늘어난 수명', hours(all.life), 'sum'));
    const got = Object.keys(TABS).flatMap(k => s.seen[k].map(i => `${TABS[k].before} ${TABS[k].endings[i]}`));
    $('rcSeen').textContent = `모은 뒷말 ${got.length}/${Object.values(TABS).reduce((n, x) => n + x.endings.length, 0)}`;
    $('rcLines').replaceChildren(...(got.length ? got : ['버릴 때마다 하나씩 모여요']).map(x => li('', x)));
    const none = !Store.sum(s.today, tab()).rows.length;
    $('btnCard2').disabled = none; $('btnCard2').textContent = none ? `${t.label} 하나 버리면 카드가 나와요` : `${t.label} 인증 카드 만들기`;
    $('dlgReceipt').showModal();
  });

  /* ---------- 인증 카드 ---------- */
  async function showCard() {
    $('dlgReceipt').close(); cardFile = await Card.make(tab());
    URL.revokeObjectURL(cardUrl); cardUrl = URL.createObjectURL(cardFile);
    $('cardImg').src = cardUrl; $('btnSave').href = cardUrl;
    $('btnShare').hidden = !(navigator.canShare && navigator.canShare({ files: [cardFile] }));
    if (!$('dlgCard').open) $('dlgCard').showModal();
  }
  on('btnCard', showCard); on('btnCard2', showCard);
  on('btnShare', () => navigator.share({ files: [cardFile] }).catch(() => {}));   // 공유 창을 그냥 닫은 경우

  Sound.setup(Store.get().sound, Store.get().place);
  layout(); fresh(); requestAnimationFrame(frame);
  /* 지난번에 켜 둔 사람은 이어서 쓴다. 아이폰은 누르지 않으면 허락을 못 받으므로 조용히 넘어가고 켜기 버튼이 남는다 */
  if (Motion.supported && Store.get().motion) Motion.start().then(r => { if (r === 'on') moved(); });
  Fonts.ready.then(layout);
})();
