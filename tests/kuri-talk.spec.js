const { test, expect } = require('./support/fixtures');

const NOON = new Date('2026-12-27T12:00:00+09:00');
const item = (id, time, place, expenses = []) => ({ id, time, place, memo: '', expenses });
const trip = (title, startDate, endDate, days, extra = {}) => ({ title, startDate, endDate, dayCount: (days || [1]).length,
  data: JSON.stringify(Object.assign({ title, travelers: [], notes: [], links: [], attachments: [], days: days || [{ id: 'd1', date: startDate, label: '', items: [] }] }, extra)) });
async function open(page, { trips = {}, seed = {}, warm = true } = {}) {
  await page.clock.setFixedTime(NOON);
  await page.goto('/');
  await page.evaluate(([trips, seed]) => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: Object.keys(trips) });
    Object.entries(trips).forEach(([id, m]) => window.__test.seedTrip(id, m));
    Object.entries(seed).forEach(([k, v]) => window.__test.seed(k, v));
  }, [trips, seed]);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
  if (warm) { await page.evaluate(ts => { Object.entries(ts).forEach(([id, m]) => warmCacheWrite(id, JSON.parse(m.data))); renderNextTrip(); }, trips); }
}
const box = page => page.locator('#nextTrip');
const body = page => page.locator('#v2ModalBody');

test('여행이 없으면: 무엇을 해 주는지 말하고, 누르면 갈 만한 도시 세 곳을 보여 준다', async ({ page }) => {
  await open(page);
  await expect(box(page)).toContainText('세 곳');
  await box(page).locator('button').click();
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();   // 갑자기 여행 화면으로 넘어가지 않는다
  await expect(body(page).locator('.pick-city')).toHaveCount(3);
  const names = () => body(page).locator('.pick-city b').allTextContents();
  const first = await names();
  await page.click('#v2Modal [data-action="kuri-again"]');
  expect((await names()).some(n => first.includes(n))).toBe(false);
});

test('고른 도시로 여행 만들기를 누르면 그 이름의 여행이 만들어진다', async ({ page }) => {
  await open(page);
  await box(page).locator('button').click();
  const name = await body(page).locator('.pick-city b').first().textContent();
  await body(page).locator('.pick-city [data-action="new-trip"]').first().click();
  await expect(page.locator('#inputTitle')).toHaveValue(name + ' 여행');
  await expect(page.locator('#miniToast')).toContainText('떠나는 날짜');
});

test('날짜를 안 정한 여행은 꾸리가 재촉하지 않는다. 여행이 없을 때처럼 갈 만한 곳을 보여 준다', async ({ page }) => {
  await open(page, { trips: { t1: trip('파리 여행', '', '') } });
  await expect(box(page)).toContainText('다음엔 어디로 가 볼까요?');
  await expect(box(page)).toContainText('세 곳');
  await expect(box(page)).not.toContainText('파리');
  await box(page).locator('button').click();
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await expect(body(page).locator('.pick-city')).toHaveCount(3);
});

test('날짜 있는 여행과 없는 여행이 같이 있으면 날짜 있는 여행을 말한다', async ({ page }) => {
  await open(page, { trips: { t1: trip('파리 여행', '', ''), t2: trip('교토 여행', '2027-04-03', '2027-04-05') } });
  await expect(box(page)).toContainText('교토까지 97일');
});

test('꾸리 옆의 물건이 반쯤 잘려 보이지 않는다. 움직이는 동안에도', async ({ page }) => {
  await page.goto('/');
  const cut = await page.evaluate(async () => {
    const out = [], g = document.createElement('div'); document.body.appendChild(g);
    for (const mood of Object.keys(KURI_CROP)) {
      g.innerHTML = kuriScene({ mood, crop: true, n: 2, days: 3, all: 4, done: 1, pic: 'sky/st/88.webp' });
      const svg = g.firstElementChild, { x, y, width: w, height: h } = svg.viewBox.baseVal; svg.style.cssText = 'width:' + w + 'px;height:' + h + 'px;max-width:none;overflow:visible';
      const m = svg.getScreenCTM(), anim = svg.getAnimations({ subtree: true });
      for (let k = 0; k < 20; k++) {
        anim.forEach(a => { a.pause(); a.currentTime = k * 240; });
        svg.querySelectorAll('path,rect,circle,ellipse,text').forEach(e => {
          if (e.closest('defs') || /^M0 148/.test(e.getAttribute('d') || '')) return;   // 바닥 선은 끝까지 이어진다
          const r = e.getBoundingClientRect(), l = (r.left - m.e) / m.a, q = (r.right - m.e) / m.a, top = (r.top - m.f) / m.d;
          if (l < x - 1 || q > x + w + 1 || top < y - 1) out.push(mood + ' ' + e.tagName + ' ' + Math.round(l) + '~' + Math.round(q) + ' 위 ' + Math.round(top));
        });
      }
    }
    return [...new Set(out)];
  });
  expect(cut).toEqual([]);
});

