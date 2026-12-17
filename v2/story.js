// One beat clock for the island. The painted panorama and the sprite stage follow the same script.
const story=(()=>{
 const BEATS=[
  [['idle',1.4],['charge',1.8],['fire',.5],['hit',.4],['kill',1.0],['revive',.9]],
  [['idle',3.4],['rest',2.6],['wake',1.4]],
  [['idle',2.2],['cast',1.2],['wait',3.6],['bite',1.1],['reel',.9],['catch',1.5]]
 ]
 const handlers={},frames=[]
 let mode=0,t=0,running=false,frozen=false,last=performance.now()
 const state={mode:0,beat:'idle',p:0,t:0}
 function sync(){
  const list=BEATS[mode]
  let sum=0
  for(let i=0;i<list.length;i++){
   const d=list[i][1]
   if(t<sum+d||i===list.length-1){state.beat=list[i][0];state.p=Math.min(1,Math.max(0,(t-sum)/d));break}
   sum+=d
  }
  state.t=t;state.mode=mode
 }
 function emit(name){(handlers[name]||[]).forEach(f=>f())}
 function loop(now){
  requestAnimationFrame(loop)
  const dt=Math.min(90,now-last);last=now
  if(!running||document.hidden||frozen)return
  const total=BEATS[mode].reduce((s,b)=>s+b[1],0)
  t+=dt/1000
  if(t>=total)t-=total
  const prev=state.beat
  sync()
  if(state.beat!==prev){if(state.beat==='kill')emit('kill');if(state.beat==='catch')emit('catch')}
  for(const f of frames)f(state)
 }
 requestAnimationFrame(loop)
 return {
  state,
  on:(name,fn)=>{(handlers[name]=handlers[name]||[]).push(fn)},
  frame:fn=>frames.push(fn),
  apply:()=>{sync();for(const f of frames)f(state)},
  seek:sec=>{t=sec;sync();for(const f of frames)f(state)},
  setMode:i=>{if(i===mode)return;mode=i;t=0;sync()},
  setRunning:v=>{running=v;last=performance.now()},
  setFrozen:v=>frozen=v
 }
})()
