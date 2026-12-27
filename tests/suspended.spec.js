const { test, expect } = require('./support/fixtures');

async function suspended(page, doc) {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const id = await page.evaluate(() => createTrip());
  await page.evaluate((d) => window.__test.seed('suspended/u1', d), doc);
  await page.reload();
  await page.waitForTimeout(80);
  return id;
}

test('정지된 계정으로 열면 안내와 이유가 뜨고, 이유는 글자로만 보인다', async ({ page }) => {
  await suspended(page, { reason: '<b>약관 위반</b>' });
  await expect(page.locator('#v2Modal')).toBeVisible();
  await expect(page.locator('#v2ModalBody')).toContainText('이용이 정지된 계정이에요');
  await expect(page.locator('#v2ModalBody')).toContainText('이유: <b>약관 위반</b>');
  await expect(page.locator('#v2ModalBody b')).toHaveCount(0);
});

test('정지된 계정은 새 여행을 못 만들고, 여행은 보기 모드로만 열린다', async ({ page }) => {
  const id = await suspended(page, {});
  await page.evaluate(() => v2ModalClose());
  await page.click('#homeNav [data-tab="trips"]');
  await page.click('#mpNewBtn');
  await expect(page.locator('#v2ModalBody')).toContainText('이용이 정지된 계정이에요');
  await page.evaluate(() => v2ModalClose());
  const n = await page.evaluate(() => Object.keys(window.__test.dump()).filter((k) => /^trips\/[^/]+$/.test(k)).length);
  expect(n).toBe(1);
  await page.evaluate((tid) => openTrip(tid), id);
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => currentMode)).toBe('view');
  await expect(page.locator('.mode-seg-opt[data-mode="edit"]')).toBeDisabled();
});

test('정지 여부를 못 읽어도 앱은 그대로 열린다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { window.__test.denyRead('suspended/u1'); return window.__test.signIn(); });
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => [currentScreen, suspension])).toEqual(['mypage', null]);
  await expect(page.locator('#v2Modal')).toBeHidden();
});
