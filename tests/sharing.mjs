import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { register } from '../plugins/autoeffort/hooks/register.mjs';

const source = readFileSync(new URL('../plugins/autoeffort/hooks/register.mjs', import.meta.url), 'utf8');
const { validShareUid, publishUsage, peerUsage, metrics } = runInNewContext(
  source.replace(/^export /gm, '') + '\n;({validShareUid,publishUsage,peerUsage,metrics})'
);
const dir = '/var/lib/autoeffort';
const day = 86400000;
const now = 1780000000000;
const pathOf = id => dir + '/' + id + '.json';
const totals = n => ({ 'on/Other': Array.from(metrics, key => ['turns','steps','native'].includes(key) ? n : 0) });
const json = (uid, n) => JSON.stringify({ v: 1, uid, revision: n, buckets: totals(n) });
const result = async (io, id = '0') => structuredClone(await peerUsage(io, id));

function host(uid = '0', files = new Map()) {
  const writes = [], reads = [];
  const put = (id, text = '{}', options = {}) => {
    const path = pathOf(id);
    files.set(path, {
      text, kind: 'file', realPath: path, size: Buffer.byteLength(text), isLink: false,
      version: (files.get(path)?.version ?? 0) + 1, mtimeMs: now, ...options
    });
  };
  if (!files.has(pathOf(uid))) put(uid);
  const io = {
    now: async () => now,
    async list(path) {
      assert.equal(path, dir);
      return [...files].map(([key, info]) => ({ name: key.slice(dir.length + 1), ...info }));
    },
    async stat(path, opts) {
      assert.equal(opts?.resolve, true);
      if (path === dir) return { kind: 'dir', isLink: false, realPath: dir };
      const found = files.get(path);
      if (!found) throw Error('ENOENT');
      const { text, ...info } = found;
      return info;
    },
    async read(path, opts) {
      if (path === '/proc/self/status') return 'Name:\tclaude\nUid:\t' + [uid,uid,uid,uid].join('\t') + '\n';
      assert.ok(opts.length > 0 && opts.length <= 65537);
      reads.push(path);
      return files.get(path).text.slice(0, opts.length);
    },
    async write(path, data, opts) {
      assert.equal(path, pathOf(uid));
      assert.ok(opts.ifVersion > 0);
      const file = files.get(path);
      if (opts.ifVersion !== file?.version) return { isSet: false, version: file?.version ?? 0 };
      writes.push(data);
      put(uid, data);
      return { isSet: true, version: files.get(path).version };
    }
  };
  return { put, files, writes, reads, io };
}

function account(uid, files) {
  const disk = host(uid, files);
  const saved = new Map();
  const store = {
    async get(key, opts) {
      const item = saved.get(key);
      const value = structuredClone(item?.value);
      return opts?.isVersioned ? { value, version: item?.version ?? 0 } : value;
    },
    async set(key, data, opts) {
      const version = saved.get(key)?.version ?? 0;
      if (opts?.ifVersion !== undefined && opts.ifVersion !== version) return { isSet: false, version };
      saved.set(key, { value: structuredClone(data), version: version + 1 });
      if (opts?.ifVersion !== undefined) return { isSet: true, version: version + 1 };
    }
  };
  let sequence = 0;
  async function open(session = 'private-session') {
    const hooks = {};
    register((name, ...args) => {
      hooks[name] = args.at(-1);
      return { catch() {} };
    });
    const root = '/home/private-project';
    const api = {
      fs: disk.io,
      store,
      session: { id: async () => session, root: async () => root, turns: async () => sequence, usage: async () => ({}) },
      command: { register: async () => {} },
      clock: { now: disk.io.now, sleep: async () => {} },
      ui: { invalidate() {}, log() {} }
    };
    const call = (name, event) => hooks[name](api, event, async () => ({}));
    const command = async args => (await call('command.run', { args })).text;
    async function turn(output) {
      const turnId = 'private-turn-' + ++sequence;
      const usage = { model: 'claude-opus-5-5', input_tokens: 7, output_tokens: output };
      await call('turn.start', { turnId, text: 'Fix the typo in the private-prompt' });
      const stream = hooks['turn.step'](api, { turnId, model: usage.model, effort: 'xhigh', index: 0 },
        async function* () { return { usage, answer: 'private-answer' }; });
      assert.equal((await stream.next()).done, true);
      await call('turn.complete', { turnId, reason: 'answer', durationMs: 9, usage, answer: 'private-answer' });
    }
    await call('session.start', { cwd: root, isInteractive: true, surface: 'terminal' });
    return { command, turn };
  }
  return { ...disk, open };
}

async function checkScope(client, scope, turns, output) {
  const summary = await client.command('summary ' + scope);
  assert.match(summary, new RegExp(scope + ' · ' + turns + ' turns?\\b', 'i'));
  if (output !== undefined) assert.match(summary, new RegExp('\\b' + output + ' reported output tokens\\b'));
  return summary;
}

