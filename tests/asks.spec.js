const { test, expect } = require('./support/fixtures');

// 일행 질문: 같은 질문에 각자 답하고, 내 답을 적어야 다른 사람의 답이 열린다(서버 규칙은 rules-tests/asks.rules.test.js)
const NOW = '2026-12-27T12:00:00+09:00';
async function open(page, { who = null, answers = {}, members = ['u1', 'u2'], start = '2027-04-30', end = '2027-05-02', me = 'u1' } = {}) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto('/');
  await page.evaluate(({ who, answers, members, start, end }) => {
    ['u1', 'u2'].forEach(u => window.__test.seed('users/' + u, { avatarId: 'default', tripOrder: ['t1'] }));
    window.__test.seedTrip('t1', { title: '교토 여행', startDate: start, endDate: end, dayCount: 1, data: JSON.stringify({ title: '교토 여행', travelers: ['나'], notes: [], links: [], attachments: [], days: [{ id: 'd1', date: start, label: '', items: [] }, { id: 'd2', date: end, label: '', items: [] }] }) });
    window.__test.seed('trips/t1', Object.assign(window.__test.dump()['trips/t1'], { ownerUid: 'u1', members, memberNames: { u1: '홍길동', u2: '김지우', u3: '박민수' }, inviteCode: 'c1' }));
    if (who) window.__test.seed('trips/t1/asks/who', Object.assign({ last: 'b01' }, who));
    Object.entries(answers).forEach(([k, t]) => window.__test.seed('trips/t1/asks/' + k.replace('/', '/by/'), { t }));
  }, { who, answers, members, start, end });
  await page.evaluate(uid => window.__test.signIn({ uid, displayName: '홍길동', email: 'a@b.com' }), me);
  await expect(page.locator('#paneHome')).toBeVisible();
  await page.evaluate(async () => { await openTrip('t1'); setMode('view'); });
  await page.waitForTimeout(60);
}
const tab = page => page.locator('#editTabs [data-tab="asks"]');
const dump = (page, p) => page.evaluate(p => window.__test.dump()['trips/t1/asks/' + p], p);
const cards = page => page.locator('#askList .ask-card');
const other = (page, q, t, day = '2026-12-27') => page.evaluate(async ({ q, t, day }) => { const b = firebase.firestore().batch(), at = firebase.firestore().doc('trips/t1').collection('asks'); b.set(at.doc(q).collection('by').doc('u2'), { t }); b.set(at.doc('who'), { [q]: { u2: day }, last: q }, { merge: true }); await b.commit(); await new Promise(r => setTimeout(r, 30)); }, { q, t, day });

test('오늘의 질문에 답하면 내 답이 저장되고, 다른 사람이 답하면 그 답이 열린다', async ({ page }) => {
  await open(page);
  await tab(page).click();
  await expect(page.locator('#editView-asks')).toContainText('내 답을 적으면 다른 사람의 답도');
  await expect(cards(page)).toHaveCount(1);
  const q = await cards(page).getAttribute('data-q');
  expect(q).toMatch(/^b\d\d$/);
  await cards(page).locator('input').fill('타코야키'); await page.keyboard.press('Enter');
  await expect(cards(page).first()).toContainText('타코야키');
  await expect(cards(page).first()).toContainText('김지우 님의 답을 기다리고');
  expect(await dump(page, q + '/by/u1')).toEqual({ t: '타코야키' });
  expect((await dump(page, 'who'))[q]).toEqual({ u1: '2026-12-27' });
  await other(page, q, '라멘');
  await expect(cards(page).first()).toContainText('라멘'); await expect(cards(page).first()).toContainText('김지우');
  await expect(cards(page).first()).not.toContainText('기다리고');
});

test('다른 사람이 먼저 답했으면 누가 답했는지만 보이고, 답하기 전에는 읽으러 가지도 않는다', async ({ page }) => {
  await open(page, { who: { b04: { u2: '2026-12-25' } }, answers: { 'b04/u2': '늦잠이 좋아' } });
  await expect(tab(page)).toHaveClass(/dot/);
  await tab(page).click();
  const c = page.locator('.ask-card[data-q="b04"]');
  await expect(c).toContainText('김지우 님이 답했어요');
  await expect(page.locator('#askList')).not.toContainText('늦잠이 좋아');
  expect(await page.evaluate(() => JSON.stringify(ask.texts))).not.toContain('늦잠');
  await expect(cards(page), '기다리는 질문과 오늘의 질문').toHaveCount(2);
  await expect(cards(page).first()).toHaveAttribute('data-q', 'b04');
  await c.locator('input').fill('일찍 나서기'); await c.locator('button', { hasText: '답하기' }).click();
  await expect(c).toContainText('늦잠이 좋아');
  await expect(tab(page)).not.toHaveClass(/dot/);
});

