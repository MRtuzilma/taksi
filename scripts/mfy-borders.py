#!/usr/bin/env python3
# MAHALLALAR JOYI VA CHEGARASI (2026). Manba: github.com/pdlpad/SOATO (CC BY 4.0), Xorazm viloyati (1733).
# Ishlatish: python3 scripts/mfy-borders.py <SOATO papkasi> [--yoz]
# Ro'yxatdagi mahallalarga (raqami o'zgarmaydi) rasmiy chegarasi va aholi yashaydigan o'rtasi biriktiriladi, yo'qlari qo'shiladi.
# Hozirgi rasmiy ro'yxatda yo'q va joyi ham noma'lum eski nomlar `o: 1` bo'ladi: ro'yxatda ko'rinmaydi, eski profillar buzilmaydi.
import json, re, sys, glob, math, collections
S, YOZ = sys.argv[1], '--yoz' in sys.argv
F = 'src/live/mahallas.json'; D = json.load(open(F))
DIST = {'1733204': 187, '1733208': 188, '1733212': 189, '1733217': 190, '1733401': 191, '1733226': 192, '1733406': 192, '1733220': 193, '1733221': 193, '1733223': 194, '1733230': 195, '1733233': 196, '1733236': 197}
C = dict(zip('абвгдёжзийклмнопрстуфхцчшщъыьэюяўқғҳ', 'a b v g d yo j z i y k l m n o p r s t u f x s ch sh sh ’ i ’ e yu ya o‘ q g‘ h'.split()))
def lat(s):
    o = ''
    for i, c in enumerate(s):
        k = c.lower()
        if k == 'ь': continue
        if k == 'е': l = 'ye' if i == 0 or not s[i-1].isalpha() or s[i-1].lower() in 'аеёиоуўэюяъ' else 'e'
        else: l = C.get(k, c)
        o += l if c == k else l[:1].upper() + l[1:]
    return re.sub(r'\s+', ' ', o).strip()
nz = lambda s: re.sub(r'[^a-z0-9]', '', re.sub(r'\b(mfy|qfy|shfy|fy|maxalla|mahalla|qishlog.i|kishlog.i|shaxarchasi)\b|(?<=[a-z])mfy$', '', s.lower()))
def fz(s):
    s = nz(s).replace('q', 'k').replace('x', 'h').replace('u', 'o').replace('y', 'i').replace('ioldosh', '').replace('kaloasi', 'kala').replace('kaloa', 'kala')
    return re.sub(r'(.)\1', r'\1', s)
def lev(a, b):
    p = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        q = [i]
        for j, y in enumerate(b, 1): q.append(min(p[j] + 1, q[-1] + 1, p[j-1] + (x != y)))
        p = q
    return p[-1]
# Qo'lda tekshirilgan mosliklar: eski yozuv -> rasmiy nom
SAME = json.load(open('scripts/mfy-nomlar.json'))
off = []
for f in sorted(glob.glob(S + '/data/polygons/1733/*.geojson')):
    k = f.split('/')[-1][:-8]
    for x in json.load(open(f))['features']: off.append(dict(d=DIST[k], k=k, n=lat(x['properties']['name']), c=x['properties']['name'], g=x['geometry']['coordinates'], id=None))
def inring(r, x, y):
    a = False; j = len(r) - 1
    for i in range(len(r)):
        if (r[i][1] > y) != (r[j][1] > y) and x < (r[j][0]-r[i][0]) * (y-r[i][1]) / (r[j][1]-r[i][1]) + r[i][0]: a = not a
        j = i
    return a
def inside(g, x, y): return any(inring(p[0], x, y) and not any(inring(h, x, y) for h in p[1:]) for p in g)
# AHOLI YASHAYDIGAN O'RTASI: shu chegaradagi ko'cha nuqtalari eng zich joy (kulrang dala o'rtasi emas)
pts = json.load(open(sys.argv[2])) if len(sys.argv) > 2 and sys.argv[2].endswith('.json') else []
cell = collections.defaultdict(list)
for x, y in pts: cell[int(x*100), int(y*100)].append((x, y))
def middle(g):
    xs = [q[0] for p in g for q in p[0]]; ys = [q[1] for p in g for q in p[0]]
    l = [(x, y) for i in range(int(min(xs)*100), int(max(xs)*100)+1) for j in range(int(min(ys)*100), int(max(ys)*100)+1) for x, y in cell.get((i, j), ()) if inside(g, x, y)]
    if len(l) < 8:
        ring = max((p[0] for p in g), key=len); best = None
        for i in range(1, 30):
            for j in range(1, 30):
                x = min(xs) + (max(xs)-min(xs))*i/30; y = min(ys) + (max(ys)-min(ys))*j/30
                if inside(g, x, y):
                    m = min(math.hypot((x-a[0])*.75, y-a[1]) for a in ring)
                    if best is None or m > best[0]: best = (m, x, y)
        return best[1], best[2]
    if len(l) > 400: step = len(l)/400; l = [l[int(i*step)] for i in range(400)]
    # har bir nuqta atrofidagi zichlik (250 m)
    return max(l, key=lambda a: sum(math.exp(-(((a[0]-b[0])*83)**2 + ((a[1]-b[1])*111)**2) / .0625/2) for b in l))
