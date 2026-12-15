// Exercise the bundled Cloudflare entry point entirely inside local workerd.
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {WebSocket} from 'ws'
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:"test",modules:true,scriptPath:'.dry-run/worker.js',compatibilityDate:'2026-06-01',
  durableObjects:{ROOMS:{className:'Campus',useSQLite:true}}}]}))
const sessions=[]
try {
 const url=await mf.ready
 async function join(code){
   const ws=new WebSocket('ws://'+url.host+'/live/'+code,{origin:url.origin})
   sessions.push(ws)
   await once(ws,'open',{signal:AbortSignal.timeout(5000)})
   const welcome=next(ws)
   ws.send('{"t":"join","name":"校友"}')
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
} finally {
 for(const ws of sessions)ws.terminate()
 await mf.dispose()
}