test('질문은 하루에 하나씩 나오고, 더 하고 싶으면 하나 더 볼 수 있다. 순서는 같은 여행이면 누구에게나 같다', async ({ page }) => {
  await open(page);
  await tab(page).click();
  const first = await cards(page).getAttribute('data-q');
  await cards(page).locator('input').fill('하나'); await page.keyboard.press('Enter');
  await expect(cards(page).locator('input')).toHaveCount(0);
  await page.locator('[data-action="ask-more"]').click();
  const second = await page.locator('.ask-card:has(input)').getAttribute('data-q');
  expect(second).not.toBe(first);
  await page.clock.setFixedTime(new Date('2026-12-28T12:00:00+09:00'));
  await page.evaluate(() => { ask.more = false; renderAsks(); });
  await expect(page.locator('.ask-card:has(input)'), '다음 날에는 저절로 새 질문').toHaveAttribute('data-q', second);
  const same = await page.evaluate(() => [askOrder('b', 't1').join(), askOrder('b', 't1').join(), askOrder('b', 't2').join()]);
  expect(same[0]).toBe(same[1]); expect(same[0]).not.toBe(same[2]);
});

test('여행 중과 다녀온 뒤에는 그때에 맞는 질문이 나온다', async ({ page }) => {
  await open(page, { start: '2026-12-26', end: '2026-12-28' });
  await tab(page).click();
  await expect(cards(page).first()).toHaveAttribute('data-q', /^o/);
  await page.clock.setFixedTime(new Date('2026-12-30T12:00:00+09:00')); await page.evaluate(() => renderAsks());
  await expect(cards(page).first()).toHaveAttribute('data-q', /^a/);
});

test('혼자인 여행이면 무엇인지 알려 주고 초대하게 한다', async ({ page }) => {
  await open(page, { members: ['u1'] });
  await tab(page).click();
  await expect(page.locator('#askList')).toContainText('초대한 사람이 들어오면');
  await expect(page.locator('#askList input')).toHaveCount(0);
  await page.locator('#askList [data-action="open-members"]').click();
  await expect(page.locator('.invite-copy-btn')).toBeVisible();
});

test('내 답은 고칠 수 있고, 적던 글은 다른 사람이 답해도 사라지지 않는다', async ({ page }) => {
  await open(page, { who: { b04: { u1: '2026-12-26', u2: '2026-12-26' } }, answers: { 'b04/u1': '일찍', 'b04/u2': '늦잠' } });
  await tab(page).click();
  const c = page.locator('.ask-card[data-q="b04"]');
  await expect(c).toContainText('늦잠');
  await c.locator('[data-action="ask-edit"]').click();
  await expect(c.locator('input')).toHaveValue('일찍');
  await c.locator('input').fill('아주 일찍'); await c.locator('button', { hasText: '답하기' }).click();
  await expect(c).toContainText('아주 일찍');
  expect((await dump(page, 'who')).b04.u1).toBe('2026-12-26');
  const now = page.locator('.ask-card:has(input)');
  await now.locator('input').fill('적는 중');
  await other(page, 'b09', '줄 서기');
  await expect(page.locator('.ask-card[data-q="b09"]')).toBeVisible();
  expect(await page.locator('.ask-card input').evaluateAll(x => x.map(i => i.value))).toContain('적는 중');
});

test('빈 답은 보내지 않고, 보내지 못하면 적은 글을 남긴 채 알려 준다', async ({ page }) => {
  await open(page);
  await tab(page).click();
  await cards(page).locator('button', { hasText: '답하기' }).click();
  await expect(page.locator('#miniToast')).toContainText('적어 주세요');
  await cards(page).locator('input').fill('라멘');
  await page.evaluate(() => window.__test.denyWrite('trips/t1/asks/who'));
  await cards(page).locator('button', { hasText: '답하기' }).click();
  await expect(page.locator('#miniToast')).toContainText('보내지 못했어요');
  await expect(cards(page).locator('input')).toHaveValue('라멘');
  expect(await dump(page, 'who')).toBeUndefined();
});

