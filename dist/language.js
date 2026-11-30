// The recognizer supplies text. Accounting and agreement never depend on a model.
const HI = [
  'शून्य एक दो तीन चार पाँच छह सात आठ नौ',
  'दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस',
  'बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस',
  'तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस',
  'चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास',
  'पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ',
  'साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर',
  'सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्नासी',
  'अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी',
  'नब्बे इक्यानवे बानवे तिरानवे चौरानवे पंचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे',
].join(' ').split(' ');

const MR = [
  'शून्य एक दोन तीन चार पाच सहा सात आठ नऊ',
  'दहा अकरा बारा तेरा चौदा पंधरा सोळा सतरा अठरा एकोणीस',
  'वीस एकवीस बावीस तेवीस चोवीस पंचवीस सव्वीस सत्तावीस अठ्ठावीस एकोणतीस',
  'तीस एकतीस बत्तीस तेहतीस चौतीस पस्तीस छत्तीस सदतीस अडतीस एकोणचाळीस',
  'चाळीस एकेचाळीस बेचाळीस त्रेचाळीस चव्वेचाळीस पंचेचाळीस सेहेचाळीस सत्तेचाळीस अठ्ठेचाळीस एकोणपन्नास',
  'पन्नास एकावन्न बावन्न त्रेपन्न चौपन्न पंचावन्न छप्पन्न सत्तावन्न अठ्ठावन्न एकोणसाठ',
  'साठ एकसष्ट बासष्ट त्रेसष्ट चौसष्ट पासष्ट सहासष्ट सदुसष्ट अडुसष्ट एकोणसत्तर',
  'सत्तर एकाहत्तर बहात्तर त्र्याहत्तर चौऱ्याहत्तर पंच्याहत्तर शहात्तर सत्त्याहत्तर अठ्ठ्याहत्तर एकोणऐंशी',
  'ऐंशी एक्याऐंशी ब्याऐंशी त्र्याऐंशी चौऱ्याऐंशी पंच्याऐंशी शहाऐंशी सत्त्याऐंशी अठ्ठ्याऐंशी एकोणनव्वद',
  'नव्वद एक्याण्णव ब्याण्णव त्र्याण्णव चौऱ्याण्णव पंच्याण्णव शहाण्णव सत्त्याण्णव अठ्ठ्याण्णव नव्याण्णव',
].join(' ').split(' ');

const normalize = text => String(text ?? '').normalize('NFKD').toLowerCase()
  .replace(/[\u093c\u200c\u200d]/gu, '')
  .replace(/[०-९]/gu, d => String('०१२३४५६७८९'.indexOf(d)));
const words = new Map();
function word(variant, value) { words.set(normalize(variant), value); }
for (const table of [HI, MR]) table.forEach(word);
'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').forEach(word);
'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((w,i) => word(w,20 + i * 10));
const variants = {
  'जीरो':0, 'ज़ीरो':0, 'पांच':5, 'छः':6, 'पन्द्रह':15,
  'सौ':100, 'सय':100, 'शंभर':100, 'शे':100, 'hundred':100, 'hundreds':100,
  'हजार':1000, 'thousand':1000, 'लाख':100000, 'lakh':100000,
  'दीड':1.5, 'डेढ़':1.5, 'ढाई':2.5, 'अडीच':2.5,
  'सव्वाशे':125, 'दीडशे':150, 'दिडशे':150, 'अडीचशे':250,
  'एकशे':100, 'दोनशे':200, 'तीनशे':300, 'चारशे':400, 'पाचशे':500,
  'सहाशे':600, 'सातशे':700, 'आठशे':800, 'नऊशे':900,
  'dedh':1.5, 'ded':1.5, 'deed':1.5, 'sau':100, 'sow':100, 'hazaar':1000, 'hazar':1000,
  'ek':1, 'do':2, 'teen':3, 'char':4, 'chaar':4, 'paanch':5, 'chhe':6,
  'saat':7, 'aath':8, 'nau':9, 'pandrah':15, 'bees':20, 'pachaas':50,
};
for (const [spelling,value] of Object.entries(variants)) word(spelling,value);

