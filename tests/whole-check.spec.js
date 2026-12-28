const { test, expect } = require('./support/fixtures');

// 전체 기능을 써 보며 찾은 문제들: 되살아나는 초기화, 둘이 함께 쓸 때 사라지는 글, 말없이 아무 일도 없는 단추
const it = (id, place = '', more = {}) => Object.assign({ id, time: '', place, memo: '', expenses: [] }, more);
const TRIP = { title: '교토 여행', travelers: ['나', '지우'], attachments: [{ id: 'p1', name: '표', uploaderUid: 'u1' }],
  notes: [{ id: 'n1', title: '짐', mode: 'checklist', content: '', items: [{ id: 'c1', text: '여권', done: false }, { id: 'c2', text: '우산', done: false }] }],
  links: [{ id: 'l1', label: '숙소', url: 'https://example.com' }],
  days: [{ id: 'd1', date: '2027-04-30', label: '도착', items: [it('a1', '공항', { memo: '하루카' }), it('a2', '시장')] }] };
async function open(page, mode = 'edit', trip = TRIP) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(T => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: ['t1'] });
    window.__test.seedTrip('t1', { title: T.title, startDate: '2027-04-30', endDate: '2027-04-30', dayCount: 1, data: JSON.stringify(T) });
    window.__test.seed('trips/t1/att/p1', { name: '표', mime: 'image/jpeg', uploaderUid: 'u1', data: 'data:image/jpeg;base64,AA==' });
  }, trip);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
  await page.evaluate(async m => { await openTrip('t1'); setMode(m); }, mode);
  await page.waitForTimeout(60);
}
const server = (page, path = 'trips/t1/content/main') => page.evaluate(p => window.__test.dump()[p], path);
const other = (page, patch) => page.evaluate(async p => { await tripContentRef('t1').update(p); await new Promise(r => setTimeout(r, 20)); }, patch); // 다른 멤버가 저장한 것처럼
const flush = page => page.evaluate(() => forceFlush());
const toast = page => page.locator('#miniToast.show');
const newId = (page, tail) => page.evaluate(t => (Date.now() + 9e8).toString(36) + t, tail);

test('초기화하면 서버의 일정·메모·링크·사진도 지워지고, 새로 적은 것은 다시 열어도 남아 있다', async ({ page }) => {
  await open(page);
  page.on('dialog', d => d.accept());
  await page.locator('[data-action="reset"]:visible').click();
  await page.locator('#inputTitle').fill('새 여행');
  await page.locator('.tl-place').first().fill('새로 적은 곳');
  await flush(page);
  const c = await server(page);
  expect(JSON.stringify(c)).not.toMatch(/공항|시장|여권|example/);
  expect(c.travelers).toEqual(['나']);
  expect(await server(page, 'trips/t1/att/p1')).toBeUndefined();
  const again = await page.evaluate(async () => { const s = await loadTrip('t1'); return [s.title, s.days.map(d => d.items.map(i => i.place)), s.notes.length, s.links.length, s.attachments.length]; });
  expect(again).toEqual(['새 여행', [['새로 적은 곳']], 0, 0, 0]);
});

test('초기화 전에 함께하는 사람 화면에서도 지워진다고 알려 준다', async ({ page }) => {
  await open(page);
  const said = []; page.on('dialog', d => { said.push(d.message()); d.dismiss(); });
  await page.locator('[data-action="reset"]:visible').click();
  expect(said[0]).not.toMatch(/함께/);
  await page.evaluate(async () => { await tripMetaRef('t1').update({ members: ['u1', 'u2'] }); await new Promise(r => setTimeout(r, 30)); }); // 여행을 열어 둔 사이 누가 들어왔다
  await page.locator('[data-action="reset"]:visible').click();
  expect(said[1]).toMatch(/함께 쓰는 사람들의 화면/);
  expect(await page.evaluate(() => state.title)).toBe('교토 여행');
});

