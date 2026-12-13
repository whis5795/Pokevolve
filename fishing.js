// Timings use active seconds. One session belongs to one local fishing dialog.
const Fishing=(()=>{
 const modes=[
  ['Sigue al pez','Mantén para subir la franja verde y suelta para bajarla. Cubre al pez para llenar el medidor.','Subir ↑'],
  ['¡Pica!','Espera a que se hunda la boya y pulsa al ver ¡YA! Tres aciertos y el pez es tuyo.','Tirar'],
  ['Lance preciso','Mantén para cargar la fuerza. Suelta cuando la punta de la flecha esté en el tramo verde. Acierta tres veces.','Cargar'],
  ['Cuida el sedal','Mantén para recoger cuando el pez esté tranquilo. Suelta al ver el aviso amarillo. Si tira con el sedal tenso, pierdes avance.','Recoger'],
  ['Al compás','Toca cuando cada burbuja cruce el centro del aro. Acierta cinco veces.','Tocar'],
  ['Entre rocas','Mantén para subir el anzuelo y suelta para bajar. Pasa por cuatro huecos sin tocar las rocas.','Subir ↑'],
  ['Memoria de olas','Observa la serie de flechas. Cuando desaparezca, repítela en orden. Completa dos series.','←','→'],
  ['Cambio de rumbo','Pulsa hacia donde mira el pez. Espera a que vuelva a nadar antes de marcar la siguiente dirección.','←','→'],
  ['Cerco de agua','El aro blanco se cierra. Pulsa cuando coincida con la corona verde que rodea al pez. Acierta tres veces.','Cerrar'],
  ['Carrete manual','Alterna izquierda y derecha para girar el carrete. Mantén el ritmo para que no se desenrolle.','←','→'],
  ['Contracorriente','Usa los dos botones para dirigir el anzuelo. Mantenlo bajo el pez mientras la corriente cambia.','←','→']
 ]
 const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
 const pick=list=>list[Math.floor(Math.random()*list.length)]
 let previous=-1
 function drawCatch(sea,bag){
  const keys=Object.keys(FISH_DATA).filter(k=>FISH_DATA[k].sea===sea&&!(bag[k]>=999))
  return pick(keys.flatMap(k=>Array(6-FISH_DATA[k].rank).fill(k)))
 }
 function game(key,mode){
  const info=FISH_DATA[key],d=(info.rank-1)/4
  const s={mode,d,t:0,left:24,score:0,miss:0,held:-1,fish:.5,pos:.5,v:0,phase:0,round:0,
   goal:[1,3,3,1,5,4,2,6,3,14,1][mode],note:'',next:0,target:.5,side:0,pattern:[],index:0}
  function reset(){
   s.phase=0;s.round++;s.index=0
   s.target=.25+Math.random()*.5
   s.side=pick([0,1])
   s.wait=.85+Math.random()*1.9
   s.pattern=Array.from({length:3+Math.round(d*2)+(s.score>=1?1:0)},()=>pick([0,1]))
   if(mode===2)s.pos=0
  }
  reset()
  function mark(ok){
   if(ok)s.score++
   else s.miss++
   s.note=ok?'¡Bien!':'Fallaste'
   s.next=s.t+.38
   reset()
  }
  function press(side){
   if(s.held!==-1||s.t<s.next||s.done())return
   s.held=side
   switch(mode){
    case 1:mark(s.phase>=s.wait);break
    case 4:mark(Math.abs(s.pos-.5)<=s.radius);break
    case 6:
     if(s.phase<s.show)break
     if(side!==s.pattern[s.index])mark(false)
     else if(++s.index===s.pattern.length)mark(true)
     break
    case 7:mark(side===s.side);break
    case 8:mark(Math.abs(s.pos-.42)<=s.radius);break
    case 9:
     if(side===s.side){s.score++;s.side=1-side}
     else s.score=Math.max(0,s.score-1)
     break
   }
  }
  function release(side){
   if(s.held!==side)return
   s.held=-1
   if(mode===2&&s.t>=s.next&&!s.done())mark(Math.abs(s.pos-s.target)<=s.radius)
  }
  function step(dt){
   s.t+=dt;s.left-=dt
   if(s.t<s.next)return
   s.phase+=dt
   const p=s.phase,h=s.held>=0,path=info.path,u=s.t*(mode===0 ? .52+.22*d:.8+.66*d),i=Math.floor(u)%path.length
   const k=(1-Math.cos((u%1)*Math.PI))/2
   s.fish=(Number(path[i])*(1-k)+Number(path[(i+1)%path.length])*k)/10
   s.radius=.16-.065*d
   s.note=''
   switch(mode){
    case 0:case 5:
     s.v=clamp(s.v+(h?-2.45:1.85)*dt,-.94,.94)
     s.pos=clamp(s.pos+s.v*dt,.04,.96)
     if(s.pos===.04||s.pos===.96)s.v=0
     if(mode===0)s.score+=dt*(Math.abs(s.pos-s.fish)<=s.radius&&s.engaged ? .215:-.045)
     else{
      s.gate=1-p/(2.5-.67*d)
      if(s.gate<=.2)mark(Math.abs(s.pos-s.target)<s.radius+.045)
     }
     break
    case 1:
     s.note=p>=s.wait?'¡YA!':'Espera…'
     if(p>s.wait+.95-.46*d)mark(false)
     break
    case 2:
     if(h)s.pos+=dt*(.53+.46*d)
     if(s.pos>=1)mark(false)
     break
    case 3:{
     const calm=1.9-.65*d
     s.note=p<calm?'Recoge':p<calm+.55?'¡Suelta!':'¡Tirón!'
     if(h)s.score+=dt*(p<calm ? .19:p<calm+.55?0:-.32)
     if(p>calm+1.4)reset()
     break
    }
    case 4:
     s.pos=p/(1.7-.65*d)
     if(s.pos>.85)mark(false)
     break
    case 6:
     s.show=s.pattern.length*(.65-.2*d)
     s.note=p<s.show?'Memoriza':'Repite · '+s.index+'/'+s.pattern.length
     break
    case 7:
     s.note='¿Hacia dónde nada?'
     if(p>2.1-1.15*d)mark(false)
     break
    case 8:
     s.pos=1-p/(2.3-.86*d)
     if(s.pos<=.1)mark(false)
     break
    case 9:
     s.score-=dt*(.65+1.1*d)
     s.note='Gira el carrete'
     break
    case 10:
     s.pos=clamp(s.pos+dt*((h?s.held?1:-1:0)+(.22+.16*d)*Math.sin(s.t*3)))
     s.score+=dt*(s.engaged&&Math.abs(s.pos-s.fish)<=s.radius ? .22:-.035)
     break
   }
   s.score=clamp(s.score,0,s.goal)
  }
  s.done=()=>s.left<=0||s.miss>=3||s.score>=s.goal
  s.press=side=>{s.engaged=true;press(side)}
  s.release=release;s.step=step;step(0)
  return s
 }
 function render(g,s,img,idle,result){
  const {mode:m,phase:p,pos:x,fish:y,radius:r}=s
  const mint='#82ffd1',cream='#fff5cc',ink='#092f46',gold='#ffcb62'
  const box=(a,b,w,h,color)=>{g.fillStyle=color;g.fillRect(a,b,w,h)}
  function ring(a,b,radius,width,color){
   g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(a,b,radius,0,Math.PI*2);g.stroke()
  }
  function text(t,a,b,color=cream,size=20){
   g.font='900 '+size+'px system-ui';g.textAlign='center';g.fillStyle=color;g.fillText(t,a,b)
  }
  function fish(a,b,size=56,flip=false){
   if(!img.naturalWidth)return
   g.save();g.translate(a,b);if(flip)g.scale(-1,1)
   g.drawImage(img,-size/2,-size/2,size,size);g.restore()
  }
  const hook=(a,b)=>{box(a-1,25,2,b-25,cream);ring(a,b,6,3,gold)}
  g.clearRect(0,0,300,230)
  for(let i=0;i<14;i++)ring(12+(i*73)%280,222-((i*53+s.t*9)%189),1+i%4,1,'#caffff50')
  if(result||idle){
   ring(150,120,68,1,'#acf6ed63');ring(150,120,61,3,'#afffeb89')
   fish(150,120,118)
   text(result||'PREPÁRATE',150,207,cream,13)
   return
  }
  if(s.next>s.t){text(s.note,150,126,s.note==='¡Bien!'?mint:gold,30);return}
  const Y=v=>45+155*v,X=v=>25+250*v
  if(m===0){
   box(90,34,120,178,'#00274275')
   box(90,Y(x-r),120,r*310,'#33ea9b75')
   for(const j of [-r,r])box(90,Y(x+j),120,3,mint)
   fish(150,Y(y),65)
  }else if(m===1){
   const hit=p>=s.wait,b=hit?147:108+Math.sin(p*6)*4
   box(0,109,300,2,'#afffffaa');ring(150,b,14,10,hit?mint:gold)
   box(148,b-34,4,28,cream);fish(X(y),182,52)
   text(s.note,150,72,hit?mint:cream,26)
  }else if(m===2||m===4){
   fish(X(y),83,74)
   box(25,136,250,18,ink)
   if(m===2){
    box(X(s.target-r),136,r*500,18,mint)
    text('▼',X(x),135,gold)
   }else{
    ring(150,145,r*250,4,mint);ring(X(x),145,8,6,cream)
   }
  }else if(m===3){
   hook(150,90+y*80);fish(150,90+y*80,76)
   text(s.note,150,61,s.note==='Recoge'?mint:gold,25)
   box(60,199,180,6,ink);box(60,199,180*p/(3.3-.65*s.d),6,gold)
  }else if(m===5){
   const a=X(s.gate),top=Y(s.target-r-.045),bottom=Y(s.target+r+.045)
   box(a-10,32,20,top-32,ink);box(a-10,bottom,20,222-bottom,ink)
   for(const b of [top,bottom])box(a-12,b,24,3,mint)
   hook(X(.2),Y(x));fish(254,Y(y),45)
  }else if(m===6){
   const show=p<s.show
   text(s.note,150,70,mint)
   s.pattern.forEach((dir,i)=>{
    const a=150+(i-(s.pattern.length-1)/2)*43
    box(a-19,100,38,41,ink)
    text(show?(dir?'→':'←'):i<s.index?'✓':'?',a,129,i<s.index?mint:cream,24)
   })
   fish(X(y),182,50)
  }else if(m===7){
   fish(150+(s.side?1:-1)*(p*44-35),Y(.25+y*.5),109,!!s.side)
  }else if(m===8){
   const a=85+130*y
   ring(a,126,33,r*156,'#49efa889');ring(a,126,Math.max(1,78*x),3,cream);fish(a,126,47)
  }else if(m===9){
   ring(150,120,67,9,ink);ring(150,120,55,3,mint)
   fish(150,120,65)
   text(s.side?'→':'←',s.side?245:55,132,gold,39)
   ring(150+62*Math.cos(s.score*.8),120+62*Math.sin(s.score*.8),7,6,gold)
  }else{
   box(X(y-r),97,r*500,82,'#4dfab76b');box(X(y-r),177,r*500,3,mint)
   fish(X(y),86,65);hook(X(x),164)
  }
 }
 function open(sea,exit,again){
  const key=drawCatch(sea,advSave.bag)
  if(!key){exit();valley.message('No tienes espacio para más peces de esta zona.');return}
  const info=FISH_DATA[key],mode=pick(modes.map((_,i)=>i).filter(i=>i!==previous))
  previous=mode
  const [title,guide,action,right]=modes[mode],s=game(key,mode)
  const g=$('water63').getContext('2d'),img=new Image()
  g.setTransform(2,0,0,2,0,0)
  const svg=itemIconArt(key).match(/<svg.*<\/svg>/)[0].replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" ')
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  let last=0,idle=true,result='',frame=0,stopped=false
  const left=$('reel63'),other=$('right66')
  const set=(id,val)=>{if($(id).textContent!==val)$(id).textContent=val}
  set('habitat66',sea?'MAR ABIERTO':'AGUA DULCE')
  set('grade63','Dificultad '+info.rank+' / 5')
  set('bite63',title);set('guide66',guide)
  set('shortcuts66',right?'Teclado · ← y →':'Teclado · Espacio')
  left.textContent='Empezar';other.hidden=true
  function finish(){
   const won=s.score>=s.goal,full=advSave.bag[key]>=999
   result=!won?'SE ESCAPÓ':full?'SIN ESPACIO':'¡CAPTURADO!'
   if(won&&!full){
    advSave.bag[key]=(advSave.bag[key]||0)+1
    const xp=awardPlayer('fish',3+info.rank*2)
    persistAdventure();albaSound.cue('find')
    set('guide66','Guardado en la mochila · +'+xp+' EXP. '+info.style+'.')
   }else set('guide66',full?'Ya tienes 999 unidades. Vende algunas en la tienda.':info.style+'. Prueba otro lance.')
   set('bite63',info.n);set('shortcuts66','Venta en tienda · '+sellUnit(key)+' ₽')
   left.textContent='Volver a pescar';other.hidden=true
  }
  function paint(){
   const pct=Math.round(100*s.score/s.goal)
   set('timer66',idle?'24 s':result?sellUnit(key)+' ₽':Math.max(0,Math.ceil(s.left))+' s')
   set('pct63',pct+'%')
   set('feedback66',result|| (idle?'Listo para lanzar':s.goal===1?'Progreso':Math.floor(s.score)+' / '+s.goal+' · '+(3-s.miss)+' vidas'))
   $('gain63').value=pct/100
   render(g,s,img,idle,result)
  }
  function loop(now){
   if(stopped)return
   const dt=last&&!document.hidden?clamp((now-last)/1000,0,.05):0
   last=now
   if(!idle&&!result){
    s.step(dt)
    if(s.done())finish()
   }
   paint()
   if(!idle&&!result)frame=requestAnimationFrame(loop)
  }
  function down(side){
   if(stopped)return
   if(result){again();return}
   if(idle){
    idle=false;left.textContent=action;other.hidden=!right
    last=performance.now();frame=requestAnimationFrame(loop);return
   }
   s.press(side)
  }
  function up(side){if(!stopped&&!idle&&!result)s.release(side)}
  for(const [i,button] of [left,other].entries()){
   button.onpointerdown=e=>{
    if(e.button!==0)return
    e.preventDefault();button.setPointerCapture(e.pointerId);down(i)
   }
   button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>up(i)
   button.onclick=e=>{if(!e.detail){down(i);up(i)}}
  }
  const keySide=code=>code==='ArrowRight'&&right?1:0
  img.onload=()=>{if(!stopped)paint()}
  paint()
  return {down:code=>down(keySide(code)),up:code=>up(keySide(code)),stop(){stopped=true;cancelAnimationFrame(frame)}}
 }
 return {open}
})()
