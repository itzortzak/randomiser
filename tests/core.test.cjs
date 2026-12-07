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

test('groups contain every integer exactly once and are balanced',()=>{
  const groups=C.makeGroups(1,25,4);
  assert.deepEqual(groups.map(g=>g.length),[7,6,6,6]);
  assert.deepEqual(groups.flat().sort((a,b)=>a-b),Array.from({length:25},(_,i)=>i+1));
});
test('groups support negative values and one participant per group',()=>{
  const groups=C.makeGroups(-2,2,5);
  assert.equal(groups.length,5);
  assert.ok(groups.every(g=>g.length===1));
  assert.deepEqual(groups.flat().sort((a,b)=>a-b),[-2,-1,0,1,2]);
});
test('groups reject invalid count and excessive size',()=>{
  for(const n of [0,1.5,26,NaN]) assert.throws(()=>C.makeGroups(1,25,n));
  assert.throws(()=>C.makeGroups(1,1001,4));
  assert.throws(()=>C.makeGroups(1,1000,101));
});
test('group allocation is independent from draw state',()=>{
  const s=C.newRound(1,25,true);C.pick(s,()=>0);
  const snapshot=JSON.stringify(s);
  C.makeGroups(s.min,s.max,4);
  assert.equal(JSON.stringify(s),snapshot);
});

test('countdown uses elapsed time, not interval count',()=>{
  const t=C.createTimer(5);assert.equal(C.timerReading(t,0).seconds,5);
  assert.equal(C.timerStart(t,100),true);assert.equal(C.timerStart(t,200),false);
  assert.equal(C.timerReading(t,2100).seconds,3);
  assert.deepEqual(C.timerReading(t,6100),{seconds:0,finished:true,running:false});
  C.timerPause(t,6100);assert.equal(C.timerStart(t,7000),false);
});
test('timer pause and resume preserve fractional elapsed time',()=>{
  const t=C.createTimer(10);C.timerStart(t,1000);C.timerPause(t,2500);
  assert.equal(C.timerReading(t,8000).seconds,9);
  C.timerStart(t,10000);assert.equal(C.timerReading(t,12500).seconds,6);
  C.timerReset(t);assert.deepEqual(C.timerReading(t,20000),{seconds:10,finished:false,running:false});
});
test('stopwatch counts upward without countdown cap',()=>{
  const t=C.createTimer(1,'up');C.timerStart(t,100);assert.equal(C.timerReading(t,9100).seconds,9);
  C.timerPause(t,9100);assert.equal(C.timerReading(t,15000).seconds,9);
  C.timerStart(t,15000);assert.equal(C.timerReading(t,17000).seconds,11);
});
test('timer boundaries and display formatting',()=>{
  for(const n of [0,-1,1.5,86401,NaN])assert.throws(()=>C.createTimer(n));
  assert.throws(()=>C.createTimer(60,'bad'));
  assert.equal(C.formatTimer(0),'00:00');assert.equal(C.formatTimer(65),'01:05');
  assert.equal(C.formatTimer(3661),'01:01:01');
});
