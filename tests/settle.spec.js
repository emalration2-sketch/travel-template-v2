const { test, expect } = require('./support/fixtures');

// 정산: 누가 냈는지 고르면 서로 얼마씩 보내면 되는지 계산한다
const ex = (id, name, amount, currency, more = {}) => ({ id, name, amount: String(amount), currency, note: '', ...more });
const item = (id, place, expenses = []) => ({ id, time: '', place, memo: '', expenses });
const TRIP = (expenses, travelers = ['나', '지우', '민수']) => ({ title: '교토 여행', travelers, notes: [], links: [], attachments: [], days: [{ id: 'd1', date: '2027-04-30', label: '', items: [item('a1', '시장', expenses), item('a2', '카페')] }] });
async function open(page, trip, { mode = 'edit', meta = {}, me = 'u1' } = {}) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(({ T, meta }) => {
    ['u1', 'u2'].forEach(u => window.__test.seed('users/' + u, { avatarId: 'default', tripOrder: ['t1'] }));
    window.__test.seedTrip('t1', { title: T.title, startDate: '2027-04-30', endDate: '2027-04-30', dayCount: 1, data: JSON.stringify(T) });
    window.__test.seed('trips/t1', Object.assign(window.__test.dump()['trips/t1'], meta));
  }, { T: trip, meta });
  await page.evaluate(uid => window.__test.signIn({ uid, displayName: uid === 'u1' ? '홍길동' : '김지우', email: 'a@b.com' }), me);
  await expect(page.locator('#paneHome')).toBeVisible();
  await page.evaluate(async m => { await openTrip('t1'); setMode(m); }, mode);
  await page.waitForTimeout(60);
  await page.click('#editTabs [data-tab="expense"]');
}
const moves = page => page.locator('.settle-list li').evaluateAll(x => x.map(li => li.innerText.replace(/\s+/g, ' ').trim()));
const calc = (page, expenses, travelers) => page.evaluate(({ T }) => settle(T), { T: TRIP(expenses, travelers) });
const list = page => page.evaluate(async () => { await forceFlush(); return window.__test.dump()['trips/t1/content/main'].days.d1.items.a1.expenses; });

test('셈이 맞는다: 나머지 1원까지 합이 맞고, 보내는 횟수는 사람 수보다 적다', async ({ page }) => {
  await open(page, TRIP([]));
  const r = await calc(page, [ex('e1', '저녁', 10000, '원', { by: '나' }), ex('e2', '택시', 5000, '원', { by: '지우' }), ex('e3', '입장권', 4000, '원', { by: '민수', who: ['나', '민수'] })]);
  expect(r.none).toBe(0);
  const s = r.sums[0], total = (i) => s.each.reduce((a, x) => a + x[i], 0);
  expect([total(1), total(2)]).toEqual([19000, 19000]);
  expect(s.each).toEqual([['나', 10000, 7000], ['지우', 5000, 5000], ['민수', 4000, 7000]]);
  expect(s.moves, '나누어떨어지지 않은 몫 때문에 1원짜리 송금이 생기지 않는다').toEqual([['민수', '나', 3000]]);
  expect((await calc(page, [ex('e1', '저녁', 10000, '원', { by: '나' })])).sums[0].moves).toEqual([['지우', '나', 3333], ['민수', '나', 3333]]);
});

test('화폐마다 따로 셈하고, 달러는 센트까지, 환불과 뺀 사람도 맞게 셈한다', async ({ page }) => {
  await open(page, TRIP([]));
  const r = await calc(page, [ex('e1', '커피', 10, '달러', { by: '나' }), ex('e2', '환불', -3, '달러', { by: '나' }), ex('e3', '라멘', 900, '엔', { by: '지우', who: ['민수'] }), ex('e4', '빵', 5, '달러')], ['나', '지우', '민수']);
  expect(r.none).toBe(1);
  expect(r.sums.map(s => [s.cur, s.moves])).toEqual([['달러', [['지우', '나', 2.33], ['민수', '나', 2.33]]], ['엔', [['민수', '지우', 900]]]]);
});

