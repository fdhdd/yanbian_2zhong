import {chromium} from 'playwright-core'
import {start} from '../server.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const srv=start(0,false,':memory:')
await once(srv.server,'listening')
const origin='http://127.0.0.1:'+srv.server.address().port
const shots='test/results'
fs.mkdirSync(shots,{recursive:true})
let browser,a,b
const errors=[]
const shot=(p,n)=>p.screenshot({path:shots+'/'+n+'.jpg',quality:93})
async function open(url,width=1280,height=790){
  const p=await browser.newPage({viewport:{width,height},acceptDownloads:true})
  p.setDefaultTimeout(12000)
  p.on('pageerror',err=>{errors.push(err.message);console.log('ERR',err.message.slice(0,400))})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,400))})
  await p.goto(url)
  await p.waitForFunction(()=>window.campus&&uni.envGlass.value!==null)
  return p
}
const expectText=(p,sel,s)=>p.waitForFunction(([selector,txt])=>document.querySelector(selector)?.textContent.includes(txt),[sel,s])
const click=(p,sel)=>p.locator(sel).click()
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 a=await open(origin)
 await shot(a,'lobby')
 await click(a,'#solo');await a.keyboard.press('5');assert.equal(await a.evaluate(()=>view),4);await click(a,'#exitSolo')
 await a.fill('#nick','小林');await click(a,'#private')
 await expectText(a,'#members b','1 人')
 await a.waitForFunction(()=>location.search.includes('room='))
 const link=a.url()
 b=await open(link)
 await b.fill('#nick','冬青');await click(b,'#go')
 await expectText(a,'#members b','2 人');await expectText(b,'#members b','2 人')
 console.log('joined')
 await a.keyboard.down('d');await a.waitForTimeout(370);await a.keyboard.up('d')
 await a.waitForTimeout(650)
 const state=srv.rooms.values().next().value
 assert.ok(state.active[0].x>2.2)
 await click(a,'#buildSnow');await click(a,'#snowNew');await click(a,'#chooseSpot');await click(a,'#confirmSnow')
 await expectText(a,'#feed','1/3')
 await click(b,'#buildSnow');await click(b,'.snowRow');await click(b,'#growSnow');await expectText(a,'#feed','2/3')
 await a.waitForTimeout(350)
 await click(a,'#growSnow');await expectText(b,'#feed','已堆好')
 await click(a,'#shut');await click(b,'#shut')
 await click(b,'#greet');await expectText(a,'#toast','挥手')
 await a.waitForTimeout(250);await shot(a,'together')
 await click(b,'#chat');await b.fill('#words','操场见！');await b.press('#words','Enter')
 await click(a,'#chat');await expectText(a,'#feed','操场见')
 await shot(a,'chat')
 await click(a,'#wall');await a.fill('#words','待到下一个冬天');await a.press('#words','Enter')
 await click(b,'#wall');await expectText(b,'#feed','下一个冬天')
 await click(b,'#shut');await click(a,'#shut')
 await click(b,'#throw');await click(a,'#seat');await expectText(a,'#seat','起身')
 await click(a,'#cameraBtn');await a.waitForFunction(()=>document.body.classList.contains('taking'))
 await a.waitForFunction(()=>!document.body.classList.contains('taking'))
 await expectText(a,'#prompt','合影')
 const event=a.waitForEvent('download');await click(a,'#yes');const download=await event;await download.saveAs(shots+'/group.jpg')
 console.log('interactions and download')
 await b.setViewportSize({width:390,height:830});await b.waitForTimeout(500);await shot(b,'mobile')
 await b.setViewportSize({width:1280,height:790})
 state.active.find(p=>p.id===2).conn.terminate()
 await a.waitForTimeout(1900)
 await expectText(b,'#members b','2 人');assert.equal(state.active.length,2)
 assert.equal(state.state.serial,2)
 await b.keyboard.press('5');await b.waitForFunction(()=>view===4)
 await a.keyboard.press('5');await a.waitForFunction(()=>view===4)
 await click(a,'#members');await a.getByText('牵手',{exact:true}).click()
 await expectText(b,'#prompt','牵手');await click(b,'#yes')
 await expectText(a,'#seat','松开');await expectText(b,'#seat','松开')
 await a.waitForTimeout(500);await shot(a,'pair')
 await click(b,'#seat');await expectText(a,'#seat','坐下')
 await click(a,'#more');await a.getByText('锁定房间',{exact:true}).click()
 await expectText(a,'#feed','解除锁定')
 await b.close();await expectText(a,'#members b','1 人')
 console.log('resume, warp, lock and departure')
 assert.deepEqual(errors,[])
} catch(e){
 if(a&&!a.isClosed())await shot(a,'fail-a').catch(()=>{})
 if(b&&!b.isClosed())await shot(b,'fail-b').catch(()=>{})
 throw e
}finally{await browser?.close();srv.stop()}
