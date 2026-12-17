// Poses for the layered sprite stage. Every story beat becomes a short pose, slide or burst.
const stage=(()=>{
 const S=[...document.querySelectorAll('.scene')]
 const E=[
  {mage:S[0].querySelector('.mage'),cat:S[0].querySelector('.cat'),mob:S[0].querySelector('.monster'),mini:S[0].querySelector('.monster.mini'),shot:S[0].querySelector('.shot')},
  {bath:S[1].querySelector('.bath'),pool:S[1].querySelector('.pool')},
  {angler:S[2].querySelector('.angler'),cat:S[2].querySelector('.cat'),bob:S[2].querySelector('.float'),fish:S[2].querySelector('.fish')}
 ]
 const pose=(n,c)=>{if(n)n.style.transform=c}
 const fade=(n,v)=>{if(n)n.style.opacity=v}
 const play=(n,v)=>{if(n)n.style.animationPlayState=v}
 const spot=(n,scene)=>{const a=n.getBoundingClientRect(),b=scene.getBoundingClientRect();return[100*(a.left+a.width/2-b.left)/b.width,100*(a.top+a.height/2-b.top)/b.height]}
 function burst(scene,cx,cy,n,color,spread){
  if(document.body.classList.contains('still'))return
  for(let i=0;i<n;i++){
   const a=Math.random()*Math.PI*2,d=(4+Math.random()*9)*spread
   const p=document.createElement('i')
   p.className='px'
   p.style.cssText='left:'+cx+'%;top:'+cy+'%;background:'+color
   scene.append(p)
   p.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+Math.cos(a)*d+'cqw,'+(Math.sin(a)*d-3)+'cqw) scale(.2)',opacity:0}],{duration:550+Math.random()*520,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=()=>p.remove()
  }
 }
 function reset(){
  for(const group of E)for(const key in group){
   const n=group[key]
   if(!n||!n.style)continue
   n.style.transform='';n.style.opacity='';n.style.left='';n.style.top='';n.style.animationPlayState=''
  }
 }
 let lastMode=-1,lastBeat=''
 return {
  frame:st=>{
   if(st.mode!==lastMode){reset();lastMode=st.mode;lastBeat=''}
   const p=st.p,beat=st.beat
   if(beat!==lastBeat){
    lastBeat=beat
    if(beat==='kill'){const m=spot(E[0].mob,S[0]);burst(S[0],m[0],m[1],14,'#ffe9a8',1)}
    if(beat==='cast'){const b=spot(E[2].bob,S[2]);burst(S[2],b[0],b[1],10,'#bff4ff',.7)}
    if(beat==='bite'){const b=spot(E[2].bob,S[2]);burst(S[2],b[0],b[1],8,'#ffd0b0',.6)}
    if(beat==='catch'){const b=spot(E[2].bob,S[2]);burst(S[2],b[0],b[1],16,'#ffe9a8',1.2)}
    if(beat==='rest'){const b=spot(E[1].bath,S[1]);zzz(S[1],b[0]-7,b[1]-9)}
   }
   if(st.mode===0){
    const{mage,mob,shot}=E[0]
    if(beat==='charge'){
     pose(mage,'translate('+(-3*p)+'%,'+(2*p)+'%) rotate('+(-8*p)+'deg)')
     shot.style.left='44%';shot.style.top='50%';pose(shot,'scale('+(0.6+0.8*p)+')');fade(shot,0.35+0.65*p)
     pose(mob,'');fade(mob,1)
    }else if(beat==='fire'){
     const s=Math.sin(p*Math.PI)
     pose(mage,'translate('+(9*s)+'%,'+(-3*s)+'%) rotate('+(7*s)+'deg)')
     shot.style.left=(44+20*p)+'%';shot.style.top='50%';pose(shot,'scale(1.25)');fade(shot,1)
     pose(mob,'');fade(mob,1)
    }else if(beat==='hit'){
     pose(mage,'translate(-3%,0) rotate(-4deg)')
     pose(mob,'translate('+(7*Math.sin(p*Math.PI*3))+'%,0)');fade(mob,1);fade(shot,0)
    }else if(beat==='kill'){
     pose(mage,'translate(4%,-2%) rotate(5deg)')
     pose(mob,'scale('+(1-0.7*p)+') translateY('+(5*p)+'%)');fade(mob,1-p*.92);fade(shot,0)
    }else if(beat==='revive'){
     pose(mage,'')
     pose(mob,'scale('+(0.35+0.65*p)+') translateY('+(6-6*p)+'%)');fade(mob,p)
    }else{
     pose(mage,'');pose(mob,'');fade(mob,1);fade(shot,0)
    }
   }else if(st.mode===1){
    const{bath}=E[1]
    if(beat==='rest')pose(bath,'scale('+(1+.014*Math.sin(p*Math.PI*4))+')')
    else if(beat==='wake')pose(bath,'scaleY(1.04) translateY(-1%)')
    else pose(bath,'')
   }else if(st.mode===2){
    const{angler,bob,fish}=E[2]
    if(beat==='cast'){
     bob.style.top=(58+17*p)+'%';pose(bob,'scale('+(1-.25*p)+')');pose(fish,'');play(fish,'running');fade(fish,1)
    }else if(beat==='wait'){
     bob.style.top='75%';pose(bob,'translateY('+(2*Math.sin(st.t*4))+'%)');pose(fish,'');play(fish,'running');fade(fish,1)
    }else if(beat==='bite'){
     bob.style.top='75%';pose(bob,'translateY('+(13*Math.sin(p*Math.PI))+'%)');pose(fish,'translate(-4%,-10%)');play(fish,'paused')
    }else if(beat==='reel'){
     const k=p
     pose(bob,'translateY('+(-26*k)+'%) rotate('+(-10*k)+'deg)')
     pose(fish,'translate('+(-45*k)+'%,'+(-170*k)+'%) rotate('+(-18*k)+'deg)')
     play(fish,'paused')
    }else if(beat==='catch'){
     pose(bob,'translateY(-26%) rotate(-10deg)')
     pose(fish,'translate(-45%,-170%) rotate(-18deg)');fade(fish,1-p)
    }else{
     bob.style.top='75%';pose(bob,'');pose(fish,'');play(fish,'running');fade(fish,1)
    }
    pose(angler,beat==='reel'||beat==='catch'?'translate(-4%,-3%) rotate(-5deg)':'')
   }
  }
 }
 function zzz(scene,x,y){
  for(let i=0;i<3;i++){
   const z=document.createElement('b')
   z.className='zzz'
   z.style.cssText='left:'+x+'%;top:'+y+'%'
   z.textContent='Z'
   scene.append(z)
   z.animate([{transform:'translate(0,0) scale(.7)',opacity:0},{transform:'translate('+(8+i*3)+'cqw,-'+(14+i*5)+'cqw) scale(1)',opacity:1},{transform:'translate('+(14+i*4)+'cqw,-'+(24+i*6)+'cqw) scale(1.15)',opacity:0}],{duration:2200,delay:i*520,easing:'ease-out'}).onfinish=()=>z.remove()
  }
 }
})()
