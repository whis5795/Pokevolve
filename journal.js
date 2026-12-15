// El diario pertenece a la partida. No se deducen lugares de captura de una Pokédex antigua.
const AlbaJournal=(()=>{
 const empty=()=>({distance:0,phases:0,seen:[],caught:[]})
 function load(raw){
  const data={atlas:raw?.atlas===true,tracking:raw?.tracking===true,claimed:[],areas:{}}
  const camp=raw?.camp
  if(camp&&[camp.x,camp.y].every(n=>Number.isInteger(n)&&Math.abs(n)<20480)){
   data.camp={x:camp.x,y:camp.y,k:'camp'}
  }
  if(Number.isSafeInteger(raw?.restDay)&&raw.restDay>=0)data.restDay=raw.restDay
  data.together=Number.isFinite(raw?.together)?Math.max(0,Math.min(100,raw.together)):0
  data.skies=Array.isArray(raw?.skies)?[...new Set(raw.skies.filter(s=>['Lluvia','Nieve','Arena','Bruma','Despejado','Erupción','Tormenta eléctrica','Inundación','Eclipse'].includes(s)))]:[]
  for(const {id} of trips){
   const a=raw?.areas?.[id]
   if(!a||typeof a!=='object')continue
   const caught=dex36Valid(a.caught)
   data.areas[id]={
    distance:Number.isFinite(a.distance)?Math.max(0,Math.min(100,a.distance)):0,
    phases:Number.isInteger(a.phases)?a.phases&15:0,
    seen:dex36Valid([...dex36Valid(a.seen),...caught]),caught
   }
  }
  if(Array.isArray(raw?.claimed))data.claimed=[...new Set(raw.claimed.filter(key=>['start','routes','ruins','skies','group',...trips.map(t=>t.id)].includes(key)))]
  return data
 }
 const book=()=>adventureFeatures().journal??=load()
 const area=id=>book().areas[id]??=empty()
 const count=a=>[1,2,4,8].filter(bit=>a.phases&bit).length
 function tasks(a=empty()){
  return [
   ['Recorre 100 casillas',Math.floor(a.distance),100],
   ['Explora en dos franjas del día',count(a),2],
   ['Observa tres especies en combate',a.seen.length,3],
   ['Captura una especie',a.caught.length,1]
  ]
 }
 const level=a=>tasks(a).filter(([,n,total])=>n>=total).length
 function visit(id,distance=0){
  const fresh=!book().areas[id]
  const a=area(id),before=a.phases
  a.phases|=1<<AlbaCycle.index()
  a.distance=Math.min(100,a.distance+distance)
  if(fresh)guide()
  return fresh||a.phases!==before
 }
 function register(id,species,caught=false){
  if(!trips.some(t=>t.id===id)||!Number.isInteger(species)||!D[species-1])return
  const a=area(id)
  if(!a.seen.includes(species))a.seen.push(species)
  if(caught&&!a.caught.includes(species))a.caught.push(species)
 }
 function quests(){
  const data=book(),areas=Object.values(data.areas)
  return [
   ['start','Primeros pasos',300,[
    ['Abre el Atlas con el minimapa',+data.atlas,1],
    ['Sal de Villa Alba hacia el Prado inicial',+!!data.areas.brush,1],
    ['Observa una especie en un combate salvaje',+areas.some(a=>a.seen.length),1]
   ]],
   ['routes','Rutas del valle',600,[
    ['Explora tres biomas',areas.length,3],
    ['Visita otro pueblo',+(advSave.visited?.some(n=>n!==0)??false),1]
   ]],
   ['skies','Cielos de Alba',400,[
    ['Observa tres climas fuera de los pueblos',data.skies.length,3]
   ]],
   ['group','Expedición en compañía',500,[
    ['Recorre 100 casillas fuera de un pueblo a menos de 8 casillas de otro jugador',Math.floor(data.together),100]
   ]],
   ['ruins','Guardianes de las ruinas',1200,[
    ['Derrota o captura a dos guardianes',advSave.ruinFlags?.filter(key=>/^g\d+$/.test(key)).length||0,2]
   ]]
  ]
 }
 function guide(){
  const data=book(),button=$('quest68')
  button.hidden=!data.tracking||data.claimed.includes('start')
  if(button.hidden)return
  const steps=quests()[0][3],next=steps.findIndex(([,n])=>!n)
  const messages=['Abre el minimapa','Sal al prado por la puerta sur','Acércate a un salvaje e interactúa']
  button.textContent=next<0?'✓ Diario · Recoge tu recompensa':'Diario · '+(next+1)+'/3 · '+messages[next]
 }
 function campCard(){
  const box=actNode('section','research68')
  function update(note=''){
   const data=book(),camp=data.camp
   const {site,distance,unsafe,day}=valley.campInfo()
   box.replaceChildren(actNode('h3','','Campamento personal'))
   const status=actNode('small','',note)
   status.setAttribute('role','status')
   if(!camp){
    box.append(actNode('p','','Usa Corte en los árboles silvestres para reunir madera. La tienda permite descansar una vez al día.'))
    const build=actButton('Montar tienda · 3 de madera',()=>{
     if(!site||unsafe||advSave.bag.wood<3||data.camp)return
     data.camp=site
     advSave.bag.wood-=3
     if(!persistAdventure()){
      advSave.bag.wood+=3;delete data.camp
      return update('No se pudo guardar el campamento.')
     }
     update('Tienda instalada. La encontrarás en el Atlas.')
    })
    build.disabled=!site||unsafe||advSave.bag.wood<3
    box.append(build,actNode('small','','Madera disponible · '+advSave.bag.wood))
    if(!site)box.append(actNode('small','','Busca terreno seco y libre fuera de pueblos y ruinas.'))
   }else{
    box.append(actNode('p','','Tienda a '+Math.ceil(distance)+' casillas · '+camp.x+', '+(-camp.y)))
    const rest=actButton(data.restDay===day?'Ya descansaste hoy':'Descansar y recuperar al equipo',()=>{
     if(data.restDay===day||unsafe||distance>2.5)return
     data.restDay=day
     advSave.trainerHP=100;advSave.stamina=100
     healStoryTeam()
     update('El equipo y el entrenador han recuperado sus fuerzas.')
    })
    rest.disabled=unsafe||distance>2.5||data.restDay===day
    const move=actButton('Recoger tienda y recuperar 3 de madera',()=>{
     if(unsafe||distance>2.5||!data.camp||advSave.bag.wood>996)return
     advSave.bag.wood+=3;delete data.camp
     if(!persistAdventure()){
      advSave.bag.wood-=3;data.camp=camp
      return update('No se pudo guardar el cambio.')
     }
     update('Tienda recogida.')
    })
    move.disabled=unsafe||distance>2.5||advSave.bag.wood>996
    box.append(rest,move,actButton('Localizar tienda',()=>{tripMenu();valley.locateCamp()}))
    if(distance>2.5)box.append(actNode('small','','Vuelve a la tienda para descansar o recogerla.'))
    else if(advSave.bag.wood>996)box.append(actNode('small','','Haz sitio para tres unidades de madera.'))
   }
   if(unsafe)box.append(actNode('small','','Espera a que termine la persecución.'))
   box.append(status)
  }
  update()
  return box
 }
 function open(selected,focusCamp=false){
  const data=book(),areas=data.areas
  const body=subpage('DIARIO DE CAMPO',Object.keys(areas).length+' de '+trips.length+' biomas visitados')
  body.className='field68'
  const missions=actNode('div','missions68'),research=actNode('section','research68')
  const toggle=actButton('',()=>{
   data.tracking=!data.tracking
   persistAdventure();guide();label()
  })
  function label(){
   toggle.textContent=data.tracking?'Ocultar guía':'Mostrar guía'
   toggle.setAttribute('aria-pressed',String(data.tracking))
  }
  label()
  const title=actNode('div','line68')
  title.append(actNode('h3','','Misiones'))
  if(!data.claimed.includes('start'))title.append(toggle)
  missions.append(title)
  function mission([key,name,amount,steps]){
   const box=actNode('section','entry68'),head=actNode('div','line68')
   head.append(actNode('strong','',name),actNode('small','',data.claimed.includes(key)?'✓ Cobrada':amount+' ₽'))
   box.append(head)
   for(const [text,value,max] of steps){
    const row=actNode('div','task68'+(value>=max?' done68':''))
    row.append(actNode('span','',value>=max?'✓':'○'),actNode('span','',text))
    if(max>1)row.append(actNode('small','',Math.min(value,max)+'/'+max))
    box.append(row)
   }
   if(!data.claimed.includes(key)&&steps.every(([,n,max])=>n>=max)){
    const claim=actButton('Cobrar '+amount+' ₽',()=>{
     if(data.claimed.includes(key))return
     data.claimed.push(key);advSave.money+=amount
     if(!persistAdventure()){
      data.claimed.pop();advSave.money-=amount
      $('details44').textContent='No se pudo guardar. Libera espacio y vuelve a intentarlo.'
      return
     }
     $('coins44').textContent=moneyLabel()
     guide();box.replaceWith(mission([key,name,amount,steps]))
     $('details44').textContent='Recompensa guardada · +'+amount+' ₽'
    },'claim68')
    box.append(claim)
   }
   if(key==='skies')box.append(actNode('small','',data.skies.join(' · ')||'Sal de Villa Alba para iniciar el registro.'))
   return box
  }
  for(const q of quests()){
   const entry=mission(q)
   missions.append(entry)
  }
  const picker=actNode('select'),detail=actNode('div')
  picker.setAttribute('aria-label','Bioma de investigación')
  for(const t of trips)picker.add(new Option(t.name+' · '+(areas[t.id]?level(areas[t.id])+'/4':'Sin visitar'),t.id))
  picker.value=selected||valley.currentArea()||Object.keys(areas)[0]||'brush'
  function display(){
   const id=picker.value,t=trips.find(t=>t.id===id),a=areas[id]
   const meter=actNode('progress')
   meter.max=4;meter.value=level(a);meter.setAttribute('aria-label','Investigación de '+t.name)
   const phases=['Mañana','Día','Tarde','Noche'].filter((_,i)=>a?.phases&(1<<i))
   detail.replaceChildren(meter,actNode('small','',a?'Visitas · '+(phases.join(' · ')||'Encuentro registrado'):'Aún por explorar'),
    mission([id,'Investigación · '+level(a)+'/4',500,tasks(a)]))
   if(a?.seen.length){
    detail.append(actNode('h4','','Encuentros en '+t.name))
    const list=actNode('div','tags68')
    for(const n of a.seen)list.append(actNode('span','',D[n-1][0]+(a.caught.includes(n)?' ✓':'')))
    detail.append(list,actNode('small','','✓ Captura en este bioma'))
   }
  }
  picker.onchange=display;display()
  research.append(actNode('h3','','Investigación por bioma'),picker,detail,
   actButton('Consultar Pokédex',()=>openDex()),actButton('Ver en el Atlas',()=>{tripMenu();valley.highlight(picker.value)}))
  const column=actNode('div','missions68')
  const camp=campCard()
  column.append(research,camp)
  body.append(missions,column)
  if(focusCamp)camp.scrollIntoView({block:'center'})
  else if(selected)research.scrollIntoView({block:'start'})
 }
 return {load,open,visit,register,book,guide,level}
})()

