// Private Supabase nutrition inbox. The public key is intentionally browser-safe; RLS controls access.
const CLOUD_URL = 'https://gozravxvayovyqlwqwqf.supabase.co';
const CLOUD_KEY = 'sb_publishable_69kv2GF0DtfbgSvA74LEvg_WK0RVa5_';
let cloudClient, cloudLoading, cloudSession, cloudBusy = false;
function cloudStatus(message) {
 const el = document.querySelector('#supabase-status');
 if (el) el.textContent = message;
 const action = document.querySelector('#supabase-action');
 if (action) action.textContent = cloudSession ? 'Cloud account' : 'Connect cloud';
}
async function cloudConnect() {
 if (cloudClient) return cloudClient;
 if (!cloudLoading) cloudLoading = (async () => {
  if (!window.supabase) await new Promise((resolve,reject) => {
   const script = document.createElement('script');
   script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1';
   script.onload = resolve;
   script.onerror = () => { script.remove(); reject(new Error('SDK unavailable')); };
   document.head.append(script);
  });
  cloudClient = window.supabase.createClient(CLOUD_URL,CLOUD_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:'workoutapp.supabase.session'}});
  cloudClient.auth.onAuthStateChange((event, session) => {
   cloudSession = session;
   cloudStatus(session ? 'Cloud connected' : 'Cloud not connected');
   if (session && ['INITIAL_SESSION','SIGNED_IN'].includes(event)) setTimeout(syncCloudNutrition,0);
  });
  const result = await cloudClient.auth.getSession();
  cloudSession = result.data.session;
  return cloudClient;
 })().catch(err => { cloudLoading = null; cloudClient = null; throw err; });
 return cloudLoading;
}
async function cloudAccount() {
 try {
  await cloudConnect();
  if (cloudSession) {
   const linked=journalEnabled();
   popup('Cloud account', '<p>'+ (linked?'Journal sync is enabled. Photos and settings stay on this device.':'Nutrition inbox is connected. Enable journal sync to share the full journal between devices.')+'</p><small id="cloud-account-status" role="status"></small>'+
    (linked?'':btn('Enable journal sync','enableJournalSync()','primary'))+
    (linked&&journalConflicts.length?btn('Review sync conflicts ('+journalConflicts.length+')','journalConflictDialog()','wide'):'')+
    (localStorage.getItem(journalConflictKey)?btn('Export conflict backups','exportJournalConflicts()','wide'):'')+
    btn('Sync now','movie.close();syncCloudNutrition(true)',linked?'primary':'wide')+btn('Sign out','cloudSignOut()','wide'));
   return;
  }
  popup('Connect Supabase','<form id="supabase-login"><label>Email<input name="email" type="email" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><small id="supabase-login-status" role="status"></small><button class="primary" type="submit">Sign in</button></form><small>Your session is remembered on this device. No GitHub token is needed.</small>');
  document.querySelector('#supabase-login').onsubmit=cloudSignIn;
 } catch { cloudStatus('Cloud unavailable. Try again online.'); }
}
async function cloudSignIn(event) {
 event.preventDefault();
 const form=event.currentTarget, status=form.querySelector('#supabase-login-status'), button=form.querySelector('button');
 const email=form.elements.email.value.trim(), password=form.elements.password.value;
 form.elements.password.value='';button.disabled=true;status.textContent='Signing in…';
 try {
  const {data,error}=await cloudClient.auth.signInWithPassword({email,password});
  if(error||!data.session) throw Error();
  cloudSession=data.session;
  if(form.isConnected && movie.open) movie.close();
  await syncCloudNutrition(true);
 } catch { if(form.isConnected) status.textContent='Sign-in failed. Check your credentials and connection.'; }
 finally { button.disabled=false; }
}
async function cloudSignOut() {
 try {
  const {error}=await cloudClient.auth.signOut({scope:'local'});
  if(error) throw error;
  cloudSession=null;movie.close();cloudStatus('Cloud not connected');
 } catch { const el=document.querySelector('#cloud-account-status');if(el)el.textContent='Could not sign out. Try again online.'; }
}
// Import-only merge: preserve local edits, remember imported IDs (including locally deleted entries).
function mergeCloudNutrition(journal, rows, activeDate, activeDay, maxDate) {
 const next={...journal}; const touched=new Set(); let added=0, changed=false;
 for (const row of rows) {
  const d=row.log_date, id=row.source_id;
  if(typeof d!=='string'||!/^\d{4}-\d\d-\d\d$/.test(d)||d>maxDate||typeof id!=='string'||!id||id.length>150)continue;
  if(!['Breakfast','Lunch','Dinner','Snack'].includes(row.meal)||typeof row.title!=='string'||!row.title.trim())continue;
  const food={source_id:id,meal:row.meal,title:row.title.trim(),kcal:Number(row.kcal),p:Number(row.p),c:Number(row.c),f:Number(row.f),estimated:!!row.estimated};
  if(['kcal','p','c','f'].some(k=>row[k]==null||!Number.isFinite(food[k])||food[k]<0))continue;
  const original=d===activeDate?activeDay:next[d];
  if(!touched.has(d)){next[d]=structuredClone(original||{food:[],quick:[],archive:[]});touched.add(d);}
  const target=next[d];target.food??=[];target.cloudImportedIds??=[];
  if(target.cloudImportedIds.includes(id))continue;
  const match=target.food.find(f=>f.source_id===id);
  if(!match){
   const duplicate=target.food.find(f=>!f.source_id&&f.meal===food.meal&&String(f.title).trim().toLowerCase()===food.title.toLowerCase()&&['kcal','p','c','f'].every(k=>Number(f[k])===food[k]));
   if(duplicate)duplicate.source_id=id;
   else {target.food.push(food);added++;}
  }
  target.cloudImportedIds.push(id);changed=true;
 }
 return {next,added,changed};
}
async function syncCloudNutrition(force=false) {
 if(cloudBusy||document.hidden||!navigator.onLine)return;
 cloudBusy=true;
 try {
  const client=await cloudConnect();
  if(!cloudSession){cloudStatus('Cloud not connected');return;}
  // Do not replace an open edit form or dialog while the user is working.
  const editingForm=()=>movie.open||editing>=0||document.activeElement?.matches('input,select,textarea');
  if(!force&&editingForm())return;
  const uid=cloudSession.user.id;
  if(journalOwner()&&journalOwner()!==uid){cloudStatus('Journal linked to a different account. Sync paused.');return;}
  let syncResult;
  if(journalEnabled()){
   cloudStatus('Syncing journal…');
   syncResult=await syncJournalSections(client,uid);
   if(syncResult.deferred){cloudStatus('Journal sync deferred · finish editing');return;}
  }else cloudStatus('Syncing nutrition…');
  const rows=[];
  for(let offset=0;;offset+=500){
   const {data,error}=await client.from('nutrition_logs').select('source_id,log_date,meal,title,kcal,p,c,f,estimated').eq('user_id',uid).order('source_id').range(offset,offset+499);
   if(error)throw error;
   rows.push(...data);if(data.length<500)break;
  }
  if(cloudSession?.user.id!==uid)return;
  if((editingForm()&&!force)||(journalEnabled()&&journalEditing())){cloudStatus('Cloud connected · sync deferred');return;}
  const merged=mergeCloudNutrition(db,rows,date.value,day,today);
  if(merged.changed){
   localStorage.setItem(key,JSON.stringify(merged.next));
   db=merged.next;day=db[date.value]||day;
   if(['home','food','history'].includes(page)&&!editingForm())render();
  }
  if(journalEnabled()){
   if(merged.changed)syncResult=await syncJournalSections(client,uid);
   cloudStatus(syncResult?.deferred?'Journal sync deferred':syncResult?.conflicts?'Journal sync · '+syncResult.conflicts+' conflict(s)': 'Journal synced · '+new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}));
  }else cloudStatus(merged.added?'Cloud synced · '+merged.added+' new':'Cloud up to date');
 } catch { cloudStatus('Cloud sync unavailable. Local journal is safe.'); }
 finally { cloudBusy=false; }
}
document.querySelector('#supabase-action').onclick=cloudAccount;
window.addEventListener('online',()=>syncCloudNutrition());
window.addEventListener('offline',()=>{if(journalEnabled())cloudStatus('Offline · changes saved on device')});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncCloudNutrition();});
setInterval(()=>syncCloudNutrition(),60000);

