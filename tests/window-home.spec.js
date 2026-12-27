const { test, expect } = require('./support/fixtures');

const NOON = new Date('2026-12-27T12:00:00+09:00');
const trip = (title, startDate, endDate) => ({ title, startDate, endDate, dayCount: 1, data: JSON.stringify({ title, days: [{ id: 'd1', date: startDate, label: '', items: [] }] }) });
async function open(page, { trips = {}, seed = {}, order, at = NOON } = {}) {
  await page.clock.setFixedTime(at);
  await page.goto('/');
  await page.evaluate(([trips, seed, order]) => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: order || Object.keys(trips) });
    Object.entries(trips).forEach(([id, m]) => window.__test.seedTrip(id, m));
    Object.entries(seed).forEach(([k, v]) => window.__test.seed(k, v));
  }, [trips, seed, order]);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '홍길동', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
}

test('첫 화면: 날짜, 도시 한 줄, 오늘의 칸, 아래 메뉴 세 개', async ({ page }) => {
  await open(page);
  await expect(page.locator('#winDate')).toHaveText('12월 27일 일요일');
  await expect(page.locator('#winHead .win-city')).toHaveText(/^[가-힣]+ [A-Z][A-Za-z ]+$/);
  await expect(page.locator('#winHead .win-clock')).toHaveText(/^\d{1,2}:\d\d(오전|오후)$/);
  await expect(page.locator('#paneHome')).not.toContainText(/일출|일몰|해 뜨기|해 지기/);
  await expect(page.locator('#winSay')).not.toBeEmpty();
  await expect(page.locator('#winBg')).toHaveAttribute('src', /^sky\/city\/[a-z]+-(dawn|day|dusk|night)\.webp$/);
  await expect(page.locator('#homeNav button')).toHaveText(['창가', '모은 하늘', '여행']);
  await expect(page.locator('#homeNav [aria-current]')).toHaveText('창가');
});

test('다른 도시 보기를 누르면 도시가 바뀐다', async ({ page }) => {
  await open(page);
  const before = await page.locator('#winHead').textContent();
  await page.click('[data-action="win-next"]');
  expect(await page.locator('#winHead').textContent()).not.toBe(before);
});

test('꾸리 아래에는 글이 없다. 누르면 가장 가까운 여행이 열린다', async ({ page }) => {
  await open(page, { order: ['jeju', 'old', 'kyoto'], trips: {
    jeju: trip('제주 가족 여행', '2027-05-01', '2027-05-03'), old: trip('작년 부산', '2025-05-01', '2025-05-03'), kyoto: trip('교토 벚꽃 여행', '2027-04-03', '2027-04-05') } });
  const box = page.locator('#nextTrip');
  expect(await box.evaluate(e => { const c = e.cloneNode(true); c.querySelectorAll('svg').forEach(x => x.remove()); return c.textContent.trim(); })).toBe('');
  await expect(box.locator('.kuri-cal')).toHaveText('97');   // 글 대신 달력 그림의 숫자
  await expect(box.locator('button')).toHaveAttribute('aria-label', /교토 벚꽃 여행.*97일/);   // 화면을 읽어 주는 기능에는 말로
  await expect(box.locator('image').first()).toHaveAttribute('href', /^sky\/city\/kyoto-/);   // 가는 곳을 꿈꾼다
  await box.locator('button').click();
  await expect(page.locator('#inputTitle')).toHaveValue('교토 벚꽃 여행');
});

test('여행이 없으면 꾸리가 빈 표 옆에서 자고, 누르면 새 여행을 만든다', async ({ page }) => {
  await open(page);
  await expect(page.locator('#nextTrip .kuri-none')).toBeVisible();
  await expect(page.locator('#nextTrip .kuri-cal')).toHaveCount(0);
  await page.click('#nextTrip button');
  await expect(page.locator('section[data-screen="editor"]')).toBeVisible();
});

test('짐을 챙기는 주에는 체크리스트에서 챙긴 만큼 꾸리의 목록에 표시가 된다', async ({ page }) => {
  await open(page);
  const got = await page.evaluate(() => [[8, 2], [8, 8], [0, 0]].map(([all, done]) => { const d = document.createElement('div'); d.innerHTML = kuriScene({ mood: 'list', n: 5, all, done }); return [d.querySelectorAll('.tick').length, d.querySelectorAll('.box').length]; }));
  expect(got).toEqual([[1, 4], [4, 4], [0, 4]]);
});

