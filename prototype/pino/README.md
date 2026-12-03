# @fino/pino

FINO 피노를 별도 웹 페이지, 프레임워크, 앱 WebView에 붙이는 브라우저 라이브러리입니다.
캐릭터는 호스트가 넘긴 요소 안에서 렌더링합니다. 금융 서비스 계정과 API 키는 필요하지 않습니다.

## 웹에 붙이기

이 패키지 전체를 정적 파일로 배포하고 진입 모듈을 불러옵니다.

```html
<div id="assistant"></div>
<button id="hello">피노에게 인사하기</button>
<script type="module">
  import {createPino, fetchPinoConfig} from 'https://assets.example.com/pino/index.js';

  const config = await fetchPinoConfig('https://assets.example.com/pino/catalog.json');
  const pino = createPino(document.querySelector('#assistant'), {
    ...config,
    size: 96,
    color: '#248D8F',
    motion: 'greet',
    voice: {enabled: true, lang: 'ko-KR', rate: 1},
  });

  document.querySelector('#hello').onclick = () => {
    pino.speak('안녕하세요. 피노예요.');
    void pino.play();
  };
</script>
```

다른 도메인에서 가져올 때는 정적 서버가 모듈·JSON·이미지에 CORS를 허용해야 합니다.
FINO 로컬 서버는 `/pino/`과 읽기 전용 `GET /api/pino/catalog`에 이를 적용합니다.
운영 사이트는 사용하는 자산 호스트에 HTTPS를 설정합니다.
패키지 매니저를 쓸 경우 이 디렉터리에서 `npm pack`으로 만든 tarball을 설치하고
`import {createPino} from '@fino/pino'`를 사용합니다. SSR에서는 클라이언트 마운트 이후 호출합니다.

## 설정과 제어

| API | 동작 |
| --- | --- |
| `createPino(element, config)` | 캐릭터를 붙입니다. 한 페이지에 여러 인스턴스를 둘 수 있습니다. |
| `pino.configure({size, color, motion, voice, label})` | 지정한 설정만 변경합니다. `voice`의 개별 필드도 수정할 수 있습니다. |
| `pino.play(name?)` | 모션을 한 번 재생합니다. 이름을 생략하면 설정한 기본 모션을 사용합니다. 재생 시작 가능 여부를 Promise로 돌려줍니다. |
| `pino.schedulePrompt({delayMs, motion, canShow, onShow})` | 기본 8초 뒤에 호스트의 말풍선을 한 번 열고 안내 모션을 재생합니다. `canShow`가 거짓이면 기다립니다. 반환한 함수로 예약을 취소할 수 있습니다. |
| `pino.stop()` / `pino.destroy()` | 정지 자세로 돌아가거나 인스턴스와 그래픽 리소스를 제거합니다. |
| `pino.speak(text)` | 활성화한 보이스로 브라우저 음성 합성을 요청합니다. 요청 여부를 반환합니다. |
| `listPinoVoices()` | 현재 기기의 보이스 목록을 반환합니다. 브라우저가 목록을 늦게 제공하면 `voiceschanged` 후 다시 읽습니다. |
| `fetchPinoConfig(url)` | JSON API에서 설정을 가져와 검사합니다. 설정 객체나 `{config: {...}}`, 카탈로그의 `{defaults: {...}}` 형식을 받습니다. |
| `PINO_MOTIONS` / `PINO_DEFAULTS` | 지원 모션 이름과 기본 설정을 읽습니다. |

크기는 24–640 CSS px, 색상은 6자리 HEX입니다. 모션은 인사, 숨 쉬기, 듣기, 생각하기, 안내하기,
끄덕이기, 작은 점프, 걸음과 방향 전환, 뛰어와 인사 9종입니다. 재생이 끝나면 마운트 요소에서
`pino:motionend`를 받을 수 있습니다. 화면에 별도 설명이 있을 때 `label: ''`로 장식용 표시를 선택할 수 있습니다.

