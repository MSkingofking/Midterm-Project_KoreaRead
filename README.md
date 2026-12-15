# KoreaRead (간판한국어)


<img width="100" height="82" alt="스크린샷 2026-12-16 000544" src="https://github.com/user-attachments/assets/6ffb9a8e-49f6-4963-94c5-5bd5f47271af" />


**실제 한국의 간판을 활용한 외국인 대상 한국어 학습 애플리케이션**

KoreaRead는 외국인 관광객과 한국어 학습자를 대상으로 실제 간판, 생활 속 한국어 표현, AI 음성 및 퀴즈를 활용한 실생활 중심의 한국어 학습 Android 애플리케이션입니다.

단순한 단어 암기를 넘어 한국의 거리와 상점에서 접할 수 있는 한국어를 시각적·청각적으로 학습할 수 있도록 설계했습니다.

- **Project:** Midterm Project
- **Platform:** Android
- **Language:** Kotlin

## 주요 기능

### THEMES — 테마별 한국어 학습

- 6개 학습 테마 및 60장의 한국어 학습 카드
- 생활 속 간판과 한국어 어휘 학습
- 카드 스와이프 기반 학습 인터페이스
- 정답 확인 및 단어 의미 설명
- 학습 진도 관리 및 복습 기능

### LOCAL — 지역별 실전 간판 퀴즈

서울의 주요 관광 지역에서 볼 수 있는 실제 간판 사진을 활용한 한국어 퀴즈를 제공합니다.

| 지역 | 학습 콘텐츠 |
|---|---:|
| 명동 | 7개 |
| 홍대 | 6개 |
| 인사동 | 7개 |
| 성수 | 5개 |
| 합계 | 25개 |

- 실제 간판 사진 기반 한국어 퀴즈
- 정답 및 오답에 대한 설명
- 상점 정보 및 한국어 발음 제공
- Google Maps 검색 연계

### AI VOICE — AI 한국어 발음

- Typecast TTS 기반 한국어 발음 음성
- 남성 및 여성 음성 선택
- 반복 재생을 통한 발음 학습
- 사전 생성된 MP3를 활용한 오프라인 음성 재생

### MY SIGNS — 나만의 학습 단어장

- 학습한 한국어 단어 확인
- 단어 및 간판 검색
- 학습 기록 관리
- 학습 진도에 따른 복습

### SETTINGS — 사용자 맞춤 설정

- 영어 및 일본어 학습 설명 지원
- 남성·여성 음성 선택
- 학습 및 음성 재생 설정
- 학습 데이터 초기화

## 기술 스택

| 구분 | 기술 |
|---|---|
| Language | Kotlin |
| Platform | Android |
| UI Framework | Jetpack Compose, Material 3 |
| Architecture | Multi-module, Domain/Data/UI 분리 |
| Database | Room, SQLite |
| Local Storage | Jetpack DataStore |
| AI Voice | Typecast TTS API |
| Map Integration | Google Maps |
| UI Prototype | HTML, CSS, JavaScript |
| Build System | Gradle Kotlin DSL |
| Testing | JVM Unit Test, Android Instrumentation Test |
| CI | GitHub Actions |
| Version Control | Git, GitHub |

## 시스템 구성

- **UI Layer:** Jetpack Compose 기반 화면 구성 및 사용자 인터랙션
- **Domain Layer:** 한국어 학습, 퀴즈, 복습 및 진도 관리 로직
- **Data Layer:** Room과 DataStore를 활용한 학습 데이터 및 사용자 설정 관리
- **Media Layer:** 오프라인 이미지 및 AI 발음 음성 재생

Android 네이티브 환경에서 구현했으며, 핵심 학습 기능은 별도의 백엔드 서버 없이 동작합니다.

## 프로젝트 구조

```text
Midterm-Project_KoreaRead/
├── app/
│   ├── src/main/
│   │   ├── assets/
│   │   ├── kotlin/
│   │   └── res/
│   └── src/androidTest/
├── core/
│   ├── src/main/
│   └── src/test/
├── design/
├── docs/
├── gradle/
├── scripts/
├── .github/
├── build.gradle.kts
├── settings.gradle.kts
└── README.md
```

| 디렉터리 | 설명 |
|---|---|
| app | Android UI, 데이터 저장 및 애플리케이션 구현 |
| core | 학습 및 퀴즈 도메인 로직 |
| design | UI/UX 프로토타입 및 콘텐츠 리소스 |
| docs | 요구사항 정의서, 설계서 및 검증 문서 |
| scripts | 콘텐츠 생성 및 빌드 자동화 |
| .github | GitHub Actions CI 설정 |

## 실행 환경

- Android Studio
- JDK 17
- Android SDK API 37
- Android Build Tools 36.0.0
- 최소 지원 Android API 26

## 로컬 실행

```bash
git clone https://github.com/MSkingofking/Midterm-Project_KoreaRead.git
cd Midterm-Project_KoreaRead
```

1. Android Studio에서 프로젝트 폴더를 엽니다.
2. Gradle Sync를 진행합니다.
3. Android 에뮬레이터 또는 실제 Android 기기를 연결합니다.
4. `app` 모듈을 실행합니다.

## 빌드 및 테스트

Windows 환경에서 다음 명령어를 실행합니다.

```powershell
.\scripts\gradle-windows.ps1 :core:test :app:assembleDebug :app:assembleDebugAndroidTest :app:lintDebug
```

Android 에뮬레이터를 연결한 상태에서 기기 테스트를 실행할 수 있습니다.

```powershell
.\scripts\gradle-windows.ps1 :app:connectedDebugAndroidTest
```

## 보안 및 오프라인 지원

- 핵심 학습 기능은 인터넷 연결 없이 이용할 수 있습니다.
- 학습 기록 및 사용자 설정은 기기 내부에 저장됩니다.
- Typecast API는 개발 과정의 음성 생성에 사용합니다.
- API 인증 정보는 환경변수로 관리하며 소스코드에 직접 포함하지 않습니다.
- 실제 결제 및 서버 기반 계정 동기화는 현재 데모 범위에 포함되지 않습니다.

## 이미지 및 음성 리소스

- 학습용 이미지와 실제 간판 사진은 한국어 교육 및 기능 시연을 위한 콘텐츠입니다.
- 한국어 발음 음성은 AI 음성 생성 서비스 Typecast를 활용하여 제작했습니다.
- 외부 이미지, 상표 및 음성 리소스에 대한 권리는 각각의 권리자에게 있습니다.
- 외부 리소스의 이용 및 재배포는 해당 라이선스와 이용약관을 따릅니다.
- 일부 학습 콘텐츠 및 외부 리소스는 정식 배포 전 이용권과 콘텐츠 검수가 필요합니다.

### 외부 리소스

- [Typecast](https://typecast.ai/)
- [Google Maps](https://maps.google.com/)
- [Wikimedia Commons](https://commons.wikimedia.org/)
- [Android Developers](https://developer.android.com/)
- [Jetpack Compose](https://developer.android.com/compose)

---

**KoreaRead — Learn Korean, One Sign at a Time.**
