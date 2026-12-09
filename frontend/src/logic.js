export function init(){
const $=id=>document.getElementById(id),pad=n=>String(n).padStart(2,'0');
let still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const GL='!<>-_\\/[]{}=+*^?#%&@$';
const rnd=()=>GL[Math.random()*GL.length|0];

/* ASCII frames */
document.querySelectorAll('.box').forEach(b=>{
  const add=(c,s,css)=>{const i=document.createElement('i');i.className=c;i.textContent=s;i.setAttribute('aria-hidden','true');if(css)i.style.cssText=css;b.appendChild(i)};
  add('t','+'+'-'.repeat(400));add('b','+'+'-'.repeat(400));add('l','|\n'.repeat(150));add('r','|\n'.repeat(150));
  add('','+','top:0;right:0');add('','+','bottom:0;right:0');
});

/* letter-changing effect: characters settle left to right */
function scramble(el,text,ms=900){
  if(still){el.textContent=text;return}
  cancelAnimationFrame(el._r);const t0=performance.now();
  (function f(t){
    const p=Math.min(1,Math.max(0,(t-t0)/ms)),n=Math.floor(p*text.length);
    el.textContent=text.slice(0,n)+[...text.slice(n)].map(c=>c===' '||c==='\n'?c:rnd()).join('');
    if(p<1)el._r=requestAnimationFrame(f);
  })(t0);
}

/* 5-row bitmap font */
const F={A:'01110 10001 11111 10001 10001',L:'10000 10000 10000 10000 11111',R:'11110 10001 11110 10010 10001',M:'10001 11011 10101 10001 10001',B:'11110 10001 11110 10001 11110',O:'01110 10001 10001 10001 01110',T:'11111 00100 00100 00100 00100',' ':'000 000 000 000 000',':':'0 1 0 1 0',
0:'111 101 101 101 111',1:'010 110 010 010 111',2:'111 001 111 100 111',3:'111 001 111 001 111',4:'101 101 111 001 001',5:'111 100 111 001 111',6:'111 100 111 101 111',7:'111 001 001 001 001',8:'111 101 111 101 111',9:'111 101 111 001 111'};
const big=(s,ch)=>[0,1,2,3,4].map(r=>[...s].map(c=>[...F[c].split(' ')[r]].map(b=>b==='1'?ch+ch:'  ').join('')).join('  ')).join('\n');

try{if((JSON.parse(localStorage.getItem('alarmbot'))||{}).cfg?.anim===false)still=true}catch(e){}
const narrow=matchMedia('(max-width:600px)');
let bannerText,bannerStart=performance.now();
const makeBanner=()=>{bannerText=narrow.matches?big('ALARM','#')+'\n\n'+big('BOT','#'):big('ALARM BOT','#');$('banner').textContent=bannerText};
makeBanner();narrow.addEventListener('change',makeBanner);
setInterval(()=>{
  if(still){$('banner').textContent=bannerText;return}
  const age=performance.now()-bannerStart,w=(age/25)%150-20;
  $('banner').textContent=bannerText.split('\n').map((line,y)=>[...line].map((c,x)=>{
    if(c!=='#')return c;
    if(age<1500&&x>age/15)return rnd();
    const d=x+y*2-w;
    return d>0&&d<9?rnd():Math.random()<.004?rnd():'#';
  }).join('')).join('\n');
},80);
document.querySelectorAll('[data-scramble]').forEach(e=>{const t=e.textContent;scramble(e,t,1200);e.addEventListener('pointerenter',()=>scramble(e,t,500))});


/* state */
let S={status:'AVAILABLE',alarms:[{t:'07:00',n:'Wake up',on:true},{t:'13:00',n:'Study block',on:false}],week:{}};
const STORE='alarmbot';
const save=()=>{try{localStorage.setItem(STORE,JSON.stringify(S))}catch(e){}};
try{
  const raw=localStorage.getItem(STORE);
  if(raw){const d=JSON.parse(raw); if(d&&typeof d==='object')S=Object.assign(S,d)}
}catch(e){}
addEventListener('beforeunload',save);
addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')save()});

/* status */
const ST={AVAILABLE:['^   ^','\\___/'],SLEEPING:['-   -','  o  '],STUDYING:['o   o',' --- '],SCHOOL:['O   O',' \\_/ '],BUSY:['>   <',' ___ '],FOCUS:['=   =',' === ']};
if(!ST[S.status])S.status='AVAILABLE';
let blink=false;
function face(){const[e,m]=ST[S.status];$('face').textContent=` _____|_____ \n|  ${blink?'-   -':e}    |\n|   ${m}   |\n|___________|`}
function setStatus(s){S.status=s;save();face();const el=$('statusTxt');el.className='s-'+s;scramble(el,'<< '+s+' >>',600);
  document.querySelectorAll('#statuses button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===s))}
$('statuses').textContent='';
Object.keys(ST).forEach(s=>{const b=document.createElement('button');b.textContent=s;b.onclick=()=>setStatus(s);$('statuses').appendChild(b)});
setInterval(()=>{blink=true;face();setTimeout(()=>{blink=false;face()},160)},4000);

/* alarms */
function renderAlarms(){
  const ul=$('alarms');ul.textContent='';
  S.alarms.sort((a,b)=>a.t.localeCompare(b.t));
  S.alarms.forEach((a,i)=>{
    const li=document.createElement('li');li.className=a.on?'':'off';
    const s=document.createElement('span');s.textContent=a.t+'  '+a.n;
    const on=document.createElement('button');on.textContent=a.on?'ON':'OFF';on.onclick=()=>{a.on=!a.on;save();renderAlarms()};
    const del=document.createElement('button');del.textContent='X';del.setAttribute('aria-label','Delete '+a.n);del.onclick=()=>{S.alarms.splice(i,1);save();renderAlarms()};
    li.append(s,on,del);ul.appendChild(li);
  });
  if(!S.alarms.length)ul.innerHTML='<li><span class="dim">No alarms. Add one below.</span></li>';
  nextAlarm();
}
const addAlarm=(t,n)=>{S.alarms.push({t,n:n||'Alarm',on:true});save();renderAlarms()};
$('add').onsubmit=e=>{e.preventDefault();unlock();addAlarm($('aTime').value,$('aName').value.trim());$('aName').value=''};
function nextAlarm(){
  const d=new Date(),now=d.getHours()*60+d.getMinutes();
  const l=S.alarms.filter(a=>a.on).map(a=>{const[h,m]=a.t.split(':');return{a,w:(h*60+ +m-now+1439)%1440+1}}).sort((x,y)=>x.w-y.w)[0];
  $('next').textContent=l?`next: ${l.a.t} ${l.a.n} (in ${l.w/60|0}h ${pad(l.w%60)}m)`:'next: no alarm set';
}

/* ringing */
let ac,beep,ringing=null,snoozed=[];
function unlock(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}}
addEventListener('pointerdown',unlock);addEventListener('keydown',unlock);
function ring(a){
  ringing=a;$('ring').hidden=false;$('ringName').textContent=a.t+'  '+a.n;$('stop').focus();let f=0;
  clearInterval(beep);beep=setInterval(()=>{
    $('ringArt').textContent=f++%2?'  \\  _  /\n ((  (_)  ))\n  /     \\\n  WAKE UP!':'     _\n    (_)\n  ((   ))\n  wake up!';
    if(ac&&S.cfg.sound){const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=f%2?880:660;g.gain.value=.05;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.2)}
  },450);
}
function stop(){clearInterval(beep);$('ring').hidden=true;ringing=null}
$('stop').onclick=stop;
$('snooze').onclick=()=>{snoozed.push({at:Date.now()+S.cfg.snooze*6e4,a:ringing});stop();say('snoozed for '+S.cfg.snooze+' minutes')};

/* weekly grid */
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],M=['..','##','xx'],W=['unset','free','busy'],g=$('week');
g.textContent='';
g.appendChild(document.createElement('span'));
for(let h=7;h<21;h++){const s=document.createElement('span');s.textContent=pad(h);s.style.textAlign='center';g.appendChild(s)}
days.forEach(d=>{const s=document.createElement('span');s.textContent=d;g.appendChild(s);
  for(let h=7;h<21;h++){const k=d+h,b=document.createElement('button');
    const paint=()=>{const v=S.week[k]||0;b.textContent=M[v];b.dataset.v=v;b.setAttribute('aria-label',`${d} ${h}:00 ${W[v]}`)};
    b.onclick=()=>{S.week[k]=((S.week[k]||0)+1)%3;save();paint()};paint();g.appendChild(b)}});

