// node prototype/nlu.test.js — 한국어 금액 인식과 의도·정보 추출 검증
const assert = require('assert/strict');
const V = require('./voice.js');
const N = require('./nlu.js');
const today = '2026-12-04';
const one = (q, ctx = {}) => N.understand(q, {today, ...ctx});
const kind = (q, ctx) => one(q, ctx).map(p => p.type);

// ---- 금액: 요청서 표
const money = (t, i = 0) => V.moneyMatches(t)[i];
for (const [t, v] of [['15000원', 15000], ['15,000원', 15000], ['만오천 원', 15000], ['만 오천원', 15000], ['1만 5천 원', 15000],
  ['1.5만 원', 15000], ['십팔만 원', 180000], ['18만원', 180000], ['5천 원', 5000], ['만 원', 10000], ['2천5백원', 2500]]) {
  assert.equal(money(t)?.value, v, t);
}
assert.equal(money('2만 원 정도').value, 20000);
assert.equal(money('2만 원 정도').approx, true);          // 예상 금액은 표시해 둔다
const r = money('2~3만 원');
assert.deepEqual([r.range, r.min, r.max], [true, 20000, 30000]);   // 범위를 한 금액으로 합치지 않는다
assert.deepEqual(V.amounts('2~3만 원'), [20000, 30000]);
// 금액이 아닌 말은 거른다
for (const t of ['구원', '사원', '삼 일 전', '12월 25일', '그만 원하는', '이 일만 해 주세요.']) assert.deepEqual(V.moneyMatches(t), [], t);

// ---- 소비 상담: 같은 뜻의 여러 표현(질문 순서·말투·띄어쓰기가 달라도)
const consult = [
  ['나 오늘 저녁 마라탕 15,000원짜리 사 먹어도 될까?', 15000, '마라탕'],
  ['마라탕 만오천 원 먹어도 돼?', 15000, '마라탕'],
  ['오늘 저녁 1.5만 원 써도 괜찮아?', 15000, ''],
  ['저녁에 만오천 원 써도 괜찮겠지?', 15000, ''],
  ['오늘 배달 음식에 1만 5천 원 쓰려고 해.', 15000, '배달 음식'],
  ['18만 원짜리 운동화 사고 싶은데 어떻게 생각해?', 180000, '운동화'],
  ['십팔만원 운동화 살까', 180000, '운동화'],
  ['오늘 친구랑 밥 먹는데 3만 원 정도 써도 괜찮을까?', 30000, '친구 밥'],
  ['커피 5천원 마셔도 돼?', 5000, '커피'],
  ['점심으로 만이천원짜리 국밥 먹어도 되나', 12000, '국밥'],
  ['치킨 이만원 시켜 먹어도 괜찮을까', 20000, '치킨'],
];
for (const [q, price, item] of consult) {
  const [p] = one(q);
  assert.deepEqual([p.type, p.money?.value, p.item], ['consult', price, item], q);
  assert.equal(p.hypothetical, true, q);                   // 상담은 실제 지출이 아니다
}
// 금액·상품이 빠지면 빠진 채로 둔다(되묻는 건 앱의 몫)
let [p] = one('오늘 치킨 먹어도 돼?'); assert.deepEqual([p.type, p.item, p.money], ['consult', '치킨', null]);
[p] = one('마라탕 시켜 먹을까 고민 중이야.'); assert.deepEqual([p.type, p.item, p.money], ['consult', '마라탕', null]);
[p] = one('이번 달에 옷 하나 사도 돼?'); assert.deepEqual([p.type, p.item, p.money, p.category], ['consult', '옷', null, 'shopping']);
[p] = one('나 이 정도는 써도 되지?'); assert.deepEqual([p.type, p.item, p.money], ['consult', '', null]);
[p] = one('2~3만 원 정도 써도 돼?'); assert.deepEqual([p.type, p.money.range, p.money.min, p.money.max], ['consult', true, 20000, 30000]);
[p] = one('다음 달에 여행 가는데 돈이 충분할까?'); assert.deepEqual([p.type, p.item, p.when], ['consult', '여행', 'later']);

