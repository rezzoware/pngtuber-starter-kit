# Build your VTuber with an AI coding agent

Open a new project folder in your coding assistant. Give it the two transparent PNGs you want to use, or start with the potato in this folder. Send one request at a time. After each test passes, save a copy before you move on. If a test fails, take a screenshot and tell the agent what you did, what you saw and what you expected.

**From the two-image Short** • Open [Space bar.html](Space%20bar.html) in the unzipped folder. Hold Space and release it. The two files next to it are the same drawings you saw on screen. Open the HTML file in a text editor to see how it works. Then ask your agent to add the mic in step 2. For the finished mic example, open [Two Frames.html](Two%20Frames.html).

**Fast path to OBS** • Start with **1** and **2**, then jump to **5** and **6**. You can stream a two-image avatar without a webcam. The tracking and gesture sections are optional.

## 1. Make the mouth move · 02:24

> Build one local HTML file. Let me load two transparent images. Show the first one until I hold the space bar. Show the second one while I hold it. Give me the whole file and tell me how to run it.

**Check** • Hold Space, release it, and do it again. The eyes and chin should stay in exactly the same place. If they jump, draw both images on identical canvases and export without trimming.

To try the finished example, open **Two Frames.html**. Pick **idle.png** for Idle PNG and **talking.png** for Talking PNG.

## 2. Follow my voice · 02:53

> Keep Space working. Add a Turn mic on button, a level meter, an adjustable talking threshold and a hold time that starts at 120 milliseconds. Ask for mic permission only after I click. When I click Turn mic off, release the device. Keep sound on my computer and never record it. Show me how to test it with the mic off first.

**Check** • Set the threshold above the quiet room level. Speak softly, pause, then try a full sentence. If the mouth flickers, increase the hold a little. If it stays open during short pauses, lower it.

## 3. Try one blink · 04:29

