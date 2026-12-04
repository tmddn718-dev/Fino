import {PINO_MOTIONS} from './pino-motion.js';

export {PINO_MOTIONS};
const blue = '#365dc9';
const defaultVoice = Object.freeze({enabled:false,lang:'ko-KR',voiceURI:'',rate:1,pitch:1,volume:1});
export const PINO_DEFAULTS = Object.freeze({size:160,color:blue,motion:'greet',label:'피노',voice:defaultVoice});

const bounded = (value,min,max) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const validObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function normalizePinoConfig(patch={}, current=PINO_DEFAULTS){
  if (!validObject(patch) || (patch.voice !== undefined && !validObject(patch.voice))) throw new TypeError('Invalid PINO configuration');
  const {size,color,motion,label} = {...current,...patch};
  const {enabled,lang,voiceURI,rate,pitch,volume} = {...current.voice,...patch.voice};
  if (!bounded(size,24,640) || typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color) ||
      !PINO_MOTIONS.includes(motion) || typeof label !== 'string' || label.length > 80 ||
      typeof enabled !== 'boolean' || typeof lang !== 'string' || !/^[a-z]{2,8}(?:-[a-z0-9]{1,8})*$/i.test(lang) ||
      typeof voiceURI !== 'string' || voiceURI.length > 300 ||
      !bounded(rate,.5,2) || !bounded(pitch,0,2) || !bounded(volume,0,1)){
    throw new RangeError('Invalid PINO size, color, motion, label or voice');
  }
  return {size,color:color.toLowerCase(),motion,label,voice:{enabled,lang,voiceURI,rate,pitch,volume}};
}

export async function fetchPinoConfig(url, {signal=AbortSignal.timeout(8000)}={}){
  const response = await fetch(url,{signal,credentials:'omit',headers:{Accept:'application/json'}});
  if (!response.ok) throw new Error('PINO configuration request failed (' + response.status + ')');
  const payload = await response.json();
  if (!validObject(payload)) throw new TypeError('Invalid PINO configuration response');
  return normalizePinoConfig(payload.config ?? payload.defaults ?? payload);
}

export function listPinoVoices(){
  return (globalThis.speechSynthesis?.getVoices() ?? []).map(({voiceURI,name,lang,localService}) =>
    ({voiceURI,name,lang,localService}));
}

const artwork = {
  128:{
    webp:new URL('./assets/pino-v2-128.webp',import.meta.url).href,
    png:new URL('./assets/pino-v2-128.png',import.meta.url).href,
  },
  480:{
    webp:new URL('./assets/pino-v2-480.webp',import.meta.url).href,
    png:new URL('./assets/pino-v2-480.png',import.meta.url).href,
  },
};
const squared = {display:'block',width:'100%',height:'100%',objectFit:'contain'};

function loadArt(document,width){
  const image = document.createElement('img');
  image.crossOrigin = 'anonymous';
  image.src = artwork[width].webp;
  return image.decode().then(() => image,async () => {
    image.src = artwork[width].png;
    await image.decode();
    return image;
  });
}

function tintPixels(context,width,height,color){
  const pixels = context.getImageData(0,0,width,height);
  const rgb = color.slice(1).match(/../g).map(channel => parseInt(channel,16));
  for (let p=0;p<pixels.data.length;p+=4){
    const r = pixels.data[p], g = pixels.data[p+1], b = pixels.data[p+2], a = pixels.data[p+3];
    if (!a || b-r < 16 || b-g < 10) continue;
    const weight = Math.min(1,(b-r-16)/28);
    const light = b/201;
    for (let c=0;c<3;c++) pixels.data[p+c] = pixels.data[p+c]*(1-weight)+rgb[c]*light*weight;
  }
  context.putImageData(pixels,0,0);
}

function tintPoster(canvas, image, color){
  const context = canvas.getContext('2d',{willReadFrequently:true});
  if (!context) return false;
  const {width,height} = canvas;
  context.clearRect(0,0,width,height);
  context.drawImage(image,0,0,width,height);
  tintPixels(context,width,height,color);
  return true;
}

