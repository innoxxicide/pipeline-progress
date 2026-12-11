# pipeline-progress

A Claude Code mod (the Code tab of Claude Desktop, and the terminal). Above the prompt it shows a progress bar for the pipeline's current task: the fill, the percent, the stage, the finish time, and a «● ждёт вас» ("waiting for you") mark when the pipeline is waiting for an answer from the person.

```
███████████░░░░░░░░░  57%  checking three fixes  → 21:20  ● ждёт вас
```

The data comes from the status card the pipeline writes for each session. It is the same data that goes to the «Ход работ» ("Progress") page. Sessions without such a card show no bar.

## Installation

Ask your Claude Code agent to install the mod from this repository, or run the commands yourself.

**For the agent: run in a shell**

```bash
claude plugin marketplace add innoxxicide/pipeline-progress
claude plugin install pipeline-progress@pipeline-progress
```

If the first command could not download the repository (for example, there is no SSH key for GitHub), add the marketplace over HTTPS and install again:

```bash
claude plugin marketplace add https://github.com/innoxxicide/pipeline-progress.git
claude plugin install pipeline-progress@pipeline-progress
```

The plugin is installed at the user scope, so it applies to every session. New sessions show the bar on their own. In sessions that are already open, type `/reload-plugins` or restart them.

Other ways:
- in a Claude Code terminal session: `/plugin install pipeline-progress --marketplace innoxxicide/pipeline-progress`;
- in Claude Desktop: the **+** button next to the prompt box → **Plugins** → **Add marketplace** → `innoxxicide/pipeline-progress` → **Add plugin**.

### Requirements

- Claude Code with mod support: tested on 2.1.341. On older versions the plugin installs, but the bar does not appear;
- a pipeline that writes status cards (see below);
- your organization's policy must allow installing plugins from GitHub marketplaces.

## How it works

The mod reads the file `<system temp folder>/claude_status/<session id>.md`:

- the temp folder is looked up in the same order as Python's `tempfile.gettempdir()`: `TMPDIR`, `TEMP`, `TMP`, then `/tmp`. On Windows this is usually `%TEMP%`, on macOS `$TMPDIR`;
- the session id is the same as `$CLAUDE_CODE_SESSION_ID`.

The file is read again every 3 seconds when it has changed, and at the end of every turn.

What the bar takes from the card:

| Card line | What the bar shows |
| --- | --- |
| `NN% ████░░░░ · <stage> · ~<Δt> → HH:MM <TZ>` | the fill in Claude Desktop's accent color (the same as the context ring), the percent, the stage, `→ HH:MM` |
| `От вас  <text>` ("From you") | an orange bar and the «● ждёт вас» mark |
| `#done` as the first line, or 100% | the task is closed, the bar is hidden |

The older format `NN% · <stage> · <title>` is supported too.

## Uninstalling

```bash
claude plugin uninstall pipeline-progress@pipeline-progress
claude plugin marketplace remove pipeline-progress
```

## Development

- `hooks/parse.ts`: parses the card;
- `hooks/register.tsx`: polls the file and draws the bar;
- `hooks/parse.test.ts`: parser tests, run with `claude plugin test .`;
- plugin check: `claude plugin validate .`.
