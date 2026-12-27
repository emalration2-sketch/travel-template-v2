const { test, expect } = require('./support/fixtures');

// 여행 탭(목록)과 여행 하나를 연 화면(일정·메모·지출·자료모음·즉흥)의 모양과 쓰임새
const NOON = new Date('2026-12-27T12:00:00+09:00');
const ex = (id, name, amount, currency = '엔') => ({ id, name, amount, currency });
const it = (id, time, place, memo = '', expenses = []) => ({ id, time, place, memo, expenses });
const KYOTO = { title: '교토 벚꽃 여행', travelers: ['나', '지우'], notes: [], links: [], attachments: [], days: [
  { id: 'd1', date: '2027-04-03', label: '도착', items: [it('i1', '12:40', '간사이 공항', '하루카로 교토역까지', [ex('e1', '하루카', 10800)]), it('i2', '16:30', '후시미 이나리')] },
  { id: 'd2', date: '2027-04-04', label: '', items: [it('i3', '11:00', '니시키 시장', '', [ex('e2', '점심', 1500), ex('e3', '차', 700)])] },
  { id: 'd3', date: '2027-04-05', label: '', items: [it('i4', '', '')] }] };
const LIST = [['t2', '제주 가족 여행', '2027-05-01', '2027-05-03'], ['t1', KYOTO.title, '2027-04-03', '2027-04-05'], ['t3', '언젠가 갈 곳', '', '']];
async function start(page, { trips = LIST, st = KYOTO } = {}) {
  await page.clock.setFixedTime(NOON);
  await page.goto('/');
  await page.evaluate(([trips, st]) => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: trips.map(x => x[0]) });
    trips.forEach(([id, title, startDate, endDate]) => window.__test.seedTrip(id, { title, startDate, endDate, dayCount: 3, data: JSON.stringify(id === 't1' ? st : { title, days: [{ id: 'd1', date: startDate, label: '', items: [] }] }) }));
  }, [trips, st]);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
}
const list = async (page, o) => { await start(page, o); await page.click('#homeNav [data-tab="trips"]'); };
const open = async (page, o) => { await start(page, o); await page.evaluate(async () => { await openTrip('t1'); setMode('view'); }); };
const saved = page => page.evaluate(() => JSON.stringify(window.__test.dump()['trips/t1/content/main']));

/* ---------- 목록 ---------- */
test('목록: 가장 가까운 여행이 큰 창과 남은 날로 맨 앞에 나온다', async ({ page }) => {
  await list(page);
  const first = page.locator('#mpList .mp-card').first();
  await expect(first).toHaveAttribute('data-trip-id', 't1');
  await expect(first).toHaveClass(/next/);
  await expect(first.locator('.mp-left b')).toHaveText('97');
  await expect(first.locator('.mp-dates')).toHaveText('2027년 4월 3일 ~ 5일, 3일간');
  await expect(first.locator('.trip-pane img')).toHaveAttribute('src', /sky\/city\/kyoto-/);
  const w = await page.locator('#mpList .trip-pane').evaluateAll(els => els.map(e => e.getBoundingClientRect().width));
  expect(w.length).toBe(3);
  expect(w[0]).toBeGreaterThan(w[1] * 2);
  await expect(page.locator('.mp-card[data-trip-id="t3"] .mp-dates')).toContainText('날짜 미정');
  await expect(page.locator('#paneTrips')).not.toContainText('·');
});

test('목록: 순서 바꾸기와 삭제는 ‘정리’를 눌렀을 때만 나온다', async ({ page }) => {
  await list(page);
  await expect(page.locator('.mp-del').first()).toBeHidden();
  await expect(page.locator('[data-action="move-up"]').first()).toBeHidden();
  await page.click('[data-action="tidy-trips"]');
  await expect(page.locator('.mp-del')).toHaveCount(3);
  await expect(page.locator('.mp-del').first()).toBeVisible();
  expect(await page.locator('.mp-card').evaluateAll(els => els.map(e => e.dataset.tripId))).toEqual(['t2', 't1', 't3']);   // 정리할 때는 내가 정한 순서 그대로
  await page.locator('.mp-card[data-trip-id="t1"] .mp-title').click();   // 정리하는 동안에는 실수로 열리지 않는다
  await expect(page.locator('#paneTrips')).toBeVisible();
  await page.click('[data-action="tidy-trips"]');
  await expect(page.locator('.mp-del').first()).toBeHidden();
});

test('목록: 여행이 없으면 무엇을 할 수 있는지 알려 주고 만들기와 추천을 건넨다', async ({ page }) => {
  await list(page, { trips: [] });
  await expect(page.locator('#mpList .mp-none')).toContainText('일정');
  await expect(page.locator('[data-action="tidy-trips"]')).toBeHidden();
  await page.click('#mpList [data-action="kuri-again"]');
  await expect(page.locator('.pick-city')).toHaveCount(3);
});

