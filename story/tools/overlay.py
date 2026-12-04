"""Check the walk's end point: paste the walking couple (img/couple.webp) onto G1b at the measure.json walk_end, half
transparent, and save _work/type-<N>/overlay.jpg. When the numbers are right the two couples sit on top of each other
with no double image.

    python tools/overlay.py <N>                      uses walk_end from type-<N>/measure.json
    python tools/overlay.py <N> <x> <feet> <height>  try other numbers
"""
import json, os, re, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N = int(sys.argv[1]); T = os.path.join(ROOT, f'type-{N}')
if len(sys.argv) > 4: x, feet, h = map(float, sys.argv[2:5])
else: w = json.loads(re.sub(r'(?<![\d.])\.(?=\d)', '0.', open(os.path.join(T, 'measure.json'), encoding='utf8').read()))['walk_end']; x, feet, h = w['x'], w['feet'], w['height']
g = Image.open(os.path.join(T, 'img', 'g1b.webp')).convert('RGBA'); c = Image.open(os.path.join(T, 'img', 'couple.webp')).convert('RGBA')
IW, IH = g.size; hh = round(h * IH); ww = round(c.width * hh / c.height)
lay = Image.new('RGBA', g.size, (0, 0, 0, 0)); lay.paste(c.resize((ww, hh), Image.LANCZOS), (round(x * IW - ww / 2), round(feet * IH - hh)))
out = Image.blend(g, Image.alpha_composite(g, lay), .55).convert('RGB')
y0 = max(0, round((feet - h) * IH) - 120); out = out.crop((0, y0, IW, min(IH, round(feet * IH) + 120)))
os.makedirs(os.path.join(ROOT, '_work', f'type-{N}'), exist_ok=True)
out.save(os.path.join(ROOT, '_work', f'type-{N}', 'overlay.jpg'), quality=86); print('saved _work/type-%d/overlay.jpg' % N)
