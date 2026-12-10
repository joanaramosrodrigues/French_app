"""Renders the PWA icons (needs Pillow). Run: python scripts/make_icons.py

Design: the app's indigo -> violet -> fuchsia gradient with a white speech bubble saying "Fr".
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = os.path.join(os.path.dirname(__file__), "..", "mobile", "icons")
TOP_LEFT, MID, BOTTOM_RIGHT = (79, 70, 229), (124, 58, 237), (192, 38, 211)
INK = (67, 56, 202)


def font(size):
    for name in ("seguibl.ttf", "segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(s):
    img = Image.new("RGB", (s, s))
    px = img.load()
    for y in range(s):
        for x in range(s):
            t = (x + y) / (2 * (s - 1))  # diagonal
            px[x, y] = lerp(TOP_LEFT, MID, t / 0.55) if t < 0.55 else lerp(MID, BOTTOM_RIGHT, (t - 0.55) / 0.45)
    return img


def draw(size, rounded=True, scale=1.0):
    s = 4 * size  # supersample, then downscale for smooth edges
    grad = gradient(256).resize((s, s), Image.BICUBIC)
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    mask = Image.new("L", (s, s), 0)
    md = ImageDraw.Draw(mask)
    if rounded:
        md.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.23), fill=255)
    else:
        md.rectangle([0, 0, s, s], fill=255)
    img.paste(grad, (0, 0), mask)

    d = ImageDraw.Draw(img)
    # soft highlight in the top-left corner
    glow = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([-s * 0.25, -s * 0.35, s * 0.7, s * 0.55], fill=(255, 255, 255, 34))
    glow = glow.filter(ImageFilter.GaussianBlur(s * 0.06))
    img = Image.alpha_composite(img, Image.composite(glow, Image.new("RGBA", (s, s), (0, 0, 0, 0)), mask))
    d = ImageDraw.Draw(img)

    # speech bubble
    c = s / 2
    bw, bh = s * 0.58 * scale, s * 0.44 * scale
    x0, y0 = c - bw / 2, c - bh / 2 - s * 0.03 * scale
    d.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=bh * 0.32, fill=(255, 255, 255))
    tail = [(x0 + bw * 0.22, y0 + bh - 2), (x0 + bw * 0.42, y0 + bh - 2), (x0 + bw * 0.18, y0 + bh + s * 0.11 * scale)]
    d.polygon(tail, fill=(255, 255, 255))
    d.text((c, y0 + bh / 2 + s * 0.005), "Fr", font=font(int(s * 0.27 * scale)), fill=INK, anchor="mm")
    return img.resize((size, size), Image.LANCZOS)


def svg():
    return """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#4f46e5"/><stop offset=".55" stop-color="#7c3aed"/><stop offset="1" stop-color="#c026d3"/>
  </linearGradient></defs>
  <rect width="512" height="512" rx="118" fill="url(#g)"/>
  <rect x="107" y="135" width="298" height="226" rx="72" fill="#fff"/>
  <path d="M172 356h62l-80 58z" fill="#fff"/>
  <text x="256" y="250" text-anchor="middle" dominant-baseline="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-weight="900" font-size="140" fill="#4338ca">Fr</text>
</svg>
"""


os.makedirs(OUT, exist_ok=True)
draw(192).save(os.path.join(OUT, "icon-192.png"))
draw(512).save(os.path.join(OUT, "icon-512.png"))
draw(512, rounded=False, scale=0.78).save(os.path.join(OUT, "icon-maskable-512.png"))
draw(180, rounded=False).convert("RGB").save(os.path.join(OUT, "apple-touch-icon.png"))
with open(os.path.join(OUT, "icon.svg"), "w", encoding="utf-8") as f:
    f.write(svg())
print("icons written to", os.path.abspath(OUT))
