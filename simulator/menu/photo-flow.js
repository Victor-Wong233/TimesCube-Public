import { gallery, galleryName, albumKeys } from './gallery.js'
// TimesVibe 5c0dd5cf · PhotoAlbum, galleryPhotoActions and components.photoAlbum.
// One navigation frame owns the preview. Only an explicit use action edits the binding.
import { lcd, lcdLanguage } from '../locale/catalog.js'
import { surface, label, font, header, backCenterY, footerHint, rectangle, asset, panel } from './vibe.js'
import words, { galleryWords } from './photo-words.js'

export const photoWords = (locale = lcdLanguage()) => words[locale] || words.en
const covers = ['preinstalled','all','device','favs','recent']
const slots = ['coast-top','coast-left','coast-right']
const source = q => q.slot ?? q.id
const shared = q => q.id === 12 || q.slot === 'coast-left'
const ratios = {'coast-top':16/9,'coast-left':5/8,'coast-right':1,12:5/8,13:1,14:3/4,15:16/9,16:4/3,17:9/16}
// Keep older local bindings reachable until another album is selected.
const availableCovers = s => {
  const legacy = s.photoBooks?.[12]?.album
  return legacy === 'samples' || legacy === 'imported' ? [...covers, legacy] : covers
}
const albumItems = (s,art,key) => gallery(s,key) ?? art[key]
const albumName = key => galleryName(key) ? lcd(galleryName(key)) : lcd(key === 'samples' ? '示例' : '本机照片')
const count = (s, q) => albumKeys.includes(q.album) ? gallery(s,q.album).length : q.album === 'private' ? s.privateCounts?.[source(q)] ?? 0
  : q.album === 'samples' ? 3 : s.importCount || 0
const clamp = (n, total) => Math.max(0, Math.min(total - 1, n || 0))

