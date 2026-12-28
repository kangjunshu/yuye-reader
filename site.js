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
  if(!img.naturalWidth||!el.isConnected)return
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,2000/img.naturalWidth,1600/img.naturalHeight)
  const w=canvas.width=Math.round(img.naturalWidth*scale),h=canvas.height=Math.round(img.naturalHeight*scale)
  const ctx=canvas.getContext('2d',{alpha:false,colorSpace:'srgb',willReadFrequently:true})
  if(!ctx)return
  ctx.drawImage(img,0,0,w,h)
  let image
  try{image=ctx.getImageData(0,0,w,h)}catch{return}
  const data=image.data,ink=tone.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16)),paper=[245,244,242]
  const full=!el.closest('.card')
  const shift=full?Math.max(1,Math.round(w/460)):0
  const split=full?new Uint8ClampedArray(data):data
  let seed=203
  for(let i=0;i<data.length;i+=4){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const luma=(data[i]*.26+data[i+1]*.63+data[i+2]*.11)/255
   const grit=seed/4294967296-.5
   const t=Math.max(0,Math.min(1,(luma-.49)*1.49+.47+grit*(full?.285:.205)))
   const edge=shift&&i%(4*w)>=shift*4?(split[i+1]-split[i+1-shift*4])*.34:0
   const tint=full?Math.max(0,1-Math.abs(t-.52)*2)*16:0
   data[i]=Math.min(245,ink[0]+(paper[0]-ink[0])*t+edge-tint*.55)
   data[i+1]=Math.min(244,ink[1]+(paper[1]-ink[1])*t-edge+tint*.62)
   data[i+2]=Math.min(244,ink[2]+(paper[2]-ink[2])*t+tint)
  }
  ctx.putImageData(image,0,0)
  el.append(canvas);el.classList.add('ready')
 }
 if(img.complete)draw();else img.addEventListener('load',draw,{once:true})
}
all('.print').forEach(print)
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
   $('output',hero).textContent=String(index+1).padStart(2,'0')+' / 06'
   if(!low)slide.animate([{transform:'translateX('+d*1.8+'%)'},{transform:'none'}],{duration:310,easing:'ease-out'})
  }
  img.src=p.img
 }
 bind('.hero .prev',()=>move(-1));bind('.hero .next',()=>move(1));gesture(hero,move)
 hero.onkeydown=e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}
}
const search=$('#search'),query=$('#q'),results=$('#results')
function filter(){
 const q=query.value.toLowerCase().trim()
 results.replaceChildren()
 posts.filter(p=>[p.title,p.date,p.cat,p.desc,...p.tags].join(' ').toLowerCase().includes(q)).forEach(p=>{
  const a=document.createElement('a'),time=document.createElement('small')
  a.href=p.external||p.n+'.html';time.textContent=p.date+'　'+p.cat;a.append(time,p.title);results.append(a)
 })
 if(!results.childElementCount)results.textContent='没有匹配的文章'
}
bind('.find',()=>{filter();search.showModal();query.focus()})
query.oninput=filter
bind('.menu',()=>$('#drawer').showModal())
bind('.close',e=>e.currentTarget.closest('dialog').close())
all('dialog').forEach(d=>d.onclick=e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()})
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
 const update=()=>{const r=art.getBoundingClientRect();$('#progress').style.width=Math.max(0,Math.min(100,(innerHeight-r.top)*100/r.height))+'%'}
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

// A static band of ink at the end of the page, with no animation loop.
const shore=$('.shore')
if(shore){
 const ctx=shore.getContext('2d')
 let seed=3141
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let x=0;x<shore.width;x++){
  const h=36+15*Math.sin(x/138)+8*Math.cos(x/59)+rand()*9
  for(let i=0;i<h;i++){
   const y=96-h*rand()*rand()
   ctx.fillStyle=i%3?'#1f6fa3':'#613d73'
   ctx.globalAlpha=.35*rand()
   ctx.fillRect(x,y,1,1+rand()*2)
  }
 }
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
