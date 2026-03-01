#!/usr/bin/env python3
"""
Generate Android adaptive icons and splash screen for Block Blast puzzle game.
"""

import os
import math
from PIL import Image, ImageDraw, ImageFont

# --- Configuration ---
BASE_DIR = "/Users/ismetskoy/Documents/game/android/app/src/main/res"
ADAPTIVE_SIZE = 432  # Full adaptive icon canvas (108dp * 4)
SAFE_ZONE_INSET = 66  # ~15% inset from each side for safe zone at 432px

BG_COLOR = (10, 10, 26)  # #0a0a1a
BG_COLOR_HEX = "#0a0a1a"

BLOCK_COLORS = [
    (255, 107, 107),  # #ff6b6b red
    (255, 217, 61),   # #ffd93d yellow
    (107, 203, 119),  # #6bcb77 green
    (77, 150, 255),   # #4d96ff blue
    (155, 89, 182),   # #9b59b6 purple
    (255, 140, 66),   # #ff8c42 orange
    (23, 195, 178),   # #17c3b2 teal
]

# 3x3 grid layout: which cells have blocks and which color index
# None means empty cell (to suggest puzzle mechanic)
GRID_LAYOUT = [
    [0, 1, None],   # red, yellow, empty
    [3, 4, 2],      # blue, purple, green
    [None, 5, 6],   # empty, orange, teal
]

DENSITIES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}


def hex_to_rgb(hex_color):
    hex_color = hex_color.lstrip('#')
    return tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4))


