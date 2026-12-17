const modes=[['工作','林间出征','gold','star'],['休息','温泉小屋','lilac','moon'],['自由','星海垂钓','aqua','fish-icon']]
const $=q=>document.querySelector(q), scenes=document.querySelectorAll('.scene'), modal=$('dialog')
// 8 × 10 display. Corner steps follow the original clock.
const digits=[
'M1 0H7V1H8V9H7V10H1V9H0V1H1ZM2 1V9H6V1Z',
'M3 0H5V9H8V10H0V9H3V2H1V1H3Z',
'M1 0H7V1H8V5H7V6H2V9H8V10H0V6H1V5H6V1H2V3H0V1H1Z',
'M0 0H7V1H8V4H7V6H8V9H7V10H0V9H6V6H2V5H6V1H0Z',
'M0 0H2V6H5V0H7V6H8V7H7V10H5V7H0Z',
'M0 0H8V1H2V4H7V5H8V9H7V10H0V9H6V5H0Z',
'M1 0H7V1H2V4H7V5H8V9H7V10H1V9H0V1H1ZM2 5V9H6V5Z',
'M0 0H8V4H7V5H6V6H5V10H3V6H4V5H5V4H6V1H0Z',
'M1 0H7V1H8V4H7V5H8V9H7V10H1V9H0V5H1V4H0V1H1ZM2 1V4H6V1ZM2 5V9H6V5Z',
'M1 0H7V1H8V9H7V10H1V9H6V6H1V5H0V1H1ZM2 1V5H6V1Z']
function glyph(c){
 const colon=c===':'
 return '<svg aria-hidden="true" class="'+(colon?'sep':'digit')+'" viewBox="0 0 '+(colon?2:8)+' 10"><path fill-rule="evenodd" d="'+(colon?'M0 2h2v2H0zM0 6h2v2H0z':digits[c])+'"/></svg>'
}
const pad=v=>String(Math.floor(v)).padStart(2,'0')
function fmt(ms,sec=true){let t=Math.max(0,ms/1000);return pad(t/3600)+':'+pad(t/60%60)+(sec?':'+pad(t%60):'')}
const key='eight-island.v1'
let state={mode:0,start:Date.now(),elapsed:0,log:[],still:false}
try{state=JSON.parse(localStorage.getItem(key))||state}catch{}
if(!Array.isArray(state.log))state.log=[]
const blank=()=>({ach:{},fish:{},kills:0,lastKill:0,lastCatch:0})
state.progress=state.progress||blank()
state.progress.ach=state.progress.ach||{}
state.progress.fish=state.progress.fish||{}
// Growth lines: focus, recovery, exploration. Level n needs 30·n·(n−1) minutes behind it.
const LINES=[['专注',0,'gold'],['休养',1,'lilac'],['探索',2,'aqua']]
const FISH=[['星辉鱼',0],['虹尾鱼',-62],['金鳞鱼',-122],['月鳍鱼',124]]
const levelOf=min=>{let n=1;while(30*n*(n+1)<=min)n++;return n}
const levelGap=min=>{const n=levelOf(min);return[30*(n-1)*n,60*n]}
const human=min=>min>=60?Math.floor(min/60)+' 小时'+(min%60?' '+min%60+' 分':''):min+' 分'
const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
const ACHS=[
 {id:'first',name:'初次登岛',desc:'任意模式累计满 1 分钟',test:s=>s.total.some(v=>v>=60000)},
 {id:'focus2',name:'专注两小时',desc:'单次连续工作满 2 小时',test:s=>s.longest[0]>=7200000},
 {id:'day8',name:'八时达成',desc:'单日任一模式满 8 小时',test:s=>s.dayMax>=28800000},
 {id:'rest3',name:'温泉三刻',desc:'休息累计满 3 小时',test:s=>s.total[1]>=10800000},
 {id:'streak3',name:'三日之约',desc:'连续 3 天留下记录',test:s=>s.streak>=3},
 {id:'streak7',name:'七日不辍',desc:'连续 7 天留下记录',test:s=>s.streak>=7},
 {id:'fish1',name:'初见鱼影',desc:'钓到第一条星海之鱼',test:s=>s.catches>=1},
 {id:'fish4',name:'星海图鉴',desc:'集齐 4 种鱼',test:s=>s.kinds>=4},
 {id:'slime10',name:'史莱姆克星',desc:'累计击退 10 只史莱姆',test:s=>s.kills>=10},
 {id:'triple',name:'三色同行',desc:'同一天用过三种模式',test:s=>s.triple},
 {id:'marathon',name:'十二时辰',desc:'单日累计满 12 小时',test:s=>s.dayMax>=43200000},
 {id:'island1',name:'八时岛民',desc:'累计满 8 小时任意模式',test:s=>s.total.some(v=>v>=28800000)}]
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));$('#warning').hidden=true}
 catch{$('#warning').hidden=false}
}
window.addEventListener('storage',event=>{
 if(event.key===key && event.newValue){state=JSON.parse(event.newValue);sync(false)}
})
function today(){
 const now=Date.now(), midnight=new Date().setHours(0,0,0,0)
 const list=state.log.concat(state.start?[[state.mode,state.start,now]]:[])
 return list.filter(x=>x[2]>midnight).map(([m,a,b])=>[m,Math.max(a,midnight),b])
}
function stats(){
 const total=[0,0,0],days={},longest=[0,0,0]
 const all=state.log.concat(state.start?[[state.mode,state.start,Date.now()]]:[])
 for(const [m,a,b] of all){
  const d=Math.max(0,b-a)
  total[m]+=d
  if(d>longest[m])longest[m]=d
  const k=dayKey(a)
  days[k]=days[k]||[0,0,0]
  days[k][m]+=d
 }
 let dayMax=0,triple=false
 for(const v of Object.values(days)){
  const sum=v[0]+v[1]+v[2]
  if(sum>dayMax)dayMax=sum
  if(v[0]>0&&v[1]>0&&v[2]>0)triple=true
 }
 const set=new Set(Object.keys(days).filter(k=>days[k].some(v=>v>0)))
 const cursor=new Date();cursor.setHours(0,0,0,0)
 if(!set.has(dayKey(cursor)))cursor.setDate(cursor.getDate()-1)
 let streak=0
 while(set.has(dayKey(cursor))){streak++;cursor.setDate(cursor.getDate()-1)}
 const todayTotals=days[dayKey(Date.now())]||[0,0,0]
 return{total,days,longest,dayMax,triple,streak,todayTotals,
  kills:state.progress.kills,
  catches:Object.values(state.progress.fish).reduce((a,b)=>a+b,0),
  kinds:Object.values(state.progress.fish).filter(v=>v>0).length}
}
const tabs=modes.map(([name,title,tone,id],i)=>{
 const btn=document.createElement('button')
 btn.style.setProperty('--tone','var(--'+tone+')')
 btn.innerHTML='<span class="ico"><img alt="" src="art/'+id+'.svg"><u class="lv">1</u></span><b>'+name+'</b><small></small><i></i>'
 btn.onclick=()=>{if(i!==state.mode||!state.start)change(i)}
 $('nav').append(btn);return btn
})
const fishSrc=tabs[2].querySelector('img').src, starSrc=tabs[0].querySelector('img').src
function change(i){
 const now=Date.now()
 if(state.start){state.log.push([state.mode,state.start,now]);state.elapsed+=now-state.start}
 if(i!==state.mode)state.elapsed=0
 state.start=i===state.mode&&state.start?null:now
 state.mode=i;sync()
}
function sync(persist=true){
 if(persist)save()
 document.body.dataset.mode=state.mode
 document.body.classList.toggle('sprites',!!state.sprites)
 document.querySelectorAll('picture').forEach((p,i)=>p.hidden=i!==state.mode)
 sceneFX(state)
 document.body.classList.toggle('stop',!state.start)
 document.body.classList.toggle('still',state.still)
 document.body.style.setProperty('--active','var(--'+modes[state.mode][2]+')')
 const ornament=['<path d="M0 8h4v4h4v4H4v-2H0zM3 20h5v-4h4v4h5v4h-5v-2H8v3H3zM12 4h4v4h-4zM17 11h5V6h5v7h-4v3h-6z"/>','<path d="M0 12h5V8h4v4h4v4H9v4H5v-4H0zM14 5h3V1h4v4h4v4h-4v4h-4V9h-3zM16 21h4v4h-4z"/>','<path d="M0 13h5V9h3V5h4v4h3v4h5v4h-5v3h-3v5H8v-5H5v-3H0zM17 3h3V0h3v3h3v3h-3v3h-3V6h-3z"/>'][state.mode]
 const mark='<svg viewBox="0 0 27 26" aria-hidden="true">'+ornament+'</svg>'
 $('h1').innerHTML=mark+(state.start?modes[state.mode][1]:'已暂停')+mark
 $('#toggle').setAttribute('aria-label',state.start?'暂停':'继续')
 $('#toggle').innerHTML='<svg viewBox="0 0 24 24"><path fill="currentColor" d="'+(state.start?'M6 5h2v14H6zM16 5h2v14h-2z':'M6 4l13 8L6 20z')+'"/></svg>'
 scenes.forEach((s,i)=>{s.hidden=i!==state.mode;tabs[i].setAttribute('aria-pressed',!s.hidden)})
 story.setMode(state.mode)
 story.setRunning(!!state.start)
 story.setFrozen(!!state.still||matchMedia('(prefers-reduced-motion: reduce)').matches)
 story.apply()
 tick()
}
function tick(){
 const label=fmt(state.elapsed+(state.start?Date.now()-state.start:0))
 if($('time').ariaLabel!==label){$('time').ariaLabel=label;$('time').innerHTML=[...label].map(glyph).join('')}
 const s=stats()
 const sums=[0,0,0]
 today().forEach(([m,a,b])=>sums[m]+=b-a)
 tabs.forEach((btn,i)=>{
  const summary=fmt(sums[i],false)+' / 8h'
  if(btn.querySelector('small').textContent!==summary)btn.querySelector('small').textContent=summary
  btn.title=modes[i][0]+' · 今日累计 '+fmt(sums[i])
  btn.style.setProperty('--p',Math.min(100,sums[i]/288000)+'%')
  btn.querySelector('.lv').textContent=levelOf(s.total[i]/60000)
 })
 $('#growth').querySelector('.lv').textContent=levelOf((s.total[0]+s.total[1]+s.total[2])/60000)
 checkAchievements(s)
}
$('#toggle').onclick=()=>change(state.mode)
function toast(text){
 let box=$('#toasts')
 if(!box){box=document.createElement('div');box.id='toasts';document.querySelector('main').append(box)}
 const line=document.createElement('p')
 line.textContent=text
 box.append(line)
 line.animate([{transform:'translateY(-12px)',opacity:0},{transform:'none',opacity:1}],{duration:240,easing:'ease-out'})
 setTimeout(()=>{line.animate([{opacity:1},{opacity:0}],{duration:320}).onfinish=()=>line.remove()},2800)
}
function checkAchievements(s){
 for(const a of ACHS){
  if(!state.progress.ach[a.id]&&a.test(s)){
   state.progress.ach[a.id]=Date.now()
   toast('解锁成就 · '+a.name)
   save()
  }
 }
}
story.on('kill',()=>{
 const now=Date.now()
 if(now-state.progress.lastKill<900000)return
 state.progress.lastKill=now
 state.progress.kills++
 save()
})
story.on('catch',()=>{
 const now=Date.now()
 if(now-state.progress.lastCatch<1200000)return
 state.progress.lastCatch=now
 const pick=FISH[Math.floor(Math.random()*FISH.length)]
 state.progress.fish[pick[0]]=(state.progress.fish[pick[0]]||0)+1
 toast('钓到 '+pick[0])
 save()
})
function drawHistory(){
 const local=t=>new Date(t).toTimeString().slice(0,5)
 const start=new Date().setHours(0,0,0,0)
 const length=new Date(start).setHours(24)-start
 const records=today()
 const total=records.reduce((sum,[,a,b])=>sum+b-a,0)
 const line=records.map(([m,a,b])=>'<i style="left:'+100*(a-start)/length+'%;width:'+100*(b-a)/length+'%;background:var(--'+modes[m][2]+')"></i>').join('')
 const rows=records.reverse().map(([m,a,b],i)=>{
  const ongoing=state.start && !i
  return '<p><b style="color:var(--'+modes[m][2]+')">'+modes[m][0]+'</b><span>'+local(a)+' – '+(ongoing?'现在':local(b))+'</span><span>'+fmt(b-a)+'</span></p>'
 }).join('')
 const s=stats()
 $('#body').innerHTML='<div class="summary">已记录 '+fmt(total,false)+' · 连续 '+s.streak+' 天<div class="timeline">'+line+'</div><div class="scale"><span>0</span><span>6</span><span>12</span><span>18</span><span>24 时</span></div></div>'+(rows||'今天还没有记录')
}
function drawGrowth(){
 const s=stats()
 const totalMin=Math.round((s.total[0]+s.total[1]+s.total[2])/60000)
 const [base,need]=levelGap(totalMin)
 const lv=levelOf(totalMin)
 const pct=Math.min(100,Math.round((totalMin-base)/need*100))
 const lines=LINES.map(([name,m,tone])=>{
  const min=Math.round(s.total[m]/60000),[b2,n2]=levelGap(min),l2=levelOf(min)
  const p2=Math.min(100,Math.round((min-b2)/n2*100))
  return '<div class="gr-line"><b style="color:var(--'+tone+')">'+name+'</b><em>Lv.'+l2+'</em><div class="gr-bar"><i style="width:'+p2+'%;background:var(--'+tone+')"></i></div><span>今日 '+fmt(s.todayTotals[m],false)+' / 8h · 累计 '+human(min)+'</span></div>'
 }).join('')
 const got=ACHS.filter(a=>state.progress.ach[a.id]).length
 const achs=ACHS.map(a=>{
  const on=!!state.progress.ach[a.id]
  return '<div class="gr-ach'+(on?' on':'')+'"><b>'+a.name+'</b><span>'+(on?'已解锁':'未解锁')+'</span><p>'+a.desc+'</p></div>'
 }).join('')
 const dex=FISH.map(([name,hue])=>{
  const n=state.progress.fish[name]||0
  return '<div class="gr-fish'+(n?' on':'')+'"><img src="'+fishSrc+'" style="filter:'+(n?'hue-rotate('+hue+'deg) saturate(1.3)':'grayscale(1) brightness(.7)')+'"><span>'+name+'</span><small>'+(n?'×'+n:'未发现')+'</small></div>'
 }).join('')
 $('#body').innerHTML=
  '<div class="gr-top"><div class="gr-lv"><b>Lv.'+lv+'</b><span>岛民</span></div><div class="gr-bar"><i style="width:'+pct+'%"></i></div><p>距 Lv.'+(lv+1)+' 还需 '+human(Math.max(0,base+need-totalMin))+'</p></div>'+
  '<h3>三条修行线</h3><div class="gr-lines">'+lines+'</div>'+
  '<h3>成就 <small>'+got+' / '+ACHS.length+'</small></h3><div class="gr-achs">'+achs+'</div>'+
  '<h3>图鉴</h3><div class="gr-dex">'+dex+'<div class="gr-fish on"><img src="'+starSrc+'" style="filter:hue-rotate(-30deg) saturate(1.2)"><span>史莱姆</span><small>×'+s.kills+'</small></div></div>'+
  '<p class="gr-note">等级只来自真实计时：专注、休息、自由各算一条线。击退史莱姆与钓鱼每 15 至 20 分钟才记一次，防止挂机刷数。</p>'
}
$('#historyBtn').onclick=()=>{
 modal.dataset.panel='history'
 $('h2').textContent='今日记录'
 drawHistory()
 modal.showModal()
}
$('#growth').onclick=()=>{
 modal.dataset.panel='growth'
 $('h2').textContent='成长与成就'
 drawGrowth()
 modal.showModal()
}
$('#settings').onclick=()=>{
 modal.dataset.panel='settings'
 $('h2').textContent='显示设置'
 $('#body').innerHTML='<label><span>减少场景动效<small>暂停粒子、水纹和角色动效</small></span><input type="checkbox"></label><label><span>独立角色模式<small>切换到分层人物与背景</small></span><input id="sprites" type="checkbox"></label><p>每项每日目标 8 小时，超时继续记录。<br>关闭页面后仍计时，点暂停即可停止。<br>成长与成就记录保存在本机浏览器中。</p>'
 $('#sprites').checked=!!state.sprites
 $('#sprites').onchange=e=>{state.sprites=e.target.checked;sync()}
 $('input').checked=!!state.still
 $('input').onchange=e=>{state.still=e.target.checked;sync()}
 modal.showModal()
}
modal.addEventListener('click',e=>{
 if(e.target!==modal)return
 const r=modal.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
})
story.frame(stage.frame)
sync()
setInterval(tick,500)
setInterval(()=>{
 if(!modal.open)return
 if(modal.dataset.panel==='history')drawHistory()
 if(modal.dataset.panel==='growth')drawGrowth()
},1000)