test('오늘 한 칸을 남기면 꾸리가 좋아한다', async ({ page }) => {
  await open(page);
  await page.click('[data-action="daily-fill"]');
  await expect(page.locator('#nextTrip .kuri-scene.cheer')).toBeVisible();
});

test('꾸리는 남은 날에 따라 달라진다', async ({ page }) => {
  await open(page);
  const mood = await page.evaluate(() => ['2027-04-03', '2027-01-20', '2027-01-02', '2026-12-28', '2026-12-26', '2026-12-24']
    .map((d, i) => kuriMood(tripWhen({ startDate: d, endDate: i === 4 ? '2026-12-29' : d }))).concat(kuriMood(null)));
  expect(mood).toEqual(['nap', 'sock', 'list', 'door', 'trip', 'back', 'none']);
});

test('모은 하늘: 채운 날은 열린 창, 쉰 날은 덮개, 오늘은 반쯤', async ({ page }) => {
  await open(page, { seed: { 'users/u1/daily/2026': { days: { '12-03': { q: 1, s: 4, t: '첫눈' }, '12-10': { q: 2, s: 9, t: '' } } }, 'users/u1/daily/bag': { got: [4, 9], start: '2026-12-01' } } });
  await page.click('#homeNav [data-tab="sky"]');
  await expect(page.locator('#paneSky h1')).toHaveText('12월의 창');
  await expect(page.locator('.month-sub')).toContainText('2번 열었어요');
  await expect(page.locator('.port')).toHaveCount(31);
  await expect(page.locator('.port.open')).toHaveCount(2);
  await expect(page.locator('.port.today')).toHaveCount(1);
  await page.click('.port.open >> nth=0');
  await expect(page.locator('#v2ModalBody')).toContainText('첫눈');
});

test('받은 풍경: 창문 100칸 가운데 받은 것만 열려 있고, 누르면 언제 받았는지 보인다', async ({ page }) => {
  await open(page, { seed: { 'users/u1/daily/2026': { days: { '12-03': { q: 1, s: 4, t: '첫눈' } } }, 'users/u1/daily/bag': { got: [9, 4], start: '2026-12-01' } } });
  await page.click('#homeNav [data-tab="sky"]');
  await expect(page.locator('#gotGrid > *')).toHaveCount(100);
  await expect(page.locator('#gotGrid .open')).toHaveCount(2);
  expect(await page.locator('#gotGrid > *').evaluateAll(els => els.flatMap((e, i) => e.classList.contains('open') ? [i] : []))).toEqual([4, 9]);   // 자리는 늘 그대로
  expect((await page.locator('#gotGrid > :not(.open)').allTextContents()).join('').trim()).toBe('');   // 못 받은 풍경의 이름은 알려 주지 않는다
  await expect(page.locator('.got')).toContainText('닫힌 창을 누르면 광고를 보고 열 수 있어요');
  await page.click('#gotGrid .open >> nth=0');
  await expect(page.locator('#v2ModalBody')).toContainText('맑은 바다');
  await expect(page.locator('#v2ModalBody')).toContainText('12월 3일');
});

test('아직 한 장도 없으면 모두 닫힌 창 100칸이 보인다', async ({ page }) => {
  await open(page);
  await page.click('#homeNav [data-tab="sky"]');
  await expect(page.locator('#gotGrid > *')).toHaveCount(100);
  await expect(page.locator('#gotGrid .open')).toHaveCount(0);
  await expect(page.locator('[data-action="got-attach"]')).toHaveCount(0);
});

test('지난달로 넘기면 그해 기록을 읽어 온다. 다음 달로는 못 간다', async ({ page }) => {
  await open(page, { at: new Date('2027-01-05T12:00:00+09:00'), seed: { 'users/u1/daily/2026': { days: { '12-31': { q: 1, s: 4, t: '' } } } } });
  await page.click('#homeNav [data-tab="sky"]');
  await expect(page.locator('[data-action="month-go"][data-by="1"]')).toBeDisabled();
  await page.click('[data-action="month-go"][data-by="-1"]');
  await expect(page.locator('#paneSky h1')).toHaveText('12월의 창');
  await expect(page.locator('.port.open')).toHaveCount(1);
});

