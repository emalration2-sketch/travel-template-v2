const { test, expect } = require('./support/fixtures');

// 첫 화면의 도시: 넘겨 보기, 이야기 이어 보기, 이 도시 더 보기에서 여행 만들기까지. 픽셀룸 표시와 스토어
const trip = (title, startDate, endDate) => ({ title, startDate, endDate, dayCount: 1, data: JSON.stringify({ title, days: [{ id: 'd1', date: startDate, label: '', items: [] }] }) });
async function open(page, { trips = {}, lang = 'ko', size = { width: 390, height: 844 } } = {}) {
  await page.setViewportSize(size);
  await page.addInitScript(l => localStorage.setItem('ttv2-lang', l), lang);
  await page.clock.setFixedTime(new Date('2026-12-27T12:00:00+09:00'));
  await page.goto('/');
  await page.evaluate(trips => { window.__test.seed('users/u1', { avatarId: 'default', tripOrder: Object.keys(trips) }); Object.entries(trips).forEach(([id, m]) => window.__test.seedTrip(id, m)); }, trips);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
}
const city = page => page.evaluate(() => winCity.id);
const show = (page, id) => page.evaluate(id => { winCity = CITIES.find(c => c.id === id); drawWindow(); }, id);
const swipe = (page, from, to, sel = '#paneHome') => page.evaluate(([[x0, y0], [x1, y1], sel]) => {
  const el = document.querySelector(sel), at = (x, y) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
  const fire = (type, x, y) => el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [at(x, y)], changedTouches: [at(x, y)] }));
  fire('touchstart', x0, y0); fire('touchmove', (x0 + x1) / 2, (y0 + y1) / 2); fire('touchmove', x1, y1); fire('touchend', x1, y1);
}, [from, to, sel]);

test('왼쪽으로 밀면 다른 도시, 오른쪽으로 밀면 방금 본 도시로 돌아간다', async ({ page }) => {
  await open(page);
  const first = await city(page);
  await swipe(page, [300, 300], [120, 310]); const second = await city(page); expect(second).not.toBe(first);
  await swipe(page, [300, 300], [120, 310]); expect([first, second]).not.toContain(await city(page));
  await swipe(page, [120, 300], [300, 310]); expect(await city(page)).toBe(second);
  await swipe(page, [120, 300], [300, 310]); expect(await city(page)).toBe(first);
  await expect(page.locator('#winHead .win-city')).toContainText(await page.evaluate(() => winCity.name[1]));
});

test('어느 테마, 어느 시각이든 넘겨 볼 도시가 여덟 곳은 넘고, 다 볼 때까지 같은 곳이 다시 나오지 않는다', async ({ page }) => {
  await open(page);
  const few = await page.evaluate(() => ['a', 'b', 'c', 'd', 'e'].flatMap(th => [...Array(24)].map((_, h) => [th + h, cityWide(new Date(Date.UTC(2026, 11, 27, h)), th).length])).filter(x => x[1] < 8));
  expect(few).toEqual([]);
  for (const th of ['a', 'c', 'd']) {
    const [seen, all] = await page.evaluate(th => { document.documentElement.dataset.theme = th; winCity = null; winSeen = []; renderWindow(); const s = [winCity.id]; const n = cityWide(new Date(), th).length; for (let i = 1; i < n; i++) { cityNext(); s.push(winCity.id); } return [new Set(s).size, n]; }, th);
    expect(seen, th).toBe(all);
  }
});

test('넘겨서 고른 도시는 몇 분이 지나거나 다른 탭에 다녀와도 그대로 있다', async ({ page }) => {
  await open(page);
  for (let i = 0; i < 6; i++) { // 여섯 번 넘기면 딱 맞는 시각의 도시는 이미 다 지났다
    await page.evaluate(() => cityNext()); const was = await city(page);
    await page.evaluate(() => { renderWindow('tick'); showHomeTab('trips'); showHomeTab('home'); renderWindow(); });
    expect(await city(page)).toBe(was);
  }
});

test('위아래로 내리거나 글을 적는 칸에서 밀 때는 도시가 바뀌지 않는다', async ({ page }) => {
  await open(page);
  const was = await city(page);
  await swipe(page, [200, 500], [260, 250]); expect(await city(page)).toBe(was);
  await swipe(page, [200, 300], [170, 300]); expect(await city(page)).toBe(was);
  await swipe(page, [300, 580], [100, 580], '#dailyText'); expect(await city(page)).toBe(was);
});

test('문구를 누르면 그 도시의 다음 이야기가 나오고, 도시는 그대로다', async ({ page }) => {
  await open(page);
  await show(page, 'osaka');
  const seen = new Set([await page.locator('#winSay').textContent()]);
  for (let i = 0; i < 6; i++) { await page.click('#winSay'); seen.add(await page.locator('#winSay').textContent()); }
  expect(seen.size).toBeGreaterThanOrEqual(6);
  expect(await city(page)).toBe('osaka');
});

