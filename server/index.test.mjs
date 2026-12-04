import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

Object.assign(process.env,{
  FINO_PORT:'50880',GEMINI_API_KEY:'test-key',GOOGLE_CLIENT_ID:'test-google',
  GOOGLE_CLIENT_SECRET:'test-secret',SUPABASE_URL:'https://fino.test',SUPABASE_PUBLISHABLE_KEY:'test-publishable',
  NAVER_CLIENT_ID:'test-naver',NAVER_CLIENT_SECRET:'test-naver-secret',FINO_GOOGLE_LOGIN:'1',VERCEL_URL:'fino-host.test',
});
process.env.FINO_DATA = join(await mkdtemp(join(tmpdir(),'fino-data-')),'profiles.json');
const {handleRequest} = await import('./index.mjs');
const origin = 'http://127.0.0.1:50880';
const calls = [];
let geminiResult = {text:'보호 자금 변경에는 별도 승인이 필요해요.'};
globalThis.fetch = async (url, options) => {
  calls.push({url,options});
  const reply = data => new Response(JSON.stringify(data));
  if (url.includes('generativelanguage.googleapis.com')){
    assert.equal(options.headers['x-goog-api-key'],'test-key');
    return reply({candidates:[{content:{parts:[geminiResult]}}]});
  }
  if (url.includes('openapi.naver.com/v1/search/shop.json')){
    assert.equal(options.headers['X-Naver-Client-Id'],'test-naver');
    assert.equal(options.headers['X-Naver-Client-Secret'],'test-naver-secret');
    return reply({items:[{title:'<b>운동화</b> A',lprice:'129000',mallName:'몰A',link:'https://shop.test/a'},{title:'운동화 B',lprice:'0',mallName:'몰B',link:'https://shop.test/b'},{title:'운동화 C',lprice:'135000',mallName:'몰C',link:'javascript:alert(1)'}]});
  }
  if (url.endsWith('grant_type=password')) return reply({access_token:'user-jwt',expires_in:3600,user:{id:'test-user'}});
  if (url.endsWith('grant_type=pkce') || url.endsWith('grant_type=refresh_token')){
    return reply({access_token:'user-jwt',refresh_token:'user-refresh',expires_in:3600,user:{id:'test-user'}});
  }
  if (url.endsWith('/auth/v1/user')){
    assert.equal(options.headers.Authorization,'Bearer user-jwt');
    return reply({id:'test-user'});
  }
  if (url.includes('/rest/v1/')){
    assert.equal(options.headers.Authorization,'Bearer user-jwt');
    assert.equal(options.headers.apikey,'test-publishable');
    return options.method === 'POST' ? new Response(null,{status:201}) : reply([]);
  }
  if (url.includes('oauth2.googleapis.com/token')) return reply({access_token:'calendar-access',expires_in:3600});
  if (url.includes('googleapis.com/calendar/v3/')){
    assert.equal(options.headers.Authorization,'Bearer calendar-access');
    return reply({items:[{id:'event',summary:'일정',start:{date:'2026-12-09'}}]});
  }
  if (url.includes('oauth2.googleapis.com/revoke')) return new Response();
  if (url.endsWith('/logout?scope=local')) return new Response(null,{status:204});
  throw new Error('Unexpected upstream');
};

