import {snowSite,personalLimit,snowLimit,classTitle} from '/world.mjs'
import {actors} from './people.js'
import {drawField,pick,wool} from './sculpt.js'

const defaults={size:1,hat:0,face:0,scarf:0,title:'',memo:'',tag:false}
const distance=s=>Math.hypot(s.x-camera.position.x,s.z-camera.position.z)
const cleanStyle=s=>({size:s.size,hat:s.hat,face:s.face,scarf:s.scarf,title:s.title,memo:s.memo,tag:!!s.group})
export function snowUI({send,btn,text,offer,tab,show,close,self,blocked}){
 let items=[],revision=0,selected='',page='near',draft=null,placing=false,point=null,start=null
 const current=()=>items.find(s=>s.id===selected)
 const active=()=>tab()==='snowmen'
 const request=(action,data={})=>send('figure',{action,...data})
 const edit=(action,s,data={})=>request(action,{key:s.id,rev:s.rev,...data})
 const go=(which='near',id='')=>{
   stop();page=which;selected=id;show('snowmen')
 }
 const find=id=>go('detail',id)
 function stop(){
   placing=false;point=null;draft=null;document.body.classList.remove('placing')
 }
 function reset(list=[]){
   stop();items=list;revision++;selected='';page='near'
   drawField([],revision-1,false)
   if(active())close()
 }
 function openForm(s){
   selected=s?.id||'';page='form';draft=s?cleanStyle(s):{...defaults}
   if(!s)aim()
   show('snowmen')
 }
 function aim(){
   spin(false);pitch=-.14
   if(fov<38){fov=38;resize()}
 }
 function place(moving){
   const style=draft
   close();draft=style;aim()
   page=moving?'move':'new';placing=true;point=null
   $('adjustSnow').hidden=moving
   $('confirmSnow').textContent=moving?'移到这里':'放在这里'
   document.body.classList.add('placing')
 }
 function target(){
   const x=point?.x??camera.position.x+Math.sin(yaw)*5.1
   const z=point?.z??camera.position.z-Math.cos(yaw)*5.1
   const s=page==='move'?current():draft
   if(!s)return null
   return {...s,id:selected,x:Math.round(x*100)/100,z:Math.round(z*100)/100,
     angle:Math.atan2(camera.position.x-x,camera.position.z-z),step:s.step||3}
 }
 function error(s){
   if(distance(s)<1.5||distance(s)>8.5)return '请选身边 1.5 到 8.5 米内的空地'
   return snowSite(s.x,s.z,items,s.id,s.size)
 }
 function draw(visible){
   const preview=placing||active()&&page==='form'&&!selected?target():null
   const reason=preview?error(preview):''
   if(placing){
     const message=reason||'拖动环顾或点选雪地，绿色圆环内可以放置'
     if($('siteHint').textContent!==message)$('siteHint').textContent=message
     $('confirmSnow').disabled=!!reason||!preview
   }
   drawField(items,revision,visible,preview,!reason)
 }
 $('confirmSnow').onclick=()=>{
   const s=target()
   if(!s||error(s))return
   if(page==='move')edit('move',current(),{x:s.x,z:s.z})
   else request('create',{...draft,x:s.x,z:s.z})
 }
 $('adjustSnow').onclick=()=>{
   const style=draft;stop();draft=style;page='form';show('snowmen')
 }
 $('cancelSnow').onclick=()=>go(selected?'detail':'near',selected)
 $('followSnow').onclick=()=>{point=null;aim()}
 $('buildSnow').onclick=()=>active()?close():go()
 canvas.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY]})
 canvas.addEventListener('pointerup',e=>{
   if(!self()||self().seat!=null||!start||document.body.classList.contains('taking')||$('ui').classList.contains('hide'))return
   if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>5){point=null;return}
   const hit=pick(e,items,placing)
   if(placing){
     if(hit&&distance(hit)<12)point=hit
     else toast('请点脚下或前方的雪地')
   }else if(hit)find(hit.id)
 })
 function receive(m){
   if(m.t==='figureInvite'){
     const s=items.find(i=>i.id===m.key),p=actors.get(m.id)
     if(s&&p&&!blocked(p.id))offer(p.name+' 邀你一起堆「'+s.title+'」，去看看？',()=>edit('visit',s))
     return true
   }
   if(m.t!=='figure')return false
   const {item:s,action}=m,i=items.findIndex(n=>n.id===s.id)
   if(action==='remove'){if(i!==-1)items.splice(i,1)}
   else if(i<0)items.push(s)
   else items[i]=s
   revision++
   if(m.by===self()?.id){
     if(action==='remove'){go('mine');toast('雪人已拆除')}
     else{
       find(s.id)
       toast(action==='create'?'底座就位，再堆两层吧':action==='build'?s.step===3?'雪人堆好了！':'再加一个脑袋吧':action==='move'?'已搬到新位置':'已保存装扮')
     }
   }else if(selected===s.id&&action==='remove'&&(active()||placing)){
     go();toast('这位雪人已经离开了')
   }else if(active()&&page!=='form'&&page!=='invite')show('snowmen')
   return true
 }
 function tabs(){
   const box=document.createElement('div');box.className='tabs';$('feed').append(box)
   for(const [k,v] of [['near','附近'],['mine','我的'],['class','班级专区']]){
     if(k==='class'&&!self().group)continue
     const b=btn(v,()=>go(k),box)
     if(page===k)b.className='selected'
   }
 }
 function main(label,fn,id){
   const b=btn(label,fn);b.id=id;b.className='join';return b
 }
 function list(){
   const mine=items.filter(s=>s.mine)
   const rows=(page==='mine'?mine:page==='class'?items.filter(s=>s.group===self().group):items).slice().sort((a,b)=>distance(a)-distance(b))
   text('我的 '+mine.length+' / '+personalLimit+'　·　场上 '+items.length+' / '+snowLimit+'　·　点雪人可查看')
   const add=main('＋  新建雪人',()=>openForm(),'snowNew')
   add.disabled=mine.length>=personalLimit||items.length>=snowLimit
   if(add.disabled)text('名额已满，可在「我的」中移动或拆除。')
   tabs()
   if(page==='class')text(classTitle(self().group)+' · 创建时勾选「班级纪念」，作品就会出现在这里。')
   if(!rows.length)text(page==='mine'?'这里还没有你的作品。':'还没有雪人。选块空地，堆一个吧。')
   for(const s of rows){
     const line=document.createElement('div');line.className='line';$('feed').append(line)
     const dot=document.createElement('i');dot.className='dot';dot.style.background=wool[s.scarf];line.append(dot)
     const label=document.createElement('span');label.textContent=s.title+(s.mine?' · 我':'')+'　'+Math.round(distance(s))+' m';line.append(label)
     const b=btn(s.step===3?'查看':'接力 '+s.step+'/3',()=>find(s.id),line)
     b.className='snowRow'
   }
 }
 function form(){
   const s=current()
   const field=(k,hint,max)=>{
     const input=document.createElement('input')
     input.placeholder=hint;input.setAttribute('aria-label',hint);input.maxLength=max;input.value=draft[k]
     input.id='snow-'+k;input.className='snowInput'
     input.oninput=()=>{draft[k]=input.value};$('feed').append(input)
   }
   field('title','雪人名字（选填）',12);field('memo','留一句话，所有人可见（选填）',36)
   function select(key,title,labels){
     const row=document.createElement('div');row.className='snowChoices';row.append(title);$('feed').append(row)
     const choose=i=>{
       draft[key]=i
       Array.from(row.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
     }
     labels.forEach((v,i)=>{
       const b=btn(key==='scarf'?'':v,()=>choose(i),row)
       b.type='button';b.title=v;b.setAttribute('aria-label',v)
       if(key==='scarf'){b.className='swatch';b.style.background=wool[i]}
     })
     choose(draft[key])
   }
   select('size','大小',['小巧','标准','高大'])
   select('hat','帽子',['绒帽','礼帽','兔耳','耳罩'])
   select('face','表情',['微笑','眨眼','惊喜'])
   select('scarf','围巾',['红色','松绿','宝蓝','橘黄','紫色','粉色'])
   if(self().group){
     const tag=document.createElement('label'),check=document.createElement('input');tag.className='snowTag'
     check.type='checkbox';check.checked=draft.tag;check.onchange=()=>draft.tag=check.checked
     tag.append(check,'班级纪念 · '+classTitle(self().group));$('feed').append(tag)
   }
   main(s?'保存装扮':'选择位置',()=>s?edit('edit',s,draft):place(false),'chooseSpot')
   btn('返回',()=>s?find(s.id):go())
 }
 function panel(){
   $('speak').hidden=true
   const s=current()
   $('panelTitle').textContent=page==='form'?s?'装扮雪人':'新建雪人':page==='invite'?'邀请同伴':'堆雪人'
   if(page==='form'){form();return}
   if(!s){list();return}
   if(page==='invite'){
     text('同伴同意后，会来到这位雪人的身边。')
     const candidates=[...actors.values()].filter(p=>p!==self()&&p.seat==null&&!blocked(p.id))
     if(!candidates.length)text('操场上暂时没有同伴，你也可以自己堆完。')
     for(const p of candidates)btn('邀请 '+p.name+' · '+p.id,()=>{edit('invite',s,{target:p.id});find(s.id)})
     btn('返回',()=>find(s.id));return
   }
   const card=document.createElement('div');card.className='classCard snowCard';$('feed').append(card)
   const name=document.createElement('strong');name.textContent=s.title;card.append(name)
   if(s.memo)text(s.memo,'message',card)
   text('来自 '+s.author+(s.group?' · '+classTitle(s.group):''),'soft',card)
   text(['','底座 · 1/3','身体 · 2/3','已堆好 · 3/3'][s.step]+'　·　距离 '+Math.round(distance(s))+' 米')
   if(s.step<3&&distance(s)<=9){
     main(s.step===1?'堆上身体':'完成雪人',()=>edit('build',s),'growSnow')
     btn('邀请一起堆',()=>go('invite',s.id))
   }
   btn('到它身边',()=>edit('visit',s))
   if(s.mine){
     btn('改装',()=>openForm(s))
     btn('移动',()=>place(true))
     btn('拆除',()=>offer('确认拆除「'+s.title+'」？',()=>edit('remove',s)))
   }
   btn('全部雪人',()=>go())
 }
 return {receive,panel,reset,draw,stop,find,placing:()=>placing}
}