test('한참 남은 여행: 며칠 남았는지 말하고, 누르면 그 계절 그곳 이야기와 지금 할 일이 나온다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토 벚꽃 여행', '2027-04-03', '2027-04-05') } });
  await expect(box(page)).toContainText('교토까지 97일');
  await box(page).locator('button').click();
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await expect(body(page)).toContainText('4월의 교토');
  await expect(body(page).locator('.tale li')).toHaveCount(3);
  await expect(body(page).locator('.todo li')).toHaveCount(2);
  await page.click('#v2ModalActions [data-action="open-trip"]');
  await expect(page.locator('#inputTitle')).toHaveValue('교토 벚꽃 여행');
});

test('어디인지 모르는 여행은 제목으로 부르고, 지금 할 일만 알려 준다', async ({ page }) => {
  await open(page, { trips: { t1: trip('엄마랑 온천', '2027-04-03', '2027-04-05') } });
  await expect(box(page)).toContainText('엄마랑 온천까지 97일');
  await box(page).locator('button').click();
  await expect(body(page).locator('.tale')).toHaveCount(0);
  await expect(body(page).locator('.todo li')).toHaveCount(2);
});

test('한 달 안: 꾸리와 짐 싸기. 누른 짐은 가방에 들어가고, 다시 열어도 남아 있다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토', '2027-01-10', '2027-01-12') } });
  await expect(box(page)).toContainText('짐');
  await box(page).locator('button').click();
  await expect(body(page).locator('[data-action="pack"]')).toHaveCount(12);
  await expect(body(page)).toContainText('여권');
  await body(page).locator('[data-action="pack"]').nth(0).click();
  await body(page).locator('[data-action="pack"]').nth(3).click();
  await body(page).locator('[data-action="pack"]').nth(5).click();
  await body(page).locator('[data-action="pack"]').nth(5).click();   // 도로 꺼내기
  await expect(body(page).locator('[aria-pressed="true"]')).toHaveCount(2);
  await expect(body(page).locator('.pack-now')).toContainText('2');
  await expect.poll(() => page.evaluate(() => (window.__test.dump()['users/u1/daily/bag'] || {}).pack)).toEqual({ t1: 9 });
  await page.click('[data-action="v2modal-close"]');
  await expect(box(page)).toContainText('12개 중 2개');
  await page.reload();
  await expect(box(page)).toContainText('12개 중 2개');
});

test('짐을 다 싸면 꾸리가 기뻐한다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토', '2027-01-10', '2027-01-12') }, seed: { 'users/u1/daily/bag': { got: [], pack: { t1: 4094 } } } });
  await box(page).locator('button').click();
  await body(page).locator('[data-action="pack"]').nth(0).click();
  await expect(body(page).locator('.pack-now')).toContainText('다 챙겼어요');
});

test('내일 떠나는 여행: 첫날 일정을 미리 보여 준다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토', '2026-12-28', '2026-12-29', [{ id: 'd1', date: '2026-12-28', label: '', items: [item('i1', '09:40', '간사이 공항'), item('i2', '13:00', '니시키 시장')] }]) } });
  await expect(box(page)).toContainText('내일');
  await box(page).locator('button').click();
  await expect(body(page).locator('.plan li')).toHaveCount(2);
  await expect(body(page)).toContainText('간사이 공항');
});

