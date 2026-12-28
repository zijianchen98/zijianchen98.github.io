'use strict';
// No data is sent by this form. Only the explicit GitHub link leaves this site.
const issueBase='https://github.com/zijianchen98/zijianchen98.github.io/issues/new';
function contribute(initial='',field=''){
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
    '<label id="note-label">'+t('Context (optional, up to 300 characters)','情境说明（选填，最多 300 字符）')+'<textarea name="note" maxlength="300" rows="2"></textarea></label>'+
    '<p class="note">'+t('Leave out private details. A GitHub account is required to submit. Please report each set of ten only once.','请勿提供个人信息、患者信息或机密内容。提交需要 GitHub 账号，同一组十次经历请只提交一次。')+'</p>'+
    '<label class="consent"><input name="consent" type="checkbox" required><span>'+
    t('I agree to post this publicly under my GitHub account and include the reviewed counts and issue number in open data.','我同意用自己的 GitHub 账号公开投稿，并将审核后的次数和 Issue 编号纳入开放数据。')+'</span></label>'+
    '<button class="primary" type="submit">'+t('Preview submission →','预览投稿 →')+'</button></form><div id="preview" hidden></div>');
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
    $('note-label').hidden=f.note.disabled=f.field.value==='health';
  }
  f.skill.onchange=choose;
  f.field.onchange=()=>{$('note-label').hidden=f.note.disabled=f.field.value==='health';};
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
    f.delegated.setCustomValidity(entered&&!valid?$('check').textContent:'');
    return valid;
  }
  form.oninput=()=>{
    f.custom.setCustomValidity('');
    check();
  };
  check();
  form.onsubmit=e=>{
    e.preventDefault();
    if(!check() || !form.reportValidity())return;
    const s=skills.find(s=>s.key===f.skill.value);
    const skill=s?s.title[0]:f.custom.value.trim();
    if([...skill].length<2 || /[\p{Cc}\p{Cf}<>]/u.test(skill)){
      f.custom.setCustomValidity(t('Enter a clear, printable task name.','请输入清晰可见的任务名称。'));
      f.custom.reportValidity();
      return;
    }
    const data={schema:'hsrl-1',skill,field:f.field.value,first:f.first.valueAsNumber,
      assisted:f.assisted.valueAsNumber,delegated:f.delegated.valueAsNumber,
      note:f.note.disabled?'':f.note.value.trim(),consent:true};
    form.hidden=true;
    preview(data);
  };
}
function preview(data){
  const fence=String.fromCharCode(96).repeat(3);
  const json=JSON.stringify(data,null,2).replaceAll(String.fromCharCode(96),'\\u0060').replaceAll('<','\\u003c').replaceAll('@','\\u0040');
  const markdown=fence+'json\n'+json+'\n'+fence;
  const title='[HSRL] '+data.skill.replaceAll('@','＠');
  const url=issueBase+'?title='+encodeURIComponent(title)+'&body='+encodeURIComponent(markdown);
  const long=url.length>1900;
  const panel=$('preview');
  panel.hidden=false;
  $('sheet-title').textContent=t('Review your report','核对投稿');
  panel.innerHTML='<p>'+t('Nothing has been posted. This is your report only.','尚未提交。以下仅预览你自己的记录。')+'</p>'+graph([data])+
    '<pre id="payload" tabindex="0"></pre>'+
    '<p>'+t('Your GitHub username and the entire issue will be public. Sign in and confirm on GitHub. The statistics change only after the maintainer reviews and imports your report.','GitHub 用户名及整条 Issue 都会公开。请登录 GitHub 后确认提交。维护者审核并导入后，统计才会更新。')+'</p>'+
    '<p class="note">'+(long?t('This link is too long to prefill. Copy the block above and paste it into the GitHub issue body. The title will be filled in.','内容较长，请复制上方完整格式，粘贴进 GitHub Issue 正文。标题会自动填写。'):
      t('If GitHub loses the prefilled text, copy the block above into the issue body.','如果 GitHub 没有保留预填的内容，请把上方完整格式复制到正文。'))+'</p>'+
    '<div class="buttons"><button type="button" class="secondary" id="edit">'+t('Edit','修改')+'</button><button type="button" class="secondary" id="copy">'+t('Copy format','复制格式')+'</button>'+
    '<a id="send" class="primary" target="_blank" rel="noopener noreferrer">'+t('Continue on GitHub ↗','前往 GitHub 确认 ↗')+'</a></div><p id="copied" role="status"></p>';
  $('payload').textContent=markdown;
  $('send').href=long?issueBase+'?title='+encodeURIComponent(title):url;
  $('edit').onclick=()=>{
    panel.hidden=true;
    $('report').hidden=false;
    $('sheet-title').textContent=local(copy.add);
    sheet.scrollTop=0;
    $('report').elements.skill.focus();
  };
  $('copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(markdown);
      $('copied').textContent=t('Copied.','已复制。');
    }catch{
      const range=document.createRange();range.selectNodeContents($('payload'));
      const selection=window.getSelection();
      selection.removeAllRanges();selection.addRange(range);
      $('copied').textContent=t('Copy the selected block manually.','请手动复制已选中的内容。');
    }
  };
  sheet.scrollTop=0;
  document.querySelector('.close').focus({preventScroll:true});
}
document.querySelectorAll('[data-add]').forEach(el=>el.onclick=()=>contribute());
function submitLink(){
  if(location.hash==='#submit'){
    history.replaceState(null,'',location.pathname+location.search);
    contribute();
  }
}
window.addEventListener('hashchange',submitLink);
submitLink();
