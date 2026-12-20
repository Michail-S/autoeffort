import test from 'node:test'
import assert from 'node:assert/strict'
import { register, planWorkers } from '../plugins/autoeffort/hooks/register.mjs'

const text = 'Fix the broken navbar in ui/app.ts\nThen implement a major feature in ui/app.ts'
const model = 'claude-opus-5-5'
const main = { turnId: 'turn-main' }

function memoryStore() {
  const entries = new Map()
  return {
    async get(key, options) {
      const entry = entries.get(key)
      const value = structuredClone(entry?.value)
      return options?.isVersioned ? { value, version: entry?.version ?? 0 } : value
    },
    async set(key, value, options) {
      const version = entries.get(key)?.version ?? 0
      if (options?.ifVersion !== undefined && version !== options.ifVersion) return { isSet: false, version }
      entries.set(key, { value: structuredClone(value), version: version + 1 })
      if (options?.ifVersion !== undefined) return { isSet: true, version: version + 1 }
    }
  }
}

async function start({ available = true, store, loadOnly = false } = {}) {
  const hooks = {}
  register((event, ...args) => {
    hooks[event] = args.at(-1)
    return { catch() {} }
  })
  const host = {
    store,
    session: { id: async () => 'session-a', root: async () => '/demo', turns: async () => 1, usage: async () => ({}) },
    command: { register: async () => {} },
    tool: { list: async () => available ? [{ name: 'Agent', mcp: false }] : [{ name: 'Edit', mcp: false }] },
    ui: { invalidate() {}, log() {} }
  }
  const tools = []
  const launches = []
  const edits = []
  let sequence = 0
  let index = 0
  const emit = (event, input, next = async () => ({})) => hooks[event](host, input, next)
  const command = async args => (await emit('command.run', { args })).text
  const stop = (stop_hook_active = false) => emit('classic.Stop', { stop_hook_active })
  const call = (tool, args, next) => emit('tool.call', { tool, tool_use_id: 'toolu_' + ++sequence, ...args }, next)

  async function step(ids = main, selected = model) {
    let effort
    const request = { ...ids, model: selected, effort: 'xhigh', index: ids === main ? index++ : 0, messageCount: 8 }
    const stream = emit('turn.step', request, async function* (sent) {
      effort = sent.effort
      yield 'response'
      return { answer: 'done', usage: { model: selected, input_tokens: 21, output_tokens: 4 } }
    })
    for await (const chunk of stream) assert.equal(chunk, 'response')
    return effort
  }

  function edit(agentId) {
    return call('Edit', { agentId, file_path: 'ui/app.ts', old_string: 'a', new_string: 'b' }, async () => {
      edits.push(agentId || 'main')
      return { result: 'edited' }
    })
  }

  function complete(ids = main) {
    return emit('turn.complete', { ...ids, reason: 'answer', answer: 'Finished.', isAborted: false, durationMs: 42 },
      async () => ({ text: 'Finished.' }))
  }

  function worker(key, options = {}) {
    const prompt = '[AE:' + key + '] Perform assigned work'
    const description = 'Handle ' + key
    const args = { prompt, description }
    if (options.explicit) Object.assign(args, { subagent_type: 'general-purpose', effort: 'medium' })
    return call('Agent', args, async input => {
      tools.push(input)
      if (options.toolDenied) return { deny: 'The user declined the tool.' }
      const agentId = 'worker-' + input.tool_use_id
      const spawn = {
        tool_use_id: input.tool_use_id,
        description,
        prompt: options.unstamped ? prompt : input.prompt,
        subagentType: options.fork ? 'fork' : input.subagent_type || 'general-purpose',
        provider: { plugin: 'engine', tier: 'core' },
        parentModel: model,
        permissionMode: 'auto',
        background: !!options.background,
        fork: !!options.fork
      }
      let effective
      const result = await emit('agent.spawn', spawn, async approved => {
        if (options.spawnDenied) return { deny: 'The host declined the worker.' }
        effective = approved
        return { agentId, model }
      })
      if (result.deny) {
        const reason = 'Subagent spawn denied by a plugin: ' + result.deny
        return { isError: true, text: reason, result: reason }
      }
      assert.ok(effective)
      if (options.detached) return { result: { status: 'async_launched', agentId }, text: 'Running in background.' }
      const ids = { agentId, turnId: agentId + '-turn' }
      await emit('turn.start', { ...ids, text: effective.prompt })
      const effort = await step(ids)
      launches.push({ key, agentId, effort, spawn: effective })
      assert.equal((await edit(agentId)).result, 'edited')
      await complete(ids)
      return { result: 'Done.', text: 'Done.' }
    })
  }

  if (store) await emit('session.start', { cwd: '/demo', isInteractive: true, surface: 'terminal' })
  const run = { tools, launches, edits, step, command, stop, worker, edit, complete, emit, call, host }
  if (loadOnly) return run
  const plan = planWorkers(text, 'balanced', 'auto')
  assert.deepEqual(plan.map(job => job.key), ['routine', 'major'])
  assert.deepEqual(plan[1].after, ['routine'])
  await command('agents auto')
  const submitted = await emit('prompt.submit', { text, context: [], origin: { kind: 'composer' } }, async input => input)
  if (!available) assert.deepEqual(submitted.context, [])
  await emit('turn.start', { ...main, text })
  assert.equal(await step(), available ? 'medium' : 'xhigh')
  const inspection = await call('Bash', { command: 'ls' }, async input => {
    assert.equal(input.command, 'ls')
    return { result: 'ui', isReadOnly: true }
  })
  assert.equal(inspection.result, 'ui')
  return run
}

