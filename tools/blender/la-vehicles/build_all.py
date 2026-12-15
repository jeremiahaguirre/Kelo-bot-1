# Kelo-1 — tools/blender/la-vehicles/build_all.py
# Generates all 8 sculpted CC0 LA vehicle GLBs into assets/models/la-vehicles/.
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.path.insert(0, os.path.join(here, 'models'))

import vehicles

if __name__ == '__main__':
    vehicles.build_all()