/* console */
function say(t){$('log').textContent+='bot> '+t+'\n';$('log').scrollTop=1e9}
function run(line){
  const[c,x,...rest]=line.trim().split(/\s+/);
  switch((c||'').toLowerCase()){
    case'ls':return PAGES.join('  ');
    case'cd':{const t=(x||'home').replace(/[~./]/g,'')||'home';if(!PAGES.includes(t))return'no such directory';location.hash=t;return''}
    case'help':return'ls, cd <page>\nstatus [available|sleeping|studying|school|busy|focus]\nalarm HH:MM label\nfree  (free hours today)\nclear';
    case'status':if(x){const s=x.toUpperCase();if(!ST[s])return'unknown status. try: available, sleeping, studying, school, busy, focus';setStatus(s)}return'you are '+S.status;
    case'alarm':if(!/^([01]?\d|2[0-3]):[0-5]\d$/.test(x||''))return'use: alarm HH:MM label';addAlarm(x.padStart(5,'0'),rest.join(' '));return'alarm set for '+x;
    case'free':{const d=days[(new Date().getDay()+6)%7],h=[];for(let i=7;i<21;i++)if(S.week[d+i]===1)h.push(pad(i)+':00');return h.length?d+' free: '+h.join(', '):'no free hours marked for '+d}
    case'clear':$('log').textContent='';return'';
    default:return'unknown command. type help';
  }
}
$('con').onsubmit=e=>{e.preventDefault();const v=$('cmd').value;if(!v.trim())return;$('log').textContent+='$ '+v+'\n';$('cmd').value='';const r=run(v);if(r)say(r)};

