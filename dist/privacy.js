const permissions = new Map();
export function resetPermissions(){permissions.clear();}
// Consent is scoped to this job, participant, language and destination.
// It expires on reload; denying a service leaves tap and typed entry available.

const notices = {
  audio: {
    hi:'आवाज़ पहचानने के लिए आपका ब्राउज़र रिकॉर्ड की गई आवाज़ अपनी स्पीच सेवा को भेज सकता है।',
    mr:'शब्द ओळखण्यासाठी तुमचा ब्राउझर ध्वनी त्याच्या स्पीच सेवेकडे पाठवू शकतो.',
    en:'Your browser may send recorded audio to its speech recognition service.'
  },
  voice: {
    hi:'पढ़कर सुनाने के लिए आपका ब्राउज़र यह टेक्स्ट अपनी आवाज़ सेवा को भेज सकता है।',
    mr:'वाचून दाखवण्यासाठी तुमचा ब्राउझर हा मजकूर त्याच्या आवाज सेवेकडे पाठवू शकतो.',
    en:'Your browser may send the readback text to its voice service.'
  },
  openaiAudio: {
    hi:'अनुमान की रिकॉर्डिंग इस सर्वर से OpenAI को शब्द पहचानने के लिए जाएगी।',
    mr:'अंदाजाचे रेकॉर्डिंग शब्द ओळखण्यासाठी या सर्व्हरमार्फत OpenAI कडे जाईल.',
    en:'Your estimate audio will go through this server to OpenAI for transcription.'
  },
  openaiText: {
    hi:'खर्च के सुझाव के लिए अनुमान के शब्द इस सर्वर से OpenAI को भेजें? मना करने पर फोन के नियम इस्तेमाल होंगे।',
    mr:'खर्चाचे पर्याय सुचवण्यासाठी अंदाजाचा मजकूर या सर्व्हरमार्फत OpenAI कडे पाठवायचा का? नकार दिल्यास फोनवरील नियम वापरू.',
    en:'Send the estimate transcript through this server to OpenAI for field suggestions? Declining uses local parsing.'
  },
  openaiTts: {
    hi:'मराठी आवाज के लिए यह पढ़ने का पाठ KaamParchi सर्वर से OpenAI को भेजा जाएगा। अनुमति दें?',
    mr:'मराठी आवाजासाठी हा मजकूर KaamParchi सर्व्हरमार्फत OpenAI कडे जाईल. परवानगी द्यायची का?',
    en:'To speak Marathi, this readback text will go through KaamParchi to OpenAI. Allow?'
  },
  captions: {
    hi:'ऑनलाइन अनुवाद के लिए MyMemory को आपके बोले या लिखे शब्द भेजे जाते हैं, अधूरे वाक्य भी।',
    mr:'ऑनलाइन भाषांतरासाठी तुमचे बोललेले किंवा लिहिलेले शब्द MyMemory कडे जातील, अपूर्ण वाक्येसुद्धा.',
    en:'Online translation sends your spoken or typed text, including live fragments, to MyMemory.'
  }
};
export function permission(job, who, lang, service, languagePair = lang) {

  const key=[job,who,lang,service,languagePair].join('|');
  if(!permissions.has(key)){
    const roleName={hi:{worker:'कामगार',customer:'ग्राहक'},mr:{worker:'कामगार',customer:'ग्राहक'},en:{worker:'Worker',customer:'Customer'}};
    const question={hi:'इस काम के लिए अनुमति दें?',mr:'या कामासाठी परवानगी द्यायची का?',en:'Allow for this job?'};
    const accepted=window.confirm(roleName[lang][who]+' · '+notices[service][lang]+' '+question[lang]);
    permissions.set(key,accepted);
  }
  return permissions.get(key);
}
