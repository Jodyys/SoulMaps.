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

    tiles_dir = ASSETS / "icon-tiles"
    tiles_dir.mkdir(exist_ok=True)
    if source_name.startswith("soulmaps-icons"):
        prefix = "actions" if "actions" in source_name else "primary"
        for row in range(4):
            for column in range(4):
                left = round(column * source.width / 4)
                top = round(row * source.height / 4)
                right = round((column + 1) * source.width / 4)
                bottom = round((row + 1) * source.height / 4)
                tile = clean.crop((left, top, right, bottom))
                bounds = tile.getchannel("A").getbbox()
                if bounds is None:
                    raise ValueError(f"Empty icon: {source_name} {row}, {column}")
                shape = tile.crop(bounds)
                # Uniform square padding centers each icon without sampling
                # pixels from a neighboring atlas cell at render time.
                side = max(shape.size)
                canvas_side = round(side / 0.82)
                canvas = Image.new("RGBA", (canvas_side, canvas_side), (255, 255, 255, 0))
                canvas.alpha_composite(shape, ((canvas_side - shape.width) // 2, (canvas_side - shape.height) // 2))
                canvas.save(tiles_dir / f"{prefix}-{row}-{column}.png", optimize=True)
    else:
        bounds = clean.getchannel("A").getbbox()
        if bounds is None:
            raise ValueError(f"Empty icon: {source_name}")
        shape = clean.crop(bounds)
        side = max(shape.size)
        canvas_side = round(side / 0.82)
        canvas = Image.new("RGBA", (canvas_side, canvas_side), (255, 255, 255, 0))
        canvas.alpha_composite(shape, ((canvas_side - shape.width) // 2, (canvas_side - shape.height) // 2))
        canvas.save(tiles_dir / source_name, optimize=True)
