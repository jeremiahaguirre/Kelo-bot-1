# The penthouse's rooms whose light is baked (bake.py ROOM=<name>), plain data. Metres in the P-frame.
#   boxes: x0, x1, y0, y1, z0, z1, not overlapping: what lies in them, of whichever model, is taken out of that model (plib.out with RAW set) and is this room's.
#          The rooms take their pieces in the order they stand here; what stands in the wall between two rooms belongs to the first.
#   models: whose pieces, in this order. part: which part of the game's room a model's part goes to (js/lapenthousebaked.js LA_PH_ROOMS); one not named
#          here keeps its own name (door leaves must: they move by it); other: what has none
#   floors: {part: (top, [x0, x1, z0, z1]...)} oak the game lays itself. around: plain bodies that shade it (x0, x1, y0, y1, z0, z1, wall or deck)
#   near: other rooms whose pieces stand round it as plain bodies (their light pictures are not touched). reach: lamps this far outside the boxes still shine in
#   fires, arts: a flame's light, a picture's lamp (where, watts). eye: where the picture for all that mirrors is taken. box: the walls that picture lies on
#   views: LOOK=<dir> VIEWS=<name> or <name>@n
_G = ((-.12, 10.02, -.015, 7.215, .14, 22.0), (10.02, 14.96, -.015, 7.215, .14, 16.47), (10.02, 15.82, -.015, 3.42, 16.47, 22.0), (14.96, 18.36, -.015, 3.42, 8.35, 16.47))
ROOMS = {
    'great': dict(
        boxes=_G, models=('salon', 'shell', 'upper', 'main', 'way'), part={'core': 'library', 'base': 'floor', 'front': 'walls', 'upper': 'library', 'wing': 'library', 'rooms': 'salon', 'roof': 'ceiling'}, other='salon', chimney=True,
        floors={'floor': (0.0, [(max(b[0], .1), b[1], max(b[4], .1), min(b[5], 22.0)) for b in _G]), 'library': (3.8, [(14.2, 14.96, .3, 16.47), (10.0, 14.2, .3, 10.4)])},   # (shell.py)
        around=((-.4, 30, 7.23, 7.9, -.3, 22.3, 'wall'), (-.1, 30, -1, -.03, 0, 22, 'wall'), (-4.6, 0, -1, -.04, 0, 29, 'deck'), (0, 24, -1, -.04, 22.1, 29, 'deck'), (18.42, 30, 0, 7.2, .1, 22, 'wall'), (10.04, 18.42, 3.45, 3.75, 16.5, 22, 'wall'), (15.1, 18.42, 0, 7.2, .1, 8.3, 'wall'), (15.9, 18.42, 0, 3.4, 16.5, 22, 'wall'), (10.2, 18.4, 3.8, 7.2, 16.52, 22, 'wall')),
        fires=((4.55, .75, 1.0, 30),), arts=((11.4, 2.55, .52), (13.4, 2.55, .52), (11.7, 6.35, .52)), eye=(5.2, 1.7, 10.6), box=[[0, 0, .3], [14.6, 7.2, 21.9]],
        views={'draw': ((1.0, 2.6, 20.6), (9.6, 2.2, 5.0), 20), 'lib': ((2.6, 1.75, 14.6), (13.6, 2.5, 8.6), 22), 'chim': ((8.9, 1.65, 10.6), (4.0, 2.2, 1.0), 22), 'dine': ((10.6, 1.6, 9.6), (13.0, 1.0, 3.4), 24), 'kit': ((9.2, 1.65, 16.0), (14.4, 1.1, 19.6), 24), 'close': ((5.6, 1.15, 17.0), (3.9, .55, 15.0), 38), 'sofa': ((3.2, 1.5, 9.6), (6.2, .5, 5.0), 28), 'piano': ((4.3, 1.6, 6.2), (1.2, .9, 2.6), 26), 'corner': ((9.4, 1.7, 13.4), (3.6, .7, 18.4), 24)}),
    'master': dict(
        boxes=((10.02, 16.66, 3.42, 7.215, 16.47, 22.0),), models=('upper', 'shell'), part={'upper': 'library', 'wing': 'library', 'front': 'library', 'base': 'library', 'roof': 'ceiling'}, other='library',
        floors={'library': (3.8, [(10.02, 16.6, 16.52, 21.62)])}, near=('great',),
        around=((-.4, 30, 7.23, 7.9, -.3, 22.3, 'wall'), (-.1, 30, -1, -.03, 0, 22, 'wall'), (-4.6, 0, -1, -.04, 0, 29, 'deck'), (0, 24, -1, -.04, 22.1, 29, 'deck'), (16.7, 30, 0, 7.2, .1, 22, 'wall'), (10.04, 16.6, 3.45, 3.75, 16.5, 22, 'wall')),
        eye=(13.2, 5.4, 18.6), box=[[10.05, 3.8, 16.52], [16.57, 7.2, 21.62]],
        views={'bed': ((11.0, 5.45, 17.0), (15.6, 4.6, 19.7), 24), 'west': ((16.1, 5.5, 17.0), (11.4, 4.7, 20.0), 22), 'sleep': ((13.4, 5.0, 18.2), (15.9, 4.45, 19.8), 34), 'north': ((14.2, 5.4, 21.2), (12.0, 4.9, 16.5), 24), 'foot': ((12.4, 5.2, 21.2), (15.2, 4.4, 19.4), 32), 'salon': ((4.5, 2.6, 19.4), (13.0, 5.4, 19.4), 45)}),
    # (the core's walls: outer faces only, its inside is js's own room; two faces that look the same way behind each other would share one place in the light picture)
    'gallery': dict(
        boxes=((14.96, 18.405, 3.42, 7.215, 6.5, 15.45), (18.405, 24.1, 3.42, 7.215, 6.5, 8.54), (18.405, 20.5, 3.42, 7.215, 8.54, 11.36), (23.26, 24.1, 3.42, 7.215, 8.54, 13.86), (18.405, 20.5, 3.42, 7.215, 13.345, 15.45), (20.5, 23.26, 3.42, 7.215, 13.66, 15.45), (23.26, 24.1, 3.42, 7.215, 13.86, 15.45), (24.1, 30.3, 3.42, 7.215, 13.86, 15.45)),
        models=('upper', 'shell', 'way'), part={'upper': 'library', 'wing': 'library', 'front': 'library', 'base': 'library', 'core': 'library', 'roof': 'ceiling'}, other='library',
        floors={'library': (3.8, [(14.96, 18.4, 6.56, 15.45), (18.4, 24.04, 6.56, 8.43), (18.4, 20.43, 8.43, 11.35), (23.37, 24.04, 8.43, 13.8), (18.4, 29.7, 13.35, 15.45)])}, near=('great',),
        around=((-.4, 30, 7.23, 7.9, -.3, 22.3, 'wall'), (-.1, 30, -1, -.03, 0, 22, 'wall'), (-4.6, 0, -1, -.04, 0, 29, 'deck'), (0, 24, -1, -.04, 22.1, 29, 'deck'), (14.9, 30, 3.5, 7.2, .1, 6.44, 'wall'), (24.2, 30, 3.5, 7.2, 6.4, 13.8, 'wall'), (14.9, 30, 3.5, 7.2, 15.52, 22, 'wall'), (18.55, 20.4, 3.5, 7.2, 11.5, 13.1, 'wall'), (20.6, 23.2, 3.5, 7.2, 8.6, 13.5, 'wall'), (14.96, 30, 3.45, 3.75, 6.5, 15.45, 'wall')),
        eye=(16.9, 5.45, 10.4), box=[[15.0, 3.8, 6.56], [18.4, 7.2, 15.39]],
        views={'hall': ((16.9, 5.4, 14.9), (17.1, 4.9, 6.6), 22), 'back': ((16.6, 5.4, 7.0), (16.9, 4.9, 15.0), 22), 'bay': ((16.3, 5.4, 9.0), (20.4, 4.9, 10.2), 24), 'north': ((23.8, 5.4, 7.5), (15.0, 5.0, 7.5), 24), 'south': ((17.6, 5.4, 14.7), (29.7, 5.0, 14.6), 26), 'corner': ((16.6, 5.2, 11.4), (18.6, 5.0, 13.3), 30)}),
    'hall': dict(
        boxes=((14.96, 18.36, -.015, 3.42, 6.5, 8.35), (18.36, 29.8, -.015, 3.42, 7.0, 8.43), (18.36, 23.54, -.015, 3.42, 13.395, 16.47)),
        models=('main', 'shell', 'upper'), part={'base': 'floor', 'rooms': 'floor', 'front': 'floor', 'upper': 'floor', 'wing': 'floor'}, other='floor',
        floors={'floor': (0.0, [(14.96, 18.36, 6.56, 8.35), (18.36, 29.7, 7.06, 8.42), (18.36, 23.54, 13.4, 16.4)])}, near=('great',),
        around=((-.4, 30, 7.23, 7.9, -.3, 22.3, 'wall'), (-.1, 30, -1, -.03, 0, 22, 'wall'), (-4.6, 0, -1, -.04, 0, 29, 'deck'), (0, 24, -1, -.04, 22.1, 29, 'deck'), (18.45, 23.3, 0, 3.4, 8.5, 13.3, 'wall'), (14.9, 30, 0, 3.4, .1, 6.44, 'wall'), (23.6, 30, 0, 3.4, 8.5, 22, 'wall'), (17.5, 23.6, 0, 3.4, 16.52, 22, 'wall'), (14.96, 30, 3.45, 3.75, 6.5, 22, 'wall')),
        eye=(20.6, 1.65, 14.8), box=[[18.36, 0, 13.4], [23.42, 3.4, 16.4]],
        views={'lobby': ((18.4, 1.6, 15.9), (22.9, 1.1, 13.9), 22), 'lobby2': ((23.2, 1.6, 14.2), (18.2, 1.2, 15.6), 22), 'corr': ((15.4, 1.6, 7.6), (29.6, 1.2, 7.7), 26), 'west': ((18.2, 1.6, 13.0), (15.8, 1.0, 7.4), 22)}),
    'kitchen': dict(
        boxes=((15.82, 17.46, -.015, 3.42, 16.47, 22.0),), models=('main', 'shell', 'upper'), part={'base': 'floor', 'rooms': 'floor', 'front': 'floor', 'upper': 'floor', 'wing': 'floor'}, other='floor',
        floors={}, near=('great',), around=((-.4, 30, 7.23, 7.9, -.3, 22.3, 'wall'), (-.1, 30, -1, -.03, 0, 22, 'wall'), (-4.6, 0, -1, -.04, 0, 29, 'deck'), (0, 24, -1, -.04, 22.1, 29, 'deck'), (17.5, 30, 0, 3.4, .1, 22, 'wall'), (15.0, 15.8, 0, 3.4, 16.5, 21.0, 'wall'), (14.96, 30, 3.45, 3.75, 16.5, 22, 'wall')),
        eye=(16.6, 1.6, 19.0), box=[[15.86, 0, 16.52], [17.4, 3.4, 21.6]],
        views={'scul': ((16.35, 1.65, 16.7), (17.0, 1.1, 20.6), 22), 'sink': ((16.4, 1.55, 18.3), (17.3, 1.1, 19.6), 26), 'scul2': ((16.6, 1.6, 21.3), (16.5, 1.2, 17.0), 22)}),
}
def beside(R, x, y, z):
    """How far a place lies outside a room's boxes (0: in it)."""
    return min(sum(max(b[2 * i] - v, 0, v - b[2 * i + 1]) ** 2 for i, v in enumerate((x, y, z))) ** .5 for b in R['boxes'])
