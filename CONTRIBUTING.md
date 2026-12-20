# Contributing

Keep the router local and explain changes with a small prompt example. Use synthetic prompts and remove identifying information from logs and screenshots. Follow the [security policy](SECURITY.md) for sensitive reports.

## Run the checks

Use Node.js 22 or 24 and Python 3.11 or newer on Linux for the full suite. The router itself runs inside Claude Code. No npm or pip dependencies are required for these checks.

```bash
python3 scripts/build_preview.py
python3 scripts/build_preview.py --check
node --test plugins/autoeffort/tests/router.test.mjs tests/*.mjs
python3 -m unittest discover -s tests
python3 -I -S scripts/build_server.py
```

Before publishing, run the native checks from the repository root with Claude Code 2.1.353. The JavaScript tests alone cannot detect the hook syntax restrictions enforced by Claude Code.

```bash
claude plugin validate ./plugins/autoeffort --strict
claude plugin validate . --strict
claude plugin test ./plugins/autoeffort
python3 -I -S scripts/check_agents.py
```

The agent check runs the real CLI in disposable projects with a local simulated model. It checks worker efforts, actual file writes, background reports, summary order, plan mode, denied writes, incomplete answers and saved statistics. It uses a temporary profile with no personal credentials.

Try local changes in a separate Claude Code profile without another copy enabled. Use `claude --plugin-dir ./plugins/autoeffort` from the repository root. Check `/autoeffort status`, the panel, a one-time override and `/autoeffort test`. Test delegation only in a disposable project where you can inspect every change. A real model run may incur charges.

## Repository layout

| Location | Purpose |
| --- | --- |
| `.claude-plugin/marketplace.json` | Public marketplace with one relative plugin source |
| `plugins/autoeffort/hooks/register.mjs` | Routing, worker planning, UI and event handlers |
| `plugins/autoeffort/tests/` | Classifier and simulated Claude Code events |
| `scripts/preview.template.html` | Demo shell that hosts the real hook code |
| `docs/index.html` | Generated, self-contained demo. Regenerate after changing the hook, template, manifest or icon. |
| `server/installer.py` | Optional legacy Linux installer packaged only by the build script |
| `tests/` | Preview, repository and Linux installer checks |

## Before submitting

Add a regression test for a bug or an example and a counterexample for a routing change. Confirm worker planning preserves explicit opt-outs. Keep credential-like test strings fictitious. Check the README and the guide when changing commands. Include updated generated files, and leave `dist/` out of commits.

CI runs on pushes and pull requests with read-only repository access. The native validation workflow also runs on demand under **Actions**. It uses a pinned Claude Code CLI to check the repository and the extracted Linux release without starting a model session.
