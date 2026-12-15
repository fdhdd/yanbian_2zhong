import {DurableObject} from 'cloudflare:workers'
import {Room,token} from './room.mjs'

export default {
  async fetch(req,env){
    const u=new URL(req.url)
    const match=/^\/live\/(new|[0-9a-f]{32})$/.exec(u.pathname)
    if(!match)return new Response('Not found',{status:404})
    if(req.headers.get('Upgrade')?.toLowerCase()!=='websocket'||req.headers.get('Origin')!==u.origin)
      return new Response('Forbidden',{status:403})
    const create=match[1]==='new',code=create?token():match[1]
    const stub=env.ROOMS.get(env.ROOMS.idFromName(code))
    return stub.fetch(new Request(u.origin+'/'+(create?'create':'join')+'/'+code,req))
  }
}
export class Campus extends DurableObject{
  constructor(ctx,env){
    super(ctx,env)
    this.room=null
    ctx.blockConcurrencyWhile(async()=>{
      const saved=await ctx.storage.get('state')
      if(saved&&saved.state.expires>Date.now())this.room=new Room(saved.code,saved.state)
    })
  }
  async save(){
    const r=this.room
    if(r?.changed && Date.now()<r.state.expires)
      await this.ctx.storage.put('state',{code:r.code,state:r.save()})
  }
  async fetch(req){
    const [,action,code]=new URL(req.url).pathname.split('/')
    if(action==='create'&&!this.room){
      this.room=new Room(code)
      await this.ctx.storage.setAlarm(this.room.state.expires)
      await this.save()
    }
    const r=this.room
    const [client,c]=Object.values(new WebSocketPair())
    c.accept()
    const upgrade=new Response(null,{status:101,webSocket:client})
    if(!r||r.state.expires<=Date.now()){c.close(4004,'expired');return upgrade}
    const timer=setTimeout(()=>{if(!r.clients.has(c))c.close(4001,'timeout')},9000)
    const leave=()=>{
      clearTimeout(timer);r.leave(c)
      if(!r.clients.size){clearInterval(this.loop);this.loop=null;this.ctx.waitUntil(this.save())}
    }
    c.addEventListener('close',leave)
    c.addEventListener('error',leave)
    c.addEventListener('message',e=>{
      r.receive(c,e.data)
      if(r.state.expires<=Date.now())this.ctx.waitUntil(this.alarm())
    })
    if(!this.loop){
      let ticks=0
      this.loop=setInterval(()=>{
        r.tick()
        if(++ticks%40===0&&r.changed)this.ctx.waitUntil(this.save())
      },125)
    }
    return upgrade
  }
  async alarm(){
    if(this.room){this.room.state.expires=0;this.room.tick()}
    clearInterval(this.loop);this.loop=null;this.room=null
    await this.ctx.storage.deleteAll()
  }
}
