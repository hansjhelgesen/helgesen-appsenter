/* Isolated, read-only backup reader. Does not run any of the apps' write/sync code. */
const config={
 drift:{name:'Helgesen-Drift',version:'10.14.1',appName:'helgesen-drift-v04',firebase:{apiKey:'AIzaSyDHlGdCrTCEYZKg9Q9lh43lhRaORlHCktA',authDomain:'helgesen-drift.firebaseapp.com',projectId:'helgesen-drift',storageBucket:'helgesen-drift.firebasestorage.app',messagingSenderId:'899809400428',appId:'1:899809400428:web:89c91255e773348bf56a49'}},
 budget:{name:'Helgesen-Privatbudsjett',version:'13.5.1',owner:'wEFhethOXoSoSTkrsMSo9PDQwI92',firebase:{apiKey:'AIzaSyB3_d7VVkQCVbS11uSWIWroY85k1niO6sE',authDomain:'helgesen-privatbudsjett.firebaseapp.com',projectId:'helgesen-privatbudsjett',storageBucket:'helgesen-privatbudsjett.firebasestorage.app',messagingSenderId:'564213839595',appId:'1:564213839595:web:0954ca39198fa79255b0ae'}},
 gift:{name:'Helgesen-Gaveoversikt',version:'13.4.0',owner:'6No2kXrOpBguH6hzxxB1WIpCCQI3',firebase:{apiKey:'AIzaSyBopTqnjjDJjMu2KhCdtjNg4qqDQGVFA1c',authDomain:'helgesen-gaveiversikt.firebaseapp.com',projectId:'helgesen-gaveiversikt',storageBucket:'helgesen-gaveiversikt.firebasestorage.app',messagingSenderId:'10284607939',appId:'1:10284607939:web:fd50d73eab245d2dbd7576'}},
 health:{name:'Helgesen-Helse-og-Trening',version:'10.14.1',owner:'yaOtnuQySaYMcDAauWP6REyTodl1',firebase:{apiKey:'AIzaSyDLJYz8eumcYqsx5QxjNmYg9E8vvURZo2o',authDomain:'helgesen-helse-og-trening.firebaseapp.com',projectId:'helgesen-helse-og-trening',storageBucket:'helgesen-helse-og-trening.firebasestorage.app',messagingSenderId:'235561174348',appId:'1:235561174348:web:2b0a308f30f958f53d3be9'}}
};
const rec=(group,id,data,label)=>({group,id,data,label:String(label||id)});
const names={clients:'Kunder',entries:'Timer',trips:'Kjørebok',projects:'Prosjekter',products:'Produkter',snowGroups:'Brøytegrupper',calendar:'Kalender',delivery_customer:'Leveringskunder',delivery:'Vareleveringer'};
const kinds=Object.keys(names);
const modeSet=['exact','5','15','up15','min15','min15up5'];
const safeId=id=>typeof id==='string'&&id.length>0&&id.length<=1000&&!id.includes('/')&&!['.','..','__proto__','constructor','prototype'].includes(id);
function canonical(v){if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}'}
const same=(a,b)=>a===undefined||b===undefined?a===b:canonical(a)===canonical(b);
function validatePlain(v,depth=0){if(depth>60)throw Error('Ugyldig datastruktur.');if(v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v))return;if(Array.isArray(v)){for(const x of v)validatePlain(x,depth+1);return}if(typeof v!=='object'||Object.getPrototypeOf(v)!==Object.prototype)throw Error('Sikkerhetskopien inneholder en ukjent datatype.');for(const [k,x] of Object.entries(v)){if(['__proto__','constructor','prototype'].includes(k))throw Error('Ugyldig feltnavn.');validatePlain(x,depth+1)}}
function validateRecords(records){const seen=new Set();for(const r of records){const k=JSON.stringify([r.group,r.id]);if(!safeId(r.group)||!safeId(r.id)||seen.has(k)||typeof r.label!=='string'||!r.data||typeof r.data!=='object'||Array.isArray(r.data))throw Error('Ugyldig eller duplisert registrering.');validatePlain(r.data);seen.add(k)}}
async function readLocal(dbName,storeName,key){return new Promise((resolve,reject)=>{let absent=false;const request=indexedDB.open(dbName);request.onupgradeneeded=()=>{absent=true;request.transaction.abort()};request.onerror=()=>absent?resolve(key===undefined?[]:undefined):reject(request.error||Error('Kunne ikke lese lokal lagring.'));request.onsuccess=()=>{const db=request.result;if(!db.objectStoreNames.contains(storeName)){db.close();resolve(key===undefined?[]:undefined);return}try{const t=db.transaction(storeName,'readonly'),s=t.objectStore(storeName),r=key===undefined?s.getAll():s.get(key);t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=t.onabort=()=>{db.close();reject(t.error||Error('Kunne ikke lese lokal lagring.'))}}catch(e){db.close();reject(e)}}})}
async function encode(blob){if(!(blob instanceof Blob))throw Error('Ukjent bildeformat.');const bytes=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));const type=blob.type||'image/jpeg',base64=btoa(s);if(!/^image\/[a-z0-9.+-]+$/i.test(type)||base64.length>100*1024*1024)throw Error('Et bilde kan ikke inkluderes.');return {type,base64}}
function validateGift(v){return v&&Array.isArray(v.people)&&Array.isArray(v.gifts)&&new Set(v.people.map(p=>p.id)).size===v.people.length&&new Set(v.gifts.map(g=>g.id)).size===v.gifts.length&&v.people.every(p=>safeId(p.id)&&typeof p.name==='string'&&p.name.trim()&&['Familie','Venner'].includes(p.group)&&[p.julLimit,p.birthdayLimit].every(n=>n==null||(Number.isSafeInteger(n)&&n>0&&n<=10000000000)))&&v.gifts.every(g=>safeId(g.id)&&v.people.some(p=>p.id===g.person)&&['Jul','Bursdag'].includes(g.occasion)&&Number.isInteger(g.year)&&g.year>=1900&&g.year<=2200&&Number.isSafeInteger(g.amount)&&g.amount>=0&&typeof g.note==='string'&&(g.klarna===undefined||typeof g.klarna==='boolean')&&(g.collected===undefined||typeof g.collected==='boolean'))}
function budgetRecord(id,x){const group=x.recordType==='balanceConfig'?'Budsjettinnstillinger':x.recordType==='balanceTransfer'?'Saldooverføringer':x.recordType==='repeatRule'?'Gjentakelser':'Budsjettposter';let ok=false;switch(group){case 'Budsjettinnstillinger':ok=id==='__balance_config'&&typeof x.enabled==='boolean'&&Number.isInteger(x.day)&&x.day>=1&&x.day<=31;break;case 'Saldooverføringer':ok=typeof x.month==='string'&&Number.isFinite(x.amount);break;case 'Gjentakelser':ok=typeof x.seriesId==='string'&&typeof x.active==='boolean'&&['monthly','yearly'].includes(x.mode)&&typeof x.anchor==='string'&&x.template&&typeof x.template.name==='string'&&Number.isFinite(x.template.planned);break;default:ok=!x.recordType&&typeof x.name==='string'&&typeof x.due==='string'&&['Inntekt','Fast utgift','Variabel utgift','Avsetning'].includes(x.kind)&&Number.isFinite(x.planned)}if(!ok)throw Error('Ukjent budsjettpost.');return rec(group,id,x,x.name||x.template?.name||x.month||'Innstillinger')}
async function driftRecords(db,F,uid){
 const records=[],snap=await F.getDocsFromServer(F.collection(db,'users',uid,'records'));
 for(const s of snap.docs){const x=s.data();if(x.deleted)continue;if(!kinds.includes(x.kind)||!safeId(x.id)||x.value?.id!==x.id||s.id!==x.kind+'_'+x.id)throw Error('Ukjent registrering i Drift.');const v=x.value;records.push(rec(names[x.kind],s.id,{kind:x.kind,id:x.id,value:v},[v.name||v.client||v.title||v.product||v.from||x.id,v.date].filter(Boolean).join(' · ')))}
 const cloud=new Map(records.map(r=>[r.id,r.data.value])),local=await readLocal('helgesen-drift-web','state','main');
 if(local&&(local.syncAccount&&local.syncAccount!==uid||Object.keys(local.syncOutbox||{}).length))throw Error('Åpne Drift og vent på synkronisering.');
 if(local)for(const kind of kinds.slice(0,6))for(const x of local[kind]||[])if(!same(x,cloud.get(kind+'_'+x.id)))throw Error('Drift har lokale endringer som ikke er synkronisert.');
 const deliveries=(await readLocal('helgesen-delivery-test','deliveries')).filter(x=>x.owner===uid);
 for(const x of deliveries)if(x.template?x._customerSync!=='clean'||x._customerDeleted:x._deliverySync!=='clean'||x._deliveryDeleted)throw Error('Åpne Varelevering og vent til Leveranser synkronisert.');
 let images=0;
 for(const x of deliveries)if(!x.template&&x.photos?.length&&cloud.has('delivery_'+x.id)){const photos=await Promise.all(x.photos.map(encode));images+=photos.length;records.push(rec('Leveringsbilder',x.id,{photos},x.name))}
 const sessions=new Set(records.filter(r=>r.data.kind==='entries').map(r=>r.data.value.photoSession).filter(Boolean));
 for(const x of await readLocal('helgesen-local-photos','photos'))if(sessions.has(x.session)){images++;records.push(rec('Arbeidsbilder',x.id,{id:x.id,session:x.session,phase:x.phase||'',at:x.at||0,name:x.name||'',blob:await encode(x.blob)},x.name||'Arbeidsbilde'))}
 const mode=localStorage.getItem('helgesenTimeRoundingV2');if(modeSet.includes(mode))records.push(rec('Lokale innstillinger','timeRounding',{mode},'Tidsavrunding'));
 // Do not imply that local-only data in the separately installed Drift app is present.
 return {records,note:images+' lokale bilder fra Appsenteret. Bilder i den separate Drift-appen kan ikke bekreftes her.'};
}
async function readRecords(kind,db,F,uid){
 if(kind==='drift')return driftRecords(db,F,uid);
 if(kind==='budget'){const s=await F.getDocsFromServer(F.collection(db,'budgetEntries'));return {records:s.docs.map(d=>budgetRecord(d.id,d.data()))}}
 if(kind==='gift'){const s=await F.getDocFromServer(F.doc(db,'users',uid)),v=s.exists()?s.data():{people:[],gifts:[]};if(!validateGift(v))throw Error('Ugyldig gaveregister.');return {records:[...v.people.map(p=>rec('Personer',p.id,p,p.name)),...v.gifts.map(g=>rec('Gaver',g.id,g,(v.people.find(p=>p.id===g.person)?.name||'Gave')+' · '+g.occasion+' '+g.year))]}}
 if(kind==='health'){const [s,p]=await Promise.all([F.getDocsFromServer(F.collection(db,'users',uid,'entries')),F.getDocFromServer(F.doc(db,'users',uid))]);const records=s.docs.map(d=>{const x=d.data();if(typeof x.type!=='string'||!x.type)throw Error('Ukjent helseregistrering.');return rec('Registreringer',d.id,x,[x.name||x.type||'Registrering',x.date].filter(Boolean).join(' · '))});if(p.exists())records.push(rec('Innstillinger','profile',p.data(),'Mål og innstillinger'));return {records}}
 throw Error('Ukjent app.');
}
async function getUser(auth,A){await auth.authStateReady();return auth.currentUser}
function loginError(){const e=Error('Innloggingen er ikke tilgjengelig for sikkerhetskopiering her. Koble til én gang.');e.login=true;return e}
function askLogin(auth,A,c){
 return new Promise(resolve=>{
  const form=document.getElementById('login'),email=document.getElementById('email'),password=document.getElementById('password'),button=document.getElementById('submit'),message=document.getElementById('message');
  document.getElementById('title').textContent='Koble til '+c.name.replace(/^Helgesen-/,'Helgesen ');
  form.hidden=false;
  form.onsubmit=async e=>{
   e.preventDefault();if(button.disabled)return;button.disabled=true;message.textContent='Logger inn …';
   try{
    const result=await A.signInWithEmailAndPassword(auth,email.value.trim(),password.value);
    password.value='';
    if(c.owner&&result.user.uid!==c.owner){message.textContent='Dette er ikke kontoen som tilhører appen. Kontroller e-postadressen.';return}
    form.hidden=true;document.getElementById('title').textContent='Henter sikkerhetskopi …';resolve(result.user);
   }catch(e){password.value='';message.textContent=e.code==='auth/network-request-failed'?'Nettverksfeil. Prøv igjen.':e.code==='auth/too-many-requests'?'For mange forsøk. Vent litt og prøv igjen.':'Innlogging mislyktes. Kontroller e-post og passord.';}
   finally{button.disabled=false}
  };
 });
}
async function prepare(kind,interactive=false){
 const c=config[kind],base='https://www.gstatic.com/firebasejs/'+c.version+'/firebase-';
 const [A,F,P]=await Promise.all([import(base+'auth.js'),import(base+'firestore.js'),import(base+'app.js')]);
 const app=c.appName?P.initializeApp(c.firebase,c.appName):P.initializeApp(c.firebase);
 const auth=A.getAuth(app);let u=await getUser(auth,A);
 if(!u||c.owner&&u.uid!==c.owner){
  if(!interactive)throw loginError();
  u=await askLogin(auth,A,c);
 }
 const {records,note}=await readRecords(kind,F.getFirestore(app),F,u.uid);if(auth.currentUser?.uid!==u.uid)throw Error('Kontoen er endret.');
 validateRecords(records);return {payload:{format:'helgesen-backup',version:1,app:c.name,owner:u.uid,createdAt:new Date().toISOString(),records},note};
}
// Directly opening this URL must not read any data; only an explicit parent request.
if(window.parent!==window){
 window.addEventListener('message',async function start(event){
  if(event.origin!==location.origin||event.source!==window.parent||event.data?.type!=='helgesen-prepare-backup'||!Object.hasOwn(config,event.data.app)||typeof event.data.nonce!=='string')return;
  window.removeEventListener('message',start);const {app,nonce}=event.data;
  try{const {payload,note}=await prepare(app,event.data.interactive===true);parent.postMessage({type:'helgesen-backup-result',app,nonce,payload,note},location.origin)}
  catch(e){parent.postMessage({type:'helgesen-backup-result',app,nonce,error:e.login?e.message:e.code==='permission-denied'?'Databasen avviste tilgang. Kontroller innlogging.':e.message||'Kunne ikke hente data.',login:!!e.login},location.origin)}
 });
 parent.postMessage({type:'helgesen-backup-reader-ready'},location.origin);
}
