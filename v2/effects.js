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
  const st=story.state,p=st.p
  points.slice(0,34).forEach(([x,y,s,o])=>{
   const q=(t*(.05+.07*s)+o)%1
   spark(w*x+14*u*sin(t+s*25),h*(.37+.4*y)-q*74*u,(2+s*3)*u,'#ffeb85',sin(q*PI)**2)
  })
  if(st.beat==='charge'){
   glow(ax,ay,(10+34*p)*u,'#ffb21e',.3+.3*p)
   for(let j=0;j<9;j++){
    const a=j/9*tau+t*.6,d=(92*(1-p)+16)*u
    spark(ax+cos(a)*d,ay+sin(a)*d*.7,u*(1.4+j*.12),'#fff29e',.7*p)
   }
  }else if(st.beat==='fire'){
   for(let j=0;j<7;j++){
    const q=Math.max(0,p-j*.05)
    glow(ax+(bx-ax)*q,ay+(by-ay)*q,(15-j)*u,'#fff29e',.8-j*.09)
   }
   spark(ax+(bx-ax)*p,ay+(by-ay)*p,u*4.5,'#fffbe0',1)
  }else if(st.beat==='hit'){
   glow(bx,by,(30+24*p)*u,'#ffbd3d',.8*(1-p*.5))
   points.slice(0,18).forEach(([r,b,c])=>{
    const d=(26+96*b)*u*Math.sqrt(Math.max(0,p))
    spark(bx+cos(r*tau)*d,by+sin(r*tau)*d+u*26*p*p,u*(2+7*c),'#fff3a5',1-p)
   })
  }else if(st.beat==='kill'){
   glow(bx,by,(30+26*p)*u,'#fff3c0',Math.pow(1-p,2)*.55)
   ring(bx/w,by/h,.1,p,'#ffe9a8')
   points.slice(0,26).forEach(([r,b,c])=>{
    const d=(18+150*b)*u*p
    spark(bx+cos(r*tau)*d,by+sin(r*tau)*d+u*42*p*p,u*(2+6*c),'#fff3a5',(1-p)*.9)
   })
  }else if(st.beat==='revive'){
   glow(bx,by,(22+14*p)*u,'#cfefff',(1-p)*.5)
   points.slice(0,15).forEach(([r,b,c])=>{
    const d=(130-95*p)*u
    spark(bx+cos(r*tau)*d,by+sin(r*tau)*d,u*(2+4*c),'#e6f8ff',(1-p)*.85)
   })
  }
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
  if(story.state.beat==='rest'){
   const p=story.state.p
   ctx.globalAlpha=.45+.55*sin(p*PI*2);ctx.fillStyle='#e8f7ff';ctx.textAlign='center'
   ctx.font=u*30+'px serif'
   ctx.fillText('Z',w*(m?.5:.4),h*(m?.42:.4)-p*h*.05)
  }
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
  points.slice(0,18).forEach(([a,b,s,o])=>{
   const q=(o+t*.62)%1
   spark(.82*w+u*(a-.5)*205*q,(m?.657:.72)*h-u*(55+90*b)*4*q*(1-q),u*(2+s*4),'#adffff',1-q)
  })
  const st=story.state,k=st.p,bx=m?.69:.677,by=m?.666:.736
  if(st.beat==='cast'){
   glow(w*bx,h*(by-(1-k)*.15),u*13,'#ff8a76',.85)
   if(k>.78)ring(bx,by,.05,(k-.78)/.22,'#a0ffff')
  }else if(st.beat==='bite'){
   glow(w*bx,h*by,(12+16*k)*u,'#ff8a76',.9*(1-k))
   ring(bx,by,.075,k,'#ffb4a0')
   ring(bx,by,.115,k,'#a0ffff')
  }else if(st.beat==='reel'){
   for(let j=0;j<9;j++){
    const q=Math.max(0,k-j*.05)
    glow(w*bx+sin(j*2.4)*10*u,h*by-q*h*.22,(16-j)*u,'#cdf6ff',.8-j*.08)
   }
  }else if(st.beat==='catch'){
   glow(w*bx,h*by,(50+40*k)*u,'#fff0c0',(1-k)*.8)
   points.slice(0,22).forEach(([r,b,c])=>{
    const d=(20+130*b)*u*k
    spark(w*bx+cos(r*tau)*d,h*by+sin(r*tau)*d-u*50*k*k,u*(2+5*c),'#ffe9a8',(1-k)*.9)
   })
  }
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
 return state=>{
  if(mode!==state.mode){mode=state.mode;age=0;ctx.clearRect(0,0,w,h)}
  running=!!state.start;still=state.still;sprites=state.sprites;schedule()
 }
})()
