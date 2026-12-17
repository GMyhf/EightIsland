// 抓取逐帧模式的分镜条：按指定时刻定格并截图，拼成一张检查图。
// usage: node qa/strip.mjs --out qa/battle.png --times 0,750,1500 --cols 3 [--cell 420] [--w 1672] [--h 941] [--seed] [--mode 0]
import {writeFileSync} from 'node:fs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const flag=k=>process.argv.includes('--'+k)
const url=arg('url','http://127.0.0.1:8080/'),out=arg('out','qa/strip.png')
const W=+arg('w',1672),H=+arg('h',941),port=process.env.CDP_PORT||9222
const times=arg('times','0,1000,2000').split(',').map(Number)
const cols=+arg('cols',3),cell=+arg('cell',420),mode=+arg('mode',0)
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0
const pending=new Map()
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
const logs=[]
ws.onmessage=e=>{const m=JSON.parse(e.data)
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);return}
 if(m.method==='Runtime.consoleAPICalled')logs.push(m.params.type+': '+m.params.args.map(a=>a.value??a.description).join(' '))
 if(m.method==='Runtime.exceptionThrown')logs.push('EXCEPTION: '+JSON.stringify(m.params.exceptionDetails.text)+' '+(m.params.exceptionDetails.exception?.description||''))}
await new Promise(r=>ws.onopen=r)
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:W<600})
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1400))
if(flag('seed')){
 const seed=`(()=>{
  const now=Date.now()
  const st={mode:${mode},start:now,elapsed:0,log:[],still:false,sprites:true,v3:true,
   growth:{ach:{},fish:{},kills:0,catches:0,lastKill:0,lastCatch:0}}
  localStorage.setItem('eight-island.v1',JSON.stringify(st));return 1})()`
 await send('Runtime.evaluate',{expression:seed,returnByValue:true})
 await send('Page.reload')
 await new Promise(r=>setTimeout(r,1500))
}
const files=[]
for(const t of times){
 await send('Runtime.evaluate',{expression:`motion.paint(${t})`})
 await new Promise(r=>setTimeout(r,160))
 const shot=await send('Page.captureScreenshot',{format:'png'})
 const f=out.replace(/\.png$/,'')+'-'+t+'.png'
 writeFileSync(f,Buffer.from(shot.data,'base64'))
 files.push([f,t])
}
if(logs.length)console.log('console:\n'+logs.join('\n'))
writeFileSync(out.replace(/\.png$/,'')+'.json',JSON.stringify(files))
console.log('saved',files.map(f=>f[0]).join(' '))
await send('Page.close')
ws.close()
process.exit(0)
