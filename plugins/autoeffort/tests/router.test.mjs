import test from 'node:test';
import assert from 'node:assert/strict';
import { register, decide } from '../hooks/register.mjs';

for (const [text, level, prev, preset] of [
  ['Fix the typo in the footer', 'low', 'xhigh'],
  ['Adjust the padding', 'low'],
  ['Fix the overlapping navbar', 'medium'],
  ['Fix the login button', 'high'],
  ['Fix the typo and rebuild checkout', 'high'],
  ['Fix typo + add search', 'high'],
  ['Fix CSS. Add filtering.', 'high'],
  ['Change color, add an animation', 'high'],
  ['Fix a small bug in the database migration', 'high'],
  ['Investigate a rare race condition', 'xhigh'],
  ['Change the font size and fix multiplayer desync', 'xhigh'],
  ['Build a physics engine', 'xhigh'],
  ['Continue', 'xhigh', 'xhigh'],
  ['Keep going', 'medium', 'medium'],
  ['It’s still broken', 'high', 'low'],
  ['That didn’t work', 'xhigh', 'high'],
  ['Start fresh', 'high'],
  ['Korrigiere den Tippfehler', 'low'],
  ['Mach weiter', 'xhigh', 'xhigh'],
  ['Fix the typo', 'medium', null, 'quality'],
  ['Update my docs', 'medium', null, 'economy'],
  ['Now fix the typo', 'low', 'xhigh']
]) test(text, () => assert.equal(decide(text, prev, preset).level, level));

function mock() {
  const hooks = {};
  register((name, ...args) => {
    hooks[args[0]?.component === 'Spinner' ? 'spinner' : name] = args.at(-1);
    return {
      catch() {}
    };
  });
  const api = {
    tool: { list: async () => [{ name: 'Agent', mcp: false }] },
    ui: {
      invalidate() {}
    }
  };
  const run = (name, e, res = {}) => hooks[name](api, e, async () => res);
  const cmd = args => {
    const response = run('command.run', { args });
    return response?.then ? response.then(r => r.text) : response.text;
  };
  const start = text => run('turn.start', {
    text,
    turnId: 't'
  });
  const step = async (changes = {}) => {
    let forwarded;
    const stream = hooks['turn.step'](api, {
      turnId: 't',
      effort: 'xhigh',
      model: 'claude-opus-5-5',
      ...changes
    }, async function* (e) {
      forwarded = e;
      yield 'chunk';
      return {
        answer: 'ok'
      };
    });
    assert.equal((await stream.next()).value, 'chunk');
    assert.equal((await stream.next()).value.answer, 'ok');
    return forwarded.effort;
  };
  const finish = () => run('turn.complete', {
    turnId: 't',
    answer: 'ok',
    usage: {
      output_tokens: 123
    }
  }, {
    text: 'ok'
  });
  const fail = () => run('tool.call', {
    tool: 'Bash'
  }, {
    isError: true
  });
  return {
    api,
    cmd,
    start,
    step,
    finish,
    fail,
    run,
    hooks
  };
}

test('preview and register', async () => {
  const r = mock();
  let name;
  await r.hooks['session.start']({
    command: {
      register: x => name = x.name
    },
    store: {
      get: async () => undefined
    }
  }, {}, async () => ({}));
  assert.equal(name, 'autoeffort');
  r.cmd('shadow');
  await r.start('Fix typo');
  assert.equal(await r.step(), 'xhigh');
  assert.equal((await r.finish()).text, 'ok');
  assert.match(r.cmd('why'), /Preview · Low effort/);
  assert.match(await r.cmd('summary'), /123 reported/);
});

test('isolation and failure escalation', async () => {
  const r = mock();
  r.cmd('on');
  await r.start('Fix the navbar');
  for (const e of [{
    agentId: 'a'
  }, {
    model: 'claude-haiku-4-5'
  }, {
    turnId: 'other'
  }, {
    model: 'claude-opus-5-50'
  }]) assert.equal(await r.step(e), 'xhigh');
  assert.equal(await r.step({
    effort: undefined
  }), undefined);
  assert.equal(await r.step(), 'medium');
  await r.fail();
  assert.equal(await r.step(), 'medium');
  await r.fail();
  assert.equal(await r.step(), 'high');
  await r.finish();
  await r.start('That did not work. Still broken');
  assert.equal(await r.step({
    effort: 'low'
  }), 'xhigh');
  await r.finish();
  await r.start('Fix a typo');
  assert.equal(await r.step(), 'low');
  r.cmd('off');
  assert.equal(await r.step(), 'xhigh');
});

test('one-turn override, follow-up and reset', async () => {
  const r = mock();
  r.cmd('on');
  r.cmd('next medium');
  await r.start('Build a physics engine');
  await r.fail();
  assert.equal(await r.step(), 'medium');
  await r.fail();
  await r.fail();
  assert.equal(await r.step(), 'medium');
  await r.finish();
  await r.start('continue');
  assert.equal(await r.step(), 'medium');
  await r.finish();
  r.cmd('reset');
  await r.start('continue');
  assert.equal(await r.step(), 'high');
  await r.finish();
  await r.start('/review');
  assert.equal(await r.step(), 'xhigh');
});
for (const prompt of [
  'Build a whole new website',
  'Create a polished responsive portfolio website for my business',
  'Redesign my entire site',
  'Please make me a new website',
  'I need a new website',
  'Fix a typo and build a whole new website',
  'Build a full stack web application',
  'Develop a complete 3D racing game',
  'Erstelle eine neue Webseite',
  'Build a website with a login page'
]) test(prompt, () => {
  for (const preset of ['balanced', 'economy', 'quality']) assert.equal(decide(prompt, 'low', preset).level, 'xhigh');
});
for (const prompt of [
  'Create a button for my website',
  'Build a new website header',
  'Redesign the footer of my site',
  'Fix the website button colour',
  'Do not rebuild the website, adjust the spacing',
  'Create a new game level',
  'Add a tooltip to the web app'
]) test(prompt, () => assert.notEqual(decide(prompt).level, 'xhigh'));

