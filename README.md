# Two Frames · PNGTuber starter kit

**Give a potato a speaking part.** Hold Space to talk, let go to smile. Then try a microphone, face tracking or your own artwork.

**[Download the ready-to-run ZIP](https://github.com/rezzoware/pngtuber-starter-kit/releases/latest/download/Two-Frames-Starter.zip)** · [Build with an AI assistant](Build%20prompts.md) · [OBS setup](#optional-obs-demo-for-the-simple-two-picture-version) · [Reuse and credits](REUSE.md)

**[Follow the illustrated tutorial](https://rezzoware.com/?rw_screen=pngtuber)** · [Watch the full episode on YouTube (11:30)](https://youtu.be/C6lHTHUzro4)

[![Two Frames playing the potato over a pixel sunset, with microphone controls and the OBS output address](screenshots/controller.jpg)](screenshots/controller.jpg)

*The two-image potato in the OBS helper. You can test it with Space while the mic is off.*

## Your first 30 seconds

Extract the downloaded folder. Open **Space bar.html** on your computer and press Space. The mouth switches between `idle.png` and `talking.png`. Replace both pictures with matching drawings to make the avatar yours. You can try this with your mic and camera off.

| Open after unzipping | What to try next |
| --- | --- |
| **Two Frames.html** | Load your two pictures. Enable the microphone and set the threshold just above room noise. |
| **Potato Studio.html** | Choose **Play demo** for the 19 views, eye movement and expressions. Try a blank PNG or a strip of views in [Art room](Potato%20Studio/README.md#replace-the-artwork). |
| **Sunset Relay.html** | Play the small game from the episode or use it as a background for the OBS test. |

### Building from source

The release ZIP includes the generated **Potato Studio.html**. If you cloned the repository or downloaded GitHub’s source archive, run `python3 "Potato Studio/build.py"` from the project root, or `py -3 "Potato Studio/build.py"` on Windows. Python 3.9 or newer is enough. The other two HTML examples work as they are. Run `node "Potato Studio/check.mjs"` with Node 18+ for a camera-free rig check.

## Build along with Rez

[<img src="https://i.ytimg.com/vi/C6lHTHUzro4/maxresdefault.jpg" alt="Watch I Built My Own VTuber Software With AI on YouTube" width="520">](https://youtu.be/C6lHTHUzro4)

[Watch from the start](https://youtu.be/C6lHTHUzro4) · [Two PNGs · 1:50](https://youtu.be/C6lHTHUzro4?t=110) · [Microphone · 2:53](https://youtu.be/C6lHTHUzro4?t=173) · [Head turns · 5:02](https://youtu.be/C6lHTHUzro4?t=302) · [OBS · 9:43](https://youtu.be/C6lHTHUzro4?t=583)

Try the talking potato right in the [written tutorial](https://rezzoware.com/?rw_screen=pngtuber#start). You can test it with Space before giving the app access to a mic or camera.

## Try Potato Studio in one minute

[![Potato Studio showing the Curious expression, face tracking controls, motion sliders and 19-view pose board](screenshots/rig.jpg)](screenshots/rig.jpg)

*Curious, looking up and to the right. Click a pose and try a different expression without turning on the camera.*

1. Open **Potato Studio.html** in a desktop browser and press **Play demo**. Stop it to take control.
2. Drag across the scene to move the little dot eyes. Double-click to look straight ahead. Press **3** for the raised eyebrow and try **Wink L**. Press **0** to return to Auto.
3. Choose **Try Pocket CRT** in **Art room**. The same controls work on the tiny TV. Choose **Use potato** to switch back. **Save rig** before switching if you made edits.
4. For live tracking, choose **Test model**, then **Start camera**. Look ahead with relaxed lips and open eyes for 12 steady frames. Try a smile and a slow lean. **Stop camera** releases the camera.

[Follow the rig and artwork guide](Potato%20Studio/README.md) · [See the 19 angles](Potato%20Studio/art/all-views.png) · [Use the lesson prompts](Build%20prompts.md)

**Streaming the tracked potato?** Launch `python3 "Potato Studio.py"` from this folder, or `py -3 "Potato Studio.py"` on Windows. Open the printed controller address. Use **Copy address** for the transparent OBS Browser Source. The [full guide](Potato%20Studio/README.md#stream-with-obs) covers setup and troubleshooting.

The rest of this page covers the simpler two-picture version, including its separate OBS helper.

<details>
<summary>See all 19 potato drawings</summary>

![The same potato at nineteen angles](Potato%20Studio/art/all-views.png)

</details>

## The two-picture version

A PNGTuber starter from Rezzoware. The basic avatar runs inside **Two Frames.html**. The included pixel robot is drawn in the file. It works offline, has no account or API key, and never records or sends audio.

## Try the demo

1. Open **Two Frames.html** in a desktop browser. Hold **Space** or press **Hold to talk**. Let go and watch the mouth close. No microphone is needed.
2. Raise **Hold** to 500 ms. Tap Space a few times. Compare this with 0 ms. Start around **120 ms** to bridge the little gaps between words.
3. To try voice control, click **Turn mic on** and approve microphone access. Pause, speak softly, then pause again. Put **Threshold** above the noise in the room and below your quiet speech. Try **−32 dBFS** first. If the mouth opens in silence, move the threshold right. If it misses words, move it left.
4. Click **Turn mic off** to release the microphone. If access is unavailable, Space still works.

Some browsers limit microphone access for local files. If Python 3 is installed, open a terminal in this folder and run `python3 -m http.server 8765 --bind 127.0.0.1`. Open [the local demo](http://127.0.0.1:8765/Two%20Frames.html) in your browser. Press **Ctrl+C** in the terminal to stop the server.

## Try Rez's talking potato

Load **idle.png** in **Idle PNG** and **talking.png** in **Talking PNG**. Both are 96 × 96 transparent images from the episode. Hold Space and check the eyes. Switch to Green, press H and you have a clean shot.

## Bring your own artwork

Duplicate a transparent character drawing you own or have permission to use. Change only the mouth in the duplicate. Export the whole canvas twice without trimming. Use **Idle PNG** for the closed mouth and **Talking PNG** for the open mouth. Both images must have the same width and height. The preview keeps the last working pair until the sizes match.

Hold Space and look at the eyes. If they jump, line up the canvases in your art editor. Check the gap between the chin and collar against **Green**. **Restore demo** brings the robot back. Reloading clears the images and resets the controls.

## Follow the episode

[Build prompts.md](Build%20prompts.md) contains the requests from the episode, plus the checks to run after each change. For the shortest path from two images to a stream, try steps 1, 2, 5 and 6. Compare any tracking features you build with the working example in Potato Studio.

## Optional OBS demo for the simple two-picture version

This example uses the two PNGs in this folder. It needs Python 3.9 or newer on the same computer as your browser and OBS. If you already have Python, there are no packages to install. You can also ask your coding agent to build its own version with the prompts above.

1. Unzip the complete folder. You can try the potato as supplied. To use your own character, make a copy of the folder and replace **idle.png** and **talking.png** there. Use matching canvas sizes and transparent backgrounds.
2. Open a terminal in that folder. Run `python3 "OBS Preview.py"` on Mac or Linux, or `py -3 "OBS Preview.py"` on Windows.
3. Open the controller URL printed by the program. Use only one controller tab. This version reads your two saved PNGs at startup. Click **Preview** to see the output. Hold Space in the controller to test the mouth without sharing your microphone.
4. Choose **Copy address**. Paste it into a Browser Source in OBS above a background, with width **1280** and height **720**. The output page shows only your avatar. The preview background is omitted. Keep the terminal running and the controller tab visible while you perform.
5. Try the microphone only if you want it to drive the mouth. OBS handles your audio separately. Check that your microphone appears only once in the mixer.
6. Use the Gameplay and Chatting prompts in step 6 of [Build prompts.md](Build%20prompts.md). Try a ten-second recording and play it back before going live.
7. To finish, turn the mic off if you enabled it, close the pages and press Control+C in the terminal. Restart the helper after changing PNGs and refresh the output in OBS.

The helper listens only on the local computer. It serves the two PNGs to the output and relays the open or closed mouth state. It never transmits microphone audio. Other programs on the same computer can access the output while it runs. The supplied Python example does not control OBS. It leaves your scenes, stream settings and accounts alone.

If the port is busy, add `--port 47833` to the command and copy the new address. The video uses the Two Frames helper. By default, open `http://127.0.0.1:47832/` in your browser. Under **OBS output**, **Copy address** gives you `http://127.0.0.1:47832/avatar` for OBS. If you change the port, use the addresses from the running helper. If you built your own app, copy its transparent output link.

### One avatar, two OBS scenes

| Gameplay | Chatting |
| --- | --- |
| [![The talking potato in the lower right of Sunset Relay](screenshots/gameplay.png)](screenshots/gameplay.png) | [![The same potato enlarged and centered in a workshop](screenshots/chatting.png)](screenshots/chatting.png) |

These are frames from the OBS recording. In the second scene, choose **Add Existing** for the same Browser Source. Resize it in the scene and keep one controller running. In this demo the recording of Rez’s voice drives the mouth.

## Capture the stage

Choose **Green** and press **H** to hide the controls. Capture the browser window in your editor or streaming app and key out the green. The demo switches PNGs and leaves sound recording to your recording software. Keep the preview visible so the browser keeps it updating.

**Transparent** previews alpha over a checkerboard. H removes the checkerboard. Alpha output requires a capture method that preserves transparency. An ordinary window capture may show a solid background. Press **H**, **Esc** or click the stage to return. H leaves the microphone running.

## Two prompts to build your own

Paste one at a time into a coding assistant. Test each change before asking for the next.

### 1. Make the swap work

> Build one self-contained HTML file named Two Frames.html with plain HTML, CSS and JavaScript. Draw an original pixel robot with two mouth poses as the demo. Provide two local PNG pickers called Idle PNG and Talking PNG. Keep the same center, canvas and scale in both poses. If dimensions differ, show both sizes and keep the last valid pair visible. Hold Space or press and hold a button to show the talking pose. Release or leave the window to return to idle. Include a green background and a shortcut to hide and restore the controls. No microphone yet. Use no libraries, network calls or external assets. Return the complete file. Explain how I can test a good pair and a mismatched pair.

### 2. Drive the mouth from sound

> Keep the working HTML and add optional microphone control with Web Audio. Request audio only after a Turn mic on click. Show a live RMS level meter in dBFS. Switch to talking when the level crosses an adjustable threshold from −60 to −10 dBFS, default −32. Hold the mouth open for 120 ms after the last crossing, adjustable from 0 to 500 ms. Keep Space and the manual button working if permission is denied or the mic is missing. Turn mic off must stop every audio track and close the audio context. Handle cancellation during the permission prompt. Never record, monitor through the speakers, upload or store any input. Return the full updated HTML and a short test plan for room noise, quiet speech, a keyboard tap and a short pause.

## Sunset Relay

Try the game from the video as a local Browser Source below your avatar. See step 6 in Build prompts.md. The game runs offline and accepts Space or a tap to jump.


## Reuse

The original software is MIT licensed. Original sample artwork and guides use CC BY 4.0. Rezzoware branding, Rez and Tomo are excluded. Read [reuse and credits](REUSE.md) before redistributing.

[Rezzoware](https://rezzoware.com/) · [Watch the channel](https://www.youtube.com/@Rezzoware) · [Report a problem](https://github.com/rezzoware/pngtuber-starter-kit/issues)
