# Share Global statistics across Linux accounts

Skip this setup if you run Claude Code under one account with one configuration directory. Its **Global** view already includes every tracked project and session in that installation.

For multiple accounts on one Linux server, an administrator can provision up to 32 local snapshots. Each participant installs AutoEffort, uses one Claude configuration for that UID and opts in separately. The helper adds no service, scheduler or network listener.

**Only use this with trusted participants.** Anyone with read access to the group can see the individual snapshots by numeric UID, including previously saved totals, model and mode breakdowns and activity patterns. The plugin shares aggregate counters. Prompts, paths, project and session records and turn history stay out of the snapshots. Participants can edit their own files. Treat all shared numbers as self-reported estimates and keep them out of billing and access decisions.

## 1. Provision slots as the administrator

Use a local Linux filesystem and a trusted, reviewed copy of [share.py](../server/share.py) from the repository. Save it under `/root/share.py` as a regular file owned and writable only by root. The optional helper is separate from the upgrade installer.

The example enrolls `root` and `alice`. Choose your own account names and a new dedicated group. Skip `groupadd` if you already created that group. Add every participating non-root user with `usermod -aG`.

```bash
groupadd autoeffort-stats &&
usermod -aG autoeffort-stats alice &&
/usr/bin/python3 -I -S /root/share.py --group autoeffort-stats root alice
```

The helper prints the command for each account. Repeating it keeps existing snapshots intact. It requires root ownership of the directory chain, rejects unsafe entries and sets up the following permissions.

| Location | Owner | Mode |
| --- | --- | --- |
| `/var/lib/autoeffort/` | root and the dedicated group | `0750` |
| `/var/lib/autoeffort/<uid>.json` | participating UID and the dedicated group | `0640` |

An empty `{}` means that account has yet to publish. If setup fails, inspect the directory and permissions before retrying. Keep the directory under root's control at all times. Never make it group-writable.

## 2. Opt in from each account

Start a new login after any group change. Run `id -u` in that account's shell, then use the matching command inside Claude Code. For example, only UID 0 should enter the following.

```text
/autoeffort share 0
/autoeffort stats global
```

Use your own UID, especially as root, which can write other participants' slots. Enabling sharing publishes existing local totals as well as future usage. Restart other open Claude Code processes after changing this setting. Reopen Global to refresh other accounts' snapshots. Project and Session remain local.

## 3. Verify or disable

After a second account has opted in and finished a task, reopen `/autoeffort stats global` on the first. If numbers look incomplete, check for warnings and stale or invalid snapshots. Confirm the correct UID, active group membership with `id`, matching permissions and that Claude Code allows the plugin to read and update this directory. Keep each account on a single configuration to avoid competing snapshots.

Run `/autoeffort share off` and restart any other Claude Code processes for that account to stop publishing. Its last snapshot stays visible to readers. To revoke access, the administrator should end the account's active sessions, remove it from the dedicated group and retire only its verified numeric snapshot. Do that before a UID is reassigned. Group removal cannot retract data already read, and root retains administrative access.
