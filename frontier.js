// Fauna, archipiélago y vivero. El reloj del valle es compartido en las salas.
const Frontier=(()=>{
 const hash=(x,y,z=0)=>{
  let h=Math.imul(x+173,374761393)^Math.imul(y+521,668265263)^Math.imul(z+11,1274126177)
  h=Math.imul(h^(h>>>13),1274126177)
  return (h^(h>>>16))>>>0
 }
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const sky=['Erupción','Tormenta eléctrica','Inundación','Eclipse']
 const events=['La lava corta atajos. Llegan especies de fuego.','Se cierran los pasos bajos. Llegan especies eléctricas.','La marea cubre los bajíos y acerca especies acuáticas.','Se abren grietas en la oscuridad. Llegan especies fantasma.']
 const regions=[
  ['Caldera Roja','FIR','ROC','#e08b51','#ae5748','#4e3242','#ff602d','#ffda64','dunes','Volcanes y coladas'],
  ['Cumbres de Nimbo','ELE','FLY','#99de99','#58b99a','#669dd1','#545a9d','#fff387','peak','Ciudad suspendida'],
  ['Fosa de Nácar','WAT','ICE','#57cabc','#308daa','#12496b','#193d7b','#ffb8a2','ocean','Arrecifes abisales'],
  ['Galerías de Ónice','GHO','ROC','#957fc4','#715598','#302b50','#160f31','#8ef3ec','cavern','Bosque subterráneo']
 ]
 function climate(){
  const seconds=Math.floor(AlbaCycle.time()/1000)
  return {index:Math.floor(seconds/240)%4,on:seconds%240>=150,left:seconds%240<150?150-seconds%240:240-seconds%240}
 }
 function skyName(){const c=climate();return c.on?sky[c.index]:''}
 const visitors=new Map()
 function eventSpecies(index,x,y){
  if(!visitors.has(index)){
   const ids=D.map((r,k)=>r.slice(1,3).includes(regions[index][1])?k+1:0).filter(id=>id&&!PURSUERS.has(id)&&!wildParents.has(id)&&D[id-1][3]<520)
   visitors.set(index,ids)
  }
  const ids=visitors.get(index)
  return ids[hash(x,y,index)%ids.length]||0
 }
 function overlay(g,time,n=sky.indexOf(skyName())){
  if(n<0)return
  g.save();g.resetTransform()
  const {width:w,height:h}=g.canvas
  g.fillStyle=['#d9412228','#42378238','#1390af33','#170f444f'][n]
  g.fillRect(0,0,w,h)
  const t=reducedFX()?0:time/1000
  if(n===3){
   g.shadowColor='#ffe9ae';g.shadowBlur=18;g.fillStyle='#ffdf98'
   g.beginPath();g.arc(w*.76,h*.19,w*.042,0,Math.PI*2);g.fill()
   g.shadowBlur=0;g.fillStyle='#261e49';g.beginPath();g.arc(w*.765,h*.186,w*.04,0,Math.PI*2);g.fill()
  }else{
   g.fillStyle=['#ffe194ab','#c4d7ff9c','#94eeed77'][n]
   const u=Math.max(1,Math.round(w/600))
   for(let i=0;i<(CFG.eco?18:55);i++){
    const x=(hash(i,9)%w+u*t*17)%w,y=(hash(i,4)%h+t*u*[44,190,12][n])%h
    g.fillRect(x,n?y:h-y,n===2?12*u:2*u,n===1?10*u:2*u)
   }
  }
  g.restore()
 }
 let report=[]
 function census(list){
  const gap=o=>Math.hypot(o.x-advSave.position.x,o.y-advSave.position.y)
  report=list.filter(o=>gap(o)<10).sort((a,b)=>gap(a)-gap(b)).slice(0,8)
 }
 function behavior(o,near,home,legal){
  const t=AlbaCycle.time()/1000,seed=hash(o.ax,o.ay)
  const kin=near.filter(q=>q.species===o.species||D[q.species-1][1]===D[o.species-1][1])
  const threat=near.find(q=>q.danger&&!o.danger),young=kin.find(q=>q.lv+4<=o.lv&&!q.danger)
  const parent=kin.find(q=>q.lv>=o.lv+4&&!q.danger),rival=near.find(q=>q.danger&&o.danger),prey=near.find(q=>!q.danger)
  const choose=(state,goal,run=false,rest=false)=>{
   o.life=state
   if(rest){o.wait=2;o.toX=o.x;o.toY=o.y}
   return {goal,run,rest}
  }
  if(rival&&Math.hypot(o.x-rival.x,o.y-rival.y)<3)return choose('Territorio',rival,o.lv<rival.lv||o.lv===rival.lv&&seed<hash(rival.ax,rival.ay))
  if(threat&&young)return choose('Protege',{x:(young.x+threat.x)/2,y:(young.y+threat.y)/2})
  if(threat)return choose('Se refugia',parent||threat,!parent)
  if(o.danger&&prey)return choose('Acecha',prey)
  if(!o.danger&&AlbaCycle.index()===3&&(Math.floor(t/16)+seed)%3!==0)return choose('Duerme',o,false,true)
  if(parent)return choose('Con su grupo',parent)
  if(young)return choose('Cuida',young)
  if(o.fedUntil>t)return choose('Descansa',o,false,true)
  if(!o.danger&&(seed+Math.floor(t/30))%3===0){
   for(let i=0;i<6;i++){
    const h=hash(o.ax,o.ay,i+Math.floor(t/30)),food={x:home.x+h%5-2,y:home.y+(h>>>8)%5-2}
    if(!legal(food.x,food.y,o.water))continue
    o.forage=food
    if(Math.hypot(food.x-o.x,food.y-o.y)<1.6){o.fedUntil=t+8;return choose('Come',o,false,true)}
    return choose('Busca comida',food)
   }
  }
  return kin.length?choose('Manada',kin[0]):choose('Migra',home)
 }
 function lifeMark(g,o,x,y){
  if(!o.life||o.encounter||o.alert||o.leaving||o.guardian)return
  const symbol={'Duerme':'zZ','Protege':'♥','Cuida':'♥','Come':'✦','Territorio':'!','Manada':'••','Se refugia':'»','Busca comida':'✦'}[o.life]
  if(!symbol)return
  g.save();g.font='bold 9px system-ui';g.textAlign='center';g.lineWidth=2
  g.strokeStyle='#173142';g.fillStyle=o.life==='Duerme'?'#b8efff':'#ffe491'
  g.strokeText(symbol,x+9,y-25);g.fillText(symbol,x+9,y-25)
  if(o.life==='Busca comida'&&o.forage){
   g.translate(x+(o.forage.x-o.x)*16,y+(o.forage.y-o.y)*16)
   g.fillStyle='#8f3536';g.fillRect(-3,-4,7,5);g.fillStyle='#ffb066';g.fillRect(-2,-4,4,3);g.fillStyle='#8adb72';g.fillRect(1,-6,4,2)
  }
  g.restore()
 }
 const fields=['atk','def','spa','spd','spe'],labels=['Ataque','Defensa','At. especial','Def. especial','Velocidad']
 const talents=['Velocista','Fortaleza','Ímpetu','Serenidad']
 function genes(m){
  const h=[...String(m.uid||m.id)].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261),v=m.lineage
  if(v&&Array.isArray(v.stats)&&v.stats.length===5&&[v.color,v.size,v.nature,v.skill,v.gen,...v.stats].every(Number.isInteger)&&v.stats.every(n=>n>=0&&n<=6)&&v.color>=-40&&v.color<=40&&v.size>=86&&v.size<=115&&v.skill>=0&&v.skill<4&&v.nature>=0&&v.nature<4&&v.gen>=2&&v.gen<=999)return v
  return {gen:1,size:86+h%30,color:(h%9-4)*8,nature:h%4,skill:(h>>6)&3,stats:fields.map((_,i)=>hash(h,i)%7)}
 }
 function inherit(left,right){
  const a=genes(left),b=genes(right),pick=(x,y)=>Math.random()<.5?x:y
  const lineage={gen:Math.min(999,Math.max(a.gen,b.gen)+1),nature:pick(a.nature,b.nature),skill:pick(a.skill,b.skill),
   size:pick(a.size,b.size),color:pick(a.color,b.color),stats:a.stats.map((x,i)=>pick(x,b.stats[i]))}
  let id=pick(left.id,right.id)
  for(let i=0;i<10&&wildParents.has(id);i++)id=wildParents.get(id)
  const child=storyEntry(id,1)
  const move=storyMoveNames(right).find(n=>storyMoveNames(left).includes(n)&&STORY_MOVE_DEX.has(n)&&!child.moves.includes(n)&&D[id-1].slice(1,3).concat('NOR').includes(STORY_MOVE_DEX.get(n).t))
  if(move)child.moves=[...child.moves.slice(0,3),move]
  return {...child,lineage}
 }
 function nursery(ui){
  const {title,section,el,button,body,text,say,a,s}=ui
  title('Vivero de Alba')
  const state=a.frontier
  const describe=(m,box)=>{
   const v=genes(m)
   const card=el(box,'div','','ped73'),icon=el(card,'div','','sp')
   spr(icon,m.id,false,1);icon.style.filter='hue-rotate('+v.color+'deg)'
   const details=el(card,'div')
   el(details,'b',D[m.id-1][0]+' · G'+v.gen)
   el(details,'small',talents[v.skill]+' · '+v.size+' % · Tono '+v.color+'°')
   el(details,'small',v.stats.map((n,i)=>labels[i]+' +'+n+' %').join(' · '))
  }
  if(state.egg?.mon&&D[state.egg.mon.id-1]){
   const egg=state.egg,n=clamp(Math.floor(a.walk-egg.start),0,120)
   const box=section('Incubadora · '+n+' / 120','Camina por el valle. Los dos compañeros permanecen contigo.')
   const bar=el(box,'progress');bar.max=120;bar.value=n
   text(box,egg.parents)
   if(n===120)describe(egg.mon,box)
   button(box,n<120?'Faltan '+(120-n)+' pasos':'Abrir huevo',()=>{
    if(state.egg!==egg||n<120)return
    if(!AlbaPC.available())return say('Haz espacio en el equipo o el PC.')
    const prev={party:s.party.slice(),boxes:s.boxes.map(b=>b.slice()),seenSpecies:s.seenSpecies,caughtSpecies:s.caughtSpecies}
    const dest=AlbaPC.receive(egg.mon);ensurePartyIds()
    for(const k of ['seenSpecies','caughtSpecies'])s[k]=[...new Set([...(s[k]||[]),egg.mon.id])]
    delete state.egg
    if(!persistAdventure()){Object.assign(s,prev);state.egg=egg;return say('No se pudo guardar. El huevo se conserva.')}
    nursery(ui);say('¡Nació '+D[egg.mon.id-1][0]+'! · '+dest);albaSound.cue('hatch')
   },n===120,'primary70')
   return
  }
  const box=section('Elegir pareja','Elige dos compañeros distintos. Nacerá la primera etapa de una de sus familias. Hereda tamaño, tono, carácter, talento, atributos y un movimiento compartido si es compatible.')
  if(s.party.length<2)return text(box,'Necesitas dos compañeros en el equipo.')
  const picks=[0,1].map(i=>{
   const pick=el(box,'select')
   pick.setAttribute('aria-label','Compañero '+(i+1))
   s.party.forEach((m,k)=>pick.add(new Option((k+1)+' · '+(m.nickname||D[m.id-1][0])+' · Nv. '+m.lv,k)))
   pick.value=i;pick.onchange=render;return pick
  })
  const list=el(box,'div')
  const start=button(box,'Incubar un huevo',()=>{
   const [x,y]=picks.map(p=>s.party[+p.value])
   if(state.egg||x===y)return
   state.egg={start:a.walk,parents:D[x.id-1][0]+' × '+D[y.id-1][0],mon:inherit(x,y)}
   if(!persistAdventure()){delete state.egg;return say('No se pudo guardar.')}
   nursery(ui)
  },true,'primary70')
  function render(){
   list.replaceChildren();start.disabled=picks[0].value===picks[1].value
   for(const p of picks)describe(s.party[+p.value],list)
  }
  render()
  text(body,'Los rasgos de primera generación son potenciales. Las bonificaciones se aplican a las crías en la aventura. Velocista mejora la velocidad, Fortaleza la defensa, Ímpetu el ataque y Serenidad la defensa especial.')
 }

 regions.push(['Gran Confluencia','NOR','NOR','#9bce7d','#518a70','#287a98','#7d6489','#ffdb76','glade','Todas las especies del catálogo'])
 const atlas=new Image(),posts=[1,3,4]
 const charts=regions.map((_,i)=>{
  const w=i===4?241:61,h=i===4?181:43
  const anchors=[[3,9],[Math.floor(w*.31),i%2?5:h-7],[Math.floor(w/2),Math.floor(h/2)],[Math.floor(w*.71),i%2?h-6:6],[w-5,Math.floor(h*(i%2?.29:.75))]]
  const roads=new Set(),encounters=[],tiles=new Map()
  function line(x,y,a,b){
   roads.add(x+y*w)
   while(a!==x||b!==y){x+=Math.sign(a-x);y+=Math.sign(b-y);roads.add(x+y*w)}
  }
  let [x,y]=anchors[0]
  for(const [a,b] of anchors.slice(1)){
   line(x,y,a,y);line(a,y,a,b);x=a;y=b
  }
  if(i===4){
   for(let a=5;a<w;a+=9)line(a,2,a,h-3)
   for(let b=3;b<h;b+=7)line(2,b,w-3,b)
  }else{
   line(3,9,3,Math.floor(h/2));line(3,Math.floor(h/2),w-5,Math.floor(h/2))
  }
  const spots=i===4?[...roads].sort((a,b)=>hash(a,9)-hash(b,9)):roads
  for(const k of spots){
   const x=k%w,y=Math.floor(k/w)
   if(anchors.every(([a,b])=>Math.abs(a-x)+Math.abs(b-y)>2)&&encounters.every(([a,b])=>Math.abs(a-x)+Math.abs(b-y)>3)){
    tiles.set(k,encounters.length);encounters.push([x,y])
    if(encounters.length>=(i===4?D.length:18))break
   }
  }
  return {w,h,anchors,roads,encounters,tiles}
 })
 function terrain(i,x,y,storm){
  const {w,h,anchors,roads}=charts[i]
  if(x<0||x>=w||y<0||y>=h)return 0
  if(roads.has(x+y*w))return 2
  const n=hash(x,y,i),island=anchors.some(([a,b])=>Math.hypot(x-a,(y-b)*(i===1?1.25:1))<7+n%4)
  if(!island&&i!==4)return i===3?5:0
  if(i===4&&!island&&hash(x>>3,y>>3)%7===0)return 0
  if(n%8===0)return 5
  if(storm&&n%4===1)return 4
  return 1
 }
 function tile(g,i,x,y,k,u,v,t){
  const area=i===4?hash(x>>4,y>>4)%5:i
  const [,,,base,edge,deep,lava,light]=regions[area],n=hash(x,y,i)
  const r=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(u+a,v+b,w,h)}
  r(0,0,24,24,k===0?deep:k===4?lava:k===5?deep:k===2?edge:base)
  if(!k||k===4){
   const a=(n%13+Math.floor(t/800))%13
   r(a,5+n%14,6+n%6,2,k===4?light:'#ffffff33')
   if(area===1&&k===0){r(0,7+n%8,24,7,'#e1fcff60');r(5,3+n%8,13,4,'#faffff70')}
   if(area===2){r(a+2,4,2,3,'#a4fbffbb');r(a+5,9,3,3,'#a4fbff88')}
  }else if(k===2){
   r(0,1,24,2,'#ffe7aa80');r(0,20,24,3,'#1c29433a')
   for(let j=0;j<3;j++)r(j*8,0,1,24,'#29124544')
   r(3,6,2,2,light);r(19,16,2,2,light)
  }else if(k===5){
   r(1,6,22,16,'#141f38');r(3,3,18,14,edge);r(6,1,11,9,base)
   if(area===0){r(4,3,15,4,lava);r(8,3,7,2,light);r(13,7,3,8,lava)}
   if(area===1){r(6,5,13,13,'#fff1d1');r(9,0,7,4,lava);r(11,10,4,8,deep)}
   if(area===2){r(10,7,4,14,light);r(5,7,14,4,light);r(4,3,3,8,light);r(16,1,4,9,light)}
   if(area===3){r(9,0,5,15,light);r(6,5,3,7,'#bba5ff');r(10,1,2,8,'#ffffff')}
  }else{
   r(4+n%12,3+n%14,4,2,'#fff4c04c');r(2,16,3,2,'#15303e38')
   if(n%3===1){r(16,9,2,6,edge);r(14,7,2,6,edge);r(18,6,3,5,edge);r(15,6,3,2,light)}
   if(terrain(i,x,y+1,false)===0){r(0,18,24,6,edge);r(0,22,24,2,'#172d4466')}
  }
 }
 function expeditions(ui){
  const {a,title,section,button,text,body}=ui
  title('Archipiélago')
  const c=climate()
  const box=section(c.on?sky[c.index]+' en el valle':'Próximo fenómeno · '+sky[c.index],(c.on?'Termina':'Comienza')+' en '+c.left+' s de exploración. '+events[c.index])
  text(box,'Cada mapa tiene su propio equipo y PC. El equipo del valle se guarda al viajar y se recupera al volver.')
  for(const [i,r] of regions.entries()){
   const done=a.frontier['r'+i]?.lit||0
   const b=button(body,r[0],()=>journey(ui,i),true,'region73')
   b.style.setProperty('--isle',r[4]);b.style.setProperty('--rim',r[7])
   ui.el(b,'small',r[9]+' · '+(sky[i]||'241 × 181')+' · '+posts.filter(k=>done&(1<<k)).length+'/3')
  }
  const book=section('Fauna cercana del valle','En solitario puedes observar descanso, alimentación, grupos y defensa del territorio.')
  for(const o of report)text(book,D[o.species-1][0]+' · '+(o.hunting?'En persecución':o.life||'Explora'))
 }
 const team=s=>({party:s.party,boxes:s.boxes,boxIndex:s.boxIndex})
 function travel(a,s,id,starter){
  const f=a.frontier
  f.rosters??={}
  if(f.active===id)return true
  if(f.active||s.pending52)return false
  const source=team(s),target=f.rosters[id]||{party:[storyEntry(starter,7)],boxes:Array.from({length:30},()=>[]),boxIndex:0}
  if(!target.party?.length||!Array.isArray(target.boxes))return false
  f.active=id;f.valley=source;delete f.rosters[id]
  Object.assign(s,target);ensurePartyIds()
  if(!persistAdventure()){f.rosters[id]=target;Object.assign(s,source);delete f.valley;delete f.active;return false}
  return true
 }
 function dock(a,s){
  const f=a.frontier
  if(!f.active||!f.valley)return
  f.rosters[f.active]=team(s)
  Object.assign(s,f.valley);delete f.valley;delete f.active
  refreshQuickItems();persistAdventure()
 }
 let resume=null
 function endTrip(result){
  if(!resume||resume.save!==advSave)return
  if(result==='win'||result==='captured')resume.map.gone[resume.slot]=true
  resume.finished=true
 }
 function reopen(){
  if(!resume?.finished)return
  const r=resume;resume=null
  if(r.save===advSave)Horizons.open('isle'+r.i)
 }
 function journey(ui,i){
  const {a,s,dlg,title,section,button,el,text,say,pair}=ui
  const {anchors,encounters,w,h,roads,tiles}=charts[i]
  const region=regions[i],id='r'+i,c=climate()
  const map=a.frontier[id]??={x:3,y:9,steps:c.on&&c.index===i?12:0,lit:0,gone:{}}
  const day=Math.floor(AlbaCycle.period()/4)
  if(map.day!==day){map.day=day;map.gone={}}
  const storm=()=>map.steps%36>=12&&map.steps%36<26
  const can=(x,y)=>[1,2].includes(terrain(i,x,y,storm()))
  if(!can(map.x,map.y)){map.x=3;map.y=9}
  const pools=[region[2],region[1]].map(type=>D.map((d,j)=>d.slice(1,3).includes(type)?j+1:0).filter(id=>id&&D[id-1][3]<540&&!wildParents.has(id)))
  const starter=i===4?s.starter:pools[1][0]||1
  if(!travel(a,s,id,starter))return say('No se pudo guardar tu equipo. Comprueba el espacio disponible.')
  let running=true
  function depart(){
   if(!running)return
   running=false;move++
   if(!resume&&advSave===s)dock(a,s)
  }
  dlg.addEventListener('close',depart,{once:true})
  const back=()=>{depart();expeditions(ui)}
  title(region[0],back)
  const panel=section(region[9]),status=text(panel,''),canvas=el(panel,'canvas','','map73')
  canvas.width=360;canvas.height=264;canvas.tabIndex=0;canvas.setAttribute('aria-label','Mapa de '+region[0])
  const g=canvas.getContext('2d');g.imageSmoothingEnabled=false
  const hint=text(panel,''),row=pair(panel)
  const action=button(row,'Examinar',inspect,true,'primary70')
  button(row,'PC regional',()=>{AlbaPC.open(()=>{paint();canvas.focus()});$('pc57').querySelector('h2').textContent='PC · '+region[0]})
  const pad=el(panel,'div','','dpad70')
  let move=0,dir=2,originX,originY
  const dirs=[[0,-1],[-1,0],[0,1],[1,0]]
  for(const [j,label] of ['↑','←','↓','→'].entries())button(pad,label,()=>{move++;step(j)})
  button(row,'Descansar',()=>{healStoryTeam();say('Equipo regional recuperado.')})
  button(panel,'Volver al puerto',back)
  function species(j){
   if(i===4)return j+1
   const pool=pools[storm()?1:0]
   return pool[hash(i,j,day)%pool.length]||1
  }
  const near=([x,y])=>Math.abs(map.x-x)+Math.abs(map.y-y)<=1
  const target=()=>encounters.findIndex((point,j)=>!map.gone[j]&&near(point))
  const beacon=()=>posts.find(k=>near(anchors[k]))
  function paint(){
   const now=reducedFX()?0:performance.now()
   originX=clamp(map.x-7,0,w-15);originY=clamp(map.y-5,0,h-11)
   for(let y=0;y<11;y++)for(let x=0;x<15;x++){
    const u=x+originX,v=y+originY
    tile(g,i,u,v,terrain(i,u,v,storm()),x*24,y*24,now)
   }
   for(const k of posts){
    const [x,y]=anchors[k],u=(x-originX)*24,v=(y-originY)*24
    g.fillStyle='#293351';g.fillRect(u+4,v+3,16,19);g.fillStyle='#ffeabd';g.fillRect(u+8,v,8,18)
    g.fillStyle=map.lit&1<<k?'#59ff94':'#ff9b41';g.fillRect(u+5,v-5,14,10)
    g.fillStyle='#fffbd1';g.fillRect(u+8,v-3,5,3)
   }
   if(!atlas.src)atlas.src=FU
   encounters.forEach(([x,y],j)=>{
    if(map.gone[j]||Math.abs(x-map.x)>15||Math.abs(y-map.y)>11)return
    const k=species(j)-1,u=(x-originX)*24,v=(y-originY)*24
    g.fillStyle='#152e4377';g.fillRect(u+3,v+17,18,4)
    if(atlas.naturalWidth)g.drawImage(atlas,k%20*64,Math.floor(k/20)*64,64,64,u-5,v-12+Math.round(Math.sin(now/360+j)),34,34)
   })
   const x=(map.x-originX)*24+12,y=(map.y-originY)*24+22
   g.strokeStyle='#fff5b0';g.lineWidth=2;g.strokeRect(x-10,y-20,20,20)
   person(g,s.avatar,x,y,[0,3,2,1][dir],0,.82)
   const phase=i===4?Math.floor(map.steps/36)%4:i
   if(storm())overlay(g,now,phase)
   g.fillStyle='#081c32d9';g.fillRect(287,4,70,50)
   g.fillStyle=region[3]
   for(const z of roads)g.fillRect(290+(z%w)*64/w,7+Math.floor(z/w)*44/h,1,1)
   for(const k of posts){const [x,y]=anchors[k];g.fillStyle=map.lit&1<<k?'#27ff79':'#ff9842';g.fillRect(289+x*64/w,6+y*44/h,4,4)}
   g.fillStyle='#fff';g.fillRect(289+map.x*64/w,6+map.y*44/h,3,3)
   const left=map.steps%36,remaining=(left<12?12:left<26?26:48)-left
   status.textContent=(storm()?sky[phase]+' · quedan ':'Calma · alerta en ')+remaining+' pasos · Faros '+posts.filter(k=>map.lit&1<<k).length+'/3'
   const k=beacon(),j=target()
   action.disabled=!k&&j<0||!!k&&!!(map.lit&1<<k)
   action.textContent=k?(map.lit&1<<k?'Faro activo':'Encender faro'):j>=0?'Combatir':'Examinar'
   hint.textContent=k?'Enciende tres faros para recibir 600 ₽ y tres minerales.':j>=0?D[species(j)-1][0]+' · Encuentro salvaje':'Toca el mapa o usa las flechas. Sigue los puentes hacia los faros naranjas.'
  }
  function inspect(){
   move++
   const k=beacon(),j=target()
   if(k&&!(map.lit&1<<k)){
    map.lit|=1<<k
    const done=posts.every(n=>map.lit&1<<n)
    if(done){s.money+=600;a.goods.ore=(a.goods.ore||0)+3}
    if(!persistAdventure()){
     if(done){s.money-=600;a.goods.ore-=3}
     map.lit^=1<<k;return say('No se pudo guardar.')
    }
    say(done?'¡Ruta completa! +600 ₽ y 3 minerales.':'Faro encendido.');paint();return
   }
   if(j<0||k)return
   if(!s.party.some(m=>makeStoryMon(m).hp>0))return say('Cura a tu equipo antes de combatir.')
   const mon=storyEntry(species(j),clamp(Math.max(...s.party.map(m=>m.lv))+i-1,2,100))
   resume={save:s,i,map,slot:j};running=false
   dlg.close();valley.leaveMenu();s.trip=region[8]
   startStoryBattle('wild',[mon],null,i===2)
  }
  function step(j){
   const [dx,dy]=dirs[j]
   if(!can(map.x+dx,map.y+dy))return false
   dir=j;map.x+=dx;map.y+=dy;map.steps++
   if(!can(map.x,map.y)){map.x-=dx;map.y-=dy}
   if(map.steps%36===12)say(events[i===4?Math.floor(map.steps/36)%4:i])
   if(map.steps%36===26)say('El paso vuelve a estar despejado.')
   paint()
   if(map.steps%8===0)persistAdventure()
   return true
  }
  canvas.onclick=e=>{
   const bounds=canvas.getBoundingClientRect(),x=originX+Math.floor((e.clientX-bounds.left)*15/bounds.width),y=originY+Math.floor((e.clientY-bounds.top)*11/bounds.height)
   const id=++move,q=[{x:map.x,y:map.y,path:[]}],seen=new Set()
   for(const p of q){
    if(p.x===x&&p.y===y){
     if(!p.path.length)return inspect()
     function next(){
      if(!running||!canvas.isConnected||id!==move||!p.path.length)return
      if(step(p.path.shift()))setTimeout(next,reducedFX()?20:85)
     }
     return next()
    }
    dirs.forEach(([dx,dy],j)=>{
     const x=p.x+dx,y=p.y+dy,key=x+w*y
     if(!seen.has(key)&&can(x,y)&&Math.abs(x-map.x)<20&&Math.abs(y-map.y)<18){seen.add(key);q.push({x,y,path:p.path.concat(j)})}
    })
   }
   say('Busca una casilla libre o una pasarela.')
  }
  dlg.onkeydown=e=>{
   if(!canvas.isConnected||!running)return
   const j=['arrowup','arrowleft','arrowdown','arrowright','w','a','s','d'].indexOf(e.key.toLowerCase())
   if(j>=0){e.preventDefault();move++;step(j%4)}
   if(e.key.toLowerCase()==='e'&&!e.repeat)inspect()
  }
  paint();canvas.focus({preventScroll:true})
  const timer=setInterval(()=>{
   if(!running||!canvas.isConnected){clearInterval(timer);return}
   if(!document.hidden)paint()
  },CFG.eco||reducedFX()?600:170)
 }

 function impact(c,t,w,h,x,src,dst){
  if(!CFG.advanced||CFG.eco||reducedFX()||x.miss||x.phase==='status'||x.phase==='charge')return
  const q=clamp((t-.58)/.42,0,1),p=FX34[x.t]||FX34.NOR,power=clamp((x.p||40)/80,.4,1.35)
  if(q===0||q===1)return
  const seed=[...String(x.n||x.t)].reduce((v,s)=>hash(v,s.charCodeAt(0)),0)
  c.save();c.translate(dst.x,dst.y);c.globalAlpha=(1-q)*.8
  for(let i=0;i<16;i++){
   const k=hash(i,seed),a=Math.PI*(k%100)/100,speed=(25+k%36)*power
   c.fillStyle=p[i%3]
   c.fillRect(Math.cos(a)*speed*q,-Math.sin(a)*speed*q+34*q*q,1+k%3,x.t==='WAT'||x.t==='ICE'?4:2)
  }
  c.strokeStyle=p[1];c.lineWidth=1.5
  c.beginPath();c.ellipse(0,12,7+q*40*power,2+q*8,0,0,Math.PI*2);c.stroke();c.restore()
 }
 function camera(x,duration){
  if(!CFG.advanced||CFG.eco||reducedFX()||x.miss||x.phase==='status'||x.phase==='charge')return
  const bg=$('bg'),front=x.s===G.me,palette=FX34[x.t]||FX34.NOR
  const power=clamp((x.p||40)/90,.45,1.15)
  bg.animate([{scale:'1'},{scale:String(1+.085*power),translate:(front?'-2%':'2%')+' 0',offset:.56},{scale:'1.025',offset:.8},{scale:'1'}],{duration,easing:'ease-in-out'})
  const pf=$(front?'pf2':'pf1')
  pf.animate([{filter:'none'},{filter:'drop-shadow(0 0 7px '+palette[1]+')',offset:.18},{filter:'none'}],{duration:duration*.42,delay:duration*.58})
  const stamp=G
  setTimeout(()=>{
   if(G!==stamp||!$('s_bat').classList.contains('on'))return
   const type=x.t||'NOR',color=palette[1]
   let scars=bg.querySelector('.scars73')
   if(!scars){
    scars=document.createElement('canvas');scars.width=320;scars.height=180
    scars.className='scars73';scars.style.cssText='width:100%;height:100%;pointer-events:none;image-rendering:pixelated'
    bg.append(scars)
   }
   const g=scars.getContext('2d')
   g.save();g.globalCompositeOperation='destination-out';g.fillStyle='#0006';g.fillRect(0,0,320,180);g.restore()
   g.save();g.translate(front?235:79,front?99:152)
   for(let i=0;i<20;i++){
    const n=hash(i,x.p||0,type.charCodeAt(0)),a=i*2.4,r=18+n%52
    const u=Math.cos(a)*r,v=Math.sin(a)*r*.32
    g.fillStyle=i%3?color+'a8':palette[2]+'b8'
    if(type==='WAT'||type==='ICE'){
     g.beginPath();g.ellipse(u,v,4+n%9,1+n%3,0,0,Math.PI*2);g.fill()
    }else if(type==='FIR'||type==='GRA'){
     g.fillRect(u,v,4,3);g.fillRect(u+1,v-3,2,3)
    }else{
     g.strokeStyle=i%3?color+'bb':'#21344799';g.beginPath();g.moveTo(u*.54,v*.54);g.lineTo(u*.73-4,v*.72);g.lineTo(u,v);g.stroke()
    }
   }
   g.restore();bg.style.backgroundColor=color+'37';bg.style.backgroundBlendMode='soft-light'
   pf.style.boxShadow='inset 0 -4px 7px '+color+'88'
  },duration*.6)
 }
 function resetScene(){
  const bg=$('bg');bg.querySelector('.scars73')?.remove();bg.style.backgroundColor='';bg.style.backgroundBlendMode=''
  for(const id of ['pf1','pf2'])$(id).style.boxShadow=''
 }
 return {charts,climate,eventSpecies,skyName,overlay,lifeMark,census,behavior,expeditions,journey,endTrip,reopen,nursery,genes,inherit,terrain,impact,camera,resetScene,travel,dock}
})()

