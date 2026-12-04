'use strict';

const finoApi = {
  status:{}, calendar:[], calendarLoaded:false, txPending:null, recorder:null,
  async request(path, data){
    const options = data === undefined ? {} : {
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
    };
    const response = await fetch('/api/' + path,{...options,signal:AbortSignal.timeout(22000)});
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('FINO API 서버를 확인해 주세요.');
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || '요청을 완료하지 못했어요.');
    return result;
  },
  async init(){
    try { this.status = await this.request('status'); }
    catch { return; }
    const loginFailed = new URLSearchParams(location.search).get('account') === 'failed';
    globalThis.FINO_ANALYTICS?.finishGoogleLogin(this.status.googleLogin && this.status.signedIn && !loginFailed);
    if (this.status.googleLogin && this.status.signedIn){
      if (S.mode === 'demo') S = startAccountFinance();
      if (route() === 'onboarding') location.hash = 'money';
      await this.loadTransactions(S);
    }
    if (['onboarding','home','ai','money','settings'].includes(route())) render();
  },
  settings(){
    const status = this.status;
    const message = new URLSearchParams(location.search).get('calendar') === 'failed' ? '<p class="sub">Google 연결이 완료되지 않았어요. 다시 연결해 주세요.</p>' : '';
    const accountMessage = new URLSearchParams(location.search).get('account') === 'failed' ? '<p class="sub" role="status">Google 로그인이 완료되지 않았어요. 다시 시도해 주세요.</p>' : '';
    const browserVoice = typeof (window.SpeechRecognition || window.webkitSpeechRecognition) === 'function';
    return `<section class="card"><h2>실제 API 연결</h2>
      <p>정책 검색(RAG) · ${status.rag ? '연결됨' : '서버 설정 필요'}</p>
      <p>A2UI 설명 카드 · ${status.a2ui ? '연결됨' : '서버 설정 필요'}</p>
      <p>음성 입력 · ${browserVoice ? '브라우저 인식' : status.serverVoice ? '서버 인식' : '텍스트 입력 가능'}</p>
      <p>Gemini · ${status.gemini || status.llm === 'gemini' ? '설정됨' : '서버 설정 필요'}</p>
      <p>Google Calendar · ${status.calendarConnected ? '연결됨' : status.calendar ? '연결 안 함' : '서버 설정 필요'}</p>
      ${message}
      ${status.calendar ? status.calendarConnected
        ? '<div class="actions"><button data-act="api-calendar-load">실제 일정 불러오기</button><button data-act="api-calendar-disconnect">연결 해제</button></div>'
        : '<button class="soft" data-act="api-calendar-connect">Google 일정 읽기 연결</button>' : ''}
      ${this.calendarLoaded ? (this.calendar.length ? `<ul class="rows">${this.calendar.map(({title,date},index) => `<li><p>${esc(title)} · ${esc(date)}</p>${S.mode === 'manual' && ['none','dismissed','settled'].includes(S.event.status) ? `<button data-act="api-calendar-use" data-id="${index}">예정 지출 초안에 넣기</button>` : ''}</li>`).join('')}</ul>` : '<p class="sub">앞으로 30일 안에 일정이 없어요.</p>') : ''}
      <p>거래 기록 · ${status.signedIn ? '내 FINO 계정에 저장' : status.database ? '로그인 후 저장 가능' : '서버 설정 필요'}</p>
      ${accountMessage}
      ${status.signedIn ? '<button data-act="api-logout">로그아웃</button>' : status.googleLogin ? '<button class="soft block" type="button" data-act="api-google-login">Google로 로그인</button>' : status.database ? `<form id="api-login">
        <label for="api-email">이메일</label><input id="api-email" type="email" name="email" autocomplete="username" required>
        <label for="api-password">비밀번호</label><input id="api-password" type="password" name="password" autocomplete="current-password" required>
        <button class="soft block">FINO 계정 로그인</button></form>` : ''}
      <p id="api-status" class="sub" role="status"></p></section>`;
  },
  async action(button, operation){
    if (button.disabled) return;
    button.disabled = true;
    try { await operation(); }
    catch(error){
      const channel = $('#api-status') || $('#pino-api-message');
      if (channel) channel.textContent = error.message;
      else say(error.message);
    } finally { button.disabled = false; }
  },
  async loadTransactions(view){
    if (!this.status.signedIn || view.mode !== 'manual') return;
    try {
      const {transactions} = await this.request('transactions');
      if (S !== view || !this.status.signedIn) return;
      const existing = new Set(view.tx.map(row => row[4]).filter(Boolean));
      view.tx.push(...transactions.filter(row => !existing.has(row.id))
        .map(row => [row.spent_on,row.label,row.amount,'FINO 계정',row.id]));
      view.tx.sort((a,b) => b[0].localeCompare(a[0]));
      if (route() === 'money' || route() === 'home') render();
    } catch(error){ say(error.message); }
  },
  async saveTransaction(date,label,amount){
    const signature = JSON.stringify([S.version,date,label,amount]);
    if (this.txPending?.signature !== signature) this.txPending = {signature,id:crypto.randomUUID()};
    const {id} = this.txPending;
    await this.request('transactions',{id,date,label,amount});
    this.txPending = null;
    globalThis.FINO_ANALYTICS?.event('transaction_saved');
    return id;
  },
  async filePayload(file){
    const encoded = await new Promise((accept,reject) => {
      const reader = new FileReader();
      reader.onload = () => accept(reader.result);
      reader.onerror = () => reject(new Error('파일을 읽지 못했어요.'));
      reader.readAsDataURL(file);
    });
    return {mime:file.type.split(';')[0],data:encoded.slice(encoded.indexOf(',')+1)};
  },
  // 음성은 숫자를 잘못 들을 수 있다. 자동으로 보내지 않고, 금액이 들렸으면 사용자가 맞다고 해야 보낼 수 있다.
  heard(button, text){
    const form = button.form, input = form?.elements.q, note = $('#pino-api-message');
    if (!input?.isConnected) return;
    input.value = text; input.focus(); input.dispatchEvent(new Event('input',{bubbles:true}));
    const found = VOICE.amounts(text), send = form.querySelector('button:last-child');
    send.disabled = found.length > 0;
    if (!note) return;
    note.innerHTML = found.length
      ? `금액을 <strong>${found.map(n => n.toLocaleString('ko-KR') + '원').join(', ')}</strong>으로 들었어요. 맞나요? <button type="button" class="soft" data-act="api-voice-yes">맞아요</button> <button type="button" class="soft" data-act="api-voice-no">다시 말할게요</button>`
      : '이렇게 들었어요. 맞는지 확인하고 보내기를 눌러 주세요.';
  },
  async record(button){
    if (this.speech){ this.speech.stop(); return; }
    if (this.recorder?.state === 'recording'){
      this.recorder.stop();
      return;
    }
    // 무료 경로: 브라우저 내장 음성 인식(서버·키 불필요). 없으면 녹음 후 서버 받아쓰기.
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (Recognition){
      const rec = this.speech = new Recognition();
      rec.lang = 'ko-KR'; rec.interimResults = false; rec.maxAlternatives = 1;
      button.classList.add('listening'); button.setAttribute('aria-label','듣는 중, 누르면 멈춰요');
      rec.onresult = event => this.heard(button, event.results[0][0].transcript.slice(0,200));
      rec.onerror = () => { const note = $('#pino-api-message'); if (note) note.textContent = '음성을 인식하지 못했어요. 텍스트로 입력해 주세요.'; };
      rec.onend = () => { this.speech = null; if (button.isConnected){ button.classList.remove('listening'); button.setAttribute('aria-label','음성 입력'); } };
      rec.start();
      return;
    }
    if (!this.status.serverVoice || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('이 환경에서는 텍스트로 질문해 주세요.');
    const stream = await navigator.mediaDevices.getUserMedia({audio:true});
    try {
      if (!button.isConnected) { stream.getTracks().forEach(track => track.stop()); return; }
      const mimeType = ['audio/webm','audio/mp4','audio/ogg'].find(type => MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw new Error('지원하는 녹음 형식이 없어요.');
      const recorder = this.recorder = new MediaRecorder(stream,{mimeType});
      const chunks = [];
      recorder.ondataavailable = event => chunks.push(event.data);
      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        this.recorder = null;
        button.classList.remove('listening'); button.setAttribute('aria-label','음성 입력');
        if (!button.isConnected) return;
        this.action(button, async () => {
          const {text} = await this.request('transcribe',await this.filePayload(new Blob(chunks,{type:mimeType})));
          this.heard(button, text);
        });
      };
      recorder.start();
      button.classList.add('listening'); button.setAttribute('aria-label','녹음 끝내기');
      setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); },12000);
    } catch(error){ stream.getTracks().forEach(track => track.stop()); throw error; }
  },
};

