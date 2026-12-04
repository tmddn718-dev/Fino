# FINO 로컬 API 미리보기

Node.js 24에서 프로젝트 루트의 .env.example을 .env로 복사하고 값을 채웁니다.
키 없이도 기존 가상 체험을 실행할 수 있습니다.

```sh
node --env-file-if-exists=.env server/index.mjs
node server/index.test.mjs
node prototype/engine.test.js
node prototype/a2ui.test.js
node prototype/voice.test.js
node prototype/nlu.test.js
node server/rag.test.mjs
```

http://127.0.0.1:50880 에서 피노 AI와 설정을 엽니다. 서버는 루프백에만 바인딩됩니다.
키와 비밀번호는 채팅이나 파일 예시에 적지 않습니다.

| 연결 | 설정 | 확인 |
| --- | --- | --- |
| Gemini | 서버의 GEMINI_API_KEY와 필요 시 GEMINI_MODEL | 피노 AI에서 질문, 상품 이미지 가격 읽기, 마이크 입력 |
| Google Calendar | Calendar API가 켜진 클라우드 프로젝트의 OAuth 웹 클라이언트. 승인된 리디렉션 URI는 http://127.0.0.1:50880/api/calendar/callback | 설정에서 읽기 연결 → 실제 일정 불러오기 → 직접 입력 모드에서 예정 지출로 검토 |
| Supabase | FINO 프로젝트 URL·publishable key, Email 제공자와 확인된 테스트 사용자. FINO 프로젝트에 supabase/migrations의 거래 마이그레이션 적용 | 설정에서 로그인 → 직접 입력 → 내 금융에서 거래 추가·다시 조회 |

OAuth 클라이언트의 게시 상태가 테스트라면 해당 Google 계정이 테스트 사용자로 등록되어 있어야 합니다.
FINO_PORT를 바꾸면 Google OAuth 리디렉션 포트도 일치시킵니다. Google 연결과 FINO 로그인은 로컬 서버 재시작 시 다시 진행합니다.

Gemini에 보내는 데이터는 사용자가 제출한 질문과 명시적으로 요청한 음성·상품 이미지입니다. 답변 읽기는 브라우저의 음성 합성을 사용합니다. 정책 검색(RAG)은 핵심 정책 요약과 docs/prd/FINO_PRD_v1.0.md의 일부 절을 글자 2-gram BM25로 로컬에서 조회하며 외부 호출이 없습니다(server/rag.mjs). 설명 카드는 /api/a2ui가 앱이 계산한 값(facts)을 받아 모델이 A2UI 문서를 만들고, 금액은 모델이 쓰지 못하고 ID로만 가리킵니다. 모델의 도구 호출은 기존 검토 화면으로 이동합니다. 거래, 승인, 예산 변경 도구를 모델에 제공하지 않습니다.

Google Calendar는 기본 캘린더의 향후 30일 일정 제목과 시작일을 조회합니다. 선택한 일정은 초안 입력값으로만 사용합니다. Supabase에는 로그인한 직접 입력 모드에서 새로 추가한 거래만 저장합니다. 다시 불러온 거래는 기록과 소비 흐름에만 반영되며, 이미 입력한 현금 잔액에 중복 반영하지 않습니다.

서버 테스트는 외부 공급자 응답을 대체해 호출 계약과 오류를 검증합니다. 서비스 키를 사용한 종단 간 테스트, 운영 배포, 반복 점검 스케줄러, 공식 A2UI 렌더러와 P1/P2 외부 API는 별도 작업입니다.

## 무료 연결 (유료 구독 없이)
- **기본(키 없음)**: 모델 호출이 없거나 실패하면 서버가 자동으로 로컬 처리로 대체해요. 채팅은 정책 문서·내 기억 검색 결과를 보여주고, 설명 카드는 앱이 계산한 facts로 규칙 기반 카드를 만들어요.
- **무료 모델 연결(선택)**: `.env`에 OpenAI 호환 주소를 넣으면 Gemini보다 먼저 써요. 키는 해당 서비스 무료 플랜에서 직접 발급해야 해요.
  - Ollama(로컬, 키 불필요): `LLM_BASE_URL=http://127.0.0.1:11434/v1`, `LLM_MODEL=<받은 모델>`
  - Groq / OpenRouter 무료 모델: `LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY`
- **음성 입력**: 브라우저 내장 음성 인식(`SpeechRecognition`)을 우선 사용해요. 지원하지 않는 브라우저에서는 서버가 Groq Whisper 또는 Gemini로 받아써요. Vercel에서 음성만 활성화하려면 `GROQ_TRANSCRIPTION_API_KEY`를 Production 비밀 환경 변수로 등록하고 재배포해요.
- **Vercel 답변 생성**: 무료 Groq 조직의 음성 키가 이미 등록된 경우 `GROQ_CHAT_MODEL=openai/gpt-oss-120b`를 설정하고 재배포해요. 정책 근거가 있는 일반 질문에만 모델을 호출하며, 한도 초과나 장애에는 로컬 RAG 답변을 사용해요. A2UI 금액 카드는 서버에서 생성해요.
- **피노의 기억**: `GET/POST /api/memory`, `POST /api/memory/delete`. 세션별 메모리(서버 재시작 시 사라짐), 100자·30개 제한, 금액 계산에는 쓰지 않아요.

## 자연어 처리 경로 (텍스트·음성 공통)
`FORMS.composer` → `NLU.understand`(prototype/nlu.js, 금액·의도·상품·기간 추출) → `answerPart` → 금융 엔진(`adviceFacts`·`spendingIn`) → 채팅 답변·카드. 규칙으로 못 알아들은 말만 서버 `POST /api/understand`(LLM이 JSON으로 구조화, `NLU.validate`로 검증)를 거쳐 보고, 그래도 아니면 `POST /api/chat`(정책·기억 답변)으로 가요. 상담("먹어도 돼?")은 기록하지 않고, 지출·수입 기록은 확인 카드를 승인해야 저장돼요.
`FINO_DEBUG=1`로 서버를 켜면 요청 ID·경로·모델·의도 종류·소요 시간만 한 줄로 남겨요(질문 내용·금액·토큰은 남기지 않아요).
