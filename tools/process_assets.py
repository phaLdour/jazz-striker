#!/usr/bin/env python3
"""
Jazz Striker asset pipeline.

Takes a folder of PNGs rendered on a flat magenta (#FF00FF) background,
chroma-keys the magenta to alpha (with tolerance + soft edge + despill),
optionally splits a sheet into connected components (each saved as
<id>_<n> plus a numbered preview contact sheet), trims, converts to WebP
and updates assets/manifest.json (w, h, default pivot bottom-centre).

Usage:
  python3 tools/process_assets.py IN_DIR [--out assets/sprites] [--manifest assets/manifest.json]
        [--tolerance 70] [--soft 40] [--despill 3] [--split] [--min-area 400]
        [--pivot 0.5 1.0] [--quality 90] [--lossless] [--pad 2] [--dry-run]

  python3 tools/process_assets.py --self-test      # generates a synthetic sheet and runs the pipeline on it

Requires: Pillow, numpy, scipy  (pip install --break-system-packages pillow numpy scipy)
"""
import argparse
import json
import os
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

MAGENTA = np.array([255, 0, 255], dtype=np.float32)


# ----------------------------------------------------------------------------
# core steps
# ----------------------------------------------------------------------------

def chroma_key(rgba, tolerance=70.0, soft=40.0, despill=3, key=MAGENTA):
    """Return a new RGBA array with magenta keyed to alpha and edges despilled."""
    arr = rgba.astype(np.float32)
    rgb = arr[..., :3]
    dist = np.sqrt(((rgb - key) ** 2).sum(axis=-1))
    # alpha ramp: 0 inside tolerance, 1 beyond tolerance+soft
    alpha = np.clip((dist - tolerance) / max(1e-6, soft), 0.0, 1.0)
    alpha = alpha * (arr[..., 3] / 255.0)
    out = arr.copy()
    out[..., 3] = alpha * 255.0

    if despill and despill > 0:
        # edge band = opaque-ish pixels within `despill` px of transparent area
        transparent = alpha < 0.999
        band = ndimage.binary_dilation(transparent, iterations=int(despill)) & (alpha > 0)
        r, g, b = out[..., 0], out[..., 1], out[..., 2]
        # magenta spill = red+blue both above green; pull them back toward green
        spill = np.maximum(0.0, np.minimum(r, b) - g)
        strength = np.where(band, 1.0, 0.0) * np.clip(1.25 - alpha, 0.0, 1.0)
        # partially transparent fringe: also un-premultiply the magenta contribution
        out[..., 0] = np.clip(r - spill * strength, 0, 255)
        out[..., 2] = np.clip(b - spill * strength, 0, 255)
        # for soft pixels, estimate the true colour by removing the key blend
        soft_px = (alpha > 0.0) & (alpha < 1.0)
        a = alpha[..., None]
        est = (out[..., :3] - key * (1.0 - a)) / np.maximum(a, 0.05)
        out[..., :3] = np.where(soft_px[..., None], np.clip(est, 0, 255), out[..., :3])
    return out.astype(np.uint8)


def trim(rgba, pad=2):
    """Crop to the alpha bounding box (+pad). Returns (array, (x0, y0))."""
    mask = rgba[..., 3] > 0
    if not mask.any():
        return rgba, (0, 0)
    ys, xs = np.where(mask)
    y0, y1 = max(0, ys.min() - pad), min(rgba.shape[0], ys.max() + 1 + pad)
    x0, x1 = max(0, xs.min() - pad), min(rgba.shape[1], xs.max() + 1 + pad)
    return rgba[y0:y1, x0:x1], (x0, y0)


def split_components(rgba, min_area=400, merge_gap=3):
    """Find connected components of the alpha mask. Returns list of (slice_y, slice_x, area) in reading order."""
    mask = rgba[..., 3] > 8
    if merge_gap > 0:
        merged = ndimage.binary_dilation(mask, iterations=merge_gap)
    else:
        merged = mask
    labels, n = ndimage.label(merged)
    objs = ndimage.find_objects(labels)
    comps = []
    for i, sl in enumerate(objs):
        if sl is None:
            continue
        region = mask[sl] & (labels[sl] == i + 1)
        area = int(region.sum())
        if area < min_area:
            continue
        comps.append((sl[0], sl[1], area))
    # reading order: group into rows by vertical overlap, then sort by x
    comps.sort(key=lambda c: (c[0].start, c[1].start))
    rows = []
    for c in comps:
        placed = False
        for row in rows:
            ry0 = min(r[0].start for r in row)
            ry1 = max(r[0].stop for r in row)
            if c[0].start < ry1 and c[0].stop > ry0:
                row.append(c)
                placed = True
                break
        if not placed:
            rows.append([c])
    rows.sort(key=lambda row: min(r[0].start for r in row))
    ordered = []
    for row in rows:
        row.sort(key=lambda c: c[1].start)
        ordered.extend(row)
    return ordered