test('new project then continuation then narrow edits', async () => {
  const r = mock();
  r.cmd('on');
  for (const [prompt, level] of [
    ['Build a whole new website', 'xhigh'],
    ['keep going', 'xhigh'],
    ['Add a button to my website', 'medium'],
    ['Fix a typo on the website', 'low']
  ]) {
    await r.start(prompt);
    assert.equal(await r.step({
      effort: 'medium'
    }), level);
    await r.finish();
  }
});

test('indirect build request', () => assert.equal(decide('I want you to build a website').level, 'xhigh'));

test('automatic startup, stats and simulation', async () => {
  const r = mock();
  assert.match(r.cmd('test build a website'), /xhigh/);
  await r.start('Fix a typo');
  assert.equal(await r.step(), 'low');
  await r.finish();
  assert.match(await r.cmd('summary'), /Live · 1 turn · 1 eligible request · 1 changed/);
  assert.match(r.cmd('history'), /Low/);
  r.cmd('clearstats');
  assert.match(await r.cmd('summary'), /Live · 0 turns/);
});

test('pane, isolated keys, save and restore', async () => {
  const r = mock();
  let saved,
    closed = false;
  const $ = {
    command: {
      register: async () => {}
    },
    store: {
      get: async () => saved,
      set: async (k, v) => {
        saved = v;
      }
    },
    ui: {
      status() {},
      open: async () => ({
        isPlaced: true
      }),
      close: async () => {
        closed = true;
      },
      invalidate() {},
      log() {},
      resolve: () => ({
        Text: p => p.children[0],
        Box: p => p.children,
        Button: p => p.label
      })
    }
  };
  const e = {
    requestId: 'autoeffort-control'
  };
  await r.hooks['command.run']($, {
    args: ''
  });
  const key = k => r.hooks['ui.key']($, {
    ...e,
    key: k
  }, () => {});
  assert.equal(await r.hooks['ui.key']($, {
    key: 'left',
    requestId: 'other'
  }, () => 17), 17);
  await key('right');
  assert.match(r.hooks['ui.render']($, e, () => {}).join(' '), /Best quality/);
  assert.match(r.cmd('status'), /Balanced/);
  for (const k of ['down', 'down', 'down', 'return', 'down', 'right', 's']) await key(k);
  assert.ok(closed);
  assert.equal(saved.manual, 'auto');
  assert.equal(saved.preset, 'quality');
  const other = mock();
  await other.hooks['session.start']($, {}, async () => ({}));
  assert.match(other.cmd('status'), /Quality/);
  await other.start('Fix a typo');
  assert.equal(await other.step(), 'medium');
});

test('bounded history, preview counters, quiet mode', async () => {
  const r = mock();
  r.cmd('shadow');
  r.cmd('quiet');
  for (let i = 0; i < 12; i++) {
    await r.start('Fix a typo');
    assert.equal(await r.step(), 'xhigh');
    assert.equal((await r.finish()).text, 'ok');
  }
  assert.equal(r.cmd('history').split('\n').length, 12);
  assert.match(await r.cmd('summary'), /12 would change/);
});
import { profile, targetFor, quote } from '../hooks/register.mjs';

for (const [id, cap] of [
  ['claude-sonnet-5-5', 'xhigh'],
  ['claude-sonnet-5', 'xhigh'],
  ['claude-sonnet-4-6', 'high'],
  ['claude-haiku-5-5', 'xhigh'],
  ['claude-opus-4-6', 'high'],
  ['claude-opus-4-5-20251101', 'high'],
  ['claude-opus-4-7', 'xhigh'],
  ['claude-opus-4-8', 'xhigh'],
  ['claude-opus-5', 'xhigh'],
  ['claude-opus-5-5', 'xhigh'],
  ['us.anthropic.claude-sonnet-4-6-v1:0', 'high'],
  ['claude-fable-5-2', 'xhigh'],
  ['claude-fable-5-1', 'xhigh'],
  ['claude-fable-5', 'xhigh'],
  ['claude-mythos-5-2', 'xhigh'],
  ['claude-mythos-5-1', 'xhigh'],
  ['claude-mythos-5', 'xhigh']
]) test('website target ' + id, async () => {
  const r = mock();
  await r.start('Build a new website');
  assert.equal(await r.step({
    model: id,
    effort: 'medium'
  }), cap);
});

test('unknown and incompatible models', () => {
  for (const id of ['claude-opus-5-50', 'claude-sonnet-4-5', 'haiku', 'gpt-6', 'claude-haiku-4-5']) assert.equal(profile(id), null);
  assert.equal(targetFor(profile('sonnet-5.5'), 'low', false, 'balanced'), 'medium');
  assert.equal(targetFor(profile('sonnet-5.5'), 'low', true, 'balanced'), 'low');
});

test('prices cache types and long prompts', () => {
  const u = {
    input_tokens: 100000,
    output_tokens: 1000
  };
  assert.equal(quote(profile('haiku-5-5'), u).cost, .0105);
  assert.ok(quote(profile('haiku-5-5'), {
    ...u,
    input_tokens: 100001
  }).cost > .05);
  const c = quote(profile('sonnet-5-5'), {
    ...u,
    cache_read_input_tokens: 10000,
    cache_creation_input_tokens: 2000,
    ephemeral_1h_input_tokens: 1000
  });
  assert.ok(Math.abs(c.cost - .2175) < 1e-8);
  assert.equal(quote(profile('sonnet-5-5'), null), null);
});

