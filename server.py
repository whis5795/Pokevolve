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
            while not code or code in rooms or len(code) != 6:
                code = ''.join(secrets.choice(alphabet) for _ in range(6))
            rooms[code] = {}
        group = rooms.get(code)
        if group is None:
            raise ValueError('La sala no existe o ha caducado.')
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
        avatar = data.get('look', {})
        look = {k:v for k,v in avatar.items() if k in (
            'gender','skin','hair','eyes','shirt','pants','shoe','hat','style',
            'outfit','accessory','bag') and type(v) is int and 0 <= v < 64} if isinstance(avatar,dict) else {}
        name = data.get('name')
        sprite = data.get('sprite')
        direction = pos.get('dir')
        heading = pos.get('heading')
        if type(heading) not in (int, float) or not -3.142 <= heading <= 3.142:
            heading = None
        group[token] = (now, dict(id=seat,
            name=name[:12] if isinstance(name,str) else '',
            sprite=sprite if isinstance(sprite,str) and len(sprite)<=27308 else '',x=pos['x'],y=pos['y'],
            dir=direction if direction in (0,1,2,3) else 0,heading=heading,look=look))
        try:
            game = arena.activity(code, seat, group, data.get('cmd', {}))
            error = ''
        except ValueError as ex:
            error = str(ex)
            game = arena.activity(code, seat, group, {})
        return dict(code=code,token=token,id=seat, game=game, warning=error,
                    peers=[r[1] for k,r in group.items() if k != token])


ROOT = Path(__file__).resolve().parent
ASSETS = {'index.html', 'overworld.js','firebase-config.js','firebase-arena.js','firebase-party.js','friends.js','battle.js','items.js','fishing.js','journal.js','cycle.js','pc.js','settings.js','menus.js','alba.css','friends.css','interiors.js','interiors.css','soundtrack.js', 'manifest.webmanifest', 'sw.js', 'icon-192.png',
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
