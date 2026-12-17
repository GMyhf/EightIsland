// 随机事件巡检：在网络层给 motion.js 注入只读调试口（不改动仓库文件），
// 记录每个事件的触发时刻，并在事件进行到一半时截图。
// usage: node qa/fxcheck.mjs --mode 0 --seconds 30
import {writeFileSync} from 'node:fs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),port=process.env.CDP_PORT||9222
const mode=+arg('mode',0),seconds=+arg('seconds',30),W=+arg('w',1672),H=+arg('h',941)
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0;const pending=new Map();const logs=[]
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
ws.onmessage=async e=>{const m=JSON.parse(e.data)
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);return}
 if(m.method==='Fetch.requestPaused'){
  const r=await send('Fetch.getResponseBody',{requestId:m.params.requestId})
  let body=Buffer.from(r.body,r.base64Encoded?'base64':'utf8').toString('utf8')
  const before=body
  body=body.replace('return {sync,paint,resize,play,clock:()=>ms}',
   'return {sync,paint,resize,play,clock:()=>ms,debug:{fx:()=>fx,due:()=>due,enc:()=>enc,action:()=>action}}')
  if(body===before)console.log('WARN: debug hook not injected')
  await send('Fetch.fulfillRequest',{requestId:m.params.requestId,responseCode:200,
   responseHeaders:[{name:'Content-Type',value:'application/javascript'}],
   body:Buffer.from(body,'utf8').toString('base64')})
  return
 }
 if(m.method==='Runtime.consoleAPICalled')logs.push(m.params.type+': '+m.params.args.map(a=>a.value??a.description).join(' '))
 if(m.method==='Runtime.exceptionThrown')logs.push('EXCEPTION: '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text))}
await new Promise(r=>ws.onopen=r)
await send('Page.enable');await send('Runtime.enable')
await send('Fetch.enable',{patterns:[{urlPattern:'*motion.js*',requestStage:'Response'}]})
await send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:W<600})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1200))
const seed=`(()=>{const now=Date.now();localStorage.setItem('eight-island.v1',JSON.stringify(
 {mode:${mode},start:now,elapsed:0,log:[],still:false,sprites:true,v3:true,growth:{ach:{},fish:{},kills:0,catches:0}}));return 1})()`
await send('Runtime.evaluate',{expression:seed,returnByValue:true})
await send('Page.reload')
await new Promise(r=>setTimeout(r,900))
const seen=new Map(),shots=new Set(),timeline=[]
const t0=Date.now()
while(Date.now()-t0<seconds*1000){
 const r=await send('Runtime.evaluate',{returnByValue:true,expression:
  `(()=>{if(typeof motion==='undefined'||!motion.debug)return 'null'
   const ms=motion.clock()
   const e=motion.debug.enc(),a=motion.debug.action()
   return JSON.stringify({ms,enc:e?{k:e.kind,start:e.start}:null,act:a?{k:a.kind,start:a.start}:null,
    fx:motion.debug.fx().map(f=>({k:f.kind,p:(ms-f.t0)/f.dur,start:f.t0,dur:f.dur}))})})()`})
 const v=r.result.value
 if(v==='null'){await new Promise(r=>setTimeout(r,200));continue}
 const st=JSON.parse(v)
 for(const f of st.fx){
  const key=f.k+':'+Math.round(f.start)
  if(!seen.has(key)){seen.set(key,1);timeline.push({kind:f.k,at:+(f.start/1000).toFixed(1)})}
  if(f.p>0.35&&f.p<0.75&&!shots.has(f.k)){
   shots.add(f.k)
   const s=await send('Page.captureScreenshot',{format:'png'})
   writeFileSync(`qa/fx-${mode}-${f.k}.png`,Buffer.from(s.data,'base64'))
  }
 }
 for(const o of [st.enc,st.act]){
  if(!o)continue
  const key=o.k+':'+Math.round(o.start)
  if(!seen.has(key)){seen.set(key,1);timeline.push({kind:o.k,at:+(o.start/1000).toFixed(1)})}
 }
 await new Promise(r=>setTimeout(r,120))
}
console.log('mode',mode,'clock',(await send('Runtime.evaluate',{expression:'motion.clock()',returnByValue:true})).result.value)
console.log('events:',timeline.sort((a,b)=>a.at-b.at).map(t=>t.kind+'@'+t.at+'s').join('  '))
console.log('screenshots:',[...shots].join(',')||'none')
if(logs.length)console.log('console:\n'+logs.join('\n'))
await send('Page.close');ws.close();process.exit(0)
