"""Packs the 3D Builds models of the app for the web: python3 scripts/models.py <Models3D.sbm> <folder with the textures>

Reads the pack that scripts/models/build_models.py writes in the app's repository, and writes public/3d:
models.bin (16-bit positions, 8-bit normals, a third of the size) and the textures as WebP. Needs numpy and Pillow.
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public/3d"
SKIP = {"goal_f7", "goal_fs"}  # the web board is 11-a-side
TEXTURES = {"Turf.jpg": (1024, 72), "TurfNormal.jpg": (512, 80), "Crowd.jpg": (1536, 78), "PitchBoards.jpg": (1024, 85),
            "SkyDay.jpg": (1024, 82), "SkyNight.jpg": (1024, 82), "GoalNet.png": (64, None)}


def read(data):
    assert data[:4] == b"SBM1"
    at = 8
    for _ in range(struct.unpack_from("<I", data, 4)[0]):
        size = data[at]
        name = data[at + 1:at + 1 + size].decode()
        at += 1 + size
        v, i = struct.unpack_from("<II", data, at)
        at += 8
        floats = np.frombuffer(data, "<f4", v * 8, at)
        at += v * 32
        index = np.frombuffer(data, "<u4", i, at)
        at += i * 4
        yield name, floats[:v * 3].reshape(-1, 3), floats[v * 3:v * 6].reshape(-1, 3), floats[v * 6:].reshape(-1, 2), index


def main(pack, textures):
    OUT.mkdir(parents=True, exist_ok=True)
    head, body = {}, bytearray()

    def put(array):
        body.extend(b"\0" * (-len(body) % 4))
        at = len(body)
        body.extend(array.tobytes())
        return at

    for name, p, n, uv, index in read(Path(pack).read_bytes()):
        if name in SKIP:
            continue
        scale = float(np.abs(p).max())
        entry = {"v": len(p), "i": len(index), "scale": round(scale, 6),
                 "p": put(np.round(p / scale * 32767).astype("<i2")),
                 "n": put(np.round(n * 127).astype("i1")),
                 "x": put(index.astype("<u2"))}
        if name == "number_patch":  # the only part that shows a picture
            entry["uv"] = put(np.round(np.clip(uv, 0, 1) * 65535).astype("<u2"))
        head[name] = entry
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    (OUT / "models.bin").write_bytes(struct.pack("<4sI", b"SBW1", len(text)) + text + body)
    for file, (width, quality) in TEXTURES.items():
        image = Image.open(Path(textures) / file)
        if image.width > width:
            image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
        options = {"lossless": True} if quality is None else {"quality": quality, "method": 6}
        image.save(OUT / (Path(file).stem + ".webp"), **options)
    for file in sorted(OUT.iterdir()):
        print(f"{file.name:18} {file.stat().st_size / 1024:6.0f} KB")


if __name__ == "__main__":
    main(*sys.argv[1:3])
