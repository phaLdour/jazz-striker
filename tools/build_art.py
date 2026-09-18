#!/usr/bin/env python3
"""
Jazz Striker art build: raw/*.jpg (AI renders on magenta) -> assets/ (WebP) + manifest + rigs.

  python3 tools/build_art.py                # everything
  python3 tools/build_art.py --only parts   # sections: masters parts portraits mouth backgrounds extras
  python3 tools/build_art.py --chars striker axeman

Part cutting is driven by tools/part_map.json (hand-written after looking at docs/parts/<name>_kit.png,
produced by tools/make_kits.py). Rig geometry (bone offsets in sheet pixels, pivots) is written to
src/data/rigs.json and pivots into assets/manifest.json.
"""
import argparse
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artlib import chroma_key, components, erode_bright_border, trim, save_webp, poly_mask, disc_mask, half_plane, segment_corridor  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'raw')
ASSETS = os.path.join(ROOT, 'assets')
MANIFEST = os.path.join(ASSETS, 'manifest.json')
RIGS = os.path.join(ROOT, 'src', 'data', 'rigs.json')
PART_MAP = os.path.join(ROOT, 'tools', 'part_map.json')
CHARS = ['striker', 'axeman', 'guitarist', 'drummer', 'bassist', 'vocalist']
BOSSES = CHARS[1:]
EXPR = ['neutral', 'angry', 'smile', 'surprised', 'hurt']


def load_manifest():
    if os.path.exists(MANIFEST):
        with open(MANIFEST) as f:
            m = json.load(f)
        m.setdefault('images', {})
        m.setdefault('audio', {})
        return m
    return {'images': {}, 'audio': {}}


def save_manifest(m):
    m['images'] = dict(sorted(m['images'].items()))
    with open(MANIFEST, 'w') as f:
        json.dump(m, f, indent=1)
        f.write('\n')


def register(m, pid, rgba, sub, pivot=None, frames=None, quality=92):
    if isinstance(rgba, Image.Image):
        rgba = np.array(rgba.convert('RGBA'))
    d = os.path.join(ASSETS, sub)
    os.makedirs(d, exist_ok=True)
    path = os.path.join(d, pid + '.webp')
    save_webp(rgba, path, quality=quality)
    h, w = rgba.shape[:2]
    e = {'src': f'{sub}/{pid}.webp', 'w': int(w), 'h': int(h), 'pivot': [round(float(pivot[0]), 4), round(float(pivot[1]), 4)] if pivot else [0.5, 1.0]}
    if frames:
        e['frames'] = frames
    m['images'][pid] = e
    print(f'  {pid}: {w}x{h} pivot={e["pivot"]}')
    return e


def raw_rgb(name):
    return np.array(Image.open(os.path.join(RAW, name)).convert('RGB'))


# ----------------------------------------------------------------------------
# masters
# ----------------------------------------------------------------------------

def build_masters(m, chars):
    for c in chars:
        rgba = chroma_key(raw_rgb(f'{c}_master.jpg'))
        if c == 'striker':
            pass  # master has no sticker border
        # keep only the biggest component (drop specks)
        comps, labels = components(rgba[..., 3], min_area=1500, dilate=3)
        if comps:
            big = max(comps, key=lambda k: k['area'])
            keep = ndimage.binary_dilation(labels == big['label'], iterations=2)
            rgba[..., 3] = np.where(keep, rgba[..., 3], 0)
        part, _ = trim(rgba, 2)
        register(m, f'{c}_master', part, 'ref', pivot=[0.5, 1.0])


# ----------------------------------------------------------------------------
# parts + rigs
# ----------------------------------------------------------------------------

def norm(v):
    l = math.hypot(v[0], v[1]) or 1.0
    return (v[0] / l, v[1] / l)


