"""Validate every shipped HUD atlas tile against its 256px Blender source."""
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
icons = root / 'public/assets/icons'
source = icons / 'source256'
registry = json.loads((icons/'ArtDef.json').read_text(encoding='utf8'))
names = json.loads((source/'manifest.json').read_text(encoding='utf8'))
assert set(names) == set(registry)
pages = {}
for name, filename in names.items():
    art = registry[name]
    atlas = art['atlas']
    if atlas not in pages:
        pages[atlas] = Image.open(icons/atlas)
    page = pages[atlas]
    n = art['columns']
    assert n in (8, 16) and page.size == (256*n, 256*n)
    assert 0 <= art['index'] < n*n and art['tint'] and art['sfx']
    x, y = art['index'] % n * 256, art['index'] // n * 256
    with Image.open(source/filename) as image:
        assert image.size == (256, 256), name
        assert image.tobytes() == page.crop((x,y,x+256,y+256)).tobytes(), name
        assert image.getchannel('A').getextrema() == (0, 255), name
print(f'Verified {len(names)} HUD entries on {len(pages)} atlas pages.')
