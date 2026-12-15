import {snowLimit,snowSizes} from '/world.mjs'

export const wool=['#c63b37','#317a69','#33629c','#ef9926','#835494','#c94c80']
const sphere=new T.SphereGeometry(1,12,9)
const stick=new T.CylinderGeometry(1,1,1,12)
const cone=new T.ConeGeometry(1,1,16)
const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
const matte=new T.MeshStandardMaterial({roughness:.89})
const contact=new T.MeshBasicMaterial({map:shade,depthWrite:false,transparent:true,opacity:.62})
const temp=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0)
function batch(limit){
 const stage=new T.Group()
 stage.visible=false;scene.add(stage)
 const parts=[sphere,stick,cone,flat].map((geo,i)=>{
   const mesh=new T.InstancedMesh(geo,i===3?contact:matte,limit*[28,14,1,1][i])
   mesh.count=0;mesh.frustumCulled=false
   stage.add(mesh);return mesh
 })
 function add(i,c){
   const mesh=parts[i]
   temp.updateMatrix()
   mesh.setMatrixAt(mesh.count,temp.matrix)
   mesh.setColorAt(mesh.count++,color.set(c))
 }
 function assemble(s,far){
   const k=snowSizes[s.size],a=s.angle,cs=Math.cos(a),sn=Math.sin(a)
   const point=(x,y,z)=>new T.Vector3(s.x+(x*cs+z*sn)*k,y*k,s.z+(z*cs-x*sn)*k)
   function orb(x,y,z,w,h,d,c,i=0,tilt=0){
     temp.position.copy(point(x,y,z))
     temp.rotation.set(0,a,tilt,'YXZ');temp.scale.set(w*k,h*k,d*k);add(i,c)
   }
   function twig(from,to,w,c,i=1){
     const start=point(...from),end=point(...to),v=end.clone().sub(start)
     temp.position.lerpVectors(start,end,.5);temp.scale.set(w*k,v.length(),w*k)
     temp.quaternion.setFromUnitVectors(up,v.normalize());add(i,c)
   }
   const white=0xeaf1fc,coal=0x222937,scarf=wool[s.scarf],navy=0x23395b
   orb(0,.017,0,2.2,1,2.2,0x243954,3)
   orb(0,.41,0,.48,.45,.48,white)
   if(s.step<2)return
   orb(0,.94,0,.355,.365,.355,white)
   orb(0,1.172,0,.323,.086,.322,scarf)
   if(!far){
     for(const side of [-1,1]){
       twig([side*.27,.97,0],[side*.685,1.31,.03],.031,0x624330)
       twig([side*.56,1.21,.022],[side*.57,1.38,.018],.021,0x63432e)
     }
     for(let j=0;j<3;j++)orb(0,.8+.128*j,.353,.033,.033,.026,coal)
     orb(.168,.997,.317,.066,.216,.042,scarf,0,.18)
     orb(.207,.827,.324,.064,.019,.04,0xffe5b0,0,.18)
   }
   if(s.step<3)return
   orb(0,1.426,0,.272,.269,.272,white)
   if(!far){
     for(const side of [-1,1]){
       orb(side*.145,1.396,.221,.044,.027,.017,0xf4a69a)
       const shut=s.face===1&&side===1
       orb(side*.091,1.474,.252,shut?.041:.022,shut?.012:.029,.021,coal)
       if(!shut)orb(side*.091-.005,1.485,.272,.006,.007,.005,0xffffff)
     }
     twig([0,1.42,.23],[0,1.403,.439],.048,0xe98229,2)
     if(s.face===2)orb(0,1.341,.262,.032,.043,.02,coal)
     else for(let j=-2;j<=2;j++)orb(j*.04,1.333+j*j*.008,.256,.013,.013,.013,coal)
   }
   if(s.hat===0){
     orb(0,1.625,0,.251,.165,.248,navy)
     orb(0,1.595,0,.26,.049,.258,scarf)
     orb(.01,1.815,0,.068,.068,.068,0xffecd1)
   }else if(s.hat===1){
     orb(0,1.633,0,.32,.042,.32,coal,1)
     orb(0,1.753,0,.201,.238,.201,coal,1)
     orb(0,1.682,0,.204,.048,.204,scarf,1)
   }else if(s.hat===2){
     for(const side of [-1,1]){
       orb(side*.116,1.812,0,.078,.227,.078,white,0,-side*.21)
       orb(side*.12,1.829,.056,.041,.158,.025,0xf4acac,0,-side*.21)
     }
   }else{
     for(const side of [-1,1])orb(side*.268,1.445,0,.065,.096,.084,scarf)
     if(!far)for(let j=0;j<6;j++){
       const p=i=>[.272*Math.cos(Math.PI*i/6),1.445+.282*Math.sin(Math.PI*i/6),0]
       twig(p(j),p(j+1),.023,scarf)
     }
   }
 }
 return {stage,render(list){
   for(const mesh of parts)mesh.count=0
   for(const s of list)assemble(s,Math.hypot(camera.position.x-s.x,camera.position.z-s.z)>32)
   for(const mesh of parts){
     mesh.instanceMatrix.needsUpdate=true
     if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
   }
 }}
}
const world=batch(snowLimit),ghost=batch(1)
const ring=new T.Mesh(new T.RingGeometry(.9,1,64),new T.MeshBasicMaterial({color:0x67f7d0,side:T.DoubleSide,transparent:true,opacity:.9}))
ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring)
let lastX=Infinity,lastZ=Infinity,old='',version=-1
export function drawField(items,revision,visible,preview,valid){
 world.stage.visible=visible
 ghost.stage.visible=ring.visible=visible&&!!preview
 if(!visible)return
 if(revision!==version||Math.hypot(lastX-camera.position.x,lastZ-camera.position.z)>6||old!==(preview?.id||'')){
   lastX=camera.position.x;lastZ=camera.position.z;version=revision;old=preview?.id||''
   world.render(items.filter(s=>s.id!==old))
 }
 if(preview){
   ghost.render([preview]);ring.position.set(preview.x,.039,preview.z)
   ring.scale.setScalar(.88*snowSizes[preview.size])
   ring.material.color.set(valid?0x29bf9c:0xe54636)
 }
}
const ray=new T.Raycaster()
export function pick(e,items,ground){
 ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera)
 if(ground)return ray.ray.intersectPlane(new T.Plane(up,0),new T.Vector3())
 let closest=16,hit=null
 for(const s of items){
   const k=snowSizes[s.size]
   for(let j=0;j<s.step;j++){
     const q=ray.ray.intersectSphere(new T.Sphere(new T.Vector3(s.x,[.41,.94,1.45][j]*k,s.z),[.51,.4,.33][j]*k),new T.Vector3())
     if(q&&camera.position.distanceTo(q)<closest){closest=camera.position.distanceTo(q);hit=s}
   }
 }
 return hit
}
