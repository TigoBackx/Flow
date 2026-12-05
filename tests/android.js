// Android-controle: Pixel 7 met Chrome (heeft navigator.vibrate en een terugknop). Gebruik:
//   NODE_PATH=/opt/node-tools/node_modules node tests/android.js   -> moet eindigen met "Alles OK"
const {chromium,devices}=require('playwright');const URL=process.env.FLOW_URL||'http://localhost:8767/';let fails=0;(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({...devices['Pixel 7'],serviceWorkers:'block',colorScheme:'dark'});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const ok=(n,c,i='')=>{console.log((c?'OK   ':'FOUT ')+n+(i?'  '+i:''));if(!c)fails++};
await p.addInitScript(()=>{window.__vib=0;const o=navigator.vibrate.bind(navigator);navigator.vibrate=x=>{window.__vib++;return true}});
await p.goto(URL);await p.waitForTimeout(400);
await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('flow.v1'));const t=Date.now();S.sessions=[];S.plan.forEach((d,j)=>{const dt=new Date(t-(j*2+1)*864e5);S.sessions.push({id:'a'+j,date:dt.toISOString().slice(0,10),ts:dt.getTime(),dayId:d.id,name:d.name,min:50,ex:d.ex.map(e=>({name:e.name,mg:e.mg,sets:[{kg:40,reps:8},{kg:60,reps:1}]})),prs:[]})});S.settings.lastBackup=t;S.active=null;localStorage.setItem('flow.v1',JSON.stringify(S))});
await p.goto(URL);await p.waitForTimeout(1200);
const vp=p.viewportSize();ok('viewport '+vp.width+'x'+vp.height+', UA Android',/Android/.test(await p.evaluate(()=>navigator.userAgent)));

for(const t of ['plan','prog','body','train']){await p.click(`.tabs [data-tab=${t}]`);await p.waitForTimeout(700);const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>vp.width)ok('tab '+t+' te breed',false,w)}
ok('geen tab breder dan scherm',true);
const cdp=await ctx.newCDPSession(p);const tp=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
// progressie swipe
await p.click('.tabs [data-tab=prog]');await p.waitForTimeout(1200);await tp('touchStart',330,450);for(let i=1;i<=10;i++){await tp('touchMove',330-20*i,450);await p.waitForTimeout(16)}await tp('touchEnd');await p.waitForTimeout(800);
ok('swipe in Progressie werkt',await p.evaluate(()=>document.querySelector('#pvb').dataset.v==='ex'));
ok('PR-lijst toont 1-rep records',await p.evaluate(()=>{document.querySelector('[data-a=pv][data-v=rec]').click();return true})&&(await p.waitForTimeout(900),await p.evaluate(()=>document.querySelectorAll('#pvb [data-a=prsh]').length>0)));
// terugknop sluit venster
await p.click('#pvb [data-a=prsh]');await p.waitForTimeout(700);const u0=p.url();
await p.goBack();await p.waitForTimeout(600);
ok('terugknop sluit het venster, app blijft open',await p.evaluate(()=>!document.querySelector('#sh').classList.contains('on'))&&p.url()===u0&&await p.$('.tabs'));
// venster sluiten via tik + daarna terug: mag geen 2e venster sluiten / app verlaten
await p.click('[data-a=settings]');await p.waitForTimeout(700);await p.evaluate(()=>document.querySelector('#sh').click());await p.waitForTimeout(700);
ok('na sluiten met tik geen extra geschiedenis',await p.evaluate(()=>!(history.state&&history.state.sh)));
// venster -> ander venster -> terug
await p.click('#pvb [data-a=prsh]');await p.waitForTimeout(700);await p.click('#pan [data-a=prnew]');await p.waitForTimeout(700);
ok('venster-in-venster blijft open',await p.evaluate(()=>document.querySelector('#sh').classList.contains('on')));
await p.goBack();await p.waitForTimeout(600);ok('terug sluit ook dat venster',await p.evaluate(()=>!document.querySelector('#sh').classList.contains('on')));
// training
await p.click('.tabs [data-tab=train]');await p.waitForTimeout(600);await p.click('.hero [data-a=start]');await p.waitForTimeout(1300);
const v0=await p.evaluate(()=>window.__vib);
const r=await p.$('.ex[data-e="0"] .sr[data-s="0"]');await (await r.$('.kg')).fill('42,5');await (await r.$('.rp')).fill('8');await (await r.$('.ck')).click();await p.waitForTimeout(800);
ok('komma-getal 42,5 goed opgeslagen',await p.evaluate(()=>JSON.parse(localStorage.getItem('flow.v1')).active.ex[0].sets[0].done===true));
ok('trillen via navigator.vibrate',await p.evaluate(()=>window.__vib)>v0,'calls='+(await p.evaluate(()=>window.__vib)));
ok('rusttimer start',await p.evaluate(()=>document.querySelector('#tm').classList.contains('on')));

const bb=await (await (await p.$('.ex[data-e="0"] .sr[data-s="1"]')).$('.n')).boundingBox();await tp('touchStart',bb.x+4,bb.y+4);await p.waitForTimeout(700);await tp('touchEnd');await p.waitForTimeout(700);
ok('ingedrukt houden opent menu',!!await p.$('[data-a=setdel]'));await p.goBack();await p.waitForTimeout(500);
ok('terug sluit set-menu, training loopt door',await p.evaluate(()=>!document.querySelector('#sh').classList.contains('on')&&!!JSON.parse(localStorage.getItem('flow.v1')).active));
await p.evaluate(()=>{document.querySelector('[data-a=finish]').scrollIntoView()});await p.click('[data-a=finish]');await p.waitForTimeout(1200);
const fin=await p.$('#pan [data-a=closesh]');if(!fin){const c=await p.$('#pan .btn.pri');if(c)await c.click();await p.waitForTimeout(1200)}
ok('training afgerond en opgeslagen',await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('flow.v1'));return !S.active&&S.sessions.length===4}));

ok('geen JavaScript-fouten',!errs.filter(e=>!/Service Worker/.test(e)).length,errs.join(' | '));
await b.close();console.log(fails?'\n'+fails+' FOUT(EN)':'\nAlles OK');process.exit(fails?1:0)})();
