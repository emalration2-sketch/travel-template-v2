const { test, expect } = require('./support/fixtures');

/* 급한 버그 대응(sky/guard.js): 기능 끄기, 최소 버전, 새 버전 안내, 오류 기록, 앱이 안 켜질 때 */
const off = (k, more) => ({ switches: { [k]: { name: k, on: false, ...more } } });
const min = (v) => ({ versions: { web: { name: '웹', min: v, latest: v } } });
const status = (page, doc) => page.evaluate((d) => fbDb.collection('app').doc('status').set(d), doc);
async function start(page, doc) {   // 여행이 하나 있는 사람이 앱을 새로 연 모습
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const id = await page.evaluate(() => createTrip());
  if (doc) await page.evaluate((d) => window.__test.seed('app/status', d), doc);
  await page.reload();
  await page.waitForTimeout(80);
  return id;
}
const content = (page, id) => page.evaluate((t) => window.__test.dump()['trips/' + t + '/content/main'], id);
const body = (page) => page.locator('#v2ModalBody');
const bar = (page) => page.locator('#stopBar');
const errors = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ttv2-errors') || '[]'));

test('app/status 문서가 없으면 아무 안내도 없고 모두 된다', async ({ page }) => {
  const id = await start(page);
  await expect(bar(page)).toBeHidden();
  await expect(page.locator('#v2Modal')).toBeHidden();
  await page.evaluate((t) => openTrip(t), id);
  await page.evaluate(() => setMode('edit'));
  expect(await page.evaluate(() => currentMode)).toBe('edit');
});

test('수정을 끄면 여행은 보기로만 열리고, 위쪽 띠에서 까닭을 볼 수 있다', async ({ page }) => {
  const id = await start(page, off('edit'));
  await expect(page.locator('#v2Modal')).toBeHidden();
  await expect(bar(page)).toContainText('지금은 여행을 볼 수만 있어요');
  await page.evaluate((t) => openTrip(t), id);
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => { setMode('edit'); return currentMode; })).toBe('view');
  await expect(page.locator('.mode-seg-opt[data-mode="edit"]')).toBeDisabled();
  await bar(page).locator('button').click();
  await expect(body(page)).toContainText('지금은 여행을 고칠 수 없어요');
});

test('안내 글을 따로 적어 두면 그 글이 글자로만 보이고, 다른 언어 화면에는 기본 안내가 나온다', async ({ page }) => {
  await start(page, off('create', { message: '<b>오후 3시</b>까지 새 여행을 만들 수 없어요.' }));
  await page.click('#homeNav [data-tab="trips"]');
  await page.click('#mpNewBtn');
  await expect(body(page)).toContainText('<b>오후 3시</b>까지 새 여행을 만들 수 없어요.');
  await expect(body(page).locator('b')).toHaveCount(0);
  await page.evaluate(() => { v2ModalClose(); setLang('en', true); });
  await page.click('#mpNewBtn');
  await expect(body(page)).toContainText('You can’t create a trip right now');
});

test('새 여행, 초대, 사진, 일행 질문, 오늘의 미션, 광고를 하나씩 끌 수 있다', async ({ page }) => {
  const id = await start(page);
  const says = { create: ['새 여행을 만들 수 없어요', () => handleNewTrip()], join: ['초대받은 여행에 들어갈 수 없어요', () => joinTrip('other', 'x')],
    attach: ['사진을 올릴 수 없어요', () => addAttachment(new File(['x'], 'a.png'))], asks: ['질문에 답할 수 없어요', () => sendAsk('b01')],
    daily: ['오늘의 미션을 완료할 수 없어요', () => fillHome('산책')], ad: ['광고를 볼 수 없어요', () => openAd('2026-01-01')] };
  await page.evaluate((t) => openTrip(t), id);
  for (const [k, [say, run]] of Object.entries(says)) {
    await status(page, off(k));
    await page.waitForTimeout(20);
    await page.evaluate(() => v2ModalClose());
    const before = await page.evaluate(() => JSON.stringify(window.__test.dump()));
    await page.evaluate(run);
    await expect(body(page), k).toContainText(say);
    expect(await page.evaluate(() => JSON.stringify(window.__test.dump())), k).toBe(before);
    await expect(bar(page), k).toBeHidden();   // 수정이 되는 동안에는 띠가 없다
  }
});

