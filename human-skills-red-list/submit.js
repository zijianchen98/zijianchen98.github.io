'use strict';
function proposalOptions(form){
  const f=form.elements;
  options(f.skill,[['new',t('+ Propose a new skill','＋ 提议新技能')],...skills.map(s=>[s.key,local(s.title)])],t('Select a skill','选择技能'));
  options(f.field,[...Object.entries(fields).map(([key,title])=>[key,local(title)]),['new',t('+ Propose a new field','＋ 提议新领域')]],t('Select a field','选择领域'));
}
const attemptTotal=5;
function countPicker(){
  const descriptions=[
    ['I tried first, even if I used AI later.','我先尝试，包括全程没用 AI。'],
    ['AI went first. I independently checked its reasoning or evidence.','AI 先做，我独立核查了推理或证据。'],
    ['AI went first. I used its work without checking it myself.','AI 先做，我未独立核查就采用了。']
  ];
  const rows=counts.map((key,i)=>{
    const options=Array.from({length:attemptTotal+1},(_,n)=>
      '<label><input type="radio" required name="'+key+'" value="'+n+'"><span>'+n+'</span></label>').join('');
    return '<fieldset class="count-row tier'+[3,2,1][i]+'"><legend><span class="dot">'+local(descriptions[i])+'</span>'+
      '<span class="count-auto" hidden>'+t('Auto','自动补齐')+'</span></legend>'+
      '<div class="count-options">'+options+'</div></fieldset>';
  });
  return '<section id="attempts" aria-labelledby="attempts-title">'+
    '<div class="count-head"><h3 id="attempts-title">'+t('Your last five attempts','最近五次的分布')+'</h3>'+
    '<button type="button" id="clear-counts">'+t('Reset counts','重选次数')+'</button></div>'+
    '<div id="check" role="status" aria-atomic="true"></div>'+
    '<div id="progress" aria-hidden="true"></div>'+rows.join('')+'</section>';
}
function setupCounts(form){
  const rows=Array.from(form.querySelectorAll('.count-row'));
  const button=form.querySelector('[type=submit]');
  const reset=$('clear-counts');
  // Keep up to two explicit choices. Editing the calculated row keeps the
  // first choice and moves the remainder to the other row.
  const picked=new Map();
  const values=()=>counts.map(key=>{
    const value=form.elements[key].value;
    return value===''?null:Number(value);
  });
  function valid(){
    const v=values();
    return v.every(n=>Number.isInteger(n)&&n>=0&&n<=attemptTotal)&&
      v.reduce((sum,n)=>sum+n,0)===attemptTotal;
  }
  function render(){
    const [[anchor,amount]=[],other]=picked;
    // Changing the first choice may invalidate the second. Ask for it again
    // if the two choices would exceed the total.
    if(other&&amount+other[1]>attemptTotal)picked.delete(other[0]);
    const remaining=attemptTotal-Array.from(picked.values()).reduce((sum,n)=>sum+n,0);
    const complete=picked.size===2||remaining===0;
    rows.forEach((row,i)=>{
      const auto=complete&&!picked.has(i);
      const value=auto?remaining:picked.get(i);
      const max=i===anchor||anchor===undefined?attemptTotal:attemptTotal-amount;
      for(const input of row.querySelectorAll('input')){
        input.disabled=Number(input.value)>max;
        input.checked=Number(input.value)===value;
      }
      row.querySelector('.count-auto').hidden=!auto;
    });
    const v=values();
    $('check').textContent=complete?
      t('All 5 counted','合计 5 次')+' · '+v.join(' + '):
      picked.size?t(remaining+' left. Pick one more row.', '还剩 '+remaining+' 次，再选一项即可。'):
      t('Pick two rows. We’ll fill in the rest.','选两项，剩下一项自动补齐。');
    $('progress').innerHTML=stack(v.map(n=>n??0),attemptTotal);
    button.disabled=!valid();
    reset.disabled=picked.size===0;
  }
  rows.forEach((row,i)=>{
    row.addEventListener('change',e=>{
      if(!picked.has(i)&&picked.size===2)picked.delete(Array.from(picked.keys())[1]);
      picked.set(i,Number(e.target.value));
      render();
    });
  });
  reset.onclick=()=>{picked.clear();render();};
  render();
  return {valid,values};
}
function contribute(initial='',field=''){
  openSheet(local(copy.add),'<form id="report">'+
    '<p>'+t('Think of the last five times you did the same task. If the skill is missing, you can propose it here.','选一项具体任务，回想最近五次是怎么做的。名录里没有的技能也可以提议新增。')+'</p>'+
    '<label>'+t('Skill','技能')+'<select name="skill" required></select></label>'+
    '<label id="custom-label" hidden>'+t('Name the task in 2–70 characters','用 2–70 个字符描述任务')+'<input type="text" name="custom" minlength="2" maxlength="70" placeholder="'+t('e.g. Identifying a bird by its call','例如：听鸟鸣辨认鸟类')+'"></label>'+
    '<label>'+t('Field','领域')+'<select required name="field"></select></label>'+
    '<label id="new-field-label" hidden>'+t('Proposed field (up to 40 characters)','建议的领域名称（最多 40 个字符）')+'<input type="text" name="proposedField" maxlength="40" autocomplete="off" placeholder="'+t('e.g. Outdoor skills','例如：户外技能')+'"></label>'+
    '<p id="prompt" class="note" aria-live="polite"></p>'+
    countPicker()+
    '<p class="note">'+t('No account needed. Report each set only once. Leave out private details. Proposed names are reviewed before listing.','无需登录，每组经历请只提交一次。请勿填写个人信息，新增技能名称审核后才会公开。')+'</p>'+
    '<label class="consent"><input name="consent" type="checkbox" required><span>'+
    t('I agree to include my report in the public charts and to show its approved field and skill anonymously. If mine is the only report in a group, the chart can reveal my breakdown.','我同意将记录计入公开图表，并匿名展示审核后的领域和技能名称。若某组只有一份记录，图表会反映该份记录的分布。')+'</span></label>'+
    '<p class="error" role="alert" id="form-error"></p><button class="primary" type="submit">'+t('Submit report','确认提交')+'</button></form>');
  const form=$('report'), f=form.elements;
  proposalOptions(form);
  function selectField(){
    const custom=f.skill.value==='new', proposing=custom&&f.field.value==='new';
    $('new-field-label').hidden=!proposing;
    f.proposedField.required=proposing;
    f.proposedField.disabled=!proposing;
    f.proposedField.setCustomValidity('');
    if(!custom)return;
    $('prompt').textContent=proposing?t('Your report will count toward Other during review. Only the project owner can add a new field.','审核期间，五次经历暂计入「其他」。新领域由项目发起人审核后添加。'):
      t('Choose “Propose a new field” if none fits. Your counts appear in the field chart while the skill is under review.','没有合适的领域？可选择「提议新领域」。技能审核期间，次数先计入所选领域。');
  }
  f.field.onchange=selectField;
  f.skill.value=initial;
  f.field.value=field;
  function choose(){
    const s=skills.find(s=>s.key===f.skill.value);
    const custom=f.skill.value==='new';
    $('custom-label').hidden=!custom;
    f.custom.required=custom;
    f.custom.disabled=!custom;
    f.field.disabled=!custom;
    f.field.value=s?.field||field;
    $('prompt').textContent=s?local(s.question):'';
    selectField();
    if(custom)f.custom.focus();
  }
  f.skill.onchange=choose;
  choose();
  const picker=setupCounts(form);
  form.oninput=()=>{
    f.custom.setCustomValidity('');
    f.proposedField.setCustomValidity('');
  };
  const button=form.querySelector('[type=submit]');
  const submitCaption=t('Submit report','确认提交');
  let receipt=crypto.randomUUID();
  let sending=false;
  form.onsubmit=async e=>{
    e.preventDefault();
    if(sending||!picker.valid()||!form.reportValidity())return;
    const skill=f.skill.value, proposing=skill==='new'&&f.field.value==='new';
    const field=proposing?'other':f.field.value;
    const [first,assisted,delegated]=picker.values();
    const payload={key:skill,field,first,assisted,delegated,consent:f.consent.checked};
    if(skill==='new'){
      payload.custom=f.custom.value.trim().normalize('NFC');
      if([...payload.custom].length<2||/[\p{Cc}\p{Cf}<>@]|https?:|www\.|\d{7}/iu.test(payload.custom)){
        f.custom.setCustomValidity(t('Use a short task name without links or personal details.','请填写简短的任务名称，不要包含链接或个人信息。'));
        f.custom.reportValidity();
        return;
      }
    }
    if(proposing){
      const name=f.proposedField.value.trim().normalize('NFC');
      if(!name||[...name].length>40||/[\p{Cc}\p{Cf}<>@]|https?:|www\.|\d{7}/iu.test(name)){
        f.proposedField.setCustomValidity(t('Use a short field name without links or personal details.','请填写简短的领域名称，不要包含链接或个人信息。'));
        f.proposedField.reportValidity();
        return;
      }
      payload.proposedField=name;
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
  const key=proposed?'':data.key;
  const name=proposed?data.custom:local(skills.find(s=>s.key===key).title);
  openSheet(t('Report counted','已计入统计'),'<div id="saved" role="status"><p>'+
    (proposed?pendingMessage(data.field):t('Your five attempts are included in the chart.','你的五次经历已计入统计图。'))+'</p></div>'+
    '<h3>'+safe(name)+'</h3>'+
    '<p class="note">'+t('Save this code to check status or withdraw your report from the footer. Anyone with the code can do both.','请保存私人撤回码。持码人可在页脚查询收录状态或撤回本条记录。')+'</p>'+
    '<div class="receipt"><code id="code"></code><button type="button" id="copy-code">'+t('Copy','复制')+'</button></div>'+
    '<div class="buttons"><button type="button" class="primary" id="view-stats">'+(proposed?t('View field chart','查看领域统计'):t('View statistics','查看统计'))+'</button><button class="secondary" id="undo">'+t('Withdraw report','撤回本条')+'</button></div>');
  $('code').textContent=receipt;
  $('copy-code').onclick=async e=>{
    const button=e.currentTarget;
    try{await navigator.clipboard.writeText(receipt);button.textContent=t('Copied','已复制');}
    catch{const range=document.createRange();range.selectNodeContents($('code'));const s=window.getSelection();s.removeAllRanges();s.addRange(range);button.textContent=t('Select and copy','请手动复制');}
  };
  $('undo').onclick=()=>withdraw(receipt);
  $('view-stats').onclick=()=>viewStats(data.field,key);
}
function pendingMessage(field){
  const label=safe(local(fields[field]));
  return t('Your report counts toward '+label+'. I review new fields and skills personally and aim to add approved entries within 24 hours of submission. No need to resubmit.',
    '这份记录已计入「'+label+'」。新领域和新技能由我逐一审核，争取在提交后 24 小时内更新通过审核的条目。无需重复提交。');
}
function showListing(data){
  if(data.status==='missing'){
    openSheet(local(copy.status),'<p>'+t('No active report found. Check the code or confirm whether you withdrew the report.','没有找到有效记录，请检查撤回码，或确认是否已撤回。')+'</p><div class="buttons"><button class="secondary" id="retry-status">'+t('Try again','重新查询')+'</button></div>');
    $('retry-status').onclick=()=>receiptForm('status');
    return;
  }
  if(!Object.hasOwn(fields,data.field)){
    openSheet(local(copy.status),'<p>'+t('Refresh the page to load the latest fields.','请刷新页面，加载最新的领域列表。')+'</p>');
    return;
  }
  if(data.status==='unlisted'){
    openSheet(t('Review complete','审核完成'),'<p>'+t('This proposal was not added to the registry. The attempts still count toward '+safe(local(fields[data.field]))+'.','这项提议暂未收录，这份记录仍计入「'+safe(local(fields[data.field]))+'」。')+'</p><div class="buttons"><button class="primary" id="view-stats">'+t('View field chart','查看领域统计')+'</button></div>');
    $('view-stats').onclick=()=>viewStats(data.field);
    return;
  }
  const entry=skills.find(s=>s.key===data.key&&s.field===data.field);
  const listed=data.status==='listed';
  const message=listed?(entry?safe(local(fields[data.field]))+' · '+safe(local(entry.title)):
    t('The registry has been updated. Refresh the page to see the new title.','名录已更新，刷新页面即可查看新名称。')):pendingMessage(data.field);
  openSheet(listed?t('Listed in the registry','已收录'):t('Name pending review','名称待审核'),
    '<p>'+message+'</p><div class="buttons"><button type="button" class="primary" id="view-stats">'+
    (entry?t('View statistics','查看统计'):t('View field chart','查看领域统计'))+'</button>'+
    (entry?'<button type="button" class="secondary" id="view-entry">'+t('View skill','查看技能')+'</button>':'')+'</div>');
  $('view-stats').onclick=()=>viewStats(data.field,entry?.key);
  if(entry)$('view-entry').onclick=()=>detail(entry);
}
function withdraw(code=''){receiptForm('withdraw',code);}
function receiptForm(action,code=''){
  const checking=action==='status';
  const help=checking?t('Enter your private withdrawal code to check whether the skill has been listed. This leaves your report unchanged.','输入提交时保存的私人撤回码，查询技能是否已收录。查询不会撤回记录。'):
    t('Use your private code to remove one report from the totals. This cannot be undone.','输入私人撤回码，从统计中移除对应的一份记录。此操作无法恢复。');
  openSheet(checking?local(copy.status):local(copy.withdraw),'<form id="removal"><p>'+help+'</p>'+
   '<label>'+t('Withdrawal code','撤回码')+'<input required id="receipt" spellcheck="false" autocomplete="off" maxlength="36" pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89aAbB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}"></label>'+
   '<p role="alert" class="error" id="removal-error"></p><button type="submit" class="primary">'+(checking?local(copy.status):t('Confirm withdrawal','确认撤回'))+'</button></form>');
  $('receipt').value=code;
  $('removal').onsubmit=async e=>{
    e.preventDefault();
    if(writing)return;
    const receipt=$('receipt').value.trim().toLowerCase();
    const button=e.currentTarget.querySelector('button');
    button.disabled=true;lockSheet(true);
    try{
      const data=await writeData(action,{receipt});
      if(checking){
        if((data.field&&!Object.hasOwn(fields,data.field))||(data.status==='listed'&&!skills.some(s=>s.key===data.key)))await syncCatalogue();
        return showListing(data);
      }
      openSheet(t('Withdrawal processed','撤回请求已处理'),'<p>'+t('No report with that code remains in the totals.','当前汇总中已没有该撤回码对应的记录。')+'</p>');
    }catch(err){
      $('removal-error').textContent=err.status===429?problem(err):checking?t('Unable to check the status. Please try again.','暂时无法查询，请稍后重试。'):t('Could not confirm withdrawal. Try again with the same code.','暂时无法确认撤回，请使用同一撤回码重试。');
    }finally{button.disabled=false;lockSheet(false);}
  };
}
$('withdraw').onclick=()=>withdraw();
$('check-status').onclick=()=>receiptForm('status');
document.querySelectorAll('[data-add]').forEach(el=>el.onclick=()=>contribute());
function submitLink(){
  if(location.hash==='#status'){
    history.replaceState(null,'',location.pathname+location.search);
    receiptForm('status');
  }else if(location.hash==='#submit'){
    history.replaceState(null,'',location.pathname+location.search);
    contribute();
  }
}
window.addEventListener('hashchange',submitLink);
submitLink();
