# AutoEffort user guide

[Install](../README.md#install) · [Models](#models) · [Agents](#agents) · [Costs](#cost-estimates) · [Commands](#commands) · [Troubleshooting](#troubleshooting)

## Choosing a priority

| Priority | Best fit | What changes |
| --- | --- | --- |
| Save credits | Repetitive, clearly scoped changes | Allows Low on smaller models and leans toward Medium on short changes |
| Balanced | Mixed everyday coding | Uses Low for simple cosmetic edits, Medium for routine work and High for uncertain technical scope |
| Best quality | Tasks where review and rework are expensive | Raises the starting level for small and routine work |

Recognized complete website, app and game builds, major features, concurrency failures and data-loss investigations request the model ceiling on every preset. The mod never requests Max.

For a low-risk introduction, type `/autoeffort shadow`, work normally, then inspect `/autoeffort why`. This preview leaves the request alone and skips agent routing. Use `/autoeffort on` to enable changes. You can still use a one-time setting such as `/autoeffort next high`. It lasts through one eligible main turn, even when Claude makes several tool calls.

### How decisions are made

The router runs inside the mod. It recognizes English and some German phrases. It parses common lists, checkboxes, short compound requests and follow-ups. It discounts quoted examples, code fences, completed items and common negations. Put the actual request outside quoted or fenced text.

- Small lists usually start at Medium. Eight or more active items set a High minimum.
- With agents Off, the strongest detected requirement sets the main effort for the turn. Individual tool calls do not reliably identify checklist boundaries.
- Short continuations can inherit the prior decision. “That still fails” can raise it. Two consecutive failed Bash calls can request a higher level on subsequent steps. AutoEffort never runs a retry itself.
- A one-time level takes precedence over the classifier for the main turn. When delegating, it changes the coordinator only.
- Rules can misinterpret ambiguity, compound sentences, filenames and project context. Compare the plan with `/autoeffort test` before starting expensive work.

## Models

AutoEffort leaves model selection to Claude Code. The following table describes the normal **Balanced** settings for a main turn. A provider or managed configuration can impose additional limits.

| Recognized IDs by family | Adjustment | Highest automatic request |
| --- | --- | --- |
| Opus 5, 5.5 | Standard routing | XHigh |
| Opus 4.7, 4.8 | Raise ordinary requests one level | XHigh |
| Opus 4.5, 4.6 and Sonnet 4.6 | Medium minimum | High |
| Sonnet 5.5 and Haiku 5.5 | Medium minimum | XHigh |
| Sonnet 5, Fable 5, 5.1, 5.2 and Mythos 5, 5.1, 5.2 | Low becomes Medium and Medium becomes High | XHigh |

An override or worker plan can bypass the automatic floor. The model ceiling still applies. The simulated plan uses the last recognized main model or the base rules before the first eligible request. A worker may resolve to another model. The mod passes through unsupported IDs, aliases it cannot resolve, missing or numeric effort values and unrelated subagent requests.

The spinner shows what AutoEffort requested. Claude’s own effort picker shows the underlying session preference. On some models a request carrying only tool results can retain an earlier effort. Model behavior and provider enforcement can differ from the request.

## Agents

**Off** is the default and leaves Claude Code’s own delegation choices alone. To enable automatic routing and keep it across restarts, run these commands separately.

```text
/autoeffort on
/autoeffort agents auto
/autoeffort save
/autoeffort status
```

Check for **On** and **Agents Auto**. A mode change without `save` lasts for the current session.

| Menu setting | Command | Behavior |
| --- | --- | --- |
| Off | `/autoeffort agents off` | No additional orchestration |
| Auto | `/autoeffort agents auto` | Split different levels of work when a group warrants at least High. Otherwise keep one session. |
| In order | `/autoeffort agents sequential` | Delegate eligible groups one at a time, including a single group |
| Parallel | `/autoeffort agents parallel` | Schedule concurrent groups only when they name distinct files and appear independent. Uncertain work runs in order. |
| With review | `/autoeffort agents review` | Run sequentially, then ask a High worker to review the combined result using read and search tools |

### Example

```text
1. Fix a typo in the footer.
2. Correct spelling on the About page.
3. Implement a major billing feature.
```

With Auto and Balanced on Opus 5.5, the expected plan is a Medium coordinator, a Medium worker for items 1 and 2, and an Extra high worker for item 3. The quick-fix worker can use Low in Save credits. A new site and a list of its required pages usually stay together. State explicitly when a task belongs to a separate project. Detected positions may differ from the visible numbering.

### What starts a worker

Send the actual checklist as a normal message. `/autoeffort test` previews a plan and never starts workers. For clear, actionable text, AutoEffort schedules visible **Agent** tool requests under Claude Code’s normal permissions. The **Requesting** message appears before Claude Code confirms a launch. Use `/autoeffort agents` to see how many workers actually started and returned. After resuming, the command can show the last saved worker run in this conversation.

AutoEffort groups related items into up to three implementation groups and one optional reviewer. One or two groups use a Medium coordinator. Three or four use High. Use **In order** for shared files. The router cannot predict every file a worker will touch or isolate edits.

Attachments, ambiguous assignments and requests with sensitive or conditional instructions can leave coordination to Claude. Plan mode and an unavailable native Agent tool prevent automatic implementation launches. Use “without subagents” to opt out for one request. Send a separate prompt after the current turn finishes. A mid-turn change can pause scheduling.

### Limits and verification

- **Background** means a worker is running. Wait for its report before starting dependent work. A late completion can update the original record while the session can still receive it.
- **Returned** means a worker answered. **Check for changes** flags missing item reports or an implementation reply with no observed direct edits. Shell commands alone can trigger this check even if they changed files. A tool call alone cannot prove which files changed or that tests passed.
- If AutoEffort rejects a launch before it starts, it can allow one corrected attempt. When no workers are active, the main session can take over outstanding work. A direct edit does not establish that every group was covered.
- AutoEffort asks Claude to check the original list against worker results and can issue one follow-up reminder for missing work. It respects outstanding questions, refusals, permissions and interruptions. This check cannot guarantee completion. Inspect the diff and test results before relying on the work.

### Resume a stalled task

Upgrading does not replay an earlier request. If Claude stopped before completing your task, follow these steps.

1. In the project directory, run `claude --resume` and choose the original conversation. Confirm the installed version with `/autoeffort status`.
2. Run `/autoeffort agents` and check Claude’s active tasks. Wait for any running workers before repeating work.
3. Run `/autoeffort agents off` to disable AutoEffort delegation for the session.
4. Send “Inspect the current changes and worker results. Finish only the outstanding parts of my original request directly, without subagents. Verify the result and report any blockers.”

## Statistics

When Claude finishes a real turn, AutoEffort writes a single update for Global, Project and Session. Open `/autoeffort stats` to refresh the dashboard. It starts with all modes and all models. Reopen it to refresh other sessions. Press **T** to change scope, **M** to cycle main models, **P** to cycle All, Preview, Live and Off, **← →** to change pages and **Enter** to go back.

| Scope | What it covers |
| --- | --- |
| `global` | Tracked usage across sessions and projects using this Claude configuration and plugin installation. [Optional sharing](sharing.md) adds other enrolled Linux accounts’ totals. |
| `project` | All local sessions with the same Claude project root at turn start. A Claude `/cd` or worktree switch can change this scope. A shell-only `cd` leaves it alone. |
| `session` | The current Claude conversation ID, including turns recorded before resuming. A new or cleared conversation starts separately. |

### Choose what appears

Press **C** in Statistics or run `/autoeffort stats customize`. Select a row with **↑ ↓** and change its value with **← →**. Choose the opening scope and first visible page. Hide Cost, Tokens, History or Workers. You can also hide cache counters, average time, trend charts, worker tokens or the cost scenario. Effort stays available. Hiding the first page switches the opening page back to Effort.

Press **Enter** to apply just for this process, **S** to save the display for future sessions or **C** to discard display edits. Display choices do not alter collection, change effort or modify agent settings. For example, make Session your opening scope, choose Tokens as your first page and disable Cache counts if you just want to see input and output when you open Stats.

| Page | Contents | Up and Down |
| --- | --- | --- |
| Effort | Final routed level, unrouted turns, changed requests and usage overview | Switch scope or cycle models |
| Cost | Estimated API cost, price coverage and hypothetical saving | Adjust the assumption by ten percentage points |
| Tokens | Reported main input and output, cache activity, tracked worker tokens and duration | Switch scope or cycle models |
| History | Up to 24 recent local decisions and reasons in this view | Newer or older turn |
| Workers | Up to 24 local delegation runs and results in this view | Newer or older run |

### What counts

- One main turn can have many model requests. An interrupted turn can still contain billable usage. Simulation commands, local menu actions and turns without any request or usage stay out of the counters.
- Usage is counted even when routing is Off or a model ID or effort value prevents intervention. **Unrouted** means no effort was selected. **Preview** records the suggestion and actual reported usage of the untouched request. The Live adjusted count excludes preview suggestions.
- The final main token report takes priority. If it is absent, AutoEffort sums available step reports and flags incomplete coverage. Missing usage is different from a reported zero. Prices use reported requests, with a turn-level fallback for a single known response. Workers refer to AutoEffort assignments associated with the main turn. Unrelated Claude background work and auxiliary model calls can be outside these figures.
- Mixed groups contain turns with multiple observed main models. Other collects unrecognized IDs. Worker results follow the parent’s filter. Sparklines show available local samples from oldest to newest. Shared accounts contribute only to Global aggregates.
- `/autoeffort doctor` can show Claude’s own transcript prompt count and estimated session cost alongside AutoEffort tracking status. Those host figures can cover different work. They stay separate from AutoEffort’s counters.

### Retention and recovery

The plugin stores counts and recent decision summaries in Claude’s local plugin store. It uses opaque fingerprints to group session IDs, project roots and recent turn IDs. It does not save request text, answers, raw paths or raw IDs. The 512 most recent local main turns support history, graphs and replay detection. Older details roll off. Up to 512 recently active session totals and 128 project totals are retained, fewer if the storage budget is approached. Retiring these records leaves Global totals intact.

A failed save displays a warning. Keep the process open, restore access and run `/autoeffort doctor` to retry. Up to 64 pending turns can be held in memory. Unsaved turns can be lost on exit. A malformed store is left alone for inspection. `/autoeffort clearstats` removes the current session's counters and its recent history, preserving Global and Project totals.

**Upgrading from 0.8.0** starts a new measurement period. The old version saved no usage totals. Verify the upgrade by sending an ordinary request, checking `/autoeffort summary session`, resuming the same conversation and checking again. Run `/autoeffort summary global` in a different project under the same account to verify cross-project coverage.

## Cost estimates

The built-in USD pricing table uses standard [Anthropic API rates](https://platform.claude.com/docs/en/about-claude/pricing) checked on 20 December 2026. It includes available input, output and cache figures. Writes without a lifetime breakdown are treated as five-minute writes. Haiku 5.5 switches rates above 100,000 prompt tokens including cache. Discounts, tool fees, provider or regional multipliers, fast mode, unpriced requests and unrelated workers can change actual spending.

For a Live or All estimate, the panel adds priced main and tracked worker requests. The what-if comparison changes only live main output for priced requests below the model ceiling. Use the arrows to adjust the assumed output increase between 0% and 300%. Input, cache, worker spending, model and number of requests stay fixed.

For example, if the estimated total is $1.00 and $0.40 is eligible main output, a 50% uplift adds $0.20. The hypothetical total becomes $1.20. The displayed saving is $0.20 ÷ $1.20, or **16.7%**. Extra retries, changed context and worker overhead can erase a saving or increase cost. This calculation cannot measure subscription credits saved.

## Commands

Type `/autoeffort` followed by one of the following arguments.

| Argument | Effect |
| --- | --- |
| `on`, `shadow`, `off` | Enable, preview or pause routing |
| `economy`, `balanced`, `quality` | Change priority |
| `agents` | Show the active or most recent worker report |
| `agents off`, `agents auto`, `agents sequential`, `agents parallel`, `agents review` | Set the delegation mode |
| `next low`, `next medium`, `next high`, `next xhigh`, `next auto` | Set or cancel a one-time override |
| `quiet`, `brief`, `detail` | Hide the indicator, show it during work or append a summary |
| `test <prompt>` | Simulate a decision without consuming the override |
| `status`, `doctor`, `why` | Inspect settings, local diagnostics or the last decision |
| `stats`, `summary`, `history` | Open the panel, print counters or list recent decisions. Add `global`, `project` or `session` to select a scope. History defaults to Session. |
| `stats customize` | Open display options |
| `share <UID>`, `share off` | Enable or stop [optional sharing](sharing.md) after administrator setup |
| `save` | Remember settings for future sessions, excluding the one-time override |
| `reset` | Clear continuation context and the one-time override |
| `clearstats` | Clear usage counters and recent history for this session |
| `help` | Print the quick reference |

## Troubleshooting

- **No command appears.** Start a new session. Inspect `/plugin` for errors. Check `claude plugin list` in your terminal. Verify your user scope, plugin policy and CLI version. An administrator can restrict mods.
- **The arrow keys move the prompt.** Press Ctrl+X then Tab to focus the pane. Use a current CLI on a wide enough terminal. The text commands also work without a pane.
- **Missing statistics.** Check your version with `/autoeffort status`. Finish a regular task, reopen `/autoeffort stats global` and check `/autoeffort doctor`. Preview, Off and unrouted requests count. The `test` simulation does not.
- **No visible change.** Run `/autoeffort doctor` after a regular task. Review `/effort`, the selected model and `/autoeffort why`. Preview and Off leave the incoming value unchanged.
- **No workers.** Run `/autoeffort status` and `/autoeffort agents`. If Auto reports no split, try `/autoeffort agents sequential` for a single eligible group. Check that Claude Code offers Agent, plan mode is off and you sent a real request.
- **Preferences were lost.** Run `/autoeffort save` and check the response. The mod starts in preview if it cannot read its store. Switching marketplaces can change the preference namespace.
- **Two installations.** Disable one in `/plugin`. See [server upgrades](server.md) for the older local installer.

[Back to the README](../README.md)
