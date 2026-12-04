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
  // 지원: 15000원 · 15,000원 · 만오천 원 · 만 오천원 · 1만 5천 원 · 1.5만 원 · 십팔만 원 · 18만원 · 2만 원 정도(approx) · 2~3만 원(range).
  const HAN = '일이삼사오육칠팔구십백천만', D = {일:1, 이:2, 삼:3, 사:4, 오:5, 육:6, 칠:7, 팔:8, 구:9}, U = {십:10, 백:100, 천:1000};
  const N = '\\d[\\d,]*(?:\\.\\d+)?';
  const SPAN = new RegExp(`(?:${N}|[${HAN}])(?:\\s?(?:${N}|[${HAN}]))*\\s?(원)?(?!하|래|룸|칙|정|고|본|두)`, 'g');
  const RANGE = new RegExp(`(${N})\\s*(만|천|백)?\\s*(?:원)?\\s*(?:~|∼|–|-|에서|부터)\\s*(${N})\\s*(만|천|백)\\s*원?`, 'g');
  const UNIT = {만:10000, 천:1000, 백:100};
  const APPROX = /^\s*(?:정도|쯤|가량|내외|안팎|남짓|이하|이내|넘게|안에서)/;
  function parseSpan(span) {            // '만오천' '1.5만' '십팔만' → 숫자, 해석 못 하면 null
    let total = 0, sec = 0, cur = null;
    for (const t of span.match(new RegExp(`${N}|[${HAN}]`, 'g')) || []) {
      if (/^\d/.test(t)) cur = parseFloat(t.replace(/,/g, ''));
      else if (D[t]) cur = D[t];
      else if (U[t]) { sec += (cur ?? 1) * U[t]; cur = null; }
      else { total += ((sec + (cur ?? 0)) || 1) * 10000; sec = 0; cur = null; }
    }
    const v = Math.round(total + sec + (cur ?? 0));
    return Number.isSafeInteger(v) && v > 0 ? v : null;
  }
  function moneyMatches(text) {
    const source = String(text), out = [], taken = [];
    for (const m of source.matchAll(RANGE)) {
      const u2 = UNIT[m[4]], u1 = m[2] ? UNIT[m[2]] : u2;
      const lo = Math.round(parseFloat(m[1].replace(/,/g, '')) * u1), hi = Math.round(parseFloat(m[3].replace(/,/g, '')) * u2);
      if (lo > 0 && hi > lo) { out.push({raw: m[0], index: m.index, value: hi, min: lo, max: hi, range: true, approx: true}); taken.push([m.index, m.index + m[0].length]); }
    }
    for (const m of source.matchAll(SPAN)) {
      const [raw, won] = m, end = m.index + raw.length;
      if (taken.some(([a, b]) => m.index < b && end > a)) continue;
      const body = raw.replace(/\s?원$/, ''), hasDigit = /\d/.test(body), hasUnit = /[십백천만]/.test(body);
      // 숫자 없이 한글만이면 단위(십·백·천·만)와 '원'이 있어야 금액이다('구원'·'사원'·'이 일만' 같은 말을 거른다).
      if (!won && !(hasDigit && /[만천백]$/.test(body))) continue;
      if (!hasDigit && !hasUnit) continue;
      const value = parseSpan(body);
      if (value === null) continue;
      out.push({raw: raw.trim(), index: m.index, value, min: value, max: value, range: false, approx: APPROX.test(source.slice(end))});
    }
    return out.sort((a, b) => a.index - b.index);
  }
  const amounts = text => [...new Set(moneyMatches(text).flatMap(m => m.range ? [m.min, m.max] : [m.value]))];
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
