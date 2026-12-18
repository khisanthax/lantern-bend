import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

export function profileToken() {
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
