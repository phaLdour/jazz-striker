"""
Deterministic compositions built from the existing assets (no new raw art):
story panels (cut_*), HUD icons + logos, and temporary stage backgrounds for
stages 3-5. Used by build_art.py (sections: panels, hud, tempbg).

Everything is drawn with PIL/numpy from assets/ + src/data/rigs.json, seeded
so a rebuild produces identical files.
"""
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'assets')
W, H = 1920, 1080

CREAM = (243, 233, 210)
INK = (22, 19, 15)
GOLD = (201, 162, 39)
BURG = (107, 31, 42)
TEAL = (47, 111, 115)
ROSE = (201, 123, 132)

FONT_DIR = '/usr/share/fonts/truetype'


def font(name, size):
    paths = {
        'display': f'{FONT_DIR}/google-fonts/Poppins-Bold.ttf',
        'serif_i': f'{FONT_DIR}/dejavu/DejaVuSerif-BoldItalic.ttf',
        'free_serif': f'{FONT_DIR}/freefont/FreeSerifBold.ttf',
    }
    for p in (paths.get(name), f'{FONT_DIR}/dejavu/DejaVuSans-Bold.ttf'):
        if p and os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


# ----------------------------------------------------------------------------
# asset access
# ----------------------------------------------------------------------------

_cache = {}


def asset(m, pid):
    if pid not in _cache:
        _cache[pid] = Image.open(os.path.join(ASSETS, m['images'][pid]['src'])).convert('RGBA')
    return _cache[pid]


def raw(name):
    return Image.open(os.path.join(ROOT, 'raw', name)).convert('RGB')


def fit_height(im, h):
    k = h / im.height
    return im.resize((max(1, int(round(im.width * k))), int(h)), Image.LANCZOS)


# ----------------------------------------------------------------------------
# rig renderer (same maths as the engine's Puppet: bone tree, pivots on joints)
# ----------------------------------------------------------------------------

def _world(bones, pose):
    by = {b['name']: b for b in bones}
    out = {}
    for b in bones:
        p = by.get(b['parent']) if b['parent'] else None
        lx, ly = b['x'], b['y']
        lr = b.get('rot', 0) + pose.get(b['name'], 0)
        if not p:
            out[b['name']] = (lx, ly, lr)
            continue
        px, py, pr = out[p['name']]
        c, s = math.cos(pr), math.sin(pr)
        out[b['name']] = (px + lx * c - ly * s, py + lx * s + ly * c, pr + lr)
    return out


def rig_layer(m, rigs, name, height, pose=None, face='neutral', mirror=False, root_rot=0.0):
    """Render a character rig at `height` px (feet at the bottom-centre origin). Returns
    (RGBA image, (ox, oy)) where (ox, oy) is the pixel of the feet/origin inside the image."""
    rig = rigs[name]
    pose = dict(pose or {})
    scale = height / rig['height']
    bones = [dict(b) for b in rig['bones']]
    heads = rig.get('heads', {})
    head_img = heads.get(face) or heads.get('neutral')
    wt = _world(bones, pose)
    # canvas big enough for any pose
    size = int(height * 2.2)
    cw, ch = size, size
    ox, oy = cw // 2, int(ch * 0.8)
    canvas = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    for b in sorted(bones, key=lambda b: b['z']):
        img_id = b.get('image')
        if not img_id:
            continue
        if b['name'] == 'head' and head_img:
            img_id = head_img
        if img_id not in m['images']:
            continue
        im = asset(m, img_id)
        e = m['images'][img_id]
        pv = e['pivot']
        x, y, r = wt[b['name']]
        r += root_rot
        # rotate world position by root_rot about the origin
        cr, sr = math.cos(root_rot), math.sin(root_rot)
        x, y = x * cr - y * sr, x * sr + y * cr
        sw, sh = max(1, int(round(im.width * scale))), max(1, int(round(im.height * scale)))
        ims = im.resize((sw, sh), Image.LANCZOS)
        rot = ims.rotate(-math.degrees(r), resample=Image.BICUBIC, expand=True)
        cx, cy = pv[0] * sw, pv[1] * sh
        dx, dy = cx - sw / 2, cy - sh / 2
        c_, s_ = math.cos(r), math.sin(r)
        nx = rot.width / 2 + dx * c_ - dy * s_
        ny = rot.height / 2 + dx * s_ + dy * c_
        canvas.alpha_composite(rot, (int(round(ox + x * scale - nx)), int(round(oy + y * scale - ny))))
    if mirror:
        canvas = canvas.transpose(Image.FLIP_LEFT_RIGHT)
        ox = cw - ox
    return canvas, (ox, oy)


