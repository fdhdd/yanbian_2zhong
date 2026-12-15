import test from 'node:test'
import assert from 'node:assert/strict'
import {Room,token,lifetime} from '../room.mjs'
import {surface,allowed,destination} from '../world.mjs'
function join(r,data={}){
 const c={readyState:1,log:[],send(s){this.log.push(JSON.parse(s))},
   close(code){this.readyState=3;this.code=code},
   emit(t,args={}){r.receive(this,JSON.stringify({t,...args}))}}
 c.emit('join',data)
 c.w=c.log[0]
 return c
}
test('100 distinct seats, private resume keys, overflow and vacancy',()=>{
 const r=new Room(token())
 const first=join(r)
 for(let i=1;i<100;i++)join(r)
 assert.equal(new Set(r.active.map(p=>p.slot)).size,100)
 assert.equal(join(r).code,4008)
 assert.ok(!JSON.stringify(r.active[99].conn.w).includes(first.w.resume))
 first.emit('bye')
 assert.equal(join(r).w.id,101)
 assert.equal(r.state.host,2)
})
test('lock, reconnect, grace period and new host',()=>{
 const r=new Room(token()),a=join(r),b=join(r)
 b.emit('host',{action:'lock'})
 assert.equal(r.state.locked,false)
 a.emit('host',{action:'lock'})
 r.leave(a)
 assert.equal(join(r).code,4003)
 const resumed=join(r,{resume:a.w.resume})
 assert.equal(resumed.w.id,1)
 assert.equal(resumed.w.world.host,1)
 r.leave(resumed)
 r.tick(Date.now()+31000)
 assert.equal(r.state.host,2)
 assert.equal(join(r,{resume:a.w.resume}).code,4003)
})
test('message limits, moderation and isolated room state',()=>{
 const r=new Room(token()),a=join(r),b=join(r,{name:'   猫\n猫   '}),c=join(r)
 assert.equal(r.active[1].name,'猫 猫')
 b.emit('chat',{text:'雪'.repeat(160)})
 b.emit('chat',{text:'重复'})
 assert.equal(r.chat.length,1)
 assert.equal(r.chat[0].text.length,100)
 b.emit('note',{text:'相约'})
 const key=r.state.notes[0].id
 c.emit('erase',{key})
 assert.equal(r.state.notes.length,1)
 a.emit('erase',{key})
 assert.equal(r.state.notes.length,0)
 a.emit('host',{action:'mute',id:3})
 c.emit('chat',{text:'隐藏'})
 assert.equal(r.chat.length,1)
 assert.equal(join(new Room(token())).w.chat.length,0)
})
test('bounded motion, stale packet rejection, stair surface, warp validity',()=>{
 const r=new Room(token()),a=join(r),p=r.active[0]
 a.emit('move',{epoch:1,x:200,z:-7000,a:0})
 assert.equal(a.log.at(-1).t,'snap')
 assert.equal(p.z,39.4)
 a.emit('warp',{view:4})
 const z=p.z
 a.emit('move',{epoch:1,x:200,z:3940,a:0})
 assert.equal(p.z,z)
 assert.ok(allowed([20,-49],20,-57))
 assert.equal(surface(20,-57),2.1)
 assert.ok(!allowed([20,-49],20,-72))
 for(let i=0;i<8;i++)for(let j=0;j<100;j++)assert.notEqual(surface(...destination(i,j)),null)
})
test('gates, monument and exercise lane share walkable paths with the pitch',()=>{
 for(const x of [17.8,29.2]){
  assert.ok(allowed([x,136],x,64))
  assert.ok(allowed([x,64],23.5,64)&&allowed([23.5,64],23.5,39))
 }
 assert.ok(!allowed([23.5,136],23.5,39))
 assert.ok(!allowed([16,105],16,95))
 assert.ok(allowed([-115,48],-55,48))
 assert.ok(!allowed([-115,45],-55,45))
 assert.ok(allowed([84.36,31],84.36,11))
 assert.ok(!allowed([84.36,20],81,20))
 for(const i of [5,6,7]){
  const slots=new Set(Array.from({length:100},(_,j)=>destination(i,j).slice(0,2).map(v=>v.toFixed(2)).join()))
  assert.equal(slots.size,100)
 }
})
test('nearby actions require a matching offer and consent; hug ends',()=>{
 const r=new Room(token()),a=join(r),b=join(r)
 a.emit('ask',{id:2,kind:'hug'})
 assert.equal(a.log.at(-1).t,'tip')
 a.emit('warp',{view:4});b.emit('warp',{view:4})
 b.emit('accept',{id:1})
 assert.equal(r.active[1].pair,0)
 a.emit('ask',{id:2,kind:'hug'})
 const {key}=b.log.at(-1)
 assert.ok(key)
 b.emit('accept',{id:1,key})
 assert.equal(r.active[0].pose,'hug')
 r.tick(Date.now()+4000)
 assert.equal(r.active[1].pair,0)
})
const creation={action:'create',hat:2,scarf:0,face:1,size:1,x:4,z:34,title:'小白'}
test('collaborative snowman, snapshot restoration, expiry',()=>{
 const r=new Room(token()),a=join(r),b=join(r)
 a.emit('figure',creation)
 const key=a.log.at(-1).item.id
 assert.equal(b.log.at(-1).item.mine,false)
 b.emit('figure',{action:'build',key,rev:1})
 r.active[0].limits.sculpt=0
 a.emit('figure',{action:'build',key,rev:2})
 a.emit('note',{text:'一场雪'})
 const restored=new Room(r.code,structuredClone(r.save()))
 const c=join(restored,{resume:a.w.resume})
 assert.equal(c.w.world.notes.length,1)
 assert.equal(c.w.figures[0].step,3);assert.ok(c.w.figures[0].mine)
 restored.tick(Date.now()+lifetime+1)
 assert.equal(c.code,4004)
})
test('reject excessive traffic and malformed frames',()=>{
 const r=new Room(token()),a=join(r),b=join(r)
 for(let i=0;i<17;i++)a.emit('ping')
 r.receive(b,'{')
 assert.equal(a.code,4001)
 assert.equal(b.code,4001)
})

