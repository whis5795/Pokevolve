"""Pruebas locales de la aventura. Requieren Playwright y Chromium."""
import shutil
import tempfile
import threading
from pathlib import Path
from unittest.mock import patch

import arena
import unittest

import server

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None


class QuietHandler(server.GameHandler):
    def log_message(self, *args):
        pass


@unittest.skipUnless(sync_playwright, 'Falta Playwright')
class ExplorationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(folder.cleanup)
        db = patch.object(arena, 'DB', Path(folder.name) / 'browser.db')
        db.start()
        cls.addClassCleanup(db.stop)
        http = server.ThreadingHTTPServer(('127.0.0.1', 0), QuietHandler)
        cls.addClassCleanup(http.server_close)
        cls.url = 'http://127.0.0.1:%d/' % http.server_port
        threading.Thread(target=http.serve_forever, daemon=True).start()
        cls.addClassCleanup(http.shutdown)
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        cls.addClassCleanup(cls.browser.close)

    def player(self, name):
        context = self.browser.new_context(service_workers='block')
        self.addCleanup(context.close)
        page = context.new_page()
        page.set_default_timeout(10000)
        page.on('pageerror', lambda exc: self.errors.append(str(exc)))
        # El modo de grupo usa el servidor temporal de esta prueba.
        page.route('**/firebase-config.js', lambda route: route.fulfill(
            body='window.POKE_FIREBASE={}', content_type='text/javascript'))
        page.goto(self.url)
        page.get_by_text('Nueva aventura', exact=True).click()
        page.get_by_text('Squirtle', exact=True).click()
        page.locator('#starterGo').click()
        page.locator('#avatarName').fill(name)
        return page

    def setUp(self):
        self.errors = []
        self.page = self.player('Alba')

    def tearDown(self):
        self.assertFalse(self.errors)

    def test_horizons_caves_and_controls(self):
        page = self.page
        page.locator('#avatarGo').click()
        page.keyboard.press('h')
        root = page.locator('dialog.al70')
        root.get_by_text('Destinos', exact=False).first.click()
        root.get_by_text('Entrar en la cueva').click()
        root.locator('canvas').wait_for()
        self.assertTrue(page.evaluate("""() => {
            for(let i=0;i<100;i++){
                const map=Horizons.layout('test'+i),q=[[1,1]],seen=new Set()
                for(const [x,y] of q){
                    const k=x+y*15
                    if(seen.has(k)||!map.grid[y][x])continue
                    seen.add(k)
                    q.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])
                }
                if(![...map.stones,map.ore,{x:13,y:9}].every(o=>seen.has(o.x+15*o.y)))return false
            }
            return true
        }"""))
        root.locator('header').get_by_text('Cerrar').click()
        page.locator('#resume45').click()
        page.bring_to_front()
        page.evaluate("""() => {
            window.pad={buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,1]}
            Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
            window.initialY=advSave.position.y
            Gamepad70.start()
        }""")
        page.wait_for_function('advSave.position.y>initialY+.4')
        page.evaluate('pad.axes[1]=0;pad.buttons[9].pressed=true')
        page.locator('#pauseCard58').wait_for()

    def test_history_and_encryption(self):
        p = self.page
        p.locator('#avatarGo').click()
        p.locator('#multi46').wait_for()
        self.assertTrue(p.evaluate("""async()=>{
            const raw=JSON.stringify(advSave)
            const secret='m'.repeat(43)
            const e=await Vault.encode(secret,raw)
            if(e.body.includes(advSave.avatar.name)||raw!==await Vault.decode(secret,e.body))return false
            try{await Vault.decode('w'.repeat(43),e.body);return false}catch{}
            await Vault.snapshot(adventureSlot,raw)
            localStorage.setItem(adventureStorageKey(),'broken')
            toTitle();openAdventureSlots()
            return true
        }"""))
        p.locator('#adventureSlots').get_by_text('COPIAS Y NUBE').first.click()
        p.on('dialog', lambda d: d.accept())
        p.get_by_text('Restaurar ·', exact=False).first.click()
        p.locator('#adventureSlots').get_by_text('CONTINUAR').first.click()
        self.assertEqual(p.evaluate('advSave.avatar.name'), 'Alba')

    def test_gym_and_persistent_medal(self):
        p = self.page
        p.locator('#avatarGo').click()
        p.evaluate("""()=>{CFG.reduceFlashes=true;CFG.tx=2;advSave.party[0].lv=100;advSave.party[0].moves=['Rapidez'];Object.assign(Horizons.data(),{rate:25,goal:2000})}""")
        p.keyboard.press('h')
        p.locator('.al70').get_by_text('Circuito',exact=False).click()
        p.get_by_text('Hoja · Nv.',exact=False).click()
        p.locator('#mn').get_by_text('LUCHA').click()
        for _ in range(2):
            if p.locator('#mn .battle-move').count():
                p.locator('#mn .battle-move').first.click()
        p.locator('#summary37').wait_for()
        self.assertEqual(p.evaluate('loadAdventure().alba70.badges'), 1)
        self.assertGreater(p.evaluate('advSave.alba70.logs[0].damage'), 0)
        self.assertEqual(p.evaluate('[loadAdventure().bank.money,loadAdventure().money]'),[15,1645])
        self.assertTrue(p.evaluate('loadAdventure().alba70.logs[0].analysis.length'))

    def test_editor(self):
        for width, height in [(320, 568), (390, 844), (844, 390), (1180, 757)]:
            self.page.set_viewport_size(dict(width=width, height=height))
            for tab in ['PERFIL', 'PELO', 'ROPA', 'EXTRAS']:
                self.page.locator('#avatarTabs').get_by_text(tab).click()
                self.assertEqual([], self.page.evaluate("""()=>
                    [...document.querySelectorAll('#s_avatar button,#avatarName')].filter(
                    e=>e.offsetWidth && (e.scrollWidth>e.clientWidth+1 ||
                    e.scrollHeight>e.clientHeight+1)).map(e=>e.id||e.textContent)"""))
            self.assertTrue(self.page.evaluate(
                "document.querySelector('#avatarGo').getBoundingClientRect().bottom<=innerHeight+1"))

    def test_walk_and_reward(self):
        p = self.page
        p.locator('#avatarGo').click()
        p.keyboard.press('m')
        p.locator('#closeMap').click()
        self.assertIn('2/3', p.locator('#quest68').inner_text())
        p.keyboard.down('Shift')
        p.keyboard.down('s')
        p.wait_for_function("document.querySelector('#quest68').textContent.includes('3/3')", timeout=20000)
        p.keyboard.up('s')
        p.keyboard.up('Shift')
        p.evaluate("AlbaJournal.register('brush',31);AlbaJournal.register('brush',31,true)")
        p.keyboard.press('j')
        initial = p.evaluate('advSave.money')
        p.get_by_text('Cobrar 300 ₽').click()
        p.reload()
        p.get_by_text('Continuar aventura').click()
        self.assertEqual(initial + 300, p.evaluate('advSave.money'))
        self.assertEqual([31], p.evaluate('AlbaJournal.book().areas.brush.seen'))
        p.keyboard.press('j')
        self.assertFalse(p.get_by_text('Cobrar 300 ₽').count())
        p.keyboard.press('Escape')
        self.assertTrue(p.locator('#valley.on').is_visible())
        self.assertTrue(p.locator('#pause45').is_hidden())

    def test_camp_and_backup(self):
        p = self.page
        p.locator('#avatarGo').click()
        p.evaluate('advSave.bag.wood=3;advSave.position={x:0,y:16};tripMenu()')
        p.keyboard.press('j')
        p.get_by_text('Montar tienda · 3 de madera').click()
        p.get_by_text('Descansar y recuperar al equipo').click()
        self.assertEqual(0, p.evaluate('advSave.bag.wood'))
        self.assertTrue(p.evaluate("""()=> {
            const data={format:'pokevolve-adventure',schema:1,adventure:advSave}
            const save=readAdventureBackup(JSON.stringify(data))
            return save.features.journal.camp.y===16 &&
              loadAdventure({...advSave,features:null}).features.journal.tracking===false
        }"""))
        p.reload()
        p.get_by_text('Continuar aventura').click()
        p.keyboard.press('j')
        self.assertTrue(p.get_by_text('Ya descansaste hoy').is_disabled())
        p.get_by_text('Recoger tienda y recuperar 3 de madera').click()
        self.assertEqual(3, p.evaluate('advSave.bag.wood'))

    def test_catalog(self):
        p = self.page
        p.locator('#avatarGo').click()
        p.evaluate("""advSave.seenSpecies.push(31)
            AlbaJournal.register('brush',31)
            openDex()""")
        p.get_by_label('Todos los biomas').select_option('brush')
        self.assertEqual(1, p.locator('.dex44 button').count())
        p.get_by_label('Buscar por nombre').fill('Squirtle')
        p.get_by_text('Quitar filtros').click()
        p.get_by_label('Todos los tipos').select_option('WAT')
        self.assertIn('Squirtle', p.locator('.dex44').inner_text())
        self.assertIn('??? · Nivel 16', p.locator('.research68').inner_text())

    def two_players(self):
        host, guest = self.page, self.player('Valle')
        guest.set_viewport_size(dict(width=360, height=740))
        for page in (host, guest):
            page.locator('#avatarGo').click()
            page.locator('#multi46').click()
        host.locator('#host46').click()
        host.locator('#code46').wait_for()
        code = host.locator('#code46').inner_text().split()[1]
        guest.locator('#roomCode46').fill(code[:3].lower()+' - '+code[3:])
        guest.locator('#join46').click()
        guest.locator('#code46').wait_for()
        host.locator('[data-mode=duel]').wait_for()
        return host, guest

    def test_ping_and_follow(self):
        host, guest = self.two_players()
        host.locator('#closeRoom46').click()
        guest.get_by_text('Expedición', exact=True).click()
        guest.locator('[data-signal=help]').click()
        host.get_by_text('Valle · Necesito ayuda', exact=False).click()
        host.get_by_text('Destino de Valle', exact=False).click()
        guest.locator('.tabs69').get_by_text('Ajustes', exact=True).click()
        guest.get_by_text('Pausar invitaciones', exact=False).click()
        host.locator('#multi46').click()
        host.get_by_text('Sin jugadores disponibles', exact=True).wait_for()

    def test_invitation_link(self):
        host = self.page
        host.locator('#avatarGo').click()
        host.locator('#multi46').click()
        host.locator('#host46').click()
        host.locator('.tabs69').get_by_text('Ajustes').click()
        host.context.grant_permissions(['clipboard-read','clipboard-write'])
        host.get_by_text('Enlace de intercambio',exact=True).click()
        host.get_by_text('¡Enlace copiado!',exact=True).wait_for()
        code = host.locator('#code46').inner_text().split()[1]
        link = host.evaluate('navigator.clipboard.readText()')
        self.assertEqual(link,self.url+'#sala='+code+'&intercambio=1')
        guest = self.player('Valle')
        guest.evaluate('link=>location.hash=new URL(link).hash',link)
        guest.locator('#avatarGo').click()
        guest.locator('#join46').wait_for()
        self.assertEqual(guest.locator('#roomCode46').input_value(),code)
        self.assertEqual(guest.url,self.url)
        guest.locator('#join46').click()
        guest.locator('[data-mode=trade][aria-pressed=true]').wait_for()
        self.assertTrue(guest.get_by_text('Enviar invitación',exact=True).is_visible())

    def test_savings_and_rollback(self):
        p=self.page
        p.set_viewport_size(dict(width=360,height=740))
        p.locator('#avatarGo').click()
        p.keyboard.press('h')
        ui=p.locator('dialog.al70')
        ui.get_by_text('Mercado',exact=False).click()
        ui.get_by_text('Banco Alba',exact=True).click()
        self.assertEqual(p.evaluate("Horizons.saveReward(200)"),0)
        ui.get_by_label('Cantidad',exact=True).fill('250')
        ui.get_by_text('Depositar',exact=True).click()
        self.assertEqual(p.evaluate("loadAdventure().bank.money"),250)
        p.evaluate('window.realSave=persistAdventure;persistAdventure=()=>false')
        ui.get_by_text('Retirar',exact=True).click()
        self.assertEqual(p.evaluate("[advSave.bank.money,advSave.alba70.history.length]"),[250,1])
        p.evaluate('persistAdventure=realSave')
        ui.get_by_text('Retirar',exact=True).click()
        self.assertEqual(p.evaluate('loadAdventure().bank.money'),150)
        ui.get_by_text('Ahorro',exact=True).click()
        ui.get_by_placeholder('Nombre de la meta').fill('Bici')
        ui.get_by_label('Objetivo en monedas').fill('175')
        ui.get_by_text('25 %',exact=True).click()
        ui.get_by_text('Guardar meta',exact=True).click()
        self.assertEqual(p.evaluate('[loadAdventure().alba70.goalName,Horizons.saveReward(40),Horizons.saveReward(100),Horizons.saveReward(100),advSave.bank.money]'),['Bici',10,15,0,175])
        p.evaluate('advSave.bag.potion=12')
        ui.get_by_text('Objetos',exact=True).click()
        ui.get_by_label('Conservar por tipo').fill('7')
        ui.get_by_text('Guardar en el banco').click()
        self.assertEqual(p.evaluate('[loadAdventure().bag.potion,loadAdventure().bank.items.potion]'),[7,5])
        ui.get_by_text('Historial',exact=True).click()
        ui.get_by_text('Ahorro por victoria · 15 ₽',exact=False).wait_for()

    def test_visible_ai(self):
        result=self.page.evaluate("""() => {
          const o={x:0,y:0,hunting:true},ok=()=>true
          Horizons.sight(o,{x:5,y:0},ok,.2)
          Horizons.sight(o,{x:5,y:1},ok,.2)
          const lead=o.intercept.y
          const hidden=Horizons.sight(o,{x:5,y:3},()=>false,.2)
          const trail=o.trail70.y
          const lost=Horizons.sight(o,{x:5,y:3},()=>false,2.4)
          newGame([[1],[2,3]],76,0)
          const a=cur(1),b=G.tm[1][1],d=cur(0)
          a.t=['FIR'];b.t=['WAT'];d.t=['NOR']
          const hit={t:'NOR',p:15,n:'Golpe',pp:9,a:100,e:{fx:[]}}
          for(const m of [a,b]){m.mv=[hit];m.s.atk=40}
          const plain=tactic(a,d,{...hit,t:'FIR'})
          G.w={t:'rain'}
          const wet=tactic(a,d,{...hit,t:'FIR'})
          G.acts=new Proxy([],{get(){throw Error('Leyó una orden')}})
          const first=rivalAction()
          observedAttack(0,{...hit,n:'Agua',t:'WAT',p:90})
          const second=rivalAction()
          return [lead,hidden,trail,lost,wet<plain,first,second]
        }""")
        self.assertEqual(result,[2,True,1,False,True,{'m':0},{'s':1}])

    def test_escape_keeps_wild_and_pursuers(self):
        # Solo en esta prueba se observa el estado de la simulación tras pulsar HUIR.
        p=self.page
        source=Path(__file__).with_name('overworld.js').read_text()
        probe="""window.fieldTest={makeWorld,residents,patrol,
         start(kind){
          for(let i=3;i<80;i++)for(const o of residents(i,1)){
           if(o.water||o.nightOnly||!canWalk(o.ax,o.ay)||inTown(o.ax,o.ay))continue
           if((o.nest?'nest':o.danger?'alpha':'wild')!==kind)continue
           Object.assign(player,{x:o.ax,y:o.ay})
           wander(0)
           const chosen=localWild.find(a=>spawnKey(o)===spawnKey(a))
           if(!chosen)continue
           if(kind==='alpha'){chosen.hunting=true;chosen.alert=4;travelers.add(chosen)}
           this.key=spawnKey(chosen);this.species=chosen.species
           search(chosen)
           return true
          }
          return false
         },
         count(){return localWild.filter(o=>spawnKey(o)===this.key&&o.species===this.species&&gap(o)<=2.75).length}
        }
        """
        p.route('**/overworld.js',lambda r:r.fulfill(body=source.replace(' return {open,fit,',probe+' return {open,fit,'),content_type='text/javascript'))
        p.locator('#avatarGo').click()
        p.reload()
        p.evaluate('()=>{CFG.reduceFlashes=true;CFG.tx=2;advSave=loadAdventure();tripMenu()}')
        for kind in ['wild','alpha','nest']:
            self.assertTrue(p.evaluate('kind=>fieldTest.start(kind)',kind),kind)
            p.locator('#mn').get_by_text('HUIR',exact=True).click()
            p.locator('.sum37-next').click()
            p.locator('#valley.on').wait_for()
            self.assertEqual(p.evaluate('fieldTest.count()'),1,kind)
        self.assertTrue(p.evaluate("""()=>{
         const w=fieldTest.makeWorld(true)
         const all=Array.from({length:50},(_,i)=>fieldTest.residents(10+i,1)).flat()
         const o=all.find(x=>!x.danger&&!x.nightOnly&&!x.water)
         if(!o)throw Error('Sin residente en la zona')
         w.place(o,1)
         const key=o.ax+','+o.ay,p={x:o.x,y:o.y},players={1:p}
         w.claim(1,{kind:'encounter',x:o.ax,y:o.ay},p,null,players)
         if(w.place(o,1))return false
         p.retreat={key,started:w.state.hidden[key].started}
         w.tick(players)
         if(!w.place(o,1)||Math.hypot(o.x-p.x,o.y-p.y)>=.2)throw Error(JSON.stringify([o.x,o.y,p,w.state.hidden,w.state.clocks]))
         const pair=fieldTest.makeWorld(true),enemy=all.find(x=>x.danger&&!x.nightOnly&&!x.water)
         if(!enemy)throw Error('Falta un alfa')
         const id=enemy.ax+','+enemy.ay,cmd={kind:'encounter',x:enemy.ax,y:enemy.ay}
         const pos={x:enemy.x,y:enemy.y},team={1:pos,2:{...pos}}
         pair.state.hunts[id]={x:pos.x,y:pos.y,dir:1,seat:1,start:Date.now()-4000,toX:pos.x,toY:pos.y}
         const arena={joinWild(){}}
         if(pair.claim(1,cmd,pos,arena,team)!=='wait'||pair.claim(2,cmd,pos,arena,team)!=='pair')return false
         pair.cancelPair(id)
         pair.tick(team)
         return !pair.state.hidden[id]&&pair.place(enemy,1)&&!enemy.hunting&&Math.hypot(enemy.x-pos.x,enemy.y-pos.y)<1
        }"""))

    def test_formations_pc(self):
        p = self.page
        p.locator('#avatarGo').click()
        p.keyboard.press('h')
        dialog = p.locator('dialog.al70')
        dialog.get_by_text('Formaciones e informes',exact=False).click()
        dialog.get_by_text('Guardar 1',exact=True).click()
        p.evaluate("""() => {
            advSave.boxes[0]=[advSave.party[0]]
            advSave.party=[storyEntry(2,10)]
            ensurePartyIds()
        }""")
        dialog.get_by_text('Usar 1',exact=True).click()
        self.assertEqual(p.evaluate("""() => {
            const s=loadAdventure()
            return [s.party[0].uid===s.alba70.teams[0][0],s.boxes.flat().filter(Boolean).map(m=>m.id)]
        }"""),[True,[2]])

    def test_social_room(self):
        host, guest = self.two_players()
        third = self.player('Río')
        third.locator('#avatarGo').click()
        third.locator('#multi46').click()
        third.locator('#roomCode46').fill(host.locator('#code46').inner_text().split()[1])
        third.locator('#join46').click()
        for p in (guest, third):
            p.locator('.tabs69').get_by_text('Social').click()
        guest.locator('[data-chat71="0"]').click()
        third.locator('#log71').filter(has_text='Valle').wait_for()
        guest.locator('.tabs69').get_by_text('Actividades').click()
        host.get_by_text('Enviar invitación', exact=True).click()
        for p in (host, guest):
            p.get_by_text('Listo para luchar', exact=True).click()
        third.locator('.watcher71').first.wait_for()
        for p in (host, guest):
            p.locator('.moves63 button:enabled').first.click()
        third.locator('#watch71').filter(has_text='Turno 2').wait_for()
        host.get_by_text('Abandonar combate', exact=True).click()
        host.get_by_text('Confirmar abandono', exact=True).click()
        for p in (host, guest):
            p.get_by_text('Volver a la sala', exact=True).click()
        guest.locator('.tabs69').get_by_text('Social').click()
        guest.locator('#friends52 button').last.click()
        guest.locator('.al70').get_by_text('Siguiente').click()
        guest.locator('.al70').get_by_text('Turno 2', exact=True).wait_for()
        host.on('dialog',lambda d:d.accept())
        host.locator('.tabs69').get_by_text('Ajustes').click()
        host.locator('.moderate71').filter(has_text='Río').get_by_text('Bloquear').click()
        third.locator('#host46').wait_for()
        third.locator('#join46').click()
        third.locator('#message46').filter(has_text='No puedes').wait_for()

    def test_cooperative_route(self):
        host, guest = self.two_players()
        host.evaluate('advSave.pins=[{x:0,y:0},{x:0,y:18}]')
        for p in (host, guest):
            p.get_by_text('Expedición', exact=True).click()
        host.locator('#trailAction69').click()
        guest.get_by_text('Unirme a la ruta', exact=True).click()
        for p in (host, guest):
            p.locator('#trailInfo69').filter(has_text='Parada 2/2').wait_for()
        host.evaluate('advSave.position.y=18')
        guest.locator('#trailInfo69').filter(has_text='1/2 cerca').wait_for()
        guest.evaluate('advSave.position.y=18')
        for p in (host, guest):
            p.locator('#trailInfo69').filter(has_text='¡Ruta completada!').wait_for()
        self.assertEqual(guest.evaluate('advSave.pins'), [])
        self.assertEqual(host.evaluate('advSave.pins.length'), 2)

    def test_duel_lost_reply(self):
        host, guest = self.two_players()
        levels = [p.evaluate('advSave.party[0].lv') for p in (host, guest)]
        lost = []

        def response_lost(route):
            body = route.request.post_data_json
            if body.get('cmd', {}).get('op') == 'move' and not lost:
                self.assertTrue(route.fetch().ok)
                lost.append(body['seq'])
                route.abort()
            else:
                route.continue_()

        host.route('**/party', response_lost)
        host.locator('.level69').click()
        host.get_by_text('Enviar invitación', exact=True).click()
        for page in (host, guest):
            page.get_by_text('Listo para luchar', exact=True).click()
        for page in (host, guest):
            page.locator('.moves63').wait_for()
            self.assertEqual(page.locator('.meter63 b').all_inner_texts(), ['Squirtle · Nv. 50']*2)
            page.locator('.moves63 button:enabled').first.click()
        for page in (host, guest):
            page.get_by_text('Turno 2', exact=True).wait_for()
            self.assertEqual(page.locator('#note52').inner_text(), '')
        self.assertEqual(len(lost), 1)
        host.get_by_text('Abandonar combate', exact=True).click()
        host.get_by_text('Confirmar abandono', exact=True).click()
        for page in (host, guest):
            page.get_by_text('Preparar revancha', exact=True).click()
        self.assertEqual(levels, [p.evaluate('advSave.party[0].lv') for p in (host, guest)])

    def test_transfer_and_protection(self):
        host, guest = self.two_players()
        host.evaluate('advSave.party[0].protected=true')
        balances = [p.evaluate('advSave.money') for p in (host, guest)]
        host.locator('[data-mode=trade]').click()
        host.get_by_text('Enviar invitación', exact=True).click()
        self.assertTrue(host.locator('.team63 button').first.is_disabled())
        host.locator('.amounts63 input').last.fill('40')
        host.get_by_text('Presentar oferta', exact=True).click()
        guest.get_by_text('Solo recibir', exact=True).click()
        for page in (host, guest):
            page.get_by_text('Confirmar transferencia', exact=True).click()
        for page, value in zip((host, guest), (balances[0]-40, balances[1]+40)):
            page.get_by_text('Transferencia completada.', exact=True).wait_for()
            page.wait_for_function('() => !advSave.pending52')
            self.assertEqual(page.evaluate('advSave.money'), value)
            self.assertEqual(page.evaluate('JSON.parse(localStorage.getItem(adventureStorageKey())).money'), value)

    def test_firebase_arena_offline(self):
        result = self.page.evaluate("""async () => {
            const users={1:'a',2:'b'}, positions={2:{quiet:true}}
            const a=firebaseArena(users,{random:()=>crypto.randomUUID()},positions)
            const request={op:'invite',mode:'duel',peers:[2],balanced:true}
            let blocked=false
            try{await a.command(1,request)}catch(e){blocked=e.message.includes('pausado')}
            positions[2].quiet=false
            await a.command(1,request)
            const uid=a.view(1).uid, pick={id:1,lv:7,moves:['Placaje']}
            for(const i of [1,2])await a.command(i,{op:'ready',uid,pick:{...pick,reserve:[pick]}})
            const view=a.view(1)
            const levels=[view.team[0].lv,view.team[0].reserves[0].lv,pick.lv]
            const hidden=!('reserves' in view.team[1])
            for(const i of [1,2])await a.command(i,{op:'move',uid,move:'Placaje',turn:1,target:'J'+(3-i)})
            const turn=a.view(1).turn
            users[2]='next'
            await a.maintain()
            return [blocked,levels,hidden,turn,a.view(1).phase,a.view(2)]
        }""")
        self.assertEqual(result, [True, [50, 50, 7], True, 2, 'end', None])

    def test_firebase_host_and_reconnect(self):
        # Adaptador de memoria para eventos y transacciones. No evalúa las reglas de Firebase.
        result = self.page.evaluate("""async ()=>{
         const data={'.info':{connected:true,serverTimeOffset:1500}}, hooks=new Set(), cleanups={}
         const value=path=>path.split('/').reduce((o,k)=>o?.[k],data)??null
         const snap=path=>({val:()=>structuredClone(value(path)),exists:()=>value(path)!=null})
         const write=(path,val)=>{
           const ks=path.split('/'),key=ks.pop()
           const parent=ks.reduce((o,k)=>o[k]??={},data)
           if(val==null)delete parent[key];else parent[key]=structuredClone(val)
         }
         const notify=paths=>{for(const h of [...hooks])if(paths.some(p=>p===h.r||p.startsWith(h.r+'/')||h.r.startsWith(p+'/')))h.fn(snap(h.r))}
         const tick=()=>new Promise(resolve=>setTimeout(resolve,100))
         const links={}
         function client(uid){
          const db={
           ref:(_,p)=>p,get:async r=>snap(r),
           async set(r,v){
            if(/players.[1-6]$/.test(r)&&value(r)?.uid&&value(r).uid!==uid)throw Error('permission')
            write(r,v);notify([r])
           },
           async remove(r){return db.set(r,null)},
           async update(r,o){
            const paths=Object.keys(o).map(k=>r+'/'+k)
            for(const [k,v] of Object.entries(o))write(r+'/'+k,v)
            notify(paths)
           },
           onValue(r,fn){const h={r,fn,uid};hooks.add(h);fn(snap(r));return ()=>hooks.delete(h)},
           async runTransaction(r,fn){
            const value2=fn(value(r))
            if(value2===undefined)return {committed:false}
            await db.set(r,value2);return {committed:true}
           },
           onDisconnect(r){return {
            async update(o){cleanups[uid]=()=>db.update(r,o)},
            async cancel(){delete cleanups[uid]},
            async remove(){}
           }}
          }
          const mock={db,ref:p=>'pokevolve/'+p,uid,database:{},deals:{random:()=>crypto.randomUUID()}}
          const party=links[uid]=createFirebaseParty(async()=>mock)
          const data={name:uid,position:{x:0,y:0},look:{},world:{tick(){},receive(){},clock(){},state:{}}}
          return async(action,cmd,code,resume=false)=>{
           if(action==='join')delete data.token
           const res=await party.request({...data,action,cmd,resume,code:code||data.code})
           if(res){data.token=res.token;data.code=res.code}
           return res
          }
         }
         client('amigo123');client('amigo456')
         let seen=null
         const first=await links.amigo123.friends(['amigo456'],()=>{})
         const second=await links.amigo456.friends(['amigo123'],(_,state)=>{seen=state})
         await first.send('amigo456','ABC234',true)
         if(!seen?.trade||seen.code!=='ABC234')throw Error('Falta la invitación')
         first.close()
         if(seen)throw Error('La presencia no se cerró')
         second.close()
         const a=client('a'),b=client('b')
         const {code}=await a('create')
         const j=await b('join',null,code)
         await tick()
         const initial=await a('sync')
         const duel=await a('sync',{op:'invite',peers:[2],mode:'duel',balanced:true})
         const uid=duel.game.uid,pick={id:1,lv:4,moves:['Placaje']}
         await a('sync',{op:'ready',uid,pick})
         const battle=await b('sync',{op:'ready',uid,pick})
         for(const h of [...hooks])if(h.uid==='b'&&h.r==='.info/connected')h.fn({val:()=>false})
         await cleanups.b();await tick()
         await b('sync',null,code,true);await tick()
         const back=await b('sync')
         if(back.game?.uid!==uid||back.game.turn!==1||back.id!==j.id)throw Error('No se recuperó el combate')
         await a('leave');await tick()
         const migrated=await b('sync')
         const c=client('c')
         const third=await c('join',null,code);await tick()
         for(const h of [...hooks])if(h.uid==='c'&&h.r==='.info/connected')h.fn({val:()=>false})
         await cleanups.c()
         let retry=false
         try{await c('sync')}catch(e){retry=!!e.rejoin}
         await c('leave')
         const joined=await c('join',null,code);await tick()
         const last=await b('sync')
         await c('leave');await b('leave')
         return [j.id,initial.peers.length,duel.game.phase,battle.game.team.map(t=>t.lv),battle.game.leftMs>110000&&battle.game.leftMs<=120000,migrated.host,migrated.changed,migrated.game,third.id,retry,joined.id,last.peers.length,hooks.size]
        }""")
        self.assertEqual(result, [2, 1, 'invite', [50, 50], True, True, True, None, 1, True, 1, 1, 0])

    def test_local_group(self):
        host = self.page
        guest = self.player('Valle')
        for page in [host, guest]:
            page.locator('#avatarGo').click()
            page.evaluate("advSave.position={x:0,y:16};tripMenu()")
            page.locator('#multi46').click()
            if page is host:
                page.locator('#host46').click()
                page.locator('#code46').wait_for()
                code = page.locator('#code46').inner_text().split()[1]
            else:
                page.locator('#roomCode46').fill(code)
                page.locator('#join46').click()
                page.locator('#code46').wait_for()
            page.locator('#closeRoom46').click()
        host.bring_to_front()
        host.wait_for_function("document.querySelector('#online46').textContent.includes('2/6')")
        host.keyboard.down('s')
        host.wait_for_function('AlbaJournal.book().together>0')
        host.keyboard.up('s')
        host.locator('#multi46').click()
        host.locator('#quit46').click()
        host.locator('#closeRoom46').click()
        before = host.evaluate('AlbaJournal.book().together')
        y = host.evaluate('advSave.position.y')
        host.keyboard.down('s')
        host.wait_for_function('y=>advSave.position.y>y+1', arg=y)
        host.keyboard.up('s')
        self.assertEqual(before, host.evaluate('AlbaJournal.book().together'))


if __name__ == '__main__':
    unittest.main()
