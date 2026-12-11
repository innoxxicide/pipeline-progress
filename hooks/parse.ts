import type { Card } from '../types'

// Parses a pipeline status card, `<system temp>/claude_status/<session id>.md`.
// New format:
//   #eta 1797016800
//   ▸ Title · https://trello.com/c/...
//   57% ███████████░░░░░░░░░ · stage · ~12 ч 56 мин → 21:20 FLE Standard Time
//   Сделано / Сейчас / Дальше / Задача / Проверки / От вас  <text>
//   Standard pipeline · 3/6
// Old format: `92% · stage · Title`. `#done` as the first line ends the task.
export function parseCard(text: string): Card | null {
  const lines = text.split(/\r?\n/).map(line => line.trim())
  const isDone = lines[0] === '#done'
  let etaEpoch: number | undefined
  let title: string | undefined
  let progress: string | undefined
  let waiting: string | undefined

  for (const line of lines) {
    const header = /^#eta\s+(\d+)/.exec(line)

    if (header) {
      etaEpoch = Number(header[1])
    } else if (line.startsWith('▸')) {
      title = line.replace(/^▸\s*/, '').split(' · ')[0]?.trim() || undefined
    } else if (progress === undefined && /^\d{1,3}\s*%/.test(line)) {
      progress = line
    } else {
      const ask = /^От вас\s+(.+)$/.exec(line)

      if (ask) {
        waiting = ask[1]?.trim()
      }
    }
  }

  if (progress === undefined) {
    return isDone ? { pct: 100, stage: '', isDone, title } : null
  }

  const parts = progress.split(' · ').map(part => part.trim())
  const pct = Math.max(0, Math.min(100, Number(/^(\d{1,3})/.exec(parts[0] ?? '')?.[1] ?? 0)))
  let stage = ''
  let eta: string | undefined

  for (const part of parts.slice(1)) {
    const time = part.includes('→') ? /→\s*(\d{1,2}:\d{2})/.exec(part) : null

    if (time) {
      eta = time[1]
    } else if (stage === '') {
      stage = part
    } else if (title === undefined) {
      title = part
    }
  }

  return { pct, stage, eta, etaEpoch, waiting, title, isDone }
}
