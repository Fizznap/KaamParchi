import test from 'node:test';
import assert from 'node:assert/strict';
import {newOrder,transition} from '../dist/order.js';
import {receiptDetails} from '../dist/receipt-slip.js';

test('issued work slip preserves original agreement, declined and approved limits, actual charges and payment',()=>{
  let order=newOrder();
  const act=(key,data)=>{order=transition(order,key,data);};
  act('draft',{job:'नळ दुरुस्ती',visit:150,labour:400,parts:300});
  act('workerConfirm');act('agree');
  act('propose',{amount:500,reason:'First option'});act('decision',{approve:false});
  act('propose',{amount:420,reason:'वाल्व बदलणे'});act('decision',{approve:true});
  act('finish',{amount:380});act('offer',{amount:800,method:'Cash'});
  assert.throws(()=>receiptDetails(order));
  act('pay');
  const slip=receiptDetails(order);
  const [original,declined,approved,charges]=slip.sections;
  assert.equal(slip.job,'नळ दुरुस्ती');assert.ok(slip.issued&&original.date);
  assert.equal(original.rows.at(-1).value,'₹850');
  assert.match(declined.title,/declined/);assert.equal(declined.rows[0].value,'₹300 to ₹500');
  assert.match(approved.title,/approved/);assert.equal(approved.note,'वाल्व बदलणे');
  const rows=Object.fromEntries(charges.rows.map(({label,value})=>[label,value]));
  assert.deepEqual(rows,{'Approved parts limit':'₹420','Approved maximum':'₹970','Visit charge':'₹150',
    Labour:'₹400','Actual parts':'₹380','Final bill':'₹930','Cash received':'₹800','Balance due':'₹130'});
});