def cut_part(rgba, labels, comps, spec):
    """Return the RGBA crop for a part spec and its (x0, y0) sheet offset."""
    h, w = rgba.shape[:2]
    mask = rgba[..., 3] > 0
    if 'comp' in spec:
        ids = spec['comp'] if isinstance(spec['comp'], list) else [spec['comp']]
        cm = np.zeros((h, w), bool)
        for i in ids:
            cm |= ndimage.binary_dilation(labels == comps[i]['label'], iterations=4)
        mask &= cm
    if 'box' in spec:
        x0, y0, x1, y1 = spec['box']
        bm = np.zeros((h, w), bool)
        bm[max(0, y0):y1, max(0, x0):x1] = True
        mask &= bm
    if 'poly' in spec:
        mask &= poly_mask((h, w), spec['poly'])
    if 'exclude' in spec:
        for pts in spec['exclude']:
            mask &= ~poly_mask((h, w), pts)
    if 'cut' in spec:
        # Split a limb at `at`. The upper half keeps its side of the mitre line (between the
        # incoming and outgoing limb directions) inside a corridor around its own axis, plus a
        # round cap; the lower half is everything else plus the same cap, so nothing is lost
        # and the joint stays covered when bent.
        c = spec['cut']
        at = c['at']
        r = c.get('r', 20)
        if c['keep'] == 'before':
            start, end = spec['pivot'], c.get('next') or list(spec['attach'].values())[0]
        else:
            start, end = c['prev'], list(spec['attach'].values())[0]
        d_in = norm((at[0] - start[0], at[1] - start[1])) if start != at else (0, 1)
        d_out = norm((end[0] - at[0], end[1] - at[1])) if end != at else d_in
        d = norm((d_in[0] + d_out[0], d_in[1] + d_out[1]))
        if abs(d[0]) + abs(d[1]) < 1e-3:
            d = d_out
        upper = half_plane((h, w), at[0], at[1], -d[0], -d[1])
        corr = c.get('corridor', r * 2.6)
        upper &= segment_corridor((h, w), start, at, corr)
        cap = disc_mask((h, w), at[0], at[1], r)
        if c['keep'] == 'before':
            mask &= upper | cap
        else:
            mask &= (~upper) | cap
    out = rgba.copy()
    out[..., 3] = np.where(mask, out[..., 3], 0)
    # soften hard cut edges by a hair
    a = out[..., 3].astype(np.float32) / 255.0
    a = ndimage.gaussian_filter(a, 0.6)
    out[..., 3] = (np.clip(a, 0, 1) * 255).astype(np.uint8)
    part, off = trim(out, spec.get('pad', 2))
    return part, off


STD_CHAIN = [
    # bone, parent, attach point (on parent part), z
    ('torso', 'root', None, 5),
    ('head', 'torso', 'neck', 6),
    ('arm_upper_back', 'torso', 'shoulder_back', 1),
    ('arm_lower_back', 'arm_upper_back', 'elbow', 1),
    ('hand_back', 'arm_lower_back', 'hand', 1.5),
    ('arm_upper_front', 'torso', 'shoulder_front', 8),
    ('arm_lower_front', 'arm_upper_front', 'elbow', 8),
    ('hand_front', 'arm_lower_front', 'hand', 9),
    ('leg_upper_back', 'root', 'hip_back', 2),
    ('leg_lower_back', 'leg_upper_back', 'knee', 2),
    ('foot_back', 'leg_lower_back', 'ankle', 2.5),
    ('leg_upper_front', 'root', 'hip_front', 4),
    ('leg_lower_front', 'leg_upper_front', 'knee', 4),
    ('foot_front', 'leg_lower_front', 'ankle', 4.5),
    ('instrument', 'hand_front', 'grip', 8.5),
]


def hip_height(spec, parts):
    """Distance from the ground to the root (torso pivot), in sheet px."""
    if 'hipY' in spec:
        return spec['hipY']
    hip_y = 0
    lu, ll, ft = parts.get('leg_upper_front'), parts.get('leg_lower_front'), parts.get('foot_front')
    if lu and ll and ft:
        hip_y = (lu['attach']['knee'][1] - lu['pivot'][1]) * lu['scale'] + (ll['attach']['ankle'][1] - ll['pivot'][1]) * ll['scale'] + (1 - ft['npv'][1]) * ft['h']
    elif lu and ll:
        hip_y = (lu['attach']['knee'][1] - lu['pivot'][1]) * lu['scale'] + (1 - ll['npv'][1]) * ll['h']
    elif parts.get('skirt'):
        sk = parts['skirt']
        hip_y = (1 - sk['npv'][1]) * sk['h']
    torso = parts['torso']
    hipa = torso['attach'].get('hip_front') or torso['attach'].get('hip')
    if hipa:
        hip_y += (hipa[1] - torso['pivot'][1]) * torso['scale']
    return hip_y


