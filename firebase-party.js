function createFirebaseParty(connector){
 const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
 let loading,session
 async function connect(){
  const base='https://www.gstatic.com/firebasejs/11.10.0/firebase-'
  const [app,auth,db]=await Promise.all(['app','auth','database'].map(n=>import(base+n+'.js')))
  const instance=app.getApps()[0]||app.initializeApp(POKE_FIREBASE)
  const account=auth.getAuth(instance)
  await account.authStateReady()
  if(!account.currentUser)await auth.signInAnonymously(account)
  const uid=account.currentUser.uid,database=db.getDatabase(instance)
  const ref=path=>db.ref(database,'pokevolve/'+path)
  const read=async key=>(await db.get(ref('deals/'+key))).val()
  const deals={random,read,
   create:(key,a,b)=>db.set(ref('deals/'+key),{a,b,owner:uid}),
   async confirm(key){
    const r=await read(key)
    if(r.cancel)return
    if(r.a!==uid&&r.b!==uid)throw Error('Cuenta distinta.')
    await db.set(ref('deals/'+key+(r.a===uid?'/yesA':'/yesB')),true)
   },
   async cancel(key){
    try{await db.set(ref('deals/'+key+'/cancel'),true);return false}
    catch(e){
     const r=await read(key)
     if(r.yesA&&r.yesB)return true
     if(r.cancel)return false
     throw e
    }
   }
  }
  return {uid,db,ref,deals,database}
 }
 function ready(){return loading??=(connector||connect)().catch(e=>{loading=null;throw e})}
 function parse(s){try{return JSON.parse(s)}catch{return null}}
 function timeout(p,ms=15000){
  let timer
  return Promise.race([p,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Firebase no responde. Revisa la conexión.')),ms))]).finally(()=>clearTimeout(timer))
 }
 async function open(data,service){
  const {uid,db,ref,deals,database}=service
  const creating=data.action==='create'
  let host=false,owner,claiming=false,arena,listenInbox
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const code=creating?Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>alphabet[b%32]).join(''):data.code
  if(!/^[A-Z2-9]{6}$/.test(code))throw Error('Código de sala inválido.')
  const room=path=>ref('rooms/'+code+(path?'/'+path:''))
  const token=random(),pos=position(data),record={uid,pos,token}
  let id=1
  if(creating)await db.set(room(),{host:uid,players:{1:record}})
  else{
   if(!(await db.get(room('host'))).exists())throw Error('La sala no existe o está cambiando de anfitrión.')
   for(id=1;id<=6;id++){
    try{await db.set(room('players/'+id),record);break}
    catch(e){if(!/permission/i.test(e.message))throw e}
   }
   if(id>6)throw Error('Sala llena o acceso denegado.')
  }
  const cleanup={['players/'+id]:null,['inbox/'+id]:null,['views/'+uid]:null}
  if(creating)cleanup.host=null
  const disconnect=db.onDisconnect(room())
  try{await disconnect.update(cleanup)}catch(e){
   await db.update(room(),cleanup).catch(()=>{})
   throw e
  }
  const tokens={},users={},positions={},world=data.world
  let offset=0
  const cleanupClock=db.onValue(db.ref(database,'.info/serverTimeOffset'),v=>{
   offset=v.val()||0;world?.clock(offset)
  })
  const s={id,code,token,last:pos,peers:[],view:{},stops:[]}
  const fail=()=>{
   if(s.closed||s.error)return
   s.error=Error('Se perdió la conexión con la sala.')
   if(s.ack)s.ack()
  }
  const watch=(r,fn)=>s.stops.push(db.onValue(r,snap=>fn(snap.val()),fail))
  s.close=async()=>{
   if(s.closed)return
   s.closed=true
   s.stops.forEach(stop=>stop())
   if(s.ack)s.ack()
   listenInbox?.();cleanupClock?.();clearInterval(s.simulation)
   // Al cortarse la red, onDisconnect se encarga de la plaza antigua.
   if(!s.disconnected){
    await db.update(room(),cleanup)
    await disconnect.cancel()
   }
  }
  let inbox={},running=false,dirty=false
  const sent={},acks={}
  async function pump(){
   if(!host||s.closed||s.error)return
   dirty=true
   if(running)return
   running=true
   try{
    while(dirty&&!s.closed&&host&&!s.error){
     dirty=false
     await arena.maintain()
     world?.tick(positions)
     for(const [seat,entry] of Object.entries(inbox)){
      const c=parse(entry.msg)
      if(c?.owner!==uid||!users[seat]||tokens[seat]!==c?.token||entry.uid!==users[seat]||!c?.nonce||acks[seat]?.nonce===c.nonce)continue
      const ack=acks[seat]={nonce:c.nonce,warning:''}
      try{
       if(c.op==='claim'&&world){if(c.kind==='encounter'&&arena.view(+seat))throw Error('Termina primero la actividad en curso.')
        ack.reward=world.claim(+seat,c,positions[seat],arena,positions);ack.granted=true}
       else await arena.command(+seat,c)
      }catch(e){ack.warning=e.message}
     }
     const updates={}
     for(const [seat,user] of Object.entries(users)){
      const game=arena.view(+seat)
      if(game?.until)game.until+=offset
      const msg=JSON.stringify({...acks[seat],owner:uid,token:tokens[seat],world:world?.state,game})
      if(sent[user]!==msg)updates[user]=sent[user]=msg
     }
     if(Object.keys(updates).length&&!s.closed&&host&&!s.error)await db.update(room('views'),updates)
    }
   }catch{fail()}finally{running=false}
  }
  s.pump=pump
  async function elect(){
   if(s.closed||owner!==null||claiming||!users[id])return
   claiming=true
   try{
    // Firebase arbitrates simultaneous claims, without speculative local leadership.
    const result=await db.runTransaction(room('host'),value=>value==null?uid:undefined,{applyLocally:false})
    if(result.committed){
     if(s.closed){await db.remove(room('host'));return}
     cleanup.host=null
     await db.onDisconnect(room('host')).remove()
    }
   }catch(e){
    if(!s.closed&&!(await db.get(room('host'))).exists())fail()
   }finally{claiming=false}
  }
  watch(room('host'),value=>{
   if(s.closed||value===owner)return
   const changed=owner!==undefined
   owner=value
   s.host=owner===uid
   s.hostId=+Object.keys(users).find(k=>users[k]===owner)||0
   if(changed){
    s.changed=true;s.view={}
    if(s.ack)s.ack()
   }
   if(!s.host&&host){
    host=false;clearInterval(s.simulation);listenInbox?.();listenInbox=null;inbox={}
    for(const key of Object.keys(sent))delete sent[key]
   }
   if(!owner){elect();return}
   if(s.host&&!host){
    host=true
    arena=firebaseArena(users,deals,positions)
    if(world)s.simulation=setInterval(pump,125)
    listenInbox=db.onValue(room('inbox'),snap=>{inbox=snap.val()||{};pump()},fail)
    pump()
   }
  })
  watch(db.ref(database,'.info/connected'),v=>{
   if(v){s.connected=true;return}
   if(s.connected&&!s.closed){s.disconnected=true;fail();s.error.rejoin=true}
  })
  const tracks={}
  watch(room('players'),players=>{
   if(players?.[id]?.token!==token)return fail()
   s.peers=[]
   for(let seat=1;seat<=6;seat++){
    const p=players[seat]
    if(tokens[seat]!==p?.token){
     delete positions[seat];delete users[seat];delete tracks[seat];delete acks[seat];delete tokens[seat]
    }
    if(!p)continue
    tokens[seat]=p.token
    users[seat]=p.uid
    const point=parse(p.pos)
    if(Number.isFinite(point?.x)&&Number.isFinite(point.y)&&Math.abs(point.x)<=20481&&Math.abs(point.y)<=20481)positions[seat]=point
    else delete positions[seat]
    if(seat!==id&&Number.isFinite(point?.x)&&Number.isFinite(point.y)&&Math.abs(point.x)<=20481&&Math.abs(point.y)<=20481)
    {
     const prev=tracks[seat],now=performance.now()
     const same=prev?.token===p.token
     const samples=same?prev.samples:[]
     const last=samples.at(-1)
     if(!last||last.x!==point.x||last.y!==point.y){
      if(last&&Math.hypot(last.x-point.x,last.y-point.y)>8)samples.length=0
      else if(last&&now-last.t>260)samples.splice(0,samples.length,{...last,t:now-90})
      samples.push({x:point.x,y:point.y,t:now})
      if(samples.length>12)samples.shift()
     }
     tracks[seat]={samples,token:p.token}
     s.peers.push({...point,account:p.uid,id:seat,look:point.look||{},sprite:p.sprite,samples})
    }
   }
   s.hostId=+Object.keys(users).find(k=>users[k]===owner)||0
   elect()
   s.receive?.(s.peers)
   pump()
  })
  watch(room('views/'+uid),v=>{
   const next=parse(v)
   if(next?.token!==token||next.owner!==owner)return
   if(!host)world?.receive(next.world)
   s.view=next
   if(s.ack&&s.view.nonce===s.nonce)s.ack()
  })
  s.send=async cmd=>{
   if(!owner){s.nonce=null;throw Error('Cambio de anfitrión. Vuelve a entrar en la sala.')}
   if(cmd.op==='confirm')await deals.confirm(cmd.key)
   const nonce=s.nonce=random(),ack=new Promise(resolve=>s.ack=resolve)
   await db.set(room('inbox/'+id),{uid,msg:JSON.stringify({...cmd,nonce,token,owner})})
   await ack
   s.ack=null
  }
  // Publish the active drawing only when it changes. Movement keeps its small payload.
  s.sprite=''
  s.publishSprite=value=>{
   if(s.sprite===value)return
   s.sprite=value
   db.set(room('players/'+id+'/sprite'),value||null).catch(()=>{
    if(!s.closed)s.spriteError='Dibujo sin compartir · Revisa las reglas de Firebase'
   })
  }
  s.remaining=until=>Math.max(0,until-Date.now()-offset)
  s.move=p=>db.set(room('players/'+id+'/pos'),p)
  return s
 }
 function position(data){return JSON.stringify({...data.position,look:data.look,name:data.name})}
 function move(token,point){
  const s=session
  if(!s||s.closed||s.error||s.token!==token||!s.profile)return
  const pos=position({...s.profile,position:point})
  if(pos!==s.last){s.last=pos;s.move(pos).catch(e=>{if(!s.closed&&!s.error)s.error=e})}
 }
 async function request(data){
  if(data.action==='leave'){
   if(session?.token!==data.token)return
   const s=session;session=null
   return s.close()
  }
  try{
   const service=await timeout(ready())
   if(data.action==='create'||data.action==='join'){
    if(session){const old=session;session=null;await old.close()}
    const opening=open(data,service)
    try{session=await timeout(opening)}
    catch(error){opening.then(late=>late.close()).catch(()=>{});throw error}
   }
   const s=session
   if(!s||data.token&&s.token!==data.token)throw Error('Vuelve a entrar en la sala.')
   if(s.error)throw s.error
   s.publishSprite(data.sprite||'')
   s.profile={look:data.look,name:data.name}
   s.receive=data.receive
   move(s.token,data.position)
   s.pump()
   const interrupted=data.cmd?.op&&(!s.hostId||s.changed)
   if(data.cmd?.op&&!interrupted)await timeout(s.send(data.cmd))
   if(s.error)throw s.error
   const changed=s.changed||!!interrupted;s.changed=false
   const game=s.view.game
   if(game?.until)game.leftMs=s.remaining(game.until)
   return {account:service.uid,reward:s.view.reward,granted:!changed&&!!s.nonce&&!!data.cmd?.op&&s.view.nonce===s.nonce&&s.view.granted===true,host:s.host,hostId:s.hostId,changed,code:s.code,id:s.id,token:s.token,peers:s.peers,spriteError:s.spriteError,game:s.view.game||null,warning:interrupted?'Cambio de anfitrión. Vuelve a intentarlo.':s.view.warning||''}
  }catch(e){
   if(e.code==='auth/operation-not-allowed'||e.code==='auth/configuration-not-found')throw Error('Activa el acceso anónimo en Firebase Authentication.')
   if(/permission/i.test(e.message))throw Error('Firebase denegó el acceso. Revisa las reglas de Realtime Database.')
   throw e
  }
 }
 async function recover(pending){
  const {deals}=await ready()
  return await deals.cancel(pending.key)?pending.incoming:null
 }
 async function vault(id,entry){
  if(!window.POKE_FIREBASE?.databaseURL)throw Error('Este servidor no tiene Firebase. Usa un archivo sincronizado.')
  const {db,ref}=await timeout(ready())
  const dest=ref('vault70/'+id)
  try{
   if(!entry)return (await timeout(db.get(dest))).val()
   const result=await timeout(db.runTransaction(dest,old=>{
    if(old&&old.rev!==entry.rev-1)return
    return entry
   },{applyLocally:false}))
   if(!result.committed)throw Error('Otra partida cambió en la nube. Recupera la versión nueva desde Partidas.')
  }catch(e){
   if(/permission/i.test(e.message))throw Error('Firebase aún no permite guardar aquí. Usa el historial o vincula un archivo sincronizado.')
   throw e
  }
 }
 return {request,move,vault,recover:pending=>timeout(recover(pending))}
}
const FirebaseParty=createFirebaseParty()
