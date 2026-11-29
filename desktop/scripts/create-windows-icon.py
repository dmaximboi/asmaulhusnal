#!/usr/bin/env python3
"""Create a multi-resolution Windows ICO from the source PNG app artwork.

The PNG remains the runtime icon for Electron's tray and windows. Windows
installer resources require a real ICO container, not a PNG renamed to .ico.
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = root / "build" / "icon.png"
target = root / "build" / "icon.ico"

if not source.is_file():
    raise SystemExit(f"Missing source icon: {source}")

with Image.open(source) as image:
    if image.format != "PNG":
        raise SystemExit(f"Expected PNG source icon, got {image.format!r}")
    image = image.convert("RGBA")
    if image.width != image.height:
        raise SystemExit(f"Windows app icon must be square, got {image.size}")
    image.save(
        target,
        format="ICO",
        sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)],
    )

with Image.open(target) as check:
    if check.format != "ICO":
        raise SystemExit("Generated icon is not a valid ICO file")
    print(f"Created {target} ({image.width}x{image.height} source, ICO format)")
