// Check both visual preferences in a throwaway browser profile.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const start=Date.parse('2026-12-19T12:00:00Z')
  await p.clock.install({time:start})
  await p.clock.pauseAt(start+30000)
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../八时岛V5.html'))).href)
  const run=ms=>p.clock.runFor(ms)
  const click=selector=>p.evaluate(s=>document.querySelector(s).click(),selector)
  const equip=w=>click('button[data-weapon='+w+']')
  const clip=()=>p.evaluate(()=>document.querySelector('#actors').dataset.clip)
  const status=()=>p.evaluate(()=>[document.querySelector('#actors').dataset.equipped,document.querySelector('button[data-weapon][aria-pressed=true]').dataset.weapon])
  const snapshot=()=>p.evaluate(()=>[JSON.stringify(state),localStorage.getItem(key)])
  const shown=()=>p.locator('button[data-weapon]:visible').count()
  await run(100)
  assert.deepEqual(await status(),['wand','wand'])
  const old=await snapshot()
  for(const w of ['sword','wand','sword']){
    await equip(w)
    assert.deepEqual(await status(),[w,w])
    await run(565)
    assert.equal(await clip(),'attack')
    await run(900)
    assert.equal(await clip(),'idle')
    assert.deepEqual(await snapshot(),old)
  }
  await p.reload()
  await run(200)
  assert.deepEqual(await status(),['sword','sword'])
  console.log('PASS both attacks return to idle, no save writes or rewards, choice persists')
  await click('#toggle')
  await run(250)
  const timeline=await p.evaluate(()=>[state.start,state.elapsed,state.growth.kills,state.log.length])
  assert.ok(timeline[0])
  for(const w of ['wand','sword','wand','sword']){await equip(w);await run(130)}
  await run(5300)
  assert.equal(await clip(),'attack')
  await run(1200)
  assert.equal(await clip(),'idle')
  assert.deepEqual(await p.evaluate(()=>[state.start,state.elapsed,state.growth.kills,state.log.length]),timeline)
  await click('#toggle')
  await run(100)
  for(const i of [2,3,1]){
    await click('nav button:nth-child('+i+')')
    await run(180)
    assert.equal(await shown(),i===1?2:0)
    assert.equal(await clip(),['idle','rest','fishing'][i-1])
  }
  console.log('PASS live switching, automatic melee, pause and scene changes')
  await p.emulateMedia({reducedMotion:'reduce'})
  await equip('wand')
  await run(300)
  assert.equal(await clip(),'idle')
  await p.evaluate(()=>motion.sync({...state,sprites:false}))
  await p.evaluate(()=>document.body.classList.remove('sprites'))
  assert.equal(await shown(),0)
  await p.evaluate(()=>sync())
  for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[667,375],[844,390],[768,1024],[1280,800],[1920,1080]]){
    await p.setViewportSize({width,height})
    // The browser dispatches resize on a real frame, independently of p.clock.
    await p.waitForFunction(()=>document.querySelector("#actors").clientWidth>=innerWidth,null,{timeout:3000})
    await run(120)
    assert(await p.evaluate(()=>{
      const [a,t,b]=[...document.querySelectorAll('.actions [data-weapon],#toggle')].map(el=>el.getBoundingClientRect())
      const nav=document.querySelector('nav').getBoundingClientRect()
      const actor=document.querySelector('#actors')
      return a.left>=0&&a.right<t.left&&t.right<b.left&&b.right<=innerWidth+1&&
        Math.max(a.bottom,t.bottom,b.bottom)<nav.top&&Math.abs(t.left+t.right-innerWidth)<2&&
        getComputedStyle(actor).backgroundColor==='rgba(0, 0, 0, 0)'&&actor.clientWidth>=innerWidth
    }),width+'x'+height)
  }
  await p.evaluate(()=>setConflict(true))
  assert.equal(await p.locator('button[data-weapon]:disabled').count(),2)
  assert.deepEqual(errors,[])
  console.log('PASS reduced motion, hidden sprites, 9 layouts, read-only tabs, transparent actor layer')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
