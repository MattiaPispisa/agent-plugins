# agentic-workflow

Plan → execute → verify for Claude Code: `/agentic-workflow:blueprint` turns context + goal into an agreed plan file,
`/agentic-workflow:execute-plan` runs it step by step through subagents with per-step validation, and `/agentic-workflow:orchestrate`
drives a task through the `explorer`/`worker`/`researcher` agent tree (latest Opus). See [CHANGELOG](CHANGELOG.md).
