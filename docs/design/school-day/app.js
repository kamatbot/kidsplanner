'use strict';
// Fictional fixture. No accounts, capability URLs, sync calls or outbound messages.
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const planner=$('#planner'),dialog=$('dialog'),feed=$('#feed'),draft=$('#draft');
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const b=(go,txt,cls='',label='')=>`<button data-go="${go}" class="${cls}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''}>${txt}</button>`;
const tool=(go,n,label,cls='')=>b(go,icon(n),'tool '+cls,label);
const row=(go,n,title,sub='')=>b(go,icon(n)+'<span>'+esc(title)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+icon('right',17),'row');
const caption=t=>'<p class="caption">'+t+'</p>';
const count=n=>'<span class="count">'+n+'</span>';
const stickers=['dancing-dino','clever-fox','joyful-panda','happy-capybara','pizza-slice','lucky-frog','space-rocket','reading-bear','soccer-ball'];
const sticker=(i,sz=106)=>`<img class="sticker" src="../../../ios/FamETC/Assets.xcassets/Corner-${stickers[i]}.imageset/sticker.png" alt="${stickers[i].replaceAll('-',' ')}" width="${sz}" height="${sz}">`;
const phone=matchMedia('(max-width: 900px)');
const day=['Today','Tomorrow','Friday'];
const courses=[
 {k:2,t:'Fractions worksheet',s:0,d:0,body:'Complete questions 1–8 on page 42. Show your working.',steps:['Read the example','Work through questions 1–8','Check each answer']},
 {k:3,t:'Reading journal',s:1,d:0,body:'Read for 20 minutes and write three sentences about the main character.',steps:['Choose a chapter','Read for 20 minutes','Write three sentences']},
 {k:3,t:'The solar system',s:2,d:1,body:'Draw and label the eight planets in order from the sun.',steps:['Sketch the planets','Add the labels','Check the order']},
 {k:2,t:'Poetry anthology',s:1,d:2,body:'Choose a poem and underline two examples of imagery.',steps:['Pick a poem','Underline two examples']},
 {k:2,t:'Science poster',s:2,d:0,done:true,body:'Create a poster about the water cycle.',steps:['Create the poster']}
].map((e,id)=>({...e,id,source:true,checks:e.done?[0]:[]}));
const schedule=[
 {k:2,t:'Art club',time:'3:00 pm',place:'Studio 2',source:true},
 {k:3,t:'Football practice',time:'3:30 pm',place:'Astro pitch',source:true},
 {k:3,t:'Football pickup',time:'4:30 pm',place:'North gate',source:true,pickup:true}
];
const feeds={2:{connected:true,time:'2:10 pm'},3:{connected:true,time:'2:10 pm'}};
let user=0,page='home',filter=-1,finished=false,driver=-1,room=0,offline=false;
let toastTimer,modalAction;
const kid=()=>user>1;
const people=()=>kid()?[user]:[2,3];
const visible=e=>!e.deleted&&(!e.k||people().includes(e.k))&&(!e.source||feeds[e.k].connected)&&(!e.custom||e.enabled);
const onToday=e=>visible(e)&&!e.lesson&&(e.d??0)===0;
const fromSchool=e=>e.custom?'Swim squad calendar':e.source?'St Andrews Bangkok':'Family';
let claim=null;
const pickupOn=()=>visible(schedule[2]);
function toast(t){
 $('#toast').textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',2500)
}
function modal(title,content){
 dialog.innerHTML=`<div class="dlgTop"><h2 id="dialogTitle">${esc(title)}</h2>${tool('close','close','Close')}</div><div class="inside">${content}</div>`;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
 dialog.querySelector('button')?.focus({preventScroll:true})
}
const dismiss=()=>dialog.close();
function header(){
 const items=[['home','Today'],['calendar','Calendar'],['homework','Homework'],['school',kid()?'My school':'School'],['chat','Chat']];
 $('nav').innerHTML=items.map(([n,t])=>`<button data-go="tab:${n}" ${page===n?'aria-current="page"':''}>${icon(n)}${t}</button>`).join('');
 $('#account').innerHTML=(page==='calendar'&&timetableOnly?'':b(page==='calendar'?'newEvent:'+selected:'add',icon('plus',19)+'<span>'+(page==='calendar'?'Add event':'Add')+'</span>','fill',page==='calendar'?'Add event':'Add'))+b('profile',face(user,38)+'<span>'+names[user]+'</span>'+icon('down',16),'profile','Change preview profile')
}
function assignment(e){
 const due=e.done?'Done':day[e.d];
 return b('task:'+e.id,subject(e.s)+`<span class="text"><strong>${esc(e.t)}</strong><small><span class="mobileName">${names[e.k]} · </span>${subjects[e.s]} · ${fromSchool(e)}</small></span>
 <span class="owner">${face(e.k,25)}${names[e.k]}</span><span class="due ${e.done?'ok':e.d===0?'now':''}">${due}</span>${icon('right',17)}`,'assignment')
}
function list(rows,empty){
 return rows.length?'<div class="list">'+rows.map(assignment).join('')+'</div>':'<div class="empty">'+icon('check')+empty+'</div>'
}
function eventRow(e){
 return b(e.pickup?'pickupInfo':'event:'+schedule.indexOf(e),`<span class="when">${e.time}</span><span class="text"><strong>${esc(e.t)}</strong><small>${esc(e.place)}${e.pickup&&driver>=0?' · '+names[driver]+' driving':''}</small></span>${(e.k?face(e.k,28):icon('home'))}${icon('right',16)}`,'eventRow')
}
function today(){
 const open=courses.filter(e=>visible(e)&&!e.done).sort((a,b)=>a.d-b.d);
 const disconnected=people().filter(i=>!feeds[i].connected);
 const feature=pickupOn()?`<div class="feature">
 ${sports}<div class="heroText">
 <div class="eyebrow"><i></i> Today <span>·</span> 4:30 pm</div>
 <h2>Football pickup</h2>
 <div class="person">${face(3,27)} Leo <span>·</span> North gate</div>
 <div class="heroActions">${claim?b('checkClaim',icon('clock',18)+(claim.status==='failed'?'Pickup not sent':claim.status==='queued'?'Pickup queued':'Sending…'),'dark'):driver>=0?b('pickupInfo',icon('check',18)+names[driver]+' is driving','dark'):kid()?b('askRide',icon('chat',18)+'Ask for a ride','dark'):b('pickup',icon('car',19)+'I’ll pick up','dark')}
 ${driver>=0||claim?'':b('pickupInfo','Details'+icon('right',16),'emphasis')}</div></div></div>`:
 `<div class="feature alt"><div class="heroText"><div class="eyebrow">Up next</div><h2>${open.length?'Study time':'All caught up'}</h2>${b('tab:homework','My homework'+icon('arrow',17),'dark')}</div>${sticker(7,145)}</div>`;
 
 return `<div class="greet"><h1>Good afternoon, ${names[user]}${sunny}</h1>
 ${b('agenda','Wednesday, 14 October'+icon('down',16),'date')}
 ${b('tab:school',icon(kid()?'school':disconnected.length?'link':'cloud',18)+(kid()?'My school':disconnected.length?'Check school':'School synced'),'sync'+(disconnected.length?' warn':''))}
 </div>
 ${disconnected.length?row('tab:school','school',kid()?'School disconnected':'Connect '+disconnected.map(k=>names[k]).join(' and '),kid()?'Ask a parent for help.':'Bring in homework and classes.'):''}
 ${feature}
 <div class="sect"><h2>Homework ${count(open.length)}</h2>${b('tab:homework','View all'+icon('arrow',17),'link')}</div>
 ${list(open.slice(0,3),'No open homework')}
 <div class="sect"><h2>Today’s plan</h2>${b('agenda','Full day'+icon('calendar',17),'link')}</div>
 <div class="list">${schedule.filter(onToday).sort(byTime).map(eventRow).join('')||caption('No events yet.')}</div>`
}
function byTime(a,b){return minutes(a.time)-minutes(b.time)}
function agenda(){jumpCal()}
function homework(){
 const tasks=courses.filter(e=>visible(e)&&(filter<0||filter===e.k)&&!!e.done===finished).sort((a,b)=>a.d-b.d);
 return `<div class="sect intro"><h1>Homework</h1>${b('addWork',icon('plus',18)+'Add work','soft')}</div>
 <div class="filters">${kid()?'':[-1,2,3].map(i=>b('filter:'+i,i<0?'Everyone':face(i,23)+names[i],filter===i?'selected':'')).join('')}
 ${b('doneFilter',icon(finished?'homework':'check',17)+(finished?'Show open':'Completed'),'doneFilter')}</div>
 ${tasks.length?day.map((d,i)=>{const group=tasks.filter(e=>e.d===i);return group.length?'<div class="sect"><h2>'+(finished?'Due ':'')+d+' '+count(group.length)+'</h2></div>'+list(group):''}).join(''):'<div class="blank">'+sticker(3,144)+'<h2>'+(finished?'Nothing completed yet':'You’re all caught up')+'</h2></div>'}`
}
function task(id){
 const e=courses[id];if(!e||!visible(e))return;
 modal(e.t,`<div class="detail">${subject(e.s)}<span>${names[e.k]} · ${subjects[e.s]}<small>${fromSchool(e)} · Due ${day[e.d].toLowerCase()}</small></span></div>
 <p>${esc(e.body)}</p>
 ${e.steps.map((t,i)=>b(kid()?'step:'+i:'noop',icon(e.checks.includes(i)?'check':'clock',19)+esc(t),'step '+(e.checks.includes(i)?'checked':'')+(kid()?'':' static'))).join('')}
 ${kid()?b('complete',e.done?'Reopen homework':'Mark as done'+icon('check'),'fill wide'):caption(e.done?names[e.k]+' marked this done.':names[e.k]+' can mark this done. You can help plan the work.')}
 ${b('discuss:'+id,icon('chat',18)+'Share in family chat','soft wide')+b('study:'+id,icon('calendar',18)+'Plan study time','outline wide')}`);
 all('.static').forEach(el=>el.disabled=true);modalAction=id
}
function school(){
 const cards=people().map(k=>{
   const f=feeds[k],ok=f.connected;
   return `<div class="connector">
    <div class="between"><div class="person">${face(k,40)}<strong>${names[k]}</strong></div>
    <span ${kid()?'hidden':''} class="sync ${ok?'':'warn'}">${icon(ok?'cloud':'link',17)}${ok?'Connected':'Not linked'}</span></div>
    ${ok?(kid()?'':caption('Last checked '+f.time+' · Every 8 hours'))+
    row('filterKid:'+k,'homework','Homework',courses.filter(e=>e.k===k&&e.source&&!e.done).length+' open')+
    row('classes:'+k,'calendar','Class timetable','Open this week’s lessons')+(kid()?'':'<div class="between">'+b('sync:'+k,icon('refresh',16)+'Sync now','link')+b('manage:'+k,'Manage','link')+'</div>'):
    kid()?caption('Ask a parent to reconnect your school.'):b('connect:'+k,icon('link')+'Connect school','fill wide')}
   </div>`
 }).join('');
 return `<div class="sect intro"><h1>${kid()?'My school':'School'}</h1>${kid()?'':b('connect:0',icon('link',18)+'Connect','soft')}</div>
 <div class="schoolBox">${icon('school',38)}<div><h2>St Andrews Bangkok</h2><small>Homework, timetable and after-school activities</small></div></div>
 ${cards}
 ${kid()?'':row('calendarSource','calendar','School calendars','Add a school or club iCal feed')}
 ${kid()?'':caption(icon('lock',15)+' Read-only access. Private links stay hidden.')}`
}
function calendarSource(){
 if(kid())return;
 modal('School calendars',caption('Subscribe to a school or club calendar. This adds events only. Private homework links stay separate.')+
 [2,3].map(k=>{
   const linked=schedule.find(e=>e.custom&&e.k===k&&e.enabled);
   return b('calendarLink:'+k,face(k,37)+'<span>'+names[k]+'<small>'+(linked?'Swim squad · Connected':'Add a calendar link')+'</small></span>'+icon('right',17),'row')
 }).join(''))
}
function calendarPreview(k){
 if(kid())return;
 const linked=schedule.find(e=>e.custom&&e.k===k&&e.enabled);
 modal('Swim squad · '+names[k],caption('Webcal / iCal · Sample feed')+
 '<div class="detail">'+icon('calendar')+'<span>Team briefing<small>Today · 5:30 pm · Aquatics centre</small></span></div>'+
 caption(linked?'Removing this subscription also removes its event.':'One event found. Add this calendar to '+names[k]+'’s schedule?')+
 b('toggleCalendar:'+k,linked?'Remove calendar':'Subscribe',linked?'danger wide':'fill wide'))
}
function connect(k){
 if(kid())return;
 if(!k){modal('Connect school',caption('Select a child to link or replace their school feeds.')+[2,3].map(n=>b('connect:'+n,face(n,34)+names[n]+icon('right',17),'row')).join(''));return}
 modal('Connect '+names[k],caption('St Andrews Bangkok · Private, read-only links for the same child.')+
 '<div class="exampleLinks"><strong>Homework link</strong><p>•••••••••••• · Sample</p><strong>Timetable link</strong><p>•••••••••••• · Sample</p></div>'+
 caption('Demo links only. No login or school data is needed.')+
 b('import:'+k,'Connect & sync','fill wide')+b('bad:'+k,'Preview mismatched links','link wide'))
}
function render(){
 header();
 document.body.classList.toggle('full',page==='chat');
 document.body.classList.toggle('isCalendar',page==='calendar');
 document.body.classList.toggle('smallChat',phone.matches&&page!=='chat');
 if(page!=='chat')planner.innerHTML=({home:today,homework,school,calendar:familyCalendar})[page]();
 if(page==='calendar')positionWeek();
}
function navigate(p){
 dismiss();if(p==='chat'&&page!=='chat')priorTab=page;
 page=p;render();planner.scrollTop=0;
 if(page==='calendar'&&location.protocol!=='file:')history.replaceState(null,'','#calendar');
 else if(location.hash==='#calendar'&&location.protocol!=='file:')history.replaceState(null,'',location.pathname+location.search);
 if(p==='chat')showRoom();else {roomHeader();closeTray();compose();if(!phone.matches&&page!=='calendar')bottom()}
}
function pickupInfo(){
 modal('Football pickup',caption('Leo · 4:30 pm · North gate')+
 '<p>Football practice starts at 3:30 pm on the astro pitch. Meet Leo at the north gate after practice.</p>'+
 (driver>=0?caption(names[driver]+' is picking Leo up.'):'')+
 (kid()?b('askRide','Ask in chat','fill wide'):claim?b('checkClaim','View pending pickup','fill wide'):driver>=0&&driver!==user?b('close','Got it','fill wide'):b(driver===user?'release':'pickup',driver===user?'Release pickup':'I’ll pick up','fill wide')))
}
function form(type,text='',child=null){
 if(type!=='work'){eventForm({d:page==='calendar'?selected:0,text,who:child??-1});return}
 const kids=people();
 modal('Add homework',`<form id="planForm"><label>Title<input name="title" required maxlength="90" value="${esc(text.slice(0,90))}" placeholder="Assignment"></label>
 <label>For<select name="who">${kids.map(k=>'<option value="'+k+'" '+(k===child?'selected':'')+'>'+names[k]+'</option>').join('')}</select></label>
 ${'<label>Subject<select name="sub">'+subjects.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label><label>Due<select name="day">'+day.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'}
 <button class="fill wide">Save</button></form>`);
 $('#planForm').onsubmit=e=>{
   e.preventDefault();const f=new FormData(e.target),title=f.get('title').trim(),k=Number(f.get('who'));
   if(!title){const field=e.target.querySelector('input');field.value='';field.reportValidity();return}
    courses.push({k,id:courses.length,t:title,d:Number(f.get('day')),s:Number(f.get('sub')),body:'Added by '+names[user]+'.',steps:[],checks:[]});
    filter=-1;finished=false;navigate('homework')
    toast('Homework added')
 }
}

