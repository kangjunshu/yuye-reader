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
function print(el){
 const img=$('img',el),tone=el.style.getPropertyValue('--tone')
 const draw=()=>{
  const plate=el.dataset.plate
  if((img&&!img.naturalWidth)||!el.isConnected||el.classList.contains('ready'))return
  const canvas=document.createElement('canvas')
  const limit=el.matches('.thumb')?360:el.closest('.volume')?760:2000
  const width=img?img.naturalWidth:1600,height=img?img.naturalHeight:740
  const scale=Math.min(1,limit/width,Math.min(limit,1600)/height)
  const w=canvas.width=Math.round(width*scale),h=canvas.height=Math.round(height*scale)
  const ctx=canvas.getContext('2d',{alpha:false,colorSpace:'srgb',willReadFrequently:true})
  if(!ctx)return
  if(img)ctx.drawImage(img,0,0,w,h)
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
  let image
  try{image=ctx.getImageData(0,0,w,h)}catch{return}
  const data=image.data,ink=tone.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16)),paper=[242,238,231]
  const lift=img?.src.endsWith('/gear.webp')
  const contrast=img?.src.match(/(homepage|safari)\.webp/)?1.02:1.34
  let seed=203
  for(let i=0;i<data.length;i+=4){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const luma=(data[i]*.26+data[i+1]*.63+data[i+2]*.11)/255
   const level=lift?Math.sqrt(luma):luma
   const t=Math.max(0,Math.min(1,(level-.49)*contrast+.46+(seed/4294967296-.5)*.18))
   for(let k=0;k<3;k++)data[i+k]=ink[k]+(paper[k]-ink[k])*t
  }
  // Slight cyan/red registration offset, once per plate. Keep the grain single.
  if(!el.matches('.thumb')){
   const step=4*Math.max(1,Math.round(w/900))
   for(let row=0;row<h;row++){
    const end=(row+1)*w*4-step
    for(let j=row*w*4+step;j<end;j+=4){
     data[j]+=.18*(data[j+step]-data[j])
     data[j+2]+=.14*(data[j-step+2]-data[j+2])
    }
   }
  }
  ctx.putImageData(image,0,0)
  el.append(canvas);el.classList.add('ready')
 }
 if(!img||img.complete)draw();else img.addEventListener('load',draw,{once:true})
}
const lazyPrint='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){lazyPrint.unobserve(e.target);print(e.target)}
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
  img.onload=()=>{
   if(id!==serial)return
   $('.slides').replaceChildren(slide);print(pic)
   document.body.style.setProperty('--ink',p.color)
   $('output',hero).textContent=String(index+1).padStart(2,'0')+' / '+String(covers.length).padStart(2,'0')
   if(!low)slide.animate([{transform:'translateX('+d*1.8+'%)'},{transform:'none'}],{duration:310,easing:'ease-out'})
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
all('#drawer nav a').forEach((a,i)=>a.style.setProperty('--order',i))
function openPanel(d){
 if(d.open)return
 d.showModal();d.scrollTop=0
 if(!low&&d.animate)d.animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'})
}
async function closePanel(d){
 if(!d.open||d.classList.contains('closing'))return
 d.classList.add('closing')
 if(!low&&d.id!=='viewer'&&d.animate){
  const start=getComputedStyle(d).opacity
  const exit=d.animate([{opacity:start},{opacity:0}],{duration:180,easing:'ease-in',fill:'forwards'})
  try{await exit.finished}catch{}
  d.close();exit.cancel()
 }else d.close()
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
query.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)results.querySelector('a')?.click()}
bind('.menu',()=>openPanel(drawer))
bind('.close',e=>closePanel(e.currentTarget.closest('dialog')))
for(const d of [drawer,search])d.oncancel=e=>{e.preventDefault();closePanel(d)}
all('.years button').forEach((b,i)=>b.onclick=()=>{
 all('.years button').forEach(t=>t.setAttribute('aria-pressed',String(t===b)))
 let count=0
 for(const item of all('.volume')){
  item.hidden=!!i&&item.dataset.year!==b.textContent
  if(!item.hidden)count++
 }
 $('.years output').textContent=count+' 篇'
 history.replaceState({...history.state,yearIndex:i},'')

})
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
bind('.compact',e=>e.target.textContent=$('.list').classList.toggle('compacted')?'图文列表':'精简列表')
bind('.restore',e=>{const on=$('.bookcover').classList.toggle('original');e.target.textContent=on?'看印刷效果':'看原图';e.target.setAttribute('aria-pressed',on)})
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
 const read=$('.reading'),art=$('article')
 if($('.rail summary').textContent==='文章目录'){
  const toc=$('.rail details').cloneNode(true)
  toc.open=false;toc.className='jump';$('header',read).append(toc)
 }
 function focus(on){
  document.body.classList.toggle('focused',on)
  if(on)scrollTo(0,0);else $('header',read).scrollIntoView()
 }
 bind('.focus',()=>focus(true));bind('.leave',()=>focus(false))
 const handheld=matchMedia('(max-width:800px)'),tools=$('.readingTools',read)
 const anchor=document.createComment('reader tools')
 tools.before(anchor)
 const relocate=()=>{if(handheld.matches)art.after(tools);else anchor.after(tools)}
 relocate();handheld.addEventListener('change',relocate)
 const update=()=>{if(handheld.matches)return;const r=art.getBoundingClientRect();$('#progress').style.width=Math.max(0,Math.min(100,(innerHeight-r.top)*100/r.height))+'%'}
 addEventListener('scroll',update,{passive:true});addEventListener('resize',update);update()
}
const viewer=$('#viewer'),images=all('article img,.album img').filter(i=>!i.closest('a'))
let current
function view(j){
 viewer.classList.remove("zoomed");$(".zoom",viewer).textContent="放大"
 current=(j+images.length)%images.length
 const i=images[current],target=$('img',viewer)
 target.src=i.src;target.alt=i.alt;$('span',viewer).textContent=(current+1)+' / '+images.length+'　'+i.alt
 if(!viewer.open)viewer.showModal()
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
(()=>{
const channels=[
['88.2','有些日子没有名字。后来记住它们的，往往只是一阵风，一片偏蓝的天。','铁轨边'],
['93.4','有人出海，有人等候，有人归来。一天过去，又是一天。','向海而生'],
['98.6','别在心里念了。念出来，我听着。','念白'],
['102.1','所幸，同檐未必同路，咫尺亦可山海。','檐下有山海'],
['106.7','以上，就是我们广播室关掉空调以后的声音。','青春荏苒']]
for(const panel of document.querySelectorAll('.dial')){
 const $=s=>panel.querySelector(s),slider=$('input')
 function tune(){
 const [f,line,name]=channels[slider.value]
 panel.style.setProperty('--pos',slider.value*25+'%')
 $('output').textContent='FM '+f
 slider.setAttribute('aria-valuetext',f+' '+name)
 $('q').textContent=line
 const source=$('.source-title')||$('a')
 if(source)source.textContent='《'+name+'》'
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('q').animate?.([{opacity:.2,transform:'translateY(4px)'},{opacity:1,transform:'none'}],220)
 }
 $('button').textContent='换台'
 slider.oninput=tune
 $('button').onclick=()=>{slider.value=(Number(slider.value)+1)%channels.length;tune()}
 tune()
}
})()

// Static grain shading from paper to mist grey.
const shore=$('.shore')
if(shore){
 const ctx=shore.getContext('2d'),w=shore.width,h=shore.height
 let seed=1797
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const raster=ctx.createImageData(w,h),data=raster.data
 for(let y=0;y<h;y++){
  const v=y/(h-1),t=v*v*(3-2*v)
  for(let x=0;x<w;x++){
   const noise=(rand()+rand()-1)*t*(1-t)*2.8
   const p=Math.min(1,Math.max(0,t+noise)),i=4*(y*w+x)
   data[i]=251-15*p+noise*22;data[i+1]=250-11*p+noise*22;data[i+2]=248-7*p+noise*22;data[i+3]=255
  }
 }
 ctx.putImageData(raster,0,0)
}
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
   window.Waline.init({el:'#waline_container',serverURL:'https://www.ggpqq.cn/api',path:decodeURI(box.dataset.path).replace(/^\/(sea|rail|eaves|galgame)\/?$/,'/$1.html'),login:'disable',lang:'zh-CN',pageSize:5,wordLimit:1000,meta:['nick'],requiredMeta:[],locale:{placeholder:'发表一下你的感想吧（塞话筒）'},imageUploader:false,search:false,emoji:false,reaction:false})
   btn.remove()
  }catch{fallback()}
 }
 document.head.append(css,script)
})