import {DatabaseSync} from 'node:sqlite'
import {CampusBook} from '../book.mjs'
import {yanjiTime} from '../world.mjs'

test('campus stays open for years, nobody can lock or retire the campus',()=>{
 const db=new DatabaseSync(':memory:')
 const book=new CampusBook((sql,...params)=>db.prepare(sql).all(...params))
 const r=new Room('campus',null,book),a=join(r)
 assert.equal(r.expired(Date.now()+365*24*lifetime),false)
 for(const action of ['lock','close','time','reset'])a.emit('host',{action})
 assert.equal(r.state.locked,false)
 assert.equal(r.state.host,0)
 assert.equal(r.state.expires,null)
 assert.equal(r.state.time,'auto')
 a.emit('figure',creation)
 const another=new Room('campus',null,book)
 const b=join(another)
 assert.ok(b.w.id>a.w.id)
 assert.equal(b.w.figures[0].step,1)
 db.close()
})
test('older campus notes remain readable, no disclosure of author key, delete only as author',()=>{
 const db=new DatabaseSync(':memory:')
 const book=new CampusBook((sql,...params)=>db.prepare(sql).all(...params))
 const r=new Room('campus',null,book),owner=token(),a=join(r,{owner}),b=join(r)
 a.emit('note',{text:'第一条'})
 const key=b.log.at(-1).row.id
 b.emit('erase',{key})
 for(let i=0;i<42;i++)book.write(r.active[0],String(i),Date.now())
 const all=[]
 let before=0
 do{
   b.emit('page',{before})
   const page=b.log.at(-1)
   all.unshift(...page.rows)
   assert.ok(page.rows.every(row=>!row.mine))
   before=page.more?page.rows[0].id:0
 }while(before)
 assert.equal(all.length,43)
 assert.equal(all[0].text,'第一条')
 assert.ok(!JSON.stringify(b.log).includes(owner))
 const other=join(r,{owner})
 other.emit('erase',{key})
 assert.equal(book.page(owner,key+1).rows.length,0)
 db.close()
})
test('Yanji clock follows UTC+8, winter noon, midnight and seasonal sunrise',()=>{
 const at=(month,h)=>yanjiTime(Date.UTC(2026,month,21,h-8))
 assert.equal(at(11,0).clock,'00:00')
 assert.equal(at(11,0).day,'2026-12-21')
 assert.equal(at(11,0).phase,'夜晚')
 assert.equal(at(11,12).phase,'白昼')
 assert.ok(at(5,5).light>at(11,5).light)
})

