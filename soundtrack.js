// Original arrangements for the game's Web Audio instruments. Each row is a
// chord progression and two melodic phrases, in scale degrees (0 = a rest).
const albaSound=(()=>{
 const major=[0,2,4,5,7,9,11],minor=[0,2,3,5,7,8,10],dorian=[0,2,3,5,7,9,10],lydian=[0,2,4,6,7,9,11]
 const score=(title,bpm,key,scale,lead,roots,phrases,beat,arp)=>({title,bpm,key,scale,lead,roots,phrases,beat,arp})
 const tracks={
  cavern70:score('Campanas de sal',80,52,minor,'harp',[1,4,6,5,1,4,6,7],
   ['10508030','40301000','60805030','50200000','30501030','40206000','60503010','70205000'],'H...K...',[0,2,4,2]),
  town:score('Faroles al amanecer',103,60,major,'piano',[1,3,4,5,6,2,5,1],
   ['30565230','20702350','40608650','20705200','60875630','40203460','50709270','80305100'],'K...S.H.',[0,2,1,2]),
  plains:score('Cometas de papel',119,62,major,'flute',[1,5,6,4,2,3,4,5],
   ['10503565','20705203','60809865','43006050','20406543','50305798','60803460','52075100'],'K.H.S.KH',[0,1,2,3,2,1,2,1]),
  forest:score('Pasos de musgo',92,57,dorian,'harp',[1,4,7,3,6,4,2,1],
   ['50320800','60450680','70320502','30570030','60809760','40608500','90240642','30100530'],'H..H..H.',[2,0,1,0,3,1,2,0]),
  water:score('Marea de cristal',82,65,major,'flute',[4,1,2,5,3,6,5,1],
   ['604080','305032','409086','705020','503057','860350','202750','801000'],'K..H..',[0,1,2,3,2,1]),
  ridge:score('Viento de cobre',107,55,lydian,'piano',[1,2,5,3,6,2,4,1],
   ['10807543','60905420','50709200','30870560','60308650','40206092','40706503','80100350'],'K.H.SK.H',[0,2,3,2,0,1,2,3]),
  dunes:score('La ruta del sol',114,62,minor,'harp',[1,7,4,5,6,3,2,1],
   ['50320150','70702570','46086420','50270350','60890680','30507530','20904203','10153000'],'K.HSK.HS',[0,2,1,3,2,0,3,1]),
  hollow:score('Eco violeta',72,59,minor,'flute',[1,6,4,3,2,6,7,1],
   ['10005030','60008000','40908600','30500700','20004090','60806040','70050200','30800000'],'K....H..',[0,1,3,2]),
  chase:score('A un paso',172,52,minor,'brass',[1,1,6,4,1,7,2,5],
   ['80850530','80890987','60684060','40908650','10850580','70972070','40949642','50705275'],'KHSKKHSH',[0,2,0,1,0,3,0,2]),
  shop:score('Cambio pequeño',123,60,major,'harp',[1,6,2,5,3,6,4,5],
   ['35080503','60830653','42060904','70520700','30753970','60800650','40864320','50702050'],'K.H.S..H',[0,1,2,1]),
  bank:score('La bóveda dorada',92,58,major,'harp',[1,3,6,4,2,5,3,1],
   ['30508060','50302030','60830900','80605040','20406080','50702050','30807050','60301000'],'K...H...',[0,2,3,1]),
  center:score('Un respiro',77,62,major,'piano',[1,4,3,6,2,5,4,1],
   ['305080','604050','703050','803060','409080','705020','406030','501000'],'...H..',[0,2,1,3,2,1]),
  title:score('Horizonte de Alba',89,60,major,'flute',[1,6,4,5,1,3,2,5],
   ['10503050','60809850','40608060','70205000','30508750','70305030','40908640','20507100'],'K...H...',[0,1,2,3]),
  battle:score('Pulso de arena',145,57,minor,'brass',[1,6,7,5,4,1,2,5],
   ['15358530','46808643','72578970','50207503','46896842','80535103','40609240','75270500'],'KHSHKKSH',[0,1,0,2,0,3,2,1])
 }
 const landscapes={town:'town',brush:'plains',meadow:'plains',grove:'plains',forest:'forest',glade:'forest',
  coast:'water',ocean:'water',lake:'water',lakes:'water',peak:'ridge',hills:'ridge',ridge:'ridge',
  ruins:'hollow',cavern:'hollow',dunes:'dunes'}
 let bus,ambientAt=0,candidate='',since=0
 function pitch(s,n){
  const x=n-1
  return s.key+s.scale[((x%7)+7)%7]+12*Math.floor(x/7)
 }
 function glide(a,b,d,v,at,out,type='sine'){
  const osc=AC.createOscillator(),amp=AC.createGain()
  osc.type=type;osc.frequency.setValueAtTime(a,at);osc.frequency.exponentialRampToValueAtTime(b,at+d)
  amp.gain.setValueAtTime(.0001,at);amp.gain.linearRampToValueAtTime(v,at+.008)
  amp.gain.exponentialRampToValueAtTime(.0001,at+d)
  osc.connect(amp);amp.connect(out);osc.start(at);osc.stop(at+d+.01)
 }
 function air(hz,d,v,at,out,attack=.01){
  if(!noiseBuffer){
   noiseBuffer=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate)
   const data=noiseBuffer.getChannelData(0)
   for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
  }
  const src=AC.createBufferSource(),bp=AC.createBiquadFilter(),amp=AC.createGain()
  src.buffer=noiseBuffer;src.loop=true;bp.type='bandpass';bp.frequency.value=hz;bp.Q.value=.8
  amp.gain.setValueAtTime(.0001,at);amp.gain.linearRampToValueAtTime(v,at+attack);amp.gain.exponentialRampToValueAtTime(.0001,at+d)
  src.connect(bp);bp.connect(amp);amp.connect(out);src.start(at);src.stop(at+d)
 }
 function note(s,step,t,d){
  const len=s.beat.length,k=step%len,bar=Math.floor(step/len)%32,j=bar%8,phase=Math.floor(bar/8)
  const root=s.roots[j],ch=[root,root+2,root+4,root+7]
  const rush=s===tracks.chase||s===tracks.battle
  const play=(n,beats,vol,kind,offset=0)=>instrument(pitch(s,n),d*beats,vol,kind,t+d*offset,bus)
  const swing=s===tracks.shop&&k%2?.12:0
  const phrase=s.phrases[j],degree=Number(phrase[k])
  if(k===0){
   if(!rush)for(const n of ch.slice(0,3))play(n-7,len-.2,.055,'pad')
   play(root-14,rush?1.45:len/2-.15,.25,'bass')
  }
  if(k===len/2)play(root-10,rush?1.2:len/2-.4,.19,'bass')
  if(rush&&k%4===2)play(root-14,.8,.23,'bass')
  if(rush||s.arp.length===len||k%2===0){
   const pos=s.arp.length===len?k:k/2
   play(ch[s.arp[(pos+phase)%s.arp.length]]-7,1.25,rush?.14:.097,'harp',swing)
  }
  if(degree){
   const voice=phase===1&&!rush?'harp':phase===2?'flute':s.lead
   const n=phase===2&&k===0?ch[(j+1)%3]:degree
   let hold=1
   while(k+hold<len&&phrase[k+hold]==='0')hold++
   play(n,hold*(rush?.78:.94),rush?.18:.2,voice,swing)
   if(phase===3&&k%2===0)play(n-2,hold*.85,.075,'flute')
  }
  if(k===len-2&&phase===1)play(root+2,1.7,.09,'piano',.45)
  const beat=s.beat[k]
  if(beat==='K')glide(rush?158:114,43,.24,rush?.4:.21,t,bus)
  if(beat==='H')air(6700,.08,.06,t,bus)
  if(beat==='S'){air(1950,.16,rush?.18:.105,t,bus);glide(226,122,.12,.11,t,bus)}
  if(rush&&k===len-1&&j%4===3)air(3200,.12,.11,t+d*.5,bus)
 }
 function ambient(state,scene,now){
  if(!state||state.paused||!CFG.sfx||scene==='chase'||now<ambientAt)return
  ambientAt=now+5+Math.random()*9
  const call=state.species&&Math.random()<.54
  let out=sfxBus
  if(AC.createStereoPanner){
   out=AC.createStereoPanner();out.pan.value=call?state.pan:Math.random()*1.2-.6;out.connect(sfxBus)
  }
  if($('weather68').textContent==='Lluvia'){
   air(2250,2.3,.043,now,out,.35)
   for(let j=0;j<6;j++)glide(1150+j*43,600,.13,.011,now+j*.31,out)
  }
  if(call){
   const base=220+(state.species*97)%630
   glide(base,base*1.9,.18,.075,now,out,'triangle')
   glide(base*1.45,base*.72,.31,.065,now+.11,out,'triangle')
   glide(base*2.9,base*1.44,.3,.014,now+.11,out)
  }else if(scene==='hollow'){
   for(const delay of [0,.24,.49])glide(700,1590,.26,.058/(1+12*delay),now+delay,out)
  }else if(scene==='ridge'||scene==='dunes')air(scene==='ridge'?480:1120,2.9,.085,now,out,.82)
  else{
   if(scene==='water')air(850,3.6,.09,now,out,.9)
   const base=scene==='water'?1060:scene==='forest'?2360:1760
   for(let i=0;i<(scene==='forest'?5:3);i++){
    const f=base*(.88+Math.random()*.32)
    glide(f,f*(i%2?.7:1.45),.16,.037,now+i*.15,out)
   }
  }
 }
 function cue(kind){
  if(AC?.state!=='running'||!CFG.sfx||!sfxBus)return
  const now=AC.currentTime
  if(kind==='hit'){glide(170,41,.4,.36,now,sfxBus);air(330,.24,.17,now,sfxBus);return}
  if(kind==='threat'){glide(390,96,.7,.13,now,sfxBus,'triangle');return}
  const motif={shell:[60,67,72],hatch:[67,72,76,79,83,86,91,96],find:[72,79,83],door:[76,83],sale:[84,79,86],purchase:[79,84,88],heal:[62,69,73,76,81,85,86],exit:[76,69]}[kind]||[]
  motif.forEach((n,i)=>instrument(n,.32,.118,'harp',now+i*(kind==='heal'?.16:.085),sfxBus))
 }
 function tick(){
  if(!AC||AC.state!=='running'||!musicBus)return
  const now=AC.currentTime
  musicBus.gain.setTargetAtTime(document.hidden?0:CFG.music/100*.36,now,.08)
  sfxBus.gain.setTargetAtTime(document.hidden?0:CFG.sfx/100*.55,now,.06)
  if(document.hidden){nextMusic=now;return}
  const state=window.valleyAudio?.()
  const cavern=/Cueva|Ruinas del reloj/.test(document.body.dataset.alba70||'')
  const scene=cavern?'cavern70':state?(state.pursuit?'chase':landscapes[state.biome]||'plains'):
   $('indoor50').classList.contains('on')?$('indoor50').dataset.kind:
   storyBattle||encounterBusy?'battle':advSave&&!$('s_title').classList.contains('on')?musicScene==='chase'?'plains':landscapes[advSave.trip]||'town':'title'
  if(state&&!ambientAt)ambientAt=now+3
  if(cavern&&now>=ambientAt&&CFG.sfx){glide(890,430,.22,.035,now,sfxBus);ambientAt=now+2.4}
  else if(!cavern)ambient(state,scene,now)
  if(candidate!==scene){candidate=scene;since=now}
  const switchNow=!musicScene||!state||scene==='chase'||musicScene==='chase'||now-since>.38
  if(musicScene!==scene&&switchNow){
   if(bus){
    const old=bus
    old.gain.cancelScheduledValues(now);old.gain.setTargetAtTime(0,now,scene==='chase'?.045:.16)
    setTimeout(()=>old.disconnect(),1200)
   }
   bus=AC.createGain();bus.connect(musicBus);bus.gain.value=.001
   bus.gain.setTargetAtTime(1,now,scene==='chase'?.03:.13)
   musicScene=scene;musicStep=0;nextMusic=now+.025
  }
  if(!CFG.music){nextMusic=now;return}
  const s=tracks[musicScene],d=30/s.bpm
  if(nextMusic<now-.18)nextMusic=now+.02
  while(nextMusic<now+.16){note(s,musicStep++,nextMusic,d);nextMusic+=d}
 }
 return {tick,cue,tracks}
})()
window.musicTick=albaSound.tick