test('한 달 그림을 만든다', async ({ page }) => {
  await open(page, { seed: { 'users/u1/daily/2026': { days: { '12-03': { q: 1, s: 4, t: '첫눈' } } } } });
  const r = await page.evaluate(async () => { const b = await monthPicture(2026, 12), i = await createImageBitmap(b); return [b.type, i.width, i.height > 900]; });
  expect(r).toEqual(['image/png', 1080, true]);
});

test('즉흥 모드에서 미션을 하면 하루 한 번 풍경을 받는다', async ({ page }) => {
  await open(page, { trips: { t1: trip('교토', '2027-04-03', '2027-04-03') } });
  await page.click('#nextTrip button');
  await page.click('#wingSwitch');
  await page.click('#wingDone');
  await expect(page.locator('#wingDone')).toBeDisabled();
  await expect.poll(() => page.evaluate(() => (window.__test.dump()['users/u1/daily/bag'] || {}).wing)).toBe('2026-12-27');
  expect(await page.evaluate(() => window.__test.dump()['users/u1/daily/bag'].got.length)).toBe(1);
});

for (const [w, h] of [[320, 568], [360, 740], [390, 844]]) for (const lang of ['ko', 'en', 'ja', 'zh']) {
  test(`${w}x${h} ${lang}: 옆으로 밀리지 않고, 남기기 버튼이 아래 메뉴에 가리지 않는다`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page, { trips: { t1: trip('교토와 오사카 벚꽃 여행', '2027-04-03', '2027-04-05') } });
    await page.evaluate(l => setLang(l), lang);
    for (const tab of ['home', 'sky', 'trips']) {
      await page.click(`#homeNav [data-tab="${tab}"]`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), tab).toBeLessThanOrEqual(0);
    }
    await page.click('#homeNav [data-tab="home"]');
    await page.evaluate(() => window.scrollTo(0, 9999));
    const [low, nav] = await page.evaluate(() => [document.querySelector('.win-low').getBoundingClientRect().bottom, document.getElementById('homeNav').getBoundingClientRect().top]);
    expect(low).toBeLessThanOrEqual(nav + 1);
  });
}

test('영어에서는 도시 이름을 두 번 쓰지 않는다', async ({ page }) => {
  await open(page);
  await page.evaluate(() => setLang('en'));
  await expect(page.locator('#winHead .win-city')).toHaveText(await page.evaluate(() => winCity.name[1]));
  await expect(page.locator('#winHead .win-clock')).toHaveText(/(AM|PM)$/);
});

