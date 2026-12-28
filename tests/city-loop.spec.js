const { test, expect } = require('./support/fixtures');
const fs = require('fs'), path = require('path');

// 도시를 도는 한 바퀴: 창가의 도시가 할 일을 주고 → 그 도시의 물건을 받고 → 여행 일정 후보가 되고 → 다녀오면 도장 → 다시 창가로
const KYOTO = 2, item = (city, kind) => 100 + city * 5 + kind;
const trip = (title, startDate, endDate, days) => ({ title, startDate, endDate, dayCount: (days || [1]).length, data: JSON.stringify({ title, days: days || [{ id: 'd1', date: startDate, label: '', items: [] }] }) });
async function open(page, { seed = {}, trips = {}, at = '2026-12-27T12:00:00+09:00', city = 'kyoto', lang = 'ko' } = {}) {
  await page.addInitScript(l => localStorage.setItem('ttv2-lang', l), lang);
  await page.clock.setFixedTime(new Date(at));
  await page.goto('/');
  await page.evaluate(([seed, trips]) => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: Object.keys(trips) });
    Object.entries(trips).forEach(([id, m]) => window.__test.seedTrip(id, m));
    Object.entries(seed).forEach(([k, v]) => window.__test.seed('users/u1/daily/' + k, v));
  }, [seed, trips]);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
  await expect(page.locator('#dailyTask')).toBeVisible();
  if (city) await page.evaluate(id => showCity(id), city);
}
const bag = page => page.evaluate(() => window.__test.dump()['users/u1/daily/bag'] || {});
const day = (page, k = '12-27') => page.evaluate(k => ((window.__test.dump()['users/u1/daily/2026'] || {}).days || {})[k], k);
const hint = page => page.locator('.daily-hint .stk').getAttribute('data-s').then(Number);

/* ---------- 1. 창가의 도시가 할 일을 준다 ---------- */
test('창가의 도시가 할 일을 주고, 남기면 무엇을 받는지 먼저 알려 준다', async ({ page }) => {
  await open(page);
  await expect(page.locator('#dailyTask')).toContainText('교토');
  await expect(page.locator('.daily-hint')).toContainText('완료하면 교토 수집품');
  const s = await hint(page), name = await page.evaluate(s => L4(thing(s).name), s);
  expect(Math.floor((s - 100) / 5)).toBe(KYOTO);
  await expect(page.locator('.daily-hint')).toContainText(name);
});

test('도시를 넘기면 할 일과 받을 것도 그 도시 것이 되고, 적던 글은 남는다', async ({ page }) => {
  await open(page);
  await page.fill('#dailyText', '적던 글');
  const was = await hint(page);
  await page.evaluate(() => showCity('lisbon'));
  await expect(page.locator('#dailyTask')).toContainText('리스본');
  expect(await hint(page)).not.toBe(was);
  await expect(page.locator('#dailyText')).toHaveValue('적던 글');
  await page.click('[data-action="win-next"]');
  await expect(page.locator('#dailyTask')).toContainText(await page.evaluate(() => L4(winCity.name)));
});

test('글을 적는 동안에는 시간이 흘러도 도시와 할 일이 바뀌지 않는다', async ({ page }) => {
  await open(page, { city: '' });
  await page.fill('#dailyText', '쓰는 중');
  const was = await page.locator('#dailyTask').textContent();
  await page.clock.setFixedTime(new Date('2026-12-27T18:00:00+09:00'));
  await page.evaluate(() => { tickWindow(); tickWindow(true); });
  await expect(page.locator('#dailyTask')).toHaveText(was);
  await expect(page.locator('#dailyText')).toHaveValue('쓰는 중');
});

test('셋째 날마다 일상의 할 일이 나오고, 그날은 풍경을 받는다', async ({ page }) => {
  await open(page, { seed: { bag: { got: [], start: '2026-12-25' } } });
  expect(await page.evaluate(() => DAILY_TASKS.some(x => x[0] === document.getElementById('dailyTask').textContent))).toBe(true);
  expect(await hint(page)).toBeLessThan(100);
});

