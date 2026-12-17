import {writeFileSync} from 'node:fs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),port=process.env.CDP_PORT||9222
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0;const pending=new Map()
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id)}}
await new Promise(r=>ws.onopen=r)
await send('Page.enable');await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1672,height:941,deviceScaleFactor:1,mobile:false})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1600))
const expr=arg('expr','1')
const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true})
const v=r&&r.result&&r.result.value;console.log(typeof v==='string'?v:JSON.stringify(v,r,null,1).slice(0,4000))
await send('Page.close');ws.close();process.exit(0)
