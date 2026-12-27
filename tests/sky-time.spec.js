const { test, expect } = require('./support/fixtures');

// 해 뜨고 지는 시각: 공개된 표와 몇 분 안에서 맞아야 한다.
test('해 뜨는 시각과 지는 시각을 도시마다 계산한다', async ({ page }) => {
  await page.goto('/');
  const got = await page.evaluate(() => {
    const at = (id, iso) => {
      const c = CITIES.find(x => x.id === id);
      const s = sunTimes(new Date(iso), c.lat, c.lon);
      return [cityClock(c, s.rise), cityClock(c, s.set)];
    };
    return { seoul: at('seoul', '2026-06-21T03:00:00Z'), newyork: at('newyork', '2026-12-27T17:00:00Z'), sydney: at('sydney', '2026-12-27T02:00:00Z') };
  });
  const min = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const near = (a, b) => expect(Math.abs(min(a) - min(b)), a + ' ~ ' + b).toBeLessThanOrEqual(4);
  near(got.seoul[0], '05:11'); near(got.seoul[1], '19:57');
  near(got.newyork[0], '07:19'); near(got.newyork[1], '16:34');
  near(got.sydney[0], '05:44'); near(got.sydney[1], '20:08');
});

test('시각에 따라 새벽·낮·저녁·밤 그림이 바뀐다', async ({ page }) => {
  await page.goto('/');
  const got = await page.evaluate(() => {
    const ny = CITIES.find(x => x.id === 'newyork');
    return ['2026-12-27T12:12:00Z', '2026-12-27T17:00:00Z', '2026-12-27T21:30:00Z', '2026-12-28T04:00:00Z'].map(t => cityPhase(ny, new Date(t)));
  });
  expect(got).toEqual(['dawn', 'day', 'dusk', 'night']);
});

test('이야기는 시간대, 그 도시의 계절, 특별한 날에 맞게 고른다', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(() => {
    const c = id => CITIES.find(x => x.id === id), ko = a => a.map(x => x[0]), on = (id, iso, th) => { applyTheme(th || 'a'); return storiesNow(c(id), new Date(iso)); };
    const winter = on('seoul', '2027-01-20T00:00:00Z'), south = on('sydney', '2027-01-20T00:00:00Z'), night = on('seoul', '2027-01-20T14:00:00Z', 'd');
    return { winter: ko(winter.rest), south: ko(south.rest), night: ko(night.rest), none: winter.fest.length,
      fest: [['kyoto', '2027-07-10T03:00:00Z'], ['seoul', '2027-09-15T03:00:00Z'], ['seoul', '2027-02-07T03:00:00Z'], ['rio', '2027-02-09T15:00:00Z'], ['newyork', '2026-11-26T17:00:00Z'], ['newyork', '2026-11-19T17:00:00Z'], ['istanbul', '2027-02-20T12:00:00Z']].map(([id, t]) => ko(on(id, t).fest)[0] || '') };
  });
  expect(r.winter).toContain('붕어빵 봉지를 품에 안고 걸어요'); expect(r.winter).toContain('빵집 셔터가 반쯤 올라갔어요');
  expect(r.winter.join()).not.toMatch(/은행잎|포장마차/);
  expect(r.south).toContain('발에 모래를 묻힌 채 버스를 타요');   // 남반구의 1월은 여름
  expect(r.night).toContain('포장마차에서 어묵 국물이 끓고 있어요');
  expect(r.none).toBe(0);
  expect(r.fest[0]).toContain('기온 축제'); expect(r.fest[1]).toContain('추석'); expect(r.fest[2]).toContain('설날'); expect(r.fest[3]).toContain('카니발');
  expect(r.fest[4]).toContain('풍선'); expect(r.fest[5]).toBe(''); expect(r.fest[6]).toContain('라마단');
});

test('같은 도시를 다시 봐도 다른 이야기가 나오고, 특별한 날 이야기가 먼저다', async ({ page }) => {
  await page.goto('/');
  const [plain, fest] = await page.evaluate(() => {
    const c = CITIES.find(x => x.id === 'kyoto'), six = iso => [0, 1, 2, 3, 4, 5].map(n => cityStory(c, new Date(iso), n)[0]);
    return [six('2027-05-20T00:00:00Z'), six('2027-07-10T00:00:00Z')];
  });
  expect(new Set(plain.slice(0, 3)).size).toBe(3);
  expect(fest[0]).toContain('기온 축제'); expect(new Set(fest).size).toBeGreaterThanOrEqual(4);
});

test('해가 뜨고 지는 이야기는 드물다', async ({ page }) => {
  await page.goto('/');
  const [sun, all] = await page.evaluate(() => {
    const t = CITIES.flatMap(c => [...Object.values(c.say).map(x => x[0]), ...Object.values(storyBook(c.id)).flat().map(x => x[0])]);
    return [t.filter(x => /해가 |햇빛|노을|일몰|일출|해 지|해 뜨/.test(x)).length, t.length];
  });
  expect(all).toBeGreaterThanOrEqual(860); expect(sun / all).toBeLessThan(.03);
});

