// Componentes compartidos por las herramientas de la aventura.
const AlbaUI=(()=>{
 function el(parent,tag,txt,cls=''){
  const o=document.createElement(tag)
  if(txt!=null)o.textContent=txt
  o.className=cls;parent.append(o);return o
 }
 function modal(title){
  const dlg=el(document.body,'dialog','','al70'),head=el(dlg,'header')
  const name=el(head,'h2',title),close=el(head,'button','Cerrar')
  const body=el(dlg,'main'),note=el(dlg,'p','','msg70')
  note.role='status';dlg.setAttribute('aria-label',title)
  const say=t=>note.textContent=t
  function btn(box,label,fn,cls=''){
   const b=el(box,'button',label,cls)
   b.onclick=async()=>{
    try{await fn(b)}catch(e){say(e.message||'No se pudo completar la acción.')}
   }
   return b
  }
  close.onclick=()=>dlg.close()
  dlg.addEventListener('close',()=>dlg.remove())
  dlg.showModal()
  return {dlg,body,head,name,btn,say,el,close}
 }
 return {modal,el}
})()
const Vault=(()=>{
 const last={},timers={},running=new Set(),notes={}
 const enc=new TextEncoder(),dec=new TextDecoder()
 let storage
 function db(){
  return storage??=new Promise((resolve,reject)=>{
   const r=indexedDB.open('alba-vault',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('saves')
   r.onerror=()=>reject(Error('No se puede abrir el historial local.'))
   r.onsuccess=()=>resolve(r.result)
  })
 }
 async function record(key,update){
  const database=await db()
  return new Promise((resolve,reject)=>{
   const t=database.transaction('saves',update?'readwrite':'readonly'),store=t.objectStore('saves')
   const req=store.get(key)
   let value
   req.onsuccess=()=>{value=req.result;if(update){value=update(value);store.put(value,key)}}
   t.oncomplete=()=>resolve(value)
   t.onabort=()=>reject(Error('No se pudo guardar la copia. Comprueba el espacio disponible.'))
  })
 }
 const read=raw=>readAdventureBackup('{"format":"pokevolve-adventure","schema":1,"adventure":'+raw+'}')
 const now=()=>Date.now()
 const stamp=t=>new Date(t).toLocaleString('es',{dateStyle:'short',timeStyle:'short'})
 function snapshot(slot,raw){
  const a=read(raw)
  if(a.pending52)throw Error('Hay un intercambio pendiente.')
  return record(slot,rows=>[{time:now(),raw},...(rows||[]).filter(r=>r.raw!==raw)].slice(0,6))
 }
 const status=(s,msg)=>{notes[s]=msg;const o=document.getElementById('cloud70-'+s);if(o)o.textContent=msg}
 const link=s=>'alba70-sync-'+s
 const config=s=>JSON.parse(localStorage.getItem(link(s))||'null')
 function disconnect(s){clearTimeout(timers[s]);delete timers[s];localStorage.removeItem(link(s));delete notes[s]}
 function save(s,raw,pending){
  if(pending){clearTimeout(timers[s]);delete timers[s];return}
  try{
   if(!last[s]||now()-last[s]>=180000){
    last[s]=now()
    snapshot(s,raw).catch(()=>{last[s]=0;notes[s]='No se pudo guardar el historial.'})
   }
   if(config(s)&&!timers[s])timers[s]=setTimeout(()=>{
    delete timers[s]
    upload(s).catch(e=>status(s,e.message))
   },12000)
  }catch{last[s]=0}
 }
 const base=bytes=>{let str='';for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(str)}
 const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 const token=()=>base(crypto.getRandomValues(new Uint8Array(32))).replaceAll('+','-').replaceAll('/','_').slice(0,43)
 async function crypt(secret){
  if(!/^[a-zA-Z0-9_-]{43}$/.test(secret))throw Error('Comprueba la clave de 43 caracteres.')
  const bytes=unpack(secret.replaceAll('-','+').replaceAll('_','/')+'=')
  const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
  const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt'])
  return {id,key}
 }
 async function encode(secret,raw){
  const {id,key}=await crypt(secret),iv=crypto.getRandomValues(new Uint8Array(12))
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(raw))
  return {id,body:base(iv)+base(new Uint8Array(cipher))}
 }
 async function decode(secret,body){
  const {key}=await crypt(secret)
  try{return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(body.slice(0,16))},key,unpack(body.slice(16))))}
  catch{throw Error('La copia no es válida o la clave es incorrecta.')}
 }
 const conflict='El archivo cambió en otro dispositivo. Revisa la copia antes de continuar.'
 function local(s){
  const raw=localStorage.getItem(adventureStorageKey(s))
  if(!raw||read(raw).pending52)throw Error('Hace falta una partida válida sin intercambios pendientes.')
  return raw
 }
 async function upload(s,newLink){
  if(running.has(s))throw Error('Ya hay una sincronización en curso.')
  const cfg=newLink||config(s)
  if(!cfg)return
  running.add(s)
  try{
   const raw=local(s),initial=localStorage.getItem(link(s))
   status(s,'Guardando copia…')
   const {id,body}=await encode(cfg.secret,raw)
   const entry={rev:cfg.rev+1,body}
   if(cfg.file){
    const handle=cfg.handle||await record('file'+s)
    const old=await handle.getFile()
    if(old.size>8000000||(!cfg.rev&&old.size))throw Error(conflict)
    if(cfg.rev){
     const existing=JSON.parse(await old.text())
     if(existing.rev!==cfg.rev)throw Error(conflict)
     await decode(cfg.secret,existing.body)
    }
    const stream=await handle.createWritable()
    await stream.write(JSON.stringify(entry));await stream.close()
    if(cfg.handle)await record('file'+s,()=>handle)
   }else await FirebaseParty.vault(id,entry)
   if(initial!==localStorage.getItem(link(s)))return
   localStorage.setItem(link(s),JSON.stringify({secret:cfg.secret,file:!!cfg.file,rev:entry.rev,time:now()}))
   status(s,'Copia cifrada · '+stamp(now())+' · Revisión '+entry.rev)
  }finally{running.delete(s)}
 }
 async function restore(s,raw,cfg){
  const next=read(raw),current=loadAdventure(undefined,s)
  if(next.pending52||current?.pending52||running.has(s))throw Error('Espera a que termine la operación pendiente.')
  if(!confirm('¿Recuperar la partida de '+next.avatar.name+' en la ranura '+s+'? Se sustituirá la partida local.'))return false
  if(current)await snapshot(s,JSON.stringify(current))
  if(cfg?.handle)await record('file'+s,()=>cfg.handle)
  localStorage.setItem(adventureStorageKey(s),JSON.stringify(next))
  disconnect(s)
  if(cfg)localStorage.setItem(link(s),JSON.stringify({secret:cfg.secret,rev:cfg.rev,file:!!cfg.file,time:now()}))
  if(s===adventureSlot)setAdventureSlot(s,next)
  return true
 }
 function open(s,playing=false){
  const {body,el,btn,dlg,say}=AlbaUI.modal('Copias · Ranura '+s)
  const valid=loadAdventure(undefined,s),cfg=config(s)
  const box=el(body,'section')
  el(box,'h3','Sincronización cifrada')
  const line=el(box,'small',notes[s]||(cfg?(cfg.file?'Archivo vinculado':'Nube vinculada')+' · '+stamp(cfg.time):'Solo en este dispositivo'))
  line.id='cloud70-'+s
  el(box,'small','Subida automática al jugar. En otro dispositivo, abre Partidas → Copias y nube y recupera la última revisión antes de jugar. Guarda tu clave en privado. Si la pierdes no podemos recuperarla.')
  const key=el(box,'input')
  key.placeholder='Clave privada de 43 caracteres';key.type='password';key.autocomplete='off';key.spellcheck=false;key.value=cfg?.secret||''
  key.setAttribute('aria-label','Clave privada de sincronización')
  const row=el(box,'div','','pair70')
  btn(row,'Ver clave',b=>{key.type=key.type==='text'?'password':'text';b.textContent=key.type==='text'?'Ocultar':'Ver clave'})
  btn(row,'Copiar clave',async()=>{if(!key.value)throw Error('Crea primero una copia.');await navigator.clipboard.writeText(key.value);say('Clave copiada. No la compartas con otros jugadores.')})
  function refresh(){dlg.close();open(s,playing)}
  if(valid&&!cfg){
   btn(box,'Crear copia en la nube',async()=>{await upload(s,{secret:token(),rev:0});refresh()},'primary70')
   if(window.showSaveFilePicker)btn(box,'Vincular archivo de Drive o OneDrive',async()=>{
    const handle=await showSaveFilePicker({suggestedName:'Alba-'+s+'.alba'})
    await upload(s,{file:true,handle,secret:token(),rev:0});refresh()
   })
  }
  if(cfg){
   btn(box,'Sincronizar ahora',async()=>{if(cfg.file)await (await record('file'+s)).requestPermission({mode:'readwrite'});await upload(s)},'primary70')
   btn(box,'Desvincular este dispositivo',()=>{if(!running.has(s)&&confirm('Guarda la clave privada antes de desvincular. ¿Continuar?')){disconnect(s);refresh()}})
  }
  async function fetchCopy(file){
   const secret=key.value.trim()
   const {id}=await crypt(secret)
   const handle=file?(cfg?.file?await record('file'+s):(await showOpenFilePicker())[0]):null
   if(handle)await handle.requestPermission({mode:'readwrite'})
   const entry=handle?JSON.parse(await (await handle.getFile()).text()):await FirebaseParty.vault(id)
   if(!Number.isSafeInteger(entry?.rev)||!entry.body)throw Error('No se encontró la copia.')
   const raw=await decode(secret,entry.body)
   if(await restore(s,raw,{secret,rev:entry.rev,file,handle})){dlg.close();openAdventureSlots()}
  }
  if(!playing){
   btn(box,'Recuperar de la nube',()=>fetchCopy(false))
   if(window.showOpenFilePicker)btn(box,'Recuperar archivo vinculado',()=>fetchCopy(true))
  }else el(box,'small','Para restaurar, guarda y sal al menú de partidas.')
  const history=el(body,'section')
  el(history,'h3','Historial local · Hasta 6 copias')
  el(history,'small','Se crea una copia al guardar por primera vez y después cada tres minutos de actividad.')
  if(valid)btn(history,'Crear copia local',async()=>{await snapshot(s,local(s));refresh()})
  record(s).then(rows=>{
   for(const row of rows||[]){
    try{
     const a=read(row.raw),label=stamp(row.time)+' · '+a.avatar.name+' · '+a.money+' ₽'
     if(playing)el(history,'small',label)
     else btn(history,'Restaurar · '+label,async()=>{if(await restore(s,row.raw)){dlg.close();openAdventureSlots()}})
    }catch{el(history,'small','Copia dañada · Omitida')}
   }
  }).catch(()=>say('Este navegador no permite el historial local.'))
 }
 return {save,snapshot,open,disconnect,encode,decode}
})()
