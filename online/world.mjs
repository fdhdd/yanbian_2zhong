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