export function openPhoto(s, id = s.face) {
  if (id === 18) {
    s.page = 'photoFlow'
    s.photoFlow = { id, components:true, slot:slots[0], option:0, index:0 }
    delete s.quick
    return
  }
  const book = s.photoBooks?.[id]
  const album = id === -1 ? s.album : id === 12 ? book?.album ?? 'device' : 'private'
  const q = { id, album, covers: id === 12, index: 0, option: 0 }
  q.index = clamp(id === -1 ? s.photoFocus : book?.photo ?? 0, count(s, q))
  s.page = 'photoFlow'
  s.photoFlow = q
  delete s.quick
}
function chooseSlot(s,q) {
  const book = s.photoBooks?.[q.slot]
  q.components = false
  q.covers = shared(q)
  q.album = q.covers ? book?.album ?? 'device' : 'private'
  q.index = clamp(book?.photo, count(s,q))
}
function componentList(s,q) {
  s.photoFlow = {id:18, components:true, slot:q.slot, option:0, index:0}
}
function close(s, page) {
  delete s.photoFlow
  s.page = page
}
function back(s, q) {
  if (q.confirm) delete q.confirm
  else if (q.menu) q.menu = false
  else if (q.view) q.view = false
  else if (shared(q) && !q.covers && !q.components) q.covers = true
  else if (q.slot && !q.components) componentList(s,q)
  else if (q.id === -1) {
    s.choice = albumKeys.indexOf(q.album)
    s.photoFocus = q.index
    s.cursor = 1
    close(s, 'group')
  } else close(s, 'show')
}
function apply(s, q) {
  const photo = q.covers ? null : q.index
  const photoId = !q.covers && shared(q) ? gallery(s,q.album)?.[photo]?.id : null
  s.photoBooks = { ...s.photoBooks, [source(q)]: { album: q.album, photo, ...(photoId && {photoId}) } }
  s.face = q.id
  s.mode = 'faces'
  if (q.slot) return componentList(s,q)
  s.photo = q.covers ? 0 : q.index
  if (q.album !== 'private') s.source = q.album
  close(s, 'show')
}
function remove(s, q) {
  const list=gallery(s,q.album)
  const ids=(q.option===3 ? list : list.slice(q.index,q.index+1)).map(p=>p.id)
  const active=gallery(s,s.source)?.[s.photo]?.id
  s.galleryDeleted=[...new Set([...s.galleryDeleted,...ids])]
  s.removedImports=ids.filter(id=>id.startsWith('local-'))
  q.index=clamp(q.index,gallery(s,q.album).length)
  if(active){
    const next=gallery(s,s.source)
    const pos=next.findIndex(p=>p.id===active)
    s.photo=pos<0?clamp(s.photo,next.length):pos
    if(!next.length){s.source='samples';s.mode='faces'}
  }
  q.menu=false
  q.view=false
  delete q.confirm
}
function options(q) {
  const w = photoWords()
  const gallery = galleryWords[lcdLanguage()] || galleryWords.en
  if (q.confirm) return gallery.slice(8)
  if (q.id !== -1) return q.covers ? [w[8],w[9]] : [w[10],w[11]]
  return gallery.slice(0,4)
}
export function photoInput(s, action, delta = 1) {
  const q = s.photoFlow
  if (!q) return
  const total = count(s, q)
  q.index = clamp(q.index, total)
  if (action === 'back') return back(s,q)
  if (q.components) {
    if (action === 'turn') q.slot = slots[clamp(slots.indexOf(q.slot)+delta, slots.length)]
    if (action === 'enter') chooseSlot(s,q)
    return
  }
  if (q.view && !q.menu) {
    if (action === 'enter' && q.id===-1) { q.menu=true; q.option=0 }
    else if (action === 'enter') q.view = false
    return
  }
  if (action === 'turn') {
    if (q.confirm) q.confirm.focus = clamp(q.confirm.focus + delta, 2)
    else if (q.menu) q.option = clamp(q.option + delta, total ? options(q).length : 1)
    else if (q.covers) {
      const albums = availableCovers(s)
      q.album = albums[clamp(albums.indexOf(q.album) + delta, albums.length)]
    }
    else q.index = clamp(q.index + delta, total)
    return
  }
  if (action !== 'enter') return
  if (!q.menu) {
    if (q.covers || total) { q.menu = true; q.option = 0 }
    return
  }
  if (q.confirm) {
    if (q.confirm.focus) remove(s,q)
    else delete q.confirm
    return
  }
  if (!total && (!q.covers || q.option)) return
  if (q.id === -1 && q.option > 1) {
    q.confirm = { focus: 0 }
    return
  }
  q.menu = false
  if (q.id === -1) {
    if (q.option) q.view = true
    else {
      s.interval ||= 15
      s.source = q.album
      s.photo = q.index
      s.mode = 'photos'
      close(s,'show')
    }
  } else if (q.option) apply(s,q)
  else if (q.covers) {
    q.covers = false
    const book = s.photoBooks?.[source(q)]
    const focus = book?.photoId ?? (!book && q.slot === 'coast-left' ? 'coast-dog' : null)
    q.index = clamp(focus ? gallery(s,q.album)?.findIndex(p=>p.id===focus) : book?.album === q.album ? book.photo : 0, total)
  } else q.view = true
}

