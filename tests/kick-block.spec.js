const { test, expect } = require('./support/fixtures');
const { invitePath } = require('./support/invite');

const U2 = { uid: 'u2', displayName: '멤버2', email: 'u2@example.com' };
const meta = (page, id) => page.evaluate((tid) => window.__test.dump()['trips/' + tid], id);

// u1(방장)이 만든 여행에 u2 가 들어와 있고, 방장 화면으로 그 여행을 연 상태
async function hostWithMember(page) {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate((tid) => tripMetaRef(tid).update({
    members: firebase.firestore.FieldValue.arrayUnion('u2'), 'memberNames.u2': '멤버2', 'joinCodes.u2': 'x', 'joinLogged.u2': true,
  }), tripId);
  await page.evaluate((tid) => openTrip(tid), tripId);
  await page.click('#tripMembersBtn');
  return tripId;
}
async function kick(page) {
  const accept = (d) => d.accept();
  page.on('dialog', accept);
  await page.click('[data-action="kick-member"][data-uid="u2"]');
  await page.waitForTimeout(80);
  page.off('dialog', accept);
}

test('새 여행에는 추측할 수 없는 초대 코드가 있고, 초대 링크에 들어간다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const [a, b] = await page.evaluate(async () => [await createTrip(), await createTrip()]);
  const ma = await meta(page, a), mb = await meta(page, b);
  expect(ma.inviteCode).toMatch(/^[A-Za-z0-9]{16,}$/);
  expect(ma.inviteCode).not.toBe(mb.inviteCode);
  await page.evaluate((tid) => openTrip(tid), a);
  await page.click('#tripMembersBtn');
  expect(await page.locator('[data-action="copy-invite"]').getAttribute('data-invite-url')).toContain('?join=' + a + '&code=' + ma.inviteCode);
});

test('초대 코드가 없는 옛 여행은 멤버 창을 열 때 코드가 생긴다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  await page.evaluate(() => window.__test.seedTrip('old1', { title: '옛 여행', data: JSON.stringify({ days: [] }) }));
  await page.evaluate(() => openTrip('old1'));
  await page.click('#tripMembersBtn');
  await expect(page.locator('[data-action="copy-invite"]')).toBeVisible();
  const m = await meta(page, 'old1');
  expect(m.inviteCode).toMatch(/^[A-Za-z0-9]{16,}$/);
  expect(await page.locator('[data-action="copy-invite"]').getAttribute('data-invite-url')).toContain('&code=' + m.inviteCode);
});

test('들어온 사람은 링크의 코드를 자기 이름으로 남긴다(서버가 이걸로 확인한다)', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const tripId = await page.evaluate(() => createTrip());
  const link = await invitePath(page, tripId);
  await page.evaluate(() => window.__test.signOut());
  await page.evaluate((u) => window.__test.signIn(u), U2);
  await page.goto(link);
  await page.waitForTimeout(50);
  const m = await meta(page, tripId);
  expect(m.members).toContain('u2');
  expect(m.joinCodes.u2).toBe(m.inviteCode);
  expect(await page.evaluate(() => location.search)).toBe('');
});

test('서버가 거절하면(강퇴됐거나 링크가 바뀜) 이유를 알려 주고 여행을 열지 않는다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn(null));
  await page.waitForTimeout(50);
  await page.evaluate(() => window.__test.denyWrite('trips/other'));
  const msgs = [];
  page.on('dialog', (d) => { msgs.push(d.message()); d.accept(); });
  await page.evaluate(() => { history.replaceState(null, '', '/?join=other&code=zzz'); return handleJoinRedirect(); });
  expect(msgs).toEqual(['이 초대 링크로는 들어갈 수 없어요. 링크가 바뀌었거나, 방장이 이 여행에서 나를 내보냈을 수 있어요. 방장에게 물어봐 주세요.']);
  expect(await page.evaluate(() => currentScreen)).toBe('mypage');
});

test('강퇴하면 차단 목록에 남고, 초대 코드가 바뀌고, 그 사람의 표시는 지워진다', async ({ page }) => {
  const tripId = await hostWithMember(page);
  const before = await meta(page, tripId);
  await kick(page);
  const m = await meta(page, tripId);
  expect(m.members).toEqual(['u1']);
  expect(m.blocked).toEqual({ u2: '멤버2' });
  expect(m.inviteCode).not.toBe(before.inviteCode);
  expect(m.joinCodes).toEqual({});
  expect(m.joinLogged).toEqual({});
  expect(m.memberNames).toEqual({ u1: '홍길동' });
});

test('강퇴 확인 창은 "방장만 다시 부를 수 있다"고 알려 준다', async ({ page }) => {
  await hostWithMember(page);
  const msgs = [];
  page.on('dialog', (d) => { msgs.push(d.message()); d.dismiss(); });
  await page.click('[data-action="kick-member"][data-uid="u2"]');
  expect(msgs[0]).toBe('이 멤버를 내보낼까요? 내보낸 사람은 초대 링크가 있어도 다시 들어올 수 없고, 방장이 다시 불러야 들어올 수 있어요. 지금까지 보낸 초대 링크는 모두 쓸 수 없게 돼요.');
});

