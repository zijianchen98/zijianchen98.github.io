'use strict';
const builtInFields=Object.keys(fields);
let days=7,overviewGeneration=0,loadingOverview=false,overviewFailed=false,lastOverview=null;

// The overview is one server-rendered PNG. Crop its panels without fetching
// data rows, reading pixel values, or embedding counts in the page.
function plot(target,image,x,y){
  target.getContext('2d').drawImage(image,x,y,target.width,target.height,0,0,target.width,target.height);
}
function renderOverview(image,keys){
  document.querySelectorAll('#metrics canvas').forEach((canvas,i)=>plot(canvas,image,i*300,0));
  plot($('timeline'),image,0,112);
  const list=$('by-field');
  keys.forEach((key,i)=>{
    let button=list.children[i];
    if(!button){
      button=document.createElement('button');
      button.type='button';
      button.innerHTML='<span></span><canvas width="1000" height="56" aria-hidden="true"></canvas><canvas width="160" height="56" aria-hidden="true"></canvas>';
      list.append(button);
    }
    button.dataset.field=key;
    button.classList.toggle('selected',$('stats-field').value===key);
    const label=local(fields[key]);
    button.firstElementChild.textContent=label;
    button.title=t('See results for '+label,'查看「'+label+'」的统计');
    const [track,value]=button.querySelectorAll('canvas');
    plot(track,image,0,672+56*i);
    plot(value,image,1040,672+56*i);
  });
  while(list.children.length>keys.length)list.lastElementChild.remove();
  $('overview').classList.add('ready');
}
function loadOverview(range=days){
  const current=++overviewGeneration;
  days=range;
  loadingOverview=true;
  $('overview').setAttribute('aria-busy','true');
  const buttons=document.querySelectorAll('#period button');
  const markRange=n=>buttons.forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.days)===n));
  markRange(days);
  syncStatus();
  const image=new Image();
  image.referrerPolicy='no-referrer';
  image.crossOrigin='anonymous';
  let done=false;
  const finish=ok=>{
    if(done||current!==overviewGeneration)return;
    done=true;
    clearTimeout(timeout);
    const keys=[...builtInFields,...Object.keys(fields).filter(k=>!builtInFields.includes(k)).sort()];
    const mismatch=ok&&(image.naturalWidth!==1200||image.naturalHeight!==672+keys.length*56);
    if(mismatch)ok=false;
    if(ok){
      renderOverview(image,keys);
      lastOverview={date:new Date(),days:range};
    }else if(lastOverview){
      days=lastOverview.days;
      markRange(days);
    }
    overviewFailed=!ok;
    loadingOverview=false;
    $('overview').setAttribute('aria-busy','false');
    $('overview-error').hidden=ok;
    $('overview-error').textContent=ok?'':lastOverview?
      t('Could not refresh the overview. Showing the last available charts.','概览更新失败，暂时保留上次的图表。'):
      t('Overview unavailable. Please try Refresh.','暂时无法加载概览，请点击刷新重试。');
    syncStatus();
    // A newly approved field can arrive between the catalogue and chart requests.
    if(mismatch)syncCatalogue();
  };
  const timeout=setTimeout(()=>finish(false),12000);
  image.onload=()=>finish(true);
  image.onerror=()=>finish(false);
  image.src=endpoint+'/overview.png?days='+range+'&v='+Date.now();
}
function refreshCharts(){
  loadOverview();
  stats();
}
const endpoint='https://hsrl-zijianchen.arisenbadge512.chatgpt.site/v1';
let generation=0,fetching=false,writing=false,failed=false,displayed='',lastUpdate=null;
function statsOptions(){
  const list=skills.filter(s=>!$('stats-field').value||s.field===$('stats-field').value);
  options($('stats-skill'),list.map(s=>[s.key,local(s.title)]),t('All skills','全部技能'));
}
function syncStatus(){
  const latest=lastOverview?.date;
  const time=latest?.toLocaleTimeString(t('en-GB','zh-CN'),{hour12:false});
  const el=$('sync');
  el.classList.toggle('error',failed||overviewFailed);
  el.textContent=overviewFailed||failed?t('Some charts could not refresh','部分图表更新失败'):
    time?t('Updated '+time+' · refreshes every 15s',time+' 已同步 · 每 15 秒自动刷新'):t('Loading charts…','正在加载图表…');
  $('refresh').disabled=writing||fetching||loadingOverview;
}
function stats(){
  const field=$('stats-field').value, key=$('stats-skill').value;
  for(const b of $('by-field').children)b.classList.toggle('selected',b.dataset.field===field);
  const next=new URLSearchParams({field,key}).toString();
  if(next!==displayed){
    lastUpdate=null;failed=false;
    $('numbers').replaceChildren();
    displayed=next;
  }
  const current=++generation;
  fetching=true;syncStatus();
  const img=new Image();
  img.alt=t('Share of attempts by who went first, in the order shown below.','各类任务占比分布，分类顺序与下方图例一致。');
  img.referrerPolicy='no-referrer';
  img.crossOrigin='anonymous';
  let finished=false;
  const finish=ok=>{
    if(finished||current!==generation)return;
    finished=true;clearTimeout(timeout);fetching=false;failed=!ok;
    $('numbers').classList.toggle('stale',!ok);
    if(ok){
      $('numbers').replaceChildren(img);
      lastUpdate=new Date();
    }else if(!lastUpdate){
      $('numbers').textContent=t('Please refresh to try again.','请点击刷新重试。');
    }
    syncStatus();
  };
  const timeout=setTimeout(()=>finish(false),12000);
  img.onload=()=>finish(true);
  img.onerror=()=>finish(false);
  img.src=endpoint+'/chart.png?'+next+'&v='+Date.now();
}
