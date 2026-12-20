import fcntl
import hashlib
import io
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

VERSION = '0.9.3'
PRIOR = {
    'AutoEffort-0.9.2.zip': 'dc47571ec7dfefa34254d768dc446e1455b0174ac244210869faf6c848050f5c',
    'AutoEffort-0.9.1.zip': 'fe098a56c52e8f8d00b6b3129e9d08668b0ac48813fe3e664466f5a758be286f',
    'AutoEffort-0.9.0.zip': '15423be9cc30fecc8372d553878014e1f882c5e517adf30065b340b137632e88',
    'AutoEffort-0.8.0.zip': '84c4c4c84e09c6b4beeecb2aeb709da47524a254f70b99aa1439275b21079af9',
    'AutoEffort-0.7.0.zip': '6bea338e936491a70d497326730ee794bc522de341041d72207296929ccd27c1',
    'AutoEffort-0.6.0.zip': '44ed4bb8b7ddefd422974941f2837d89053ec6cd21ce4c2f4a9dd4a5a6095063',
    'AutoEffort-0.5.0.zip': 'b4d1d5d8099830ecd971b604e9463ad5f3708f31792bc73a10f2140df923cef3',
    'AutoEffort-0.4.1.zip': '7548f79d13a41927d410712f7c9a264c35dbbb7ac340bb7b2b31f342a4d97723',
    'AutoEffort-0.1.0.zip': '0b215a601ef5ebe63cb7c5818ac003776bfc74b37a476b7dd9672d128885d4c1',
    'AutoEffort-0.1.1.zip': '41df9ec2b5f596e4a5f43662d9894301dda609d7f0c9f9d81aacd001e2b53693',
    'AutoEffort-0.2.0.zip': '944a207b4f0cf677818edfd3de2bf05df83edb97a677dd92dc310ba60bef5673',
    'AutoEffort-0.3.0.zip': '0071b1d06332e359d38df8bfc5b9b226dfeab7ac28710574217644812c308271',
    'AutoEffort-0.4.0.zip': 'f2cd68994c492aa10fe48f7a818d0d55702a8d57c6c558ba30186350a6da5550',
}
MARKET = 'autoeffort-private'
PLUGIN = 'autoeffort@' + MARKET
FILES = {
    '.claude-plugin/marketplace.json', 'README.md',
    'plugins/autoeffort/.claude-plugin/icon.png',
    'plugins/autoeffort/.claude-plugin/plugin.json',
    'plugins/autoeffort/LICENSE', 'plugins/autoeffort/README.md',
    'plugins/autoeffort/hooks/hooks.json', 'plugins/autoeffort/hooks/register.mjs',
    'plugins/autoeffort/tests/router.test.mjs'
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def secure(path, directory=False):
    info = path.lstat()
    kind = stat.S_ISDIR if directory else stat.S_ISREG
    require(kind(info.st_mode) and info.st_uid == os.geteuid() and not info.st_mode & 0o022,
            f'Unsafe ownership, permissions or file type at {path}')
    if not directory:
        require(info.st_nlink == 1, f'Unexpected hard link at {path}')
    return info


def cleanup(archive, original):
    for name, expected in {**PRIOR, archive.name: original[-1]}.items():
        path = archive.parent / name
        try:
            found = fingerprint(path)
            if found[-1] != expected or (path == archive and found != original):
                print('Kept different file:', name)
                continue
            info = path.lstat()
            require((info.st_dev, info.st_ino, info.st_mtime_ns, info.st_ctime_ns) == found[:-1], 'File changed')
            path.unlink()
            print('Removed verified upload:', name)
        except FileNotFoundError:
            continue
        except (OSError, ValueError) as exc:
            print('Kept', name, exc, file=sys.stderr)


def verify_tree(path):
    secure(path, True)
    for child in path.iterdir():
        if child.is_symlink():
            raise ValueError(f'Unexpected symlink at {child}')
        if child.is_dir():
            verify_tree(child)
        else:
            secure(child)


def release(path):
    manifest = path / 'plugins/autoeffort/.claude-plugin/plugin.json'
    plugin = json.loads(manifest.read_text())
    market = json.loads((path / '.claude-plugin/marketplace.json').read_text())
    require(market['name'] == MARKET and len(market['plugins']) == 1 and
            market['plugins'][0]['source'] == './plugins/autoeffort' and
            market['plugins'][0]['name'] == plugin['name'] == 'autoeffort', 'Wrong plugin or marketplace')
    ver = plugin['version']
    require(re.fullmatch(r'[0-9]+[.][0-9]+[.][0-9]+', ver), 'Invalid release version')
    return tuple(map(int, ver.split('.')))


def snapshot(path):
    before = secure(path)
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), 'rb') as stream:
        info = os.fstat(stream.fileno())
        require(os.path.samestat(before, info) and before.st_ctime_ns == info.st_ctime_ns,
                f'File changed while opening: {path}')
        require(info.st_size < 8_000_000, 'Invalid file size')
        data = stream.read(8_000_000)
        after = secure(path)
        require(info.st_size == len(data) and os.path.samestat(info, after) and
                info.st_ctime_ns == after.st_ctime_ns, f'File changed during read: {path}')
        return (info.st_dev, info.st_ino, info.st_mtime_ns, info.st_ctime_ns,
                hashlib.sha256(data).hexdigest()), data


