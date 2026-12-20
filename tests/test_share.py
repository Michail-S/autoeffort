import contextlib
import os
import runpy
import stat
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parents[1] / 'server/share.py'


@unittest.skipUnless(sys.platform.startswith('linux'), 'Statistics sharing is Linux-only')
class TestSharing(unittest.TestCase):
    def setUp(self):
        self.stack = contextlib.ExitStack()
        self.addCleanup(self.stack.close)
        self.home = Path(self.stack.enter_context(tempfile.TemporaryDirectory()))
        self.folder = self.home / 'autoeffort'
        self.uid, self.gid = os.geteuid(), os.getegid()
        self.slot = self.folder / f'{self.uid}.json'
        self.code = runpy.run_path(str(SCRIPT))['main'].__globals__
        self.code['ADMIN'] = self.uid
        self.base = self.code['directory'](self.stack, str(self.home))

    def provision(self):
        self.code['provision'](self.base, self.gid, {self.uid: 'account'})

    def test_create_and_repeat_preserves_snapshots(self):
        self.provision()
        self.assertEqual(self.slot.read_bytes(), b'{}')
        self.assertEqual(stat.S_IMODE(self.folder.stat().st_mode), 0o750)
        self.assertEqual(stat.S_IMODE(self.slot.stat().st_mode), 0o640)
        self.assertEqual(self.slot.stat().st_uid, self.uid)
        self.assertEqual(self.slot.stat().st_gid, self.gid)
        self.slot.write_bytes(b'{"totals":123}')
        self.provision()
        self.assertEqual(self.slot.read_bytes(), b'{"totals":123}')

    def test_rejects_symlink_directory(self):
        self.folder.symlink_to(self.home, target_is_directory=True)
        with self.assertRaises(OSError):
            self.provision()
        self.assertEqual(list(self.home.iterdir()), [self.folder])

    def test_rejects_writable_directory_or_wrong_group(self):
        self.provision()
        self.folder.chmod(0o770)
        with self.assertRaises(ValueError):
            self.provision()
        self.folder.chmod(0o750)
        with self.assertRaises(ValueError):
            self.code['provision'](self.base, self.gid + 1, {self.uid: 'account'})

    def test_rejects_symlink_hardlink_and_wrong_mode_slots(self):
        self.provision()
        self.slot.chmod(0o664)
        with self.assertRaises(ValueError):
            self.provision()
        self.slot.chmod(0o640)
        outside = self.home / 'other'
        os.link(self.slot, outside)
        with self.assertRaises(ValueError):
            self.provision()
        self.slot.unlink()
        self.slot.symlink_to(outside)
        with self.assertRaises(ValueError):
            self.provision()
        self.assertEqual(outside.read_bytes(), b'{}')

    def test_rejects_unexpected_name_or_impostor_before_creating(self):
        self.provision()
        self.slot.unlink()
        for label in ('stray', '00.json', '4294967295.json', f'{self.uid + 1}.json'):
            other = self.folder / label
            other.write_bytes(b'keep')
            other.chmod(0o640)
            with self.assertRaises(ValueError):
                self.provision()
            self.assertFalse(self.slot.exists())
            self.assertEqual(other.read_bytes(), b'keep')
            other.unlink()

    def test_no_overwrite_even_after_check(self):
        self.provision()
        self.slot.write_bytes(b'keep')
        with self.assertRaises(FileExistsError):
            self.code['create_slot'](self.base_for_slots(), self.uid, self.gid)
        self.assertEqual(self.slot.read_bytes(), b'keep')

    def base_for_slots(self):
        return self.code['directory'](self.stack, 'autoeffort', self.base)

    def test_provisioning_lock_and_cap(self):
        self.provision()
        with self.assertRaises(ValueError):
            self.code['provision'](self.base, self.gid, dict.fromkeys(range(33)))
        lock = self.code['fcntl']
        lock.flock(self.base_for_slots(), lock.LOCK_EX)
        with self.assertRaises(BlockingIOError):
            self.provision()

    def test_refuses_acl_and_partial_initial_write(self):
        with patch.object(os, 'listxattr', return_value=['system.posix_acl_default']):
            with self.assertRaises(ValueError):
                self.provision()
        self.assertFalse(self.slot.exists())
        self.folder.rmdir()
        with patch.object(os, 'write', return_value=1):
            with self.assertRaises(ValueError):
                self.provision()
        self.assertFalse(self.slot.exists())
        self.provision()

    def test_requires_unique_accounts_and_membership(self):
        self.code['ADMIN'] = 0
        group = SimpleNamespace(gr_gid=77, gr_name='shared')
        accounts = [
            SimpleNamespace(pw_name='root', pw_uid=0, pw_gid=0),
            SimpleNamespace(pw_name='member', pw_uid=1, pw_gid=200),
            SimpleNamespace(pw_name='other', pw_uid=2, pw_gid=100),
        ]
        by_name = {a.pw_name: a for a in accounts}
        self.stack.enter_context(patch.object(self.code['grp'], 'getgrnam', return_value=group))
        self.stack.enter_context(patch.object(self.code['grp'], 'getgrgid', return_value=group))
        self.stack.enter_context(patch.object(self.code['pwd'], 'getpwnam', side_effect=by_name.get))
        self.stack.enter_context(patch.object(self.code['pwd'], 'getpwuid', side_effect=accounts.__getitem__))
        self.stack.enter_context(patch.object(os, 'getgrouplist', side_effect=lambda name, _: [77] if name == 'member' else []))
        resolve = self.code['resolve_accounts']
        self.assertEqual(resolve('shared', ['root', 'member']), (77, {0: 'root', 1: 'member'}))
        for names in (['other'], ['member', 'member'], ['root'] * 33):
            with self.assertRaises(ValueError):
                resolve('shared', names)
        group.gr_gid = 0
        with self.assertRaises(ValueError):
            resolve('shared', ['root'])

    def test_refuses_non_root_before_touching_filesystem(self):
        self.code['ADMIN'] = 0
        with patch.object(os, 'geteuid', return_value=11), patch.object(sys, 'argv', ['share.py', '--group', 'x', 'member']):
            with self.assertRaisesRegex(ValueError, 'root'):
                self.code['main']()
