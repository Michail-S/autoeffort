<p align="center">
  <img src="docs/assets/banner.png" alt="AutoEffort — automatic effort for Claude Code, from Low to XHigh" width="100%">
</p>

<p align="center">
  <strong>A typo gets Low. A whole new website gets XHigh.</strong><br>
  AutoEffort picks a reasoning level for each task and shows you why.
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#try-it">Examples</a> ·
  <a href="#statistics">Statistics</a> ·
  <a href="#mixed-requests">Subagents</a> ·
  <a href="docs/guide.md">User guide</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="LICENSE">MIT license</a>
</p>

**AutoEffort** is an independent Claude Code plugin. It uses local rules to choose an effort level for the model you already use. There is no extra model call for classification, no API key to configure and no background service. The default is **Balanced** with subagent routing **Off**.

<p align="center">
  <img src="docs/assets/controls.png" width="49%" alt="Settings demo with Balanced priority and Auto agents selected">
  <img src="docs/assets/usage.png" width="49%" alt="Usage demo showing the effort distribution for thirteen sample turns">
</p>

*The panels above use simulated data. To try the controls without installing, download [the offline demo](docs/index.html) with GitHub’s Download raw file button and open it in a browser. Paste a checklist and select **Compare with Auto agents**. Your test prompts stay in the browser.*

## Install

Use a recent Claude Code terminal release with mods enabled. Keyboard controls require **2.1.333 or newer**. Check your version in a terminal with `claude --version`. You can install as your normal user without Python, npm or administrator privileges.

### 1. Add this repository

On GitHub, choose **Code → HTTPS** and copy this repository’s clone URL. In a Claude Code session, type `/plugin marketplace add`, add a space, paste the URL and press Enter. Review the source and confirm the marketplace if you trust it.

### 2. Install the plugin

Run this inside Claude Code. Select **Install for you** if prompted to choose a scope.

```text
/plugin install autoeffort@autoeffort-tools
```

### 3. Start a fresh session

Exit Claude Code and run `claude` as usual. You can do this from any project under the same account. Check that AutoEffort loaded.

```text
/autoeffort status
```

On a fresh install, expect `AutoEffort 0.9.2 · On · Balanced · Agents Off`. You’re ready to work.

<details>
<summary><strong>Already cloned the repo or downloaded the source ZIP?</strong></summary>

Extract the archive if needed. Keep the folder in a permanent location. In a macOS or Linux terminal, open the directory containing this README and run the following.

```bash
claude plugin marketplace add "$PWD" &&
claude plugin install autoeffort@autoeffort-tools --scope user
```

On Windows PowerShell, run these commands one at a time.

```powershell
claude plugin marketplace add (Get-Location).Path
claude plugin install autoeffort@autoeffort-tools --scope user
```

Start a new Claude Code session. A local marketplace reads the files from this directory, so moving or deleting it will break the installation.

</details>

> [!IMPORTANT]
> Already using the earlier `autoeffort-private` server installer? Follow the [upgrade and rollback guide](docs/server.md) first. Keep only one copy of AutoEffort enabled per account.

## Try it

Run these examples one at a time in Claude Code. The `test` command previews a routing decision without performing the task or launching workers.

```text
/autoeffort test Fix a typo in the footer
/autoeffort test Add a tooltip to the save button
/autoeffort test Fix the login bug
/autoeffort test Build a complete website for a coffee shop
```

| Example | Balanced on Opus 5.5 | Reason |
| --- | --- | --- |
| Fix a typo in the footer | **Low** | One cosmetic edit |
| Add a tooltip to the save button | **Medium** | A small UI change |
| Fix the login bug | **High** | Authentication needs care |
| Fix a race condition in checkout | **XHigh** | Timing and shared state |
| Build a complete website or a 3D game | **XHigh** | A whole project |