test('오늘의 미션을 끄기 전에 못 보낸 기록은 기기에 남았다가, 다시 켜면 저장된다', async ({ page }) => {
  await start(page);
  await page.evaluate(() => window.__test.setOffline(true));
  await page.evaluate(() => { dailyFill('산책'); });
  await page.waitForTimeout(30);
  await page.evaluate(() => window.__test.setOffline(false));
  await status(page, off('daily'));
  await page.evaluate(() => dailySend());
  const saved = () => page.evaluate(() => Object.keys(window.__test.dump()).filter((k) => /daily\/20/.test(k)).length);
  expect(await saved()).toBe(0);
  expect(await page.evaluate(() => dailyPending())).toBe(true);
  await status(page, {});
  await page.waitForTimeout(50);
  expect(await saved()).toBe(1);
});

test('고치는 도중에 수정이 꺼지면 보기로 바뀌고 알려 준다. 다시 켜면 못 보낸 내용이 저장된다', async ({ page }) => {
  const id = await start(page);
  await page.evaluate((t) => openTrip(t), id);
  await page.evaluate(() => setMode('edit'));
  await page.evaluate((t) => {
    window.__test.denyWrite('trips/' + t + '/content/main');
    const d = state.days[0], it = d.items[0]; it.place = '첨성대';
    queuePatch({ ['days.' + d.id + '.items.' + it.id + '.place']: '첨성대' }); save();
  }, id);
  await status(page, off('edit'));
  await page.waitForTimeout(30);
  expect(await page.evaluate(() => currentMode)).toBe('view');
  await expect(body(page)).toContainText('지금은 여행을 고칠 수 없어요');
  await page.evaluate(() => flushCloud());
  await page.evaluate((t) => window.__test.allowWrite('trips/' + t + '/content/main'), id);
  await status(page, {});
  await page.waitForTimeout(60);
  await expect(bar(page)).toBeHidden();
  await expect(page.locator('.mode-seg-opt[data-mode="edit"]')).toBeEnabled();
  const c = await content(page, id), d = c.days[c.dayOrder[0]];
  expect(d.items[d.itemOrder[0]].place).toBe('첨성대');
});

test('스위치를 못 읽으면 마지막으로 읽은 값을 쓰고, 그것도 없으면 평소대로 연다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { window.__test.denyRead('app/status'); return window.__test.signIn(); });
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => [currentScreen, editStop()])).toEqual(['mypage', false]);
  await page.evaluate(() => { window.__test.allowRead('app/status'); return window.__test.signOut(); });
  await page.evaluate((d) => window.__test.seed('app/status', d), off('edit'));
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  await page.evaluate(() => { window.__test.denyRead('app/status'); return window.__test.signOut(); });
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => editStop())).toBe(true);
});

test('스위치 답이 늦어도 앱은 기다리지 않고 열린다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { const real = fbDb.collection; fbDb.collection = (p) => p === 'app' ? { doc: () => ({ onSnapshot: () => () => {} }) } : real(p); return window.__test.signIn(); });
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible({ timeout: 2500 });
});

test('모양이 틀린 값은 아무것도 막지 않는다', async ({ page }) => {
  await start(page, { switches: 'x', versions: { web: { min: '곧' }, ios: 3 } });
  expect(await page.evaluate(() => [editStop(), tooOld(), newerOut()])).toEqual([false, false, false]);
  await status(page, { switches: { edit: 'x', create: null }, versions: null });
  await page.waitForTimeout(20);
  expect(await page.evaluate(() => [editStop(), tooOld(), newerOut()])).toEqual([false, false, false]);
});

