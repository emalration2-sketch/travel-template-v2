const { test, expect } = require('./support/fixtures');

// u1 이 만든 공유 여행 t1(멤버 u1,u2) + u2 가 만든 여행 t2 에 u1 이 참여 중인 상황.
async function seedAndSignIn(page){
  await page.goto('/');
  await page.evaluate(() => {
    const T = window.__test;
    T.seed('users/u1', { avatarId: 'cat', tripOrder: ['t1', 't2'], theme: 'b' });
    T.seed('users/u1/trips/old', { title: 'OLD' });
    T.seed('users/u1/trips/old/att/x', { name: 'x' });
    T.seed('users/u2', { avatarId: 'dog', tripOrder: ['t2', 't1'] });
    T.seed('trips/t1', { ownerUid: 'u1', members: ['u1', 'u2'], memberNames: { u1: '김', u2: '이' }, title: 'MINE' });
    T.seed('trips/t1/content/main', { dayOrder: [], days: {}, attachments: [{ id: 'm1', uploaderUid: 'u2' }] });
    T.seed('trips/t1/att/m1', { uploaderUid: 'u2', name: 'p' });
    T.seed('trips/t2', { ownerUid: 'u2', members: ['u2', 'u1'], memberNames: { u1: '김', u2: '이' }, joinLogged: { u1: true }, title: 'THEIRS' });
    T.seed('trips/t2/content/main', {
      dayOrder: [], days: {},
      attachments: [{ id: 'a1', uploaderUid: 'u1' }, { id: 'a2', uploaderUid: 'u2' }],
      memberLog: { l1: { type: 'join', uid: 'u1', name: '김' }, l2: { type: 'join', uid: 'u2', name: '이' } },
      memberLogOrder: ['l2', 'l1'],
    });
    T.seed('trips/t2/att/a1', { uploaderUid: 'u1', name: 'mine' });
    T.seed('trips/t2/att/a2', { uploaderUid: 'u2', name: 'theirs' });
  });
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '김', email: 'tester@example.com' }));
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.locator('#mpSettingsRow').click();
  await expect(page.locator('section[data-screen="settings"]')).toBeVisible();
}

test('설정 → 계정 삭제 모달: 요약 표시, 동의 전엔 버튼 비활성', async ({ page }) => {
  await seedAndSignIn(page);
  await page.locator('#setDeleteAccount').click();
  const body = page.locator('#v2ModalBody');
  await expect(body).toContainText('계정을 삭제할까요?');
  await expect(body).toContainText('내가 만든 여행 2개')   // MINE + 로그인 때 옛 경로에서 옮겨진 OLD;
  await expect(body).toContainText('그중 1개는 함께 쓰는 멤버의 화면에서도');
  await expect(body).toContainText('참여 중인 여행 1개');
  await expect(page.locator('#acctDelGo')).toBeDisabled();
  await page.locator('#acctDelAgree').check();
  await expect(page.locator('#acctDelGo')).toBeEnabled();
});

