# Read Korea · Android

이 저장소의 Android 앱은 [CP-002 인터랙션 시안](design/CP-002-간판한국어-인터렉션.html)을 [CP-004 구현 계획](docs/CP-004-간판한국어-구현계획서.md) 순서대로 Kotlin/Jetpack Compose로 구현한다. 현재 코드는 **Phase 1 기반**이다. 앱을 실행하면 Learn 시작 경로를 확인할 수 있으며, 실제 카드·테마 화면은 후속 Phase의 범위다.

## 구조

- `:core`: Android에 의존하지 않는 모델·유스케이스·포트. Phase 1에서는 시작 경로만 구현한다.
- `:app`: Compose UI와 Android 진입점. `bootstrap/AppGraph`에서 생성자 주입으로 의존성을 연결한다.
- `design/`: 기능·시각 기준인 HTML과 원본 콘텐츠 자산.
- `docs/`: PRD/SRS, 구현 설계, Phase 계획, 기능·경로 기준표.

도메인 규칙은 화면에서 직접 처리하지 않고 명시적 이벤트와 `:core`를 거친다. Room·DataStore·음성 등 실제 어댑터는 사용되는 Phase에 추가한다. 기능이 생기기 전에 빈 인터페이스나 DI 프레임워크를 만들지 않는다.

## 실행·테스트

JDK 17, Android SDK API 37과 Build Tools 36.0.0이 필요하다. Android Studio에서 루트 폴더를 열어 `app`을 실행한다. Windows 명령행 검증:

```powershell
.\scripts\gradle-windows.ps1 :core:test :app:assembleDebug :app:assembleDebugAndroidTest :app:lintDebug
.\scripts\gradle-windows.ps1 :app:connectedDebugAndroidTest
```

Windows에서 프로젝트 경로나 Gradle 캐시 경로에 한글이 있으면 Gradle 테스트 워커의 클래스 경로가 깨질 수 있다. 위 스크립트가 `C:\Users\Public\ReadKoreaGradle` 아래에 이 프로젝트 전용 영문 접합점과 캐시를 만들고 명령 종료 후 환경 변수를 복원한다. 직접 `gradlew.bat`을 실행하려면 작업 경로와 `GRADLE_USER_HOME`을 모두 영문 경로로 지정한다. `android.overridePathCheck=true`는 Android 플러그인의 초기 경로 검사를 통과시키기 위한 설정이다. CI는 Linux에서 JVM 테스트·빌드·Compose 기기 테스트를 각각 수행한다.

현재 Android 앱은 외부 API를 호출하거나 Typecast API 키를 담지 않는다. 실제 결제는 이번 데모 범위에 포함되지 않는다.
