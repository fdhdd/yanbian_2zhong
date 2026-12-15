import {actors,update,locate,remove,clear,drawPeople,palette,toss,pairCenter} from './people.js'
import {createClassUI,registration,printPhoto} from './graduates.js'
import {snowUI} from './snow.js'
import {renderClass} from './schoolroom.js'
import {surface,yanjiTime,kinship,classTitle} from '/world.mjs'

const body=document.body
let photoGroup='',photoName='',classChat=[],indoor=false,grad
const classes=createClassUI({send,btn,text,offer,self:()=>actors.get(me),tab:()=>tab,
 close:closePanel,show:showPanel,photo:beginPhoto,blocked:id=>blocked.has(id)})
let me=0,room='',session='',socket,world=null,epoch=0,online=false,dead=false,retries=0
let tab='',chat=[],blocked=new Set(),coat=1,lastPacket='',lastRecv=0,autoRetry=0
let photo=0,saveFrame=false,restore=null,photoBlob,askTimer,joinTimer,localSnow=null
let clientTime=0,lastMotion=0,clockOffset=0,daylight=1
let notes=[],hasOlder=false,fetching=false
const campus=()=>room==='campus'
const figures=snowUI({send,btn,text,offer,tab:()=>tab,show:showPanel,close:closePanel,self:()=>actors.get(me),blocked:id=>blocked.has(id)})
const ownerKey=(()=>{
 const key='yanbian.wall.v1'
 const random=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
 try{
   const old=localStorage.getItem(key)
   if(old&&/^[a-f0-9]{32}$/.test(old))return old
   localStorage.setItem(key,random)
 }catch{}
 return random
})()
const campusTime=()=>yanjiTime(Date.now()+clockOffset)
async function attendance(){
 if(document.hidden||!body.classList.contains('lobby')||fetching||$('presence').hidden)return
 fetching=true
 try{
   const res=await fetch('/live/status',{cache:'no-store',signal:AbortSignal.timeout(6500)})
   if(!res.ok)throw Error('status')
   const data=await res.json()
   $('count').textContent=data.online+' / 100 人在线'
   clockOffset=data.serverTime-Date.now()
 }catch{$('count').textContent='人数未知 · 重试'}
 finally{fetching=false}
}
$('presence').onclick=attendance
document.addEventListener('visibilitychange',attendance)
setInterval(attendance,60000)
attendance()
let invite=new URLSearchParams(location.search).get('room')||''
const colorNames=['砖红','湖蓝','紫藤','焦糖','靛蓝','松绿','莓果','深灰']
const url=()=>location.origin+(campus()?'/':'/?room='+room)
function send(t,data={}){
 if(socket?.readyState===1)socket.send(JSON.stringify({t,...data}))
}
function setEntry(joining){
 $('mode').textContent=joining?'返回校园':'已有邀请'
 $('code').hidden=!joining
 $('go').textContent=joining?'加入临时房':'进入常驻校园'
 $('presence').hidden=joining;$('classOption').hidden=joining
 $('lead').textContent=joining?'有人在操场等你。':'穿过落雪，和老同学在操场见一面。'
}
function btn(name,handler,parent=$('feed')){
 const b=document.createElement('button')
 b.type='button';b.textContent=name;b.onclick=handler;parent.append(b);return b
}
function text(s,cls='soft',parent=$('feed')){
 const p=document.createElement('p');p.className=cls;p.textContent=s;parent.append(p);return p
}
function setCoat(i){
 coat=i
 Array.from($('coats').children).forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)))
}
palette.forEach((c,i)=>{
 const b=btn('',()=>setCoat(i),$('coats'));b.style.background=c;b.title=colorNames[i];b.setAttribute('aria-label',b.title)
})
setCoat(1);setEntry(!!invite);$('code').value=invite
$('mode').onclick=()=>{setEntry($('code').hidden);attendance()}
$('solo').onclick=()=>{body.classList.remove('lobby');body.classList.add('solo');$('quick').hidden=false;select(0)}
$('exitSolo').onclick=()=>{body.classList.remove('solo');body.classList.add('lobby');$('quick').hidden=true;spin(false);attendance()}
$('enter').onsubmit=e=>{
 e.preventDefault()
 let requested=e.submitter===$('private')?'new':'campus'
 if(requested!=='new'&&!$('code').hidden){
   const raw=$('code').value.trim()
   requested=raw.match(/(?:^|[?&]room=)([0-9a-f]{32})(?:$|[&#])/)?.[1]
   if(!requested){$('status').textContent='请粘贴完整的邀请链接或 32 位房间码';return}
 }
 grad=requested==='campus'?registration():undefined
 if(grad===null){$('status').textContent=classes.invalid;return}
 document.activeElement?.blur();$('nick').blur();$('code').blur();dead=false;room=requested;session='';retries=0;connect()
}
function dialing(b){
 for(const id of ['go','mode','solo','private'])$(id).disabled=b
}
function connect(){
 clearTimeout(autoRetry);dialing(true);$('status').textContent='正在连接操场…'
 const ws=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/live/'+room)
 socket=ws
 clearTimeout(joinTimer);joinTimer=setTimeout(()=>{if(!online&&socket===ws)ws.close()},11000)
 ws.onopen=()=>{if(ws===socket)send('join',{name:$('nick').value,color:coat,resume:session,grad,owner:campus()?ownerKey:undefined})}
 ws.onmessage=e=>{
   if(socket!==ws)return
   lastRecv=Date.now()
   receive(JSON.parse(e.data))
 }
 ws.onclose=e=>{
   if(socket!==ws||dead)return
   online=false;clearTimeout(joinTimer)
   const issue={4001:'请求过于频繁，请稍后再试',4003:'房间已锁定',4004:'房间不存在或活动已结束',4006:'你已被房主移出',4008:'房间已满，最多 100 人',4009:'会话已在其他页面恢复',4012:'房间数量已达上限',4013:classes.invalid}[e.code]
   if(issue||!session||retries>=6){leave(issue||'无法连接，请检查服务或网络后重试');return}
   $('members').querySelector('b').textContent='重连中'
   autoRetry=setTimeout(connect,Math.min(5500,700*2**retries++))
 }
}
function leave(reason){
 dead=true;clearTimeout(autoRetry);clearTimeout(joinTimer);send('bye');socket?.close();socket=null
 online=false;clear();me=0;world=null;session='';photo=0;restore=null;saveFrame=false
 room='';chat=[];localSnow=null;photoBlob=null;uni.lightLevel.value=1;$('chat').classList.remove('unread');blocked.clear();spin(false);closePanel()
 body.className='lobby';$('ui').classList.remove('hide');$('counter').hidden=$('prompt').hidden=$('quick').hidden=true
 $('status').textContent=reason||'已退出同游，可创建新房间或再次加入。'
 $('music').hidden=true;music.pause();dialing(false);history.replaceState(null,'','/')
 $('code').value='';setEntry(false);density.value=1;select(0)
 notes=[];hasOlder=false;attendance()
 classChat=[];indoor=false;photoGroup='';classes.sync(true);figures.reset()
}
function snap(m){
 epoch=m.epoch
 const [,x,z,a]=m.pos
 camera.position.set(x/100,1.65+(surface(x/100,z/100)||0),z/100)
 yaw=a/100;pitch=m.pitch??pitch;spin(false)
 if(m.view!=null){
  view=m.view
  nav.forEach((n,i)=>n.classList.toggle('on',i===view))
  fov=(innerWidth<650?phoneAngles:angles)[view];resize()
 }
 lastPacket='';lastMotion=0
}
function receive(m){
 if(m.t==='welcome'){
   const resumed=!!session
   online=true;clearTimeout(joinTimer);dialing(false);retries=0
   me=m.id;room=m.code;session=m.resume;world=m.world;chat=m.chat
   history.replaceState(null,'',url())
   clockOffset=m.serverTime-Date.now();clientTime=-1000
   if(campus()&&tab==='wall')send('page')
   clear();m.users.forEach(update);m.positions.forEach(p=>locate(p,true))
   snap({epoch:m.epoch,pos:m.positions.find(p=>p[0]===me),pitch:-.037,view:0})
   classes.sync(true);figures.reset(m.figures||[])
   $('graduates').hidden=!campus()
   body.classList.remove('lobby');$('hint').style.opacity=1
   setTimeout(()=>$('hint').style.opacity=0,5600)
   toast(resumed?'重连成功':campus()?'欢迎回到二中 · '+campusTime().phase:me===world.host?'房间已创建，点「邀请」与朋友同游':'已加入同游')
   syncUi();return
 }
 if(!world)return
 if(figures.receive(m))return
 if(classes.receive(m)){
   if(m.t==='enrolled')grad=m.group?{year:m.group.slice(0,4),section:m.group.slice(5)}:undefined
   return
 }
 if(m.t==='classChat'){
   if(!classes.inside())return
   classChat.push(m.row);classChat=classChat.slice(-60)
   if(tab==='chat')showPanel('chat')
   else if(!blocked.has(m.row.author))$('chat').classList.add('unread')
   return
 }
 if(m.t==='move'){
   for(const pos of m.positions)if(pos[0]!==me)locate(pos)
   return
 }
 if(m.t==='page'||m.t==='posted'||m.t==='erased'){
   if(tab!=='wall')return
   const feed=$('feed'),height=feed.scrollHeight,top=feed.scrollTop
   if(m.t==='page'){
     notes=m.before?[...m.rows,...notes]:m.rows
     hasOlder=m.more
   }else if(m.t==='posted')notes.push(m.row)
   else notes=notes.filter(n=>n.id!==m.key)
   showPanel('wall')
   if(m.before)feed.scrollTop=top+feed.scrollHeight-height
   return
 }
 if(m.t==='snap'){snap(m);if(m.figure)figures.find(m.figure);return}
 if(m.t==='tip'){toast(m.text);return}
 if(m.t==='world'){
   if(world.weather!==m.world.weather)localSnow=null
   world=m.world
 }else if(m.t==='add'){
   world.host=m.host;update(m.user);locate(m.pos,true)
 }else if(m.t==='remove'){remove(m.id)}
 else if(m.t==='profile'){
   if(m.user.id===me&&m.user.pair&&actors.get(me)?.pair!==m.user.pair){
     closePanel()
     toast('你和'+(actors.get(m.user.pair)?.name||'同伴')+(m.user.pose==='hug'?'拥抱了一下':'牵起了手'))
   }
   update(m.user)
 }
 else if(m.t==='chat'){
   chat.push(m.row);chat=chat.slice(-60)
   if(classes.inside())return
   if(tab!=='chat'&&!blocked.has(m.row.author))$('chat').classList.add('unread')
   if(tab==='chat')showPanel('chat')
   return
 }else if(m.t==='wave'){
   const a=actors.get(m.id)
   if(a&&!blocked.has(m.id)&&classes.inside()===(a.seat!=null)){
    a.arm=performance.now()/1000
    toast(m.id===me?'你挥了挥手':a.name+' 向你挥手')
   }
   return
 }else if(m.t==='ball'){
   if(!blocked.has(m.id))toss(m.from)
   return
 }else if(m.t==='photo'){beginPhoto();return}
 else if(m.t==='gather'){
   offer('房主邀请你去长阶集合',()=>send('warp',{view:4}));return
 }else if(m.t==='ask'&&actors.has(m.id)&&!blocked.has(m.id)){
   offer(actors.get(m.id).name+' 想和你'+(m.kind==='hand'?'牵手':'拥抱'),()=>send('accept',{id:m.id,key:m.key}));return
 }else return
 syncUi()
}
function offer(message,ok){
 const p=$('prompt');p.hidden=false;p.querySelector('span').textContent=message
 clearTimeout(askTimer);askTimer=setTimeout(()=>p.hidden=true,11500)
 $('yes').onclick=()=>{p.hidden=true;ok()};$('no').onclick=()=>p.hidden=true
}
function syncUi(){
 if(!world)return
 classes.sync()
 if(indoor!==classes.inside()){
   indoor=classes.inside();classChat=[];$('chat').classList.remove('unread')
   $('prompt').hidden=true
 }
 $('members').querySelector('b').textContent=actors.size+' 人'

 $('seat').textContent=actors.get(me)?.pose?'起身 / 松开':'坐下'
 density.value=[0,.3,1][localSnow??world.weather]
 $('more').textContent=campus()?'校园':'房间'
 if(tab&&tab!=='snowmen'&&tab!=='graduates'&&tab!=='chat'&&!(tab==='wall'&&campus()))showPanel(tab)
}
function closePanel(){
 if(tab==='snowmen')figures.stop()
 $('panel').hidden=true;tab='';$('words').blur()
}
function host(action,id){send('host',{action,id})}
function showPanel(name){
 if(!world)return
 if(name!=='snowmen'&&(tab==='snowmen'||figures.placing()))figures.stop()
 if(tab!==name){
   $('words').value=''
   if(name==='wall'&&campus()){notes=[];hasOlder=false;send('page')}
 }
 tab=name;keys={};$('music').hidden=true;$('panel').hidden=false
 const feed=$('feed'),owner=world.host===me
 const old=feed.scrollTop;feed.replaceChildren()
 if(name==='snowmen'){figures.panel();return}
 if(name==='graduates'){classes.panel();return}
 $('panelTitle').textContent=({chat:classes.inside()?'教室聊天':campus()?'操场聊天':'房间聊天',wall:campus()?'校园留言墙':'雪地留言',members:'同游的人 · '+actors.size,more:'同游设置',share:'邀请同学'})[name]
 $('speak').hidden=!['chat','wall'].includes(name)
 if(name==='chat'||name==='wall'){
   const board=name==='wall'
   $('words').maxLength=board?80:100;$('words').placeholder=board?'留下此刻的回忆':'和同伴说句话'
   if(board&&campus()){
     text('所有访客可见，长期保存。请勿填写个人信息。用本浏览器可删除自己的留言。')
     if(hasOlder&&notes.length)btn('查看更早的留言',e=>{
       e.target.disabled=true;send('page',{before:notes[0].id})
     })
   }else text(classes.inside()?'仅当前在同班教室的同学可见，离开教室后清空。':board?'仅本房间可见，活动结束后清空。最多保留 40 条。':'聊天临时可见，请勿发送电话、住址等个人信息。')
   for(const row of board?(campus()?notes:world.notes):classes.inside()?classChat:chat){
     if(blocked.has(row.author))continue
     const p=text('','message'),n=document.createElement('b')
     n.textContent=row.name+' · '+row.author;p.append(n,document.createTextNode(row.text))
     if(board&&campus()){
       const date=yanjiTime(row.stamp)
       text(date.day+'  '+date.clock,'soft',p)
     }
     if(board&&(campus()?row.mine:owner||row.author===me))btn('删除',()=>send('erase',{key:row.id}),p)
   }
   if(!board)$('chat').classList.remove('unread')
   feed.scrollTop=feed.scrollHeight
 }else if(name==='members'){
   text(classes.inside()?'金色标记同班，青色标记同届。':'靠近至 4 米内可邀请牵手或拥抱。移动或点「松开」结束。')
   for(const p of actors.values()){
     const line=document.createElement('div');line.className='line';feed.append(line)
     const dot=document.createElement('i');dot.className='dot';dot.style.background=palette[p.color]
     const span=document.createElement('span')
     span.textContent=p.name+' · '+p.id+(p.id===me?'（我）':'')+(p.id===world.host?' 房主':'')+(p.silenced?' 禁言':'')
     if(p.group){
       const rel=kinship(actors.get(me)?.group,p.group)
       if(rel)span.className=rel==='同班'?'classmate':'peer'
       span.textContent+='　'+(rel?rel+' · ':'')+classTitle(p.group)+(p.seat!=null?' · 教室':'')
     }
     line.append(dot,span)
     if(p.id===me)continue
     if(!classes.inside()&&p.seat==null)for(const [k,v] of [['hand','牵手'],['hug','拥抱']])btn(v,()=>send('ask',{id:p.id,kind:k}),line)
     btn(blocked.has(p.id)?'取消屏蔽':'屏蔽',()=>{if(blocked.has(p.id))blocked.delete(p.id);else blocked.add(p.id);showPanel(name)},line)
     if(owner){
       btn(p.silenced?'解除禁言':'禁言',()=>host('mute',p.id),line)
       btn('移出',()=>offer('移出 '+p.name+'？',()=>host('kick',p.id)),line)
     }
   }
   feed.scrollTop=old
 }else if(name==='share'){
   text(campus()?'邀请同伴从首页进入常驻校园，随时再来。':'把链接发给同伴即可加入。只分享给认识的人，房主可随时锁定房间。','message')
   if(['localhost','127.0.0.1'].includes(location.hostname))text('此地址只在当前电脑有效。局域网同游请用终端显示的局域网地址打开页面后再发邀请。')
   const field=document.createElement('input');field.value=url();field.readOnly=true;field.onclick=()=>field.select();feed.append(field)
   btn('复制邀请链接',async()=>{
     try{await navigator.clipboard.writeText(url());toast('邀请链接已复制')}
     catch{field.select();toast(document.execCommand('copy')?'已复制':'请手动复制选中的地址')}
   })
   if(!campus())text('房间码　'+room)
 }else{
   text('你是 '+actors.get(me).name+' · '+me+'　'+(campus()?'常驻校园 · 延吉 '+campusTime().clock:owner?'房主':'访客'),'message')
   text('WASD 行走 · Shift 加速 · 拖动环顾 · R 环视 · H 隐藏 · 回车聊天。手机左侧摇杆移动。')
   btn('流畅画质',()=>quality(.8));btn('标准画质',()=>quality(1.15));btn('高清画质',()=>quality(1.65))
   btn('恢复房间雪量',()=>{localSnow=null;syncUi()})
   if(owner){
    text('房主控制　·　全房间生效','message')
    btn(world.locked?'解除锁定':'锁定房间',()=>host('lock'))
    btn('雪量 · '+['停雪','小雪','大雪'][world.weather],()=>host('weather'))
    btn('天色 · '+['白昼','黄昏','夜晚'][world.time],()=>host('time'))
    btn('长阶集合',()=>host('gather'))
    btn('全员合影',()=>host('photo'))
    btn('结束活动',()=>offer('结束整场活动并清空留言？',()=>host('close')))
   }
   text('合影会临时排队取景，结束后各自回到原位，照片仅存在本机。')
   if(photoBlob)btn('保存最近的合影',download)
   btn(campus()?'离开校园':'离开房间',()=>offer('确认离开本次同游？',()=>leave()))
 }
}
function quality(v,quiet=false){window.detailScale=v;resize();fall.geometry.setDrawRange(0,v<1?9000:29600);if(!quiet)toast('画质已更新')}
for(const k of ['chat','members','wall','more','share'])$(k).onclick=()=>tab===k?closePanel():showPanel(k)
$('shut').onclick=closePanel
$('speak').onsubmit=e=>{
 e.preventDefault()
 const v=$('words').value.trim()
 if(v&&tab==='graduates'){classes.sendMessage(v);return}
 if(v){send(tab==='wall'?'note':'chat',{text:v});$('words').value=''}
}
$('greet').onclick=()=>send('wave')
$('seat').onclick=()=>send('sit')
$('throw').onclick=()=>send('ball')
$('cameraBtn').onclick=()=>world?.host===me?host('photo'):beginPhoto()
const soloSnow=$('snow').onclick
$('snow').onclick=()=>{
 if(!world)return soloSnow()
 localSnow=((localSnow??world.weather)+2)%3;syncUi();toast('本机 · '+['停雪','小雪','大雪'][localSnow])
}
canvas.addEventListener('pointerdown',closePanel)
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){figures.stop();closePanel()}
 if(e.key==='Enter'&&online&&!e.target.matches('input,button')){showPanel('chat');$('words').focus();e.preventDefault()}
})
window.stick={x:0,z:0}
const pad=$('joystick')
function point(e){
 const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2
 const r=Math.max(32,Math.hypot(x,z));window.stick={x:x/r,z:-z/r}
 pad.firstElementChild.style.transform='translate('+x/r*30+'px,'+z/r*30+'px)'
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);spin(false);point(e)}
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))point(e)}
pad.onlostpointercapture=()=>{window.stick={x:0,z:0};pad.firstElementChild.style.transform=''}
function download(){
 if(!photoBlob)return
 const a=document.createElement('a');a.download=photoName||'雪落二中-同游合影.jpg';a.href=URL.createObjectURL(photoBlob);a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function beginPhoto(group=''){
 if(photo||!world)return
 figures.stop();photoGroup=group;closePanel();spin(false);keys={};window.stick={x:0,z:0}
 body.classList.add('taking');photo=performance.now()+3200;$('counter').hidden=false
}
function draw(now,dt){
 if(!world){
   if(now-clientTime>500){
     const local=campusTime()
     $('localTime').textContent='延吉 '+local.clock+' · '+local.phase
     daylight=local.light;clientTime=now
   }
   const target=body.classList.contains('lobby')&&$('code').hidden?daylight:1
   uni.lightLevel.value+=(target-uni.lightLevel.value)*Math.min(1,dt*2)
   drawPeople(now,dt,me,null,false);return
 }
 const p=camera.position
 if(now-clientTime>500){
  const local=campusTime();daylight=local.light
  const s=Math.max(0,Math.floor((world.expires-Date.now()-clockOffset)/1000))
  $('members').querySelector('time').textContent=campus()?'延吉 '+local.clock:String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')
  clientTime=now
 }
 uni.lightLevel.value+=((campus()?daylight:[1.95,1,.09][world.time])-uni.lightLevel.value)*Math.min(1,dt*1.9)
 figures.draw(!photo&&!classes.inside())
 if(!photo&&classes.inside())return renderClass(now,dt,me,campusTime())
 if(online&&!classes.inside()&&now-lastMotion>=334){
   const data={x:Math.round(p.x*100),z:Math.round(p.z*100),a:Math.round(Math.atan2(Math.sin(yaw),Math.cos(yaw))*100),epoch}
   const key=JSON.stringify(data)
   if(key!==lastPacket){send('move',data);lastPacket=key}
   lastMotion=now
 }
 const pair=pairCenter(me)
 if(photo){
   restore={p:p.clone(),q:camera.quaternion.clone(),fov:camera.fov}
   const count=photoGroup?[...actors.values()].filter(p=>p.group===photoGroup).length:actors.size
   if(photoGroup&&now>=photo){
     renderer.setPixelRatio(1);renderer.setSize(1920,1080,false)
     renderer.getDrawingBufferSize(vp.value);camera.aspect=16/9
   }
   const width=Math.min(count,20)*.94+2
   const d=Math.max(6.3,width/(camera.aspect*.82))
   p.set(31,2.35+d*.073,-42+d);camera.lookAt(31,count>20?1.69:photoGroup?1.55:1.16,-42)
   camera.fov=48;camera.updateProjectionMatrix()
   $('counter').textContent=Math.max(1,Math.ceil((photo-now)/1000))
   if(now>=photo)saveFrame=true
 }else if(pair){
   restore={p:p.clone(),q:camera.quaternion.clone(),fov:camera.fov}
   const [x,y,z]=pair
   p.set(x,y+1.55,z-Math.max(3.4,2.8/camera.aspect))
   camera.lookAt(x,y+1,z);camera.fov=44;camera.updateProjectionMatrix()
 }else if(actors.get(me)?.pose==='sit'){
   restore={p:p.clone(),q:camera.quaternion.clone(),fov:camera.fov}
   p.y-=.52
 }
 drawPeople(now,dt,me,world,!!photo,photoGroup)
}
function after(){
 if(saveFrame){
   saveFrame=false;photo=0
   const subject=session
   const caption=photoGroup
   const source=caption?printPhoto(canvas,caption,campusTime().day,[...actors.values()].filter(p=>p.group===caption).length):canvas
   photoGroup=''
   if(caption)resize()
   source.toBlob(blob=>{
      if(blob&&world&&session===subject){photoName=caption?'雪落二中-'+classTitle(caption)+'-毕业照.jpg':'';photoBlob=blob;offer(caption?'毕业照已拍好，保存到本机？':'合影已拍好，保存到本机？',download)}
   },'image/jpeg',.95)
   body.classList.remove('taking');$('counter').hidden=true
 }
 if(restore){
   camera.position.copy(restore.p);camera.quaternion.copy(restore.q);camera.fov=restore.fov;camera.updateProjectionMatrix();restore=null
 }
}
window.campus={
 draw,after,busy:()=>classes.inside()||body.classList.contains('lobby')||!!photo||document.activeElement?.tagName==='INPUT'||(!!world&&!online),
 warp:i=>{if(!world)return false;if(!photo&&!classes.inside())send('warp',{view:i});return true}
}
setInterval(()=>{
 if(!online)return
 if(Date.now()-lastRecv>56000)socket.close()
 else send('ping')
},22000)
if(matchMedia('(pointer:coarse)').matches)quality(.8,true)
