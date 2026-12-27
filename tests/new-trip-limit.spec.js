const { test, expect } = require('./support/fixtures');
async function signedIn(page){
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.locator('#homeNav [data-tab="trips"]').click();
}

test('새 여행 만들기 → 편집기로, 목록에 1개', async ({ page }) => {
  await signedIn(page);
  await page.locator('#mpNewBtn').click();
  await expect(page.locator('section[data-screen="editor"]')).toBeVisible();
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' })); // 재라우팅
  await expect(page.locator('#mpCount')).toHaveText('1 / 5');
});

test('새 여행 만들기 → 마이페이지로 돌아가면 재조회 없이도 카드가 바로 보인다(회귀: createTrip 이 로컬 trips 목록도 갱신)', async ({ page }) => {
  await signedIn(page);
  await page.locator('#mpNewBtn').click();
  await expect(page.locator('section[data-screen="editor"]')).toBeVisible();
  await page.locator('#backToMypage').click();
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  // refreshTripList()/재로그인 없이, createTrip 이 남긴 로컬 side effect 만으로 바로 반영되어야 한다
  await expect(page.locator('#mpCount')).toHaveText('1 / 5');
  expect(await page.locator('.mp-card').count()).toBe(1);
});

test('새 여행 만들기 → loadTrip 재조회 없이 방금 만든 내용 그대로 편집기가 뜬다(회귀: 불필요한 왕복 제거)', async ({ page }) => {
  await signedIn(page);
  const calls = await page.evaluate(async () => {
    let calls = 0;
    const orig = loadTrip;
    window.loadTrip = function(...args){ calls++; return orig(...args); };
    document.getElementById('mpNewBtn').click();
    await new Promise(r => setTimeout(r, 50));
    return calls;
  });
  await expect(page.locator('section[data-screen="editor"]')).toBeVisible();
  expect(calls).toBe(0);
});

test('5개면 모달, 생성 안 됨', async ({ page }) => {
  await signedIn(page);
  await page.evaluate(() => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: ['a','b','c','d','e'] });
    ['a','b','c','d','e'].forEach(id => window.__test.seedTrip(id, { title: id, dayCount: 1 }));
  });
  await page.evaluate(async () => { await loadProfile(); await refreshTripList(); renderMypage(); });
  await page.locator('#mpNewBtn').click();
  await expect(page.locator('#v2Modal')).toBeVisible();
  await expect(page.locator('#v2ModalBody')).toContainText('여행계획은 최대 5개까지 저장할 수 있어요.');
  // 멤버십·결제는 없으므로 업그레이드를 안내하지 않는다(스토어 심사: 없는 유료 상품 안내 금지)
  await expect(page.locator('#v2ModalBody')).not.toContainText('멤버십');
  await expect(page.locator('section[data-screen="editor"]')).toBeHidden();
});

test('여행 한도 안내는 4개 언어 모두 한도만 알리고 멤버십·업그레이드를 말하지 않는다', async ({ page }) => {
  await page.goto('/');
  const msgs = await page.evaluate(() => LANGS.map(l => [l, I18N[l]['alert.tripLimit']]));
  for (const [lang, msg] of msgs) {
    expect(msg, lang).toContain('5');
    expect(msg, lang).not.toMatch(/멤버십|membership|upgrade|メンバーシップ|会员|升级/i);
  }
});
