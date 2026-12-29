// TimesVibe 41220003 gallery manifest and fixture ordering.
import { asset } from './vibe.js'
export const albums = [
  ['设备相册','device',24], ['收藏精选','favs',12], ['最近导入','recent',36],
  ['云端相册（占位）','cloud',6], ['预装','preinstalled',12], ['全部照片','all',0],
]
const styles = ['mountain-lake','coast','forest','farmland','alpine','autumn-river','lavender','desert','waterfall','snow-forest']
const fixtures = albums.flatMap(([,key,count])=>Array.from({length:count},(_,i)=>{
  const id=key+'-'+i
  let hash=2166136261
  for(const c of id) hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0
  const style=styles[hash%styles.length]
  return {id,key,name:style,received:Date.UTC(2024,5,1+i),captured:Date.UTC(2023,0,15,count-1-i),
    get img(){return asset('/timesvibe/gallery/'+style+'/display.png')}}
}))
export const albumKeys = albums.map(a=>a[1])
export const galleryName = key => albums.find(a=>a[1]===key)?.[0]
const cache = new WeakMap()
export function gallery(s,key) {
  const stamp = [s.photoOrder,s.reverseOrder,s.galleryDeleted?.length,s.galleryImports?.length,s.galleryImports?.at(-1)?.id].join('/')
  let data=cache.get(s)
  if(data?.stamp!==stamp){
    const excluded=new Set(s.galleryDeleted)
    const rank=p=>s.photoOrder===2?[...p.id].reduce((n,c)=>n*31+c.charCodeAt(0),0)%997:s.photoOrder===1?p.captured:p.received
    const all=[...fixtures,...(s.galleryImports||[])].filter(p=>!excluded.has(p.id))
    all.sort((a,b)=>rank(a)-rank(b))
    if(s.reverseOrder && s.photoOrder!==2) all.reverse()
    data={stamp,all}
    for(const k of albumKeys.slice(0,-1)) data[k]=all.filter(p=>k==='favs'?s.favoritePhotos?.includes(p.id):p.key===k)
    cache.set(s,data)
  }
  return data[key]
}
export function galleryImports(s, imported) {
  s.galleryImports=imported.map(file=>({...file,id:'local-'+file.received,key:'device',received:Date.UTC(2026,0,1)+file.received}))
}