test('버전은 숫자로 견준다. 1.10 은 1.9 보다 새 버전이다', async ({ page }) => {
  await page.goto('/');
  expect(await page.evaluate(() => [verNo('1.10.0') > verNo('1.9.9'), verNo('2.0.0') > verNo('1.99.99'), verNo('1.1.0') === verNo('1.1.0'), verNo('곧'), verNo(null)])).toEqual([true, true, true, 0, 0]);
});

test('최소 버전보다 낮으면 알려 주고 보기만 되게 한다. 여행 보기, 설정, 문의, 계정 삭제는 그대로다', async ({ page }) => {
  const id = await start(page, min('99.0.0'));
  await expect(body(page)).toContainText('오래된 버전');
  await expect(page.locator('#v2ModalActions [data-action="app-refresh"]')).toHaveText('새로고침');
  await page.evaluate(() => v2ModalClose());
  await expect(bar(page)).toContainText('오래된 버전');
  await page.evaluate((t) => openTrip(t), id);
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => [currentScreen, currentMode])).toEqual(['editor', 'view']);
  await page.evaluate(() => { goBackToMypage(); });
  await page.click('.line-btn[data-action="go-settings"]');
  await page.click('#setHelp');
  await expect(body(page)).toContainText('hello@pixelroom.co.kr');
  await page.evaluate(() => v2ModalClose());
  await page.click('#setDeleteAccount');
  await expect(page.locator('#acctDelGo')).toBeVisible();
});

test('받을 수 있는 새 버전이 있으면 띠로 알려 주고, 닫으면 다시 나오지 않는다', async ({ page }) => {
  await start(page, { versions: { web: { min: null, latest: '99.0.0' } } });
  await expect(page.locator('#v2Modal')).toBeHidden();
  await expect(bar(page)).toContainText('새 버전이 나왔어요');
  await expect(bar(page).locator('[data-action="app-refresh"]')).toBeVisible();
  await bar(page).locator('[data-action="bar-close"]').click();
  await expect(bar(page)).toBeHidden();
  await status(page, { versions: { web: { latest: '99.0.0' } } });
  await page.waitForTimeout(20);
  await expect(bar(page)).toBeHidden();
});

test('새로고침 단추는 적던 내용을 먼저 저장하고 다시 연다', async ({ page }) => {
  const id = await start(page, { versions: { web: { latest: '99.0.0' } } });
  await page.evaluate((t) => openTrip(t), id);
  await page.evaluate(() => { const d = state.days[0], it = d.items[0]; it.place = '황리단길'; queuePatch({ ['days.' + d.id + '.items.' + it.id + '.place']: '황리단길' }); save(); window.__old = 1; });
  await bar(page).locator('[data-action="app-refresh"]').click();
  await page.waitForFunction(() => !window.__old);
  const c = await content(page, id), d = c.days[c.dayOrder[0]];
  expect(d.items[d.itemOrder[0]].place).toBe('황리단길');
});

test('여행 내용을 저장할 때 앱 버전과 종류를 같이 보낸다', async ({ page }) => {
  const id = await start(page);
  const v = await page.evaluate(() => APP_VERSION);
  expect((await content(page, id)).app).toMatchObject({ os: 'web', v });
  await page.evaluate((t) => tripContentRef(t).update({ app: firebase.firestore.FieldValue.delete() }), id);
  await page.evaluate((t) => openTrip(t), id);
  await page.evaluate(async () => { queueTravelerAdd('민지'); save(); await flushCloud(); });
  const c = await content(page, id);
  expect(c.travelers).toContain('민지');
  expect(c.app).toMatchObject({ os: 'web', v });
});

test('서비스 워커 이름의 버전은 앱 버전과 같다(배포할 때 둘 다 올린다)', async ({ page, request }) => {
  await page.goto('/');
  const sw = await (await request.get('/sw.js')).text(), v = await page.evaluate(() => APP_VERSION);
  expect(sw).toContain(`const CACHE = 'tt-shell-${v}'`);
  // 사이트가 파일을 10분 동안 기기에 보관하게 해서, 주소에 번호가 없으면 새 화면이 옛 파일과 섞인다.
  const own = await page.evaluate(() => [...document.querySelectorAll('script[src], link[rel="stylesheet"]')].map((x) => x.getAttribute('src') || x.getAttribute('href')).filter((u) => !/^https?:/.test(u)));
  expect(own.length).toBeGreaterThan(20);
  expect(own.filter((u) => !u.endsWith('?v=' + v))).toEqual([]);
  expect(await page.evaluate(() => shellVersion(['tt-pics-2', 'tt-shell-2026-12-29a', 'tt-shell-1.12.3']))).toBe('1.12.3');
  expect(await page.evaluate(() => shellVersion(['tt-pics-2', 'tt-shell-2026-12-29a']))).toBe('');
});

