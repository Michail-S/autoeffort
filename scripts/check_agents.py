import argparse
import json
import os
import re
import shutil
import subprocess
import tempfile
import threading
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PLUGIN = Path(__file__).resolve().parents[1] / 'plugins/autoeffort'
PROMPT = 'Fix the broken navbar in ui/routine.ts\nThen implement a major feature in ui/major.ts'
FILES = {'routine': 'export const navbar = "ready"\n', 'major': 'export const feature = "ready"\n'}
CASES = {
    'auto': (PROMPT, [('routine', 'medium'), ('major', 'xhigh')], 'medium'),
    'parallel': ('Implement a search filter in ui/routine.ts', [('routine', 'high')], 'medium'),
    'parallel-mixed': (PROMPT.replace('Then ', ''), [('routine', 'medium'), ('major', 'xhigh')], 'medium'),
    'off': (PROMPT, [], 'xhigh'),
}
USAGE = {'input_tokens': 20, 'output_tokens': 3}
SUMMARY = 'All assignments accounted for.'


def check(condition, message):
    if not condition:
        raise AssertionError(message)


class Fixture(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, payload):
        data = json.dumps(payload).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        self.reply({'data': []})

    def do_POST(self):
        if self.path.startswith('/v1/messages/count_tokens'):
            return self.reply({'input_tokens': 20})
        if self.path.partition('?')[0] != '/v1/messages':
            return self.reply({})
        if self.headers.get('x-api-key') != self.server.key:
            return self.send_error(403)
        request = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        block = self.server.respond(request)
        stop = 'tool_use' if block['type'] == 'tool_use' else 'end_turn'
        message = dict(id='msg_' + uuid.uuid4().hex, type='message', role='assistant', content=[],
                       model=request['model'], stop_reason=None, stop_sequence=None, usage=USAGE)
        if not request.get('stream'):
            return self.reply({**message, 'content': [block], 'stop_reason': stop})
        self.send_response(200)
        self.send_header('Content-Type', 'text/event-stream')
        self.end_headers()

        def emit(kind, **data):
            payload = json.dumps({'type': kind, **data})
            self.wfile.write(f'event: {kind}\ndata: {payload}\n\n'.encode())

        emit('message_start', message=message)
        if block['type'] == 'text':
            start = {'type': 'text', 'text': ''}
            delta = {'type': 'text_delta', 'text': block['text']}
        else:
            start = {**block, 'input': {}}
            delta = {'type': 'input_json_delta', 'partial_json': json.dumps(block['input'])}
        emit('content_block_start', index=0, content_block=start)
        emit('content_block_delta', index=0, delta=delta)
        emit('content_block_stop', index=0)
        emit('message_delta', delta={'stop_reason': stop, 'stop_sequence': None}, usage=USAGE)
        emit('message_stop')


class Scenario(ThreadingHTTPServer):
    def __init__(self, project):
        super().__init__(('127.0.0.1', 0), Fixture)
        self.key = 'local-' + uuid.uuid4().hex
        self.project = project
        self.route = []
        self.confirmed = []
        self.before_summary = None

    def respond(self, request):
        messages = json.dumps(request['messages'])
        worker = 'cc_is_subagent=true' in json.dumps(request.get('system'))
        tag = re.search(r'\[AE:(routine|major)\]', messages)
        role = (tag[1] if tag else 'unknown') if worker else 'main'
        self.route.append((role, request.get('output_config', {}).get('effort')))
        if not worker:
            self.before_summary = self.confirmed.copy()
            return {'type': 'text', 'text': SUMMARY}
        if self.scenario == 'partial':
            return {'type': 'text', 'text': 'I only completed the first item.'}
        if role not in FILES or f'ui/{role}.ts' not in messages:
            return {'type': 'text', 'text': 'Missing assignment.'}
        target = self.project / 'ui' / f'{role}.ts'
        result = next((part for msg in request['messages'] for part in msg.get('content', [])
                       if isinstance(part, dict) and part.get('tool_use_id') == 'toolu_write_' + role), None)
        if result is None:
            return {'type': 'tool_use', 'name': 'Write', 'id': 'toolu_write_' + role,
                    'input': {'file_path': str(target), 'content': FILES[role]}}
        if not result.get('is_error') and target.is_file() and target.read_text() == FILES[role]:
            self.confirmed.append(role)
            return {'type': 'text', 'text': f'Verified ui/{role}.ts.'}
        return {'type': 'text', 'text': 'Write failed.'}


