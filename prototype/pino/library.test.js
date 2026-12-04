import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PINO_DEFAULTS,PINO_MOTIONS,createPino,fetchPinoConfig,normalizePinoConfig} from './index.js';
import {createPinoFrames} from './pino-frames.js';

const catalog = JSON.parse(await readFile(new URL('./catalog.json',import.meta.url)));
assert.deepEqual(catalog.defaults,PINO_DEFAULTS);
assert.deepEqual(catalog.motions,PINO_MOTIONS);
for (const options of [{size:0},{color:'url(x)'},{motion:'constructor'},{voice:{volume:2}},{voice:null}]){
  assert.throws(() => normalizePinoConfig(options));
}
const options = normalizePinoConfig({size:80,voice:{lang:'en-US',enabled:true}});
assert.deepEqual(normalizePinoConfig({voice:{rate:1.2}},options).voice,{...options.voice,rate:1.2});
const configUrl = 'data:application/json,' + encodeURIComponent(JSON.stringify({config:{color:'#AABBCC',size:96}}));
assert.equal((await fetchPinoConfig(configUrl)).color,'#aabbcc');

const listeners = new Map();
const reduced = {
  matches:true,
  addEventListener:(name,fn) => listeners.set(name,fn),
  removeEventListener:name => listeners.delete(name),
};
const said = [];
const timers = new Map(), documentListeners = new Map();
let nextTimer = 0;
const chosen = {voiceURI:'test',lang:'ko-KR'};
const browser = {
  matchMedia:() => reduced,
  setTimeout(fn,delay){ timers.set(++nextTimer,{fn,delay}); return nextTimer; },
  clearTimeout(id){ timers.delete(id); },
  SpeechSynthesisUtterance:class { constructor(text){this.text=text;} },
  speechSynthesis:{getVoices:() => [chosen],speak:utterance => said.push(utterance)},
};
const document = {defaultView:browser,createElement(){
  return {
    style:{},attrs:new Map(),children:[],isConnected:true,
    append(child){this.children.push(child);},
    decode:() => Promise.resolve(),
    setAttribute(name,value){this.attrs.set(name,value);},
    removeAttribute(name){this.attrs.delete(name);},
    addEventListener(){},removeEventListener(){},
    remove(){this.isConnected=false;},
    getContext:() => null,
  };
}};
const target = document.createElement('div');
document.addEventListener = (name,fn) => documentListeners.set(name,fn);
document.removeEventListener = name => documentListeners.delete(name);
Object.assign(target,{nodeType:1,ownerDocument:document});
const pino = createPino(target,{size:72,color:'#248d8f'});
assert.equal(target.children[0].style.width,'72px');
assert.equal(await pino.play(),false);
assert.equal(pino.speak('테스트'),false);
pino.configure({size:120,label:'',voice:{enabled:true,voiceURI:'test',pitch:1.2}});
assert.equal(target.children[0].style.width,'120px');
assert.equal(target.children[0].attrs.get('aria-hidden'),'true');
assert.equal(pino.speak('안녕하세요'),true);
assert.equal(said[0].voice,chosen);
assert.equal(said[0].pitch,1.2);
let eligible = false, shown = 0, motion;
const play = pino.play;
pino.play = name => { motion = name; };
function tick(delay){
  assert.equal(timers.size,1);
  const [[id,timer]] = timers;
  assert.equal(timer.delay,delay);
  timers.delete(id);
  timer.fn();
}
pino.schedulePrompt({canShow:() => eligible,onShow:() => { shown++; }});
tick(8000);
assert.equal(shown,0);
document.hidden = true;
documentListeners.get('visibilitychange')();
assert.equal(timers.size,0);
document.hidden = false;
eligible = true;
documentListeners.get('visibilitychange')();
tick(8000);
assert.equal(shown,1);
assert.equal(motion,'guide');
assert.equal(timers.size,0);
assert.equal(documentListeners.size,0);
pino.schedulePrompt({onShow:() => { shown++; }});
pino.play = play;
pino.destroy();
assert.equal(listeners.size,0);
assert.equal(timers.size,0);
assert.equal(documentListeners.size,0);
assert.equal(await pino.play(),false);
assert.throws(() => pino.configure({size:100}));

for (const name of PINO_MOTIONS){
  const sheet = await readFile(new URL('./assets/motions/' + name + '.webp',import.meta.url));
  assert.equal(sheet.toString('ascii',8,12),'WEBP');
}
let advanceFrame;
const sourceRects = [];
const frameBrowser = {
  requestAnimationFrame(callback){ advanceFrame = callback; },
  cancelAnimationFrame(){ advanceFrame = null; },
};
const frameCanvas = {
  ownerDocument:{defaultView:frameBrowser,createElement:() => ({decode:async () => {}})},
  dataset:{},
  getContext:() => ({clearRect(){},drawImage(_sheet,...coords){ sourceRects.push(coords.slice(0,2)); }}),
};
const frames = createPinoFrames(frameCanvas,() => {});
let completed = false;
assert.equal(await frames.play('walk',() => { completed = true; },1.15),true);
advanceFrame(0);
advanceFrame(900);
assert.notDeepEqual(sourceRects[0],sourceRects.at(-1));
assert.equal(frameCanvas.dataset.pinoFrame,'16');
advanceFrame(2850);
assert.equal(completed,true);
assert.equal(frameCanvas.dataset.pinoFrame,'0');
console.log('PINO library ok');
