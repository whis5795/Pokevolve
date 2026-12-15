"""Servidor local para el Valle de Alba de Pokevolve."""
import os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

import json
import secrets
import threading
import time

import arena

# Room state is temporary. Completed transfers have persistent receipts.
rooms = {}
room_lock = threading.Lock()
alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'


def sync_room(data):
    now = time.monotonic()
    code = str(data.get('code', ''))
    token = str(data.get('token', ''))
    action = data.get('action')
    if action not in ('create', 'join', 'sync', 'leave', 'recover'):
        raise ValueError('Acción de sala desconocida.')
    if action == 'join':
        code = ''.join(code.upper().split()).replace('-', '')
        if len(code) != 6 or any(c not in alphabet for c in code):
            raise ValueError('Comprueba el código de seis caracteres.')
    pos = data.get('position', {})
    if not isinstance(pos, dict) or not all(
        type(pos.get(k)) in (int, float) and -20480.5 <= pos[k] < 20479.5
        for k in ('x', 'y')
    ):
        raise ValueError('Posición incorrecta.')
    with room_lock:
        if action == 'recover':
            return dict(receipt=arena.recover(data.get('key')))
        for key, group in list(rooms.items()):
            for user, record in list(group.items()):
                if now - record[0] > 45:
                    arena.drop(key, record[1]['id'])
                    del group[user]
            if not group:
                del rooms[key]
        if action == 'create':
            if len(rooms) >= 128:
                raise ValueError('Servidor lleno.')
            code = ''
            while not code or code in rooms:
                code = ''.join(secrets.choice(alphabet) for _ in range(6))
            rooms[code] = {}
        group = rooms.get(code)
        if group is None:
            raise ValueError('La sala no existe o ha caducado.')
        client = str(data.get('client', ''))[:64]
        blocked = next(iter(group.values()))[2]['blocked'] if group else set()
        if action == 'join' and client and client in blocked:
            raise ValueError('No puedes volver a entrar en esta sala.')
        if action in ('join', 'create'):
            if len(group) >= 6:
                raise ValueError('La sala ya tiene seis jugadores.')
            token = secrets.token_urlsafe(24)
            used = {record[1]['id'] for record in group.values()}
            seat = next(i for i in range(1, 7) if i not in used)
        elif token not in group:
            raise ValueError('Vuelve a unirte a la sala.')
        elif action == 'leave':
            arena.drop(code, group[token][1]['id'])
            del group[token]
            return {}
        else:
            seat = group[token][1]['id']
        # La secuencia pertenece a esta sesión, aunque otra persona reutilice su plaza.
        previous = group.get(token)
        meta = previous[2] if previous else dict(session=secrets.token_hex(6), seq=0, warning='', client=client, blocked=blocked)
        seq = data.get('seq')
        if seq is not None and (type(seq) is not int or not 0 < seq < 2**53):
            raise ValueError('Secuencia de sala inválida.')
        repeated = seq is not None and seq <= meta['seq']
        avatar = data.get('look', {})
        look = {k:v for k,v in avatar.items() if k in (
            'gender','skin','hair','eyes','shirt','pants','shoe','hat','style',
            'outfit','accessory','bag') and type(v) is int and 0 <= v < 64} if isinstance(avatar,dict) else {}
        name = data.get('name')
        sprite = data.get('sprite', previous[1]['sprite'] if previous else '')
        if not isinstance(sprite, str) or len(sprite) > 27308:
            sprite = ''
        if not previous or (not repeated and previous[1]['sprite'] != sprite):
            meta['revision'] = secrets.token_hex(6)
        level = pos.get('level')
        ping = pos.get('ping')
        if not (isinstance(ping, dict) and ping.get('kind') in ('here','help','ready','wait','goal')
                and type(ping.get('n')) is int and 0 < ping['n'] < 2**53
                and all(type(ping.get(k)) is int and abs(ping[k]) <= 20480 for k in ('x','y'))):
            ping = None
        else:
            ping = {k:ping[k] for k in ('x','y','kind','n')}
        joined = pos.get('joined')
        if type(joined) is not int or not 0 < joined <= 2**32:
            joined = 0
        trail = pos.get('trail')
        fields = ('n', 'step', 'total', 'x', 'y', 'count', 'here')
        if (next(iter(group), token) == token and joined and isinstance(trail, dict)
                and all(type(trail.get(k)) is int for k in fields) and trail['n'] == joined
                and max(abs(trail['x']), abs(trail['y'])) <= 20480
                and 1 <= trail['step'] <= trail['total'] <= 8
                and 0 <= trail['here'] <= trail['count'] <= 6 and trail['count'] > 0):
            trail = dict({k: trail[k] for k in fields}, done=trail.get('done') is True)
        else:
            trail = None
        direction = pos.get('dir')
        heading = pos.get('heading')
        if type(heading) not in (int, float) or not -3.142 <= heading <= 3.142:
            heading = None
        chat = pos.get('chat')
        if (isinstance(chat, dict) and type(chat.get('id')) is int and 0 < chat['id'] <= 2**32
                and type(chat.get('index')) is int and 0 <= chat['index'] < 16):
            chat = dict(id=chat['id'], index=chat['index'])
        else:
            chat = None
        village = pos.get('v73')
        public = dict(id=seat, v73=village if isinstance(village,str) and len(village)<=210 else '', chat=chat, session=meta['session'], revision=meta['revision'],
            away=pos.get('away') is True, bike=pos.get('bike') is True, ping=ping,
            state=pos.get('state') if pos.get('state') in ('field','menu','busy','battle') else 'field',
            quiet=pos.get('quiet') is True, joined=joined, trail=trail,
            level=level if type(level) is int and 0 < level <= 999999 else 1,
            name=name[:12] if isinstance(name,str) else '',
            sprite=sprite,x=pos['x'],y=pos['y'],
            dir=direction if direction in (0,1,2,3) else 0,heading=heading,look=look)
        group[token] = (now, previous[1] if repeated and previous else public, meta)
        try:
            cmd = {} if repeated else data.get('cmd', {})
            if isinstance(cmd, dict) and cmd.get('op') == 'moderate':
                if next(iter(group)) != token:
                    raise ValueError('Solo puede hacerlo el anfitrión.')
                target = next((k for k, row in group.items() if row[1]['session'] == cmd.get('session')), None)
                if not target or target == token:
                    raise ValueError('Esa persona ya no está disponible.')
                _, other, info = group.pop(target)
                arena.drop(code, other['id'])
                if cmd.get('block') is True and info['client']:
                    blocked.add(info['client'])
                cmd = {}
            game = arena.activity(code, seat, group, cmd)
            error = meta['warning'] if repeated else ''
        except ValueError as ex:
            error = str(ex)
            game = arena.activity(code, seat, group, {})
        if seq is not None and not repeated:
            meta.update(seq=seq, warning=error)
        known = data.get('known')
        peers = []
        for key, (_, peer, _) in group.items():
            if key == token:
                continue
            entry = dict(peer)
            if isinstance(known, dict) and known.get(str(peer['id'])) == peer['revision']:
                del entry['sprite']
            peers.append(entry)
        live = {}
        for _, member, _ in group.values():
            active = arena.games.get((code, member['id']))
            if not active or active['phase'] != 'battle' or active['uid'] in live:
                continue
            live[active['uid']] = dict(uid=active['uid'], mode=active['mode'], turn=active['turn'],
                log=active.get('log', []), team=[{k: f[k] for k in ('id','key','side','lv','hp','max')} for f in active['team']])
        return dict(code=code, token=token, id=seat, game=game, warning=error, peers=peers, live=list(live.values()),
                    host=next(iter(group)) == token, hostId=next(iter(group.values()))[1]['id'])


