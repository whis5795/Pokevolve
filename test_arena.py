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

    def test_room_capacity_and_host(self):
        join = dict(action='join', code=self.code[:3].lower()+' - '+self.code[3:],
                    position=dict(x=0, y=1))
        for seat in (5, 6):
            self.assertEqual(server.sync_room(join)['id'], seat)
        with self.assertRaisesRegex(ValueError, 'seis'):
            server.sync_room(join)
        original = server.sync_room(dict(self.clients[1], action='sync'))['peers'][0]
        self.assertNotIn('token', original)
        server.sync_room(dict(self.clients[0], action='leave'))
        new = server.sync_room(join)
        self.assertEqual((new['id'], new['hostId']), (1, 2))
        current = server.sync_room(dict(self.clients[1], action='sync'))
        self.assertTrue(current['host'])
        self.assertNotEqual(original['session'], current['peers'][-1]['session'])

    def test_retry_and_sprite_cache(self):
        packet = dict(self.clients[0], action='sync', seq=1, sprite='A',
                      cmd=dict(op='invite', mode='duel', peers=[2]))
        first = server.sync_room(packet)
        second = server.sync_room(packet)
        self.assertEqual(first['game']['uid'], second['game']['uid'])
        self.assertFalse(second['warning'])
        read = dict(self.clients[1], action='sync')
        peer = server.sync_room(read)['peers'][0]
        read['known'] = {'1': peer['revision']}
        self.assertNotIn('sprite', server.sync_room(read)['peers'][0])
        server.sync_room(dict(packet, seq=2, cmd={}, sprite='B'))
        server.sync_room(packet)
        self.assertEqual(server.sync_room(read)['peers'][0]['sprite'], 'B')

    def test_signals_and_quiet_mode(self):
        pos = dict(x=1, y=0, quiet=True, ping=dict(kind='help', n=4, x=1, y=0))
        update = dict(self.clients[1], action='sync', position=pos)
        server.sync_room(update)
        invite = dict(self.clients[0], action='sync', cmd=dict(op='invite', mode='duel', peers=[2]))
        reply = server.sync_room(invite)
        self.assertIn('pausado', reply['warning'])
        self.assertIsNone(reply['game'])
        self.assertEqual(reply['peers'][0]['ping'], pos['ping'])
        pos['ping']['x'] = 30000
        server.sync_room(update)
        self.assertIsNone(server.sync_room(invite)['peers'][0]['ping'])

    def test_balanced_pair_and_timeout(self):
        self.uid = self.send(1, 'invite', mode='pair', peers=[3, 2, 4], balanced=True)['uid']
        for i in range(1, 5):
            reserve = dict(id=2, lv=75, moves=['Placaje'])
            self.send(i, 'ready', pick=dict(id=1, lv=i, moves=['Placaje'], reserve=[reserve]))
        game = self.send(1)
        self.assertEqual([f['seat'] for f in game['team']], [1, 3, 2, 4])
        self.assertTrue(all(f['lv'] == 50 for f in game['team']))
        self.assertEqual(game['team'][0]['reserves'][0]['lv'], 50)
        self.assertEqual(reserve['lv'], 75)
        self.assertTrue(0 < game['leftMs'] <= 120000)
        arena.games[self.code, 1]['until'] = 0
        self.assertEqual(self.send(2)['phase'], 'end')

    def test_moderation_and_public_board(self):
        spectator = dict(self.clients[2], action='sync')
        session = server.sync_room(spectator)['peers'][0]['session']
        attempt = server.sync_room(dict(spectator, cmd=dict(op='moderate', session=session)))
        self.assertIn('anfitrión', attempt['warning'])
        self.uid = self.send(1, 'invite', mode='duel', peers=[2])['uid']
        for i in (1, 2):
            self.send(i, 'ready', pick=dict(id=1, lv=10, moves=['Placaje']))
        state = server.sync_room(spectator)
        self.assertIsNone(state['game'])
        self.assertEqual(len(state['live']), 1)
        for mon in state['live'][0]['team']:
            self.assertEqual(set(mon), {'id', 'key', 'side', 'lv', 'hp', 'max'})
        self.send(1, 'cancel')
        self.assertEqual(server.sync_room(spectator)['live'], [])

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
