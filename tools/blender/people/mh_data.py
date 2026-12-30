# Reads MakeHuman's CC0 people data (npm package ara3d-data 1.4.0, assets/) without Blender: the base body, its shapes, and what is worn on it.
import gzip, json, os, numpy as np

DT = {'Uint32Array': '<u4', 'Uint16Array': '<u2', 'Uint8Array': 'u1', 'Float32Array': '<f4'}

def pack(path):
    b = gzip.decompress(open(path, 'rb').read()); n = int.from_bytes(b[4:8], 'little'); h = json.loads(b[8:8 + n])
    out = {a['name']: np.frombuffer(b, DT[a['type']], a['length'], 8 + n + a['offset']) for a in h['arrays']}
    return h['meta'], out

class Human:
    def __init__(self, root):
        self.root = root; self.meta, a = pack(os.path.join(root, 'base.pack')); self.a = a
        self.V = a['positions'].reshape(-1, 3).astype(float).copy(); self.F = a['faceVerts'].reshape(-1, 4); self.FU = a['faceUVs'].reshape(-1, 4); self.UV = a['uvs'].reshape(-1, 2)
        self.bones = [b['name'] for b in self.meta['bones']]
        W = np.zeros((len(self.V), len(self.bones)), np.float32); off = a['wOff']
        rows = np.repeat(np.arange(len(self.V)), np.diff(off)); np.add.at(W, (rows, a['wBone']), a['wVal']); self.W = W
        self.index = json.load(open(os.path.join(root, 'web/index.json')))['targets']
    def shape(self, name, w):
        if not w: return
        f = self.index[name]; f = f if isinstance(f, str) else f[0]
        m, a = pack(os.path.join(self.root, 'web/targets', f)); s, n, q = m['targets'][name]
        i = np.cumsum(a['idx'][s:s + n].astype(np.int64))      # (each a step on from the one before it)
        d = np.stack([(a[c + 'lo'][s:s + n].astype(np.uint16) | (a[c + 'hi'][s:s + n].astype(np.uint16) << 8)).view(np.int16) for c in 'xyz'], 1).astype(np.int64).cumsum(0)
        self.V[i] += d * q * w
    def wear(self, kind_id):
        m, a = pack(os.path.join(self.root, 'proxies', kind_id + '.pack')); R = a['refs'].reshape(-1, 3); w = a['weights'].reshape(-1, 3).astype(float); o = a['offsets'].reshape(-1, 3).astype(float)
        s = np.array([abs(self.V[p][k] - self.V[q][k]) / d for k, (p, q, d) in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
        v = (self.V[R] * w[:, :, None]).sum(1) + o * s; W = (self.W[R] * w[:, :, None]).sum(1); W = np.clip(W, 0, None); W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
        return dict(meta=m, V=v, W=W, sizes=a['faceSizes'], F=a['faceVerts'], FU=a['faceUVs'], UV=a['uvs'].reshape(-1, 2), hide=a['deleteVerts'])
    def joint(self, n): return self.V[self.meta['joints'][n]].mean(0)

def pack_glb(path):
    """A close model's points in as few bytes as they need (normals 8 bit, uvs and colours 16, weights 8): a third off the file, nothing to see."""
    import struct
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); raw = b[28 + n:]; V = j['bufferViews']; A = j['accessors']; at = j['meshes'][0]['primitives'][0]['attributes']
    data = [raw[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in V]
    def put(name, arr, ctype, kind, stride):
        a = A[at[name]]; a.update(componentType=ctype, type=kind, normalized=True); a.pop('min', None); a.pop('max', None); a.pop('byteOffset', None); data[a['bufferView']] = arr.tobytes(); V[a['bufferView']]['byteStride'] = stride
    get = lambda name, k: np.frombuffer(data[A[at[name]]['bufferView']], '<f4').reshape(-1, k)
    if A[at['NORMAL']]['componentType'] != 5126: return                      # (done already)
    N = get('NORMAL', 3); put('NORMAL', np.concatenate([np.round(N * 127), np.zeros((len(N), 1))], 1).astype('i1'), 5120, 'VEC3', 4)
    put('TEXCOORD_0', np.round(np.clip(get('TEXCOORD_0', 2), 0, 1) * 65535).astype('<u2'), 5123, 'VEC2', 4)
    put('COLOR_0', np.round(np.clip(get('COLOR_0', 4), 0, 1) * 65535).astype('<u2'), 5123, 'VEC4', 8)
    W = np.round(get('WEIGHTS_0', 4) * 255); W[np.arange(len(W)), W.argmax(1)] += 255 - W.sum(1); put('WEIGHTS_0', W.astype('u1'), 5121, 'VEC4', 4)
    for k in ('extensionsUsed', 'extensionsRequired'): j[k] = sorted(set(j.get(k, []) + ['KHR_mesh_quantization']))
    out = b''
    for v, d in zip(V, data): out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d
    out += b'\0' * (-len(out) % 4); j['buffers'][0]['byteLength'] = len(out); js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(out)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(out), b'BIN\0') + out)
