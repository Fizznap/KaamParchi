import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as flush } from 'node:timers/promises';
import { newOrder, transition } from '../dist/order.js';

const key = 'kaamparchi.order.v2';
const draft = {job:'Kitchen tap repair',visit:150,labour:400,parts:300};
const handover = () => transition(transition(newOrder(),'draft',draft),'workerConfirm');
const agreed = () => transition(handover(),'agree');
const pending = () => transition(agreed(),'propose',{reason:'Valve',amount:420});

test('repeated customer approval cannot add a second event',()=>{
  for(const [order,action,data] of [[handover(),'agree',{}],[pending(),'decision',{approve:true}]]){
    const approved=transition(order,action,data);
    const snapshot=structuredClone(approved);
    assert.throws(()=>transition(approved,action,data),/step has already changed/);
    assert.deepEqual(approved,snapshot);
    assert.equal(approved.events.length,order.events.length+1);
  }
});

// Exercise the real app entry and callbacks with in-memory DOM, storage and speech ports.
// No network, microphone, browser install or npm dependencies are needed.
let boots=0;
class Element {
  innerHTML=''; classList={toggle(){}};
  querySelector(){return new Element();}
  addEventListener(){} before(){} after(){}
}
let recognition, starts=0;
class Recognition {
  start(){recognition=this;starts++;this.onstart();}
  abort(){recognition=null;}
}
async function boot(saved,failAt=0){
  starts=0;recognition=null;
  const data=new Map([[key,JSON.stringify(saved)]]);
  const elements=new Map();
  const el=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
  let utterances=0;
  globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  globalThis.document={getElementById:el,querySelector:el,querySelectorAll:()=>[],createElement:()=>new Element()};
  globalThis.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
  globalThis.speechSynthesis={getVoices:()=>[{lang:'hi-IN',localService:true},{lang:'mr-IN',localService:true}],
    speak(u){utterances++;queueMicrotask(()=>utterances===failAt?u.onerror():u.onend());},cancel(){}};
  globalThis.window={SpeechRecognition:Recognition,SpeechSynthesisUtterance,speechSynthesis,confirm:()=>true,addEventListener(){}};
  await import('../dist/app.js?boot='+ ++boots);
  return {el,read:()=>JSON.parse(data.get(key)),async mic(){el('mic').onclick();await flush();},
    async say(text){assert.ok(recognition);recognition.onresult({results:[Object.assign([{transcript:text}],{isFinal:true})]});await flush();}};
}
for(const [name,failAt] of [['handoff',1],['proposal',2]]){
  test('failed '+name+' readback keeps the change pending and mic closed',async()=>{
    const app=await boot(pending(),failAt);
    await app.mic();
    assert.equal(starts,0);assert.equal(app.read().stage,'changeReview');
    assert.equal(app.read().cap,300);assert.equal(app.read().changes.at(-1).status,'pending');
    assert.ok(app.el('status').textContent);
  });
}
test('parts 300 during a labour retry changes only parts',async()=>{
  const app=await boot(transition(newOrder(),'draft',{job:'Tap repair',visit:150,parts:250}));
  await app.mic();await app.say('parts 300');
  assert.equal(app.read().draft.labour,null);assert.equal(app.read().draft.parts,300);
  await app.say('चार सौ');assert.equal(app.read().draft.labour,400);
  await app.mic(); // stop the waiting review turn
});
test('only the ambiguous visit asks for a choice and neither price is silently applied',async()=>{
  const app=await boot(newOrder());await app.mic();
  await app.say('Kitchen tap repair visit ₹150 or ₹1,500, labour 400, parts 300');
  const choices=app.el('operation').innerHTML;
  assert.match(choices,/₹150/);assert.match(choices,/₹1,500/);assert.match(choices,/विज़िट/);
  assert.equal(app.read().draft.visit,null);
  await app.say('150');assert.deepEqual(app.read().draft,draft);
  await app.mic();
});
for(const [stage,fixture] of [['handover',handover],['paymentReview',()=>transition(transition(agreed(),'finish',{amount:280}),'offer',{amount:800,method:'Cash'})]]){
  test('reopening restores '+stage+' from localStorage without acting on it',async()=>{
    const saved=fixture();const app=await boot(saved);
    assert.deepEqual(app.read(),saved);
    assert.match(app.el('operation').innerHTML,stage==='handover'?/data-do="agree"/:/data-do="pay"/);
    assert.equal(starts,0);
  });
}

