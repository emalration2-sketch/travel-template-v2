const { test, expect } = require('./support/fixtures');

const NOON = new Date('2026-12-27T12:00:00+09:00');
const trip = (title, startDate, endDate) => ({ title, startDate, endDate, dayCount: 1, data: JSON.stringify({ title, days: [{ id: 'd1', date: startDate, label: '', items: [] }] }) });
const SEED = { 'users/u1/daily/2026': { days: { '12-23': { q: 1, s: 4, t: '첫눈' }, '12-24': { q: 2, s: 9, t: '' } } }, 'users/u1/daily/bag': { got: [4, 9], start: '2026-12-23' } };
async function open(page, { seed = SEED, trips = {} } = {}) {
  await page.clock.setFixedTime(NOON);
  await page.goto('/');
  await page.evaluate(([seed, trips]) => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: Object.keys(trips) });
    Object.entries(trips).forEach(([id, m]) => window.__test.seedTrip(id, m));
    Object.entries(seed).forEach(([k, v]) => window.__test.seed(k, v));
  }, [seed, trips]);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
  await page.click('#homeNav [data-tab="sky"]');
}
const many = n => ({ 'users/u1/daily/bag': { got: Array.from({ length: n }, (_, i) => i), start: '2026-12-23' } });

test('탭 이름은 수집품이고, 무엇을 하는 곳인지 한 줄로 알려 준다', async ({ page }) => {
  await open(page);
  await expect(page.locator('#homeNav [data-tab="sky"]')).toHaveText('수집품');
  await expect(page.locator('#paneSky .month-sub')).toContainText('하루 한 칸');
});

test('아직 안 채운 오늘을 누르면 창가로 튀지 않고, 오늘의 질문과 적는 칸이 그 자리에 뜬다', async ({ page }) => {
  await open(page);
  const task = await page.evaluate(() => L4(DAILY_TASKS[dailyTaskNo()]));
  await page.click('.port.today');
  await expect(page.locator('#paneSky')).toBeVisible();
  await expect(page.locator('#v2ModalBody')).toContainText(task);
  await page.fill('#askText', '파란 대문');
  await page.click('[data-action="ask-fill"]');
  await expect(page.locator('#v2ModalBody .day-pop.just')).toContainText('파란 대문');
  await expect(page.locator('.port.today')).toHaveClass(/open/);
  await expect.poll(() => page.evaluate(() => (window.__test.dump()['users/u1/daily/2026'].days['12-27'] || {}).t)).toBe('파란 대문');
});

test('오늘의 칸 팝업에서 엔터로도 남길 수 있다', async ({ page }) => {
  await open(page);
  await page.click('.port.today');
  await page.fill('#askText', '엔터');
  await page.press('#askText', 'Enter');
  await expect(page.locator('#v2ModalBody .day-pop.just')).toContainText('엔터');
});

test('앞으로 올 날과 쓰기 전 날을 누르면 왜 닫혀 있는지 말해 준다', async ({ page }) => {
  await open(page);
  await page.click('.port[data-day="2026-12-30"]');
  await expect(page.locator('#miniToast')).toContainText('아직 오지 않은 날');
  await page.click('.port[data-day="2026-12-02"]');
  await expect(page.locator('#miniToast')).toContainText('수집을 시작하기 전');
  await expect(page.locator('#v2Modal')).toBeHidden();
});

test('비어 있는 날이 있으면 달력 바로 아래에 광고로 채우는 단추가 있다', async ({ page }) => {
  await open(page);
  await expect(page.locator('.miss-row')).toContainText('2일');
  await expect(page.locator('.miss-row')).toContainText('광고');
  await expect(page.locator('.port.miss')).toHaveCount(2);
  await page.click('.miss-row [data-action="ad-day"]');
  await expect(page.locator('#v2ModalBody')).toContainText('12월 26일');   // 가장 가까운 빈 날부터
});

test('빈 날이 없으면 광고 이야기는 나오지 않는다', async ({ page }) => {
  await open(page, { seed: { 'users/u1/daily/bag': { got: [], start: '2026-12-27' } } });
  await expect(page.locator('.miss-row')).toHaveCount(0);
  await expect(page.locator('#paneSky')).not.toContainText('광고');
});

