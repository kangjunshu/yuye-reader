'use strict';
for(const button of document.querySelectorAll('.snippet button')){
  button.hidden=false;
  button.setAttribute('aria-live','polite');
  button.onclick=async()=>{
    const code=button.closest('.snippet').querySelector('code');
    try{
      await navigator.clipboard.writeText(code.textContent);
      button.textContent='已复制';
    }catch{
      const selection=window.getSelection();
      selection.selectAllChildren(code);
      button.textContent='已选中，请手动复制';
    }
    clearTimeout(button.resetTimer);
    button.resetTimer=setTimeout(()=>button.textContent='复制代码',2400);
  };
}
