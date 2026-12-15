import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import {WebSocketServer} from 'ws'
import {Room,token} from './room.mjs'

export function start(port=8787,lan=false){
  const base=new URL('./dist/',import.meta.url)
  const files=new Map(['index.html','client.js','people.js','app.css','world.mjs','ground.jpg','sky.jpg','snow-n.jpg','ao.png','noise.png','three.min.js','three.LICENSE'].map(n=>[n,readFileSync(new URL(n,base))]))
  const rooms=new Map()
  const server=createServer((req,res)=>{
    const name=req.url.split('?')[0].slice(1)||'index.html'
    if(name==='favicon.ico'){res.writeHead(204).end();return}
    if(!files.has(name)){res.writeHead(404).end();return}
    const mime={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',jpg:'image/jpeg',png:'image/png',LICENSE:'text/plain'}
    res.writeHead(200,{'Content-Type':mime[name.split('.').pop()],'Referrer-Policy':'no-referrer',
      'Cache-Control':'no-cache','Permissions-Policy':'microphone=(), camera=()'})
    res.end(files.get(name))
  })
  const hub=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false})
  server.on('upgrade',(req,socket,head)=>{
    const route=/^\/live\/(new|[a-f0-9]{32})$/.exec(req.url)
    if(!route||req.headers.origin!=='http://'+req.headers.host)return socket.destroy()
    hub.handleUpgrade(req,socket,head,c=>{
      c.on('error',()=>c.terminate())
      const create=route[1]==='new',code=create?token():route[1]
      if(create){
        if(rooms.size>=50)return c.close(4012,'busy')
        rooms.set(code,new Room(code))
      }
      const room=rooms.get(code)
      if(!room)return c.close(4004,'missing')
      const timer=setTimeout(()=>{if(!room.clients.has(c))c.close(4001,'timeout')},9000)
      c.on('message',(b,binary)=>room.receive(c,binary?null:b.toString()))
      c.on('close',()=>{clearTimeout(timer);room.leave(c)})
    })
  })
  const loop=setInterval(()=>{
    const now=Date.now()
    for(const [code,r] of rooms){
      r.tick(now)
      if(now>=r.state.expires||(!r.peers.size&&r.state.serial===0&&r.state.expires-now<3585000))rooms.delete(code)
    }
  },125)
  server.listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{
    const p=server.address().port
    console.log('本机入口   http://127.0.0.1:'+p)
    if(lan)for(const item of Object.values(networkInterfaces()).flat()){
      if(item.family==='IPv4'&&!item.internal)console.log('局域网入口 http://'+item.address+':'+p)
    }
  })
  return {server,rooms,stop(){clearInterval(loop);for(const c of hub.clients)c.terminate();hub.close();server.close();server.closeAllConnections()}}
}
if(process.argv[1]===fileURLToPath(import.meta.url))start(Number(process.env.PORT||8787),process.argv.includes('--lan'))
