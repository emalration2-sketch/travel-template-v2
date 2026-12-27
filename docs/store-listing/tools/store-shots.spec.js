// 스토어 등록용 스크린샷. 실제 Firebase 대신 tests/support/firebase-stub.js(메모리 저장소)를 쓰고,
// 모든 여행·이름·사진은 예시 데이터다(실제 계정·여행 기록 없음).
const fs = require('fs');
const path = require('path');
const base = require('@playwright/test');

const ROOT = path.resolve(__dirname, '../../..');
const STUB = fs.readFileSync(path.join(ROOT, 'tests/support/firebase-stub.js'), 'utf8');
const OUT = path.resolve(__dirname, '../images/screenshots');

const test = base.test.extend({
  lang: ['ko', { option: true }],
  shotDir: ['google-phone/ko', { option: true }],
});
const { expect } = base;

/* ---------- 예시 데이터 ---------- */
const DATA = {
  ko: {
    user: { uid: 'u1', displayName: '김하늘', email: 'traveler@example.com' },
    names: { u1: '김하늘', u2: '이서준', u3: '박지우' },
    title: '교토·오사카 벚꽃 여행',
    travelers: ['하늘', '서준', '지우'],
    yen: '엔', home: '원',
    days: [
      ['2027-04-03', '도착 · 후시미', [
        ['10:30', '간사이 공항 도착', '하루카 특급으로 교토역까지', [['하루카 티켓', '10800', 'Y', '3명']]],
        ['14:00', '후시미 이나리 신사', '오후 늦게 가면 덜 붐벼요', []],
        ['19:00', '폰토초 저녁', 'https://example.com/pontocho', [['저녁 식사', '12000', 'Y', '']]],
      ]],
      ['2027-04-04', '아라시야마', [
        ['09:00', '대나무숲', '아침 일찍 가면 한적해요', []],
        ['13:00', '덴류지', '정원 산책', [['입장료', '1500', 'Y', '3명']]],
        ['16:00', '도게쓰교 산책', '', []],
      ]],
      ['2027-04-05', '오사카', [
        ['12:00', '구로몬 시장', '', [['시장 간식', '3200', 'Y', '']]],
        ['18:00', '도톤보리', '야경 보고 숙소로', []],
      ]],
      ['2027-04-06', '귀국', [
        ['11:00', '간사이 공항 출발', '', [['공항 리무진', '2600', 'Y', '']]],
        ['16:30', '인천공항 도착', '', [['공항 주차', '36000', 'H', '4일']]],
      ]],
    ],
    notes: [
      { title: '준비물', mode: 'checklist', items: [['여권', true], ['110V 변환 어댑터', false], ['교통카드(ICOCA)', false], ['상비약', true], ['보조 배터리', false]] },
      { title: '숙소', content: '체크인 15:00 · 교토역 도보 5분\n조식 7시~10시\nhttps://example.com/hotel' },
    ],
    links: [['간사이 교통 패스', 'https://example.com/pass'], ['숙소 지도', 'https://maps.example.com/hotel'], ['벚꽃 개화 예보', 'https://example.com/sakura']],
    atts: [['a1', '벚꽃 명소', 'u1', false, 'sakura'], ['a2', '항공권', 'u1', true, 'ticket'], ['a3', '아라시야마 풍경', 'u2', false, 'bamboo'], ['a4', '숙소 예약 확인', 'u2', true, 'doc']],
    other: [['t2', '제주 가족 여행', '2027-05-01', '2027-05-03', 3, 'u1'], ['t3', '리스본 주말', '2027-06-12', '2027-06-14', 3, 'u2']],
  },
  en: {
    user: { uid: 'u1', displayName: 'Alex Kim', email: 'traveler@example.com' },
    names: { u1: 'Alex Kim', u2: 'Sam Lee', u3: 'Jordan Park' },
    title: 'Kyoto & Osaka in Bloom',
    travelers: ['Alex', 'Sam', 'Jordan'],
    yen: 'JPY', home: 'USD',
    days: [
      ['2027-04-03', 'Arrival · Fushimi', [
        ['10:30', 'Kansai Airport', 'Haruka Express to Kyoto Station', [['Haruka tickets', '10800', 'Y', '3 people']]],
        ['14:00', 'Fushimi Inari Shrine', 'Late afternoon is less crowded', []],
        ['19:00', 'Dinner in Pontocho', 'https://example.com/pontocho', [['Dinner', '12000', 'Y', '']]],
      ]],
      ['2027-04-04', 'Arashiyama', [
        ['09:00', 'Bamboo Grove', 'Go early for a quiet walk', []],
        ['13:00', 'Tenryu-ji Temple', 'Garden stroll', [['Entry', '1500', 'Y', '3 people']]],
        ['16:00', 'Togetsukyo Bridge', '', []],
      ]],
      ['2027-04-05', 'Osaka', [
        ['12:00', 'Kuromon Market', '', [['Market snacks', '3200', 'Y', '']]],
        ['18:00', 'Dotonbori', 'Night lights, then back to the hotel', []],
      ]],
      ['2027-04-06', 'Flight home', [
        ['11:00', 'Depart Kansai Airport', '', [['Airport bus', '2600', 'Y', '']]],
        ['16:30', 'Arrive home', '', [['Airport parking', '45', 'H', '4 days']]],
      ]],
    ],
    notes: [
      { title: 'Packing list', mode: 'checklist', items: [['Passport', true], ['Power adapter', false], ['ICOCA transit card', false], ['First-aid kit', true], ['Power bank', false]] },
      { title: 'Hotel', content: 'Check-in 3 PM · 5 min walk from Kyoto Station\nBreakfast 7–10 AM\nhttps://example.com/hotel' },
    ],
    links: [['Kansai transit pass', 'https://example.com/pass'], ['Hotel map', 'https://maps.example.com/hotel'], ['Cherry blossom forecast', 'https://example.com/sakura']],
    atts: [['a1', 'Cherry blossom spot', 'u1', false, 'sakura'], ['a2', 'Flight ticket', 'u1', true, 'ticket'], ['a3', 'Arashiyama view', 'u2', false, 'bamboo'], ['a4', 'Hotel booking', 'u2', true, 'doc']],
    other: [['t2', 'Family trip to Jeju', '2027-05-01', '2027-05-03', 3, 'u1'], ['t3', 'Lisbon weekend', '2027-06-12', '2027-06-14', 3, 'u2']],
  },
};

