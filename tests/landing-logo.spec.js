const { test, expect } = require('./support/fixtures');

// 픽셀룸 로고 M1a(움직이는 로고)는 첫 화면 아래쪽에만 둔다(사용자 12-24).
const LOGO = 'section[data-screen="landing"] .landing-logo';
const pixelX = (page) => page.locator(`${LOGO} svg rect`).getAttribute('x');

test('첫 화면 아래쪽에 픽셀룸 로고가 있고, 어두운 바탕용 색과 412:256 비율을 쓴다', async ({ page }) => {
  await page.goto('/');
  const box = page.locator(LOGO);
  await expect(box.locator('svg[aria-label="PIXEL ROOM"]')).toBeVisible();
  // © 줄보다 위, 첫 화면 꼬리말 안
  await expect(page.locator('section[data-screen="landing"] .landing-foot .landing-logo + .landing-copy')).toHaveCount(1);
  const { color, w, h } = await box.evaluate(el => {
    const r = el.getBoundingClientRect();
    return { color: getComputedStyle(el).color, w: r.width, h: r.height };
  });
  expect(color).toBe('rgb(241, 240, 250)');
  expect(w / h).toBeCloseTo(412 / 256, 2);
});

test('첫 화면에서는 노란 픽셀이 고리를 따라 돈다', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator(`${LOGO} svg`)).toBeVisible();
  const a = await pixelX(page);
  await page.waitForTimeout(700);
  expect(await pixelX(page)).not.toBe(a);
});

test('첫 화면을 떠나면 로고를 치우고, 돌아오면 하나만 다시 단다', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator(`${LOGO} svg`)).toHaveCount(1);
  await page.locator('#landingLoginBtn').click();
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await expect(page.locator(`${LOGO} svg`)).toHaveCount(0);
  await page.evaluate(() => window.__test.signOut());
  await expect(page.locator('section[data-screen="landing"]')).toBeVisible();
  await expect(page.locator(`${LOGO} svg`)).toHaveCount(1);
});

test('동작 줄이기 설정이면 멈춘 로고를 보여 준다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator(`${LOGO} svg`)).toBeVisible();
  const a = await pixelX(page);
  await page.waitForTimeout(700);
  expect(await pixelX(page)).toBe(a);
});

test('로고 파일은 앱과 같은 곳에서 받고, 오프라인 첫 화면용 캐시에도 들어 있다', async ({ page, request }) => {
  expect((await request.get('/pixelroom-logo.js')).ok()).toBeTruthy();
  const sw = await (await request.get('/sw.js')).text();
  expect(sw).toMatch(/SHELL\s*=\s*\[[^\]]*'pixelroom-logo\.js'/);
  await page.goto('/');
  await expect(page.locator('script[src="pixelroom-logo.js"]')).toHaveCount(1);
});
