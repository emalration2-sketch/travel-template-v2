const { test, expect } = require('./support/fixtures');

// 여행 화면을 덜 내리게(그림·여백), 보기/수정 모드를 늘 보이는 두 칸으로, 글자 크기를 고를 수 있게
const it = (id, time, place, memo = '', expenses = []) => ({ id, time, place, memo, expenses });
const TRIP = { title: '교토 벚꽃 여행', travelers: ['나', '지우'], attachments: [],
  notes: [{ id: 'n1', title: '비행기', mode: 'text', content: '창가 자리 두 개', items: [] }], links: [{ id: 'l1', label: '숙소', url: 'https://example.com' }],
  days: ['2027-04-03', '2027-04-04', '2027-04-05'].map((date, i) => ({ id: 'd' + (i + 1), date, label: i ? '' : '도착', items: [
    it('a' + i, '09:00', '간사이 공항', '하루카로 교토역까지', [{ id: 'e' + i, name: '하루카', amount: 10800, currency: '엔' }]), it('b' + i, '12:30', '니시키 시장'), it('c' + i, '16:00', '후시미 이나리', '해 지기 전에')] })) };
async function open(page, size = { width: 390, height: 844 }) {
  await page.setViewportSize(size);
  await page.clock.setFixedTime(new Date('2026-12-27T12:00:00+09:00'));
  await page.goto('/');
  await page.evaluate(TRIP => { window.__test.seed('users/u1', { avatarId: 'default', tripOrder: ['t1'] }); window.__test.seedTrip('t1', { title: TRIP.title, startDate: '2027-04-03', endDate: '2027-04-05', dayCount: 3, data: JSON.stringify(TRIP) }); }, TRIP);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
  await page.evaluate(async () => { await openTrip('t1'); setMode('view'); });
}
const box = (page, s) => page.locator(s).first().evaluate(e => { const r = e.getBoundingClientRect(); return { top: r.top + scrollY, y: r.top, bottom: r.bottom, height: r.height, left: r.left, right: r.right }; });
const px = (page, s) => page.locator(s).first().evaluate(e => parseFloat(getComputedStyle(e).fontSize));
const settings = async page => { await page.click('#editorOptBtn'); await expect(page.locator('section[data-screen="settings"]')).toBeVisible(); };

test('여행 화면의 그림은 예전 두께의 반이고, 첫 일정이 화면 위쪽 절반 안에서 시작한다', async ({ page }) => {
  for (const [size, old] of [[{ width: 390, height: 844 }, 329], [{ width: 360, height: 640 }, 262]]) {
    await open(page, size);
    expect((await box(page, '#tripTop')).height, '그림').toBeLessThanOrEqual(old / 2 + 4);
    expect((await box(page, '.tl-item')).top, '첫 일정').toBeLessThan(322);
  }
});

test('하루 일정은 숨 쉴 틈을 두되, 할 일 셋이 있는 날이 화면의 3분의 1을 크게 넘지 않는다', async ({ page }) => {
  await open(page);
  expect((await box(page, '#day-d2')).height, '보기').toBeLessThan(300);
  await page.evaluate(() => setMode('edit'));
  expect((await box(page, '#day-d2')).height, '수정').toBeLessThan(560);
});

test('보기와 수정이 나란히 있고 지금 모드가 켜져 있으며, 아래로 내려도 늘 위에 남는다', async ({ page }) => {
  await open(page);
  const seg = page.locator('.mode-seg-opt');
  await expect(seg).toHaveText(['보기', '수정']);
  await expect(seg.nth(0)).toBeVisible(); await expect(seg.nth(1)).toBeVisible();
  await expect(seg.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await expect(seg.nth(1)).toHaveAttribute('aria-pressed', 'false');
  await seg.nth(1).click();
  await expect(page.locator('body')).toHaveClass(/mode-edit/);
  await expect(seg.nth(0)).toHaveText('보기'); await expect(seg.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => window.scrollTo(0, 700));
  await expect(seg.nth(0)).toBeInViewport();
  await seg.nth(0).click();
  await expect(page.locator('body')).toHaveClass(/mode-view/);
  const [s, tabs] = [await box(page, '.mode-seg'), await box(page, 'nav.tabs')];
  expect(s.bottom, '탭 줄 위에 있어 내용을 가리지 않는다').toBeLessThanOrEqual(tabs.y + 1);
  await expect(page.locator('body')).not.toContainText('다 고쳤어요');
});

test('내려가도 위 줄에서 목록으로 돌아가고, 설정과 멤버를 열 수 있다', async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.scrollTo(0, 700));
  for (const s of ['#backToMypage', '#editorOptBtn', '#tripMembersBtn']) await expect(page.locator(s)).toBeInViewport();
  const [bar, tabs, rail] = [await box(page, '#navSync'), await box(page, 'nav.tabs'), await box(page, '#dayRail')];
  expect(Math.abs(bar.y)).toBeLessThan(2); expect(tabs.y).toBeGreaterThanOrEqual(bar.bottom - 1); expect(rail.y).toBeGreaterThanOrEqual(tabs.bottom - 1);
  expect(rail.bottom, '붙어 있는 줄이 예전보다 두껍지 않다').toBeLessThanOrEqual(136);
  await page.click('#backToMypage');
  await expect(page.locator('#paneTrips')).toBeVisible();
});