POSES = {
    'stand': {},
    'trumpet_up': {'arm_upper_front': -2.1, 'arm_lower_front': -1.0, 'instrument': 1.0, 'arm_upper_back': 0.3, 'head': -0.15},
    'bow': {'torso': 0.55, 'head': 0.15, 'arm_upper_front': 0.5, 'arm_lower_front': 0.3, 'arm_upper_back': -0.9, 'arm_lower_back': -0.8,
            'leg_upper_back': 0.12, 'leg_lower_back': -0.1, 'arm_upper_front2': 0.4, 'arm_upper_back2': -0.5},
    'defeated': {'torso': 0.35, 'head': 0.45, 'arm_upper_front': 0.5, 'arm_lower_front': 0.3, 'arm_upper_back': 0.4, 'arm_lower_back': 0.2,
                 'leg_upper_front': -0.25, 'leg_lower_front': 0.5, 'leg_upper_back': 0.2, 'leg_lower_back': 0.3, 'skirt': 0.05,
                 'arm_upper_front2': 0.7, 'arm_upper_back2': 0.6},
    'menace': {'torso': -0.12, 'head': -0.1, 'arm_upper_front': -0.9, 'arm_lower_front': -1.0, 'arm_upper_back': 0.4, 'arm_lower_back': -0.6},
    'cocky': {'torso': -0.06, 'head': -0.12, 'arm_upper_front': -0.6, 'arm_lower_front': -1.3, 'arm_upper_back': 0.5, 'arm_lower_back': -0.4,
              'leg_upper_front': -0.15, 'leg_lower_front': 0.1},
}


# ----------------------------------------------------------------------------
# drawing helpers
# ----------------------------------------------------------------------------

def gradient(w, h, top, bottom):
    t = np.linspace(0, 1, h)[:, None, None]
    a = np.array(top, np.float32)[None, None, :]
    b = np.array(bottom, np.float32)[None, None, :]
    return Image.fromarray(np.repeat(a + (b - a) * t, w, axis=1).astype(np.uint8), 'RGB')


def darken(im, k):
    return Image.eval(im.convert('RGB'), lambda v: int(v * k))


def tint(im, color, amount):
    solid = Image.new('RGB', im.size, color)
    return Image.blend(im.convert('RGB'), solid, amount)


def multiply(im, color):
    return ImageChops.multiply(im.convert('RGB'), Image.new('RGB', im.size, color))


def spotlight(base, apex, foot_x, foot_w, color=(255, 236, 180), alpha=0.28, blur=30):
    """Additive cone of light from `apex` widening to `foot_w` at the bottom of the image."""
    w, h = base.size
    lay = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(lay)
    d.polygon([apex, (foot_x - foot_w / 2, h + 40), (foot_x + foot_w / 2, h + 40)], fill=int(255 * alpha))
    lay = lay.filter(ImageFilter.GaussianBlur(blur))
    col = Image.new('RGB', (w, h), color)
    out = base.convert('RGB').copy()
    out = Image.composite(ImageChops.screen(out, col), out, lay)
    return out


