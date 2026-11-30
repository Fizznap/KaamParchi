// Each pair starts with the caption to show. Further entries are exact input variants.
// Prices in these examples are literal. New amounts must never inherit a sample translation.
const phrases = [
  [
    ['क्या पुराना वाल्व ठीक हो सकता है?', 'क्या पुराने वाल्व की मरम्मत हो सकती है'],
    ['जुना व्हॉल्व्ह दुरुस्त करता येईल का?', 'जुना वाल्व दुरुस्त होऊ शकतो का']
  ],
  [
    ['पार्ट्स का खर्च अब ₹420 तक हो सकता है।', 'पार्ट्स का खर्च अब चार सौ बीस तक हो सकता है'],
    ['पार्ट्सचा खर्च आता चारशे वीस रुपयांपर्यंत जाऊ शकतो.', 'पार्ट्सचा खर्च आता 420 रुपयांपर्यंत जाऊ शकतो']
  ],
  [
    ['रसोई का नल ठीक करना है।', 'Kitchen का नल ठीक करना है', 'किचन का नल ठीक करना है', 'Kitchen tap repair', 'नल की मरम्मत'],
    ['स्वयंपाकघरातला नळ दुरुस्त करायचा आहे.', 'स्वयंपाकघराचा नळ दुरुस्त करायचा आहे.', 'किचनचा नळ दुरुस्त करायचा आहे', 'Kitchen tap repair', 'नळ दुरुस्ती']
  ],
  [
    ['नल', 'tap'],
    ['नळ', 'tap']
  ],
  [
    ['विज़िट डेढ़ सौ रुपये।', 'विजिट डेढ़ सौ', 'विजिट डेढ सौ', 'विज़िट डेढ़ सौ', 'विजिट 150', 'visit one fifty'],
    ['भेटीचे दीडशे रुपये.', 'व्हिजिट दीडशे', 'व्हिजिट दीडशे रुपये', 'visit one fifty']
  ],
  [
    ['मज़दूरी चार सौ रुपये।', 'मज़दूरी चार सौ', 'मजदूरी चार सौ', 'मजदूरी 400', 'labour 400'],
    ['मजुरी चारशे रुपये.', 'मजुरी चारशे', 'मजुरी 400', 'labour 400']
  ],
  [
    ['पार्ट्स तीन सौ रुपये तक।', 'और पार्ट्स तीन सौ तक', 'पार्ट्स तीन सौ तक', 'पार्ट्स 300 तक'],
    ['पार्ट्स जास्तीत जास्त तीनशे रुपये.', 'आणि पार्ट्स तीनशे रुपयांपर्यंत', 'पार्ट्स तीनशेपर्यंत', 'पार्ट्स 300 पर्यंत']
  ],
  [
    ['रसोई का नल ठीक करना है। विज़िट डेढ़ सौ, मज़दूरी चार सौ और पार्ट्स तीन सौ तक।',
      'Kitchen का नल ठीक करना है। विज़िट डेढ़ सौ, मज़दूरी चार सौ, और पार्ट्स तीन सौ तक।',
      'किचन का नल ठीक करना है विजिट डेढ़ सौ मजदूरी चार सौ और पार्ट्स तीन सौ तक',
      'किचन का नल ठीक करना है विजिट 150 मजदूरी 400 और पार्ट्स 300 तक',
      'किचन का नल ठीक करना है विजिट डेढ़ सौ मजदूरी 400 और पार्ट्स 300 तक'],
    ['स्वयंपाकघरातला नळ दुरुस्त करायचा आहे. घरी येण्याचे दीडशे रुपये, मजुरीचे चारशे रुपये आणि सुट्या भागांसाठी जास्तीत जास्त तीनशे रुपये.', 'स्वयंपाकघराचा नळ दुरुस्त करायचा आहे. भेटीचे दीडशे रुपये, मजुरी चारशे रुपये आणि पार्ट्स जास्तीत जास्त तीनशे रुपये.']
  ],
  [
    ['क्या काम करना है और कितना खर्च आएगा?'],
    ['काय काम करायचे आहे आणि किती खर्च येईल?']
  ],
  [
    ['विज़िट और मज़दूरी मिलाकर पाँच सौ पचास रुपये।'],
    ['भेटीचे पैसे आणि मजुरी मिळून पाचशे पन्नास रुपये.']
  ],
  [
    ['पार्ट्स का जितना खर्च होगा, उतना जुड़ेगा।'],
    ['सुट्या भागांवर प्रत्यक्ष जितका खर्च होईल, तेवढाच बिलात धरू.', 'पार्ट्ससाठी प्रत्यक्ष जितका खर्च होईल तितकाच जोडला जाईल.']
  ],
  [
    ['कुल ज़्यादा से ज़्यादा आठ सौ पचास रुपये।', 'कुल खर्च ज़्यादा से ज़्यादा आठ सौ पचास रुपये होगा।'],
    ['एकूण खर्च जास्तीत जास्त आठशे पन्नास रुपये होईल.']
  ],
  [
    ['सही है?', 'क्या यह सही है?'],
    ['बरोबर आहे का?']
  ],
  [
    ['क्या आपको मंज़ूर है?', 'क्या आपको मान्य है?'],
    ['तुम्हाला मान्य आहे का?']
  ],
  [
    ['मुझे मंज़ूर है।', 'मंज़ूर है', 'मंजूर है', 'हाँ मंज़ूर है'],
    ['मान्य आहे.', 'हो मान्य आहे', 'मला मान्य आहे']
  ],
  [
    ['मुझे मंज़ूर नहीं है।', 'मंज़ूर नहीं है', 'मंजूर नहीं है'],
    ['मला मान्य नाही.', 'मान्य नाही']
  ],
  [
    ['फिर से सुनाइए।', 'दोबारा सुनाइए'],
    ['पुन्हा ऐकवा.', 'परत ऐकवा']
  ],
  [
    ['मुझे बदलाव चाहिए।', 'बदलाव चाहिए'],
    ['मला बदल हवा आहे.', 'बदल हवा आहे']
  ],
  [
    ['मज़दूरी फिर से बताइए।', 'मजदूरी फिर से बताइए'],
    ['मजुरी पुन्हा सांगा.']
  ],
  [
    ['वाल्व क्यों बदलना पड़ेगा?', 'वाल्व क्यों बदलना है?', 'वाल्व बदलना क्यों ज़रूरी है?', 'वाल्व बदलने की ज़रूरत क्यों है?', 'वाल्व क्यों बदलना होगा?'],
    ['वाल्व का बदलावा लागेल?', 'वाल्व का बदलावा लागणार आहे?', 'वाल्व का बदलावा लागतो?', 'वाल्व का बदलायचा आहे?', 'वाल्व बदलण्याची गरज का आहे?', 'वाल्व बदलायची गरज का आहे?', 'वाल्व का बदलावा लागणार?', 'वाल्व का बदलायचा?']
  ],
  [
    ['क्या वाल्व बदलना ज़रूरी है?', 'क्या वाल्व बदलना पड़ेगा?'],
    ['वाल्व बदलणे गरजेचे आहे का?', 'वाल्व बदलावा लागेल का?', 'वाल्व बदलणं गरजेचं आहे का?']
  ],
  [
    ['वाल्व बदलना पड़ेगा।', 'वाल्व बदलना होगा', 'वाल्व बदलना है'],
    ['वाल्व बदलावा लागेल.', 'वाल्व बदलणे आवश्यक आहे', 'वाल्व बदलावा लागणार आहे']
  ],
  [
    ['पुराना वाल्व लीक हो रहा है।', 'पुराने वाल्व से पानी टपक रहा है', 'पुराने वाल्व से पानी रिस रहा है'],
    ['जुना वाल्व गळत आहे.', 'जुन्या वाल्वमधून पाणी गळत आहे', 'जुना वाल्व लीक होत आहे']
  ],
  [
    ['पुराना वाल्व लीक हो रहा है, इसलिए उसे बदलना पड़ेगा।', 'पुराना वाल्व लीक है इसलिए वाल्व बदलना पड़ेगा', 'पुराने वाल्व से पानी टपक रहा है इसलिए उसे बदलना पड़ेगा'],
    ['जुना वाल्व गळत आहे, त्यामुळे तो बदलावा लागेल.', 'जुना वाल्व गळत आहे म्हणून तो बदलावा लागेल']
  ],
  [
    ['पार्ट्स का कुल खर्च अब चार सौ बीस होगा।', 'पार्ट्स का कुल खर्च अब 420 होगा', 'पार्ट्स का कुल खर्च अब चार सौ बीस रुपये होगा'],
    ['पार्ट्सचा एकूण खर्च आता चारशे वीस रुपये होईल.', 'पार्ट्सचा एकूण खर्च आता 420 रुपये होईल']
  ],
  [
    ['वाल्व बदलना पड़ेगा। पार्ट्स का कुल खर्च अब चार सौ बीस होगा।', 'वाल्व बदलना पड़ेगा पार्ट्स का कुल खर्च अब 420 होगा'],
    ['वाल्व बदलावा लागेल. पार्ट्सचा एकूण खर्च आता चारशे वीस रुपये होईल.']
  ],
  [
    ['पार्ट्स की सीमा तीन सौ से बढ़ाकर चार सौ बीस करें?'],
    ['सुट्या भागांसाठी ठरलेल्या तीनशे रुपयांऐवजी चारशे वीस रुपयांपर्यंत खर्च चालेल का?', 'पार्ट्सची मर्यादा तीनशेवरून चारशे वीस रुपये करायची का?']
  ],
  [
    ['यह एक सौ बीस रुपये ज़्यादा है।'],
    ['म्हणजे एकशे वीस रुपये जास्त.', 'हे एकशे वीस रुपये जास्त आहेत.']
  ],
  [
    ['नई कुल सीमा नौ सौ सत्तर रुपये होगी।'],
    ['हा बदल मान्य केल्यास एकूण खर्च जास्तीत जास्त नऊशे सत्तर रुपये होईल.', 'नवीन एकूण मर्यादा नऊशे सत्तर रुपये असेल.']
  ],
  [
    ['काम पूरा।', 'काम पूरा हुआ', 'काम हो गया'],
    ['काम झाले.', 'काम पूर्ण झाले']
  ],
  [
    ['पार्ट्स तीन सौ अस्सी के लगे।', 'पार्ट्स 380 के लगे'],
    ['पार्ट्ससाठी तीनशे ऐंशी रुपये लागले.', 'पार्ट्ससाठी 380 रुपये लागले']
  ],
  [
    ['काम पूरा। पार्ट्स तीन सौ अस्सी के लगे।', 'काम पूरा पार्ट्स 380 के लगे'],
    ['काम झाले. पार्ट्ससाठी तीनशे ऐंशी रुपये लागले.']
  ],
  [
    ['आठ सौ रुपये नकद मिले।', '800 रुपये नकद मिले', 'आठ सौ रुपये कैश मिले'],
    ['आठशे रुपये रोख मिळाले.', '800 रुपये रोख मिळाले']
  ],
  [
    ['आठ सौ रुपये मिले। एक सौ तीस रुपये बाकी हैं।', '800 रुपये मिले 130 रुपये बाकी हैं'],
    ['आठशे रुपये मिळाले. एकशे तीस रुपये बाकी आहेत.']
  ],
  [
    ['आठ सौ रुपये मिले।', '800 रुपये मिले'],
    ['आठशे रुपये मिळाले.', '800 रुपये मिळाले']
  ],
  [
    ['एक सौ तीस रुपये बाकी हैं।', '130 रुपये बाकी हैं'],
    ['एकशे तीस रुपये बाकी आहेत.', '130 रुपये बाकी आहेत']
  ],
  [
    ['क्या कोई दूसरा विकल्प है?'],
    ['दुसरा पर्याय आहे का?']
  ],
  [
    ['इसमें कितना समय लगेगा?'],
    ['याला किती वेळ लागेल?']
  ]
];

