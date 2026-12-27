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