test('적은 글이 화면 부품으로 바뀌지 않고, 질문은 네 언어로 있다', async ({ page }) => {
  await open(page, { who: { b04: { u1: '2026-12-26', u2: '2026-12-26' } }, answers: { 'b04/u1': '나', 'b04/u2': '<img src=x onerror=alert(1)>' } });
  await tab(page).click();
  await expect(page.locator('.ask-card[data-q="b04"]')).toContainText('<img src=x');
  await expect(page.locator('#askList img')).toHaveCount(0);
  const r = await page.evaluate(() => ({ n: Object.keys(ASKS).length, bad: Object.entries(ASKS).filter(([k, v]) => !/^[boa]\d\d$/.test(k) || v.length !== 4 || v.some(x => !x || /\{|undefined/.test(x))).map(x => x[0]), words: Object.keys(WORDS).filter(k => k.startsWith('asks.') && (WORDS[k].length !== 4 || WORDS[k].some(x => !x))), dup: Object.values(ASKS).length - new Set(Object.values(ASKS).map(x => x[0])).size }));
  expect(r.n).toBeGreaterThanOrEqual(30); expect(r.bad).toEqual([]); expect(r.words).toEqual([]); expect(r.dup).toBe(0);
});

test('여행을 지우면 모두의 답이, 나가거나 내보내거나 계정을 지우면 그 사람의 답이 지워진다', async ({ page }) => {
  const seed = { who: { b04: { u1: '2026-12-26', u2: '2026-12-26' }, b01: { u2: '2026-12-25' } }, answers: { 'b04/u1': '일찍', 'b04/u2': '늦잠', 'b01/u2': '라멘' } };
  const left = () => page.evaluate(() => Object.keys(window.__test.dump()).filter(k => /\/by\//.test(k)));
  page.on('dialog', d => d.accept());
  await open(page, seed);
  await page.evaluate(() => kickMember('u2', '김지우'));
  expect(await left()).toEqual(['trips/t1/asks/b04/by/u1']);
  expect(await dump(page, 'who')).toMatchObject({ b04: { u1: '2026-12-26' }, b01: {} });
  await open(page, { ...seed, me: 'u2' });
  await page.evaluate(() => leaveTrip());
  expect(await left()).toEqual(['trips/t1/asks/b04/by/u1']);
  await open(page, { ...seed, me: 'u2' });
  await page.evaluate(() => deleteAccountData('u2'));
  expect(await left()).toEqual(['trips/t1/asks/b04/by/u1']);
  await open(page, seed);
  await page.evaluate(() => deleteTrip('t1'));
  expect(await left()).toEqual([]); expect(await dump(page, 'who')).toBeUndefined();
});

test('여행을 나와 다른 여행을 열면 앞 여행의 질문이 남아 있지 않다', async ({ page }) => {
  await open(page, { who: { b04: { u2: '2026-12-25' } } });
  await expect(tab(page)).toHaveClass(/dot/);
  await page.evaluate(async () => {
    goBackToMypage(); window.__test.seedTrip('t9', { title: '혼자', dayCount: 1, data: JSON.stringify({ title: '혼자', travelers: ['나'], notes: [], links: [], attachments: [], days: [{ id: 'd1', date: '', label: '', items: [] }] }) });
    await refreshTripList(); await openTrip('t9');
  });
  await page.waitForTimeout(60);
  await expect(tab(page)).not.toHaveClass(/dot/);
});

test('늦게 들어와 밀린 질문이 많아도 세 개까지만 보이고, 하나 답하면 다음 것이 나온다', async ({ page }) => {
  const who = Object.fromEntries(['b01', 'b02', 'b03', 'b05', 'b06', 'b07'].map((q, i) => [q, { u2: '2026-12-2' + i }]));
  await open(page, { who, answers: Object.fromEntries(Object.keys(who).map(q => [q + '/u2', '답 ' + q])) });
  await tab(page).click();
  const forms = () => page.locator('.ask-card:has(input)').evaluateAll(x => x.map(e => e.dataset.q));
  expect((await forms()).slice(0, 3)).toEqual(['b07', 'b06', 'b05']); expect(await forms()).toHaveLength(4);
  const last = page.locator('.ask-card[data-q="b05"] input'); await last.fill('적는 중');
  await other(page, 'b12', '홀가분');
  await expect(page.locator('.ask-card[data-q="b12"]')).toBeVisible();
  await expect(last, '적던 칸은 밀려나지 않는다').toHaveValue('적는 중');
  await page.locator('.ask-card[data-q="b07"] input').fill('노래'); await page.keyboard.press('Enter');
  await expect(page.locator('.ask-card[data-q="b07"]')).toContainText('답 b07');
  expect((await forms()).slice(0, 3)).toEqual(['b12', 'b06', 'b05']);
});
