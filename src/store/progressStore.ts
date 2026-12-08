import { useSyncExternalStore } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { del, get, set } from 'idb-keyval'
import { loseHeart } from '../game/hearts'
import { applySession, migrateProgress, newProgress, type Progress, PROGRESS_VERSION, refreshProgress, type Rewards, type SessionResult, type Settings } from '../game/progress'
import { recordAnswers } from '../game/srs'

/** IndexedDB via idb-keyval; falls back to localStorage, then memory (tests, private modes). */
const idbStorage: StateStorage = {
  getItem: async (name) => (await get<string>(name)) ?? null,
  setItem: (name, value) => set(name, value),
  removeItem: (name) => del(name),
}

const memory = new Map<string, string>()
const memoryStorage: StateStorage = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => void memory.set(k, v),
  removeItem: (k) => void memory.delete(k),
}

function pickStorage(): StateStorage {
  try {
    if (typeof indexedDB !== 'undefined') return idbStorage
    if (typeof localStorage !== 'undefined') return localStorage
  } catch {
    // Access to storage can throw (blocked site data): fall through.
  }
  return memoryStorage
}

export interface ProgressStore {
  progress: Progress
  finishOnboarding: (dailyGoalXp: number) => void
  updateSettings: (patch: Partial<Settings>) => void
  /** A wrong answer in a lesson costs a heart (when hearts are enabled). */
  loseHeart: (now?: number) => void
  /** Update spaced-repetition memory after an answer. */
  recordAnswer: (concepts: readonly string[], correct: boolean, now?: number) => void
  completeSession: (result: SessionResult, now?: number) => Rewards
  refresh: (now?: number) => void
  /** Replace everything (import / reset). */
  replace: (progress: Progress, now?: number) => void
}

export const STORAGE_KEY = 'felt-progress'

export const useProgressStore = create<ProgressStore>()(
  persist(
    (setState, getState) => ({
      progress: newProgress(),
      finishOnboarding: (dailyGoalXp) =>
        setState((s) => ({ progress: { ...s.progress, onboarded: true, settings: { ...s.progress.settings, dailyGoalXp } } })),
      updateSettings: (patch) => setState((s) => ({ progress: { ...s.progress, settings: { ...s.progress.settings, ...patch } } })),
      loseHeart: (now = Date.now()) =>
        setState((s) => (s.progress.settings.heartsEnabled ? { progress: { ...s.progress, hearts: loseHeart(s.progress.hearts, now) } } : s)),
      recordAnswer: (concepts, correct, now = Date.now()) =>
        setState((s) => ({ progress: { ...s.progress, concepts: recordAnswers(s.progress.concepts, concepts, correct, now) } })),
      completeSession: (result, now = Date.now()) => {
        const { progress, rewards } = applySession(getState().progress, result, now)
        setState({ progress })
        return rewards
      },
      refresh: (now = Date.now()) => setState((s) => ({ progress: refreshProgress(s.progress, now) })),
      // Imported or reset progress is settled right away (league week, hearts, streak).
      replace: (progress, now = Date.now()) => setState({ progress: refreshProgress(progress, now) }),
    }),
    {
      name: STORAGE_KEY,
      version: PROGRESS_VERSION,
      storage: createJSONStorage(pickStorage),
      partialize: (s) => ({ progress: s.progress }),
      // Tolerate saves that lack newer fields: fill gaps from defaults.
      merge: (persisted, current) => {
        const saved = (persisted as { progress?: Progress } | undefined)?.progress
        return saved ? { ...current, progress: migrateProgress(saved, PROGRESS_VERSION) } : current
      },
      migrate: (persisted, version) => {
        const saved = (persisted as { progress?: Progress } | undefined)?.progress
        return { progress: saved ? migrateProgress(saved, version) : newProgress() }
      },
    },
  ),
)

/** True once saved progress has been loaded from storage. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    (cb) => useProgressStore.persist.onFinishHydration(cb),
    () => useProgressStore.persist.hasHydrated(),
    () => false,
  )
}

export const useProgress = () => useProgressStore((s) => s.progress)