test('서로 냈으면 상쇄되고, 딱 맞으면 보낼 것이 없다', async ({ page }) => {
  await open(page, TRIP([ex('e1', '점심', 8000, '원', { by: '나' }), ex('e2', '저녁', 8000, '원', { by: '지우' })], ['나', '지우']));
  await expect(page.locator('#settleBox')).toContainText('주고받을 돈이 없어요');
  await expect(page.locator('.settle-list li')).toHaveCount(0);
});

test('지출을 적을 때 낸 사람과 나눌 사람을 고르고, 다시 열면 그대로 골라져 있다', async ({ page }) => {
  await open(page, TRIP([]));
  await page.evaluate(() => openExpenseModal('d1', 'a1'));
  const by = page.locator('#mBy button'), who = page.locator('#mWho button');
  await expect(by).toHaveText(['나', '지우', '민수']);
  for (const i of [0, 1, 2]) { await expect(by.nth(i)).toHaveAttribute('aria-pressed', 'false'); await expect(who.nth(i)).toHaveAttribute('aria-pressed', 'true'); }
  await by.nth(1).click(); await who.nth(2).click();
  await page.fill('#mName', '점심'); await page.fill('#mAmount', '9000'); await page.click('#saveExpenseBtn');
  expect((await list(page))[0]).toMatchObject({ name: '점심', by: '지우', who: ['나', '지우'] });
  await expect(by.nth(1), '다음 지출도 같은 사람이 낸 것으로 시작한다').toHaveAttribute('aria-pressed', 'true');
  await expect(who.nth(2), '나눌 사람은 다시 모두로').toHaveAttribute('aria-pressed', 'true');
  await page.fill('#mName', '물'); await page.fill('#mAmount', '1000'); await page.click('#saveExpenseBtn');
  expect(Object.keys((await list(page))[1])).not.toContain('who');
  await page.locator('#modalEntries [data-action="edit-expense"]').first().click();
  await expect(by.nth(1)).toHaveAttribute('aria-pressed', 'true'); await expect(who.nth(2)).toHaveAttribute('aria-pressed', 'false');
  await by.nth(1).click(); await page.click('#saveExpenseBtn');   // 다시 누르면 고르지 않은 것으로
  expect((await list(page))[0].by).toBeUndefined();
});