function client(hosted=false){
  const jar = new Map();
  return async (url, data, headers={}) => {
    const req = Readable.from(data === undefined ? [] : [Buffer.from(JSON.stringify(data))]);
    req.url=url;
    req.method=headers['x-method'] || (data === undefined ? 'GET' : 'POST');
    req.headers={host:hosted ? 'fino-host.test' : '127.0.0.1:50880',cookie:[...jar].map(c => c.join('=')).join('; '),...(data === undefined ? {} : {origin:hosted ? 'https://fino-host.test' : origin,'content-type':'application/json'}),...headers};
    const res = {
      headers:{},setHeader(name,value){this.headers[name]=value;},
      writeHead(status,values){this.status=status;Object.assign(this.headers,values);this.headersSent=true;},
      end(value){this.writableEnded=true;this.data=value;},
    };
    await handleRequest(req,res,{hosted});
    for (const c of [res.headers['Set-Cookie']].flat().filter(Boolean)){ const [k, v] = c.split(';')[0].split('='); jar.set(k, v); }
    return {...res,body:res.headers['Content-Type']?.startsWith('application/json') ? JSON.parse(res.data) : res.data};
  };
}
const request = client(), stranger = client();
assert.match((await request('/')).body.toString(),/api-ui\.js/);
assert.match((await request('/api-ui.js')).body.toString(),/finoApi/);
const pinoCatalog = await stranger('/api/pino/catalog',undefined,{origin:'https://host.example'});
assert.equal(pinoCatalog.headers['Access-Control-Allow-Origin'],'*');
assert.equal(pinoCatalog.body.motions.length,9);
assert.equal((await stranger('/pino/index.js')).headers['Access-Control-Allow-Origin'],'*');
const pinoConfig = await stranger('/api/pino/config?size=96&color=%23248D8F&motion=hop&voice.rate=1.2',undefined,{origin:'https://host.example'});
assert.equal(pinoConfig.headers['Access-Control-Allow-Origin'],'*');
assert.deepEqual([pinoConfig.body.config.size,pinoConfig.body.config.color,pinoConfig.body.config.motion,pinoConfig.body.config.voice.rate],[96,'#248d8f','hop',1.2]);
assert.equal((await stranger('/api/pino/config')).body.config.size,160);
for (const bad of ['size=9999','color=red','motion=constructor','voice.rate=9']) assert.equal((await stranger('/api/pino/config?'+bad)).status,400);
assert.match((await stranger('/pino/embed.js')).body.toString(),/FinoPino/);

// 서비스별 피노 설정: 공개 읽기 / 키가 있어야 쓰기
process.env.FINO_PINO_STORE = join(await mkdtemp(join(tmpdir(),'fino-pino-')),'services.json');
const created = await stranger('/api/pino/services',{name:'  쇼핑몰  '});
assert.equal(created.status,201);
const {id:serviceId,key:serviceKey} = created.body;
const serviceUrl = '/api/pino/services/' + serviceId + '/config';
assert.equal((await stranger('/api/pino/services',{name:''})).status,400);
const publicRead = await stranger(serviceUrl,undefined,{origin:'https://host.example'});
assert.equal(publicRead.headers['Access-Control-Allow-Origin'],'*');
assert.equal(publicRead.body.config.size,160);
const put = (data,key) => stranger(serviceUrl,data,{'x-method':'PUT',...(key ? {authorization:'Bearer ' + key} : {})});
assert.equal((await put({size:80})).status,401);
assert.equal((await put({size:80},'x'.repeat(43))).status,401);
assert.equal((await put({size:9999},serviceKey)).status,400);
assert.equal((await put({size:80,color:'#248D8F'},serviceKey)).body.config.size,80);
assert.deepEqual([(await put({motion:'hop'},serviceKey)).body.config.size,(await stranger(serviceUrl)).body.config.motion],[80,'hop']);
assert.equal((await stranger('/api/pino/services/nonexistent1',undefined)).status,404);
assert.equal((await stranger('/api/pino/services/' + serviceId,undefined,{'x-method':'DELETE'})).status,401);
assert.equal((await stranger('/api/pino/services/' + serviceId,undefined,{'x-method':'DELETE',authorization:'Bearer ' + serviceKey})).status,200);
assert.equal((await stranger(serviceUrl)).status,404);
assert.doesNotMatch(await readFile(process.env.FINO_PINO_STORE,'utf8'),new RegExp(serviceKey));
assert.equal((await stranger('/api/status')).headers['Access-Control-Allow-Origin'],undefined);
assert.equal((await request('/.env')).status,404);
assert.equal((await request('/api/chat',{text:'보호 자금'},{origin:'https://other.test'})).status,403);
const status = await request('/api/status');
assert.equal(status.body.signedIn,false);
assert.match([status.headers['Set-Cookie']].flat().join(';'),/fino_session=.*HttpOnly/);
assert.equal((await request('/api/transactions')).status,401);
const chat = await request('/api/chat',{text:'보호 자금 기준이 뭐야?'});
assert.equal(chat.body.sources[0],"보호 자금");
assert.equal(chat.body.ui.body[0].type,'agent.analysis');
assert.equal(chat.body.ui.body[0].children[0].props.sources[0],'보호 자금');
assert.match(JSON.parse(calls.at(-1).options.body).systemInstruction.parts[0].text,/비정기 지출 예산은 별개/);
geminiResult = {functionCall:{name:'open_purchase',args:{}}};
assert.equal((await request('/api/chat',{text:'사도 될까?'})).body.action,'open_purchase');
// 음성·텍스트 어느 쪽이든 모델은 화면 열기 도구만 쓸 수 있다. 승인·저장 같은 도구 호출은 무시한다.
geminiResult = {functionCall:{name:'approve_plan',args:{}}};
const sneaky = await request('/api/chat',{text:'승인해 줘'});
assert.ok(!sneaky.body.action); // 도구 호출은 무시하고 로컬 안내로 대체
geminiResult = {text:'150000'};
assert.equal((await request('/api/price',{mime:'image/png',data:'YQ=='})).body.price,150000);
// 의도 추출: LLM JSON은 스키마 검증을 통과한 것만 내려간다
geminiResult = {text:JSON.stringify({intents:[{intent:'consult',item_name:'마라탕',amount:15000,is_hypothetical:true},{intent:'delete_everything',amount:1},{intent:'record_spend',amount:'많이'}]})};
const understood = await request('/api/understand',{text:'마라탕 시켜도 돼?',item:''});
assert.deepEqual(understood.body.intents.map(i => [i.type, i.item, i.money?.value ?? null]),[['consult','마라탕',15000],['record_spend','',null]]);   // 모르는 의도 제외, 문자열 금액은 금액이 아님
geminiResult = {text:'JSON이 아니에요'};
assert.deepEqual((await request('/api/understand',{text:'안녕'})).body.intents,[]);   // 형식이 틀리면 빈 목록(앱이 일반 답변으로 이어간다)
assert.equal((await request('/api/understand',{text:''})).status,400);
geminiResult = {text:'보호 자금 변경에는 별도 승인이 필요해요.'};
const deals = await request('/api/deals',{name:'운동화'});
assert.deepEqual(deals.body.items.map(i => [i.title,i.price,i.link]),[['운동화 A',129000,'https://shop.test/a'],['운동화 C',135000,'']]);   // 태그 제거, 0원·비https 링크 제외
assert.equal((await request('/api/deals',{name:'a'})).status,400);
assert.equal((await request('/api/price',{mime:'image/svg+xml',data:'YQ=='})).status,400);
const facts = {before:{label:'생활비(전)',amount:780000,kind:'calculated'},after:{label:'생활비(후)',amount:710000,kind:'calculated'}};
const explain = doc => { geminiResult = {text:JSON.stringify(doc)}; return request('/api/a2ui',{flow:'event',facts}); };
const card = {schemaVersion:'1.0',documentId:'x',title:'설명',body:[
  {type:'agent.analysis',props:{text:'생활비가 조금 줄어요.'}},
  {type:'finance.comparison',props:{title:'변경 전후',rows:[{label:'생활비',before:'before',after:'after'}]}}]};
