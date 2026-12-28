const { test, expect } = require('./support/fixtures');

// 내 여행 목록: 여행을 더하는 길이 늘 보이고, 자리가 다 차면 무엇을 하면 되는지 알려 준다
async function open(page, n, size = { width: 390, height: 844 }) {
  await page.setViewportSize(size);
  await page.clock.setFixedTime(new Date('2026-12-27T12:00:00+09:00'));
  await page.goto('/');
  await page.evaluate(n => {
    const ids = ['a', 'b', 'c', 'd', 'e'].slice(0, n);
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: ids, ownedTrips: ids });
    ids.forEach((id, i) => window.__test.seedTrip(id, { title: ['교토', '제주 귤 따기', '파리에서 일주일', '부산 바다', '여름 휴가'][i], startDate: i < 2 ? '2027-0' + (i + 3) + '-03' : '', endDate: i < 2 ? '2027-0' + (i + 3) + '-05' : '', dayCount: 1 }));
  }, n);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
  await page.click('#homeNav [data-tab="trips"]');
}
const clear = (page, s) => page.locator(s).evaluate(e => { const r = e.getBoundingClientRect(), nav = document.getElementById('homeNav').getBoundingClientRect(); return r.top >= 0 && r.bottom <= nav.top && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('button') === e; });

test('새 여행 버튼은 여행이 몇 개든 목록을 내리지 않고 보인다', async ({ page }) => {
  test.setTimeout(40000);   // 앱을 여덟 번 연다
  for (const n of [0, 1, 3, 5]) for (const size of [{ width: 390, height: 844 }, { width: 320, height: 568 }]) {
    await open(page, n, size);
    await expect(page.locator('#mpNewBtn')).toHaveText(/새 여행/);
    expect(await clear(page, '#mpNewBtn'), n + '개 ' + size.width).toBe(true);
  }
});

test('자리는 작은 창 다섯 개로 보여 준다. 만든 만큼 차 있고, 몇 개 더 만들 수 있는지 읽을 수 있다', async ({ page }) => {
  await open(page, 3);
  await expect(page.locator('#mpSlots i')).toHaveCount(5);
  await expect(page.locator('#mpSlots i.on')).toHaveCount(3);
  await expect(page.locator('#paneTrips .pane-tip')).toContainText('2개 더');
  await expect(page.locator('#mpCount')).toHaveText('3 / 5');
});

test('목록 끝에는 빈 창이 하나 있어서, 눌러도 새 여행이 만들어진다', async ({ page }) => {
  await open(page, 2);
  await page.click('#mpAdd');
  await expect(page.locator('section[data-screen="editor"]')).toBeVisible();
  await open(page, 5);
  await expect(page.locator('#mpAdd')).toHaveCount(0);
  await expect(page.locator('#paneTrips .pane-tip')).toContainText('여행 다섯 개를 모두 만들었어요');
});

test('다섯 개가 다 찼을 때 새 여행을 누르면 까닭을 알려 주고, 정리하기로 바로 이어진다', async ({ page }) => {
  await open(page, 5);
  await page.click('#mpNewBtn');
  await expect(page.locator('#v2Modal')).toContainText('최대 5개');
  await page.click('#v2Modal [data-action="tidy-go"]');
  await expect(page.locator('#v2Modal')).toBeHidden();
  await expect(page.locator('.mp-del').first()).toBeVisible();
  await expect(page.locator('#paneTrips')).toHaveClass(/tidying/);
});

test('여행이 하나도 없을 때는 설명 바로 아래에 만들기 버튼이 있다', async ({ page }) => {
  await open(page, 0, { width: 320, height: 568 });
  await expect(page.locator('#paneTrips .mp-none #mpAdd')).toHaveText('새 여행 만들기');
  await page.click('#mpAdd');
  await expect(page.locator('section[data-screen="editor"]')).toBeVisible();
});
