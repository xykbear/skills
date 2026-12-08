#!/usr/bin/env node
// Brood ledger + dispatch helper for opencode.
// Zero dependencies. Talks to the local opencode server through `opencode api`.
import { spawnSync } from 'node:child_process'
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, statSync, writeSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'

const PROG = 'brood'
// Roles differ only in what they may do to the workspace, never in what they own.
const ROLE_DENY = {
  verifier: [
    { action: 'shell', resource: '*', effect: 'deny' },
    { action: 'webfetch', resource: '*', effect: 'deny' },
    { action: 'websearch', resource: '*', effect: 'deny' },
    { action: 'external_directory', resource: '*', effect: 'deny' },
  ],
  runner: [
    { action: 'edit', resource: '*', effect: 'deny' },
    { action: 'write', resource: '*', effect: 'deny' },
    { action: 'webfetch', resource: '*', effect: 'deny' },
    { action: 'websearch', resource: '*', effect: 'deny' },
    { action: 'external_directory', resource: '*', effect: 'deny' },
  ],
}
const ROLE_AGENT = { author: 'general', verifier: 'explore', runner: 'general' }
const HANDOVER_FIELDS = [
  { key: '范围', en: ['scope'] },
  { key: '产物', en: ['artifact', 'deliverable'] },
  { key: '约束', en: ['constraint', 'constraints'] },
  { key: '校验', en: ['verify', 'verification', 'check'] },
]

class BroodError extends Error {
  constructor(msg, code = 1) {
    super(msg)
    this.code = code
  }
}

// Throw instead of exiting so callers (doctor) can report and continue.
function die(msg, code = 1) {
  throw new BroodError(msg, code)
}

function api(method, p, body) {
  const args = ['api', method, p]
  if (body !== undefined) args.push('--data', JSON.stringify(body))
  const r = spawnSync('opencode', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 60000 })
  if (r.error) die(`cannot run opencode: ${r.error.message}`)
  if (r.status !== 0) {
    const detail = `${r.stderr || ''}${r.stdout || ''}`.trim().slice(-800)
    die(`opencode api ${method} ${p} failed (exit ${r.status})\n${detail}`)
  }
  const out = (r.stdout || '').trim()
  if (!out) return null
  try {
    return JSON.parse(out)
  } catch {
    die(`expected JSON from ${p}, got: ${out.slice(0, 200)}`)
  }
}

function stateDir() {
  return process.env.BROOD_STATE || path.join(homedir(), '.local', 'state', 'brood')
}

function parentID() {
  const id = process.env.OPENCODE_SESSION_ID
  if (!id) die('OPENCODE_SESSION_ID is not set; pass --parent <sessionID>')
  return id
}

function projectKey(sessionID) {
  const info = api('GET', `/api/session/${sessionID}`)?.data
  if (!info?.projectID) die(`cannot resolve projectID for session ${sessionID} (API drift?)`)
  return info.projectID
}

function ledgerPath(pkey) {
  const dir = stateDir()
  mkdirSync(dir, { recursive: true })
  return path.join(dir, `${pkey}.jsonl`)
}

function readLedger(pkey) {
  const file = ledgerPath(pkey)
  if (!existsSync(file)) return []
  const rows = []
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue
    try {
      rows.push(JSON.parse(line))
    } catch {
      // ignore a torn line; append-only writes are not transactional
    }
  }
  return rows
}

function appendLedger(pkey, rec) {
  appendFileSync(ledgerPath(pkey), `${JSON.stringify({ ts: Date.now(), ...rec })}\n`)
}

function foldAgents(rows) {
  const byID = new Map()
  for (const r of rows) {
    if (r.type === 'spawn') {
      byID.set(r.sessionID, { ...r, retired: false, retires: [], started: false })
    } else if (r.type === 'started') {
      const a = byID.get(r.sessionID)
      if (a) a.started = true
    } else if (r.type === 'retire') {
      const a = byID.get(r.sessionID)
      if (a) {
        a.retired = true
        a.retires.push(r.why || '')
      }
    }
  }
  return [...byID.values()]
}

