export type Card = {
  /** 0..100, from the progress line `NN% ...`. */
  pct: number
  /** The stage, the progress line's first part after the bar. */
  stage: string
  /** Finish time as the card prints it, `HH:MM`. */
  eta?: string
  /** `#eta` header, seconds since the epoch. */
  etaEpoch?: number
  /** The «От вас» line: what the pipeline waits for from the person. */
  waiting?: string
  /** Task title: the `▸` line, or the old format's last part. */
  title?: string
  /** `#done` first line. */
  isDone: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'pipeline-progress': {
      card: Card | null
    }
  }
}
