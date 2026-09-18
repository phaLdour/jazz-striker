#!/usr/bin/env python3
"""Key every raw/<name>_parts.jpg and write docs/parts/<name>_kit.png (numbered components + grid)
plus docs/parts/<name>_components.json. Run before editing tools/part_map.json."""
import json
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artlib import chroma_key, components, kit_sheet, erode_bright_border  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = ['striker', 'axeman', 'guitarist', 'drummer', 'bassist', 'vocalist']


def main():
    out = os.path.join(ROOT, 'docs', 'parts')
    os.makedirs(out, exist_ok=True)
    names = sys.argv[1:] or NAMES
    for name in names:
        rgb = np.array(Image.open(os.path.join(ROOT, 'raw', f'{name}_parts.jpg')).convert('RGB'))
        rgba = chroma_key(rgb)
        if name == 'striker':
            rgba = erode_bright_border(rgba)
        comps, _ = components(rgba[..., 3], min_area=1500, dilate=3)
        kit_sheet(rgba, comps, os.path.join(out, f'{name}_kit.png'))
        with open(os.path.join(out, f'{name}_components.json'), 'w') as f:
            json.dump([{k: c[k] for k in ('index', 'box', 'area')} for c in comps], f, indent=1)
        print(name, len(comps), 'components')
        for c in comps:
            print('  ', c['index'], c['box'], c['area'])


if __name__ == '__main__':
    main()
