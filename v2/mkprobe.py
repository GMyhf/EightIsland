from pathlib import Path
import re,sys
root=Path(__file__).resolve().parent
html=(root/'index.html').read_text(encoding='utf-8')
head="""
<script>
const p=new URLSearchParams(location.search)
const now=Date.now(),mid=new Date().setHours(0,0,0,0)
const seg=(m,a,b)=>[m,mid+a*3600000,mid+b*3600000]
const log=p.get('log')==='1'?[seg(0,1,3),seg(1,3,5),seg(2,5,6)]:[]
if(p.get('mode')!=null)localStorage.setItem('eight-island.v1',JSON.stringify({mode:+p.get('mode'),start:now,elapsed:0,log,still:false,sprites:p.get('sprites')==='1',progress:{ach:{},fish:{},kills:0,lastKill:0,lastCatch:0}}))
</script>
"""
tail="""
<script>
let rafCount=0
;(function spin(){rafCount++;requestAnimationFrame(spin)})()
addEventListener('load',()=>{
 const p=new URLSearchParams(location.search)
 const panel=p.get('panel')
 if(panel==='growth')document.querySelector('#growth').click()
 if(panel==='history')document.querySelector('#historyBtn').click()
 if(p.get('still')==='1'){const b=document.querySelectorAll('dialog label input')[0];b.checked=true;b.dispatchEvent(new Event('change'))}
 if(p.get('t')){story.seek(+p.get('t'));story.setFrozen(true)}
 setTimeout(()=>{
  const c=document.querySelector('canvas'),ctx=c.getContext('2d')
  const d=ctx.getImageData(0,0,c.width,c.height).data
  let n=0,mx=0
  for(let i=3;i<d.length;i+=4){ if(d[i]>8) n++; if(d[i]>mx) mx=d[i] }
  const dg=document.createElement('pre');dg.id='diag'
  dg.textContent=JSON.stringify({beat:story.state.beat,p:+story.state.p.toFixed(2),hidden:document.hidden,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,raf:rafCount,canvas:[c.width,c.height],lit:n,maxAlpha:mx})
  document.body.append(dg)
 },600)
})
</script>
"""
out=html.replace('<main>',head+'<main>').replace('</html>',tail+'</html>')
(root/'_probe2.html').write_text(out,encoding='utf-8')
print('probe written')
