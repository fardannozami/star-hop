import { script } from '../public/js/lines.js'; const O='http://localhost:4331', all=Object.values(script('id','Luna')).flat();
const post=(text,h={})=>fetch(O+'/api/voice',{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify({text,lang:'id'})});
const go=async()=>(await Promise.all(all.map(t=>post(t)))).map(r=>r.status); const a=await go(),log1=await(await fetch('http://127.0.0.1:4399/log')).json(),b=await go(),log2=await(await fetch('http://127.0.0.1:4399/log')).json();
console.log('voice lines',all.length,'all ok',a.every(s=>s===200),'calls',log1,'after replay',log2,'other site blocked',(await post('x',{origin:'https://evil.example'})).status); const m=await(await post(all[0])).json(),r=await fetch(O+m.url); console.log('audio',r.status,r.headers.get('content-type'),(await r.arrayBuffer()).byteLength);
const lan=await fetch('https://127.0.0.1:4332/api/voice/status',{tls:{rejectUnauthorized:false}}); console.log('voice api on wifi port:',lan.status);
