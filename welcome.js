(()=>{
 const photos=[
 {
  "src": "https://kangjs.cc/blog/christmas.webp",
  "alt": "围着红围巾的水豚和海上的圣诞树",
  "line": "圣诞快乐，见字如面。",
  "position": "50% 51%"
 },
 {
  "src": "https://kangjs.cc/blog/newyear-27.webp",
  "alt": "围着红围巾的水豚在海边看跨年烟花，2026 至 2027",
  "line": "北部湾的夜空，又长了一岁。",
  "position": "50% 52%"
 },
 {
  "src": "https://kangjs.cc/blog/banner-01.webp",
  "alt": "戴着围巾的水豚在日落铁轨旁",
  "line": "风经过铁轨，云慢了半拍。",
  "position": "50% 50%"
 },
 {
  "src": "https://kangjs.cc/blog/banner-05.webp",
  "alt": "少年推着自行车，隔着绿荫看列车驶过",
  "line": "那趟车，恰好赶上我们放学。",
  "position": "50% 35%"
 },
 {
  "src": "https://kangjs.cc/blog/banner-02.webp",
  "alt": "海边石堤上的水豚与小灯笼",
  "line": "天快黑了，海面还留着一点光。",
  "position": "50% 50%"
 },
 {
  "src": "https://kangjs.cc/blog/banner-03.webp",
  "alt": "日落天桥与海边蓝白列车",
  "line": "站台的风，总比钟声先到。",
  "position": "50% 50%"
 },
 {
  "src": "https://kangjs.cc/blog/banner-06.webp",
  "alt": "风吹起教室的白窗帘，窗外有人在跑步",
  "line": "靠窗的座位，风一来就得按住书。",
  "position": "50% 51%"
 },
 {
  "src": "https://kangjs.cc/blog/banner-04.webp",
  "alt": "窗边看纸飞机飞过暮色的水豚",
  "line": "灯亮之前，风先吹进窗里。",
  "position": "50% 50%"
 },
 {
  "src": "https://kangjs.cc/blog/banner-07.webp",
  "alt": "晚霞下跃起上篮的少年",
  "line": "说好了，投进这一个就回家。",
  "position": "50% 10%"
 },
 {
  "src": "https://kangjs.cc/after-school.webp",
  "alt": "少年在天桥上翻阅手稿",
  "line": "放学以后，风从铁轨边经过。",
  "position": "50% 49%"
 },
 {
  "src": "https://kangjs.cc/earphones.webp",
  "alt": "窗边戴着耳机听歌的少年",
  "line": "夜已深，耳机里还有人。",
  "position": "50% 44%"
 },
 {
  "src": "https://kangjs.cc/photo11.webp",
  "alt": "铁轨旁的蓝白列车",
  "line": "蓝白相间的列车停在围栏后面。",
  "position": "50% 56%"
 },
 {
  "src": "https://kangjs.cc/media/summer.webp",
  "alt": "海边的两位少年与纸飞机",
  "line": "灯亮之前，广播室里还有风。",
  "position": "50% 44%"
 },
 {
  "src": "https://kangjs.cc/media/port.webp",
  "alt": "海湾与灯塔",
  "line": "北部湾，日落以前。",
  "position": "50% 58%"
 },
 {
  "src": "https://kangjs.cc/media/bell.webp",
  "alt": "钟楼前飞过一架纸飞机",
  "line": "毕业那天，钟走了三秒。",
  "position": "50% 46%"
 },
 {
  "src": "https://kangjs.cc/photo20.webp",
  "alt": "夕照下的校园",
  "line": "下课了，天还亮着。",
  "position": "50% 57%"
 }
]
 const box=$('.coast'),scene=$('.scene',box),caption=$('span',scene),play=$('.playback',box)
 images.push(...photos)
 let index=0,wanted=0,visible=false,running=!low,timer,serial=0,ignoreUntil=0
 const wrap=n=>(n+photos.length)%photos.length
 function clock(){
  clearTimeout(timer)
  play.setAttribute('aria-label',running?'暂停轮播':'继续轮播')
  $('path',play).setAttribute('d',running?'M9 6v12M15 6v12':'M8 5l11 7-11 7Z')
  if(visible&&running&&!document.hidden&&!$('dialog[open]')&&scene.querySelector('img'))
   timer=setTimeout(()=>show(index+1),6800)
 }
 async function show(n,tries=0){
  clearTimeout(timer)
  const id=++serial
  wanted=wrap(n)
  const item=photos[wanted],img=new Image()
  img.alt=item.alt
  img.style.objectPosition=item.position
  img.src=item.src
  try{await img.decode()}catch{
   if(id!==serial)return
   if(tries+1<photos.length)return show(n+1,tries+1)
   if(!scene.querySelector('img'))box.hidden=true
   return
  }
  if(id!==serial)return
  index=wanted
  const old=$('img:last-of-type',scene)
  scene.insertBefore(img,caption)
  caption.textContent=item.line
  if(old&&!low&&visible){
   const anim=img.animate([{opacity:0,transform:'scale(1.035)'},{opacity:1,offset:.68},{opacity:1,transform:'scale(1)'}],{duration:1120,easing:'cubic-bezier(.25,.55,.25,1)'})
   anim.onfinish=anim.oncancel=()=>old.remove()
  }else old?.remove()
  clock()
 }
 play.onclick=()=>{running=!running;clock()}
 gesture(scene,d=>{ignoreUntil=Date.now()+400;show(wanted+d)})
 scene.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(wanted+(e.key==='ArrowRight'?1:-1))}
 }
 scene.onclick=()=>{
  if(Date.now()<ignoreUntil||!$('img',scene))return
  ++serial
  wanted=index
  view(index)
  clock()
 }
 viewer.addEventListener('close',()=>{if(current!==index)show(current);else clock()})
 new MutationObserver(clock).observe(document.body,{attributes:true,attributeFilter:['open'],subtree:true})
 document.addEventListener('visibilitychange',clock)
 let started=false
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  if(visible&&!started){started=true;show(0)}
  clock()
 }).observe(box)
 clock()
})()