ROOT = Path(__file__).resolve().parent
ASSETS = {'index.html', 'overworld.js','firebase-config.js','firebase-arena.js','firebase-party.js','friends.js','battle.js','items.js','fishing.js','journal.js','alba70.css','vault.js','horizon.js','frontier.js','cycle.js','pc.js','settings.js','menus.js','alba.css','friends.css','interiors.js','interiors.css','soundtrack.js', 'manifest.webmanifest', 'sw.js', 'icon-192.png',
          'icon-512.png', 'icon-maskable.png', 'icon.svg', 'version.json'}


class GameHandler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != '/party':
            self.send_error(404)
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 49152 or self.headers.get_content_type() != 'application/json':
                raise ValueError('Petición inválida.')
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError('Petición inválida.')
            if data.get('action') == 'create':
                data['code'] = ''
            result = sync_room(data)
            status = 200
        except (ValueError, RecursionError) as error:
            result = {'error':str(error)}
            status = 400
        body = json.dumps(result).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def translate_path(self, path):
        name = urlsplit(path).path.removeprefix('/') or 'index.html'
        return str(ROOT / (name if name in ASSETS else '_missing'))

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


if __name__ == '__main__':
    ThreadingHTTPServer(('0.0.0.0', int(os.getenv('PORT', '8090'))), GameHandler).serve_forever()
