// Ejecutar con node test_frontier.js desde la raíz del proyecto.
const fs=require('node:fs')
const read=path=>fs.readFileSync(path,'utf8')
const html=read('index.html').split('\n')
const declarations=html.filter(x=>/^(const (alphaPools|PURSUERS|wildParents|storyEntry)=|for\(const \[base,links\] of Object.entries\(EVO_LINKS\))/.test(x)).join('\n')
const main=[read('battle.js'),declarations,read('frontier.js'),read('cycle.js'),
 read('friends.js').replace('return {create,recover}','return {create,recover,preview}'),
 read('firebase-arena.js').replace('return {command,maintain,view,joinWild}','return {command,maintain,view,joinWild,offer,resolveTurn}')].join('\n')
const tests=`
function assert(ok,msg){if(!ok)throw Error(msg)}
function rejects(fn){let failed=false;try{fn()}catch{failed=true}assert(failed,'Debía rechazarse')}
let saveOK=true,advSave={party:[storyEntry(1,8)],bag:{ball:3,potion:4},money:300,boxes:[[storyEntry(7,6)]],boxIndex:0,worldMs:0}
const persistAdventure=()=>saveOK,ensurePartyIds=()=>{},refreshQuickItems=()=>{}
const a={frontier:{}},Horizons={data:()=>a}
const stats=[]
for(const [i,map] of Frontier.charts.entries()){
 const {w,h,anchors,encounters}=map
 assert(encounters.length===(i===4?D.length:18),'Cantidad de encuentros '+i+' '+encounters.length)
 for(const storm of [true,false]){
  const seen=new Set(),q=[anchors[0]]
  for(const [x,y] of q){
   if(![1,2].includes(Frontier.terrain(i,x,y,storm))||seen.has(x+y*w))continue
   seen.add(x+y*w)
   q.push([x-1,y],[x+1,y],[x,y+1],[x,y-1])
  }
  assert([...anchors,...encounters].every(([x,y])=>seen.has(x+w*y)),'Ruta inaccesible '+i)
 }
 if(i<4)assert(Frontier.eventSpecies(i,1,2)>0,'Faltan visitantes '+i)
 stats.push([w,h,encounters.length])
}
const s=advSave,party=s.party,boxes=s.boxes
saveOK=false
assert(!Frontier.travel(a,s,'r1',7)&&s.party===party&&!a.frontier.active,'Revertir viaje')
saveOK=true
for(let i=0;i<5;i++){
 const id='r'+i
 assert(Frontier.travel(a,s,id,i+1),'Entrar')
 assert(s.party!==party&&s.boxes!==boxes,'Separación')
 s.party.push(storyEntry(i+7,4))
 assert(!Frontier.travel(a,s,'r'+(i+1),1),'Cambio anidado')
 Frontier.dock(a,s)
 assert(s.party===party&&s.boxes===boxes,'Regreso')
 Frontier.travel(a,s,id,1)
 assert(s.party[1].id===i+7,'Equipo regional')
 Frontier.dock(a,s)
}
const baby=Frontier.inherit(storyEntry(3,12),storyEntry(4,10))
assert(baby.lineage.gen===2&&baby.lineage.stats.length===5&&makeStoryMon(baby).hp>0,'Herencia')
const api=firebaseArena({},{})
const one={cash:0,item:'ball',count:2,extra:[['potion',3]]}
const two={cash:20,item:'potion',count:1}
const next=Friends.preview(api.offer(one),api.offer(two))
assert(next.bag.ball===1&&next.bag.potion===2&&next.money===320&&s.bag.ball===3,'Intercambio')
for(const extra of [[['ball',1]],[['potion',0]],[['x',1]],[['potion',1.5]]]){
 rejects(()=>api.offer({...one,extra}));rejects(()=>Friends.preview({...one,extra},two))
}
rejects(()=>Friends.preview({...one,extra:[['potion',5]]},two))
let r={code:'room',id:1,hostId:1,peers:[{id:2,v73:'|||abcdef0090|0'}]}
Village.update(r)
assert(Village.packet().split('|')[2]==='abcdefn','Conflicto')
r.peers[0].v73='|||ghijkl0009|0'
Village.update(r)
assert(a.frontier.village[0]==='9'&&Village.packet().split('|')[2]==='ghijkls','Construcción')
const wood={'Pino · 10':2,'Sauce · 40':2}
AlbaCycle.sync({alba70:{frontier:{wood}},bag:{wood:3},worldMs:0})
assert(Object.values(wood).reduce((x,y)=>x+y)===3,'Madera')
const crypto={getRandomValues:v=>{v[0]=208;return v}}
return (async()=>{
 const session=firebaseArena({1:'ana',2:'luis'},{random:()=> 'test-pair'})
 session.joinWild(1,2,{species:1,lv:1,habitat:{id:'brush'}},'field')
 for(const id of [1,2])await session.command(id,{op:'ready',uid:'test-pair',pick:storyEntry(7,50)})
 for(let t=0;t<6&&session.view(1).phase==='battle';t++){
  for(const id of [1,2]){
   const game=session.view(id),m=game.team.find(o=>o.seat===id)
   if(!m.active||game.phase!=='battle')continue
   const move=m.usable.find(n=>STORY_MOVE_DEX.get(n)?.p)||m.usable[0]||'*'
   await session.command(id,{uid:game.uid,op:'move',move,target:'S1',turn:game.turn})
  }
 }
 assert([1,2].every(i=>session.view(i).capture===true),'Captura independiente '+session.view(1).result)
 await session.command(1,{uid:'test-pair',op:'dismiss'})
 assert(session.view(2).capture&&!session.view(1),'Salida independiente')
 return stats
})()
`
new Function('Image',main+'\n'+tests)(class {}).then(console.log).catch(e=>{console.error(e);process.exitCode=1})
