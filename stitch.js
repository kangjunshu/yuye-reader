
(()=>{const el=document.querySelector('.stitch-lab'),buttons=el.querySelectorAll('button'),b=el.querySelector('b'),p=el.querySelector('.decision p')
const rows=[[b.textContent,p.textContent],['比较材料','对象是苗绣，研究方法可以借鉴。不能据此断定锡伯族绣娘也这样使用纹样。'],['排除候选','文中讨论的是细胞分裂。把误命中的原因写下来，保留原文件。'],['人工复核','只有封面能提取出文字。先核对书名、目录和页码，再做 OCR，空白不代表无关。']]
buttons.forEach((a,i)=>{a.setAttribute('aria-pressed',String(!i));a.onclick=()=>{buttons.forEach(v=>v.setAttribute('aria-pressed',String(v===a)));[b.textContent,p.textContent]=rows[i]}})})()
