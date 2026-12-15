// All connections are deliberately local. One real Edge tab + 99 simulated guests.
import {WebSocket} from 'ws'
import {chromium} from 'playwright-core'
import {once} from 'node:events'
import {start} from '../server.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const delay=ms=>new Promise(r=>setTimeout(r,Math.max(0,ms)))
const srv=start(0,false,':memory:')
await once(srv.server,'listening')
const host='127.0.0.1:'+srv.server.address().port
const connect=code=>new WebSocket('ws://'+host+'/live/'+code,{origin:'http://'+host})
const N=100,steps=54,interval=360
let browser
fs.mkdirSync('test/results',{recursive:true})
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 const page=await browser.newPage({viewport:{width:1260,height:780}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(15000)
 await page.goto('http://'+host)
 await page.waitForFunction(()=>window.campus&&uni.envGlass.value)
 await page.fill('#nick','集合照')
 await page.click('#go')
 await page.waitForFunction(()=>document.querySelector('#members b').textContent==='1 人'&&!document.body.classList.contains('lobby'))
 const code='campus'
 const guests=[],latest=new Map(),seen=new Set()
 let closed=0,active=false,bytes=0,messages=0,corrections=0
 const room=srv.campus
 for(let i=1;i<N;i++){
   const ws=connect(code)
   ws.on('close',()=>closed++)
   ws.on('message',b=>{
     if(!active)return
     bytes+=b.length;messages++
     const m=JSON.parse(b)
     if(m.t==='snap')corrections++
     if(m.t==='move'&&m.positions.some(row=>row[0]===100))latest.set(i,m.positions.find(row=>row[0]===100)[2])
   })
   await once(ws,'open')
   const reply=once(ws,'message')
   ws.send(JSON.stringify({t:'join',name:'校友'+(i+1),color:i%8}))
   const w=JSON.parse((await reply)[0])
   const [,x,z]=w.positions.find(row=>row[0]===w.id)
   guests.push({ws,x,z,epoch:w.epoch})
 }
 await page.waitForFunction(()=>document.querySelector('#members b').textContent==='100 人')
 assert.equal(room.active.length,100)
 const extra=connect(code);await once(extra,'open')
 const rejection=once(extra,'close');extra.send('{"t":"join"}')
 assert.equal((await rejection)[0],4008)
 console.log('100 participants; overflow rejected')
 await page.click('#cameraBtn')
 await page.waitForFunction(()=>document.querySelector('#prompt span').textContent.includes('合影'))
 const event=page.waitForEvent('download')
 await page.click('#yes')
 await (await event).saveAs('test/results/hundred.jpg')
 await page.keyboard.press('2')
 await delay(650)
 await page.evaluate(()=>{window.sample=0;function count(){window.sample++;requestAnimationFrame(count)}count()})
 active=true
 const t0=performance.now()
 for(let j=0;j<steps;j++){
   for(let g=0;g<9;g++){
     await delay(t0+j*interval+g*40-performance.now())
     for(let k=g;k<guests.length;k+=9){
       const {ws,x,z,epoch}=guests[k]
       ws.send(JSON.stringify({t:'move',epoch,x,z:z-(j+1)*35,a:0}))
     }
   }
 }
 await delay(500)
 active=false
 const seconds=(performance.now()-t0)/1000
 const frames=await page.evaluate(()=>window.sample)
 assert.equal(guests.length,99)
 for(const [i,z] of latest)if(z===guests.at(-1).z-steps*35)seen.add(i)
 assert.equal(seen.size,99)
 assert.equal(closed,0);assert.equal(corrections,0)
 assert.deepEqual(errors,[])
 assert.equal(room.active.length,100)
 await page.screenshot({path:'test/results/field.jpg',quality:95})
 const result={clients:100,browserTabs:1,movingSimulations:99,seconds:+seconds.toFixed(2),
   inputMotions:99*steps,receivedDeltasAndEvents:messages,bytesTo99:bytes,
   averageDownKBpsPerSimulatedGuest:+(bytes/99/1000/seconds).toFixed(2),
   approximateLocalBrowserFps:+(frames/seconds).toFixed(1),guestsReceivedFinalPlayer100:seen.size,
   extraRejected:true,closed,corrections,errors}
 console.log(result)
 fs.writeFileSync('test/results/load.json',JSON.stringify(result,null,2))
}finally{await browser?.close();srv.stop()}
