# 심사 메모 초안

- 심사자는 영어로 읽는 경우가 많아 **영어판을 콘솔에 넣고**, 한국어판은 확인용으로 둔다.
- 심사용 계정 칸은 **비워 두었다**. 사용자가 계정을 만든 뒤 직접 넣는다.

## 심사용 계정 준비 (사용자)

- 심사 전용 Google 계정 2개: A(여행 소유자), B(초대받는 멤버). 점검 문서의 「실제 계정 삭제 검증용 테스트 계정 2개」를 그대로 써도 된다.
- **2단계 인증을 끄고**, 새 기기 로그인 때 휴대폰 확인을 요구하지 않게 해 둔다. 확인 코드가 필요한 계정은 심사자가 로그인하지 못해 거절된다.
- 계정 A로 한 번 로그인해서 예시 여행 하나를 만들어 둔다(일정 몇 개, 지출, 체크리스트, 사진 1~2장). 실제 개인 여행은 넣지 않는다.
- 계정 B를 그 여행에 미리 참여시켜 두면 심사자가 기기 두 대 없이도 협업 화면을 볼 수 있다.
- iOS: Sign in with Apple을 넣은 뒤에는 심사자가 자기 Apple ID로도 들어올 수 있지만, 협업까지 보려면 위 Google 계정을 함께 준다.

---

## 1. 구글 플레이 — 앱 액세스 안내 (English)

```text
Name: Sign-in for review
Username: 
Password: 

How to access:
1. Open the app and tap "Continue with Google".
2. Sign in with the Google account above (2-step verification is off for this account).
3. The account already has a sample trip, "Kyoto & Osaka in Bloom". Tap it to open.
All features require sign-in; there is no paid content. An ad appears only if you tap an empty day in the month calendar under “Collection” and choose “Watch and fill”.

Second account (optional, to test collaboration):
Username: 
Password: 
This account is already a member of the sample trip.
```

> 「Name」은 콘솔의 안내 이름 칸. 두 번째 계정은 「다른 안내 추가」로 따로 넣어도 된다.

## 2. 애플 — App Review Information (English)

로그인 정보 칸: 사용자 이름 `(비워 둠)` · 암호 `(비워 둠)` · 「로그인 필요」 체크.

메모(Notes) 칸:

```text
Travel Template is a trip planner for small groups. One trip holds a day-by-day itinerary, expenses per stop with totals for each currency, notes and checklists, and links and photos. People the owner invites with a link edit the same trip together in real time.

SIGN-IN
Tap "Continue with Google" (or "Sign in with Apple") and use the demo account in the sign-in fields. 2-step verification is off for it. The account already has a sample trip, "Kyoto & Osaka in Bloom".

WHAT TO TRY
1. Itinerary: tap Edit, add a stop with a time and place, then tap "Add spending" under it.
2. Expenses tab: every expense with its date and place, and a total for each currency.
3. Notes tab: turn a note into a checklist (packing list).
4. Files tab (in Edit mode): add a link or a photo. Tap the lock button on your photo to make it only-me; other members then cannot see it.
5. Members (people icon at the top): copy the invite link, remove a member, or lock the trip so others can only view it. The second demo account is already a member, so changes made on one account appear on the other right away.
6. Switch to View and tap "Save as PDF" to create a PDF of the whole trip on the device and share it.
7. Account deletion: Account and options > Delete account. Please test it with the second demo account.

USER-GENERATED CONTENT
Trips are private. Only people who receive the owner's invite link can join; there is no public feed, profile, search or chat. The owner can remove any member at any time and lock the trip.

NO PURCHASES, OPTIONAL ADS ONLY
The app is free. It has no in-app purchases and no tracking. An ad plays only when the user chooses to watch one to fill an empty day in “Collection” (up to three a day); every other feature works without it.
```

> 4.2(최소 기능) 대응: 제출 전에 실제 iOS 빌드에 들어간 네이티브 기능(네이티브 로그인, PDF 공유 시트·파일 저장, 사진 선택기, 오프라인 지속성 등)을 확인하고, 들어갔으면 아래 문단을 「WHAT TO TRY」 앞에 더한다. 들어가지 않은 기능은 적지 않는다.
>
> ```text
> BUILT FOR THE DEVICE
> Sign-in uses the native Google and Apple sign-in sheets. PDFs are generated on the device and handed to the iOS share sheet or saved to Files. Photos are picked with the system photo picker, resized and stripped of location data before upload.
> ```

---

## 3. 한국어판 (확인용)

### 구글 앱 액세스

```text
이름: 심사용 로그인
사용자 이름: 
비밀번호: 

접근 방법:
1. 앱을 열고 「Google로 계속하기」를 누릅니다.
2. 위 Google 계정으로 로그인합니다(2단계 인증 꺼 둠).
3. 예시 여행 「교토·오사카 벚꽃 여행」이 들어 있습니다. 눌러서 엽니다.
모든 기능은 로그인 후 쓸 수 있고, 유료 콘텐츠는 없습니다. 광고는 「수집품」의 달력에서 빈 날을 누르고 「광고 보고 채우기」를 고른 경우에만 나옵니다.

두 번째 계정(선택, 협업 확인용):
사용자 이름: 
비밀번호: 
이미 예시 여행의 멤버로 참여해 있습니다.
```

### 애플 심사 메모

Travel Template은 소규모 일행을 위한 여행 플래너입니다. 여행 하나에 날짜별 일정, 일정마다 붙는 지출과 통화별 합계, 메모·체크리스트, 링크·사진이 들어 있고, 소유자가 초대 링크로 부른 사람이 같은 여행을 실시간으로 함께 고칩니다.

- 로그인: 「Google로 계속하기」(또는 「Apple로 로그인」) → 로그인 칸의 심사용 계정. 예시 여행이 들어 있음.
- 해 볼 것: ① 수정 모드에서 일정 추가, 일정 아래 「지출 적기」로 지출 추가 ② 지출 탭에서 통화별 합계와 정산(낸 사람 고르기) ③ 메모를 체크리스트로 ④ 수정 모드의 자료모음에서 링크·사진 추가, 내 사진을 자물쇠 버튼으로 나만보기 ⑤ 위쪽 멤버 아이콘에서 초대 링크 복사·멤버 내보내기·여행 잠금(두 번째 계정이 이미 멤버라 한쪽에서 고치면 다른 쪽에 바로 보임) ⑥ 보기 모드에서 「PDF로 저장」 ⑦ 내 정보 및 옵션 > 계정 삭제(두 번째 계정으로 시험 부탁).
- 사용자 생성 콘텐츠: 여행은 비공개. 초대 링크를 받은 사람만 참여, 공개 피드·프로필·검색·채팅 없음. 「질문」 칸은 우리가 정한 질문에 그 여행의 멤버끼리만 짧게 답하는 곳이며, 방장이 내보내면 그 사람의 답도 지워짐. 소유자가 언제든 멤버를 내보내고 여행을 잠글 수 있음.
- 무료, 앱 내 구매·추적 없음. 광고는 「수집품」에서 빈 날을 채울 때 스스로 고른 경우에만 한 편 나옴(하루 3번까지, 안 봐도 모든 기능을 쓸 수 있음).
