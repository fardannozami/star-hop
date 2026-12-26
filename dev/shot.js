import { chromium } from 'playwright-core'; import { readdirSync } from 'node:fs'; import { homedir } from 'node:os';
const d=homedir()+'/.cache/ms-playwright/', c=readdirSync(d).filter(x=>x.startsWith('chromium_headless')).sort().pop();
const { globSync } = await import('node:fs'); export const exe=globSync(d+c+'/**/{headless_shell,chrome-headless-shell}')[0];
export const args=['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu','--autoplay-policy=no-user-gesture-required'];
if(import.meta.main){const [,,url,out,w=1600,h=900]=process.argv;const b=await chromium.launch({executablePath:exe,args});const p=await b.newPage({viewport:{width:+w,height:+h}});
p.on('console',m=>m.type()=='error'&&console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(url);await p.waitForFunction(()=>document.title=='ok',null,{timeout:25000});await p.screenshot({path:out});
console.log(await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)}));await b.close()}
