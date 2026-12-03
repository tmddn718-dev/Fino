// node prototype/engine.test.js — index.html의 계산 엔진 검증
const assert = require('assert');
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/index.html', 'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const {available, availableOn, daily, eventPlan, balancedSaveCut, settle, monthsBetween, monthlyNeeded, spendingTrend} =
  new Function(src + 'return {available, availableOn, daily, eventPlan, balancedSaveCut, settle, monthsBetween, monthlyNeeded, spendingTrend};')();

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
const context = vm.createContext({
  document: {
    querySelector: key => elements[key],
    body: {classList: {toggle() {}}},
    addEventListener: (name, handler) => { handlers[name] = handler; },
  },
  addEventListener() {},
  setInterval() {},
  location,
});
const app = html.match(/<script>([\s\S]*?)<\/script>/)[1];
vm.runInContext(src + app, context);
const widget = elements['#pino-widget'];
widget.innerHTML = vm.runInContext("pinoGuide('home')", context);   
assert.match(widget.innerHTML, /<details class="pino-guide">/);
assert.doesNotMatch(widget.innerHTML, /<details class="pino-guide" open>/);
assert.match(widget.innerHTML, /data-spending="lower" data-pino-color="#248D8F"/);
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
assert.match(elements.main.innerHTML, /사기 전에, 피노에게\.[\s\S]*지금 사도 괜찮을지 함께 알아봐요\.[\s\S]*피노 체험하기[\s\S]*내 금융 정보 설정하기/);
assert.doesNotMatch(elements.main.innerHTML, /남은 생활비/);
assert.match(elements.main.innerHTML, /안녕하세요! 저는 피노예요/);
assert.match(elements.main.innerHTML, /data-pino-color="#365DC9"/);
vm.runInContext("S = seed(); S.event.status='none'", context);
location.hash = '#tasks';
vm.runInContext('render()', context);
assert.match(elements.main.innerHTML, /href="#newtask" aria-label="피노에게 일 맡기기"/);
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
assert.match(elements.main.innerHTML, /오늘 어떤 소비를 고민하고 있나요/);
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
assert.match(widget.innerHTML, /data-spending="higher" data-pino-color="#7554CA"/);
assert.match(widget.innerHTML, /최근 7일 13,000원 · 직전 7일 10,000원 · 직접 입력/);
vm.runInContext('S=seed();', context);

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
console.log('engine ok');

