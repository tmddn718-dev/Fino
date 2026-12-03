const assert = require('node:assert/strict');
const A2 = require('./a2ui.js');
const {validate, render} = A2;
const doc = (body, actions) => ({schemaVersion:'1.0', documentId:'t1', title:'t', body, ...(actions ? {actions} : {})});
const ok = {type:'agent.analysis', props:{text:'<b>안녕</b>'}, children:[{type:'agent.citation', props:{sources:['FINO 정책 요약']}}]};

assert.equal(validate(doc([ok], [{id:'a', label:'목표', kind:'navigate_host', target:'goal'}])).ok, true);
// 모르는 노드·속성·액션·URL·HTML은 거부
for (const bad of [
  doc([{type:'html.raw', props:{}}]),
  doc([{type:'content.text', props:{text:'x', style:'color:red'}}]),
  doc([{type:'content.text', props:{text:1}}]),
  doc([{type:'content.text', props:{text:'x'}, children:[]}]),
  doc([{type:'finance.moneyValue', props:{label:'a', amount:1.5, kind:'fact'}}]),
  doc([ok], [{id:'a', label:'x', kind:'navigate_host', target:'https://evil.test'}]),
  doc([ok], [{id:'a', label:'x', kind:'run_tool', target:'goal'}]),
  {...doc([ok]), schemaVersion:'2.0'},
  {...doc([ok]), extra:1},
  doc([]),
  null,
]) assert.equal(validate(bad).ok, false);
// 노드 수 제한
assert.equal(validate(doc(Array(61).fill({type:'content.text', props:{text:'x'}}))).ok, false);
// 렌더 결과는 이스케이프되고, 실패하면 null
const html = render(doc([ok]));
assert.ok(html.includes('&lt;b&gt;안녕&lt;/b&gt;') && !html.includes('<b>'));
assert.equal(render(doc([{type:'x', props:{}}])), null);
// ref 해석: 금액은 facts에서만 온다
const facts = {a:{label:'생활비 전', amount:780000, kind:'calculated'}, b:{label:'생활비 후', amount:710000, kind:'calculated'}};
const withRef = doc([{type:'finance.comparison', props:{title:'변경 전후', rows:[{label:'생활비', before:'a', after:'b'}]}},
  {type:'finance.moneyValue', props:{ref:'b', label:'생활비(후)'}}]);
const resolved = A2.resolve(withRef, facts);
assert.equal(validate(resolved).ok, true);
assert.deepEqual(resolved.body[0].props.rows[0], {label:'생활비', before:780000, after:710000});
assert.equal(resolved.body[1].props.amount, 710000);
assert.equal(A2.resolve(doc([{type:'finance.moneyValue', props:{ref:'zzz'}}]), facts), null); // 모르는 ref
assert.equal(A2.resolve(doc([{type:'finance.moneyValue', props:{ref:'a', amount:1}}]), facts), null); // 직접 쓴 금액
assert.equal(A2.resolve(doc([{type:'finance.comparison', props:{title:'t', rows:[{label:'x', before:1, after:2}]}}]), facts), null);
assert.equal(A2.textHasNumbers(doc([{type:'content.text', props:{text:'생활비가 710,000원이에요'}}])), true);
assert.equal(A2.textHasNumbers(doc([{type:'content.text', props:{text:'생활비가 줄어요'}}])), false);
assert.match(render(resolved), /class="a2ui-compare".*780,000원.*710,000원/s);
const slider = props => doc([{type:'input.slider', props:{label:'가격', bind:'adjusted', min:0, max:180000, step:1000, value:120000, ...props}}]);
assert.equal(A2.validate(slider({})).ok, true);
assert.match(render(slider({})), /<input type="range" data-sim="adjusted" min="0" max="180000" step="1000" value="120000">/);
for (const bad of [{bind:'price'}, {bind:'__proto__'}, {value:999999}, {step:0}, {min:'0'}, {label:5}]) assert.equal(A2.validate(slider(bad)).ok, false); // 허용 밖 바인딩·범위
assert.equal(A2.validate(doc([{type:'input.date', props:{label:'날짜', bind:'date', min:'2026-12-02', value:'2026-12-20'}}])).ok, true);
assert.equal(A2.validate(doc([{type:'input.date', props:{label:'날짜', bind:'date', min:'2026-12-02', value:'내일'}}])).ok, false);
console.log('a2ui ok');
