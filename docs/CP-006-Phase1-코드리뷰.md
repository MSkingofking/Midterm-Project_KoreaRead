# CP-006 — Phase 1 커밋 후 코드 리뷰

대상: `master` 첫 커밋 `b1bbfdf` 및 그 뒤의 수정. 범위는 [CP-004 Phase 1](CP-004-간판한국어-구현계획서.md)의 Android 프로젝트, 의존 방향, 시작 경로, 테스트/CI 기반이다. 카드·지갑·정답 화면은 후속 Phase 범위이므로 이번 리뷰의 미구현 결함으로 세지 않는다.

| 확인된 문제 | 재현·영향 | 수정 |
|---|---|---|
| Compose 화면에서 `LocalContext.current.getString()` 호출 | Android lint 오류. 기기 언어 구성 변경 시 이전 문자열이 남을 수 있음 | `stringResource()`로 변경하고 시작 화면 기기 테스트에서 제목 확인 |
| Windows 한글 경로에서 Gradle 테스트 워커 실패 | `GradleWorkerMain` 클래스를 찾지 못해 JVM 테스트가 실행되지 않음 | 프로젝트 전용 영문 접합점·캐시를 만드는 `scripts/gradle-windows.ps1` 추가, 반복 실행 확인 |
| API 26에서 흰 탐색 막대와 밝은 아이콘 조합 | 탐색 버튼이 보이지 않을 수 있음. `windowLightNavigationBar`를 기본 스타일에 넣으면 lint API 오류 | API 26은 어두운 탐색 막대, API 27+는 밝은 아이콘 모드를 사용하는 별도 스타일 |
| Android 12+의 기기 간 이전 규칙 누락 | `allowBackup=false`만으로는 새 데이터 이전 정책을 명확히 고정하지 못함 | 구형 `fullBackupContent`와 신형 `dataExtractionRules`에서 앱 내부 데이터 제외 |
| 앱 런처 아이콘 누락·원본 이미지의 직접 사용 | 설치 목록에서 기본/잘린 아이콘이 나타날 수 있음 | 제공된 간판 로고를 안전 영역에 넣은 적응형 아이콘 및 단색 레이어 추가 |
| Android 37에서 이전 Espresso 테스트 라이브러리 실패 | `InputManager.getInstance` 반사 호출 오류로 Compose 기기 테스트가 실행되지 않음 | Espresso 3.7.0 명시, 새 테스트 규칙 API 사용 |

검증: `:core:test`, `:app:assembleDebug`, `:app:assembleDebugAndroidTest`, `:app:lintDebug`, `:app:connectedDebugAndroidTest`를 Windows 영문 경로 별칭에서 통과했다. Android 37 에뮬레이터에 APK를 설치하고 Learn 진입을 직접 확인했다. `:core`에 Android/Compose import가 없고 의존 방향은 `:app → :core`다.

남은 lint 경고 `ObsoleteSdkInt`는 적응형 아이콘을 공식 안내대로 `mipmap-anydpi-v26`에 둘 때 발생한다. 이 파일을 버전 없는 폴더로 옮기면 AAPT가 런처 리소스를 찾지 못해 빌드가 실패하므로 경고를 유지한다. 제품 화면·실제 데이터가 생기는 Phase에서 아이콘과 백업 정책을 다시 검수한다. 원격 저장소가 없어 GitHub Actions 실행 결과는 아직 없으며, 같은 Gradle 작업은 로컬에서 통과했다.
