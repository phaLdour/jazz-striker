"""
Shared image helpers for the Jazz Striker art pipeline (build_art.py).

Chroma key (magenta #FF00FF with JPEG tolerance + hue test), despill,
feather, sticker-border erosion, connected components and contact sheets.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

MAGENTA = np.array([255, 0, 255], dtype=np.float32)


def rgb_to_hsv(rgb):
    """rgb float 0..255 (H,W,3) -> h (deg), s, v (0..1)."""
    r, g, b = rgb[..., 0] / 255.0, rgb[..., 1] / 255.0, rgb[..., 2] / 255.0
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    d = mx - mn
    v = mx
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    h = np.zeros_like(mx)
    nz = d > 1e-6
    rc = np.where(nz, (mx - r) / np.maximum(d, 1e-6), 0)
    gc = np.where(nz, (mx - g) / np.maximum(d, 1e-6), 0)
    bc = np.where(nz, (mx - b) / np.maximum(d, 1e-6), 0)
    h = np.where(mx == r, bc - gc, np.where(mx == g, 2.0 + rc - bc, 4.0 + gc - rc))
    h = (h / 6.0) % 1.0 * 360.0
    h = np.where(nz, h, 0)
    return h, s, v


def key_mask(rgb, tolerance=60.0, hue_lo=282.0, hue_hi=322.0, sat_min=0.55, val_min=0.55):
    """True where the pixel is background magenta."""
    rgb = rgb.astype(np.float32)
    dist = np.sqrt(((rgb - MAGENTA) ** 2).sum(axis=-1))
    h, s, v = rgb_to_hsv(rgb)
    hue_bg = (h >= hue_lo) & (h <= hue_hi) & (s >= sat_min) & (v >= val_min)
    return (dist <= tolerance) | hue_bg


def chroma_key(rgb, tolerance=60.0, feather=1.0, despill_px=3, **kw):
    """RGB uint8 (H,W,3) -> RGBA uint8 with magenta keyed out, fringe despilled, 1px feather."""
    rgb = rgb.astype(np.float32)
    bg = key_mask(rgb, tolerance, **kw)
    fg = ~bg
    # kill isolated specks of foreground inside the background (grain)
    fg = ndimage.binary_opening(fg, iterations=1)
    alpha = fg.astype(np.float32)
    if feather > 0:
        alpha = ndimage.gaussian_filter(alpha, feather)
        alpha = np.clip((alpha - 0.25) / 0.5, 0, 1)   # keep the edge crisp but anti-aliased
    out = np.zeros(rgb.shape[:2] + (4,), dtype=np.float32)
    out[..., :3] = rgb
    # despill: near the edge, pull magenta spill (R and B above G) down
    if despill_px > 0:
        edge = ndimage.binary_dilation(bg, iterations=despill_px) & fg
        r, g, b = out[..., 0], out[..., 1], out[..., 2]
        spill = np.maximum(0.0, np.minimum(r, b) - g)
        strength = np.where(edge, 1.0, 0.0)
        out[..., 0] = np.clip(r - spill * strength * 0.9, 0, 255)
        out[..., 2] = np.clip(b - spill * strength * 0.9, 0, 255)
    # colour of semi-transparent pixels: copy the nearest opaque colour so the
    # feather does not blend toward magenta
    soft = (alpha > 0) & (alpha < 1)
    if soft.any():
        opaque = alpha >= 0.999
        if opaque.any():
            idx = ndimage.distance_transform_edt(~opaque, return_distances=False, return_indices=True)
            near = out[..., :3][idx[0], idx[1]]
            out[..., :3] = np.where(soft[..., None], near, out[..., :3])
    out[..., 3] = alpha * 255.0
    return np.clip(out, 0, 255).astype(np.uint8)


def erode_bright_border(rgba, lum_thresh=150, max_iter=14, pre_erode=2):
    """Remove a cream "sticker" border: repeatedly drop boundary pixels whose luminance > thresh.
    The outermost pixels are blended with magenta (darker), so a small unconditional erosion first."""
    out = rgba.copy()
    mask = out[..., 3] > 127
    if pre_erode:
        mask = ndimage.binary_erosion(mask, iterations=pre_erode)
    rgb = out[..., :3].astype(np.float32)
    lum = 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]
    for _ in range(max_iter):
        inner = ndimage.binary_erosion(mask, iterations=1)
        boundary = mask & ~inner
        drop = boundary & (lum > lum_thresh)
        if not drop.any():
            break
        mask &= ~drop
    # also re-check thin remaining bright slivers (opened by 1)
    alpha = mask.astype(np.float32)
    alpha = ndimage.gaussian_filter(alpha, 0.8)
    alpha = np.clip((alpha - 0.3) / 0.4, 0, 1)
    out[..., 3] = (alpha * 255).astype(np.uint8)
    return out


def components(alpha, min_area=1500, dilate=3):
    """Connected components of the alpha mask (dilated before labelling). Returns list of dicts."""
    mask = alpha > 127
    merged = ndimage.binary_dilation(mask, iterations=dilate) if dilate else mask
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
        ys, xs = np.where(region)
        comps.append({
            'label': i + 1,
            'box': [int(sl[1].start + xs.min()), int(sl[0].start + ys.min()), int(sl[1].start + xs.max() + 1), int(sl[0].start + ys.max() + 1)],
            'area': area,
        })
    # reading order: rows by vertical overlap, then x
    comps.sort(key=lambda c: (c['box'][1], c['box'][0]))
    rows = []
    for c in comps:
        placed = False
        for row in rows:
            ry0 = min(r['box'][1] for r in row)
            ry1 = max(r['box'][3] for r in row)
            cy = (c['box'][1] + c['box'][3]) / 2
            if ry0 < cy < ry1:
                row.append(c)
                placed = True
                break
        if not placed:
            rows.append([c])
    rows.sort(key=lambda row: min(r['box'][1] for r in row))
    ordered = []
    for row in rows:
        row.sort(key=lambda c: c['box'][0])
        ordered.extend(row)
    for n, c in enumerate(ordered):
        c['index'] = n
    return ordered, labels


def font(size):
    for name in ('DejaVuSans-Bold.ttf', 'DejaVuSans.ttf', 'LiberationSans-Bold.ttf'):
        try:
            return ImageFont.truetype(name, size)
        except Exception:
            pass
    return ImageFont.load_default()


def kit_sheet(rgba, comps, path, grid=100):
    """Numbered contact sheet with bounding boxes and a coordinate grid, on a neutral grey."""
    h, w = rgba.shape[:2]
    bg = Image.new('RGBA', (w, h), (90, 90, 90, 255))
    bg.alpha_composite(Image.fromarray(rgba, 'RGBA'))
    img = bg.convert('RGB')
    d = ImageDraw.Draw(img)
    f = font(16)
    fs = font(13)
    for x in range(0, w, grid):
        d.line([(x, 0), (x, h)], fill=(140, 140, 140), width=1)
        d.text((x + 2, 2), str(x), fill=(220, 220, 220), font=fs)
    for y in range(0, h, grid):
        d.line([(0, y), (w, y)], fill=(140, 140, 140), width=1)
        d.text((2, y + 2), str(y), fill=(220, 220, 220), font=fs)
    for c in comps:
        x0, y0, x1, y1 = c['box']
        d.rectangle([x0, y0, x1 - 1, y1 - 1], outline=(0, 255, 0), width=2)
        label = f"{c['index']} [{x0},{y0},{x1},{y1}]"
        tw = d.textlength(label, font=f)
        d.rectangle([x0, y0 - 20, x0 + tw + 8, y0], fill=(0, 0, 0))
        d.text((x0 + 4, y0 - 19), label, fill=(0, 255, 0), font=f)
    img.save(path)


def trim(rgba, pad=2):
    mask = rgba[..., 3] > 0
    if not mask.any():
        return rgba[:2, :2], (0, 0)
    ys, xs = np.where(mask)
    y0, y1 = max(0, ys.min() - pad), min(rgba.shape[0], ys.max() + 1 + pad)
    x0, x1 = max(0, xs.min() - pad), min(rgba.shape[1], xs.max() + 1 + pad)
    return rgba[y0:y1, x0:x1], (int(x0), int(y0))


def save_webp(rgba, path, quality=92, lossless=False):
    Image.fromarray(rgba, 'RGBA').save(path, 'WEBP', quality=quality, lossless=lossless, method=6)


def poly_mask(shape, pts):
    img = Image.new('L', (shape[1], shape[0]), 0)
    ImageDraw.Draw(img).polygon([tuple(p) for p in pts], fill=255)
    return np.array(img) > 0


def disc_mask(shape, cx, cy, r):
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    return (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r


def half_plane(shape, px, py, nx, ny):
    """True on the side of the line through (px,py) that the normal (nx,ny) points to."""
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    return (xx - px) * nx + (yy - py) * ny >= 0


def segment_corridor(shape, a, b, width):
    """True within `width` of the segment a-b (extended a long way past a, so the limb start is kept)."""
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    L2 = dx * dx + dy * dy or 1.0
    t = ((xx - ax) * dx + (yy - ay) * dy) / L2
    t = np.clip(t, -10.0, 1.0)
    px, py = ax + t * dx, ay + t * dy
    return (xx - px) ** 2 + (yy - py) ** 2 <= width * width
