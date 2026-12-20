import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from '../plugins/autoeffort/hooks/register.mjs'

const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value))
const model = 'claude-opus-5-5'
const usage = n => ({
  model,
  input_tokens: 2 * n,
  output_tokens: n,
  cache_read_input_tokens: 3 * n,
  cache_creation_input_tokens: n
})

function database() {
  const records = new Map()
  const db = {
    locked: false,
    conflicts: 0,
    writes: 0,
    snapshot: () => JSON.stringify([...records]),
    async get(key, options = {}) {
      const entry = records.get(key)
      const value = clone(entry?.value)
      return options.isVersioned ? { value, version: entry?.version ?? 0 } : value
    },
    async set(key, value, options = {}) {
      db.writes++
      if (db.locked) throw Error('ELOCKED')
      const version = records.get(key)?.version ?? 0
      if (options.ifVersion !== undefined && options.ifVersion !== version) {
        db.conflicts++
        return { isSet: false, version }
      }
      records.set(key, { value: clone(value), version: version + 1 })
      if (options.ifVersion !== undefined) return { isSet: true, version: version + 1 }
    }
  }
  return db
}

let sequence = 0

async function launch(store, id = 'session-private-75', root = '/home/private-142') {
  const hooks = {}
  register((name, ...args) => {
    if (args[0]?.component !== 'Spinner') hooks[name] = args.at(-1)
    return { catch() {} }
  })
  const context = { id, root, turns: 0 }
  const host = {
    session: {
      id: async () => context.id,
      root: async () => context.root,
      turns: async () => context.turns,
      usage: async () => ({ cost: { usd: 14.75 } })
    },
    store,
    command: { register: async () => {} },
    clock: { now: async () => Date.now(), sleep: async () => {} },
    ui: {
      open: async () => ({ isPlaced: true }),
      resolve: () => ({ Text: p => p.children.join(''), Box: p => p.children }),
      close: async () => {},
      invalidate() {},
      log() {}
    }
  }
  const call = (name, event) => hooks[name](host, event, async () => ({}))
  const command = async args => (await call('command.run', { args })).text
  const press = key => call('ui.key', { key, requestId: 'autoeffort-control' })
  const draw = async () => {
    const lines = await call('ui.render', {
      component: 'Pane',
      requestId: 'autoeffort-control',
      props: { bodyColumns: 52, scroll: { bodyRows: 18 } }
    })
    return lines.join('\n')
  }
  const panel = async (tier = '') => {
    await command('stats ' + tier)
    return draw()
  }
  const resume = async id => {
    await hooks['session.load'](host, { id }, async () => {
      context.id = id
      return { id }
    })
  }
  const exit = () => call('session.end', { reason: 'exit' })
  async function turn(n, options = {}) {
    const turnId = options.id ?? 'turn-private-' + ++sequence
    const text = 'Fix typo in invoice-private-248'
    context.turns++
    await call('turn.start', { turnId, text })
    const sent = []
    const responses = options.steps ?? [usage(n)]
    for (const [index, answer] of responses.entries()) {
      const input = { turnId, model, index, effort: 'xhigh', ...options.request }
      const stream = hooks['turn.step'](host, input, async function* (request) {
        sent.push(request.effort)
        yield 'response'
        return { answer: 'done', usage: answer }
      })
      for await (const part of stream) assert.equal(part, 'response')
    }
    await call('turn.complete', {
      turnId,
      durationMs: 3000,
      answer: 'answer-private-880',
      reason: 'answer',
      usage: usage(n),
      ...options.complete
    })
    return sent
  }
  await call('session.start', { cwd: root, isInteractive: true, surface: 'terminal' })
  return { context, command, panel, turn, press, draw, resume, exit }
}

async function check(instance, tier, turns, output) {
  const text = await instance.command('summary ' + tier)
  assert.match(text, new RegExp(tier + ' · ' + turns + ' turns?\\b', 'i'))
  if (output !== undefined) assert.match(text, new RegExp('\\b' + output + ' reported output tokens\\b'))
}

