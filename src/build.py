"""Build the two portable pages using the Python standard library."""
from base64 import b64encode
from pathlib import Path
from comparison import TEMPLATE

SRC = Path(__file__).resolve().parent
ROOT = SRC.parent


def read(name):
    return (SRC / name).read_text(encoding="utf-8-sig")


def image(path):
    kind = "png" if path.suffix == ".png" else "jpeg"
    return f"data:image/{kind};base64," + b64encode(path.read_bytes()).decode("ascii")


def build():
    script = read("main.js").replace("@audio@", read("preview.txt").strip())
    layout = (ROOT / 'online/world.mjs').read_text('utf-8').split('export function destination')[0]
    script = script.replace('/*@layout@*/', layout.replace('export ', ''))
    script = script.replace('/*@entrances@*/', read('entrances.js'))
    for key, filename in {
        "sky": "sky.jpg", "bump": "snow-n.jpg", "ao": "ao.png",
        "ground": "ground.jpg", "noise": "noise.png",
    }.items():
        script = script.replace(f"@{key}@", image(SRC / filename))

    html = read("index.tpl").replace("@license@", read("three.LICENSE"))
    html = html.replace("@three@", read("three.min.js")).replace("@main@", script)
    (ROOT / "index.html").write_bytes(html.replace("\n", "\r\n").encode("utf-8"))

    page = TEMPLATE
    for i, path in enumerate([
        SRC / "previous/steps-preview.jpg", ROOT / "教学楼长阶.jpg",
        SRC / "previous/output.jpg", ROOT / "操场雪景.jpg",
    ]):
        page = page.replace(f"@{i}", image(path))
    (ROOT / "compare.html").write_bytes(page.encode("utf-8"))


if __name__ == "__main__":
    build()