def build_parts(m, chars, pm):
    rigs = json.load(open(RIGS)) if os.path.exists(RIGS) else {}
    for c in chars:
        spec = pm[c]
        print(f'[{c}]')
        rgb = raw_rgb(f'{c}_parts.jpg')
        rgba = chroma_key(rgb)
        if spec.get('erode_border'):
            rgba = erode_bright_border(rgba)
        comps, labels = components(rgba[..., 3], min_area=1500, dilate=3)
        parts = {}   # part name -> {pivot(sheet), attach(sheet), off, w, h}
        # limb pairs: tell each half about the other end so the cut is mitred
        for pname, ps in spec['parts'].items():
            if 'cut' in ps and 'upper' in pname:
                lo = spec['parts'].get(pname.replace('upper', 'lower'))
                if lo:
                    ps['cut'].setdefault('next', list(lo['attach'].values())[0])
                    lo['cut'].setdefault('prev', ps['pivot'])
        for pname, ps in spec['parts'].items():
            pid = f'{c}_{pname}'
            part, off = cut_part(rgba, labels, comps, ps)
            hgt, wid = part.shape[:2]
            pv = ps.get('pivot', [off[0] + wid / 2, off[1] + hgt])
            npv = [(pv[0] - off[0]) / wid, (pv[1] - off[1]) / hgt]
            sc = ps.get('scale', 1.0)
            if sc != 1.0:
                part = np.array(Image.fromarray(part, 'RGBA').resize((max(1, int(round(wid * sc))), max(1, int(round(hgt * sc)))), Image.LANCZOS))
                hgt, wid = part.shape[:2]
            register(m, pid, part, 'sprites', pivot=npv)
            parts[pname] = {'pivot': pv, 'attach': ps.get('attach', {}), 'off': off, 'w': wid, 'h': hgt, 'z': ps.get('z'), 'scale': sc, 'npv': npv}
        # ---- rig ----
        chain = spec.get('chain', STD_CHAIN) + spec.get('extra_chain', [])
        bones = [{'name': 'root', 'parent': None, 'x': 0, 'y': 0, 'image': None, 'z': 0}]
        hip_y = hip_height(spec, parts)
        # extra image aliases (e.g. drummer second pair of arms reuse other parts)
        for bone, parent, attach, z in chain:
            ov = spec['parts'].get(bone, {})
            if 'parent' in ov:
                parent, attach = ov['parent'], ov.get('at', attach)
            img_part = spec.get('bone_images', {}).get(bone, bone)
            if bone == 'head' and 'head' not in parts:
                img_part = 'head_neutral'
            if img_part not in parts:
                if bone in ('hand_back', 'hand_front'):
                    # invisible joint at the end of the lower arm
                    pass
                else:
                    continue
            parent_part = spec.get('bone_images', {}).get(parent, parent)
            if parent == 'root':
                pp = parts['torso']
                if 'at_ground' in ov:
                    ox, oy = ov['at_ground'][0], hip_y + ov['at_ground'][1]
                elif attach is None:
                    ox, oy = 0, 0
                else:
                    a = pp['attach'][attach]
                    ox, oy = (a[0] - pp['pivot'][0]) * pp['scale'], (a[1] - pp['pivot'][1]) * pp['scale']
            else:
                pp = parts.get(parent_part)
                if pp is None or attach not in pp['attach']:
                    # parent without an attach point (e.g. invisible hand): zero offset
                    ox, oy = 0, 0
                else:
                    a = pp['attach'][attach]
                    ox, oy = (a[0] - pp['pivot'][0]) * pp['scale'], (a[1] - pp['pivot'][1]) * pp['scale']
            p = parts.get(img_part)
            b = {'name': bone, 'parent': parent, 'x': round(ox, 1), 'y': round(oy, 1), 'z': z}
            if bone in ('hand_back', 'hand_front', 'hand_back2', 'hand_front2') and img_part not in parts:
                p = None
            if p is not None:
                b['image'] = f'{c}_{img_part}'
                b['pivot'] = [round(p['npv'][0], 4), round(p['npv'][1], 4)]
                b['w'] = p['w']
                b['h'] = p['h']
                if p['z'] is not None:
                    b['z'] = p['z']
            else:
                b['image'] = None
            if bone in spec.get('bone_rot', {}):
                b['rot'] = spec['bone_rot'][bone]
            bones.append(b)
        bones[0]['y'] = -round(hip_y, 1)
        torso = parts['torso']
        head = parts.get('head_neutral') or parts.get('head')
        head_top = head['npv'][1] * head['h'] if head else 0
        height = hip_y + (torso['pivot'][1] - torso['attach']['neck'][1]) * torso['scale'] + head_top
        heads = {k.split('head_', 1)[1]: f'{c}_{k}' for k in parts if k.startswith('head_')}
        rigs[c] = {'height': round(height, 1), 'hipY': round(hip_y, 1), 'bones': bones, 'heads': heads, 'width': round(torso['w'] * 1.6, 1)}
        print(f'  rig: height={height:.0f} hipY={hip_y:.0f} bones={len(bones)} heads={list(heads)}')
    with open(RIGS, 'w') as f:
        json.dump(rigs, f, indent=1)
        f.write('\n')


