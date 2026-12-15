import {snowAt,snowSite,personalLimit,snowLimit,surface} from './world.mjs'

const identity=p=>p.owner||p.secret
const distance=(p,s)=>Math.hypot(p.x-s.x,p.z-s.z)
const defaults={size:1,hat:0,scarf:0,face:0,title:'小雪',memo:'',group:''}
function outfit(m,p,clean){
 for(const [field,n] of Object.entries({size:3,hat:4,scarf:6,face:3})){
   if(!Number.isInteger(m[field])||m[field]<0||m[field]>=n)return null
 }
 const {size,hat,scarf,face}=m
 return {size,hat,scarf,face,title:clean(m.title,12)||defaults.title,memo:clean(m.memo,36),
   group:m.tag===true&&p.group?p.group:''}
}
export class Snowfield {
 constructor(room){
   this.room=room
   const {state:s,book}=room
   this.items=book?book.snowList():s.figures||[]
   if(s.snow>0&&!this.items.some(s=>s.id==='winter')){
     const item={...defaults,x:snowAt[0],z:snowAt[1],angle:0,id:'winter',title:'初雪纪念',author:'二中同游',owner:'',step:s.snow,rev:1}
     book?.putSnow(item)
     this.items.push(item)
   }
   if(!book)s.figures=this.items
 }
 visible(item,p){
   const {owner,...data}=item
   return {...data,mine:owner===identity(p)}
 }
 list(p){return this.items.map(i=>this.visible(i,p))}
 broadcast(item,p,action){
   this.room.changed=true
   for(const q of this.room.active){
     this.room.send(q.conn,{t:'figure',item:this.visible(item,q),action,by:p.id})
   }
 }
 act(p,m,clean,cool){
   const {room,items}=this
   const tip=text=>room.send(p.conn,{t:'tip',text})
   const a=m.action,old=items.find(s=>s.id===m.key)
   if(!['create','build','edit','move','remove','visit','invite'].includes(a))return
   if(a==='create'&&m.key!=null)return
   if(a!=='create'&&!old)return tip('雪人已被移走')
   if(a==='visit'){
     if(cool('warp',650))return
     for(let i=0;i<12;i++){
       const angle=old.angle+i*Math.PI/6,x=old.x+Math.sin(angle)*4.8,z=old.z+Math.cos(angle)*4.8
       if(surface(x,z)!==0||items.some(s=>Math.hypot(s.x-x,s.z-z)<1.1))continue
       room.unpair(p);room.all({t:'profile',user:room.info(p)})
       Object.assign(p,{x,z,a:Math.atan2(old.x-x,z-old.z),credit:1,moveAt:Date.now(),epoch:p.epoch+1})
       room.send(p.conn,{t:'snap',pos:room.pos(p),pitch:-.16,epoch:p.epoch,figure:old.id})
       room.dirty.add(p);room.changed=true;return
     }
     return tip('周围太挤了，请步行靠近')
   }
   if(p.silenced&&a!=='remove')return tip('暂时无法使用这个功能')
   if(a==='invite'){
     const q=room.peers.get(m.target)
     if(!q?.conn||p===q||q.seat!=null||old.step===3||distance(p,old)>9)return tip('请靠近未完成的雪人，并选择在操场上的同伴')
     if(cool('inviteFigure',3500))return tip('请稍后再邀请')
     room.send(q.conn,{t:'figureInvite',id:p.id,key:old.id});return tip('已发出邀请')
   }
   if(old&&a!=='build'&&old.owner!==identity(p))return tip('只有创建者可以操作')
   if(old&&m.rev!==old.rev)return tip('雪人已更新，请重新选择')
   if(cool('sculpt',280))return tip('请稍后再试')
   if(a==='remove'){
     room.book?.removeSnow(old.id)
     items.splice(items.indexOf(old),1);this.broadcast(old,p,a);return
   }
   let item
   if(a==='build'){
     if(distance(p,old)>9)return tip('请靠近雪人再堆')
     if(old.step>=3)return tip('雪人已经堆好')
     item={...old,step:old.step+1}
   }else{
     if(a==='create'){
       if(items.length>=snowLimit)return tip('雪人已满，暂时不能新建')
       if(items.filter(s=>s.owner===identity(p)).length>=personalLimit)return tip('已有 3 个雪人，可移动或拆除后再建')
       item={id:crypto.randomUUID().replaceAll('-',''),owner:identity(p),author:p.name,step:1}
     }else item={...old}
     if(a!=='move'){
       const style=outfit(m,p,clean)
       if(!style)return tip('请重新选择装饰')
       Object.assign(item,style)
     }
     if(a!=='edit'){
       if(!Number.isFinite(m.x)||!Number.isFinite(m.z)||Math.hypot(m.x-p.x,m.z-p.z)>9)return tip('请在身边 9 米内的空地放置')
       item.x=Math.round(m.x*100)/100;item.z=Math.round(m.z*100)/100
       item.angle=Math.atan2(p.x-item.x,p.z-item.z)
     }
     const reason=snowSite(item.x,item.z,items,item.id,item.size)
     if(reason)return tip(reason)
   }
   item.rev=(old?.rev||0)+1
   room.book?.putSnow(item)
   if(old)items[items.indexOf(old)]=item
   else items.push(item)
   this.broadcast(item,p,a)
 }
}
