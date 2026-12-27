const { test, expect } = require('./support/fixtures');

const NOON = new Date('2026-12-27T12:00:00+09:00');
const SEED = { 'users/u1/daily/2026': { days: { '12-24': { q: 1, s: 4, t: '첫눈' } } }, 'users/u1/daily/bag': { got: [4], start: '2026-12-24' } };
async function open(page, seed = SEED) {
  await page.clock.install({ time: NOON });
  await page.goto('/');
  await page.evaluate(s => { Object.entries(s).forEach(([k, v]) => window.__test.seed(k, v)); }, seed);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
  await page.click('#homeNav [data-tab="sky"]');
}
const dump = page => page.evaluate(() => window.__test.dump());
const watch = async page => { await page.click('[data-action="ad-go"]'); await expect(page.locator('#adView')).toBeVisible(); await page.clock.runFor(5200); await page.click('[data-action="ad-done"]'); };

test('쉬어 간 날을 누르고 광고를 끝까지 보면 그날의 창이 열린다', async ({ page }) => {
  await open(page);
  await expect(page.locator('.port[data-action="ad-day"]')).toHaveCount(2);   // 처음 쓴 24일 뒤로 비어 있는 25일, 26일만
  await page.click('.port[data-day="2026-12-25"]');
  await expect(page.locator('#v2ModalBody')).toContainText('12월 25일');
  await watch(page);
  await expect(page.locator('.port.open')).toHaveCount(2);
  await expect.poll(async () => (await dump(page))['users/u1/daily/2026'].days['12-25']).toMatchObject({ t: '', a: true });
  const d = await dump(page), day = d['users/u1/daily/2026'].days['12-25'];
  expect(d['users/u1/daily/bag'].got).toEqual([4, day.s]);
  expect(d['users/u1/daily/2026'].days['12-24'].t).toBe('첫눈');
});

test('닫힌 창을 누르면 바로 그 창의 풍경이 열린다', async ({ page }) => {
  await open(page);
  await page.click('#gotGrid > :nth-child(58)');
  await watch(page);
  await expect(page.locator('#gotGrid > :nth-child(58)')).toHaveClass(/open/);
  await expect.poll(async () => (await dump(page))['users/u1/daily/bag'].got).toEqual([4, 57]);
});

test('광고를 끝까지 안 보고 닫으면 아무것도 받지 않는다', async ({ page }) => {
  await open(page);
  await page.click('.port[data-day="2026-12-25"]');
  await page.click('[data-action="ad-go"]');
  await page.clock.runFor(2000);
  await expect(page.locator('[data-action="ad-done"]')).toBeHidden();
  await page.click('[data-action="ad-quit"]');
  await expect(page.locator('#adView')).toBeHidden();
  await expect(page.locator('.port.open')).toHaveCount(1);
  expect(await page.evaluate(() => adLeft())).toBe(3);
});

test('하루에 세 번까지만 열 수 있고, 다음 날 다시 된다', async ({ page }) => {
  await open(page);
  for (const n of [11, 12, 13]) { await page.click(`#gotGrid > :nth-child(${n})`); await watch(page); await page.click('[data-action="v2modal-close"]'); }
  await page.click('#gotGrid > :nth-child(14)');
  await expect(page.locator('[data-action="ad-go"]')).toHaveCount(0);
  await expect(page.locator('#v2ModalBody')).toContainText('내일');
  await page.clock.setFixedTime(new Date('2026-12-28T12:00:00+09:00'));
  expect(await page.evaluate(() => adLeft())).toBe(3);
});

test('광고라는 표시가 보이고, 받을 것을 먼저 알려 준다', async ({ page }) => {
  await open(page);
  await page.click('#gotGrid > :nth-child(58)');
  await expect(page.locator('#v2ModalBody')).toContainText('광고를 끝까지 보면');
  await expect(page.locator('#v2ModalBody')).toContainText('오늘 3번');
  await expect(page.locator('#v2ModalBody .kuri-mini')).toBeVisible();
  await page.click('[data-action="ad-go"]');
  await expect(page.locator('#adView')).toContainText('광고');
  await expect(page.locator('#adView a')).toHaveAttribute('href', /^https:\/\/pixelroom\.co\.kr/);
});

// 구글 광고 자리를 넣으면 그 광고를 먼저 부른다. 진짜 구글 대신 같은 이름의 흉내를 쓴다.
const fakeGoogle = (page, end) => page.evaluate(end => {
  const on = {}, slot = { addService: () => slot }, fire = (k, x) => (on[k] || []).forEach(f => f(Object.assign({ slot }, x)));
  const pub = { addEventListener: (k, f) => (on[k] = on[k] || []).push(f), setPrivacySettings: v => { window.__priv = v; } };
  window.__unit = '';
  window.googletag = { apiReady: true, cmd: { push: f => f() }, enums: { OutOfPageFormat: { REWARDED: 5 } }, pubads: () => pub, enableServices() {}, destroySlots() {},
    defineOutOfPageSlot: u => { window.__unit = u; return slot; },
    display: () => setTimeout(() => { if (end === 'empty') return fire('slotRenderEnded', { isEmpty: true }); fire('rewardedSlotReady', { makeRewardedVisible: () => { if (end === 'win') fire('rewardedSlotGranted', {}); fire('rewardedSlotClosed', {}); } }); }, 10) };
  AD.unit = '/123/fill';
}, end);
for (const [end, open_] of [['win', 2], ['quit', 1]]) test('구글 광고: ' + (end === 'win' ? '끝까지 보면 열린다' : '중간에 닫으면 안 열린다'), async ({ page }) => {
  await open(page); await fakeGoogle(page, end);
  await page.click('.port[data-day="2026-12-25"]'); await page.click('[data-action="ad-go"]'); await page.clock.runFor(200);
  await expect(page.locator('.port.open')).toHaveCount(open_);
  expect(await page.evaluate(() => [window.__unit, window.__priv.nonPersonalizedAds])).toEqual(['/123/fill', true]);
});
test('구글 광고를 기다리다 창을 닫으면 광고가 뜨지 않는다', async ({ page }) => {
  await open(page); await fakeGoogle(page, 'win');
  await page.click('.port[data-day="2026-12-25"]');
  await page.evaluate(() => { document.querySelector('[data-action="ad-go"]').click(); v2ModalClose(); }); await page.clock.runFor(9000);
  await expect(page.locator('.port.open')).toHaveCount(1);
  await expect(page.locator('#adView')).toHaveCount(0);
});
test('구글에 틀 광고가 없으면 우리 광고로 대신한다', async ({ page }) => {
  await open(page); await fakeGoogle(page, 'empty');
  await page.click('.port[data-day="2026-12-25"]'); await page.click('[data-action="ad-go"]'); await page.clock.runFor(200);
  await expect(page.locator('#adView')).toBeVisible();
});

for (const [w, h] of [[320, 568], [390, 844]]) for (const lang of ['ko', 'en', 'ja', 'zh']) test(`${w}px ${lang}: 광고 화면이 화면 밖으로 넘치지 않는다`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await open(page); await page.evaluate(l => setLang(l), lang);
  await page.click('#gotGrid > :nth-child(58)');
  await page.click('[data-action="ad-go"]'); await page.clock.runFor(5200);
  const b = await page.locator('[data-action="ad-done"]').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(h); expect(b.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
