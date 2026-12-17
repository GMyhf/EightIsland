// 连拍：按固定间隔抓工作场景的连续画面，用来核对滚动、落脚扬尘与遭遇编排。
// usage: node qa/seq.mjs --out qa/seq --every 250 --count 12
import {writeFileSync} from 'node:fs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),out=arg('out','qa/seq')
const W=+arg('w',1672),H=+arg('h',941),port=process.env.CDP_PORT||9222
const every=+arg('every',250),count=+arg('count',12)
const expr=arg('expr','')
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0;const pending=new Map();const logs=[]
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
ws.onmessage=e=>{const m=JSON.parse(e.data)
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);return}
 if(m.method==='Runtime.exceptionThrown')logs.push('EXCEPTION: '+(m.exceptionDetails?.exception?.description||m.exceptionDetails?.text))}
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
if(expr)await send('Runtime.evaluate',{expression:expr,returnByValue:true})
const files=[]
for(let i=0;i<count;i++){
 const st=await send('Runtime.evaluate',{expression:`(()=>{const c=document.getElementById('actors');return c.dataset.clip+':'+c.dataset.frame})()`,returnByValue:true})
 const shot=await send('Page.captureScreenshot',{format:'png'})
 const f=`${out}-${i}.png`
 writeFileSync(f,Buffer.from(shot.data,'base64'))
 files.push([f,st.result.value])
 await new Promise(r=>setTimeout(r,every))
}
console.log(files.map((f,i)=>`${f[0]} ${f[1]}`).join('\n'))
if(logs.length)console.log(logs.join('\n'))
await send('Page.close');ws.close();process.exit(0)
