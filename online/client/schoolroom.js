import {actors,drawPupils} from './people.js'
import {classTitle} from '/world.mjs'

// Separate scene and camera; the outdoor coordinates are kept for the walk back.
let hall,group='',rows=0,mode=0,deskMesh,flakes,clockHands=[],saved,look
const eye=new T.PerspectiveCamera(55,1,.035,90)
const ray=new T.Raycaster()
const own=new Set()
const keep=o=>{own.add(o);return o}
const desk=i=>[(i%8-3.5)*1.01+(Math.floor(i%8/2)-1.5)*.32,3.55+Math.floor(i/8)*1.19]
const length=()=>rows*1.19+4.3
const paint=(w,h,fn)=>{
 const a=keep(canvasTex(w,h,fn));a.colorSpace=T.SRGBColorSpace;return a
}
function panel(x,y,z,w,h,tex,angle=0){
 const m=keep(new T.MeshBasicMaterial({map:tex}))
 const o=new T.Mesh(keep(new T.PlaneGeometry(w,h)),m)
 o.position.set(x,y,z);o.rotation.y=angle;hall.add(o);return o
}
function board(title){
 return paint(1800,484,(c,w,h)=>{
   let g=c.createLinearGradient(0,0,w,h)
   g.addColorStop(0,'#36625b');g.addColorStop(.5,'#204b46');g.addColorStop(1,'#173939')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   for(let i=0;i<16000;i++){
     c.fillStyle=i%2?'#eef8ef0c':'#031d2109'
     c.fillRect(Math.random()*w,Math.random()*h,Math.random()*16,1.6)
   }
   c.strokeStyle='#bdd6c693';c.lineWidth=3
   for(let x of [320,1480]){c.beginPath();c.moveTo(x,25);c.lineTo(x,h-25);c.stroke()}
   c.textAlign='center';c.fillStyle='#ffdf98';c.font='42px KaiTi, serif'
   c.fillText('延 边 第 二 中 学',900,92)
   c.fillStyle='#f4f3e4';c.font='122px KaiTi, serif'
   c.fillText(title,900,259,1000)
   c.font='52px KaiTi, serif';c.fillStyle='#cce6de'
   c.fillText('好久不见，欢迎回到教室',900,383)
   c.lineWidth=4;c.strokeStyle='#f5e6b2'
   c.beginPath();c.moveTo(54,173);c.lineTo(267,98);c.lineTo(170,247);c.lineTo(138,189);c.closePath()
   c.moveTo(138,189);c.lineTo(267,98);c.stroke()
   c.setLineDash([9,16]);c.beginPath();c.moveTo(138,211);c.bezierCurveTo(52,347,322,277,212,410);c.stroke()
   c.setLineDash([]);c.strokeStyle='#cdeaf3'
   for(const [x,y,r] of [[1608,146,73],[1720,286,40],[1570,360,28]]){
     c.save();c.translate(x,y)
     for(let i=0;i<6;i++){
       c.rotate(Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,r);c.moveTo(-r*.22,.57*r);c.lineTo(0,.8*r);c.lineTo(.22*r,.57*r);c.stroke()
     }
     c.restore()
   }
 })
}
function outlook(){
 // Use the actual snowy playground as the view through the classroom windows.
 const out=new T.PerspectiveCamera(43,3.4,.1,900)
 out.position.set(31,12,-67);out.lookAt(4,3,4)
 renderer.render(scene,out)
 return paint(2048,640,(c,w,h)=>{
   c.drawImage(canvas,0,0,w,h)
   const fog=c.createLinearGradient(0,0,0,h)
   fog.addColorStop(0,'#cce1f362');fog.addColorStop(.6,'#e6f6ff22');fog.addColorStop(1,'#e3f5ffb0')
   c.fillStyle=fog;c.fillRect(0,0,w,h)
 })
}
function build(g,n){
 for(const item of own)item.dispose()
 own.clear()
 rows=n;group=g
 hall=new T.Scene()
 hall.background=new T.Color(0xd6deea)
 const L=length(),W=11.1,H=3.85
 const sun=new T.DirectionalLight(0xfff1d8,1.48)
 sun.position.set(-5,7,-1)
 hall.add(sun,new T.HemisphereLight(0xf7f5ff,0xe0c2a2,1.63))
 const light=new T.PointLight(0xffe3b2,7,7)
 light.position.set(0,3.4,1.5);hall.add(light)
 const objects=[],tables=[]
 const box=(x,y,z,w,h,d,color,angle=0)=>objects.push([x,y,z,w,h,d,color,angle])
 const mat=keep(new T.MeshStandardMaterial({roughness:.81}))
 const shape=keep(new T.BoxGeometry())
 function batch(items){
   const b=new T.InstancedMesh(shape,mat,items.length),piece=new T.Object3D()
   for(const [i,[x,y,z,w,h,d,c,a]] of items.entries()){
     piece.position.set(x,y,z);piece.scale.set(w,h,d);piece.rotation.y=a
     piece.updateMatrix();b.setMatrixAt(i,piece.matrix);b.setColorAt(i,new T.Color(c))
   }
   hall.add(b);keep(b);return b
 }
 const floor=paint(1536,1536,(c,w,h)=>{
   const sx=w/W,sz=h/L
   c.fillStyle='#978579';c.fillRect(0,0,w,h)
   for(let i=0;i<w;i+=sx*.6)for(let j=0;j<h;j+=sz*.6){
     c.fillStyle=['#bbaea0','#b4a89b','#bcae9d','#b9aa9a'][Math.floor(Math.random()*4)]
     c.fillRect(i+1,j+1,sx*.6-1.5,sz*.6-1.5)
   }
   for(let k=0;k<12000;k++){c.fillStyle='#6b5b4c1a';c.fillRect(Math.random()*w,Math.random()*h,2,2)}
   for(let z=1;z<L-1;z+=2.5){
     c.fillStyle='#ffefce71'
     for(let r=0;r<2;r++){
       c.beginPath();const y=sz*(z+r*1.08)
       c.moveTo(0,y);c.lineTo(5.9*sx,y+sz*2.1);c.lineTo(5.9*sx,y+sz*3.07);c.lineTo(0,y+sz*.97);c.fill()
     }
   }
   c.save();c.scale(sx,sz)
   for(let i=0;i<Math.min(100,8*rows);i++){
     const [x,z]=desk(i)
     const s=c.createRadialGradient(W/2+x,z-.27,0,W/2+x,z-.27,.82)
     s.addColorStop(0,'#271809a0');s.addColorStop(1,'#27180900')
     c.fillStyle=s;c.fillRect(W/2+x-1,z-1.24,2,2)
   }
   c.restore()
 })
 const ground=panel(0,0,L/2,W,L,floor);ground.rotation.x=-Math.PI/2
 box(0,H,L/2,W,.08,L,0xfff6e6)
 for(const z of [0,L]){
   box(0,H/2,z,W,H,.08,0xeee6d6)
   box(0,.58,z,W,1.16,.1,0x8ca69b)
   box(0,.09,z,W,.18,.14,0x595854)
 }
 for(const x of [-W/2,W/2]){
   box(x,H/2,L/2,.08,H,L,0xe8e3d5)
   box(x,.59,L/2,.11,1.18,L,0x8aa7a0)
   box(x,.1,L/2,.15,.2,L,0x595854)
 }
 box(0,1.95,.09,6.8,1.89,.11,0x755439)
 panel(0,1.95,.151,6.69,1.78,board(classTitle(g)))
 box(0,1.02,.2,6.8,.065,.18,0xceb58d)
 box(1.77,1.09,.2,.26,.077,.12,0x393a3c)
 box(-1.9,1.065,.2,.1,.02,.021,0xf9f6f1)
 panel(0,3.36,.06,5.45,.42,paint(1664,128,(c,w,h)=>{
   c.fillStyle='#eee6d6';c.fillRect(0,0,w,h)
   c.fillStyle='#a73728';c.font='bold 98px SimSun,serif';c.textAlign='center'
   c.fillText('温 故 而 知 新    ·    学 而 时 习 之',832,99,1590)
 }))
 // Clock and a paper duty chart beside the chalkboard.
 panel(4.22,2.74,.08,.64,.64,paint(384,384,c=>{
   c.fillStyle='#e9e1d0';c.fillRect(0,0,384,384);c.translate(192,192)
   c.beginPath();c.arc(0,0,181,0,Math.PI*2);c.fillStyle='#fff6de';c.fill()
   c.strokeStyle='#493d34';c.lineWidth=14;c.stroke()
   for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.fillStyle='#433b30';c.fillRect(-4,-154,8,22)}
 }))
 clockHands=[.14,.22].map(len=>{
   const pivot=new T.Group();pivot.position.set(4.22,2.74,.095)
   const hand=new T.Mesh(keep(new T.BoxGeometry(.013,len,.01)),keep(new T.MeshBasicMaterial({color:0x392a1b})))
   hand.position.y=len/2;pivot.add(hand);hall.add(pivot);return pivot
 })
 panel(-4.28,2.06,.064,.96,1.13,paint(384,452,c=>{
   c.fillStyle='#fffae5';c.fillRect(0,0,384,452);c.fillStyle='#923323';c.font='bold 36px SimSun,serif';c.fillText('课 程 表',113,52)
   c.fillStyle='#817462'
   for(let i=0;i<=5;i++)c.fillRect(21+i*68,76,2,350)
   for(let i=0;i<=8;i++)c.fillRect(21,76+i*43,340,2)
   c.font='19px sans-serif'
   const subjects=['语文','数学','英语','物理','体育','历史','地理','自习']
   for(let i=0;i<40;i++)c.fillText(subjects[i%8],35+68*(i%5),104+Math.floor(i/5)*43)
 }))
 // Lectern, doorway and bookshelves.
 box(0,.085,1,7.25,.17,1.9,0x96603a)
 box(0,.58,1.29,1.76,.89,.66,0x955c35)
 box(0,1.05,1.29,1.95,.09,.77,0xc98b52)
 box(0,.62,1.63,1.53,.56,.025,0xb2794d)
 for(const z of [1.27,L-1.28]){
   box(5.46,1.22,z,.1,2.44,1.26,0x624837);box(5.39,1.18,z,.05,2.36,1.13,0xbb8951)
   box(5.36,1.78,z,.022,.72,.79,0x9fb4b6);box(5.31,1.05,z+.43,.095,.07,.19,0x58504a)
 }
 for(let j=0;j<3;j++){
   box(5.28,.7,3.3+2*j,.42,1.4,1.93,0x8b6042)
   for(let r=0;r<3;r++){
     box(5.05,.295+r*.42,3.3+2*j,.065,.39,1.78,0x553d32)
     for(let i=0;i<23;i++){
       const h=.21+Math.random()*.145
       box(5.02,.1+r*.42+h/2,2.49+j*2+i*.072,.22,h,.067,[0x995849,0xbda86d,0xe7dfbc,0x567e76,0x40536a][(i+r)%5])
     }
   }
 }
 const windows=Math.ceil((L-1.6)/2.45),step=(L-1.6)/windows
 panel(-5.46,2.08,L/2,L-1.5,2.31,outlook(),Math.PI/2)
 for(let i=0;i<=windows;i++){
   const z=.8+i*step
   box(-5.37,2.08,z,.18,2.46,.18,0xe9dfd1)
   if(i<windows){
     box(-5.37,2.08,z+step/2,.08,2.28,.056,0xe5e6de)
     box(-5.36,2.72,z+step/2,.08,.068,step,0xeee8d7)
     for(let k=0;k<5;k++)box(-5.24+.046*(k%2),2.08,z+.075*k,.12,2.72,.096,k%2?0x597b8d:0x7998a6)
   }
 }
 box(-5.32,.91,L/2,.48,.1,L-1.2,0xe6cfab)
 const points=new Float32Array(240*3)
 for(let j=0;j<points.length;j+=3){points[j]=-5.425;points[j+1]=Math.random()*2.27+.95;points[j+2]=.83+Math.random()*(L-1.66)}
 const geo=keep(new T.BufferGeometry());geo.setAttribute('position',new T.BufferAttribute(points,3))
 flakes=new T.Points(geo,keep(new T.PointsMaterial({color:0xffffff,size:.022,transparent:true,opacity:.92})));hall.add(flakes)
 for(let z=1.8;z<L;z+=2.8)for(const x of [-3.5,0,3.5]){
   for(const u of [-.6,.6])box(x+u,3.64,z,.018,.43,.018,0x666666)
   box(x,3.42,z,1.64,.09,.24,0x888580)
   box(x,3.359,z,1.56,.038,.18,0xfffaf2)
 }
 for(let i=0;i<Math.min(100,rows*8);i++){
   const [x,z]=desk(i),iron=0x555b5d,oak=[0xc39463,0xcd9b66,0xbd8954][i%3]
   tables.push([x,.76,z-.45,.86,.066,.54,oak])
   box(x,.643,z-.47,.79,.17,.44,0x96623b)
   box(x,.65,z-.245,.71,.118,.022,0x533a2c)
   for(let side of [-1,1]){
     box(x+.34*side,.33,z-.45,.041,.64,.052,iron)
     box(x+.34*side,.043,z-.45,.051,.052,.51,iron)
     box(x+.214*side,.24,z-.03,.038,.45,.039,iron)
     box(x+.214*side,.48,z+.206,.036,.88,.036,iron)
     box(x+.214*side,.04,z+.061,.046,.045,.43,iron)
   }
   box(x,.44,z+.035,.5,.047,.394,0xba8252)
   box(x,.84,z+.219,.51,.184,.046,0xa97141)
   if(i%3!==1){
     const a=(i%5-2)*.067
     box(x-.164,.815,z-.43,.26,.044,.329,0xffefd5,a)
     box(x-.164,.841,z-.43,.27,.009,.331,[0x637d90,0x9b4b33,0x528977,0xddd4b4][i%4],a)
     box(x-.164,.847,z-.465,.138,.004,.054,0xf2e7cf,a)
     box(x+.099,.803,z-.49,.014,.017,.205,0x344053,-.32)
   }
 }
 batch(objects);deskMesh=batch(tables)
}
export function pickDesk(e){
 if(!deskMesh)return
 ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),eye)
 return ray.intersectObject(deskMesh,false)[0]?.instanceId
}
export function setView(i){
 mode=i
 yaw=0;pitch=0;fov=i===1?64:58;resize()
}
export function indoors(on){
 if(on&&!saved){saved=[yaw,pitch,fov];spin(false);keys={};setView(0)}
 if(!on&&saved){[yaw,pitch,fov]=saved;saved=null;resize()}
 document.body.classList.toggle('indoors',on)
}
export function renderClass(now,dt,me,time){
 const self=actors.get(me)
 if(!self||self.seat==null)return false
 let capacity=48
 for(const p of actors.values())if(p.group===self.group&&p.seat!=null)capacity=Math.max(capacity,p.seat+1)
 if(group!==self.group||capacity>rows*8)build(self.group,Math.ceil(capacity/8))
 const L=length(),[x,z]=desk(self.seat)
 eye.aspect=innerWidth/innerHeight;eye.fov=Math.min(90,fov+(eye.aspect<1?17:0));eye.updateProjectionMatrix()
 if(mode===1){eye.position.set(x,1.26,z-.12);look=[x*.15,1.85,0]}
 else if(mode===2){eye.position.set(0,1.95,1.03);look=[0,1,L*.68]}
 else{eye.position.set(eye.aspect<1?0:1.55,2.38,L-.46);look=[0,1.38,1.1]}
 eye.lookAt(...look)
 eye.rotation.reorder('YXZ');eye.rotation.y-=yaw;eye.rotation.x=Math.max(-1.45,Math.min(1.45,eye.rotation.x+pitch))
 const [h,m]=time.clock.split(':').map(Number)
 clockHands[0].rotation.z=-(h+m/60)*Math.PI/6;clockHands[1].rotation.z=-m*Math.PI/30
 const points=flakes.geometry.attributes.position
 for(let j=0;j<points.count;j++){
   let y=points.getY(j)-dt*(.48+(j%13)*.042)
   points.setY(j,y<.95?y+2.27:y)
 }
 points.needsUpdate=true
 drawPupils(hall,group,desk,mode===1?me:0,now)
 renderer.render(hall,eye)
 return true
}