function tokenValue(token) {
  if (/^\d+$/.test(token)) return Number(token);
  return words.get(token);
}
const hundredWords = new Set(['hundred','hundreds','सौ','सय','शे','sau','sow']);
const scaleWords = new Set(['thousand','हजार','hazaar','hazar','लाख','lakh']);
function underHundred(tokens) {
  if (tokens.length === 1) return tokenValue(tokens[0]);
  const [a,b] = tokens.map(tokenValue);
  if (tokens.length === 2 && a >= 20 && a <= 90 && a % 10 === 0 && b > 0 && b < 10) return a + b;
  return null;
}
function underThousand(tokens) {
  if (!tokens.length) return 0;
  const marker = tokens.findIndex(t => hundredWords.has(t));
  if (marker >= 0) {
    const head = marker === 0 ? 1 : underHundred(tokens.slice(0,marker));
    const tail = tokens.slice(marker+1);
    const rest = tail.length ? underHundred(tail) : 0;
    if (head === null || head <= 0 || head >= 100 || rest === null || rest >= 100) return null;
    return head * 100 + rest;
  }
  const [first,...tail] = tokens;
  const head = tokenValue(first);
  const rest = underHundred(tail);
  if (tail.length && head >= 100 && head % 100 === 0 && rest !== null && rest < 100) return head + rest;
  // "one fifty" is widely used as shorthand for 150.
  if (/^(one|two|three|four|five|six|seven|eight|nine)$/.test(first)
    && rest >= 10 && rest < 100) return head * 100 + rest;
  return underHundred(tokens);
}
function numberPhrase(tokens) {
  for (const scale of [100000,1000]) {
    const marker = tokens.findIndex(t => scaleWords.has(t) && tokenValue(t) === scale);
    if (marker < 0) continue;
    const head = marker === 0 ? 1 : underThousand(tokens.slice(0,marker));
    const tail = tokens.slice(marker+1);
    const rest = tail.length ? numberPhrase(tail) : 0;
    if (head === null || head <= 0 || rest === null || rest >= scale) return null;
    return head * scale + rest;
  }
  return underThousand(tokens);
}

// Require a single complete amount. Do not silently select one number in a range or correction.
export function parseAmount(text) {
  let value = normalize(text);
  if (/[−-]\s*\d|\d\s*[.]\s*\d|(?:minus|negative|point|पैसे|पैसा|पॉइंट|दशमलव|माइनस|साढे|साडे|सवा|पौने|पावणे)/u.test(value)) return null;
  // Strip only a conventionally grouped whole-rupee number such as 1,500 or 1,25,000.
  value = value.replace(/\d[\d,]*\d/gu, n =>
    /^\d{1,3}(?:,\d{3})+$|^\d{1,2}(?:,\d{2})*,\d{3}$/u.test(n) ? n.replaceAll(',','') : n);
  const tokens = value.match(/[\p{L}\p{M}\d]+|[,;।!?。]/gu) || [];
  const groups = [];
  let run = [];
  function finish() {
    if (run.length) groups.push(run);
    run = [];
  }
  for (let i=0; i<tokens.length; i++) {
    const t = tokens[i];
    if (tokenValue(t) !== undefined) run.push(t);
    else if (t === 'and' && run.some(w => hundredWords.has(w) || scaleWords.has(w)) && tokenValue(tokens[i+1]) < 100) continue;
    else finish();
  }
  finish();
  if (groups.length !== 1) return null;
  const result = numberPhrase(groups[0]);
  return Number.isSafeInteger(result) && result >= 0 && result <= 999999 ? result : null;
}

