import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve, dirname, relative, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import { register } from '../plugins/autoeffort/hooks/register.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const plugin = 'plugins/autoeffort'
const read = path => readFileSync(resolve(root, path), 'utf8')
const json = path => JSON.parse(read(path))
const manifest = json(plugin + '/.claude-plugin/plugin.json')
const marketplace = json('.claude-plugin/marketplace.json')

function session() {
  let run
  register((event, ...args) => {
    if (event === 'command.run') run = args.at(-1)
    return { catch() {} }
  })
  return args => run({}, { args }).text
}

test('public marketplace, entry point and versions agree', () => {
  const command = session()
  assert.equal(marketplace.name, 'autoeffort-tools')
  assert.equal(marketplace.plugins.length, 1)
  const [entry] = marketplace.plugins
  assert.equal(entry.name, manifest.name)
  assert.equal(entry.source, './' + plugin)
  assert.equal(manifest.name, 'autoeffort')
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/)
  assert.equal(command('status'), 'AutoEffort ' + manifest.version + ' · On · Balanced · Agents Off')
  assert.ok(read('README.md').includes(command('status')))
  assert.ok(read('README.md').includes('/plugin install ' + manifest.name + '@' + marketplace.name))
  assert.ok(read(plugin + '/README.md').includes(manifest.version))
  assert.ok(read('CHANGELOG.md').includes('## ' + manifest.version + ' '))
  assert.ok(read('server/installer.py').includes("VERSION = '" + manifest.version + "'"))
  assert.deepEqual(json(plugin + '/hooks/hooks.json'), { modules: ['./register.mjs'] })
  assert.equal(manifest.license, 'MIT')
  assert.equal(read('LICENSE'), read(plugin + '/LICENSE'))
})

test('README examples use the same routing decisions as a fresh session', () => {
  const command = session()
  const examples = [...read('README.md').matchAll(/^\/autoeffort test (.+)$/gm)].map(match => match[1])
  assert.equal(examples.length, 5)
  for (const [i, level] of ['low','medium','high','xhigh'].entries()) {
    assert.ok(command('test ' + examples[i]).includes(' · ' + level + ' · '))
  }
  assert.match(command('test ' + examples[4]), /xhigh/)
  command('agents auto')
  const mixed = command('test ' + examples[4])
  assert.match(mixed, /2 workers · Sequential/)
  assert.match(mixed, /Quick fixes \(1–2\) · Medium effort/)
  assert.match(mixed, /Complex work \(3\) · Extra high effort/)
})

test('documentation files, anchors and local assets resolve inside the checkout', () => {
  const files = ['README.md', 'CONTRIBUTING.md', 'SECURITY.md', 'CHANGELOG.md', 'docs/guide.md', 'docs/server.md', 'docs/sharing.md', plugin + '/README.md']
  for (const file of files) {
    for (const [, href] of read(file).matchAll(/(?:\]\(|(?:href|src)=")([^)"\s]+)/g)) {
      if (href.startsWith('https://')) continue
      const [path, fragment] = href.split('#')
      const target = path ? resolve(root,dirname(file),path) : resolve(root,file)
      const local = relative(root,target)
      assert.ok(!isAbsolute(local) && !local.startsWith('..'), href)
      assert.ok(existsSync(target) && statSync(target).isFile(), file + ' links to ' + href)
      if (fragment) {
        const anchors = [...read(local).matchAll(/^#+ (.+)$/gm)].map(m => m[1].toLowerCase().replace(/[^a-z0-9 -]/g,'').replaceAll(' ','-'))
        assert.ok(anchors.includes(fragment), href)
      }
    }
  }
})

test('brand assets have the expected dimensions and format', () => {
  const image = path => readFileSync(resolve(root, path))
  const sizes = [
    [plugin + '/' + manifest.icon, 256, 256],
    ['docs/assets/banner.png', 1600, 380],
    ['docs/assets/social-preview.png', 1280, 640]
  ]
  for (const [path, w, h] of sizes) {
    const buffer = image(path)
    assert.equal(buffer.toString('hex',0,8),'89504e470d0a1a0a')
    assert.equal(buffer.readUInt32BE(16),w)
    assert.equal(buffer.readUInt32BE(20),h)
    assert.ok(buffer.length < 1000000)
  }
})