// Offline-first journal synchronization. Only explicitly mapped journal fields are transmitted.
const journalOwnerKey='tempo.journal-sync.owner';
const journalBaseKey='tempo.journal-sync.base';
const journalConflictKey='tempo.journal-sync.conflicts';
const journalFields={gym:['items','archive','title','started','finished','finishedAt'],quick:['quick'],food:['food','cloudImportedIds'],water:['water'],sleep:['sleep'],body:['body']};
let journalTimer, journalConflicts=[];
const journalOwner=()=>localStorage.getItem(journalOwnerKey);
const journalEnabled=()=>!!cloudSession&&journalOwner()===cloudSession.user.id;
const journalEditing=()=>movie.open||editing>=0||['plan','log','summary'].includes(page)||document.activeElement?.matches('input,select,textarea');
function journalCanonical(x){
 if(Array.isArray(x))return x.map(journalCanonical);
 if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,journalCanonical(x[k])]));
 return x;
}
const journalEqual=(a,b)=>JSON.stringify(journalCanonical(a))===JSON.stringify(journalCanonical(b));
function journalPayload(entry,section){
 const result={};
 for(const k of journalFields[section]){
  const v=entry?.[k];
  if(v===undefined||v===null||v===false||v===0||(Array.isArray(v)&&!v.length)||(typeof v==='object'&&!Object.keys(v).length))continue;
  result[k]=structuredClone(v);
 }
 return result;
}
function journalWriteLocal(d,s,p){
 const next=structuredClone(db);
 const entry=next[d]??={};
 for(const k of journalFields[s])delete entry[k];
 for(const k of journalFields[s])if(Object.hasOwn(p,k))entry[k]=structuredClone(p[k]);
 migrate(entry);
 localStorage.setItem(key,JSON.stringify(next));
 db=next;day=db[date.value]||migrate({});
}
function journalReadBase(){return JSON.parse(localStorage.getItem(journalBaseKey)||'{}')}
function journalSaveBase(base){localStorage.setItem(journalBaseKey,JSON.stringify(base))}
function journalSafeDate(d){return /^\d{4}-\d\d-\d\d$/.test(d)&&d<=today}
function scheduleJournalSync(pending=false){
 if(!journalEnabled())return;
 if(pending&&!cloudBusy)cloudStatus(navigator.onLine?'Journal changes pending sync':'Offline · changes saved on device');
 clearTimeout(journalTimer);
 journalTimer=setTimeout(()=>{if(journalEnabled())syncCloudNutrition()},1200);
}
function enableJournalSync(){
 if(!cloudSession)return;
 const uid=cloudSession.user.id;
 if(journalOwner()&&journalOwner()!==uid){alert('This device journal is linked to another account. Export a backup before changing accounts.');return;}
 if(!confirm('Sync workouts, home exercises, nutrition, water, recovery, weight and measurements with this cloud account? Photos remain on this device. Existing entries are preserved and conflicting versions require your choice.'))return;
 try{localStorage.setItem(journalOwnerKey,uid);movie.close();syncCloudNutrition(true)}
 catch{cloudStatus('Could not enable journal sync. Local data remains on this device.')}
}
function journalDecision(local,remote,base){
 if(journalEqual(local,remote))return 'same';
 if(!base){
  if(!Object.keys(local).length)return 'pull';
  if(!Object.keys(remote).length)return 'push';
  return 'conflict';
 }
 if(journalEqual(local,base.payload))return 'pull';
 if(journalEqual(remote,base.payload))return 'push';
 return 'conflict';
}
async function journalPush(client,uid,d,s,p,row){
 if(cloudSession?.user.id!==uid||!journalEnabled())return null;
 let result;
 if(row){
  result=await client.from('journal_sections').update({payload:p,revision:row.revision+1,updated_at:new Date().toISOString()}).eq('user_id',uid).eq('log_date',d).eq('section',s).eq('revision',row.revision).select('revision,payload');
 }else{
  result=await client.from('journal_sections').upsert({user_id:uid,log_date:d,section:s,payload:p},{onConflict:'user_id,log_date,section',ignoreDuplicates:true}).select('revision,payload');
 }
 if(result.error)throw result.error;
 return result.data?.[0]||null;
}
async function syncJournalSections(client,uid){
 if(!journalEnabled()||journalEditing())return {deferred:true};
 const base=journalReadBase(),remote=new Map(),conflicts=[];
 for(let offset=0;;offset+=500){
  const {data,error}=await client.from('journal_sections').select('log_date,section,payload,revision').eq('user_id',uid).order('log_date').order('section').range(offset,offset+499);
  if(error)throw error;
  for(const row of data)if(journalSafeDate(row.log_date)&&Object.hasOwn(journalFields,row.section))remote.set(row.log_date+'|'+row.section,row);
  if(data.length<500)break;
 }
 if(!journalEnabled()||cloudSession.user.id!==uid||journalEditing())return {deferred:true};
 const keys=new Set([...remote.keys(),...Object.keys(base)]);
 for(const d of Object.keys(db))if(journalSafeDate(d))for(const s of Object.keys(journalFields))if(Object.keys(journalPayload(db[d],s)).length)keys.add(d+'|'+s);
 let changed=false;
 for(const id of keys){
  if(!journalEnabled()||cloudSession.user.id!==uid||journalEditing()){if(changed&&!journalEditing())render();return {deferred:true};}
  const [d,s]=id.split('|');if(!journalSafeDate(d)||!Object.hasOwn(journalFields,s))continue;
  const local=journalPayload(db[d],s),row=remote.get(id),rp=row?.payload||{};
  const action=journalDecision(local,rp,base[id]);
  if(action==='same'){
   if(row){base[id]={revision:row.revision,payload:rp};journalSaveBase(base)}
   continue;
  }
  if(action==='conflict'){conflicts.push({d,s,local,remote:rp,row});continue}
  if(action==='pull'){
   if(!row){conflicts.push({d,s,local,remote:rp,row});continue}
   journalWriteLocal(d,s,rp);changed=true;
   base[id]={revision:row.revision,payload:rp};journalSaveBase(base);continue;
  }
  const saved=await journalPush(client,uid,d,s,local,row);
  if(!journalEnabled()||cloudSession.user.id!==uid)return {deferred:true};
  if(!saved){conflicts.push({d,s,local,remote:rp,row,stale:true});continue}
  base[id]=saved;journalSaveBase(base);
 }
 journalConflicts=conflicts;
 if(changed&&!journalEditing())render();
 return {conflicts:conflicts.length,changed};
}
function journalConflictDialog(){
 if(!journalEnabled())return;
 popup('Journal sync conflicts', '<p>Both versions are preserved until you choose. Choosing a version saves the other in a local conflict backup.</p>'+journalConflicts.map((c,i)=>'<section><b>'+esc(c.d+' · '+c.s)+'</b><small>Device: '+esc(JSON.stringify(c.local))+'</small><small>Cloud: '+esc(JSON.stringify(c.remote))+'</small>'+ (c.stale?btn('Refresh conflict','movie.close();syncCloudNutrition(true)','wide'):btn('Keep device','resolveJournalConflict('+i+',true)','wide')+btn('Keep cloud','resolveJournalConflict('+i+',false)','wide'))+'</section>').join(''));
}
async function resolveJournalConflict(i,keepLocal){
 const c=journalConflicts[i];if(!c||c.stale||!journalEnabled()||cloudBusy)return;
 if(!confirm('Keep the '+(keepLocal?'device':'cloud')+' version for '+c.d+' / '+c.s+'? The other version will be backed up locally.'))return;
 const uid=cloudSession.user.id,id=c.d+'|'+c.s;
 if(!journalEqual(journalPayload(db[c.d],c.s),c.local)){movie.close();syncCloudNutrition(true);return}
 cloudBusy=true;
 try{
  const {data,error}=await cloudClient.from('journal_sections').select('log_date,section,payload,revision').eq('user_id',uid).eq('log_date',c.d).eq('section',c.s).maybeSingle();
  if(error)throw error;
  if(!journalEnabled()||cloudSession.user.id!==uid||!journalEqual(journalPayload(db[c.d],c.s),c.local)||data?.revision!==c.row?.revision||!journalEqual(data?.payload||{},c.remote))throw Error('Changed');
  const backups=JSON.parse(localStorage.getItem(journalConflictKey)||'[]');
  backups.push({date:c.d,section:c.s,at:new Date().toISOString(),device:c.local,cloud:c.remote});
  localStorage.setItem(journalConflictKey,JSON.stringify(backups));
  const base=journalReadBase();
  if(keepLocal){
   const saved=await journalPush(cloudClient,uid,c.d,c.s,c.local,data);
   if(!saved)throw Error('Changed');base[id]=saved;
  }else{
   if(!data)throw Error('Missing cloud version');
   journalWriteLocal(c.d,c.s,c.remote);base[id]={revision:data.revision,payload:data.payload};
  }
  journalSaveBase(base);movie.close();render();
 }catch{alert('Could not resolve. Both versions remain stored. Refresh and try again.')}
 finally{cloudBusy=false;syncCloudNutrition(true)}
}
function exportJournalConflicts(){
 const data=localStorage.getItem(journalConflictKey)||'[]';
 const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='journal-conflict-backups.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

syncCloudNutrition();
