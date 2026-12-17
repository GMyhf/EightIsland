// 地面是否真的在向左滚：连续抓同一区域的两帧，比较水平位移。
// usage: node qa/ground.mjs --out qa/ground
import {writeFileSync} from 'node:fs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),out=arg('out','qa/ground')
const W=+arg('w',1672),H=+arg('h',941),port=process.env.CDP_PORT||9222
const gap=+arg('gap',120),n=+arg('n',4)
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
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1500))
const seed=`(()=>{const now=Date.now()
 const st={mode:0,start:now,elapsed:0,log:[],still:false,sprites:true,v3:true,growth:{ach:{},fish:{},kills:0,catches:0}}
 localStorage.setItem('eight-island.v1',JSON.stringify(st));return 1})()`
await send('Runtime.evaluate',{expression:seed,returnByValue:true})
await send('Page.reload')
await new Promise(r=>setTimeout(r,2000))
if(process.argv.includes('--nobg')){
 await send('Runtime.evaluate',{expression:`document.querySelector('#world .bg').style.display='none'`})
 await new Promise(r=>setTimeout(r,200))
}
for(let i=0;i<n;i++){
 const shot=await send('Page.captureScreenshot',{format:'png'})
 writeFileSync(out+'-'+i+'.png',Buffer.from(shot.data,'base64'))
 if(i<n-1)await new Promise(r=>setTimeout(r,gap))
}
if(logs.length)console.log(logs.join('\n'))
console.log('saved',n,'frames gap',gap)
await send('Page.close');ws.close();process.exit(0)