def floor_pool(base, cx, cy, rx, ry, color=(255, 236, 180), alpha=0.35, blur=40):
    w, h = base.size
    lay = Image.new('L', (w, h), 0)
    ImageDraw.Draw(lay).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=int(255 * alpha))
    lay = lay.filter(ImageFilter.GaussianBlur(blur))
    col = Image.new('RGB', (w, h), color)
    out = base.convert('RGB')
    return Image.composite(ImageChops.screen(out, col), out, lay)


def vignette(im, strength=0.6, power=2.2):
    w, h = im.size
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2) / math.sqrt(2)
    k = 1 - strength * np.clip(r, 0, 1) ** power
    arr = np.array(im.convert('RGB')).astype(np.float32) * k[..., None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')


def grain(im, seed, amount=10):
    rng = np.random.RandomState(seed)
    arr = np.array(im.convert('RGB')).astype(np.float32)
    n = rng.normal(0, amount, arr.shape[:2])[..., None]
    return Image.fromarray(np.clip(arr + n, 0, 255).astype(np.uint8), 'RGB')


def rain(im, seed, count=900, color=(210, 225, 255), alpha=0.35):
    rng = np.random.RandomState(seed)
    w, h = im.size
    lay = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for _ in range(count):
        x, y = rng.uniform(-100, w), rng.uniform(-50, h)
        L = rng.uniform(18, 46)
        a = int(255 * alpha * rng.uniform(0.4, 1.0))
        d.line([(x, y), (x - L * 0.18, y + L)], fill=color + (a,), width=2)
    out = im.convert('RGBA')
    out.alpha_composite(lay)
    return out.convert('RGB')


def shadow(sprite, blur=16, alpha=150, dx=0, dy=0):
    sh = Image.new('RGBA', sprite.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, alpha), (0, 0), sprite.split()[3])
    return sh.filter(ImageFilter.GaussianBlur(blur))


def place(base, sprite, x, y, anchor=(0.5, 1.0), drop=True):
    """Composite `sprite` so that its anchor (fraction) lands at (x, y)."""
    px = int(round(x - sprite.width * anchor[0]))
    py = int(round(y - sprite.height * anchor[1]))
    if drop:
        base.alpha_composite(shadow(sprite), (px + 14, py + 18))
    base.alpha_composite(sprite, (px, py))


def ground_shadow(base, cx, cy, rx, ry, alpha=110):
    lay = Image.new('RGBA', base.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(0, 0, 0, alpha))
    base.alpha_composite(lay.filter(ImageFilter.GaussianBlur(10)))


def curtain(w, h, color=BURG, seed=1):
    """Theatre curtain: vertical folds with soft highlights, darker at the top."""
    rng = np.random.RandomState(seed)
    xx = np.arange(w)[None, :]
    yy = np.arange(h)[:, None]
    folds = 0.55 + 0.45 * np.cos(xx / w * math.pi * 2 * 22 + np.sin(xx / 120.0) * 0.8)
    folds = folds ** 1.4
    top = 0.55 + 0.45 * np.clip(yy / (h * 0.55), 0, 1)
    k = (0.35 + 0.65 * folds) * top
    base = np.array(color, np.float32)[None, None, :] * k[..., None]
    base += rng.normal(0, 3, base.shape)
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), 'RGB')


def finish(im, seed, vig=0.55, gr=9):
    return grain(vignette(im, vig), seed, gr)


# ----------------------------------------------------------------------------
# story panels
# ----------------------------------------------------------------------------

