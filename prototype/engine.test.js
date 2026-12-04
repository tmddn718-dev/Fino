// node prototype/engine.test.js — index.html의 계산 엔진 검증
const assert = require('assert');
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/index.html', 'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const {available, availableOn, daily, eventPlan, balancedSaveCut, settle, monthsBetween, monthlyNeeded, spendingTrend, bestDeal} =
  new Function(src + 'return {available, availableOn, daily, eventPlan, balancedSaveCut, settle, monthsBetween, monthlyNeeded, spendingTrend, bestDeal};')();

const s = {cash:2830000, essentials:700000, protectedFund:1000000, savings:300000, irregular:50000, reserved:0};
assert.strictEqual(available(s), 780000);

// PRD §5.1 예시
assert.strictEqual(balancedSaveCut(s, 150000), 80000);
const p = eventPlan(s, 200000, 70000, 80000);
assert(p.valid);
assert.strictEqual(p.need, 150000);
assert.strictEqual(available(p.next), 710000);
assert.strictEqual(daily(710000, 18), 39444);
assert.strictEqual(p.next.savings, 220000);
assert.strictEqual(p.next.protectedFund, 1000000);

// 부족·경계
assert(!eventPlan(s, 200000, 0, 0).valid);
assert.strictEqual(eventPlan(s, 2000000, 780000, 300000).shortfall, 870000);
assert.strictEqual(eventPlan(s, 30000, 0, 0).next.irregular, 20000);
assert.strictEqual(daily(100, 0), null);
assert.strictEqual(daily(-1, 18), null);

// 정산: 예정 지출이 실제로 대체되고 중복 차감 없음
assert.strictEqual(available(settle(p.next, 200000, 200000, 0)), 710000);
assert.strictEqual(available(settle(p.next, 200000, 230000, 0)), 680000);
assert.strictEqual(available(settle(p.next, 200000, 230000, -30000)), 710000);
assert.strictEqual(available(settle(p.next, 200000, 180000, 20000)), 710000);
// 목표
assert.strictEqual(monthsBetween('2026-12', '2027-06'), 6);
assert.strictEqual(monthlyNeeded(2400000, 900000, 6), 250000);
assert.strictEqual(monthlyNeeded(1000000, 0, 3), 333334);
assert.strictEqual(monthlyNeeded(100, 200, 3), 0);
assert.strictEqual(monthlyNeeded(100, 0, 0), 100);

const compareSpending = (amount, date = '2026-12-26') => spendingTrend([
  ['2027-01-01','',-amount], [date,'',-amount],
  ['2026-12-25','',-500],
  ['2026-12-19','',-500], ['2026-12-18','',-9000], ['2026-12-23','',5000],
  ['2027-01-02','',-5000],
], '2027-01-01');
assert.deepStrictEqual(compareSpending(400), {change:'lower', recent:800, previous:1000});
assert.strictEqual(compareSpending(401).change, 'similar');
assert.strictEqual(compareSpending(599).change, 'similar');
assert.strictEqual(compareSpending(600).change, 'higher');
assert.strictEqual(compareSpending(600, '2027-01-01').change, 'insufficient');
assert.strictEqual(compareSpending(600, '12.26').change, 'insufficient');

