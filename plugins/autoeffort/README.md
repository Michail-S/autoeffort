# AutoEffort

AutoEffort 0.8.0 chooses reasoning effort for Claude Code using local rules. It keeps the selected model and requests Low, Medium, High or Extra high on supported requests.

## First steps

1. Start a new Claude Code session with the plugin enabled. Use a current CLI, version 2.1.333 or later for keyboard controls.
2. Run `/autoeffort status` to check your settings. New users start with Balanced priority and agents Off.
3. Run `/autoeffort test Fix a typo in the footer` and `/autoeffort test Build a new website` to compare decisions without executing work.
4. Open `/autoeffort`. Move with ↑ and ↓, change values with ← and →, press Enter to apply or S to save for new sessions. Esc cancels. G opens the stats panel.
5. Use `/autoeffort doctor` to check the last eligible request and preference status.

## Commands

| Purpose | Arguments after `/autoeffort` |
| --- | --- |
| Run, preview or pause | `on`, `shadow`, `off` |
| Priority | `economy`, `balanced`, `quality` |
| One-time override | `next low`, `next medium`, `next high`, `next xhigh`, `next auto` |
| Delegation | `agents off`, `agents auto`, `agents sequential`, `agents parallel`, `agents review` |
| Inspect | `status`, `test <prompt>`, `why`, `doctor`, `agents`, `stats`, `history`, `summary` |
| Display | `quiet`, `brief`, `detail` |
| Manage | `save`, `reset`, `clearstats` |

The highest detected requirement usually sets the level for the whole turn. Switch to `agents auto` to split independent quick fixes from major features. Explicit worker modes can increase usage. A worker marked returned still needs its results checked. Review restrictions and file overlap detection provide workflow guidance only.

The cost panel uses list-price estimates and a hypothetical increase in output tokens. Check Claude Code’s `/usage` for account information. No classification service, network dependency or background process is added. Prompts still reach your configured Claude provider.

See `hooks/register.mjs` for the implementation. From this plugin directory, run `node --test tests/router.test.mjs` with Node 22 or newer to exercise simulated host events.

[Claude Code mods](https://code.claude.com/docs/en/plugins/mods) · [MIT license](LICENSE)
