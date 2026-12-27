const { test, expect } = require('./support/fixtures');
const fs = require('fs'), path = require('path');

async function openEditor(page) {
  await page.goto('/');
  await page.evaluate(() => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: ['t1'] });
    window.__test.seed('users/u1/trips/t1', { data: JSON.stringify({ title: 'X', travelers: ['나'],
      days: [{ id: 'd1', date: '2026-01-01', label: '', items: [{ id: 'i1', time: '18:30', place: '강가', memo: '', expenses: [] }] }], notes: [], links: [], attachments: [] }), title: 'X', dayCount: 1 });
  });
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '김', email: 'a@b.com' }));
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.evaluate(() => openTrip('t1'));
  await expect(page.locator('section[data-screen="editor"]')).toBeVisible();
}

test('테마를 바꾸면 여행 화면의 머리와 종이색이 바로 바뀐다', async ({ page }) => {
  await openEditor(page);
  const look = () => page.evaluate(() => [getComputedStyle(document.querySelector('.header-card')).backgroundImage, getComputedStyle(document.getElementById('editView-schedule')).backgroundColor, document.querySelector('meta[name="theme-color"]').content]);
  const seen = [];
  for (const th of ['a', 'b', 'c', 'd', 'e']) { await page.evaluate(t => applyTheme(t), th); seen.push(await look()); }
  for (const i of [0, 1, 2]) expect(new Set(seen.map(s => s[i])).size, String(i)).toBe(5);
});

test('아바타 원은 테마 색을 따른다', async ({ page }) => {
  await openEditor(page);
  const img = await page.evaluate(() => { renderSettings(); showScreen('settings'); return getComputedStyle(document.getElementById('setAvatarBig')).backgroundImage; });
  expect(img).toContain('linear-gradient');
});

test('style 블록에 흰 바탕 하드코딩이 인쇄용 밖에 남지 않았다', async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const style = html.slice(0, html.indexOf('</style>')).replace(/@media print\{[\s\S]*?\n  \}/, '');
  expect(style).not.toMatch(/background: ?#fff\b/);
});
