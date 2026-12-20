import { test, expect } from 'claude-code/testing'

test('the module answers its status command', async $ => {
  const result = await $.command.run({ command: 'autoeffort', args: 'status' })
  expect(result.text).toContain('AutoEffort 0.9.2')
})

const text = 'Fix the broken navbar in ui/app.ts\nThen implement a major feature in ui/app.ts'

test('the tool inventory activates delegation with a native Agent', async ($, on) => {
  on('tool.list', () => ({ value: [{ name: 'Agent' }] }))
  on('prompt.submit', (_, input) => input)
  await $.command.run({ command: 'autoeffort', args: 'agents auto' })
  const submission = await $.prompt.submit({ text, context: [], origin: { kind: 'composer' } })
  expect(submission.context?.join(' ')).toContain('[AE:routine]')
})

test('a failed worker launch releases the coordinator without duplicate work', async ($, on) => {
  on('tool.list', () => ({ value: [{ name: 'Agent' }] }))
  on('prompt.submit', (_, input) => input)
  on('turn.start', (_, input) => ({ turnId: input.turnId }))
  on('classic.Stop', () => ({}))
  let attempts = 0
  let edits = 0
  on('tool.call', async (_, input) => {
    if (input.tool === 'Agent') {
      const result = await $.agent.spawn({
        tool_use_id: input.tool_use_id, prompt: input.prompt, description: input.description,
        subagentType: 'fork', fork: true, background: false,
        parentModel: 'claude-opus-5-5', provider: { plugin: 'engine', tier: 'core' }
      })
      attempts++
      return { isError: true, result: result.deny, text: result.deny }
    }
    if (input.tool === 'Edit') edits++
    return { result: 'mock operation' }
  })
  await $.command.run({ command: 'autoeffort', args: 'agents auto' })
  await $.prompt.submit({ text, context: [], origin: { kind: 'composer' } })
  await $.turn.start({ turnId: 'parent', text })
  const attempt = { tool: 'Agent', description: 'Fix navbar', prompt: '[AE:routine] Fix navbar' }
  const first = await $.tool.call({ ...attempt, tool_use_id: 'first' })
  expect(first.text).toContain('did not start')
  const second = await $.tool.call({ ...attempt, tool_use_id: 'second' })
  expect(second.text).toContain('directly')
  expect(attempts).toBe(2)
  const stop = await $.classic.Stop({ stop_hook_active: false })
  expect(stop.block).toContain('directly')
  await $.tool.call({ tool: 'Edit', tool_use_id: 'handoff', file_path: 'ui/app.ts', old_string: 'a', new_string: 'b' })
  expect(edits).toBe(1)
  expect((await $.classic.Stop({ stop_hook_active: true })).block).toBeUndefined()
})

test('without the Agent tool the main session receives the original request', async ($, on) => {
  on('tool.list', () => ({ value: [{ name: 'Edit' }] }))
  on('prompt.submit', (_, input) => input)
  await $.command.run({ command: 'autoeffort', args: 'agents auto' })
  const submitted = await $.prompt.submit({ text, context: ['keep'], origin: { kind: 'composer' } })
  expect(submitted.context).toEqual(['keep'])
  const status = await $.command.run({ command: 'autoeffort', args: 'agents' })
  expect(status.text).toContain('using the main session')
})