test('live meter, keyboard graphs, scenario and model selection', async () => {
  const r = mock();
  let meter = '';
  const api = {
    ui: {
      status: x => meter = x,
      open: async () => ({
        isPlaced: true
      }),
      invalidate() {},
      resolve: () => ({
        Text: p => p.children[0],
        Box: p => p.children
      })
    }
  };
  const e = {
    requestId: 'autoeffort-control'
  };
  const key = k => r.hooks['ui.key'](api, {
    ...e,
    key: k
  }, () => {});
  const draw = () => r.hooks['ui.render'](api, e, () => {}).join('\n');
  await r.start('Fix a typo');
  const usage = {
    model: 'claude-sonnet-5-5',
    input_tokens: 1000,
    output_tokens: 1000
  };
  const it = r.hooks['turn.step'](api, {
    turnId: 't',
    model: usage.model,
    effort: 'high'
  }, async function* () {
    return {
      usage
    };
  });
  await it.next();
  const spin = () => r.hooks.spinner(api, {
    props: {
      suffix: 'existing'
    }
  }, event => event.props.suffix);
  assert.equal(spin(), 'existing · Medium effort');
  await r.hooks['turn.complete'](api, {
    turnId: 't',
    usage
  }, async () => ({
    text: ''
  }));
  assert.equal(spin(), 'existing');
  await r.hooks['command.run'](api, {
    args: 'stats'
  });
  assert.match(draw(), /1 turn/);
  await key('down');
  assert.match(draw(), /All modes  ·  Sonnet/);
  await key('right');
  assert.ok(draw().includes('$0.00500'));
  await key('up');
  assert.ok(draw().includes('$0.00600'));
  await key('right');
  assert.match(draw(), /Cache reads/);
  await key('right');
  assert.match(draw(), /single cosmetic edit/);
  await key('return');
  assert.match(draw(), /Save as default/);
  await key('return');
  assert.match(draw(), /Effort/);
  await key('p');
  assert.match(draw(), /Preview/);
});

test('mixed list uses one shared effort across tool steps', async () => {
  const r = mock();
  await r.start('- Fix typo\n- Fix navbar\n- Build a whole new website');
  for (let i = 0; i < 4; i++) assert.equal(await r.step({
    effort: 'medium'
  }), 'xhigh');
  await r.finish();
  assert.match(r.cmd('why'), /3 items, one effort · item 3/);
  await r.start('Fix typo');
  assert.equal(await r.step(), 'low');
});

test('lists of small edits stay affordable', () => {
  assert.equal(decide('1. Fix typo\n2. Adjust padding').level, 'medium');
  assert.equal(decide('- Fix typo\n- Change font size', null, 'quality').level, 'high');
  assert.equal(decide('- Fix typo\n- Investigate an obscure crash').level, 'high');
});

test('a risky final item in a huge paste is recognised', () => {
  const list = '- Fix typo\n'.repeat(999);
  assert.equal(decide(list).level, 'high');
  assert.match(decide(list + '- Investigate data loss').why, /item 1000/);
  assert.equal(decide(list + '- Investigate data loss').level, 'xhigh');
});

test('a project-level instruction applies to all subitems', () => {
  assert.equal(decide('Build a new website\n- Adjust padding\n- Fix typo').level, 'xhigh');
});
import { planWorkers } from '../hooks/register.mjs';
const mixed = '1. Fix typo in header\n2. Correct spelling on About page\n3. Implement a major feature for team billing';
const mixedAgent = key => ({
  tool: 'Agent',
  prompt: '[AE:' + key + '] Work on assigned group',
  subagent_type: 'general-purpose'
});

async function readyTeam(mode = 'sequential', text = mixed) {
  const r = mock();
  r.cmd('agents ' + mode);
  const event = await r.hooks['prompt.submit'](r.api, {
    text,
    context: ['app']
  }, e => e);
  assert.equal(event.text, text);
  assert.equal(event.context[0], 'app');
  assert.match(event.context[1], /Coordinate only/);
  await r.start(text);
  return r;
}

async function simulateWorker(r, key, jobCheck = () => {}, model) {
  const id = 'worker-' + key;
  return r.hooks['tool.call']({}, mixedAgent(key), async e => {
    await r.run('turn.start', {
      text: e.prompt,
      turnId: id,
      agentId: id
    });
    const effort = await r.step({
      agentId: id,
      turnId: id,
      effort: 'low',
      ...(model ? {
        model
      } : {})
    });
    await jobCheck(effort, id);
    await r.run('turn.complete', {
      agentId: id,
      turnId: id,
      reason: 'answer'
    });
    return {
      result: 'done'
    };
  });
}

test('group two fixes together and reserve a separate high-effort feature', () => {
  const g = planWorkers(mixed);
  assert.deepEqual(g, [{
    key: 'small',
    level: 'medium',
    items: [1, 2]
  }, {
    key: 'major',
    level: 'xhigh',
    items: [3]
  }]);
  assert.deepEqual(planWorkers('two small bug fixes that are just typos and one big feature request').map(j => j.key).sort(), ['major', 'small']);
  assert.equal(planWorkers(mixed, 'economy')[0].level, 'low');
});

test('ordinary delegation and tools are unchanged by default and in preview', async () => {
  const r = mock();
  for (const mode of ['on', 'shadow', 'off']) {
    r.cmd(mode);
    if (mode !== 'on') r.cmd('agents sequential');
    const event = {
      text: mixed
    };
    assert.equal(await r.hooks['prompt.submit'](r.api, event, e => e), event);
    await r.start(mixed);
    assert.equal(await r.run('tool.call', {
      tool: 'Edit'
    }, 'unchanged'), 'unchanged');
    await r.finish();
  }
});

