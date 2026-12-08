import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { EngineLab } from './screens/EngineLab'
import { LessonScreen } from './screens/LessonScreen'
import { PathScreen } from './screens/PathScreen'
import {
  LeagueScreen,
  NotFoundScreen,
  PracticeScreen,
  ProfileScreen,
  SettingsScreen,
} from './screens/placeholders'

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<PathScreen />} />
        <Route path="practice" element={<PracticeScreen />} />
        <Route path="league" element={<LeagueScreen />} />
        <Route path="profile" element={<ProfileScreen />} />
        <Route path="settings" element={<SettingsScreen />} />
      </Route>
      <Route path="lesson/:lessonId" element={<LessonScreen />} />
      <Route path="dev/engine" element={<EngineLab />} />
      <Route path="*" element={<NotFoundScreen />} />
    </Routes>
  )
}
