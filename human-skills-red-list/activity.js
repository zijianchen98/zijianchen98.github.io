'use strict';

// Only already-published catalogue labels can appear here. Each reported skill
// gets one slot, regardless of how many people or submissions contributed.
function createContributions(){
  const box=$('contributions'),scope=$('bulletin-scope'),copy=$('bulletin-copy');
  const open=$('bulletin-open'),message=$('bulletin-message'),nav=$('bulletin-nav');
  const prev=$('bulletin-prev'),next=$('bulletin-next'),toggle=$('bulletin-auto');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let mode=params.get('field')==='other'?'other':'all';
  let paused=reduced.matches,visible=false,hover=false,timer,request,lastRead=0;
  let confirmed=null,unavailable=false,items=[],active='',signature='',guideKey='';

  function schedule(){
    clearTimeout(timer);
    if(!visible||document.hidden||paused||hover||document.activeElement===open||items.length<2)return;
    timer=setTimeout(()=>{if(!sheet.open)step(1);else schedule();},6000);
  }
  function playState(){
    const label=paused?t('Resume bulletin','继续播报'):t('Pause bulletin','暂停播报');
    toggle.setAttribute('aria-label',label);
    toggle.title=label;
    toggle.classList.toggle('paused',paused);
    schedule();
  }
  function step(delta){
    if(!items.length)return;
    const current=Math.max(0,items.findIndex(s=>s.key===active));
    const index=(current+delta+items.length)%items.length;
    active=items[index].key;
    Array.from(open.children).forEach((node,i)=>{
      node.classList.toggle('current',i===index);
      node.setAttribute('aria-hidden',String(i!==index));
    });
    $('bulletin-index').textContent=(index+1)+' / '+items.length;
    const title=local(items[index].title);
    open.title=t('View statistics for '+title,'查看「'+title+'」的统计');
    open.setAttribute('aria-label',open.children[index].textContent+' '+t('View statistics','查看统计'));
    schedule();
  }
  function render(){
    const all=skills.map(s=>s.key).join(',');
    if(all!==guideKey){guideKey=all;lastRead=0;}
    const list=skills.filter(s=>confirmed?.has(s.key)&&(mode==='all'||s.field==='other'));
    const state=[zh,mode,unavailable,confirmed!==null,...list.map(s=>s.key)].join('|');
    if(state!==signature){
      signature=state;
      items=list;
      for(const b of scope.children)b.setAttribute('aria-pressed',String(b.dataset.scope===mode));
      prev.title=t('Previous skill','上一项');
      next.title=t('Next skill','下一项');
      prev.setAttribute('aria-label',prev.title);
      next.setAttribute('aria-label',next.title);
      nav.hidden=items.length<2;
      open.hidden=!items.length;
      message.hidden=!!items.length;
      if(!items.length){
        open.removeAttribute('aria-label');
        open.removeAttribute('title');
        message.textContent=unavailable?t('Bulletin unavailable. Try refreshing.','暂时无法加载播报，请刷新重试。'):
          !confirmed?t('Loading contributions…','正在加载投稿…'):
          mode==='other'?t('No listed skills reported in Other yet.','「其他」领域暂无已收录的投稿。'):
          t('No listed skills have been reported yet.','暂无已收录的投稿。');
      }
      open.replaceChildren(...items.map(s=>{
        const line=document.createElement('span');
        const skill='<strong>'+safe(local(s.title))+'</strong>';
        const field='<em>'+safe(local(fields[s.field]))+'</em>';
        line.innerHTML=t('An anonymous contributor submitted '+skill+' in '+field+'.',
          '匿名用户在「'+field+'」领域<span class="verb">提交了</span>「'+skill+'」。')+
          '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 14 14 4M5 4h9v9"/></svg>';
        return line;
      }));
      step(0);
      playState();
    }
    if(visible&&!document.hidden&&!lastRead&&!request)refresh();
  }
  async function refresh(force=false){
    if(!visible||document.hidden){
      if(force){
        request?.abort();request=null;lastRead=0;
        confirmed=null;unavailable=false;render();
      }
      return;
    }
    if(!force&&(request||Date.now()-lastRead<14000))return;
    request?.abort();
    const job=new AbortController();
    request=job;
    const before=guideKey;
    const timeout=setTimeout(()=>job.abort(),8500);
    try{
      const response=await fetch(endpoint+'/bulletin',{
        credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:job.signal
      });
      if(!response.ok||!response.headers.get('content-type')?.startsWith('text/plain'))throw Error();
      const keys=await response.text();
      if(request!==job)return;
      // Only use the returned keys to select labels from the published guide.
      confirmed=new Set(keys.split('\n').filter(Boolean));
      unavailable=false;
    }catch{
      if(request!==job)return;
      confirmed=null;
      unavailable=true;
    }finally{
      clearTimeout(timeout);
      if(request===job){
        request=null;
        lastRead=before===guideKey?Date.now():0;
        render();
      }
    }
  }
  scope.onclick=e=>{
    const b=e.target.closest('button');
    if(b&&mode!==b.dataset.scope){mode=b.dataset.scope;active='';render();}
  };
  open.onclick=()=>{
    const s=items.find(s=>s.key===active);
    if(s)viewStats(s.field,s.key);
  };
  toggle.onclick=()=>{paused=!paused;playState();};
  prev.onclick=()=>step(-1);
  next.onclick=()=>step(1);
  box.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||items.length<2||scope.contains(e.target))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();step(e.key==='ArrowLeft'?-1:1);
    }
  });
  copy.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=true;schedule();}};
  copy.onpointerleave=()=>{hover=false;schedule();};
  open.onfocus=schedule;
  open.onblur=()=>setTimeout(schedule,0);
  reduced.addEventListener('change',e=>{paused=e.matches;playState();});
  const visibility=()=>{schedule();if(visible&&!document.hidden)refresh();};
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility();}).observe(box);
  }else visible=true;
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('online',()=>refresh(true));
  setInterval(()=>{if(visible&&!document.hidden)refresh();},15000);
  return {render,refresh};
}
