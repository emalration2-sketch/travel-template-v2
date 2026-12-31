const { test, expect } = require('./support/fixtures');

async function opened(page, title) {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const id = await page.evaluate(() => createTrip());
  await page.evaluate((t) => openTrip(t), id);
  await page.evaluate(async (v) => { state.title = v; save(); await flushCloud(); }, title);
  return id;
}
const edit = (page, place) => page.evaluate((v) => { const d = state.days[0], it = d.items[0]; it.place = v; queuePatch({ ['days.' + d.id + '.items.' + it.id + '.place']: v }); save(); }, place);
const logout = async (page) => { await page.evaluate(() => { if (currentScreen === 'editor') goBackToMypage(); renderSettings(); showScreen('settings'); }); await page.click('#setLogout'); };
const signedOut = (page) => expect(page.locator('section[data-screen="landing"]')).toBeVisible();

test('모두 저장돼 있으면 묻지 않고 로그아웃한다', async ({ page }) => {
  await opened(page, '경주 여행');
  await logout(page);
  await signedOut(page);
});

test('아직 보내지 않은 내용은 로그아웃하기 전에 저장한다', async ({ page }) => {
  const id = await opened(page, '경주 여행');
  await edit(page, '대릉원');
  await logout(page);
  await signedOut(page);
  const c = await page.evaluate((t) => window.__test.dump()['trips/' + t + '/content/main'], id), d = c.days[c.dayOrder[0]];
  expect(d.items[d.itemOrder[0]].place).toBe('대릉원');
});

test('저장하지 못하면 어느 여행인지 알려 주고, 취소하면 내용이 그대로 남는다', async ({ page }) => {
  const id = await opened(page, '경주 여행');
  await page.evaluate(() => window.__test.setOffline(true));
  await edit(page, '대릉원');
  await logout(page);
  await expect(page.locator('#v2ModalBody')).toContainText('저장하지 못한 내용이 있어요', { timeout: 7000 });
  await expect(page.locator('#v2ModalBody')).toContainText('경주 여행');
  await page.click('#v2ModalActions [data-action="v2modal-close"]');
  await expect(page.locator('section[data-screen="settings"]')).toBeVisible();
  await page.evaluate(() => window.__test.setOffline(false));
  await page.evaluate((t) => openTrip(t), id);
  expect(await page.evaluate(() => state.days[0].items[0].place)).toBe('대릉원');
});

test('알고도 로그아웃을 고르면 기기에 남은 내용까지 지운다', async ({ page }) => {
  await opened(page, '경주 여행');
  await page.evaluate(() => window.__test.setOffline(true));
  await edit(page, '대릉원');
  await logout(page);
  await page.click('#v2ModalActions [data-action="logout-anyway"]', { timeout: 7000 });
  await signedOut(page);
  expect(await page.evaluate(() => [localStorage.getItem('ttv2-current-trip'), localStorage.getItem('ttv2-unsaved-trips')])).toEqual([null, null]);
});

test('보내는 답이 오지 않아도 몇 초 뒤에는 물어본다', async ({ page }) => {
  await opened(page, '경주 여행');
  await page.evaluate(() => { window.flushCloud = flushCloud = () => new Promise(() => {}); });   // 저장을 예약하기 전에 바꾼다
  await edit(page, '대릉원');
  await logout(page);
  await expect(page.locator('#v2ModalBody')).toContainText('저장하지 못한 내용이 있어요', { timeout: 7000 });
});

test('저장이 안 된 까닭이 수정 멈춤이면, 나중에 여행을 다시 열라고 알려 준다', async ({ page }) => {
  const id = await opened(page, '경주 여행');
  await page.evaluate((t) => window.__test.denyWrite('trips/' + t + '/content/main'), id);
  await edit(page, '대릉원');
  await page.evaluate(() => fbDb.collection('app').doc('status').set({ switches: { edit: { on: false } } }));
  await page.waitForTimeout(30);
  await page.evaluate(() => v2ModalClose());
  await logout(page);
  await expect(page.locator('#v2ModalBody')).toContainText('지금은 문제를 고치고 있어서 저장할 수 없어요', { timeout: 7000 });
});

test('보내지 못한 오늘의 미션 기록도 알려 준다', async ({ page }) => {
  await opened(page, '경주 여행');
  await page.evaluate(() => { window.__test.setOffline(true); dailyFill('산책'); });
  await logout(page);
  await expect(page.locator('#v2ModalBody')).toContainText('오늘의 미션 기록', { timeout: 7000 });
  await expect(page.locator('#v2ModalBody')).toContainText('로그아웃하지 않고 인터넷에 연결하면 저장돼요.');
});

test('설정의 문의하기에서 메일 주소를 보고 복사하고 메일을 쓸 수 있다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await opened(page, '경주 여행');
  await page.evaluate(() => { goBackToMypage(); renderSettings(); showScreen('settings'); });
  await page.click('#setHelp');
  await expect(page.locator('#v2ModalBody')).toContainText('hello@pixelroom.co.kr');
  const href = await page.locator('#v2ModalActions a').getAttribute('href');
  expect(href).toMatch(/^mailto:hello@pixelroom\.co\.kr\?subject=/);
  expect(decodeURIComponent(href)).toContain('v' + await page.evaluate(() => APP_VERSION));
  await page.click('[data-action="help-copy"]');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('hello@pixelroom.co.kr');
});
