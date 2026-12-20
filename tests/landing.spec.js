const { test, expect } = require('./support/fixtures');

test('표지에 소개 + 로그인 버튼', async ({ page }) => {
  await page.goto('/');
  const landing = page.locator('section[data-screen="landing"]');
  await expect(landing.getByText('Travel Template', { exact: true })).toBeVisible();
  await expect(landing.locator('#landingLoginBtn')).toBeVisible();
});

test('로그인 버튼 클릭 → mypage', async ({ page }) => {
  await page.goto('/');
  await page.locator('#landingLoginBtn').click();
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
});

test('표지의 공유 소개는 실제 동작대로 링크가 아니라 PDF·파일 공유라고 말한다', async ({ page }) => {
  await page.goto('/');
  // 「공유하기」는 링크를 만들지 않고 안내 파일(HTML)을 만들어 보낸다(shareGuide)
  const expected = {
    ko: '완성한 계획을 PDF·파일로 공유',
    en: 'Share your finished plan as a PDF or file',
    ja: '完成した計画をPDFやファイルで共有',
    zh: '将完成的计划以 PDF 或文件分享',
  };
  const actual = await page.evaluate(() => Object.fromEntries(LANGS.map(l => [l, I18N[l]['landing.feat.share']])));
  expect(actual).toEqual(expected);
  await expect(page.locator('section[data-screen="landing"] [data-i18n="landing.feat.share"]')).toHaveText(expected.ko);
});
