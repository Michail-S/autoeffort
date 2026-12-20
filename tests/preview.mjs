import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const load = (path, encoding = 'utf8') => readFileSync(new URL('../' + path, import.meta.url), encoding)
const html = load('docs/index.html')
const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
const digest = data => createHash('sha256').update(data).digest('base64')

test('the standalone demo includes the shipped router and pins its script hash', () => {
  const router = load('plugins/autoeffort/hooks/register.mjs')
  const manifest = JSON.parse(load('plugins/autoeffort/.claude-plugin/plugin.json'))
  const icon = load('plugins/autoeffort/.claude-plugin/icon.png', 'base64')
  assert.ok(html.includes('v' + manifest.version + '</span>'))
  assert.ok(script.includes(router))
  assert.equal(html.split('data:image/png;base64,' + icon).length, 3)
  assert.ok(html.includes("script-src 'sha256-" + digest(script) + "'"))
  assert.ok(html.includes("connect-src 'none'"))
  assert.doesNotMatch(html, /(?:src|href)=["'](?:https?:)?\/\//i)
  assert.doesNotMatch(script, /\b(?:fetch|eval|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/)
})

class Element {
  constructor(tag, data = {}) {
    this.tagName = tag.toUpperCase()
    this.dataset = data
    this.style = {}
    this.children = []
    this.events = {}
    this.attributes = {}
    this.clientWidth = 510
    this.hidden = false
    this.value = ''
  }
  append(...args) {
    this.children.push(...args)
  }
  replaceChildren(...args) {
    this.children = args
  }
  setAttribute(key, value) {
    this.attributes[key] = value
  }
  focus() {}
  get textContent() {
    return this.children.map(c => typeof c === 'string' ? c : c.textContent).join('')
  }
  set textContent(value) {
    this.children = [value]
  }
  addEventListener(name, fn) {
    this.events[name] = fn
  }
  click() {
    return this.events.click()
  }
}

let session = 0

async function demo(t) {
  const elements = new Map()
  for (const [, tag, id] of html.matchAll(/<(\w+) [^>]*?\bid="([^"]+)"/g)) {
    assert.ok(!elements.has(id), 'Duplicate id ' + id)
    elements.set(id, new Element(tag))
  }
  const get = id => {
    assert.ok(elements.has(id), 'Missing id ' + id)
    return elements.get(id)
  }
  const buttons = { key: [], prompt: [] }
  for (const [, key, value] of html.matchAll(/<button data-(key|prompt)="([^"]+)"/g)) {
    buttons[key].push(new Element('button', { [key]: value }))
  }
  const doc = new Element('document')
  doc.getElementById = get
  doc.createElement = tag => new Element(tag)
  doc.querySelectorAll = selector => buttons[selector.slice(6, -1)]
  const browser = new Element('window')
  const globals = {
    document: doc,
    window: browser,
    getComputedStyle: () => ({ fontSize: '14px' })
  }
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old)
      else delete globalThis[key]
    })
  }
  const url = 'data:text/javascript;base64,' + Buffer.from(script).toString('base64')
  await import(url + '#' + ++session)
  assert.match(get('screen').textContent, /AutoEffort/)
  const button = key => buttons.key.find(b => b.dataset.key === key)
  const press = key => button(key).click()
  const keyboard = (key, target = get('screen'), modifiers = {}) =>
    doc.events.keydown({ key, target, preventDefault() {}, ...modifiers })
  const rows = () => get('screen').children[0].children.map(row => row.textContent)
  return { get, button, press, keyboard, rows, examples: buttons.prompt, browser }
}

test('compare worker plans, apply Auto, cancel edits and reset the demo', async t => {
  const { get, press, examples } = await demo(t)
  assert.equal(get('route').textContent, 'Extra high effort')
  await get('compare').click()
  assert.match(get('alternative').textContent, /Quick fixes .*Medium effort/)
  assert.match(get('alternative').textContent, /Complex work .*Extra high effort/)
  await get('compare').click()
  assert.equal(get('alternative').hidden, true)
  await press('down')
  await press('right')
  await press('esc')
  assert.match(get('screen').textContent, /With agents +‹ Off/)
  for (const key of ['down', 'right', 'return']) await press(key)
  assert.match(get('route').textContent, /2 workers/)
  await get('compare').click()
  assert.match(get('alternative').textContent, /One session · Extra high effort/)
  await examples[1].click()
  assert.equal(get('route').textContent, 'Low effort')
  await examples[3].click()
  assert.equal(get('route').textContent, 'Extra high effort')
  await get('reset').click()
  assert.match(get('screen').textContent, /With agents +‹ Off/)
  assert.equal(get('compare').attributes['aria-expanded'], 'false')
})

