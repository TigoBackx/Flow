// Snelle controle van de belangrijkste functies. Gebruik:
//   cd <repo> && python3 -m http.server 8767 &   (eenmalig)
//   node tests/smoke.js            -> print OK/FOUT per onderdeel, exit 1 bij een fout
// Draait in Chromium (Playwright) met iPhone-formaat en touch.
const {chromium}=require('playwright');
const URL=process.env.FLOW_URL||'http://localhost:8767/';
(async()=>{const b=await chromium.launch();let fails=0;const ok=(name,cond,info='')=>{console.log((cond?'OK   ':'FOUT ')+name+(info?'  '+info:''));if(!cond)fails++};
const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:390,height:844},hasTouch:true,isMobile:true,colorScheme:'dark'});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{delete Navigator.prototype.vibrate});
await p.goto(URL);await p.waitForTimeout(400);
// testdata: 5 weken trainingen voor elk schema
await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('flow.v1'));const t=Date.now();S.sessions=[];
  for(let w=4;w>=0;w--)S.plan.forEach((d,j)=>{const dt=new Date(t-(w*7+j*2+1)*864e5);S.sessions.push({id:'q'+w+j,date:dt.toISOString().slice(0,10),ts:dt.getTime(),dayId:d.id,name:d.name,min:55,ex:d.ex.slice(0,6).map((e,k)=>({name:e.name,mg:e.mg,sets:[1,2,3].map(()=>({kg:30+k*8,reps:8}))})),prs:[]})});
  S.sessions.sort((a,b)=>a.ts-b.ts);S.settings.lastBackup=t;S.active=null;localStorage.setItem('flow.v1',JSON.stringify(S))});
await p.reload();await p.waitForTimeout(1000);
const cdp=await ctx.newCDPSession(p);const tp=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const swipe=async(x0,dx,y=450)=>{await tp('touchStart',x0,y);for(let i=1;i<=10;i++){await tp('touchMove',x0+dx*i/10,y);await p.waitForTimeout(16)}await tp('touchEnd');await p.waitForTimeout(700)};

// tabs
for(const t of ['plan','prog','body','train']){await p.click(`.tabs [data-tab=${t}]`);await p.waitForTimeout(500)}
ok('alle tabs openen zonder fouten',!errs.length,errs.join(' | '));

// schema: volgorde eerstvolgende training
await p.click('.tabs [data-tab=plan]');await p.waitForTimeout(500);
const order=await p.evaluate(()=>{const t=new Date().getDay();return [...document.querySelectorAll('.card.pd')].map(c=>c.dataset.pd)});
ok('schema-kaarten hebben data-pd',order.length>0&&order.every(Boolean));

// progressie: swipen, breedte blijft gelijk (anders zoomt iOS uit)
await p.click('.tabs [data-tab=prog]');await p.waitForTimeout(1500);
await tp('touchStart',320,450);for(let i=1;i<=10;i++){await tp('touchMove',320-15*i,450);await p.waitForTimeout(16)}
const wDrag=await p.evaluate(()=>document.documentElement.scrollWidth);await tp('touchEnd');await p.waitForTimeout(700);
ok('pagina niet breder tijdens swipe',wDrag<=390,'scrollWidth='+wDrag);
ok('swipe gaat naar Oefeningen',await p.evaluate(()=>document.querySelector('#pvb').dataset.v==='ex'));
await swipe(320,-200);ok('swipe gaat naar Overzicht',await p.evaluate(()=>document.querySelector('#pvb').dataset.v==='ov'));
await swipe(70,200);await swipe(70,200);
ok('terug naar Records, geen losse buurpagina',await p.evaluate(()=>document.querySelector('#pvb').dataset.v==='rec'&&!document.querySelector('.pvp.nb')));
await p.click('[data-a=pv][data-v=ov]');await p.waitForTimeout(900);
ok('tik op Overzicht toont grafiek',await p.evaluate(()=>document.querySelector('#pvb').dataset.v==='ov'&&!!document.querySelector('#pvb #vfig svg')));

// training: set afvinken, PR-label, geschiedenis, set verwijderen
await p.click('.tabs [data-tab=train]');await p.waitForTimeout(500);await p.click('.hero [data-a=start]');await p.waitForTimeout(1200);
const row=i=>p.$(`.ex[data-e="0"] .sr[data-s="${i}"]`);
const tick=async(i,kg,r)=>{const el=await row(i);await (await el.$('.kg')).fill(kg);await (await el.$('.rp')).fill(r);await (await el.$('.ck')).click();await p.waitForTimeout(600)};
await tick(0,'200','8');
ok('PR-label bij record-set',await p.evaluate(()=>!!document.querySelector('.ex[data-e="0"] .sr[data-s="0"] .prb')));
ok('set staat als done in opslag',await p.evaluate(()=>JSON.parse(localStorage.getItem('flow.v1')).active.ex[0].sets[0].done===true));
await p.click('.ex[data-e="0"] h3[data-a=exhist]');await p.waitForTimeout(700);
ok('geschiedenis-venster opent',await p.evaluate(()=>document.querySelector('#sh.on')&&/Beste set per maand/.test(document.querySelector('#pan').textContent)));
await p.evaluate(()=>{const s=document.querySelector('#sh');if(s&&s.classList.contains('on'))s.click()});await p.waitForTimeout(600);
const n0=await p.evaluate(()=>JSON.parse(localStorage.getItem('flow.v1')).active.ex[0].sets.length);
const bb=await (await (await row(1)).$('.n')).boundingBox();await tp('touchStart',bb.x+4,bb.y+4);await p.waitForTimeout(700);await tp('touchEnd');await p.waitForTimeout(800);
const menu=await p.$('[data-a=setdel]');ok('ingedrukt houden opent verwijder-menu',!!menu);
if(menu){await menu.click();await p.waitForTimeout(700)}
ok('set verwijderd',await p.evaluate(()=>JSON.parse(localStorage.getItem('flow.v1')).active.ex[0].sets.length)===n0-1);

// instellingen
await p.evaluate(()=>scrollTo(0,0));await p.click('[data-a=settings]');await p.waitForTimeout(700);
ok('instellingen: back-up direct boven Alles wissen',await p.evaluate(()=>{const t=document.querySelector('#pan').textContent;return t.indexOf('App-versie')<t.indexOf('Back-up')&&t.indexOf('Back-up')<t.indexOf('Alles wissen')}));

ok('geen JavaScript-fouten',!errs.length,errs.join(' | '));
await b.close();console.log(fails?`\n${fails} FOUT(EN)`:'\nAlles OK');process.exit(fails?1:0)})();
