const settingsKey='tempo.settings.2'
const defaults={program:'ul',start:today,weeks:8,light:2,custom:{},schedule:{},targets:{kcal:2200,p:150,f:75,c:230,water:2500},favorites:[]}
let prefs={...defaults,...JSON.parse(localStorage.getItem(settingsKey)||'{}')}
let progressTab='Overview',measurePart='waist',metric='Push-ups',wake,backupDate=''
const sum=(rows,fn)=>rows.reduce((n,x)=>n+Number(fn(x)||0),0)
const shift=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10)
const weekday=d=>new Date(d).getUTCDay()
const weekStart=()=>shift(date.value,-((weekday(date.value)+6)%7))
const programs=()=>({...SESSIONS,...prefs.custom})
const quickNames=['Push-ups','Pull-ups','Dumbbell lateral raises','Kettlebell upright row','Kettlebell goblet squat','Kettlebell overhead swing','Kettlebell sumo squat','Single-arm dumbbell curl']
const demo={...VIDEOS,'Push-ups':'IODxDxX7oi4','Pull-ups':'eGo4IYlbE5g','Dumbbell curl':'ykJmrZ5v0Oo'}
for(const group of choices)for(const [name,id] of group)demo[name]=id
Object.assign(demo,{'Assisted pull-ups':'lgE47t3dr2Q','Pull-ups with a band':'B_VkNQS5YLs','Bent-over dumbbell row':'6gvmcqr226U','Dumbbell external rotation, very light':'D6FJe6rFuY0'})
const library=[...new Set([...quickNames,'One-arm dumbbell row','Dumbbell curl',...Object.keys(demo)])]
const info=name=>Object.values(SESSIONS).flatMap(s=>s.exercises).find(e=>e.name===name)||{name,sets:3,reps:10,rest:90,alts:[]}
const opts=(items,current)=>items.map(n=>`<option ${n===current?'selected':''}>${esc(n)}</option>`).join('')
function popup(title,html){
 movie.innerHTML=`<div class="line"><h2>${esc(title)}</h2>${btn('Close','movie.close()')}</div>${html}`
 if(!movie.open)movie.showModal()
 movie.scrollTop=0
}
movie.onclose=()=>movie.innerHTML=''
function save(){
 db[date.value]=day
 try{
  if(backupDate!==today&&localStorage.getItem(key)){
   try{if(localStorage.getItem('tempo.snapshot.date')!==today){
    localStorage.setItem('tempo.snapshot',JSON.stringify({days:JSON.parse(localStorage.getItem(key)),prefs:JSON.parse(localStorage.getItem(settingsKey)||'{}')}))
    localStorage.setItem('tempo.snapshot.date',today)
   }
   }catch{document.querySelector('#warning').textContent='Daily snapshot unavailable. Export a backup.'}
   backupDate=today
  }
  localStorage.setItem(settingsKey,JSON.stringify(prefs))
  localStorage.setItem(key,JSON.stringify(db))
  if(typeof scheduleJournalSync==='function')scheduleJournalSync(true);
  return true
 }catch{warn();return false}
}
function cycle(){
 const week=1+Math.floor((Date.parse(date.value)-Date.parse(prefs.start))/604800000)
 return {week,light:week>prefs.weeks-prefs.light&&week<=prefs.weeks}
}
function routine(){
 const id=(prefs.schedule[prefs.program]||PROGRAMS[prefs.program].schedule)[weekday(date.value)]
 return programs()[id]
}
function migrate(d){
 if(!d.items&&d.sets){
  d.items=d.sets.map((rows,i)=>({name:choices[i][d.variant?.[i]||0][0],original:legacyExercises[i][0],rows,enabled:d.selected?.[i]!==false,rest:legacyExercises[i][4],alts:choices[i].map(x=>x[0]),reps:legacyExercises[i][2]}))
  d.archive=Object.entries(d.drafts||{}).map(([k,rows])=>{const [i,j]=k.split('-');return {name:choices[i][j][0],rows}})
  d.title='Upper A'
  delete d.sets;delete d.drafts
 }
 d.quick??=[];d.food??=[];d.archive??=[]
 return d
}
try{readGymTracker()}catch{document.querySelector('#warning').textContent='Previous journal could not be migrated. The original is preserved.'}
for(const [name,id] of Object.entries(prefs.videos||{}))if(/^[A-Za-z0-9_-]{11}$/.test(id))demo[name]=id
for(const d of Object.values(db)){
 migrate(d)
 for(const item of [...(d.items||[]),...d.archive,...d.quick])if(typeof item.name==='string'&&!library.includes(item.name))library.push(item.name)
}
function loadDay(){
 day=db[date.value]||migrate({})
 ex=0
 go(['history','food','sleep','quick'].includes(page)?page:'home')
}
date.onchange=()=>{if(!date.value||date.value>today)date.value=today;loadDay()}
function records(d){
 return [...(d.items||[]),...(d.archive||[])].flatMap(item=>done(item.rows).map(row=>({...row,name:item.name,sec:item.sec})))
}
function entries(d){return [...records(d),...d.quick.map(x=>({...x,quick:true}))]}
const work=d=>entries(d).filter(x=>!x.warm)
const past=name=>dates().filter(d=>d<date.value).map(d=>work(db[d]).filter(x=>x.name===name)).find(a=>a.length)||[]
const selected=()=>day.items.map((_,i)=>i).filter(i=>day.items[i].enabled)
function makeItem(e){
 const prior=past(e.name)
 const rows=Array.from({length:cycle().light?Math.min(2,e.sets):e.sets},(_,i)=>({
  w:prior[i]?.w??0,r:prior[i]?.r??parseInt(e.reps),done:false
 }))
 return {name:e.name,original:e.name,enabled:true,rows,rest:e.rest,reps:e.reps,sec:e.unit==='sec',alts:e.alts||[]}
}
function useSession(id){
 const session=programs()[id]
 if(!session)return
 if(day.title===session.name&&day.items)return go('plan')
 if(day.items&&!confirm('Change the plan for this date? Completed sets stay in history.'))return
 if(day.items)day.archive.push(...day.items.filter(e=>done(e.rows).length))
 day.items=session.exercises.map(makeItem);day.title=session.name;day.finished=false
 save();go('plan')
}
function go(p,i=ex){
 page=p;editing=-1;ex=i
 if(p==='plan'&&!day.items&&routine()){
  day.items=routine().exercises.map(makeItem);day.title=routine().name
 }
 if(p==='log'&&!day.started){day.started=Date.now();save()}
 render();scrollTo(0,0)
 if(typeof scheduleJournalSync==='function')scheduleJournalSync();
}
function quickTotal(rows,name){
 return sum(rows.filter(x=>x.name===name),x=>x.r)
}
function quickPanel(){
 const names=[...new Set([...quickNames,...day.quick.map(x=>x.name)])]
 return `<section class="quick"><div class="line"><b>Home exercises</b>${btn('Daily log ›',"go('quick')")}</div>
 <small>Totals for ${date.value===today?'today':date.value}</small>
 <div class="home-exercise-list">${names.map(n=>{
 const rows=day.quick.filter(x=>x.name===n),total=quickTotal(rows,n),weight=rows.at(-1)?.w
 const unit=info(n).unit==='sec'?'sec':'reps'
 return `<button class="home-exercise-row" type="button" onclick="quickForm(${library.indexOf(n)})"><span>${esc(n)}${Number(weight)>0?'<small>Last weight · '+Number(weight)+' lb</small>':''}</span><b>${total} <small>${unit}</small></b><span class="home-add" aria-label="Add">+</span></button>`
 }).join('')}</div>${btn('+ Log another exercise','quickForm(-1)','wide')}</section>`
}
function homeWeightVisible(name,weight){return !['Push-ups','Pull-ups'].includes(name)||Number(weight)>0}
function quickForm(i,index=-1){
 const item=day.quick[index]
 const name=item?.name||library[i]||quickNames[0]
 const last=item||day.quick.filter(x=>x.name===name).at(-1)||past(name).at(-1)
 const options=[...new Set([...quickNames,...day.quick.map(x=>x.name),name,...library])]
 popup(item?'Edit entry':'Log home exercise',`<form onsubmit="saveQuick(event,${index})">
 <label>Exercise<select name="exercise" onchange="setQuickDefaults(this.form)">${opts(options,name)}</select></label>
 <div class="line"><label><span id="repLabel">${info(name).unit==='sec'?'Seconds':'Reps'}</span><input required inputmode="numeric" name="r" type="number" min="1" step="1" value="${item?.r??''}" placeholder="0" onfocus="this.select()"></label>
 <label id="quickWeightLabel" style="${homeWeightVisible(name,last?.w)?'':'display:none'}">Weight, lb<input name="w" inputmode="decimal" type="number" min="0" step="any" value="${last?.w||''}" placeholder="Optional" onfocus="this.select()"></label></div>
 <div class="line quick-presets">${[5,10,15,20].map(v=>btn(v,'this.form.r.value='+v)).join('')}</div>
 <input name="note" placeholder="Optional note" value="${esc(item?.note||'')}">
 <small>Added to the total for this date.</small>
 <button class="primary">${item?'Update':'Add reps'}</button>
 ${item?btn('Delete entry',`if(confirm('Delete entry?')){day.quick.splice(${index},1);save();movie.close();render()}`,'wide'):''}</form>`)
}
function setQuickDefaults(f){
 const name=f.exercise.value,last=day.quick.filter(x=>x.name===name).at(-1)||past(name).at(-1)
 f.w.value=last?.w||'';f.r.value=''
 document.querySelector('#quickWeightLabel').style.display=homeWeightVisible(name,last?.w)?'':'none'
 document.querySelector('#repLabel').textContent=info(name).unit==='sec'?'Seconds':'Reps'
}
function saveQuick(e,i){
 e.preventDefault()
 const {exercise:name,r,w,note}=Object.fromEntries(new FormData(e.target))
 if(!library.includes(name)||!Number.isInteger(Number(r))||Number(r)<1||!Number.isFinite(Number(w))||Number(w)<0)return
 const row={...(i>=0?day.quick[i]:{}),name,r:Number(r),w:Number(w||0),note,sec:info(name).unit==='sec'}
 day.quick[i<0?day.quick.length:i]=row
 save();movie.close();render()
}
function quick(){
 const week=dates().filter(d=>d>=weekStart()&&d<=date.value).flatMap(d=>db[d].quick)
 return `<h1>Home exercises</h1>${quickPanel()}<h2>Daily log</h2>${day.quick.map((x,i)=>btn(`<span>${esc(x.name)}${x.note?'<small>'+esc(x.note)+'</small>':''}</span>${formatSet(x)} ›`,'quickForm(0,'+i+')','item')).reverse().join('')||'<small>No entries yet</small>'}
 <h2>This week</h2>${[...new Set(week.map(x=>x.name))].map(n=>btn(esc(n)+' · '+quickTotal(week,n)+(info(n).unit==='sec'?' s':' reps'),`strength(${library.indexOf(n)})`,'item')).join('')}`
}
function formatSet(x){return (+x.w?x.w+' lb × ':'')+x.r+(x.sec?' s':' reps')}
function home(){
 const planned=day.items?.filter(x=>x.enabled)||routine()?.exercises
 const name=day.title||routine()?.name||'Rest day'
 const plates=[-74,-54,-34,34,54,74].map(x=>{let h=157-Math.abs(x);return `<i style="left:${x-12}px;height:${h}px;top:${-h/2}px"></i>`}).join('')
 const week=Array.from({length:7},(_,i)=>shift(weekStart(),i))
 const weight=readings('weight')[0]
 return `<div class="line"><h1>${date.value===today?'Today':short(date.value)}</h1><small>${week.filter(d=>db[d]?.finished).length} workouts this week</small></div>
 <div class="week">${week.map((d,i)=>`<button ${d>today?'disabled':''} class="${d===date.value?'checked':''}" onclick="date.value='${d}';loadDay()">${'MTWTFSS'[i]}<b>${db[d]?.finished?'✓':d.slice(8)}</b>${db[d]?.quick.length?'•':''}</button>`).join('')}</div>
 <div class="columns"><div><section class="hero"><div class="bell"><div class="shaft"></div>${plates}</div>
 <div class="tag">${PROGRAMS[prefs.program].name.toUpperCase()}</div><h2>${esc(name)}</h2><p>${planned?.length||0} exercises · ${records(day).length} sets logged</p>
 ${btn((day.finished?'Summary':day.started?'Resume workout':planned?'Start workout':'Choose workout')+' →',day.finished?"go('summary')":"go('plan')",'primary')}</section>
 ${quickPanel()}</div><div><section><div class="line"><b>Daily overview</b>${btn('Goals',"go('settings')")}</div>
 ${rings()}<div class="line">${btn('Sleep · '+(day.sleep?duration(day.sleep.minutes):'Log'),"go('sleep')")}${btn('Weight · '+(weight?weight.value+' kg':'Log'),"progressTab='Weight';go('history')")}</div></section>
 <div class="line"><h2>Workout plan</h2>${btn('Programs',"go('program')")}</div>
 ${planned?.map(e=>btn(esc(e.name)+'<small>'+ (e.rows?done(e.rows).length+'/'+e.rows.length:e.sets)+' sets</small>',"go('plan')",'item')).join('')||'<small>Use Home exercises for activity outside a workout.</small>'}</div></div>`
}
function sessionList(){
 const sessions=Object.entries(programs())
 const groups=[
  ['Upper / Lower',id=>/^(upper|lower)/.test(id)],
  ['Full body',id=>id.startsWith('full')],
  ['Shoulder care',id=>id==='rehab'],
  ['My workouts',id=>Object.hasOwn(prefs.custom,id)]
 ]
 if(prefs.program==='fb')groups.unshift(groups.splice(1,1)[0])
 return groups.map(([title,test])=>{
  const rows=sessions.filter(([id])=>test(id))
  if(!rows.length)return ''
  return `<h3 class="group-title">${title}</h3><div class="roster">${rows.map(([id,s])=>
   `<button class="session-row" onclick="chooseSession('${id}')"><b>${esc(s.name)}</b><small>${s.exercises.length} exercises</small><span>›</span></button>`
  ).join('')}</div>`
 }).join('')
}
function chooseSession(id){
 if(movie.open)movie.close()
 useSession(id)
}
function itemMenu(i){
 const e=day.items[i]
 popup(e.name,`<div class="roster">
 ${btn('▶  Watch demo',`video(${i})`,'session-row')}
 ${btn('⇄  Swap exercise',`alternates(${i})`,'session-row')}
 ${i>0?btn('↑  Move up',`movie.close();move(${i},${i-1})`,'session-row'):''}
 ${i<day.items.length-1?btn('↓  Move down',`movie.close();move(${i},${i+1})`,'session-row'):''}
 ${!done(e.rows).length?btn(e.enabled?'Skip today':'Include today',`movie.close();toggle(${i})`,'session-row'):''}
 </div>`)
}
function planRow(e,i){
 const count=done(e.rows).length
 const finished=count===e.rows.length
 const reps=e.reps+' '+(e.sec?'sec':'reps')
 const detail=day.started?count+'/'+e.rows.length+' sets · '+reps:e.rows.length+' × '+reps
 return `<div class="exercise-row ${e.enabled?'':'skipped'}" draggable="true" ondragstart="event.dataTransfer.setData('text/plain','${i}')" ondragover="event.preventDefault()" ondrop="event.preventDefault();move(+event.dataTransfer.getData('text/plain'),${i})">
 <button class="pick" aria-label="Include ${esc(e.name)}" aria-pressed="${e.enabled}" onclick="toggle(${i})" ${count?'disabled':''}><span class="${finished?'complete':''}">${e.enabled?'✓':''}</span></button>
 <button class="exercise-name" onclick="openItem(${i})"><b>${esc(e.name)}</b><small>${e.enabled?detail:'Skipped · '+detail}</small></button>
 <button class="more" aria-label="Options for ${esc(e.name)}" onclick="itemMenu(${i})">•••</button></div>`
}
function plan(){
 const items=day.items||[]
 if(!items.length)return `<div class="line workout-heading"><h1>Workout</h1>${btn('Programs',"go('program')")}</div>
 <p>Choose a session or build your own.</p>${sessionList()}${btn('+ Build a workout','browse()','wide')}`
 const ids=selected()
 const sets=sum(ids,i=>items[i].rows.length)
 const pending=ids.find(i=>items[i].rows.some(x=>!x.done))
 const review=day.finished||pending===undefined
 const label=day.finished?'View summary':review?'Review workout':day.started?'Continue workout':'Start workout'
 return `<div class="line workout-heading"><h1>${esc(day.title)}</h1>${btn('Change ▾',"popup('Choose workout',sessionList())")}</div>
 <div class="line plan-meta"><small>${ids.length} of ${items.length} selected · ${sets} sets</small>${btn('Programs',"go('program')")}</div>
 <div class="roster">${items.map(planRow).join('')}${btn('+ Add exercise','browse()','session-row add')}</div>
 <div class="workout-dock">${day.started&&!review?btn('Finish',"go('summary')"):''}
 ${ids.length?btn(label+' →',review?"go('summary')":`openItem(${pending})`,'launch'):'<small>Select an exercise to start</small>'}</div>`
}
function toggle(i){
 const e=day.items[i]
 if(done(e.rows).length)return alert('Completed sets are included in this workout.')
 e.enabled=!e.enabled;save();render()
}
function move(i,j){
 if(!day.items[i]||!day.items[j])return
 day.items.splice(j,0,...day.items.splice(i,1));save();render()
}
function openItem(i){
 day.items[i].enabled=true;day.finished=false;save();go('log',i)
 if(navigator.wakeLock&&prefs.awake!==false)navigator.wakeLock.request('screen').then(w=>wake=w).catch(()=>{})
}
function video(i){
 const name=day.items[i].name
 playDemo(name)
}
function playDemo(name){
 const id=demo[name]
 if(!id)return alert('No demo for this custom exercise.')
 popup(name,`<iframe title="Exercise demo" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0"></iframe>`)
}
function alternates(i){
 const e=day.items[i]
 const options=[...new Set([e.original,...e.alts,...library.filter(n=>muscle(n)===muscle(e.name))])].filter(n=>demo[n]&&n!==e.name)
 popup('Swap exercise','<div class="roster">'+options.map(n=>btn(esc(n)+' →',`replaceItem(${i},${library.indexOf(n)})`,'session-row')).join('')+'</div>'+btn('Full library','browse('+i+')','wide'))
}
function replaceItem(i,n){
 const old=day.items[i],name=library[n]
 if(old.name!==name){
  const prior=day.archive.findIndex(e=>e.name===name&&e.original===old.original)
  const replacement=prior>=0?day.archive.splice(prior,1)[0]:makeItem({...info(name),sets:old.rows.filter(x=>!x.warm).length})
  day.archive.push(old)
  day.items[i]={...replacement,original:old.original,alts:old.alts,enabled:true}
  day.finished=false;save()
 }
 movie.close();render()
}
function browse(i=-1){
 popup('Exercise library',`<input type="search" placeholder="Find exercise" oninput="filterLibrary(this)">${library.map((name,n)=>`<div class="line library">${btn('▶',`playDemo(library[${n}])`)}${btn(esc(name)+' ＋',i<0?`addItem(${n})`:`replaceItem(${i},${n})`,'item')}</div>`).join('')}`)
}
function filterLibrary(input){
 for(const row of movie.querySelectorAll('.library'))row.style.display=row.textContent.toLowerCase().includes(input.value.toLowerCase())?'flex':'none'
}
function addItem(n){
 day.items??=[];day.title??='Custom workout'
 day.items.push(makeItem(info(library[n])));day.finished=false
 movie.close();save();render()
}
function program(){
 const schedule=prefs.schedule[prefs.program]||PROGRAMS[prefs.program].schedule
 return `<h1>Programs</h1><section><label>Training split<select onchange="prefs.program=this.value;save();render()">${Object.entries(PROGRAMS).map(([id,s])=>`<option value="${id}" ${prefs.program===id?'selected':''}>${s.name}</option>`).join('')}</select></label>
 <form onsubmit="saveSchedule(event)">
 ${[1,2,3,4,5,6,0].map(i=>`<label class="line">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]}<select name="d${i}"><option value="">Rest</option>${Object.entries(programs()).map(([id,s])=>`<option value="${id}" ${schedule[i]===id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>`).join('')}
 <label>Cycle start<input type="date" name="start" required value="${prefs.start}"></label>
 <div class="line"><label>Weeks<input name="weeks" type="number" required min="1" max="52" value="${prefs.weeks}"></label>
 <label>Final deload weeks<input name="light" type="number" required min="0" value="${prefs.light}"></label></div>
 <small>Deload limits new exercises to two sets. Current week: ${cycle().week}.</small>
 <button class="primary">Save schedule</button></form></section>
 ${btn('Create custom workout','newRoutine()','wide')}
 ${day.items?btn('Save selected as template','newRoutine(true)','wide'):''}
 <h2>Sessions</h2>${Object.entries(programs()).map(([id,s])=>btn(esc(s.name)+' · '+s.exercises.length+' exercises →',`useSession('${id}')`,'item')).join('')}`
}
function newRoutine(fromDay=false){
 if(!fromDay){
  popup('Create workout',`<form onsubmit="createRoutine(event)">
  <label>Name<input required name="title" maxlength="40"></label>
  <small>Choose exercises, then edit the order in Workout.</small>
  ${library.map((name,i)=>`<label class="choice"><input type="checkbox" name="exercise" value="${i}">${esc(name)}</label>`).join('')}
  <button class="primary">Save workout</button></form>`)
  return
 }
 if(!selected().length)return
 const name=prompt('Workout name')
 if(!name?.trim())return
 prefs.custom['session'+Date.now()]={name,exercises:selected().map(i=>{
 const e=day.items[i]
 return {...info(e.name),sets:e.rows.filter(x=>!x.warm).length,rest:e.rest,reps:e.reps}
 })}
 save();render()
}
function createRoutine(event){
 event.preventDefault()
 const data=new FormData(event.target)
 const exercises=data.getAll('exercise').map(i=>info(library[i]))
 const name=data.get('title').trim()
 if(!exercises.length||!name)return alert('Enter a name and select at least one exercise.')
 prefs.custom['session'+Date.now()]={name,exercises}
 save();movie.close();render()
}
function saveSchedule(event){
 event.preventDefault()
 const f=Object.fromEntries(new FormData(event.target))
 if(+f.light>=+f.weeks)return alert('Use fewer deload weeks than total weeks.')
 Object.assign(prefs,{start:f.start,weeks:+f.weeks,light:+f.light})
 prefs.schedule[prefs.program]=Array.from({length:7},(_,i)=>f['d'+i])
 if(!day.started&&!records(day).length){delete day.items;delete day.title}
 save();go('home')
}
function elapsed(){
 const n=Math.floor(((day.finishedAt&&day.finished?day.finishedAt:Date.now())-day.started)/1000)
 return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
function timeLeft(){return Math.max(0,Math.ceil((day.end-Date.now())/1000))}
setInterval(()=>{
 if(!day)return
 const clock=document.querySelector('#clock'),timer=document.querySelector('#timer')
 if(timer)timer.textContent=elapsed()
 if(clock)clock.textContent=timeLeft()?timeLeft()+' s':'Done'
 if(day.end&&day.end<=Date.now()){
  day.end=0;save()
  if(prefs.alerts&&window.Notification?.permission==='granted'){
   navigator.serviceWorker?.getRegistration().then(reg=>reg?.showNotification('Rest complete'))
  }
  navigator.vibrate?.(200)
 }
},500)
function changeRow(i,k,v){
 const row=day.items[ex].rows[i]
 row[k]=v
 if(row.done){
  row.done=false;day.finished=false
  const b=document.querySelector('#check'+i);b.className='';b.textContent='○'
 }
 save()
}
let activeRow=0
function targetRow(i){
 activeRow=i
 for(const row of document.querySelectorAll('[data-row]'))row.classList.toggle('target',Number(row.dataset.row)===i)
 document.querySelector('#adjust-label').textContent='Set '+(i+1)
}
function adjust(i,v){
 const r=day.items[ex].rows[i]
 changeRow(i,'w',Math.max(0,+r.w+v));render();targetRow(i)
}
function mark(i){
 const item=day.items[ex],row=item.rows[i]
 if(!row.done&&(row.w===''||+row.w<0||!(+row.r>0)||!Number.isInteger(+row.r)||(+row.rir>10||+row.rir<0)))return alert('Check load, reps and RIR (0–10).')
 row.done=!row.done;day.finished=false
 day.end=row.done?Date.now()+item.rest*1000:0
 save();render()
}
function addRow(warm){
 const item=day.items[ex]
 const base=item.rows.at(-1)
 item.rows[warm?'unshift':'push']({warm,r:base.r,w:warm?0:base.w,done:false})
 save();render()
}
function log(){
 const e=day.items[ex],prior=past(e.name),next=selected()[selected().indexOf(ex)+1]
 return `<div class="line">${btn('‹ Workout',"go('plan')")}<strong id="timer">${elapsed()}</strong>${btn('Finish',"go('summary')")}</div>
 <h2>${esc(e.name)}</h2><div class="line">${btn('▶ Watch demo','video()')}${btn('Swap','alternates(ex)')}${btn('History',`strength(${library.indexOf(e.name)})`)}</div>
 <p>Target · ${e.reps} ${e.sec?'seconds':'reps'} · ${e.rest}s rest</p>
 ${day.end?`<section class="line rest"><b id="clock">${timeLeft()} s</b>${btn('+15 s','day.end=Math.max(day.end,Date.now())+15000;save();render()')}${btn('Skip','day.end=0;save();render()')}</section>`:''}
 <section class="set-table">
 <div class="set-grid labels"><span>Set</span><span>${/assisted/i.test(e.name)?'Assist':'Load'} lb</span><span>${e.sec?'Sec':'Reps'}</span><span>RIR</span><span>Done</span></div>
 ${e.rows.map((row,i)=>{
 const last=prior[e.rows.slice(0,i).filter(x=>!x.warm).length]
 const inputs=['w','r','rir'].map((k,j)=>`<input aria-label="${['Weight',e.sec?'Seconds':'Reps','RIR'][j]} set ${i+1}" type="number" inputmode="${j?'numeric':'decimal'}" value="${row[k]??''}" onfocus="targetRow(${i});this.select()" oninput="changeRow(${i},'${k}',this.value)">`).join('')
 return `<div class="set-grid" data-row="${i}"><button class="number" onclick="targetRow(${i})">${row.warm?'W':i+1}</button>${inputs}
 <button id="check${i}" aria-label="Complete set ${i+1}" class="${row.done?'checked':''}" onclick="mark(${i})">${row.done?'✓':'○'}</button>
 ${!row.warm&&last?`<small>Last · ${formatSet(last)}</small>`:''}</div>`
 }).join('')}
 <div class="line weight-tools"><small id="adjust-label"></small>${btn('−5 lb','adjust(activeRow,-5)')}${btn('+5 lb','adjust(activeRow,5)')}</div>
 <div class="line">${btn('+ Warm-up','addRow(true)')}${btn('+ Set','addRow(false)')}${btn('Remove','removeLast()')}</div>
 <details><summary>Notes${e.note?' · 1':''}</summary><input aria-label="Notes" value="${esc(e.note||'')}" placeholder="Machine settings, cues…" onchange="day.items[ex].note=this.value;save()"></details></section>
 ${btn('+ Add exercise','browse()','wide')}${btn(next===undefined?'Review workout':'Next exercise →',next===undefined?"go('summary')":'openItem('+next+')','primary')}`
}
function removeLast(){
 const rows=day.items[ex].rows
 if(rows.filter(x=>!x.warm).length<=1)return alert('Keep one working set.')
 if(!rows.at(-1).done||confirm('Remove completed set?')){rows.pop();save();render()}
}
function summary(){
 const rows=records(day).filter(x=>!x.warm)
 return `<h1>Summary</h1><section><strong>${rows.length} work sets</strong><p>${day.started?elapsed()+' · ':''}${volume(rows)} lb volume</p></section>
 ${[...day.items,...day.archive].filter(e=>e.enabled||done(e.rows).length).map(e=>`<section><b>${esc(e.name)}</b><small>${done(e.rows).map(x=>formatSet({...x,sec:e.sec})).join(' · ')||'Skipped'}</small>${esc(e.note||'')}</section>`).join('')}
 ${btn('Review exercises',"go('plan')",'wide')}${btn(day.finished?'Home':'Finish workout',"finish()",'primary')}`
}
function finish(){
 if(!day.finished){
  if(!records(day).length)return alert('Log a set first.')
  day.finished=true;day.finishedAt=Date.now();day.end=0;wake?.release();save()
 }
 go('home')
}
function checkIn(s){
 return ['Energy','Muscle fatigue','Stress','Shoulder discomfort'].map((n,i)=>{
 const k=['energy','fatigue','stress','shoulder'][i]
 return `<label>${n} · 1 low / 5 high<select name="${k}">${opts(['—','1','2','3','4','5'],s[k])}</select></label>`
 }).join('')
}
const foods=[
 ['Banana',89,1.1,0.3,22.8],['Apple',52,0.3,0.2,14],['Egg, boiled',155,13,11,1.1],
 ['Chicken breast, cooked',165,31,3.6,0],['Rice, cooked',130,2.7,0.3,28],
 ['Oats, dry',379,13,6.5,68],['Salmon, cooked',206,22,12,0],
 ['Greek yogurt, plain',59,10,0.4,3.6],['Avocado',160,2,15,9],['Broccoli',34,2.8,0.4,6.6]
]
function rings(){
 return `<div class="rings">${Object.entries(prefs.targets).map(([k,target],i)=>{
 const value=k==='water'?day.water||0:total(k)
 return btn(`<div class="ring" style="--pct:${Math.min(100,value/target*100)}%"><b>${Math.round(value)}</b></div>${['kcal','Protein','Fat','Carbs','Water'][i]}<small>/ ${target}${i===4?'ml':i?'g':''}</small>`,"go('food')")
 }).join('')}</div>`
}
function water(v){day.water=Math.max(0,(day.water||0)+v);save();render()}
function foodTools(){
 const yesterday=db[shift(date.value,-1)]?.food
 return `<section>${rings()}<div class="line"><b>Water</b>${btn('−250','water(-250)')}${btn('+250 ml','water(250)')}${btn('+500','water(500)')}</div>
 ${yesterday?.length?btn('Copy yesterday’s meals','copyMeals()','wide'):''}</section>`
}
function copyMeals(){
 if(!confirm('Append all meals from yesterday?'))return
 day.food.push(...structuredClone(db[shift(date.value,-1)].food).map(({source_id,...meal})=>meal));save();render()
}
function portionForm(f){
 return `<label>Food library · approximate per 100 g<select onchange="chooseFood(this)"><option value="">Manual entry</option>${foods.map(([n],i)=>`<option value="${i}">${n}</option>`).join('')}${prefs.favorites.map((x,i)=>`<option value="s${i}">★ ${esc(x.title)}</option>`).join('')}</select></label>
 <details><summary>Photo or barcode</summary><label>Identify meal or barcode<input type="file" accept="image/*" onchange="scanFood(this)"></label><small id="matches"></small>
 <label>Product barcode<input name="code" value="${esc(f.code||'')}" inputmode="numeric"></label>${btn('Find product','lookup(this.form)')}</details>
 <label>Serving, grams<input type="number" name="grams" min="1" value="${f.grams||100}" onfocus="this.dataset.base=this.value" onchange="rescale(this)"></label>
 <label><input type="checkbox" name="favorite" style="width:20px;min-height:18px"> Save to library</label>`
}
function chooseFood(s){
 if(!s.value)return
 if(s.value.startsWith('s'))return populate(s.form,prefs.favorites[+s.value.slice(1)])
 const [title,kcal,p,f,c]=foods[+s.value]
 populate(s.form,{title,kcal,p,f,c,grams:100})
}
function populate(form,entry){
 for(const k of ['title','kcal','p','f','c','grams','code'])form.elements[k].value=entry[k]??''
}
function rescale(input){
 if(!input.value||!+input.dataset.base)return
 for(const k of ['kcal','p','f','c']){
 const field=input.form.elements[k]
 if(field.value)field.value=+(field.value*input.value/input.dataset.base).toFixed(k==='kcal'?0:1)
 }
 input.dataset.base=input.value
}
async function lookup(form){
 const code=form.elements.code.value
 if(!/^\d{8,14}$/.test(code))return alert('Enter an 8–14 digit barcode.')
 const saved=prefs.favorites.find(x=>x.code===code)
 if(saved)return populate(form,saved)
 try{
 const response=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name,nutriments')
 const {product}=await response.json(),n=product.nutriments
 populate(form,{code,title:product.product_name,grams:100,kcal:Math.round(n['energy-kcal_100g']),p:n.proteins_100g,f:n.fat_100g,c:n.carbohydrates_100g})
 }catch{alert('Product unavailable. Enter label values and save it to the library.')}
}
async function scanFood(input){
 if(!input.files.length)return
 const target=document.querySelector('#matches')
 target.textContent='Checking image…'
 try{
 if(location.hostname!=='127.0.0.1'||location.port!=='8140'){
  if(!window.BarcodeDetector){target.textContent='Enter the barcode below or use Import from ChatGPT for meal photos.';return}
  const bitmap=await createImageBitmap(input.files[0])
  const [hit]=await new BarcodeDetector().detect(bitmap)
  bitmap.close()
  if(hit)input.form.elements.code.value=hit.rawValue
  target.textContent=hit?'Select Find product.':'Enter the barcode below.'
  return
 }
 const response=await fetch('/vision',{method:'POST',body:input.files[0]})
 const {barcode,labels}=await response.json()
 if(barcode){
 input.form.elements.code.value=barcode
 target.textContent='Barcode detected. Select Find product.'
 return
 }
 target.textContent=labels.length?'Possible matches: '+labels.join(', ')+'. Confirm dish and serving.':'No match. Enter the dish below.'
 const match=foods.find(([name])=>labels.some(x=>name.toLowerCase().split(',')[0]===x.toLowerCase()))
 if(match)chooseFood({value:String(foods.indexOf(match)),form:input.form})
 }catch{target.textContent='Photo recognition needs the Gym Tracker Mac server. Enter a barcode or food manually.'}
}
function volume(rows){return +sum(rows.filter(x=>!x.sec&&!/assisted/i.test(x.name)),x=>x.r*x.w).toFixed(1)}
function muscle(n){
 if(/squat|leg press|lunges|leg extension/i.test(n))return 'Quads'
 if(/hip thrust|deadlift|leg curl/i.test(n))return 'Posterior chain'
 if(/calf/i.test(n))return 'Calves'
 if(/plank|wheel|extension, foam/i.test(n))return 'Core'
 if(/shoulder|rotation|raise|face pull|rear|slide|band pull/i.test(n))return 'Shoulders'
 if(/curl|triceps|dip|close.grip|pushdown/i.test(n))return 'Arms'
 if(/pull|row/i.test(n))return 'Back'
 return 'Chest'
}
function overview(){
 const days=dates().filter(d=>d<=date.value&&d>=shift(date.value,-6))
 const rows=days.flatMap(d=>records(db[d]).filter(x=>!x.warm))
 const groups=['Chest','Shoulders','Arms','Back','Core','Quads','Posterior chain','Calves']
 const counts=groups.map(n=>rows.filter(x=>muscle(x.name)===n).length)
 function map(back){
 const points=back?[[3,50,24],[6,50,46],[7,27,72],[7,73,72]]:[[0,50,24],[1,22,20],[1,78,20],[2,20,30],[2,80,30],[4,50,35],[5,35,59],[5,65,59]]
 return `<div class="load"><img src="tempo-${back?'back':'body'}.png" alt="${back?'Back':'Front'}">
 ${points.map(([k,x,y])=>counts[k]?`<i title="${groups[k]}" style="left:${x}%;top:${y}%;opacity:${Math.min(1,.35+counts[k]*.08)}">${counts[k]}</i>`:'').join('')}</div>`
 }
 return `<section><small>Last 7 days</small><strong>${days.filter(d=>db[d].finished||records(db[d]).some(x=>!x.warm)).length} gym training days</strong></section>
 <h2>Muscle load</h2><section><div class="maps">${map(false)}${map(true)}</div><small>Estimated primary muscle · gym working sets, last 7 days</small>${groups.map((n,i)=>`<div class="line reading">${n}<b>${counts[i]}</b></div>`).join('')}</section>
 <h2>Training history</h2>${dates().filter(d=>d<=date.value&&entries(db[d]).length).map(d=>btn(`${d} · ${records(db[d]).length} gym · ${db[d].quick.length} home`,`date.value='${d}';page='home';loadDay()`,'item')).join('')}`
}
function strength(i){
 metric=library[i]||'Push-ups';progressTab='Strength';go('history')
}
function strengthView(){
 const data=dates().filter(d=>d<=date.value).map(d=>({d,rows:work(db[d]).filter(x=>x.name===metric)})).filter(x=>x.rows.length)
 const values=data.map(x=>sum(x.rows,r=>r.r))
 const rows=data.flatMap(x=>x.rows)
 const unit=info(metric).unit==='sec'?'sec':'reps'
 return `<select onchange="metric=this.value;render()">${opts(library,metric)}</select><h2>${unit==='sec'?'Seconds':'Reps'} per day</h2>${rows.length?`<section>
 <b>Personal best · ${Math.max(...rows.map(x=>+x.r))} ${unit} in one set</b>
 <p>${volume(rows)} lb total volume</p>
 ${!metric.toLowerCase().includes('assisted')&&rows.some(x=>+x.w)?'<p>Heaviest set · '+Math.max(...rows.map(x=>+x.w))+' lb</p>':''}
 <div class="trend">${values.slice(0,10).reverse().map(v=>`<div style="height:${v/Math.max(...values.slice(0,10))*100}%"></div>`).join('')}</div></section>`:'<section>No working sets yet</section>'}
 ${data.map(({d,rows})=>`<section><b>${d}</b>${rows.map(x=>`<p>${formatSet(x)} · ${x.quick?'Quick':'Workout'} ${x.rir?' · RIR '+x.rir:''}</p>`).join('')}</section>`).join('')}`
}
function progressView(){
 const tabs=['Overview','Strength','Body','Weight','Photos']
 return `<h1>Progress</h1><div class="segments">${tabs.map(t=>btn(t,`progressTab='${t}';render()`,progressTab===t?'checked':'')).join('')}</div>`+
 ({Overview:overview,Strength:strengthView,Photos:photos}[progressTab]||measurementView)()
}
const photoStore=new Promise((resolve,reject)=>{
 const request=indexedDB.open('tempo.photos',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('images')
 request.onsuccess=()=>resolve(request.result)
 request.onerror=()=>reject(request.error)
})
async function photoOp(method,...args){
 const store=await photoStore
 return new Promise((resolve,reject)=>{
 const txn=store.transaction('images','readwrite')
 const request=txn.objectStore('images')[method](...args)
 txn.oncomplete=()=>resolve(request.result)
 txn.onabort=()=>reject(txn.error)
 })
}
function photos(){
 return `<section><label>Progress photo · ${date.value}<input type="file" accept="image/*" onchange="addPhoto(this)"></label><small>Stored on this device. Photos stay outside journal exports.</small></section><div id="compare"></div>`
}
async function addPhoto(input){
 const d=date.value,file=input.files[0]
 if(!file)return
 try{
 if(await photoOp('count',d)&&!confirm('Replace photo for '+d+'?'))return
 await photoOp('put',file,d);showPhotos()
 }catch{alert('Photo could not be saved. Check available storage.')}
}
async function showPhotos(){
 const keys=await photoOp('getAllKeys'),target=document.querySelector('#compare')
 if(!target||!keys.length)return
 target.innerHTML=`<div class="tiles">${[keys[0],keys.at(-1)].map((d,i)=>`<div><select aria-label="Photo ${i+1}" onchange="displayPhoto(this)">${opts(keys,d)}</select><img alt="Progress photo"></div>`).join('')}</div>${btn('Delete selected date’s photo','deletePhoto()','wide')}`
 target.querySelectorAll('select').forEach(displayPhoto)
}
async function displayPhoto(select){
 const d=select.value,file=await photoOp('get',d)
 if(file&&select.value===d){
 const image=select.nextElementSibling,url=URL.createObjectURL(file)
 image.onload=()=>URL.revokeObjectURL(url);image.src=url
 }
}
async function deletePhoto(){
 if(confirm('Delete photo for '+date.value+'?')){await photoOp('delete',date.value);render()}
}
function settings(){
 return `<h1>Settings</h1><section>
 ${btn(prefs.dark?'Use light theme':'Use dark theme','prefs.dark=!prefs.dark;save();render()','wide')}
 ${btn('Rest notifications · '+(prefs.alerts?'On':'Off'),'notifications()','wide')}
 ${btn('Keep screen awake · '+(prefs.awake===false?'Off':'On'),'prefs.awake=prefs.awake===false;save();render()','wide')}
 <h2>Daily goals</h2><form onsubmit="saveGoals(event)">${Object.entries(prefs.targets).map(([k,v],i)=>`<label>${['Calories','Protein, g','Fat, g','Carbs, g','Water, ml'][i]}<input type="number" min="1" required name="${k}" value="${v}"></label>`).join('')}<button class="primary">Save goals</button></form></section>
 <section><h2>Journal</h2><small>Local daily snapshot · ${localStorage.getItem('tempo.snapshot.date')||'pending'}</small>
 ${btn('Export backup','exportData()','wide')}
 ${localStorage.getItem('tempo.snapshot')?btn('Restore daily snapshot',"restore(localStorage.getItem('tempo.snapshot'))",'wide'):''}
 <label>Import Gym Tracker backup<input type="file" accept=".json" onchange="this.files[0]?.text().then(restore)"></label>
 <label>Import Apple Health · export.xml<input type="file" accept=".xml" onchange="importHealth(this.files[0])"></label><small>Imports body weight in kg or lb. Existing entries take priority.</small>
 ${window.showOpenFilePicker?btn('Sync shared backup file','syncFile()','wide'):'<small>Use Export / Import to transfer your journal.</small>'}</section>`
}
async function notifications(){
 if(prefs.alerts)prefs.alerts=false
 else if(window.Notification&&await Notification.requestPermission()==='granted')prefs.alerts=true
 else return alert('Enable notifications in a supported browser.')
 save();render()
}
function saveGoals(e){
 e.preventDefault()
 for(const [k,v] of new FormData(e.target))prefs.targets[k]=+v
 save();go('home')
}
function serialize(){return JSON.stringify({days:db,prefs})}
function exportData(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([serialize()],{type:'application/json'}))
 a.download='gym-tracker-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function parseBackup(raw){
 const data=JSON.parse(raw)
 if(!data.days||!data.prefs||Array.isArray(data.days))throw Error()
 function validate(obj){
  for(const [k,v] of Object.entries(obj)){
   if(['__proto__','constructor','prototype'].includes(k)||/[<>"']/.test(k))throw Error()
   if(v&&typeof v==='object')validate(v)
   else if(typeof v==='string'&&!['title','name','note','original'].includes(k)&&/[<>"]/.test(v))throw Error()
  }
 }
 validate(data)
 if(data.prefs.program&&!Object.hasOwn(PROGRAMS,data.prefs.program))throw Error()
 for(const [d,value] of Object.entries(data.days)){
 if(!/^\d{4}-\d\d-\d\d$/.test(d)||!Array.isArray(value.food))throw Error()
 migrate(value)
 if(!Array.isArray(value.quick)||!Array.isArray(value.archive))throw Error()
 for(const e of [...(value.items||[]),...value.archive])if(!Array.isArray(e.rows)||typeof e.name!=='string')throw Error()
 if(value.quick.some(x=>!library.includes(x.name)))throw Error()
 }
 return data
}
function restore(raw){
 try{
 const data=parseBackup(raw)
 if(!confirm('Replace the current journal with this backup?'))return
 db=data.days;prefs={...defaults,...data.prefs}
 loadDay();save()
 }catch{alert('Invalid Gym Tracker backup.')}
}
async function syncFile(){
 try{
 const [handle]=await showOpenFilePicker({types:[{description:'Gym Tracker backup',accept:{'application/json':['.json']}}]})
 const file=await handle.getFile(),remote=parseBackup(await file.text())
 const merged={...db}
 for(const [d,entry] of Object.entries(remote.days)){
 if(!merged[d]||JSON.stringify(merged[d])!==JSON.stringify(entry)&&confirm('Use the shared entry for '+d+'? Cancel keeps this device’s entry.'))merged[d]=entry
 }
 if(!confirm('Merge and update both journals? Settings stay device-specific.'))return
 if((await handle.getFile()).lastModified!==file.lastModified)throw Error()
 const writer=await handle.createWritable()
 await writer.write(JSON.stringify({...remote,days:merged}));await writer.close()
 db=merged;loadDay();save()
 }catch(e){if(e.name!=='AbortError')alert('Could not sync this file.')}
}
async function importHealth(file){
 if(!file)return
 const found={}
 let tail=''
 for await(const chunk of file.stream().pipeThrough(new TextDecoderStream())){
 const source=tail+chunk
 for(const [tag] of source.matchAll(/<Record\s[^>]*>/g)){
 if(!tag.includes('HKQuantityTypeIdentifierBodyMass"'))continue
 const attr=k=>tag.match(new RegExp(k+'="([^"]+)"'))?.[1]
 const d=attr('startDate')?.slice(0,10),unit=attr('unit'),value=Number(attr('value'))
 if(/^\d{4}-\d\d-\d\d$/.test(d)&&['kg','lb'].includes(unit)&&value>0&&!db[d]?.body?.weight)
 found[d]=+(value*(unit==='lb'?0.45359237:1)).toFixed(1)
 }
 tail=source.slice(source.lastIndexOf('>')+1)
 }
 if(!Object.keys(found).length)return alert('No new weight entries.')
 if(!confirm('Import '+Object.keys(found).length+' weight entries?'))return
 for(const [d,w] of Object.entries(found)){
 const entry=db[d]??=migrate({})
 entry.body??={};entry.body.weight=w
 }
 loadDay();save();progressTab='Weight';go('history')
}
function render(){
 document.body.classList.toggle('night',!!prefs.dark)
 const views={plan,sleep,food,history:progressView,log,summary,quick,program,settings}
 app.innerHTML=page==='home'?home():'<div class="single">'+views[page]()+'</div>'
 if(page==='log'&&document.querySelector('#adjust-label'))targetRow(Math.max(0,day.items[ex].rows.findIndex(x=>!x.done)))
 if(page==='sleep')calcSleep()
 if(page==='history'&&progressTab==='Photos')showPhotos()
 const active=['program','log','summary'].includes(page)?'plan':page==='quick'?'home':page
 document.querySelector('nav').innerHTML=[['home','Home'],['plan','Workout'],['food','Nutrition'],['sleep','Recovery'],['history','Progress']].map(([p,t])=>btn(icon(p)+t,`go('${p}')`,p===active?'active':'')).join('')
}
loadDay()
if('serviceWorker' in navigator&&location.port!=='8137'&&location.protocol!=='file:'){ const hadController=!!navigator.serviceWorker.controller; let reloading=false; navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController&&!reloading){reloading=true;location.reload()}}); navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{}) }
