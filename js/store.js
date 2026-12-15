/* 기록과 설정은 이 브라우저(localStorage)에만 저장합니다. */
const Store = (() => {
  const KEY = 'ije-jom-kkeunja.v2';
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const s = {
    day: dayKey(), today: {}, all: {}, early: 0, seen: { drink: [], smoke: [], game: [] },
    sound: true, motion: false, tab: 'smoke', smoke: 'basic', drink: 'soju', place: 'roof'
  };
  /* 저장된 값은 아는 품목과 아는 이름만 골라 받는다 */
  const counts = o => Object.fromEntries(Object.keys(ITEMS).filter(k => o && Number(o[k]) > 0).map(k => [k, Math.floor(Number(o[k]))]));
  const known = (list, id, def) => list.some(x => x.id === id) ? id : def;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && typeof raw === 'object') {
      s.day = String(raw.day); s.today = counts(raw.today); s.all = counts(raw.all); s.early = Number(raw.early) || 0;
      for (const t in s.seen) {
        const a = raw.seen && raw.seen[t];
        if (Array.isArray(a)) s.seen[t] = [...new Set(a)].filter(i => Number.isInteger(i) && TABS[t].endings[i]);
      }
      s.sound = raw.sound !== false; s.motion = raw.motion === true;
      if (Object.hasOwn(TABS, raw.tab)) s.tab = raw.tab;
      s.smoke = known(SMOKES, raw.smoke, 'basic'); s.drink = known(DRINKS, raw.drink, 'soju'); s.place = known(PLACES, raw.place, 'roof');
    }
  } catch (e) { /* 저장소를 못 쓰는 환경이면 기록 없이 동작 */ }

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 위와 같음 */ } };
  const roll = () => { if (s.day !== dayKey()) { s.day = dayKey(); s.today = {}; } };
  const itemKey = tab => tab === 'drink' ? 'drink:' + s.drink : tab;

  return {
    get() { roll(); return s; },
    set(patch) { Object.assign(s, patch); save(); },
    itemKey,
    unlocked: skin => !skin.unlock || skin.unlock(s),
    /* 품목별 개수 -> 아낀 돈과 수명. tab 을 주면 그 탭 것만 */
    sum(items, tab) {
      const rows = Object.keys(ITEMS).filter(k => items[k] && (!tab || k.split(':')[0] === tab))
        .map(k => ({ ...ITEMS[k], key: k, n: items[k], money: items[k] * ITEMS[k].price }));
      return { rows, money: rows.reduce((a, r) => a + r.money, 0), life: tab && tab !== 'smoke' ? 0 : (items.smoke || 0) * CONFIG.lifePerCigarette };
    },
    /* 하나 버림: 기록하고, 아직 못 본 뒷말부터 뽑아 돌려준다 */
    toss(tab, early) {
      roll();
      const before = SMOKES.filter(this.unlocked), k = itemKey(tab);
      s.today[k] = (s.today[k] || 0) + 1; s.all[k] = (s.all[k] || 0) + 1;
      if (early && tab === 'smoke') s.early++;
      const list = TABS[tab].endings, all = list.map((_, i) => i), unseen = all.filter(i => !s.seen[tab].includes(i));
      const pool = unseen.length ? unseen : all, pick = pool[Math.floor(Math.random() * pool.length)];
      if (unseen.length) s.seen[tab].push(pick);
      save();
      return { text: list[pick], item: ITEMS[k], opened: SMOKES.filter(x => this.unlocked(x) && !before.includes(x)) };
    }
  };
})();