// Solo el anfitrión escribe en el plano. Las casas privadas se comparten como copias de solo lectura.
const Village=(()=>{
 const keys=['','wall','light','bed','plant','chair','aquarium','pet','mat','cabin','bridge','well','farm','table','tree']
 const names=['Retirar','Muro','Farol','Cama','Maceta','Silla','Acuario','Gato','Alfombra','Casa','Puente','Pozo','Huerto','Mesa','Árbol']
 const icons=['','🧱','🏮','🛏️','🪴','🪑','🐠','🐈','🟨','🏠','🌉','🪣','🌻','🪵','🌳']
 const empty='0'.repeat(48),valid=s=>typeof s==='string'&&/^[0-9a-e]{48}$/.test(s)
 let me=0,owner=0,peers=[],board=empty,edit='',share=false,ack={},active=null,room='',locked=false
 function clear(){
  me=owner=0;peers=[];board=empty;edit=room='';share=locked=false;ack={}
  active?.dlg.close()
 }
 function packet(){
  if(!me)return ''
  const a=Horizons.data()
  const house=share&&a.home?Array.from({length:48},(_,i)=>Math.max(0,keys.indexOf(a.homes[i])).toString(16)).join(''):''
  return [house,owner===me?board:'',owner===me?Object.values(ack).join('.'):'',edit,owner===me&&locked?'1':'0'].join('|')
 }
 const parts=p=>typeof p?.v73==='string'&&p.v73.length<=210?p.v73.split('|'):[]
 function apply(index,old,next){
  if(board[index]!==old||old!=='0'&&next!=='0')return false
  const a=Horizons.data(),before=a.frontier.village
  const after=board.slice(0,index)+next+board.slice(index+1)
  a.frontier.village=after
  if(!persistAdventure()){a.frontier.village=before;active?.say('No se pudo guardar el plano.');return false}
  board=after;return true
 }
 function update(r){
  const first=room!==r.code
  if(first){clear();room=r.code}
  peers=r.peers
  if(owner!==r.hostId){ack={};edit='';locked=false}
  owner=r.hostId;me=r.id
  if(me===owner){
   if(first){const saved=Horizons.data().frontier.village;board=valid(saved)?saved:empty}
   for(const peer of peers){
    const proposal=parts(peer)[3]
    if(!/^[a-z0-9]{6}[0-4][0-9][0-9a-e]{2}$/.test(proposal))continue
    const key=proposal.slice(0,6),index=Number(proposal.slice(6,8))
    if(index>=48||ack[peer.id]?.startsWith(key))continue
    const ok=!locked&&apply(index,proposal[8],proposal[9])
    ack[peer.id]=key+(ok?'s':'n')
   }
  }else{
   const [,plan,answers,,lock]=parts(peers.find(p=>p.id===owner))
   if(valid(plan))board=plan
   locked=lock==='1'
   if(edit){
    const reply=answers?.split('.').find(x=>x.startsWith(edit.slice(0,6)))
    if(reply){active?.say(reply.endsWith('s')?'Plano actualizado.':'La casilla cambió o está bloqueada.');edit=''}
   }
  }
  if(r.game&&active)active.dlg.close()
  else active?.render()
 }
 function open(){
  if(!me||active)return
  const ui=AlbaUI.modal('Barrio de la sala')
  const {dlg,body,el,btn,say}=ui
  const select=el(body,'select');select.setAttribute('aria-label','Lugar para visitar')
  const note=el(body,'small'),grid=el(body,'div','','house70 village73'),controls=el(body,'div','','pair70')
  const tool=el(controls,'select');tool.setAttribute('aria-label','Pieza')
  for(const i of [9,10,11,12,14,2,13,5,1,3,4,6,7,8,0])tool.add(new Option((icons[i]||'×')+' '+names[i],i.toString(16)))
  const lock=btn(controls,'',()=>{locked=!locked;render()})
  const invite=btn(body,'',()=>{share=!share;render()})
  el(body,'small','Solo se comparte la distribución de tu casa si activas las visitas. En la parcela común las piezas son gratuitas y el plano se guarda en la partida del anfitrión.')
  const badges=el(body,'p')
  let last='',choices=''
  select.onchange=()=>{last='';say('');render()}
  function render(){
   const mine=Horizons.data(),available=peers.filter(p=>valid(parts(p)[0]))
   const opts=JSON.stringify(available.map(p=>[p.id,p.name]))
   if(opts!==choices){
    const id=select.value
    select.replaceChildren(new Option('Parcela común','0'))
    for(const p of available)select.add(new Option('Casa de '+p.name,p.id))
    if(available.some(p=>p.id===+id))select.value=id
    choices=opts
   }
   invite.disabled=!mine.home
   invite.textContent=!mine.home?'Compra una casa para recibir visitas':share?'Cerrar mi casa a las visitas':'Abrir mi casa a la sala'
   const other=available.find(p=>p.id===+select.value)
   const src=other?parts(other)[0]:board,readOnly=!!other||me!==owner&&locked
   controls.hidden=!!other;lock.hidden=me!==owner
   lock.textContent=locked?'Permitir obras':'Pausar obras'
   tool.disabled=readOnly||!!edit
   note.textContent=other?'Visita de solo lectura. Toca cada pieza para verla.':edit?'El anfitrión está revisando la obra…':readOnly?'El anfitrión ha pausado las obras.':'Elige una pieza y toca una casilla. Para reemplazarla, retírala primero.'
   const signature=[src,readOnly,!!edit,select.value].join()
   if(signature===last)return
   last=signature
   grid.classList.toggle('outside73',!other);grid.replaceChildren()
   const homes=src.split('9').length-1
   badges.textContent=other?'Casa de '+other.name:homes+(homes===1?' casa · ':' casas · ')+(49-src.split('0').length)+' de 48 casillas ocupadas'
   for(let i=0;i<48;i++){
    const k=parseInt(src[i],16)
    const b=btn(grid,icons[k],()=>{
     if(readOnly)return say(k?names[k]:'Casilla libre')
     if(edit||other||src!==board)return
     const next=tool.value
     if(next!=='0'&&k)return say('Retira la pieza antes de construir.')
     if(next===src[i])return
     if(owner===me){if(apply(i,src[i],next))say('Obra guardada.')}
     else edit=Math.random().toString(36).slice(2,8).padEnd(6,'0')+String(i).padStart(2,'0')+src[i]+next
     render()
    })
    b.disabled=!!edit
    b.setAttribute('aria-label',(k?names[k]:'Casilla')+' '+(i+1))
   }
  }
  active={...ui,render}
  dlg.addEventListener('close',()=>{if(active?.dlg===dlg)active=null})
  render()
 }
 return {packet,update,clear,open}
})()