import {classId,kinship} from '../world.mjs'
function school(){
 const db=new DatabaseSync(':memory:')
 const book=new CampusBook((sql,...params)=>db.prepare(sql).all(...params))
 return {db,book,r:new Room('campus',null,book)}
}
const grad={year:'2020',section:'03班'}
test('class label, anonymous opt-out and separation from invitation rooms',()=>{
 const {db,r}=school()
 assert.equal(classId('2020','高三（３）班'),'2020-3')
 assert.equal(kinship('2020-3','2020-2'),'同届')
 assert.equal(kinship('2020-3','2020-3'),'同班')
 assert.equal(kinship('2021-3','2020-3'),'')
 for(const section of ['0班','', '<script>', 'A'.repeat(9)])assert.equal(join(r,{grad:{...grad,section}}).code,4013)
 assert.equal(join(r).w.users[0].group,'')
 assert.equal(join(new Room(token()),{grad}).code,4013)
 db.close()
})
test('rosters and yearbooks are isolated, updates replace one entry and survive new sessions',()=>{
 const {db,book,r}=school()
 const owner=token(),a=join(r,{owner,grad,name:'晚雪'}),b=join(r,{grad}),other=join(r,{grad:{...grad,section:'2'}})
 const seen=other.log.length
 a.emit('inscribe',{text:'那年冬天'})
 assert.equal(other.log.length,seen)
 other.emit('classPage',{group:'2020-3',kind:'album'})
 assert.equal(other.log.at(-1).rows.length,0)
 b.emit('inscribe',{erase:true,owner})
 b.emit('classPage',{kind:'album'})
 assert.equal(b.log.at(-1).rows[0].text,'那年冬天')
 assert.ok(!b.log.at(-1).rows[0].mine)
 assert.ok(!JSON.stringify(b.log).includes(owner))
 const newRoom=new Room('campus',null,book),again=join(newRoom,{owner,grad})
 again.emit('classPage',{kind:'visits'})
 assert.equal(again.log.at(-1).rows.length,2)
 again.emit('classPage',{kind:'album'})
 assert.ok(again.log.at(-1).rows[0].mine)
 again.emit('inscribe',{text:'重逢'})
 again.emit('classPage',{kind:'album'})
 assert.deepEqual(again.log.at(-1).rows.map(p=>p.text),['重逢'])
 again.emit('enroll',{forget:true})
 assert.equal(book.classPage({owner,group:'2020-3'},'album',0).rows.length,0)
 assert.equal(book.classPage({owner,group:'2020-3'},'visits',0).rows.length,1)
 db.close()
})
test('seats, classroom messages, wave and reconnection respect physical and class boundaries',()=>{
 const {db,r}=school()
 const a=join(r,{grad}),b=join(r,{grad}),other=join(r,{grad:{...grad,section:'A'}}),outside=join(r,{grad})
 a.emit('desk',{seat:19});b.emit('desk',{seat:19})
 assert.equal(b.log.at(-1).t,'tip')
 b.emit('desk',{seat:'auto'});other.emit('desk',{seat:19})
 assert.equal(r.active[2].seat,19)
 const counts=[other.log.length,outside.log.length]
 a.emit('chat',{text:'第一排'});assert.equal(b.log.at(-1).t,'classChat')
 a.emit('wave');assert.equal(b.log.at(-1).t,'wave')
 assert.deepEqual([other.log.length,outside.log.length],counts)
 assert.equal(r.chat.length,0)
 r.leave(a)
 b.emit('desk',{seat:19})
 const back=join(r,{resume:a.w.resume})
 assert.equal(r.clients.get(back).seat,null)
 assert.equal(r.clients.get(back).group,'2020-3')
 db.close()
})
test('100 classmates can choose unique desks, visitors paginate',()=>{
 const {db,r}=school()
 for(let i=0;i<100;i++)join(r,{grad}).emit('desk',{seat:'auto'})
 assert.equal(new Set(r.active.map(p=>p.seat)).size,100)
 const a=r.active[0].conn
 a.emit('classPage',{kind:'visits'})
 const first=a.log.at(-1)
 assert.equal(first.rows.length,20);assert.ok(first.more)
 a.emit('classPage',{kind:'visits',before:first.rows.at(-1).id})
 assert.equal(a.log.at(-1).rows[0].id,80)
 db.close()
})

