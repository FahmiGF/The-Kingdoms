"""Verify the shipped Draco library, the Rigify clips and the Blender renders."""
import json
import struct
from itertools import combinations
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[1]
models = root / "public/assets/models"
source = root / "assets/source"
manifest = json.loads((models / "realm/manifest.json").read_text(encoding="utf8"))
icon_source = root / "public/assets/icons/source256"
icons = json.loads((icon_source / "manifest.json").read_text(encoding="utf8"))
walls = ("Wooden Wall", "Stone Wall", "Star-Fort Bastion Wall", "Reinforced Concrete Wall")
roles = ("Spearman", "Heavy Knight", "Archer", "Thor", "Galleon Ship", "Fighter Jet")
bosses = ("Grimjaw the Iron-Tusk", "Arch-Warden Sylvanis", "Lord Vaelen the Oathbreaker",
          "Ignis-Vex Herald of the Rift", "Malakor the Ashen Overlord")
clips = {"Idle", "Walk", "Sprint", "Attack", "Cast", "Boss_Roar", "Death"}
assert {*roles, *bosses, "Wooden Gate", "Stone Gate", "Blast Gate"} <= manifest.keys()
assert all(f"{wall} #{mask}" in manifest for wall in walls for mask in range(16))
assert all(f"Citadel {age}" in manifest for age in ("I", "II", "III", "IV", "V"))


def gltf(path):
    data = path.read_bytes()
    magic, version, size, length, chunk = struct.unpack_from("<4sIII4s", data)
    assert (magic, version, size, chunk) == (b"glTF", 2, len(data), b"JSON"), path
    return json.loads(data[20:20 + length])


silhouettes = {}
textures = set()
skinned = 0
for name, file in manifest.items():
    path = models / file
    model = gltf(path)
    assert "KHR_draco_mesh_compression" in model["extensionsRequired"], name
    objects = model["nodes"]
    roots = model["scenes"][model["scene"]]["nodes"]
    assert len(roots) == 1 and objects[roots[0]]["name"].endswith("__display"), name
    meshes = {obj["name"].split("__")[-1]: model["meshes"][obj["mesh"]]
              for obj in objects if "mesh" in obj}
    assert {"LOD0", "LOD1", "LOD2"} <= meshes.keys(), name
    assert all("KHR_draco_mesh_compression" in primitive.get("extensions", {})
               for mesh in meshes.values() for primitive in mesh["primitives"]), name
    triangles = [sum(model["accessors"][part["indices"]]["count"] // 3
                     for part in meshes[f"LOD{index}"]["primitives"]) for index in range(3)]
    assert .40 <= triangles[1] / triangles[0] <= .58, (name, triangles)
    assert .17 <= triangles[2] / triangles[0] <= .32, (name, triangles)
    bounds = model["accessors"][meshes["LOD0"]["primitives"][0]["attributes"]["POSITION"]]
    assert abs(bounds["min"][1]) < .08, (name, bounds["min"])
    if " #" in name:
        mask = int(name.rsplit("#", 1)[1])
        reaches = (-bounds["min"][2], bounds["max"][0], bounds["max"][2], -bounds["min"][0])
        assert sum(1 << bit for bit, edge in enumerate(reaches) if edge > .49) == mask, (name, reaches)
    atlas_material = model["materials"][0]
    for property_name in ("normalTexture", "occlusionTexture"):
        assert property_name in atlas_material, (name, property_name)
    pbr = atlas_material["pbrMetallicRoughness"]
    assert "baseColorTexture" in pbr and "metallicRoughnessTexture" in pbr, name
    for image in model["images"]:
        assert (path.parent / image["uri"]).is_file(), name
        textures.add(image["uri"])
    if model.get("skins"):
        skinned += 1
        animations = {clip["name"] for clip in model["animations"]}
        assert clips <= animations, (name, animations)
        if name in {"Spearman", "Archer", "Heavy Knight"}:
            assert 1500 <= triangles[0] <= 3500, (name, triangles)
        else:
            assert 4000 <= triangles[0] <= 8000, (name, triangles)
        joints = {objects[joint]["name"] for joint in model["skins"][0]["joints"]}
        assert {"DEF-bodyAnchor", "DEF-torso", "DEF-weapon"} <= joints, (name, joints)
    if name in {"Galleon Ship", "Fighter Jet"}:
        total = sum(model["accessors"][part["indices"]]["count"] // 3
                    for key, mesh in meshes.items() if key.endswith("LOD0")
                    for part in mesh["primitives"])
        assert 1500 <= total <= 3500, (name, total)
    if " #" not in name:
        assert name in icons, name
        with Image.open(icon_source / icons[name]) as icon:
            assert icon.size == (256, 256) and icon.mode == "RGBA", name
    with Image.open(source / "silhouettes" / (path.stem + ".png")) as image:
        assert image.size == (96, 96) and image.mode == "RGBA", name
        alpha = image.getchannel("A")
        solid = {index for index, value in enumerate(alpha.tobytes()) if value > 127}
        assert 100 < len(solid) < 6000, (name, len(solid))
        assert all(channel.getextrema()[1] == 0 for channel in image.split()[:3]), name
        if name in roles:
            silhouettes[name] = solid

assert skinned >= 36, skinned
assert len(textures) <= 10, textures
for a, b in combinations(roles, 2):
    left = silhouettes[a]
    right = silhouettes[b]
    assert len(left & right) / len(left | right) < .88, (a, b)
print(f"Verified {len(manifest)} Realm GLBs, {skinned} animated rigs, and {len(roles)} distinct silhouettes.")
