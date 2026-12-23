# A second, coarser list of triangles for each shape of a skin, over the same corners: drawn when he is small on the screen (js/kelo-model.js keloSkinFar).
# The full list is trimmed the same way, far finer.
# Corners are only left out, never moved, and each one left out must still be there on the triangle over its place: within `most` metres,
# with nearly its own normal, baked shade and picture. (A limit on the distance alone smoothed ribs away and changed the shine.)
# skinlib.py pack() calls add(); by hand, on files that are there:  python3 tools/blender/kelo/far.py <files.glb>
import heapq, json, struct, sys
MOST, BEND, DULL = 0.0028, 0.9945, 0.97      # metres: under a pixel at the size where it takes over (js/kelo-model.js KELO_SKIN_FAR_PX); its shine turned by 6 degrees at most, 14 on what does not shine
MATT = {'joint', 'rubber', 'cover', 'seam', 'plume', 'tyre', 'leaf', 'petal', 'soil', 'clay', 'daisy', 'snow', 'strap', 'leather', 'velvet', 'feather', 'moon', 'cover'}; LIT = {'dust', 'swirl', 'tailfire', 'flake', 'fire', 'flame', 'star', 'glow', 'led', 'amber', 'cold', 'blue', 'pink', 'bolt'}      # (lit: its own light, no shine at all)
def coarser(P, I, most, N, Q, bend=BEND, off=(0.08, 0.012, 0.012)):      # P: corners, I: corner numbers (three a triangle), N: normals, Q: (shade, u, v) of each -> a shorter I
    ids, at, X = {}, [], []      # corners at one place are one point: a crisp edge has two or more corners there
    for p in P:
        k = (round(p[0] * 5e4), round(p[1] * 5e4), round(p[2] * 5e4))
        if k not in ids: ids[k] = len(X); X.append(p)
        at.append(ids[k])
    T, left, on = {}, {}, [set() for _ in X]      # triangles; the corners left out so far, each with the triangle that lies over it now; triangles round a point
    for t in range(len(I) // 3):
        c = I[t * 3:t * 3 + 3]; q = [at[i] for i in c]
        if len(set(q)) == 3: T[t] = list(c); left[t] = []; [on[i].add(t) for i in q]
    sub = lambda a, b: (a[0] - b[0], a[1] - b[1], a[2] - b[2]); dot = lambda a, b: a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    cross = lambda a, b: (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    def fits(i, tris):      # the triangle over corner i, if place, shine, shade and picture there are still its own
        p, n, best = P[i], N[i], None
        for t, c, (A, e, f, m, l) in tris:
            w = sub(p, A); y = dot(cross(w, f), m) / l; z = dot(cross(e, w), m) / l; y, z = max(0, y), max(0, z); k = y + z
            if k > 1: y, z = y / k, z / k
            x = 1 - y - z; g = (w[0] - e[0] * y - f[0] * z, w[1] - e[1] * y - f[1] * z, w[2] - e[2] * y - f[2] * z); d = dot(g, g)
            if d > most * most: continue
            a, b, c_ = N[c[0]], N[c[1]], N[c[2]]; q = (a[0] * x + b[0] * y + c_[0] * z, a[1] * x + b[1] * y + c_[1] * z, a[2] * x + b[2] * y + c_[2] * z); r = dot(q, n) / (dot(q, q) ** 0.5 or 1)
            if r < bend: continue
            if any(abs(Q[c[0]][j] * x + Q[c[1]][j] * y + Q[c[2]][j] * z - Q[i][j]) > off[j] for j in (0, 1, 2)): continue
            s = d / (most * most) + (1 - r) / max(0.03, 1 - bend)
            if best is None or s < best[0]: best = (s, t)
        return best and best[1]
    rim = {}
    for t, c in T.items():
        q = [at[i] for i in c]
        for a, b in ((0, 1), (1, 2), (2, 0)): k = (min(q[a], q[b]), max(q[a], q[b])); rim[k] = rim.get(k, 0) + 1
    edge = {i for k, n in rim.items() if n == 1 for i in k}
    hem = most if most > 0.001 else most / 6      # (close by, 0.1 mm: two parts that go into each other may only do so by the edge that was left)
    border = {k: [] for k, n in rim.items() if n == 1}      # an open edge keeps its outline: each stretch of it with the corners left out along it, which stay within `most` of it
    # (without this the hem of a sleeve crept inwards until a flat plate with a three-cornered hole closed it)
    def bend_(u, v):      # the open edge u - v goes, and u's other open edge now runs on to v: (that other end, what lies along it), or None if the outline would change
        W = [q for q in near(u) if q != v and (min(u, q), max(u, q)) in border]; k = (min(u, v), max(u, v))
        if len(W) != 1 or k not in border or (min(v, W[0]), max(v, W[0])) in border: return None
        w = W[0]; L = border[k] + border[(min(u, w), max(u, w))] + [u]; a, e = X[v], sub(X[w], X[v]); ee = dot(e, e)
        for i in L:
            d = sub(X[i], a); t = max(0, min(1, dot(d, e) / ee)) if ee else 0; q = (d[0] - e[0] * t, d[1] - e[1] * t, d[2] - e[2] * t)
            if dot(q, q) > hem * hem: return None
        return w, L
    age = [0] * len(X); heap = []
    def near(i): return {at[c] for t in on[i] for c in T[t]} - {i}
    def offer(u, v): d = sub(X[u], X[v]); heapq.heappush(heap, (dot(d, d), u, v, age[u], age[v]))      # (short edges first)
    for u in range(len(X)):
        for v in near(u): offer(u, v)
    while heap:
        _, u, v, a, b = heapq.heappop(heap)
        if a != age[u] or b != age[v] or not on[u]: continue
        both = [t for t in on[u] if any(at[c] == v for c in T[t])]
        if not both or len(both) > 2 or (u in edge and len(both) != 1) or len(near(u) & near(v)) != len(both): continue
        turn = bend_(u, v) if u in edge else None
        if u in edge and turn is None: continue
        to = {}
        for t in both: to.setdefault(next(c for c in T[t] if at[c] == u), next(c for c in T[t] if at[c] == v))
        rest = [t for t in on[u] if t not in both]; ok = bool(rest); tris = []
        for t in rest:
            c = T[t]
            if any(at[i] == u and i not in to for i in c): ok = False; break
            q = [P[i] for i in c]; k = [to[i] if at[i] == u else i for i in c]; w = [P[i] for i in k]; e, f = sub(w[1], w[0]), sub(w[2], w[0]); m = cross(e, f); l = dot(m, m); n = cross(sub(q[1], q[0]), sub(q[2], q[0]))
            if l < 1e-24 or dot(n, m) < 0.5 * (l * dot(n, n)) ** 0.5: ok = False; break
            tris.append((t, k, (w[0], e, f, m, l)))
        if not ok: continue
        gone = {i for t in on[u] for i in left[t]} | {i for t in on[u] for i in T[t] if at[i] == u}; new = {t: [] for t in rest}
        for i in gone:
            t = fits(i, tris)
            if t is None: ok = False; break
            new[t].append(i)
        if not ok: continue
        for t in both:
            for c in T[t]: on[at[c]].discard(t)
            del T[t], left[t]
        for t, k, _ in tris: T[t] = k; left[t] = new[t]; on[v].add(t)
        if turn: w = turn[0]; border.pop((min(u, v), max(u, v))); border.pop((min(u, w), max(u, w))); border[(min(v, w), max(v, w))] = turn[1]
        on[u] = set(); age[u] += 1; age[v] += 1
        for w in near(v): offer(v, w); offer(w, v)
    return [c for t in sorted(T) for c in T[t]]
def outer(P, I):      # the pieces furthest out come first: what lies under them is then never lit. The picture is the same
    up = {}
    def root(i):
        while up.setdefault(i, i) != i: up[i] = up[up[i]]; i = up[i]
        return i
    ids = {}; at = [ids.setdefault((round(p[0] * 5e4), round(p[1] * 5e4), round(p[2] * 5e4)), len(ids)) for p in P]
    for t in range(0, len(I), 3): a, b, c = (root(at[i]) for i in I[t:t + 3]); up[a] = b; up[root(b)] = root(c)
    by = {}
    for t in range(0, len(I), 3): by.setdefault(root(at[I[t]]), []).append(I[t:t + 3])
    if len(by) < 2: return list(I)
    mid = [(min(p[k] for p in P) + max(p[k] for p in P)) / 2 for k in range(3)]
    def far(T):
        s = w = 0
        for t in T:
            a, b, c = (P[i] for i in t); e, f = [b[k] - a[k] for k in range(3)], [c[k] - a[k] for k in range(3)]; n = (e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]); q = (n[0] ** 2 + n[1] ** 2 + n[2] ** 2) ** 0.5
            s += abs(sum(n[k] * ((a[k] + b[k] + c[k]) / 3 - mid[k]) for k in range(3))); w += q
        return s / (w or 1)
    return [i for T in sorted(by.values(), key=far, reverse=True) for t in T for i in t]
def thin(P, I, most):      # fine lines (seams, wires) give way less: a fifth of how thick they are, from their volume and surface
    v = s = 0
    for t in range(0, len(I), 3):
        a, b, c = (P[i] for i in I[t:t + 3]); e, f = [b[k] - a[k] for k in range(3)], [c[k] - a[k] for k in range(3)]; n = (e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]); s += (n[0] ** 2 + n[1] ** 2 + n[2] ** 2) ** 0.5 / 2; v += sum(n[k] * a[k] for k in range(3)) / 6
    return min(most, max(0.0004, 0.4 * abs(v) / (s or 1))) if abs(v) > 1e-9 else most