function parseArgs(argv) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) {
      out._.push(a)
      continue
    }
    const key = a.slice(2)
    const eq = key.indexOf('=')
    if (eq > -1) {
      out[key.slice(0, eq)] = key.slice(eq + 1)
      continue
    }
    const next = argv[i + 1]
    if (next !== undefined && !next.startsWith('--')) {
      out[key] = next
      i++
    } else {
      out[key] = true
    }
  }
  return out
}

function msgText(m) {
  if (typeof m.text === 'string') return m.text
  if (typeof m.content === 'string') return m.content
  if (Array.isArray(m.content)) {
    return m.content
      .map((c) => (typeof c === 'string' ? c : c?.text || ''))
      .filter(Boolean)
      .join('\n')
  }
  return ''
}

function sliceContext(sessionID, turns, maxChars) {
  const data = api('GET', `/api/session/${sessionID}/context`)?.data
  if (!Array.isArray(data)) die('context endpoint returned no data array (API drift?)')
  const msgs = data.filter((m) => ['user', 'assistant', 'synthetic'].includes(m.type))
  // turns counts user-anchored rounds, not raw messages, so a tail of notes or
  // assistant chunks cannot silently shrink the carried history.
  let start = 0
  const userIdx = msgs.map((m, i) => (m.type === 'user' ? i : -1)).filter((i) => i >= 0)
  if (userIdx.length > turns) start = userIdx[userIdx.length - turns]
  const keep = msgs
    .slice(start)
    .map((m) => ({
      who: m.type === 'assistant' ? 'coordinator' : m.type === 'synthetic' ? 'note' : 'user',
      text: msgText(m).trim(),
    }))
    .filter((m) => m.text)
  let text = keep.map((m) => `[${m.who}]\n${m.text}`).join('\n\n')
  if (text.length > maxChars) text = `...[truncated]\n${text.slice(-maxChars)}`
  return text
}

// ---------- commands ----------

function cmdDoctor() {
  const checks = []
  const ok = (name, detail = '') => checks.push({ name, ok: true, detail })
  const bad = (name, detail = '') => checks.push({ name, ok: false, detail })

  const oc = spawnSync('opencode', ['--version'], { encoding: 'utf8' })
  oc.status === 0 ? ok('opencode cli', oc.stdout.trim()) : bad('opencode cli', oc.stderr?.trim())

  try {
    const info = api('GET', '/api/info')
    ok('server', JSON.stringify(info?.data ?? info).slice(0, 120))
  } catch (e) {
    bad('server', e.message)
  }

  const spec = (() => {
    try {
      return api('GET', '/openapi.json')
    } catch (e) {
      bad('openapi spec', e.message)
      return null
    }
  })()
  const need = [
    ['/api/session', 'post'],
    ['/api/session/{sessionID}/prompt', 'post'],
    ['/api/session/{sessionID}/synthetic', 'post'],
    ['/api/session/{sessionID}/context', 'get'],
    ['/api/session/{sessionID}', 'patch'],
  ]
  if (spec) {
    for (const [p, verb] of need) {
      const present = Boolean(spec?.paths?.[p]?.[verb])
      present ? ok(`endpoint ${verb.toUpperCase()} ${p}`) : bad(`endpoint ${verb.toUpperCase()} ${p}`, 'missing')
    }
  }

  try {
    const file = path.join(stateDir(), '.doctor-probe')
    mkdirSync(stateDir(), { recursive: true })
    appendFileSync(file, 'ok\n')
    ok('ledger dir', stateDir())
  } catch (e) {
    bad('ledger dir', e.message)
  }

  for (const c of checks) console.log(`${c.ok ? 'ok  ' : 'FAIL'} ${c.name}${c.detail ? `  ${c.detail}` : ''}`)
  if (checks.some((c) => !c.ok)) die('doctor found failing checks; do not dispatch until fixed', 2)
}

