const { test, expect } = require('./support/fixtures');

test('deleteTrip 이 att 하위 문서도 삭제', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    window.__test.seed('users/u1', { avatarId:'default', tripOrder:['t1','t2'] });
    window.__test.seed('users/u1/trips/t1', { data: JSON.stringify({ title:'A', days:[], notes:[], links:[], attachments:[{id:'a1',name:'x'}] }), title:'A', dayCount:0 });
    window.__test.seed('users/u1/trips/t2', { data: JSON.stringify({ title:'B', days:[], notes:[], links:[] }), title:'B', dayCount:0 });
    window.__test.seed('users/u1/trips/t1/att/a1', { name:'x', data:'data:image/jpeg;base64,AA' });
  });
  await page.evaluate(() => window.__test.signIn({ uid:'u1', displayName:'홍길동', email:'a@b.com' }));
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.evaluate(async () => { await loadProfile(); await refreshTripList(); renderMypage(); await deleteTrip('t1'); });
  const dump = await page.evaluate(() => window.__test.dump());
  // 로그인 시 마이그레이션이 레거시 경로(users/u1/trips/...)는 이미 전부 지웠으므로,
  // deleteTrip 이 실제로 정리했는지는 새 최상위 경로(trips/...)로 확인해야 한다.
  expect(dump['trips/t1']).toBeUndefined();
  expect(dump['trips/t1/att/a1']).toBeUndefined();
  expect(dump['trips/t2']).toBeDefined();
});

test('exportPDF 캡처 전 4개 뷰 임시 노출, 완료 후 원래 탭 복원', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    window.__test.seed('users/u1', { avatarId:'default', tripOrder:['t1'] });
    window.__test.seed('users/u1/trips/t1', { data: JSON.stringify({ title:'X', travelers:['나'], days:[{id:'d1',date:'',label:'',items:[]}], notes:[], links:[], attachments:[] }), title:'X', dayCount:1 });
  });
  await page.evaluate(() => window.__test.signIn({ uid:'u1', displayName:'홍길동', email:'a@b.com' }));
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.evaluate(() => openTrip('t1'));
  await page.locator('#editTabs .tab[data-tab="expense"]').click();
  await expect(page.locator('#editView-expense')).toBeVisible();
  // html2canvas / jsPDF 를 스텁
  await page.evaluate(() => {
    window.__seenVisible = null;
    window.loadPdfLibs = async () => {
      window.html2canvas = async () => {
        window.__seenVisible = ['schedule','notes','expense','materials']
          .filter(v => !document.getElementById('editView-'+v).hidden);
        return { width: 10, height: 10, toDataURL: () => 'data:image/jpeg;base64,AA' };
      };
      window.jspdf = { jsPDF: function(){ return {
        internal:{ pageSize:{ getWidth:()=>210, getHeight:()=>297 } },
        addImage(){}, addPage(){}, save(){},
      }; } };
    };
  });
  await page.evaluate(() => exportPDF());
  await expect.poll(() => page.evaluate(() => (window.__seenVisible||[]).length)).toBe(4);
  expect(await page.evaluate(() => currentEditorTab)).toBe('expense');
  await expect(page.locator('#editView-expense')).toBeVisible();
});

