import {execFile} from 'node:child_process'
import {networkInterfaces} from 'node:os'
import {existsSync} from 'node:fs'
import {once} from 'node:events'
if(!existsSync(new URL('./node_modules/ws/package.json',import.meta.url))){
 console.error('缺少依赖。请在 online 目录运行 npm ci，或下载并完整解压多人版 ZIP。')
 process.exit(1)
}
if(existsSync(new URL('./build.mjs',import.meta.url)))await import('./build.mjs')
const {start}=await import('./server.mjs')
const lan=process.argv.includes('--lan')
const {server,stop}=start(Number(process.env.PORT||8787),lan)
try{await once(server,'listening')}catch(e){
 if(e.code!=='EADDRINUSE')throw e
 console.error('端口已占用，请先关闭之前的启动窗口，或通过 PORT 指定其他端口。')
 process.exit(1)
}
const addresses=Object.entries(networkInterfaces()).flatMap(([name,items])=>
  items.filter(i=>i.family==='IPv4'&&!i.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))
    .map(i=>({ip:i.address,virtual:/virtual|VMware|VPN|WSL|TAP|Hyper-V|vEthernet/i.test(name)})))
addresses.sort((a,b)=>Number(a.virtual)-Number(b.virtual))
const ip=lan&&addresses.length?addresses[0].ip:'127.0.0.1'
const url='http://'+ip+':'+server.address().port
if(lan)console.log('仅限可信局域网。多张网卡时，请选择与同伴相同网段的地址打开再邀请。')
console.log('雪落二中 · 冬日同游  '+url+'\n请保留本窗口，按 Ctrl+C 结束所有房间。')
if(process.argv.includes('--verify')){
 const res=await fetch(url)
 if(!res.ok||!(await res.text()).includes('进入常驻校园'))throw Error('入口验证失败')
 console.log('首页读取成功')
 stop()
}else if(process.platform==='win32'){
 execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',"Start-Process -FilePath '"+url+"'"],
  {windowsHide:true},err=>{if(err)console.log('请在浏览器手动打开 '+url)})
}
