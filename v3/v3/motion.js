// Sprite timing is local to this view. No animation event modifies the clock.
const motion=(()=>{
 const stage=document.getElementById('world'), cv=document.getElementById('actors')
 const ctx=cv.getContext('2d'), hit=document.getElementById('act')
 const forest=stage.querySelector('.bg img')
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const art=Object.fromEntries([...stage.querySelectorAll('[id^="sprite-"]')].map(im=>[im.id.slice(7),im]))
 const {sin,cos,PI,min,max}=Math
 const cycle=(n,d)=>((n%d)+d)%d
 const clamp=n=>min(1,max(0,n))
 const ease=n=>clamp(n)**2*(3-2*clamp(n))
 let W,H,u,mobile,mode=-1,ms=0,previous=0,raf=0,enabled=false,running=false,still=false
 const active=()=>enabled&&running&&!still&&!media.matches&&!document.hidden
 const names=['施放星光','打个哈欠','提竿收鱼']
 function select(name,t){
  const clip=islandFrames.clips[name]
  let dt=cycle(t,clip.cycleMs)
  for(const n of clip.sequence){
   if(dt<clip.duration[n])return n
   dt-=clip.duration[n]
  }
  return 0
 }
 function hero(name,n,x,y,s){
  const clip=islandFrames.clips[name], [ax,ay]=clip.origin[n], pos=clip.tip||clip.feet
  const dx=x-ax*s,dy=y-ay*s
  if(art[name].naturalWidth)ctx.drawImage(art[name],...clip.rect[n],dx,dy,512*s,512*s)
  cv.dataset.clip=name;cv.dataset.frame=n
  return [dx+pos[n][0]*s,dy+pos[n][1]*s]
 }
 function prop(name,x,y,s,ax,ay){
  const im=art[name]
  if(im.naturalWidth)ctx.drawImage(im,x-ax*s,y-ay*s,im.naturalWidth*s,im.naturalHeight*s)
 }
 function oval(x,y,w,h,col,stroke=0){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,2*PI)
  if(stroke){ctx.strokeStyle=col;ctx.lineWidth=stroke;ctx.stroke()}
  else{ctx.fillStyle=col;ctx.fill()}
 }
 function halo(x,y,r,col,a){
  if(a<=0)return
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(1,col+'00')
  ctx.globalAlpha=clamp(a);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.globalAlpha=1
 }
 function star(x,y,r,col='#fff6ad',a=1){
  if(r<=0)return
  ctx.globalAlpha=clamp(a);ctx.fillStyle=col
  ctx.fillRect(x-r,y-r*.16,r*2,r*.32);ctx.fillRect(x-r*.16,y-r,r*.32,r*2)
  ctx.fillRect(x-r*.38,y-r*.38,.76*r,.76*r);ctx.globalAlpha=1
 }
 function ripples(x,y,r,time){
  for(let i=0;i<3;i++){
   const p=cycle(time/1850+i/3,1)
   ctx.globalAlpha=.93*(1-p)
   oval(x,y,r*(.27+.83*p),r*(.035+.115*p),'#ddfffe',2*u)
  }
  ctx.globalAlpha=1
 }
 function flecks(t,count,color){
  for(let j=0;j<count;j++){
   const p=cycle(t*.00022+j*.631,1)
   star(W*cycle(j*.279,1)+sin(j+4*p)*18*u,H*(.4+.4*cycle(j*.347,1))-(p*97*u),(j%4+2)*u,color,sin(PI*p)**2)
  }
 }
 function battle(time){
  const t=cycle(time,7400)
  const run=t<1500
  const at=t<4890?t-1500:t-4890
  const attack=at>=0&&at<1470
  const name=run?'run':attack?'attack':'idle'
  const idx=select(name,run?t:attack?at:at-1470)
  const ground=H*(mobile?.677:.725)
  const x=W*((mobile?.322:.358)-.055*(1-ease(t/1500))-.055*ease((t-6530)/870))
  const s=u*(run?.95:attack?1:.942)
  const travel=t<1500?t/1500:1-ease((t-1500)/5900)
  forest.style.transform='translateX('+(-12*travel)+'%)'
  const cast=at-760, impact=cast-250
  const bob=impact>=0?max(0,1-impact/440):0
  const arrival=(1-ease(t/1400))*.23
  const targetX=(mobile?.732:.712)*W+arrival*W+sin(bob*PI)*36*u
  const targetY=ground-(16+Math.abs(sin((t-2510)*PI/910))*46+sin(bob*PI)*43)*u
  const scale=mobile?.765:.896
  const cx=targetX-104*u*scale,cy=targetY-125*u*scale
  const catX=x-W*(mobile?.208:.176)
  oval(catX,ground,73*u,7*u,'#34342655')
  prop('cat',catX,ground-u*(9+11*Math.abs(sin(t*.01257))),u*.53,280,363)
  oval(x,ground+1,136*u,9*u,'#32302260')
  const [tx,ty]=hero(name,idx,x,ground,s)
  const next=targetX+(mobile?.166:.135)*W
  const otherY=ground-u*(13+52*Math.abs(sin(t*.0031+.7)))
  oval(next,ground,60*u,7*u,'#1d422639')
  prop('slime',next,otherY,u*(mobile?.47:.58),218,372)
  oval(targetX,ground,89*u,8*u,'#1d422650')
  if(bob>.76)ctx.filter='brightness(1.4)'
  prop('slime',targetX,targetY,u*scale,218,372)
  ctx.filter='none'
  ctx.globalCompositeOperation='lighter'
  const power=attack?clamp((at-230)/520)*clamp((1120-at)/230):0
  halo(tx,ty,(32+75*power)*u,'#ffb731',.37+.42*power)
  if(cast>=0&&cast<350){
   const p=cast/250
   for(let j=0;j<38;j++){
    const k=p-j*.019
    if(k<0||k>1)continue
    const xx=tx+(cx-tx)*k,yy=ty+(cy-ty)*k-15*u*sin(k*PI)
    halo(xx,yy,(22-.47*j)*u,'#ffab22',.68-j*.016)
    if(j%3===0)star(xx,yy+(j%2?1:-1)*u*j*.68,u*(12-j*.24),'#fff8b7',1-j/42)
   }
  }
  if(impact>=0&&impact<520){
   const a=impact/520
   halo(cx,cy,108*u,'#ffb848',1-a)
   for(let j=0;j<22;j++){
    const angle=j*2.4,r=(50+j*6)*Math.sqrt(a)*u
    star(cx+cos(angle)*r,cy+sin(angle)*r+50*u*a*a,u*(10-j%5),'#ffe986',1-a)
   }
  }
  flecks(t,29,'#ffda82')
  ctx.globalCompositeOperation='source-over'
 }
 function bath(t){
  const n=select('rest',t),y=(mobile?.628:.697)*H,x=W*(mobile?.41:.386)
  const s=1.046*u
  const catX=x-(mobile?139:125)*s
  prop('nap',catX,y+14*s,s*(mobile?.44:.57),816,344)
  const water=y+94*s
  ctx.save()
  ctx.beginPath();ctx.rect(0,0,W,water);ctx.clip()
  const [fx]=hero('rest',n,x,y,s)
  ctx.restore()
  const footX=x+.42*(fx-x)+49*s
  halo(footX,water,94*u,'#67ffff',.19)
  ripples(footX,water,133*s,t)
  if(n===5||n===4){
   for(let i=0;i<2;i++){
    const p=cycle(t/2100+i*.5,1)
    ctx.globalAlpha=sin(PI*p)**2
    ctx.font='bold '+(18+p*15)*u+'px monospace';ctx.fillStyle='#fff'
    ctx.fillText('z',x+u*(125+p*46),y-u*(190+p*116))
   }
   ctx.globalAlpha=1
  }
  for(let i=0;i<9;i++){
   const p=cycle(t*.000137+i*.141,1)
   halo(W*(.48+i*.052)+u*sin(5*p+i)*27,water-u*(16+p*183),u*(43+44*p),'#e1eeff',.22*sin(PI*p))
  }
  for(let i=0;i<13;i++){
   const p=cycle(t/4400+i*.373,1)
   star(W*((mobile?.6:.52)+cycle(i*.47,1)*(mobile?.26:.16)),H*((mobile?.605:.63)-p*.24),u*(4+i%7),'#ffe29f',sin(PI*p)**2)
  }
 }
 function angling(t){
  const a=cycle(t,islandFrames.clips.fishing.cycleMs),n=select('fishing',t)
  const cx=W*(mobile?.424:.394),cy=H*(mobile?.626:.653)
  const s=1.18*u
  prop('cat',cx-198*s,cy-4*s,.395*s,287,365)
  const [rx,ry]=hero('fishing',n,cx,cy,s)
  const pull=ease((a-2500)/600)-ease((a-3600)/840)
  const bite=clamp((a-2070)/230)*clamp((2530-a)/180)
  const x=W*((mobile?.69:.661)-.045*pull)+sin(t*.003)*6*u
  const y=H*(mobile?.675:.739)+u*(sin(t*.004)*3+14*bite-31*pull)
  ctx.beginPath();ctx.moveTo(rx,ry)
  ctx.quadraticCurveTo((rx+x)/2+8*u,(ry+y)/2+u*(33-pull*23),x,y)
  ctx.lineWidth=2*u;ctx.strokeStyle='#fdfaeaeb';ctx.stroke()
  oval(x,y,12*u,12*u,'#fff')
  ctx.beginPath();ctx.arc(x,y,12*u,PI,2*PI);ctx.fillStyle='#f14a2d';ctx.fill()
  oval(x-3*u,y-4*u,3*u,3*u,'#ffedb7')
  ripples(x,y+9*u,99*u,t)
  const progress=clamp((a-2690)/1520),arc=4*progress*(1-progress)
  const surface=H*(mobile?.68:.732),fishX=W*((mobile?.864:.866)-progress*.095)
  const fs=u*(mobile?.56:.7)
  if(arc>0){
   ctx.save()
   ctx.beginPath();ctx.rect(0,0,W,surface);ctx.clip()
   const fishY=surface+150*fs-arc*336*fs
   halo(fishX,fishY,150*fs,'#1ae9ff',.33)
   prop('fish',fishX,fishY,fs,266,227)
   ctx.restore()
  }
  for(const [start,dx] of [[2800,.86],[3920,.775]]){
   const p=cycle(a-start,4620)/900
   if(p>=1)continue
   for(let j=0;j<18;j++){
    const offset=(j-9)*13*u*p
    star(W*dx+offset,surface-4*p*(1-p)*(j%7+3)*u*12,u*(3+j%4),'#affcff',1-p)
   }
  }
  ripples(W*.82,surface,W*.095,t)
  for(let j=0;j<40;j++){
   const q=max(0,sin(j*3.42+t*(.001+j*.000025)))**5
   star(W*cycle(.311*j,1),H*(.05+.36*cycle(.231*j,1)),(3+j%4)*u,'#e7f7ff',q)
  }
 }
 function paint(t){
  if(!enabled||!W||!H)return
  ctx.clearRect(0,0,W,H)
  ;[battle,bath,angling][mode](t)
 }
 function loop(now){
  if(!active())return
  raf=requestAnimationFrame(loop)
  if(now-previous<32)return
  ms+=min(100,now-previous)
  previous=now;paint(ms)
 }
 function schedule(){
  cancelAnimationFrame(raf)
  hit.hidden=!active()
  if(!enabled)return
  paint(ms)
  if(active()){previous=performance.now();raf=requestAnimationFrame(loop)}
 }
 function sync(state){
  if(state.mode!==mode){
   mode=state.mode
   ms=[2300,2090,3120][mode]
   hit.setAttribute('aria-label',names[mode]);hit.title=names[mode]
  }
  enabled=!!state.sprites;running=!!state.start;still=state.still
  schedule()
 }
 function resize(){
  if(!stage.clientWidth)return
  const ratio=min(window.devicePixelRatio||1,2,2250/max(stage.clientWidth,stage.clientHeight))
  W=cv.width=Math.round(stage.clientWidth*ratio);H=cv.height=Math.round(stage.clientHeight*ratio)
  mobile=W<=H
  u=mobile?min(W/1350,H/1190):min(W/2170,H/1190)
  hit.style.cssText=mobile?'left:13%;top:39%;width:46%;height:30%':'left:21%;top:35%;width:29%;height:40%'
  paint(ms)
 }
 hit.addEventListener('click',()=>{if(active()){ms=[1690,3190,2060][mode];paint(ms)}})
 new ResizeObserver(resize).observe(stage)
 for(const im of Object.values(art))im.addEventListener('load',()=>paint(ms))
 document.addEventListener('visibilitychange',schedule)
 media.addEventListener('change',schedule)
 return {sync,paint,resize}
})()
