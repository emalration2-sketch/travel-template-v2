# 스토어 그림 목록과 규격

모든 스크린샷은 실제 앱 화면을 **예시 데이터**로 찍었다(가짜 이름·여행, 브라우저 캔버스로 그린 단순한 그림). 실제 계정·여행 기록은 들어 있지 않다. 촬영 방법은 아래 「다시 찍기」.

## 상태

| 그림 | 규격 | 상태 | 파일 |
|---|---|---|---|
| 구글 앱 아이콘 | 512×512 PNG, 1MB 이하, 정사각형 꽉 채움(모서리·그림자는 구글이 입힘) | **완료**. `icon.png`를 알파 없이 저장 | `images/icon-google-512.png` |
| 애플 앱 아이콘 | 1024×1024 PNG, 투명 없음, 모서리 둥글리지 않음 | **임시본**. 원본이 512뿐이라 2배 확대해서 흐릿함 → **1024 이상 원본 필요** | `images/icon-apple-1024-temp.png` |
| 안드로이드 적응형 아이콘(TWA 빌드용) | 512×512, 가장자리 여백 있는 마스크용 | 있음(저장소 `icons/maskable-512.png`) | — |
| 구글 대표 그림(Feature graphic) | 1024×500, JPEG 또는 24비트 PNG(투명 없음) | **새로 그려야 함**(아래 제안) | — |
| 구글 휴대폰 스크린샷 | 2~8장, 1080×1920(9:16), 24비트 PNG | **완료** 한국어 8장·영어 8장 | `images/screenshots/google-phone/{ko,en}/` |
| 애플 iPhone 6.9인치 스크린샷 | 1~10장, 1320×2868 | **완료** 한국어 8장·영어 8장 | `images/screenshots/iphone-6.9/{ko,en}/` |
| 애플 iPhone 6.5인치 | 1284×2778 | 필요 없음: 6.9인치를 올리면 작은 iPhone용으로 줄여 쓴다 | — |
| 아이패드 13인치 스크린샷 | 2064×2752 | **iOS 빌드를 iPhone 전용으로 하면 필요 없음**(추천: 앱이 세로 휴대폰 화면 기준). 아이패드를 지원하면 그때 찍음 | — |
| 구글 태블릿(7·10인치) 스크린샷 | 선택 | 없음. 없어도 출시 가능(태블릿 추천 노출만 빠짐) | — |
| 홍보 영상(구글 YouTube 주소, 애플 앱 미리보기) | 선택 | 없음 | — |
| 문구를 얹은 홍보용 스크린샷 | 선택 | 없음. 지금 것은 앱 화면 그대로(그대로 올려도 된다) | — |

## 스크린샷 순서와 문구 제안

스토어에는 번호 순서대로 올린다. 문구는 홍보용 디자인(문구 얹은 이미지)을 만들 때 쓰는 제안이다.

| 파일 | 화면 | 한국어 문구 | English caption |
|---|---|---|---|
| `01-itinerary` | 날짜별 일정(보기 모드) | 날짜별 일정을 한눈에 | Your days, at a glance |
| `02-expenses` | 지출 탭, 통화별 합계 | 여러 통화 지출도 합계까지 | Costs in every currency, totaled |
| `03-notes` | 준비물 체크리스트, 숙소 메모, 멤버 활동 기록 | 준비물은 체크리스트로 | Packing lists that check off |
| `04-files` | 링크 버튼, 사진, 남의 「나만보기」 사진은 자물쇠 | 예약 링크·사진은 한곳에 | Bookings and photos in one place |
| `05-members` | 멤버 창: 초대 링크, 내보내기, 여행 잠금 | 초대 링크로 함께 계획 | Plan together with one link |
| `06-trips` | 내 여행 목록 | 여행마다 따로 정리 | Every trip, organized |
| `07-theme` | 어두운 테마(Aquamarine) | 5가지 테마로 내 스타일대로 | Five themes to make it yours |
| `08-add-expense` | 수정 모드에서 지출 입력 | 일정마다 바로 지출 기록 | Log a cost right on the stop |

## 새로 그려야 하는 것 (목록만, 유료 생성 도구 안 씀)

1. **구글 대표 그림 1024×500** — 한국어판·영어판 2장.
   - 제안 구성: 아이콘 배경색 남색(#061743) 바탕, 왼쪽에 앱 아이콘과 「Travel Template」, 한 줄 문구(「일정·지출·메모를 함께」 / "Plan trips together"), 오른쪽에 휴대폰 화면 1~2장(`01-itinerary`, `02-expenses`).
   - 구글이 가장자리를 가리거나 자를 수 있으니 중요한 글자는 가운데에 둔다. 투명 배경 금지.
2. **애플 앱 아이콘 1024×1024 원본** — 지금 아이콘(비행기·궤적)과 같은 그림을 1024 이상으로. 원본 파일(디자인 도구 파일이나 큰 PNG)이 있으면 그걸 쓰면 된다. iOS는 이 아이콘을 앱 빌드(Xcode 에셋 카탈로그)에 넣고, App Store Connect에 따로 올리지 않는다.
3. (선택) 문구를 얹은 홍보용 스크린샷 — 위 표의 문구로.

## 다시 찍기

앱 화면이 바뀌면 저장소 루트에서:

```bash
npx playwright test --config docs/store-listing/tools/store-shots.config.js
```

- 예시 데이터와 화면 순서: `tools/store-shots.spec.js`. 기기 크기: `tools/store-shots.config.js`.
- 실제 Firebase에 접속하지 않는다(`tests/support/firebase-stub.js` 사용). Google Fonts는 인터넷에서 불러온다.
- 구글용은 432×768 화면을 2.5배로 찍는다(1080×1920). 360px 폭에서는 탭 줄 오른쪽이 잘려서 그렇게 했다(README 「앱에서 발견한 것」).
- 찍은 뒤 크기·알파 확인:

```bash
python -c "from PIL import Image; import glob; [print(f, Image.open(f).size, Image.open(f).mode) for f in sorted(glob.glob('docs/store-listing/images/**/*.png', recursive=True))]"
```

Playwright 스크린샷은 알파 없는 `RGB`로 나온다. 다른 도구로 만든 그림이 `RGBA`면 `Image.open(f).convert('RGB').save(f)`로 바꾼다. 구글 스크린샷·대표 그림, 애플 아이콘은 투명이 있으면 안 된다.