test('둘이 동시에 추가한 일정·날·메모·링크는 나중 순서표에 빠져 있어도 사라지지 않는다', async ({ page }) => {
  await open(page);
  const x = await newId(page, 'x');
  const r = await page.evaluate(x => {
    const item = { time: '', place: '먼저 추가', memo: '', expenses: [] };
    const s = contentDocToTripState({ dayOrder: ['d1'], noteOrder: [], linkOrder: [],
      days: { d1: { label: '', date: '', itemOrder: ['a1'], items: { a1: { time: '', place: 'A', memo: '', expenses: [] }, [x]: item } }, [x]: { label: '', date: '', itemOrder: [x], items: { [x]: item } } },
      notes: { [x]: { id: x, title: '메모', content: '' } }, links: { [x]: { label: 'L', url: '' } } });
    return [s.days.map(d => d.items.map(i => i.place)), s.notes.map(n => n.title), s.links.map(l => l.label)];
  }, x);
  expect(r).toEqual([[['A', '먼저 추가'], ['먼저 추가']], ['메모'], ['L']]);
});

test('지운 일정에 뒤늦게 저장된 글 조각이나 예전에 지운 것은 되살아나지 않는다', async ({ page }) => {
  await open(page);
  const x = await newId(page, 'x');
  const r = await page.evaluate(x => contentDocToTripState({ dayOrder: ['d1'], days: {
    d1: { label: '', date: '', itemOrder: ['a1'], items: { a1: { place: '조각만 남은 항목' }, [x]: { place: '조각' }, mxold000old: { time: '', place: '옛날에 지움', memo: '', expenses: [] } } }, [x]: { items: {} } } }).days, x);
  expect(r.length).toBe(1);
  expect(r[0].items).toEqual([{ id: 'a1', time: '', place: '조각만 남은 항목', memo: '', expenses: [] }]); // 순서표에 있으면 빈 칸을 채워 보여 준다
});

test('내가 방금 적은 것이 저장되기 전에 남의 변경이 도착해도 화면과 서버에서 사라지지 않는다', async ({ page }) => {
  await open(page, 'view');
  await page.click('#editTabs [data-tab="notes"]');
  const box = n => page.locator('.chk-row', { hasText: n }).locator('.chk-box');
  await box('여권').click();
  await other(page, { 'days.d1.items.a1.place': '남이 고친 공항' });
  expect(await page.evaluate(() => state.notes[0].items.map(i => i.done))).toEqual([true, false]); // 1초 뒤의 저장을 기다리지 않고 바로 본다
  await page.evaluate(() => [...document.querySelectorAll('.chk-row')].find(r => r.textContent.includes('우산')).querySelector('.chk-box').click());
  await flush(page);
  const c = await server(page);
  expect(c.notes.n1.items.map(i => i.done)).toEqual([true, true]);
  expect(c.days.d1.items.a1.place).toBe('남이 고친 공항');
});

test('같은 일정에 둘이 지출을 적으면 둘 다 남는다', async ({ page }) => {
  await open(page);
  await page.locator('[data-action="open-expense"]').first().click();
  await page.fill('#mName', '음료');
  await other(page, { 'days.d1.items.a1.expenses': [{ id: 'eB', name: '고기', amount: '30000', currency: '원', note: '' }] });
  await page.fill('#mAmount', '5000');
  await page.click('#saveExpenseBtn');
  await expect(page.locator('#modalEntries')).toContainText('고기');
  await flush(page);
  expect((await server(page)).days.d1.items.a1.expenses.map(e => e.name).sort()).toEqual(['고기', '음료']);
  await page.locator('#modalEntries [data-action="delete-expense"]').first().click();
  await flush(page);
  expect((await server(page)).days.d1.items.a1.expenses.length).toBe(1);
});

test('보고 있던 여행을 방장이 지우면 말해 주고 목록으로 돌아간다', async ({ page }) => {
  await open(page);
  const said = []; page.on('dialog', d => { said.push(d.message()); d.accept(); });
  await page.evaluate(async () => { await tripContentRef('t1').delete(); await new Promise(r => setTimeout(r, 30)); });
  expect(await page.evaluate(() => currentScreen)).toBe('mypage');
  expect(said.join()).toMatch(/이제 열 수 없어요/);
});

test('시만 골라도 시각이 저장되고, 시를 지우면 시각이 지워진다. 빈 칸은 시와 분이라고 적혀 있다', async ({ page }) => {
  await open(page);
  const [h, m] = [page.locator('.tl-time-edit select').first(), page.locator('.tl-time-edit select').nth(1)];
  expect(await h.locator('option').first().innerText()).toBe('시');
  expect(await m.locator('option').first().innerText()).toBe('분');
  await h.selectOption('09');
  expect(await page.evaluate(() => state.days[0].items[0].time)).toBe('09:00');
  await expect(m).toHaveValue('00');
  await h.selectOption('');
  expect(await page.evaluate(() => state.days[0].items[0].time)).toBe('');
  await expect(m).toHaveValue('');
});

