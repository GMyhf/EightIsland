// 随机事件巡检：按场景连续截图，再用颜色签名确认每个事件都真的出现过。
// usage: node qa/events.mjs --mode 0 --seconds 22 --step 400
import {writeFileSync,mkdirSync} from 'node:fs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),port=process.env.CDP_PORT||9222
const mode=+arg('mode',0),seconds=+arg('seconds',22),step=+arg('step',400)
const W=+arg('w',1672),H=+arg('h',941),dir=arg('dir','qa/ev'+mode)
mkdirSync(dir,{recursive:true})
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0;const pending=new Map();const logs=[]
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
ws.onmessage=e=>{const m=JSON.parse(e.data)
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);return}
 if(m.method==='Runtime.consoleAPICalled')logs.push(m.params.type+': '+m.params.args.map(a=>a.value??a.description).join(' '))
 if(m.method==='Runtime.exceptionThrown')logs.push('EXCEPTION: '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text))}
await new Promise(r=>ws.onopen=r)
await send('Page.enable');await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:W<600})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1200))
const seed=`(()=>{const now=Date.now();localStorage.setItem('eight-island.v1',JSON.stringify(
 {mode:${mode},start:now,elapsed:0,log:[],still:false,sprites:true,v3:true,growth:{ach:{},fish:{},kills:0,catches:0}}));return 1})()`
await send('Runtime.evaluate',{expression:seed,returnByValue:true})
await send('Page.reload')
await new Promise(r=>setTimeout(r,1400))
const n=Math.round(seconds*1000/step)
for(let i=0;i<n;i++){
 const shot=await send('Page.captureScreenshot',{format:'png'})
 writeFileSync(`${dir}/f${String(i).padStart(3,'0')}.png`,Buffer.from(shot.data,'base64'))
 await new Promise(r=>setTimeout(r,step))
}
if(logs.length)console.log('console:\n'+logs.join('\n'))
console.log('saved',n,'frames to',dir)
await send('Page.close');ws.close();process.exit(0)