export function amountChoices(transcripts) {
  const alternatives = Array.isArray(transcripts) ? transcripts : [transcripts];
  const amounts = [];
  for (const text of alternatives) {
    const options = String(text ?? '').split(/\s+(?:or|या|किंवा|की)\s+/iu);
    // Hindi "की" is also possessive. Treat the phrase as alternatives only when
    // both sides independently contain a clear amount.
    const choices = options.map(parseAmount);
    if (choices.length > 1 && choices.every(n => n !== null)) amounts.push(...choices);
    else {
      const n = parseAmount(text);
      if (n !== null) amounts.push(n);
    }
  }
  return [...new Set(amounts)];
}

const labels = {
  visit: ['visit','visiting','callout','विजिट','विज़िट','विजीट','व्हिजिट','व्हिजीट','भेट','भेटीचे','आने का खर्च','आने का चार्ज','येण्याचे','तपासणी'],
  labour: ['labour','labor','majdoori','majduri','मजूरी','मजदूरी','मज़दूरी','मजुरी','मजदुरी','श्रम','लेबर','लेबऱ','मजुरीचे'],
  parts: ['part','parts','materials','material','spares','पार्ट','पार्ट्स','पार्टस','पार्ट्सचा','पार्ट्सचे','पार्ट्सची','पार्टचे','पार्टचा','सामान','साहित्य','साहित्याचा','साहित्यासाठी','सुटे भाग','सामग्री','पुर्जे','पुर्जों','सामानाचा'],
};
function fieldMarkers(source) {
  const tokenMatches = [...source.matchAll(/[\p{L}\p{M}\d]+/gu)];
  const result = [];
  for (let i=0; i<tokenMatches.length; i++) {
    for (const [key,variants] of Object.entries(labels)) {
      const marker = variants.find(spelling => {
        const parts = normalize(spelling).split(' ');
        return parts.every((part,k) => normalize(tokenMatches[i+k]?.[0]) === part);
      });
      if (!marker) continue;
      const first = tokenMatches[i], last = tokenMatches[i + marker.split(' ').length - 1];
      result.push({ key, start:first.index, end:last.index + last[0].length });
      i += marker.split(' ').length - 1;
      break;
    }
  }
  return result;
}
// null means the transcript contains no known field label. Only a targeted prompt can use it.
export function evidenceForField(text,field,quote){
  const markers=fieldMarkers(text);
  if(!markers.length)return null;
  return markers.some((marker,index)=>marker.key===field &&
    text.slice(marker.start,markers[index+1]?.start??text.length).includes(quote));
}
// An unlabelled answer belongs only to the single field being requested.
export function fieldAmounts(text, field, requestedField) {
  const source = String(text ?? '');
  const markers = fieldMarkers(source);
  if (!markers.length) return field === requestedField ? amountChoices(source) : [];
  const candidates = [];
  for (const [index, marker] of markers.entries()) {
    if (marker.key !== field) continue;
    const end = markers[index + 1]?.start ?? source.length;
    candidates.push(...amountChoices(source.slice(marker.end, end)));
  }
  return [...new Set(candidates)];
}
function trimDescription(value) {
  return value.trim().replace(/^(?:(?:job|work|काम)\s*[:=]\s*)/iu,'')
    .replace(/[\s,.:;!?।|。–-]+$/gu,'').trim().slice(0,180);
}
export function parseEstimate(text) {
  const source = String(text ?? '').trim();
  const fields = {};
  const markers = fieldMarkers(source);
  const description = trimDescription(source.slice(0,markers[0]?.start ?? source.length));
  // A description may contain tool sizes. Numbers in it do not affect labelled costs.
  if (description && (markers.length || /(?:repair|fix|replace|install|service|clean|किचन|काम|ठीक|दुरुस्त|दुरुस्ती|बदल|बसव|जोड|मरम्मत|नळ|नल|टपक|लीक)/iu.test(description))) {
    fields.job = description;
  }
  const seen = new Set();
  for (const [i,marker] of markers.entries()) {
    const n = parseAmount(source.slice(marker.end, markers[i+1]?.start ?? source.length));
    if (seen.has(marker.key)) {
      if (fields[marker.key] !== n) delete fields[marker.key];
    } else if (n !== null) fields[marker.key] = n;
    seen.add(marker.key);
  }
  return fields;
}
const acts = {
  approve: ['yes','approve','approved','i approve','i agree','confirm','confirmed','correct','that is correct','yes i agree','हाँ','हां','जी हाँ','जी हां','सही है','हाँ सही है','मंज़ूर है','ठीक है','मान्य है','मुझे मान्य है','हो','होय','मान्य आहे','मला मान्य आहे','हो मान्य आहे','हो मंजूर आहे','मंजूर आहे','बरोबर आहे','हो बरोबर','ho','haan','manya aahe'],
  decline: ['no','decline','reject','i decline','i disagree','i do not agree','नहीं','नहीं चाहिए','मंजूर नहीं','मंजूर नहीं है','मान्य नहीं है','नाही','नको','मान्य नाही','मला मान्य नाही','मंजूर नाही','नाही मान्य नाही'],
  edit: ['edit','correct estimate','change','request change','change estimate','बदलें','बदलना है','बदल चाहिए','सुधार','बदल करा','बदल हवा','बदल हवे','दुरुस्ती करा'],
  replay: ['replay','repeat','read again','दोबारा','फिर से','फिर से सुनाओ','फिर से सुनाइए','दोबारा सुनाएं','पुन्हा','पुन्हा ऐकवा','पुन्हा सांगा'],
};
const cleanCommand = t => normalize(t).replace(/[^\p{L}\p{M}\d\s]+/gu,' ').replace(/\s+/g,' ').trim();
const decisions = new Map(Object.entries(acts).flatMap(([decision,list]) => list.map(s => [cleanCommand(s),decision])));
export function parseDecision(text) {
  if (/[?？]/u.test(String(text))) return null;
  return decisions.get(cleanCommand(text)) ?? null;
}
export function parseWorkAction(text) {
  const t = cleanCommand(text);
  if (/(?:नहीं|नाही|अधूरा|अपूर्ण|नको|\b(?:not|unfinished)\b)/u.test(t)) return null;
  if (/(?:\b(?:finish(?:ed)?|completed?|job done|all done)\b|काम (?:पूरा|पूर्ण|झालं|झाले|झालंय)|बिल बना|बिल करा)/u.test(t)) return 'finish';
  if (/(?:\b(?:change|replace|increase|raise|extra|new limit)\b|बदल|बढ|वाढ|सीमा|नई लिमिट|नवी मर्यादा|नवीन मर्यादा)/u.test(t)) return 'change';
  return null;
}
export function changeReason(text) {
  const source = String(text ?? '').trim();
  const first = fieldMarkers(source).find(m => m.key === 'parts');
  return trimDescription(source.slice(0,first?.start ?? source.length));
}