test('sample statistics support keyboard navigation, cost assumptions and narrow screens', async t => {
  const { get, keyboard, rows, browser } = await demo(t)
  await get('stats').click()
  assert.equal(get('stats').attributes['aria-pressed'], 'true')
  assert.match(rows()[0], /Effort/)
  assert.match(get('screen').textContent, /turns/)
  await keyboard('ArrowRight')
  assert.match(rows()[0], /Cost/)
  assert.match(get('screen').textContent, /\+50%/)
  await keyboard('ArrowUp')
  assert.match(get('screen').textContent, /\+60%/)
  for (const title of ['Tokens', 'History', 'Workers']) {
    await keyboard('ArrowRight')
    assert.ok(rows()[0].includes(title))
  }
  assert.match(get('screen').textContent, /returned/)
  await keyboard('Enter')
  assert.match(get('screen').textContent, /Priority/)
  get('screen').clientWidth = 226
  await browser.events.resize()
  assert.ok(rows().every(row => row.length <= 26))
  assert.ok(rows().some(row => row.startsWith('› ')))
})

test('the demo separates projects and resumed sessions and offers keyboard-only customization', async t => {
  const { get, button, press, keyboard, rows } = await demo(t)
  const check = (scope, count) => {
    const text = rows().join('\n')
    assert.ok(text.includes(scope), text)
    assert.ok(text.includes(count + ' turns'), text)
  }
  assert.ok(button('t').hidden && button('c').hidden)
  await keyboard('G')
  assert.ok(!button('t').hidden && !button('c').hidden)
  check('Global', 13)
  await press('t')
  check('Project', 12)
  await keyboard('T')
  check('Session', 11)
  await keyboard('t')
  check('Global', 13)
  await keyboard('C')
  assert.match(rows()[0], /Customize/)
  assert.equal(get('stats').attributes['aria-pressed'], 'true')
  assert.ok(!button('s').hidden && button('t').hidden)
  await keyboard('Enter')
  check('Global', 13)
  await press('c')
  await press('s')
  assert.ok(button('s').hidden)
  check('Global', 13)
  await get('reset').click()
  await get('stats').click()
  check('Global', 13)
})

test('the text field keeps editing keys and clears stale comparisons', async t => {
  const { get, keyboard, rows } = await demo(t)
  const input = get('input')
  const before = rows()
  await keyboard('ArrowDown', input)
  await keyboard('s', input)
  await keyboard('t', input)
  await keyboard('c', input)
  await keyboard('Enter', input)
  assert.deepEqual(rows(), before)
  await get('compare').click()
  input.value = 'Fix the typo in the footer'
  input.events.input()
  assert.equal(get('alternative').hidden, true)
  assert.equal(get('compare').hidden, true)
  await keyboard('Enter', input, { ctrlKey: true })
  assert.equal(get('route').textContent, 'Low effort')
  input.value = '/usage'
  await get('test').click()
  assert.match(get('route').textContent, /pass through/)
  assert.ok(get('compare').hidden && get('alternative').hidden)
  input.value = '  '
  await get('test').click()
  assert.equal(get('route').textContent, 'Enter a request')
  assert.equal(get('compare').hidden, true)
})

test('canceling dashboard changes keeps the uncommitted agent setting intact', async t => {
  const { get, keyboard, button, press, rows } = await demo(t)
  for (const key of ['ArrowDown', 'ArrowRight', 'g', 'c']) await keyboard(key)
  const initial = rows()
  assert.equal(button('c').hidden, false)
  assert.equal(button('c').attributes['aria-label'], 'Cancel customization')
  await press('right')
  assert.notDeepEqual(rows(), initial)
  await keyboard('Escape')
  assert.match(rows()[0], /Effort/)
  assert.equal(button('c').attributes['aria-label'], 'Customize statistics')
  await press('c')
  assert.deepEqual(rows(), initial)
  await press('c')
  await keyboard('Enter')
  assert.match(get('screen').textContent, /With agents +‹ Auto/)
})