/* ---------- 여행 하나 ---------- */
test('위: 그 도시의 하늘 위에 제목과 날짜가 있고, 제목을 바꾸면 그림도 따라 바뀐다', async ({ page }) => {
  await open(page);
  await expect(page.locator('#tripTop')).toContainText('2027년 4월 3일 ~ 5일, 3일간');
  const pic = () => page.locator('#tripSky').evaluate(e => e.style.backgroundImage);
  expect(await pic()).toContain('sky/city/kyoto-');
  await page.evaluate(() => setMode('edit'));
  await page.fill('#inputTitle', '파리에서 일주일');
  await expect.poll(pic).toContain('sky/city/paris-');
});

test('탭: 즉흥까지 다섯 개이고, 옮겨 다녀도 탭 줄이 제자리에 있다', async ({ page }) => {
  await open(page);
  await expect(page.locator('#editTabs .tab')).toHaveText(['일정', '메모', '지출', '자료모음', '즉흥']);
  const y = () => page.locator('#editTabs').evaluate(e => Math.round(e.getBoundingClientRect().top));
  const was = await y();
  for (const v of ['notes', 'expense', 'materials', 'winging', 'schedule']) {
    await page.click(`#editTabs [data-tab="${v}"]`);
    await expect(page.locator('#editView-' + v)).toBeVisible();
    expect(await y(), v).toBe(was);
  }
});

test('각 칸은 무엇을 하는 곳인지 한 줄로 알려 준다', async ({ page }) => {
  await open(page);
  for (const v of ['notes', 'expense', 'materials', 'winging']) {
    await page.click(`#editTabs [data-tab="${v}"]`);
    const tip = page.locator(`#editView-${v} .pane-tip`).first();
    await expect(tip).toBeVisible();
    expect((await tip.textContent()).length, v).toBeGreaterThan(12);
  }
});

test('일정: 무지개 띠와 동전 그림이 없고, 쓴 돈은 글로 적힌다', async ({ page }) => {
  await open(page);
  await expect(page.locator('.sky-rail, .exp-coins')).toHaveCount(0);
  await expect(page.locator('.tl-item[data-item-id="i1"] [data-action="open-expense"]')).toHaveText('하루카 10,800엔');
  await expect(page.locator('.tl-item[data-item-id="i3"] [data-action="open-expense"]')).toHaveText('지출 2건, 2,200엔');
  await expect(page.locator('.tl-item[data-item-id="i2"] [data-action="open-expense"]')).toBeHidden();
  await page.evaluate(() => setMode('edit'));
  await expect(page.locator('.tl-item[data-item-id="i2"] [data-action="open-expense"]')).toHaveText('지출 적기');
});

test('일정: 비어 있는 날은 빈 줄 대신 적기를 권하고, 누르면 바로 적을 수 있다', async ({ page }) => {
  await open(page);
  await expect(page.locator('#day-d3 .tl-item')).toBeHidden();
  await expect(page.locator('#day-d1 .day-empty')).toBeHidden();
  await page.click('#day-d3 .day-empty [data-action="write-day"]');
  await expect(page.locator('body')).toHaveClass(/mode-edit/);
  await expect(page.locator('#day-d3 .tl-place')).toHaveCount(1);   // 비어 있던 칸을 그대로 쓴다
  await expect(page.locator('#day-d3 .tl-place')).toBeFocused();
});

test('날짜 칩: 날과 요일을 보여 주고, 누르면 그날로 가며, 보고 있는 날이 켜진다', async ({ page }) => {
  await open(page);
  const chips = page.locator('#dayRail .rail-node');
  await expect(chips).toHaveCount(3);
  await expect(chips.nth(0)).toHaveText(/토\s*3/);
  await expect(chips.nth(0)).toHaveClass(/active/);
  await chips.nth(2).click();
  await expect(chips.nth(2)).toHaveClass(/active/);
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById('day-d3').getBoundingClientRect().top - document.getElementById('dayRail').getBoundingClientRect().bottom))).toBeLessThan(24);
  const [tabs, rail] = await page.evaluate(() => ['#editTabs', '#dayRail'].map(s => document.querySelector(s).getBoundingClientRect()).map(r => [r.top, r.bottom]));
  expect(tabs[0]).toBeGreaterThanOrEqual(-1);          // 탭 줄과 칩은 위에 붙어 있다
  expect(rail[0]).toBeGreaterThanOrEqual(tabs[1] - 1);
});

test('하루짜리 여행에는 날짜 칩을 띄우지 않는다', async ({ page }) => {
  await open(page, { st: { ...KYOTO, days: [KYOTO.days[0]] } });
  await expect(page.locator('#dayRail')).toBeHidden();
});