# ----------------------------------------------------------------------------
# portraits + markers
# ----------------------------------------------------------------------------

PORTRAIT_BG = np.array([26, 23, 20])


def build_portraits(m, chars):
    for c in chars:
        rgb = raw_rgb(f'por_{c}_row.jpg')
        h, w = rgb.shape[:2]
        top = int(h * 0.6) if c == 'vocalist' else h
        diff = np.abs(rgb[:top].astype(int) - PORTRAIT_BG).max(axis=-1)
        fg = ndimage.binary_opening(diff > 25, iterations=2)
        bgcol = np.median(rgb[:top][~ndimage.binary_dilation(fg, iterations=6)], axis=0).astype(np.uint8)
        prof = ndimage.uniform_filter1d(fg.sum(axis=0).astype(float), 15)
        # 4 split columns: the emptiest column near each fifth of the width
        bounds = [0]
        for i in range(1, 5):
            cx = int(w * i / 5)
            lo, hi = cx - w // 12, cx + w // 12
            bounds.append(int(np.argmin(prof[lo:hi]) + lo))
        bounds.append(w)
        runs = []
        for i in range(5):
            seg = fg[:, bounds[i]:bounds[i + 1]]
            xs = np.where(seg.sum(axis=0) > 3)[0]
            runs.append([bounds[i] + xs.min(), bounds[i] + xs.max() + 1, bounds[i], bounds[i + 1]])
        for (x0, x1, b0, b1), expr in zip(runs, EXPR):
            colmask = fg[:, x0:x1]
            rows = np.where(colmask.sum(axis=1) > 3)[0]
            y0, y1 = rows.min(), rows.max()
            # neighbours painted over with the background colour
            src = rgb.copy()
            src[:, :b0] = bgcol
            src[:, b1:] = bgcol
            src[top:] = bgcol
            # drop bits of the neighbours (cigar tips, hat brims) that poke into this column
            seg = ndimage.binary_closing(np.abs(rgb[:top, b0:b1].astype(int) - bgcol.astype(int)).max(axis=-1) > 12, iterations=6)
            lab, n = ndimage.label(seg)
            if n > 1:
                sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
                keep = int(np.argmax(sizes)) + 1
                stray = np.zeros_like(seg)
                for k in range(1, n + 1):
                    if k == keep or sizes[k - 1] > 0.08 * sizes[keep - 1]:
                        continue
                    comp = lab == k
                    if comp[:, 0].any() or comp[:, -1].any():   # pokes in from a neighbour
                        stray |= comp
                stray = ndimage.binary_dilation(stray, iterations=4)
                sub = src[:top, b0:b1]
                sub[stray] = bgcol
                src[:top, b0:b1] = sub
            cx = (x0 + x1) / 2
            cy = y0 + (y1 - y0) * 0.45
            size = max(x1 - x0, y1 - y0) * 1.08
            bx0, by0 = int(round(cx - size / 2)), int(round(cy - size / 2))
            canvas = Image.new('RGB', (int(size), int(size)), tuple(int(v) for v in bgcol))
            sx0, sy0 = max(0, bx0), max(0, by0)
            sx1, sy1 = min(w, bx0 + int(size)), min(h, by0 + int(size))
            canvas.paste(Image.fromarray(src[sy0:sy1, sx0:sx1]), (sx0 - bx0, sy0 - by0))
            crop = canvas.resize((512, 512), Image.LANCZOS)
            arr = np.dstack([np.array(crop), np.full((512, 512), 255, np.uint8)])
            register(m, f'por_{c}_{expr}', arr, 'portraits', pivot=[0.5, 1.0], quality=88)
            if expr == 'neutral':
                # circular map marker
                mk = crop.resize((160, 160), Image.LANCZOS)
                mask = Image.new('L', (160, 160), 0)
                ImageDraw.Draw(mask).ellipse([2, 2, 157, 157], fill=255)
                mask = mask.filter(ImageFilter.GaussianBlur(0.7))
                ring = Image.new('RGBA', (160, 160), (0, 0, 0, 0))
                ImageDraw.Draw(ring).ellipse([3, 3, 156, 156], outline=(201, 162, 39, 255), width=6)
                out = Image.new('RGBA', (160, 160), (0, 0, 0, 0))
                out.paste(mk, (0, 0), mask)
                out.alpha_composite(ring)
                register(m, f'ui_marker_{c}', np.array(out), 'ui', pivot=[0.5, 0.5])


