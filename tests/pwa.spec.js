const { test, expect } = require('./support/fixtures');

test('웹 앱 매니페스트: 링크·필수 항목·아이콘 파일', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', 'manifest.webmanifest');
  const res = await request.get('/manifest.webmanifest');
  expect(res.ok()).toBeTruthy();
  const m = await res.json();
  expect(m.display).toBe('standalone');
  expect(m.start_url).toBeTruthy();
  const sizes = m.icons.map(i => i.sizes + ':' + i.purpose);
  expect(sizes).toEqual(expect.arrayContaining(['192x192:any', '512x512:any', '512x512:maskable']));
  for(const i of m.icons) expect((await request.get('/' + i.src)).ok()).toBeTruthy();
});

test('서비스 워커: 파일이 있고, 로컬 http 에서는 등록하지 않는다', async ({ page, request }) => {
  expect((await request.get('/sw.js')).ok()).toBeTruthy();
  await page.goto('/');
  await page.waitForLoadState('load');
  const regs = await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);
  expect(regs).toBe(0);
});

test('첨부 어댑터: data / storagePath 두 형식을 읽는다', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(async () => ({
    data: await attReadData({ data: 'data:image/jpeg;base64,AAA' }),
    none: await attReadData(null),
    storageNoSdk: await attReadData({ storagePath: 'trips/t/att/a.jpg' }),
    backend: ATT_BACKEND,
  }));
  expect(r).toEqual({ data: 'data:image/jpeg;base64,AAA', none: null, storageNoSdk: null, backend: 'firestore' });
});
