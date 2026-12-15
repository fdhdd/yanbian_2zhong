async () => {
 const g={asset:{version:'2.0',generator:'雪落二中 · Yanji'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],textures:[],images:[],buffers:[{}],extensionsUsed:['KHR_materials_unlit']};
 let bins=[],offset=0;
 function chunk(arr,target){
 let i=g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:arr.byteLength,target})-1;
 let b=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);
 bins.push(b);offset+=arr.byteLength;let pad=(4-offset%4)%4;
 if(pad){bins.push(new Uint8Array(pad));offset+=pad}return i
 }
 function acc(arr,n,idx=false,pos=false){
 let obj={bufferView:chunk(arr,idx?34963:34962),componentType:arr instanceof Float32Array?5126:arr instanceof Uint32Array?5125:5123,type:['','SCALAR','VEC2','VEC3'][n],count:arr.length/n};
 if(pos){obj.min=[Infinity,Infinity,Infinity];obj.max=[-Infinity,-Infinity,-Infinity];for(let j=0;j<arr.length;j++){obj.min[j%3]=Math.min(obj.min[j%3],arr[j]);obj.max[j%3]=Math.max(obj.max[j%3],arr[j])}}
 return g.accessors.push(obj)-1
 }
 function material(name,img){
 let pbr={metallicFactor:0,roughnessFactor:1};
 if(img){
 let b=Uint8Array.from(atob(img.split(',')[1]),v=>v.charCodeAt(0));
 let id=g.images.push({bufferView:chunk(b),mimeType:img.substring(5,img.indexOf(';'))})-1;
 pbr.baseColorTexture={index:g.textures.push({source:id})-1}
 }
 return g.materials.push({name,doubleSided:true,pbrMetallicRoughness:pbr,extensions:{KHR_materials_unlit:{}}})-1
 }
 function addNode(node){g.scenes[0].nodes.push(g.nodes.push(node)-1)}
 let vmat=material('冬日漫射光'),count=0,lastName='';
 for(let obj of scene.children){
 if(obj.material!==solid&&obj!==land&&obj!==flag&&!(obj.isMesh&&obj.material.map&&obj.material.map!==shade&&!obj.isInstancedMesh))continue;
 let geo=obj.geometry.clone();geo.applyQuaternion(obj.quaternion);let a=geo.attributes,prim={attributes:{},mode:obj.isLineSegments?1:4},name;
 if(obj===land){
 name='雪地 · 田径场与篮球场';geo.scale(230.4/680,1,230.4/680);
 prim.material=material(name,ground.image.src)
 }else if(obj.material===solid){
 if(!obj.isLineSegments)lastName=['教学楼 · 旗台与主席台','校园侧楼 · 城区','操场设施 · 远山','东侧树木','西侧树木','篮球场外树林','正门与雕塑','西门','单杠与绿篱'][count++]||'校园';
 name=lastName+(obj.isLineSegments?' · 细节':'');
 prim.material=vmat;
 let c=a.tint.array;
 let pt=a.position.array;
 for(let i=0;i<c.length;i+=3){
  let y=pt[i+1],z=pt[i+2],warm=c[i]>.69&&c[i]-c[i+2]>.102;
  if(warm)continue;
  let k=.76+.24*Math.min(1,Math.max(0,y/6));
  if(z<-72&&z>-81&&Math.abs(pt[i]-31)<10&&y<9)k*=.68;
  c[i]*=.81*k;c[i+1]*=.85*k;c[i+2]*=.94*k
 }
 for(let j=0;j<c.length;j++)c[j]=Math.pow(Math.min(1,Math.max(0,c[j])),2.2);
 prim.attributes.COLOR_0=acc(c,3)
 }else{
 name=obj===flag?'红旗':'校名';
 prim.material=material(name,obj.material.map.image.toDataURL());
 }
 if(a.uv){let t=a.uv.array;for(let j=1;j<t.length;j+=2)t[j]=1-t[j];prim.attributes.TEXCOORD_0=acc(t,2)}
 prim.attributes.POSITION=acc(a.position.array,3,false,true);
 if(geo.index)prim.indices=acc(geo.index.array,1,true);
 addNode({name,mesh:g.meshes.push({name,primitives:[prim]})-1,translation:obj.position.toArray()})
 }
 // Keep the pavement under the exterior cameras beyond the textured field.
 const pavement=new T.PlaneGeometry(620,620).rotateX(-PI/2).translate(0,-.018,0)
 const points=pavement.attributes.position.array
 addNode({name:'校外积雪',mesh:g.meshes.push({name:'校外积雪',primitives:[{
  attributes:{POSITION:acc(points,3,false,true),COLOR_0:acc(new Float32Array([.36,.43,.52,.36,.43,.52,.36,.43,.52,.36,.43,.52]),3)},
  indices:acc(pavement.index.array,1,true),material:vmat}]})-1})
 g.cameras=views.map(([x,z,y,p],i)=>{
 addNode({camera:i,name:nav[i].textContent,translation:[x,1.65,z],rotation:new T.Quaternion().setFromEuler(new T.Euler(p,-y,0,'YXZ')).toArray()});
 return {type:'perspective',perspective:{yfov:angles[i]*PI/180,znear:.06,zfar:900}}
 });
 g.buffers[0].byteLength=offset;
 let str=JSON.stringify(g),enc=new TextEncoder();while(enc.encode(str).length%4)str+=' ';
 let json=enc.encode(str);
 let blob=new Blob([new Uint32Array([0x46546c67,2,28+json.length+offset,json.length,0x4e4f534a]),json,new Uint32Array([offset,0x004e4942]),...bins],{type:'model/gltf-binary'});
 let q=document.createElement('a');q.href=URL.createObjectURL(blob);q.download='school.glb';q.click()
}