M = D['mahallas'][:]; by = collections.defaultdict(list)
for m in M: m.pop('o', None); by[m['d']].append(m)
def order(m): return (bool(re.search(r'QFY|SHFY|qishlo|kishlo', m['n'])), m['id'] >= 900000)
fuzzy = []
for step in range(3):
    for o in off:
        if o['id'] is not None: continue
        free = [m for m in by[o['d']] if not any(p['id'] == m['id'] for p in off)]
        if step == 0: c = [m for m in free if nz(m['n']) == nz(o['n']) or SAME.get(f"{m['d']}:{m['n']}") == o['c']]
        elif step == 1: c = [m for m in free if fz(m['n']) == fz(o['n'])]
        else:
            c = [m for m in free if f"{m['d']}:{m['n']}" not in SAME and min(len(fz(m['n'])), len(fz(o['n']))) > 4 and lev(fz(m['n']), fz(o['n'])) <= (1 if len(fz(o['n'])) < 9 else 2)]
            if c: fuzzy.append((c[0]['n'], o['n'], o['d']))
        if c: o['id'] = sorted(c, key=order)[0]['id']
got = {o['id'] for o in off if o['id'] is not None}; was = {m['id']: m.get('lat') for m in M}
print('rasmiy', len(off), 'ro\'yxatdan topildi', len(got), 'taxminiy:', len(fuzzy))
km = lambda a, b: math.hypot((a[0]-b[0])*83, (a[1]-b[1])*111)
def simple(r, e):  # Douglas-Peucker, e = km
    keep = {0, len(r)-1}; st = [(0, len(r)-1)]
    while st:
        a, b = st.pop(); A, B = r[a], r[b]; best = (0, 0)
        for i in range(a+1, b):
            P = r[i]; ux, uy = (B[0]-A[0])*83, (B[1]-A[1])*111; vx, vy = (P[0]-A[0])*83, (P[1]-A[1])*111; L = ux*ux+uy*uy
            t = max(0, min(1, (ux*vx+uy*vy)/L)) if L else 0; d = math.hypot(vx-t*ux, vy-t*uy)
            if d > best[0]: best = (d, i)
        if best[0] > e: keep.add(best[1]); st += [(a, best[1]), (best[1], b)]
    return [r[i] for i in sorted(keep)]
def enc(r):  # farqlar, 1e-4 daraja, polyline usuli
    o, px, py = '', 0, 0
    for x, y in r:
        X, Y = round((x-60)*1e4), round((y-40.5)*1e4)
        for v in (X-px, Y-py):
            v = ~(v << 1) if v < 0 else v << 1
            while v >= 32: o += chr((32 | (v & 31)) + 63); v >>= 5
            o += chr(v + 63)
        px, py = X, Y
    return o
DUP = collections.Counter((o['d'], nz(o['n'])) for o in off)
ids = {m['id']: m for m in M}; nxt = 910001; B = {}; far = []; new = 0
for o in off:
    x, y = middle(o['g']); m = ids.get(o['id'])
    if m is None: m = {'id': nxt, 'd': o['d'], 'n': ''}; nxt += 1; new += 1; M.append(m); ids[m['id']] = m
    elif m.get('lat') and not inside(o['g'], m['lng'], m['lat']): far.append((m['n'], round(km((m['lng'], m['lat']), (x, y)), 1)))
    o['id'] = m['id']
    m['n'] = o['n'] + (' (Xiva shahri)' if DUP[o['d'], nz(o['n'])] > 1 and o['k'] == '1733406' else '') + ' MFY'; m['lat'], m['lng'] = round(y, 5), round(x, 5)
    l = [simple(p[0], .02) for p in o['g']]; B[m['id']] = [enc(r) for r in l if len(r) > 3]
olds = named = 0
taken = collections.defaultdict(list)
for o in off: taken[o['d'], fz(o['n'])].append(o)
for m in M:
    if m['id'] in B: continue
    t = taken.get((m['d'], fz(m['n'])))
    if t: m['lat'], m['lng'] = ids[t[0]['id']]['lat'], ids[t[0]['id']]['lng']; m['o'] = 1; named += 1   # eski yozuv: shu nomli rasmiysi bor
    elif m.get('lat') is None: m['o'] = 1; olds += 1
print('yangi', new, '| eski joyi chegaradan tashqarida edi', len(far), far[:30]); print('takror eski nom', named, '| rasmiyda yo\'q, joyi noma\'lum', olds, '| ko\'rinadi', sum(1 for m in M if not m.get('o')))
k = collections.Counter((m['d'], re.sub(r'x', 'h', nz(m['n']))) for m in M if not m.get('o')); print('bir xil nom', [x for x, c in k.items() if c > 1])
if YOZ:
    D['mahallas'] = M; json.dump(D, open(F, 'w'), ensure_ascii=False, separators=(',', ':'))
    json.dump(B, open('src/live/mfy-chegara.json', 'w'), separators=(',', ':'))
