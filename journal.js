// El diario pertenece a la partida. No se deducen lugares de captura de una Pokédex antigua.
const AlbaJournal=(()=>{
 const empty=()=>({distance:0,phases:0,seen:[],caught:[]})
 function load(raw){
  const data={atlas:raw?.atlas===true,tracking:raw?.tracking===true,claimed:[],areas:{}}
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
  if(Array.isArray(raw?.claimed))data.claimed=[...new Set(raw.claimed.filter(key=>['start','routes','ruins',...trips.map(t=>t.id)].includes(key)))]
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
  const a=area(id)
  a.phases|=1<<AlbaCycle.index()
  a.distance=Math.min(100,a.distance+distance)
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
   ['ruins','Guardianes de las ruinas',1200,[
    ['Derrota a dos guardianes',advSave.ruinFlags?.filter(key=>/^g\d+$/.test(key)).length||0,2]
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
 function open(selected){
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
   return box
  }
  for(const q of quests())missions.append(mission(q))
  const picker=actNode('select'),detail=actNode('div')
  picker.setAttribute('aria-label','Bioma de investigación')
  for(const t of trips)picker.add(new Option(t.name+' · '+(areas[t.id]?level(areas[t.id])+'/4':'Sin visitar'),t.id))
  picker.value=selected||Object.keys(areas)[0]||'brush'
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
  body.append(missions,research)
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
 filters.append(search,type,state,biome)
 const list=actNode('div','list68')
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
   const clear=actButton('Quitar filtros',()=>{for(const el of filters.children)el.value='';render();search.focus()})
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
