const { test, expect } = require('./support/fixtures');

// 정책 원본은 픽셀룸 홈페이지(pixelroom.co.kr/#legal/travel-template/...)에 있고, 앱은 링크만 건다.
const BASE = 'https://pixelroom.co.kr/#legal/travel-template/';

test('표지: 이용약관·개인정보처리방침이 홈페이지 링크(새 창)', async ({ page }) => {
  await page.goto('/');
  const terms = page.locator('.landing-consent [data-legal="terms"]');
  const priv = page.locator('.landing-consent [data-legal="privacy"]');
  await expect(terms).toHaveAttribute('href', BASE + 'terms');
  await expect(priv).toHaveAttribute('href', BASE + 'privacy');
  await expect(terms).toHaveAttribute('target', '_blank');
  await expect(priv).toHaveAttribute('rel', /noopener/);
});

test('설정: 정책 링크 + 앱 내 법적 화면은 더 이상 없음', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { window.__test.seed('users/u1', { avatarId:'default', tripOrder:[] }); });
  await page.evaluate(() => window.__test.signIn({ uid:'u1', displayName:'김', email:'tester@example.com' }));
  await page.locator('#mpSettingsRow').click();
  await expect(page.locator('.set-legal [data-legal="terms"]')).toHaveAttribute('href', BASE + 'terms');
  await expect(page.locator('.set-legal [data-legal="privacy"]')).toHaveAttribute('href', BASE + 'privacy');
  expect(await page.locator('section[data-screen="terms"], section[data-screen="privacy"]').count()).toBe(0);
});
