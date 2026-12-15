// Stop and restart the server against a real disposable SQLite database.
import {chromium} from 'playwright-core'
import {start} from '../server.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
const dir='test/results'
fs.mkdirSync(dir,{recursive:true})
const db=dir+'/campus-'+crypto.randomUUID()+'.sqlite'
let srv,browser,origin
async function boot(port=0){
  srv=start(port,false,db)
  await once(srv.server,'listening')
  origin='http://127.0.0.1:'+srv.server.address().port
  assert.equal(srv.idle,true)
}
const wait=(p,id,txt)=>p.waitForFunction(([id,txt])=>document.getElementById(id).textContent.includes(txt),[id,txt])
const click=(p,id)=>p.locator('#'+id).click()
const photo=(p,name)=>p.screenshot({path:dir+'/'+name+'.jpg',quality:94})
const errors=[]
async function lobby(ctx,number){
 const p=await ctx.newPage()
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(16000)
 await p.goto(origin)
 await wait(p,'count',number+' / 100')
 await wait(p,'localTime','延吉')
 return p
}
async function join(p,name){
 await p.fill('#nick',name)
 await click(p,'go')
 await wait(p,'members','延吉')
 assert.equal(p.url(),origin+'/')
}
try{
 await boot()
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const ctx=await browser.newContext({viewport:{width:1280,height:790}})
 let a=await lobby(ctx,0)
 await join(a,'小林')
 await click(a,'buildSnow');await click(a,'snowNew');await click(a,'chooseSpot');await click(a,'confirmSnow');await wait(a,'feed','1/3')
 const ctx2=await browser.newContext({viewport:{width:390,height:830},hasTouch:true,isMobile:true})
 const b=await lobby(ctx2,1)
 await photo(b,'campus-mobile')
 await join(b,'冬青')
 await wait(a,'members','2 人')
 await click(b,'buildSnow');await b.locator('.snowRow').click();await click(b,'growSnow');await wait(a,'feed','2/3')
 await click(a,'growSnow');await wait(b,'feed','已堆好')
 await click(a,'shut');await click(b,'shut')
 await click(a,'wall');await click(b,'wall')
 const msg='等下一场雪，我们再来操场走走。'
 await a.fill('#words',msg);await a.press('#words','Enter')
 await wait(b,'feed',msg)
 await wait(a,'feed','删除')
 assert.equal(await b.locator('#feed button').count(),0)
 await photo(a,'wall')
 await b.close();await a.close()
 for(let i=0;i<30&&!srv.idle;i++)await delay(100)
 assert.equal(srv.campus.clients.size,0)
 assert.ok(srv.idle)
 const port=srv.server.address().port
 const close=once(srv.server,'close');srv.stop();await close;srv=null
 await boot(port)
 a=await lobby(ctx,0)
 await join(a,'小林')
 await click(a,'buildSnow');await a.locator('.snowRow').click();await wait(a,'feed','已堆好');await wait(a,'feed','改装');await click(a,'shut')
 await click(a,'wall')
 await wait(a,'feed',msg)
 await a.getByText('删除',{exact:true}).click()
 await a.waitForFunction(()=>!document.querySelector('#feed').textContent.includes('下一场雪'))
 assert.equal(srv.campus.book.page('',0).rows.length,0)
 await click(a,'share')
 assert.equal(await a.locator('#feed input').inputValue(),origin+'/')
 assert.equal((await fetch(origin+'/data/campus.sqlite')).status,404)
 assert.deepEqual(errors,[])
 console.log('Campus: mobile, lobby count, empty sleep, restart, snowman, owner deletion, stable URL and database isolation passed')
}finally{
 await browser?.close()
 srv?.stop()
 if(fs.existsSync(db))fs.unlinkSync(db)
}