test('coordinator can inspect the project and prevents duplicate or nested launches', async () => {
  const r = await readyTeam();
  assert.equal(await r.step(), 'medium');
  for (const tool of ['Read', 'Bash', 'Grep', 'Glob']) {
    const result = await r.run('tool.call', { tool, command: 'ls' }, { result: 'ok', isReadOnly: true });
    assert.equal(result.result, 'ok');
  }
  for (const tool of ['Write', 'Edit', 'Workflow', 'mcp__example__write']) assert.ok((await r.run('tool.call', {
    tool
  })).deny);
  assert.ok((await r.run('tool.call', {
    tool: 'Agent',
    prompt: 'missing'
  })).deny);
  assert.ok((await r.run('tool.call', {
    ...mixedAgent('small'),
    isolation: 'worktree'
  })).deny);
  const small = await simulateWorker(r, 'small', async (effort, id) => {
    assert.equal(effort, 'medium');
    assert.ok((await r.run('tool.call', {
      tool: 'Agent',
      agentId: id
    })).deny);
    assert.equal(await r.run('tool.call', {
      tool: 'Edit',
      agentId: id
    }, 'permitted'), 'permitted');
    assert.ok((await r.run('tool.call', mixedAgent('major'))).deny);
  });
  assert.equal(small.result, 'done');
  assert.ok((await r.run('tool.call', mixedAgent('small'))).deny);
  assert.equal((await simulateWorker(r, 'major', effort => assert.equal(effort, 'xhigh'))).result, 'done');
  assert.equal((await r.finish()).text, 'ok');
  assert.match(r.cmd('agents'), /Extra high effort · returned/);
  assert.match(r.cmd('why'), /2\/2 workers/);
});

test('parallel dispatch isolates effort and respects model caps', async () => {
  const r = await readyTeam('parallel');
  await r.step();
  const results = await Promise.all([
    simulateWorker(r, 'major', effort => assert.equal(effort, 'high'), 'claude-sonnet-4-6'),
    simulateWorker(r, 'small', effort => assert.equal(effort, 'medium'))
  ]);
  assert.ok(results.every(x => x.result === 'done'));
  assert.equal((await r.finish()).text, 'ok');
});

test('review runs last and cannot edit', async () => {
  const r = await readyTeam('review');
  assert.equal(await r.step(), 'high');
  assert.ok((await r.run('tool.call', mixedAgent('review'))).deny);
  await simulateWorker(r, 'small');
  await simulateWorker(r, 'major');
  const review = await simulateWorker(r, 'review', async (effort, id) => {
    assert.equal(effort, 'high');
    assert.ok((await r.run('tool.call', {
      tool: 'Write',
      agentId: id
    })).deny);
    assert.equal(await r.run('tool.call', {
      tool: 'Read',
      agentId: id
    }, 'ok'), 'ok');
  });
  assert.equal(review.result, 'done');
});

test('one missing-worker reminder, no completion claim', async () => {
  const r = await readyTeam();
  await r.step();
  assert.match((await r.run('classic.Stop', {})).block, /AE:small/);
  assert.equal((await r.run('classic.Stop', {})).block, undefined);
  assert.match((await r.finish()).text, /no successful main work tool/);
});

test('refusal does not force a retry', async () => {
  const r = await readyTeam();
  await r.step();
  await r.run('tool.call', mixedAgent('small'), {
    deny: 'denied'
  });
  assert.equal((await r.run('classic.Stop', {})).block, undefined);
  assert.match((await r.finish()).text, /could not verify/);
});

test('keyboard enables agents and persists choice', async () => {
  const r = mock();
  let saved;
  const api = {
    ui: {
      open: async () => ({
        isPlaced: true
      }),
      close: async () => {},
      log() {},
      invalidate() {},
      resolve: () => ({
        Text: p => p.children[0],
        Box: p => p.children
      })
    },
    store: {
      set: async (k, v) => {
        saved = v;
      }
    }
  };
  await r.hooks['command.run'](api, {
    args: ''
  });
  const e = {
    requestId: 'autoeffort-control'
  };
  const draw = () => r.hooks['ui.render'](api, e, () => {}).join(' ');
  assert.match(draw(), /With agents +‹ Off/);
  for (const key of ['down', 'right', 's']) await r.hooks['ui.key'](api, {
    ...e,
    key
  }, () => {});
  assert.equal(saved.agents, 'auto');
});
import { parseTasks } from '../hooks/register.mjs';

for (const [text, level] of [
  ['Build a new website for a Swiss bike shop', 'xhigh'],
  ['I need a new website for my restaurant', 'xhigh'],
  ['I would like a polished portfolio website', 'xhigh'],
  ['Make this website responsive', 'medium'],
  ['Add some padding to the login button', 'low'],
  ['Do not rebuild the website, just adjust the padding', 'low'],
  ['Don’t touch auth. Fix the typo in index.html.', 'low'],
  ['Explain what a race condition is', 'medium'],
  ['Fix a spelling error in the footer', 'low'],
  ['Adjust the margin around the checkout button', 'low'],
  ['Fix just the label for the database migration screen.', 'medium'],
  ['I still get an error', 'xhigh'],
  ['Implement a major new feature', 'xhigh'],
  ['Investigate why checkout charges people twice', 'xhigh'],
  ['Bitte ändere nur die Farbe im Header', 'low'],
  ['Es funktioniert nicht', 'xhigh'],
  ['Mach bitte die Schriftgrösse im Login grösser', 'low'],
  ['Kannst du bitte eine neue Webseite erstellen?', 'xhigh'],
  ['Fix the typo in the heading “Deploy to production”', 'low'],
  ['Fix a typo in README.md\n```html\n- Build a complete new application\n```', 'low'],
  ['Fix typo\n> Build a new website', 'low'],
  ['Change the navbar label\n- [x] Investigate data loss', 'medium']
]) test('intent · ' + text, () => assert.equal(decide(text, 'xhigh').level, level));

