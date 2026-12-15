import {DurableObject} from 'cloudflare:workers'
import {CampusBook} from './book.mjs'
import {Room,token} from './room.mjs'

export default {
  async fetch(req,env){
    const u=new URL(req.url)
    const match=/^\/live\/(status|campus|new|[0-9a-f]{32})$/.exec(u.pathname)
    if(!match)return new Response('Not found',{status:404})
    if(match[1]==='status'&&req.method==='GET'){
      const stub=env.ROOMS.get(env.ROOMS.idFromName('campus'))
      return stub.fetch(u.origin+'/status')
    }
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
    this.pending=new Map()
    this.lastSweep=0
    ctx.blockConcurrencyWhile(async()=>{
      // Active public sockets outlive a hibernated instance.
      const connected=ctx.getWebSockets()
      if(connected.length){
        const r=this.campus()
        for(const c of connected){
          const p=c.deserializeAttachment()
          if(!p){c.close(4010,'retry');continue}
          p.conn=c
          r.clients.set(c,p);r.peers.set(p.id,p)
        }
        return
      }
      const saved=await ctx.storage.get('state')
      if(saved&&saved.state.expires>Date.now()){
        if(saved.split)saved.state.figures=await ctx.storage.get('figures')||[]
        this.room=new Room(saved.code,saved.state)
      }
    })
  }
  campus(){
    if(!this.room){
      const sql=this.ctx.storage.sql
      this.room=new Room('campus',null,new CampusBook((q,...args)=>sql.exec(q,...args).toArray()))
      this.room.remember=p=>this.remember(p)
    }
    return this.room
  }
  remember(p){
    if(!p?.conn||p.conn.readyState!==1)return
    const {conn,...data}=p
    conn.serializeAttachment(data)
  }
  webSocketMessage(c,data){
    clearTimeout(this.pending.get(c));this.pending.delete(c)
    const r=this.campus(),now=Date.now()
    if(now-this.lastSweep>15000){
      r.tick(now,false);this.lastSweep=now
    }
    const prior=r.clients.get(c)?.pair
    r.receive(c,data)
    const p=r.clients.get(c)
    this.remember(p)
    if(prior)this.remember(r.peers.get(prior))
    if(p?.pair)this.remember(r.peers.get(p.pair))
    if(p?.pose==='hug'&&!prior){
      const peer=r.peers.get(p.pair)
      setTimeout(()=>{
        r.tick(Date.now(),false)
        this.remember(p);this.remember(peer)
      },3600)
    }
    if(r.dirty.size&&!this.flush){
      this.flush=setTimeout(()=>{this.flush=null;r.tick()},125)
    }
  }
  webSocketClose(c){
    clearTimeout(this.pending.get(c));this.pending.delete(c)
    const r=this.room
    if(!r)return
    const peer=r.peers.get(r.clients.get(c)?.pair)
    r.leave(c);this.remember(peer)
    if(!r.clients.size){clearTimeout(this.flush);this.flush=null}
    if(c.readyState<2)c.close(1000,'bye')
  }
  webSocketError(c){this.webSocketClose(c)}
  async save(){
    const r=this.room
    if(r?.changed && !r.book && Date.now()<r.state.expires){
      const {figures,...state}=r.save()
      await this.ctx.storage.put({state:{code:r.code,state,split:true},figures})
    }
  }
  async fetch(req){
    const [,action,code]=new URL(req.url).pathname.split('/')
    if(action==='status'){
      const online=this.room?.clients.size||0
      return Response.json({online,serverTime:Date.now()},{headers:{'Cache-Control':'no-store'}})
    }
    if(code==='campus'){
      this.campus()
      const [client,c]=Object.values(new WebSocketPair())
      this.ctx.acceptWebSocket(c)
      this.pending.set(c,setTimeout(()=>{
        this.pending.delete(c)
        if(c.readyState===1)c.close(4001,'timeout')
      },9000))
      return new Response(null,{status:101,webSocket:client})
    }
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
