// The renderer reads the current scene and celebrates ledger events. It owns no timer or rewards.
const motion = (() => {
  const canvas = document.querySelector('#actors')
  const ctx = canvas.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const portrait = matchMedia('(max-aspect-ratio: 4/5)')
  const assets = new Map([...document.querySelectorAll('img[id^="sprite-"]')]
    .map(image => [image.id.slice(7), image]))
  const round = Math.round
  const pi = Math.PI
  let mode = 0, running = false, still = false, visible = false
  let started = 0, award = null, animation = 0, lastPaint = -100
  let width, height, floor

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const scale = Math.min(w / 162, h / 223)
    canvas.width = width = round(w / scale)
    canvas.height = height = round(h / scale)
    ctx.imageSmoothingEnabled = false
    floor = height * (portrait.matches ? .61 : .65)
    schedule()
  }

  function sprite(id, x, y, scale = 1) {
    const img = assets.get(id)
    if (!img?.naturalWidth) return
    ctx.drawImage(img, round(x), round(y), round(img.naturalWidth * scale), round(img.naturalHeight * scale))
  }
  function block(x,y,w,h,color) {
    ctx.fillStyle = color
    ctx.fillRect(round(x), round(y), w, h)
  }
  function spark(x,y,r,color) {
    block(x-r,y,2*r+1,1,color)
    block(x,y-r,1,2*r+1,color)
    block(x,y,1,1,'#fffbe6')
  }
  function shadow(x,y,r) {
    ctx.fillStyle = '#0b0c258c'
    ctx.beginPath()
    ctx.ellipse(round(x), round(y), r, 2.4, 0, 0, 2*pi)
    ctx.fill()
  }
  function glow(x,y,r,color) {
    const aura=ctx.createRadialGradient(x,y,0,x,y,r)
    aura.addColorStop(0,color)
    aura.addColorStop(1,'transparent')
    ctx.fillStyle=aura
    ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  function particles(t) {
    const color = ['#daff84','#ffd587','#fff6bf'][mode]
    for (let i=0; i<width/8; i++) {
      const rate = 1.8 + (i%7)*.33
      const x = (i*57.4 + Math.sin(t*.74+i)*3 + width)%width
      const y = floor - ((i*63.1 + t*rate) % (floor*.9))
      const pulse = Math.sin(i*28+t*1.6)
      if (pulse<-.32 || y < height*.335) continue
      ctx.globalAlpha = .45+pulse*.5
      if (i%6===0 && pulse>.74) spark(x,y,1,color)
      else block(x,y,1,1,color)
    }
    ctx.globalAlpha = 1
  }
  function burst(x,y,progress,color) {
    for(let i=0; i<13; i++) {
      const a=i*2*pi/13
      const r=progress*(17+i%4*3)
      spark(x+Math.cos(a)*r,y+Math.sin(a)*r+9*progress*progress,progress<.45?1:0,color)
    }
  }
  function battle(t,x,elapsed) {
    const enemy = width/2 + Math.min(width*.215,height*.229)
    const rewarded = award?.kind==='kill'
    const phase = rewarded ? elapsed : running ? (t+1.9)%5.2 : 5
    const casting=phase<.82
    const impact=phase-.82
    const up = Math.sin(t*4)>0
    const pose=casting?'cast':t%4.5>4.32?'wink':up?'up':'idle'
    const tipX=x+(casting?17:21), tipY=floor-(casting?37:up?30:29)
    const hit=impact>=0 && impact<.42
    const gone=rewarded && impact>=0 && impact<.96
    const jump=t%2.6
    const jumping=jump>.38 && jump<.86
    const lift=jumping?8*Math.sin(pi*(jump-.38)/.48):0
    const bounce=hit||(jump>.18 && jump<.38)||(jump>.86&&jump<1.01)
    const frame=bounce?1:jumping?2:0
    canvas.dataset.clip=phase<1.24?'attack':'idle'
    shadow(x,floor,16)
    sprite('mage-'+pose,x-21,floor-46)
    if (!gone) {
      shadow(enemy,floor,16-lift*.4)
      const recoil=hit?Math.sin(impact*7.5)*4:0
      sprite('slime-'+(rewarded&&award.value&&impact<0?1:0)+'-'+frame,
        enemy-18+recoil, floor-31-lift)
    }
    glow(tipX,tipY,casting?14:7,'#ffb4384d')
    if (t%2.8<.5) spark(tipX+7,tipY-6,1,'#ffec6e')
    if (phase<.35) {
      for(let i=0;i<4;i++){
        const a=i*pi/2+phase*6
        spark(tipX+Math.cos(a)*(11-26*phase),tipY+Math.sin(a)*(11-26*phase),1,'#fff8b6')
      }
    } else if (phase<.82) {
      for(let j=6;j>=0;j--){
        const p=Math.max(0,(phase-.35)/.47-j*.035)
        const px=tipX+(enemy-tipX)*p
        const py=tipY+(floor-14-lift-tipY)*p-9*Math.sin(p*pi)
        if (!j) glow(px,py,12,'#ffc23788')
        spark(px,py,j?1:4,j?'#ffb637':'#fffba0')
      }
    } else if (hit||gone) burst(enemy,floor-14-lift,impact / (gone ? .96 : .42),gone?'#ffec69':'#ecfff7')
  }
  function rest(t,x) {
    canvas.dataset.clip='rest'
    shadow(x,floor,16)
    sprite('mage-sleep',x-21,floor-46)
    const fireX = width/2 + Math.max(width, height * (portrait.matches ? 480/1040 : 16/9)) * .2
    const fireY = floor - height * (portrait.matches ? .06 : .105)
    glow(fireX,fireY,21+Math.sin(t*7)*2,'#ffb32a44')
    for(let i=0;i<9;i++){
      const drift=(t*.36+i*.13)%1
      ctx.globalAlpha=1-drift
      block(fireX+Math.sin(i*42+t*2)*6,fireY-26*drift,1,1,'#ffdb68')
    }
    ctx.globalAlpha=1
    if (!running || still || reduced.matches) return
    const p=t%3/3
    ctx.globalAlpha=Math.min(1,p*6,(1-p)*4)
    sprite(t%6<3?'heart':'bolt',x+6+2*Math.sin(p*pi*2),floor-36-p*20,.56)
    spark(x+20,floor-30-p*20,1,'#ffe899')
    ctx.globalAlpha=1
  }
  function rod(x,y,endX,endY,weight,color) {
    const dx=endX-x, dy=endY-y
    const n=Math.max(Math.abs(dx),Math.abs(dy))
    for (let i=0; i<=n; i++)block(x+dx*i/n,y+dy*i/n,weight,weight,color)
  }
  function fish(t,x,elapsed) {
    const catchFish=award?.kind==='catch'
    canvas.dataset.clip=catchFish?'catch':'fishing'
    const p=catchFish?Math.min(elapsed/1.35,1):0
    const pull=Math.sin(p*pi)
    const bob=Math.sin(t*3)*(running?1.4:.5)
    const tip=x+47-pull*12, high=floor-33+Math.sin(t*2)-pull*15
    const hook=x+54+Math.sin(t*1.6)-pull*16, water=floor+3+bob-35*pull
    shadow(x,floor,15)
    rod(tip+1,high,hook,water,1,'#fff4d8')
    rod(x+10,floor-5,tip,high,3,'#29132b')
    rod(x+11,floor-5,tip+1,high+1,1,'#ffbc5c')
    sprite('mage-angler',x-21,floor-46)
    if (catchFish && p<1) {
      sprite(award.value||'fish-01',hook-15,water-5,.9)
    } else {
      block(hook-6,water+2,15,1,'#ffedcf')
      block(hook-2,water-2,5,4,'#592443')
      block(hook-1,water-2,3,2,'#fb4843')
      block(hook-1,water,3,1,'#fff6c1')
      if (t%3<1)block(hook+8,water+4,4,1,'#ffeab7')
    }
  }
  function draw(now) {
    const frozen=still || reduced.matches
    const t=frozen ? 0 : Math.max(0, now-started)/1000
    if (award && (frozen||now-award.at>=1900)) award=null
    const elapsed=award ? Math.max(0, now-award.at)/1000 : 0
    ctx.clearRect(0,0,width,height)
    particles(t)
    const distance=Math.min(width*.15,height*.2)
    const x=mode===0?width/2-distance:mode===1?width*.475:width/2-Math.min(width*.14,35)
    const catX=x-(mode===1?30:34)
    shadow(catX,floor+1,10)
    const catPose=mode===1?2:Math.floor(t*2)%2
    sprite('cat-'+catPose,catX-14,floor-22)
    if(mode===0)battle(t,x,elapsed)
    if(mode===1)rest(t,x)
    if(mode===2)fish(t,x,elapsed)
  }
  function frame(now) {
    animation=0
    if (!visible || !width || !height || document.hidden) return
    if(now-lastPaint>=1000/24 || still || reduced.matches){
      draw(now)
      lastPaint=now
    }
    if (!still && !reduced.matches) schedule()
  }
  function schedule() {
    if (!animation && visible && !document.hidden) animation=requestAnimationFrame(frame)
  }
  function sync(s) {
    visible=s.sprites
    still=s.still
    if (mode!==s.mode || running!==!!s.start) {
      award=null
      started=performance.now()
    }
    mode=s.mode
    running=!!s.start
    if (!visible) return
    resize()
    draw(performance.now())
  }
  function play(kind,value) {
    if (!visible || still || reduced.matches) return
    if ((kind==='kill'&&mode===0)||(kind==='catch'&&mode===2)) award={kind,value,at:performance.now()}
  }
  addEventListener('resize',resize)
  addEventListener('pageshow',resize)
  document.addEventListener('visibilitychange',schedule)
  reduced.addEventListener('change',schedule)
  for(const image of assets.values()) image.addEventListener('load',schedule)
  return {sync,play}
})()