function cmdSpawn(args) {
  const parent = args.parent || parentID()
  const module = args.module
  const state = args.state
  const briefRel = args.card || args.brief
  // Validate everything before touching the server: a half-created child with no
  // ledger entry is worse than a refusal.
  if (!module || !state) die('spawn requires --module and --state')
  if (!briefRel || briefRel === true) die('spawn requires --card <file> (a four-section card)')
  if (!/^[a-z0-9_]+$/.test(String(module))) die('--module must be lowercase letters, digits, underscores')
  if (!/^[a-z0-9_]+$/.test(String(state))) die('--state must be lowercase letters, digits, underscores')
  const brief = path.resolve(String(briefRel))
  if (!existsSync(brief) || !statSync(brief).isFile()) die(`card not found: ${brief}`)
  // One format for both uses: a card handed to this author, or a predecessor's
  // card for the next generation. Same four sections, same gate.
  checkHandover(brief)
  const role = ['author', 'verifier', 'runner'].includes(args.role) ? args.role : 'author'
  if (args.role && args.role !== role) die(`unknown --role: ${args.role} (use author | verifier | runner)`)
  const agent = String(args.agent || ROLE_AGENT[role])
  const carry = String(args.carry || 'none')
  let maxChars = 12000
  if (args['max-chars'] !== undefined) {
    if (typeof args['max-chars'] !== 'string') die('--max-chars needs a positive integer')
    const n = Number(args['max-chars'])
    if (!Number.isInteger(n) || n <= 0) die('--max-chars needs a positive integer')
    maxChars = n
  }

  let cardPath = null
  if (carry.startsWith('tail:')) {
    const turns = Number(carry.slice(5))
    if (!Number.isFinite(turns) || turns <= 0) die('--carry tail:N needs a positive N')
  } else if (carry.startsWith('card:')) {
    cardPath = path.resolve(carry.slice(5))
    if (!existsSync(cardPath)) die(`handover card not found: ${cardPath}`)
    checkHandover(cardPath)
  } else if (carry !== 'none') {
    die(`unknown --carry value: ${carry} (use none | tail:N | card:<file>)`)
  }

  const pkey = projectKey(parent)
  const lock = acquireLock(pkey, module)
  let sid
  try {
    const agents = foldAgents(readLedger(pkey))
    const gen = agents.filter((a) => a.module === module).reduce((m, a) => Math.max(m, a.gen || 0), 0) + 1
    const title = `${module}_v${gen}_${state}`

    const body = { parentID: parent, title, agent }
    const perms = [...(ROLE_DENY[role] || [])]
    if (!isInside(process.cwd(), brief)) {
      // Every role still has to read its own card, including authors.
      perms.push({ action: 'external_directory', resource: brief, effect: 'allow' })
      perms.push({ action: 'external_directory', resource: `${path.dirname(brief)}/**`, effect: 'allow' })
    }
    if (perms.length) body.permissions = perms
    const session = api('POST', '/api/session', body)?.data
    if (!session?.id) die(`session creation returned no id: ${JSON.stringify(session)}`)
    sid = session.id

    // Record before prompting: if the prompt call fails, the child still exists
    // and must be visible in the ledger.
    appendLedger(pkey, {
      type: 'spawn',
      sessionID: sid,
      title,
      module,
      gen,
      state,
      role,
      agent,
      card: brief,
      carry,
      predecessor: cardPath,
      parentID: parent,
      pending: true,
    })

    if (carry.startsWith('tail:')) {
      const text = sliceContext(parent, Number(carry.slice(5)), maxChars)
      if (!text) die('carry requested but parent context produced no text')
      api('POST', `/api/session/${sid}/synthetic`, {
        text,
        description: 'Carried context from coordinator',
        resume: false,
      })
    }

    const lines = [`Read the card at ${brief} and execute it.`]
    if (cardPath) lines.push(`Your predecessor's card is at ${cardPath}; read it before starting.`)
    lines.push(
      {
        author: 'You are the author: you own the write scope in the card and nothing else.',
        verifier: 'You are the verifier: never edit files. Read-only; report defects with evidence (path:line).',
        runner: 'You are the runner: you may execute commands to measure, but must not edit or create files.',
      }[role],
    )
    if (role === 'author') {
      lines.push('Keep the deliverable on disk; the coordinator reads paths, not pasted reports.')
      lines.push('When done reply in <=10 lines: what changed (paths), how you verified (command + result), and what the coordinator must know next.')
    } else if (role === 'runner') {
      lines.push('Reply in <=10 lines: commands run with their results, defects found, and anything you could not check.')
    } else {
      lines.push('Reply in <=10 lines: defects found with evidence, and what you could not check.')
    }
    api('POST', `/api/session/${sid}/prompt`, { text: lines.join('\n') })
    appendLedger(pkey, { type: 'started', sessionID: sid })
  } finally {
    releaseLock(lock)
  }

  console.log(`${sid}`)
  console.log('result will arrive as a background-result when the child goes idle')
}

