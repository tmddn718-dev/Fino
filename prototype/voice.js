/* 음성 출력 요약: 화면 답변을 그대로 읽지 않고, 금액이 든 문장은 빼고 짧게 읽는다.
   금액·승인은 화면에서만 확인한다(음성으로는 승인할 수 없다). 서버·브라우저 공용. */
(function (root) {
  const AMOUNT = /\d[\d,]{3,}/;       // 4자리 이상 숫자 = 금액으로 본다
  const NOTICE = '자세한 금액은 화면에서 확인해 주세요.';
  function speakable(text, hasCard = false, max = 2) {
    const all = String(text).replace(/[*_#`<>]/g, '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?。])\s+/).filter(Boolean);
    const safe = all.filter(s => !AMOUNT.test(s) && !amounts(s).length);
    let spoken = '';
    for (const s of safe.slice(0, max)) if ((spoken + ' ' + s).trim().length <= 140) spoken = (spoken + ' ' + s).trim();
    return [spoken, hasCard || safe.length < all.length || !spoken ? NOTICE : ''].filter(Boolean).join(' ');
  }
  // 음성 인식은 숫자를 잘못 들을 수 있다. 받아쓴 글에서 금액을 뽑아 사용자가 직접 확인하게 한다.
  const D = {일:1, 이:2, 삼:3, 사:4, 오:5, 육:6, 칠:7, 팔:8, 구:9}, U = {십:10, 백:100, 천:1000};
  function korean(str) {
    let total = 0, digit = 0;
    for (const c of str) { if (D[c]) digit = D[c]; else { total += (digit || 1) * U[c]; digit = 0; } }
    return total + digit;
  }
  const number = '(?:\\d[\\d,]*(?:\\.\\d+)?[십백천]?|[일이삼사오육칠팔구십백천]+)';
  const money = new RegExp(`(${number})\\s*(만(?:\\s*(${number})\\s*원|\\s*원)?|원)`, 'g');
  const part = s => /^\d/.test(s) ? Number(s.replace(/[,십백천]/g,'')) * (U[s.at(-1)] || 1) : korean(s);
  function moneyMatches(text) {
    const source = String(text);
    return Array.from(source.matchAll(money)).flatMap(match => {
      const [raw, head, unit, tail] = match;
      const base = part(head);
      // '이 일만'처럼 단위 기호 없이 이어지는 보통 단어는 금액으로 취급하지 않는다.
      if (unit === '만' && !/^\d/.test(head) && base < 10 && source.trim() !== raw) return [];
      const value = unit.startsWith('만') ? Math.round(base * 10000) + (tail ? part(tail) : 0) : base;
      return Number.isSafeInteger(value) && value > 0 ? [{raw,value}] : [];
    });
  }
  const amounts = text => [...new Set(moneyMatches(text).map(match => match.value))];
  const bareAmount = text => Number(String(text).trim().match(/^([0-9][0-9,]{3,11})[.!?]?$/)?.[1].replace(/,/g,'')) || null;
  // 피노 목소리: 동글동글하고 귀엽게 — 한국어 여성 보이스를 고르고, 높은 음과 살짝 느린 속도로 또박또박 읽는다.
  // (보이스 목록은 기기마다 달라, 맞는 보이스가 없으면 기기 기본 한국어 보이스에 같은 음높이만 적용한다.)
  const PINO_VOICE = {lang: 'ko-KR', pitch: 1.45, rate: 0.95, volume: 1};
  const FEMALE = /yuna|유나|sun-?hi|선히|heami|혜미|google.*(한국|korean)|korean.*female/i;
  function pinoVoice(utterance, voices = []) {
    Object.assign(utterance, PINO_VOICE);
    const ko = voices.filter(v => /^ko([-_]|$)/i.test(v.lang));
    const pick = ko.find(v => FEMALE.test(v.name)) || ko[0];
    if (pick) utterance.voice = pick;
    return utterance;
  }
  const api = {speakable, amounts, moneyMatches, bareAmount, pinoVoice, PINO_VOICE, NOTICE};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VOICE = api;
})(globalThis);