test('아래로 내리면 탭 줄에 뒤로 가기가 나타난다', async ({ page }) => {
  await open(page);
  await expect(page.locator('#tabBack')).toBeHidden();
  await page.evaluate(() => scrollToDay('d3'));
  await expect(page.locator('#tabBack')).toBeVisible();
  await page.click('#tabBack');
  await expect(page.locator('#paneTrips')).toBeVisible();
});

test('수정하기와 마치기는 떠 있는 단추 하나로 오간다', async ({ page }) => {
  await open(page);
  const seg = page.locator('.mode-seg-opt:visible');
  await expect(seg).toHaveText(['수정하기']);
  await seg.click();
  await expect(seg).toHaveText(['다 고쳤어요']);
  await seg.click();
  await expect(page.locator('body')).toHaveClass(/mode-view/);
});

test('여행 칸의 아래 메뉴는 색 띠가 아니라 종이 바탕 그대로다', async ({ page }) => {
  await list(page);
  const same = () => page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('i')); probe.style.cssText = 'color:var(--ink);background:var(--paper)';
    const p = getComputedStyle(probe), n = getComputedStyle(document.getElementById('homeNav')), b = getComputedStyle(document.querySelector('#homeNav button')), r = [n.backgroundColor === p.backgroundColor, b.color === p.color]; probe.remove(); return r;
  });
  expect(await same()).toEqual([true, true]);
  await page.evaluate(async () => { await openTrip('t1'); setMode('view'); });
  expect(await same()).toEqual([true, true]);
});

/* ---------- 메모 ---------- */
test('메모: 비어 있으면 두 가지로 시작할 수 있고, 준비물 목록은 채워진 채로 생긴다', async ({ page }) => {
  await open(page);
  await page.click('#editTabs [data-tab="notes"]');
  await expect(page.locator('#notesContainer .empty')).toBeVisible();
  await page.click('[data-action="note-pack"]');
  await expect(page.locator('.note-card .note-title')).toHaveValue('준비물');
  await expect(page.locator('.note-card .chk-row')).toHaveCount(12);
  await expect(page.locator('.note-card .chk-text').first()).toHaveValue('여권');
  await expect.poll(() => saved(page)).toContain('여권');
});

test('메모: 체크리스트는 얼마나 챙겼는지 글과 가는 줄로 보여 준다', async ({ page }) => {
  const items = ['여권', '우비', '충전기', '환전'].map((text, i) => ({ id: 'c' + i, text, done: i === 0 }));
  await open(page, { st: { ...KYOTO, notes: [{ id: 'n1', title: '챙길 것', content: '', mode: 'checklist', items }] } });
  await page.click('#editTabs [data-tab="notes"]');
  await expect(page.locator('.note-sum')).toContainText('4개 중 1개');
  await expect(page.locator('.note-card .bar > i')).toHaveAttribute('style', /25%/);
  await page.locator('.chk-row[data-item-id="c1"] .chk-box').check();
  await expect(page.locator('.note-sum')).toContainText('4개 중 2개');
});

/* ---------- 지출 ---------- */
test('지출: 합계 아래에 날마다 묶어 그날 쓴 돈과 함께 보여 준다', async ({ page }) => {
  await open(page);
  await page.click('#editTabs [data-tab="expense"]');
  await expect(page.locator('.sum-amt')).toHaveText('13,000');
  await expect(page.locator('.exp-day')).toHaveCount(2);
  await expect(page.locator('.exp-day').nth(0)).toContainText('4월 3일 토요일');
  await expect(page.locator('.exp-day').nth(1).locator('.exp-daysum')).toHaveText('2,200엔');
  await expect(page.locator('.exp-day').nth(1).locator('.exp-row')).toHaveCount(2);
  await expect(page.locator('#editView-expense')).not.toContainText('·');
});

test('지출: 보던 중에도 ‘지출 적기’로 일정을 골라 적고, 닫으면 보기로 돌아온다', async ({ page }) => {
  await open(page);
  await page.click('#editTabs [data-tab="expense"]');
  await page.click('#editView-expense [data-action="spend"]');
  await page.selectOption('#mWhere', 'd1/i2');
  await page.fill('#mName', '부적');
  await page.fill('#mAmount', '500');
  await page.selectOption('#mCurrency', '엔');
  await page.click('#saveExpenseBtn');
  await expect(page.locator('#modalEntries')).toContainText('부적');
  await page.locator('#modalOverlay [data-action="close-modal"]:visible').click();
  await expect(page.locator('body')).toHaveClass(/mode-view/);
  await expect(page.locator('.sum-amt')).toHaveText('13,500');
  await expect(page.locator('.tl-item[data-item-id="i2"] [data-action="open-expense"]')).toHaveText('부적 500엔');
});

