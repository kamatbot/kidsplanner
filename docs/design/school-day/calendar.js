'use strict';
// Fixture dates are integer civil days relative to Wednesday 14 October.
// No local time zone or daylight-saving offset should change the selected date.
const base=Date.UTC(2026,9,14),dateOf=d=>new Date(base+d*86400000);
const dayKey=d=>dateOf(d).toISOString().slice(0,10);
const asOffset=key=>(Date.parse(key+'T00:00:00Z')-base)/86400000;
const fmt=(d,opts)=>dateOf(d).toLocaleDateString('en-US',{...opts,timeZone:'UTC'});
const shortDay=d=>fmt(d,{month:'short',day:'numeric'});
const longDay=d=>fmt(d,{weekday:'long',month:'long',day:'numeric'});
const numDay=d=>dateOf(d).getUTCDate();
const monday=d=>d-(dateOf(d).getUTCDay()+6)%7;
const days=(first,n)=>Array.from({length:n},(_,i)=>first+i);
const monthStart=d=>d-numDay(d)+1;
function shiftMonth(d,n){
 const start=dateOf(monthStart(d));
 start.setUTCMonth(start.getUTCMonth()+n);
 const first=(start.getTime()-base)/86400000;
 start.setUTCMonth(start.getUTCMonth()+1);
 return Math.min(first+numDay(d)-1,(start.getTime()-base)/86400000-1)
}
function minutes(s){
 if(!s||s==='All day')return -1;
 const [h,m,p]=s.split(/[: ]/);return ((Number(h)%12)+(p==='pm'?12:0))*60+Number(m)
}
const two=n=>String(n).padStart(2,'0');
const timeStr=n=>n<0?'All day':(Math.floor(n/60)%12||12)+':'+two(n%60)+(n<720?' am':' pm');
const fieldTime=n=>two(Math.floor(n/60))+':'+two(n%60);
const fromTime=s=>Number(s.slice(0,2))*60+Number(s.slice(3));
const when=e=>e.time+(e.end?' – '+e.end:'');
const audience=e=>e.k?names[e.k]:'Family';
let selected=0,calMode='month',audienceId=-1,showDue=true,timetableOnly=false,priorTab='home';
const compactCal=matchMedia('(max-width: 760px)');
function seedCalendar(){
 schedule[0].end='4:00 pm';schedule[1].end='4:30 pm';schedule[2].end='5:00 pm';
 const seed=[
 [-12,3,'Swim meet',540,'Main pool'],[-11,0,'Brunch',630,'Riverside'],[-9,2,'Drama rehearsal',940,'Theatre'],
 [-8,3,'Football',930,'Astro pitch'],[-7,2,'Art club',900,'Studio 2'],[-6,0,'Dentist',1000,'Sukhumvit'],
 [-5,2,'Library visit',600,'School library'],[-4,0,'Family hike',480,'Green trail'],
 [-2,2,'Piano lesson',960,'Music room'],[-2,3,'Swim training',960,'Pool'],
 [-1,0,'School holiday',-1,'No classes'],[1,2,'Choir',900,'Music room'],[1,3,'Robotics',960,'Lab 1'],
 [2,3,'Show & tell',540,'Room 7'],[2,0,'Movie night',1110,'Home'],[3,0,'Weekend trip',-1,'Khao Yai'],
 [4,0,'Drive home',840,'Khao Yai'],[5,3,'Swimming',930,'Pool'],[6,2,'Piano lesson',960,'Music room'],
 [7,2,'Art club',900,'Studio 2'],[7,3,'Football',930,'Astro pitch'],[8,0,'Parent evening',1020,'Auditorium'],
 [9,0,'No school',-1,'Public holiday'],[10,0,'Grandma’s birthday',-1,'Family'],[11,0,'Lunch together',720,'Ari'],
 [12,2,'School photos',510,'Main hall'],[13,3,'Robotics',960,'Lab 1'],[15,2,'Drama rehearsal',940,'Theatre'],
 [16,3,'Sports day',-1,'Playing fields'],[17,0,'Halloween',1040,'Neighbourhood'],[19,2,'Piano lesson',960,'Music room'],
 [21,3,'Football',930,'Astro pitch'],[23,0,'Dinner out',1080,'Old town']
 ];
 for(const [d,k,t,n,place] of seed)schedule.push({d,k,t,time:timeStr(n),end:n>=0?timeStr(n+60):'',place,source:k!==0});
 for(const d of [-2,0,1,2,5,6,7,8]){
   for(const k of [2,3]){
    const lesson=(d+k+8)%4;
    const n=k===2?510:570;
    schedule.push({k,d,t:subjects[lesson],time:timeStr(n),end:timeStr(n+50),place:k===2?'Room 4':'Room 7',source:true,lesson:true});
   }
 }
}
function dayItems(d){
 const items=[];
 schedule.forEach((e,id)=>{
   if(!visible(e)||(e.d??0)!==d||timetableOnly!==!!e.lesson)return;
   if(audienceId>=0&&e.k&&e.k!==audienceId)return;
   items.push({...e,id,go:e.pickup?'pickupInfo':'event:'+id,start:minutes(e.time)})
 });
 if(showDue&&!timetableOnly)courses.forEach(e=>{
   if(e.d!==d||e.done||!visible(e)||(audienceId>=0&&e.k!==audienceId))return;
   items.push({...e,go:'task:'+e.id,hw:true,start:-2,time:'Due'})
 });
 return items.sort((a,b)=>a.start-b.start)
}
function jumpCal(d=0,mode='day',person=-1,lessons=false){
 selected=d;calMode=mode;audienceId=person;timetableOnly=lessons;showDue=true;navigate('calendar')
}
function periodTitle(){
 if(calMode!=='week')return fmt(selected,{month:'long',year:'numeric'});
 const f=monday(selected),l=f+6;
 if(compactCal.matches)return shortDay(f)+' – '+shortDay(l);
 return shortDay(f)+' – '+(dateOf(f).getUTCMonth()===dateOf(l).getUTCMonth()?numDay(l):shortDay(l))+', '+dateOf(l).getUTCFullYear()
}
function dateButton(d){
 return `<button data-go="calDay:${d}" aria-pressed="${selected===d}" class="ribbonDate ${d===0?'todayDate':''}" aria-label="${longDay(d)}">
 <small>${fmt(d,{weekday:'short'})}</small><strong>${numDay(d)}</strong>${dots(dayItems(d))}</button>`
}
function ribbon(){return '<div class="ribbon">'+days(monday(selected),7).map(dateButton).join('')+'</div>'}
function tone(e){return e.hw?'dueTask':'p'+e.k}
function dots(items){return '<span class="marks">'+items.slice(0,4).map(e=>'<i class="'+tone(e)+'"></i>').join('')+'</span>'}
function monthGrid(){
 const start=monthStart(selected),first=monday(start),nextMonth=shiftMonth(start,1);
 const n=Math.ceil((nextMonth-first)/7)*7;
 return `<div class="monthGrid panel" style="--weeks:${n/7}">
 ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(t=>'<div class="weekday">'+t+'</div>').join('')}
 ${days(first,n).map(d=>{
   const items=dayItems(d),more=items.length-2;
   const sorted=[...items.filter(e=>!e.hw),...items.filter(e=>e.hw)];
   const labels=sorted.slice(0,2).map(e=>'<span class="mini '+tone(e)+'">'+(e.hw?'Due · ':'')+esc(e.t)+'</span>').join('');
   return `<button class="monthCell ${d<start||d>=nextMonth?'outside':''} ${d===0?'todayDate':''}" aria-pressed="${d===selected}" aria-label="${longDay(d)}, ${items.length} items. ${esc(items.map(e=>audience(e)+' '+e.t).join(', '))}" data-go="calDay:${d}">
    <strong>${numDay(d)}</strong>${labels}${dots(items)}
    ${more>0?'<span class="moreEvents">+'+more+' more</span>':''}</button>`
 }).join('')}</div>`
}
function calLine(e){
 const title=e.pickup&&driver>=0?e.t+' · '+names[driver]:e.t;
 const sub=e.hw?subjects[e.s]+' · '+names[e.k]:[audience(e),e.place].filter(Boolean).join(' · ');
 return b(e.go,`<span class="calTime">${e.time}${e.end?'<small>'+e.end+'</small>':''}</span>
 <span class="lineText ${tone(e)}"><strong>${esc(title)}</strong><small>${esc(sub)}</small></span>
 ${e.hw?subject(e.s):e.k?face(e.k,28):icon('home',20)}`,'calLine')
}
function details(d,small=false){
 const items=dayItems(d),due=items.filter(e=>e.hw),events=items.filter(e=>!e.hw);
 return `<section class="dateDetails panel ${small?'short':''}">
 <div class="between"><h2>${longDay(d)}</h2>${timetableOnly||!small?'':tool('newEvent:'+d,'plus','Add event on '+shortDay(d))}</div>
 ${events.map(calLine).join('')||caption(timetableOnly?'No classes scheduled.':'No events planned.')}
 ${due.length?'<h3>Homework due '+count(due.length)+'</h3>'+due.map(calLine).join(''):''}
 ${!small&&!timetableOnly?b('newEvent:'+d,icon('plus',17)+'Add event','outline wide'):''}
 </section>`
}
// Partition overlapping events into lanes in each connected interval group.
function arrange(items){
 let group=[],ends=[],until=-1;
 for(const e of items){
   const finish=e.end?minutes(e.end):e.start+60;
   if(e.start>=until){group=[];ends=[]}
   let lane=ends.findIndex(v=>v<=e.start);if(lane===-1)lane=ends.length;
   ends[lane]=finish;until=Math.max(until,finish);
   e.lane=lane;e.duration=finish-e.start;group.push(e);
   group.forEach(item=>item.width=100/ends.length)
 }
 return items
}
function weekGrid(){
 const week=days(monday(selected),7);
 if(compactCal.matches)return '<div class="mobileWeek">'+ribbon()+week.map(d=>details(d,true)).join('')+'</div>';
 const rows=week.map(d=>dayItems(d));
 const start=Math.min(8,...rows.flat().filter(e=>e.start>=0).map(e=>Math.floor(e.start/60)));
 const hours=days(start,24-start);
 return `<div class="weekGrid panel">
 <div class="weekHeading"><span></span>${week.map(dateButton).join('')}</div>
 <div class="untimed"><small>All day<br>& due</small>${rows.map(items=>'<div>'+items.filter(e=>e.start<0).map(e=>b(e.go,esc(e.t),'mini '+tone(e),audience(e)+' · '+e.t)).join('')+'</div>').join('')}</div>
 <div class="timeScroll"><div class="hourGrid" style="--hours:${hours.length}">
 <div>${hours.map(h=>'<div class="timeAxis">'+(h%12||12)+(h<12?' am':' pm')+'</div>').join('')}</div>
 ${rows.map((items,j)=>`<div class="hourColumn ${week[j]===0?'currentCol':''} ${week[j]===selected?'chosenCol':''}">
 ${hours.map(h=>timetableOnly?'<div class="slot"></div>':b('slot:'+week[j]+':'+h,'','slot','Add event '+shortDay(week[j])+' '+timeStr(h*60))).join('')}
 ${arrange(items.filter(e=>e.start>=0)).map(e=>`<button class="block ${tone(e)}" data-go="${e.go}" title="${esc(e.t)} · ${esc(when(e))} · ${audience(e)}" style="--y:${e.start/60-start};--dur:${e.duration/60};--w:${e.width}%;--x:${e.lane*e.width}%">
 <strong>${esc(e.t)}</strong><span>${e.time} · ${audience(e)}</span></button>`).join('')}
 </div>`).join('')}
 </div></div></div>`
}
function familyCalendar(){
 const modes=['month','week','day'];
 const view=calMode==='month'?'<div class="monthLayout">'+monthGrid()+details(selected)+'</div>':
   calMode==='week'?weekGrid():'<div class="dayLayout">'+ribbon()+details(selected)+'</div>';
 return `<div class="calendarTop"><div class="calHeading">
 <h1 aria-live="polite">${periodTitle()}</h1>
 <div class="period">${tool('jump:-1','right','Previous '+calMode)+b('jump:0','Today')+tool('jump:1','right','Next '+calMode)}</div></div>
 <div class="calModes">${modes.map(m=>`<button data-go="mode:${m}" aria-pressed="${m===calMode}">${m[0].toUpperCase()+m.slice(1)}</button>`).join('')}</div></div>
 <div class="calFilters">
 ${kid()?'':[-1,2,3].map(k=>`<button data-go="person:${k}" aria-pressed="${audienceId===k}">${k<0?'Everyone':face(k,22)+names[k]}</button>`).join('')}
 <span class="gap"></span>
 ${timetableOnly?'':`<button data-go="toggleDue" aria-pressed="${showDue}">${icon('homework',17)}Homework</button>`}
 <button data-go="lessons" aria-pressed="${timetableOnly}">${icon('school',18)}Timetable</button>
 </div>${view}`
}
function positionWeek(){
 const scroller=$('.timeScroll');
 if(!scroller)return;
 const focus=scroller.querySelector('.chosenCol .block')||scroller.querySelector('.currentCol .block')||scroller.querySelector('.block');
 if(focus)scroller.scrollTop=Math.max(0,focus.offsetTop-90)
}
document.addEventListener('keydown',event=>{
 if(page!=='calendar'||dialog.open||!event.target.closest('[data-go^="calDay:"]'))return;
 const move={ArrowRight:1,ArrowLeft:-1,ArrowDown:7,ArrowUp:-7}[event.key];
 if(!move)return;
 event.preventDefault();
 selected=Number(event.target.closest('button').dataset.go.split(':')[1])+move;
 render();planner.querySelector('[data-go="calDay:'+selected+'"]')?.focus()
});
function redrawCalendar(){
 const focus=document.activeElement?.dataset.go;
 const shift=$('.calFilters')?.scrollLeft||0;
 render();
 if(shift)$('.calFilters').scrollLeft=shift;
 if(focus)planner.querySelector('[data-go="'+focus+'"]')?.focus({preventScroll:true});
}
function eventInfo(id){
 const e=schedule[id];if(!e||!visible(e))return;
 const editable=!e.source&&!e.custom&&(!kid()||e.k===user);
 modal(e.t,caption(longDay(e.d??0)+' · '+when(e))+
  '<div class="detail">'+(e.k?face(e.k):icon('home'))+'<span>'+audience(e)+'<small>'+esc(e.place||'')+' · '+fromSchool(e)+'</small></span></div>'+
  (editable?b('editEvent:'+id,icon('calendar',18)+'Edit event','outline wide'):'')+
  (e.lesson?'':b('chatEvent:'+id,icon('chat')+'Share in family chat','fill wide'))+
  (editable?b('removeEvent:'+id,'Delete event','link wide'):''))
}
function eventForm({d=selected,hour=17,text='',who=audienceId,id=-1}={}){
 const e=schedule[id],date=e?(e.d??0):d,isAll=e?.time==='All day';
 const start=e&&!isAll?minutes(e.time):hour*60,end=e?.end?minutes(e.end):Math.min(1439,start+60);
 const chosen=kid()?user:(e?.k??who);
 modal(e?'Edit event':'Add event',`<form id="eventForm">
 <label>Title<input required name="summary" maxlength="90" placeholder="What’s happening?" value="${esc(e?.t??text.slice(0,90))}"></label>
 <label>Date<input type="date" name="date" min="1900-01-01" max="2100-12-31" value="${dayKey(date)}" required></label>
 <label class="allCheck"><input type="checkbox" name="allDay" ${isAll?'checked':''}>All day</label>
 <div id="timeFields"><label>Starts<input type="time" required name="start" value="${fieldTime(start)}"></label><label>Ends<input type="time" required name="end" value="${fieldTime(end)}"></label></div>
 <label>For<select name="who">${(kid()?[user]:[0,2,3]).map(k=>'<option value="'+k+'" '+(k===chosen?'selected':'')+'>'+(k?names[k]:'Whole family')+'</option>').join('')}</select></label>
 <label>Location<input name="place" value="${esc(e?.place||'')}" maxlength="80" placeholder="Optional"></label>
 <button type="submit" class="fill wide">${e?'Save changes':'Add to calendar'}</button></form>`);
 const form=$('#eventForm'),fields=form.elements;
 function updateFields(){
   $('#timeFields').hidden=fields.allDay.checked;
   fields.start.disabled=fields.end.disabled=fields.allDay.checked;
   fields.end.setCustomValidity(!fields.allDay.checked&&fields.end.value<=fields.start.value?'Choose a later end time.':'')
 }
 fields.start.addEventListener('change',()=>{
   if(fields.end.value<=fields.start.value)fields.end.value=fieldTime(Math.min(1439,fromTime(fields.start.value)+60));
   updateFields()
 });
 form.oninput=updateFields;updateFields();
 form.onsubmit=ev=>{
   ev.preventDefault();const title=fields.summary.value.trim();
   if(!title){fields.summary.value='';fields.summary.reportValidity();return}
   const item={d:asOffset(fields.date.value),t:title,k:Number(fields.who.value),time:fields.allDay.checked?'All day':timeStr(fromTime(fields.start.value)),end:fields.allDay.checked?'':timeStr(fromTime(fields.end.value)),place:fields.place.value.trim()||'Family plan'};
   if(e)Object.assign(e,item);else schedule.push(item);
   jumpCal(item.d,page==='calendar'?calMode:'day',audienceId===item.k?audienceId:-1);
   toast(e?'Changes saved':'Added to calendar')
 }
}
function calendarAction(act,arg,j){
 const i=Number(arg);
 switch(act){
 case 'jump':
   selected=!i?0:calMode==='month'?shiftMonth(selected,i):selected+i*(calMode==='week'?7:1);
   redrawCalendar();break;
 case 'calDay':
   if(calMode==='week'||(calMode==='month'&&selected===i))calMode='day';
   selected=i;redrawCalendar();
   if(compactCal.matches&&calMode==='month')$('.dateDetails').scrollIntoView({block:'nearest'});
   break;
 case 'mode':calMode=arg;redrawCalendar();break;
 case 'person':audienceId=i;redrawCalendar();break;
 case 'toggleDue':showDue=!showDue;redrawCalendar();break;
 case 'lessons':timetableOnly=!timetableOnly;redrawCalendar();break;
 case 'slot':eventForm({d:i,hour:j});break;
 case 'newEvent':eventForm({d:i});break;
 case 'editEvent':eventForm({id:i});break;
 case 'removeEvent':modal('Delete event?',caption(esc(schedule[i].t)+' will be removed from your family calendar.')+b('confirmRemove:'+i,'Delete event','danger wide')+b('close','Cancel','plain wide'));break;
 case 'confirmRemove':schedule[i].deleted=true;dismiss();render();toast('Event removed');break;
 default:return false
 }
 return true
}
