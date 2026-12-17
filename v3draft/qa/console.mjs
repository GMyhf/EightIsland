import {writeFileSync} from 'node:fs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),port=process.env.CDP_PORT||9222
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0;const pending=new Map();const logs=[]
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
ws.onmessage=e=>{const m=JSON.parse(e.data)
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);return}
 if(m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type))logs.push(m.params.type+': '+m.params.args.map(a=>a.value??a.description).join(' '))
 if(m.method==='Runtime.exceptionThrown')logs.push('EXCEPTION: '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text))}
await new Promise(r=>ws.onopen=r)
await send('Page.enable');await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:+arg('w',1672),height:+arg('h',941),deviceScaleFactor:1,mobile:+arg('w',1672)<600})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1800))
const steps=[
 "state.mode=1;document.querySelectorAll('nav button')[1].click()",
 "state.mode=2;document.querySelectorAll('nav button')[2].click()",
 "state.mode=0;document.querySelectorAll('nav button')[0].click()",
 "document.getElementById('settings').click();document.querySelector('#body input').click()",
 "document.getElementById('historyBtn').click()",
 "document.getElementById('growth').click()",
 "state.sprites=!state.sprites;document.getElementById('settings').click()",
]
for(const s of steps){await send('Runtime.evaluate',{expression:s});await new Promise(r=>setTimeout(r,700))}
await new Promise(r=>setTimeout(r,1200))
console.log(logs.length?logs.join('\n'):'no errors/warnings')
await send('Page.close');ws.close();process.exit(0)
