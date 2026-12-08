import { migrateProgress, type Progress, PROGRESS_VERSION } from './progress'

/** The JSON file written by Settings → Export. */
export interface Backup {
  app: 'felt'
  version: number
  exportedAt: string
  progress: Progress
}

/** Validate and upgrade an exported backup. Throws a friendly message on bad input. */
export function parseBackup(text: string): Progress {
  const data = JSON.parse(text) as Partial<Backup>
  if (data?.app !== 'felt' || typeof data.version !== 'number' || typeof data.progress !== 'object' || !data.progress) {
    throw new Error("That file isn't a Felt backup.")
  }
  if (data.version > PROGRESS_VERSION) throw new Error('That backup comes from a newer version of Felt.')
  const p = migrateProgress(data.progress, data.version)
  if (typeof p.xp?.total !== 'number' || typeof p.lessons !== 'object') throw new Error('That backup looks damaged.')
  return p
}
