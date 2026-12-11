import { expect, test } from 'claude-code/testing'

import { parseCard } from './parse'

test('new format: percent, stage, finish time and title', () => {
  const c = parseCard(
    [
      '#eta 1797016800',
      '▸ Some task · https://trello.com/c/abc',
      '57% ███████████░░░░░░░░░ · checking three fixes · ~12 ч 56 мин → 21:20 FLE Standard Time',
      '',
      'Сделано   nothing yet',
      'Сейчас    running tests',
      '',
      'Standard pipeline · 3/6',
    ].join('\n'),
  )
  expect(c).toEqual({
    pct: 57,
    stage: 'checking three fixes',
    eta: '21:20',
    etaEpoch: 1797016800,
    waiting: undefined,
    title: 'Some task',
    isDone: false,
  })
})

test('the «От вас» line marks the card as waiting for the person', () => {
  const c = parseCard('▸ Task\r\n43% ░░░░ · review\r\nОт вас  answer two questions\r\n')
  expect(c?.waiting).toBe('answer two questions')
  expect(c?.pct).toBe(43)
})

test('old format: stage then title, no bar', () => {
  const c = parseCard('92% · final review · Navigation 6/8\nfree text about the run')
  expect(c?.pct).toBe(92)
  expect(c?.stage).toBe('final review')
  expect(c?.title).toBe('Navigation 6/8')
  expect(c?.eta).toBe(undefined)
})

test('#done ends the task, with or without a progress line', () => {
  expect(parseCard('#done\n▸ Rebase\n✓ Готово · работа 7ч\nStandard pipeline · готово')?.isDone).toBe(true)
  expect(parseCard('#done\n100% ████ · closed')?.isDone).toBe(true)
})

test('a card with no progress line draws nothing', () => {
  expect(parseCard('▸ Only a title')).toBe(null)
  expect(parseCard('')).toBe(null)
})
