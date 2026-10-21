#!/usr/bin/env python3
"""Generate JURIS PWA icons: a softly glowing violet orb on deep midnight background.

Outputs (public/icons/):
  icon-192.png        regular icon, 192x192
  icon-512.png        regular icon, 512x512
  icon-maskable-512.png  maskable icon with safe-zone padding
  apple-touch-icon.png   180x180
"""
from PIL import Image, ImageDraw, ImageFilter
import math

BG_TOP = (16, 10, 28)        # deep midnight purple
BG_BOTTOM = (7, 5, 12)       # near black
ORB_CORE = (216, 190, 255)   # bright lavender
ORB_MID = (139, 92, 246)     # violet
ORB_EDGE = (76, 29, 149)     # deep violet
RING = (167, 139, 250)       # lavender ring


def vertical_gradient(size):
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        t = y / (size - 1)
        r = int(BG_TOP[0] + (BG_BOTTOM[0] - BG_TOP[0]) * t)
        g = int(BG_TOP[1] + (BG_BOTTOM[1] - BG_TOP[1]) * t)
        b = int(BG_TOP[2] + (BG_BOTTOM[2] - BG_TOP[2]) * t)
        for x in range(size):
            px[x, y] = (r, g, b)
    return img


def draw_orb(size, cx, cy, radius):
    """Draw a glowing orb using layered radial falloff."""
    overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = overlay.load()

    # Outer glow (wide, faint)
    glow_r = radius * 2.6
    for y in range(size):
        for x in range(size):
            d = math.hypot(x - cx, y - cy)
            if d < glow_r:
                t = d / glow_r
                a = int(90 * (1 - t) ** 2.2)
                px[x, y] = (ORB_MID[0], ORB_MID[1], ORB_MID[2], a)

    # Orb body (radial gradient from core to edge)
    body = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    bpx = body.load()
    for y in range(size):
        for x in range(size):
            d = math.hypot(x - cx, y - cy)
            if d < radius:
                t = d / radius
                # ease
                t = t ** 0.85
                r = int(ORB_CORE[0] + (ORB_EDGE[0] - ORB_CORE[0]) * t)
                g = int(ORB_CORE[1] + (ORB_EDGE[1] - ORB_CORE[1]) * t)
                b = int(ORB_CORE[2] + (ORB_EDGE[2] - ORB_CORE[2]) * t)
                # fade alpha slightly at rim for softness
                rim = 1.0 if t < 0.88 else (1.0 - (t - 0.88) / 0.12) * 0.85 + 0.15
                a = int(255 * min(1.0, rim))
                bpx[x, y] = (r, g, b, a)

    orb = Image.alpha_composite(overlay, body)
    orb = orb.filter(ImageFilter.GaussianBlur(radius * 0.03))
    return orb


def draw_ring(size, cx, cy, radius, width_px):
    """Thin elegant orbital ring around the orb."""
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse(
        [cx - radius, cy - radius * 0.52, cx + radius, cy + radius * 0.52],
        outline=RING + (200,),
        width=width_px,
    )
    # tilt illusion: mask top-left half slightly
    layer = layer.rotate(-18, center=(cx, cy), resample=Image.BICUBIC)
    layer = layer.filter(ImageFilter.GaussianBlur(width_px * 0.35))
    return layer


def make_icon(size, orb_ratio, pad_ratio=0.0):
    img = vertical_gradient(size).convert("RGBA")
    cx = cy = size / 2
    usable = size * (1 - pad_ratio)
    radius = usable * orb_ratio

    orb = draw_orb(size, cx, cy, radius)
    ring = draw_ring(size, cx, cy, radius * 1.28, max(2, size // 90))

    img = Image.alpha_composite(img, orb)
    img = Image.alpha_composite(img, ring)
    return img.convert("RGB")


out = "/home/z/my-project/public/icons"

# Regular icons — generous orb
make_icon(192, 0.30).save(f"{out}/icon-192.png")
make_icon(512, 0.30).save(f"{out}/icon-512.png")

# Maskable — 20% padding safe zone
make_icon(512, 0.26, pad_ratio=0.20).save(f"{out}/icon-maskable-512.png")

# Apple touch icon
make_icon(180, 0.30).save(f"{out}/apple-touch-icon.png")

print("Icons generated OK")
