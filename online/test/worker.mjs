// Exercise the bundled Cloudflare entry point entirely inside local workerd.
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import {resolve} from 'node:path'
const persist=resolve('test/results/workerd-')+crypto.randomUUID()
const boot=()=>new Miniflare({...convertV4MiniflareOptions({workers:[{name:"test",modules:true,scriptPath:'.dry-run/worker.js',compatibilityDate:'2026-06-01',
  durableObjects:{ROOMS:{className:'Campus',useSQLite:true}}}]}),resourcePersistencePath:persist})
let mf=boot()
const sessions=[]
try {
 let url=await mf.ready
 async function join(code,grad){
   const ws=new WebSocket('ws://'+url.host+'/live/'+code,{origin:url.origin})
   sessions.push(ws)
   await once(ws,'open',{signal:AbortSignal.timeout(5000)})
   const welcome=next(ws)
   ws.send(JSON.stringify({t:'join',name:'校友',grad,owner:'a'.repeat(32)}))
   const msg=await welcome
   assert.equal(msg.t,'welcome')
   return [ws,msg]
 }
 const next=async ws=>JSON.parse((await once(ws,'message',{signal:AbortSignal.timeout(5000)}))[0])
 const [owner,first]=await join('new')
 const [guest,second]=await join(first.code)
 assert.equal(second.users.length,2)
 const chat=next(guest)
 owner.send('{"t":"chat","text":"冬日"}')
 assert.equal((await chat).row.text,'冬日')
 const notes=next(guest)
 guest.send('{"t":"note","text":"长阶集合"}')
 assert.equal((await notes).world.notes[0].text,'长阶集合')
 const end=once(guest,'close',{signal:AbortSignal.timeout(5000)})
 owner.send('{"t":"host","action":"close"}')
 assert.equal((await end)[0],4004)
 console.log('Local Worker: two guests, chat, notes and room closure passed')
 const count=async()=> (await (await fetch(url.origin+'/live/status')).json()).online
 assert.equal(await count(),0)
 const [a,w]=await join('campus')
 assert.equal(w.world.expires,null);assert.equal(w.world.host,0)
 const [b]=await join('campus')
 assert.equal(await count(),2)
 const posted=next(b)
 a.send('{"t":"note","text":"雪天"}')
 assert.equal((await posted).row.text,'雪天')
 const snow=next(b)
 b.send('{"t":"figure","action":"create","x":5,"z":33,"title":"初雪","size":1,"scarf":3,"hat":2,"face":1}')
 assert.equal((await snow).item.step,1)
 const move=next(b)
 a.send(JSON.stringify({t:'move',epoch:w.epoch,x:210,z:3940,a:0}))
 assert.equal((await move).positions[0][1],210)
 for(const c of [a,b]){
   const bye=once(c,'close',{signal:AbortSignal.timeout(5000)})
   c.send('{"t":"bye"}');await bye
 }
 assert.equal(await count(),0)
 const grad={year:'2019',section:'5'}
 const [student]=await join('campus',grad)
 const signed=next(student)
 student.send('{"t":"inscribe","text":"操场等你"}')
 assert.equal((await signed).t,'signed')
 const leaving=once(student,'close',{signal:AbortSignal.timeout(5000)})
 student.send('{"t":"bye"}');await leaving
 await mf.dispose()
 mf=boot()
 url=await mf.ready
 assert.equal(await count(),0)
 const [again,wake]=await join('campus',grad)
 assert.equal(wake.figures.length,1)
 assert.equal(wake.figures[0].title,'初雪')
 assert.ok(wake.figures[0].mine)
 const page=next(again)
 again.send('{"t":"page"}')
 const row=(await page).rows[0]
 assert.equal(row.text,'雪天');assert.ok(row.mine)
 const album=next(again)
 again.send('{"t":"classPage","kind":"album"}')
 const entry=(await album).rows[0]
 assert.equal(entry.text,'操场等你');assert.ok(entry.mine)
 const visitors=next(again)
 again.send('{"t":"classPage","kind":"visits"}')
 assert.equal((await visitors).rows.length,1)
 console.log('Class yearbook and visitor list after Worker cold restart passed')
 console.log('Campus Worker: online count, SQLite, movement, cold restart and re-entry passed')
} finally {
 for(const ws of sessions)ws.terminate()
 await mf.dispose()
}