async function verifyBoth(run) {
  assert.equal((await run.worker('major')).result, 'Done.')
  assert.deepEqual(run.launches.map(x => [x.key, x.effort]), [['routine', 'medium'], ['major', 'xhigh']])
  assert.deepEqual(run.edits, run.launches.map(x => x.agentId))
  assert.equal((await run.stop()).block, undefined)
  assert.equal((await run.complete()).text, 'Finished.')
  assert.match(await run.command('why'), /2\/2 workers/)
}

test('resolved background default is normalized and a genuinely completed group cannot be dispatched twice', async () => {
  const run = await start()
  assert.equal((await run.worker('routine', { explicit: true, background: true })).result, 'Done.')
  assert.equal(run.launches[0].spawn.background, false)
  assert.ok((await run.worker('routine')).deny)
  assert.equal(run.tools.length, 1)
  await verifyBoth(run)
  assert.equal(run.tools[1].subagent_type, 'general-purpose')
})

test('the original group tag and pinned tool ID survive loss of the appended marker', async () => {
  const run = await start()
  assert.equal((await run.worker('routine', { unstamped: true })).result, 'Done.')
  assert.equal(run.tools[0].subagent_type, 'general-purpose')
  assert.equal(run.launches[0].spawn.tool_use_id, run.tools[0].tool_use_id)
  await verifyBoth(run)
})

test('a rejected pinned fork does not consume the group and the corrected attempt unlocks its dependent', async () => {
  const run = await start()
  const first = await run.worker('routine', { explicit: true, fork: true })
  assert.ok(first.isError || first.deny)
  assert.deepEqual(run.launches, [])
  assert.equal((await run.worker('routine')).result, 'Done.')
  assert.notEqual(run.tools[0].tool_use_id, run.tools[1].tool_use_id)
  assert.equal(run.tools[1].subagent_type, 'general-purpose')
  await verifyBoth(run)
})

for (const attempts of [1, 2]) test('direct work is available after ' + attempts + ' local pre-launch refusal(s)', async () => {
  const run = await start()
  for (let i = 0; i < attempts; i++) {
    const result = await run.worker('routine', { fork: true })
    assert.ok(result.isError || result.deny)
  }
  assert.deepEqual(run.launches, [])
  assert.equal(await run.step(), 'xhigh')
  assert.equal((await run.edit()).result, 'edited')
  assert.deepEqual(run.edits, ['main'])
  assert.equal((await run.stop()).block, undefined)
  await run.complete()
  assert.doesNotMatch(await run.command('agents'), /· returned/)
})

test('a local rejection with no work gets at most one continuation and direct tools remain available', async () => {
  const run = await start()
  await run.worker('routine', { fork: true })
  assert.ok((await run.stop()).block)
  assert.equal((await run.stop(true)).block, undefined)
  assert.equal((await run.stop()).block, undefined)
  assert.equal(await run.step(), 'xhigh')
  assert.equal((await run.edit()).result, 'edited')
  assert.deepEqual(run.edits, ['main'])
})

