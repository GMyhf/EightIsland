// Native pixel weapon art. Grip, blade and projectiles all use stage coordinates.
function createArsenal({block,glow,spark,sprite,shadow,burst}) {
  const ink='#190f2a', gold='#ffb630', white='#fffce6', ice='#80f3ff'
  const {min,max,round,sin,cos,PI}=Math
  const clamp=x=>min(1,max(0,x))
  const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
  const dot=(x,y,c)=>block(x,y,1,1,c)
  function gem(x,y,r,c) {
    for(let j=-r;j<=r;j++){
      const half=r-Math.abs(j)
      block(x-half,y+j,half*2+1,1,c)
    }
  }
  function line(x,y,X,Y,r,c) {
    const n=max(1,Math.ceil(Math.hypot(X-x,Y-y)))
    for(let i=0;i<=n;i++)gem(x+(X-x)*i/n,y+(Y-y)*i/n,r,c)
  }
  function arm(x,y,hx,hy) {
    line(x+5,y-10,hx,hy,3,ink)
    line(x+5,y-10,hx,hy,2,'#187883')
    line(x+5,y-11,hx,hy-1,1,'#50d7ba')
  }
  function fist(x,y) {
    block(x-3,y-2,6,5,ink)
    block(x-2,y-1,4,3,'#ff9459')
    block(x-2,y-1,3,2,'#ffe0ad')
    dot(x+1,y-1,white)
  }
  const starArt=[
    '......l......',
    '.....lyl.....',
    '.....lyy.....',
    '....lyyyg....',
    'llllwwyyygggg',
    '.lywwwwyyyyg.',
    '..gywrwyygo..',
    '...grprygo...',
    '...gyrgygo...',
    '...gyggggo...',
    '..gggo.oggo..',
    '..go.....oo..'
  ]
  const palette={l:'#fffb96',w:white,y:'#ffdc43',g:'#ff9424',o:'#be4823',p:'#fff6d4',r:'#f63254'}
  function star(x,y) {
    for(const outline of [true,false])starArt.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(row[i]!=='.'){
        gem(x+i-6,y+j-6,outline?1:0,outline?ink:palette[row[i]])
      }
    })
  }
  function caster(x,y,t,p,pose,enemy,targetY) {
    const charge=ease(p/.38), release=ease((p-.38)/.11), back=ease((p-.84)/.34)
    const held=charge-back, thrust=release-back
    const breath=pose==='up'&&held<.4?1:0
    const hx=x+11+round(held+thrust*3), hy=y-10-breath-round(held*5-thrust*4)
    const tx=hx+round(6-3*held+8*thrust), ty=hy-round(14+held-thrust*6)
    shadow(x,y,11)
    sprite('mage-'+(held>.4?'cast':pose),x-16,y-34)
    arm(x,y,hx,hy)
    const bx=hx-round((tx-hx)*.38), by=hy+round((hy-ty)*.38)
    line(bx,by,tx,ty,2,ink)
    line(bx,by,tx,ty,1,'#a54139')
    line(bx,by,tx,ty,0,gold)
    gem(bx,by,1,gold)
    const collarX=round(tx+(hx-tx)*.47), collarY=round(ty+(hy-ty)*.47)
    gem(collarX,collarY,3,ink)
    gem(collarX,collarY,2,gold)
    gem(collarX,collarY,1,'#21c5ce')
    dot(collarX,collarY,white)
    fist(hx,hy)
    glow(tx,ty,11+held*7,p<.47?'#ffcd3299':'#ffa4276b')
    star(tx,ty)
    if (t%2.4<.28)spark(tx+4,ty-5,1,white)
    if (p<.47) {
      for(let i=0;i<5;i++){
        const a=i*PI*.4+p*5,r=16-12*charge
        spark(tx+cos(a)*r,ty+sin(a)*r,i%2,white)
      }
      if(p>.2)spark(tx,ty,round(charge*3),white)
    } else if(p<.86){
      for(let j=7;j>=0;j--){
        const u=clamp((p-.47)/.39-j*.042)
        const px=tx+(enemy-tx)*u,py=ty+(targetY-ty)*u-6*sin(PI*u)
        if(j)gem(px,py,j<4?2:1,j<4?'#ffcd42':'#ff783d')
        else{
          glow(px,py,13,'#ff9d34bb')
          gem(px,py,4,'#ff9031')
          gem(px,py,3,'#fff078')
          spark(px,py,5,white)
        }
      }
    }
  }
  // Rasterize the sword in the grip's coordinate frame. No image resampling.
  function sword(x,y,angle,t) {
    const dx=cos(angle),dy=sin(angle)
    const at=(u,v)=>[x+u*dx-v*dy,y+u*dy+v*dx]
    const tip=at(24,0)
    const shine=6+(t%3)*17
    for(let j=min(-8,round(24*dy)-5);j<=max(8,round(24*dy)+5);j++){
      for(let i=min(-8,round(24*dx)-5);i<=max(8,round(24*dx)+5);i++){
        const u=i*dx+j*dy, v=j*dx-i*dy
        const r=min(2.7,(24-u)*.52)
        if(u<4||Math.abs(v)>r+1.12)continue
        let c=ink
        if(Math.abs(v)<=r)c=v<-.6||Math.abs(u-shine+v*.6)<1?'#f8ffff':v<.35?'#c1fbff':v<1.8?'#54cbff':'#3771ce'
        dot(x+i,y+j,c)
      }
    }
    for(const r of [2,1]){
      line(...at(-5,0),...at(5,0),r,r===2?ink:'#91344c')
      for(const s of [-1,1])line(...at(4,0),...at(6,s*5),r,r===2?ink:gold)
    }
    for(const s of [-1,1])line(...at(5,s*2),...at(7,s*5),0,'#fff090')
    for(const u of [9,12,15])dot(...at(u,0),'#3781db')
    gem(...at(-5,0),1,gold)
    gem(...at(5,0),3,ink)
    gem(...at(5,0),2,'#e7274a')
    gem(...at(5,0),1,'#ff7452')
    dot(...at(5,-1),white)
    if(t%3<.35)spark(...tip,1,white)
    fist(x,y)
  }
  function trail(x,y,angle,p) {
    const fade=clamp((p-.57)/.16)
    const span=(angle+1.55)*(1-fade)
    for(let j=0;j<66;j++){
      const f=j/65, a=angle-span*f, r=26+2*sin(f*PI)
      const width=round((1-f*f)*(1-fade)*6)
      for(let k=0;k<=width;k++){
        const dist=r-k
        dot(x+dist*cos(a),y+dist*sin(a),k===0?'#4976fa':k<=2?ice:k===3?white:'#43bbff')
      }
    }
    for(let j=0;j<7;j++){
      const a=angle-span*(j+1)/8,r=30+j%3
      dot(x+r*cos(a),y+r*sin(a),ice)
    }
  }
  function fighter(x,y,t,p,pose,enemy){
    const prep=ease(p/.28),dash=ease((p-.27)/.24),cut=ease((p-.39)/.22)
    const retreat=ease((p-.78)/.46)
    const active=prep-retreat, stride=dash-retreat
    const pivot=x+round(-2*(prep-dash)+(enemy-x-32)*stride)
    const air=round(3*sin(dash*PI)+4*sin(retreat*PI))
    const leg=active<.19?pose:cut>.58&&retreat<.12?'slash':dash>.15?'stride':'brace'
    shadow(pivot,y,11-air*.42)
    if(p>.31&&p<.72){
      for(let i=0;i<5;i++){
        const u=clamp((p-.31)*2.5)
        block(pivot-17-round(u*9)-i%3,y-4-i*3,max(1,round((1-u)*10)),1,i%2?ice:'#ffb68b')
      }
    }
    sprite('mage-'+leg,pivot-16,y-34-air)
    const hx=pivot+11+round(2*active+3*stride)
    const hy=y-air-10-(pose==='up'?1:0)-round(4*active-5*(cut-retreat))
    arm(pivot,y-air,hx,hy)
    const angle=-.91-.62*active+1.78*(cut-retreat)
    if(p>.4&&p<.73)trail(hx,hy,angle,p)
    sword(hx,hy,angle,t)
    if(p>.49&&p<.72){
      const f=(p-.49)/.23
      const r=round(12*sin(f*PI))
      line(enemy-r,y-10-r,enemy+r,y-10+r,1,ice)
      line(enemy-r,y-10-r,enemy+r,y-10+r,0,white)
      spark(enemy,y-10,round(6*(1-f)),white)
    }
  }
  function draw({x,y,t,phase:p,enemy,weapon,reward,elite}){
    const melee=weapon==='sword', impact=p-(melee ? .535 : .86)
    const pose=t%4.5>4.32?'wink':sin(t*4)>0?'up':'idle'
    const hit=impact>=0&&impact<.42, gone=reward&&impact>=0&&impact<.96
    const jump=t%2.6
    const jumping=jump>.38&&jump<.86
    const lift=jumping?8*sin(PI*(jump-.38)/.48)*(1-ease(p/.35)+ease((p-1)/.28)):0
    const frame=hit||(jump>.18&&jump<.38)||(jump>.86&&jump<1.01)?1:lift>.01?2:0
    if(!gone){
      const recoil=hit?sin(impact*7.5)*(melee?6:4):0
      shadow(enemy+recoil,y,11-lift*.4)
      sprite('slime-'+(elite&&impact<0?1:0)+'-'+frame,enemy-13+recoil,y-23-lift)
    }
    if(melee)fighter(x,y,t,p,pose,enemy)
    else caster(x,y,t,p,pose,enemy,y-10-lift)
    if(hit||gone)burst(enemy,y-10-lift,impact/(gone ? .96 : .42),gone?'#ffec69':melee?ice:'#fff5ac')
  }
  return {draw}
}
