const { test, expect } = require('./support/fixtures');

const owned = (page) => page.evaluate(() => (window.__test.dump()['users/u1'] || {}).ownedTrips);

test('여행을 만들고 지우면 서버의 "내가 만든 여행" 목록도 같이 바뀐다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const [a, b] = await page.evaluate(async () => [await createTrip(), await createTrip()]);
  expect(await owned(page)).toEqual([a, b]);
  await page.evaluate(() => saveProfile({ theme: 'b' })); // 설정 저장이 목록을 건드리지 않는다
  expect(await owned(page)).toEqual([a, b]);
  await page.evaluate((id) => deleteTrip(id), a);
  expect(await owned(page)).toEqual([b]);
});

test('이 기능 전에 만든 여행은 로그인할 때 목록에 채워지고, 참여만 한 여행은 들어가지 않는다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    window.__test.seedTrip('old1', { title: '옛 여행', data: '{"days":[]}' });
    window.__test.seed('trips/joined', { ownerUid: 'u9', members: ['u9', 'u1'], memberNames: {}, title: '남의 여행' });
    return window.__test.signIn();
  });
  await page.waitForTimeout(80);
  expect(await owned(page)).toEqual(['old1']);
});

test('여행 내용을 쓰다가 실패하면 만든 자취를 남기지 않는다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const left = await page.evaluate(async () => {
    window.firebase.firestore().collection; // 같은 저장소를 쓴다
    const real = tripContentRef;
    window.tripContentRef = (id) => Object.assign({}, real(id), { set: async () => { throw new Error('fail'); } });
    let failed = false;
    try { await createTrip(); } catch (e) { failed = true; }
    window.tripContentRef = real;
    const d = window.__test.dump();
    return { failed, trips: Object.keys(d).filter((k) => k.startsWith('trips/')), owned: d['users/u1'].ownedTrips };
  });
  expect(left).toEqual({ failed: true, trips: [], owned: [] });
});
