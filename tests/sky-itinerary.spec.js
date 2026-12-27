const { test, expect } = require('./support/fixtures');

const it = (id, time, place, memo = '') => ({ id, time, place, memo, expenses: [] });
const TRIP = { title: '교토 벚꽃 여행', travelers: ['나'], notes: [], links: [], attachments: [], days: [
  { id: 'd1', date: '2027-04-03', label: '도착', items: [it('i1', '12:40', '간사이 공항'), it('i2', '16:30', '후시미 이나리'), it('i3', '19:30', '폰토초 저녁')] },
  { id: 'd2', date: '2027-04-04', label: '', items: [it('i4', '06:30', '기요미즈데라'), it('i5', '', '산책')] }] };
async function open(page, bag) {
  await page.goto('/');
  await page.evaluate(([trip, bag]) => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: ['t1'] });
    window.__test.seed('users/u1/trips/t1', { data: JSON.stringify(trip), title: trip.title, dayCount: 2 });
    if (bag) window.__test.seed('users/u1/daily/bag', bag);
  }, [TRIP, bag]);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '김', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
  await page.evaluate(async () => { await openTrip('t1'); setMode('view'); });
}

test('일정 글 뒤는 테마의 종이색 한 가지다. 색 띠도 구름도 깔지 않는다', async ({ page }) => {
  await open(page);
  for (const th of ['a', 'b', 'c', 'd', 'e']) {
    const r = await page.evaluate(th => {
      applyTheme(th);
      const probe = document.body.appendChild(document.createElement('i')); probe.style.cssText = 'color:var(--ink);background:var(--paper)';
      const want = getComputedStyle(probe).color, paper = getComputedStyle(probe).backgroundColor; probe.remove();
      const bad = [];
      document.querySelectorAll('.day-head, .tl-item, .tl, .day-card, #daysContainer, .sched-end').forEach(el => {
        const c = getComputedStyle(el);
        if (c.backgroundImage !== 'none' || !['rgba(0, 0, 0, 0)', paper].includes(c.backgroundColor)) bad.push(el.className || el.id);
      });
      if (getComputedStyle(document.getElementById('daysContainer'), '::before').content !== 'none') bad.push('구름');
      if (getComputedStyle(document.getElementById('editView-schedule')).backgroundColor !== paper) bad.push('바탕');
      return { bad, ink: [...document.querySelectorAll('.tl-place, .tl-time-view, .day-date-view')].every(el => getComputedStyle(el).color === want) };
    }, th);
    expect(r, th).toEqual({ bad: [], ink: true });
  }
});

test('하늘색은 왼쪽의 가는 띠로만 흐르고, 해 지는 시각은 적지 않는다', async ({ page }) => {
  await open(page);
  const rows = await page.locator('#day-d1 .tl > *').evaluateAll(els => els.map(e => [e.className.split(' ')[0], (e.querySelector('.tl-time-view, span:not(.row-arrows)') || e).textContent.trim().slice(0, 5)]));
  expect(rows.map(r => r[0])).toEqual(['tl-item', 'tl-item', 'tl-item']);
  await expect(page.locator('#daysContainer')).not.toContainText(/해가 져요|일몰/);
  await expect(page.locator('#day-d1 .day-date-view')).toHaveText('4월 3일 토요일');
  const rail = await page.locator('#day-d1 .tl > * > .sky-rail').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(), p = e.parentElement.getBoundingClientRect(); return { w: r.width, full: Math.abs(r.height - p.height) < 1, sky: e.style.background.includes('linear-gradient') }; }));
  expect(rail.length).toBe(3);
  rail.forEach(r => { expect(r.w).toBeLessThanOrEqual(8); expect(r.full && r.sky).toBe(true); });
  // 띠는 글과 겹치지 않는다
  const [x, t] = await page.evaluate(() => [document.querySelector('.sky-rail').getBoundingClientRect().right, document.querySelector('.tl-time-view').getBoundingClientRect().left]);
  expect(t - x).toBeGreaterThanOrEqual(8);
});

test('시각을 고치면 띠의 하늘색도 따라 바뀐다', async ({ page }) => {
  await open(page);
  await page.evaluate(() => setMode('edit'));
  const rail = page.locator('.tl-item[data-item-id="i1"] .sky-rail'), was = await rail.evaluate(e => e.style.background);
  await page.locator('.tl-item[data-item-id="i1"] select').first().selectOption('23');
  await expect.poll(() => rail.evaluate(e => e.style.background)).not.toBe(was);
});

test('수정할 때 순서 화살표가 띠에 가리지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await page.evaluate(() => setMode('edit'));
  const [rail, arrow] = await page.evaluate(() => ['.tl-item .sky-rail', '.tl-item .row-arrows button'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.right]; }));
  expect(arrow[0]).toBeGreaterThanOrEqual(rail[1]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});


test('여행 제목에서 꾸리가 꿈꿀 여행지 그림을 찾는다', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(() => ['교토·오사카 벚꽃 여행', 'Weekend in Lisbon', '제주 가족 여행', '빈손 여행', 'Romeo and me', '東京旅行', '巴黎'].map(s => placePic(s, 'c')));
  expect(r).toEqual(['sky/city/kyoto-day.webp', 'sky/city/lisbon-day.webp', 'sky/st/45.webp', '', '', 'sky/city/tokyo-day.webp', 'sky/city/paris-day.webp']);
});

test('받은 풍경을 날짜에 붙이고, 떼고, 숨길 수 있다. 여행 문서에는 아무것도 안 적힌다', async ({ page }) => {
  await open(page, { got: [3, 7], start: '2026-12-01' });
  const before = await page.evaluate(() => JSON.stringify(Object.entries(window.__test.dump()).filter(([k]) => k.startsWith('trips/'))));
  await page.click('#day-d1 [data-action="open-stickers"]');
  await page.click('[data-action="pick-sticker"][data-s="7"]');
  await expect(page.locator('#day-d1 .day-stk img')).toHaveAttribute('src', 'sky/st/07.webp');
  const bag = () => page.evaluate(() => window.__test.dump()['users/u1/daily/bag'].placed);
  await expect.poll(async () => Object.values((await bag()) || {})[0]).toEqual({ d1: 7 });
  await page.evaluate(() => { setStickersHidden(true); renderDayStickers(); });
  await expect(page.locator('.day-stk')).toHaveCount(0);
  await page.evaluate(() => { setStickersHidden(false); renderDayStickers(); });
  await page.click('#day-d1 .day-stk');
  await page.click('[data-action="pick-sticker"][data-s=""]');
  await expect(page.locator('.day-stk')).toHaveCount(0);
  await expect.poll(async () => Object.values((await bag()) || {})[0]).toEqual({});
  expect(await page.evaluate(() => JSON.stringify(Object.entries(window.__test.dump()).filter(([k]) => k.startsWith('trips/'))))).toBe(before);
});

test('공유 파일에도 하늘색과 붙인 풍경이 들어간다', async ({ page }) => {
  await open(page, { got: [7], start: '2026-12-01' });
  const html = await page.evaluate(async () => { placeSticker('t1', 'd1', 7); return buildStaticGuideHTML(state, await stickerDataURIs(state.days)); });
  expect(html).not.toContain('해가 져요');
  expect(html).toContain('4월 3일 토요일');
  expect(html).toContain('data:image/webp;base64,');
  expect((html.match(/class="s-item"/g) || []).length).toBe(5);
  await page.setContent(html);
  expect(await page.locator('.s-item').evaluateAll(els => els.every(e => getComputedStyle(e).backgroundImage === 'none' && e.querySelector('.s-rail')))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