test('resuming in a fresh process recovers all three scopes without storing raw identifiers', async () => {
  const db = database()
  const original = await launch(db)
  await original.command('test Build a website')
  await check(original, 'global', 0)
  assert.deepEqual(await original.turn(47), ['low'])
  const resumed = await launch(db)
  for (const tier of ['session', 'project', 'global']) {
    await check(resumed, tier, 1, 47)
    const page = await resumed.panel(tier)
    assert.match(page, new RegExp(tier, 'i'))
    assert.match(page, /\b1 turn\b/)
  }
  await resumed.turn(19)
  await check(original, 'global', 2, 66)
  assert.doesNotMatch(db.snapshot(), /private-|Fix typo|\/home\//)
})

test('a pre-upgrade session with prior prompts never converts its host ledger to recorded turns', async () => {
  const app = await launch(database())
  app.context.turns = 17
  const diagnostics = await app.command('doctor')
  assert.match(diagnostics, /17 session prompts/)
  assert.match(diagnostics, /14\.75/)
  await check(app, 'session', 0)
  await app.turn(9)
  await check(app, 'global', 1, 9)
  assert.doesNotMatch(await app.command('summary session'), /API estimate · \$14\.75/)
})

test('sessions in separate projects contribute to one global total and retain separate views', async () => {
  const db = database()
  const a = await launch(db, 'A', '/one')
  const b = await launch(db, 'B', '/one')
  const c = await launch(db, 'C', '/two')
  await a.turn(5)
  await b.turn(13)
  await c.turn(27)
  await check(a, 'global', 3, 45)
  await check(a, 'project', 2, 18)
  await check(b, 'session', 1, 13)
  await check(c, 'project', 1, 27)
  await check(await launch(db, 'D', '/three'), 'global', 3, 45)
  await check(await launch(db, 'E', '/three'), 'project', 0)
})

test('two simultaneous completions retry a conflicting write without losing or duplicating a turn', async () => {
  const db = database()
  const a = await launch(db, 'A')
  const b = await launch(db, 'B')
  await Promise.all([a.turn(19), b.turn(23)])
  assert.ok(db.conflicts > 0)
  await check(await launch(db, 'A'), 'project', 2, 42)
  await check(await launch(db, 'B'), 'global', 2, 42)
  await check(a, 'session', 1, 19)
  await check(b, 'session', 1, 23)
})

test('changing the current session or project without another startup selects the right counters', async () => {
  const app = await launch(database(), 'first', '/one')
  await app.turn(12)
  app.context.id = 'second'
  await check(app, 'session', 0)
  await app.turn(31)
  app.context.root = '/two'
  await check(app, 'project', 0)
  await app.turn(8)
  await check(app, 'session', 2, 39)
  await check(app, 'project', 1, 8)
  app.context.id = 'first'
  app.context.root = '/one'
  await check(app, 'session', 1, 12)
  await check(app, 'project', 2, 43)
  await check(app, 'global', 3, 51)
})

test('unsupported, numeric and absent effort, preview and routing off all count observed usage', async () => {
  const db = database()
  const app = await launch(db)
  assert.deepEqual(await app.turn(1, { request: { effort: undefined } }), [undefined])
  assert.deepEqual(await app.turn(2, { request: { effort: 2700 } }), [2700])
  const custom = { ...usage(4), model: 'tenant-private-448' }
  assert.deepEqual(await app.turn(4, {
    request: { model: custom.model }, steps: [custom], complete: { usage: custom }
  }), ['xhigh'])
  await app.command('shadow')
  assert.deepEqual(await app.turn(8), ['xhigh'])
  await app.command('off')
  assert.deepEqual(await app.turn(16), ['xhigh'])
  const resumed = await launch(db)
  await check(resumed, 'global', 5, 31)
  assert.match(await resumed.panel('session'), /\b5 turns\b/)
  assert.doesNotMatch(db.snapshot(), /private-/)
})

test('the full turn report supersedes step data and missing reports fall back to observed usage', async () => {
  const db = database()
  const app = await launch(db)
  await app.turn(17, { steps: [usage(3), usage(14)] })
  await app.turn(13, { steps: [null] })
  await app.turn(11, { steps: [] })
  await app.turn(10, { steps: [usage(4), usage(6)], complete: { usage: undefined } })
  await check(await launch(db), 'global', 4, 51)
})

test('unreported and incomplete token counts are distinguishable from a measured zero', async () => {
  const db = database()
  const app = await launch(db)
  await app.turn(0, { steps: [null], complete: { usage: undefined } })
  const first = await app.command('summary global')
  assert.match(first, /Usage reported for 0\/1/)
  assert.doesNotMatch(first, /0 reported output tokens/)
  await app.turn(0)
  assert.match(await app.command('summary global'), /0 reported output tokens/)
  await app.turn(9, { steps: [usage(9), null], complete: { usage: undefined } })
  const resumed = await launch(db)
  await check(resumed, 'session', 3, 9)
  assert.match(await resumed.command('summary session'), /Usage reported for 2\/3 turns · partial data/)
})

test('replaying a recent turn after restart counts it only once in each view', async () => {
  const db = database()
  const options = { id: 'turn-private-replay' }
  await (await launch(db)).turn(37, options)
  const next = await launch(db)
  await next.turn(37, options)
  await next.turn(5)
  for (const tier of ['session', 'project', 'global']) await check(next, tier, 2, 42)
})

test('a locked store leaves the turn available to retry after a different session writes', async () => {
  const db = database()
  const a = await launch(db, 'A')
  const b = await launch(db, 'B')
  db.locked = true
  const before = db.writes
  assert.deepEqual(await a.turn(15), ['low'])
  assert.ok(db.writes > before)
  assert.match(await a.command('doctor'), /Storage unavailable.*1 pending/)
  db.locked = false
  await b.turn(3)
  await a.turn(11)
  await check(await launch(db, 'A'), 'session', 2, 26)
  await check(await launch(db, 'B'), 'global', 3, 29)
})

test('keyboard customization survives restart, filters pages and leaves the collected data intact', async () => {
  const db = database()
  const app = await launch(db)
  await app.turn(15)
  await app.panel()
  await app.press('c')
  for (const key of ['right', 'down', 'right', 'right', 'down', 'left', 'down', 'down', 'down', 'down', 'left', 's']) await app.press(key)
  const reopened = await launch(db)
  const tokens = await reopened.panel()
  assert.match(tokens, /Tokens.*Project/)
  assert.match(tokens, /Main output +15/)
  assert.doesNotMatch(tokens, /Cache reads|Cache writes/)
  await reopened.press('left')
  assert.match(await reopened.draw(), /Effort/)
  assert.doesNotMatch(await reopened.draw(), /API estimate/)
  const text = await reopened.command('summary')
  assert.match(text, /Project · 1 turn/)
  assert.doesNotMatch(text, /\$|cache read/)
  await reopened.press('c')
  await reopened.press('right')
  await reopened.press('c')
  assert.match(await reopened.panel(), /Tokens.*Project/)
  await reopened.press('c')
  for (const key of ['down', 'down', 'right', 'return']) await reopened.press(key)
  await reopened.press('left')
  assert.match(await reopened.draw(), /API estimate/)
  await reopened.press('t')
  assert.match(await reopened.draw(), /Cost.*Session/)
  assert.match(await (await launch(db)).panel('global'), /Tokens.*Global/)
})

test('clearing one session preserves every aggregate and other session', async () => {
  const db = database()
  const one = await launch(db, 'one')
  const two = await launch(db, 'two')
  await one.turn(5)
  await two.turn(8)
  await one.command('clearstats')
  await check(await launch(db, 'one'), 'session', 0)
  await check(two, 'session', 1, 8)
  await check(one, 'project', 2, 13)
  await check(two, 'global', 2, 13)
  assert.match(await one.command('history'), /No recorded/)
  await one.turn(15)
  await check(one, 'session', 1, 15)
  await check(one, 'global', 3, 28)
})

test('session.load clears private continuity but honors a new override after resume', async () => {
  const a = await launch(database(), 'old')
  await a.turn(7)
  await a.resume('other')
  assert.match(await a.command('why'), /No eligible/)
  await a.command('next high')
  assert.deepEqual(await a.turn(40), ['high'])
  await a.resume('old')
  await check(a, 'session', 1, 7)
  await check(a, 'global', 2, 47)
})

test('ten simultaneous writers save every turn before exit', async () => {
  const db = database()
  const apps = await Promise.all(Array.from({ length: 10 }, (_, i) => launch(db, 'burst-' + i)))
  await Promise.all(apps.map((app, i) => app.turn(i + 1)))
  await check(await launch(db), 'global', 10, 55)
})

test('shutdown retries pending changes and a damaged store is preserved', async () => {
  const db = database()
  const app = await launch(db)
  db.locked = true
  await app.turn(12)
  db.locked = false
  await app.exit()
  await check(await launch(db), 'global', 1, 12)
  await db.set('usage-v1', { format: 999 })
  const original = db.snapshot()
  const next = await launch(db)
  assert.match(await next.command('summary'), /totals unavailable.*store preserved/)
  await next.turn(18)
  assert.match(await next.command('doctor'), /store preserved.*pending/)
  assert.equal(db.snapshot(), original)
})

test('recent details can expire without resetting global counters', async () => {
  const db = database()
  const app = await launch(db)
  for (let i = 0; i < 130; i++) {
    app.context.root = '/private-project-' + i
    await app.turn(1)
  }
  const fresh = await launch(db, 'new', '/private-project-0')
  await check(fresh, 'global', 130, 130)
  assert.match(await fresh.panel('project'), /older records expired/)
  assert.match(await fresh.command('doctor'), /2 older scope records retired/)
  assert.equal((await fresh.command('history global')).split('\n').length, 24)
})
