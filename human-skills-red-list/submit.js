'use strict';
function contribute(initial='',field=''){
  if(initial.startsWith('unlisted-')){field=initial.slice(9);initial='new';}
  const descriptions=[
    ['I made the first attempt, including without AI.','我先尝试，包括全程没用 AI。'],
    ['AI went first. I independently checked the reasoning or evidence.','AI 先做，我独立核查了推理或证据。'],
    ['AI went first. I accepted or edited its work without an independent check.','AI 先做，我直接采用或润色，未独立核查。']
  ];
  openSheet(local(copy.add),'<form id="report">'+
    '<p>'+t('Choose one task you have done at least ten times. You can also propose a skill missing from the registry.','请选择一件做过至少十次的具体任务，也可以提出名录里还没有的技能。')+'</p>'+
    '<label>'+t('Skill','技能')+'<select name="skill" required></select></label>'+
    '<label id="custom-label" hidden>'+t('Name the task in 2–70 characters','用 2–70 个字符描述任务')+'<input type="text" name="custom" minlength="2" maxlength="70" placeholder="'+t('e.g. Planning a route without GPS','例如：不用导航规划路线')+'"></label>'+
    '<label>'+t('Field','领域')+'<select required name="field"></select></label><p id="prompt" class="note"></p>'+
    '<fieldset><legend>'+t('Your last ten attempts','最近十次的分布')+'</legend>'+
    counts.map((k,i)=>'<label>'+local(descriptions[i])+'<input required name="'+k+'" type="number" inputmode="numeric" min="0" max="10" step="1" placeholder="0"></label>').join('')+
    '<div id="progress"></div><div id="check" role="status"></div></fieldset>'+
    '<p class="note">'+t('No account needed. Report each set only once. Leave out private details. Proposed names are reviewed before listing.','无需登录，每组经历请只提交一次。请勿填写个人信息，新增技能名称审核后才会公开。')+'</p>'+
    '<label class="consent"><input name="consent" type="checkbox" required><span>'+
    t('I agree to include my counts in public totals. A group with one report reveals those counts.','我同意将次数计入公开汇总。若某组只有一份记录，汇总就会显示该份记录的次数。')+'</span></label>'+
    '<p class="error" role="alert" id="form-error"></p><button class="primary" type="submit">'+t('Submit report','确认提交')+'</button></form>');
  const form=$('report'), f=form.elements;
  options(f.skill,[['new',t('+ Propose a new skill','＋ 提议新技能')],...skills.map(s=>[s.key,local(s.title)])],t('Select a skill','选择技能'));
  fieldOptions(f.field,t('Select a field','选择领域'));
  f.skill.value=initial;
  f.field.value=field;
  function choose(){
    const s=skills.find(s=>s.key===f.skill.value);
    const custom=f.skill.value==='new';
    $('custom-label').hidden=!custom;
    f.custom.required=custom;
    f.custom.disabled=!custom;
    f.field.disabled=Boolean(s);
    f.field.value=s?.field||field;
    $('prompt').textContent=s?local(s.question):'';
    if(custom)f.custom.focus();
  }
  f.skill.onchange=choose;
  choose();
  function check(){
    const values=counts.map(k=>f[k].valueAsNumber);
    const entered=values.every(Number.isInteger);
    const ok=entered && values.every(n=>n>=0&&n<=10);
    const sum=values.reduce((n,v)=>n+(Number.isFinite(v)?v:0),0);
    const valid=ok && sum===10;
    $('check').textContent=valid?t('10 of 10 accounted for','合计 10 次，已填完整'):
      (entered?t('Total '+sum+'. The three counts must add up to 10.','合计 '+sum+' 次。三项之和必须等于 10。'):
        t('Enter all three counts, including zeros.','请填满三项，没有发生的填 0。'));
    $('check').className=entered&&!valid?'error':'';
    $('progress').innerHTML=ok&&sum?stack(values):'';
    form.querySelector('[type=submit]').disabled=!valid;
    return valid;
  }
  form.oninput=()=>{
    f.custom.setCustomValidity('');
    check();
  };
  check();
const button=form.querySelector('[type=submit]');
  const submitCaption=t('Submit report','确认提交');
  let receipt=crypto.randomUUID();
  let sending=false;
  form.onsubmit=async e=>{
    e.preventDefault();
    if(sending||!check()||!form.reportValidity())return;
    const skill=f.skill.value, field=f.field.value;
    const payload={key:skill,field,first:f.first.valueAsNumber,assisted:f.assisted.valueAsNumber,delegated:f.delegated.valueAsNumber,consent:f.consent.checked};
    if(skill==='new'){
      payload.custom=f.custom.value.trim().normalize('NFC');
      if([...payload.custom].length<2||/[\p{Cc}\p{Cf}<>@]|https?:|www\.|\d{7}/iu.test(payload.custom)){
        f.custom.setCustomValidity(t('Use a short task name without links or personal details.','请填写简短的任务名称，不要包含链接或个人信息。'));
        f.custom.reportValidity();
        return;
      }
    }
    sending=true;
    const message=$('form-error');
    message.textContent='';
    const controls=[...form.elements].filter(el=>!el.disabled);
    controls.forEach(el=>el.disabled=true);
    button.textContent=t('Submitting…','正在提交…');
    lockSheet(true);
    try{
      // A failed response can mean the write succeeded. Reuse the random code
      // for that payload across reloads. No task names or counts in storage.
      const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)));
      const cache='hsrl-pending-'+Array.from(new Uint8Array(raw),v=>v.toString(16).padStart(2,'0')).join('');
      try{
        const prior=sessionStorage.getItem(cache);
        if(prior&&/^[0-9a-f-]{36}$/.test(prior))receipt=prior;
        sessionStorage.setItem(cache,receipt);
      }catch{}
      await writeData('reports',{...payload,receipt});
      try{sessionStorage.removeItem(cache);}catch{}
      confirmation(payload,receipt);
    }catch(err){
      if(err.status===409){
        message.textContent=t('This code is already tied to different counts. Withdraw the previous record before correcting it.','这张回执已对应另一组次数。请先撤回旧记录，再重新填写。');
      }else message.textContent=problem(err);
      if(!err.status||err.status>=500||err.status===409){
        const code=document.createElement('code');
        code.textContent=receipt;
        message.append(document.createElement('br'),t('Private withdrawal code if needed: ','如需撤回，请保存私人撤回码 '),code);
      }
      controls.forEach(el=>el.disabled=false);
      button.textContent=submitCaption;
      message.scrollIntoView({block:'nearest'});
    }finally{
      sending=false;
      lockSheet(false);
    }
  };
}
function lockSheet(lock){
  sheet.querySelector('.close').disabled=lock;
  sheet.oncancel=lock?e=>e.preventDefault():null;
}
function problem(err){
  if(err.status===429)return t('Too many submissions. Wait ten minutes before trying again.','提交过于频繁，请十分钟后重试。');
  if(err.status===400)return t('Check the skill name, counts and consent.','请检查技能名称、次数及授权。');
  return t('Could not confirm. Retry the same counts here to avoid a duplicate.','暂时无法确认结果。请在这里用相同次数重试，系统会自动去重。');
}
function confirmation(data,receipt){
  const proposed=data.key==='new';
  const key=proposed?'unlisted-'+data.field:data.key;
  const rows=filtered(key), n=totalReports(rows);
  const name=proposed?t('Proposed skills · ','新增待审 · ')+local(fields[data.field]):local(skills.find(s=>s.key===key).title);
  openSheet(t('Report counted','已计入统计'),'<div id="saved" role="status"><p>'+
    t('Your ten attempts are included below.','下方汇总已包含你的十次经历。')+
    (proposed?t(' Your suggested title stays private until reviewed.',' 新技能按领域汇总，名称审核后才公开。'):'')+'</p></div>'+
    '<h3>'+safe(name)+'</h3><p>'+rowCount(n)+'</p>'+graph(rows)+
    '<p class="note">'+t('Save this private withdrawal code. Anyone with the code can remove this report.','请保存私人撤回码，持有此码的人可以撤回本条记录。')+'</p>'+
    '<div class="receipt"><code id="code"></code><button type="button" id="copy-code">'+t('Copy','复制')+'</button></div>'+
    '<div class="buttons"><button type="button" class="primary" id="view-stats">'+t('View statistics','查看统计')+'</button><button class="secondary" id="undo">'+t('Withdraw report','撤回本条')+'</button></div>');
  $('code').textContent=receipt;
  $('copy-code').onclick=async e=>{
    const button=e.currentTarget;
    try{await navigator.clipboard.writeText(receipt);button.textContent=t('Copied','已复制');}
    catch{const range=document.createRange();range.selectNodeContents($('code'));const s=window.getSelection();s.removeAllRanges();s.addRange(range);button.textContent=t('Select and copy','请手动复制');}
  };
  $('undo').onclick=()=>withdraw(receipt);
  $('view-stats').onclick=()=>{
    sheet.close();
    $('stats-field').value=data.field;
    statsOptions();
    $('stats-skill').value=key;
    stats();
    $('statistics').scrollIntoView();
  };
}
function withdraw(code=''){
  openSheet(t('Withdraw a report','撤回记录'),'<form id="removal"><p>'+t('Use your private code to remove one report from the totals. This cannot be undone.','输入私人撤回码，从统计中移除对应的一份记录。此操作无法恢复。')+'</p>'+
   '<label>'+t('Withdrawal code','撤回码')+'<input required id="receipt" spellcheck="false" autocomplete="off" maxlength="36" pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89aAbB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}"></label>'+
   '<p role="alert" class="error" id="removal-error"></p><button type="submit" class="primary">'+t('Confirm withdrawal','确认撤回')+'</button></form>');
  $('receipt').value=code;
  $('removal').onsubmit=async e=>{
    e.preventDefault();
    if(writing)return;
    const receipt=$('receipt').value.trim().toLowerCase();
    const button=e.currentTarget.querySelector('button');
    button.disabled=true;lockSheet(true);
    try{
      await writeData('withdraw',{receipt});
      openSheet(t('Withdrawal processed','撤回请求已处理'),'<p>'+t('No report with that code remains in the totals.','当前汇总中已没有该撤回码对应的记录。')+'</p>');
    }catch(err){
      $('removal-error').textContent=err.status===429?problem(err):t('Could not confirm withdrawal. Try again with the same code.','暂时无法确认撤回，请使用同一撤回码重试。');
    }finally{button.disabled=false;lockSheet(false);}
  };
}
$('withdraw').onclick=()=>withdraw();
document.querySelectorAll('[data-add]').forEach(el=>el.onclick=()=>contribute());
function submitLink(){
  if(location.hash==='#submit'){
    history.replaceState(null,'',location.pathname+location.search);
    contribute();
  }
}
window.addEventListener('hashchange',submitLink);
submitLink();
