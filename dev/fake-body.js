// Runs inside the page: replaces the camera with a photo of a person that can be moved around through window.P.
export const fakeBody = ({src,duo})=>{ window.P=[{x:.5,s:1,up:0,run:0,arms:0}]; if(duo)P.splice(0,1,{x:.28,s:1,up:0,run:0,arms:0},{x:.74,s:.68,up:0,run:0,arms:0});
 navigator.mediaDevices.getUserMedia=async()=>{const im=new Image();im.src=src;await im.decode();const k=im.width/600,c=Object.assign(document.createElement('canvas'),{width:1280,height:720}),x=c.getContext('2d');
 setInterval(()=>{const t=performance.now()/1000;x.fillStyle='#8fc1e8';x.fillRect(0,0,1280,720);for(const q of P){const z=1.62*q.s,ph=Math.sin(t*2*Math.PI*(q.hz||2.2)),bob=q.run*Math.abs(ph)*(q.hz?2:7),hp=q.up>performance.now()?Math.sin(Math.PI*(1-(q.up-performance.now())/420))*26:0;
  x.save();x.translate(q.x*1280,700);x.scale(z,z);x.translate(-296,-395-bob-hp);const d=(sx,sy,w,h,dx=sx,dy=sy,dw=w,dh=h)=>x.drawImage(im,sx*k,sy*k,w*k,h*k,dx,dy,dw,dh);
  d(262,135,66,150);if(q.arms){for(const [sx,px,a] of [[140,272,1.25],[326,326,-1.25]]){x.save();x.translate(px,194);x.rotate(a);x.translate(-px,-194);d(sx,170,sx<200?134:132,42);x.restore()}}else{d(140,170,130,42);d(326,170,132,42)}
  const L=q.run*Math.max(0,ph)*(q.lift||.32),R=q.run*Math.max(0,-ph)*(q.lift||.32);d(176,274,118,122,176,274,118,122*(1-L));d(294,274,156,122,294,274,156,122*(1-R));x.restore()}},1000/30);return c.captureStream(30)}};
