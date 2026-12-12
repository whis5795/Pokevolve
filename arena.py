"""Actividades de sala. Llamar siempre bajo room_lock."""
import json
import secrets
import sqlite3
import time
from pathlib import Path

DATA = json.loads(Path(__file__).with_name('arena_data.json').read_text(encoding='utf8'))
DB = Path(__file__).with_name('receipts.sqlite3')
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
    number(m.get('id'), 1, len(DATA['species'])-1)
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
        check(set(m) <= set('id lv xp hp st pp shiny nickname moves learnedMoves ball mt held'.split()))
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
    return dict(cash=cash, item=item, count=count, mon=m)


def fighter(m, seat, side):
    monster(m)
    lv = m['lv']
    base = DATA['species'][m['id']]
    stats = {k: (v-5)*2*lv//100+5 for k,v in base['s'].items()}
    hp = (base['mhp']-60)*2*lv//100+lv+10
    moves = {n: DATA['moves'][n][3] for n in m.get('moves',[]) if DATA['moves'][n][0]>0}
    return dict(id=m['id'], lv=lv, shiny=m.get('shiny',False), seat=seat, side=side,
                stats=stats, types=base['t'], hp=hp, max=hp, moves=moves, guard=False)


def resolve(g):
    team, orders = g['team'], g['orders']
    log = []
    def enemies(f):
        return [t for t in team if t['side'] != f['side'] and t['hp']]
    for f in team:
        if not f['seat'] and f['hp']:
            moves = [n for n,p in f['moves'].items() if p]
            orders[f['key']] = [secrets.choice(moves) if moves else '*', secrets.choice(enemies(f))['key']]
        f['guard'] = orders.get(f['key'], [''])[0] == '-'
    for f in sorted(team, key=lambda x: -x['stats']['spe']):
        targets = enemies(f)
        if not f['hp'] or not targets:
            continue
        move, target = orders[f['key']]
        if move == '-':
            log.append(f['key']+' se protege.')
            continue
        t = next((x for x in targets if x['key']==target), targets[0])
        if move == '*':
            power, kind, accuracy, drain = 50, '', 100, False
        else:
            f['moves'][move] -= 1
            power, kind, accuracy, _, drain = DATA['moves'][move]
        label = f['key']+' · '+('Forcejeo' if move=='*' else move)
        if secrets.randbelow(100) >= accuracy:
            log.append(label+' falló.')
            continue
        atk, defense = ('spa','spd') if kind and kind in DATA['special'] else ('atk','def')
        dmg = (2*f['lv']/5+2)*power*f['stats'][atk]/t['stats'][defense]/50+2
        mult = 1.5 if kind in f['types'] else 1
        for ty in t['types']:
            for row, factor in zip(DATA['chart'].get(kind,[]), (2,.5,0)):
                if ty in row.split():
                    mult *= factor
        hit = min(t['hp'], max(1,int(dmg*mult*(.3 if t['guard'] else 1)))) if mult else 0
        t['hp'] -= hit
        if drain:
            f['hp'] = min(f['max'], f['hp']+hit//2)
        log.append(f"{label} → {t['key']} −{hit} PS" + (' · KO' if not t['hp'] else ''))
    g.update(log=log, orders={}, turn=g['turn']+1)
    alive = {f['side'] for f in team if f['hp']}
    if len(alive)==1:
        finish(g, 'Victoria de '+ ' y '.join(f['key'] for f in team if f['side'] in alive))
    elif g['turn']>100:
        finish(g, 'Empate tras 100 turnos.')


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
        check(set(ids) <= {r[1]['id'] for r in group.values()})
        check(not any((code,i) in games for i in ids), 'Alguien ya está ocupado.')
        wild = []
        if mode.startswith('wild'):
            raw = cmd.get('wild')
            check(isinstance(raw,list) and len(raw)==int(mode[-1]))
            wild = [fighter(m,0,1) for m in raw]
        g = dict(ids=ids, mode=mode, phase='invite', uid=secrets.token_hex(12),
                 keys={}, ready={}, picks={}, wild=wild, until=now+120)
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
                    for i,f in enumerate(team):
                        f['key']='J'+str(f['seat']) if f['seat'] else 'S'+str(i-1)
                    g.update(phase='battle', team=team, orders={}, turn=1, log=[])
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
            check(f['hp'] and f['key'] not in g['orders'] and cmd.get('turn')==g['turn'])
            check(isinstance(move,str) and (f['moves'].get(move,0)>0 or
                  (move=='*' and not any(f['moves'].values())) or (move=='-' and not f['guard'])))
            check(any(t['key']==target and t['side']!=f['side'] and t['hp'] for t in g['team']))
            g['orders'][f['key']]=[move,target]
            if all(not t['seat'] or not t['hp'] or t['key'] in g['orders'] for t in g['team']):
                resolve(g)
                g['until']=now+120
    if not g:
        return None
    out={k:g[k] for k in ('ids','mode','phase','uid','turn','team','log','result','wild') if k in g}
    out.update(picked=list(g['picks']),confirmed=list(g['ready']),ordered=list(g.get('orders',{})))
    if g['keys']:
        out.update(offers=g['picks'],key=g['keys'][seat])
    return out
