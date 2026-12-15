import {destination,allowed,snowAt,classId} from './world.mjs'
export const token=()=>crypto.randomUUID().replaceAll('-','')
const clean=(s,n)=>typeof s==='string'?Array.from(s.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim()).slice(0,n).join(''):''
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
export const lifetime=3600000
export class Room {
  constructor(code,saved=null,book=null){
    this.code=code
    this.state=saved||{expires:Date.now()+lifetime,host:0,locked:false,time:1,weather:2,snow:0,last:0,notes:[],serial:0,users:[]}
    this.book=book
    if(book)Object.assign(this.state,book.read(),{expires:null,host:0,time:'auto'})
    this.clients=new Map()
    this.peers=new Map()
    this.dirty=new Set()
    this.changed=true
    this.chat=[]
    for(const u of this.state.users){
      this.peers.set(u.id,{...u,until:u.until||Date.now()+30000})
    }
  }
  expired(now=Date.now()){return !this.book&&now>=this.state.expires}
  get active(){return [...this.peers.values()].filter(p=>p.conn)}
  save(){
    this.changed=false
    return {...this.state,users:[...this.peers.values()].map(({id,secret,slot,x,z,a,name,color,silenced,until})=>
      ({id,secret,slot,x,z,a,name,color,silenced,until}))}
  }
  info(p){return {id:p.id,name:p.name,color:p.color,silenced:p.silenced,pose:p.pose||'',pair:p.pair||0,group:p.group||'',seat:p.seat??null}}
  pos(p){return [p.id,Math.round(p.x*100),Math.round(p.z*100),Math.round(p.a*100)]}
  world(){
    const {expires,host,weather,time,locked,snow,last,notes}=this.state
    return {expires,host,weather,time,locked,snow,last,notes}
  }
  send(conn,obj){if(conn?.readyState===1)conn.send(JSON.stringify(obj))}
  all(obj,except=null){
    const text=JSON.stringify(obj)
    for(const p of this.peers.values()){
      const c=p.conn
      if(c && c!==except && c.readyState===1){
        if(c.bufferedAmount>256000){c.close(4010,'slow');continue}
        c.send(text)
      }
    }
  }
  inClass(p,obj,indoor=false,except=null){
    for(const q of this.peers.values()){
      if(q.conn&&q!==except&&p.group&&q.group===p.group&&(!indoor||q.seat!=null))this.send(q.conn,obj)
    }
  }
  join(c,m,now){
    const s=this.state
    if(this.expired(now))return c.close(4004,'expired')
    for(const u of this.peers.values()){
      if(!u.conn&&u.until<=now){this.peers.delete(u.id);this.changed=true}
    }
    this.elect()
    let p=[...this.peers.values()].find(u=>u.secret===m.resume && u.secret)
    if(p?.conn){p.conn.close(4009,'replaced');this.leave(p.conn)}
    if(!p){
      const group=this.book&&m.grad?classId(m.grad.year,m.grad.section):''
      if(m.grad&&!group)return c.close(4013,'invalid class')
      if(s.locked)return c.close(4003,'locked')
      if(this.peers.size>=100)return c.close(4008,'full')
      const used=new Set([...this.peers.values()].map(q=>q.slot))
      let slot=0;while(used.has(slot))slot++
      const [x,z,a]=destination(0,slot,true)
      const id=this.book?this.book.issue():++s.serial
      s.serial=id
      p={id,slot,x,z,a,group,seat:null,secret:token(),name:clean(m.name,12)||'访客'+id,
        color:Number.isInteger(m.color)&&m.color>=0&&m.color<8?m.color:slot%8,silenced:false}
      this.peers.set(id,p)
      
    }
    if(!this.book&&!s.host)s.host=p.id
    if(this.book&&!p.owner)p.owner=typeof m.owner==='string'&&/^[a-f0-9]{32}$/.test(m.owner)?m.owner:token()
    Object.assign(p,{conn:c,until:0,pose:'',pair:0,seen:now,credit:2,moveAt:now,
      window:now,events:0,limits:{},epoch:(p.epoch||0)+1})
    this.clients.set(c,p)
    if(p.group){
      if(p.seat!=null&&this.active.some(q=>q!==p&&q.group===p.group&&q.seat===p.seat))p.seat=null
      this.book.visit(p,now)
      this.inClass(p,{t:'classUpdate',kind:'visits'},false,p)
    }
    this.send(c,{t:'welcome',id:p.id,code:this.code,serverTime:now,resume:p.secret,epoch:p.epoch,
      world:this.world(),users:this.active.map(u=>this.info(u)),positions:this.active.map(u=>this.pos(u)),chat:this.chat})
    this.all({t:'add',user:this.info(p),pos:this.pos(p),host:s.host},c)
    this.changed=true
  }
  unpair(p){
    const q=this.peers.get(p.pair)
    if(q){q.pair=0;q.pose='';this.all({t:'profile',user:this.info(q)})}
    p.pair=0;p.pose=''
  }
  leave(c,permanent=false){
    const p=this.clients.get(c)
    if(!p)return
    this.clients.delete(c);this.unpair(p);p.conn=null;p.until=Date.now()+30000
    this.dirty.delete(p)
    if(permanent)this.peers.delete(p.id)
    this.all({t:'remove',id:p.id})
    this.changed=true
    if(this.book&&!this.clients.size)this.chat=[]
    if(permanent)this.elect()
  }
  elect(){
    if(this.state.host&&!this.peers.has(this.state.host)){
      this.state.host=this.active[0]?.id||0
      if(!this.state.host)this.state.locked=false
      this.all({t:'world',world:this.world()})
    }
  }
  tick(now=Date.now(),flush=true){
    if(this.expired(now)){
      for(const p of this.active)p.conn.close(4004,'expired')
      return
    }
    for(const p of this.peers.values()){
      if(!p.conn && p.until<=now){this.peers.delete(p.id);this.elect();this.changed=true}
      else if(p.conn && now-p.seen>90000)p.conn.close(4010,'idle')
      if(p.pair && p.pose==='hug' && now>p.hugEnd){
        this.unpair(p);this.all({t:'profile',user:this.info(p)})
      }
    }
    if(flush&&this.dirty.size){
      this.all({t:'move',positions:[...this.dirty].map(u=>this.pos(u))})
      this.dirty.clear()
    }
  }
  receive(c,raw){
    if(typeof raw!=='string'||raw.length>1024)return c.close(4001,'size')
    let m
    try{m=JSON.parse(raw)}catch{return c.close(4001,'json')}
    if(!m||typeof m.t!=='string')return c.close(4001,'invalid')
    const p=this.clients.get(c),now=Date.now(),s=this.state
    if(!p)return m.t==='join'?this.join(c,m,now):c.close(4001,'join first')
    if(this.expired(now))return c.close(4004,'expired')
    p.seen=now
    if(now-p.window>=1000){p.window=now;p.events=0}
    if(++p.events>16)return c.close(4001,'rate')
    const tip=text=>this.send(c,{t:'tip',text})
    const cool=(key,ms)=>{
      if(now-(p.limits[key]||0)<ms)return true
      p.limits[key]=now;return false
    }
    const profile=q=>this.all({t:'profile',user:this.info(q)})
    const refresh=()=>{this.changed=true;this.all({t:'world',world:this.world()})}
    const warp=i=>{
      const [x,z,a,pitch]=destination(i,p.slot)
      this.unpair(p);profile(p)
      Object.assign(p,{x,z,a,credit:1,moveAt:now,epoch:p.epoch+1})
      this.send(c,{t:'snap',pos:this.pos(p),pitch,epoch:p.epoch,view:i})
      this.dirty.add(p);this.changed=true
    }
    const q=Number.isInteger(m.id)?this.peers.get(m.id):null
    if(p.seat!=null&&['move','warp','ball','sit','ask','accept','snow'].includes(m.t))return
    switch(m.t){
      case 'enroll': {
        if(!this.book)return
        if(cool('enroll',650))return tip('请稍后再试')
        if(m.forget===true&&p.group){
          this.book.forget(p,true)
          this.inClass(p,{t:'classUpdate',kind:'all'})
          p.group='';p.seat=null
        }else{
          const group=classId(m.year,m.section)
          if(!group)return tip('请检查毕业年份与班级代号')
          if(p.seat!=null)return tip('请先回到操场再换班')
          p.group=group
          this.book.visit(p,now)
          this.inClass(p,{t:'classUpdate',kind:'visits'},false,p)
        }
        profile(p)
        this.send(c,{t:'enrolled',group:p.group})
        break
      }
      case 'classPage': {
        const before=m.before??0
        if(this.book&&p.group&&['album','visits'].includes(m.kind)&&Number.isSafeInteger(before)&&before>=0)
          this.send(c,this.book.classPage(p,m.kind,before))
        break
      }
      case 'inscribe': {
        if(!this.book||!p.group||p.silenced)return
        const text=clean(m.text,120)
        if(m.erase!==true&&!text)return tip('写一句想留给同学的话吧')
        if(cool('inscribe',800))return tip('请稍后再试')
        if(m.erase===true)this.book.forget(p)
        else this.book.inscribe(p,text,now)
        this.send(c,{t:'signed',removed:m.erase===true})
        this.inClass(p,{t:'classUpdate',kind:'album'})
        break
      }
      case 'desk': {
        if(!this.book||!p.group)return
        const taken=new Set(this.active.filter(u=>u!==p&&u.group===p.group&&u.seat!=null).map(u=>u.seat))
        let seat=m.seat
        if(seat==='auto'){
          seat=0
          while(taken.has(seat))seat++
        }
        if(!Number.isInteger(seat)||seat< -1||seat>=100)return
        if(taken.has(seat))return tip('这里有人啦，换个座位吧')
        this.unpair(p);p.request=null
        p.seat=seat===-1?null:seat
        profile(p)
        break
      }
      case 'bye': this.leave(c,true);c.close(1000,'bye');break
      case 'ping': this.send(c,{t:'pong'});break
      case 'move': {
        if(m.epoch!==p.epoch||![m.x,m.z,m.a].every(Number.isSafeInteger)||Math.abs(m.a)>315||cool('motion',175))return
        const x=m.x/100,z=m.z/100,d=Math.hypot(x-p.x,z-p.z)
        p.credit=Math.min(4.2,p.credit+(now-p.moveAt)*.00825);p.moveAt=now
        if(d>p.credit+.03||!allowed([p.x,p.z],x,z)){
          this.send(c,{t:'snap',pos:this.pos(p),epoch:++p.epoch})
          return
        }
        p.credit-=d
        if(d>.06 && p.pose){this.unpair(p);profile(p)}
        p.x=x;p.z=z;p.a=m.a/100
        this.dirty.add(p);this.changed=true
        break
      }
      case 'warp':
        if(Number.isInteger(m.view)&&m.view>=0&&m.view<=4&&!cool('warp',650))warp(m.view)
        break
      case 'page': {
        const before=m.before??0
        if(this.book&&Number.isSafeInteger(before)&&before>=0)this.send(c,this.book.page(p.owner,before))
        break
      }
      case 'chat':case 'note': {
        if(p.silenced)return tip('房主已暂时关闭你的发言')
        const note=m.t==='note',text=clean(m.text,note?80:100)
        if(!text||cool(m.t,note?5000:850))return tip('请稍后再发送')
        if(this.book&&note){
          const row=this.book.write(p,text,now)
          this.send(c,{t:'posted',row:{...row,mine:true}})
          this.all({t:'posted',row},c)
          break
        }
        const row={id:token().slice(0,12),author:p.id,name:p.name,text}
        if(!note&&p.seat!=null){
          this.inClass(p,{t:'classChat',row},true);break
        }
        if(note){s.notes=[...s.notes.slice(-39),row];refresh()}
        else{this.chat.push(row);this.chat=this.chat.slice(-30);this.all({t:'chat',row})}
        break
      }
      case 'erase':
        if(this.book){
          if(Number.isSafeInteger(m.key)&&this.book.erase(p.owner,m.key))this.all({t:'erased',key:m.key})
          else tip('只能删除此浏览器留下的留言')
          break
        }
        if(!s.notes.some(n=>n.id===m.key&&(s.host===p.id||n.author===p.id)))return
        s.notes=s.notes.filter(n=>n.id!==m.key||(s.host!==p.id&&n.author!==p.id))
        refresh();break
      case 'snow':
        if(Math.hypot(p.x-snowAt[0],p.z-snowAt[1])>10)return tip('回到跑道集合点，再一起堆雪人')
        if(s.snow!==m.step||s.snow>=3)return tip('雪人进度已更新')
        if(s.last===p.id)return tip('轮到另一位同伴啦')
        if(this.book)Object.assign(s,this.book.build(s.snow,p.id))
        else {s.snow++;s.last=p.id}
        refresh();break
      case 'wave':case 'ball':
        if(cool('emote',1300))return
        if(p.seat!=null)this.inClass(p,{t:'wave',id:p.id},true)
        else this.all({t:m.t,id:p.id,from:this.pos(p)})
        break
      case 'sit':
        if(cool('sit',350))return
        if(p.pose)this.unpair(p);else p.pose='sit'
        profile(p);break
      case 'ask': {
        if(!q?.conn||q.seat!=null||p===q||distance(p,q)>4)return tip('请靠近到 4 米以内')
        if(p.silenced||cool('ask',3500)||!['hug','hand'].includes(m.kind))return
        q.request={key:token(),from:p.id,kind:m.kind,expires:now+12000}
        this.remember?.(q)
        this.send(q.conn,{t:'ask',key:q.request.key,id:p.id,kind:m.kind});break
      }
      case 'accept': {
        const a=p.request;p.request=null
        if(!q?.conn||q.seat!=null||!a||a.key!==m.key||q.silenced||a.from!==q.id||a.expires<now||distance(p,q)>4)return tip('邀请已失效')
        if(p.pair||q.pair)return tip('对方正在互动')
        p.pair=q.id;q.pair=p.id;p.pose=q.pose=a.kind;p.hugEnd=q.hugEnd=now+3500
        profile(p);profile(q);break
      }
      case 'host':{
        if(this.book||s.host!==p.id||cool('host',250))return
        if(m.action==='lock')s.locked=!s.locked
        else if(m.action==='reset'){s.snow=0;s.last=0}
        else if(m.action==='weather')s.weather=(s.weather+1)%3
        else if(m.action==='time')s.time=(s.time+1)%3
        else if(m.action==='photo'&&!cool('photo',10000))return this.all({t:'photo'})
        else if(m.action==='gather'&&!cool('gather',5000))return this.all({t:'gather'})
        else if(m.action==='close'){s.expires=now;this.tick()}
        else if(q?.conn&&p!==q){
          if(m.action==='mute'){q.silenced=!q.silenced;profile(q)}
          if(m.action==='kick'){const conn=q.conn;this.leave(conn,true);conn.close(4006,'removed')}
        }
        refresh();break
      }
    }
  }
}
