(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const panel = $('displaySettings');
  if (!panel) return;
  const storageKey = 'agvl.display.v1';
  const defaults = {size:'normal', contrast:false, classroom:false};
  let state = {...defaults};
  let storageAvailable = true;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (saved && typeof saved === 'object') {
      if (['normal','large','xlarge'].includes(saved.size)) state.size=saved.size;
      state.contrast=saved.contrast===true;
      state.classroom=saved.classroom===true;
    }
  } catch { storageAvailable=false; }
  function apply(save) {
    root.dataset.textSize=state.size;
    root.classList.toggle('high-contrast',state.contrast);
    root.classList.toggle('classroom-view',state.classroom);
    $('displayTextSize').value=state.size;
    $('displayContrast').checked=state.contrast;
    $('displayClassroom').checked=state.classroom;
    if(save) {
      try { localStorage.setItem(storageKey,JSON.stringify(state)); }
      catch { storageAvailable=false; }
      $('displayStatus').textContent=storageAvailable?'Οι ρυθμίσεις αποθηκεύτηκαν στη συσκευή.':'Οι ρυθμίσεις ισχύουν για την τρέχουσα συνεδρία.';
    }
  }
  $('displayTextSize').addEventListener('change',e=>{state.size=e.target.value;apply(true);});
  $('displayContrast').addEventListener('change',e=>{state.contrast=e.target.checked;apply(true);});
  $('displayClassroom').addEventListener('change',e=>{state.classroom=e.target.checked;apply(true);});
  $('displayReset').addEventListener('click',()=>{state={...defaults};apply(true);});
  apply(false);
  panel.hidden=false;
  const buttons=[...document.querySelectorAll('.tab-btn[data-tab]')];
  const sync=()=>buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('active'))));
  const observer=new MutationObserver(sync);
  for(const b of buttons) observer.observe(b,{attributes:true,attributeFilter:['class']});
  sync();
  // Make horizontal table regions keyboard-scrollable only when overflowing.
  const tableObserver=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
    for(const entry of entries){
      const el=entry.target;
      const scrollable=el.scrollWidth>el.clientWidth+1;
      if(scrollable){
        el.tabIndex=0;
        el.setAttribute('role','region');
        if(!el.hasAttribute('aria-label'))el.setAttribute('aria-label','Πίνακας με οριζόντια κύλιση');
      }else{
        el.removeAttribute('tabindex');
        el.removeAttribute('role');
        el.removeAttribute('aria-label');
      }
    }
  }):null;
  const observed=new WeakSet();
  const refresh=()=>{
    document.querySelectorAll('.table-wrap').forEach(el=>{
      if(!observed.has(el)){observed.add(el);tableObserver.observe(el);}
    });
  };
  if(typeof ResizeObserver==='function'){
    refresh();
    let pending=false;
    const mutations=new MutationObserver(()=>{
      if(pending)return;
      pending=true;
      requestAnimationFrame(()=>{pending=false;refresh();});
    });
    mutations.observe($('mainContent'),{childList:true,subtree:true});
  }
})();
