# Potato Studio · The 19-view rig

![The original potato at rest](art/level-center.png) ![A talking potato](art/level-right1-talk.png) ![Looking up](art/up-center.png) ![A blank drawing](art/blank-potato.png) ![A second puppet](art/pocket-crt.png)

Open **Potato Studio.html** from the [release ZIP](https://github.com/rezzoware/pngtuber-starter-kit/releases/latest/download/Two-Frames-Starter.zip) or [build it locally](../README.md#building-from-source). The desktop page contains the drawings, local MediaPipe Face Landmarker, fonts and controls. You can explore every pose with no account, internet connection, camera or microphone.

[Try your art](#replace-the-artwork) · [Stream with OBS](#stream-with-obs) · [Change the code](#change-the-code) · [Credits and licenses](CREDITS.md)

## Get moving

1. Unzip the kit. Double-click **Potato Studio.html** one folder up. Click **Play demo** for a 12-second loop through every drawing and mood. Use **Stop demo** to take over.
2. Pick a view on the **Pose board**. Drag inside the sunset scene to aim the eyes. Double-click the scene to center them. Click **Talk**, **Blink**, **Wink L** or **Wink R** to latch a pose. Click the same button again to release it. Hold **Space** over the stage to talk briefly. Click the stage first if a form control has keyboard focus.
3. Press **3** for Curious and nudge **Tilt** and **Lean** in opposite directions. Try the **Left brow** slider. Moving a brow manually selects Natural. **Reset** clears manual offsets, the gaze and latched poses, returns to Auto and restores the default sway. Use the head board to choose a different angle.
4. Try **Alpha**. The sunset is a separate preview layer. Your character can perform on any background.

## Follow your face

**Test model** processes one blank frame through the bundled model. It leaves the camera off. Use **Start camera** only when ready. Grant video permission and keep one face centered in even light. Relax your brows and lips, open your eyes and look at the middle of the screen. The app measures 12 steady frames to learn your neutral pose. Choose **Recenter** after moving your chair or camera.

| Try this | What to look for |
| --- | --- |
| Keep your head still and glance to one side | Both dark eyes move with their little cream glints. Motion is limited to two pixels sideways and one vertically on the 96 px drawing. Profiles have less room. |
| Wink on one side, then blink | The corresponding eye closes independently. A full blink closes both. The far eye is hidden in profile. |
| Turn slowly, then nod | Nine level drawings and five each looking up and down. **Turn sensitivity** changes how far you need to move. |
| Bring one ear closer to your shoulder | The whole head rotates around the lower face. The camera roll is limited to 22 degrees on either side. |
| Shift left and right in your chair | The puppet follows with a short delay. **Sway** adds idle movement. Set it to zero to keep only your live movement. Reduced-motion preferences start at zero. |
| Say “pea, pie, poo” | Lip distance and jaw opening drive the mouth. Rounded lips, a wider stretch and larger openings change its shape. This is visual tracking without speech recognition. |
| Raise one brow, relax, then smile | Watch the brow meters and the mood label. Try Auto again after choosing a preset. |

Gaze is a rough estimate from the iris positions relative to the eye corners and lids. It cannot tell which button you are looking at. When you blink, gaze holds still. Use the **Gaze** and **Brows** switches to turn their drawn effects off. **Idle blink** applies in manual mode. On camera, your eyelids take over.

Selecting a pose, clicking a manual face button such as **Blink**, or starting the demo stops the camera. Expression presets can be used while tracking. **Stop camera** releases video access. A lost face returns the puppet to center after a short grace period. If a control seems stuck, clear any overrides with **Reset** and **Recenter** while looking forward.

### Expression keys

| Key | Mood | Auto rule |
| --- | --- | --- |
| 0 | Auto | Let the tracker choose a mood |
| 1 | Natural | Relax the face. Brow and mouth movement still work. |
| 2 | Happy | Smile |
| 3 | Curious | Raise just one eyebrow. Auto follows the higher side. |
| 4 | Surprised | Raise both brows and widen your eyes or open your mouth |
| 5 | Focused | Squint or lower both brows |
| 6 | Sad | Turn the corners of your mouth down |

A new reaction needs about 115 ms of steady input. Relax for about 200 ms to release it. The extra time helps prevent flicker. A preset holds the expression while you talk, blink, turn and lean. These are drawing rules you can change. They do not measure how someone feels.

## Replace the artwork

**Quick exercise.** In **Art room**, click **Try Pocket CRT**. Open **Place eyes and mouth**, select **Left eye** and move X by one step. Try a turn. Click **Save rig**, choose **Use potato**, then **Load PNG or rig** and open your saved JSON. The TV and the changed eye position should return.

### One drawing

1. Start with a copy of [blank-potato.png](art/blank-potato.png) or [pocket-crt.png](art/pocket-crt.png). Draw your own character on a transparent square. Leave the face empty. Remove the eyes, brows, mouth and cheek marks from the drawing. The player adds those on top.
2. Keep the whole canvas, including transparent margins. Use a 96 × 96 square for predictable pixel art. Larger images are resampled to this size. Leave room above both eyes for raised brows and below the smile for a wide mouth.
3. Choose **Load PNG or rig**. One PNG keeps the body shape fixed. The face moves across it as you turn, and the whole character can lean and rotate. Use **Try Pocket CRT** for a version of the example with placement already adjusted to its bezel.
4. In **Place eyes and mouth**, start at **Level · center**. Choose a feature. Drag its target on the stationary drawing or use **X**, **Y** and **Size**. The origin is the top left. X grows rightward and Y grows downward. Size sets the width in pixels.
5. **Move all views** applies the same change to every visible instance of that feature. Turn it off for a single correction. Use **Visible** to hide a distant eye on a particular view and **Blush** to enable peach cheeks. The main pose board tests the result. Use the editor's angle menu to change which drawing you edit.
6. Test the widest turns, both winks, a raised brow and a talking pose. Use **Save rig** before switching characters or reloading. The downloaded **My Potato.rig.json** includes your normalized blank artwork, placement data and blush setting. Rename it for each character, keeping the .json ending. It excludes camera data, calibration, manual controls, mood selection and backgrounds. Keep your high-resolution source art separately.

### Nineteen distinct drawings

Copy [bodies.png](art/bodies.png), a single 96 × 1824 vertical sheet. Paint a different silhouette in each square. Use the same center of rotation and keep every cell populated. Avoid trimming cells, adding gutters or painting a second set of eyes. Consult [all-views.png](art/all-views.png) for direction.

| Rows from the top, starting at 1 | Pitch | Turns from screen left to right |
| --- | --- | --- |
| 1 through 5 | Up | −4, −2, 0, 2, 4 |
| 6 through 14 | Level | −4, −3, −2, −1, 0, 1, 2, 3, 4 |
| 15 through 19 | Down | −4, −2, 0, 2, 4 |

**Row 10 is home.** Import the entire sheet with **Load PNG or rig**. It starts with the potato's [placement map](art/anchors.json). Line up the center, turn off **Move all views**, then correct the other angles. Save your rig. Each entry in the map stores two eye positions and one mouth as `[x, y, width]`. A hidden eye is `null`. The JSON map alone is a source file. Use the JSON exported by **Save rig** to load a complete project.

Use PNGs up to 12 MiB and 16,777,216 pixels, with width up to 4096 and height up to 16384. A sheet must be exactly 19 times as tall as it is wide. A failed import leaves the previous character on screen.

The 38 individual idle and talking PNGs are useful for [Two Frames](../Two%20Frames.html). The flat [expressions.png](art/expressions.png) is a reference sheet of the original eight mouth and eyelid combinations per angle. The live rig draws its face over **bodies.png**. Editing a flattened pose only changes that PNG.

## Stream with OBS

Run the Python helper from the unzipped **Two Frames** folder, one level above this guide. It uses Python 3.9 or newer and its standard library.

- macOS or Linux · `python3 "Potato Studio.py"`
- Windows · `py -3 "Potato Studio.py"`

1. Keep the terminal running and open **one** controller at the first address printed, normally [127.0.0.1:47834](http://127.0.0.1:47834/). If the port is busy, add `--port 47835` and use the new printed addresses.
2. Load your saved project in this controller. Use **Preview** for the separate output. Only the character should appear. A browser may show a solid color behind transparency.
3. Choose **Copy address**. In OBS add a **Browser Source** above your game or background. Paste the URL ending in **/avatar**. Set width to **1280** and height to **720**.
4. Keep the controller tab visible. Start the demo or enable the camera there. Add audio separately in OBS. Record ten seconds, blink, speak, lean and check the result. If the image disappears, check the controller and reload the output. A stalled controller clears after about three seconds.
5. Save your art. Stop the camera, close the preview and press **Control+C** in the terminal to stop the helper.

**Privacy.** The face model runs in the controller. Potato Studio requests video only on a click and never requests a microphone. The standalone document works offline. The helper listens on this computer only. It relays a finished 96 × 96 transparent character PNG plus horizontal offset, vertical offset and rotation. Other local programs can see that output while it runs. The relay never receives raw webcam frames, facial landmarks or sound. OBS handles any recording or stream you choose to make.

## Change the code

Work in a copy. The named files below contain the commented source. The large HTML one folder up is generated. Leave the bundled third-party runtime and its [licenses](CREDITS.md) together.

| File | Where to experiment |
| --- | --- |
| [tracking.mjs](tracking.mjs) | `measures` reads landmarks, `choose` selects a drawing, `classify` maps expressions and `Driver.sample` handles calibration, smoothing and release |
| [face.mjs](face.mjs) | `paintFace` draws dot eyes, highlights, brows, cheeks and mouth. `expressionFace` applies presets. `demoPose` is the test performance. |
| [motion.mjs](motion.mjs) | `targetMotion` sets sway, rotation and lean. `FloatRig` eases between positions. |
| [artwork.mjs](artwork.mjs) | Import, PNG checks, linked placement and saved project format |
| [panel.mjs](panel.mjs) | Controls, webcam lifecycle, demo loop and output updates |
| [index.html](index.html) and [stage.css](stage.css) | Controller layout, sunset scene, sprite size and rotation pivot |
| [output.html](output.html) and [output.mjs](output.mjs) | The transparent browser source |
| [Potato Studio.py](../Potato%20Studio.py) | Loopback server and the pose relay |
| [paint.mjs](paint.mjs) | Recreates the included art and its anchor map. Running it overwrites those files in this copy. |
| [check.mjs](check.mjs) | Small, repeatable examples for testing the rig without a camera |
| [build.py](build.py) | Bundles the controller, art, local model, runtime and fonts into the portable page |

From this **Potato Studio** source folder, run `node check.mjs` with Node 18+ to test your changes. To regenerate the supplied illustrations from their drawing code, run `node paint.mjs` first, only in a copy. Run `python3 build.py` or `py -3 build.py` to rebuild the standalone page. Restart the Python helper after source edits because it reads the files at launch.

If your browser blocks video access on a local file, use the helper and its printed address. If **Test model** fails, unzip the complete kit and check that WebGL and WebAssembly are available. You can still experiment in manual mode. See [Build prompts](../Build%20prompts.md) for exercises you can give your coding agent.
