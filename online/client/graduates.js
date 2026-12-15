import {classId,classTitle,yanjiTime} from '/world.mjs'
import {actors,badges,palette} from './people.js'
import {indoors,setView,pickDesk} from './schoolroom.js'

const key='yanbian.graduates.v1'
export function registration(){
 if(!$('joinClass').checked)return
 const year=$('year').value.trim(),section=$('section').value.trim()
 return classId(year,section)?{year,section}:null
}
function fill(group){
 $('joinClass').checked=!!group
 $('year').value=group.slice(0,4);$('section').value=group.slice(5)
 $('classFields').hidden=!group
}
$('joinClass').onchange=()=>{
 $('classFields').hidden=!$('joinClass').checked
 if($('joinClass').checked)$('year').focus()
 else try{localStorage.removeItem(key)}catch{}
}
try{
 const pref=JSON.parse(localStorage.getItem(key))
 if(pref?.group){fill(pref.group);$('nick').value=pref.nick||''}
}catch{}
const invited=new URLSearchParams(location.search).get('grad')
if(invited&&classId(invited.slice(0,4),invited.slice(5))===invited){
 fill(invited)
 $('joinClass').checked=false
 $('optional').textContent='确认加入 '+classTitle(invited)
}
const invalid='请输入四位毕业年份和班级代号（1 至 8 个汉字、字母或数字）'
export function createClassUI({send,btn,text,offer,self,tab,close,show,photo,blocked}){
 let page='home',rows=[],more=false,group='',lastSeat=null
 const active=()=>tab()==='graduates'
 const inside=()=>self()?.seat!=null
 const refresh=()=>{
   if(active()&&['visits','album'].includes(page))send('classPage',{kind:page})
 }
 function go(which='home'){
   page=which;rows=[];more=false;$('words').value=''
   show('graduates');refresh()
 }
 $('graduates').onclick=()=>active()?close():go()
 const cameras=['fullRoom','myDesk','podium']
 function view(i){
   close();setView(i)
   cameras.forEach((v,n)=>$(v).classList.toggle('on',n===i))
 }
 cameras.forEach((v,i)=>$(v).onclick=()=>view(i))
 $('backYard').onclick=()=>send('desk',{seat:-1})
 $('classWave').onclick=()=>send('wave')
 $('classPhoto').onclick=()=>photo(group)
 let start=null
 canvas.addEventListener('pointerdown',e=>{start=inside()?[e.clientX,e.clientY]:null})
 canvas.addEventListener('pointerup',e=>{
   if(!inside()||!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5||bodyHidden())return
   const seat=pickDesk(e)
   if(seat!=null&&seat!==self().seat)send('desk',{seat})
 })
 function bodyHidden(){return document.body.classList.contains('taking')||$('ui').classList.contains('hide')}
 function remember(){
   fill(group);$('optional').textContent='选填'
   try{
     if(group)localStorage.setItem(key,JSON.stringify({group,nick:$('nick').value.trim()}))
     else localStorage.removeItem(key)
   }catch{}
 }
 function sync(welcome=false){
   const p=self()
   badges(p?.id)
   group=p?.group||''
   if(welcome){
     page='home';rows=[];more=false
     if(p&&group)remember()
   }
   const seat=p?.seat??null
   if(seat!==lastSeat||welcome){
     lastSeat=seat;indoors(inside())
     if(inside()){
       view(0)
       $('deskHint').textContent=classTitle(group)+' · '+(seat+1)+' 号　拖动环顾，点空桌换座'
     }else if(!welcome)close()
   }
   if(active()&&['home','seats'].includes(page)&&group)show('graduates')
 }
 function receive(m){
   if(m.t==='enrolled'){
     group=m.group;remember();go()
     toast(group?'已加入 '+classTitle(group):'已退出班级并删除个人记录')
   }else if(m.t==='classPage'){
     if(active()&&m.kind===page&&m.group===group){
       const pos=$('feed').scrollTop
       rows=m.before?[...rows,...m.rows]:m.rows;more=m.more
       show('graduates');if(m.before)$('feed').scrollTop=pos
     }
   }else if(m.t==='classUpdate'){
     if(page===m.kind||m.kind==='all')refresh()
   }else if(m.t==='signed'){
     if(active()&&page==='album')$('words').value=''
     toast(m.removed?'已删除寄语':'已写入班级纪念册')
   }else return false
   return true
 }
 function form(){
   text('自愿填写，昵称和班级标识在校园内公开。同班可查看返校记录和寄语。按代号加入，无身份验证。')
   const f=document.createElement('form');$('feed').append(f)
   const fields=document.createElement('div');fields.className='fields';f.append(fields)
   const input=(id,hint,v,n)=>{
     const el=document.createElement('input')
     el.id=id;el.placeholder=hint;el.value=v;el.maxLength=n;el.required=true
     el.setAttribute('aria-label',hint);fields.append(el);return el
   }
   const y=input('editYear','毕业年份',group.slice(0,4),4);y.inputMode='numeric'
   const s=input('editCode','班级代号',group.slice(5),10)
   const save=btn(group?'确认换班':'加入毕业班',null,f)
   save.type='submit';save.className='join'
   f.onsubmit=e=>{
     e.preventDefault()
     const year=y.value.trim(),section=s.value.trim()
     if(!classId(year,section))return toast(invalid)
     send('enroll',{year,section})
   }
   if(group){
     text('换班会保留原班记录。如需清除，请先退出原班。')
     btn('取消',()=>go())
     btn('退出并清除记录',()=>offer('删除本浏览器在本班的返校记录和寄语，退出班级？',()=>send('enroll',{forget:true})))
   }
 }
 function panel(){
   const feed=$('feed')
   $('panelTitle').textContent=group?'我的毕业班':'毕业班'
   $('speak').hidden=true
   if(!group||page==='edit'){form();return}
   const peers=[...actors.values()].filter(p=>p.group===group)
   const card=document.createElement('div');card.className='classCard';feed.append(card)
   const heading=document.createElement('strong');heading.textContent=classTitle(group);card.append(heading)
   text(peers.length+' 人在线　·　'+peers.filter(p=>p.seat!=null).length+' 人在教室','soft',card)
   const tabs=document.createElement('div');tabs.className='tabs';feed.append(tabs)
   for(const [k,v] of [['home','班级'],['album','纪念册'],['visits','返校簿'],['seats','选座']]){
     const b=btn(v,()=>go(k),tabs);if(k===page)b.className='selected'
   }
   if(page==='home'){
     btn(inside()?'回到操场':'进入教室',()=>send('desk',{seat:inside()?-1:'auto'})).className='join'
     btn('拍毕业照',()=>photo(group))
     btn('邀请同班',()=>go('invite'))
     if(!inside())btn('班级设置',()=>go('edit'))
     text('毕业照只收录当前在线的本班角色，照片保存在本机。')
     for(const p of peers){
       const line=document.createElement('div');line.className='line';feed.append(line)
       const dot=document.createElement('i');dot.className='dot';dot.style.background=palette[p.color];line.append(dot)
       const member=document.createElement('span');member.textContent=p.name+(p.id===self().id?'（我）':'');line.append(member)
       line.append(p.seat==null?'操场':(p.seat+1)+' 号座')
     }
   }else if(page==='invite'){
     text('链接会预填届别和班级，需由对方确认加入。请只分享给熟悉的同伴。')
     if(['localhost','127.0.0.1'].includes(location.hostname))text('本机地址仅可在这台电脑打开。跨设备请从局域网入口邀请。')
     const field=document.createElement('input');field.readOnly=true;field.value=location.origin+'/?grad='+encodeURIComponent(group)
     field.onclick=()=>field.select();feed.append(field)
     btn('复制班级邀请',async()=>{
       try{await navigator.clipboard.writeText(field.value);toast('已复制班级邀请')}
       catch{field.select();toast(document.execCommand('copy')?'已复制':'请手动复制')}
     })
   }else if(page==='seats'){
     text('黑板在前方。青色是同学，金色是自己，点空座即可入座。')
     const map=document.createElement('div');map.className='desks';feed.append(map)
     for(let seat=0;seat<100;seat++){
       const occupant=peers.find(p=>p.seat===seat)
       const b=btn(String(seat+1),()=>send('desk',{seat}),map)
       if(occupant){b.disabled=true;b.title=occupant.name;if(occupant.id===self().id)b.className='mine'}
     }
   }else{
     const album=page==='album'
     if(album){
       $('speak').hidden=false;$('words').maxLength=120;$('words').placeholder='写给同班同学的寄语'
       text('每个浏览器在本班留一页，重写会更新原页。请不要留下联系方式或真实身份。')
     }else text('回过教室或操场的同学，按首次加入顺序排列。日期为最近一次返校。')
     if(!rows.length)text(album?'第一页还空着，写下你的寄语吧。':'正在翻开返校簿…')
     for(const row of rows){
       if(blocked(row.author))continue
       const day=yanjiTime(row.stamp).day
       if(album){
         const letter=document.createElement('div');letter.className='inscription';letter.textContent=row.text
         const credit=document.createElement('small');credit.textContent=row.name+'　'+day;letter.append(credit)
         if(row.mine){
           btn('编辑',()=>{$('words').value=row.text;$('words').focus()},letter)
           btn('删除',()=>offer('从本班纪念册删除你的寄语？',()=>send('inscribe',{erase:true})),letter)
         }
         feed.append(letter)
       }else text(row.name+(row.mine?'（我）':'')+'　·　'+day,'message')
     }
     if(more)btn('下一页',e=>{e.target.disabled=true;send('classPage',{kind:page,before:rows.at(-1).id})})
   }
 }
 return {panel,receive,sync,inside,invalid,sendMessage:v=>{if(page==='album')send('inscribe',{text:v})}}
}

// A local keepsake; no image is posted to the server.
export function printPhoto(source,group,date,count){
 const paper=document.createElement('canvas')
 paper.width=1920;paper.height=1290
 const ctx=paper.getContext('2d')
 ctx.fillStyle='#f6f1e5';ctx.fillRect(0,0,1920,1290)
 ctx.drawImage(source,38,38,1844,1037)
 ctx.textAlign='center';ctx.fillStyle='#26394c';ctx.font='54px STZhongsong,SimSun,serif'
 ctx.fillText('延边第二中学　·　'+classTitle(group)+'　毕业留念',960,1167,1770)
 ctx.fillStyle='#846645';ctx.font='28px sans-serif';ctx.fillText('雪落二中　　 /　　 '+date+'　　 /　　 '+count+' 人重聚',960,1233)
 return paper
}