test('방장 화면에는 내보낸 사람과 "다시 부르기"가 보이고, 누르면 다시 멤버가 된다', async ({ page }) => {
  const tripId = await hostWithMember(page);
  await kick(page);
  const row = page.locator('.blocked-list .member-row');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('멤버2');
  page.once('dialog', (d) => d.accept());
  await row.locator('[data-action="recall-member"]').click();
  await page.waitForTimeout(80);
  const m = await meta(page, tripId);
  expect(m.members).toEqual(['u1', 'u2']);
  expect(m.memberNames.u2).toBe('멤버2');
  expect(m.blocked).toEqual({});
  await expect(page.locator('.blocked-list')).toHaveCount(0);
  const log = await page.evaluate((tid) => { const c = window.__test.dump()['trips/' + tid + '/content/main']; return c.memberLogOrder.map((id) => c.memberLog[id].type); }, tripId);
  expect(log).toEqual(['kick', 'recall']);
  await page.evaluate(() => showEditorTab('notes'));
  await expect(page.locator('#memberLogContainer')).toContainText('멤버2님을 다시 불렀습니다');
});

test('방장이 아닌 멤버에게는 내보낸 사람 목록도 "다시 부르기"도 보이지 않는다', async ({ page }) => {
  const tripId = await hostWithMember(page);
  await page.evaluate((tid) => tripMetaRef(tid).update({ 'blocked.u3': '멤버3' }), tripId);
  await page.evaluate(() => { v2ModalClose(); return window.__test.signOut(); });
  await page.evaluate((u) => window.__test.signIn(u), U2);
  await page.waitForTimeout(50);
  await page.evaluate((tid) => openTrip(tid), tripId);
  await page.click('#tripMembersBtn');
  await expect(page.locator('.member-list').first()).toBeVisible();
  await expect(page.locator('.blocked-list')).toHaveCount(0);
  await expect(page.locator('[data-action="recall-member"]')).toHaveCount(0);
});

test('여행을 보던 중 강퇴되면 바로 마이페이지로 나가고 기기에 남은 사본도 지워진다', async ({ page }) => {
  const tripId = await hostWithMember(page);
  await page.evaluate(() => { document.getElementById('v2Modal').hidden = true; });
  const msgs = [];
  page.on('dialog', (d) => { msgs.push(d.message()); d.accept(); });
  await page.evaluate((tid) => window.__test.triggerSnapshotError('trips/' + tid + '/content/main', 'permission-denied'), tripId);
  expect(msgs.length).toBe(1);
  const r = await page.evaluate((tid) => ({ screen: currentScreen, warm: warmCacheRead(tid), cur: cacheRead(), listed: trips.some((x) => x.id === tid) }), tripId);
  expect(r).toEqual({ screen: 'mypage', warm: null, cur: null, listed: false });
});

for (const [lang, word] of [['en', 'Bring back'], ['ja', '呼び戻す'], ['zh', '重新邀请']]) {
  test(`내보낸 사람 목록은 ${lang} 에서도 번역되어 있다`, async ({ page }) => {
    const tripId = await hostWithMember(page);
    await page.evaluate((tid) => tripMetaRef(tid).update({ 'blocked.u3': '멤버3' }), tripId);
    await page.evaluate((l) => setLang(l, true), lang);
    await page.evaluate(() => openMembersModal());
    await expect(page.locator('[data-action="recall-member"]')).toHaveText(word);
  });
}

// 나가기가 끝나기 전에 서버가 실시간 연결부터 끊을 수 있다 — 그때 "내보내졌다"는 안내가 뜨면 안 된다.
async function memberInTrip(page) {
  await page.goto('/');
  await page.evaluate((u) => window.__test.signIn(u), U2);
  await page.waitForTimeout(50);
  await page.evaluate(() => {
    window.__test.seed('trips/t9', { ownerUid: 'u1', members: ['u1', 'u2'], memberNames: { u1: '홍길동', u2: '멤버2' }, title: '같이', inviteCode: 'c' });
    window.__test.seed('trips/t9/content/main', { dayOrder: [], days: {}, noteOrder: [], notes: {}, linkOrder: [], links: {}, travelers: [], attachments: [] });
    return openTrip('t9');
  });
  await page.waitForTimeout(50);
}
test('스스로 나가는 중에 실시간 연결이 먼저 끊겨도 확인 창 하나만 뜬다', async ({ page }) => {
  await memberInTrip(page);
  const msgs = [];
  page.on('dialog', (d) => { msgs.push(d.message()); d.accept(); });
  await page.evaluate(async () => {
    const real = tripMetaRef;
    window.tripMetaRef = (id) => Object.assign({}, real(id), { update: async (v) => { window.__test.triggerSnapshotError('trips/' + id + '/content/main', 'permission-denied'); return real(id).update(v); } });
    await leaveTrip();
    window.tripMetaRef = real;
  });
  expect(msgs.length).toBe(1);
  expect((await meta(page, 't9')).members).toEqual(['u1']);
  expect(await page.evaluate(() => currentScreen)).toBe('mypage');
});
test('나가기에 실패하면 여행에 그대로 있고 실시간 연결도 살아 있다', async ({ page }) => {
  await memberInTrip(page);
  page.on('dialog', (d) => d.accept());
  await page.evaluate(() => { window.__test.denyWrite('trips/t9'); return leaveTrip(); });
  const r = await page.evaluate(async () => {
    window.__test.allowWrite('trips/t9');
    await tripContentRef('t9').update({ travelers: ['새 사람'] });
    await new Promise((res) => setTimeout(res, 30));
    return { id: currentTripId, travelers: state.travelers, meta: !!tripMetaUnsub };
  });
  expect(r).toEqual({ id: 't9', travelers: ['새 사람'], meta: true });
});
