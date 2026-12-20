# Security

## Report a problem privately

Please use **Security → Advisories → Report a vulnerability** on the GitHub repository when private reporting is available. If it is unavailable, ask for a private reporting channel in an issue without posting details. Keep tokens, credentials, real prompts, customer data and sensitive paths out of public reports.

Include the release, Claude Code version, platform, installation method and a minimal sanitized reproduction. The latest release is the focus for fixes. There is no guaranteed response time.

## What the plugin can do

AutoEffort reads submitted text to classify tasks, requests changes to the effort field, displays a terminal panel, stores preferences and observes task and usage events. With agents enabled it can append coordination instructions, modify worker prompts, restrict tools and request missing delegation. Those controls do not provide security isolation. Keep normal Claude Code permissions enabled and review worker edits.

The plugin has no analytics endpoint. Its own session history holds decisions and counters without recording original prompts. Claude Code and your configured provider can still process or retain prompts, tool input, worker context and logs under their own settings.

Review the [hook module](plugins/autoeffort/hooks/register.mjs) and the marketplace source before installation. Trust a release or a reviewed commit. Avoid enabling duplicate plugin copies.

## Optional server installer

Normal installation requires no root account. The [legacy server installer](docs/server.md) is only for administrators who already use that deployment. A Python ZIP runs executable code immediately. Verify the archive against a trusted digest before starting Python. Never run a source ZIP, pull request artifact, unknown build or unreviewed checkout as root. Internal checks help with installation errors and file handling. They cannot make an untrusted installer safe.
