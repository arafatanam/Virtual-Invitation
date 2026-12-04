"""Build a new type from an uploaded image set, everything except the measurements.

    python tools/build.py <N> <slug>            e.g.  python tools/build.py 3 dhaka
    python tools/build.py <N> <slug> --fade-right   (only if the walking couple, image 18, is cut by the right edge)

Reads   uploads/type-<N>-<slug>/1..21.(jpg|jpeg|png|webp)   (numbered in prompt order)
Writes  type-<N>/            the page (copied from type-2 the first time; never overwritten afterwards)
        type-<N>/img/*.webp  the shipped pictures
        _work/type-<N>/      previews and measuring grids for checking (git-ignored)

What it does on its own:
  - plain light bands that Gemini sometimes leaves along an edge are cropped off. Pictures that cross-fade into each
    other are cropped together (3-7, 10-12, 15-16, 19-21) so they stay aligned, then scaled back to 1080 x 1935
  - checks that each of those groups really is aligned and warns if not
  - cuts out the vehicle (14), the garland (17) and the walking couple (18) from their white backgrounds, including
    white pockets enclosed by the figures (between the couple's joined hands, between wheel spokes)
"""
import os, sys, glob, shutil, re
import numpy as np, cv2
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N, SLUG = int(sys.argv[1]), sys.argv[2]
FADE_RIGHT = '--fade-right' in sys.argv
SRC = os.path.join(ROOT, 'uploads', f'type-{N}-{SLUG}')
TYPE = os.path.join(ROOT, f'type-{N}')
IMG = os.path.join(TYPE, 'img')
WORK = os.path.join(ROOT, '_work', f'type-{N}')
os.makedirs(WORK, exist_ok=True)
OUT_W, OUT_H = 1080, 1935
R = OUT_W / OUT_H

NAMES = {2: 'cover', 3: 'a1', 4: 'a2', 5: 'a3', 6: 'a4', 7: 'a5', 8: 'a5b', 9: 'a6', 10: 'b1', 11: 'b2', 12: 'b3',
         13: 'c1', 15: 'd1', 16: 'd2', 19: 'g1', 20: 'g1b', 21: 'g2'}
GROUPS = [[3, 4, 5, 6, 7], [10, 11, 12], [15, 16], [19, 20, 21], [2], [8], [9], [13]]

# ---------------------------------------------------------------- the uploads
def find(n):
    for f in glob.glob(os.path.join(SRC, f'{n}.*')):
        if f.lower().rsplit('.', 1)[-1] in ('jpg', 'jpeg', 'png', 'webp'): return f
missing = [n for n in range(1, 22) if not find(n)]
if missing: sys.exit(f'missing in {SRC}: ' + ', '.join(map(str, missing)))
load = lambda n: cv2.imread(find(n), cv2.IMREAD_COLOR)

# ---------------------------------------------------------------- the page skeleton
if not os.path.exists(TYPE):
    base = os.path.join(ROOT, 'type-2')
    shutil.copytree(base, TYPE, ignore=shutil.ignore_patterns('img'))
    os.makedirs(IMG)
    p = os.path.join(TYPE, 'index.html'); s = open(p, encoding='utf8').read().replace('/type-2/', f'/type-{N}/')
    open(p, 'w', encoding='utf8', newline='').write(s)
    print(f'type-{N}/ created from type-2')
os.makedirs(IMG, exist_ok=True)

# ---------------------------------------------------------------- bands
def plain(line):
    """a row/column that is a flat, light, unpainted band"""
    med = np.median(line, axis=0)
    if med.min() < 190 or med.max() - med.min() > 40: return False
    return (np.abs(line.astype(int) - med).sum(1) < 18).mean() > .97

def bands(im):
    H, W = im.shape[:2]
    def run(get, n):
        k = 0
        while k < n // 4 and plain(get(k)): k += 1
        return k + (3 if k else 0)              # and the soft seam just inside it
    return [run(lambda k: im[k], H), run(lambda k: im[H - 1 - k], H),
            run(lambda k: im[:, k], W), run(lambda k: im[:, W - 1 - k], W)]   # top, bottom, left, right

def fit_box(H, W, t, b, l, r):
    """the largest 1080:1935 box inside the band-free area, centred in it"""
    x0, y0, x1, y1 = l, t, W - r, H - b
    w, h = x1 - x0, y1 - y0
    if w / h > R: nw = round(h * R); x0 += (w - nw) // 2; x1 = x0 + nw
    else: nh = round(w / R); y0 += (h - nh) // 2; y1 = y0 + nh
    return x0, y0, x1, y1

