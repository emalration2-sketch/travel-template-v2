const { test, expect } = require('./support/fixtures');

// 달력 아이콘으로 고른 날짜도 직접 적은 날짜처럼 서버에 저장되어야 한다.
test('달력으로 고른 날짜가 저장된다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: ['t1'] });
    window.__test.seed('users/u1/trips/t1', { data: JSON.stringify({ title: '교토', travelers: ['나'],
      days: [{ id: 'd1', date: '', label: '', items: [] }], notes: [], links: [], attachments: [] }), title: '교토', dayCount: 1 });
  });
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '김', email: 'a@b.com' }));
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.evaluate(async () => { await openTrip('t1'); setMode('edit'); });
  await page.locator('.day-date-native').evaluate(el => { el.value = '2027-04-03'; el.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.evaluate(() => forceFlush());
  await page.evaluate(() => forceFlush());
  // 목록에 쓰는 요약이 아니라 여행 내용 문서에 들어가야 다시 열거나 일행이 볼 때 남아 있다.
  const day = await page.evaluate(() => Object.entries(window.__test.dump()).filter(([k]) => k.startsWith('trips/') && k.includes('/content')).map(([, v]) => v.days.d1.date));
  expect(day).toEqual(['2027-04-03']);
});