test('다른 할 일을 누르면 도시의 할 일과 일상의 할 일이 서로 바뀐다. 하루 한 번', async ({ page }) => {
  await open(page);
  await page.click('[data-action="daily-swap"]');
  await expect(page.locator('#dailyTask')).not.toContainText('교토');
  expect(await hint(page)).toBeLessThan(100);
  await expect(page.locator('[data-action="daily-swap"]')).toHaveCount(0);
  await page.evaluate(() => { daily.swap = null; daily.start = '2026-12-25'; renderDaily(); });
  await expect(page.locator('#dailyTask')).not.toContainText('교토');
  await page.click('[data-action="daily-swap"]');
  await expect(page.locator('#dailyTask')).toContainText('교토');
});

test('다 모은 도시에서는 일상의 할 일이 나온다', async ({ page }) => {
  await open(page, { seed: { bag: { got: [0, 1, 2, 3, 4].map(k => item(KYOTO, k)), start: '2026-12-27' } } });
  await expect(page.locator('#dailyTask')).not.toContainText('교토');
  expect(await hint(page)).toBeLessThan(100);
});

/* ---------- 2. 그 도시의 물건을 받는다 ---------- */
test('남기면 알려 준 바로 그 물건을 받고, 다섯 가지 가운데 몇인지 보여 준다', async ({ page }) => {
  await open(page);
  const s = await hint(page), task = await page.locator('#dailyTask').textContent();
  await page.fill('#dailyText', '보리차 한 잔');
  await page.click('[data-action="daily-fill"]');
  const sheet = page.locator('#v2ModalBody .gift');
  await expect(sheet).toContainText('교토 수집품'); await expect(sheet).toContainText('받았어요');
  await expect(sheet.locator('.five i.on')).toHaveCount(1); await expect(sheet.locator('.five i')).toHaveCount(5);
  await expect(sheet).toContainText('다섯 개 중 한 개');
  await expect.poll(async () => (await bag(page)).got).toEqual([s]);
  const e = await day(page); expect([e.s, e.t]).toEqual([s, '보리차 한 잔']); expect(Object.keys(e).sort()).toEqual(['q', 's', 't']);
  await page.click('#v2Modal [data-action="v2modal-close"]');
  await expect(page.locator('#dailyDone')).toContainText(task);
  await page.evaluate(() => showCity('paris'));                      // 다른 도시로 넘겨도 오늘 한 일은 그대로
  await expect(page.locator('#dailyDone')).toContainText(task);
  await page.reload();
  await expect(page.locator('#dailyDone')).toContainText(task);
});

test('받은 뒤 고쳐 써도 물건은 하나뿐이다', async ({ page }) => {
  await open(page);
  await page.click('[data-action="daily-fill"]');
  await page.click('#v2Modal [data-action="v2modal-close"]');
  await page.evaluate(() => showCity('paris'));
  await page.click('[data-action="daily-edit"]');
  await page.fill('#dailyText', '나중에 적은 말');
  await page.click('[data-action="daily-fill"]');
  await expect(page.locator('#v2Modal')).toBeHidden();
  await expect.poll(async () => (await day(page)).t).toBe('나중에 적은 말');
  expect((await bag(page)).got).toHaveLength(1);
});

test('다섯 가지를 다 모으면 다음 도시를 셋 권하고, 누르면 창가가 그 도시로 바뀐다', async ({ page }) => {
  await open(page, { seed: { bag: { got: [0, 1, 3, 4].map(k => item(KYOTO, k)), start: '2026-12-27' } } });
  await page.click('[data-action="daily-fill"]');
  await expect(page.locator('#v2ModalBody')).toContainText('교토 수집품을 모두 모았어요');
  await page.click('#v2Modal [data-action="v2modal-close"]');
  const next = page.locator('#dailyDone ~ .next-city [data-action="city-go"]');
  await expect(next).toHaveCount(3);
  const id = await next.first().getAttribute('data-city'); expect(id).not.toBe('kyoto');
  await next.first().click();
  expect(await page.evaluate(() => winCity.id)).toBe(id);
});

test('일 년을 날마다 채우면 삼백예순다섯 가지가 겹치지 않게 모인다', async ({ page }) => {
  await open(page, { at: '2027-01-01T12:00:00+09:00' });
  const r = await page.evaluate(() => {
    const start = Date.parse('2027-01-01T12:00:00Z'); daily = Object.assign(dailyBlank('u1'), { start: '2027-01-01' }); const n = {};
    for (let i = 0; i < 365; i++) {
      const k = new Date(start + i * DAY_MS).toISOString().slice(0, 10), c = CITIES[(i * 7) % 48], p = dayPlan(k, c);
      if (!thing(p.s) || !taskText(p.q, p.s)) return [k, p];
      daily.days[k] = { ...p, t: '' }; giveSticker(p.s); n[p.s < 100 ? 'view' : p.s < 900 ? 'city' : 'day'] = (n[p.s < 100 ? 'view' : p.s < 900 ? 'city' : 'day'] || 0) + 1;
    }
    return [new Set(daily.got).size, n];
  });
  expect(r).toEqual([365, { view: 100, city: 240, day: 25 }]);
});