document.addEventListener('click',event => {
  const button = event.target.closest('[data-act^="api-"]');
  if (!button) return;
  const api = finoApi;
  const operations = {
    'api-google-login':async () => {
      const {url} = await api.request('google-login',{});
      globalThis.FINO_ANALYTICS?.startGoogleLogin();
      location.assign(url);
    },
    'api-calendar-connect':async () => { const {url} = await api.request('calendar/connect',{}); location.assign(url); },
    'api-calendar-disconnect':async () => {
      api.calendar = []; api.calendarLoaded = false;
      try { await api.request('calendar/disconnect',{}); }
      finally { api.status.calendarConnected = false; render(); }
    },
    'api-calendar-load':async () => {
      const {events} = await api.request('calendar/events');
      api.calendar = events; api.calendarLoaded = true; if (route() === 'settings') render();
    },
    'api-calendar-use':() => {
      const item = api.calendar[Number(button.dataset.id)];
      if (!item || S.mode !== 'manual' || !['none','dismissed','settled'].includes(S.event.status)) return;
      S.event = {status:'none',name:item.title.slice(0,40),date:item.date,amount:0,saveCut:0,actual:null,delta:0};
      startFlow('event');
    },
    'api-logout':async () => {
      await api.request('logout',{});
      api.status.signedIn = false; api.status.calendarConnected = false;
      api.calendar = []; api.calendarLoaded = false; api.txPending = null;
      S = seed(); O.step = 0; render();
    },
    'api-voice':() => api.record(button),
    'api-voice-yes':() => { const f = $('#composer'); f.querySelector('button:last-child').disabled = false; $('#pino-api-message').textContent = '확인했어요. 보내기를 눌러 주세요.'; },
    'api-voice-no':() => { const f = $('#composer'); f.elements.q.value = ''; f.querySelector('button:last-child').disabled = false; $('#pino-api-message').textContent = '다시 말하거나 직접 입력해 주세요.'; },
    'api-read-answer':() => {
      const message = S.chat[Number(button.dataset.id)];
      if (!message || !window.speechSynthesis) throw new Error('이 환경에서는 화면에서 답변을 읽어 주세요.');
      const speech = new SpeechSynthesisUtterance(VOICE.speakable(message.text,!!message.ui || !!message.advice));
      VOICE.pinoVoice(speech,speechSynthesis.getVoices());
      speechSynthesis.cancel(); speechSynthesis.speak(speech);
    },
    'api-price':async () => {
      const file = $('#photo')?.files[0] || api.photo;
      if (!file || file.size > 5_000_000) throw new Error('5MB 이하 상품 이미지를 선택해 주세요.');
      const view = S, input = $('#price');
      const result = await api.request('price',await api.filePayload(file));
      if (!input?.isConnected || S !== view) return;
      if (result.price === null) throw new Error('가격을 읽지 못했어요. 직접 입력해 주세요.');
      input.value = result.price;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      $('#pino-api-message').textContent = '이미지에서 읽은 가격이에요. 실제 가격을 확인해 주세요.';
    },
  };
  if (operations[button.dataset.act]) api.action(button,operations[button.dataset.act]);
});
addEventListener('hashchange',() => {
  if (finoApi.recorder?.state === 'recording') finoApi.recorder.stop();
  window.speechSynthesis?.cancel();
});
finoApi.init();
