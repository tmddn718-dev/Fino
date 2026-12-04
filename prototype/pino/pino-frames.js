import {PINO_MOTION_DURATIONS} from './pino-motion.js';

const sheets = {
  greet:new URL('./assets/motions/greet.webp',import.meta.url),
  breathe:new URL('./assets/motions/breathe.webp',import.meta.url),
  listen:new URL('./assets/motions/listen.webp',import.meta.url),
  think:new URL('./assets/motions/think.webp',import.meta.url),
  guide:new URL('./assets/motions/guide.webp',import.meta.url),
  nod:new URL('./assets/motions/nod.webp',import.meta.url),
  hop:new URL('./assets/motions/hop.webp',import.meta.url),
  springGreet:new URL('./assets/motions/springGreet.webp',import.meta.url),
  walk:new URL('./assets/motions/walk.webp',import.meta.url),
};
const loaded = new Map();
const size = 144, frameMs = 62.5, columns = 8;

function loadSheet(document,name){
  if (!loaded.has(name)){
    const image = document.createElement('img');
    image.crossOrigin = 'anonymous';
    image.src = sheets[name].href;
    loaded.set(name,image.decode().then(() => image).catch(error => {
      loaded.delete(name);
      throw error;
    }));
  }
  return loaded.get(name);
}

export function createPinoFrames(canvas,tint){
  const browser = canvas.ownerDocument.defaultView;
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  if (!ctx) throw new Error('PINO frame renderer unavailable');
  canvas.width = canvas.height = size;
  let image, raf, generation = 0, frame = -1;
  const draw = index => {
    if (!image) return;
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(image,index%columns*size,Math.floor(index/columns)*size,size,size,0,0,size,size);
    tint(ctx,size,size);
    frame = index;
    canvas.dataset.pinoFrame = String(index);
  };
  const pause = () => { generation++; browser.cancelAnimationFrame(raf); };
  const stop = () => { pause(); draw(0); };
  return {
    async play(name,onEnd,speed){
      pause();
      const request = generation;
      const sheet = await loadSheet(canvas.ownerDocument,name);
      if (request !== generation) return false;
      image = sheet;
      canvas.dataset.pinoMotion = name;
      draw(0);
      const duration = PINO_MOTION_DURATIONS[name];
      let start;
      const advance = now => {
        start ??= now;
        const time = (now-start)*speed;
        if (time >= duration){ stop(); onEnd?.(); return; }
        const index = Math.floor(time/frameMs);
        if (index !== frame) draw(index);
        raf = browser.requestAnimationFrame(advance);
      };
      raf = browser.requestAnimationFrame(advance);
      return true;
    },
    stop,
    pause,
    setColor(){ if (frame >= 0) draw(frame); },
    dispose:pause,
  };
}