// Speak Indian number groups explicitly. Some device voices read currency symbols or digits separately.
export function numberWords(lang,n) {
  const locale = String(lang || 'en').split('-')[0];
  if (!Number.isSafeInteger(n) || n < 0) return '';
  if (locale !== 'mr' && locale !== 'hi') return String(n);
  const table = locale === 'mr' ? MR : HI;
  if (locale === 'mr' && n === 150) return 'दीडशे';
  if (locale === 'mr' && n === 1500) return 'दीड हजार';
  if (n < 100) return table[n];
  const magnitude = n >= 100000 ? 100000 : n >= 1000 ? 1000 : 100;
  const leading = Math.floor(n / magnitude);
  const tail = n % magnitude;
  let head;
  if (locale === 'mr' && magnitude === 100) {
    head = leading === 1 ? 'एकशे' : table[leading] + 'शे';
  } else {
    const unit = magnitude === 100000 ? 'लाख' : magnitude === 1000 ? 'हजार' : 'सौ';
    head = numberWords(locale,leading) + ' ' + unit;
  }
  return tail ? head + ' ' + numberWords(locale,tail) : head;
}
const fieldPrompts = {
  job: ['काम फिर से बताइए।','काम पुन्हा सांगा.','What needs repairing?'],
  visit: ['विज़िट का खर्च फिर से बताइए।','भेटीचे पैसे पुन्हा सांगा.','Please say the visit charge again.'],
  labour: ['मज़दूरी फिर से बताइए।','मजुरी पुन्हा सांगा.','Please say the labour charge again.'],
  parts: ['पार्ट्स की अधिकतम कीमत फिर से बताइए।','पार्ट्सची कमाल किंमत पुन्हा सांगा.','Please say the maximum parts cost again.'],
  actual: ['पार्ट्स का असली खर्च बताइए।','पार्ट्सचा प्रत्यक्ष खर्च सांगा.','How much did the parts actually cost?'],
  paid: ['कितने रुपये मिले?','किती रुपये मिळाले?','How much did you receive?'],
};
export function spoken(lang,key,d={}) {
  const locale = String(lang || 'en').split('-')[0];
  const i = locale === 'hi' ? 0 : locale === 'mr' ? 1 : 2;
  const pick = (hi,mr,en) => [hi,mr,en][i];
  const say = n => numberWords(locale,n);
  const fixed = d.visit + d.labour;
  const cap = fixed + d.parts;
  const final = fixed + d.actual;
  const old = d.oldParts ?? d.parts;
  const next = d.newParts;
  const parts = say(d.parts), visit = say(d.visit), labour = say(d.labour);
  const max = say(cap), base = say(fixed), actual = say(d.actual), total = say(final);
  const received = say(d.paid), due = say(final - d.paid);
  const sentence = value => value ? value.trim().replace(/[।.!?]+$/u,'') + '. ' : '';
  const reason = sentence(d.reason), title = sentence(d.job);
  const estimate = title + pick(
    `विज़िट ${visit}, मज़दूरी ${labour}, और पार्ट्स ${parts} रुपये तक। विज़िट और मज़दूरी मिलाकर ${base} रुपये। पार्ट्स का जितना खर्च होगा, उतना जुड़ेगा। कुल ज़्यादा से ज़्यादा ${max} रुपये।`,
    `घरी येण्याचे ${visit} रुपये आणि मजुरीचे ${labour} रुपये. दोन्ही मिळून ${base} रुपये. सुट्या भागांसाठी जास्तीत जास्त ${parts} रुपये लागतील. भागांवर जितका खर्च होईल, तेवढाच बिलात धरू. एकूण खर्च जास्तीत जास्त ${max} रुपये होईल.`,
    `Visit ${visit} rupees and labour ${labour} rupees come to ${base}. Add the actual parts cost, up to ${parts} rupees. The most this job can cost is ${max} rupees.`
  );
  const bill = pick(
    `विज़िट ${visit}, मज़दूरी ${labour}, और पार्ट्स का असली खर्च ${actual} रुपये। कुल बिल ${total} रुपये।`,
    `घरी येण्याचे ${visit} रुपये, मजुरीचे ${labour} रुपये आणि सुट्या भागांचे ${actual} रुपये. एकूण बिल ${total} रुपये.`,
    `Visit ${visit}, labour ${labour}, and actual parts ${actual} rupees. The final bill is ${total} rupees.`
  );
  const payment = pick(
    `${received} रुपये मिले। ${due} रुपये बाकी हैं।`,
    `${received} रुपये मिळाले. ${due} रुपये बाकी आहेत.`,
    `Received ${received} rupees. The balance is ${due} rupees.`
  );
  switch (key) {
    case 'start': return pick('क्या काम करना है और कितना खर्च आएगा?','कोणते काम करायचे आहे आणि किती खर्च येईल?','What needs repairing? Say the job, visit charge, labour and parts limit.');
    case 'missing': return (fieldPrompts[d.field] || fieldPrompts.job)[i];
    case 'estimate': return estimate + pick(' सही है?', ' बरोबर आहे का?', ' Is that correct?');
    case 'handoff': return pick('फ़ोन ग्राहक को दीजिए।','फोन ग्राहकांना द्या.','Pass the phone to the customer.');
    case 'customer': return estimate + pick(' क्या आपको मंज़ूर है?', ' तुम्हाला मान्य आहे का?', ' Do you approve this estimate?');
    case 'change': return reason + pick(
      `पार्ट्स की सीमा ${say(old)} से बढ़ाकर ${say(next)} करें? यह ${say(next-old)} रुपये ज़्यादा है। नई कुल सीमा ${say(fixed+next)} रुपये होगी। क्या आपको मंज़ूर है?`,
      `सुट्या भागांसाठी आधी ${say(old)} रुपये ठरले होते. आता ${say(next)} रुपयांपर्यंत खर्च येऊ शकतो. म्हणजे ${say(next-old)} रुपये जास्त. हा बदल मान्य केल्यास एकूण खर्च जास्तीत जास्त ${say(fixed+next)} रुपये होईल. तुम्हाला मान्य आहे का?`,
      `Raise the parts limit from ${say(old)} to ${say(next)} rupees? That is ${say(next-old)} rupees more. The new maximum would be ${say(fixed+next)} rupees. Do you approve?`
    );
    case 'active': return pick(
      'काम जारी है। बदलाव चाहिए तो वजह और पार्ट्स की नई सीमा बताइए। काम पूरा हो गया तो कहिए काम पूरा और पार्ट्स का असली खर्च बताइए।',
      'काम सुरू आहे. बदल हवा असल्यास कारण आणि पार्ट्सची नवी मर्यादा सांगा. काम झालं की “काम पूर्ण” असं म्हणा आणि सुट्या भागांसाठी किती रुपये लागले ते सांगा.',
      'Work is in progress. To propose a change, say the reason and new parts limit. To finish, say job complete and the actual parts cost.'
    );
    case 'finish': return fieldPrompts.actual[i];
    case 'bill': return bill + ' ' + fieldPrompts.paid[i];
    case 'payment': return pick(`${received} रुपये मिले। क्या भुगतान सही है?`,`${received} रुपये मिळाले. ही रक्कम बरोबर आहे का?`,`Confirm you received ${received} rupees?`);
    case 'paid': return payment;
    case 'receipt': {
      const original = say(fixed + (d.originalParts ?? d.parts));
      const entries = (d.changes || []).map(c => {
        const result = c.status === 'approved' ? pick('मंज़ूर','मान्य','approved') : pick('नामंज़ूर','अमान्य','declined');
        return pick(`पार्ट्स ${say(c.from)} से ${say(c.to)} रुपये। बदलाव ${result}।`,`पार्ट्स ${say(c.from)} वरून ${say(c.to)} रुपये. बदल ${result}.`,`Parts from ${say(c.from)} to ${say(c.to)} rupees. Change ${result}.`);
      });
      return [title + pick(`पहली कुल सीमा ${original} रुपये।`,`मूळ एकूण मर्यादा ${original} रुपये.`,`Original maximum ${original} rupees.`),...entries,bill,payment].join(' ');
    }
    case 'choose': {
      const fieldName = {visit:['विज़िट','भेट','Visit'],labour:['मज़दूरी','मजुरी','Labour'],parts:['पार्ट्स','पार्ट्स','Parts']}[d.field]?.[i];
      const options = (d.choices || []).map(say).join(pick(' या ',' की ',' or '));
      return (fieldName ? fieldName + ' · ' : '') + pick(`${options} रुपये? सही रकम बताइए।`,`${options} रुपये? योग्य रक्कम सांगा.`,`${options} rupees? Which amount is correct?`);
    }
    case 'retry': return pick('आवाज़ साफ़ नहीं आई। कृपया फिर से बोलिए।','आवाज स्पष्ट ऐकू आला नाही. कृपया पुन्हा सांगा.','I could not hear that clearly. Please say it again.');
    default: return '';
  }
}
