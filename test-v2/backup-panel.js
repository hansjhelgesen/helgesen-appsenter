/* Shared read-only backup panel for Appsenter test. */
(()=>{
'use strict';
const items=[
 {id:'drift',name:'Helgesen Drift',file:'Helgesen-Drift'},
 {id:'budget',name:'Privatbudsjett',file:'Helgesen-Privatbudsjett'},
 {id:'gift',name:'Gaveoversikt',file:'Helgesen-Gaveoversikt'},
 {id:'health',name:'Helse og trening',file:'Helgesen-Helse-og-Trening'}
];
const start=document.getElementById('backupAll');if(!start)return;
const E=(tag,t)=>{const el=document.createElement(tag);if(t!==undefined)el.textContent=t;return el};
let active=null;
function open(){
 if(active)return;
 const d=E('dialog');d.className='backup-dialog';d.setAttribute('aria-labelledby','backupTitle');
 const h=E('h2','Sikkerhetskopier alle apper');h.id='backupTitle';
 const status=E('p','Klargjør fire sikkerhetskopier …');status.className='backup-status';status.setAttribute('role','status');
 const list=E('div');list.className='backup-list';
 const shareAll=E('button','Del alle fire (Mail / Filer)');shareAll.type='button';shareAll.className='backup-primary';shareAll.disabled=true;
 const retry=E('button','Prøv på nytt');retry.type='button';retry.hidden=true;
 const close=E('button','Tilbake');close.type='button';
 const note=E('p','Drift: Kopien inkluderer bare bilder som Appsenteret har tilgang til. Lokale bilder fra den separate Drift-appen må sikres der.');note.className='backup-note';
 d.append(h,status,list,shareAll,retry,note,close);document.body.append(d);
 const state={d,rows:new Map(),files:new Map(),jobs:new Map(),closed:false,sharing:false};active=state;
 const FILE=(p)=>new File([JSON.stringify(p)],p.app+'-sikkerhetskopi-'+p.createdAt.replace(/[:.]/g,'-')+'.json',{type:'application/json'});
 function cleanup(id){const job=state.jobs.get(id);if(job){clearTimeout(job.timer);job.frame.remove();state.jobs.delete(id)}}
 function refresh(){if(state.closed)return;const ready=state.files.size,pending=state.jobs.size,failed=items.length-ready-pending;status.textContent=ready===4?'Alle fire sikkerhetskopiene er klare.':pending?'Klargjør sikkerhetskopier: '+ready+' av 4 klare.':ready+' av 4 klare. Se meldingene nedenfor.';shareAll.disabled=ready!==4||state.sharing;retry.hidden=pending>0||failed<=0;retry.disabled=state.sharing;close.disabled=state.sharing}
 function setRow(id,text,kind,canLogin=false){const x=state.rows.get(id);x.msg.textContent=text;x.row.dataset.state=kind;x.login.hidden=!canLogin;x.download.hidden=kind!=='ready'}
 function run(item,interactive=false){
  if(state.closed||state.jobs.has(item.id)||state.files.has(item.id))return;
  setRow(item.id,interactive?'Koble til med den vanlige innloggingen din.':'Henter fra databasen …','pending');
  const nonce=crypto.randomUUID(),frame=E('iframe');frame.hidden=!interactive;frame.title=interactive?'Innlogging for '+item.name:'Sikkerhetskopileser';
  if(interactive){frame.style.cssText='display:block;width:100%;height:290px;border:0;border-radius:12px;';}else frame.setAttribute('aria-hidden','true');
  const job={frame,nonce,timer:0,started:false,interactive};state.jobs.set(item.id,job);
  frame.src='backup-reader.html?v=3';(interactive?state.rows.get(item.id).row:document.body).append(frame);
  job.timer=setTimeout(()=>{if(state.closed||state.jobs.get(item.id)!==job)return;cleanup(item.id);setRow(item.id,'Tidsavbrudd. Kontroller internett og prøv igjen.','error',interactive);refresh()},interactive?300000:60000);
 }
 function receive(e){
  if(state.closed||e.origin!==location.origin)return;
  const entry=[...state.jobs].find(([,j])=>j.frame.contentWindow===e.source);if(!entry)return;
  const [id,job]=entry,item=items.find(x=>x.id===id),data=e.data;
  if(data?.type==='helgesen-backup-reader-ready'&&!job.started){job.started=true;job.frame.contentWindow.postMessage({type:'helgesen-prepare-backup',app:id,nonce:job.nonce,interactive:job.interactive},location.origin);return}
  if(data?.type!=='helgesen-backup-result'||data.app!==id||data.nonce!==job.nonce)return;
  cleanup(id);
  if(data.error){setRow(id,String(data.error),'error',data.login===true);refresh();return}
  try{const p=data.payload;if(!p||p.format!=='helgesen-backup'||p.version!==1||p.app!==item.file||typeof p.owner!=='string'||!p.owner||!Array.isArray(p.records)||!Number.isFinite(Date.parse(p.createdAt)))throw Error('Ugyldig sikkerhetskopi.');const f=FILE(p);state.files.set(id,f);setRow(id,'Klar · '+p.records.length+' registreringer'+(data.note?'\n'+data.note:''),'ready')}catch(e){setRow(id,e.message,'error')}
  refresh();
 }
 function download(file){const u=URL.createObjectURL(file),a=E('a');a.href=u;a.download=file.name;a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
 async function share(files){
  if(!files.length||state.sharing)return;
  state.sharing=true;refresh();
  try{if(navigator.canShare?.({files})){try{await navigator.share({files,title:'Helgesen – sikkerhetskopier'});status.textContent='Deling avsluttet. Kontroller at filene er lagret eller lagt ved e-post.';return}catch(e){if(e.name==='AbortError'){status.textContent='Deling avbrutt. Filene er fortsatt klare.';return}if(e.name!=='NotAllowedError')throw e}}
  for(const f of files)download(f);status.textContent='Nedlasting startet. Kontroller at alle filene er lagret.'}
  catch(e){status.textContent='Kunne ikke dele: '+e.message+' Bruk Lagre / del ved hver app.'}
  finally{state.sharing=false;shareAll.disabled=state.files.size!==4;retry.disabled=false;close.disabled=false}
 }
 for(const item of items){
  const row=E('section');row.className='backup-row';const name=E('strong',item.name),msg=E('div','Venter …');msg.className='backup-message';const downloadBtn=E('button','Lagre / del');downloadBtn.type='button';downloadBtn.hidden=true;downloadBtn.onclick=()=>void share([state.files.get(item.id)].filter(Boolean));
  const loginBtn=E('button','Koble til sikkerhetskopi');loginBtn.type='button';loginBtn.hidden=true;loginBtn.onclick=()=>{if(state.sharing)return;run(item,true);refresh()};
  row.append(name,msg,downloadBtn,loginBtn);list.append(row);state.rows.set(item.id,{row,msg,login:loginBtn,download:downloadBtn});
 }
 window.addEventListener('message',receive);shareAll.onclick=()=>void share(items.map(x=>state.files.get(x.id)).filter(Boolean));retry.onclick=()=>{for(const item of items)run(item);refresh()};close.onclick=()=>{if(!state.sharing)d.close()};
 d.oncancel=e=>{if(state.sharing)e.preventDefault()};d.onclose=()=>{state.closed=true;for(const id of [...state.jobs.keys()])cleanup(id);state.files.clear();window.removeEventListener('message',receive);d.remove();active=null};
 d.showModal();for(const item of items)run(item);refresh();
}
start.addEventListener('click',open);
})();
