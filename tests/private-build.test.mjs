import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'

test('restricted dependencies stay ignored and untracked', () => {
  const paths = ['game/src/town.json', 'game/src/audio.ts', 'game/assets/images/roads.svg', 'game/qa/town/0_0.json', 'inputs.private.json']
  assert.deepEqual(execFileSync('git', ['check-ignore', '--no-index', '--', ...paths], {encoding:'utf8'}).trim().split(/\r?\n/), paths)
  assert.equal(execFileSync('git', ['ls-files', '--', ...paths, 'game/qa/town'], {encoding:'utf8'}), '')
})

test('dependency setup rejects missing and internal inputs', () => {
  for (const args of [[], ['README.md']]) {
    const result = spawnSync(process.execPath, ['tools/prepare-private.mjs', ...args], {encoding:'utf8'})
    assert.equal(result.status, 1)
    assert.match(result.stderr, /outside (this checkout|the repository)/)
  }
})