test('legacy snowman migrates once, with no new owner, and can be finished',()=>{
 const {db,book}=school()
 db.exec('UPDATE campus SET snow=2 WHERE id=1')
 const r=new Room('campus',null,book),a=join(r,{owner:token()})
 assert.equal(a.w.figures.length,1)
 const legacy=a.w.figures[0]
 assert.equal(legacy.step,2);assert.equal(legacy.mine,false)
 a.emit('figure',{action:'remove',key:legacy.id,rev:1})
 assert.equal(r.snowfield.items.length,1)
 a.emit('figure',{action:'build',key:legacy.id,rev:1})
 const again=new Room('campus',null,book)
 assert.equal(again.snowfield.items.length,1)
 assert.equal(again.snowfield.items[0].step,3)
 db.close()
})
test('figure owner, memo, collaboration, stale edits, class tag, moving and deleting after restart',()=>{
 const {db,r,book}=school(),owner=token()
 const a=join(r,{owner,grad}),b=join(r)
 a.emit('figure',{...creation,memo:'冬天'.repeat(32),tag:true,group:'fake'})
 const s=a.log.at(-1).item
 assert.equal(s.group,'2020-3');assert.equal(s.memo.length,36)
 assert.ok(!JSON.stringify(a.log).includes(owner));assert.ok(!JSON.stringify(b.log).includes(owner))
 const act={key:s.id,rev:s.rev}
 for(const action of ['move','remove','edit'])b.emit('figure',{...act,action,x:0,z:35})
 assert.equal(r.snowfield.items[0].x,4)
 a.emit('figure',{...act,action:'invite',target:2})
 assert.equal(b.log.at(-1).t,'figureInvite')
 b.emit('figure',{...act,action:'build'})
 a.emit('figure',{...act,action:'build'})
 assert.equal(r.snowfield.items[0].step,2)
 const restored=new Room('campus',null,book),c=join(restored,{owner,grad})
 assert.ok(c.w.figures[0].mine)
 c.emit('figure',{...act,action:'move',x:0,z:36,rev:2})
 assert.equal(book.snowList()[0].x,0)
 restored.clients.get(c).limits.sculpt=0
 c.emit('figure',{...creation,...act,action:'edit',hat:3,rev:3})
 assert.equal(book.snowList()[0].hat,3)
 restored.clients.get(c).limits.sculpt=0
 c.emit('figure',{...act,action:'remove',rev:4})
 assert.equal(book.snowList().length,0)
 db.close()
})
test('validation, overlapping bases, browser quota and 200-figure capacity',()=>{
 const {db,r,book}=school(),owner=token(),a=join(r,{owner})
 function make(c,data){
   r.clients.get(c).limits.sculpt=0
   c.emit('figure',{...creation,...data})
 }
 for(const bad of [{x:300},{hat:12},{size:-1},{scarf:1.1},{x:null},{z:Infinity},{x:1,z:50}])make(a,bad)
 assert.equal(r.snowfield.items.length,0)
 make(a,{});make(a,{x:4.4});assert.equal(r.snowfield.items.length,1)
 make(a,{x:1});make(a,{x:-2})
 const sibling=join(r,{owner})
 make(sibling,{x:7})
 assert.equal(r.snowfield.items.length,3)
 let c
 for(let i=0;i<198;i++){
   if(i%3===0)c=join(r)
   const x=i%20*3-30,z=Math.floor(i/20)*3-15
   Object.assign(r.clients.get(c),{x,z:z+3})
   make(c,{x,z})
 }
 assert.equal(c.log.at(-1).t,'tip')
 assert.equal(book.snowList().length,200)
 const another=new Room('campus',null,book)
 assert.equal(join(another).w.figures.length,200)
 db.close()
})
