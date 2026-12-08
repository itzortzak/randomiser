const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const {createServer}=require('./server.cjs');
const {once}=require('node:events');
const axePath=require.resolve('axe-core/axe.min.js');
let errors;
test.beforeEach(async({page})=>{
  errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('./');
  await expect(page.locator('#drawBtn')).toHaveText('Draw');
});
test.afterEach(()=>expect(errors).toEqual([]));
async function setRange(page,min,max){
  await page.locator('#min').fill(String(min));
  await page.locator('#max').fill(String(max));
  await page.locator('#resetBtn').click();
}
test('draws exhaust without repeats; clearing history cannot restore pool',async({page})=>{
  await setRange(page,1,3);
  const values=[];
  for(let i=0;i<2;i++){await page.locator('#drawBtn').click();values.push(Number(await page.locator('#result').textContent()));}
  await page.locator('#clearHistoryBtn').click();
  await expect(page.locator('#remainingText')).toHaveText('Remaining: 1');
  await page.locator('#drawBtn').click();values.push(Number(await page.locator('#result').textContent()));
  expect(values.sort((a,b)=>a-b)).toEqual([1,2,3]);
  await page.locator('#drawBtn').click();await expect(page.locator('#result')).toContainText('Pool empty');
  await page.locator('#resetBtn').click();await expect(page.locator('#remainingText')).toHaveText('Remaining: 3');
});
test('range validation, keyboard entry, with-replacement mode and bulk draw',async({page})=>{
  await page.locator('#min').fill('');await page.locator('#drawBtn').click();
  await expect(page.locator('#result')).toHaveText('Enter both limits.');
  await setRange(page,7,7);
  await page.locator('#noRepeats').uncheck();
  await expect(page.locator('#drawAllBtn')).toBeDisabled();
  await page.locator('#max').press('Enter');await expect(page.locator('#result')).toHaveText('7');
  await page.locator('#drawBtn').click();await expect(page.locator('#result')).toHaveText('7');
  await page.locator('#noRepeats').check();await setRange(page,-2,2);
  await page.locator('#drawAllBtn').click();await expect(page.locator('#result')).toHaveText('5 drawn');
  await expect(page.locator('#remainingText')).toHaveText('Remaining: 0');
});
test('language and draw session survive reload',async({page})=>{
  await setRange(page,1,5);await page.locator('#drawBtn').click();
  const value=await page.locator('#result').textContent();
  await page.locator('#language').selectOption('el');await expect(page.locator('#drawBtn')).toHaveText('Κλήρωση');
  await page.reload();await expect(page.locator('html')).toHaveAttribute('lang','el');
  await expect(page.locator('#result')).toHaveText(value);await expect(page.locator('#remainingText')).toHaveText('Απομένουν: 4');
  await page.locator('#language').selectOption('en');await expect(page.locator('#drawBtn')).toHaveText('Draw');
});
test('balanced groups and both CSV downloads',async({page})=>{
  await setRange(page,1,7);await page.locator('#drawBtn').click();
  await page.locator('#groupCount').fill('3');await page.locator('#groupsBtn').click();
  const groups=(await page.locator('#groups .group p').allTextContents()).map(s=>s.split(', ').map(Number));
  expect(groups.map(g=>g.length)).toEqual([3,2,2]);
  expect(groups.flat().sort((a,b)=>a-b)).toEqual([1,2,3,4,5,6,7]);
  await expect(page.locator('#remainingText')).toHaveText('Remaining: 6');
  for(const [id,header,rows] of [['groupExport','group,number',7],['exportBtn','draw,number',1]]){
    const event=page.waitForEvent('download');await page.locator('#'+id).click();const download=await event;
    const csv=await fs.readFile(await download.path(),'utf8');const lines=csv.trim().split('\n');
    expect(lines[0]).toBe(header);expect(lines.length).toBe(rows+1);
  }
  await page.locator('#groupCount').fill('8');await page.locator('#groupsBtn').click();await expect(page.locator('#groupCount')).toHaveAttribute('aria-invalid','true');
});
test('timer validates input, starts, pauses, resumes and resets',async({page})=>{
  await page.locator('#timerMinutes').fill('0');await expect(page.locator('#timerStart')).toBeDisabled();
  await expect(page.locator('#timerStatus')).toContainText('1–1,440');
  await page.locator('[data-minutes="1"]').click();await expect(page.locator('#timerDisplay')).toHaveText('01:00');
  await page.locator('#timerStart').click();await expect(page.locator('#timerStatus')).toHaveText('Running');
  await expect(page.locator('#timerDisplay')).toHaveText('00:59',{timeout:5000});
  await page.locator('#timerPause').click();await expect(page.locator('#timerStatus')).toHaveText('Paused');
  const value=await page.locator('#timerDisplay').textContent();
  await expect(page.locator('#timerDisplay')).toHaveText(value);
  await page.locator('#timerStart').click();await expect(page.locator('#timerStatus')).toHaveText('Running');
  await page.locator('#timerReset').click();await expect(page.locator('#timerDisplay')).toHaveText('01:00');
  await page.locator('#timerMode').selectOption('up');await expect(page.locator('#timerDisplay')).toHaveText('00:00');
  await page.locator('#timerStart').click();await expect(page.locator('#timerDisplay')).toHaveText('00:01',{timeout:5000});
  await page.locator('#timerPause').click();
});
test('presentation switches views and restores focus',async({page})=>{
  await setRange(page,1,9);
  await page.locator('#projectBtn').click();await expect(page.locator('#projector')).toBeVisible();
  await page.locator('#projectDraw').click();await expect(page.locator('#projectResult')).toHaveText(await page.locator('#result').textContent());
  await page.locator('#projectGroupsBtn').click();await page.locator('#projectMakeGroups').click();await expect(page.locator('#projectGroups .group')).toHaveCount(4);
  await page.locator('#projectTimerBtn').click();await page.locator('#projectStart').click();await expect(page.locator('#projectTimerStatus')).toHaveText('Running');
  await page.locator('#projectPause').click();await page.locator('#projectClose').click();
  await expect(page.locator('#projector')).not.toBeVisible();await expect(page.locator('#projectBtn')).toBeFocused();
});
test('offline reload retains application and draw session',async({page,context,browserName})=>{
  // WebKit's setOffline can reject navigation before service-worker interception.
  // Use an independently stopped HTTP origin instead; no requests can reach it.
  let server=null,origin=null;
  const stop=async()=>{
    if(!server||!server.listening)return;
    const closed=new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));
    server.closeAllConnections();await closed;
  };
  if(browserName==='webkit'){
    server=createServer();server.listen(0,'127.0.0.1');await once(server,'listening');
    origin='http://127.0.0.1:'+server.address().port+'/randomiser/';
  }
  try{
    if(origin)await page.goto(origin);
    await expect(page.locator('#pwaStatus')).toContainText('Offline files are ready',{timeout:20000});
    await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller),{timeout:15000}).toBe(true);
    await setRange(page,1,8);await page.locator('#drawBtn').click();
    if(origin){
      await stop();
      await expect(fetch(origin,{signal:AbortSignal.timeout(3000)})).rejects.toThrow();
    }else await context.setOffline(true);
    await page.reload({waitUntil:'domcontentloaded'});
    await expect(page.locator('#remainingText')).toHaveText('Remaining: 7');
    await page.locator('#drawBtn').click();await expect(page.locator('#remainingText')).toHaveText('Remaining: 6');
    await page.locator('#groupsBtn').click();await expect(page.locator('#groups .group')).toHaveCount(4);
  }finally{if(origin)await stop();else await context.setOffline(false);}
});
test('responsive layout and automated accessibility checks in both languages',async({page})=>{
  for(const lang of ['en','el']){
    await page.locator('#language').selectOption(lang);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
    await page.addScriptTag({path:axePath});
    const result=await page.evaluate(async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
    expect(result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
  }
});