for (const denial of ['toolDenied', 'spawnDenied']) test(denial + ' by a downstream authority never triggers automatic work', async () => {
  const run = await start()
  const result = await run.worker('routine', { [denial]: true })
  assert.ok(result.deny || result.isError)
  assert.equal((await run.stop()).block, undefined)
  assert.deepEqual(run.launches, [])
  assert.deepEqual(run.edits, [])
  assert.equal(run.tools.length, 1)
  await run.complete()
  assert.doesNotMatch(await run.command('agents'), /· returned/)
})

test('missing native Agent tool keeps the original request and main effort with no delegation lock', async () => {
  const run = await start({ available: false })
  assert.equal((await run.edit()).result, 'edited')
  assert.deepEqual(run.edits, ['main'])
  assert.equal((await run.stop()).block, undefined)
  assert.equal((await run.complete()).text, 'Finished.')
  assert.match(await run.command('agents'), /unavailable/i)
  assert.doesNotMatch(await run.command('why'), /workers/)
})

for (const late of [false, true]) test('detached worker returns ' + (late ? 'after' : 'before') + ' the parent and its usage persists once', async () => {
  const store = memoryStore()
  const run = await start({ store })
  const startResult = await run.worker('routine', { detached: true })
  assert.equal(startResult.result.status, 'async_launched')
  const { agentId } = startResult.result
  const ids = { agentId, turnId: 'late-child' }
  assert.match(await run.command('agents'), /background/)
  assert.equal((await run.stop()).block, undefined)
  assert.ok((await run.worker('routine')).deny)
  assert.ok((await run.worker('major')).deny)
  assert.equal(run.tools.length, 1)
  assert.equal((await run.stop()).block, undefined)
  if (late) {
    assert.match((await run.complete()).text, /background/i)
    assert.doesNotMatch(await run.command('summary global'), /Workers ·/)
  }
  await run.emit('turn.start', { ...ids, text: run.tools[0].prompt })
  assert.equal(await run.step(ids), 'medium')
  assert.equal((await run.edit(agentId)).result, 'edited')
  await run.complete(ids)
  await run.complete(ids)
  assert.deepEqual(run.edits, [agentId])
  assert.match(await run.command('agents'), /Implementation .*returned/)
  if (!late) {
    assert.ok((await run.worker('routine')).deny)
    assert.equal((await run.worker('major')).result, 'Done.')
    assert.equal((await run.stop()).block, undefined)
    assert.equal((await run.complete()).text, 'Finished.')
  }
  const saved = await start({ store, loadOnly: true })
  const workers = late ? 1 : 2
  assert.ok((await run.command('why')).includes(workers + '/2 workers returned'))
  for (const tier of ['global', 'project', 'session']) {
    const summary = await saved.command('summary ' + tier)
    assert.match(summary, /1 turn · 1 main request/)
    assert.match(summary, /21 input · 4 reported output tokens/)
    assert.ok(summary.includes('Workers · ' + workers * 21 + ' input · ' + workers * 4 + ' output tokens'), summary)
    assert.ok(summary.includes((workers + 1) + '/' + (workers + 1) + ' requests priced'), summary)
    assert.ok((await saved.command('history ' + tier)).includes(workers + '/2 workers returned'))
  }
})

test('a successful clarification does not disable recovery after a later launch error', async () => {
  const run = await start()
  await run.call('AskUserQuestion', {}, async () => ({ result: { answers: { feature: 'yes' } } }))
  assert.equal((await run.stop()).block, undefined)
  await run.worker('routine', { fork: true })
  assert.equal(await run.step(), 'xhigh')
  assert.equal((await run.edit()).result, 'edited')
})

test('a user refusal blocks automatic handoff and any subsequent worker dispatch', async () => {
  const run = await start()
  await run.call('Read', {}, async () => ({ deny: 'User declined.' }))
  assert.ok((await run.worker('routine')).deny)
  assert.equal(run.tools.length, 0)
  assert.ok((await run.edit()).deny)
  assert.equal((await run.stop()).block, undefined)
})

test('a pending launch keeps its group reserved only until the tool returns', async () => {
  const run = await start()
  await run.call('Agent', { prompt: '[AE:routine] Fix UI' }, async input => {
    const denied = await run.emit('agent.spawn', {
      tool_use_id: input.tool_use_id, subagentType: 'fork', fork: true, prompt: input.prompt
    })
    assert.ok(denied.deny)
    assert.match((await run.worker('routine')).deny, /still being checked/)
    assert.equal(run.tools.length, 0)
    return { result: denied.deny, isError: true }
  })
  assert.equal((await run.worker('routine')).result, 'Done.')
  await verifyBoth(run)
})

