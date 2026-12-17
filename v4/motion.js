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
 let W,H,u,mobile,mode=-1,ms=0,previous=0,raf=0,enabled=false,running=false,still=false
 let action=null
 const ORIGIN={
  'fish-01':[222,222],'fish-02':[222,222],'fish-03':[222,222],'fish-04':[222,222],
  'fish-05':[222,222],'fish-06':[222,222],'fish-07':[222,222],'fish-08':[222,222],
  'slime-0-0':[258,418],'slime-0-1':[240,414],'slime-0-2':[235,417],
  'slime-1-0':[264,438],'slime-1-1':[234,433],'slime-1-2':[230,437]}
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
 function bath(t){
  const n=select('rest',t*.77),y=(mobile?.628:.697)*H,x=W*(mobile?.41:.386)
  const s=1.046*u
  const catX=x-(mobile?139:125)*s
  prop('nap',catX,y+14*s,s*(mobile?.44:.57),816,344)
  const water=y+94*s

  ctx.save()
  ctx.beginPath();ctx.rect(0,0,W,water);ctx.clip()
  const [hx]=hero('rest',n,x,y,s)
  ctx.restore()
  const footX=x+.42*(hx-x)+49*s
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
 function angling(t,fishKey,now){
  const a=cycle(t,islandFrames.clips.fishing.cycleMs),n=select('fishing',t)
  const cx=W*(mobile?.424:.394),cy=H*(mobile?.626:.653)
  const s=mobile?1.15*u:min(1.14*u,H*.000844)
  cat(cx-(mobile?185:198)*s,cy-6*s,113*s)
  const [rx,ry]=hero('fishing',n,cx,cy,s)

  const pull=ease((a-2500)/600)-ease((a-3600)/840)
  const bite=clamp((a-2070)/230)*clamp((2530-a)/180)
  const x=W*((mobile?.69:.661)-.045*pull)+sin(now*.003)*6*u
  const y=H*(mobile?.675:.725)+u*(sin(now*.004)*3+14*bite-31*pull)
  ctx.beginPath();ctx.moveTo(rx,ry)
  ctx.quadraticCurveTo((rx+x)/2+8*u,(ry+y)/2+u*(33-pull*23),x,y)
  ctx.lineWidth=2*u;ctx.strokeStyle='#fdfaeaeb';ctx.stroke()
  oval(x,y,12*u,12*u,'#fff')
  ctx.beginPath();ctx.arc(x,y,12*u,PI,2*PI);ctx.fillStyle='#f14a2d';ctx.fill()
  oval(x-3*u,y-4*u,3*u,3*u,'#ffedb7')
  ripples(x,y+9*u,99*u,now)
  const surface=H*(mobile?.68:.732)
  if(fishKey){
   const progress=clamp((a-2690)/1520),arc=4*progress*(1-progress)
   const fishX=W*((mobile?.864:.866)-progress*.095)
   const fs=u*(mobile?.59:.69)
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
   const p=(a-start)/780
   if(p<0||p>=1)continue
   for(let j=0;j<18;j++){
    const offset=(j-9)*13*u*p
    star(W*dx+offset,surface-4*p*(1-p)*(j%7+3)*u*12,u*(3+j%4),'#affcff',1-p)
   }
  }
  ripples(W*.82,surface,W*.095,now)
  for(let j=0;j<40;j++){
   const q=max(0,sin(j*3.42+now*(.001+j*.000025)))**5
   star(W*cycle(.311*j,1),H*(.05+.36*cycle(.231*j,1)),(3+j%4)*u,'#e7f7ff',q)
  }
 }
 // One seated companion. All positions are baseline anchors, in canvas units.
 function cat(x,y,h){
  oval(x,y+u,h*.47,h*.048,'#21173166')
  prop('companion',x,y,h/316,254,403)
 }
 function leaves(t){
  for(let j=0;j<18;j++){
   const f=cycle(t/9900+j*.361,1),x=cycle(j*.618+.102*f+.014*sin(f*PI*4+j),1)*W,y=(.09+.62*f)*H
   const a=sin(f*PI)**2*.85
   if(j%3){star(x,y,(3+j%5)*u,'#ffefa1',a);continue}
   ctx.save();ctx.translate(x,y);ctx.rotate(sin(f*PI*3+j)*1.3);ctx.globalAlpha=a
   oval(0,0,u*11,u*4,'#fce687');ctx.restore()
  }
 }
 function work(t,p,kill,elite){
  const ground=H*(mobile?.679:.718),x=W*.378,s=u*(mobile?1.06:.95)
  const target=W*(mobile?.78:.708),approach=min(.09*W,u*170)
  const enter=ease(p/1000),impact=p-2010,knock=ease(impact/360)
  const hop=p>=0&&p<1000?Math.abs(sin(PI*2*p/1000)):0
  const bob=p<0?max(0,sin(t/610))**6:0
  let sx=target-approach*(enter-knock),sy=ground-u*(hop*56+bob*21)
  let scale=u*(mobile?.53:.60),phase=0,alpha=1
  if(impact>=0){
   phase=impact<195?1:0
   sy-=u*72*sin(knock*PI)
   if(kill){
    if(impact>=195)phase=2
    alpha=1-ease((impact-210)/435)
    if(impact>850){elite=false;phase=0;alpha=ease((impact-850)/410);sx+=u*165*(1-alpha);sy-=u*65*sin(PI*alpha)}
   }
  }
  leaves(t)
  cat(x-(mobile?277:325)*s,ground,157*s)
  oval(x,ground+u*2,s*111,s*11,'#192b3069')
  const cast=p-1000,attack=cast>=0&&cast<1470
  const n=attack?select('attack',cast):select('idle',t*.75)
  const [tx,ty]=hero(attack?'attack':'idle',n,x,ground,s)
  if(attack&&cast<850){
   const q=ease((cast-220)/510)
   halo(tx,ty,u*(34+q*66),'#ffae2d',q*.84)
   for(let i=0;i<8;i++){
    const a=t/218+i*PI/4,d=u*(118-107*q)
    star(tx+d*cos(a),ty+d*sin(a),u*9,'#fff6b8',q)
   }
  }else if(!attack){
   halo(tx,ty,48*u,'#ffbc27',.34+.18*sin(t/430))
   star(tx+21*u,ty-18*u,10*u,'#fffacf',max(0,sin(t/480)))
  }
  const id='slime-'+Number(elite)+'-'+phase
  const [ox,oy]=ORIGIN[id],breath=.026*sin(t/530)
  ctx.globalAlpha=alpha;oval(sx,ground,104*scale,12*scale,'#193c496b');ctx.globalAlpha=1
  propT(id,sx,sy,scale,ox,oy,1+breath,1-breath,alpha)
  if(p>=1760&&impact<530)spell(tx,ty,target-approach,ground-97*u,p-1760,impact)
 }
 let nextCast=4100
 const allowed=()=>enabled&&!still&&!media.matches&&!document.hidden
 function paint(){
  if(!W||!H||!enabled)return
  ctx.clearRect(0,0,W,H)
  const t=ms
  if(action&&t-action.at>=action.length)action=null
  if(!action&&mode===0&&running&&t>=nextCast&&allowed()){
   action={at:t,length:3430,kind:'cast',elite:false}
   nextCast=t+17400+Math.random()*6900
  }
  const p=action?t-action.at:-1
  if(mode===0)work(t,p,action?.kind==='kill',!!action?.elite)
  if(mode===1){
   bath(t)
   for(let i=0;i<5;i++){
    const q=cycle(t/4750+.23*i,1)
    halo((.38+i*.085)*W+20*u*sin(PI*q*2+i),(.75-.22*q)*H,u*135,'#ffecd3',sin(q*PI)**2*.15)
   }
  }
  if(mode===2){
   const wait=cycle(t,16400)
   const a=action?min(4619,2100+p):wait>11780?wait-11780:0
   angling(a,action?.fish||null,t)
   // Ambient reflections always use world time, even when the rod is resting.
   let trail=cycle(t,14500)/1350
   if(trail<1){
    for(let j=0;j<25;j++){
     let q=trail-j*.006
     if(q>0)star(W*(.86-.29*q),H*(.028+.225*q),(5-.18*j)*u,'#fffabc',sin(q*PI)*(1-j/25))
    }
   }
  }
 }
 function frame(now){
  if(!allowed()||!running)return
  raf=requestAnimationFrame(frame)
  if(now-previous<32)return
  ms+=min(90,now-previous);previous=now;paint()
 }
 function schedule(){
  cancelAnimationFrame(raf)
  paint()
  if(allowed()&&running){previous=performance.now();raf=requestAnimationFrame(frame)}
 }
 function resize(){
  if(!stage.clientWidth||!stage.clientHeight)return
  let ratio=min(2,window.devicePixelRatio||1,2350/max(stage.clientWidth,stage.clientHeight))
  W=cv.width=Math.round(stage.clientWidth*ratio);H=cv.height=Math.round(stage.clientHeight*ratio)
  mobile=W<=H
  u=mobile?min(W/1260,H/1530):min(W/2120,H/1295)
  paint()
 }
 function sync(s){
  const changed=s.mode!==mode
  mode=s.mode;still=!!s.still;running=!!s.start;enabled=!!s.sprites
  if(changed||!running||!allowed()){
   ms=[0,2220,0][mode];action=null;nextCast=ms+4200
  }
  resize();schedule()
 }
 function play(kind,detail){
  if(!allowed()||!running)return
  if(kind==='kill'&&mode===0){action={at:ms,kind,elite:!!detail,length:3460};nextCast=ms+18200}
  if(kind==='catch'&&mode===2){action={at:ms,kind,fish:detail,length:2500}}
 }
 new ResizeObserver(resize).observe(stage)
 for(const im of Object.values(art))im.addEventListener('load',()=>{if(enabled)paint()})
 document.addEventListener('visibilitychange',schedule)
 media.addEventListener('change',()=>{action=null;ms=[0,2220,0][mode];schedule()})
 return {sync,play}
})()
