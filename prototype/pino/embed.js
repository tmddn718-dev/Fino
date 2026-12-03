// 한 줄로 어떤 웹 서비스에든 피노를 띄우는 스크립트 (클래식 <script>, 모듈 아님)
// <script src="https://호스트/pino/embed.js" data-position="right" data-size="72" data-color="#248D8F"></script>
// 지원 속성: data-service(서비스 ID: 저장된 설정 사용), data-config-url(기본: 같은 호스트의 /api/pino/config), data-size, data-color, data-motion, data-label,
//           data-position(right|left), data-bottom, data-edge  (설정 속성은 API가 검증해요)
// 연결 후 window.FinoPino 로 제어: .play(name) .speak(text) .configure({...}) .destroy()
(() => {
  const script = document.currentScript;
  if (!script || window.FinoPino) return;
  const base = new URL('./', script.src);
  const d = script.dataset;
  const apiUrl = new URL(d.configUrl || (d.service ? '../api/pino/services/' + encodeURIComponent(d.service) + '/config' : '../api/pino/config'), base);
  for (const key of ['size','color','motion','label']) if (d[key] !== undefined) apiUrl.searchParams.set(key,d[key]);
  const px = (value,fallback) => Number.isFinite(+value) && value !== undefined ? +value : fallback;

  import(new URL('index.js',base).href).then(async ({createPino,fetchPinoConfig,normalizePinoConfig}) => {
    // API에 연결하지 못해도 기본 피노는 띄워요.
    const config = await fetchPinoConfig(apiUrl.href).catch(() => normalizePinoConfig());
    const host = document.createElement('button');
    host.type = 'button';
    host.setAttribute('aria-label',config.label || '피노');
    host.dataset.finoPino = '';
    const side = d.position === 'left' ? 'left' : 'right';
    Object.assign(host.style,{position:'fixed',[side]:px(d.edge,16)+'px',bottom:px(d.bottom,24)+'px',zIndex:2147483000,
      padding:0,border:0,background:'none',cursor:'pointer',touchAction:'manipulation'});
    document.body.append(host);
    const pino = createPino(host,{...config,label:''});
    host.addEventListener('click',() => void pino.play());
    window.FinoPino = Object.assign(pino,{element:host});
    host.dispatchEvent(new CustomEvent('fino-pino:ready',{bubbles:true}));
    void pino.play();
  }).catch(() => { /* 피노를 못 불러와도 호스트 서비스는 그대로 동작해요. */ });
})();
