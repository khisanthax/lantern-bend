import { isDeepStrictEqual } from 'node:util'
import targets from './targets.json' with { type: 'json' }

const environments = ['development', 'production']
const identifier = /^[a-f0-9]{32}$/
const databaseId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/

function requireMatch(valid) {
  if (!valid) throw new Error('Lantern Bend target check failed')
}

export function resolveTarget(env, pin, creation, ambient = process.env) {
  requireMatch(environments.includes(env))
  requireMatch(pin.name === 'Lantern Bend' && pin.subdomain === 'lantern-bend')
  requireMatch(identifier.test(pin.user) && pin.user === creation.user)
  requireMatch(identifier.test(pin.account) && Array.isArray(creation.prior))
  requireMatch(creation.prior.every(id => identifier.test(id) && id !== pin.account))
  for (const key of ['CLOUDFLARE_ACCOUNT_ID', 'CF_ACCOUNT_ID']) {
    requireMatch(ambient[key] === undefined || ambient[key] === pin.account)
  }
  const ids = environments.map(key => pin.databases[key])
  requireMatch(ids.every(id => databaseId.test(id)) && new Set(ids).size === ids.length)

  // No pass-through of unknown fields, routes, scripts, assets or services.
  const name = 'lantern-bend-' + env
  const spec = targets[env]
  requireMatch(isDeepStrictEqual(spec, {
    name,
    workers_dev: false,
    preview_urls: false,
    routes: [],
    vars: { LB_ENVIRONMENT: env, LB_SAVE_NAMESPACE: 'lantern-bend/' + env },
    d1_databases: [{ binding: 'WORLD_DB', database_name: name }],
    secrets: { required: ['LB_LOGIN_KEY', 'LB_CODE_KEY'] }
  }))
  const config = structuredClone(spec)
  config.account_id = pin.account
  config.d1_databases[0].database_id = pin.databases[env]
  return config
}

export function compareConfig(config, expected) {
  requireMatch(isDeepStrictEqual(config, expected))
}

// One scope check per read. A prior success never authorizes a later write.
export async function verifyCloud(env, pin, creation, read, ambient = process.env) {
  const config = resolveTarget(env, pin, creation, ambient)
  const db = config.d1_databases[0]
  async function scopedRead(path) {
    const user = await read('user')
    requireMatch(user.id === pin.user)
    const scope = await read('accounts?per_page=50')
    requireMatch(scope.length === 1 && scope[0].id === pin.account && scope[0].name === pin.name)
    const memberships = await read('memberships?per_page=50')
    const named = memberships.filter(m => m.account?.name === pin.name)
    requireMatch(named.length === 1 && named[0].account.id === pin.account)
    requireMatch(named[0].status === 'accepted' &&
      named[0].roles.some(role => /^Super Administrator(?:$| )/.test(role)))
    return read('accounts/' + config.account_id + '/' + path)
  }
  const worker = await scopedRead('workers/subdomain')
  requireMatch(worker.subdomain === pin.subdomain)
  const actual = await scopedRead('d1/database/' + db.database_id)
  requireMatch(actual.uuid === db.database_id && actual.name === db.database_name)
  return config
}
