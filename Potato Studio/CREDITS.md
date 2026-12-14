# Potato Studio components

The drawings and controller are part of the Rezzoware Two Frames lesson. The desktop build includes the same MediaPipe files as the local helper. It embeds them as bytes for offline use.

- [Google MediaPipe Tasks Vision 0.10.32](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.32) supplies the JS and WebAssembly engines in `vendor`. The [Apache 2.0 license and notices](vendor/LICENSE) are included.
- The [Face Landmarker model](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task) is Google's float16 v1 task bundle. SHA-256 `64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff`. See [Google's Face Landmarker overview](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker).
- Barlow Condensed and VT323 are bundled with their [Barlow](type/Barlow-LICENSE.txt) and [VT323](type/VT323-LICENSE.txt) Open Font Licenses.

No face photos or recorded performances are included. The controller never transmits your webcam frames to a service.