// Las fichas se basan en avistamientos del jugador y en las reglas reales de evolución.
function openDex(){
 dex36Sync()
 const ids=[...advSave.seenSpecies].sort((a,b)=>a-b)
 const captured=new Set(advSave.caughtSpecies),areas=AlbaJournal.book().areas
 const body=subpage('POKÉDEX','')
 body.className='field68 catalog68'
 const filters=actNode('div','filters68'),cards=actNode('div','dex44')
 const detail=actNode('section','research68')
 const search=actNode('input')
 search.type='search';search.placeholder='Buscar por nombre'
 search.setAttribute('aria-label',search.placeholder)
 const types=id=>D[id-1].slice(1,3).filter(Boolean)
 const typeName=key=>TYPE_LABELS[key]||TN[key]||key
 const select=(label,options)=>{
  const node=actNode('select')
  node.setAttribute('aria-label',label)
  node.add(new Option(label,''))
  for(const [id,name] of options)node.add(new Option(name,id))
  return node
 }
 const type=select('Todos los tipos',[...new Set(ids.flatMap(types))].map(k=>[k,typeName(k)]).sort((a,b)=>a[1].localeCompare(b[1],'es')))
 const state=select('Todos los estados',[['caught','Capturados'],['seen','Sin capturar']])
 const biome=select('Todos los biomas',trips.filter(t=>areas[t.id]?.seen.length).map(t=>[t.id,t.name]))
 const rows=actNode('select')
 rows.setAttribute('aria-label','Filas visibles de la Pokédex')
 for(let n=1;n<=5;n++)rows.add(new Option(n+' '+(n===1?'fila':'filas'),n))
 let pref
 try{pref=localStorage.getItem('dexRows73')}catch{}
 rows.value=/^[1-5]$/.test(pref)?pref:'3'
 filters.append(search,type,state,biome,rows)
 const list=actNode('div','list68')
 function resize73(){
  list.style.maxHeight=(Number(rows.value)*168-8)+'px'
  list.style.overflowY='auto';list.style.touchAction='pan-y'
  cards.style.gridAutoRows='160px';cards.style.rowGap='8px'
 }
 rows.onchange=()=>{resize73();try{localStorage.setItem('dexRows73',rows.value)}catch{}}
 resize73()
 list.append(cards)
 body.append(filters,detail,list)
 let active
 function showEntry(id){
  active=id
  for(const card of cards.children)card.setAttribute('aria-pressed',String(card.value===String(id)))
  const seen=trips.filter(t=>areas[t.id]?.seen.includes(id))
  const title=actNode('div','line68')
  title.append(actNode('h3','',D[id-1][0]),actNode('small','',captured.has(id)?'✓ Capturado':'Visto'))
  const labels=actNode('div','tags68')
  for(const k of types(id))labels.append(actNode('span','',typeName(k)))
  detail.replaceChildren(title,labels,actNode('h4','','Línea evolutiva'))
  const prev=wildParents.get(id)
  if(prev)detail.append(actNode('small','','Procede de '+evolutionName(prev)))
  for(const [to,rule] of EVO_LINKS[id]||[]){
   const need=typeof rule==='number'?'Nivel '+rule:STONE_DATA[rule]?.n||'Piedra'
   detail.append(actNode('div','evo68','→ '+evolutionName(to)+' · '+need))
  }
  if(!EVO_LINKS[id]?.length)detail.append(actNode('small','','Sin más evoluciones'))
  detail.append(actNode('h4','','Hábitats observados'))
  for(const t of seen){
   const here=areas[t.id].caught.includes(id)
   detail.append(actButton(t.name+(here?' · Captura':' · Avistamiento')+' →',()=>AlbaJournal.open(t.id)))
  }
  if(!seen.length)detail.append(actNode('small','','Sin ubicación registrada. Los encuentros salvajes se anotan en el diario.'))
  detail.append(actButton('Abrir diario de campo',()=>AlbaJournal.open()))
 }
 const clean=str=>str.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
 function render(){
  const q=clean(search.value)
  const matches=ids.filter(id=>clean(D[id-1][0]).includes(q)&&
   (!type.value||types(id).includes(type.value))&&
   (!state.value||captured.has(id)===(state.value==='caught'))&&
   (!biome.value||areas[biome.value].seen.includes(id)))
  $('details44').textContent=matches.length+' de '+ids.length+' especies vistas · '+captured.size+' capturadas en total'
  cards.replaceChildren()
  detail.hidden=!matches.length
  if(!matches.length){
   const clear=actButton('Quitar filtros',()=>{for(const el of filters.children)if(el!==rows)el.value='';render();search.focus()})
   cards.append(actNode('p','','Sin coincidencias.'),clear)
   return
  }
  for(const id of matches){
   const card=actButton('',()=>{
    showEntry(id)
    if(matchMedia('(max-width:700px)').matches)detail.scrollIntoView({block:'nearest'})
   })
   card.value=id
   const art=actNode('div','sp')
   spr(art,id,false,1)
   card.append(art,actNode('strong','',D[id-1][0]),actNode('small','',types(id).map(typeName).join(' · ')),actNode('small','',captured.has(id)?'✓ Capturado':'Visto'))
   cards.append(card)
  }
  showEntry(matches.includes(active)?active:matches[0])
 }
 filters.addEventListener('input',render)
 render()
}

// Volver mediante teclado conserva el mismo recorrido que el botón de la pantalla.
addEventListener('keydown',event=>{
 if(event.key!=='Escape'||!$('expedition').classList.contains('on'))return
 if(event.target?.matches?.('input,select')){event.target.blur();return}
 event.preventDefault();event.stopImmediatePropagation()
 tripMenu()
})