const explained = await explain(card);
assert.equal(explained.body.ui.body[1].props.rows[0].after,710000); // 금액은 facts에서만
// 모델 응답이 규칙을 어기면(모르는 ref·글 속 금액·카탈로그 밖 노드·액션) 버리고 고정 규칙 카드로 대체한다.
for (const bad of [{...card,body:[{type:'finance.moneyValue',props:{ref:'nope'}}]},
  {...card,body:[{type:'agent.analysis',props:{text:'생활비가 710,000원이에요'}}]},
  {...card,body:[{type:'html.raw',props:{}}]},
  {...card,actions:[{id:'a',label:'x',kind:'navigate_host',target:'goal'}]}]){
  const fallback = await explain(bad);
  assert.equal(fallback.status,200);
  assert.equal(fallback.body.ui.title,'피노 설명');
  assert.ok(!fallback.body.ui.actions.length && !JSON.stringify(fallback.body.ui).includes('710,000원이에요'));
}
assert.equal((await request('/api/a2ui',{flow:'event',facts:{BAD:facts.before}})).status,400);
const mem = await request('/api/memory',{text:'나는 운동화를 한 달에 한 번만 산다'});
assert.equal(mem.body.memories.length,1);
const remembered = await request('/api/chat',{text:'운동화 얼마나 자주 사?'});
assert.equal(remembered.body.sources[0],'내 기억');
assert.equal((await request('/api/memory',{id:mem.body.memories[0].id,text:'운동화는 두 달에 한 번'})).body.memories[0].text,'운동화는 두 달에 한 번');
assert.equal((await request('/api/memory/delete',{id:mem.body.memories[0].id})).body.memories.length,0);
assert.equal((await request('/api/memory',{text:'x'.repeat(101)})).status,400);
// 영속 저장: 같은 프로필 쿠키면 세션이 바뀌어도 유지, 다른 사용자와는 분리
await request('/api/memory',{text:'저장 확인'});
assert.match(await readFile(process.env.FINO_DATA,'utf8'),/저장 확인/);
assert.equal((await stranger('/api/memory')).body.memories.length,0);
const dec = {price:180000,spent:180000,mode:'now',before:420000,after:240000};
const saved = await request('/api/decisions',dec);
assert.equal(saved.body.decisions[0].rating,null);
assert.equal((await request('/api/decisions',{id:saved.body.decisions[0].id,rate:'ok'})).body.decisions[0].rating,'ok');
assert.equal((await request('/api/decisions',{...dec,price:'1'})).status,400);
assert.equal((await request('/api/decisions',{id:'x',rate:'great'})).status,400);
assert.equal((await stranger('/api/decisions')).body.decisions.length,0);
geminiResult = {text:'십오만 원'};
assert.equal((await request('/api/transcribe',{mime:'audio/webm',data:'YQ=='})).body.text,'십오만 원');
assert.equal((await request('/api/transcribe',{mime:'audio/mpeg',data:'YQ=='})).body.text,'십오만 원');

