# A vehicle's file after look.py pack(): what is there more than once is kept once, bounds written short.
import hashlib, json, math, os, struct
def once(path, most=420):
    """What is there more than once (the wheels of a side, the wing posts, the chocks) is kept in the file once."""
    
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20+n]); B = b[28+n:]; A, V = J['accessors'], J['bufferViews']; out, seen, views, accs, to = bytearray(), {}, [], [], {}
    for i, a in enumerate(A):
        v = V[a['bufferView']]; d = B[v['byteOffset']:v['byteOffset'] + v['byteLength']]; k = (hashlib.sha1(d).digest(), a['componentType'], a['type'], a['count'])
        if k not in seen:
            while len(out) % 4: out.append(0)
            views.append({**v, 'byteOffset': len(out)}); out.extend(d); accs.append({**a, 'bufferView': len(views) - 1, **({'min': [math.floor(q*1e4)/1e4 for q in a['min']], 'max': [math.ceil(q*1e4)/1e4 for q in a['max']]} if 'min' in a else {})}); seen[k] = len(accs) - 1
        to[i] = seen[k]
    for m in J['meshes']:
        for p in m['primitives']: p['attributes'] = {k: to[i] for k, i in p['attributes'].items()}; p['indices'] = to[p['indices']]
    first, mesh = {}, {}
    for i, m in enumerate(J['meshes']): mesh[i] = first.setdefault(json.dumps(m['primitives'], sort_keys=True), i)
    keep = sorted(set(mesh.values())); at = {i: k for k, i in enumerate(keep)}
    for d in J['nodes']:
        if 'mesh' in d: d['mesh'] = at[mesh[d['mesh']]]
    while len(out) % 4: out.append(0)
    J['meshes'] = [{k: q for k, q in J['meshes'][i].items() if k != 'name'} for i in keep]; J['accessors'], J['bufferViews'], J['buffers'] = accs, views, [{'byteLength': len(out)}]
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out))
    print('VKIT once %d meshes, %.0f KB' % (len(keep), os.path.getsize(path) / 1024))
    if os.path.getsize(path) >= most*1024: raise SystemExit('VKIT TOO BIG')
