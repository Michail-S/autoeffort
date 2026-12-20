# Linux server updates

This optional path keeps the earlier `autoeffort@autoeffort-private` installation working. For new installations, use the regular Claude Code marketplace instructions in the repository README. That setup runs as your normal account and requires no root access.

Use this installer only for a trusted Linux account that already runs Claude Code as root. It affects that account's Claude configuration across projects on the same machine. Other accounts keep their own plugins. Avoid enabling both `autoeffort-private` and `autoeffort-tools` for the same account.

**Global** combines usage across projects and sessions under this installation automatically. If you use several Unix accounts on one server, each account must opt in to sharing totals. See `docs/sharing.md` in the full GitHub repository for that optional setup. The server ZIP does not enable sharing.

## 1. Get the server build

Use the dedicated `AutoEffort-0.9.3.zip` release asset if one is available. GitHub's **Download ZIP** and **Source code** archives contain the repository. They cannot run as the server installer.

Alternatively, inspect a trusted checkout and build the archive in its repository root as an ordinary user. This requires Linux and Python 3.9 or newer, using only the standard library.

```bash
python3 -I -S scripts/build_server.py
```

The command creates `dist/AutoEffort-0.9.3.zip` and a matching `.sha256` file. It prints the expected SHA-256 digest. Keep that digest on the trusted build machine. A digest from the same untrusted upload as the installer cannot establish its authenticity.

## 2. Upload and verify

Upload the original server ZIP to `/root/AutoEffort-0.9.3.zip` as a regular, root-owned file with no other writers. Use a private root login with `HOME=/root` and a trusted, current Claude Code installation on the login PATH. Keep using the same Claude configuration directory as before.

In Bash, run the block below. Paste only the 64-character SHA-256 value from your trusted build or an independently verified release when prompted. Execution begins only after the checksum matches. Python starts the ZIP's code before its internal checks run, so do this on every upgrade.

```bash
cd /root &&
read -r -p 'Expected SHA-256 digest > ' digest &&
[[ $digest =~ ^[0-9A-Fa-f]{64}$ ]] &&
printf '%s  AutoEffort-0.9.3.zip\n' "$digest" | /usr/bin/sha256sum -c - &&
/usr/bin/python3 -I -S /root/AutoEffort-0.9.3.zip
```

The installer checks file types, permissions, ownership and archive entries. It stages files privately, runs Claude Code's plugin and marketplace validators, and switches the local marketplace under `/root/.autoeffort/market`. The first installation registers the local marketplace and installs the plugin. Updates reuse that registration. Uploading a file alone triggers nothing. No watcher or scheduler is added.

## 3. Check the installation

Restart any running Claude Code sessions so they load the new files. Run `/autoeffort status` and confirm it shows version 0.9.3. If the command is missing, check that `autoeffort@autoeffort-private` is enabled in `/plugin`. Organization settings may restrict mod hooks.

If Claude stopped after part of a request, run `claude --resume` from the same project and select that conversation. The upgrade does not replay your prompt. Check for running tasks before resuming work. Once all workers have stopped, you can run `/autoeffort agents off` and ask Claude to inspect the existing changes, finish only the outstanding items without subagents, then verify the whole request. Existing Claude Code permissions still apply.

### Check delegation

For automatic delegation on eligible prompts, run these commands individually in Claude Code. The save command keeps the current settings for new sessions under this account.

```text
/autoeffort on
/autoeffort agents auto
/autoeffort save
/autoeffort status
```

Check for `On` and `Agents Auto` in the status. Auto can keep a request in the main session. Use `/autoeffort agents` to inspect the worker report after a real request. The `/autoeffort test` command only previews a plan and launches no workers.

### Check saved usage

The update keeps saved settings and statistics from 0.9.0 and later. To verify the counters, use your next normal task. A real model turn can incur charges.

1. Wait for Claude to finish. Run `/autoeffort stats session` and note the turn count.
2. Exit, run `claude --resume` from the same directory and choose the same conversation. Run `/autoeffort stats session` again. The saved count should still be there.
3. Run `/autoeffort stats project` to include other conversations in the project. Run `/autoeffort stats global` to include other projects using the same Claude configuration and plugin installation.

Version 0.8.0 kept counters in memory. Resuming an older conversation cannot recover those lost counters. The local `/autoeffort test` command previews a decision without sending a model request, so it does not increase real usage. If a new task still fails to appear, check `/autoeffort doctor` and verify that you launched the same account and profile.

## Upload cleanup

If 0.9.1 stopped during hook validation, leave its original ZIP in place and run the 0.9.3 installer directly. The earlier failure happened before the release switch. A successful upgrade removes the verified 0.9.1 upload.

After installation succeeds, the verified upload and previously released AutoEffort ZIPs with known checksums and original names in `/root` are removed. Renamed, modified, linked or unsafe files stay in place. Failed validation keeps the upload. A repeat installation of the same files keeps the most recent distinct backup. Older modified or unrecognized backups remain under `/root/.autoeffort/preserved-*`.

## Rollback and recovery

When a previous release is available, run the following command from a trusted root login, then start a new Claude session. A second rollback swaps the same two releases back.

```bash
/usr/bin/python3 -I -S /root/.autoeffort/rollback.py --rollback
```

Rollback swaps plugin code only. Version 0.8.0 cannot display the new saved statistics. Only one installer or rollback can run at a time. After an interrupted update, verify the archive again and rerun the install command. The installer recovers an interrupted directory switch where possible. If it reports an unexpected file or state, preserve the affected files for inspection.

Manual removal can leave registration markers behind. If the local marketplace is missing, restore it with `claude plugin marketplace add /root/.autoeffort/market`. If only the plugin is missing, run `claude plugin install autoeffort@autoeffort-private`. Run just the steps needed for the current state.

## Remove the legacy installation

```bash
claude plugin uninstall autoeffort@autoeffort-private &&
claude plugin marketplace remove autoeffort-private
```

After both commands succeed, restart Claude Code. Before another server installation, clear the empty `installed` and `registered` marker files in `/root/.autoeffort`. Check for personal changes and preserved backups before removing any directories. You can now follow the public repository's normal user installation if desired.
