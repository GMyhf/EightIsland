// M1 接地慢跑验收：冻结时钟逐帧抓 canvas，核对帧序与地面位移。
// usage: node qa/jog.mjs
import {writeFileSync} from 'node:fs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),port=process.env.CDP_PORT||9222
const W=+arg('w',1672),H=+arg('h',941)
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0;const pending=new Map();const logs=[]
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
ws.onmessage=e=>{const m=JSON.parse(e.data)
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);return}
 if(m.method==='Runtime.exceptionThrown')logs.push('EXCEPTION: '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text))
 if(m.method==='Runtime.consoleAPICalled')logs.push(m.params.type+': '+m.params.args.map(a=>a.value??a.description).join(' '))}
await new Promise(r=>ws.onopen=r)
await send('Page.enable');await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:W<600})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1500))
const seed=`(()=>{const now=Date.now()
 const st={mode:0,start:now,elapsed:0,log:[],still:false,sprites:true,v3:true,growth:{ach:{},fish:{},kills:0,catches:0}}
 localStorage.setItem('eight-island.v1',JSON.stringify(st));return 1})()`
await send('Runtime.evaluate',{expression:seed,returnByValue:true})
await send('Page.reload');await new Promise(r=>setTimeout(r,2000))
const ready=await send('Runtime.evaluate',{expression:`JSON.stringify({jog:document.getElementById('sprite-jog').naturalWidth,run:!!document.getElementById('sprite-run'),clip:document.getElementById('actors').dataset.clip})`,returnByValue:true})
console.log('sprite:',ready.result.value)
// 相遇的靠近段里 rp === now，所以把时钟钉在 T 就能逐帧取到同一圈的八个姿势。
const cap=`(()=>{
 const cv=document.getElementById('actors'),T=100000
 motion.play('cast',T)
 if(motion.clock()!==T)return 'BUSY'
 const out=[]
 for(let k=0;k<=680;k+=85){
  motion.paint(T+k,T+k)
  out.push({k,clip:cv.dataset.clip,frame:cv.dataset.frame,png:cv.toDataURL('image/png')})
 }
 return JSON.stringify(out)})()`
let frames=null
for(let i=0;i<40&&!frames;i++){
 const r=await send('Runtime.evaluate',{expression:cap,returnByValue:true})
 if(r.result.value!=='BUSY')frames=JSON.parse(r.result.value)
 else await new Promise(r=>setTimeout(r,500))
}
if(!frames){console.log('一直有相遇在跑，没抓到');await send('Page.close');ws.close();process.exit(1)}
for(const f of frames){
 writeFileSync('qa/jog-'+String(f.k).padStart(3,'0')+'.png',Buffer.from(f.png.split(',')[1],'base64'))
 console.log('k='+String(f.k).padStart(3,' '),f.clip,f.frame)
}
// 实时再跑一段，看帧序是否按 0..7 循环。
const seen=[]
for(let i=0;i<70;i++){
 const r=await send('Runtime.evaluate',{expression:`(()=>{const c=document.getElementById('actors');return c.dataset.clip+':'+c.dataset.frame})()`,returnByValue:true})
 const v=r.result.value
 if(!seen.length||seen[seen.length-1]!==v)seen.push(v)
 await new Promise(r=>setTimeout(r,50))
}
console.log('实时帧序:',seen.join(' '))
if(logs.length)console.log('console:\n'+logs.join('\n'))
await send('Page.close');ws.close();process.exit(0)
