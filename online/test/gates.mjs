import {chromium} from 'playwright-core'
import {start} from '../server.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const srv=start(0,false,':memory:')
await once(srv.server,'listening')
const root='http://127.0.0.1:'+srv.server.address().port
const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 fs.mkdirSync('test/results',{recursive:true})
 const errs=[]
 const p=await b.newPage({viewport:{width:1200,height:740}})
 p.on('pageerror',e=>{errs.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 p.setDefaultTimeout(8000)
 await p.goto(root)
 await p.waitForFunction(()=>window.campus&&uni.envGlass.value)
 await p.click('#go');await p.waitForSelector('#buildSnow')
 await p.evaluate(()=>{$('toast').style.display='none';$('hint').style.display='none'})
 for(let k of [6,7,8,1]){
  await p.keyboard.press(String(k));await p.waitForFunction(k=>view===k-1,k)
  await p.waitForTimeout(735)
  await p.screenshot({path:'test/results/gate'+k+'.jpg',quality:94})
 }
 await p.setViewportSize({width:390,height:836})
 for(const [i,name] of ['正门','西门','单杠'].entries()){
  await p.getByRole('button',{name,exact:true}).click()
  await p.waitForFunction(k=>view===k,i+5)
  await p.waitForTimeout(735)
  await p.screenshot({path:'test/results/phone'+i+'.jpg',quality:91})
 }
 assert.equal(await p.evaluate(()=>$('nav').scrollWidth<=innerWidth),true)
 assert.deepEqual(errs,[])
 console.log('Three new views passed in desktop and mobile campus.')
}finally{await b.close();srv.stop()}