test('곡선은 낮에는 일출에서 일몰까지, 밤에는 일몰에서 다음 일출까지다', async ({ page }) => {
  await page.goto('/');
  const got = await page.evaluate(() => {
    const seoul = CITIES.find(x => x.id === 'seoul');
    return ['2026-12-27T03:30:00Z', '2026-12-27T07:00:00Z', '2026-12-27T12:00:00Z', '2026-12-27T20:00:00Z', '2026-12-26T22:30:00Z'].map(t => { const r = sunPath(seoul, new Date(t)); return [r.night, cityClock(seoul, r.from), cityClock(seoul, r.to), Math.round(r.p * 100), r.to > r.from && r.to - r.from < 864e5]; });
  });
  const [noon, late, evening, small, before] = got;
  expect(noon[0]).toBe(false); expect(noon[1]).toMatch(/^07:4/); expect(noon[2]).toMatch(/^17:2/); expect(noon[3]).toBeGreaterThan(44); expect(noon[3]).toBeLessThan(56);
  expect(late[3]).toBeGreaterThan(noon[3]);
  expect(evening[0]).toBe(true); expect(evening[1]).toMatch(/^17:2/); expect(evening[2]).toMatch(/^07:4/);
  expect(small[0]).toBe(true); expect(small[3]).toBeGreaterThan(evening[3]);
  expect(before.slice(0, 1).concat(before[3])).toEqual([false, 0]);   // 동트기 전에는 해가 왼쪽 끝에서 기다린다
  expect(got.every(r => r[4])).toBe(true);
});

test('도시마다 네 시간대 문구가 있고 네 언어로 다 있다', async ({ page }) => {
  await page.goto('/');
  const bad = await page.evaluate(() => {
    const out = []; const L = ['ko', 'en', 'ja', 'zh'];
    if (CITIES.length !== 48) out.push('도시 ' + CITIES.length);
    CITIES.forEach(c => { if (Object.keys(storyBook(c.id)).filter(k => k === 'any').length !== 1 || storyBook(c.id).any.length < 4) out.push(c.id + ' 언제 봐도 되는 이야기'); });
    CITIES.forEach(c => L.forEach((l, i) => {
      if (!c.name[i]) out.push(c.id + ' 이름 ' + l);
      ['dawn', 'day', 'dusk', 'night'].forEach(p => { if (!(c.say[p] || [])[i]) out.push([c.id, p, l].join(' ')); });
      ['dawn', 'day', 'dusk', 'night', 'spring', 'summer', 'autumn', 'winter'].forEach(p => { if (!(storyBook(c.id)[p] || []).length) out.push(c.id + ' 이야기 ' + p); });
      Object.entries(storyBook(c.id)).forEach(([k, a]) => a.forEach(x => { if (x.length !== 4 || !x[i]) out.push([c.id, k, l].join(' ')); }));
    }));
    const four = (name, arr, n) => { if (arr.length !== n) out.push(name + ' ' + arr.length); arr.forEach((x, i) => L.forEach((l, j) => { if (!x[j]) out.push([name, i, l].join(' ')); })); };
    four('할 일', DAILY_TASKS, 120); four('풍경', STICKERS, 100); four('즉흥', WINGING_PROMPTS, 99); four('화면 글', Object.values(WORDS), Object.keys(WORDS).length);
    return out;
  });
  expect(bad).toEqual([]);
});

test('여행 기간은 네 언어 모두 그 언어의 날짜로 적는다. 올해면 연도를 뺀다', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-27T12:00:00+09:00'));
  await page.goto('/');
  const r = await page.evaluate(() => ['ko', 'en', 'ja', 'zh'].map(l => { setLang(l); return [dateRangeText('2027-04-03', '2027-04-05'), dateRangeText('2026-12-28', '2027-01-02'), dateRangeText('2026-12-28', '2026-12-28')]; }));
  const flat = r.map(x => x.map(y => y.replace(/[\s\u2009]+/g, '').replace(/[~〜～–-]/g, '~')));
  expect(flat[0]).toEqual(['2027년4월3일~5일', '2026년12월28일~2027년1월2일', '12월28일']);
  expect(flat[2]).toEqual(['2027年4月3日~5日', '2026年12月28日~2027年1月2日', '12月28日']);
  expect(flat[3]).toEqual(['2027年4月3日~5日', '2026年12月28日~2027年1月2日', '12月28日']);
  expect(flat[1][0]).toBe('April3~5,2027'); expect(flat[1][2]).toBe('December28');
});

test('도시마다 네 시간대 그림이 있고, 언제 봐도 되는 이야기가 시간대와 상관없이 섞여 나온다', async ({ page }) => {
  await page.goto('/');
  const ids = await page.evaluate(() => CITIES.map(c => c.id));
  expect(new Set(ids).size).toBe(ids.length);
  const fs = require('fs'), path = require('path'), at = p => path.join(__dirname, '..', 'sky', 'city', p);
  expect(ids.flatMap(id => ['dawn', 'day', 'dusk', 'night'].map(p => id + '-' + p + '.webp')).filter(f => !fs.existsSync(at(f)))).toEqual([]);
  const r = await page.evaluate(() => CITIES.filter(c => ['a', 'd'].some(th => { applyTheme(th); const now = new Date('2027-05-20T00:00:00Z'), any = storyBook(c.id).any.map(x => x[0]); return ![0, 1, 2, 3].some(n => any.includes(cityStory(c, now, n)[0])); })).map(c => c.id));
  expect(r).toEqual([]);
});
