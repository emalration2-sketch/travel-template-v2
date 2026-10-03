const { test, expect } = require('./support/fixtures');

// 여행 다시 열기 속도 개선: 최근 연 여행(최대 5개)을 기기에 저장해두고, 다시 열 때 서버 왕복
// 없이 즉시 띄운 뒤 실시간 구독의 첫 스냅샷으로 최신 내용과 맞춘다.

async function signedIn(page){
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
}

async function spyLoadTrip(page){
  await page.evaluate(() => {
    window.__loadTripCalls = 0;
    const orig = loadTrip;
    window.loadTrip = function(...args){ window.__loadTripCalls++; return orig(...args); };
  });
}

test('한 번 연 여행은 다시 열 때 loadTrip(서버 재조회) 없이 즉시 뜬다', async ({ page }) => {
  await signedIn(page);
  const [a, b] = await page.evaluate(async () => [await createTrip(), await createTrip()]);
  await page.evaluate(async (ids) => {
    await openTrip(ids[0]);
    state.title = '오사카'; save(); await forceFlush();
    goBackToMypage();
    await openTrip(ids[1]); // 다른 여행을 열어 "현재 여행" 캐시가 A가 아니게 만든다
    goBackToMypage();
  }, [a, b]);

  await spyLoadTrip(page);
  await page.evaluate((id) => openTrip(id), a);
  await expect(page.locator('section[data-screen="editor"]')).toBeVisible();
  await expect(page.locator('#inputTitle')).toHaveValue('오사카');
  expect(await page.evaluate(() => window.__loadTripCalls)).toBe(0);
});

test('저장본으로 연 뒤 다른 사람이 바꾼 내용은 첫 스냅샷으로 곧바로 최신화된다(본문 + 제목)', async ({ page }) => {
  await signedIn(page);
  const tripId = await page.evaluate(() => createTrip());
  const dayId = await page.evaluate(async (id) => {
    await openTrip(id);
    const d = state.days[0].id;
    goBackToMypage();
    return d;
  }, tripId);

  // 다른 멤버가 서버에서 직접 바꾼 상황
  await page.evaluate(async ({ id, d }) => {
    await tripContentRef(id).update({ ['days.' + d + '.label']: '원격 수정' });
    await tripMetaRef(id).update({ title: '원격 제목' });
  }, { id: tripId, d: dayId });

  await page.evaluate((id) => openTrip(id), tripId);
  await expect.poll(() => page.evaluate(() => state.days[0].label)).toBe('원격 수정');
  await expect(page.locator('#inputTitle')).toHaveValue('원격 제목');
});

test('저장본으로 열었는데 서버에서 여행이 사라졌으면 저장본을 지우고 안내 후 마이페이지로 돌아간다', async ({ page }) => {
  await signedIn(page);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate(async (id) => { await openTrip(id); goBackToMypage(); }, tripId);
  await page.evaluate(async (id) => {
    await tripContentRef(id).delete();
    await tripMetaRef(id).delete();
  }, tripId);

  const dialogs = [];
  page.on('dialog', d => { dialogs.push(d.message()); d.accept(); });
  await page.evaluate((id) => openTrip(id), tripId);
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  expect(dialogs.length).toBe(1);
  const stillCached = await page.evaluate((id) => !!warmCacheRead(id), tripId);
  expect(stillCached).toBe(false);
  expect(await page.evaluate(() => currentTripId)).toBe(null);
});

test('저장본으로 열었는데 권한이 없어졌으면(내보내짐) 같은 방식으로 정리된다', async ({ page }) => {
  await signedIn(page);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate(async (id) => { await openTrip(id); goBackToMypage(); }, tripId);

  // 내보내져서 본문 문서를 더 이상 읽을 수 없게 된 상황(실제로는 규칙이 거부)
  await page.evaluate((id) => window.__test.denyRead('trips/' + id + '/content/main'), tripId);

  const dialogs = [];
  page.on('dialog', d => { dialogs.push(d.message()); d.accept(); });
  await page.evaluate((id) => openTrip(id), tripId);
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  expect(dialogs.length).toBe(1);
  expect(await page.evaluate((id) => !!warmCacheRead(id), tripId)).toBe(false);
});

test('저장본은 최근 연 5개까지만 유지된다(가장 오래된 것부터 밀려남)', async ({ page }) => {
  await signedIn(page);
  const ids = await page.evaluate(async () => {
    const out = [];
    for(let i = 0; i < 6; i++){ const id = await createTrip(); await openTrip(id); goBackToMypage(); out.push(id); }
    return out;
  });
  const cached = await page.evaluate((all) => all.map(id => !!warmCacheRead(id)), ids);
  expect(cached).toEqual([false, true, true, true, true, true]);
});

test('로그아웃하면 저장된 여행이 전부 지워진다', async ({ page }) => {
  await signedIn(page);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate(async (id) => { await openTrip(id); goBackToMypage(); }, tripId);
  expect(await page.evaluate((id) => !!warmCacheRead(id), tripId)).toBe(true);
  await page.evaluate(() => logoutUser());
  expect(await page.evaluate(() => localStorage.getItem('ttv2-trip-cache'))).toBe(null);
});

test('여행을 삭제하면 그 여행의 저장본도 지워진다', async ({ page }) => {
  await signedIn(page);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate(async (id) => { await openTrip(id); goBackToMypage(); }, tripId);
  await page.evaluate((id) => confirmDeleteTrip(id), tripId);
  await expect.poll(() => page.evaluate((id) => !!warmCacheRead(id), tripId)).toBe(false);
});

test('처음 여는 여행(저장본 없음)은 메타와 본문을 동시에 요청한다', async ({ page }) => {
  await signedIn(page);
  const tripId = await page.evaluate(() => createTrip());
  const order = await page.evaluate(async (id) => {
    const log = [];
    const origMeta = tripMetaRef, origContent = tripContentRef;
    window.tripMetaRef = (t) => { const r = origMeta(t); const g = r.get.bind(r); r.get = async () => { log.push('meta:start'); const s = await g(); log.push('meta:end'); return s; }; return r; };
    window.tripContentRef = (t) => { const r = origContent(t); const g = r.get.bind(r); r.get = async () => { log.push('content:start'); const s = await g(); log.push('content:end'); return s; }; return r; };
    await loadTrip(id);
    window.tripMetaRef = origMeta; window.tripContentRef = origContent;
    return log;
  }, tripId);
  // 메타가 끝나기 전에 본문 요청이 이미 시작됐어야 한다(순차가 아니라 병렬)
  expect(order.indexOf('content:start')).toBeLessThan(order.indexOf('meta:end'));
});
