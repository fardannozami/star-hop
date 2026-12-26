# Star Hop
A three-lane running game played with your whole body in front of a camera.

- Start: `./start.sh` (or `./start.sh --nvidia`), then Ctrl+C to stop.
- Voice: `cp .env.example .env`, add your ElevenLabs key, restart. Each name is recorded once and kept in `voice-cache/`.
- Phone as camera: choose "A phone" and scan the code. If the page does not load, the firewall is blocking it: `sudo ufw allow from 192.168.0.0/16 to any port 4322 proto tcp`.
- Keys: F fullscreen, Esc pause, V hide camera picture, C re-centre the lanes.
- Words she says: `public/js/lines.js`. Jump sensitivity: `jump` in `public/js/motion.js` (lower = easier). Speeds: `PACE` in `public/js/game.js`.
- Change the 3D models: edit `blender/*.py` (or open the `.blend` files), then `.blender/bin/python blender/characters.py` and `blender/props.py`. Setup: `uv venv --python 3.11 .blender && uv pip install --python .blender/bin/python bpy numpy`.
- Music: `audio/make.py`. Tests: `bun test`; browser checks are in `dev/`.

Camera pictures never leave the laptop. The names typed in are sent to ElevenLabs to make the voice.
