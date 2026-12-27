const { test, expect } = require('./support/fixtures');

// 여행 창 모음: 여행하는 날에 채운 하루 한 칸을 모아 그림 한 장으로
const NOW = '2026-12-27T12:00:00+09:00';
const e = (s, t = '', q = 1) => ({ q, s, t });
async function open(page, { trips, days = {}, past = null }) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto('/');
  await page.evaluate(({ trips, days, past }) => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: trips.map(x => x.id) });
    trips.forEach(x => window.__test.seedTrip(x.id, { title: x.title, startDate: x.a, endDate: x.b, dayCount: 3, data: JSON.stringify({ title: x.title, travelers: ['나'], notes: [], links: [], attachments: [], days: [{ id: 'd1', date: x.a, label: '', items: [] }, { id: 'd2', date: x.b, label: '', items: [] }] }) }));
    window.__test.seed('users/u1/daily/bag', { got: [3, 7], start: '2025-12-01' });
    window.__test.seed('users/u1/daily/2026', { days, last: '12-20' });
    if (past) window.__test.seed('users/u1/daily/2025', { days: past, last: '12-31' });
  }, { trips, days, past });
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
}
const KYOTO = { id: 't1', title: '교토 여행', a: '2026-12-20', b: '2026-12-22' };
const DAYS = { '12-19': e(1, '떠나기 전날'), '12-20': e(3, '하루카를 탔다'), '12-22': e(7, '비가 왔다'), '12-25': e(9, '집') };

test('수집품에 다녀온 여행이 나오고, 누르면 그 여행 날짜에 채운 창만 모아 보여 준다', async ({ page }) => {
  await open(page, { trips: [KYOTO, { id: 't2', title: '부산', a: '2027-03-01', b: '2027-03-02' }], days: DAYS });
  await page.click('#homeNav [data-tab="sky"]');
  const row = page.locator('.twin-row');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('교토 여행'); await expect(row).toContainText('3일 중 2일');
  await row.click();
  const img = page.locator('#twinPic');
  await expect(img).toBeVisible();
  await expect(img).toHaveAttribute('alt', /교토 여행.*하루카를 탔다.*비가 왔다/);
  await expect(img).not.toHaveAttribute('alt', /떠나기 전날|집/);
  const size = await img.evaluate(async i => { await i.decode(); return [i.naturalWidth, i.naturalHeight]; });
  expect(size[0]).toBe(1080); expect(size[1]).toBeGreaterThan(900);
});

test('적은 글을 빼고 만들 수 있다', async ({ page }) => {
  await open(page, { trips: [KYOTO], days: DAYS });
  await page.click('#homeNav [data-tab="sky"]'); await page.click('.twin-row');
  await expect(page.locator('#twinPic')).toHaveAttribute('src', /^blob:/);
  const src = await page.locator('#twinPic').getAttribute('src');
  await page.locator('#twinWords').uncheck();
  await expect(page.locator('#twinPic')).not.toHaveAttribute('src', src);
  await expect(page.locator('#twinPic')).not.toHaveAttribute('alt', /하루카를/);
});

test('그림으로 저장하면 여행 이름이 든 파일이 내려온다', async ({ page }) => {
  await open(page, { trips: [KYOTO], days: DAYS });
  await page.click('#homeNav [data-tab="sky"]'); await page.click('.twin-row'); await expect(page.locator('#twinPic')).toBeVisible();
  const down = page.waitForEvent('download');
  await page.locator('[data-action="twin-save"]').click();
  expect((await down).suggestedFilename()).toMatch(/교토 여행.*\.png$/);
});

test('해를 넘긴 여행도 지난해 기록까지 불러와 모은다', async ({ page }) => {
  await open(page, { trips: [{ id: 't1', title: '제주', a: '2025-12-30', b: '2026-01-02' }], days: { '01-01': e(4, '새해') }, past: { '12-31': e(5, '마지막 밤') } });
  await page.click('#homeNav [data-tab="sky"]');
  await expect(page.locator('.twin-row')).toContainText('4일 중 2일');
});

test('여행 화면과 꾸리의 돌아보기에서도 열 수 있고, 채운 날이 없으면 단추가 없다', async ({ page }) => {
  await open(page, { trips: [{ ...KYOTO, b: '2026-12-26' }, { id: 't2', title: '부산', a: '2026-11-01', b: '2026-11-02' }], days: DAYS });
  await page.evaluate(() => openKuri());
  await page.locator('#v2Modal [data-action="twin-open"]').click();
  await expect(page.locator('#twinPic')).toBeVisible();
  await page.evaluate(async () => { v2ModalClose(); await openTrip('t1'); setMode('view'); });
  await page.locator('#editView-schedule [data-action="twin-open"]').click();
  await expect(page.locator('#twinPic')).toBeVisible();
  await page.evaluate(async () => { v2ModalClose(); goBackToMypage(); await openTrip('t2'); setMode('view'); });
  await expect(page.locator('#editView-schedule [data-action="twin-open"]')).toBeHidden();
});

test('다녀온 여행이 없으면 무엇이 모이는지 알려 준다', async ({ page }) => {
  await open(page, { trips: [{ id: 't2', title: '부산', a: '2027-03-01', b: '2027-03-02' }], days: {} });
  await page.click('#homeNav [data-tab="sky"]');
  await expect(page.locator('.twin')).toContainText('여행하는 날');
  await expect(page.locator('.twin-row')).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(WORDS).filter(k => k.startsWith('twin.') && (WORDS[k].length !== 4 || WORDS[k].some(x => !x))))).toEqual([]);
  expect(await page.evaluate(() => Object.keys(WORDS).filter(k => k.startsWith('twin.')).length)).toBeGreaterThan(5);
});

test('하루만 채웠을 때와 스무 날을 채웠을 때도 그림이 잘리지 않는다', async ({ page }) => {
  const many = Object.fromEntries([...Array(20)].map((_, i) => ['12-' + String(i + 1).padStart(2, '0'), e(i, '오늘은 골목을 오래 걸었고 저녁에는 비가 조금 내렸다 그래도 좋았다')]));
  await open(page, { trips: [{ id: 't1', title: '아주 긴 이름을 가진 겨울 유럽 스무 날 기차 여행 이야기', a: '2026-12-01', b: '2026-12-20' }, { id: 't2', title: '', a: '2026-12-05', b: '2026-12-05' }], days: many });
  const r = await page.evaluate(async () => { const out = []; for (const id of ['t1', 't2']) { const b = await tripPicture(trips.find(x => x.id === id), true), i = await createImageBitmap(b); out.push([i.width, i.height]); } return out; });
  expect(r[0][1]).toBeGreaterThan(r[1][1]); expect(r[0][1]).toBeLessThan(5200); expect(r[1][1]).toBeGreaterThan(900);
});
