export class Camera {
  constructor(video) { this.video = video; this.poses = []; this.ms = 0; this.people = 1; this.onframe = () => {}; }
  /** Firefox tracks faster on the processor than on the graphics chip (measured 32 against 20 per second). ?track=cpu or ?track=gpu overrides. */
  async model() {
    this.w ??= new Worker('/js/pose-worker.js', { type: 'module' });
    await new Promise((ok, no) => { this.w.onerror = e => no(new Error(e.message || 'tracking failed to load')); this.w.onmessage = ({ data: d }) => d.ready ? ok() : d.error && no(new Error(d.error)); this.w.postMessage({ people: this.people, cpu: (new URLSearchParams(location.search).get('track') ?? (/Firefox/.test(navigator.userAgent) ? 'cpu' : 'gpu')) === 'cpu' }); });
    this.ready = true; this.busy = false;
    this.w.onmessage = ({ data: d }) => { this.busy = false; if (!d.poses || !this.live) return; this.poses = d.poses; this.ms = d.ms; this.kind = d.kind; this.frames = (this.frames || 0) + 1; this.next?.(); this.onframe(d.poses, d.t / 1000, this.video.videoWidth / this.video.videoHeight); };
  }
  async laptop(deviceId) {
    this.stop();
    const v = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }; if (deviceId) v.deviceId = { exact: deviceId };
    await this.use(await navigator.mediaDevices.getUserMedia({ video: v, audio: false })); this.source = 'laptop'; this.device = deviceId;
  }
  /** Cameras on this laptop, virtual ones (scrcpy, DroidCam) included. Browsers hide their names until the camera is allowed; ask = request that now. */
  async devices(ask) {
    if (!navigator.mediaDevices) return [];
    const list = async () => (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); let l = await list();
    if (ask && !l.some(d => d.label)) { const s = await navigator.mediaDevices.getUserMedia({ video: true }); l = await list(); s.getTracks().forEach(t => t.stop()); }
    return l.filter(d => d.deviceId && d.label);
  }
  /** Phone as camera: shows an address, waits for the phone, then streams over home wifi directly. */
  async phone(onUrl, signal) {
    const r = await (await fetch('/api/phone/new')).json(); if (!r.ready || !r.urls.length) throw new Error('nolan');
    onUrl(r.urls);
    while (!signal.aborted) {
      await new Promise(s => setTimeout(s, 700)); if (signal.aborted) return false;
      const q = await fetch('/api/phone/offer?c=' + r.code); if (q.status === 410) return false;
      const { offer } = await q.json(); if (!offer) continue;
      this.stop(); const pc = this.pc = new RTCPeerConnection(), got = new Promise((ok, no) => { pc.ontrack = e => ok(e.streams[0] || new MediaStream([e.track])); setTimeout(() => no(new Error('phone timeout')), 15000); });
      await pc.setRemoteDescription(JSON.parse(offer)); await pc.setLocalDescription(await pc.createAnswer());
      await new Promise(ok => { if (pc.iceGatheringState === 'complete') ok(); pc.onicegatheringstatechange = () => pc.iceGatheringState === 'complete' && ok(); setTimeout(ok, 2500); });
      await fetch('/api/phone/answer?c=' + r.code, { method: 'POST', body: JSON.stringify(pc.localDescription) });
      await this.use(await got); this.source = 'phone';
      pc.onconnectionstatechange = () => { if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) this.onlost?.(); };
      return true;
    }
    return false;
  }
  async use(stream) {
    this.stream = stream; this.video.srcObject = stream; stream.getVideoTracks()[0].onended = () => this.onlost?.();
    await this.video.play(); await this.model(); this.live = true; this.loop(this.gen = (this.gen || 0) + 1);
  }
  loop(gen) {
    const v = this.video; let last = -1;
    const on = () => this.live && gen === this.gen;
    // Send the newest picture as soon as the tracker is free. A picture that arrives while it is busy is picked up right after.
    this.next = async () => {
      if (!on() || this.busy || v.readyState < 2 || v.currentTime === last) return;
      last = v.currentTime; this.busy = true; const t = performance.now();
      try { const img = await createImageBitmap(v, { resizeWidth: 640, resizeHeight: Math.round(640 * v.videoHeight / v.videoWidth) }); this.w.postMessage({ img, t }, [img]); } catch { this.busy = false; }
    };
    const tick = () => { if (!on()) return; this.next(); v.requestVideoFrameCallback ? v.requestVideoFrameCallback(tick) : requestAnimationFrame(tick); }; tick();
  }
  stop() { this.live = false; this.gen = (this.gen || 0) + 1; this.stream?.getTracks().forEach(t => t.stop()); this.pc?.close(); this.pc = this.stream = null; }
}