test('계정 삭제: 내 여행·프로필 삭제, 참여 여행에서는 내 흔적만 제거, 인증 계정 삭제', async ({ page }) => {
  await seedAndSignIn(page);
  await page.locator('#setDeleteAccount').click();
  await page.locator('#acctDelAgree').check();
  await page.locator('#acctDelGo').click();
  await expect(page.locator('section[data-screen="landing"]')).toBeVisible();
  const db = await page.evaluate(() => window.__test.dump());
  const deleted = await page.evaluate(() => window.__test.deletedAuthUids);
  expect(deleted).toEqual(['u1']);
  expect(await page.evaluate(() => localStorage.getItem('tt.acctDelPending'))).toBeNull();
  // 내가 만든 여행은 통째로
  expect(db['trips/t1']).toBeUndefined();
  expect(db['trips/t1/content/main']).toBeUndefined();
  expect(db['trips/t1/att/m1']).toBeUndefined();
  // 프로필 + 옛 경로
  expect(db['users/u1']).toBeUndefined();
  expect(db['users/u1/trips/old']).toBeUndefined();
  expect(db['users/u1/trips/old/att/x']).toBeUndefined();
  expect(db['trips/old']).toBeUndefined();   // 로그인 때 옮겨진 옛 여행도 내 여행으로 삭제
  // 참여 여행: 여행은 남고 내 정보만 빠짐
  expect(db['trips/t2'].members).toEqual(['u2']);
  expect(db['trips/t2'].memberNames).toEqual({ u2: '이' });
  expect(db['trips/t2'].joinLogged).toEqual({});
  expect(db['trips/t2/att/a1']).toBeUndefined();
  expect(db['trips/t2/att/a2']).toBeTruthy();
  expect(db['trips/t2/content/main'].attachments).toEqual([{ id: 'a2', uploaderUid: 'u2' }]);
  expect(Object.keys(db['trips/t2/content/main'].memberLog)).toEqual(['l2']);
  expect(db['trips/t2/content/main'].memberLogOrder).toEqual(['l2']);
  // 다른 사용자 프로필은 그대로
  expect(db['users/u2']).toBeTruthy();
});

test('재인증 취소 시 아무것도 지우지 않음', async ({ page }) => {
  await seedAndSignIn(page);
  await page.evaluate(() => window.__test.setReauthFails(true));
  page.on('dialog', d => d.accept());
  await page.locator('#setDeleteAccount').click();
  await page.locator('#acctDelAgree').check();
  await page.locator('#acctDelGo').click();
  await expect(page.locator('section[data-screen="settings"]')).toBeVisible();
  const db = await page.evaluate(() => window.__test.dump());
  expect(db['trips/t1']).toBeTruthy();
  expect(db['users/u1']).toBeTruthy();
  expect(db['trips/t2'].members).toContain('u1');
  expect(await page.evaluate(() => localStorage.getItem('tt.acctDelPending'))).toBeNull();
});

test('데이터 삭제 실패(오프라인) 시 인증 계정은 남겨 재시도 가능', async ({ page }) => {
  await seedAndSignIn(page);
  let msg = '';
  page.on('dialog', d => { msg = d.message(); d.accept(); });
  await page.locator('#setDeleteAccount').click();
  await page.locator('#acctDelAgree').check();
  await page.evaluate(() => window.__test.setOffline(true));
  await page.locator('#acctDelGo').click();
  await expect.poll(() => msg).toContain('일부 정보를 지우지 못했어요');
  expect(await page.evaluate(() => window.__test.deletedAuthUids)).toBeUndefined();
  expect(await page.evaluate(() => localStorage.getItem('tt.acctDelPending'))).toBe('u1');
  await expect(page.locator('section[data-screen="settings"]')).toBeVisible();
});

test('끊긴 계정 삭제: 같은 계정으로 다시 로그인하면 이어서 삭제를 묻는다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('tt.acctDelPending', 'u1');
    window.__test.seed('users/u1', { tripOrder: [] });
  });
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '김', email: 'tester@example.com' }));
  await expect(page.locator('#v2ModalBody')).toContainText('지난번 계정 삭제가 끝나지 않았어요');
  await page.locator('#v2ModalActions [data-action="open-delete-account"]').click();
  await expect(page.locator('#v2ModalBody')).toContainText('계정을 삭제할까요?');
});

test('끊긴 계정 삭제: 다른 계정이면 묻지 않고, "삭제 안 함"은 표시를 지운다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('tt.acctDelPending', 'u9');
    window.__test.seed('users/u1', { tripOrder: [] });
  });
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '김', email: 'tester@example.com' }));
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await expect(page.locator('#v2Modal')).toBeHidden();
  await page.evaluate(() => localStorage.setItem('tt.acctDelPending', 'u1'));
  await page.evaluate(() => maybeResumeAccountDeletion());
  await page.locator('#v2ModalActions [data-action="cancel-resume-delete"]').click();
  await expect(page.locator('#v2Modal')).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('tt.acctDelPending'))).toBeNull();
});
