import argparse
import fcntl
import grp
import os
import pwd
import re
import stat
import sys
from contextlib import ExitStack

ADMIN = 0
DIRECTORY = 'autoeffort'
MAX_USERS = 32
MAX_UID = 4294967294


def require(condition, message):
    if not condition:
        raise ValueError(message)


def resolve_accounts(group_name, names):
    group = grp.getgrnam(group_name)
    require(group.gr_gid != 0 and grp.getgrgid(group.gr_gid).gr_name == group_name,
            'Use an existing dedicated group with its own nonzero GID')
    require(1 <= len(names) <= MAX_USERS, 'Choose 1 to 32 accounts')
    users = {}
    for name in names:
        account = pwd.getpwnam(name)
        uid = account.pw_uid
        require(0 <= uid <= MAX_UID and pwd.getpwuid(uid).pw_name == name and uid not in users,
                f'Invalid, aliased or duplicate account {name!r}')
        require(uid == ADMIN or group.gr_gid in os.getgrouplist(name, account.pw_gid),
                f'Add {name!r} to the dedicated group first')
        users[uid] = name
    return group.gr_gid, users


def directory(stack, name, parent=None):
    fd = os.open(name, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=parent)
    stack.callback(os.close, fd)
    info = os.fstat(fd)
    require(info.st_uid == ADMIN and not info.st_mode & 0o022, f'Unsafe directory {name!r}')
    return fd


def check_acl(fd):
    require(not {'system.posix_acl_access', 'system.posix_acl_default'}.intersection(os.listxattr(fd)),
            'Extended POSIX ACLs are not supported on the shared directory or slots')


def check_slot(folder, name, gid):
    require(re.fullmatch(r'(?:0|[1-9][0-9]{0,9})\.json', name), 'Unexpected file in shared directory')
    uid = int(name[:-5])
    info = os.stat(name, dir_fd=folder, follow_symlinks=False)
    require(uid <= MAX_UID and stat.S_ISREG(info.st_mode) and stat.S_IMODE(info.st_mode) == 0o640 and
            info.st_uid == uid and info.st_gid == gid and info.st_nlink == 1, f'Unsafe slot {name}')
    fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=folder)
    try:
        require(os.path.samestat(info, os.fstat(fd)), f'Slot changed while opening {name}')
        check_acl(fd)
    finally:
        os.close(fd)


def create_slot(folder, uid, gid):
    name = f'{uid}.json'
    fd = os.open(name, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600, dir_fd=folder)
    try:
        check_acl(fd)
        require(os.write(fd, b'{}') == 2, 'Incomplete initial snapshot')
        os.fsync(fd)
        os.fchmod(fd, 0o640)
        os.fchown(fd, uid, gid)
    except Exception:
        if os.path.samestat(os.fstat(fd), os.stat(name, dir_fd=folder, follow_symlinks=False)):
            os.unlink(name, dir_fd=folder)
        raise
    finally:
        os.close(fd)


def provision(parent, gid, users):
    with ExitStack() as stack:
        try:
            os.mkdir(DIRECTORY, 0o700, dir_fd=parent)
        except FileExistsError:
            new = False
        else:
            new = True
        folder = directory(stack, DIRECTORY, parent)
        fcntl.flock(folder, fcntl.LOCK_EX | fcntl.LOCK_NB)
        check_acl(folder)
        if new:
            os.fchown(folder, ADMIN, gid)
            os.fchmod(folder, 0o750)
        info = os.fstat(folder)
        require(info.st_gid == gid and stat.S_IMODE(info.st_mode) == 0o750,
                'Shared directory must have the dedicated group and mode 0750')
        existing = set(os.listdir(folder))
        require(len(existing.union(f'{uid}.json' for uid in users)) <= MAX_USERS,
                'At most 32 slots may be provisioned')
        for name in existing:
            check_slot(folder, name, gid)
        for uid in users:
            if f'{uid}.json' not in existing:
                create_slot(folder, uid, gid)
        os.fsync(folder)


def main():
    parser = argparse.ArgumentParser(description='Provision optional AutoEffort statistics sharing on Linux.')
    parser.add_argument('--group', required=True, help='Existing dedicated reader group')
    parser.add_argument('accounts', nargs='+', help='Participating Linux account names')
    args = parser.parse_args()
    require(sys.platform.startswith('linux') and os.geteuid() == ADMIN, 'Run as root on Linux')
    gid, users = resolve_accounts(args.group, args.accounts)
    with ExitStack() as stack:
        base = directory(stack, '/')
        for name in ('var', 'lib'):
            base = directory(stack, name, base)
        provision(base, gid, users)
    print('Each account can opt in from its own Claude Code session using its own UID.')
    for uid, user in users.items():
        print(f'{user!r}  /autoeffort share {uid}')


if __name__ == '__main__':
    try:
        main()
    except (KeyError, ValueError, OSError) as error:
        sys.exit(f'Sharing setup stopped. Check names, group and file permissions. {error}')
