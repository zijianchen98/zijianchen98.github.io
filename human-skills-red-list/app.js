'use strict';
const $ = id=>document.getElementById(id);
const params = new URLSearchParams(location.search);
let zh = params.get('lang') === 'zh';
if (!params.has('lang')) {
  try { zh = localStorage.getItem('hsrl-lang') === 'zh'; } catch {}
}
const t = (en,cn) => zh ? cn : en;
const local = words => t(...words);
const safe = str => String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const copy = {
  sourceTitle:['Where did the 100 tasks come from?','这 100 项任务从哪里来？'],
  sourceDetails:['The illustration credited to Wang Jie and shared by @GenAI_is_real on 28 December 2026 inspired 92 new entries. Eight topics already had a place here. We chose one repeatable decision for each topic. For example, flying a plane became reassessing a flight plan. The illustration is labeled “For illustration only.” We use only the topics. The protection labels are our editorial choices, and the charts count contributions alone.','这组任务参考了 @GenAI_is_real 于 2026 年 12 月 28 日分享、署名 Wang Jie 的示意图。8 个主题沿用已有条目，92 个主题新增收录。每个主题都聚焦一个可反复回顾的判断，例如把“驾驶飞机”具体到“复核飞行计划”。原图注明仅作示意。名录只参考选题，保护标签由项目独立拟定，统计图只计入参与者的记录。'],
  sourceNote:['Who goes first, you or AI? Explore 100 tasks from coding to childcare. Only participant reports count toward the charts.','从写代码到照看幼儿，你会先自己试，还是先问 AI？专题收录 100 项任务，原图分级不计入统计。'],
  original:['Source illustration · Wang Jie','查看原图 · Wang Jie'],
  interpret:['Priorities are proposals, not risk estimates.','保护等级是项目倡议，不代表风险测算结果。'],short:['Submit','投稿'],skip:['Skip to the registry','跳到技能名录'],registry:['Registry','技能名录'],stats:['Statistics','公开统计'],
  method:['Methodology','统计方法'],add:['Submit a skill','提交记录'],kicker:['An open research project','人类技能濒危名录 · 开放研究项目'],
  intro:['Replying to a friend, planning dinner, checking a claim. Which parts do you still do yourself? Help record how these everyday skills change with AI.','回朋友的消息、决定晚饭做什么、核实网上的一条消息。哪些事你还会先自己试一试？一起记录 AI 时代我们仍在练习的技能。'],
  explore:['Explore skills','浏览名录'],how:['How it works','了解方法'],section:['Skill registry','技能名录'],
  openStats:['Live statistics','实时统计'],
  contributions:['Community bulletin','投稿播报'],allActivity:['All','全部'],otherActivity:['Other only','仅看「其他」'],
  statsIntro:['New reports cover five attempts each. Earlier reports retain all ten. One person can submit more than once.','新记录每份包含五次，旧记录保留原有的十次。同一人可以提交多份记录。'],
  submitted:['Total submissions','有效提交份数'],attempts:['Reported attempts','任务总次数'],
  skillsReported:['Skills with reports','覆盖技能数'],fieldsReported:['Fields with reports','覆盖领域数'],
  daily:['Daily submissions','每日提交量'],week:['7 days','7 天'],month:['30 days','30 天'],
  dateHint:['All fields combined · Dates in UTC, including today','全部领域 · 按 UTC 日期统计，含今天'],
  fieldShare:['Share of submissions by field','各领域提交占比'],
  fieldHint:['All time · Select a field to explore its results below.','累计占比 · 点击领域查看谁先动手。'],
  practice:['Who went first?','谁先动手？'],
  refresh:['Refresh','刷新'],status:['Check status','查询收录状态'],withdraw:['Withdraw a report','撤回记录'],back:['Back to top ↑','回到顶部 ↑']
};
const counts = ['first','assisted','delegated'];
const headings = [['Human first','人先做'],['AI first, checked','AI 先做，独立核对'],['AI first, unchecked','AI 先做，未独立核对']];
const previewSize=9;
let collection=params.get('collection')==='100'&&!params.has('skill');
let filter=-1, expanded=collection;
let skills = guide.slice();
const collectionSkills=Array.from(taskCollection.keys(),key=>guide.find(s=>s.key===key));
function options(el,choices,placeholder){
  const old = el.value;
  el.replaceChildren(new Option(placeholder,''), ...choices.map(([value,label])=>new Option(label,value)));
  if ([...el.options].some(o=>o.value===old)) el.value=old;
}
// Long skill menus follow the same fields as the registry. Preserve a
// selection when switching languages or receiving an approved addition.
function skillOptions(el,placeholder,{field='',propose=false}={}){
  const old=el.value;
  el.replaceChildren(new Option(placeholder,''));
  if(propose)el.append(new Option(t('+ Propose a new skill','＋ 提议新技能'),'new'));
  for(const [key,label] of Object.entries(fields)){
    if(field&&field!==key)continue;
    const items=skills.filter(s=>s.field===key);
    if(!items.length)continue;
    const group=field?el:document.createElement('optgroup');
    if(!field){group.label=local(label);el.append(group);}
    for(const item of items)group.append(new Option(local(item.title),item.key));
  }
  if([...el.options].some(o=>o.value===old))el.value=old;
}
function fieldOptions(el,title){
  options(el,Object.entries(fields).map(([value,name])=>[value,local(name)]),title);
}
function render(initial=false){
  document.documentElement.lang = t('en','zh-CN');
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=local(copy[el.dataset.t]));
  $('lang').textContent=t('中文','EN');
  $('lang').lang=t('zh-CN','en');
  $('lang').setAttribute('aria-label',t('切换到中文','Switch to English'));
  document.querySelector('nav').setAttribute('aria-label',t('Project','项目导航'));
  document.querySelector('.close').setAttribute('aria-label',t('Close','关闭'));
  $('query').placeholder=t('Search skills','搜索技能');
  $('query').setAttribute('aria-label',$('query').placeholder);
  $('field').setAttribute('aria-label',t('Filter by field','按领域筛选'));
  $('stats-field').setAttribute('aria-label',t('Filter statistics by field','按领域查看统计'));
  $('stats-skill').setAttribute('aria-label',t('Filter statistics by skill','按技能查看统计'));
  const fieldCount=Object.keys(fields).length;
  fieldOptions($('field'),t('All '+fieldCount+' fields','全部 '+fieldCount+' 个领域'));
  fieldOptions($('stats-field'),t('All fields','所有领域'));
  $('principles').innerHTML=methods.map(([q,a])=>'<details><summary>'+local(q)+'</summary><p>'+local(a)+'</p></details>').join('');
  const tiers=[-1,1,2,3];
  if (skills.some(s=>s.tier===0)) tiers.push(0);
  $('levels').innerHTML=tiers.map(n=>'<button type="button" data-tier="'+n+'" class="'+(n<0?'':'dot tier'+n)+'">'+(n===-1?t('All skills','全部'):local(priorities[n]))+'</button>').join('');
  $('levels').insertAdjacentHTML('beforeend','<button type="button" id="hundred" aria-controls="source-note catalogue"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z"/></svg>'+t('100 tasks','百项任务专题')+'</button>');
  const selected=initial&&skills.find(s=>s.key===params.get('skill'));
  if(initial){
    const field=selected?.field||params.get('field');
    if(field&&Object.hasOwn(fields,field)){
      $('field').value=$('stats-field').value=field;
      if(selected&&skills.filter(s=>s.field===field).length>1)$('query').value=selected.key;
    }
  }
  catalogue();
  statsOptions();
  if(selected)$('stats-skill').value=selected.key;
  $('labels').innerHTML=headings.map((label,i)=>'<span class="dot tier'+[3,2,1][i]+'">'+local(label)+'</span>').join('');
  $('caveat').textContent=t('Each attempt counts equally. Shares are rounded to whole percentages. A dash means no reports match the filters. Self-reports cannot establish skill loss.','每次经历权重相同，三类占比按实际次数计算，百分比取整。横线表示暂无记录。仅凭自报数据无法判断技能是否退化。');
  contributions.render();
  refreshCharts();
}
function badge(s){
  return '<span class="tag dot tier'+s.tier+'">'+local(priorities[s.tier])+'</span>';
}
function catalogue(){
  for(const b of $('levels').querySelectorAll('[data-tier]')){
    const tier=Number(b.dataset.tier);
    b.setAttribute('aria-pressed', tier===filter&&(!collection||tier!==-1));
  }
  $('total').textContent=collection?collectionSkills.length+' / '+skills.length:skills.length;
  $('hundred').setAttribute('aria-pressed',collection);
  $('source-note').hidden=!collection;
  const terms=$('query').value.trim().toLowerCase().split(/\s+/);
  const field=$('field').value;
  const pool=collection?collectionSkills:skills;
  const shown=pool.filter(s=>{
    if((field&&s.field!==field)||(filter>=0&&s.tier!==filter))return false;
    const text=[...s.title,...s.summary,...fields[s.field],s.key,s.keywords,taskCollection.get(s.key)].join(' ').toLowerCase();
    return terms.every(term=>text.includes(term));
  });
  const part=expanded ? shown : shown.slice(0,previewSize);
  $('catalogue').innerHTML=part.map(s=>{
    const action=t('View details','查看详情');
    const art=s.community?'<img class="plate" src="mark.svg" alt="">':'<svg class="plate" viewBox="0 0 120 100" aria-hidden="true"><use href="plates.svg?v=tasks142a#'+s.key+'"/></svg>';
    return '<article>'+badge(s)+art+'<div class="field">'+safe(local(fields[s.field]))+'</div>'+
      '<h3><button type="button" data-key="'+safe(s.key)+'">'+safe(local(s.title))+'</button></h3>'+
      '<p>'+safe(local(s.summary))+'</p><div class="labelrow"><span>'+action+'</span><span class="arrow" aria-hidden="true">↗</span></div></article>';
  }).join('') || '<div class="empty"><p>'+t('No matching skills. New proposals count toward field statistics while their names are under review.','没有匹配的技能。新提议在审核期间已计入领域统计，收录后才会显示名称。')+'</p><button type="button" class="secondary" data-clear>'+t('Clear filters','重置筛选')+'</button><button type="button" class="quiet" data-status>'+local(copy.status)+'</button></div>';
  $('summary').textContent=t('Showing '+part.length+' of '+shown.length+' skills','共 '+shown.length+' 项，显示 '+part.length+' 项');
  $('more').hidden=shown.length<=previewSize;
  $('more').setAttribute('aria-expanded',String(expanded));
  $('more').textContent=expanded?t('Show fewer ↑','收起 ↑'):t('View all '+shown.length+' skills ↓','查看全部 '+shown.length+' 项 ↓');
}
function stack(values,total){
  return '<div class="stack" aria-hidden="true">'+values.map((v,i)=>'<span class="tier'+[3,2,1][i]+'" style="width:'+(100*v/total)+'%"></span>').join('')+'</div>';
}
async function writeData(route,payload){
  if(writing)throw Error('Busy');
  writing=true;syncStatus();
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
  try{
    const res=await fetch(endpoint+'/'+route,{signal:ctrl.signal,method:'POST',credentials:'omit',
      headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(payload),cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'});
    if(!res.ok)throw Object.assign(Error('service'),{status:res.status});
    const result=await res.json();
    if(result.ok!==true)throw Error('Unconfirmed');
    if(route!=='status'){refreshCharts();contributions.refresh(true);}
    return result;
  }finally{clearTimeout(timer);writing=false;syncStatus();}
}
$('refresh').onclick=()=>{refreshCharts();contributions.refresh(true);};
$('period').onclick=e=>{
  const n=Number(e.target.closest('button')?.dataset.days);
  if(n===7||n===30)loadOverview(n);
};
$('by-field').onclick=e=>{
  const b=e.target.closest('button[data-field]');
  if(b)viewStats(b.dataset.field);
};
const refreshWhenVisible=()=>{if(!document.hidden&&!writing&&!fetching&&!loadingOverview)refreshCharts();};
document.addEventListener('visibilitychange',refreshWhenVisible);
window.addEventListener('online',refreshWhenVisible);
window.addEventListener('pageshow',e=>{if(e.persisted)refreshWhenVisible();});
setInterval(refreshWhenVisible,15000);
const sheet=$('sheet'), body=$('content');
function openSheet(title,html){
  $('sheet-title').textContent=title;
  body.innerHTML=html;
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;
  document.querySelector('.close').focus({preventScroll:true});
}
function viewStats(field,key=''){
  sheet.close();
  $('stats-field').value=field;
  statsOptions();
  $('stats-skill').value=key;
  stats();
  $('practice').scrollIntoView({block:'center'});
}
function detail(s){
  openSheet(local(s.title),badge(s)+'<p>'+safe(local(s.summary))+'</p><div class="callout">'+safe(local(s.question))+'</div>'+
    '<div class="buttons"><button class="primary" id="record">'+t('Report this skill','记录这项技能')+'</button><button class="secondary" id="see">'+t('View statistics','查看统计')+'</button></div>');
  $('record').onclick=()=>contribute(s.key);
  $('see').onclick=()=>viewStats(s.field,s.key);
}
document.querySelector('.close').onclick=()=>sheet.close();
sheet.addEventListener('close',()=>{if(!sheet.open)body.replaceChildren();});
$('lang').onclick=()=>{
  zh=!zh;
  try {localStorage.setItem('hsrl-lang',t('en','zh'));}catch{}
  const url=new URL(location.href);
  url.searchParams.set('lang',t('en','zh'));
  history.replaceState(null,'',url);
  render();
};
$('query').oninput=$('field').onchange=()=>{expanded=collection;catalogue();};
function setCollection(enabled){
  collection=enabled;
  const url=new URL(location.href);
  if(enabled)url.searchParams.set('collection','100');
  else url.searchParams.delete('collection');
  if(url.searchParams.has('skill')){
    url.searchParams.delete('skill');
    url.searchParams.delete('field');
    $('field').value=$('query').value='';
  }
  url.hash='registry';
  history.replaceState(null,'',url);
}
$('levels').onclick=e=>{
  if(e.target.closest('#hundred')){
    setCollection(!collection);
    filter=-1;expanded=collection;
    catalogue();return;
  }
  const b=e.target.closest('[data-tier]');
  if(b){
    filter=Number(b.dataset.tier);
    if(filter===-1&&collection)setCollection(false);
    expanded=collection;catalogue();
  }
};
$('more').onclick=()=>{
  expanded=!expanded;
  catalogue();
  if(!expanded)$('registry').scrollIntoView();
  else $('catalogue').querySelectorAll('[data-key]')[previewSize]?.focus({preventScroll:true});
};
$('catalogue').onclick=e=>{
  if(e.target.closest('[data-status]'))return $('check-status').click();
  if(e.target.closest('[data-clear]')){
    filter=-1;expanded=false;
    if(collection)setCollection(false);
    $('field').value=$('query').value='';
    catalogue();$('query').focus();
  }
  const b=e.target.closest('[data-key]');
  if(b)detail(skills.find(s=>s.key===b.dataset.key));
};
$('stats-field').onchange=()=>{statsOptions();stats();};
$('stats-skill').onchange=stats;
const contributions=createContributions();
render(true);
if(location.hash==='#statistics'&&params.has('skill')){
  window.addEventListener('load',()=>{if($('stats-skill').value)$('practice').scrollIntoView({block:'center',behavior:'instant'});},{once:true});
}
// Only owner-approved names are added. All percentages remain server-rendered.
let loadingCatalogue, knownCatalogue='';
async function syncCatalogue(){
  if(loadingCatalogue)return loadingCatalogue;
  loadingCatalogue=(async()=>{
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8500);
    try{
      const r=await fetch(endpoint+'/catalogue',{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:ctrl.signal});
      if(!r.ok)throw Error('Unavailable');
      const next=await r.json(), signature=JSON.stringify(next);
      if(signature===knownCatalogue)return;
      const valid=(row,prefix)=>typeof row?.key==='string'&&row.key.startsWith(prefix+'-')&&
        /^[fs]-[a-f0-9-]{36}$/.test(row.key)&&typeof row.en==='string'&&typeof row.zh==='string';
      if(!next.fields.every(f=>valid(f,'f'))||!next.skills.every(s=>valid(s,'s')))throw Error('Unknown label');
      const init=!knownCatalogue;
      knownCatalogue=signature;
      if(!next.fields.length&&!next.skills.length)return;
      for(const f of next.fields)fields[f.key]=[f.en,f.zh];
      const added=next.skills.filter(s=>Object.hasOwn(fields,s.field)).map(s=>({
        key:s.key,field:s.field,tier:0,community:true,title:[s.en,s.zh],
        summary:['A skill proposed by a contributor and reviewed for the registry.','由参与者提议，经审核收录。'],
        question:['Think of the last five times you did this task. Who went first each time?','回想最近五次完成这项任务的经历，每次是谁先动手？']
      }));
      skills=[...guide.slice(0,3),...added,...guide.slice(3)];
      const linked=init&&(added.some(s=>s.key===params.get('skill'))||next.fields.some(f=>f.key===params.get('field')));
      render(linked);
      if($('report'))proposalOptions($('report'));
    }catch{
      // Keep the last valid catalogue (or the bundled guide) when offline.
      knownCatalogue='';
    }finally{clearTimeout(timer);}
  })();
  try{await loadingCatalogue;}finally{loadingCatalogue=null;}
}
syncCatalogue();
setInterval(()=>{if(!document.hidden&&!writing)syncCatalogue();},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncCatalogue();});
window.addEventListener('online',syncCatalogue);
