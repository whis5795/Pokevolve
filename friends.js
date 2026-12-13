// Las ofertas son instantáneas. La partida solo cambia al recuperar un recibo.
const Friends=(()=>{
 const modes={trade:'Intercambiar o regalar',duel:'Duelo 1 vs. 1',pair:'Equipos 2 vs. 2',wild1:'Dos contra un salvaje',wild2:'Dos contra dos salvajes'}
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
  let game=null,me=0,peers=[],stamp='',busy=false,out=null,notice=''
  function clear(){
   game=null;me=0;peers=[];stamp='';busy=false;out=null;notice=''
   $('multi46').classList.remove('invite52');paint()
  }
  const locked=()=>busy||!!advSave?.pending52||!!game&&(game.picked.includes(me)||game.phase==='end')
  function update(r,reply){
   if(reply)busy=false
   if(!game&&r.game&&r.game.ids[0]!==r.id&&!api.visible())api.notify()
   me=r.id;game=r.game;peers=r.peers.map(p=>[p.id,p.name])
   $('multi46').classList.toggle('invite52',!!game)
   if(reply)notice=r.warning
   // Keep the local form and target selection while other players make choices.
   const next=JSON.stringify(game?[game.uid,game.phase,game.turn,game.picked.includes(me)&&game.picked.length,
    game.confirmed.includes(me),game.ordered.includes('J'+me)]:peers)
   if(stamp!==next||reply){
    stamp=next
    if(game?.phase==='end'&&advSave.pending52)recover(paint)
    else if(!recovering)paint()
   }
  }
  function send(op,params={}){
   if(busy||recovering)return
   busy=true;notice=''
   root.querySelectorAll('button').forEach(b=>b.disabled=true)
   $('closeRoom46').hidden=true
   api.send({op,uid:game?.uid,...params})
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
  function lobby(){
   if(!peers.length)return node(root,'p','Comparte el código con tus amigos. Esperando jugadores…')
   const options=peers.map(([id,name])=>[id,name==='J'+id?name:name+' · J'+id])
   const mode=select(root,'Actividad',Object.entries(modes))
   const rows=node(root,'div','', 'grid52')
   function setup(){
    rows.replaceChildren()
    const labels=mode.value==='pair'?['Aliado','Rival 1','Rival 2']:[mode.value==='duel'?'Rival':mode.value==='trade'?'Amigo':'Aliado']
    labels.forEach((label,i)=>select(rows,label,options).selectedIndex=i)
    start.disabled=labels.length>peers.length
    start.textContent=start.disabled?'Se necesitan 4 jugadores':'Enviar invitación'
   }
   const start=button(root,'Enviar invitación',()=>{
    const ids=[...rows.querySelectorAll('select')].map(e=>+e.value)
    if(new Set(ids).size!==ids.length)throw Error('Elige jugadores distintos.')
    const m=mode.value
    send('invite',{mode:m,peers:ids,wild:m.startsWith('wild')?api.wild(+m.at(-1)).map(fightPick):[]})
   },'action45')
   mode.onchange=setup;setup()
  }
  function fightPick(m){return {id:m.id,lv:m.lv,shiny:!!m.shiny,moves:storyMoveNames(m),held:m.held||null}}
  function invite(){
   const trade=game.mode==='trade'
   if(game.wild.length)node(root,'p',game.wild.map(name).join(' + '))
   if(game.picked.includes(me))return node(root,'p','Esperando a los demás · '+game.picked.length+'/'+game.ids.length)
   ensurePartyIds()
   const options=advSave.party.flatMap((m,i)=>trade||makeStoryMon(m).hp?[[i,name(m)]]:[])
   if(trade)options.unshift([-1,'Ninguno'])
   if(!options.length)return node(root,'p','Cura a tu equipo antes de combatir.')
   const mon=select(root,trade?'Pokémon que entregas':'Elige tu Pokémon',options)
   if(!trade){
    node(root,'p','Combate amistoso con PS y PP completos. Puedes cambiar a otro miembro consciente de tu equipo. Tu partida queda intacta.')
    return button(root,'Listo para luchar',()=>send('ready',{pick:{...fightPick(advSave.party[+mon.value]),reserve:advSave.party.filter((m,i)=>i!==+mon.value&&makeStoryMon(m).hp).map(fightPick)}}),'action45')
   }
   const item=select(root,'Objeto',[['','Ninguno'],...Object.entries(advSave.bag).filter(([k,v])=>v&&STORY_ITEMS[k]).map(([k,v])=>[k,STORY_ITEMS[k].n+' ×'+v])])
   const row=node(root,'div','','grid52')
   const count=amount(row,'Cantidad',999),cash=amount(row,'Monedas · $'+advSave.money,advSave.money)
   count.disabled=true
   item.onchange=()=>{count.disabled=!item.value;count.max=advSave.bag[item.value]||0;count.value=item.value?1:0}
   node(root,'p','Para recibir un regalo, deja todo en cero. Ambos revisaréis la oferta antes de confirmar.')
   button(root,'Presentar oferta',()=>{
    if(!count.checkValidity()||!cash.checkValidity()||item.value&&!+count.value)throw Error('Revisa las cantidades.')
    const m=advSave.party[+mon.value]
    const record=m?Object.fromEntries('id lv xp hp st pp shiny nickname moves learnedMoves ball mt held'.split(' ').map(k=>[k,m[k]])):null
    if(record)record.nickname=cleanNickname(record.nickname)
    const pick={mon:record,item:item.value,count:+count.value,cash:+cash.value}
    out={...pick,uid:m?.uid}
    send('ready',{pick})
   },'action45')
  }
  function review(){
   const other=game.ids.find(i=>i!==me),inc=game.offers[other]
   for(const [title,o] of [['Entregas',out],['Recibes',inc]]){
    const card=node(root,'div','','card52')
    node(card,'b',title)
    if(o.mon){
     sprite(card,o.mon)
     node(card,'div',name(o.mon)+(o.mon.held?' · '+STORY_ITEMS[o.mon.held].n:''))
     node(card,'small',storyMoveNames(o.mon).join(' · '))
    }
    if(o.item)node(card,'div',STORY_ITEMS[o.item].n+' ×'+o.count)
    if(o.cash)node(card,'div','$'+o.cash)
    if(!o.item&&!o.cash&&!o.mon)node(card,'div','Nada · Regalo')
   }
   try{preview(out,inc)}catch(e){return node(root,'p',e.message)}
   if(game.confirmed.includes(me)||advSave.pending52)return node(root,'p','Esperando confirmación de J'+other+'…')
   button(root,'Confirmar transferencia',()=>{
    preview(out,inc)
    advSave.pending52={key:game.key,out,...(window.POKE_FIREBASE?.databaseURL?{firebase:true,incoming:inc}:{})}
    if(!persistAdventure()){delete advSave.pending52;throw Error('No se pudo guardar.')}
    send('confirm',{key:game.key})
   },'action45')
  }
  let played=''
  function effects(cards){
   const key=game.uid+'-'+game.turn
   if(played===key||!game.effects?.length||reducedFX())return
   played=key
   const canvas=node(root,'canvas','','effects53')
   const ctx=canvas.getContext('2d'),queue=game.effects.slice()
   const center=el=>({x:el.offsetLeft+el.offsetWidth/2,y:el.offsetTop+el.offsetHeight/2})
   function next(){
    if(!canvas.isConnected)return
    if(!queue.length)return canvas.remove()
    const event=queue.shift(),a=cards[event.s],b=cards[event.target]
    canvas.width=root.clientWidth;canvas.height=root.clientHeight
    const from=center(a),to=center(b),start=performance.now()
    const duration=event.repeat?220:490
    a.animate([{transform:'translateY(0)'},{transform:'translateY(-7px)'},{transform:'translateY(0)'}],duration*.65)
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
   node(root,'b','Turno '+game.turn+(game.weather?' · '+weather[game.weather]:'') )
   for(const side of [1-mine.side,mine.side]){
    const row=node(root,'div','','grid52')
    for(const f of game.team.filter(f=>f.side===side)){
     const card=node(row,'div','','card52'+(f===mine?' mine52':''))
     sprite(card,f,side===mine.side);cards[game.team.indexOf(f)]=card.querySelector('i')
     node(card,'b',f.key+' · '+name(f))
     const bar=node(card,'progress');bar.max=f.max;bar.value=f.hp
     node(card,'small',f.hp?f.hp+' / '+f.max+' PS '+f.status:'Fuera de combate')
    }
   }
   effects(cards)
   if(game.log.length)node(root,'small',game.log.join('  •  '),'log53')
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
   const target=select(root,'Objetivo',targets.map(f=>[f.key,f.key+' · '+name(f)]))
   const row=node(root,'div','','grid52')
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
   $('closeRoom46').hidden=locked()
   $('rally46').parentElement.hidden=!!game||busy
   if(!me)return
   if(!game)lobby()
   else{
    const split=game.mode==='pair'?2:1
    const teams=game.ids.map((i,j)=>(j===0?'':j===split&&['duel','pair'].includes(game.mode)?' vs. ':' + ')+'J'+i).join('')
    node(root,'b',modes[game.mode]+' · '+teams)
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
  return {paint,clear,locked,update}
 }
 return {create,recover}
})()