test('이 도시 더 보기: 어떤 곳인지와 곧 있는 날을 알려 주고, 거기서 여행을 만들 수 있다', async ({ page }) => {
  await open(page);
  await show(page, 'osaka');
  await page.click('[data-action="win-city"]');
  const sheet = page.locator('#v2Modal');
  await expect(sheet).toContainText('오사카');
  await expect(sheet.locator('.tale').first().locator('li')).toHaveCount(4);
  await expect(sheet.locator('.soon li').first()).toContainText('1월 9일');          // 열이틀 뒤의 도카 에비스
  await expect(sheet.locator('.soon li').first()).toContainText('대나무 가지');
  await sheet.locator('[data-action="new-trip"]').click();
  await expect(page.locator('section[data-screen="editor"]')).toBeVisible();
  await expect(page.locator('#inputTitle')).toHaveValue('오사카 여행');
});

test('이 도시 더 보기: 이미 만들어 둔 그 도시 여행이 있으면 그 여행을 열어 준다', async ({ page }) => {
  await open(page, { trips: { t1: trip('오사카 먹방', '2027-03-03', '2027-03-05'), t2: trip('작년 파리', '2025-03-03', '2025-03-05') } });
  await show(page, 'osaka');
  await page.click('[data-action="win-city"]');
  await expect(page.locator('#v2Modal [data-action="new-trip"]')).toHaveCount(0);
  await page.click('#v2Modal [data-action="open-trip"]');
  await expect(page.locator('#inputTitle')).toHaveValue('오사카 먹방');
  await page.evaluate(() => { showScreen('mypage'); showHomeTab('home'); });
  await show(page, 'paris'); await page.click('[data-action="win-city"]');
  await expect(page.locator('#v2Modal [data-action="new-trip"]')).toHaveCount(1);   // 지난 여행은 새로 떠날 수 있다
});

test('첫 화면에 by. pixel room 이 작게 보이고, 글자들과 겹치지 않는다', async ({ page }) => {
  for (const lang of ['ko', 'en', 'ja', 'zh']) for (const size of [{ width: 390, height: 844 }, { width: 320, height: 568 }]) {
    await open(page, { lang, size });
    const by = page.locator('.win-by'); await expect(by).toBeVisible(); await expect(by).toHaveText('by. pixel room');
    const hit = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), all = ['#winDate', '.win-by', '#storeBtn', '.win-me', '.win-city'].map(s => [s, r(s)]); const out = []; all.forEach(([a, p], i) => all.slice(i + 1).forEach(([b, q]) => { if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) out.push(a + ' ' + b); })); all.forEach(([a, p]) => { if (p.left < 0 || p.right > innerWidth) out.push('밖 ' + a); }); return out; });
    expect(hit, lang + size.width).toEqual([]);
  }
});

test('스토어 버튼: 주소가 없을 때는 준비 중이라고 알리고, 주소를 넣으면 스토어를 새 창으로 연다', async ({ page }) => {
  await open(page);
  await page.click('#storeBtn');
  const sheet = page.locator('#v2Modal');
  await expect(sheet).toContainText('마그넷'); await expect(sheet).toContainText('준비');
  await expect(sheet.locator('a[href="https://pixelroom.co.kr/"]')).toHaveAttribute('target', '_blank');
  await page.click('#v2Modal [data-action="v2modal-close"]');
  await page.evaluate(() => { STORE.url = 'https://store.example/pixelroom'; });
  await page.click('#storeBtn');
  await expect(sheet).not.toContainText('준비');
  await expect(sheet.locator('a.v2-btn-solid')).toHaveAttribute('href', 'https://store.example/pixelroom');
  await expect(sheet.locator('a.v2-btn-solid')).toHaveAttribute('rel', /noopener/);
});

test('스토어로 가는 길은 수집품과 설정에도 있다', async ({ page }) => {
  await open(page);
  await page.click('#homeNav [data-tab="sky"]');
  await page.click('#paneSky [data-action="open-store"]');
  await expect(page.locator('#v2Modal')).toContainText('마그넷');
  await page.click('#v2Modal [data-action="v2modal-close"]');
  await page.click('#homeNav [data-tab="home"]'); await page.click('#mpSettingsRow');
  await page.click('#setStore');
  await expect(page.locator('#v2Modal')).toContainText('마그넷');
});

test('저장하는 그림에도 by. pixel room 이 들어가고, 수집품에는 여행이 없는 날에도 채울 수 있다고 적혀 있다', async ({ page }) => {
  await open(page);
  const drawn = await page.evaluate(async () => {
    const out = [], was = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (s, ...a) { out.push(s); return was.call(this, s, ...a); };
    await monthPicture(2026, 12); return out;
  });
  expect(drawn).toContain('Travel Template by. pixel room');
  await page.click('#homeNav [data-tab="sky"]');
  await expect(page.locator('#paneSky')).toContainText('매일 창가에 나오는 미션을 완료하면');
});
