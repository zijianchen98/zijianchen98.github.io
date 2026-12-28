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
  interpret:['Priorities are proposals, not risk estimates.','保护等级是项目倡议，不代表风险测算结果。'],short:['Submit','投稿'],skip:['Skip to the registry','跳到技能名录'],registry:['Registry','技能名录'],stats:['Statistics','公开统计'],
  method:['Methodology','统计方法'],add:['Submit a skill','提交记录'],kicker:['An open research project','人类技能濒危名录 · 开放研究项目'],
  intro:['Who writes the first draft, traces the bug, or forms the hypothesis? Help document the skills we still practice in the age of AI.','当 AI 开始替我们写第一稿、查找错误、提出假设，我们还会亲手练习哪些技能？一起为三十年后的人留下一份记录。'],
  explore:['Explore skills','浏览名录'],how:['How it works','了解方法'],section:['Skill registry','技能名录'],
  openStats:['Open statistics','公开统计'],csv:['Download CSV ↓','下载 CSV ↓'],
  statsIntro:['Who went first in the last ten attempts? Each reviewed report covers ten occasions on which one person performed the same task.','最近十次，谁先动手？每条审核通过的记录代表一个人最近十次完成同一项任务的经历。'],
  home:['← Zijian Chen','← 返回个人主页'],json:['Reviewed data · JSON ↓','审核数据 · JSON ↓'],
  issues:['Submissions ↗','查看公开投稿 ↗'],back:['Back to top ↑','回到顶部 ↑']
};
const counts = ['first','assisted','delegated'];
const headings = [['Human first','人先做'],['AI first, checked','AI 先做，独立核对'],['AI first, unchecked','AI 先做，未独立核对']];
let records = null, failed = false, filter = -1, expanded = false;
let skills = guide.slice();
const rowCount = n=>t(n+' '+(n===1?'report':'reports'),n+' 条记录');
function options(el,choices,placeholder){
  const old = el.value;
  el.replaceChildren(new Option(placeholder,''), ...choices.map(([value,label])=>new Option(label,value)));
  if ([...el.options].some(o=>o.value===old)) el.value=old;
}
function fieldOptions(el,title){
  options(el,Object.entries(fields).map(([value,name])=>[value,local(name)]),title);
}
function render(){
  document.documentElement.lang = t('en','zh-CN');
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=local(copy[el.dataset.t]));
  $('lang').textContent=t('中文','EN');
  $('lang').setAttribute('aria-label',t('切换到中文','Switch to English'));
  document.querySelector('nav').setAttribute('aria-label',t('Project','项目导航'));
  document.querySelector('.close').setAttribute('aria-label',t('Close','关闭'));
  $('query').placeholder=t('Search skills','搜索技能');
  $('query').setAttribute('aria-label',$('query').placeholder);
  $('field').setAttribute('aria-label',t('Filter by field','按领域筛选'));
  $('stats-field').setAttribute('aria-label',t('Filter statistics by field','按领域查看统计'));
  $('stats-skill').setAttribute('aria-label',t('Filter statistics by skill','按技能查看统计'));
  for(const id of ['field','stats-field']) fieldOptions($(id),t('All fields','所有领域'));
  $('principles').innerHTML=methods.map(([q,a])=>'<details><summary>'+local(q)+'</summary><p>'+local(a)+'</p></details>').join('');
  $('total').textContent=skills.length;
  const tiers=[-1,1,2,3];
  if (skills.some(s=>s.tier===0)) tiers.push(0);
  $('levels').innerHTML=tiers.map(n=>'<button type="button" data-tier="'+n+'" class="'+(n<0?'':'dot tier'+n)+'">'+(n===-1?t('All skills','全部'):local(priorities[n]))+'</button>').join('');
  catalogue();
  statsOptions();
}
function badge(s){
  return '<span class="tag dot tier'+s.tier+'">'+local(priorities[s.tier])+'</span>';
}
function filtered(key){
  return records?.filter(r=>r.key===key) || [];
}
function catalogue(){
  for(const b of $('levels').children) b.setAttribute('aria-pressed', Number(b.dataset.tier)===filter);
  const q=$('query').value.trim().toLowerCase();
  const field=$('field').value;
  const shown=skills.filter(s=>(!field || s.field===field) && (filter<0 || s.tier===filter)
     && [...s.title,...s.summary,...fields[s.field],s.key].join(' ').toLowerCase().includes(q));
  const part=expanded ? shown : shown.slice(0,6);
  $('catalogue').innerHTML=part.map(s=>{
    const count=records ? rowCount(filtered(s.key).length) : t('View details','查看详情');
    const art=s.tier?'<svg class="plate" viewBox="0 0 120 100" aria-hidden="true"><use href="plates.svg#'+s.key+'"/></svg>':'';
    return '<article>'+badge(s)+art+'<div class="field">'+local(fields[s.field])+'</div>'+
      '<h3><button type="button" data-key="'+safe(s.key)+'">'+safe(local(s.title))+'</button></h3>'+
      '<p>'+safe(local(s.summary))+'</p><div class="labelrow"><span>'+count+'</span><span class="arrow" aria-hidden="true">↗</span></div></article>';
  }).join('') || '<div class="empty"><p>'+t('No skills match these filters.','没有匹配的技能。')+'</p><button type="button" class="secondary" data-clear>'+t('Clear filters','重置筛选')+'</button></div>';
  $('summary').textContent=t('Showing '+part.length+' of '+shown.length+' skills','共 '+shown.length+' 项，显示 '+part.length+' 项');
  $('more').hidden=shown.length<=6;
  $('more').textContent=expanded?t('Show fewer ↑','收起 ↑'):t('View all '+shown.length+' skills ↓','查看全部 '+shown.length+' 项 ↓');
}
function statsOptions(){
  options($('stats-skill'),skills.filter(s=>!$('stats-field').value||s.field===$('stats-field').value)
    .map(s=>[s.key,local(s.title)]),t('All skills','全部技能'));
  stats();
}
function selection(){
  return records.filter(r=>(!$('stats-field').value||r.field===$('stats-field').value)
    && (!$('stats-skill').value||r.key===$('stats-skill').value));
}
function stack(values){
  const n=values.reduce((a,b)=>a+b,0)||1;
  return '<div class="stack" aria-hidden="true">'+values.map((v,i)=>'<span class="tier'+[3,2,1][i]+'" style="width:'+(100*v/n)+'%"></span>').join('')+'</div>';
}
function graph(rows){
  const vals = counts.map(prop=>rows.reduce((n,r)=>n+r[prop],0));
  return stack(vals)+'<div class="legend">'+vals.map((v,i)=>'<div><span class="dot tier'+[3,2,1][i]+'">'+local(headings[i])+'</span><b>'+
    (100*v/(rows.length*10)).toFixed(1)+'%</b><span>'+t(v+' of '+rows.length*10,v+' / '+rows.length*10+' 次')+'</span></div>').join('')+'</div>';
}
function stats(){
  $('csv').disabled=!records;
  $('caveat').textContent='';
  if(!records){
    $('numbers').innerHTML=failed?'<div class="empty"><p>'+t('The data could not be loaded.','数据加载失败。')+'</p><button class="secondary" data-retry>'+t('Try again','重新加载')+'</button></div>':t('Loading reviewed reports…','正在读取审核记录…');
    return;
  }
  const rows=selection(), n=rows.length;
  const metrics=[[n,t('Reviewed reports','已审核记录')],[new Set(rows.map(r=>r.key)).size,t('Skills reported','有记录的技能')],[10*n,t('Task attempts','任务次数')]];
  $('numbers').innerHTML='<div class="numerals">'+metrics.map(([v,k])=>'<div><strong>'+v+'</strong><span>'+k+'</span></div>').join('')+'</div>'+
   (n ? graph(rows) : '<div class="empty"><p>'+t('No reviewed reports here yet. Share the last ten times you used a skill.','此范围内还没有已审核记录。可以从你最近十次做同一件事的经历开始。')+'</p><button class="secondary" data-contribute>'+t('Contribute an observation','贡献第一条观察')+'</button></div>');
  const date=n?rows.map(r=>r.date).sort().at(-1):'';
  $('caveat').textContent=(n ? t('Latest report '+date+'. ','最新记录 '+date+'。'):'')+
    (n>0 && n<10?t('Small sample. ','样本较少。'):'')+
    t('Voluntary self-reports describe these attempts only. They cannot establish skill loss or represent a profession. CSV follows the filters.','自愿填报只描述这些经历，无法据此推断技能退化或代表整个职业。CSV 按当前范围导出。');
}
const columns=['id','key','skill','field',...counts,'date'];
function download(){
  if(!records)return;
  const lines=selection().map(r=>columns.map(c=>{
    let s=String(r[c]);
    if(/^\s*[=+@-]/.test(s)) s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }).join(','));
  const csv='\uFEFF'+[columns.join(','),...lines].join('\r\n')+'\r\n';
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  a.download='human-skills-red-list.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
async function loadReports(){
  failed=false;
  stats();
  try{
    const response=await fetch('reports.json',{cache:'no-cache'});
    if(!response.ok)throw Error('Could not load data');
    const data=await response.json(), ids=new Set(), known=new Map(guide.map(s=>[s.key,s]));
    if(!Array.isArray(data))throw Error('Invalid data');
    for(const r of data){
      if(!r||Object.keys(r).length!==columns.length||!columns.every(c=>Object.hasOwn(r,c))||
        !Number.isSafeInteger(r.id)||r.id<1||ids.has(r.id)||typeof r.key!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.key)||
        typeof r.skill!=='string'||!r.skill.trim()||!Object.hasOwn(fields,r.field)||!/^\d{4}-\d\d-\d\d$/.test(r.date)||
        !counts.every(k=>Number.isInteger(r[k])&&r[k]>=0)||r.first+r.assisted+r.delegated!==10)throw Error('Invalid record');
      ids.add(r.id);
      if(known.has(r.key)){
        if(known.get(r.key).field!==r.field)throw Error('Field mismatch');
      }else known.set(r.key,{key:r.key,field:r.field,tier:0,title:[r.skill,r.skill],
        summary:['Contributed by the community. Protection priority pending review.','由社区提交，保护等级待议。'],
        question:['In your last ten attempts, who made the first judgment?','最近十次做这件事，谁先做出判断？']});
    }
    records=data;
    skills=[...known.values()];
  }catch{failed=true;records=null;}
  $('total').textContent=skills.length;
  if(skills.length>guide.length)render();
  else statsOptions();
  catalogue();
}
const sheet=$('sheet'), body=$('content');
function openSheet(title,html){
  $('sheet-title').textContent=title;
  body.innerHTML=html;
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;
  document.querySelector('.close').focus({preventScroll:true});
}
function detail(s){
  const rows=filtered(s.key);
  openSheet(local(s.title),badge(s)+'<p>'+safe(local(s.summary))+'</p><div class="callout">'+safe(local(s.question))+'</div>'+
    (rows.length?'<p>'+rowCount(rows.length)+'</p>'+graph(rows):'')+
    '<div class="buttons"><button class="primary" id="record">'+t('Report this skill','记录这项技能')+'</button><button class="secondary" id="see">'+t('View statistics','查看统计')+'</button></div>');
  $('record').onclick=()=>contribute(s.key);
  $('see').onclick=()=>{
    sheet.close();
    $('stats-field').value=s.field;
    statsOptions();
    $('stats-skill').value=s.key;
    stats();
    $('statistics').scrollIntoView();
  };
}
document.querySelector('.close').onclick=()=>sheet.close();
sheet.addEventListener('close',()=>{body.replaceChildren();});
$('lang').onclick=()=>{
  zh=!zh;
  try {localStorage.setItem('hsrl-lang',t('en','zh'));}catch{}
  const url=new URL(location.href);
  url.searchParams.set('lang',t('en','zh'));
  history.replaceState(null,'',url);
  render();
};
$('query').oninput=$('field').onchange=()=>{expanded=false;catalogue();};
$('levels').onclick=e=>{
  const b=e.target.closest('[data-tier]');
  if(b){filter=Number(b.dataset.tier);expanded=false;catalogue();}
};
$('more').onclick=()=>{
  expanded=!expanded;
  catalogue();
  if(!expanded)$('registry').scrollIntoView();
  else $('catalogue').querySelectorAll('[data-key]')[6]?.focus({preventScroll:true});
};
$('catalogue').onclick=e=>{
  if(e.target.closest('[data-clear]')){
    filter=-1;expanded=false;
    $('field').value=$('query').value='';
    catalogue();$('query').focus();
  }
  const b=e.target.closest('[data-key]');
  if(b)detail(skills.find(s=>s.key===b.dataset.key));
};
$('stats-field').onchange=statsOptions;
$('stats-skill').onchange=stats;
$('csv').onclick=download;
$('numbers').onclick=e=>{
  if(e.target.closest('[data-retry]'))loadReports();
  if(e.target.closest('[data-contribute]'))contribute($('stats-skill').value,$('stats-field').value);
};
render();
loadReports();
