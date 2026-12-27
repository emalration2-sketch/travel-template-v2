const { test, expect } = require('./support/fixtures');

// 여행 화면을 읽기 쉽게: 줄 사이를 띄우고, 시각·할 일·메모·돈을 굵기와 색으로 나눈다
const ex = (id, name, amount, by) => ({ id, name, amount, currency: '엔', note: '', ...(by ? { by } : {}) });
const it = (id, time, place, memo = '', expenses = []) => ({ id, time, place, memo, expenses });
const TRIP = { title: '교토 벚꽃 여행', travelers: ['나', '지우'], attachments: [], links: [{ id: 'l1', label: '숙소', url: 'https://example.com' }, { id: 'l2', label: '기차', url: 'https://example.com' }],
  notes: [{ id: 'n1', title: '챙길 것', mode: 'checklist', content: '', items: [{ id: 'c1', text: '여권', done: false }, { id: 'c2', text: '어댑터', done: false }] }, { id: 'n2', title: '숙소', mode: 'text', content: '체크인 15시\n역에서 8분', items: [] }],
  days: ['2027-04-03', '2027-04-04'].map((date, i) => ({ id: 'd' + (i + 1), date, label: '도착', items: [it('a' + i, '09:00', '간사이 공항', '하루카로 교토역까지', [ex('e' + i, '하루카', 10800, '나'), ex('f' + i, '점심', 1200, '지우')]), it('b' + i, '12:30', '니시키 시장', '고로케'), it('c' + i, '16:00', '후시미 이나리', '')] })) };
async function open(page, theme = 'a') {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-27T12:00:00+09:00'));
  await page.goto('/');
  await page.evaluate(([T, theme]) => { window.__test.seed('users/u1', { avatarId: 'default', theme, tripOrder: ['t1', 't2'] }); [['t1', '교토'], ['t2', '제주']].forEach(([id, title]) => window.__test.seedTrip(id, { title: id === 't1' ? T.title : title, startDate: '2027-04-03', endDate: '2027-04-04', dayCount: 2, data: JSON.stringify(T) })); }, [TRIP, theme]);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
  await page.evaluate(async () => { await openTrip('t1'); setMode('view'); });
}
const st = (page, s) => page.locator(s).first().evaluate(e => { const c = getComputedStyle(e); return { color: c.color, weight: +c.fontWeight, size: parseFloat(c.fontSize), line: parseFloat(c.lineHeight) / parseFloat(c.fontSize), bg: c.backgroundColor }; });
const gap = (page, a, b) => page.evaluate(([a, b]) => { const r = (s, k) => { const e = document.querySelector(s), g = document.createRange(); g.selectNodeContents(e); const x = g.getBoundingClientRect(); return x.height ? x[k] : e.getBoundingClientRect()[k]; }; return r(b, 'top') - r(a, 'bottom'); }, [a, b]);

test('일정: 시각은 강조색, 할 일은 굵게, 메모는 옅게, 돈은 다른 색 칸으로 나뉜다', async ({ page }) => {
  await open(page);
  const [time, place, memo, money] = [await st(page, '.tl-time-view'), await st(page, '.tl-place'), await st(page, '.tl-memo-view'), await st(page, '.exp-line.has')];
  expect(new Set([time.color, place.color, memo.color, money.color]).size).toBe(4);
  expect(place.weight).toBeGreaterThanOrEqual(600); expect(memo.weight).toBeLessThanOrEqual(400);
  expect(place.size).toBeGreaterThan(memo.size);
  expect(memo.line).toBeGreaterThanOrEqual(1.6);
  expect(money.bg).not.toBe('rgba(0, 0, 0, 0)');
});

test('일정: 할 일과 할 일 사이가 메모와 할 일 사이보다 뚜렷이 넓고, 날짜 줄은 옅은 띠 위에 있다', async ({ page }) => {
  await open(page);
  const inside = await gap(page, '#day-d1 .tl-item[data-item-id="b0"] .tl-place', '#day-d1 .tl-item[data-item-id="b0"] .tl-memo-view');
  const between = await gap(page, '#day-d1 .tl-item[data-item-id="b0"] .tl-memo-view', '#day-d1 .tl-item[data-item-id="c0"] .tl-place');
  expect(between).toBeGreaterThanOrEqual(20); expect(between).toBeGreaterThan(inside * 2);
  expect((await st(page, '.day-head')).bg).not.toBe('rgba(0, 0, 0, 0)');
  expect((await st(page, '.day-date-view')).weight).toBeGreaterThanOrEqual(600);
});

