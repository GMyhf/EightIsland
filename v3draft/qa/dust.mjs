// 高速抓取人物图层，确认落脚扬尘与脚步一一对应。
// usage: node qa/dust.mjs --out qa/dust --ms 2200 --every 25
import {writeFileSync} from 'node:fs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),out=arg('out','qa/dust')
const W=+arg('w',1672),H=+arg('h',941),port=process.env.CDP_PORT||9222
const total=+arg('ms',2200),every=+arg('every',25)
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
const shots=[]
const t0=Date.now()
while(Date.now()-t0<total){
 const r=await send('Runtime.evaluate',{expression:`(()=>{const c=document.getElementById('actors');return c.dataset.clip+':'+c.dataset.frame+'|'+c.toDataURL('image/png')})()`,returnByValue:true})
 const v=r.result.value
 shots.push([v.split('|')[0],v.split('|')[1]])
 await new Promise(r=>setTimeout(r,every))
}
const frames=shots.map((s,i)=>[s[0],s[1]])
console.log('frames:',frames.length)
const meta=frames.map(f=>f[0]).join(' ')
console.log(meta)
const dir=out.replace(/\.png$/,'')
writeFileSync(dir+'.json',JSON.stringify(frames.map(f=>[f[0],f[1].length])))
// 交给 python 拼图
const {execSync}=await import('node:child_process')
for(let i=0;i<frames.length;i++){
 writeFileSync(`${dir}-${i}.png`,Buffer.from(frames[i][1].split(',')[1],'base64'))
}
if(logs.length)console.log(logs.join('\n'))
await send('Page.close');ws.close();process.exit(0)