test('지출: 처음 고른 돈은 앞에 적은 것과 같은 화폐로 시작한다', async ({ page }) => {
  await open(page);
  await page.click('#editTabs [data-tab="expense"]');
  await page.click('#editView-expense [data-action="spend"]');
  await expect(page.locator('#mCurrency')).toHaveValue('엔');
});

test('지출: 적어 둔 일정이 없으면 먼저 일정을 적도록 안내한다', async ({ page }) => {
  await open(page, { st: { ...KYOTO, days: [KYOTO.days[2]] } });
  await page.click('#editTabs [data-tab="expense"]');
  await expect(page.locator('#editView-expense .empty')).toContainText('일정');
  await expect(page.locator('#editView-expense [data-action="spend"]')).toHaveCount(0);
  await page.click('#editView-expense [data-action="write-day"]');
  await expect(page.locator('#editView-schedule')).toBeVisible();
  await expect(page.locator('#day-d3 .tl-place')).toBeFocused();
});

/* ---------- 자료모음 ---------- */
test('자료모음: 링크는 이름과 어디로 가는지를 함께 보여 준다', async ({ page }) => {
  await open(page, { st: { ...KYOTO, links: [{ id: 'l1', label: '숙소 예약', url: 'https://www.booking.com/hotel/jp/x' }] } });
  await page.click('#editTabs [data-tab="materials"]');
  await expect(page.locator('.link-btn')).toContainText('숙소 예약');
  await expect(page.locator('.link-btn small')).toHaveText('booking.com');
});

test('자료모음: 비어 있으면 무엇을 넣으면 좋은지 알려 주고 바로 넣게 한다', async ({ page }) => {
  await open(page);
  await page.click('#editTabs [data-tab="materials"]');
  await expect(page.locator('#linksContainer .empty')).toBeVisible();
  await expect(page.locator('#attList .empty')).toBeVisible();
  await page.click('#linksContainer [data-action="write-link"]');
  await expect(page.locator('.link-label')).toBeFocused();
});

/* ---------- 내보내기 ---------- */
test('보기에서만 PDF와 공유 단추가 나오고, 대괄호로 적힌 옛 안내는 없다', async ({ page }) => {
  await open(page);
  await expect(page.locator('footer [data-action="print-pdf"]')).toBeVisible();
  await expect(page.locator('footer')).not.toContainText('[');
  await page.evaluate(() => setMode('edit'));
  await expect(page.locator('footer [data-action="print-pdf"]')).toBeHidden();
});

test('공유 파일에는 그 도시의 그림이 들어가고 무지개 띠와 가운뎃점이 없다', async ({ page }) => {
  await open(page);
  const html = await page.evaluate(async () => buildStaticGuideHTML(state, {}, await dataURI(tripPic(state.title, 't1'))));
  expect(html).toContain('data:image/webp;base64,');
  expect(html).not.toContain('s-rail');
  await page.setContent(html);
  const text = await page.locator('body').innerText();
  expect(text).toContain('하루카 10,800엔');
  expect(text).toContain('나, 지우');
  expect(text).not.toContain('·');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

/* ---------- 좁은 화면 ---------- */
for (const w of [320, 390]) for (const lang of ['ko', 'en', 'ja', 'zh']) {
  test(`${w}px ${lang}: 어느 칸에서도 옆으로 밀리거나 잘리지 않는다`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 700 });
    await start(page);
    await page.evaluate(l => setLang(l, true), lang);
    const over = () => page.evaluate(() => {
      const W = document.documentElement.clientWidth, bad = [...document.querySelectorAll('section[data-screen]:not([hidden]) button, section[data-screen]:not([hidden]) input, section[data-screen]:not([hidden]) textarea, .mp-title, .mp-dates')]
        .filter(e => e.offsetParent && !e.closest('#dayRail')).filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > W + 1); }).map(e => e.id || e.dataset.action || e.className);
      return [document.documentElement.scrollWidth - W, bad];
    });
    await page.click('#homeNav [data-tab="trips"]');
    expect(await over(), 'list').toEqual([0, []]);
    await page.click('[data-action="tidy-trips"]');
    expect(await over(), 'tidy').toEqual([0, []]);
    await page.evaluate(async () => { await openTrip('t1'); });
    for (const mode of ['view', 'edit']) for (const v of ['schedule', 'notes', 'expense', 'materials', 'winging']) {
      await page.evaluate(([m, v]) => { setMode(m); showEditorTab(v); }, [mode, v]);
      expect(await over(), mode + ' ' + v).toEqual([0, []]);
    }
    await page.evaluate(() => window.scrollTo(0, 500));   // 뒤로 가기가 나타나도 탭 다섯 개가 다 들어간다
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => { const b = document.getElementById('editTabs'); return b.scrollWidth - b.clientWidth; })).toBeLessThanOrEqual(0);
  });
}
