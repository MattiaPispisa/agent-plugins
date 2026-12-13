# mp-marketplace (EXPERIMENTAL)

## Plugins

| Plugin | Description |
| --- | --- |
| [`agentic-workflow`](plugins/agentic-workflow) | Plan → execute → verify: `/agentic-workflow:blueprint` writes an agreed plan file, `/agentic-workflow:execute-plan` runs it through subagents, `/agentic-workflow:orchestrate` drives the `explorer`/`worker`/`researcher` agent tree (latest Opus). No Fable advisor. Formerly `claude-orchestration-kit`. |

## Install

Inside a Claude Code session:

```
/plugin marketplace add mattiapispisa/mp-marketplace
/plugin install agentic-workflow@mp-marketplace
```

Or from the shell:

```bash
claude plugin marketplace add mattiapispisa/mp-marketplace
claude plugin install agentic-workflow@mp-marketplace
```

## Update

```bash
claude plugin marketplace update mp-marketplace
claude plugin update agentic-workflow@mp-marketplace
```

### Migrating from `claude-orchestration-kit` (0.1.x)

The plugin was renamed, so the old install must be replaced:

```bash
claude plugin marketplace update mp-marketplace
claude plugin uninstall claude-orchestration-kit@mp-marketplace
claude plugin install agentic-workflow@mp-marketplace
```

## Uninstall

```bash
claude plugin uninstall agentic-workflow@mp-marketplace
claude plugin marketplace remove mp-marketplace
```
