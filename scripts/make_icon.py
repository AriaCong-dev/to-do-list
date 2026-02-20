#!/usr/bin/env python3
"""Generate a To-Do List app icon as an iconset directory."""

import os
import sys
import math

try:
    from PIL import Image, ImageDraw
except ImportError:
    print("Pillow not found – skipping icon generation")
    sys.exit(0)

SIZES = [16, 32, 64, 128, 256, 512, 1024]


def make_icon(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    pad = size * 0.08
    r = size * 0.22

    # Background rounded rect – deep purple/violet
    draw.rounded_rectangle(
        [pad, pad, size - pad, size - pad],
        radius=r,
        fill=(110, 80, 220, 255),
    )

    # Subtle highlight overlay
    draw.rounded_rectangle(
        [pad, pad, size - pad, size * 0.55],
        radius=r,
        fill=(140, 110, 240, 60),
    )

    # Draw 3 checklist lines
    lx = size * 0.22
    rx = size * 0.78
    dot_r = size * 0.055
    line_w = max(1, int(size * 0.045))
    gap = size * 0.22
    start_y = size * 0.3

    for i in range(3):
        cy = start_y + i * gap
        # Checkbox circle
        draw.ellipse(
            [lx - dot_r, cy - dot_r, lx + dot_r, cy + dot_r],
            outline=(255, 255, 255, 220),
            width=line_w,
        )
        # Check mark for first two items
        if i < 2:
            check_size = dot_r * 0.75
            # Simple check: two line segments
            x0, y0 = lx - check_size * 0.5, cy
            x1, y1 = lx - check_size * 0.1, cy + check_size * 0.5
            x2, y2 = lx + check_size * 0.6, cy - check_size * 0.5
            draw.line([(x0, y0), (x1, y1), (x2, y2)], fill=(255, 255, 255, 255), width=max(1, line_w - 1))
        # Horizontal text line
        text_x = lx + dot_r * 2.2
        line_h = max(1, int(size * 0.04))
        text_w = rx - text_x - (dot_r if i == 2 else 0)
        draw.rounded_rectangle(
            [text_x, cy - line_h, text_x + text_w, cy + line_h],
            radius=line_h,
            fill=(255, 255, 255, 200 if i < 2 else 100),
        )

    return img


def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 else "/tmp/TodoList.iconset"
    os.makedirs(out_dir, exist_ok=True)

    for size in SIZES:
        img = make_icon(size)
        img.save(os.path.join(out_dir, f"icon_{size}x{size}.png"))
        if size <= 512:
            img2 = make_icon(size * 2)
            img2.save(os.path.join(out_dir, f"icon_{size}x{size}@2x.png"))

    print(f"Iconset written to {out_dir}")


if __name__ == "__main__":
    main()
