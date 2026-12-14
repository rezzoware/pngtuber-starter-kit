"""Run the self-contained potato controller and OBS output on this computer."""

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import threading
import time
import secrets
import json
import math
import base64

BASE = Path(__file__).resolve().parent / "Potato Studio"
TOKEN = secrets.token_urlsafe(30)
TYPES = {
    ".html": "text/html; charset=utf-8",
    ".mjs": "text/javascript",
    ".js": "text/javascript",
    ".css": "text/css",
    ".png": "image/png",
    ".ttf": "font/ttf",
    ".wasm": "application/wasm",
    ".task": "application/octet-stream",
}
TYPES.update({".md": "text/plain; charset=utf-8"})
guard = threading.Condition()
# The latest fully painted 96 px PNG lives only in memory. OBS never receives
# a camera frame, a landmark array, rig file paths or the raw uploaded drawing.
pose, serial, seen = [0, 0, 0], 0, 0
sprite = ""
picture_id = 0


def load():
    """Read the public runtime assets once and stamp this run's controller."""
    # Serve just these named assets. No directory listing or arbitrary file paths.
    TYPES[".json"] = "application/json"
    paths = [
        "face.mjs",
        "motion.mjs",
        "artwork.mjs",
        "art/anchors.json",
        "art/bodies.png",
        "art/pocket-crt.png",
        "index.html",
        "output.html",
        "stage.css",
        "panel.mjs",
        "tracking.mjs",
        "output.mjs",
        "vendor/vision_bundle.mjs",
        "models/face_landmarker.task",
        "type/VT323-Regular.ttf",
        "type/BarlowCondensed-BoldItalic.ttf",
        "type/BarlowCondensed-SemiBold.ttf",
    ]
    paths.extend(
        "vendor/wasm/vision_wasm_" + variant + "." + ext
        for variant in ["internal", "nosimd_internal"]
        for ext in ["js", "wasm"]
    )
    pages = {}
    for name in paths:
        path = BASE / name
        url = {"index.html": "/", "output.html": "/avatar"}.get(name, "/" + name)
        data = path.read_bytes()
        if url == "/":
            data = data.replace(b"@SESSION@", TOKEN.encode())
        pages[url] = (TYPES[path.suffix], data)
    return pages


class Handler(BaseHTTPRequestHandler):
    """Share the latest finished pose with local output windows only."""

    def log_message(self, *args):
        pass

    def headers_for(self, kind, size=None):
        """Allow local MediaPipe only. The output page never has device access."""
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' blob: data:; "
            "connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
        )
        self.send_header(
            "Permissions-Policy",
            "microphone=(), camera=" + ("(self)" if self.path == "/" else "()"),
        )
        if size is not None:
            self.send_header("Content-Length", str(size))
        self.end_headers()

    def do_GET(self):
        """Serve an asset or a sequence of in-memory updates for an OBS page."""
        if self.headers.get("Host") != self.server.address:
            self.send_error(403)
            return
        if self.path == "/events":
            self.headers_for("text/event-stream")
            # Each output gets an initial complete snapshot. Subsequent messages
            # usually need only position and rotation. Discard stale controllers.
            last = received = -1
            while True:
                with guard:
                    if last == serial:
                        guard.wait(0.85)
                    last = serial
                    live = time.monotonic() - seen < 3.0 and bool(sprite)
                    frame = sprite if live and received != picture_id else ""
                    received = picture_id if live else -1
                    payload = json.dumps([pose if live else None, frame])
                try:
                    self.wfile.write(("data: " + payload + "\n\n").encode())
                    self.wfile.flush()
                except OSError:
                    return
        page = self.server.pages.get(self.path)
        if page is None:
            self.send_error(404)
            return
        kind, data = page
        self.headers_for(kind, len(data))
        self.wfile.write(data)

    def do_POST(self):
        """Check the session, motion range and PNG header before notifying viewers."""
        # Require the controller origin and an ephemeral session header. Bound the
        # payload and accept only three numbers plus a small, fixed-size PNG.
        global pose, serial, seen, sprite, picture_id
        if not (
            self.headers.get("Host") == self.server.address
            and self.path == "/pose"
            and self.headers.get("Origin") == "http://" + self.server.address
            and self.headers.get("X-Controller") == TOKEN
        ):
            self.send_error(403)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 65000:
                raise ValueError
            motion, frame = json.loads(self.rfile.read(length))
            if not isinstance(motion, list) or len(motion) != 3:
                raise ValueError
            if any(
                type(v) not in (int, float) or not math.isfinite(v) or abs(v) > 32
                for v in motion
            ):
                raise ValueError
            if not isinstance(frame, str):
                raise ValueError
            if frame:
                pixels = base64.b64decode(frame, validate=True)
                if (
                    pixels[:24]
                    != b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x60\x00\x00\x00\x60"
                ):
                    raise ValueError
        except (ValueError, TypeError, OverflowError, RecursionError):
            self.send_error(400)
            return
        with guard:
            pose = motion
            if frame:
                sprite = frame
                picture_id += 1
            serial += 1
            seen = time.monotonic()
            guard.notify_all()
        self.send_response(204)
        self.end_headers()


def main():
    """Bind only to loopback. Shut down the server when the terminal closes."""
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=47834)
    args = cli.parse_args()
    try:
        pages = load()
        server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    except FileNotFoundError as e:
        raise SystemExit(f"Unzip the complete folder first. Missing {e.filename}")
    except OSError as e:
        raise SystemExit(f"{e}. If the address is busy, try --port 47835.")
    with server:
        server.pages = pages
        server.address = "127.0.0.1:" + str(server.server_port)
        print("Open one controller at http://" + server.address + "/")
        print("OBS Browser Source     http://" + server.address + "/avatar")
        print(
            "Press Control+C to stop. No webcam or microphone starts here.", flush=True
        )
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