def fingerprint(path):
    return snapshot(path)[0]


def unpack(archive, dest, data=None):
    if data is None:
        data = snapshot(archive)[1]
    with zipfile.ZipFile(io.BytesIO(data)) as source:
        names = source.namelist()
        require(len(names) == len(FILES) + 1 and set(names) == FILES | {'__main__.py'},
                'Unexpected ZIP contents')
        for item in source.infolist():
            require(stat.S_ISREG(item.external_attr >> 16) and item.file_size < 2_100_000
                    and item.filename == item.orig_filename and item.compress_type in
                    (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED), 'Invalid ZIP entry')
            if item.filename == '__main__.py':
                continue
            path = dest / item.filename
            path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
            with path.open('xb') as output:
                output.write(source.read(item))
        helper = source.read('__main__.py')
    require(release(dest) == tuple(map(int, VERSION.split('.'))), 'Version mismatch')
    return helper


ORIGINALS = {
    '26864c3e64ced4c3a46eb368eb35c491ad4c91b8b23262fc32254c4b51ee1d8a',
    '88a0160be0c8892f13406e73f44f3a87dee6115903faf56a175bcd68951131a7',
    '891bb53c601afa5e736bad40ce04e076ebf19de97ec965a5d56e91b84cb0b8f1',
    '1a1c150d79942ba04bc1a843969fe72d4546e4b66a68145f8040f43876f2c5e3',
    'e175cc7b31e58d63dcb529dc8a1cf1d8f3f8b0a466779a0007281dd123bf9f12',
    'cc9ac6022014f3ad8d39e95bca92ce39bb72824b70733ca39a793a9adbcca532',
    '9b552590b4a94dbb344fdebbd343a00818665d02a9c574af1ba9ac7d829a8b7b',
    '62734da53f0aab7caacd3290e085ca1f5b6df65ebf876acbf213a340a10fdc35',
    'ae3353bb416a0fec958ea2b54647df1d7321c26ee3b734fc9c887258b3e1a809',
    '0cfe7df951059caea73b333e5593459cbfab60cd0f6c88868bc6159d0f86ffaf',
}
OLD_HELPERS = {
    '4d7c56dbf1af307df9df6b6972ba208c9b4f7e871aeee305d9308af82c438cdc',
    '9b0700c826214f8f30cd4c10c54931132dda316219023f55e6c13914bdbc95d1',
    'aea93336a6bf8733b8083b16ea79baec112dd6e198c03daa251adf8da3c7e2da',
    'fee3be7bd44264de94138e3aa6d349b36bc891302fac87f09173377891ba027a',
    '2112fcf3dd03b22f2d289c21b00ff6270bba1df10ca7088e8b6753e99292de8f',
    'b2d6a109b3fe4f62b5e0124901b2522f0015e691393a927f5496b3feb4899fe6',
    '8f59f13a418b955a750cceef8ea3cb57d573b751ee4c4953d2d92aa01d194036',
    'eb165f3a685746a6c20f2e7413bc2ad1a2d2af3cfd5ee54e4e381cbd51beab9b',
}


def tree_digest(folder):
    directories = {str(p) for name in FILES for p in Path(name).parents if str(p) != '.'}
    if {str(p.relative_to(folder)) for p in folder.rglob('*')} != FILES | directories:
        return None
    result = hashlib.sha256()
    for name in sorted(FILES):
        result.update(bytes.fromhex(fingerprint(folder / name)[-1]))
    return result.hexdigest()


def retire(folder):
    if not os.path.lexists(folder):
        return
    verify_tree(folder)
    digest = tree_digest(folder)
    if digest in ORIGINALS or (digest and digest == tree_digest(folder.parent / 'market')):
        shutil.rmtree(folder)
    else:
        kept = Path(tempfile.mkdtemp(prefix='preserved-', dir=folder.parent))
        folder.rename(kept / 'market')
        print('Kept a modified or unrecognised release at', kept)


def checked_release(folder):
    verify_tree(folder)
    return release(folder)


def recover(base):
    current, backup, retired = (base / x for x in ('market', 'previous', '.retired'))
    for name in ('.upgrading', '.rolling-back'):
        rescue = base / name
        if not os.path.lexists(rescue):
            continue
        checked_release(rescue)
        if not os.path.lexists(current):
            rescue.rename(current)
        else:
            checked_release(current)
            if os.path.lexists(backup):
                checked_release(backup)
                require(name == '.upgrading' and not os.path.lexists(retired),
                        'Unexpected recovery state. Release folders left in place.')
                backup.rename(retired)
            rescue.rename(backup)
        print('Recovered an interrupted release switch.')
    if os.path.lexists(retired):
        checked_release(current)
        checked_release(backup)
        retire(retired)


