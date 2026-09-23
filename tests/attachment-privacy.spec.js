const { test, expect } = require('./support/fixtures');

// "나만보기" 기능. 실제 접근 차단은 firestore.rules 가 담당하며(rules-tests/firestore.rules.test.js
// 에서 실제 에뮬레이터로 검증), 여기서는 앱 쪽 로직 — 업로더 기록, 토글 권한, 렌더링 분기 — 만 검증한다.

async function addFakeImage(page, name){
  await page.evaluate(async (fname) => {
    const c = document.createElement('canvas'); c.width = 20; c.height = 20;
    c.getContext('2d').fillRect(0, 0, 20, 20);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    await addAttachment(new File([blob], fname, { type: 'image/png' }));
  }, name);
}

test('이미지 추가 시 uploaderUid 와 private:false 가 att 문서/매니페스트에 함께 기록된다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate((tid) => openTrip(tid), tripId);
  await page.locator('#editTabs .tab[data-tab="materials"]').click();
  await addFakeImage(page, 'passport.png');

  const manifest = await page.evaluate(() => state.attachments[0]);
  const attId = manifest.id;
  const docData = await page.evaluate((id) => tripsCol().doc(currentTripId).collection('att').doc(id).get().then(s => s.data()), attId);
  expect(manifest.uploaderUid).toBe('u1');
  expect(manifest.private).toBe(false);
  expect(docData.uploaderUid).toBe('u1');
  expect(docData.private).toBe(false);
});

test('업로더 본인은 나만보기 토글 버튼이 보이고, 누르면 private 상태가 바뀐다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate((tid) => openTrip(tid), tripId);
  await page.locator('#editTabs .tab[data-tab="materials"]').click();
  await addFakeImage(page, 'x.png');

  await page.click('[data-action="set-mode"][data-mode="edit"]');
  await expect(page.locator('[data-action="att-toggle-private"]')).toHaveCount(1);
  await page.click('[data-action="att-toggle-private"]');
  await expect.poll(() => page.evaluate(() => state.attachments[0].private)).toBe(true);
  await page.evaluate(() => forceFlush());
  const attId = await page.evaluate(() => state.attachments[0].id);
  const docPrivate = await page.evaluate((id) =>
    tripsCol().doc(currentTripId).collection('att').doc(id).get().then(s => s.data().private), attId);
  expect(docPrivate).toBe(true);
});

test('업로더가 아니면 나만보기 토글 버튼 자체가 안 보이고, 직접 호출해도 상태가 바뀌지 않는다(방어적 체크)', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn()); // u1
  await page.waitForTimeout(50);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate((tid) => openTrip(tid), tripId);
  await page.locator('#editTabs .tab[data-tab="materials"]').click();
  await addFakeImage(page, 'x.png'); // uploaderUid: u1

  // 다른 사람(u2) 시점을 흉내: currentUser 만 바꿔서 렌더 분기를 확인
  await page.evaluate(() => { currentUser = { uid: 'u2', displayName: '멤버2' }; renderMaterials(); });
  await page.click('[data-action="set-mode"][data-mode="edit"]');
  await expect(page.locator('[data-action="att-toggle-private"]')).toHaveCount(0);

  const attId = await page.evaluate(() => state.attachments[0].id);
  await page.evaluate((id) => toggleAttachmentPrivate(id), attId); // UI 를 우회해 직접 호출
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => state.attachments[0].private)).toBe(false); // u1 이 업로더인데 u2 로는 안 바뀜
});

test('나만보기 사진은 업로더 본인에게는 이미지가, 남에게는(캐시에 없으면) 잠금 표시가 보인다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn()); // u1
  await page.waitForTimeout(50);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate((tid) => openTrip(tid), tripId);
  await page.locator('#editTabs .tab[data-tab="materials"]').click();
  await addFakeImage(page, 'x.png');
  await page.evaluate(() => { state.attachments[0].private = true; renderMaterials(); });

  // 업로더 본인 시점: attachmentsCache 에 실제로 들어있으므로 이미지가 보인다(잠금 표시 아님)
  await expect(page.locator('.att-private-lock')).toHaveCount(0);
  await expect(page.locator('.att-thumb .att-img[src]')).toHaveCount(1);

  // 다른 사람(u2) 시점 흉내: attachmentsCache 를 비워(권한 없어 못 불러온 상태를 재현) 다시 렌더
  await page.evaluate(() => {
    currentUser = { uid: 'u2', displayName: '멤버2' };
    attachmentsCache = {};
    renderMaterials();
  });
  await expect(page.locator('.att-private-lock')).toHaveCount(1);
  await expect(page.locator('.att-thumb .att-img[src]')).toHaveCount(0);
});

test('ensureAttachmentsLoaded: 권한 없음(permission-denied)으로 거부된 첨부는 조용히 건너뛰고, 나머지는 정상 로드되며, 재시도 대상으로 남지 않는다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate((tid) => openTrip(tid), tripId);
  await page.locator('#editTabs .tab[data-tab="materials"]').click();
  await addFakeImage(page, 'visible.png');
  await addFakeImage(page, 'denied.png');
  const ids = await page.evaluate(() => state.attachments.map(a => a.id));

  await page.evaluate((deniedId) => {
    window.__test.denyRead('trips/' + currentTripId + '/att/' + deniedId);
    loadedAttTripId = null; // 강제로 다시 로드하게 함
    attachmentsCache = {};
  }, ids[1]);
  await page.evaluate(() => ensureAttachmentsLoaded());

  const result = await page.evaluate((allIds) => ({
    visible: !!attachmentsCache[allIds[0]],
    denied: !!attachmentsCache[allIds[1]],
    loadedAttTripId,
  }), ids);
  expect(result.visible).toBe(true);
  expect(result.denied).toBe(false); // 권한 없는 것만 조용히 빠짐
  expect(result.loadedAttTripId).toBe(tripId); // permission-denied 는 재시도 대상이 아니므로 "로드 완료"로 표시됨
});

test('ensureAttachmentsLoaded: 진짜 오류(오프라인 등)가 나면 loadedAttTripId 를 세우지 않아 다음에 다시 시도한다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate((tid) => openTrip(tid), tripId);
  await page.locator('#editTabs .tab[data-tab="materials"]').click();
  await addFakeImage(page, 'x.png');

  await page.evaluate(() => { loadedAttTripId = null; attachmentsCache = {}; window.__test.setOffline(true); });
  await page.evaluate(() => ensureAttachmentsLoaded());
  let loaded = await page.evaluate(() => loadedAttTripId);
  expect(loaded).toBe(null); // 진짜 오류라 재시도 대상으로 남아야 함

  await page.evaluate(() => window.__test.setOffline(false));
  await page.evaluate(() => ensureAttachmentsLoaded());
  loaded = await page.evaluate(() => loadedAttTripId);
  expect(loaded).toBe(tripId); // 다시 시도하면 이번엔 성공
});
