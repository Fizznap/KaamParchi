import {newOrder,transition,completeDraft,money,ceiling,fixed,total,balance,amountOK,MAX} from './order.js';
import {parseEstimate,parseAmount,parseDecision,parseWorkAction,changeReason,amountChoices,fieldAmounts,spoken} from './language.js';
import {cloudCopy,recordEstimate,cloudRequest,draftReadings} from './cloud.js';
import {permission,resetPermissions} from './privacy.js';
import {translateCaption as lookupCaption} from './captions.js';
import {speak as readAloud,listen as recognize,stopVoice,speechInputAvailable} from './voice.js';
import {receiptDetails,receiptFile} from './receipt-slip.js';
import {paintIcons,icon} from './icons.js';

const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const orderKey='kaamparchi.order.v2', prefKey='kaamparchi.languages.v2';
function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
let order=read(orderKey)||newOrder();
const storedLanguages=read(prefKey);
let prefs={worker:storedLanguages?.worker||'hi',customer:storedLanguages?.customer||'mr',online:false};
function saveLanguages(){persist(prefKey,{worker:prefs.worker,customer:prefs.customer});}

const languages={hi:'हिन्दी',mr:'मराठी',en:'English'};
const english={hi:'Hindi',mr:'Marathi',en:'English'};
const fields=['job','visit','labour','parts'];
const labels={job:'Job description',visit:'Visit charge',labour:'Labour',parts:'Parts limit'};
const numberField=(id,label,value='')=>'<label>'+label+' (₹)<input id="'+id+'" inputmode="numeric" type="number" min="0" max="'+MAX+'" step="1" value="'+esc(value)+'" required></label>';
const jobKey=()=>order.draft.job;
let lastCaption=null, captionTimer, captionController, captionVersion=0;
let cloudEnabled=false, cloudSession=null;
let tries=0,askField=null,ambiguous=null,mode='idle',handsFree=false,dialogSave=null,turn=0;
const draftPartial=()=>fields.some(k=>order.draft[k]!==null&&order.draft[k]!=='');
const actor=()=>['handover','changeReview'].includes(order.stage)?'customer':'worker';
const roleLang=()=>prefs[actor()];
const display=(n)=>n==null?'—':money(n);
const dateStr=t=>new Date(t).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
const titles={
 draft:['Create an estimate','Say the work, visit charge, labour and parts limit.','Start speaking','Enter details'],
 review:['Check the estimate','Listen to the amounts. Confirm them or correct one field.','Read and confirm','Edit details'],
 handover:['Pass the phone','The customer can hear the estimate and decide.','Hear estimate','View agreement'],
 active:['Work in progress','Describe a change, or finish with the actual parts cost.','Speak an update','Enter update'],
 changeReview:['Approve the change?','Pass the phone to the customer before the work continues.','Hear proposal','View change'],
 bill:['Record the payment','Say how much you received, including zero if unpaid.','Speak payment','Enter payment'],
 paymentReview:['Confirm payment','Check the amount received before issuing the receipt.','Read and confirm','Edit payment'],
 receipt:['Your receipt is ready','Replay the agreement, final charges and remaining balance.','Replay receipt','Share receipt']
};
const names={draft:'Draft',review:'Draft',handover:'For approval',active:'Agreed',changeReview:'Change pending',bill:'Final bill',paymentReview:'Payment pending',receipt:'Receipt'};
function persist(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{$('saved').textContent='Device storage unavailable';return false;}}
function message(text){$('status').textContent=text||'';$('status').hidden=!text;}
function move(action,data={}){
  const stored=read(orderKey);
  if(stored && (stored.id!==order.id || (stored.revision||0)!==(order.revision||0))){
    if(order.id!==stored.id){resetPermissions();labelCache.clear();prefs.online=false;}order=stored;stop();askField=null;ambiguous=null;lastCaption=null;render();
    throw Error('This job changed in another tab. Review the current step.');
  }
  const next=transition(order,action,data);
  next.revision=(order.revision||0)+1;
  if(action==='draft'&&data.job)next.jobLang=prefs.worker;
  if((action==='propose'||action==='finish')&&next.stage==='changeReview')next.changes.at(-1).lang=prefs.worker;
  order=next;persist(orderKey,order);askField=null;ambiguous=null;tries=0;message('');render();
}
function stop(){
  if(cloudSession){
    cloudSession.controller.abort();cloudSession=null;message('');render();
  }
  turn++;handsFree=false;mode='idle';stopVoice();paintMic();}
