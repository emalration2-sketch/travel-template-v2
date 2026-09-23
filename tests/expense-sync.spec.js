const { test, expect } = require('./support/fixtures');

// 회귀 테스트: saveExpense()/deleteExpenseEntry() 가 로컬 state 만 바꾸고 queuePatch() 를
// 호출하지 않아서, flushCloud() 가 보내는 patch 에 지출 변경이 아예 안 실려 있던 버그.
// 로컬 캐시(dirty)는 지워지고(flushCloud 가 "성공"으로 착각) 서버 문서엔 반영이 안 되므로,
// 트립을 다시 열면(loadTrip) 서버의 옛 값(지출 없음)이 로컬을 덮어써 지출이 사라진다.

test('지출 추가 후 flushCloud 하면 Firestore content 문서에 실제로 반영된다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate((tid) => openTrip(tid), tripId);

  const ids = await page.evaluate(() => {
    const d = state.days[0];
    const it = d.items[0];
    openExpenseModal(d.id, it.id);
    document.getElementById('mName').value = '커피';
    document.getElementById('mAmount').value = '5000';
    saveExpense();
    return { dayId: d.id, itemId: it.id };
  });
  await page.evaluate(() => forceFlush());

  const content = await page.evaluate((tid) => tripContentRef(tid).get().then(s => s.data()), tripId);
  const expenses = content.days[ids.dayId].items[ids.itemId].expenses;
  expect(expenses.length).toBe(1);
  expect(expenses[0].name).toBe('커피');
  expect(expenses[0].amount).toBe('5000');
});

test('지출 삭제 후 flushCloud 하면 Firestore content 문서에서도 삭제된다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate((tid) => openTrip(tid), tripId);

  const ids = await page.evaluate(async () => {
    const d = state.days[0];
    const it = d.items[0];
    openExpenseModal(d.id, it.id);
    document.getElementById('mName').value = '커피';
    document.getElementById('mAmount').value = '5000';
    saveExpense();
    await forceFlush();
    return { dayId: d.id, itemId: it.id, expId: it.expenses[0].id };
  });

  await page.evaluate((ids) => deleteExpenseEntry(ids.dayId, ids.itemId, ids.expId), ids);
  await page.evaluate(() => forceFlush());

  const content = await page.evaluate((tid) => tripContentRef(tid).get().then(s => s.data()), tripId);
  expect(content.days[ids.dayId].items[ids.itemId].expenses.length).toBe(0);
});

test('지출 추가 → 마이페이지로 돌아갔다가 다시 열어도(재조회) 지출이 유지된다(회귀 재현 시나리오)', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.__test.signIn());
  await page.waitForTimeout(50);
  const tripId = await page.evaluate(() => createTrip());
  await page.evaluate((tid) => openTrip(tid), tripId);

  const ids = await page.evaluate(() => {
    const d = state.days[0];
    const it = d.items[0];
    openExpenseModal(d.id, it.id);
    document.getElementById('mName').value = '택시';
    document.getElementById('mAmount').value = '12000';
    saveExpense();
    return { dayId: d.id, itemId: it.id };
  });
  await page.evaluate(() => goBackToMypage());
  await page.evaluate(() => forceFlush()); // goBackToMypage 의 백그라운드 forceFlush 를 테스트에서 동기적으로 기다림

  // 캐시를 완전히 지우고(다른 기기에서 여는 상황을 흉내) 서버에서 새로 불러온다
  await page.evaluate(() => cacheClear());
  const st = await page.evaluate((tid) => loadTrip(tid), tripId);
  const it = st.days.find(d => d.id === ids.dayId).items.find(i => i.id === ids.itemId);
  expect(it.expenses.length).toBe(1);
  expect(it.expenses[0].name).toBe('택시');
});
