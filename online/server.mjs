import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {CampusBook} from './book.mjs'
import {readFileSync,mkdirSync} from 'node:fs'
import {WebSocketServer} from 'ws'
import {Room,token} from './room.mjs'

export function start(port=8787,lan=false,database=null){
  if(!database){
    mkdirSync(new URL('./data/',import.meta.url),{recursive:true})
    database=fileURLToPath(new URL('./data/campus.sqlite',import.meta.url))
  }
  const db=new DatabaseSync(database)
  const book=new CampusBook((sql,...args)=>db.prepare(sql).all(...args))
  const campus=new Room('campus',null,book)
  const base=new URL('./dist/',import.meta.url)
  const files=new Map(['index.html','client.js','people.js','graduates.js','schoolroom.js','snow.js','sculpt.js','app.css','world.mjs','ground.jpg','sky.jpg','snow-n.jpg','ao.png','noise.png','three.min.js','three.LICENSE'].map(n=>[n,readFileSync(new URL(n,base))]))
  const rooms=new Map()
  const server=createServer((req,res)=>{
    const name=req.url.split('?')[0].slice(1)||'index.html'
    if(name==='live/status'){
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
      res.end(JSON.stringify({online:campus.clients.size,serverTime:Date.now()}));return
    }
    if(name==='favicon.ico'){res.writeHead(204).end();return}
    if(!files.has(name)){res.writeHead(404).end();return}
    const mime={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',jpg:'image/jpeg',png:'image/png',LICENSE:'text/plain'}
    res.writeHead(200,{'Content-Type':mime[name.split('.').pop()],'Referrer-Policy':'no-referrer',
      'Cache-Control':'no-cache','Permissions-Policy':'microphone=(), camera=()'})
    res.end(files.get(name))
  })
  const hub=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false})
  server.on('upgrade',(req,socket,head)=>{
    const route=/^\/live\/(campus|new|[a-f0-9]{32})$/.exec(req.url)
    if(!route||req.headers.origin!=='http://'+req.headers.host)return socket.destroy()
    hub.handleUpgrade(req,socket,head,c=>{
      c.on('error',()=>c.terminate())
      const create=route[1]==='new',code=create?token():route[1]
      if(create){
        prune()
        if(rooms.size>=50)return c.close(4012,'busy')
        rooms.set(code,new Room(code))
      }
      const room=code==='campus'?campus:rooms.get(code)
      if(!room)return c.close(4004,'missing')
      const timer=setTimeout(()=>{if(!room.clients.has(c))c.close(4001,'timeout')},9000)
      c.on('message',(b,binary)=>{
        try{
          room.receive(c,binary?null:b.toString())
          if(room.clients.size&&!loop)loop=setInterval(tick,125)
        }catch(err){console.error('房间操作失败',err.message);c.close(1011,'storage')}
      })
      c.on('close',()=>{clearTimeout(timer);room.leave(c)})
    })
  })
  function prune(now=Date.now()){
    for(const [code,r] of rooms){
      if(r.expired(now)||(!r.peers.size&&r.state.serial===0&&r.state.expires-now<3585000))rooms.delete(code)
    }
  }
  let loop=null
  function tick(){
    const now=Date.now()
    let busy=false
    for(const r of [campus,...rooms.values()]){
      if(!r.clients.size)continue
      r.tick(now)
      busy=true
    }
    prune(now)
    if(!busy){clearInterval(loop);loop=null}
  }
  server.listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{
    const p=server.address().port
    console.log('本机入口   http://127.0.0.1:'+p)
    if(lan)for(const item of Object.values(networkInterfaces()).flat()){
      if(item.family==='IPv4'&&!item.internal)console.log('局域网入口 http://'+item.address+':'+p)
    }
  })
  return {server,rooms,campus,get idle(){return !loop},stop(){clearInterval(loop);db.close();for(const c of hub.clients)c.terminate();hub.close();server.close();server.closeAllConnections()}}
}
if(process.argv[1]===fileURLToPath(import.meta.url))start(Number(process.env.PORT||8787),process.argv.includes('--lan'))