test('시간이 흐르면 해가 곡선을 따라 오른쪽으로 간다', async ({ page }) => {
  await open(page);
  const at = t => page.evaluate(t => { winCity = CITIES.find(c => c.id === 'seoul'); drawWindow(new Date(t)); const b = document.querySelector('#winArc .orb').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, t);
  const [am, noon, pm] = [await at('2026-12-27T00:00:00Z'), await at('2026-12-27T03:34:00Z'), await at('2026-12-27T07:30:00Z')];
  expect(am[0]).toBeLessThan(noon[0]); expect(noon[0]).toBeLessThan(pm[0]);
  expect(noon[1]).toBeLessThan(am[1]); expect(noon[1]).toBeLessThan(pm[1]);
});

for (const w of [320, 360, 390]) test(`${w}px: 어느 도시, 어느 언어에서도 시각과 도시 글자가 서로 겹치지 않는다`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: 740 });
  await open(page);
  const bad = await page.evaluate(async () => {
    // 큰 숫자는 글자 상자 위아래의 빈 곳을 빼고 실제로 칠해지는 높이로 잰다
    const out = [], box = el => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(), k = el.matches('.win-clock b') ? parseFloat(getComputedStyle(el).fontSize) * .26 : 0; return { left: b.left, right: b.right, top: b.top + k, bottom: b.bottom - k }; };
    for (const l of ['ko', 'ja', 'zh', 'en']) {
      setLang(l); await document.fonts.ready;
      for (const c of CITIES) {
        winCity = c; drawWindow(new Date('2026-12-27T03:48:00Z'));
        const q = s => [...document.querySelectorAll(s)].map(e => [s, box(e)]);
        const all = [...q('#winDate'), ...q('.win-city'), ...q('.win-clock b'), ...q('.win-clock small'), ...q('#winSay'), ['me', document.querySelector('.win-me').getBoundingClientRect()]];
        if (all.length !== 6) out.push('빠진 글자 ' + l + ' ' + c.id);
        all.forEach(([n, a], i) => { if (a.left < 0 || a.right > innerWidth) out.push([l, c.id, n, '화면 밖'].join(' ')); all.slice(i + 1).forEach(([m, b]) => { const ov = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && ov > 3) out.push([l, c.id, n, m].join(' ')); }); });
      }
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test('긴 도시 이름도 두 줄로 넘어가지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  const bad = await page.evaluate(async () => {
    const out = [];
    for (const l of ['ko', 'ja', 'zh', 'en']) {
      setLang(l); await document.fonts.ready;
      for (const c of CITIES) { winCity = c; drawWindow(); const el = document.querySelector('#winHead .win-city'); if (el.getClientRects().length && el.offsetHeight > parseFloat(getComputedStyle(el).lineHeight) * 1.5) out.push(l + ' ' + el.textContent); }
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test('작은 화면에서 글이 길어도 아래 메뉴 글자와 겹쳐 보이지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, { trips: { t1: trip('교토 벚꽃 여행', '2027-04-03', '2027-04-05'), t2: trip('제주', '2027-05-01', '2027-05-02') } });
  expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)).toBe(true);
  // 메뉴 글자가 놓인 높이에서는 뒤가 비치지 않아야 한다
  const alpha = await page.evaluate(() => { const m = getComputedStyle(document.getElementById('homeNav')).backgroundImage.match(/rgba?\([^)]*\)/g) || []; const last = (m[m.length - 1] || 'rgba(0,0,0,0)').split(',')[3]; return last === undefined ? 1 : parseFloat(last); });
  expect(alpha).toBeGreaterThan(.95);
  await page.evaluate(() => scrollTo(0, 1e5));
  const [low, nav] = [await page.locator('#nextTrip').boundingBox(), await page.locator('#homeNav button').first().boundingBox()];
  expect(low.y + low.height).toBeLessThanOrEqual(nav.y + 14);
});

test('넓은 화면에서 글 뒤 덮개가 네모난 띠로 보이지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  // 도시 그림을 치우고 단색 위에서 재면 덮개의 경계만 남는다
  await page.addStyleTag({ content: '#winBg{display:none} .win{background:#8fa9c8!important}' });
  const row = async y => {
    const shot = (await page.screenshot({ clip: { x: 0, y, width: 1280, height: 1 } })).toString('base64');
    return page.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = 1280; c.height = 1; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [310, 330, 950, 970].map(n => x.getImageData(n, 0, 1, 1).data[0]); }, shot);
  };
  const now = await page.locator('.win-now').boundingBox(), low = await page.locator('.win-low').boundingBox();
  for (const y of [now.y + now.height / 2, low.y + low.height - 8]) { const [a, b, c, d] = await row(Math.round(y)); expect([Math.abs(a - b), Math.abs(c - d)]).toEqual([0, 0]); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);
});

// 여행 소식은 꾸리만 알려 주므로, 짧은 화면에서도 밀어 올리지 않고 보여야 한다
for (const [w, h] of [[360, 640], [375, 667], [390, 664], [412, 780], [390, 844]]) test(`${w}x${h}: 꾸리가 아래 메뉴에 가리지 않고 한 화면에 들어온다`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await open(page, { order: ['kyoto'], trips: { kyoto: trip('교토 벚꽃 여행', '2027-04-03', '2027-04-05') } });
  const over = [];
  for (const lang of ['ko', 'en', 'ja', 'zh']) {
    await page.evaluate(l => setLang(l), lang);
    const r = await page.evaluate(() => { const k = document.querySelector('#nextTrip .kuri-scene').getBoundingClientRect(); return [Math.round(k.bottom - document.getElementById('homeNav').getBoundingClientRect().top), Math.round(k.height)]; });
    if (r[0] > 6 || r[1] < 88) over.push([lang, ...r].join(' '));
  }
  expect(over).toEqual([]);
});
