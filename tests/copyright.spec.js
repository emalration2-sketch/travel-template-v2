const fs = require('fs');
const path = require('path');
const { test, expect } = require('./support/fixtures');

// 저작권 줄은 코스믹 오브와 같은 꼴: `v{버전} · © 2027 Pixelroom` (사용자 12-24)
// 연도는 스토어에 처음 공개하는 해로 적어 둔다. 기기 날짜로 계산하지 않는다(사용자 2026-12-25)
const LINE = /^v\d+\.\d+\.\d+ · © 2027 Pixelroom$/;

test('표지는 로고 그림 없이 글자만, 맨 아래 한 줄은 「v버전 · © 2027 Pixelroom」', async ({ page }) => {
  await page.goto('/');
  const landing = page.locator('section[data-screen="landing"]');
  await expect(landing.locator('#landingLoginBtn')).toBeVisible();
  await expect(landing.locator('svg[aria-label="PIXEL ROOM"], .landing-logo')).toHaveCount(0);
  const line = landing.locator('.landing-copy');
  await expect(line).toHaveText(LINE);
  const v = await page.evaluate(() => APP_VERSION);
  await expect(line).toHaveText(`v${v} · © 2027 Pixelroom`);
});

test('설정 화면 맨 아래 저작권 줄도 같은 꼴', async ({ page }) => {
  await page.goto('/');
  const line = page.locator('section[data-screen="settings"] .set-legal-copy');
  await expect(line).toHaveText(LINE);
});

test('사용 가이드 꼬리말은 모두 「© 2027 Pixelroom」', async () => {
  const root = path.join(__dirname, '..', 'guide');
  const files = [];
  (function walk(d){ for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p); else if (f.name.endsWith('.html')) files.push(p);
  } })(root);
  expect(files.length).toBeGreaterThan(10);
  for (const f of files) {
    const html = fs.readFileSync(f, 'utf8');
    const foot = html.match(/<p>©[^<]*<\/p>/g) || [];
    expect(foot, path.relative(root, f)).toEqual(['<p>© 2027 Pixelroom</p>']);
  }
});