await request('/api/login',{email:'user@example.com',password:'test-password'});
assert.equal((await request('/api/transactions')).status,200);
assert.equal((await stranger('/api/transactions')).status,401);
const row = {id:'8d9e0abf-880a-4cc9-8af5-963b5966941d',date:'2026-12-03',label:'점심',amount:-8500};
assert.equal((await request('/api/transactions',{...row,user_id:'another-user'})).body.id,row.id);
assert.deepEqual(JSON.parse(calls.at(-1).options.body),{id:row.id,spent_on:row.date,label:row.label,amount:row.amount});
assert.equal((await request('/api/transactions',{...row,date:'2026-02-31'})).status,400);
const connect = new URL((await request('/api/calendar/connect',{})).body.url);
assert.equal(connect.searchParams.get('code_challenge_method'),'S256');
const callback = '/api/calendar/callback?code=test&state=' + connect.searchParams.get('state');
assert.equal((await stranger(callback)).status,403);
assert.equal((await request(callback)).status,303);
assert.equal((await request(callback)).status,403);
assert.equal((await request('/api/calendar/events')).body.events[0].title,'일정');
assert.equal((await request('/api/calendar/disconnect',{})).body.calendarConnected,false);
assert.equal((await request('/api/calendar/events')).status,401);
await request('/api/logout',{});
assert.equal((await request('/api/transactions')).status,401);
// 계정과 데이터 삭제: 내 기록만 파일에서 사라지고 쿠키는 만료된다
await request('/api/memory',{text:'삭제 확인'});
assert.match(await readFile(process.env.FINO_DATA,'utf8'),/삭제 확인/);
assert.equal((await request('/api/profile/delete',{})).body.ok,true);
assert.doesNotMatch(await readFile(process.env.FINO_DATA,'utf8'),/삭제 확인|저장 확인/);

const hosted = client(true), anonymous = client(true);
const login = await hosted('/api/google-login',{});
const google = new URL(login.body.url);
const pkce = login.headers['Set-Cookie'][0];
const verifier = /^__Host-fino_pkce=([^;]+)/.exec(pkce)[1];
assert.match(pkce,/Secure; HttpOnly; SameSite=Lax/);
assert.equal(google.searchParams.get('provider'),'google');
assert.equal(google.searchParams.get('redirect_to'),'https://fino-host.test/api/google-callback');
assert.equal(google.searchParams.get('code_challenge'),createHash('sha256').update(verifier).digest('base64url'));
assert.equal((await anonymous('/api/google-callback?code=test')).headers.Location,'/?account=failed#settings');
const signedIn = await hosted('/api/google-callback?code=test');
assert.equal(signedIn.headers.Location,'/#money');
assert.deepEqual(JSON.parse(calls.at(-1).options.body),{auth_code:'test',code_verifier:verifier});
assert.equal((await hosted('/api/status')).body.signedIn,true);
assert.equal((await hosted('/api/status',undefined,{cookie:'__Host-fino_refresh=user-refresh'})).body.signedIn,true);
assert.equal((await anonymous('/api/transactions')).status,401);
assert.equal((await hosted('/api/transactions',{...row},{origin:'https://other.test'})).status,403);
assert.equal((await hosted('/api/transactions',row)).body.id,row.id);
assert.equal((await hosted('/api/transactions')).status,200);
assert.equal((await hosted('/api/logout',{})).body.signedIn,false);
assert.equal((await hosted('/api/transactions')).status,401);
console.log('provider routes ok');