test('sharing requires a canonical Linux UID and checks both effective and filesystem identities', async () => {
  assert.equal(validShareUid('4294967294'), true);
  for (const bad of ['../9','0\n','-1','01','4294967295','1e2',0,null,{},'']) {
    assert.equal(validShareUid(bad), false);
    await assert.rejects(publishUsage({}, bad, 1, totals(1)), /UID/);
  }
  const { io, writes } = host();
  for (const output of ['', 'Uid: 0 1 0 0', 'Uid: 0 0 0 1', 'Uid: 0 0 0']) {
    io.read = async () => output;
    await assert.rejects(publishUsage(io, '0', 1, totals(1)), /UID/);
    await assert.rejects(peerUsage(io, '0'), /UID/);
  }
  assert.equal(writes.length, 0);
});

test('only validated numeric aggregates reach a pre-provisioned account file', async () => {
  const { io, writes } = host('1001');
  assert.equal(await publishUsage(io, '1001', 0, {}), true);
  assert.equal(await publishUsage(io, '1001', 1, totals(1)), true);
  assert.equal(writes[1], json('1001', 1));
  assert.equal(await publishUsage(io, '1001', 1, totals(1)), false);
  assert.equal(await publishUsage(io, '1001', 0, {}), false);
  await assert.rejects(publishUsage(io, '1001', 1, totals(2)), /Conflicting/);
  for (const invalid of [null, [], { session: 'secret' }, { 'on/Other': [1] }, totals(Infinity), totals(-1)]) {
    await assert.rejects(publishUsage(io, '1001', 2, invalid));
  }
  for (const revision of [1.5, -1, '2', Infinity]) await assert.rejects(publishUsage(io, '1001', revision, {}));
  assert.equal(writes.length, 2);
});

test('unsafe, missing, unreadable or incomplete files never get overwritten', async () => {
  const { io, files, put, writes } = host();
  files.clear();
  await assert.rejects(publishUsage(io, '0', 1, {}));
  for (const options of [{ realPath: '/etc/passwd' }, { isLink: true }, { kind: 'other' }, { version: 0 }, { version: undefined }, { size: 65537 }]) {
    put('0', '{}', options);
    await assert.rejects(publishUsage(io, '0', 1, {}));
    await assert.rejects(peerUsage(io, '0'));
  }
  for (const text of ['', '{', '{bad}', 'null', json('100', 1)]) {
    put('0', text);
    await assert.rejects(publishUsage(io, '0', 1, {}));
  }
  put('0');
  const read = io.read;
  io.read = async (path, opts) => {
    if (path === pathOf(0)) throw Error('EACCES');
    return read(path, opts);
  };
  await assert.rejects(publishUsage(io, '0', 1, {}), /EACCES/);
  assert.equal(writes.length, 0);
});

test('unsafe parent or directory listing failure stays visible', async () => {
  const { io, writes } = host();
  io.list = async () => { throw Error('EACCES'); };
  await assert.rejects(peerUsage(io, '0'), /EACCES/);
  io.stat = async () => ({ kind: 'dir', isLink: true, realPath: dir });
  await assert.rejects(publishUsage(io, '0', 1, {}), /directory/);
  await assert.rejects(peerUsage(io, '0'), /directory/);
  assert.equal(writes.length, 0);
});

test('concurrent writers never replace a later revision or recreate removed files', async () => {
  const { io, files, put, writes } = host();
  const write = io.write;
  io.write = async (...args) => {
    put('0', json('0', 3));
    return write(...args);
  };
  assert.equal(await publishUsage(io, '0', 2, totals(2)), false);
  io.write = async (...args) => {
    files.clear();
    return write(...args);
  };
  await assert.rejects(publishUsage(io, '0', 4, totals(4)));
  assert.equal(files.size, 0);
  assert.equal(writes.length, 0);
});

test('a changing read retries, then publishes at the new file version', async () => {
  const { io, put, writes } = host();
  const read = io.read;
  let once = true;
  io.read = async (path, opts) => {
    const value = await read(path, opts);
    if (path === pathOf(0) && once) {
      once = false;
      put('0', json('0', 2));
    }
    return value;
  };
  assert.equal(await publishUsage(io, '0', 3, totals(3)), true);
  assert.equal(writes[0], json('0', 3));
  io.write = async () => ({ isSet: false, version: 7 });
  await assert.rejects(publishUsage(io, '0', 4, totals(4)), /busy/);
});

test('peer totals include stale accounts while excluding self, inactive and invalid data', async () => {
  const { io, put, reads } = host();
  put('0', json('0', 10));
  put('2', json('2', 2), { mtimeMs: now - 7 * day });
  put('3', json('3', 3), { mtimeMs: now - 7 * day - 1 });
  put('4');
  put('5', json('6', 2));
  put('6', 'bad');
  put('7', '{}', { kind: 'other' });
  put('8', json('8', 2), { isLink: true });
  put('9', json('9', 2), { realPath: '/dev/zero' });
  put('../10');
  put('11', '{"v":1,"uid":"11","revision":1,"buckets":{"secret":"x"}}');
  put('12', '{"v":1,"uid":"12","revision":1,"buckets":{},"prompt":"x"}');
  assert.deepEqual(await result(io), { peers: [totals(2),totals(3)], skipped: 8, stale: 1 });
  assert.ok(!reads.some(path => [7,8,9,'../10'].some(id => path === pathOf(id))));
});

