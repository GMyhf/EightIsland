const modes=[['工作','林间出征','gold','star'],['休息','温泉小屋','lilac','moon'],['自由','星海垂钓','aqua','fish-icon']]
const $=q=>document.querySelector(q), scenes=document.querySelectorAll('#world .bg'), modal=$('dialog')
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
let state={sprites:true,mode:0,start:null,elapsed:0,log:[],still:false}
// 存档是外部输入：结构不对就退回空白状态，别让一条脏数据把整页拖垮。
function load(raw){
 try{
  const s=JSON.parse(raw)
  if(!s||typeof s!=='object'||!Array.isArray(s.log)||![0,1,2].includes(s.mode))return null
  s.log=s.log.filter(x=>Array.isArray(x)&&[0,1,2].includes(x[0])&&Number.isFinite(x[1])&&Number.isFinite(x[2]))
  if(!Number.isFinite(s.elapsed)||s.elapsed<0)s.elapsed=0
  if(!Number.isFinite(s.start))s.start=null
  return s
 }catch{return null}
}
state=load(localStorage.getItem(key))||state
if(!state.v3){state.sprites=true;state.v3=true}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));$('#warning').hidden=true;return true}
 catch{$('#warning').hidden=false;return false}
}
window.addEventListener('storage',event=>{
 if(event.key!==key||!event.newValue)return
 const next=load(event.newValue)
 if(!next)return
 state=next
 sync(false)
 paintBadges()
})
function today(){
 const now=Date.now(), midnight=new Date().setHours(0,0,0,0)
 const list=state.log.concat(state.start?[[state.mode,state.start,now]]:[])
 return list.filter(x=>x[2]>midnight).map(([m,a,b])=>[m,Math.max(a,midnight),b])
}
const tabs=modes.map(([name,title,tone,id],i)=>{
 const btn=document.createElement('button')
 btn.style.setProperty('--tone','var(--'+tone+')')
 btn.innerHTML='<img alt="" src="art/'+id+'.svg"><b>'+name+'<em class="lv"></em></b><small></small><i></i>'
 btn.onclick=()=>{if(i!==state.mode||!state.start)change(i)}
 $('nav').append(btn);return btn
})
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
 document.querySelectorAll('#panorama picture').forEach((p,i)=>p.hidden=i!==state.mode)
 sceneFX(state)
 motion.sync(state)
 document.body.classList.toggle('stop',!state.start)
 document.body.classList.toggle('still',state.still)
 document.body.style.setProperty('--active','var(--'+modes[state.mode][2]+')')
 const ornament=['<path d="M0 8h4v4h4v4H4v-2H0zM3 20h5v-4h4v4h5v4h-5v-2H8v3H3zM12 4h4v4h-4zM17 11h5V6h5v7h-4v3h-6z"/>','<path d="M0 12h5V8h4v4h4v4H9v4H5v-4H0zM14 5h3V1h4v4h4v4h-4v4h-4V9h-3zM16 21h4v4h-4z"/>','<path d="M0 13h5V9h3V5h4v4h3v4h5v4h-5v3h-3v5H8v-5H5v-3H0zM17 3h3V0h3v3h3v3h-3v3h-3V6h-3z"/>'][state.mode]
 const mark='<svg viewBox="0 0 27 26" aria-hidden="true">'+ornament+'</svg>'
 $('h1').innerHTML=mark+(state.start?modes[state.mode][1]:(state.log.length||state.elapsed?'已暂停':'点击开始计时'))+mark
 $('#toggle').setAttribute('aria-label',state.start?'暂停':'继续')
 $('#toggle').innerHTML='<svg viewBox="0 0 24 24"><path fill="currentColor" d="'+(state.start?'M6 5h2v14H6zM16 5h2v14h-2z':'M6 4l13 8L6 20z')+'"/></svg>'
 scenes.forEach((s,i)=>{s.hidden=i!==state.mode;tabs[i].setAttribute('aria-pressed',!s.hidden)})
 tick()
}
function tick(){
 const label=fmt(state.elapsed+(state.start?Date.now()-state.start:0))
 const time=$('time')
 if(time.getAttribute('aria-label')!==label){time.setAttribute('aria-label',label);time.innerHTML=[...label].map(glyph).join('')}
 const sums=[0,0,0]
 today().forEach(([m,a,b])=>sums[m]+=b-a)
 tabs.forEach((btn,i)=>{
 const summary=fmt(sums[i],false)+' / 8h'
 if(btn.querySelector('small').textContent!==summary)btn.querySelector('small').textContent=summary
 btn.title=modes[i][0]+' · 今日累计 '+fmt(sums[i])
 btn.style.setProperty('--p',Math.min(100,sums[i]/288000)+'%')
 })
}
function paintBadges(){
 const lv=growth.badges()
 tabs.forEach((btn,i)=>{const el=btn.querySelector('.lv'),v='Lv.'+lv.lv[i];if(el.textContent!==v)el.textContent=v})
 const gv=$('#growth .lv'),gt='Lv.'+lv.total
 if(gv&&gv.textContent!==gt)gv.textContent=gt
}
$('#toggle').onclick=()=>change(state.mode)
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
 $('#body').innerHTML='<div class="summary">已记录 '+fmt(total,false)+'<div class="timeline">'+line+'</div><div class="scale"><span>0</span><span>6</span><span>12</span><span>18</span><span>24 时</span></div></div>'+(rows||'今天还没有记录')
}
$('#historyBtn').onclick=()=>{
 modal.dataset.panel='history'
 $('h2').textContent='今日记录'
 drawHistory()
 modal.showModal()
}
$('#settings').onclick=()=>{
 modal.dataset.panel='settings'
 $('h2').textContent='显示设置'
 $('#body').innerHTML='<label><span>减少场景动效<small>定格人物、粒子与水纹</small></span><input id="still" type="checkbox"></label><label><span>逐帧角色动画<small>角色自己待机与出手，关闭可看原画</small></span><input id="sprites" type="checkbox"></label><p>每项每日目标 8 小时，超时继续记录。<br>关闭页面后仍计时，点暂停即可停止。</p>'
 $('#sprites').checked=!!state.sprites
 $('#sprites').onchange=e=>{state.sprites=e.target.checked;sync()}
 $('#still').checked=!!state.still
 $('#still').onchange=e=>{state.still=e.target.checked;sync()}
 modal.showModal()
}
let growthHtml=''
function drawGrowth(){
 const html=growth.render()
 if(html===growthHtml)return
 growthHtml=html
 const body=$('#body'),y=body.scrollTop
 body.innerHTML=html
 body.scrollTop=y
}
$('#growth').onclick=()=>{
 modal.dataset.panel='growth'
 $('h2').textContent='成长与成就'
 growthHtml=''
 drawGrowth()
 modal.showModal()
}
modal.addEventListener('click',e=>{
 if(e.target!==modal)return
 const r=modal.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
})
// 时长账本结算：奖励只由已结算的有效时长决定，动画只消费结果。
function settle(){
 const r=growth.settle()
 if(r.kills){if(state.mode===0)motion.play('kill');else growth.dropElite()}
 if(r.catches&&state.mode===2)motion.play('catch')
}
growth.init(()=>state,save,paintBadges)
settle()
sync()
setInterval(tick,500)
setInterval(settle,5000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)settle()})
setInterval(()=>{if(modal.open&&modal.dataset.panel==='history')drawHistory()},1000)
setInterval(()=>{if(modal.open&&modal.dataset.panel==='growth')drawGrowth()},15000)