FINE = (0.0006, 0.9976, 0.99, (0.04, 0.006, 0.006))      # the full shape is trimmed once too: 0.6 mm, 4 degrees (8 where matt)
def add(path, most=MOST):
    d = open(path, 'rb').read(); n = struct.unpack_from('<I', d, 12)[0]; J = json.loads(d[20:20 + n]); B = d[28 + n:]; A, V = J['accessors'], J['bufferViews']; out, acc, views = bytearray(), [], []
    done = J['asset'].get('extras', {}).get('trimmed'); J['asset']['extras'] = {'trimmed': 1}; size, cloth, sums = {}, set(), [0, 0, 0]
    for nd in J['nodes']:
        if 'mesh' in nd: size[nd['mesh']] = abs(nd['scale'][1])
        if 'kelo_cloth' in nd.get('extras', {}): cloth |= {J['nodes'][c]['mesh'] for c in nd.get('children', []) if 'mesh' in J['nodes'][c]}
    def write(raw, a, target, stride=None):
        while len(out) % 4: out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(raw), 'target': target, **({'byteStride': stride} if stride else {})}); out.extend(raw); acc.append({**a, 'bufferView': len(views) - 1}); return len(acc) - 1
    for i, m in enumerate(J['meshes']):
        p = m['primitives'][0]; slot = J['materials'][p['material']]['name']; k = size[i] / 32767; at = p['attributes']; rows = {}
        for name, w in (('POSITION', 8), ('NORMAL', 4), ('TEXCOORD_0', 4)):
            if name in at: a = A[at[name]]; o = V[a['bufferView']]['byteOffset']; rows[name] = [B[o + j * w:o + j * w + w] for j in range(a['count'])]
        def look():
            R = [struct.unpack('<3bB', r) for r in rows['NORMAL']]; T = [struct.unpack('<2h', r) for r in rows['TEXCOORD_0']] if 'TEXCOORD_0' in rows else [(0, 0)] * len(R)
            return [tuple(x * k for x in struct.unpack('<3h', r[:6])) for r in rows['POSITION']], [tuple(x / 127 for x in r[:3]) for r in R], [(r[3] / 255, t[0] / 8192, t[1] / 8192) for r, t in zip(R, T)]
        a = A[p['indices']]; f = 'H' if a['componentType'] == 5123 else 'I'; I = list(struct.unpack_from('<%d%s' % (a['count'], f), B, V[a['bufferView']]['byteOffset'])); sums[0] += len(I) // 3; still = i in cloth; dull = slot in MATT
        P, N, Q = look()
        if not still and not done:
            I = coarser(P, I, thin(P, I, FINE[0]), N, Q, -1 if slot in LIT else FINE[2] if dull else FINE[1], FINE[3]); use = sorted(set(I)); new = {v: j for j, v in enumerate(use)}; I = [new[v] for v in I]; rows = {n: [r[v] for v in use] for n, r in rows.items()}; P, N, Q = look()
        if not still: I = outer(P, I)
        L = I if still or len(I) < 601 else outer(P, coarser(P, I, thin(P, I, most), N, Q, -1 if slot in LIT else DULL if dull else BEND)); sums[1] += len(I) // 3; sums[2] += len(L) // 3
        for name, r in rows.items():
            q = A[at[name]]; q = {**q, 'count': len(r)}
            if name == 'POSITION': X = [struct.unpack('<3h', x[:6]) for x in r]; q['min'], q['max'] = [min(x[j] for x in X) for j in range(3)], [max(x[j] for x in X) for j in range(3)]
            at[name] = write(b''.join(r), q, 34962, {'POSITION': 8, 'NORMAL': 4}.get(name))
        put = lambda I: write(struct.pack('<%d%s' % (len(I), f), *I), {'componentType': a['componentType'], 'count': len(I), 'type': 'SCALAR'}, 34963)
        p['indices'] = put(I); m.pop('extras', None)
        if len(L) <= 0.9 * len(I): m['extras'] = {'far': put(L)}
    J.update(accessors=acc, bufferViews=views, buffers=[{'byteLength': len(out)}]); js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); out += b'\0' * (-len(out) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + out)
    print('KELO_FAR', path.split('/')[-1], 'triangles %d, trimmed %d, from afar %d, bytes %d' % (*sums, 28 + len(js) + len(out)))
if __name__ == '__main__':
    for f in sys.argv[1:]: add(f)
