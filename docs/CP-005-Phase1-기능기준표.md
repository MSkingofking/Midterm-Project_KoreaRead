# CP-005 — Phase 1 기능·경로 기준표

기준: [CP-002 시안](../design/CP-002-간판한국어-인터렉션.html)의 도달 가능한 화면·조작이 우선이며, 데이터·다국어·오류 규칙은 [CP-001](CP-001-간판한국어-SRS-PRD.md)과 [CP-003](CP-003-간판한국어-구현설계서.md)을 따른다. 이 표는 [CP-004 Phase 1](CP-004-간판한국어-구현계획서.md)의 고정 입력이다. 이후 구현 순서는 CP-004에 따른다.

| 경로 | 사용자 입력·표시 | 목표 Phase | 인수 기준 |
|---|---|---:|---|
| 시작 → Learn | 흰 로고 화면 뒤 Learn, 강제 온보딩 없음 | 11 | AC-01 |
| 하단 탭 | Learn / My Signs / Settings, 같은 크기 | 11, 20 | U-13 |
| Learn → 최근 테마 | 최근 시작 테마, 카드·복습 수, Start/Resume | 12 | AC-01/13 |
| Learn → Themes | 6×10 카드, 무료 1개·데모 잠금 5개, 접근 가능한 카드 통계 | 12~13 | AC-09 |
| 잠금 테마 → 지갑 | 확인/취소, 부족 잔액, +50 데모 충전, 10 차감·영구 해제 | 9, 13 | AC-09 |
| Learn → 카드 | 10장 큐, 사진·한글·위치·카운터 | 6~7, 14 | AC-02~04/07 |
| 카드 → 다음 | 버튼 밖 왼쪽 스와이프 또는 본문 탭=Practice; 오른쪽 화살표=Known 또는 확인 후 Practice | 7, 14 | AC-03/05~07 |
| 카드 → 이전 | 오른쪽 스와이프 또는 왼쪽 화살표, 첫 카드 무응답·화살표 숨김, 선택 복원 | 7, 14 | AC-02/04 |
| 카드 → 정답 | Tap to reveal, 시트 탭/아래 드래그/Back 닫기, Next=Practice, 음성·전체 단어 뜻 | 7, 15 | AC-05~06/11 |
| 마지막 카드 → 결과 | 즉시 완료음, 두 분류 합계, Undo, Back to Learn | 7, 16 | AC-08 |
| My Signs → 상세 | 무료+해제 카드만, 검색·필터, 상세는 진도 불변 | 9, 17 | AC-10 |
| Settings | 언어·남녀 음성·자동재생·readingAid·햅틱·Keep progress·초기화·Demo | 10, 18~19 | AC-11~12/16 |
| 공통 | 사진 60·음성 120, 오프라인, en/ja 문화적 원고, 오류·접근성·기기 크기 | 2~5, 19~22 | AC-14~17, NFR-01~09 |

시안 소스에 남아 있지만 정상 시작 경로에서 도달할 수 없는 Intro/Tutorial은 강제 진입으로 연결하지 않는다. Phase 18에서 선택형 도움말로 필요한 설명을 제공한다. 제거 요청을 받은 일반 클릭음, 결과의 X, 정답의 글자별 뜻풀이와 중앙 안내 이미지, 기기 모형 외곽은 제품 요구가 아니다.

## 코드 계약과 이름

- 모듈: `:core` 순수 Kotlin, `:app` Android·Compose·어댑터. 의존 방향은 `:app → :core` 하나다.
- 패키지: `com.readkorea.core.{model,port,usecase,event}`와 `com.readkorea.app.{ui,adapter,bootstrap}`. 필요한 기능이 생길 때만 하위 패키지를 추가한다.
- 카드·테마 ID: 시안 `signs.json`/`decks.json`의 영문 소문자 snake_case를 그대로 보존한다. DB ID와 자산 키로 쓰며 기존 ID를 다른 뜻에 재사용하지 않는다.
- 이벤트: 명령형 PascalCase `StartDeck`, `RevealAnswer`, `CloseAnswer`, `Advance`, `Previous`, `UndoLast`, `UnlockDeck`, `ResetProgress`, `ChangeLocale`, `SelectVoice`. 입력 방법은 `AdvanceMethod` enum으로 기록한다. 이벤트는 `EventSink`로 주입하고 `sessionId`, `cardId`, `revision`을 검사한다.
- 화면: `Learn`, `Card`, `Answer`, `Summary`, `MySigns`, `SignDetail`, `Settings`. Phase 1은 `LaunchApp → Learn`만 구현한다. 화면 이름은 사용자 표시문구와 분리한다.
- 테스트 ID: CP-001 `AC-01~17`, CP-003 `D-01~24`, `W-01~12`, `L-01~14`, `U-01~16`. 버그 수정 시 먼저 해당 ID의 재현 테스트를 추가한다.

Phase 1의 실행 게이트: `:core:test`, `:app:assembleDebug`, `:app:connectedDebugAndroidTest` 통과, 설치 후 Learn 노출, 두 모듈의 의존 방향 검토. 시각적으로 완성된 홈은 Phase 11~12의 범위다.