test('없는 날짜는 저장하지 않고 알려 준 뒤 원래 날짜로 돌려놓는다', async ({ page }) => {
  await open(page);
  const d = page.locator('.day-date').first();
  for (const bad of ['20271345', '20270230', '2027']) {
    await d.fill(bad); await d.blur();
    await expect(toast(page)).toContainText('없는 날짜');
    expect((await toast(page).boundingBox()).height, '알림이 좁게 여러 줄로 쌓이지 않는다').toBeLessThan(70);
    await expect(d).toHaveValue('2027-04-30');
    expect(await page.evaluate(() => state.days[0].date)).toBe('2027-04-30');
  }
  await d.fill('20280229'); await d.blur();
  expect(await page.evaluate(() => state.days[0].date)).toBe('2028-02-29');
  await d.fill(''); await d.blur();
  expect(await page.evaluate(() => state.days[0].date)).toBe('');
});

test('날을 추가하면 마지막 날의 다음 날짜가 들어가고, 날짜가 없으면 비워 둔다', async ({ page }) => {
  await open(page);
  await page.locator('[data-action="add-day"]:visible').click();
  expect(await page.evaluate(() => state.days.map(d => d.date))).toEqual(['2027-04-30', '2027-05-01']);
  await flush(page);
  expect(Object.values((await server(page)).days).map(d => d.date).sort()).toEqual(['2027-04-30', '2027-05-01']);
  await page.evaluate(() => { state.days[1].date = ''; addDay(); });
  expect(await page.evaluate(() => state.days[2].date)).toBe('');
});

test('같은 이름의 여행자는 한 번만 들어간다', async ({ page }) => {
  await open(page);
  await page.fill('#newTravelerInput', ' 지우 ');
  await page.locator('[data-action="add-traveler"]:visible').click();
  expect(await page.evaluate(() => state.travelers)).toEqual(['나', '지우']);
  await expect(toast(page)).toContainText('이미 있는 이름');
});

test('지출에서 빠뜨린 칸이 있으면 무엇을 적어야 하는지 말해 준다', async ({ page }) => {
  await open(page);
  await page.locator('[data-action="open-expense"]').first().click();
  await page.fill('#mAmount', '500');
  await page.click('#saveExpenseBtn');
  await expect(toast(page)).toContainText('무엇에 썼는지');
  await expect(page.locator('#mName')).toBeFocused();
  await page.fill('#mName', '물'); await page.fill('#mAmount', '');
  await page.click('#saveExpenseBtn');
  await expect(toast(page)).toContainText('얼마를 썼는지');
  await expect(page.locator('#mAmount')).toBeFocused();
});

