const $=s=>document.getElementById(s), T=THREE, PI=Math.PI,TAU=2*PI,{sin,cos,abs,min,max,floor,sqrt}=Math;
let seed=9157; function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.06,900),renderer=new T.WebGLRenderer({canvas:$('scene'),antialias:true,powerPreference:'high-performance'});
camera.rotation.order='YXZ';
let clock={value:0},density={value:1},vp={value:new T.Vector2()},loader=new T.TextureLoader();
function tex(url,rep=false){let t=loader.load(url);if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());return t}
const ground=tex('@ground@'),noise=tex('@noise@',true);
function mesh(g,m){let o=new T.Mesh(g,m);scene.add(o);return o}
// Poly Haven CC0 sky (Ingwe Beach Dusk) and snow_02 normal map.
const skyTex=tex('@sky@'),snowTex=tex('@bump@',true),aoTex=tex('@ao@');
skyTex.wrapS=T.RepeatWrapping;
const uni={time:clock,dome:{value:skyTex},snowBump:{value:snowTex},architecture:{value:aoTex},envGlass:{value:null},noiseMap:{value:noise},terrain:{value:ground},resolution:vp};
const common=`
uniform sampler2D noiseMap,terrain,dome,snowBump,architecture;
uniform samplerCube envGlass;
varying vec4 vWin;
uniform float time;
uniform vec2 resolution;
varying vec3 vP;
float n(vec2 p){return texture2D(noiseMap,p).r;}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))))-.5;}
vec3 west=normalize(vec3(-.479,.104,-.877));
vec3 fog(vec3 c,vec3 d,float dist){
 float t=max(0.,dot(west,d));
 vec3 haze=mix(vec3(.655,.719,.79),vec3(1.,.81,.709),pow(t,5.)*.79);
 float k=exp(-(.00111+.0045*smoothstep(94.,217.,dist))*dist*(1.+.0026*dist)*(.81+.54*exp(-max(0.,vP.y)*.14)));
 float town=smoothstep(102.,155.,max(abs(vP.x),abs(vP.z)));
 k*=1.-town*.46;
 return mix(haze,c,k)+vec3(.054,.033,.021)*pow(t,17.);
}
vec3 finish(vec3 c){
 vec2 uv=gl_FragCoord.xy/resolution-.5;
 c=mix(c,vec3(dot(c,vec3(.24,.62,.14))),.072);
 c=.046+.962*c;
 c-=.09*max(c-.84,vec3(0.));
 return (c-.39)*1.126+.376-.173*dot(uv,uv)+hash(gl_FragCoord.xy)*.016;
}`;
const vertex=`
varying vec3 vP;
varying vec3 vC;
attribute vec3 tint;
attribute vec4 glazing;varying vec4 vWin;
void main(){vWin=glazing;vC=tint;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
function mat(f){return new T.ShaderMaterial({uniforms:uni,vertexShader:vertex,fragmentShader:common+'\nvarying vec3 vC; void main(){vec3 dir=vP-cameraPosition;float dist=length(dir);dir/=dist;'+f+'}',side:T.DoubleSide})}
let sky=mesh(new T.SphereGeometry(660,56,38),mat(`
 float h=clamp(dir.y,0.,1.);
 float a=max(dot(west,dir),0.);
 float u=fract(.521-atan(dir.x,-dir.z)/6.2831853+time*.000013);
 float v=clamp(asin(h)*.63662,0.,1.);
 vec3 cloud=texture2D(dome,vec2(u,.047+.953*pow(v,.96))).rgb;
 cloud=mix(cloud,vec3(dot(cloud,vec3(.26,.60,.14))),.22);
 vec3 c=pow(cloud,vec3(1.46,1.36,1.24))*vec3(.87,.93,1.);
 c=mix(c,vec3(.28,.369,.50),.15+.36*v);
 c+=vec3(.206,.084,.032)*pow(a,9.)+.08*pow(a,64.);
 c+=.17*(n(vec2(dir.x,dir.y)*vec2(.48,1.42)+dir.z*.31)-.5)*smoothstep(.09,.33,h);
 c=mix(vec3(.667,.71,.795)+vec3(.17,.066,.025)*pow(a,9.),c,smoothstep(.008,.194,h)*.96);
 c=mix(c,vec3(.47,.563,.68),smoothstep(.65,1.,v));
 gl_FragColor=vec4(finish(c),1.);`));
sky.material.depthWrite=false;sky.renderOrder=-5;
const land=mesh(new T.PlaneGeometry(680,680).rotateX(-PI/2),mat(`
 vec2 uv=vP.xz/230.4;
 vec3 c=texture2D(terrain,vec2(uv.x,-uv.y)+.5).rgb;
 c=mix(c,vec3(.78,.836,.89),smoothstep(.47,.50,max(abs(uv.x),abs(uv.y))));
 vec2 st=vP.xz;
 vec2 coarse=texture2D(snowBump,st*.042).rg-.5;
 vec2 detail=texture2D(snowBump,(st+.07*coarse)*.38).rg-.5;
 vec2 micro=texture2D(snowBump,st*2.1).rg-.5;
 vec2 slope=.78*coarse+detail+.52*micro;
 float lit=dot(slope,vec2(-.73,-.56));
 float n1=n(st*.056),n2=n(st*vec2(.19,.66));
 float grain=hash(floor(st*220.));
 float rd=length(vec2(max(0.,abs(vP.x)-42.2),vP.z));
 float lane=abs(fract((rd-36.5)/1.22+.5)-.5)*1.22;
 float coverage=1.-smoothstep(.024,.027+max(.005,.61*fwidth(rd)),lane);
 float swept=smoothstep(.35,.79,n1*.45+n2*.22+.26*n(st*.95)+.19);
 if(rd>36.43&&rd<46.33)c=mix(c,vec3(.89,.90,.94),swept*coverage*.78*min(1.,.15/fwidth(rd)));
 c+=.072*(n1-.5)+.039*(n2-.5)+lit*.325+.077*(n(st*2.71)-.5);
 c+=grain*.056*(1.-smoothstep(1.,12.,dist));
 c*=vec3(.806,.87,.969)*(.89+.086*smoothstep(2.,48.,dist));
 c+=vec3(.12,.06,.035)*pow(max(0.,dot(dir,west)),6.);
 float gpost=length(vec2(abs(st.x)-52.5,abs(st.y)-3.66));
 c*=1.-.34*exp(-3.*gpost);
 c*=1.-.17*exp(-abs(abs(st.x)-53.6)*.71)*(1.-smoothstep(2.,5.2,abs(st.y)));
 float hoop=min(min(abs(abs(st.x+34.)-14.7),abs(abs(st.x+2.)-14.7)),abs(abs(st.x-43.)-14.7));
 float bpost=length(max(vec2(0.),vec2(hoop,abs(st.y-54.7))-vec2(.79,.64)));
 c*=1.-.48*exp(-2.4*bpost);
 float distWall=min(50.+st.y,min(66.-st.y,93.-abs(st.x)));
 c*=.78+.22*smoothstep(-3.,9.,distWall);
 float lampReturn=exp(-pow(abs(st.y+49.)*.126,2.))*(exp(-.33*abs(st.x-10.))+exp(-.33*abs(st.x-54.)));
 c+=vec3(.28,.135,.018)*lampReturn*(.81+lit);
 float d1=length(vec2(min(abs(st.x-10.),abs(st.x-54.)),st.y+51.));
 float d2=length(vec2(mod(st.x+12.5,25.)-12.5,st.y-64.));
 c+=vec3(.39,.227,.072)*exp(-.039*min(d1*d1,d2*d2));
 // Windswept road and stone paving below both entrances.
 if(st.y>64.||st.x< -90.||st.x>80.&&st.y>6.){
   bool side=st.x< -90.;
   vec2 p=side?vec2(st.y-48.,-st.x+3.):vec2(st.x-23.5,st.y);
   float d=abs(p.x);
   float grit=n(st*2.4)*.18+n(st*.32)*.4+n1*.42;
   vec2 t=abs(fract(st*vec2(1.1,1.67))-.5);
   float seams=smoothstep(.47,.505,max(t.x,t.y))*(1.-smoothstep(10.,29.,dist));
   if((p.y>63.&&d<15.)||(p.y>100.&&p.y<116.)){
     float powder=smoothstep(.32,.67,grit+.16*cos(p.x*1.73)+.13*(n(st*vec2(1.,.07))-.5));
     c=mix(c,vec3(.34,.377,.422)+lit*.081+grit*.14-seams*.1,.87-.81*powder);
     c*=1.-.3*exp(-abs(p.y-102.)*.43);
   }
   if(p.y>116.&&p.y<136.){
     float zebra=(1.-smoothstep(2.24,2.3,d))*smoothstep(.26,.32,fract(p.y*.86));
     vec3 road=vec3(.203,.232,.273)+.21*grit+.061*grain+.32*zebra;
     c=mix(road,c,smoothstep(.48,.69,grit+.18*sin(3.2*p.y)+.09*n(vec2(st.x*.032,st.y*2.))));
   }
   if(st.x>=80.&&st.x<87.&&st.y>6.&&st.y<35.)c=mix(c,vec3(.49,.393,.392),.54*smoothstep(.24,.7,grit));
 }
 gl_FragColor=vec4(finish(fog(c,dir,dist)),1.);`));
let solid=mat(`
 vec3 c=vC;
 vec2 proj=vec2(vP.x+vP.z,vP.y);
 float blot=n(proj*.061)-.5;
 float stain=n(proj*vec2(.73,.059))-.5;
 float pore=n(proj*2.7)-.5;
 c+=blot*.084+stain*.047+pore*.046;
 float H=vP.y;
 float front=abs(vP.x-31.);
 float Z=vP.z;
 float lighting=.74+.26*smoothstep(0.,5.,H);
 float occlusion=1.;
 if(Z< -70.9&&Z> -82.1&&H>2.07&&front<69.3){
  vec2 tc=vec2((vP.x+41.)/144.,H/32.);
  occlusion=texture2D(architecture,tc).r;
  float canopy=(1.-smoothstep(9.,12.,front))*(1.-smoothstep(8.8,9.2,H));
  occlusion=mix(occlusion,.61,canopy*.88);
  if(Z> -73.)occlusion=mix(occlusion,1.,.76);
  vec2 k=proj*vec2(.85,1.72);
  vec2 edge=abs(fract(k+.5)-.5);
  vec2 seams=1.-smoothstep(vec2(.003),.014+fwidth(k)*.5,edge);
  c-=.057*max(seams.x,seams.y)*(1.-smoothstep(55.,133.,dist));
  lighting*=.87+.13*smoothstep(2.,27.,H);
 }
 if(Z> -71.3&&Z< -49.9&&front<19.){
   float stair=smoothstep(-56.2,-55.7,Z)*smoothstep(4.54,4.9,front);
   float along=fract((-50.-Z)/.43);
   float rim=smoothstep(.985,.999,along);
   c*=1.-.18*stair*smoothstep(.44,1.,along);
   c+=stair*vec3(.165,.165,.18)*smoothstep(.51,.73,n(vP.xz*.13)+pore*.32+.09*rim);
   c*=1.-.19*exp(-abs(front-4.64)*1.52);
   c*=1.-.13*exp(-abs(front-18.62)*1.35);
   c+=vec3(.147,.088,.036)*exp(-.03*(Z+71.)*(Z+71.))*(1.-smoothstep(6.,13.,front));
 }
 float warm=step(.69,vC.r)*step(.102,vC.r-vC.b);
 c*=mix(vec3(.772,.835,.943)*lighting*occlusion,vec3(1.14,1.03,.94),warm);
 if(Z< -71.&&Z> -80.&&front<10.&&H<10.){
  float d=abs(mod(vP.x-31.+1.265,2.53)-1.265);
  c+=vec3(.48,.249,.072)*exp(-.58*length(vec3(d,Z+72.2,H-9.2)));
 }
 if(vWin.z>.0){
   vec2 q=vWin.xy;
   float id=vWin.w;
   float key=fract(481.3*id);
   vec3 R=vec3(dir.xy,-dir.z);
   R.xy+=vec2(.0035*(id-.5)+stain*.006,.006*(key-.5)+pore*.0035);
   vec3 parallel=R*123.+vP-vec3(31.,12.,-68.);
   vec3 reflected=textureCube(envGlass,normalize(parallel)).rgb;
   reflected*=vec3(.84,.88,.94);
   reflected+=.038*blot;
   float fresnel=pow(1.-abs(dir.z),3.);
   float view=clamp(.6*dir.x/max(.22,abs(dir.z)),-1.,1.);
   vec2 room=vec2(q.x+view,q.y+dir.y*.63);
   float edge=smoothstep(.0,.08,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));
   float curtain=1.-smoothstep(.0,.021,q.x-(.03+.47*key*key));
   curtain=max(curtain,smoothstep(.92-.13*id,.943-.13*id,q.x));
   float ripple=.84+.16*sin(q.x*79.+key*39.);
   if(vWin.z<2.5){
    float on=step(1.5,vWin.z);
    vec3 dark=mix(vec3(.042,.068,.115),vec3(.165,.18,.207),id*.76);
    vec3 tint=mix(vec3(1.,.75,.47),vec3(1.,.92,.75),key);
    float shades=step(.88,id)*smoothstep(.45+.46*key,.47+.46*key,q.y);
    float desk=step(.925,fract(room.x*1.62+id))*step(room.y,.41);
    float fluorescent=step(.835,fract(room.y*2.13+.2))*step(.16,fract(room.x*.99))*step(.52,q.y);
    vec3 inside=mix(dark,tint*(.57+.38*q.y+.2*id),on);
    inside+=vec3(.53,.51,.44)*on*fluorescent;
    inside=mix(inside,mix(vec3(.17,.18,.205),tint*.67,on)*ripple,max(curtain,shades));
    inside*=.78+.22*edge-.28*desk;
    c=mix(inside,reflected*vec3(.63,.758,.97),.315+fresnel*.4-on*.197);
   }else{
    c=mix(vec3(.025,.082,.14),reflected*vec3(.56,.79,1.),.53+.38*fresnel);
    c*=.86+.18*id;
   }
   c+=vec3(.06,.067,.08)*stain;
 }
 if(abs(vP.x)>99.&&vP.x<102.&&vP.z<72.&&vP.z>-68.){
   float ay=mod(H+.42,3.46);
   c*=.80+.173*smoothstep(0.,.48,ay);
   c+=.051*stain;
   float falloff=smoothstep(.1,.45,abs(vP.x-101.));
   if(ay>.83&&ay<2.72&&vC.r<.4)c+=.063*vec3(.81,.84,1.)*sin(34.*Z);
 }
 if(H<1.3&&Z> -67.&&Z< -46.&&vC.b>.62)c+=.10*blot;
 gl_FragColor=vec4(finish(fog(c,dir,dist)),1.);`);

let P=[],C=[],I=[],L=[],K=[],glassFaces=[];
function glazing(mode,id){glassFaces.push([P.length/3-16,mode,id])}
function rgb(c,k=1){return [(c>>16)*k/255,((c>>8)&255)*k/255,(c&255)*k/255]}
function quad(a,b,c,d,col,k=1){
 let i=P.length/3;P.push(...a,...b,...c,...d);I.push(i,i+1,i+2,i,i+2,i+3);
 let [x,y,z]=rgb(col,k);for(let j=0;j<4;j++)C.push(x,y,z)
}
function box(x,y,z,w,h,d,c,k=1){
 let l=x-w/2,a=y-h/2,b=z-d/2,u=x+w/2,v=y+h/2,t=z+d/2,
 A=[l,a,b],B=[u,a,b],D=[u,a,t],E=[l,a,t],F=[l,v,b],G=[u,v,b],H=[u,v,t],J=[l,v,t];
 quad(A,B,G,F,c,k*.93);quad(B,D,H,G,c,k*1.09);quad(D,E,J,H,c,k*.90);quad(E,A,F,J,c,k*.71);quad(F,G,H,J,c,k*1.17);if(a>0)quad(E,D,B,A,c,k*.51)
}
function line(a,b,c,k=1){L.push(...a,...b);let v=rgb(c,k);K.push(...v,...v)}
function rod(a,b,w,c,end=w,s=6){
 let A=new T.Vector3(...a),B=new T.Vector3(...b),D=B.clone().sub(A).normalize(),X=D.clone().cross(Math.abs(D.y)>.92?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize(),Y=D.clone().cross(X);
 let u,v;for(let i=0;i<=s;i++){let e=i*TAU/s,Q=X.clone().multiplyScalar(sin(e)).addScaledVector(Y,cos(e)),j=A.clone().addScaledVector(Q,w).toArray(),l=B.clone().addScaledVector(Q,end).toArray();if(i)quad(u,v,l,j,c,.87+.19*Q.x+.15*Q.y);u=j;v=l}
}
function flush(){
 for(let [p,c,idx] of [[P,C,I],[L,K,null]])if(p.length){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('tint',new T.Float32BufferAttribute(c,3));
 if(idx){
 let u=new Float32Array(p.length/3*4);
 for(let [i,m,k] of glassFaces)u.set([1,0,m,k,0,0,m,k,0,1,m,k,1,1,m,k],i*4);
 g.setAttribute('glazing',new T.BufferAttribute(u,4));glassFaces=[];
 g.setIndex(idx);mesh(g,solid)}else scene.add(new T.LineSegments(g,solid))
 }
 P=[];C=[];I=[];L=[];K=[]
}
function canvasTex(w,h,draw){let a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'),w,h);let t=new T.CanvasTexture(a);t.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());return t}
let shade=canvasTex(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.4,'#ffffff88');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128)});
let shadows=[],glows=[];
function shadow(x,z,w,h,alpha=.5){shadows.push([x,z,w,h,alpha])}
function glow(x,y,z,size,opacity=.28){glows.push([x,y,z,size,opacity])}
function effects(){
 let m=new T.MeshBasicMaterial({map:shade,color:0x1b2c46,transparent:true,depthWrite:false}),o=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),m,shadows.length);
 shadows.forEach(([x,z,w,d],i)=>o.setMatrixAt(i,new T.Matrix4().makeScale(w,1,d).setPosition(x,.009,z)));m.opacity=.32;scene.add(o)
 for(let [x,y,z,s,a] of glows){let o=new T.Sprite(new T.SpriteMaterial({map:shade,opacity:a,color:0xffac60,blending:T.AdditiveBlending,depthWrite:false}));o.scale.setScalar(s);o.position.set(x,y,z);scene.add(o)}
}
const snow=0xd3e1ef,stone=0xb8b3b3,slate=0x536171,metal=0x535966,ivory=0xd5ceca,amber=0xffc480;
function sign(txt,x,y,z,w,h,bg,fg){
 let map=canvasTex(2048,192,(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;c.font='bold 154px KaiTi,serif';c.textAlign='center';[...txt].forEach((s,i)=>c.fillText(s,(i+.5)*W/txt.length,149))});map.colorSpace=T.SRGBColorSpace;
 let m=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));m.position.set(x,y,z)
}
// Main facade, facing the infield
function pane(x,y,z,w,h,lit=false){
 let glass=[0x304257,0x37475b,0x465361,0x28394e,0x55606a][floor(5*r())];
 box(x,y,z,w+.24,h+.22,.24,0x737582);
 box(x,y,z+.12,w,h,.1,lit?(r()<.55?0xffce94:0xffddac):glass);glazing(lit?2:1,abs(sin(x*73.4+y*92.1)*521.3)%1);
 box(x,y+h*.22,z+.19,w,.085,.07,0x89939e);
 box(x,y+h*.49,z+.18,w,.065,.085,0x282e38);
 box(x,y-h*.43,z+.18,w,.042,.086,0x9da9b3);
 for(let i of [-1,1])box(x+i*w*.22,y,z+.196,.068,h,.08,0x84909e);
 box(x,y-h*.5-.07,z+.18,w+.32,.12,.46,snow);
 for(let s of [-1,1])box(x+s*(w*.5+.018),y,z+.16,.075,h+.035,.175,0x9298a3);
 if(lit){box(x,y+h*.34,z+.19,w*.72,.062,.07,0xfff5cd);glow(x,y,z+.53,4.5,.18)}
}
function block(x,z,w,h){
 box(x,h*.5,z-9,w,h,18,stone);
 for(let j of [0,.25,.7])box(x,h+j,z-9,w+1.3+j*1.65,.31,19.7+j*1.7,j>.6?snow:j?0x969eab:slate);
 box(x,1,z,w,2,.5,slate);box(x,4.92,z,w,.35,.68,ivory);
 box(x,h-3.83,z,w,.42,.68,ivory);
 shadow(x,z,w*1.55,15)
}
block(0,-71,108,21.1);
for(let s of [-1,1]){
 block(61*s,-69.8,16,22.6);
 for(let i=0;i<19;i++){
 let end=i>=14,x=s*(end?55.24+(i-14)*2.86:14.98+i*2.79),z=end?-69.8:-71;
 for(let j=0;j<5;j++){
 let y=3+j*3.87+(end?.21*j:0);
 pane(x,y,z+.12,1.76,2.23,r()<.095||(j==2&&i>=5&&i<8)||(s==1&&i<4&&j==1));
 }
 }
 for(let i=0;i<6;i++){
 let x=s*(13.5+8.04*i);
 box(x,11,-70.61,.95,19.9,1,ivory);box(x,.65,-70.58,1.24,1.3,1.4,slate);
 box(x,11,-70.05,.64,19.9,.27,0xccc3bc);
 for(let y of [1.4,5.06,17.6,20.4])box(x,y,-70.44,1.3,.42,1.4,stone);
 }
 for(let x of [53.2,68.7])box(s*x,11.15,-69.62,.83,22.3,.97,ivory);
 box(57*s,2,-69,5,4,1,0x374053);box(57*s,4.1,-68.4,6,.4,3,snow);
}
block(0,-68.8,28,25.5);
box(0,11.65,-68.63,18.7,17.9,.47,0x263447);
for(let i=-7;i<=7;i++)for(let j=0;j<10;j++){
 let y=3.3+j*1.72;
 box(i*1.19,y,-68.32,1.135,1.658,.16,j>6?0x253f5c:0x122e45,.87+r()*.3);glazing(3,abs(sin(i*65.1+j*10.71)*48.1)%1);
 box(i*1.19+.582,y,-68.204,.053,1.733,.07,0x637382);
 box(i*1.19,y+.85,-68.203,1.19,.048,.067,0x536678);
 if(j==2||j==4||j==7)box(i*1.19,y+.22,-68.2,1.13,.065,.11,r()<.31?0xfbd599:0x5b697a)
}
for(let s of [-1,1])for(let x of [10.5,12.7])for(let j=0;j<5;j++)pane(x*s,3+j*3.87,-68.63,1.35,2.26,r()<.12);
for(let i=-5;i<=5;i++)pane(i*2.34,23.18,-68.63,1.52,2.03,r()<.15);
for(let x of [-13.7,-9,-4.76,4.76,9,13.7]){
 box(x,12.64,-68.03,1.04,23.9,1.62,ivory);box(x,.69,-68.03,1.26,1.38,1.78,slate);
 for(let y of [1.4,8,20.83,24.7])box(x,y,-68,1.34,.52,1.83,stone);
}
for(let j=0;j<6;j++){
 let z=-61-j*.41,h=j*.154+.154;
 box(0,h-.077,z-3.6,22,.154,7.2,0x899298);
 box(0,h-.012,z,22,.025,.09,0xd1dae3)
}
for(let x of [-8.7,-5.7,5.7,8.7]){
 box(x,4,-62.1,.93,7,1,ivory);box(x,6.93,-62.1,1.25,.31,1.33,stone);box(x,1.63,-62.1,1.1,1.56,1.2,slate);
 glow(x,6.9,-61.45,5,.32)
}
for(let i=-4;i<=4;i++){
 let x=i*1.12;
 box(x,2.56,-67.44,1.1,3.36,.16,i%3?0x957053:0x242f3e);
 box(x,2.56,-67.32,.96,3.03,.17,i%3?0xe2b27e:0x34404d);
 box(x,3.74,-67.21,1.1,.092,.07,slate);
 box(x,1.16,-67.21,1.1,.42,.07,slate);
 box(x+.31,2.07,-67.15,.041,.87,.075,ivory);
}
box(0,7.59,-64.9,21,.95,8.1,0x858590);
box(0,8.12,-64.9,21.5,.23,8.26,snow);
box(0,7.45,-60.78,20.7,.22,.16,slate);
box(0,6.1,-62.0,10.55,1.54,.5,0x453742);
sign('吉林省延边第二中学',31,8.2,-72.2,9.4,1.18,'#42363c','#ffdb93');
for(let i=-3;i<=3;i++){box(i*2.53,7,-62,1.1,.15,.31,0xffdfad);glow(i*2.53,6.91,-61.8,3,.28)}
// Main entry axis relative to the pitch centre, estimated from the overhead view.
const axis=31, deck=2.1, entryZ=-10.5;
for(let i=0;i<P.length;i+=3){P[i]+=axis;P[i+1]+=deck;P[i+2]+=entryZ}
for(let i=0;i<L.length;i+=3){L[i]+=axis;L[i+1]+=deck;L[i+2]+=entryZ}
for(let a of glows){a[0]+=axis;a[1]+=deck;a[2]+=entryZ}
for(let a of shadows){a[0]+=axis;a[1]+=entryZ}
box(axis,1.03,-86.7,138,2.11,21,slate);
box(axis,1.046,-69.62,142,2.09,27.22,0x88909b);
box(axis,deck-.032,-69.62,142,.064,27.22,0xb6bec9);
for(let i=-47;i<=47;i++)box(axis+1.5*i,deck+.002,-67,.021,.005,21.98,0x79818a);
for(let i=0;i<14;i++)box(axis,deck+.002,-56.05-i*1.5,140,.005,.021,0x79818a);
const riser=.15, tread=.43, base=-50, half=18.6, inset=4.6;
function terrace(x,w,z,n,d,h,y0=0){
 for(let i=0;i<n;i++){
  let y=y0+(i+1)*h,front=z-d*i;
  box(x,y-h*.5,front-d*.5,w,h,d+.007,0x89919b);
  box(x,y-.012,front-.012,w,.039,.086,0xd1dae3);
  box(x,y-h+.016,front+.005,w,.032,.014,0x4c5869);
  box(x,y+.003,front-d*.48,w,.007,d*.77,0xbcc9d7);
  for(let a=-w/2+1.3+(i%2)*.65;a<w/2;a+=1.3)box(x+a,y-h/2,front+.011,.014,h-.05,.011,0x505766);
 }
}
for(let s of [-1,1]){
 let x=axis+s*(half+inset)/2;
 terrace(x,half-inset,base,14,tread,riser);
 for(let off of [inset,half]){
  let X=axis+s*off;
  for(let i=0;i<14;i++){
   let h=(i+1)*riser+.23;
   box(X,h*.5,base-(i+.5)*tread,.43,h,tread+.005,0xa5a8ac);
  }
  for(let i of [-1,1]){
   let x1=X+i*.24;
   quad([x1,.19,base],[x1,.46,base],[x1,2.56,-56.02],[x1,2.29,-56.02],ivory,.8);
  }
  quad([X-.24,.46,base],[X+.24,.46,base],[X+.24,2.56,-56.02],[X-.24,2.56,-56.02],snow);
 }
 // white balustrade on three sides of the raised flag platform
 for(let i=0;i<5;i++){
  let z=-50.55-i*1.34;
  box(axis+s*4.21,2.72,z,.26,1.23,.26,ivory);
  box(axis+s*4.21,3.38,z,.35,.13,.35,snow)
 }
 for(let j=0;j<2;j++)box(axis+s*4.21,2.37+.67*j,-53.23,.14,.14,5.55,ivory)
 for(let j=0;j<26;j++)box(axis+s*4.21,2.68,-50.66-j*.205,.068,.71,.069,ivory)
}
box(axis,1.11,-53.15,8.92,2.22,5.86,0x979fa9);
box(axis,1.17,-50.2,8.77,1.78,.13,0xa8adb1);
for(let k=-3;k<=3;k++)box(axis+1.19*k,1.18,-50.116,.018,1.74,.04,0x80868e);
for(let k=0;k<=2;k++)box(axis,.32+k*.85,-50.115,8.71,.019,.04,0x80868e);
box(axis,2.22,-53.15,9.07,.14,5.94,snow);
for(let j=0;j<2;j++)box(axis,2.39+j*.67,-50.61,8.48,.135,.138,ivory);
for(let j=-19;j<=19;j++)box(axis+j*.21,2.7,-50.61,.065,.71,.067,ivory);
for(let j=-2;j<=2;j++){box(axis+j*2.1,2.77,-50.61,.238,1.12,.25,ivory);box(axis+j*2.1,3.36,-50.61,.34,.14,.34,snow)}
for(let j=0;j<3;j++)box(axis,2.39+j*.21,-53.8,2.7-j*.6,.21,2.7-j*.6,0xa1a5ac);
rod([axis,2.91,-53.8],[axis,20.5,-53.8],.126,0xc5ced7,.063,12);
shadow(axis,-50.24,16,3.5);
for(let [x,w] of [[-27,8],[84,9]])terrace(x,w,-50,14,tread,riser);
// gardens with retaining walls between the paved approaches
for(let [l,u] of [[-40,-31],[-23,-11.8],[6,12.1],[49.9,79.5],[88.5,98]]){
 let x=(l+u)*.5,w=u-l;
 box(x,.97,-54.32,w,1.94,4.6,0x626b72);
 box(x,1.95,-54.32,w,.15,4.72,snow);
 box(x,.4,-51.93,w,.8,.36,0x939497);
 box(x,.84,-51.93,w+.06,.13,.42,snow);
 for(let i=l+.61;i<u-.42;i+=1.08){
  let h=1.55+.19*sin(i*4.22);
  box(i,h*.5,-51.16,1.12,h,1.02,0x384843);
  box(i,h,-51.16,1.11,.125,1.04,snow);
 }
}
let flag=mesh(new T.PlaneGeometry(3.5,2.3,32,8),new T.MeshBasicMaterial({map:canvasTex(600,400,c=>{
 c.fillStyle='#b22f36';c.fillRect(0,0,600,400);c.fillStyle='#fcce56';
 for(let [x,y,r,a] of [[100,100,60,0],[200,40,20,0],[240,80,20,.4],[240,140,20,.6],[200,180,20,0]]){c.beginPath();for(let i=0;i<10;i++){let b=i*PI/5+a;c.lineTo(x+sin(b)*r*(i%2?.385:1),y-cos(b)*r*(i%2?.385:1))}c.fill()}
}),side:T.DoubleSide}));flag.material.map.colorSpace=T.SRGBColorSpace;
flag.material.vertexColors=true;
flag.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(flag.geometry.attributes.position.count*3).fill(1),3));
flag.position.set(axis+.08,18.93,-53.8);
function wave(t){let a=flag.geometry.attributes.position;for(let i=0;i<a.count;i++){let u=(i%33)/32,v=1-floor(i/33)/8;a.setXYZ(i,u*3.36,(v-.5)*2.3-u*u*.72+.11*u*sin(7*u-t*2),.34*u*sin(11*u-t*3+v)+.15*u*cos(6*u-t));let k=.71+.29*cos(11*u-t*3+v)*u+.06*sin(22*u-t*5+v*3);flag.geometry.attributes.color.setXYZ(i,k,k,k)}a.needsUpdate=true;flag.geometry.attributes.color.needsUpdate=true}
// Assembly stage with three tensile roofs
let stage=-2.5;
box(stage,.59,-51.6,17,1.2,6.8,0x783942);box(stage,1.23,-51.6,17.2,.14,6.9,snow);
box(stage,2.69,-54,16.22,3.12,.42,0x322d36);
terrace(stage,14,-46.35,8,.25,.16);
for(let i=0;i<4;i++){
 let x=stage-8.4+5.6*i;
 rod([x,4.93,-48.68],[x,6.55,-48.68],.047,stone)
 if(i<3)rod([x,4.91,-48.69],[x+5.6,4.91,-48.69],.078,ivory)
}
for(let i=0;i<=3;i++)for(let z of [-54.53,-48.72])rod([stage-8.4+i*5.6,0,z],[stage-8.4+i*5.6,5,z],.077,ivory)
for(let i=-1;i<=1;i++){
 function point(a,b){return [stage+5.6*i+2.81*a,4.96+2.04*(1-abs(a))**2*(1-abs(b))**2+.34*a*a*b*b,-51.6+b*3.42]}
 for(let j=-8;j<8;j++)for(let k=-8;k<8;k++)quad(point(j/8,k/8),point((j+1)/8,k/8),point((j+1)/8,(k+1)/8),point(j/8,(k+1)/8),snow,.85+.1*j/8+.015*k)
 rod(point(0,0),[stage+5.6*i,7.7,-51.6],.05,stone)
}
shadow(stage,-51,25,13);
for(let x of [-36,-18,68,76,94]){
 for(let i=-4;i<=4;i++)box(x+i*.9,2.53,-56.04,.077,.89,.077,ivory);
 box(x,2.96,-56.04,7.4,.095,.12,snow)
}
flush();
// Other school buildings and apartment blocks
function jitter(x,y){return sin(x*13+y*8.71)>.25}
function building(x,z,w,d,levels,side,wall,close=false){
 let h=levels*3.47+1.19,sw=abs(side)==1;
 function part(u,y,v,W,H,D,c,k){if(sw)box(x+side*(d/2+v),y,z+u,D,H,W,c,k);else box(x+u,y,z+side*.5*(d/2+v),W,H,D,c,k)}
 part(0,h/2,-d/2,w,h,d,wall);
 for(let s of [-1,1]){
 for(let i=0;i<4;i++)for(let j=0;j<levels;j++){
 let u=w*.5*s,v=-d*.5+(i-1.5)*3.23,y=2.53+j*3.46;
 part(u,y,v,.21,1.96,1.6,r()<.095?amber:0x384755,.8+.24*r());
 if(close)part(u,y-1,v,.55,.11,1.81,snow);
 }
 }
 part(0,h,-d/2,w+1.2,.78,d+1.2,slate);part(0,h+.5,-d/2,w+1.45,.29,d+1.55,snow);
 part(w*.24,h+1,-d/2,w*.17,1.86,d*.46,slate);
 part(w*.24,h+2,-d/2,w*.17+.3,.2,d*.46+.4,snow);
 let count=floor(w/(close?3.39:3.86)),step=w/count;
 for(let i=0;i<count;i++){
 let u=(i-(count-1)/2)*step;
 if(i%4==0)part(u-step*.47,h/2,.13,.32,h,.34,ivory);
 for(let j=0;j<levels;j++){
 let y=2.5+j*3.46,lit=r()<.098;
 if(close&&side==-1)paneSide(u,y,lit);
 else {
  part(u,y,.055,step*.58,1.93,.16,lit?amber:0x384656,.73+r()*.42);
  part(u,y-.99,.18,step*.6,.085,.27,0xa4afba);
  part(u-.25,y,.175,.095,1.93,.078,0x7f8689);
  if(i%3===2&&j%2===1)part(u+step*.39,y-.83,.29,.68,.52,.54,0x87898d)
 }
 }
 }
 function paneSide(u,y,lit){
 if(lit)part(u,y+.71,.326,1.23,.081,.097,0xffefd1);
 if(jitter(u,y))part(u-.66,y,.352,.53,1.98,.084,lit?0xc79163:0x58606b);
 part(u,y,.1,1.94,2.15,.3,lit?amber:0x35495d,.83+r()*.37);
 part(u,y,.3,.087,2.18,.08,stone);part(u,y+.41,.3,2.07,.087,.08,stone);part(u,y-1.13,.25,2.24,.16,.49,snow);
 if(lit)glow(x-d/2-.5,y,z+u,4,.17)
 }
 if(close){part(0,2,.23,6,4,.5,0x313e4a);part(0,4.24,1.3,8,.49,3.4,snow);shadow(x,z,sw?42:w,sw?w:42)}
}
building(111,2,139,20,6,-1,0xc6c1b1,true);
building(-66,-67,61,20,8,2,0xb7b3af,true);
building(-138,9,102,21,6,1,0xaba6a4,true);
for(let s of [-1,1])for(let i=-3;i<=3;i++){
 let col=[0x998e89,0xa1a6b1,0x9a9794,0xaf9b96][floor(r()*4)];
 building(i*50, s*((s>0?173:125)+r()*36),38+r()*9,19,(s<0&&abs(i)<3?4+floor(r()*2):6+floor(r()*9)),-2*s,col);
 if(abs(i)<3)building(s*(149+r()*31),i*52,46,22,6+floor(r()*12),-s,col)
}
flush();
// Low ridges behind the town
for(let k=0;k<3;k++){
 let prev;
 for(let i=0;i<=720;i++){
 let a=TAU*i/720,R=284+k*82,y=30+22*k+18*sin(5*a+k*3)+8*sin(13*a)+4*sin(29*a+1.7*k)+r()*4;
 let A=[R*sin(a),y,R*cos(a)],B=[A[0],-5,A[2]];
 if(prev)quad(...prev,B,A,0x586882);
 prev=[A,B]
 }
}
for(let s of [-1,1]){
 let x=52.5*s;
 shadow(x+s*.78,0,5.2,10.4);
 for(let t of [-1,1]){
 let z=t*3.66;
 rod([x,0,z],[x,2.44,z],.068,snow);
 rod([x,0,z],[x+2*s,0,z],.052,ivory);
 rod([x+2*s,0,z],[x+s*.86,2.44,z],.046,ivory);
 rod([x,2.44,z],[x+s*.86,2.44,z],.046,snow);
 for(let i=0;i<=15;i++){let f=i/15;line([x,2.44*f,z],[x+s*(2-f*1.14),2.44*f,z],0x858e9c)}
 for(let i=0;i<=7;i++)line([x+2*s*i/7,0,z],[x+s*.86*i/7,2.44,z],0x9ca9b3);
 }
 rod([x,2.44,3.71],[x,2.44,-3.71],.081,snow);
 for(let i=0;i<=42;i++){
 let u=i/42,z=(u-.5)*7.32,h=2.44-.16*sin(u*PI);
 line([x,2.44,z],[x+s*.86,h,z],0xa3acb4);
 line([x+s*.86,h,z],[x+2*s,0,z],0x858e9c)
 }
 for(let i=0;i<=15;i++)for(let j=0;j<10;j++){
 let f=i/15,X=x+s*(2-f*1.14);
 line([X,(2.44-.16*sin(PI*j/10))*f,(j-5)*.732],[X,(2.44-.16*sin(PI*(j+1)/10))*f,(j-4)*.732],0x929ca8)
 }
 for(let a of [-34,-2,43]){
 let z=54.7,x=a+s*14.7,c=0x386264;
 box(x,.39,z,1.55,.78,1.3,c);box(x,.81,z,1.57,.1,1.34,snow);shadow(x,z,4,3.8)
 rod([x,0,z],[x,3.78,z],.115,c);
 rod([x,2.64,z],[x-s*2.1,3.46,z],.084,c);
 rod([x,3.76,z],[x-s*2.1,3.76,z],.076,c);
 x-=s*2.1;box(x,3.48,z,.08,1.12,1.87,0xa2babc);
 for(let i of [-1,1]){
 box(x,3.48+.569*i,z,.13,.081,1.93,i>0?snow:c);box(x,3.48,z+.92*i,.14,1.16,.067,c);
 box(x-s*.059,3.28+.224*i,z,.05,.043,.62,ivory);box(x-s*.059,3.28,z+.29*i,.05,.48,.039,ivory)}
 for(let i=0;i<14;i++){
 function hoop(j,y=3.05,w=.24){return [x-s*.32+w*sin(j*TAU/14),y,z+w*cos(j*TAU/14)]}
 rod(hoop(i),hoop(i+1),.023,0xdb5c37,.023,4);
 line(hoop(i),hoop(i+2,2.66,.15),snow);line(hoop(i),hoop(i-2,2.66,.15),snow)
 }
 }
}
// perimeter rail
function fence(x,z,w,side){
 let p=(d,y)=>side?[x,y,z+d]:[x+d,y,z];
 for(let i=0;i<=w;i+=3)rod(p(i,0),p(i,3.24),.051,slate);
 for(let i=0;i<w;i+=.22)line(p(i,.12),p(i,3.2),0x737f8c)
 for(let j=0;j<=15;j++)line(p(0,.21*j),p(w,.21*j),0x798995);
 rod(p(0,3.2),p(w,3.2),.04,snow)
}
fence(-87,66,104,false);fence(30,66,57,false);fence(94,-42,108,true);fence(-105,-34,69,true);
for(let c of [-17,14])for(let i of [-1,1]){
 let z=c+14.5*i;
 box(-94,.52,z,1.1,1.04,1.32,0x316066);box(-94,2.1,z,.19,3.3,.19,0x316066);
 rod([-94,3.55,z],[-94,3.55,z-1.82*i],.09,0x316066);
 box(-94,3.46,z-i*1.85,1.89,1.17,.12,0x9facb4);
 box(-94,3.05,z-i*2.14,.48,.06,.49,0xcf6947);
}
function lamp(x,z,h=7){
 rod([x,0,z],[x,h,z],.113,metal,.058);
 shadow(x,z,3,3);
 for(let i of [-1,1]){
 rod([x,h-.64,z],[x+i*.74,h,z],.035,metal);
 box(x+i*.74,h,z,.54,.24,.38,0xffe3bb);box(x+i*.74,h+.16,z,.59,.082,.4,snow);
 glow(x+i*.74,h-.07,z,5,.32);
 glow(x+i*.74,h-.07,z,1.31,.78);
 glow(x+i*.74,h-.17,z,10,.059)
 }
}
for(let x=-75;x<=75;x+=25)lamp(x===25?30:x,64);
for(let x of [-38,-17,10,54,75,90])lamp(x,-51,5.8);lamp(87.44,19)
flush();
function birch(x,z,h){
 shadow(x,z,h*.82,h*.6);
 function branch(A,len,a,b,w,k){
 let B=[A[0]+len*sin(a)*cos(b),A[1]+len*cos(a),A[2]+len*sin(a)*sin(b)];
 if(k>2)rod(A,B,w,0x4a4042,w*.61,5);else line(A,B,k?0x504e55:0x6d6668);
 if(k===1||k===0)for(let j=0;j<4;j++){
  let theta=b+j*1.61+k;
  line(B,[B[0]+len*.52*sin(theta),B[1]+len*(.31+.35*cos(3*theta)),B[2]+len*.61*cos(theta)],0x767375)
 }
 if(k>1&&abs(a)>.38)line([A[0],A[1]+w,A[2]],[B[0],B[1]+w*.8,B[2]],snow);
 if(k>0){
 branch(B,len*(.73+r()*.21),a*.9+.31*(r()-.5),b+r()-.5,w*.64,k-1);
 for(let j=0;j<(k>=3?2:1);j++)branch(B,len*(.47+.44*r()),a*.68+.24+r()*.67,b+2.4*j+1.45*r(),w*.53,k-1);
 }
 }
 branch([x,0,z],h*.257,.075,r()*TAU,h*.017,6)
}
function pine(x,z,h){
 shadow(x,z,h*1.31,h*.93);
 let trunk=0x433934;
 rod([x,0,z],[x,h,z],h*.021,trunk,.008);
 let width=h*(.207+.116*r()),main=z<-45&&x>-41;
 let layers=main?102:73;
 for(let j=0;j<layers;j++){
  let a=j*2.39996+r()*.56,t=j/layers,y=h*(.17+.82*t),w=width*(1-t)**.71*(.68+r()*.44),d=h*(.018+.042*r())*(1-t*.7);
  let v=(l,s,e)=>[x+w*(l*sin(a)+s*cos(a)),y+e*d,z+w*(l*cos(a)-s*sin(a))];
  let tree=[0x233834,0x273832,0x283a35,0x293835,0x304341][floor(r()*5)];
  let light=.68+.27*r()+.24*t;
  let tip=-.26-r()*.26;
  line(v(0,0,0),v(.92,0,tip),0x453b34);
  let count=main?12:7;
  for(let i=0;i<count;i++){
   let f=i/count,p=f*.9,s=i%2?1:-1;
   let end=p+.26*(1-.51*f),side=s*(.15+.26*r())*(1-f*.62);
   let level=tip*p-.58*sin(p*PI),dy=.38+r()*.92;
   let A=v(p,0,level),B=v(end,side*.22,level+.11),C=v(end+.05,side,level-dy+.36),D=v(p+.03,side*.65,level-.35*dy);
   quad(A,B,C,D,tree,light);
   if(r()<.83){
    let k=.51+.27*r()+.15*t;
    quad(v(p,.0,level+.2),v(end,side*.19,level+.2),v(end+.027,side*.93,level-dy*.84+.51),v(p+.036,side*.61,level-.21*dy+.09),snow,k);
   }
   if(main||i%2==0){
    line(B,v(end+.08,side*1.15,level-dy),tree,light);
    line(D,v(p,side*.95,level-dy*1.21),tree,light);
   }
  }
 }
}
function snowbank(x,z,len,w,h,salt){
 let count=Math.ceil(len*5.4);
 function p(i,j){
  let t=i/count,k=j/8-1;
  let f=.79+.11*sin(5.2*i+salt)+.24*sin(.41*i+k*2)+.12*sin(.22*i+salt);
  let edge=Math.min(1,t*8,(1-t)*8);
  return [x+(t-.5)*len,.004+edge*h*max(0,1-k*k)**1.6*f-.034,z+w*(k+.127*sin(i*.53)+.077*cos(i))];
 }
 for(let i=0;i<count;i++)for(let j=0;j<16;j++){
  let a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);
  let brightness=.91+.035*sin(i*.53)-.096*(c[1]-a[1])-.124*abs(j-8)/8;
  quad(a,b,c,d,snow,brightness)
 }
}
for(let [x,w] of [[-17,11],[9,6],[65,27],[88,8],[-36,9]])snowbank(x,-50.23,w,1.15,.48,x);
for(let x of [-47,-18,8,48,74])snowbank(x,65,19,.86,.34,x);
for(let x of [-35,-18,11,67,90])snowbank(x,-46.98,11,.41,.133,x);
for(let a of [-34,-2,43])for(let s of [-1,1])snowbank(a+14.7*s,54.7,3.6,1.17,.17,a);
for(let s of [-1,1])for(let t of [-1,1])snowbank(53.5*s,3.66*t,3.3,.49,.131,11*t);
for(let x of [20.5,41.5])snowbank(x,-49.94,4.2,.45,.10,x);

for(let s of [-1,1]){
 for(let x of (s<0?[-36,-33,-20,-16,-13,8,11]:[52,56,63,70,75,90,94]))pine(x,-54-r()*2.7,5+r()*4)
 for(let x of (s<0?[-35,-14,9]:[54,68,91]))birch(x,-54,9+r()*4);
 for(let z=s==1?-20:35;z<60;z+=5.1)if(s>0||z<38||z>57)(r()<.6?birch:pine)(s*(88+r()*3),z,7+r()*7);
 flush()
}
for(let x=-91;x<=91;x+=3.5){if(x>10&&x<37)continue;
 (r()<.58?birch:pine)(x,68+r()*6,7+r()*10);
 if(r()<.57)pine(x,76,8+r()*9)
}
for(let i=0;i<5;i++){let x=-76+i*2.9;pine(x,-49,5+r()*3)}
flush();
/*@entrances@*/
effects();
// Footprints stamped into the powder
let tracks=canvasTex(96,200,(c,w,h)=>{
 for(let i=0;i<9500;i++){
  let y=r()*180+10,x=48+(r()-.5)*(y<117?61:48)*sqrt(max(0,1-((y-98)/92)**2));
  if(y>105&&y<126&&r()<.85)continue;
  c.fillStyle=i%17===0?'#a1b3ca58':'rgba(32,49,76,'+(r()*.66)+')';
  c.fillRect(x,y,3,2);
  if(i%3==0){c.fillStyle='#adbed822';c.fillRect(x+3,y+2,3,3)}
 }
 for(let j=0;j<20;j++){
  c.fillStyle='#32425454';c.fillRect(32+r()*6,25+7*j,29,2.7)
 }
 c.strokeStyle='#eaf3fff0';c.lineWidth=5;
 c.beginPath();c.ellipse(48,100,29,88,.0,1.54,4.66);c.stroke()
});
let steps=new T.InstancedMesh(new T.PlaneGeometry(.182,.349).rotateX(-PI/2),new T.MeshBasicMaterial({map:tracks,transparent:true,opacity:.62,depthWrite:false}),460);
let count=0;
function trace(x,z,a,n,d){
 for(let i=0;i<n;i++){
  let s=i%2?1:-1,step=.567+r()*.105,offset=s*(.087+r()*.034),theta=a+.069*sin(i*.139);
  x+=step*sin(theta);z-=step*cos(theta);
  steps.setMatrixAt(count++,new T.Matrix4().makeRotationY(-theta-s*(.051+r()*.127)).scale(new T.Vector3(d,1,d)).setPosition(x+offset*cos(theta),.012,z+offset*sin(theta)))
 }
}
trace(-16,43.3,.963,89,1.06);
trace(1.96,40.2,.224,123,1.12);
trace(-10,-12,1.069,100,1.08);
trace(21.6,-27,.04,40,1.1);
trace(32,43,1.29,39,1);
trace(52,2,-1.924,29,1.09);
steps.count=count;scene.add(steps);

let flakes=new T.BufferGeometry(),fp=[];
for(let i=0;i<29600;i++)fp.push(r(),r(),r());
flakes.setAttribute('position',new T.Float32BufferAttribute(fp,3));
const fall=new T.Points(flakes,new T.ShaderMaterial({uniforms:{...uni,density},transparent:true,depthWrite:false,vertexShader:`
uniform float time,density;
uniform vec2 resolution;
varying float opacity;
void main(){
 vec3 u=position;float f=u.x*497.;
 float t=time*(.64+.82*u.z);
 vec3 size=u.y<.26?vec3(12.,11.,12.):vec3(31.,21.,31.);
 vec3 p=vec3(u.x,fract(u.y*53.),u.z)*size+vec3(.32*time+.4*sin(f+t*.65),-t,.24*cos(.82*t+f)+.15*time);
 vec3 d=mod(p-cameraPosition+.5*size,size)-.5*size;
 float dist=length(d);
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+d,1.);
 float sz=resolution.y*(.0045+.0145*fract(f*3.567))/max(.28,dist);
 gl_PointSize=clamp(sz,1.15,32.);
 opacity=step(fract(u.y*491.),density)*(1.11-.59*fract(f*11.))*(1.-smoothstep(.32,.55,length(d/size)))*smoothstep(.22,.91,dist)*smoothstep(-.05,.15,cameraPosition.y+d.y);
}`,fragmentShader:`
varying float opacity;
void main(){float l=length((gl_PointCoord-.5)*vec2(1.09,.92));gl_FragColor=vec4(.984,.989,1.,opacity*(1.-smoothstep(.06,.5,l)));}`}));
fall.frustumCulled=false;fall.renderOrder=10;scene.add(fall);
let yaw=0,pitch=0,fov=54,tour=false,drag=null,keys={},view=0;
const nav=[...$('nav').querySelectorAll('button')].slice(0,8);
/*@layout@*/
let timer;function toast(t){$('toast').textContent=t;$('toast').style.opacity=1;clearTimeout(timer);timer=setTimeout(()=>$('toast').style.opacity=0,2100)}
function spin(b){tour=b;$('tour').classList.toggle('on',b);$('tour').lastChild.textContent=b?'暂停环视':'自动环视'}
function select(i){
 let [x,z,a,b]=views[i];camera.position.set(x,1.65,z);yaw=a;pitch=b;view=i;spin(false);
 nav.forEach((el,k)=>el.classList.toggle('on',i==k));fov=(innerWidth<650?phoneAngles:angles)[i];resize()
}
function resize(){let w=innerWidth,h=innerHeight;renderer.setPixelRatio(min(max(1.65,devicePixelRatio),3,Math.sqrt(12582912/(w*h)),renderer.capabilities.maxTextureSize/max(w,h)));renderer.setSize(w,h);renderer.getDrawingBufferSize(vp.value);camera.aspect=w/h;camera.fov=fov;camera.updateProjectionMatrix()}
nav.forEach((el,i)=>el.onclick=()=>select(i));
window.addEventListener('resize',resize);select(({stairs:4,main:5,west:6,bars:7})[location.hash.slice(1)]||0);window.addEventListener('hashchange',()=>select(({stairs:4,main:5,west:6,bars:7})[location.hash.slice(1)]||0));
$('tour').onclick=()=>spin(!tour);
$('screen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('可使用浏览器的全屏功能')}};
function toggleUI(){ $('ui').classList.toggle('hide');$('music').hidden=true }
$('hide').onclick=toggleUI;
$('snow').onclick=()=>{let d=density.value;density.value=d>.9?.3:d==0?1:0;toast(d>.9?'小雪':d==0?'大雪':'雪停了')};
let canvas=$('scene');canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,d:0};$('music').hidden=true;spin(false)};
canvas.onpointermove=e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.d+=abs(dx)+abs(dy);
 let k=fov*.022/innerHeight;yaw-=dx*k;pitch=max(-1.44,min(1.44,pitch+dy*k))};
canvas.onpointerup=()=>{if(drag&&drag.d<6&&$('ui').classList.contains('hide'))toggleUI();drag=null};canvas.onpointercancel=()=>drag=null;
canvas.onwheel=e=>{camera.fov=fov=max(14,min(82,fov+e.deltaY*.033));camera.updateProjectionMatrix()};
window.onkeydown=e=>{if(e.ctrlKey||e.altKey||e.metaKey)return;let k=e.key.toLowerCase();keys[k]=true;if(e.repeat)return;
if(k=='h')toggleUI();if('12345678'.includes(k))select(Number(k)-1);if(k=='r')spin(!tour);if(k=='escape'){$('music').hidden=true;$('ui').classList.remove('hide')}};
window.onkeyup=e=>keys[e.key.toLowerCase()]=false;window.onblur=()=>{keys={};drag=null};
if(navigator.maxTouchPoints||innerWidth<650)$('hint').textContent='滑动环顾　·　点按下方切换位置';
setTimeout(()=>$('hint').style.opacity=0,9500);
let music=new Audio(),local=false;
music.volume=.55;music.preload='none';music.src='@audio@';
$('sound').onclick=()=>{$('music').hidden=!$('music').hidden};
$('vol').oninput=e=>music.volume=+e.target.value;
function audioError(){$('info').textContent=local?'浏览器无法播放此音频，请换一个文件。':'在线试听不可用，可导入本地音频或打开下方原曲。';$('play').textContent='重试'}
music.onerror=audioError;
music.onplaying=()=>{$('sound').classList.add('on');$('play').textContent='暂停';if(!local)$('info').textContent='Apple Music 官方试听 · '+Math.round(music.duration)+' 秒';};
music.onpause=()=>{$('sound').classList.remove('on');$('play').textContent=local?'播放':'播放试听'};
function startMusic(){$('play').textContent='加载中';music.play().catch(audioError)}
$('play').onclick=()=>{if(!music.paused)music.pause();else{if(music.error)music.load();startMusic()}};
$('file').onchange=e=>{let f=e.target.files[0];if(!f)return;music.pause();if(local)URL.revokeObjectURL(music.src);local=true;music.src=URL.createObjectURL(f);music.loop=true;$('info').textContent='循环播放 · '+f.name;$('sound').querySelector('span').textContent='本地音乐';startMusic()};
let last=performance.now();
function frame(now){
 let dt=min(.1,(now-last)/1000);last=now;clock.value+=dt;
 if(tour)yaw+=dt*.087;
 let vx=(keys.d?1:0)-(keys.a?1:0),vz=(keys.w?1:0)-(keys.s?1:0),speed=(keys.shift?8:3.9)*dt/max(1,Math.hypot(vx,vz));
 if(vx||vz){
 let p=camera.position,X=p.x+speed*(vx*cos(yaw)+vz*sin(yaw)),Z=p.z+speed*(vx*sin(yaw)-vz*cos(yaw));
 let y=surface(X,Z);
 if(y!==null&&abs(p.y-1.65-y)<.44)p.set(X,1.65+y,Z);
 }
 camera.rotation.set(pitch,-yaw,0,'YXZ');wave(clock.value);
 renderer.render(scene,camera);requestAnimationFrame(frame)
}
function bakeReflections(){
 const probe=new T.WebGLCubeRenderTarget(1024,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const capture=new T.CubeCamera(.4,835,probe);
 capture.position.set(31,12,-68);
 flag.visible=false;fall.visible=false;capture.update(renderer,scene);fall.visible=true;flag.visible=true;
 uni.envGlass.value=probe.texture;
}
requestAnimationFrame(frame);T.DefaultLoadingManager.onLoad=()=>{
 try{bakeReflections()}finally{$('wait').style.display='none'}
};
setTimeout(()=>$('wait').style.display='none',3800);
