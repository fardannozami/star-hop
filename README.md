# Star Hop
A three-lane running game played with your whole body in front of a camera.

- Start: `./start.sh` (or `./start.sh --nvidia`), then Ctrl+C to stop.
- Voice: `cp .env.example .env`, add your ElevenLabs key, restart. Each name is recorded once and kept in `voice-cache/`.
- Camera: pick it on the first screen. "Find other cameras..." asks the browser for permission once, then lists every camera by name.
- Phone over wifi: choose "Phone over wifi" and scan the code. If the page does not load, the firewall is blocking it: `sudo ufw allow from 192.168.0.0/16 to any port 4322 proto tcp`.
- Phone over USB (scrcpy, Android 12+): start it before the game, then pick "Kamera HP" in the list.
  `sudo modprobe v4l2loopback video_nr=10 card_label="Kamera HP" exclusive_caps=1`
  `scrcpy --video-source=camera --camera-facing=back --camera-size=1280x720 --no-audio --no-playback --v4l2-sink=/dev/video10`
- Keys: F fullscreen, Esc pause, V hide camera picture, C re-centre the lanes, D show what the camera reads (running, knees seen, tracking speed). The camera frame turns green while she is running or walking in place.
- Words she says: `public/js/lines.js`. Jump sensitivity: `jump` in `public/js/motion.js` (lower = easier). Speeds: `PACE` in `public/js/game.js`.
- Worlds: every run passes through candy, beach, snow and night in a random order, changing at each arch. Colours, scenery, obstacles and star trails: `public/js/worlds.js`.
- Change the 3D models: edit `blender/*.py` (or open the `.blend` files), then `.blender/bin/python blender/characters.py`, `blender/props.py` and `blender/worlds.py`. Setup: `uv venv --python 3.11 .blender && uv pip install --python .blender/bin/python bpy numpy`.
- Music: `audio/make.py`. Tests: `bun test`; browser checks are in `dev/`.

Camera pictures never leave the laptop. The names typed in are sent to ElevenLabs to make the voice.