test('사진이 아닌 파일을 고르면 크기가 아니라 파일 종류를 말해 준다', async ({ page }) => {
  await open(page);
  const said = []; page.on('dialog', d => { said.push(d.message()); d.accept(); });
  await page.click('#editTabs [data-tab="materials"]');
  await page.setInputFiles('#attFileInput', { name: 'memo.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect.poll(() => said.length).toBe(1);
  expect(said[0]).toMatch(/JPG/);
  expect(said[0]).not.toMatch(/너무 커요/);
});

test('일정·메모·링크·지출을 지우면 되돌릴 수 있다', async ({ page }) => {
  await open(page);
  const undo = async () => { await expect(toast(page)).toContainText('삭제했어요'); await page.locator('#miniToast button').click(); await flush(page); };
  await page.locator('.item-del').first().click(); await undo();
  expect(await page.evaluate(() => state.days[0].items.map(i => i.place))).toEqual(['공항', '시장']);
  expect((await server(page)).days.d1.items.a1.memo).toBe('하루카');
  await page.click('#editTabs [data-tab="notes"]');
  await page.locator('[data-action="delete-note"]').first().click(); await undo();
  expect((await server(page)).notes.n1.items.length).toBe(2);
  await page.click('#editTabs [data-tab="materials"]');
  await page.locator('[data-action="delete-link"]').first().click(); await undo();
  expect((await server(page)).links.l1.url).toBe('https://example.com');
  await page.click('#editTabs [data-tab="schedule"]');
  await page.locator('[data-action="open-expense"]').first().click();
  await page.fill('#mName', '물'); await page.fill('#mAmount', '900'); await page.click('#saveExpenseBtn');
  await page.locator('#modalEntries [data-action="delete-expense"]').first().click(); await undo();
  expect((await server(page)).days.d1.items.a1.expenses.map(e => e.amount)).toEqual(['900']);
  await page.click('#modalOverlay [data-action="close-modal"]');
  await page.locator('[data-action="add-item"]').first().click(); // 아무것도 안 적은 칸은 조용히 지운다
  await page.waitForTimeout(50); await page.evaluate(() => document.getElementById('miniToast').classList.remove('show'));
  await page.locator('.tl-item .item-del').last().click();
  await expect(toast(page)).toHaveCount(0);
});

test('저장이 4초 넘게 안 끝나면 저장되지 않았다고 알리고, 끝나면 지운다', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { const real = tripContentRef('t1'); window.realRef = tripContentRef; window.tripContentRef = () => ({ update: () => new Promise(r => { window.letGo = r; }) }); });
  await page.locator('.tl-place').first().fill('인터넷이 끊긴 곳');
  await page.waitForTimeout(1500);
  await expect(page.locator('#syncStatus')).toHaveText('');
  await expect(page.locator('#syncStatus')).not.toHaveText('', { timeout: 6000 });
  await page.evaluate(() => { window.tripContentRef = window.realRef; window.letGo(); });
  await expect(page.locator('#syncStatus')).toHaveText('');
});

test('휴대폰 뒤로 가기는 앱을 닫지 않고 창, 설정, 여행, 첫 화면 순서로 한 단계씩 돌아간다', async ({ page }) => {
  await open(page);
  const at = () => page.evaluate(() => [document.getElementById('v2Modal').hidden ? '' : '창', getComputedStyle(document.getElementById('modalOverlay')).display === 'none' ? '' : '지출', currentScreen, currentScreen === 'mypage' ? homeTab : ''].filter(Boolean).join(' '));
  const back = async () => { await page.evaluate(() => history.back()); await page.waitForTimeout(80); return at(); };
  await page.locator('[data-action="open-expense"]').first().click();
  expect(await at()).toBe('지출 editor');
  expect(await back()).toBe('editor');
  await page.click('#editorOptBtn');
  await page.click('#setTheme');
  expect(await at()).toBe('창 settings');
  expect(await back()).toBe('settings');
  expect(await back()).toBe('editor');
  expect(await back()).toBe('mypage trips');
  expect(await back()).toBe('mypage home');
});

test('초대 링크로 처음 온 사람에게 초대받은 여행이 있다고 말해 준다', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.landing-login')).toBeVisible();
  await expect(page.locator('#landInvite')).toBeHidden();
  await page.goto('/?join=t9&code=abc');
  await expect(page.locator('#landInvite')).toBeVisible();
  await expect(page.locator('#landInvite')).toContainText('초대');
});

test('로그인 창을 그냥 닫으면 아무 말도 하지 않고, 실패하면 우리말로만 말한다', async ({ page }) => {
  await page.goto('/');
  const said = []; page.on('dialog', d => { said.push(d.message()); d.accept(); });
  const fail = code => page.evaluate(async code => { const a = firebase.auth(), real = a.signInWithPopup; a.signInWithPopup = async () => { throw Object.assign(new Error('Firebase: raw english (' + code + ')'), { code }); }; await loginWithGoogle(); a.signInWithPopup = real; }, code);
  await fail('auth/popup-closed-by-user'); await fail('auth/cancelled-popup-request');
  expect(said).toEqual([]);
  await fail('auth/popup-blocked'); await fail('auth/network-request-failed'); await fail('auth/internal-error');
  expect(said.length).toBe(3);
  expect(said[0]).toMatch(/팝업/); expect(said[1]).toMatch(/인터넷/);
  expect(said.join()).not.toMatch(/Firebase|english/);
});