test('나눌 사람을 모두 뺄 수는 없다', async ({ page }) => {
  await open(page, TRIP([], ['나', '지우']));
  await page.evaluate(() => openExpenseModal('d1', 'a1'));
  await page.locator('#mWho button').nth(0).click(); await page.locator('#mWho button').nth(1).click();
  await expect(page.locator('#mWho button').nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#miniToast')).toContainText('한 명');
});

test('지출 칸에 누가 누구에게 얼마인지 나오고, 셈한 까닭을 펼쳐 볼 수 있다', async ({ page }) => {
  await open(page, TRIP([ex('e1', '저녁', 30000, '원', { by: '나' }), ex('e2', '간식', 3000, '원')]), { mode: 'view' });
  expect(await moves(page)).toEqual(['지우 나 10,000원', '민수 나 10,000원']);
  await expect(page.locator('#settleBox')).toContainText('1건은 빼고');
  await page.locator('.settle-how summary').click();
  await expect(page.locator('.settle-how')).toContainText('30,000원');
  await expect(page.locator('.exp-row').first()).toContainText('낸 사람 나');
});

test('낸 사람을 한꺼번에 고를 수 있고, 보던 중에 골라도 보기 모드에 머문다', async ({ page }) => {
  await open(page, TRIP([ex('e1', '저녁', 30000, '원'), ex('e2', '간식', 3000, '원'), ex('e3', '선물', 500, '원', { by: '민수' })]), { mode: 'view' });
  await page.evaluate(() => { state.days[0].items[0].expenses.pop(); renderExpenseTab(); });
  await expect(page.locator('#settleBox')).toContainText('돈을 낸 사람을 고르면');
  await page.locator('[data-action="open-payers"]').click();
  await expect(page.locator('.payer-row')).toHaveCount(2);
  await page.locator('.payer-row').first().locator('button', { hasText: '지우' }).click();
  await expect(page.locator('.payer-row').first().locator('button', { hasText: '지우' })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.payer-all button', { hasText: '나' }).click();
  expect((await list(page)).map(e => e.by)).toEqual(['지우', '나']);
  await page.locator('#v2Modal [data-action="v2modal-close"]').click();
  await expect(page.locator('body')).toHaveClass(/mode-view/);
  expect(await moves(page)).toEqual(['민수 지우 11,000원', '나 지우 8,000원']);
});

test('혼자인 여행에는 정산이 끼어들지 않고, 함께 쓴 사람을 적으면 바로 셈한다', async ({ page }) => {
  await open(page, TRIP([ex('e1', '저녁', 30000, '원', { by: '나' })], ['나']), { meta: { members: ['u1', 'u2'], memberNames: { u1: '홍길동', u2: '김지우' } } });
  await expect(page.locator('.settle-list')).toHaveCount(0);
  await page.locator('[data-action="open-people"]').click();
  await page.locator('.people-add button', { hasText: '김지우' }).click();
  await expect(page.locator('#v2ModalBody')).toContainText('김지우');
  await page.fill('#peopleInput', '민수'); await page.keyboard.press('Enter');
  await page.locator('#v2Modal [data-action="v2modal-close"]').click();
  expect(await page.evaluate(async () => { await forceFlush(); return window.__test.dump()['trips/t1/content/main'].travelers; })).toEqual(['나', '김지우', '민수']);
  expect(await moves(page)).toEqual(['김지우 나 10,000원', '민수 나 10,000원']);
});

test('초대받은 사람의 화면에서 방장의 ‘나’는 방장 이름으로 나온다', async ({ page }) => {
  await open(page, TRIP([ex('e1', '저녁', 20000, '원', { by: '나' })], ['나', '지우']), { me: 'u2', mode: 'view', meta: { ownerUid: 'u1', members: ['u1', 'u2'], memberNames: { u1: '홍길동', u2: '김지우' } } });
  expect(await moves(page)).toEqual(['지우 홍길동 10,000원']);
  await expect(page.locator('#travelersWrap')).toContainText('홍길동');
});

test('정산 내용을 글로 복사할 수 있다', async ({ page }) => {
  await open(page, TRIP([ex('e1', '저녁', 30000, '원', { by: '나' })]), { mode: 'view' });
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); window.__copied = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async s => { window.__copied = s; } }, configurable: true }); });
  await page.locator('[data-action="settle-send"]').click();
  await expect(page.locator('#miniToast')).toContainText('복사');
  expect(await page.evaluate(() => window.__copied)).toBe('교토 여행 정산\n지우 → 나 10,000원\n민수 → 나 10,000원');
});

test('이름에 특수 글자가 있어도 글로만 나오고, 정산 글은 네 언어 모두 있다', async ({ page }) => {
  await open(page, TRIP([ex('e1', '저녁', 20000, '원', { by: '<img src=x>' })], ['<img src=x>', '"지우"']), { mode: 'view' });
  await expect(page.locator('#settleBox img')).toHaveCount(0);
  expect((await moves(page))[0]).toContain('<img src=x>');
  await page.evaluate(() => { setMode('edit'); openPayers(); openExpenseModal('d1', 'a1'); });
  await expect(page.locator('#mBy img')).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(WORDS).filter(k => k.startsWith('settle.') && (WORDS[k].length !== 4 || WORDS[k].some(x => !x))))).toEqual([]);
});

test('PDF에서도 정산이 다른 칸과 같은 자리에서 시작하고, 합계 숫자 아래가 잘리지 않는다', async ({ page }) => {
  await open(page, TRIP([ex('e1', '저녁', 30000, '원', { by: '나' })]));
  const r = await page.evaluate(() => { document.getElementById('printArea').classList.add('pdf-export'); showEditorTab('expense'); const p = (s, k) => parseFloat(getComputedStyle(document.querySelector(s))[k]); return { settle: [p('.settle', 'paddingLeft'), p('.settle', 'paddingRight'), p('.settle', 'marginBottom')], day: p('.exp-day', 'paddingLeft'), sum: p('.exp-summary', 'paddingBottom'), how: document.querySelector('.settle-how').offsetHeight }; });
  expect(r.settle).toEqual([r.day, r.day, 0]); expect(r.sum).toBeGreaterThan(8); expect(r.how).toBe(0);
});