test('물건 265가지의 그림과 네 언어 글이 모두 있다', async ({ page }) => {
  await page.goto('/');
  const [bad, src] = await page.evaluate(() => {
    const bad = [], src = [], all = [...CITIES.flatMap((c, i) => [0, 1, 2, 3, 4].map(k => 100 + i * 5 + k)), ...SPECIAL_DAYS.map((_, i) => 900 + i)];
    ['ko', 'en', 'ja', 'zh'].forEach(l => { setLang(l); all.forEach(s => { const x = thing(s); if (!x || !L4(x.name) || !thingTale(s)) bad.push([l, s]); });
      CITIES.forEach((c, i) => [0, 1, 2, 3, 4].forEach(k => [0, 1, 2, 3, 4, 5].forEach(v => { const q = taskText(200 + k * 10 + v, 100 + i * 5 + k); if (!q || /[{}]|undefined/.test(q) || !q.includes(L4(c.name))) bad.push([l, q]); })));
      SPECIAL_DAYS.forEach((d, i) => [300, 301].forEach(q => { const x = taskText(q, 900 + i); if (!x.includes(L4(d[2])) || /[{}]/.test(x)) bad.push([l, x]); })); });
    all.forEach(s => src.push(thing(s).src)); return [bad.slice(0, 9), src];
  });
  expect(bad).toEqual([]); expect(new Set(src).size).toBe(265);
  expect(src.filter(f => !fs.existsSync(path.join(__dirname, '..', f)))).toEqual([]);
});

test('모르는 번호가 기록에 있어도 화면은 멀쩡하다', async ({ page }) => {
  await open(page, { seed: { '2026': { days: { '12-26': { q: 260, s: 899, t: '옛 기록' }, '12-27': { q: 999, s: 640, t: '오늘' } } }, bag: { got: [899, 640, 3], start: '2026-12-20', placed: { t1: { d1: 899 } } } } });
  await expect(page.locator('#dailyDone')).toContainText('오늘');
  await page.click('#homeNav [data-tab="sky"]');
  await page.click('.port[data-day="2026-12-26"]');
  await expect(page.locator('#v2ModalBody')).toContainText('옛 기록');
  await page.click('#v2Modal [data-action="v2modal-close"]');
  for (const n of ['city', 'day', 'month']) await page.click(`[data-action="sub-tab"][data-sub="${n}"]`);
  await expect(page.locator('#gotGrid button')).toHaveCount(1);
});

/* ---------- 특별한 날 ---------- */
test('특별한 날에는 그날의 것을 받는다', async ({ page }) => {
  await open(page, { at: '2026-12-25T12:00:00+09:00' });
  await expect(page.locator('#dailyTask')).toContainText('크리스마스');
  await expect(page.locator('.daily-hint')).toContainText('작은 트리');
  await page.click('[data-action="daily-swap"]');                    // 할 일을 바꿔도 받는 것은 그날의 것
  await expect(page.locator('#dailyTask')).not.toContainText('크리스마스');
  await expect(page.locator('.daily-hint')).toContainText('작은 트리');
  await page.click('[data-action="daily-fill"]');
  await expect(page.locator('#v2ModalBody .gift')).toContainText('‘작은 트리’를 받았어요');
  await expect.poll(async () => (await bag(page)).got).toEqual([923]);
});

test('작년에 받은 특별한 날은 올해 다시 주지 않고, 도시의 할 일이 나온다', async ({ page }) => {
  await open(page, { at: '2026-12-25T12:00:00+09:00', seed: { bag: { got: [923], start: '2026-12-24' } } });
  await expect(page.locator('#dailyTask')).toContainText('교토');
});

