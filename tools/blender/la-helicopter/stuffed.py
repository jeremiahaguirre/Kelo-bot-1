# Padded and piped leather for the helicopter's armchairs (cabin.py). CC0, own work.
import bmesh, math
from mathutils import Vector
from look import put
def puff(at, lx, ly, lz, m, r=.03, crown=(0, 0, 0), warp=None, cord=None, skip=None, dent=None, n=None):
    """A padded piece lx by ly by lz, its middle at `at`: edges rounded by r, each broad side swelling by crown (x, y, z) in its middle. cord: (radius, material, axis, sign, how far in from that side) round its seam.
    skip: (axis, sign) the side nobody sees. dent: (x, z, radius, depth) pressed into its top."""
    H = (lx/2, ly/2, lz/2); U = [[-1, -.93, -.72, -.25, .25, .72, .93, 1] if h > .09 else [-1, -.8, -.35, .35, .8, 1] for h in H]; r = min(r, *(h*.98 for h in H)); bm = bmesh.new(); seen = {}
    def shape(u):
        p = [u[i]*H[i] for i in range(3)]; q = [max(-H[i]+r, min(H[i]-r, p[i])) for i in range(3)]; d = Vector([p[i]-q[i] for i in range(3)]); l = d.length; c = Vector(q)+(d/l*r if l > 1e-9 else d)
        for i in range(3):
            j, k = [a for a in range(3) if a != i]; c[i] += crown[i]*u[i]*(1-abs(u[j])**2.4)*(1-abs(u[k])**2.4)
        if dent and u[1] > 0: c.y -= dent[3]*math.exp(-((c.x-dent[0])**2+(c.z-dent[1])**2)/dent[2]**2)*u[1]
        c = c+Vector(at); return Vector(warp(c)) if warp else c
    def vert(u):
        k = tuple(round(a, 4) for a in u)
        if k not in seen: seen[k] = bm.verts.new(shape(u))
        return seen[k]
    for i in range(3):
        j, k = [a for a in range(3) if a != i]
        for s in (-1, 1):
            if skip == (i, s): continue
            for a, b in zip(U[j], U[j][1:]):
                for c, d in zip(U[k], U[k][1:]):
                    q = []
                    for x, y in ((a, c), (b, c), (b, d), (a, d)): u = [0, 0, 0]; u[i] = s; u[j] = x; u[k] = y; q.append(vert(u))
                    f = bm.faces.new(q); f.normal_update()
                    if f.normal.dot(f.calc_center_median()-Vector(at)) < 0: f.normal_flip()
    put(bm, m)
    if cord:
        cr, cm, i, s, back = cord; j, k = [a for a in range(3) if a != i]; ring = []; V = []; bm = bmesh.new(); t = s*(1-back/H[i])
        for x, y, X, Y in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1)):
            for w in (0, .08, .25, .5, .75, .92): u = [0, 0, 0]; u[i] = t; u[j] = x+(X-x)*w; u[k] = y+(Y-y)*w; ring.append(shape(u))
        N = len(ring); mid = sum(ring, Vector())/N; ax = Vector([1 if a == i else 0 for a in range(3)])
        for a in range(N):
            t_ = (ring[(a+1) % N]-ring[a-1]).normalized(); o = ax.cross(t_).normalized(); o = o if o.dot(ring[a]-mid) > 0 else -o; q = t_.cross(o); V.append([bm.verts.new(ring[a]+o*cr*.5+(o*math.cos(h)+q*math.sin(h))*cr) for h in (0, 1.5708, 3.1416, 4.7124)])
        for a in range(N):
            for h in range(4): bm.faces.new([V[a][h], V[(a+1) % N][h], V[(a+1) % N][(h+1) % 4], V[a][(h+1) % 4]])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); put(bm, cm)
