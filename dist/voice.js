const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
export const speechInputAvailable = Boolean(Recognition);
const locale={hi:'hi-IN',mr:'mr-IN',en:'en-IN'};
let token=0, recognizer=null, timeout, heldUtterance;
export function stopVoice(){
  token++;clearTimeout(timeout);
  if(recognizer){const old=recognizer;recognizer=null;try{old.abort();}catch{}}
  if(heldUtterance){heldUtterance=null;window.speechSynthesis?.cancel();}
}
export function speak(text,lang,after,onFailure,allowRemote=()=>false){
  stopVoice();const current=token;
  const finish=ok=>{if(current!==token)return;token++;clearTimeout(timeout);heldUtterance=null;if(!ok)window.speechSynthesis?.cancel();(ok?after:onFailure)?.();};
  if(!text||!window.speechSynthesis||!window.SpeechSynthesisUtterance){finish(false);return;}
  const u=new SpeechSynthesisUtterance(text);heldUtterance=u;u.lang=locale[lang]||lang;u.rate=.94;
  const voices=speechSynthesis.getVoices();
  const matching=voices.filter(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang);
  if(lang==='mr' && voices.length && !matching.length){finish(false);return;}
  const local=matching.filter(v=>v.localService===true);
  const preferred=local.length?local:matching;
  const match=preferred.find(v=>v.lang.toLowerCase().replace('_','-')===u.lang.toLowerCase())||preferred[0];
  if(lang==='mr')u.rate=1;
  if(match?.localService!==true && !allowRemote()){finish(false);return;}
  if(match)u.voice=match;
  u.onend=()=>finish(true);u.onerror=()=>finish(false);
  timeout=setTimeout(()=>finish(false),Math.max(15000,Math.min(90000,text.length*180)));
  try{speechSynthesis.speak(u);}catch{finish(false);}
}
export function listen(lang,{partial,final,failure,ready}){
  stopVoice();const current=token;
  const fail=why=>{if(current!==token)return;stopVoice();failure(why);};
  if(!Recognition){fail('unavailable');return;}
  try{
    const rec=new Recognition();recognizer=rec;rec.lang=locale[lang]||lang;rec.interimResults=true;rec.maxAlternatives=4;rec.continuous=false;
    rec.onstart=()=>{if(current===token)ready?.();};
    rec.onresult=e=>{
      if(current!==token)return;
      const results=Array.from(e.results);
      const top=results.map(r=>r[0]?.transcript.trim()||'').join(' ').trim();
      if(!results.every(r=>r.isFinal)){partial(top);return;}
      const last=results.at(-1);const prefix=results.slice(0,-1).map(r=>r[0].transcript).join(' ');
      const alternatives=Array.from(last||[],a=>(prefix+' '+a.transcript).trim()).filter(Boolean);
      if(!top){fail('no-speech');return;}
      stopVoice();final(top,alternatives);
    };
    rec.onerror=e=>fail(e.error||'speech error');rec.onend=()=>fail('no-speech');
    timeout=setTimeout(()=>fail('no-speech'),25000);rec.start();
  }catch{fail('unavailable');}
}

