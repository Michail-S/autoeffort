import hashlib
import io
import json
import os
import runpy
import stat
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INSTALLER = ROOT / 'server/installer.py'
MARKET_FILE = '.claude-plugin/marketplace.json'
PLUGIN_FILE = 'plugins/autoeffort/.claude-plugin/plugin.json'


def package():
    installer = runpy.run_path(str(INSTALLER))
    version = installer['VERSION']
    files = {}
    for name in sorted(installer['FILES']):
        path = ROOT / ('docs/server.md' if name == 'README.md' else name)
        if path != path.resolve(strict=True) or not path.is_file():
            raise ValueError(f'Expected a regular source file at {path}')
        files[name] = path.read_bytes()

    manifest = json.loads(files[MARKET_FILE])
    if manifest['name'] != 'autoeffort-tools':
        raise ValueError('Wrong source marketplace')
    if json.loads(files[PLUGIN_FILE])['version'] != version:
        raise ValueError('Plugin and server installer versions differ')
    manifest['name'] = installer['MARKET']
    files[MARKET_FILE] = (json.dumps(manifest, indent=2, sort_keys=True) + '\n').encode()
    files['__main__.py'] = INSTALLER.read_bytes()

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w', compression=zipfile.ZIP_STORED) as archive:
        for name, data in sorted(files.items()):
            entry = zipfile.ZipInfo(name)
            entry.create_system = 3
            entry.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(entry, data)
    payload = buffer.getvalue()
    if len(payload) >= 8_000_000:
        raise ValueError('Archive exceeds the installer size limit')
    with tempfile.TemporaryDirectory() as folder:
        installer['unpack'](None, Path(folder), data=payload)
    return f'AutoEffort-{version}.zip', payload


def build(output):
    name, payload = package()
    output.mkdir(exist_ok=True, parents=True)
    if output.is_symlink():
        raise ValueError('Refusing to write through a symbolic link')
    path = output / name
    digest = hashlib.sha256(payload).hexdigest()
    checksum = f'{digest}  {name}\n'
    with tempfile.TemporaryDirectory(dir=output) as temp:
        staged = Path(temp) / name
        staged.write_bytes(payload)
        sums = Path(temp) / (name + '.sha256')
        sums.write_bytes(checksum.encode())
        os.replace(staged, path)
        os.replace(sums, output / sums.name)
    return path, checksum


if __name__ == '__main__':
    location, verification = build(ROOT / 'dist')
    print(f'Created {location}')
    print(verification, end='')