// Run the actual render and guide handlers without a browser.
const vm = require('node:vm');
const elements = {
  nav: {}, main: {}, aside: {}, '#pino-widget': {}, '#sheet': {addEventListener() {}},
};
const handlers = {};
const location = {hash:'#home'};
let randomMotionTick;
const context = vm.createContext({
  document: {
    querySelector: key => elements[key],
    body: {classList: {toggle() {}}},
    addEventListener: (name, handler) => { handlers[name] = handler; },
  },
  addEventListener() {},
  setInterval(fn,ms) { if (fn.name === 'playIdlePinos'){ assert.equal(ms,3000); randomMotionTick = fn; } },
  clearInterval() {},
  location,
  VOICE: require('./voice.js'),
  NLU: require('./nlu.js'),
});
const app = html.match(/<script>([\s\S]*?)<\/script>/)[1];
vm.runInContext(src + app, context);
const poster = (top,size='md') => ({
  dataset:{}, style:{setProperty(){}}, classList:{contains:name=>name === 'pino-' + size},
  getBoundingClientRect:()=>({top,bottom:top+48,left:0,right:48,width:48,height:48}),
});
const visiblePino = poster(20), offscreenPino = poster(700), approvalPino = poster(100);
Object.assign(context,{innerWidth:320,innerHeight:600,matchMedia:()=>({matches:false})});
elements.main.querySelectorAll = () => [visiblePino,offscreenPino];
elements['#sheet'].querySelectorAll = () => [approvalPino];
randomMotionTick();
const initialMotion = visiblePino.dataset.idleMotion;
assert(initialMotion);
randomMotionTick();
assert.notEqual(visiblePino.dataset.idleMotion,initialMotion);
assert.equal(offscreenPino.dataset.idleMotion,undefined);
const latestMotion = visiblePino.dataset.idleMotion;
elements['#sheet'].open = true;
randomMotionTick();
assert(approvalPino.dataset.idleMotion);
assert.equal(visiblePino.dataset.idleMotion,latestMotion);
elements['#sheet'].open = false;
context.document.hidden = true;
randomMotionTick();
assert.equal(visiblePino.dataset.idleMotion,latestMotion);
context.document.hidden = false;
context.matchMedia = () => ({matches:true});
randomMotionTick();
assert.equal(visiblePino.dataset.idleMotion,latestMotion);
context.matchMedia = () => ({matches:false});
const widget = elements['#pino-widget'];
assert.match(elements.main.innerHTML, /class="pino-inline"[^>]*><img class="pino pino-md"[^>]*><span class="pino-inline-3d"/);
widget.innerHTML = vm.runInContext("pinoGuide('home')", context);   
assert.match(widget.innerHTML, /<details class="pino-guide">/);
assert.doesNotMatch(widget.innerHTML, /<details class="pino-guide" open>/);
assert.match(widget.innerHTML, /data-spending="lower" data-pino-color="#365DC9"/);
assert.match(widget.innerHTML, /최근 7일 49,200원 · 직전 7일 75,000원 · 가상 데이터/);
assert.match(widget.innerHTML, /다가오는 민지 결혼식 일정이 있어요. 예상 비용을 미리 계산해 볼까요\?/);
assert.match(widget.innerHTML, /data-act="start-event">예상 비용 확인하기/);
assert.match(widget.innerHTML, /class="pino-guide-chat" href="#ai">피노 AI 열기/);
vm.runInContext('render()', context);
assert.equal(widget.innerHTML, '');   // 홈은 '피노가 전하는 이야기' 섹션이 피노를 보여 주므로 플로팅 위젯은 숨긴다
assert.match(elements.main.innerHTML, /피노가 전하는 이야기[\s\S]*다가오는 민지 결혼식 일정이 있어요[\s\S]*예상 비용 확인하기/);
assert.doesNotMatch(elements.main.innerHTML, /pino-home-prompt|class="card ask"/);   // 대형 구매 배너는 없다
assert.match(elements.main.innerHTML, /남은 생활비/);
assert.match(elements.main.innerHTML, /어떻게 계산했나요\?/);
assert.match(elements.main.innerHTML, /다가오는 지출[\s\S]*민지 결혼식[\s\S]*확인 필요[\s\S]*12\.05 카드 대금[\s\S]*생활비에 반영됨/);
assert.doesNotMatch(elements.main.innerHTML, /내 결정 기록|미리 챙겨야 할 지출|다가오는 출금/);
assert.match(elements.main.innerHTML, /나의 목표[\s\S]*37\.5%[\s\S]*90만 원 \/ 240만 원/);
vm.runInContext("S.event.status='none'", context);
widget.innerHTML = vm.runInContext("pinoGuide('home')", context);
assert.match(widget.innerHTML, /사고 싶은 게 있나요\? 지금 사면 생활비가 얼마나 남을지 함께 알아봐요/);
assert.match(widget.innerHTML, /data-act="start-buy">피노에게 물어보기/);
assert.doesNotMatch(widget.innerHTML, /예상 비용 확인하기/);
// 말풍선: 목표 달성 > 예정 지출 > 소비 회고 순, 소비 회고는 실제로 안 돌아본 구매가 있을 때만
location.hash = '#home';
vm.runInContext("S.goals[0].actual = S.goals[0].target; render()", context);
assert.match(elements.main.innerHTML, /여행 저축 목표를 달성했어요! 다음 목표도 함께 계획해 볼까요\?/);
vm.runInContext("S.goals[0].actual = 900000; S.decisions = [{id:'d1',price:180000,spent:180000,mode:'now',before:420000,after:240000,at:'2026-12-01',rating:null}]; render()", context);
assert.match(elements.main.innerHTML, /지난번 고민했던 구매는 어떻게 결정했나요/);
assert.match(elements.main.innerHTML, /지난 소비 돌아보기[\s\S]*아직 돌아보지 않은 소비가 있어요\./);
location.hash = '#review'; vm.runInContext('render()', context);
assert.match(elements.main.innerHTML, /구매했어요/); assert.doesNotMatch(elements.main.innerHTML, /만족해요/);   // 구매 확인 전에는 만족도를 묻지 않는다
const click = act => handlers.click({target:{closest:() => ({tagName:'BUTTON', dataset:act})}, preventDefault() {}});
click({act:'rv-outcome', v:'bought'});
assert.match(elements.main.innerHTML, /만족해요/);
click({act:'rv-outcome', v:'skipped'});
assert.doesNotMatch(elements.main.innerHTML, /만족해요/);
click({act:'rv-outcome', v:'bought'}); click({act:'rv-rating', v:'ok'});
click({act:'rv-save', reflect:'1'});
assert.equal(vm.runInContext("S.decisions[0].rating + S.decisions[0].outcome", context), 'okbought');
location.hash = '#home'; vm.runInContext("S.event.status='none'; render()", context);
assert.doesNotMatch(elements.main.innerHTML, /지난 소비 돌아보기/);
// 신규 사용자(직접 입력, 기록 없음): 임의 잔액 없이 환영 화면과 기본 블루 피노
vm.runInContext("S.mode='manual'; S.tx=[]; S.goals=[]; S.money.cash=0; render()", context);
assert.match(elements.main.innerHTML, /월급날까지 얼마를 쓸 수 있을까요\?[\s\S]*href="#edit">내 생활비 설정하기/);
assert.doesNotMatch(elements.main.innerHTML, /class="money"/);
assert.match(elements.main.innerHTML, /안녕하세요! 저는 피노예요/);
assert.match(elements.main.innerHTML, /data-pino-color="#365DC9"/);
vm.runInContext("S = seed(); S.event.status='none'", context);
location.hash = '#tasks';
vm.runInContext('render()', context);
assert.match(elements.main.innerHTML, /class="btn tk-add" href="#newtask">[\s\S]*일 맡기기<\/span><\/a>/);
assert.equal(widget.innerHTML, '');
location.hash = '#newtask';
vm.runInContext('render()', context);
assert.strictEqual(widget.innerHTML,'');
location.hash = '#money';
vm.runInContext('S.prefs.pinoWidget=false; render()', context);
assert.strictEqual(widget.innerHTML,'');
vm.runInContext('S.prefs.pinoWidget=true; render()', context);
assert.match(widget.innerHTML, /href="#goal">저축 목표 보기/);
handlers.click({target: {closest: () => ({tagName:'A', dataset:{act:'reset-flow'}})}, preventDefault() {}});
assert.strictEqual(location.hash, 'ai');
location.hash = '#ai';
vm.runInContext('render()', context);
const startHtml = elements.main.innerHTML;
assert.match(startHtml, /지금 사면 생활비가 얼마나 남을까요\?[\s\S]*사고 싶은 물건과 가격을 알려 주세요/);
assert.match(startHtml, /새 운동화를 사고 싶어[\s\S]*월급날까지 얼마까지 쓸 수 있어\?[\s\S]*최근 소비 흐름을 알려줘/);
assert.match(startHtml, /placeholder="피노에게 물어보세요"/);
assert.match(startHtml, /aria-label="피노의 기억"|^(?![\s\S]*피노의 기억)/);   // 서버 미연결이면 기억 버튼 자체가 없다
assert.match(elements.main.innerHTML, /소비 흐름 · 지출 감소/);
assert.strictEqual(widget.innerHTML,'');
vm.runInContext(`
  S.mode = 'manual';
  const recordedDate = day => new Date(Date.now() - day * 86400000).toLocaleDateString('sv-SE');
  S.tx = [[recordedDate(1),'점심',-5000], [recordedDate(8),'간식',-5000], [recordedDate(9),'점심',-5000]];
  render();
`, context);
assert.match(elements.main.innerHTML, /소비 흐름 · 비교할 지출 기록 부족/);
vm.runInContext(`
  FORMS['tx-form'](new Map([['date',spendingDate()],['name','저녁'],['amount','8000'],['dir','-1']]));
  render();
`, context);
assert.strictEqual(location.hash, 'money');
widget.innerHTML = vm.runInContext("pinoGuide('home')", context);
assert.match(widget.innerHTML, /data-spending="higher" data-pino-color="#365DC9"/);
assert.match(widget.innerHTML, /최근 7일 13,000원 · 직전 7일 10,000원 · 직접 입력/);
vm.runInContext('S=seed();', context);


