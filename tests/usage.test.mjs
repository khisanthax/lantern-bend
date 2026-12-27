import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { measure, report } from '../tools/weighted-usage.mjs'

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const from = '2026-01-01T00:00:00Z', until = '2026-01-01T00:30:00Z'

function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(), 'qa-usage-'))
  t.after(() => rmSync(dir, {recursive: true, force:true}))
  return dir
}

function fixture(dir,id,parent,entries) {
  const file = join(dir,id+'.jsonl')
  const source = parent ? {subagent:{thread_spawn:{parent_thread_id:parent}}} : 'cli'
  const lines = [{type:'session_meta', payload:{id,source}},...entries]
  writeFileSync(file,lines.map(x=>JSON.stringify(x)).join('\n')+'\n')
  return file
}

function receipt(thread, id, timestamp=from, model='gpt-6.2-sol') {
  const usage={input_tokens:1_000_000, cached_input_tokens:800_000,
    output_tokens:20_000, reasoning_output_tokens:4000, total_tokens:1_020_000}
  return {timestamp, type:'token_usage_record', payload:{
    thread_id:thread,response_id:id,model,usage,thread_token_usage:{total_tokens:8_000_000}
  }}
}

test('one release counts each child response once and excludes both adjacent jobs and cumulative counters',async t=>{
  const dir=workspace(t), request=receipt('parent','private-response')
  const lead=fixture(dir,'parent',null,[receipt('parent','early','2025-12-31T23:59:59Z'),
    request,request,{type:'response_item',payload:{type:'token_usage_record'}},receipt('parent','late',until)])
  const helper=fixture(dir,'worker','parent',[receipt('worker','h',from,'gpt-6-astra')])
  const reviewer=fixture(dir,'review','parent',[receipt('review','i',from,'gpt-6.2-astra')])
  const r=await measure(from,until,[lead,helper,reviewer])
  assert.deepEqual(r.total,{responses:3,fresh:600000,cached:2400000,output:60000})
  assert.equal(r.estimatedCredits,17+95+68)
  assert.doesNotMatch(JSON.stringify(r),/private-response|parent|worker|review/)
})

test('missing, duplicate, unrelated or inconsistent evidence cannot produce a valid total',async t=>{
  const dir=workspace(t), r=receipt('lead','one')
  const leader=fixture(dir,'lead',null,[r])
  const outside=fixture(dir,'other','elsewhere',[receipt('other','two')])
  const empty=fixture(dir,'empty','lead',[])
  await assert.rejects(measure(from,until,[leader,leader]),/Repeated/)
  await assert.rejects(measure(from,until,[leader,outside]),/outside/)
  await assert.rejects(measure(from,until,[leader,empty]),/Missing/)
  await assert.rejects(measure(from,from,[leader]),/window/)
  const conflict=fixture(dir,'child','lead',[receipt('child','one'),receipt('child','new')])
  await assert.rejects(measure(from,until,[leader,conflict]),/ownership/)
  const invalid=structuredClone(r)
  invalid.payload.usage.cached_input_tokens++
  await assert.rejects(measure(from,until,[fixture(dir,'lead',null,[r,invalid])]),/Conflicting/)
  invalid.payload.usage.cached_input_tokens=2_000_000
  await assert.rejects(measure(from,until,[fixture(dir,'lead',null,[invalid])]),/Invalid/)
  const priced=(await measure(from,until,[fixture(dir,'lead',null,[r,receipt('lead','two',from,'not-priced')])]))
  assert.equal(priced.estimatedCredits,null)
  assert.equal(priced.total.responses,2)
})

test('the original four-item LB-1 workload stays reproducible from sanitized model totals',()=>{
  const row=(model,responses,fresh,cached,output)=>({model,responses,fresh,cached,output})
  const r=report([
    row('gpt-6.2-sol',715,1043760,191184736,162489),
    row('gpt-6-astra',115,155797,13654034,32941),
    row('gpt-6.2-sol',288,224143,40123774,50574),
    row('gpt-6.2-astra',26,56911,1236911,3828),
  ])
  assert.equal(r.total.responses,1144)
  assert.equal(r.estimatedCredits.toFixed(6),'1143.987835')
  assert.equal(report([]).estimatedCredits,null)
})

test('one QA invocation retains private evidence, including failures and timeouts',t=>{
  const dir=workspace(t)
  for(const [job,code,status] of [
    ['green','console.log("fixture-only")',0],
    ['red','console.error("fixture-only");process.exitCode=7',7],
    ['slow','setTimeout(()=>{},6000)',null]
  ]){
    const run=spawnSync(process.execPath,[resolve('tools/qa-once.mjs'),'--seconds','1','--',
      job,'node','-e',code],{cwd:dir,encoding:'utf8',timeout:6500})
    assert.equal(run.error,undefined)
    const match=run.stdout.match(/Private QA run: (.+)/)
    assert(match)
    const folder=join(dir,match[1])
    const receipt=JSON.parse(readFileSync(join(folder,'result.json'),'utf8'))
    assert.doesNotMatch(run.stdout+run.stderr,/fixture-only/)
    if(status===null){
      assert.notEqual(run.status,0)
      assert.equal(receipt.outcome,'TIMEOUT')
    }else{
      assert.equal(run.status,status)
      assert.equal(receipt.outcome,status?'FAILED':'EXIT_ZERO')
      assert.match(readFileSync(join(folder,'run.log'),'utf8'),/fixture-only/)
    }
  }
})

test('release rules retain bounded context, independent authorization and quality comparisons',()=>{
  const rules=read('AGENTS.md'), qa=read('docs/DEVELOPMENT-AND-QA-STANDARDS.md')
  for(const phrase of ['docs/USAGE.md','clock and log polling','lead and all agents','exact-candidate independent approval'])
    assert.ok(rules.includes(phrase),phrase)
  for(const phrase of ['fresh thread','same job','all mandatory final suites','Helpers may not delegate',
    'full request','exact merged candidate','unmeasured','50%','never a cap'])
    assert.ok(qa.includes(phrase),phrase)
  assert.match(read('docs/templates/Completion.md'),/weighted total/)
  assert.ok(read('docs/USAGE.md').includes("1,143.99"))
})
