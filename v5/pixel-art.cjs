// Optional sprite authoring tool. Run with Node and sharp from v5/ to redraw the PNGs.
const sharp = require('sharp')
const outline = '190f2a'
const gold = 'ffb32f', lemon = 'fff190', light = 'fffced'
const red = 'fa393b', wine = '911d3f', teal = '26888c', mint = '67efc7'
const dark = '362042', pink = 'ecabc2', hair = 'ffe2de', lilac = 'b174a5'
let width, height, pixels
function begin(w,h) {
  width=w
  height=h
  pixels=Array(w*h).fill(null)
}
function rect(x,y,w,h,color) {
  for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) {
    if(i>=0 && i<width && j>=0 && j<height) pixels[j*width+i]=color
  }
}
function line(x,y,endX,endY,color,weight=1) {
  const size=Math.max(Math.abs(x-endX),Math.abs(y-endY),1)
  for(let n=0;n<=size;n++) rect(Math.round(x+(endX-x)*n/size),Math.round(y+(endY-y)*n/size),weight,weight,color)
}
function tile(x,y,w,h,cut,color) {
  for(let i=0;i<h;i++){
    const inset=Math.max(cut-Math.min(i,h-i-1),0)
    rect(x+inset,y+i,w-2*inset,1,color)
  }
}
function dot(x,y,c){rect(x,y,1,1,c)}
function star(x,y,c=lemon){
  rect(x-1,y,3,1,c)
  rect(x,y-1,1,3,c)
  dot(x,y,light)
}
function exportArt(name,stroke=1){
  for(let i=0;i<stroke;i++){
    const copy=pixels.slice()
    copy.forEach((v,n)=>{
      if(v)return
      if(copy[n-width]||copy[n+width]||(n%width&&copy[n-1])||(n%width<width-1&&copy[n+1]))pixels[n]=outline
    })
  }
  const bytes=Buffer.from(pixels.map(c=>c?c+'ff':'00000000').join(''),'hex')
  return sharp(bytes,{raw:{width,height,channels:4}}).png({palette:true}).toFile('art/'+name+'.png')
}
function mage(pose){
  begin(54,48)
  const nap=pose==='sleep', fishing=pose==='angler', sitting=nap||fishing
  const raised=pose==='cast', breathe=pose==='up', flutter=breathe||raised
  const y=sitting?7:raised?-1:breathe?0:1
  // Back layers of hair and two ends of the scarf
  tile(9,12+y,23,20,5,dark)
  tile(10,12+y,20,19,4,lilac)
  rect(11,19+y,9,10,pink)
  line(12,21+y,6,26+y,hair,2)
  rect(8,27+y,5,2,lilac)
  line(13,25+y,8,29+y,pink,2)
  const hem=flutter?23:27
  line(15,26+y,5,hem,wine,5)
  line(14,26+y,4,hem,red,3)
  line(5,hem,2,hem-2,red,2)
  line(13,28+y,3,hem+6,wine,3)
  line(12,28+y,4,hem+5,'eb2635',2)
  // Boots remain anchored during all standing poses
  for(const x of sitting?[19,27]:[14,24]){
    tile(x,37,8,8,1,outline)
    rect(x+1,38,5,5,'733c45')
    rect(x+1,39,5,1,'c77954')
    rect(x+4,42,3,2,'a65943')
    rect(x+5,42,2,1,'eda668')
  }
  tile(12,26+y,18,14-(sitting?5:0),3,outline)
  tile(13,27+y,16,12-(sitting?5:0),2,'17516b')
  rect(17,29+y,10,sitting?5:8,teal)
  rect(23,30+y,2,sitting?4:8,lemon)
  if(!sitting){
    rect(14,37+y,14,1,gold)
    rect(14,33+y,15,2,'633644')
    rect(21,33+y,4,2,gold)
    rect(16,35+y,2,2,mint)
  }
  tile(10,28+y,8,8,2,outline)
  tile(11,29+y,6,5,1,teal)
  rect(12,30+y,3,1,mint)
  rect(12,33+y,5,1,gold)
  rect(13,34+y,4,2,'ffce99')
  // Face
  tile(11,7+y,23,19,5,dark)
  tile(14,13+y,19,12,3,'f49d84')
  tile(15,15+y,18,10,3,'ffdcac')
  rect(19,24+y,11,1,'ffbe88')
  for(const x of [21,29]){
    if(nap||pose==='wink'){
      rect(x-1,20+y,4,1,dark)
    }else{
      rect(x-1,17+y,4,1,dark)
      rect(x,18+y,3,4,outline)
      rect(x+1,20+y,1,2,'fb8524')
      dot(x+1,18+y,light)
      dot(x+2,21+y,gold)
    }
    rect(x-2,22+y,2,1,'ff9679')
  }
  rect(26,22+y,2,1,'a15155')
  // Cloud-white layered bob, forelock, star clip
  tile(9,5+y,25,11,4,dark)
  tile(10,6+y,23,9,3,pink)
  tile(12,4+y,18,10,4,hair)
  rect(15,5+y,12,3,light)
  rect(17,4+y,9,1,light)
  line(17,6+y,14,3+y,hair,2)
  rect(12,3+y,3,1,light)
  line(25,6+y,28,3+y,pink)
  rect(29,3+y,2,1,hair)
  tile(9,10+y,10,13,3,lilac)
  tile(10,9+y,9,11,2,hair)
  rect(10,15+y,1,5,pink)
  line(12,18+y,9,24+y,pink,2)
  line(16,14+y,15,23+y,lilac,2)
  line(17,13+y,17,21+y,hair,2)
  rect(18,16+y,1,4,light)
  for(const [x,h] of [[17,6],[20,5],[24,4],[27,6],[31,4]]){
    line(x-1,10+y,x+1,10+h+y,lilac,2)
    line(x,10+y,x+2,10+h+y,hair,2)
    line(x,10+y,x+1,11+h+y,pink)
  }
  rect(14,9+y,18,3,hair)
  rect(13,10+y,5,2,light)
  rect(19,9+y,4,1,light)
  rect(28,9+y,3,2,light)
  rect(31,11+y,2,1,light)
  // Red bow under the brass clip
  tile(8,13+y,7,5,1,wine)
  tile(8,12+y,6,4,1,red)
  tile(11,14+y,5,5,1,red)
  tile(11,11+y,7,7,2,dark)
  tile(12,12+y,5,5,2,gold)
  star(14,14+y)
  // Scarf
  tile(12,24+y,18,6,2,wine)
  tile(13,25+y,16,4,1,red)
  rect(16,25+y,10,1,'ff8b55')
  rect(17,28+y,7,1,'c7203c')
  tile(23,27+y,5,5,1,dark)
  star(25,29+y,gold)
  const handY=raised?24:31+y
  line(28,29+y,32,handY,outline,5)
  line(28,29+y,32,handY,teal,3)
  if(!sitting){
    const x=raised?37:41,top=raised?10:17+y
    line(x,top+3,32,40,outline,4)
    line(x+1,top+3,33,40,'b55526',2)
    line(x+1,top+4,33,40,gold)
    tile(x-3,top+4,9,4,1,wine)
    rect(x-2,top+5,7,1,lemon)
    const sx=x+1
    for(const [j,w] of [1,1,2,2,7,6,5,4,4,5,5,2].entries()){
      const yy=top+j-6
      rect(sx-w,yy,w*2+1,1,'da651e')
      if(j<10)rect(sx-w+1,yy,w*2-1,1,gold)
    }
    rect(sx-2,top+4,5,2,outline)
    rect(sx,top+3,1,1,outline)
    rect(sx-5,top-2,11,1,lemon)
    tile(sx-2,top-3,5,6,2,lemon)
    star(sx,top-1,light)
  }
  if(!nap){
    tile(31,handY-1,7,6,1,outline)
    tile(32,handY,5,4,1,'ffb587')
    rect(33,handY,3,2,'ffe0b9')
  }else{
    tile(21,37,10,6,1,dark)
    rect(22,38,8,3,'ffd19b')
  }
  return exportArt('mage-'+pose)
}
function cat(frame){
  begin(27,24)
  const sleepy=frame===2, y=sleepy?4:0
  line(8,17,3,15-y,'ffc494',3)
  line(3,14-y,2+frame,9+y,'f7792e',3)
  rect(2+frame,8+y,3,3,light)
  tile(7,12+y,14,10-y,2,'dfa080')
  rect(8,13+y,11,7-y,light)
  rect(8,13+y,4,4,'6a5362')
  rect(10,20,3,2,light)
  rect(16,20,4,2,light)
  rect(11,15+y,10,2,red)
  tile(16,16+y,3,3,1,gold)
  dot(17,16+y,lemon)
  for(let i=0;i<5;i++){
    rect(9,3+y+i,i+1,1,'614650')
    rect(21-i,3+y+i,i+1,1,'fb7722')
  }
  tile(8,7+y,16,9,2,light)
  rect(9,7+y,5,2,'614650')
  rect(18,7+y,5,3,'fc862c')
  rect(20,10+y,4,1,'fc862c')
  rect(14,7+y,4,1,'fff3d4')
  for(const x of [13,20]){
    rect(x,11+y,sleepy?3:2,sleepy?1:3,outline)
    dot(x-1,14+y,'fa8d84')
  }
  dot(17,13+y,wine)
  return exportArt('cat-'+frame)
}
function slime(rare,pose){
  begin(36,32)
  const y=[9,11,7][pose], w=[28,32,26][pose],x=(36-w)/2
  const [base,mid,hi,top]=rare?['254884','187eae','42e2d9','b4ffdc']:['116755','2aba61','7fed54','dbff8c']
  tile(x,y,w,30-y,5,base)
  tile(x+1,y,w-2,27-y,4,mid)
  tile(x+3,y,w-6,23-y,4,hi)
  tile(x+6,y,w-12,5,2,top)
  rect(x+3,y+5,4,2,light)
  rect(x+5,y+3,4,2,light)
  rect(x+w-6,y+7,2,2,top)
  for(const i of [x+6,x+15]){
    rect(i,y+8,3,5,outline)
    dot(i,y+8,light)
    rect(i-2,y+13,3,1,'ff976c')
  }
  rect(x+11,y+12,2,1,outline)
  rect(x+12,y+13,2,1,outline)
  rect(x+14,y+12,1,1,outline)
  rect(9,27,6,1,hi)
  rect(21,26,4,1,hi)
  line(18,y,17,y-5,'275330',2)
  tile(11,y-6,7,4,1,'55b92c')
  rect(11,y-6,4,1,lemon)
  tile(19,y-7,7,5,2,'50b630')
  rect(21,y-7,4,2,'cbff63')
  if(rare){
    rect(12,y-2,13,4,gold)
    for(const ix of [12,17,22])rect(ix,y-5,3,4,lemon)
    star(18,y,red)
  }
  return exportArt('slime-'+rare+'-'+pose)
}
function fish(i) {
  begin(28,20)
  const [body,fin]=[['54d6ee','5464c1'],['ff8dbc','b955cd'],['ffbd39','f16a23'],['b9aff4','6e69b5'],['97ec73','168681'],['ff8651','a22456'],['65a0e9','424896'],['ffee82','ea553a']][i]
  const y=5-(i%3)
  tile(10,y-2,7+i%2,5,1,fin)
  line(6,10,2,5,fin,3)
  line(6,10,2,14,fin,3)
  tile(7,y,18,16-y,4,fin)
  tile(8,y,17,14-y,4,body)
  rect(12,13,10,2,'fff2c2')
  rect(19,8,3,3,outline)
  dot(20,8,light)
  tile(11,10,5,3,1,fin)
  if(i%2)rect(15,y+1,2,6,lemon)
  if(i===6)line(15,12,7,17,fin,2)
  if(i===7)star(15,7)
  line(11,y+2,14,y+1,light)
  return exportArt('fish-0'+(i+1))
}
function icon(name){
  begin(24,24)
  if(name==='sword'){
    line(6,16,17,5,'4279af',5)
    line(7,15,18,4,'95ddff',3)
    line(6,15,17,4,light,2)
    rect(17,3,5,4,'aee6ff')
    rect(18,3,4,1,light)
    line(3,18,7,14,'8d3c34',3)
    line(4,11,12,19,'ad5121',3)
    line(4,10,12,18,gold,2)
    line(5,10,11,16,lemon)
    tile(6,13,5,5,1,'e33a32')
    rect(7,14,2,2,'ff9778')
    tile(2,18,4,4,1,gold)
  }else if(name==='moon'){
    tile(3,3,17,18,5,'8769c3')
    tile(3,3,17,16,5,'deb9ff')
    tile(5,3,15,14,5,'ffedc7')
    tile(10,2,12,13,3,null)
    star(18,6,lemon)
    star(14,10,'ffbe58')
    dot(21,11,'fffdea')
  }else if(name==='pad'){
    tile(2,7,20,11,3,'507098')
    tile(2,6,20,10,3,'66c6d9')
    tile(3,6,18,8,2,'aaffeb')
    for(const x of [2,17])tile(x,11,5,8,1,'4eb5bb')
    rect(6,8,2,6,outline)
    rect(4,10,6,2,outline)
    rect(14,11,2,2,'3585dc')
    rect(17,9,2,2,red)
    rect(7,6,10,1,light)
  }else if(name==='book'){
    tile(4,3,16,18,1,'924337')
    rect(5,4,14,14,'e47837')
    rect(6,16,14,4,'ffdea1')
    rect(7,17,12,1,light)
    rect(7,4,1,12,'962d33')
    rect(12,17,3,5,red)
    rect(5,4,1,12,gold)
    star(13,10,lemon)
    rect(12,7,3,1,lemon)
  }else if(name==='gear'){
    for(let i=0;i<8;i++){
      const angle=Math.PI*i/4
      rect(10+Math.round(8*Math.cos(angle)),10+Math.round(8*Math.sin(angle)),4,4,'a6b0d7')
    }
    tile(4,4,16,16,5,'8793bd')
    tile(4,4,16,14,4,'e0edff')
    tile(8,8,8,8,2,'5e7194')
    tile(9,9,6,6,1,null)
  }else if(name==='cup'){
    tile(3,5,18,9,2,gold)
    rect(5,7,14,4,null)
    tile(6,3,12,13,3,'e9752a')
    tile(6,3,11,11,3,gold)
    rect(5,3,14,2,lemon)
    rect(10,15,4,4,gold)
    rect(7,18,10,3,'e59035')
    rect(8,18,8,1,lemon)
    star(11,8)
  }else if(name==='isle'){
    for(let i=0;i<8;i++)rect(3+i,14+i,18-2*i,1,i<3?'ac5b37':'60384e')
    tile(2,11,20,5,2,'24936c')
    tile(3,10,18,4,1,'90e64d')
    rect(6,10,11,2,lemon)
    rect(9,5,2,6,'834839')
    tile(5,4,9,5,2,'2d9c53')
    tile(6,2,7,5,2,'81eb57')
    rect(7,3,3,1,'eeff85')
    rect(15,5,1,7,'60384e')
    rect(16,5,5,3,red)
    rect(16,5,4,1,'ff9d59')
    rect(7,15,3,1,'f6a759')
    rect(12,14,3,4,'22bcda')
    rect(13,15,1,5,'9effff')
  }else if(name==='bolt'){
    for(let i=0;i<10;i++){
      rect(10-Math.floor(i/2),2+i,7,1,lemon)
      rect(10+Math.floor(i/2),12+(9-i),1+Math.ceil(i*.55),1,gold)
    }
    rect(6,11,13,3,gold)
    rect(7,11,9,1,lemon)
    line(11,3,8,9,light,2)
  }else if(name==='heart'){
    for(let i=0;i<9;i++)rect(3+i,10+i,18-i*2,2,red)
    tile(3,5,8,7,2,red)
    tile(13,5,8,7,2,red)
    rect(6,7,3,2,light)
  }
  return exportArt(name)
}
for(const pose of ['idle','up','wink','cast','sleep','angler'])mage(pose)
for(let i=0;i<3;i++){
  cat(i)
  slime(0,i)
  slime(1,i)
}
for(let i=0;i<8;i++)fish(i)
for(const name of ['sword','moon','pad','isle','book','gear','cup','heart','bolt'])icon(name)
