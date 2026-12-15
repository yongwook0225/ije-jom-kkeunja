/* 인스타 스토리 크기(1080x1920) 인증 카드 */
const Card = (() => {
  const W = 375, H = 667, K = 1080 / W, SERIF = '"Gowun Batang", serif', SANS = '"IBM Plex Sans KR", sans-serif';
  const won = n => Math.round(n).toLocaleString('ko-KR') + '원';

  /* 오늘 기록으로 큰 글씨 문구를 만든다: [앞줄들, 금액, 뒷줄] */
  function words(tab, sum) {
    const n = sum.rows.reduce((a, r) => a + r.n, 0), one = sum.rows.length === 1 ? sum.rows[0].name : '술';
    if (tab === 'smoke') return [['방금 허공에', `담배 ${n}개비 태우고`], won(sum.money), '벌었습니다'];
    if (tab === 'drink') return [['방금 안주도 없이', `${one} ${n}병 비우고`], won(sum.money), '벌었습니다'];
    return [['방금 현질 한 푼 없이', `10연차 ${n}번 돌리고`], won(sum.money), '벌었습니다'];
  }

  function draw(tab) {
    const st = Store.get(), sum = Store.sum(st.today, tab), place = PLACES.find(p => p.id === st.place), d = new Date();
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
    const c = cv.getContext('2d'); c.scale(K, K);
    const L = 566; Places.paint(st.place, c, W, H, L);
    c.fillStyle = '#0b102033'; c.fillRect(0, 0, W, H);

    /* 영수증 종이 */
    const [lines, money, tail] = words(tab, sum), rows = sum.rows.map(r => [`${r.name} ${r.n}${r.unit}`, won(r.money)]);
    if (sum.life) rows.push(['수명 연장', `+${sum.life}분`]);
    rows.push(['장소', place.name]);
    const x = 40, y = 92, w = W - 80, h = 292 + rows.length * 25;
    c.save(); c.translate(W / 2, y + h / 2); c.rotate(-.022); c.translate(-W / 2, -(y + h / 2));
    const paper = () => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h); for (let i = 0, n = 20, q = w / n; i < n; i++) { c.lineTo(x + w - q * (i + .5), y + h + 8); c.lineTo(x + w - q * (i + 1), y + h); } c.closePath(); };
    c.save(); c.translate(5, 8); paper(); c.fillStyle = '#05081455'; c.fill(); c.restore();
    paper(); c.fillStyle = '#fffaf0'; c.fill();
    const ink = '#1c2238', mid = W / 2; c.fillStyle = ink; c.textAlign = 'center';
    c.font = '700 19px ' + SERIF; c.fillText('이제 좀 끊자', mid, y + 34);
    c.font = '400 11.5px ' + SANS; c.fillStyle = '#6b6f80'; c.fillText(d.toLocaleString('ko-KR', { dateStyle: 'long', timeStyle: 'short' }), mid, y + 52);
    const dash = yy => { c.strokeStyle = '#1c223859'; c.lineWidth = 1; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(x + 20, yy); c.lineTo(x + w - 20, yy); c.stroke(); c.setLineDash([]); };
    dash(y + 66);
    c.fillStyle = ink; c.font = '700 25px ' + SERIF; lines.forEach((t, i) => c.fillText(t, mid, y + 104 + i * 34));
    const fit = (t, size, max) => { c.font = `700 ${size}px ${SERIF}`; const m = c.measureText(t).width; if (m > max) c.font = `700 ${size * max / m}px ${SERIF}`; };
    c.fillStyle = '#d9432c'; fit(money, 50, w - 40); c.fillText(money, mid, y + 192);
    c.fillStyle = ink; c.font = '700 25px ' + SERIF; c.fillText(tail, mid, y + 228);
    dash(y + 250); c.font = '400 14px ' + SANS;
    rows.forEach(([a, b], i) => { const yy = y + 277 + i * 25; c.textAlign = 'left'; c.fillText(a, x + 22, yy); c.textAlign = 'right'; c.fillText(b, x + w - 22, yy); });
    c.restore();

    /* 난간 위의 흔적 */
    c.save();
    if (tab === 'smoke') {
      c.translate(W - 52, L - 7); c.rotate(-1.36);
      const id = st.smoke; Items.smoke(c, id, { len: id === 'vape' ? 120 : 62, full: id === 'vape' ? 110 : 160, ash: 2, heat: .15, lit: true, level: .1 });
    } else if (tab === 'drink') { const s = 112; c.translate(W - 62, L + 5 - s); Items.bottle(c, st.drink, s, 0, 0, true); }
    else { c.translate(W - 62, L + 5); Items.machine(c, 118, 0, .6, 0); }
    c.restore();
    c.textAlign = 'center'; c.fillStyle = '#fff8ec'; c.font = '600 15px ' + SANS;
    c.fillText(tab === 'smoke' ? '니코틴 0mg, 타르 0mg' : tab === 'drink' ? '알코올 0.0도, 숙취 0회' : '현질 0원, 꽝 0%', mid, L + 44);
    return cv;
  }
  return {
    won,
    async make(tab) {
      await Fonts.ready;
      const cv = draw(tab), blob = await new Promise(r => cv.toBlob(r, 'image/png'));
      return new File([blob], 'ije-jom-kkeunja.png', { type: 'image/png' });
    }
  };
})();
