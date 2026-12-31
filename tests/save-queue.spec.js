const { test, expect } = require('./support/fixtures');

/* 저장이 막히거나 늦을 때: 고친 칸만 다시 보내고, 다른 여행이나 남이 고친 내용을 건드리지 않는다 */
const status = (page, doc) => page.evaluate((d) => fbDb.collection('app').doc('status').set(d), doc);
const off = { switches: { edit: { on: false } } };
const content = (page, id) => page.evaluate((t) => window.__test.dump()['trips/' + t + '/content/main'], id);
async function open(page, n = 1) {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const ids = await page.evaluate(async (k) => { const r = []; for (let i = 0; i < k; i++) r.push(await createTrip()); return r; }, n);
  await page.evaluate((t) => openTrip(t), ids[0]);
  return ids;
}
const editPlace = (page, v) => page.evaluate((x) => { const d = state.days[0], it = d.items[0]; it.place = x; queuePatch({ ['days.' + d.id + '.items.' + it.id + '.place']: x }); save(); }, v);
// 다른 일행이 그사이 고친 것: 일정 하나를 더하고, 첫 일정의 메모를 적고, 제목을 바꾼다
const mateEdits = (page, id) => page.evaluate(async (t) => {
  const c = window.__test.dump()['trips/' + t + '/content/main'], d = c.dayOrder[0], i = c.days[d].itemOrder[0];
  await tripContentRef(t).update({ ['days.' + d + '.items.mate1']: { time: '', place: '일행이 적은 곳', memo: '', expenses: [] }, ['days.' + d + '.itemOrder']: [i, 'mate1'], ['days.' + d + '.items.' + i + '.memo']: '일행이 적은 메모' });
  await tripMetaRef(t).set({ title: '일행이 바꾼 제목' }, { merge: true });
}, id);

test('막힌 동안 고친 것을 나중에 저장할 때, 그사이 일행이 고친 내용을 지우지 않는다', async ({ page }) => {
  const [id] = await open(page);
  await editPlace(page, '대릉원');
  await status(page, off);
  await page.waitForTimeout(30);
  await page.reload();                       // 막힌 채로 앱을 다시 연다
  await page.waitForTimeout(80);
  await mateEdits(page, id);
  await page.evaluate((t) => openTrip(t), id);
  await page.waitForTimeout(50);
  // 막힌 동안에도 일행이 고친 것과 내가 고친 것이 함께 보인다
  expect(await page.evaluate(() => state.days[0].items.map((i) => [i.place, i.memo]))).toEqual([['대릉원', '일행이 적은 메모'], ['일행이 적은 곳', '']]);
  await status(page, {});
  await page.waitForTimeout(80);
  const c = await content(page, id), d = c.days[c.dayOrder[0]];
  expect(d.itemOrder.map((i) => [d.items[i].place, d.items[i].memo])).toEqual([['대릉원', '일행이 적은 메모'], ['일행이 적은 곳', '']]);
  expect(await page.evaluate((t) => window.__test.dump()['trips/' + t].title, id)).toBe('일행이 바꾼 제목');
  expect(await page.evaluate(() => [cacheRead().dirty, Object.keys(unsavedLoad()).length])).toEqual([false, 0]);
});

test('막힌 동안에는 보기 화면의 체크 상자도 바뀌지 않고, 까닭을 알려 준다', async ({ page }) => {
  await open(page);
  await page.evaluate(async () => { state.notes = [{ id: 'n1', title: '준비물', content: '', kind: 'check', items: [{ id: 'k1', text: '여권', done: false }] }]; queuePatch({ noteOrder: ['n1'], 'notes.n1': clone(state.notes[0]) }); save(); await flushCloud(); });
  await status(page, off);
  await page.waitForTimeout(30);
  await page.evaluate(() => { v2ModalClose(); noteCheckItem('n1', 'k1', true); });
  await expect(page.locator('#v2ModalBody')).toContainText('지금은 여행을 고칠 수 없어요');
  expect(await page.evaluate(() => [state.notes[0].items[0].done, cacheRead().dirty])).toEqual([false, false]);
});

test('저장하지 못한 일행 변경이 다른 여행에 적히지 않는다', async ({ page }) => {
  const [a, b] = await open(page, 2);
  await page.evaluate((t) => { window.__test.denyWrite('trips/' + t + '/content/main'); queueTravelerAdd('민지'); state.travelers.push('민지'); save(); return flushCloud(); }, a);
  await page.evaluate((t) => openTrip(t), b);
  await page.waitForTimeout(30);
  expect(await page.evaluate(() => state.travelers)).not.toContain('민지');
  await page.evaluate((t) => { window.__test.allowWrite('trips/' + t + '/content/main'); state.title = '나'; save(); return flushCloud(); }, a);
  expect((await content(page, b)).travelers).not.toContain('민지');
  await page.evaluate((t) => openTrip(t), a);
  await page.waitForTimeout(50);
  expect((await content(page, a)).travelers).toContain('민지');
});