def stage_plate(m, boss):
    """A 1920x1080 backdrop for a boss: painted stage if we have one, else a themed set."""
    if boss in ('axeman', 'guitarist'):
        return asset(m, f'bg_{boss}_1').convert('RGB').resize((W, H), Image.LANCZOS)
    if boss == 'drummer':
        alley = raw('bg_axeman_full.jpg').resize((W, H), Image.LANCZOS)
        im = multiply(alley, (255, 190, 120))
        im = darken(im, 0.7)
        im = spotlight(im, (W * 0.5, -80), W * 0.5, 1300, (255, 215, 140), 0.35)
        return im
    if boss == 'bassist':
        roof = raw('bg_guitarist_full.jpg').resize((W, H), Image.LANCZOS)
        im = tint(roof, (30, 80, 90), 0.35)
        im = darken(im, 0.75)
        fog = gradient(W, H, (0, 0, 0), (170, 195, 200))
        fa = np.linspace(0, 1, H)[:, None] ** 2.2 * 0.75
        im = Image.composite(fog, im, Image.fromarray((fa * 255).astype(np.uint8).repeat(W, axis=1), 'L'))
        return im
    # vocalist: burgundy curtains + stage
    im = curtain(W, H)
    im = spotlight(im, (W * 0.3, -60), W * 0.42, 900, (255, 240, 200), 0.3)
    im = spotlight(im, (W * 0.7, -60), W * 0.58, 900, (255, 240, 200), 0.3)
    stage = raw('bg_guitarist_full.jpg')
    strip = stage.crop((0, int(stage.height * 0.78), stage.width, stage.height)).resize((W, 300), Image.LANCZOS)
    strip = multiply(strip, (255, 220, 190))
    im.paste(strip, (0, H - 300))
    ImageDraw.Draw(im).rectangle([0, H - 304, W, H - 296], fill=INK)
    return im


def panel_boss(m, rigs, boss, outro):
    seed = hash(boss) % 1000 + (7 if outro else 0)
    seed = sum(ord(c) for c in boss) + (7 if outro else 0)
    im = stage_plate(m, boss)
    im = darken(im, 0.78)
    floor_y = 950
    bx, sx = 1330, 560
    im = spotlight(im, (bx - 100, -80), bx, 900, (255, 236, 180), 0.32)
    im = spotlight(im, (sx + 80, -80), sx, 700, (255, 236, 180), 0.22)
    im = floor_pool(im, bx, floor_y, 380, 60)
    im = floor_pool(im, sx, floor_y, 260, 45, alpha=0.25)
    out = im.convert('RGBA')
    ground_shadow(out, bx, floor_y + 6, 220, 26)
    ground_shadow(out, sx, floor_y + 6, 120, 18)
    bh = {'axeman': 640, 'guitarist': 660, 'drummer': 520, 'bassist': 700, 'vocalist': 720}[boss]
    if outro:
        blay, (ox, oy) = rig_layer(m, rigs, boss, bh, POSES['defeated'], face='hurt', mirror=True)
        slay, (sox, soy) = rig_layer(m, rigs, 'striker', 420, POSES['cocky'], face='determined')
    else:
        blay, (ox, oy) = rig_layer(m, rigs, boss, bh, POSES['menace'], face='shout' if boss in ('axeman', 'vocalist') else 'neutral', mirror=True)
        slay, (sox, soy) = rig_layer(m, rigs, 'striker', 420, POSES['trumpet_up'], face='determined')
    out.alpha_composite(shadow(blay, 18, 120), (bx - ox + 20, floor_y - oy + 14))
    out.alpha_composite(blay, (bx - ox, floor_y - oy))
    out.alpha_composite(shadow(slay, 14, 120), (sx - sox + 14, floor_y - soy + 10))
    out.alpha_composite(slay, (sx - sox, floor_y - soy))
    return finish(out.convert('RGB'), seed)


def panel_intro_1(m):
    im = raw('bg_axeman_full.jpg').resize((W, H), Image.LANCZOS)
    im = darken(tint(im, (20, 30, 60), 0.25), 0.66)
    im = spotlight(im, (520, -60), 420, 600, (220, 230, 255), 0.3)
    out = im.convert('RGBA')
    st = fit_height(asset(m, 'striker_master'), 520)
    ground_shadow(out, 430, 950, 140, 20)
    place(out, st, 430, 950)
    im = rain(out.convert('RGB'), 11, count=1400)
    return finish(im, 101, vig=0.65)


