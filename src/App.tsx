import { useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import { SpadeIcon } from './components/icons'
import { useHydrated, useProgressStore } from './store/progressStore'
import { OnboardingScreen } from './screens/OnboardingScreen'
import { AppShell } from './components/AppShell'
import { EngineLab } from './screens/EngineLab'
import { LessonScreen } from './screens/LessonScreen'
import { PathScreen } from './screens/PathScreen'
import { LeagueScreen } from './screens/LeagueScreen'
import { NotFoundScreen } from './screens/placeholders'
import { MatchScreen, PlayLobby } from './screens/PlayScreen'
import { PracticeScreen, PracticeSessionScreen } from './screens/PracticeScreen'
import { ProfileScreen } from './screens/ProfileScreen'
import { SettingsScreen } from './screens/SettingsScreen'

function Splash() {
  return (
    <div className="grid h-dvh place-items-center bg-felt text-gold" aria-label="Loading">
      <SpadeIcon size={64} />
    </div>
  )
}

export function App() {
  const hydrated = useHydrated()
  const refresh = useProgressStore((s) => s.refresh)

  // Refill hearts / settle streaks on launch, when the app comes back to the foreground, and each minute.
  useEffect(() => {
    if (!hydrated) return
    refresh()
    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    const timer = setInterval(() => refresh(), 60_000)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(timer)
    }
  }, [hydrated, refresh])

  if (!hydrated) return <Splash />

  return (
    <Routes>
      <Route path="welcome" element={<OnboardingScreen />} />
      <Route element={<AppShell />}>
        <Route index element={<PathScreen />} />
        <Route path="practice" element={<PracticeScreen />} />
        <Route path="practice/play" element={<PlayLobby />} />
        <Route path="league" element={<LeagueScreen />} />
        <Route path="profile" element={<ProfileScreen />} />
        <Route path="settings" element={<SettingsScreen />} />
      </Route>
      <Route path="lesson/:lessonId" element={<LessonScreen />} />
      <Route path="practice/session" element={<PracticeSessionScreen />} />
      <Route path="play/:botId" element={<MatchScreen />} />
      <Route path="dev/engine" element={<EngineLab />} />
      <Route path="*" element={<NotFoundScreen />} />
    </Routes>
  )
}
