const { test, expect } = require('./support/fixtures');

async function openEditor(page){
  await page.goto('/');
  await page.evaluate(() => {
    window.__test.seed('users/u1', { avatarId:'default', tripOrder:['t1'] });
    window.__test.seed('users/u1/trips/t1', { data: JSON.stringify({ title:'X', travelers:['나'],
      days:[{id:'d1',date:'',label:'',items:[]}], notes:[], links:[], attachments:[] }),
      title:'X', dayCount:1 });
  });
  await page.evaluate(() => window.__test.signIn({ uid:'u1', displayName:'홍길동', email:'a@b.com' }));
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.evaluate(() => openTrip('t1'));
  await expect(page.locator('section[data-screen="editor"]')).toBeVisible();
}

const wing = page => page.locator('#editTabs [data-tab="winging"]'), sched = page => page.locator('#editTabs [data-tab="schedule"]');

test('즉흥 탭을 누르면 서로 다른 할 일 두 가지가 나오고, 무엇인지 설명이 있다', async ({ page }) => {
  await openEditor(page);
  await expect(page.locator('#editView-winging')).toBeHidden();
  await wing(page).click();
  await expect(page.locator('#editView-winging')).toBeVisible();
  await expect(page.locator('#editView-schedule')).toBeHidden();
  await expect(wing(page)).toHaveClass(/active/);
  await expect(page.locator('#editView-winging .pane-tip')).toContainText('수집품');

  const t1 = await page.locator('#wingText1').textContent();
  const t2 = await page.locator('#wingText2').textContent();
  const inPool = await page.evaluate(([a, b]) => WINGING_PROMPTS.some(x => x[0] === a) && WINGING_PROMPTS.some(x => x[0] === b), [t1, t2]);
  expect(inPool).toBe(true);
  expect(t1).not.toBe(t2);

  await sched(page).click();
  await expect(page.locator('#editView-winging')).toBeHidden();
  await expect(page.locator('#editView-schedule')).toBeVisible();
  await expect(wing(page)).not.toHaveClass(/active/);
});

test('같은 날 다시 열면 같은 미션 2개가 유지된다', async ({ page }) => {
  await openEditor(page);
  await wing(page).click();
  const first1 = await page.locator('#wingText1').textContent();
  const first2 = await page.locator('#wingText2').textContent();

  await sched(page).click();
  await wing(page).click();  // 같은 날 다시

  await expect(page.locator('#wingText1')).toHaveText(first1);
  await expect(page.locator('#wingText2')).toHaveText(first2);
});

test('다시 뽑기를 누르면 미션이 계정 프로필에도 저장된다', async ({ page }) => {
  await openEditor(page);
  await wing(page).click();

  await page.locator('[data-action="reroll-winging"]').click();
  const t1 = await page.locator('#wingText1').textContent();
  const t2 = await page.locator('#wingText2').textContent();
  const inPool = await page.evaluate(([a, b]) => WINGING_PROMPTS.some(x => x[0] === a) && WINGING_PROMPTS.some(x => x[0] === b), [t1, t2]);
  expect(inPool).toBe(true);

  const saved = await page.evaluate(() => window.__test.dump()['users/u1']);
  expect(Array.isArray(saved.wingingPicks)).toBe(true);
  expect(saved.wingingPicks.length).toBe(2);
  expect(typeof saved.wingingDate).toBe('string');
  expect(saved.wingingDate.length).toBeGreaterThan(0);
});
