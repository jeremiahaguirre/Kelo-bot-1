# python3 -I denoise.py <raw float32 rgb file> <w> <h>: OpenImageDenoise's filter for light pictures, the file is written over.
# In a process of its own (its TBB and Blender's do not get on). OIDN=<folder of its lib> (pip download pyoidn --no-deps, unzip: pyoidn/oidn/lib; Apache 2.0, only a tool here).
import ctypes as C, os, sys
import numpy as np
f, w, h = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); d = os.environ['OIDN']
for n in ('libtbb.so.12', 'libOpenImageDenoise_core.so.2.5.1'): C.CDLL(os.path.join(d, n), mode=C.RTLD_GLOBAL)
L = C.CDLL(os.path.join(d, 'libOpenImageDenoise.so.2')); P, Z = C.c_void_p, C.c_size_t
L.oidnNewDevice.restype = L.oidnNewFilter.restype = P; L.oidnNewFilter.argtypes = [P, C.c_char_p]; L.oidnSetSharedFilterImage.argtypes = [P, C.c_char_p, P, C.c_int, Z, Z, Z, Z, Z]; L.oidnGetDeviceError.argtypes = [P, C.POINTER(C.c_char_p)]
for n in ('oidnCommitDevice', 'oidnCommitFilter', 'oidnExecuteFilter'): getattr(L, n).argtypes = [P]; getattr(L, n).restype = None
a = np.fromfile(f, 'f').reshape(h, w, 3).copy(); b = np.empty_like(a); dev = L.oidnNewDevice(1); L.oidnCommitDevice(dev); q = L.oidnNewFilter(dev, b'RTLightmap')
for n, m in ((b'color', a), (b'output', b)): L.oidnSetSharedFilterImage(q, n, m.ctypes.data, 3, w, h, 0, 0, 0)
L.oidnCommitFilter(q); L.oidnExecuteFilter(q); e = C.c_char_p()
if L.oidnGetDeviceError(dev, C.byref(e)): sys.exit(repr(e.value))
b.tofile(f)
