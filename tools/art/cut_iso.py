"""Cuts src/data/build.png (the user's isometric tile sets) into game art.

  assets/iso/tiles.png  64x64 square faces, straightened out of the 3D views
  assets/iso/props.png  props on transparency
  src/render/isoart.js  where each one sits

Dev-only: needs Pillow, numpy and opencv-python-headless. The sheet is only read.
"""
import json, os
import cv2, numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SRC = cv2.imread(os.path.join(ROOT, 'src/data/build.png'))
S = 64

# Tops: corners as seen on the sheet — back, right, front, left.
TOPS = {
    'grass1': [(533, 5816.4), (562.4, 5838.6), (535, 5860.4), (505.6, 5838.2)],
    'grass2': [(560, 5797.6), (590, 5816), (562.4, 5838.6), (533, 5816.4)],
    'meadow1': [(545.8, 8114.4), (576.8, 8136), (547.8, 8159), (515.8, 8136.6)],
    'meadow2': [(547.8, 8159), (579, 8182), (550, 8206), (516.5, 8181.5)],
    'flowers': [(575.8, 8094.4), (606.4, 8114), (576.8, 8136), (545.8, 8114.4)],
    'mosspath': [(537.7, 10042.8), (565.4, 10064.3), (536.5, 10087.4), (508, 10064.7)],
    'snow1': [(484.2, 4586.4), (517.8, 4612.4), (483.8, 4638.4), (450.2, 4612.4)],
    'snow2': [(450.2, 4612.4), (483.8, 4638.4), (449.2, 4666.4), (415.4, 4638.4)],
    'snow3': [(453.8, 4561.6), (484.2, 4586.4), (450.2, 4612.4), (417.8, 4586.4)],
    'deep': [(517.8, 4612.4), (551, 4638.4), (517.8, 4666.4), (483.8, 4638.4)],
    'pool': [(608, 6927.8), (638, 6947.8), (609, 6969.8), (578, 6948.8)],
    'plank1': [(578, 3307.8), (611, 3330.8), (581, 3353.8), (547, 3330.8)],
    'plank2': [(547, 3285.4), (578, 3307.8), (547, 3330.8), (516, 3306.8)],
    'sand': [(481.4, 7022.8), (516.8, 7048.8), (483.2, 7078.8), (447.8, 7050.8)],
    'flag1': [(423, 8718.8), (453, 8740.4), (420, 8762.8), (390, 8739.8)],
    'flag2': [(454, 8698.8), (482, 8717.8), (453, 8740.4), (423, 8718.8)],
    'pave1': [(452, 9978.5), (482, 9999), (452.5, 10020.5), (422.7, 9999.3)],
    'pave2': [(423, 9957), (452, 9978.5), (422.7, 9999.3), (393.5, 9977.5)],
    'palace1': [(478.8, 9439.2), (507.2, 9462.4), (476.8, 9486.8), (449, 9462.5)],
    'palace2': [(508.8, 9419.8), (535.8, 9439.8), (507.2, 9462.4), (478.8, 9439.2)],
    'slate1': [(501.4, 5476.3), (526, 5489.7), (502.5, 5503), (478.3, 5489.7)],
    'slate2': [(526, 5489.7), (551.8, 5503), (527, 5517), (502.5, 5503)],
    'ash1': [(367, 5774), (392.5, 5792.5), (363.6, 5814.4), (338, 5796)],
    'basalt': [(662.3, 6763), (694.4, 6781.4), (667.4, 6801), (634.3, 6782)],
    'rune1': [(979, 400), (1009, 422), (979, 445), (949.6, 422.6)],
    'rune2': [(1010, 380.4), (1039.4, 400), (1009, 422), (979, 400)],
    'hedgetop': [(771.6, 7919), (808.9, 7937.5), (783.5, 7956.5), (745.5, 7937.5)],
    'brickcap': [(794.3, 9738.4), (825.4, 9754.2), (804.5, 9770.6), (772.7, 9755.2)],
}
# Sides: top-left, top-right, bottom-right, bottom-left. _l faces the light.
SIDES = {
    'grass_r': [(535, 5860.4), (562.4, 5838.6), (562, 5859.4), (535, 5880)],
    'dirt_r': [(505, 10112), (536.5, 10087.4), (536.5, 10111), (505, 10137)],
    'snow_l': [(449.2, 4666.4), (483.8, 4695), (483.8, 4723), (449.8, 4693)],
    'snow_r': [(483.8, 4695), (517.8, 4666.4), (517.8, 4694), (483.8, 4723)],
    'ice_l': [(415.4, 4638.4), (449.2, 4666.4), (449.2, 4693), (415.6, 4666.5)],
    'sand_l': [(447.8, 7050.8), (483.2, 7078.8), (483.2, 7109.8), (447.8, 7081.8)],
    'sand_r': [(483.2, 7078.8), (516.8, 7048.8), (516.8, 7078.8), (483.2, 7109.8)],
    'wood_r': [(583.6, 3410.9), (619.2, 3381.7), (619.2, 3401.5), (583.6, 3432)],
    'block_l': [(949.6, 424), (979, 445.6), (979, 472.5), (949.6, 451.4)],
    'block_r': [(979, 445.6), (1008.6, 423.6), (1008.6, 451.4), (979, 472.5)],
    'basalt_l': [(634.3, 6782), (667.4, 6801), (662.8, 6833.4), (631, 6813)],
    'basalt_r': [(667.4, 6801), (694.4, 6781.4), (690.5, 6814), (662.8, 6833.4)],
    'hedge_l': [(745.5, 7937.5), (783.5, 7956.5), (776.3, 7992), (738.8, 7973)],
    'hedge_r': [(185.8, 6750.9), (223.8, 6732.4), (227.5, 6768.7), (193.7, 6786.5)],
    'bluehedge_l': [(708, 7918.5), (745.5, 7937.5), (738.8, 7973), (702.2, 7954)],
    'brick_l': [(575.2, 5433.8), (598.8, 5445), (596.5, 5473), (573.5, 5461)],
    'brick_r': [(152.9, 5548), (183, 5533), (190, 5562.7), (159, 5576.6)],
    'stone_l': [(772.7, 9755.2), (804.5, 9770.6), (798.4, 9802.4), (766.6, 9785)],
    'stone_r': [(193.3, 8596.6), (225, 8582.7), (231, 8616.7), (200.5, 8631.5)],
    'inn_l': [(604.7, 4244), (638.9, 4260.5), (635.8, 4296.4), (603.6, 4280)],
    'inn_r': [(391.9, 4228.6), (426, 4209.6), (428.4, 4247), (396, 4264.4)],
    'innlow_r': [(368, 4279), (396, 4264.4), (398, 4297), (369, 4312.6)],
    'trim_r': [(146.1, 9169.5), (182, 9153), (190, 9184), (153.3, 9199)],
    'panel_r': [(153.3, 9199), (190, 9183), (197, 9209), (161, 9227)],
}
# Props: x0, y0, x1, y1 on the sheet, plus optional outline polygon.
PROPS = {
    'tree': (560, 4510, 612, 4594), 'tree_blue': (278, 4290, 322, 4372), 'tree_orange': (262, 8030, 304, 8112),
    'tree_small': (253, 4381, 288, 4426), 'bush': (227, 5667, 258, 5704), 'house': (924, 524, 992, 606),
    'house_purple': (553, 528, 622, 616), 'barrel': (578, 7940, 620, 7996),
    'stump': (502, 8240, 548, 8278), 'firepit': (430, 8182, 470, 8226), 'planter': (389, 5810, 448, 5860),
    'brazier': (346, 9391, 380, 9426), 'logs': (533, 8219, 574, 8264),
    'table': (369, 3185, 414, 3226), 'pillar': (522, 9060, 574, 9180),
}