test('모은 풍경은 최근 것부터 앞에 오고, 못 받은 것은 한 줄로 줄여 보여 준다', async ({ page }) => {
  await open(page);
  await expect(page.locator('.got h2')).toHaveText('모은 풍경');
  expect(await page.locator('#gotGrid button').evaluateAll(els => els.map(e => e.dataset.s))).toEqual(['9', '4']);
  await expect(page.locator('#shutRow i')).toHaveCount(4);
  await expect(page.locator('#shutRow')).toContainText('98');
  await expect(page.locator('.got [data-action^="ad-"]')).toHaveCount(0);
  await page.click('#shutRow');
  await expect(page.locator('#miniToast')).toContainText('하루 한 칸');
  await expect(page.locator('#v2Modal')).toBeHidden();
});

test('많이 모으면 여덟 장만 먼저 보이고, 누르면 모두 펼쳐진다', async ({ page }) => {
  await open(page, { seed: many(30) });
  await expect(page.locator('#gotGrid button')).toHaveCount(8);
  await expect(page.locator('#gotGrid button').first()).toHaveAttribute('data-s', '29');
  await expect(page.locator('[data-action="got-all"]')).toContainText('30');
  await page.click('[data-action="got-all"]');
  await expect(page.locator('#gotGrid button')).toHaveCount(30);
  await page.click('[data-action="got-all"]');
  await expect(page.locator('#gotGrid button')).toHaveCount(8);
});

test('한 장도 없으면 어떻게 받는지 말해 주고, 바로 채우게 해 준다', async ({ page }) => {
  await open(page, { seed: {} });
  await expect(page.locator('#gotGrid button')).toHaveCount(0);
  await page.click('.got [data-action="today-ask"]');
  await expect(page.locator('#askText')).toBeVisible();
});

test('백 장을 다 모으면 닫힌 창 줄이 사라진다', async ({ page }) => {
  await open(page, { seed: many(100) });
  await expect(page.locator('#shutRow')).toHaveCount(0);
});

test('여행에 붙이기를 누르면 어느 여행인지 먼저 묻는다', async ({ page }) => {
  await open(page, { trips: { kyoto: trip('교토 벚꽃 여행', '2027-04-03', '2027-04-05'), jeju: trip('제주', '2027-05-01', '2027-05-02') } });
  await page.click('[data-action="got-attach"]');
  await expect(page.locator('#v2ModalBody')).toContainText('어느 여행');
  await expect(page.locator('#v2ModalBody [data-action="attach-trip"]')).toHaveCount(2);
  await page.click('#v2ModalBody [data-action="attach-trip"] >> nth=1');
  await expect(page.locator('#inputTitle')).toHaveValue('제주');
  await expect(page.locator('#miniToast')).toContainText('풍경 붙이기');
});

test('붙일 여행이 없으면 그렇다고 말하고 여행을 만들게 해 준다', async ({ page }) => {
  await open(page);
  await page.click('[data-action="got-attach"]');
  await expect(page.locator('#v2ModalBody')).toContainText('아직 여행이 없어요');
  await page.click('#v2Modal [data-action="new-trip"]');
  await expect(page.locator('section[data-screen="editor"]')).toBeVisible();
  await expect(page.locator('#v2Modal')).toBeHidden();
});

test('광고로 채우는 단추는 달력에서도 창에서도 같은 말을 쓴다', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(() => ['ko', 'en', 'ja', 'zh'].map(l => { localStorage.setItem('ttv2-lang', l); if (typeof setLang === 'function') setLang(l); daily = Object.assign(daily || { days: {}, got: [], pend: { days: [] } }, { start: '2026-01-01' }); openAd('2026-01-02'); return [document.querySelector('[data-action="ad-go"]').textContent, t('month.fill'), t('ad.why')]; }));
  r.forEach(([btn, fill]) => expect(btn).toBe(fill));
  expect(new Set(r.map(x => x[2])).size).toBe(4);
});