function isInside(dir, target) {
  const rel = path.relative(dir, target)
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel)
}

function acquireLock(pkey, module) {
  const file = path.join(stateDir(), `${pkey}.${module}.lock`)
  const deadline = Date.now() + 3000
  for (;;) {
    try {
      mkdirSync(stateDir(), { recursive: true })
      const fd = openSync(file, 'wx')
      writeSync(fd, JSON.stringify({ pid: process.pid, ts: Date.now() }))
      closeSync(fd)
      return file
    } catch (e) {
      if (e.code !== 'EEXIST') die(`cannot take spawn lock: ${e.message}`)
      if (lockIsStale(file)) {
        rmSync(file, { force: true })
        continue
      }
      if (Date.now() > deadline) die(`another spawn for ${module} is in flight (lock: ${file})`)
      spinWait(50)
    }
  }
}

// A lock left by a killed process would otherwise block this module forever.
function lockIsStale(file) {
  let info
  try {
    info = JSON.parse(readFileSync(file, 'utf8') || '{}')
  } catch {
    return true
  }
  if (typeof info.ts === 'number' && Date.now() - info.ts > 60_000) return true
  if (typeof info.pid === 'number') {
    try {
      process.kill(info.pid, 0)
      return false
    } catch (e) {
      return e.code === 'ESRCH'
    }
  }
  return true
}

function spinWait(ms) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    // bounded busy wait keeps the script dependency-free and synchronous
  }
}

function releaseLock(file) {
  try {
    rmSync(file, { force: true })
  } catch {
    // a stale lock only costs a retry on the next spawn
  }
}

function cmdList(args) {
  const pkey = projectKey(args.parent || parentID())
  const agents = foldAgents(readLedger(pkey))
  const rows = agents
    .filter((a) => (args.all ? true : !a.retired))
    .sort((a, b) => a.module.localeCompare(b.module) || a.gen - b.gen)
  if (!rows.length) {
    console.log('no agents recorded')
    return
  }
  for (const a of rows) {
    let live = 'gone'
    try {
      const info = api('GET', `/api/session/${a.sessionID}`)?.data
      live = info ? info.outcome || (info.time?.idle != null ? 'idle' : 'running') : 'gone'
    } catch {
      live = 'gone'
    }
    const flags = [a.retired ? 'retired' : a.started === false ? 'unstarted' : live]
      .filter(Boolean)
      .join(',')
    console.log(`${a.title.padEnd(34)} ${a.role.padEnd(9)} ${flags.padEnd(12)} ${a.sessionID}`)
    if (a.retired && a.retires[0]) console.log(`  retired because: ${a.retires[0]}`)
    console.log(`  card: ${a.card || a.brief || '(none)'}`)
  }
}

