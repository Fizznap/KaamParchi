import {amountOK} from './order.js';
import {fieldAmounts,parseEstimate,evidenceForField} from './language.js';

export const cloudCopy={
  hi:{start:'OpenAI से अनुमान बोलें',finish:'रिकॉर्डिंग पूरी करें',cancel:'रद्द करें',record:'अनुमान बोलें।',wait:'शब्द पहचाने जा रहे हैं…',failed:'ऑनलाइन आवाज़ उपलब्ध नहीं है। मुख्य माइक या स्क्रीन से अनुमान भरें।',local:'फोन के नियमों से सुझाव दिखाए गए हैं।',title:'सुने हुए खर्च जाँचें',save:'ड्राफ़्ट में रखें',choose:'राशि चुनें या टाइप करें',job:'काम',visit:'विज़िट',labour:'मज़दूरी',parts:'पार्ट्स की सीमा'},
  mr:{start:'OpenAI वापरून अंदाज सांगा',finish:'रेकॉर्डिंग पूर्ण करा',cancel:'रद्द करा',record:'अंदाज सांगा.',wait:'शब्द ओळखत आहोत…',failed:'ऑनलाइन आवाज उपलब्ध नाही. मुख्य माइक वापरा किंवा तपशील भरा.',local:'फोनवरील नियमांनुसार पर्याय दाखवले आहेत.',title:'ऐकलेले खर्च तपासा',save:'मसुद्यात ठेवा',choose:'रक्कम निवडा किंवा लिहा',job:'काम',visit:'भेट',labour:'मजुरी',parts:'सुट्या भागांची मर्यादा'}
};

// The caller owns an AbortController, including while getUserMedia is pending.
export async function recordEstimate(signal,onReady){
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  let recorder,timer;
  try{
    signal.throwIfAborted();
    const mimeType=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!mimeType)throw Error('format');
    recorder=new MediaRecorder(stream,{mimeType});
    return await new Promise((resolve,reject)=>{
      const chunks=[];let size=0;
      const finish=()=>{if(recorder.state==='recording')recorder.stop();};
      const cancel=()=>reject(Error('cancelled'));
      const lost=()=>reject(Error('microphone'));
      signal.addEventListener('abort',cancel,{once:true});
      stream.getAudioTracks().forEach(track=>track.addEventListener('ended',lost,{once:true}));
      recorder.onerror=lost;
      recorder.ondataavailable=e=>{
        size+=e.data.size;
        if(size>2097152)reject(Error('too_large'));
        else if(e.data.size)chunks.push(e.data);
      };
      recorder.onstop=()=>{
        signal.removeEventListener('abort',cancel);
        if(!size || signal.aborted)reject(Error('empty'));
        else resolve(new Blob(chunks,{type:mimeType}));
      };
      recorder.start(500);timer=setTimeout(finish,20000);onReady(finish);
    });
  }finally{
    clearTimeout(timer);
    try{if(recorder?.state==='recording')recorder.stop();}finally{stream.getTracks().forEach(t=>t.stop());}
  }
}
export async function cloudRequest(route,language,body,signal){
  const audio=route==='transcribe';
  const response=await fetch('/api/'+route+'?lang='+encodeURIComponent(language),{
    method:'POST',body:audio?body:JSON.stringify({text:body}),signal,
    headers:{'Content-Type':audio?body.type:'application/json'}
  });
  if(!response.ok)throw Error('unavailable');
  return response.json();
}
export function draftReadings(text,suggestion,requested){
  const local=parseEstimate(text);
  const result={};
  for(const key of ['job','visit','labour','parts']){
    const job=key==='job', hint=suggestion?.[key];
    const localValues=job?(local.job?[local.job]:[]):fieldAmounts(text,key,requested).filter(amountOK);
    const relevant=job || (hint && (evidenceForField(text,key,hint.evidence)??(requested===key)));
    const proposed=relevant && hint && hint.evidence?.trim() && text.includes(hint.evidence)
      ? [job?hint.value:hint.amount,...hint.alternatives].filter(v=>job?typeof v==='string' && v.trim() && hint.evidence.includes(v):amountOK(v)):[];
    const choices=[...new Set([...localValues,...proposed])];
    result[key]={choices,needsChoice:choices.length>1 || (proposed.length>0 && hint.confidence<0.8)};
  }
  return result;
}

