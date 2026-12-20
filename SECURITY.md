# Security

## Report a problem privately

Please use **Security → Advisories → Report a vulnerability** on the GitHub repository when private reporting is available. If it is unavailable, ask for a private reporting channel in an issue without posting details. Keep tokens, credentials, real prompts, customer data and sensitive paths out of public reports.

Include the release, Claude Code version, platform, installation method and a minimal sanitized reproduction. The latest release is the focus for fixes. There is no guaranteed response time.

## What the plugin can do

AutoEffort reads submitted text to classify tasks, requests effort changes, displays a terminal panel, stores preferences and observes task and usage events. Enabling delegation lets AutoEffort request visible native Agent calls for eligible work before the main model answers. It can supply worker prompts, limit tools and ask the main session to check unfinished work. Claude Code’s permissions still apply. Keep them enabled and verify changes before deployment.

Workers receive assigned text and shared context. A reviewer can receive the full original request. The router cannot reliably detect or redact credentials, enforce file isolation or verify that every item was completed. Keep secrets out of prompts and avoid delegation for work that must stay in a single context.

The plugin has no analytics endpoint. Local persistent statistics include numeric counters, recognized model labels, bounded decision history and non-secret fingerprints of project paths and session and turn IDs. Fingerprints allow matching and do not anonymize predictable paths. No prompt text, answers, raw identifiers or tool arguments are stored by AutoEffort. Treat the Claude configuration directory as private. Display filters change visibility only. Claude Code and your configured provider can still process or retain prompts, tool input, worker context and logs under their own settings.

Review the [hook module](plugins/autoeffort/hooks/register.mjs) and the marketplace source before installation. Trust a release or a reviewed commit. Avoid enabling duplicate plugin copies.

## Optional account sharing

[Linux account sharing](docs/sharing.md) is disabled by default. Enabling it shares existing and future aggregate usage by model and routing mode with the designated local group. Each snapshot is associated with a Linux UID. The plugin reads the calling process's UID from `/proc/self/status` and checks provisioned files under `/var/lib/autoeffort`. Use a dedicated group and a root-owned directory. Never allow participants directory write access. Keep a single publishing configuration per UID. Snapshots are self-reported and may be stale, incomplete or edited by participants. Disabling publishing leaves the last snapshot in place.

## Optional server installer

Normal installation requires no root account. The [legacy server installer](docs/server.md) is only for administrators who already use that deployment. A Python ZIP runs executable code immediately. Verify the archive against a trusted digest before starting Python. Never run a source ZIP, pull request artifact, unknown build or unreviewed checkout as root. Internal checks help with installation errors and file handling. They cannot make an untrusted installer safe.