[MediaPipe](https://github.com/google-ai-edge/mediapipe) is Google's open-source toolkit. Its [Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js) can provide separate eye blink scores. Start with a meter to see what the camera is detecting.

> Use MediaPipe Face Landmarker in video mode with face blendshapes enabled. Show a meter for eyeBlinkLeft and another for eyeBlinkRight. Keep the camera off until I click Start. Keep frames local, label left and right from my perspective, let me stop the camera and use the app without it. Tell me what dependencies you added and how to launch the app locally.

**Check** • Wink, then try the other eye. The winked eye should show a bigger change than the other eye. Blink normally and both should respond. If the labels look reversed, check whether the preview is mirrored.

> Now swap in my closed-eye artwork when I blink and go back to open eyes when I relax. Keep the mouth independent. Add a way to test a blink without the camera.

You can draw two more full-size PNGs with closed eyes, one for each mouth state. Independent winks need separate eye layers or additional poses. If the eyes flutter, add separate thresholds for closing and reopening.

### Three drawings for your first turn · 05:20

> Give me a slider and three image slots for left, center and right. Keep the neck in the same place on all three canvases. Start on center. Show the left or right drawing as I drag the slider that way. Leave the camera off.

**Check** • Hold the slider near a boundary. If the images flicker, ask your agent to change poses only after the slider moves a little farther. Check where the jaw meets the collar against a bright background on both sides.

### Make the head turn like Potato Studio

Compare [the potato view sheet](Potato%20Studio/art/all-views.png) with your drawings. The simple version can start with left, center and right. The complete tracked demo is **Potato Studio.html** in this folder.

> Use the blank 19-view potato strip in Potato Studio/art/bodies.png and the placements in Potato Studio/art/anchors.json. Follow the row order in Potato Studio/README.md. Draw the original dot eyes and their cream highlights as one moving shape per eye. Keep the face on its own layer. Ask for camera access only when I press Start. Calibrate over 12 stable frames. Use the Face Landmarker head transformation matrix to select nine level views, five up and five down. Add a small overlap between angle thresholds so it stays steady. Let me recenter. Keep both eyelids and the mouth independent on every view. Return to idle if my face disappears. Please show me where to adjust sensitivity and how to replace these drawings with my own.

**Check** • Turn slowly, then nod without turning. Hold halfway between two pictures for a few seconds. Wink as you talk. The mouth and eyes should stay lined up. Compare the tracked result to the manual pose board.

### Give the eyes a little life

> Estimate gaze from each iris relative to its eye corners. Calibrate with the performer looking forward. On a 96 px avatar move the entire dark eye and its highlight together by up to two pixels sideways and one up or down. Hold gaze through a blink. Move each brow independently. Add a small amount of sway with an off switch, then map head roll and side-to-side movement separately. Keep the neutral pose identical to my drawing.

**Check** • Move just your eyes. Turn without leaning. Lean without turning. Set sway to zero and hold still. Compare the neutral face with the original at 4× zoom.

### Bring your own puppet

> Let me load one blank transparent square or 19 stacked squares in the order shown in the Potato Studio guide. Let me adjust each eye and mouth by dragging, hide a far eye per view, and save a file with my art and face positions. Keep my last working character if a new file fails. Start with the included Pocket CRT example. Do all of this locally.

**Check** • Save a character, switch back to the potato, then load the saved rig. Check the far eye on a profile and try blinking while talking.

## 4. Pick one signature move · 06:03 to 07:28

MediaPipe gives your agent a signal. You decide what happens when that signal stays high. In the episode, a held eyebrow calls up a whole skeptical expression. In Potato Studio it can trigger Curious.

**One eyebrow** • In Potato Studio, press **3** to try Curious. Return to **0** for Auto. Read the rules in `tracking.mjs` and try adding your own.

> Show each brow signal. When one eyebrow stays raised and the other is relaxed for a quarter second, show my skeptical pose. Restore the previous expression when I relax. Make the delay adjustable and give me a test button.

**Hand signs** • A sign needs a matching hand or arm drawing.

> Add MediaPipe Gesture Recognizer and show which hand was detected. Map thumbs up and the peace sign to my drawings. For finger counts, check which fingers are extended. Let me test each pose from a key before using the camera. If tracking disappears, return to neutral.

**Check** • Raise one hand at a time. For three, look for three extended fingers, a folded pinky and a thumb. Check the sleeve and shoulder against a bright color.

**Head turns**

> Start with front, left and right. Use a matched idle and talking pair for each direction. Add arrow keys and a slow rehearsal so I can check the collar and neck before connecting tracking. Keep my side glance independent of the head turn.

**Tea at 07:07** • Rez Studio currently checks for curled fingers near the mouth. The animated detector is a proposed upgrade. Try this experiment if an empty hand triggers a sip.

> Add a switchable object detector for a cup or bottle. Require the drink to be near the tracked hand and approach the mouth before triggering a sip. Show a debug view of those checks. Test an empty hand, a cup on a desk, then a real sip. Compare frame rate with detection on and off.

## 5. Add transparent output to your app · 09:27

The video uses **Two Frames**, the sample in the ZIP. If you’re following along with it, skip to step 6. If you’re building your own app, ask your agent for the feature below and use the output address from your app.

> Give me a local page for OBS that shows just my avatar on a transparent background. Keep it in sync with my preview, and add a button to copy the address. Use one instance of the controller for the microphone and camera. The output page must have no controls, no audio and no access to my devices. Serve it only on this computer. Include instructions to start and stop it.

**Check** • Open the copied address in a second window. Keep the controller visible, press Space and watch both mouths move. The output should have no controls. Test transparency over a solid color in OBS. The sample implementation in this folder is optional.

## 6. Set up OBS scenes · 09:43

**Two-picture shortcut**  From the unzipped Two Frames folder run `python3 "OBS Preview.py"` on macOS or `py "OBS Preview.py"` on Windows with Python 3.9 or later. The helper loads idle.png and talking.png from its folder. To use your own art, replace those files before starting it. Open the controller link it prints. Use Space to test the mouth, or enable your mic. Keep the helper running and the controller tab open.

**Which address goes where?**

| Destination | Two Frames example | What appears |
| --- | --- | --- |
| Browser tab | `http://127.0.0.1:47832/` | Controller with the mic and preview |
| OBS Browser Source | `http://127.0.0.1:47832/avatar` | Avatar on transparency |

Under **OBS output** in the controller, click **Copy address**. Paste the copied link into OBS. The port can change. Use the value from your running helper. A custom app can use a different path.

**Try the same game**  Add a Browser Source called Sunset Relay. Select Local file and choose Sunset Relay.html from the extracted folder. Set the size to 1920 × 1080. Keep your transparent avatar source above the game. The game plays a demo by itself. To take over, use Interact and press Space to jump. Reload the source to restart the demo.

> Help me set up two OBS scenes using the transparent address from my app. Ask which computer and capture source I'm using. Put the avatar over my game in the lower right for Gameplay. Reuse the same source, centered and larger, above a background for Chatting. Explain each step if you can't control OBS directly. Keep existing scenes intact. Add my microphone only once. Leave streaming off while we test.

1. Keep the controller open. In OBS, create a **Gameplay** scene. Start with a background or game capture. Add **Browser** above it and paste the copied URL. Use 1280 × 720 for this example. Position the avatar in a corner.
2. Create **Chatting**. Add the existing browser source on top of your chosen background. Resize and center it in this scene.
3. Check the audio mixer. If your mic is already active, use that input. Otherwise add it once.
4. Record ten seconds. Speak, switch scenes, and play it back. Confirm you can see the background behind your character, no controls appear and your voice sounds once.

[OBS Browser Source reference](https://obsproject.com/kb/browser-source) · [OBS Sources Guide](https://obsproject.com/kb/sources-guide)

## Check the lean · 06:20

> Add a test slider that tilts the head in both directions. Let the shoulder on the tilted side drop a little. Make the torso follow and the sleeves and hands settle just after the shoulder. Include an off switch so I can compare the same movement with and without the extra motion.

**Check** • Test the full sweep in both directions, then return to center. Watch the collar, jaw, cuffs and hands.

## If you get stuck

> My last working version could do ____. I changed ____. When I ____, I expected ____ but saw ____. Here's the screenshot. Reproduce this in a small test. Fix that one problem, keep my other controls working, and tell me how to verify the result.

