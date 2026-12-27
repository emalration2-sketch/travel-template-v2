const { test, expect } = require('./support/fixtures');

// 진짜 PDF 도구(html2canvas, jsPDF)로 끝까지 만들어 본다. 흉내만 낸 도구로는 그리기 실패를 못 잡는다.
async function openForPdf(page) {
  const alerts = []; page.on('dialog', d => { alerts.push(d.message()); d.accept(); });
  await page.goto('/');
  const trip = { title: '교토', travelers: ['나'], links: [], attachments: [],
    days: [{ id: 'd1', date: '2027-04-03', label: '', items: [{ id: 'i1', time: '12:40', place: '간사이 공항', memo: '', expenses: [] }, { id: 'i2', time: '19:30', place: '저녁', memo: '', expenses: [] }] }],
    notes: [{ id: 'n1', title: '챙길 것', mode: 'checklist', content: '', items: [{ id: 'a', text: '여권', done: true }, { id: 'b', text: '우비', done: false }] }] };
  await page.evaluate(trip => {
    window.__test.seed('users/u1', { avatarId: 'default', tripOrder: ['t1'] });
    window.__test.seed('users/u1/trips/t1', { data: JSON.stringify(trip), title: trip.title, dayCount: 1 });
    window.__test.seed('users/u1/daily/bag', { got: [7], start: '2026-12-01' });
  }, trip);
  await page.evaluate(() => window.__test.signIn({ uid: 'u1', displayName: '김', email: 'a@b.com' }));
  await expect(page.locator('#paneHome')).toBeVisible();
  const online = await page.evaluate(() => loadPdfLibs().then(() => true, () => false));
  test.skip(!online, 'PDF 도구를 내려받지 못함(인터넷 없음)');
  await page.evaluate(async () => { await openTrip('t1'); setMode('view'); });
  return alerts;
}

test('체크한 항목이 있는 여행도 PDF 로 저장된다', async ({ page }) => {
  test.setTimeout(60000);
  const alerts = await openForPdf(page);
  const got = page.waitForEvent('download', { timeout: 40000 }).then(d => d.suggestedFilename(), () => '');
  await page.evaluate(() => exportPDF());
  await expect.poll(async () => alerts.length ? 'alert: ' + alerts[0] : await Promise.race([got, new Promise(r => setTimeout(r, 300, 'wait'))]), { timeout: 45000 }).toBe('교토.pdf');
});

test('PDF 에 찍을 사본: 제목은 글로, 체크 표시는 남기고, 붙이기 버튼은 뺀다', async ({ page }) => {
  await openForPdf(page);
  await expect(page.locator('.stk-add')).toBeVisible();
  const r = await page.evaluate(() => {
    document.getElementById('printArea').classList.add('pdf-export');
    const hidden = getComputedStyle(document.querySelector('.stk-add')).display;
    document.getElementById('printArea').classList.remove('pdf-export');
    const copy = document.implementation.createHTMLDocument(''); copy.body.innerHTML = document.getElementById('printArea').outerHTML;
    copy.querySelectorAll('.chk-box').forEach((x, i) => { x.checked = document.querySelectorAll('.chk-box')[i].checked; });
    const title = document.getElementById('inputTitle'); copy.getElementById('inputTitle').value = title.value;
    pdfCopy(copy);
    return { hidden, title: copy.getElementById('inputTitle').textContent, tag: copy.getElementById('inputTitle').tagName, marks: [...copy.querySelectorAll('.chk-box')].map(x => x.tagName + x.textContent).sort() };
  });
  expect(r).toEqual({ hidden: 'none', title: '교토', tag: 'DIV', marks: ['SPAN', 'SPAN✓'] });
});

test('PDF 에서 하늘은 끊기지 않고 이어진다', async ({ page }) => {
  test.setTimeout(60000);
  await openForPdf(page);
  await page.evaluate(() => { window.__img = []; const J = window.jspdf.jsPDF.API, was = J.addImage; J.addImage = function (d, f, x, y, w, h) { window.__img.push([y, h, this.internal.getCurrentPageInfo().pageNumber]); return was.apply(this, arguments); }; });
  const done = page.waitForEvent('download', { timeout: 40000 });
  await page.evaluate(() => exportPDF()); await done;
  const im = await page.evaluate(() => window.__img);
  // 머리말, 1일째 제목, 일정 둘: 같은 쪽이면 틈 없이 붙는다
  const gaps = [1, 2, 3].filter(i => im[i][2] === im[i - 1][2]).map(i => im[i][0] - im[i - 1][0] - im[i - 1][1]);
  expect(gaps.length).toBeGreaterThan(1);
  gaps.forEach(g => { expect(g).toBeLessThan(.01); expect(g).toBeGreaterThan(-.5); });
});

