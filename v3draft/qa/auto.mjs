// 挂机自检：不点击、不改时钟，确认角色会自己待机并偶尔出手。
// usage: node qa/auto.mjs --seconds 20
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),port=process.env.CDP_PORT||9222
const seconds=+arg('seconds',20)
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0;const pending=new Map()
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
const logs=[]
ws.onmessage=e=>{const m=JSON.parse(e.data)
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);return}
 if(m.method==='Runtime.consoleAPICalled')logs.push(m.params.type+': '+m.params.args.map(a=>a.value??a.description).join(' '))
 if(m.method==='Runtime.exceptionThrown')logs.push('EXCEPTION: '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text))}
await new Promise(r=>ws.onopen=r)
await send('Page.enable');await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:+arg('w',1672),height:+arg('h',941),deviceScaleFactor:1,mobile:+arg('w',1672)<600})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1200))
const seed=`(()=>{const now=Date.now();localStorage.setItem('eight-island.v1',JSON.stringify(
 {mode:0,start:now,elapsed:0,log:[],still:false,sprites:true,v3:true,growth:{ach:{},fish:{},kills:0,catches:0}}));return 1})()`
await send('Runtime.evaluate',{expression:seed,returnByValue:true})
await send('Page.reload')
await new Promise(r=>setTimeout(r,1400))
const info=await send('Runtime.evaluate',{expression:`JSON.stringify({act:!!document.getElementById('act'),jog:!!document.getElementById('sprite-jog')})`,returnByValue:true})
console.log('elements:',info.result.value)
const seen=[]
for(let i=0;i<seconds*4;i++){
 const r=await send('Runtime.evaluate',{expression:`(()=>{const c=document.getElementById('actors');return c.dataset.clip+':'+c.dataset.frame})()`,returnByValue:true})
 const v=r.result.value
 if(!seen.length||seen[seen.length-1].v!==v)seen.push({t:+(i/4).toFixed(2),v})
 await new Promise(r=>setTimeout(r,250))
}
console.log('clip timeline:',seen.map(s=>s.t+'s '+s.v).join(' | '))
console.log('attacks seen:',seen.filter(s=>s.v.startsWith('attack')).length)
if(logs.length)console.log('console:\n'+logs.join('\n'))
await send('Page.close');ws.close();process.exit(0)