보이스는 기본으로 꺼져 있습니다. `enabled`, `lang`, `voiceURI`, `rate`, `pitch`, `volume`을 설정합니다.
음성 재생은 사용자 버튼에서 호출하세요. 보이스 이름과 품질은 OS·브라우저에 따라 달라집니다.
WebGL을 사용할 수 없거나 OS에서 모션 줄이기를 선택하면 정지 이미지가 표시됩니다.
음성 합성 지원 여부와 제공 음성은 브라우저 Web Speech API에 따릅니다.

호스트의 API나 A2UI 이벤트는 승인된 동작 이름 또는 표시 설정으로 매핑해 위 메서드를 호출할 수 있습니다.
iOS·Android 앱에서는 WebView의 JavaScript에서 같은 API를 사용합니다. 각 앱의 네이티브 보이스가 필요한 경우 앱이 직접 재생해야 합니다.

## 서비스에 연결하는 API

### 한 줄 연결 (`embed.js`)

```html
<script src="https://호스트/pino/embed.js" data-position="right" data-size="72" data-color="#248D8F"></script>
```

피노가 화면 모서리에 떠 있고, 누르면 동작을 재생합니다. 설정은 아래 API가 검증하고, API에 닿지 못해도 기본 피노가 뜹니다.
`data-config-url`, `data-size`, `data-color`, `data-motion`, `data-label`, `data-position`(right|left), `data-bottom`, `data-edge`를 지원합니다.
연결 후 `window.FinoPino`로 `play(name)`, `speak(text)`, `configure({...})`, `destroy()`를 호출합니다. 준비되면 `fino-pino:ready` 이벤트가 올라옵니다.

### HTTP API (읽기 전용, CORS 허용)

| 요청 | 응답 |
| --- | --- |
| `GET /api/pino/catalog` | 기본값, 모션 목록, 값의 범위 |
| `GET /api/pino/config?size=96&color=%23248D8F&motion=hop&label=피노&voice.lang=ko-KR&voice.rate=1.2` | 검증을 거친 `{config}`. 생략한 값은 기본값, 올바르지 않은 값은 400 |

`voice.enabled`, `voice.lang`, `voice.rate`, `voice.pitch`, `voice.volume`도 받습니다. 이 API는 설정을 저장하지 않습니다.
로컬 FINO 서버는 루프백(`127.0.0.1`)에만 열립니다. 다른 서비스가 쓰려면 이 패키지를 정적 파일로 배포하고
같은 응답을 주는 엔드포인트를 서비스 서버에 두세요(`normalizePinoConfig`를 그대로 쓸 수 있습니다).

### 서비스별 설정 저장 API

서비스마다 피노 설정을 저장해 두고, `embed.js`가 서비스 ID로 불러오게 할 수 있습니다.

```sh
# 1) 서비스 만들기 — 응답의 key는 이때 한 번만 보입니다. 서버에는 해시만 저장돼요.
curl -X POST http://127.0.0.1:50880/api/pino/services -H 'Content-Type: application/json' -d '{"name":"쇼핑몰"}'
# → {"id":"…","key":"…","config":{…}}

# 2) 설정 바꾸기 — 보낸 값만 바뀌고 나머지는 유지돼요.
curl -X PUT http://127.0.0.1:50880/api/pino/services/<id>/config -H 'Authorization: Bearer <key>' \
  -H 'Content-Type: application/json' -d '{"color":"#248D8F","size":96,"motion":"hop"}'
```

```html
<script src="https://호스트/pino/embed.js" data-service="<id>"></script>
```

| 요청 | 인증 | 동작 |
| --- | --- | --- |
| `POST /api/pino/services` `{name}` | 없음 | 서비스 생성, `id`와 `key` 발급 (최대 100개) |
| `GET /api/pino/services/:id/config` | 없음, CORS 허용 | 저장된 `{config}` |
| `PUT /api/pino/services/:id/config` | `Bearer key` | 값 검증 후 병합 저장 |
| `DELETE /api/pino/services/:id` | `Bearer key` | 서비스 삭제 |

저장 파일은 `server/data/pino-services.json`(권한 600)이며 `FINO_PINO_STORE`로 바꿀 수 있습니다. 로컬 서버 전용이고,
운영에서는 이 계약을 서비스 서버의 DB로 옮기세요. 키 재발급과 사용량 제한은 아직 없습니다.
