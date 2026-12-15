// South gate and west gate. Local +Z points out onto the street.
{
 const frost=0xdfe8f1, granite=0x9b9da2, basalt=0x424854, steel=0x687582, joint=0x656b77
 function place(x,z,side,draw){
  const a=shadows.length,b=glows.length,c=scene.children.length
  draw()
  const world=(u,v)=>side?[x-v,z+u]:[x+u,z+v]
  for(const m of [P,L])for(let j=0;j<m.length;j+=3)[m[j],m[j+2]]=world(m[j],m[j+2])
  for(const obj of scene.children.slice(c)){
   const p=obj.position;[p.x,p.z]=world(p.x,p.z);if(side)obj.rotation.y-=PI/2
  }
  for(const s of shadows.slice(a)){
   [s[0],s[1]]=world(s[0],s[1]);if(side)[s[2],s[3]]=[s[3],s[2]]
  }
  for(const s of glows.slice(b))[s[0],s[2]]=world(s[0],s[2])
  flush()
 }
 function plaque(x,y,z,w,h,bg,ink,vertical=false){
  const map=canvasTex(vertical?256:2048,vertical?2048:640,(ctx,W,H)=>{
   ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)
   for(let j=0;j<19500;j++){
    ctx.fillStyle=j%2?'#fff4de0d':'#16213618'
    ctx.fillRect(r()*W,r()*H,1+r()*3,1+r()*2)
   }
   ctx.fillStyle='#0002'
   for(let i=1;i<6;i++)if(vertical)ctx.fillRect(0,i*H/6,W,3);else ctx.fillRect(i*W/6,0,3,H)
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.shadowBlur=7;ctx.shadowColor='#000b';ctx.shadowOffsetY=6
   const g=ctx.createLinearGradient(0,0,W,vertical?H:0)
   g.addColorStop(0,ink);g.addColorStop(.46,ink==='#394350'?'#525763':'#fff1b0');g.addColorStop(1,ink)
   ctx.fillStyle=g
   if(vertical){
    ctx.font='205px STXingkai,KaiTi,serif'
    ;[...'延边第二中学'].forEach((s,j)=>ctx.fillText(s,W/2,H*(.102+.161*j)))
   }else{
    ctx.font='bold 150px KaiTi,serif'
    ;[...'吉林省延边第二中学'].forEach((s,j)=>ctx.fillText(s,296+j*182,241))
    ctx.font='bold 80px Georgia,serif'
    ctx.fillText('YANBIAN NO.2 HIGH SCHOOL OF JILIN PRO.',W/2,403,1792)
   }
  })
  map.colorSpace=T.SRGBColorSpace
  const panel=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  panel.position.set(x,y,z)
 }
 function tiles(x,w,h,d,c){
  box(x,h/2,0,w,h,d,c)
  const n=Math.round(w/1.12),m=Math.round(h/1.24)
  for(let i=1;i<m;i++)for(const s of [-1,1]){
   box(x,h*i/m,s*d*.5,w,.018,.018,joint)
   box(x+s*w/2,h*i/m,0,.018,.018,d,joint)
  }
  for(let i=1;i<n;i++)box(x-w/2+i*w/n,h/2,d/2,.016,h,.013,joint)
  box(x,h+.06,0,w+.12,.12,d+.14,frost)
  shadow(x,0,w*1.85,d*2.6)
 }
 function railing(start,end,depth,h=1.65){
  // Rolling sections with arched posts, scissor links and casters.
  let count=Math.ceil((end-start)/1.55),w=(end-start)/count
  for(const z of [depth]){
   for(let i=0;i<=count;i++){
    let x=start+i*w
    for(let s of [-1,1]){
     const u=x+s*.096
     box(u,h*.57,z,.053,h*.91,.097,basalt)
     box(u,.133,z,.096,.24,.21,0x2c313a)
     box(u,.26,z,.11,.083,.18,0xbd9f65)
    }
    box(x,h*1.018,z,.226,.064,.117,steel)
    box(x,h*1.018+.043,z,.238,.035,.12,frost)
    if(i<count){
     for(const y of [.21,h-.14])box(x+w/2,y,z,w,.044,.066,steel)
     for(let j=1;j<7;j++){
      let v=x+j*w/7
      box(v,h*.53,z,.031,h*.84,.038,basalt)
      rod([v,h-.10,z],[v,h+.004,z],.044,steel,.002,4)
     }
     for(let t of [0,1])line([x,.19+t*(h-.39),z+.047],[x+w,h-.2-t*(h-.39),z+.047],steel)
    }
   }
   shadow((start+end)/2,z,end-start,2.1)
  }
 }
 function globe(x,y,z,radius){
  for(let j=0;j<24;j++)for(let i=0;i<14;i++){
   const p=(a,b)=>[x+radius*sin(PI*b/14)*cos(a*TAU/24),y-radius*cos(PI*b/14),z+radius*sin(PI*b/14)*sin(a*TAU/24)]
   const col=[0x797d86,0xbac1cf,0xd2dae6,0x565c6a,0x242c38,0x474850,0x363b4d,0xb2bbd1,0xe1ecfc,0xb4c9e6,0x96a8c9,0x9ea6bd,0x819ab8,0x607b9f][i]
   quad(p(j,i),p(j+1,i),p(j+1,i+1),p(j,i+1),col,1+.15*sin(j*8.4)+.12*cos(j*.22))
  }
 }
 function orbit(x,y,z,radius,tilt,tube,c){
  const p=t=>[x+radius*cos(t),y+radius*tilt*cos(t)+.17*sin(t),z+radius*.76*sin(t)]
  for(let i=0;i<48;i++)rod(p(i*TAU/48),p((i+1)*TAU/48),tube,c,tube,6)
 }
 function pavement(x,z,w){
  box(x,.051,z,w,.1,.21,granite)
  for(let j=-w/2;j<w/2;j+=1.5)box(x+j,.105,z,.02,.012,.21,basalt)
 }
 place(23.5,102,false,()=>{
  // Tall pale stone pylon and recessed bank of metal fins.
  const cream=0xd7d5d1
  tiles(-16.15,6.46,20.9,4.6,cream)
  for(let side of [-1,1]){
   let z=side*2.32
   box(-16.58,10.32,z,3.49,20.65,.11,0x303641)
   for(let i=0;i<10;i++)box(-18.13+i*.343,10.44,z+side*.15,.106,20.84,.27,0x858784)
   for(let j=1;j<7;j++)box(-16.58,j*3,z+side*.18,3.48,.07,.06,basalt)
   for(let x of [-14.22,-13.46]){
    box(x,3.19,z,.54,3.64,.082,0x777876)
    for(let j=0;j<9;j++)box(x,1.72+.37*j,z+side*.058,.23,.183,.04,0x48515e)
   }
  }
  plaque(-13.9,13.89,2.344,1.66,11.08,'#bfc2c7','#394350',true)
  box(-1,6.99,0,42,1.24,5.38,cream)
  box(-1,6.41,0,42.06,.12,5.43,0xb0b5bb)
  box(-1,7.67,0,42.15,.132,5.54,frost)
  for(let i=-21;i<20;i++){
   box(i,7,2.697,.013,1.19,.016,0x89919d)
   if(i%4===0){
    box(i,6.317,.62,.62,.063,.55,0xffe5b7);glow(i,6.23,.67,2.48,.29)
   }
  }
  // Slatted side bays.
  for(const side of [-1,1])for(let i=0;i<5;i++){
   const u=side*(13.74+4.84*i)
   if(side<0&&i===0)continue
   tiles(u,1.02,8.01,4.94,cream)
   for(let off of [-.53,.53])box(u+off,4,2.4,.175,8.06,.38,cream)
   box(u+side*2.42,7,0,4.88,1.23,4.77,cream)
   box(u+side*2.42,7.68,0,4.84,.16,4.84,snow)
   box(u+side*2.42,3.13,-.96,4.1,6.24,.18,0x344350)
   for(let k=0;k<=9;k++)box(u+side*(.62+k*.402),3.22,1.46,.123,6.43,.22,0x31383f)
   box(u+side*2.42,5.36,1.46,4.12,.15,.32,basalt)
  }
  tiles(12.3,1.95,6.3,4.2,granite)
  for(let side of [-1,1]){
   railing(9.5*side-2.53,9.5*side+2.53,.78)
   shadow(side*10,0,13,9)
  }
  box(0,1.13,1.1,8.85,2.26,.92,0x222833)
  box(0,2.29,1.1,8.94,.071,.99,snow)
  plaque(0,1.13,1.564,8.84,2.255,'#242932','#d5a855')
  shadow(0,1.2,14,3.9)
  // Folded red steel sail, globe, and orbit on the central island.
  for(let i=0;i<3;i++){
   box(0,.17+i*.34,-22,7.42-i*.84,.34,4.61-.72*i,i===1?basalt:0x9f9da2)
   box(0,.354+i*.34,-22,7.47-i*.84,.036,4.64-.72*i,snow)
  }
  shadow(0,-22,14,10)
  for(let i=0;i<40;i++){
   function wing(t,j){
    let h=t**1.32
    return [-.21+1.88*h+(j===0?-2.09:j===1?.21:1.23)*(1-h),
     1.01+6.81*t+(j===0?1.47*(1-t):0),-22+(j===1?1.02:-.08)*(.85-.56*t)+.39*sin(5*t)]
   }
   for(let k=0;k<3;k++){
    let p=i/40,q=(i+1)/40,j=(k+1)%3
    quad(wing(p,k),wing(p,j),wing(q,j),wing(q,k),[0xdc3441,0xa4172b,0xc3263a][k],1.06+.16*sin(p*6))
   }
  }
  globe(-.1,6.08,-22,.69)
  orbit(-.1,6.06,-22,1.56,.41,.16,0xc32231)
  orbit(-.1,6.35,-22,1.88,.73,.088,0x9b1e30)
  pavement(-14,13.9,23);pavement(14,13.9,23)
  for(const side of [-1,1]){
   snowbank(14*side,13.49,17,.59,.24,side)
   for(let i=0;i<3;i++){pine(side*(14+i*2.6),-9-i*4.8,6.2+i);birch(side*(17+i*2.6),7-i*4,8.8+i*.8)}
   for(let j=0;j<18;j++){
    const z=-7-j*1.12
    box(12*side,.49,z,2,.98,1.19,0x394135)
    box(12*side,.98+sin(j*3.4)*.035,z,2.1,.135,1.21,snow)
   }
   lamp(9*side,-11,5.4);lamp(15*side,10,7.3)
  }
 })
 place(-99,48,true,()=>{
  // A radiused stone arch. Each voussoir has its own joints and soffit.
  const stone=0x9b9ca4
  function frame(t,a,b,z){
   const c=t>.42?(t-.42)/.58:0,angle=min(t/.42,1)*PI/2
   return [-4.6-(3.91+a)*cos(angle)+c*12.81,2.65+(3.91+a)*sin(angle)+b,z]
  }
  for(let i=0;i<54;i++){
   const p=(a,z,dt,b=0)=>frame((i+dt)/54,a,b,z)
   for(let side of [-1,1]){
    let z=side*1.14
    for(let j=0;j<3;j++){
     let a=[-.62,-.25,.35,.64][j],b=[-.62,-.25,.35,.64][j+1]
     quad(p(a,z,0),p(b,z,0),p(b,z,1),p(a,z,1),j===1?0xa7a9b3:0x80828c,.93+.05*sin(i*32))
     line(p(a,z*1.004,0),p(b,z*1.004,0),0x42495a)
     line(p(a,z*1.004,0),p(a,z*1.004,1),0x42495a)
    }
   }
   for(let a of [-.62,.64]){
    quad(p(a,1.14,0),p(a,-1.14,0),p(a,-1.14,1),p(a,1.14,1),a<0?0x656b77:snow)
    if(a<0)line(p(a,1.14,0,-.004),p(a,-1.14,0,-.004),0x4d5668)
   }
   if(i===53)quad(p(-.62,1.14,1),p(.64,1.14,1),p(.64,-1.14,1),p(-.62,-1.14,1),0x7e8490)
  }
  for(let x of [-4,-.25,3.5]){
   rod([x,5.87,0],[x,5.97,0],.348,steel,.348,20)
   for(let j=0;j<20;j++){
    const q=i=>[x+.294*sin(i*PI/10),5.866,.294*cos(i*PI/10)]
    quad(q(j),q(j+1),[x,5.866,0],[x,5.866,0],0xffe2a7)
   }
   glow(x,5.8,0,2.5,.36)
  }
  tiles(-7.66,4.88,2.89,3.37,stone)
  for(let j=0;j<3;j++){
   let x=-7.2+j*.74
   box(x,4.8,0,.54,6.3+.28*j,1.76,granite)
   box(x,7.98+.14*j,0,.63,.12,1.83,snow)
  }
  for(let i=0;i<3;i++){
   let x=-9.07+i*1.14
   box(x,1.56,1.704,.99,1.45,.078,0x334865)
   for(let j=0;j<11;j++)box(x,2.132-j*.105,1.75,.4+r()*.41,j===0?.047:.016,.012,j===0?frost:0x819aaa)
  }
  tiles(5.98,1.85,5.07,2.02,stone)
  for(let s of [-1,1])box(5.98+s*.405,5.5,0,.53,1.03,1.38,granite)
  box(5.98,5.64,0,1.96,.5,2.16,0x80828b)
  plaque(5.98,2.535,1.019,.94,4.08,'#202531','#d7aa5b',true)
  for(let j=0;j<20;j++){
   const rim=(j,z)=>[3.59+1.48*sin(j*PI/40),3.02*(1-cos(j*PI/40)),z]
   for(let z of [-.98,.98])quad(rim(j,z),rim(j+1,z),[5.09,rim(j+1,z)[1],z],[5.09,rim(j,z)[1],z],stone,.87)
   quad(rim(j,.98),rim(j+1,.98),rim(j+1,-.98),rim(j,-.98),granite,.93-j*.016)
  }
  rod([5.98,7.17,0],[5.98,10.12,0],.103,steel,.008,12)
  globe(5.98,8.21,0,.596);orbit(5.98,8.21,0,1.16,.37,.036,0x929396)
  railing(-5.16,-1.93,.6,1.45);railing(2.31,4.57,.6,1.45)
  railing(7,9.64,.84,1.44)
  // Guardhouse with a glazed corner, warm windows and metal awning.
  box(13.6,3.95,2.8,8,7.9,10,0xc3c3be)
  box(13.6,4.36,2.8,8.53,.46,10.54,steel)
  box(13.6,4.63,2.8,8.61,.085,10.58,frost)
  for(let j=0;j<5;j++){
   let z=-1+j*1.79
   for(let y of [1.99,6.32]){
    box(9.54,y,z,.19,1.95,1.61,y===1.99&&j<3?0xffcf93:0x344860)
    box(9.396,y+.43,z,.12,.084,1.7,steel)
    box(9.39,y,z,.12,1.94,.083,steel)
    box(9.39,y-.98,z,.38,.1,1.81,snow)
   }
  }
  box(9.47,1.43,4.47,.22,2.86,1.55,basalt)
  box(9.21,3,4.47,1.1,.15,2.05,steel)
  for(let j=0;j<4;j++){
   let x=-9.73+j*2.82
   rod([x,0,6],[x,.67,6],.074,0xdbac4c)
   rod([x,.39,6],[x,.56,6],.079,basalt)
   if(j<3)for(let k=0;k<6;k++)rod([x+k*.47,.67,6],[x+(k+1)*.47,.67,6],.059,k%2?basalt:0xe7ba4e)
  }
  for(let i of [-1,1]){
   pine(i*7.12,-5.44,6.2);pine(i*9.13,-11.43,8.75)
   snowbank(i*6.48,2.22,6.86,.74,.23,i)
  }
  shadow(9.69,3.4,5,11)
 })
 // East exercise strip. Graded horizontal bars and a climbing frame.
 const teal=0x148680
 for(let j=0;j<=7;j++){
  let z=27.1-j*2.8,x=83.35,h=2.61-.102*j
  rod([x,0,z],[x,h,z],.074,teal,.074,12)
  rod([x,0,z],[x,.145,z],.13,slate,.105,9)
  rod([x,h-.026,z],[x,h+.042,z],.079,0xffcf52,.032,12)
  shadow(x,z,1.2,1.21)
  if(j>0){
   for(let i=0;i<(j===1?7:1);i++){
    let y=h-.103-i*.31
    rod([x,y,z],[x,y,z+2.8],.025,i?teal:0x465662,.025,10)
    for(let u of [z,z+2.8])rod([x,y-.046,u],[x,y+.046,u],.084,teal,.084,8)
    if(!i)line([x,y+.026,z],[x,y+.026,z+2.8],frost)
   }
  }
 }
 for(let j=0;j<3;j++){
  let x=84.88+j*.52
  for(let z of [8,10.4])rod([x,0,z],[x,1.22,z],.057,0xdbc253)
  rod([x,1.2,8],[x,1.2,10.4],.046,0xd1aa53)
 }
 for(let i=0;i<54;i++){
  let z=35-i*.76,x=87.34,h=.82+.12*r()
  box(x,.17,z,1.54,.34,.76,granite)
  box(x,.355,z,1.55,.048,.76,snow)
  box(x,h*.57,z,1.31,h,.78,0x535344)
  box(x,h*1.05,z,1.33,.077,.785,snow)
  for(let j=0;j<13;j++){
   let p=[x-.7+r()*.16,h*.76,z+.75*(r()-.5)]
   line(p,[p[0]-.19*r(),p[1]+.37*r(),p[2]+.15*r()],0x65543a)
  }
 }
 for(let z of [29,23,15,6])birch(87.26,z,6.8+r()*2)
 flush()
}
