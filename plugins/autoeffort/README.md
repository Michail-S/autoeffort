# AutoEffort

AutoEffort 0.9.3 chooses reasoning effort for Claude Code using local rules. It keeps the selected model and requests Low, Medium, High or Extra high on supported requests.

## Install

For the public release, add the repository as a marketplace and run the following in Claude Code.

```text
/plugin install autoeffort@autoeffort-tools
```

The Linux server installer registers its own local marketplace. If you use that installer, skip the public installation.

## First steps

1. Start a new Claude Code session with the plugin enabled. Use a current CLI, version 2.1.333 or later for keyboard controls.
2. Run `/autoeffort status` to check your settings. New users start with Balanced priority and agents Off.
3. Run `/autoeffort test Fix a typo in the footer` and `/autoeffort test Build a new website` to compare decisions without executing work.
4. Open `/autoeffort`. Move with ↑ and ↓, change values with ← and →, press Enter to apply or S to save for new sessions. Esc cancels. G opens the stats panel.
5. Send a real request and wait for the answer. Open `/autoeffort stats`. Press T to cycle Global, Project and Session. C opens display options. Use the arrow keys and press S to save them.
6. Resume that conversation. Check `/autoeffort summary session` for the saved count. Use `/autoeffort doctor` to check usage storage, preferences and the last main request.

Global automatically includes sessions and projects in this Claude configuration. Separate Linux accounts can opt into shared aggregate totals with the administrator setup in the repository’s `docs/sharing.md`. Only local activity has history and project or session breakdowns. Tracking starts with 0.9.0. Earlier versions kept no durable counters. Display settings do not disable local counting.

## Commands

| Purpose | Arguments after `/autoeffort` |
| --- | --- |
| Run, preview or pause | `on`, `shadow`, `off` |
| Priority | `economy`, `balanced`, `quality` |
| One-time override | `next low`, `next medium`, `next high`, `next xhigh`, `next auto` |
| Delegation | `agents off`, `agents auto`, `agents sequential`, `agents parallel`, `agents review` |
| Inspect | `status`, `test <prompt>`, `why`, `doctor`, `agents`, `stats`, `history`, `summary` |
| Usage | `stats [global\|project\|session]`, `stats customize`, `summary [global\|project\|session]` |
| Display | `quiet`, `brief`, `detail` |
| Manage | `save`, `reset`, `clearstats` |

## Using workers

Run `/autoeffort on`, `/autoeffort agents auto` and `/autoeffort save` separately to enable mixed-effort delegation for future sessions. Use `/autoeffort agents sequential` to delegate even one eligible group or `/autoeffort agents review` to add a read-only review. Extra workers can increase usage.

Send a clear task as a normal message. The `test` command previews only. Automatic scheduling requests visible Claude Code Agent calls under existing permissions. Attachments or ambiguous instructions can leave delegation to Claude. Run `/autoeffort agents` to check launches and replies, including the last saved run after resuming. Always check changes and tests against every requested item.

If AutoEffort rejects a launch before a worker starts, the main session can continue once no workers are active. Claude Code permissions still apply. To pick up a request that already stopped, resume its conversation, check for any active workers and run `/autoeffort agents off`. Ask Claude to inspect existing work and finish only the remaining items directly.

The `clearstats` command clears the current session counters and its recent history while retaining project and global totals. The cost panel uses list-price estimates and a hypothetical increase in output tokens. Check Claude Code’s `/usage` for account information. No classification service, network dependency or background process is added. Prompts still reach your configured Claude provider.

See `hooks/register.mjs` for the implementation. From this plugin directory, run `node --test tests/router.test.mjs` with Node 22 or newer to exercise simulated host events.

[Claude Code mods](https://code.claude.com/docs/en/plugins/mods) · [MIT license](LICENSE)
