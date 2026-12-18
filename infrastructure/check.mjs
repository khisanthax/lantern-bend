import { readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { compareConfig, resolveTarget, verifyCloud } from './targets.mjs'

const dir = join(homedir(), '.lantern-bend', 'infrastructure')
const read = name => JSON.parse(readFileSync(join(dir, name), 'utf8'))
const [mode, environment, ...extra] = process.argv.slice(2)

function profileToken() {
  if (process.platform !== 'win32' || !process.env.LOCALAPPDATA) throw new Error('Missing Windows profile')
  const home = join(process.env.LOCALAPPDATA, 'Lantern-Bend-Cloud')
  const cwd = join(home, 'cli')
  const cli = join(cwd, 'node_modules', 'wrangler', 'bin', 'wrangler.js')
  const env = { ...process.env }
  for (const key of Object.keys(env)) {
    if (/^(CF_|CLOUDFLARE_|WRANGLER_|LANTERN_BEND_|NODE_OPTIONS$)/i.test(key)) delete env[key]
  }
  Object.assign(env, {
    XDG_CONFIG_HOME: home, CLOUDFLARE_AUTH_USE_KEYRING: 'true',
    WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG: 'error'
  })
  const output = execFileSync(process.execPath, [cli, 'auth', 'token', '--profile', 'lantern-bend', '--json'], {
    cwd, env, windowsHide: true, timeout: 30000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']
  })
  const auth = JSON.parse(output)
  if (!/^oauth/i.test(auth.type)) throw new Error('Unexpected profile type')
  return auth.token
}

async function cloudRead(token, path) {
  if (!token) throw new Error('No project credential')
  const response = await fetch('https://api.cloudflare.com/client/v4/' + path, {
    headers: { Authorization: 'Bearer ' + token },
    redirect: 'error',
    signal: AbortSignal.timeout(12000)
  })
  if (!response.ok) throw new Error('Cloudflare request failed')
  const data = await response.json()
  if (!data.success || data.result_info?.total_pages > 1) throw new Error('Incomplete response')
  return data.result
}

try {
  if (!['prepare', 'local', 'live', 'profile'].includes(mode) || extra.length) throw new Error('Invalid usage')
  const pin = read('target.json')
  const prior = read('bootstrap.json')
  const expected = resolveTarget(environment, pin, prior)
  const file = 'wrangler.' + environment + '.json'
  if (mode === 'prepare') {
    writeFileSync(join(dir, file), JSON.stringify(expected, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
  }
  compareConfig(read(file), expected)
  const online = mode === 'live' || mode === 'profile'
  if (online) {
    const token = mode === 'profile' ? profileToken() : process.env.LANTERN_BEND_API_TOKEN
    await verifyCloud(environment, pin, prior, path => cloudRead(token, path))
  }
  console.log('Lantern Bend ' + environment + (online ? ' live target verified' : ' local configuration verified'))
} catch {
  console.error('Stopped. Check mode, environment, private pins, exact configuration and required access. No deployment attempted.')
  process.exitCode = 1
}
