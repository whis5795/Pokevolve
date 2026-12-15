// Las ofertas son instantáneas. La partida solo cambia al recuperar un recibo.
const Friends=(()=>{
 const modes={friend:'Solicitud de amistad',trade:'Intercambiar o regalar',duel:'Duelo 1 vs. 1',pair:'Equipos 2 vs. 2',wild1:'Dos contra un salvaje',wild2:'Dos contra dos salvajes'}
 const name=m=>(m.shiny?'✦ ':'')+D[m.id-1][0]+' · Nv. '+m.lv
 function goods73(o){
  const more=o.extra??[]
  if(!Array.isArray(more)||more.length>11||!o.item&&more.length)throw Error('Oferta inválida.')
  const entries=o.item?[[o.item,o.count],...more]:[],seen=new Set()
  for(const p of entries){
   if(!Array.isArray(p)||p.length!==2||typeof p[0]!=='string'||!Object.hasOwn(STORY_ITEMS,p[0])||seen.has(p[0])||!Number.isInteger(p[1])||p[1]<1||p[1]>999)throw Error('Objeto inválido.')
   seen.add(p[0])
  }
  return entries
 }
 function preview(out,inc){
  const {party,bag,money}=advSave
  if(![out,inc].every(o=>Number.isSafeInteger(o?.cash)&&o.cash>=0&&o.cash<=1e9))throw Error('Importe inválido.')
  const next={party:party.slice(),bag:{...bag},money:money-out.cash+inc.cash}
  if(out.cash>money)throw Error('Saldo insuficiente.')
  for(const [o,sign] of [[out,-1],[inc,1]]){
   for(const [key,n] of goods73(o)){
    const v=(next.bag[key]||0)+sign*n
    if(v<0||v>999)throw Error('Revisa la cantidad o el espacio para '+STORY_ITEMS[key].n+'.')
    next.bag[key]=v
   }
  }
  if(out.mon){
   const index=party.findIndex(m=>m.uid===out.uid)
   if(index<0)throw Error('El equipo ha cambiado.')
   next.party.splice(index,1)
  }
  if(inc.mon)next.party.push(inc.mon)
  if(next.party.length>6)throw Error('No hay espacio en tu equipo.')
  if(!next.party.some(m=>makeStoryMon(m).hp>0))throw Error('Necesitas un Pokémon en condiciones de luchar.')
  return next
 }
 let recovering=false
 async function recover(done){
  if(recovering)return
  recovering=true
  const save=advSave, pending=save.pending52
  const dialog=document.createElement('dialog')
  dialog.id='receipt52';dialog.oncancel=e=>e.preventDefault()
  document.body.append(dialog);dialog.showModal()
  async function attempt(){
   dialog.textContent='Comprobando transferencia…'
   try{
    let data
    if(pending.firebase)data={receipt:await FirebaseParty.recover(pending)}
    else{
    const res=await fetch('./party',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({action:'recover',key:pending.key,position:{x:0,y:0}}),signal:AbortSignal.timeout(6000)})
    data=await res.json()
    if(!res.ok||!Object.hasOwn(data,'receipt'))throw Error()
    }
    if(save!==advSave)throw Error()
    const current=JSON.parse(localStorage.getItem(adventureStorageKey()))
    if(current?.pending52?.key!==pending.key){location.reload();return}
    const next={...save,...(data.receipt?preview(pending.out,data.receipt):{})}
    delete next.pending52
    localStorage.setItem(adventureStorageKey(),JSON.stringify(next))
    Object.assign(save,next);delete save.pending52
    ensurePartyIds();dex36Sync()
    persistAdventure()
   }catch{
    dialog.textContent='Vuelve a conectarte al mismo servidor para verificar la transferencia. '
    const retry=document.createElement('button');retry.textContent='Reintentar';retry.onclick=attempt;dialog.append(retry)
    return
   }
   dialog.remove();recovering=false;done()
  }
  attempt()
 }
 function create(api){
  const root=$('friends52')
  const portraits=new Map()
  let game=null,me=0,peers=[],stamp='',busy=false,out=null,notice=''
  const contacts=new Map(),identities=new Map()
  let account='',accepted='',declined='',saved='',preferred=0
  const address=$('enter46').insertAdjacentElement('beforebegin',document.createElement('details'))
  address.id='contacts63'
  const summary=node(address,'summary','Amigos')
  const book=node(address,'div')
  const toast=node($('valley'),'aside')
  toast.id='invite63';toast.hidden=true;toast.setAttribute('aria-live','polite')
  const phrases=['¡Hola! 👋','¡Vamos! 🚲','Gracias 💚','¡Buen combate! ⭐','¿Intercambiamos?','¿Un duelo?','¿Hacemos equipo?','¡Ruta completada!','Necesito curarme','Te espero aquí','Voy de camino','¡Cuidado!','👍','🎉','😄','¡Hasta pronto!']
  let outgoing=null,chatUntil=0,again=0,liveGames=[],frames=[],camera='',lastFrame='',relay=null,remoteTrade=''
  const messages=[],recent=new Map(),online=new Map(),mutedPlayers=new Set()
  const chat=()=>performance.now()<chatUntil?outgoing:null
  function addChat(author,index){
   messages.push(author+' · '+phrases[index])
   if(messages.length>24)messages.shift()
   chatLog()
  }
  function chatLog(){
   const box=$('log71')
   if(!box)return
   box.replaceChildren()
   for(const m of messages)node(box,'div',m)
   if(!messages.length)node(box,'small','Elige una frase o un emoji para conversar.')
   box.scrollTop=box.scrollHeight
  }
  function socialUpdate(r){
   const now=performance.now()
   for(const p of roster){
    const c=p.chat,key=identity(p)
    if(!c||!Number.isInteger(c.index)||!phrases[c.index]||!Number.isSafeInteger(c.id)||recent.get(key)===c.id)continue
    recent.set(key,c.id)
    if(muted||mutedPlayers.has(key))continue
    addChat(p.name,c.index)
    if(api.available()&&!game)api.message(messages.at(-1))
   }
   for(const b of root.querySelectorAll('[data-chat71]'))b.disabled=busy||now<again
   liveGames=Array.isArray(r.live)?r.live.filter(v=>v?.team?.length&&v.team.every(t=>D[t.id-1])):[]
   if(game?.team&&lastFrame!==game.uid+'-'+game.turn+'-'+game.phase){
    if(!lastFrame.startsWith(game.uid+'-'))frames=[]
    lastFrame=game.uid+'-'+game.turn+'-'+game.phase
    frames.push({turn:game.turn,log:game.log.slice(),team:game.team.map(({id,key,side,hp,max,lv})=>({id,key,side,hp,max,lv}))})
    if(frames.length>101)frames.shift()
    if(game.phase==='end'){
     const data=Horizons.data()
     data.replays=[{mode:game.mode,frames,result:game.result,date:new Date().toLocaleDateString('es')},...(data.replays||[])].slice(0,3)
     persistAdventure()
    }
   }
   const box=$('watch71')
   if(box)renderBroadcast(box)
   if(remoteTrade&&!game){
    const target=roster.find(p=>p.account===remoteTrade)
    if(target){preferred=target.id;tab='play';mode='trade';remoteTrade='';stamp=''}
   }
  }
  function board(box,frame){
   box.replaceChildren()
   node(box,'b','Turno '+frame.turn)
   const grid=node(box,'div','','pair70')
   for(const side of [0,1]){
    const col=node(grid,'section')
    for(const m of frame.team.filter(t=>t.side===side)){
     const line=node(col,'div','','watcher71')
     node(line,'b',m.key+' · '+D[m.id-1][0])
     node(line,'small','Nv. '+m.lv+' · '+m.hp+'/'+m.max+' PS')
     const meter=node(line,'progress');meter.value=m.hp/m.max
    }
   }
   node(box,'small',frame.log.join(' · '))
  }
  function renderBroadcast(box){
   const v=liveGames.find(g=>g.uid===camera)||liveGames[0]
   const key=liveGames.map(g=>g.uid+g.turn).join('/')+camera
   if(box.dataset.index===key)return
   box.dataset.index=key;box.replaceChildren()
   if(!v){node(box,'small','No hay combates en directo.');return}
   for(const g of liveGames)button(box,modes[g.mode]+' · '+g.team.map(t=>t.key).join(' / '),()=>{camera=g.uid;renderBroadcast(box)})
   board(node(box,'div'),v)
  }
  function social(){
   button(root,'Barrio de la sala',Village.open,'action45')
   node(root,'b','Chat de la sala')
   const box=node(root,'div','','chat71')
   box.id='log71';box.role='log';chatLog()
   const grid=node(root,'div','','phrases71')
   phrases.forEach((label,index)=>{
    const b=button(grid,label,()=>{
     const now=performance.now()
     if(now<again)return
     again=now+1600;chatUntil=now+10000
     outgoing={id:crypto.getRandomValues(new Uint32Array(1))[0]+1,index}
     addChat('Tú',index);api.flush()
     for(const b of grid.children)b.disabled=true
    })
    b.dataset.chat71=index
   })
   node(root,'b','Espectador · En directo')
   const box2=node(root,'div','','broadcast71')
   box2.id='watch71';renderBroadcast(box2)
   node(root,'b','Repeticiones · Últimos tres combates')
   const replays=Horizons.data().replays||[]
   if(!replays.length)node(root,'small','Cuando termines un combate aparecerá aquí su repetición por turnos.')
   for(const match of replays)button(root,modes[match.mode]+' · '+match.date+' · '+match.result,()=>{
    const ui=AlbaUI.modal('Repetición')
    const view=node(ui.body,'section'),range=node(ui.body,'input')
    Object.assign(range,{type:'range',min:0,max:match.frames.length-1,value:0})
    range.setAttribute('aria-label','Turno')
    const render=()=>board(view,match.frames[+range.value])
    range.oninput=render;render()
    const next=node(ui.body,'div','','pair70')
    ui.btn(next,'Anterior',()=>{range.stepDown();render()})
    ui.btn(next,'Siguiente',()=>{range.stepUp();render()})
    let interval
    const play=ui.btn(ui.body,'Reproducir',()=>{
     if(interval){clearInterval(interval);interval=null;play.textContent='Reproducir';return}
     if(+range.value===+range.max){range.value=0;render()}
     play.textContent='Pausa'
     interval=setInterval(()=>{
      if(+range.value>=+range.max){play.click();return}
      range.stepUp();render()
     },1750)
    })
    ui.dlg.addEventListener('close',()=>clearInterval(interval))
   })
  }
  function admin(){
   node(root,'b',hostId===me?'Administrar sala':'Silenciar jugadores')
   for(const p of roster){
    const row=node(root,'div','','moderate71')
    node(row,'b',p.name+' · J'+p.id)
    const key=identity(p)
    button(row,mutedPlayers.has(key)?'Escuchar':'Silenciar',()=>{if(mutedPlayers.has(key))mutedPlayers.delete(key);else mutedPlayers.add(key);paint()})
    if(me===hostId){
     for(const [label,block] of [['Expulsar',false],['Bloquear',true]])button(row,label,()=>{
      if(confirm('¿'+label+' a '+p.name+' de esta sala?'))send('moderate',{target:p.id,session:p.session,account:p.account,block})
     })
    }
   }
   if(hostId===me)node(root,'small','Bloquear impide volver a esta sala con la misma cuenta o perfil. Al cambiar de anfitrión en Firebase termina el bloqueo.')
  }
  function stopRelay(){
   relay?.close();relay=null;online.clear()
  }
  async function connectFriends(){
   if(!contacts.size||relay||!address.open||!window.POKE_FIREBASE?.databaseURL)return
   let linkRef
   const ticket=relay={close(){}};listContacts()
   try{
    const link=await FirebaseParty.friends([...contacts.keys()],(uid,state)=>{
     if(!contacts.has(uid)||relay!==ticket&&relay!==linkRef)return
     online.set(uid,state);listContacts()
    })
    if(relay!==ticket)return link.close()
    linkRef=link
    relay=link;listContacts()
   }catch{
    if(relay===ticket){relay=null;listContacts();node(book,'small','Presencia remota no disponible. Puedes compartir el código de sala.')}
   }
  }
  address.ontoggle=()=>{if(address.open)listContacts()}
  window.addEventListener('pagehide',stopRelay)
  function loadContacts(uid){
   if(!uid||account===uid)return
   stopRelay();account=uid;contacts.clear()
   try{
    for(const [id,n] of JSON.parse(localStorage.getItem('albaFriends:'+uid)||'[]'))
     if(typeof id==='string'&&typeof n==='string')contacts.set(id,n)
   }catch{}
   listContacts()
  }
  function saveContacts(){
   try{localStorage.setItem('albaFriends:'+account,JSON.stringify([...contacts]))}
   catch{api.message('No se pudo guardar la lista de amigos.')}
   listContacts()
  }
  function listContacts(){
   book.replaceChildren()
   summary.textContent='Amigos · '+contacts.size+(relay?.send?' · En línea':'')
   if(contacts.size){
    const status=button(book,relay?.send?'Desconectar presencia':relay?'Conectando…':'Mostrarme en línea',()=>{
     if(relay){stopRelay();listContacts()}else connectFriends()
    })
    status.disabled=!!relay&&!relay.send
    node(book,'small','Activa la presencia para compartir tu estado con tus amigos y recibir invitaciones hasta que te desconectes.')
   }
   for(const [uid,n] of contacts){
    const seat=peers.find(([i])=>identities.get(i)===uid)?.[0]
    const row=node(book,'div','','contact63')
    const title=node(row,'div')
    node(title,'b',seat?trainer(seat):n)
    const state=online.get(uid)
    node(title,'small',seat?'En tu sala · J'+seat:state?'En línea':relay?.send?'Sin conexión':'Fuera de esta sala')
    if(!seat&&me&&relay?.send){
     for(const [label,trade] of [['Invitar',false],['Intercambio',true]]){const b=button(row,label,async()=>{
      try{
       await relay.send(uid,api.code(),trade)
       if(trade)remoteTrade=uid
       b.textContent='Enviado'
      }catch{b.textContent='Reintentar'}
     })}
    }
    if(!seat&&!me&&state?.code&&!quiet)button(row,state.trade?'Unirme para intercambiar':'Aceptar invitación',()=>{
     if(Math.abs(Date.now()-state.sent)>=180000){state.code='';listContacts();return}
     address.open=false;api.joinCode(state.code)
    })
    if(seat)button(row,'Invitar',()=>{preferred=seat;tab='play';address.open=false;paint()})
    const remove=button(row,'Quitar',()=>{
     if(remove.textContent==='Quitar'){remove.textContent='¿Seguro?';return}
     contacts.delete(uid);stopRelay();saveContacts();paint()
    })
   }
   if(!contacts.size)node(book,'small','Para agregar a alguien, entra en una sala y envíale una solicitud.')
   const available=peers.filter(([i])=>identities.get(i)&&!contacts.has(identities.get(i)))
   if(available.length)node(book,'b','En esta sala')
   for(const [id,n] of available){
    const row=node(book,'div','','contact63')
    badge(row,id);node(row,'b',n+' · J'+id)
    button(row,'+ Agregar',()=>{address.open=false;send('invite',{mode:'friend',peers:[id]})})
   }
  }
  function promptInvite(){
   const pending=!game?.fieldKey&&game?.phase==='invite'&&game.ids[0]!==me&&!game.picked.includes(me)&&accepted!==game.uid
   toast.hidden=!pending||!api.available()||busy
   if(toast.hidden||toast.dataset.key===game.uid)return
   toast.dataset.key=game.uid;toast.replaceChildren()
   const from=game.ids[0],uid=game.uid
   badge(toast,from)
   const info=node(toast,'div')
   node(info,'b',trainer(from));node(info,'small',modes[game.mode]+(game.balanced?' · Nv. 50':''))
   const actions=node(toast,'div')
   button(actions,'Aceptar',()=>{
    if(uid!==game?.uid||!api.available())return
    accepted=uid;toast.hidden=true
    api.openRoom()
    if(game.mode==='friend')send('ready')
   },'action45')
   button(actions,'Cancelar',()=>{
    if(uid!==game?.uid||!api.available())return
    toast.hidden=true;declined=uid;send('cancel')
   })
   if(!reducedFX())toast.animate([{opacity:0,transform:'translateY(-12px)'},{opacity:1,transform:'none'}],190)
  }
  function refresh(){
   if(!account){
    try{loadContacts(localStorage.getItem('albaLastAccount'))}catch{}
   }
   listContacts();promptInvite()
  }
  function clear(){
   messages.length=0;recent.clear();mutedPlayers.clear();outgoing=null;liveGames=[];camera='';remoteTrade=''
   identities.clear();toast.hidden=true;preferred=0
   trail=null;route=[];joined=0;trailHud.hidden=true
   roster=[];received.clear();selection=[];rematch=null;tracking=null;signal=null;signalNext=0;signalUntil=0
   direction.hidden=signalToast.hidden=true;tab='play';lastParty=''
   game=null;me=0;peers=[];stamp='';busy=false;out=null;notice=''
   $('multi46').classList.remove('invite52');paint()
  }
  const locked=()=>busy||!!game?.fieldKey||!!advSave?.pending52||!!game&&(game.picked.includes(me)||game.phase==='end')
  function update(r,reply){
   if(reply)busy=false
   if(r.account&&r.account!==account){
    loadContacts(r.account)
    try{localStorage.setItem('albaLastAccount',account)}catch{}
   }
   identities.clear()
   for(const p of r.peers)if(p.account)identities.set(p.id,p.account)
   portraits.clear()
   for(const p of r.peers)portraits.set(p.id,p.avatar)
   roster=r.peers;hostId=r.hostId
   me=r.id;syncTrail();game=r.game;peers=r.peers.map(p=>[p.id,p.name])
   if(game){
    const key=game.uid+game.phase+game.turn
    if(key!==lastParty||Number.isFinite(game.leftMs))lastDeadline=performance.now()+(game.leftMs??120000)
    lastParty=key
   }
   socialUpdate(r)
   live()
   promptInvite()
   if(game?.mode==='friend'&&game.accepted&&saved!==game.uid){
    const seat=game.ids.find(i=>i!==me),uid=identities.get(seat)
    if(uid){contacts.set(uid,trainer(seat));saved=game.uid;stopRelay();saveContacts()}
   }
   if(game?.phase==='end'&&game.uid===declined&&!busy){declined='';send('dismiss');return}
   $('multi46').classList.toggle('invite52',!!game)
   if(reply)notice=r.warning
   // Keep the local form and target selection while other players make choices.
   const next=JSON.stringify(game?[game.uid,game.phase,game.turn,game.picked.includes(me)&&game.picked.length,
    game.confirmed,game.ordered.includes('J'+me)]:[peers,[...identities],hostId,roster.map(p=>[p.quiet,p.session,p.level,p.state==='busy'||p.state==='battle'])])
   if(stamp!==next||reply){
    stamp=next
    if(game?.phase==='end'&&advSave.pending52)recover(paint)
    else if(!recovering)paint()
    promptInvite()
   }
  }
  function send(op,params={}){
   if(busy||recovering)return
   api.send({op,uid:game?.uid,...params})
   busy=true;notice=''
   root.querySelectorAll('button').forEach(b=>b.disabled=true)
   $('closeRoom46').hidden=true
  }
  function node(parent,tag,text='',cls=''){
   const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.append(n);return n
  }
  function button(parent,label,fn,cls=''){
   const b=node(parent,'button',label,cls)
   b.onclick=()=>{try{fn()}catch(e){$('note52').textContent=e.message}}
   return b
  }
  function select(parent,label,options){
   const field=node(parent,'label',label)
   const el=node(field,'select')
   for(const [value,title] of options)el.add(new Option(title,value))
   return el
  }
  function amount(parent,label,max){
   const input=node(node(parent,'label',label),'input')
   Object.assign(input,{type:'number',min:0,max,value:0,inputMode:'numeric'})
   return input
  }
  function sprite(parent,m,back=false){
   const el=node(parent,'i')
   spr(el,m.id,back,1)
   el.style.backgroundImage='url('+(m.shiny?(back?SHINY_BACK:SHINY_FRONT):(back?MU:FU))+')'
  }
  const trainer=id=>id===me?advSave.avatar.name:peers.find(([seat])=>seat===id)?.[1]||'J'+id
  const money=n=>n.toLocaleString('es-ES')+' ₽'
  function badge(parent,id){
   const avatar=id===me?advSave.avatar:portraits.get(id)
   const frame=node(parent,'span','','trainer63')
   if(!avatar){frame.textContent='J'+id;return}
   const pic=node(frame,'canvas')
   pic.width=pic.height=42
   person(pic.getContext('2d'),avatar,21,38,0,0,1.05)
  }
  function icon(parent,key){
   const box=node(parent,'span','','art63')
   box.innerHTML=itemIconArt(key)
  }
  const signals={here:'Ven aquí',help:'Necesito ayuda',ready:'Todo listo',wait:'Esperadme',goal:'Destino del grupo'}
  const states={field:'Explorando',battle:'En combate',busy:'En actividad',menu:'En menú'}
  let roster=[],hostId=0,mode='duel',balanced=false,quiet=false,muted=false
  let rematch=null,selection=[],signal=null,signalUntil=0,signalNext=0,tracking=null,tab='play'
  let lastParty='',lastDeadline=0
  const received=new Map()
  const ping=()=>performance.now()<signalUntil?signal:null
  const direction=node($('notices54'),'button','','compass69')
  direction.hidden=true
  const signalToast=node($('notices54'),'button','','compass69')
  signalToast.hidden=true
  const text=(el,value)=>{if(el&&el.textContent!==value)el.textContent=value}
  function identity(p){return p.account||p.session||p.id}
  function activeSignal(p){
   const s=p.ping
   return s&&Object.hasOwn(signals,s.kind)&&Number.isSafeInteger(s.n)&&[s.x,s.y].every(x=>Number.isInteger(x)&&Math.abs(x)<=20480)?s:null
  }
  // El anfitrión comparte solo la parada activa. La lista privada se copia al salir de ruta.
  let route=[],trail=null,joined=0
  const trailHud=node($('notices54'),'button','','compass69 route69')
  trailHud.hidden=true
  trailHud.onclick=()=>{if(api.available()){tab='map';api.openRoom()}}
  function validTrail(t){
   return t&&Number.isSafeInteger(t.n)&&t.n>0&&[t.x,t.y].every(v=>Number.isInteger(v)&&Math.abs(v)<=20480)
    &&[t.step,t.total,t.here,t.count].every(Number.isInteger)&&t.step>=1&&t.step<=t.total&&t.total<=8
    &&t.here>=0&&t.here<=t.count&&t.count<=6&&t.count>0&&typeof t.done==='boolean'
  }
  function syncTrail(){
   const prev=trail,wasDone=trail?.done
   if(hostId!==me){
    route=[]
    const t=roster.find(p=>p.id===hostId)?.trail
    trail=validTrail(t)?t:null
    if(trail?.n!==joined)joined=0
    if(trail&&prev?.n!==trail.n&&!muted)api.message('Nueva ruta · Multijugador → Expedición')
   }else if(!route.length){
    trail=null;joined=0
   }else if(!trail.done){
    const party=[advSave.position,...roster.filter(p=>p.joined===joined)]
    const here=party.filter(p=>Math.hypot(p.x-trail.x,p.y-trail.y)<=4).length
    trail.count=party.length;trail.here=here
    if(here>=2&&here===party.length){
     if(trail.step===route.length)trail.done=true
     else Object.assign(trail,route[trail.step],{step:trail.step+1,here:0})
    }
   }
   if(joined&&trail?.done&&!wasDone){
    const data=Horizons.data()
    if(data.groupKey!==joined){data.groupKey=joined;data.group++;persistAdventure()}
    api.message('¡Ruta completada en equipo!')
   }
  }
  function trailClick(){
   if(hostId===me){
    if(trail){route=[];trail=null;joined=0}
    else{
     route=advSave.pins.slice(0,8).map(({x,y})=>({x,y}))
     if(!route.length)return
     joined=crypto.getRandomValues(new Uint32Array(1))[0]+1
     trail={...route[0],step:1,total:route.length,n:joined,here:0,count:1,done:false}
    }
   }else joined=joined?0:trail?.n||0
   live();api.flush()
  }
  function showTrail(){
   const stage=trail?'Parada '+trail.step+'/'+trail.total+' · '+trail.here+'/'+trail.count+' cerca':''
   trailHud.hidden=!joined||!trail||trail.done||!!tracking
   if(!trailHud.hidden)text(trailHud,stage+' · '+api.distance(trail))
   const action=$('trailAction69')
   if(!action)return
   const owner=me===hostId
   action.hidden=!owner&&(!trail||trail.done)
   action.disabled=busy||owner&&!trail&&!advSave.pins?.length
   text(action,owner?(trail?trail.done?'Cerrar ruta':'Cancelar ruta':'Iniciar ruta con mis marcas'):joined?'Salir de la ruta':'Unirme a la ruta')
   text($('trailInfo69'),!trail?(owner?'Se comparten tus marcas del Atlas una a una, empezando por la primera.':'El anfitrión puede proponer una ruta con sus marcas del Atlas.'):
    trail.done?'¡Ruta completada! · '+trail.total+' paradas':stage+' · '+api.distance(trail)+(trail.count<2?' · Esperando compañía':''))
  }
  function trailPanel(parent){
   const box=node(parent,'div','','trail69')
   node(box,'b','Ruta cooperativa')
   node(box,'small').id='trailInfo69'
   node(box,'small','Avanzáis cuando todos los inscritos estáis a 4 casillas o menos. Mínimo dos.')
   button(box,'',trailClick).id='trailAction69'
  }
  function track(p,point){
   tracking={id:p.id,key:identity(p),point}
   api.back()
   refreshGuidance()
  }
  direction.onclick=()=>{tracking=null;direction.hidden=true}
  function refreshGuidance(){
   const p=roster.find(p=>p.id===tracking?.id&&identity(p)===tracking.key)
   if(!p)tracking=null
   direction.hidden=!p
   if(p){
    const point=tracking.point||p
    text(direction,(tracking.point?'Destino de ':'J'+p.id+' · ')+p.name+' · '+api.distance(point)+'  ×')
    direction.title='Dejar de seguir'
   }
   const now=performance.now()
   for(const p of roster){
    const s=activeSignal(p)
    if(!s||received.get(p.id)===s.n)continue
    received.set(p.id,s.n)
    if(muted||mutedPlayers.has(identity(p))||game||!api.available())continue
    signalToast.textContent=p.name+' · '+signals[s.kind]+'  →'
    signalToast.hidden=false
    signalToast.dataset.until=String(now+5800)
    signalToast.onclick=()=>{signalToast.hidden=true;track(p,s)}
   }
   if(now>=Number(signalToast.dataset.until)||!api.available())signalToast.hidden=true
  }
  function sendSignal(kind){
   const now=performance.now()
   if(now<signalNext)return
   const at=kind==='goal'?advSave.pins[0]:advSave.position
   if(!at)return
   signal={kind,n:crypto.getRandomValues(new Uint32Array(1))[0]+1,x:Math.round(at.x),y:Math.round(at.y)}
   signalUntil=now+30000;signalNext=now+2500
   api.flush();live()
  }
  function live(){
   if(!me)return
   refreshGuidance();showTrail()
   if($('room46').hidden)return
   if(game){
    const seconds=Math.max(0,Math.ceil((lastDeadline-performance.now())/1000))
    const clock=$('clock69')
    if(clock){
     clock.classList.toggle('urgent69',seconds<=15)
     text(clock,Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'))
    }
    const pick=game.phase==='battle'?game.ordered.map(k=>+k.slice(1)):game.phase==='review'?game.confirmed:game.picked
    for(const el of root.querySelectorAll('[data-seat]'))el.classList.toggle('done69',pick.includes(+el.dataset.seat))
    return
   }
   for(const p of roster){
    const status=$('peer69-'+p.id)
    if(!status)continue
    const s=activeSignal(p)
    const label=p.quiet?'Invitaciones en pausa':states[p.state]||states.field
    text(status,(s&&!muted?signals[s.kind]:label)+' · '+api.distance(p))
    const mark=$('point69-'+p.id)
    if(mark)mark.hidden=muted||!s
   }
   const sent=$('sent69')
   if(sent)text(sent,ping()?signals[signal.kind]+' · '+Math.ceil((signalUntil-performance.now())/1000)+' s':'Las señales duran 30 segundos.')
   for(const b of root.querySelectorAll('[data-signal]'))b.disabled=busy||performance.now()<signalNext||b.dataset.signal==='goal'&&!advSave.pins?.length
   const info=$('groupProgress69')
   if(info)info.value=AlbaJournal.book().together
  }
  function invitation(box,trade){
   const url=new URL(location.href);url.search=''
   url.hash=new URLSearchParams({sala:api.code(),...(trade?{intercambio:me}:{})})
   const b=button(box,trade?'Enlace de intercambio':'Enlace de sala',async()=>{
    try{
     await navigator.clipboard.writeText(url.href)
     b.textContent='¡Enlace copiado!'
     setTimeout(()=>b.textContent=trade?'Enlace de intercambio':'Enlace de sala',2200)
    }catch{
     const input=box.querySelector('input')||node(box,'input')
     input.readOnly=true;input.value=url.href
     input.setAttribute('aria-label','Enlace para copiar')
     input.focus();input.select()
    }
   })
  }
  function lobby(){
   const tabs=node(root,'div','','tabs69')
   for(const [id,title] of [['play','Actividades'],['map','Expedición'],['social','Social'],['prefs','Ajustes']]){
    const b=button(tabs,title,()=>{tab=id;paint()})
    b.setAttribute('aria-pressed',String(tab===id))
   }
   if(tab==='social'){social();return}
   if(tab==='prefs'){
    const share=node(root,'div','','buttons69')
    invitation(share,false);invitation(share,true)
    node(root,'small','El enlace permite entrar a la sala. Compártelo solo con personas de confianza. Cada intercambio requiere confirmación.')
    const change=(title,setting,fn)=>{
     const b=button(root,title+' · '+(setting?'Sí':'No'),()=>{fn();paint();api.flush()})
     b.setAttribute('aria-pressed',String(setting))
    }
    change('Pausar invitaciones',quiet,()=>quiet=!quiet)
    change('Silenciar señales',muted,()=>{muted=!muted;signalToast.hidden=true})
    admin()
    node(root,'small','Estos ajustes se aplican a tu sesión. El resto del grupo seguirá viendo tu posición y tu personaje.')
    return
   }
   if(!peers.length){
    const box=node(root,'div','','waiting63')
    badge(box,me)
    node(box,'b','Esperando al grupo')
    node(box,'small','Comparte el código con personas de confianza. Quedan cinco plazas.')
    return
   }
   const body=node(root,'div','','lobby69')
   const left=node(body,'div','','column69'),right=node(body,'div','','column69')
   const title=node(left,'b','Jugadores')
   const rows=node(left,'div','','squad69')
   if(tab==='map'){
    for(const p of roster){
     const row=node(rows,'div','','peer69')
     const who=button(row,'',()=>api.locate(p.id))
     playerCard(who,p)
     const actions=node(row,'div','','buttons69')
     button(actions,'Seguir',()=>track(p))
     const mark=button(actions,'Ir a señal',()=>{
      const s=activeSignal(roster.find(q=>q.id===p.id)||{})
      if(s)track(p,s)
     })
     mark.id='point69-'+p.id
    }
    node(left,'small','Toca un nombre para centrar el Atlas. Seguir muestra el rumbo y la distancia.')
    trailPanel(left)
    node(right,'b','Señales rápidas')
    const signalsBox=node(right,'div','','signals69')
    for(const [key,label] of Object.entries(signals)){
     const b=button(signalsBox,label,()=>sendSignal(key))
     b.dataset.signal=key
    }
    node(right,'small').id='sent69'
    if(!advSave.pins?.length)node(right,'small','Marca un punto en el Atlas para compartirlo como destino.')
    node(right,'b','Expedición en compañía')
    const bar=node(right,'progress')
    bar.id='groupProgress69';bar.max=100;bar.setAttribute('aria-label','Distancia recorrida en compañía')
    node(right,'small',Math.floor(AlbaJournal.book().together)+'/100 casillas · Caminad juntos fuera del pueblo a menos de ocho casillas.')
    live();return
   }
   function playerCard(b,p){
    badge(b,p.id)
    const info=node(b,'span')
    node(info,'b',p.name+(contacts.has(identities.get(p.id))?' ★':'')+' · J'+p.id)
    node(info,'small').id='peer69-'+p.id
    node(info,'small',(p.id===hostId?'Anfitrión · ':'')+'Nv. '+(Number.isInteger(p.level)?p.level:'?'))
   }
   const modeBox=node(right,'div','','activities63')
   const titles={duel:'Duelo 1 vs. 1',pair:'Equipos 2 vs. 2',wild1:'2 vs. 1 salvaje',wild2:'2 vs. 2 salvajes',trade:'Intercambiar o regalar'}
   for(const [id,label] of Object.entries(titles)){
    const b=button(modeBox,label,()=>{mode=id;rematch=null;setup()})
    b.dataset.mode=id
   }
   const normalize=button(right,'',()=>{balanced=!balanced;setup()},'level69')
   const help=node(right,'small','','help69')
   const start=button(right,'Enviar invitación',()=>{
    const ids=mode==='pair'?selection:[preferred]
    if(!ids.every(id=>available().some(p=>p.id===id)))throw Error('Revisa los jugadores disponibles.')
    send('invite',{mode,peers:ids,balanced,wild:mode.startsWith('wild')?api.wild(+mode.at(-1)).map(fightPick):[]})
   },'action45')
   function available(){return roster.filter(p=>!p.quiet&&!['busy','battle'].includes(p.state))}
   function setup(){
    const free=available(),team=mode==='pair',pvp=team||mode==='duel'
    if(rematch&&!rematch.every(([id,key])=>roster.some(p=>p.id===id&&identity(p)===key)))rematch=null
    if(rematch){
     const ids=rematch.map(([id])=>id)
     if(team)selection=ids
     else preferred=ids[0]
    }
    if(!rematch&&!free.some(p=>p.id===preferred))preferred=free[0]?.id||0
    if(!rematch)selection=selection.filter(id=>free.some(p=>p.id===id))
    for(const p of free)if(selection.length<3&&!selection.includes(p.id))selection.push(p.id)
    for(const b of modeBox.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
    normalize.hidden=!pvp
    normalize.setAttribute('aria-pressed',String(balanced))
    normalize.textContent=balanced?'✓ Nivel 50 para todos':'Usar nivel 50 para todos'
    rows.replaceChildren()
    title.textContent=team?'Forma los equipos':mode==='trade'?'Elige con quién intercambiar':pvp?'Elige rival':'Elige aliado'
    if(team){
     for(const [i,label] of ['Tu aliado','Rival 1','Rival 2'].entries()){
      const field=select(rows,label,(rematch?roster:free).map(p=>[p.id,p.name+' · J'+p.id+(!free.includes(p)?' · Ocupado':'')]))
      for(const option of field.options)option.disabled=!free.some(p=>p.id===+option.value)
      field.value=String(selection[i]||'')
      field.onchange=()=>{
       rematch=null
      const other=selection.indexOf(+field.value)
       if(other>=0)selection[other]=selection[i]
       selection[i]=+field.value;setup()
      }
     }
    }else for(const p of roster){
     const b=button(rows,'',()=>{rematch=null;preferred=p.id;setup()})
     b.setAttribute('aria-pressed',String(preferred===p.id))
     b.disabled=!free.includes(p);playerCard(b,p)
    }
    const waiting=rematch&&rematch.some(([id])=>!free.some(p=>p.id===id))
    start.disabled=!!waiting||free.length<(team?3:1)
    start.textContent=waiting?'Esperando a los participantes…':start.disabled?(team?'Se necesitan 4 jugadores':'Sin jugadores disponibles'):'Enviar invitación'
    help.textContent=pvp?(balanced?'El combate ajusta el nivel de ambos equipos, incluidas las reservas.':'Combate amistoso con los niveles actuales. Tu equipo no pierde PS ni objetos.'):mode==='trade'?'Revisad las dos ofertas antes de confirmar.':'Combatid juntos sin gastar objetos. Los encuentros de sala son de práctica.'
    live()
   }
   setup()
  }
  function fightPick(m){return {id:m.id,lv:m.lv,shiny:!!m.shiny,moves:storyMoveNames(m),held:m.held||null}}
  function offerCard(parent,title,o,received=false){
   const card=node(parent,'section','','offer63'+(received?' incoming63':''))
   node(card,'b',title)
   if(o.mon){
    const line=node(card,'div','','offerLine63')
    sprite(line,o.mon)
    const info=node(line,'div')
    node(info,'b',name(o.mon))
    if(o.mon.nickname)node(info,'small',o.mon.nickname)
    if(o.mon.held)node(info,'small','Lleva '+STORY_ITEMS[o.mon.held].n)
    node(card,'small',storyMoveNames(o.mon).join(' · '))
   }
   for(const [key,n] of goods73(o)){
    const line=node(card,'div','','offerLine63')
    icon(line,key);node(line,'b',STORY_ITEMS[key].n+' ×'+n)
   }
   if(o.cash)node(card,'div',money(o.cash),'cash63')
   if(!o.item&&!o.cash&&!o.mon)node(card,'small','Nada · Regalo')
  }
  function invite(){
   if(game.mode==='friend'){
    const other=trainer(game.ids.find(i=>i!==me))
    if(game.ids[0]===me)return node(root,'p','Esperando la respuesta de '+other+'…')
    return button(root,'Aceptar a '+other,()=>send('ready'),'action45')
   }
   const trade=game.mode==='trade'
   if(game.wild.length)node(root,'p',game.wild.map(name).join(' + '))
   if(game.picked.includes(me)){
    if(trade&&out)offerCard(root,'Tu oferta',out)
    return node(root,'p','Esperando a los demás · '+game.picked.length+'/'+game.ids.length,'waiting63')
   }
   ensurePartyIds()
   if(!trade){
    const options=advSave.party.flatMap((m,i)=>makeStoryMon(m).hp?[[i,name(m)]]:[])
    if(!options.length)return node(root,'p','Cura a tu equipo antes de combatir.')
    const mon=select(root,'Elige tu Pokémon',options)
    node(root,'p','Combate amistoso con PS y PP completos. Puedes cambiar a otro miembro consciente de tu equipo. Tu partida queda intacta.')
    return button(root,'Listo para luchar',()=>send('ready',{pick:{...fightPick(advSave.party[+mon.value]),reserve:advSave.party.filter((m,i)=>i!==+mon.value&&makeStoryMon(m).hp).map(fightPick)}}),'action45')
   }
   let chosen=null,item=''
   const top=node(root,'div','','line63')
   node(top,'b','Tu oferta')
   const gift=button(top,'Solo recibir',()=>submit(true),'gift63')
   const party=node(root,'div','','team63')
   for(const m of advSave.party){
    const b=button(party,'',()=>{
     chosen=chosen===m?null:m
     for(const el of party.children)el.setAttribute('aria-pressed',String(el===b&&!!chosen))
     update()
    })
    sprite(b,m)
    node(b,'span',(m.shiny?'✦ ':'')+(m.nickname||D[m.id-1][0]))
    node(b,'small',m.protected?'Protegido':'Nv. '+m.lv+(m.held?' · ◆':''))
    if(m.protected){b.disabled=true;b.title='Retira la protección desde el equipo para ofrecerlo.'}
    b.setAttribute('aria-pressed','false')
   }
   const info=node(root,'small','','info63')
   const picker=node(root,'div','','picker63')
   const search=node(picker,'input')
   search.type='search';search.placeholder='Buscar en la mochila';search.setAttribute('aria-label',search.placeholder)
   const list=node(picker,'div','','items63')
   const keys=bagOwnedKeys()
   const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
   function items(){
    list.replaceChildren()
    const query=normalize(search.value.trim())
    for(const key of keys){
     const n=STORY_ITEMS[key].n
     if(!normalize(n).includes(query))continue
     const b=button(list,'',()=>{
      item=item===key?'':key
      count.max=advSave.bag[item]||0;count.value=item?1:0
      for(const el of list.children)el.setAttribute('aria-pressed',String(el===b&&!!item))
      update()
     })
     b.setAttribute('aria-pressed',String(item===key))
     icon(b,key);node(b,'span',n);node(b,'small','×'+advSave.bag[key])
    }
    if(!list.children.length)node(list,'small',keys.length?'Sin coincidencias':'Mochila vacía')
   }
   search.oninput=items
   const values=node(root,'div','','grid52 amounts63')
   const count=amount(values,'Cantidad',0),cash=amount(values,'Monedas',Math.min(1e9,advSave.money))
   const max=button(count.parentElement,'Máx.',()=>{count.value=count.max;update()})
   button(cash.parentElement,'Máx.',()=>{cash.value=cash.max;update()})
   const basket=new Map(),cart=node(root,'div','','buttons69')
   const addItem=button(root,'Añadir objeto a la oferta',()=>{
    basket.set(item,+count.value);item='';count.max=count.value=0;items();update()
   })
   const entries=()=>[...new Map([...basket,...(item?[[item,+count.value]]:[])])]
   const total=node(root,'div','','total63')
   const sendOffer=button(root,'Presentar oferta',()=>submit(false),'action45')
   function update(){
    count.disabled=max.disabled=!item
    cart.replaceChildren()
    for(const [key,n] of basket)button(cart,STORY_ITEMS[key].n+' ×'+n+' ✕',()=>{basket.delete(key);update()})
    const empty=!chosen&&!item&&!basket.size&&!+cash.value
    addItem.disabled=!item||!count.checkValidity()||+count.value<1||entries().length>12
    addItem.textContent=basket.has(item)?'Actualizar cantidad':'Añadir objeto · '+basket.size+'/12'
    gift.disabled=!empty
    info.textContent=chosen?name(chosen)+(chosen.held?' · Lleva '+STORY_ITEMS[chosen.held].n:''):'Toca un miembro del equipo para ofrecerlo.'
    total.textContent=(item?STORY_ITEMS[item].n+' ×'+count.value+' · ':'')+'Saldo restante '+money(advSave.money-(+cash.value||0))
    sendOffer.disabled=empty||entries().length>12||!count.checkValidity()||!cash.checkValidity()||!!item&&+count.value<1
   }
   function submit(receive){
    const m=receive?null:chosen
    if(m?.protected)throw Error('Este Pokémon está protegido.')
    const record=m?Object.fromEntries('id lv xp hp st pp shiny nickname moves learnedMoves ball mt held lineage'.split(' ').map(k=>[k,m[k]])):null
    if(record)record.nickname=cleanNickname(record.nickname)
    const [[key='',n=0]=[],...extra]=receive?[]:entries()
    const pick={mon:record,item:key,count:n,cash:receive?0:+cash.value,...(extra.length?{extra}:{})}
    goods73(pick)
    out={...pick,uid:m?.uid}
    send('ready',{pick})
   }
   cash.oninput=count.oninput=update
   items();update()
  }
  function review(){
   const other=game.ids.find(i=>i!==me),inc=game.offers[other]
   if(!out||!inc)return node(root,'p','Faltan datos de la oferta. Cancela para volver a la sala.')
   const pair=node(root,'div','','offers63')
   offerCard(pair,'Entregas',out)
   offerCard(pair,'Recibes',inc,true)
   let next
   try{next=preview(out,inc)}catch(e){return node(root,'p',e.message,'result52')}
   node(root,'div','Saldo final '+money(next.money)+' · Equipo '+next.party.length+'/6','total63')
   const row=node(root,'div','','grid52 checks63')
   for(const i of [me,other]){
    const ok=game.confirmed.includes(i)
    node(row,'span',(ok?'✓ ':'◷ ')+(i===me?'Tú':trainer(i))+(ok?' · Listo':' · Pendiente'),ok?'done63':'')
   }
   if(game.confirmed.includes(me)||advSave.pending52)return node(root,'p','Esperando a '+trainer(other)+'…')
   button(root,'Confirmar transferencia',()=>{
    preview(out,inc)
    advSave.pending52={key:game.key,out,...(window.POKE_FIREBASE?.databaseURL?{firebase:true,incoming:inc}:{})}
    if(!persistAdventure()){delete advSave.pending52;throw Error('No se pudo guardar.')}
    send('confirm',{key:game.key})
   },'action45')
  }
  let played='',logs=[],logTurn=''
  function effects(cards){
   const key=game.uid+'-'+game.turn
   if(played===key||!game.effects?.length||reducedFX())return
   played=key
   const canvas=node(root,'canvas','','effects53')
   const ctx=canvas.getContext('2d'),queue=game.effects.slice()
   const center=el=>{
    const r=el.parentElement.getBoundingClientRect(),base=root.getBoundingClientRect()
    return {x:r.left-base.left,y:r.top-base.top-24}
   }
   function next(){
    if(!canvas.isConnected)return
    if(!queue.length)return canvas.remove()
    const event=queue.shift(),a=cards[event.s],b=cards[event.target]
    canvas.width=root.clientWidth;canvas.height=root.clientHeight
    if(!a||!b)return next()
    const from=center(a),to=center(b),start=performance.now()
    const duration=event.repeat?160:380
    a.parentElement.animate([{transform:'translateY(0)'},{transform:'translateY(-7px)'},{transform:'translateY(0)'}],duration*.65)
    function frame(now){
     if(!canvas.isConnected)return
     const t=Math.min(1,(now-start)/duration)
     ctx.clearRect(0,0,canvas.width,canvas.height)
     ctx.save()
     fx34Scene(ctx,t,canvas.width,canvas.height,event,from,to)
     Frontier.impact(ctx,t,canvas.width,canvas.height,event,from,to)
     ctx.restore()
     if(t<1)requestAnimationFrame(frame)
     else next()
    }
    requestAnimationFrame(frame)
   }
   requestAnimationFrame(next)
  }
  function battle(){
   const mine=game.team.find(f=>f.seat===me)
   const cards=[],weather={sun:'Sol',rain:'Lluvia',sand:'Tormenta de arena',hail:'Granizo'}
   const top=node(root,'div','','turn63')
   node(top,'b','Turno '+game.turn)
   function showRecord(text){
    details.hidden=!details.hidden&&details.textContent===text
    details.textContent=text
   }
   button(top,'Clima · '+(weather[game.weather]||'Despejado'),()=>showRecord(weather[game.weather]||'Sin efectos de clima.'))
   button(top,'Registro',()=>showRecord(logs.join('\n')||'El combate acaba de empezar.'))
   const details=node(root,'div','','record63');details.hidden=true
   const scene=node(root,'div','','field63')
   scene.classList.toggle('pair65',game.mode==='wild1')
   applyBattleScene(scene,game.biome||api.biome(),game.water)
   for(const side of [1-mine.side,mine.side]){
    const ours=side===mine.side,team=game.team.filter(f=>f.side===side)
    const row=node(scene,'div','',ours?'our63':'their63')
    const platform=node(row,'div','','platform63')
    const meters=node(row,'div','','meters63')
    for(const f of team){
     const card=node(meters,'div','','meter63')
     card.dataset.fighter=f.key
     const head=node(card,'div','','battle-mon-heading')
     node(head,'b',(f.shiny?'✦ ':'')+D[f.id-1][0]+' · Nv. '+f.lv,'battle-mon-name')
     if(f.status||!f.hp)node(head,'span',f.hp?f.status:'KO','battle-mon-status')
     const meta=node(card,'div','','battle-mon-meta')
     node(meta,'span',f.seat?trainer(f.seat):'Salvaje','battle-mon-level')
     node(meta,'span',f.hp+'/'+f.max+' PS','battle-ps-num')
     const hp=node(card,'div','','battle-health')
     node(hp,'span','PS')
     const bar=node(hp,'div','','bar'),fill=node(bar,'i')
     const ratio=Math.max(0,Math.min(1,f.hp/f.max))
     fill.style.width=ratio*100+'%';fill.style.background=ratio>.5?'#48c579':ratio>.2?'#f8c830':'#e84830'
     const types=node(card,'small','')
     for(const type of D[f.id-1].slice(1,3).filter(Boolean)){
      const tag=node(types,'span',TN[type]||type,'tag73')
      tag.style.borderColor=TC[type]||'#ed82d3'
     }
     const ally=game.mode==='wild1'&&ours&&f.seat!==me
     const anchor=ally?node(scene,'div','','ally65'):platform
     const actor=node(anchor,'div','','actor63')
     sprite(actor,f,ours&&!ally)
     const pic=actor.firstChild
     const [l,t,r,b]=battleBounds[ours&&!ally?1:0][f.id-1]||[0,0,64,64]
     const size=ally?46:team.length===2&&game.mode!=='wild1'?44:64
     pic.style.transform='translate('+(-(l+r)/2)+'px,'+(-b)+'px)'
     actor.style.setProperty('--scale',Math.min(2.4,size/Math.max(r-l,b-t,1)))
     if(!f.hp)actor.style.opacity=.32
     cards[game.team.indexOf(f)]=pic
    }
   }
   effects(cards)
   if(logTurn!==game.uid+'-'+game.turn){
    if(!logTurn.startsWith(game.uid+'-'))logs=[]
    logTurn=game.uid+'-'+game.turn
    logs.push('Turno '+game.turn+' · '+game.log.join('  •  '))
   }
   node(root,'div',game.log.join('  •  ')||'¿Qué hará '+D[mine.id-1][0]+'?','log53')
   if(game.phase==='end')return
   if(game.ordered.includes(mine.key))return node(root,'p','Esperando los demás turnos…')
   if(!mine.active)return node(root,'p',mine.hp?'Esperando un cambio…':'Tu aliado sigue en combate.')
   if(mine.reserves.length){
    const row=node(root,'div','','grid52')
    const swap=select(row,mine.required?'Elige sustituto':'Equipo',mine.reserves.map(m=>[m.slot,name(m)+' · '+m.hp+' PS']))
    button(row,'Cambiar',()=>send('move',{turn:game.turn,swap:+swap.value}),'action45')
   }
   if(mine.required)return
   const targets=game.team.filter(f=>f.side!==mine.side&&f.hp)
   const target=select(root,'Objetivo',targets.map(f=>[f.key,(f.seat?trainer(f.seat):f.key)+' · '+name(f)]))
   target.parentElement.hidden=targets.length<=1
   if(targets.length>1){
    const highlight=()=>{
     for(const meter of scene.querySelectorAll('[data-fighter]'))meter.classList.toggle('target69',meter.dataset.fighter===target.value)
    }
    target.onchange=highlight;highlight()
   }
   const row=node(root,'div','','moves63')
   const attack=move=>send('move',{target:target.value,turn:game.turn,move})
   for(const [n,pp] of Object.entries(mine.moves)){
    const b=button(row,'',()=>attack(n))
     const label=node(b,'div','','mv-row')
     node(label,'b',n);node(label,'small',pp+' PP')
    b.disabled=!mine.usable.includes(n)
    const v=STORY_MOVE_DEX.get(n)
    if(v){
     b.title=moveDescription(v);b.style.borderLeft='5px solid '+TC[v.t]
     node(b,'small',[TYPE_LABELS[v.t]||TN[v.t],v.p?'Pot. '+v.p:'Estado',v.a?v.a+'%':''].filter(Boolean).join(' · '))
    }
   }
   if(!mine.usable.length)button(row,'Forcejeo',()=>attack('*'))
  }
  function paint(){
   root.replaceChildren()
   address.hidden=!!game||busy
   toast.hidden=true
   if(!game)listContacts()
   $('room46').classList.toggle('fighting63',!!game?.team)
   root.closest('.panel45').scrollTop=0
   $('room46').classList.toggle('trading63',game?.mode==='trade')
   $('closeRoom46').hidden=locked()
   $('rally46').parentElement.hidden=!!game||busy
   $('room46').classList.toggle('activity69',!!game)
   $('room46').classList.toggle('squad69',!!me&&!game)
   address.hidden=!!game||busy||!window.POKE_FIREBASE?.databaseURL
   if(!me)return
   if(!game)lobby()
   else{
    if(game.phase!=='end'){
     const strip=node(root,'div','','ready69')
     const label=game.phase==='battle'?'Órdenes':game.phase==='review'?'Confirmaciones':'Preparación'
     strip.setAttribute('aria-label',label)
     for(const id of game.ids){
      const seat=node(strip,'span',id===me?'Tú':trainer(id))
      seat.dataset.seat=id
     }
     if(game.balanced)node(strip,'b','Nv. 50')
     const clock=node(strip,'time')
     clock.id='clock69';clock.title='Tiempo restante'
    }
    const split=game.mode==='pair'?2:1
    const teams=game.ids.map((i,j)=>(j===0?'':j===split&&['duel','pair'].includes(game.mode)?' vs. ':' + ')+'J'+i).join('')
    if(game.mode==='trade'){
     const other=game.ids.find(i=>i!==me)
     const line=node(root,'div','','exchange63')
     badge(line,me);node(line,'b',trainer(me));node(line,'span','⇄');node(line,'b',trainer(other));badge(line,other)
     const steps=node(root,'div','','steps63')
     for(const [phase,title] of [['invite','1 · Oferta'],['review','2 · Revisión'],['end','3 · Resultado']])
      node(steps,'span',title,phase===game.phase?'current63':'')
    }else if(!game.team)node(root,'b',modes[game.mode]+' · '+teams)
    if(game.phase==='invite')invite()
    if(game.phase==='review')review()
    if(game.team)battle()
    if(game.phase==='end'){
     node(root,'b',game.result,'result52')
     const actions=node(root,'div','','buttons69')
     if(game.capture&&game.mode==='wild1'&&game.ids.includes(me)){
      Horizons.data()
      const target=game.wild[0],uid=game.uid
      const claimed=()=>advSave.alba70.frontier.captures73?.includes(uid)
      const take=button(actions,'Capturar a '+D[target.id-1][0]+' · 1 Poké Ball',()=>{
       if(game?.uid!==uid||claimed()||!game.capture||!(advSave.bag.ball>0)||!AlbaPC.available())return
       const prev={party:advSave.party.slice(),boxes:advSave.boxes.map(b=>b.slice()),seenSpecies:advSave.seenSpecies,caughtSpecies:advSave.caughtSpecies},history=advSave.alba70.frontier.captures73
       const mon=storyEntry(target.id,target.lv)
       mon.shiny=!!target.party?.[0]?.shiny;mon.ball='ball'
       const dest=AlbaPC.receive(mon)
       advSave.bag.ball--;ensurePartyIds()
       for(const key of ['seenSpecies','caughtSpecies'])advSave[key]=[...new Set([...(advSave[key]||[]),target.id])]
       advSave.alba70.frontier.captures73=[...(advSave.alba70.frontier.captures73||[]).slice(-63),uid]
       if(!persistAdventure()){Object.assign(advSave,prev);advSave.alba70.frontier.captures73=history;advSave.bag.ball++;take.textContent='Error al guardar · Reintentar';return}
       take.textContent='Capturado · '+dest;take.disabled=true
       AlbaJournal.register(game.biome||api.biome(),target.id,true);persistAdventure();refreshQuickItems()
      },'action45')
      take.disabled=claimed()||!(advSave.bag.ball>0)||!AlbaPC.available()
      if(take.disabled)take.textContent=claimed()?'Ya lo capturaste':advSave.bag.ball?'PC llena':'Sin Poké Balls'
      node(root,'small','Cada aliado puede capturar una vez antes de salir.')
     }
     button(actions,'Volver a la sala',()=>send('dismiss'),'action45')
     if(game.team&&['duel','pair'].includes(game.mode))button(actions,'Preparar revancha',()=>{
      mode=game.mode;balanced=!!game.balanced;tab='play'
      const index=game.ids.indexOf(me)
      if(mode==='duel')preferred=game.ids[1-index]
      else selection=[game.ids[index^1],...game.ids.slice(index<2?2:0,index<2?4:2)]
      rematch=(mode==='duel'?[preferred]:selection).map(id=>[id,identity(roster.find(p=>p.id===id)||{})])
      send('dismiss')
     })
    }else if(game.phase==='battle'){
     let until=0
     const abandon=button(root,'Abandonar combate',()=>{
      if(performance.now()<until)return send('cancel')
      until=performance.now()+4000
      abandon.textContent='Confirmar abandono'
      setTimeout(()=>{if(performance.now()>=until)abandon.textContent='Abandonar combate'},4050)
     },'cancel52')
    }else button(root,'Cancelar actividad',()=>send('cancel'),'cancel52')
    live()
   }
   node(root,'small',notice).id='note52'
  }
  const state=()=>game?.phase==='battle'?'battle':game?'busy':!api.available()?'menu':'field'
  return {paint,clear,locked,update,refresh,state,ping,chat,stageTrade(id){preferred=id;mode='trade';tab='play';rematch=null;stamp=''},canResume:()=>!game||game.phase==='battle',routePoint:()=>joined&&!trail?.done?trail:null,routeData:()=>({joined,trail:hostId===me?trail:null}),marker:p=>muted?null:activeSignal(p),quiet:()=>quiet}
 }
 return {create,recover}
})()
