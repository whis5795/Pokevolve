// All timestamps here measure visible, unpaused exploration, never wall time.
const AlbaCycle=(()=>{
 const phase=15*60*1000,day=4*phase,incubation=4*day
 const names=['Mañana','Día','Tarde','Noche']
 const shades=['#ffc46921','transparent','#fc693635','#0c195579']
 let roomTime=null
 const time=()=>roomTime?.()??advSave.worldMs
 const dayNumber=()=>1+Math.floor(time()/day)
 const index=()=>Math.floor(time()/phase)%4
 const caption=()=>'Día '+dayNumber()+' · '+names[index()]
 function sync(save){
  // Los lotes son parte del total. Descuenta madera usada o intercambiada.
  const lots=save.alba70?.frontier?.wood
  if(lots){
   let left=save.bag?.wood||0
   for(const key of Object.keys(lots)){
    const value=Math.min(left,Math.max(0,Math.floor(lots[key])||0))
    if(value)lots[key]=value
    else delete lots[key]
    left-=value
   }
  }
  if(!Number.isFinite(save.worldMs)||save.worldMs<0)save.worldMs=0
  if(!Array.isArray(save.eggDue))save.eggDue=[]
  const count=Math.min(999,Math.max(0,Math.floor(save.bag?.wildEgg||0)))
  // Sell the newest eggs first, preserving the progress of the oldest.
  if(save.eggDue.length>count)save.eggDue.length=count
  while(save.eggDue.length<count)save.eggDue.push(save.worldMs+incubation)
 }
 function description(){
  const ms=advSave.eggDue[0]-advSave.worldMs
  if(ms<=0)return 'Listo para nacer. Si el equipo está lleno, irá al PC.'
  const mins=Math.ceil(ms/60000)
  return 'Eclosión automática en '+Math.floor(mins/60)+' h '+mins%60+' min de exploración. Venta por 5.000 ₽.'
 }
 let previous=-1,lastSave=0,full=false
 function light(notify){
  const period=Math.floor(time()/phase)
  const minute=Math.floor(time()/60000)
  if(light.minute!==minute||previous!==period){
   light.minute=minute
   $('phase56').textContent=caption()+' · '+(15-minute%15)+' min'
  }
  if(previous===period)return
  const label=caption()
  $('light56').style.transitionDuration=notify&&!reducedFX()?'12s':'0s'
  previous=period
  $('light56').style.backgroundColor=shades[index()]

  $('date56').textContent=label
  if(notify)valley.message(label)
 }
 function enter(){
  sync(advSave);previous=-1;lastSave=advSave.worldMs;full=false
  light(false)
 }
 function setRoom(clock){
  roomTime=clock;previous=-1
  if(advSave)light(false)
 }
 function elapse(ms){
  advSave.worldMs+=ms
  light(true)
  if(advSave.worldMs-lastSave>=10000){lastSave=advSave.worldMs;persistAdventure()}
 }
 function advance(ms,online,pause){
  elapse(ms)
  if(!(advSave.eggDue[0]<=advSave.worldMs)||advSave.pending52||$('birth56').open)return false
  if(!AlbaPC.available()){
   if(!full)valley.message('¡El huevo se mueve! Haz sitio en el PC.',4500)
   full=true;return false
  }
  if(full){$('hint45').hidden=true;full=false}
  const id=eggSpecies(),mon=storyEntry(id,1)
  const destination=AlbaPC.receive(mon)
  advSave.bag.wildEgg--;advSave.eggDue.shift()
  for(const key of ['seenSpecies','caughtSpecies'])advSave[key]=[...new Set([...(advSave[key]||[]),id])]
  const xp=awardPlayer('hatch',20)
  persistAdventure()
  if(!online)pause()
  reveal(id,xp,online,destination)
  return !online
 }
 function plaque(g,x,y){
  const text='Día '+dayNumber()
  g.save();g.font='bold 8px system-ui';g.textAlign='center'
  const width=Math.max(34,Math.ceil(g.measureText(text).width)+8)
  g.fillStyle='#442c29';g.fillRect(x-width/2,y-43,width,12)
  g.fillStyle='#ffdf94';g.fillRect(x-width/2+1,y-42,width-2,10)
  g.fillStyle='#442c29';g.fillText(text,x,y-34)
  g.restore()
 }
 function reveal(id,xp,online,destination){
  const box=$('birth56'),low=reducedFX()||matchMedia('(prefers-reduced-motion:reduce)').matches
  box.classList.toggle('still56',low)
  box.classList.remove('born56')
  $('birthTitle56').textContent='Algo se mueve…'
  $('birthText56').textContent='El huevo está a punto de abrirse'
  $('back56').hidden=true
  const art=$('newborn56'),g=art.getContext('2d')
  const sprite=new Image(),n=id-1
  g.clearRect(0,0,128,128)
  sprite.onload=()=>{
   const [x,y,r,b]=battleBounds[0][n]||[0,0,64,64],w=r-x,h=b-y,s=116/Math.max(w,h)
   g.imageSmoothingEnabled=false
   g.drawImage(sprite,n%20*64+x,Math.floor(n/20)*64+y,w,h,(128-w*s)/2,(128-h*s)/2,w*s,h*s)
  }
  sprite.src=FU
  $('sparks56').innerHTML=Array.from({length:28},(_,i)=>'<i style="--a:'+i*360/28+'deg;--d:'+(32+i%5*5)+'%;--lag:'+i%4*45+'ms"></i>').join('')
  box.oncancel=e=>e.preventDefault()
  box.classList.toggle('live56',online)
  if(online)box.open=true
  else box.showModal()
  albaSound.cue('shell')
  setTimeout(()=>{
   box.classList.add('born56')
   $('birthTitle56').textContent='¡Nació '+D[id-1][0]+'!'
   $('birthText56').textContent=destination+' · +'+xp+' EXP'
   albaSound.cue('hatch')
   if(online){setTimeout(()=>box.close(),2400);return}
   setTimeout(()=>{$('back56').hidden=false;$('back56').focus()},low?100:950)
  },low?450:2650)
 }
 return {time,day,index,period:()=>Math.floor(time()/phase),elapse,setRoom,sync,description,enter,advance,plaque,caption}
})()
