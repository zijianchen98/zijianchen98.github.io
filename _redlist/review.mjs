#!/usr/bin/env node
import { readFileSync, openSync, closeSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { parseArgs } from 'node:util';
import catalog from '../human-skills-red-list/guide.js';

const repo = 'zijianchen98/zijianchen98.github.io';
const api = 'https://api.github.com/repos/' + repo;
const file = new URL('../human-skills-red-list/reports.json', import.meta.url);
const pending = new URL('./reports.pending', file);
const fields = Object.keys(catalog.fields);
const known = new Map(catalog.guide.map(s => [s.key, { skill: s.title[0], field: s.field }]));
const counts = ['first', 'assisted', 'delegated'];
const publicKeys = ['id', 'key', 'skill', 'field', ...counts, 'date'];

function check(ok, message) {
  if (!ok) throw new Error(message);
}
function parse(text) {
  try { return JSON.parse(text); } catch { throw new Error('Invalid JSON.'); }
}
function validateTask(row, allowed) {
  check(row && typeof row === 'object' && Object.keys(row).every(k => allowed.includes(k)), 'Unexpected fields.');
  check(fields.includes(row.field), 'Unknown field.');
  const title = row.skill;
  check(typeof title === 'string' && [...title.trim()].length >= 2 && [...title].length <= 70 &&
        !/[\p{Cc}\p{Cf}<>]/u.test(title), 'Invalid skill.');
  check(counts.every(k => Number.isInteger(row[k]) && row[k] >= 0 && row[k] <= 10) &&
        row.first + row.assisted + row.delegated === 10, 'Expected three integer counts totalling ten.');
}
function dateOf(text) {
  const date = new Date(text);
  check(Number.isFinite(date.getTime()), 'Invalid date.');
  return date.toISOString().slice(0, 10);
}
async function issueReport(id, offline) {
  let raw;
  if (offline) {
    raw = readFileSync(offline, 'utf8');
  } else {
    const res = await fetch(api + '/issues/' + id, {
      signal: AbortSignal.timeout(15000), redirect: 'error',
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'hsrl-review' }
    });
    check(res.ok, 'GitHub API returned ' + res.status);
    raw = await res.text();
  }
  const issue = parse(raw);
  check(issue?.number === id && issue.repository_url === api &&
        issue.html_url === 'https://github.com/' + repo + '/issues/' + id &&
        !Object.hasOwn(issue, 'pull_request') && issue.state === 'open' &&
        typeof issue.title === 'string' && /^\[HSRL\]/i.test(issue.title), 'Expected an open [HSRL] issue in ' + repo + '.');
  check(typeof issue.created_at === 'string' && /^\d{4}-\d\d-\d\dT.*Z$/.test(issue.created_at) &&
        dateOf(issue.created_at) === issue.created_at.slice(0, 10), 'Invalid GitHub timestamp.');
  check(typeof issue.body === 'string', 'Missing issue body.');
  const blocks = [...issue.body.replaceAll('\r\n', '\n').matchAll(/^```json[ \t]*\n([\s\S]*?)\n```[ \t]*$/gmi)];
  check(blocks.length === 1, 'Expected exactly one fenced JSON block.');
  const data = parse(blocks[0][1]);
  validateTask(data, ['schema','skill','field',...counts,'note','consent']);
  check(data.schema === 'hsrl-1' && data.consent === true, 'Unsupported schema or missing public consent.');
  check(data.note === undefined || (typeof data.note === 'string' && [...data.note].length <= 300), 'Invalid note.');
  check(data.field !== 'health' || !data.note, 'Healthcare reports must omit notes.');
  const { skill, field, first, assisted, delegated } = data;
  return { id, skill: skill.trim(), field, first, assisted, delegated, date: dateOf(issue.created_at) };
}

// Verify the full registry before writing. Keep one consistent public name and field per key.
function validateRegistry(rows) {
  check(Array.isArray(rows), 'Expected an array of reports.');
  const ids = new Set();
  const skills = new Map(known);
  for (const row of rows) {
    validateTask(row, publicKeys);
    check(Number.isSafeInteger(row.id) && row.id > 0 && !ids.has(row.id), 'Invalid or duplicate issue number.');
    ids.add(row.id);
    check(row.date === dateOf(row.date), 'Invalid report date.');
    check(typeof row.key === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.key) &&
          row.key !== 'new' && row.key.length <= 64 && !(row.key in Object.prototype), 'Invalid skill key.');
    check(row.skill.trim() === row.skill && !/^[=+\-]|@|https?:|www\.|\d{7}/i.test(row.skill), 'Use a safe, non-identifying public title.');
    const current = skills.get(row.key);
    if (current) {
      check(current.field === row.field && current.skill === row.skill, 'Conflicting field or title for this key.');
    } else {
      for (const s of skills.values()) {
        check(s.field !== row.field || s.skill.toLowerCase() !== row.skill.toLowerCase(), 'Use the existing key for this title.');
      }
      skills.set(row.key, row);
    }
  }
  return skills;
}

async function main() {
  const {positionals, values: args} = parseArgs({allowPositionals:true, options:{
    file:{type:'string'}, skill:{type:'string'}, title:{type:'string'}, confirm:{type:'boolean'}
  }});
  const [cmd, num] = positionals;
  const id = Number(num);
  check(positionals.length === 2 && ['preview','approve','remove'].includes(cmd) &&
        /^[1-9]\d*$/.test(num) && Number.isSafeInteger(id), 'Usage: review.mjs preview|approve|remove ISSUE_NUMBER');
  check(args.file === undefined || (args.file && cmd !== 'remove'), 'Use --file PATH with preview or approve.');
  check(cmd === 'approve' || (!args.title && !args.skill), 'Only approve accepts --title and --skill.');
  check(cmd === 'preview' || args.confirm, 'Local changes require --confirm.');
  check(cmd !== 'approve' || args.skill, 'Approve requires --skill KEY.');
  const report = cmd === 'remove' ? null : await issueReport(id, args.file);
  if (cmd === 'preview') {
    console.log(JSON.stringify(report, null, 2));
    console.log('Check the original issue for sensitive information, edits, duplicates and withdrawal requests.');
    return;
  }

  // Only one reviewer can replace the local snapshot at a time.
  const fd = openSync(pending, 'wx');
  let moved = false;
  try {
    const rows = parse(readFileSync(file, 'utf8'));
    const skills = validateRegistry(rows);
    const i = rows.findIndex(r => r.id === id);
    if (cmd === 'remove') {
      check(i !== -1, 'No approved report for this issue.');
      rows.splice(i, 1);
    } else {
      check(i === -1, 'Already approved. Remove the old row first to correct it.');
      const key = args.skill;
      for (const [existing, entry] of skills) {
        check(existing === key || entry.field !== report.field ||
              entry.skill.toLowerCase() !== report.skill.toLowerCase(), 'Submission matches an existing skill under a different key.');
      }
      const skill = args.title?.trim() ?? skills.get(key)?.skill;
      check(skill, 'For a new key, supply a reviewed public title via --title.');
      rows.push({ ...report, key, skill });
      validateRegistry(rows);
    }
    writeFileSync(fd, JSON.stringify(rows, null, 2) + '\n');
    renameSync(pending, file);
    moved = true;
    console.log('Updated local reports.json only. Review the diff before publishing.');
  } finally {
    closeSync(fd);
    if (!moved) rmSync(pending, {force:true});
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