function cells(s,q) {
  if (q.covers || q.components) return (q.components ? slots : availableCovers(s)).map((key,i) => ({key,x:58 + (i%3)*180,y:118+Math.floor(i/3)*288,w:124,h:198}))
  const start = Math.floor(q.index / 25) * 25
  return Array.from({length:Math.min(25,count(s,q)-start)}, (_,i) =>
    ({key:start+i,x:39 + i%5*108,y:116 + Math.floor(i/5)*162,w:90,h:144}))
}
function dialog(q) {
  const choices = options(q)
  const h = q.confirm ? 240 : 30 + choices.length*66
  const top = 512 - h/2
  return { top,h,rows:choices.map((text,i) => ({text,i,
    x:q.confirm ? 54+i*255 : 54,y:q.confirm ? top+h-78 : top+18+i*66,
    w:q.confirm ? 237 : 492,h:60})) }
}
export function photoTap(s,x,y) {
  const q = s.photoFlow
  const contains = r => x>=r.x && x<=r.x+r.w && y>=r.y && y<=r.y+r.h
  if (q.menu) {
    const row = dialog(q).rows.find(contains)
    if (!row) return back(s,q)
    if (q.confirm) q.confirm.focus = row.i
    else if (row.i && !count(s,q)) return
    else q.option = row.i
  } else if (q.view || (x<96 && y<106)) return back(s,q)
  else {
    const cell = cells(s,q).find(r => contains({...r,h:r.h+(q.covers||q.components?56:0)}))
    if (!cell) return
    if (q.components) q.slot = cell.key
    else if (q.covers) q.album = cell.key
    else q.index = cell.key
  }
  photoInput(s,'enter')
}