test('task extraction ignores examples and retains the actual work', () => {
  const x = parseTasks('Changes:\n- Fix typo\n  in the footer\n- [ ] Add modal\n```md\n- Ignore me\n```\n- Build a game');
  assert.deepEqual(x, {
    intro: 'Changes:',
    items: ['Fix typo in the footer', 'Add modal', 'Build a game']
  });
  assert.deepEqual(parseTasks('Fix typo and implement a new major feature').items, ['Fix typo', 'implement a new major feature']);
});

test('a long padded prompt still inspects the final requirement', () => {
  assert.equal(decide('Fix typo' + ' '.repeat(60000) + ' and investigate the memory leak').level, 'xhigh');
});

test('agents auto keeps short, homogeneous and conversational work in one session', () => {
  for (const text of [
    'Fix a typo in the footer',
    '- Fix a typo\n- Correct another typo',
    'How would you fix a typo and implement a major feature?',
    'Please work alone. Fix typos and implement a major feature.'
  ]) assert.deepEqual(planWorkers(text, 'balanced', 'auto'), []);
  assert.deepEqual(planWorkers(mixed, 'balanced', 'off'), []);
  assert.deepEqual(planWorkers('Do not use subagents. ' + mixed, 'balanced', 'parallel'), []);
});

test('agents auto separates significant mixed work with bounded fanout', () => {
  const jobs = planWorkers(mixed, 'balanced', 'auto');
  assert.deepEqual(jobs.map(j => [j.key, j.level]), [['small', 'medium'], ['major', 'xhigh']]);
  const many = planWorkers('- Fix a typo\n'.repeat(500) + '- Implement a major new feature', 'balanced', 'auto');
  assert.equal(many.length, 2);
  assert.equal(many[0].items.length, 500);
  assert.equal(many[1].level, 'xhigh');
});

test('agents parallel serializes known path conflicts and explicit sequencing', () => {
  const overlap = '- Fix typo in src/about.ts\n- Implement a major new feature in src/about.ts';
  assert.ok(planWorkers(overlap, 'balanced', 'parallel').every(j => j.serial));
  const ordered = planWorkers('- Fix a typo\n- Then implement the major feature', 'balanced', 'parallel');
  assert.deepEqual(ordered[1].after, ['small']);
  assert.ok(planWorkers('- Fix typo in src/card.ts\n- Implement a major new feature in src/maps.ts', 'balanced', 'parallel').every(j => !j.serial));
});

test('review follows every group and opt-outs override review', () => {
  const jobs = planWorkers(mixed, 'balanced', 'review');
  assert.deepEqual(jobs.at(-1).after, ['small', 'major']);
  assert.equal(jobs.at(-1).key, 'review');
  assert.deepEqual(planWorkers('No agents. ' + mixed, 'balanced', 'review'), []);
});

test('file references in code spans still prevent conflicting parallel work', () => {
  const jobs = planWorkers('- Fix the typo in `src/about.ts`\n- Implement a major new feature in `src/about.ts`', 'balanced', 'parallel');
  assert.equal(jobs.length, 2);
  assert.ok(jobs.every(j => j.serial));
});

test('negated tasks and fenced examples do not trigger a worker in Auto', () => {
  assert.deepEqual(planWorkers('- Fix a typo\n- Do not implement a major feature', 'balanced', 'auto'), []);
  assert.deepEqual(planWorkers('Fix a typo\n```text\n- Build a website\n```', 'balanced', 'auto'), []);
});
for (const [text, level] of [
  ['Fix the color of a button causing a race condition', 'xhigh'],
  ['Fix typo in a report that causes data loss', 'xhigh'],
  ['Update the padding for all cards', 'high'],
  ['Please audit the whole project and fix any issues', 'xhigh'],
  ['Redesign the entire website UI', 'xhigh'],
  ['Implement a new auth system from scratch', 'xhigh'],
  ['Don’t forget to build a website', 'xhigh'],
  ['I need a website header', 'medium'],
  ['Fix a minor glitch in the UI', 'medium'],
  ['Here’s what I need:\n- Fix typo\n- Fix typo', 'medium'],
  ['1. Fix a typo 2. Change the footer 3. Build a game', 'xhigh'],
  ['Fix a typo and investigate an intermittent deadlock', 'xhigh'],
  ['Correct a typo in a file named "memory leak"', 'low'],
  ['If possible, fix a typo', 'low'],
  ['Set the font size but don’t rewrite the system', 'low'],
  ['> Build a website', 'high'],
  ['- [x] Build a new game\n- [ ] Adjust the padding', 'low']
]) test('routing regression · ' + text, () => assert.equal(decide(text, 'low').level, level));

test('agent opt-out survives inline punctuation and preceding headings', () => {
  for (const lead of ['Do not use any sub-agents; ', 'No agents. ', 'Please work alone. ', 'Don’t use agents, ']) {
    for (const mode of ['parallel', 'auto', 'review', 'sequential']) assert.deepEqual(planWorkers(lead + 'fix a typo and implement a major feature', 'balanced', mode), []);
  }
  const jobs = planWorkers('1. Fix a typo 2. Correct spelling 3. Build a game', 'balanced', 'auto');
  assert.deepEqual(jobs.map(j => j.items), [[1, 2], [3]]);
  assert.deepEqual(planWorkers('If possible, make a website from scratch', 'balanced', 'auto'), []);
  assert.deepEqual(planWorkers('Please do not change the footer or fix typos. Build a new website', 'balanced', 'auto'), []);
});

