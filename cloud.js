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
   popup('Cloud account', '<p>Signed in. New nutrition entries are copied automatically to this device. Local journal data stays on the device after sign-out.</p><small id="cloud-account-status" role="status"></small>'+btn('Sync now','movie.close();syncCloudNutrition(true)','primary')+btn('Sign out','cloudSignOut()','wide'));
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
  cloudStatus('Syncing nutrition…');
  const rows=[];
  for(let offset=0;;offset+=500){
   const {data,error}=await client.from('nutrition_logs').select('source_id,log_date,meal,title,kcal,p,c,f,estimated').eq('user_id',uid).order('source_id').range(offset,offset+499);
   if(error)throw error;
   rows.push(...data);if(data.length<500)break;
  }
  if(cloudSession?.user.id!==uid)return;
  if(editingForm()&&!force){cloudStatus('Cloud connected · sync deferred');return;}
  const merged=mergeCloudNutrition(db,rows,date.value,day,today);
  if(merged.changed){
   localStorage.setItem(key,JSON.stringify(merged.next));
   db=merged.next;day=db[date.value]||day;
   if(['home','food','history'].includes(page)&&!editingForm())render();
  }
  cloudStatus(merged.added?'Cloud synced · '+merged.added+' new':'Cloud up to date');
 } catch { cloudStatus('Cloud sync unavailable. Local journal is safe.'); }
 finally { cloudBusy=false; }
}
document.querySelector('#supabase-action').onclick=cloudAccount;
window.addEventListener('online',()=>syncCloudNutrition());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncCloudNutrition();});
setInterval(()=>syncCloudNutrition(),60000);
syncCloudNutrition();
