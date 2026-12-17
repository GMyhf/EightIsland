// 成长系统：等级只来自真实计时；讨伐与上钩由时长账本结算，动画只读取结果。
const growth=(()=>{
 const LINES=[['专注',0,'gold'],['休养',1,'lilac'],['探索',2,'aqua']]
 const KINDS=[
  ['星辉鱼','fish-01',.16,'#8fe6ff'],
  ['虹尾鱼','fish-02',.16,'#ff9ad2'],
  ['金鳞鱼','fish-03',.16,'#ffd257'],
  ['月鳍鱼','fish-04',.16,'#cbb6ff'],
  ['青叶豚','fish-05',.12,'#8fd9a0'],
  ['焰尾锦鲤','fish-06',.12,'#ff8a4c'],
  ['星图鳐','fish-07',.09,'#8fa6ff'],
  ['云冠龙鲤','fish-08',.03,'#ffe6a0']]
 const TITLES=[[1,'初登岛'],[2,'见习岛民'],[3,'巡林者'],[4,'泉语者'],[6,'观星者'],[8,'守岛人'],[10,'潮汐编织者'],[13,'岛主']]
 const NEED=n=>30*n*(n-1)
 const KILL_STEP=25*60000, CATCH_STEP=30*60000, ELITE_LV=3, ELITE_STEP=.02, ELITE_MAX=.1
 const ACHS=[
  {id:'first',name:'第一班岗',desc:'专注累计 25 分钟',check:t=>t.min[0]>=25},
  {id:'focus3',name:'入定',desc:'专注达到 Lv.3',check:t=>t.lv[0]>=3},
  {id:'day8',name:'整日行者',desc:'单日专注满 8 小时',check:t=>t.day8},
  {id:'rest3',name:'养神',desc:'休养达到 Lv.3',check:t=>t.lv[1]>=3},
  {id:'streak3',name:'三日之约',desc:'连续 3 天留下记录',check:t=>t.streak>=3},
  {id:'streak7',name:'七日潮汐',desc:'连续 7 天留下记录',check:t=>t.streak>=7},
  {id:'fish1',name:'初次上钩',desc:'钓到第一条星海鱼',check:t=>t.catches>=1},
  {id:'fish4',name:'星海图鉴',desc:'集齐 4 种星海鱼',check:t=>t.kinds>=4},
  {id:'fish8',name:'八尾俱全',desc:'集齐 8 种星海鱼',check:t=>t.kinds>=8},
  {id:'slime10',name:'绿意肃清',desc:'讨伐 10 只史莱姆',check:t=>t.kills>=10},
  {id:'elite1',name:'叶冠初现',desc:'击败第一只精英史莱姆',check:t=>t.elite>=1},
  {id:'triple',name:'三线并进',desc:'三条修行线同时 Lv.2',check:t=>t.lv[0]>=2&&t.lv[1]>=2&&t.lv[2]>=2},
  {id:'marathon',name:'长旅',desc:'单段专注满 4 小时',check:t=>t.longest>=240},
  {id:'island5',name:'岛民册封',desc:'总等级达到 Lv.5',check:t=>t.totalLv>=5}
 ]
 let get=null,save=null,update=()=>{},lastLv=null,lastTotal=1,fishArt=null
 const blank=()=>({ach:{},fish:{},kills:0,catches:0,killGiven:0,catchGiven:0,elite:0,lastCatch:null})
 function G(){
  const s=get()
  if(!s.growth||typeof s.growth!=='object')s.growth=blank()
  const g=s.growth
  g.ach=g.ach||{};g.fish=g.fish||{}
  g.kills=g.kills||0;g.catches=g.catches||0;g.elite=g.elite||0
  if(!g.lastCatch||typeof g.lastCatch!=='object')g.lastCatch=null
  g.killGiven=Math.max(g.killGiven||0,g.kills)
  g.catchGiven=Math.max(g.catchGiven||0,g.catches)
  Object.keys(g.fish).forEach(k=>{if(typeof g.fish[k]==='number')g.fish[k]={n:g.fish[k],first:0,max:0}})
  return g
 }
 function dayKey(t){const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
 function segments(){
  const s=get(),out=[],now=Date.now()
  s.log.forEach(x=>{const b=Math.min(x[2],now);if(b>x[1])out.push([x[0],x[1],b])})
  if(s.start&&now>s.start)out.push([s.mode,s.start,now])
  return out
 }
 function modeMs(mode){
  let sum=0
  segments().forEach(([m,a,b])=>{if(m===mode)sum+=b-a})
  return sum
 }
 function dayMap(){
  const map=new Map()
  segments().forEach(([m,a,b])=>{let t=a
   while(t<b){const d=new Date(t);d.setHours(0,0,0,0);const e=new Date(d);e.setDate(e.getDate()+1)
    const stop=Math.min(b,e.getTime()),k=dayKey(t),o=map.get(k)||[0,0,0]
    o[m]+=stop-t;map.set(k,o);t=stop}})
  return map
 }
 function streak(map){
  const has=k=>{const o=map.get(k);return !!o&&o[0]+o[1]+o[2]>0}
  const now=new Date();now.setHours(0,0,0,0)
  let cur=new Date(now)
  if(!has(dayKey(cur))){cur.setDate(cur.getDate()-1);if(!has(dayKey(cur)))return 0}
  let n=0
  while(has(dayKey(cur))){n++;cur.setDate(cur.getDate()-1)}
  return n
 }
 const levelOf=m=>{let n=1;while(NEED(n+1)<=m)n++;return n}
 const rank=m=>{const n=levelOf(m);return{n,lo:NEED(n),hi:NEED(n+1),p:Math.max(0,Math.min(1,(m-NEED(n))/(NEED(n+1)-NEED(n))))}}
 function stats(){
  const map=dayMap(),min=[0,0,0]
  map.forEach(o=>o.forEach((v,i)=>min[i]+=v/60000))
  const lv=min.map(levelOf),total=min[0]+min[1]+min[2],g=G()
  let longest=0
  segments().forEach(([m,a,b])=>{if(m===0)longest=Math.max(longest,(b-a)/60000)})
  return{min,lv,total,totalLv:levelOf(total),longest,day8:[...map.values()].some(o=>o[0]>=480*60000),
   streak:streak(map),kills:g.kills,catches:g.catches,kinds:Object.keys(g.fish).length,elite:g.elite,
   killStep:KILL_STEP/60000,catchStep:CATCH_STEP/60000}
 }
 function title(lv){let name=TITLES[0][1];TITLES.forEach(t=>{if(lv>=t[0])name=t[1]});return name}
 function toast(head,desc,kind){
  const dialog=document.querySelector('dialog')
  const host=dialog&&dialog.open?dialog:document.body
  let box=document.getElementById('toasts')
  if(!box){box=document.createElement('div');box.id='toasts'}
  if(box.parentNode!==host)host.appendChild(box)
  const el=document.createElement('div')
  el.className='tt '+(kind||'')
  el.innerHTML='<b>'+head+'</b>'+(desc?'<small>'+desc+'</small>':'')
  box.appendChild(el)
  while(box.children.length>4)box.firstChild.remove()
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),600)},3000)
 }
 function drawKind(){
  let r=Math.random(),acc=0
  for(const k of KINDS){acc+=k[2];if(r<acc)return k}
  return KINDS[0]
 }
 const sizeOf=()=>Math.round((12+Math.random()*36)*10)/10
 // 精英概率每帧都要问一次，等级又只随真实时长变，缓存两秒足够。
 // 专注 Lv.3 解锁，之后每升一级多 2%，封顶 10%。
 let eliteAt=0,eliteVal=0
 function eliteChance(){
  const now=Date.now()
  if(now-eliteAt>2000){
   eliteAt=now
   const lv=stats().lv[0]
   eliteVal=lv<ELITE_LV?0:Math.min(ELITE_MAX,(lv-ELITE_LV+1)*ELITE_STEP)
  }
  return eliteVal
 }
 // 结算时掷好的骰子放在这里，动画按顺序取走，保证提示条、计数和画面是同一只怪。
 let eliteQueue=[]
 // 时长账本：专注每 25 分钟一次讨伐，自由每 30 分钟一次上钩，余数留到下次。
 function settle(){
  const g=G()
  let t=stats()
  const out={kills:0,catches:0,species:[],levels:0}
  const earnedK=Math.floor(modeMs(0)/KILL_STEP),earnedC=Math.floor(modeMs(2)/CATCH_STEP)
  const pendingK=Math.max(0,earnedK-g.killGiven),pendingC=Math.max(0,earnedC-g.catchGiven)
  const snap=JSON.stringify([g.killGiven,g.catchGiven,g.kills,g.catches,g.elite,g.fish,g.lastCatch,g.ach])
  const notes=[]
  const rolls=[]
  if(pendingK>0){
   g.killGiven+=pendingK;g.kills+=pendingK
   let el=0
   for(let i=0;i<pendingK;i++){const isEl=Math.random()<eliteChance();rolls.push(isEl);if(isEl)el++}
   g.elite+=el
   out.kills=pendingK
   notes.push(()=>toast(pendingK===1?'讨伐史莱姆':'累计讨伐 '+pendingK+' 只史莱姆',
    pendingK===1?(el?'叶冠史莱姆被驱散':'绿意被驱散'):(el?'其中 '+el+' 只精英，余数留到下次':'按专注时长结算，余数留到下次'),'kill'))
  }
  if(pendingC>0){
   g.catchGiven+=pendingC;g.catches+=pendingC
   out.catches=pendingC
   for(let i=0;i<pendingC;i++){
    const k=drawKind(),size=sizeOf()
    const rec=g.fish[k[0]]||(g.fish[k[0]]={n:0,first:0,max:0})
    rec.n++;if(!rec.first)rec.first=Date.now();rec.max=Math.max(rec.max,size)
    g.lastCatch={name:k[0],art:k[1],size:size,color:k[3]}
    out.species.push(g.lastCatch)
   }
   const last=out.species[out.species.length-1]
   notes.push(()=>toast(pendingC===1?('钓到'+last.name):('累计上钩 '+pendingC+' 次'),
    pendingC===1?('大小 '+last.size+' cm · 图鉴 '+Object.keys(g.fish).length+' / '+KINDS.length):('最新：'+last.name),'fish'))
  }
  t=stats()
  const achieved=[]
  ACHS.forEach(a=>{
   if(g.ach[a.id]||!a.check(t))return
   g.ach[a.id]=Date.now();achieved.push(a)})
  if(lastLv){
   t.lv.forEach((n,i)=>{if(n>lastLv[i]){out.levels++;notes.push(()=>toast(LINES[i][0]+' Lv.'+n,'修行精进','level'))}})
   if(t.totalLv>lastTotal){out.levels++;notes.push(()=>toast('总等级 Lv.'+t.totalLv,title(t.totalLv),'level'))}
  }
  if(!out.kills&&!out.catches&&!achieved.length&&!out.levels){
   lastLv=t.lv.slice();lastTotal=t.totalLv
   return out
  }
  // 存档写不进去就整体回滚：奖励只存在于内存里的话，刷新后要么丢要么重发。
  if(!save()){
   const [killGiven,catchGiven,kills,catches,elite,fish,lastCatch,ach]=JSON.parse(snap)
   Object.assign(g,{killGiven,catchGiven,kills,catches,elite,fish,lastCatch,ach})
   return{kills:0,catches:0,species:[],levels:0}
  }
  lastLv=t.lv.slice();lastTotal=t.totalLv
  eliteQueue.push(...rolls)
  notes.forEach(f=>f())
  achieved.forEach(a=>toast(a.name,a.desc,'ach'))
  update()
  return out
 }
 function nextSteps(){
  const k=modeMs(0)%KILL_STEP,c=modeMs(2)%CATCH_STEP
  return{kill:Math.ceil((KILL_STEP-k)/60000),catch:Math.ceil((CATCH_STEP-c)/60000)}
 }
 function render(){
  const t=stats(),g=G(),total=rank(t.total),next=nextSteps()
  if(!fishArt)fishArt=KINDS.map(([,key])=>{const el=document.getElementById('sprite-'+key);return el?el.src:''})
  const lines=LINES.map(([name,m,tone],i)=>{
   const r=rank(t.min[i])
   return '<div class="gr-line" style="--tone:var(--'+tone+')"><span class="tag">'+name+'</span>'+
    '<span class="lv">Lv.'+r.n+'</span>'+
    '<span class="bar"><i style="width:'+(r.p*100).toFixed(1)+'%"></i></span>'+
    '<span class="sub">'+Math.floor(t.min[i])+' / '+r.hi+' 分</span></div>'}).join('')
  const achs=ACHS.map(a=>{
   const on=!!g.ach[a.id]
   return '<div class="gr-ach'+(on?' on':'')+'"><b>'+(on?'✦':'✧')+'</b><span>'+a.name+'</span>'+
    '<small>'+(on?a.desc:'未达成 · '+a.desc)+'</small></div>'}).join('')
  const dex=KINDS.map(([n,key,w,color],i)=>{
   const rec=g.fish[n],got=rec&&rec.n>0
   return '<div class="gr-fish'+(got?' got':'')+'"><img src="'+fishArt[i]+'" alt="'+n+'"'+(got?'':' class="ghost"')+'>'+
    '<span>'+n+'</span><small>'+(got?rec.n+' 尾 · '+(rec.first?new Date(rec.first).toLocaleDateString('zh-CN'):'未记录')+' · 最大 '+rec.max+' cm':'尚未遇到 · '+Math.round(w*100)+'%')+'</small></div>'}).join('')
  return '<div class="gr-head"><b>Lv.'+total.n+'</b><em>'+title(total.n)+'</em><small>累计 '+Math.floor(t.total)+' 分钟</small></div>'+
   '<div class="gr-bar"><i style="width:'+(total.p*100).toFixed(1)+'%"></i></div>'+
   '<div class="gr-lines">'+lines+'</div>'+
   '<p class="gr-sub">讨伐 '+t.kills+' 只 · 精英 '+t.elite+' 只 · 上钩 '+t.catches+' 次</p>'+
   '<p class="gr-note">再专注 '+next.kill+' 分钟得 1 次讨伐；再自由活动 '+next.catch+' 分钟得 1 次上钩。</p>'+
   '<p class="gr-sub">成就 '+Object.keys(g.ach).length+' / '+ACHS.length+'</p>'+
   '<div class="gr-achs">'+achs+'</div>'+
   '<p class="gr-sub">星海图鉴</p>'+
   '<div class="gr-dex">'+dex+'</div>'+
   '<p class="gr-note">等级只累计真实计时，切换动作不会加速成长。<br>讨伐与上钩按有效时长结算，余数留到下次。</p>'
 }
 function badges(){const t=stats();return{total:t.totalLv,lv:t.lv}}
 return{init(getter,saver,updater){get=getter;save=saver;update=updater||(()=>{});G();const t=stats();lastLv=t.lv.slice();lastTotal=t.totalLv;update()},
  settle,render,badges,stats,eliteChance,
  takeElite:()=>eliteQueue.length?eliteQueue.shift():false,
  dropElite(){eliteQueue=[]},
  currentCatch:()=>G().lastCatch}
})()