// Acknowledgements are simulated separately from local insertion. No network or persistence.
const family=[
 {id:1,by:1,t:'I can get Mia after art club today 🎨',time:'2:02 pm',rx:{'❤️':[0]}},
 {id:2,by:0,t:'Perfect, thanks!',time:'2:03 pm'},
 {id:3,by:2,t:'My science poster is done!!',time:'2:12 pm',st:0},
 {id:4,by:3,t:'Can someone pick me up after football? ⚽',time:'2:19 pm',ride:true}
];
const threads=[family,[{id:5,by:1,t:'Saturday at 10? I’ll pack snacks for the drive.',time:'1:03 pm'}]];
const titles=['Family chat','Weekend trip'];
const drafts=new Map(),quotes=new Map();
let next=6;
const thread=()=>threads[room],key=()=>user+'-'+room;
const getMsg=id=>thread().find(m=>m.id===id);
const now=()=>new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).toLowerCase();
const label=m=>m.t|| (m.photo?'Photo':m.task!==undefined?'Homework':'Sticker');
const emojis=['❤️','😂','😮','🎉','🔥','👍','🥳','👏','🥹','🙌','⚽','💜'];
function roomHeader(){
 $('#roomHead').innerHTML=b('rooms',`<span class="stack">${[1,2,3].map(i=>face(i,33)).join('')}</span>${titles[room]}${icon('down',16)}`,'roomPicker')+tool('full',page==='chat'?'shrink':'expand',page==='chat'?'Back to planner':'Expand chat')+tool('chatMenu','more','Chat options');
 draft.placeholder=offline?'Offline · queue a message…':room?'Message trip…':'Message family…';
}
function receipt(m){
 return m.status==='failed'?b('retry:'+m.id,'Not sent · Retry','retry'):m.status==='queued'?'Queued':m.status==='sending'?'Sending…':icon('seen',16)
}
function bubble(m){
 const me=m.by===user,e=courses[m.task];
 const card=e&&!visible(e)?b('restricted',icon('lock')+'Private assignment','shared'):e?b('task:'+e.id,icon('homework',20)+`<span>${esc(e.t)}<small>${names[e.k]} · ${e.done?'Done':'Due '+day[e.d].toLowerCase()}</small></span>`,'shared'):'';
 const reactions=Object.entries(m.rx||{}).filter(([,ids])=>ids.length);
 const info=(me?'You':names[m.by])+' · '+m.time;
 return `<article class="msg ${me?'mine':''}" data-mid="${m.id}">
 ${me?'':face(m.by,32)}
 <div class="content">
 <div class="meta">${me?'':'<strong>'+names[m.by]+'</strong>'}${m.time}</div>
 ${m.t||m.photo||m.quote?b('message:'+m.id,(m.quote?'<span class="quoted">'+esc(m.quote)+'</span>':'')+(m.photo?'<img class="photo" src="'+m.photo+'" alt="Family photo">':'')+esc(m.t||''),'bubble',info+' · '+label(m)):''}
 ${card}
 ${m.st!==undefined?b('message:'+m.id,sticker(m.st,106),'stickerBtn','Sticker from '+names[m.by]):''}
 ${reactions.length?'<div class="rx">'+reactions.map(([emoji,ids])=>b('react:'+m.id+':'+emojis.indexOf(emoji),emoji+(ids.length>1?' '+ids.length:''),ids.includes(user)?'on':'')).join('')+'</div>':''}
 ${me?'<div class="delivery">'+receipt(m)+'</div>':''}
 </div>
 <div class="hoverTools">${tool('message:'+m.id,'more','Message actions')+tool('reply:'+m.id,'reply','Reply')}</div></article>`
}
function bottom(){
 feed.scrollTop=feed.scrollHeight;$('#new').hidden=true
}
function receive(t,ride){
 const m={id:next++,by:3,time:now(),t,ride};family.push(m);
 if(room!==0)return;
 const pinned=feed.scrollHeight-feed.scrollTop-feed.clientHeight<54;
 feed.insertAdjacentHTML('beforeend',bubble(m));feed.lastElementChild.classList.add('arrive');
 suggestions();compose();
 if(pinned)bottom();else $('#new').hidden=false
}
feed.addEventListener('scroll',()=>{if(feed.scrollHeight-feed.scrollTop-feed.clientHeight<30)$('#new').hidden=true});
function renderMessages(){
 feed.innerHTML='<div class="dayLine">Today</div>'+thread().map(bubble).join('');
 bottom()
}
function updateMessage(m){
 const old=feed.querySelector('[data-mid="'+m.id+'"]');
 if(!old)return;
 const pinned=feed.scrollHeight-feed.clientHeight-feed.scrollTop<35;
 old.outerHTML=bubble(m);if(pinned)bottom()
}
function suggestions(){
 const can=!claim&&room===0&&!kid()&&driver===-1&&pickupOn()&&thread().at(-1).ride;
 $('#suggest').innerHTML=offline?b('online',icon('wifi',16)+'Offline demo · Reconnect','reconnect'):
 can?b('pickup',icon('car',17)+'I’ll pick up')+b('quick:0','What time?')+b('quick:1','👍','one'):'';
}
function showRoom(){
 roomHeader();closeTray();draft.value=drafts.get(key())||'';suggestions();compose();renderMessages()
}
function compose(){
 const reply=getMsg(quotes.get(key()));
 $('#replying').hidden=!reply;
 $('#replying').innerHTML=reply?'<span>Replying to '+names[reply.by]+'<small>'+esc(label(reply).slice(0,50))+'</small></span>'+tool('cancelReply','close','Cancel reply'):'';
 draft.style.height='auto';draft.style.height=Math.min(120,draft.scrollHeight)+'px';
 $('#send').innerHTML=draft.value.trim()?icon('send',24):'<span aria-hidden="true">❤️</span>';
 $('#send').classList.toggle('heart',!draft.value.trim());
 $('#send').setAttribute('aria-label',draft.value.trim()?'Send message':'Send a heart');
 $('#suggest').hidden=!!draft.value||!!reply||!$('#tray').hidden;
}
function transmit(m,target){
 const attempt=m.attempt=(m.attempt||0)+1;
 m.status=offline?'queued':'sending';
 const settle=()=>{
    if(target!==room)return;
    const node=feed.querySelector('[data-mid="'+m.id+'"] .delivery');
    if(node)node.innerHTML=receipt(m)
 };
 settle();
 if(offline)return;
 setTimeout(()=>{
   if(m.attempt!==attempt)return;
   m.status=offline?'queued':m.fail?'failed':'sent';m.fail=false;settle();
   if(m===claim){
     if(m.status==='sent'){driver=m.nextDriver;claim=null}
     render();suggestions();compose();
     if(m.status==='sent'&&driver>=0&&page==='home'&&$('.heroActions .dark'))burst($('.heroActions .dark'))
   }
 },410)
}
let failNext=false;
function send(t,extra={},consume=false){
 if(!t&&!Object.keys(extra).length)return;
 const target=room,quoted=getMsg(quotes.get(key()));
 const m={by:user,id:next++,time:now(),t,...extra,status:offline?'queued':'sending',fail:failNext};
 failNext=false;
 if(consume){
   if(quoted)m.quote=names[quoted.by]+' · '+label(quoted).slice(0,85);
   quotes.delete(key());draft.value='';drafts.delete(key())
 }
 thread().push(m);
 feed.insertAdjacentHTML('beforeend',bubble(m));const last=feed.lastElementChild;
 last.classList.add('arrive');
 closeTray();suggestions();compose();bottom();transmit(m,target);
 if(m.st!==undefined||['❤️','🎉'].includes(t))burst(last);
 if(consume)draft.focus({preventScroll:true});
 return m
}
function burst(el){
 const r=el.getBoundingClientRect();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!r.width)return;
 for(let i=0;i<14;i++){
   const p=document.createElement('i'),a=i*Math.PI/7;
   p.className='confetti';p.style.background=['#8155ff','#ffa61b','#ff647a','#21c2a3'][i%4];
   p.style.left=Math.min(innerWidth-45,r.left+r.width*.7)+'px';p.style.top=r.top+r.height/2+'px';
   document.body.append(p);
   p.animate([{transform:'scale(.4)'},{transform:'translate('+Math.cos(a)*72+'px,'+(Math.sin(a)*70-35)+'px) rotate(200deg)',opacity:0}],{duration:510+i*14,easing:'ease-out'}).onfinish=()=>p.remove()
 }
}
function toFamily(){
 if(room!==0){room=0;showRoom()}
 if((phone.matches||page==='calendar')&&page!=='chat')navigate('chat')
}
function pickup(release=false){
 if(kid()||!pickupOn()||claim||(driver>=0&&driver!==user))return;
 dismiss();toFamily();
 claim=send(release?'I can’t do pickup anymore. Can someone cover?':'I’ll pick Leo up at 4:30 at the north gate! 🚙',{ride:release,nextDriver:release?-1:user});
 render();suggestions();compose()
}
function messageMenu(id){
 const m=getMsg(id);
 modal(names[m.by]+' · '+m.time,'<div class="emotions">'+emojis.slice(0,6).map((e,i)=>b('react:'+id+':'+i,e)).join('')+'</div>'+
 row('reply:'+id,'reply','Reply')+(m.ride&&!claim&&!kid()&&driver<0&&pickupOn()?row('pickup','car','I’ll pick up','4:30 pm · North gate'):'')+
 (m.t?row('fromMsg:'+id,'calendar','Add to calendar','Choose a date, time and person'):'')+
 (m.photo?row('seePhoto:'+id,'camera','View photo'):'')+
 (m.by!==user?row('report:'+id,'flag','Flag for a parent'):''))
}
function closeTray(){$('#tray').hidden=true;$('#tray').innerHTML='';$('#tray').dataset.kind=''}
function tray(kind){
 const el=$('#tray');
 if(el.dataset.kind===kind){closeTray();compose();return}
 el.dataset.kind=kind;el.hidden=false;
 el.innerHTML=kind==='attach'?row('photo','camera','Photo','Preview locally')+row('shareWork','homework','Share homework')+row('sharePlan','calendar','Share a plan'):
 '<div class="emotions">'+emojis.map((e,i)=>b('emoji:'+i,e)).join('')+'</div><h3>Family stickers</h3><div class="stickerGrid">'+stickers.map((s,i)=>b('st:'+i,sticker(i,72))).join('')+'</div>';
 compose();bottom()
}
function react(id,idx){
 const m=getMsg(id),em=emojis[idx];
 m.rx??={};const ids=m.rx[em]??=[];
 if(ids.includes(user))ids.splice(ids.indexOf(user),1);else ids.push(user);
 dismiss();updateMessage(m);
 if(ids.includes(user)){const node=feed.querySelector('[data-mid="'+id+'"] .rx');if(node)burst(node)}
}
function chatMenu(){
 modal('Chat options',caption('Prototype only. Messages and photos stay in memory in this tab.')+
 row('rooms','chat','Switch conversation',titles[room])+
 row('attach','camera','Share a photo or plan')+
 row(offline?'online':'offline','wifi',offline?'Reconnect':'Try offline mode','Test the local queue')+
 (room?'':row('receive','smile','Receive a sample message'))+row('fail','refresh','Fail the next message','Preview an inline retry')+
 row('profile','smile','Switch preview profile',names[user]))
}
function routes(act,i,j){
 switch(act){
 case 'rooms':modal('Conversations',titles.map((t,n)=>row('room:'+n,n?'car':'chat',t,n===room?'Current conversation':'Family members')).join(''));break;
 case 'room':room=i;dismiss();showRoom();break;
 case 'chatMenu':chatMenu();break;
 case 'full':navigate(page==='chat'?priorTab:'chat');break;
 case 'message':messageMenu(i);break;
 case 'quick':{
   const canAnswer=!offline&&!failNext;send(i?'👍':'What time?');
   if(!i&&canAnswer)setTimeout(()=>receive('4:30 at the north gate, please!',true),900);break
 }
 case 'reply':quotes.set(key(),i);dismiss();closeTray();compose();draft.focus();break;
 case 'cancelReply':quotes.delete(key());compose();break;
 case 'send':send(draft.value.trim()||'❤️',{},true);break;
 case 'emoji':draft.value+=emojis[i];drafts.set(key(),draft.value);compose();draft.focus();break;
 case 'react':react(i,j);break;
 case 'stickers':case 'attach':dismiss();tray(act);break;
 case 'st':send(draft.value.trim(),{st:i},true);break;
 case 'shareWork':modal('Share homework',courses.filter(visible).map(e=>row('discuss:'+e.id,'homework',e.t,names[e.k])).join('')||caption('No assignments yet.'));break;
 case 'sharePlan':modal('Share a plan',schedule.filter(onToday).map(e=>row('postEvent:'+schedule.indexOf(e),'calendar',e.t,e.time)).join('')||caption('No plans yet.'));break;
 case 'postEvent':{const e=schedule[i];dismiss();send(e.t+' · '+shortDay(e.d??0)+' · '+e.time+' · '+e.place);break}
 case 'photo':$('#picture').click();break;
 case 'seePhoto':modal('Photo','<img class="preview" src="'+getMsg(i).photo+'" alt="Family photo">');break;
 case 'retry':transmit(getMsg(i),room);if(claim?.id===i)render();break;
 case 'offline':case 'online':
   offline=act==='offline';dismiss();
   if(!offline)threads.forEach((t,idx)=>t.filter(m=>m.status==='queued').forEach(m=>transmit(m,idx)));
   roomHeader();suggestions();compose();bottom();break;
 case 'fail':failNext=true;dismiss();toast('The next send will show Retry.');break;
 case 'report':modal('Flag this message?',caption('A parent would be able to review this message.')+b('confirmFlag','Flag message','fill wide'));break;
 case 'confirmFlag':dismiss();toast('Flagged in this preview');break;
 case 'bottom':bottom();break;
 case 'receive':dismiss();receive('Is everyone up for pizza tonight? 🍕',false);break;
 case 'fromMsg':eventForm({d:0,text:getMsg(i).t,who:getMsg(i).by});break
 }
}
draft.addEventListener('input',()=>{drafts.set(key(),draft.value);compose()});
draft.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!phone.matches){e.preventDefault();if(draft.value.trim())send(draft.value.trim(),{},true)}
});
$('#picture').onchange=e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12000000){toast('Choose a JPG, PNG or WebP under 12 MB.');return}
 send(draft.value.trim(),{photo:URL.createObjectURL(file)},true)
};
feed.addEventListener('load',e=>{if(e.target.classList.contains('photo'))bottom()},true);

