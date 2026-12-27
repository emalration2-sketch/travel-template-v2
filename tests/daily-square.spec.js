const { test, expect } = require('./support/fixtures');

const NOON = new Date('2026-12-27T12:00:00+09:00');
async function open(page, seed = {}) {
  await page.clock.setFixedTime(NOON);
  await page.goto('/');
  await page.evaluate(s => { Object.entries(s).forEach(([k, v]) => window.__test.seed(k, v)); }, seed);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
}
const dump = page => page.evaluate(() => window.__test.dump());

test('한 줄을 적고 남기면 날짜, 할 일, 풍경, 글만 저장된다', async ({ page }) => {
  await open(page);
  await page.fill('#dailyText', '골목 끝 남색 대문');
  await page.click('[data-action="daily-fill"]');
  await expect(page.locator('#dailyDone')).toContainText('골목 끝 남색 대문');
  const d = await dump(page);
  const day = d['users/u1/daily/2026'].days['12-27'];
  expect(Object.keys(day).sort()).toEqual(['q', 's', 't']);
  expect(day.t).toBe('골목 끝 남색 대문');
  expect(d['users/u1/daily/bag'].got).toEqual([day.s]);
});

test('아무것도 안 적어도 채울 수 있다', async ({ page }) => {
  await open(page);
  await page.click('[data-action="daily-fill"]');
  await expect(page.locator('#dailyDone')).toBeVisible();
  expect((await dump(page))['users/u1/daily/2026'].days['12-27'].t).toBe('');
});

test('다시 열어도 오늘 채운 것이 남아 있고, 고쳐 써도 풍경은 한 장이다', async ({ page }) => {
  await open(page);
  await page.fill('#dailyText', '처음');
  await page.click('[data-action="daily-fill"]');
  await page.reload();
  await expect(page.locator('#dailyDone')).toContainText('처음');
  await page.click('[data-action="daily-edit"]');
  await page.fill('#dailyText', '고침');
  await page.click('[data-action="daily-fill"]');
  const d = await dump(page);
  expect(d['users/u1/daily/2026'].days['12-27'].t).toBe('고침');
  expect(d['users/u1/daily/bag'].got).toHaveLength(1);
});

test('다른 할 일로는 하루 한 번만 바꿀 수 있다', async ({ page }) => {
  await open(page);
  const before = await page.locator('#dailyTask').textContent();
  await page.click('[data-action="daily-swap"]');
  expect(await page.locator('#dailyTask').textContent()).not.toBe(before);
  await expect(page.locator('[data-action="daily-swap"]')).toBeHidden();
});

test('어제까지의 기록을 지우지 않고 오늘 칸만 더한다', async ({ page }) => {
  await open(page, { 'users/u1/daily/2026': { days: { '12-25': { q: 1, s: 2, t: '트리' } } }, 'users/u1/daily/bag': { got: [2] } });
  await page.click('[data-action="daily-fill"]');
  await expect(page.locator('#dailyDone')).toBeVisible();
  const d = await dump(page);
  expect(d['users/u1/daily/2026'].days['12-25'].t).toBe('트리');
  expect(d['users/u1/daily/bag'].got).toHaveLength(2);
});

test('기록을 못 읽어도 앱은 열리고, 채운 칸은 연결되면 저장된다', async ({ page }) => {
  await page.clock.setFixedTime(NOON);
  await page.goto('/');
  await page.evaluate(() => { window.__test.denyRead('users/u1/daily/2026'); window.__test.denyRead('users/u1/daily/bag'); window.__test.denyWrite('users/u1/daily/2026'); });
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
  await page.fill('#dailyText', '못 보낸 글');
  await page.click('[data-action="daily-fill"]');
  await expect(page.locator('#dailyDone')).toContainText('못 보낸 글');
  await page.reload();
  await expect(page.locator('#dailyDone')).toContainText('못 보낸 글');
  await expect.poll(async () => ((await dump(page))['users/u1/daily/2026'] || { days: {} }).days['12-27']?.t).toBe('못 보낸 글');
});

test('로그아웃하면 기기에 남은 하루 기록을 지운다', async ({ page }) => {
  await open(page);
  await page.click('[data-action="daily-fill"]');
  expect(await page.evaluate(() => localStorage.getItem('ttv2-daily'))).toBeTruthy();
  await page.evaluate(() => logoutUser());
  expect(await page.evaluate(() => localStorage.getItem('ttv2-daily'))).toBeNull();
});

test('계정을 삭제하면 하루 기록도 서버에서 지운다', async ({ page }) => {
  await open(page, { 'users/u1/daily/2026': { days: {} }, 'users/u1/daily/bag': { got: [2] } });
  await page.evaluate(() => deleteAccountData('u1'));
  expect(Object.keys(await dump(page)).filter(k => k.includes('/daily/'))).toEqual([]);
});