def swap(base, staged, run, rollback=False, helper=None):
    current, backup, retired = (base / x for x in ('market', 'previous', '.retired'))
    installed, added = (base / x for x in ('installed', 'registered'))
    rescue = base / ('.rolling-back' if rollback else '.upgrading')
    recover(base)
    for marker in (installed, added):
        if os.path.lexists(marker):
            secure(marker)
            require(marker.stat().st_size == 0, f'Unexpected file at {marker}')
    old = checked_release(current) if os.path.lexists(current) else None
    if os.path.lexists(backup):
        checked_release(backup)
    require(old or not (installed.exists() or backup.exists()), 'Current installation is missing')
    if rollback:
        require(installed.exists() and backup.is_dir(), 'No previous release available')
        candidate = backup
    else:
        candidate = staged
        version = checked_release(staged)
        require(not old or version >= old, 'Older release refused. Use --rollback instead.')
    before = tree_digest(candidate)
    if not rollback:
        require(before, 'Unexpected files in staged release')
    run('validate', str(candidate / 'plugins/autoeffort'))
    run('validate', str(candidate))
    checked_release(candidate)
    require(tree_digest(candidate) == before, 'Candidate changed during validation')
    unchanged = (old and not rollback and version == old and
                 all((current / name).exists() and fingerprint(staged / name)[-1] ==
                     fingerprint(current / name)[-1] for name in FILES))
    moved = []

    def move(src, dest):
        require(not os.path.lexists(dest), f'Destination already exists: {dest}')
        src.rename(dest)
        moved.append((dest, src))

    try:
        if not unchanged:
            if old:
                move(current, rescue)
            move(candidate, current)
        if not installed.exists():
            if helper:
                helper.replace(base / 'rollback.py')
                helper = None
            if not added.exists():
                run('marketplace', 'add', str(current))
                added.touch(exist_ok=False)
            run('install', PLUGIN)
            installed.touch(exist_ok=False)
        if old and not unchanged:
            if backup.exists():
                move(backup, retired)
            move(rescue, backup)
        if helper:
            helper.replace(base / 'rollback.py')
    except BaseException:
        for src, dest in reversed(moved):
            require(not os.path.lexists(dest), f'Interrupted switch. Preserve {base} and retry.')
            src.rename(dest)
        raise
    retire(retired)


def manage(base, archive, run, rollback=False):
    with tempfile.TemporaryDirectory(dir=base) as tmp:
        staged = Path(tmp) / 'new'
        staged.mkdir()
        helper = None
        if not rollback:
            original, data = snapshot(archive)
            helper = Path(tmp) / 'rollback.py'
            helper.write_bytes(unpack(archive, staged, data))
            installed_helper = base / 'rollback.py'
            if os.path.lexists(installed_helper):
                before = fingerprint(installed_helper)[-1]
                require(before == fingerprint(helper)[-1] or before in OLD_HELPERS,
                        f'Unrecognised rollback helper at {installed_helper}. Preserve it separately first.')
            require(original == fingerprint(archive), 'Upload changed during staging')
        swap(base, staged, run, rollback, helper)
    version = '.'.join(map(str, release(base / 'market')))
    print(f'AutoEffort {version} ready. Start a new claude session.')
    if not rollback:
        cleanup(archive, original)


def main():
    os.umask(0o077)
    require(os.geteuid() == 0 and os.environ.get('HOME') == '/root', 'Run from the intended root login with HOME=/root')
    require(sys.argv[1:] in ([], ['--rollback']), 'Only optional argument is --rollback')
    home = Path('/root')
    secure(home, True)
    archive = Path(sys.argv[0]).absolute()
    rollback = bool(sys.argv[1:])
    if rollback:
        require(archive == home / '.autoeffort' / 'rollback.py', 'Use the installed rollback helper')
    else:
        require(archive == home / f'AutoEffort-{VERSION}.zip', f'Expected /root/AutoEffort-{VERSION}.zip')
    secure(archive)
    binary = shutil.which('claude')
    require(binary and os.path.isabs(binary), 'Claude Code is missing from the login PATH')
    cli = Path(binary).resolve(strict=True)
    secure(cli)
    for directory in cli.parents:
        secure(directory, True)
    base = home / '.autoeffort'
    base.mkdir(mode=0o700, exist_ok=True)
    secure(base, True)
    require(not base.stat().st_mode & 0o077, 'Expected private mode 0700 for /root/.autoeffort')

    def run(*args):
        subprocess.run([str(cli), 'plugin', *args], cwd=base, check=True, timeout=120)

    lock = os.open(base, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise RuntimeError('Another AutoEffort installation or rollback is running.') from None
        manage(base, archive, run, rollback)
    finally:
        os.close(lock)


if __name__ == '__main__':
    try:
        main()
    except Exception as exc:
        sys.exit(f'AutoEffort stopped: {exc}')
