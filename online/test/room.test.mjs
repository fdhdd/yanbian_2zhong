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
 for(let i=0;i<5;i++)for(let j=0;j<100;j++)assert.notEqual(surface(...destination(i,j)),null)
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
test('alternate snowman, snapshot restoration, expiry',()=>{
 const r=new Room(token()),a=join(r),b=join(r)
 a.emit('snow',{step:0});a.emit('snow',{step:1})
 assert.equal(r.state.snow,1)
 b.emit('snow',{step:1});a.emit('snow',{step:2})
 a.emit('note',{text:'一场雪'})
 const restored=new Room(r.code,structuredClone(r.save()))
 const c=join(restored,{resume:a.w.resume})
 assert.equal(c.w.world.notes.length,1)
 assert.equal(c.w.world.snow,3)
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