// ---- 기록(이미 일어난 일): 상담과 구분
[p] = one('오늘 점심에 현금으로 만 원 썼어.'); assert.deepEqual([p.type, p.money.value, p.dir, p.date, p.item], ['record_spend', 10000, -1, today, '점심']);
[p] = one('어제 커피 5천원 썼어'); assert.deepEqual([p.type, p.money.value, p.date], ['record_spend', 5000, '2026-12-03']);
[p] = one('오늘 커피값 5천 원 기록해 줘'); assert.deepEqual([p.type, p.money.value, p.dir], ['record_spend', 5000, -1]);
[p] = one('오늘 알바비 10만 원 들어왔어'); assert.deepEqual([p.type, p.money.value, p.dir], ['record_income', 100000, 1]);
[p] = one('친구한테 밥값으로 3만 원 받았어.'); assert.deepEqual([p.type, p.money.value], ['record_transfer', 30000]);   // 수입인지 정산인지 되묻는다
assert.notEqual(kind('마라탕 15000원 썼어?')[0], 'record_spend');   // 물음표는 기록이 아니다

// ---- 조회·분석
[p] = one('이번 달 배달비 얼마야?'); assert.deepEqual([p.type, p.category, p.period], ['history', 'delivery', 'month']);
assert.equal(kind('이번 달 커피 얼마 썼어?')[0], 'history');
assert.equal(kind('요즘 나 돈 많이 써?')[0], 'habit');
assert.equal(kind('나 이번 주에 돈 많이 썼어?')[0], 'habit');
assert.equal(kind('나 지금 얼마 남았어?')[0], 'balance');
assert.equal(kind('월급날까지 얼마까지 쓸 수 있어?')[0], 'balance');
assert.equal(kind('피노야 안녕')[0], 'chitchat');
[p] = one('올영세일 시작하면 알려줘.'); assert.deepEqual([p.type, p.topic], ['alert', 'sale']);

// ---- 복합 질문: 둘 다 처리한다
const multi = one('이번 달 배달비 많이 썼어? 오늘 치킨 2만 원짜리 먹어도 될까?');
assert.deepEqual(multi.map(x => x.type), ['history', 'consult']);
assert.equal(multi[1].money.value, 20000);
// 앞 문장이 가격 없는 상담, 뒤 문장이 가격이면 하나로 합친다
const merged = one('운동화를 사고 싶어요. 가격은 18만 5천원이에요.');
assert.deepEqual(merged.map(x => [x.type, x.item, x.money.value]), [['consult', '운동화', 185000]]);

// ---- 대화 문맥: 직전 상품을 이어간다
const ctx = {item: '운동화'};
[p] = one('그럼 10만 원짜리는?', ctx); assert.deepEqual([p.type, p.item, p.money.value], ['consult', '운동화', 100000]);
[p] = one('10만 원', ctx); assert.deepEqual([p.type, p.item, p.money.value], ['consult', '운동화', 100000]);
[p] = one('다음 달에 사면?', ctx); assert.deepEqual([p.type, p.item], ['timing', '운동화']);
[p] = one('그럼 할인하면 알려줘.', ctx); assert.deepEqual([p.type, p.item, p.topic], ['alert', '운동화', 'price']);
assert.equal(kind('그럼 10만 원짜리는?')[0], 'other');      // 문맥이 없으면 이어받을 상품이 없다

// ---- 기존 화면 흐름으로 보낼 말은 건드리지 않는다
for (const q of ['생활비가 부족해지면 알려줘', '친구 결혼식 축의금 얼마 내야 해?', '여행 자금 목표를 만들고 싶어', '오늘 날씨 어때?']) assert.deepEqual(kind(q), ['other'], q);

// ---- LLM이 만든 JSON 검증: 모양이 틀리면 버린다
const ok = N.validate({intent: 'consult', item_name: '마라탕', amount: 15000, category: 'delivery', is_hypothetical: true});
assert.deepEqual([ok[0].type, ok[0].item, ok[0].money.value, ok[0].category], ['consult', '마라탕', 15000, 'delivery']);
assert.equal(N.validate({intent: 'transfer_money', amount: 100}), null);                 // 모르는 의도
assert.equal(N.validate({intent: 'consult', amount: '15000'}).at(0).money, null);        // 문자열 금액은 금액이 아니다
assert.equal(N.validate({intent: 'consult', amount: -5}).at(0).money, null);
assert.equal(N.validate({intent: 'consult', item_name: '<b>x</b>'})[0].item.includes('<'), false);
assert.equal(N.validate('hello'), null);
const rg = N.validate({intents: [{intent: 'consult', amount_min: 20000, amount_max: 30000}]})[0].money;
assert.deepEqual([rg.range, rg.min, rg.max], [true, 20000, 30000]);
console.log('nlu ok');
