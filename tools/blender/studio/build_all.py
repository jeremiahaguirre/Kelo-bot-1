"""Build all sculpted CC0 LA studio film-set equipment GLBs into assets/models/studio/."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, 'models'))

import studio_props

BUILDERS = [
    ('cinema-camera', studio_props.build_cinema_camera),
    ('fresnel-light', studio_props.build_fresnel_light),
    ('directors-chair', studio_props.build_directors_chair),
    ('boom-mic', studio_props.build_boom_mic),
    ('clapperboard', studio_props.build_clapperboard),
    ('grip-truck', studio_props.build_grip_truck),
]

def main():
    only = set(os.environ.get('KELO_ONLY', '').split(',')) - {''}
    for name, fn in BUILDERS:
        if only and name not in only:
            continue
        fn()

if __name__ == '__main__':
    main()
