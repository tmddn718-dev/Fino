# FINO (피노)

사기 전에, 피노에게. 캘린더 같은 생활 맥락과 금융 정보를 연결해 소비가 생활비에 주는 영향을 비교하고 조절·승인하도록 돕는 AI 생활 금융 에이전트의 모바일 우선 웹 프로토타입입니다. 실제 송금·결제·투자·대출은 다루지 않습니다.

## 폴더

| 경로 | 내용 |
| --- | --- |
| `prototype/` | 앱 본체(바닐라 HTML/CSS/JS). `index.html`이 단일 파일 앱, `pino/`는 캐릭터 라이브러리 |
| `server/` | 로컬 API(Node 24): Gemini·Google Calendar·Supabase 연결, 정책 검색(RAG) |
| `supabase/` | 거래 테이블 마이그레이션 |
| `docs/prd/` | 제품 요구사항(`FINO_PRD_v1.0.md`), 피노 캐릭터 PRD |
| `docs/design-system/` | 디자인 시스템 문서와 토큰 |
| `docs/CONTEXT_SUMMARY.md` | 구현 현황·확정 정책 요약(새 작업 전 먼저 읽기) |

## 실행

```sh
cp .env.example .env   # 키 없이도 가상 체험은 동작합니다
node --env-file-if-exists=.env server/index.mjs
```

http://127.0.0.1:50880 에서 앱을, `/phone.html`에서 모바일 프레임을 엽니다. 연결 설정은 [`server/README.md`](server/README.md)를 참고하세요.

## 테스트

```sh
for t in prototype/engine.test.js prototype/a2ui.test.js prototype/voice.test.js \
         prototype/pino/library.test.js server/index.test.mjs server/rag.test.mjs; do node "$t"; done
```

`.env`와 `server/data/`(기억·결정 기록)는 저장소에 올리지 않습니다.
