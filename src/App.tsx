import { useApp } from './state/AppContext'
import AppShell from './components/layout/AppShell'
import LoginScreen from './components/auth/LoginScreen'
import Onboarding from './components/auth/Onboarding'

export default function App() {
  const { state } = useApp()

  if (state.stage === 'login') return <LoginScreen />
  if (state.stage === 'onboarding') return <Onboarding />
  return <AppShell />
}
