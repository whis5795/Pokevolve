// Shared artwork for the counter, backpack, quick slots and combat.
const itemIconArt=(()=>{
 const cache=new Map(),ink='#203445',ivory='#fff9dd',gold='#ffc753'
 const path=(d,color,stroke=ink,w=2.4)=>`<path d="${d}" fill="${color}" stroke="${stroke}" stroke-width="${w}"/>`
 const fill=(d,color)=>path(d,color,'none')
 const circle=(x,y,r,color,stroke=ink,w=2.4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="${stroke}" stroke-width="${w}"/>`
 const line=(d,col=ivory,w=3)=>path(d,'none',col,w)
 const label=(s,x,y,size,col=ivory)=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui" font-size="${size}" font-weight="900" fill="${col}">${s}</text>`
 const glint=fill('M43 3L45 9L51 11L45 13L43 19L41 13L35 11L41 9Z','#fff')
 const heart='M28 39Q5 23 21 19Q26 18 28 23Q35 13 40 24Q42 30 28 39'
 const bolt='M31 13L17 30H26L23 43L39 24H30Z'
 const leaf='M16 39Q8 17 43 12Q44 43 16 39Z'
 function art(k){
  const mt=MT_DATA[k],ball=BALL_DATA[k],stone=STONE_DATA[k],sweet=CANDY_DATA[k],held=HELD_DATA[k]
  if(FISH_DATA[k]){
   const {color,path:swim,rank}=FISH_DATA[k],slim=['fish_anguila','fish_lucio','fish_boqueron','fish_alburno'].includes(k)
   const stripes=Array.from({length:rank},(_,i)=>line('M'+(22+i*4)+' 19l-2 '+(4+Number(swim[i])%6),'#1d3b5c77',2)).join('')
   return '<g transform="translate(0 28) scale(1 '+(slim?.58:1)+') translate(0 -28)">'+
    path('M37 28L52 16L49 28L52 40Z',color)+path('M17 19L27 9L36 20M24 36L33 46L34 33',color)+
    path('M4 29Q15 5 42 26V31Q16 50 4 29Z',color)+fill('M8 31Q22 36 40 29Q20 45 8 31','#fff9ddd9')+
    stripes+line('M19 23Q24 28 19 33',ink,1.4)+circle(13,26,4,ivory,ink,1.5)+circle(12,26,2,ink,ink,0)+'</g>'
  }
  if(mt)return circle(26,27,22,ink)+circle(26,25,21,mt.color)+circle(26,25,18,'none','#fff8',1)+
   fill('M26 25L7 19Q10 10 19 7ZM26 25L44 30Q40 40 32 43Z','#ffffffa6')+
   fill('M26 25L40 11L45 18ZM26 25L12 40L8 34Z','#26334f4d')+
   circle(26,25,9,ivory)+circle(26,25,4,mt.color)+path('M30 33H52V49H30Z',ink)+label(mt.code.slice(2),41,46,13)+glint
  if(ball){
   const n=Object.keys(BALL_DATA).indexOf(k)
   const marks=['',line('M13 22L17 12M43 22L39 12',gold,5),line('M20 10V23M36 10V23M20 16H36',gold,5),label('M',28,21,14),
    line('M13 22Q28 10 43 22',gold),circle(28,15,5,'#e9ffff',ink,1),line('M14 13L25 25M22 8L38 24M42 13L31 25M34 8L18 24',ink,1.6),line('M11 24L28 12L45 24',gold,4)]
   return circle(28,28,22,ball.bottom)+path('M6 28A22 22 0 0 1 50 28Q28 34 6 28',ball.top)+
    (k==='loveball'?fill('M28 23Q12 13 22 10Q26 9 28 13Q34 6 37 13Q38 17 28 23',ivory):marks[n%8])+
    fill('M8 34Q36 52 49 23Q49 43 33 48Q16 52 8 34','#17375736')+
    line('M7 28Q28 34 49 28',ink,4.5)+circle(28,31,8,ivory,ink,3)+circle(28,31,4,'white','#90aeb6',1.4)+line('M14 19L19 14','#fffd',4)
  }
  if(k==='everstone')return path('M5 32L12 14L29 6L44 13L51 31L38 46L18 48Z','#71899f')+fill('M12 15L29 7L22 25L7 31Z','#c3dce2')+fill('M29 7L43 14L48 28L22 25Z','#a0b3c1')+fill('M23 26L50 31L37 45L19 47Z','#45536a')+line('M29 29C41 14 45 39 33 33L23 25C12 16 10 39 21 33L29 27','#f2edcd',3)+glint
  if(k==='rod')return line('M8 48Q26 9 43 6',ink,7)+line('M8 48Q26 9 43 6',gold,3)+line('M8 48L14 36','#c76b3c',5)+circle(21,37,6,'#55d5bf')+circle(21,37,2,ivory)+line('M43 6V40Q43 49 36 42',ink,2)+circle(43,30,7,ivory)+path('M36 30A7 7 0 0 1 50 30Z','#f46659')
  if(k==='bike')return [13,43].map(x=>circle(x,35,10,'#d6f3e9',ink,3)+circle(x,35,7,'none','#70b0b5',1.5)).join('')+
   line('M13 35L22 21H36L27 35H13M27 35L19 15M43 35L34 11H41',ink,5)+
   line('M13 35L22 21H36L27 35H13M27 35L19 15M43 35L34 11H41','#f58049',2.6)+
   line('M14 15H23M39 11H42',ink,4)+circle(27,35,3,gold,ink,1.5)
  if(k==='wood')return [[5,32],[22,32],[13,18]].map(([x,y])=>`<g transform="translate(${x} ${y})">`+path('M2 3L14 -7Q28 -11 26 4L14 14Z','#aa5c33')+line('M14 5L22 -2','#f3ad54',2)+circle(8,9,8,'#ffcf81')+circle(8,9,4,'none','#ad6032',1.6)+'</g>').join('')
  if(k==='wildEgg'||held?.art==='egg')return path('M10 33C10 20 20 5 28 5S46 20 46 33C46 56 10 56 10 33Z',ivory)+fill('M12 39Q32 53 43 22Q51 52 23 48Q14 46 12 39','#d6c9ac')+circle(22,23,6,'#46bd99','none')+circle(36,36,7,'#46bd99','none')+circle(19,39,3,'#46bd99','none')+glint
  if(stone||k==='revive'){
   const main=stone?.color||gold,light=stone?.light||ivory
   const motif={stoneleaf:leaf,stonethunder:bolt,stonewater:'M28 13Q48 39 28 40Q8 39 28 13',stonefire:'M22 41Q11 36 19 21L23 27Q30 23 26 13Q47 30 33 40Z',stonemoon:'M35 14A14 14 0 1 0 40 34Q20 34 35 14',revive:'M25 18H31V25H38V31H31V38H25V31H18V25H25Z'}
   return path('M5 30L15 10L32 5L48 15L51 34L35 50L13 45Z',main)+fill('M6 30L16 11L32 6L47 15L24 15Z',light)+fill('M6 30L26 42L50 33L35 49L14 44Z','#2035525e')+path(motif[k],light,ink,1.7)
  }
  if(sweet){
   const col=['#56cfc9','#53aeed','#a08bfd','#fa88bd','#ffc35c','#ff7f53','#74c862'][Object.keys(CANDY_DATA).indexOf(k)%7]
   return path('M19 18L6 9L4 28L17 30M38 26L52 28L50 47L37 39Z',col)+circle(28,28,18,col)+line('M15 24Q17 17 25 15')+label(sweet.size,28,33,sweet.size.length>2?12:15,ink)
  }
  if(!held){
   const col={potion:'#fb6288',super:'#46c7e3',awake:'#fa9d42',antidote:'#7cd561',paralysis:'#c090f5'}[k]
   return path('M20 10H36V19L44 26V45Q44 50 38 50H18Q12 50 12 45V26L20 19Z','#dcf7ff')+
    fill('M14 28Q20 24 28 28T42 28V45Q42 48 38 48H18Q14 48 14 45Z',col)+
    path('M18 6H38V14H18Z',col)+line('M17 30V42M22 9H28','#fffb',2.7)+line('M22 19H34',ink,2)+
    (k==='paralysis'?fill('M31 25L21 38H27L25 46L36 33H30Z',ivory):k==='awake'?circle(28,37,6,gold,ivory):k==='antidote'?label('◆',28,43,17):line('M28 30V44M21 37H35',ivory,k==='super'?6:4))
  }
  const hue=Object.keys(HELD_DATA).indexOf(k)*137%360,col=TC[held.boost]||`hsl(${hue} 72% 62%)`
  switch(held.art){
   case 'leaf':return path('M12 43Q6 13 46 7Q49 46 12 43',col)+line('M7 49L36 18M23 33V23M23 33H34',ink,2)
   case 'coin':return circle(28,28,22,gold)+circle(28,28,17,'#eb8c32','#fff3b0')+label('₽',28,38,27)+glint
   case 'claw':return path('M8 46Q31 29 20 9L38 6L46 21Q38 47 8 46',ivory)+path('M19 9L38 6L46 21L26 25Z',col)+line('M17 42L30 33','#d3ad80')
   case 'bell':return circle(28,43,6,gold)+circle(28,10,5,ivory)+path('M8 41Q16 33 15 23A13 13 0 0 1 41 23Q41 34 48 41Z',col)+line('M15 36H41',gold)+glint
   case 'food':return path('M28 19Q16 7 8 24Q4 44 23 48L28 46Q44 53 48 29Q49 12 28 19',k==='leftovers'?'#ed6350':col)+path('M27 17Q24 4 43 6Q43 16 27 17','#7dc758')+line('M15 24L14 30')
   case 'crown':return path('M11 43L6 13L19 24L28 7L37 24L50 13L45 43Z',gold)+line('M14 37H42','#d68529',4)+circle(28,29,6,col)
   case 'lens':return line('M8 28Q28 19 48 28',ink,6)+[16,40].map(x=>circle(x,29,11,col,ink,3)+line('M'+(x-5)+' 29l5 -5')).join('')
   case 'belt':return path('M6 17Q27 25 50 17V37Q28 47 6 37Z',col)+line('M9 23L16 25M40 25L47 23')+path('M18 21H38V42H18Z',gold)+path('M24 27H32V36H24Z',col,ink,1)
   case 'orb':return circle(28,28,21,col)+fill('M8 31Q30 51 47 20Q51 47 27 48Q11 47 8 31','#12386863')+line('M15 22Q18 15 25 14','#fffc',5)+glint
   default:return path('M4 23L16 9H40L52 23L28 49Z',col)+fill('M6 23L17 10H38L28 23Z','#fff8')+fill('M28 48L37 23H51Z','#20304366')+line('M6 23H50M17 10L28 47L39 10',ink,1.6)+glint
  }
 }
 return (k,big=false)=>{
  if(!cache.has(k))cache.set(k,art(k))
  return `<div class="bag-art ${big?'big':''}"><svg viewBox="0 0 56 56" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="28" cy="48" rx="19" ry="4" fill="#233a4b28"/>${cache.get(k)}</svg></div>`
 }
})()
