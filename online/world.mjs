// Coordinates in metres, eye height 1.65 m. Browser and room use the same collision rules.
export const views = [[2,39.4,.21,.064],[0,1,.325,.108],[42,6,1.065,.033],[6,47.2,2.16,.069],[19.3,-28,.295,.156]]
export const snowAt = [4.59,33.3]
export function surface(x,z) {
  const dx=Math.abs(x-31)
  if (z>=-70.9 && z<-46.3 && dx<18.2) {
    if (z>=-49.52 && !(x<13.1 && z<-48.8)) return 0
    if (z>=-56.5 && dx>5.04) return Math.min(2.1,Math.max(0,(-z-49.91)*.15/.43))
    if (z< -56.5) return 2.1
  }
  if (Math.hypot(Math.max(0,Math.abs(x)-42),z)<46.9 &&
      !(Math.abs(x)>52 && Math.abs(x)<55 && Math.abs(z)<4.1) &&
      !(Math.abs(x+82)<4 && z<-16) && !(Math.abs(x+2.5)<7.8 && z<-45.91)) return 0
  if (Math.abs(x)<63 && z>=42 && z<=63 &&
      ![-34,-2,43].some(c=>Math.abs(Math.abs(x-c)-14.7)<1.2 && Math.abs(z-54.7)<1.1)) return 0
  return null
}
export function destination(view,slot,arrival=false) {
  if (arrival && slot<2) return slot===0?[2,39.4,.21,-.037]:[4.37,28.4,-2.93,-.037]
  const [x,z,a,p]=views[view]
  const i=slot%10,k=Math.floor(slot/10)
  const X=x+(i%2===0?i:-i-1)*.69,Z=z+(view===3?1:-1)*k*1.25
  if (surface(X,Z)===0) return [X,Z,a,p]
  return [x,z,a,p]
}
export function allowed(from,x,z) {
  const dist=Math.hypot(x-from[0],z-from[1]),steps=Math.ceil(dist/.28)
  let prev=surface(...from)
  for(let i=1;i<=steps;i++){
    const h=surface(from[0]+(x-from[0])*i/steps,from[1]+(z-from[1])*i/steps)
    if(h===null || Math.abs(h-prev)>.36)return false
    prev=h
  }
  return true
}

// NOAA fractional-year approximation, Yanji city centre (UTC+8).
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
export function yanjiTime(ms){
  const local=new Date(ms+28800000),year=local.getUTCFullYear()
  const start=Date.UTC(year,0,1)
  const g=2*Math.PI*(local.getTime()-start-43200000)/(Date.UTC(year+1,0,1)-start)
  const {sin,cos,PI}=Math,rad=PI/180,lat=42.9*rad
  const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g))
  const dec=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g)
  const minutes=local.getUTCHours()*60+local.getUTCMinutes()+local.getUTCSeconds()/60
  const ha=((minutes+eq+4*129.5-480)/4-180)*rad
  const height=Math.asin(sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(ha))/rad
  const k=Math.max(0,Math.min(1,(height+9)/19))
  const light=.09+1.86*k*k*(3-2*k)
  const phase=height<=-7?'夜晚':height>6?'白昼':ha<0?'清晨':'黄昏'
  const iso=local.toISOString()
  return {clock:iso.slice(11,16),day:iso.slice(0,10),phase,light}
}

// A public, self-selected class label. Never use a supplied label to authorize a query.
export function classId(year,section){
  if(typeof year!=='string'||typeof section!=='string'||!/^\d{4}$/.test(year)||+year<1900||+year>2100)return ''
  let code=section.normalize('NFKC').toUpperCase().trim().replace(/班$/,'').trim()
  const numeric=code.match(/^(?:高三)?\(?(\d{1,3})\)?$/)
  if(numeric)code=String(+numeric[1])
  if(!/^[\p{L}\d]{1,8}$/u.test(code)||/^\d+$/.test(code)&&(+code<1||+code>999))return ''
  return year+'-'+code
}
export function classTitle(group){
  return group?group.slice(0,4)+' 届 '+group.slice(5)+' 班':''
}
export function kinship(a,b){
  if(!a||!b)return ''
  return a===b?'同班':a.slice(0,4)===b.slice(0,4)?'同届':''
}

export const snowLimit=200,personalLimit=3
export const snowSizes=[.72,1,1.24]
export function snowSite(x,z,items,id='',size=1){
 if(!Number.isFinite(x)||!Number.isFinite(z))return '请在平地上选址'
 const radius=.8*snowSizes[size]
 for(let i=0;i<9;i++){
   const u=x+(i===8?0:radius*Math.cos(i*Math.PI/4)),v=z+(i===8?0:radius*Math.sin(i*Math.PI/4))
   if(surface(u,v)!==0||v< -45.7)return '请避开长阶、球门和场地边缘'
 }
 if(items.some(s=>s.id!==id&&Math.hypot(x-s.x,z-s.z)<radius+.8*snowSizes[s.size]+.35))return '离另一位雪人太近了'
 return ''
}