export function createPino(target, config={}, {preferFrames=false}={}){
  if (!target || target.nodeType !== 1) throw new TypeError('PINO requires a mount element');
  const document = target.ownerDocument;
  const browser = document.defaultView;
  let state = normalizePinoConfig(config), stage, frameStage, pending, disposed = false, request = 0;
  let cancelPrompt = () => {};
  const reduced = browser.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.createElement('span');
  Object.assign(root.style,{display:'inline-grid',position:'relative',aspectRatio:'1',maxWidth:'100%',verticalAlign:'middle'});
  const poster = document.createElement('img');
  poster.alt = '';
  poster.decoding = 'async';
  poster.src = artwork[128].webp;
  poster.addEventListener('error',() => { poster.src = artwork[128].png; },{once:true});
  const tint = document.createElement('canvas');
  tint.width = tint.height = 128;
  const frames = document.createElement('canvas');
  const canvas = document.createElement('canvas');
  for (const layer of [poster,tint,frames,canvas]){
    Object.assign(layer.style,{...squared,gridArea:'1 / 1'});
    layer.setAttribute('aria-hidden','true');
    root.append(layer);
  }
  for (const surface of [frames,canvas]){
    Object.assign(surface.style,{position:'absolute',width:'134%',height:'134%',inset:'-17%',display:'none'});
  }
  target.append(root);

  let posterArt;
  const showPoster = () => {
    let tinted = false;
    if (posterArt && state.color !== blue){
      try { tinted = tintPoster(tint,posterArt,state.color); } catch { /* The original artwork remains usable. */ }
    }
    poster.style.display = tinted ? 'none' : 'block';
    tint.style.display = tinted ? 'block' : 'none';
  };
  const applyConfig = previous => {
    root.style.width = state.size + 'px';
    if (state.label){
      root.removeAttribute('aria-hidden');
      root.setAttribute('role','img'); root.setAttribute('aria-label',state.label);
    } else {
      root.removeAttribute('role'); root.removeAttribute('aria-label');
      root.setAttribute('aria-hidden','true');
    }
    if (state.color !== previous?.color){
      showPoster();
      if (stage?.available) stage.setColor(state.color);
      frameStage?.setColor();
    }
  };
  const posterReady = loadArt(document,128).then(image => {
    if (!disposed){ posterArt = image; showPoster(); }
  }).catch(() => {});

  const release = (releaseContext=false) => {
    stage?.dispose({releaseContext});
    stage = null;
    frameStage?.dispose();
    frameStage = null;
    canvas.style.display = frames.style.display = 'none';
    poster.style.visibility = tint.style.visibility = '';
    root.removeAttribute('data-pino-renderer');
  };
  const stop = () => {
    request++;
    stage?.stop();
    frameStage?.stop();
  };
  const reduce = () => { if (reduced.matches){ stop(); release(); } };
  const lost = () => release();
  canvas.addEventListener('webglcontextlost',lost);
  reduced.addEventListener('change',reduce);
  applyConfig();

  const show = surface => {
    frames.style.display = surface === frames ? 'block' : 'none';
    canvas.style.display = surface === canvas ? 'block' : 'none';
    poster.style.visibility = tint.style.visibility = 'hidden';
    root.setAttribute('data-pino-renderer',surface === frames ? 'frames' : 'webgl');
  };
  return {
    configure(patch){
      if (disposed) throw new Error('PINO instance was destroyed');
      const previous = state;
      state = normalizePinoConfig(patch,state);
      applyConfig(previous);
      return {...state,voice:{...state.voice}};
    },
    get config(){ return {...state,voice:{...state.voice}}; },
    async play(name=state.motion,{speed=1}={}){
      if (!PINO_MOTIONS.includes(name)) throw new RangeError('Unknown PINO motion');
      if (!bounded(speed,.25,4)) throw new RangeError('Invalid PINO motion speed');
      if (disposed || reduced.matches || !root.isConnected) return false;
      const current = ++request;
      const stale = () => disposed || current !== request || reduced.matches || !root.isConnected;
      const complete = () => root.dispatchEvent(new browser.CustomEvent('pino:motionend',{bubbles:true,detail:{motion:name}}));
      if (!preferFrames && !frameStage){
        try {
          if (!stage) await (pending ??= Promise.all([import('./pino-rig.js'),loadArt(document,480)])
            .then(([{createPinoRig},image]) => {
              if (disposed || reduced.matches || !root.isConnected) return;
              stage = createPinoRig(canvas,image,{compact:state.size <= 180,color:state.color});
            }).finally(() => { pending = null; }));
          if (stale()) return false;
          if (stage?.available){
            show(canvas);
            stage.play(name,complete,speed);
            return true;
          }
        } catch { if (stale()) return false; release(true); }
      }
      try {
        const {createPinoFrames} = await import('./pino-frames.js');
        if (stale()) return false;
        frameStage ??= createPinoFrames(frames,(ctx,width,height) => {
          if (state.color !== blue) tintPixels(ctx,width,height,state.color);
        });
        if (!await frameStage.play(name,complete,speed) || stale()) return false;
        show(frames);
        return true;
      } catch { if (!stale()) release(true); await posterReady; return false; }
    },
    stop,
    schedulePrompt({delayMs=8000, motion='guide', canShow=() => true, onShow}={}){
      if (disposed) throw new Error('PINO instance was destroyed');
      if (!bounded(delayMs,0,2147483647) || !PINO_MOTIONS.includes(motion) ||
          typeof canShow !== 'function' || typeof onShow !== 'function') throw new TypeError('Invalid PINO prompt');
      cancelPrompt();
      let timer;
      let active = true;
      const check = () => {
        if (!active) return;
        if (!root.isConnected){ cancel(); return; }
        if (document.hidden) return;
        if (!canShow()){ timer = browser.setTimeout(check,1000); return; }
        cancel();
        if (onShow() !== false) void this.play(motion);
      };
      const visibility = () => {
        browser.clearTimeout(timer);
        if (!document.hidden) timer = browser.setTimeout(check,delayMs);
      };
      const cancel = () => {
        active = false;
        browser.clearTimeout(timer);
        document.removeEventListener('visibilitychange',visibility);
      };
      cancelPrompt = cancel;
      document.addEventListener('visibilitychange',visibility);
      visibility();
      return cancel;
    },
    speak(text){
      const synthesis = browser.speechSynthesis;
      if (disposed || !state.voice.enabled || !synthesis || !browser.SpeechSynthesisUtterance ||
          typeof text !== 'string' || !text.trim() || text.length > 1200) return false;
      const {voiceURI,lang,rate,pitch,volume} = state.voice;
      const utterance = new browser.SpeechSynthesisUtterance(text);
      Object.assign(utterance,{lang,rate,pitch,volume});
      const voices = synthesis.getVoices();
      const selected = voices.find(voice => voiceURI && voice.voiceURI === voiceURI);
      if (selected) utterance.voice = selected;
      synthesis.speak(utterance);
      return true;
    },
    destroy(){
      if (disposed) return;
      disposed = true; request++;
      cancelPrompt();
      reduced.removeEventListener('change',reduce);
      canvas.removeEventListener('webglcontextlost',lost);
      release(true); root.remove();
    },
  };
}