/* 예시 사진: 브라우저 캔버스로 직접 그린 단순한 그림(외부 이미지·생성 도구 안 씀) */
function drawSample(kind, label) {
  const c = document.createElement('canvas');
  c.width = 960; c.height = 720;
  const g = c.getContext('2d');
  const grad = (y0, y1, a, b) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
  if (kind === 'sakura') {
    g.fillStyle = grad(0, 720, '#bfe3f5', '#fbe3ec'); g.fillRect(0, 0, 960, 720);
    g.fillStyle = '#6b4f3a'; g.fillRect(120, 300, 26, 420); g.fillRect(760, 260, 30, 460);
    for (let i = 0; i < 260; i++) {
      const cx = (i % 2 ? 140 : 780) + Math.cos(i * 1.7) * (90 + (i * 37) % 160);
      const cy = 260 + Math.sin(i * 2.3) * (60 + (i * 53) % 120);
      g.fillStyle = ['#f7b6c8', '#f9c9d6', '#f29bb5', '#fde2ea'][i % 4];
      g.beginPath(); g.arc(cx, cy, 14 + (i % 5) * 4, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#c8462f'; g.fillRect(400, 430, 160, 22); g.fillRect(420, 452, 18, 268); g.fillRect(522, 452, 18, 268); g.fillRect(385, 410, 190, 20);
    g.fillStyle = '#9cc98a'; g.fillRect(0, 660, 960, 60);
  } else if (kind === 'bamboo') {
    g.fillStyle = grad(0, 720, '#e6f2dc', '#8fbf7a'); g.fillRect(0, 0, 960, 720);
    for (let i = 0; i < 22; i++) {
      const x = 20 + i * 44 + (i % 3) * 6; const w = 18 + (i % 4) * 5;
      g.fillStyle = ['#4f8a3c', '#5f9c48', '#3f7530', '#6aa852'][i % 4]; g.fillRect(x, 0, w, 720);
      g.fillStyle = 'rgba(255,255,255,0.35)'; for (let y = 60 + (i % 5) * 20; y < 720; y += 130) g.fillRect(x - 2, y, w + 4, 5);
    }
    g.fillStyle = '#c9b48a'; g.beginPath(); g.moveTo(380, 720); g.lineTo(460, 380); g.lineTo(500, 380); g.lineTo(600, 720); g.fill();
  } else if (kind === 'ticket') {
    g.fillStyle = '#e9eef3'; g.fillRect(0, 0, 960, 720);
    g.fillStyle = '#ffffff'; g.fillRect(80, 170, 800, 380);
    g.fillStyle = '#1f5fbf'; g.fillRect(80, 170, 800, 80);
    g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.fillText('BOARDING PASS', 120, 225);
    g.fillStyle = '#1b2733'; g.font = 'bold 96px sans-serif'; g.fillText('ICN', 130, 380); g.fillText('KIX', 600, 380);
    g.font = '36px sans-serif'; g.fillText('✈', 450, 360);
    g.fillStyle = '#5c6b7a'; g.font = '30px sans-serif'; g.fillText('SAMPLE  ·  SEAT 23A  ·  GATE 12', 130, 470);
    g.setLineDash([12, 10]); g.strokeStyle = '#b8c4cf'; g.lineWidth = 3; g.beginPath(); g.moveTo(80, 510); g.lineTo(880, 510); g.stroke();
  } else {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 960, 720);
    g.fillStyle = '#ffffff'; g.fillRect(170, 60, 620, 600);
    g.fillStyle = '#2d6a5f'; g.fillRect(170, 60, 620, 70);
    g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.fillText('BOOKING · SAMPLE', 210, 108);
    g.fillStyle = '#c9d3cf'; for (let y = 180; y < 620; y += 52) g.fillRect(210, y, 300 + (y % 3) * 80, 18);
  }
  return c.toDataURL('image/jpeg', 0.82);
}

async function seedAll(page, d, theme) {
  await page.evaluate(({ d, theme, drawSrc }) => {
    const draw = new Function('return ' + drawSrc)();
    const T = window.__test;
    const cur = (k) => (k === 'Y' ? d.yen : d.home);
    let n = 0; const id = (p) => p + (++n);
    const st = {
      travelers: d.travelers,
      days: d.days.map(([date, label, items]) => ({
        id: id('d'), date, label,
        items: items.map(([time, place, memo, ex]) => ({
          id: id('i'), time, place, memo,
          expenses: ex.map(([name, amount, c, note]) => ({ id: id('e'), name, amount, currency: cur(c), note })),
        })),
      })),
      notes: d.notes.map((x) => x.mode === 'checklist'
        ? { id: id('n'), title: x.title, mode: 'checklist', content: '', items: x.items.map(([text, done]) => ({ id: id('c'), text, done })) }
        : { id: id('n'), title: x.title, mode: 'text', content: x.content, items: [] }),
      links: d.links.map(([label, url]) => ({ id: id('l'), label, url })),
      attachments: d.atts.map(([aid, name, up, priv]) => ({ id: aid, name, uploaderUid: up, private: priv })),
    };
    T.seed('users/u1', { avatarId: 'cat', tripOrder: ['t1', 't2', 't3'], theme, lang: d.lang });
    T.seed('trips/t1', Object.assign({
      ownerUid: 'u1', members: ['u1', 'u2', 'u3'], memberNames: d.names,
    }, deriveTripMeta(Object.assign({ title: d.title }, st))));
    T.seed('trips/t1/content/main', tripStateToContentDoc(st));
    for (const [aid, name, up, priv, kind] of d.atts) {
      T.seed(`trips/t1/att/${aid}`, { name, mime: 'image/jpeg', uploaderUid: up, private: priv, createdAt: Date.now(), data: draw(kind, name) });
    }
    // 다른 멤버가 '나만 보기'로 올린 사진은 보안 규칙처럼 읽기를 막는다(🔒 자리표시로 보임)
    for (const [aid, , up, priv] of d.atts) if (up !== 'u1' && priv) T.denyRead(`trips/t1/att/${aid}`);
    for (const [tid, title, s, e, days, owner] of d.other) {
      const members = owner === 'u1' ? ['u1'] : [owner, 'u1'];
      T.seed(`trips/${tid}`, { ownerUid: owner, members, memberNames: { u1: d.names.u1, u2: d.names.u2 }, joinLogged: { u1: true }, memberLogBackfilled: true, title, startDate: s, endDate: e, dayCount: days });
      T.seed(`trips/${tid}/content/main`, tripStateToContentDoc({ travelers: [], days: [{ id: 'x1', date: s, label: '', items: [] }], notes: [], links: [], attachments: [] }));
    }
  }, { d, theme, drawSrc: drawSample.toString() });
}

async function boot(page, lang, theme, mode) {
  await page.route('**/www.gstatic.com/firebasejs/**', (r) => r.abort());
  await page.addInitScript(STUB);
  await page.addInitScript(({ lang, theme, mode }) => {
    localStorage.setItem('ttv2-lang', lang);
    localStorage.setItem('ttv2-theme', theme);
    localStorage.setItem('travel-template-mode', mode);
  }, { lang, theme, mode });
  await page.goto('/');
  await expect(page.locator('section[data-screen="landing"]')).toBeVisible();
  const d = Object.assign({ lang }, DATA[lang]);
  await seedAll(page, d, theme);
  await page.evaluate((u) => window.__test.signIn(u), d.user);
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

async function shot(page, shotDir, name) {
  const file = path.join(OUT, shotDir, name + '.png');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: file, animations: 'disabled', caret: 'hide' });
}

