"""Actividades de sala. Llamar siempre bajo room_lock."""
import json
import os
import secrets
import subprocess
import sqlite3
import time
from pathlib import Path

def engine(**payload):
    try:
        result = subprocess.run(['node', str(Path(__file__).with_name('battle.js'))],
                                input=json.dumps(payload), capture_output=True,
                                encoding='utf8', check=True, timeout=4)
        return json.loads(result.stdout)
    except (OSError, subprocess.SubprocessError, json.JSONDecodeError) as exc:
        raise ValueError('No se pudo ejecutar battle.js. Comprueba Node.js en el servidor.') from exc


DATA = engine(catalog=True)
DB = Path(os.environ.get('POKEVOLVE_DATA', Path(__file__).resolve().parent)) / 'receipts.sqlite3'
games = {}
sizes = {'trade': 2, 'duel': 2, 'pair': 4, 'wild1': 2, 'wild2': 2}


def check(ok, msg='Acción inválida.'):
    if not ok:
        raise ValueError(msg)


def number(n, low=0, high=999):
    check(type(n) is int and low <= n <= high)
    return n


def receipts(key, entries=None):
    # Both receipts are written in a single transaction before either client is notified.
    with sqlite3.connect(DB) as conn:
        conn.execute('CREATE TABLE IF NOT EXISTS deals (key TEXT PRIMARY KEY, result TEXT)')
        if entries:
            conn.executemany('INSERT INTO deals VALUES (?,?)', entries)
        else:
            row = conn.execute('SELECT result FROM deals WHERE key=?', (key,)).fetchone()
            return json.loads(row[0]) if row else None


def recover(key):
    check(isinstance(key, str) and len(key) == 32)
    for g in list(games.values()):
        if key in g['keys'].values() and g['phase'] == 'review':
            finish(g, 'Intercambio cancelado.')
    return receipts(key)


def finish(g, reason):
    g.update(phase='end', result=reason)


def drop(code, seat):
    g = games.pop((code, seat), None)
    if g and g['phase'] != 'end':
        finish(g, 'Un jugador salió. Actividad cancelada.')


def monster(m):
    check(isinstance(m, dict))
    number(m.get('id'), 1, DATA['species'])
    number(m.get('lv'), 1, 100)
    check(type(m.get('shiny', False)) is bool)
    for field, limit in [('moves', 4), ('learnedMoves', 160)]:
        names = m.get(field, [])
        check(isinstance(names, list) and len(names) <= limit and
              all(isinstance(n, str) and n in DATA['moves'] for n in names))
    return m


def offer(o):
    check(isinstance(o, dict))
    cash = number(o.get('cash'), 0, 10**9)
    item = o.get('item')
    check(item == '' or item in DATA['items'])
    count = number(o.get('count'), 1 if item else 0, 999 if item else 0)
    m = o.get('mon')
    if m is not None:
        monster(m)
        check(set(m) <= set('id lv xp hp st pp shiny nickname moves learnedMoves ball mt held lineage'.split()))
        if 'lineage' in m:
            genes = m['lineage']
            check(isinstance(genes, dict) and set(genes) == {'gen','nature','skill','size','color','stats'})
            for k, lo, hi in [('gen',2,999),('nature',0,3),('skill',0,3),('size',86,115),('color',-40,40)]:
                number(genes[k],lo,hi)
            check(isinstance(genes['stats'],list) and len(genes['stats']) == 5)
            for stat in genes['stats']:
                number(stat,0,6)
        for k in ('xp','hp'):
            if m.get(k) is not None:
                number(m[k], 0, 10**9)
        for k in ('held','ball','mt'):
            check(m.get(k) is None or m[k] in DATA['items'])
        check(isinstance(m.get('nickname',''),str) and len(m.get('nickname','')) <= 40)
        check(m.get('st','') in ('','slp','par','frz','psn','brn'))
        pp = m.get('pp')
        if pp is not None:
            check(isinstance(pp, dict) and len(pp) <= 160)
            for n, v in pp.items():
                check(n in DATA['moves'])
                number(v)
    extra = o.get('extra', [])
    check(isinstance(extra, list) and len(extra) <= 11 and (not extra or item))
    seen = {item}
    for p in extra:
        check(isinstance(p, list) and len(p) == 2 and isinstance(p[0], str))
        check(p[0] in DATA['items'] and p[0] not in seen)
        seen.add(p[0])
        number(p[1], 1, 999)
    result = dict(cash=cash, item=item, count=count, mon=m)
    if extra:
        result['extra'] = extra
    return result


def fighter(m, seat, side):
    monster(m)
    reserve = m.get('reserve', [])
    check(isinstance(reserve,list) and len(reserve) <= (5 if seat else 0))
    party = []
    for record in [m]+reserve:
        monster(record)
        held = record.get('held')
        check(held is None or held in DATA['items'])
        party.append({k:record[k] for k in ('id','lv','moves','shiny','held') if k in record})
    return dict(id=m['id'],lv=m['lv'],seat=seat,side=side,party=party)


