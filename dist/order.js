export const MAX = 999999;
export const money = n => '₹' + Number(n).toLocaleString('en-IN');
export const amountOK = n => Number.isSafeInteger(n) && n >= 0 && n <= MAX;
const stamp = () => new Date().toISOString();
export const fixed = order => order.draft.visit + order.draft.labour;
export const ceiling = order => fixed(order) + (order.cap ?? order.draft.parts);
export const total = order => fixed(order) + order.actual;
export const balance = order => total(order) - order.paid;
export const completeDraft = draft => typeof draft.job === 'string' && draft.job.trim() && ['visit','labour','parts'].every(k => amountOK(draft[k]));
export function newOrder() {
  return {id: 'KP-' + crypto.randomUUID().slice(0, 6).toUpperCase(), created: stamp(), stage: 'draft',
    draft:{job:'',visit:null,labour:null,parts:null}, original:null, cap:null, changes:[],
    actual:null, offered:null, paid:0, method:'', closed:null, events:[]};
}
function log(o, message) { o.events.push({at:stamp(),message}); }
function validAmount(n){if(!amountOK(n))throw Error('Enter a whole rupee amount from 0 to 9,99,999.');}
function propose(o, amount, reason, actual=null) {
  validAmount(amount);
  if(amount<=o.cap || !String(reason||'').trim()) throw Error('Give a reason and a parts limit above the approved cap.');
  o.changes.push({from:o.cap,to:amount,reason:reason.trim(),status:'pending',at:stamp(),decisionAt:null,actual});
  o.stage='changeReview';
  log(o,'Proposed parts limit '+money(amount));
}
// Each transition returns a new snapshot. Repeated approval/payment actions fail their stage guard.
export function transition(previous, action, data={}) {
  const o=structuredClone(previous);
  const need=(...stages)=>{if(!stages.includes(o.stage))throw Error('This step has already changed.');};
  switch(action){
    case 'draft': {
      need('draft','review');
      for(const k of ['visit','labour','parts']) if(k in data && data[k]!==null){validAmount(data[k]);o.draft[k]=data[k];}
      if('job' in data && String(data.job).trim())o.draft.job=String(data.job).trim().slice(0,180);
      o.stage=completeDraft(o.draft)?'review':'draft';
      break;
    }
    case 'workerConfirm':
      need('review');if(!completeDraft(o.draft))throw Error('Complete the estimate.');
      o.workerAt=stamp();o.stage='handover';log(o,'Worker confirmed estimate');break;
    case 'edit':
      need('review','handover');o.workerAt=null;o.stage='draft';log(o,'Estimate reopened for editing');break;
    case 'declineEstimate':
      need('handover');o.workerAt=null;o.stage='draft';log(o,'Customer declined the estimate');break;
    case 'agree':
      need('handover');if(!o.workerAt)throw Error('Worker confirmation needed.');
      o.original={...o.draft,at:stamp(),workerAt:o.workerAt};o.cap=o.original.parts;o.stage='active';
      log(o,'Customer approved '+money(ceiling(o))+' maximum');break;
    case 'propose':need('active');propose(o,data.amount,data.reason);break;
    case 'decision': {
      need('changeReview');
      const p=o.changes.at(-1);
      if(p.status!=='pending'||typeof data.approve!=='boolean')throw Error('Choose approve or decline.');
      p.decisionAt=stamp();p.status=data.approve?'approved':'declined';o.stage='active';
      if(data.approve){o.cap=p.to;if(p.actual!==null){o.actual=p.actual;o.stage='bill';}}
      log(o,'Change '+p.status+' · maximum '+money(ceiling(o)));break;
    }
    case 'finish':
      need('active');validAmount(data.amount);
      if(data.amount>o.cap){propose(o,data.amount,data.reason||'Actual parts exceed the approved limit',data.amount);break;}
      o.actual=data.amount;o.stage='bill';log(o,'Final charges '+money(total(o)));break;
    case 'offer':
      need('bill','paymentReview');validAmount(data.amount);
      if(data.amount>total(o))throw Error('Payment exceeds this bill. Enter the amount applied to this job.');
      o.offered=data.amount;o.method=data.method||'Payment';o.stage='paymentReview';break;
    case 'editPayment':need('paymentReview');o.offered=null;o.stage='bill';break;
    case 'pay':
      need('paymentReview');o.paid=o.offered;o.offered=null;o.closed=stamp();o.stage='receipt';
      log(o,'Payment confirmed '+money(o.paid)+' · balance '+money(balance(o)));break;
    default:throw Error('Unknown action');
  }
  return o;
}
export function receipt(o) {
  if(o.stage!=='receipt')return '';
  const date=t=>new Date(t).toLocaleString('en-IN');
  const d=o.original;
  return ['KaamParchi · '+o.id,date(o.closed),d.job,'',
    'Original agreement · '+date(d.at),
    'Visit '+money(d.visit)+' + labour '+money(d.labour)+' + parts up to '+money(d.parts),
    'Original maximum '+money(d.visit+d.labour+d.parts),...o.changes.map(p=>'Parts '+money(p.from)+' → '+money(p.to)+' · '+p.status+' · '+date(p.decisionAt||p.at)+' · '+p.reason),
    'Approved parts cap '+money(o.cap),'', 'Visit '+money(d.visit)+' · Labour '+money(d.labour)+' · Actual parts '+money(o.actual),
    'Final bill '+money(total(o)),o.method+' received '+money(o.paid),'Balance due '+money(balance(o))].join('\n');
}