async function openTrip1(page) {
  await page.locator('.mp-card[data-trip-id="t1"] .mp-title').click();
  await expect(page.locator('#editTabs')).toBeVisible();
  await expect(page.locator('#editTabs .tab[data-tab="schedule"]')).toBeVisible();
  await page.waitForTimeout(800); // 서버 확인 전 잠금("업데이트 확인 중") 해제 대기
}

async function tab(page, name) {
  await page.locator(`#editTabs .tab[data-tab="${name}"]`).click();
  await page.waitForTimeout(800); // 합계 카운트업 애니메이션(0.5초)
  await page.evaluate(() => window.scrollTo(0, 0));
}

test('기본 화면 세트', async ({ page, lang, shotDir }) => {
  await boot(page, lang, 'a', 'view');
  await shot(page, shotDir, '06-trips');

  await openTrip1(page);
  await shot(page, shotDir, '01-itinerary');

  await tab(page, 'expense');
  await shot(page, shotDir, '02-expenses');

  await tab(page, 'notes');
  await shot(page, shotDir, '03-notes');

  await tab(page, 'materials');
  await expect(page.locator('.att-thumb[data-att-id="a1"] img')).toBeVisible();
  await shot(page, shotDir, '04-files');

  await tab(page, 'schedule');
  await page.locator('#tripMembersBtn').click();
  await expect(page.locator('#v2Modal .member-row')).toHaveCount(3);
  await shot(page, shotDir, '05-members');
});

test('다른 컬러 테마', async ({ page, lang, shotDir }) => {
  await boot(page, lang, 'd', 'view');
  await openTrip1(page);
  await shot(page, shotDir, '07-theme');
});

test('수정 모드 지출 입력', async ({ page, lang, shotDir }) => {
  await boot(page, lang, 'a', 'edit');
  await openTrip1(page);
  await page.locator('[data-action="open-expense"]').first().click();
  await expect(page.locator('#modalOverlay')).toBeVisible();
  await shot(page, shotDir, '08-add-expense');
});
