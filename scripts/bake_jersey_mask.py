"""Bake the Crown palette's team-color UVs in Blender texture space."""
from pathlib import Path
import bpy
import numpy as np

def bake(destination):
    # Indices correspond to the 4x4 UV palette in generate_crown_assets.py.
    # Woven cloth, teal, red and purple form the primary livery; gold is trim.
    values = np.zeros(16, dtype=np.float32)
    values[[1, 2, 4, 5]] = 1
    values[3] = .5
    cells = np.repeat(np.repeat(values.reshape(4, 4), 64, axis=0), 64, axis=1)
    rgba = np.ones((256, 256, 4), dtype=np.float32)
    rgba[:, :, :3] = cells[:, :, None]
    image = bpy.data.images.new("Aethelgard Jersey UV Mask", 256, 256)
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(rgba.ravel())
    image.update()
    image.file_format = "PNG"
    image.filepath_raw = str(destination)
    image.save()
    bpy.data.images.remove(image)

if __name__ == "__main__":
    bake(Path(__file__).resolve().parents[1] / "public/assets/models/crown/jersey-mask.png")
