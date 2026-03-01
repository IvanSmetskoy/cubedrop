#!/usr/bin/env python3
"""Generate Bounce Orbit bot avatar - space arcade style"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, random

SIZE = 640
CENTER = SIZE // 2
img = Image.new('RGBA', (SIZE, SIZE), (5, 5, 16, 255))
draw = ImageDraw.Draw(img)

# Radial gradient background
for r in range(SIZE // 2, 0, -1):
    frac = r / (SIZE // 2)
    cr = int(5 + 15 * (1 - frac))
    cg = int(5 + 20 * (1 - frac))
    cb = int(16 + 40 * (1 - frac))
    draw.ellipse([CENTER-r, CENTER-r, CENTER+r, CENTER+r],
                 fill=(cr, cg, cb, 255))

# Stars
random.seed(42)
for _ in range(120):
    sx = random.randint(0, SIZE)
    sy = random.randint(0, SIZE)
    sb = random.randint(100, 255)
    ss = random.randint(1, 3)
    draw.ellipse([sx-ss, sy-ss, sx+ss, sy+ss], fill=(sb, sb, sb, sb))

# Orbital rings
orbit_colors = [
    (68, 136, 255, 50),
    (68, 136, 255, 35),
    (68, 136, 255, 25),
]
orbit_radii = [110, 170, 230]
for i, (r, col) in enumerate(zip(orbit_radii, orbit_colors)):
    # Dashed circle effect - draw multiple arcs
    for a in range(0, 360, 8):
        if (a // 8) % 2 == 0:
            x1 = CENTER + r * math.cos(math.radians(a))
            y1 = CENTER + r * math.sin(math.radians(a))
            x2 = CENTER + r * math.cos(math.radians(a + 6))
            y2 = CENTER + r * math.sin(math.radians(a + 6))
            draw.line([(x1, y1), (x2, y2)], fill=col, width=2)

# Active orbit glow (orbit 1)
for w in range(12, 0, -1):
    alpha = int(15 * (12 - w) / 12)
    r = orbit_radii[1]
    col = (68, 136, 255, alpha)
    draw.ellipse([CENTER-r-w, CENTER-r-w, CENTER+r+w, CENTER+r+w],
                 outline=col, width=1)

# Central planet with gradient
planet_r = 55
for pr in range(planet_r, 0, -1):
    frac = pr / planet_r
    cr = int(34 + (100 - 34) * (1 - frac))
    cg = int(85 + (170 - 85) * (1 - frac))
    cb = int(204 + (255 - 204) * (1 - frac))
    draw.ellipse([CENTER-pr, CENTER-pr, CENTER+pr, CENTER+pr],
                 fill=(cr, cg, cb, 255))

# Planet highlight
hl_x, hl_y = CENTER - 15, CENTER - 15
for pr in range(22, 0, -1):
    alpha = int(80 * pr / 22)
    draw.ellipse([hl_x-pr, hl_y-pr, hl_x+pr, hl_y+pr],
                 fill=(255, 255, 255, alpha))

# Ball on orbit 1
ball_angle = -45  # degrees
ball_r = orbit_radii[1]
bx = CENTER + ball_r * math.cos(math.radians(ball_angle))
by = CENTER + ball_r * math.sin(math.radians(ball_angle))

# Ball trail
for i in range(12, 0, -1):
    ta = ball_angle + i * 5
    tx = CENTER + ball_r * math.cos(math.radians(ta))
    ty = CENTER + ball_r * math.sin(math.radians(ta))
    tr = int(14 * (1 - i / 12))
    alpha = int(120 * (1 - i / 12))
    draw.ellipse([tx-tr, ty-tr, tx+tr, ty+tr],
                 fill=(119, 187, 255, alpha))

# Ball glow
for gr in range(35, 0, -1):
    alpha = int(60 * (35 - gr) / 35)
    draw.ellipse([bx-gr, by-gr, bx+gr, by+gr],
                 fill=(119, 187, 255, alpha))

# Ball body
draw.ellipse([bx-16, by-16, bx+16, by+16], fill=(255, 255, 255, 255))
# Ball inner detail
draw.ellipse([bx-10, by-10, bx+2, by+2], fill=(119, 187, 255, 200))

# Asteroids
asteroid_positions = [
    (orbit_radii[0], 120, 10),
    (orbit_radii[0], 250, 8),
    (orbit_radii[2], 30, 12),
    (orbit_radii[2], 180, 9),
    (orbit_radii[2], 300, 11),
]
for ar, aa, asize in asteroid_positions:
    ax = CENTER + ar * math.cos(math.radians(aa))
    ay = CENTER + ar * math.sin(math.radians(aa))
    # Irregular asteroid shape
    pts = []
    verts = random.randint(5, 7)
    for v in range(verts):
        va = v * 360 / verts
        vr = asize * (0.65 + random.random() * 0.35)
        pts.append((ax + vr * math.cos(math.radians(va)),
                     ay + vr * math.sin(math.radians(va))))
    draw.polygon(pts, fill=(68, 136, 255, 120), outline=(68, 136, 255, 200))

# Coins (yellow dots)
coin_positions = [
    (orbit_radii[0], 60),
    (orbit_radii[1], 200),
]
for cr_pos, ca in coin_positions:
    ccx = CENTER + cr_pos * math.cos(math.radians(ca))
    ccy = CENTER + cr_pos * math.sin(math.radians(ca))
    # Glow
    for gr in range(18, 0, -1):
        alpha = int(40 * (18 - gr) / 18)
        draw.ellipse([ccx-gr, ccy-gr, ccx+gr, ccy+gr],
                     fill=(255, 221, 68, alpha))
    draw.ellipse([ccx-8, ccy-8, ccx+8, ccy+8], fill=(255, 221, 68, 255))
    draw.ellipse([ccx-4, ccy-4, ccx+4, ccy+4], outline=(255, 170, 0, 180), width=1)

# Portal (purple swirl)
pr_orbit = orbit_radii[2]
pr_angle = 130
px = CENTER + pr_orbit * math.cos(math.radians(pr_angle))
py = CENTER + pr_orbit * math.sin(math.radians(pr_angle))
# Portal glow
for gr in range(25, 0, -1):
    alpha = int(50 * (25 - gr) / 25)
    draw.ellipse([px-gr, py-gr, px+gr, py+gr],
                 fill=(170, 68, 255, alpha))
# Portal ring arcs
for a in range(0, 220, 3):
    ra = pr_angle * 0.1 + a
    rx = px + 14 * math.cos(math.radians(ra))
    ry = py + 14 * math.sin(math.radians(ra))
    draw.ellipse([rx-1.5, ry-1.5, rx+1.5, ry+1.5],
                 fill=(204, 102, 255, int(200 * (1 - a / 220))))
draw.ellipse([px-5, py-5, px+5, py+5], fill=(221, 136, 255, 255))

# Circular mask for Telegram avatar
mask = Image.new('L', (SIZE, SIZE), 0)
mask_draw = ImageDraw.Draw(mask)
mask_draw.ellipse([0, 0, SIZE, SIZE], fill=255)

# Apply circular mask
output = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
output.paste(img, mask=mask)

output.save('/tmp/bounce_orbit_avatar.png')
print(f'Avatar saved: /tmp/bounce_orbit_avatar.png ({SIZE}x{SIZE})')
