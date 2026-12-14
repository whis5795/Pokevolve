"""Pruebas locales de la aventura. Requieren Playwright y Chromium."""
import shutil
import threading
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
