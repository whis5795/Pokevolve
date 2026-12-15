// Coordinates are in tiles. All terrain, solid tiles and atlas samples use the same seed.
const valley=(()=>{
 const SCALE=5,HALF=4096*SCALE,SIZE=2*HALF,T=16,B=16,wall=12
 const view=$('vista'),ctx=view.getContext('2d'),panel=$('valley'),atlas=$('atlasSheet'),ac=atlas.getContext('2d')
 const abs=Math.abs,round=Math.round,floor=Math.floor,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
 const sin=Math.sin,cos=Math.cos,dist=Math.hypot
 function hash(x,y,s=0){
  let v=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s+23,1274126177)
  v=Math.imul(v^(v>>>13),1274126177)
  return ((v^(v>>>16))>>>0)/4294967296
 }
 function noise(x,y,q,s){
  x/=q;y/=q
  const i=floor(x),j=floor(y)
  x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y)
  return (hash(i,j,s)*(1-x)+hash(i+1,j,s)*x)*(1-y)+(hash(i,j+1,s)*(1-x)+hash(i+1,j+1,s)*x)*y
 }
 // Short walks lead to distinct habitats. Distant terrain has broad, irregular climate regions.
 // Ocean rim, sheltered bay, highlands and small clearings nested inside forests.
 function rim(x,y){
  return mountain(x/SCALE,y/SCALE)
 }
 function mountain(x,y){
  const edge=Math.max(abs(x),abs(y))
  return edge>=4096-90+36*noise(x,y,38,52)
 }
 function biome(x,y){
  x/=SCALE;y/=SCALE
  const d=dist(x,y)
  if(d<28)return 0
  const edge=Math.max(abs(x),abs(y))
  if(mountain(x,y))return 12
  if(edge>2860){
   const shore=edge-3350+420*(noise(x,y,384,42)-.5)+110*(noise(x,y,77,27)-.5)
   if(shore>0)return 14
   if(shore>-46)return 4
  }
  const bend=4*sin(y/12)+3*cos(x/11)
  if(y>95+bend&&y<420+bend&&abs(x+10*sin(y/39))<.62*y+20+bend)return 14
  if(dist(x+1.5,y+47)<9+bend*.5)return 10
  if(dist(x+59,y)<24+bend)return 11
  if(dist((x-75)*.77,y)<22+bend)return 13
  if(dist(x+8,(y+97)*.85)<30+bend)return 12
  const id=climate(x,y)
  if((id===1||id===2)&&noise(x,y,26,90)>.645)return 10
  if((id===2||id===0)&&d>36&&noise(x,y,35,78)>.58)return 11
  if((id===9||id===5)&&noise(x,y,46,75)>.42)return 12
  if(id===3&&noise(x,y,54,36)>.44)return 13
  return id
 }
 function wet(x,y,i){
  if(landmark(x,y)?.town)return false
  if(i===14)return true
  const offRoad=abs(x)>1&&abs(y)>1
  x/=SCALE;y/=SCALE
  if(i===13)return dist((x-75)*.8,y)<15+sin(y*.7)||noise(x,y,19,83)>.37
  return (i===3||i===4)&&offRoad&&noise(x,y,26,17)>.52
 }
 function afloat(x,y){
  const a=round(x),b=round(y),i=biome(a,b)
  return central(a,b)?pool(a,b):!landmark(a,b)&&wet(a,b,i)
 }
 function climate(x,y){
  const d=dist(x,y)
  if(d<28)return 0
  const ripple=9*(noise(x,y,13,6)-.5)+2*sin(y*.13+x*.07)
  if(d<34+ripple)return 0
  if(d<132+4*ripple){
   const sector=floor((Math.atan2(y,x)+Math.PI+Math.PI/8+ripple*.025)*4/Math.PI)%8
   return [2,6,1,9,3,8,4,5][sector]
  }
  if(d<200+4*ripple)return 7
  const u=x+126*(noise(x,y,79,1)-.5)+ripple*2,v=y+116*(noise(x,y,81,9)-.5)
  let best=Infinity,result=0
  const a=floor(u/284),b=floor(v/284)
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   const range=(u-(i+.18+.64*hash(i,j,3))*284)**2+(v-(j+.18+.64*hash(i,j,4))*284)**2
   if(range<best){best=range;result=floor(hash(i,j,8)*10)}
  }
  return result
 }
 const colors=[
  ['#91ca68','#83be62','#b6db70'],['#589762','#51875a','#88b85e'],['#b1d776','#a0c56c','#d6e688'],
  ['#72b693','#65a588','#a1cf91'],['#f4da93','#ebce87','#fff2bb'],['#ceaa57','#c69d50','#f2d074'],
  ['#aaa977','#9b9f68','#d3c489'],['#e7ac62','#dd9b54','#f6cc7d'],['#887e9a','#776f8c','#ab9eb5'],['#daeef1','#c1dfe8','#f7ffff'],
  ['#b1d76d','#9ccc64','#ede17d'],['#a4c860','#9fbd52','#f4dc69'],['#ae8366','#99684e','#e7bd91'],
  ['#67b0a1','#56a389','#b7d77b'],['#296ca3','#246595','#59a4cd']]
 const services=[{x:0,y:0,name:'Mapa del valle',kind:'board'},{x:-6,y:-4,name:'Centro Pokémon',kind:'center'},{x:6,y:-4,name:'Tienda',kind:'shop'},{x:-3,y:3,name:'Banco Alba',kind:'bank'}]
 const sites=services.slice()
 const village=new Map()
 function place(x,y,kind){village.set(x+100*y,kind)}
 for(const sign of [-1,1]){
  for(let n=-wall;n<=wall;n++){
   if(abs(n)<2)continue
   const k=abs(n)===wall||abs(n)===2?'tower':'wall'
   place(n,sign*wall,k);place(sign*wall,n,k)
  }
  for(const [x,y,k] of [[10,-9,'oak'],[8,-10,'pine'],[6,-10,'oak'],[4,-10,'pine'],[10,-6,'cherry'],[10,-4,'hedge'],[10,-3,'hedge'],[9,-3,'flowers'],[3,-3,'lamp'],[2,-7,'flowers'],[2,-8,'hedge'],[2,-9,'lamp'],[9,2,'lamp'],[3,3,'cherry'],[10,4,'oak'],[10,6,'hedge'],[10,7,'flowers'],[10,9,'pine'],[8,10,'cherry'],[6,10,'hedge'],[5,10,'hedge'],[4,10,'flowers'],[3,9,'lamp'],[3,6,'flowers'],[7,2,'flowers'],[6,2,'hedge'],[5,2,'flowers'],[9,-1,'flowers'],[2,6,'hedge']])place(x*sign,y,k)
 }
 for(const {x,y,kind} of services)place(x,y,kind)
 place(-6,7,'fountain');place(-9,7,'bench');place(-4,8,'bench');place(4,8,'bench')
 place(-8,4,'flowers');place(-5,4,'flowers');place(8,4,'flowers');place(9,8,'flowers')
 // Index fixed landmarks by terrain chunk so map sampling stays independent of their count.
 const towns=[],ruins=[],landmarks=new Map()
 function register(place){
  const {x,y,radius}=place
  for(let i=floor((x-radius)/B);i<=floor((x+radius)/B);i++)
   for(let j=floor((y-radius)/B);j<=floor((y+radius)/B);j++)landmarks.set(i+j*SIZE,place)
 }
 function landmark(x,y){
  const p=landmarks.get(floor(x/B)+floor(y/B)*SIZE)
  return p&&abs(x-p.x)<=p.radius&&abs(y-p.y)<=p.radius?p:null
 }
 const central=(x,y)=>abs(x)<=wall&&abs(y)<=wall
 const inside=(x,y)=>central(x,y)||!!landmark(x,y)?.town
 const zoneName=(x,y)=>central(x,y)?'Villa Alba':landmark(x,y)?.name
 const cleared=key=>advSave?.ruinFlags?.includes(key)
 for(const [index,[sx,sy,name,tree,ground,inner,outer]] of [
  [-1,-1,'Pinar Ámbar','amber',5,'Claustro del Eco','Bastión del Ocaso'],
  [1,-1,'Villa Cerezo','cherry',11,'Torre del Viento','Mirador de Escarcha'],
  [-1,1,'Valle Sauco','willow',0,'Patio del Musgo','Templo del Trueno'],
  [1,1,'Peña Azul','pine',10,'Cripta de Cristal','Santuario de Ceniza']
 ].entries()){
  const x=sx*840,y=sy*840
  const town={x,y,name,tree,ground,town:true,radius:12}
  towns.push(town);register(town)
  for(const o of services)sites.push({...o,x:x+o.x,y:y+o.y})
  for(const tier of [0,1]){
   const n=tier?1540:360,x=sx*n,y=sy*n,id=index+4*tier
   const ruin={x,y,id,name:tier?outer:inner,radius:8}
   const guardian={x,y,ax:x,ay:y,k:'wild',species:[190,343,142,314,349,331,334,337][id],
    lv:[62,66,64,68,96,88,90,92][id],dir:1,guardian:'g'+id,habitat:trips[biome(x,y)]}
   ruin.guard=guardian;ruins.push(ruin);register(ruin)
   for(const locked of [false,true]){
    sites.push({x:x+(locked?0:-5),y:y+(locked?-3:4),kind:'chest',name:locked?'Cofre del guardián':'Cofre antiguo',
     key:(locked?'vault':'cache')+id,lock:locked?guardian.guardian:null,
     loot:locked?['stonemoon','mtice','stoneleaf','mtpsychic','candym','stonewater','stonethunder','stonefire'][id]:['ultraball','revive','super','duskball'][index],
     count:locked?(tier?3:1):3})
   }
  }
 }
 // Additional settlements follow the roads near Alba and the outer routes.
 const settlements=[{x:0,y:0,name:'Villa Alba'},...towns]
 for(const [x,y,name,tree,ground] of [
  [-210,0,'Villa Brezo','cherry',11],[0,-275,'Paso del Viento','pine',10],
  [510,0,'Puerto Lirio','willow',0],[0,290,'Pueblo Junco','palm',4],
  [-2180,-470,'Alto Roble','oak',0],[1920,-1320,'Cumbre Clara','snow',10],
  [2130,1170,'Sol de Ámbar','amber',5],[-1260,2050,'Ribera Azul','willow',0],
  [110,39,'Ciudad de los Telares','cherry',11],[-100,64,'Puerto Nácar','palm',4],[32,-120,'Villa Pizarra','pine',10]
 ]){
  const town={x,y,name,tree,ground,town:true,radius:12}
  towns.push(town);settlements.push(town);register(town)
  for(const o of services)sites.push({...o,x:x+o.x,y:y+o.y})
 }
 // Las dos casas del sur de cada localidad tienen puertas utilizables.
 for(const [i,town] of towns.entries())for(const sign of [-1,1]){
  const resident=(i+(sign===1?1:0))%3
  sites.push({x:town.x+sign*6,y:town.y+8,name:['Casa de la guía','Taller de piedra','Casa del correo'][resident],kind:'lodge',resident})
 }
 const hiddenPlaces=[]
 function secret(x,y,style){
  const id=hiddenPlaces.length,temple=style===0
  const p={x,y,id,style,secret:true,radius:temple?10:4,ground:biome(x,y),
   name:['Templo del Alba','Campamento olvidado','Jardín hundido'][style]}
  hiddenPlaces.push(p);register(p)
  const key='relic'+(id*3)
  const loot=['revive','ultraball','super','candym','duskball']
  const chest={x,y:y-(temple?5:0),kind:'chest',secret:true,name:'Cofre abandonado',key,loot:loot[id%loot.length],count:temple?4:2}
  if(temple){
   chest.seals=[1,2].map(n=>'relic'+(id*3+n))
   chest.seals.forEach((k,i)=>sites.push({x:x+(i?5:-5),y:y+1,kind:'seal',name:'Activar cristal',secret:true,key:k}))
  }
  sites.push(chest)
 }
 for(const [x,y,style] of [[-44,-21,0],[39,18,1],[12,-68,2],[-9,93,1],[104,-49,0],[-116,54,2]])secret(x,y,style)
 for(const step of [156,830,3910]){
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
   if(!a&&!b)continue
   const x=round((a+(hash(a,b,step)-.5)*.56)*step),y=round((b+(hash(b,a,step+1)-.5)*.56)*step)
   if(wet(x,y,biome(x,y))||[...settlements,...ruins,...hiddenPlaces].some(p=>abs(p.x-x)<44&&abs(p.y-y)<44))continue
   secret(x,y,floor(hash(a,b,step+2)*3))
  }
 }
 const unmapped=[...ruins,...hiddenPlaces]
 const secretSites=new Map()
 for(const s of sites)if(s.secret){
  const p=landmark(s.x,s.y)
  if(!secretSites.has(p))secretSites.set(p,[])
  secretSites.get(p).push(s)
 }
 const visibleSites=sites.filter(s=>!s.secret)
 function nearbySites(x,y){
  const p=landmark(round(x),round(y))
  return p?.secret?secretSites.get(p):visibleSites
 }
 function secretTile(p,x,y){
  const a=abs(x),b=abs(y),h=hash(x,y,p.id)
  let object=null,path=false
  if(p.style===0){
   path=a<=1||y===2||a===5&&b<5
   if(!x&&y===-5)object='chest'
   else if(a===5&&y===1)object='crystal'
   else if(!x&&y===-8)object='arch'
   else if(a===3&&[-6,-2,4,7].includes(y))object='pillar'
   else if((a===9||b===9)&&a>1&&b>1)object=h<.3?'rubble':'wall'
   else if(y===-3&&a>=2&&a<=6)object='wall'
   else if(!path&&h<.14)object='reeds'
  }else{
   path=a<=1&&y>=0
   if(!x&&!y)object='chest'
   else if(p.style===1){
    if(a===2&&y===-2)object='lamp'
    else if(y===-3&&a<=2||x===-3&&b<2)object='rubble'
    else if(x===3&&y===1)object='bench'
   }else if(a===3&&b===3)object='pillar'
   else if(a===2&&y===-1)object='willow'
   else if(!path&&h<.4)object='flowers'
  }
  return {i:p.style===0?6:p.ground,object,path,water:false,solid:!!object&&!['flowers','reeds'].includes(object)}
 }
 function landmarkTile(p,x,y){
  if(p.secret)return secretTile(p,x,y)
  const a=abs(x),b=abs(y),h=hash(x,y,p.id||p.ground)
  let object=null,solid=false,path=false
  if(p.town){
   path=a<=1||b<=1||a===6&&b<=6||dist(x,y)<3.5
   if(y===-4&&a===6)object=x<0?'center':'shop'
   else if(!x&&!y)object='board'
   else if(x===-3&&y===3)object='bank'
   else if(y===8&&a===6)object='lodge'
   else if(a===3&&[3,-3,-9,9].includes(y))object='lamp'
   else if(a===10&&y===2)object='bench'
   else if((a===11||b===11)&&a>1&&b>1)object=(a+b)%3?'hedge':p.tree
   else if(a===9&&[6,-8].includes(y))object=p.tree
   else if(!path&&h<.14)object='flowers'
   solid=a>=4&&a<=8&&((y>=-7&&y<=-4)||(y>=6&&y<=8))
  }else{
   path=(a<=1||b<=1||a<=5&&b<=5&&h>.33)&&a<8&&b<8
   if((x===-5&&y===4)||(!x&&y===-3))object='chest'
   else if(!x&&y===-6)object='arch'
   else if(a===3&&[-4,0,4].includes(y))object='pillar'
   else if((a===7||b===7)&&a>1&&b>1&&h>.24)object=h>.6?'wall':'rubble'
   else if(a===2&&y===-3)object='crystal'
   else if(a>3&&b>1&&h<.16)object=h<.07?'stone':'reeds'
  }
  solid=solid||!!object&&!['flowers','stone','reeds'].includes(object)
  return {i:p.ground??6,path,object,solid,water:false}
 }
 function chestArt(x,y){
  const o=sites.find(s=>s.x===x&&s.y===y)
  return stamp(cleared(o.key)?'opened':(o.lock&&!cleared(o.lock)||o.seals&&!o.seals.every(cleared))?'sealed':'chest',0)
 }
 function collect(o){
  if(cleared(o.key))return message('Ya abriste este cofre.')
  if(o.seals&&!o.seals.every(cleared))return message('Activa los dos cristales del templo · '+o.seals.filter(cleared).length+'/2')
  if(o.lock&&!cleared(o.lock))return message('Vence o captura al guardián para abrirlo.')
  if(advSave.bag[o.loot]+o.count>999)return message('Haz espacio en la mochila.')
  advSave.bag[o.loot]+=o.count
  advSave.ruinFlags.push(o.key)
  const xp=awardPlayer('find',o.lock?30:14)
  persistAdventure();refreshQuickItems();albaSound.cue('find')
  message(o.name+' · '+STORY_ITEMS[o.loot].n+' ×'+o.count+' · +'+xp+' EXP',3800)
 }
 function pool(x,y){return ((x-6.6)/2.75)**2+((y-6)/2.28)**2<1}
 const trees=new Set(['oak','cherry','amber','pine','willow','palm','snow'])
 function field(x,y){
  const tile=naturalTile(x,y)
  if(trees.has(tile.object)&&(shared?.state.cuts??advSave?.timber)?.[x+','+y])return {i:tile.i,object:'stump',solid:false}
  return tile
 }
 function naturalTile(x,y){
  const p=landmark(x,y)
  if(p)return landmarkTile(p,x-p.x,y-p.y)
  const city=central(x,y),i=city?0:biome(x,y),h=hash(x,y,11),a=abs(x),b=abs(y)
  const path=a<2||b<2||(city&&(abs(a-6)<2&&y>=-4&&y<0||dist(x,y)<3.3))
  if(city){
   let object=village.get(x+y*100)
   if(path&&object==='flowers')object=null
   const solid=(a>=4&&a<=8&&y>=-7&&y<=-4)||dist(x+6,y-7)<1.7||!!object&&object!=='flowers'
   return {i,path,object,solid,water:false}
  }
  if(rim(x,y))return {i,solid:true,object:y%2===0&&(x+y/2)%3===0?'ridge':null}
  if(wet(x,y,i)){
   const shores=i===14?[false,false,false,false]:[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>!wet(x+dx,y+dy,biome(x+dx,y+dy)))
   return {i,water:true,solid:false,shores}
  }
  if(path)return {i,path}
  const cluster=noise(x,y,8,2)
  const cover=[.16,.34,.15,.13,.05,.13,.20,.06,.24,.16,0,.015,.19,.09,0][i]
  let object
  // A staggered lattice leaves corridors even through dense forest.
  if(!(x&1)&&!(y&1)&&h<cover*(.6+cluster*3)){
   object=['oak','pine','cherry','willow','palm','amber','pillar','cactus','crystal','snow','grass','oak','ridge','willow','palm'][i]
   if(i===1&&h<.34)object='oak'
  }
  if(i===12&&object&&(a<4||b<4||x%4||y%4))object=null
  if((i===10||i===11)&&!object&&h<.24)object=h<.09?'flowers':'reeds'
  const solid=!!object&&object!=='flowers'&&object!=='reeds'
  if(!object&&i===12&&abs(x)>2&&abs(y)>2&&h<.085)object='alpine'
  if(!object&&hash(x,y,18)<.16*cluster)object=i>=5?'stone':i===2||h<.45?'flowers':'grass'
  return {i,object,solid}
 }
 function canvas(w,h){const el=document.createElement('canvas');el.width=w;el.height=h;return el}
 // Pixel primitives. Every sprite is painted once, then reused by depth-sorted rows.
 let c
 function r(x,y,w,h,color){c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))}
 function oval(x,y,w,h,color){
  for(let j=-h;j<=h;j++){
   const m=round(w*Math.sqrt(1-j*j/(h*h+.3)))
   r(x-m,y+j,m*2+1,1,color)
  }
 }
 function line(x,y,u,v,color,w=1){
  const steps=Math.max(abs(x-u),abs(y-v),1)
  for(let j=0;j<=steps;j++)r(x+(u-x)*j/steps,y+(v-y)*j/steps,w,w,color)
 }
 const ink='#354149',brown='#794b37',light='#fff1bd',gold='#f8b94c',dark='#314a43'
 function shadow(x,y,w,h){oval(x,y,w,h,'#193b413e')}
 function flower(x,y,col){r(x,y,1,4,'#458747');r(x-1,y+2,3,1,'#73a745');r(x-2,y-1,5,2,col);r(x-1,y-2,3,4,col);r(x,y,1,1,'#ffd049')}
 const leafSets={
  oak:['#245944','#32804b','#58a847','#80c849','#b5de5e'],
  cherry:['#894662','#bf5270','#e7798a','#ffa7a5','#ffe0c2'],
  amber:['#8b4739','#b75a33','#df8438','#fbb94b','#ffe284'],
  willow:['#245b55','#317862','#449a67','#7dbe67','#b1db6f']
 }
 function bush(x,y,w,h,p,seed){
  oval(x,y,w,h,p[0]);oval(x,y-1,w-1,h-1,p[1]);oval(x-1,y-3,w-2,Math.max(2,h-3),p[2])
  for(let j=0;j<w*1.8;j++){
   const dx=floor(hash(seed,j)*w*1.7-w*.85),dy=floor(hash(j,seed,3)*h*1.5-h*.92)
   if((dx/w)**2+(dy/h)**2>.82)continue
   const k=dy<0?3:2
   r(x+dx-1,y+dy,4,2,p[k]);r(x+dx,y+dy-1,2,1,p[k+1])
  }
 }
 function plant(k,seed,lift=0){
  const p=leafSets[k]||leafSets.oak
  shadow(2,0,16,5)
  r(-4,-25-lift,9,26+lift,ink);r(-3,-24-lift,7,24+lift,brown);r(-2,-17-lift,2,16+lift,'#bf8050')
  if(lift){
   for(let j=0;j<8;j++)r(-3+floor(hash(seed,j)*5),-5-j*5,1,3,j%2?'#723e32':'#d89758')
  }
  for(const s of [-1,1]){line(0,-6,6*s,0,brown,2);line(0,-10-lift,10*s,-20-lift,brown,3)}
  if(lift)c.translate(0,-lift)
  if(k==='pine'||k==='snow'){
   for(let j=0;j<3;j++)for(let m=0;m<17;m++){
    const w=round(m*(.94-j*.14)),y=-25-j*11+m
    r(-w,y,w*2+1,2,'#204f49');r(-w+1,y,w*2-1,1,m>13?'#286950':k==='snow'?'#a6d5de':'#308859')
    if(m<13)r(-w+1,y,w,1,k==='snow'?'#fffef0':'#62af64')
   }
  }else if(k==='palm'){
   for(let j=0;j<7;j++)for(let m=0;m<18;m++){
    const x=m*cos(j*.9),y=-26-10*sin(m*.15)+m*.7*sin(j*.9)
    r(x-2,y,5,6,'#22725b');r(x-2,y,5,3,'#73bf50')
   }
   oval(2,-25,3,3,brown)
  }else{
   for(const [x,y,w,h] of [[0,-21,17,12],[-10,-21,10,9],[10,-22,10,10],[3,-30,14,11],[-7,-30,11,10],[0,-37,10,8]])bush(x,y,w,h,p,seed+x+y)
   if(k==='willow')for(let j=-16;j<=16;j+=4)r(j,-24,3,14+hash(j,seed)*8,p[3])
  }
 }
 function house(center){
  const roof=center?['#81394b','#c94b47','#ed684e','#fe9b65']:['#214863','#26789d','#40a5c1','#7ad9da']
  shadow(3,1,48,8)
  r(-44,-36,88,38,ink);r(-42,-32,84,32,'#c28a63')
  r(-40,-31,80,25,'#ffe5ad')
  for(let i=-39;i<40;i+=11){r(i,-5,10,4,'#ecd399');r(i,-5,10,1,light)}
  for(const s of [-1,1]){
   const x=27*s
   r(40*s-2,-32,4,31,brown);r(40*s-1,-31,1,30,'#ecaf71')
   r(x-10,-26,21,17,brown);r(x-9,-25,19,15,light);r(x-8,-24,17,13,'#225773')
   r(x-7,-22,15,10,'#579eac');r(x-7,-17,15,5,'#a7e2d3')
   for(let i=-6;i<6;i+=7)line(x+i,-16,x+i+4,-21,'#fff2ca',2)
   r(x,-24,1,14,light);r(x-8,-21,17,1,light)
   r(x-11,-10,23,4,brown);r(x-10,-9,21,2,'#c9764a')
   for(let i=-8;i<=8;i+=4)flower(x+i,-12,i%8?'#fff8da':'#ff8892')
   r(x-11,-31,23,6,roof[0])
   for(let i=0;i<5;i++){r(x-11+i*5,-31,5,5,i%2?light:roof[2]);r(x-11+i*5,-26,4,2,i%2?'#e2c583':roof[1])}
  }
  r(-12,-29,25,31,brown);r(-10,-26,21,27,'#583f39');r(-8,-23,17,24,'#1c3943')
  for(let j=0;j<2;j++){const x=j*8-7;r(x,-22,7,20,'#367889');r(x,-20,7,10,'#82c8c4');r(x,-6,7,4,'#295066');r(x+3,-12,2,4,light)}
  r(-13,0,27,5,'#9e7655');r(-12,0,25,2,'#fff0c8');r(-14,3,29,2,'#efcf9a')
  r(24,-64,11,20,brown);r(26,-65,7,19,'#ecbf87');r(22,-66,15,4,ink)
  for(let y=0;y<26;y++){
   const w=38+floor(y*.45)
   r(-w-1,-58+y,w*2+3,3,ink);r(-w,-58+y,2*w+1,1,roof[y%6===5?0:y%6===0?3:2])
   for(let x=-w+4+(floor(y/6)%2)*4;x<w;x+=8)r(x,-58+y,1,1,roof[1])
  }
  r(-49,-33,99,3,roof[0]);r(-47,-32,95,1,roof[3])
  r(-40,-60,81,4,roof[0]);r(-39,-60,79,2,roof[3])
  for(let j=0;j<20;j++){r(-j,-52+j,2*j+1,3,ink);r(-j+3,-50+j,Math.max(0,2*j-5),1,'#f7cd87')}
  for(const s of [-1,1])line(0,-54,s*22,-33,roof[3],3)
  oval(0,-41,11,11,ink);oval(0,-41,9,9,light)
  if(center){r(-2,-48,5,15,'#e14349');r(-7,-43,15,5,'#e14349')}
  else{r(-4,-47,9,7,brown);r(-2,-45,5,4,light);r(-6,-43,13,9,'#b47535');r(-5,-42,11,6,gold);r(-1,-41,3,3,light)}
  r(-16,-32,33,4,roof[0]);r(-16,-32,33,2,roof[3])
 }
 function masonry(tower,seed){
  const w=tower?12:8,h=tower?34:21
  r(-w,-h,w*2,h+6,'#515765')
  for(let j=0;j<h+3;j+=5){
   const start=j%10?-4:0
   for(let i=start;i<w*2;i+=8){
    const x=Math.max(0,i),width=Math.min(w*2,i+8)-x
    r(-w+x,-h+j,width-1,4,['#999494','#898995','#a7a29d'][floor(3*hash(i,j,seed))])
    r(-w+x,-h+j,width-1,1,'#c1b8a8')
   }
  }
  r(-w,-h,2*w,6,'#d1cab7');r(-w,-h,2*w,2,'#f6e2bd')
  for(let i=-w;i<w;i+=8){
   r(i,-h-5,6,9,'#676979');r(i,-h-4,5,6,'#beb6af');r(i,-h-5,6,2,'#f2e0bd')
  }
  if(tower){
   r(-3,-20,6,12,ink);r(-1,-19,2,9,'#e5ae62')
   r(-1,-57,2,25,brown);oval(0,-57,2,2,gold)
   for(let x=1;x<17;x++)r(x,-55+sin(x*.37),1,11-x*.48,x<4?gold:'#de5051')
   r(6,-51,3,3,light)
  }else if(seed===1){
   for(let i=-6;i<7;i+=3){const h=4+floor(11*hash(i,3));r(i,-16,2,h,'#487749');r(i-1,-18,4,5,'#7eac4b');r(i,-18+h,3,2,'#91b64e')}
  }
 }
 function sprite(k,s){
  if(trees.has(k))return plant(k,s)
  if(k==='center'||k==='shop')return house(k==='center')
  if(k==='wall'||k==='tower')return masonry(k==='tower',s)
  shadow(1,1,7,3)
  switch(k){
   case 'bank':
    shadow(0,1,16,4)
    r(-13,-26,27,28,ink);r(-12,-25,25,25,'#285066')
    for(let i=0;i<9;i++){
     const w=2+2*i
     r(-w,-36+i,2*w+1,2,ink);r(2-w,-35+i,2*w-3,1,'#44867f')
    }
    r(-16,-27,33,3,ink);r(-15,-27,31,2,gold)
    for(const x of [-11,8]){
     r(x,-23,4,20,'#cc9053');r(x,-23,2,20,light)
     r(x-1,-23,6,2,gold);r(x-1,-5,6,2,gold)
    }
    r(-6,-18,13,18,ink);r(-5,-16,11,8,'#4ec9b2');r(-3,-14,6,1,light)
    r(-4,-6,9,2,gold);r(-14,-2,29,3,'#aa7752');r(-14,-2,29,1,light)
    oval(0,-26,7,7,ink);oval(0,-26,6,6,gold);oval(0,-26,4,4,'#bb762f')
    r(-1,-29,2,7,light);r(-3,-27,6,2,light)
    break
   case 'lodge':
    shadow(0,1,36,6)
    r(-31,-33,62,36,ink);r(-29,-31,58,32,'#eeb16f')
    for(let y=-28;y<0;y+=5)r(-29,y,58,2,'#bf7953')
    r(15,-51,9,23,ink);r(17,-49,5,15,'#ad6954')
    for(let j=0;j<18;j++){
     const w=25+floor(j*.7)
     r(-w,-46+j,2*w,2,j%5===0?'#2a4856':['#387377','#b45763','#5461a4'][s])
     r(-w+1,-46+j,w,1,j%5===1?'#ffe4b2':['#5daa99','#e78979','#949be0'][s])
    }
    r(-36,-28,72,4,ink);r(-34,-27,68,1,gold)
    for(const x of [-18,18]){
     r(x-7,-19,14,14,brown);r(x-5,-17,10,10,'#ffec9d')
     r(x,-17,1,10,brown);r(x-5,-13,10,1,brown)
     for(let u=-6;u<=6;u+=4)flower(x+u,-4,'#ff91a3')
    }
    r(-6,-17,12,19,ink);r(-4,-15,8,16,brown);r(1,-8,2,2,gold);break
   case 'arch':
    for(const side of [-1,1]){
     const x=side*23
     shadow(x,1,12,4)
     for(let j=0;j<6;j++){
      const u=x-(j>3?(j-3)*4*side:0)
      r(u-9,-8*j-7,18,8,ink);r(u-8,-8*j-7,15,7,'#958c76')
      r(u-8,-8*j-7,8,6,'#d1c8a6');r(u-8,-8*j-7,13,1,light)
     }
     r(x-13,-34,26,5,'#6b695a');r(x-12,-35,24,3,'#b8b391')
     for(let j=0;j<7;j++)r(x-10+j*3,-36,3,3+floor(hash(j,side)*15),j%2?'#49905b':'#7cb351')
     r(x-10,-4,21,5,ink);r(x-9,-5,19,3,'#b3ab91')
    }
    for(let j=0;j<11;j++){
     const w=6-abs(j-5);r(-w,-52+j,w*2,1,'#294953');r(1-w,-52+j,w,1,'#70eee4')
    }
    break
   case 'rubble':
    for(let j=0;j<3;j++){r(-8+j*4,-3-j*4,11,5,ink);r(-7+j*4,-3-j*4,8,4,j===2?'#7c9955':'#aca68e')}break
   case 'sealed':case 'opened':case 'chest':{
    const open=k==='opened',metal=k==='sealed'?'#bdadff':gold
    r(-10,-11,21,13,ink);r(-9,-10,19,10,brown)
    r(-10,open?-18:-14,21,8,ink);r(-9,open?-17:-13,19,5,open?'#654546':'#dd7745')
    for(const x of [-7,6])r(x,-12,2,12,metal)
    r(-9,-8,19,2,metal)
    if(open)r(-8,-10,17,4,'#271f34')
    else{r(-3,-9,7,6,metal);r(0,-8,2,3,ink);r(-5,-18,1,7,light);r(-8,-15,7,1,light)}
    break
   }
   case 'stump':
    r(-5,-4,11,6,'#663c2b');r(-3,-3,2,5,'#ad6740')
    oval(0,-4,6,3,'#794527');oval(0,-4,5,2,'#f6c279');oval(0,-4,2,1,'#bd793a')
    return
   case 'board':
    for(const x of [-10,10]){r(x-2,-19,5,21,ink);r(x-1,-19,2,20,'#b47741')}
    r(-16,-27,33,23,ink);r(-15,-26,31,21,brown);r(-13,-24,27,17,'#ffe298')
    r(-12,-23,25,14,'#a0c96d')
    for(let j=0;j<14;j++){r(sin(j*.6)*4,-23+j,3,1,'#52bcd1');r(-12+j,-20+j*.5,2,1,light)}
    r(6,-18,3,5,'#cf4e41');r(5,-17,5,2,'#cf4e41')
    for(let j=0;j<6;j++){r(-12-j,-32+j,25+2*j,2,ink);r(-11-j,-32+j,23+2*j,1,j===0?'#8fdbbc':'#338879')}
    oval(0,-30,3,3,gold);r(-1,-31,3,3,light);break
   case 'lamp':
    r(-4,-4,9,6,ink);r(-2,-25,5,22,ink);r(-1,-24,1,21,'#b47c42')
    r(-5,-29,11,11,ink);r(-4,-28,9,8,gold);r(-2,-27,5,6,'#fffacc')
    r(-6,-30,13,2,dark);r(-3,-33,7,3,dark);r(-1,-35,3,3,gold);break
   case 'flowers':
    for(let i=0;i<7;i++)flower(i*2-6,round(hash(i,s)*7)-6,['#fff7d7','#ff8590','#ffbf39'][i%3]);break
   case 'grass':
    for(let i=-6;i<7;i+=2)line(i,1,i-2,-3-5*hash(i,s),'#508c41',2);break
   case 'hedge':bush(0,-5,10,8,leafSets.oak,s);break
   case 'bench':
    for(let x of [-9,8])r(x,-11,3,13,ink)
    for(let j of [-12,-8,-4]){r(-12,j,25,4,brown);r(-12,j,25,2,'#e39d56')}break
   case 'fountain':
    for(const [y,w,h,col] of [[0,27,13,'#565e68'],[-4,27,13,'#afae9d'],[-7,26,12,light],[-7,23,10,'#4388a1'],[-6,22,9,'#59cee0'],[-6,16,6,'#89efea']])oval(0,y,w,h,col)
    r(-4,-24,9,18,'#9b9187');r(-3,-24,4,17,light);oval(0,-21,13,6,'#9f948a');oval(0,-24,13,5,light);oval(0,-24,11,4,'#62cadd')
    for(const x of [-10,-7,6,9])r(x,-22,2,14,'#dffff7')
    r(-2,-36,5,13,'#f8fff0');oval(0,-36,3,3,'#9ef5f0');break
   case 'cactus':
    for(const [x,h,y] of [[-2,25,0],[-9,11,-7],[5,9,-11]]){r(x-1,y-h,7,h+1,dark);r(x,y-h,5,h,'#4d9766');r(x,y-h,2,h,'#a1c95d');r(Math.min(x,0),y-3,abs(x)+2,3,'#437f57')}
    flower(0,-27,'#ff8285');break
   case 'pillar':
    r(-8,-5,17,6,ink);r(-6,-27,13,23,'#807a65');r(-5,-26,8,23,'#c8bd91');r(-8,-29,17,5,light);r(-7,-29,9,3,'#7f9f47');break
   case 'crystal':
    for(let x of [5,-6,0])for(let j=0;j<(x?14:25);j++){
     const w=Math.min(4,j)
     r(x-w,j-(x?14:25),2*w+1,1,'#574494');r(x-w,j-(x?14:25),w,1,'#b5aeff')
    }break
   case 'alpine':
    shadow(0,1,6,2)
    r(-1,-9,3,11,brown)
    for(let i=0;i<3;i++)for(let u=0;u<8;u++){
     const a=floor(u*(1-i*.2))
     r(-a,-11-i*5+u,2*a+1,2,'#335448')
     r(-a,-11-i*5+u,a+1,1,'#789354')
    }
    break
   case 'ridge':{
    shadow(1,0,24,6)
    for(const [cx,h] of [[-13,25],[13,32],[0,46+s*3]]){
     for(let j=0;j<h;j++){
      const w=round(j*.41),snow=j<12+(s+cx)%3
      r(cx-w,j-h,w*2+1,2,'#51474b')
      r(cx-w+1,j-h,w,1,snow?'#fff7d9':'#db9360')
      r(cx+1,j-h,w-1,1,snow?'#b9dae7':'#925e50')
      if(j>7){
       const q=floor(j*.12)
       r(cx-q,j-h,q,1,snow?'#e0f5ef':'#ad7050')
       if(j%7<3)r(cx-w+2,j-h,Math.max(1,w/2),1,snow?'#fffdeb':'#f6bd78')
      }
     }
    }
    for(let i=-17;i<=17;i+=8){
     const y=-1-floor(5*hash(i,s))
     oval(i,y,5,4,'#75534b');oval(i-1,y-1,4,3,'#946e52');r(i-3,y-4,4,1,'#e6aa72')
    }
    break
   }
   case 'reeds':
    for(let i=-6;i<7;i+=3){const y=-7-floor(hash(i,s)*7);line(i,0,i-3,y,'#788e43',2);r(i-3,y-3,2,4,'#fbe397')}
    break
   case 'stone':oval(0,-2,5,4,'#736764');oval(-1,-4,4,2,'#b4ab95');r(-2,-6,3,1,light);break
  }
 }
 const art=new Map(),chunks=new Map()
 function stamp(k,s){
  const key=k+':'+s
  if(!art.has(key)){
   const el=canvas(112,88);c=el.getContext('2d');c.translate(56,68);sprite(k,s);art.set(key,el)
  }
  return art.get(key)
 }
 // Keep overhead silhouettes and collisions unchanged. The canopy starts above eye height.
 function tallTree(o){
  const seed=floor(hash(o.x,o.y)*3),key='tall:'+o.k+':'+seed
  if(!art.has(key)){
   const img=canvas(48,116)
   c=img.getContext('2d');c.translate(24,104)
   plant(o.k,seed,38+seed*5)
   art.set(key,img)
  }
  return art.get(key)
 }
 function paintTile(x,y,t){
  const p=colors[t.i],a=hash(x,y,1),b=hash(x,y,2)
  if(t.path){
   const paved=inside(x,y)
   r(0,0,T,T,paved?'#c49962':'#e0b66f')
   for(let j=0;j<4;j++){
    const col=paved?['#f2cf94','#f0c789','#eec689']:['#f0d18b','#eaca83','#edc481']
    for(let i=0;i<2;i++){
     const k=floor(hash(x*2+i,y*4+j)*3)
     r(i*8,j*4,8,paved?3:4,col[k])
     if(paved)r(i*8,j*4,7,1,'#ffe1a4')
    }
   }
   if(!paved){
    r(2+9*b,2+9*a,3,1,'#c79a60')
    for(let j=0;j<16;j+=2){
     const n=1+floor(4*hash(x,y,j))
     if(abs(x)>1&&abs(y)===1)r(j,y>0?16-n:0,2,n,p[0])
     if(abs(y)>1&&abs(x)===1)r(x>0?16-n:0,j,n,2,p[0])
    }
   }
  }else if(t.i===14||t.i===13&&t.water){
   const deep=noise(x,y,8,9)
   const ocean=t.i===14
   const color=(ocean?['#205e94','#246ba3','#2776aa','#2b81b9']:['#258999','#289aa6','#39afbc','#52bac0'])[Math.min(3,floor(deep*4))]
   r(0,0,16,16,color)
   if(b<.32){r(4,5+a*8,4,1,'#99e8e7');r(8,4+a*8,3,1,'#70c5db')}
   if(a<.35)r(2+5*a,3,7,1,ocean?'#5097c8':'#70cfc4')
   if(ocean&&a>.88){
    r(2,7,4,1,'#70c9e4');r(6,6,6,1,'#8dd2eb');r(12,7,3,1,'#65bbdc')
    r(4,9,5,1,'#449ec8')
   }
   if(b>.985){
    oval(8,12,7,3,'#194669')
    for(let k=0;k<4;k++){r(1,5+k*2,14,2,'#6b433c');r(1,5+k*2,13,1,'#efbf78')}
    for(const dx of [2,12]){r(dx,2,2,8,'#924d35');r(dx,2,2,2,'#ffe398')}
    r(7,0,1,9,'#372744');r(8,0,4,3,'#f56e54')
   }else if(b>.957){
    oval(8,11,5,2,'#beecee');r(5,8,6,3,'#bd4649');r(6,6,4,2,'#fff4e5');r(7,3,2,3,'#ff8058')
   }else if(b>.90){
    for(let k=2;k<13;k+=4){r(k,8+k%3,2,4,'#1f807f');r(k-1,7+k%3,2,3,ocean?'#ee9f9b':'#81e9b6')}
   }
   if(!ocean)for(let j=0;j<4;j++)if(t.shores[j]){
    r(j===0?13:0,j===2?13:0,j<2?3:16,j<2?16:3,'#a2e4d8')
   }
  }else if(t.water){
   r(0,0,T,T,'#46afbc');r(0,0,T,1,'#59c6ca');r(2,4+8*b,5,1,'#a2eeea')
   for(let j=0;j<4;j++)if(t.shores[j]){
    const [x0,y0]=[[13,0],[0,0],[0,13],[0,0]][j]
    r(x0,y0,j<2?3:16,j<2?16:3,'#92e3cf')
    r(x0+(j===0?2:0),y0+(j===2?2:0),j<2?1:16,j<2?16:1,'#f1edb5')
   }
   if(a>.68){oval(8,9,5,3,'#287b68');oval(8,8,5,3,'#8ac556');r(6,6,4,1,'#c6e472');if(b<.5)flower(8,4,'#ffe4de')}
  }else{
   r(0,0,T,T,noise(x,y,4,11)>.6?p[1]:p[0])
   // Dither nearby terrain into a narrow border without changing collision tiles.
   const village=landmark(x,y)
   if(village?.town){
    const edge=Math.max(abs(x-village.x),abs(y-village.y))
    if(edge>8){
     const native=biome(x,y)
     for(let j=0;j<(edge-8)*3;j++)r(hash(x,y,j+61)*14,hash(y,x,j+82)*14,3,3,colors[native][j%2])
    }
   }else if(!inside(x,y)){
    const n=biome(x+round((a-.5)*12),y+round((b-.5)*12))
    if(n!==t.i&&n!==14){
     c.globalAlpha=.24;r(0,0,T,T,colors[n][0]);c.globalAlpha=1
     for(let j=0;j<5;j++)r(hash(x,y,j+50)*13,hash(y,x,j+67)*14,3,2,colors[n][j%2])
    }
   }
   for(let i=0;i<8;i++){const u=hash(x,y,i+2)*14,v=hash(y,x,i+14)*14;r(u,v,2,1,i%3?p[1]:p[2])}
   if(b>.55){r(3,5,1,2,p[1]);r(4,6,2,2,p[1]);r(6,4,1,3,p[2])}
   if(a>.91&&t.i<5)flower(10,9,b>.6?'#fff7cb':'#ffe37e')
  }
 }
 function chunk(bx,by){
  const id=by*(HALF*2/B)+bx
  let tile=chunks.get(id)
  if(tile){chunks.delete(id);chunks.set(id,tile);return tile}
  const ground=canvas(B*T,B*T),brush=ground.getContext("2d"),objects=[],water=[]
  for(let j=0;j<B;j++)for(let i=0;i<B;i++){
   const x=bx*B+i,y=by*B+j,t=field(x,y)
   c=brush
   c.setTransform(1,0,0,1,i*T,j*T)
   paintTile(x,y,t)
   if(t.object)objects.push({x,y,k:t.object,pic:stamp(t.object,floor(hash(x,y)*3))})
   if(t.water&&hash(x,y)<.25)water.push({x,y})
  }
  tile={ground,objects,water,wild:residents(bx,by)}
  chunks.set(id,tile)
  if(chunks.size>(CFG.eco||CFG.graphics==='low'?32:80))chunks.delete(chunks.keys().next().value)
  return tile
 }
 let player,ratio=2,raf=0,prev=0,walk=0,frame=0,running=false,focus=null,modal=null,drag=null
 let dirty=false,destination=[],intent=null,lastWrite=0,lastMessage=0
 const keys=new Set(),directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0],ArrowLeft:[-1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}
 const wildAtlas=new Image()
 wildAtlas.src=FU
 // Each spawn belongs to its original block. Track travelers separately when they cross it.
 let localWild=[],near=null,hitDelay=0,worldSave=null
 const sprint=11,pursuitSpeed=sprint*.95
 let tired=false,activeZone='',candidate='',enteredAt=0,arrivalFx=null
 function stamina(dt,sprinting){
  const bar=$('energy54'),box=$('endurance54')
  const before=advSave.stamina
  advSave.stamina=clamp(before+dt*(sprinting?-100/8.8:100/9),0,100)
  if(advSave.stamina===0&&!tired){
   tired=true
   message('Sin resistencia · Recupera el aliento',1800)
  }
  if(advSave.stamina>=50)tired=false
  if(box.hidden!==(!sprinting||tired))box.hidden=!sprinting||tired
  if(!box.hidden){
   bar.value=advSave.stamina
   bar.style.setProperty('--energy',advSave.stamina<20?'#ff8a54':'#ffdf76')
  }
 }
 function arrival(zone,color){
  const now=performance.now()
  if(!activeZone)activeZone=zone
  if(zone!==candidate){candidate=zone;enteredAt=now}
  if(zone===activeZone||now-enteredAt<350)return
  activeZone=zone
  const box=$('arrival54')
  arrivalFx?.cancel()
  box.hidden=false;box.firstElementChild.textContent=zone
  box.style.setProperty('--tint',color)
  const low=reducedFX()
  arrivalFx=box.animate([{opacity:0},{opacity:low ? .75 : 1,offset:.23},{opacity:low ? .75 : 1,offset:.62},{opacity:0}],{duration:1850,easing:'ease-in-out'})
  arrivalFx.onfinish=()=>box.hidden=true
 }
 let pursuit=false
 function setPursuit(active){
  if(active===pursuit)return
  pursuit=active;panel.classList.toggle('still50',!!reducedFX())
  panel.classList.toggle('pursuit50',active)
  if(active)albaSound.cue('threat')
 }
 function soundState(){
  if(!player||!panel.classList.contains('on'))return null
  const closest=localWild.reduce((a,o)=>gap(o)<7&&(!a||gap(o)<gap(a))?o:a,null)
  return {biome:inTown(player.x,player.y)?'town':region().id,pursuit,paused:!!modal||editing,
   species:closest?.species,pan:closest?clamp((closest.x-player.x)/6,-1,1):0}
 }
 function recover(dt){
  if(advSave.trainerHP>=100)return
  advSave.regenIn-=dt
  if(advSave.regenIn<=1e-7){
   advSave.trainerHP++
   advSave.regenIn+=1
   dirty=true
  }
 }
 const travelers=new Set(),steps=[[0,1],[1,0],[0,-1],[-1,0]]
 const inTown=(x,y)=>inside(round(x),round(y))
 const gap=o=>dist(player.x-o.x,player.y-o.y)
 const canReach=o=>!inTown(player.x,player.y)&&gap(o)<=2.25
 // Several creatures can search the same corridor within one frame.
 const passages=new Map()
 function roamingTile(x,y,water){
  if(central(x,y)||landmark(x,y)||x< -HALF||x>=HALF||y< -HALF||y>=HALF)return false
  const key=y*SIZE+x
  let kind=passages.get(key)
  if(kind===undefined){
   const t=field(x,y)
   kind=t.water?2:t.solid?0:1
   if(passages.size>=8192)passages.clear()
   passages.set(key,kind)
  }
  return kind===(water?2:1)
 }
 // Normal wildlife follows a reversible, seeded trail on the Firebase clock.
 // Only claims and active chases need to travel through the room.
 let cutting=false,shared=null,claimPending=false,encounterKey='',waitingWild=null,encounter=null,retreat=null
 const spawnKey=o=>o.ax+','+o.ay
 // Nest anchors use the same seeded map as other wildlife. No atlas markers.
 const nestsByBlock=new Map(),nestSpecies=new Set([59,64])
 for(const [i,town] of settlements.entries()){
  for(const side of [-1,1]){
   for(let d=42+floor(hash(i,side,812)*34);d<105;d++){
    const x=town.x+d*side,y=town.y+side*3
    if(landmark(x,y)||naturalTile(x,y).solid||naturalTile(x,y).water||
       ![1,2,3].every(j=>{const t=naturalTile(x,y-j*side);return !t.solid&&!t.water}))continue
    const k=floor(x/B)+floor(y/B)*SIZE
    if(!nestsByBlock.has(k))nestsByBlock.set(k,[])
    nestsByBlock.get(k).push({x,y,species:side>0?64:59})
    break
   }
  }
 }
 let soloNests=null,nearNest=null,localNests=[]
 const isNight=ms=>floor(ms/(AlbaCycle.day/4))%4===3
 const watchDuration=180000
 function guardPost(o){
  for(const [dx,dy] of steps){
   const x=o.ax+dx,y=o.ay+dy
   if(roamingTile(x,y,false))return {x,y}
  }
  return {x:o.ax,y:o.ay}
 }
 // Follow the outside of the walls. Route finding rejects every town tile.
 const ring=[[0,-14],[10,-14],[14,-10],[14,0],[14,10],[10,14],[0,14],[-10,14],[-14,10],[-14,0],[-14,-10],[-10,-14]]
 function watchTown(o,h,town,dt){
  if(h.town!==town.name){
   h.town=town.name
   h.corner=ring.reduce((best,[x,y],i)=>dist(h.x-town.x-x,h.y-town.y-y)<dist(h.x-town.x-ring[best][0],h.y-town.y-ring[best][1])?i:best,0)
   if(dist(h.x-town.x,h.y-town.y)>28){
    // A fast travel destination may be thousands of tiles away.
    for(const [x,y] of ring)if(roamingTile(town.x+x,town.y+y,false)){
     h.x=h.toX=town.x+x;h.y=h.toY=town.y+y;break
    }
   }
  }
  if(dist(h.x-h.toX,h.y-h.toY)<.001){
   const [a,b]=ring[h.corner]
   const next=routeTo({...o,toX:h.toX,toY:h.toY},(x,y)=>dist(x-town.x-a,y-town.y-b)<=1.5,650)?.pop()
   if(!next){h.corner=(h.corner+1)%ring.length;h.walking=false;return}
   h.toX=next.x;h.toY=next.y
  }
  const dx=h.toX-h.x,dy=h.toY-h.y,f=Math.min(1,dt*3.4/dist(dx,dy))
  h.x+=dx*f;h.y+=dy*f;h.walking=true
  if(dx)h.dir=Math.sign(dx)
 }
 function nestArt(g,x,y,empty){
  c=g;shadow(x,y,13,5)
  oval(x,y-2,12,6,'#563a2b');oval(x,y-3,11,5,'#cd924d');oval(x,y-4,9,3,'#704331')
  if(!empty)for(const dx of [-4,4]){
   oval(x+dx,y-7,4,6,ink);oval(x+dx,y-7,3,5,'#fff3c8')
   oval(x+dx+1,y-6,1,2,dx>0?'#9f70b0':'#57babb');r(x+dx-2,y-10,2,2,'white')
  }
  for(let j=0;j<6;j++)line(x-11+3*j,y-3+j%2,x-6+3*j,y+1-j%2,j%2?'#edbd68':'#ae6637',2)
 }
 function robNest(o){
  if(!o||o.empty||claimPending)return
  if(advSave.bag.wildEgg>=999)return message('No caben más huevos.')
  const take=n=>{
   if(![1,2].includes(n))return
   const count=Math.min(n,999-advSave.bag.wildEgg)
   advSave.bag.wildEgg+=count
   advSave.nestLoot[spawnKey(o)]=advSave.worldMs+AlbaCycle.day
   AlbaCycle.sync(advSave);persistAdventure()
   hitDelay=Math.max(hitDelay,.75);albaSound.cue('find')
   message('¡Huevo silvestre ×'+count+'! · ¡Huye!',2000)
   nearNest=null
  }
  if(shared)return reserve('nest',o.ax,o.ay,take)
  try{take(soloNests.claim(1,{kind:'nest',x:o.ax,y:o.ay},player))}
  catch(error){message(error.message)}
 }
 function patrol(o,time){
  if(o.nest){
   const post=o.post??=guardPost(o)
   o.x=post.x;o.y=post.y;o.alert=0;o.walking=o.hunting=o.angry=o.watching=false
   return
  }
  if(!o.trail){
   const path=[{x:o.ax,y:o.ay}]
   let x=o.ax,y=o.ay
   for(let i=0;i<6;i++){
    const start=floor(hash(o.ax,o.ay,300+i)*4)
    for(let j=0;j<4;j++){
     const [dx,dy]=steps[(start+j)%4],a=x+dx,b=y+dy
     if(dist(a-o.ax,b-o.ay)>3.5||central(a,b)||landmark(a,b))continue
     const t=naturalTile(a,b)
     if(!!t.water!==o.water||!o.water&&t.solid)continue
     x=a;y=b;path.push({x,y});break
    }
   }
   o.trail=path.concat(path.slice(1,-1).reverse())
  }
  const path=o.trail,t=(time/1480+hash(o.ax,o.ay,333)*12)%path.length,i=floor(t)
  const a=path[i],b=path[(i+1)%path.length],f=Math.min(1,(t-i)*2.3)
  o.x=a.x+(b.x-a.x)*f;o.y=a.y+(b.y-a.y)*f
  o.walking=f<1&&a!==b;o.dir=b.x<a.x?-1:1
  o.hunting=false;o.alert=0
 }
 function invalidateRoom(){
  chunks.clear();passages.clear();travelers.clear();radarX=Infinity
  localWild=[];near=null;setPursuit(false)
 }
 function makeWorld(creating,solo=false){
  const state={origin:solo?0:Date.now()-advSave.worldMs,looted:{},cuts:{},hidden:{},hunts:{},clocks:{}},cache=new Map()
  let last=0,offset=0,ready=creating
  const now=()=>solo?advSave.worldMs:Date.now()+offset
  const validKey=k=>/^-?\d{1,5},-?\d{1,5}$/.test(k)&&k.split(',').every(n=>+n>=-HALF&&+n<HALF)
  let imported=0
  if(creating)for(const [key,t] of Object.entries(advSave.nestLoot||{})){
   if(validKey(key)&&Number.isFinite(t)&&t>advSave.worldMs)state.looted[key]=state.origin+t
  }
  if(creating&&!solo)for(const [key,t] of Object.entries(advSave.timber)){
   if(imported>=900)break
   if(Number.isFinite(t)&&t>advSave.worldMs&&validKey(key)){state.cuts[key]=state.origin+t;imported++}
  }
  function receive(packet){
   if(!packet?.cuts||!packet.hidden||!packet.hunts)return
   if(![packet.cuts,packet.hidden,packet.hunts].every(rows=>typeof rows==='object'&&!Array.isArray(rows)&&Object.keys(rows).every(validKey)))return
   if(!Object.values(packet.cuts).every(Number.isFinite)||!Object.values(packet.hidden).every(h=>Number.isFinite(h?.until)))return
   if(!Object.values(packet.hunts).every(h=>h&&['x','y','toX','toY','start','seat','dir'].every(k=>Number.isFinite(h[k]))))return
   if(Number.isFinite(packet.origin))state.origin=packet.origin
   if(packet.looted&&Object.keys(packet.looted).every(validKey)&&Object.values(packet.looted).every(Number.isFinite))state.looted=packet.looted
   state.clocks=Object.fromEntries(Object.entries(packet.clocks||{}).filter(([key,n])=>validKey(key)&&Number.isFinite(n)&&n>=0).slice(-48))
   const old=state.cuts
   Object.assign(state,{cuts:packet.cuts,hidden:packet.hidden,hunts:packet.hunts})
   ready=true
   if(shared===api)for(const key of new Set([...Object.keys(old),...Object.keys(state.cuts)])){
    if(!!old[key]!==!!state.cuts[key])refreshTree(...key.split(',').map(Number))
   }
  }
  function group(bx,by){
   const key=bx+by*SIZE
   if(!cache.has(key)){
    if(cache.size>300)cache.clear()
    cache.set(key,residents(bx,by))
   }
   return cache.get(key)
  }
  function locate(x,y){
   return group(floor(x/B),floor(y/B)).find(o=>o.ax===x&&o.ay===y)||ruins.find(p=>p.x===x&&p.y===y)?.guard
  }
  function claim(seat,cmd,point,arena,players){
   const {x,y}=cmd,key=x+','+y,t=now()
   if(!point||point.away||!['tree','encounter','nest'].includes(cmd.kind)||![x,y].every(n=>Number.isInteger(n)&&n>=-HALF&&n<HALF))throw Error('Posición inválida.')
   const distance=(a,b)=>dist(point.x-a,point.y-b)
   if(cmd.kind==='tree'){
    if(distance(x,y)>2.5||inside(x,y)||!trees.has(naturalTile(x,y).object))throw Error('Acércate al árbol.')
    if(state.cuts[key]>t)throw Error('Ya se ha cortado ese árbol.')
    if(Object.keys(state.cuts).length>=900||JSON.stringify(state).length>30000)throw Error('Espera a que vuelvan a crecer los árboles.')
    state.cuts[key]=t+AlbaCycle.day;refreshTree(x,y)
   }else{
    const o=locate(x,y),hunt=state.hunts[key]
    if(o?.event73){
     const sky=Frontier.climate()
     if(!sky.on)throw Error('El fenómeno ha terminado.')
     o.species=Frontier.eventSpecies(sky.index,x,y)
     if(!o.species)throw Error('No hay un encuentro disponible.')
    }
    const waiting=state.hidden[key]
    if(o&&cmd.kind==='encounter'&&waiting?.joinUntil>t&&waiting.seat!==seat&&arena){
     if(distance(waiting.x,waiting.y)>2.75||inTown(point.x,point.y)||players[waiting.seat]?.away)throw Error('Acércate al Pokémon.')
     arena.joinWild(waiting.seat,seat,o,key)
     delete waiting.joinUntil
     waiting.ally=seat
     return 'pair'
    }
    if(!o||state.hidden[key]?.until>t)throw Error('Ese Pokémon ya está en combate.')
    if(o.nightOnly&&!isNight(t-state.origin))throw Error('Ha amanecido.')
    if(cmd.kind==='nest'){
     if(!o.nest||distance(x,y)>1.85||inTown(point.x,point.y))throw Error('Acércate al nido.')
     if(state.looted[key]>t)throw Error('El nido está vacío.')
     if(hunt&&hunt.seat!==seat)throw Error('Otro jugador ha alertado al guardián.')
     const elapsed=hunt?t-hunt.start:0
     if(elapsed>=3000)throw Error('¡Demasiado tarde!')
     if(JSON.stringify(state).length>32000)throw Error('Espera a que terminen otros encuentros.')
     const post=guardPost(o)
     state.looted[key]=t+AlbaCycle.day
     state.hunts[key]={seat,x:post.x,y:post.y,toX:post.x,toY:post.y,start:t-3000,dir:1,angry:true}
     return elapsed<1500?2:1
    }
    if(!o.guardian&&!hunt)patrol(o,t-(state.clocks[key]||0))
    if(distance(hunt?.x??o.x,hunt?.y??o.y)>2.75||inTown(point.x,point.y))throw Error('Acércate al Pokémon.')
    if(JSON.stringify(state).length>32000)throw Error('Espera a que terminen otros encuentros.')
    state.hidden[key]={seat,until:t+30000,started:t,guard:!!o.guardian}
    if(hunt)state.hidden[key].chase={x:hunt.x,y:hunt.y,dir:hunt.dir,angry:!!hunt.angry}
    if(arena&&Object.keys(players).length>1){
     Object.assign(state.hidden[key],{joinUntil:t+6000,x:hunt?.x??o.x,y:hunt?.y??o.y})
    }
    delete state.hunts[key]
    return state.hidden[key].joinUntil?'wait':'solo'
   }
  }
  // Solo el dueño de la reserva puede liberar un encuentro individual.
  // Para encuentros en pareja, el anfitrión marca la cancelación desde el árbitro.
  function cancelPair(key){
   const h=state.hidden[key]
   if(h?.ally)h.cancelled=true
  }
  function release(key,h,t,seat){
   if(h.chase){
    const {x,y,dir,angry}=h.chase
    state.hunts[key]={seat,x,y,toX:round(x),toY:round(y),start:t,dir,angry}
   }else if(!h.guard&&Number.isFinite(h.started)){
    const pause=state.clocks[key]||0
    delete state.clocks[key]
    state.clocks[key]=pause+Math.max(0,t-h.started)
    if(Object.keys(state.clocks).length>48)delete state.clocks[Object.keys(state.clocks)[0]]
   }
   delete state.hidden[key]
  }
  function tick(players){
   const t=now(),dt=clamp((t-last)/1000,0,.25)
   if(dt<.11)return
   last=t
   const people=Object.values(players)
   for(const [key,until] of Object.entries(state.looted))if(t>=until)delete state.looted[key]
   for(const [key,until] of Object.entries(state.cuts)){
    if(until>t)continue
    const [x,y]=key.split(',').map(Number)
    if(people.some(p=>round(p.x)===x&&round(p.y)===y))continue
    delete state.cuts[key];refreshTree(x,y)
   }
   for(const [key,h] of Object.entries(state.hidden)){
    const owner=players[h.seat],ally=players[h.ally]
    const fled=!h.ally&&owner?.retreat?.key===key&&owner.retreat.started===h.started
    if(fled||h.cancelled){
     const seat=owner&&!owner.away?h.seat:ally&&!ally.away?h.ally:null
     if(seat){release(key,h,t,seat);continue}
    }
    if(h.joinUntil&&(!players[h.seat]||t>=h.joinUntil))delete h.joinUntil
    if((players[h.seat]?.fighting===key||players[h.ally]?.fighting===key)&&h.until<t+15000)h.until=t+30000
    if(h.until<=t)delete state.hidden[key]
   }
   const candidates=new Map()
   for(const p of people){
    if(p.away||inTown(p.x,p.y))continue
    for(let i=floor((p.x-10)/B);i<=floor((p.x+10)/B);i++)
     for(let j=floor((p.y-10)/B);j<=floor((p.y+10)/B);j++)
      for(const o of group(i,j))if(o.danger&&(!solo||o.nest)&&(!o.nightOnly||isNight(t-state.origin)))candidates.set(spawnKey(o),o)
   }
   for(const key of Object.keys(state.hunts))candidates.set(key,locate(...key.split(',').map(Number)))
   for(const [key,o] of candidates){
    if(!o||state.hidden[key]||o.nightOnly&&!isNight(t-state.origin)){delete state.hunts[key];continue}
    let hunt=state.hunts[key]
    if(!hunt){
     patrol(o,t-(state.clocks[key]||0))
     const seat=Object.keys(players).find(i=>{
      const p=players[i]
      return !p.away&&!inTown(p.x,p.y)&&dist((o.nest?o.ax:o.x)-p.x,(o.nest?o.ay:o.y)-p.y)<=5.5&&afloat(p.x,p.y)===o.water
     })
     if(!seat)continue
     const x=round(o.x),y=round(o.y)
     hunt=state.hunts[key]={seat:+seat,x,y,toX:x,toY:y,start:t,dir:o.dir}
    }
    const target=players[hunt.seat],running=t-hunt.start>=3000
    if(hunt.angry&&target){
     const town=settlements.find(p=>abs(round(target.x)-p.x)<=12&&abs(round(target.y)-p.y)<=12)
     if(hunt.watchUntil&&t>=hunt.watchUntil){delete state.hunts[key];continue}
     if(town){
      hunt.watchUntil??=t+watchDuration
      hunt.watching=true
      watchTown(o,hunt,town,dt)
      continue
     }
     if(hunt.watching&&dist(hunt.x-target.x,hunt.y-target.y)>10){
      const home=settlements.find(p=>p.name===hunt.town)
      if(home){watchTown(o,hunt,home,dt);continue}
     }
     hunt.watching=false
    }
    if(!target||target.away&&!hunt.angry||inTown(target.x,target.y)||afloat(target.x,target.y)!==o.water||
       dist(hunt.x-target.x,hunt.y-target.y)>(hunt.angry?24:running?10:6.5)){
     delete state.hunts[key];continue
    }
    if(!hunt.angry){
     if(o.trackStart!==hunt.start){
      o.trackStart=hunt.start;o.trail70=o.sample=null;o.lost70=0
     }
     Object.assign(o,{x:hunt.x,y:hunt.y,hunting:running,alert:1})
     if(!Horizons.sight(o,target,roamingTile,dt)){delete state.hunts[key];continue}
     hunt.searching=o.lost70>0
    }
    if(running){
     Object.assign(o,hunt,{angry:!!hunt.angry,hunting:true,wait:0,walking:false})
     advance(o,dt,target)
     for(const k of ['x','y','toX','toY','dir','walking'])hunt[k]=o[k]
    }
   }
  }
  function place(o,seat){
   const key=spawnKey(o)
   const waiting=state.hidden[key]
   o.joinable=!!waiting?.joinUntil&&waiting.seat!==seat
   if(o.joinable){
    Object.assign(o,{x:waiting.x,y:waiting.y,alert:0,hunting:false,walking:false})
    return true
   }
   if(!ready||waiting)return false
   const hunt=state.hunts[key],time=now()
   if(!hunt){patrol(o,time-(state.clocks[key]||0));return true}
   const t=performance.now(),f=1-Math.exp(-Math.max(0,t-(o.drawAt||0))/65)
   if(hunt.watching||o.watching||dist(o.x-hunt.x,o.y-hunt.y)>5){o.x=hunt.x;o.y=hunt.y}
   o.angry=!!hunt.angry;o.watching=!!hunt.watching
   o.drawAt=t;o.x+=(hunt.x-o.x)*f;o.y+=(hunt.y-o.y)*f
   o.walking=hunt.walking;o.dir=hunt.dir
   o.alert=hunt.seat===seat&&!hunt.watching?Math.max(.001,(time-hunt.start)/1000):0
   o.searching=!!hunt.searching;o.hunting=o.alert>=3
   return true
  }
  const api={state,receive,claim,tick,place,cancelPair,time:()=>Math.max(0,now()-state.origin),clock:n=>{
    if(creating){
     state.origin+=n-offset
     for(const key of Object.keys(state.looted))state.looted[key]+=n-offset
     for(const key of Object.keys(state.cuts))state.cuts[key]+=n-offset
    }
    offset=n
   },
   get ready(){return ready},get hunts(){return Object.entries(state.hunts).map(([k,h])=>{
    const o=locate(...k.split(',').map(Number))
    return o&&{...o,x:h.x,y:h.y}
   }).filter(Boolean)}}
  return api
 }
 function residents(bx,by){
  const group=(nestsByBlock.get(bx+by*SIZE)||[]).map(({x,y,species})=>({
   x,y,ax:x,ay:y,toX:x,toY:y,dir:1,k:'wild',species,lv:45+floor(12*hash(x,y,411)),
   habitat:trips[biome(x,y)],water:false,danger:true,nest:true,alert:0,wait:0
  }))
  // A fifth, nocturnal candidate leaves the four daytime slots unchanged.
  const extra=hash(bx,by,977)<.42
  for(let i=0;i<(extra?5:4);i++)for(let j=0;j<9;j++){
   const x=bx*B+(i%2)*8+floor(hash(bx,by,j*8+i+32)*(i===4?B:8))
   const y=by*B+(i===4?0:floor(i/2)*8)+floor(hash(by,bx,j*8+i+65)*(i===4?B:8))
   if(central(x,y)||landmark(x,y)||group.some(o=>o.ax===x&&o.ay===y))continue
   const tile=naturalTile(x,y)
   if(tile.solid&&!tile.water)continue
   if(hash(bx,by,932+i)<.20)break
   const water=!!tile.water,t=trips[tile.i],pool=t.poolKey||t.id
   const rng=brushRandom(floor(hash(x,y,61)*1e8)),distance=dist(x,y)/SCALE
   const bonus=floor(Math.max(0,distance-35)**.65*.32)
   let lv=Math.min(100,t.lv[0]+floor(rng()*(1+t.lv[1]-t.lv[0]))+bonus)
   let species=wildSpeciesAt(pool,lv,rng,water)
   if(i===4&&distance<=32)break
   if(i===4||distance>32&&rng()<.08){
    const alphas=water?alphaPools.water:alphaPools[pool]||alphaPools.other
    const pool65=i===4?alphas.filter(id=>!nestSpecies.has(id)):alphas
    const pursuer=pool65[floor(rng()*pool65.length)]
    const elite=clamp(lv+12,32,100)
    if(allowWildStage(pursuer,elite,rng)){species=pursuer;lv=elite}
    else if(i===4)break
   }
   group.push({x,y,ax:x,ay:y,toX:x,toY:y,dir:1,k:'wild',species,lv,habitat:t,water,
               nest:nestSpecies.has(species),nightOnly:i===4,danger:PURSUERS.has(species)||nestSpecies.has(species),alert:0,wait:rng()*.7})
   break
  }
  for(let k=0;k<9;k++){
   const x=bx*B+floor(hash(bx,by,9200+k)*B),y=by*B+floor(hash(bx,by,9500+k)*B)
   if(central(x,y)||landmark(x,y)||group.some(o=>o.ax===x&&o.ay===y))continue
   const tile=naturalTile(x,y)
   if(tile.solid||tile.water)continue
   group.push({x,y,ax:x,ay:y,toX:x,toY:y,dir:1,k:'wild',event73:true,species:1,
    lv:Math.min(65,4+floor(dist(x,y)/30)),habitat:trips[tile.i],water:false,alert:0,wait:.5})
   break
  }
  return group
 }
 function withdraw(o,delay){
  travelers.delete(o)
  Object.assign(o,{hideUntil:performance.now()+delay,alert:0,hunting:false,leaving:false,route:null,
   x:o.ax,y:o.ay,toX:o.ax,toY:o.ay,walking:false})
 }
 // Search along valid tiles. Neither pursuit nor retreat can cut across a wall or gate.
 function routeTo(o,goal,limit){
  const start={x:round(o.toX),y:round(o.toY)},queue=[start],seen=new Set([start.y*SIZE+start.x])
  for(let i=0;i<queue.length&&i<limit;i++){
   const p=queue[i]
   if(goal(p.x,p.y)){
    const path=[]
    for(let q=p;q.parent;q=q.parent)path.push(q)
    return path
   }
   for(const [u,v] of steps){
    const x=p.x+u,y=p.y+v,key=y*SIZE+x
    if(seen.has(key))continue
    seen.add(key)
    if(roamingTile(x,y,o.water))queue.push({x,y,parent:p})
   }
  }
  return null
 }
 function advance(o,dt,target=player){
  if(o.hunting&&!o.angry){
   if(o.trail70&&o.lost70>0)target=o.trail70
   else if(o.intercept)target=o.intercept
  }
  let dx=o.toX-o.x,dy=o.toY-o.y,d=dist(dx,dy)
  if(d<.001){
   o.x=o.toX;o.y=o.toY;o.walking=false
   if(o.leaving){
    const next=o.route?.pop()
    if(next){o.toX=next.x;o.toY=next.y}
   }else if(o.hunting){
    if(dist(target.x-o.x,target.y-o.y)<1.1)return
    o.wait-=dt
    if(o.wait>0)return
    const next=routeTo(o,(x,y)=>dist(x-target.x,y-target.y)<=1.1,360)?.pop()
    if(next){
     o.toX=next.x;o.toY=next.y
     const sx=Math.sign(round(target.x)-o.x),sy=Math.sign(round(target.y)-o.y)
     if(sx&&sy&&dist(target.x-o.x,target.y-o.y)>2&&(next.x===o.x+sx||next.y===o.y+sy)&&roamingTile(o.x+sx,o.y,o.water)&&
        roamingTile(o.x,o.y+sy,o.water)&&roamingTile(o.x+sx,o.y+sy,o.water)){
      o.toX=o.x+sx;o.toY=o.y+sy
     }
    }else{o.wait=.12;return}
   }else{
    o.wait-=dt
    if(o.wait>0||o.alert)return
    const a=floor(Math.random()*4)
    for(let n=0;n<4;n++){
     const [u,v]=steps[(a+n)%4],x=o.x+u,y=o.y+v
     if(dist(x-o.ax,y-o.ay)>3.5||!roamingTile(x,y,o.water)||dist(x-target.x,y-target.y)<1.3)continue
     o.toX=x;o.toY=y;break
    }
    o.wait=.2+Math.random()*1.4
   }
   dx=o.toX-o.x;dy=o.toY-o.y;d=dist(dx,dy)
  }
  if(d){
   const speed=o.leaving?4:o.hunting?pursuitSpeed*(o.angry?1.04:1):1.65,step=Math.min(1,dt*speed/d)
   if(dx)o.dir=Math.sign(dx)
   o.x+=dx*step;o.y+=dy*step;o.walking=true
   // Carry unused movement across tile boundaries, even on slower screens.
   if(o.hunting&&dt*speed>d+.0001)advance(o,dt-d/speed,target)
  }
 }
 function knockout(o){
  const balance=advSave.money
  advSave.money=Math.floor(balance/2)
  for(const key of Object.keys(advSave.bag))advSave.bag[key]=0
  for(const mon of advSave.party)delete mon.held
  if(advSave.features)delete advSave.features.quickItem
  advSave.trainerHP=100;advSave.regenIn=5;setPursuit(false)
  advSave.stamina=100;tired=false
  running=false;$('speed45').setAttribute('aria-pressed','false')
  yaw=0;Object.assign(player,{x:0,y:1.4,dir:2,yaw:0})
  advSave.trip='brush'
  for(const creature of travelers)withdraw(creature,30000)
  localWild=[];near=null;lastRadar=-1;lastMessage=0;$('hint45').hidden=true
  $('alarm47').hidden=true
  $('loss47').textContent=D[o.species-1][0]+' te alcanzó. Regresaste a la plaza con toda la vida. Perdiste los objetos de la mochila, los equipados y $'+(balance-advSave.money)+'. Te quedan $'+advSave.money+'.'
  refreshQuickItems();popup('ko47')
 }
 function wander(dt,activeSeconds=dt){
  const x=player.x,y=CFG.firstPerson?player.y:cameraY(),w=CFG.firstPerson?17:viewportW/(ratio*T*2),h=CFG.firstPerson?17:viewportH/(ratio*T*2)
  const visible=(a,b)=>abs(a-x)<=w+.8&&b>=y-h-.4&&b<=y+h+1.8
  const now=performance.now(),safe=inTown(player.x,player.y),boat=afloat(player.x,player.y)
  const simulation=shared||soloNests
  if(!shared)simulation.tick({1:player})
  const night=isNight(simulation.time()),weather73=Frontier.climate()
  nearNest=null;localNests=[]
  const active=new Set(shared?[]:travelers),seen=[]
  localWild=[];near=null
  hitDelay=Math.max(0,hitDelay-dt)
  for(let i=floor((x-w-5)/B);i<=floor((x+w+5)/B);i++){
   for(let j=floor((y-h-5)/B);j<=floor((y+h+6)/B);j++){
    if(i< -HALF/B||j< -HALF/B||i>=HALF/B||j>=HALF/B)continue
    for(const o of chunk(i,j).wild){
     if(o.event73){
      if(!weather73.on)continue
      const id=Frontier.eventSpecies(weather73.index,o.ax,o.ay)
      if(!id)continue
      if(id!==o.species){o.species=id;delete o.returnShiny}
     }
     if(o.nightOnly&&!night)continue
     if(o.nest){
      const nest={k:'nest',ax:o.ax,ay:o.ay,x:o.ax,y:o.ay,empty:!!simulation.state.looted[spawnKey(o)]||advSave.nestLoot?.[spawnKey(o)]>advSave.worldMs}
      localNests.push(nest)
      const h=simulation.state.hunts[spawnKey(o)]
      if(!nest.empty&&!safe&&gap(nest)<=1.65&&!simulation.state.hidden[spawnKey(o)]&&(!h||simulation.time()+simulation.state.origin-h.start<3000))nearNest=nest
     }
     active.add(o)
    }
   }
  }
  let alert=null
  {
   const present=new Set([...active].map(spawnKey))
   for(const o of simulation.hunts)if(!present.has(spawnKey(o))&&visible(o.x,o.y))active.add({...o})
  }
  for(const o of active){
   if(o.event73&&!weather73.on){travelers.delete(o);continue}
   if(o.nightOnly&&!night){travelers.delete(o);o.alert=0;o.hunting=false;continue}
   if(shared||o.nest){
    if(!simulation.place(o,membership?.id||1))continue
    if(o.alert&&(!alert||o.hunting&&!alert.hunting||o.hunting===alert.hunting&&gap(o)<gap(alert)))alert=o
   }else{
   if(o.hideUntil>now)continue
   if(o.leaving){
    if(!visible(o.x,o.y)){withdraw(o,35000);continue}
    if(!o.route?.length&&dist(o.x-o.toX,o.y-o.toY)<.001){
     o.route=routeTo(o,(a,b)=>!visible(a,b),700)
     if(!o.route){o.leaving=false;travelers.delete(o);o.retry=now+3000}
    }
   }
   if(o.danger&&o.leaving&&!safe&&o.water===boat&&gap(o)<=5.5){
    o.leaving=false;o.route=null
   }
   if(o.danger&&!o.leaving){
    const d=gap(o)
    const sight=Horizons.sight(o,player,roamingTile,activeSeconds)
    o.searching=o.lost70>0
    if(!sight||safe||d>(o.hunting?10:o.alert?6.5:5.5)||o.water!==boat){
     if(o.hunting){
      o.hunting=false
      if(!visible(o.x,o.y)){withdraw(o,20000);continue}
      o.leaving=true
     }else travelers.delete(o)
     o.alert=0
    }else{
     travelers.add(o)
     o.alert+=activeSeconds
     if(o.alert>=3&&!o.hunting){
      o.hunting=true;o.wait=0
      o.toX=round(o.x);o.toY=round(o.y)
     }
     if(!alert||o.hunting&&!alert.hunting||o.hunting===alert.hunting&&d<gap(alert))alert=o
    }
   }
   // Stay focused during the warning instead of wandering out of range.
   if(!o.alert&&o.encounter&&!o.leaving)o.walking=false
   else if(!o.alert||o.hunting)advance(o,dt)
   else o.walking=false
   }
   if(!safe&&o.hunting&&gap(o)<=1.15&&!hitDelay){
    hitDelay=1.6;advSave.regenIn=5
    albaSound.cue('hit')
    if(!reducedFX())$('danger50').animate([{opacity:1},{opacity:.4}],{duration:410})
    advSave.trainerHP=Math.max(0,advSave.trainerHP-20)
    if(!advSave.trainerHP)return knockout(o)
    persistAdventure()
    message('−20 de vida',800)
   }
   localWild.push(o)
   if(!o.leaving&&visible(o.x,o.y))seen.push(o)
   if(canReach(o)&&(!near||o.joinable&&!near.joinable||!!o.joinable===!!near.joinable&&(o.hunting&&!near.hunting||!!o.hunting===!!near.hunting&&gap(o)<gap(near))))near=o
  }
  if(!shared)Horizons.ecology(localWild,roamingTile,now)
  else Frontier.census(localWild)
  wildlifeEncounters(localWild,simulation)
  for(const {guard} of ruins){
   if(!visible(guard.x,guard.y)||cleared(guard.guardian))continue
   const pendingGuard=shared?.state.hidden[spawnKey(guard)]
   guard.joinable=!!pendingGuard?.joinUntil&&pendingGuard.seat!==membership?.id
   if(pendingGuard&&!guard.joinable)continue
   localWild.push(guard)
   if(canReach(guard))near=guard
  }
  setPursuit(!!alert?.hunting)
  const alarm=$('alarm47')
  alarm.hidden=!alert
  if(alert){
   const name=(alert.angry?'Guardián furioso · ':alert.nest?'Guardián · ':'Alfa ')+D[alert.species-1][0]
   const text=alert.searching?name+' busca tu rastro':alert.hunting?'¡'+name+' te persigue!':name+' te observa · '+Math.ceil(3-alert.alert)+' s'
   if(alarm.textContent!==text)alarm.textContent=text
  }else if(safe){
   const watch=Object.values(simulation.state.hunts).find(h=>h.watching&&h.seat===(membership?.id||1))
   if(watch){
    alarm.hidden=false
    const seconds=Math.max(0,Math.ceil((watch.watchUntil-simulation.time()-simulation.state.origin)/1000))
    const label='Guardián fuera del pueblo · '+floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
    if(alarm.textContent!==label)alarm.textContent=label
   }
  }
  // Keep the most relevant creatures. Surplus animals walk past the edge before despawning.
  const cap=clamp(round(w*h/22.5),3,7)
  if(!shared&&seen.length>cap){
   seen.sort((a,b)=>gap(b)-gap(a))
   let extra=seen.length-cap
   for(const o of seen){
    if(extra<=0)break
    if(o.nest||o===near||o.alert||o.danger&&gap(o)<7||o.retry>now)continue
    const path=routeTo(o,(a,b)=>!visible(a,b),700)
    if(!path){o.retry=now+3000;continue}
    o.leaving=true;o.route=path;travelers.add(o);extra--
   }
  }
 }
 // Use the same clock and spawn order for both observers, without extra room writes.
 function wildlifeEncounters(animals,simulation){
  const time=simulation.time(),slot=floor(time/9000)
  const available=[]
  for(const o of animals){
   o.encounter=null
   if(!o.joinable&&!o.nest&&!o.guardian&&!o.leaving&&!o.alert&&!simulation.state.hunts[spawnKey(o)])available.push(o)
  }
  available.sort((a,b)=>Number(b.danger)-Number(a.danger)||a.ay-b.ay||a.ax-b.ax)
  for(let i=0;i<available.length;i++){
   const a=available[i]
   if(a.encounter||hash(a.ax,a.ay,slot+621)>(a.danger ? .66 : .48))continue
   const elapsed=time-slot*9000-5000*hash(a.ay,a.ax,slot+103)
   if(elapsed<0||elapsed>=3600)continue
   let other=null,best=a.danger?4.2:3.2
   for(let j=i+1;j<available.length;j++){
    const b=available[j]
    if(b.encounter||b.water!==a.water||abs(b.x-a.x)>best||abs(b.y-a.y)>best)continue
    const d=dist(b.x-a.x,b.y-a.y)
    if(d>=best||d<.6)continue
    let clear=true
    for(let k=1;k<d*2;k++){
     const f=k/(d*2)
     if(!roamingTile(round(a.x+(b.x-a.x)*f),round(a.y+(b.y-a.y)*f),a.water)){clear=false;break}
    }
    if(clear){other=b;best=d}
   }
   if(!other)continue
   const kind=a.danger?'duel':hash(a.ax,a.ay,slot+412)<.5?'song':'play'
   a.encounter={kind,elapsed,partner:{x:other.x,y:other.y},second:false}
   other.encounter={kind,elapsed,partner:{x:a.x,y:a.y},second:true}
  }
 }
 function encounterPose(o){
  const {kind,elapsed,partner,second}=o.encounter
  const dx=partner.x-o.x,dy=partner.y-o.y,d=dist(dx,dy)
  const turn=floor(elapsed/900),beat=elapsed%900,attacks=(turn%2===0)!==second
  const duel=kind==='duel',still=reducedFX()
  const leap=still?0:sin(Math.PI*clamp((beat-100)/540,0,1))
  const hit=duel&&!attacks&&beat>=350&&beat<565
  const push=duel?(attacks?Math.max(0,d*T-14)*.78*leap:hit?-3:0):0
  return {dir:dx<0?-1:1,x:still?0:round(dx/d*push),y:still?0:round(dy/d*push-(attacks?leap*(duel?5:7):0)),hit,kind,attacks}
 }
 function drawResident(g,o,x,y,tick){
  if(!wildAtlas.naturalWidth)return
  const id=o.species-1,[l,t,right,bottom]=battleBounds[0][id]||[0,0,64,64]
  const w=right-l,h=bottom-t
  const size=clamp((o.danger?27:22)/Math.max(w,h),.37,.68)
  const pose=o.encounter?encounterPose(o):null
  if(pose){x+=pose.x;y+=pose.y}
  c=g;shadow(x,y,8,3)
  Frontier.lifeMark(g,o,x,y)
  g.save();g.translate(x,y-(o.walking&&!pose?round(2*abs(sin(tick*3))):0));g.scale(-(pose?.dir||o.dir),1)
  if(o.hue73)g.filter='hue-rotate('+o.hue73+'deg)'
  g.drawImage(wildAtlas,id%20*64+l,floor(id/20)*64+t,w,h,round(-w*size/2),-round(h*size),round(w*size),round(h*size))
  if(o.water){r(-8,-1,17,2,'#e8fffd');r(-6,1,11,1,'#62c5ce')}
  if(pose){
   const top=-round(h*size)-10
   if(pose.hit){
    for(let i=-6;i<=6;i++){
     r(i,top+i,2,2,gold);r(-i,top+i,2,2,gold)
    }
    r(-2,top-2,6,6,light)
   }else if(pose.kind==='duel'){
    r(-5,top,10,3,ink);r(-4,top+1,8,1,'#ff734d')
   }else if(pose.attacks){
    const color=pose.kind==='song'?'#68f4ee':'#ff84a1'
    oval(0,top,7,7,ink)
    if(pose.kind==='song'){
     r(0,top-4,2,7,color);r(1,top-4,3,2,color);r(-3,top+1,4,3,color)
    }else{
     r(-4,top-3,3,2,color);r(1,top-3,3,2,color)
     for(let i=0;i<4;i++)r(-4+i,top-1+i,8-2*i,1,color)
    }
   }
  }else if(o.joinable){
   const y=-round(h*size)-12
   oval(0,y,8,8,ink);oval(0,y,7,7,'#27b495');r(-1,y-5,3,11,light);r(-5,y-1,11,3,light)
  }else if(o.guardian){
   const y=-round(h*size)-12
   r(-6,y+2,13,6,ink);r(-5,y+3,11,4,gold)
   for(const u of [-5,0,5])r(u-1,y,3,4,light)
   r(-1,y+4,3,2,'#a94142')
  }else if(o.danger||near===o){
   const top=-round(h*size)-14
   if(o.danger){
    oval(0,top+4,6,6,ink);oval(0,top+4,5,5,o.hunting?'#cf2939':'#da5830')
    r(-1,top,2,5,light);r(-1,top+6,2,2,light)
   }else{
    r(-4,top+3,9,2,ink);r(-3,top+5,7,2,ink);r(-2,top+7,5,2,ink);r(-1,top+9,3,1,ink)
    r(-3,top+4,7,1,gold);r(-2,top+5,5,2,gold);r(-1,top+7,3,1,gold)
   }
  }
  g.restore()
 }
 const poses=new Map()
 function explorer(g,x,y,actor,avatar,step){
  const boat=afloat(actor.x,actor.y)
  const cycling=!boat&&(actor===player?advSave.bike:actor.bike)
  if(cycling)y-=5
  c=g;shadow(x,y,boat?15:8,3)
  if(actor===player){
   if(boat)step=0
   const key=actor.dir*5+step
   if(!poses.has(key)){
    const img=canvas(48,48)
    person(img.getContext('2d'),avatar,24,40,actor.dir,step,1)
    poses.set(key,img)
   }
   g.drawImage(poses.get(key),x-24,y-40-(boat?4:0))
  }else person(g,avatar,x,y-(boat?4:0),actor.dir,step,1)
  if(cycling){
   const side=actor.dir%2
   for(const i of [-1,1]){
    const u=x+i*(side?8:2)
    oval(u,y+2,side?5:2,5,ink);oval(u,y+2,side?3:1,3,'#a1e4df')
    line(u,y+2,x,y-4,'#f77642',2)
   }
   line(x-6,y-4,x+6,y-4,gold,2)
  }
  if(boat){
   oval(x,y,14,5,'#a0f4f1');oval(x,y-2,13,5,ink);oval(x,y-3,12,4,'#bb673a');oval(x,y-5,11,3,'#ffc367')
   r(x-14,y-3,4,2,light);r(x+11,y-3,4,2,light)
  }
 }
 function namePlate(g,o,x,y,scale){
  const unit=g.canvas.width/viewportW
  if(x<0||x>g.canvas.width||y<0||y-32*scale>g.canvas.height)return
  g.save()
  g.scale(unit,unit)
  g.font='bold 13px system-ui'
  const width=Math.ceil(g.measureText(o.name).width)+22
  const left=clamp(round(x/unit-width/2),2,viewportW-width-2)
  const top=Math.max(3,round((y-(afloat(o.x,o.y)?37:33)*scale)/unit)-24)
  g.fillStyle='#0b2435ed'
  g.beginPath();g.roundRect(left,top,width,21,8);g.fill()
  g.fillStyle=arrowColors[o.id-1];g.beginPath();g.arc(left+8,top+10.5,3,0,Math.PI*2);g.fill()
  g.fillStyle='#fffbed';g.textAlign='left';g.textBaseline='middle'
  g.fillText(o.name,left+14,top+10.5)
  g.restore()
 }
 const radar=$('radar46'),rg=radar.getContext('2d'),underlay=canvas(69,69),ug=underlay.getContext('2d')
 let radarX=Infinity,radarY=Infinity,lastRadar=-1
 function updateRadar(time){
  const rear=pursuit&&CFG.rearCamera
  if(time-lastRadar<(rear?60:105)&&time>lastRadar&&rear===$('miniBtn').classList.contains('rear61'))return
  lastRadar=time
  $('miniBtn').classList.toggle('rear61',rear)
  if(rear)return perspective(time,true)
  const x=round(player.x),y=round(player.y)
  if(x!==radarX||y!==radarY){
   // Reuse the overlapping rectangle. Walking one tile only reveals 69 new cells.
   const dx=radarX-x,dy=radarY-y
   const scroll=abs(dx)<69&&abs(dy)<69
   if(scroll)ug.drawImage(underlay,dx,dy)
   radarX=x;radarY=y
   for(let j=0;j<69;j++)for(let i=0;i<69;i++){
    if(scroll&&i>=dx&&i<69+dx&&j>=dy&&j<69+dy)continue
    const a=x+i-34,b=y+j-34
    let col='#203749'
    if(a>=-HALF&&a<HALF&&b>=-HALF&&b<HALF){
     const t=field(a,b),location=landmark(a,b)
     col=location&&!location.town?mapColor(a,b):t.water||inside(a,b)&&pool(a,b)?'#297fb2':rim(a,b)?'#b08e76':t.path?'#f7dc95':t.object==='tower'||t.object==='wall'?'#4d4452':t.solid?'#306343':colors[t.i][0]
    }
    ug.fillStyle=col;ug.fillRect(i,j,1,1)
   }
  }
  rg.imageSmoothingEnabled=false;rg.drawImage(underlay,0,0,138,138)
  $('guide64').hidden=!advSave.pins.length
  function dot(q,color,r){
   const u=69+2*(q.x-player.x),v=69+2*(q.y-player.y)
   rg.fillStyle='#123340';rg.fillRect(round(u)-r-1,round(v)-r-1,r*2+2,r*2+2)
   rg.fillStyle=color;rg.fillRect(round(u)-r,round(v)-r,r*2,r*2)
  }
  const camp=AlbaJournal.book().camp
  if(camp)dot(camp,'#ff9a40',3)
  for(const o of localWild)dot(o,o.danger?'#ff6e42':'#fff9c2',o.danger?2:1)
  for(const site of visibleSites)if(site.kind!=='chest')dot(site,({board:'#ffd966',center:'#ff605e',shop:'#60cdeb',bank:'#ffd260',lodge:'#acefbd',chest:'#db9bff'})[site.kind],3)
  drawArrows(rg,q=>69+2*(q.x-player.x),q=>69+2*(q.y-player.y),false)
  guide()
 }
 const arrowColors=['#ff514d','#37d5ff','#d392ff','#ffcc34','#53ee8c','#ff86c4']
 function heading(q){
  if(q===player&&CFG.firstPerson)return Math.atan2(sin(yaw),cos(yaw))
  return q!==player&&Number.isFinite(q.heading)?q.heading:(2-q.dir)*Math.PI/2
 }
 function drawArrows(g,px,py,large){
  const size=large?18:10,self=membership?.id||1
  function arrow(q,x,y,id){
   g.save();g.translate(x,y);g.rotate(heading(q));g.scale(size,size)
   g.lineJoin='round'
   g.beginPath();g.moveTo(0,-1.25);g.lineTo(.82,.88);g.lineTo(0,.48);g.lineTo(-.82,.88);g.closePath()
   g.strokeStyle='#102637';g.lineWidth=.55;g.stroke()
   g.strokeStyle='white';g.lineWidth=.24;g.stroke()
   g.fillStyle=arrowColors[id-1];g.fill();g.restore()
  }
  // El anillo se queda en la casilla señalada aunque el jugador siga andando.
  for(const q of visitors){
   const marker=friends.marker(q)
   if(!marker)continue
   const x=px(marker),y=py(marker)
   if(!large&&dist(x-69,y-69)>56)continue
   g.save()
   g.beginPath();g.arc(x,y,size*1.45,0,2*Math.PI)
   g.strokeStyle='#0c293a';g.lineWidth=large?7:5;g.stroke()
   g.strokeStyle=arrowColors[q.id-1];g.lineWidth=large?4:2;g.stroke()
   g.restore()
  }
  const checkpoint=friends.routePoint()
  if(checkpoint){
   let x=px(checkpoint),y=py(checkpoint)
   if(!large){
    const scale=Math.min(1,51/Math.max(1,dist(x-69,y-69)))
    x=69+(x-69)*scale;y=69+(y-69)*scale
   }
   g.save();g.translate(x,y);g.rotate(Math.PI/4)
   const r=large?14:7
   g.fillStyle='#ffdf74';g.strokeStyle='#392c30';g.lineWidth=3
   g.fillRect(-r,-r,r*2,r*2);g.strokeRect(-r,-r,r*2,r*2);g.restore()
  }
  const used=[[px(player),py(player)]],edge=[]
  for(const q of visitors){
   const x=px(q),y=py(q)
   if(!large&&dist(x-69,y-69)>55){
    const angle=Math.atan2(y-69,x-69)
    let u,v
    for(const offset of [0,.26,-.26,.52,-.52,.78]){
     u=69+60*cos(angle+offset);v=69+60*sin(angle+offset)
     if(edge.every(([a,b])=>dist(a-u,b-v)>=15))break
    }
    edge.push([u,v,q.id]);continue
   }
   if(x<0||x>=g.canvas.width||y<0||y>=g.canvas.height)continue
   let u=x,v=y
   // Separate overlapping markers, including players arriving on the same tile.
   for(let i=0;i<12&&used.some(([a,b])=>dist(a-u,b-v)<size*2.2);i++){
    const angle=(q.id+i)*Math.PI/3,r=size*(i<6?2.65:5.3)
    u=clamp(x+r*cos(angle),size,g.canvas.width-size)
    v=clamp(y+r*sin(angle),size,g.canvas.height-size)
   }
   used.push([u,v])
   if(u!==x||v!==y){
    g.save();g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle='#112c41';g.lineWidth=2;g.stroke();g.restore()
   }
   arrow(q,u,v,q.id)
  }
  if(!large){
   $('miniBtn').classList.toggle('north63',edge.some(([x,y])=>abs(x-69)<28&&y<40))
   g.save()
   for(const [x,y,id] of edge){
    g.beginPath();g.arc(x,y,5.5,0,2*Math.PI)
    g.strokeStyle='#0c293a';g.lineWidth=5;g.stroke()
    g.strokeStyle='white';g.lineWidth=2;g.stroke()
    g.fillStyle=arrowColors[id-1];g.fill()
   }
   g.restore()
  }
  arrow(player,px(player),py(player),self)
  if(large){
   $('players57').replaceChildren(...[self,...visitors.map(q=>q.id)].map(id=>{
    const el=document.createElement('span')
    el.style.setProperty('--marker',arrowColors[id-1])
    el.textContent=id===self?'Tú'+(membership?' · J'+id:''):visitors.find(q=>q.id===id).name+' · J'+id
    return el
   }))
  }
 }
 // Stitch chunks before applying a fractional scale or rotation. No visible edges
 // between separately rasterized rectangles, even at non-integer device zoom.
 function terrainCache(){
  let layer=null,last=''
  return (left,top,right,bottom)=>{
   const key=left+','+top+','+right+','+bottom
   if(key===last)return layer
   const stride=B*T
   const w=(right-left+1)*stride,h=(bottom-top+1)*stride
   if(!layer||layer.width!==w||layer.height!==h)layer=canvas(w,h)
   const brush=layer.getContext('2d')
   for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
    brush.drawImage(chunk(i,j).ground,(i-left)*stride,(j-top)*stride)
   }
   last=key
   return layer
  }
 }
 const overheadGround=terrainCache(),perspectiveGround=terrainCache()
 function atCamp(){
  const camp=AlbaJournal.book().camp
  return camp&&gap(camp)<=2.5
 }
 function currentArea(){return player&&!inTown(player.x,player.y)?region().id:null}
 function campInfo(){
  const x=round(player.x),y=round(player.y),camp=AlbaJournal.book().camp
  const tile=naturalTile(x,y)
  const site=inside(x,y)||landmark(x,y)||tile.solid||tile.water?null:{x,y,k:'camp'}
  return {site,distance:camp?gap(camp):Infinity,unsafe:pursuit,day:floor(advSave.worldMs/AlbaCycle.day)}
 }
 function locateCamp(){
  const camp=AlbaJournal.book().camp
  if(!camp)return
  openAtlas()
  mapTo(spans.length-1,camp.x,camp.y)
 }
 function drawCamp(g,x,y){
  g.save();g.translate(x,y)
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  rect(-13,-2,26,5,'#193f4266')
  for(let i=0;i<14;i++){
   const w=round(i*.61)
   rect(-4-w,i-14,13+w*2,2,'#553727')
   rect(-3-w,i-14,10+w*2,1,'#d4723f')
   rect(-3-w,i-14,1+w*2,1,'#ffdb84')
   if(i>4)rect(-3-floor((i-4)/2),i-14,1+2*floor((i-4)/2),1,'#263645')
  }
  rect(8,-7,2,3,'#fff3ae');rect(-4,-18,1,5,'#4f3626');rect(-3,-18,5,3,'#e95148')
  g.restore()
 }
 function scene(g,cx,cy,scale,time,model=false){
  const w=g.canvas.width,h=g.canvas.height,offsetX=round(w/2-cx*T*scale),offsetY=round(h/2-cy*T*scale)
  const range=(z,len)=>[Math.max(-HALF/B,floor((z-len/2/scale/T-4)/B)),Math.min(HALF/B-1,floor((z+len/2/scale/T+6)/B))]
  const [left,right]=range(cx,w),[top,bottom]=range(cy,h),all=[]
  g.resetTransform();g.fillStyle='#173846';g.fillRect(0,0,w,h)
  g.imageSmoothingEnabled=false
  g.setTransform(scale,0,0,scale,offsetX,offsetY)
  g.drawImage(overheadGround(left,top,right,bottom),left*B*T-8,top*B*T-8)
  const tick=CFG.reduceFlashes||model?0:time*.003
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   const section=chunk(i,j)
   for(const o of section.objects)if(abs(o.x-cx)<w/2/scale/T+4&&abs(o.y-cy)<h/2/scale/T+5)all.push(o)
   g.fillStyle='#cbfff6'
   for(const q of section.water)g.fillRect(q.x*T+round(4*sin(tick+q.y)),q.y*T,4,1)
  }
  if(abs(cx)<w/2/scale/T+14&&abs(cy)<h/2/scale/T+14){
   c=g
   // Reed-lined banks and a spring with a shallow, light sand shelf.
   for(const [rx,ry,col] of [[49,42,'#64a657'],[46,40,'#afcc69'],[44,38,'#c49b63'],[43,36,'#93e3ce'],[40,34,'#4ebcc8'],[35,29,'#35a5bd']]){
    oval(106,96,rx,ry,col)
   }
   for(let j=0;j<8;j++){
    const u=85+hash(7,j)*43,v=77+hash(9,j)*36
    r(u+3*sin(tick+j),v,5,1,'#94e3dc')
   }
   for(const [x,y] of [[79,100],[88,106],[116,77],[129,91],[119,111]]){
    oval(x,y+1,6,3,'#137e7a');oval(x,y-1,6,3,'#91ce53');r(x-3,y-3,5,1,'#caea81')
    if(y%2)flower(x,y-5,'#ffc8da')
   }
   for(let i=0;i<26;i++){
    const a=i*.245,u=106+45*cos(a),v=96+38*sin(a)
    if(i%5===2){oval(u,v,4,3,'#727973');oval(u-1,v-2,3,2,'#c3c6a5')}
    if(i%6<=2){line(u,v,u-3,v-7,'#407b46',2);line(u+2,v,u+4,v-9,'#568942',2);r(u+4,v-11,2,4,brown)}
   }
   c=g
   for(const [size,col] of [[48,'#aa744e'],[46,'#ffdf9a'],[43,'#c98d58'],[41,'#f6d79b'],[35,'#e8bc7b'],[32,'#f7dca4']])oval(0,0,size,size,col)
   for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    oval(39*cos(a),39*sin(a),2,2,i%4?'#bc845b':'#367973')
    if(!(i%2))line(15*cos(a),15*sin(a),31*cos(a),31*sin(a),'#d29b65',2)
   }
  }
  if(!model&&destination.length){
   const p=destination.at(-1)
   g.strokeStyle='#fffdd7';g.lineWidth=2;g.strokeRect(p.x*T-6,p.y*T-6,12,12)
  }
  const camp=AlbaJournal.book().camp
  if(camp&&abs(camp.x-cx)<w/2/scale/T+2&&abs(camp.y-cy)<h/2/scale/T+2)all.push(camp)
  if(!model)Horizons.scene(g,player,all,T,time,afloat,roamingTile)
  if(!model)all.push(...localNests,...localWild,...partyActors())
  if(!model)all.push({x:player.x,y:player.y,k:'player'})
  all.sort((a,b)=>a.y-b.y||a.x-b.x)
  for(const o of all){
   const x=o.k==='peer'?o.x*T:round(o.x*T),y=o.k==='peer'?o.y*T:round(o.y*T)
   if(o.k==='follower70'){g.save();g.translate(x,y);g.scale(o.size70,o.size70);drawResident(g,o,0,0,tick);g.restore()}
   else if(o.k==='camp')drawCamp(g,x,y)
   else if(o.k==='nest')nestArt(g,x,y,o.empty)
   else if(o.k==='wild'){
    drawResident(g,o,x,y,tick)
   }else if(o.k==='player'){
    // Anchor the player in screen pixels instead of rounding their world position.
    g.save()
    g.translate((round(offsetX+o.x*T*scale)-offsetX)/scale,(round(offsetY+o.y*T*scale)-offsetY)/scale)
    explorer(g,0,0,player,advSave.avatar,model?0:frame)
    g.restore()
   }else if(o.k==='peer'){
    g.save();g.translate(x,y);explorer(g,0,0,o,o.avatar,o.walking?1+floor(time/120)%4:0);g.restore()
    g.save();g.resetTransform()
    namePlate(g,o,offsetX+x*scale,offsetY+y*scale,scale)
    g.restore()
   }else{
    const hidesPlayer=!model&&o.y>player.y&&o.y-player.y<2.5&&abs(o.x-player.x)<1.35
    if(hidesPlayer)g.globalAlpha=.47
    g.drawImage(o.k==='chest'?chestArt(o.x,o.y):o.pic,x-56,y-68)
    if(hidesPlayer)g.globalAlpha=1
    if(o.k==='lodge'||o.k==='shop'||o.k==='center'){
     g.save();g.translate(x,y)
     const hue=['#ffbf58','#75dfbc','#ee7479'][Math.abs(o.x+o.y)%3]
     for(const side of [-1,1]){
      g.fillStyle='#512e32';g.fillRect(side*12-2,-24,4,10)
      g.fillStyle=hue;g.fillRect(side*12-3,-22,6,6)
      g.fillStyle='#ffefb3';g.fillRect(side*12-2,-21,3,3)
     }
     if(AlbaCycle.index()===3){
      const light=g.createRadialGradient(0,-8,2,0,-8,27)
      light.addColorStop(0,'#ffe79077');light.addColorStop(1,'#ffeeaa00')
      g.fillStyle=light;g.fillRect(-28,-36,56,56)
     }
     g.restore()
    }
    if(o.k==='board')AlbaCycle.plaque(g,x,y)
    if(o.k==='fountain'){
     for(let i=0;i<10;i++){
      const a=(tick*.5+i*.1)%1
      g.fillStyle='#fffdea';g.fillRect(x+round((i%2?1:-1)*a*18),y-34+round(a*a*38-a*14),2,3)
     }
    }
   }
  }
  if(!model){
   if(tick)for(const o of all)if(o.k==='cherry')for(let i=0;i<4;i++){
    const a=(time*.00026+i*.25+hash(o.x,o.y))%1
    g.fillStyle=i%2?'#fff1d9':'#ffc1bf';g.fillRect(o.x*T+round(8*sin(tick+i)+a*31-9),o.y*T+round(a*54)-38,2,2)
   }
   if(focus){
    const lift=focus.kind==='bank'?48:focus.kind==='board'?55:78
    c=g;const y=focus.y*T-lift+round(2*sin(tick))
    for(let i=0;i<7;i++){r(focus.x*T-7+i,y+i,15-2*i,3,ink);r(focus.x*T-5+i,y+i+1,Math.max(1,11-2*i),1,gold)}
   }
  }
  g.resetTransform()
 }
 function positionNotices(){
  if(!panel.clientWidth)return
  const top=$('top45').getBoundingClientRect(),map=$('miniBtn').getBoundingClientRect()
  const room=Math.min(innerWidth-2*top.right,2*map.left-innerWidth)-20
  const stack=$('notices54')
  stack.classList.toggle('below54',innerWidth<=innerHeight||room<135)
  stack.style.setProperty('--room54',clamp(room,0,440)+'px')
  stack.style.setProperty('--below54',Math.ceil(Math.max(top.bottom,map.bottom,$('bikeLock').getBoundingClientRect().bottom)+9)+'px')
 }
 const headerObserver=new ResizeObserver(positionNotices)
 headerObserver.observe($('top45'));headerObserver.observe($('miniBtn'));headerObserver.observe($('bikeLock'))
 let viewportW=1,viewportH=1
 function fit(){
  const w=view.clientWidth,h=view.clientHeight
  if(!w||!h)return
  viewportW=w;viewportH=h
  ratio=Math.max(1,Math.max(w,h)/368,Math.min(w,h)/264)*CFG.zoom/100
  panel.style.setProperty('--size70',clamp(+CFG.touchScale||100,75,130)/100)
  panel.style.setProperty('--alpha70',clamp(+CFG.touchAlpha||100,35,100)/100)
  const dpr=Math.min(CFG.eco||CFG.graphics==='low'?1:2,devicePixelRatio||1)
  view.width=round(w*dpr);view.height=round(h*dpr)

  if(drag)releaseStick();look=null;applyLayout();positionNotices()
 }
 function setMovement(key,enabled){
  CFG[key]=enabled;saveCfg()
  hud.classList.toggle('quiet55',!!CFG.hideMovement)
  if(CFG.hideMovement){running=false;$('speed45').setAttribute('aria-pressed','false')}
  reset()
 }
 function setCoordinates(enabled){
  CFG.coordinates=enabled
  saveCfg()
  if(panel.classList.contains('on')&&player)controls()
 }
 function setZoom(value){
  CFG.zoom=clamp(Number(value)||100,70,160)
  saveCfg()

  $('camVal').value=CFG.zoom+'%'
  if(panel.classList.contains('on')&&player){fit();draw(performance.now())}
 }
 // Perspective floor sampled from nearby world chunks. Props share the map's sprites.
 let yaw=0,look=null,yawDelta=0
 let skyKey=''
 const backdrop=canvas(1,1),rearSky=canvas(1,1),rearGround=terrainCache()
 let rearKey=''
 const floor54=canvas(1120,480),fg=floor54.getContext('2d'),lens=canvas(1,1),lg=lens.getContext('2d')
 CFG.fov=clamp(Number(CFG.fov)||80,55,105)
 function angleControls(){
  $('cam47').parentElement.hidden=!!CFG.firstPerson
  $('sense57').parentElement.hidden=!CFG.firstPerson
  $('angle56').hidden=!CFG.firstPerson
  $('fov56').value=CFG.fov
  $('degrees56').textContent=CFG.fov+'°'

 }
 function setFov(value){
  CFG.fov=clamp(Number(value)||80,55,105)
  angleControls();saveCfg()
  if(CFG.firstPerson&&panel.classList.contains('on')&&player)draw(performance.now())
 }
 $('first54').onchange=e=>setFirst(e.target.checked)
 function setFirst(enabled){
  tilt64=0;CFG.firstPerson=enabled
  angleControls();saveCfg()
  if(!panel.classList.contains('on')||!player)return
  yaw=(2-player.dir)*Math.PI/2
  if(CFG.firstPerson)player.yaw=yaw
  else delete player.yaw
  reset();draw(performance.now())
 }
 function perspective(time,rear=false){
  const res=Math.min(1,(CFG.graphics==='low'?448:CFG.graphics==='medium'?576:720)/Math.max(view.width,view.height))
  const w=rear?radar.width:round(view.width*res),h=rear?radar.height:round(view.height*res)
  if(!rear&&(lens.width!==w||lens.height!==h)){lens.width=w;lens.height=h}
  const angle=rear?heading(player)+Math.PI:yaw
  const g=rear?rg:lg,co=cos(angle),si=sin(angle),px=player.x,py=player.y
  const horizon=round(h*(.41+(rear?0:tilt64))),f=Math.max(w,h)/(2*Math.tan((rear?94:CFG.fov)*Math.PI/360))
  const tick=reducedFX()?0:time*.003,eye=1.17
  const far=rear?15:26,key=[w,h,f,angle,horizon].join(),skyLayer=rear?rearSky:backdrop
  if((rear?rearKey:skyKey)!==key){
   if(rear)rearKey=key
   else skyKey=key
   skyLayer.width=w;skyLayer.height=horizon+1
   const g=skyLayer.getContext('2d')
   const sky=g.createLinearGradient(0,0,0,horizon)
   sky.addColorStop(0,'#509cce');sky.addColorStop(.72,'#b5e7ee');sky.addColorStop(1,'#ffefcc')
   g.imageSmoothingEnabled=false;g.fillStyle=sky;g.fillRect(0,0,w,horizon+1)
   c=g
   // Distant ridgelines follow the heading, even when turning in place.
   for(let j=0;j<2;j++)for(let x=0;x<w;x+=2){
    const a=angle+Math.atan((x-w/2)/f)
    const v=h*(.076+.04*sin(a*11+j*4)+.024*sin(a*25)+.009*sin(a*63)-j*.028)
    r(x,horizon-v,2,v+1,j?'#87b9ac':'#9ec2c7')
   }
  }
  g.imageSmoothingEnabled=false;g.drawImage(skyLayer,0,0)
  fg.resetTransform();fg.fillStyle='#accfbe';fg.fillRect(0,0,floor54.width,480)
  fg.imageSmoothingEnabled=false
  fg.setTransform(co,-si,si,co,floor54.width/2,464)
  const visible=[]
  function project(o){
   const dx=o.x-px,dy=o.y-py,z=si*dx-co*dy,u=co*dx+si*dy
   if(z<.22||z>far||abs(u)>z*w/(2*f)+3)return
   visible.push({o,z,u})
  }
  const halfWidth=far*w/(2*f),extent=HALF/B
  const bx=px+far*si,by=py-far*co
  const bounds=(p,end,side)=>[
   Math.max(-extent,floor((Math.min(p,end-abs(side))-3)/B)),
   Math.min(extent-1,floor((Math.max(p,end+abs(side))+3)/B))]
  const [left,right]=bounds(px,bx,halfWidth*co),[top,bottom]=bounds(py,by,halfWidth*si)
  fg.drawImage((rear?rearGround:perspectiveGround)(left,top,right,bottom),(left*B-px)*T-8,(top*B-py)*T-8)
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   const dx=i*B+7.5-px,dy=j*B+7.5-py,z=si*dx-co*dy
   if(z< -12||z>far+12||abs(dx*co+dy*si)>Math.max(0,z+12)*w/(2*f)+12)continue
   if(i< -HALF/B||i>=HALF/B||j< -HALF/B||j>=HALF/B)continue
   const tile=chunk(i,j)
   for(const o of tile.objects)project(o)
  }
  if(abs(px)<40&&abs(py)<40){
   c=fg;oval(106-px*T,96-py*T,46,40,'#f2d88e');oval(106-px*T,96-py*T,43,36,'#49bbd0')
  }
  g.fillStyle='#c5ded5';g.fillRect(0,horizon,w,h-horizon)
  const stripe=h>260?2:1
  for(let y=horizon+1;y<h;y+=stripe){
   const z=eye*f/(y-horizon)
   if(z>far)continue
   const width=w*z*T/f
   g.drawImage(floor54,(floor54.width-width)/2,floor(464-z*T),width,1,0,y,w,stripe)
  }
  const fog=g.createLinearGradient(0,horizon,0,horizon+eye*f/4)
  fog.addColorStop(0,'#c5ded5');fog.addColorStop(.14,'#c5ded5');fog.addColorStop(1,'#c5ded500')
  g.fillStyle=fog;g.fillRect(0,horizon,w,h-horizon)
  const camp=AlbaJournal.book().camp
  if(camp)project(camp)
  for(const o of localNests)project(o)
  for(const o of localWild)project(o)
  for(const o of partyActors())project(o)
  visible.sort((a,b)=>b.z-a.z)
  for(const {o,z,u} of visible){
   const size=f/z,x=w/2+u*size
   // Keep the sign and nearby actors readable within interaction range.
   const actor=o.k==='wild'||o.k==='peer',sign=o.k==='board'
   const apparent=actor||sign?Math.min(size,h*.42):size
   const y=horizon+eye*apparent,scale=apparent/T
   g.save()
   g.globalAlpha=clamp((far-z)/(rear?5:15),0,1)
   g.translate(round(x),round(y));g.scale(scale,scale)
   if(o.k==='follower70'){g.save();g.translate(x,y);g.scale(o.size70,o.size70);drawResident(g,o,0,0,tick);g.restore()}
   else if(o.k==='camp')drawCamp(g,0,0)
   else if(o.k==='nest')nestArt(g,0,0,o.empty)
   else if(o.k==='wild')drawResident(g,o,0,0,tick)
   else if(o.k==='peer')explorer(g,0,0,o,o.avatar,o.walking?1+floor(time/120)%4:0)
   else if(trees.has(o.k))g.drawImage(tallTree(o),-24,-104)
   else{
    if(sign)g.scale(.64,.64)
    if(o.k==='wall')g.scale(1.45,1)
    g.drawImage(o.k==='chest'?chestArt(o.x,o.y):o.pic,-56,-68)
    if(sign)AlbaCycle.plaque(g,0,0)
   }
   g.restore()
   if(!rear&&o.k==='peer'){
    g.save();g.globalAlpha=clamp((far-z)/6,0,1)
    namePlate(g,o,x,y,scale);g.restore()
   }
  }
  if(rear)return
  ctx.resetTransform();ctx.imageSmoothingEnabled=false;ctx.drawImage(lens,0,0,view.width,view.height)
 }

 function cameraY(){
  // Leave more space to the north for the roofs and keep the gates in view on arrival.
  return player.y-1.4*Math.max(0,1-dist(player.x,player.y-1.4)/16)
 }
 // La misma hora de sala y el mismo bioma dan el mismo clima.
 function forecast(t){
  const slot=AlbaCycle.period()+Horizons.season()
  if(Frontier.skyName())return Frontier.skyName()
  if(t.id==='cavern')return 'Bruma'
  const i=trips.indexOf(t)
  if((slot+i)%3===0)return 'Despejado'
  if(t.id==='peak'||(Horizons.season()===3&&t.id!=='dunes'))return 'Nieve'
  if(t.id==='dunes')return 'Arena'
  return (slot+i)%3===1?'Lluvia':'Bruma'
 }
 function weather(t){
  const sky=$('weather68').textContent
  if(!sky||sky==='Despejado')return
  if(Frontier.skyName())return Frontier.overlay(ctx,t)
  const w=view.width,h=view.height,unit=Math.max(1,round(Math.min(w,h)/320))
  ctx.save();ctx.resetTransform()
  ctx.fillStyle=({Lluvia:'#24487622',Nieve:'#deefff22',Arena:'#feb64a26',Bruma:'#d4e6ed2a'})[sky]
  ctx.fillRect(0,0,w,h)
  if(!reducedFX()){
   const rain=sky==='Lluvia',sand=sky==='Arena',fog=sky==='Bruma'
   ctx.fillStyle=rain?'#c1e4ff99':sand?'#ffda8ab0':fog?'#effaff16':'#ffffffcc'
   for(let i=0;i<(fog?14:CFG.advanced&&!CFG.eco?175:90);i++){
    const speed=.6+hash(i,4)*.7,dt=t*.001*speed
    const x=(hash(i,1)*w+dt*unit*(sand?150:fog?12:rain?42:10))%(w+(fog?100*unit:0))
    const y=(hash(i,2)*h+dt*unit*(rain?210:fog?0:sand?9:31)+5*unit*(1+sin(i+dt*3)))%h
    if(fog)ctx.fillRect(round(x)-100*unit,round(y),100*unit,7*unit)
    else if(rain){
     ctx.fillRect(round(x),round(y),unit,4*unit)
     ctx.fillRect(round(x)+unit,round(y)+4*unit,unit,4*unit)
    }else ctx.fillRect(round(x),round(y),(sand?5:2)*unit,(sand?1:2)*unit)
   }
  }
  ctx.restore()
 }
 function draw(t){
  if(CFG.firstPerson)perspective(t)
  else scene(ctx,player.x,cameraY(),ratio*view.width/viewportW,t)
  weather(t)
 }
 function valid(x,y){return x>=-HALF&&y>=-HALF&&x<HALF&&y<HALF&&!field(x,y).solid}
 function legal(x,y){
  const a=round(x),b=round(y)
  return valid(a,b)&&!(a===0&&b===0)
 }
 let surf=false,cut=false,nextGrowth=0,shoreHint=0
 function refreshMoves(){
  const moves=new Set(advSave.party.flatMap(member=>storyMoveNames(member)))
  surf=moves.has('Surf')||['sea','air'].includes(advSave.alba70?.ride);cut=moves.has('Corte')
 }
 function canWalk(x,y){return legal(x,y)&&(surf||!afloat(x,y))}
 function dryLand(){
  const p=advSave.shore
  return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&legal(p.x,p.y)&&!afloat(p.x,p.y)?{...p}:{x:0,y:1.4,dir:2}
 }
 function refreshTree(x,y){
  passages.delete(y*SIZE+x)
  const tile=chunks.get(floor(y/B)*(HALF*2/B)+floor(x/B))
  const obj=tile?.objects.find(o=>o.x===x&&o.y===y)
  if(obj){
   obj.k=field(x,y).object
   obj.pic=stamp(obj.k,floor(hash(x,y)*3))
  }
  radarX=Infinity
 }
 function regrow(){
  const now=advSave.worldMs
  for(const [key,until] of Object.entries(advSave.timber)){
   if(until>now)continue
   const [x,y]=key.split(',').map(Number)
   if(round(player.x)===x&&round(player.y)===y)continue
   delete advSave.timber[key];refreshTree(x,y);dirty=true
  }
 }
 function nearbyTree(){
  const a=round(player.x/2)*2,b=round(player.y/2)*2
  const angle=CFG.firstPerson?yaw:(2-player.dir)*Math.PI/2
  let best=null,limit=1.65
  for(let x=a-2;x<=a+2;x+=2)for(let y=b-2;y<=b+2;y+=2){
   const dx=x-player.x,dy=y-player.y,d=dist(dx,dy)
   if(d>limit||inside(x,y)||dx*sin(angle)-dy*cos(angle)<.48*d)continue
   if(trees.has(field(x,y).object)){best={x,y,d};limit=d}
  }
  return best
 }
 function reserve(kind,x,y,done){
  if(!shared)return done()
  if(!shared.ready)return message('Sincronizando la sala…')
  if(claimPending||queued)return
  claimPending=true;cutting=kind==='tree'
  const save=advSave
  queued={op:'claim',kind,x,y,done(reward){
   if(advSave===save&&panel.classList.contains('on')&&!modal)done(reward)
  }}
  if(!pending){clearTimeout(timer);sync()}
 }
 function harvest({x,y},granted=false){
  if(!cut)return message('Necesitas Corte en tu equipo.')
  const bag=advSave.bag,roll=Math.random(),n=Math.min(999-bag.wood,roll<.6?1:roll<.9?2:3)
  if(!n)return message('No cabe más madera en la mochila.')
  if(shared&&!granted)return reserve('tree',x,y,()=>harvest({x,y},true))
  const t=naturalTile(x,y),label=({oak:'Roble',cherry:'Cerezo',amber:'Ámbar',pine:'Pino',willow:'Sauce',palm:'Palmera',snow:'Abeto nevado'})[t.object]||'Silvestre'
  const wood=Horizons.data().frontier.wood??={},price=10+Math.ceil((trips[t.i]?.lv?.[1]||1)*1.5)
  const key=label+' · '+price
  wood[key]=(wood[key]||0)+n
  bag.wood+=n
  advSave.timber[x+','+y]=advSave.worldMs+AlbaCycle.day
  const xp=awardPlayer('cut',5)
  refreshTree(x,y);persistAdventure();albaSound.cue('find')
  message(label+' ×'+n+' · '+price+' ₽/ud · +'+xp+' EXP')
 }
 function loadPosition(p){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return {x:0,y:1.4,dir:2}
  if(!surf&&afloat(p.x,p.y))return dryLand()
  if(!legal(p.x,p.y)){
   // Older saves may now lie inside a wider lake. Search outward along each ring.
   if(abs(p.x)>HALF||abs(p.y)>HALF)return {x:0,y:1.4,dir:2}
   for(let reach=1;reach<=256;reach++)for(let j=-reach;j<=reach;j++)for(let i=-reach;i<=reach;i+=abs(j)===reach?1:2*reach){
    const x=round(p.x)+i,y=round(p.y)+j
    if(canWalk(x,y))return {x,y,dir:0}
   }
   return {x:0,y:1.4,dir:2}
  }
  return {x:p.x,y:p.y,yaw:p.yaw,dir:[0,1,2,3].includes(p.dir)?p.dir:0}
 }
 function reset(){
  releaseMouse()
  $('endurance54').hidden=true;keys.clear();look=null;yawDelta=0;releaseStick();destination=[];intent=null;frame=0
 }
 function message(text,ms=2500){
  const hint=$('hint45')
  hint.hidden=true;hint.textContent=text;hint.style.setProperty('--life54',ms+'ms')
  void hint.offsetWidth;hint.hidden=false;lastMessage=performance.now()+ms
  hint.getAnimations().forEach(a=>a.cancel())
  if(!reducedFX())hint.animate([{opacity:0,translate:'0 -9px'},{opacity:1,translate:'0 0',offset:.08},{opacity:1,translate:'0 0',offset:.88},{opacity:0,translate:'0 -4px'}],ms)
 }
 function siteAt(x,y){return nearbySites(x,y).filter(o=>o.kind==='lodge'?abs(x-o.x)<=3.15&&y>=o.y-1.1&&y<=o.y+3.1:dist(x-o.x,y-o.y)<=2.55&&y>=o.y-.4).sort((a,b)=>dist(x-a.x,y-a.y)-dist(x-b.x,y-b.y))[0]}
 function region(){return trips[biome(round(player.x),round(player.y))]}
 function treeTarget(){
  const tree=nearbyTree()
  return tree&&(!near||cut&&tree.d<gap(near))?tree:null
 }
 function controls(){
  discover()
  focus=siteAt(player.x,player.y)
  const t=region(),town=inTown(player.x,player.y)
  const set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text}
  const sky=forecast(t)
  set('weather68',town?'':sky)
  if(!town){
   const skies=AlbaJournal.book().skies
   if(!skies.includes(sky)){skies.push(sky);dirty=true}
   if(AlbaJournal.visit(t.id))dirty=true
  }
  const place=zoneName(round(player.x),round(player.y))||t.name
  arrival(place,town?'#ffdeb3':colors[trips.indexOf(t)][2])
  set('region45',place)
  set('status45','Nv. '+playerRank()+(CFG.coordinates?'  ·  '+round(player.x)+', '+(-round(player.y)):''))
  const hp=advSave.trainerHP
  if($('hp47').value!==hp){
   $('hp47').value=hp
   $('hp47').style.setProperty('--hp',hp<=20?'#ff6257':hp<=50?'#fac960':'#66e8aa')
   set('value47',String(hp))
  }
  const target=near?.joinable?'＋ Unirse a '+D[near.species-1][0]+' · 2 contra 1':focus?focus.kind==='chest'&&cleared(focus.key)?'Cofre vacío':focus.kind==='board'?'Abrir el Atlas':focus.name:nearNest?'Robar huevos · ¡Rápido!':treeTarget()?(cut?'Cortar árbol':'Requiere Corte'):near?(near.joinable?'Unirse 2 vs. 1 · ':near.guardian?'Guardián · ':'Combatir · ')+D[near.species-1][0]+' · Nv. '+near.lv:atCamp()&&!fishingSpot()?'Campamento':''
  const btn=$('use45')
  if(btn.title!==target||!btn.hasAttribute('aria-label')){btn.title=target;btn.setAttribute('aria-label',target||'Interactuar')}
  set('context46',target)
  const hide=!fishingSpot()
  if(cast.hidden!==hide)cast.hidden=hide
 }
 function move(dt){
  let dx=0,dy=0
  for(const key of keys)if(directions[key]){dx+=directions[key][0];dy+=directions[key][1]}
  if(drag?.steer){dx=drag.dx;dy=drag.dy}
  if(CFG.firstPerson){
   if(yawDelta){
    const turn=abs(yawDelta)<.001?yawDelta:yawDelta*(1-Math.exp(-32*dt))
    yaw+=turn;yawDelta-=turn
   }
   if(keys.has('ArrowRight')||keys.has('ArrowLeft')){
    yaw+=(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*2.35*CFG.sensitivity/100
    if(!drag?.steer)dx=Number(keys.has('d'))-Number(keys.has('a'))
   }
   player.yaw=yaw;player.dir=(2-round(yaw*2/Math.PI))&3
   const u=dx*cos(yaw)-dy*sin(yaw)
   dy=dx*sin(yaw)+dy*cos(yaw);dx=u
  }
  const cycling=advSave.bike&&!afloat(player.x,player.y)
  const sprinting=!cycling&&(keys.has('Shift')||running)&&!tired
  let speed=(cycling?14:sprinting?sprint:5.8)*dt*Horizons.pace()
  if(destination.length){
   const p=destination[0]
   dx=p.x-player.x;dy=p.y-player.y
   speed=Math.min(speed,dist(dx,dy))
  }

  // Slide around the plaza board when heading straight for the north or south gate.
  if(!destination.length&&dy&&!dx&&abs(player.x)<.55&&abs(player.y)<1&&player.y*dy<0)dx=1
  const norm=dist(dx,dy)
  if(norm){
   if(!CFG.firstPerson){delete player.yaw;player.dir=abs(dx)>abs(dy)?(dx>0?1:3):(dy>0?0:2)}
   const x=player.x+speed*dx/norm,y=player.y+speed*dy/norm
   const oldX=player.x,oldY=player.y
   if(!afloat(oldX,oldY)&&afloat(x,y))refreshMoves()
   if(canWalk(x,player.y))player.x=x
   if(canWalk(player.x,y))player.y=y
   if(surf&&afloat(player.x,player.y)&&!afloat(oldX,oldY)){
    advSave.shore={x:oldX,y:oldY,dir:player.dir}
    message('Surf · Navegando')
   }else if(!surf&&performance.now()>shoreHint&&afloat(x,y)){
    message('Necesitas Surf en tu equipo.');shoreHint=performance.now()+3200
   }
   const traveled=dist(player.x-oldX,player.y-oldY)
   if(traveled){
    Horizons.walk(traveled,oldX,oldY)
    if(!inTown(player.x,player.y)){
     AlbaJournal.visit(region().id,traveled)
     if(visitors.some(peer=>!peer.away&&gap(peer)<8)){
      const data=AlbaJournal.book()
      data.together=Math.min(100,data.together+traveled)
     }
    }
    advSave.stepsToLoot-=traveled
    if(advSave.stepsToLoot<=1e-7)trailLoot(region())
   }
   walk+=Math.min(traveled*1.75,dt*13);frame=traveled?floor(walk)%4+1:0
  }else frame=0
  stamina(dt,!!frame&&sprinting)
  if(destination.length&&dist(destination[0].x-player.x,destination[0].y-player.y)<.01){
   destination.shift()
   if(!destination.length&&intent){const o=intent;intent=null;if(siteAt(player.x,player.y)===o)interact()}
  }
 }
 let roomSample=0
 function sampleRoom(){
  if(!membership||!advSave)return
  const t=performance.now()
  if(roomSample&&!document.hidden)AlbaCycle.elapse(Math.max(0,t-roomSample))
  roomSample=t
 }
 setInterval(sampleRoom,1000)
 function tick(time){
  if(!panel.classList.contains('on')){reset();return}
  raf=requestAnimationFrame(tick)
  if(modal||editing||document.hidden||(claimPending&&!cutting)||document.querySelector('dialog[open]')){if(modal)releaseMouse();prev=time;return}
  const idle=!drag&&!look&&!yawDelta&&!keys.size&&!destination.length&&!visitors.length
  if(time<=prev||time-prev<(CFG.eco?(idle?60:32):idle?31:CFG.graphics==='low'?23:0))return
  const elapsed=time-prev,dt=Math.min(.06,elapsed*.001);prev=time
  if(AlbaCycle.advance(membership?0:elapsed,!!membership,()=>{
   reset();modal=$('birth56')
  }))return
  if(time>=nextGrowth){regrow();nextGrowth=time+5000}
  move(dt)
  if(membership&&window.POKE_FIREBASE?.databaseURL&&time>=nextPacket){
   nextPacket=time+85
   FirebaseParty.move(membership.token,locationPacket())
  }
  if(!panel.classList.contains('on')||modal)return
  recover(dt);wander(dt,elapsed/1000);controls();updateRadar(time)
  if(lastMessage&&time>lastMessage){$('hint45').hidden=true;lastMessage=0}
  if(frame)dirty=true
  if(dirty&&(!frame||time-lastWrite>2200)){persistAdventure();lastWrite=time;dirty=false}
  draw(time)
 }
 function open(){
  encounterKey=''
  if(worldSave!==advSave){
   encounter=retreat=null
   soloNests=null
   activeZone=candidate='';arrivalFx?.cancel();$('arrival54').hidden=true
   advSave.stamina=Number.isFinite(advSave.stamina)?clamp(advSave.stamina,0,100):100
   tired=advSave.stamina===0
   chunks.clear();passages.clear();travelers.clear();radarX=Infinity;worldSave=advSave;hitDelay=0;lastMessage=0;$('hint45').hidden=true
  }
  AlbaCycle.enter()
  advSave.timber??={}
  if(!advSave.timberDays){
   for(const [key,expiry] of Object.entries(advSave.timber)){
    const remaining=expiry-Date.now()
    if(!(remaining>0))delete advSave.timber[key]
    else advSave.timber[key]=advSave.worldMs+AlbaCycle.day-Math.max(0,600000-remaining)
   }
   advSave.timberDays=true
  }
  advSave.nestLoot??={}
  for(const [key,end] of Object.entries(advSave.nestLoot))if(end<=advSave.worldMs)delete advSave.nestLoot[key]
  soloNests??=makeWorld(true,true)
  advSave.ruinFlags??=[]
  advSave.visited??=[0];if(!advSave.visited.includes(0))advSave.visited.push(0)
  advSave.pins??=[]
  if(!advSave.ownsBike)advSave.bike=false
  const bike=$('bike64'),lock=$('bikeLock'),item=STORY_ITEMS.bike
  lock.hidden=!!advSave.ownsBike
  const requirement='Tienda · Nv. '+item.level+' · '+item.price.toLocaleString('es-ES',{useGrouping:true})+' ₽'
  lock.textContent=playerRank()<item.level?'Nv. '+item.level:'Tienda'
  bike.title='Bicicleta (B)'+(lock.hidden?'':' · '+requirement)
  bike.setAttribute('aria-label',lock.hidden?'Bicicleta':'Bicicleta bloqueada · '+requirement)
  $('bike64').setAttribute('aria-pressed',String(!!advSave.bike))
  refreshMoves();hud.classList.toggle("quiet55",!!CFG.hideMovement)
  poses.clear();reset();close();player=advSave.position=loadPosition(advSave.position)
  regrow()
  yaw=Number.isFinite(player.yaw)?player.yaw:(2-player.dir)*Math.PI/2
  show('valley');fit();wander(0);controls();prev=performance.now();lastRadar=-1;updateRadar(prev)
  AlbaJournal.guide();draw(prev);persistAdventure()
  cancelAnimationFrame(raf);raf=requestAnimationFrame(tick)
  const invite=new URLSearchParams(location.hash.slice(1)),code=invite.get('sala')
  if(!membership&&/^[A-HJ-NP-Z2-9]{6}$/.test(code||'')){
   const seat=Number(invite.get('intercambio'))
   history.replaceState(history.state,'',location.pathname+location.search)
   $('multi46').click()
   $('roomCode46').value=code
   const trade=Number.isInteger(seat)&&seat>0&&seat<=6
   if(trade)friends.stageTrade(seat)
   $('message46').textContent=trade?'Invitación de intercambio. Comprueba el destinatario y la oferta antes de aceptar.':'Invitación recibida. Pulsa Unirse para entrar.'
  }
 }
 function close(){
  if(modal===$('birth56')||modal===room&&friends.locked())return
  if(modal&&player&&advSave.position===player){
   refreshMoves()
   if(!surf&&afloat(player.x,player.y)){
    player=advSave.position=dryLand();persistAdventure();message('Sin Surf · Has vuelto a tierra.')
   }
  }
  if(modal===fishPanel){fishing?.stop();fishing=null}
  if(modal)modal.hidden=true
  modal=null;reset()
 }
 function popup(id){
  close();persistAdventure()
  modal=$(id);modal.hidden=false
 }
 // Both shortcuts lead to the plaza. Walking there is always free.
 const freeRadius=30
 function quote(){
  const distance=Math.ceil(dist(player.x,player.y))
  const cost=Math.max(0,distance-freeRadius)
  return {distance,cost,label:cost?'$'+cost:'Gratis'}
 }
 let returnMenu=null
 function arrive(cost){
  advSave.money-=cost
  yaw=0;Object.assign(player,{x:0,y:1.4,dir:2,yaw:0})
  close();near=null;lastRadar=-1;setPursuit(false)
  controls();persistAdventure()
  message(cost?'Viaje a Villa Alba · −$'+cost:'Viaje gratis a Villa Alba')
 }
 function requestTravel(){
  if(modal!==room&&modal!==$('pause45'))return
  const {distance,cost,label}=quote()
  if(!cost)return arrive(0)
  returnMenu=modal
  popup('travel49')
  $('distance49').textContent=distance+' casillas hasta la plaza · Las primeras '+freeRadius+' son gratis.'
  $('fare49').textContent=label
  $('funds49').textContent='$'+advSave.money
  const balance=advSave.money-cost
  $('balance49').classList.toggle('short',balance<0)
  $('balance49').textContent=balance<0?'Te faltan $'+(-balance)+'. Acércate para pagar menos.':'Te quedarán $'+balance+'.'
  $('pay49').disabled=balance<0
  $('cancelTravel49').focus()
 }
 function cancelTravel(){
  if(returnMenu===room){popup('room46');report()}
  else pause()
 }
 $('cancelTravel49').onclick=cancelTravel
 $('pay49').onclick=()=>{
  if(modal!==$('travel49'))return
  const {cost}=quote()
  if(cost>advSave.money)return
  arrive(cost)
 }

 function showJournal(camp=false){
  if(claimPending||encounterBusy||editing||modal)return
  reset()
  AlbaJournal.open(undefined,camp)
 }
 $('quest68').onclick=()=>showJournal()
 function pause(){
  if(claimPending)return
  popup('pause45')
  $('priceHome49').textContent=quote().label
  AlbaMenus.pause()
 }
 function search(chosen){
  if(inTown(player.x,player.y)||encounterBusy)return
  if(!canReach(chosen))return message('Acércate un poco más.')
  if(shared){
   if(!advSave.party.some(r=>makeStoryMon(r).hp>0))return message('Tu equipo necesita descansar.')
   return reserve('encounter',chosen.ax,chosen.ay,status=>{
    if(status==='wait'||status==='pair'){
     waitingWild=chosen;claimPending=true
     if(status==='wait')message('Esperando aliado · 6 s',6000)
     return
    }
    if(!modal&&panel.classList.contains('on')&&!encounterBusy)beginEncounter(chosen)
   })
  }
  beginEncounter(chosen)
 }
 function beginEncounter(chosen){
  advSave.trip=(chosen?.habitat||region()).id
  reset()
  persistAdventure()
  forage(chosen)
  if(encounterBusy){
   const key=spawnKey(chosen)
   encounter={chosen,key,world:shared,started:shared?.state.hidden[key]?.started}
   if(shared)encounterKey=key
   near=null;hitDelay=2
  }
 }
 function finishEncounter(result,foe){
  if(!encounter)return
  const {chosen:o,key,world,started}=encounter
  encounter=null
  if(result==='escaped'){
   hitDelay=3
   o.returnShiny=!!foe.shiny
   if(world){
    if(world===shared&&Number.isFinite(started))retreat={key,started}
   }else if(o.nest){
    const hunt=soloNests.state.hunts[key]
    if(hunt)hunt.start=advSave.worldMs
   }else if(!o.guardian){
    Object.assign(o,{hideUntil:0,leaving:false,route:null,alert:0,hunting:false,walking:false,
     trail70:null,sample:null,lost70:0,wait:1.5,retry:performance.now()+5000})
    if(o.danger)travelers.add(o)
    else travelers.delete(o)
   }
  }else{
   delete o.returnShiny
   if(world)return
   if(o.nest){
    delete soloNests.state.hunts[key]
    soloNests.state.hidden[key]={seat:1,until:advSave.worldMs+30000}
   }else if(!o.guardian)withdraw(o,30000)
  }
 }
 // Fishing is local to each player and leaves roaming residents alone.
 const cast=$('cast63'),fishPanel=$('fish63')
 let spot=null,shore='',fishing=null
 function fishingSpot(){
  if(!advSave.bag.rod||inTown(player.x,player.y))return null
  const x=round(player.x),y=round(player.y),key=x+','+y
  if(shore!==key){
   shore=key;spot=null
   for(const [dx,dy] of [[0,0],...steps,[1,1],[1,-1],[-1,1],[-1,-1]]){
    const t=field(x+dx,y+dy)
    if(t.water){spot=trips[t.i];break}
   }
  }
  return spot
 }
 function startFishing(){
  const area=fishingSpot()
  if(!area||modal||editing||claimPending||encounterBusy||!panel.classList.contains('on'))return
  popup('fish63')
  fishing=Fishing.open(area.land==='coast',close,()=>{close();startFishing()})
 }
 cast.onclick=startFishing
 $('stop63').onclick=close
 const fishingKeys=['Space','ArrowLeft','ArrowRight']
 addEventListener('blur',()=>{fishing?.up('Space');fishing?.up('ArrowRight')})
 addEventListener('keyup',e=>{if(fishingKeys.includes(e.code))fishing?.up(e.code)})
 function interact(){
  if(claimPending)return
  if(near?.joinable&&canReach(near))return search(near)
  const o=siteAt(player.x,player.y)
  if(!o){
   if(nearNest)return robNest(nearNest)
   const tree=treeTarget()
   if(tree)return harvest(tree)
   if(near&&canReach(near))return search(near)
   if(fishingSpot())return startFishing()
   if(atCamp())return showJournal(true)
   return message('No hay nada al alcance.',1300)
  }
  reset();player.dir=2;persistAdventure()
  if(o.kind==='seal'){
   if(cleared(o.key))return message('Cristal activado')
   advSave.ruinFlags.push(o.key);persistAdventure();albaSound.cue('find')
   const chest=nearbySites(o.x,o.y).find(s=>s.seals)
   message(chest.seals.every(cleared)?'Los cristales abrieron el cofre':'Cristal activado · Falta uno')
  }else if(o.kind==='lodge'){pause();Horizons.open(o.resident)}
  else if(o.kind==='chest')collect(o)
  else if(o.kind==='bank'||o.kind==='center')interior.enter(o.kind)
  else if(o.kind==='shop')openShop()
  else openAtlas()
 }
 // Bounded path search for visible destinations, including each service entrance.
 function navigate(x,y,site=null){
  if(!surf&&afloat(x,y))return message('Necesitas Surf en tu equipo.')
  const start={x:round(player.x),y:round(player.y)},queue=[start],seen=new Set([start.y*SIZE+start.x])
  destination=[];intent=null
  for(let j=0;j<queue.length&&j<14000;j++){
   const p=queue[j]
   if(p.x===x&&p.y===y){
    for(let q=p;q;q=q.parent)destination.unshift(q)
    intent=site;return
   }
   for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const u=p.x+dx,v=p.y+dy,id=v*SIZE+u
    if(!seen.has(id)&&canWalk(u,v)){seen.add(id);queue.push({x:u,y:v,parent:p})}
   }
  }
  message('Busca un espacio libre.')
 }
 const friends=Friends.create({
  joinCode(code){if(!membership&&!pending){$('roomCode46').value=code;sync('join')}},
  code:()=>membership?.code,
  send(cmd){if(claimPending)throw Error('Espera a que termine la acción.');queued=cmd;if(!pending){clearTimeout(timer);sync()}},
  available:()=>!modal&&!editing&&!claimPending&&panel.classList.contains('on'),
  biome:()=>region().id,
  back:close,
  distance(p){
   const dx=p.x-player.x,dy=p.y-player.y,d=round(dist(dx,dy))
   if(d<=2)return 'Aquí'
   const angle=Math.atan2(dx,-dy)-(CFG.firstPerson?yaw:0)
   return ['↑','↗','→','↘','↓','↙','←','↖'][(round(angle*4/Math.PI)+8)%8]+' '+d
  },
  locate(id){
   const p=visitors.find(v=>v.id===id)
   if(!p)return message('Ese jugador ha salido.')
   openAtlas(true)
   mapTo(spans.length-2,p.x,p.y)
  },
  flush(){
   if(!pending&&membership){clearTimeout(timer);sync()}
  },
  openRoom:()=>$('multi46').click(),
  message,
  wild(n){
   const area=region(),lead=advSave.party.find(r=>makeStoryMon(r).hp>0)
   return Array.from({length:n},(_,i)=>{
    const lv=near&&!i?near.lv:clamp((lead?.lv||5)+2-i,1,100)
    return storyEntry(near&&!i?near.species:wildSpeciesAt(area.poolKey||area.id,lv,Math.random,near?.water??afloat(player.x,player.y)),lv)
   })
  }
 })
 let sequence=0,sentSprite=null,latency=0,retries=0
 const cloud=()=>!!window.POKE_FIREBASE?.databaseURL
 let queued=null
 let membership=null,visitors=[],timer=null,epoch=0,pending=false
 const room=$('room46')
 function report(){
  $('enter46').hidden=!!membership;$('joined46').hidden=!membership
  $('multi46').dataset.live=String(!!membership)
  const show=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value}
  show('online46',membership?'En sala · '+(visitors.length+1)+'/6':'')
  show('code46',membership?'Sala '+membership.code:'')
  show('link69',membership?(cloud()?'Firebase · En línea':'Local · '+latency+' ms'):'Hasta 6 jugadores')
  if(membership)show('message46',shared&&!shared.ready?'Sincronizando el mapa · Usad la misma versión del juego':'J'+membership.id+(membership.host?' · Anfitrión':'')+' · '+(visitors.length+1)+'/6 en línea')
 }
 function leave(){
  const old=membership
  retries=0;latency=0;sentSprite=null
  connecting(false)
  sampleRoom();roomSample=0;AlbaCycle.setRoom(null)
  if(shared){shared=null;soloNests=makeWorld(true,true);invalidateRoom()}
  cutting=false;claimPending=false;waitingWild=null;encounterKey='';retreat=null
  epoch++;clearTimeout(timer);membership=null;visitors=[];pending=false;queued=null;Village.clear();friends.clear()
  report()
  if(old)request('leave',old).catch(()=>{})
 }
 function receivePlayers(peers){
   const now=performance.now()
   visitors=peers.map(p=>{
    const av=defaultAvatar()
    for(const o of OPTIONS)if(Number.isInteger(p.look[o.k])&&o.names[p.look[o.k]]!==undefined)av[o.k]=p.look[o.k]
    const prev=visitors.find(v=>v.id===p.id&&v.session===p.session&&v.account===p.account)
   if(p.sprite===undefined&&prev&&p.revision===prev.revision)p.sprite=prev.sprite
    av.name=typeof p.name==='string'?p.name.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,12):''
    if(typeof p.sprite==='string'&&p.sprite&&getPixelSprite(p.sprite)){
     av.customSprite=p.sprite;av.customActive=true
    }
    const samples=p.samples||[]
   if(!p.samples){
    const smooth=prev&&dist(p.x-prev.x,p.y-prev.y)<8&&now-prev.samples.at(-1).t<900
    if(smooth)samples.push(prev.samples.at(-1))
    samples.push({x:p.x,y:p.y,t:now})
   }
    return {...p,samples,name:av.name||'J'+p.id,k:'peer',avatar:av}
   })
 }
 function locationPacket(){
  return {x:round(player.x*100)/100,y:round(player.y*100)/100,dir:player.dir,heading:round(heading(player)*1000)/1000,
   level:playerRank(),state:friends.state(),quiet:friends.quiet(),ping:friends.ping(),chat:friends.chat(),...friends.routeData(),
   bike:!!advSave.bike,away:!!modal||!panel.classList.contains('on'),fighting:encounterKey,retreat,v73:Village.packet()}
 }
 let nextPacket=0
 async function request(action,session){
  if(!/^https?:$/.test(location.protocol))throw Error('Para jugar en grupo, abre el juego desde una página web.')
  if(action==='leave'){
   const data={action,code:session.code,token:session.token,position:{x:0,y:0}}
   if(cloud())return FirebaseParty.request(data)
   return fetch('./party',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),keepalive:true})
  }
  const look={}
  for(const o of OPTIONS)look[o.k]=advSave.avatar[o.k]
  const avatar=advSave.avatar
  const sprite=avatar.customActive!==false?avatar.customSprite||'':''
  const generation=epoch
  const data={...session,action,look,sprite,resume:action==='sync'&&!advSave.pending52&&!claimPending&&friends.canResume(),name:avatar.name.slice(0,12),position:locationPacket(),
   receive:peers=>{if(generation===epoch)receivePlayers(peers)}}
  if(window.POKE_FIREBASE?.databaseURL===null)throw Error('Falta configurar la URL de Realtime Database.')
  if(window.POKE_FIREBASE?.databaseURL){
   if(action==='create'||action==='join')data.world=makeWorld(action==='create')
   const result=await FirebaseParty.request(data)
   if(data.world)result.world=data.world
   return result
  }
  if(action==='join'||action==='create'){
   try{
    const key='alba-device-71'
    if(!localStorage.getItem(key))localStorage.setItem(key,Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'))
    data.client=localStorage.getItem(key)
   }catch{}
  }
  if(action==='sync'){
   data.known=Object.fromEntries(visitors.map(p=>[p.id,p.revision]))
   if(sprite===sentSprite)delete data.sprite
  }
  let response
  try{response=await fetch('./party',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(5500)})}
  catch{throw Object.assign(Error('Sin conexión con el servidor.'),{temporary:true})}
  if(response.status>=500)throw Object.assign(Error('Servidor temporalmente ocupado.'),{temporary:true})
  if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Este alojamiento necesita el servidor de Pokevolve para jugar en grupo.')
  const result=await response.json()
  if(!response.ok)throw Error(result.error||'No se pudo conectar.')
  if(generation===epoch)sentSprite=sprite
  return result
 }
 function connecting(on){
  $('host46').disabled=on
  $('roomCode46').disabled=on
  $('join46').disabled=on
 }
 async function exchange(action,cmd,code,stamp){
  const packet=membership?{...membership,seq:++sequence,cmd:cmd||{}}:{code}
  for(let attempt=0;;attempt++){
   try{
    const start=performance.now()
    const result=await request(action,packet)
    if(stamp===epoch&&!cloud()){
     const elapsed=performance.now()-start
     latency=round(latency?latency*.75+elapsed*.25:elapsed)
    }
    return result
   }catch(error){
    if(action==='sync'&&error.rejoin&&attempt===0&&friends.canResume()&&!advSave.pending52&&!claimPending){
     $('message46').textContent='Recuperando tu plaza…'
     await new Promise(resolve=>setTimeout(resolve,1400))
     if(stamp!==epoch)throw error
     continue
    }
    if(action!=='sync'||stamp!==epoch||attempt>=5||!error.temporary)throw error
    retries=attempt+1
    $('online46').textContent='Reconectando · '+retries+'/5'
    $('message46').textContent='Se interrumpió la conexión. Reintentando…'
    await new Promise(done=>setTimeout(done,350*2**attempt))
    if(stamp!==epoch)throw error
   }
  }
 }
 async function sync(action='sync'){
  if(pending||action==='sync'&&!membership)return
  pending=true
  const stamp=epoch
  const code=$('roomCode46').value.toUpperCase().replace(/[\s-]/g,'')
  if(action==='join'&&!/^[A-HJ-NP-Z2-9]{6}$/.test(code)){
   pending=false
   $('message46').textContent='Revisa el código. Usa seis letras o números, sin I, O, 0 ni 1.'
   $('roomCode46').focus();return
  }
  if(!membership)connecting(true)
  if(!membership)$('message46').textContent='Conectando…'
  try{
   const cmd=queued;queued=null
   const result=await exchange(action,cmd,code,stamp)
   if(stamp!==epoch){
    if(action!=='sync')request('leave',{token:result.token,code:result.code}).catch(()=>{})
    return
   }
   if(retries){retries=0;message('Conexión recuperada.')}
   connecting(false)
   const {id,code:roomId,token}=result
   membership={id,code:roomId,token,host:result.host,hostId:result.hostId}
   $('roomCode46').value=roomId
   if(result.world){
    shared=result.world;invalidateRoom()
    roomSample=performance.now();AlbaCycle.setRoom(shared.time)
   }
   if(cmd?.op==='claim'){
    claimPending=false;cutting=false
    if(result.granted)cmd.done(result.reward)
    else message(result.warning||'Acción cancelada. Vuelve a intentarlo.')
   }
   if(retreat&&shared?.state.hidden[retreat.key]?.started!==retreat.started)retreat=null
   if(result.resumed)message('Conexión recuperada. Revisa el turno antes de continuar.')
   if(result.changed){
    friends.clear()
    if(advSave.pending52)Friends.recover(()=>report())
    message(result.host?'Ahora eres el anfitrión':'Cambio de anfitrión · Sala activa')
   }
   receivePlayers(result.peers)
   if(modal===$('atlas45')&&!scheduled){scheduled=true;requestAnimationFrame(paintMap)}
   report()
   if(result.spriteError)$('message46').textContent=result.spriteError
   if(waitingWild){
    const chosen=waitingWild,key=spawnKey(chosen),hold=shared?.state.hidden[key]
    if(hold?.joinUntil){
     const left=Math.max(0,Math.ceil((hold.joinUntil-shared.time()-shared.state.origin)/1000))
     $('hint45').textContent='Esperando aliado para 2 contra 1 · '+left+' s'
    }
    if(result.changed||!hold?.joinUntil||result.game?.fieldKey===key){
     waitingWild=null;claimPending=false
     if(result.game?.fieldKey===key){
      encounterKey=key
      $('multi46').click()
     }else if(!result.changed&&!hold?.ally&&hold?.seat===id&&!modal&&!encounterBusy)beginEncounter(chosen)
     else message('Encuentro cancelado.')
    }
   }
   if(result.game?.fieldKey&&result.game.phase==='end')encounterKey=''
   Village.update({...result,peers:visitors})
   friends.update({...result,peers:visitors},!!cmd)
   const moving=frame||visitors.some(v=>v.samples.length>1&&(v.samples.at(-1).x!==v.samples.at(-2).x||v.samples.at(-1).y!==v.samples.at(-2).y))
   timer=setTimeout(()=>sync(),queued?0:document.hidden?4500:result.game?.phase==='battle'||waitingWild?cloud()?145:90:cloud()?220:moving?110:340)
  }catch(error){
   if(stamp!==epoch)return
   const reason=error.message==='Failed to fetch'?'No hay conexión con el servidor.':error.message
   const reconnect=error.rejoin&&membership&&!friends.locked()&&!claimPending&&!queued
   leave()
   if(advSave.pending52)Friends.recover(()=>report())
   if(reconnect){
    connecting(true)
    $('message46').textContent='Se interrumpió la conexión. Volviendo a la sala…'
    const next=epoch
    timer=setTimeout(()=>{if(epoch===next&&!membership&&!pending)sync('join')},1400)
   }else $('message46').textContent=reason
   if(modal!==room)message(reason)
  }finally{if(stamp===epoch)pending=false}
 }
 window.session46={leave}
 window.addEventListener('pagehide',leave)
 $('multi46').onclick=()=>{
  if(claimPending)return message('Espera a que termine la acción.')
  $('priceRally49').textContent=quote().label
  popup('room46');$('message46').textContent='Exploración compartida';report();friends.refresh();friends.paint()
 }
 let copiedTimer
 $('copy69').onclick=async()=>{
  if(!membership)return
  const b=$('copy69')
  try{
   await navigator.clipboard.writeText(membership.code)
   b.textContent='¡Copiado!'
  }catch{
   const range=document.createRange()
   range.selectNodeContents($('code46'))
   range.setStart($('code46').firstChild,5)
   const selection=getSelection()
   selection.removeAllRanges();selection.addRange(range)
   b.textContent='Copia la selección'
  }
  clearTimeout(copiedTimer)
  copiedTimer=setTimeout(()=>b.textContent='Copiar código',2100)
 }
 $('closeRoom46').onclick=close
 $('host46').onclick=()=>sync('create')
 $('roomCode46').oninput=e=>{e.target.value=e.target.value.toUpperCase().replace(/[\s-]/g,'')}
 $('join46').onclick=()=>sync('join')
 $('roomCode46').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();sync('join')}}
 $('quit46').onclick=()=>{leave();$('message46').textContent='Has dejado la sala.'}
 $('rally46').onclick=requestTravel
 function partyActors(){
  // Render a little behind real time so packet jitter doesn't change walking speed.
  const t=performance.now()-(cloud()?140:clamp(115+latency*.5,115,270))
  return visitors.map(p=>{
   const path=p.samples
   let i=1
   while(i<path.length&&path[i].t<t)i++
   const a=path[i-1],b=path[i]||a
   const f=clamp((t-a.t)/Math.max(1,b.t-a.t),0,1)
   return {...p,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,walking:b!==a&&(a.x!==b.x||a.y!==b.y)}
  })
 }
 const hud=$('hud46'),pad=$('pad46'),thumb=pad.firstElementChild,parts=[...hud.children]
 let editing=false,fromCfg=false,layout={},backup=null,moving=null,layoutKey=''
 const narrow=()=>innerHeight>innerWidth
 function preset(){
  const w=innerWidth,h=innerHeight,s=$('speed45').offsetWidth,j=pad.offsetWidth
  const d=clamp(s*.45,12,28)
  return {pad46:[j/2+d,h-j/2-d],use45:[w-s*1.14,h-s*1.7],cancel46:[w-s*2.48,h-s*.94],speed45:[w-s*2.62,h-s*2.33]}
 }
 function locate(el,x,y){
  const w=el.offsetWidth,h=el.offsetHeight
  const left=clamp(x-w/2,8,innerWidth-w-8),top=clamp(y-h/2,8,innerHeight-h-8)
  el.style.left=round(left)+'px';el.style.top=round(top)+'px'
 }
 function applyLayout(reload=true){
  if(!panel.clientWidth)return
  const key='alba.controls.1.'+(narrow()?'vertical':'horizontal')
  if(reload||key!==layoutKey){
   layoutKey=key
   try{layout=JSON.parse(localStorage.getItem(key))||{}}catch{layout={}}
   backup={...layout}
  }
  const base=preset()
  for(const el of parts){
   const saved=layout[el.id]
   const point=saved&&saved.length===2&&Number.isFinite(saved[0]+saved[1])?[saved[0]*innerWidth,saved[1]*innerHeight]:base[el.id]
   locate(el,...point)
  }
 }
 function editLayout(){
  fromCfg=$('s_cfg').classList.contains('on')
  close()
  if(fromCfg){show('valley');fit()}
  editing=true;panel.classList.add('edit46');$('edit46').hidden=false
  applyLayout()
 }
 function stopEditing(save){
  if(save){
   try{localStorage.setItem(layoutKey,JSON.stringify(layout))}catch{alert('No se pudo guardar la posición de los controles.');return}
  }else layout=backup
  moving=null;editing=false;panel.classList.remove('edit46');$('edit46').hidden=true
  applyLayout(false)
  if(fromCfg){show('s_cfg');AlbaSettings.open(true,'controls')}
  else{close();controls();pause();AlbaSettings.open(false,'controls')}
 }
 function collides(a,b){
  const x=a.getBoundingClientRect(),y=b.getBoundingClientRect()
  return x.left<y.right&&y.left<x.right&&x.top<y.bottom&&y.top<x.bottom
 }
 function steer(e,x,y){
  const d=dist(x,y)
  drag.steer=true;drag.dx=d<5?0:x;drag.dy=d<5?0:y
  const radius=pad.offsetWidth*.28,ratio=radius/Math.max(radius,d)
  thumb.style.transform='translate('+round(x*ratio)+'px,'+round(y*ratio)+'px)'
 }
 function cancelAction(){
  if(modal){close();return}
  if(running){running=false;$('speed45').setAttribute('aria-pressed','false')}
  destination=[];intent=null
  $('hint45').hidden=true
 }
 const actions={cancel46:cancelAction,speed45:()=>{running=!running;$('speed45').setAttribute('aria-pressed',String(running))},use45:interact}
 for(const el of parts){
  let interaction=null
  el.onpointerup=e=>{
   if(interaction!==e.pointerId)return
   interaction=null
   if(!modal&&!editing&&panel.classList.contains('on')&&el.contains(document.elementFromPoint(e.clientX,e.clientY)))interact()
  }
  el.onpointercancel=()=>{interaction=null}
  el.onpointerdown=e=>{
   if(e.button!==0||modal)return
   e.preventDefault()
   const bounds=el.getBoundingClientRect()
   if(editing){
    if(moving)return
    el.setPointerCapture(e.pointerId)
    moving={el,id:e.pointerId,x:e.clientX-bounds.left-bounds.width/2,y:e.clientY-bounds.top-bounds.height/2}
    return
   }
   if(el.id==='use45'){
    interaction=e.pointerId;el.setPointerCapture(e.pointerId);return
   }
   if(el!==pad){actions[el.id]();return}
   if(drag)return
   el.setPointerCapture(e.pointerId);destination=[];intent=null
   drag={id:e.pointerId,x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2}
   if(e.pointerType==='touch'){drag.x=e.clientX;drag.y=e.clientY;floatPad()}
   steer(e,e.clientX-drag.x,e.clientY-drag.y)
  }
  el.onpointermove=e=>{
   if(editing){
    if(moving?.id===e.pointerId)locate(el,e.clientX-moving.x,e.clientY-moving.y)
   }else if(el===pad&&drag?.id===e.pointerId)steer(e,e.clientX-drag.x,e.clientY-drag.y)
  }
  el.onlostpointercapture=e=>{
   if(interaction===e.pointerId)interaction=null
   if(editing&&moving?.id===e.pointerId){
    moving=null
    if(!parts.some(b=>b!==el&&collides(el,b))&&!collides(el,$('edit46'))&&!collides(el,$('top45'))&&!collides(el,$('miniBtn'))){
     const box=el.getBoundingClientRect()
     layout[el.id]=[(box.left+box.width/2)/innerWidth,(box.top+box.height/2)/innerHeight]
    }
    applyLayout(false)
   }else if(el===pad&&drag?.id===e.pointerId)releaseStick()
  }
  el.onclick=e=>{if(e.detail===0&&!editing&&!modal&&el!==pad)actions[el.id]()}
 }
 function releaseStick(){
  if(pad.classList.contains('floating54')){
   pad.classList.remove('floating54')
   pad.style.left=drag.left;pad.style.top=drag.top
  }
  drag=null;thumb.style.transform=''
 }
 function floatPad(){
  if(pad.classList.contains('floating54'))return
  drag.left=pad.style.left;drag.top=pad.style.top
  pad.classList.add('floating54')
  pad.style.left=round(drag.x-pad.offsetWidth/2)+'px'
  pad.style.top=round(drag.y-pad.offsetHeight/2)+'px'
 }

 $('save46').onclick=()=>stopEditing(true)
 $('undo46').onclick=()=>stopEditing(false)
 $('default46').onclick=()=>{layout={};applyLayout(false)}
 $('miniBtn').onclick=()=>{openAtlas(true)}
 function directionKey(e){return e.key.length===1?e.key.toLowerCase():e.key}
 let tilt64=0
 const desktop=matchMedia('(hover:hover) and (pointer:fine)')
 function releaseMouse(){
  if(document.pointerLockElement===view)document.exitPointerLock()
 }
 document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===view&&(!CFG.firstPerson||modal||!panel.classList.contains('on')))releaseMouse()
 })
 document.addEventListener('mousemove',e=>{
  if(document.pointerLockElement!==view||!CFG.firstPerson||modal)return
  yawDelta+=e.movementX*.0035*CFG.sensitivity/100
  tilt64=clamp(tilt64-e.movementY*.0013*CFG.sensitivity/100,-.26,.32)
 })
 panel.addEventListener('contextmenu',e=>{
  if(!desktop.matches||editing||e.target.closest('input,select,textarea'))return
  e.preventDefault()
  if(modal===$('travel49'))cancelTravel()
  else cancelAction()
 })
 function toggleBike(){
  if(modal||editing)return
  if(!advSave.ownsBike){
   const {level,price}=STORY_ITEMS.bike
   return message('Bicicleta · Tienda desde nivel '+level+' · '+price.toLocaleString('es-ES')+' ₽')
  }
  advSave.bike=!advSave.bike;running=false;$('speed45').setAttribute('aria-pressed','false')
  $('bike64').setAttribute('aria-pressed',String(advSave.bike))
  persistAdventure();message(advSave.bike?'Bicicleta · En tierra':'A pie',1300)
 }
 const place73=$('place45')
 place73.tabIndex=0;place73.setAttribute('role','button');place73.setAttribute('aria-label','Mostrar nivel y hora')
 place73.onclick=()=>place73.setAttribute('aria-expanded',String(place73.classList.toggle('more73')))
 place73.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();place73.click()}}
 $('bike64').onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();toggleBike()}
 $('bike64').onclick=e=>{if(e.detail===0)toggleBike()}
 view.onpointerdown=e=>{
  if(editing||modal||e.button!==0)return
  if(e.pointerType==='mouse'&&desktop.matches){
   if(CFG.firstPerson&&document.pointerLockElement!==view&&view.requestPointerLock){
    e.preventDefault()
    try{view.requestPointerLock()?.catch(()=>message('Pulsa de nuevo para activar la cámara.'))}catch{}
    return
   }
   if(CFG.firstPerson||!CFG.tapMove||focus||near||treeTarget()){
    e.preventDefault();interact();return
   }
  }
  if(CFG.firstPerson&&e.clientX>innerWidth*.5){
   if(!look){view.setPointerCapture(e.pointerId);look={id:e.pointerId,x:e.clientX}}
   return
  }
  if(drag)return
  view.setPointerCapture(e.pointerId);destination=[];intent=null
  drag={x:e.clientX,y:e.clientY,id:e.pointerId}
 }
 view.onpointermove=e=>{
  if(look?.id===e.pointerId){
   yawDelta+=(e.clientX-look.x)*CFG.sensitivity/100*Math.PI/Math.max(260,innerWidth*.52)
   look.x=e.clientX;return
  }
  if(drag?.id!==e.pointerId||e.pointerType==='mouse'&&desktop.matches)return
  const x=e.clientX-drag.x,y=e.clientY-drag.y,d=dist(x,y)
  if(!drag.steer&&d<9)return
  floatPad();steer(e,x,y)
 }
 view.onpointerup=e=>{
  if(look?.id===e.pointerId){look=null;return}
  if(drag?.id!==e.pointerId)return
  const tap=!drag.steer
  releaseStick()
  if(!tap||CFG.firstPerson)return
  const x=player.x+(e.clientX-view.clientWidth/2)/ratio/T,y=cameraY()+(e.clientY-view.clientHeight/2)/ratio/T
  const target=localWild.find(o=>dist(x-o.x,y-o.y+.5)<1.2)
  if(target&&canReach(target))return search(target)
  const site=nearbySites(x,y).find(o=>abs(x-o.x)<(o.kind==='chest'?0.75:['bank','board'].includes(o.kind)?1.15:3)&&y<=o.y+.3&&y>=o.y-(o.kind==='chest'?1:['bank','board'].includes(o.kind)?2.5:4.1))
  if(site){
   if(site===focus)return interact()
   if(CFG.tapMove)navigate(site.x,site.y+1,site)
   return
  }
  if(CFG.tapMove)navigate(round(x),round(y))
 }
 view.onlostpointercapture=view.onpointercancel=e=>{if(look?.id===e.pointerId)look=null;if(drag?.id===e.pointerId)releaseStick()}
 addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||!panel.classList.contains('on')||e.altKey||e.ctrlKey||e.metaKey)return
  const k=directionKey(e)
  if(modal===fishPanel&&fishingKeys.includes(e.code)&&e.target!==$('stop63')){e.preventDefault();if(!e.repeat)fishing?.down(e.code);return}
  if(modal===$('birth56'))return
  if(editing){if(k==='Escape')stopEditing(false);return}
  if(e.key==='Escape'&&destination.length&&!modal){cancelAction();return}
  if(k==='Escape'){e.preventDefault();if(!e.repeat){if(modal===$('travel49'))cancelTravel();else if(modal)close();else pause()}return}
  if(k==='x'&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){if(modal===$('travel49'))cancelTravel();else cancelAction();return}
  if(modal)return
  if(k==='h'&&!e.repeat&&!claimPending){pause();Horizons.open();return}
  if(k==='j'&&!e.repeat){showJournal();return}
  if(k==='b'||k==='m'||k==='f'&&fishingSpot()){
   e.preventDefault()
   if(!e.repeat){if(k==='b')toggleBike();else if(k==='m')openAtlas(true);else startFishing()}
   return
  }
  if(k==='e'||k===' '){
   e.preventDefault()
   if(!e.repeat)interact()
  }else if(directions[k]||k==='Shift'){
   destination=[];intent=null;keys.add(k);e.preventDefault()
  }
 })
 addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key))
 addEventListener('blur',reset)
 addEventListener('resize',fit)
 function storePosition(){if(panel.classList.contains('on')){reset();persistAdventure()}}
 addEventListener('pagehide',storePosition)
 document.addEventListener('visibilitychange',()=>{prev=performance.now();roomSample=prev;if(document.hidden)storePosition()})
 $('back56').onclick=()=>{
  $('birth56').close();modal=null;prev=performance.now();reset()
 }
 $('menu45').onclick=pause
 $('resume45').onclick=$('closeMap').onclick=close
 $('recover47').onclick=close
 $('home45').onclick=requestTravel
 // Overview samples the actual climate function. At street scale the atlas draws the live scene.
 const spans=[SIZE,10240,2560,640,160,64,32],maps=new Map()
 let mx=0,my=0,level=0,grab=null,scheduled=false
 function mapColor(x,y,filterId){
  if(rim(x,y))return noise(x,y,30,49)>.58?'#ffeaca':'#996d56'
  if(inside(x,y))return '#f5c76f'
  const i=biome(x,y)
  if(filterId&&trips[i].id!==filterId)return '#203d4a'
  if(wet(x,y,i))return i===14?'#266697':'#38adc1'
  if(abs(x)<2||abs(y)<2)return '#ffe4a1'
  return colors[i][noise(x,y,32,1)>.61?1:0]
 }
 function mapRaster(){
  const n=level===2?256:level===0?512:320,step=spans[level]/n
  const key=[mx,my,level,highlighted].join()
  if(maps.has(key))return maps.get(key)
  const el=canvas(n,n),g=el.getContext('2d')
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=floor(mx+(i-n/2)*step),y=floor(my+(j-n/2)*step)
   g.fillStyle=mapColor(x,y,highlighted);g.fillRect(i,j,1,1)
  }
  if(maps.size>=(CFG.eco?2:5))maps.delete(maps.keys().next().value)
  maps.set(key,el);return el
 }
 function mapLabel(x,y,text,col='#163641'){
  ac.font='bold 18px system-ui'
  const w=ac.measureText(text).width+18
  x=clamp(x,w/2,640-w/2);y=clamp(y,14,626)
  ac.fillStyle=col;ac.fillRect(x-w/2,y-14,w,28)
  ac.textAlign='center';ac.fillStyle='#fffbea';ac.fillText(text,x,y+6)
 }
 function paintMap(){
  scheduled=false
  const span=spans[level],lim=HALF-span/2,s=640/span
  mx=clamp(round(mx),-lim,lim);my=clamp(round(my),-lim,lim)
  const px=x=>round(320+(x-mx)*s),py=y=>round(320+(y-my)*s)
  const secretView=span<=64&&unmapped.some(o=>abs(mx-o.x)<span/2+16&&abs(my-o.y)<span/2+16)
  if(span<=64&&!secretView&&!highlighted){
   scene(ac,mx,my,s/T,0,true)
   for(const o of visibleSites)if(abs(o.x-mx)<span/2&&abs(o.y-my)<span/2&&o.kind!=='chest')mapLabel(px(o.x),py(o.y+(o.kind==='bank'?1.6:o.kind==='board'?-2.6:-5.1)),o.name)
   if(abs(mx)<span/2+12&&abs(my)<span/2+12){
    for(const [x,y,t] of [[0,-12,'N'],[12,0,'E'],[0,12,'S'],[-12,0,'O']])if(abs(x-mx)<span/2&&abs(y-my)<span/2)mapLabel(px(x),py(y),t)
   }
  }else{
   ac.imageSmoothingEnabled=false;ac.drawImage(mapRaster(),0,0,640,640)
   ac.fillStyle='#ffe2a5'
   for(let j=0;j<640;j++){
    if(!rim(0,my+(j-320)/s)&&biome(0,round(my+(j-320)/s))!==14)ac.fillRect(px(0),j,2,1)
    if(!rim(mx+(j-320)/s,0)&&biome(round(mx+(j-320)/s),0)!==14)ac.fillRect(j,py(0),1,2)
   }
   if(abs(mx)<span/2&&abs(my)<span/2)mapLabel(px(0),py(0)-25,'Villa Alba')
  }
  for(const p of towns){
   if(span<=64||abs(p.x-mx)>=span/2||abs(p.y-my)>=span/2)continue
   const x=px(p.x),y=py(p.y),r=level===0?4:8
   ac.save();ac.translate(x,y)
   ac.fillStyle=ink;ac.fillRect(-r,-r,2*r,2*r)
   ac.fillStyle='#ffe589';ac.fillRect(2-r,2-r,2*r-4,2*r-4);ac.restore()
   if(span<=2560)mapLabel(x,y-27,p.name,'#195547')
  }
  const camp=AlbaJournal.book().camp
  if(camp&&abs(camp.x-mx)<span/2&&abs(camp.y-my)<span/2){
   const x=px(camp.x),y=py(camp.y)
   if(span>64||secretView||highlighted)drawCamp(ac,x,y)
   if(span<=2560)mapLabel(x,y-40,'Campamento','#79412e')
  }
  advSave.pins.forEach((p,i)=>{
   const x=px(p.x),y=py(p.y)
   if(x<0||y<0||x>640||y>640)return
   flag(ac,x,y,2,i===0)
  })
  drawArrows(ac,q=>px(q.x),q=>py(q.y),true)
  $('scale45').textContent=span.toLocaleString('es')+' × '+span.toLocaleString('es')+' casillas · '+((inside(mx,my)?zoneName(mx,my):null)||trips[biome(mx,my)].name)
  $('minus45').disabled=!level;$('plus45').disabled=level===spans.length-1
 }
 function mapTo(z,x=mx,y=my){level=clamp(z,0,spans.length-1);mx=x;my=y;paintMap()}
 function townHere(){
  return settlements.find(t=>abs(player.x-t.x)<=11&&abs(player.y-t.y)<=11)
 }
 function discover(){
  const town=townHere()
  if(!town)return
  const id=settlements.indexOf(town)
  if(advSave.visited.includes(id))return
  advSave.visited.push(id);persistAdventure()
  message('Destino desbloqueado · '+town.name)
 }
 let placing=false
 function mapTools(){
  const from=townHere(),menu=$('to64')
  menu.replaceChildren(new Option(from?'Elegir destino':'Entra en un pueblo',''))
  for(const id of advSave.visited){
   const t=settlements[id]
   if(t&&t!==from)menu.add(new Option(t.name,id))
  }
  menu.disabled=!from||menu.length===1
  if(from&&menu.length===1)menu.options[0].text='Visita otro pueblo para viajar'
  $('go64').disabled=true
  const list=$('pins64')
  list.replaceChildren()
  advSave.pins.forEach((p,i)=>{
   const b=document.createElement('button')
   b.textContent='⚑ '+(i+1)+' · '+round(dist(p.x-player.x,p.y-player.y))
   b.title='Centrar y seguir este marcador'
   b.onclick=()=>{
    advSave.pins.unshift(...advSave.pins.splice(i,1));persistAdventure()
    mapTools();mapTo(5,p.x,p.y)
   }
   list.append(b)
  })
  $('erase64').disabled=!advSave.pins.length
  $('mark64').textContent=placing?'Cancelar marca':'＋ Marcar'
  $('mark64').setAttribute('aria-pressed',String(placing))
  atlas.style.cursor=placing?'crosshair':'grab'
 }
 $('mark64').onclick=()=>{placing=!placing;mapTools()}
 $('erase64').onclick=()=>{advSave.pins.shift();persistAdventure();mapTools();paintMap()}
 $('to64').onchange=()=>{$('go64').disabled=$('to64').value===''}
 $('go64').onclick=()=>{
  const id=+$('to64').value,t=settlements[id]
  if(modal!==$('atlas45')||!townHere()||!t||!advSave.visited.includes(id)||!$('to64').value)return
  close();Object.assign(player,{x:t.x,y:t.y+1.4,dir:2,yaw:0})
  yaw=0;near=null;lastRadar=-1;setPursuit(false);controls();persistAdventure()
  message('Llegaste a '+t.name)
 }
 function flag(g,x,y,scale,active){
  g.save();g.translate(x,y);g.scale(scale,scale)
  g.lineWidth=2;g.strokeStyle='#152537';g.fillStyle=active?'#ffcf49':'#ff81bc'
  g.beginPath();g.moveTo(0,0);g.lineTo(0,-15);g.lineTo(13,-11);g.lineTo(0,-6);g.closePath();g.fill();g.stroke()
  g.restore()
 }
 function guide(){
  const p=advSave.pins[0]
  if(!p)return
  const x=p.x-player.x,y=p.y-player.y,d=dist(x,y),s=Math.min(2,49/Math.max(1,d))
  if(d>4)flag(rg,69+x*s,69+y*s,.93,true)
  if(y<0&&abs(x*s)<30)$('miniBtn').classList.add('north63')
  const a=Math.atan2(x,-y)-(CFG.firstPerson?yaw:0)
  $('guide64').textContent=(d<2?'✓':['↑','↗','→','↘','↓','↙','←','↖'][(round(a*4/Math.PI)+8)%8])+' '+round(d)
 }
 let highlighted=''
 const filter=$('highlight68')
 filter.add(new Option('Todos los biomas',''))
 for(const t of trips)filter.add(new Option(t.name,t.id))
 filter.onchange=()=>{highlighted=filter.value;paintMap()}
 function openAtlas(local=false,id=''){
  highlighted=filter.value=id
  if(!AlbaJournal.book().atlas){
   AlbaJournal.book().atlas=true
   AlbaJournal.guide()
  }
  popup('atlas45');placing=false;mapTools()
  $('legend45').replaceChildren(...trips.map((t,i)=>{
   const node=document.createElement('span'),key=document.createElement('i')
   const record=AlbaJournal.book().areas[t.id]
   key.style.background=colors[i][0];node.append(key,t.name,record?' · '+AlbaJournal.level(record)+'/4':'');return node
  }))
  for(const [name,color] of [['Pueblos','#ffe589']]){
   const node=document.createElement('span'),key=document.createElement('i')
   key.style.background=color;node.append(key,name);$('legend45').append(node)
  }
  grab=null;local?mapTo(spans.length-2,player.x,player.y):mapTo(0,0,0)
 }
 $('total45').onclick=()=>mapTo(0,0,0)
 $('city45').onclick=()=>mapTo(spans.length-1,0,0)
 $('minus45').onclick=()=>mapTo(level-1)
 $('plus45').onclick=()=>mapTo(level+1)
 atlas.onpointerdown=e=>{
  atlas.setPointerCapture(e.pointerId)
  grab={id:e.pointerId,x:e.clientX,y:e.clientY,mx,my}
 }
 atlas.onpointermove=e=>{
  if(!grab||grab.id!==e.pointerId)return
  const dx=e.clientX-grab.x,dy=e.clientY-grab.y
  if(dist(dx,dy)<5&&!grab.moved)return
  grab.moved=true
  mx=grab.mx-dx*spans[level]/atlas.clientWidth;my=grab.my-dy*spans[level]/atlas.clientHeight
  if(!scheduled){scheduled=true;requestAnimationFrame(paintMap)}
 }
 atlas.onpointerup=e=>{
  if(!grab||grab.id!==e.pointerId)return
  if(!grab.moved&&placing){
   const coord=(m,v)=>clamp(round(m+(v-.5)*spans[level]),-HALF+1,HALF-1)
   const pin={x:coord(mx,e.offsetX/atlas.clientWidth),y:coord(my,e.offsetY/atlas.clientHeight)}
   if(advSave.pins.length>=8)$('scale45').textContent='Borra una marca antes de añadir otra.'
   else{
    advSave.pins.unshift(pin);persistAdventure();placing=false;mapTools();paintMap()
   }
  }else if(!grab.moved)mapTo(level+1,mx+(e.offsetX/atlas.clientWidth-.5)*spans[level],my+(e.offsetY/atlas.clientHeight-.5)*spans[level])
  grab=null
 }
 atlas.onpointercancel=()=>grab=null
 window.valleyAudio=soundState
 return {open,fit,finishEncounter,onWater:()=>afloat(player.x,player.y),town:townHere,towns:()=>settlements,focus70:()=>focus,leaveMenu:close,campInfo,locateCamp,currentArea,highlight:id=>openAtlas(false,id),message,editLayout,angleControls,setFirst,setFov,setMovement,setZoom,setCoordinates,soundState}
})()
