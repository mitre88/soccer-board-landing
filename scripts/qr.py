"""Draws public/app/qr.svg: the code people scan to open the App Store listing.

    python3 scripts/qr.py        (needs qrencode: brew install qrencode)

The address is built as lib/appStore.ts builds it. Dark on white with the four-module quiet zone,
because many readers miss an inverted code. The address is also the title of the file.
"""

import re
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parent.parent
source = (root / "lib/appStore.ts").read_text()


def const(name: str) -> str:
    return re.search(rf'export const {name} = "([^"]*)"', source).group(1)


app, token, campaign = const("appId"), const("providerToken"), const("campaign")
url = f"https://apps.apple.com/app/id{app}" + (f"?pt={token}&ct={campaign}&mt=8" if token else "")
text = subprocess.run(["qrencode", "-t", "ASCII", "-l", "M", "-m", "4", url], capture_output=True, text=True, check=True).stdout
rows = [[row[i] == "#" for i in range(0, len(row), 2)] for row in text.splitlines() if row]
size = len(rows)
assert all(len(row) == size for row in rows), "not square"
path = ""
for y, row in enumerate(rows):
    x = 0
    while x < size:
        run = 0
        while x + run < size and row[x + run]:
            run += 1
        if run:
            path += f"M{x} {y}h{run}v1h-{run}z"
        x += run or 1
svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" shape-rendering="crispEdges">'
    f'<title>{url.replace("&", "&amp;")}</title><path fill="#fff" d="M0 0h{size}v{size}H0z"/><path fill="#0A0A0A" d="{path}"/></svg>\n'
)
(root / "public/app/qr.svg").write_text(svg)
print(url, f"{size}x{size}")
