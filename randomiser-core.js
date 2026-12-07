/* Randomiser: bounded, independent draw state. */
(function(root,factory){
  if(typeof module==='object' && module.exports) module.exports=factory();
  else root.RandomiserCore=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const MAX_RANGE=10000, HISTORY_LIMIT=10000;
  function parseRange(a,b){
    if(String(a).trim()==='' || String(b).trim()==='') throw new Error('Enter both limits.');
    const min=Number(a),max=Number(b);
    if(!Number.isSafeInteger(min)||!Number.isSafeInteger(max)) throw new Error('Use safe whole numbers.');
    if(min>max) throw new Error('From must not exceed To.');
    if(max-min>=MAX_RANGE) throw new Error('Choose at most 10,000 numbers.');
    return {min,max};
  }
  function newRound(min,max,noRepeats,history=[]){
    ({min,max}=parseRange(min,max));
    return {min,max,noRepeats:!!noRepeats,
      pool:noRepeats?Array.from({length:max-min+1},(_,i)=>min+i):[],
      history:history.slice(-HISTORY_LIMIT),last:null};
  }
  function append(s,n){
    s.history.push(n);
    if(s.history.length>HISTORY_LIMIT) s.history.splice(0,s.history.length-HISTORY_LIMIT);
    s.last=n;
  }
  function pick(s,rng=Math.random){
    if(s.noRepeats && !s.pool.length) return null;
    const size=s.noRepeats?s.pool.length:s.max-s.min+1;
    const i=Math.floor(rng()*size);
    let n;
    if(s.noRepeats){
      n=s.pool[i]; s.pool[i]=s.pool[s.pool.length-1]; s.pool.pop();
    }else n=s.min+i;
    append(s,n); return n;
  }
  function drawAll(s,rng=Math.random){
    if(!s.noRepeats) throw new Error('Enable no repeats first.');
    const out=[];
    while(s.pool.length) out.push(pick(s,rng));
    return out;
  }
  function makeGroups(min,max,count,rng=Math.random){
    ({min,max}=parseRange(min,max));
    const size=max-min+1;
    if(size>1000) throw new Error('Groups support up to 1,000 numbers.');
    if(!Number.isSafeInteger(count)||count<1||count>Math.min(size,100)) throw new Error('Choose a valid number of groups (1–100, no more than participants).');
    const values=Array.from({length:size},(_,i)=>min+i);
    for(let i=values.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[values[i],values[j]]=[values[j],values[i]];}
    const groups=Array.from({length:count},()=>[]);
    values.forEach((v,i)=>groups[i%count].push(v));
    return groups;
  }
  function createTimer(duration=300,mode='down'){
    if(!Number.isSafeInteger(duration)||duration<1||duration>86400) throw new Error('Invalid timer duration.');
    if(mode!=='down'&&mode!=='up') throw new Error('Invalid timer mode.');
    return {duration:duration*1000,mode,elapsed:0,started:null};
  }
  function timerElapsed(timer,now){
    const elapsed=timer.elapsed+(timer.started===null?0:Math.max(0,now-timer.started));
    return timer.mode==='down'?Math.min(timer.duration,elapsed):elapsed;
  }
  function timerReading(timer,now){
    const elapsed=timerElapsed(timer,now);
    return {seconds:timer.mode==='down'?Math.ceil((timer.duration-elapsed)/1000):Math.floor(elapsed/1000),
      finished:timer.mode==='down'&&elapsed>=timer.duration,
      running:timer.started!==null&&(timer.mode==='up'||elapsed<timer.duration)};
  }
  function timerStart(timer,now){
    if(timer.started!==null||timerReading(timer,now).finished)return false;
    timer.started=now;return true;
  }
  function timerPause(timer,now){
    timer.elapsed=timerElapsed(timer,now);timer.started=null;
  }
  function timerReset(timer){timer.elapsed=0;timer.started=null;}
  function formatTimer(seconds){
    const h=Math.floor(seconds/3600),m=Math.floor(seconds/60)%60,s=seconds%60;
    const pad=n=>String(n).padStart(2,'0');
    return (h?pad(h)+':':'')+pad(m)+':'+pad(s);
  }
  function clearHistory(s){s.history=[];}
  function restore(raw){
    try{
      const s=JSON.parse(raw);
      if(!s||typeof s.noRepeats!=='boolean'||!Number.isSafeInteger(s.min)||!Number.isSafeInteger(s.max)) return null;
      parseRange(s.min,s.max);
      if(!Array.isArray(s.pool)||s.pool.length>s.max-s.min+1||
        (!s.noRepeats&&s.pool.length)||new Set(s.pool).size!==s.pool.length||
        !s.pool.every(n=>Number.isSafeInteger(n)&&n>=s.min&&n<=s.max)) return null;
      if(!Array.isArray(s.history)||s.history.length>HISTORY_LIMIT||!s.history.every(Number.isSafeInteger)) return null;
      if(s.last!==null&&(!Number.isSafeInteger(s.last)||s.last<s.min||s.last>s.max)) return null;
      return {min:s.min,max:s.max,noRepeats:s.noRepeats,pool:s.pool,history:s.history,last:s.last};
    }catch{return null;}
  }
  return {MAX_RANGE,HISTORY_LIMIT,parseRange,newRound,pick,drawAll,makeGroups,clearHistory,restore,createTimer,timerElapsed,timerReading,timerStart,timerPause,timerReset,formatTimer};
});
