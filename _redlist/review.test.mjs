import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import catalog from '../human-skills-red-list/guide.js';

const dir = dirname(fileURLToPath(import.meta.url));
const repo = 'zijianchen98/zijianchen98.github.io';
const skill = catalog.guide.find(s => s.key === 'research-hypothesis').title[0];
const packet = {schema:'hsrl-1', skill, field:'research', first:3, assisted:4, delegated:3, note:'private-note', consent:true};
const fence = '```';
const body = data => [fence+'json',JSON.stringify(data),fence].join('\r\n');
const confirm = ['--confirm','--skill','research-hypothesis'];

function fixture(t) {
  const tmp = mkdtempSync(join(dir, 'fixture-'));
  t.after(() => rmSync(tmp, {recursive:true,force:true}));
  const script = join(tmp, '_redlist', 'review.mjs');
  const site = join(tmp, 'human-skills-red-list');
  const file = join(site, 'reports.json');
  const offline = join(tmp, 'issue.json');
  mkdirSync(dirname(script));
  mkdirSync(site);
  copyFileSync(join(dir, 'review.mjs'), script);
  copyFileSync(join(dir, '../human-skills-red-list/guide.js'), join(site, 'guide.js'));
  writeFileSync(file, '[]');
  function save(id, fields={}, override={}) {
    writeFileSync(offline, JSON.stringify({
      number:id, state:'open', title:'[HSRL] '+skill, created_at:'2026-03-04T23:23:00Z',
      repository_url:'https://api.github.com/repos/'+repo, html_url:'https://github.com/'+repo+'/issues/'+id,
      user:{login:'account-name'}, body:body({...packet,...fields}), ...override
    }));
  }
  function run(ok, cmd, id, ...flags) {
    const before = readFileSync(file,'utf8');
    const args = [script, cmd, String(id), ...flags];
    if (cmd !== 'remove') args.push('--file', offline);
    const result = spawnSync(process.execPath, args, {encoding:'utf8',cwd:tmp});
    assert.equal(result.status,ok?0:1,result.stderr||result.stdout);
    if (!ok || cmd === 'preview') assert.equal(readFileSync(file,'utf8'), before);
    assert.doesNotMatch(result.stdout+result.stderr,/private-note|account-name/);
    assert.equal(existsSync(join(site,'reports.pending')),false);
    return result.stdout;
  }
  save(42);
  return {save,run,read:()=>JSON.parse(readFileSync(file,'utf8')),file};
}

test('preview, explicit approval, minimal record, duplicate prevention and withdrawal', t => {
  const {run,read} = fixture(t);
  assert.match(run(true,'preview',42),/2026-03-04/);
  run(false,'approve',42,'--confirm');
  run(false,'approve',42,'--skill','research-hypothesis');
  run(false,'approve',42,'--confirm','--skill','failure-analysis');
  run(false,'approve',42,'--confirm','--skill','debugging');
  run(true,'approve',42,...confirm);
  assert.deepEqual(read(),[{id:42,key:'research-hypothesis',skill,field:'research',first:3,assisted:4,delegated:3,date:'2026-03-04'}]);
  run(false,'approve',42,...confirm);
  run(false,'remove',42);
  run(true,'remove',42,'--confirm');
  assert.deepEqual(read(),[]);
  run(false,'remove',42,'--confirm');
});

test('custom keys need a reviewed title, preserve zero and enforce consistent names and fields', t => {
  const {run,save,read} = fixture(t);
  const data = {skill:'Recognize a bird call, account-name',field:'other',first:0,assisted:0,delegated:10};
  const key = ['--confirm','--skill','test-bird-calls'];
  save(42,data);
  run(false,'approve',42,...key);
  run(false,'approve',42,...key,'--title','@name');
  run(false,'approve',42,'--confirm','--skill','new','--title','Recognizing bird calls');
  run(false,'approve',42,...key,'--title','Planning a route');
  run(true,'approve',42,...key,'--title','Recognizing bird calls');
  assert.equal(read()[0].first,0);
  assert.equal(read()[0].skill,'Recognizing bird calls');
  save(43,{...data,field:'writing'});
  run(false,'approve',43,...key);
  save(43,data);
  run(false,'approve',43,...key,'--title','A different title');
  run(true,'approve',43,...key);
  assert.equal(read()[1].skill,read()[0].skill);
});

test('reject invalid GitHub origin, state, type, timestamp, number and ambiguous payload', t => {
  const {save,run} = fixture(t);
  for (const bad of [{repository_url:'https://wrong.invalid'}, {html_url:'https://example.org'}, {number:43}, {state:'closed'},
    {title:'Other'}, {pull_request:{}}, {created_at:'2026-02-30T02:00:00Z'}, {body:'missing'}, {body:body(packet)+'\n'+body(packet)}]) {
    save(42,{},bad);
    run(false,'approve',42,...confirm);
  }
});

test('reject invalid or sensitive submissions and invalid existing registry', t => {
  const {save,run,file} = fixture(t);
  for (const bad of [{schema:'v1'}, {consent:false}, {consent:'true'}, {note:'a'.repeat(301)}, {field:'health'},
    {field:'unknown'}, {first:3.1,assisted:3.9}, {first:'3'}, {first:-1,assisted:8}, {first:2}, {skill:'X'},
    {skill:'a'.repeat(71)}, {email:'private-note'}]) {
    save(42,bad);
    run(false,'approve',42,...confirm);
  }
  save(42);
  writeFileSync(file,JSON.stringify([{...packet, id:1}]));
  run(false,'approve',42,...confirm);
});
