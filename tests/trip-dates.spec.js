const { test, expect } = require('./support/fixtures');

// 날짜 한 번에 넣기: 떠나는 날과 돌아오는 날만 고르면 날짜별 일정 칸이 채워진다. 적어 둔 것은 하나도 잃지 않는다.
const it = (id, place = '') => ({ id, time: '', place, memo: '', expenses: [] });
const day = (id, date, places = [''], label = '') => ({ id, date, label, items: places.map((p, i) => it(id + 'i' + i, p)) });
async function open(page, days, mode = 'edit') {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(days => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: ['t1'] });
    window.__test.seedTrip('t1', { title: '교토 여행', dayCount: days.length, data: JSON.stringify({ title: '교토 여행', travelers: ['나'], notes: [], links: [], attachments: [], days }) });
  }, days);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
  await page.evaluate(async m => { await openTrip('t1'); setMode(m); }, mode);
  await page.waitForTimeout(60);
}
const openDates = page => page.locator('[data-action="open-dates"]').click();
async function pick(page, a, b) { await page.fill('#datesFrom', a); await page.fill('#datesTo', b); }
const apply = page => page.locator('[data-action="dates-apply"]').click();
const days = page => page.evaluate(() => state.days.map(d => [d.date, d.items.map(i => i.place).join('+')]));
const server = page => page.evaluate(async () => { await forceFlush(); const c = window.__test.dump()['trips/t1/content/main']; return c.dayOrder.map(id => [c.days[id].date, c.days[id].itemOrder.map(i => c.days[id].items[i].place).join('+')]); });

test('떠나는 날과 돌아오는 날을 고르면 날짜별 칸이 한 번에 생기고 서버에도 남는다', async ({ page }) => {
  await open(page, [day('d1', '', ['금각사'])]);
  await expect(page.locator('[data-action="open-dates"]')).toHaveText('날짜 정하기');
  await openDates(page);
  await expect(page.locator('#v2ModalBody')).toContainText('떠나는 날');
  await pick(page, '2027-04-29', '2027-05-02');
  await expect(page.locator('#datesSay')).toContainText('4일 동안');
  await apply(page);
  const want = [['2027-04-29', '금각사'], ['2027-04-30', ''], ['2027-05-01', ''], ['2027-05-02', '']];
  expect(await days(page)).toEqual(want);
  expect(await server(page)).toEqual(want);
  await expect(page.locator('#v2Modal')).toBeHidden();
  await expect(page.locator('.rail-node')).toHaveCount(4);
  await expect(page.locator('#tripDates')).toContainText('4일간');
  await expect(page.locator('[data-action="open-dates"]')).toHaveText('날짜 바꾸기');
  const meta = await page.evaluate(() => window.__test.dump()['trips/t1']);
  expect([meta.startDate, meta.endDate, meta.dayCount]).toEqual(['2027-04-29', '2027-05-02', 4]);
});

test('같은 길이로 미루면 적어 둔 일정은 그대로 두고 날짜만 옮긴다', async ({ page }) => {
  await open(page, [day('d1', '2027-04-30', ['A']), day('d2', '2027-05-01', ['B']), day('d3', '2027-05-02', ['C'])]);
  await openDates(page);
  await expect(page.locator('#datesFrom')).toHaveValue('2027-04-30');
  await expect(page.locator('#datesTo')).toHaveValue('2027-05-02');
  await pick(page, '2027-05-01', '2027-05-03');
  await expect(page.locator('#datesSay')).toContainText('날짜만 바꿔요');
  await apply(page);
  expect(await days(page)).toEqual([['2027-05-01', 'A'], ['2027-05-02', 'B'], ['2027-05-03', 'C']]);
});

test('하루 먼저 떠나기로 하면 앞에 빈 날이 생기고 원래 일정의 날짜는 그대로다', async ({ page }) => {
  await open(page, [day('d1', '2027-04-30', ['A']), day('d2', '2027-05-01', ['B'])]);
  await openDates(page); await pick(page, '2027-04-29', '2027-05-01');
  await expect(page.locator('#datesSay')).toContainText('아직 일정이 없는 날짜 1일');
  await apply(page);
  expect(await days(page)).toEqual([['2027-04-29', ''], ['2027-04-30', 'A'], ['2027-05-01', 'B']]);
});

test('줄이면 빈 날은 없어지고, 적어 둔 것이 있는 날은 날짜를 비워 맨 뒤에 남긴다', async ({ page }) => {
  await open(page, [day('d1', '2027-04-30', ['A']), day('d2', '2027-05-01'), day('d3', '2027-05-02', ['C'])]);
  await openDates(page); await pick(page, '2027-04-30', '2027-04-30');
  await expect(page.locator('#datesSay')).toContainText('일정을 적어 둔 1일');
  await expect(page.locator('#datesSay')).toContainText('일정이 없는 날짜 1일은 삭제');
  await apply(page);
  expect(await days(page)).toEqual([['2027-04-30', 'A'], ['', 'C']]);
  expect(await server(page)).toEqual([['2027-04-30', 'A'], ['', 'C']]);
});

test('거꾸로 고르거나 너무 길거나 비워 두면 까닭을 알려 주고 바꾸지 않는다', async ({ page }) => {
  await open(page, [day('d1', '', ['A'])]);
  await openDates(page);
  await expect(page.locator('[data-action="dates-apply"]')).toBeDisabled();
  await pick(page, '2027-05-02', '2027-05-01');
  await expect(page.locator('#datesSay')).toContainText('빨라요');
  await expect(page.locator('[data-action="dates-apply"]')).toBeDisabled();
  await pick(page, '2027-05-02', '2027-08-01');
  await expect(page.locator('#datesSay')).toContainText('60일');
  await expect(page.locator('[data-action="dates-apply"]')).toBeDisabled();
  expect(await days(page)).toEqual([['', 'A']]);
});

test('떠나는 날만 먼저 고르면 돌아오는 날을 원래 길이에 맞춰 채워 준다', async ({ page }) => {
  await open(page, [day('d1', '', ['A']), day('d2', '', ['B'])]);
  await openDates(page); await page.fill('#datesFrom', '2027-05-02');
  await expect(page.locator('#datesTo')).toHaveValue('2027-05-03');
  await apply(page);
  expect(await days(page)).toEqual([['2027-05-02', 'A'], ['2027-05-03', 'B']]);
});

test('볼 때는 날짜 바꾸기 단추가 없고 네 언어 모두 글이 있다', async ({ page }) => {
  await open(page, [day('d1', '', ['A'])], 'view');
  await expect(page.locator('[data-action="open-dates"]')).toBeHidden();
  const raw = await page.evaluate(() => Object.keys(WORDS).filter(k => k.startsWith('dates.') && (WORDS[k].length !== 4 || WORDS[k].some(x => !x))));
  expect(raw).toEqual([]);
  expect(await page.evaluate(() => Object.keys(WORDS).filter(k => k.startsWith('dates.')).length)).toBeGreaterThan(8);
});
