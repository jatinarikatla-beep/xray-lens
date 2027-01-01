# X-Ray Lens

A playful simulated X-ray webcam filter. The skull and finger bones are illustrations aligned to tracked landmarks. This cannot see through objects or produce medical images.

Drag the scan area with a mouse or touchscreen. In camera mode, pinch inside a box to move it or pinch a corner to resize it. Two pinches in one box scale it. Open your fingers to release. Reset boxes restores the selected layout. Try Window, Split, Bands or Full. Photo saves a PNG locally.

## Run locally

Run `python -m http.server 8173 --bind 127.0.0.1` in this folder and open http://127.0.0.1:8173 in Chrome. Camera access requires localhost or HTTPS. All models and images are served from this folder. Camera frames are processed in the browser. No microphone is requested.

## Hosting

For GitHub Pages, publish the root of the main branch. No build step is needed.

## Credits

The demo portrait and skull are AI-generated. The vision folder contains Google MediaPipe Tasks Vision 0.10.22-rc.20250304 and the float16 v1 Face Landmarker and Hand Landmarker task bundles from Google. See vision/LICENSE.txt for the Apache 2.0 license.

- https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker
- https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker
In Window, Split or Bands, pinch in empty space and drag diagonally until the outline turns green. Release to add the box. To remove one, drag its interior and release your pinch over Delete. Losing tracking cancels an unfinished creation or deletion.
