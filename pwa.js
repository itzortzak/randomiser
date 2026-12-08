/* Progressive enhancement: no account or external service needed. */
'use strict';
(function(){
  const install=$('installBtn'), status=$('pwaStatus'), help=$('installHelp'), update=$('pwaUpdate');
  let prompt=null,reg=null,ready=false,failed=false,installMessage='';
  const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  function refresh(){
    install.hidden=!prompt||standalone();
    help.hidden=standalone();
    help.textContent=t('installHint');
    const key=failed?'offlineUnavailable':ready?(navigator.onLine?'offlineReady':'offlineActive'):'offlinePreparing';
    status.textContent=t(key)+(installMessage?' · '+t(installMessage):'');
    update.hidden=!(reg&&reg.waiting);
    update.textContent=t('updateWaiting');
  }
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();prompt=event;refresh();});
  window.addEventListener('appinstalled',()=>{prompt=null;installMessage='installed';refresh();});
  install.addEventListener('click',async()=>{
    if(!prompt)return;
    const pending=prompt;prompt=null;
    try{await pending.prompt();const choice=await pending.userChoice;installMessage=choice.outcome==='accepted'?'installAccepted':'';}
    catch{installMessage='installUnavailable';}
    refresh();
  });
  function watch(worker){
    if(worker)worker.addEventListener('statechange',()=>{if(worker.state==='redundant'&&!reg.active){failed=true;}if(reg.active){ready=true;failed=false;}refresh();});
  }
  if('serviceWorker' in navigator&&window.isSecureContext){
    navigator.serviceWorker.register('./sw.js').then(registration=>{
      reg=registration;ready=!!reg.active;watch(reg.installing);watch(reg.waiting);
      reg.addEventListener('updatefound',()=>watch(reg.installing));
      navigator.serviceWorker.ready.then(()=>{ready=true;failed=false;refresh();});
      refresh();
    }).catch(()=>{failed=true;refresh();});
    navigator.serviceWorker.addEventListener('controllerchange',()=>{ready=true;refresh();});
  }else failed=true;
  window.addEventListener('online',refresh);window.addEventListener('offline',refresh);
  $('language').addEventListener('change',refresh);
  refresh();
})();
