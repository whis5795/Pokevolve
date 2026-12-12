// Sparse boxes keep empty slots in place across saves.
const AlbaPC=(()=>{
 const count=30,size=64
 function init(save){
  save.boxes??=Array.from({length:count},()=>[])
  if(!Number.isInteger(save.boxIndex)||save.boxIndex<0||save.boxIndex>=count)save.boxIndex=0
 }
 function valid(boxes,validMon){
  return boxes==null||Array.isArray(boxes)&&boxes.length===count&&boxes.every(b=>
   Array.isArray(b)&&b.length<=size&&b.every(m=>m==null||validMon(m)&&(!m.held||Object.hasOwn(HELD_DATA,m.held))))
 }
 function vacancy(save=advSave){
  init(save)
  for(let i=0;i<count;i++){
   const box=(save.boxIndex+i)%count
   for(let j=0;j<size;j++)if(!save.boxes[box][j])return {box,j}
  }
  return null
 }
 const available=()=>advSave.party.length<6||!!vacancy()
 function receive(mon){
  if(advSave.party.length<6){advSave.party.push(mon);return 'Equipo'}
  const {box,j}=vacancy()
  advSave.boxes[box][j]=mon
  return 'Caja '+(box+1)+' · Casilla '+(j+1)
 }
 const panel=document.createElement('dialog')
 panel.id='pc57';panel.className='alba57';panel.setAttribute('aria-label','PC de Villa Alba')
 document.body.append(panel)
 let moving=null,refresh
 function open(done){
  init(advSave);moving=null;refresh=done
  panel.innerHTML=`<header><div><small>CENTRO POKÉMON</small><h2>PC de Villa Alba</h2></div><button id="pcExit57">Salir ✕</button></header>
  <div class="storage57"><main>
   <nav><button aria-label="Caja anterior" id="prev57">◀</button><select aria-label="Caja actual" id="box57"></select><button aria-label="Caja siguiente" id="next57">▶</button></nav>
   <div id="cells57"></div></main>
   <aside><b id="pcTeamTitle57"></b><div id="pcTeam57"></div><p id="pcNote57" role="status"></p><button id="cancelMove57" hidden>Cancelar movimiento</button></aside>
  </div><div id="sheet57" hidden></div>`
  $('pcExit57').onclick=()=>panel.close()
  panel.onclose=()=>{refresh();refreshQuickItems()}
  panel.oncancel=e=>{
   if(!$('sheet57').hidden||moving){e.preventDefault();moving=null;render()}
  }
  function change(index){
   const old=advSave.boxIndex
   advSave.boxIndex=(index+count)%count
   if(!persistAdventure()){advSave.boxIndex=old;return render('No se pudo guardar la caja.')}
   render()
  }
  $('prev57').onclick=()=>change(advSave.boxIndex-1)
  $('next57').onclick=()=>change(advSave.boxIndex+1)
  $('box57').onchange=e=>change(+e.target.value)
  $('cancelMove57').onclick=()=>{moving=null;render()}
  render();panel.showModal()
 }
 const portrait=r=>r.shiny?shinyMini(r.id):mini(r.id,0,0)
 const label=r=>(r.shiny?'✦ ':'')+storyLabel(r)+' · Nv. '+r.lv
 function render(note=''){
  const {boxes,party,boxIndex}=advSave
  $('sheet57').hidden=true;panel.querySelector('.storage57').inert=false
  $('box57').replaceChildren(...boxes.map((b,i)=>new Option('Caja '+(i+1)+' · '+b.filter(Boolean).length+'/64',i)))
  $('box57').value=boxIndex
  $('cells57').replaceChildren(...Array.from({length:size},(_,j)=>{
   const r=boxes[boxIndex][j],btn=actButton('',()=>select(boxIndex,j),'slot57')
   btn.setAttribute('aria-label','Casilla '+(j+1)+(r?' · '+label(r):' vacía'))
   btn.title=btn.getAttribute('aria-label')
   btn.innerHTML=r?portrait(r)+(r.held?'<i>◆</i>':'')+(r.shiny?'<em>✦</em>':''):''
   if(r)btn.classList.add('filled57')
   if(r&&moving?.mon===r)btn.classList.add('chosen57')
   return btn
  }))
  $('pcTeamTitle57').textContent='Equipo · '+party.length+'/6'
  $('pcTeam57').replaceChildren(...party.map((r,i)=>{
   const b=actButton('',()=>select(-1,i),'slot57')
   b.innerHTML=portrait(r)+'<span>'+packEsc(storyLabel(r))+'<small>Nv. '+r.lv+'</small></span>'
   b.setAttribute('aria-label',label(r));b.title=label(r)
   if(moving?.mon===r)b.classList.add('chosen57')
   return b
  }))
  $('cancelMove57').hidden=!moving
  $('pcNote57').textContent=note||(moving?'Elige destino para '+storyLabel(moving.mon)+'. Puedes cambiar de caja.':'Toca un Pokémon para organizarlo. Las capturas y crías van a esta caja si el equipo está lleno.')
 }
 const list=box=>box<0?advSave.party:advSave.boxes[box]
 function commit(change,note){
  const before=structuredClone({party:advSave.party,boxes:advSave.boxes,bag:advSave.bag})
  change();moving=null
  const ok=advSave.party.some(r=>makeStoryMon(r).hp>0)
  if(!ok||!persistAdventure()){
   Object.assign(advSave,before)
   return render(ok?'Sin espacio para guardar. No se aplicó el cambio.':'Mantén al menos un Pokémon capaz de combatir.')
  }
  albaSound.cue('door');render(note)
 }
 function select(box,j){
  const source=list(box),r=source[j]
  if(moving){
   const {from,index,mon}=moving,origin=list(from)
   if(from===box&&index===j){moving=null;return render()}
   return commit(()=>{
    if(r)origin[index]=r
    else if(from<0)origin.splice(index,1)
    else origin[index]=null
    source[j]=mon
   },r?'Cambio realizado.':'Guardado en la caja '+(box+1)+'.')
  }
  if(!r)return render('Selecciona primero un Pokémon del equipo o de una caja.')
  const sheet=$('sheet57'),card=actNode('section','card57','')
  sheet.replaceChildren(card);sheet.hidden=false;panel.querySelector('.storage57').inert=true
  const head=actNode('div','head57','')
  head.innerHTML='<div class="slot57">'+portrait(r)+'</div><div><b>'+packEsc(label(r))+'</b><small>'+packEsc(HELD_DATA[r.held]?.n||'Sin objeto')+'</small></div>'
  const title=actNode('p','',storyMoveNames(r).join(' · ')),actions=actNode('div','options57','')
  const back=actButton('Volver',()=>render(),'back57')
  card.append(head,title,actions,back);back.focus()
  function option(name,fn,disabled=false){
   const b=actButton(name,fn,'');b.disabled=disabled;actions.append(b);return b
  }
  function sub(text){
   title.textContent=text;actions.replaceChildren()
   back.onclick=()=>select(box,j)
  }
  function recover(){
   if(r.held){advSave.bag[r.held]=(advSave.bag[r.held]||0)+1;delete r.held}
  }
  const packed=r.held&&advSave.bag[r.held]>=999
  if(box<0){
   option('Depositar',()=>{moving={from:box,index:j,mon:r};render()})
  }else{
   option('Retirar',()=>commit(()=>{source[j]=null;advSave.party.push(r)},'Se unió a tu equipo.'),advSave.party.length>=6)
   option('Cambiar con el equipo',()=>{
    sub('Elige a quién enviar a la caja.')
    advSave.party.forEach((m,i)=>option(label(m),()=>commit(()=>{source[j]=m;advSave.party[i]=r},'Cambio realizado.')))
   })
   option('Mover de casilla',()=>{moving={from:box,index:j,mon:r};render()})
  }
  option('Dar objeto',()=>{
   const items=Object.keys(HELD_DATA).filter(k=>advSave.bag[k]>0&&k!==r.held)
   sub(items.length?'Elige un objeto de la mochila.':'No hay otros objetos equipables en la mochila.')
   for(const k of items){
    const b=option(STORY_ITEMS[k].n,()=>commit(()=>{recover();advSave.bag[k]--;r.held=k},'Objeto equipado.'))
    b.insertAdjacentHTML('afterbegin',itemIconArt(k))
   }
  },packed)
  option('Quitar objeto',()=>commit(recover,'Objeto devuelto a la mochila.'),!r.held||packed)
  option(r.protected?'Quitar protección':'Proteger',()=>commit(()=>{r.protected=!r.protected},'Protección actualizada.'))
  if(box>=0)option('Liberar',()=>{
   sub('¿Liberar a '+storyLabel(r)+' para siempre? Esta acción no se puede deshacer.')
   option('Cancelar',()=>render())
   option('Sí, liberar',()=>commit(()=>{recover();source[j]=null},'Pokémon liberado.')).className='warn57'
  },r.protected||packed).className='warn57'
  if(packed)title.textContent='La mochila está llena para este objeto.'
 }
 return {init,valid,available,receive,open}
})()
