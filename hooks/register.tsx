import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { parseCard } from './parse'

// Progress of the pipeline's current task, drawn above the prompt.
// Source: the status card the pipeline writes for this session,
// `<system temp>/claude_status/<session id>.md`.

const card = atom({ plugin: 'pipeline-progress', key: 'card' } as const, null)

const POLL_MS = 3000
const CELLS = 20
// Claude Desktop's own accent fill (`--cds-fill-accent`), as on the context ring:
// blue-600 in the light theme, blue-300 in the dark one.
const FILL_LIGHT = '#1757ac'
const FILL_DARK = '#6aabf1'
const FILL_WAITING = '#d97706'
const TRACK = '#8b8b8b40'

let lastPath = ''
let lastMtime = -1

async function cardPath($: EngineInterface): Promise<string> {
  // The same order as Python's tempfile.gettempdir(): TMPDIR, TEMP, TMP, then /tmp.
  const dir = (await $.env.get('TMPDIR')) || (await $.env.get('TEMP')) || (await $.env.get('TMP')) || '/tmp'
  const id = await $.session.id()

  return `${dir.replace(/[\\/]+$/, '')}/claude_status/${id}.md`
}

// Reads the card again only when the file changed; a missing card clears the bar.
async function refresh($: EngineInterface): Promise<void> {
  const path = await cardPath($)
  let mtime = 0

  try {
    const stat = await $.fs.stat(path)
    mtime = stat.kind === 'file' ? stat.mtimeMs : 0
  } catch {
    mtime = 0
  }

  if (path === lastPath && mtime === lastMtime) {
    return
  }
  lastPath = path
  lastMtime = mtime

  if (mtime === 0) {
    await update($, card, () => null)

    return
  }

  try {
    const parsed = parseCard(await $.fs.read(path))
    await update($, card, () => parsed)
  } catch {
    await update($, card, () => null)
  }
}

function barSvg(pct: number, isWaiting: boolean): string {
  const width = 120
  const height = 8
  const fill = Math.round((width * pct) / 100)

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<style>.f{fill:${FILL_LIGHT}}@media (prefers-color-scheme: dark){.f{fill:${FILL_DARK}}}.w{fill:${FILL_WAITING}}</style>` +
    `<rect width="${width}" height="${height}" rx="4" fill="${TRACK}"/>` +
    (fill > 0 ? `<rect class="${isWaiting ? 'w' : 'f'}" width="${fill}" height="${height}" rx="4"/>` : '') +
    `</svg>`
  )
}

function barText(pct: number): string {
  const full = Math.round((CELLS * pct) / 100)

  return '█'.repeat(full) + '░'.repeat(CELLS - full)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    lastPath = ''
    lastMtime = -1
    await refresh($)
    $.clock.every(POLL_MS, () => {
      void refresh($)
    })

    return started
  })

  // The card is written by the pipeline's own tools: read it again as soon as a turn ends.
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await refresh($)

    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const c = await read($, card)

    if (e.props.hasSurvey || c === null || c.isDone || c.pct >= 100) {
      return next(e)
    }

    const ui = $.ui.resolve(e)
    const { Box, Text } = ui
    const isWaiting = c.waiting !== undefined
    const label = `${c.pct}%`
    const stage = c.stage || c.title || ''
    const eta = c.eta ? `→ ${c.eta}` : ''
    const alt = [label, stage, eta, isWaiting ? 'ждёт вас' : ''].filter(Boolean).join(', ')

    if (e.surface !== 'terminal' && 'Svg' in ui) {
      const { Svg } = ui

      return (
        <Box flexDirection="row" alignItems="center" gap={1}>
          <Svg source={barSvg(c.pct, isWaiting)} alt={alt} width={120} height={8} />
          <Text bold>{label}</Text>
          <Text wrap="truncate-end">{stage}</Text>
          {eta ? <Text dimColor>{eta}</Text> : null}
          {isWaiting ? <Text color="warning">● ждёт вас</Text> : null}
        </Box>
      )
    }

    return (
      <Box flexDirection="row" gap={1}>
        <Text color={isWaiting ? 'warning' : 'claude'}>{barText(c.pct)}</Text>
        <Text bold>{label}</Text>
        <Text wrap="truncate-end">{stage}</Text>
        {eta ? <Text dimColor>{eta}</Text> : null}
        {isWaiting ? <Text color="warning">● ждёт вас</Text> : null}
      </Box>
    )
  })
}