test('메모·지출·자료: 줄마다 숨 쉴 틈이 있고, 제목은 굵고, 금액은 돈 색이다', async ({ page }) => {
  await open(page);
  await page.evaluate(() => showEditorTab('notes'));
  expect((await st(page, '.note-title')).weight).toBeGreaterThanOrEqual(600);
  expect((await st(page, '.note-content-view:not(:empty)')).line).toBeGreaterThanOrEqual(1.7);
  expect((await page.locator('.chk-row').first().boundingBox()).height).toBeGreaterThanOrEqual(42);
  const money = await (async () => { await page.evaluate(() => showEditorTab('schedule')); return (await st(page, '.exp-line.has')).color; })();
  await page.evaluate(() => showEditorTab('expense'));
  expect((await st(page, '.exp-amt')).color).toBe(money);
  expect((await st(page, '.exp-what > span')).weight).toBeGreaterThanOrEqual(500);
  expect((await page.locator('.exp-row').first().boundingBox()).height).toBeGreaterThanOrEqual(66);
  expect((await st(page, '.exp-by')).bg, '낸 사람은 작은 칸으로').not.toBe('rgba(0, 0, 0, 0)');
  await page.evaluate(() => showEditorTab('materials'));
  expect((await page.locator('.link-btn').first().boundingBox()).height).toBeGreaterThanOrEqual(66);
  expect((await st(page, '.link-btn span')).weight).toBeGreaterThanOrEqual(500);
});

test('목록: 제목은 굵고, 남은 날은 강조색이며, 줄 사이가 넉넉하다', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { showScreen('mypage'); showHomeTab('trips'); });
  const row = '.mp-card:not(.next) ';
  const [title, dates, left] = [await st(page, row + '.mp-title'), await st(page, row + '.mp-dates'), await st(page, row + '.mp-left b')];
  expect(title.weight).toBeGreaterThanOrEqual(600); expect(dates.line).toBeGreaterThanOrEqual(1.55);
  expect(new Set([title.color, dates.color, left.color]).size).toBe(3);
  expect((await page.locator('.mp-card:not(.next)').first().boundingBox()).height).toBeGreaterThanOrEqual(104);
});

test('다섯 테마 모두에서 나눈 색이 바탕 위에서 잘 읽힌다', async ({ page }) => {
  for (const th of ['a', 'b', 'c', 'd', 'e']) {
    await open(page, th);
    const low = await page.evaluate(() => {
      const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const rgb = (...layers) => { c.clearRect(0, 0, 1, 1); layers.forEach(x => { c.fillStyle = x; c.fillRect(0, 0, 1, 1); }); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); };
      const lum = v => v.map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((n, x, i) => n + x * [.2126, .7152, .0722][i], 0);
      const back = e => { const out = []; for (; e; e = e.parentElement) out.unshift(getComputedStyle(e).backgroundColor); return out; };
      const seen = [];
      for (const v of ['schedule', 'notes', 'expense', 'materials']) { showEditorTab(v);
        for (const s of ['.tl-time-view', '.tl-place', '.tl-memo-view', '.exp-line.has', '.day-index', '.day-date-view', '.day-label', '.note-title', '.note-content-view', '.exp-amt', '.exp-daysum', '.exp-by', '.exp-what small', '.link-btn small', '.settle-list b']) {
          const e = [...document.querySelectorAll('#editView-' + v + ' ' + s)].find(x => x.offsetParent && (x.textContent || x.value).trim()); if (!e) continue;
          const a = lum(rgb(...back(e), getComputedStyle(e).color)), b = lum(rgb(...back(e))), r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (r < 4.5) seen.push(s + ' ' + r.toFixed(2)); } }
      return seen;
    });
    expect(low, th).toEqual([]);
  }
});

test('PDF 에서는 날짜 줄이 다른 줄과 같은 너비로 찍힌다', async ({ page }) => {
  await open(page);
  const w = await page.evaluate(() => { document.getElementById('printArea').classList.add('pdf-export'); return ['#day-d1 .day-head', '#day-d1 .tl-item'].map(s => document.querySelector(s).getBoundingClientRect().width); });
  expect(w[0]).toBe(w[1]);
});

test('보내는 일정표도 시각과 돈이 색으로 나뉘고 할 일이 굵다', async ({ page }) => {
  await open(page);
  const html = await page.evaluate(() => buildStaticGuideHTML(state, {}, ''));
  await page.setContent(html);
  const [time, place, memo, money] = [await st(page, '.s-time'), await st(page, '.s-place'), await st(page, '.s-memo'), await st(page, '.s-exp')];
  expect(new Set([time.color, place.color, memo.color, money.color]).size).toBe(4);
  expect(place.weight).toBeGreaterThanOrEqual(600); expect(memo.line).toBeGreaterThanOrEqual(1.6);
});