/* 오류 기록 */
test('잡히지 않은 오류가 기록되고, 여행 번호와 적은 글, 메일 주소는 남지 않는다', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { localStorage.removeItem('ttv2-errors');
    setTimeout(() => { throw new Error('No document: projects/p/databases/(default)/documents/trips/abcDEF123/content/main for tester@example.com "비밀 메모" https://a.b/c?join=zz&code=yy'); }, 0); });
  await page.waitForTimeout(60);
  const [e] = await errors(page);
  expect(e.msg).toContain('No document');
  expect(JSON.stringify(e)).not.toMatch(/abcDEF123|tester@|비밀|join=zz|code=yy/);
  expect(e).toMatchObject({ app_ver: await page.evaluate(() => APP_VERSION), app_os: 'web', boot: 0 });
});

test('같은 오류는 한 번만, 한 번 열 때 다섯 개까지만 남긴다', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { localStorage.removeItem('ttv2-errors'); for (let i = 0; i < 3; i++) logErr('시험', new Error('같은 것')); for (let i = 0; i < 9; i++) logErr('시험', new Error('다른 것 ' + String.fromCharCode(65 + i))); });
  expect((await errors(page)).length).toBe(5);
});

test('분석 도구가 준비되면 모아 둔 오류를 보내고 지운다', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { localStorage.removeItem('ttv2-errors'); logErr('시험', new Error('먼저 난 오류')); });
  expect((await errors(page)).length).toBe(1);
  const sent = await page.evaluate(() => { const got = []; firebase.analytics = () => ({ logEvent: (n, p) => got.push([n, p]) }); errSend(); logErr('시험', new Error('나중 오류')); return got; });
  expect(sent.map((x) => x[0])).toEqual(['app_error', 'app_error']);
  expect(sent.map((x) => x[1].msg)).toEqual(['먼저 난 오류', '나중 오류']);
  expect(await errors(page)).toEqual([]);
});

test('인터넷이 끊겨 생긴 실패와 바깥 확장 프로그램의 오류는 기록하지 않는다', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { localStorage.removeItem('ttv2-errors');
    logErr('저장', Object.assign(new Error('offline'), { code: 'unavailable' }));
    window.dispatchEvent(new ErrorEvent('error', { message: 'x is not defined', filename: 'chrome-extension://abc/a.js', lineno: 1 })); });
  expect(await errors(page)).toEqual([]);
});

test('앱 코드가 시작하다 멈추면 빈 화면 대신 안내가 나오고 기록이 남는다', async ({ page }) => {
  await page.route('**/sky/loop.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: 'const DAILY_TASKS = 1; oops(;' }));
  await page.goto('/');
  const fail = page.locator('#bootFail');
  await expect(fail).toBeVisible();
  await expect(fail).toContainText('앱을 열지 못했어요');
  await expect(fail).toContainText('hello@pixelroom.co.kr');
  await expect(fail.locator('button')).toHaveText('새로고침');
  const list = await errors(page);
  expect(list.length).toBeGreaterThan(0);
  expect(list[0].boot).toBe(1);
  expect(list.map((e) => e.src).join()).toContain('loop.js');
});

test('로그인 도구를 받지 못했을 때도 빈 화면이 아니라 안내가 나온다', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'firebase', { get: () => undefined, set() {} }); });
  await page.goto('/');
  await expect(page.locator('#bootFail')).toBeVisible();
});

test('평소에는 안내가 나오지 않는다', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#landingLoginBtn')).toBeVisible();
  await expect(page.locator('#bootFail')).toHaveCount(0);
  expect(await errors(page)).toEqual([]);
});

