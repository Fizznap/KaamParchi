import test from 'node:test';
import assert from 'node:assert/strict';
import {newOrder,transition as go,ceiling,total,balance,receipt} from '../dist/order.js';
const estimate={job:'Kitchen tap repair',visit:150,labour:400,parts:300};
const agreed=()=>go(go(go(newOrder(),'draft',estimate),'workerConfirm'),'agree');
test('revisions require fresh worker and customer approval',()=>{
  const review=go(newOrder(),'draft',estimate);
  const edit=go(go(review,'workerConfirm'),'edit');assert.equal(edit.workerAt,null);
  assert.throws(()=>go(edit,'agree'));
  const revised=go(edit,'draft',{labour:450});const job=go(go(revised,'workerConfirm'),'agree');
  assert.equal(ceiling(job),900);assert.equal(job.original.labour,450);
});
test('a pending or declined change keeps the original ceiling across a reload',()=>{
  const pending=go(agreed(),'propose',{amount:420,reason:'Valve needed'});
  const reopened=JSON.parse(JSON.stringify(pending));assert.equal(ceiling(reopened),850);
  assert.throws(()=>go(reopened,'finish',{amount:380}));
  const declined=go(reopened,'decision',{approve:false});
  assert.equal(declined.changes[0].status,'declined');assert.equal(ceiling(declined),850);
});
test('approved change, actual charges and confirmed partial payment produce a dated receipt',()=>{
  let o=go(agreed(),'propose',{amount:420,reason:'Valve needed'});
  o=go(o,'decision',{approve:true});assert.equal(ceiling(o),970);assert.equal(o.original.parts,300);
  o=go(o,'finish',{amount:380});assert.equal(total(o),930);
  o=go(o,'offer',{amount:800,method:'Cash'});assert.equal(o.paid,0);
  o=go(o,'pay');assert.equal(balance(o),130);assert.ok(o.closed);
  assert.match(receipt(o),/Cash received ₹800/);assert.match(receipt(o),/Original maximum ₹850/);
  assert.throws(()=>go(o,'pay'));
});
test('over-cap final parts need a fresh decision; a decline clears the pending bill',()=>{
  const pending=go(agreed(),'finish',{amount:380});assert.equal(pending.stage,'changeReview');
  assert.equal(pending.actual,null);assert.equal(ceiling(pending),850);
  const accepted=go(pending,'decision',{approve:true});assert.equal(total(accepted),930);
  const refused=go(pending,'decision',{approve:false});assert.equal(refused.stage,'active');assert.equal(refused.actual,null);
});
test('zero charges are valid and payments cannot silently overpay',()=>{
  const o=go(go(go(newOrder(),'draft',{...estimate,visit:0,parts:0}),'workerConfirm'),'agree');
  const bill=go(o,'finish',{amount:0});assert.throws(()=>go(bill,'offer',{amount:401}));
  assert.equal(balance(go(go(bill,'offer',{amount:0}),'pay')),400);
});