function cmdNote(args) {
  const [sid] = args._
  if (!sid || args._.length < 2) die('note requires <sessionID> <text>')
  const text = args._.slice(1).join(' ')
  api('POST', `/api/session/${sid}/synthetic`, { text, resume: false })
  appendLedger(projectKey(args.parent || parentID()), { type: 'note', sessionID: sid, text })
  console.log(`queued note for ${sid}`)
}

function cmdRetire(args) {
  const [sid] = args._
  if (!sid) die('retire requires <sessionID>')
  const why = String(args.why || '')
  if (!why) die('retire requires --why "<reason>" so the ledger stays auditable')
  const pkey = projectKey(args.parent || parentID())
  const agent = foldAgents(readLedger(pkey)).find((a) => a.sessionID === sid)
  if (!agent) die(`no ledger entry for ${sid}`)
  api('PATCH', `/api/session/${sid}`, { title: `${agent.title} [retired]` })
  appendLedger(pkey, { type: 'retire', sessionID: sid, why })
  console.log(`retired ${agent.title}`)
}

function checkHandover(file) {
  const text = readFileSync(file, 'utf8')
  // Match section labels by line start, so "verifier" cannot satisfy "verify"
  // and a sentence that merely mentions 校验 mid-line does not count.
  const labels = text
    .split('\n')
    .map((line) =>
      line
        .replace(/^#{1,6}\s*/, '')
        .replace(/^\s*[-*+]\s+/, '')
        .replace(/^\s*\d+[.)]\s+/, '')
        .replace(/\*\*|__/g, '')
        .trim()
        .toLowerCase(),
    )
    .filter(Boolean)
  const matches = (label, f) =>
    label.startsWith(f.key) || f.en.some((w) => new RegExp(`^${w}\\b`, 'i').test(label))
  const missing = HANDOVER_FIELDS.filter((f) => !labels.some((l) => matches(l, f)))
  if (missing.length) {
    for (const f of missing) console.log(`missing section: ${f.key} (or "${f.en.join('"/"')}")`)
    die(`card incomplete (${missing.length} section(s) missing; use "## 范围" style headings)`, 3)
  }
  return true
}

function cmdHandover(args) {
  const file = args._[0] || args.check
  if (!file || file === true) die('handover requires <file>')
  const resolved = path.resolve(String(file))
  if (!existsSync(resolved)) die(`handover card not found: ${resolved}`)
  checkHandover(resolved)
  console.log('handover card complete: scope / artifacts / constraints / verification')
}

function cmdHelp() {
  console.log(`usage: node ${PROG}.mjs <command> [flags]

  doctor                    probe local API endpoints and ledger dir
  spawn --module M --state S --card FILE [--role author|verifier|runner] [--agent NAME]
        [--carry none|tail:N|card:FILE] [--max-chars N] [--parent SESSION]
        --brief is an alias for --card
  list [--all]              recorded agents, live status, cards
  note <sessionID> <text>   queue a non-user note for a running child
  retire <sessionID> --why "reason"
  handover --check FILE     verify a card has all four sections

env: OPENCODE_SESSION_ID (coordinator), BROOD_STATE (ledger dir)`)
}

const [cmd, ...rest] = process.argv.slice(2)
const args = parseArgs(rest)

try {
  switch (cmd) {
    case 'doctor':
      cmdDoctor()
      break
    case 'spawn':
      cmdSpawn(args)
      break
    case 'list':
      cmdList(args)
      break
    case 'note':
      cmdNote(args)
      break
    case 'retire':
      cmdRetire(args)
      break
    case 'handover':
      cmdHandover(args)
      break
    case undefined:
    case 'help':
    case '--help':
      cmdHelp()
      break
    default:
      die(`unknown command: ${cmd} (try help)`)
  }
} catch (e) {
  console.error(`${PROG}: ${e.message}`)
  process.exit(e.code || 1)
}
