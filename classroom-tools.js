/* Timer and presentation layer, sharing the existing numeric draw state. */
'use strict';
(function(){
  const dialog=$('projector');
  let timer=C.createTimer(300),soundContext=null,soundFailed=false,notified=false,view='numbers',projectMessage='',timerInvalid=false,tick=null;
  const now=()=>performance.now();
  function armSound(){
    if(!$('timerSound').checked)return;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)throw Error('audio unavailable');
      if(!soundContext)soundContext=new Audio();
      soundContext.resume().catch(()=>{soundFailed=true;refreshTimer();});
    }catch{soundFailed=true;}
  }
  function beep(){
    if(!$('timerSound').checked)return;
    try{
      if(!soundContext||soundContext.state!=='running')throw Error('audio unavailable');
      const oscillator=soundContext.createOscillator(),gain=soundContext.createGain(),start=soundContext.currentTime;
      oscillator.frequency.value=660;gain.gain.setValueAtTime(.12,start);gain.gain.exponentialRampToValueAtTime(.001,start+.55);
      oscillator.connect(gain);gain.connect(soundContext.destination);oscillator.start(start);oscillator.stop(start+.6);
    }catch{soundFailed=true;}
  }
  function refreshTimer(){
    if(tick!==null){clearTimeout(tick);tick=null;}
    let reading=C.timerReading(timer,now());
    if(reading.finished&&!notified){notified=true;C.timerPause(timer,now());beep();}
    const status=reading.finished?'timerFinished':reading.running?'timerRunning':timer.elapsed?'timerPaused':'timerReady';
    const value=C.formatTimer(reading.seconds);
    for(const id of ['timerDisplay','projectTime']){
      if($(id).textContent!==value)$(id).textContent=value;
      $(id).classList.toggle('finished',reading.finished);
    }
    const message=t(timerInvalid?'timerInvalid':status)+(soundFailed&&$('timerSound').checked?' · '+t('soundUnavailable'):'');
    for(const id of ['timerStatus','projectTimerStatus'])if($(id).textContent!==message)$(id).textContent=message;
    for(const id of ['timerStart','projectStart']){
      $(id).disabled=timerInvalid||reading.running||reading.finished;
      const label=t(timer.elapsed&&!reading.finished?'resume':'start');if($(id).textContent!==label)$(id).textContent=label;
    }
    for(const id of ['timerPause','projectPause'])$(id).disabled=!reading.running;
    $('timerMode').disabled=reading.running;
    $('timerMinutes').disabled=reading.running||timer.mode==='up';
    $('presets').querySelectorAll('button').forEach(b=>b.disabled=reading.running||timer.mode==='up');
    if(reading.running)tick=setTimeout(refreshTimer,250);
  }
  function configure(){
    const mode=$('timerMode').value,minutes=Number($('timerMinutes').value);
    if(mode==='down'&&(!Number.isInteger(minutes)||minutes<1||minutes>1440)){
      timerInvalid=true;$('timerMinutes').setAttribute('aria-invalid','true');refreshTimer();return false;
    }
    timerInvalid=false;$('timerMinutes').removeAttribute('aria-invalid');
    timer=C.createTimer(mode==='up'?300:minutes*60,mode);notified=false;refreshTimer();return true;
  }
  function start(){
    if(timerInvalid)return;
    if($('timerMode').value!==timer.mode||(timer.mode==='down'&&Number($('timerMinutes').value)*60000!==timer.duration)){
      if(!configure())return;
    }
    armSound();C.timerStart(timer,now());refreshTimer();
  }
  function pause(){C.timerPause(timer,now());refreshTimer();}
  function reset(){if(!configure())return;C.timerReset(timer);notified=false;refreshTimer();}
  $('timerMode').addEventListener('change',configure);
  $('timerMinutes').addEventListener('input',configure);
  $('presets').addEventListener('click',e=>{const b=e.target.closest('button[data-minutes]');if(!b||b.disabled)return;$('timerMinutes').value=b.dataset.minutes;configure();});
  $('timerSound').addEventListener('change',()=>{soundFailed=false;armSound();refreshTimer();});
  for(const id of ['timerStart','projectStart'])$(id).addEventListener('click',start);
  for(const id of ['timerPause','projectPause'])$(id).addEventListener('click',pause);
  for(const id of ['timerReset','projectResetTimer'])$(id).addEventListener('click',reset);
  function refreshProject(){
    if(!dialog.open && !dialog.isConnected)return;
    const source=$('result'),target=$('projectResult');
    if(target.textContent!==source.textContent)target.textContent=source.textContent;
    target.classList.toggle('message',source.classList.contains('message'));
    $('projectRemaining').textContent=$('remainingText').textContent;
    $('projectGroups').replaceChildren(...Array.from($('groups').children,el=>el.cloneNode(true)));
    $('projectGroupStatus').textContent=groups.length?$('groupStatus').textContent:(groupMessage?t(groupMessage):t('groupEmpty'));
    $('projectFullscreen').textContent=t(document.fullscreenElement?'exitFullScreen':'fullScreen');
    $('projectStatus').textContent=projectMessage?t(projectMessage):'';
    refreshTimer();
  }
  function selectView(v){
    view=v;
    for(const [name,button,panel,controls] of [
      ['numbers','projectNumbers','projectNumberPanel',['projectDraw','projectNewRound']],
      ['groups','projectGroupsBtn','projectGroupPanel',['projectMakeGroups']],
      ['timer','projectTimerBtn','projectTimerPanel',['projectStart','projectPause','projectResetTimer']]
    ]){
      $(button).setAttribute('aria-pressed',String(name===v));$(panel).hidden=name!==v;
      controls.forEach(id=>$(id).hidden=name!==v);
    }
    refreshProject();
  }
  $('projectBtn').addEventListener('click',()=>{
    projectMessage='';
    if(typeof dialog.showModal!=='function'){$('storageStatus').textContent=t('presentationUnavailable');return;}
    selectView(view);if(!dialog.open)dialog.showModal();$('projectClose').focus();
  });
  async function closeProject(){
    if(document.fullscreenElement===dialog&&document.exitFullscreen){try{await document.exitFullscreen();}catch{}}
    if(dialog.open)dialog.close();
  }
  $('projectClose').addEventListener('click',closeProject);
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeProject();});
  dialog.addEventListener('close',()=>{$('projectBtn').focus();});
  $('projectFullscreen').addEventListener('click',async()=>{
    projectMessage='';
    try{
      if(document.fullscreenElement===dialog){await document.exitFullscreen();}
      else if(dialog.requestFullscreen){await dialog.requestFullscreen();}
      else throw Error('unavailable');
    }catch{projectMessage='fullScreenUnavailable';}
    refreshProject();
  });
  document.addEventListener('fullscreenchange',()=>{if(dialog.open)refreshProject();});
  $('projectNumbers').addEventListener('click',()=>selectView('numbers'));
  $('projectGroupsBtn').addEventListener('click',()=>selectView('groups'));
  $('projectTimerBtn').addEventListener('click',()=>selectView('timer'));
  $('projectDraw').addEventListener('click',()=>{draw();refreshProject();});
  $('projectNewRound').addEventListener('click',()=>{sync(true);refreshProject();});
  $('projectMakeGroups').addEventListener('click',()=>{$('groupsBtn').click();refreshProject();});
  $('language').addEventListener('change',()=>{refreshProject();refreshTimer();});
  document.addEventListener('visibilitychange',refreshTimer);
  refreshTimer();
})();
