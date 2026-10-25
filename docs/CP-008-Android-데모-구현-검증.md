# CP-008 — Android 데모 구현·검증 기록

2026-10-25 기준. 기준 문서는 CP-002 HTML → CP-001 PRD/SRS → CP-003 구현 설계 → CP-004 계획 순서다. Android 앱은 Kotlin·Compose 단일 Activity로 작성했고, `:core`의 순수 Kotlin 규칙/이벤트 엔진을 `:app`의 Room·DataStore·오프라인 미디어 어댑터에 수동 주입한다. HTML/WebView와 서버·실제 결제는 포함하지 않는다.

## 구현 범위

| 경로 | 구현 위치 | 확인 방법 |
|---|---|---|
| 흰 로고 → Learn, 최근 테마/Resume, 통계·6개 테마, 동일 하단 3탭 | `app/ui/ReadKoreaApp.kt`, `LearnScreen.kt` | `LaunchSmokeTest`, API 37 에뮬레이터 수동 화면 |
| 10장 세션·복습 정렬, 터치/스와이프/화살표, 정답 시트·발음, 이전/Undo·결과음 | `core/usecase/StudyEngine.kt`, `app/ui/StudyScreens.kt` | `StudyEngineTest`, `LaunchSmokeTest`의 10장 완료 경로 |
| 데모 크레딧 최초 20·충전 50·테마당 10, 무료/해제 카드만 검색 | `core/usecase/DemoWallet.kt`, `SearchSigns.kt`, `app/data/RoomWallet.kt` | `DemoWalletTest`, `SearchSignsTest`, `OfflineStorageTest` |
| My Signs, 설정·영어/일본어·남녀 음성·재생/진도 옵션·초기화·도움말 | `app/ui/MySignsScreen.kt`, `SettingsScreen.kt`, `app/data/AppPreferences.kt` | 화면/저장 테스트 및 수동 경로 |
| 60장 개별 간판 이미지, 남녀 Typecast MP3 120개, en/ja 카드 카피 | `app/src/main/assets`, `scripts/prepare-android-catalog.py` | `verifyOfflineContent`, `CatalogTest`, `CP-007-asset-hashes.json` |
| Room v1→v2 이전, 진도·세션·선택·정답 공개·지갑·해제 권한 보존 | `app/data/AppDatabase.kt`, `RoomStudyStore.kt` | `DatabaseMigrationTest`, `OfflineStorageTest` |

## 재현 가능한 검증

Windows의 한글 경로에서 Gradle이 불안정하면 `scripts/gradle-windows.ps1`을 사용한다. ASCII 경로 junction에서 실행한 명령:

```powershell
$env:GRADLE_USER_HOME='C:\ReadKoreaGradleHome'
./gradlew.bat :core:test :app:connectedDebugAndroidTest :app:lintDebug --offline --max-workers=2 --console=plain
```

최종 실행 결과: JVM 13건 통과, Android 37 에뮬레이터 9건 통과, lint 오류 0건(기존 적응형 아이콘 디렉터리의 불필요한 버전 표기 경고 1건). 디버그 APK는 `app/build/outputs/apk/debug/app-debug.apk`에 생성된다. `verifyOfflineContent`는 6개 테마·60개 고정 ID·각각 사진/두 음성·현지어 필드·188개 번들 파일 SHA-256을 검사한다. 앱 Manifest에 인터넷 권한이 없고 API 키도 앱에 포함하지 않는다. Typecast 생성 스크립트의 attribution은 `source=api-page`, `generated_by=codex`를 유지한다.

에뮬레이터에서 간판 사진 위 스와이프와 정답 시트 표시를 수동 확인했다. 320dp·글자 크기 200%에서는 홈이 세로 스크롤되도록 하고 공통 하단 탭 높이와 글자 크기를 조정했다. 광범위한 단말·OS 조합의 시각 검수는 별도 수행해야 한다.

## 배포 전 외부 게이트

이 저장소의 en/ja 문구와 이미지·음성은 **작동하는 데모 원고·자산**이다. 언어권 검수자 승인 기록과 이미지/음성 이용권 확인이 아직 없다. `catalog.json`의 60개 카드와 6개 테마는 언어별 `ReviewStatus=draft`로 표기되어 있다. `:app:verifyApprovedContent`와 릴리스 빌드는 승인 전 실패하도록 구성했다. 이 상태를 승인 완료로 바꾸지 않는다. 각 카드의 한글 철자·사진 속 간판 면 위치, 특히 의료·비상 표지의 의미는 사람 검수가 필요하다.

실제 결제·구매 복원·서버 동기화는 첫 데모 범위 밖이다. 데모 크레딧은 앱 데이터를 지우면 초기화되며 금전 가치가 없다.
