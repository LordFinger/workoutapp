const legacyExercises=[
 ['Band external rotation',2,15,0,60,'ybNV36DoRfY'],
 ['Wide-grip lat pulldown',4,8,120,150,'AOpi-p0cJkc'],
 ['Bent-over dumbbell row',3,10,45,150,'6gvmcqr226U']
]
const alternatives=[
 [['Side-lying dumbbell rotation','D6FJe6rFuY0']],
 [['Machine-assisted pull-up','lgE47t3dr2Q'],['Band-assisted pull-up','B_VkNQS5YLs'],['Single-arm dumbbell row','gfUg6qWohTk']],
 [['T-bar row','SbZycT7Eq58'],['Seated cable row','lJoozxC0Rns']]
]
const choices=legacyExercises.map((e,i)=>[[e[0],e[5]],...alternatives[i]])
const paths={
 home:'M3 10L12 3 21 10V21H15V14H9V21H3Z',
 sleep:'M21 14A9 9 0 1 1 10 3A8 8 0 0 0 21 14Z',
 food:'M4 3V9Q7 14 10 9V3M7 3V21M19 21V3Q13 7 15 13H19',
 history:'M4 4V20H20M7 15L11 11L14 14L20 8M16 8H20V12',
 plan:'M3 9V15M6 6V18M18 6V18M21 9V15M6 12H18',
 log:'M3 9V15M6 6V18M18 6V18M21 9V15M6 12H18'
}
const icon=k=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const btn=(s,a,c='')=>`<button type="button" class="${c}" onclick="${a}">${s}</button>`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const date=document.querySelector('#date'),app=document.querySelector('#app'),movie=document.querySelector('dialog')
const now=new Date();let today=new Date(+now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
date.value=date.max=today
let db={},page='home',ex=0,day,editing=-1
const key='tempo.journal.v1'
function warn(){document.querySelector('#warning').textContent='Storage unavailable. Changes will only last for this session.'}
try{db=JSON.parse(localStorage.getItem(key)||'{}')}catch{warn()}

const dates=()=>Object.keys(db).sort().reverse()
const done=a=>a.filter(x=>x.done)

const total=k=>+day.food.reduce((s,f)=>s+Number(f[k]),0).toFixed(1)
const duration=m=>Math.floor(m/60)+'h '+m%60+'m'
const short=d=>d.slice(8)+'.'+d.slice(5,7)
function sleep(){
 const s=day.sleep||{start:'23:00',end:'07:00',quality:'Good'}
 return `<div class="line"><h1>Recovery</h1>${btn('Import from ChatGPT','chatImport()')}</div><form onsubmit="saveSleep(event)"><section><small>Wake date · ${short(date.value)}</small><h2 id="length"></h2>
 <div class="line">${[['start','Bedtime'],['end','Wake time']].map(([k,t])=>`<label>${t}<input type="time" name="${k}" required value="${s[k]}" oninput="calcSleep()"></label>`).join('')}</div>
 <label>Sleep quality<select name="quality">${['Unrated','Poor','Fair','Good','Great'].map(q=>'<option '+(s.quality===q?'selected':'')+'>'+q+'</option>').join('')}</select></label>
 ${checkIn(s)}<button class="primary">Save check-in</button></section></form>`+dates().filter(d=>d<=date.value&&db[d].sleep).slice(0,7).map(d=>`<section class="line">${short(d)} <b>${duration(db[d].sleep.minutes)}</b>${esc(db[d].sleep.quality)}<small>Energy ${db[d].sleep.energy||"–"}/5</small></section>`).join('')
}
function calcSleep(){
 const f=document.forms[0].elements
 const mins=(1440+(f.end.valueAsNumber-f.start.valueAsNumber)/60000)%1440
 document.querySelector('#length').textContent=mins?duration(mins):'Enter sleep times'
 return mins
}
function saveSleep(e){
 e.preventDefault();const minutes=calcSleep();if(!minutes)return
 day.sleep={...Object.fromEntries(new FormData(e.target)),minutes};save();go('home')
}
function recent(){return dates().flatMap(d=>db[d].food.slice().reverse()).filter((f,i,a)=>a.findIndex(x=>x.title===f.title)===i).slice(0,3)}
// Group the selected day's food log without changing stored entries or sync.
function mealDiary(){
 const fmt=v=>String(Math.round((Number(v)||0)*10)/10)
 const macros=x=>'P '+fmt(x.p)+' g · F '+fmt(x.f)+' g · C '+fmt(x.c)+' g'
 const groups=['Breakfast','Lunch','Dinner','Snack']
 const cards=groups.map(meal=>{
  const rows=day.food.map((x,i)=>({x,i})).filter(({x})=>x.meal===meal)
  if(!rows.length)return ''
  const totals=Object.fromEntries(['kcal','p','f','c'].map(k=>[k,rows.reduce((n,{x})=>n+(Number(x[k])||0),0)]))
  return `<section class="meal-group"><div class="line meal-heading"><b>${meal==='Snack'?'Snacks':meal}</b><b>${fmt(totals.kcal)} kcal</b></div><small class="meal-total">${macros(totals)}</small>
  ${rows.map(({x,i})=>`<button type="button" class="meal-entry" onclick="editing=${i};render();document.querySelector('#meal-editor').scrollIntoView({block:'start'})"><span><b>${esc(x.title)}</b><small>${macros(x)}</small></span><span class="meal-energy">${fmt(x.kcal)} kcal <span aria-hidden="true">›</span></span></button>`).join('')}</section>`
 }).join('')
 return '<h2>Food diary · '+esc(date.value)+'</h2>'+(cards||'<section><small>No meals logged for this date.</small></section>')
}
function food(){
 const f=day.food[editing]||{}
 return `<div class="line"><h1>Nutrition</h1>${btn('Import from ChatGPT','chatImport()')}</div>${foodTools()}<section><strong>${total('kcal')} kcal</strong><small>P ${total('p')} g · F ${total('f')} g · C ${total('c')} g</small></section>
 ${editing<0?mealDiary():''}
 <form id="meal-editor" onsubmit="saveMeal(event)"><section>
 <div class="line"><b>${editing<0?'New meal':'Edit meal'}</b><select name="meal" style="width:130px">${['Breakfast','Lunch','Dinner','Snack'].map(m=>'<option '+(f.meal===m?'selected':'')+'>'+m+'</option>').join('')}</select></div>
 ${portionForm(f)}<label>Food and serving<input name="title" required maxlength="75" placeholder="Omelet, 2 eggs" value="${esc(f.title||'')}"></label>
 <label>Calories per serving<input type="number" inputmode="numeric" name="kcal" step="any" min="0" required value="${f.kcal??''}"></label>
 <div class="line">${['p','f','c'].map((k,i)=>`<label>${['Protein','Fat','Carbs'][i]}, g<input name="${k}" type="number" step="any" min="0" inputmode="decimal" placeholder="0" value="${f[k]??''}"></label>`).join('')}</div>
 <button class="primary">${editing<0?'Add meal':'Save'}</button>
 ${editing>=0?btn('Delete',"if(confirm('Delete entry?')){day.food.splice(editing,1);save();go('food')}",'wide'):''}</section></form>

 ${editing>=0?btn('Cancel edit',"go('food')",'wide')+mealDiary():''}
 ${recent().length&&editing<0?'<h2>Recent meals</h2>'+recent().map((x,i)=>btn(esc(x.title)+' ＋',`fill(${i})`,'item')).join(''):''}`
}
function fill(i){document.forms[0].elements.grams.value="";for(const [k,v] of Object.entries(recent()[i]))if(["title","kcal","p","c","f","grams"].includes(k))document.forms[0].elements[k].value=v;scrollTo(0,0)}
function saveMeal(e){
 e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(!f.title.trim())return
 if(f.favorite){
  prefs.favorites=prefs.favorites.filter(x=>x.title!==f.title)
  prefs.favorites.push({...f})
 }
 if(editing<0)day.food.push(f);else {if(day.food[editing].source_id)f.source_id=day.food[editing].source_id;day.food[editing]=f}
 save();go('food')
}
function readings(id){
 return dates().filter(d=>d<=date.value&&db[d].body?.[id]>0)
  .map(d=>({date:d,value:db[d].body[id]}))
}
function roundedReading(value){return String(+Number(value).toFixed(2))}
function bodyReading(value){return roundedReading(value)+' cm / '+roundedReading(Number(value)/2.54)+' in'}
function syncBodyFields(input,unit){
 const fields=input.form.elements
 fields.sourceUnit.value=unit
 const n=input.valueAsNumber
 const other=unit==='in'?fields.centimeters:fields.inches
 other.value=Number.isFinite(n)&&n>0?String(+(unit==='in'?n*2.54:n/2.54).toFixed(4)):''
}
function saveReading(event,id){
 event.preventDefault()
 const fields=event.target.elements
 const value=id==='weight'?Number(fields.measurement.value):fields.sourceUnit.value==='in'?+(Number(fields.inches.value)*2.54).toFixed(6):Number(fields.centimeters.value)
 if(!Number.isFinite(value)||value<=0||!(id==='weight'||MEASURE_PARTS.some(p=>p.id===id)))return
 day.body??={}
 day.body[id]=value
 save()
 render()
}
function removeReading(d,id){
 if(!confirm('Delete this entry for '+d+'?'))return
 delete db[d].body[id]
 save()
 render()
}
function selectBodyPart(id){
 if(!MEASURE_PARTS.some(p=>p.id===id))return
 measurePart=id
 render()
}
function bodyMap(){
 const side=position=>MEASURE_PARTS.filter(p=>p.side===position).map(p=>{
  const last=readings(p.id)[0]
  return `<button type="button" aria-pressed="${p.id===measurePart}" class="${p.id===measurePart?'checked':''}" onclick="selectBodyPart('${p.id}')">${p.label}<small>${last?bodyReading(last.value):'—'}</small></button>`
 }).join('')

 // Horizontal limits and height in the original 1024 × 1536 illustration.
 const [left,right,y]={
  neck:[457,558,207], shoulders:[300,715,333], chest:[366,646,373],
  arm:[640,728,443], waist:[394,620,520], hips:[363,651,713],
  thigh:[345,491,874], calf:[562,677,1155]
 }[measurePart]||[394,620,520]
 const fig=`<div class="figure"><img src="tempo-body.png" alt="Body measurement guide">
 <span class="tape" style="top:${100*y/1536}%;left:${(left-212)/6}%;width:${(right-left)/6}%"></span></div>`
 return `<section class="map"><div>${side('left')}</div>${fig}<div>${side('right')}</div></section>`
}
function measurementView(){
 const weight=progressTab==='Weight'
 const id=weight?'weight':measurePart
 const unit=weight?'kg':'cm'
 const format=value=>weight?roundedReading(value)+' kg':bodyReading(value)
 const title=weight?'Body weight':(MEASURE_PARTS.find(p=>p.id===measurePart)?.full||'Waist')
 const entries=readings(id)
 const latest=entries[0]
 const currentValue=day.body?.[id]
 let trend=''
 if(entries.length>1){
  const delta=latest.value-entries.at(-1).value
  const points=entries.slice(0,12).reverse()
  const low=Math.min(...points.map(p=>p.value))
  const high=Math.max(...points.map(p=>p.value))
  const coordinates=points.map((p,i)=>[8+i*284/(points.length-1),high===low?40:72-64*(p.value-low)/(high-low)])
  trend=`<section><div class="line"><b>${delta>0?'+':''}${format(delta)} since start</b><small>${entries.length} entries</small></div>
  <svg viewBox="0 0 300 80" role="img" aria-label="${title} trend"><polyline points="${coordinates.join(' ')}" fill="none" stroke="#ff582d" stroke-width="3"/>${coordinates.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="#191919"><title>${points[i].date} · ${format(points[i].value)}</title></circle>`).join('')}</svg>
  <div class="line"><small>${points[0].date}</small><small>${latest.date}</small></div></section>`
 }
 return `${weight?'':bodyMap()}<section><div class="line"><b>${title}</b><small>${latest?'Latest · '+format(latest.value):'No entries yet'}</small></div>
 <form onsubmit="saveReading(event,'${id}')">
 ${weight?`<label for="reading">${title} · ${date.value} · kg</label>
 <div class="line"><input id="reading" name="measurement" type="number" inputmode="decimal" required min="0.1" step="0.1" value="${currentValue??''}" placeholder="${latest?.value??'0.0'}" onfocus="this.select()"><button class="primary measureSave">${currentValue?'Update':'Save'}</button></div>`:`
 <small>${date.value}</small><input type="hidden" name="sourceUnit" value="${currentValue!=null?'cm':'in'}">
 <div class="line measureUnits"><label>Inches (in)<input name="inches" type="number" inputmode="decimal" required min="0.01" step="any" value="${currentValue!=null?roundedReading(currentValue/2.54):''}" placeholder="${latest?roundedReading(latest.value/2.54):'0.0'}" oninput="syncBodyFields(this,'in')" onfocus="this.select()"></label>
 <label>Centimeters (cm)<input name="centimeters" type="number" inputmode="decimal" required min="0.01" step="any" value="${currentValue??''}" placeholder="${latest?roundedReading(latest.value):'0.0'}" oninput="syncBodyFields(this,'cm')" onfocus="this.select()"></label></div>
 <button class="primary">${currentValue?'Update':'Save'}</button>`}</form></section>${trend}
 ${entries.length?'<h2>History</h2>':''}${entries.map(e=>`<section class="line reading">${btn(e.date,"date.value='"+e.date+"';loadDay()")}<b>${format(e.value)}</b><button aria-label="Delete ${e.date}" onclick="removeReading('${e.date}','${id}')">×</button></section>`).join('')}`
}
function chatPrompt(){
 return `Convert my food and sleep notes into a single JSON object for my journal. Return only JSON. Default date ${date.value}, using the wake-up date for sleep. Only include what I reported. For food estimate nutrition per whole portion, use grams for protein, carbs and fat. Ask for missing portions or sleep times if unclear. Use this schema, omitting unused sections. Replace sample values with my data:
{"date":"${date.value}","meals":[{"meal":"Breakfast","title":"Oats, 60 g","kcal":228,"protein":8,"carbs":41,"fat":4}],"sleep":{"start":"23:15","end":"07:20"}}
Meal must be Breakfast, Lunch, Dinner or Snack. Times are 24-hour HH:MM. Optional sleep quality: Poor, Fair, Good, Great. Do not invent a quality rating.`
}
async function copyPrompt(){
 try{await navigator.clipboard.writeText(chatPrompt());document.querySelector('#copy-status').textContent='Copied. Paste into ChatGPT with your notes.'}
 catch{const area=document.querySelector('#chat-text');area.value=chatPrompt();area.select()}
}

// Private GitHub inbox. The read-only token stays in memory for this app session.
const githubInboxRepo = 'LordFinger/workoutapp-data'
let githubInboxToken = ''
function cloudImport(){
 popup('Private GitHub inbox',`<p>Download ChatGPT nutrition for the selected date. Your existing journal stays on this device.</p>
 <form id="cloud-login"><label>GitHub read-only token<input name="token" type="password" autocomplete="off" spellcheck="false" ${githubInboxToken?'placeholder="Session token connected"':'required'}></label>
 <small>Use a fine-grained token limited to workoutapp-data (Contents: read-only). Never paste it into chat.</small>
 <label>Journal date<input name="logDate" type="date" value="${date.value}" max="${today}" required></label>
 <small id="cloud-status" role="status"></small><button class="primary" type="submit">Download and review</button></form>
 ${githubInboxToken?btn('Forget token','githubInboxToken=\'\';cloudImport()','wide'):''}
 ${btn('Back to JSON import','chatImport()','wide')}`)
 document.querySelector('#cloud-login').addEventListener('submit',downloadCloudNutrition)
}
async function downloadCloudNutrition(event){
 event.preventDefault()
 const form=event.currentTarget,status=form.querySelector('#cloud-status'),button=form.querySelector('button')
 const token=form.elements.token.value.trim()||githubInboxToken,d=form.elements.logDate.value
 form.elements.token.value=''
 if(!/^github_pat_[A-Za-z0-9_]+$/.test(token)){status.textContent='Enter a fine-grained GitHub personal access token.';return}
 if(!/^\d{4}-\d\d-\d\d$/.test(d)||d>today||shift(d,0)!==d){status.textContent='Choose a valid journal date.';return}
 button.disabled=true;status.textContent='Connecting securely…'
 try{
  const response=await fetch('https://api.github.com/repos/'+githubInboxRepo+'/contents/nutrition/'+d+'.json?ref=main',{
   method:'GET',cache:'no-store',credentials:'omit',redirect:'error',
   headers:{Accept:'application/vnd.github.raw+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28'}
  })
  if(!form.isConnected||!movie.open)return
  if(response.status===401){githubInboxToken='';status.textContent='Token expired or invalid.';return}
  if(response.status===403||response.status===429){status.textContent='GitHub denied access or rate limited the request. Check token permissions.';return}
  if(response.status===404){status.textContent='No file for this date, or the token lacks access to workoutapp-data.';return}
  if(!response.ok)throw Error('Request failed')
  const raw=await response.json()
  if(raw.date!==d||!Array.isArray(raw.meals))throw Error('Invalid journal file')
  const text=JSON.stringify(raw)
  // Validate before retaining the token and showing the non-destructive review.
  parseChat(text)
  if(!form.isConnected||!movie.open)return
  githubInboxToken=token
  chatImport(text)
  previewImport()
 }catch{
  if(form.isConnected)status.textContent='Could not download the journal. Check your connection and file format.'
 }finally{button.disabled=false}
 }
 
function chatImport(text=''){
 popup('Import from ChatGPT',`<p>Copy the prompt, add your food or sleep notes in ChatGPT, then paste its reply here.</p>
 ${btn('Connect Supabase / sync','cloudAccount()','wide')}${btn('Download from private GitHub','cloudImport()','wide')}${btn('Copy prompt','copyPrompt()','wide')}<small id="copy-status"></small>
 <label>ChatGPT reply<textarea rows="6" id="chat-text" placeholder="Paste JSON here">${esc(text)}</textarea></label>
 <small role="alert" id="import-error"></small>${btn('Review entries','previewImport()','primary')}`)
}
function parseChat(text){
 const raw=JSON.parse(text.trim().replace(/^\x60{3}(?:json)?/i,'').replace(/\x60{3}$/,''))
 const d=raw.date??date.value
 if(typeof d!=='string'||!/^\d{4}-\d\d-\d\d$/.test(d)||d>today||shift(d,0)!==d)throw Error()
 const meals=(raw.meals??[]).map(x=>{
  if(!['Breakfast','Lunch','Dinner','Snack'].includes(x.meal)||typeof x.title!=='string'||!x.title.trim())throw Error()
  const f={meal:x.meal,title:x.title.trim(),kcal:x.kcal,p:x.protein??x.p,c:x.carbs??x.c,f:x.fat??x.f}
  for(const k of ['kcal','p','c','f'])if(!Number.isFinite(f[k])||f[k]<0)throw Error()
  if(typeof x.source_id==='string'&&/^[A-Za-z0-9_-]{1,150}$/.test(x.source_id))f.source_id=x.source_id
  return f
 })
 const existing=db[d]||{}
 let sleep
 if(raw.sleep){
  const {start,end,quality}=raw.sleep
  function mins(t){
   if(typeof t!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))throw Error()
   return Number(t.slice(0,2))*60+Number(t.slice(3))
  }
  const minutes=(mins(end)-mins(start)+1440)%1440
  if(!minutes||quality&&!['Poor','Fair','Good','Great'].includes(quality))throw Error()
  sleep={...existing.sleep,start,end,minutes,quality:quality||existing.sleep?.quality||'Unrated'}
 }
 if(!sleep&&!meals.length)throw Error()
 return {d,meals,sleep}
}
function previewImport(){
 const text=document.querySelector('#chat-text').value
 let parsed
 try{parsed=parseChat(text)}catch{
  document.querySelector('#import-error').textContent='Check the JSON, date, meal values and 24-hour times. Use Copy prompt for the format.'
  return
 }
 const {d,meals,sleep}=parsed,existing=db[d]||{}
 const seen=new Set((existing.food||[]).map(x=>x.meal+'|'+x.title.toLowerCase()))
 const seenIds=new Set((existing.food||[]).map(x=>x.source_id).filter(Boolean))
 const checks=meals.map((x,i)=>{
  const signature=x.meal+'|'+x.title.toLowerCase(),duplicate=seen.has(signature)||(x.source_id&&seenIds.has(x.source_id))
  seen.add(signature)
  if(x.source_id)seenIds.add(x.source_id)
  return `<label class="choice"><input type="checkbox" value="${i}" ${duplicate?'':'checked'}><span>${x.meal} · ${esc(x.title)}<small>${x.kcal} kcal · P ${x.p} · C ${x.c} · F ${x.f}${duplicate?' · possible duplicate':''}</small></span></label>`
 }).join('')
 popup('Review · '+d,checks+(sleep?`<label class="choice"><input type="checkbox" value="sleep" ${existing.sleep?'':'checked'}><span>Sleep · ${sleep.start} – ${sleep.end}<small>${duration(sleep.minutes)} · ${sleep.quality}${existing.sleep?' · replaces saved sleep':''}</small></span></label>`:'')+
 '<button class="primary" id="apply-import">Save selected</button><button class="wide" id="edit-import">Edit reply</button>')
 document.querySelector('#edit-import').onclick=()=>chatImport(text)
 document.querySelector('#apply-import').onclick=()=>{
  const picked=[...movie.querySelectorAll('input:checked')].map(x=>x.value)
  if(!picked.length)return alert('Select an entry to import.')
  const updated=structuredClone(db[d]||migrate({}))
  for(const value of picked){
   if(value==='sleep')updated.sleep=sleep
   else updated.food.push(meals[+value])
  }
  try{
   const next={...db,[d]:updated}
   localStorage.setItem(key,JSON.stringify(next))
   db=next
  }catch{warn();return}
  movie.close();date.value=d;loadDay();go(picked.some(x=>x!=='sleep')?'food':'sleep')
 }
}

// Keep the original Gym Tracker journal intact for rollback.
function readGymTracker(){
 const raw=localStorage.getItem('gymtracker.v1')
 if(!raw||localStorage.getItem('tempo.legacy.imported'))return
 const legacy=JSON.parse(raw)
 const days=structuredClone(db)
 const entry=d=>days[d]??=migrate({})
 const catalog={...SESSIONS,...legacy.sessionEdits}
 const byId=new Map()
 for(const session of Object.values(catalog))for(const e of session.exercises)byId.set(e.id,e)
 for(const [d,log] of Object.entries(legacy.workouts||{})){
  const items=[]
  for(const [id,rows] of Object.entries(log.sets||{})){
   if(!rows.some(r=>r.done||r.lb!==''||r.reps!==''))continue
   const e=byId.get(id)||{name:id,rest:90,reps:10}
   const name=log.swaps?.[id]||e.name
   items.push({name,original:e.name,enabled:true,rest:e.rest,reps:e.reps,sec:e.unit==='sec',alts:e.alts||[],
    rows:rows.map(r=>({r:r.reps,w:r.lb||0,done:!!r.done}))})
  }
  if(!items.length)continue
  const target=entry(d)
  if(target.items)target.archive.push(...items)
  else{
   target.items=items
   target.title=catalog[legacy.sessionOverride?.[d]||legacy.schedule?.[weekday(d)]]?.name||'Gym Tracker'
   target.finished=items.every(e=>e.rows.every(x=>x.done))
  }
 }
 for(const [d,meals] of Object.entries(legacy.food||{})){
  for(const meal of MEALS)for(const x of meals[meal.id]||[]){
   entry(d).food.push({...x,title:x.name,meal:meal.id==='snacks'?'Snack':meal.label})
  }
 }
 for(const {date:d,kg} of legacy.weights||[])(entry(d).body??={}).weight??=kg
 for(const [measurePart,list] of Object.entries(legacy.measures||{})){
  for(const {date:d,cm} of list)(entry(d).body??={})[measurePart]??=cm
 }
 if(!localStorage.getItem(settingsKey)){
  prefs.program=legacy.program||'ul'
  prefs.start=legacy.startDate||today
  prefs.targets={...prefs.targets,...legacy.targets}
  prefs.schedule={[prefs.program]:legacy.schedule}
  prefs.custom=legacy.sessionEdits||{}
  prefs.favorites=(legacy.foods||[]).map(x=>({...x,title:x.name}))
  prefs.videos=legacy.videos||{}
  localStorage.setItem(settingsKey,JSON.stringify(prefs))
 }
 localStorage.setItem(key,JSON.stringify(days))
 db=days
 localStorage.setItem('tempo.legacy.imported','1')
}
