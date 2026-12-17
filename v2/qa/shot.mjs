// Minimal CDP driver: real-time rendering, device emulation, console capture.
// usage: node qa/shot.mjs <url> <out.png> [width] [height] [waitMs] [evalExpr]
import {writeFileSync} from 'node:fs'
const [url,out,W='1672',H='941',waitMs='1600',expr='']=process.argv.slice(2)
const port=process.env.CDP_PORT||9222
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0
const pending=new Map()
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id)}}
await new Promise(r=>ws.onopen=r)
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:+W,height:+H,deviceScaleFactor:1,mobile:+W<600})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,+waitMs))
if(expr){
 const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true})
 console.log(JSON.stringify(r.result?.value??r.result))
}
const shot=await send('Page.captureScreenshot',{format:'png'})
writeFileSync(out,Buffer.from(shot.data,'base64'))
console.log('saved',out)
await send('Page.close')
ws.close()
process.exit(0)