def panel_intro_2(m):
    """Poster wall: torn boss posters over the alley's brick wall."""
    src = raw('bg_axeman_full.jpg')
    brick = src.crop((0, 60, 560, 420)).resize((W, H), Image.LANCZOS)
    brick = darken(brick.filter(ImageFilter.GaussianBlur(1.2)), 0.8)
    out = brick.convert('RGBA')
    rng = np.random.RandomState(22)
    bosses = ['axeman', 'guitarist', 'drummer', 'bassist', 'vocalist']
    order = [1, 3, 0, 4, 2]   # z-order: middle posters on top
    posters = {}
    for i, b in enumerate(bosses):
        por = asset(m, f'por_{b}_neutral').convert('RGB')
        pw, ph = 380, 500
        p = Image.new('RGB', (pw, ph), (232, 220, 190))
        d = ImageDraw.Draw(p)
        d.rectangle([14, 14, pw - 14, ph - 14], outline=BURG, width=6)
        face = por.resize((pw - 60, pw - 60), Image.LANCZOS)
        face = tint(face, (232, 220, 190), 0.2)
        p.paste(face, (30, 40))
        f = font('display', 46)
        d.text((pw / 2, ph - 96), 'WANTED', fill=BURG, font=f, anchor='mm')
        f2 = font('display', 30)
        d.text((pw / 2, ph - 44), b.upper(), fill=INK, font=f2, anchor='mm')
        # torn edge mask + aging
        mask = Image.new('L', (pw, ph), 255)
        md = ImageDraw.Draw(mask)
        pts = []
        for k in range(0, pw, 24):
            pts.append((k, ph - rng.uniform(0, 26)))
        pts += [(pw, ph), (pw, 0), (0, 0)]
        md.polygon(pts, fill=255)
        md.polygon([(0, ph)] + [(k, ph - rng.uniform(0, 26)) for k in range(0, pw, 24)] + [(pw, ph)], fill=0)
        # a corner torn off
        cx = rng.choice([0, pw])
        md.polygon([(cx, 0), (cx + (60 if cx == 0 else -60), 0), (cx, rng.uniform(60, 120))], fill=0)
        p = multiply(p, (255, 245, 225))
        pa = p.convert('RGBA')
        pa.putalpha(mask)
        posters[b] = pa
    xs = [90, 440, 790, 1140, 1490]
    for i in order:
        b = bosses[i]
        pa = posters[b]
        ang = float(rng.uniform(-7, 7))
        rot = pa.rotate(ang, resample=Image.BICUBIC, expand=True)
        y = int(160 + rng.uniform(0, 120))
        out.alpha_composite(shadow(rot, 10, 140), (xs[i] + 10, y + 12))
        out.alpha_composite(rot, (xs[i], y))
    im = spotlight(out.convert('RGB'), (W / 2, -200), W / 2, 2600, (255, 230, 170), 0.18, blur=60)
    return finish(im, 102, vig=0.6)


