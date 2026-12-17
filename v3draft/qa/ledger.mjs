// 账本一致性：同一段专注时长，在原画/逐帧/减少动效/点击/刷新下应得次数必须一致。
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
await send('Emulation.setDeviceMetricsOverride',{width:+arg('w',1672),height:+arg('h',941),deviceScaleFactor:1,mobile:+arg('w',1672)<600})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1500))
const seed=`(()=>{const now=Date.now();const d=new Date(now-24*3600000);d.setHours(9,0,0,0);
const st={mode:0,start:now,elapsed:0,log:[[0,d.getTime(),d.getTime()+175*60000],[2,d.getTime()+60*60000,d.getTime()+165*60000]],still:false,sprites:true,v3:true,
growth:{ach:{},fish:{},kills:0,catches:0,killGiven:0,catchGiven:0,elite:0}};
localStorage.setItem('eight-island.v1',JSON.stringify(st));return 1})()`
await send('Runtime.evaluate',{expression:seed,returnByValue:true})
await send('Page.reload');await new Promise(r=>setTimeout(r,1600))
const cases=[
 ['逐帧',''],
 ['原画','state.sprites=false;sync()'],
 ['减少动效','state.sprites=true;state.still=true;sync()'],
 ['点主角','state.still=false;sync();document.getElementById("act").click()'],
]
for(const [name,pre] of cases){
  await send('Runtime.evaluate',{expression:seed,returnByValue:true})
  await send('Page.reload');await new Promise(r=>setTimeout(r,1500))
  if(pre)await send('Runtime.evaluate',{expression:pre})
  await send('Runtime.evaluate',{expression:'growth.settle()'})
  await new Promise(r=>setTimeout(r,300))
  const r=await send('Runtime.evaluate',{expression:'JSON.stringify({kills:growth.stats().kills,catches:growth.stats().catches,kinds:growth.stats().kinds})',returnByValue:true})
  console.log(name.padEnd(6),r.result.value)
}
// 刷新后再读一次，确认存档里的次数不变
await send('Page.reload');await new Promise(r=>setTimeout(r,1500))
const r=await send('Runtime.evaluate',{expression:'JSON.stringify({kills:growth.stats().kills,catches:growth.stats().catches})',returnByValue:true})
console.log('刷新后 ',r.result.value)
await send('Page.close');ws.close();process.exit(0)