# ----------------------------------------------------------------------------
# mouth sheet
# ----------------------------------------------------------------------------

def build_mouth(m):
    rgb = raw_rgb('vocalist_mouth_sheet.jpg')
    h, w = rgb.shape[:2]
    cols, rows = 4, 2
    cw, ch = w / cols, h / rows
    inset = 8
    rgba = chroma_key(rgb, tolerance=60)
    cells = []
    for r in range(rows):
        for ccol in range(cols):
            x0, y0 = int(ccol * cw) + inset, int(r * ch) + inset
            x1, y1 = int((ccol + 1) * cw) - inset, int((r + 1) * ch) - inset
            cell = rgba[y0:y1, x0:x1].copy()
            # drop the grid-line remnants: keep the largest component only
            comps, labels = components(cell[..., 3], min_area=800, dilate=2)
            big = max(comps, key=lambda k: k['area'])
            keep = ndimage.binary_dilation(labels == big['label'], iterations=2)
            cell[..., 3] = np.where(keep, cell[..., 3], 0)
            cells.append(cell)
    # common bounding box relative to cell
    bb = [10 ** 9, 10 ** 9, 0, 0]
    for cell in cells:
        ys, xs = np.where(cell[..., 3] > 0)
        bb = [min(bb[0], xs.min()), min(bb[1], ys.min()), max(bb[2], xs.max() + 1), max(bb[3], ys.max() + 1)]
    fw, fh = bb[2] - bb[0], bb[3] - bb[1]
    sheet = np.zeros((fh, fw * 8, 4), np.uint8)
    for i, cell in enumerate(cells):
        sheet[:, i * fw:(i + 1) * fw] = cell[bb[1]:bb[3], bb[0]:bb[2]]
    register(m, 'vocalist_mouth_sheet', sheet, 'sprites', pivot=[0.5, 1.0], frames={'cols': 8, 'rows': 1, 'count': 8})


# ----------------------------------------------------------------------------
# backgrounds
# ----------------------------------------------------------------------------

def floor_edge_y(rgb):
    """Row of the strongest horizontal edge in the lower half (the stage floor's top edge)."""
    g = rgb.astype(np.float32).mean(axis=-1)
    h = g.shape[0]
    d = np.abs(np.diff(g, axis=0)).mean(axis=1)
    lo, hi = int(h * 0.6), int(h * 0.9)
    y = int(np.argmax(d[lo:hi]) + lo)
    return y


