"""Build the double-click page using the Python standard library.

Edit the named source files, then run python3 build.py. The output includes its
fonts, sprites and both WASM implementations. No server token is embedded.
"""

import base64
import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parent


def data(name):
    """ASCII-safe binary payload for an offline document."""
    return base64.b64encode((BASE / name).read_bytes()).decode()


def text(name):
    """Use UTF-8 on all platforms, including Windows."""
    return (BASE / name).read_text(encoding="utf-8")


def make():
    """Assemble one portable HTML file from the commented source files."""
    html = text("index.html").replace("@SESSION@", "")
    # Keep the editor in both editions. Replace just the OBS URL panel, since
    # a separate application cannot receive updates from a file on disk.
    start = html.index('<section class="module stream">')
    end = html.index("</section>", start) + len("</section>")
    html = (
        html[:start]
        + """
<section class="module stream">
<div class="sectionline"><h2>Try it out</h2><span class="small">Offline</span></div>
<p>Use keys 1 to 6 for expressions. Press 0 for Auto. Look straight ahead with relaxed lips when you start the camera.</p>
<h2>Stream with OBS</h2>
<p>Run <b>Potato Studio.py</b> from the unzipped folder. Open the printed controller URL, load your saved rig and choose <b>Copy address</b>.</p>
</section>
"""
        + html[end:]
    )
    css = text("stage.css")
    for font in (
        "VT323-Regular.ttf",
        "BarlowCondensed-BoldItalic.ttf",
        "BarlowCondensed-SemiBold.ttf",
    ):
        css = css.replace(
            "/type/" + font, "data:font/ttf;base64," + data("type/" + font)
        )
    html = html.replace(
        '<link rel="stylesheet" href="/stage.css">', "<style>" + css + "</style>"
    )
    # Block network connections. Blob URLs let the local model and PNG loader
    # read only bytes created in this document.
    html = html.replace(
        '<meta charset="utf-8">',
        """<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; font-src data:; script-src 'unsafe-inline' blob: 'wasm-unsafe-eval'; connect-src blob:; base-uri 'none'; object-src 'none'">""",
    )
    assets = {
        name: data(name)
        for name in ["vendor/vision_bundle.mjs", "models/face_landmarker.task"]
        + [
            "vendor/wasm/vision_wasm_" + variant + "." + ext
            for variant in ("internal", "nosimd_internal")
            for ext in ("js", "wasm")
        ]
    }
    art = {
        "png": "data:image/png;base64," + data("art/bodies.png"),
        "anchors": json.loads(text("art/anchors.json")),
        "crt": data("art/pocket-crt.png"),
    }
    # The first-party modules use distinct names. Inline them in dependency
    # order. Remove static relative imports only, keeping the lazy vendor import.
    src = []
    for name in ("tracking.mjs", "face.mjs", "motion.mjs", "artwork.mjs", "panel.mjs"):
        part = re.sub(
            r"""(?ms)^import\s*\{[^}]*\}\s*from\s*['"]\./[^'"]+['"];?""", "", text(name)
        )
        assert "</script" not in part.lower() and not re.search(
            r"(?m)^import\s", part
        ), name
        src.append("// Source file: " + name + "\n" + part)
    inline = (
        '<script id="artdata" type="application/json">' + json.dumps(art) + "</script>"
    )
    inline += (
        '<script id="packed" type="application/json">'
        + json.dumps(assets)
        + "</script>"
    )
    inline += '<script type="module">\n' + "\n".join(src) + "</script>"
    html = html.replace('<script type="module" src="/panel.mjs"></script>', inline)
    assert (
        "@SESSION@" not in html and "const filesByPath" in html and 'id="map"' in html
    )
    (BASE.parent / "Potato Studio.html").write_text(html, encoding="utf-8")
    print("Standalone Potato Studio created.")


if __name__ == "__main__":
    make()