test('interleaved ordered work keeps the stated order in one group', () => {
  const text = 'In this order:\n- Fix typo\n- Then build a website\n- Then fix another typo';
  const jobs = planWorkers(text, 'balanced', 'parallel');
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].level, 'xhigh');
  assert.deepEqual(planWorkers(text, 'balanced', 'auto'), []);
});

test('test command reflects overrides and caps without consuming them', async () => {
  const r = mock();
  await r.start('Fix typo');
  await r.step({
    model: 'claude-sonnet-4-6'
  });
  await r.finish();
  r.cmd('agents auto');
  r.cmd('next low');
  const preview = r.cmd('test ' + mixed);
  assert.match(preview, /2 workers/);
  assert.match(preview, /Coordinator · Low effort/);
  assert.match(preview, /Complex work .* High effort/);
  assert.match(r.cmd('test Fix the button'), /low · One-time override/);
  assert.match(r.cmd('status'), /Next Low effort/);
  r.cmd('shadow');
  assert.doesNotMatch(r.cmd('test ' + mixed), /workers/);
  r.cmd('off');
  assert.match(r.cmd('test ' + mixed), /Routing is off/);
});

for (const disallowed of [
  { fork: true }, { resume: {} }, { isTeammate: true }, { workflow: {} },
  { prompt: '[AE:major] Wrong group' }, { prompt: 'Missing all assignment identifiers' },
  { subagentType: 'Explore' }
]) test('incompatible launch is rejected before dispatch · ' + JSON.stringify(disallowed), async () => {
  const r = await readyTeam('auto');
  await r.step();
  let started = false;
  const result = await r.hooks['tool.call']({}, { ...mixedAgent('small'), tool_use_id: 'one' }, async e => {
    const spawn = await r.hooks['agent.spawn']({}, {
      tool_use_id: 'one',
      prompt: e.prompt,
      subagentType: 'general-purpose',
      ...disallowed
    }, async () => {
      started = true;
      return { agentId: 'worker' };
    });
    assert.ok(spawn.deny);
    return { isError: true, result: spawn.deny };
  });
  assert.equal(started, false);
  assert.equal(result.isError, true);
  assert.match(r.cmd('agents'), /retryable/);
  assert.equal(await r.step(), 'xhigh');
});

test('one real request per observed and unambiguous worker identity', async () => {
  const r = await readyTeam('auto');
  await r.step();
  await r.hooks['tool.call']({}, {
    ...mixedAgent('small'),
    tool_use_id: 'tool-19'
  }, async event => {
    const input = {
      tool_use_id: 'tool-19',
      prompt: event.prompt,
      subagentType: 'general-purpose'
    };
    const result = await r.run('agent.spawn', input, {
      agentId: 'approved'
    });
    assert.equal(result.agentId, 'approved');
    assert.ok((await r.run('agent.spawn', {
      parentAgentId: 'approved'
    })).deny);
    const ids = {
      agentId: 'approved',
      turnId: 'worker-19'
    };
    await r.run('turn.start', {
      text: event.prompt,
      ...ids
    });
    assert.equal(await r.step({
      agentId: 'unrelated',
      turnId: 'worker-19',
      effort: 'low'
    }), 'low');
    assert.equal(await r.step({
      ...ids,
      turnId: 'stale',
      effort: 'low'
    }), 'low');
    assert.equal(await r.step({
      ...ids,
      effort: 'low'
    }), 'medium');
    await r.run('turn.complete', {
      ...ids,
      reason: 'answer'
    });
    return {
      result: 'ok'
    };
  });
  await simulateWorker(r, 'major');
  assert.equal((await r.finish()).text, 'ok');
  assert.match(r.cmd('agents'), /Medium effort · returned/);
});
for (const reason of ['refusal', 'error', 'aborted']) test('worker ' + reason + ' never counts as success', async () => {
  const r = await readyTeam();
  await r.step();
  const ids = {
    agentId: 'a1',
    turnId: 'child1'
  };
  await r.hooks['tool.call']({}, mixedAgent('small'), async event => {
    await r.run('turn.start', {
      ...ids,
      text: event.prompt
    });
    await r.step(ids);
    await r.run('turn.complete', {
      ...ids,
      reason
    });
    return {
      result: 'returned tool'
    };
  });
  assert.equal((await r.run('classic.Stop', {})).block, undefined);
  assert.match((await r.finish()).text, /could not verify/);
  assert.match(r.cmd('why'), /0\/2 workers/);
  assert.match(r.cmd('agents'), /refused|error|interrupted/);
});

test('worker without an answer or an observed request stays unverified', async () => {
  const r = await readyTeam('review');
  await r.step();
  await r.run('tool.call', mixedAgent('small'), {
    result: 'ok'
  });
  assert.match(r.cmd('agents'), /unverified/);
  assert.ok((await r.run('tool.call', mixedAgent('review'))).deny);
  assert.match((await r.finish()).text, /could not verify/);
});

test('aborted launch is isolated from the next turn', async () => {
  const r = await readyTeam();
  await r.step();
  await assert.rejects(r.hooks['tool.call']({}, mixedAgent('small'), async () => {
    throw Error('interrupted');
  }));
  assert.match(r.cmd('agents'), /interrupted/);
  await r.finish();
  await r.start('Adjust padding');
  assert.equal(await r.step(), 'low');
  assert.equal(await r.run('tool.call', {
    tool: 'Edit'
  }, 'ok'), 'ok');
});

