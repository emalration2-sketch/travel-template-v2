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

test('화면을 이루는 파일은 모두 오프라인 목록에 있다', async () => {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const used = [...read('index.html').matchAll(/(?:src|href)="(sky\/[\w-]+\.(?:js|css))(?:\?v=[\d.]+)?"/g)].map(m => m[1]), shell = read('sw.js').match(/const SHELL = \[([\s\S]*?)\];/)[1];
  expect(used.length).toBeGreaterThan(10);
  expect(used.filter(f => !shell.includes(`'${f}'`))).toEqual([]);
  for (const f of [...shell.matchAll(/'([^']+\.\w+)'/g)].map(m => m[1])) expect(fs.existsSync(path.join(__dirname, '..', f)), f).toBe(true);
});
