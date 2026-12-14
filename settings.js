const AlbaSettings=(()=>{
 const panel=document.createElement('dialog')
 panel.id='preferences57';panel.className='alba57';panel.setAttribute('aria-labelledby','prefsTitle57')
 document.body.append(panel)
 CFG.sensitivity=Math.max(25,Math.min(200,Number(CFG.sensitivity)||100))
 const pages=[
  ['camera','Cámara','M3 7h4l2-3h6l2 3h4v13H3Z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
  ['controls','Controles','M8 6h8q4 0 5 10t-6 0H9q-7 10-6 0T8 6 M6 11h5 M8.5 8.5v5 M16 12h.1 M18 10h.1'],
  ['audio','Sonido','M3 10h4l5-5v14l-5-5H3Z M16 8q4 4 0 8 M19 5q6 7 0 14'],
  ['access','Lectura','M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1Z M12 6v14']
 ]
 const row=(key,name,help)=>`<label><span>${name}<small>${help}</small></span><input type="checkbox" role="switch" id="${key}"></label>`
 const range=(id,name,desc,min,max,step,out)=>`<label class="slider57"><b>${name}</b><output id="${out}"></output><input id="${id}" aria-label="${name}" type="range" min="${min}" max="${max}" step="${step}"><small>${desc}</small></label>`
 panel.innerHTML=`<header><div><small>VILLA ALBA</small><h2 id="prefsTitle57">Ajustes</h2></div>
 <svg class="hills57" viewBox="0 0 300 84" aria-hidden="true"><circle cx="170" cy="39" r="29" fill="#ffdb8e"/><path fill="#71b4aa" d="M0 84L76 22L124 62L207 27L300 84Z"/><path fill="#bce5d7" d="M53 41L76 22L101 43L79 36L70 42L67 36Z"/><path fill="#357d7c" d="M0 84Q44 42 130 58T300 42V84Z"/><path fill="#143e49" d="M0 84L62 64L168 80L222 63L300 59V84Z"/><g fill="#123842">${[18,41,53,219,242,257,280].map((x,i)=>`<path transform="translate(${x} 79) scale(${.65+i%3*.25})" d="M-3 0v-12h-14l9-15h-6l14-25 14 25h-6l9 15H3V0Z"/>`).join('')}</g></svg>
 <button id="prefsClose57" aria-label="Cerrar ajustes">✕</button></header>
 <div class="prefBody57"><nav>${pages.map(([id,name,path])=>`<button data-page="${id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${name}</button>`).join('')}</nav>
 <main>
 <section data-section="camera"><h3>Vista del valle</h3>
 ${row('first54','Primera persona','Experimental · Mira desde la altura del personaje.')}
 ${row('rear61','Cámara trasera','Sustituye el minimapa mientras te persigue un alfa.')}
 ${range('cam47','Zoom clásico','Acerca la vista para apreciar los detalles.',70,160,5,'camVal')}
 ${range('fov56','Campo de visión · FOV','Un ángulo mayor muestra más paisaje.',55,105,5,'degrees56')}
 ${range('sense57','Sensibilidad de cámara','Controla cuánto giras al deslizar o usar las flechas.',25,200,5,'senseVal57')}
 <label><span>Calidad gráfica<small>Elige Baja para mejorar la fluidez.</small></span><select id="quality57"><option value="low">Baja</option><option value="medium">Media</option><option value="high">Alta</option></select></label>
 ${row('eco','Ahorro de batería','Limita los fotogramas, la resolución y la memoria del mapa.')}
 ${row('advanced','Gráficos avanzados','Sombras, reflejos, huellas, vegetación y clima en la vista clásica.')}
 </section>
 <section data-section="controls"><h3>Exploración</h3>
 ${row('tap57','Caminar al tocar','Elige un destino en la vista clásica.')}
 ${row('hide57','Ocultar controles de movimiento','Esconde el joystick y el botón de correr.')}
 ${row('coords57','Mostrar coordenadas','Consulta tu posición bajo el nombre de la zona.')}
 ${row('gamepad','Mando','Stick o cruceta para andar · A interactuar · B volver · X mapa · Y bici · LB correr · Start pausa.')}
 ${range('touchScale','Tamaño de botones','Controles táctiles de exploración.',75,130,5,'size70')}
 ${range('touchAlpha','Opacidad','Ajusta la visibilidad del mando táctil.',35,100,5,'alpha70')}
 <button id="layout46">Organizar botones en pantalla</button>
 <p id="helpPC46">WASD para moverte · E para interactuar · Mayús para correr · Esc para volver</p>
 </section>
 <section data-section="audio"><h3>Sonido del valle</h3>
 ${range('music57','Música','Melodías de exploración y combate.',0,100,1,'musicVal')}
 ${range('sfx57','Efectos','Ambiente, avisos y acciones.',0,100,1,'sfxVal')}
 <button id="sound57">Probar sonido</button><p id="audioStatus" role="status"></p></section>
 <section data-section="access"><h3>Texto y accesibilidad</h3>
 <label><span>Velocidad del texto<small>Ritmo de los mensajes en combate.</small></span><select id="text57"><option value="0">Lenta</option><option value="1">Normal</option><option value="2">Rápida</option></select></label>
 ${row('largeText','Texto más grande','Amplía la información de combate.')}
 ${row('typeIcons','Símbolos de tipo','Distingue los tipos también por su icono.')}
 ${row('reduceFlashes','Reducir movimiento','Suaviza destellos y animaciones.')}
 </section>
 </main></div><footer><small>Guardado automático</small><button id="done57">Listo　✓</button></footer>`
 $('fov56').parentElement.id='angle56'
 const tabs=[...panel.querySelectorAll('nav button')]
 function page(id){
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.page===id))
  for(const s of panel.querySelectorAll('section'))s.hidden=s.dataset.section!==id
  panel.querySelector('main').scrollTop=0
 }
 for(const b of tabs)b.onclick=()=>page(b.dataset.page)
 function open(title,tab='camera'){
  page(tab)
  function finish(){panel.close();if(title)toTitle()}
  panel.oncancel=e=>{e.preventDefault();finish()}
  $('prefsClose57').onclick=$('done57').onclick=finish
  $('layout46').onclick=()=>{panel.close();valley.editLayout()}
  $('first54').checked=CFG.firstPerson
  valley.angleControls()
  for(const [id,key,fn] of [
   ...['eco','advanced','gamepad'].map(k=>[k,k,v=>{CFG[k]=v;saveCfg();valley.fit()}]),
   ['rear61','rearCamera',v=>{CFG.rearCamera=v;saveCfg()}],
   ['coords57','coordinates',valley.setCoordinates],['tap57','tapMove',v=>valley.setMovement('tapMove',v)],
   ['hide57','hideMovement',v=>valley.setMovement('hideMovement',v)],
   ...['largeText','typeIcons','reduceFlashes'].map(k=>[k,k,v=>{CFG[k]=v;applyAccessOptions();saveCfg()}])
  ]){
   $(id).checked=!!CFG[key];$(id).onchange=e=>fn(e.target.checked)
  }
  for(const [id,key,out,fn] of [
   ...[['touchScale','size70'],['touchAlpha','alpha70']].map(([k,out])=>[k,k,out,v=>{CFG[k]=v;saveCfg();valley.fit()}]),
   ['cam47','zoom','camVal',valley.setZoom],['fov56','fov','degrees56',valley.setFov],
   ['sense57','sensitivity','senseVal57',v=>{CFG.sensitivity=v;saveCfg()}],
   ['music57','music','musicVal',v=>volumeChange('music',v)],['sfx57','sfx','sfxVal',v=>volumeChange('sfx',v)]
  ]){
   const update=()=>$(out).textContent=$(id).value+(key==='fov'?'°':'%')
   $(id).value=CFG[key];update()
   $(id).oninput=()=>{fn(+$(id).value);update()}
  }
  $('quality57').value=CFG.graphics
  $('quality57').onchange=e=>{CFG.graphics=e.target.value;applyGraphics();saveCfg()}
  $('text57').value=CFG.tx;$('text57').onchange=e=>{CFG.tx=+e.target.value;saveCfg()}
  $('sound57').onclick=testAudio;updateAudioStatus()
  panel.showModal()
 }
 return {open}
})()