test('the initial successful work command is never requested again by Stop', async () => {
  const run = await start()
  const result = await run.call('Bash', { command: 'npm run format' }, async () => ({
    ref: 1, result: { stdout: 'formatted files' }, context: ['Earlier check']
  }))
  assert.equal(result.context[0], 'Earlier check')
  assert.equal((await run.stop()).block, undefined)
  assert.ok((await run.worker('routine')).deny)
  assert.equal(await run.step(), 'xhigh')
  assert.equal((await run.edit()).result, 'edited')
})

test('a continuation alone never counts as work and leaves pending groups visible', async () => {
  const run = await start()
  assert.ok((await run.stop()).block)
  assert.match((await run.complete()).text, /no successful main work tool/)
  assert.match(await run.command('agents'), /not started/)
  assert.doesNotMatch(await run.command('why'), /continued directly/)
})

test('Stop respects unanswered questions, an active stop hook, a downstream block and cancellation', async () => {
  const run = await start()
  await run.worker('routine', { fork: true })
  assert.equal((await run.emit('classic.Stop', { last_assistant_message: 'Which project should I use? ' })).block, undefined)
  assert.equal((await run.stop(true)).block, undefined)
  const blocked = { block: 'Existing constraint' }
  assert.deepEqual(await run.emit('classic.Stop', {}, async () => blocked), blocked)
  const cancelled = Object.assign(async () => ({}), { signal: { aborted: true } })
  assert.deepEqual(await run.emit('classic.Stop', {}, cancelled), {})
})

test('a possible worker error with no local rejection cannot trigger duplicate execution', async () => {
  const run = await start()
  await run.call('Agent', { prompt: '[AE:routine] Fix UI' }, async () => ({ isError: true, result: 'Lost the connection' }))
  assert.ok((await run.worker('routine')).deny)
  assert.equal(run.tools.length, 0)
  assert.equal((await run.stop()).block, undefined)
  assert.ok((await run.edit()).deny)
})

test('a temporary store outage cannot lose a late result while replaying pending writes', async () => {
  const store = memoryStore()
  const run = await start({ store })
  const { agentId } = (await run.worker('routine', { detached: true })).result
  const ids = { agentId, turnId: 'late-child' }
  const save = store.set
  store.set = async () => { throw Error('Offline') }
  await run.complete()
  await run.emit('turn.start', { ...ids, text: run.tools[0].prompt })
  await run.step(ids)
  await run.complete(ids)
  store.set = save
  await run.command('doctor')
  const saved = await start({ store, loadOnly: true })
  assert.match(await saved.command('summary global'), /Workers · 21 input · 4 output tokens/)
  assert.match(await saved.command('history session'), /1\/2 workers returned/)
})

test('handoff obeys the model ceiling and a one-turn effort override', async () => {
  const capped = await start()
  await capped.worker('routine', { fork: true })
  assert.equal(await capped.step(main, 'claude-sonnet-4-6'), 'high')
  const run = await start({ loadOnly: true })
  await run.command('agents auto')
  await run.command('next low')
  await run.emit('prompt.submit', { text, context: [] }, async input => input)
  await run.emit('turn.start', { ...main, text })
  assert.equal(await run.step(), 'low')
  await run.worker('routine', { fork: true })
  assert.equal(await run.step(), 'low')
  assert.equal((await run.edit()).result, 'edited')
})

test('a failed tool inventory cannot strand the main session in coordination mode', async () => {
  const run = await start({ loadOnly: true })
  run.host.tool.list = async () => { throw Error('Tool list unavailable') }
  await run.command('agents auto')
  const input = await run.emit('prompt.submit', { text, context: [] }, async value => value)
  assert.deepEqual(input.context, [])
  await run.emit('turn.start', { ...main, text })
  assert.equal(await run.step(), 'xhigh')
  assert.equal((await run.edit()).result, 'edited')
})

test('requesting the dependent after a local refusal opens a direct path instead of a dead end', async () => {
  const run = await start()
  await run.worker('routine', { fork: true })
  const attempt = await run.worker('major')
  assert.match(attempt.deny, /Continue the original request directly/)
  assert.equal(run.tools.length, 1)
  assert.equal(await run.step(), 'xhigh')
  assert.equal((await run.edit()).result, 'edited')
  assert.equal((await run.stop()).block, undefined)
})