// Plano de servicios y recorridos interiores
const Atlas73=(()=>{
 const draw=g=>(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.floor(x),Math.floor(y),w,h)}
 function hub(ui,grid,pages){
  const {dlg,el,button,s}=ui
  dlg.classList.add('hub73')
  grid.className='scroll73';grid.tabIndex=0;grid.setAttribute('aria-label','Plano de Alba. Arrastra o usa las flechas para recorrerlo.')
  const map=el(grid,'div','','plan73'),canvas=el(map,'canvas')
  canvas.width=420;canvas.height=280
  const g=canvas.getContext('2d'),r=draw(g)
  const locations=[[51,44],[157,46],[372,48],[270,42],[76,132],[342,134],[47,218],[155,225],[264,224],[370,219],[211,130]]
  const roof=['#378eaa','#bf7078','#676899','#bc523d','#528770','#c38642','#bc5642','#359280','#83558d','#5177aa','#b85348']
  r(0,0,420,280,'#75b579')
  for(let i=0;i<1100;i++)r(i*97%420,i*i*23%279,3,2,i%2?'#9cc979':'#599c76')
  for(let y=0;y<280;y++){
   const x=111+Math.sin(y/31)*12
   r(x-3,y,29,1,'#dec483');r(x,y,23,1,'#67c7cd');r(x+3,y,17,1,'#419ab5')
   if(y%9===0)r(x+5,y,6,1,'#e0f5eb')
  }
  function lane(x,y,w,h){r(x-2,y-2,w+4,h+4,'#b58d58');r(x,y,w,h,'#eac782')}
  for(const y of [78,169,258])lane(30,y,365,9)
  for(const x of [71,204,342])lane(x,78,10,187)
  for(const y of [78,169,258])for(let j=0;j<11;j++)r(95+j*4,y-2,3,13,'#a5684b')
  for(let i=0;i<92;i++){
   const x=i*83%420,y=i*47%280
   if([78,169,258].some(a=>Math.abs(y-a)<13)||[71,119,204,342].some(a=>Math.abs(x-a)<18))continue
   r(x-2,y,4,8,'#744937');r(x-7,y-9,14,11,'#306558');r(x-5,y-13,10,12,'#438861');r(x-4,y-11,6,4,'#88bd58')
  }
  pages.forEach(([label,sub,fn],i)=>{
   const [x,y]=locations[i],c=roof[i]
   r(x-24,y+3,51,9,'#457660');r(x-21,y-15,42,23,'#734a3c');r(x-19,y-12,38,18,'#ffe2a2')
   for(let j=0;j<5;j++){r(x-17-j*2,y-27+j*3,34+j*4,4,'#553f47');r(x-16-j*2,y-28+j*3,32+j*4,3,c)}
   r(x-5,y-7,10,15,'#714039');r(x+1,y,2,2,'#ffdf79')
   for(const offset of [-15,9]){r(x+offset,y-8,7,8,'#467085');r(x+offset+1,y-7,5,5,'#a9ebef')}
   if(i===10){r(x-2,y-39,2,13,'#594656');r(x,y-39,12,7,'#fdd368')}
   const b=button(map,'',fn);b.style.left=x*2+'px';b.style.top=y*2+'px';b.title=sub
   el(b,'span',label)
  })
  person(g,s.avatar,201,172,0,0,.8)
  const hint=el(grid.parentNode,'small','Arrastra el mapa y toca el edificio para entrar.','hint73')
  let start,dragged=false
  grid.onpointerdown=e=>{start={id:e.pointerId,x:e.clientX+grid.scrollLeft,y:e.clientY+grid.scrollTop};dragged=false}
  grid.onpointermove=e=>{
   if(start?.id!==e.pointerId||!e.buttons)return
   const x=start.x-e.clientX,y=start.y-e.clientY
   if(!dragged&&Math.hypot(grid.scrollLeft-x,grid.scrollTop-y)<6)return
   if(!dragged)grid.setPointerCapture(e.pointerId)
   dragged=true;grid.scrollTo(x,y)
  }
  grid.onpointerup=grid.onpointercancel=()=>start=null
  grid.addEventListener('click',e=>{if(dragged&&e.detail){e.preventDefault();e.stopPropagation()}},true)
  requestAnimationFrame(()=>{if(grid.isConnected){grid.scrollTo((840-grid.clientWidth)/2,(560-grid.clientHeight)/2);grid.focus({preventScroll:true})}})
 }
 function room(ui,level,back,cells,townId){
  const {a,s,title,button,el,body,dlg,say,town}=ui
  const priv=level<0,who=['Mara','Teo','Luz'][level]
  const role=['Guía del valle','Maestro cantero','Cartera'][level]
  const av=priv?null:Object.assign(defaultAvatar(),[
   {skin:2,style:4,hair:3,hat:3,shirt:0,outfit:3,eyes:2,bag:1},
   {skin:4,style:0,hair:1,hat:6,shirt:7,pants:2,outfit:6,eyes:0},
   {skin:1,style:6,hair:5,hat:2,shirt:2,outfit:1,eyes:3,bag:3}
  ][level])
  title(priv?'Mi refugio':role+' · '+town.name,back)
  dlg.classList.add('walk73')
  const cv=el(body,'canvas','','floor73')
  cv.width=480;cv.height=352;cv.tabIndex=0;cv.setAttribute('aria-label','Camina tocando el suelo o con las flechas. Usa E para interactuar.')
  const g=cv.getContext('2d'),r=draw(g),color=['#497d70','#a85f4d','#566ba3'][level]||'#9d5644'
  const objects=new Map(),key=(x,y)=>x+15*y
  if(priv){
   for(let i=0;i<48;i++)if(cells[i])objects.set(key(3+i%8,2+Math.floor(i/8)),cells[i])
  }else{
   const props=[
    ['plant','plant','map','book','bed','plant','chair'],
    ['ore','table','ore','lamp','bed','ore','chair'],
    ['book','letter','table','letter','bed','plant','chair']
   ][level]
   ;[[2,2],[3,2],[4,2],[12,2],[11,3],[2,7],[10,6]].forEach(([x,y],i)=>objects.set(key(x,y),props[i]))
   for(let j=0;j<3;j++)objects.set(key(5+j,5),level===1?'ore':'table')
   objects.set(key(12,7),'light')
  }
  const npc=priv?-1:key([4,9,6][level],3)
  const can=(x,y)=>x>0&&x<14&&y>0&&y<=9&&key(x,y)!==npc&&[undefined,'mat'].includes(objects.get(key(x,y)))
  let x=7,y=9,face=2,steps=0,serial=0
  const dialogue=el(body,'section','','speech73');dialogue.hidden=true
  const bar=el(body,'div','','dpad70')
  const dirs=[[0,-1],[-1,0],[0,1],[1,0]]
  const action=button(body,'Interactuar',interact,true,'primary70')
  const near=k=>Math.abs(x-k%15)+Math.abs(y-Math.floor(k/15))<=1
  const target=()=>[...objects.keys()].find(k=>near(k)&&objects.get(k)!=='mat')
  function paint(){
   r(0,0,480,352,'#382d39')
   for(let j=1;j<10;j++)for(let i=1;i<14;i++){
    const u=i*32,v=j*32
    r(u,v,32,32,(i+j)%2?'#c98d60':'#cf9562')
    for(let n=0;n<4;n++){r(u,v+8*n,32,1,'#af734f');r(u+((n+j)%3)*10,v+8*n,1,8,'#b37a54')}
   }
   r(32,0,416,38,'#edcf99');r(32,32,416,6,'#8c5641')
   for(const u of [104,330]){
    r(u,2,48,32,'#633f39');r(u+3,5,42,24,'#8ad9ec');r(u+22,3,3,29,'#fff4db');r(u,16,48,2,'#fff4db')
    r(u-3,1,9,31,color);r(u+42,1,9,31,color)
   }
   r(147,118,174,115,color);g.strokeStyle='#ffd598';g.lineWidth=2;g.strokeRect(152,123,164,105)
   r(222,311,36,39,'#dbb581');r(236,320,8,14,'#fff3be');r(230,330,20,5,'#fff3be');r(234,335,12,4,'#fff3be')
   for(const [k,type] of objects){
    const u=k%15*32,v=Math.floor(k/15)*32
    r(u+2,v+23,29,7,'#60403788')
    if(type==='plant'){r(u+8,v+12,16,15,'#aa5340');r(u+4,v+2,24,13,'#366c4f');r(u+8,v-5,14,15,'#75ae59');r(u+10,v-4,6,5,'#ffd980')}
    else if(type==='bed'){r(u,v-4,32,32,'#73483e');r(u+2,v-3,28,11,'#fff3da');r(u+2,v+8,28,17,color)}
    else if(type==='light'||type==='lamp'){r(u+13,v,5,26,'#603c32');r(u+6,v-4,20,14,'#ffcb61');r(u+10,v,12,9,'#fff3ac')}
    else if(type==='mat')r(u,v,32,32,color)
    else{
     r(u+1,v+2,30,24,'#704535');r(u+1,v-2,30,21,type==='ore'?'#858493':'#a56740');r(u+2,v,28,3,'#e4b76c')
     if(type==='chair')r(u+2,v-10,28,15,'#754233')
     if(type==='book')for(let j=0;j<5;j++)r(u+4+j*5,v,4,14,['#f4ba62','#5c9ca0','#cf5755'][j%3])
     if(type==='letter'||type==='map'){r(u+6,v+3,20,12,'#ffe6bc');r(u+12,v+7,6,4,color)}
     if(type==='aquarium'){r(u+2,v,28,19,'#61c8ca');r(u+10,v+5,10,6,'#ff9e59')}
     if(type==='pet'){r(u+5,v-3,22,18,'#ffd594');r(u+8,v+2,3,4,'#352539');r(u+20,v+2,3,4,'#352539')}
    }
   }
   if(av){const u=npc%15*32+16;person(g,av,u,124,0,0,1.2);g.fillStyle='#182b36';g.fillRect(u-25,63,50,18);g.fillStyle='#fff3c7';g.textAlign='center';g.font='bold 13px system-ui';g.fillText(who,u,77)}
   person(g,s.avatar,x*32+16,y*32+29,[0,3,2,1][face],steps,1.2)
   action.textContent=!priv&&near(npc)?'Hablar con '+who:near(key(7,10))?'Salir de la casa':target()!=null?'Examinar':'Toca el suelo para caminar'
   action.disabled=priv&&!near(key(7,10))&&target()==null||!priv&&!near(npc)&&!near(key(7,10))&&target()==null
  }
  function interact(){
   serial++
   if(!dialogue.hidden){dialogue.hidden=true;return}
   if(near(key(7,10)))return back()
   if(priv||!near(npc)){
    const prop=objects.get(target())
    if(prop==='bed'){healStoryTeam();return say('Tras descansar, tu equipo ha recuperado sus PS.')}
    return say(({map:'Hay senderos marcados en tinta verde.',letter:'Sobres con destino al vivero.',ore:'Piedra tallada para el puente.',book:'Diarios de los primeros viajeros.',plant:'Brotes nuevos en la maceta.',aquarium:'El cristal refleja las olas.'})[prop]||'Desde aquí se ve todo el salón.')
   }
   dialogue.replaceChildren();dialogue.hidden=false
   const portrait=el(dialogue,'canvas');portrait.width=68;portrait.height=76;person(portrait.getContext('2d'),av,34,74,0,0,2)
   const line=el(dialogue,'div');el(line,'h3',who+' · '+role)
   const item=['berry','ore','seed'][level],n=['bayas','minerales','semillas'][level],id='favor-'+townId+'-'+level
   const done=a.clears.includes(id),thanks=['¡Mira cómo ha crecido la huerta!','¡El puente vuelve a estar en pie!','Las semillas ya llegaron al vivero.'][level]
   const msg=el(line,'p',done?thanks:['La helada dañó la huerta.','El río se llevó dos pilares.','El vivero se ha quedado sin reservas.'][level]+' ¿Me traes 2 '+n+' por 300 ₽?')
   const buttons=el(line,'div','','quick72')
   if(!done)button(buttons,'Entregar 2 '+n,()=>{
    if(a.clears.includes(id)||!(a.goods[item]>=2))return
    a.goods[item]-=2;s.money+=300;a.clears.push(id);a.escorts++
    if(!persistAdventure()){a.goods[item]+=2;s.money-=300;a.clears.pop();a.escorts--;return say('No se pudo guardar.')}
    msg.textContent=thanks+' · +300 ₽';buttons.firstChild.remove()
   },a.goods[item]>=2)
   button(buttons,'Consejo',()=>msg.textContent=['Con la lluvia cambian los encuentros. Visita el archipiélago.','Lleva madera de biomas difíciles al aserradero.','En cada pueblo hay un gimnasio. Busca la bandera en el mapa.'][level])
   button(buttons,'Hasta luego',()=>{dialogue.hidden=true;cv.focus()})
   dialogue.scrollIntoView({block:'nearest'})
  }
  function step(j){
   dialogue.hidden=true;say('')
   const [a,b]=dirs[j];face=j
   if(x===7&&y===9&&j===2)return back()
   if(can(x+a,y+b)){x+=a;y+=b;steps=steps%4+1}
   paint()
  }
  for(const [j,label] of ['↑','←','↓','→'].entries())button(bar,label,()=>{serial++;step(j)})
  dlg.onkeydown=e=>{
   const j=['arrowup','arrowleft','arrowdown','arrowright','w','a','s','d'].indexOf(e.key.toLowerCase())
   if(j>=0){e.preventDefault();serial++;step(j%4)}
   if(e.key.toLowerCase()==='e'&&!e.repeat)interact()
  }
  cv.onclick=e=>{
   const b=cv.getBoundingClientRect(),tx=Math.floor((e.clientX-b.left)*15/b.width),ty=Math.floor((e.clientY-b.top)*11/b.height)
   const id=++serial,q=[[x,y,[]]],seen=new Set([key(x,y)]),use=!can(tx,ty)
   for(const [i,j,path] of q){
    if(Math.abs(tx-i)+Math.abs(ty-j)<=(use?1:0)){
     function walk(){
      if(id!==serial||!cv.isConnected)return
      if(!path.length){if(use)interact();return}
      step(path.shift());setTimeout(walk,reducedFX()?15:80)
     }
     return walk()
    }
    dirs.forEach(([dx,dy],n)=>{const k=key(i+dx,j+dy);if(!seen.has(k)&&can(i+dx,j+dy)){seen.add(k);q.push([i+dx,j+dy,path.concat(n)])}})
   }
  }
  paint();cv.focus({preventScroll:true})
 }
 return {hub,room}
})()
