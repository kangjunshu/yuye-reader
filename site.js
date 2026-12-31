'use strict';
const $=(s,root=document)=>root.querySelector(s),all=(s,root=document)=>Array.from(root.querySelectorAll(s))
const byName=n=>posts.find(p=>p.n===n)
const low=matchMedia('(prefers-reduced-motion: reduce)').matches
function bind(s,fn){all(s).forEach(x=>x.addEventListener('click',fn))}
function gesture(el,move){
 let start
 el.addEventListener('touchstart',ev=>{start=ev.touches.length===1?ev.touches[0]:null},{passive:true})
 el.addEventListener('touchend',ev=>{
  if(!start)return
  const end=ev.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1)
  start=null
 },{passive:true})
 el.addEventListener('touchcancel',()=>start=null)
}
// Opaque sRGB output. Limit highlights in the raster itself, including on wide-gamut displays.
const printCache=new Map(),PRINT_CACHE_MAX=18
function print(el,force=false){
 const img=$('img',el),tone=el.style.getPropertyValue('--tone')
 const draw=()=>{
  const plate=el.dataset.plate
  if((img&&!img.naturalWidth)||!el.isConnected||(!force&&el.classList.contains('ready')))return
  const canvas=document.createElement('canvas')
  const limit=el.matches('.thumb')?360:el.closest('.volume')?760:2000
  const width=img?img.naturalWidth:1600,height=img?img.naturalHeight:740
  const scale=Math.min(1,limit/width,Math.min(limit,1600)/height)
  // Crop before adding grain, so a narrow high-DPI screen never magnifies the paper texture.
  const mobile=img&&el.closest('.hero,.volume,.bookcover')&&matchMedia('(max-width:800px)').matches
  const crop=mobile&&el.clientWidth&&el.clientHeight
  const density=crop?Math.min(devicePixelRatio||1,3,1440/Math.max(el.clientWidth,el.clientHeight)):1
  const w=canvas.width=Math.round(crop?el.clientWidth*density:width*scale)
  const h=canvas.height=Math.round(crop?el.clientHeight*density:height*scale)
  const ctx=canvas.getContext('2d',{alpha:false,colorSpace:'srgb',willReadFrequently:true})
  if(!ctx)return
  const large=!!el.closest('.hero,.bookcover'),thumb=el.classList.contains('thumb')
  const objPos=crop?getComputedStyle(el).objectPosition:''
  const grain=thumb?.12:(large?.17:.18)*Math.min(1,.62+.16*(devicePixelRatio||1))
  const key=(img?img.currentSrc||img.src:'p:'+plate)+'|'+tone+'|'+w+'x'+h+'|'+(large?1:0)+(thumb?1:0)+'|'+grain.toFixed(4)+(crop?'|'+objPos:'')
  let image=printCache.get(key)
  if(image){
   printCache.delete(key);printCache.set(key,image)
  }else{
   if(crop){
    const ratio=Math.max(w/width,h/height)
    const [x,y]=objPos.split(' ').map(n=>parseFloat(n)/100)
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(img,(width-w/ratio)*x,(height-h/ratio)*y,w/ratio,h/ratio,0,0,w,h)
   }else if(img)ctx.drawImage(img,0,0,w,h)
   else {
    const k=Number(plate)
    ctx.save()
    ctx.scale(w/1600,h/740)
    ctx.fillStyle='#ccc';ctx.fillRect(0,0,1600,740)
    ctx.strokeStyle='#303030';ctx.lineWidth=3
    ctx.translate(660+(k%3)*135,370)
    ctx.rotate((k%3-1)*.22)
    for(let j=-78;j<=78;j++){
     ctx.beginPath()
     if(k%3===0)ctx.ellipse(0,540-j*2,980+j*8,550+j*6,.002*j*(1+k/3),0,Math.PI*2)
     if(k%3===1){ctx.moveTo(-1200,12*j);ctx.bezierCurveTo(-150,-920+9*j,70,950-j*(k+1),1200,12*j)}
     if(k%3===2)ctx.ellipse(j*6,0,620,310,Math.PI*j/(150+k*8),0,Math.PI*2)
     ctx.stroke()
    }
    ctx.restore()
   }
   try{image=ctx.getImageData(0,0,w,h)}catch{return}
   const data=image.data,ink=tone.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16)),paper=[242,238,231]
   const lift=img?.src.endsWith('/gear.webp')
   const contrast=img?.src.match(/(homepage|safari)\.webp/)?1.02:1.34
   // Print the tonal plate before adding grain. Do not register the noise itself.
   const total=w*h,plateLuma=new Uint8ClampedArray(total)
   for(let p=0,i=0;p<total;p++,i+=4){
    const y=data[i]*.26+data[i+1]*.63+data[i+2]*.11
    plateLuma[p]=((lift?Math.sqrt(y*255):y)-124.95)*contrast+117.3
   }
   const shift=Math.max(1,Math.round(w/(large?680:900)))
   const strength=thumb?0:large?.27:.15
   const inv255=1/255,shiftScale=strength*inv255,grainScale=grain/4294967296,grainBias=-.5*grain
   const dr=paper[0]-ink[0],dg=paper[1]-ink[1],db=paper[2]-ink[2]
   const i0=ink[0],i1=ink[1],i2=ink[2]
   let seed=203
   for(let y=0,p=0;y<h;y++){
    for(let x=0;x<w;x++,p++){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0
     const level=plateLuma[p],i=p*4
     const t=level*inv255+seed*grainScale+grainBias
     const r=x+shift<w?(plateLuma[p+shift]-level)*shiftScale:0
     const b=x>=shift?(plateLuma[p-shift]-level)*shiftScale:0
     data[i]=i0+dr*(t+r)
     data[i+1]=i1+dg*t
     data[i+2]=i2+db*(t+b)
    }
   }
   if(printCache.size>=PRINT_CACHE_MAX)printCache.delete(printCache.keys().next().value)
   printCache.set(key,image)
  }
  ctx.putImageData(image,0,0)
  $('canvas',el)?.remove()
  el.append(canvas);el.classList.add('ready')
  if(img&&el.closest('.hero,.bookcover,.volume')){
   el.dataset.size=el.clientWidth+':'+el.clientHeight+':'+devicePixelRatio
   resizePrint?.observe(el)
  }
 }
 if(!img||img.complete)draw();else img.addEventListener('load',draw,{once:true})
}
const resizePrint=typeof ResizeObserver==='undefined'?null:new ResizeObserver(entries=>{
 for(const {target:el} of entries){
  const key=el.clientWidth+':'+el.clientHeight+':'+devicePixelRatio
  if(el.dataset.size===key)continue
  el.dataset.size=key
  clearTimeout(el.redraw)
  el.redraw=setTimeout(()=>{
   if(!el.isConnected||!el.clientWidth||!el.clientHeight)return
   if(lazyPrint&&el.closest('.volume'))lazyPrint.observe(el)
   else print(el,true)
  },120)
 }
})
const printQueue=[],drainPrints=()=>{
 let count=0
 while(count<2&&printQueue.length){
  const el=printQueue.shift()
  if(el.isConnected){print(el,true);count++}
 }
 if(printQueue.length)printRaf=requestAnimationFrame(drainPrints)
 else printRaf=0
}
let printRaf=0
const lazyPrint='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){
  lazyPrint.unobserve(e.target)
  printQueue.push(e.target)
 }
 if(printQueue.length&&!printRaf)printRaf=requestAnimationFrame(drainPrints)
},{rootMargin:'180px'}):null
all('.print').forEach(el=>{if(lazyPrint&&el.closest('.volume,.thumb'))lazyPrint.observe(el);else print(el)})
const hero=$('.hero')
if(hero){
 let index=0,serial=0
 const move=d=>{
  index=(index+d+covers.length)%covers.length
  const p=byName(covers[index]),id=++serial,slide=$('.slide').cloneNode(true),pic=$('.print',slide),img=$('img',pic)
  $('canvas',slide)?.remove();pic.classList.remove('ready');pic.style.setProperty('--tone',p.color)
  $('.caption a',slide).href=p.external||p.n+'.html';$('.caption span',slide).textContent=p.title
  img.alt=p.title
  slide.classList.toggle('longTitle',p.title.length>13)
  img.onload=()=>{
   if(id!==serial)return
   const stack=$('.slides',hero),previous=stack.firstElementChild
   resizePrint?.unobserve($('.print',previous))
   stack.replaceChildren(slide)
   print(pic)
   document.body.style.setProperty('--ink',p.color);document.body.style.setProperty('--original-ink',p.color)
   $('output',hero).textContent=String(index+1).padStart(2,'0')+' / '+String(covers.length).padStart(2,'0')
   if(!low){
    // Compare the two stationary prints. Only the clipping edge travels.
    previous.inert=true
    previous.classList.add('underprint')
    stack.append(previous)
    const start=d>0?'inset(0 0 0 100%)':'inset(0 100% 0 0)'
    const reveal=pic.animate([{clipPath:start},{clipPath:'inset(0 0 0 0)'}],
      {duration:620,easing:'cubic-bezier(.65,0,.25,1)'})
    const clear=()=>previous.remove()
    reveal.finished.then(clear,clear)
    $('.caption',slide).animate([{opacity:0},{opacity:1}],{duration:260,delay:135,fill:'backwards'})
   }
  }
  img.onerror=()=>{if(id===serial)index=covers.indexOf($('.caption a').getAttribute('href').replace('.html',''))}
  img.src=p.img
 }
 bind('.hero .prev',()=>move(-1));bind('.hero .next',()=>move(1));gesture(hero,move)
 hero.onkeydown=e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}
}
const search=$('#search'),query=$('#q'),results=$('#results')
function filter(){
 const q=query.value.toLowerCase().trim()
 results.replaceChildren()
 const hits=q?posts.filter(p=>[p.title,p.date,p.cat,p.desc,...p.tags].join(' ').toLowerCase().includes(q)):posts.slice(0,6)
 $('#matches').textContent=q?'找到 '+hits.length+' 篇':'最近发布'
 results.scrollTop=0
 hits.forEach(p=>{
  const a=document.createElement('a'),time=document.createElement('small')
  a.href=p.external||p.n+'.html';time.textContent=p.date;a.append(time,p.title);results.append(a)
 })
 if(!results.childElementCount)results.textContent='没有匹配的文章'
}
const drawer=$('#drawer')
const cross='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg>'
for(const button of all('dialog .close'))button.innerHTML=cross
const transitions=new WeakMap()
function panelMotion(d,opening){
 if(low||!d.animate)return
 const old=transitions.get(d)||[]
 const initial=opening?0:Number(getComputedStyle(d).opacity)
 const items=all('nav a,.pair,#q,#matches,#results a',d)
 const frames=[]
 const fade=(el,from,delay,duration)=>{
  const anim=el.animate([{opacity:from},{opacity:opening?1:0}],{duration,delay,easing:'ease',fill:opening?'backwards':'both'})
  frames.push(anim)
  return anim
 }
 const visible=items.filter(el=>{
  const r=el.getBoundingClientRect()
  return r.bottom>0&&r.top<innerHeight&&r.height
 })
 const starts=visible.map(el=>opening?0:Number(getComputedStyle(el).opacity))
 old.forEach(anim=>anim.cancel())
 const surface=fade(d,initial,opening?0:70,opening?340:260)
 visible.forEach((el,i)=>{
  const order=Math.min(5,d===drawer?Math.floor(i/2):i)
  fade(el,starts[i],opening?60+36*order:(5-order)*21,opening?300:190)
 })
 transitions.set(d,frames)
 return surface.finished.catch(()=>{})
}
function openPanel(d){
 if(d.open)return
 d.showModal();d.scrollTop=0
 panelMotion(d,true)
}
async function closePanel(d){
 if(!d.open||d.classList.contains('closing'))return
 d.classList.add('closing')
 if(d.id!=='viewer')await panelMotion(d,false)
 d.close()
 transitions.get(d)?.forEach(anim=>anim.cancel())
 transitions.delete(d)
 d.classList.remove('closing')
}
function keyboardSize(){
 if(!search.open||!window.visualViewport)return
 const vv=window.visualViewport
 search.style.setProperty('--usable',vv.height+'px')
 search.style.setProperty('--top',vv.offsetTop+'px')
}
window.visualViewport?.addEventListener('resize',keyboardSize)
window.visualViewport?.addEventListener('scroll',keyboardSize)
bind('.find',()=>{filter();openPanel(search);query.focus({preventScroll:true});keyboardSize()})
query.oninput=filter
query.onkeydown=e=>{
 if(e.isComposing)return
 if(e.key==='Escape'){e.preventDefault();closePanel(search)}
 else if(e.key==='Enter')results.querySelector('a')?.click()
}
bind('.menu',()=>openPanel(drawer))
bind('.close',e=>closePanel(e.currentTarget.closest('dialog')))
for(const d of [drawer,search])d.oncancel=e=>{e.preventDefault();closePanel(d)}
all('.years button').forEach((b,i)=>b.onclick=()=>{
 all('.years button').forEach(t=>t.setAttribute('aria-pressed',String(t===b)))
 let count=0
 for(const item of all('.shelf [data-year]')){
  item.hidden=!!i&&item.dataset.year!==b.textContent
  if(!item.hidden)count++
 }
 $('.years output').textContent=count+' 篇'
 history.replaceState({...history.state,yearIndex:i},'')

})
for(const row of all('.years')){
 const check=()=>row.classList.toggle('wrapped',row.lastElementChild.offsetTop>row.firstElementChild.offsetTop+8)
 new ResizeObserver(check).observe(row)
 check()
}
const directory=$('.directory')
if(directory&&$('.group',directory)){
 const groups=all('.group',directory),tabs=all('.years a',directory)
 function selectGroup(){
  let id
  try{id=decodeURIComponent(location.hash.slice(1))}catch{}
  const selected=groups.find(g=>g.id===id)
  const links=new Set()
  for(const group of groups){
   group.hidden=!!selected&&group!==selected
   if(!group.hidden)all('.entry',group).forEach(a=>links.add(a.href))
  }
  for(const a of tabs){
   if(decodeURIComponent(a.hash.slice(1))===(selected?.id||'all'))a.setAttribute('aria-current','true')
   else a.removeAttribute('aria-current')
  }
  $('.years output',directory).textContent=directory.classList.contains('excerpts')?all('.group:not([hidden]) .entry',directory).length+' 条':links.size+' 篇'
 }
 for(const a of tabs)a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  if(location.hash!==a.hash)history.pushState(null,'',a.hash)
  selectGroup()
 }
 addEventListener('hashchange',selectGroup)
 selectGroup()
}
const years=all('.years button')
if(years.length&&history.state?.yearIndex)years[history.state.yearIndex]?.click()
let opening=null
bind('.jacket',e=>{
 if(low||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 const a=e.currentTarget,leaf=$('.leaf',a)
 if(!leaf.animate)return
 e.preventDefault()
 if(opening)return
 const from=getComputedStyle(leaf).transform
 a.classList.add('opening')
 const turn=leaf.animate([{transform:from},{transform:'rotateY(-80deg)'}],{duration:300,easing:'cubic-bezier(.28,.08,.28,1)',fill:'both'})
 opening=turn
 turn.finished.then(()=>{if(opening===turn)location.assign(a.href)},()=>{})
})
function resetBook(){
 opening?.cancel();opening=null
 $('.jacket.opening')?.classList.remove('opening')
}
addEventListener('pageshow',resetBook)
addEventListener('pagehide',resetBook)
addEventListener('keydown',e=>{if(e.key==='Escape'&&opening)resetBook()})
bind('.lucky',()=>{const pool=posts.filter(p=>!p.external);location.href=pool[Math.floor(Math.random()*pool.length)].n+'.html'})
bind('.restore',e=>{
 const button=e.currentTarget
 const on=button.closest('.bookcover').classList.toggle('original')
 button.setAttribute('aria-pressed',String(on))
})
bind('.copy',async e=>{
 try{await navigator.clipboard.writeText(location.href.split('#')[0]);e.target.textContent='已复制';setTimeout(()=>e.target.textContent='复制链接',1600)}
 catch{prompt('复制链接',location.href)}
})
let size
try{size=Number(localStorage.getItem('yuye-reading-size'))}catch{}
function setSize(v){
 size=v?Math.max(15,Math.min(v,26)):0
 document.documentElement.style.setProperty('--body',size?size+'px':'')
 try{localStorage.setItem('yuye-reading-size',size)}catch{}
}
if(size)setSize(size)
function adjust(d){setSize(parseFloat(getComputedStyle($('article,.sample')).fontSize)+d)}
bind('.larger',()=>adjust(1));bind('.smaller',()=>adjust(-1));bind('.reset',()=>setSize(0))
if($('.reading')){
 document.body.classList.add('article-page')
 const read=$('.reading'),art=$('article')
 const meta=$('.byline',read),tools=$('.readingTools',read)
 const toggle=document.createElement('button')
 toggle.type='button'
 toggle.className='toolsToggle'
 toggle.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" stroke-linecap="round"><path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/></svg>设置'
 tools.id="reading-options"
 tools.setAttribute('role','group')
 tools.setAttribute('aria-label','阅读操作')
 toggle.setAttribute('aria-controls',tools.id)
 meta.append(toggle)
 function expandTools(open){
  tools.hidden=!open
  tools.classList.toggle("expanded",open)
  toggle.setAttribute('aria-expanded',String(open))
 }
 expandTools(false)
 toggle.onclick=()=>expandTools(tools.hidden)
 $('header',read).addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!tools.hidden){
   expandTools(false)
   toggle.focus()
  }
 })
 if($('.rail summary').textContent==='文章目录'){
  read.classList.add('has-jump')
  const toc=document.createElement('dialog')
  toc.id='contents'
  toc.setAttribute('aria-labelledby','contents-title')
  toc.innerHTML='<div class="spread"><h2 id="contents-title" tabindex="-1" autofocus>文章目录</h2><button type="button" class="close" aria-label="关闭目录">'+cross+'</button></div><nav aria-label="文章章节"></nav>'
  const open=document.createElement('button')
  open.className='contentsOpen'
  open.setAttribute('aria-label','文章目录')
  open.setAttribute('aria-haspopup','dialog')
  open.setAttribute('aria-controls',toc.id)
  open.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h2m3 0h13M3 12h2m3 0h13M3 19h2m3 0h13"/></svg>'
  $('.actions').prepend(open)
  document.body.append(toc)
  for(const a of all('.rail details a'))$('nav',toc).append(a.cloneNode(true))
  open.onclick=()=>{
   toc.showModal()
   const link=$('[aria-current]',toc)
   if(link)link.scrollIntoView({block:'center'})
   else $('nav',toc).scrollTop=0
   panelMotion(toc,true)
  }
  $('button',toc).onclick=()=>closePanel(toc)
  toc.oncancel=e=>{e.preventDefault();closePanel(toc)}
  toc.onclick=e=>{
   if(e.target.closest('a'))toc.close()
  }
  const wide=matchMedia('(min-width:801px)')
  wide.addEventListener('change',()=>{if(wide.matches&&toc.open)toc.close()})
  const rail=$('.rail'),desktop=$('details',rail)
  const mobile=all('a',toc)
  const sections=all('a',desktop).map((a,i)=>({
   a,copy:mobile[i],heading:document.getElementById(decodeURIComponent(a.hash.slice(1)))
  })).filter(item=>item.heading)
  let active,frame
  function syncContents(){
   frame=0
   const line=Math.max(100,Math.min(180,innerHeight*.25))
   const next=sections.findLast(item=>item.heading.getBoundingClientRect().top<=line)
   if(next===active)return
   if(active)for(const a of [active.a,active.copy])a.removeAttribute('aria-current')
   active=next
   if(!active)return
   for(const a of [active.a,active.copy])a.setAttribute('aria-current','location')
   reveal()
  }
  function reveal(){
   if(!active||!desktop.open||!rail.clientHeight)return
   const link=active.a.getBoundingClientRect(),box=rail.getBoundingClientRect()
   if(link.top<box.top+8||link.bottom>box.bottom-8)
    rail.scrollTop+=link.top-box.top-rail.clientHeight/2
  }
  function queueSync(){if(!frame)frame=requestAnimationFrame(syncContents)}
  desktop.addEventListener('toggle',reveal)
  addEventListener('scroll',queueSync,{passive:true})
  addEventListener('resize',queueSync)
  addEventListener('pageshow',queueSync)
  new ResizeObserver(queueSync).observe(art)
  queueSync()
 }
 $('.bar').insertBefore($('.leave'),$('.actions'))
 function focus(on){
  document.body.classList.toggle('focused',on)
  expandTools(false)
  if(on){
   scrollTo(0,0)
   $('.leave').focus({preventScroll:true})
  }else{
   $('header',read).scrollIntoView()
   toggle.focus({preventScroll:true})
  }
 }
 bind('.focus',()=>focus(true));bind('.leave',()=>focus(false))
 const topBar=$('.top')
 let lastY=Math.max(0,scrollY),acc=0,compact=false,ticking=false
 function syncHeader(){
  ticking=false
  if(document.querySelector('dialog[open]')){lastY=Math.max(0,scrollY);return}
  const maxY=Math.max(0,document.documentElement.scrollHeight-innerHeight)
  const y=Math.max(0,Math.min(scrollY,maxY))
  const dy=y-lastY
  lastY=y
  if(y<=4){
   acc=0;compact=false
  }else if(dy>0){
   if(acc<0)acc=0
   acc+=dy
   if(acc>=4){compact=true;acc=0}
  }else if(dy<0&&y<maxY-2){
   if(acc>0)acc=0
   acc+=dy
   if(acc<=-10){compact=false;acc=0}
  }
  topBar?.classList.toggle('compact',compact)
  document.body.classList.toggle('header-compact',compact)
 }
 addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(syncHeader)}},{passive:true})
 addEventListener('pageshow',()=>{if(scrollY<=4){acc=0;compact=false;lastY=Math.max(0,scrollY);topBar?.classList.remove('compact');document.body.classList.remove('header-compact')}})
}
const viewer=$('#viewer'),images=all('article img,.album img').filter(i=>!i.closest('a'))
// Native dialog close restores focus to its opener. Keep keyboard focus visible.
document.addEventListener('pointerdown',e=>{
 if(e.target.closest('article img,.album img,.coast .scene,#viewer')){
  document.documentElement.classList.add('photo-pointer')
 }
},true)
document.addEventListener('keydown',()=>{
 document.documentElement.classList.remove('photo-pointer')
},true)
let current
function view(j){
 viewer.classList.remove("zoomed");$(".zoom",viewer).textContent="放大"
 current=(j+images.length)%images.length
 const i=images[current],target=$('img',viewer)
 target.src=i.src;target.alt=i.alt;$('span',viewer).textContent=(current+1)+' / '+images.length+'　'+i.alt
 if(!viewer.open){
  target.tabIndex=-1
  target.setAttribute('autofocus','')
  viewer.showModal()
 }
}
images.forEach((i,j)=>{i.tabIndex=0;i.onclick=()=>view(j);i.onkeydown=e=>{if(e.key==='Enter')view(j)}})
bind('#viewer .prev',()=>view(current-1));bind('#viewer .next',()=>view(current+1));gesture(viewer,d=>{if(!viewer.classList.contains('zoomed'))view(current+d)})
viewer.onkeydown=e=>{if(e.key==='ArrowRight')view(current+1);if(e.key==='ArrowLeft')view(current-1)}
all('.lib-buttons button').forEach((b,i)=>b.onclick=()=>{const el=$('.lib-track');el.scrollTo({left:i*el.clientWidth,behavior:low?'instant':'smooth'})})
if($('.lib-track'))$('.lib-track').onscroll=e=>all('.lib-buttons button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Math.round(e.target.scrollLeft/e.target.clientWidth))))
all('img[src]').forEach(img=>{
 function failed(){if(img.closest('.print'))return
 const a=document.createElement('a');a.href=img.src;a.textContent=img.alt+' · 原图 ↗'
 if(img.closest('a'))img.hidden=true;else img.replaceWith(a)
 }
 if(img.complete&&!img.naturalWidth)failed();else img.addEventListener('error',failed,{once:true})
})
bind('#viewer .zoom',e=>{
 const on=viewer.classList.toggle('zoomed')
 e.target.textContent=on?'适应':'放大'
 viewer.scrollTo(0,0)
})
;
bind('.discuss',e=>{
 const btn=e.currentTarget,box=$('#comments')
 btn.disabled=true;btn.textContent='正在加载留言…'
 const css=document.createElement('link'),script=document.createElement('script')
 css.rel='stylesheet';css.href='https://kangjs.cc/waline.css'
 script.src='https://kangjs.cc/waline.js'
 function fallback(){btn.textContent='重新加载留言';btn.disabled=false;css.remove();script.remove()}
 script.onerror=fallback
 script.onload=()=>{
  try{
   window.Waline.init({dark:'html[data-night]',el:'#waline_container',serverURL:'https://www.ggpqq.cn/api',path:decodeURI(box.dataset.path).replace(/^\/(sea|rail|eaves|galgame)\/?$/,'/$1.html'),login:'disable',lang:'zh-CN',pageSize:5,wordLimit:1000,meta:['nick'],requiredMeta:[],locale:{placeholder:'发表一下你的感想吧（塞话筒）'},imageUploader:false,search:false,emoji:false,reaction:false})
   btn.remove()
  }catch{fallback()}
 }
 document.head.append(css,script)
})

// The head restores the palette before first paint.
;(()=>{
 const root=document.documentElement,button=$('.night')
 function paint(on){
  root.toggleAttribute('data-night',on)
  button.setAttribute('aria-pressed',String(on))
 }
 function tone(){document.body.style.setProperty('--original-ink',document.body.style.getPropertyValue('--ink'))}
 tone()
 paint(root.hasAttribute('data-night'))
 button.onclick=()=>{
  const on=!root.hasAttribute('data-night')
  paint(on)
  try{localStorage.setItem('yuye-night',on?'on':'off')}catch{}
 }
 addEventListener('storage',event=>{if(event.key==='yuye-night')paint(event.newValue==='on')})
 addEventListener('pageshow',()=>{try{paint(localStorage.getItem('yuye-night')==='on')}catch{}})
 // React Bits Shiny Text, view trigger adapted to the static reader.
 const phrase=$('.shiny-text')
 if(phrase&&!low&&'IntersectionObserver' in window){
  const seen=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){phrase.classList.add('lit');seen.disconnect()}
  },{threshold:.65})
  seen.observe(phrase)
 }
})()

