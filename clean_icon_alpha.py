"""Build clean monochrome masks from generated transparent icon assets."""

from pathlib import Path

from PIL import Image


ASSETS = Path(__file__).resolve().parent / "assets"
SOURCES = (
    "soulmaps-icons.png",
    "soulmaps-icons-actions.png",
    "icon-sos.png",
    "icon-invite.png",
)


for source_name in SOURCES:
    source = Image.open(ASSETS / source_name).convert("RGBA")
    alpha = source.getchannel("A")
    # The silhouettes are nearly opaque. Drop the noisy, dark fringe and let
    # device scaling antialias the preserved edges at the displayed icon size.
    clean_alpha = alpha.point(lambda value: 255 if value >= 128 else 0)
    clean = Image.new("RGBA", source.size, (255, 255, 255, 0))
    clean.putalpha(clean_alpha)
    destination = ASSETS / source_name.replace(".png", "-clean.png")
    clean.save(destination, optimize=True)
    print(f"{source_name} -> {destination.name}")