test('여행 중: 오늘 일정이 비어 있으면 해 볼 만한 것을 하나 건넨다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토', '2026-12-26', '2026-12-28', [{ id: 'd1', date: '2026-12-26', label: '', items: [item('i1', '09:40', '어제 간 곳')] }, { id: 'd2', date: '2026-12-27', label: '', items: [] }]) } });
  await expect(box(page)).toContainText('2일째');
  await box(page).locator('button').click();
  await expect(body(page)).not.toContainText('어제 간 곳');
  await expect(body(page).locator('.idea')).not.toBeEmpty();
});

test('다녀온 뒤: 며칠, 몇 곳, 얼마를 썼는지 돌아보고 풍경을 붙이러 간다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토', '2026-12-24', '2026-12-25', [{ id: 'd1', date: '2026-12-24', label: '', items: [item('i1', '', '기요미즈데라', [{ id: 'e1', name: '입장권', amount: 500, currency: '엔' }]), item('i2', '', '폰토초')] }, { id: 'd2', date: '2026-12-25', label: '', items: [item('i3', '', '니시키', [{ id: 'e2', name: '점심', amount: '1200', currency: '엔' }])] }]) } });
  await expect(box(page)).toContainText('잘 다녀왔');
  await box(page).locator('button').click();
  await expect(body(page)).toContainText('2일');
  await expect(body(page)).toContainText('3곳');
  await expect(body(page)).toContainText('1,700엔');
});

test('이 기기에 일정 사본이 없어도 멈추지 않고 일정을 열 수 있다', async ({ page }) => {
  await open(page, { warm: false, trips: { t1: trip('교토', '2026-12-26', '2026-12-28') } });
  await page.evaluate(() => { warmCacheEvict('t1'); });
  await box(page).locator('button').click();
  await page.click('#v2ModalActions [data-action="open-trip"]');
  await expect(page.locator('#inputTitle')).toHaveValue('교토');
});

for (const lang of ['en', 'ja', 'zh']) test(`${lang}: 꾸리의 말에 한글이 남지 않는다`, async ({ page }) => {
  await open(page);
  const left = await page.evaluate(l => {
    setLang(l); const out = [], han = /[가-힣]/;
    const st = d => ({ id: 'x', title: 'Kyoto', startDate: d, endDate: d });
    [null, st(''), st('2027-04-03'), st('2027-01-10'), st('2026-12-28'), st('2026-12-27'), st('2026-12-25')].forEach(tr => {
      trips = tr ? [tr] : []; profile.tripOrder = tr ? ['x'] : []; renderNextTrip();
      out.push(document.getElementById('nextTrip').innerHTML); if (tr && !tr.startDate) return;
      openKuri(); out.push(document.getElementById('v2ModalBody').innerHTML + document.getElementById('v2ModalActions').innerHTML); v2ModalClose();
    });
    return out.filter(x => han.test(x)).map(x => x.match(/[가-힣][^<]*/)[0]);
  }, lang);
  expect(left).toEqual([]);
});

for (const [w, h] of [[320, 568], [390, 844]]) test(`${w}px: 꾸리의 창이 화면 밖으로 넘치지 않는다`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await open(page, { trips: { t1: trip('교토', '2027-01-10', '2027-01-12') } });
  await page.addStyleTag({ content: '*{animation:none!important}' });   // 올라오는 도중이 아니라 다 올라온 자리에서 잰다
  const bad = await page.evaluate(() => {
    const out = [], st = d => ({ id: 't1', title: '교토', startDate: d, endDate: d });
    LANGS.forEach(l => { setLang(l); [null, st('2027-04-03'), st('2027-01-10'), st('2026-12-27'), st('2026-12-25')].forEach((tr, i) => {
      trips = tr ? [tr] : []; profile.tripOrder = tr ? ['t1'] : []; openKuri();
      const m = document.querySelector('#v2Modal .v2-modal'), r = m.getBoundingClientRect(), a = document.getElementById('v2ModalActions').getBoundingClientRect(), b = document.getElementById('v2ModalBody');
      if (r.left < 0 || r.right > innerWidth || a.bottom > innerHeight || b.scrollWidth > b.clientWidth + 1) out.push([l, i, r.left, r.right, a.bottom, b.scrollWidth, b.clientWidth].join(' '));
      v2ModalClose(); }); });
    return out;
  });
  expect(bad).toEqual([]);
});