// Keep source pixels square, even when original photo and widget have different ratios.
function picture(c,item,x,y,w,h,r) {
  rectangle(c,x,y,w,h,r,'#ededed')
  const img = item?.img
  const iw = img?.naturalWidth ?? img?.width
  const ih = img?.naturalHeight ?? img?.height
  if (!iw || !ih) return
  const sw = item.slice === undefined ? iw : Math.floor(iw/3)-4
  const left = item.slice === undefined ? 0 : Math.round(item.slice*iw/3)+2
  const scale = Math.max(w/sw,h/ih)
  c.save()
  c.clip()
  c.drawImage(img,left,0,sw,ih,x+(w-sw*scale)/2,y+(h-ih*scale)/2,sw*scale,ih*scale)
  c.restore()
}
function title(c,q,w) {
  header(c,'')
  const parts = q.id===-1 ? [w[6],albumName(q.album),w[7]]
    : q.components ? [w[1],w[19]]
    : q.covers ? [w[1],w[20]]
    : [w[1], shared(q) ? w[2] : w[4], w[5]]
  c.save()
  c.font = '500 21px '+font
  const widths = parts.map(t=>c.measureText(t).width)
  const mark=asset('/timesvibe/dec24/path.png')
  c.translate(96,backCenterY)
  const scale = Math.min(1,474/widths.reduce((a,b)=>a+b+30,-30))
  c.scale(scale,scale)
  let x = 0
  parts.forEach((text,i)=>{
    if (i && mark) c.drawImage(mark,x-19.5,-6.75,9,13.5)
    else if (i) label(c,'›',x-15,0,16,21,'#858585',500,'center')
    label(c,text,x,0,widths[i]+1,21,i===parts.length-1?'#111':'#505050')
    x+=widths[i]+30
  })
  c.restore()
}
function paintDialog(c,s,q) {
  const {top,h,rows}=dialog(q)
  if(q.id!==-1) rectangle(c,0,0,600,1024,0,'#000b')
  const sheet=asset('/timesvibe/dialog-surface/panel.png')
  if(sheet) {
    c.drawImage(sheet,0,0,720,72,30,top-6,540,54)
    c.drawImage(sheet,0,72,720,936,30,top+48,540,h-96)
    c.drawImage(sheet,0,1008,720,72,30,top+h-48,540,54)
  } else rectangle(c,36,top,528,h,48,'#eee')
  if(q.confirm) {
    const gallery=galleryWords[lcdLanguage()] || galleryWords.en
    const slot=q.option===3?4:6
    label(c,gallery[slot],300,top+54,440,24,'black',600,'center')
    label(c,gallery[slot+1],300,top+109,460,20,'#333',400,'center')
  }
  for(const {i,x,y,w,h,text} of rows){
    const active = i === (q.confirm?.focus ?? q.option)
    const cap=asset('/timesvibe/popup-capsules/capsule-'+(q.confirm?'320':'656')+'-80'+(active?'-focus':'')+'.png')
    if(q.id===-1 && !q.confirm && !active) {
      if(i && i-1!==q.option) rectangle(c,90,y-3,420,1,0,'#aaa')
    } else if(cap)c.drawImage(cap,x-3,y-3,w+6,h+6)
    else rectangle(c,x,y,w,h,h/2,active?'black':'#ddd')
    const color=active?'white':!count(s,q)?'#888':q.confirm&&i||q.id!==-1&&!q.confirm&&i===3?'#d93025':'black'
    label(c,text,x+w/2,y+h/2,w-36,21,color,500,'center')
  }
}
export function paintPhoto(c,s,art,drawPhoto,coastItems) {
  const q=s.photoFlow, w=photoWords(), total=count(s,q)
  const list = q.components ? coastItems(s,art) : q.album==='private' ? (art.privatePhotos?.[source(q)] ?? art.samples) : albumItems(s,art,q.album)
  const ratio = ratios[source(q)]
  if(q.view && list?.[q.index]){
    if(!ratio) {
      drawPhoto(c,list[q.index],'contain',s.pixelGrid)
      if(q.menu) paintDialog(c,s,q)
      return
    }
    rectangle(c,0,0,600,1024,0,'#101010')
    const width = Math.min(600,1024*ratio)
    return picture(c,list[q.index],(600-width)/2,512-width/(2*ratio),width,width/ratio,0)
  }
  surface(c)
  title(c,q,w)
  if(!q.covers && total>25) label(c,(Math.floor(q.index/25)+1)+' / '+Math.ceil(total/25),570,997,74,15,'#444',400,'right')
  if(!total && !q.covers && !q.components) {
    if (q.album==='private') {
      panel(c,50,136,500,796)
      const icon=asset('/timesvibe/gallery/placeholder-80.png') ?? asset('/timesvibe/operation-icons/action/40/photo-primary.png')
      if(icon)c.drawImage(icon,252,410,96,96)
      label(c,w[15],300,535,432,20,'#111',600,'center')
      label(c,w[16],300,578,432,18,'#444',400,'center')
      label(c,[lcd('我的表盘'),w[1],w[17]].join('  ›  '),300,620,432,18,'#444',400,'center')
    } else label(c,w[15],300,512,500,20,'#444',400,'center')
  }
  for(const {key,x,y,w:width,h} of cells(s,q)){
    const item=q.components?list[slots.indexOf(key)]:q.covers?albumItems(s,art,key)?.[0]:list?.[key]
    const r=q.covers||q.components?7:4.5
    const imageRatio = q.components ? ratios[key] : ratio
    if(imageRatio && !q.covers) rectangle(c,x,y,width,h,r,'#ffffff40')
    const imageWidth = imageRatio && !q.covers ? Math.min(width, h*imageRatio) : width
    const height = imageRatio && !q.covers ? imageWidth/imageRatio : h
    picture(c,item,x+(width-imageWidth)/2,y+(h-height)/2,imageWidth,height,r)
    if(q.covers || q.components)label(c,q.components ? (key==='coast-left'?w[2]:w[4]) : albumName(key),x+width/2,y+h+26,162,18,'#111',500,'center')
    if(key===(q.components?q.slot:q.covers?q.album:q.index)) {
      const gap=q.covers||q.components?6:8.25
      c.save()
      c.beginPath()
      c.roundRect(x-gap,y-gap,width+2*gap,h+2*gap,r+gap)
      c.strokeStyle='#000'
      c.lineWidth=3
      c.stroke()
      c.restore()
    }
  }
  if(q.menu)paintDialog(c,s,q)
  else if (!s.feedback && !s.alert) footerHint(c,q.id===-1?(total?w[18]:lcd('返回')):q.components?w[21]:shared(q)?w[12]:w[13],'#505050')
}
