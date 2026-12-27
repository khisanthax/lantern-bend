// Read only the designated local Codex rollouts. Never print event text, IDs or paths.
import { createReadStream } from "node:fs"
import { createInterface } from "node:readline"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"

// Fixed Standard comparison weights. See docs/USAGE.md for units and attribution.
const weights = new Map([
  ["gpt-6.2-sol", [50, 2.5, 250]],
  ["gpt-6-astra", [250, 25, 1250]],
  ["gpt-6.2-astra", [200, 10, 1000]],
])
const empty = () => ({ responses: 0, fresh: 0, cached: 0, output: 0 })

function check(ok, reason) {
  if (!ok) throw new Error(reason)
}

function instant(value) {
  check(typeof value === "string" && value.endsWith("Z") && Number.isFinite(Date.parse(value)),
    "Use valid UTC timestamps ending in Z.")
  return Date.parse(value)
}

export function report(rows) {
  const total = empty()
  let sum = 0
  const breakdown = rows.map(({ role, model, responses, fresh, cached, output }) => {
    for (const n of [responses, fresh, cached, output])
      check(Number.isSafeInteger(n) && n >= 0, "Invalid usage counts.")
    const counts = { responses, fresh, cached, output }
    for (const key of Object.keys(counts)) total[key] += counts[key]
    const rate = weights.get(model)
    const cost = rate && (fresh * rate[0] + cached * rate[1] + output * rate[2]) / 1e6
    sum += cost ?? 0
    return { role, model: rate ? model : "unpriced", ...counts, estimatedCredits: cost ?? null }
  })
  return {
    standardRateVersion: "LB-1", breakdown, total,
    estimatedCredits: breakdown.length && breakdown.every(r => r.estimatedCredits !== null) ? sum : null
  }
}

export async function measure(from, until, files) {
  const begin = instant(from), end = instant(until)
  check(begin < end && files.length, "Supply a nonempty window and the lead session first.")
  const receipts = new Map(), sessions = new Set(), rows = []
  for (const [index, file] of files.entries()) {
    let thread, count = 0
    const byModel = new Map()
    const lines = createInterface({ input: createReadStream(file, { encoding: "utf8" }), crlfDelay: Infinity })
    for await (const line of lines) {
      if (!line.trim()) continue
      // Filter by the type of the envelope, never by a string in a message.
      if (thread && !line.includes('"token_usage_record"')) continue
      const { type, payload, timestamp } = JSON.parse(line)
      if (!thread) {
        check(type === "session_meta" && payload?.id, "Missing local session header.")
        thread = payload.id
        check(!sessions.has(thread), "Repeated session.")
        const parent = payload.source?.subagent?.thread_spawn?.parent_thread_id
        check(!index || sessions.has(parent), "Helper is outside the listed assignment.")
        sessions.add(thread)
      }
      if (type !== "token_usage_record") continue
      const time = instant(timestamp)
      if (time < begin || time >= end) continue
      const { model, usage, response_id: id, thread_id: actor } = payload
      check(id && model && actor === thread && usage, "Missing usage identity.")
      const { input_tokens: input, cached_input_tokens: cached, output_tokens: output, total_tokens: n } = usage
      check([input, cached, output, n].every(x => Number.isSafeInteger(x) && x >= 0) &&
        cached <= input && input + output === n, "Invalid input, cache, output or total.")
      // Cumulative thread totals and reasoning subtotals must never be added.
      const signature = JSON.stringify([thread, model, input, cached, output])
      if (receipts.has(id)) {
        check(receipts.get(id) === signature, "Conflicting response or ownership.")
        continue
      }
      receipts.set(id, signature)
      const row = byModel.get(model) ?? empty()
      row.responses++
      row.fresh += input - cached
      row.cached += cached
      row.output += output
      byModel.set(model, row)
      count++
    }
    check(count, "Missing per-response telemetry in a listed session. Report unmeasured.")
    for (const [model, counts] of byModel)
      rows.push({ role: index ? "helper-" + index : "lead", model, ...counts })
  }
  return { from, until, sessions: sessions.size, ...report(rows) }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [from, until, ...files] = process.argv.slice(2)
  try {
    const result = await measure(from, until, files)
    console.log(JSON.stringify(result, null, 2))
    if (result.estimatedCredits === null) process.exitCode = 2
  } catch (error) {
    console.error("Unmeasured:", error instanceof SyntaxError || error.code ? "Check local session data." : error.message)
    process.exitCode = 1
  }
}