def warp(quad, inset=0.045):
    q = np.float32(quad)
    q = q + (q.mean(0) - q) * inset
    m = cv2.getPerspectiveTransform(np.float32([(0, 0), (S, 0), (S, S), (0, S)]), q)
    return cv2.warpPerspective(SRC, m, (S, S), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)


def lit(img, k):
    return np.clip(img.astype(np.float32) * k, 0, 255).astype(np.uint8)


def recolour(img, dark, light):  # grey -> a two-colour ramp (BGR)
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    g = np.clip((g - g.mean()) / (g.std() * 4 + 1e-3) + 0.5, 0, 1)[..., None]
    return (np.float32(dark) * (1 - g) + np.float32(light) * g).astype(np.uint8)


def build():
    tiles = {k: warp(q, 0.12 if k in ('pave1', 'palace1') else 0.045) for k, q in TOPS.items()}
    tiles.update({k: warp(q) for k, q in SIDES.items()})
    t = tiles
    # Sides seen from one direction only: relight them for the other.
    for a, b, k in [('grass_l', 'grass_r', 1.3), ('dirt_l', 'dirt_r', 1.25), ('wood_l', 'wood_r', 1.6), ('ice_r', 'ice_l', .75),
                    ('innlow_l', 'innlow_r', 1.35), ('trim_l', 'trim_r', 1.25), ('panel_l', 'panel_r', 1.25), ('bluehedge_r', 'bluehedge_l', .75)]:
        t[a] = lit(t[b], k)
    # The sheet has no hell: Avernus is its basalt and ash, fired red.
    for a, b in [('ash1', 'hell1'), ('basalt', 'hell2')]:
        t[b] = recolour(t[a], (18, 20, 58), (52, 66, 142))
    t['hell_l'] = recolour(t['basalt_l'], (14, 14, 48), (40, 48, 116))
    t['hell_r'] = recolour(t['basalt_r'], (8, 8, 30), (26, 30, 78))
    # These sides come out near black on screen; keep them shaded but legible.
    for k, v in [('hedge_r', 1.5), ('basalt_r', 1.7), ('basalt_l', 1.35), ('hell_r', 1.7), ('hell_l', 1.25), ('wood_r', 1.45), ('slate1', 1.25), ('slate2', 1.25)]:
        t[k] = lit(t[k], v)
    names = sorted(t)
    cols = 8
    rows = -(-len(names) // cols)
    out = np.zeros((rows * S, cols * S, 3), np.uint8)
    pos = {}
    for i, n in enumerate(names):
        x, y = i % cols * S, i // cols * S
        out[y:y + S, x:x + S] = t[n]
        pos[n] = [x, y]
    cv2.imwrite(os.path.join(ROOT, 'assets/iso/tiles.png'), out)
    return pos


def cut(name, box):
    x0, y0, x1, y1 = box
    pad = 14
    img = SRC[y0 - pad:y1 + pad, x0 - pad:x1 + pad].copy()
    up = 3
    big = cv2.resize(img, None, fx=up, fy=up, interpolation=cv2.INTER_CUBIC)
    mask = np.full(big.shape[:2], cv2.GC_BGD, np.uint8)
    p = lambda v: int(round((v + pad) * up))
    for shape in SEEDS[name]:
        kind, val = shape[0], shape[-1]
        c = {'fg': cv2.GC_FGD, 'pf': cv2.GC_PR_FGD, 'bg': cv2.GC_BGD}[val]
        if kind == 'e':
            _, cx, cy, rx, ry, _ = shape
            cv2.ellipse(mask, (p(cx), p(cy)), (int(rx * up), int(ry * up)), 0, 0, 360, c, -1)
        else:
            cv2.fillPoly(mask, [np.int32([(p(a), p(b)) for a, b in shape[1]])], c)
    bgd, fgd = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(big, mask, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
    a = ((mask == 1) | (mask == 3)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(a)
    a = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8) * 255
    a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    a = cv2.erode(a, np.ones((3, 3), np.uint8))
    a = cv2.GaussianBlur(a, (5, 5), 0)
    # Keep 2x the sheet's size: stays smooth on dense screens.
    rgba = np.dstack([big, a])
    ys, xs = np.where(a > 40)
    rgba = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return cv2.resize(rgba, None, fx=2 / up, fy=2 / up, interpolation=cv2.INTER_AREA)


exec(open(os.path.join(os.path.dirname(__file__), 'prop_seeds.py')).read())


def props():
    cuts = {n: cut(n, b) for n, b in PROPS.items()}
    # A sliver of the dark backdrop clings to the yellow roof.
    roof = cuts['house'][:cuts['house'].shape[0] * 9 // 20]
    dark = cv2.dilate((roof[..., :3].max(axis=2) < 95).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    dark[:, roof.shape[1] * 2 // 5:] = False
    roof[..., 3][dark] = 0
    # The orange tree stands behind a bush: take the green one, turned orange.
    hsv = cv2.cvtColor(cuts['tree'][..., :3], cv2.COLOR_BGR2HSV)
    leaf = hsv[..., 0] > 28
    hsv[..., 0][leaf] = np.clip((hsv[..., 0][leaf].astype(int) - 28) // -6 + 14, 2, 14)
    cuts['tree_orange'] = np.dstack([cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR), cuts['tree'][..., 3]])
    W, x, y, rh, pos = 640, 0, 0, 0, {}
    for n in sorted(cuts, key=lambda k: -cuts[k].shape[0]):
        h, w = cuts[n].shape[:2]
        if x + w > W:
            x, y, rh = 0, y + rh + 2, 0
        pos[n] = [x, y, w, h]
        x += w + 2
        rh = max(rh, h)
    out = np.zeros((y + rh, W, 4), np.uint8)
    for n, (x, y, w, h) in pos.items():
        out[y:y + h, x:x + w] = cuts[n]
    cv2.imwrite(os.path.join(ROOT, 'assets/iso/props.png'), out)
    return pos


if __name__ == '__main__':
    t, p = build(), props()
    line = lambda d: '\n'.join(f'  {k}: {json.dumps(v)},' for k, v in sorted(d.items()))
    with open(os.path.join(ROOT, 'src/render/isoart.js'), 'w') as f:
        f.write('// Generated by tools/art/cut_iso.py from src/data/build.png — do not edit by hand.\n'
                f'export const FACE = {S}; // side of one square face in assets/iso/tiles.png\n'
                f'export const FACES = {{\n{line(t)}\n}};\n// [x, y, w, h] in assets/iso/props.png\nexport const PROPS = {{\n{line(p)}\n}};\n')