def aligned(a, b):
    s = .5; a = cv2.resize(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), None, fx=s, fy=s); b = cv2.resize(cv2.cvtColor(b, cv2.COLOR_BGR2GRAY), None, fx=s, fy=s)
    o = cv2.SIFT_create(3000); ka, da = o.detectAndCompute(a, None); kb, db = o.detectAndCompute(b, None)
    if da is None or db is None: return None
    m = [x for x, y in cv2.BFMatcher().knnMatch(da, db, k=2) if x.distance < .7 * y.distance]
    if len(m) < 12: return None
    M, _ = cv2.estimateAffine2D(np.float32([ka[x.queryIdx].pt for x in m]), np.float32([kb[x.trainIdx].pt for x in m]), ransacReprojThreshold=3)
    if M is None: return None
    return float(np.hypot(*M[:, 0])), float(M[0, 2] / s), float(M[1, 2] / s)

report = []
for grp in GROUPS:
    ims = {n: load(n) for n in grp}
    H, W = ims[grp[0]].shape[:2]
    if any(im.shape[:2] != (H, W) for im in ims.values()):
        report.append(f'WARNING {grp}: not all the same size: ' + str({n: im.shape[:2] for n, im in ims.items()}))
        for n in grp: ims[n] = cv2.resize(ims[n], (W, H), interpolation=cv2.INTER_AREA)
    bs = np.array([bands(im) for im in ims.values()]).max(0)
    box = fit_box(H, W, *bs)
    if bs.any(): report.append(f'{grp}: plain band cropped (top, bottom, left, right px) = {bs.tolist()}')
    for n in grp[1:]:
        r = aligned(ims[grp[0]], ims[n])
        if r is None: report.append(f'WARNING {grp[0]} -> {n}: could not check alignment')
        elif abs(r[0] - 1) > .01 or abs(r[1]) > 6 or abs(r[2]) > 6:
            report.append(f'WARNING {grp[0]} -> {n}: NOT aligned (scale {r[0]:.3f}, shift {r[1]:.0f},{r[2]:.0f} px); the cross-fade will ghost')
    for n, im in ims.items():
        x0, y0, x1, y1 = box
        Image.fromarray(cv2.cvtColor(im[y0:y1, x0:x1], cv2.COLOR_BGR2RGB)).resize((OUT_W, OUT_H), Image.LANCZOS) \
            .save(os.path.join(IMG, NAMES[n] + '.webp'), 'WEBP', quality=74, method=6)

# ---------------------------------------------------------------- cut-outs
def cutout(n, pockets, fade_right=False):
    im = load(n); H, W = im.shape[:2]
    near = (im.min(2) >= 238) & ((im.max(2).astype(int) - im.min(2)) < 14)
    k, cc = cv2.connectedComponents(near.astype(np.uint8), connectivity=4)
    bg = set(np.unique(np.concatenate([cc[0], cc[-1], cc[:, 0], cc[:, -1]]))) - {0}
    if pockets:                                   # neutral-white pockets enclosed by the figure; ivory fabric is warmer
        for i in range(1, k):
            if i in bg: continue
            m = cc == i
            if m.sum() < 150: continue
            b, g, r = im[m].reshape(-1, 3).mean(0)
            if min(b, g, r) >= 248 and abs(b - r) < 4: bg.add(i)
    a = (~np.isin(cc, list(bg))).astype(np.uint8) * 255
    a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    a = cv2.erode(a, np.ones((3, 3), np.uint8)); a = cv2.GaussianBlur(a, (0, 0), 1.2).astype(np.float32)
    edges = {'top': a[0].max(), 'bottom': a[-1].max(), 'left': a[:, 0].max(), 'right': a[:, -1].max()}
    cut = [e for e, v in edges.items() if v > 60 and not (n == 17 and e in ('left', 'right'))]   # the garland runs edge to edge
    if fade_right and a[:, -3:].max() > 60:      # a hem cut by the right edge: taper it into a soft sheer tail
        rows = np.where(a[:, -3:].max(1) > 60)[0]; y0, y1 = rows.min(), rows.max()
        xx = np.arange(W)[None].astype(np.float32); yy = np.arange(H)[:, None].astype(np.float32)
        L = 300; t = np.clip((xx - (W - L)) / L, 0, 1); cy = y0 + (y1 - y0) * .62
        half = (y1 - y0) / 2 * (1 - t ** 1.3) + 1
        wy = np.clip((yy - (y0 - 260)) / 300, 0, 1); wy = wy * wy * (3 - 2 * wy)
        tail = np.clip((half - np.abs(yy - cy)) / 90, 0, 1) ** .5
        a = a * (1 - wy * (1 - (1 - t) ** 1.3 * np.where(yy > cy, tail, 1.0))); a = cv2.GaussianBlur(a, (0, 0), 1.0)
        cut.remove('right')
    if cut: report.append(f'WARNING image {n}: the figure touches the {", ".join(cut)} edge; it will look sliced off'
                          + (' (try --fade-right)' if n == 18 and 'right' in cut else ' (regenerate it with a margin)'))
    ys, xs = np.where(a > 8); Y0, Y1, X0, X1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgba = np.dstack([im, a.clip(0, 255).astype(np.uint8)])[Y0:Y1, X0:X1]
    chk = np.full(rgba.shape[:2] + (3,), (60, 90, 60), np.uint8); al = rgba[..., 3:] / 255.
    cv2.imwrite(os.path.join(WORK, f'cut_{n}.jpg'), cv2.resize((rgba[..., :3] * al + chk * (1 - al)).astype(np.uint8), None, fx=.4, fy=.4))
    return Image.fromarray(cv2.cvtColor(rgba, cv2.COLOR_BGRA2RGBA))

