// El anfitrión coordina las actividades. Cada cliente confirma su propia oferta en Firebase.
function firebaseArena(users, deals, positions={}){
 const missing=new Map(),games=new Map(),modes={friend:2,duel:2,pair:4,wild1:2,wild2:2,trade:2}
 function check(ok,msg='Acción inválida.'){if(!ok)throw Error(msg)}
 function number(n,max,min=0){check(Number.isInteger(n)&&n>=min&&n<=max);return n}
 function monster(m){
  number(m.id,D.length,1);number(m.lv,100,1)
  for(const [key,max] of [['moves',4],['learnedMoves',160]]){
   const names=m[key]??[]
   check(Array.isArray(names)&&names.length<=max&&names.every(n=>STORY_MOVE_DEX.has(n)))
  }
  for(const k of ['ball','held','mt'])if(m[k]!=null)check(Object.hasOwn(STORY_ITEMS,m[k]))
  check(m.shiny==null||typeof m.shiny==='boolean')
 }
 function offer(o){
  number(o.cash,1e9);check(o.item===''||Object.hasOwn(STORY_ITEMS,o.item))
  number(o.count,o.item?999:0,o.item?1:0)
  const m=o.mon
  if(m){
   monster(m)
   check(Object.keys(m).every(k=>'id lv xp hp st pp shiny nickname moves learnedMoves ball mt held lineage'.split(' ').includes(k)))
   if(m.lineage!==undefined){
    const v=m.lineage
    check(v&&Object.keys(v).length===6&&Array.isArray(v.stats)&&v.stats.length===5)
    number(v.gen,999,2);number(v.nature,3);number(v.skill,3);number(v.color,40,-40);number(v.size,115,86)
    for(const n of v.stats)number(n,6)
   }
   for(const k of ['xp','hp'])if(m[k]!=null)number(m[k],1e9)
   check(typeof (m.nickname??'')==='string'&&(m.nickname??'').length<=40)
   check(['','slp','par','frz','psn','brn'].includes(m.st??''))
   for(const [n,v] of Object.entries(m.pp??{})){check(STORY_MOVE_DEX.has(n));number(v,999)}
  }
  const extra=o.extra??[],seen=new Set([o.item])
  check(Array.isArray(extra)&&extra.length<=11&&(!extra.length||!!o.item))
  for(const p of extra){
   check(Array.isArray(p)&&p.length===2&&typeof p[0]==='string'&&Object.hasOwn(STORY_ITEMS,p[0])&&!seen.has(p[0]))
   seen.add(p[0]);number(p[1],999,1)
  }
  return {cash:o.cash,item:o.item,count:o.count,mon:m||null,...(extra.length?{extra}:{})}
 }
 function fighter(m,seat,side){
  const reserve=m.reserve??[]
  check(Array.isArray(reserve)&&reserve.length<=(seat?5:0))
  const party=[m,...reserve].map(r=>{
   monster(r)
   return {id:r.id,lv:r.lv,moves:r.moves,held:r.held,shiny:!!r.shiny}
  })
  return {seat,side,id:m.id,lv:m.lv,party}
 }
 function finish(g,result){g.phase='end';g.result=result}
 function resolveTurn(g,lineup){
  const old=G
  try{
   const {win,...result}=roomTurn({lineup,state:g.state,orders:g.orders,seed:crypto.getRandomValues(new Uint32Array(1))[0]})
   Object.assign(g,result,{orders:{},turn:g.turn+1})
   if(win===0&&g.mode==='wild1')g.capture=true
   if(win===2||win<0&&g.turn>100)finish(g,'Empate.')
   else if(win>=0)finish(g,'Victoria de '+g.team.filter(f=>f.side===win).map(f=>f.key).join(' y '))
  }catch{finish(g,'No se pudo resolver el turno.')}
  finally{G=old}
 }
 async function stop(g,reason){
  if(g.phase==='review'&&await deals.cancel(g.key))reason='Transferencia completada.'
  finish(g,reason)
 }
 async function maintain(){
  for(const [id,g] of games){
   if(!users[id]&&g.phase==='battle'){
    if(!missing.has(id))missing.set(id,Date.now())
    if(Date.now()-missing.get(id)<25000&&Date.now()<g.until)continue
   }
   missing.delete(id)
   if(users[id]!==g.members[id]){
    if(g.phase!=='end')await stop(g,'Un jugador salió.')
    games.delete(id)
   }else if(g.phase!=='end'&&Date.now()>g.until)await stop(g,'Se agotó el tiempo.')
  }
 }
 function joinWild(first,second,o,key){
  const ids=[first,second]
  check(first!==second&&ids.every(i=>users[i]&&!games.has(i)),'Un jugador ya está ocupado o salió.')
  const m=storyEntry(o.species,o.lv)
  const wild=[fighter({id:m.id,lv:m.lv,moves:storyMoveNames(m),shiny:Math.random()<1/512},0,1)]
  const game={ids,mode:'wild1',wild,fieldKey:key,biome:o.guardian?'ruins':o.habitat.id,water:o.water,
   members:{...users},uid:deals.random(),phase:'invite',picks:{},ready:{},until:Date.now()+120000}
  ids.forEach(i=>games.set(i,game))
 }
 async function command(id,c){
  const g=games.get(id)
  if(c.op==='invite'){
   const ids=[id,...c.peers],mode=c.mode
   check(Object.hasOwn(modes,mode)&&ids.length===modes[mode]&&new Set(ids).size===ids.length)
   check(ids.every(i=>Number.isInteger(i)&&users[i]&&!games.has(i)),'Alguien ya está ocupado o salió.')
   check(!c.peers.some(i=>positions[i]?.quiet===true),'Un jugador ha pausado las invitaciones.')
   const wild=mode.startsWith('wild')?c.wild.map(m=>fighter(m,0,1)):[]
   check(wild.length===(mode.startsWith('wild')?+mode.at(-1):0))
   const game={ids,mode,wild,balanced:c.balanced===true&&['duel','pair'].includes(mode),members:{...users},uid:deals.random(),phase:'invite',picks:{},ready:{},until:Date.now()+120000}
   ids.forEach(i=>games.set(i,game));return
  }
  check(g&&c.uid===g.uid,'La actividad ya no está disponible.')
  if(c.op==='dismiss'&&g.phase==='end'){games.delete(id);return}
  if(c.op==='cancel'&&g.phase!=='end')return stop(g,'J'+id+' canceló la actividad.')
  if(c.op==='ready'&&g.phase==='invite'){
   if(g.mode==='friend'){
    check(id===g.ids[1])
    g.accepted=true
    return finish(g,'¡Ahora sois amigos!')
   }
   check(!g.picks[id])
   const trade=g.mode==='trade'
   g.picks[id]=trade?offer(c.pick):fighter(c.pick,id,+(g.ids.indexOf(id)>=(g.mode==='duel'?1:2)))
   const picks=g.ids.map(i=>g.picks[i])
   if(!picks.every(Boolean))return
   if(trade){
    if(!picks.some(o=>o.item||o.cash||o.mon))return finish(g,'Nadie ofreció nada.')
    g.key=deals.random()
    try{await deals.create(g.key,...g.ids.map(i=>g.members[i]))}
    catch{return finish(g,'No se pudo registrar el intercambio.')}
    g.phase='review'
   }else{
    const team=picks.concat(g.wild)
    if(g.balanced)for(const f of team)for(const member of f.party)member.lv=50
    team.forEach((f,i)=>f.key=f.seat?'J'+f.seat:'S'+(i-1))
    Object.assign(g,{phase:'battle',turn:0,orders:{}})
    resolveTurn(g,team)
   }
   g.until=Date.now()+120000
  }else if(c.op==='confirm'&&g.phase==='review'){
   check(c.key===g.key)
   const receipt=await deals.read(g.key)
   if(receipt.cancel)return finish(g,'Intercambio cancelado.')
   if(receipt.yesA)g.ready[g.ids[0]]=true
   if(receipt.yesB)g.ready[g.ids[1]]=true
   if(receipt.yesA&&receipt.yesB)finish(g,'Transferencia completada.')
  }else if(c.op==='move'&&g.phase==='battle'){
   const f=g.team.find(t=>t.seat===id)
   check(f.active&&!g.orders[f.key]&&c.turn===g.turn)
   if(c.swap!=null){
    check(f.reserves.some(r=>r.slot===c.swap))
    g.orders[f.key]={swap:c.swap}
   }else{
    check(!f.required&&(f.usable.length?f.usable:['*']).includes(c.move))
    check(g.team.some(t=>t.key===c.target&&t.side!==f.side&&t.hp))
    g.orders[f.key]={move:c.move,target:c.target}
   }
   if(g.team.every(t=>!t.seat||!t.active||g.orders[t.key])){
    resolveTurn(g);g.until=Date.now()+120000
   }
  }
 }
 function view(id){
  const g=games.get(id)
  if(!g)return null
  const v={picked:Object.keys(g.picks).map(Number),confirmed:Object.keys(g.ready).map(Number),ordered:Object.keys(g.orders||{})}
  for(const key of ['capture','until','balanced','ids','mode','phase','uid','turn','log','effects','weather','result','wild','accepted','fieldKey','biome','water'])v[key]=g[key]
  if(g.team)v.team=g.team.map(f=>{
   if(f.seat===id)return f
   const {moves,usable,reserves,...publicInfo}=f
   return publicInfo
  })
  if(g.key)Object.assign(v,{offers:g.picks,key:g.key})
  return v
 }
 return {command,maintain,view,joinWild}
}
