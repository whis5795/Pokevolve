import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import arena
import server


class RoomTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        db = patch.object(arena, 'DB', Path(folder.name) / 'test.db')
        db.start()
        self.addCleanup(db.stop)
        self.addCleanup(server.rooms.clear)
        self.addCleanup(arena.games.clear)
        self.clients = []
        self.code = ''
        for i in range(4):
            r = server.sync_room(dict(action='join' if i else 'create', code=self.code,
                                      position=dict(x=1, y=0)))
            self.code = r['code']
            self.clients.append(dict(token=r['token'], code=self.code, position=dict(x=1, y=0)))

    def send(self, i, op=None, **data):
        r = server.sync_room(dict(self.clients[i-1], action='sync',
                                  cmd=dict(op=op,uid=getattr(self,'uid',None),**data)))
        self.assertFalse(r['warning'],r['warning'])
        return r['game']

    def review(self):
        self.uid = self.send(1,'invite',mode='trade',peers=[2])['uid']
        self.send(1,'ready',pick=dict(cash=30,item='ball',count=2))
        self.send(2,'ready',pick=dict(cash=0,item='',count=0,mon=dict(id=357,lv=5,shiny=True)))
        return [self.send(i)['key'] for i in (1,2)]

    def test_cancel_disconnect(self):
        a,b = self.review()
        self.send(1,'confirm',key=a)
        server.sync_room(dict(self.clients[1],action='leave'))
        self.assertEqual(self.send(1)['phase'],'end')
        self.assertIsNone(arena.recover(a))
        self.assertIsNone(arena.recover(b))

    def test_two_receipts(self):
        a,b = self.review()
        self.send(1,'confirm',key=a)
        self.send(2,'confirm',key=b)
        arena.games.clear()
        self.assertTrue(arena.recover(a)['mon']['shiny'])
        self.assertEqual(arena.recover(b),dict(cash=30,item='ball',count=2,mon=None))

    def test_status_and_switch(self):
        self.uid = self.send(1,'invite',mode='duel',peers=[2])['uid']
        reserve = dict(id=2,lv=12,moves=['Placaje'])
        for i in (1,2):
            self.send(i,'ready',pick=dict(id=1,lv=10,moves=['Gruñido'],reserve=[reserve]))
        self.send(1,'move',turn=1,swap=1)
        game=self.send(2,'move',turn=1,target='J1',move='Gruñido')
        self.assertEqual(game['team'][0]['id'],2)
        self.assertEqual(game['team'][1]['moves']['Gruñido'],39)
        self.assertEqual(game['effects'][0]['phase'],'status')
        self.assertEqual(game['effects'][0]['target'],0)
        self.assertNotIn('state',game)
        self.assertNotIn('reserves',game['team'][0])

    def test_forced_replacement(self):
        self.uid = self.send(1,'invite',mode='duel',peers=[2])['uid']
        reserve = dict(id=2,lv=12,moves=['Placaje'])
        self.send(1,'ready',pick=dict(id=1,lv=1,moves=['Gruñido'],reserve=[reserve]))
        self.send(2,'ready',pick=dict(id=3,lv=100,moves=['Rapidez']))
        self.send(1,'move',turn=1,move='Gruñido',target='J2')
        game=self.send(2,'move',turn=1,move='Rapidez',target='J1')
        self.assertTrue(game['team'][0]['required'])
        self.assertFalse(game['team'][1]['active'])
        game=self.send(1,'move',turn=2,swap=1)
        self.assertEqual(game['team'][0]['id'],2)
        self.assertTrue(all(f['active'] for f in game['team']))
        self.assertIn('J1',game['log'][0])

    def test_modes(self):
        mon = dict(id=1,lv=10,moves=['Placaje'])
        for mode in ['duel','pair','wild1','wild2']:
            players = [1,2,3,4] if mode=='pair' else [1,2]
            wild = [mon]*int(mode[-1]) if mode.startswith('wild') else []
            self.uid = self.send(1,'invite',mode=mode,peers=players[1:],wild=wild)['uid']
            for i in players:
                game=self.send(i,'ready',pick=mon)
            self.assertEqual(len(game['team']),len(players)+len(wild))
            while game['phase']=='battle':
                for f in game['team']:
                    if f['seat'] and f['hp']:
                        foe=next(t for t in game['team'] if t['side']!=f['side'] and t['hp'])
                        game=self.send(f['seat'],'move',move='Placaje',turn=game['turn'],target=foe['key'])
            self.assertTrue(game['result'].startswith('Victoria'))
            for i in players:
                self.assertEqual(self.send(i)['result'],game['result'])
                self.send(i,'dismiss')


if __name__ == '__main__':
    unittest.main()
