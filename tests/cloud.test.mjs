import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {cloudProxy,validateSuggestion} from '../cloud-api.mjs';
import {draftReadings,recordEstimate} from '../dist/cloud.js';

const transcript='Tap repair visit 150 labour 400 parts 300';
const reading=(amount,evidence)=>({amount,alternatives:[],confidence:0.9,evidence});
const suggestion=()=>({visit:reading(150,'visit 150'),labour:reading(400,'labour 400'),parts:reading(300,'parts 300'),
  job:{value:'Tap repair',...reading(null,'Tap repair')}});
const envelope=value=>Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(value)}]}]});
async function fixture(t,options){
  const handle=cloudProxy({apiKey:'test-only',...options});
  const server=http.createServer((req,res)=>handle(req,res,new URL(req.url,'http://localhost')));
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
  return (path='/api/extract?lang=hi',options={})=>fetch('http://127.0.0.1:'+server.address().port+path,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:transcript}),...options
  });
}
test('missing server key returns the keyless fallback',async t=>{
  const post=await fixture(t,{apiKey:'',upstream:()=>assert.fail()});
  const r=await post();assert.equal(r.status,503);assert.deepEqual(await r.json(),{code:'cloud_unavailable'});
});
test('transcription pins the model, locale and price-free vocabulary',async t=>{
  const post=await fixture(t,{upstream:async(url,options)=>{
    assert.ok(url.endsWith('/audio/transcriptions'));
    const form=options.body;assert.equal(form.get('language'),'mr');assert.equal(form.get('model'),'gpt-4o-transcribe');
    assert.doesNotMatch(form.get('prompt'),/\d/);assert.match(form.get('prompt'),/मजुरी/);assert.equal(form.get('file').size,3);
    return Response.json({text:transcript});
  }});
  const r=await post('/api/transcribe?lang=mr',{headers:{'Content-Type':'audio/webm;codecs=opus'},body:'abc'});
  assert.deepEqual(await r.json(),{text:transcript});
});
test('Marathi speech uses a fixed voice request and returns private audio',async t=>{
  const post=await fixture(t,{upstream:async(url,{body})=>{
    assert.ok(url.endsWith('/audio/speech'));
    const request=JSON.parse(body);
    assert.equal(request.model,'gpt-4o-mini-tts');assert.equal(request.voice,'coral');
    assert.equal(request.response_format,'mp3');assert.match(request.input,/नमस्कार/);
    assert.match(request.instructions,/Marathi/);
    return new Response(Buffer.from('fake-mp3'));
  }});
  const r=await post('/api/speech?lang=mr',{body:JSON.stringify({text:'नमस्कार'})});
  assert.equal(r.headers.get('content-type'),'audio/mpeg');assert.equal(r.headers.get('cache-control'),'no-store');
  assert.equal(Buffer.from(await r.arrayBuffer()).toString(),'fake-mp3');
  assert.equal((await post('/api/speech?lang=hi')).status,400);
});
test('structured response uses a fixed model and strict schema; conflicting evidence requires a choice',async t=>{
  const proposed=suggestion();proposed.visit.alternatives=[1500];
  const post=await fixture(t,{upstream:async(url,{body})=>{
    const p=JSON.parse(body);assert.equal(p.model,'gpt-4.1-mini');assert.equal(p.text.format.strict,true);
    assert.equal(p.store,false);return envelope(proposed);
  }});
  const r=await post();const {suggestion:s}=await r.json();assert.deepEqual(s,proposed);
  assert.deepEqual(draftReadings(transcript,s).visit,{choices:[150,1500],needsChoice:true});
  s.visit.alternatives=[];s.visit.confidence=0.4;assert.ok(draftReadings(transcript,s).visit.needsChoice);
  s.visit.amount=1500;assert.deepEqual(draftReadings(transcript,s).visit.choices,[150,1500]);
  assert.deepEqual(draftReadings(transcript,null).labour.choices,[400]);
});
test('rejects out-of-range readings, invented evidence and malformed upstream responses',async t=>{
  for(const mutation of [s=>s.parts.alternatives.push(1e9),s=>s.visit.evidence='invented',s=>s.labour.evidence='parts 300',s=>s.job.value='unheard']){
    const s=suggestion();mutation(s);assert.throws(()=>validateSuggestion(s,transcript));
  }
  const post=await fixture(t,{upstream:async()=>Response.json({output:[]})});assert.equal((await post()).status,502);
});
test('rejects oversized inputs, incorrect language and cross-origin requests before upstream',async t=>{
  const post=await fixture(t,{upstream:()=>assert.fail()});
  assert.equal((await post(undefined,{body:'x'.repeat(8193)})).status,413);
  assert.equal((await post('/api/transcribe?lang=mr',{headers:{'Content-Type':'audio/mp4'},body:new Uint8Array(2097153)})).status,413);
  assert.equal((await post('/api/extract?lang=en')).status,400);
  assert.equal((await post(undefined,{headers:{Origin:'https://another.example'}})).status,403);
});
test('rolling limit counts ten calls per client and expires after a minute',async t=>{
  let time=1000,n=0;
  const post=await fixture(t,{now:()=>time,upstream:async()=>{n++;return envelope(suggestion());}});
  for(let i=0;i<10;i++)assert.equal((await post()).status,200);
  assert.equal((await post()).status,429);assert.equal(n,10);
  time+=60000;assert.equal((await post()).status,200);
});
test('upstream quota and timeout give recoverable responses',async t=>{
  const limited=await fixture(t,{upstream:async()=>new Response(null,{status:429})});
  assert.equal((await limited()).status,429);
  const slow=await fixture(t,{timeoutMs:20,upstream:(_,opts)=>new Promise((_,reject)=>{
    opts.signal.addEventListener('abort',()=>reject(opts.signal.reason));
  })});
  const r=await slow();assert.equal(r.status,504);assert.deepEqual(await r.json(),{code:'timeout'});
});
test('cancelling an upload releases one of two concurrent upstream slots',async t=>{
  let n=0,ready,ended;const started=new Promise(r=>ready=r),aborted=new Promise(r=>ended=r);
  const post=await fixture(t,{upstream:(_,opts)=>{
    if(++n===3)return envelope(suggestion());
    if(n===2)ready();
    return new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>{reject(opts.signal.reason);ended();}));
  }});
  const a=new AbortController(),b=new AbortController();
  const p=post(undefined,{signal:a.signal}).catch(e=>e.name);
  const q=post(undefined,{signal:b.signal}).catch(e=>e.name);
  try{
    await started;assert.equal((await post()).status,429);
    a.abort();await aborted;assert.equal(await p,'AbortError');
    assert.equal((await post()).status,200);
  }finally{a.abort();b.abort();await q;}
});
test('microphone permission arriving after cancellation releases every track',async t=>{
  let grant,stopped=0;
  const original=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:()=>new Promise(r=>grant=r)}}});
  t.after(()=>original?Object.defineProperty(globalThis,'navigator',original):delete globalThis.navigator);
  const control=new AbortController();const pending=recordEstimate(control.signal,()=>assert.fail());
  control.abort();grant({getTracks:()=>[{stop(){stopped++;}},{stop(){stopped++;}}]});
  await assert.rejects(pending);assert.equal(stopped,2);
});

