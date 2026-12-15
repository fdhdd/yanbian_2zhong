import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
fs.mkdirSync('dist',{recursive:true})
for(const name of ['app.css','client.js','people.js','graduates.js','schoolroom.js','snow.js','sculpt.js'])fs.copyFileSync('client/'+name,'dist/'+name)
for(const name of ['ground.jpg','noise.png','sky.jpg','snow-n.jpg','ao.png','three.min.js'])fs.copyFileSync('../src/'+name,'dist/'+name)
fs.copyFileSync('world.mjs','dist/world.mjs')
let js=read('../src/main.js')
function edit(a,b){
  if(!js.includes(a))throw Error('Missing scene hook: '+a)
  js=js.replace(a,()=>b)
}
edit('/*@layout@*/',read('world.mjs').split('export function destination')[0].replaceAll('export ',''))
edit('/*@entrances@*/',read('../src/entrances.js'))
for(const [k,v] of Object.entries({sky:'sky.jpg',bump:'snow-n.jpg',ao:'ao.png',ground:'ground.jpg',noise:'noise.png',audio:read('../src/preview.txt').trim()}))edit('@'+k+'@',v)
edit("function select(i){","function select(i){if(window.campus?.warp(i))return;")
edit("window.onkeydown=e=>{","window.onkeydown=e=>{if(e.target.matches('input,textarea,select')||window.campus?.busy())return;")
edit("if(tour)yaw","if(window.campus?.busy())keys={};if(tour)yaw")
edit("renderer.render(scene,camera);requestAnimationFrame(frame)","if(!window.campus?.draw(now,dt))renderer.render(scene,camera);window.campus?.after();requestAnimationFrame(frame)")
edit("min(max(1.65,devicePixelRatio),3,Math.sqrt(12582912/(w*h))","min(window.detailScale||1.15,devicePixelRatio*1.35,Math.sqrt(4200000/(w*h))")
edit("const uni={","const uni={lightLevel:{value:1},")
edit("uniform sampler2D noiseMap","uniform float lightLevel;uniform sampler2D noiseMap")
edit("vec3 finish(vec3 c){",`vec3 finish(vec3 c){
 float night=max(0.,1.-lightLevel);
 float sun=max(0.,lightLevel-1.);
 float lamp=smoothstep(.15,.42,c.r-c.b)*smoothstep(.57,.89,c.r);
 c=mix(c,c*vec3(.40,.56,.77),night*(1.-lamp));
 c+=vec3(.19,.178,.132)*sun*(1.-lamp);`)
edit("new T.WebGLCubeRenderTarget(1024","new T.WebGLCubeRenderTarget(innerWidth<700?256:512")
edit("let vx=(keys.d?1:0)-(keys.a?1:0),vz=(keys.w?1:0)-(keys.s?1:0)","let vx=(keys.d?1:0)-(keys.a?1:0)+(window.stick?.x||0),vz=(keys.w?1:0)-(keys.s?1:0)+(window.stick?.z||0)")
edit("if(vx||vz){","if((vx||vz)&&!window.campus?.busy()){")
edit("if(tour)yaw+=dt*.087","if(tour&&!window.campus?.busy())yaw+=dt*.087")
let page=read('../src/index.tpl')
 .replace('高清漫游','冬日同游')
 .replace('</head>','<meta name="referrer" content="no-referrer"><link rel="stylesheet" href="/app.css"></head>')
 .replace('<body>','<body class="lobby">')
 .replace('<div id="toast">',()=>read('client/ui.html')+'<div id="toast">')
 .replace(/<script>\/\* @license@[\s\S]*?@three@\s*<\/script>/,'<script src="/three.min.js"></script>')
 .replace('@main@',()=>js)
 .replace('</body>','<script type="module" src="/client.js"></script></body>')
fs.writeFileSync('dist/index.html',page)
fs.writeFileSync('dist/_headers','/*\n  Referrer-Policy: no-referrer\n  Permissions-Policy: microphone=(), camera=()\n  X-Content-Type-Options: nosniff\n')
fs.copyFileSync('../src/three.LICENSE','dist/three.LICENSE')
console.log('Built online/dist')