test('앞의 저장이 늦게 실패해도 나중에 적은 글이 남는다', async ({ page }) => {
  const [id] = await open(page);
  await page.evaluate((t) => {   // 저장을 붙잡아 두었다가 한꺼번에 실패시킨다
    window.__hold = []; window.__fail = true;
    const real = tripContentRef(t), proto = Object.getPrototypeOf(real), old = tripContentRef;
    tripContentRef = (x) => { const r = old(x), up = r.update.bind(r); r.update = (p) => window.__fail ? new Promise((_, no) => window.__hold.push(() => no(Object.assign(new Error('denied'), { code: 'permission-denied' })))) : up(p); return r; };
  }, id);
  await editPlace(page, '가');
  await page.evaluate(() => { flushCloud(); });
  await editPlace(page, '가나다');
  await page.evaluate(() => { flushCloud(); });
  await page.waitForTimeout(20);
  await page.evaluate(() => { window.__hold.splice(0).forEach((f) => f()); });
  await page.waitForTimeout(20);
  await page.evaluate(() => { window.__hold.splice(0).forEach((f) => f()); });
  await page.waitForTimeout(20);
  await page.evaluate(() => { window.__fail = false; return flushCloud(); });
  const c = await content(page, id), d = c.days[c.dayOrder[0]];
  expect(d.items[d.itemOrder[0]].place).toBe('가나다');
});

test('보내는 중에 더 적은 것은 저장된 것으로 치지 않고, 로그아웃할 때 알려 준다', async ({ page }) => {
  const [id] = await open(page);
  await page.evaluate(async () => { state.title = '경주 여행'; save(); await flushCloud(); });
  await page.evaluate(() => { const old = tripContentRef; window.__go = []; tripContentRef = (x) => { const r = old(x), up = r.update.bind(r); r.update = (p) => new Promise((ok, no) => window.__go.push(() => up(p).then(ok, no))); return r; }; });
  await editPlace(page, '가');
  await page.evaluate(() => { flushCloud(); });
  await editPlace(page, '가나');
  await page.evaluate(() => { window.__go.shift()(); });
  await page.waitForTimeout(30);
  expect((await content(page, id)).days).toBeTruthy();
  expect(await page.evaluate(() => [cacheRead().dirty, unsavedNames()])).toEqual([true, ['경주 여행']]);
});

test('통째로 저장할 것 안의 칸을 또 고치면 겹치지 않게 하나로 보낸다', async ({ page }) => {
  await open(page);
  const keys = await page.evaluate(() => {
    queuePatch({ 'days.x.items.i': { time: '', place: '', memo: '', expenses: [] } });
    queuePatch({ 'days.x.items.i.place': '첨성대' });
    queueExpenseAdd('days.x.items.i.expenses', [], { id: 'e1', name: '표', amount: 1 });
    const q = todos[currentTripId]; return [q.set, q.adds];
  });
  expect(keys).toEqual([{ 'days.x.items.i': { time: '', place: '첨성대', memo: '', expenses: [{ id: 'e1', name: '표', amount: 1 }] } }, {}]);
});

test('여행을 지우거나 로그아웃하면 보낼 것도 함께 없어진다', async ({ page }) => {
  const [a] = await open(page, 2);
  await page.evaluate(() => window.__test.setOffline(true));
  await editPlace(page, '가');
  await page.evaluate((t) => confirmDeleteTrip(t).catch(() => {}), a);
  expect(await page.evaluate((t) => [t in todos, localStorage.getItem('ttv2-unsaved-todo')], a)).toEqual([false, null]);
  await page.evaluate(() => logoutUser());
  expect(await page.evaluate(() => Object.keys(todos))).toEqual([]);
});

test('오래된 버전이라 초대에 응하지 못하면, 새로고침한 뒤 이어서 들어갈 수 있게 주소를 남긴다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    window.__test.seed('trips/inv', { ownerUid: 'h', members: ['h'], memberNames: { h: '방장' }, title: '초대 여행', startDate: '', endDate: '', dayCount: 1, inviteCode: 'CODE1' });
    window.__test.seed('app/status', { versions: { web: { min: '99.0.0' } } });
    return window.__test.signIn();
  });
  await page.waitForTimeout(50);
  await page.goto('/?join=inv&code=CODE1');
  await page.waitForTimeout(100);
  await expect(page.locator('#v2ModalBody')).toContainText('오래된 버전');
  expect(new URL(page.url()).searchParams.get('join')).toBe('inv');
});

