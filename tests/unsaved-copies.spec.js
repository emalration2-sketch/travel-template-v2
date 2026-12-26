const { test, expect } = require('./support/fixtures');

const place = (page, id) => page.evaluate((tid) => {
  const c = window.__test.dump()['trips/' + tid + '/content/main'];
  const d = c.days[c.dayOrder[0]];
  return d.items[d.itemOrder[0]].place;
}, id);
async function twoTrips(page) {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  return page.evaluate(async () => [await createTrip(), await createTrip()]);
}
// 인터넷이 끊긴 채로 첫 일정의 장소를 고친다
async function editOffline(page, id, text) {
  await page.evaluate((tid) => openTrip(tid), id);
  await page.evaluate((v) => {
    window.__test.setOffline(true);
    const d = state.days[0], it = d.items[0];
    it.place = v;
    queuePatch({ ['days.' + d.id + '.items.' + it.id + '.place']: v });
    save();
  }, text);
}

test('저장 전에 새로고침하고 다른 여행을 열어도, 앞 여행의 내용은 다시 열 때 되살아나 저장된다', async ({ page }) => {
  const [a, b] = await twoTrips(page);
  await editOffline(page, a, '저장 못 한 장소');
  await page.reload();
  await page.waitForTimeout(80);
  await page.evaluate((tid) => openTrip(tid), b);
  expect(await place(page, a)).toBe('');          // 아직 서버에는 없다
  await page.evaluate((tid) => openTrip(tid), a);
  expect(await page.evaluate(() => state.days[0].items[0].place)).toBe('저장 못 한 장소');
  expect(await place(page, a)).toBe('저장 못 한 장소');
  expect(await place(page, b)).toBe('');          // 다른 여행에 섞이지 않는다
  expect(await page.evaluate(() => unsavedLoad())).toEqual({});
});

test('두 여행 모두 저장이 안 된 채여도 둘 다 되살아난다', async ({ page }) => {
  const [a, b] = await twoTrips(page);
  await editOffline(page, a, '장소 A');
  await page.reload(); await page.waitForTimeout(80);
  await editOffline(page, b, '장소 B');
  await page.reload(); await page.waitForTimeout(80);
  await page.evaluate((tid) => openTrip(tid), a);
  await page.evaluate((tid) => openTrip(tid), b);
  expect(await place(page, a)).toBe('장소 A');
  expect(await place(page, b)).toBe('장소 B');
});

test('저장이 끝난 여행은 따로 보관하지 않는다', async ({ page }) => {
  const [a, b] = await twoTrips(page);
  await page.evaluate((tid) => openTrip(tid), a);
  await page.evaluate(async () => { state.title = '제목'; save(); await forceFlush(); });
  await page.evaluate((tid) => openTrip(tid), b);
  expect(await page.evaluate(() => unsavedLoad())).toEqual({});
});

test('로그아웃하거나 여행을 지우면 보관한 내용도 기기에서 지워진다', async ({ page }) => {
  const [a, b] = await twoTrips(page);
  await page.evaluate(([x, y]) => { unsavedKeep(x, '{}'); unsavedKeep(y, '{}'); }, [a, b]);
  await page.evaluate((id) => confirmDeleteTrip(id), a);
  expect(await page.evaluate(() => Object.keys(unsavedLoad()))).toEqual([b]);
  await page.evaluate(() => logoutUser());
  expect(await page.evaluate(() => localStorage.getItem('ttv2-unsaved-trips'))).toBeNull();
});