def draw_rounded_rect(draw, xy, radius, fill, outline=None, outline_width=0):
    """Draw a rounded rectangle."""
    x0, y0, x1, y1 = xy
    r = radius

    # Clamp radius
    r = min(r, (x1 - x0) // 2, (y1 - y0) // 2)

    # Draw the main body rectangles
    draw.rectangle([x0 + r, y0, x1 - r, y1], fill=fill)
    draw.rectangle([x0, y0 + r, x1, y1 - r], fill=fill)

    # Draw the four corner circles
    draw.pieslice([x0, y0, x0 + 2*r, y0 + 2*r], 180, 270, fill=fill)
    draw.pieslice([x1 - 2*r, y0, x1, y0 + 2*r], 270, 360, fill=fill)
    draw.pieslice([x0, y1 - 2*r, x0 + 2*r, y1], 90, 180, fill=fill)
    draw.pieslice([x1 - 2*r, y1 - 2*r, x1, y1], 0, 90, fill=fill)

    if outline and outline_width > 0:
        # Draw outline arcs and lines
        draw.arc([x0, y0, x0 + 2*r, y0 + 2*r], 180, 270, fill=outline, width=outline_width)
        draw.arc([x1 - 2*r, y0, x1, y0 + 2*r], 270, 360, fill=outline, width=outline_width)
        draw.arc([x0, y1 - 2*r, x0 + 2*r, y1], 90, 180, fill=outline, width=outline_width)
        draw.arc([x1 - 2*r, y1 - 2*r, x1, y1], 0, 90, fill=outline, width=outline_width)
        draw.line([x0 + r, y0, x1 - r, y0], fill=outline, width=outline_width)
        draw.line([x0 + r, y1, x1 - r, y1], fill=outline, width=outline_width)
        draw.line([x0, y0 + r, x0, y1 - r], fill=outline, width=outline_width)
        draw.line([x1, y0 + r, x1, y1 - r], fill=outline, width=outline_width)


def lighten_color(color, factor=0.3):
    """Lighten a color for highlight effect."""
    return tuple(min(255, int(c + (255 - c) * factor)) for c in color)


def darken_color(color, factor=0.3):
    """Darken a color for shadow effect."""
    return tuple(max(0, int(c * (1 - factor))) for c in color)


def create_foreground(size=ADAPTIVE_SIZE):
    """Create the foreground icon with a 3x3 block grid on transparent background."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # The safe zone for adaptive icons is the center 66% (roughly)
    # At 432px, that's about 144px to 288px (center 144px area)
    # But we want to use more space - the "interesting" content zone
    # is typically the inner 66/108 = ~61% of the canvas
    safe_margin = int(size * 0.22)  # ~22% margin on each side
    grid_area = size - 2 * safe_margin

    cell_size = grid_area // 3
    gap = max(2, int(cell_size * 0.08))  # Small gap between blocks
    block_size = cell_size - gap
    corner_radius = max(4, int(block_size * 0.18))

    for row in range(3):
        for col in range(3):
            color_idx = GRID_LAYOUT[row][col]
            if color_idx is None:
                continue

            base_color = BLOCK_COLORS[color_idx]

            x = safe_margin + col * cell_size + gap // 2
            y = safe_margin + row * cell_size + gap // 2

            # Draw shadow
            shadow_offset = max(1, int(block_size * 0.04))
            shadow_color = (0, 0, 0, 80)
            shadow_img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
            shadow_draw = ImageDraw.Draw(shadow_img)
            draw_rounded_rect(
                shadow_draw,
                (x + shadow_offset, y + shadow_offset,
                 x + block_size + shadow_offset, y + block_size + shadow_offset),
                corner_radius,
                fill=shadow_color
            )
            img = Image.alpha_composite(img, shadow_img)
            draw = ImageDraw.Draw(img)

            # Draw main block
            draw_rounded_rect(
                draw,
                (x, y, x + block_size, y + block_size),
                corner_radius,
                fill=base_color + (255,)
            )

            # Draw highlight (top-left lighter area) for 3D effect
            highlight_color = lighten_color(base_color, 0.35) + (120,)
            highlight_h = max(2, int(block_size * 0.15))
            highlight_img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
            highlight_draw = ImageDraw.Draw(highlight_img)
            draw_rounded_rect(
                highlight_draw,
                (x + 2, y + 2, x + block_size - 2, y + highlight_h),
                max(2, corner_radius - 2),
                fill=highlight_color
            )
            img = Image.alpha_composite(img, highlight_img)
            draw = ImageDraw.Draw(img)

            # Draw inner shine/bevel
            inner_margin = max(2, int(block_size * 0.1))
            inner_color = lighten_color(base_color, 0.12) + (255,)
            draw_rounded_rect(
                draw,
                (x + inner_margin, y + inner_margin,
                 x + block_size - inner_margin, y + block_size - inner_margin),
                max(2, corner_radius - inner_margin // 2),
                fill=inner_color
            )

    return img


def create_background(size=ADAPTIVE_SIZE):
    """Create solid dark blue background."""
    img = Image.new("RGBA", (size, size), BG_COLOR + (255,))
    return img


def create_combined_icon(fg, bg, size):
    """Combine foreground and background at given size for legacy icons."""
    # Resize both to target size
    bg_resized = bg.resize((size, size), Image.LANCZOS)
    fg_resized = fg.resize((size, size), Image.LANCZOS)

    # Composite foreground over background
    combined = Image.alpha_composite(bg_resized, fg_resized)
    return combined.convert("RGB")


def create_round_icon(fg, bg, size):
    """Create a circular masked icon."""
    combined = create_combined_icon(fg, bg, size)
    combined = combined.convert("RGBA")

    # Create circular mask
    mask = Image.new("L", (size, size), 0)
    mask_draw = ImageDraw.Draw(mask)
    mask_draw.ellipse([0, 0, size - 1, size - 1], fill=255)

    # Apply mask
    result = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    result.paste(combined, (0, 0), mask)

    return result


def create_splash(width=480, height=800):
    """Create splash screen with BLOCK BLAST text centered."""
    img = Image.new("RGB", (width, height), BG_COLOR)
    draw = ImageDraw.Draw(img)

    # Try to use a bold font, fall back to default
    font_size = width // 8  # ~60px for 480 width
    font = None

    # Try common macOS font paths
    font_paths = [
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/SFNSDisplay-Bold.otf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/Library/Fonts/Arial Bold.ttf",
    ]

    for fp in font_paths:
        if os.path.exists(fp):
            try:
                font = ImageFont.truetype(fp, font_size)
                break
            except Exception:
                continue

    if font is None:
        font = ImageFont.load_default()

    text = "BLOCK BLAST"

    # Get text bounding box
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]

    x = (width - text_width) // 2
    y = (height - text_height) // 2 - height // 10  # Slightly above center

    # Draw text with gradient-like effect using block colors
    # First draw a subtle shadow
    shadow_offset = max(1, font_size // 20)
    draw.text(
        (x + shadow_offset, y + shadow_offset),
        text,
        fill=(0, 0, 0),
        font=font
    )

    # Draw main text in a bright color
    draw.text(
        (x, y),
        text,
        fill=(77, 150, 255),  # Blue from our palette
        font=font
    )

    # Draw a small version of the block grid below the text
    grid_size = width // 4
    grid_x = (width - grid_size) // 2
    grid_y = y + text_height + height // 15

    mini_cell = grid_size // 3
    mini_gap = max(1, mini_cell // 8)
    mini_block = mini_cell - mini_gap
    mini_radius = max(2, mini_block // 6)

    for row in range(3):
        for col in range(3):
            color_idx = GRID_LAYOUT[row][col]
            if color_idx is None:
                continue

            bx = grid_x + col * mini_cell + mini_gap // 2
            by = grid_y + row * mini_cell + mini_gap // 2

            draw_rounded_rect(
                draw,
                (bx, by, bx + mini_block, by + mini_block),
                mini_radius,
                fill=BLOCK_COLORS[color_idx]
            )

    return img


def ensure_dir(path):
    os.makedirs(path, exist_ok=True)


def main():
    print("Generating Block Blast Android icons...")

    # Generate the master foreground and background at adaptive icon size
    print("  Creating foreground (432x432)...")
    fg = create_foreground(ADAPTIVE_SIZE)

    print("  Creating background (432x432)...")
    bg = create_background(ADAPTIVE_SIZE)

    # Save adaptive icon foreground/background for each density
    for density_dir, size in DENSITIES.items():
        out_dir = os.path.join(BASE_DIR, density_dir)
        ensure_dir(out_dir)

        # Foreground (RGBA PNG for adaptive icon layer)
        fg_resized = fg.resize((size, size), Image.LANCZOS)
        fg_path = os.path.join(out_dir, "ic_launcher_foreground.png")
        fg_resized.save(fg_path, "PNG")
        print(f"  Saved {fg_path}")

        # Background PNG
        bg_resized = bg.resize((size, size), Image.LANCZOS)
        bg_path = os.path.join(out_dir, "ic_launcher_background.png")
        bg_resized.save(bg_path, "PNG")
        print(f"  Saved {bg_path}")

        # Legacy square icon (combined fg + bg)
        combined = create_combined_icon(fg, bg, size)
        icon_path = os.path.join(out_dir, "ic_launcher.png")
        combined.save(icon_path, "PNG")
        print(f"  Saved {icon_path}")

        # Round icon
        round_icon = create_round_icon(fg, bg, size)
        round_path = os.path.join(out_dir, "ic_launcher_round.png")
        round_icon.save(round_path, "PNG")
        print(f"  Saved {round_path}")

    # Generate splash screen
    print("  Creating splash screen (480x800)...")
    splash_dir = os.path.join(BASE_DIR, "drawable")
    ensure_dir(splash_dir)
    splash = create_splash(480, 800)
    splash_path = os.path.join(splash_dir, "splash.png")
    splash.save(splash_path, "PNG")
    print(f"  Saved {splash_path}")

    # Also generate landscape splash variants for the existing drawable-land-* directories
    land_densities = {
        "drawable-land-mdpi": (480, 320),
        "drawable-land-hdpi": (800, 480),
        "drawable-land-xhdpi": (1280, 720),
        "drawable-land-xxhdpi": (1600, 960),
        "drawable-land-xxxhdpi": (1920, 1080),
    }
    for density_dir, (w, h) in land_densities.items():
        out_dir = os.path.join(BASE_DIR, density_dir)
        ensure_dir(out_dir)
        s = create_splash(w, h)
        spath = os.path.join(out_dir, "splash.png")
        s.save(spath, "PNG")
        print(f"  Saved {spath}")

    # Generate portrait splash variants
    port_densities = {
        "drawable-port-mdpi": (320, 480),
        "drawable-port-hdpi": (480, 800),
        "drawable-port-xhdpi": (720, 1280),
        "drawable-port-xxhdpi": (960, 1600),
        "drawable-port-xxxhdpi": (1080, 1920),
    }
    for density_dir, (w, h) in port_densities.items():
        out_dir = os.path.join(BASE_DIR, density_dir)
        ensure_dir(out_dir)
        s = create_splash(w, h)
        spath = os.path.join(out_dir, "splash.png")
        s.save(spath, "PNG")
        print(f"  Saved {spath}")

    print("\nDone! All icons and splash screens generated.")


if __name__ == "__main__":
    main()