// ---- 피노 AI 상담: 기능 안내 대신 피노가 직접 판단한다
vm.runInContext("globalThis.URL = {createObjectURL:() => 'blob:test'}", context);
const run = code => vm.runInContext(code, context);
const compose = q => run(`FORMS.composer(new Map([['q',${JSON.stringify(q)}]]), null)`).catch(e => { console.error(e); process.exit(1); });
location.hash = '#ai';
run("S = seed(); S.event.status = 'none'; S.chat = []; render()");
compose('18만 원짜리 운동화 사도 될까?');
const adviceHtml = elements.main.innerHTML;
assert.strictEqual(run('S.flow'), null);
assert.doesNotMatch(adviceHtml, /화면으로 안내할게요|구매 전후 예산을 비교하는/);
assert.match(adviceHtml, /조금 더 고민해 보는 걸 추천해요/);                  // 240,000원 / 18일 = 13,333원 < 체험용 기준 20,000원
assert.match(adviceHtml, /사면 하루 생활비가 기준보다 줄어들어요\./);          // 결론 + 이유 1~2문장
assert.match(adviceHtml, /adv-head[\s\S]*>피노<\/strong>/);                    // 캐릭터·이름은 답변 상단
assert.match(adviceHtml, /adv-big">13,333원/); assert.match(adviceHtml, /구매 후 남는 생활비<\/dt><dd>240,000원/);
assert.match(adviceHtml, /하루 생활비 기준보다 6,667원 부족해요/); assert.match(adviceHtml, /cmp-base/);
assert.match(adviceHtml, /피노가 이렇게 생각한 이유/);
assert.doesNotMatch(adviceHtml, /type="range"|adv-list/);                      // 가격 조정은 요청할 때만
assert.match(adviceHtml, /data-act="adv-compare"/);
assert.match(run("speechOf(S.chat.at(-1))"), /^조금 더 고민해 보는 걸 추천해요\. 사면 하루 생활비가 기준보다 줄어들어요\./);
assert.doesNotMatch(run("speechOf(S.chat.at(-1))"), /\d{4}/);                  // 음성에는 금액을 넣지 않는다
run("ACTS['adv-compare']()");
assert.match(elements.main.innerHTML, /type="range"/);
assert.match(elements.main.innerHTML, /가격 직접 입력 \(원\)[\s\S]*type="number"[\s\S]*비교하기/);
const priceSlider = {valueAsNumber:120001, max:420000, setAttribute() {}};
const priceDetails = {open:true};
const priceNodes = {
  '#adv-price':priceSlider, '#adv-price-exact':{}, '#adv-price-out':{},
  '.adv-dyn':{querySelector:() => priceDetails}, '[data-act=adv-plan]':{},
};
const priceBox = {querySelector:selector => priceNodes[selector]};
Object.assign(context,{priceBox});
run("FORMS['adv-price-form'](new Map([['price','485500']]), {closest:() => priceBox})");
assert.equal(run('S.chat.at(-1).advice.price'), 485500);
assert.equal(priceSlider.value, 485500);
assert.ok(priceSlider.max >= 485500);
assert.equal(priceNodes['[data-act=adv-plan]'].disabled, true);
assert.match(priceNodes['.adv-dyn'].innerHTML, /65,500원 부족/);
run("FORMS['adv-price-form'](new Map([['price','']]), {closest:() => priceBox})");
assert.equal(run('S.chat.at(-1).advice.price'), 485500);
handlers.input({target:{...priceSlider, matches:() => true, closest:() => priceBox}});
assert.equal(priceNodes['#adv-price-exact'].value, 120001);
assert.equal(priceNodes['#adv-price-out'].value, '120,001원');
assert.equal(priceNodes['[data-act=adv-plan]'].disabled, false);
assert.equal(priceDetails.open, true);
run("ACTS['adv-compare']()");
assert.match(adviceHtml, /data-act="adv-plan"/); assert.doesNotMatch(adviceHtml, /data-act="adv-plan" disabled/);
assert.doesNotMatch(adviceHtml, /name="price"/);                              // 입력 폼을 다시 요구하지 않는다
assert.doesNotMatch(adviceHtml, /구매 계획에 추가할까요/);                    // 상담만 했으면 승인을 요구하지 않는다
// 판단: 금액별로 달라지고, 구매 후 잔액이 0원 이상이어도 하루 기준이 무너지면 괜찮다고 하지 않는다
assert.deepEqual(['60000','150000','500000'].map(p => run(`adviceFacts(${p},'운동화').verdict`)), ['ok','think','later']);
assert.match(run("adviceText(adviceFacts(500000,'노트북'))"), /지금보다는 나중에 구매하는 걸 추천해요\. 구매하면 다음 월급날까지의 생활비가 80,000원 부족해져요/);
assert.match(run("adviceText(adviceFacts(60000,'양말'))"), /^지금 구매해도 괜찮아 보여요\./);
assert.match(run("adviceText(adviceFacts(60000,'양말'))"), /직접 정해 주세요\.$/);
// 예정 지출이 비용 미정이면 괜찮음 → 고민으로 낮추고 이유를 말한다
run("S.event.status = 'candidate'");
assert.strictEqual(run("adviceFacts(60000,'양말').verdict"), 'think');
assert.match(run("adviceText(adviceFacts(60000,'양말'))"), /민지 결혼식 비용은 아직 반영되지 않아서/);
run("S.event.status = 'none'");
// 개인화: 사용자가 남긴 기억만 쓴다
assert.doesNotMatch(run("adviceText(adviceFacts(60000,'운동화'))"), /이전에 "/);
run("S.memories = [{id:'m1', text:'운동화는 오래 쓸 수 있는 걸 사요'}]");
assert.match(run("adviceText(adviceFacts(60000,'운동화'))"), /이전에 "운동화는 오래 쓸 수 있는 걸 사요"라고 알려 주셨어요/);
assert.doesNotMatch(run("adviceText(adviceFacts(60000,'노트북'))"), /이전에 "/);
run("S.memories = undefined");
// 가격을 모르면 먼저 되묻고, 금액만 답해도 이어진다
run("S.chat = []; render()");
compose('이번 달에 여행 가도 괜찮을까?');
assert.match(run("S.chat.at(-1).text"), /^여행 비용은 얼마 정도로 생각하고 있나요\?/);
compose('15만 원');
assert.ok(run("!!S.chat.at(-1).advice") && run("S.chat.at(-1).advice.name") === '여행' && run("S.chat.at(-1).advice.price") === 150000);
// 생활비가 모자라면 계획 추가를 막고 가격 조정을 안내한다
run("S.chat = []"); compose('50만 원짜리 노트북 사도 될까?');
assert.match(elements.main.innerHTML, /data-act="adv-plan" disabled/);
assert.match(elements.main.innerHTML, /생활비가 모자라서 추가할 수 없어요/);
assert.match(elements.main.innerHTML, /구매하면 다음 월급날까지의 생활비가 80,000원 부족해져요/);
// 직접 입력 모드에 기록이 없으면 추정·한계를 숨기지 않는다
run("S.mode = 'manual'; S.tx = []; S.money.cash = 2000000; S.chat = []");
const manualText = run("adviceText(adviceFacts(100000,'가방'))");
assert.match(manualText, /소비 기록이 아직 없어서 평소 소비 습관은 반영하지 못했어요/);
assert.match(manualText, /하루 생활비 기준이 없어 남은 생활비 비율로 살펴봤어요/);
// 사진: 읽을 수 없으면 읽은 척하지 않고 상품과 금액을 되묻는다
run("S = seed(); S.chat = []; render()");
run("chatPhoto({type:'image/png', size:1000})");
assert.strictEqual(run("S.chat[0].who"), 'user'); assert.ok(run("S.chat[0].img"));
assert.match(run("S.chat.at(-1).text"), /사진 속 상품을 읽을 수 없어요/);
assert.deepEqual(run("S.askPrice"), {name:''});
// 입력 해석
run('S.askPrice = null');
assert.deepEqual(run("buyIntent('이번 주에 외식 한 번 더 해도 될까?')"), {price:null, name:'외식'});
assert.deepEqual(run("buyIntent('18만 원짜리 운동화 사도 될까?')"), {price:180000, name:'운동화'});
assert.strictEqual(run("buyIntent('오늘 날씨 어때?')"), null);
run('S = seed(); S.event.status = "none"');
compose('새 운동화를 사고 싶어');
assert.match(elements.main.innerHTML, /새 운동화 비용은 얼마 정도로 생각하고 있나요[\s\S]*비교용 가격[\s\S]*60,000원으로 비교하기/);
assert.strictEqual(run("buyIntent('이번 달에 10만 원 저축하고 싶어')"), null);
assert.strictEqual(run("buyIntent('10만 원이나 15만 원')?.multiple"), true);
compose('가격은 18만 5천 원이에요.');
assert.deepEqual(run('S.chat.at(-1).advice'), {name:'새 운동화', price:185000});
run("S = seed()");

let hold, stored, captured, clickSuppressed = false;
const positionStyles = new Map();
const classes = new Set();
const guide = {
  isConnected:true,open:false,
  classList:{add:key=>classes.add(key),remove:key=>classes.delete(key)},
  style:{setProperty:(key,value)=>positionStyles.set(key,value)},
  getClientRects:()=>[{}],querySelector:()=>summary,
};
const summary = {parentElement:guide,getBoundingClientRect:()=>({left:250,top:220,width:64,height:64}),
  setPointerCapture:id=>{captured=id;}};
const target = {closest:selector=>selector.includes('summary') ? summary : null};
Object.assign(context,{
  document:context.document,setTimeout:fn=>{hold=fn;return 1;},clearTimeout:()=>{hold=null;},
  getComputedStyle:()=>({getPropertyValue:key=>key==='--safe-bottom'?'34px':'0px'}),
  localStorage:{setItem:(_key,value)=>{stored=JSON.parse(value);}},
});
context.document.documentElement={clientWidth:320,clientHeight:600};
const press={button:0,isPrimary:true,pointerId:7,clientX:280,clientY:250,target};
handlers.pointerdown(press);
handlers.pointerup({...press,type:'pointerup'});
handlers.click({...press,detail:1,preventDefault:()=>{clickSuppressed=true;}});
assert.strictEqual(clickSuppressed,false);
handlers.pointerdown(press);
hold();
assert.strictEqual(captured,7);
handlers.pointermove({...press,clientX:-100,clientY:900});
handlers.pointerup({...press,type:'pointerup'});
assert.deepStrictEqual(stored,{x:0,y:1});
assert.strictEqual(positionStyles.get('--pino-x'),'12px');
assert.strictEqual(positionStyles.get('--pino-y'),'425px');
assert(!classes.has('pino-dragging'));
handlers.click({...press,detail:1,preventDefault:()=>{clickSuppressed=true;}});
assert.strictEqual(clickSuppressed,true);

const preview = {dataset: {}};
const caption = {};
elements['.pino-rig'] = preview;
elements['.pino-motion-caption'] = caption;
let reduced = false;
context.matchMedia = () => ({matches: reduced});
location.hash = '#pino-motions';
vm.runInContext('render()', context);
assert.strictEqual((elements.main.innerHTML.match(/data-act="pino-play"/g) || []).length, 9);
vm.runInContext("playPinoMotion('hop')", context);
assert.strictEqual(preview.dataset.motion, 'hop');
vm.runInContext('playPinoMotion()', context);
assert.strictEqual(preview.dataset.motion, undefined);
reduced = true;
vm.runInContext("playPinoMotion('guide')", context);
assert.strictEqual(preview.dataset.motion, undefined);
assert.match(caption.textContent, /모션 줄이기/);
elements['#pino-play-with-motion'] = {checked:true};
vm.runInContext("playPinoMotion('greet')", context);
assert.strictEqual(preview.dataset.motion, 'greet');
handlers.animationend({target:{matches: () => true, parentElement:preview}});
assert.strictEqual(preview.dataset.motion, undefined);

// A motion switch must keep the current rendered pose for its first frame.
const frames = new Map();
let frameId = 0;
let lastPose;
const gl = new Proxy({
  getShaderParameter: () => true,
  getProgramParameter: () => true,
  getUniformLocation: (_program, name) => name,
  uniform4f: (name, ...values) => { if (name === 'body') lastPose = values; },
}, {get: (target, key) => target[key] || (() => {})});
globalThis.requestAnimationFrame = fn => { frames.set(++frameId,fn); return frameId; };
globalThis.cancelAnimationFrame = id => frames.delete(id);
const {createPinoPlayer,createPinoStage} = require('./pino/pino-motion.js');
const tick = time => {
  const jobs = [...frames.values()];
  frames.clear();
  jobs.forEach(fn=>fn(time));
};
const stage = createPinoStage({getContext: () => gl, addEventListener() {}}, {});
stage.play('hop');
tick(100);
tick(797);
assert(lastPose[1] > 90, 'hop should reach its authored apex');
const airborne = lastPose;
stage.play('guide');
tick(815);
assert.deepStrictEqual(lastPose,airborne);
tick(1000);
assert.strictEqual(lastPose[1],0);
stage.stop();
assert.strictEqual(frames.size,0);

// The walk alternates swinging legs and holds the opposite contact target.
let gait;
const walker = createPinoPlayer(pose => { gait = pose; });
walker.play('walk');
tick(2000);
tick(2420);
assert(gait.leftLift > 30);
assert.strictEqual(gait.rightLift,0);
assert.strictEqual(gait.rightStep,0);
tick(2820);
assert(gait.rightLift > 30);
assert.strictEqual(gait.leftLift,0);
assert.strictEqual(gait.leftStep,-105);
walker.stop();

walker.play('springGreet');
tick(4000);
tick(4378);
assert(gait.leftLift>30 && gait.rightLift===0);
tick(5135);
assert(Math.abs(gait.y-.74)<.001);
tick(5510);
assert.strictEqual(gait.y,0);
assert(gait.squash<.88);
tick(6010);
assert(gait.right>110 && gait.y===0);
walker.stop();

walker.play('breathe');
tick(7000);
tick(8240);
assert.strictEqual(gait.breath,1);
assert.strictEqual(gait.bow,0);
assert.strictEqual(gait.squash,1);
walker.stop();
walker.play('nod');
tick(9000);
tick(9360);
assert.strictEqual(gait.bow,32);
assert.strictEqual(gait.breath,0);
assert.strictEqual(gait.leftLift+gait.rightLift,0);
walker.stop();

const img = {matches: () => true, dataset: {pinoFallback:'pino/assets/pino-v2-128.png'}, style: {}};
handlers.error({target: img});
assert.strictEqual(img.src, 'pino/assets/pino-v2-128.png');
handlers.error({target: img});
assert.strictEqual(img.style.visibility, 'hidden');
for (const width of [128, 480]) {
  for (const format of ['webp', 'png']) {
    assert(fs.statSync(`${__dirname}/pino/assets/pino-v2-${width}.${format}`).size > 0);
  }
}
// 날짜별 현금 흐름
const m0 = {cash:2470000, essentials:700000, protectedFund:1000000, savings:300000, irregular:50000, reserved:0};
const up = [{date:'2026-12-05', label:'카드', amount:-420000, reflected:true}, {date:'2026-12-10', label:'보험', amount:-100000, reflected:false}, {date:'2026-12-19', label:'급여', amount:3200000, reflected:false}];
assert.strictEqual(availableOn(m0, up, '2026-12-04').amount, 420000);   // 반영된 출금은 다시 빼지 않음
assert.strictEqual(availableOn(m0, up, '2026-12-10').amount, 320000);   // 반영 안 된 확정 출금은 차감
assert.strictEqual(availableOn(m0, up, '2026-12-25').amount, 320000);   // 예상 급여는 더하지 않음
assert.strictEqual(availableOn({...m0, cash:900000}, up, '2026-12-10').amount, 0); // 음수는 0

elements['#sheet'].showModal = elements['#sheet'].close = () => {};
// ---- 맡긴 일: 혜택 중심 화면, 실제 계산 결과, 중복 방지, 자연어·A2UI 제안
run("S = seed(); S.event.status = 'none'");
location.hash = '#tasks'; run('render()');
let th = elements.main.innerHTML;
assert.match(th, /제가 어떤 일을 챙기는지 살펴보세요\.[\s\S]*생활비부터 예정된 지출까지 챙겨드려요\./);
assert.match(th, /가상 금융 정보로 체험 중[\s\S]*자동 관리 안내/);
assert.match(th, /<h2>맡긴 일<\/h2>[\s\S]*생활비 챙기기[\s\S]*하루 23,333원 사용 가능[\s\S]*예정된 지출 챙기기[\s\S]*피노에게 더 맡겨보세요[\s\S]*피노가 챙겨준 기록/);
assert.match(th, /캘린더 연결이 필요해요\.[\s\S]*href="#settings">캘린더 연결하기 ›/);
assert.match(th, /저축 목표 챙기기[\s\S]*목표 달성이 어려워지기 전에 알려드려요\.[\s\S]*소비 습관 챙기기[\s\S]*평소보다 많이 쓸 때 알려드려요\./);
assert.doesNotMatch(th, /확인이 필요해요<|캘린더 일정 변경 확인|급여 주기 생활비 점검|관리 내용 보기|실행 이력|금융 정보를 확인하고 알려드려요/);
assert.strictEqual((th.match(/class="tk-offer"/g) || []).length, 2);              // 추천은 최대 2개
assert.strictEqual((th.match(/class="tk-rec"/g) || []).length, 1);                // 기록은 최근 1개
assert.doesNotMatch(th, /피노에게 일 맡기기<\/a>/);                                // 하단 중복 CTA 없음
assert.match(th, /체험 기록/);
// 신규 사용자: 맡긴 일이 없으면 핵심 카피, 관리 중인 척하지 않는다
run("S.mode = 'manual'; S.tasks = []; S.records = []; render()");
th = elements.main.innerHTML;
assert.match(th, /깜빡하기 쉬운 지출, 제가 챙겨드릴게요\.[\s\S]*자동 관리 연결 전/);
assert.doesNotMatch(th, /오늘도 맡겨주신 일을 챙겼어요|피노가 챙겨준 기록|가상 금융 정보로 체험 중|<h2>맡긴 일<\/h2>/);
assert.match(th, /피노에게 더 맡겨보세요/);
run("S = seed(); S.mode = 'manual'; S.tasks = [S.tasks[0]]; S.records = []; render()");
assert.doesNotMatch(elements.main.innerHTML, /오늘도 맡겨주신 일을 챙겼어요/);
run("runTask(S.tasks[0]); render()");
assert.match(elements.main.innerHTML, /오늘도 맡겨주신 일을 챙겼어요![\s\S]*실제 기록/);
run("S.records[0].tone = 'warn'; render()");
assert.match(elements.main.innerHTML, /같이 확인해 볼 일이 있어요\./);
run("S.tasks[0].state = 'paused'; render()");
assert.match(elements.main.innerHTML, /맡긴 일을 잠시 쉬고 있어요\./);
// 실제 계산 결과로만 문구를 만든다
run("S = seed(); S.event.status='none'");
const check = k => run(`checkTask({kind:'${k}'})`);
assert.deepEqual([check('living').tone, check('living').body], ['ok', '현재 설정한 생활비 기준이라면 월급날까지 생활비를 유지할 수 있어요.']);
run("S.money.cash = 1000000");
assert.strictEqual(check('living').tone, 'warn');
assert.doesNotMatch(check('living').body, /유지할 수 있어요/);                       // 조건이 안 맞으면 안심 문구를 쓰지 않는다
run("S.money.cash = 2470000; S.mode='manual'; S.money.cash = 0");
assert.strictEqual(check('living').tone, 'none');                                  // 데이터 부족은 성공과 구분
run("S = seed(); S.cal = 'expired'");
assert.strictEqual(check('upcoming').tone, 'err');
run("S.cal = 'connected'; S.event.status = 'candidate'");
assert.strictEqual(check('upcoming').tone, 'warn');
assert.match(check('bill').title, /4일 뒤 카드 대금 380,000원/);
// 맡기기: 승인 후에만 생성, 같은 일은 중복 생성 안 됨
run("S = seed(); S.event.status='none'; S.tasks = []; S.records = []");
location.hash = '#newtask?kind=spike'; run('render()');
assert.match(elements.main.innerHTML, /소비 습관 챙기기[\s\S]*평소보다 돈을 많이 쓰고 있지는[\s\S]*<legend>01\. 알림 받기<\/legend>[\s\S]*for="t-notify">언제 알려드릴까요\?[\s\S]*for="t-via">어떻게 알려드릴까요\?[\s\S]*<legend>02\. 챙겨드릴 일정<\/legend>[\s\S]*for="t-every">얼마나 자주 확인할까요\?[\s\S]*for="t-until">언제까지 챙겨드릴까요\?[\s\S]*<legend>03\. 피노가 확인할 정보<\/legend>[\s\S]*아직 자동 확인이 연결되지 않았어요|현재는 체험 모드예요/);
run("FORMS['task-form'](new Map([['kind','spike'],['every','매일'],['until','2026-12-31'],['notify','지출이 늘어났을 때'],['via','앱 안 알림']]))");
assert.strictEqual(run('S.tasks.length'), 0);                                      // 시트에서 동의하기 전에는 시작하지 않는다
run("S.approval.run()");
assert.strictEqual(run('S.tasks.length + ":" + S.records.length'), '1:1');          // 동의 후 한 번 실제 확인
run("FORMS['task-form'](new Map([['kind','spike'],['every','매일'],['until','2026-12-31'],['notify','지출이 늘어났을 때'],['via','앱 안 알림']]))");
run("S.approval = null");
assert.strictEqual(run('S.tasks.length'), 1);
// 자연어: 제안은 A2UI 검증을 통과하고, 맡길 수 없는 요청은 범위를 안내한다
const A2 = require('./a2ui.js'), offer = q => run(`taskOffer(${JSON.stringify(q)})`);
let o = offer('월급날 전에 생활비가 부족해질 것 같으면 알려줘');
assert.match(o.text, /좋아요! 남은 생활비를 살펴보고 하루에 쓸 수 있는 돈이 줄어들면 알려드릴게요\./);
assert.ok(A2.validate(o.ui).ok);
assert.deepEqual(o.ui.actions.map(a => a.label), ['확인 조건 보기', '괜찮아요']);
assert.match(offer('다음 달 월급 전에 송금해줘 알려줘').text, /송금·결제·가입은 지원하지 않아요/);
assert.strictEqual(offer('오늘 날씨 어때?'), null);
assert.match(offer('이번 달에는 조금 아껴야겠다').text, /남은 생활비/);
run("S.tasks.unshift({id:9, kind:'living', name:'생활비 부족하기 전에 알려주기', state:'active', runs:[]})");
assert.match(offer('생활비 부족하면 알려줘').text, /이미 맡겨 주셨어요/);           // 이미 맡긴 일은 다시 만들지 않는다
// 연결 해제·재연결과 일시 중지
run("S = seed(); S.event.status='none'; S.cal='connected'; S.tasks.forEach(t => { if (t.needsCal) t.state='active'; })");
run("ACTS['cal-off']= ACTS['cal-off']; globalThis.confirm = () => true; ACTS['cal-off']()");
assert.strictEqual(run("S.tasks.find(t => t.kind==='upcoming').state"), 'limited');
run("ACTS['cal-on']()");
assert.strictEqual(run("S.tasks.find(t => t.kind==='upcoming').state"), 'active');
assert.strictEqual(run("S.records[0].taskId"), 2);                                  // 다시 연결하면 바로 확인해 기록한다
run("S.sheetTest = taskDetail(S.tasks[0])");
const sh = run('S.sheetTest');
assert.match(sh, /이렇게 챙겨드려요[\s\S]*확인 일정[\s\S]*\(설정값\)[\s\S]*알려드릴 때[\s\S]*피노가 챙겨준 기록[\s\S]*지금 확인하기|다시 확인하기/);
assert.doesNotMatch(sh, /그만 맡기기|상세 실행 로그|확인할 범위|data-act="sheet-close">닫기</);   // 위험 동작·설정 6종은 기본 화면에 없다
assert.match(sh, /aria-label="닫기"/); assert.match(sh, /체험 모드 · 자동 확인 연결 전/); assert.doesNotMatch(sh, /챙기는 중|관리 중/);
assert.match(run("taskDetail(S.tasks[0], true)"), /피노가 확인하고 있어요[\s\S]*disabled/);
assert.match(run("S.tasks[0].state='paused'; const x = taskDetail(S.tasks[0]); S.tasks[0].state='active'; x"), /일시 중지[\s\S]*관리 다시 시작/);
location.hash = '';
const ns = run("location.hash='newtask?' + S.tasks[0].id; newTask()");
assert.match(ns, /생활비 챙기기[\s\S]*언제 알려드릴까요\?[\s\S]*얼마나 자주 확인할까요\?[\s\S]*언제까지 챙겨드릴까요\?[\s\S]*무엇을 확인하나요\?[\s\S]*어떤 정보를 사용하나요\?[\s\S]*변경 내용 확인하기[\s\S]*관리 일시 중지[\s\S]*그만 맡기기/);
const nt = run("location.hash='newtask'; newTask()");
assert.match(nt, /피노에게 일 맡기기[\s\S]*어떤 일을 챙겨드릴까요\?[\s\S]*맡길 수 있는 일[\s\S]*결제일 미리 챙기기[\s\S]*직접 요청하기[\s\S]*placeholder="예: 생활비가 부족하면 알려줘"[\s\S]*이미 맡긴 일[\s\S]*2개[\s\S]*체험 모드/);
assert.doesNotMatch(nt, /전하기<\/button>|이미 맡긴 일[\s\S]*생활비 부족하기 전에/);   // 예전 '전하기' 버튼·혼재 목록 없음
console.log('tasks ok');

run('S = seed(); O.step = 0');
assert.match(run('onboarding()'), /예시로 체험하기[\s\S]*내 정보로 시작하기/);
run("saveOnboardingDraft(new Map([['cash','600000'],['essentials','100000'],['protectedFund','0'],['savings','0'],['irregular','0'],['days','10']])); O.rules = []; finishOnboarding(true)");
assert.equal(run('available(S.money)'), 500000);
assert.equal(run("S.tx.length + ':' + S.tasks.length + ':' + S.upcoming.length + ':' + S.cal"), '0:0:0:off');
assert.match(run('onboarding()'), /홈으로 돌아가기/);
run('finishOnboarding(false)');
assert.equal(run('S.mode'), 'manual');

// 최저가: 이벤트 1개 + 카드 혜택 중복, 최소금액·기간·상한, 곧 시작하는 이벤트 기다리기
const D = [
  {type:'event', name:'a', from:'2026-12-01', to:'2026-12-14', pct:10, cap:30000, min:50000},
  {type:'event', name:'b', from:'2026-12-01', to:'2026-12-07', off:5000, min:30000},
  {type:'event', name:'c', from:'2026-12-18', to:'2026-12-25', pct:20, cap:50000, min:100000},
  {type:'card', name:'k', from:'2026-12-01', to:'2026-12-31', pct:5, cap:10000, min:100000},
];
let r = bestDeal(200000, D, '2026-12-04');
assert.deepStrictEqual([r.saved, r.final, r.picks.map(p => p.deal.name)], [29000, 171000, ['a', 'k']]);   // 20000 + (180000×5%=9000)
assert.strictEqual(r.wait.from, '2026-12-18');   // 40000 + (160000×5%=8000) = 48000 > 29000
assert.strictEqual(r.wait.gain, 48000 - 29000);
assert.strictEqual(bestDeal(40000, D, '2026-12-04').picks[0].deal.name, 'b');   // 최소금액 미달 이벤트 제외
assert.strictEqual(bestDeal(20000, D, '2026-12-04').saved, 0);
assert.strictEqual(bestDeal(1000000, D, '2026-12-04').saved, 30000 + 10000);   // 상한
assert.strictEqual(bestDeal(200000, D, '2026-12-20').wait, null);   // 지금이 이미 최대
assert.strictEqual(bestDeal(200000, D, '2027-01-02').saved, 0);   // 기간 지남
console.log('engine ok');

(async () => {
  Object.assign(context,{AbortController, setTimeout, clearTimeout});
  elements['#composer'] = {};
  location.hash = '#ai';
  let capturedAudio;
  context.finoApi = {
    status:{}, canRecordVoice:() => true,
    recordVoice:(_signal, start) => new Promise(resolve => {
      capturedAudio = resolve;
      start(() => { start(null); resolve('운동화를 사고 싶어요. 가격은 18만 5천원이에요.'); });
    }),
  };
  run('S = seed(); voice.on = true; render()');
  const capture = run('voiceListen()');
  assert.equal(run('voice.state'), 'listening');
  run("ACTS['voice-toggle']()");
  await capture;
  assert.equal(run('voice.state'), 'confirm');
  assert.deepEqual(Array.from(run('voice.amounts')), [185000]);
  assert.equal(run('S.chat.length'), 0);
  await run('voiceSend()');
  assert.equal(run('S.chat.at(-1).advice.price'), 185000);
  assert.equal(run('voice.state'), 'idle');
  assert.doesNotMatch(run('voice.spoken'), /185,000|185000/);

  const canceled = run('voiceListen()');
  run('voiceEnd()');
  capturedAudio('또 하나 사고 싶어요');
  await canceled;
  assert.equal(run('voice.on'), false);
  assert.equal(run('S.chat.length'), 2);

  context.finoApi.recordVoice = async () => { throw Object.assign(new Error(),{name:'NotAllowedError'}); };
  run('voice.on = true');
  await run('voiceListen()');
  assert.match(run('voice.reply'), /Safari나 Chrome/);
  let spoken;
  context.SpeechSynthesisUtterance = class { constructor(text){ this.text = text; } };
  context.speechSynthesis = {getVoices:() => [], speak:utterance => { spoken = utterance; }};
  run("voice.spoken = '피노가 읽을 답변이에요.'; voicePlay()");
  assert.equal(spoken.lang,'ko-KR');
  spoken.onerror();
  assert.equal(run('voice.state'),'idle');
  assert.match(run('voiceView()'), /자동 재생이 되지 않았어요[\s\S]*답변 듣기/);
  run('voiceEnd()');
  delete context.speechSynthesis;
  delete context.SpeechSynthesisUtterance;

  // ---- 일상 자연어: 상담은 기록하지 않고, 기록은 승인해야 저장되며, 복합 질문·이전 대화를 이어간다
  run("S = seed(); S.event.status = 'none'; S.chat = []; render()");
  const txN = () => run('S.tx.length'), cash = () => run('S.money.cash'), last = () => run('S.chat.at(-1)'), say = q => run(`FORMS.composer(new Map([['q',${JSON.stringify(q)}]]), null)`);
  const [tx0, cash0] = [txN(), cash()];
  await say('나 오늘 저녁 마라탕 15,000원짜리 사 먹어도 될까?');
  assert.deepEqual([last().advice.price, last().advice.name], [15000, '마라탕']);
  assert.deepEqual([txN(), cash()], [tx0, cash0]);                       // 상담은 거래 기록·생활비 차감 없음
  await say('그럼 10만 원짜리는?');
  assert.deepEqual([last().advice.price, last().advice.name], [100000, '마라탕']);   // 이전 상품을 이어받음
  await say('마라탕 만오천 원 먹어도 돼?'); assert.equal(last().advice.price, 15000);
  await say('오늘 치킨 먹어도 돼?'); assert.match(last().text, /치킨 비용은 얼마 정도로 생각하고 있나요\?/);
  await say('2~3만 원 정도 써도 돼?');
  assert.match(last().text, /2만 원에서 3만 원 사이/); assert.deepEqual(Array.from(last().purchaseOptions), [20000, 30000]);
  await say('나 이 정도는 써도 되지?'); assert.match(last().text, /얼마 정도로 생각하고 있나요\?/);
  await say('다음 달에 사면?'); assert.match(last().text, /다음 달 월급과 지출은 아직 알 수 없어서/);
  await say('피노야 안녕'); assert.match(last().text, /^안녕하세요!/);
  await say('올영세일 시작하면 알려줘.'); assert.match(last().text, /세일 알림은 아직 맡길 수 없어요/);
  // 복합 질문은 둘 다 답한다
  const n0 = run('S.chat.length');
  await say('이번 달 배달비 많이 썼어? 오늘 치킨 2만 원짜리 먹어도 될까?');
  assert.equal(run('S.chat.length') - n0, 3);                            // 사용자 말 + 조회 답 + 상담 카드
  assert.match(run('S.chat.at(-2).text'), /이번 달 배달 지출/); assert.equal(last().advice.price, 20000);
  // 기록: 확인 카드 → 승인해야 저장, 두 번 눌러도 한 번만
  await say('오늘 점심에 현금으로 만 원 썼어.');
  assert.deepEqual([last().record.state, last().record.amount, last().record.dir], ['ask', 10000, -1]);
  assert.deepEqual([txN(), cash()], [tx0, cash0]);
  const yes = () => run(`ACTS['rec-yes']({dataset:{id:String(S.chat.length - 1)}})`);
  await Promise.all([yes(), yes()]);
  assert.deepEqual([txN(), cash(), last().record.state], [tx0 + 1, cash0 - 10000, 'done']);
  assert.equal(run('S.tx[0][1]'), '점심');
  await say('친구한테 밥값으로 3만 원 받았어.');
  assert.equal(last().record.kind, 'record_transfer');
  run(`ACTS['rec-yes']({dataset:{id:String(S.chat.length - 1), n:'정산'}})`);
  assert.deepEqual([txN(), cash()], [tx0 + 2, cash0 - 10000 + 30000]);
  assert.match(run('S.tx[0][1]'), /^정산 받음 · /);
  await say('오늘 알바비 10만 원 들어왔어'); run(`ACTS['rec-no']({dataset:{id:String(S.chat.length - 1)}})`);
  assert.deepEqual([last().record.state, txN()], ['cancel', tx0 + 2]);   // 거절하면 저장 안 함
  // 조회: 기록된 내역 기준
  await say('이번 달 점심 얼마 썼어?'); assert.match(last().text, /이번 달 식사 지출은 1건, 모두 10,000원/);
  // 카드(A2UI) 그리기가 실패해도 텍스트 답변은 남는다
  run("S.chat.push({who:'', text:'텍스트는 남아요', ui:{bad:true}}); globalThis.A2UI = {render(){ throw new Error('boom'); }}");
  assert.match(run('ai()'), /텍스트는 남아요/);
  run("delete globalThis.A2UI");
  console.log('voice conversation ok');
})().catch(error => { console.error(error); process.exitCode = 1; });


// 내 생활비 설정: 쉼표 입력·붙여넣기, 빈 값과 0원 구분, 엔진 계산 미리보기, 저장 전에는 바뀌지 않음
assert.strictEqual(run("parseAmt('2,470,000원')"), 2470000);
assert.strictEqual(run("parseAmt('0')"), 0);
assert.strictEqual(run("parseAmt('')"), null);          // 비어 있으면 0원으로 바꾸지 않는다
assert.strictEqual(run("parseAmt('-5')"), null);
assert.strictEqual(run("parseAmt('1,000,000,001')"), null);
assert.strictEqual(run("fmtAmt(10000000)"), '10,000,000');
run("S = seed(); S.cashConfigured = true; S.days = 10; S.money = {cash:2470000, essentials:700000, protectedFund:1000000, savings:300000, irregular:50000, reserved:0}");
location.hash = '#edit'; run('render()');
assert.match(elements.main.innerHTML, /내 생활비 설정[\s\S]*지금 가지고 있는 돈[\s\S]*value="2,470,000"[\s\S]*앞으로 꼭 내야 하는 돈[\s\S]*쓰지 않고 남겨둘 돈[\s\S]*앞으로 저축할 돈[\s\S]*갑자기 쓸 일에 대비할 돈[\s\S]*420,000원[\s\S]*변경 후 생활비 확인하기/);
assert.match(elements.main.innerHTML, /class="primary" disabled/);             // 바뀐 게 없으면 저장 흐름으로 못 간다
const mapOf = o => `new Map(Object.entries({cash:'2,470,000', essentials:'700,000', protectedFund:'1,000,000', savings:'300,000', irregular:'50,000', days:'10', ...${JSON.stringify(o)}}))`;
run(`FORMS['edit-money'](${mapOf({cash:'2,500,000'})})`);
const sh2 = run("$('#sheet').innerHTML");
assert.match(sh2, /변경 전 생활비[\s\S]*420,000원[\s\S]*변경 후 생활비[\s\S]*450,000원[\s\S]*\+30,000원[\s\S]*이 금액으로 저장하기[\s\S]*다시 수정하기/);
assert.strictEqual(run('S.money.cash'), 2470000);                                    // 승인 전에는 저장하지 않는다
elements['#live'] = {};
run("approve()");
assert.strictEqual(run('S.money.cash'), 2500000);
run(`S.approval = null; FORMS['edit-money'](${mapOf({essentials:''})})`);
assert.strictEqual(run('S.approval'), null);                                         // 빈 값이면 시트를 열지 않는다
console.log('budget edit ok');
