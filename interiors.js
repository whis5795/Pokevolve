// Villa Alba. The room is drawn at native pixel resolution, independently of the UI.
const interior=(()=>{
 const root=$('indoor50'),view=$('roomArt50'),desk=$('services50'),dialog=$('order50')
 const c=view.getContext('2d'),round=Math.round,sin=Math.sin,clip=x=>Math.min(1,Math.max(0,x))
 const base=document.createElement('canvas');base.width=view.width;base.height=view.height
 let g,clinic,banking,entered,raf,leaving,action,started,mode,selected,amount,category,noticeTimer,previous
 const ink='#283949',white='#fffae3',mint='#68dfcd',gold='#ffcd60',wood='#9c5b42',red='#e05559'
 function rect(x,y,w,h,t){g.fillStyle=t;g.fillRect(round(x),round(y),w,h)}
 function box(x,y,w,h,bg,border=ink){
  rect(x+1,y,w-2,h,border);rect(x,y+1,w,h-2,border);rect(x+1,y+1,w-2,h-2,bg)
 }
 function ellipse(x,y,w,h,t){
  for(let i=-h;i<=h;i++){const a=round(w*Math.sqrt(1-i*i/(h*h)));rect(x-a,y+i,a*2+1,1,t)}
 }
 function shine(x,y,n){
  rect(x-n,y,n*2+1,1,white);rect(x,y-n,1,n*2+1,white)
 }
 function plant(x,y,h){
  ellipse(x,y,12,3,'#33354c38');box(x-7,y-12,15,13,'#ad5946');rect(x-5,y-11,8,10,'#e68656')
  box(x-9,y-14,19,5,'#ffe094');rect(x-5,y-7,2,5,'#ffbd72')
  for(const [u,v,r] of [[0,0,7],[-7,6,6],[7,4,6],[1,9,7],[-3,4,6]]){
   const a=x+u,b=y-h+v
   ellipse(a,b,r,r,'#275857');ellipse(a-1,b-1,r-1,r-1,'#329164')
   ellipse(a-2,b-3,r-3,2,'#88c95f');rect(a-3,b-4,3,1,'#c7ed79')
  }
 }
 function windowPane(x,y){
  box(x,y,44,34,'#97e3f2','#526684');rect(x+2,y+2,40,8,'#73c1e6')
  rect(x+3,y+8,18,2,white);rect(x+7,y+6,10,2,white)
  for(let i=0;i<40;i++){
   const a=round(14+4*sin(i/6))
   rect(x+i+2,y+a,1,29-a,'#78aeaa')
   rect(x+i+2,y+21+round(3*sin(i/3)),1,7,'#68ad6a')
  }
  rect(x+2,y+27,40,5,'#acd66b')
  rect(x+20,y+1,3,32,white);rect(x+1,y+16,42,2,white)
  for(const dx of [1,37]){rect(x+dx,y+1,6,30,clinic?'#ec9090':'#208e90');rect(x+dx+1,y+1,2,30,clinic?'#ffb197':'#54d0b5')}
  box(x-2,y+32,48,5,'#ffd592','#865145')
 }
 function ball(x,y){
  ellipse(x,y,4,4,ink);ellipse(x,y,3,3,white);rect(x-3,y-2,7,2,red);rect(x-2,y-3,5,1,red)
  rect(x-3,y,7,1,ink);rect(x-1,y-1,3,3,ink);rect(x,y,1,1,white);rect(x-2,y-2,2,1,white)
 }
 function shelf(x,y,rows){
  const h=rows*15+8
  box(x,y,44,h,'#965639');rect(x+2,y+2,40,h-4,'#f2af61')
  for(let j=0;j<rows;j++){
   const v=y+3+j*15
   rect(x+4,v,36,13,'#653d3b');rect(x+4,v+4,36,9,'#91503f')
   for(let i=0;i<4;i++){
    const u=x+5+i*9,t=['#f87e62','#78d9cf','#f2bc41','#9ca4e4'][(i+j+x)%4]
    if(j===1&&i<3){ball(u+3,v+8);continue}
    if(j===0){
     rect(u+2,v+3,4,3,ink);rect(u+2,v+3,4,1,white)
     box(u,v+5,8,8,t);rect(u+2,v+6,2,2,white);rect(u+2,v+9,4,2,white)
    }else{
     box(u,v+2,8,11,t);rect(u+1,v+4,6,2,white);rect(u+2,v+7,3,3,'#ffffff88')
    }
   }
   rect(x+2,v+13,40,1,'#ffe29f')
  }
  rect(x+2,y+1,40,1,'#ffe297')
 }
 function seats(x,y){
  for(let i=0;i<3;i++){
   const u=x+i*13
   rect(u+2,y+12,9,5,ink);box(u,y,14,14,'#a54055');box(u,y+6,14,7,'#ff9178');rect(u+2,y+1,10,4,'#f26b63')
  }
 }
 function light(x,len){
  rect(x-1,2,2,len,ink);box(x-4,len,8,6,'#876049')
  ellipse(x,len+7,5,5,'#ffdd69');ellipse(x,len+7,4,4,white)
  for(let j=0;j<6;j++)rect(x-4-j,len+1+j,8+2*j,1,j===5?ink:clinic?'#bd4b55':'#246566')
  rect(x-6,len+4,12,1,gold)
 }
 function backdrop(){
  g=base.getContext('2d')
  const edge=banking?'#293d59':clinic?'#ab4556':'#206169',accent=banking?'#ca9042':clinic?'#ff7867':'#3eb4a7'
  rect(0,0,256,178,ink)
  rect(5,5,246,65,clinic?'#ffdfb4':'#ffe1a5')
  for(let i=6;i<251;i+=10){rect(i,6,1,62,'#bd744522');rect(i+1,6,1,62,'#ffffff45')}
  rect(4,5,248,4,edge);rect(5,9,246,3,accent);rect(5,12,246,2,'#7a482d36')
  rect(5,50,246,15,accent);rect(5,51,246,3,white);rect(5,64,246,6,edge)
  rect(4,70,248,104,clinic?'#8fb5b1':'#92573e')
  for(let row=0;row<9;row++)for(let col=0;col<15;col++){
   const x=4+col*18-(clinic?0:row%2*9),y=70+row*12
   rect(x,y,17,11,(clinic?['#c4e4db','#deefe3']:['#dc995c','#e8a465'])[(col+row)%2])
   rect(x,y,17,1,'#ffffff52')
   if(!clinic)rect(x+3,y+6,6,1,'#b771473d')
  }
  rect(0,67,4,111,ink);rect(252,67,4,111,ink);rect(0,174,256,4,ink)
  rect(4,70,248,6,'#39385230')
  for(const x of [5,57,194,246]){box(x,4,6,67,edge);rect(x+1,6,2,63,accent)}
  windowPane(12,19);windowPane(200,19)
  // Patterned runner and inlaid threshold.
  box(76,97,104,70,edge);box(78,99,100,66,accent,white);rect(82,102,92,60,edge)
  for(let i=0;i<9;i++)for(const x of [85,170])rect(x,107+i*6,1,3,gold)
  ellipse(128,135,23,18,accent);ellipse(128,135,20,15,edge);rect(106,134,45,3,accent)
  ellipse(128,135,7,6,accent);ellipse(128,135,4,3,edge)
  for(let j=0;j<3;j++)rect(107-j*2,171+j*2,42+j*4,2,j===0?ink:j===1?gold:wood)
  box(69,14,118,48,edge)
  if(clinic){
   box(72,17,112,42,'#edf3df');box(76,21,104,34,'#76a9ab')
   for(let i=0;i<5;i++){rect(80,24+i*6,97,1,'#99cfbf')}
   box(108,12,40,43,'#f46c61',edge);box(111,15,34,37,'#d14b54',white)
   rect(124,21,8,25,white);rect(116,29,24,9,white)
   box(37,76,29,38,white);box(40,79,23,18,'#314b64');rect(42,81,19,14,'#187d75')
   g.fillStyle=white;g.font='bold 10px monospace';g.fillText('PC',45,92)
   rect(42,101,19,3,ink);rect(42,106,8,4,mint);rect(54,106,5,4,red)
   seats(15,131);seats(201,131);plant(20,98,26);plant(234,96,27)
   box(190,76,27,37,'#fff8dc');box(193,79,21,17,'#65b0c4');rect(196,81,14,3,white)
   for(let i=0;i<3;i++)rect(194+i*7,101,4,5,accent)
  }else if(banking){
   for(const x of [15,72,151,200]){
    const y=x===15||x===200?73:17
    for(let j=0;j<(y===73?6:3);j++)for(let i=0;i<2;i++){
     const u=x+18*i,v=y+13*j
     box(u,v,18,13,'#546780');rect(u+2,v+1,14,1,'#99b5bf')
     rect(u+4,v+4,10,5,ink);rect(u+5,v+5,8,1,gold);rect(u+8,v+6,2,2,gold)
    }
   }
   for(const [radius,color] of [[23,ink],[21,gold],[19,'#6b8291'],[16,ink],[14,'#425b70']])ellipse(128,36,radius,radius,color)
   for(let i=0;i<8;i++){
    const x=128+round(Math.cos(i*Math.PI/4)*18),y=36+round(sin(i*Math.PI/4)*18)
    ellipse(x,y,1,1,white)
   }
   rect(117,35,23,3,gold);rect(127,25,3,23,gold)
   ellipse(128,36,6,6,gold);ellipse(128,36,4,4,wood);rect(127,33,2,7,white)
   plant(63,118,26);plant(192,118,26)
  }else{
   shelf(72,18,2);shelf(140,18,2)
   for(let i=0;i<11;i++){
    const x=67+i*11,t=i%2?'#fff1bf':'#309c94'
    rect(x,12,11,10,t);ellipse(x+5,22,5,3,edge);ellipse(x+5,21,5,3,t)
   }
   box(112,25,32,26,wood);box(114,27,28,22,edge,gold)
   ellipse(128,38,8,8,gold);ellipse(128,38,6,6,'#c78636');rect(127,34,2,9,white)
   for(const x of [14,198]){shelf(x,66,3);shelf(x,123,2)}
   plant(68,149,26);plant(188,149,26)
  }
  for(const x of [62,194])light(x,26)
  plant(18,165,23);plant(237,165,23)
  rect(68,101,120,6,'#0b29333b')
  box(70,73,116,31,edge);rect(73,87,110,14,accent)
  for(let i=0;i<7;i++){box(76+i*15,88,13,12,edge,accent);rect(77+i*15,89,11,1,'#ffffff55')}
  box(67,71,122,16,clinic?'#e8eedb':'#edb66e')
  rect(69,73,118,2,white);rect(69,83,118,3,clinic?'#91babe':wood)
  box(80,64,25,17,'#8198a1');box(82,65,21,12,ink);rect(85,67,15,7,'#56c6bd')
  rect(87,68,8,1,white);rect(87,71,11,1,white);rect(83,78,18,2,white)
  if(clinic){
   box(144,62,38,21,'#c24854');box(146,64,34,16,'#354355')
   for(let i=0;i<6;i++)ellipse(152+i%3*11,68+8*Math.floor(i/3),4,3,'#152b34')
  }else{
   box(150,69,25,12,'#f5ca77');rect(152,72,21,6,'#643f42')
   if(banking){
    for(let j=0;j<3;j++)for(let n=0;n<=j;n++){
     rect(153+7*j,74-n*3,6,3,gold);rect(153+7*j,74-n*3,6,1,white)
    }
   }else for(let j=0;j<3;j++)ball(155+8*j,73)
  }
  for(const x of [62,194]){
   const grad=g.createRadialGradient(x,35,0,x,35,30)
   grad.addColorStop(0,'#ffea9a90');grad.addColorStop(1,'#ffe08c00')
   rect(x-30,5,60,60,grad)
  }
 }
 const staff={...defaultAvatar(),style:2,hat:0,skin:1,shirt:1}
 function draw(now){
  if(!root.classList.contains('on'))return
  const low=reducedFX(),t=low?0:now/1000,age=now-entered,elapsed=now-started
  g=c;c.imageSmoothingEnabled=false;c.drawImage(base,0,0)
  const y=round(sin(t*2.8)*.6)
  staff.hair=clinic?4:1;staff.shirt=clinic?9:7
  person(c,staff,128,78+y,0,0,1)
  if(clinic){box(122,49+y,13,5,white);rect(127,49+y,3,5,red);rect(126,51+y,5,1,red)}
  else{rect(120,51+y,16,4,'#266a64');rect(119,55+y,18,2,gold)}
  c.drawImage(base,113,71,30,17,113,71,30,17)
  const progress=low?1:clip(leaving?(now-leaving)/330:age/590)
  const walking=progress<1,playerY=leaving?113+progress**2*73:113+74*(1-progress)**2
  ellipse(128,round(playerY)-1,11,3,'#1a2e4044')
  person(c,advSave.avatar,128,playerY,leaving?0:2,walking?1+Math.floor(now/95)%4:0,1)
  if(clinic){
   for(const start of [80,151])for(let x=0;x<26;x++){
    const q=(x+Math.floor(t*19))%26
    rect(start+x,37+(q===8?3:q===9?-6:q===10?5:q===11?-2:0),1,2,white)
   }
   if(action==='heal'){
    for(let i=0;i<advSave.party.length;i++){
     const x=152+i%3*11,v=68+8*Math.floor(i/3)
     if(elapsed>i*85)ball(x,v)
     if(!low&&elapsed>450&&elapsed<1500)shine(x,v-3,1+round(1+sin(t*9+i)))
    }
    if(!low)for(let j=0;j<16;j++){
     const p=(elapsed/1180+j*.11)%1
     shine(128+round(18*sin(j*13)),111-43*p,round(2*sin(Math.PI*p)))
    }
   }
  }else if(action&&!low){
   const p=clip(elapsed/570),v=action==='sale'?1-p:p
   const x=161-33*v,b=75+25*v-32*sin(Math.PI*v)
   box(round(x)-4,round(b)-4,10,9,gold);rect(x,b-4,2,9,red);rect(x-4,b-1,10,2,red)
   for(let i=0;i<5;i++)shine(x+sin(5*i)*10,b+sin(11*i)*7,round(2*sin(Math.PI*v)))
  }
  if(!low){
   if(sin(t*3)>.4)rect(99,78,2,2,mint)
   for(let i=0;i<14;i++)rect(11+(i*113)%228+sin(i+t*1.3)*4,19+(i*29+t*6)%122,1,1,'#fffcd28c')
  }
  if(leaving&&progress===1){leaving=0;tripMenu();return}
  if(!low||walking||leaving)raf=requestAnimationFrame(draw)
 }
 function motion(el,keyframes,duration=290){
  if(!reducedFX())el.animate(keyframes,{duration,easing:'cubic-bezier(.2,.8,.22,1)'})
 }
 function notice(text){
  const el=$('notice50');el.textContent=text;el.hidden=false
  motion(el,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}])
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.hidden=true,2200)
 }
 // Ignore only the trailing click from entering. The first new gesture
 // immediately enables the entire desk, even if the list is redrawn.
 let entranceClick=false
 function newGesture(){entranceClick=false}
 for(const event of ['touchstart','pointerdown','keydown']){
  root.addEventListener(event,newGesture,{capture:true,passive:true})
 }
 root.addEventListener('click',e=>{
  const orphan=entranceClick&&e.detail>0
  if(orphan){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 function enter(kind){
  entranceClick=true
  if(document.pointerLockElement)document.exitPointerLock()
  previous=null
  dialog.replaceChildren()
  ensureStory();persistAdventure();M=null
  root.dataset.kind=kind;clinic=kind==='center';banking=kind==='bank'
  root.classList.toggle('quiet50',!!reducedFX())
  root.classList.remove('depart50')
  action='';leaving=0;entered=performance.now()
  root.querySelector('header small').textContent=banking?'CUENTA PERSONAL':'VILLA ALBA'
  $('place50').textContent=banking?'Banco Alba':clinic?'Centro Pokémon':'Tienda Alba'
  view.setAttribute('aria-label',banking?'Cámara acorazada del Banco Alba':clinic?'Sala de curación de Villa Alba':'Mostrador de la tienda de Villa Alba')
  $('notice50').hidden=true;$('out50').disabled=false
  mode='buy';category='all';closeOrder(false)
  show('indoor50');backdrop()
  if(banking)bankDesk();else if(clinic)patients();else store()
  cancelAnimationFrame(raf);draw(entered);albaSound.cue('door')
 }
 function exit(){
  if(action==='heal'||leaving)return
  if(!dialog.hidden){closeOrder();return}
  leaving=performance.now();root.classList.add('depart50');albaSound.cue('exit')
  if(reducedFX()){cancelAnimationFrame(raf);leaving=0;tripMenu()}
  else{cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}
 }
 view.onclick=e=>{
  if(!clinic||action||leaving)return
  const x=e.offsetX*view.width/view.clientWidth,y=e.offsetY*view.height/view.clientHeight
  if(x>=32&&x<=71&&y>=70&&y<=120)$('openPC57').click()
 }
 $('out50').onclick=exit
 addEventListener('keydown',e=>{
  if(!root.classList.contains('on')||$('pc57').open)return
  if(e.key==='Escape'&&e.target.id==='find55'&&e.target.value)return
  if(e.key==='Escape'&&!e.repeat){e.preventDefault();exit()}
 })
 function patients(){
  const list=advSave.party.map(makeStoryMon)
  function line(name,hp,max,icon,status){
   return '<article class="patient50">'+icon+'<div><div class="label50"><b>'+packEsc(name)+'</b><span>'+hp+' / '+max+'</span></div><div class="track50"><i style="width:'+hp/max*100+'%;background:'+(hp/max<.25?'#ff857c':hp/max<.6?'#ffd27a':'#71e0b7')+'"></i></div><small>'+status+'</small></div></article>'
  }
  desk.innerHTML='<div class="bar50"><b>Estado del equipo</b><button id="openPC57">▣　PC · Cajas</button></div><div class="list50" id="patients45">'+
   line(advSave.avatar.name,advSave.trainerHP,100,'<canvas id="trainer50" width="38" height="38"></canvas>','Entrenador · Vida')+
   list.map(m=>line(m.n,m.hp,m.mhp,'<div class="portrait50">'+(m.shiny?shinyMini(m.i):mini(m.i,3,3))+'</div>','Nv. '+m.lv+' · '+(!m.hp?'Debilitado':m.st?'Alterado':m.hp===m.mhp?'Salud completa':'Herido'))).join('')+
   '</div><button class="main50" id="heal45">Recuperar vida y curar equipo</button>'
  person($('trainer50').getContext('2d'),advSave.avatar,19,35,0,0,1.18)
  $('openPC57').onclick=()=>{
   if(!action&&!leaving)AlbaPC.open(patients)
  }
  $('heal45').onclick=heal
 }
 function heal(){
  if(action||leaving)return
  started=performance.now();action='heal'
  $('out50').disabled=true;$('openPC57').disabled=true
  const b=$('heal45');b.disabled=true;b.textContent='Recuperando al equipo…'
  albaSound.cue('heal')
  advSave.trainerHP=100;advSave.regenIn=5;healStoryTeam()
  const nodes=[...desk.querySelectorAll('.patient50')]
  nodes.forEach((el,i)=>{
   const bar=el.querySelector('i')
   if(!reducedFX()){
    bar.style.transition='width .75s ease '+(.12+i*.09)+'s,background .5s ease'
    el.animate([{background:'#379775',transform:'translateX(3px)'},{background:'#193843',transform:'none'}],{delay:100+i*90,duration:780})
   }
   bar.style.width='100%';bar.style.background='#71e0b7'
  })
  setTimeout(()=>{
   if(!root.classList.contains('on'))return
   action='';$('out50').disabled=false
   const top=$('patients45').scrollTop
   patients();$('patients45').scrollTop=top
   $('heal45').textContent='✓ Equipo recuperado';$('heal45').disabled=true
   notice('¡Vida, PS y PP al máximo!')
  },reducedFX()?120:1610)
 }
 const basic=[...new Set([...Object.values(SHOP_STOCK).flat(),...trips.flatMap(t=>t.loot),'revive','everstone'])]
 const unlocks=['mtcut','mtsurf',...Object.keys(STORY_ITEMS)
  .filter(k=>!basic.includes(k)&&STORY_ITEMS[k].icon!=='material'&&!['mtcut','mtsurf'].includes(k))
  .sort((a,b)=>STORY_ITEMS[a].price-STORY_ITEMS[b].price)]
 const types={all:'Todo',ball:'Captura',med:'Curas',held:'Equipo',candy:'EXP',stone:'Piedras',mt:'MT',material:'Materiales',fish:'Peces'}
 function stock(){
  const end=Math.min(unlocks.length,2*(playerRank()-1))
  const bike=playerRank()>=STORY_ITEMS.bike.level&&!advSave.ownsBike
  return [...(bike?['bike']:[]),...(playerRank()>=3?['rod']:[]),...unlocks.slice(0,end).reverse(),...basic]
 }
 function price(k){
  const base=mode==='buy'?STORY_ITEMS[k].price:sellUnit(k)
  const region=valley.towns().indexOf(valley.town())
  if(region<=0||k==='bike'||k==='rod'||!base)return base
  const delta=((region+k.charCodeAt(0))%5-2)*.05
  return Math.max(1,Math.round(base*(1+delta)))
 }
 function maxUnits(k){
  if(k==='bike')return mode==='buy'&&!advSave.ownsBike&&playerRank()>=STORY_ITEMS.bike.level&&advSave.money>=price(k)?1:0
  const bag=advSave.bag[k]||0
  return mode==='buy'?Math.min(999-bag,Math.floor(advSave.money/price(k))):bag
 }
 function store(){
  desk.innerHTML=`<div class="bar50"><div class="modes50"><button id="buy50">Comprar</button><button id="sell50">Vender</button></div><b id="money50"></b></div>
   <div class="tools55">
    <input type="search" id="find55" placeholder="Buscar objeto" aria-label="Buscar objeto" autocomplete="off">
    <select id="category55" aria-label="Categoría"></select>
    <select id="order55" aria-label="Ordenar artículos"><option value="new">Novedad</option><option value="low">Precio ↑</option><option value="high">Precio ↓</option><option value="name">A – Z</option></select>
   </div>
   <small role="status" id="countItems55"></small>
   <div class="list50" id="wares50" role="group" aria-label="Artículos"></div>`
  function tab(v){mode=v;category='all';$('find55').value='';inventory()}
  $('buy50').onclick=()=>tab('buy');$('sell50').onclick=()=>tab('sell')
  $('category55').onchange=e=>{category=e.target.value;inventory()}
  $('order55').onchange=()=>inventory()
  $('find55').oninput=()=>inventory()
  inventory()
 }
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const coins=n=>n.toLocaleString('es-ES')+' ₽'
 function inventory(restore=false){
  const list=$('wares50'),cats=$('category55'),scroll=restore?list.scrollTop:0
  const buy=mode==='buy',keys=buy?stock():bagOwnedKeys().filter(k=>sellUnit(k)>0)
  const filters=Object.keys(types).filter(k=>k==='all'||keys.some(id=>packType(id)===k))
  if(!filters.includes(category))category='all'
  $('money50').textContent=coins(advSave.money)
  $('money50').setAttribute('aria-label','Saldo de '+advSave.money+' pokémonedas')
  $('buy50').setAttribute('aria-pressed',String(buy))
  $('sell50').setAttribute('aria-pressed',String(!buy))
  cats.replaceChildren(...filters.map(k=>new Option(types[k],k)))
  cats.value=category
  const query=normalize($('find55').value.trim()),sort=$('order55').value
  const machines=category==='mt'
  list.classList.toggle('machines58',machines)
  $('order55').options[0].textContent=machines?'Número':'Novedad'
  const locked=new Set(buy&&machines?Object.keys(MT_DATA).filter(k=>!keys.includes(k)):[])
  const results=[...keys,...locked].filter(k=>(category==='all'||packType(k)===category)&&normalize(STORY_ITEMS[k].n).includes(query))
  const label=k=>machines?MT_DATA[k].move:STORY_ITEMS[k].n
  if(machines&&sort==='new')results.sort((a,b)=>MT_DATA[a].code.localeCompare(MT_DATA[b].code))
  if(sort==='name')results.sort((a,b)=>label(a).localeCompare(label(b),'es'))
  if(sort==='low'||sort==='high')results.sort((a,b)=>(price(a)-price(b))*(sort==='low'?1:-1))
  const rank=playerRank(),next=unlocks.slice(2*(rank-1),2*rank)
  const fresh=new Set(buy&&rank>1?unlocks.slice(2*(rank-2),2*(rank-1)):[])
  if(rank===2)next.push('rod')
  if(rank===3)fresh.add('rod')
  if(rank+1===STORY_ITEMS.bike.level&&!advSave.ownsBike)next.unshift('bike')
  if(rank===STORY_ITEMS.bike.level)fresh.add('bike')
  $('countItems55').textContent=buy&&!query&&category==='all'?
   (next.length?'En nivel '+(rank+1)+'  ·  '+next.map(k=>STORY_ITEMS[k].n).join(' y '):'Catálogo completo'):
   results.length+(results.length===1?' artículo':' artículos')
  if(locked.size){
   results.sort((a,b)=>Number(locked.has(a))-Number(locked.has(b)))
   const pending=results.filter(k=>locked.has(k)).length
   $('countItems55').textContent=(results.length-pending)+' en venta · '+pending+' por desbloquear'
  }
  const shelf=document.createDocumentFragment()
  for(const k of results){
   const item=STORY_ITEMS[k],b=actNode('article','ware50'),owned=advSave.bag[k]||0
   const level=locked.has(k)?2+Math.floor(unlocks.indexOf(k)/2):0
   const verb=buy?'Comprar':'Vender'
   const button=actButton(level?'Nv. '+level:verb,()=>order(k,button),'shopAction58')
   button.disabled=!!level
   b.dataset.key=k;b.dataset.type=packType(k)
   button.setAttribute('aria-label',(level?'Disponible en nivel '+level:verb)+' '+item.n+', '+price(k)+' pokémonedas. En mochila '+owned+(buy&&price(k)>advSave.money?'. Saldo insuficiente':''))
   const tag=machines?MT_DATA[k].code+(fresh.has(k)?' · Nueva':''):(fresh.has(k)?'Nuevo':types[packType(k)])
   b.innerHTML=itemIconArt(k)+'<span class="tag55">'+tag+'</span><b>'+packEsc(label(k))+'</b><span class="price55"><strong>'+coins(price(k))+'</strong><span title="En mochila">×'+owned+'</span></span>'
   b.append(button)
   if(level)b.classList.add('locked58')
   if(fresh.has(k))b.classList.add('fresh55')
   if(!maxUnits(k))b.classList.add('costly50')
   shelf.append(b)
  }
  if(!results.length)shelf.append(actNode('p','empty50',query?'Sin coincidencias. Prueba otro nombre.':'No tienes objetos para vender.'))
  list.replaceChildren(shelf);list.scrollTop=scroll
  if(!restore&&!query)motion(list,[{opacity:.5,transform:'translateY(4px)'},{opacity:1,transform:'none'}],160)
 }
 function closeOrder(focus=true){
  dialog.hidden=true;selected=null
  desk.inert=false;root.querySelector('header').inert=false
  if(focus&&previous?.isConnected)previous.focus({preventScroll:true})
 }
 function showCounter(){
  $('notice50').hidden=true;dialog.hidden=false;desk.inert=true;root.querySelector('header').inert=true
  $('close50').onclick=()=>closeOrder();$('close50').focus({preventScroll:true})
  motion(dialog.firstElementChild,[{opacity:.3,transform:'translateY(14px) scale(.97)'},{opacity:1,transform:'none'}])
 }
 function bankDesk(){
  const bank=advSave.bank
  let deposit=true
  desk.innerHTML=`<div class="balance62">
    <div><small>En el banco</small><strong id="saved62"></strong></div>
    <div><small>En el bolsillo</small><strong id="cash62"></strong></div>
   </div>
   <div class="modes50"><button id="in62">Depositar</button><button id="out62">Retirar</button><button id="plan72">Mi cuenta</button></div>
   <div class="tools55"><input id="find55" type="search" placeholder="Buscar objeto" aria-label="Buscar objeto"><select id="category55" aria-label="Categoría"></select></div>
   <div class="list50" id="vault62" aria-label="Dinero y objetos"></div>
   <small class="safe62">Tus depósitos se conservan si te noquean.</small>`
  const status=desk.querySelector('.safe62'),tip=status.textContent
  status.setAttribute('role','status')
  const list=$('vault62'),search=$('find55'),category=$('category55')
  category.replaceChildren(...Object.entries(types).map(([id,label])=>new Option(label,id)))
  const verb=()=>deposit?'Depositar':'Retirar'
  const balances=k=>k?[advSave.bag[k]||0,bank.items[k]||0]:[advSave.money,bank.money]
  const limit=k=>{
   const [pocket,saved]=balances(k),capacity=k?999:Number.MAX_SAFE_INTEGER
   return Math.min(deposit?pocket:saved,capacity-(deposit?saved:pocket))
  }
  const icon=k=>k?itemIconArt(k):'<span class="coin62" aria-hidden="true">₽</span>'
  const label=k=>k?STORY_ITEMS[k].n:'Dinero'
  function render(restore=false){
   const y=restore?list.scrollTop:0
   $('saved62').textContent=coins(bank.money);$('cash62').textContent=coins(advSave.money)
   $('in62').setAttribute('aria-pressed',String(deposit))
   $('out62').setAttribute('aria-pressed',String(!deposit))
   const query=normalize(search.value.trim())
   const keys=Object.keys(STORY_ITEMS).filter(k=>balances(k)[deposit?0:1]>0&&
    (category.value==='all'||packType(k)===category.value)&&normalize(label(k)).includes(query))
   const rows=document.createDocumentFragment()
   function row(k){
    const [pocket,saved]=balances(k)
    const card=actNode('article','asset62')
    card.innerHTML=icon(k)+'<div><b>'+packEsc(label(k))+'</b><small>'+(k?'Mochila '+pocket+' · Banco '+saved:coins(deposit?pocket:saved)+' disponibles')+'</small></div>'
    const btn=actButton(verb(),()=>choose(k,btn))
    btn.dataset.asset=k;btn.disabled=limit(k)<1
    if(btn.disabled&&k)btn.textContent=deposit?'Banco lleno':'Sin espacio'
    btn.setAttribute('aria-label',btn.textContent+' · '+label(k))
    card.append(btn);rows.append(card)
   }
   row('')
   keys.forEach(row)
   if(!keys.length)rows.append(actNode('p','empty50',query||category.value!=='all'?'Sin coincidencias.':deposit?'No llevas objetos.':'Aún no hay objetos depositados.'))
   list.replaceChildren(rows);list.scrollTop=y
  }
  function choose(k,btn){
   const max=limit(k)
   if(leaving||max<1||!dialog.hidden)return
   previous=btn
   dialog.innerHTML=`<section>
    <div class="summary50">${icon(k)}<div><h2 id="orderName50">${verb()} · ${packEsc(label(k))}</h2>
    <small>Disponible · ${k?max:coins(max)}</small></div></div>
    ${k==='wildEgg'?'<p>La incubación se pausa en el banco y se reanuda al retirar el huevo.</p>':''}
    <div class="units50"><button id="less50" aria-label="Restar">−</button><input id="count50" type="number" inputmode="numeric" aria-label="Cantidad" min="1" max="${max}" value="1"><button id="more50" aria-label="Sumar">+</button><button id="max50">Máx.</button></div>
    <div id="total50" class="bill50" aria-live="polite"></div>
    <div class="actions50"><button id="close50">Cancelar</button><button class="main50" id="trade50">${verb()}</button></div>
   </section>`
   showCounter()
   const input=$('count50'),confirm=$('trade50')
   function update(n){
    if(n!==undefined)input.value=Math.max(1,Math.min(max,n))
    const v=input.valueAsNumber
    confirm.disabled=!Number.isSafeInteger(v)||v<1||v>max
    $('less50').disabled=v<=1
    $('more50').disabled=$('max50').disabled=v>=max
    const [pocket,saved]=balances(k),delta=deposit?v:-v,fmt=k?String:coins
    $('total50').textContent=confirm.disabled?'Elige una cantidad entre 1 y '+max:
     (k?'Mochila ':'Bolsillo ')+fmt(pocket-delta)+' · Banco '+fmt(saved+delta)
   }
   input.oninput=()=>update()
   input.onfocus=()=>input.select()
   $('less50').onclick=()=>update((Number(input.value)||1)-1)
   $('more50').onclick=()=>update((Number(input.value)||0)+1)
   $('max50').onclick=()=>update(max)
   update()
   confirm.onclick=()=>{
    const n=input.valueAsNumber
    if(dialog.hidden||leaving||!Number.isSafeInteger(n)||n<1||n>limit(k))return
    const delta=deposit?n:-n
    const [pocket,saved]=balances(k)
    const rollback={bag:advSave.bag,money:advSave.money,eggDue:advSave.eggDue.slice()}
    const old={...bank}
    if(k){
     advSave.bag={...advSave.bag,[k]:pocket-delta}
     bank.items={...bank.items,[k]:saved+delta}
     if(k==='wildEgg'){
      const due=advSave.eggDue,now=advSave.worldMs
      if(deposit)bank.eggs=bank.eggs.concat(due.splice(-n).map(t=>Math.max(0,t-now))).sort((a,b)=>a-b)
      else{
       advSave.eggDue=due.concat(bank.eggs.slice(0,n).map(t=>t+now)).sort((a,b)=>a-b)
       bank.eggs=bank.eggs.slice(n)
      }
     }
    }else{advSave.money=pocket-delta;bank.money=saved+delta}
    const account=Horizons.data(),history=account.history.slice()
    Horizons.ledger((deposit?'Depósito':'Retiro')+' · '+(k?label(k)+' ×'+n:coins(n)))
    if(!persistAdventure()){
     account.history=history
     Object.assign(advSave,rollback);Object.assign(bank,old)
     $('total50').textContent='No se pudo guardar. Operación cancelada.'
     return
    }
    closeOrder(false);render(true);refreshQuickItems()
    const next=[...list.querySelectorAll('button')].find(b=>b.dataset.asset===k&&!b.disabled)||$(deposit?'in62':'out62')
    next.focus({preventScroll:true})
    albaSound.cue(deposit?'sale':'purchase')
    status.textContent=(deposit?'Depósito':'Retiro')+' · '+(k?label(k)+' ×'+n:coins(n))
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>status.textContent=tip,2400)
    motion($('saved62'),[{color:white,transform:'translateY(-4px)'},{transform:'none'}])
   }
  }
  function switchMode(value){deposit=value;search.value='';category.value='all';render()}
  $('plan72').onclick=()=>Horizons.open('bank').addEventListener('close',()=>render(true))
  $('in62').onclick=()=>switchMode(true);$('out62').onclick=()=>switchMode(false)
  search.oninput=category.onchange=()=>render()
  render()
 }
 function order(k,b){
  if(leaving||!dialog.hidden)return
  previous=b;selected=k;amount=1
  const item=STORY_ITEMS[k],buy=mode==='buy',max=maxUnits(k)
  dialog.innerHTML='<section><div class="summary50">'+itemIconArt(k)+'<div><h2 id="orderName50">'+packEsc(item.n)+'</h2><small>'+coins(price(k))+' por unidad · Tienes '+(advSave.bag[k]||0)+'</small></div></div><p>'+packEsc(item.desc||ITEM_META[k]?.hint||'')+'</p>'+
   (max?'<div class="units50"><button aria-label="Restar" id="less50">−</button><input id="count50" type="number" inputmode="numeric" aria-label="Cantidad" min="1" max="'+max+'" value="1"><button id="more50" aria-label="Sumar">+</button><button id="max50">Máx.</button></div><div class="bill50" id="total50" aria-live="polite"></div>':'<p class="short50">'+(advSave.bag[k]>=999?'No hay espacio para más.':'Dinero insuficiente.')+'</p>')+
   '<div class="actions50"><button id="close50">Cancelar</button>'+(max?'<button class="main50" id="trade50">'+(buy?'Comprar':'Vender')+'</button>':'')+'</div></section>'
  showCounter()
  if(!max)return
  function count(n){
   amount=Math.max(1,Math.min(max,Math.floor(+n||1)))
   $('count50').value=amount;$('less50').disabled=amount===1
   $('more50').disabled=$('max50').disabled=amount===max
   const cost=price(k)*amount
   $('total50').innerHTML='<b>Total · '+coins(cost)+'</b><span>Saldo final · '+coins(advSave.money+(buy?-cost:cost))+'</span>'
  }
  count(1)
  $('count50').oninput=e=>{if(e.target.value!=='')count(e.target.value)}
  $('count50').onchange=e=>count(e.target.value)
  $('max50').onclick=()=>count(max);$('less50').onclick=()=>count(amount-1);$('more50').onclick=()=>count(amount+1)
  $('trade50').onclick=()=>{
   if(selected!==k||action||amount>maxUnits(k)||(buy&&!stock().includes(k)))return
   const n=amount*(buy?1:-1)
   advSave.money-=price(k)*n
   if(k==='bike')advSave.ownsBike=true
   else advSave.bag[k]+=n
   const xp=awardPlayer(mode,2+Math.min(4,Math.floor(price(k)*amount/1500)))
   persistAdventure();refreshQuickItems()
   action=buy?'purchase':'sale';started=performance.now()
   albaSound.cue(action);closeOrder(false);inventory(true)
   const target=desk.querySelector('[data-key="'+k+'"] .shopAction58')||$(buy?'buy50':'sell50')
   target.focus({preventScroll:true})
   motion($('money50'),[{transform:'scale(1.18)',color:'#ffffff'},{transform:'scale(1)',color:'#ffda87'}])
   notice((buy?'Compraste ':'Vendiste ')+item.n+' ×'+amount+' · +'+xp+' EXP')
   const stamp=started
   setTimeout(()=>{if(started===stamp)action=''},reducedFX()?0:540)
  }
 }
 return {enter}
})()