for n, name, h in [(14, 'boat', 1580), (18, 'couple', 1400)]:
    im = cutout(n, True, FADE_RIGHT and n == 18)
    im.resize((round(im.width * h / im.height), h), Image.LANCZOS).save(os.path.join(IMG, name + '.webp'), 'WEBP', quality=78, method=6)
im = cutout(17, False)
im.resize((1400, round(im.height * 1400 / im.width)), Image.LANCZOS).save(os.path.join(IMG, 'garland.webp'), 'WEBP', quality=78, method=6)

# ---------------------------------------------------------------- previews and measuring grids
def grid(name, out, x0, y0, x1, y1, step):
    im = Image.open(os.path.join(IMG, name + '.webp')).convert('RGB'); W, H = im.size
    c = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H))); sc = 900 / max(c.size)
    c = c.resize((int(c.size[0] * sc), int(c.size[1] * sc))); from PIL import ImageDraw; d = ImageDraw.Draw(c)
    k = np.ceil(x0 / step - 1e-9)
    while k * step <= x1 + 1e-9:
        X = (k * step - x0) * W * sc; d.line([(X, 0), (X, c.size[1])], fill=(255, 0, 0)); d.text((X + 2, 2), f'{k * step:.3f}', fill=(255, 0, 0)); k += 1
    k = np.ceil(y0 / step - 1e-9)
    while k * step <= y1 + 1e-9:
        Y = (k * step - y0) * H * sc; d.line([(0, Y), (c.size[0], Y)], fill=(0, 0, 255)); d.text((2, Y + 2), f'{k * step:.3f}', fill=(0, 0, 255)); k += 1
    c.save(os.path.join(WORK, out), quality=86)
grid('b3', 'm_b3_card.jpg', .4, .25, 1, .7, .025)
grid('a5', 'm_a5.jpg', .5, .15, 1, .65, .025)
grid('a5b', 'm_a5b.jpg', .25, .15, .85, .65, .025)
grid('a6', 'm_a6.jpg', 0, 0, 1, 1, .05)
grid('c1', 'm_c1.jpg', 0, 0, 1, 1, .05)
grid('g1b', 'm_g1b.jpg', .15, .3, .85, 1, .025)

files = sorted(glob.glob(os.path.join(IMG, '*.webp')))
th = [Image.open(f).convert('RGB') for f in files]
S = Image.new('RGB', (7 * 200, ((len(th) + 6) // 7) * 360), 'gray')
for i, t in enumerate(th): t.thumbnail((196, 356)); S.paste(t, ((i % 7) * 200, (i // 7) * 360))
S.save(os.path.join(WORK, 'sheet.jpg'), quality=85)
print('\n'.join(report) or 'no bands, everything aligned, no cut-out touches an edge')
print(f'total {sum(os.path.getsize(f) for f in files) / 1e6:.2f} MB in type-{N}/img;  previews in _work/type-{N}/')