test('queued, synthetic, dropped and rewritten prompts cannot lock the next turn', async () => {
  for (const event of [{
    isMeta: true
  }, {
    turnId: 'previous-turn'
  }, {
    command: {
      name: 'test'
    }
  }, {
    origin: {
      kind: 'peer'
    }
  }, {
    origin: {
      kind: 'task-notification'
    }
  }, {
    origin: {
      kind: 'scheduled-trigger'
    }
  }, {}]) {
    const r = mock();
    r.cmd('agents sequential');
    const next = e => Object.keys(event).length ? e : {
      drop: 'cancelled'
    };
    const submitted = await r.hooks['prompt.submit'](r.api, {
      text: mixed,
      ...event
    }, next);
    assert.equal(submitted.context, undefined);
    await r.start(mixed);
    assert.equal(await r.run('tool.call', {
      tool: 'Edit'
    }, 'ok'), 'ok');
  }
  const r = mock();
  r.cmd('agents review');
  await r.hooks['prompt.submit'](r.api, {
    text: mixed
  }, e => ({
    ...e,
    text: 'another request'
  }));
  await r.start(mixed);
  assert.equal(await r.run('tool.call', {
    tool: 'Write'
  }, 'ok'), 'ok');
});

test('worker output is priced once and omitted from the main output scenario', async () => {
  const r = await readyTeam('auto');
  const ui = {
    invalidate() {},
    open: async () => ({
      isPlaced: true
    }),
    resolve: () => ({
      Text: p => p.children[0],
      Box: p => p.children
    })
  };
  const step = async (turnId, agentId) => {
    const stream = r.hooks['turn.step']({
      ui
    }, {
      turnId,
      agentId,
      model: 'claude-opus-5-5',
      effort: 'xhigh'
    }, async function* () {
      return {
        usage: {
          input_tokens: 0,
          output_tokens: 1000
        }
      };
    });
    await stream.next();
  };
  await step('t');
  for (const key of ['small', 'major']) {
    await r.hooks['tool.call']({}, mixedAgent(key), async event => {
      await r.run('turn.start', {
        text: event.prompt,
        turnId: key,
        agentId: key
      });
      await step(key, key);
      await r.run('turn.complete', {
        turnId: key,
        agentId: key,
        reason: 'answer'
      });
      return {
        result: 'ok'
      };
    });
  }
  await r.finish();
  assert.match(r.cmd('why'), /\$0\.060 est/);
  assert.match(await r.cmd('summary'), /\$0\.040 est/);
  const panel = {
    requestId: 'autoeffort-control'
  };
  const key = key => r.hooks['ui.key']({
    ui
  }, {
    ...panel,
    key
  }, () => {});
  const draw = () => r.hooks['ui.render']({
    ui
  }, panel, () => {}).join('\n');
  await r.hooks['command.run']({
    ui
  }, {
    args: 'stats'
  });
  await key('right');
  assert.match(draw(), /What-if saving +\$0\.010 +14\.3%/);
  await key('right');
  assert.match(draw(), /Worker output +2,000/);
  await key('right');
  await key('right');
  assert.match(draw(), /Worker estimate +\$0\.040/);
  r.cmd('clearstats');
  assert.match(draw(), /No worker runs/);
});

test('at 24 to 72 columns and 6 to 26 rows the active choice and navigation remain visible', async () => {
  const r = mock();
  const api = {
    ui: {
      open: async () => ({
        isPlaced: true
      }),
      invalidate() {},
      resolve: () => ({
        Text: p => p,
        Box: p => p.children
      })
    }
  };
  const e = {
    requestId: 'autoeffort-control'
  };
  const press = key => r.hooks['ui.key'](api, {
    ...e,
    key
  }, () => {});
  for (const bodyRows of [6, 9, 11, 14, 18, 26]) for (const bodyColumns of [24, 30, 35, 39, 54, 72]) {
    const draw = () => {
      const rows = r.hooks['ui.render'](api, {
        ...e,
        props: {
          bodyColumns,
          scroll: {
            bodyRows
          }
        }
      }, () => {});
      assert.ok(rows.length <= bodyRows);
      assert.ok(rows.every(row => row.children[0].length <= bodyColumns));
      return rows;
    };
    await r.hooks['command.run'](api, {
      args: ''
    });
    for (let i = 0; i < 6; i++) {
      assert.equal(draw().filter(x => x.backgroundColor).length, 1);
      await press('down');
    }
    await press('g');
    for (const expected of ['Effort', 'Cost', 'Tokens', 'History', 'Workers']) {
      const rows = draw();
      assert.ok(rows[0].children[0].includes(expected));
      assert.match(rows.at(-1).children[0], /Enter Back/);
      await press('right');
    }
    await press('return');
    assert.equal(draw().filter(x => x.backgroundColor).length, 1);
  }
});

test('history holds 24 decisions without retaining pasted content', async () => {
  const r = mock();
  for (let i = 0; i < 32; i++) {
    await r.start('Correct typo in secret-test-file-' + i);
    await r.step();
    await r.finish();
  }
  const entries = r.cmd('history');
  assert.equal(entries.split('\n').length, 24);
  assert.doesNotMatch(entries, /secret-test-file/);
});

test('invalid pricing inputs cannot corrupt totals', () => {
  for (const n of [-1, NaN, Infinity]) assert.equal(quote(profile('opus-5-5'), {
    input_tokens: n,
    output_tokens: 1
  }), null);
  assert.equal(quote(profile('opus-5-5'), {
    input_tokens: 0,
    output_tokens: 1,
    cache_creation_input_tokens: -3
  }).cost, 20 / 1e6);
});