function action(value,el){
 const [act,arg,sub]=value.split(':'),i=Number(arg),j=Number(sub);
 if(calendarAction(act,arg,j))return;
 switch(act){
 case 'tab':filter=-1;finished=false;navigate(arg);break;
 case 'close':dismiss();break;
 case 'profile':modal('Preview as',caption('Try the same day as a parent or a child. This switch is only for the design preview.')+
 names.map((n,k)=>b('as:'+k,face(k,38)+'<span>'+n+'<small>'+(k<2?'Parent':'Child')+'</small></span>'+(k===user?icon('check'):''),'row')).join(''));break;
 case 'as':
   user=i;selected=0;audienceId=-1;calMode='month';timetableOnly=false;showDue=true;filter=-1;finished=false;failNext=false;room=0;
   navigate('home');showRoom();toast('Viewing as '+names[user]);break;
 case 'agenda':agenda();break;
 case 'pickupInfo':pickupInfo();break;
 case 'checkClaim':toFamily();dismiss();navigate('chat');if(claim)feed.querySelector('[data-mid="'+claim.id+'"]')?.scrollIntoView({block:'center'});break;
 case 'pickup':pickup();break;
 case 'release':pickup(true);break;
 case 'askRide':dismiss();toFamily();send('Can someone pick me up after football?',{ride:true});break;
 case 'event':eventInfo(i);break;
 case 'chatEvent':dismiss();toFamily();routes('postEvent',i);break;
 case 'task':task(i);break;
 case 'step':{
   const e=courses[modalAction];if(user!==e.k)return;
   e.checks=e.checks.includes(i)?e.checks.filter(x=>x!==i):[...e.checks,i];task(e.id);break
 }
 case 'complete':{
   const e=courses[modalAction];if(user!==e.k)return;
   e.done=!e.done;dismiss();render();renderMessages();
   if(e.done){
     modal('Nice work, '+names[user]+'!','<div class="blank">'+sticker(0,128)+caption(esc(e.t)+' is done.')+'</div>'+b('discuss:'+e.id,icon('chat')+'Tell the family','fill wide')+b('close','Done','plain wide'))
   }else toast('Homework reopened');
   break
 }
 case 'restricted':toast('Only the assigned child and parents can open this.');break;
 case 'discuss':{
   const e=courses[i];dismiss();toFamily();
   send(e.done?(kid()?'I finished this! 🎉':'Nice work, '+names[e.k]+'!'):(kid()?'Can someone help me with this?':names[e.k]+', want to work on this together?'),{task:i});break
 }
 case 'study':eventForm({d:courses[i].d,text:'Study · '+courses[i].t,who:courses[i].k});break;
 case 'filter':filter=i;render();break;
 case 'filterKid':filter=i;finished=false;navigate('homework');break;
 case 'doneFilter':finished=!finished;render();break;
 case 'add':modal('Add to the family plan',row('addWork','homework','Homework','Add an assignment by hand')+row('addEvent','calendar','Calendar event','Practice, pickup or study time')+(kid()?'':row('connect:0','school','School connection','Import homework and timetable')));break;
 case 'addWork':form('work');break;
 case 'addEvent':form('event');break;
 case 'classes':if(people().includes(i))jumpCal(0,'week',i,true);break;
 case 'calendarSource':calendarSource();break;
 case 'calendarLink':calendarPreview(i);break;
 case 'toggleCalendar':{
   if(kid())return;
   let item=schedule.find(e=>e.custom&&e.k===i);
   if(!item){item={k:i,custom:true,time:'5:30 pm',t:'Team briefing',place:'Aquatics centre'};schedule.push(item)}
   item.enabled=!item.enabled;render();if(item.enabled)agenda();else calendarSource();break
 }
 case 'manage':if(!kid())modal(names[i]+'’s school',caption('St Andrews Bangkok · Read-only. Saved links are never shown again.')+row('connect:'+i,'link','Replace links')+row('disconnect:'+i,'close','Disconnect school'));break;
 case 'disconnect':if(!kid())modal('Disconnect '+names[i]+'?',caption('This removes their synced homework and timetable from the preview. Manually added plans stay.')+b('unlink:'+i,'Disconnect','danger wide')+b('close','Cancel','plain wide'));break;
 case 'unlink':
   if(kid())return;feeds[i].connected=false;if(i===3){driver=-1;claim=null}
   dismiss();render();suggestions();renderMessages();toast('Disconnected · Reconnect with sample links');break;
 case 'connect':connect(i);break;
 case 'bad':modal('These links don’t match',caption('Both links must belong to '+names[i]+'. Copy the homework and timetable links from the same school profile. No changes made.')+b('connect:'+i,'Try again','fill wide'));break;
 case 'sync':case 'import':{
   if(kid()||el.disabled)return;
   const who=user;el.disabled=true;el.textContent='Checking school…';
   setTimeout(()=>{
     if(user!==who||!el.isConnected)return;
     feeds[i]={connected:true,time:now()};
     if(act==='import'){navigate('school');modal('School connected',caption(names[i]+'’s assignments, classes and activities are ready. Only school updates will be imported on the next check.')+b('filterKid:'+i,'View homework','fill wide'))}
     else{render();toast(names[i]+'’s school is up to date')}
     suggestions();renderMessages()
   },600);break
 }
 default:routes(act,i,j)
 }
}
document.addEventListener('click',e=>{
 const c=e.target.closest('button[data-go]');
 if(c){action(c.dataset.go,c);return}
 if(e.target===dialog){
   const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()
 }
});
document.addEventListener('keydown',e=>{
 if(dialog.open)return;
 if(e.key==='Escape'){
   if(!$('#tray').hidden){closeTray();compose()}
   else if(quotes.has(key()))routes('cancelReply');
   else if(page==='chat')navigate(priorTab)
 }
 if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!['TEXTAREA','INPUT'].includes(e.target.tagName)){
   e.preventDefault();if((phone.matches||page==='calendar')&&page!=='chat')navigate('chat');draft.focus()
 }
});
let gesture;
feed.addEventListener('touchstart',e=>{
 const item=e.target.closest('.msg');gesture=item?{x:e.touches[0].clientX,y:e.touches[0].clientY,id:Number(item.dataset.mid)}:null
},{passive:true});
feed.addEventListener('touchend',e=>{
 if(!gesture)return;
 const dx=e.changedTouches[0].clientX-gesture.x,dy=e.changedTouches[0].clientY-gesture.y;
 if(dx>55&&Math.abs(dy)<32){if(e.cancelable)e.preventDefault();routes('reply',gesture.id)}
 gesture=null
},{passive:false});
phone.addEventListener('change',()=>{render();bottom()});
$('#logo').innerHTML=mark+'<span>Fam<span>ETC</span></span>';
$('[data-go=attach]').innerHTML=icon('plus',23);
$('[data-go=stickers]').innerHTML=icon('smile',23);
seedCalendar();
if(location.hash==='#calendar')page='calendar';
compactCal.addEventListener('change',()=>{if(page==='calendar')render()});
render();showRoom();
