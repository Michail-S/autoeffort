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

**Off** is the default. It leaves Claude Code’s native delegation decisions alone. AutoEffort only adds a coordinator when routing is On, delegation is enabled and it has a matching plan for the submitted prompt.

| Menu setting | Command | Behavior |
| --- | --- | --- |
| Off | `/autoeffort agents off` | No additional orchestration |
| Auto | `/autoeffort agents auto` | Split different levels of work when a group warrants at least High. Otherwise keep one session. |
| In order | `/autoeffort agents sequential` | Delegate eligible groups one at a time, including a single group |
| Parallel | `/autoeffort agents parallel` | Permit concurrent groups where independent. Repeated filenames and dependency cues trigger sequential work. |
| With review | `/autoeffort agents review` | Run sequentially, then ask a High worker to review the combined result using read and search tools |

### Example

```text
1. Fix a typo in the footer.
2. Correct spelling on the About page.
3. Implement a major billing feature.
```

With Auto and Balanced on Opus 5.5, the expected plan is a Medium coordinator, a Medium worker for items 1 and 2, and an Extra high worker for item 3. The quick-fix worker can use Low in Save credits. A new site and a list of its required pages usually stay together. State explicitly when a task belongs to a separate project. Detected positions may differ from the visible numbering.

### Limits and verification

The coordinator receives instructions to delegate with Claude Code’s foreground Agent tool. Its normal work tools are blocked during a matched assignment. It can discover tools, ask for clarification and summarize. The model still decides what text to write and how to describe each assignment. This process depends on available tools, permissions and model cooperation.

There are at most three implementation groups and one reviewer. One or two total groups use a Medium coordinator, while three or four use High. The plugin checks worker identities, rejects duplicate and nested launches through the guarded tools, and can issue one reminder for a missing group. A refusal or interruption remains visible in the report. **Returned** means an observed worker answered and the tool returned successfully. Inspect the actual changes and tests.

Use In order if files might overlap. The router sees names in your request and cannot predict every file a worker will touch. It provides no filesystem isolation. Use “without subagents” to opt out of AutoEffort delegation on a request. Send a separate prompt after the previous turn finishes for predictable coordination. Commands, mid-turn submissions, synthetic notifications, dropped prompts and mismatched events can bypass coordination. Change settings between turns.

## Statistics

Open `/autoeffort stats`. Left and Right change pages. Enter returns to settings. On the first four pages, **M** cycles through observed models and **P** switches between live and preview records. The Workers page covers the session.

| Page | Contents | Up and Down |
| --- | --- | --- |
| Effort | Final requested level per eligible turn, changed requests and escalations | Switch view or cycle models |
| Cost | Estimated API cost, pricing coverage and hypothetical saving | Change the live assumption by ten percentage points |
| Tokens | Reported main inputs, outputs, cache activity, worker output and duration | Switch view or cycle models |
| History | Most recent 24 decisions with reasons | Newer or older turn |
| Workers | Most recent 24 delegation runs, results and estimated cost | Newer or older run |

Sparklines run from oldest to newest. Filters use the main turn’s recognized model. A turn using several recognized models appears under Mixed. Token counts come from the host’s turn report when available, with eligible step usage as a fallback. A preview turn tracks the proposed level and the observed usage of requests that were left untouched.

## Cost estimates

The built-in USD pricing table uses standard [Anthropic API rates](https://platform.claude.com/docs/en/about-claude/pricing) checked on 20 December 2026. It includes available input, output and cache figures. Writes without a lifetime breakdown are treated as five-minute writes. Haiku 5.5 switches rates above 100,000 prompt tokens including cache. Discounts, tool fees, provider or regional multipliers, fast mode, unpriced requests and unrelated workers can change actual spending.

For a live estimate, the panel adds priced main and tracked worker requests. The what-if comparison changes only main output for priced requests below the model ceiling. Use the arrows to adjust the assumed output increase between 0% and 300%. Input, cache, worker spending, model and number of requests stay fixed.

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
| `stats`, `summary`, `history` | Open the panel, print counters or list recent decisions |
| `save` | Remember settings for future sessions, excluding the one-time override |
| `reset` | Clear continuation context and the one-time override |
| `clearstats` | Clear usage counters and recent history for this session |
| `help` | Print the quick reference |

## Troubleshooting

- **No command appears.** Start a new session. Inspect `/plugin` for errors. Check `claude plugin list` in your terminal. Verify your user scope, plugin policy and CLI version. An administrator can restrict mods.
- **The arrow keys move the prompt.** Press Ctrl+X then Tab to focus the pane. Use a current CLI on a wide enough terminal. The text commands also work without a pane.
- **No visible change.** Run `/autoeffort doctor` after a regular task. Review `/effort`, the selected model and `/autoeffort why`. Preview and Off leave the incoming value unchanged.
- **No workers.** Check the active mode, a possible opt-out, the plan from `test` and Agent availability. Auto skips many tasks deliberately. Inspect `/autoeffort agents` for interrupted or unverified groups.
- **Preferences were lost.** Run `/autoeffort save` and check the response. The mod starts in preview if it cannot read its store. Switching marketplaces can change the preference namespace.
- **Two installations.** Disable one in `/plugin`. See [server upgrades](server.md) for the older local installer.

[Back to the README](../README.md)
