import test from 'node:test';
import assert from 'node:assert/strict';
import {parseAmount,parseEstimate,amountChoices,parseDecision,spoken,numberWords,
  parseWorkAction,changeReason} from '../dist/language.js';

test('accepts colloquial and code-switched whole rupee amounts', () => {
  for (const [text,n] of [
    ['दीडशे',150],['डेढ़ सौ',150],['one fifty',150],['विजिट डेढ सौ रुपये',150],
    ['पंद्रह सौ',1500],['₹१,५००',1500],['1,25,000',125000],['शून्य',0],
    ['पार्ट्स का कुल खर्च अब चार सौ बीस होगा',420],['काम पूरा। पार्ट्स तीन सौ अस्सी के लगे।',380],
    ['आठ सौ रुपये नकद मिले',800],['चारशे वीस',420],['तीनशे ऐंशी',380],
    ['one thousand five hundred and fifty two',1552],['two hundred twenty-five',225],
    ['दीड हजार',1500],['labour ₹400',400]
  ]) assert.equal(parseAmount(text),n,text);
});

test('declines unclear, conflicting, negative, decimal or out-of-range amounts', () => {
  for (const text of ['', 'ड्रिल का शोर', '150 or 1500', '300 से 420', '150 या पंद्रह सौ',
    '1,5', 'two three', '-10', 'negative 20', '₹12.50', 'one point five', '1000000']) {
    assert.equal(parseAmount(text),null,text);
  }
  assert.deepEqual(amountChoices(['डेढ़ सौ','पंद्रह सौ','background noise','one fifty']),[150,1500]);
  assert.deepEqual(amountChoices(['डेढ़ सौ या पंद्रह सौ']),[150,1500]);
  assert.deepEqual(amountChoices(['पार्ट्स की कीमत अब चार सौ बीस']),[420]);
});

test('parses punctuated and unpunctuated Hindi estimates and missing labour independently', () => {
  assert.deepEqual(parseEstimate('Kitchen का नल ठीक करना है। विज़िट डेढ़ सौ, मज़दूरी चार सौ, और पार्ट्स तीन सौ तक।'),
    {job:'Kitchen का नल ठीक करना है',visit:150,labour:400,parts:300});
  assert.deepEqual(parseEstimate('किचन का नल ठीक करना है विजिट डेढ़ सौ मजदूरी 400 और पार्ट्स 300 तक'),
    {job:'किचन का नल ठीक करना है',visit:150,labour:400,parts:300});
  assert.deepEqual(parseEstimate('Kitchen tap repair, visit 150, labour [drilling], parts up to 300.'),
    {job:'Kitchen tap repair',visit:150,parts:300});
  assert.deepEqual(parseEstimate('मजदूरी 400'),{labour:400});
  assert.deepEqual(parseEstimate('आज कौन आया'),{});
});

test('reads Marathi caps and mixed English labels', () => {
  assert.deepEqual(parseEstimate('नळ दुरुस्ती, भेटीचे दीडशे, मजुरी चारशे, पार्ट्सची मर्यादा तीनशे रुपये'),
    {job:'नळ दुरुस्ती',visit:150,labour:400,parts:300});
  assert.deepEqual(parseEstimate('Tap repair visiting charge one fifty labour four hundred and parts up to three hundred'),
    {job:'Tap repair',visit:150,labour:400,parts:300});
});

test('matches only a complete affirmative utterance as an approval', () => {
  for (const reply of ['मान्य आहे','मला मान्य आहे.','सही है','approve','हाँ','yes, I agree.']) assert.equal(parseDecision(reply),'approve');
  for (const reply of ['नाही','मला मान्य नाही','मंजूर नहीं है','decline']) assert.equal(parseDecision(reply),'decline');
  for (const noise of ['', 'she said yes', 'मान्य आहे का', 'मान्य आहे?', 'no yes', 'agree to meet tomorrow']) assert.equal(parseDecision(noise),null);
  assert.equal(parseDecision('request change'),'edit');
  assert.equal(parseDecision('पुन्हा सांगा'),'replay');
});

test('routes the two active-work examples and preserves the reason', () => {
  const request = 'वाल्व बदलना पड़ेगा। पार्ट्स का कुल खर्च अब चार सौ बीस होगा।';
  assert.equal(parseWorkAction(request),'change');
  assert.equal(changeReason(request),'वाल्व बदलना पड़ेगा');
  assert.equal(parseWorkAction('काम पूरा। पार्ट्स तीन सौ अस्सी के लगे।'),'finish');
  assert.equal(parseWorkAction('काम पूरा नहीं हुआ है'),null);
});

test('speaks the requested cap, delta, balance, and competing amounts in the selected language', () => {
  const d = {job:'Kitchen tap repair',visit:150,labour:400,parts:300,newParts:420,actual:380,paid:800};
  assert.match(spoken('mr-IN','customer',d),/एकूण खर्च जास्तीत जास्त आठशे पन्नास रुपये होईल\. तुम्हाला मान्य आहे का\?/);
  assert.match(spoken('hi-IN','estimate',d),/पाँच सौ पचास रुपये/);
  assert.match(spoken('hi','change',d),/एक सौ बीस रुपये ज़्यादा/);
  assert.match(spoken('hi','change',d),/नौ सौ सत्तर/);
  assert.equal(spoken('hi','paid',d),'आठ सौ रुपये मिले। एक सौ तीस रुपये बाकी हैं।');
  assert.equal(spoken('hi','missing',{field:'labour'}),'मज़दूरी फिर से बताइए।');
  assert.match(spoken('mr','choose',{choices:[150,1500]}),/एकशे पन्नास की एक हजार पाचशे/);
  assert.equal(numberWords('en',0),'0');
});
