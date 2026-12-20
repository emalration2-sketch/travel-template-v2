// 스토어 스크린샷 촬영 전용 설정. 일반 테스트(tests/)와 따로 돈다.
// 실행(저장소 루트에서): npx playwright test --config docs/store-listing/tools/store-shots.config.js
const path = require('path');
const { defineConfig } = require('@playwright/test');

const ROOT = path.resolve(__dirname, '../../..');
const PORT = 5297; // tests/의 5199와 겹치지 않게(다른 체크아웃 서버를 재사용하지 않도록)

const phone = { isMobile: true, hasTouch: true };

module.exports = defineConfig({
  testDir: __dirname,
  testMatch: /store-shots\.spec\.js$/,
  timeout: 60000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: `npx serve -l ${PORT} .`,
    cwd: ROOT,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 30000,
  },
  projects: [
    // 구글 플레이 휴대폰: 1080×1920(9:16, 추천 노출 조건). 360px 폭에선 탭 줄 오른쪽이 잘려서 432px로 찍음
    { name: 'google-phone-ko', use: { ...phone, viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, lang: 'ko', shotDir: 'google-phone/ko' } },
    { name: 'google-phone-en', use: { ...phone, viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, lang: 'en', shotDir: 'google-phone/en' } },
    // 애플 iPhone 6.9인치: 1320×2868
    { name: 'iphone-69-ko', use: { ...phone, viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, lang: 'ko', shotDir: 'iphone-6.9/ko' } },
    { name: 'iphone-69-en', use: { ...phone, viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, lang: 'en', shotDir: 'iphone-6.9/en' } },
  ],
});