/* tick */
let last='',sp=0;
function tick(){
  const d=new Date(),hm=pad(d.getHours())+':'+pad(d.getMinutes()),s=pad(d.getSeconds());
  $('clock').textContent=big(S.cfg.h12?pad(d.getHours()%12||12)+hm.slice(2):hm,'#')+(S.cfg.h12?'  '+(d.getHours()<12?'AM':'PM'):'')+'\n\n'+'='.repeat(+s/2|0)+'>'+' :'+s;
  $('date').textContent=d.toDateString();
  const stamp=d.toDateString()+hm;
  if(stamp!==last){last=stamp;nextAlarm();const a=S.alarms.find(a=>a.on&&a.t===hm);if(a)ring(a)}
  automate(d);
  const i=snoozed.findIndex(z=>Date.now()>=z.at);if(i>=0)ring(snoozed.splice(i,1)[0].a);
}
/* config + new features */
S.cfg=Object.assign({theme:'auto',accent:'teal',bg:true,zoom:'1',anim:true,user:'clrk',h12:false,sound:true,snooze:'5'},S.cfg);
S.auto=Object.assign({week:false,quiet:false,from:'22:00',to:'06:00'},S.auto);
S.on=Object.assign({messenger:true,instagram:true},S.on);
S.tpl=Object.assign({AVAILABLE:"Hi! I'm available. What's up?",BUSY:"I'm busy right now. I'll reply later.",FOCUS:"In focus mode. I'll get back to you soon.",SLEEPING:"I'm sleeping. I'll reply when I wake up.",STUDYING:"I'm studying. I'll reply after.",SCHOOL:"I'm at school right now. I'll reply later."},S.tpl);