function paintMic(){
  const active=mode!=='idle';$('mic').classList.toggle('listening',mode==='listening');
  $('mic').innerHTML=icon(active?'stop':order.stage==='receipt'?'volume':'mic')+'<span>'+esc(active?(mode==='listening'?'Listening…':'Stop playback'):titles[order.stage][2])+'</span>';
}
function line(label,value,cls=''){return '<div class="row '+cls+'"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';}
function btn(key,title,cls='plain'){return '<button class="'+cls+'" data-do="'+key+'">'+esc(title)+'</button>';}
function op(title,body,actions=''){return '<h2>'+esc(title)+'</h2>'+body+(actions?'<div class="actions">'+actions+'</div>':'');}
function stageIndex(){return {draft:0,review:0,handover:1,active:2,changeReview:2,bill:3,paymentReview:3,receipt:3}[order.stage];}
function issuedSlip(slip){
  let html='<div class="issued-slip"><div class="slip-id">KaamParchi · '+esc(slip.id)+'</div><h3>'+esc(slip.job)+'</h3><p class="slip-date">Issued '+esc(slip.issued)+'</p>';
  for(const section of slip.sections){
    html+='<section class="slip-section"><h4>'+esc(section.title)+'</h4>';
    if(section.date)html+='<p class="slip-date">'+esc(section.date)+'</p>';
    for(const row of section.rows)html+=line(row.label,row.value,row.strong?'sumrow':'');
    if(section.note)html+='<p class="slip-note">'+esc(section.note)+'</p>';
    html+='</section>';
  }
  return html+'</div>';
}
function render(){
  const s=order.stage;const [title,copy,,manual]=titles[s];
  $('today').textContent=new Date().toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'long'});
  const index=stageIndex();
  document.querySelector('.steps').innerHTML=['Estimate','Agreement','Work','Receipt'].map((l,i)=>'<li class="'+(i===index?'now':i<index?'done':'')+'" '+(i===index?'aria-current="step"':'')+'><b>'+(i<index?'✓':i+1)+'</b>'+l+'</li>').join('');
  $('hero-title').textContent=title;$('hero-copy').textContent=copy;
  $('role').textContent=(actor()==='customer'?'Customer':'Worker')+' · '+languages[roleLang()];
  $('manual').textContent=manual;paintMic();
  $('workerLang').textContent='Worker · '+languages[prefs.worker];$('customerLang').textContent='Customer · '+languages[prefs.customer];
  $('sliptag').textContent=names[s];
  const d=order.draft;
  let slip='<div class="slip-id">'+esc(order.id)+'</div><h3>'+esc(d.job||'New work order')+'</h3>';
  slip+=line('Visit charge',display(d.visit))+line('Labour',display(d.labour))+line(order.original?'Approved parts limit':'Parts up to',display(order.cap??d.parts));
  if(order.original){slip+=line('Original maximum',money(d.visit+d.labour+d.parts));}
  slip+=line('Maximum total',completeDraft(d)?money(ceiling(order)):'—','sumrow');
  if(order.actual!==null)slip+=line('Actual parts',money(order.actual))+line('Final charges',money(total(order)));
  if(order.changes.length)slip+='<ul class="changes">'+order.changes.map(c=>'<li>'+esc(money(c.from)+' → '+money(c.to)+' · '+c.status)+'<br>'+esc(c.reason)+'</li>').join('')+'</ul>';
  $('slip').innerHTML=s==='receipt'?issuedSlip(receiptDetails(order)):slip;$('samplebox').hidden=Boolean(draftPartial()||order.original);
  let panel='';
  if(ambiguous){panel=op('Which amount did you mean?','<p>'+esc(spoken(roleLang(),'choose',{choices:ambiguous.choices,field:ambiguous.field}))+'</p>',ambiguous.choices.map((n,i)=>btn('choice'+i,money(n),'plain option')).join(''));}
  else if(s==='draft'&&draftPartial())panel=op('Complete the estimate','<p class="opcopy">'+esc(spoken(roleLang(),'missing',{field:askField||fields.find(k=>d[k]===null||d[k]==='')||'job'}))+'</p>',btn('editForm','Enter details'));
  else if(s==='review')panel=op('Worker review',line('Visit + labour',money(fixed(order)))+line('Maximum total',money(ceiling(order))),btn('workerConfirm','Confirm estimate','solid')+btn('editForm','Correct a field'));
  else if(s==='handover'){
    const copy=customerChoices(ceiling(order));
    panel=op(copy.title,'<p class="opcopy">'+esc(spoken(roleLang(),'customer',{...d,job:''}))+'</p>',
      btn('agree',copy.approve,'decision')+btn('declineEstimate',copy.decline,'decision')+btn('edit',copy.edit));
  }
  else if(s==='active')panel=op('Job actions',line('Approved maximum',money(ceiling(order))),btn('proposeForm','Propose a change')+btn('finishForm','Finish job','solid'));
  else if(s==='changeReview'){
    const c=order.changes.at(-1);
    const copy=customerChoices(fixed(order)+c.to,ceiling(order));
    panel=op(copy.title,'<p class="opcopy">'+esc(c.reason)+'</p><div class="proposal">'+line('Currently approved',money(ceiling(order)))+line('Parts limit',money(c.from)+' → '+money(c.to))+line('Increase','+'+money(c.to-c.from))+line('Proposed maximum',money(fixed(order)+c.to))+'</div>',btn('approveChange',copy.approve,'decision')+btn('decline',copy.decline,'decision')+btn('discuss',copy.question));
  } else if(s==='bill')panel=op('Final charges',line('Visit charge',money(d.visit))+line('Labour',money(d.labour))+line('Actual parts',money(order.actual))+line('Final bill',money(total(order)),'sumrow'),btn('paymentForm','Enter payment','solid'));
  else if(s==='paymentReview')panel=op('Payment review',line(order.method+' received',money(order.offered))+line('Balance after payment',money(total(order)-order.offered)),btn('pay','Confirm payment','solid')+btn('paymentForm','Correct amount'));
  else if(s==='receipt')panel=op('Dated receipt',line('Final bill',money(total(order)))+line('Balance due',money(balance(order)),'sumrow'),btn('share','Share or download receipt','solid')+btn('customerReplay','Replay for customer')+btn('new','New work order'));
  if(cloudEnabled && cloudCopy[prefs.worker] && ['draft','review'].includes(s) && !ambiguous){
    const copy=cloudCopy[prefs.worker];
    const controls=cloudSession?(cloudSession.finish?btn('cloudFinish',copy.finish,'solid'):'')+btn('cloudCancel',copy.cancel):btn('cloudStart',copy.start);
    panel+='<div class="actions">'+controls+'</div>';
  }
  $('operation').innerHTML=panel;$('operation').hidden=!panel;showCaption();
  if(s==='changeReview'&&!ambiguous){
    const proposal=order.changes.at(-1),reasonElement=$('operation').querySelector('.opcopy');
    const listener=prefs.customer,source=proposal.lang||prefs.worker;
    if(listener!==source){
      const detail=document.createElement('p');detail.className='opcopy';detail.lang=listener;
      detail.textContent=english[listener]+' · Translating the reason…';reasonElement.after(detail);
      translatedLabel(proposal.reason,source,listener).then(text=>{
        if(detail.isConnected)detail.textContent=english[listener]+' · '+(text||'Translation unavailable. Ask the worker before deciding.');
      });
    }
    const question=document.createElement('p');question.className='opcopy';question.lang=listener;
    question.textContent=promptText(listener);$('operation').querySelector('.actions').before(question);
  }
}
function permits(who,service){return permission(order.id,who,prefs[who],service);}
function listenAs(who,handlers){
  if(!permits(who,'audio')){handlers.failure('not-allowed');return;}
  recognize(prefs[who],handlers);
}
function speakAs(who,text,lang,done,failed){
  readAloud(text,lang,done,()=>{
    if(lang!=='mr'||!cloudEnabled||!permission(order.id,who,lang,'openaiTts')){failed?.();return;}
    const job=order.id;
    fetch('/api/speech?lang=mr',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})})
      .then(response=>{if(!response.ok)throw Error('speech unavailable');return response.blob();})
      .then(blob=>{
        if(job!==order.id)return;
        const url=URL.createObjectURL(blob),audio=new Audio(url);
        const cleanup=()=>URL.revokeObjectURL(url);
        audio.onended=()=>{cleanup();done?.();};
        audio.onerror=()=>{cleanup();failed?.();};
        audio.play().catch(()=>{cleanup();failed?.();});
      }).catch(()=>failed?.());
  },()=>permits(who,'voice'));
}
async function translateCaption(text,from,to,options,who){
  const job=order.id,lang=prefs[who];
  const local=await lookupCaption(text,from,to,{online:false,signal:options.signal});
  if(local || job!==order.id || lang!==prefs[who] || options.signal?.aborted || !options.online || !prefs.online)return local;
  if(!permission(job,who,lang,'captions',from+'>'+to))return null;
  return lookupCaption(text,from,to,options);
}
function promptKey(){return {draft:'start',review:'estimate',handover:'customer',active:'active',changeReview:'change',bill:'bill',paymentReview:'payment',receipt:'receipt'}[order.stage];}
function promptText(lang,description='',reason=''){
  if(ambiguous)return spoken(lang,'choose',{choices:ambiguous.choices,field:ambiguous.field});
  if(askField)return spoken(lang,'missing',{field:askField});
  const p=order.changes.at(-1)||{};
  return spoken(lang,promptKey(),{...order.draft,job:description,parts:order.cap??order.draft.parts,oldParts:p.from,newParts:p.to,reason,actual:order.actual,paid:order.offered??order.paid,originalParts:order.original?.parts,changes:order.changes});
}
function showCaption(){
  const c=lastCaption;
  if(!c){$('captionpanel').innerHTML='<div class="captionbox"><strong>Voice prompt · '+english[roleLang()]+'</strong><p lang="'+roleLang()+'">'+esc(promptText(roleLang()))+'</p></div>';return;}
  $('captionpanel').innerHTML='<div class="captionbox"><strong>'+esc(c.role+' · '+english[c.from]+(c.partial?' · live':' · heard'))+'</strong><p lang="'+c.from+'">'+esc(c.text)+'</p><p><strong>'+esc(english[c.to]+' caption')+'</strong></p><p lang="'+c.to+'">'+esc(c.translation)+'</p></div>';
}
function updateCaption(text,who,partial=false){
  const from=prefs[who],to=prefs[who==='worker'?'customer':'worker'];
  const job=order.id,current=++captionVersion;
  clearTimeout(captionTimer);captionController?.abort();
  captionController=new AbortController();
  lastCaption={text,role:who==='worker'?'Worker':'Customer',from,to,partial,translation:'Translating…'};
  showCaption();
  const run=async()=>{
    if(job!==order.id||current!==captionVersion||!lastCaption||lastCaption.text!==text)return;
    let res;try{res=await translateCaption(text,from,to,{online:prefs.online,signal:captionController.signal},who);}catch{}
    if(current!==captionVersion||!lastCaption)return null;
    lastCaption.translation=res?.text||(prefs.online?'Translation unavailable. Replay or rephrase.':'Open translation in Caption settings for other phrases.');
    showCaption();return res?.text;
  };
  if(partial){captionTimer=setTimeout(run,450);return;}
  return run();
}
function customerChoices(proposed,existing=null){
  const cap=money(proposed),keep=existing===null?'':money(existing);
  return {
    hi:{title:'ग्राहक का निर्णय',approve:cap+' तक मंज़ूर',decline:keep?'अस्वीकार · '+keep+' तक ही':'अनुमान अस्वीकार',edit:'बदलाव माँगें',question:'सवाल पूछें'},
    mr:{title:'ग्राहकाचा निर्णय',approve:cap+' पर्यंत मान्य',decline:keep?'नकार · '+keep+' कायम':'अंदाज नाकारा',edit:'बदल मागा',question:'प्रश्न विचारा'},
    en:{title:'Customer decision',approve:'Approve up to '+cap,decline:keep?'Decline · keep '+keep:'Decline estimate',edit:'Request change',question:'Ask a question'}
  }[prefs.customer];
}
function failureText(why,lang){
  const kind=['not-allowed','service-not-allowed'].includes(why)?'denied':
    why==='network'?'network':['no-speech','unclear'].includes(why)?'silence':'unavailable';
  const messages={
    denied:['माइक की अनुमति नहीं मिली। स्क्रीन पर चुनें या रकम भरें।','माइकची परवानगी मिळाली नाही. स्क्रीनवर निवडा किंवा रक्कम भरा.','Microphone access was declined. Use the on-screen choices or type the amount.'],
    network:['नेटवर्क नहीं मिला। रकम भरें या कनेक्शन मिलने पर फिर बोलें।','नेटवर्क मिळाले नाही. रक्कम भरा किंवा नेटवर्क आल्यावर पुन्हा बोला.','Connection lost. Enter the amount or retry when connected.'],
    silence:['साफ़ सुनाई नहीं दिया। फिर बोलें या स्क्रीन पर चुनें।','स्पष्ट ऐकू आले नाही. पुन्हा बोला किंवा स्क्रीनवर निवडा.','No clear answer. Speak again or choose on screen.'],
    unavailable:['माइक उपलब्ध नहीं है। स्क्रीन पर चुनें या लिखें।','माइक उपलब्ध नाही. स्क्रीनवर निवडा किंवा लिहा.','Microphone unavailable. Choose on screen or type.']
  };
  return messages[kind][lang==='hi'?0:lang==='mr'?1:2];
}
function micFailure(why){
  mode='idle';paintMic();tries++;
  const retryable=['no-speech','unclear'].includes(why);
  const explanation=failureText(why,roleLang());
  if(!retryable||tries>=2){
    stop();message(explanation);
    if(retryable&&['draft','review','bill','active'].includes(order.stage))manualEntry();
    return;
  }
  message(explanation);if(handsFree)runVoice();
}
function startListening(who=actor(),onFinal=handleUtterance){
  mode='listening';paintMic();listenAs(who,{
    ready:()=>{mode='listening';paintMic();},
    partial:text=>updateCaption(text,who,true),
    final:(text,alts)=>{mode='idle';paintMic();updateCaption(text,who);try{onFinal(text,alts);}catch(e){stop();message(e.message);}},
    failure:micFailure
  });
}
const labelCache=new Map();
async function translatedLabel(text,from,to){
  if(!text||from===to)return text;
  const key=JSON.stringify([text,from,to,prefs.online]);
  if(labelCache.has(key))return labelCache.get(key);
  const work=translateCaption(text,from,to,{online:prefs.online},'worker').then(r=>r?.text||'').catch(()=>'');
  labelCache.set(key,work);
  const result=await work;if(!result)labelCache.delete(key);
  return result;
}
async function runVoice(playOnly=false,overrideLang){
  const current=++turn;
  const who=actor(),lang=overrideLang||prefs[who],p=order.changes.at(-1);
  mode='speaking';paintMic();
  const [job,reason]=await Promise.all([
    ['review','handover','receipt'].includes(order.stage)?translatedLabel(jobKey(),order.jobLang||prefs.worker,lang):'',
    order.stage==='changeReview'?translatedLabel(p.reason,p.lang||prefs.worker,lang):''
  ]);
  if(current!==turn)return;
  const prefix=(order.stage==='handover'||order.stage==='changeReview')&&handsFree?spoken(prefs.worker,'handoff'):'';
  function onReadbackFailure(who=overrideLang?'customer':actor()){
    if(current!==turn)return;
    stop();
    if(who==='customer' && order.stage==='handover'){
      const guidance={
        hi:'ग्राहक, स्क्रीन पर हिन्दी में अनुमान पढ़ें। मंज़ूर करने या बदलाव माँगने के लिए बटन दबाएँ।',
        mr:'ग्राहकांनी स्क्रीनवरील मराठी अंदाज वाचावा. मान्य किंवा नकार देण्यासाठी योग्य बटण दाबा.',
        en:'Customer, read the estimate on screen, then tap approve, decline or request a change.'
      };
      message(guidance[prefs.customer]);return;
    }
    const prompt={
      hi:'आवाज़ नहीं आई। रकम देखकर फिर सुनें या स्क्रीन पर विकल्प चुनें।',
      mr:'आवाज ऐकू आला नाही. रक्कम पाहा. पुन्हा ऐका किंवा स्क्रीनवर पर्याय निवडा.',
      en:'Readback failed. Replay the prompt or choose on screen.'
    };
    message(prompt[lang]);
  }
  const sayPrompt=()=>{
    if(current!==turn)return;
    speakAs(overrideLang?'customer':who,promptText(lang,job,reason),lang,()=>{
      if(current!==turn)return;
      mode='idle';paintMic();
      if(!playOnly&&handsFree&&order.stage!=='receipt')startListening(who);
      else handsFree=false;
    },()=>onReadbackFailure(who));
  };
  if(prefix)speakAs('worker',prefix,prefs.worker,sayPrompt,()=>onReadbackFailure('worker'));else sayPrompt();
}
function continueVoice(){if(handsFree)runVoice();}
function next(action,data){move(action,data);continueVoice();}
function rejectInput(){micFailure('unclear');}
function amountMethod(text){return /नकद|नगद|रोख|कॅश|कैश|cash/i.test(text)?'Cash':/यूपीआई|युपीआय|upi/i.test(text)?'UPI':'Payment';}
function disambiguate(values,apply,field){
  const choices=[...new Set(values.filter(amountOK))];
  if(choices.length<2)return false;
  ambiguous={choices,apply,field};render();continueVoice();return true;
}
function handleUtterance(text,alts){
  if(ambiguous){
    const n=parseAmount(text);if(!ambiguous.choices.includes(n)){rejectInput();return;}
    const apply=ambiguous.apply;ambiguous=null;apply(n);return;
  }
  const decision=parseDecision(text),s=order.stage;
  if(decision==='replay'){runVoice();return;}
  if(['review','handover','changeReview','paymentReview'].includes(s)&&decision==='approve'){
    if(alts.some(t=>['decline','edit'].includes(parseDecision(t)))){rejectInput();return;}
    if(s==='review')next('workerConfirm');
    else if(s==='handover')next('agree');
    else if(s==='changeReview')next('decision',{approve:true});
    else next('pay');return;
  }
  if(s==='changeReview'&&decision==='decline'){next('decision',{approve:false});return;}
  if(s==='handover'&&['decline','edit'].includes(decision)){next(decision==='decline'?'declineEstimate':'edit');return;}
  if(s==='paymentReview'&&['decline','edit'].includes(decision)){next('editPayment');return;}
  if(s==='draft'||s==='review'){
    const parsed=parseEstimate(text);
    if(s==='review'&&decision==='edit'){next('edit');return;}
    if(askField==='job'&&!parsed.job&&!Object.keys(parsed).length&&text.trim().length>2)parsed.job=text.trim();
    if(askField&&askField!=='job'&&parsed[askField]==null){
      const values=fieldAmounts(text,askField,askField).filter(amountOK);
      if(values.length===1)parsed[askField]=values[0];
    }
    const uncertain=fields.filter(k=>k!=='job').map(k=>{
      const values=[text,...alts].flatMap(t=>fieldAmounts(t,k,askField)).filter(amountOK);
      return {k,values:[...new Set(values)]};
    }).filter(x=>x.values.length>1);
    function commit(){
      if(!Object.keys(parsed).length){rejectInput();return;}
      move('draft',parsed);
      if(order.stage==='draft')askField=fields.find(k=>order.draft[k]==null||order.draft[k]==='');
      render();continueVoice();
    }
    function resolve(i){
      if(i>=uncertain.length){commit();return;}
      const {k,values}=uncertain[i];disambiguate(values,n=>{parsed[k]=n;resolve(i+1);},k);
    }
    resolve(0);return;
  }
  if(s==='active'||s==='bill'||s==='paymentReview'){
    const act=s==='active'?parseWorkAction(text):'payment';
    if(!act){rejectInput();return;}
    const apply=n=>{
      if(act==='payment')next('offer',{amount:n,method:amountMethod(text)});
      else if(act==='finish')next('finish',{amount:n});
      else next('propose',{amount:n,reason:changeReason(text)||text});
    };
    if(disambiguate(amountChoices(alts),apply))return;
    const n=parseAmount(text);
    if(n===null){rejectInput();return;}
    apply(n);return;
  }
  rejectInput();
}
function closeDialog(){if($('dialog').open)$('dialog').close();}
function modal(title,html,label,save){
  stop();
  $('modalTitle').textContent=title;$('modalbody').innerHTML=html;$('modalerror').textContent='';
  $('submit').textContent=label||'';$('submit').hidden=!label;dialogSave=save;
  if(!$('dialog').open)$('dialog').showModal();
}
$('close').onclick=closeDialog;
$('dialog').addEventListener('close',()=>{stop();dialogSave=null;});
$('modalform').onsubmit=async e=>{
  e.preventDefault();if(!dialogSave)return;
  const handler=dialogSave;
  try{await handler();}catch(error){$('modalerror').textContent=error.message;}
};
function formMove(action,data){
  move(action,data);closeDialog();
  setTimeout(()=>{if(!document.querySelector('dialog[open]'))runVoice(true);},50);
}
function manualEdit(){
  const d=order.draft;
  modal('Estimate details','<div class="fieldgrid"><label class="wide">Job description<input id="job" value="'+esc(d.job)+'" maxlength="180" required></label>'+numberField('visit','Visit charge',d.visit)+numberField('labour','Labour',d.labour)+numberField('parts','Parts up to',d.parts)+'</div>','Review estimate',()=>{
    const job=$('job').value.trim();if(!job)throw Error('Enter the work to be done.');
    formMove('draft',{job,visit:$('visit').valueAsNumber,labour:$('labour').valueAsNumber,parts:$('parts').valueAsNumber});
  });
  const missing=askField||fields.find(k=>d[k]===null||d[k]==='');
  if(missing)$(missing)?.focus();
}
function proposeForm(){
  modal('Propose a change','<p class="modalcopy">Approved parts limit '+money(order.cap)+'. The customer will hear the revised maximum.</p><div class="fieldgrid"><label class="wide">Why is the change needed?<input id="reason" maxlength="200" required></label>'+numberField('price','New parts limit')+'</div>','Ask customer',()=>formMove('propose',{amount:$('price').valueAsNumber,reason:$('reason').value.trim()}));
}
function finishForm(){
  modal('Finish the job','<p class="modalcopy">Enter what the parts actually cost. The approved limit is '+money(order.cap)+'.</p><div class="fieldgrid">'+numberField('price','Actual parts')+'</div>','Review charges',()=>formMove('finish',{amount:$('price').valueAsNumber}));
}
function paymentForm(){
  modal('Record payment','<p class="modalcopy">Final bill '+money(total(order))+'. Enter zero if no payment was received.</p><div class="fieldgrid">'+numberField('price','Received',order.offered??'')+'<label>Method<select id="method"><option>Cash</option><option>UPI</option><option>Bank transfer</option><option>Other</option></select></label></div>','Review payment',()=>formMove('offer',{amount:$('price').valueAsNumber,method:$('method').value}));
  if(['Cash','UPI','Bank transfer','Other'].includes(order.method))$('method').value=order.method;
}
function options(current){return Object.entries(languages).map(([code,name])=>'<option value="'+code+'" '+(current===code?'selected':'')+'>'+name+'</option>').join('');}
function preferences(){
  modal('Conversation languages','<div class="fieldgrid"><label>Worker hears<select id="wl">'+options(prefs.worker)+'</select></label><label>Customer hears<select id="cl">'+options(prefs.customer)+'</select></label></div><label class="check"><input type="checkbox" id="online" '+(prefs.online?'checked':'')+'>Translate open-ended speech online</label><p class="subtle">When enabled, spoken text is sent to MyMemory for translation. Built-in Hindi–Marathi repair phrases and price readbacks work without this service. Browser voice input may use your device’s speech service.</p>','Save languages',()=>{
    resetPermissions();labelCache.clear();
    prefs={worker:$('wl').value,customer:$('cl').value,online:$('online').checked};saveLanguages();
    ++captionVersion;clearTimeout(captionTimer);captionController?.abort();lastCaption=null;closeDialog();render();
  });
}
function talk(){
  const first=actor();
  modal('Talk to each other','<div class="fieldgrid"><label class="wide">Who is speaking?<select id="talkrole"><option value="worker">Worker · '+languages[prefs.worker]+'</option><option value="customer">Customer · '+languages[prefs.customer]+'</option></select></label><label class="wide">Original words<textarea rows="2" id="utterance" placeholder="Speak or type a question"></textarea></label></div><div class="actions"><button type="button" class="solid" id="talkmic">'+icon('mic')+'Speak</button><button type="button" class="plain" id="talkstop">Stop</button></div><div id="talkresult" class="proposal" aria-live="polite">Your translated caption appears here.</div><div class="actions"><button type="button" id="hearcaption" class="plain" disabled>Hear translation</button></div><p class="subtle">Conversation only. Use the approval controls to agree on a price.</p>','',null);
  $('talkrole').value=first;
  let seq=0,delay,aborter,translated='',target='';
  const current=()=>document.querySelector('#talkrole');
  const selector=current();
  const onlineLabel=document.createElement('label');onlineLabel.className='check';
  onlineLabel.innerHTML='<input type="checkbox" id="talkonline"> Use online translation for open-ended speech <small>(sends text to MyMemory)</small>';
  $('talkresult').after(onlineLabel);$('talkonline').checked=prefs.online;
  $('talkonline').onchange=()=>{
    prefs.online=$('talkonline').checked;resetPermissions();labelCache.clear();
    translate($('utterance').value,true);
  };
  function translate(text,partial){
    const local=++seq;clearTimeout(delay);aborter?.abort();aborter=new AbortController();translated='';$('hearcaption').disabled=true;
    const who=selector.value,from=prefs[who];target=prefs[who==='worker'?'customer':'worker'];
    $('utterance').value=text;$('talkresult').textContent=text?'Translating…':'Your translated caption appears here.';
    if(!text.trim())return;
    const go=async()=>{
      if(local!==seq||current()!==selector||!$('dialog').open)return;
      let res;try{res=await translateCaption(text,from,target,{online:prefs.online,signal:aborter.signal},who);}catch{}
      if(local!==seq||current()!==selector||!$('dialog').open)return;
      translated=res?.text||'';
      lastCaption={text,role:who==='worker'?'Worker':'Customer',from,to:target,partial,translation:translated||(prefs.online?'Translation unavailable. Try a shorter phrase.':'Phrase unavailable. Enable online captions in Caption settings.')};
      $('talkresult').textContent=english[target]+' · '+lastCaption.translation;$('hearcaption').disabled=!translated;showCaption();
      if(!partial&&translated)speakAs(who==='worker'?'customer':'worker',translated,target,null,()=>{$('modalerror').textContent='Translation is shown. A matching read-aloud voice is unavailable.';});
    };
    if(partial)delay=setTimeout(go,430);else go();
  }
  $('talkrole').onchange=()=>{stopVoice();translate('',false);$('talkmic').textContent='Speak';};
  $('talkstop').onclick=()=>{stopVoice();$('talkmic').textContent='Speak';};
  $('utterance').oninput=e=>translate(e.target.value,true);
  $('hearcaption').onclick=()=>translated&&speakAs(selector.value==='worker'?'customer':'worker',translated,target);
  $('talkmic').onclick=()=>{
    $('modalerror').textContent='';$('talkmic').textContent='Listening…';
    listenAs(selector.value,{partial:t=>translate(t,true),final:t=>{translate(t,false);$('talkmic').textContent='Speak';},
      failure:r=>{$('talkmic').textContent='Speak';$('modalerror').textContent=failureText(r,prefs[selector.value]);}});
  };
  $('dialog').addEventListener('close',()=>{seq++;clearTimeout(delay);aborter?.abort();},{once:true});
}
let preparedReceipt;
async function share(){
  if(order.stage!=='receipt')return;
  const current=order;
  modal('Export work slip','<p class="slip-id">'+esc(current.id)+'</p><div class="actions"><button type="button" class="solid" id="sharePdf" hidden>Share PDF</button><button type="button" class="plain" id="downloadPdf" disabled>Download PDF</button><button type="button" class="plain" id="printSlip">Print</button></div><p id="pdfStatus" role="status">Preparing receipt…</p>','',null);
  const download=$('downloadPdf'),nativeShare=$('sharePdf'),status=$('pdfStatus');
  $('printSlip').onclick=()=>{closeDialog();window.print();};
  try{
    if(preparedReceipt?.order!==current)preparedReceipt={order:current,file:receiptFile(receiptDetails(current))};
    const file=await preparedReceipt.file;
    if(!download.isConnected||!$('dialog').open||order!==current)return;
    status.textContent='';download.disabled=false;
    download.onclick=()=>{
      const url=URL.createObjectURL(file),link=document.createElement('a');
      link.href=url;link.download=file.name;document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    };
    if(navigator.canShare?.({files:[file]})){
      nativeShare.hidden=false;
      nativeShare.onclick=async()=>{
        try{await navigator.share({files:[file],title:'KaamParchi · '+current.id});}
        catch(error){if(error.name!=='AbortError')status.textContent='Sharing is unavailable. Choose Download PDF.';}
      };
    }
  }catch{
    if(preparedReceipt?.order===current)preparedReceipt=null;
    status.textContent='Could not prepare the PDF. Use Print to print or save the work slip.';
  }
}
function manualEntry(){
  stop();
  switch(order.stage){
    case 'draft':case 'review':manualEdit();break;
    case 'active':case 'handover':case 'changeReview':$('operation').scrollIntoView({block:'center',behavior:'smooth'});break;
    case 'bill':case 'paymentReview':paymentForm();break;
    case 'receipt':share();break;
  }
}
function currentDraft(id,revision,language){
  const stored=read(orderKey);
  return order.id===id && (order.revision||0)===revision && prefs.worker===language &&
    ['draft','review'].includes(order.stage) && (!stored || (stored.id===id && (stored.revision||0)===revision));
}
function reviewCloudDraft(text,suggestion,localOnly,id,revision,language){
  const readings=draftReadings(text,suggestion,askField), copy=cloudCopy[language];
  const inputs=fields.map(key=>{
    const {choices,needsChoice}=readings[key];
    const value=needsChoice?'':(choices[0]??order.draft[key]??'');
    const type=key==='job'?'type="text" maxlength="180"':'type="number" inputmode="numeric" min="0" max="'+MAX+'" step="1"';
    let html='<label>'+esc(copy[key])+'<input id="cloud-'+key+'" '+type+' value="'+esc(value)+'" '+(needsChoice?'required':'')+'></label>';
    if(needsChoice){
      html+='<div class="actions">'+choices.map((v,i)=>'<button type="button" class="plain option" data-pick="'+key+'" data-index="'+i+'">'+esc(key==='job'?v:money(v))+'</button>').join('')+'</div>';
    }
    return html;
  }).join('');
  modal(copy.title,'<p class="modalcopy">'+esc(text)+'</p>'+(localOnly?'<p>'+esc(copy.local)+'</p>':'')+inputs,copy.save,()=>{
    if(!currentDraft(id,revision,language)){closeDialog();return;}
    const patch={};
    for(const key of fields){
      const input=$('cloud-'+key);
      if(!input.value.trim())continue;
      if(key!=='job'&&!amountOK(input.valueAsNumber))throw Error(copy.choose);
      patch[key]=key==='job'?input.value.trim():input.valueAsNumber;
    }
    if(!Object.keys(patch).length)throw Error(copy.choose);
    formMove('draft',patch);
  });
  for(const button of $('modalbody').querySelectorAll('[data-pick]')){
    button.onclick=()=>{const {pick,index}=button.dataset;$('cloud-'+pick).value=readings[pick].choices[index];};
  }
}
async function startCloudDraft(){
  const language=prefs.worker, id=order.id, revision=order.revision||0, copy=cloudCopy[language];
  if(!copy || !cloudEnabled || !currentDraft(id,revision,language) || !permits('worker','openaiAudio'))return;
  if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder){message(copy.failed);return;}
  const session={controller:new AbortController(),finish:null};
  cloudSession=session;render();
  const current=()=>cloudSession===session && currentDraft(id,revision,language);
  try{
    const audio=await recordEstimate(session.controller.signal,finish=>{
      if(current()){session.finish=finish;render();message(copy.record);}
    });
    if(!current())return;
    session.finish=null;render();message(copy.wait);
    const {text}=await cloudRequest('transcribe',language,audio,session.controller.signal);
    if(!current())return;
    let suggestion=null;
    if(permits('worker','openaiText')){
      try{({suggestion}=await cloudRequest('extract',language,text,session.controller.signal));}
      catch{ /* Keep the transcript available to the local parser. */ }
    }
    if(!current())return;
    cloudSession=null;render();message('');
    reviewCloudDraft(text,suggestion,!suggestion,id,revision,language);
  }catch{if(current())message(copy.failed);}
  finally{if(cloudSession===session){cloudSession=null;render();}}
}
function execute(key){
  if(key==='cloudFinish'){cloudSession?.finish?.();return;}
  if(key==='cloudCancel'){stop();return;}
  if(key.startsWith('choice')&&ambiguous){
    const index=Number(key.slice(6)),a=ambiguous;stop();ambiguous=null;a.apply(a.choices[index]);return;
  }
  stop();
  switch(key){
    case 'cloudStart':startCloudDraft();return;
    case 'editForm':manualEdit();return;
    case 'proposeForm':proposeForm();return;
    case 'finishForm':finishForm();return;
    case 'paymentForm':paymentForm();return;
    case 'discuss':talk();return;
    case 'edit':move('edit');manualEdit();return;
    case 'share':share();return;
    case 'new':modal('Start a new work order?','<p>Share or download this receipt first. Starting another job replaces the current work slip on this device.</p>','Start new order',()=>{
      resetPermissions();labelCache.clear();prefs.online=false;order=newOrder();persist(orderKey,order);lastCaption=null;askField=null;ambiguous=null;closeDialog();message('');render();window.scrollTo(0,0);
    });return;
    case 'customerReplay':runVoice(true,prefs.customer);return;
    case 'approveChange':move('decision',{approve:true});break;
    case 'decline':move('decision',{approve:false});break;
    default:move(key);
  }
  runVoice(true);
}
$('operation').onclick=e=>{const b=e.target.closest('[data-do]');if(b)try{execute(b.dataset.do);}catch(error){message(error.message);}};
$('mic').onclick=()=>{if(cloudSession)stop();if(mode!=='idle'){stop();return;}if(order.stage==='receipt'){runVoice(true);return;}
  if(!speechInputAvailable){message(failureText('unavailable',roleLang()));return;}
  tries=0;handsFree=true;message('');runVoice();
};
$('manual').onclick=manualEntry;
$('sample').onclick=()=>{stop();const job=prefs.worker==='mr'?'स्वयंपाकघराचा नळ दुरुस्त करायचा आहे.':prefs.worker==='hi'?'किचन का नल ठीक करना है':'Kitchen tap repair';move('draft',{job,visit:150,labour:400,parts:300});runVoice(true);};
$('activity').onclick=()=>modal('Order activity',(order.events.length?order.events:[{at:order.created,message:'Work slip opened'}]).map(e=>'<div class="logline"><time>'+esc(dateStr(e.at))+'</time>'+esc(e.message)+'</div>').join(''),'');
$('workspace').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
$('replay').onclick=()=>{stop();runVoice(true);};$('languages').onclick=preferences;$('captionprefs').onclick=preferences;$('talkbtn').onclick=talk;
window.addEventListener('storage',e=>{if(e.key===orderKey&&e.newValue){try{const next=JSON.parse(e.newValue);stop();closeDialog();if(order.id!==next.id){resetPermissions();labelCache.clear();prefs.online=false;}order=next;askField=null;ambiguous=null;lastCaption=null;render();message('Updated from another tab.');}catch{}}});
window.addEventListener('pagehide',stop);
if(order.stage==='draft'&&draftPartial())askField=fields.find(k=>order.draft[k]===null||order.draft[k]==='')||null;
saveLanguages();paintIcons();render();persist(orderKey,order);



// This same-origin check sends no order data. A keyless/offline startup keeps the original controls.
fetch('/api/status').then(r=>r.ok?r.json():null).then(status=>{
  if(status?.enabled===true){cloudEnabled=true;render();}
}).catch(()=>{});
