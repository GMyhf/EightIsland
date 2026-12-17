// 逐帧模式的确定性分镜抓取：降低动效冻结 rAF，用显式时钟定格每个动作时刻。
// usage: node qa/frames.mjs --out qa/kill --kind kill --times 0,600,1400,1600,1800,2400,2600,3400
import {writeFileSync} from 'node:fs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),out=arg('out','qa/frame')
const W=+arg('w',1672),H=+arg('h',941),port=process.env.CDP_PORT||9222
const kind=arg('kind','kill'),mode=+arg('mode',0),fish=arg('fish','fish-03')
const times=arg('times','0,600,1400').split(',').map(Number)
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
await new Promise(r=>setTimeout(r,1500))
const seed=`(()=>{const now=Date.now()
 const st={mode:${mode},start:now,elapsed:0,log:[],still:false,sprites:true,v3:true,
  growth:{ach:{},fish:{},kills:0,catches:0,lastKill:0,lastCatch:0,
   lastCatch:{name:'星辉鱼',art:'${fish}',size:31.5,color:'#8fe6ff',ts:now}}}
 localStorage.setItem('eight-island.v1',JSON.stringify(st));return 1})()`
await send('Runtime.evaluate',{expression:seed,returnByValue:true})
await send('Page.reload')
await new Promise(r=>setTimeout(r,1600))
if(kind!=='none')await send('Runtime.evaluate',{expression:`motion.play('${kind}',0)`})
if(kind==='none')await send('Runtime.evaluate',{expression:`motion.paint(0,0)`})
const files=[]
for(const t of times){
 await send('Runtime.evaluate',{expression:`motion.paint(${t},${t})`})
 await new Promise(r=>setTimeout(r,120))
 const shot=await send('Page.captureScreenshot',{format:'png'})
 const f=out+'-'+t+'.png'
 writeFileSync(f,Buffer.from(shot.data,'base64'))
 files.push([f,t])
}
if(logs.length)console.log('console:\n'+logs.join('\n'))
writeFileSync(out+'.json',JSON.stringify(files))
console.log('saved',files.map(f=>f[0]).join(' '))
await send('Page.close')
ws.close()
process.exit(0)