test('a project brief stays together while a separate task can split', () => {
  const project = 'Build a complete website for a studio:\n- Add a gallery\n- Add a contact form\n- Add a footer';
  assert.equal(decide(project).level, 'xhigh');
  assert.deepEqual(planWorkers(project, 'balanced', 'auto'), []);
  assert.deepEqual(planWorkers(project, 'balanced', 'sequential').map(j => [j.key, j.level]), [['major', 'xhigh']]);
  assert.equal(planWorkers(project + '\n- Also fix a typo in the existing README', 'balanced', 'auto').length, 2);
});

test('auto keeps same-effort work together alongside an independent feature', () => {
  const example = '- Fix typo\n- Update navbar\n- Create a major billing feature';
  const jobs = planWorkers(example, 'balanced', 'auto');
  assert.deepEqual(jobs.map(j => [j.items, j.level]), [[[1, 2], 'medium'], [[3], 'xhigh']]);
});

test('active scope wins over exclusions, explicit deep work and broad changes are respected', () => {
  assert.equal(decide('- Fix a typo\n- Do not build a new game', 'xhigh').level, 'low');
  assert.equal(decide('1. [x] Build a new game\n2. [ ] Fix a typo', 'xhigh').level, 'low');
  assert.equal(decide('Check the entire thing and polish the UI, fix issues and improve performance').level, 'xhigh');
  assert.equal(decide('Rewrite the entire database').level, 'xhigh');
  assert.equal(decide('Set up a new payment system').level, 'xhigh');
  assert.equal(decide('Ultrathink and correct a typo').level, 'xhigh');
});

test('explicit opt-outs take precedence in every worker mode', () => {
  for (const optOut of [
    'without any subagents',
    'without agents',
    'without any other agents',
    'do not use any other agents',
    'don’t launch additional sub-agents',
    'avoid using subagents',
    'no need for subagents',
    'without delegation',
    'keine Sub-Agenten'
  ]) {
    const request = 'Fix two typos and implement a major billing feature ' + optOut;
    for (const mode of ['auto', 'sequential', 'parallel', 'review']) {
      assert.deepEqual(planWorkers(request, 'balanced', mode), [], optOut + ' · ' + mode);
    }
  }
});

test('whole project briefs remain together in prose as well as lists', () => {
  for (const brief of [
    'Build a new website with a homepage and add a contact form.',
    'Build an e-commerce website for my coffee shop. Also add a footer.',
    'Create a new 3D game and add a restart button.',
    'Build a new website.\nAdd a hero section.\nAdd an image gallery.',
    '- Build a website\n- Add a contact form\n- Add a footer'
  ]) {
    assert.equal(decide(brief).level, 'xhigh', brief);
    assert.deepEqual(planWorkers(brief, 'balanced', 'auto'), [], brief);
    assert.deepEqual(planWorkers(brief, 'balanced', 'sequential').map(j => j.level), ['xhigh'], brief);
  }
  for (const brief of [
    'Build a new website and fix two typos in the existing project.',
    '- Build a new website\n- Correct the spelling of the footer\n- Fix a typo in the README'
  ]) assert.deepEqual(planWorkers(brief, 'balanced', 'auto').map(j => j.level), ['xhigh', 'medium'], brief);
});

test('game modes and color edits are distinct from complete new builds', () => {
  assert.equal(decide('Build a game mode').level, 'high');
  assert.equal(decide('Create a new game mode for two players').level, 'high');
  assert.equal(decide('Make the site blue').level, 'medium');
  assert.equal(decide('Make my website purple.').level, 'medium');
  assert.equal(decide('Make the website background #156d69').level, 'medium');
  assert.equal(decide('Make me a new blue website').level, 'xhigh');
});

test('diagnostics explain pass-through without including user text or custom model ids', async () => {
  const r = mock();
  assert.match(await r.cmd('doctor'), /No main request/);
  await r.start('Fix typo in private-file-439');
  await r.step({
    model: 'customer-internal-id'
  });
  assert.match(await r.cmd('doctor'), /outside the supported list/);
  assert.doesNotMatch(r.cmd('doctor'), /private-file-439|customer-internal-id/);
  await r.step({
    effort: undefined
  });
  assert.match(await r.cmd('doctor'), /No supported effort/);
  await r.step();
  assert.match(await r.cmd('doctor'), /Opus 5\.5 · Low effort/);
  await r.finish();
  r.cmd('clearstats');
  assert.match(await r.cmd('doctor'), /Usage cleared/);
});

test('offline simulation accepts a pasted checklist and ignores slash commands', () => {
  const r = mock();
  r.cmd('AGENTS    auto');
  assert.match(r.cmd('test\n' + mixed), /2 workers/);
  assert.match(r.cmd('test  /help'), /pass through/);
  assert.match(r.cmd('test'), /Try \/autoeffort test/);
  assert.match(r.cmd('help'), /doctor/);
});

test('an exception during submission discards the pending worker plan', async () => {
  const r = mock();
  r.cmd('agents auto');
  await assert.rejects(r.hooks['prompt.submit'](r.api, {
    text: mixed
  }, async () => {
    throw Error('Cancelled');
  }));
  await r.start(mixed);
  assert.equal(await r.run('tool.call', {
    tool: 'Edit'
  }, 'ok'), 'ok');
});

test('a failed preference read switches to preview and a failed write is reported', async () => {
  const r = mock();
  const fail = async () => {
    throw Error('unavailable');
  };
  const api = {
    command: {
      register: async () => {}
    },
    store: {
      get: fail,
      set: fail
    },
    ui: {
      log() {}
    }
  };
  await r.hooks['session.start'](api, {}, async () => ({}));
  assert.match(r.cmd('status'), /Preview/);
  assert.match(await r.cmd('doctor'), /Could not read/);
  const res = await r.hooks['command.run'](api, {
    args: 'save'
  });
  assert.match(res.text, /Could not save/);
  assert.match(await r.cmd('doctor'), /Could not save/);
});
