// Las ofertas son instantáneas. La partida solo cambia al recuperar un recibo.
const Friends=(()=>{
 const modes={friend:'Solicitud de amistad',trade:'Intercambiar o regalar',duel:'Duelo 1 vs. 1',pair:'Equipos 2 vs. 2',wild1:'Dos contra un salvaje',wild2:'Dos contra dos salvajes'}
 const name=m=>(m.shiny?'✦ ':'')+D[m.id-1][0]+' · Nv. '+m.lv
 function preview(out,inc){
  const {party,bag,money}=advSave
  const next={party:party.slice(),bag:{...bag},money:money-out.cash+inc.cash}
  if(out.cash>money||out.count>(bag[out.item]||0))throw Error('Saldo o cantidad insuficiente.')
  if(out.item)next.bag[out.item]-=out.count
  if(inc.item&&(next.bag[inc.item]+=inc.count)>999)throw Error('No hay espacio en la mochila.')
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
  function loadContacts(uid){
   if(!uid||account===uid)return
   account=uid;contacts.clear()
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
   summary.textContent='Amigos · '+contacts.size
   for(const [uid,n] of contacts){
    const seat=peers.find(([i])=>identities.get(i)===uid)?.[0]
    const row=node(book,'div','','contact63')
    const title=node(row,'div')
    node(title,'b',seat?trainer(seat):n)
    node(title,'small',seat?'En tu sala · J'+seat:'Fuera de esta sala')
    if(seat)button(row,'Invitar',()=>{preferred=seat;address.open=false;paint()})
    const remove=button(row,'Quitar',()=>{
     if(remove.textContent==='Quitar'){remove.textContent='¿Seguro?';return}
     contacts.delete(uid);saveContacts();paint()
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
   node(info,'b',trainer(from));node(info,'small',modes[game.mode])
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
   identities.clear();toast.hidden=true;preferred=0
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
   me=r.id;game=r.game;peers=r.peers.map(p=>[p.id,p.name])
   promptInvite()
   if(game?.mode==='friend'&&game.accepted&&saved!==game.uid){
    const seat=game.ids.find(i=>i!==me),uid=identities.get(seat)
    if(uid){contacts.set(uid,trainer(seat));saved=game.uid;saveContacts()}
   }
   if(game?.phase==='end'&&game.uid===declined&&!busy){declined='';send('dismiss');return}
   $('multi46').classList.toggle('invite52',!!game)
   if(reply)notice=r.warning
   // Keep the local form and target selection while other players make choices.
   const next=JSON.stringify(game?[game.uid,game.phase,game.turn,game.picked.includes(me)&&game.picked.length,
    game.confirmed,game.ordered.includes('J'+me)]:[peers,[...identities]])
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
  function lobby(){
   if(!peers.length){
    const box=node(root,'div','','waiting63')
    badge(box,me)
    node(box,'b','Esperando a tus amigos')
    node(box,'small','Comparte el código de arriba para que entren en tu sala.')
    return
   }
   const options=peers.map(([id,n])=>[id,n==='J'+id?n:n+' · J'+id])
   node(root,'small','2 vs. 1 · Interactuad con el mismo salvaje en menos de 3 segundos.')
   const activities=node(root,'div','','activities63')
   const rows=node(root,'div','','pick63')
   let mode='trade',chosen=peers.some(([i])=>i===preferred)?preferred:peers[0][0]
   const start=button(root,'Enviar invitación',()=>{
    const ids=mode==='pair'?[...rows.querySelectorAll('select')].map(e=>+e.value):[chosen]
    if(new Set(ids).size!==ids.length)throw Error('Elige jugadores distintos.')
    send('invite',{mode,peers:ids,wild:mode.startsWith('wild')?api.wild(+mode.at(-1)).map(fightPick):[]})
   },'action45')
   const titles={trade:'Intercambiar o regalar',duel:'Duelo 1 vs. 1',pair:'Equipos 2 vs. 2',wild2:'2 vs. 2 salvajes'}
   for(const [id,title] of Object.entries(titles)){
    const b=button(activities,title,()=>{mode=id;setup()})
    b.dataset.mode=id
   }
   function setup(){
    rows.replaceChildren()
    for(const b of activities.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
    start.disabled=mode==='pair'&&peers.length<3
    start.textContent=start.disabled?'Se necesitan 4 jugadores':'Enviar invitación'
    if(mode==='pair'){
     for(const [i,label] of ['Aliado','Rival 1','Rival 2'].entries())select(rows,label,options).selectedIndex=i
    }else{
     node(rows,'small',mode==='trade'?'Elige a un amigo':mode==='duel'?'Elige a tu rival':'Elige a tu aliado')
     const roster=node(rows,'div','','roster63')
     for(const [id,n] of peers){
      const b=button(roster,'',()=>{preferred=chosen=id;setup()})
      b.setAttribute('aria-pressed',String(id===chosen));badge(b,id)
      node(b,'span',n);node(b,'small',(contacts.has(identities.get(id))?'★ ':'')+'J'+id)
     }
    }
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
   if(o.item){
    const line=node(card,'div','','offerLine63')
    icon(line,o.item);node(line,'b',STORY_ITEMS[o.item].n+' ×'+o.count)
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
    node(b,'small','Nv. '+m.lv+(m.held?' · ◆':''))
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
   const total=node(root,'div','','total63')
   const sendOffer=button(root,'Presentar oferta',()=>submit(false),'action45')
   function update(){
    count.disabled=max.disabled=!item
    const empty=!chosen&&!item&&!+cash.value
    gift.disabled=!empty
    info.textContent=chosen?name(chosen)+(chosen.held?' · Lleva '+STORY_ITEMS[chosen.held].n:''):'Toca un miembro del equipo para ofrecerlo.'
    total.textContent=(item?STORY_ITEMS[item].n+' ×'+count.value+' · ':'')+'Saldo restante '+money(advSave.money-(+cash.value||0))
    sendOffer.disabled=empty||!count.checkValidity()||!cash.checkValidity()||!!item&&+count.value<1
   }
   function submit(receive){
    const m=receive?null:chosen
    const record=m?Object.fromEntries('id lv xp hp st pp shiny nickname moves learnedMoves ball mt held'.split(' ').map(k=>[k,m[k]])):null
    if(record)record.nickname=cleanNickname(record.nickname)
    const pick={mon:record,item:receive?'':item,count:receive?0:+count.value,cash:receive?0:+cash.value}
    out={...pick,uid:m?.uid}
    send('ready',{pick})
   }
   cash.oninput=count.oninput=update
   items();update()
  }
  function review(){
   const other=game.ids.find(i=>i!==me),inc=game.offers[other]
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
    const duration=event.repeat?220:490
    a.parentElement.animate([{transform:'translateY(0)'},{transform:'translateY(-7px)'},{transform:'translateY(0)'}],duration*.65)
    function frame(now){
     if(!canvas.isConnected)return
     const t=Math.min(1,(now-start)/duration)
     ctx.clearRect(0,0,canvas.width,canvas.height)
     ctx.save()
     fx34Scene(ctx,t,canvas.width,canvas.height,event,from,to)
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
     node(card,'b',(f.shiny?'✦ ':'')+D[f.id-1][0]+' · Nv. '+f.lv)
     const bar=node(card,'progress');bar.max=f.max;bar.value=f.hp
     bar.style.accentColor=f.hp>f.max*.5?'#26ac77':f.hp>f.max*.2?'#ebae3e':'#ed6856'
     node(card,'small',(f.seat?trainer(f.seat):'Salvaje')+' · '+(f.hp?f.hp+'/'+f.max+' PS '+(f.status||''):'KO'))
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
   const row=node(root,'div','','moves63')
   const attack=move=>send('move',{target:target.value,turn:game.turn,move})
   for(const [n,pp] of Object.entries(mine.moves)){
    const b=button(row,n+' · '+pp+' PP',()=>attack(n))
    b.disabled=!mine.usable.includes(n)
    const v=STORY_MOVE_DEX.get(n)
    if(v){b.title=moveDescription(v);b.style.borderLeft='5px solid '+TC[v.t]}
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
   if(!me)return
   if(!game)lobby()
   else{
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
     button(root,'Volver a la sala',()=>send('dismiss'),'action45')
    }else button(root,game.phase==='battle'?'Abandonar combate':'Cancelar actividad',()=>send('cancel'),'cancel52')
   }
   node(root,'small',notice).id='note52'
  }
  const state=()=>game?.phase==='battle'?'battle':game?'busy':!api.available()?'menu':'field'
  return {paint,clear,locked,update,refresh,state,ping:()=>null,quiet:()=>false}
 }
 return {create,recover}
})()