test('the selected account and at most 31 peers are read, even with duplicate entries', async () => {
  const { io, put, reads } = host('42');
  for (let i = 39; i >= 1; i--) put(String(i), json(String(i), i));
  const list = io.list;
  io.list = async path => [...await list(path), { name: '1.json', kind: 'file', isLink: false }];
  const data = await result(io, '42');
  assert.equal(data.peers.length, 31);
  assert.equal(data.skipped, 9);
  assert.deepEqual(data.peers.at(-1), totals(31));
  assert.equal(reads.length, 32);
});

test('opted-in accounts merge only Global, including after a fresh launch in the same project and session', async () => {
  const files = new Map();
  const root = account('0', files);
  const guest = account('1001', files);
  const idle = account('1002', files);
  const a = await root.open();
  const b = await guest.open();
  await a.turn(8);
  assert.equal(root.writes.length, 0);
  assert.match(await a.command('share 0'), /Sharing enabled · 1 account/);
  assert.equal(files.get(pathOf('1001')).text, '{}');
  await checkScope(b, 'global', 0);
  assert.match(await b.command('share 1001'), /Sharing enabled · 2 accounts/);
  await checkScope(b, 'global', 1, 8);
  await checkScope(b, 'session', 0);
  await checkScope(b, 'project', 0);
  await b.turn(13);
  await a.turn(2);
  for (const [client, localTurns, localOutput] of [[a, 2, 10], [b, 1, 13], [await root.open(), 2, 10], [await guest.open(), 1, 13]]) {
    const global = await checkScope(client, 'global', 3, 23);
    assert.match(global, /2 accounts/);
    await checkScope(client, 'project', localTurns, localOutput);
    await checkScope(client, 'session', localTurns, localOutput);
    assert.equal((await client.command('history global')).split('\n').length, localTurns);
  }
  await checkScope(await idle.open(), 'global', 0);
  assert.equal(files.get(pathOf('1002')).text, '{}');
  assert.equal(idle.reads.length, 0);
  for (const text of [...root.writes, ...guest.writes]) {
    assert.deepEqual(Object.keys(JSON.parse(text)).sort(), ['buckets', 'revision', 'uid', 'v']);
    assert.doesNotMatch(text, /private-|history|recent|session|project|prompt|answer/);
  }
});

test('denied sharing preserves private counters, reports degraded coverage and resumes after recovery', async () => {
  const user = account('1001');
  user.put('0', json('0', 4));
  const current = await user.open();
  assert.match(await current.command('share 0'), /Could not confirm sharing/);
  const write = user.io.write;
  user.io.write = async () => { throw Error('EACCES'); };
  assert.match(await current.command('share 1001'), /Could not confirm sharing/);
  await current.turn(10);
  user.io.write = write;
  const resumed = await user.open();
  await checkScope(resumed, 'global', 1, 10);
  assert.equal(user.writes.length, 0);
  assert.match(await resumed.command('share 1001'), /Sharing enabled/);
  await checkScope(resumed, 'global', 5, 10);
  const read = user.io.read;
  user.io.read = async () => { throw Error('EACCES'); };
  await resumed.turn(11);
  assert.match(await checkScope(resumed, 'global', 2, 21), /Sharing failed.*local totals only/);
  await checkScope(resumed, 'session', 2, 21);
  user.io.read = read;
  await checkScope(await user.open(), 'global', 6, 21);
  assert.equal(JSON.parse(user.files.get(pathOf('1001')).text).revision, 2);
});

test('share off stops other open instances from publishing on the next turn without deleting prior snapshots', async () => {
  const user = account('0');
  user.put('1001', json('1001', 4));
  const owner = await user.open('A');
  await owner.turn(10);
  assert.match(await owner.command('share 0'), /Sharing enabled/);
  const sibling = await user.open('B');
  await sibling.turn(11);
  await checkScope(sibling, 'global', 6, 21);
  const before = user.files.get(pathOf('0')).text;
  const count = user.writes.length;
  assert.match(await owner.command('share off'), /Publishing off/);
  await sibling.turn(12);
  assert.equal(user.writes.length, count);
  await checkScope(sibling, 'global', 3, 33);
  await checkScope(owner, 'global', 3, 33);
  const restarted = await user.open('B');
  await restarted.turn(13);
  await checkScope(restarted, 'global', 4, 46);
  await checkScope(restarted, 'session', 3, 36);
  assert.equal(user.writes.length, count);
  assert.equal(user.files.get(pathOf('0')).text, before);
});