def panel_intro_3(m, rigs):
    im = raw('bg_guitarist_full.jpg').resize((W, H), Image.LANCZOS)
    im = darken(im, 0.45)
    im = spotlight(im, (W / 2, -100), W / 2, 1000, (255, 240, 190), 0.42)
    im = floor_pool(im, W / 2, 960, 420, 60, alpha=0.45)
    out = im.convert('RGBA')
    ground_shadow(out, W / 2, 966, 200, 26)
    lay, (ox, oy) = rig_layer(m, rigs, 'striker', 720, POSES['trumpet_up'], face='determined')
    out.alpha_composite(shadow(lay, 18, 130), (W // 2 - ox + 16, 960 - oy + 14))
    out.alpha_composite(lay, (W // 2 - ox, 960 - oy))
    return finish(out.convert('RGB'), 103)


def panel_ending_1(m, rigs):
    im = curtain(W, H, BURG, 3)
    stage = raw('bg_guitarist_full.jpg')
    strip = stage.crop((0, int(stage.height * 0.78), stage.width, stage.height)).resize((W, 260), Image.LANCZOS)
    im.paste(multiply(strip, (255, 220, 190)), (0, H - 260))
    ImageDraw.Draw(im).rectangle([0, H - 264, W, H - 256], fill=INK)
    for k in range(3):
        im = spotlight(im, (380 + k * 580, -80), 380 + k * 580, 900, (255, 240, 200), 0.28)
    out = im.convert('RGBA')
    cast = [('striker', 400), ('axeman', 520), ('guitarist', 540), ('drummer', 420), ('bassist', 560), ('vocalist', 580)]
    floor_y = 980
    xs = [200, 480, 770, 1050, 1340, 1640]
    for (name, hgt), x in zip(cast, xs):
        ground_shadow(out, x, floor_y + 4, 130, 18)
    for (name, hgt), x in zip(cast, xs):
        lay, (ox, oy) = rig_layer(m, rigs, name, hgt, POSES['bow'], face='neutral')
        out.alpha_composite(shadow(lay, 14, 110), (x - ox + 12, floor_y - oy + 10))
        out.alpha_composite(lay, (x - ox, floor_y - oy))
    # confetti
    rng = np.random.RandomState(9)
    d = ImageDraw.Draw(out)
    for _ in range(140):
        x, y = rng.uniform(0, W), rng.uniform(0, H * 0.8)
        c = [GOLD, CREAM, ROSE, TEAL][rng.randint(4)]
        a = rng.uniform(0, math.pi)
        d.line([(x, y), (x + math.cos(a) * 14, y + math.sin(a) * 14)], fill=c + (220,), width=5)
    return finish(out.convert('RGB'), 104, vig=0.5)


def panel_ending_2(m):
    im = asset(m, 'bg_title').convert('RGB')
    im = ImageChops.screen(im, gradient(W, H, (120, 60, 20), (40, 15, 5)))
    im = multiply(im, (255, 225, 190))
    return finish(im, 105, vig=0.5)


def build_panels(m, rigs, register):
    print('  cut_intro_1'); register(m, 'cut_intro_1', panel_intro_1(m), 'cutscenes')
    print('  cut_intro_2'); register(m, 'cut_intro_2', panel_intro_2(m), 'cutscenes')
    print('  cut_intro_3'); register(m, 'cut_intro_3', panel_intro_3(m, rigs), 'cutscenes')
    for b in ['axeman', 'guitarist', 'drummer', 'bassist', 'vocalist']:
        print(f'  cut_{b}_intro/outro')
        register(m, f'cut_{b}_intro', panel_boss(m, rigs, b, False), 'cutscenes')
        register(m, f'cut_{b}_outro', panel_boss(m, rigs, b, True), 'cutscenes')
    print('  cut_ending_1'); register(m, 'cut_ending_1', panel_ending_1(m, rigs), 'cutscenes')
    print('  cut_ending_2'); register(m, 'cut_ending_2', panel_ending_2(m), 'cutscenes')


# ----------------------------------------------------------------------------
# HUD: note icons + logos
# ----------------------------------------------------------------------------

def build_hud(m, register):
    note = asset(m, 'fx_note_shot')
    note = fit_height(note, 64)
    full = Image.new('RGBA', (80, 80), (0, 0, 0, 0))
    full.alpha_composite(note, ((80 - note.width) // 2, 8))
    # empty: dark silhouette with a cream outline
    a = np.array(note)[..., 3]
    sil = Image.new('RGBA', note.size, (0, 0, 0, 0))
    sil.paste((30, 26, 22, 255), (0, 0), Image.fromarray(a))
    edge = Image.fromarray(a).filter(ImageFilter.MaxFilter(5))
    ring = Image.new('RGBA', note.size, (0, 0, 0, 0))
    ring.paste((243, 233, 210, 140), (0, 0), edge)
    ring.alpha_composite(sil)
    empty = Image.new('RGBA', (80, 80), (0, 0, 0, 0))
    empty.alpha_composite(ring, ((80 - note.width) // 2, 8))
    register(m, 'ui_note_full', full, 'ui', pivot=[0.5, 0.5])
    register(m, 'ui_note_empty', empty, 'ui', pivot=[0.5, 0.5])
    subs = {}
    for lang in ('en', 'tr', 'hi'):
        strings = json.load(open(os.path.join(ROOT, 'src', 'data', f'strings.{lang}.json')))
        subs[lang] = (strings.get('game.title', 'JAZZ STRIKER'), strings.get('game.subtitle', ''))
    for lang, (title, sub) in subs.items():
        register(m, f'ui_logo_{lang}', logo(title, sub, lang), 'ui', pivot=[0.5, 0.5])


def logo(title, sub, lang):
    LW, LH = 1200, 300
    S = 2   # supersample
    im = Image.new('RGBA', (LW * S, LH * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    f = font('display', 150 * S)
    # letter-spaced title, shrunk to fit the 1200 px card
    spacing = 8 * S
    widths = [d.textlength(ch, font=f) for ch in title]
    total = sum(widths) + spacing * (len(title) - 1)
    if total > (LW - 80) * S:
        k = (LW - 80) * S / total
        f = font('display', int(150 * S * k))
        widths = [d.textlength(ch, font=f) for ch in title]
        total = sum(widths) + spacing * (len(title) - 1)
    x = (LW * S - total) / 2
    ty = 122 * S
    # ink shadow + outline
    for i, ch in enumerate(title):
        d.text((x + 12 * S, ty + 14 * S), ch, font=f, fill=(0, 0, 0, 160), anchor='ls')
        x += widths[i] + spacing
    x = (LW * S - total) / 2
    for i, ch in enumerate(title):
        d.text((x, ty), ch, font=f, fill=INK + (255,), anchor='ls', stroke_width=14 * S, stroke_fill=INK + (255,))
        x += widths[i] + spacing
    # brass gradient fill via mask
    mask = Image.new('L', im.size, 0)
    md = ImageDraw.Draw(mask)
    x = (LW * S - total) / 2
    for i, ch in enumerate(title):
        md.text((x, ty), ch, font=f, fill=255, anchor='ls')
        x += widths[i] + spacing
    grad = gradient(LW * S, LH * S, (255, 235, 160), (150, 105, 20))
    # horizontal sheen band
    sheen = np.linspace(0, 1, LH * S)[:, None]
    band = np.exp(-((sheen - 0.32) / 0.08) ** 2) * 70
    ga = np.clip(np.array(grad).astype(np.float32) + band[..., None], 0, 255).astype(np.uint8)
    grad = Image.fromarray(ga, 'RGB').convert('RGBA')
    im = Image.composite(grad, im, mask)
    # art-deco rules + subtitle
    d = ImageDraw.Draw(im)
    ry = 176 * S
    d.rectangle([160 * S, ry, LW * S - 160 * S, ry + 4 * S], fill=GOLD + (255,))
    d.rectangle([220 * S, ry + 10 * S, LW * S - 220 * S, ry + 12 * S], fill=GOLD + (200,))
    if sub:
        sf = font('free_serif' if lang == 'hi' else 'serif_i', 44 * S)
        d.text((LW * S / 2, 236 * S), sub, font=sf, fill=CREAM + (255,), anchor='mm', stroke_width=6 * S, stroke_fill=INK + (255,))
    return im.resize((LW, LH), Image.LANCZOS)


# ----------------------------------------------------------------------------
# temporary stage backgrounds (drummer, bassist, vocalist)
# ----------------------------------------------------------------------------

def temp_stage(boss):
    """Return (RGB 1376x768 backdrop, RGBA 1920x1080 foreground or None). Floor edge at y=567 (0.738)."""
    FW, FH = 1376, 768
    floor = 567
    if boss == 'drummer':
        alley = raw('bg_axeman_full.jpg')
        im = multiply(alley, (255, 185, 110))
        im = darken(im, 0.8)
        # warm pit lights
        im = spotlight(im, (FW * 0.35, -60), FW * 0.35, 800, (255, 200, 120), 0.3, blur=24)
        im = spotlight(im, (FW * 0.7, -60), FW * 0.7, 800, (255, 200, 120), 0.3, blur=24)
        # foreground: warm smoke haze drifting at the floor
        fgm = Image.new('L', (W, H), 0)
        rng = np.random.RandomState(8)
        fd = ImageDraw.Draw(fgm)
        for _ in range(18):
            cx, cy = rng.uniform(-100, W + 100), rng.uniform(H * 0.8, H * 1.05)
            rx, ry = rng.uniform(260, 560), rng.uniform(30, 70)
            fd.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=int(rng.uniform(40, 90)))
        fgm = fgm.filter(ImageFilter.GaussianBlur(30))
        fg = Image.new('RGBA', (W, H), (230, 170, 100, 0))
        fg.putalpha(fgm)
        return im, fg
    if boss == 'bassist':
        roof = raw('bg_guitarist_full.jpg')
        im = tint(roof, (25, 70, 80), 0.4)
        im = darken(im, 0.7)
        # fog banks rising from the floor
        fog = gradient(FW, FH, (0, 0, 0), (160, 190, 195))
        fa = np.clip((np.arange(FH) - floor * 0.55) / (FH - floor * 0.55), 0, 1)[:, None] ** 1.6 * 0.65
        im = Image.composite(fog, im, Image.fromarray((fa * 255).astype(np.uint8).repeat(FW, axis=1), 'L'))
        # foreground fog wisps (RGBA 1920x1080)
        fgm = Image.new('L', (W, H), 0)
        rng = np.random.RandomState(5)
        fd = ImageDraw.Draw(fgm)
        for _ in range(26):
            cx, cy = rng.uniform(-100, W + 100), rng.uniform(H * 0.72, H * 1.05)
            rx, ry = rng.uniform(220, 520), rng.uniform(40, 90)
            fd.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=int(rng.uniform(60, 120)))
        fgm = fgm.filter(ImageFilter.GaussianBlur(28))
        fg = Image.new('RGBA', (W, H), (190, 210, 215, 0))
        fg.putalpha(fgm)
        return im, fg
    # vocalist: burgundy curtains, spotlights, wooden stage strip
    im = curtain(FW, FH, BURG, 4)
    im = spotlight(im, (FW * 0.28, -40), FW * 0.4, 620, (255, 240, 200), 0.32, blur=22)
    im = spotlight(im, (FW * 0.72, -40), FW * 0.6, 620, (255, 240, 200), 0.32, blur=22)
    stage = raw('bg_guitarist_full.jpg')
    strip = stage.crop((0, int(stage.height * 0.78), stage.width, stage.height)).resize((FW, FH - floor), Image.LANCZOS)
    im.paste(multiply(strip, (255, 215, 185)), (0, floor))
    d = ImageDraw.Draw(im)
    d.rectangle([0, floor - 3, FW, floor + 3], fill=INK)
    # footlights along the stage edge
    for x in range(40, FW, 96):
        d.ellipse([x - 8, floor - 14, x + 8, floor - 2], fill=(255, 235, 170))
    im = floor_pool(im, FW * 0.5, floor + 60, 700, 70, (255, 235, 180), 0.25)
    # foreground: curtain edges at both sides (RGBA 1920x1080), wavy inner edge
    fg = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    swag = curtain(420, H, (70, 18, 26), 6).convert('RGBA')
    yy = np.arange(H)
    edge = 300 + 70 * np.cos(yy / H * math.pi * 2.2) - 120 * (yy / H)
    xx = np.arange(420)[None, :]
    ma = (xx < edge[:, None]).astype(np.uint8) * 255
    ma = Image.fromarray(ma, 'L').filter(ImageFilter.GaussianBlur(1.2))
    swag.putalpha(ma)
    fg.alpha_composite(swag, (0, 0))
    fg.alpha_composite(swag.transpose(Image.FLIP_LEFT_RIGHT), (W - 420, 0))
    return im, fg
