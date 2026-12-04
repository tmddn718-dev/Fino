const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname,'api-ui.js'),'utf8');

function voiceApi(getUserMedia, MediaRecorder){
  const context = vm.createContext({AbortController, Blob, DOMException, setTimeout, clearTimeout,
    window:{MediaRecorder}, navigator:{mediaDevices:{getUserMedia}}, MediaRecorder,
    document:{addEventListener(){}}, addEventListener(){},
    fetch:async () => ({headers:{get:() => 'application/json'}, json:async () => ({serverVoice:true}), ok:true}),
    location:{search:''}, URLSearchParams, route:() => '',
  });
  vm.runInContext(source,context);
  return vm.runInContext('finoApi',context);
}

test('retries the default recorder and sends Safari MP4 after releasing the microphone', async () => {
  let stopped = false, uploads = 0;
  class Recorder {
    static isTypeSupported = type => type === 'audio/mp4';
    constructor(_, options){ this.options = options; }
    start(){
      if (this.options) throw new DOMException('Unsupported options','NotSupportedError');
      this.state = 'recording';
    }
    stop(){
      this.state = 'inactive';
      this.ondataavailable({data:new Blob(['test'],{type:'audio/x-m4a;codecs=mp4a.40.2'})});
      this.onstop();
    }
  }
  const api = voiceApi(async () => ({getTracks:() => [{stop:() => { stopped = true; }}]}),Recorder);
  api.filePayload = async blob => {
    assert.equal(stopped,true);
    assert.equal(blob.type,'audio/x-m4a;codecs=mp4a.40.2');
    return {mime:blob.type,data:'dGVzdA=='};
  };
  api.request = async (path,{mime},signal) => {
    uploads++;
    assert.equal(path,'transcribe');
    assert.equal(mime,'audio/mp4');
    assert.equal(signal.aborted,false);
    return {text:'운동화 사고 싶어'};
  };
  const states = [];
  const transcript = await api.recordVoice(new AbortController().signal,stop => {
    states.push(stop ? 'recording' : 'uploading');
    stop?.();
  });
  assert.equal(transcript,'운동화 사고 싶어');
  assert.deepEqual(states,['recording','uploading']);
  assert.equal(uploads,1);
});

test('closing while mic permission is pending stops the late stream without uploading', async () => {
  let grant, stopped = false;
  const waiting = new Promise(resolve => { grant = resolve; });
  const api = voiceApi(() => waiting,class {});
  const controller = new AbortController();
  const recording = api.recordVoice(controller.signal,() => assert.fail('Recording started after closing'));
  controller.abort();
  grant({getTracks:() => [{stop:() => { stopped = true; }}]});
  assert.equal(await recording,'');
  assert.equal(stopped,true);
});

test('saved recordings infer a supported MIME type and reject unsupported files before upload', async () => {
  const api = voiceApi(() => assert.fail('File input never uses a microphone'),class {});
  api.filePayload = async () => ({data:'dGVzdA=='});
  let submitted;
  api.request = async (path,payload) => { submitted = {path,...payload}; return {text:'운동화 보고 있어요'}; };
  assert.equal(await api.transcribeVoice(new File(['test'],'memo.m4a',{type:'application/octet-stream'})),'운동화 보고 있어요');
  assert.deepEqual(submitted,{path:'transcribe',mime:'audio/mp4',data:'dGVzdA=='});
  await assert.rejects(api.transcribeVoice(new File(['test'],'note.pdf',{type:'application/pdf'})), {name:'VoiceFileError'});
});
