import {chromium} from 'playwright-core'
import {start} from '../server.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const srv=start(0,false,':memory:')
await once(srv.server,'listening')
const root='http://127.0.0.1:'+srv.server.address().port
let a,b,browser
const errors=[],dir='test/results/'
fs.mkdirSync(dir,{recursive:true})
async function open(nick,mobile=false){
 const p=await browser.newPage({viewport:mobile?{width:390,height:830}:{width:1280,height:790},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(10000)
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await p.goto(root)
 await p.waitForFunction(()=>window.campus&&!!uni.envGlass.value)
 await p.fill('#nick',nick)
 await p.check('#joinClass');await p.fill('#year','2020');await p.fill('#section','3')
 await p.click('#go');await p.waitForSelector('#buildSnow');return p
}
const btn=(p,n)=>p.getByRole('button',{name:n,exact:true}).click()
const wait=(p,t)=>p.waitForFunction(s=>document.getElementById('feed').textContent.includes(s),t)
const shot=(p,n)=>p.screenshot({path:dir+n+'.jpg',quality:95})
async function place(title,hat,scarf,face,x,size){
 await a.click('#buildSnow');await a.click('#snowNew')
 await a.fill('#snow-title',title);await a.fill('#snow-memo','等下一场雪，一起回二中。')
 await btn(a,hat);await btn(a,scarf);await btn(a,face);await btn(a,size)
 await a.locator('.snowTag input').check()
 if(x===640)await shot(a,'snow-editor')
 await a.click('#chooseSpot')
 if(x!==640){
   await a.waitForTimeout(350)
   assert.ok(await a.locator('#confirmSnow').isDisabled())
   await a.mouse.click(x,617)
 }
 await a.click('#confirmSnow');await wait(a,'1/3')
}
async function finish(){
 await a.waitForTimeout(380);await a.click('#growSnow');await wait(a,'2/3')
 await a.waitForTimeout(380);await a.click('#growSnow');await wait(a,'已堆好');await a.click('#shut')
}
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 a=await open('冬青');b=await open('小林',true)
 await a.waitForFunction(()=>document.querySelector('#members b').textContent==='2 人')
 await place('团团','兔耳','红色','眨眼',640,'标准')
 await btn(a,'邀请一起堆');await btn(a,'邀请 小林 · 2')
 await b.click('#yes');await wait(b,'团团')
 assert.equal(await b.getByText('拆除',{exact:true}).count(),0)
 await b.click('#growSnow');await wait(a,'2/3')
 await a.waitForTimeout(320);await a.click('#growSnow');await wait(b,'已堆好')
 await a.click('#shut')
 await b.click('#shut');await b.click('#buildSnow');await btn(b,'班级专区');await wait(b,'团团')
 await b.click('#snowNew');await shot(b,'snow-mobile');await b.click('#shut')
 await b.close()
 await a.waitForTimeout(350)
 await place('小松','耳罩','松绿','惊喜',120,'小巧');await finish()
 await place('冬冬','礼帽','橘黄','微笑',1160,'标准');await finish()
 assert.equal(srv.campus.snowfield.items.length,3)
 await a.waitForTimeout(2900)
 await shot(a,'snowfield')
 await a.mouse.click(640,365);await wait(a,'团团')
 await btn(a,'改装');await a.fill('#snow-title','圆圆');await a.click('#chooseSpot')
 await wait(a,'圆圆')
 await btn(a,'移动');await a.waitForTimeout(400)
 await a.mouse.click(640,507);await a.click('#confirmSnow');await wait(a,'圆圆')
 await a.waitForTimeout(350)
 await btn(a,'拆除');await a.click('#yes');await wait(a,'我的 2 / 3')
 assert.equal(srv.campus.snowfield.items.length,2);assert.deepEqual(errors,[])
 console.log('Free placement, overlap warning, invitations, class gallery, three designs, picking, editing, relocation and removal passed')
}catch(e){
 if(a)await shot(a,'snow-fail').catch(()=>{})
 if(b&&!b.isClosed())await shot(b,'snow-phone-fail').catch(()=>{})
 throw e
}finally{await browser?.close();srv.stop()}
