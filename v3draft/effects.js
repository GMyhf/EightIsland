// All coordinates refer to the illustrated scene. Never sample or deform its pixels.
const sceneFX=(()=>{
 const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'), tall=matchMedia('(max-aspect-ratio: 1/1)')
 const tau=Math.PI*2, {sin,cos,PI}=Math
 let w,h,u,frame=0,previous=0,age=0,mode=-1,running=false,still=false,sprites=false
 let seed=954
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const points=Array.from({length:80},()=>[rand(),rand(),rand(),rand()])
 function glow(x,y,r,color,alpha){
  if(alpha<=0)return
  ctx.globalAlpha=alpha
  const fill=ctx.createRadialGradient(x,y,0,x,y,r)
  fill.addColorStop(0,color);fill.addColorStop(1,color+'00')
  ctx.fillStyle=fill;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 function spark(x,y,s,color,alpha){
  if(alpha<.01)return
  ctx.globalAlpha=alpha;ctx.fillStyle=color
  ctx.fillRect(x-s,y-s*.16,s*2,s*.32)
  ctx.fillRect(x-s*.16,y-s,s*.32,s*2)
  ctx.fillRect(x-s*.4,y-s*.4,s*.8,s*.8)
 }
 function ring(x,y,width,p,color){
  ctx.lineWidth=1.7*u;ctx.strokeStyle=color;ctx.globalAlpha=.8*(1-p)
  ctx.beginPath();ctx.ellipse(x*w,y*h,width*w*(.3+.7*p),width*w*(.04+.09*p),0,0,tau);ctx.stroke()
 }
 function battle(t,m){
  const ax=(m?.482:.485)*w,ay=(m?.615:.578)*h,bx=(m?.67:.673)*w,by=(m?.625:.6)*h
  const cycle=(t/2.4+.38)%1,charge=Math.sin(Math.min(1,cycle*2.4)*PI)
  glow(ax,ay,(31+72*charge)*u,'#ffb21e',.45+charge*.4)
  if(cycle>.28&&cycle<.45){
   const p=(cycle-.28)/.17
   for(let j=0;j<10;j++){
    const k=Math.max(0,p-j*.019)
    glow(ax+(bx-ax)*k,ay+(by-ay)*k,(17-j)*u,'#fff29e',.88-j*.08)
   }
  }
  const a=(cycle-.45)/.39
  if(a>0&&a<1){
   glow(bx,by,(55+62*a)*u,'#ffbd3d',.84*(1-a))
   points.slice(0,19).forEach(([r,b,c])=>{
    const d=(38+100*b)*u*Math.sqrt(a)
    spark(bx+cos(r*tau)*d,by+sin(r*tau)*d+u*30*a*a,u*(2+7*c),'#fff3a5',1-a)
   })
  }
  const d=(cycle-.84)/.16
  if(d>0&&d<1){
   glow(bx,by,(30+42*d)*u,'#a9e26a',.38*(1-d))
   points.slice(0,13).forEach(([r,b,c])=>{
    const dd=(46+52*b)*u*d
    spark(bx+cos(r*tau)*dd,by+sin(r*tau)*dd-u*62*d*d,u*(2+3*c),'#cdf395',.95*(1-d))
   })
  }
  points.slice(0,34).forEach(([x,y,s,o])=>{
   const p=(t*(.05+.07*s)+o)%1
   spark(w*x+14*u*sin(t+s*25),h*(.37+.4*y)-p*74*u,(2+s*3)*u,'#ffeb85',sin(p*PI)**2)
  })
 }
 function spring(t,m){
  const x=m?.48:.45,y=m?.674:.787
  for(let i=0;i<3;i++)ring(x,y,m?.15:.087,(t*.29+i/3)%1,'#dbffff')
  for(let i=0;i<12;i++){
   const p=(t*.155+i/12)%1
   const sx=(m?.55:.5)+.28*points[i][1]
   glow(w*sx+sin(t+i)*12*u,h*(y-.025-p*.16),(30+45*p)*u,'#e2faff',.14*sin(PI*p))
  }
  points.slice(0,14).forEach(([x,y,s,o])=>{
   const p=(o+t*.18)%1
   spark(w*((m?.56:.52)+x*(m?.3:.17)),h*((m?.62:.63)-p*.23),u*(3+s*6),'#ffde7b',.92*sin(p*PI)**2)
  })
  points.slice(0,8).forEach(([x,y,s,o])=>{
   const p=(o+t*.05)%1
   ctx.globalAlpha=.7*sin(PI*p);ctx.fillStyle='#ffd4ee'
   ctx.beginPath();ctx.ellipse(w*x+u*44*sin(t*.7+y*30),p*h*.87,6*u,3*u,t*.9+o*12,0,tau);ctx.fill()
  })
 }
 function ocean(t,m){
  points.forEach(([x,y,s,o])=>{
   const a=Math.max(0,sin(o*34+t*(1+s)))**6
   spark(w*x,h*y*.4,u*(1.8+4*s),'#caeeff',.9*a)
   if(y>.44){
    ctx.globalAlpha=.7*a;ctx.fillStyle='#caffff';ctx.fillRect((.51+.5*x)*w,(.58+.34*s)*h,12*u,1.8*u)
   }
  })
  const p=t%9
  if(p<1.4){
   const x=w*(.9-.56*p),y=h*(.019+.26*p)
   const g=ctx.createLinearGradient(x,y,x+w*.13,y-h*.06)
   g.addColorStop(0,'#ffdf89');g.addColorStop(1,'#ffdf8900')
   ctx.globalAlpha=sin(PI*p/1.4);ctx.strokeStyle=g;ctx.lineWidth=2*u
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w*.13,y-h*.06);ctx.stroke()
   spark(x,y,7*u,'#fff7cc',sin(PI*p/1.4))
  }
  for(let i=0;i<2;i++){
   ring(m?.69:.677,m?.666:.736,m?.095:.055,(t*.4+i*.5)%1,'#ffe3b4')
   ring(m?.82:.82,m?.657:.72,m?.14:.09,(t*.58+i*.5)%1,'#a0ffff')
  }
  const q=(t%9-2.2)/1
  if(q>0&&q<1){
   const fx=w*(m?.82:.82),fy=h*(m?.657:.72)
   glow(fx,fy,(34+42*q)*u,'#ffd98a',.5*(1-q))
   for(let j=0;j<14;j++){
    const ang=j*2.4,dd=(42+58*q)*u*Math.sqrt(q)
    spark(fx+cos(ang)*dd,fy+sin(ang)*dd,u*(2+3*(j%4)),'#fff0b0',1-q)
   }
  }
  points.slice(0,18).forEach(([a,b,s,o])=>{
   const p=(o+t*.62)%1
   spark(.82*w+u*(a-.5)*205*p,(m?.657:.72)*h-u*(55+90*b)*4*p*(1-p),u*(2+s*4),'#adffff',1-p)
  })
 }
 function loop(now){
  frame=requestAnimationFrame(loop)
  if(now-previous<32)return
  age+=Math.min(80,now-previous)*.001;previous=now
  ctx.clearRect(0,0,w,h)
  ctx.globalCompositeOperation='lighter'
  ;[battle,spring,ocean][mode](age,tall.matches)
 }
 function schedule(){
  cancelAnimationFrame(frame)
  if(still||reduced.matches||sprites)ctx.clearRect(0,0,w,h)
  else if(running&&!document.hidden){previous=performance.now();frame=requestAnimationFrame(loop)}
 }
 new ResizeObserver(()=>{
  const scale=Math.min(1.6,devicePixelRatio,2100/Math.max(1,canvas.clientWidth))
  w=canvas.width=Math.max(1,canvas.clientWidth*scale);h=canvas.height=Math.max(1,canvas.clientHeight*scale)
  u=w/(tall.matches?910:1672);schedule()
 }).observe(canvas)
 document.addEventListener('visibilitychange',schedule)
 reduced.addEventListener('change',schedule)
 const sync=state=>{
  if(mode!==state.mode){mode=state.mode;age=0;ctx.clearRect(0,0,w,h)}
  running=!!state.start;still=state.still;sprites=state.sprites;schedule()
 }
 return sync
})()