test('exportPDF 첨부 이미지 루프 — 각 첨부가 doc.addImage 로 삽입된다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    window.__test.seed('users/u1', { avatarId:'default', tripOrder:['t1'] });
    window.__test.seed('users/u1/trips/t1', { data: JSON.stringify({ title:'X', travelers:['나'],
      days:[{id:'d1',date:'',label:'',items:[]}], notes:[], links:[],
      attachments:[{id:'a1',name:'탑승권'},{id:'a2',name:'입장권 QR'}] }), title:'X', dayCount:1 });
  });
  await page.evaluate(() => window.__test.signIn({ uid:'u1', displayName:'홍길동', email:'a@b.com' }));
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.evaluate(() => openTrip('t1'));
  // materials 탭 1회 진입 → ensureAttachmentsLoaded 가 loadedAttTripId 를 t1 로 고정(캐시 프라임 후 재fetch 방지)
  await page.locator('#editTabs .tab[data-tab="materials"]').click();
  await expect.poll(() => page.evaluate(() => loadedAttTripId)).toBe('t1');
  // 실제 디코드 가능한 JPEG data URI 로 캐시 프라임
  const attUrls = await page.evaluate(() => {
    const mk = (fill) => { const c = document.createElement('canvas'); c.width = 24; c.height = 24;
      const x = c.getContext('2d'); x.fillStyle = fill; x.fillRect(0,0,24,24); return c.toDataURL('image/jpeg'); };
    window.__attUrls = [mk('#f00'), mk('#0f0')];
    attachmentsCache['a1'] = window.__attUrls[0];
    attachmentsCache['a2'] = window.__attUrls[1];
    return window.__attUrls;
  });
  await page.evaluate(() => {
    window.__pdfImages = [];
    window.__pdfSaved = false;
    window.loadPdfLibs = async () => {
      // 실제 html2canvas 처럼 진짜 <canvas> 를 리턴해야 exportPDF 의 페이지-분할 drawImage 가 동작한다
      window.html2canvas = async () => {
        const c = document.createElement('canvas');
        c.width = 10; c.height = 10;
        return c;
      };
      window.jspdf = { jsPDF: function(){ return {
        internal:{ pageSize:{ getWidth:()=>210, getHeight:()=>297 } },
        addImage(...args){ window.__pdfImages.push(args); },
        addPage(){},
        setFontSize(){},
        text(){},
        splitTextToSize(s){ return [s]; },
        save(){ window.__pdfSaved = true; },
      }; } };
    };
  });
  await page.evaluate(() => exportPDF());
  await expect.poll(() => page.evaluate(() => window.__pdfSaved === true)).toBe(true);
  const imgs = await page.evaluate(() => window.__pdfImages.map(a => a[0]));
  // 첨부 2장이 각각 addImage 로 삽입됨(섹션 캡처는 'data:image/jpeg;base64,AA' 로 구분됨)
  expect(imgs.filter(u => attUrls.includes(u)).length).toBeGreaterThanOrEqual(2);
  expect(imgs.filter(u => typeof u === 'string' && u.startsWith('data:image/jpeg')).length).toBeGreaterThanOrEqual(2);
});

test('공유 HTML — 링크 포함, 이미지 제외', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    window.__test.seed('users/u1', { avatarId:'default', tripOrder:['t1'] });
    window.__test.seed('users/u1/trips/t1', { data: JSON.stringify({ title:'교토', travelers:['나'],
      days:[{id:'d1',date:'2026-05-01',label:'',items:[]}], notes:[],
      links:[{id:'l1',label:'노선도',url:'https://ex.com'}], attachments:[{id:'a1',name:'탑승권'}] }),
      title:'교토', dayCount:1 });
  });
  await page.evaluate(() => window.__test.signIn({ uid:'u1', displayName:'홍길동', email:'a@b.com' }));
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.evaluate(() => openTrip('t1'));
  const html = await page.evaluate(() => buildStaticGuideHTML(state));
  expect(html).toContain('노선도');
  expect(html).not.toContain('탑승권');
  expect(html).not.toContain('data:image');
});

test('전체 흐름: 여행 열기 → 탭 전환 → 링크·이미지 추가 → 삭제', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    window.__test.seed('users/u1', { avatarId:'default', tripOrder:['t1'] });
    window.__test.seed('users/u1/trips/t1', { data: JSON.stringify({ title:'방콕', travelers:['나'],
      days:[{id:'d1',date:'',label:'',items:[]}], notes:[], links:[], attachments:[] }), title:'방콕', dayCount:1 });
  });
  await page.evaluate(() => window.__test.signIn({ uid:'u1', displayName:'홍길동', email:'a@b.com' }));
  await expect(page.locator('section[data-screen="mypage"]')).toBeVisible();
  await page.evaluate(() => openTrip('t1'));
  await expect(page.locator('#editView-schedule')).toBeVisible();

  await page.locator('#editTabs .tab[data-tab="materials"]').click();
  await page.locator('#editView-materials [data-action="add-link"]').click();
  await expect(page.locator('#editView-materials #linksContainer .link-card')).toHaveCount(1);

  await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width=30; c.height=30; c.getContext('2d').fillRect(0,0,30,30);
    const blob = await new Promise(r => c.toBlob(r,'image/png'));
    await addAttachment(new File([blob], 'QR.png', {type:'image/png'}));
  });
  await expect(page.locator('#attList .att-thumb')).toHaveCount(1);
  await expect(page.locator('#attCount')).toHaveText('1 / 20');

  await page.locator('#editTabs .tab[data-tab="schedule"]').click();
  await expect(page.locator('#editView-schedule')).toBeVisible();
  await expect(page.locator('#dayRail')).toBeHidden(); // 하루짜리 여행에는 날짜 칩이 필요 없다
});
