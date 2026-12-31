const { test, expect } = require('./support/fixtures');

// 픽셀룸 로딩 로고는 앱을 열 때 뜨는 "잠시만 기다려 주세요" 카드에만 넣는다(사용자 12-25).
// 여행 열기·로그인 버튼 같은 다른 대기에서는 지금처럼 동그라미만 돈다.
const CARD = '#busyOverlay .busy-card';
const LOGO = `${CARD} .busy-logo`;
const SVG = `${LOGO} svg[aria-label="PIXEL ROOM"]`;

// 로그인된 채로 앱을 다시 연다. 프로필 읽기를 ms 만큼 늦춰 로딩 시간을 만든다.
async function openSignedIn(page, ms){
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.evaluate(v => window.__test.setReadDelay('users/u1', v), ms);
  await page.reload();
}

test('앱을 열 때 로딩이 길면 카드에 동그라미 대신 픽셀룸 로고가 나온다', async ({ page }) => {
  await openSignedIn(page, 1500);
  await expect(page.locator(SVG)).toBeVisible();
  await expect(page.locator(`${CARD} .busy-spinner`)).toBeHidden();
  await expect(page.locator(CARD)).toContainText('잠시만 기다려 주세요');
  const m = await page.locator(LOGO).evaluate(el => {
    const r = el.getBoundingClientRect(), txt = el.parentElement.querySelector('[data-i18n="common.busy"]').getBoundingClientRect();
    return { color: getComputedStyle(el).color, w: r.width, h: r.height, gap: txt.top - r.bottom };
  });
  expect(m.color).toBe('rgb(11, 13, 36)'); // 밝은 카드에는 남색 로고
  expect(m.w / m.h).toBeCloseTo(412 / 256, 2);
  expect(m.h).toBeGreaterThanOrEqual(40); // 로고 최소 높이
  expect(m.gap).toBeGreaterThanOrEqual(m.h * 0.2); // 로고 둘레 여백: 높이의 20%
});

test('어두운 테마의 카드에서는 밝은 로고를 쓴다', async ({ page }) => {
  await openSignedIn(page, 1500);
  await expect(page.locator(SVG)).toBeVisible();
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'd'));
  expect(await page.locator(LOGO).evaluate(el => getComputedStyle(el).color)).toBe('rgb(241, 240, 250)');
});

test('로딩이 먼저 끝나도 로고 한 번은 끝까지 보여 주고 4초 안에 카드와 함께 사라진다', async ({ page }) => {
  await openSignedIn(page, 600);
  await expect(page.locator(SVG)).toBeVisible();
  const t0 = Date.now();
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible(); // 뒤에서는 이미 열려 있다
  expect(Date.now() - t0).toBeLessThan(1500);
  await expect(page.locator(SVG)).toBeVisible();
  await expect(page.locator('#busyOverlay')).toBeHidden({ timeout: 4000 });
  const took = Date.now() - t0;
  expect(took).toBeGreaterThan(1800);
  expect(took).toBeLessThan(4000);
  await expect(page.locator(`${LOGO} svg`)).toHaveCount(0);
});

test('앱을 연 뒤의 다른 대기에는 로고 없이 동그라미가 나온다', async ({ page }) => {
  await openSignedIn(page, 600);
  await expect(page.locator(SVG)).toBeVisible();
  await expect(page.locator('#busyOverlay')).toBeHidden({ timeout: 4000 });
  await page.evaluate(() => { showBusy(); });
  await expect(page.locator(`${CARD} .busy-spinner`)).toBeVisible();
  await expect(page.locator(`${LOGO} svg`)).toHaveCount(0);
  await page.evaluate(() => { hideBusy(); });
  await expect(page.locator('#busyOverlay')).toBeHidden();
});

test('첫 화면에서 로그인 버튼을 눌러 기다릴 때는 로고가 나오지 않는다', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('section[data-screen="landing"]')).toBeVisible();
  await page.evaluate(() => window.__test.setReadDelay('users/u1', 1200));
  await page.locator('#landingLoginBtn').click();
  await expect(page.locator(`${CARD} .busy-spinner`)).toBeVisible();
  await expect(page.locator(`${LOGO} svg`)).toHaveCount(0);
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await expect(page.locator('#busyOverlay')).toBeHidden();
});

test('금방 열리면 카드도 로고도 뜨지 않는다', async ({ page }) => {
  await openSignedIn(page, 0);
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.waitForTimeout(600);
  await expect(page.locator('#busyOverlay')).toBeHidden();
  await expect(page.locator(`${LOGO} svg`)).toHaveCount(0);
});

test('로고가 마무리되는 동안 다른 대기가 시작되면 카드는 남고 동그라미로 바뀐다', async ({ page }) => {
  await openSignedIn(page, 600);
  await expect(page.locator(SVG)).toBeVisible();
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.evaluate(() => { showBusy(); });
  await expect(page.locator(`${LOGO} svg`)).toHaveCount(0, { timeout: 4000 });
  await expect(page.locator(`${CARD} .busy-spinner`)).toBeVisible();
  await page.evaluate(() => { hideBusy(); });
  await expect(page.locator('#busyOverlay')).toBeHidden({ timeout: 500 });
});

test('동작 줄이기 설정이면 멈춘 로고를 보여 주고, 로딩이 끝나는 대로 닫는다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSignedIn(page, 1500);
  await expect(page.locator(SVG)).toBeVisible();
  const x = () => page.locator(`${SVG} rect`).getAttribute('x');
  const a = await x();
  await page.waitForTimeout(300);
  expect(await x()).toBe(a);
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await expect(page.locator('#busyOverlay')).toBeHidden({ timeout: 500 });
});

test('로고 움직임이 멈춰 버려도 카드가 앱을 계속 막지 않는다', async ({ page }) => {
  await openSignedIn(page, 1200);
  await expect(page.locator(SVG)).toBeVisible();
  await page.evaluate(() => { window.requestAnimationFrame = () => 1; });
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await expect(page.locator('#busyOverlay')).toBeHidden({ timeout: 4500 });
  await expect(page.locator(`${LOGO} svg`)).toHaveCount(0);
});

test('로고 파일을 못 받으면 동그라미로 기다린다', async ({ page }) => {
  await page.route('**/pixelroom-logo.js*', r => r.abort());
  await openSignedIn(page, 1200);
  await expect(page.locator(`${CARD} .busy-spinner`)).toBeVisible();
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await expect(page.locator('#busyOverlay')).toBeHidden({ timeout: 500 });
});

test('로고 파일은 앱과 같은 곳에서 받고, 오프라인용 캐시에도 들어 있다', async ({ page, request }) => {
  expect((await request.get('/pixelroom-logo.js')).ok()).toBeTruthy();
  const sw = await (await request.get('/sw.js')).text();
  expect(sw).toMatch(/SHELL\s*=\s*\[[^\]]*'pixelroom-logo\.js'/);
  await page.goto('/');
  await expect(page.locator('script[src^="pixelroom-logo.js?v="]')).toHaveCount(1);
});
