// 连拍整页截图（真实合成效果），用来检查落脚扬尘在背景上的可读性。
// usage: node qa/footshot.mjs --out qa/fs --n 14
import {writeFileSync} from 'node:fs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),out=arg('out','qa/fs')
const W=+arg('w',1672),H=+arg('h',941),port=process.env.CDP_PORT||9222
const n=+arg('n',14)
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0;const pending=new Map();const logs=[]
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
ws.onmessage=e=>{const m=JSON.parse(e.data)
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);return}
 if(m.method==='Runtime.exceptionThrown')logs.push('EXCEPTION: '+(m.exceptionDetails?.text||''))}
await new Promise(r=>ws.onopen=r)
await send('Page.enable');await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:W<600})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1400))
const seed=`(()=>{const now=Date.now();localStorage.setItem('eight-island.v1',JSON.stringify(
 {mode:0,start:now,elapsed:0,log:[],still:false,sprites:true,v3:true,growth:{ach:{},fish:{},kills:0,catches:0}}));return 1})()`
await send('Runtime.evaluate',{expression:seed,returnByValue:true})
await send('Page.reload')
await new Promise(r=>setTimeout(r,1500))
for(let i=0;i<n;i++){
  const lab=await send('Runtime.evaluate',{expression:`(()=>{const c=document.getElementById('actors');return c.dataset.clip+':'+c.dataset.frame})()`,returnByValue:true})
  const shot=await send('Page.captureScreenshot',{format:'png'})
  writeFileSync(`${out}-${i}.png`,Buffer.from(shot.data,'base64'))
  console.log(i,lab.result.value)
}
if(logs.length)console.log(logs.join('\n'))
await send('Page.close');ws.close();process.exit(0)
