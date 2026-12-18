import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const reference = join(root, 'docs', 'reference')
const read = name => readFileSync(join(reference, 'data', name), 'utf8')
const json = name => JSON.parse(read(name + '.json'))
const unique = (rows, key) => {
  assert.ok(rows.every(row => row[key]))
  assert.equal(new Set(rows.map(row => row[key])).size, rows.length)
}

test('working rules and documentation links resolve', () => {
  for (const file of ['AGENTS.md', 'ROADMAP.md', 'LOGBOOK.md', 'CHANGELOG.md', 'SECURITY.md',
    'README.md', '.gitignore', 'docs/decisions/README.md', 'docs/reference/handoff.md',
    'docs/architecture/README.md', 'docs/playtesting/README.md', 'game/README.md', 'infrastructure/README.md']) {
    assert.ok(readFileSync(join(root, file), 'utf8').trim().length, file)
  }
  for (const base of ['', 'docs', 'game', 'infrastructure']) {
    for (const file of readdirSync(join(root, base), { recursive: Boolean(base) })) {
      if (!file.endsWith('.md')) continue
      const path = join(root, base, file)
      const md = readFileSync(path, 'utf8')
      for (const [, link] of md.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
        if (!link.startsWith('https://')) assert.ok(existsSync(join(dirname(path), link)), file + ' ' + link)
      }
    }
  }
})

test('reference inventory only contains reviewed design files', () => {
  assert.deepEqual(readdirSync(reference).sort(), ['README.md', 'data', 'handoff.md'])
  assert.deepEqual(readdirSync(join(reference, 'data')).sort(), [
    'balance.json', 'chapters.json', 'collections.csv', 'coverage.csv', 'recipes.json', 'shops.json', 'world.json'
  ])
  const brief = readFileSync(join(reference, 'handoff.md'), 'utf8')
  assert.equal(brief.match(/^## \d\./gm).length, 7)
  assert.deepEqual([...brief.matchAll(/^\| ([A-E]) ·/gm)].map(m => m[1]), [...'ABCDE'])
})

test('geography, shop IDs and preview defaults agree', () => {
  const world = json('world')
  assert.equal(world.blocks.length, 4)
  assert.ok(world.blocks.every(block => block.lots.length === 8))
  const lots = world.blocks.flatMap(block => block.lots)
  unique(lots, 'lotId')
  assert.ok(lots.some(lot => lot.lotId === world.homeLot))
  assert.equal(world.shops.length, 8)
  assert.deepEqual(world.shops.map(shop => shop.id).sort(), Object.keys(json('shops')).sort())
  const clock = json('balance').clock
  assert.equal(clock.day - clock.previewStartDayElapsed, 240)
  assert.equal(clock.previewStartDay, clock.waveEveryNights)
  assert.equal(clock.normalStartDay, 1)
})

test('recipe, chapter and design counts preserve stable identifiers', () => {
  const recipes = json('recipes')
  assert.equal(recipes.length, 41)
  unique(recipes, 'id')
  const chapters = json('chapters')
  assert.equal(chapters.length, 5)
  unique(chapters, 'bossId')
  const projects = chapters.flatMap(chapter => chapter.projects)
  assert.equal(projects.length, 45)
  unique(projects, 'id')
  const [header, ...rows] = read('collections.csv').trim().split(/\r?\n/)
  assert.equal(header, 'id,collection,display_name,type,slot,shop,stock,gold')
  const designs = rows.map(row => {
    const fields = row.split(',')
    assert.equal(fields.length, 8)
    return Object.fromEntries(header.split(',').map((key, i) => [key, fields[i]]))
  })
  unique(designs, 'id')
  assert.equal(designs.length, 200)
  assert.equal(new Set(designs.map(d => d.collection)).size, 10)
  assert.equal(designs.filter(d => d.type === 'furnishing').length, 120)
  assert.equal(designs.filter(d => d.type === 'wearable').length, 80)
  const shops = json('shops')
  assert.ok(designs.every(d => Object.hasOwn(shops, d.shop)))
})

test('coverage baseline makes no claim of completed gameplay', () => {
  const [, ...rows] = read('coverage.csv').trim().split(/\r?\n/)
  assert.equal(rows.length, 80)
  assert.equal(rows.filter(row => row.endsWith(',Unverified,')).length, 79)
  assert.equal(rows.filter(row => row.endsWith(',Outside current scope,')).length, 1)
  rows.forEach((row, i) => assert.equal(Number(row.split(',')[0]), i + 1))
})
