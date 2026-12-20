import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const policy = read('docs/DEVELOPMENT-AND-QA-STANDARDS.md')
const template = name => read('docs/templates/' + name + '.md')
const fields = (text, names) => {
  for (const name of names) assert.ok(text.includes(name), 'Missing ' + name)
}

test('session instructions require the standards and preserve reporting', () => {
  assert.match(read('AGENTS.md'), /must read and follow .*\(docs\/DEVELOPMENT-AND-QA-STANDARDS.md\)/)
  fields(read('AGENTS.md'), ['every checkpoint', 'verify the remote commit', 'No self-approval'])
  assert.deepEqual([...policy.matchAll(/^## (\d+)\./gm)].map(m => Number(m[1])),
    Array.from({ length: 17 }, (_, i) => i + 1))
  fields(read('AGENTS.md'), ['CURRENT-STATE.md','Permanent development efficiency'])
  fields(policy, ['complete applicable suite','individual evidence','fresh independent approval','CURRENT-STATE.md'])
  for (const name of ['Requirements', 'Acceptance-Criteria', 'Independent-Review', 'Release-Readiness', 'Completion'])
    fields(policy, ['(templates/' + name + '.md)'])
})

function matrix(text) {
  const header = text.split('\n').find(line => line.startsWith('| ID |'))
  assert.ok(header)
  assert.deepEqual(header.split('|').slice(1,-1).map(s => s.trim()), [
    'ID', 'Original requirement', 'Affected systems', 'Acceptance criteria',
    'Implementation location', 'Verification method', 'Verification evidence',
    'Current status', 'Independent review result', 'Required tests', 'Actual results',
    'Defects and corrective actions', 'Final verification', 'Remaining blockers'
  ])
  fields(text, ['NOT STARTED', 'IN PROGRESS', 'IMPLEMENTED', 'TESTED', 'COMPLETE', 'VERIFIED', 'FAILED', 'BLOCKED', 'REVIEW PASSED'])
}

test('matrix requires separate proof and review fields', () => {
  const text = template('Requirements')
  matrix(text)
  assert.throws(() => matrix(text.replace('Verification evidence', 'Notes')), assert.AssertionError)
  fields(template('Acceptance-Criteria'), ['Exact example', 'Baseline', 'Before and after', 'Reviewer replay', 'Human observation'])
})

function gate(text) {
  const pre = text.split('## After activation')[0]
  for (const requirement of ['Owner authorization', 'Independent review APPROVED for exact candidate',
    'Compatible rollback', 'Reverify Cloudflare']) {
    assert.ok(pre.split('\n').some(line => line.startsWith('- [ ] ' + requirement)), requirement)
  }
  fields(text, ['## After activation', 'session continuity', 'save compatibility', 'protecting newer data'])
}

test('release checklist requires explicit unchecked gates before activation', () => {
  const text = template('Release-Readiness')
  gate(text)
  for (const key of ['Independent review', 'Owner authorization', 'Compatible rollback', 'Reverify Cloudflare'])
    assert.throws(() => gate(text.replace('[ ] ' + key, '[x] ' + key)), assert.AssertionError)
  fields(template('Independent-Review'), ['APPROVED', 'CHANGES REQUIRED', 'BLOCKED', 'Supporting evidence', 'Recommended correction'])
  fields(template('Completion'), ['IMPLEMENTED', 'VERIFIED', 'INDEPENDENTLY APPROVED', 'DEPLOYED', 'AWAITING HUMAN EVALUATION', 'BLOCKED'])
})