The actual request depends on the model and its supported levels. Unknown models and unsupported effort values pass through. See [model coverage and limitations](docs/guide.md#models).

## Make it yours

Open `/autoeffort`. Use **↑ ↓** to move and **← →** to adjust. **Enter** opens a page or applies changes for this session. **S** saves defaults, **G** opens statistics and **Esc** closes the panel without applying edits.

| I want to… | Command |
| --- | --- |
| See suggestions without changing effort | `/autoeffort shadow` |
| Turn automatic routing back on | `/autoeffort on` |
| Favor quality on routine work | `/autoeffort quality` |
| Override just the next main turn | `/autoeffort next xhigh` |
| Understand the last decision | `/autoeffort why` |
| See effort, costs, tokens, history and worker results | `/autoeffort stats` |
| Remember my settings for future sessions | `/autoeffort save` |
| Leave the incoming effort unchanged | `/autoeffort off` |

## Mixed requests

With agents **Off**, the most demanding detected task sets the effort for the whole turn. With agents **Auto**, a mixed checklist can use different effort levels. Try this example with routing on.

```text
/autoeffort agents auto
/autoeffort test 1. Fix a typo in the footer. 2. Correct spelling on the About page. 3. Implement a major billing feature.
```

| Role | Assignment | Requested effort |
| --- | --- | --- |
| Coordinator | Assign work and summarize results | Medium |
| Quick fixes | Items 1 and 2 together | Medium |
| Complex work | Item 3 | Extra high |

Auto normally keeps a single project brief together, including a website with a list of required pages. Use **In order** for shared files, **Parallel** for independent work or **With review** for a final read-only pass. [See how each mode works](docs/guide.md#agents).

If AutoEffort rejects a worker before it starts, the main session can take over unfinished work once no workers are active. Claude Code’s permissions still apply. An upgrade cannot restart a stopped request. [Resume a stalled task](docs/guide.md#resume-a-stalled-task).

> [!TIP]
> Start with **Balanced** and agents **Off**. Switch to **Auto** if you regularly combine unrelated changes. Each worker adds context and can increase total usage. Check `/autoeffort agents` and inspect the actual changes before relying on them.

## Statistics

Run **`/autoeffort stats`** after Claude finishes a real task. The panel opens on Global by default. Counts save automatically, even if you never open the menu. Reopen it to pick up work from other sessions.

| Scope | What you see | Direct command |
| --- | --- | --- |
| **Global** | All tracked projects and conversations in this Claude installation | `/autoeffort stats global` |
| **Project** | Sessions sharing Claude’s current project root | `/autoeffort stats project` |
| **Session** | This conversation, including earlier runs resumed under the same ID | `/autoeffort stats session` |

Press **T** to switch scope and **← →** to change pages. Press **C** to choose the opening scope, first page and which details to show. **S** saves your display for future sessions. Use **M** to filter by model and **P** to switch between all usage, Preview, Live and Off. For plain text try `/autoeffort summary global`.

> [!IMPORTANT]
> Tracking starts with **0.9.0**. Earlier versions kept counters in memory and lost them on exit. Simulations with `/autoeffort test` do not count. Run `/autoeffort doctor` to distinguish a missing usage report from a storage problem.

If you start Claude under one Linux account, Global works across its projects with no extra setup. For different Linux accounts on one machine, follow the [optional sharing guide](docs/sharing.md). Review [what is counted and retained](docs/guide.md#statistics).

## Costs and privacy

The **Cost** page estimates API spending from available token counts. Its adjustable comparison starts with an assumption of 50% more main output at the model ceiling. That percentage is a scenario input. Actual savings could be smaller, zero or negative. Use Claude Code’s `/usage` for account consumption.

AutoEffort classifies prompts locally and stores preferences, counters and recent decisions through Claude Code. It excludes prompt text, raw paths and session identifiers from these records. The model still receives the requests you submit, and delegated work sends relevant context to workers. The plugin adds no external analytics. [See the calculation](docs/guide.md#cost-estimates) and [security notes](SECURITY.md).

## Update or remove

For the GitHub installation, run these in a terminal and start a new Claude Code session.

```bash
claude plugin marketplace update autoeffort-tools
claude plugin update autoeffort@autoeffort-tools
```

For a local installation, update your trusted checkout or replace the extracted files in the same location. To remove the public installation, run the following.

```bash
claude plugin uninstall autoeffort@autoeffort-tools
claude plugin marketplace remove autoeffort-tools
```

If a command is missing, check `/plugin` for errors and verify that your organization allows mods. If the plugin loads but effort stays unchanged, run `/autoeffort doctor`. See [troubleshooting](docs/guide.md#troubleshooting) for more.

---

[Contributing](CONTRIBUTING.md) · [Report a security issue](SECURITY.md) · [Claude Code mods](https://code.claude.com/docs/en/plugins/mods) · [Effort levels](https://platform.claude.com/docs/en/build-with-claude/effort)

AutoEffort is an independent community project, unaffiliated with Anthropic. Released under the [MIT license](LICENSE).