/* 옛 앱이 새 자료를 지우지 않는다 */
test('모르는 테마와 아바타가 저장돼 있어도, 다른 설정을 바꿀 때 지우지 않는다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.seed('users/u1', { theme: 'z9', avatarId: 'new-face', lang: 'ko', wingingPicks: ['a', 'b', 'c'] }));
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  await page.evaluate(() => saveProfile({ tripOrder: ['t1'] }));
  expect(await page.evaluate(() => window.__test.dump()['users/u1'])).toMatchObject({ theme: 'z9', avatarId: 'new-face', wingingPicks: ['a', 'b', 'c'], tripOrder: ['t1'] });
});

test('저장 못 한 여행을 되살릴 때 새 버전이 더한 값을 지우지 않는다', async ({ page }) => {
  const id = await start(page);
  await page.evaluate(async (t) => {
    const c = window.__test.dump()['trips/' + t + '/content/main'], d = c.dayOrder[0], i = c.days[d].itemOrder[0];
    await tripContentRef(t).update({ ['days.' + d + '.mood']: '맑음', ['days.' + d + '.items.' + i + '.geo']: { lat: 35.8 }, 'links.L1': { label: '표', url: 'https://a.b', kind: 'ticket' }, linkOrder: ['L1'], plan: { v: 2 } });
  }, id);
  await page.evaluate((t) => openTrip(t), id);
  await page.evaluate(() => { window.__test.setOffline(true); const d = state.days[0], it = d.items[0]; it.place = '불국사'; queuePatch({ ['days.' + d.id + '.items.' + it.id + '.place']: '불국사' }); save(); });
  await page.reload();
  await page.waitForTimeout(80);
  await page.evaluate((t) => openTrip(t), id);
  const c = await content(page, id), d = c.days[c.dayOrder[0]], it = d.items[d.itemOrder[0]];
  expect(it.place).toBe('불국사');
  expect(it.geo).toEqual({ lat: 35.8 });
  expect(d.mood).toBe('맑음');
  expect(c.links.L1).toEqual({ label: '표', url: 'https://a.b', kind: 'ticket' });
  expect(c.plan).toEqual({ v: 2 });
  expect(Object.keys(d).sort()).toEqual(['date', 'itemOrder', 'items', 'label', 'mood']);
  expect(Object.keys(it).sort()).toEqual(['expenses', 'geo', 'memo', 'place', 'time']);
});

test('모르는 번호의 그림을 받은 기록이 있어도 앱이 열리고 그 기록이 남는다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { const k = todayLocalStr(); window.__test.seed('users/u1/daily/' + k.slice(0, 4), { days: { [k.slice(5)]: { q: 990, s: 998, t: '새 앱에서' } }, last: k.slice(5) }); window.__test.seed('users/u1/daily/bag', { got: [998, 1], start: k }); });
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(80);
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.click('#homeNav [data-tab="sky"]');
  await expect(page.locator('#paneSky')).toBeVisible();
  expect(await errors(page)).toEqual([]);
  expect(await page.evaluate(() => window.__test.dump()['users/u1/daily/bag'].got)).toContain(998);
});

test('저장 시각만 바뀐 신호가 오면 화면을 다시 그리지 않고, 내용이 바뀌면 그린다', async ({ page }) => {
  const id = await start(page);
  await page.evaluate((t) => openTrip(t), id);
  await page.waitForTimeout(50);
  await page.evaluate(() => { window.__n = 0; const real = rebuildAll; rebuildAll = () => { window.__n++; real(); }; });
  await page.evaluate((t) => tripContentRef(t).update({ app: appStamp() }), id);
  await page.waitForTimeout(30);
  expect(await page.evaluate(() => window.__n)).toBe(0);
  await page.evaluate((t) => tripContentRef(t).update({ travelers: ['민지'], app: appStamp() }), id);
  await page.waitForTimeout(30);
  expect(await page.evaluate(() => [window.__n, state.travelers])).toEqual([1, ['민지']]);
});
