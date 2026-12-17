// 通用截图：可选注入脚本后再截屏。
// usage: node qa/shot.mjs --out qa/panel.png --w 1672 --h 941 --expr "document.getElementById('growth').click()"
import {writeFileSync} from 'node:fs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),out=arg('out','qa/shot.png')
const W=+arg('w',1672),H=+arg('h',941),port=process.env.CDP_PORT||9222
const expr=arg('expr',''),seed=arg('seed',''),wait=+arg('wait',700)
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0;const pending=new Map();const logs=[]
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
ws.onmessage=e=>{const m=JSON.parse(e.data)
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);return}
 if(m.method==='Runtime.exceptionThrown')logs.push('EXCEPTION: '+JSON.stringify(m.params.exceptionDetails.text))}
await new Promise(r=>ws.onopen=r)
await send('Page.enable');await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:W<600})
if(process.argv.includes('--reduced'))await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1500))
if(seed){await send('Runtime.evaluate',{expression:seed,returnByValue:true});await send('Page.reload');await new Promise(r=>setTimeout(r,1600))}
if(expr){const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true});if(r.exceptionDetails)console.log('EXC',JSON.stringify(r.exceptionDetails.text));else if(r.result&&r.result.value!==undefined)console.log('value:',typeof r.result.value==='string'?r.result.value:JSON.stringify(r.result.value))}
await new Promise(r=>setTimeout(r,wait))
const shot=await send('Page.captureScreenshot',{format:'png'})
writeFileSync(out,Buffer.from(shot.data,'base64'))
if(logs.length)console.log(logs.join('\n'))
console.log('saved',out)
await send('Page.close');ws.close();process.exit(0)
