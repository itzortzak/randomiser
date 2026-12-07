'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../randomiser-core.js');
test('validates empty, reversed, fractional, unsafe and oversized limits',()=>{
  for(const [a,b] of [['',1],[0,''],[2,1],[1.5,2],[Number.MAX_SAFE_INTEGER+1,Number.MAX_SAFE_INTEGER+1],[1,10001]]) assert.throws(()=>C.parseRange(a,b));
  assert.deepEqual(C.parseRange(-4,0),{min:-4,max:0});
  assert.deepEqual(C.parseRange(1,10000),{min:1,max:10000});
});
test('all 500 unique draws, no restart after exhaustion',()=>{
  const s=C.newRound(1,500,true);
  const a=Array.from({length:500},()=>C.pick(s));
  assert.equal(new Set(a).size,500);
  assert.equal(C.pick(s),null);
  assert.deepEqual(C.drawAll(s),[]);
});
test('clearing history does not replenish pool',()=>{
  const s=C.newRound(1,3,true);const n=C.pick(s,()=>0);
  C.clearHistory(s);
  assert.equal(s.history.length,0);
  assert.equal(s.pool.length,2);
  assert.ok(!C.drawAll(s).includes(n));
  assert.equal(C.pick(s),null);
});
test('reset and range change start new pool, retain history',()=>{
  const s=C.newRound(1,3,true);C.pick(s,()=>0);
  const t=C.newRound(-2,0,true,s.history);
  assert.deepEqual(t.history,[1]);assert.deepEqual(t.pool,[-2,-1,0]);
  const r=C.newRound(1,3,true,t.history);assert.equal(r.pool.length,3);
});
test('with replacement permits repeats',()=>{
  const s=C.newRound(-2,2,false);
  assert.equal(C.pick(s,()=>0),-2);assert.equal(C.pick(s,()=>0),-2);
  assert.equal(C.pick(s,()=>0.999),2);
  assert.throws(()=>C.drawAll(s));
});
test('save and restore keep remaining numbers and exhausted state',()=>{
  const s=C.newRound(1,2,true);C.pick(s,()=>0);
  const t=C.restore(JSON.stringify(s));assert.deepEqual(t,s);
  assert.equal(C.pick(t),2);assert.equal(C.pick(C.restore(JSON.stringify(t))),null);
  assert.equal(C.restore('bad'),null);
  assert.equal(C.restore(JSON.stringify({...s,pool:[2,2]})),null);
});
test('bulk draw reaches maximum without history loss',()=>{
  const s=C.newRound(1,10000,true);
  const out=C.drawAll(s);
  assert.equal(new Set(out).size,10000);assert.equal(s.history.length,10000);
  assert.equal(s.pool.length,0);
});
test('history truncation does not affect the current pool',()=>{
  const s=C.newRound(1,5,true,Array(10000).fill(9));
  const n=C.pick(s,()=>0);
  assert.equal(s.history.length,10000);
  assert.ok(!C.drawAll(s).includes(n));
});
