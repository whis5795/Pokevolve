// Entrada estándar. Separa los botones recién pulsados del movimiento continuo.
const Gamepad70=(()=>{
 let previous=[],held=new Set(),frame=0,active=false
 const key=(k,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:k,code:k,bubbles:true,cancelable:true}))
 const clear=()=>{for(const k of held)key(k,false);held.clear();previous=[]}
 function poll(){
  const pad=[...(navigator.getGamepads?.()||[])].find(Boolean)
  if(!pad){clear();active=false;return}
  frame=requestAnimationFrame(poll)
  if(!CFG.gamepad||document.hidden||!document.hasFocus()){clear();return}
  const down=pad.buttons.map(b=>b.pressed)
  const just=i=>down[i]&&!previous[i]
  const x=pad.axes[0]||0,y=pad.axes[1]||0
  const states=[down[12]||y<-.4,down[13]||y>.4,down[14]||x<-.4,down[15]||x>.4,down[4]]
  const panel=document.querySelector('dialog[open]')||document.querySelector('#valley.on .veil45:not([hidden])')
  const walking=$('valley').classList.contains('on')&&!panel
  for(const [i,k] of ['w','s','a','d','Shift'].entries()){
   if(walking&&states[i]&&!held.has(k)){held.add(k);key(k,true)}
   else if((!walking||!states[i])&&held.delete(k))key(k,false)
  }
  const tap=k=>{key(k,true);key(k,false)}
  if(walking){
   if(just(0))tap('e')
   if(just(1))tap('x')
   if(just(2))tap('m')
   if(just(3))tap('b')
   if(just(9))tap('Escape')
  }else{
   const root=panel||document.querySelector('.on:not(#valley)')
   const controls=[...root?.querySelectorAll('button:enabled,select:enabled,input:enabled,[tabindex="0"]')||[]].filter(o=>o.getClientRects().length)
   const index=controls.indexOf(document.activeElement)
   const way=just(12)||just(14)?-1:just(13)||just(15)?1:0
   if(way&&controls.length)controls[index<0?0:(index+way+controls.length)%controls.length].focus()
   if(just(0))controls[Math.max(0,index)]?.click()
   if(just(1)||just(9)){
    if(panel?.tagName==='DIALOG'){if(panel.dispatchEvent(new Event('cancel',{cancelable:true})))panel.close()}
    else tap('Escape')
   }
  }
  previous=down
 }
 function start(){if(!active){active=true;poll()}}
 addEventListener('gamepadconnected',start)
 addEventListener('blur',clear)
 return {start}
})()
const Horizons=(()=>{
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),rnd=n=>Math.floor(Math.random()*n)
 const day=()=>Math.floor(AlbaCycle.period()/4)
 const season=()=>Math.floor(day()/4)%4
 const seasons=['Primavera','Verano','Otoño','Invierno']
 const now=()=>Math.floor(advSave.worldMs/1000)
 const hash=s=>Array.from(String(s)).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261)
 const init=()=>({frontier:{},walk:0,badges:0,league:0,tower:0,peak:0,wins:0,skills:[],daily:{},replays:[],logs:[],teams:[],history:[],medals:[],title:'Viajero',goods:{},jobs:{},pets:{},homes:{},clears:[],events:0,escorts:0,group:0,boss:0,steps:0})
 let saveRef,past=[],friend,nextEvent=0,lastEco=0,band=[]
 function data(){
  if(saveRef!==advSave){
   saveRef=advSave
   const x=advSave.alba70
   const a=init()
   if(x)for(const [k,v] of Object.entries(a)){
    if(Array.isArray(v)&&Array.isArray(x[k])||typeof v==='object'&&!Array.isArray(v)&&x[k]&&typeof x[k]==='object'&&!Array.isArray(x[k])||typeof v!=='object'&&typeof x[k]===typeof v)a[k]=x[k]
   }
   if(x)for(const k of ['follow','ride','boost','event','crop','goal','food','home','camp','delivery','trophy','quest','floor','leagueBest','gift','wardrobe','ferry','mineAt','shop','base','task','streak','groupKey','board','favor'])if(Object.hasOwn(x,k))a[k]=x[k]
   if(!Number.isSafeInteger(a.goal)||a.goal<1||a.goal>999999999)a.goal=0
   a.goalName=typeof x?.goalName==='string'?x.goalName.slice(0,28):''
   a.rate=a.goal&&[10,25,50].includes(x?.rate)?x.rate:0
   a.reserve=Number.isInteger(x?.reserve)?clamp(x.reserve,0,999):5
   advSave.alba70=a;past=[];friend=null;nextEvent=a.walk+55+rnd(45);band=[]
  }
  const a=advSave.alba70,d=Math.floor(Date.now()/86400000)
  if(a.calendar!==d){
   a.calendar=d
   const w=Math.floor((d+3)/7)
   for(const [id,stamp,start] of [['walk',d,Math.floor(a.walk)],['wins',d,a.wins],['events',w,a.events],['long',w,Math.floor(a.walk)],['group',w,a.group]]){
    if(a.daily[id]?.stamp!==stamp)a.daily[id]={stamp,start,done:false}
   }
  }
  return a
 }
 // Solo se anticipa el movimiento visible. Al perder la visión se busca la última casilla vista.
 function sight(o,target,legal,dt){
  const dx=target.x-o.x,dy=target.y-o.y,len=Math.ceil(Math.hypot(dx,dy))
  o.intercept=null
  if(len>12){o.trail70=o.sample=null;o.lost70=0;return false}
  for(let i=1;i<len;i++)if(!legal(Math.round(o.x+i*dx/len),Math.round(o.y+i*dy/len),o.water)){
   o.sample=null
   o.lost70=(o.lost70||0)+dt
   return !!o.trail70&&o.lost70<2.5&&(o.hunting||!!o.alert)
  }
  const {x,y}=target
  o.trail70={x,y};o.lost70=0
  if(!o.hunting||len<=3||!o.sample){o.sample={x,y,age:0};return true}
  const p=o.sample
  p.age+=dt
  if(p.age>=.18){
   const vx=(x-p.x)/p.age,vy=(y-p.y)/p.age,speed=Math.hypot(vx,vy)
   o.sample={x,y,age:0}
   if(speed>=1&&speed<=11){
    const lead=Math.min(.32,1.25/speed)
    const a=Math.round(x+vx*lead),b=Math.round(y+vy*lead)
    if(legal(a,b,o.water)&&legal(a,Math.round(y),o.water)&&legal(Math.round(x),b,o.water)){
     o.sample.aim={x:a,y:b}
    }
   }
  }
  o.intercept=o.sample.aim||null
  return true
 }
 function ecology(wild,legal,t){
  if(t-lastEco<1250)return
  lastEco=t;Frontier.census(wild)
  // Rutas cortas. Los alfas presionan a las manadas que salen a pastar.
  const list=wild.filter(o=>!o.hunting&&!o.alert&&!o.encounter&&!o.guardian&&!o.leaving&&!o.nest).slice(0,45)
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  for(const o of list){
   if(o.walking)continue
   const near=list.filter(q=>q!==o&&q.water===o.water&&distance(q,o)<5).sort((a,b)=>distance(a,o)-distance(b,o))
   const [sx,sy]=[[0,-1],[1,0],[0,1],[-1,0]][season()]
   const home={x:o.ax+sx*3,y:o.ay+sy*3}
   const behavior=Frontier.behavior(o,near,home,legal)
   if(behavior.rest)continue
   const goal=distance(o,home)>5?home:behavior.goal,flee=goal!==home&&behavior.run
   if(distance(goal,o)<1.7&&!flee)continue
   const choices=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({x:Math.round(o.x+x),y:Math.round(o.y+y)}))
    .filter(p=>legal(p.x,p.y,o.water)&&distance(p,o)<1.6&&distance(p,home)<=7&&distance(p,advSave.position)>1.45)
   choices.sort((a,b)=>(distance(a,goal)-distance(b,goal))*(flee?-1:1))
   if(choices.length){o.toX=choices[0].x;o.toY=choices[0].y;o.wait=.4}
  }
 }
 function pace(){
  const a=data(),sky=$('weather68').textContent
  const mount=a.ride==='air'?1.55:a.ride==='land'&&!advSave.bike?1.36:1
  return mount*(a.skills.includes('Paso ligero')?1.09:1)*(a.boost>now()?1.15:1)*(sky==='Arena'||sky==='Nieve'?.9:1)
 }
 function walk(d,x,y){
  const a=data();a.walk+=d
  if(!past.length||Math.hypot(x-past[0].x,y-past[0].y)>.45){past.unshift({x,y});past.length=Math.min(18,past.length)}
  if(Math.floor((a.walk-d)/200)!==Math.floor(a.walk/200)&&a.follow&&a.pets[a.follow]){
   const pet=a.pets[a.follow]
   pet.joy=Math.max(0,pet.joy-3)
   if(pet.joy>=50)pet.bond=Math.min(100,pet.bond+1)
  }
  if(a.walk>=nextEvent&&!a.event&&valley.currentArea()){
   nextEvent=a.walk+95+rnd(95)
   a.event=['Caravana extraviada','Semillas al viento','Brote de cuarzo','Mensajero cansado'][rnd(4)]
   valley.message(a.event+' · Abre Explorar Alba')
  }
 }
 function traits(m){
  const h=hash(m.uid||m.id),v=Frontier.genes(m),born=v.gen>1
  return {nature:['Curioso','Juguetón','Sereno','Audaz'][born?v.nature:h%4],size:born?v.size/100:.86+(h%30)/100,weight:(D[m.id-1][3]*(born?v.size/100:.78+(h%50)/100)/10).toFixed(1)}
 }
 function scene(g,p,all,T,time,water,legal){
  const a=data()
  if(a.follow){
   const m=advSave.party.find(q=>q.uid===a.follow)
   if(m){
    const t=past[3]||{x:p.x-1,y:p.y}
    if(!friend||Math.hypot(friend.x-p.x,friend.y-p.y)>5)friend={...t,dir:1}
    const dx=t.x-friend.x,dy=t.y-friend.y
    friend.x+=dx*.24;friend.y+=dy*.24
    if(Math.abs(dx)>.01)friend.dir=Math.sign(dx)
    all.push({...friend,k:'follower70',species:m.id,hue73:m.lineage?Frontier.genes(m).color:0,size70:traits(m).size*.8,walking:Math.hypot(dx,dy)>.04})
   }
  }
  if(a.ride){
   g.save();g.translate(p.x*T,p.y*T)
   g.fillStyle=['#fdc879','#8ce7e4','#e2e5ff'][['land','sea','air'].indexOf(a.ride)]
   for(const side of [-1,1]){
    g.save();g.scale(side,1)
    const flap=a.ride==='air'&&!reducedFX()?3*Math.sin(time/130):0
    g.beginPath();g.moveTo(0,2);g.lineTo(9,-6);g.lineTo(19,-8+flap);g.lineTo(12,1);g.lineTo(5,4);g.fill()
    g.restore()
   }
   g.restore()
  }
  if(!CFG.advanced||CFG.eco)return
  g.save()
  const wind=reducedFX()?0:Math.sin(time/450),phase=AlbaCycle.index()
  for(const [i,q] of past.entries()){
   if(i%2||water(q.x,q.y))continue
   g.fillStyle='rgba(54,36,33,'+(.39-i*.019)+')';g.fillRect(Math.round(q.x*T)+i%4-2,Math.round(q.y*T),3,2)
  }
  for(const o of [...all,p]){
   const x=Math.round(o.x*T),y=Math.round(o.y*T)
   g.fillStyle='#13293742'
   g.beginPath();g.ellipse(x+(phase-1)*5,y,12,4,(phase-1)*.12,0,Math.PI*2);g.fill()
   if(!o.pic)continue
   if(!['house','board','center','shop','bank'].includes(o.k)){
    g.fillStyle=['#dde976','#93c849','#ffba52','#e9fafc'][season()]
    const bend=Math.hypot(x-p.x*T,y-p.y*T)<26?Math.sign(x-p.x*T)*4:0
    for(let j=0;j<4;j++)g.fillRect(x-9+j*5+Math.round(wind*2)+bend,y-17-j%2*4+Math.abs(bend),3,2)
   }
   if(water(o.x,o.y+1)){
    g.save();g.translate(x+wind,y+8);g.scale(1,-.33);g.globalAlpha=.27;g.drawImage(o.pic,-56,-68);g.restore()
   }
  }
  for(let x=-7;x<=7;x++)for(let y=-6;y<=6;y++){
   const u=Math.round(p.x)+x,v=Math.round(p.y)+y
   if(water(u,v)){
    const offset=reducedFX()?0:Math.round(Math.sin(time*.004+x+y)*3)
    g.fillStyle='#d7fffa88';g.fillRect(u*T+offset,v*T+(x+y)%6,5,1)
   }
  }
  if(phase===3||phase===2){
   const light=g.createRadialGradient(p.x*T,p.y*T,10,p.x*T,p.y*T,95)
   light.addColorStop(0,'#ffdc8360');light.addColorStop(.6,'#f8c4770c');light.addColorStop(1,'#11284d30')
   g.fillStyle=light;g.fillRect(p.x*T-600,p.y*T-600,1200,1200)
  }
  g.restore()
 }
 let stats,challenge
 function startFight(){
  stats={turns:0,hits:0,loss:0,damage:0,record:[]}
  if(!reducedFX())document.body.animate([{filter:'brightness(.55) saturate(.6)'},{filter:'none'}],{duration:420})
  return challenge?.kind==='boss'
 }
 function log(events){
  if(!stats)return
  if(events.some(e=>['anim','hp','sw'].includes(e.k)))stats.turns++
  const hp=V.map(x=>x.hp)
  for(const e of events){
   if(e.k==='sw')hp[e.s]=e.hp
   if(e.k==='hp'){
    const amount=Math.max(0,hp[e.s]-e.hp)
    if(amount)stats[e.s===0?'loss':'damage']+=amount
    if(amount&&e.s===1)stats.hits++
    hp[e.s]=e.hp
   }
   if(e.x&&stats.record.length<160)stats.record.push(String(e.x))
  }
 }
 function flourish(x,target){
  if(reducedFX()||!target||!CFG.advanced)return
  const pos=target.getBoundingClientRect(),h=hash(x.n),color=TC[x.t]||'#fff'
  for(let i=0;i<10;i++){
   const o=document.createElement('i'),a=Math.PI*i/5+h%11,r=19+h%39
   o.style.cssText='position:fixed;pointer-events:none;z-index:99999;width:7px;height:'+(4+h%13)+'px;background:'+color+';border-radius:'+(h%2?'50%':'1px')+';left:'+(pos.left+pos.width/2)+'px;top:'+(pos.top+pos.height/2)+'px'
   document.body.append(o)
   o.animate([{opacity:1},{transform:'translate('+Math.cos(a)*r+'px,'+Math.sin(a)*r+'px) rotate('+h%270+'deg)',opacity:0}],{duration:340+h%240}).onfinish=()=>o.remove()
  }
 }
 function finish(result,battle){
  const a=data(),b=challenge;challenge=null
  if(stats){
   a.logs.unshift({...stats,result,analysis:G.analysis||[],rival:D[battle.foes[0].id-1][0]})
   a.logs.length=Math.min(8,a.logs.length);stats=null
  }
  if(result!=='win'){if(b?.kind==='tower')a.tower=0;return ''}
  a.wins++
  if(!b)return ''
  if(b.kind==='gym')a.badges++
  if(b.kind==='league')a.league++
  if(b.kind==='tower'){a.tower++;a.peak=Math.max(a.peak,a.tower)}
  if(b.kind==='boss'){a.boss++;a.board=day();a.goods.ore=(a.goods.ore||0)+3}
  if(b.kind==='isle')a.trophy=true
  if(b.kind==='dungeon'||b.kind==='localGym'&&!a.clears.includes(b.id))a.clears.push(b.id)
  return 'Victoria · '+b.name
 }
 function open(houseIndex){
  const {el,body,dlg,btn,say,name,head}=AlbaUI.modal('Explorar Alba')
  const a=data(),s=advSave,town=valley.town(),area=valley.currentArea()
  ensurePartyIds()
  const section=(label,desc,parent=body)=>{const box=el(parent,'section');el(box,'h3',label);if(desc)el(box,'small',desc);return box}
  const pair=(parent=body)=>el(parent,'div','','pair70')
  const button=(parent,label,fn,ok=true,cls='')=>{const b=btn(parent,label,fn,cls);b.disabled=!ok;return b}
  const text=(parent,t)=>el(parent,'p',t)
  const title=(t,back=home)=>{
   dlg.classList.remove('hub73','walk73');dlg.onkeydown=null
   body.replaceChildren();name.textContent=t;say('');dlg.scrollTop=0
   previous=back;homeButton.hidden=!back
   document.body.dataset.alba70=t
  }
  let previous=null
  const homeButton=btn(head,'Atrás',()=>previous?.())
  head.insertBefore(homeButton,name)
  dlg.addEventListener('close',()=>{delete document.body.dataset.alba70})
  const update=(fn,msg='')=>{if(!persistAdventure())return say('No se pudo guardar. Exporta tu partida.');fn();say(msg)}
  const bal=()=>s.money.toLocaleString('es-ES')+' ₽'
  const ui={a,s,title,section,el,button,body,text,say,dlg,pair,town,home}
  function home(){
   title('Explorar Alba',null)
   const banner=section((town?.name||trips.find(t=>t.id===area)?.name||'Alba')+' · '+seasons[season()],AlbaCycle.caption()+' · '+bal()+' · '+a.title)
   banner.classList.add('vista70')
   if(a.event)button(banner,a.event+' →',()=>{
    const id=['Caravana extraviada','Semillas al viento','Brote de cuarzo','Mensajero cansado'].indexOf(a.event)
    a.event='';a.events++
    if(id===0)s.money+=125
    if(id===1)add('seed',3)
    if(id===2)add('ore',2)
    if(id===3)a.boost=now()+240
    update(home,['Ayudaste a la caravana · +125 ₽','Encontraste tres semillas','Recogiste dos minerales','El mensajero te dio comida · Marcha rápida durante 4 min'][id])
   },true,'primary70')
   const grid=pair()
   const pages=[
    ['Archipiélago','Regiones y fenómenos',()=>Frontier.expeditions(ui)],['Vivero','Crianza y genética',()=>Frontier.nursery(ui)],
    ['Destinos','Cuevas, casas e islas',places],['Circuito','Gimnasios, Liga y Torre',circuit],
    ['Compañeros','Vínculo y monturas',companions],['Entrenador','Misiones y talentos',missions],
    ['Hogar y taller','Construcción y cultivo',estate],['Mercado','Oficios, tienda y banco',market],
    ['Combates','Formaciones e informes',records],['Cámara','Fotos del valle',photo]]
   if(town){
    const n=Math.max(0,townId),id='local-'+n
    const theme=['Amanecer','Resina','Floración','Juncos','Zafiro','Bruma','Vendaval','Coral','Dunas','Raíces','Glaciar','Solsticio','Estuario','Seda','Perla','Pizarra'][n]
    const type=['NOR','BUG','PSY','GRA','ROC','GHO','FLY','WAT','GRO','GRA','ICE','FIR','ELE','BUG','WAT','ROC'][n]
    const lv=[4,40,41,42,43,14,19,28,22,70,72,74,76,8,10,12][n]
    const gym='Gimnasio '+theme
    pages.push([(a.clears.includes(id)?'◆ ':'')+gym,'Nv. '+lv+' · '+town.name,()=>{
     title(gym)
     const panel=section(town.name+' · Nv. '+lv,'Especialidad · '+(TN[type]||type)+' · '+(a.clears.includes(id)?'Insignia obtenida':'Consigue la insignia de '+theme))
     button(panel,'Desafiar al líder',()=>fight('localGym',gym,lv,Math.min(5,1+Math.floor(lv/14)),type,id),true,'primary70')
    }])
   }
   Atlas73.hub(ui,grid,pages)
  }
  function photo(){
   title('Modo fotografía')
   const pic=el(body,'canvas'),g=pic.getContext('2d'),src=$('vista')
   pic.width=src.width;pic.height=src.height
   const filter=el(body,'select');filter.setAttribute('aria-label','Filtro')
   for(const [n,f] of [['Natural','none'],['Atardecer','sepia(.45) saturate(1.25)'],['Tinta','grayscale(1) contrast(1.3)'],['Bosque','hue-rotate(22deg) saturate(1.3)']])filter.add(new Option(n,f))
   const zoom=el(body,'input');Object.assign(zoom,{type:'range',min:100,max:250,value:100});zoom.setAttribute('aria-label','Zoom')
   let caption=true
   function render(){
    const w=pic.width,h=pic.height,z=zoom.value/100
    g.filter=filter.value;g.drawImage(src,(1-1/z)*w/2,(1-1/z)*h/2,w/z,h/z,0,0,w,h)
    g.filter='none'
    if(caption){g.fillStyle='#082334c9';g.fillRect(0,h-w*.075,w,w*.075);g.fillStyle='#fff8e2';g.font='bold '+w*.029+'px system-ui';g.fillText((town?.name||area)+' · '+seasons[season()]+' · Día '+(day()+1),w*.025,h-w*.025)}
   }
   zoom.oninput=filter.onchange=render;render()
   button(body,'Mostrar u ocultar pie de foto',()=>{caption=!caption;render()})
   button(body,'Guardar PNG',()=>{const link=document.createElement('a');link.href=pic.toDataURL();link.download='Alba-'+Date.now()+'.png';link.click()},true,'primary70')
  }
  function fight(kind,label,lv,n,type,id){
   if(!s.party.some(m=>makeStoryMon(m).hp>0))return say('Cura primero a tu equipo.')
   const pool=D.map((r,i)=>({r,i})).filter(o=>!type||o.r.slice(1,3).includes(type))
   const foes=Array.from({length:n},(_,i)=>storyEntry((pool[(hash(label)+i*7)%pool.length]?.i??rnd(D.length))+1,clamp(lv+i,1,100)))
   challenge={kind,name:label,id}
   dlg.close();valley.leaveMenu()
   startStoryBattle('trainer',foes)
  }
  function circuit(){
   title('Circuito de Alba')
   const gyms=['Hoja','Brasa','Marea','Voltio','Cumbre','Umbría','Escarcha','Dragón']
   const types=['GRA','FIR','WAT','ELE','ROC','GHO','ICE','DRA']
   const badge=section('Medallas · '+a.badges+'/8','Cada victoria abre el siguiente gimnasio. El equipo combate con sus PS actuales. Perder cuesta hasta 100 ₽.')
   const grid=pair(badge)
   gyms.forEach((g,i)=>{
    const l=[5,9,15,22,29,36,45,54][i]
    button(grid,(a.badges>i?'◆ ':'◇ ')+g+' · Nv. '+l,()=>fight('gym',g,l,1+Math.floor(i/2),types[i]),a.badges===i,i===a.badges?'primary70':'')
   })
   const box=section('Liga · '+a.league+'/5',a.league>=5?'Campeonato superado. Puedes escalar la Torre.':'Gana ocho medallas para retar a los cuatro maestros y a la campeona.')
   if(a.league<5)button(box,['Aire','Metal','Mente','Tierra','Campeona'][a.league]+' · Nv. '+(60+a.league*5),()=>fight('league','Liga '+(a.league+1),60+a.league*5,5,['FLY','STE','PSY','GRO',null][a.league]),a.badges>=8)
   button(box,'Torre infinita · Planta '+(a.tower+1),()=>fight('tower','Planta '+(a.tower+1),80+Math.floor(a.tower/2),Math.min(6,3+Math.floor(a.tower/4))),a.league>=5)
   text(box,'Récord de la Torre · '+a.peak+' plantas. Una derrota reinicia la racha.')
   const world=section('Guardián errante · '+seasons[season()],'Cada día del valle aparece un rival de élite en el campo. Si empieza un turno con la mitad de sus PS o menos, sube ambas defensas una sola vez. Premio extra de 3 minerales.')
   button(world,a.board===day()?'Derrotado hoy':town?'Sal al campo para desafiarlo':'Desafiar · Nv. '+Math.min(100,Math.max(...s.party.map(m=>m.lv))+5),
    ()=>fight('boss','Guardián '+day(),Math.max(...s.party.map(m=>m.lv))+5,1,types[season()]),!town&&a.board!==day())
  }
  function records(){
   title('Formaciones e informes')
   const team=section('Formaciones','Guarda tres equipos. Al aplicar una formación, los miembros que sobren pasarán al PC y se recuperarán los que falten.')
   for(let i=0;i<3;i++){
    const row=pair(team)
    button(row,'Guardar '+(i+1),()=>{a.teams[i]=s.party.map(m=>m.uid);update(records,'Formación guardada.')})
    const saved=a.teams[i]
    button(row,'Usar '+(i+1),()=>{
     const reserve=s.boxes.flat().filter(Boolean)
     const order=saved.map(id=>s.party.find(m=>m.uid===id)||reserve.find(m=>m.uid===id))
     if(!order.every(Boolean)||new Set(order).size!==order.length)return say('Faltan miembros de esta formación.')
     if(order.length>6||!order.some(m=>makeStoryMon(m).hp))return say('Se necesita un compañero consciente.')
     const next=s.boxes.map(box=>box.map(m=>order.includes(m)?null:m))
     for(const m of s.party.filter(m=>!order.includes(m))){
      const box=next.find(b=>b.length<64||b.some(x=>x==null))
      if(!box)return say('No hay espacio suficiente en el PC.')
      const index=box.findIndex(x=>x==null)
      box[index<0?box.length:index]=m
     }
     const old={party:s.party,boxes:s.boxes}
     s.party=order;s.boxes=next
     if(!persistAdventure()){Object.assign(s,old);return say('No se pudo guardar el equipo.')}
     update(records,'Formación aplicada. Los demás esperan en el PC.')
    },Array.isArray(saved))
   }
   text(team,s.party.map(m=>D[m.id-1][0]).join(' · '))
   const log=section('Últimos combates','Se conservan los ocho informes más recientes.')
   for(const row of a.logs){
    const info=el(log,'details')
    el(info,'summary',row.rival+' · '+({win:'Victoria',loss:'Derrota',captured:'Captura',escaped:'Retirada'}[row.result]||row.result))
    text(info,row.turns+' rondas · '+row.damage+' PS infligidos · '+row.loss+' PS recibidos · '+row.hits+' impactos')
    if(row.analysis?.length){
     const details=el(info,'details')
     el(details,'summary','Decisiones del rival')
     for(const line of row.analysis)text(details,line)
    }
    for(const line of row.record)text(info,line)
   }
  }
  function missions(){
   title('Trayectoria')
   const d=Math.floor(Date.now()/86400000),w=Math.floor((d+3)/7)
   const jobs=section('Encargos del calendario','Los encargos diarios cambian a las 00:00 UTC. Los semanales se renuevan los lunes.')
   for(const [id,stamp,label,count,goal,gold] of [
    ['walk',d,'Explora el valle',Math.floor(a.walk),120,150],['wins',d,'Gana combates',a.wins,2,250],
    ['events',w,'Ayuda en eventos',a.events,4,500],['long',w,'Recorre caminos',Math.floor(a.walk),1800,900],
    ['group',w,'Completa rutas en grupo',a.group,2,700]]){
    const item=a.daily[id],progress=clamp(count-item.start,0,goal)
    text(jobs,(stamp===w?'Semana':'Hoy')+' · '+label+' · '+progress+'/'+goal)
    button(jobs,item.done?'Cobrado':'Cobrar '+gold+' ₽',()=>{if(!item.done){item.done=true;s.money+=gold;update(missions,'Recompensa cobrada.')}},progress>=goal&&!item.done)
   }
   const awards=[['Viajero',true],['Guía de Alba',a.walk>=300],['Excursionista',a.clears.length>0],['Líder',a.badges>=3],['Campeón',a.league>=5],['Navegante',a.trophy],['Cuidador',Object.values(a.pets).some(v=>v.bond>=40)],['Capitán',a.group>=1]]
   const accolades=section('Títulos','Elige el título que quieres llevar en el perfil.')
   const row=pair(accolades)
   for(const [n,ok] of awards)button(row,(ok?'◆ ':'◇ ')+n,()=>{a.title=n;update(missions,'Título equipado.')},ok&&a.title!==n)
   const points=1+Math.floor((s.playerXP||0)/300)+a.badges-a.skills.length
   const tree=section('Talentos · '+points+' puntos','Consigues un punto por medalla y cada 300 EXP de entrenador.')
   for(const [n,desc,req] of [['Paso ligero','Camina un 9 % más rápido.'],['Geología','Extrae un mineral adicional.','Paso ligero'],['Cultivo','Duplica la cosecha.'],['Cocina','La comida dura el doble.','Cultivo'],['Amistad','Mejora el vínculo al jugar.']]){
    const learned=a.skills.includes(n),locked=req&&!a.skills.includes(req)
    button(tree,(learned?'✓ ':'')+n+' · '+desc+(locked?' Requiere '+req+'.':''),()=>{a.skills.push(n);update(missions)},!learned&&!locked&&points>0)
   }
   persistAdventure()
  }
  function companions(){
   title('Compañeros')
   const list=section('Tu equipo','Elige a quién cuidar. Cada compañero tiene sus propias preferencias.')
   for(const m of s.party){
    const t=traits(m)
    const b=button(list,(a.follow===m.uid?'★ ':'')+(m.nickname||D[m.id-1][0])+' · '+t.nature,()=>care(m))
    el(b,'small','Tamaño '+Math.round(t.size*100)+' % · '+t.weight+' kg · Vínculo '+(a.pets[m.uid]?.bond||0))
   }
   const riding=section('Monturas','Consigue una, dos y tres medallas para desbloquearlas. La montura aérea planea sobre agua, pero no atraviesa estructuras.')
   for(const [i,id] of ['land','sea','air'].entries()){
    button(riding,(a.ride===id?'Desmontar · ':'')+['Corredor terrestre','Mantarraya marina','Planeador aéreo'][i],()=>{
     if(valley.onWater())return say('Desembarca antes de cambiar de montura.')
     a.ride=a.ride===id?'':id;update(companions)
    },a.badges>i)
   }
  }
  function care(m){
   title(m.nickname||D[m.id-1][0],companions)
   const pet=a.pets[m.uid]??={bond:0,joy:40,meal:-500},t=traits(m)
   const box=section(t.nature+' · Patio de juegos','Acaricia la huella deslizando el dedo por encima. En modo juego, toca seis estrellas antes de que desaparezcan.')
   const label=text(box,''),bar=el(box,'progress');bar.max=100
   const c=el(box,'canvas');c.width=340;c.height=170
   const g=c.getContext('2d')
   let playing=false,hits=0,x=170,y=90,distance=0,until=0,last,wait=0
   function paint(){
    if(!c.isConnected)return
    const at=performance.now()
    if(playing&&at>until){playing=false;say('Tiempo agotado. Vuelve a intentarlo.')}
    const bg=g.createLinearGradient(0,0,0,170);bg.addColorStop(0,'#91d2e8');bg.addColorStop(.58,'#fff1bf');bg.addColorStop(.59,'#93c87e');bg.addColorStop(1,'#4b9873')
    g.fillStyle=bg;g.fillRect(0,0,340,170)
    for(let i=0;i<52;i++){g.fillStyle=['#ffdc87','#fff8da','#6caa70'][i%3];g.fillRect(i*1247%338,106+i*39%61,3,3)}
    g.fillStyle='#0d3b4c';g.font='bold 15px system-ui'
    g.fillText(playing?'Estrellas '+hits+'/6 · '+Math.ceil((until-at)/1000)+' s':'Caricias · '+Math.min(100,Math.floor(distance/3))+' %',12,23)
    if(playing){
     g.font='bold 49px system-ui';g.textAlign='center';g.fillStyle='#9c5819';g.fillText('★',x,y+16);g.fillStyle='#ffe167';g.fillText('★',x,y+13);g.textAlign='left'
    }else{
     for(const [u,v,r] of [[0,16,34],[-38,-4,13],[-15,-28,15],[15,-28,15],[38,-4,13]]){
      g.beginPath();g.arc(170+u,90+v,r,0,7);g.fillStyle=at<wait?'#ffac92':'#21455a';g.fill()
     }
    }
    bar.value=pet.bond;label.textContent='Amistad '+pet.bond+'/100 · Felicidad '+pet.joy+'/100'
    if(playing||at<wait)requestAnimationFrame(paint)
   }
   function reward(k){
    pet.bond=Math.min(100,pet.bond+k+(a.skills.includes('Amistad')?2:0));pet.joy=Math.min(100,pet.joy+9)
    persistAdventure();say('¡Buen trabajo! Vínculo y felicidad mejorados.');albaSound.cue('purchase')
   }
   function point(e){const r=c.getBoundingClientRect();return [(e.clientX-r.left)*340/r.width,(e.clientY-r.top)*170/r.height]}
   const place=()=>{x=32+rnd(275);y=48+rnd(90)}
   c.onpointerdown=e=>{
    const [u,v]=point(e);last=[u,v];c.setPointerCapture(e.pointerId)
    if(playing&&performance.now()<until&&Math.hypot(x-u,y-v)<28){
     if(++hits===6){playing=false;reward(t.nature==='Juguetón'?10:6)}
     else place()
    }
   }
   c.onpointermove=e=>{
    if(playing||!last||!e.buttons||performance.now()<wait)return
    const [u,v]=point(e)
    if(Math.hypot(u-170,v-90)<54)distance+=Math.min(30,Math.hypot(u-last[0],v-last[1]))
    last=[u,v]
    if(distance>=300){distance=0;wait=performance.now()+800;reward(t.nature==='Sereno'?8:4)}
    paint()
   }
   c.onpointerup=c.onpointercancel=()=>last=null
   paint()
   const row=pair(box)
   button(row,'Jugar',()=>{if(playing)return;playing=true;hits=0;until=performance.now()+12000;place();paint()})
   button(row,'Alimentar · 1 baya',()=>{if(!get('berry'))return say('Cultiva bayas en Hogar y taller.');if(now()-pet.meal<60)return;add('berry',-1);pet.meal=now();reward(8);update(()=>care(m),'¡Compañero alimentado!')},now()-pet.meal>=60)
   button(box,a.follow===m.uid?'Dejar de seguir':'Que me siga',()=>{a.follow=a.follow===m.uid?'':m.uid;friend=null;update(()=>care(m))},true,'primary70')
  }
  const get=k=>Math.max(0,Math.floor(+a.goods[k]||0))
  const add=(k,n)=>a.goods[k]=get(k)+n
  const pay=amount=>{if(s.money<amount)throw Error('Saldo insuficiente.');s.money-=amount}
  const exp=k=>a.jobs[k]=(a.jobs[k]||0)+1
  const prof=k=>1+Math.floor((a.jobs[k]||0)/5)
  const townId=town?valley.towns().indexOf(town):0
  function places(){
   title('Destinos')
   button(body,'Viajar al archipiélago',()=>Frontier.expeditions(ui))
   const routes=section('Cueva de la Sal','Laberinto de tres plantas. Encuentra las tres runas en orden, recoge el mineral y alcanza la escalera. El trazado cambia cada día del valle.')
   button(routes,'Entrar en la cueva',()=>explore('cave',1),true,'primary70')
   button(routes,'Ruinas del reloj · Desafío',()=>explore('ruins',1))
   if(a.ferry)button(routes,'Navegar a la Isla del Velo',()=>explore('island',1))
   else text(routes,'Un cartógrafo de las ruinas dejó escondida una carta náutica.')
   const city=section(town?.name||'Fuera de la ciudad',town?'Visita una de las casas. Cada residente sigue su propio horario.':'Vuelve a un pueblo para entrar en sus casas.')
   if(town)for(const [i,n] of ['Casa de la guía','Taller del cantero','Casa del correo'].entries())button(city,n,()=>explore('house',i))
   const info=section('Los nuevos caminos','Las distancias se miden desde Villa Alba. El Atlas desbloquea el viaje al visitar cada lugar.')
   for(const t of valley.towns().slice(-3))text(info,t.name+' · '+Math.abs(t.x)+(t.x>0?' E':' O')+' · '+Math.abs(t.y)+(t.y>0?' S':' N'))
  }
  function explore(kind,level){
   if(kind==='house')return Atlas73.room(ui,level,places,null,townId)
   const house=kind==='house',island=kind==='island',ruin=kind==='ruins',cave=kind==='cave'
   const id=kind+'-'+day()+'-'+level,maze=house||island?null:layout(id)
   title(house?['Casa de la guía','Taller de piedra','Casa del correo'][level]:island?'Isla del Velo':ruin?'Ruinas del reloj':'Cueva · Planta '+level,places)
   const box=section(house?town.name:island?'La playa del faro':ruin?'Activa los tres relojes':'Encuentra las tres runas',house?'Acércate al residente y pulsa Hablar.':island?'Camina hasta el faro para desafiar al guardián.':'Orden de activación · 1 → 2 → 3. Las vetas doradas contienen minerales.')
   const c=el(box,'canvas');c.width=360;c.height=264
   const g=c.getContext('2d');g.imageSmoothingEnabled=false
   const at={x:1,y:1},phase=AlbaCycle.index()
   const npc={x:[4,10,8,3][(phase+level)%4],y:[3,4,7,7][phase]}
   const exit={x:13,y:9},stones=maze?.stones||[]
   let count=0,done=a.clears.includes(id),mined=a.clears.includes(id+'-ore')
   const distance=q=>Math.abs(q.x-at.x)+Math.abs(q.y-at.y)
   const status=text(box,'')
   const actions=pair(box)
   const interact=button(actions,house?'Hablar':'Examinar',inspect,true,'primary70')
   button(actions,'Salir',places)
   const pad=el(box,'div','','dpad70')
   for(const [label,dx,dy] of [['↑',0,-1],['←',-1,0],['↓',0,1],['→',1,0]])button(pad,label,()=>step(dx,dy))
   const can=(x,y)=>x>0&&x<14&&y>0&&y<10&&(!maze||maze.grid[y][x])&&(!house||!(y===2&&[3,4,9,10,11].includes(x)))
   function paint(){
    for(let y=0;y<11;y++)for(let x=0;x<15;x++){
     const u=x*24,v=y*24,k=hash(id+x+','+y)%3
     const rect=(i,j,w,h,col)=>{g.fillStyle=col;g.fillRect(u+i,v+j,w,h)}
     const floor=can(x,y)
     if(island){
      rect(0,0,24,24,floor?['#ffdc8a','#ffe19a','#ffde97'][k]:'#318ca4')
      rect(3,5+k*5,9,2,floor?'#efbb68':'#8ed8ca')
      if(!floor)rect(13,16-k*3,7,2,'#bef3df')
     }else if(house){
      rect(0,0,24,24,floor?'#8b5140':'#352c40');rect(1,0,23,22,floor?['#d39462','#dba06e','#dc9f62'][k]:'#643c3c')
      if(floor)rect(1,10,23,1,'#bb7956')
      if(y===0&&x%4===2){rect(2,2,20,19,'#fff9c6');rect(4,3,16,16,'#72c7df');rect(11,3,2,16,'#fff3be')}
      if(y===2&&!floor){rect(0,3,24,15,'#f4c078');rect(6,0,7,6,'#509987')}
      if(x>4&&x<10&&y>3&&y<8){rect(0,0,24,24,'#a54b4b');rect(7,7,9,9,'#d57b50')}
     }else{
      rect(0,0,24,24,floor?(ruin?'#63604e':'#37485b'):'#152534')
      if(!floor){
       rect(1,3,22,16,ruin?'#988662':'#465574');rect(2,1,19,8,ruin?'#c3ad79':'#66799a')
       rect(3,1,7,2,'#bdcfce');rect(7+k*3,11,8,4,'#243849')
      }else{rect(5+k*3,10,2,2,'#75858a');rect(13,3,4,2,'#243745')}
     }
    }
    function glyph(p,t,color){g.fillStyle='#132b3b';g.fillRect(p.x*24+2,p.y*24+1,20,21);g.fillStyle=color;g.font='bold 16px system-ui';g.textAlign='center';g.fillText(t,p.x*24+12,p.y*24+18)}
    if(!house)glyph(exit,island?'⚑':'↓','#ffc76c')
    stones.forEach((p,i)=>glyph(p,String(i+1),i<count||done?'#78edac':'#c4eeff'))
    if(maze&&!mined)glyph(maze.ore,'◆','#ffd75e')
    if(house)person(g,{...s.avatar,hat:2+level,shirt:level+1,hair:3+level},npc.x*24+12,npc.y*24+22,2,0,.85)
    person(g,s.avatar,at.x*24+12,at.y*24+22,2,0,.78)
    status.textContent=house?['Mara','Teo','Luz'][level]+' · '+['Prepara el día','Trabaja','Descansa','Duerme'][phase]:island?'Faro al sureste':(done?'Sala superada':'Runas · '+count+'/3')+' · Mineral '+get('ore')
    interact.textContent=house?'Hablar':distance(exit)<=1?(island?'Desafiar':cave&&level<3?'Descender':'Abrir cofre'):'Examinar'
   }
   let walking=0
   function step(dx,dy){
    walking++
    if(can(at.x+dx,at.y+dy)){at.x+=dx;at.y+=dy;say('');paint()}
   }
   function inspect(){
    if(house){
     if(distance(npc)>1)return say('Acércate un poco más.')
     if(phase===3)return say('Está durmiendo. Vuelve por la mañana.')
     const need=['berry','ore','seed'][level],n=['bayas','minerales','semillas'][level],key='favor-'+townId+'-'+level
     if(a.clears.includes(key))return say(['Gracias por ayudar con la huerta.','¡El puente vuelve a estar en pie!','Las semillas ya llegaron al vivero.'][level])
     if(get(need)<2)return say(['La helada dañó mi cosecha.','El puente perdió dos pilares.','El vivero necesita ayuda.'][level]+' Tráeme 2 '+n+' por 300 ₽.')
     if(confirm('¿Entregar 2 '+n+' por 300 ₽?')){add(need,-2);s.money+=300;a.clears.push(key);a.escorts++;persistAdventure();say('¡Encargo completado! +300 ₽')}
     return
    }
    if(maze&&!mined&&distance(maze.ore)<=1){
     mined=true;a.clears.push(id+'-ore');add('ore',a.skills.includes('Geología')?3:2);exp('Minería');persistAdventure();paint();return say('Veta recogida.')
    }
    if(!done&&count<stones.length){
     if(distance(stones[count])<=1){count++;paint();albaSound.cue('purchase');return say('Runa activada.')}
     return say('Busca la runa '+(count+1)+'.')
    }
    if(distance(exit)>1)return say('Busca la salida en la esquina sureste.')
    if(island)return a.trophy?say('Ya tienes el trofeo del faro.'):fight('isle','Faro del Velo',32,3,'WAT')
    if(!done){
     done=true;a.clears.push(id);s.money+=100*level
     if(ruin)a.ferry=true
     persistAdventure();paint()
    }
    if(cave&&level<3)return explore('cave',level+1)
    say(ruin?'Carta náutica desbloqueada. Visita la isla desde Destinos.':'Planta completada · Tesoro registrado.')
   }
   c.onclick=e=>{
    const r=c.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*15/r.width),y=Math.floor((e.clientY-r.top)*11/r.height)
    if(!can(x,y))return
    const q=[at],seen=new Set()
    for(const p of q){
     if(p.x===x&&p.y===y){
      const path=[]
      for(let r=p;r.parent;r=r.parent)path.unshift(r)
      const run=++walking
      function next(){
       if(run!==walking||!c.isConnected||!path.length)return
       const node=path.shift();at.x=node.x;at.y=node.y;paint()
       setTimeout(next,reducedFX()?15:70)
      }
      next();return
     }
     for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const next={x:p.x+u,y:p.y+v,parent:p},k=next.x+15*next.y
      if(can(next.x,next.y)&&!seen.has(k)){seen.add(k);q.push(next)}
     }
    }
   }
   dlg.onkeydown=e=>{
    if(!c.isConnected)return
    const k=e.key.toLowerCase(),i=['arrowup','arrowleft','arrowdown','arrowright','w','a','s','d'].indexOf(k)
    if(i>=0){e.preventDefault();pad.children[i%4].click()}
    if(k==='e'&&!e.repeat)inspect()
   }
   paint()
  }
  function estate(){
   title('Hogar y taller')
   const box=section(a.home?'Casa de '+a.home:'Una casa en Alba',bal()+' · '+(s.bag.wood||0)+' madera · '+get('ore')+' mineral')
   if(!a.home)button(box,'Comprar casa · 1.000 ₽',()=>{pay(1000);a.home=town.name;update(estate)},!!town&&s.money>=1000)
   else button(box,'Entrar y decorar',()=>build(false),true,'primary70')
   const camp=AlbaJournal.book().camp
   const outpost=section('Base y campamento · Nivel '+(a.camp||0),'Coloca la tienda desde el Diario. Vuelve junto a ella para construir tu base. Cada nivel aumenta la producción de la huerta.')
   if(camp){
    const near=valley.campInfo().distance<4
    button(outpost,'Construir y amueblar base',()=>build(true),near)
    button(outpost,'Mejorar · 2 maderas y 2 minerales',()=>{s.bag.wood-=2;add('ore',-2);a.camp=(a.camp||0)+1;update(estate)},near&&s.bag.wood>=2&&get('ore')>=2&&!(a.camp>=3))
   }else button(outpost,'Abrir Diario',()=>{dlg.close();AlbaJournal.open()})
   const resources=section('Huerta y cocina',get('seed')+' semillas · '+get('berry')+' bayas · '+get('meal')+' raciones')
   if(!a.crop)button(resources,'Plantar una semilla',()=>{add('seed',-1);a.crop=now()+90;exp('Huerta');update(estate)},get('seed')>0)
   else button(resources,'Cosechar · '+Math.max(0,a.crop-now())+' s de exploración',()=>{
    if(now()<a.crop)return say('Vuelve a explorar hasta que madure.')
    add('berry',(3+(a.camp||0))*(a.skills.includes('Cultivo')?2:1));a.crop=0;exp('Huerta');update(estate)
   })
   button(resources,'Preparar compota · 2 bayas',()=>{add('berry',-2);add('meal',1);exp('Cocina');update(estate)},get('berry')>=2)
   button(resources,'Comer · Marcha rápida +15 %',()=>{add('meal',-1);a.boost=Math.max(now(),a.boost||0)+(a.skills.includes('Cocina')?480:240);update(estate)},get('meal')>0)
   const craft=section('Mesa de trabajo','Consigue minerales en las cuevas y madera al talar.')
   for(const [name,k,cost,n] of [['Poción','potion','berry',2],['Superball','greatball','ore',2],['Revivir','revive','ore',4]]){
    button(craft,name+' · '+n+(cost==='ore'?' minerales':' bayas'),()=>{add(cost,-n);s.bag[k]=(s.bag[k]||0)+1;exp('Artesanía');update(estate,'Objeto guardado en la mochila.')},get(cost)>=n&&(s.bag[k]||0)<999&&!!STORY_ITEMS[k])
   }
  }
  function build(base){
   title(base?'Base del campamento':'Mi casa',estate)
   const cells=base?(a.base??={}):a.homes
   button(body,'Recorrer el interior',()=>Atlas73.room(ui,-1,()=>build(base),cells,townId))
   const box=section('Plano de construcción','Elige un mueble y toca una casilla. Pulsa Usar para interactuar. Retirar devuelve el mueble al inventario.')
   const grid=el(box,'div','','house70'),select=el(box,'select')
   const furniture={wall:'🧱 Muro',light:'🕯️ Lámpara',bed:'🛏️ Cama',plant:'🪴 Planta',chair:'🪑 Silla',aquarium:'🐟 Acuario',pet:'🐈 Gato',mat:'🟨 Alfombra'}
   const money=text(box,'')
   function render(){
    money.textContent=bal()+' · Cada pieza nueva cuesta 90 ₽'
    const old=select.value
    select.replaceChildren(new Option('Usar','use'),new Option('Retirar','remove'))
    for(const [id,n] of Object.entries(furniture))select.add(new Option(n+' · '+get(id)+' guardados',id))
    select.value=old||'use'
    grid.replaceChildren()
    for(let i=0;i<48;i++){
     const k=cells[i]
     const b=button(grid,k?furniture[k]?.split(' ')[0]:'',()=>{
      if(select.value==='use'){
       if(k==='bed'){healStoryTeam();say('Equipo recuperado.')}
       else if(k==='aquarium')aquarium()
       else if(k==='light')grid.classList.toggle('evening70')
       else if(k==='pet'){albaSound.cue('purchase');say('Tu gato ronronea.')}
       else if(k==='plant'){if(a.gift!==day()){a.gift=day();add('seed',1);persistAdventure();say('Recogiste una semilla.')}else say('La planta descansa hasta mañana.')}
       else say(furniture[k]||'Elige un mueble en la lista.')
       return
      }
      if(select.value==='remove'){if(k){add(k,1);delete cells[i]}}
      else{
       if(k)return say('Retira primero la pieza anterior.')
       if(get(select.value))add(select.value,-1)
       else pay(90)
       cells[i]=select.value
      }
      persistAdventure();render()
     })
     b.setAttribute('aria-label',(furniture[k]||'Casilla libre')+' '+(i+1))
    }
   }
   render()
   function aquarium(){
    title('Acuario',()=>build(base))
    const tank=section('Peces en casa','Toca un pez para devolverlo a la mochila.')
    for(const k of Object.keys(FISH_DATA)){
     const name=STORY_ITEMS[k].n
     if(get(k))button(tank,'🐟 '+name+' ×'+get(k),()=>{add(k,-1);s.bag[k]=(s.bag[k]||0)+1;update(aquarium)},(s.bag[k]||0)<999)
     if(s.bag[k])button(body,'Añadir '+name,()=>{add(k,1);s.bag[k]--;update(aquarium)})
    }
   }
  }
  function market(){
   title('Mercado y oficios')
   const trade=section(town?.name||'Camino comercial',bal()+' · '+get('seed')+' semillas · '+get('ore')+' minerales · '+get('berry')+' bayas')
   const wood=a.frontier.wood||{}
   if(Object.keys(wood).length){
    const yard=section('Aserradero','La madera de biomas difíciles se paga mejor. Cada toque vende una unidad.')
    for(const [key,count] of Object.entries(wood)){
     const price=Number(key.split(' · ')[1])
     if(!Number.isInteger(price)||price<1||price>200)continue
     button(yard,key+' ₽ · Tienes '+count,()=>{
      if(!wood[key]||!s.bag.wood)return
      wood[key]--;s.bag.wood--;s.money+=price;update(market)
     },!!town)
    }
   }
   const price=12+townId%5*3
   button(trade,'Comprar semillas · '+price+' ₽',()=>{pay(price);add('seed',1);update(market)},!!town)
   const merchant=valley.towns()[(day()*7)%valley.towns().length]
   text(trade,'La mercader Vega visita hoy '+merchant.name+'.')
   if(town===merchant)button(trade,'Cambiar una baya por dos semillas',()=>{add('berry',-1);add('seed',2);update(market)},get('berry')>0)
   const shop=section('Mi puesto','Deja productos a la venta para los vecinos. Cada venta tarda dos minutos de exploración.')
   if(!a.shop){
    for(const [id,n,v] of [['ore','Mineral',75],['berry','Bayas',30],['meal','Compota',90]]){
     const sale=v+townId*2+prof('Comercio')*3
     button(shop,n+' · Vender una unidad por '+sale+' ₽',()=>{add(id,-1);a.shop={amount:sale,until:now()+120};update(market)},get(id)>0&&!!town)
    }
   }else button(shop,'Recoger '+a.shop.amount+' ₽ · '+Math.max(0,a.shop.until-now())+' s',()=>{s.money+=a.shop.amount;exp('Comercio');a.shop=null;update(market)},a.shop.until<=now())
   const job=section('Mensajería y profesiones',Object.entries(a.jobs).map(([n])=>n+' Nv. '+prof(n)).join(' · ')||'Cada cinco trabajos mejoras un nivel.')
   if(a.delivery==null)button(job,'Aceptar envío · 400 ₽',()=>{a.delivery=townId===13?0:13;update(market)},!!town)
   else button(job,'Entregar en '+valley.towns()[a.delivery]?.name,()=>{a.delivery=null;s.money+=400;exp('Mensajería');update(market)},!!town&&townId===a.delivery)
   const row=pair()
   button(row,'Sastrería',clothes,!!town);button(row,'Banco Alba',bank)
  }
  function clothes(){
   title('Sastrería de Alba',market)
   const av={...s.avatar},box=section('Nueva combinación',bal()+' · Prueba un conjunto por 60 ₽. El editor gratuito sigue disponible.')
   const c=el(box,'canvas');c.width=260;c.height=132
   const g=c.getContext('2d')
   function draw(){g.fillStyle='#376776';g.fillRect(0,0,260,132);for(let i=0;i<3;i++)person(g,av,50+80*i,116,[1,2,3][i],0,2.35)}
   for(const k of ['style','hair','shirt','pants','outfit','hat','accessory']){
    const o=OPTIONS.find(v=>v.k===k),sel=el(box,'select')
    o.names.forEach((n,i)=>sel.add(new Option(o.label+' · '+n,i)))
    sel.value=av[k];sel.onchange=()=>{av[k]=+sel.value;draw()}
   }
   draw()
   button(box,'Guardar y vestir · 60 ₽',()=>{pay(60);a.wardrobe={...av};s.avatar=av;update(market)},s.money>=60)
   if(a.wardrobe)button(box,'Recuperar último conjunto',()=>{for(const k of ['style','hair','shirt','pants','outfit','hat','accessory'])s.avatar[k]=a.wardrobe[k];update(market)})
  }
  function bank(page='cuenta'){
   if(typeof page!=='string')page='cuenta'
   title('Banco Alba',houseIndex==='bank'?null:market)
   const b=s.bank,fmt=n=>n.toLocaleString('es-ES',{useGrouping:true})+' ₽'
   const box=section(a.goal?(a.goalName||'Mi meta'):'Cuenta personal')
   box.classList.add('vista70')
   const balances=pair(box)
   for(const [label,n] of [['En el banco',b.money],['En el bolsillo',s.money]]){
    const col=el(balances,'div')
    el(col,'small',label);el(col,'strong',fmt(n),'sum72')
   }
   if(a.goal){
    const bar=el(box,'progress');bar.max=a.goal;bar.value=b.money;bar.setAttribute('aria-label','Progreso de ahorro')
    text(box,b.money>=a.goal?'¡Meta cumplida! · '+fmt(a.goal):'Faltan '+fmt(a.goal-b.money)+' de '+fmt(a.goal))
   }
   const tabs=el(body,'div','','tabs72')
   for(const [id,label] of [['cuenta','Cuenta'],['ahorro','Ahorro'],['objetos','Objetos'],['registro','Historial']]){
    button(tabs,label,()=>bank(id)).setAttribute('aria-pressed',String(id===page))
   }
   function commit(fn){
    const old={money:s.money,bag:s.bag,bank:{...b},settings:{goal:a.goal,goalName:a.goalName,rate:a.rate,reserve:a.reserve,history:a.history.slice()}}
    const msg=fn()
    if(!persistAdventure()){
     s.money=old.money;s.bag=old.bag;Object.assign(b,old.bank);Object.assign(a,old.settings)
     return say('No se pudo guardar. Operación cancelada.')
    }
    refreshQuickItems();bank(page);say(msg)
   }
   function number(parent,label,value,min,max){
    const field=el(parent,'label',label,'num72')
    const input=el(field,'input')
    Object.assign(input,{type:'number',value,min,max,step:1,required:true,inputMode:'numeric'})
    return input
   }
   if(page==='cuenta'){
    const panel=section('Mover monedas',town?'Los depósitos se conservan si te noquean.':'Visita un pueblo para depositar o retirar.')
    const amount=number(panel,'Cantidad',100,1,Number.MAX_SAFE_INTEGER)
    const quick=el(panel,'div','','quick72')
    for(const [label,value] of [['100',100],['500',500],['Mitad del bolsillo',Math.floor(s.money/2)]]){
     button(quick,label,()=>{amount.value=value;preview()},value>0)
    }
    const after=text(panel,''),row=pair(panel)
    function move(sign){
     const n=amount.valueAsNumber,delta=n*sign
     if(!town||!amount.checkValidity()||!Number.isSafeInteger(n)||Math.min(s.money-delta,b.money+delta)<0||
        !Number.isSafeInteger(b.money+delta)||!Number.isSafeInteger(s.money-delta))return say('Revisa la cantidad y el saldo disponible.')
     commit(()=>{
      s.money-=delta;b.money+=delta
      const msg=(sign>0?'Depósito':'Retiro')+' · '+fmt(n)
      ledger(msg);return msg
     })
    }
    const put=button(row,'Depositar',()=>move(1),true,'primary70'),take=button(row,'Retirar',()=>move(-1))
    function preview(){
     const n=amount.valueAsNumber,valid=town&&amount.checkValidity()&&Number.isSafeInteger(n)
     put.disabled=!valid||n>s.money||!Number.isSafeInteger(b.money+n)
     take.disabled=!valid||n>b.money||!Number.isSafeInteger(s.money+n)
     after.textContent=!town?'':!put.disabled?'Si depositas, te quedan '+fmt(s.money-n)+' en el bolsillo.':!take.disabled?'Si retiras, quedan '+fmt(b.money-n)+' en el banco.':'Introduce una cantidad disponible.'
    }
    amount.oninput=preview;preview()
    button(body,a.rate?'Ahorro por victoria · '+a.rate+' %':'Configurar ahorro por victoria',()=>bank('ahorro'))
   }else if(page==='ahorro'){
    const panel=section('Ahorro por victoria','Solo se apartan monedas de los premios de aventura. El ahorro se detiene al alcanzar la meta y se reanuda si bajas de ella.')
    const label=el(panel,'input')
    Object.assign(label,{maxLength:28,value:a.goalName||'',placeholder:'Nombre de la meta'})
    label.setAttribute('aria-label','Nombre de la meta')
    const amount=number(panel,'Objetivo en monedas',a.goal||5000,1,999999999)
    const rates=el(panel,'div','','quick72')
    let rate=a.rate||0
    for(const n of [0,10,25,50]){
     const opt=button(rates,n?n+' %':'Sin ahorro',()=>{
      rate=n
      for(const child of rates.children)child.setAttribute('aria-pressed',String(child===opt))
     })
     opt.setAttribute('aria-pressed',String(rate===n))
    }
    button(panel,'Guardar meta',()=>{
     if(!amount.checkValidity())return say('Introduce un objetivo válido.')
     commit(()=>{a.goal=amount.valueAsNumber;a.goalName=label.value.trim();a.rate=rate;return 'Meta guardada.'})
    },true,'primary70')
    if(a.goal)button(panel,'Quitar meta y desactivar ahorro',()=>commit(()=>{a.goal=0;a.goalName='';a.rate=0;return 'Tu saldo se conserva.'}))
   }else if(page==='objetos'){
    const panel=section('Guardar excedentes',town?'Elige cuántas pociones y bolas conservar de cada tipo. Para retirar objetos, visita la sucursal.':'Visita un pueblo para guardar objetos.')
    const keep=number(panel,'Conservar por tipo',a.reserve??5,0,999)
    const list=el(panel,'div','','list72')
    const plan=()=>Object.keys(s.bag).filter(k=>Object.hasOwn(BALL_DATA,k)||Object.hasOwn(MEDICINE_HP,k))
     .map(k=>[k,Math.min(s.bag[k]-keep.valueAsNumber,999-(b.items[k]||0))]).filter(([,n])=>n>0)
    const send=button(panel,'Guardar en el banco',()=>{
     if(!town||!keep.checkValidity()||!plan().length)return
     commit(()=>{
      const rows=plan()
      a.reserve=keep.valueAsNumber;s.bag={...s.bag};b.items={...b.items}
      for(const [k,n] of rows){s.bag[k]-=n;b.items[k]=(b.items[k]||0)+n}
      const msg='Depósito · '+rows.map(([k,n])=>STORY_ITEMS[k].n+' ×'+n).join(', ')
      ledger(msg);return 'Objetos guardados.'
     })
    },true,'primary70')
    function preview(){
     const rows=keep.checkValidity()?plan():[]
     list.replaceChildren()
     send.disabled=!town||!rows.length
     for(const [k,n] of rows)text(list,STORY_ITEMS[k].n+' ×'+n+' → banco')
     if(!rows.length)text(list,keep.checkValidity()?'Sin excedentes con espacio disponible.':'Introduce un entero de 0 a 999.')
    }
    keep.oninput=preview;preview()
   }else{
    const panel=section('Últimos 20 movimientos')
    if(!a.history.length)text(panel,'Todavía no hay movimientos.')
    for(const line of a.history)text(panel,line)
   }
  }
  if(/^isle[0-4]$/.test(houseIndex))Frontier.journey(ui,Number(houseIndex.at(-1)))
  else if(houseIndex==='bank')bank()
  else if(Number.isInteger(houseIndex)&&town)explore('house',houseIndex)
  else home()
  return dlg
 }
 function saveReward(prize){
  const a=data(),bank=advSave.bank
  if(!a.rate||!Number.isSafeInteger(prize)||prize<=0||bank.money>=a.goal)return 0
  const n=Math.min(Math.floor(prize*a.rate/100),a.goal-bank.money)
  if(n>0){bank.money+=n;ledger('Ahorro por victoria · '+n+' ₽')}
  return n
 }
 function ledger(line){
  const a=data()
  a.history.unshift('Día '+(day()+1)+' · '+line)
  a.history.length=Math.min(20,a.history.length)
 }
 function layout(id){
  let seed=hash(id)
  const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)}
  const grid=Array.from({length:11},()=>Array(15).fill(false)),stack=[{x:1,y:1}],rooms=[]
  grid[1][1]=true
  while(stack.length){
   const {x,y}=stack.at(-1)
   const options=[[2,0],[-2,0],[0,2],[0,-2]].map(([u,v])=>({x:x+u,y:y+v})).filter(q=>q.x>0&&q.x<14&&q.y>0&&q.y<10&&!grid[q.y][q.x])
   if(!options.length){stack.pop();continue}
   const q=options[random(options.length)]
   grid[(y+q.y)/2][(x+q.x)/2]=grid[q.y][q.x]=true
   stack.push(q)
   if(q.x!==13||q.y!==9)rooms.push(q)
  }
  return {grid,stones:[rooms[4],rooms[15],rooms[28]],ore:rooms[20]}
 }
 return {open,saveReward,sight,scene,walk,season,pace,ecology,startFight,finish,log,flourish,layout,ledger,data}
})()