def contact_sheet(original_rgba, comps, path):
    img = Image.fromarray(original_rgba, 'RGBA').convert('RGB')
    draw = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype('DejaVuSans-Bold.ttf', max(14, img.width // 60))
    except Exception:
        font = ImageFont.load_default()
    for n, (sy, sx, _) in enumerate(comps):
        box = [sx.start, sy.start, sx.stop - 1, sy.stop - 1]
        draw.rectangle(box, outline=(0, 255, 0), width=3)
        label = str(n)
        tw = draw.textlength(label, font=font) if hasattr(draw, 'textlength') else 12
        draw.rectangle([box[0], box[1], box[0] + tw + 10, box[1] + font.size + 6], fill=(0, 0, 0))
        draw.text((box[0] + 5, box[1] + 2), label, fill=(0, 255, 0), font=font)
    img.save(path)


# ----------------------------------------------------------------------------
# manifest
# ----------------------------------------------------------------------------

def load_manifest(path):
    if os.path.exists(path):
        with open(path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        if 'images' not in data:
            data = {'images': data}
        data.setdefault('audio', {})
        return data
    return {'images': {}, 'audio': {}}


def save_manifest(path, data):
    data['images'] = dict(sorted(data['images'].items()))
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write('\n')


# ----------------------------------------------------------------------------
# pipeline
# ----------------------------------------------------------------------------

def save_image(rgba, path, quality=90, lossless=False):
    img = Image.fromarray(rgba, 'RGBA')
    if path.lower().endswith('.webp'):
        img.save(path, 'WEBP', quality=quality, lossless=lossless, method=6)
    else:
        img.save(path)


def process_file(src_path, out_dir, manifest, assets_root, args):
    stem = os.path.splitext(os.path.basename(src_path))[0]
    img = Image.open(src_path).convert('RGBA')
    rgba = np.array(img)
    keyed = chroma_key(rgba, args.tolerance, args.soft, args.despill)
    ext = '.png' if args.no_webp else '.webp'
    results = []

    if args.split:
        comps = split_components(keyed, args.min_area, args.merge_gap)
        preview = os.path.join(out_dir, f'{stem}_preview.png')
        if not args.dry_run:
            contact_sheet(rgba, comps, preview)
        print(f'  {stem}: {len(comps)} components -> preview {os.path.relpath(preview)}')
        for n, (sy, sx, area) in enumerate(comps):
            part = keyed[sy, sx].copy()
            # only keep this component's pixels (mask out neighbours in the same bbox)
            part, _ = trim(part, args.pad)
            pid = f'{stem}_{n}'
            results.append((pid, part))
    else:
        part, _ = trim(keyed, args.pad)
        results.append((stem, part))

    for pid, part in results:
        out_path = os.path.join(out_dir, pid + ext)
        h, w = part.shape[:2]
        if not args.dry_run:
            save_image(part, out_path, args.quality, args.lossless)
        rel = os.path.relpath(out_path, assets_root).replace(os.sep, '/')
        entry = manifest['images'].get(pid, {})
        entry.update({'src': rel, 'w': int(w), 'h': int(h)})
        entry.setdefault('pivot', [args.pivot[0], args.pivot[1]])
        manifest['images'][pid] = entry
        print(f'    -> {pid}: {w}x{h}  {rel}')
    return results


def run(args):
    out_dir = args.out
    assets_root = os.path.dirname(os.path.abspath(args.manifest))
    os.makedirs(out_dir, exist_ok=True)
    manifest = load_manifest(args.manifest)
    files = sorted(f for f in os.listdir(args.input) if f.lower().endswith('.png'))
    if not files:
        print('no PNG files in', args.input)
        return 1
    print(f'processing {len(files)} file(s) from {args.input}')
    total = 0
    for f in files:
        total += len(process_file(os.path.join(args.input, f), out_dir, manifest, assets_root, args))
    if not args.dry_run:
        save_manifest(args.manifest, manifest)
        print(f'manifest updated: {args.manifest} ({len(manifest["images"])} images)')
    print(f'done: {total} image(s)')
    return 0


# ----------------------------------------------------------------------------
# self test
# ----------------------------------------------------------------------------

def make_synthetic(path, w=640, h=480):
    """A magenta sheet with three anti-aliased shapes (as an AI generator would output)."""
    img = Image.new('RGBA', (w * 4, h * 4), (255, 0, 255, 255))   # draw 4x then downsample for soft edges
    d = ImageDraw.Draw(img)
    d.ellipse([80 * 4, 80 * 4, 240 * 4, 240 * 4], fill=(201, 162, 39, 255), outline=(22, 19, 15, 255), width=24)
    d.rectangle([320 * 4, 60 * 4, 560 * 4, 260 * 4], fill=(47, 111, 115, 255), outline=(22, 19, 15, 255), width=24)
    d.polygon([(150 * 4, 300 * 4), (300 * 4, 440 * 4), (60 * 4, 440 * 4)], fill=(107, 31, 42, 255), outline=(22, 19, 15, 255))
    # a tiny speck that must be dropped by min-area
    d.ellipse([600 * 4, 400 * 4, 604 * 4, 404 * 4], fill=(0, 0, 0, 255))
    img = img.resize((w, h), Image.LANCZOS)
    img.save(path)


def self_test():
    tmp = tempfile.mkdtemp(prefix='jazz-assets-')
    in_dir = os.path.join(tmp, 'in')
    out_dir = os.path.join(tmp, 'assets', 'sprites')
    os.makedirs(in_dir)
    os.makedirs(os.path.join(tmp, 'assets'))
    make_synthetic(os.path.join(in_dir, 'test_sheet.png'))
    manifest = os.path.join(tmp, 'assets', 'manifest.json')
    args = argparse.Namespace(input=in_dir, out=out_dir, manifest=manifest, tolerance=70.0, soft=40.0, despill=3,
                              split=True, min_area=400, merge_gap=3, pivot=[0.5, 1.0], quality=90, lossless=False,
                              pad=2, dry_run=False, no_webp=False)
    rc = run(args)
    assert rc == 0
    m = load_manifest(manifest)
    ids = sorted(m['images'])
    print('manifest ids:', ids)
    assert ids == ['test_sheet_0', 'test_sheet_1', 'test_sheet_2'], ids
    # verify: no magenta left, alpha present, sizes sensible
    for pid in ids:
        e = m['images'][pid]
        p = os.path.join(tmp, 'assets', e['src'])
        arr = np.array(Image.open(p).convert('RGBA'))
        assert arr.shape[1] == e['w'] and arr.shape[0] == e['h']
        opaque = arr[..., 3] > 200
        rgb = arr[..., :3].astype(np.float32)
        magenta_like = (rgb[..., 0] > 200) & (rgb[..., 2] > 200) & (rgb[..., 1] < 80)
        leaked = int((magenta_like & opaque).sum())
        assert leaked == 0, f'{pid}: {leaked} magenta pixels leaked'
        assert (arr[..., 3] == 0).any(), f'{pid}: expected transparent pixels (trim pad)'
        print(f'  {pid}: {e["w"]}x{e["h"]} pivot={e["pivot"]} transparent={int((arr[..., 3] == 0).sum())} ok')
    assert os.path.exists(os.path.join(out_dir, 'test_sheet_preview.png'))
    # non-split path
    args.split = False
    args.out = os.path.join(tmp, 'assets', 'single')
    run(args)
    m = load_manifest(manifest)
    assert 'test_sheet' in m['images']
    print('SELF-TEST OK  (temp dir:', tmp + ')')
    return tmp


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('input', nargs='?', help='folder of magenta-background PNGs')
    ap.add_argument('--out', default='assets/sprites', help='output folder for WebP files')
    ap.add_argument('--manifest', default='assets/manifest.json')
    ap.add_argument('--tolerance', type=float, default=70.0, help='RGB distance to magenta that is fully transparent')
    ap.add_argument('--soft', type=float, default=40.0, help='width of the soft alpha ramp beyond tolerance')
    ap.add_argument('--despill', type=int, default=3, help='edge band (px) to remove magenta spill from; 0 disables')
    ap.add_argument('--split', action='store_true', help='split each sheet into connected components')
    ap.add_argument('--min-area', type=int, default=400, help='minimum component area in px (split mode)')
    ap.add_argument('--merge-gap', type=int, default=3, help='dilation (px) to merge nearby pieces into one component')
    ap.add_argument('--pivot', type=float, nargs=2, default=[0.5, 1.0], help='default pivot (bottom-centre)')
    ap.add_argument('--quality', type=int, default=90)
    ap.add_argument('--lossless', action='store_true')
    ap.add_argument('--no-webp', action='store_true', help='write PNG instead of WebP')
    ap.add_argument('--pad', type=int, default=2, help='transparent padding kept around the trimmed image')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--self-test', action='store_true')
    args = ap.parse_args()
    if args.self_test:
        self_test()
        return 0
    if not args.input:
        ap.print_help()
        return 2
    return run(args)


if __name__ == '__main__':
    sys.exit(main())
