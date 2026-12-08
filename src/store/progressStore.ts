import { useSyncExternalStore } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { del, get, set } from 'idb-keyval'
import { loseHeart } from '../game/hearts'
import { applySession, newProgress, type Progress, PROGRESS_VERSION, refreshProgress, type Rewards, type SessionResult, type Settings } from '../game/progress'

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
  completeSession: (result: SessionResult, now?: number) => Rewards
  refresh: (now?: number) => void
  /** Replace everything (import / reset). */
  replace: (progress: Progress) => void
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
      completeSession: (result, now = Date.now()) => {
        const { progress, rewards } = applySession(getState().progress, result, now)
        setState({ progress })
        return rewards
      },
      refresh: (now = Date.now()) => setState((s) => ({ progress: refreshProgress(s.progress, now) })),
      replace: (progress) => setState({ progress }),
    }),
    {
      name: STORAGE_KEY,
      version: PROGRESS_VERSION,
      storage: createJSONStorage(pickStorage),
      partialize: (s) => ({ progress: s.progress }),
      // Tolerate older saves that lack newer fields: fill gaps from defaults.
      merge: (persisted, current) => {
        const saved = (persisted as { progress?: Partial<Progress> } | undefined)?.progress
        if (!saved) return current
        const base = newProgress(saved.createdAt)
        return {
          ...current,
          progress: { ...base, ...saved, settings: { ...base.settings, ...saved.settings }, stats: { ...base.stats, ...saved.stats } },
        }
      },
      migrate: (persisted) => persisted as { progress: Progress },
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
