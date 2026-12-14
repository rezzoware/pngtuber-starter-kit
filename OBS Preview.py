"""Optional local output for the two supplied PNGs. Run with Python 3.9+.
No installer, device access, OBS settings changes or external network requests.
"""

import argparse
import secrets
import struct
import threading
import time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
TOKEN = secrets.token_hex(20)
state = threading.Condition()
version = 0
speaking = False
last_update = 0.0

# This mode reuses the original offline controller. Only the current mouth state
# goes from that controller to the local helper. Artwork is read once at startup.
PANEL = """
<section class="panel" id="bridge">
  <h2>OBS output</h2>
  <p class="note">Using idle.png and talking.png from this folder. Leave this tab open.</p>
  <input aria-label="Browser Source URL" id="url" readonly
    style="display:block;width:100%;padding:9px;margin:12px 0;background:#151124;color:var(--mint);border:1px solid var(--line);border-radius:6px;font:14px monospace">
  <button id="copyUrl">Copy address</button>
  <a id="previewOutput" style="color:var(--mint);margin-left:10px" target="_blank" rel="noopener">Preview</a>
  <p class="note" id="wire" role="status">Connecting to the local output…</p>
</section>"""
BRIDGE = """
// Show the transparent output address for this exact port.
const field = document.getElementById('url');
field.value = document.getElementById('previewOutput').href = location.origin + '/avatar';
const wire = document.getElementById('wire');
document.getElementById('copyUrl').onclick = async function() {
  try {
    await navigator.clipboard.writeText(field.value);
    this.textContent = 'Copied';
    setTimeout(()=>this.textContent='Copy address',1800);
  } catch {
    field.select();
    wire.textContent='Copy the selected address, then paste it into an OBS Browser Source.';
  }
};
let busy=false, previous=null;
// Send one mouth bit at a time. Catch up if the state changes in flight.
async function publish() {
  if (busy) return;
  busy=true;
  const active=speaking;
  try {
    const r=await fetch('/mouth',{method:'POST',body:active?'1':'0',headers:{'X-Controller':'%KEY%'}});
    if(!r.ok) throw Error();
    previous=active;
    if(wire.dataset.state!=='ok') {
      wire.textContent='Local output ready. Add your microphone separately in OBS.';
      wire.dataset.state='ok';
    }
  } catch {
    wire.textContent='Helper disconnected. Restart it and reload this tab.';
    wire.dataset.state='down';
  } finally {
    busy=false;
    if(active!==speaking) publish();
  }
}
// Relay changes immediately, then refresh the idle timeout during long holds.
new MutationObserver(()=>{if(previous!==speaking || busy) publish()}).observe($('state'),{childList:true});
publish();
setInterval(publish, 1100);
"""
OUT = """<!doctype html><html><head><meta charset="utf-8"><title>Two Frames | Avatar</title>
<style>html,body{background:transparent;margin:0;overflow:hidden}
img{position:absolute;inset:0;width:100vw;height:100vh;object-fit:contain}
.pixel{image-rendering:pixelated}</style></head><body>
<img src="/idle.png" alt="Idle" id="idle"><img src="/talking.png" alt="Talking" id="talk" hidden>
<script>
const idle=document.getElementById("idle"),talk=document.getElementById("talk");
function display(open){idle.hidden=open;talk.hidden=!open}
// Only the two PNGs and the current mouth state reach this page.
const poses=new EventSource('/states');
poses.onmessage=e=>display(e.data==='1');
poses.onerror=()=>display(false);
</script></body></html>"""


