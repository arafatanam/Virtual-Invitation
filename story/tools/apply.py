"""Write a type's measurements (type-<N>/measure.json) into its type-<N>/js/main.js. Safe to run again after any change.

    python tools/apply.py <N>

All positions are fractions of the painting frame (x across, y down, 0..1). measure.json:
{
  "cardq":  [[x,y] top-left, top-right, bottom-right, bottom-left],   blank card in her hand, B3 (img/b3.webp)
  "thumb":  [[x,y], ...],          outline of her thumb over the card, B3: start below-left, up and over the tip, down
  "river":  [[y,x], ...],          centre line of the river / lane in C1 from y=0 to y=1 (every .1 is plenty)
  "face_a5": [x,y], "face_a5b": [x,y], "face_a6": [x,y],   her face (between eyes and mouth) in A5, A5b, A6
  "push1": 1.86,                   face size A5b / A5 (eye-to-eye distance ratio)
  "push2": 2.32,                   face size A6 / A5b
  "dive":  [x,y],                  a point in the lit room behind her head in A6; the camera flies in there
  "horizon": .562,                 y of the horizon (sea / far bank / hill line) in G1b: the walk's vanishing height
  "walk_end": {"x": .555, "feet": .83, "height": .365},   where the couple stand in G1b: centre x, lowest point, height
  "boat_height": .34               height of the vehicle sprite as a fraction of the frame height (.30 to .36)
}
"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N = int(sys.argv[1])
raw = open(os.path.join(ROOT, f'type-{N}', 'measure.json'), encoding='utf8').read()
m = json.loads(re.sub(r'(?<![\d.])\.(?=\d)', '0.', raw))      # numbers may be written .62, as in the JS
p = os.path.join(ROOT, f'type-{N}', 'js', 'main.js'); s = open(p, encoding='utf8').read()

def f(v): t = f'{v:.4f}'.rstrip('0').rstrip('.'); return t[1:] if t.startswith('0.') else t.replace('-0.', '-.')
def pt(q): return f'[{f(q[0])}, {f(q[1])}]'
def sub(pat, rep):
    global s
    s2, k = re.subn(pat, lambda _: rep, s, flags=re.S)
    assert k == 1, f'pattern not found once: {pat}'; s = s2
def sub_groups(pat, *vals):
    """replace only the captured numbers of a pattern that occurs exactly once"""
    global s
    found = list(re.finditer(pat, s)); assert len(found) == 1, f'pattern not found once: {pat}'
    mm = found[0]; out, pos = s[:mm.start()], mm.start()
    for i, v in enumerate(vals, 1): out += s[pos:mm.start(i)] + v; pos = mm.end(i)
    s = out + s[pos:]

sub(r'const CARDQ = \[.*?\];', 'const CARDQ = [' + ', '.join(pt(q) for q in m['cardq']) + '];')
sub(r'const THUMB = \[.*?\];', 'const THUMB = [' + ', '.join(pt(q) for q in m['thumb']) + '];')
riv = sorted(m['river']); first, last = riv[0][1], riv[-1][1]
riv = [[-.3, first]] + ([[0, first]] if riv[0][0] > 0 else []) + riv + [[1.3, last], [1.6, last]]
sub(r'const RIV = \[.*?\];', 'const RIV = [' + ', '.join(pt(q) for q in riv) + '];')
sub(r'const a = P\(\[[^\]]*\]\), b = P\(\[[^\]]*\]\), c = P\(\[[^\]]*\]\);',
    f"const a = P({pt(m['face_a5'])}), b = P({pt(m['face_a5b'])}), c = P({pt(m['face_a6'])});")
sub_groups(r'lerp\(1 \+ \.05 \* ss\(\.2, 3\.2, dp\), ([\d.]+), e1\)', f(m['push1']))
sub_groups(r'push\(lerp\(1, ([\d.]+), e2\), b,', f(m['push2']))
sub_groups(r'2\.2 \* dive \* dive, PX\(([\d.]+)\), PY\(([\d.]+)\)\)', f(m['dive'][0]), f(m['dive'][1]))
sub_groups(r'HOR = ([\d.]+);', f(m['horizon']))
w = m['walk_end']
sub_groups(r'const hgt = ([\d.]+) / z, feet = HOR \+ \(([\d.]+) - HOR\) / z', f(w['height']), f(w['feet']))
sub_groups(r'sprite\(walkers, ([\d.]+) \+ \(', f(w['x']))
sub_groups(r'PX\(([\d.]+)\) - sw / 2', f(w['x']))
sub_groups(r'by \+ Math\.sin\(t \* 1\.3\) \* \.003, ([\d.]+),', f(m['boat_height']))
s = re.sub(r'feet at [\d.]+, [\d.]+ of the frame tall', f"feet at {f(w['feet'])}, {f(w['height'])} of the frame tall", s)
open(p, 'w', encoding='utf8').write(s)
print(f'type-{N}/js/main.js updated')
