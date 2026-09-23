const { test, expect } = require('./support/fixtures');

// 회귀 배경: 해외(고지연) 환경에서 로그인 후 마이페이지 전환까지, 또는 "일정 만들기" 클릭 후
// 편집기 전환까지 아무 시각적 피드백 없이 몇 초~10여 초가 걸려 "버튼이 안 눌린다"고 오인되던 문제.
// (1) showBusy/hideBusy 카운터 + 지연 표시 로직 자체를 검증하고,
// (2) 로그인 버튼이 클릭 즉시 비활성화되어 중복 클릭(→ Firebase 팝업 충돌 오류)을 막는지 검증한다.

test('showBusy/hideBusy: 짧게 끝나면(지연시간 내) 오버레이가 아예 뜨지 않는다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { showBusy(); hideBusy(); });
  await page.waitForTimeout(500); // BUSY_SHOW_DELAY(400ms)보다 넉넉히 기다려도
  await expect(page.locator('#busyOverlay')).toBeHidden();
});

test('showBusy 후 일정 시간 지나면 오버레이가 뜨고, hideBusy 로 사라진다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { showBusy(); });
  await expect(page.locator('#busyOverlay')).toBeVisible({ timeout: 1000 });
  await page.evaluate(() => { hideBusy(); });
  await expect(page.locator('#busyOverlay')).toBeHidden();
});

test('중첩된 showBusy 호출은 카운터로 관리되어, 모두 hideBusy 되어야 오버레이가 사라진다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { showBusy(); showBusy(); });
  await expect(page.locator('#busyOverlay')).toBeVisible({ timeout: 1000 });
  await page.evaluate(() => { hideBusy(); });
  await expect(page.locator('#busyOverlay')).toBeVisible(); // 아직 depth=1 남음
  await page.evaluate(() => { hideBusy(); });
  await expect(page.locator('#busyOverlay')).toBeHidden();
});

test('withBusy: 프라미스가 끝나면 자동으로 hideBusy 된다(성공/실패 모두)', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => withBusy(Promise.resolve()));
  await expect(page.locator('#busyOverlay')).toBeHidden();

  await page.evaluate(() => withBusy(Promise.reject(new Error('x'))).catch(() => {}));
  await expect(page.locator('#busyOverlay')).toBeHidden();
});

test('로그인 버튼을 연속으로 두 번 클릭해도 로그인 시도는 한 번만 나간다(팝업 충돌 오류 방지)', async ({ page }) => {
  await page.goto('/');
  const dialogs = [];
  page.on('dialog', d => { dialogs.push(d.message()); d.dismiss(); });
  const calls = await page.evaluate(() => {
    let calls = 0;
    const orig = loginWithGoogle;
    window.loginWithGoogle = function(){ calls++; return orig(); };
    document.getElementById('landingLoginBtn').click();
    document.getElementById('landingLoginBtn').click();
    return calls;
  });
  expect(calls).toBe(1);
  expect(dialogs.length).toBe(0);
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
});

test('로그인 성공 후에는 버튼이 다시 활성화된다(재로그인 필요 시 대비)', async ({ page }) => {
  await page.goto('/');
  await page.locator('#landingLoginBtn').click();
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.evaluate(() => window.__test.signOut());
  await expect(page.locator('#landingLoginBtn')).toBeEnabled();
});