const supportedLanguages = ['hi', 'mr'];
const dictionaries = { hi: new Map(), mr: new Map() };

function key(text) {
  return text.normalize('NFKC').toLowerCase()
    .replace(/व्हॉल्व्ह|व्हाल्व्ह|व्हॉल्व|वॉल्व्ह|वॉल्व्|वॉल्वे|वॉल्व|व्हाल्व|वाल्व्ह|वाल्व|valve/gu, 'वाल्व')
    .replace(/[।。,.!]+(?=\s|$)/gu, ' ')
    .replace(/\s+/gu, ' ').trim();
}

for (const pair of phrases) {
  for (const [i, lang] of supportedLanguages.entries()) {
    const target = pair[1 - i][0];
    for (const alias of pair[i]) {
      const lookup = key(alias);
      dictionaries[lang].set(lookup, target);
      // Voice transcripts often omit a question mark.
      if (lookup.endsWith('?')) dictionaries[lang].set(lookup.slice(0, -1), target);
    }
  }
}

function offlineCaption(text, language) {
  const dictionary = dictionaries[language];
  const whole = dictionary.get(key(text));
  if (whole) return whole;
  // Require complete coverage of all clauses, including any extra words or amount.
  const clauses = text.split(/(?<=[?।。!])\s*|\.(?!\d)\s*/u).filter(s => s.trim());
  if (clauses.length < 2) return null;
  const translations = clauses.map(clause => dictionary.get(key(clause)));
  return translations.every(Boolean) ? translations.join(' ') : null;
}

