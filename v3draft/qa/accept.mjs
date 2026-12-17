// 验收：开始前/暂停后是否站稳（脚底不残留白块），计时数字是否稳定。
// usage: node qa/accept.mjs --w 390 --h 844
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),port=process.env.CDP_PORT||9222
const W=+arg('w',1672),H=+arg('h',941)
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0;const pending=new Map();const logs=[]
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
ws.onmessage=e=>{const m=JSON.parse(e.data)
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);return}
 if(m.method==='Runtime.exceptionThrown')logs.push('EXCEPTION: '+(m.params.exceptionDetails?.text||''))}
await new Promise(r=>ws.onopen=r)
await send('Page.enable');await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:W<600})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1500))
const seed=`(()=>{const now=Date.now();localStorage.setItem('eight-island.v1',JSON.stringify(
 {mode:0,start:null,elapsed:0,log:[],still:false,sprites:true,v3:true,growth:{ach:{},fish:{},kills:0,catches:0}}));return 1})()`
await send('Runtime.evaluate',{expression:seed,returnByValue:true})
await send('Page.reload');await new Promise(r=>setTimeout(r,1600))
// 统计脚边区域的"不透明白色像素"，旧版本那 8 个实心椭圆就靠这个抓到
const probe=`(()=>{const c=document.getElementById('actors'),x=c.getContext('2d')
 const W=c.width,H=c.height,mobile=W<=H,u=mobile?Math.min(W/1350,H/1190):Math.min(W/2170,H/1190)
 const gx=Math.round(W*(mobile?.322:.358)),gy=Math.round(H*(mobile?.677:.725))
 const x0=Math.max(0,gx-Math.round(90*u)),y0=Math.max(0,gy-Math.round(14*u))
 const w=Math.round(180*u),h=Math.round(34*u)
 const d=x.getImageData(x0,y0,w,h).data
 let white=0,opaque=0
 for(let i=0;i<d.length;i+=4){
  if(d[i+3]<200)continue
  opaque++
  if(d[i]>235&&d[i+1]>230&&d[i+2]>205)white++
 }
 return JSON.stringify({clip:c.dataset.clip,frame:c.dataset.frame,opaque,white,box:[x0,y0,w,h]})})()`
const shot=async name=>{
 const r=await send('Runtime.evaluate',{expression:probe,returnByValue:true})
 console.log(name.padEnd(10),r.result.value)
}
await shot('未开始')
// 开始 → 跑起来
await send('Runtime.evaluate',{expression:"document.querySelectorAll('nav button')[0].click()"})
await new Promise(r=>setTimeout(r,1200))
await shot('计时中')
// 暂停
await send('Runtime.evaluate',{expression:"document.getElementById('toggle').click()"})
await new Promise(r=>setTimeout(r,900))
await shot('暂停后')
const t1=await send('Runtime.evaluate',{expression:"document.querySelector('time').getAttribute('aria-label')",returnByValue:true})
await new Promise(r=>setTimeout(r,1600))
const t2=await send('Runtime.evaluate',{expression:"document.querySelector('time').getAttribute('aria-label')",returnByValue:true})
console.log('暂停后计时:',t1.result.value,'→',t2.result.value,t1.result.value===t2.result.value?'稳定':'仍在走')
// 减少动效
await send('Runtime.evaluate',{expression:"document.getElementById('settings').click();document.querySelector('#body input').click()"})
await new Promise(r=>setTimeout(r,800))
await shot('减少动效')
// 模式切换后不能残留粒子或误播动作
await send('Runtime.evaluate',{expression:"document.getElementById('settings').click();document.querySelector('#body input').click()"})
await send('Runtime.evaluate',{expression:"document.querySelectorAll('nav button')[1].click()"})
await new Promise(r=>setTimeout(r,1200))
const rest=await send('Runtime.evaluate',{expression:"document.getElementById('actors').dataset.clip",returnByValue:true})
await send('Runtime.evaluate',{expression:"document.querySelectorAll('nav button')[0].click()"})
await new Promise(r=>setTimeout(r,700))
const back=await send('Runtime.evaluate',{expression:"document.getElementById('actors').dataset.clip",returnByValue:true})
console.log('模式切换: 休息='+rest.result.value+' 回到工作='+back.result.value,(back.result.value==='jog'||back.result.value==='idle')?'无残留':'有残留')
// 普通施法不得增加击杀数
const k0=await send('Runtime.evaluate',{expression:'growth.stats().kills',returnByValue:true})
await send('Runtime.evaluate',{expression:"motion.play('cast')"})
await new Promise(r=>setTimeout(r,2500))
const k1=await send('Runtime.evaluate',{expression:'growth.stats().kills',returnByValue:true})
console.log('普通施法前后击杀数:',k0.result.value,'→',k1.result.value,k0.result.value===k1.result.value?'未增加':'被增加')
if(logs.length)console.log(logs.join('\n'))
await send('Page.close');ws.close();process.exit(0)