test('놓친 특별한 날을 광고로 채우면 무엇을 받는지 알려 주고, 그날의 것을 준다', async ({ page }) => {
  await open(page, { seed: { bag: { got: [], start: '2026-12-24' } } });
  await page.click('#homeNav [data-tab="sky"]');
  await page.click('.port[data-day="2026-12-25"]');
  await expect(page.locator('#v2ModalBody')).toContainText('작은 트리');
  await page.evaluate(() => { v2ModalClose(); adGive('2026-12-25'); });
  await expect.poll(async () => (await bag(page)).got).toEqual([923]);
  expect((await day(page, '12-25')).a).toBe(true);
});

/* ---------- 3. 여행으로 이어진다 ---------- */
const plan = [{ id: 'd1', date: '2027-04-03', label: '', items: [{ id: 'i1', time: '10:00', place: '도착', memo: '', expenses: [] }] }, { id: 'd2', date: '2027-04-04', label: '', items: [] }];
const tripData = page => page.evaluate(() => window.__test.dump()['trips/t1/content/main'] || window.__test.dump()['trips/t1']);
test('모아 둔 그 도시의 물건을 여행 일정에 넣을 수 있다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토 벚꽃 여행', '2027-04-03', '2027-04-04', plan) }, seed: { '2026': { days: { '12-27': { q: 1, s: 5, t: '' } } }, bag: { got: [5, item(KYOTO, 1), item(KYOTO, 2), item(KYOTO, 4), item(0, 1)], start: '2026-12-20' } } });
  await page.evaluate(() => openTrip('t1'));
  await page.click('#haveRow');
  const sheet = page.locator('#v2ModalBody');
  await expect(sheet).toContainText('모은 교토 수집품으로 일정 만들기');
  await expect(sheet.locator('.have li')).toHaveCount(2);            // 풍경은 아직, 한마디는 일정이 아니다. 서울 것도 아니다
  await expect(sheet.locator('.have li').first()).toContainText('말차');
  await sheet.locator('.have-days [data-day-id="d2"]').click();
  await sheet.locator('.have li').first().locator('[data-action="have-put"]').click();
  await expect(sheet.locator('.have li').first()).toContainText('넣었어요');
  await page.click('#v2Modal [data-action="v2modal-close"]');
  await expect(page.locator('#day-d2 .tl-place')).toHaveValue('말차 맛보기');
  await expect.poll(() => page.evaluate(() => JSON.stringify(window.__test.dump()).includes('말차 맛보기'))).toBe(true);
});

test('모은 것이 없거나 어느 도시인지 모르는 여행에는 그 줄이 나오지 않는다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토 여행', '2027-04-03', '2027-04-04', plan), t2: trip('우리끼리', '2027-05-03', '2027-05-04', plan) }, seed: { bag: { got: [5, item(0, 1)], start: '2026-12-20' } } });
  await page.evaluate(() => openTrip('t1')); await expect(page.locator('#haveRow')).toBeHidden();
  await page.evaluate(() => openTrip('t2')); await expect(page.locator('#haveRow')).toBeHidden();
});

test('그 도시의 일정을 적으면 오늘의 한 칸으로 치고, 그 도시 물건을 하루 하나만 준다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토 여행', '2027-04-03', '2027-04-04', plan) }, city: 'paris' });
  await page.evaluate(() => { openTrip('t1'); });
  await expect(page.locator('#day-d1')).toBeVisible();
  await page.evaluate(() => setMode('edit'));
  await page.click('[data-action="add-item"][data-day-id="d2"]');
  await page.fill('#day-d2 .tl-place', '기요미즈데라'); await page.press('#day-d2 .tl-place', 'Tab');
  await expect(page.locator('#miniToast')).toContainText('교토 수집품');
  await expect.poll(async () => ((await bag(page)).got || []).length).toBe(1);
  expect(Math.floor(((await bag(page)).got[0] - 100) / 5)).toBe(KYOTO);
  await page.fill('#day-d1 .tl-place', '니시키 시장'); await page.press('#day-d1 .tl-place', 'Tab');
  expect((await bag(page)).got).toHaveLength(1);
  await page.evaluate(() => { showScreen('mypage'); showHomeTab('home'); });
  await expect(page.locator('#dailyDone')).toContainText('여행 일정을 짠 날');
});