test('준비물 목록 만들기를 두 번 눌러도 목록은 하나다', async ({ page }) => {
  await open(page);
  await page.click('#editTabs [data-tab="notes"]');
  for (let i = 0; i < 2; i++) await page.locator('[data-action="note-pack"]:visible').first().click();
  expect(await page.evaluate(() => state.notes.length)).toBe(2);
  await expect(toast(page)).toContainText('이미');
});

test('다른 도시 보기는 고를 수 있는 도시를 다 돌 때까지 같은 도시를 다시 보여 주지 않는다', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { goBackToMypage(); showHomeTab('home'); });
  const r = await page.evaluate(() => { Math.random = () => 0; const five = CITIES.slice(0, 5); window.cityPool = () => five; winCity = five[0]; winSeen = []; const n = five.length, seen = [winCity.id]; for (let i = 1; i < Math.min(n, 12); i++) { document.querySelector('[data-action="win-next"]').click(); seen.push(winCity.id); } return [n, seen.length, new Set(seen).size]; });
  expect(r[0]).toBe(5);
  expect(r[2]).toBe(r[1]);
});

test('비어 있는 날이 이어지면 안내는 한 번만 나오고 나머지 날은 짧다', async ({ page }) => {
  await open(page, 'view', { ...TRIP, days: ['2027-04-30', '2027-05-01', '2027-05-02'].map((date, i) => ({ id: 'd' + i, date, label: '', items: [it('a' + i)] })) });
  await expect(page.locator('.day-empty p:visible')).toHaveCount(1);
  await expect(page.locator('.day-empty .line-btn:visible')).toHaveCount(3);
  expect(await page.locator('.day-card').nth(1).evaluate(e => e.getBoundingClientRect().height)).toBeLessThan(100);
});

test('멤버 창에는 그림 글자가 없고 잠그기도 다른 단추와 같은 모양이다', async ({ page }) => {
  await open(page);
  await page.locator('[data-action="open-members"]:visible').first().click();
  const copy = page.locator('[data-action="copy-invite"]'), lock = page.locator('[data-action="toggle-lock"]');
  await expect(lock).toBeVisible();
  expect(await copy.innerText()).toBe('초대 링크 복사');
  const s = await lock.evaluate(e => [parseFloat(getComputedStyle(e).borderRadius), e.getBoundingClientRect().height]);
  expect(s[0]).toBeGreaterThan(8); expect(s[1]).toBeGreaterThanOrEqual(30);
});

test('공유 파일에서도 일정 메모와 메모에 적은 주소를 누를 수 있고, 적은 글이 화면 부품으로 바뀌지 않는다', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    state.days[0].items[0].memo = '지도 https://example.com/map <b>굵게</b>'; state.notes = [{ id: 'n2', title: '예약', mode: 'text', content: '표 https://example.com/ticket' }];
    const d = new DOMParser().parseFromString(buildStaticGuideHTML(state), 'text/html');
    return [[...d.querySelectorAll('a')].map(a => a.getAttribute('href')).filter(h => /example/.test(h)), d.querySelectorAll('.s-memo b').length, d.body.textContent.includes('<b>굵게</b>')];
  });
  expect(r).toEqual([['https://example.com/map', 'https://example.com/ticket', 'https://example.com'], 0, true]);
});

test('지출 합계는 소수점 아래까지 맞게 나온다', async ({ page }) => {
  await open(page, 'view', { ...TRIP, days: [{ id: 'd1', date: '', label: '', items: [it('a1', '카페', { expenses: [{ id: 'e1', name: '커피', amount: '3.5', currency: '달러' }, { id: 'e2', name: '빵', amount: '0.25', currency: '달러' }] })] }] });
  await page.click('#editTabs [data-tab="expense"]');
  await expect(page.locator('.sum-amt')).toHaveText('3.75');
});

test('막 적은 일정이나 날을 바로 지우면 서버에 글 조각이 남지 않는다', async ({ page }) => {
  await open(page);
  page.on('dialog', d => d.accept());
  await page.locator('.tl-place').first().fill('지울 곳');
  await page.locator('.tl-item .item-del').first().click();
  await page.locator('[data-action="add-day"]:visible').click();
  await page.locator('.day-label').last().fill('지울 날');
  await page.locator('.day-del').last().click();
  await flush(page);
  const c = await server(page);
  expect(Object.keys(c.days)).toEqual(['d1']);
  expect(Object.keys(c.days.d1.items)).toEqual(['a2']);
});