def resolve(g, lineup=None):
    try:
        result = engine(lineup=lineup, state=g.get('state'), orders=g['orders'],
                        seed=secrets.randbits(32))
    except ValueError as error:
        finish(g, str(error))
        return
    win = result.pop('win')
    g.update(result, orders={}, turn=g['turn']+1)
    if win == 0 and g['mode'] == 'wild1':
        g['capture'] = True
    if win == 2 or (win < 0 and g['turn']>100):
        finish(g, 'Empate.')
    elif win >= 0:
        finish(g, 'Victoria de '+' y '.join(f['key'] for f in g['team'] if f['side']==win))


def activity(code, seat, group, cmd):
    now = time.monotonic()
    here = (code, seat)
    g = games.get(here)
    if g and g['phase']!='end' and now > g['until']:
        finish(g, 'Se agotó el tiempo de espera.')
    check(isinstance(cmd,dict))
    op = cmd.get('op')
    if op == 'invite':
        mode, peers = cmd.get('mode'), cmd.get('peers')
        check(isinstance(mode,str) and mode in sizes and isinstance(peers,list))
        ids = [seat]+[number(x,1,6) for x in peers]
        check(len(ids)==len(set(ids))==sizes[mode], 'Elige jugadores distintos.')
        check(set(ids) <= {r[1]['id'] for r in group.values()}, 'Un jugador ha salido.')
        check(not any(r[1]['id'] in peers and r[1].get('quiet') for r in group.values()),
              'Un jugador ha pausado las invitaciones.')
        check(not any((code,i) in games for i in ids), 'Alguien ya está ocupado.')
        wild = []
        if mode.startswith('wild'):
            raw = cmd.get('wild')
            check(isinstance(raw,list) and len(raw)==int(mode[-1]))
            wild = [fighter(m,0,1) for m in raw]
        g = dict(ids=ids, mode=mode, phase='invite', uid=secrets.token_hex(12),
                 keys={}, ready={}, picks={}, wild=wild, until=now+120,
                 balanced=cmd.get('balanced') is True and mode in ('pair','duel'))
        for i in ids:
            games[code,i] = g
    elif op:
        check(g and cmd.get('uid')==g['uid'],'La invitación ya no está activa.')
        phase = g['phase']
        if op=='dismiss' and phase=='end':
            del games[here]
            return None
        if op=='cancel' and phase!='end':
            finish(g, 'J'+str(seat)+' canceló la actividad.')
        elif op=='ready' and phase=='invite':
            check(seat not in g['picks'])
            trade = g['mode']=='trade'
            choice = offer(cmd.get('pick')) if trade else fighter(cmd.get('pick'),seat,
                     int(g['ids'].index(seat)>= (1 if g['mode']=='duel' else 2)))
            g['picks'][seat] = choice
            if len(g['picks'])==len(g['ids']):
                picks = [g['picks'][i] for i in g['ids']]
                if trade:
                    if not any(o['cash'] or o['item'] or o['mon'] for o in picks):
                        finish(g,'Nadie ofreció nada.')
                    else:
                        g.update(phase='review',keys={i:secrets.token_urlsafe(24) for i in g['ids']})
                else:
                    team = picks+g['wild']
                    if g['balanced']:
                        for fighter_info in team:
                            for member in fighter_info['party']:
                                member['lv'] = 50
                    for i,f in enumerate(team):
                        f['key']='J'+str(f['seat']) if f['seat'] else 'S'+str(i-1)
                    g.update(phase='battle', orders={}, turn=0)
                    resolve(g, team)
                g['until']=now+120
        elif op=='confirm' and phase=='review':
            check(cmd.get('key')==g['keys'][seat])
            g['ready'][seat]=True
            if len(g['ready'])==2:
                a,b=g['ids']
                receipts(None,[(g['keys'][i],json.dumps(g['picks'][j])) for i,j in [(a,b),(b,a)]])
                finish(g,'Transferencia completada.')
        elif op=='move' and phase=='battle':
            f=next(f for f in g['team'] if f['seat']==seat)
            move,target=cmd.get('move'),cmd.get('target')
            check(f['active'] and f['key'] not in g['orders'] and cmd.get('turn')==g['turn'])
            if cmd.get('swap') is not None:
                slot = number(cmd['swap'], 0, 5)
                check(any(m['slot']==slot for m in f['reserves']))
                order = dict(swap=slot)
            else:
                check(not f['required'] and move in (f['usable'] or ['*']))
                check(any(t['key']==target and t['side']!=f['side'] and t['hp'] for t in g['team']))
                order = dict(move=move,target=target)
            g['orders'][f['key']]=order
            if all(not t['seat'] or not t['active'] or t['key'] in g['orders'] for t in g['team']):
                resolve(g)
                g['until']=now+120
    if not g:
        return None
    out={k:g[k] for k in ('ids','mode','phase','uid','turn','team','log','effects','weather','result','wild','capture') if k in g}
    if 'team' in out:
        out['team']=[f if f['seat']==seat else {k:v for k,v in f.items() if k not in ('moves','usable','reserves')}
                     for f in g['team']]
    out.update(balanced=g['balanced'], leftMs=max(0, round((g['until']-time.monotonic())*1000)),
               picked=list(g['picks']),confirmed=list(g['ready']),ordered=list(g.get('orders',{})))
    if g['keys']:
        out.update(offers=g['picks'],key=g['keys'][seat])
    return out
