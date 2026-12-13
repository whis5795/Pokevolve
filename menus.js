// Pixel landscape shared by the title and the trainer card.
const AlbaMenus=(()=>{
 const title=$('s_title'),atlas=new Image()
 document.body.append(title)
 atlas.src=FU
 function landscape(canvas,banner=false){
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!width||!height)return
  const wide=width>height*1.16,unit=Math.max(1,Math.min(width,height)/(banner?68:204))
  const w=canvas.width=Math.round(width/unit),h=canvas.height=Math.round(height/unit)
  const g=canvas.getContext('2d'),cx=Math.round(w*(banner?.79:wide?.72:.5)),cy=Math.round(h*(banner?.47:wide?.49:.448))
  let seed=5795
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const R=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))}
  const disk=(x,y,r,c)=>{for(let j=-r;j<=r;j++){const a=Math.round(Math.sqrt(r*r-j*j));R(x-a,y+j,a*2+1,1,c)}}
  const horizon=Math.round(h*(banner?.79:wide?.68:.59)),base=Math.round(h*(wide?.72:.565))
  const sky=g.createLinearGradient(0,0,0,horizon)
  for(const [p,c] of [[0,'#112340'],[.24,'#284e78'],[.46,'#8376a0'],[.68,'#ed9181'],[.86,'#ffd084'],[1,'#fff5ae']])sky.addColorStop(p,c)
  R(0,0,w,h,sky)
  for(let i=0;i<w*.6;i++){
   const x=rnd()*w,y=rnd()*cy*.76
   R(x,y,1,1,'#ffefd9aa')
   if(i%11===0){R(x-1,y,3,1,'#fff6d1');R(x,y-2,1,5,'#fff6d1')}
  }
  const radius=Math.round(Math.min(w,h)*(banner?.22:.222))
  const halo=g.createRadialGradient(cx,cy,radius*.8,cx,cy,radius*1.95)
  halo.addColorStop(0,'#fff695a8');halo.addColorStop(1,'#ff936000');R(0,0,w,h,halo)
  disk(cx,cy,radius,'#fff1ad');disk(cx,cy-2,radius-2,'#fff7c6')
  for(let i=0;i<w/8;i++){
   const x=rnd()*w,y=cy*(.55+rnd()*.61),size=4+rnd()*25
   if(Math.abs(cx-x)<radius*.83)continue
   for(let j=0;j<5;j++)R(x+rnd()*size,y-j,size*(1-j/6),1,'#ffddaa77')
   R(x-7,y+2,size,1,'#ffda9b')
  }
  for(const [layer,color] of ['#ae7382','#775e80','#424f70','#254763'].entries()){
   for(let x=0;x<w;x++){
    const d=Math.abs(x-cx),u=x+layer*45
    const edge=Math.min(1,d/(radius*1.8))
    const peak=Math.abs(Math.sin(u*.033)+.25*Math.sin(u*.087)+.1*Math.sin(u*.164))
    const y=horizon-((3-layer)*.16+edge*(.48+peak*.49)-layer*.055)*radius+rnd()*1.8
    R(x,y,1,h,color)
    if(layer===0&&peak>1)R(x,y,1,(peak-1)*radius*.5,'#ffd1a0')
    if(layer===3&&x%2===0)R(x,y-rnd()*4,1,5,color)
   }
  }
  const pine=(x,y,k,c)=>{
   R(x-k*.04,y-k,k*.08+1,k,c)
   for(let j=0;j<k*.88;j++){
    const a=Math.round(j*.22*(.68+(j%Math.max(2,Math.floor(k*.17)))/k*1.9))
    R(x-a,y-k+j,2*a+1,1,c)
   }
  }
  for(let x=0;x<w;x+=3)pine(x,horizon+4,5+rnd()*13,'#1e4356')
  R(0,horizon,w,h,'#315a70')
  for(let i=0;i<w*2;i++)R(rnd()*w,horizon+rnd()*h*.22,2+rnd()*10,1,'#69918e')
  for(let i=0;i<60;i++)R(cx+(rnd()-.6)*radius,horizon+rnd()*radius,2+rnd()*11,1,'#ffd18d')
  for(let side of [-1,1]){
   for(let j=0;j<7;j++){
    const x=cx+side*(radius*1.25+j*17),y=horizon+4+Math.round(rnd()*5)
    R(x-7,y-10,14,11,'#243955');R(x-5,y-8,4,3,'#ffcf78');R(x+2,y-7,2,4,'#ffad6c')
    for(let a=0;a<6;a++)R(x-5-a,y-15+a,10+2*a,1,a<2?'#fa9964':'#823f54')
   }
  }
  for(let i=0;i<w/5;i++){
   const x=rnd()*w,k=Math.abs(x-cx)/radius
   if(k>1.32)pine(x,horizon+12+rnd()*11,10+rnd()*28*Math.min(k/2,2),'#133043')
  }
  if(banner)return
  R(0,base+12,w,h,'#0a2131')
  for(let x=0;x<w;x++){
   const d=Math.abs(x-cx)/radius,y=base+Math.max(0,d-.5)*7+Math.floor(rnd()*2)
   R(x,y,1,h,'#0a2131')
   R(x,y-rnd()*3,1,4+rnd()*4,'#286155')
   R(x,y-rnd()*3,1,1+rnd()*2,'#92b964')
   if(d>.74&&rnd()>.54){
    const hh=3+rnd()*7
    R(x,y-hh,1,hh,'#4d9873');R(x-1,y-hh,3,2,rnd()>.5?'#ffac74':'#ffe896')
   }
  }
  for(let j=0;j<46;j++){
   const x=rnd()*w,y=base+(rnd()-.46)*radius
   if(Math.abs(cx-x)>radius*.8){R(x-1,y-1,3,3,'#ffce6333');R(x,y,1,1,'#fff897')}
  }
 }
 function silhouette(){
  if(!atlas.naturalWidth||!title.classList.contains('on'))return
  const canvas=$('tS'),g=canvas.getContext('2d'),id=Math.floor(Math.random()*D.length)
  const [x,y,r,b]=battleBounds[0][id],w=r-x,h=b-y,s=118/Math.max(w,h)
  g.clearRect(0,0,128,128);g.imageSmoothingEnabled=false
  g.drawImage(atlas,id%20*64+x,Math.floor(id/20)*64+y,w,h,(128-w*s)/2,128-h*s,w*s,h*s)
  if(!reducedFX())canvas.animate([{opacity:.12},{opacity:1}],340)
 }
 atlas.onload=silhouette
 const observer=new ResizeObserver(entries=>{for(const {target} of entries)landscape(target,target.id==='ridge58')})
 observer.observe($('dawn58'));observer.observe($('ridge58'))
 function start(){
  const entry=(icon,text,fn)=>({h:glyph46(icon)+'<span>'+text+'</span>',fn})
  menu($('tm'),[entry('play',advSave?'Continuar aventura':'Nueva aventura',enterAdventure),
   entry('save','Partidas',openAdventureSlots),entry('gear','Ajustes',()=>cfg()),entry('exit','Salir',quit)],{back:quit})
  $('last58').textContent=advSave?advSave.avatar.name+'  ·  Nivel '+playerRank()+'  ·  Día '+(1+Math.floor((advSave.worldMs||0)/3600000)):''
  silhouette();clearInterval(tmr)
  if(!reducedFX())tmr=setInterval(silhouette,4200)
 }
 function pause(){
  const xp=(advSave.playerXP||0)%100,tiles=Math.ceil(advSave.stepsToLoot)
  $('trainer58').textContent=advSave.avatar.name
  $('rank58').textContent='Nivel '+playerRank()
  $('xp58').value=xp;$('xpText58').textContent=xp+' / 100 EXP'
  $('cash58').textContent='$'+advSave.money.toLocaleString('es-ES')
  $('loot58').textContent=tiles+(tiles===1?' casilla':' casillas')
  $('date58').textContent=AlbaCycle.caption()
  const g=$('face58').getContext('2d')
  g.clearRect(0,0,40,40);person(g,advSave.avatar,20,37,0,0,1.1)
 }
 return {start,pause}
})()
toTitle()