test('글자 크기: 설정에서 고르면 바로 바뀌고, 다시 열어도 그대로다', async ({ page }) => {
  await open(page);
  const was = await px(page, '.tl-place');
  await settings(page);
  await expect(page.locator('#setSizeVal')).toHaveText('보통');
  const row = await px(page, '#setSize');
  await page.click('#setSize');
  await expect(page.locator('.size-card')).toHaveText([/작게/, /보통/, /크게/, /아주 크게/]);
  await page.click('.size-card[data-size="xl"]');
  await expect(page.locator('#setSizeVal')).toHaveText('아주 크게');
  expect(await px(page, '#setSize')).toBeGreaterThan(row * 1.15);
  await expect(page.locator('.size-card[data-size="xl"]')).toHaveClass(/sel/);   // 고른 뒤에도 창이 열려 있어 견줘 볼 수 있다
  await page.click('[data-action="v2modal-close"]');
  await page.click('#setBack');
  expect(await px(page, '.tl-place')).toBeGreaterThan(was * 1.15);
  await page.reload();
  await expect(page.locator('#paneHome')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.dataset.size)).toBe('xl');
});

test('글자 크기를 바꾸고 돌아오면 여러 줄 메모가 잘리지 않는다', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { state.days[0].items[0].memo = '하루카 특급은 미리 자리를 잡아 두면 편하다. '.repeat(4); renderDays(); setMode('edit'); });
  await settings(page); await page.click('#setSize'); await page.click('.size-card[data-size="xl"]'); await page.click('[data-action="v2modal-close"]'); await page.click('#setBack');
  const cut = await page.locator('.tl-memo, .tl-place, .h-title').evaluateAll(els => els.filter(e => e.offsetParent && e.scrollHeight > e.clientHeight + 2).length);
  expect(cut).toBe(0);
});

test('저장된 글자 크기가 이상한 값이면 보통으로 연다', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ttv2-size', 'huge'));
  await open(page);
  expect(await page.evaluate(() => document.documentElement.dataset.size)).toBe('m');
});

for (const lang of ['ko', 'en', 'ja', 'zh']) test(`가장 큰 글자에서도 좁은 화면 밖으로 넘치지 않는다 (${lang})`, async ({ page }) => {
  await page.addInitScript(l => { localStorage.setItem('ttv2-size', 'xl'); localStorage.setItem('ttv2-lang', l); }, lang);
  await open(page, { width: 320, height: 640 });
  const over = where => page.evaluate(where => [...document.querySelectorAll('body *')].filter(e => { if (!e.offsetParent || e.closest('.day-rail, svg, .trip-sky, .win-bg, .win-arc, .wing-note')) return false; const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed' && !!e.textContent.trim(); }).map(e => where + ' ' + e.tagName + '.' + e.className + ' ' + e.textContent.trim().slice(0, 20)), where);
  for (const m of ['view', 'edit']) for (const v of ['schedule', 'notes', 'expense', 'materials', 'winging', 'asks']) { await page.evaluate(([m, v]) => { setMode(m); showEditorTab(v); }, [m, v]); expect(await over(m + ' ' + v)).toEqual([]); }
  await settings(page); expect(await over('설정')).toEqual([]);
  await page.evaluate(() => { showScreen('mypage'); });
  for (const v of ['home', 'sky', 'trips']) { await page.evaluate(v => showHomeTab(v), v); expect(await over(v)).toEqual([]); }
});