test('PDF: 메모와 지출은 덩어리째 넘어가고, 링크에는 제목과 여백이 있으며, 시각의 1이 I 로 보이지 않는다', async ({ page }) => {
  await openForPdf(page);
  const r = await page.evaluate(async () => {
    state.days[0].items[0].expenses = [{ id: 'e1', name: '표', amount: 100, currency: '엔', note: '' }];
    state.links = [{ id: 'l1', label: '숙소', url: 'https://ex.com' }]; rebuildAll();
    await loadPdfLibs(); const seen = [];
    window.html2canvas = async (el, o) => {
      const s = getComputedStyle(el), time = document.querySelector('.tl-time-view');
      seen.push({ what: el.id || el.className.split(' ')[0], pad: parseFloat(s.paddingLeft), num: getComputedStyle(time).fontFamily, skip: [o.ignoreElements(document.getElementById('homeNav')), o.ignoreElements(el), o.ignoreElements(el.parentElement), o.ignoreElements(el.firstElementChild || el)] });
      return Object.assign(document.createElement('canvas'), { width: 0, height: 0 });
    };
    window.navigator.share = undefined; exportPDF(); await new Promise(ok => setTimeout(ok, 700));
    return seen;
  });
  const what = r.map(x => x.what);
  expect(what).toContain('note-card');
  expect(what).toContain('exp-day');
  expect(what).toContain('link-card');
  expect(what[what.indexOf('link-card') - 1]).toBe('mat-group-title');
  r.filter(x => ['section-title', 'note-card', 'exp-summary', 'exp-day', 'mat-group-title', 'link-card'].includes(x.what)).forEach(x => expect(x.pad, x.what).toBeGreaterThan(20));
  r.forEach(x => { expect(x.num).not.toContain('Cormorant'); expect(x.skip, x.what).toEqual([true, false, false, false]); });   // 상관없는 부분은 읽지 않아 빨라진다
});

test('PDF: 날짜 제목만 쪽 끝에 남지 않고 첫 일정과 함께 넘어간다. 폰에서 만들어도 글이 지나치게 크지 않다', async ({ page }) => {
  await openForPdf(page);
  const r = await page.evaluate(async () => {
    await loadPdfLibs(); const at = {}, widths = new Set(); let now = '';
    // 머리말 150mm, 날짜 제목 60mm, 일정 80mm 로 흉내 낸다. 한 쪽에는 277mm 가 들어간다
    window.html2canvas = async (el, o) => { widths.add(o.windowWidth); const mm = el.matches('.header-card') ? 150 : el.matches('.day-head') ? 60 : 80, c = document.createElement('canvas'); c.width = 1900; c.height = mm * 10; const x = c.getContext('2d'); x.fillStyle = el.matches('.day-head') ? '#ff0000' : el.matches('.tl-item') ? '#00ff00' : '#0000ff'; x.fillRect(0, 0, 1900, 2000); return c; };
    const J = window.jspdf.jsPDF.API, was = J.addImage, seen = [];
    J.addImage = function (d) { seen.push([this.internal.getCurrentPageInfo().pageNumber, d]); return was.apply(this, arguments); };
    window.navigator.share = undefined; exportPDF(); await new Promise(ok => setTimeout(ok, 1500));
    const colour = async d => { const i = new Image(); i.src = d; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 1, 1); const p = x.getImageData(0, 0, 1, 1).data; return p[0] > 200 ? 'head' : p[1] > 200 ? 'item' : 'else'; };
    const out = []; for (const [n, d] of seen) out.push([n, await colour(d)]);
    return { out, widths: [...widths] };
  });
  expect(r.widths).toEqual([640]);
  expect(r.out.slice(0, 3)).toEqual([[1, 'else'], [2, 'head'], [2, 'item']]);
});

test('PDF 머리 그림에 가로줄이 생기지 않는다', async ({ page }) => {
  await openForPdf(page);
  await page.evaluate(() => { window.__first = null; const J = window.jspdf.jsPDF.API, was = J.addImage; J.addImage = function (d) { window.__first = window.__first || d; return was.apply(this, arguments); }; window.navigator.share = undefined; });
  const done = page.waitForEvent('download', { timeout: 25000 });
  await page.evaluate(() => exportPDF()); await done;
  // 위아래 이웃 줄과 함께 다른 한 줄이 있으면 이음매다. 왼쪽 가장자리 하늘에서 잰다
  const worst = await page.evaluate(async () => {
    const i = new Image(); i.src = window.__first; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
    const row = y => { const d = x.getImageData(4, y, 60, 1).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += d[k] + d[k + 1] + d[k + 2]; return s / 180; };
    const r = Array.from({ length: i.height - 8 }, (_, y) => row(y)); let w = 0; for (let y = 2; y < r.length - 2; y++) w = Math.max(w, Math.min(r[y - 2], r[y + 2]) - r[y]); return w;
  });
  expect(worst).toBeLessThan(5);
});