def build_backgrounds(m, bosses):
    info = {}
    for b in bosses:
        rgb = raw_rgb(f'bg_{b}_full.jpg')
        fy = floor_edge_y(rgb)
        info[b] = {'floor_frac': fy / rgb.shape[0]}
        print(f'  {b}: floor edge at y={fy} ({fy / rgb.shape[0]:.3f})')
        fg = raw_rgb(f'fg_{b}.jpg')
        fga = chroma_key(fg, tolerance=60)
        if b == 'axeman':
            # loose brass notes bottom-right become projectile sprites; remove them from the layer
            notes = {'fx_note_shot': (828, 690, 912, 748), 'fx_note_shot_beat': (982, 716, 1050, 756)}
            for pid, (x0, y0, x1, y1) in notes.items():
                n = fga[y0:y1, x0:x1].copy()
                comps, labels = components(n[..., 3], min_area=200, dilate=2)
                big = max(comps, key=lambda k: k['area'])
                keep = ndimage.binary_dilation(labels == big['label'], iterations=2)
                n[..., 3] = np.where(keep, n[..., 3], 0)
                n, _ = trim(n, 2)
                # upscale a little for crisper in-game use
                n = np.array(Image.fromarray(n, 'RGBA').resize((n.shape[1] * 2, n.shape[0] * 2), Image.LANCZOS))
                register(m, pid, n, 'sprites', pivot=[0.5, 0.5])
            fga[670:768, 820:1060, 3] = 0   # notes + clef removed from the foreground layer
        fgi = Image.fromarray(fga, 'RGBA').resize((1920, 1080), Image.LANCZOS)
        stage_layers(m, b, Image.fromarray(rgb), fgi)
    return info


def stage_layers(m, b, img, fg=None):
    """Split a 16:9 stage painting into the 4 parallax layers bg_<b>_0..3."""
    w, h = img.size
    if True:
        # far: top 55% upscaled to 1920x1080, slight blur
        far = img.crop((0, 0, w, int(h * 0.55))).resize((1920, 1080), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6))
        register(m, f'bg_{b}_0', np.dstack([np.array(far), np.full((1080, 1920), 255, np.uint8)]), 'backgrounds', pivot=[0.5, 1.0], quality=86)
        # mid: full image 2048x1152
        mid = img.resize((2048, 1152), Image.LANCZOS)
        # the top of the mid layer fades into the far (sky) layer so the far parallax shows
        ma = np.full((1152, 2048), 255, np.uint8)
        fade = int(1152 * 0.12)
        ma[:fade] = (np.linspace(0.15, 1, fade)[:, None] ** 1.2 * 255).astype(np.uint8)
        register(m, f'bg_{b}_1', np.dstack([np.array(mid), ma]), 'backgrounds', pivot=[0.5, 1.0], quality=88)
        # near ground strip: bottom 30%, width 2048
        strip = img.crop((0, int(h * 0.7), w, h))
        sh = int(round(strip.height * 2048 / w))
        strip = strip.resize((2048, sh), Image.LANCZOS)
        # fade the strip's top edge so it blends over the mid layer
        sa = np.full((sh, 2048), 255, np.uint8)
        fade = int(sh * 0.25)
        sa[:fade] = (np.linspace(0, 1, fade)[:, None] ** 1.5 * 255).astype(np.uint8)
        register(m, f'bg_{b}_2', np.dstack([np.array(strip), sa]), 'backgrounds', pivot=[0.5, 1.0], quality=88)
        # foreground layer (keyed painting or composed overlay)
        if fg is not None:
            register(m, f'bg_{b}_3', np.array(fg.convert('RGBA')), 'backgrounds', pivot=[0.5, 1.0], quality=90)
        elif f'bg_{b}_3' in m['images']:
            del m['images'][f'bg_{b}_3']