def assets():
    """Check the two images and inject the OBS controls into an in-memory copy."""
    pngs = {
        f"/{name}": (ROOT / name).read_bytes() for name in ("idle.png", "talking.png")
    }
    sizes = set()
    for data in pngs.values():
        if not data.startswith(b"\x89PNG\r\n\x1a\n") or len(data) < 24:
            raise SystemExit("Use two real PNG files called idle.png and talking.png.")
        w, h = struct.unpack(">II", data[16:24])
        if not w or not h or max(w, h) > 8192 or w * h > 16777216:
            raise SystemExit(
                "Each PNG must be at most 16 megapixels and 8192 pixels per side."
            )
        sizes.add((w, h))
    if len(sizes) != 1:
        raise SystemExit("The two PNGs must use the same canvas size.")
    pixel = w <= 256 and h <= 256
    control = (ROOT / "Two Frames.html").read_text(encoding="utf-8")
    control = control.replace("connect-src 'none'", "connect-src 'self'").replace(
        "img-src data:", "img-src 'self' data:"
    )
    control = control.replace(
        '<section class="panel" aria-label="Avatar images">', PANEL + "<section hidden>"
    )
    control = control.replace(
        "const fallback=[drawBot(false),drawBot(true)];",
        "const fallback=['idle.png','talking.png'].map(name=>({src:'/'+name,name}));",
    )
    control = control.replace(
        "#avatar.demo{height:84%;image-rendering:pixelated;transform:translateY(2.5%)}",
        "#avatar.demo{image-rendering:pixelated}" if pixel else "",
    )
    control = control.replace("</script>", BRIDGE.replace("%KEY%", TOKEN) + "</script>")
    output = OUT.replace("<img src", '<img class="pixel" src') if pixel else OUT
    return {"/": control.encode(), "/avatar": output.encode(), **pngs}


class Handler(BaseHTTPRequestHandler):
    """Serve only known pages on this port. Keep the shared state in memory."""

    def log_message(self, *args):
        pass

    def local(self):
        return self.headers.get("Host") == self.server.authority

    def headers_for(self, kind, data=None):
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("X-Content-Type-Options", "nosniff")
        if self.path != "/":
            self.send_header("Permissions-Policy", "camera=(), microphone=()")
        if data is not None:
            self.send_header("Content-Length", str(len(data)))
        self.end_headers()

    def do_GET(self):
        """Stream changed poses and reset to idle if the controller disappears."""
        if not self.local():
            self.send_error(403)
            return
        if self.path == "/states":
            self.headers_for("text/event-stream")
            seen = -1
            while True:
                with state:
                    if seen == version:
                        state.wait(1.0)
                    seen = version
                    bit = int(speaking and time.monotonic() - last_update < 3.5)
                try:
                    self.wfile.write(f"data: {bit}\n\n".encode())
                    self.wfile.flush()
                except OSError:
                    return
        data = self.server.pages.get(self.path)
        if data is None:
            self.send_error(404)
            return
        self.headers_for(
            "image/png" if self.path.endswith(".png") else "text/html; charset=utf-8",
            data,
        )
        self.wfile.write(data)

    def do_POST(self):
        """Accept exactly one byte from this run's local controller."""
        global speaking, version, last_update
        if not (
            self.local()
            and self.path == "/mouth"
            and self.headers.get("X-Controller") == TOKEN
            and self.headers.get("Origin") == "http://" + self.server.authority
            and self.headers.get("Content-Length") == "1"
        ):
            self.send_error(403)
            return
        bit = self.rfile.read(1)
        if bit not in (b"0", b"1"):
            self.send_error(400)
            return
        with state:
            speaking = bit == b"1"
            version += 1
            last_update = time.monotonic()
            state.notify_all()
        self.send_response(204)
        self.end_headers()


def main():
    """Bind to this computer and print both addresses for the selected port."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=47832)
    args = parser.parse_args()
    pages = assets()
    try:
        server = ThreadingHTTPServer((HOST, args.port), Handler)
    except OSError as exc:
        raise SystemExit(f"{exc}. Try adding --port 47833 to the command.")
    with server:
        server.pages = pages
        server.authority = f"{HOST}:{server.server_port}"
        print("Open the controller in a browser at http://" + server.authority + "/")
        print("OBS Browser Source     http://" + server.authority + "/avatar")
        print("Press Ctrl+C in this terminal to stop the helper.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