test('짐을 다 챙기면 그 도시 물건을 받는다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토 여행', '2027-01-10', '2027-01-11', plan) }, city: 'paris' });
  await page.click('#nextTrip [data-action]');
  const things = page.locator('.pack-grid button'); const n = await things.count();
  for (let i = 0; i < n; i++) { expect((await bag(page)).got || []).toHaveLength(0); await things.nth(i).click(); }
  await expect.poll(async () => ((await bag(page)).got || []).length).toBe(1);
  expect(Math.floor(((await bag(page)).got[0] - 100) / 5)).toBe(KYOTO);
});

test('즉흥 미션을 하면 그 여행의 도시 물건을 받는다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토 여행', '2026-12-27', '2026-12-28', plan) } });
  await page.evaluate(() => openTrip('t1'));
  await page.click('#editTabs [data-tab="winging"]'); await page.click('#wingDone');
  await expect.poll(async () => Math.floor((((await bag(page)).got || [0])[0] - 100) / 5)).toBe(KYOTO);
});

/* ---------- 4. 다녀오면 도장 ---------- */
test('다녀온 도시에는 도장을 찍을 수 있고, 안 가 본 도시에는 찍을 수 없다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토 가을', '2026-11-20', '2026-11-22'), t2: trip('파리 여름', '2027-06-01', '2027-06-03') } });
  await page.click('#homeNav [data-tab="sky"]'); await page.click('[data-action="sub-tab"][data-sub="city"]');
  await expect(page.locator('.city-page h1')).toHaveText('교토');
  await page.click('.city-page [data-action="stamp"]');
  await expect(page.locator('.city-page .stamp.on')).toBeVisible();
  await expect(page.locator('.city-page')).toContainText('11월 20일');
  await expect.poll(async () => (await bag(page)).stamps).toEqual({ kyoto: '2026-11-20' });
  await page.evaluate(() => openCityPage('paris'));
  await expect(page.locator('.city-page h1')).toHaveText('파리');
  await expect(page.locator('.city-page [data-action="stamp"]')).toHaveCount(0);
  await page.click('.city-page [data-action="stamp-why"]');
  await expect(page.locator('#miniToast')).toContainText('다녀오면');
  await page.evaluate(() => stampCity('paris'));
  expect((await bag(page)).stamps).toEqual({ kyoto: '2026-11-20' });
});

test('여행을 지워도 찍어 둔 도장은 남는다', async ({ page }) => {
  await open(page, { seed: { bag: { got: [], start: '2026-12-01', stamps: { kyoto: '2026-11-20' } } } });
  await page.click('#homeNav [data-tab="sky"]'); await page.click('[data-action="sub-tab"][data-sub="city"]');
  await expect(page.locator('.city-page .stamp.on')).toBeVisible();
});

test('돌아온 뒤 꾸리에게서도 도장을 찍을 수 있다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토 겨울', '2026-12-24', '2026-12-26') } });
  await page.click('#nextTrip [data-action]');
  await page.click('#v2Modal [data-action="stamp"]');
  await expect.poll(async () => (await bag(page)).stamps).toEqual({ kyoto: '2026-12-24' });
  await expect(page.locator('#v2ModalBody .stamp.on')).toBeVisible();
});

/* ---------- 5. 창가에 남는다 ---------- */
test('다녀온 도시가 창가에 뜨면 도장과, 그 도시에서 남긴 말이 보인다', async ({ page }) => {
  await open(page, { seed: { '2026': { days: { '12-20': { q: 211, s: item(KYOTO, 1), t: '말차가 썼다' } } }, bag: { got: [item(KYOTO, 1)], start: '2026-12-20', stamps: { kyoto: '2026-12-20' } } } });
  await expect(page.locator('#winMark')).toContainText('다녀온 도시');
  await expect(page.locator('#winMark')).toContainText('말차가 썼다');
  await expect(page.locator('#winMark .stamp')).toBeVisible();
  await page.evaluate(() => showCity('paris'));
  await expect(page.locator('#winMark')).toBeHidden();
});

test('처음 뜨는 도시는 곧 떠날 여행의 도시다', async ({ page }) => {
  await open(page, { city: '', at: '2026-12-27T07:10:00+09:00', trips: { t1: trip('교토 여행', '2027-01-20', '2027-01-22') } });
  expect(await page.evaluate(() => winCity.id)).toBe('kyoto');
});