def build_temp_stages(m):
    """Stages 3-5 until real paintings arrive: composed from the two existing backgrounds."""
    import compose
    st_path = os.path.join(ROOT, 'src', 'data', 'stages.json')
    stages = json.load(open(st_path))
    for b in ('drummer', 'bassist', 'vocalist'):
        print(f'  {b} (temporary)')
        img, fg = compose.temp_stage(b)
        stage_layers(m, b, img, fg)
        frac = 567 / 768
        bottom = round(850 + (1 - frac) * 1152)
        layers = [{'id': f'bg_{b}_0', 'depth': 0.15}, {'id': f'bg_{b}_1', 'depth': 0.5, 'pulse': 0.3},
                  {'id': f'bg_{b}_2', 'depth': 0.9, 'h': 344, 'pulse': 0.5}]
        if fg is not None:
            layers.append({'id': f'bg_{b}_3', 'depth': 1.25})
        stages['stages'][b].update({'bgBottom': bottom, 'ground': round(bottom - (1 - frac) * 1152), 'layers': layers})
    with open(st_path, 'w') as f:
        json.dump(stages, f, indent=2)
        f.write('\n')


def build_title(m):
    rgb = raw_rgb('bg_axeman_full.jpg')
    bg = Image.fromarray(rgb).resize((1920, 1080), Image.LANCZOS)
    dark = Image.eval(bg, lambda v: int(v * 0.6))
    dark = dark.convert('RGBA')
    striker = Image.open(os.path.join(ASSETS, 'ref', 'striker_master.webp')).convert('RGBA')
    th = 820
    sc = th / striker.height
    st = striker.resize((int(striker.width * sc), th), Image.LANCZOS)
    # drop shadow
    sh = Image.new('RGBA', st.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 160), (0, 0), st.split()[3])
    sh = sh.filter(ImageFilter.GaussianBlur(14))
    x = 1500 - st.width // 2
    y = 1080 - th - 30
    dark.alpha_composite(sh, (x + 18, y + 24))
    dark.alpha_composite(st, (x, y))
    register(m, 'bg_title', np.array(dark), 'backgrounds', pivot=[0.5, 1.0], quality=88)


def build_map_bg(m):
    """Night city map: bg_guitarist skyline darkened and blurred as a backdrop."""
    rgb = raw_rgb('bg_guitarist_full.jpg')
    bg = Image.fromarray(rgb).resize((1920, 1080), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3))
    dark = Image.eval(bg, lambda v: int(v * 0.42)).convert('RGBA')
    register(m, 'bg_map', np.array(dark), 'backgrounds', pivot=[0.5, 1.0], quality=84)


# ----------------------------------------------------------------------------

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', nargs='*', default=None, help='masters parts portraits mouth backgrounds extras tempbg hud panels')
    ap.add_argument('--chars', nargs='*', default=CHARS)
    args = ap.parse_args()
    sections = args.only or ['masters', 'parts', 'portraits', 'mouth', 'backgrounds', 'extras', 'tempbg', 'hud', 'panels']
    m = load_manifest()
    pm = json.load(open(PART_MAP)) if os.path.exists(PART_MAP) else {}
    if 'masters' in sections:
        print('== masters'); build_masters(m, args.chars)
    if 'parts' in sections:
        print('== parts'); build_parts(m, [c for c in args.chars if c in pm], pm)
    if 'portraits' in sections:
        print('== portraits'); build_portraits(m, args.chars)
    if 'mouth' in sections:
        print('== mouth'); build_mouth(m)
    if 'backgrounds' in sections:
        print('== backgrounds'); info = build_backgrounds(m, ['axeman', 'guitarist'])
        with open(os.path.join(ROOT, 'docs', 'parts', 'bg_info.json'), 'w') as f:
            json.dump(info, f, indent=1)
    if 'extras' in sections:
        print('== extras'); build_title(m); build_map_bg(m)
    if 'tempbg' in sections:
        print('== temporary stages'); build_temp_stages(m)
    if 'hud' in sections:
        import compose
        print('== hud'); compose.build_hud(m, register)
    if 'panels' in sections:
        import compose
        print('== story panels')
        compose.build_panels(m, json.load(open(RIGS)), register)
    save_manifest(m)
    print('manifest:', len(m['images']), 'images')


if __name__ == '__main__':
    main()
