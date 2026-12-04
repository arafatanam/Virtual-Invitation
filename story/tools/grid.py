"""Crop part of a shipped picture and draw a labelled grid of painting fractions over it, for measuring.

    python tools/grid.py <N> <picture> <x0> <y0> <x1> <y1> [step]     e.g.  python tools/grid.py 3 b3 .6 .4 .8 .6 .01

Saves _work/type-<N>/grid_<picture>.jpg (900 px on its long side). Red lines are x, blue lines are y.
"""
import math, os, sys
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N, name = int(sys.argv[1]), sys.argv[2]
x0, y0, x1, y1 = map(float, sys.argv[3:7]); step = float(sys.argv[7]) if len(sys.argv) > 7 else .05
im = Image.open(os.path.join(ROOT, f'type-{N}', 'img', name + '.webp')).convert('RGB'); W, H = im.size
c = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H))); sc = 900 / max(c.size)
c = c.resize((int(c.size[0] * sc), int(c.size[1] * sc))); d = ImageDraw.Draw(c)
k = math.ceil(x0 / step - 1e-9)
while k * step <= x1 + 1e-9:
    X = (k * step - x0) * W * sc; d.line([(X, 0), (X, c.size[1])], fill=(255, 0, 0)); d.text((X + 2, 2), f'{k * step:.3f}', fill=(255, 0, 0)); k += 1
k = math.ceil(y0 / step - 1e-9)
while k * step <= y1 + 1e-9:
    Y = (k * step - y0) * H * sc; d.line([(0, Y), (c.size[0], Y)], fill=(0, 0, 255)); d.text((2, Y + 2), f'{k * step:.3f}', fill=(0, 0, 255)); k += 1
os.makedirs(os.path.join(ROOT, '_work', f'type-{N}'), exist_ok=True)
c.save(os.path.join(ROOT, '_work', f'type-{N}', f'grid_{name}.jpg'), quality=86)
print(f'saved _work/type-{N}/grid_{name}.jpg  (crop {x0}-{x1} x {y0}-{y1}, {sc:.3f} screen px per picture px)')
