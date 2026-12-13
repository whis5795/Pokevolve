const FirebaseParty=(()=>{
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
 function ready(){return loading??=connect().catch(e=>{loading=null;throw e})}
 function parse(s){try{return JSON.parse(s)}catch{return null}}
 function timeout(p,ms=15000){
  let timer
  return Promise.race([p,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Firebase no responde. Revisa la conexión.')),ms))]).finally(()=>clearTimeout(timer))
 }
 async function open(data,service){
  const {uid,db,ref,deals,database}=service
  const host=data.action==='create'
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const code=host?Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>alphabet[b%32]).join(''):data.code
  if(!/^[A-Z2-9]{6}$/.test(code))throw Error('Código de sala inválido.')
  const room=path=>ref('rooms/'+code+(path?'/'+path:''))
  const token=random(),pos=position(data),record={uid,pos,token}
  let id=1
  if(host)await db.set(room(),{host:uid,players:{1:record}})
  else{
   if(!(await db.get(room('host'))).exists())throw Error('La sala no existe o ha terminado.')
   for(id=2;id<=6;id++){
    try{await db.set(room('players/'+id),record);break}
    catch(e){if(!/permission/i.test(e.message))throw e}
   }
   if(id>6)throw Error('Sala llena o acceso denegado.')
  }
  const own=host?room():room('players/'+id)
  const disconnect=db.onDisconnect(own)
  try{await disconnect.remove()}catch(e){await db.remove(own);throw e}
  const tokens={},users={},arena=host?firebaseArena(users,deals):null
  const s={id,code,token,last:pos,peers:[],view:{},stops:[]}
  const fail=()=>{s.error=Error(host?'Se perdió la conexión con la sala.':'El anfitrión cerró la sala o se perdió la conexión.')}
  const watch=(r,fn)=>s.stops.push(db.onValue(r,snap=>fn(snap.val()),fail))
  s.close=async()=>{
   s.closed=true
   s.stops.forEach(stop=>stop())
   if(s.ack)s.ack()
   await db.remove(own)
   await disconnect.cancel()
  }
  let inbox={},running=false,dirty=false
  const sent={},acks={}
  async function pump(){
   if(!host||s.closed)return
   dirty=true
   if(running)return
   running=true
   try{
    while(dirty&&!s.closed){
     dirty=false
     await arena.maintain()
     for(const [seat,entry] of Object.entries(inbox)){
      const c=parse(entry.msg)
      if(!users[seat]||tokens[seat]!==c?.token||entry.uid!==users[seat]||!c?.nonce||acks[seat]?.nonce===c.nonce)continue
      const ack=acks[seat]={nonce:c.nonce,warning:''}
      try{await arena.command(+seat,c)}catch(e){ack.warning=e.message}
     }
     const updates={}
     for(const [seat,user] of Object.entries(users)){
      const msg=JSON.stringify({...acks[seat],token:tokens[seat],game:arena.view(+seat)})
      if(sent[user]!==msg)updates[user]=sent[user]=msg
     }
     if(Object.keys(updates).length&&!s.closed)await db.update(room('views'),updates)
    }
   }catch{fail()}finally{running=false}
  }
  s.pump=pump
  watch(db.ref(database,'.info/connected'),v=>{if(!v)fail()})
  watch(room('players'),players=>{
   if(players?.[id]?.token!==token)return fail()
   s.peers=[]
   for(let seat=1;seat<=6;seat++){
    const p=players[seat]
    if(!p){delete users[seat];delete acks[seat];continue}
    tokens[seat]=p.token
    users[seat]=p.uid
    const point=parse(p.pos)
    if(seat!==id&&Number.isFinite(point?.x)&&Number.isFinite(point.y)&&Math.abs(point.x)<=20481&&Math.abs(point.y)<=20481)
     s.peers.push({...point,id:seat,look:point.look||{}})
   }
   pump()
  })
  watch(room('views/'+uid),v=>{
   const next=parse(v)
   if(next?.token!==token)return
   s.view=next
   if(s.ack&&s.view.nonce===s.nonce)s.ack()
  })
  if(host)watch(room('inbox'),v=>{inbox=v||{};pump()})
  s.send=async cmd=>{
   if(cmd.op==='confirm')await deals.confirm(cmd.key)
   const nonce=s.nonce=random(),ack=new Promise(resolve=>s.ack=resolve)
   await db.set(room('inbox/'+id),{uid,msg:JSON.stringify({...cmd,nonce,token})})
   await ack
   s.ack=null
  }
  s.move=p=>db.set(room('players/'+id+'/pos'),p)
  return s
 }
 function position(data){return JSON.stringify({...data.position,look:data.look})}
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
    session=await open(data,service)
   }
   const s=session
   if(!s||data.token&&s.token!==data.token)throw Error('Vuelve a entrar en la sala.')
   if(s.error)throw s.error
   const pos=position(data)
   if(pos!==s.last){s.last=pos;s.move(pos).catch(e=>s.error=e)}
   s.pump()
   if(data.cmd?.op)await timeout(s.send(data.cmd))
   if(s.error)throw s.error
   return {code:s.code,id:s.id,token:s.token,peers:s.peers,game:s.view.game||null,warning:s.view.warning||''}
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
 return {request,recover:pending=>timeout(recover(pending))}
})()
