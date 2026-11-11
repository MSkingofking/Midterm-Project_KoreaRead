# Read Korea · Android

이 저장소의 Android 앱은 [CP-002 인터랙션 시안](design/CP-002-간판한국어-인터렉션.html)을 Kotlin/Jetpack Compose로 구현한다. 현재 데모에는 6개 Themes의 60장 학습 카드와 4개 서울 지역 Local의 실제 간판 사진 25장 퀴즈가 포함되어 있다. Local은 명동 7장, 홍대 6장, 인사동 7장, 성수 5장이며, 정오답 모두 정보 화면으로 이어진다. 영어·일본어 설명과 남녀 Typecast 음성은 오프라인 자산이다.

## 구조

- `:core`: Android에 의존하지 않는 학습·Local 퀴즈 규칙, 모델과 포트.
- `:app`: Compose UI와 Android 진입점. `MainActivity`에서 저장소·카탈로그·음성 어댑터를 생성자 주입한다.
- `design/`: 기능·시각 기준인 HTML과 원본 콘텐츠 자산.
- `docs/`: PRD/SRS, 구현 설계, Phase 계획, 기능·경로 기준표.

도메인 규칙은 화면에서 직접 처리하지 않고 명시적 이벤트와 `:core`를 거친다. 학습 기록은 Room, Local 이어하기와 설정은 DataStore, 발음은 앱에 포함된 Typecast MP3로 처리한다. Local 사진의 지점 주소와 리뷰 원문은 제공 자료에 없어, 정보 화면에서 해당 가게의 Google 지도 검색으로 연결한다.

## 실행·테스트

JDK 17, Android SDK API 37과 Build Tools 36.0.0이 필요하다. Android Studio에서 루트 폴더를 열고 `CampusMarket_API_37` 에뮬레이터에서 `app`을 실행한다. Windows 명령행 검증:

```powershell
.\scripts\gradle-windows.ps1 :core:test :app:assembleDebug :app:assembleDebugAndroidTest :app:lintDebug
.\scripts\gradle-windows.ps1 :app:connectedDebugAndroidTest
```

에뮬레이터가 실행 중이라면 테스트 후 앱을 다시 설치·열 수 있다.

```powershell
C:\Android\Sdk\platform-tools\adb.exe install -r .\app\build\outputs\apk\debug\app-debug.apk
C:\Android\Sdk\platform-tools\adb.exe shell am start -n com.readkorea.app/.MainActivity
```

Windows에서 프로젝트 경로나 Gradle 캐시 경로에 한글이 있으면 Gradle 테스트 워커의 클래스 경로가 깨질 수 있다. 위 스크립트가 `C:\Users\Public\ReadKoreaGradle` 아래에 이 프로젝트 전용 영문 접합점과 캐시를 만들고 명령 종료 후 환경 변수를 복원한다. 직접 `gradlew.bat`을 실행하려면 작업 경로와 `GRADLE_USER_HOME`을 모두 영문 경로로 지정한다. `android.overridePathCheck=true`는 Android 플러그인의 초기 경로 검사를 통과시키기 위한 설정이다. CI는 Linux에서 JVM 테스트·빌드·Compose 기기 테스트를 각각 수행한다.

현재 Android 앱은 외부 Typecast API를 호출하거나 API 키를 담지 않는다. 실제 결제는 이번 데모 범위에 포함되지 않는다.
