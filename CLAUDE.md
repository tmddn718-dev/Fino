# FINO 작업 규칙

먼저 `docs/CONTEXT_SUMMARY.md`를 읽고, 필요한 코드만 확인합니다.

## 구조
- 앱은 `prototype/index.html` 한 파일(상태 `S` + `render()`, 해시 라우팅, 액션은 `ACTS`). 별도 빌드 없음.
- 서버는 `server/index.mjs`. 기준 문서는 `docs/prd/FINO_PRD_v1.0.md`(서버가 RAG용으로 읽음 — 경로를 옮기면 `server/index.mjs`도 함께 수정).
- 새 문서는 `docs/` 아래에 두고, 루트에는 `README.md`·`CLAUDE.md`·설정 파일만 둡니다.

## 반드시 지킬 것
- 금융 수치는 결정론적 엔진(`available`, `daily` 등)만 계산합니다. LLM은 금액을 쓰지 않고 fact `ref`만 씁니다.
- 승인 없는 변경 금지, 보호 자금·필수 지출 자동 삭감 금지, 가상/실제 데이터 혼합 금지.
- 디자인 토큰(`:root` 변수)과 `docs/design-system/` 기준을 따르고, 색 체계를 바꾸지 않습니다.
- 문구는 "-해요"체, 소비를 평가하거나 죄책감을 주지 않습니다. 터치 영역 44px 이상.
- `.env`, `server/data/`는 커밋하지 않습니다. 키·비밀번호를 파일이나 채팅에 적지 않습니다.

## 검증
README의 테스트 6종을 모두 통과시킨 뒤 마칩니다. 화면 변경은 320px와 390px 폭에서 확인합니다.
