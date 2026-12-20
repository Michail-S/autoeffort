import contextlib
import hashlib
import io
import json
import os
import runpy
import shutil
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
PLUGIN_FILE = 'plugins/autoeffort/.claude-plugin/plugin.json'
PREVIOUS_ZIP = os.environ.get('AUTOEFFORT_PREVIOUS_ZIP')
OLD_NAME = Path(PREVIOUS_ZIP).name if PREVIOUS_ZIP else 'AutoEffort-0.9.2.zip'
OLD_VERSION = Path(OLD_NAME).stem.removeprefix('AutoEffort-')


def version_tuple(version):
    return tuple(map(int, version.split('.')))


@unittest.skipUnless(sys.platform.startswith('linux'), 'The server installer is Linux-only')
class TestInstaller(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.installer = runpy.run_path(str(ROOT / 'server/installer.py'))
        if OLD_NAME not in cls.installer['PRIOR'] or version_tuple(OLD_VERSION) < (0, 3, 0):
            raise ValueError('Expected a known server installer with its original file name')
        cls.builder = runpy.run_path(str(ROOT / 'scripts/build_server.py'))
        cls.name, cls.archive = cls.builder['package']()
        cls.version = version_tuple(cls.installer['VERSION'])

    def setUp(self):
        self.resources = contextlib.ExitStack()
        self.addCleanup(self.resources.close)
        self.home = Path(self.resources.enter_context(tempfile.TemporaryDirectory()))
        self.base = self.home / '.autoeffort'
        self.base.mkdir(mode=0o700)
        self.src = self.home / self.name
        self.market = self.base / 'market'
        self.back = self.base / 'previous'
        self.helper = self.base / 'rollback.py'
        self.prior = self.home / OLD_NAME
        self.upload()
        self.calls = []
        self.resources.enter_context(contextlib.redirect_stderr(io.StringIO()))
        self.resources.enter_context(contextlib.redirect_stdout(io.StringIO()))

    def upload(self):
        self.src.write_bytes(self.archive)
        self.src.chmod(0o600)

    def setup_old(self):
        path = PREVIOUS_ZIP
        if path:
            self.prior.write_bytes(Path(path).read_bytes())
            self.assertEqual(self.installer['fingerprint'](self.prior)[-1], self.installer['PRIOR'][OLD_NAME])
        with zipfile.ZipFile(self.prior if path else self.src) as archive:
            for name in self.installer['FILES']:
                archive.extract(name, self.market)
            if version_tuple(OLD_VERSION) >= (0, 4, 1):
                self.helper.write_bytes(archive.read('__main__.py') if path else b'fixture rollback helper')
        for marker in ('installed', 'registered'):
            (self.base / marker).touch()
        if path:
            self.assertEqual(self.installer['release'](self.market), version_tuple(OLD_VERSION))
            if self.helper.exists():
                self.assertIn(self.installer['fingerprint'](self.helper)[-1], self.installer['OLD_HELPERS'])
            self.assertIn(self.installer['tree_digest'](self.market), self.installer['ORIGINALS'])
            return
        manifest = self.market / PLUGIN_FILE
        plugin = json.loads(manifest.read_bytes())
        plugin['version'] = OLD_VERSION
        manifest.write_text(json.dumps(plugin))
        self.prior.write_bytes(b'fixture previous archive')
        prior_digest = self.installer['fingerprint'](self.prior)[-1]
        self.resources.enter_context(patch.dict(self.installer['PRIOR'], {OLD_NAME: prior_digest}))
        for field, digest in [
            ('OLD_HELPERS', self.installer['fingerprint'](self.helper)[-1]),
            ('ORIGINALS', self.installer['tree_digest'](self.market)),
        ]:
            allowlist = self.installer[field]
            allowlist.add(digest)
            self.addCleanup(allowlist.discard, digest)

    def install(self, rollback=False, callback=None):
        def run(*args):
            self.calls.append(args[0])
            if callback:
                callback(*args)

        code = runpy.run_path(str(self.helper)) if rollback else self.installer
        code['manage'](self.base, self.helper if rollback else self.src, run, rollback)

    def test_reproducible_archive_and_checksum(self):
        output = self.home / 'dist'
        path, checksum = self.builder['build'](output)
        self.assertEqual(path.read_bytes(), self.archive)
        expected = hashlib.sha256(self.archive).hexdigest() + '  ' + self.name + '\n'
        self.assertEqual(checksum, expected)
        self.assertEqual((output / (self.name + '.sha256')).read_text(), expected)
        with zipfile.ZipFile(path) as archive:
            self.assertIsNone(archive.testzip())
            self.assertEqual(set(archive.namelist()), self.installer['FILES'] | {'__main__.py'})
            self.assertEqual(len(archive.namelist()), 10)
            self.assertEqual(archive.read('__main__.py'), (ROOT / 'server/installer.py').read_bytes())
            entry = json.loads(archive.read('.claude-plugin/marketplace.json'))
            self.assertEqual(entry['name'], 'autoeffort-private')

    def test_fresh_and_repeat(self):
        self.install()
        self.assertEqual(self.installer['release'](self.market), self.version)
        self.assertEqual(self.calls, ['validate', 'validate', 'marketplace', 'install'])
        self.assertFalse(self.src.exists())
        self.upload()
        self.install()
        self.assertFalse(self.back.exists())
        self.assertEqual(self.calls.count('install'), 1)

    def test_upgrade_and_rollback(self):
        self.setup_old()
        previous = self.installer['tree_digest'](self.market)
        shutil.copytree(self.market, self.back)
        self.install()
        self.assertFalse(list(self.base.glob('preserved-*')))
        self.assertEqual(self.installer['tree_digest'](self.back), previous)
        current = self.installer['tree_digest'](self.market)
        self.assertEqual(self.installer['release'](self.market), self.version)
        self.assertEqual(self.installer['release'](self.back), version_tuple(OLD_VERSION))
        self.assertFalse(self.prior.exists())
        self.assertFalse(self.src.exists())
        self.assertEqual(self.calls, ['validate', 'validate'])
        self.upload()
        self.install()
        self.assertEqual(self.installer['release'](self.back), version_tuple(OLD_VERSION))
        self.install(rollback=True)
        self.assertEqual(self.installer['tree_digest'](self.market), previous)
        self.assertEqual(self.installer['tree_digest'](self.back), current)
        self.assertEqual(self.installer['release'](self.market), version_tuple(OLD_VERSION))
        self.assertEqual(self.installer['release'](self.back), self.version)
        self.install(rollback=True)
        self.assertEqual(self.installer['release'](self.market), self.version)
        self.assertEqual(self.installer['tree_digest'](self.market), current)
        self.assertEqual(self.installer['tree_digest'](self.back), previous)

    def test_modified_previous_zip_and_user_data_survive(self):
        self.setup_old()
        self.prior.write_bytes(b'modified archive')
        data = self.home / '.claude' / 'user-data'
        data.parent.mkdir()
        data.write_bytes(b'persisted state')
        self.install()
        self.install(rollback=True)
        self.assertEqual(self.prior.read_bytes(), b'modified archive')
        self.assertEqual(data.read_bytes(), b'persisted state')

    def test_reinstall_after_rollback_keeps_one_backup(self):
        self.setup_old()
        self.install()
        self.install(rollback=True)
        self.upload()
        self.install()
        self.assertEqual(self.installer['release'](self.market), self.version)
        self.assertEqual(self.installer['release'](self.back), version_tuple(OLD_VERSION))
        self.assertFalse(list(self.base.glob('preserved-*')))

    def test_rollback_requires_previous_release(self):
        self.install()
        with self.assertRaisesRegex(ValueError, 'No previous release'):
            self.install(rollback=True)
        self.assertEqual(self.installer['release'](self.market), self.version)

    def test_first_install_fails_and_retries(self):
        def fail(op, *args):
            if op == 'install':
                raise RuntimeError('failed')

        with self.assertRaises(RuntimeError):
            self.install(callback=fail)
        self.assertFalse(self.market.exists())
        self.assertTrue(self.src.exists())
        self.install()
        self.assertEqual(self.calls.count('marketplace'), 1)
        self.assertEqual(self.installer['release'](self.market), self.version)

    def test_failed_validation(self):
        self.setup_old()
        current_tree = self.installer['tree_digest'](self.market)
        helper = self.helper.read_bytes() if self.helper.exists() else None
        uploads = {path: path.read_bytes() for path in (self.src, self.prior)}

        def fail(*args):
            raise RuntimeError('validator refused')

        with self.assertRaises(RuntimeError):
            self.install(callback=fail)
        self.assertEqual(self.calls, ['validate'])
        for path, contents in uploads.items():
            self.assertEqual(path.read_bytes(), contents)
        self.assertEqual(self.installer['tree_digest'](self.market), current_tree)
        self.assertEqual(self.helper.read_bytes() if self.helper.exists() else None, helper)
        self.assertFalse(self.back.exists())
        self.install()
        self.assertEqual(self.installer['release'](self.market), self.version)
        self.assertEqual(self.installer['tree_digest'](self.back), current_tree)
        self.assertFalse(self.src.exists())
        self.assertFalse(self.prior.exists())
        self.install(rollback=True)
        self.assertEqual(self.installer['release'](self.market), version_tuple(OLD_VERSION))

    def test_leftover_rejected_upload_is_cleaned_only_after_success(self):
        self.setup_old()
        rejected = self.home / 'AutoEffort-0.9.1.zip'
        if rejected != self.prior:
            rejected.write_bytes(b'previously rejected upload')
            digest = self.installer['fingerprint'](rejected)[-1]
            self.resources.enter_context(patch.dict(self.installer['PRIOR'], {rejected.name: digest}))
        fingerprint = self.installer['fingerprint'](rejected)
        renamed = self.home / 'renamed.zip'
        shutil.copyfile(rejected, renamed)

        def validate(op, *args):
            self.assertEqual(op, 'validate')
            self.assertEqual(self.installer['fingerprint'](rejected), fingerprint)
            self.assertEqual(self.installer['release'](self.market), version_tuple(OLD_VERSION))

        self.install(callback=validate)
        self.assertEqual(self.calls, ['validate', 'validate'])
        self.assertFalse(rejected.exists())
        self.assertFalse(self.src.exists())
        self.assertEqual(self.installer['fingerprint'](renamed)[-1], fingerprint[-1])
        self.assertEqual(self.installer['release'](self.back), version_tuple(OLD_VERSION))

    def test_candidate_changed_during_validation(self):
        self.setup_old()

        def change(op, path):
            if op == 'validate':
                (Path(path) / 'README.md').write_text('unexpected change')

        with self.assertRaisesRegex(ValueError, 'Candidate changed'):
            self.install(callback=change)
        self.assertTrue(self.src.exists())
        self.assertEqual(self.installer['release'](self.market), version_tuple(OLD_VERSION))

    def test_modified_backup_preserved(self):
        self.setup_old()
        shutil.copytree(self.market, self.back)
        (self.back / 'personal').write_text('safe')
        self.install()
        kept = list(self.base.glob('preserved-*/market/personal'))
        self.assertEqual(len(kept), 1)
        self.assertEqual(kept[0].read_text(), 'safe')

    def test_known_old_backup_removed(self):
        self.setup_old()
        shutil.copytree(self.market, self.back)
        self.install()
        self.assertFalse(list(self.base.glob('preserved-*')))
        self.assertEqual(self.installer['release'](self.back), version_tuple(OLD_VERSION))

    def test_failed_first_helper(self):
        with patch.object(Path, 'replace', side_effect=OSError('full')):
            with self.assertRaises(OSError):
                self.install()
        self.assertFalse((self.base / 'installed').exists())
        self.assertTrue(self.src.exists())
        self.install()

    def test_extra_files_survive_repeated_install(self):
        self.setup_old()
        self.install()
        (self.market / 'generated').write_text('keep')
        self.upload()
        self.install()
        self.assertEqual((self.market / 'generated').read_text(), 'keep')
        self.assertEqual(self.installer['release'](self.back), version_tuple(OLD_VERSION))

    def test_failed_helper_change(self):
        self.setup_old()
        with patch.object(Path, 'replace', side_effect=OSError('full')):
            with self.assertRaises(OSError):
                self.install()
        self.assertEqual(self.installer['release'](self.market), version_tuple(OLD_VERSION))
        self.assertFalse(self.back.exists())
        self.assertTrue(self.src.exists())
        self.install()

    def test_restart_after_interruption(self):
        self.setup_old()
        self.market.rename(self.base / '.upgrading')
        self.install()
        self.assertEqual(self.installer['release'](self.market), self.version)
        self.assertEqual(self.installer['release'](self.back), version_tuple(OLD_VERSION))
        self.market.rename(self.base / '.rolling-back')
        self.back.rename(self.market)
        self.installer['recover'](self.base)
        self.assertEqual(self.installer['release'](self.market), version_tuple(OLD_VERSION))
        self.assertEqual(self.installer['release'](self.back), self.version)

    def test_suspicious_helper(self):
        self.helper.write_text('personal')
        with self.assertRaisesRegex(ValueError, 'Unrecognised rollback helper'):
            self.install()
        self.assertEqual(self.helper.read_text(), 'personal')

    def test_changed_marker_rejected(self):
        self.setup_old()
        (self.base / 'installed').write_text('personal')
        with self.assertRaisesRegex(ValueError, 'Unexpected file'):
            self.install()
        self.assertTrue(self.src.exists())

    def test_invalid_zip(self):
        with zipfile.ZipFile(self.src, 'a') as archive:
            archive.writestr('../escape', 'invalid')
        with self.assertRaisesRegex(ValueError, 'Unexpected ZIP contents'):
            self.install()
        self.assertTrue(self.src.exists())
        self.assertFalse((self.base / 'escape').exists())

    def test_changed_archive_is_preserved(self):
        def replace(op, *args):
            if op == 'install':
                self.src.write_text('new upload')

        self.install(callback=replace)
        self.assertEqual(self.src.read_text(), 'new upload')

    def test_unsafe_archive_rejected(self):
        self.src.chmod(0o666)
        with self.assertRaisesRegex(ValueError, 'Unsafe ownership'):
            self.install()
        self.assertFalse(self.calls)
        self.assertTrue(self.src.exists())

    def test_no_link_or_writable_cleanup(self):
        source = self.home / 'source'
        source.write_bytes(b'earlier archive')
        digest = hashlib.sha256(source.read_bytes()).hexdigest()
        symlink = self.home / 'AutoEffort-0.1.0.zip'
        hardlink = self.home / 'AutoEffort-0.2.0.zip'
        writable = self.home / 'AutoEffort-0.3.0.zip'
        changed = self.home / 'AutoEffort-0.5.0.zip'
        symlink.symlink_to(source)
        os.link(source, hardlink)
        shutil.copyfile(source, writable)
        writable.chmod(0o666)
        changed.write_text('unrelated')
        with patch.dict(self.installer['PRIOR'], {p.name: digest for p in [symlink, hardlink, writable, changed]}):
            self.install()
        self.assertTrue(symlink.is_symlink())
        self.assertTrue(hardlink.exists())
        self.assertTrue(writable.exists())
        self.assertEqual(changed.read_text(), 'unrelated')


if __name__ == '__main__':
    unittest.main()
