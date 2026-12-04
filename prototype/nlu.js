/* 피노 자연어 이해(NLU): 한 문장 이상의 한국어 입력을 "의도 목록 + 구조화된 정보"로 바꾼다. 브라우저·서버 공용.
   금액은 voice.js 파서를 쓰고, 계산·판단은 하지 않는다(그건 앱의 금융 엔진 몫). 텍스트·음성·사진 설명이 모두 같은 함수를 지난다.
   LLM이 만든 JSON도 validate()로 같은 모양인지 검증한 뒤에만 쓴다. */
(function (root) {
  const V = root.VOICE ?? (typeof require === 'function' ? require('./voice.js') : null);

  // 소비 분류: 상품 이름이 아니라 "어떤 종류의 소비인가"만 가른다(내역 조회에서 기록 이름과 맞춰 볼 때도 쓴다).
  const CATEGORY = {
    delivery: /배달|배민|요기요|쿠팡이츠|치킨|피자|족발|마라탕|떡볶이|야식|족발|보쌈/,
    food: /밥|식사|점심|저녁|아침|회식|술|음식|간식|외식|식비|국밥|고기|라면|파스타|초밥|빵|디저트/,
    cafe: /커피|카페|라떼|음료|스벅|아메리카노/,
    shopping: /옷|신발|운동화|가방|쇼핑|화장품|옷|바지|코트|패딩|선물|가전|폰케이스/,
    transport: /택시|교통|버스|지하철|기름|주유|고속버스|기차/,
    leisure: /영화|여행|게임|콘서트|공연|숙소|항공|놀이공원|취미|운동/,
  };
  const categoryOf = text => Object.keys(CATEGORY).find(k => CATEGORY[k].test(text)) ?? null;

  const PERIOD = [
    [/오늘/, 'today'], [/어제/, 'yesterday'], [/이번\s*주/, 'week'], [/지난\s*주/, 'prev_week'],
    [/이번\s*달|이달/, 'month'], [/지난\s*달|저번\s*달/, 'prev_month'],
  ];
  const periodOf = text => PERIOD.find(([re]) => re.test(text))?.[1] ?? null;
  const LATER = /다음\s*(?:달|주)|월급날\s*(?:이후|뒤|후)|나중에|이번\s*주말|내일|모레|다음에/;

  const PERMISSION = /(?:어도|아도|해도|써도|사도|가도|먹어도|도)\s*(?:돼|되나|될까|되지|되겠|괜찮|좋을까|좋겠|무리)/;
  const WANT = /싶|고민|할까|살까|먹을까|쓸까|쓰려고|쓰려는|사려고|지를까|질러|시켜\s*먹|시킬까|어떻게\s*생각|가도\s*될|구매\s*(?:하고|할|하려)/;
  const SPENT = /(?:썼|샀|먹었|마셨|결제했|냈|지출했|나갔|긁었|질렀|보냈|줬|송금했)(?:어|다|네|음|ㅇ|$|요|지)/;
  const GOT = /(?:받았|들어왔|입금(?:됐|됨|이\s*됐)|벌었|생겼)(?:어|다|네|음|요)?/;
  const PEER = /친구|엄마|아빠|부모|동생|언니|누나|형|오빠|동료|지인|남친|여친|가족|더치|정산|밥값|엔빵|N빵/;
  const ALERT = /알려\s*줘|알려\s*주세요|알림|알려줄래|알려\s*줄래/;
  const SALE = /세일|할인|행사|이벤트|특가|가격\s*(?:이)?\s*(?:떨어|내려|내리)|떨어지면|내려가면|입고/;

  const STOP = /^(?:나|내가|저|제가|오늘|어제|내일|모레|이번|이번주|이번달|달|달에|주에|주말|저녁|점심|아침|밤|지금|혹시|그냥|이거|이걸|이건|그거|진짜|그럼|그러면|한|번|더|정도|쯤|에|에서|으로|로|짜리|하나|한|개|좀|또|근데|아|음|피노야|피노|오늘은|이번엔|다음|달에|다음달|월급날|전에|전|후에|후|그리고|이|그|저기|우리|같이|함께|현금|카드|계좌|체크카드|신용카드|써|돈)$/;

  // 한 입력을 문장 단위로 나눈다(복합 질문). 금액 속 점('1.5만')은 나누지 않는다.
  function sentences(text) {
    return String(text).split(/(?<=[?!？！])\s*|(?<=[가-힣a-z0-9\s])\.(?!\d)\s+|\s+그리고\s+/i).map(s => s.trim()).filter(s => s.length > 1);
  }

  function itemOf(text, money) {
    let t = text;
    for (const m of money) t = t.replace(m.raw, ' ');
    t = t.replace(/[?!.,~]/g, ' ');
    // 서술 부분(…써도, …사 먹어도, …시켜 먹을까, …가는데)부터 앞쪽만 본다.
    const cut = /(?:^|\s)(?:사\s*)?(?:먹|써|쓰|사|시켜|질러|지르|구매|결제|마시|썼|샀|냈|받았|들어왔|보냈|줬|기록|적어|추가|등록|살까|쓸까|갈까|볼까|할까|시킬까|지를까|입을까|마실까)|\S*도\s*(?:돼|되나|될까|되지|되겠|괜찮|좋을까|좋겠|무리)|\S*는데|\S*인데|\S*니까|\S*지만/.exec(t);
    if (cut) t = t.slice(0, cut.index);
    const josa = w => w.replace(/(?:을|를|은|는|이|가|에|도|랑|이랑|하고|으로|에서|이야|야|으로)$/u, m => w.length > m.length ? '' : m);
    const words = t.split(/\s+/).filter(w => w && !STOP.test(w)).map(josa).filter(w => w && !STOP.test(w));
    return words.slice(-2).join(' ').slice(0, 20);
  }

  const dateOf = (text, today) => {
    if (!today) return null;
    const shift = /어제/.test(text) ? -1 : /내일/.test(text) ? 1 : /모레/.test(text) ? 2 : 0;
    const d = new Date(Date.parse(today) + shift * 864e5);
    return d.toISOString().slice(0, 10);
  };

  // 한 문장 → 의도 하나. 어디에도 맞지 않으면 other(앱의 기존 처리나 서버 모델로 넘긴다).
  function understandOne(sentence, ctx = {}) {
    const text = sentence.trim(), money = V.moneyMatches(text);
    const first = money[0], has = money.length > 0;
    const base = {text, category: categoryOf(text), period: periodOf(text), money: first ? {value: first.value, min: first.min, max: first.max, range: first.range, approx: first.approx} : null, multiple: new Set(money.map(m => m.value)).size > 1};
    const isQuestion = /[?？]|까\s*$|야\s*$|니\s*$|나\s*$|지\s*$|어\s*$|돼\s*$/.test(text);
    const flow = /목표|모으|경조|결혼|축의|장례|조의/.test(text);

    if (!has && /^(?:피노야?[,\s]*)?(?:안녕|하이|헬로|반가워|고마워|감사|수고|잘\s?있어|ㅎㅇ|굿모닝)/.test(text)) return {...base, type: 'chitchat'};
    if (ALERT.test(text) && SALE.test(text)) return {...base, type: 'alert', item: itemOf(text.replace(SALE, ' ').replace(ALERT, ' ').replace(/시작(?:하면|되면|할\s*때)?|하면|되면|오면|하는|되는/g, ' '), money) || ctx.item || '', topic: /세일|행사|이벤트|특가/.test(text) ? 'sale' : 'price'};
    if (/(?:나중에|언젠가|찜|관심).*(?:사고\s*싶|담아|저장|등록)|위시/.test(text) && !has) return {...base, type: 'wishlist', item: ctx.item || itemOf(text, money)};

    if (has && !flow && /기록\s*해|적어\s*줘|추가\s*해|등록\s*해/.test(text)) {
      const inc = /받|입금|수입|벌/.test(text);
      return {...base, type: inc ? (PEER.test(text) ? 'record_transfer' : 'record_income') : 'record_spend', dir: inc ? 1 : -1, item: itemOf(text, money), date: dateOf(text, ctx.today)};
    }
    // 기록: 이미 일어난 일 + 금액. 질문형이면 기록이 아니다.
    if (has && !flow && !PERMISSION.test(text) && !WANT.test(text) && !/[?？]/.test(text)) {
      if (GOT.test(text)) return {...base, type: PEER.test(text) ? 'record_transfer' : 'record_income', dir: 1, item: itemOf(text, money), date: dateOf(text, ctx.today)};
      if (SPENT.test(text)) return {...base, type: 'record_spend', dir: -1, item: itemOf(text, money) || (text.match(/점심|저녁|아침|커피|택시|간식/)?.[0] ?? ''), date: dateOf(text, ctx.today)};
    }

    // 조회·분석(금액이 없고 묻는 말)
    if (!has && !flow && /얼마|몇\s*번|내역/.test(text) && /(?:썼|쓴|쓰고|나갔|지출|결제|들었|썼는지)/.test(text) && !PERMISSION.test(text)) return {...base, type: 'history'};
    if (!has && !flow && /(?:배달비|커피값|식비|교통비|쇼핑비|외식비)/.test(text) && /얼마|많/.test(text)) return {...base, type: 'history'};
    if (!has && !flow && !PERMISSION.test(text) && /(?:돈\s*(?:을\s*)?(?:많이|너무|좀|엄청|펑펑)?\s*(?:썼|쓰는|쓴|쓰고|써)|소비\s*(?:습관|패턴|흐름)|지출\s*(?:이\s*)?(?:많|늘|줄)|과소비)/.test(text)) return {...base, type: 'habit'};
    if (!has && !flow && !PERMISSION.test(text) && /(?:얼마\s*(?:남았|남아|쓸\s*수|까지\s*쓸|나\s*쓸)|남은\s*(?:돈|생활비)|잔액|쓸\s*수\s*있)/.test(text)) return {...base, type: 'balance'};

    // 소비·구매 상담: "…해도 돼?" "…하고 싶어" "…고민 중" 같은 허락·고민 표현, 또는 직전 상담에 이어 가격만 바꾼 말
    const consult = PERMISSION.test(text) || WANT.test(text) || /(?:써도|먹어도|사도)/.test(text);
    if (ctx.item && !consult && LATER.test(text) && /(?:사면|사도|하면|먹으면|가면|써도)/.test(text)) return {...base, type: 'timing', item: ctx.item};
    if (consult && !flow) {
      const trip = /여행/.test(text) && /충분|모자|돈이|괜찮/.test(text) && !has;
      return {...base, type: 'consult', item: itemOf(text, money) || (trip ? '여행' : '') || (/이 정도|이거|이걸/.test(text) ? (ctx.item || '') : ''), when: LATER.test(text) ? 'later' : 'now', hypothetical: true, trip};
    }
    if (has && !flow && ctx.item && text.replace(first.raw, '').replace(/[\s?!.]|그럼|그러면|그럼|짜리|는|은|이면|면|이야|야|이에요|예요|로|으로|라면|정도|쯤|원/g, '').length <= 4) {
      return {...base, type: 'consult', item: ctx.item, when: 'now', hypothetical: true, followup: true};
    }
    if (!has && !flow && /여행/.test(text) && /충분|모자|괜찮|될까/.test(text)) return {...base, type: 'consult', item: '여행', when: 'later', hypothetical: true, trip: true};
    return {...base, type: 'other'};
  }

  // 입력 → 의도 목록(최대 3개). ctx = {item, today}: 이전 상담의 상품, 오늘 날짜.
  function understand(input, ctx = {}) {
    const text = String(input ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!text) return [];
    const parts = sentences(text).slice(0, 3);
    const result = [];
    let carry = ctx;
    for (const part of (parts.length ? parts : [text])) {
      const one = understandOne(part, carry);
      // 앞 문장에서 정한 상품은 뒤 문장의 문맥으로 이어진다("배달비 많이 썼어? 오늘 치킨 2만 원 먹어도 돼?").
      if (one.type === 'consult' && one.item) carry = {...carry, item: one.item};
      result.push(one);
    }
    // 앞 문장이 가격 없는 상담이고 뒤 문장이 그 상품의 가격을 알려 주면 하나로 합친다("운동화 사고 싶어요. 가격은 18만 원이에요.").
    return result.filter((p, i) => !(p.type === 'consult' && !p.money && result.slice(i + 1).some(q => q.type === 'consult' && q.money)));
  }

  // LLM이 만든 의도 JSON 검증: 허용한 모양만 통과한다. 금액은 정수 원 단위, 문자열은 길이·문자 제한.
  const TYPES = ['consult', 'record_spend', 'record_income', 'record_transfer', 'history', 'habit', 'balance', 'alert', 'wishlist', 'chitchat', 'timing', 'other'];
  function validate(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const arr = Array.isArray(raw.intents) ? raw.intents : [raw];
    const out = [];
    for (const r of arr.slice(0, 3)) {
      if (!r || !TYPES.includes(r.intent ?? r.type)) continue;
      const num = v => Number.isSafeInteger(v) && v > 0 && v < 1e9 ? v : null;
      const amount = num(r.amount), min = num(r.amount_min), max = num(r.amount_max);
      const range = min !== null && max !== null && max > min;
      out.push({
        type: r.intent ?? r.type, text: '', item: typeof r.item_name === 'string' ? r.item_name.replace(/[<>\n]/g, ' ').trim().slice(0, 20) : '',
        category: Object.hasOwn(CATEGORY, r.category) ? r.category : null,
        period: ['today', 'yesterday', 'week', 'prev_week', 'month', 'prev_month'].includes(r.period) ? r.period : null,
        money: range ? {value: max, min, max, range: true, approx: true} : amount !== null ? {value: amount, min: amount, max: amount, range: false, approx: !!r.approx} : null,
        multiple: false, when: r.when === 'later' ? 'later' : 'now', hypothetical: !!r.is_hypothetical,
        dir: r.intent === 'record_spend' ? -1 : 1, date: /^\d{4}-\d{2}-\d{2}$/.test(r.spending_date ?? '') ? r.spending_date : null,
      });
    }
    return out.length ? out : null;
  }

  const api = {understand, understandOne, sentences, validate, categoryOf, CATEGORY, TYPES};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NLU = api;
})(globalThis);
