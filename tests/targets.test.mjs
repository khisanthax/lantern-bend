import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { resolveTarget, compareConfig, verifyCloud } from '../infrastructure/targets.mjs'

function fixture() {
  const id = () => randomUUID().replaceAll('-', '')
  const pin = {
    name: 'Lantern Bend', subdomain: 'lantern-bend', account: id(), user: id(),
    databases: { development: randomUUID(), production: randomUUID() }
  }
  const creation = { user: pin.user, prior: [id(), id()] }
  const membership = { account: { id: pin.account, name: pin.name }, roles: ['Super Administrator'], status: 'accepted' }
  const replies = {
    user: { id: pin.user },
    'accounts?per_page=50': [{ ...membership.account }],
    'memberships?per_page=50': [membership],
    ['accounts/' + pin.account + '/workers/subdomain']: { subdomain: pin.subdomain }
  }
  for (const [env, uuid] of Object.entries(pin.databases)) {
    replies['accounts/' + pin.account + '/d1/database/' + uuid] = { uuid, name: 'lantern-bend-' + env }
  }
  const calls = []
  const read = async path => {
    calls.push(path)
    if (!Object.hasOwn(replies, path)) throw new Error('Unexpected request')
    return replies[path]
  }
  return { pin, creation, replies, membership, read, calls }
}

test('environments isolate data and keys without exposing routes', () => {
  const { pin, creation } = fixture()
  const dev = resolveTarget('development', pin, creation, {})
  const prod = resolveTarget('production', pin, creation, {})
  assert.equal(dev.account_id, pin.account)
  assert.equal(prod.account_id, pin.account)
  assert.notEqual(dev.name, prod.name)
  assert.notEqual(dev.vars.LB_SAVE_NAMESPACE, prod.vars.LB_SAVE_NAMESPACE)
  assert.notEqual(dev.d1_databases[0].database_id, prod.d1_databases[0].database_id)
  for (const config of [dev, prod]) {
    assert.equal(config.workers_dev, false)
    assert.equal(config.preview_urls, false)
    assert.deepEqual(config.routes, [])
    assert.equal(config.main, undefined)
    assert.deepEqual(config.secrets.required, ['LB_LOGIN_KEY', 'LB_CODE_KEY'])
    assert.ok(config.secrets.required.every(key => !Object.hasOwn(config.vars, key)))
  }
})

test('no implicit environment, prior account, aliasing or override', () => {
  const { pin, creation } = fixture()
  const check = (p, ambient = {}) => resolveTarget('development', p, creation, ambient)
  for (const env of [undefined, '', 'default', 'preview', '../production', 'toString']) {
    assert.throws(() => resolveTarget(env, pin, creation, {}))
  }
  assert.throws(() => check({ ...pin, account: creation.prior[0] }))
  assert.throws(() => check({ ...pin, name: 'Other' }))
  assert.throws(() => check({ ...pin, subdomain: 'other' }))
  assert.throws(() => check({ ...pin, user: pin.account }))
  assert.throws(() => check({ ...pin, databases: { ...pin.databases, development: pin.databases.production } }))
  assert.throws(() => check({ ...pin, databases: { ...pin.databases, production: '../wrong' } }))
  for (const key of ['CF_ACCOUNT_ID', 'CLOUDFLARE_ACCOUNT_ID']) {
    assert.throws(() => check(pin, { [key]: creation.prior[0] }))
  }
})

test('private file must exactly match the expected template', () => {
  const { pin, creation } = fixture()
  const dev = resolveTarget('development', pin, creation, {})
  compareConfig(structuredClone(dev), dev)
  for (const change of [{ workers_dev: true }, { preview_urls: true }, { route: '*' },
    { account_id: creation.prior[0] }, { main: 'index.js' }, { services: [{}] },
    { d1_databases: resolveTarget('production', pin, creation, {}).d1_databases }]) {
    assert.throws(() => compareConfig({ ...dev, ...change }, dev))
  }
})

test('live check repeats identity and membership before each scoped read', async () => {
  for (const env of ['development', 'production']) {
    const { pin, creation, read, calls } = fixture()
    await verifyCloud(env, pin, creation, read, {})
    assert.deepEqual(calls, [
      'user', 'accounts?per_page=50', 'memberships?per_page=50', 'accounts/' + pin.account + '/workers/subdomain',
      'user', 'accounts?per_page=50', 'memberships?per_page=50', 'accounts/' + pin.account + '/d1/database/' + pin.databases[env]
    ])
  }
})

test('a credential spanning other accounts cannot reach any resources', async () => {
  const x = fixture()
  x.replies['accounts?per_page=50'].push({ id: x.creation.prior[0], name: 'Other' })
  await assert.rejects(verifyCloud('production', x.pin, x.creation, x.read, {}))
  assert.deepEqual(x.calls, ['user', 'accounts?per_page=50'])
})

test('invalid identity or membership blocks every scoped call', async () => {
  for (const change of [
    x => { x.replies.user.id = x.pin.account },
    x => { x.replies['accounts?per_page=50'][0].id = x.creation.prior[0] },
    x => { x.membership.account.id = x.creation.prior[1] },
    x => { x.membership.status = 'pending' },
    x => { x.membership.roles = [] },
    x => { x.replies['memberships?per_page=50'].push(x.membership) }
  ]) {
    const x = fixture()
    change(x)
    await assert.rejects(verifyCloud('development', x.pin, x.creation, x.read, {}))
    assert.equal(x.calls.some(path => path.startsWith('accounts/')), false)
  }
})

test('revocation mid-check, denial and swapped database pins fail closed', async () => {
  const { pin, creation, read, membership, calls } = fixture()
  await assert.rejects(verifyCloud('development', pin, creation, async path => {
    if (path.endsWith('subdomain')) membership.status = 'revoked'
    return read(path)
  }, {}))
  assert.equal(calls.some(path => path.includes('/d1/')), false)
  membership.status = 'accepted'
  await assert.rejects(verifyCloud('development', pin, creation, async path => {
    if (path.endsWith('subdomain')) throw new Error('Denied')
    return read(path)
  }, {}))
  const swapped = { development: pin.databases.production, production: pin.databases.development }
  await assert.rejects(verifyCloud('production', { ...pin, databases: swapped }, creation, read, {}))
})
