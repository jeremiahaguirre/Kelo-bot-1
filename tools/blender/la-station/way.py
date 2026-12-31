# The line an escalator's steps run on, shared by inside.py (what stands still) and escalator.py (what moves): level, up at 30 degrees, level, with
# bends of `bend` between. line(s): s along it from the lower comb (0) to the upper (LEN) -> (z, y) of a step's tread; level beyond both ends.
import json, math, os
P = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plan.json'))); UP, E = P['up'], P['up']['esc']; FY, PL = P['floor'], P['platform']
A = math.radians(30); T_, ARC = E['bend'] * math.tan(A / 2), E['bend'] * A; SLOPE = (PL - FY) / math.sin(A) - 2 * T_; FL = E['flat'] - T_
LEN = 2 * FL + 2 * ARC + SLOPE; COMB = UP['head'] + 2 * E['flat'] + (PL - FY) / math.tan(A)   # (the lower comb's z; the upper one stands at head)
def line(s):
    if s > LEN / 2:
        z, y = line(LEN - s); return UP['head'] + COMB - z, PL + FY - y
    if s <= FL: return COMB - s, FY
    if s <= FL + ARC: a = (s - FL) / E['bend']; return COMB - FL - E['bend'] * math.sin(a), FY + E['bend'] * (1 - math.cos(a))
    q = s - FL - ARC; return COMB - FL - E['bend'] * math.sin(A) - q * math.cos(A), FY + E['bend'] * (1 - math.cos(A)) + q * math.sin(A)
def stops(a, b, n=5):   # points along it: few where it is straight
    return [a, 0, FL] + [FL + ARC * i / n for i in range(1, n + 1)] + [LEN - FL - ARC * (n - i) / n for i in range(0, n + 1)] + [LEN, b]
R = (PL - FY) / UP['risers']; MID = FY + UP['n1'] * R; Z1 = UP['foot'] - (UP['n1'] - 1) * UP['tread']; Z2 = Z1 - UP['rest']   # (the stair: half way up, the landing's two edges)
STAIR = [(UP['foot'], FY + R), (Z1, MID), (Z2, MID + R), (UP['head'], PL)]   # its edges' line
