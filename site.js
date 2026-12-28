const $=sel=>document.querySelector(sel)
const dialog=$('dialog'),query=$('input')
$('#open').onclick=()=>{dialog.showModal();query.focus()}
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}
query.oninput=()=>{
 const rows=[...document.querySelectorAll('#list a')]
 rows.forEach(a=>a.hidden=!a.textContent.includes(query.value.trim()))
 $('dialog p').hidden=rows.some(a=>!a.hidden)
}
if($('.front')){
 let i=0
 const cards=[...new Map([...document.querySelectorAll(".card")].map(a=>[a.href,a])).values()]
 document.querySelectorAll('.switch button').forEach((b,j)=>b.onclick=()=>{
  i=(i+(j?1:-1)+cards.length)%cards.length
  const a=cards[i],img=a.querySelector('img')
  $('.front img').src=img.src
  $('.front img').alt=img.alt
  $('.switch a').textContent=a.querySelector('h3').textContent
  $('.switch a').href=a.href
 })
}else{
 const toggle=$('.restore'),btn=$('.copy')
 toggle.onclick=()=>{
  const on=$('.cover').classList.toggle('original')
  toggle.textContent=on?'看印刷效果':'看原图'
  toggle.setAttribute('aria-pressed',String(on))
 }
 btn.onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href.split('#')[0]);btn.textContent='已复制';setTimeout(()=>btn.textContent='复制链接 ↗',1500)}
  catch{prompt('复制文章链接',location.href)}
 }
}
