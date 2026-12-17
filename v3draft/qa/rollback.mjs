// 存档写失败时，奖励必须整体回滚：不弹提示、不加计数、不播动画；恢复写入后补发。
// usage: node qa/rollback.mjs
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8080/'),port=process.env.CDP_PORT||9222
const list=await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`,{method:'PUT'})).json()
const ws=new WebSocket(list.webSocketDebuggerUrl)
let id=0;const pending=new Map();const logs=[]
const send=(method,params={})=>new Promise(resolve=>{const n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))})
ws.onmessage=e=>{const m=JSON.parse(e.data)
 if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);return}
 if(m.method==='Runtime.exceptionThrown')logs.push('EXCEPTION: '+(m.params.exceptionDetails?.text||''))}
await new Promise(r=>ws.onopen=r)
await send('Page.enable');await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1672,height:941,deviceScaleFactor:1,mobile:false})
await send('Page.navigate',{url})
await new Promise(r=>setTimeout(r,1500))
// 专注 60 分钟（应得 2 次讨伐）+ 自由 30 分钟（应得 1 次上钩），账本为空
const seed=`(()=>{const now=Date.now(),m=60000
 localStorage.setItem('eight-island.v1',JSON.stringify({mode:0,start:null,elapsed:0,still:false,sprites:true,v3:true,
  log:[[0,now-60*m,now],[2,now-90*m,now-60*m]],growth:{ach:{},fish:{},kills:0,catches:0}}));return 1})()`
await send('Runtime.evaluate',{expression:seed,returnByValue:true})
// 页面脚本运行前就把 localStorage 写堵死，让首轮 settle() 撞上写失败
await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__set=Storage.prototype.setItem;
 Storage.prototype.setItem=function(){throw new Error('quota')}`})
await send('Page.reload');await new Promise(r=>setTimeout(r,1800))
const ev=async e=>(await send('Runtime.evaluate',{expression:e,returnByValue:true})).result.value
const snap=`JSON.stringify({kills:growth.stats().kills,catches:growth.stats().catches,kinds:growth.stats().kinds,
 toasts:document.querySelectorAll('#toasts .tt').length,clip:document.getElementById('actors').dataset.clip,
 stored:JSON.parse(localStorage.getItem('eight-island.v1')).growth.kills})`
const bad=JSON.parse(await ev(snap))
console.log('写失败时:',JSON.stringify(bad))
await ev(`(()=>{Storage.prototype.setItem=window.__set;return 1})()`)
const r=JSON.parse(await ev(`JSON.stringify(growth.settle())`))
const ok=JSON.parse(await ev(snap))
console.log('恢复写入后:',JSON.stringify(ok),'settle 返回',JSON.stringify(r))
const pass=bad.kills===0&&bad.catches===0&&bad.kinds===0&&bad.toasts===0&&bad.stored===0&&
 r.kills===2&&r.catches===1&&ok.kills===2&&ok.catches===1&&ok.kinds===1&&ok.toasts>0
console.log(pass?'通过':'不通过')
if(logs.length)console.log(logs.join('\n'))
await send('Page.close');ws.close();process.exit(pass?0:1)