test('고른 도시는 그곳의 지금 하늘로 보여 준다', async ({ page }) => {
  await open(page, { city: 'kyoto' });                               // 한낮. 테마는 새벽
  await expect(page.locator('#winBg')).toHaveAttribute('src', 'sky/city/kyoto-day.webp');
  await page.evaluate(() => { renderWindow('tick'); showHomeTab('trips'); showHomeTab('home'); });
  expect(await page.evaluate(() => winCity.id)).toBe('kyoto');
});

/* ---------- 수집품 ---------- */
test('수집품은 달력, 도시, 특별한 날로 나뉜다', async ({ page }) => {
  await open(page, { seed: { bag: { got: [3, 7, item(KYOTO, 1), item(0, 3), 923], start: '2026-12-20' } } });
  await page.click('#homeNav [data-tab="sky"]');
  await expect(page.locator('[data-action="sub-tab"]')).toHaveText(['달력', '도시', '특별한 날']);
  await expect(page.locator('#gotGrid button')).toHaveCount(2);      // 풍경 백 장만
  await expect(page.locator('.got-head span')).toContainText('2');
  await page.click('[data-action="sub-tab"][data-sub="city"]');
  await expect(page.locator('.city-page h1')).toHaveText('교토');
  await expect(page.locator('.city-page .city-five [data-action="got-open"]')).toHaveCount(1);
  await expect(page.locator('.city-page .city-five [data-action="five-why"]')).toHaveCount(4);
  await page.click('.city-page .city-five [data-action="got-open"]');
  await expect(page.locator('#v2ModalBody')).toContainText('말차');
  await page.click('#v2Modal [data-action="v2modal-close"]');
  await page.click('.city-row[data-city="seoul"]');
  await expect(page.locator('.city-page h1')).toHaveText('서울');
  const few = await page.locator('.city-row').count(); expect(few).toBeLessThan(10);
  await page.click('[data-action="city-all"]');
  await expect(page.locator('.city-row')).toHaveCount(47);
  await page.click('[data-action="sub-tab"][data-sub="day"]');
  await expect(page.locator('.day-grid > *')).toHaveCount(25);
  await expect(page.locator('.day-grid .on')).toHaveCount(1);
  await expect(page.locator('#paneSky')).toContainText('12월 31일');
});

test('도시 화면에서 창가로 갈 때는 어디로 가는지 적혀 있다', async ({ page }) => {
  await open(page);
  await page.click('#homeNav [data-tab="sky"]'); await page.click('[data-action="sub-tab"][data-sub="city"]');
  await page.evaluate(() => openCityPage('lisbon'));
  const go = page.locator('.city-page [data-action="city-go"]');
  await expect(go).toContainText('창가에서 리스본');
  await go.click();
  await expect(page.locator('#paneHome')).toBeVisible();
  await expect(page.locator('#dailyTask')).toContainText('리스본');
});

for (const lang of ['ko', 'en', 'ja', 'zh']) test(`${lang}: 좁은 화면에서도 옆으로 밀리지 않고, 빠진 글이 없다`, async ({ page }) => {
  const missing = []; page.on('console', m => { if (/missing key/.test(m.text())) missing.push(m.text()); });
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, { lang, trips: { t1: trip('교토 겨울', '2026-12-24', '2026-12-26', plan) }, seed: { bag: { got: [3, item(KYOTO, 1), item(KYOTO, 2), item(KYOTO, 3), 923], start: '2026-12-27', stamps: { kyoto: '2026-12-24' } } } });
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth), over = sel => page.evaluate(sel => { const b = document.querySelector(sel); return b.scrollWidth - b.clientWidth; }, sel);
  expect(await wide()).toBeLessThanOrEqual(0);
  await page.click('[data-action="daily-fill"]'); await expect(page.locator('.gift')).toBeVisible(); expect(await over('#v2Modal .v2-modal')).toBeLessThanOrEqual(0);
  await page.click('#v2Modal [data-action="v2modal-close"]'); expect(await wide()).toBeLessThanOrEqual(0);
  await page.click('#homeNav [data-tab="sky"]');
  for (const n of ['city', 'day']) { await page.click(`[data-action="sub-tab"][data-sub="${n}"]`); expect(await wide(), n).toBeLessThanOrEqual(0); }
  await page.evaluate(() => openTrip('t1')); await page.click('#haveRow'); expect(await over('#v2Modal .v2-modal')).toBeLessThanOrEqual(0);
  const text = await page.locator('#v2ModalBody').innerText(); expect(text).not.toMatch(/[{}]|undefined/);
  expect(missing).toEqual([]);
});