test('분석 도구에는 초대 코드를 뗀 주소를 알려 준다', async ({ page }) => {
  await page.goto('/?join=trip9&code=SECRET&utm_source=blog');
  const set = await page.evaluate(() => (window.dataLayer || []).map((a) => Array.from(a)).find((a) => a[0] === 'set'));
  expect(set[1].page_location).toMatch(/\/\?utm_source=blog$/);
});

test('지운 일정과 링크를 되돌릴 때 새 버전이 더한 값을 지우지 않는다', async ({ page }) => {
  const [id] = await open(page);
  await page.evaluate(async (t) => { const c = window.__test.dump()['trips/' + t + '/content/main'], d = c.dayOrder[0], i = c.days[d].itemOrder[0];
    await tripContentRef(t).update({ ['days.' + d + '.items.' + i + '.place']: '불국사', ['days.' + d + '.items.' + i + '.geo']: { lat: 1 }, 'links.L': { label: '표', url: '', kind: 'k' }, linkOrder: ['L'] }); }, id);
  await page.waitForTimeout(30);
  await page.evaluate(() => { setMode('edit'); const d = state.days[0]; const undo = []; const real = showToast; showToast = (m, f) => { if (f) undo.push(f); }; deleteItem(d.id, d.items[0].id); deleteLink('L'); undo.forEach((f) => f()); showToast = real; return flushCloud(); });
  const c = await content(page, id), d = c.days[c.dayOrder[0]];
  expect(d.items[d.itemOrder[0]]).toMatchObject({ place: '불국사', geo: { lat: 1 } });
  expect(d.items[d.itemOrder[0]].id).toBeUndefined();
  expect(c.links.L).toEqual({ label: '표', url: '', kind: 'k' });
});

test('오늘의 미션을 꺼 둔 동안 계정을 지워도 적은 글이 기기에 남지 않는다', async ({ page }) => {
  await open(page);
  await page.evaluate(() => goBackToMypage());
  await status(page, { switches: { daily: { on: false } } });
  await page.waitForTimeout(30);
  await page.evaluate(() => { dailyFill('남기기 싫은 글'); });
  expect(await page.evaluate(() => localStorage.getItem('ttv2-daily') || '')).toContain('남기기 싫은 글');
  await page.locator('[data-action="go-settings"]:visible').first().click();
  await page.locator('#setDeleteAccount').click();
  await page.locator('#acctDelAgree').check();
  await page.locator('#acctDelGo').click();
  await expect(page.locator('section[data-screen="landing"]')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('ttv2-daily'))).toBeNull();
});

// 인터넷이 끊기면 저장은 실패하지도 끝나지도 않는다. 그 상태를 흉내 낸다
const hang = (page) => page.evaluate(() => { window.__real = tripContentRef; tripContentRef = (x) => { const r = window.__real(x); r.update = () => new Promise(() => {}); return r; }; });

test('끝나지 않은 저장을 두고 로그아웃해도, 다음에 로그인한 사람의 저장이 막히지 않는다', async ({ page }) => {
  await open(page);
  await hang(page);
  await editPlace(page, '가');
  await page.evaluate(() => { flushCloud(); });
  await page.evaluate(() => logoutUser());
  await page.waitForTimeout(50);
  await page.evaluate(() => { tripContentRef = window.__real; return window.__test.signIn({ uid: 'u2', displayName: '다음 사람', email: 'b@b.com' }); });
  await page.waitForTimeout(80);
  const id = await page.evaluate(async () => { const t = await createTrip(); await openTrip(t); return t; });
  await editPlace(page, '다음 사람의 장소');
  await page.waitForTimeout(1200);
  const c = await content(page, id), d = c.days[c.dayOrder[0]];
  expect(d.items[d.itemOrder[0]].place).toBe('다음 사람의 장소');
});

test('앞 여행의 저장이 밀려 있으면, 지금 여행에도 아직 저장되지 않았다고 알려 준다', async ({ page }) => {
  const [, b] = await open(page, 2);
  await hang(page);
  await editPlace(page, '가');
  await page.evaluate(() => { flushCloud(); });
  await page.evaluate((t) => openTrip(t), b);
  await editPlace(page, '나');
  await expect(page.locator('#syncStatus')).toHaveText(/클라우드 저장 안됨|인터넷 연결 확인/, { timeout: 8000 });
});

test('여행 목록에 있을 때 고치기가 다시 켜져도, 밀린 저장을 바로 보낸다', async ({ page }) => {
  const [id] = await open(page);
  await status(page, off);
  await page.waitForTimeout(30);
  await page.evaluate(() => v2ModalClose());
  await editPlace(page, '첨성대');
  await page.evaluate(() => { goBackToMypage(); currentTripId = null; });
  await status(page, {});
  await page.waitForTimeout(80);
  const c = await content(page, id), d = c.days[c.dayOrder[0]];
  expect(d.items[d.itemOrder[0]].place).toBe('첨성대');
});
