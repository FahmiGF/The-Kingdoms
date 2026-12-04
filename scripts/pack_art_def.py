"""Pack native 256px Blender renders into the HUD atlases and ArtDef registry."""
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
target = root / "public/assets/icons"
source = target / "source256"
registry = json.loads((source / "manifest.json").read_text(encoding="utf8"))
files = sorted(set(registry.values()))
locations = {}
for offset in range(0, len(files), 256):
    chunk = files[offset:offset + 256]
    columns = 8 if len(chunk) <= 64 else 16
    atlas = Image.new("RGBA", (256 * columns,) * 2)
    filename = f"atlas-{offset // 256}.png"
    for index, name in enumerate(chunk):
        with Image.open(source / name) as image:
            if image.size != (256, 256) or image.mode != "RGBA":
                raise ValueError(f"Expected native 256px RGBA render for {name}")
            atlas.paste(image, (256 * (index % columns), 256 * (index // columns)))
        locations[name] = {"atlas": filename, "index": index, "columns": columns}
    atlas.save(target / filename, optimize=True)

art = {}
for label, name in registry.items():
    sfx = "placement" if label == "Build" else "bow" if "Archer" in label else "ui"
    art[label] = {**locations[name], "tint": "#ffffff", "sfx": sfx}
(target / "ArtDef.json").write_text(json.dumps(art, indent=2, ensure_ascii=False), encoding="utf8")