const namedEntities = {
  '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>',
  '&nbsp;': ' ', '&ndash;': '–', '&mdash;': '—', '&hellip;': '…'
};

function decodeEntities(value) {
  let decoder;
  return value.replace(/&(?:#(?:\d+|x[\da-f]+)|[a-z][a-z\d]*);/gi, entity => {
    if (namedEntities[entity]) return namedEntities[entity];
    if (entity[1] === '#') {
      const hex = entity[2].toLowerCase() === 'x';
      const point = parseInt(entity.slice(hex ? 3 : 2, -1), hex ? 16 : 10);
      return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff)
        ? String.fromCodePoint(point) : '�';
    }
    if (typeof document === 'undefined') return entity;
    // Only the entity itself enters the decoder. The result remains plain text.
    decoder ??= document.createElement('textarea');
    decoder.innerHTML = entity;
    return decoder.value;
  });
}

/** Returns a plain-text caption, or null when the listener needs the original/replay. */
export async function translateCaption(text, from, to, { online = false, signal } = {}) {
  if (signal?.aborted || typeof text !== 'string' || !text.trim()) return null;
  const source = String(from).toLowerCase().split(/[-_]/)[0];
  const target = String(to).toLowerCase().split(/[-_]/)[0];
  if (![...supportedLanguages, 'en'].includes(source) || ![...supportedLanguages, 'en'].includes(target)) return null;
  const original = text.trim();
  if (source === target) return { text: original, source: 'original' };
  const local = source === 'en' || target === 'en' ? null : offlineCaption(original, source);
  if (local) return { text: local, source: 'phrasebook' };
  // The provider's GET endpoint accepts at most 500 UTF-8 bytes. Never truncate a price.
  if (online !== true || new TextEncoder().encode(original).length > 500) return null;

  const controller = new AbortController();
  const stop = () => controller.abort();
  signal?.addEventListener('abort', stop, { once: true });
  const timer = setTimeout(stop, 6500);
  try {
    const url = new URL('https://api.mymemory.translated.net/get');
    url.search = new URLSearchParams({ q: original, langpair: source + '|' + target });
    const response = await fetch(url, {
      mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer',
      cache: 'no-store', signal: controller.signal
    });
    if (!response.ok) return null;
    const body = await response.json();
    if (controller.signal.aborted || Number(body.responseStatus) !== 200 ||
        body.quotaFinished || body.exception_code) return null;
    const translated = body.responseData?.translatedText;
    if (typeof translated !== 'string' || !translated.trim()) return null;
    if (/^(MYMEMORY WARNING|QUERY LENGTH LIMIT EXCEEDED)\b/i.test(translated.trim())) return null;
    const caption = decodeEntities(translated).trim();
    return caption ? { text: caption, source: 'mymemory' } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}
