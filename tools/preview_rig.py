#!/usr/bin/env python3
"""Render the rest pose of rigs from src/data/rigs.json + assets/manifest.json to docs/parts/<name>_rig.png
(with joint markers) so pivots/offsets can be checked without running the game."""
import json
import math
import os
import sys

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def world(bones):
    by = {b['name']: b for b in bones}
    out = {}
    for b in bones:
        p = by.get(b['parent']) if b['parent'] else None
        lx, ly, lr = b['x'], b['y'], b.get('rot', 0)
        if not p:
            out[b['name']] = (lx, ly, lr)
            continue
        px, py, pr = out[p['name']]
        c, s = math.cos(pr), math.sin(pr)
        out[b['name']] = (px + lx * c - ly * s, py + lx * s + ly * c, pr + lr)
    return out


def render(name, rig, manifest, path, pose=None):
    bones = [dict(b) for b in rig['bones']]
    if pose:
        for b in bones:
            if b['name'] in pose:
                b['rot'] = b.get('rot', 0) + pose[b['name']]
    W, H = 1000, 900
    ground = 820
    ox = 450
    img = Image.new('RGBA', (W, H), (70, 70, 70, 255))
    wt = world(bones)
    for b in sorted(bones, key=lambda b: b['z']):
        if not b.get('image'):
            continue
        e = manifest['images'].get(b['image'])
        if not e:
            continue
        im = Image.open(os.path.join(ROOT, 'assets', e['src'])).convert('RGBA')
        x, y, r = wt[b['name']]
        pv = e['pivot']
        rot = im.rotate(-math.degrees(r), resample=Image.BICUBIC, expand=True)
        # the pivot after rotating about the image centre
        cx, cy = pv[0] * im.width, pv[1] * im.height
        dx, dy = cx - im.width / 2, cy - im.height / 2
        c_, s_ = math.cos(r), math.sin(r)
        nx = rot.width / 2 + dx * c_ - dy * s_
        ny = rot.height / 2 + dx * s_ + dy * c_
        img.alpha_composite(rot, (int(round(ox + x - nx)), int(round(ground + y - ny))))
    d = ImageDraw.Draw(img)
    d.line([(0, ground), (W, ground)], fill=(255, 255, 0), width=1)
    for b in bones:
        x, y, r = wt[b['name']]
        X, Y = ox + x, ground + y
        d.ellipse([X - 4, Y - 4, X + 4, Y + 4], outline=(0, 255, 0), width=2)
        d.text((X + 6, Y - 6), b['name'], fill=(0, 255, 0))
    img.save(path)


def main():
    rigs = json.load(open(os.path.join(ROOT, 'src', 'data', 'rigs.json')))
    manifest = json.load(open(os.path.join(ROOT, 'assets', 'manifest.json')))
    names = sys.argv[1:] or list(rigs)
    for n in names:
        p = os.path.join(ROOT, 'docs', 'parts', f'{n}_rig.png')
        render(n, rigs[n], manifest, p)
        # a bent pose to check joints
        pose = {'arm_upper_front': -1.2, 'arm_lower_front': -1.0, 'arm_upper_back': 0.5, 'arm_lower_back': -0.6,
                'leg_upper_front': -0.5, 'leg_lower_front': 0.8, 'leg_upper_back': 0.4, 'leg_lower_back': 0.3, 'head': -0.15}
        render(n, rigs[n], manifest, p.replace('_rig.png', '_rig_pose.png'), pose)
        print('wrote', p)


if __name__ == '__main__':
    main()
