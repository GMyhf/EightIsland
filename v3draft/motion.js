// Sprite timing is local to this view. No animation event modifies the clock.
// 角色自己待机和偶尔出手；讨伐、上钩由时长账本结算后播放，不改计时。
const motion=(()=>{
 const stage=document.getElementById('world'), cv=document.getElementById('actors')
 const ctx=cv.getContext('2d')
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const art=Object.fromEntries([...stage.querySelectorAll('[id^="sprite-"]')].map(im=>[im.id.slice(7),im]))
 const {sin,cos,PI,min,max,floor}=Math
 const cycle=(n,d)=>((n%d)+d)%d
 const clamp=n=>min(1,max(0,n))
 const ease=n=>clamp(n)**2*(3-2*clamp(n))
 const easeInt=q=>q*q*q-q*q*q*q/2
 let W,H,u,mobile,mode=-1,ms=0,previous=0,raf=0,enabled=false,running=false,still=false
 let action=null
 let runPhase=0,idlePhase=0,enc=null,pendingKill=false,lastFoot=-1,lastHop=0
 let grains=[],fx=[],due=[]
 const active=()=>enabled&&running&&!still&&!media.matches&&!document.hidden
 const DUR={yawn:1700,catch:2150,rod:2150}
 const KEY={yawn:900,catch:1400,rod:900}
 const PRIO={catch:3,yawn:2,rod:2}
 // 挂机随机事件：每个场景三到四件事，间隔带随机抖动，谁先谁后不固定。
 // rod 是自由场景的"空竿"：浮标一沉、提竿，没有鱼。
 const AMBIENT=[
  [{kind:'cast',every:14000},{kind:'butterfly',every:7000},{kind:'petal',every:11000}],
  [{kind:'yawn',every:16000},{kind:'bubbles',every:8000},{kind:'steam',every:13000}],
  [{kind:'shadow',every:10000},{kind:'rod',every:15000},{kind:'plankton',every:9000},{kind:'meteor',every:14000}]
 ]
 const FX_DUR={butterfly:2600,petal:2400,bubbles:2800,steam:3200,shadow:3600,plankton:3600,meteor:1400}
 const ORIGIN={
  'fish-01':[222,222],'fish-02':[222,222],'fish-03':[222,222],'fish-04':[222,222],
  'fish-05':[222,222],'fish-06':[222,222],'fish-07':[222,222],'fish-08':[222,222],
  'slime-0-0':[258,418],'slime-0-1':[240,414],'slime-0-2':[235,417],
  'slime-1-0':[264,438],'slime-1-1':[234,433],'slime-1-2':[230,437]}
 // 巡逻节奏：跑步相位是唯一的累加量，地面位移由它推导。
 const T_APPROACH=2000       // 史莱姆从画面右侧靠近
 const T_DECEL=160           // 收步
 const T_ACCEL=180           // 起步
 const T_OBSERVE=1000        // 两次相遇之间的驻足观察
 const T_POSE=100           // 跑动与站立姿势的交接
 const RUN_CYCLE=680
 const FOOT_MS=[0,340]       // 慢跑图集里的两次落脚（第 1、5 帧，帧号从 1 数）
 // 史莱姆入场：分四跳从画外蹦进来，每跳落地压扁再起跳，越往后跳得越近越低。
 const HOPS=4, HOP_TRAVEL=[.42,.28,.19,.11], HOP_GROUND=.1, HOP_LIFT=60, HOP_SETTLE=140
 // GST[i] = 慢跑图集第 i 帧期间地面向后移动的图集像素，由该帧支撑脚的实际落点反推，
 // 保证支撑脚贴地不打滑。每帧 46 px，每圈合计 368 px。
 const GST=[46,46,46,46,46,46,46,46]
 const GST_TOTAL=islandFrames.clips.jog.sequence.reduce((a,n)=>a+GST[n],0)
 // 地面位移必须单调累加：已跑完的整圈要计入，否则前景每圈会整体弹回原位。
 function groundAt(rp){
  const clip=islandFrames.clips.jog
  let t=cycle(rp,clip.cycleMs),g=Math.floor(rp/clip.cycleMs)*GST_TOTAL
  for(const n of clip.sequence){
   const d=clip.duration[n]
   if(t<d)return g+GST[n]*(t/d)
   t-=d;g+=GST[n]
  }
  return g
 }
 function select(name,t){
  const clip=islandFrames.clips[name]
  let dt=cycle(t,clip.cycleMs)
  for(const n of clip.sequence){
   if(dt<clip.duration[n])return n
   dt-=clip.duration[n]
  }
  return 0
 }
 function hero(name,n,x,y,s,alpha=1){
  const clip=islandFrames.clips[name], [ax,ay]=clip.origin[n], pos=clip.tip||clip.feet
  const dx=x-ax*s,dy=y-ay*s
  const im=art[name]
  if(im&&im.naturalWidth&&alpha>0){
   ctx.globalAlpha=clamp(alpha)
   ctx.drawImage(im,...clip.rect[n],dx,dy,512*s,512*s)
   ctx.globalAlpha=1
  }
  cv.dataset.clip=name;cv.dataset.frame=n
  return [dx+pos[n][0]*s,dy+pos[n][1]*s]
 }
 function prop(name,x,y,s,ax,ay){
  const im=art[name]
  if(im.naturalWidth)ctx.drawImage(im,x-ax*s,y-ay*s,im.naturalWidth*s,im.naturalHeight*s)
 }
 function propT(name,x,y,s,ax,ay,sx,sy,alpha){
  const im=art[name]
  if(!im.naturalWidth)return
  ctx.save()
  ctx.globalAlpha=clamp(alpha)
  ctx.translate(x,y);ctx.scale(sx,sy);ctx.translate(-x,-y)
  ctx.drawImage(im,x-ax*s,y-ay*s,im.naturalWidth*s,im.naturalHeight*s)
  ctx.restore()
 }
 function anchored(name,x,y,s){
  const o=ORIGIN[name]
  if(o)prop(name,x,y,s,o[0],o[1])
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
 // 迎面掠过的叶子：让画面看起来在往后退。
 function drift(t){
  for(let j=0;j<11;j++){
   const seed=j*.137
   const p=cycle(t*.00037+seed,1)
   const x=W*1.04-p*W*1.16
   const y=H*(.5+.36*seed)-sin(p*PI)*22*u
   const s=(1.3+(j%3)*.9)*u
   ctx.globalAlpha=sin(PI*p)**1.5*.8
   ctx.fillStyle=j%2?'#cfe9a4':'#ffe6ac'
   ctx.save()
   ctx.translate(x,y);ctx.rotate(p*6+seed*11)
   ctx.beginPath();ctx.ellipse(0,0,s*2.2,s*.9,0,0,2*PI);ctx.fill()
   ctx.restore()
  }
  ctx.globalAlpha=1
 }
 // —— 随机事件：一次性小演出，走完即消失 ——
 function startFx(kind,now){
  fx.push({kind,t0:now,dur:FX_DUR[kind]||2400,r:Math.random()})
  if(fx.length>6)fx.splice(0,fx.length-6)
 }
 function ambientReset(){
  const list=AMBIENT[mode]||[]
  due=list.map((e,i)=>ms+e.every*(.4+.34*i))
 }
 const jitter=t=>((sin(t*.0007)*43758.5453)%1+1)%1
 function ambientTick(){
  const list=AMBIENT[mode]
  if(!list)return
  for(let i=0;i<list.length;i++){
   if(ms<due[i])continue
   const e=list[i]
   if(e.kind==='cast'){
    if(enc){due[i]=ms+max(1200,e.every*.2);continue}
    due[i]=ms+e.every*(.82+.36*jitter(due[i]))
    startEncounter('cast')
   }else if(e.kind==='yawn'||e.kind==='rod'){
    if(action){due[i]=ms+800;continue}
    due[i]=ms+e.every*(.82+.36*jitter(due[i]))
    action={kind:e.kind,start:ms}
   }else{
    due[i]=ms+e.every*(.82+.36*jitter(due[i]))
    startFx(e.kind,ms)
   }
  }
 }
 // 花瓣雨：工作场景上方飘落的粉白花瓣。
 function drawPetals(now){
  for(const f of fx){
   if(f.kind!=='petal')continue
   const p=(now-f.t0)/f.dur
   if(p<=0||p>=1)continue
   for(let j=0;j<18;j++){
    const k=(f.r*997+j*61)%1
    const q=(p*1.25+k*.35)%1
    const x=W*(.05+.9*k)+sin(q*6+k*9)*42*u
    const y=H*.04+q*H*.56
    const s=u*(8+k*6)
    ctx.globalAlpha=sin(PI*q)*.85
    ctx.fillStyle=j%3?'#ffdfe9':'#fff6e4'
    ctx.save();ctx.translate(x,y);ctx.rotate(q*7+k*5)
    ctx.beginPath();ctx.ellipse(0,0,s*1.5,s*.62,0,0,2*PI);ctx.fill()
    ctx.restore()
   }
  }
  ctx.globalAlpha=1
 }
 // 蝴蝶：从右侧飞过草原，翅膀按节奏扇动。
 function drawButterfly(now){
  for(const f of fx){
   if(f.kind!=='butterfly')continue
   const p=(now-f.t0)/f.dur
   if(p<=0||p>=1)continue
   const x=W*(1.02-.92*p)
   const y=groundY()-u*(150+60*sin(p*5.4+f.r*20))
   const flap=Math.abs(sin((now-f.t0)*.017))
   const s=u*(15+5*sin(p*PI))
   ctx.save();ctx.translate(x,y);ctx.rotate(sin(p*8+f.r*11)*.22)
   ctx.fillStyle='#ffcf62'
   ctx.beginPath();ctx.ellipse(-s*.6,0,s*.95,s*(.16+.62*flap),-.3,0,2*PI);ctx.fill()
   ctx.beginPath();ctx.ellipse(s*.6,0,s*.95,s*(.16+.62*flap),.3,0,2*PI);ctx.fill()
   ctx.fillStyle='#7a4a22'
   ctx.beginPath();ctx.ellipse(0,0,s*.12,s*.55,0,0,2*PI);ctx.fill()
   ctx.restore()
  }
 }
 // 温泉气泡：水面冒出的泡沫，越往上越淡。
 function drawBubbles(now){
  const s=1.046*u,water=(mobile?.628:.697)*H+94*s
  for(const f of fx){
   if(f.kind!=='bubbles')continue
   const p=(now-f.t0)/f.dur
   if(p<=0||p>=1)continue
   for(let j=0;j<11;j++){
    const k=(f.r*863+j*29)%1
    const q=clamp(p*1.5-k*.5)
    if(q<=0||q>=1)continue
    const x=W*(mobile?.41:.386)+(k-.5)*230*u+sin(q*8+k*10)*9*u
    const y=water-q*(150+60*k)*u
    const r=(4+7*k)*u
    ctx.globalAlpha=(1-q)*.5
    oval(x,y,r,r*.94,'#dff3ff')
    ctx.globalAlpha=(1-q)*.85
    ctx.lineWidth=1.1*u;ctx.strokeStyle='#ffffffcc'
    ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.stroke()
   }
  }
  ctx.globalAlpha=1
 }
 // 水汽：温泉上方升起的一缕白雾，画在人物身后。
 function drawSteam(now){
  const s=1.046*u,water=(mobile?.628:.697)*H+94*s
  for(const f of fx){
   if(f.kind!=='steam')continue
   const p=(now-f.t0)/f.dur
   if(p<=0||p>=1)continue
   for(let j=0;j<9;j++){
    const k=(f.r*613+j*97)%1
    const q=(p*1.1+k*.5)%1
    const x=W*(mobile?.41:.386)+(k-.5)*300*u+sin(q*5+k*11)*18*u
    const y=water-q*(190+70*k)*u
    const r=(16+k*26)*u*(.6+q*.7)
    ctx.globalAlpha=sin(PI*q)*.17
    ctx.fillStyle='#ffffff'
    ctx.beginPath();ctx.ellipse(x,y,r*.7,r,0,0,2*PI);ctx.fill()
   }
  }
  ctx.globalAlpha=1
 }
 // 水下鱼影：远处有鱼游过，只画一个压暗的剪影（不依赖 ctx.filter）。
 function drawShadow(now){
  for(const f of fx){
   if(f.kind!=='shadow')continue
   const p=(now-f.t0)/f.dur
   if(p<=0||p>=1)continue
   const x=W*(1.02-.42*p)
   const y=H*(.6+.03*sin(p*5+f.r*13))
   const s=u*(mobile?.46:.58)
   ctx.globalAlpha=sin(PI*p)*.45
   ctx.fillStyle='#04122b'
   ctx.beginPath();ctx.ellipse(x,y,s*1.5,s*.6,0,0,2*PI);ctx.fill()
   ctx.beginPath();ctx.moveTo(x+s*1.2,y);ctx.lineTo(x+s*2.3,y-s*.75);ctx.lineTo(x+s*2.3,y+s*.75);ctx.closePath();ctx.fill()
   ctx.globalAlpha=1
  }
 }
 // 发光浮游：海面下缓缓上浮的光点。
 function drawPlankton(now){
  for(const f of fx){
   if(f.kind!=='plankton')continue
   const p=(now-f.t0)/f.dur
   if(p<=0||p>=1)continue
   for(let j=0;j<12;j++){
    const k=(f.r*887+j*53)%1
    const q=cycle(p*1.4+k,1)
    const x=W*(.56+.42*k)+sin(q*6+k*12)*26*u
    const y=H*(.55+.18*q)
    const r=(2+k*4)*u
    const a=(.2+.45*Math.abs(sin(q*PI*2+k*6)))*sin(PI*p)
    halo(x,y,r*5,'#7ff0ff',a*.45)
    ctx.globalAlpha=a
    ctx.fillStyle='#e8ffff'
    ctx.fillRect(x-r*.5,y-r*.5,r,r)
    ctx.globalAlpha=1
   }
  }
 }
 // 流星：夜空里划过的亮线，尾巴拖在运动方向的反侧（右上）。
 function drawMeteor(now){
  for(const f of fx){
   if(f.kind!=='meteor')continue
   const p=(now-f.t0)/f.dur
   if(p<=0||p>=1)continue
   const x=W*(.98-.62*p),y=H*(.1+.3*p),len=120*u
   const a=sin(PI*p)**1.3
   ctx.globalAlpha=a
   const g=ctx.createLinearGradient(x,y,x+len*.9,y-len*.55)
   g.addColorStop(0,'#fff8d6');g.addColorStop(1,'#fff8d600')
   ctx.strokeStyle=g;ctx.lineWidth=2.6*u;ctx.lineCap='round'
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len*.9,y-len*.55);ctx.stroke()
   halo(x,y,30*u,'#ffe9a8',.6*a)
   ctx.globalAlpha=1
  }
 }
 // 尘土由落脚触发：每次进入慢跑图集的第 1、5 帧，在着地脚后跟后方扬起 2–4 粒碎尘。
 // FOOT_BACK 是靴子后跟相对图集 origin 的横向偏移（实测靴子轮廓左缘）。
 const FOOT_BACK={0:-38,4:-38}
 // 该帧期间地面的后退速度（画布像素/毫秒），碎尘要跟着地面一起走。
 function groundSpeed(frame){
  const d=islandFrames.clips.jog.duration[frame]||85
  return GST[frame]/d*heroScale()
 }
 function spawnDust(frame){
  const s=heroScale()
  const x=heroX()+((FOOT_BACK[frame]||0)-6)*s
  const y=groundY()-3*s
  const n=2+((Math.random()*3)|0)
  const vx=-groundSpeed(frame)-(0.02+Math.random()*.05)*u
  for(let i=0;i<n;i++){
   grains.push({x:x+(Math.random()-.5)*12*u,y:y-Math.random()*7*u,
    r:Math.max(2.6,(4.4+Math.random()*3.4)*u),
    a:.2+Math.random()*.15,born:ms,life:120+Math.random()*100,
    vx:vx+(Math.random()-.5)*.04*u,vy:-(.05+Math.random()*.08)*u})
  }
  if(grains.length>40)grains.splice(0,grains.length-40)
 }
 // 史莱姆落地的尘：比主角的碎尘更圆更少，横向不跟着地速走。
 function spawnPuff(x,y){
  for(let i=0;i<3;i++){
   grains.push({x:x+(Math.random()-.5)*44*u,y:y-Math.random()*5*u,
    r:Math.max(3,(6+Math.random()*4)*u),
    a:.18+Math.random()*.12,born:ms,life:150+Math.random()*90,
    vx:(Math.random()-.5)*.12*u,vy:-(.04+Math.random()*.06)*u})
  }
  if(grains.length>40)grains.splice(0,grains.length-40)
 }
 // 跳完第 i 跳之后的落点。
 const landX=i=>{let d=0;for(let j=0;j<i;j++)d+=HOP_TRAVEL[j];return W*1.06+(slimeX()-W*1.06)*d}
 // 一粒碎尘 = 一团暖色软雾 + 一颗浅色碎屑，亮暗地面都看得出来。
 function drawGrains(now){
  for(const g of grains){
   const t=now-g.born
   if(t<0||t>g.life)continue
   const age=t/g.life,e=ease(age)
   const x=g.x+g.vx*t,y=g.y+g.vy*t-g.r*.4*e
   const a=g.a*(1-e)
   halo(x,y,g.r*2.8,'#b0905c',a*.9)
   ctx.globalAlpha=min(.42,a*1.2)
   oval(x,y,g.r*(1+e*.7),g.r*.6*(1+e*.5),'#f6eed6')
  }
  ctx.globalAlpha=1
 }
 // 前景层：稀疏草簇、碎石与土路短纹理，随同一份累计路程向左移出后从右侧补入。
 const FG=Array.from({length:44},(_,i)=>({t:(i*0.6180339887)%1,row:i%2,kind:(i*7)%3,s:.75+((i*13)%6)*.09,ph:(i*29)%7}))
 function tuft(x,y,s){
  ctx.lineCap='round'
  for(let b=-1;b<=1;b++){
   ctx.strokeStyle=b?'#3f6b1f':'#57892a'
   ctx.lineWidth=2.6*u*s
   ctx.beginPath();ctx.moveTo(x,y)
   ctx.quadraticCurveTo(x+b*6*u*s,y-12*u*s,x+b*15*u*s,y-21*u*s)
   ctx.stroke()
  }
  ctx.strokeStyle='#7fb83c';ctx.lineWidth=2*u*s
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+3*u*s,y-12*u*s,x+7*u*s,y-25*u*s);ctx.stroke()
 }
 function pebble(x,y,s){
  oval(x,y-2*u*s,8*u*s,4.6*u*s,'#6f6c62')
  oval(x-1*u*s,y-3.4*u*s,4.6*u*s,2.2*u*s,'#b0ada0')
 }
 function streak(x,y,s){
  ctx.globalAlpha=.5
  oval(x,y-1*u*s,30*u*s,4*u*s,'#efe4a0')
  ctx.globalAlpha=.42
  oval(x+6*u*s,y+2.6*u*s,19*u*s,2.4*u*s,'#b9ab63')
  ctx.globalAlpha=1
 }
 function foreground(ds,g){
  const span=W*1.6
  for(const it of FG){
   const spd=it.row?1.45:1
   let x=it.t*span-ds*spd
   x=((x%span)+span)%span-W*.3
   if(x<-W*.3||x>W*1.3)continue
   const y=g+(it.row?15:-5)*u
   if(it.kind===0)tuft(x,y,it.s)
   else if(it.kind===1)pebble(x,y,it.s)
   else streak(x,y,it.s)
  }
 }
 const groundY=()=>H*(mobile?.677:.725)
 const heroX=()=>W*(mobile?.322:.358)
 const heroScale=()=>u*.95
 const slimeX=()=>W*(mobile?.732:.712)
 const slimeScale=()=>u*(mobile?.52:.63)
 // 一场相遇是普通还是精英，开场时定一次：讨伐取账本掷好的骰子，挂机施法自己掷。
 const eliteRoll=()=>{try{return Math.random()<growth.eliteChance()}catch(e){return false}}
 const ledgerElite=()=>{try{return growth.takeElite()}catch(e){return false}}
 const dropElite=()=>{try{growth.dropElite()}catch(e){}}
 const slimeArt=(state,elite)=>(elite?'slime-1-':'slime-0-')+state
 // 三套图集的头部尺寸一致，统一用一个固定倍率；脚底都落在各自的 origin 上。
 function drawCat(g,st){
  const x=heroX(),catX=x-W*(mobile?.208:.176)
  const ph=cycle(st.rp-140,250)/250
  const lift=sin(PI*ph)*5*u*st.spd
  oval(catX,g,73*u,7*u,'#34342655')
  prop('cat',catX,g-u*(9+lift),u*.53,280,363)
  return catX
 }
 // 法球飞行用 castP，命中爆光用 impP，两者不再是同一段时钟。
 function spell(tx,ty,toX,toY,castP,impP){
  ctx.globalCompositeOperation='lighter'
  if(castP>=0&&castP<250){
   const q=castP/250
   for(let j=0;j<38;j++){
    const k=q-j*.019
    if(k<0||k>1)continue
    const xx=tx+(toX-tx)*k,yy=ty+(toY-ty)*k-15*u*sin(k*PI)
    halo(xx,yy,(22-.47*j)*u,'#ffab22',.68-j*.016)
    if(j%3===0)star(xx,yy+(j%2?1:-1)*u*j*.68,u*(12-j*.24),'#fff8b7',1-j/42)
   }
  }
  if(impP>=0&&impP<520){
   const a=impP/520
   halo(toX,toY,108*u,'#ffb848',1-a)
   for(let j=0;j<22;j++){
    const angle=j*2.4,r=(50+j*6)*Math.sqrt(a)*u
    star(toX+cos(angle)*r,toY+sin(angle)*r+50*u*a*a,u*(10-j%5),'#ffe986',1-a)
   }
  }
  ctx.globalCompositeOperation='source-over'
 }
 function nextPlant(rp){
  const c=cycle(rp,RUN_CYCLE)
  let best=RUN_CYCLE
  for(const f of FOOT_MS){const d=cycle(f-c,RUN_CYCLE); if(d<best)best=d}
  return best
 }
 const tailEnd=e=>e.kind==='kill'?e.impact+890:e.impact+1140
 const obsEnd=e=>tailEnd(e)+T_OBSERVE
 const encEnd=e=>obsEnd(e)+T_ACCEL
 function startEncounter(kind,at){
  const start=at==null?ms:at
  const e={kind,start,rp0:runPhase,elite:kind==='kill'?ledgerElite():eliteRoll()}
  e.approachEnd=start+T_APPROACH
  e.decelStart=e.approachEnd+nextPlant(e.rp0+T_APPROACH)
  e.attackAt=e.decelStart+T_DECEL
  e.impact=e.attackAt+1010
  const d=e.decelStart-start
  e.rpHold=e.rp0+d+T_DECEL*.5
  e.rpEnd=e.rpHold+T_ACCEL*.5
  enc=e
  lastHop=0
  return e
 }
 // 某一时刻的角色状态：跑步相位、速度系数与所处段落。
 function sceneState(now){
  const e=enc
  if(e&&now<=encEnd(e)){
   if(now<e.decelStart){
    const d=now-e.start
    return {rp:e.rp0+d,spd:1,phase:'run',e}
   }
   if(now<e.attackAt){
    const q=(now-e.decelStart)/T_DECEL,i=easeInt(q),d=e.decelStart-e.start
    return {rp:e.rp0+d+T_DECEL*i,spd:1-ease(q),phase:'decel',e}
   }
   if(now<e.attackAt+1470)return {rp:e.rpHold,spd:0,phase:'attack',e}
   if(now<tailEnd(e))return {rp:e.rpHold,spd:0,phase:'tail',e}
   if(now<obsEnd(e))return {rp:e.rpHold,spd:0,phase:'observe',e}
   const q=(now-obsEnd(e))/T_ACCEL,i=easeInt(q)
   return {rp:e.rpHold+T_ACCEL*i,spd:ease(q),phase:'accel',e}
  }
  return {rp:runPhase,spd:1,phase:'run',e:null}
 }
 // 工作场景：小跑巡逻 → 史莱姆靠近 → 收步出手 → 驻足观察 → 再跑。
 function sceneWork(now){
  const g=groundY(),x=heroX(),s=heroScale()
  const st=sceneState(now),e=st.e
  const frozen=still||media.matches
  if(!running||(frozen&&!e)){
   // 开始前与暂停时站稳；减少动效时固定在待机首帧。地面与粒子照画，避免暂停瞬间整层消失。
   const n=frozen?0:select('idle',idlePhase)
   foreground(groundAt(runPhase)*heroScale(),g)
   drawPetals(now)
   drawButterfly(now)
   oval(x,g+1,136*u,9*u,'#32302260')
   drawGrains(now)
   hero('idle',n,x,g,s)
   drawCat(g,{rp:runPhase,spd:0})
   flecks(now,29,'#ffda82')
   if(!frozen)drift(now)
   return
  }
  foreground(groundAt(st.rp)*heroScale(),g)
  drawPetals(now)
  drawButterfly(now)
  oval(x,g+1,136*u,9*u,'#32302260')
  drawGrains(now)
  drawCat(g,st)
  let tip=null
  if(st.phase==='run')tip=hero('jog',select('jog',st.rp),x,g,s)
  else if(st.phase==='decel'){
   const q=ease((now-e.decelStart)/T_POSE)
   hero('jog',select('jog',st.rp),x,g,s,1-q)
   tip=hero('idle',select('idle',idlePhase),x,g,s,q)
  }else if(st.phase==='attack')tip=hero('attack',select('attack',now-e.attackAt),x,g,s)
  else if(st.phase==='accel'){
   const q=ease((now-obsEnd(e))/T_POSE)
   hero('idle',select('idle',idlePhase),x,g,s,1-q)
   tip=hero('jog',select('jog',st.rp),x,g,s,q)
  }else tip=hero('idle',select('idle',idlePhase),x,g,s)
  if(e&&st.phase!=='observe'&&st.phase!=='accel')slimeAt(now,e,g)
  flecks(now,29,'#ffda82')
  if(st.spd>0)drift(now)
  if(st.phase==='attack'&&tip){
   const local=now-e.attackAt
   const power=clamp((local-230)/520)*clamp((1120-local)/230)
   ctx.globalCompositeOperation='lighter'
   halo(tip[0],tip[1],(32+75*power)*u,'#ffb731',.37+.42*power)
   ctx.globalCompositeOperation='source-over'
   spell(tip[0],tip[1],slimeX(),g-118*u,now-(e.attackAt+760),now-e.impact)
  }
 }
 // 史莱姆：靠近 → 受惊或被讨伐 → 退场或换下一只。
 function slimeAt(now,e,g){
  const scale=slimeScale()
  let sx=slimeX(),art=slimeArt('0',e.elite),hopLift=0,squash=0
  if(now<e.approachEnd){
   const h=clamp((now-e.start)/T_APPROACH)*HOPS
   const i=min(HOPS-1,floor(h)),q=h-i
   const air=clamp((q-HOP_GROUND)/(1-2*HOP_GROUND))
   sx=landX(i)+(landX(i+1)-landX(i))*ease(air)
   hopLift=sin(PI*air)*HOP_LIFT*u*(1-.1*i)
   squash=1-sin(PI*air)
  }else if(now<e.approachEnd+HOP_SETTLE){
   const q=(now-e.approachEnd)/HOP_SETTLE
   squash=(1-q)*(1-q)
  }
  if(e.kind==='kill'){
   if(now>=e.impact){
    if(now<e.impact+180){
     art=slimeArt('1',e.elite)
     if(now-e.impact<170)ctx.filter='brightness(1.45)'
    }else if(now<e.impact+830){
     const q=(now-e.impact-180)/650
     for(let j=0;j<18;j++){
      const a=j*2.399,d=(54+j*13)*u*Math.sqrt(q)
      star(sx+cos(a)*d,g-u*(18+104*q)-sin(a)*d*.4,u*(5+j%8),'#ffeaa4',(1-q)*.95)
     }
     const ep=clamp((now-e.impact-260)/640)
     if(ep>0&&ep<1){
      const er=18*u*(1-ep*.35)
      halo(sx,g-u*(70+74*ease(ep)),er*3.6,'#b9f75e',.65*(1-ep))
      oval(sx,g-u*(70+74*ease(ep)),er,er,'#f6ffd0')
     }
     propT(slimeArt('2',e.elite),sx,g-u*16,scale,ORIGIN[slimeArt('2',e.elite)][0],ORIGIN[slimeArt('2',e.elite)][1],1,1,1-ease(q))
     oval(sx,g,89*u*(1-.5*q),8*u*(1-.5*q),'#1d422650')
     ctx.filter='none'
     return
    }else if(now<e.impact+890){
     const pop=clamp((now-e.impact-180)/400)
     if(pop<1){
      ctx.globalAlpha=(1-pop)*.85
      oval(sx,g-u*14,(18+118*pop)*u,(18+118*pop)*u*.45,'#e8ffab',3*u*(1-pop))
      ctx.globalAlpha=1
     }
     return
    }
   }
  }else if(now>=e.impact){
   if(now<e.impact+540){
    const k=(now-e.impact)/540
    hopLift=sin(PI*k)*46*u
   }else{
    // 受惊后一跳逃出画面，和入场一样落地压扁。
    const q=clamp((now-(e.impact+540))/600)
    const air=clamp((q-HOP_GROUND)/(1-2*HOP_GROUND))
    sx=slimeX()+(W*1.06-slimeX())*ease(air)
    hopLift=sin(PI*air)*HOP_LIFT*u
    squash=1-sin(PI*air)
   }
  }
  const sh=clamp(hopLift/(HOP_LIFT*u))
  oval(sx,g,89*u*(1-.25*sh),8*u*(1-.25*sh),'#1d422650')
  const o=ORIGIN[art]
  if(o)propT(art,sx,g-u*16-hopLift,scale,o[0],o[1],1+.22*squash,1-.26*squash,1)
  ctx.filter='none'
 }
 function bath(t){
  const n=select('rest',t),y=(mobile?.628:.697)*H,x=W*(mobile?.41:.386)
  const s=1.046*u
  const catX=x-(mobile?139:125)*s
  prop('nap',catX,y+14*s,s*(mobile?.44:.57),816,344)
  const water=y+94*s
  drawSteam(t)
  ctx.save()
  ctx.beginPath();ctx.rect(0,0,W,water);ctx.clip()
  const [hx]=hero('rest',n,x,y,s)
  ctx.restore()
  const footX=x+.42*(hx-x)+49*s
  halo(footX,water,94*u,'#67ffff',.19)
  ripples(footX,water,133*s,t)
  drawBubbles(t)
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
 function yawn(t,p){
  const y=(mobile?.628:.697)*H,x=W*(mobile?.41:.386)
  const s=1.046*u
  const catX=x-(mobile?139:125)*s
  prop('nap',catX,y+14*s,s*(mobile?.44:.57),816,344)
  const water=y+94*s
  drawSteam(t)
  ctx.save()
  ctx.beginPath();ctx.rect(0,0,W,water);ctx.clip()
  hero('rest',select('rest',4620+p),x,y,s)
  ctx.restore()
  halo(x+49*s,water,94*u,'#67ffff',.19)
  ripples(x+49*s,water,133*s,t)
  drawBubbles(t)
  for(let i=0;i<3;i++){
   const q=clamp((p-200-i*260)/900)
   if(q<=0||q>=1)continue
   ctx.globalAlpha=sin(PI*q)**2
   ctx.font='bold '+(20+q*22)*u+'px monospace';ctx.fillStyle='#fff'
   ctx.fillText('z',x+u*(150+q*40),y-u*(210+q*120))
  }
  ctx.globalAlpha=1
 }
 function angling(t,fishKey,now){
  const a=cycle(t,islandFrames.clips.fishing.cycleMs),n=select('fishing',t)
  const cx=W*(mobile?.424:.394),cy=H*(mobile?.626:.653)
  const s=1.18*u
  prop('cat',cx-198*s,cy-4*s,.395*s,287,365)
  const [rx,ry]=hero('fishing',n,cx,cy,s)
  drawMeteor(now)
  drawPlankton(now)
  drawShadow(now)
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
  const surface=H*(mobile?.68:.732)
  if(fishKey){
   const progress=clamp((a-2690)/1520),arc=4*progress*(1-progress)
   const fishX=W*((mobile?.864:.866)-progress*.095)
   const fs=u*(mobile?.66:.82)
   if(arc>0){
    ctx.save()
    ctx.beginPath();ctx.rect(0,0,W,surface);ctx.clip()
    const fishY=surface+150*fs-arc*336*fs
    halo(fishX,fishY,150*fs,'#1ae9ff',.33)
    anchored(fishKey,fishX,fishY,fs)
    ctx.restore()
   }
   if(a>=3450&&a<4020){
    const p=(a-3450)/570
    const mx=W*((mobile?.864:.866)-progress*.095),my=surface-186*fs
    halo(mx,my,150*fs,'#ffd98a',.45*(1-p))
    ctx.globalAlpha=1-p
    ctx.lineWidth=3*u;ctx.strokeStyle='#ffe08a'
    ctx.beginPath();ctx.arc(mx,my,(36+160*p)*u,0,2*PI);ctx.stroke()
    ctx.globalAlpha=1
    for(let j=0;j<18;j++){
     const ang=j*2.399,d=(66+j*8)*u*Math.sqrt(p)
     star(mx+cos(ang)*d,my+sin(ang)*d,u*(3+j%5),'#fff0b0',1-p)
    }
   }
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
 function beatAt(clock){
  if(!action)return null
  const p=clock-action.start
  if(p<0||p>=DUR[action.kind]){action=null;return null}
  return {kind:action.kind,p}
 }
 // 挂机随机事件由调度器统一推进：到点的表演立刻开始，忙不过来就稍后补。
 // 放在巡逻推进之后，相遇才能从本帧刚走完的相位起步。
 function update(dt){
  idlePhase+=dt
  grains=grains.filter(g=>ms-g.born<g.life)
  if(mode===0){
   if(enc){
    if(ms>=encEnd(enc)){
     runPhase=enc.rpEnd;enc=null
     if(pendingKill){pendingKill=false;startEncounter('kill');return}
    }else{
     // 入场每落一次地扬一次尘；第 0 跳在画外，不扬。
     const hops=ms<enc.approachEnd?floor(clamp((ms-enc.start)/T_APPROACH)*HOPS):HOPS
     while(lastHop<hops){lastHop++;if(lastHop>0)spawnPuff(landX(lastHop),groundY())}
    }
   }
   if(!enc)runPhase+=dt
   const f=select('jog',sceneState(ms).rp)
   if(f!==lastFoot){
    if(f===0||f===4)spawnDust(f)
    lastFoot=f
   }
  }
  ambientTick()
 }
 function paint(t,now){
  if(!enabled||!W||!H)return
  const clock=now==null?ms:now
  ctx.clearRect(0,0,W,H)
  if(mode===0)sceneWork(clock)
  else if(mode===1){
   const b=beatAt(clock)
   if(b&&b.kind==='yawn')yawn(t,b.p)
   else bath(t)
  }else{
   const b=beatAt(clock)
   if(b&&(b.kind==='catch'||b.kind==='rod')){
    const got=growth.currentCatch&&growth.currentCatch()
    const key=b.kind==='catch'&&got?got.art:null
    angling(2100+b.p,key,clock)
   }else angling(t,null,clock)
  }
 }
 function loop(now){
  if(!active())return
  raf=requestAnimationFrame(loop)
  if(now-previous<32)return
  const dt=min(100,now-previous)
  ms+=dt; previous=now
  update(dt)
  paint(ms)
 }
 function schedule(){
  cancelAnimationFrame(raf)
  if(!enabled)return
  paint(ms)
  if(active()){previous=performance.now();raf=requestAnimationFrame(loop)}
 }
 // 账本结算触发的动作优先级高于挂机动作，可以打断它。
 // 暂停与减少动效时一律不播：结算照常进行，只是没有画面。
 function play(kind,at){
  if(!enabled){if(kind==='kill')dropElite();return}
  const frozen=still||media.matches
  if(kind==='cast'){
   if(!running||enc)return
   if(at==null){if(frozen)return}else seek(at)
   startEncounter('cast')
   paint(ms,ms)
   return
  }
  if(kind==='kill'){
   if(!running){dropElite();return}
   if(at==null){
    if(frozen){dropElite();return}   // 减少动效时不播动画
   }else seek(at)
   if(enc){
    if(ms<enc.impact){enc.kind='kill';enc.elite=ledgerElite()}
    else pendingKill=true
   }else startEncounter('kill')
   paint(ms,ms)
   return
  }
  if(!running)return
  if(at==null&&frozen)return
  if(action&&(PRIO[action.kind]||0)>PRIO[kind])return
  const base=at==null?ms:at
  action={kind,start:(active()||at!=null)?base:base-KEY[kind]}
  paint(base,base)
 }
 function seek(t){
  ms=t;runPhase=t;idlePhase=t
  enc=null;grains=[];lastFoot=-1;lastHop=0;pendingKill=false;fx=[]
  ambientReset()
 }
 function sync(state){
  if(state.mode!==mode){
   mode=state.mode
   ms=[2300,2090,3120][mode]
   runPhase=0;idlePhase=ms
   enc=null;grains=[];lastFoot=-1;lastHop=0;pendingKill=false;action=null;fx=[]
   dropElite()
   ambientReset()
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
  paint(ms)
 }
 new ResizeObserver(resize).observe(stage)
 for(const im of Object.values(art))im.addEventListener('load',()=>paint(ms))
 document.addEventListener('visibilitychange',schedule)
 media.addEventListener('change',schedule)
 return {sync,paint,resize,play,clock:()=>ms}
})()
