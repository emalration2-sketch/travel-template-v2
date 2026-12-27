const { test, expect } = require('./support/fixtures');

// 테마를 고르면 첫 화면의 하늘도 그 시간대다. 시각을 속이지 않고, 지금 정말 그 시간대인 도시를 고른다.
const SKY = { a: 'dawn', b: 'day', c: 'day', d: 'night', e: 'dusk' };
const TIMES = ['2026-12-27T00:00:00Z', '2026-12-27T05:30:00Z', '2026-12-27T12:12:00Z', '2027-06-21T03:00:00Z', '2027-06-21T18:40:00Z', '2027-03-20T22:10:00Z'];
async function open(page, at = TIMES[2], theme) {
  await page.clock.setFixedTime(new Date(at));
  await page.goto('/');
  await page.evaluate(theme => window.__test.seed('users/u1', Object.assign({ avatarId: 'default', tripOrder: [] }, theme ? { theme } : {})), theme);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
}

test('첫 화면 그림은 언제나 고른 테마의 시간대다', async ({ page }) => {
  await open(page);
  for (const at of TIMES) {
    await page.clock.setFixedTime(new Date(at));
    for (const [th, ph] of Object.entries(SKY)) {
      const src = await page.evaluate(th => { applyTheme(th); const out = []; for (let i = 0; i < 6; i++) { out.push(document.getElementById('winBg').getAttribute('src')); renderWindow('next'); } return out; }, th);
      src.forEach(s => expect(s, at + ' ' + th).toContain('-' + ph + '.webp'));
      expect(new Set(src).size, at + ' ' + th + ' 다른 도시').toBeGreaterThan(1);
    }
  }
});

test('한낮·안개·밤은 지금 정말 낮이거나 밤인 도시, 새벽·노을은 해가 뜨고 지는 때에 가장 가까운 도시', async ({ page }) => {
  await open(page);
  for (const at of TIMES) {
    const r = await page.evaluate(at => {
      const now = new Date(at), real = th => cityPool(now, th).map(c => cityPhase(c, now));
      const off = (th, k) => cityPool(now, th).map(c => Math.min(...[-1, 0, 1].map(o => { const s = sunTimes(new Date(+now + o * 864e5), c.lat, c.lon)[k]; return s ? Math.abs(s - now) / 6e4 : 1e9; })));
      return { b: real('b'), c: real('c'), d: real('d'), a: off('a', 'rise'), e: off('e', 'set') };
    }, at);
    expect(r.b.concat(r.c).every(p => p === 'day'), at).toBe(true);
    expect(r.d.every(p => p === 'night'), at).toBe(true);
    expect(await page.evaluate(at => cityPool(new Date(at), 'c').filter(c => sunSoon(c, new Date(at))).map(c => c.id), at), at + ' 한낮인데 곧 해가 짐').toEqual([]);
    [r.a, r.e].forEach(l => { expect(l.length, at).toBeGreaterThanOrEqual(2); expect(Math.min(...l), at).toBeLessThan(155); });
  }
});

test('겨울 레이캬비크처럼 한낮에 해가 뜨는 곳은 새벽에 내세우지 않는다', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const bad = [];
    for (let d = 0; d < 365; d += 13) for (let h = 0; h < 24; h += 2) {
      const now = new Date(Date.UTC(2027, 0, 1 + d, h));
      for (const [th, lo, hi] of [['a', 4, 9], ['e', 16, 21]]) { const c = cityPool(now, th, 1)[0], hh = +cityClock(c, now).slice(0, 2); if (hh < lo || hh > hi) bad.push([th, c.id, hh].join(' ')); }
    }
    return bad;
  });
  expect(r).toEqual([]);
});

test('테마를 바꾸고 창가로 돌아오면 그 시간대의 도시로 바뀐다', async ({ page }) => {
  await open(page);   // 처음은 새벽
  await expect(page.locator('#winBg')).toHaveAttribute('src', /-dawn\.webp$/);
  await page.click('#mpSettingsRow');
  await page.click('#setTheme');
  await page.click('#v2Modal .theme-card[data-theme="c"]');
  await page.click('#setBack');
  await page.click('#homeNav [data-tab="home"]');
  await expect(page.locator('#winBg')).toHaveAttribute('src', /-day\.webp$/);
});

test('보고 있는 도시는 시간이 조금 흘러도 저절로 바뀌지 않는다', async ({ page }) => {
  await open(page);
  const id = () => page.evaluate(() => winCity.id), was = await id();
  await page.clock.setFixedTime(new Date(Date.parse(TIMES[2]) + 50 * 6e4));
  await page.evaluate(() => tickWindow());
  expect(await id()).toBe(was);
});

test('테마 고르기 그림에 그 테마의 하늘이 보인다', async ({ page }) => {
  await open(page);
  await page.click('#mpSettingsRow');
  await page.click('#setTheme');
  const bg = await page.locator('.theme-card .tprev').evaluateAll(els => els.map(e => e.querySelector('img').getAttribute('src').match(/-(\w+)\.webp/)[1]));
  expect(bg).toEqual(Object.values(SKY));
  const looks = await page.locator('.theme-card .tprev').evaluateAll(els => els.map(e => getComputedStyle(e.querySelector('img')).filter + e.querySelector('img').getAttribute('src')));
  expect(new Set(looks).size).toBe(5);
});
