#!/usr/bin/env bash
# Starts Star Hop and opens it in Firefox, or in Chrome if there is no Firefox. The game goes fullscreen when a run starts.
# "./start.sh --nvidia" runs the browser on the NVIDIA chip (faster body tracking).
cd "$(dirname "$(readlink -f "$0")")" || exit 1
URL=http://localhost:4321
up() { curl -sf -o /dev/null "$URL/api/voice/status"; }
if up; then echo "Star Hop is already running."; else bun server.js & SERVER=$!; for _ in {1..30}; do up && break; sleep .2; done; fi
[ "$1" = --nvidia ] && export __NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia __VK_LAYER_NV_optimus=NVIDIA_only
if command -v firefox >/dev/null; then firefox --new-window "$URL" >/dev/null 2>&1 &
elif C=$(command -v google-chrome-stable || command -v google-chrome || command -v chromium); then "$C" --start-fullscreen "$URL" >/dev/null 2>&1 &
elif flatpak info com.google.Chrome >/dev/null 2>&1; then flatpak run com.google.Chrome --start-fullscreen "$URL" >/dev/null 2>&1 &
else echo "Open $URL in your browser."; fi
[ -n "$SERVER" ] && { trap 'kill $SERVER' INT TERM; wait $SERVER; }
