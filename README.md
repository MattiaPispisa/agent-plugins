# agent-plugins

Plugins for AI agents by Mattia Pispisa, distributed as a Claude Code marketplace named `mattiapispisa`.

## Plugins

| Plugin | Description |
| --- | --- |
| [`agentic-workflow`](plugins/agentic-workflow) | Plan → execute → verify. `/agentic-workflow:blueprint` writes an agreed plan file, `/agentic-workflow:execute-plan` optionally runs it step by step through subagents, `/agentic-workflow:orchestrate` runs a task through the `explorer`/`worker`/`researcher` agent tree. See its [README](plugins/agentic-workflow/README.md) for how to work with it. |

## Install

Inside a Claude Code session:

```
/plugin marketplace add MattiaPispisa/agent-plugins
/plugin install agentic-workflow@mattiapispisa
```

Or from the shell:

```bash
claude plugin marketplace add MattiaPispisa/agent-plugins
claude plugin install agentic-workflow@mattiapispisa
```

## Update

```bash
claude plugin marketplace update mattiapispisa
claude plugin update agentic-workflow@mattiapispisa
```

## Uninstall

```bash
claude plugin uninstall agentic-workflow@mattiapispisa
claude plugin marketplace remove mattiapispisa
```
