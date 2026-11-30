import assert from 'node:assert/strict';
import test from 'node:test';
import { translateCaption } from '../dist/captions.js';

const question = 'वाल्व क्यों बदलना पड़ेगा?';
const marathiQuestion = 'वाल्व का बदलावा लागेल?';
const unfamiliar = 'पाण्याची टाकी कुठे आहे?';
const online = { online: true };

function reply(translatedText, overrides = {}) {
  return Response.json({
    responseData: { translatedText }, responseStatus: 200, quotaFinished: false, ...overrides
  });
}

test('captions handle everyday valve spellings and a missing question mark', async () => {
  for (const valve of ['वाल्व', 'वॉल्व', 'व्हॉल्व्ह', 'valve']) {
    assert.deepEqual(await translateCaption(valve + ' का बदलावा लागेल', 'mr-IN', 'hi-IN'), {
      text: question, source: 'phrasebook'
    });
    assert.equal((await translateCaption(valve + ' क्यों बदलना पड़ेगा?', 'hi', 'mr')).text, marathiQuestion);
  }
});

test('full estimates, changes, job completion and payment retain the sample numbers', async () => {
  const samples = [
    ['किचन का नल ठीक करना है विजिट डेढ़ सौ मजदूरी चार सौ और पार्ट्स तीन सौ तक', /दीडशे.+चारशे.+तीनशे/],
    ['वाल्व बदलना पड़ेगा। पार्ट्स का कुल खर्च अब चार सौ बीस होगा。', /बदलावा.+चारशे वीस/],
    ['काम पूरा। पार्ट्स तीन सौ अस्सी के लगे।', /झाले.+तीनशे ऐंशी/],
    ['आठ सौ रुपये नकद मिले।', /आठशे रुपये रोख/],
    ['आठ सौ रुपये मिले। एक सौ तीस रुपये बाकी हैं।', /आठशे.+एकशे तीस/],
    ['विज़िट और मज़दूरी मिलाकर पाँच सौ पचास रुपये। पार्ट्स का जितना खर्च होगा, उतना जुड़ेगा। कुल ज़्यादा से ज़्यादा आठ सौ पचास रुपये। सही है?', /पाचशे पन्नास.+प्रत्यक्ष.+आठशे पन्नास.+बरोबर/],
    ['पार्ट्स की सीमा तीन सौ से बढ़ाकर चार सौ बीस करें? यह एक सौ बीस रुपये ज़्यादा है। नई कुल सीमा नौ सौ सत्तर रुपये होगी।', /तीनशे.+चारशे वीस.+एकशे वीस.+नऊशे सत्तर/]
  ];
  for (const [source, expected] of samples) {
    const caption = await translateCaption(source, 'hi', 'mr');
    assert.equal(caption?.source, 'phrasebook', source);
    assert.match(caption.text, expected);
    assert.ok(await translateCaption(caption.text, 'mr', 'hi'));
  }
  assert.match((await translateCaption('Kitchen tap repair', 'hi', 'mr')).text, /नळ/);
});

test('a complete match is required; silence, extra words and changed prices never get a canned caption', async t => {
  const spy = t.mock.method(globalThis, 'fetch');
  for (const input of ['', '   ', 'वाल्व बदलना पड़ेगा। असली कीमत अभी मालूम नहीं।',
    'वाल्व बदलना पड़ेगा। पार्ट्स का कुल खर्च अब चार सौ पचास होगा।', 'मान्य नहीं है अभी']) {
    assert.equal(await translateCaption(input, 'hi', 'mr'), null);
  }
  await translateCaption(question, 'hi', 'mr', online);
  assert.equal(spy.mock.callCount(), 0);
});

test('source language is respected, and original captions use no provider', async t => {
  const spy = t.mock.method(globalThis, 'fetch');
  assert.deepEqual(await translateCaption('  नळ  ', 'mr_IN', 'MR', online), { text: 'नळ', source: 'original' });
  assert.equal(await translateCaption(question, 'fr', 'mr', online), null);
  assert.equal(await translateCaption(unfamiliar, 'mr', 'hi', { online: 'true' }), null);
  assert.equal(await translateCaption('न'.repeat(167), 'mr', 'hi', online), null); // 501 UTF-8 bytes
  assert.equal(spy.mock.callCount(), 0);
});

test('opt-in online fallback uses GET, forwards only the text and pair, and decodes entities', async t => {
  const spy = t.mock.method(globalThis, 'fetch', (url, options) => {
    assert.equal(url.origin + url.pathname, 'https://api.mymemory.translated.net/get');
    assert.deepEqual(Object.fromEntries(url.searchParams), { q: unfamiliar, langpair: 'mr|hi' });
    assert.equal(options.method ?? 'GET', 'GET');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'no-referrer');
    return reply('&quot;नल&quot; &amp; पाइप &#x20b9;500 &#39;ठीक&#39;');
  });
  assert.deepEqual(await translateCaption(unfamiliar, 'mr', 'hi', online), {
    text: '"नल" & पाइप ₹500 \'ठीक\'', source: 'mymemory'
  });
  assert.equal(spy.mock.callCount(), 1);
});

test('quota, invalid responses and connection failures leave the original available', async t => {
  const responses = [
    () => new Response(null, { status: 429 }),
    () => reply('limit', { quotaFinished: true }),
    () => reply('error', { responseStatus: '403' }),
    () => reply('error', { exception_code: 14 }),
    () => reply('MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS'),
    () => reply('&nbsp;'), () => reply(123), () => new Response('bad json'),
    () => { throw new Error('Network disconnected'); }
  ];
  const spy = t.mock.method(globalThis, 'fetch');
  for (const factory of responses) {
    spy.mock.mockImplementation(factory);
    assert.equal(await translateCaption(unfamiliar, 'mr', 'hi', online), null);
  }
});

test('cancelling the turn aborts the in-flight request, and pre-cancelled turns do no work', async t => {
  let inFlight;
  const spy = t.mock.method(globalThis, 'fetch', (url, options) => new Promise((resolve, reject) => {
    inFlight = options.signal;
    inFlight.addEventListener('abort', () => reject(new Error('aborted')));
  }));
  const controller = new AbortController();
  const options = { online: true, signal: controller.signal };
  const result = translateCaption(unfamiliar, 'mr', 'hi', options);
  controller.abort();
  assert.equal(await result, null);
  assert.equal(inFlight.aborted, true);
  assert.equal(await translateCaption(question, 'hi', 'mr', options), null);
  assert.equal(spy.mock.callCount(), 1);
});

test('unresponsive provider times out', async t => {
  let expire;
  t.mock.method(globalThis, 'setTimeout', (fn, ms) => {
    assert.ok(ms > 0 && ms <= 10000);
    expire = fn;
  });
  t.mock.method(globalThis, 'fetch', (url, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener('abort', () => reject(new Error('timeout')));
  }));
  const result = translateCaption(unfamiliar, 'mr', 'hi', online);
  expire();
  assert.equal(await result, null);
});