// Whole-site smooth scrolling: frame-rate-independent wheel inertia + easeOutCubic anchor/TOC jumps.
;(()=>{
 if(low)return
 let currentY=scrollY,targetY=scrollY,wheelRaf=0,lastTime=0,anchorRaf=0
 const maxScroll=()=>Math.max(0,document.documentElement.scrollHeight-innerHeight)
 function stopAnchor(){
  if(anchorRaf){cancelAnimationFrame(anchorRaf);anchorRaf=0}
 }
 function stopWheel(){
  if(wheelRaf){cancelAnimationFrame(wheelRaf);wheelRaf=0}
  currentY=targetY=scrollY
  lastTime=0
 }
 function canScrollInner(node,dy){
  let el=node instanceof Element?node:node?.parentElement
  while(el&&el!==document.body&&el!==document.documentElement){
   const s=getComputedStyle(el)
   if(/(auto|scroll|overlay)/.test(s.overflowY)&&el.scrollHeight>el.clientHeight+1){
    if((dy>0&&el.scrollTop+el.clientHeight<el.scrollHeight-1)||(dy<0&&el.scrollTop>1))return true
   }
   el=el.parentElement
  }
  return false
 }
 function stepWheel(now){
  const dt=lastTime?Math.min(.05,(now-lastTime)/1000):.016
  lastTime=now
  const diff=targetY-currentY
  if(Math.abs(diff)<.6){
   scrollTo({top:targetY,behavior:'instant'})
   currentY=targetY
   wheelRaf=0;lastTime=0
   return
  }
  const k=1-Math.exp(-18.5*dt)
  currentY+=diff*k
  scrollTo({top:currentY,behavior:'instant'})
  wheelRaf=requestAnimationFrame(stepWheel)
 }
 addEventListener('wheel',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return
  if(!e.deltaY||canScrollInner(e.target,e.deltaY))return
  stopAnchor()
  const unit=e.deltaMode===1?36:e.deltaMode===2?innerHeight:1
  const dy=e.deltaY*unit
  if(!wheelRaf){currentY=scrollY;targetY=scrollY;lastTime=0}
  targetY=Math.max(0,Math.min(maxScroll(),targetY+dy))
  e.preventDefault()
  if(!wheelRaf)wheelRaf=requestAnimationFrame(stepWheel)
 },{passive:false})
 addEventListener('touchstart',()=>{stopAnchor();stopWheel()},{passive:true})
 addEventListener('mousedown',()=>{stopAnchor();stopWheel()},{passive:true})
 addEventListener('resize',()=>{stopWheel()},{passive:true})
 addEventListener('keydown',e=>{
  if([' ','PageUp','PageDown','ArrowUp','ArrowDown','Home','End'].includes(e.key)){stopAnchor();stopWheel()}
 },{passive:true})
 function smoothScrollTo(to){
  stopWheel();stopAnchor()
  const dest=Math.max(0,Math.min(maxScroll(),to))
  const startY=scrollY,diff=dest-startY
  if(Math.abs(diff)<2)return
  const duration=Math.min(460,Math.max(240,Math.abs(diff)*.12))
  const t0=performance.now()
  function tick(now){
   const t=Math.min(1,(now-t0)/duration)
   const eased=1-Math.pow(1-t,3)
   scrollTo({top:startY+diff*eased,behavior:'instant'})
   if(t<1)anchorRaf=requestAnimationFrame(tick)
   else{anchorRaf=0;currentY=targetY=scrollY}
  }
  anchorRaf=requestAnimationFrame(tick)
 }
 document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  const a=e.target.closest?.('a[href^="#"]')
  if(!a||a.closest('.directory .years'))return
  const href=a.getAttribute('href')
  if(!href||href==='#')return
  let dest=null
  if(href==='#top'){
   dest=0
  }else{
   let id=''
   try{id=decodeURIComponent(href.slice(1))}catch{return}
   const el=document.getElementById(id)
   if(!el)return
   const pad=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0
   dest=el.getBoundingClientRect().top+scrollY-pad
  }
  e.preventDefault()
  if(location.hash!==href)history.pushState(null,'',href)
  smoothScrollTo(dest)
 })
})()