def exercise(cli, root, mode, fork, scenario='success'):
    prompt, workers, main_effort = CASES[mode]
    project = root / 'project'
    (project / 'ui').mkdir(parents=True)
    (root / 'home').mkdir()
    (root / 'tmp').mkdir()
    plugin = shutil.copytree(PLUGIN, root / 'plugin')
    config = root / 'home/.claude'
    with Scenario(project) as server:
        server.scenario = scenario
        env = dict(PATH=os.defpath, HOME=str(root / 'home'), TMPDIR=str(root / 'tmp'),
                   LANG='C.UTF-8', CLAUDE_CONFIG_DIR=str(config), ANTHROPIC_API_KEY=server.key,
                   ANTHROPIC_BASE_URL=f'http://127.0.0.1:{server.server_port}',
                   CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC='1', DISABLE_AUTOUPDATER='1',
                   CLAUDE_CODE_MAX_RETRIES='0', GIT_CONFIG_NOSYSTEM='1')
        if fork:
            env['CLAUDE_CODE_FORK_SUBAGENT'] = '1'
        subprocess.run(['git', 'init', '-q'], cwd=project, env=env, check=True)

        def command(prompt):
            policy = [] if scenario == 'denied' else ['--allowedTools', 'Write']
            if scenario == 'plan':
                policy = ['--permission-mode', 'plan']
            args = [cli, '--plugin-dir', str(plugin), '--model', 'claude-opus-5-5', '--effort', 'xhigh',
                    '--no-session-persistence', '--max-turns', '7', '--setting-sources', 'user',
                    '--strict-mcp-config', *policy, '--tools', 'Agent,Write', '-p', prompt]
            return subprocess.check_output(args, cwd=project, env=env, text=True, timeout=45).strip()

        thread = threading.Thread(target=server.serve_forever, args=(0.05,), daemon=True)
        thread.start()
        try:
            command('/autoeffort save')
            store, = (config / 'plugins/store').glob('autoeffort*.json')
            settings = json.loads(store.read_text())
            setting = mode.split('-')[0]
            settings['preferences']['agents'] = setting
            store.write_text(json.dumps(settings))
            status = command('/autoeffort status')
            check('Agents ' + setting.capitalize() in status, status)
            answer = command(prompt)
            history = command('/autoeffort history global')
        finally:
            server.shutdown()
            thread.join()

        run = json.loads(store.read_text())['usage-v1']['recent'][0].get('run')
        if scenario != 'success':
            check(not any((project / 'ui').iterdir()), 'Unexpected write')
            if scenario == 'plan':
                check(server.route == [('main', 'xhigh')] and not run, 'Plan mode started work')
            elif scenario == 'denied':
                check(server.route == [('routine', 'medium')] * 2 + [('main', 'medium')], server.route)
                check('0/2 workers returned · blocked' in history and not run['rows'][1]['started'], history)
            elif scenario == 'partial':
                check(server.route == [('routine', 'medium')] + [('main', 'xhigh')] * 2, server.route)
                check('verify coverage' in history and run['rows'][0]['check'], history)
            print(f'PASS · {scenario} · {server.route}')
            return

        expected = [pair for pair in workers for _ in range(2)] + [('main', main_effort)]
        ordered = mode != 'parallel-mixed'
        observed = server.route if ordered else sorted(server.route[:-1]) + server.route[-1:]
        if not ordered:
            expected = sorted(expected[:-1]) + expected[-1:]
        check(observed == expected, f'Expected {expected}, observed {server.route}')
        check(SUMMARY in answer, answer)
        files = [name for name, _ in workers]
        check((server.before_summary == files if ordered else sorted(server.before_summary or []) == sorted(files)), f'Files verified before summary: {server.before_summary}')
        check(sorted(p.stem for p in (project / 'ui').iterdir()) == sorted(files), 'Unexpected files')
        if workers:
            count = len(workers)
            check(f'{count}/{count} workers returned' in history, history)
            check(run and run['steps'] == 2 * count, 'Unexpected worker request count')
        else:
            check(not run, 'Unexpected delegation with agents off')
        label = 'forced fork' if fork else 'default'
        print(f'PASS · Agents {mode} · {label} · {server.route}')


def main():
    parser = argparse.ArgumentParser(description='Check AutoEffort with the Claude CLI and a local simulated model.')
    parser.add_argument('cli', nargs='?', default='claude', help='Path to the Claude Code executable')
    args = parser.parse_args()
    cli = shutil.which(args.cli)
    if not cli:
        parser.error('Claude Code executable not found')
    for scenario in ['plan', 'denied', 'partial']:
        with tempfile.TemporaryDirectory(prefix='autoeffort-check-') as tmp:
            exercise(str(Path(cli).resolve()), Path(tmp).resolve(), 'auto', False, scenario)
    for mode, fork in [('auto', False), ('auto', True), ('parallel', False), ('parallel-mixed', False),
                       ('parallel-mixed', True), ('off', False)]:
        with tempfile.TemporaryDirectory(prefix='autoeffort-check-') as tmp:
            exercise(str(Path(cli).resolve()), Path(tmp).resolve(), mode, fork)


if __name__ == '__main__':
    main()
