import {surface,snowAt,kinship} from '/world.mjs'
export const palette=['#a64b38','#39718a','#845576','#967337','#4d5998','#367665','#653b54','#44536b']
const mat=new T.MeshStandardMaterial({roughness:.88})
const round=new T.SphereGeometry(1,10,8)
const capsule=new T.CapsuleGeometry(1,1,3,8)
const ground=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
const unit=new T.Object3D(),tmp=new T.Color(),yaxis=new T.Vector3(0,1,0)
function batch(g,m,maxCount){
 const o=new T.InstancedMesh(g,m,maxCount)
 o.frustumCulled=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(o);return o
}
const balls=batch(round,mat,1800),bodies=batch(capsule,mat,1100)
const dark=batch(ground,new T.MeshBasicMaterial({map:shade,depthWrite:false,transparent:true,opacity:.5}),105)
function add(o,color){
 unit.updateMatrix()
 o.setMatrixAt(o.count,unit.matrix)
 o.setColorAt(o.count++,tmp.set(color))
}
function ell(x,y,z,w,h,d,c,o=balls){
 unit.position.set(x,y,z);unit.scale.set(w,h,d);unit.quaternion.identity();add(o,c)
}
function segment(a,b,w,c){
 const axis=new T.Vector3().subVectors(b,a)
 unit.position.lerpVectors(a,b,.5)
 unit.scale.set(w,Math.max(.013,axis.length()/3),w)
 unit.quaternion.setFromUnitVectors(yaxis,axis.normalize());add(bodies,c)
}
const sun=new T.DirectionalLight(0xffeddb,1.7)
sun.position.set(-4,8,3)
scene.add(sun,new T.HemisphereLight(0xf3f7ff,0x98acc6,1.84))
function label(name,relation){
 const map=canvasTex(384,80,(ctx,w,h)=>{
  ctx.fillStyle=relation==='同班'?'#75432aed':relation==='同届'?'#195355eb':'#132339cb';ctx.beginPath();ctx.roundRect(0,0,w,h,36);ctx.fill()
  ctx.fillStyle='white';ctx.font='36px sans-serif';ctx.textAlign='center';ctx.fillText(name,192,53,350)
 })
 const l=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
 l.scale.set(1.66,.35,1);l.visible=false;scene.add(l);return l
}
export const actors=new Map()
export function remove(id){
 const p=actors.get(id)
 if(!p)return
 p.label.removeFromParent();p.label.material.map.dispose();p.label.material.dispose();actors.delete(id)
}
export function update(u){
 if(!actors.has(u.id))actors.set(u.id,{label:label(u.name+' · '+u.id),walk:0,arm:-9})
 Object.assign(actors.get(u.id),u)
}
export function badges(me){
 const g=actors.get(me)?.group
 for(const p of actors.values()){
   const relation=kinship(g,p.group)
   if((p.relation||'')===relation)continue
   p.relation=relation
   p.label.removeFromParent();p.label.material.map.dispose();p.label.material.dispose()
   p.label=label((relation?relation+'  ':'')+p.name+' · '+p.id,relation)
 }
}
export function locate([id,cm,cz,a],instant=false){
 const p=actors.get(id);if(!p)return
 p.tx=cm/100;p.tz=cz/100;p.ta=a/100
 if(instant||p.x==null||Math.hypot(p.tx-p.x,p.tz-p.z)>4){p.x=p.tx;p.z=p.tz;p.a=p.ta}
}
export function clear(){
 for(const id of actors.keys())remove(id)
 projectiles.length=0
 for(const b of [balls,bodies,dark])b.count=0
}
const projectiles=[]
export function toss([id,x,z,a]){
 projectiles.push({id,x:x/100,y:1.44+(surface(x/100,z/100)||0),z:z/100,a:a/100,start:performance.now()})
 if(projectiles.length>110)projectiles.shift()
}
function snowman(n){
 const [x,z]=snowAt,white=0xe3ecf6
 if(!n)return
 ell(x,.02,z,1.94,1,1.94,0x243c51,dark)
 ell(x,.4,z,.47,.445,.47,white)
 if(n<2)return
 ell(x,.94,z,.34,.36,.34,white)
 ell(x,1.14,z,.31,.078,.31,0xa03a31)
 for(const side of [-1,1]){
  segment(new T.Vector3(x+side*.23,.91,z),new T.Vector3(x+side*.67,1.27,z-.13),.03,0x554239)
  for(let j=0;j<2;j++)ell(x,.87+j*.153,z+.332*side,.031,.031,.031,0x2f3743)
 }
 if(n<3)return
 ell(x,1.39,z,.26,.26,.26,white)
 for(const side of [-1,1]){
  for(const e of [-1,1])ell(x+e*.085,1.43,z+side*.242,.024,.024,.024,0x283346)
  ell(x,1.355,z+.295*side,.042,.045,.104,0xec8437)
 }
 ell(x,1.57,z,.232,.16,.232,0x324869)
 ell(x,1.74,z,.054,.054,.054,white)
}
function renderPerson(p,x,y,z,a,lod,swing,t,photoshoot,atDesk=false){
 const col=palette[p.color],navy=0x263651,skin=0xe7b495,white=0xefe7d4
 const sitting=!photoshoot&&p.pose==='sit',h=atDesk?-.385:sitting?-.52:0
 const point=(u,v,w)=>new T.Vector3(x+u*Math.cos(a)-w*Math.sin(a),y+v,z+u*Math.sin(a)+w*Math.cos(a))
 const part=(u,v,w,W,H,D,c)=>{const q=point(u,v,w);ell(q.x,q.y,q.z,W,H,D,c)}
 ell(x,y+.019,z,1.45,1,1.45,0x253349,dark)
 part(0,h+1.018,0,.29,.455,.25,col)
 part(0,h+1.566,0,.189,.21,.187,skin)
 part(0,h+1.69,.012,.202,.16,.202,col)
 if(lod===2){
   part(0,h+.46,0,.16,.44,.16,navy)
   return
 }
 part(0,h+1.373,0,.237,.084,.22,white)
 part(0,h+1.852,.018,.058,.054,.058,white)
 for(const s of [-1,1]){
   const leg=point(.12*s,h+.74,0),foot=point(.13*s,.095,sitting?-.63:s*swing*.28)
   if(atDesk){
     const knee=point(.125*s,.46,-.355)
     foot.z=z-.32;segment(leg,knee,.102,navy);segment(knee,foot,.096,navy)
   }else segment(leg,foot,.099,navy)
   ell(foot.x,.014+foot.y,foot.z,.114,.114,.122,0x222a39)
   const shoulder=point(s*.221,h+1.27,0)
   let hand=atDesk?point(s*.27,.842,-.44):point(s*.325,h+.771,-s*swing*.29)
   if(s===1&&(t-p.arm<1.65||photoshoot&&p.id%4===0))hand=point(s*(.51+.119*Math.sin(t*12)),h+1.73,-.03)
   if(!photoshoot&&p.pair&&actors.has(p.pair)){
     if(p.pose==='hug')hand=point(s*.31,1.08,-.53)
     else if(s===(p.id<p.pair?1:-1))hand=point(s*.42,.9,-.08)
   }
   segment(shoulder,hand,.093,col)
   ell(hand.x,hand.y,hand.z,.091,.094,.09,navy)
   if(lod===0)part(s*.065,h+1.56,-.173,.015,.021,.016,0x291f27)
 }
}
// Pose together in render space only. Both players keep their real walk positions.
export function pairCenter(me){
 const p=actors.get(me),q=actors.get(p?.pair)
 if(!q||q.pair!==me)return null
 const x=(p.tx+q.tx)/2,z=(p.tz+q.tz)/2
 return [x,surface(x,z)??surface(p.tx,p.tz)??0,z]
}
function place(stage){
 for(const b of [balls,bodies,dark]){
   b.count=0
   if(b.parent!==stage)stage.add(b)
 }
 for(const p of actors.values())p.label.visible=false
}
export function drawPupils(stage,group,desk,hide,now){
 place(stage)
 for(const p of actors.values()){
   if(p.group!==group||p.seat==null||p.id===hide)continue
   const [x,z]=desk(p.seat)
   renderPerson(p,x,0,z,0,0,0,now*.001,false,true)
   if(p.label.parent!==stage)stage.add(p.label)
   p.label.visible=!$('ui').classList.contains('hide')
   p.label.position.set(x,1.74,z)
   p.label.scale.set(1.14,.24,1)
 }
 for(const b of [balls,bodies,dark]){
   b.instanceMatrix.needsUpdate=true
   if(b.instanceColor)b.instanceColor.needsUpdate=true
 }
}
export function drawPeople(now,dt,me,world,photo,group=''){
 const t=now*.001,k=1-Math.exp(-dt*13)
 place(scene)
 if(!world)return
 let list=[...actors.values()].filter(p=>group?p.group===group:photo||p.seat==null).sort((a,b)=>a.id-b.id)
 if(!photo)snowman(world.snow)
 for(const [i,p] of list.entries()){
   p.label.visible=false
   if(photo){
     const cols=Math.min(20,list.length),row=Math.floor(i/cols),width=Math.min(cols,list.length-row*cols)
     renderPerson(p,31+(i%cols-(width-1)*.5)*.94,row*.34,-42-row*1.25,Math.PI,0,0,t,true)
     continue
   }
   const pair=pairCenter(p.id)
   if(pair){
     const [cx,y,cz]=pair,hug=p.pose==='hug',side=p.id<p.pair?-1:1
     const x=cx+side*(hug?.25:.42),z=cz+(hug?.07*side:0)
     const d=Math.hypot(camera.position.x-x,camera.position.z-z)
     if(d>.49)renderPerson(p,x,y,z,hug?-side*Math.PI/2:0,d<16?0:1,0,t,false)
     continue
   }
   if(p.id===me){p.x=camera.position.x;p.z=camera.position.z;continue}
   const speed=Math.min(1,Math.hypot(p.tx-p.x,p.tz-p.z)*2.8)
   p.x+=(p.tx-p.x)*k;p.z+=(p.tz-p.z)*k
   p.a+=Math.atan2(Math.sin(p.ta-p.a),Math.cos(p.ta-p.a))*k
   p.walk+=dt*speed*11
   const d=Math.hypot(camera.position.x-p.x,camera.position.z-p.z)
   if(d<.49)continue
   const y=surface(p.x,p.z)||0
   if(d<21&&!$('ui').classList.contains('hide')){
     if(p.label.parent!==scene)scene.add(p.label)
     p.label.visible=true;p.label.position.set(p.x,y+(p.pose==='sit'?1.64:2.15),p.z)
     p.label.scale.setScalar(Math.max(.55,d*.069)).multiply(new T.Vector3(1.66,.35,1))
   }
   const active=p.pair||t-p.arm<1.65
   renderPerson(p,p.x,y,p.z,p.a,d<16?0:d<45||active?1:2,Math.sin(p.walk)*speed,t,false)
 }
 if(!photo)for(let j=projectiles.length-1;j>=0;j--){
   const b=projectiles[j],age=(now-b.start)/1000,h=b.y+4.4*age-4.905*age*age
   const x=b.x+Math.sin(b.a)*age*14,z=b.z-Math.cos(b.a)*age*14
   if(h<=(surface(x,z)||0)||age>2){projectiles.splice(j,1);continue}
   if(age>.055)ell(x,h,z,.106,.106,.106,0xf1f8ff)
 }
 for(const b of [balls,bodies,dark]){
   b.instanceMatrix.needsUpdate=true
   if(b.instanceColor)b.instanceColor.needsUpdate=true
 }
}