const PAGES=['home','alarms','schedule','automation','messenger','instagram','assistant','config'];
$('tabs').textContent='';
PAGES.forEach(p=>{const a=document.createElement('a');a.href='#'+p;a.textContent='./'+p;$('tabs').appendChild(a)});
const page=()=>PAGES.includes(location.hash.slice(1))?location.hash.slice(1):'home';
function route(){
  const p=page();
  document.querySelectorAll('[data-page]').forEach(s=>{s.hidden=s.dataset.page!==p;if(!s.hidden){const t=s.querySelector('h2');}});
  document.querySelectorAll('#tabs a').forEach(a=>a.hash==='#'+p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  scramble($('path'),(S.cfg.user||'user')+'@alarmbot:~/'+p+'$',500);
}
addEventListener('hashchange',route);

function applyCfg(){
  const c=S.cfg,r=document.documentElement;
  if(c.theme==='auto'){if(applyCfg.set)r.removeAttribute('data-theme')}else{r.dataset.theme=c.theme;applyCfg.set=true}
  r.dataset.accent=c.accent;document.querySelector('.wrap').style.zoom=c.zoom;
  still=!c.anim||matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function bind(id,obj,key,after){
  const e=$(id),box=e.type==='checkbox';e[box?'checked':'value']=obj[key];
  e.onchange=()=>{obj[key]=box?e.checked:e.value;save();after&&after()};
}
const cfgDone=()=>{applyCfg();route();last=''};
for(const[id,k]of[['cTheme','theme'],['cAccent','accent'],['cZoom','zoom'],['cAnim','anim'],['cBg','bg'],['cUser','user'],['c12','h12'],['cSound','sound'],['cSnooze','snooze']])bind(id,S.cfg,k,cfgDone);
let autoKey='';
const redo=()=>{autoKey=''};
bind('autoWeek',S.auto,'week',redo);bind('autoQuiet',S.auto,'quiet',redo);bind('qFrom',S.auto,'from',redo);bind('qTo',S.auto,'to',redo);
bind('messengerOn',S.on,'messenger');bind('instagramOn',S.on,'instagram');
$('tpl').textContent='';
Object.keys(ST).forEach(k=>{const l=document.createElement('label');l.textContent=k;const i=document.createElement('input');i.id='tpl'+k;i.value=S.tpl[k];i.onchange=()=>{S.tpl[k]=i.value;save()};l.appendChild(i);$('tpl').appendChild(l)});

/* applies a rule only when it changes, so a manual status is kept until then */
function automate(d){
  const hm=pad(d.getHours())+':'+pad(d.getMinutes()),a=S.auto;
  const quiet=a.quiet&&(a.from<=a.to?hm>=a.from&&hm<a.to:hm>=a.from||hm<a.to);
  const v=a.week?S.week[days[(d.getDay()+6)%7]+d.getHours()]:0;
  const want=quiet?'SLEEPING':v===1?'AVAILABLE':v===2?'BUSY':'';
  $('autoNote').textContent=want?'active rule sets: '+want:'no rule active right now';
  if(want!==autoKey){autoKey=want;if(want)setStatus(want)}
}

const put=(id,t)=>{$(id).textContent+=t+'\n';$(id).scrollTop=1e9};
document.querySelectorAll('[data-chat]').forEach(f=>f.onsubmit=e=>{
  e.preventDefault();const k=f.dataset.chat,i=$(k+'In'),v=i.value.trim();if(!v)return;i.value='';
  put(k+'Chat','sender> '+v);put(k+'Chat',S.on[k]?'bot>    '+S.tpl[S.status]:'(auto-reply is off)');
});

function assist(q){
  const s=q.toLowerCase(),m=s.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  if(/wake|alarm|remind/.test(s)){
    if(!m)return'what time? example: wake me at 6:30';
    let h=+m[1];const n=+(m[2]||0);if(m[3]){if(h<1||h>12)return'that time does not look right';h=h%12+(m[3]==='pm'?12:0)}
    if(h>23||n>59)return'that time does not look right';
    const t=pad(h)+':'+pad(n);addAlarm(t,/remind/.test(s)?'Reminder':'Wake up');return'alarm set for '+t+' (24h)';
  }
  if(/free|schedule/.test(s))return run('free');
  if(/status|am i/.test(s)&&!/set/.test(s))return'you are '+S.status;
  const w=s.match(/\b(available|sleeping|studying|school|busy|focus)\b/);if(w){setStatus(w[1].toUpperCase());return'done. you are '+S.status}
  return'try: "wake me at 6:30", "am I free today", "set me busy"';
}
$('asForm').onsubmit=e=>{e.preventDefault();const v=$('asIn').value.trim();if(!v)return;$('asIn').value='';put('asChat','you> '+v);put('asChat','bot> '+assist(v))};
put('asChat','bot> hi. ask me to set an alarm or your status.');

let armed=false;
$('reset').onclick=()=>{if(!armed){armed=true;$('reset').textContent='TAP AGAIN TO ERASE';setTimeout(()=>{armed=false;$('reset').textContent='RESET ALL DATA'},4000);return}
  try{localStorage.removeItem(STORE)}catch(e){}location.reload()};
/* phases 1-5 */
S.stopped=!!S.stopped;S.until=S.until||0;
S.opt=Object.assign({exp:'0',back:true,override:false,everyone:false,slOn:false,bed:'22:00',srv:'',key:'',expired:false},S.opt);
S.people=S.people||[{name:'Sample Mom',group:'family',id:''},{name:'Sample Classmate',group:'school',id:''}];
S.groups=S.groups||['family'];S.classes=S.classes||[];S.sum=S.sum||{d:'',t:{}};

function notify(title,body){
  try{if(Notification.permission!=='granted')return;
    const direct=()=>{try{new Notification(title,{body})}catch(e){}};
    navigator.serviceWorker?navigator.serviceWorker.getRegistration().then(r=>r?r.showNotification(title,{body,vibrate:[300,100,300]}):direct()).catch(direct):direct();
  }catch(e){}
}
if(location.protocol==='https:'&&navigator.serviceWorker)navigator.serviceWorker.register('sw.js').catch(()=>{});
$('perm').onclick=async()=>{let r='unsupported';try{r=await Notification.requestPermission()}catch(e){}$('permNote').textContent=r==='granted'?'Notifications are on.':'Not available here ('+r+'). On iPhone, add the deployed site to your Home Screen first.'};
$('testN').onclick=()=>{notify('Alarm Bot','Test notification');if(!window.Notification||Notification.permission!=='granted')$('permNote').textContent='Enable notifications first.'};

async function sync(){
  const o=S.opt;if(!o.srv||!o.key)return;
  const ids=S.people.filter(p=>p.id&&S.groups.includes(p.group)).map(p=>p.id);
  try{const r=await fetch(o.srv.replace(/\/$/,'')+'/state',{method:'POST',headers:{'content-type':'application/json','x-admin-key':o.key},
    body:JSON.stringify({message:S.tpl[S.status],stopped:S.stopped||o.expired,messenger:S.on.messenger,instagram:S.on.instagram,everyone:o.everyone,allowed:ids,until:S.until/1000,back:o.back,back_message:S.tpl.AVAILABLE})});
    $('syncNote').textContent=r.ok?'Synced.':'Server refused the sync ('+r.status+'). Check the admin key.'}
  catch(e){$('syncNote').textContent='Could not reach the server.'}
}
const keep=()=>{save();sync()};
const baseSet=setStatus;
setStatus=function(s){baseSet(s);const m=+S.opt.exp;S.until=s!=='AVAILABLE'&&m?Date.now()+m*6e4:0;S.opt.expired=false;keep()};
document.querySelectorAll('#statuses button').forEach(b=>b.onclick=()=>setStatus(b.textContent));

bind('exp',S.opt,'exp',()=>setStatus(S.status));bind('back',S.opt,'back',sync);bind('override',S.opt,'override',()=>{autoKey=''});
bind('everyone',S.opt,'everyone',sync);bind('slOn',S.opt,'slOn');bind('bed',S.opt,'bed');bind('srv',S.opt,'srv');bind('key',S.opt,'key');
$('sync').onclick=()=>{if(!S.opt.srv||!S.opt.key)$('syncNote').textContent='Enter the server URL and admin key first.';sync()};
for(const k of ['messengerOn','instagramOn']){const e=$(k),f=e.onchange;e.onchange=()=>{f();sync()}}
Object.keys(ST).forEach(k=>$('tpl'+k).addEventListener('change',sync));

function item(ul,text,remove){const li=document.createElement('li'),s=document.createElement('span'),b=document.createElement('button');s.textContent=text;b.type='button';b.textContent='X';b.setAttribute('aria-label','Delete '+text);b.onclick=remove;li.append(s,b);$(ul).appendChild(li)}
function renderPeople(){
  $('people').textContent='';S.people.forEach((p,i)=>item('people',p.name+' ('+p.group+')',()=>{S.people.splice(i,1);keep();renderPeople()}));
  $('groups').textContent='';[...new Set(S.people.map(p=>p.group))].forEach(g=>{const l=document.createElement('label'),c=document.createElement('input');l.className='row';c.type='checkbox';c.checked=S.groups.includes(g);c.onchange=()=>{S.groups=c.checked?[...S.groups,g]:S.groups.filter(x=>x!==g);keep()};l.append(c,g);$('groups').appendChild(l)});
  document.querySelectorAll('.who').forEach(sel=>{sel.textContent='';S.people.forEach((p,i)=>sel.add(new Option(p.name,i)));sel.add(new Option('unknown sender',-1))});
}
$('pForm').onsubmit=e=>{e.preventDefault();const n=$('pName').value.trim(),g=$('pGroup').value.trim().toLowerCase();if(!n||!g)return;S.people.push({name:n,group:g,id:$('pId').value.trim()});e.target.reset();keep();renderPeople()};
document.querySelectorAll('[data-chat]').forEach(f=>f.onsubmit=e=>{
  e.preventDefault();const k=f.dataset.chat,i=$(k+'In'),v=i.value.trim();if(!v)return;i.value='';
  const p=S.people[+f.querySelector('.who').value];put(k+'Chat',(p?p.name:'unknown')+'> '+v);
  const why=S.stopped?'emergency stop':!S.on[k]?'auto-reply is off':S.opt.expired?'status expired':!(S.opt.everyone||(p&&S.groups.includes(p.group)))?'sender not selected':'';
  put(k+'Chat',why?'(no reply: '+why+')':'bot> '+S.tpl[S.status]);
});

days.forEach((d,i)=>{const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.value=d;c.checked=i<5;l.append(c,d);$('clDays').appendChild(l)});
function renderClasses(){$('classes').textContent='';S.classes.forEach((c,i)=>item('classes',c.days.join(' ')+'  '+c.from+'-'+c.to,()=>{S.classes.splice(i,1);autoKey='';save();renderClasses()}))}
$('clForm').onsubmit=e=>{e.preventDefault();const d=[...$('clDays').querySelectorAll(':checked')].map(c=>c.value),f=$('clFrom').value,t=$('clTo').value;if(!d.length||f>=t)return;S.classes.push({days:d,from:f,to:t});autoKey='';save();renderClasses()};

$('focusGo').onclick=()=>{if(S.stopped)return;setStatus('FOCUS');S.until=Date.now()+ +$('fMin').value*6e4;keep();location.hash='home'};

/* priority: sleep hours, school, weekly grid. Override and emergency stop win. */
automate=function(d){
  const hm=pad(d.getHours())+':'+pad(d.getMinutes()),day=days[(d.getDay()+6)%7],a=S.auto;
  const quiet=a.quiet&&(a.from<=a.to?hm>=a.from&&hm<a.to:hm>=a.from||hm<a.to);
  const school=S.classes.some(c=>c.days.includes(day)&&hm>=c.from&&hm<c.to);
  const v=a.week?S.week[day+d.getHours()]:0;
  const want=quiet?'SLEEPING':school?'SCHOOL':v===1?'AVAILABLE':v===2?'BUSY':'';
  const paused=S.stopped||S.opt.override;
  $('autoNote').textContent=paused?'automation paused':want?'active rule sets: '+want:'no rule active right now';
  if(!paused&&want!==autoKey&&!(S.until>Date.now())){
    const ended=autoKey&&!want;autoKey=want;
    if(want)setStatus(want);else if(ended&&S.opt.back)setStatus('AVAILABLE');
  }
};

let reminded='',prev=Date.now();
function second(){
  const now=Date.now(),d=new Date(),today=d.toDateString();
  if(S.sum.d!==today)S.sum={d:today,t:{}};
  S.sum.t[S.status]=(S.sum.t[S.status]||0)+Math.min(now-prev,5000)/1000;prev=now;
  if(S.until&&now>=S.until){S.until=0;if(S.opt.back)setStatus('AVAILABLE');else{S.opt.expired=true;keep()}notify('Status expired','You are '+S.status)}
  const left=Math.max(0,Math.ceil((S.until-now)/1000));
  $('expNote').textContent=S.opt.expired?'Expired. Auto-replies are paused.':left?S.status+' ends in '+pad(left/3600|0)+':'+pad(left/60%60|0)+':'+pad(left%60):'No expiry running.';
  const [h,m]=S.opt.bed.split(':').map(Number),r=(h*60+m+1410)%1440;
  if(S.opt.slOn&&!S.stopped&&d.getHours()*60+d.getMinutes()===r&&reminded!==today){reminded=today;notify('Sleep reminder','Bedtime at '+S.opt.bed);say('sleep reminder: bedtime at '+S.opt.bed)}
  if(page()==='assistant')$('sum').textContent=Object.entries(S.sum.t).map(([k,s])=>k.padEnd(10)+'#'.repeat(Math.ceil(s/1800)).slice(0,16).padEnd(17)+(s/3600|0)+'h '+pad(s/60%60|0)+'m').join('\n')+'\n\ntracked while this page is open';
  if(d.getSeconds()%15===0)save();
}
const baseRing=ring;
ring=function(a){if(S.stopped)return;baseRing(a);notify('Alarm '+a.t,a.n)};

function paintStop(){$('stopAll').textContent=S.stopped?'RESUME BOT':'EMERGENCY STOP';$('stopAll').setAttribute('aria-pressed',S.stopped)}
$('stopAll').onclick=()=>{S.stopped=!S.stopped;if(S.stopped){stop();snoozed=[]}autoKey='';keep();paintStop();say(S.stopped?'STOPPED: alarms, automation and replies are off':'resumed')};
S.steps=S.steps||{};
document.querySelectorAll('[data-step]').forEach(c=>{c.checked=!!S.steps[c.dataset.step];c.onchange=()=>{S.steps[c.dataset.step]=c.checked;save()}});
async function api(path,body,method){
  const o=S.opt,u=o.srv.replace(/\/$/,'');
  if(!u||!o.key)throw Error('Set the server URL and admin key in ./config first.');
  if(!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:|\/|$))/.test(u))throw Error('The server URL must start with https://');
  let r;try{r=await fetch(u+'/'+path,{method:method||'POST',headers:{'content-type':'application/json','x-admin-key':o.key},body:body&&JSON.stringify(body)})}
  catch(e){throw Error('Could not reach the server. This works only from your deployed copy.')}
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(typeof j.detail==='string'?j.detail:'Server error '+r.status);
  return j;
}
const outOf=e=>e.closest('section').querySelector('.out');
document.querySelectorAll('[data-api]').forEach(f=>f.onsubmit=async e=>{
  e.preventDefault();const body={};f.querySelectorAll('input').forEach(i=>body[i.id]=i.value);const out=outOf(f);
  try{const j=await api('config',body);f.reset();out.textContent='Saved. On the server: '+Object.keys(j.set).filter(k=>j.set[k]).join(', ')}
  catch(x){out.textContent=x.message}
});
document.querySelectorAll('[data-act]').forEach(b=>b.onclick=async()=>{
  const out=outOf(b),act=b.dataset.act;out.textContent='working...';
  try{
    if(act==='events'){const ch=b.closest('section').dataset.page,l=(await api('events',null,'GET')).events.filter(v=>v.channel===ch);
      out.textContent=l.length?l.map(v=>new Date(v.time*1000).toLocaleTimeString()+' '+v.sender+(v.replied?' replied':' no reply')).join('\n'):'No incoming messages yet.'}
    else out.textContent=(await api(act)).detail;
  }catch(x){out.textContent=x.message}
});
/* contribution graph: one column per week, Sunday on top */
const GH='.:+#@';
function drawGh(list){
  const pre=$('ghGraph');pre.textContent='';
  const lead=new Date(list[0].date+'T00:00:00Z').getUTCDay(),all=Array(lead).fill(null).concat(list),weeks=Math.ceil(all.length/7);
  for(let d=0;d<7;d++){
    for(let w=0;w<weeks;w++){
      const c=all[w*7+d];
      if(!c){pre.append('  ');continue}
      const e=document.createElement('b'),l=Math.max(0,Math.min(4,c.level|0));e.className='g'+l;e.textContent=GH[l];e.title=c.date+': '+c.count;pre.append(e,' ');
    }
    pre.append('\n');
  }
  $('ghScroll').scrollLeft=1e5;
}
function sample(){
  const now=Date.now();
  drawGh(Array.from({length:365},(_,i)=>{const l=[0,0,1,0,2,1,3,0,4,1,0][(i*7+(i>>3))%11];return{date:new Date(now-(364-i)*864e5).toISOString().slice(0,10),level:l,count:l*2}}));
}
async function loadGh(){
  const u=S.gh;
  if(!u){sample();$('ghNote').textContent='SAMPLE DATA. Enter your username to load yours.';return}
  $('ghNote').textContent='loading...';
  try{
    const r=await fetch('https://github-contributions-api.jogruber.de/v4/'+encodeURIComponent(u)+'?y=last');
    if(r.status===404)throw Error('No GitHub user named '+u+'.');
    if(!r.ok)throw Error('The contributions service returned '+r.status+'. Try again later.');
    const j=await r.json();if(!j.contributions?.length)throw Error('No contribution data returned.');
    drawGh(j.contributions);$('ghNote').textContent=j.contributions.reduce((n,c)=>n+c.count,0)+' contributions by '+u+' in the last year';
  }catch(x){sample();$('ghNote').textContent=(x instanceof TypeError?'Could not load here. Open your deployed copy.':x.message)+' Showing SAMPLE DATA.'}
}
S.gh=S.gh||'';$('ghUser').value=S.gh;
$('ghForm').onsubmit=e=>{e.preventDefault();const u=$('ghUser').value.trim();if(!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(u)){$('ghNote').textContent='That is not a valid GitHub username.';return}S.gh=u;save();loadGh()};
loadGh();addEventListener('hashchange',()=>{if(page()==='home')$('ghScroll').scrollLeft=1e5});
async function loadRules(){
  try{
    const l=(await api('api/rules',null,'GET')).rules;$('rules').textContent='';
    l.forEach(r=>item('rules',r.keyword+' -> '+r.reply+' ['+r.channel+']',async()=>{try{await api('api/rules/'+r.id,null,'DELETE');loadRules()}catch(x){$('rNote').textContent=x.message}}));
    $('rNote').textContent=l.length+' rule(s) on your server.';
  }catch(x){$('rNote').textContent=x.message}
}
$('rLoad').onclick=loadRules;
$('ruleForm').onsubmit=async e=>{e.preventDefault();try{await api('api/rules',{keyword:$('rKey').value,reply:$('rReply').value,channel:$('rCh').value});$('rKey').value=$('rReply').value='';loadRules()}catch(x){$('rNote').textContent=x.message}};
$('sendForm').onsubmit=async e=>{e.preventDefault();$('mNote').textContent='sending...';try{$('mNote').textContent=(await api('api/messages/'+$('mCh').value,{recipient:$('mTo').value.trim(),text:$('mText').value})).detail;$('mText').value=''}catch(x){$('mNote').textContent=x.message}};
renderPeople();renderClasses();paintStop();setInterval(second,1000);
applyCfg();route();
/* character art: paint a shape small, then redraw each pixel as a glyph */
const COLS=48,ROWS=40,mask=document.createElement('canvas');mask.width=COLS;mask.height=ROWS;
const mx=mask.getContext('2d',{willReadFrequently:true}),art=$('art'),ax=art.getContext('2d');
const SHAPES={
 AVAILABLE(c){c.beginPath();c.arc(24,5,3,0,7);c.fill();c.beginPath();c.moveTo(7,31);c.bezierCurveTo(13,26,10,7,24,7);c.bezierCurveTo(38,7,35,26,41,31);c.fill();c.fillRect(6,31,36,3);c.beginPath();c.arc(24,36,3.5,0,7);c.fill()},
 SLEEPING(c){c.beginPath();c.arc(22,21,17,0,7);c.fill();c.globalCompositeOperation='destination-out';c.beginPath();c.arc(31,15,14,0,7);c.fill();c.globalCompositeOperation='source-over';c.font='bold 11px monospace';c.fillText('Z',33,16);c.font='bold 8px monospace';c.fillText('z',40,8)},
 STUDYING(c){for(const s of[-1,1]){c.beginPath();c.moveTo(24,11);c.quadraticCurveTo(24+s*10,4,24+s*21,9);c.lineTo(24+s*21,32);c.quadraticCurveTo(24+s*10,27,24+s*1,34);c.lineTo(24+s,12);c.fill()}},
 SCHOOL(c){c.beginPath();c.moveTo(24,4);c.lineTo(45,18);c.lineTo(3,18);c.fill();c.fillRect(7,18,34,19);c.clearRect(20,27,8,10);for(const x of[11,32])c.clearRect(x,22,5,6);c.beginPath();c.arc(24,13,2.5,0,7);c.globalCompositeOperation='destination-out';c.fill();c.globalCompositeOperation='source-over'},
 BUSY(c){c.fillRect(10,3,28,4);c.fillRect(10,33,28,4);c.beginPath();c.moveTo(13,7);c.lineTo(35,7);c.lineTo(26,20);c.lineTo(35,33);c.lineTo(13,33);c.lineTo(22,20);c.fill()},
 FOCUS(c){c.lineWidth=4;c.strokeStyle='#000';for(const r of[17,10]){c.beginPath();c.arc(24,20,r,0,7);c.stroke()}c.beginPath();c.arc(24,20,4,0,7);c.fill()}
};
const RAMP="'.:;!tooSSXX%88##@",cells=Array.from({length:COLS*ROWS},()=>Math.random());
let data,shown='',since=0;
function drawArt(t){
  if(page()!=='home')return;
  if(shown!==S.status){shown=S.status;since=t;mx.clearRect(0,0,COLS,ROWS);mx.save();mx.translate(COLS*.07,ROWS*.07);mx.scale(.86,.86);SHAPES[shown](mx);mx.restore();data=mx.getImageData(0,0,COLS,ROWS).data}
  const w=art.clientWidth,hh=art.clientHeight,dpr=devicePixelRatio||1;if(!w)return;
  if(art.width!==Math.round(w*dpr)||art.height!==Math.round(hh*dpr)){art.width=Math.round(w*dpr);art.height=Math.round(hh*dpr)}
  ax.setTransform(dpr,0,0,dpr,0,0);ax.clearRect(0,0,w,hh);
  const cw=w/COLS,ch=hh/ROWS,css=getComputedStyle(document.documentElement),c1=css.getPropertyValue('--hot'),c2=css.getPropertyValue('--art2'),bg=css.getPropertyValue('--card');
  ax.font=`600 ${ch*1.15}px "IBM Plex Mono",monospace`;ax.textAlign='center';ax.textBaseline='middle';
  const T=still?0:t/1000,p=still?1:Math.min(1,(t-since)/900);
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
    const k=y*COLS+x,sx=Math.round(x+(still?0:Math.sin(T*1.6+y*.22)*1.1));
    const a=sx>=0&&sx<COLS?data[(y*COLS+sx)*4+3]/255:0;
    let ch_,alpha=1,solid=false;
    if(a>.15){
      const v=.5+.28*Math.sin(x*.35+y*.2-T*2)+.22*Math.sin(y*.5-x*.15+T*1.3);
      let i=Math.max(0,Math.min(RAMP.length-1,(v*a+(cells[k]-.5)*.35)*RAMP.length|0));
      if(cells[k]>p)i=Math.random()*RAMP.length|0;
      ch_=RAMP[i];solid=v>.62&&cells[k]>.6;alpha=.55+.45*a;
    }else if(cells[k]>.975){ch_="'.:"[k%3];alpha=.25+.2*Math.sin(T*2+k)}
    else continue;
    const px=x*cw+cw/2,py=y*ch+ch/2;
    ax.globalAlpha=Math.max(0,alpha);ax.fillStyle=cells[(k*7)%cells.length]>.96?c2:c1;
    if(solid){ax.fillRect(px-cw*.45,py-ch*.48,cw*.9,ch*.96);ax.fillStyle=bg}
    ax.fillText(ch_,px,py);
    if(!still&&Math.random()<.004)cells[k]=Math.random();
  }
  ax.globalAlpha=1;
}
let lastArt=0;
(function loop(t){if(t-lastArt>70){lastArt=t;drawArt(t)}requestAnimationFrame(loop)})(0);
/* background rain */
const bg=$('bg'),bx=bg.getContext('2d');let drops=[],bw=0,bh=0;
function sizeBg(){
  const d=Math.min(devicePixelRatio||1,2);bw=innerWidth;bh=innerHeight;bg.width=bw*d;bg.height=bh*d;bx.setTransform(d,0,0,d,0,0);
  drops=Array.from({length:Math.ceil(bw/22)},(_,i)=>({x:i*22+6,y:Math.random()*bh,v:12+Math.random()*30,n:4+Math.random()*9|0}));
}
if(!window.__alarmBound){window.__alarmBound=true;
addEventListener('resize',sizeBg);sizeBg();
let prevBg=0;
(function rain(t){
  requestAnimationFrame(rain);if(t-prevBg<80)return;const dt=Math.min(.2,(t-prevBg)/1000);prevBg=t;
  bx.clearRect(0,0,bw,bh);if(!S.cfg.bg)return;
  bx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--hot');bx.font='12px "IBM Plex Mono",monospace';
  for(const o of drops){
    if(!still){o.y+=o.v*dt;if(o.y-o.n*16>bh)o.y=0}
    for(let i=0;i<o.n;i++){bx.globalAlpha=.28*(1-i/o.n);bx.fillText(GL[(o.x+i*7+(still?0:t/300|0))%GL.length|0],o.x,o.y-i*16)}
  }
  bx.globalAlpha=1;
})(0);
setInterval(tick,1000);
setInterval(()=>$('spin').textContent=still?'online':'['+'|/-\\'[sp++%4]+'] online',150);
}
setStatus(S.status);renderAlarms();tick();say('ready. type help');


}
