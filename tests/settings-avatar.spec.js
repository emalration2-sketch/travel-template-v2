const { test, expect } = require('./support/fixtures');
async function signedIn(page){
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'kim@x.com' }));
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
}

test('상단 바 탭 → 설정, 계정 정보 노출', async ({ page }) => {
  await signedIn(page);
  await page.locator('#mpSettingsRow').click();
  await expect(page.locator('section[data-screen="settings"]')).toBeVisible();
  await expect(page.locator('#setName')).toHaveText('홍길동');
  await expect(page.locator('#setEmail')).toHaveText('kim@x.com');
  await expect(page.locator('#setLang')).toContainText('한국어');
  await expect(page.locator('#setTheme')).toContainText('새벽');
});

const face = (page, box) => page.locator(box + ' svg.face');
test('아바타 변경 → 팝업 → 저장 → 마이페이지 반영 + 영속', async ({ page }) => {
  await signedIn(page);
  await page.locator('#mpSettingsRow').click();
  await page.locator('#setAvatarRow').click();
  await page.locator('#v2Modal [data-avatar="bear"]').click();
  await expect(page.locator('#v2Modal [data-avatar="bear"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#v2Modal').getByText('저장', { exact: true }).click();
  await expect(face(page, '#setAvatarBig')).toHaveAttribute('data-face', 'bear');
  await page.locator('#setBack').click();
  await expect(face(page, '#mpAvatar')).toHaveAttribute('data-face', 'bear');
  expect(await page.evaluate(() => window.__test.dump()['users/u1'].avatarId)).toBe('bear');
});

test('아바타는 창가에 앉은 열여섯, 모두 그림이고 이름이 있다', async ({ page }) => {
  await signedIn(page);
  await page.locator('#mpSettingsRow').click();
  await page.locator('#setAvatarRow').click();
  const cells = page.locator('#v2Modal .av-cell');
  await expect(cells).toHaveCount(16);
  await expect(page.locator('#v2Modal .av-cell svg.face')).toHaveCount(16);
  const names = await cells.evaluateAll(a => a.map(x => x.getAttribute('aria-label')));
  expect(new Set(names).size).toBe(16);
  expect(names[0]).toBe('꾸리');
  expect(await page.locator('#v2ModalBody').innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
  // 같은 그림이 두 번 나와도 색 정의가 서로 섞이지 않는다
  const ids = await page.evaluate(() => [...document.querySelectorAll('svg.face [id]')].map(x => x.id));
  expect(new Set(ids).size).toBe(ids.length);
  // 화면을 넘지 않고, 저장 버튼이 보인다
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(page.locator('#v2Modal').getByText('저장', { exact: true })).toBeInViewport();
  expect(await page.evaluate(() => document.querySelector('.v2-modal').scrollWidth - document.querySelector('.v2-modal').clientWidth)).toBeLessThanOrEqual(0);
});

test('처음에는 꾸리, 다른 것을 골랐어도 꾸리로 돌아올 수 있다', async ({ page }) => {
  await signedIn(page);
  await expect(face(page, '#mpAvatar')).toHaveAttribute('data-face', 'default');
  await page.evaluate(() => saveProfile({ avatarId: 'cat' }));
  await page.locator('#mpSettingsRow').click();
  await expect(face(page, '#setAvatarBig')).toHaveAttribute('data-face', 'cat');
  await page.locator('#setAvatarRow').click();
  await page.locator('#v2Modal [data-avatar="default"]').click();
  await page.locator('#v2Modal').getByText('저장', { exact: true }).click();
  await expect(face(page, '#setAvatarBig')).toHaveAttribute('data-face', 'default');
});

test('예전에 원숭이를 고른 사람은 새 그림에서도 원숭이', async ({ page }) => {
  await signedIn(page); // 예전 저장값은 'fox' 인데 화면에는 원숭이가 나왔다
  expect(await page.evaluate(() => faceName('fox'))).toBe('원숭이');
  expect(await page.evaluate(() => faceName('없는것'))).toBe('꾸리');
});

test('로그아웃 → 표지', async ({ page }) => {
  await signedIn(page);
  await page.locator('#mpSettingsRow').click();
  await page.locator('#setLogout').click();
  await expect(page.locator('section[data-screen="landing"]')).toBeVisible();
});
